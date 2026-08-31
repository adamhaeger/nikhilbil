/**
 * Due-date / due-mileage computation — PRD §P0-3, §P0-5 and §P0-8.
 *
 * Pure module: no React, no clock of its own. Every function that needs "now"
 * takes it as an argument, so the app can pass `new Date()` and tests can pass a
 * frozen instant. Sprint 2 transliterates this file to `pb_hooks/lib/intervals.js`.
 */

import type { MileageReading, ServiceStatus, Vehicle, VehicleServicePlan } from '@/types/domain'
import type { DueBucket } from '@/types/view'

export const DAY_MS = 24 * 60 * 60 * 1000

/** PRD §P0-5: due within 30 days OR 1 000 km counts as `due_soon`. */
export const DUE_SOON_DAYS = 30
export const DUE_SOON_KM = 1_000

/** Average days in a month, used only for humanising long horizons. */
export const AVG_MONTH_DAYS = 30.44

export interface DueContext {
  now: Date
  currentMileage: number
  kmPerDay: number
}

/** Calendar-month arithmetic in UTC, clamping to the end of a shorter month. */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime())
  const targetDay = result.getUTCDate()
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const daysInTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate()
  result.setUTCDate(Math.min(targetDay, daysInTargetMonth))
  return result
}

export function subMonths(date: Date, months: number): Date {
  return addMonths(date, -months)
}

export function daysBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / DAY_MS
}

/**
 * PRD §P0-3: with ≥ 2 readings spanning ≥ 30 days, use the observed rate;
 * otherwise fall back to `annual_mileage_estimate / 365`.
 */
export function deriveKmPerDay(readings: MileageReading[], vehicle: Vehicle): number {
  const fallback = Math.max((vehicle.annual_mileage_estimate || 15_000) / 365, 1)

  const forVehicle = readings
    .filter((r) => r.vehicle === vehicle.id)
    .sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at))

  if (forVehicle.length < 2) return fallback

  const first = forVehicle[0]
  const last = forVehicle[forVehicle.length - 1]
  const spanDays = daysBetween(new Date(first.recorded_at), new Date(last.recorded_at))
  if (spanDays < 30) return fallback

  const kmDelta = last.mileage - first.mileage
  const rate = kmDelta / spanDays
  return rate > 0 ? rate : fallback
}

/**
 * `last_done_at + interval_months` and `last_done_mileage + interval_km`.
 * Either interval — or either "last done" value — may be null.
 */
export function computeNextDue(plan: VehicleServicePlan): {
  next_due_at: string | null
  next_due_mileage: number | null
} {
  const next_due_at =
    plan.last_done_at && plan.interval_months != null
      ? addMonths(new Date(plan.last_done_at), plan.interval_months).toISOString()
      : null

  const next_due_mileage =
    plan.last_done_mileage != null && plan.interval_km != null
      ? plan.last_done_mileage + plan.interval_km
      : null

  return { next_due_at, next_due_mileage }
}

/**
 * PRD line 146, exactly: `overdue` when now > due date OR current mileage > due
 * mileage; `due_soon` within 30 days or 1 000 km; otherwise `upcoming`. An
 * un-elapsed `snoozed_until` wins over all of it.
 */
export function computeStatus(
  plan: VehicleServicePlan,
  ctx: Pick<DueContext, 'now' | 'currentMileage'>,
): ServiceStatus {
  const { now, currentMileage } = ctx

  if (plan.snoozed_until && Date.parse(plan.snoozed_until) > now.getTime()) {
    return 'snoozed'
  }

  const dueDate = plan.next_due_at ? new Date(plan.next_due_at) : null
  const dueMileage = plan.next_due_mileage

  const dateOverdue = dueDate !== null && now.getTime() > dueDate.getTime()
  const mileageOverdue = dueMileage !== null && currentMileage > dueMileage
  if (dateOverdue || mileageOverdue) return 'overdue'

  const daysUntil = dueDate ? daysBetween(now, dueDate) : null
  const kmUntil = dueMileage !== null ? dueMileage - currentMileage : null

  const dateSoon = daysUntil !== null && daysUntil <= DUE_SOON_DAYS
  const mileageSoon = kmUntil !== null && kmUntil <= DUE_SOON_KM
  if (dateSoon || mileageSoon) return 'due_soon'

  return 'upcoming'
}

/**
 * Projects the mileage-based due into a date via the derived km/day rate and
 * returns whichever of the two dues lands first, so the timeline can sort and
 * bucket on a single comparable key.
 */
export function effectiveDueDate(
  plan: VehicleServicePlan,
  ctx: DueContext,
): Date | null {
  const { now, currentMileage, kmPerDay } = ctx

  const dateDue = plan.next_due_at ? new Date(plan.next_due_at) : null

  let mileageDue: Date | null = null
  if (plan.next_due_mileage !== null) {
    const rate = kmPerDay > 0 ? kmPerDay : 1
    const daysAway = (plan.next_due_mileage - currentMileage) / rate
    mileageDue = new Date(now.getTime() + daysAway * DAY_MS)
  }

  if (dateDue && mileageDue) {
    return dateDue.getTime() <= mileageDue.getTime() ? dateDue : mileageDue
  }
  return dateDue ?? mileageDue
}

/** The five groups from PRD line 144. Boundaries are inclusive at 0/30/90/365. */
export function bucketFor(effectiveDue: Date | null, now: Date): DueBucket {
  if (!effectiveDue) return 'later'

  const days = daysBetween(now, effectiveDue)
  if (days < 0) return 'overdue'
  if (days <= 30) return 'due_now'
  if (days <= 90) return 'next_3_months'
  if (days <= 365) return 'next_12_months'
  return 'later'
}

/**
 * PRD line 185: logging a completed service sets `last_done_*` from what was
 * actually done and schedules the next occurrence from those values. Any snooze
 * is cleared — the entry has been dealt with.
 */
export function rollForward(
  plan: VehicleServicePlan,
  done: { performed_at: string; mileage: number },
): VehicleServicePlan {
  const rolled: VehicleServicePlan = {
    ...plan,
    last_done_at: done.performed_at,
    last_done_mileage: done.mileage,
    snoozed_until: null,
  }
  return { ...rolled, ...computeNextDue(rolled) }
}
