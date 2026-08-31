import { describe, expect, it } from 'vitest'

import { formatDate, formatKm, formatMoney, formatRelativeDue } from '@/lib/format'
import { FROZEN_NOW, daysFrom } from '@/test/factories'

const NOW = FROZEN_NOW

describe('formatKm', () => {
  it('groups thousands', () => {
    expect(formatKm(142_300)).toBe('142 300 km')
  })

  it('handles small values and zero', () => {
    expect(formatKm(900)).toBe('900 km')
    expect(formatKm(0)).toBe('0 km')
  })

  it('rounds fractional kilometres', () => {
    expect(formatKm(1234.6)).toBe('1 235 km')
  })

  it('renders a dash for an unknown distance', () => {
    expect(formatKm(null)).toBe('—')
  })
})

describe('formatMoney', () => {
  it('converts SEK minor units to kronor', () => {
    expect(formatMoney(120_000, 'SEK')).toBe('1 200 kr')
    expect(formatMoney(89_000, 'SEK')).toBe('890 kr')
    expect(formatMoney(0, 'SEK')).toBe('0 kr')
  })

  it('defaults to SEK', () => {
    expect(formatMoney(120_000)).toBe('1 200 kr')
  })

  it('falls back to the ISO code for other currencies', () => {
    expect(formatMoney(50_000, 'EUR')).toBe('500 EUR')
  })
})

describe('formatRelativeDue', () => {
  it('describes a due date today', () => {
    expect(formatRelativeDue(NOW, NOW)).toBe('due today')
  })

  it('describes near-future dates in days', () => {
    expect(formatRelativeDue(daysFrom(NOW, 12), NOW)).toBe('in 12 days')
    expect(formatRelativeDue(daysFrom(NOW, 1), NOW)).toBe('in 1 day')
  })

  it('describes mid-range dates in weeks', () => {
    expect(formatRelativeDue(daysFrom(NOW, 21), NOW)).toBe('in 3 weeks')
  })

  it('describes far-future dates in months', () => {
    expect(formatRelativeDue(daysFrom(NOW, 200), NOW)).toBe('in 7 months')
  })

  it('uses "overdue" wording for past dates', () => {
    expect(formatRelativeDue(daysFrom(NOW, -21), NOW)).toBe('3 weeks overdue')
    expect(formatRelativeDue(daysFrom(NOW, -1), NOW)).toBe('1 day overdue')
    expect(formatRelativeDue(daysFrom(NOW, -400), NOW)).toBe('13 months overdue')
  })

  it('handles a missing date', () => {
    expect(formatRelativeDue(null, NOW)).toBe('no due date')
  })
})

describe('formatDate', () => {
  it('renders a stable, locale-independent date', () => {
    expect(formatDate('2026-08-28T09:00:00Z')).toBe('28 Aug 2026')
  })

  it('handles a missing date', () => {
    expect(formatDate(null)).toBe('—')
  })
})
