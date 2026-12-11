// Free read-aloud for the invitation, using the voices already on the guest's
// phone or computer. The couple picks a style (female or male, accent, pace);
// each device then uses its most natural English voice that fits. Newer
// phones and browsers carry very good voices (Edge "Natural" voices, iPhone
// Siri and Enhanced voices, Chrome's Google voices), so it costs nothing.

export const VOICE_DEFAULT = { gender: 'female', accent: 'ZA', pace: 'natural' }

export const SPEECH_OK = typeof window !== 'undefined' && 'speechSynthesis' in window

export function voiceStyle(details) {
  const v = details?.voice
  return v && typeof v === 'object' ? { ...VOICE_DEFAULT, ...v } : VOICE_DEFAULT
}

const LANG_ORDER = {
  ZA: ['en-ZA', 'en-GB', 'en-AU', 'en-IE', 'en-US'],
  GB: ['en-GB', 'en-IE', 'en-AU', 'en-ZA', 'en-US'],
  US: ['en-US', 'en-CA', 'en-GB', 'en-AU', 'en-ZA'],
  AU: ['en-AU', 'en-NZ', 'en-GB', 'en-ZA', 'en-US'],
}

const FEMALE = /female|woman|samantha|karen|moira|tessa|serena|kate|fiona|victoria|allison|ava|susan|zira|hazel|sonia|libby|jenny|aria|leah|luna|emma|natasha|clara|martha|catherine|nicky|joanna|salli|kimberly|ivy|kendra|olivia|amy|maisie|abbie|bella|hollie|michelle|sara|elsa|isla|heera|veena|zoe|ruby|siri female|google uk english female|google us english/i
const MALE = /\bmale\b|daniel|alex\b|fred\b|oliver|arthur|thomas|george|ryan|guy\b|luke|david|mark\b|rishi|aaron|william|christopher|eric|brian|andrew|davis|tony|matthew|joey|justin|russell|gordon|liam|connor|mitchell|prabhat|james|ethan|noah|lee\b|siri male/i
// Robotic or joke voices that ship with some computers.
const NOVELTY = /eloquence|whisper|bad news|good news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar|wobble|grandma|grandpa|rocko|shelley|\bflo\b|\breed\b|sandy|eddy|bahh|hysterical|junior|kathy|ralph|deranged|pipe organ/i
const NATURAL = /natural|neural|online|premium|enhanced|siri|wavenet|studio|journey/i

const norm = (lang) => String(lang || '').replace('_', '-')

function score(v, style) {
  const lang = norm(v.lang)
  if (!/^en(-|$)/i.test(lang)) return -Infinity
  const order = LANG_ORDER[style.accent] || LANG_ORDER.ZA
  const idx = order.findIndex((l) => l.toLowerCase() === lang.toLowerCase())
  let s = idx === -1 ? 5 : 40 - idx * 7
  if (NATURAL.test(v.name)) s += 35
  if (/google/i.test(v.name)) s += 18
  if (v.localService === false) s += 4
  if (NOVELTY.test(v.name)) s -= 80
  const isF = FEMALE.test(v.name)
  const isM = MALE.test(v.name) && !/female/i.test(v.name)
  if (style.gender === 'male') s += isM ? 30 : isF ? -45 : 0
  else s += isF ? 30 : isM ? -45 : 0
  return s
}

export function pickVoice(voices, style = VOICE_DEFAULT) {
  let best = null
  let bestScore = -Infinity
  for (const v of voices || []) {
    const s = score(v, style)
    if (s > bestScore) { best = v; bestScore = s }
  }
  return best
}

// Voices load late on some browsers. Resolves with whatever is there after a
// short wait, never rejects.
export function loadVoices(timeout = 1500) {
  if (!SPEECH_OK) return Promise.resolve([])
  const synth = window.speechSynthesis
  const now = synth.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise((resolve) => {
    const done = () => { synth.removeEventListener?.('voiceschanged', done); resolve(synth.getVoices()) }
    synth.addEventListener?.('voiceschanged', done)
    setTimeout(done, timeout)
  })
}

export const paceRate = (style) => (style.pace === 'gentle' ? 0.84 : 0.94)

// Speaks the lines one after another. onLine(i) fires as each line starts,
// onEnd when finished or stopped. Returns a stop function.
export function speakLines(lines, style, voices, { onLine, onEnd } = {}) {
  if (!SPEECH_OK || !lines.length) { onEnd?.(); return () => {} }
  const synth = window.speechSynthesis
  synth.cancel()
  const voice = pickVoice(voices || synth.getVoices(), style)
  let stopped = false
  // Chrome stops long speech after about 15 seconds unless nudged.
  const keepAlive = setInterval(() => { if (synth.speaking && !synth.paused) { synth.pause(); synth.resume() } }, 10000)
  const finish = () => { if (stopped) return; stopped = true; clearInterval(keepAlive); onEnd?.() }
  lines.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text)
    if (voice) u.voice = voice
    u.lang = voice?.lang || 'en-ZA'
    u.rate = paceRate(style)
    u.pitch = 1
    u.onstart = () => { if (!stopped) onLine?.(i) }
    if (i === lines.length - 1) u.onend = finish
    u.onerror = (e) => { if (e?.error !== 'interrupted' && e?.error !== 'canceled') finish() }
    synth.speak(u)
  })
  return () => { finish(); synth.cancel() }
}
