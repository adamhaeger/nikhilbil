import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { formatDate, formatKm } from '@/lib/format'
import type { Vehicle } from '@/types/domain'
import type { TimelineEntry } from '@/types/view'

/**
 * PRD §P1-3 line 240: photo, nickname, current mileage, next due task with date,
 * and a red badge with the overdue count.
 */
export function VehicleCard({
  vehicle,
  overdueCount,
  nextDue,
  delayIndex = 0,
}: {
  vehicle: Vehicle
  overdueCount: number
  nextDue?: TimelineEntry
  delayIndex?: number
}) {
  return (
    <Link
      to={`/vehicle/${vehicle.id}`}
      data-testid={`vehicle-card-${vehicle.id}`}
      className="glass group relative block overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-0.5 animate-fade-up"
      style={{ animationDelay: `${delayIndex * 70}ms` }}
    >
      <div
        className={cn(
          'relative h-28 bg-gradient-to-br',
          vehicle.accent || 'from-slate-700 to-slate-900',
        )}
      >
        {vehicle.photo ? (
          <img
            src={vehicle.photo}
            alt=""
            className="h-full w-full object-cover opacity-80"
          />
        ) : (
          <span className="absolute bottom-3 left-4 text-4xl opacity-40" aria-hidden="true">
            {vehicle.fuel_type === 'electric' ? '⚡' : '🚗'}
          </span>
        )}

        {overdueCount > 0 ? (
          <span
            data-testid={`overdue-badge-${vehicle.id}`}
            className="absolute right-3 top-3 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-status-overdue px-2 text-xs font-bold text-white shadow-lg tabnum"
          >
            {overdueCount}
            <span className="sr-only"> overdue</span>
          </span>
        ) : null}
      </div>

      <div className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-base font-semibold">{vehicle.nickname}</h3>
          <span className="shrink-0 text-xs text-muted tabnum">{vehicle.year}</span>
        </div>
        <p className="truncate text-xs text-muted">
          {vehicle.make} {vehicle.model} · {vehicle.engine}
        </p>

        <p className="mt-3 text-sm font-medium tabnum">{formatKm(vehicle.current_mileage)}</p>

        <div className="mt-3 border-t border-hairline pt-3">
          {nextDue ? (
            <>
              <p className="text-xs uppercase tracking-wider text-muted">Next due</p>
              <p className="truncate text-sm">{nextDue.name}</p>
              <p className="text-xs text-muted tabnum">
                {formatDate(nextDue.effectiveDue)}
              </p>
            </>
          ) : (
            <p className="text-xs text-muted">Nothing scheduled.</p>
          )}
        </div>
      </div>
    </Link>
  )
}
