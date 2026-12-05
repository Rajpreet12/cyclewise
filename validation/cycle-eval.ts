// Evaluates Cyclewise's next-period prediction and regularity check on simulated cycle histories.
// Usage: npx tsx validation/cycle-eval.ts   (set EVAL_TZ to test timezone behavior, e.g. EVAL_TZ=Asia/Kolkata)
//
// The data is SYNTHETIC. Cohort parameters are modeling assumptions, not fits to patient data:
//   regular     person mean ~ N(28, 2) days, within-person SD 2.5
//   irregular   person mean ~ N(30, 3) days, within-person SD 5
//   pcos-like   person mean ~ U(38, 60) days (oligomenorrhea: cycles > 35 days), within-person SD 30% of mean,
//               plus a 10% chance any cycle is a long gap of 90-150 days
import { mkdirSync, writeFileSync } from 'node:fs'
import { cycleRegularity, nextPredictedDate, nextPredictedWindow } from '../src/lib/pcod'
import type { PcodEntry } from '../src/types'

// Windows ignores a TZ variable set at launch, but Node honors one set at runtime.
if (process.env.EVAL_TZ) process.env.TZ = process.env.EVAL_TZ

const PEOPLE_PER_COHORT = 300
const CYCLES_PER_PERSON = 12
const MIN_LOGGED = 4 // predictions start once 4 period starts (3 cycle lengths) are logged

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(42)
const normal = (mean: number, sd: number) =>
  mean + sd * Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())
const uniform = (lo: number, hi: number) => lo + (hi - lo) * rand()
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

type Cohort = 'regular' | 'irregular' | 'pcos-like'

function simulateLengths(cohort: Cohort): number[] {
  const out: number[] = []
  if (cohort === 'regular') {
    const mean = normal(28, 2)
    for (let i = 0; i < CYCLES_PER_PERSON; i++) out.push(Math.round(clamp(normal(mean, 2.5), 18, 60)))
  } else if (cohort === 'irregular') {
    const mean = normal(30, 3)
    for (let i = 0; i < CYCLES_PER_PERSON; i++) out.push(Math.round(clamp(normal(mean, 5), 18, 70)))
  } else {
    const mean = uniform(38, 60)
    for (let i = 0; i < CYCLES_PER_PERSON; i++) {
      const len = rand() < 0.1 ? uniform(90, 150) : normal(mean, 0.3 * mean)
      out.push(Math.round(clamp(len, 21, 150)))
    }
  }
  return out
}

// Ground-truth dates are built in UTC so they don't depend on the machine's timezone.
const DAY = 86_400_000
const START = Date.UTC(2025, 0, 6)
const toDateStr = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const utcMs = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))

