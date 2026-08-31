import { useContext, useMemo } from 'react'

import {
  DAY_MS,
  bucketFor,
  daysBetween,
  deriveKmPerDay,
  effectiveDueDate,
} from '@/lib/intervals'
import { formatMonthLabel } from '@/lib/format'
import type {
  DiyProfile,
  DiyVerdict,
  NotificationPrefs,
  ServiceCategory,
  ServiceTask,
  Vehicle,
} from '@/types/domain'
import type {
  DashboardStats,
  HistoryEntry,
  MonthlySpend,
  TimelineEntry,
} from '@/types/view'

import {
  MockActionsContext,
  MockNowContext,
  MockStateContext,
  type MockActions,
  type MockState,
} from './MockDataProvider'

/**
 * Read hooks over the mock store.
 *
 * Every one of these returns the same record shapes `pb.collection(x).getFullList()`
 * will return in Sprint 2 — plain arrays of records with `id`/`created`/`updated`
 * and relations as id strings — so swapping the implementation is a change to
 * this file alone.
 */

export function useMockState(): MockState {
  const state = useContext(MockStateContext)
  if (!state) throw new Error('useMockState must be used inside <MockDataProvider>')
  return state
}

export function useMockActions(): MockActions {
  const actions = useContext(MockActionsContext)
  if (!actions) throw new Error('useMockActions must be used inside <MockDataProvider>')
  return actions
}

export function useNow(): Date {
  return useContext(MockNowContext)
}

export function useServiceTasks(): ServiceTask[] {
  return useMockState().service_tasks
}

export function useDiyProfile(): DiyProfile {
  return useMockState().diy_profile
}

export function useNotificationPrefs(): NotificationPrefs {
  return useMockState().notification_prefs
}

/** km/day per vehicle, derived from the odometer log (PRD §P0-3). */
export function useKmPerDay(): Map<string, number> {
  const state = useMockState()
  return useMemo(() => {
    const map = new Map<string, number>()
    for (const vehicle of state.vehicles) {
      map.set(vehicle.id, deriveKmPerDay(state.mileage_readings, vehicle))
    }
    return map
  }, [state.vehicles, state.mileage_readings])
}

/** Overdue count per vehicle — drives the red badge on the garage cards. */
export function useOverdueCounts(): Map<string, number> {
  const state = useMockState()
  return useMemo(() => {
    const map = new Map<string, number>()
    for (const vehicle of state.vehicles) map.set(vehicle.id, 0)
    for (const plan of state.vehicle_service_plans) {
      if (!plan.enabled || plan.status !== 'overdue') continue
      map.set(plan.vehicle, (map.get(plan.vehicle) ?? 0) + 1)
    }
    return map
  }, [state.vehicles, state.vehicle_service_plans])
}

/** PRD §P1-3 line 241: vehicles with anything overdue sort first. */
export function useVehicles(): Vehicle[] {
  const state = useMockState()
  const overdue = useOverdueCounts()
  return useMemo(() => {
    return [...state.vehicles].sort((a, b) => {
      const byOverdue = (overdue.get(b.id) ?? 0) - (overdue.get(a.id) ?? 0)
      if (byOverdue !== 0) return byOverdue
      return a.nickname.localeCompare(b.nickname)
    })
  }, [state.vehicles, overdue])
}

export function useVehicle(id: string | undefined): Vehicle | undefined {
  const state = useMockState()
  return useMemo(() => state.vehicles.find((v) => v.id === id), [state.vehicles, id])
}

export interface TimelineFilters {
  vehicleId?: string
  category?: ServiceCategory | 'all'
  verdict?: DiyVerdict | 'all'
  includeSnoozed?: boolean
  includeDisabled?: boolean
}

/**
 * The joined, sorted, bucketed timeline. Snoozed and disabled entries are out of
 * the default result (PRD line 149).
 */
