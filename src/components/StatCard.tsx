import { Link } from 'react-router-dom'
import type { MetricConfig, MetricEntry } from '../types'
import StatusBadge from './StatusBadge'
import { formatDateShort } from '../lib/dateUtils'

export default function StatCard({ metric, latest }: { metric: MetricConfig; latest: MetricEntry | undefined }) {
  const status = latest ? metric.getStatus(latest) : { label: 'No data', level: 'neutral' as const }

  return (
    <Link
      to={`/metric/${metric.id}`}
      className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
    >
      <div className="flex items-center justify-between">
        <span className="text-2xl">{metric.icon}</span>
        <StatusBadge status={status} />
      </div>
      <div>
        <div className="text-sm text-slate-500 dark:text-slate-400">{metric.name}</div>
        <div className="text-xl font-semibold text-slate-900 dark:text-slate-50">
          {latest ? metric.primaryDisplay(latest) : '—'}
        </div>
      </div>
      <div className="text-xs text-slate-400">{latest ? formatDateShort(latest.date) : 'Add first entry'}</div>
    </Link>
  )
}
