import { useState } from 'react'
import type { MetricConfig, MetricEntry } from '../types'
import { newId } from '../lib/storage'
import { nowTimeStr, todayStr } from '../lib/dateUtils'

export default function EntryForm({
  metric,
  initial,
  onSave,
  onCancel,
}: {
  metric: MetricConfig
  initial?: MetricEntry
  onSave: (entry: MetricEntry) => void
  onCancel?: () => void
}) {
  const [date, setDate] = useState(initial?.date ?? todayStr())
  const [time, setTime] = useState(initial?.time ?? nowTimeStr())
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [values, setValues] = useState<Record<string, string | number>>(
    initial?.values ?? Object.fromEntries(metric.fields.filter((f) => f.type === 'select' && f.options?.length).map((f) => [f.key, f.options![0].value])),
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    for (const field of metric.fields) {
      if (field.required && (values[field.key] === undefined || values[field.key] === '')) {
        return
      }
    }
    onSave({
      id: initial?.id ?? newId(),
      date,
      time,
      notes: notes || undefined,
      values,
    })
    if (!initial) {
      setValues({})
      setNotes('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Time</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {metric.fields.map((field) => (
          <label key={field.key} className="flex flex-col gap-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              {field.label}
              {field.unit ? ` (${field.unit})` : ''}
              {field.required ? ' *' : ''}
            </span>
            {field.type === 'select' ? (
              <select
                value={values[field.key] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                required={field.required}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              >
                <option value="" disabled>
                  Select…
                </option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type === 'number' ? 'number' : 'text'}
                value={values[field.key] ?? ''}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    [field.key]: field.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value,
                  }))
                }
                step={field.step ?? 'any'}
                min={field.min}
                max={field.max}
                required={field.required}
                placeholder={field.placeholder}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
            )}
          </label>
        ))}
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
          {initial ? 'Save changes' : 'Add entry'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
