import { useState } from 'react'

import { formatMoney } from '@/lib/format'
import type { MonthlySpend } from '@/types/view'

/**
 * Hand-written SVG. Twelve stacked bars — DIY parts cost against workshop cost —
 * does not justify a charting dependency, and drawing it here means it inherits
 * the Tailwind palette exactly.
 */
export function UpcomingSpendChart({ data }: { data: MonthlySpend[] }) {
  const [hover, setHover] = useState<number | null>(null)

  const max = Math.max(...data.map((d) => d.diyCost + d.workshopCost), 1)
  const width = 720
  const height = 200
  const gap = 10
  const barWidth = (width - gap * (data.length - 1)) / data.length

  const total = data.reduce((sum, d) => sum + d.diyCost + d.workshopCost, 0)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-diy-diy_ok" aria-hidden="true" />
          DIY parts
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-diy-workshop" aria-hidden="true" />
          Workshop
        </span>
        <span className="ml-auto tabnum">Total {formatMoney(total)}</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height + 26}`}
        className="w-full"
        role="img"
        aria-label={`Projected service spend over the next 12 months, ${formatMoney(total)} in total`}
      >
        <defs>
          <linearGradient id="diyBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="workshopBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={0}
            x2={width}
            y1={height - height * f}
            y2={height - height * f}
            stroke="rgba(148,163,184,0.12)"
            strokeWidth={1}
          />
        ))}

        {data.map((d, i) => {
          const x = i * (barWidth + gap)
          const workshopH = (d.workshopCost / max) * height
          const diyH = (d.diyCost / max) * height
          const isHover = hover === i

          return (
            <g
              key={d.month}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              opacity={hover === null || isHover ? 1 : 0.55}
            >
              <rect
                x={x}
                y={0}
                width={barWidth}
                height={height}
                fill="transparent"
                pointerEvents="all"
              />
              <rect
                x={x}
                y={height - workshopH}
                width={barWidth}
                height={Math.max(workshopH, 0)}
                rx={4}
                fill="url(#workshopBar)"
              />
              <rect
                x={x}
                y={height - workshopH - diyH}
                width={barWidth}
                height={Math.max(diyH, 0)}
                rx={4}
                fill="url(#diyBar)"
              />
              <text
                x={x + barWidth / 2}
                y={height + 18}
                textAnchor="middle"
                className="fill-current text-[10px] text-muted"
                fill="#8A97AC"
              >
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="mt-2 min-h-[2.5rem] text-xs text-muted tabnum" aria-live="polite">
        {hover !== null ? (
          <span>
            <strong className="text-ink">{data[hover].label}</strong> · DIY parts{' '}
            {formatMoney(data[hover].diyCost)} · workshop{' '}
            {formatMoney(data[hover].workshopCost)}
          </span>
        ) : (
          <span>Hover a month for the split.</span>
        )}
      </div>
    </div>
  )
}
