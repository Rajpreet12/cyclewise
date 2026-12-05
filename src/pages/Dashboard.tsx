import { Link } from 'react-router-dom'
import { METRICS } from '../lib/metrics'
import { getEntries, getPcodEntries } from '../lib/storage'
import StatCard from '../components/StatCard'
import RippleVisualization from '../components/RippleVisualization'
import { averageCycleLength, cycleRegularity, nextPredictedDate, nextPredictedWindow } from '../lib/pcod'
import { formatDate, formatDateShort } from '../lib/dateUtils'

export default function Dashboard() {
  const pcodEntries = getPcodEntries()
  const avgCycle = averageCycleLength(pcodEntries)
  const regularity = cycleRegularity(pcodEntries)
  const nextDate = nextPredictedDate(pcodEntries)
  const nextWindow = regularity === 'irregular' ? nextPredictedWindow(pcodEntries) : null
  const lastPeriod = pcodEntries[pcodEntries.length - 1]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Cyclewise</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cycle and PCOS tracking that's honest about what it can predict
        </p>
      </div>

      <RippleVisualization />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {METRICS.map((metric) => {
          const entries = getEntries(metric.id)
          return <StatCard key={metric.id} metric={metric} latest={entries[entries.length - 1]} />
        })}

        <Link
          to="/pcod"
          className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-2xl">🌸</span>
            {regularity !== 'unknown' && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  regularity === 'regular'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                }`}
              >
                {regularity === 'regular' ? 'Regular' : 'Irregular'}
              </span>
            )}
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Cycle &amp; PCOS</div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-50">{avgCycle ? `${avgCycle} day avg` : '—'}</div>
          </div>
          <div className="text-xs text-slate-400">
            {lastPeriod ? `Last: ${formatDate(lastPeriod.date)}` : 'Log your first period'}
            {nextWindow
              ? ` · Next likely ${formatDateShort(nextWindow.from)} – ${formatDateShort(nextWindow.to)}`
              : nextDate
                ? ` · Next est. ${formatDate(nextDate)}`
                : ''}
          </div>
        </Link>
      </div>
    </div>
  )
}
