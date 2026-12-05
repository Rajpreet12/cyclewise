import { useEffect, useMemo, useState } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { getMetric } from '../lib/metrics'
import { addEntry, deleteEntry, getEntries, updateEntry } from '../lib/storage'
import type { MetricEntry } from '../types'
import EntryForm from '../components/EntryForm'
import EntryTable from '../components/EntryTable'
import TrendChart from '../components/TrendChart'

export default function MetricPage() {
  const { metricId } = useParams()
  const metric = metricId ? getMetric(metricId) : undefined
  const [entries, setEntries] = useState<MetricEntry[]>(() => (metricId ? getEntries(metricId) : []))
  const [editing, setEditing] = useState<MetricEntry | undefined>(undefined)
  const [showForm, setShowForm] = useState(false)

  // Navigating between metric pages (e.g. via the sidebar) reuses this same
  // component instance instead of remounting it, so state has to be reset
  // explicitly whenever the route's metricId changes.
  useEffect(() => {
    setEntries(metricId ? getEntries(metricId) : [])
    setEditing(undefined)
    setShowForm(false)
  }, [metricId])

  const labels = useMemo(() => {
    if (!metric) return {}
    return Object.fromEntries(metric.fields.map((f) => [f.key, f.label]))
  }, [metric])

  if (!metric || !metricId) return <Navigate to="/" replace />

  const refresh = () => setEntries(getEntries(metricId))

  const handleSave = (entry: MetricEntry) => {
    if (editing) {
      updateEntry(metricId, entry)
    } else {
      addEntry(metricId, entry)
    }
    setEditing(undefined)
    setShowForm(false)
    refresh()
  }

  const handleEdit = (entry: MetricEntry) => {
    setEditing(entry)
    setShowForm(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Delete this entry?')) {
      deleteEntry(metricId, id)
      refresh()
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            <span>{metric.icon}</span> {metric.name}
          </h1>
          {metric.description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{metric.description}</p>}
        </div>
        {!showForm && (
          <button
            onClick={() => {
              setEditing(undefined)
              setShowForm(true)
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + Add entry
          </button>
        )}
      </div>

      {showForm && (
        <EntryForm
          metric={metric}
          initial={editing}
          onSave={handleSave}
          onCancel={() => {
            setShowForm(false)
            setEditing(undefined)
          }}
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Trend</h2>
        <TrendChart entries={entries} fields={metric.chartFields} labels={labels} unit={metric.fields.find((f) => f.key === metric.chartFields[0])?.unit} />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">History</h2>
        <EntryTable metric={metric} entries={entries} onEdit={handleEdit} onDelete={handleDelete} />
      </div>
    </div>
  )
}
