import { DAY_MS, subMonths } from '@/lib/intervals'
import { recompute } from '@/mocks/recompute'
import type { Dataset } from '@/mocks/types'
import type {
  DiyProfile,
  MileageReading,
  NotificationPrefs,
  ServiceHistory,
  Vehicle,
  VehicleServicePlan,
} from '@/types/domain'

import { SERVICE_TASKS, applicableTasks } from './serviceTasks'
import { SEED_VEHICLES } from './vehicles'

const STAMP = '2026-01-01T00:00:00.000Z'

/**
 * Demo data is generated *relative to `now`* so the prototype always opens on a
 * realistic mix instead of rotting: exactly 2 overdue, 5 due-soon, 1 snoozed and
 * the rest spread across the three future buckets.
 *
 * Rather than scattering hand-written dates, each plan entry is described by how
 * far away it should be — `dueInDays` and `kmRemaining` — and the `last_done_*`
 * values are derived backwards from that. The counts are therefore true by
 * construction and `seed.test.ts` asserts them.
 */

interface Target {
  dueInDays: number
  kmRemaining?: number | null
  snoozeDays?: number
}

/** The entries that make the demo interesting. Everything else gets a default. */
const TARGETS: Record<string, Target> = {
  // 2 overdue — both on the high-mileage Volvo.
  'veh_volvo/engine_oil': { dueInDays: -47, kmRemaining: 3_000 },
  'veh_volvo/annual_inspection': { dueInDays: -21 },

  // 5 due_soon — a mix of date-driven and mileage-driven.
  'veh_volvo/brake_pads_front': { dueInDays: 180, kmRemaining: 600 },
  'veh_volvo/wiper_blades': { dueInDays: 26 },
  'veh_passat/cabin_filter': { dueInDays: 18, kmRemaining: 8_000 },
  'veh_passat/air_filter': { dueInDays: 25, kmRemaining: 20_000 },
  'veh_tesla/tyre_rotation': { dueInDays: 12, kmRemaining: 900 },

  // 1 snoozed, so the Snoozed toggle has something to reveal.
  'veh_passat/ac_service': { dueInDays: 300, snoozeDays: 45 },
}

/**
 * Safe "not due yet" spreads for every other entry. Both floors sit clear of the
 * due-soon thresholds (30 days / 1 000 km) so no default entry can drift into
 * `due_soon` or `overdue` and break the counts above.
 */
const DEFAULT_DAYS = [128, 205, 262, 331, 402, 706, 154, 223, 508, 903]
const DEFAULT_KM = [4_200, 9_100, 22_000, 16_400, 30_500, 61_000, 12_300, 25_600, 41_000, 80_500]

interface HistorySpec {
  vehicle: string
  taskKey: string
  did_it_myself: boolean
  workshop_name?: string
  notes?: string
}

const HISTORY_SPECS: HistorySpec[] = [
  { vehicle: 'veh_volvo', taskKey: 'engine_oil', did_it_myself: true, notes: '5W-30, Mann filter.' },
  { vehicle: 'veh_volvo', taskKey: 'cabin_filter', did_it_myself: true },
  { vehicle: 'veh_volvo', taskKey: 'wiper_blades', did_it_myself: true },
  {
    vehicle: 'veh_volvo',
    taskKey: 'brake_pads_front',
    did_it_myself: false,
    workshop_name: 'Däck & Bromsar AB',
  },
  {
    vehicle: 'veh_volvo',
    taskKey: 'annual_inspection',
    did_it_myself: false,
    workshop_name: 'Besiktning Nord',
    notes: 'Passed with a remark on the rear arches.',
  },
  {
    vehicle: 'veh_volvo',
    taskKey: 'coolant',
    did_it_myself: false,
    workshop_name: 'Bilverkstan i Solna',
  },
  { vehicle: 'veh_passat', taskKey: 'engine_oil', did_it_myself: true },
  { vehicle: 'veh_passat', taskKey: 'cabin_filter', did_it_myself: true },
  {
    vehicle: 'veh_passat',
    taskKey: 'atf_service',
    did_it_myself: false,
    workshop_name: 'VW Service Kista',
  },
  {
    vehicle: 'veh_passat',
    taskKey: 'annual_inspection',
    did_it_myself: false,
    workshop_name: 'Besiktning Nord',
  },
  { vehicle: 'veh_tesla', taskKey: 'tyre_rotation', did_it_myself: true },
  {
    vehicle: 'veh_tesla',
    taskKey: 'annual_inspection',
    did_it_myself: false,
    workshop_name: 'Besiktning Nord',
  },
]

