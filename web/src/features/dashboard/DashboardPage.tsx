import { useState } from 'react'
import { Link } from 'react-router-dom'

import { DiySplitDonut } from '@/components/charts/DiySplitDonut'
import { UpcomingSpendChart } from '@/components/charts/UpcomingSpendChart'
import { LogServiceModal } from '@/components/modals/LogServiceModal'
import { EntryDetailsDrawer } from '@/components/timeline/EntryDetailsDrawer'
import { TimelineRow } from '@/components/timeline/TimelineRow'
import { VehicleCard } from '@/components/VehicleCard'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatTile } from '@/components/ui/StatTile'
import { formatMoney } from '@/lib/format'
import {
  useDashboardStats,
  useMonthlySpend,
  useOverdueCounts,
  useTimeline,
  useVehicles,
} from '@/mocks/hooks'
import type { TimelineEntry } from '@/types/view'

/**
 * The app's front door — PRD §P1-1 (cost view), §P1-3 (multi-vehicle dashboard)
 * and the top of the §P0-5 timeline in one screen.
 */
export function DashboardPage() {
  const stats = useDashboardStats()
  const timeline = useTimeline()
  const vehicles = useVehicles()
  const overdueCounts = useOverdueCounts()
  const monthly = useMonthlySpend()

  const [logEntry, setLogEntry] = useState<TimelineEntry | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [details, setDetails] = useState<TimelineEntry | null>(null)

  const attention = timeline
    .filter((e) => e.status === 'overdue' || e.status === 'due_soon')
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'overdue' ? -1 : 1
      const at = a.effectiveDue ? Date.parse(a.effectiveDue) : Infinity
      const bt = b.effectiveDue ? Date.parse(b.effectiveDue) : Infinity
      return at - bt
    })
    .slice(0, 5)

  function openLog(entry: TimelineEntry) {
    setDetails(null)
    setLogEntry(entry)
    setLogOpen(true)
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {stats.vehicleCount} vehicles · everything below is computed from seeded
            demo data.
          </p>
        </div>
        <Link to="/timeline">
          <Button variant="primary">Open full timeline</Button>
        </Link>
      </header>

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Key figures"
      >
        <StatTile
          testId="stat-overdue"
          label="Overdue"
          value={stats.overdueCount}
          delta={stats.overdueCount > 0 ? 'Deal with these first' : 'Nothing overdue'}
          tone={stats.overdueCount > 0 ? 'danger' : 'ok'}
          glow={stats.overdueCount > 0}
          delayIndex={0}
        />
        <StatTile
          testId="stat-due-soon"
          label="Due in 30 days"
          value={stats.dueSoonCount}
          delta="Within 30 days or 1 000 km"
          tone="warn"
          delayIndex={1}
        />
        <StatTile
          testId="stat-projected-spend"
          label="Projected 12-month spend"
          value={formatMoney(stats.projectedSpend)}
          delta="DIY jobs costed at parts price"
          tone="brand"
          delayIndex={2}
        />
        <StatTile
          testId="stat-saving"
          label="You could save"
          value={formatMoney(stats.potentialSaving)}
          delta="By doing every DIY-ok job yourself"
          tone="ok"
          glow
          delayIndex={3}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" delayIndex={1}>
          <CardHeader
            title="Needs attention"
            subtitle="Overdue first, then whatever is closest."
            action={
              <Link to="/timeline" className="text-sm text-brand-300 hover:underline">
                See all
              </Link>
            }
          />
          <CardBody>
            {attention.length === 0 ? (
              <EmptyState
                icon="✅"
                title="Nothing needs attention"
                body="No overdue or due-soon services across the garage."
              />
            ) : (
              <ul className="space-y-2" data-testid="needs-attention">
                {attention.map((entry) => (
                  <TimelineRow
                    key={entry.id}
                    entry={entry}
                    onLog={openLog}
                    onDetails={setDetails}
                    compact
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card delayIndex={2}>
          <CardHeader
            title="DIY split"
            subtitle="Across every scheduled job."
          />
          <CardBody>
            <DiySplitDonut split={stats.diySplit} />
          </CardBody>
        </Card>
      </div>

      <Card delayIndex={3}>
        <CardHeader
          title="Your garage"
          subtitle="Anything overdue sorts first."
          action={
            <Link to="/garage" className="text-sm text-brand-300 hover:underline">
              Manage
            </Link>
          }
        />
        <CardBody>
          {vehicles.length === 0 ? (
            <EmptyState
              icon="🚗"
              title="No vehicles yet"
              body="Add one from the garage and a service plan is seeded for you."
              action={
                <Link to="/garage">
                  <Button variant="primary">Go to the garage</Button>
                </Link>
              }
            />
          ) : (
            <div
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              data-testid="garage-strip"
            >
              {vehicles.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  overdueCount={overdueCounts.get(vehicle.id) ?? 0}
                  nextDue={timeline.find((e) => e.vehicle.id === vehicle.id)}
                  delayIndex={index}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card delayIndex={4}>
        <CardHeader
          title="Projected spend — next 12 months"
          subtitle="DIY parts against workshop prices, month by month."
        />
        <CardBody>
          <UpcomingSpendChart data={monthly} />
        </CardBody>
      </Card>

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
