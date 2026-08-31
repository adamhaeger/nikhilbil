import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MockDataProvider } from '@/mocks/MockDataProvider'
import { useMockActions, useMockState, useTimeline } from '@/mocks/hooks'
import { buildSeed } from '@/mocks/seed/buildSeed'
import { FROZEN_NOW } from '@/test/factories'

const NOW = FROZEN_NOW

function wrapper({ children }: { children: ReactNode }) {
  return <MockDataProvider now={NOW}>{children}</MockDataProvider>
}

function setup() {
  return renderHook(
    () => ({
      state: useMockState(),
      actions: useMockActions(),
      timeline: useTimeline(),
      snoozedTimeline: useTimeline({ includeSnoozed: true }),
    }),
    { wrapper },
  )
}

const planId = (vehicle: string, taskKey: string) => `plan_${vehicle}_${taskKey}`

describe('UPDATE_MILEAGE', () => {
  it('flips an entry to overdue once the odometer passes its due mileage', () => {
    const { result } = setup()
    const target = () =>
      result.current.state.vehicle_service_plans.find(
        (p) => p.id === planId('veh_volvo', 'brake_fluid'),
      )!

    expect(target().status).not.toBe('overdue')
    const dueMileage = target().next_due_mileage!
    expect(dueMileage).toBeGreaterThan(0)

    act(() => {
      result.current.actions.updateMileage({
        vehicleId: 'veh_volvo',
        mileage: dueMileage + 500,
      })
    })

    expect(target().status).toBe('overdue')
    expect(
      result.current.state.vehicles.find((v) => v.id === 'veh_volvo')!.current_mileage,
    ).toBe(dueMileage + 500)
  })

  it('rejects a lower reading without the correction flag and leaves state unchanged', () => {
    const { result } = setup()
    const before = result.current.state

    let accepted = true
    act(() => {
      accepted = result.current.actions.updateMileage({
        vehicleId: 'veh_volvo',
        mileage: 10,
      })
    })

    expect(accepted).toBe(false)
    expect(result.current.state).toEqual(before)
  })

  it('accepts a lower reading when the odometer is flagged as corrected', () => {
    const { result } = setup()

    let accepted = false
    act(() => {
      accepted = result.current.actions.updateMileage({
        vehicleId: 'veh_volvo',
        mileage: 10,
        corrected: true,
      })
    })

    expect(accepted).toBe(true)
    expect(
      result.current.state.vehicles.find((v) => v.id === 'veh_volvo')!.current_mileage,
    ).toBe(10)
  })
})

describe('LOG_SERVICE', () => {
  it('adds a history row and rolls the plan entry forward', () => {
    const { result } = setup()
    const id = planId('veh_volvo', 'engine_oil')
    const historyBefore = result.current.state.service_history.length

    act(() => {
      result.current.actions.logService({
        vehicleId: 'veh_volvo',
        planId: id,
        performed_at: NOW.toISOString(),
        mileage: 270_000,
        did_it_myself: true,
        cost: 89_000,
      })
    })

    const plan = result.current.state.vehicle_service_plans.find((p) => p.id === id)!
    expect(plan.last_done_at).toBe(NOW.toISOString())
    expect(plan.last_done_mileage).toBe(270_000)
    // 12 months / 15 000 km from the logged values.
    expect(plan.next_due_at).toBe('2027-08-28T09:00:00.000Z')
    expect(plan.next_due_mileage).toBe(285_000)
    expect(plan.status).toBe('upcoming')

    expect(result.current.state.service_history).toHaveLength(historyBefore + 1)
    expect(result.current.state.service_history[0].plan_entry).toBe(id)
  })
})

describe('SNOOZE_PLAN', () => {
  it('snoozes an entry out of the default timeline and back under the toggle', () => {
    const { result } = setup()
    const id = planId('veh_volvo', 'engine_oil')

    act(() => {
      result.current.actions.snoozePlan(id, 30)
    })

    const plan = result.current.state.vehicle_service_plans.find((p) => p.id === id)!
    expect(plan.status).toBe('snoozed')
    expect(plan.snoozed_until).toBe(
      new Date(NOW.getTime() + 30 * 86_400_000).toISOString(),
    )

    expect(result.current.timeline.some((e) => e.id === id)).toBe(false)
    expect(result.current.snoozedTimeline.some((e) => e.id === id)).toBe(true)
  })
})

