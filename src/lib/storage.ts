import type { AppSettings, Medication, MedicationLog, MetricEntry, PcodEntry } from '../types'

const PREFIX = 'health-app:'

// Dynamic import avoids a static circular dependency: sync.ts imports
// exportAllData/importAllData from this module.
function schedulePush() {
  import('./sync')
    .then((m) => m.pushToCloud())
    .catch(() => {})
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJSON<T>(key: string, value: T) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

export function getEntries(metricId: string): MetricEntry[] {
  const entries = readJSON<MetricEntry[]>(metricId, [])
  return entries.sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
}

export function saveEntries(metricId: string, entries: MetricEntry[]) {
  writeJSON(metricId, entries)
  schedulePush()
}

export function addEntry(metricId: string, entry: MetricEntry) {
  const entries = getEntries(metricId)
  entries.push(entry)
  saveEntries(metricId, entries)
}

export function updateEntry(metricId: string, entry: MetricEntry) {
  const entries = getEntries(metricId).map((e) => (e.id === entry.id ? entry : e))
  saveEntries(metricId, entries)
}

export function deleteEntry(metricId: string, id: string) {
  const entries = getEntries(metricId).filter((e) => e.id !== id)
  saveEntries(metricId, entries)
}

export function getPcodEntries(): PcodEntry[] {
  return readJSON<PcodEntry[]>('pcod', []).sort((a, b) => a.date.localeCompare(b.date))
}

export function savePcodEntries(entries: PcodEntry[]) {
  writeJSON('pcod', entries)
  schedulePush()
}

export function getMedications(): Medication[] {
  return readJSON<Medication[]>('medications', [])
}

export function saveMedications(meds: Medication[]) {
  writeJSON('medications', meds)
  schedulePush()
}

export function getMedicationLogs(): MedicationLog[] {
  return readJSON<MedicationLog[]>('medication-logs', [])
}

export function saveMedicationLogs(logs: MedicationLog[]) {
  writeJSON('medication-logs', logs)
  schedulePush()
}

export function getSettings(): AppSettings {
  return readJSON<AppSettings>('settings', { sex: 'female' })
}

export function saveSettings(settings: AppSettings) {
  writeJSON('settings', settings)
  schedulePush()
}

export function exportAllData(): string {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))
  const data: Record<string, unknown> = {}
  for (const k of keys) {
    try {
      data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k) ?? 'null')
    } catch {
      // skip
    }
  }
  return JSON.stringify(data, null, 2)
}

export function importAllData(json: string) {
  const data = JSON.parse(json) as Record<string, unknown>
  for (const [key, value] of Object.entries(data)) {
    writeJSON(key, value)
  }
}

/** Same as importAllData but also pushes the merged result back to the cloud (used for local file restores). */
export function importAllDataAndSync(json: string) {
  importAllData(json)
  schedulePush()
}

export function clearAllData() {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))
  for (const k of keys) localStorage.removeItem(k)
  schedulePush()
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
