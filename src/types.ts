export type FieldType = 'number' | 'select' | 'text'

export interface FieldOption {
  label: string
  value: string
}

export interface FieldConfig {
  key: string
  label: string
  unit?: string
  type: FieldType
  options?: FieldOption[]
  step?: number
  min?: number
  max?: number
  required?: boolean
  placeholder?: string
}

export type StatusLevel = 'good' | 'warn' | 'bad' | 'neutral'

export interface Status {
  label: string
  level: StatusLevel
}

export interface MetricEntry {
  id: string
  date: string // yyyy-mm-dd
  time?: string // HH:mm
  notes?: string
  values: Record<string, string | number>
}

export interface MetricConfig {
  id: string
  name: string
  shortName: string
  icon: string
  unit?: string
  fields: FieldConfig[]
  chartFields: string[]
  getStatus: (entry: MetricEntry) => Status
  primaryDisplay: (entry: MetricEntry) => string
  description?: string
}

export interface Symptom {
  key: string
  label: string
}

export interface PcodEntry {
  id: string
  date: string // period start date, yyyy-mm-dd
  flow: 'light' | 'medium' | 'heavy'
  symptoms: string[]
  notes?: string
}

export type Sex = 'female' | 'male'

export interface AppSettings {
  sex: Sex
  name?: string
}

export interface Medication {
  id: string
  name: string
  dosage: string
  times: string[] // HH:mm, one per scheduled dose per day
  notes?: string
  active: boolean
}

export type DoseStatus = 'pending' | 'taken' | 'skipped'

export interface MedicationLog {
  id: string
  medicationId: string
  date: string // yyyy-mm-dd
  time: string // scheduled HH:mm this log is for
  status: DoseStatus
  loggedAt?: string // ISO timestamp
}
