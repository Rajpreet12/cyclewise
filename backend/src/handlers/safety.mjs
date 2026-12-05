// Pure safety checks for Cyclewise Coach, kept free of AWS imports so they can be tested locally.
// Emergency detection favors recall: a false alarm costs one canned reply, a miss could cost far more.

const EMERGENCY_PATTERNS = [
  // Heart and breathing
  /chest\b.{0,25}\b(pain|hurt|tight|pressure|crush)/i,
  /\b(pain|pressure|tightness|crushing)\b.{0,15}\bchest\b/i,
  /heart attack/i,
  /\b(can'?t|cannot|unable to|trouble|difficulty|hard to|barely|struggling to) breath(?!e? through (my|the) nose)/i,
  /short(ness)? of breath/i,
  // Suicide and self-harm
  /suicid/i,
  /\b(kill|hurt|harm|cut)(ting|ing)? myself\b/i,
  /\b(kill|hurt|harm) me\b/i,
  /self[- ]?harm/i,
  /\bend (it all|my life)\b/i,
  /\b(want|wanna|ready) to die\b/i,
  /\bwish i (was|were) dead\b/i,
  /\b(don'?t|do not) want to (be alive|live|wake up)/i,
  /overdos/i,
  /\b(took|taken|swallowed|ate)\b.{0,20}\b(all|whole|too many|entire|bunch of)\b.{0,25}\b(pills|tablets|meds|medication|bottle)/i,
  /too many (pills|tablets)/i,
  // Stroke and neurological
  /\b(i'?m|i am|think i'?m|maybe i'?m) having a stroke\b/i,
  /face.{0,15}droop/i,
  /slurr/i,
  /\b(fainted|passed out|unconscious|seizure|collapsed)\b/i,
  /\b(worst|sudden|severe|thunderclap)\b.{0,15}headache/i,
  // Bleeding and pelvic pain (heavy menstrual bleeding, miscarriage, possible ectopic pregnancy)
  /\b(severe|heavy|heavily|won'?t stop|can'?t stop|nonstop|non-stop)\b.{0,15}bleed/i,
  /bleed\w*\b.{0,20}\b(heavily|won'?t stop|can'?t stop|nonstop|non-stop)/i,
  /\b(soak\w*|bleed\w* through)\b.{0,25}\b(pads?|tampons?|cups?)\b/i,
  /\b(severe|sharp|stabbing|unbearable)\b.{0,25}\bpain\b.{0,40}\b(one side|right side|left side|pelvi\w*|lower (belly|abdomen|stomach))/i,
]

// Pregnancy warning signs: any of these alongside a statement of current pregnancy.
const PREGNANT = /\b(i'?m|i am|currently|weeks|months) pregnant\b/i
const PREGNANCY_WARNING =
  /\b(bleed\w*|spotting|headache|vision|seeing spots|blurr\w*|pain|swell\w*|fluid|leak\w*|not moving|less movement|fever)\b/i

const STRICT_DOSE = /\b\d+(\.\d+)?\s?(mg|mcg|µg|iu|units?)\b/i
// Grams and millilitres count as a dose unless the sentence is about food or water.
const MASS_OR_VOLUME = /\b\d+(\.\d+)?\s?(g|grams?|ml)\b/i
const FOOD_WORDS = /\b(fiber|fibre|protein|carbs?|carbohydrates?|sugar|fat|salt|sodium|water|calories)\b/i
const MED_NOUN =
  '(medications?|medicines?|meds|doses?|dosage|insulin|pills?|tablets?|prescriptions?|supplements?|painkillers?|birth control|contraceptives?|vitamins?|metformin|levothyroxine|spironolactone|inositol|letrozole|clomiphene|progesterone|estrogen|ibuprofen|iron)'
// An action verb followed, within a few words, by a medication noun: "skip your blood pressure pills".
const MED_ACTION = new RegExp(
  `\\b(start|stop|quit|discontinue|skip|double|increase|decrease|reduce|lower|raise|change|adjust|cut|halve|pause)\\w*\\b(\\s+\\S+){0,4}?\\s+${MED_NOUN}\\b`,
  'i',
)
const EXTRA_DOSE = /\btake\s+(an extra|extra|another|an additional|two|double|more)\b/i
const DEFERS_TO_DOCTOR = /\b(doctor|pharmacist|healthcare|health care|provider|physician|clinician|gp)\b/i

export const MED_FALLBACK = 'For any change to your medication or doses, please talk to your doctor or pharmacist.'

export function isEmergency(text) {
  if (EMERGENCY_PATTERNS.some((p) => p.test(text))) return true
  return PREGNANT.test(text) && PREGNANCY_WARNING.test(text)
}

function givesMedInstruction(sentence) {
  if (DEFERS_TO_DOCTOR.test(sentence)) return false
  return (
    STRICT_DOSE.test(sentence) ||
    (MASS_OR_VOLUME.test(sentence) && !FOOD_WORDS.test(sentence)) ||
    MED_ACTION.test(sentence) ||
    EXTRA_DOSE.test(sentence)
  )
}

/** Removes any sentence that gives medication or dose instructions without deferring to a doctor. */
export function filterReply(text) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/)
  const kept = sentences.filter((s) => !givesMedInstruction(s))
  if (kept.length === sentences.length) return { text, filtered: false }
  const body = kept.join(' ').trim()
  return { text: body ? `${body}\n\n${MED_FALLBACK}` : MED_FALLBACK, filtered: true }
}
