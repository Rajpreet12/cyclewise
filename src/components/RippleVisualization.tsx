import { useMemo } from 'react'
import { computeWellnessScore } from '../lib/wellness'
import type { StatusLevel } from '../types'

const LEVEL_COLOR: Record<StatusLevel, string> = {
  good: '#3ABFBF',
  warn: '#F4845F',
  bad: '#e0492c',
  neutral: '#94a3b8',
}

const SIZE = 320
const CENTER = SIZE / 2
const MAX_RADIUS = CENTER - 12

export default function RippleVisualization() {
  const { score, ripples } = useMemo(() => computeWellnessScore(7), [])

  if (ripples.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <span className="text-3xl">🌊</span>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Log a metric to see your weekly wellness score.
        </p>
      </div>
    )
  }

  const step = MAX_RADIUS / (ripples.length + 1)

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:gap-8">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} className="shrink-0">
        {ripples.map((r, i) => {
          const radius = step * (i + 1)
          return (
            <circle
              key={r.id}
              className="ripple-ring"
              cx={CENTER}
              cy={CENTER}
              r={radius}
              fill="none"
              stroke={LEVEL_COLOR[r.level]}
              strokeWidth={2.5}
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          )
        })}
        <circle cx={CENTER} cy={CENTER} r={step * 0.6} fill="#0D1B2A" />
        <text x={CENTER} y={CENTER - 4} textAnchor="middle" fontSize={28} fontWeight={700} fill="#E8F4F8">
          {score ?? '—'}
        </text>
        <text x={CENTER} y={CENTER + 16} textAnchor="middle" fontSize={11} fill="#3ABFBF" letterSpacing={1}>
          WELLNESS SCORE
        </text>
      </svg>

      <div className="flex flex-1 flex-col gap-2">
        <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300">This week at a glance</h2>
        <div className="flex flex-wrap gap-2">
          {ripples.map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              style={{ borderColor: LEVEL_COLOR[r.level], color: LEVEL_COLOR[r.level] }}
            >
              <span>{r.icon}</span> {r.name}
            </span>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Each ring is one metric you logged this week, colored by its latest status; the score
          averages them.
        </p>
      </div>
    </div>
  )
}
