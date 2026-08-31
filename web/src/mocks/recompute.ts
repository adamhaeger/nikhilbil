import { scoreTask } from '@/lib/diyScore'
import { computeNextDue, computeStatus } from '@/lib/intervals'
import type { ServiceTask, Vehicle, VehicleServicePlan } from '@/types/domain'

import type { Dataset } from './types'

/**
 * The mockup's stand-in for the PRD's nightly cron plus record-lifecycle hooks
 * (§P0-8). Every mutating action ends by calling this, so due dates, statuses
 * and DIY verdicts are never stale.
 *
 * It is a pure function of the stored fields — `last_done_*`, the intervals, the
 * snooze and the DIY profile — and it never touches `created`/`updated`. That is
 * what makes it idempotent: running it twice produces deeply-equal records
 * (PRD line 200).
 */
export function recompute(state: Dataset, now: Date): Dataset {
  const vehicleById = new Map<string, Vehicle>(state.vehicles.map((v) => [v.id, v]))
  const taskById = new Map<string, ServiceTask>(state.service_tasks.map((t) => [t.id, t]))

  const plans: VehicleServicePlan[] = state.vehicle_service_plans.map((plan) => {
    const vehicle = vehicleById.get(plan.vehicle)
    if (!vehicle) return plan

    const withDue: VehicleServicePlan = { ...plan, ...computeNextDue(plan) }

    const status = computeStatus(withDue, {
      now,
      currentMileage: vehicle.current_mileage,
    })

    const task = plan.service_task ? taskById.get(plan.service_task) : undefined
    const score = task
      ? scoreTask(task, state.diy_profile)
      : {
          verdict: 'workshop' as const,
          reason: 'Custom task — no catalogue entry to score against, so assume a workshop.',
        }

    return {
      ...withDue,
      status,
      diy_verdict: score.verdict,
      diy_reason: score.reason,
    }
  })

  return { ...state, vehicle_service_plans: plans }
}
