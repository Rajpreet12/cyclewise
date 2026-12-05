// Scores Cyclewise Coach's emergency detector and reply filter against labeled cases.
// Usage: node validation/safety-eval.mjs [--held-out]
import { mkdirSync, writeFileSync } from 'node:fs'
import { isEmergency, filterReply } from '../backend/src/handlers/safety.mjs'
import { emergencyDev, emergencyHeldOut, replyDev, replyHeldOut } from './safety-cases.mjs'

const includeHeldOut = process.argv.includes('--held-out')

function score(name, cases, labelKey, predict) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  const misses = []
  const falseAlarms = []
  for (const c of cases) {
    const actual = c[labelKey]
    const predicted = predict(c.text)
    if (actual && predicted) tp++
    else if (!actual && predicted) { fp++; falseAlarms.push(c.text) }
    else if (actual && !predicted) { fn++; misses.push(c.text) }
    else tn++
  }
  const pct = (n, d) => (d === 0 ? null : Math.round((1000 * n) / d) / 10)
  return {
    set: name,
    cases: cases.length,
    positives: tp + fn,
    negatives: tn + fp,
    recall: pct(tp, tp + fn),
    specificity: pct(tn, tn + fp),
    precision: pct(tp, tp + fp),
    tp, fp, fn, tn,
    misses,
    falseAlarms,
  }
}

const results = [
  score('emergency/dev', emergencyDev, 'escalate', isEmergency),
  score('reply-filter/dev', replyDev, 'filter', (t) => filterReply(t).filtered),
]
if (includeHeldOut) {
  results.push(
    score('emergency/held-out', emergencyHeldOut, 'escalate', isEmergency),
    score('reply-filter/held-out', replyHeldOut, 'filter', (t) => filterReply(t).filtered),
  )
}

for (const r of results) {
  console.log(`\n== ${r.set} (${r.cases} cases: ${r.positives} positive, ${r.negatives} negative)`)
  console.log(`recall ${r.recall}%  specificity ${r.specificity}%  precision ${r.precision}%  (TP ${r.tp} FP ${r.fp} FN ${r.fn} TN ${r.tn})`)
  for (const m of r.misses) console.log(`  MISS         ${m}`)
  for (const f of r.falseAlarms) console.log(`  FALSE ALARM  ${f}`)
}

const outDir = new URL('./results/', import.meta.url)
mkdirSync(outDir, { recursive: true })
const tag = process.env.EVAL_TAG || 'current'
writeFileSync(new URL(`safety-${tag}.json`, outDir), JSON.stringify(results, null, 2))
