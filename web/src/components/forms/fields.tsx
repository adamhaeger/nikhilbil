import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

const FIELD =
  'w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-ink ring-1 ring-inset ring-white/10 placeholder:text-muted/60 focus:ring-brand-400'

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: ReactNode
  error?: string | null
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
        {label}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-status-overdue">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted/80">{hint}</span>
      ) : null}
    </label>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(FIELD, className)} {...rest} />
}

export function Select({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(FIELD, 'appearance-none', className)} {...rest}>
      {children}
    </select>
  )
}

export function Checkbox({
  label,
  ...rest
}: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2 text-sm ring-1 ring-inset ring-white/10 hover:bg-white/10">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-white/20 bg-transparent accent-brand-400"
        {...rest}
      />
      <span>{label}</span>
    </label>
  )
}
