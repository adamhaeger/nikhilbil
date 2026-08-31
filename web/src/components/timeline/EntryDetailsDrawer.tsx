import { DiyBadge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import {
  CATEGORY_LABELS,
  formatDate,
  formatDuration,
  formatKm,
  formatMoney,
  formatRelativeDue,
} from '@/lib/format'
import { useNow } from '@/mocks/hooks'
import type { TimelineEntry } from '@/types/view'

/**
 * PRD line 172: a `diy_ok` entry's detail view shows required tools, estimated
 * duration, estimated parts cost and the workshop-cost delta.
 */
export function EntryDetailsDrawer({
  entry,
  onClose,
  onLog,
}: {
  entry: TimelineEntry | null
  onClose: () => void
  onLog: (entry: TimelineEntry) => void
}) {
  const now = useNow()
  if (!entry) return null

  const saving = Math.max(entry.estWorkshopCost - entry.estPartsCost, 0)

  return (
    <Modal
      open
      onClose={onClose}
      title={entry.name}
      description={`${entry.vehicle.nickname} · ${CATEGORY_LABELS[entry.category] ?? entry.category}`}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" onClick={() => onLog(entry)}>
            Mark as done
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={entry.status} />
          <DiyBadge verdict={entry.verdict} reason={entry.reason} />
        </div>

        <p className="rounded-xl bg-white/5 px-3 py-2 text-sm text-ink/90">{entry.reason}</p>

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <Row label="Due" value={formatRelativeDue(entry.effectiveDue, now)} />
          <Row label="Due date" value={formatDate(entry.plan.next_due_at)} />
          <Row label="Due mileage" value={formatKm(entry.plan.next_due_mileage)} />
          <Row
            label="Km remaining"
            value={entry.kmUntilDue !== null ? formatKm(entry.kmUntilDue) : '—'}
          />
          <Row label="Last done" value={formatDate(entry.plan.last_done_at)} />
          <Row label="Interval" value={intervalText(entry)} />
          <Row label="Estimated time" value={formatDuration(entry.estDurationMinutes)} />
          <Row label="Parts cost" value={formatMoney(entry.estPartsCost)} />
          <Row label="Workshop cost" value={formatMoney(entry.estWorkshopCost)} />
          <Row
            label="Doing it yourself saves"
            value={saving > 0 ? `~${formatMoney(saving)}` : '—'}
          />
        </dl>

        <div>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
            Required tools
          </h4>
          {entry.requiredTools.length === 0 ? (
            <p className="text-sm text-muted">No special tools.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {entry.requiredTools.map((tool) => (
                <li
                  key={tool}
                  className="rounded-full bg-white/5 px-2.5 py-1 text-xs ring-1 ring-inset ring-white/10"
                >
                  {tool}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}

function intervalText(entry: TimelineEntry): string {
  const parts: string[] = []
  if (entry.plan.interval_months !== null) parts.push(`${entry.plan.interval_months} months`)
  if (entry.plan.interval_km !== null) parts.push(formatKm(entry.plan.interval_km))
  return parts.length ? parts.join(' / ') : '—'
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5 tabnum">{value}</dd>
    </div>
  )
}
