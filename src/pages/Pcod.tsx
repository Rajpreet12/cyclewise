import { useState } from 'react'
import type { PcodEntry } from '../types'
import { getPcodEntries, newId, savePcodEntries } from '../lib/storage'
import { PCOD_SYMPTOMS, averageCycleLength, cycleRegularity, nextPredictedDate, nextPredictedWindow, withCycleLengths } from '../lib/pcod'
import { formatDate, formatDateShort, todayStr } from '../lib/dateUtils'
import TrendChart from '../components/TrendChart'

const FLOW_OPTIONS: PcodEntry['flow'][] = ['light', 'medium', 'heavy']

export default function Pcod() {
  const [entries, setEntries] = useState<PcodEntry[]>(() => getPcodEntries())
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PcodEntry | undefined>(undefined)
  const [date, setDate] = useState(todayStr())
  const [flow, setFlow] = useState<PcodEntry['flow']>('medium')
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [notes, setNotes] = useState('')

  const refresh = () => setEntries(getPcodEntries())

  const openNew = () => {
    setEditing(undefined)
    setDate(todayStr())
    setFlow('medium')
    setSymptoms([])
    setNotes('')
    setShowForm(true)
  }

  const openEdit = (entry: PcodEntry) => {
    setEditing(entry)
    setDate(entry.date)
    setFlow(entry.flow)
    setSymptoms(entry.symptoms)
    setNotes(entry.notes ?? '')
    setShowForm(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const entry: PcodEntry = { id: editing?.id ?? newId(), date, flow, symptoms, notes: notes || undefined }
    const all = getPcodEntries()
    const updated = editing ? all.map((x) => (x.id === entry.id ? entry : x)) : [...all, entry]
    savePcodEntries(updated)
    setShowForm(false)
    setEditing(undefined)
    refresh()
  }

  const handleDelete = (id: string) => {
    if (!confirm('Delete this period log?')) return
    savePcodEntries(getPcodEntries().filter((x) => x.id !== id))
    refresh()
  }

  const toggleSymptom = (key: string) => {
    setSymptoms((s) => (s.includes(key) ? s.filter((x) => x !== key) : [...s, key]))
  }

  const avgCycle = averageCycleLength(entries)
  const regularity = cycleRegularity(entries)
  const nextDate = nextPredictedDate(entries)
  const nextWindow = regularity === 'irregular' ? nextPredictedWindow(entries) : null
  const cycleData = withCycleLengths(entries)
  const chartEntries = cycleData
    .filter((c) => c.cycleLength !== null)
    .map((c) => ({ id: c.entry.id, date: c.entry.date, values: { cycleLength: c.cycleLength! } }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            <span>🌸</span> Cycle &amp; PCOS Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Log each period's start date, flow, and symptoms</p>
        </div>
        {!showForm && (
          <button onClick={openNew} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            + Log period
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryCard label="Avg cycle length" value={avgCycle ? `${avgCycle} days` : '—'} />
        <SummaryCard
          label="Regularity"
          value={regularity === 'unknown' ? '—' : regularity === 'regular' ? 'Regular' : 'Irregular'}
          tone={regularity === 'irregular' ? 'warn' : regularity === 'regular' ? 'good' : 'neutral'}
        />
        <SummaryCard label="Last period" value={entries.length ? formatDate(entries[entries.length - 1].date) : '—'} />
        {nextWindow ? (
          <SummaryCard label="Next likely between" value={`${formatDateShort(nextWindow.from)} – ${formatDateShort(nextWindow.to)}`} />
        ) : (
          <SummaryCard label="Next estimated" value={nextDate ? formatDate(nextDate) : '—'} />
        )}
      </div>

      {nextWindow && (
        <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">
          Your recent cycles vary a lot, so Cyclewise shows a range based on your shortest and longest recent cycles instead of
          a single date. Irregular cycles have many possible causes; if they continue, it's worth mentioning to your doctor.
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Period start date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Flow</span>
              <select
                value={flow}
                onChange={(e) => setFlow(e.target.value as PcodEntry['flow'])}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm capitalize dark:border-slate-700"
              >
                {FLOW_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <span className="mb-2 block text-sm text-slate-500 dark:text-slate-400">Symptoms</span>
            <div className="flex flex-wrap gap-2">
              {PCOD_SYMPTOMS.map((s) => (
                <button
                  type="button"
                  key={s.key}
                  onClick={() => toggleSymptom(s.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    symptoms.includes(s.key)
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">Notes</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </label>

          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              {editing ? 'Save changes' : 'Log period'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setEditing(undefined)
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Cycle length trend</h2>
        <TrendChart entries={chartEntries} fields={['cycleLength']} labels={{ cycleLength: 'Cycle length' }} unit="days" />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">History</h2>
        {cycleData.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400 dark:border-slate-700">No period logs yet</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Start date</th>
                  <th className="px-3 py-2 font-medium">Cycle length</th>
                  <th className="px-3 py-2 font-medium">Flow</th>
                  <th className="px-3 py-2 font-medium">Symptoms</th>
                  <th className="px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...cycleData].reverse().map(({ entry, cycleLength }) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">{formatDate(entry.date)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">{cycleLength ? `${cycleLength} days` : '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2 capitalize text-slate-700 dark:text-slate-300">{entry.flow}</td>
                    <td className="max-w-[240px] px-3 py-2 text-slate-500 dark:text-slate-400">
                      {entry.symptoms.map((s) => PCOD_SYMPTOMS.find((x) => x.key === s)?.label).join(', ') || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button onClick={() => openEdit(entry)} className="mr-2 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(entry.id)} className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function SummaryCard({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'good' | 'warn' | 'neutral' }) {
  const toneClass =
    tone === 'good'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'warn'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-slate-900 dark:text-slate-50'
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`text-lg font-semibold ${toneClass}`}>{value}</div>
    </div>
  )
}
