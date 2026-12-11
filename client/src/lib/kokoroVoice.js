// Studio-quality voices for the invitation, free and open source (Kokoro,
// Apache 2.0). The engine runs inside the couple's own browser: the first
// time it downloads its voice model (about 90 MB, then cached by the browser).
// The couple records the invitation once; guests only stream the finished
// recording, so they never download the model.

import { namePhonemes, sayList } from './namePronounce'

export const KOKORO_VOICES = [
  // id, name, accent, gender, best (sounds the most natural)
  ['af_heart', 'Heart', 'US', 'female', true],
  ['af_bella', 'Bella', 'US', 'female', true],
  ['af_nicole', 'Nicole', 'US', 'female', true],
  ['bf_emma', 'Emma', 'GB', 'female', true],
  ['bf_isabella', 'Isabella', 'GB', 'female', false],
  ['af_aoede', 'Aoede', 'US', 'female', false],
  ['af_kore', 'Kore', 'US', 'female', false],
  ['af_sarah', 'Sarah', 'US', 'female', false],
  ['af_nova', 'Nova', 'US', 'female', false],
  ['af_alloy', 'Alloy', 'US', 'female', false],
  ['af_sky', 'Sky', 'US', 'female', false],
  ['af_jessica', 'Jessica', 'US', 'female', false],
  ['af_river', 'River', 'US', 'female', false],
  ['bf_alice', 'Alice', 'GB', 'female', false],
  ['bf_lily', 'Lily', 'GB', 'female', false],
  ['bm_george', 'George', 'GB', 'male', true],
  ['bm_fable', 'Fable', 'GB', 'male', true],
  ['am_michael', 'Michael', 'US', 'male', true],
  ['am_fenrir', 'Fenrir', 'US', 'male', true],
  ['am_puck', 'Puck', 'US', 'male', false],
  ['bm_lewis', 'Lewis', 'GB', 'male', false],
  ['bm_daniel', 'Daniel', 'GB', 'male', false],
  ['am_echo', 'Echo', 'US', 'male', false],
  ['am_eric', 'Eric', 'US', 'male', false],
  ['am_liam', 'Liam', 'US', 'male', false],
  ['am_onyx', 'Onyx', 'US', 'male', false],
  ['am_adam', 'Adam', 'US', 'male', false],
].map(([id, name, accent, gender, best]) => ({ id, name, accent, gender, best }))

export const DEFAULT_KOKORO = 'af_heart'

export const findVoice = (id) => KOKORO_VOICES.find((v) => v.id === id) || KOKORO_VOICES[0]

// Pace chips map to the model's speed.
export const PACE_SPEED = { gentle: 0.88, natural: 1 }

// The engine needs WebAssembly; every current browser has it.
export const KOKORO_OK = typeof window !== 'undefined' && typeof WebAssembly === 'object'

let enginePromise = null

// Loads the engine once per visit. onProgress(0..1) while the model downloads.
export function loadEngine(onProgress) {
  if (!enginePromise) {
    const files = {}
    enginePromise = import('kokoro-js')
      .then(({ KokoroTTS }) => KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p) => {
          if (p?.status !== 'progress' || !p.file) return
          files[p.file] = { loaded: p.loaded || 0, total: p.total || 0 }
          const all = Object.values(files)
          const total = all.reduce((s, f) => s + f.total, 0)
          if (total) onProgress?.(all.reduce((s, f) => s + f.loaded, 0) / total)
        },
      }))
      .catch((err) => { enginePromise = null; throw err })
  }
  return enginePromise
}

// Times and years said the way people say them: "15:30" is "3 30 PM",
// "2027" is "20 27".
export function spokenText(text) {
  return String(text)
    .replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) => {
      const hh = Number(h) % 12 || 12
      const mm = Number(m)
      return `${hh}${mm === 0 ? '' : mm < 10 ? ` oh ${mm}` : ` ${mm}`} ${Number(h) < 12 ? 'AM' : 'PM'}`
    })
    .replace(/\b20(\d\d)\b/g, (_, yy) => (Number(yy) < 10 ? `two thousand and ${Number(yy)}` : `20 ${yy}`))
}

const PUNCT = /(\s*[;:,.!?¡¿\u2014…"«»“”(){}[\]]+\s*)+/g
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Text to phonemes: English rules for most words, and the couple's chosen
// way of saying each name. Mirrors the engine's own steps.
async function toPhonemes(text, voice, say) {
  const { phonemize } = await import('phonemizer')
  const lang = voice.startsWith('b') ? 'en' : 'en-us'
  const words = sayList(say)
  const nameRe = words.length
    ? new RegExp(`\\b(${words.map(([w]) => escapeRe(w)).sort((a, b) => b.length - a.length).join('|')})\\b`, 'gi')
    : null
  const english = async (chunk) => {
    const c = chunk.trim()
    if (!c) return ''
    return (await phonemize(c, lang)).join(' ')
      .replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l')
  }
  const lookup = (w) => words.find(([k]) => k.toLowerCase() === w.toLowerCase())?.[1]
  const plain = async (chunk) => {
    if (!nameRe) return english(chunk)
    const parts = chunk.split(nameRe)
    const out = []
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        const s = lookup(parts[i])
        const ph = s?.as === 'spell' ? await english(s.spell) : namePhonemes(parts[i], s?.as)
        out.push(ph || await english(parts[i]))
      } else {
        const ph = await english(parts[i])
        if (ph) out.push(ph)
      }
    }
    return out.join(' ')
  }
  const out = []
  let at = 0
  for (const m of text.matchAll(PUNCT)) {
    if (m.index > at) out.push(await plain(text.slice(at, m.index)))
    out.push(m[0])
    at = m.index + m[0].length
  }
  if (at < text.length) out.push(await plain(text.slice(at)))
  return out.join('').trim()
}