export const DEMO_OWNED_TOOLS = [
  'socket set',
  'trolley jack',
  'axle stands',
  'oil drain pan',
]

/** Every tool the catalogue can ask for — the Settings checkbox grid uses this. */
export const ALL_TOOLS = [
  'socket set',
  'torque wrench',
  'trolley jack',
  'axle stands',
  'oil drain pan',
  'OBD reader',
  'spring compressor',
  'impact wrench',
  'engine support bar',
]

function iso(now: Date, days: number): string {
  return new Date(now.getTime() + days * DAY_MS).toISOString()
}

function buildMileageReadings(vehicles: Vehicle[], now: Date): MileageReading[] {
  const readings: MileageReading[] = []

  for (const vehicle of vehicles) {
    const annual = vehicle.annual_mileage_estimate
    // Three readings spanning a full year, so `deriveKmPerDay` uses the observed
    // rate (PRD §P0-3) rather than the estimate.
    const points: Array<[number, number]> = [
      [-365, vehicle.current_mileage - annual],
      [-180, vehicle.current_mileage - Math.round((annual * 180) / 365)],
      [0, vehicle.current_mileage],
    ]

    points.forEach(([days, mileage], index) => {
      readings.push({
        id: `read_${vehicle.id}_${index}`,
        created: STAMP,
        updated: STAMP,
        vehicle: vehicle.id,
        recorded_at: iso(now, days),
        mileage: Math.max(mileage, 0),
        source: 'manual',
      })
    })
  }

  return readings
}

function buildPlans(vehicles: Vehicle[], now: Date): VehicleServicePlan[] {
  const plans: VehicleServicePlan[] = []

  vehicles.forEach((vehicle, vehicleIndex) => {
    const tasks = applicableTasks(vehicle.fuel_type, vehicle.transmission)

    tasks.forEach((task, taskIndex) => {
      const spreadIndex = (vehicleIndex * 3 + taskIndex) % DEFAULT_DAYS.length
      const target: Target = TARGETS[`${vehicle.id}/${task.key}`] ?? {
        dueInDays: DEFAULT_DAYS[spreadIndex],
        kmRemaining: DEFAULT_KM[spreadIndex],
      }

      const intervalMonths = task.default_interval_months
      const intervalKm = task.default_interval_km

      // Never let a target sit further out than one whole interval, or the
      // "last done" date would land in the future.
      const maxDays = intervalMonths !== null ? intervalMonths * 30 - 10 : 350
      const dueInDays = Math.min(target.dueInDays, maxDays)

      let kmRemaining: number | null = null
      if (intervalKm !== null) {
        const requested = target.kmRemaining ?? DEFAULT_KM[spreadIndex]
        kmRemaining = Math.min(requested, Math.floor(intervalKm * 0.9))
      }

      const targetDue = new Date(now.getTime() + dueInDays * DAY_MS)
      const last_done_at =
        intervalMonths !== null ? subMonths(targetDue, intervalMonths).toISOString() : null
      const last_done_mileage =
        intervalKm !== null && kmRemaining !== null
          ? Math.max(vehicle.current_mileage + kmRemaining - intervalKm, 0)
          : null

      plans.push({
        id: `plan_${vehicle.id}_${task.key}`,
        created: STAMP,
        updated: STAMP,
        vehicle: vehicle.id,
        service_task: task.id,
        custom_name: '',
        interval_months: intervalMonths,
        interval_km: intervalKm,
        last_done_at,
        last_done_mileage,
        next_due_at: null,
        next_due_mileage: null,
        status: 'upcoming',
        diy_verdict: 'workshop',
        diy_reason: '',
        enabled: true,
        snoozed_until:
          target.snoozeDays !== undefined ? iso(now, target.snoozeDays) : null,
      })
    })
  })

  return plans
}