function startDates(lengths: number[]): string[] {
  const dates = [toDateStr(START)]
  let t = START
  for (const len of lengths) dates.push(toDateStr((t += len * DAY)))
  return dates
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

type Predictor = (dates: string[]) => string
const addDays = (date: string, n: number) => toDateStr(utcMs(date) + Math.round(n) * DAY)
const lengthsOf = (dates: string[]) => dates.slice(1).map((d, i) => (utcMs(d) - utcMs(dates[i])) / DAY)

const predictors: Record<string, Predictor> = {
  'baseline: fixed 28 days': (d) => addDays(d[d.length - 1], 28),
  'baseline: last cycle length': (d) => addDays(d[d.length - 1], lengthsOf(d).at(-1)!),
  'cyclewise (current): mean of all cycles': (d) =>
    nextPredictedDate(d.map((date, i): PcodEntry => ({ id: String(i), date, flow: 'medium', symptoms: [] })))!,
  'candidate: median of last 6 cycles': (d) => addDays(d[d.length - 1], median(lengthsOf(d).slice(-6))),
}

// The app's window: between the shortest and longest of the last 6 cycles.
const windowFor = (dates: string[]) =>
  nextPredictedWindow(dates.map((date, i): PcodEntry => ({ id: String(i), date, flow: 'medium', symptoms: [] })))!

const round1 = (x: number) => Math.round(x * 10) / 10
const pct = (n: number, d: number) => round1((100 * n) / d)

const cohorts: Cohort[] = ['regular', 'irregular', 'pcos-like']
const results: Record<string, unknown> = {
  timezone: process.env.TZ ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'local',
  tzOffsetMinutes: new Date().getTimezoneOffset(),
  peoplePerCohort: PEOPLE_PER_COHORT,
  cohorts: {},
}

for (const cohort of cohorts) {
  const people = Array.from({ length: PEOPLE_PER_COHORT }, () => startDates(simulateLengths(cohort)))
  const errors: Record<string, number[]> = Object.fromEntries(Object.keys(predictors).map((k) => [k, []]))
  let covered = 0, windows = 0, widthSum = 0
  for (const dates of people) {
    for (let n = MIN_LOGGED; n < dates.length; n++) {
      const logged = dates.slice(0, n)
      const actual = utcMs(dates[n])
      for (const [name, predict] of Object.entries(predictors)) {
        errors[name].push((utcMs(predict(logged)) - actual) / DAY)
      }
      const w = windowFor(logged)
      windows++
      widthSum += (utcMs(w.to) - utcMs(w.from)) / DAY
      if (actual >= utcMs(w.from) && actual <= utcMs(w.to)) covered++
    }
  }

  const predictorStats = Object.fromEntries(
    Object.entries(errors).map(([name, errs]) => {
      const abs = errs.map(Math.abs)
      return [
        name,
        {
          maeDays: round1(abs.reduce((a, b) => a + b, 0) / abs.length),
          medianAbsErrorDays: round1(median(abs)),
          biasDays: round1(errs.reduce((a, b) => a + b, 0) / errs.length),
          within3DaysPct: pct(abs.filter((e) => e <= 3).length, abs.length),
          within7DaysPct: pct(abs.filter((e) => e <= 7).length, abs.length),
        },
      ]
    }),
  )

  const flaggedIrregular = (n: number) =>
    pct(
      people.filter(
        (dates) =>
          cycleRegularity(dates.slice(0, n).map((date, i): PcodEntry => ({ id: String(i), date, flow: 'medium', symptoms: [] }))) ===
          'irregular',
      ).length,
      people.length,
    )

  const outside = (l: number) => l < 21 || l > 35
  const rules: Record<string, (lengths: number[]) => boolean> = {
    'any cycle ever outside 21-35': (l) => l.some(outside),
    'any of last 6 outside 21-35': (l) => l.slice(-6).some(outside),
    '2+ of last 6 outside (1+ if <4 logged)': (l) => l.slice(-6).filter(outside).length >= (l.length < 4 ? 1 : 2),
    'median of last 6 outside 21-35': (l) => outside(median(l.slice(-6))),
  }
  const ruleStats = Object.fromEntries(
    Object.entries(rules).map(([name, rule]) => [
      name,
      {
        after3Cycles: pct(people.filter((d) => rule(lengthsOf(d.slice(0, 4)))).length, people.length),
        after11Cycles: pct(people.filter((d) => rule(lengthsOf(d.slice(0, 12)))).length, people.length),
      },
    ]),
  )

  ;(results.cohorts as Record<string, unknown>)[cohort] = {
    predictions: errors[Object.keys(errors)[0]].length,
    predictors: predictorStats,
    candidateWindow: { coveragePct: pct(covered, windows), meanWidthDays: round1(widthSum / windows) },
    flaggedIrregularPct: { after3Cycles: flaggedIrregular(4), after11Cycles: flaggedIrregular(12) },
    regularityRules: ruleStats,
  }
}

console.log(`Timezone: ${results.timezone} (offset ${results.tzOffsetMinutes} min)`)
for (const cohort of cohorts) {
  const c = (results.cohorts as Record<string, any>)[cohort]
  console.log(`\n== ${cohort} (${PEOPLE_PER_COHORT} people, ${c.predictions} predictions)`)
  console.log('predictor'.padEnd(38), 'MAE', ' medAE', ' bias', ' ±3d%', ' ±7d%')
  for (const [name, s] of Object.entries<any>(c.predictors)) {
    console.log(
      name.padEnd(38),
      String(s.maeDays).padStart(4),
      String(s.medianAbsErrorDays).padStart(5),
      String(s.biasDays).padStart(5),
      String(s.within3DaysPct).padStart(5),
      String(s.within7DaysPct).padStart(5),
    )
  }
  console.log(`window (shown for irregular cycles): covers actual date ${c.candidateWindow.coveragePct}% of the time, mean width ${c.candidateWindow.meanWidthDays} days`)
  console.log(`flagged irregular by Cyclewise: ${c.flaggedIrregularPct.after3Cycles}% after 3 cycles, ${c.flaggedIrregularPct.after11Cycles}% after 11 cycles`)
  for (const [name, s] of Object.entries<any>(c.regularityRules)) {
    console.log(`  rule "${name}": ${s.after3Cycles}% after 3, ${s.after11Cycles}% after 11`)
  }
}

const outDir = new URL('./results/', import.meta.url)
mkdirSync(outDir, { recursive: true })
writeFileSync(new URL(`cycle-${process.env.EVAL_TAG || 'current'}.json`, outDir), JSON.stringify(results, null, 2))
