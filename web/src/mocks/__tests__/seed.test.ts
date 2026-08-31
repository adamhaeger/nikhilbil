import { describe, expect, it } from 'vitest'

import { buildSeed } from '@/mocks/seed/buildSeed'
import { lookupVin } from '@/mocks/seed/vinLookup'
import { FROZEN_NOW } from '@/test/factories'

const seed = buildSeed(FROZEN_NOW)

describe('buildSeed', () => {
  it('yields the demo dataset at the expected volumes', () => {
    expect(seed.vehicles).toHaveLength(3)
    expect(seed.service_tasks.length).toBeGreaterThanOrEqual(14)
    expect(seed.vehicle_service_plans.length).toBeGreaterThanOrEqual(25)
    expect(seed.service_history.length).toBeGreaterThanOrEqual(10)
    expect(seed.mileage_readings.length).toBeGreaterThan(0)
  })

  it('is deterministic — two builds at the same instant are identical', () => {
    expect(buildSeed(FROZEN_NOW)).toEqual(buildSeed(FROZEN_NOW))
  })

  it('shows exactly 2 overdue and at least 3 due_soon entries at the frozen now', () => {
    const byStatus = (s: string) =>
      seed.vehicle_service_plans.filter((p) => p.enabled && p.status === s)
    expect(byStatus('overdue')).toHaveLength(2)
    expect(byStatus('due_soon').length).toBeGreaterThanOrEqual(3)
  })

  it('seeds exactly one snoozed entry so the Snoozed toggle has something to show', () => {
    expect(seed.vehicle_service_plans.filter((p) => p.status === 'snoozed')).toHaveLength(1)
  })

  it('gives the EV no oil-change or spark-plug entries (PRD line 135)', () => {
    const ev = seed.vehicles.find((v) => v.fuel_type === 'electric')
    expect(ev).toBeDefined()

    const taskKeyById = new Map(seed.service_tasks.map((t) => [t.id, t.key]))
    const evKeys = seed.vehicle_service_plans
      .filter((p) => p.vehicle === ev!.id)
      .map((p) => (p.service_task ? taskKeyById.get(p.service_task) : p.custom_name))

    expect(evKeys).not.toContain('engine_oil')
    expect(evKeys).not.toContain('spark_plugs')
    expect(evKeys.length).toBeGreaterThan(0)
  })

  it('references only real vehicles and real catalogue tasks', () => {
    const vehicleIds = new Set(seed.vehicles.map((v) => v.id))
    const taskIds = new Set(seed.service_tasks.map((t) => t.id))

    for (const plan of seed.vehicle_service_plans) {
      expect(vehicleIds.has(plan.vehicle)).toBe(true)
      if (plan.service_task) expect(taskIds.has(plan.service_task)).toBe(true)
    }
    for (const row of seed.service_history) {
      expect(vehicleIds.has(row.vehicle)).toBe(true)
      if (row.service_task) expect(taskIds.has(row.service_task)).toBe(true)
    }
    for (const reading of seed.mileage_readings) {
      expect(vehicleIds.has(reading.vehicle)).toBe(true)
    }
  })

  it('covers every service category in the catalogue', () => {
    const categories = new Set(seed.service_tasks.map((t) => t.category))
    for (const c of [
      'fluids',
      'brakes',
      'engine',
      'tyres',
      'filters',
      'electrical',
      'inspection',
      'bodywork',
    ]) {
      expect(categories.has(c as never)).toBe(true)
    }
  })

  it('ships a workshop_only task and a task gated behind a tool the demo profile lacks', () => {
    expect(seed.service_tasks.filter((t) => t.workshop_only).length).toBeGreaterThanOrEqual(2)
    const cambelt = seed.service_tasks.find((t) => t.key === 'cambelt')
    expect(cambelt?.required_tools).toContain('torque wrench')
    expect(seed.diy_profile.owned_tools).not.toContain('torque wrench')
  })

  it('gives every plan entry a DIY verdict and a human-readable reason', () => {
    for (const plan of seed.vehicle_service_plans) {
      expect(['diy_ok', 'diy_stretch', 'workshop']).toContain(plan.diy_verdict)
      expect(plan.diy_reason.length).toBeGreaterThan(0)
    }
  })
})

describe('lookupVin', () => {
  it('resolves a known VIN from the fixture', async () => {
    const known = 'WAUZZZ8V5KA123456'
    const result = await lookupVin(known)
    expect(result).not.toBeNull()
    expect(result?.make).toBeTruthy()
    expect(result?.model).toBeTruthy()
    expect(result?.year).toBeGreaterThan(1990)
  })

  it('resolves null for an unknown VIN so the manual path is reachable', async () => {
    await expect(lookupVin('00000000000000000')).resolves.toBeNull()
  })
})
