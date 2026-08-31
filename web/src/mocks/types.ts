import type {
  DiyProfile,
  MileageReading,
  NotificationPrefs,
  ServiceHistory,
  ServiceTask,
  Vehicle,
  VehicleServicePlan,
} from '@/types/domain'

/**
 * The whole in-memory database. Keys are the PocketBase collection names, so a
 * Sprint 2 reader can map each one straight onto `pb.collection(<key>)`.
 *
 * `MockState` is this and nothing more — no UI flags, no derived caches — which
 * is what lets `RESET` be asserted as deeply equal to `buildSeed(now)`.
 */
export interface Dataset {
  vehicles: Vehicle[]
  mileage_readings: MileageReading[]
  service_tasks: ServiceTask[]
  vehicle_service_plans: VehicleServicePlan[]
  service_history: ServiceHistory[]
  diy_profile: DiyProfile
  notification_prefs: NotificationPrefs
}
