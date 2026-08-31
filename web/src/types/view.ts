import type {
  DiyVerdict,
  ServiceCategory,
  ServiceHistory,
  ServiceStatus,
  ServiceTask,
  Vehicle,
  VehicleServicePlan,
} from './domain'

/** The five groups from PRD line 144. */
export type DueBucket =
  | 'overdue'
  | 'due_now'
  | 'next_3_months'
  | 'next_12_months'
  | 'later'

export const BUCKET_ORDER: DueBucket[] = [
  'overdue',
  'due_now',
  'next_3_months',
  'next_12_months',
  'later',
]

export const BUCKET_LABELS: Record<DueBucket, string> = {
  overdue: 'Overdue',
  due_now: 'Due now (≤ 30 days)',
  next_3_months: 'Next 3 months',
  next_12_months: 'Next 12 months',
  later: 'Later',
}

/**
 * A plan entry joined with its catalogue task and vehicle, plus everything the
 * timeline needs to sort, group and render a row. Computed in `mocks/hooks.ts`;
 * never stored.
 */
export interface TimelineEntry {
  id: string
  plan: VehicleServicePlan
  task: ServiceTask | null
  vehicle: Vehicle
  name: string
  category: ServiceCategory
  status: ServiceStatus
  verdict: DiyVerdict
  reason: string
  /** Earlier of the date-due and the mileage-due projected into a date. */
  effectiveDue: string | null
  daysUntilDue: number | null
  kmUntilDue: number | null
  bucket: DueBucket
  estPartsCost: number
  estWorkshopCost: number
  estDurationMinutes: number
  requiredTools: string[]
}

export interface HistoryEntry {
  record: ServiceHistory
  vehicle: Vehicle | null
  task: ServiceTask | null
  name: string
}

export interface DashboardStats {
  overdueCount: number
  dueSoonCount: number
  /** Minor units, next 12 months, DIY jobs costed at parts price. */
  projectedSpend: number
  /** Minor units — workshop cost minus parts cost across `diy_ok` entries. */
  potentialSaving: number
  diySplit: Record<DiyVerdict, number>
  vehicleCount: number
}

export interface MonthlySpend {
  /** `YYYY-MM`. */
  month: string
  label: string
  diyCost: number
  workshopCost: number
}
