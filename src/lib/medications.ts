import type { DoseStatus, Medication, MedicationLog } from '../types'

export interface Dose {
  medication: Medication
  time: string
  date: string
  status: DoseStatus
  log?: MedicationLog
}

export function dosesForDate(medications: Medication[], logs: MedicationLog[], date: string): Dose[] {
  const doses: Dose[] = []
  for (const med of medications) {
    if (!med.active) continue
    for (const time of med.times) {
      const log = logs.find((l) => l.medicationId === med.id && l.date === date && l.time === time)
      doses.push({ medication: med, time, date, status: log?.status ?? 'pending', log })
    }
  }
  return doses.sort((a, b) => a.time.localeCompare(b.time))
}

export function setDoseStatus(
  logs: MedicationLog[],
  medicationId: string,
  date: string,
  time: string,
  status: DoseStatus,
  newId: () => string,
): MedicationLog[] {
  const existing = logs.find((l) => l.medicationId === medicationId && l.date === date && l.time === time)
  const loggedAt = new Date().toISOString()
  if (existing) {
    return logs.map((l) => (l === existing ? { ...l, status, loggedAt } : l))
  }
  return [...logs, { id: newId(), medicationId, date, time, status, loggedAt }]
}
