import {
  createContext,
  useCallback,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'

import { DAY_MS, rollForward } from '@/lib/intervals'
import type {
  DiyProfile,
  FuelType,
  MileageReading,
  NotificationPrefs,
  ServiceHistory,
  Transmission,
  Vehicle,
  VehicleServicePlan,
} from '@/types/domain'

import { recompute } from './recompute'
import { buildSeed } from './seed/buildSeed'
import { ACCENTS } from './seed/vehicles'
import { applicableTasks } from './seed/serviceTasks'
import type { Dataset } from './types'

/**
 * The whole backend, in memory.
 *
 * Sprint 2 deletes this file and reimplements `hooks.ts` against
 * `src/lib/pb.ts`. Nothing in `features/` reads this module directly — it only
 * ever goes through the hooks — and the hooks return the same record shapes the
 * PocketBase SDK will return, so the views do not change.
 */

export type MockState = Dataset

export interface NewVehicleInput {
  nickname: string
  make: string
  model: string
  year: number
  engine: string
  fuel_type: FuelType
  transmission: Transmission
  current_mileage: number
  vin?: string
  plate?: string
  annual_mileage_estimate?: number
  notes?: string
  lookup_source?: string
}

export interface UpdateMileageInput {
  vehicleId: string
  mileage: number
  recorded_at?: string
  /** PRD line 116 — the only way a lower reading is accepted. */
  corrected?: boolean
}

export interface LogServiceInput {
  vehicleId: string
  planId?: string | null
  serviceTaskId?: string | null
  custom_name?: string
  performed_at: string
  mileage: number
  did_it_myself: boolean
  cost: number
  currency?: string
  workshop_name?: string
  parts_used?: string
  notes?: string
}

type MockAction =
  | {
      type: 'ADD_VEHICLE'
      vehicle: Vehicle
      reading: MileageReading
      plans: VehicleServicePlan[]
    }
  | { type: 'DELETE_VEHICLE'; vehicleId: string }
  | {
      type: 'UPDATE_MILEAGE'
      vehicleId: string
      mileage: number
      recorded_at: string
      reading: MileageReading
    }
  | {
      type: 'LOG_SERVICE'
      history: ServiceHistory
      planId: string | null
      reading: MileageReading | null
    }
  | { type: 'SNOOZE_PLAN'; planId: string; until: string }
  | { type: 'TOGGLE_PLAN_ENABLED'; planId: string }
  | {
      type: 'UPDATE_PLAN_INTERVALS'
      planId: string
      interval_months: number | null
      interval_km: number | null
    }
  | { type: 'UPDATE_DIY_PROFILE'; patch: Partial<DiyProfile> }
  | { type: 'UPDATE_PREFS'; patch: Partial<NotificationPrefs> }
  | { type: 'RESET' }

export interface MockActions {
  addVehicle: (input: NewVehicleInput) => string
  deleteVehicle: (vehicleId: string) => void
  /** Returns false when the reading was rejected (PRD line 116). */
  updateMileage: (input: UpdateMileageInput) => boolean
  logService: (input: LogServiceInput) => void
  snoozePlan: (planId: string, days: number) => void
  togglePlanEnabled: (planId: string) => void
  updatePlanIntervals: (
    planId: string,
    patch: { interval_months: number | null; interval_km: number | null },
  ) => void
  updateDiyProfile: (patch: Partial<DiyProfile>) => void
  updatePrefs: (patch: Partial<NotificationPrefs>) => void
  reset: () => void
}

export const MockStateContext = createContext<MockState | null>(null)
export const MockActionsContext = createContext<MockActions | null>(null)
export const MockNowContext = createContext<Date>(new Date())

let idCounter = 0
const nextId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(idCounter++).toString(36)}`

function makeReducer(now: Date) {
  return function reducer(state: MockState, action: MockAction): MockState {
    switch (action.type) {
      case 'ADD_VEHICLE':
        return recompute(
          {
            ...state,
            vehicles: [...state.vehicles, action.vehicle],
            mileage_readings: [...state.mileage_readings, action.reading],
            vehicle_service_plans: [...state.vehicle_service_plans, ...action.plans],
          },
          now,
        )

      case 'DELETE_VEHICLE':
        return recompute(
          {
            ...state,
            vehicles: state.vehicles.filter((v) => v.id !== action.vehicleId),
            mileage_readings: state.mileage_readings.filter(
              (r) => r.vehicle !== action.vehicleId,
            ),
            vehicle_service_plans: state.vehicle_service_plans.filter(
              (p) => p.vehicle !== action.vehicleId,
            ),
            service_history: state.service_history.filter(
              (h) => h.vehicle !== action.vehicleId,
            ),
          },
          now,
        )

      case 'UPDATE_MILEAGE':
        return recompute(
          {
            ...state,
            vehicles: state.vehicles.map((v) =>
              v.id === action.vehicleId
                ? {
                    ...v,
                    current_mileage: action.mileage,
                    mileage_updated_at: action.recorded_at,
                  }
                : v,
            ),
            mileage_readings: [...state.mileage_readings, action.reading],
          },
          now,
        )

      case 'LOG_SERVICE': {
        const { history, planId, reading } = action

        const vehicles = state.vehicles.map((v) =>
          v.id === history.vehicle && history.mileage > v.current_mileage
            ? {
                ...v,
                current_mileage: history.mileage,
                mileage_updated_at: history.performed_at,
              }
            : v,
        )

        const vehicle_service_plans = state.vehicle_service_plans.map((p) =>
          p.id === planId
            ? rollForward(p, { performed_at: history.performed_at, mileage: history.mileage })
            : p,
        )

        // PRD §P0-6: `completed_task_keys` is derived from what the owner has
        // actually done themselves.
        let diy_profile = state.diy_profile
        if (history.did_it_myself && history.service_task) {
          const key = state.service_tasks.find((t) => t.id === history.service_task)?.key
          if (key && !diy_profile.completed_task_keys.includes(key)) {
            diy_profile = {
              ...diy_profile,
              completed_task_keys: [...diy_profile.completed_task_keys, key].sort(),
            }
          }
        }

        return recompute(
          {
            ...state,
            vehicles,
            vehicle_service_plans,
            service_history: [history, ...state.service_history],
            mileage_readings: reading
              ? [...state.mileage_readings, reading]
              : state.mileage_readings,
            diy_profile,
          },
          now,
        )
      }

      case 'SNOOZE_PLAN':
        return recompute(
          {
            ...state,
            vehicle_service_plans: state.vehicle_service_plans.map((p) =>
              p.id === action.planId ? { ...p, snoozed_until: action.until } : p,
            ),
          },
          now,
        )

      case 'TOGGLE_PLAN_ENABLED':
        return recompute(
          {
            ...state,
            vehicle_service_plans: state.vehicle_service_plans.map((p) =>
              p.id === action.planId ? { ...p, enabled: !p.enabled } : p,
            ),
          },
          now,
        )

      case 'UPDATE_PLAN_INTERVALS':
        return recompute(
          {
            ...state,
            vehicle_service_plans: state.vehicle_service_plans.map((p) =>
              p.id === action.planId
                ? {
                    ...p,
                    interval_months: action.interval_months,
                    interval_km: action.interval_km,
                  }
                : p,
            ),
          },
          now,
        )

      case 'UPDATE_DIY_PROFILE':
        return recompute(
          { ...state, diy_profile: { ...state.diy_profile, ...action.patch } },
          now,
        )

      case 'UPDATE_PREFS':
        return {
          ...state,
          notification_prefs: { ...state.notification_prefs, ...action.patch },
        }

      case 'RESET':
        return buildSeed(now)

      default:
        return state
    }
  }
}

export function MockDataProvider({
  children,
  now: nowProp,
}: {
  children: ReactNode
  /** Frozen clock for tests; the app passes nothing and gets `new Date()`. */
  now?: Date
}) {
  const now = useMemo(() => nowProp ?? new Date(), [nowProp])
  const reducer = useMemo(() => makeReducer(now), [now])
  const [state, dispatch] = useReducer(reducer, now, buildSeed)

  const stamp = useCallback(() => new Date().toISOString(), [])

  const actions = useMemo<MockActions>(() => {
    return {
      addVehicle(input) {
        const id = nextId('veh')
        const createdAt = stamp()
        const recordedAt = now.toISOString()

        const vehicle: Vehicle = {
          id,
          created: createdAt,
          updated: createdAt,
          owner: 'user_demo',
          nickname: input.nickname || `${input.make} ${input.model}`.trim(),
          vin: input.vin ?? '',
          plate: input.plate ?? '',
          make: input.make,
          model: input.model,
          year: input.year,
          engine: input.engine,
          fuel_type: input.fuel_type,
          transmission: input.transmission,
          current_mileage: input.current_mileage,
          mileage_updated_at: recordedAt,
          annual_mileage_estimate: input.annual_mileage_estimate ?? 15_000,
          photo: '',
          accent: ACCENTS[state.vehicles.length % ACCENTS.length],
          purchased_at: recordedAt,
          notes: input.notes ?? '',
          lookup_source: input.lookup_source ?? 'manual',
          lookup_raw: null,
        }

        // PRD §P0-4: seed the plan from catalogue defaults filtered by fuel type
        // and transmission. Everything starts "just done", so the first due date
        // is one whole interval out.
        const plans: VehicleServicePlan[] = applicableTasks(
          input.fuel_type,
          input.transmission,
          state.service_tasks,
        ).map((task) => ({
          id: `plan_${id}_${task.key}`,
          created: createdAt,
          updated: createdAt,
          vehicle: id,
          service_task: task.id,
          custom_name: '',
          interval_months: task.default_interval_months,
          interval_km: task.default_interval_km,
          last_done_at: recordedAt,
          last_done_mileage: input.current_mileage,
          next_due_at: null,
          next_due_mileage: null,
          status: 'upcoming',
          diy_verdict: 'workshop',
          diy_reason: '',
          enabled: true,
          snoozed_until: null,
        }))

        const reading: MileageReading = {
          id: nextId('read'),
          created: createdAt,
          updated: createdAt,
          vehicle: id,
          recorded_at: recordedAt,
          mileage: input.current_mileage,
          source: 'manual',
        }

        dispatch({ type: 'ADD_VEHICLE', vehicle, reading, plans })
        return id
      },

      deleteVehicle(vehicleId) {
        dispatch({ type: 'DELETE_VEHICLE', vehicleId })
      },

      updateMileage({ vehicleId, mileage, recorded_at, corrected }) {
        const vehicle = state.vehicles.find((v) => v.id === vehicleId)
        if (!vehicle) return false
        if (!Number.isFinite(mileage) || mileage < 0) return false
        if (mileage < vehicle.current_mileage && !corrected) return false

        const recordedAt = recorded_at ?? now.toISOString()
        const createdAt = stamp()

        dispatch({
          type: 'UPDATE_MILEAGE',
          vehicleId,
          mileage,
          recorded_at: recordedAt,
          reading: {
            id: nextId('read'),
            created: createdAt,
            updated: createdAt,
            vehicle: vehicleId,
            recorded_at: recordedAt,
            mileage,
            source: 'manual',
          },
        })
        return true
      },

      logService(input) {
        const createdAt = stamp()
        const plan = input.planId
          ? state.vehicle_service_plans.find((p) => p.id === input.planId) ?? null
          : null

        const history: ServiceHistory = {
          id: nextId('hist'),
          created: createdAt,
          updated: createdAt,
          vehicle: input.vehicleId,
          service_task: input.serviceTaskId ?? plan?.service_task ?? null,
          custom_name: input.custom_name ?? '',
          performed_at: input.performed_at,
          mileage: input.mileage,
          did_it_myself: input.did_it_myself,
          workshop_name: input.workshop_name ?? '',
          cost: input.cost,
          currency: input.currency ?? 'SEK',
          parts_used: input.parts_used ?? '',
          notes: input.notes ?? '',
          receipts: [],
          plan_entry: plan?.id ?? null,
        }

        const vehicle = state.vehicles.find((v) => v.id === input.vehicleId)
        const reading: MileageReading | null =
          vehicle && input.mileage > vehicle.current_mileage
            ? {
                id: nextId('read'),
                created: createdAt,
                updated: createdAt,
                vehicle: input.vehicleId,
                recorded_at: input.performed_at,
                mileage: input.mileage,
                source: 'service_log',
              }
            : null

        dispatch({ type: 'LOG_SERVICE', history, planId: plan?.id ?? null, reading })
      },

      snoozePlan(planId, days) {
        dispatch({
          type: 'SNOOZE_PLAN',
          planId,
          until: new Date(now.getTime() + days * DAY_MS).toISOString(),
        })
      },

      togglePlanEnabled(planId) {
        dispatch({ type: 'TOGGLE_PLAN_ENABLED', planId })
      },

      updatePlanIntervals(planId, patch) {
        dispatch({ type: 'UPDATE_PLAN_INTERVALS', planId, ...patch })
      },

      updateDiyProfile(patch) {
        dispatch({ type: 'UPDATE_DIY_PROFILE', patch })
      },

      updatePrefs(patch) {
        dispatch({ type: 'UPDATE_PREFS', patch })
      },

      reset() {
        dispatch({ type: 'RESET' })
      },
    }
  }, [state, now, stamp])

  return (
    <MockNowContext.Provider value={now}>
      <MockStateContext.Provider value={state}>
        <MockActionsContext.Provider value={actions}>{children}</MockActionsContext.Provider>
      </MockStateContext.Provider>
    </MockNowContext.Provider>
  )
}
