import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

export function StatTile({
  label,
  value,
  delta,
  tone = 'brand',
  glow = false,
  delayIndex = 0,
  testId,
}: {
  label: string
  value: ReactNode
  delta?: ReactNode
  tone?: 'brand' | 'danger' | 'warn' | 'ok'
  glow?: boolean
  delayIndex?: number
  testId?: string
}) {
  const toneRing = {
    brand: 'from-brand-400/25',
    danger: 'from-status-overdue/30',
    warn: 'from-status-due_soon/25',
    ok: 'from-diy-diy_ok/25',
  }[tone]

  const toneText = {
    brand: 'text-brand-300',
    danger: 'text-status-overdue',
    warn: 'text-status-due_soon',
    ok: 'text-diy-diy_ok',
  }[tone]

  return (
    <div
      data-testid={testId}
      className={cn(
        'glass relative overflow-hidden rounded-2xl p-5 animate-fade-up',
        glow && (tone === 'danger' ? 'glow-danger' : 'glow'),
      )}
      style={{ animationDelay: `${delayIndex * 60}ms` }}
    >
      <div
        className={cn(
          'pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-gradient-to-br to-transparent blur-2xl',
          toneRing,
        )}
        aria-hidden="true"
      />
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className={cn('stat-value mt-2 text-3xl font-semibold sm:text-4xl', toneText)}>
        {value}
      </p>
      {delta ? <p className="mt-1 text-sm text-muted">{delta}</p> : null}
    </div>
  )
}
