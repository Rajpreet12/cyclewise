import type { Medication, MetricEntry, PcodEntry } from '../types'
import { daysAgoStr } from './dateUtils'
import { getEntries, getPcodEntries, getMedications, newId, saveEntries, savePcodEntries, saveMedications } from './storage'

const PREFIX = 'health-app:'
const SEEDED_KEY = PREFIX + 'seeded'

function entry(daysAgo: number, values: MetricEntry['values']): MetricEntry {
  return { id: newId(), date: daysAgoStr(daysAgo), values }
}

function buildSeed() {
  const bp: MetricEntry[] = [
    entry(13, { systolic: 118, diastolic: 76, pulse: 72 }),
    entry(10, { systolic: 122, diastolic: 79, pulse: 75 }),
    entry(7, { systolic: 119, diastolic: 78, pulse: 70 }),
    entry(4, { systolic: 125, diastolic: 82, pulse: 74 }),
    entry(1, { systolic: 131, diastolic: 85, pulse: 76 }),
    entry(0, { systolic: 117, diastolic: 75, pulse: 71 }),
  ]

  const sugar: MetricEntry[] = [
    entry(13, { type: 'fasting', value: 92 }),
    entry(10, { type: 'fasting', value: 96 }),
    entry(7, { type: 'postprandial', value: 132 }),
    entry(4, { type: 'fasting', value: 89 }),
    entry(1, { type: 'fasting', value: 98 }),
    entry(0, { type: 'postprandial', value: 148 }),
  ]

  const fitness: MetricEntry[] = [
    entry(13, { weight: 62.5, steps: 8200, exerciseMinutes: 35, exerciseType: 'walking' }),
    entry(10, { weight: 62.2, steps: 6400, exerciseMinutes: 20, exerciseType: 'yoga' }),
    entry(7, { weight: 62.0, steps: 9500, exerciseMinutes: 40, exerciseType: 'cardio' }),
    entry(4, { weight: 61.8, steps: 7200, exerciseMinutes: 30, exerciseType: 'strength' }),
    entry(1, { weight: 61.5, steps: 10200, exerciseMinutes: 45, exerciseType: 'running' }),
    entry(0, { weight: 61.4, steps: 8800, exerciseMinutes: 30, exerciseType: 'walking' }),
  ]

  const habits: MetricEntry[] = [
    entry(6, { sleepHours: 6, hydration: 4, movement: 15, mood: '2' }),
    entry(5, { sleepHours: 6.5, hydration: 5, movement: 20, mood: '3' }),
    entry(4, { sleepHours: 7.5, hydration: 7, movement: 30, mood: '4' }),
    entry(3, { sleepHours: 8, hydration: 8, movement: 25, mood: '4' }),
    entry(2, { sleepHours: 7, hydration: 6, movement: 40, mood: '4' }),
    entry(1, { sleepHours: 8.5, hydration: 8, movement: 35, mood: '5' }),
    entry(0, { sleepHours: 7.5, hydration: 7, movement: 30, mood: '4' }),
  ]

  const hb: MetricEntry[] = [entry(30, { value: 12.8 }), entry(14, { value: 13.1 }), entry(0, { value: 12.6 })]

  const uricAcid: MetricEntry[] = [entry(30, { value: 4.2 }), entry(14, { value: 4.5 }), entry(0, { value: 4.1 })]

  const thyroid: MetricEntry[] = [
    entry(30, { tsh: 2.1, t3: 120, t4: 8.2 }),
    entry(14, { tsh: 2.4, t3: 118, t4: 7.9 }),
    entry(0, { tsh: 2.0, t3: 125, t4: 8.5 }),
  ]

  const pcod: PcodEntry[] = [
    // Long, uneven cycles (50, 55, 37, 48 days), so first-time visitors see how irregular cycles are handled.
    { id: newId(), date: daysAgoStr(210), flow: 'medium', symptoms: ['cramps', 'bloating'] },
    { id: newId(), date: daysAgoStr(160), flow: 'heavy', symptoms: ['acne', 'moodSwings', 'cramps'] },
    { id: newId(), date: daysAgoStr(105), flow: 'light', symptoms: ['fatigue', 'excessHair'] },
    { id: newId(), date: daysAgoStr(68), flow: 'medium', symptoms: ['acne', 'weightGain'] },
    { id: newId(), date: daysAgoStr(20), flow: 'heavy', symptoms: ['cramps', 'fatigue'] },
  ]

  const medications: Medication[] = [
    { id: newId(), name: 'Levothyroxine', dosage: '50mcg', times: ['08:00'], active: true },
  ]

  return { bp, sugar, fitness, habits, hb, uricAcid, thyroid, pcod, medications }
}

/** Populates a brand-new browser with sample readings so the app doesn't look empty on first visit. Never overwrites real data. */
export function seedIfNeeded() {
  if (localStorage.getItem(SEEDED_KEY)) return

  const metricIds = ['bp', 'sugar', 'fitness', 'habits', 'hb', 'uricAcid', 'thyroid']
  const alreadyHasData = metricIds.some((id) => getEntries(id).length > 0) || getPcodEntries().length > 0 || getMedications().length > 0

  if (!alreadyHasData) {
    const seed = buildSeed()
    saveEntries('bp', seed.bp)
    saveEntries('sugar', seed.sugar)
    saveEntries('fitness', seed.fitness)
    saveEntries('habits', seed.habits)
    saveEntries('hb', seed.hb)
    saveEntries('uricAcid', seed.uricAcid)
    saveEntries('thyroid', seed.thyroid)
    savePcodEntries(seed.pcod)
    saveMedications(seed.medications)
  }

  localStorage.setItem(SEEDED_KEY, 'true')
}
