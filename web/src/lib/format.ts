/**
 * Display formatting, centralised so units live in exactly one place.
 * PRD cross-cutting rules: distance in kilometres, money in minor units with an
 * ISO code, timestamps ISO-8601 UTC.
 *
 * Grouping and month names are done by hand rather than via `Intl` so output is
 * identical in the browser, in jsdom and in CI regardless of system locale.
 */

import { AVG_MONTH_DAYS, DAY_MS } from './intervals'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** 142300 -> "142 300". */
export function groupDigits(value: number): string {
  const rounded = Math.round(value)
  const sign = rounded < 0 ? '-' : ''
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export function formatKm(km: number | null | undefined): string {
  if (km === null || km === undefined || Number.isNaN(km)) return '—'
  return `${groupDigits(km)} km`
}

/** Minor units in, human currency out. 120000 SEK öre -> "1 200 kr". */
export function formatMoney(minorUnits: number, currency = 'SEK'): string {
  const major = minorUnits / 100
  const amount = groupDigits(major)
  return currency === 'SEK' ? `${amount} kr` : `${amount} ${currency}`
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`

function humaniseSpan(days: number): string {
  if (days < 14) return plural(days, 'day')
  if (days < 60) return plural(Math.round(days / 7), 'week')
  return plural(Math.round(days / AVG_MONTH_DAYS), 'month')
}

/** "in 12 days", "3 weeks overdue", "due today". */
export function formatRelativeDue(
  date: Date | string | null | undefined,
  now: Date,
): string {
  if (!date) return 'no due date'

  const target = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(target.getTime())) return 'no due date'

  const days = Math.round((target.getTime() - now.getTime()) / DAY_MS)
  if (days === 0) return 'due today'
  if (days > 0) return `in ${humaniseSpan(days)}`
  return `${humaniseSpan(-days)} overdue`
}

/** "28 Aug 2026" — stable across locales. */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "Aug 26" — for chart axes. */
export function formatMonthLabel(date: Date): string {
  return `${MONTHS[date.getUTCMonth()]} ${String(date.getUTCFullYear()).slice(2)}`
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export const STATUS_LABELS: Record<string, string> = {
  overdue: 'Overdue',
  due_soon: 'Due soon',
  upcoming: 'Upcoming',
  snoozed: 'Snoozed',
}

export const VERDICT_LABELS: Record<string, string> = {
  diy_ok: 'DIY ok',
  diy_stretch: 'DIY stretch',
  workshop: 'Workshop',
}

export const CATEGORY_LABELS: Record<string, string> = {
  fluids: 'Fluids',
  brakes: 'Brakes',
  engine: 'Engine',
  tyres: 'Tyres',
  filters: 'Filters',
  electrical: 'Electrical',
  inspection: 'Inspection',
  bodywork: 'Bodywork',
}
