import { METRICS } from './metrics'
import { getEntries } from './storage'
import { daysAgoStr } from './dateUtils'
import type { StatusLevel } from '../types'

const LEVEL_SCORE: Record<StatusLevel, number> = {
  good: 100,
  warn: 55,
  bad: 15,
  neutral: -1, // excluded from scoring, no recent data
}

export interface RippleMetric {
  id: string
  name: string
  icon: string
  level: StatusLevel
  score: number
  daysAgo: number
}

export interface WellnessSnapshot {
  score: number | null
  ripples: RippleMetric[]
}

/** Aggregates each metric's most recent status within the last `windowDays` into a single 0-100 score. */
export function computeWellnessScore(windowDays = 7): WellnessSnapshot {
  const cutoff = daysAgoStr(windowDays)
  const ripples: RippleMetric[] = []

  for (const metric of METRICS) {
    const entries = getEntries(metric.id).filter((e) => e.date >= cutoff)
    if (entries.length === 0) continue
    const latest = entries[entries.length - 1]
    const status = metric.getStatus(latest)
    if (LEVEL_SCORE[status.level] < 0) continue
    ripples.push({
      id: metric.id,
      name: metric.name,
      icon: metric.icon,
      level: status.level,
      score: LEVEL_SCORE[status.level],
      daysAgo: Math.max(0, windowDays - entries.length + 1),
    })
  }

  if (ripples.length === 0) return { score: null, ripples: [] }
  const score = Math.round(ripples.reduce((sum, r) => sum + r.score, 0) / ripples.length)
  return { score, ripples: ripples.sort((a, b) => b.score - a.score) }
}
