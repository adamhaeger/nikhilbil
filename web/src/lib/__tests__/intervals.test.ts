import { describe, expect, it } from 'vitest'

import {
  addMonths,
  bucketFor,
  computeNextDue,
  computeStatus,
  deriveKmPerDay,
  effectiveDueDate,
  rollForward,
} from '@/lib/intervals'
import { recompute } from '@/mocks/recompute'
import { buildSeed } from '@/mocks/seed/buildSeed'
import {
  FROZEN_NOW,
  isoDaysFrom,
  makePlan,
  makeReading,
  makeVehicle,
} from '@/test/factories'
import type { DueBucket } from '@/types/view'

const NOW = FROZEN_NOW

describe('deriveKmPerDay', () => {
  const vehicle = makeVehicle({ annual_mileage_estimate: 18_250 }) // 50 km/day fallback

  it('uses the observed rate with 2 readings spanning 90 days', () => {
    const readings = [
      makeReading({ id: 'r1', recorded_at: isoDaysFrom(NOW, -90), mileage: 100_000 }),
      makeReading({ id: 'r2', recorded_at: isoDaysFrom(NOW, 0), mileage: 109_000 }),
    ]
    expect(deriveKmPerDay(readings, vehicle)).toBeCloseTo(100, 6) // 9000 km / 90 days
  })

  it('falls back to the annual estimate when readings span less than 30 days', () => {
    const readings = [
      makeReading({ id: 'r1', recorded_at: isoDaysFrom(NOW, -10), mileage: 100_000 }),
      makeReading({ id: 'r2', recorded_at: isoDaysFrom(NOW, 0), mileage: 101_000 }),
    ]
    expect(deriveKmPerDay(readings, vehicle)).toBeCloseTo(50, 6)
  })

  it('falls back with a single reading', () => {
    expect(deriveKmPerDay([makeReading()], vehicle)).toBeCloseTo(50, 6)
  })

  it('falls back with zero readings', () => {
    expect(deriveKmPerDay([], vehicle)).toBeCloseTo(50, 6)
  })

  it('never returns zero or a negative rate', () => {
    const readings = [
      makeReading({ id: 'r1', recorded_at: isoDaysFrom(NOW, -90), mileage: 100_000 }),
      makeReading({ id: 'r2', recorded_at: isoDaysFrom(NOW, 0), mileage: 100_000 }),
    ]
    expect(deriveKmPerDay(readings, vehicle)).toBeGreaterThan(0)
  })
})

describe('addMonths', () => {
  it('adds whole months', () => {
    expect(addMonths(new Date('2026-01-15T00:00:00Z'), 12).toISOString()).toBe(
      '2027-01-15T00:00:00.000Z',
    )
  })

  it('clamps to the end of a shorter month', () => {
    expect(addMonths(new Date('2026-01-31T00:00:00Z'), 1).toISOString()).toBe(
      '2026-02-28T00:00:00.000Z',
    )
  })
})

describe('computeNextDue', () => {
  it('handles a months-only interval', () => {
    const plan = makePlan({
      interval_months: 12,
      interval_km: null,
      last_done_at: '2026-01-10T00:00:00.000Z',
      last_done_mileage: 100_000,
    })
    expect(computeNextDue(plan)).toEqual({
      next_due_at: '2027-01-10T00:00:00.000Z',
      next_due_mileage: null,
    })
  })

  it('handles a km-only interval', () => {
    const plan = makePlan({
      interval_months: null,
      interval_km: 15_000,
      last_done_at: '2026-01-10T00:00:00.000Z',
      last_done_mileage: 100_000,
    })
    expect(computeNextDue(plan)).toEqual({
      next_due_at: null,
      next_due_mileage: 115_000,
    })
  })

  it('handles both intervals', () => {
    const plan = makePlan({
      interval_months: 6,
      interval_km: 10_000,
      last_done_at: '2026-01-10T00:00:00.000Z',
      last_done_mileage: 100_000,
    })
    expect(computeNextDue(plan)).toEqual({
      next_due_at: '2026-07-10T00:00:00.000Z',
      next_due_mileage: 110_000,
    })
  })

  it('returns a null due date when last_done_at is null', () => {
    const plan = makePlan({ last_done_at: null, last_done_mileage: null })
    expect(computeNextDue(plan)).toEqual({ next_due_at: null, next_due_mileage: null })
  })
})

