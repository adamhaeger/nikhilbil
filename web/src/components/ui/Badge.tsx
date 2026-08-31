import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/cn'
import { STATUS_LABELS, VERDICT_LABELS } from '@/lib/format'
import type { DiyVerdict, ServiceStatus } from '@/types/domain'

/**
 * The single place status and DIY colours are allowed to come from. Variants are
 * keyed by the domain unions, so a new status cannot be rendered without a
 * colour decision being made here.
 */
const VARIANTS = {
  overdue: 'bg-status-overdue/15 text-status-overdue ring-status-overdue/35',
  due_soon: 'bg-status-due_soon/15 text-status-due_soon ring-status-due_soon/35',
  upcoming: 'bg-status-upcoming/15 text-status-upcoming ring-status-upcoming/35',
  snoozed: 'bg-status-snoozed/15 text-status-snoozed ring-status-snoozed/35',
  diy_ok: 'bg-diy-diy_ok/15 text-diy-diy_ok ring-diy-diy_ok/35',
  diy_stretch: 'bg-diy-diy_stretch/15 text-diy-diy_stretch ring-diy-diy_stretch/35',
  workshop: 'bg-diy-workshop/15 text-diy-workshop ring-diy-workshop/35',
  neutral: 'bg-white/5 text-muted ring-white/10',
  brand: 'bg-brand-400/15 text-brand-300 ring-brand-400/30',
} as const

export type BadgeVariant = keyof typeof VARIANTS

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ variant = 'neutral', children, className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: ServiceStatus }) {
  return (
    <Badge variant={status} data-testid={`status-${status}`}>
      {STATUS_LABELS[status]}
    </Badge>
  )
}

export function DiyBadge({
  verdict,
  reason,
  taskKey,
}: {
  verdict: DiyVerdict
  reason?: string
  taskKey?: string
}) {
  return (
    <Badge
      variant={verdict}
      title={reason}
      data-testid={taskKey ? `diy-verdict-${taskKey}` : undefined}
    >
      {VERDICT_LABELS[verdict]}
    </Badge>
  )
}
