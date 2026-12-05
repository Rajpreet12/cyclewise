import { useMemo, useState } from 'react'
import { METRICS } from '../lib/metrics'
import { getEntries, getMedications, getPcodEntries, getSettings } from '../lib/storage'
import { averageCycleLength, cycleRegularity, withCycleLengths } from '../lib/pcod'
import { formatDate, todayStr } from '../lib/dateUtils'
import StatusBadge from '../components/StatusBadge'

function daysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

export default function Report() {
  const [from, setFrom] = useState(daysAgo(30))
  const [to, setTo] = useState(todayStr())
  const settings = getSettings()

  const metricSections = useMemo(
    () =>
      METRICS.map((metric) => {
        const entries = getEntries(metric.id).filter((e) => e.date >= from && e.date <= to)
        return { metric, entries }
      }),
    [from, to],
  )

  const pcodEntries = useMemo(() => getPcodEntries().filter((e) => e.date >= from && e.date <= to), [from, to])
  const allPcod = useMemo(() => getPcodEntries(), [])
  const activeMeds = useMemo(() => getMedications().filter((m) => m.active), [])

  const handlePrint = () => window.print()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            <span>📋</span> Doctor Visit Report
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">A printable summary of your readings for a date range</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </label>
          <button onClick={handlePrint} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Print / Save as PDF
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 print:border-none print:p-0 dark:border-slate-800 dark:bg-slate-900 print:dark:bg-white">
        <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800 print:border-slate-300">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50 print:text-black">
              {settings.name || 'Health Summary'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 print:text-slate-600">
              {formatDate(from)} – {formatDate(to)} · Generated {formatDate(todayStr())}
            </p>
          </div>
        </div>

        {activeMeds.length > 0 && (
          <section className="mb-6">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 print:text-slate-600">
              Current medications
            </h3>
            <ul className="text-sm text-slate-700 dark:text-slate-300 print:text-black">
              {activeMeds.map((m) => (
                <li key={m.id}>
                  {m.name} {m.dosage && `— ${m.dosage}`} ({m.times.join(', ')})
                </li>
              ))}
            </ul>
          </section>
        )}

        {metricSections.map(({ metric, entries }) => (
          <section key={metric.id} className="mb-6 break-inside-avoid">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 print:text-slate-600">
              {metric.icon} {metric.name}
            </h3>
            {entries.length === 0 ? (
              <p className="text-sm text-slate-400 print:text-slate-500">No readings in this period</p>
            ) : (
              <table className="w-full text-left text-sm print:text-black">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 print:border-slate-300 print:text-slate-600">
                    <th className="py-1 pr-4 font-medium">Date</th>
                    <th className="py-1 pr-4 font-medium">Reading</th>
                    <th className="py-1 pr-4 font-medium">Status</th>
                    <th className="py-1 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {[...entries].reverse().map((entry) => (
                    <tr key={entry.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/50 print:border-slate-200">
                      <td className="py-1 pr-4">{formatDate(entry.date)}</td>
                      <td className="py-1 pr-4 font-medium">{metric.primaryDisplay(entry)}</td>
                      <td className="py-1 pr-4 print:hidden">
                        <StatusBadge status={metric.getStatus(entry)} />
                      </td>
                      <td className="hidden py-1 pr-4 print:table-cell">{metric.getStatus(entry).label}</td>
                      <td className="py-1 text-slate-500 dark:text-slate-400 print:text-slate-600">{entry.notes ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}

        <section className="break-inside-avoid">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 print:text-slate-600">
            🌸 Cycle &amp; PCOS
          </h3>
          {allPcod.length === 0 ? (
            <p className="text-sm text-slate-400 print:text-slate-500">No period logs recorded</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-slate-700 dark:text-slate-300 print:text-black">
                Average cycle length: {averageCycleLength(allPcod) ?? '—'} days · Regularity:{' '}
                {cycleRegularity(allPcod) === 'unknown' ? '—' : cycleRegularity(allPcod)}
              </p>
              {pcodEntries.length > 0 && (
                <table className="w-full text-left text-sm print:text-black">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 print:border-slate-300 print:text-slate-600">
                      <th className="py-1 pr-4 font-medium">Start date</th>
                      <th className="py-1 pr-4 font-medium">Flow</th>
                      <th className="py-1 font-medium">Symptoms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...withCycleLengths(pcodEntries)].reverse().map(({ entry }) => (
                      <tr key={entry.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/50 print:border-slate-200">
                        <td className="py-1 pr-4">{formatDate(entry.date)}</td>
                        <td className="py-1 pr-4 capitalize">{entry.flow}</td>
                        <td className="py-1 text-slate-500 dark:text-slate-400 print:text-slate-600">{entry.symptoms.join(', ') || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
