/**
 * Domain types, named and shaped exactly as the PocketBase collections the PRD
 * specifies (see PRD-GENERATED.md §P0-2 … §P0-9).
 *
 * Two rules hold everywhere in here, because Sprint 2 swaps the mock data layer
 * for the PocketBase JS SDK and nothing above these types may have to change:
 *
 *  1. Every record carries PocketBase's own envelope: `id`, `created`, `updated`.
 *  2. Relations are *id strings*, never nested objects — that is what
 *     `pb.collection(x).getFullList()` returns without an `expand`.
 *
 * Units follow the PRD's cross-cutting rules: distance in kilometres, money in
 * minor units (öre for SEK) with an ISO currency code, timestamps ISO-8601 UTC.
 */

export interface BaseRecord {
  id: string
  created: string
  updated: string
}

export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'other'

export type Transmission = 'manual' | 'automatic'

export type ServiceCategory =
  | 'fluids'
  | 'brakes'
  | 'engine'
  | 'tyres'
  | 'filters'
  | 'electrical'
  | 'inspection'
  | 'bodywork'

export type ServiceStatus = 'upcoming' | 'due_soon' | 'overdue' | 'snoozed'

export type DiyVerdict = 'diy_ok' | 'diy_stretch' | 'workshop'

export type Workspace = 'driveway' | 'garage' | 'none'

export type MileageSource = 'manual' | 'service_log'

/** PRD §P0-2 — `vehicles` collection. */
export interface Vehicle extends BaseRecord {
  owner: string
  nickname: string
  vin: string
  plate: string
  make: string
  model: string
  year: number
  engine: string
  fuel_type: FuelType
  transmission: Transmission
  current_mileage: number
  mileage_updated_at: string
  annual_mileage_estimate: number
  /** Local asset path under /public, or '' — never an external URL. */
  photo: string
  /** CSS gradient used when `photo` is empty. */
  accent: string
  purchased_at: string
  notes: string
  lookup_source: string
  lookup_raw: Record<string, unknown> | null
}

/** PRD §P0-3 — `mileage_readings` collection. */
export interface MileageReading extends BaseRecord {
  vehicle: string
  recorded_at: string
  mileage: number
  source: MileageSource
}

/** PRD §P0-4 — `service_tasks` catalogue collection. */
export interface ServiceTask extends BaseRecord {
  key: string
  name: string
  description: string
  category: ServiceCategory
  default_interval_months: number | null
  default_interval_km: number | null
  /** 1 (trivial) … 5 (advanced). */
  difficulty: number
  required_tools: string[]
  required_skills: string[]
  workshop_only: boolean
  est_parts_cost: number
  est_workshop_cost: number
  est_duration_minutes: number
  /** Mock-layer catalogue filters (PRD §P0-4: "filtered by fuel type and transmission"). */
  excludes_fuel: FuelType[]
  excludes_transmission: Transmission[]
}

/** PRD §P0-4 — `vehicle_service_plans` collection. */
export interface VehicleServicePlan extends BaseRecord {
  vehicle: string
  service_task: string | null
  custom_name: string
  interval_months: number | null
  interval_km: number | null
  last_done_at: string | null
  last_done_mileage: number | null
  next_due_at: string | null
  next_due_mileage: number | null
  status: ServiceStatus
  diy_verdict: DiyVerdict
  diy_reason: string
  enabled: boolean
  snoozed_until: string | null
}

/** PRD §P0-7 — `service_history` collection. */
export interface ServiceHistory extends BaseRecord {
  vehicle: string
  service_task: string | null
  custom_name: string
  performed_at: string
  mileage: number
  did_it_myself: boolean
  workshop_name: string
  /** Minor units. */
  cost: number
  currency: string
  parts_used: string
  notes: string
  receipts: string[]
  plan_entry: string | null
}

/** PRD §P0-6 — `diy_profiles` collection. */
export interface DiyProfile extends BaseRecord {
  user: string
  /** 1 novice … 5 advanced. */
  skill_level: number
  owned_tools: string[]
  has_workspace: Workspace
  completed_task_keys: string[]
  willing_difficulty_ceiling: number
}

/** PRD §P0-9 — `notification_prefs` collection. */
export interface NotificationPrefs extends BaseRecord {
  user: string
  email_enabled: boolean
  push_enabled: boolean
  lead_time_days: number
  quiet_until: string | null
}

/** Not a collection — a UI-only preference, kept here so it travels with prefs. */
export type DistanceUnit = 'km' | 'mi'