export function useTimeline(filters: TimelineFilters = {}): TimelineEntry[] {
  const state = useMockState()
  const now = useNow()
  const kmPerDay = useKmPerDay()

  const {
    vehicleId,
    category = 'all',
    verdict = 'all',
    includeSnoozed = false,
    includeDisabled = false,
  } = filters

  return useMemo(() => {
    const vehicleById = new Map(state.vehicles.map((v) => [v.id, v]))
    const taskById = new Map(state.service_tasks.map((t) => [t.id, t]))

    const entries: TimelineEntry[] = []

    for (const plan of state.vehicle_service_plans) {
      const vehicle = vehicleById.get(plan.vehicle)
      if (!vehicle) continue
      if (!plan.enabled && !includeDisabled) continue
      if (plan.status === 'snoozed' && !includeSnoozed) continue
      if (vehicleId && plan.vehicle !== vehicleId) continue

      const task = plan.service_task ? taskById.get(plan.service_task) ?? null : null
      if (category !== 'all' && (task?.category ?? 'inspection') !== category) continue
      if (verdict !== 'all' && plan.diy_verdict !== verdict) continue

      const rate = kmPerDay.get(vehicle.id) ?? 1
      const due = effectiveDueDate(plan, {
        now,
        currentMileage: vehicle.current_mileage,
        kmPerDay: rate,
      })

      entries.push({
        id: plan.id,
        plan,
        task,
        vehicle,
        name: task?.name ?? plan.custom_name ?? 'Custom task',
        category: task?.category ?? 'inspection',
        status: plan.status,
        verdict: plan.diy_verdict,
        reason: plan.diy_reason,
        effectiveDue: due ? due.toISOString() : null,
        daysUntilDue: plan.next_due_at
          ? Math.round(daysBetween(now, new Date(plan.next_due_at)))
          : null,
        kmUntilDue:
          plan.next_due_mileage !== null
            ? plan.next_due_mileage - vehicle.current_mileage
            : null,
        bucket: bucketFor(due, now),
        estPartsCost: task?.est_parts_cost ?? 0,
        estWorkshopCost: task?.est_workshop_cost ?? 0,
        estDurationMinutes: task?.est_duration_minutes ?? 0,
        requiredTools: task?.required_tools ?? [],
      })
    }

    return entries.sort((a, b) => {
      const at = a.effectiveDue ? Date.parse(a.effectiveDue) : Number.MAX_SAFE_INTEGER
      const bt = b.effectiveDue ? Date.parse(b.effectiveDue) : Number.MAX_SAFE_INTEGER
      if (at !== bt) return at - bt
      return a.name.localeCompare(b.name)
    })
  }, [
    state.vehicles,
    state.service_tasks,
    state.vehicle_service_plans,
    kmPerDay,
    now,
    vehicleId,
    category,
    verdict,
    includeSnoozed,
    includeDisabled,
  ])
}

export function useHistory(vehicleId?: string): HistoryEntry[] {
  const state = useMockState()
  return useMemo(() => {
    const vehicleById = new Map(state.vehicles.map((v) => [v.id, v]))
    const taskById = new Map(state.service_tasks.map((t) => [t.id, t]))

    return state.service_history
      .filter((h) => !vehicleId || h.vehicle === vehicleId)
      .slice()
      .sort((a, b) => Date.parse(b.performed_at) - Date.parse(a.performed_at))
      .map((record) => {
        const task = record.service_task ? taskById.get(record.service_task) ?? null : null
        return {
          record,
          vehicle: vehicleById.get(record.vehicle) ?? null,
          task,
          name: task?.name ?? record.custom_name ?? 'Service',
        }
      })
  }, [state.service_history, state.vehicles, state.service_tasks, vehicleId])
}

export function useDashboardStats(): DashboardStats {
  const timeline = useTimeline()
  const now = useNow()
  const state = useMockState()

  return useMemo(() => {
    const horizon = now.getTime() + 365 * DAY_MS

    let projectedSpend = 0
    let potentialSaving = 0
    const diySplit: Record<DiyVerdict, number> = {
      diy_ok: 0,
      diy_stretch: 0,
      workshop: 0,
    }

    for (const entry of timeline) {
      diySplit[entry.verdict] += 1

      const dueAt = entry.effectiveDue ? Date.parse(entry.effectiveDue) : Infinity
      if (dueAt <= horizon) {
        projectedSpend +=
          entry.verdict === 'diy_ok' ? entry.estPartsCost : entry.estWorkshopCost
      }
      if (entry.verdict === 'diy_ok') {
        potentialSaving += Math.max(entry.estWorkshopCost - entry.estPartsCost, 0)
      }
    }

    return {
      overdueCount: timeline.filter((e) => e.status === 'overdue').length,
      dueSoonCount: timeline.filter((e) => e.status === 'due_soon').length,
      projectedSpend,
      potentialSaving,
      diySplit,
      vehicleCount: state.vehicles.length,
    }
  }, [timeline, now, state.vehicles.length])
}

/** 12 monthly buckets for the spend chart (PRD §P1-1). */
export function useMonthlySpend(vehicleId?: string): MonthlySpend[] {
  const timeline = useTimeline({ vehicleId })
  const now = useNow()

  return useMemo(() => {
    const months: MonthlySpend[] = []
    const index = new Map<string, MonthlySpend>()

    for (let i = 0; i < 12; i += 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1))
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket: MonthlySpend = {
        month: key,
        label: formatMonthLabel(d),
        diyCost: 0,
        workshopCost: 0,
      }
      months.push(bucket)
      index.set(key, bucket)
    }

    for (const entry of timeline) {
      if (!entry.effectiveDue) continue
      const due = new Date(entry.effectiveDue)
      // Anything already overdue lands in the current month — it is spend you
      // are carrying right now.
      const clamped = due.getTime() < now.getTime() ? now : due
      const key = `${clamped.getUTCFullYear()}-${String(clamped.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = index.get(key)
      if (!bucket) continue

      if (entry.verdict === 'diy_ok') bucket.diyCost += entry.estPartsCost
      else bucket.workshopCost += entry.estWorkshopCost
    }

    return months
  }, [timeline, now])
}
