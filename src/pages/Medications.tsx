import { useEffect, useMemo, useRef, useState } from 'react'
import type { Medication } from '../types'
import { getMedicationLogs, getMedications, newId, saveMedicationLogs, saveMedications } from '../lib/storage'
import { dosesForDate, setDoseStatus, type Dose } from '../lib/medications'
import { todayStr } from '../lib/dateUtils'

export default function Medications() {
  const [medications, setMedications] = useState<Medication[]>(() => getMedications())
  const [logs, setLogs] = useState(() => getMedicationLogs())
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Medication | undefined>(undefined)
  const [notifyPermission, setNotifyPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )
  const notifiedRef = useRef<Set<string>>(new Set())

  const today = todayStr()
  const doses = useMemo(() => dosesForDate(medications, logs, today), [medications, logs, today])

  // Best-effort in-app reminders: only fire while this tab is open, since the
  // app has no backend to deliver real push notifications when it's closed.
  useEffect(() => {
    if (notifyPermission !== 'granted') return
    const interval = setInterval(() => {
      const now = new Date()
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const currentDoses = dosesForDate(getMedications(), getMedicationLogs(), todayStr())
      for (const dose of currentDoses) {
        const key = `${dose.medication.id}-${dose.date}-${dose.time}`
        if (dose.status === 'pending' && dose.time <= hhmm && !notifiedRef.current.has(key)) {
          notifiedRef.current.add(key)
          new Notification(`Time for ${dose.medication.name}`, {
            body: dose.medication.dosage ? `${dose.medication.dosage} — scheduled ${dose.time}` : `Scheduled ${dose.time}`,
            tag: key,
          })
        }
      }
    }, 30000)
    return () => clearInterval(interval)
  }, [notifyPermission])

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return
    const perm = await Notification.requestPermission()
    setNotifyPermission(perm)
  }

  const refresh = () => {
    setMedications(getMedications())
    setLogs(getMedicationLogs())
  }

  const openNew = () => {
    setEditing(undefined)
    setShowForm(true)
  }

  const openEdit = (med: Medication) => {
    setEditing(med)
    setShowForm(true)
  }

  const handleDelete = (id: string) => {
    if (!confirm('Delete this medication?')) return
    saveMedications(getMedications().filter((m) => m.id !== id))
    refresh()
  }

  const handleToggleActive = (med: Medication) => {
    saveMedications(getMedications().map((m) => (m.id === med.id ? { ...m, active: !m.active } : m)))
    refresh()
  }

  const handleMark = (dose: Dose, status: 'taken' | 'skipped') => {
    const updated = setDoseStatus(getMedicationLogs(), dose.medication.id, dose.date, dose.time, status, newId)
    saveMedicationLogs(updated)
    refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            <span>💊</span> Medications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Track doses and get reminders while the app is open</p>
        </div>
        {!showForm && (
          <button onClick={openNew} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            + Add medication
          </button>
        )}
      </div>

      {notifyPermission !== 'granted' && notifyPermission !== 'unsupported' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-900/20 dark:text-indigo-300">
          <span>
            Enable browser notifications to get reminded when a dose is due. Reminders only fire while this tab is open — there's no
            backend to deliver them when the app is closed.
          </span>
          <button onClick={requestNotifications} className="whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
            Enable notifications
          </button>
        </div>
      )}

      {showForm && (
        <MedicationForm
          initial={editing}
          onSave={(med) => {
            const all = getMedications()
            const updated = editing ? all.map((m) => (m.id === med.id ? med : m)) : [...all, med]
            saveMedications(updated)
            setShowForm(false)
            setEditing(undefined)
            refresh()
          }}
          onCancel={() => {
            setShowForm(false)
            setEditing(undefined)
          }}
        />
      )}

      <div>
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Today</h2>
        {doses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400 dark:border-slate-700">
            No doses scheduled today
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {doses.map((dose) => (
              <div
                key={`${dose.medication.id}-${dose.time}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-50">
                    {dose.medication.name} <span className="text-sm font-normal text-slate-400">{dose.medication.dosage}</span>
                  </div>
                  <div className="text-xs text-slate-400">{dose.time}</div>
                </div>
                {dose.status === 'pending' ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleMark(dose, 'taken')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      Taken
                    </button>
                    <button
                      onClick={() => handleMark(dose, 'skipped')}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Skip
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      dose.status === 'taken'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {dose.status === 'taken' ? 'Taken' : 'Skipped'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">All medications</h2>
        {medications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400 dark:border-slate-700">
            No medications added yet
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Dosage</th>
                  <th className="px-3 py-2 font-medium">Times</th>
                  <th className="px-3 py-2 font-medium">Active</th>
                  <th className="px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {medications.map((med) => (
                  <tr key={med.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                    <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-50">{med.name}</td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{med.dosage}</td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{med.times.join(', ')}</td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => handleToggleActive(med)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          med.active
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {med.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button onClick={() => openEdit(med)} className="mr-2 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(med.id)} className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400">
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

function MedicationForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Medication
  onSave: (med: Medication) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [dosage, setDosage] = useState(initial?.dosage ?? '')
  const [times, setTimes] = useState<string[]>(initial?.times ?? ['08:00'])
  const [notes, setNotes] = useState(initial?.notes ?? '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || times.length === 0) return
    onSave({
      id: initial?.id ?? newId(),
      name: name.trim(),
      dosage: dosage.trim(),
      times: [...times].sort(),
      notes: notes || undefined,
      active: initial?.active ?? true,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Name *</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Levothyroxine"
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Dosage</span>
          <input
            type="text"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="e.g. 50mcg"
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
        </label>
      </div>

      <div>
        <span className="mb-1 block text-sm text-slate-500 dark:text-slate-400">Times per day</span>
        <div className="flex flex-wrap items-center gap-2">
          {times.map((t, i) => (
            <div key={i} className="flex items-center gap-1">
              <input
                type="time"
                value={t}
                onChange={(e) => setTimes((ts) => ts.map((x, j) => (j === i ? e.target.value : x)))}
                className="rounded-lg border border-slate-300 bg-transparent px-2 py-1.5 text-sm dark:border-slate-700"
              />
              {times.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTimes((ts) => ts.filter((_, j) => j !== i))}
                  className="text-slate-400 hover:text-rose-600"
                  aria-label="Remove time"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setTimes((ts) => [...ts, '08:00'])}
            className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            + Add time
          </button>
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
          {initial ? 'Save changes' : 'Add medication'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
