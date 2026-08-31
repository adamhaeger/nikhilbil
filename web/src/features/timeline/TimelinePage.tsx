import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'

import { LogServiceModal } from '@/components/modals/LogServiceModal'
import { EntryDetailsDrawer } from '@/components/timeline/EntryDetailsDrawer'
import { TimelineRow } from '@/components/timeline/TimelineRow'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { CATEGORY_LABELS, VERDICT_LABELS } from '@/lib/format'
import { useTimeline, useVehicles } from '@/mocks/hooks'
import type { DiyVerdict, ServiceCategory } from '@/types/domain'
import { BUCKET_LABELS, BUCKET_ORDER, type TimelineEntry } from '@/types/view'

const CATEGORIES: ServiceCategory[] = [
  'fluids',
  'brakes',
  'engine',
  'tyres',
  'filters',
  'electrical',
  'inspection',
  'bodywork',
]

const VERDICTS: DiyVerdict[] = ['diy_ok', 'diy_stretch', 'workshop']

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors',
        active
          ? 'bg-brand-400/20 text-brand-300 ring-brand-400/40'
          : 'bg-white/5 text-muted ring-white/10 hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

/**
 * PRD §P0-5. Every enabled entry across every vehicle, sorted by effective due
 * date and grouped into the five buckets from line 144.
 */
export function TimelinePage() {
  const vehicles = useVehicles()
  const [params, setParams] = useSearchParams()

  const [vehicleId, setVehicleId] = useState<string>('')
  const [category, setCategory] = useState<ServiceCategory | 'all'>('all')
  const [showSnoozed, setShowSnoozed] = useState(false)

  const verdict = (params.get('verdict') as DiyVerdict | null) ?? 'all'

  const entries = useTimeline({
    vehicleId: vehicleId || undefined,
    category,
    verdict,
    includeSnoozed: showSnoozed,
  })

  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEntry[]>()
    for (const bucket of BUCKET_ORDER) map.set(bucket, [])
    for (const entry of entries) map.get(entry.bucket)?.push(entry)
    return map
  }, [entries])

  const [logEntry, setLogEntry] = useState<TimelineEntry | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [details, setDetails] = useState<TimelineEntry | null>(null)

  function openLog(entry: TimelineEntry) {
    setDetails(null)
    setLogEntry(entry)
    setLogOpen(true)
  }

  function setVerdict(next: DiyVerdict | 'all') {
    const nextParams = new URLSearchParams(params)
    if (next === 'all') nextParams.delete('verdict')
    else nextParams.set('verdict', next)
    setParams(nextParams, { replace: true })
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Service timeline</h1>
        <p className="mt-1 text-sm text-muted">
          {entries.length} entries across {vehicles.length} vehicles, sorted by whichever
          comes first — date or mileage.
        </p>
      </header>

      <Card>
        <CardBody className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted">Vehicle</span>
            <Chip active={vehicleId === ''} onClick={() => setVehicleId('')}>
              All
            </Chip>
            {vehicles.map((v) => (
              <Chip
                key={v.id}
                active={vehicleId === v.id}
                onClick={() => setVehicleId(v.id)}
              >
                {v.nickname}
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted">DIY</span>
            <Chip active={verdict === 'all'} onClick={() => setVerdict('all')}>
              All
            </Chip>
            {VERDICTS.map((v) => (
              <Chip key={v} active={verdict === v} onClick={() => setVerdict(v)}>
                {VERDICT_LABELS[v]}
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted">Category</span>
            <Chip active={category === 'all'} onClick={() => setCategory('all')}>
              All
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
                {CATEGORY_LABELS[c]}
              </Chip>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-sm text-muted">
            <input
              type="checkbox"
              checked={showSnoozed}
              onChange={(e) => setShowSnoozed(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-transparent accent-brand-400"
            />
            Show snoozed
          </label>
        </CardBody>
      </Card>

      {BUCKET_ORDER.map((bucket, index) => {
        const rows = grouped.get(bucket) ?? []
        return (
          <Card key={bucket} delayIndex={index}>
            <CardHeader
              title={BUCKET_LABELS[bucket]}
              subtitle={`${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`}
            />
            <CardBody>
              {rows.length === 0 ? (
                <p className="rounded-xl bg-white/[0.03] px-4 py-6 text-center text-sm text-muted">
                  Nothing in this group.
                </p>
              ) : (
                <ul className="space-y-2">
                  {rows.map((entry) => (
                    <TimelineRow
                      key={entry.id}
                      entry={entry}
                      onLog={openLog}
                      onDetails={setDetails}
                    />
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        )
      })}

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
