import { Link } from 'react-router-dom'

import { VERDICT_LABELS } from '@/lib/format'
import type { DiyVerdict } from '@/types/domain'

const COLOURS: Record<DiyVerdict, string> = {
  diy_ok: '#34D399',
  diy_stretch: '#FBBF24',
  workshop: '#A78BFA',
}

const ORDER: DiyVerdict[] = ['diy_ok', 'diy_stretch', 'workshop']

/** Counts of each DIY verdict across the timeline; each slice links into /timeline. */
export function DiySplitDonut({ split }: { split: Record<DiyVerdict, number> }) {
  const total = ORDER.reduce((sum, k) => sum + split[k], 0)
  const radius = 52
  const circumference = 2 * Math.PI * radius

  let offset = 0

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label="DIY split">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth="16"
        />
        {total > 0
          ? ORDER.map((verdict) => {
              const fraction = split[verdict] / total
              const dash = fraction * circumference
              const el = (
                <circle
                  key={verdict}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={COLOURS[verdict]}
                  strokeWidth="16"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              )
              offset += dash
              return el
            })
          : null}
      </svg>

      <ul className="min-w-0 flex-1 space-y-2">
        {ORDER.map((verdict) => (
          <li key={verdict}>
            <Link
              to={`/timeline?verdict=${verdict}`}
              className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/5"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: COLOURS[verdict] }}
                aria-hidden="true"
              />
              <span className="flex-1 truncate">{VERDICT_LABELS[verdict]}</span>
              <span className="tabnum font-semibold">{split[verdict]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
