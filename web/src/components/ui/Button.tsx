import type { ButtonHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-brand-400 to-brand-500 text-slate-950 font-semibold hover:brightness-110 shadow-[0_10px_30px_-12px_rgba(34,211,238,0.8)]',
  ghost: 'bg-white/5 text-ink hover:bg-white/10 ring-1 ring-inset ring-white/10',
  danger:
    'bg-status-overdue/15 text-status-overdue hover:bg-status-overdue/25 ring-1 ring-inset ring-status-overdue/35',
} as const

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
} as const

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

export function Button({
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    />
  )
}