describe('computeStatus', () => {
  const ctx = { now: NOW, currentMileage: 100_000, kmPerDay: 50 }

  type Row = {
    name: string
    plan: Partial<ReturnType<typeof makePlan>>
    currentMileage?: number
    expected: string
  }

  const rows: Row[] = [
    {
      name: 'past due date -> overdue',
      plan: { next_due_at: isoDaysFrom(NOW, -1), next_due_mileage: null },
      expected: 'overdue',
    },
    {
      name: 'long past due date -> overdue',
      plan: { next_due_at: isoDaysFrom(NOW, -400), next_due_mileage: null },
      expected: 'overdue',
    },
    {
      name: 'mileage past due mileage, date far in the future -> overdue',
      plan: { next_due_at: isoDaysFrom(NOW, 300), next_due_mileage: 99_000 },
      expected: 'overdue',
    },
    {
      name: '20 days out -> due_soon',
      plan: { next_due_at: isoDaysFrom(NOW, 20), next_due_mileage: 200_000 },
      expected: 'due_soon',
    },
    {
      name: 'exactly 30 days out -> due_soon',
      plan: { next_due_at: isoDaysFrom(NOW, 30), next_due_mileage: null },
      expected: 'due_soon',
    },
    {
      name: '400 km remaining -> due_soon',
      plan: { next_due_at: isoDaysFrom(NOW, 300), next_due_mileage: 100_400 },
      expected: 'due_soon',
    },
    {
      name: 'exactly 1000 km remaining -> due_soon',
      plan: { next_due_at: null, next_due_mileage: 101_000 },
      expected: 'due_soon',
    },
    {
      name: '200 days and 20 000 km out -> upcoming',
      plan: { next_due_at: isoDaysFrom(NOW, 200), next_due_mileage: 120_000 },
      expected: 'upcoming',
    },
    {
      name: '31 days out, no mileage interval -> upcoming',
      plan: { next_due_at: isoDaysFrom(NOW, 31), next_due_mileage: null },
      expected: 'upcoming',
    },
    {
      name: '1001 km remaining, no date interval -> upcoming',
      plan: { next_due_at: null, next_due_mileage: 101_001 },
      expected: 'upcoming',
    },
    {
      name: 'no intervals at all -> upcoming',
      plan: { next_due_at: null, next_due_mileage: null },
      expected: 'upcoming',
    },
    {
      name: 'snoozed_until in the future beats overdue',
      plan: {
        next_due_at: isoDaysFrom(NOW, -400),
        next_due_mileage: 90_000,
        snoozed_until: isoDaysFrom(NOW, 7),
      },
      expected: 'snoozed',
    },
    {
      name: 'snoozed_until in the future beats due_soon',
      plan: { next_due_at: isoDaysFrom(NOW, 5), snoozed_until: isoDaysFrom(NOW, 30) },
      expected: 'snoozed',
    },
    {
      name: 'snoozed_until in the past falls back to the real status',
      plan: {
        next_due_at: isoDaysFrom(NOW, -3),
        next_due_mileage: null,
        snoozed_until: isoDaysFrom(NOW, -1),
      },
      expected: 'overdue',
    },
    {
      name: 'snoozed_until in the past on a healthy entry -> upcoming',
      plan: {
        next_due_at: isoDaysFrom(NOW, 300),
        next_due_mileage: 150_000,
        snoozed_until: isoDaysFrom(NOW, -1),
      },
      expected: 'upcoming',
    },
  ]

  it.each(rows)('$name', ({ plan, currentMileage, expected }) => {
    expect(
      computeStatus(makePlan(plan), {
        ...ctx,
        currentMileage: currentMileage ?? ctx.currentMileage,
      }),
    ).toBe(expected)
  })
})

describe('effectiveDueDate', () => {
  const ctx = { now: NOW, currentMileage: 100_000, kmPerDay: 50 }

  it('returns the earlier of the date-due and the projected mileage-due', () => {
    // 500 km remaining at 50 km/day = 10 days, which beats the 300-day date.
    const plan = makePlan({
      next_due_at: isoDaysFrom(NOW, 300),
      next_due_mileage: 100_500,
    })
    const due = effectiveDueDate(plan, ctx)
    expect(due).not.toBeNull()
    expect((due!.getTime() - NOW.getTime()) / 86_400_000).toBeCloseTo(10, 3)
  })

  it('returns the date-due when it is earlier', () => {
    const plan = makePlan({ next_due_at: isoDaysFrom(NOW, 5), next_due_mileage: 150_000 })
    expect(effectiveDueDate(plan, ctx)!.toISOString()).toBe(isoDaysFrom(NOW, 5))
  })

  it('returns null when neither is set', () => {
    expect(
      effectiveDueDate(makePlan({ next_due_at: null, next_due_mileage: null }), ctx),
    ).toBeNull()
  })
})

describe('bucketFor', () => {
  const cases: Array<[number, DueBucket]> = [
    [-1, 'overdue'],
    [-120, 'overdue'],
    [0, 'due_now'],
    [30, 'due_now'],
    [31, 'next_3_months'],
    [90, 'next_3_months'],
    [91, 'next_12_months'],
    [365, 'next_12_months'],
    [366, 'later'],
    [1200, 'later'],
  ]

  it.each(cases)('day %i -> %s', (days, expected) => {
    expect(bucketFor(new Date(NOW.getTime() + days * 86_400_000), NOW)).toBe(expected)
  })

  it('buckets an unknown due date as later', () => {
    expect(bucketFor(null, NOW)).toBe('later')
  })
})

describe('rollForward', () => {
  it('moves a 12-month / 15 000 km task on from the logged values', () => {
    const plan = makePlan({
      interval_months: 12,
      interval_km: 15_000,
      last_done_at: '2024-01-01T00:00:00.000Z',
      last_done_mileage: 80_000,
      snoozed_until: isoDaysFrom(NOW, 10),
    })

    const rolled = rollForward(plan, {
      performed_at: '2026-08-28T09:00:00.000Z',
      mileage: 142_300,
    })

    expect(rolled.last_done_at).toBe('2026-08-28T09:00:00.000Z')
    expect(rolled.last_done_mileage).toBe(142_300)
    expect(rolled.next_due_at).toBe('2027-08-28T09:00:00.000Z')
    expect(rolled.next_due_mileage).toBe(157_300)
    expect(rolled.snoozed_until).toBeNull()
  })
})

describe('recompute idempotency (PRD line 200)', () => {
  it('produces deeply-equal plan records when run twice', () => {
    const seed = buildSeed(NOW)
    const once = recompute(seed, NOW)
    const twice = recompute(once, NOW)
    expect(twice.vehicle_service_plans).toEqual(once.vehicle_service_plans)
  })
})