// One piece of speech: { samples: Float32Array, rate }. say: the couple's
// saved way of saying names ({ Thandi: { as: 'ng' } }).
export async function speak(text, voice, speed = 1, say) {
  const tts = await loadEngine()
  const phonemes = await toPhonemes(spokenText(text), voice, say)
  const { input_ids } = tts.tokenizer(phonemes, { truncation: true })
  const out = await tts.generate_from_ids(input_ids, { voice, speed })
  return { samples: tidy(out.audio, out.sampling_rate), rate: out.sampling_rate }
}

// The model leaves about 0.3s of silence before and 0.75s after every line,
// and stretches commas to over half a second. Trim the ends and shorten long
// pauses so the reading flows.
export function tidy(samples, rate) {
  const n = samples.length
  if (!n) return samples
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]))
  const th = Math.max(0.004, peak * 0.03)
  // loud or quiet per 10ms window, so a zero crossing is not read as silence
  const win = Math.round(rate * 0.01)
  const loud = []
  for (let i = 0; i < n; i += win) {
    let m = 0
    for (let j = i; j < Math.min(n, i + win); j++) m = Math.max(m, Math.abs(samples[j]))
    loud.push(m >= th)
  }
  const first = loud.indexOf(true)
  if (first < 0) return samples
  const last = loud.lastIndexOf(true)
  const keep = []
  const lead = Math.round(0.03 / 0.01)
  const tail = Math.round(0.08 / 0.01)
  const maxGap = Math.round(0.24 / 0.01)
  let w = Math.max(0, first - lead)
  let quiet = 0
  for (; w <= Math.min(loud.length - 1, last + tail); w++) {
    if (!loud[w] && w < last) {
      quiet++
      if (quiet > maxGap) continue // drop the middle of a long pause
    } else quiet = 0
    keep.push(w)
  }
  const out = new Float32Array(keep.length * win)
  let at = 0
  keep.forEach((k) => {
    const part = samples.subarray(k * win, Math.min(n, (k + 1) * win))
    out.set(part, at)
    at += part.length
  })
  // soft ends, no clicks
  const fade = Math.min(Math.round(rate * 0.01), at)
  for (let i = 0; i < fade; i++) { out[i] *= i / fade; out[at - 1 - i] *= i / fade }
  return out.subarray(0, at)
}

// Pause after a line: short after a comma, longer after a full stop.
const pauseAfter = (line) => (/[.!?]["”']?\s*$/.test(line) ? 0.38 : /[,;:]\s*$/.test(line) ? 0.16 : 0.1)

// Plays samples through the speakers. Returns a stop function.
export function playSamples({ samples, rate }, onEnd) {
  const Ctx = window.AudioContext || window.webkitAudioContext
  const ctx = new Ctx()
  const buf = ctx.createBuffer(1, samples.length, rate)
  buf.copyToChannel(samples, 0)
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.connect(ctx.destination)
  let done = false
  const finish = () => {
    if (done) return
    done = true
    ctx.close().catch(() => {})
    onEnd?.()
  }
  src.onended = finish
  src.start()
  return () => { try { src.stop() } catch { /* already stopped */ } finish() }
}

// Records a list of lines into one track with short pauses between them.
// Returns { samples, rate, marks } where marks[i] is the second line i starts.
export async function recordLines(lines, voice, speed, onLine, say) {
  const parts = []
  let rate = 24000
  for (let i = 0; i < lines.length; i++) {
    onLine?.(i)
    const p = await speak(lines[i], voice, speed, say)
    rate = p.rate
    parts.push(p.samples)
  }
  const gaps = lines.map((l, i) => (i < lines.length - 1 ? Math.round((rate * pauseAfter(l)) / (speed || 1)) : 0))
  const total = parts.reduce((s, p) => s + p.length, 0) + gaps.reduce((s, g) => s + g, 0)
  const samples = new Float32Array(total)
  const marks = []
  let at = 0
  parts.forEach((p, i) => {
    marks.push(Math.round((at / rate) * 100) / 100)
    samples.set(p, at)
    at += p.length + gaps[i]
  })
  return { samples, rate, marks }
}

// 16-bit mono WAV file.
export function toWav({ samples, rate }) {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buf)
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE')
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([buf], { type: 'audio/wav' })
}
