import type { MetricConfig, MetricEntry, Status } from '../types'
import { getSettings } from './storage'

const num = (entry: MetricEntry, key: string): number => {
  const v = entry.values[key]
  return typeof v === 'number' ? v : parseFloat(String(v))
}

// ---- Blood Pressure ----
const bpStatus = (entry: MetricEntry): Status => {
  const sys = num(entry, 'systolic')
  const dia = num(entry, 'diastolic')
  if (!sys || !dia) return { label: '—', level: 'neutral' }
  // Diastolic is always lower than systolic in a valid reading; a value entered
  // the other way around can't be meaningfully categorized as high/low/normal.
  if (dia >= sys) return { label: 'Check reading', level: 'warn' }
  // Most severe/urgent category wins, so a dangerously high reading is never
  // masked just because the other number happens to be low.
  if (sys >= 180 || dia >= 120) return { label: 'Crisis', level: 'bad' }
  if (sys >= 140 || dia >= 90) return { label: 'High (Stage 2)', level: 'bad' }
  if (sys >= 130 || dia >= 80) return { label: 'High (Stage 1)', level: 'bad' }
  if (sys < 90 || dia < 60) return { label: 'Low', level: 'warn' }
  if (sys >= 120) return { label: 'Elevated', level: 'warn' }
  return { label: 'Normal', level: 'good' }
}

// ---- Blood Sugar ----
const sugarStatus = (entry: MetricEntry): Status => {
  const val = num(entry, 'value')
  const type = String(entry.values.type ?? 'fasting')
  if (!val) return { label: '—', level: 'neutral' }
  if (type === 'hba1c') {
    if (val < 5.7) return { label: 'Normal', level: 'good' }
    if (val < 6.5) return { label: 'Prediabetes', level: 'warn' }
    return { label: 'Diabetes range', level: 'bad' }
  }
  if (type === 'fasting') {
    if (val < 70) return { label: 'Low', level: 'warn' }
    if (val <= 99) return { label: 'Normal', level: 'good' }
    if (val <= 125) return { label: 'Prediabetes', level: 'warn' }
    return { label: 'Diabetes range', level: 'bad' }
  }
  // postprandial / random
  if (val < 70) return { label: 'Low', level: 'warn' }
  if (val < 140) return { label: 'Normal', level: 'good' }
  if (val < 200) return { label: 'Elevated', level: 'warn' }
  return { label: 'High', level: 'bad' }
}

// ---- Fitness ----
const fitnessStatus = (entry: MetricEntry): Status => {
  const steps = num(entry, 'steps')
  const mins = num(entry, 'exerciseMinutes')
  if (!steps && !mins) return { label: '—', level: 'neutral' }
  if (steps >= 8000 || mins >= 30) return { label: 'Goal met', level: 'good' }
  if (steps >= 4000 || mins >= 15) return { label: 'Active', level: 'warn' }
  return { label: 'Low activity', level: 'neutral' }
}

// ---- Hemoglobin ----
const hbStatus = (entry: MetricEntry): Status => {
  const val = num(entry, 'value')
  if (!val) return { label: '—', level: 'neutral' }
  const sex = getSettings().sex
  const [lo, hi] = sex === 'male' ? [13.5, 17.5] : [12.0, 15.5]
  if (val < lo) return { label: 'Low', level: 'bad' }
  if (val > hi) return { label: 'High', level: 'warn' }
  return { label: 'Normal', level: 'good' }
}

// ---- Uric Acid ----
const uricAcidStatus = (entry: MetricEntry): Status => {
  const val = num(entry, 'value')
  if (!val) return { label: '—', level: 'neutral' }
  const sex = getSettings().sex
  const [lo, hi] = sex === 'male' ? [3.4, 7.0] : [2.4, 6.0]
  if (val < lo) return { label: 'Low', level: 'warn' }
  if (val > hi) return { label: 'High', level: 'bad' }
  return { label: 'Normal', level: 'good' }
}

