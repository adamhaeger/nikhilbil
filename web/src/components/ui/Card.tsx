import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Card entrance animation, staggered by index. */
  delayIndex?: number
  glow?: boolean
}

export function Card({
  className,
  children,
  delayIndex = 0,
  glow,
  style,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn('glass rounded-2xl animate-fade-up', glow && 'glow', className)}
      {...rest}
      style={{ animationDelay: `${Math.min(delayIndex, 8) * 45}ms`, ...style }}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">
          {title}
        </h2>
        {subtitle ? <p className="mt-1 text-sm text-muted/80">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('px-5 pb-5', className)}>{children}</div>
}
