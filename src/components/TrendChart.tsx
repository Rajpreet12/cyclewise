import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import type { MetricEntry } from '../types'
import { formatDateShort } from '../lib/dateUtils'

const COLORS = ['#4f46e5', '#e11d48', '#0891b2', '#ca8a04']

export default function TrendChart({
  entries,
  fields,
  labels,
  unit,
}: {
  entries: MetricEntry[]
  fields: string[]
  labels?: Record<string, string>
  unit?: string
}) {
  const data = entries
    .filter((e) => fields.some((f) => e.values[f] !== undefined && e.values[f] !== ''))
    .map((e) => {
      const row: Record<string, string | number> = { date: formatDateShort(e.date) }
      for (const f of fields) {
        const v = e.values[f]
        if (v !== undefined && v !== '') row[f] = typeof v === 'number' ? v : parseFloat(String(v))
      }
      return row
    })

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No data yet — add an entry to see trends
      </div>
    )
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="currentColor" className="text-slate-500" />
          <YAxis tick={{ fontSize: 12 }} stroke="currentColor" className="text-slate-500" unit={unit ? ` ${unit}` : ''} width={56} />
          <Tooltip
            contentStyle={{ borderRadius: 8, fontSize: 13, background: 'var(--tooltip-bg, white)', border: '1px solid #e2e8f0' }}
          />
          {fields.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {fields.map((f, i) => (
            <Line
              key={f}
              type="monotone"
              dataKey={f}
              name={labels?.[f] ?? f}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
