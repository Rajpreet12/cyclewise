import type { PcodEntry, Symptom } from '../types'
import { daysBetween } from './dateUtils'

export const PCOD_SYMPTOMS: Symptom[] = [
  { key: 'acne', label: 'Acne' },
  { key: 'weightGain', label: 'Weight gain' },
  { key: 'hairLoss', label: 'Hair loss' },
  { key: 'excessHair', label: 'Excess hair growth' },
  { key: 'cramps', label: 'Cramps' },
  { key: 'moodSwings', label: 'Mood swings' },
  { key: 'fatigue', label: 'Fatigue' },
  { key: 'bloating', label: 'Bloating' },
  { key: 'headache', label: 'Headache' },
  { key: 'cravings', label: 'Cravings' },
]

export interface CycleInfo {
  entry: PcodEntry
  cycleLength: number | null // days since previous period start
}

export function withCycleLengths(entries: PcodEntry[]): CycleInfo[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  return sorted.map((entry, i) => ({
    entry,
    cycleLength: i === 0 ? null : daysBetween(sorted[i - 1].date, entry.date),
  }))
}

export function averageCycleLength(entries: PcodEntry[]): number | null {
  const lengths = withCycleLengths(entries)
    .map((c) => c.cycleLength)
    .filter((n): n is number => n !== null)
  if (lengths.length === 0) return null
  return Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
}

const RECENT_CYCLES = 6

function cycleLengths(entries: PcodEntry[]): number[] {
  return withCycleLengths(entries)
    .map((c) => c.cycleLength)
    .filter((n): n is number => n !== null)
}

function lastStartDate(entries: PcodEntry[]): string {
  return entries.reduce((latest, e) => (e.date > latest ? e.date : latest), entries[0].date)
}

function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function nextPredictedDate(entries: PcodEntry[]): string | null {
  if (entries.length === 0) return null
  return addDays(lastStartDate(entries), averageCycleLength(entries) ?? 28)
}

/**
 * Range between the shortest and longest of the recent cycles. Shown instead of a single date for
 * irregular cycles, where validation found single-date predictions are off by ~20 days on average.
 */
export function nextPredictedWindow(entries: PcodEntry[]): { from: string; to: string } | null {
  const recent = cycleLengths(entries).slice(-RECENT_CYCLES)
  if (recent.length < 2) return null
  const last = lastStartDate(entries)
  return { from: addDays(last, Math.min(...recent)), to: addDays(last, Math.max(...recent)) }
}

/**
 * Irregular when 2+ of the last 6 cycles fall outside 21-35 days (1+ while fewer than 4 are logged).
 * Looking only at recent cycles, and needing two, keeps one unusual cycle from labeling a regular user for good.
 */
export function cycleRegularity(entries: PcodEntry[]): 'regular' | 'irregular' | 'unknown' {
  const lengths = cycleLengths(entries)
  if (lengths.length < 2) return 'unknown'
  const outside = lengths.slice(-RECENT_CYCLES).filter((l) => l < 21 || l > 35).length
  return outside >= (lengths.length < 4 ? 1 : 2) ? 'irregular' : 'regular'
}
