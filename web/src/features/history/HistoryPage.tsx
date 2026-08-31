import { useMemo, useState } from 'react'

import { LogServiceModal } from '@/components/modals/LogServiceModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatTile } from '@/components/ui/StatTile'
import { formatDate, formatKm, formatMoney } from '@/lib/format'
import { useHistory } from '@/mocks/hooks'
import type { HistoryEntry } from '@/types/view'

/** PRD §P0-7 line 189: history exports to CSV and JSON from the UI. */
function download(filename: string, contents: string, mime: string) {
  const blob = new Blob([contents], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function toCsv(rows: HistoryEntry[]): string {
  const header = [
    'performed_at',
    'vehicle',
    'task',
    'mileage_km',
    'did_it_myself',
    'workshop',
    'cost_minor_units',
    'currency',
    'notes',
  ]
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`

  const lines = rows.map((entry) =>
    [
      entry.record.performed_at,
      entry.vehicle?.nickname ?? '',
      entry.name,
      String(entry.record.mileage),
      String(entry.record.did_it_myself),
      entry.record.workshop_name,
      String(entry.record.cost),
      entry.record.currency,
      entry.record.notes,
    ]
      .map(escape)
      .join(','),
  )

  return [header.join(','), ...lines].join('\n')
}

export function HistoryPage({ vehicleId }: { vehicleId?: string } = {}) {
  const history = useHistory(vehicleId)
  const [logOpen, setLogOpen] = useState(false)

  const totals = useMemo(() => {
    let diy = 0
    let workshop = 0
    for (const entry of history) {
      if (entry.record.did_it_myself) diy += entry.record.cost
      else workshop += entry.record.cost
    }
    return { diy, workshop, total: diy + workshop }
  }, [history])

  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Service history</h1>
          <p className="mt-1 text-sm text-muted">
            {history.length} logged {history.length === 1 ? 'job' : 'jobs'}, newest first.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => download('nikhilbil-history.csv', toCsv(history), 'text/csv')}>
            Export CSV
          </Button>
          <Button
            onClick={() =>
              download(
                'nikhilbil-history.json',
                JSON.stringify(
                  history.map((h) => h.record),
                  null,
                  2,
                ),
                'application/json',
              )
            }
          >
            Export JSON
          </Button>
          <Button variant="primary" onClick={() => setLogOpen(true)}>
            Log ad-hoc service
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total spend" value={formatMoney(totals.total)} delayIndex={0} />
        <StatTile
          label="Done yourself"
          value={formatMoney(totals.diy)}
          tone="ok"
          delayIndex={1}
        />
        <StatTile
          label="Paid a workshop"
          value={formatMoney(totals.workshop)}
          tone="brand"
          delayIndex={2}
        />
      </section>

      <Card>
        <CardHeader title="Logbook" subtitle="Every service recorded in this prototype." />
        <CardBody>
          {history.length === 0 ? (
            <EmptyState
              icon="📓"
              title="Nothing logged yet"
              body="Mark something as done from the timeline, or log an ad-hoc job."
              action={
                <Button variant="primary" onClick={() => setLogOpen(true)}>
                  Log ad-hoc service
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2">
              {history.map((entry) => (
                <li
                  key={entry.record.id}
                  className="flex flex-col gap-2 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.06] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium uppercase tracking-wider text-brand-300">
                        {entry.vehicle?.nickname ?? 'Unknown vehicle'}
                      </span>
                      <h3 className="truncate text-sm font-semibold">{entry.name}</h3>
                      <Badge variant={entry.record.did_it_myself ? 'diy_ok' : 'workshop'}>
                        {entry.record.did_it_myself
                          ? 'Did it myself'
                          : entry.record.workshop_name || 'Workshop'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted tabnum">
                      {formatDate(entry.record.performed_at)} ·{' '}
                      {formatKm(entry.record.mileage)}
                      {entry.record.notes ? ` · ${entry.record.notes}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabnum">
                    {formatMoney(entry.record.cost, entry.record.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <LogServiceModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        defaultVehicleId={vehicleId}
      />
    </div>
  )
}