// ---- Thyroid ----
const thyroidStatus = (entry: MetricEntry): Status => {
  const tsh = num(entry, 'tsh')
  if (!tsh) return { label: '—', level: 'neutral' }
  if (tsh < 0.4) return { label: 'Low (hyper)', level: 'bad' }
  if (tsh > 4.0) return { label: 'High (hypo)', level: 'bad' }
  return { label: 'Normal', level: 'good' }
}

// ---- Daily habits ----
const habitsStatus = (entry: MetricEntry): Status => {
  const sleep = num(entry, 'sleepHours')
  const hydration = num(entry, 'hydration')
  const movement = num(entry, 'movement')
  const mood = num(entry, 'mood')
  const tracked = [sleep, hydration, movement, mood].filter((v) => !isNaN(v) && v !== 0)
  if (tracked.length === 0) return { label: '—', level: 'neutral' }

  let hits = 0
  let checks = 0
  if (!isNaN(sleep) && sleep > 0) {
    checks++
    if (sleep >= 7 && sleep <= 9) hits++
  }
  if (!isNaN(hydration) && hydration > 0) {
    checks++
    if (hydration >= 6) hits++
  }
  if (!isNaN(movement) && movement > 0) {
    checks++
    if (movement >= 20) hits++
  }
  if (!isNaN(mood) && mood > 0) {
    checks++
    if (mood >= 4) hits++
  }
  if (checks === 0) return { label: '—', level: 'neutral' }
  const ratio = hits / checks
  if (ratio >= 0.75) return { label: 'On track', level: 'good' }
  if (ratio >= 0.4) return { label: 'Mixed', level: 'warn' }
  return { label: 'Off track', level: 'bad' }
}

