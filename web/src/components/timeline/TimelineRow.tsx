import { useState } from 'react'

import { DiyBadge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CATEGORY_LABELS, formatKm, formatMoney, formatRelativeDue } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useMockActions, useNow } from '@/mocks/hooks'
import type { TimelineEntry } from '@/types/view'

const SNOOZE_OPTIONS = [7, 30, 90]

/**
 * One timeline row — PRD line 145: vehicle nickname, task name, due date, due
 * mileage and km remaining, status badge, DIY verdict badge and estimated cost.
 */
export function TimelineRow({
  entry,
  onLog,
  onDetails,
  showVehicle = true,
  compact = false,
}: {
  entry: TimelineEntry
  onLog: (entry: TimelineEntry) => void
  onDetails?: (entry: TimelineEntry) => void
  showVehicle?: boolean
  compact?: boolean
}) {
  const now = useNow()
  const actions = useMockActions()
  const [snoozeOpen, setSnoozeOpen] = useState(false)

  const cost = entry.verdict === 'diy_ok' ? entry.estPartsCost : entry.estWorkshopCost

  return (
    <li
      data-testid={`timeline-row-${entry.id}`}
      className={cn(
        'group relative flex flex-col gap-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.06] transition-colors hover:bg-white/[0.06] sm:flex-row sm:items-center sm:justify-between',
        entry.status === 'overdue' && 'ring-status-overdue/25',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-3 left-0 w-[3px] rounded-full',
          entry.status === 'overdue' && 'bg-status-overdue',
          entry.status === 'due_soon' && 'bg-status-due_soon',
          entry.status === 'upcoming' && 'bg-status-upcoming/70',
          entry.status === 'snoozed' && 'bg-status-snoozed',
        )}
      />

      <div className="min-w-0 flex-1 pl-3">
        <div className="flex flex-wrap items-center gap-2">
          {showVehicle ? (
            <span className="text-xs font-medium uppercase tracking-wider text-brand-300">
              {entry.vehicle.nickname}
            </span>
          ) : null}
          <h3 className="truncate text-sm font-semibold">{entry.name}</h3>
          <StatusBadge status={entry.status} />
          <DiyBadge
            verdict={entry.verdict}
            reason={entry.reason}
            taskKey={entry.task?.key}
          />
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted tabnum">
          <span>{formatRelativeDue(entry.effectiveDue, now)}</span>
          {entry.kmUntilDue !== null ? (
            <span>
              {entry.kmUntilDue >= 0
                ? `${formatKm(entry.kmUntilDue)} to go`
                : `${formatKm(Math.abs(entry.kmUntilDue))} past`}
            </span>
          ) : null}
          <span>{CATEGORY_LABELS[entry.category] ?? entry.category}</span>
          <span className="text-ink/80">{formatMoney(cost)}</span>
        </p>

        {!compact ? (
          <p className="mt-1 truncate text-xs text-muted/70">{entry.reason}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-3 sm:pl-0">
        <Button
          size="sm"
          variant="primary"
          onClick={() => onLog(entry)}
          aria-label={`Mark ${entry.name} on ${entry.vehicle.nickname} as done`}
        >
          Mark as done
        </Button>

        {snoozeOpen ? (
          SNOOZE_OPTIONS.map((days) => (
            <Button
              key={days}
              size="sm"
              onClick={() => {
                actions.snoozePlan(entry.plan.id, days)
                setSnoozeOpen(false)
              }}
            >
              {days} days
            </Button>
          ))
        ) : (
          <Button
            size="sm"
            onClick={() => setSnoozeOpen(true)}
            aria-label={`Snooze ${entry.name} on ${entry.vehicle.nickname}`}
          >
            Snooze
          </Button>
        )}

        {onDetails ? (
          <Button size="sm" onClick={() => onDetails(entry)}>
            Details
          </Button>
        ) : null}
      </div>
    </li>
  )
}
