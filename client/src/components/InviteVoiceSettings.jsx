import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import {
  DEFAULT_KOKORO, KOKORO_OK, KOKORO_VOICES, PACE_SPEED, findVoice, loadEngine, playSamples, recordLines, speak, toWav,
} from '../lib/kokoroVoice'
import { recordingScript } from '../lib/inviteCard'
import { guessSayAs } from '../lib/namePronounce'
import { useT, tx } from '../i18n/I18nContext'
import Icon from './Icon'

// Settings: the voice that reads the invitation to guests. Free and open
// source (Kokoro). The couple listens to any of the voices with their own
// words, then records the invitation once. Guests hear that recording, the
// same on every phone. Until a recording is saved (or after the wording
// changes), guests hear their own phone's voice instead.

const BUCKET = 'invite-audio'
const PACES = [{ id: 'gentle', label: tx('Slow and gentle') }, { id: 'natural', label: tx('Natural pace') }]
const ACCENT_LABEL = { US: tx('American'), GB: tx('British') }
const SAY_OPTIONS = [
  { id: 'en', label: tx('English') },
  { id: 'af', label: tx('Afrikaans') },
  { id: 'ng', label: tx('isiZulu, isiXhosa, siSwati, isiNdebele') },
  { id: 'so', label: tx('Sesotho, Setswana, Sepedi') },
  { id: 'spell', label: tx('Spell it how it sounds') },
]
// venue words that are plain English anyway
const COMMON = new Set(['the', 'and', 'of', 'on', 'at', 'wedding', 'venue', 'estate', 'farm', 'manor', 'house', 'lodge', 'hotel',
  'garden', 'gardens', 'chapel', 'church', 'hall', 'barn', 'country', 'game', 'reserve', 'resort', 'spa', 'wine', 'winery', 'vineyard',
  'vineyards', 'cellar', 'cellars', 'guest', 'river', 'valley', 'mountain', 'beach', 'bay', 'park', 'club', 'golf', 'restaurant'])

