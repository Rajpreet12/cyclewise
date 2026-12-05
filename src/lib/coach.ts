import { AWS_CONFIG, cloudSyncEnabled } from './awsConfig'
import { getValidIdToken } from './auth'
import { METRICS } from './metrics'
import { getEntries, getMedicationLogs, getMedications, getPcodEntries, getSettings } from './storage'
import { computeWellnessScore } from './wellness'
import { averageCycleLength, cycleRegularity, PCOD_SYMPTOMS } from './pcod'
import { daysAgoStr, todayStr } from './dateUtils'

export interface CoachTurn {
  role: 'user' | 'assistant'
  text: string
  flagged?: 'emergency' | 'filtered'
}

export interface CoachInsight {
  text: string
  createdAt: string
  filtered?: boolean
}

export interface CoachStatus {
  remaining: number
  limit: number
  insight: CoachInsight | null
}

const HISTORY_KEY = 'cyclewise-coach:chat'
const SUMMARY_DAYS = 30
const ENTRIES_PER_METRIC = 10

/** Builds a compact plain-text summary of the last 30 days for the coach. Dosages are left out on purpose. */
export function buildHealthSummary(): string {
  const cutoff = daysAgoStr(SUMMARY_DAYS)
  const settings = getSettings()
  const lines: string[] = [`Today: ${todayStr()}`, `Sex: ${settings.sex}`]

  const wellness = computeWellnessScore(7)
  if (wellness.score !== null) lines.push(`7-day wellness score: ${wellness.score}/100`)

  for (const metric of METRICS) {
    const entries = getEntries(metric.id)
      .filter((e) => e.date >= cutoff)
      .slice(-ENTRIES_PER_METRIC)
    if (entries.length === 0) continue
    lines.push('', `${metric.name} (last ${entries.length} entries):`)
    for (const e of entries) {
      const status = metric.getStatus(e)
      const extra = metric.id === 'sugar' && e.values.type ? ` [${e.values.type}]` : ''
      const mood = metric.id === 'habits' && e.values.mood ? `, mood ${e.values.mood}/5` : ''
      lines.push(`- ${e.date}: ${metric.primaryDisplay(e)}${extra}${mood} (${status.label})`)
    }
  }

  const pcod = getPcodEntries()
  if (pcod.length > 0) {
    const avg = averageCycleLength(pcod)
    const recent = pcod.filter((p) => p.date >= daysAgoStr(120))
    const counts = new Map<string, number>()
    for (const p of recent) for (const s of p.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1)
    const symptoms = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${PCOD_SYMPTOMS.find((s) => s.key === k)?.label ?? k} x${n}`)
    lines.push(
      '',
      'Cycle:',
      `- Last period start: ${pcod[pcod.length - 1].date}`,
      `- Average cycle: ${avg ? `${avg} days` : 'not enough data'}, ${cycleRegularity(pcod)}`,
    )
    if (symptoms.length) lines.push(`- Symptoms in last 4 months: ${symptoms.join(', ')}`)
  }

  const meds = getMedications().filter((m) => m.active)
  if (meds.length > 0) {
    const weekAgo = daysAgoStr(7)
    const logs = getMedicationLogs().filter((l) => l.date >= weekAgo)
    lines.push('', 'Medications (names only; doses are managed by their doctor):')
    for (const m of meds) {
      const mine = logs.filter((l) => l.medicationId === m.id && l.status !== 'pending')
      const taken = mine.filter((l) => l.status === 'taken').length
      const adherence = mine.length ? `${taken}/${mine.length} logged doses taken this week` : 'no doses logged this week'
      lines.push(`- ${m.name}: ${adherence}`)
    }
  }

  if (lines.length <= 3) lines.push('', 'No health data logged in the last 30 days.')
  return lines.join('\n').slice(0, 6000)
}

export function coachAvailable(): boolean {
  return cloudSyncEnabled
}

export class CoachError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function post<T>(payload: Record<string, unknown>): Promise<T> {
  const idToken = await getValidIdToken()
  if (!idToken) throw new CoachError('Sign in to use Cyclewise Coach.', 401)
  const res = await fetch(`${AWS_CONFIG.apiUrl}/coach`, {
    method: 'POST',
    headers: { Authorization: idToken, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new CoachError(data.error ?? 'Something went wrong.', res.status)
  return data as T
}

export function fetchCoachStatus(): Promise<CoachStatus> {
  return post<CoachStatus>({ mode: 'status' })
}

export async function fetchWeeklyInsight(): Promise<CoachInsight> {
  const res = await post<{ insight: CoachInsight }>({ mode: 'insight', summary: buildHealthSummary() })
  return res.insight
}

export function sendCoachMessage(message: string, history: CoachTurn[]) {
  return post<{ reply: string; flagged?: 'emergency' | 'filtered'; remaining: number; limit: number }>({
    mode: 'chat',
    message,
    summary: buildHealthSummary(),
    history: history.filter((t) => t.flagged !== 'emergency').map(({ role, text }) => ({ role, text })),
  })
}

// Chat history stays on this device only (not part of cloud sync or exports).
export function loadChatHistory(): CoachTurn[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as CoachTurn[]
  } catch {
    return []
  }
}

export function saveChatHistory(turns: CoachTurn[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(turns.slice(-40)))
}

export function clearChatHistory() {
  localStorage.removeItem(HISTORY_KEY)
}