describe('UPDATE_DIY_PROFILE', () => {
  it('flips at least one entry from workshop to diy_ok when skill goes 2 -> 4', () => {
    const { result } = setup()

    expect(result.current.state.diy_profile.skill_level).toBe(2)
    const before = new Map(
      result.current.state.vehicle_service_plans.map((p) => [p.id, p.diy_verdict]),
    )

    act(() => {
      result.current.actions.updateDiyProfile({ skill_level: 4 })
    })

    const flipped = result.current.state.vehicle_service_plans.filter(
      (p) => before.get(p.id) === 'workshop' && p.diy_verdict === 'diy_ok',
    )
    expect(flipped.length).toBeGreaterThanOrEqual(1)
  })

  it('leaves workshop_only tasks at workshop however high the skill', () => {
    const { result } = setup()

    act(() => {
      result.current.actions.updateDiyProfile({
        skill_level: 5,
        owned_tools: [
          'socket set',
          'torque wrench',
          'trolley jack',
          'axle stands',
          'oil drain pan',
          'OBD reader',
          'engine support bar',
          'impact wrench',
        ],
        has_workspace: 'garage',
      })
    })

    const inspection = result.current.state.vehicle_service_plans.find(
      (p) => p.id === planId('veh_volvo', 'annual_inspection'),
    )!
    expect(inspection.diy_verdict).toBe('workshop')
  })
})

describe('ADD_VEHICLE', () => {
  it('seeds plan entries from the catalogue', () => {
    const { result } = setup()

    let newId = ''
    act(() => {
      newId = result.current.actions.addVehicle({
        nickname: 'Saaben',
        make: 'Saab',
        model: '9-3',
        year: 2008,
        engine: '1.9 TiD',
        fuel_type: 'diesel',
        transmission: 'manual',
        current_mileage: 180_000,
      })
    })

    expect(result.current.state.vehicles).toHaveLength(4)
    const plans = result.current.state.vehicle_service_plans.filter(
      (p) => p.vehicle === newId,
    )
    expect(plans.length).toBeGreaterThanOrEqual(10)
    expect(plans.every((p) => p.next_due_at !== null || p.next_due_mileage !== null)).toBe(
      true,
    )
  })

  it('seeds no oil or spark-plug entries for an EV', () => {
    const { result } = setup()

    let newId = ''
    act(() => {
      newId = result.current.actions.addVehicle({
        nickname: 'Zoe',
        make: 'Renault',
        model: 'Zoe',
        year: 2020,
        engine: 'R135',
        fuel_type: 'electric',
        transmission: 'automatic',
        current_mileage: 40_000,
      })
    })

    const taskKeyById = new Map(
      result.current.state.service_tasks.map((t) => [t.id, t.key]),
    )
    const keys = result.current.state.vehicle_service_plans
      .filter((p) => p.vehicle === newId)
      .map((p) => taskKeyById.get(p.service_task ?? ''))

    expect(keys.length).toBeGreaterThan(0)
    expect(keys).not.toContain('engine_oil')
    expect(keys).not.toContain('spark_plugs')
  })
})

describe('DELETE_VEHICLE', () => {
  it('cascades to plans, readings and history', () => {
    const { result } = setup()

    act(() => {
      result.current.actions.deleteVehicle('veh_tesla')
    })

    const s = result.current.state
    expect(s.vehicles.some((v) => v.id === 'veh_tesla')).toBe(false)
    expect(s.vehicle_service_plans.some((p) => p.vehicle === 'veh_tesla')).toBe(false)
    expect(s.mileage_readings.some((r) => r.vehicle === 'veh_tesla')).toBe(false)
    expect(s.service_history.some((h) => h.vehicle === 'veh_tesla')).toBe(false)
  })
})

describe('RESET', () => {
  it('restores state deeply equal to the seed', () => {
    const { result } = setup()

    act(() => {
      result.current.actions.deleteVehicle('veh_tesla')
      result.current.actions.updateDiyProfile({ skill_level: 5 })
    })
    expect(result.current.state).not.toEqual(buildSeed(NOW))

    act(() => {
      result.current.actions.reset()
    })
    expect(result.current.state).toEqual(buildSeed(NOW))
  })
})
