import type { ReactNode } from 'react'

export function EmptyState({
  icon = '🧰',
  title,
  body,
  action,
}: {
  icon?: ReactNode
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="glass flex flex-col items-center justify-center rounded-2xl px-6 py-14 text-center animate-fade-up">
      <div
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-2xl ring-1 ring-inset ring-white/10"
        aria-hidden="true"
      >
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {body ? <p className="mt-2 max-w-sm text-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