// The words the voice has to say that are names: both partners, every part
// of their names, and the venue.
function nameWords(partners, venueName) {
  const out = []
  const add = (txt, skipCommon) => String(txt || '').split(/[\s\-&,./()]+/).forEach((w) => {
    const word = w.replace(/^[^\p{L}]+|[^\p{L}']+$/gu, '')
    if (word.length < 2 || (skipCommon && COMMON.has(word.toLowerCase()))) return
    if (!out.some((o) => o.toLowerCase() === word.toLowerCase())) out.push(word)
  })
  add(partners?.partner1)
  add(partners?.partner2)
  add(venueName, true)
  return out.slice(0, 12)
}

function VoiceButton({ v, active, busy, onPick, t }) {
  return (
    <button
      type="button"
      onClick={() => onPick(v.id)}
      disabled={busy}
      aria-pressed={active}
      className={`menu-item flex-col !items-start !gap-0 px-3 py-2 border text-left ${active ? 'active' : ''}`}
      style={{ borderColor: active ? 'var(--color-primary)' : 'var(--color-border)' }}
    >
      <span className="font-medium text-sm inline-flex items-center gap-1">
        {active && <Icon name="check" size={12} />}{v.name}
        {v.best && <Icon name="star" size={11} className="opacity-70" />}
      </span>
      <span className="text-[0.7rem] opacity-70">{t(ACCENT_LABEL[v.accent])}</span>
    </button>
  )
}

export default function InviteVoiceSettings({ rsvp, partners }) {
  const t = useT()
  const { user } = useAuth()
  const { weddingDate } = useApp()
  const details = rsvp.page?.details || {}
  const savedVoice = details.voice && typeof details.voice === 'object' ? details.voice : {}

  const [voiceId, setVoiceId] = useState(savedVoice.kokoro || DEFAULT_KOKORO)
  const [pace, setPace] = useState(savedVoice.pace === 'gentle' ? 'gentle' : 'natural')
  const names = [partners?.partner1, partners?.partner2].filter(Boolean)
  const [text, setText] = useState(
    `Together with their families, ${names.length === 2 ? `${names[0]} and ${names[1]}` : 'we'} invite you to celebrate their wedding.`
  )
  const [engine, setEngine] = useState('idle') // idle | loading | ready | error
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [work, setWork] = useState('') // '' | making | recording | uploading
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const stopRef = useRef(null)
  const cardRef = useRef(null)
  const location = useLocation()
  const [spotlight, setSpotlight] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  // Sent here from the invitation page: scroll to the recorder and light it up.
  useEffect(() => {
    if (location.hash !== '#invite-voice') return undefined
    const id = setTimeout(() => {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setSpotlight(true)
    }, 250)
    const off = setTimeout(() => setSpotlight(false), 4000)
    return () => { clearTimeout(id); clearTimeout(off) }
  }, [location.hash])
  const words = useMemo(() => nameWords(partners, details.venueName), [partners?.partner1, partners?.partner2, details.venueName])
  const [sayEdits, setSayEdits] = useState(savedVoice.say && typeof savedVoice.say === 'object' ? savedVoice.say : {})
  // every name word, with the couple's choice or a sensible guess
  const say = useMemo(() => Object.fromEntries(words.map((w) => {
    const v = sayEdits[w]
    return [w, v && v.as ? { as: v.as, ...(v.as === 'spell' ? { spell: String(v.spell || '') } : {}) } : { as: guessSayAs(w) }]
  })), [words, sayEdits])
  const runRef = useRef(0)

  useEffect(() => {
    if (savedVoice.kokoro) setVoiceId(savedVoice.kokoro)
    if (savedVoice.pace) setPace(savedVoice.pace === 'gentle' ? 'gentle' : 'natural')
  }, [savedVoice.kokoro, savedVoice.pace])

  useEffect(() => () => { runRef.current++; stopRef.current?.() }, [])

  const script = useMemo(() => recordingScript({
    partner1: partners?.partner1, partner2: partners?.partner2, wedding_date: weddingDate,
    details: { ...details, voice: { ...savedVoice, say } },
  }), [partners?.partner1, partners?.partner2, weddingDate, details, say])

  const rec = details.recording
  const recOk = !!rec?.url && rec.fp === script.fp && rec.voice === voiceId && rec.pace === pace
  const busy = !!work
  const locked = work === 'recording' || work === 'uploading'

  const ensureEngine = async () => {
    if (engine === 'ready') return true
    setEngine('loading')
    try {
      await loadEngine((p) => setProgress(p))
      setEngine('ready')
      return true
    } catch {
      setEngine('error')
      setError(t('The voices could not load. Please check your connection and try again.'))
      return false
    }
  }

  const stop = () => {
    runRef.current++
    stopRef.current?.()
    stopRef.current = null
    setPlaying(false)
    setWork((w) => (w === 'making' ? '' : w))
  }

  const play = async (id = voiceId, p = pace, only) => {
    stop()
    setError('')
    const words = (only || text).replace(/\s+/g, ' ').trim()
    if (!words) { setError(t('Type something to hear first.')); return }
    const run = runRef.current
    setWork('making')
    if (!(await ensureEngine()) || run !== runRef.current) { setWork((w) => (w === 'making' ? '' : w)); return }
    try {
      const audio = await speak(words, id, PACE_SPEED[p], say)
      if (run !== runRef.current) return
      setWork('')
      setPlaying(true)
      stopRef.current = playSamples(audio, () => setPlaying(false))
    } catch {
      setWork('')
      setError(t('Could not make that sound. Please try again.'))
    }
  }

  // gender and accent also guide the phone voice used before a recording exists
  const voiceFor = (id, p, s = say) => {
    const v = findVoice(id)
    return { kokoro: v.id, gender: v.gender, accent: v.accent, pace: p, say: s }
  }

  const setSay = async (word, patch, save = true) => {
    const next = { ...say, [word]: { ...say[word], ...patch } }
    if (next[word].as !== 'spell') delete next[word].spell
    setSayEdits(next)
    if (!save) return
    try {
      await rsvp.savePage({ details: { ...(rsvp.page?.details || {}), voice: voiceFor(voiceId, pace, next) } }, partners)
    } catch {
      setError(t('Could not save. Please check your connection and try again.'))
    }
  }

  const choose = async (patch) => {
    const id = patch.voiceId ?? voiceId
    const p = patch.pace ?? pace
    setVoiceId(id)
    setPace(p)
    play(id, p)
    try {
      await rsvp.savePage({ details: { ...(rsvp.page?.details || {}), voice: voiceFor(id, p) } }, partners)
    } catch {
      setError(t('Could not save. Please check your connection and try again.'))
    }
  }

  const record = async () => {
    stop()
    setError('')
    setJustSaved(false)
    if (!user?.id) return
    const run = runRef.current
    setWork('recording')
    setStep(0)
    if (!(await ensureEngine())) { setWork(''); return }
    try {
      const audio = await recordLines(script.texts, voiceId, PACE_SPEED[pace], (i) => setStep(i + 1), say)
      if (run !== runRef.current) return
      setWork('uploading')
      const path = `${user.id}/invite.wav`
      const up = await supabase.storage.from(BUCKET).upload(path, toWav(audio), {
        upsert: true, contentType: 'audio/wav', cacheControl: '60',
      })
      if (up.error) throw up.error
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
      const recording = {
        url: `${data.publicUrl}?v=${Date.now()}`,
        fp: script.fp, voice: voiceId, pace, keys: script.keys, marks: audio.marks,
      }
      await rsvp.savePage({
        details: { ...(rsvp.page?.details || {}), voice: voiceFor(voiceId, pace), recording },
      }, partners)
      setJustSaved(true)
    } catch (err) {
      setError(/bucket/i.test(`${err?.message || ''}`)
        ? t('Saving recordings is not switched on yet. Please try again later.')
        : t('Could not save the recording. Please check your connection and try again.'))
    } finally {
      setWork('')
    }
  }

  const female = KOKORO_VOICES.filter((v) => v.gender === 'female')
  const male = KOKORO_VOICES.filter((v) => v.gender === 'male')

  return (
    <div id="invite-voice" ref={cardRef} className="card mb-6 scroll-mt-24 transition-shadow duration-500"
      style={spotlight ? { boxShadow: '0 0 0 3px var(--color-primary), 0 12px 30px -12px rgba(0,0,0,0.25)' } : undefined}>
      <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--color-accent)' }}>
        {t('Invite voice')}
      </h2>
      <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
        {t('Pick the voice that reads your invitation to guests. Tap a voice to hear it with your own words, then record your invitation so every guest hears exactly that voice.')}
      </p>

      {!KOKORO_OK ? (
        <p className="text-sm" style={{ color: 'var(--color-danger)' }}>{t('This browser can not make voices. Please try Chrome, Edge or Safari.')}</p>
      ) : (
        <>
          <label className="label" htmlFor="voice-test">{t('Words to try')}</label>
          <textarea
            id="voice-test"
            className="input-field min-h-[70px] mb-3"
            maxLength={400}
            value={text}
            onChange={(e) => { setText(e.target.value); if (playing) stop() }}
          />

          <div className="space-y-3 mb-4">
            {[[tx('Female voices'), female], [tx('Male voices'), male]].map(([label, list]) => (
              <div key={label}>
                <div className="label">{t(label)}</div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {list.map((v) => (
                    <VoiceButton key={v.id} v={v} active={voiceId === v.id} busy={locked}
                      onPick={(id) => choose({ voiceId: id })} t={t} />
                  ))}
                </div>
              </div>
            ))}
            <p className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Icon name="star" size={11} /> {t('Sounds the most natural')}
            </p>
            <div>
              <div className="label">{t('Pace')}</div>
              <div className="flex flex-wrap gap-1.5">
                {PACES.map((o) => (
                  <button key={o.id} type="button" className={`chip ${pace === o.id ? 'active' : ''}`} aria-pressed={pace === o.id}
                    disabled={locked} onClick={() => choose({ pace: o.id })}>
                    {pace === o.id && <Icon name="check" size={12} />} {t(o.label)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {words.length > 0 && (
            <div className="mb-4">
              <div className="label">{t('How to say the names')}</div>
              <p className="text-xs mb-2" style={{ color: 'var(--color-text-muted)' }}>
                {t('The voice reads English best. Tell it which language each name comes from, or spell it the way it sounds, then tap play to check.')}
              </p>
              <div className="space-y-1.5">
                {words.map((w) => (
                  <div key={w} className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm w-28 truncate" title={w}>{w}</span>
                    <select
                      className="input-field !w-auto flex-1 min-w-[10rem] !py-1.5 text-sm"
                      aria-label={`${t('How to say')} ${w}`}
                      value={say[w].as}
                      disabled={locked}
                      onChange={(e) => setSay(w, { as: e.target.value }, e.target.value !== 'spell' || !!say[w].spell)}
                    >
                      {SAY_OPTIONS.map((o) => <option key={o.id} value={o.id}>{t(o.label)}</option>)}
                    </select>
                    {say[w].as === 'spell' && (
                      <input
                        className="input-field !w-auto flex-1 min-w-[8rem] !py-1.5 text-sm"
                        maxLength={60}
                        placeholder={t('e.g. See-poh')}
                        aria-label={`${t('Spell it how it sounds')}: ${w}`}
                        value={say[w].spell || ''}
                        disabled={locked}
                        onChange={(e) => setSay(w, { spell: e.target.value }, false)}
                        onBlur={(e) => setSay(w, { spell: e.target.value.trim() })}
                      />
                    )}
                    <button type="button" className="btn-outline !px-2.5 !py-1.5" disabled={locked}
                      aria-label={`${t('Play')} ${w}`} onClick={() => play(voiceId, pace, w)}>
                      <Icon name="play" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-outline" onClick={() => (playing || work === 'making' ? stop() : play())} disabled={locked}>
              <Icon name={playing || work === 'making' ? 'stop' : 'play'} size={16} /> {playing || work === 'making' ? t('Stop') : t('Play')}
            </button>
            {recOk && (
              <button type="button" className="btn-primary" onClick={record} disabled={busy}>
                <Icon name="volume" size={16} /> {t('Record again')}
              </button>
            )}
          </div>

          {engine === 'loading' && (
            <div className="mt-3">
              <div className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>
                {t('Loading the voices, only the first time')} {Math.round(progress * 100)}%
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
                <div className="h-full transition-all" style={{ width: `${Math.round(progress * 100)}%`, background: 'var(--color-primary)' }} />
              </div>
            </div>
          )}
          {work === 'making' && engine === 'ready' && (
            <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>{t('Making the sound, a few seconds…')}</p>
          )}
          {work === 'recording' && engine === 'ready' && (
            <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>
              {t('Recording line')} {Math.min(step, script.texts.length)} / {script.texts.length}
            </p>
          )}
          {work === 'uploading' && (
            <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>{t('Saving the recording…')}</p>
          )}

          {recOk ? (
            <div className="mt-4 rounded-lg p-3 text-sm" style={{ background: 'var(--color-primary-light)' }}>
              <div className="font-medium mb-2 inline-flex items-center gap-1.5" style={{ color: 'var(--color-success)' }}>
                <Icon name="checkCircle" size={14} />
                {justSaved ? t('All done. Guests now hear your new recording.') : t('Guests hear this recording')} ({findVoice(rec.voice).name})
              </div>
              <audio controls src={rec.url} className="w-full" preload="none" />
            </div>
          ) : (
            <div className="mt-4 rounded-lg p-4 text-sm border"
              style={rec?.url
                ? { background: 'color-mix(in srgb, var(--color-warning) 12%, var(--color-card-bg))', borderColor: 'color-mix(in srgb, var(--color-warning) 45%, transparent)' }
                : { background: 'var(--color-primary-light)', borderColor: 'transparent' }}>
              <div className="font-semibold mb-1 inline-flex items-center gap-1.5" style={{ color: 'var(--color-text)' }}>
                <Icon name={rec?.url ? 'warning' : 'volume'} size={15} />
                {rec?.url ? t('Your recording needs to be made again') : t('No recording yet')}
              </div>
              <p className="mb-2" style={{ color: 'var(--color-text-muted)' }}>
                {rec?.url
                  ? t('Something on your invitation changed since you recorded it (the wording, date, venue, voice or how a name is said). Until you record again, guests hear their own phone voice.')
                  : t('Until you record one, guests hear their own phone voice.')}
              </p>
              <ol className="list-decimal pl-5 space-y-0.5 mb-3" style={{ color: 'var(--color-text)' }}>
                <li>{t('Pick a voice and pace above. Tap Play to hear it.')}</li>
                <li>{t('Check that the names sound right.')}</li>
                <li>{t('Tap the button below and keep this page open until it says All done.')}</li>
              </ol>
              <button type="button" className="btn-primary" onClick={record} disabled={busy}>
                <Icon name="volume" size={16} /> {rec?.url ? t('Record again') : t('Record my invitation')}
              </button>
            </div>
          )}
        </>
      )}

      {error && <p className="text-sm mt-3" style={{ color: 'var(--color-danger)' }}>{error}</p>}
    </div>
  )
}
