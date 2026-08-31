import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { useDashboardStats, useVehicles } from '@/mocks/hooks'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '◈' },
  { to: '/garage', label: 'Garage', icon: '⌂' },
  { to: '/timeline', label: 'Timeline', icon: '≡' },
  { to: '/history', label: 'History', icon: '⏱' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
]

/** Never let anyone mistake the prototype for a working backend. */
function MockPill() {
  return (
    <span
      data-testid="mock-data-pill"
      title="Every record in this prototype is generated in memory. Refresh and it resets."
      className="inline-flex items-center gap-1.5 rounded-full bg-status-due_soon/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-status-due_soon ring-1 ring-inset ring-status-due_soon/35"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-status-due_soon" aria-hidden="true" />
      Mock data
    </span>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const vehicles = useVehicles()
  const stats = useDashboardStats()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-full">
      {/* Sidebar — md and up */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-hairline px-3 py-5 transition-[width] duration-200 md:flex',
          collapsed ? 'w-[76px]' : 'w-[232px]',
        )}
      >
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-500 text-lg font-black text-slate-950">
            N
          </span>
          {!collapsed ? (
            <span className="brand-text text-lg font-bold tracking-tight">NikhilBil</span>
          ) : null}
        </div>

        <nav className="flex-1 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'bg-gradient-to-r from-brand-400/20 to-brand-500/10 text-brand-300 ring-1 ring-inset ring-brand-400/30'
                    : 'text-muted hover:bg-white/5 hover:text-ink',
                )
              }
            >
              <span className="w-4 text-center" aria-hidden="true">
                {item.icon}
              </span>
              {!collapsed ? <span>{item.label}</span> : null}
              {item.to === '/timeline' && stats.overdueCount > 0 && !collapsed ? (
                <span className="ml-auto rounded-full bg-status-overdue/20 px-1.5 text-xs text-status-overdue tabnum">
                  {stats.overdueCount}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="mt-4 rounded-xl px-3 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-ink"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? '»' : '« Collapse'}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-hairline bg-app/70 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <span className="brand-text text-base font-bold md:hidden">NikhilBil</span>

            <label className="ml-auto flex items-center gap-2 md:ml-0">
              <span className="sr-only">Jump to vehicle</span>
              <select
                aria-label="Jump to vehicle"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) navigate(`/vehicle/${e.target.value}`)
                  e.target.value = ''
                }}
                className="rounded-xl bg-white/5 px-3 py-1.5 text-sm text-ink ring-1 ring-inset ring-white/10"
              >
                <option value="">Jump to vehicle…</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nickname}
                  </option>
                ))}
              </select>
            </label>

            <div className="ml-auto flex items-center gap-3">
              <MockPill />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-10">{children}</main>
      </div>

      {/* Bottom tab bar — below md */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-app/90 backdrop-blur-xl md:hidden">
        <ul className="flex">
          {NAV.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 py-2.5 text-[11px]',
                    isActive ? 'text-brand-300' : 'text-muted',
                  )
                }
              >
                <span className="text-base" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
