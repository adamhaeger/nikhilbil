import type {
  DiyProfile,
  MileageReading,
  ServiceTask,
  Vehicle,
  VehicleServicePlan,
} from '@/types/domain'

const STAMP = '2026-01-01T00:00:00.000Z'

export function makeVehicle(over: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'veh_test',
    created: STAMP,
    updated: STAMP,
    owner: 'user_demo',
    nickname: 'Test car',
    vin: 'YV1SW6111345678901',
    plate: 'ABC123',
    make: 'Volvo',
    model: 'V70',
    year: 2005,
    engine: '2.4 petrol',
    fuel_type: 'petrol',
    transmission: 'manual',
    current_mileage: 100_000,
    mileage_updated_at: STAMP,
    annual_mileage_estimate: 15_000,
    photo: '',
    accent: 'from-slate-700 to-slate-900',
    purchased_at: STAMP,
    notes: '',
    lookup_source: 'manual',
    lookup_raw: null,
    ...over,
  }
}

export function makeTask(over: Partial<ServiceTask> = {}): ServiceTask {
  return {
    id: 'task_test',
    created: STAMP,
    updated: STAMP,
    key: 'test_task',
    name: 'Test task',
    description: '',
    category: 'fluids',
    default_interval_months: 12,
    default_interval_km: 15_000,
    difficulty: 2,
    required_tools: [],
    required_skills: [],
    workshop_only: false,
    est_parts_cost: 50_000,
    est_workshop_cost: 150_000,
    est_duration_minutes: 60,
    excludes_fuel: [],
    excludes_transmission: [],
    ...over,
  }
}

export function makePlan(over: Partial<VehicleServicePlan> = {}): VehicleServicePlan {
  return {
    id: 'plan_test',
    created: STAMP,
    updated: STAMP,
    vehicle: 'veh_test',
    service_task: 'task_test',
    custom_name: '',
    interval_months: 12,
    interval_km: 15_000,
    last_done_at: null,
    last_done_mileage: null,
    next_due_at: null,
    next_due_mileage: null,
    status: 'upcoming',
    diy_verdict: 'workshop',
    diy_reason: '',
    enabled: true,
    snoozed_until: null,
    ...over,
  }
}

export function makeReading(over: Partial<MileageReading> = {}): MileageReading {
  return {
    id: 'read_test',
    created: STAMP,
    updated: STAMP,
    vehicle: 'veh_test',
    recorded_at: STAMP,
    mileage: 100_000,
    source: 'manual',
    ...over,
  }
}

export function makeProfile(over: Partial<DiyProfile> = {}): DiyProfile {
  return {
    id: 'diy_test',
    created: STAMP,
    updated: STAMP,
    user: 'user_demo',
    skill_level: 2,
    owned_tools: [],
    has_workspace: 'driveway',
    completed_task_keys: [],
    willing_difficulty_ceiling: 5,
    ...over,
  }
}

/** The frozen clock every test in this repo uses. */
export const FROZEN_NOW = new Date('2026-08-28T09:00:00Z')

export const DAY = 24 * 60 * 60 * 1000

export function daysFrom(now: Date, days: number): Date {
  return new Date(now.getTime() + days * DAY)
}

export function isoDaysFrom(now: Date, days: number): string {
  return daysFrom(now, days).toISOString()
}