export const METRICS: MetricConfig[] = [
  {
    id: 'habits',
    name: 'Daily Habits',
    shortName: 'Habits',
    icon: '🌊',
    description: 'Sleep, hydration, movement and mood',
    fields: [
      { key: 'sleepHours', label: 'Sleep', unit: 'hrs', type: 'number', min: 0, max: 16, step: 0.5 },
      { key: 'hydration', label: 'Hydration', unit: 'glasses', type: 'number', min: 0, max: 20 },
      { key: 'movement', label: 'Movement', unit: 'min', type: 'number', min: 0, max: 600 },
      {
        key: 'mood',
        label: 'Mood',
        type: 'select',
        options: [
          { label: '1 - Rough', value: '1' },
          { label: '2 - Low', value: '2' },
          { label: '3 - Okay', value: '3' },
          { label: '4 - Good', value: '4' },
          { label: '5 - Great', value: '5' },
        ],
      },
    ],
    chartFields: ['sleepHours', 'hydration', 'movement'],
    getStatus: habitsStatus,
    primaryDisplay: (e) => {
      const parts: string[] = []
      if (e.values.sleepHours) parts.push(`${e.values.sleepHours}h sleep`)
      if (e.values.hydration) parts.push(`${e.values.hydration} glasses`)
      if (e.values.movement) parts.push(`${e.values.movement} min`)
      return parts.join(' · ') || '-'
    },
  },
  {
    id: 'bp',
    name: 'Blood Pressure',
    shortName: 'BP',
    icon: '❤️',
    description: 'Normal: below 120/80 mmHg',
    fields: [
      { key: 'systolic', label: 'Systolic', unit: 'mmHg', type: 'number', required: true, min: 40, max: 300 },
      { key: 'diastolic', label: 'Diastolic', unit: 'mmHg', type: 'number', required: true, min: 20, max: 200 },
      { key: 'pulse', label: 'Pulse', unit: 'bpm', type: 'number', min: 20, max: 250 },
    ],
    chartFields: ['systolic', 'diastolic'],
    getStatus: bpStatus,
    primaryDisplay: (e) => `${e.values.systolic ?? '-'}/${e.values.diastolic ?? '-'}`,
  },
  {
    id: 'sugar',
    name: 'Blood Sugar',
    shortName: 'Sugar',
    icon: '🩸',
    description: 'Fasting normal: 70-99 mg/dL',
    fields: [
      {
        key: 'type',
        label: 'Reading type',
        type: 'select',
        required: true,
        options: [
          { label: 'Fasting', value: 'fasting' },
          { label: 'Post-meal (2hr)', value: 'postprandial' },
          { label: 'Random', value: 'random' },
          { label: 'HbA1c (%)', value: 'hba1c' },
        ],
      },
      { key: 'value', label: 'Value', unit: 'mg/dL', type: 'number', required: true, min: 0, max: 800 },
    ],
    chartFields: ['value'],
    getStatus: sugarStatus,
    primaryDisplay: (e) => `${e.values.value ?? '-'} ${e.values.type === 'hba1c' ? '%' : 'mg/dL'}`,
  },
  {
    id: 'fitness',
    name: 'Fitness',
    shortName: 'Fitness',
    icon: '🏃',
    description: 'Goal: 8,000+ steps or 30+ min exercise',
    fields: [
      { key: 'weight', label: 'Weight', unit: 'kg', type: 'number', min: 0, max: 400, step: 0.1 },
      { key: 'steps', label: 'Steps', type: 'number', min: 0, max: 100000 },
      { key: 'exerciseMinutes', label: 'Exercise', unit: 'min', type: 'number', min: 0, max: 1000 },
      {
        key: 'exerciseType',
        label: 'Exercise type',
        type: 'select',
        options: [
          { label: 'None', value: 'none' },
          { label: 'Walking', value: 'walking' },
          { label: 'Running', value: 'running' },
          { label: 'Yoga', value: 'yoga' },
          { label: 'Strength', value: 'strength' },
          { label: 'Cardio', value: 'cardio' },
          { label: 'Cycling', value: 'cycling' },
          { label: 'Other', value: 'other' },
        ],
      },
    ],
    chartFields: ['weight'],
    getStatus: fitnessStatus,
    primaryDisplay: (e) => {
      const parts: string[] = []
      if (e.values.weight) parts.push(`${e.values.weight} kg`)
      if (e.values.steps) parts.push(`${e.values.steps} steps`)
      if (e.values.exerciseMinutes) parts.push(`${e.values.exerciseMinutes} min`)
      return parts.join(' · ') || '-'
    },
  },
  {
    id: 'hb',
    name: 'Hemoglobin',
    shortName: 'HB',
    icon: '🩸',
    description: 'Normal: ~12.0-15.5 g/dL (female), 13.5-17.5 g/dL (male)',
    fields: [{ key: 'value', label: 'Hemoglobin', unit: 'g/dL', type: 'number', required: true, min: 0, max: 25, step: 0.1 }],
    chartFields: ['value'],
    getStatus: hbStatus,
    primaryDisplay: (e) => `${e.values.value ?? '-'} g/dL`,
  },
  {
    id: 'uricAcid',
    name: 'Uric Acid',
    shortName: 'Uric Acid',
    icon: '🪨',
    description: 'Normal: ~2.4-6.0 mg/dL (female), 3.4-7.0 mg/dL (male)',
    fields: [{ key: 'value', label: 'Uric Acid', unit: 'mg/dL', type: 'number', required: true, min: 0, max: 30, step: 0.1 }],
    chartFields: ['value'],
    getStatus: uricAcidStatus,
    primaryDisplay: (e) => `${e.values.value ?? '-'} mg/dL`,
  },
  {
    id: 'thyroid',
    name: 'Thyroid',
    shortName: 'Thyroid',
    icon: '🦋',
    description: 'TSH normal range: ~0.4-4.0 mIU/L',
    fields: [
      { key: 'tsh', label: 'TSH', unit: 'mIU/L', type: 'number', required: true, min: 0, max: 100, step: 0.01 },
      { key: 't3', label: 'T3', unit: 'ng/dL', type: 'number', min: 0, max: 1000, step: 0.1 },
      { key: 't4', label: 'T4', unit: 'µg/dL', type: 'number', min: 0, max: 100, step: 0.1 },
    ],
    chartFields: ['tsh'],
    getStatus: thyroidStatus,
    primaryDisplay: (e) => `TSH ${e.values.tsh ?? '-'}`,
  },
]

export function getMetric(id: string): MetricConfig | undefined {
  return METRICS.find((m) => m.id === id)
}
