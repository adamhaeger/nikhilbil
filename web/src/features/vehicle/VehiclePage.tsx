import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { LogServiceModal } from '@/components/modals/LogServiceModal'
import { UpdateMileageModal } from '@/components/modals/UpdateMileageModal'
import { EntryDetailsDrawer } from '@/components/timeline/EntryDetailsDrawer'
import { TimelineRow } from '@/components/timeline/TimelineRow'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { NotFound } from '@/features/NotFound'
import { HistoryPage } from '@/features/history/HistoryPage'
import { cn } from '@/lib/cn'
import { CATEGORY_LABELS, VERDICT_LABELS, formatDate, formatKm } from '@/lib/format'
import { useKmPerDay, useMockActions, useTimeline, useVehicle } from '@/mocks/hooks'
import type { DiyVerdict, ServiceCategory } from '@/types/domain'
import type { TimelineEntry } from '@/types/view'

const TABS = ['timeline', 'history', 'plan'] as const
type Tab = (typeof TABS)[number]

export function VehiclePage() {
  const { id } = useParams()
  const vehicle = useVehicle(id)
  const actions = useMockActions()
  const kmPerDay = useKmPerDay()

  const [tab, setTab] = useState<Tab>('timeline')
  const [mileageOpen, setMileageOpen] = useState(false)
  const [category, setCategory] = useState<ServiceCategory | 'all'>('all')
  const [verdict, setVerdict] = useState<DiyVerdict | 'all'>('all')
  const [logEntry, setLogEntry] = useState<TimelineEntry | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [details, setDetails] = useState<TimelineEntry | null>(null)

  const entries = useTimeline({ vehicleId: id, category, verdict })
  const planEntries = useTimeline({
    vehicleId: id,
    includeSnoozed: true,
    includeDisabled: true,
  })

  if (!vehicle) return <NotFound />

  const rate = kmPerDay.get(vehicle.id) ?? 0

  function openLog(entry: TimelineEntry) {
    setDetails(null)
    setLogEntry(entry)
    setLogOpen(true)
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <Card className="overflow-hidden">
        <div
          className={cn('h-32 bg-gradient-to-br sm:h-40', vehicle.accent)}
          aria-hidden="true"
        />
        <CardBody className="pt-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <Link to="/garage" className="text-xs text-brand-300 hover:underline">
                ← Garage
              </Link>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {vehicle.nickname}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {vehicle.make} {vehicle.model} · {vehicle.year} · {vehicle.engine}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="brand">{vehicle.fuel_type}</Badge>
                <Badge variant="neutral">{vehicle.transmission}</Badge>
                {vehicle.plate ? <Badge variant="neutral">{vehicle.plate}</Badge> : null}
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-muted">Odometer</p>
              <p className="stat-value text-3xl font-semibold tabnum">
                {formatKm(vehicle.current_mileage)}
              </p>
              <p className="mt-1 text-xs text-muted tabnum">
                ~{Math.round(rate)} km/day · updated{' '}
                {formatDate(vehicle.mileage_updated_at)}
              </p>
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="primary" onClick={() => setMileageOpen(true)}>
                  Update mileage
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete ${vehicle.nickname}? Its plan, history and readings go with it.`,
                      )
                    ) {
                      actions.deleteVehicle(vehicle.id)
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      <div
        className="glass inline-flex rounded-xl p-1"
        role="tablist"
        aria-label="Vehicle sections"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm capitalize transition-colors',
              tab === t
                ? 'bg-gradient-to-r from-brand-400/25 to-brand-500/10 text-brand-300'
                : 'text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'timeline' ? (
        <Card>
          <CardHeader
            title="Timeline"
            subtitle="Filtered to this vehicle."
            action={
              <div className="flex gap-2">
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ServiceCategory | 'all')}
                  className="rounded-lg bg-white/5 px-2 py-1 text-xs ring-1 ring-inset ring-white/10"
                >
                  <option value="all">All categories</option>
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by DIY verdict"
                  value={verdict}
                  onChange={(e) => setVerdict(e.target.value as DiyVerdict | 'all')}
                  className="rounded-lg bg-white/5 px-2 py-1 text-xs ring-1 ring-inset ring-white/10"
                >
                  <option value="all">All verdicts</option>
                  {Object.entries(VERDICT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            }
          />
          <CardBody>
            {entries.length === 0 ? (
              <EmptyState
                icon="🔍"
                title="Nothing matches those filters"
                body="Widen the category or DIY filter to see this vehicle's plan."
              />
            ) : (
              <ul className="space-y-2">
                {entries.map((entry) => (
                  <TimelineRow
                    key={entry.id}
                    entry={entry}
                    onLog={openLog}
                    onDetails={setDetails}
                    showVehicle={false}
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      ) : null}

      {tab === 'history' ? <HistoryPage vehicleId={vehicle.id} /> : null}

      {tab === 'plan' ? (
        <Card>
          <CardHeader
            title="Service plan"
            subtitle="Enable, disable or retune any interval — due dates recompute immediately."
          />
          <CardBody>
            <ul className="space-y-2">
              {planEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.06] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <h3
                      className={cn(
                        'text-sm font-semibold',
                        !entry.plan.enabled && 'text-muted line-through',
                      )}
                    >
                      {entry.name}
                    </h3>
                    <p className="text-xs text-muted">
                      {CATEGORY_LABELS[entry.category]} · next{' '}
                      {formatDate(entry.plan.next_due_at)} ·{' '}
                      {formatKm(entry.plan.next_due_mileage)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1 text-xs text-muted">
                      Months
                      <input
                        type="number"
                        aria-label={`Interval in months for ${entry.name}`}
                        value={entry.plan.interval_months ?? ''}
                        onChange={(e) =>
                          actions.updatePlanIntervals(entry.plan.id, {
                            interval_months: e.target.value === '' ? null : Number(e.target.value),
                            interval_km: entry.plan.interval_km,
                          })
                        }
                        className="w-20 rounded-lg bg-white/5 px-2 py-1 text-xs text-ink ring-1 ring-inset ring-white/10 tabnum"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-xs text-muted">
                      km
                      <input
                        type="number"
                        aria-label={`Interval in kilometres for ${entry.name}`}
                        value={entry.plan.interval_km ?? ''}
                        onChange={(e) =>
                          actions.updatePlanIntervals(entry.plan.id, {
                            interval_months: entry.plan.interval_months,
                            interval_km: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-24 rounded-lg bg-white/5 px-2 py-1 text-xs text-ink ring-1 ring-inset ring-white/10 tabnum"
                      />
                    </label>
                    <Button
                      size="sm"
                      onClick={() => actions.togglePlanEnabled(entry.plan.id)}
                    >
                      {entry.plan.enabled ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <UpdateMileageModal
        open={mileageOpen}
        onClose={() => setMileageOpen(false)}
        vehicle={vehicle}
      />
      <LogServiceModal
        open={logOpen}
        entry={logEntry}
        onClose={() => {
          setLogOpen(false)
          setLogEntry(null)
        }}
      />
      <EntryDetailsDrawer
        entry={details}
        onClose={() => setDetails(null)}
        onLog={openLog}
      />
    </div>
  )
}