function buildHistory(
  plans: VehicleServicePlan[],
  vehicles: Vehicle[],
  now: Date,
): ServiceHistory[] {
  const planById = new Map(plans.map((p) => [p.id, p]))
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]))
  const taskByKey = new Map(SERVICE_TASKS.map((t) => [t.key, t]))

  const rows: ServiceHistory[] = []

  HISTORY_SPECS.forEach((spec, index) => {
    const plan = planById.get(`plan_${spec.vehicle}_${spec.taskKey}`)
    const task = taskByKey.get(spec.taskKey)
    const vehicle = vehicleById.get(spec.vehicle)
    if (!plan || !task || !vehicle) return

    // Time-only tasks have no `last_done_mileage`; back-project the odometer to
    // the date the job was done so the logbook still reads sensibly.
    const performedAt = plan.last_done_at ?? STAMP
    const daysAgo = Math.max((now.getTime() - Date.parse(performedAt)) / DAY_MS, 0)
    const mileage =
      plan.last_done_mileage ??
      Math.max(
        Math.round(vehicle.current_mileage - (vehicle.annual_mileage_estimate * daysAgo) / 365),
        0,
      )

    rows.push({
      id: `hist_${index}`,
      created: STAMP,
      updated: STAMP,
      vehicle: spec.vehicle,
      service_task: task.id,
      custom_name: '',
      performed_at: performedAt,
      mileage,
      did_it_myself: spec.did_it_myself,
      workshop_name: spec.workshop_name ?? '',
      cost: spec.did_it_myself ? task.est_parts_cost : task.est_workshop_cost,
      currency: 'SEK',
      parts_used: '',
      notes: spec.notes ?? '',
      receipts: [],
      plan_entry: plan.id,
    })
  })

  return rows.sort((a, b) => Date.parse(b.performed_at) - Date.parse(a.performed_at))
}

export function buildSeed(now: Date): Dataset {
  const vehicles: Vehicle[] = SEED_VEHICLES.map((v) => ({
    ...v,
    mileage_updated_at: now.toISOString(),
    lookup_raw: v.lookup_raw ? { ...v.lookup_raw } : null,
  }))

  const mileage_readings = buildMileageReadings(vehicles, now)
  const vehicle_service_plans = buildPlans(vehicles, now)
  const service_history = buildHistory(vehicle_service_plans, vehicles, now)

  // PRD §P0-6: `completed_task_keys` is derived from history rows the owner did
  // themselves — never hand-authored.
  const completed_task_keys = Array.from(
    new Set(
      service_history
        .filter((h) => h.did_it_myself)
        .map((h) => SERVICE_TASKS.find((t) => t.id === h.service_task)?.key)
        .filter((k): k is string => Boolean(k)),
    ),
  ).sort()

  const diy_profile: DiyProfile = {
    id: 'diy_demo',
    created: STAMP,
    updated: STAMP,
    user: 'user_demo',
    skill_level: 2,
    // Deliberately no torque wrench, so the tool gate is visible on day one.
    owned_tools: [...DEMO_OWNED_TOOLS],
    has_workspace: 'driveway',
    completed_task_keys,
    willing_difficulty_ceiling: 4,
  }

  const notification_prefs: NotificationPrefs = {
    id: 'prefs_demo',
    created: STAMP,
    updated: STAMP,
    user: 'user_demo',
    email_enabled: true,
    push_enabled: false,
    lead_time_days: 14,
    quiet_until: null,
  }

  return recompute(
    {
      vehicles,
      mileage_readings,
      service_tasks: SERVICE_TASKS.map((t) => ({ ...t })),
      vehicle_service_plans,
      service_history,
      diy_profile,
      notification_prefs,
    },
    now,
  )
}
