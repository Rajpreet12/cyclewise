import type { MetricConfig, MetricEntry } from '../types'
import StatusBadge from './StatusBadge'
import { formatDate } from '../lib/dateUtils'

export default function EntryTable({
  metric,
  entries,
  onEdit,
  onDelete,
}: {
  metric: MetricConfig
  entries: MetricEntry[]
  onEdit: (entry: MetricEntry) => void
  onDelete: (id: string) => void
}) {
  const sorted = [...entries].reverse()

  if (sorted.length === 0) {
    return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400 dark:border-slate-700">No entries yet</div>
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-3 py-2 font-medium">Date</th>
            <th className="px-3 py-2 font-medium">Reading</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium">Notes</th>
            <th className="px-3 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {sorted.map((entry) => (
            <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
              <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                {formatDate(entry.date)}
                {entry.time ? <span className="ml-1 text-xs text-slate-400">{entry.time}</span> : null}
              </td>
              <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900 dark:text-slate-50">{metric.primaryDisplay(entry)}</td>
              <td className="whitespace-nowrap px-3 py-2">
                <StatusBadge status={metric.getStatus(entry)} />
              </td>
              <td className="max-w-[200px] truncate px-3 py-2 text-slate-500 dark:text-slate-400">{entry.notes ?? ''}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right">
                <button onClick={() => onEdit(entry)} className="mr-2 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                  Edit
                </button>
                <button onClick={() => onDelete(entry.id)} className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400">
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
