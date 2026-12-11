import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Icon from '../components/Icon'
import Celebration from '../components/Celebration'
import { WaxSeal, CardDecor, Scallop, Petals } from '../components/invite/InviteDecor'
import { designVars, findDesign, loadDesignFonts } from '../lib/inviteDesigns'
import { THEMES, DEFAULT_THEME } from '../themes/themes'
import { useCountdown } from '../hooks/useCountdown'
import {
  ALLERGENS, coupleNames, fetchRsvpPage, formatLongDate, mapsEmbed, mapsLink, sendRsvp, wazeLink,
} from '../lib/rsvp'
import { downloadIcs, googleCalendarLink, weddingSpan } from '../lib/calendar'
import { buildInviteLines, recordingScript } from '../lib/inviteCard'
import { SPEECH_OK, loadVoices, speakLines, voiceStyle } from '../lib/inviteVoice'

// Public wedding invitation a guest opens from their link: /rsvp/:slug?i=<token>.
// A sealed envelope waits on silk. One tap cracks the wax seal, the flap
// lifts, the letter slides out and the invitation is read out loud, then the
// invitation suite opens: the letter, date, details, map, countdown and RSVP.
// English only. No sign-in needed; the page can only read this one wedding
// and add replies (see SUPABASE_MIGRATION_rsvp.sql).

const LINE_CLS = {
  dear: 'font-corm italic text-xl',
  fam: 'font-corm text-xs uppercase tracking-[0.3em]',
  names: 'font-pinyon text-5xl sm:text-6xl leading-[1.15] py-1',
  invite: 'font-corm italic text-xl',
  date: 'font-corm text-lg sm:text-xl font-semibold uppercase tracking-[0.18em]',
  time: 'font-corm text-base',
  venue: 'font-corm text-base',
  dress: 'font-corm italic text-base',
  welcome: 'font-corm text-lg leading-relaxed whitespace-pre-line',
  rsvp: 'font-corm text-xs uppercase tracking-[0.25em]',
}

// Sparks thrown off when the seal cracks.
const SPARKS = Array.from({ length: 14 }, (_, i) => ({ a: `${(i / 14) * 360}deg`, d: `${50 + (i % 4) * 18}px` }))

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const blankPerson = () => ({ guest_id: null, name: '', attending: null, allergies: [], allergy_note: '' })

// The invitation fonts load only on this page, so the rest of the site
// stays light. Each design brings its own pair.
function useInviteFonts(design) {
  useEffect(() => { loadDesignFonts([design]) }, [design])
}

function dateParts(iso) {
  if (!iso) return null
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`)
  if (Number.isNaN(d.getTime())) return null
  return {
    weekday: d.toLocaleDateString('en-ZA', { weekday: 'long' }),
    day: d.getDate(),
    month: d.toLocaleDateString('en-ZA', { month: 'long' }),
    year: d.getFullYear(),
  }
}

function Countdown({ date, time }) {
  const target = date ? `${String(date).slice(0, 10)}T${/^\d{2}:\d{2}/.test(time || '') ? time.slice(0, 5) : '12:00'}:00` : null
  const left = useCountdown(target)
  if (!left) return null
  if (left.isPast) {
    return <p className="font-pinyon text-4xl text-center">The day is here</p>
  }
  const cells = [[left.days, 'Days'], [left.hours, 'Hours'], [left.minutes, 'Minutes'], [left.seconds, 'Seconds']]
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-4">
      {cells.map(([v, label]) => (
        <div key={label} className="text-center">
          <div className="font-corm text-3xl sm:text-4xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</div>
          <div className="text-[0.6rem] uppercase tracking-[0.25em] opacity-75">{label}</div>
        </div>
      ))}
    </div>
  )
}

// Add to calendar: Google, or an .ics file for Apple, Outlook and the rest.
function CalendarButtons({ event, className = '' }) {
  if (!event) return null
  return (
    <div className={`flex flex-wrap justify-center gap-2 ${className}`}>
      <a className="btn-outline !px-4 !py-2 text-sm" href={googleCalendarLink(event)} target="_blank" rel="noreferrer">
        <Icon name="calendar" size={15} /> Google Calendar
      </a>
      <button type="button" className="btn-outline !px-4 !py-2 text-sm" onClick={() => downloadIcs(event)}>
        <Icon name="calendar" size={15} /> Apple / Outlook
      </button>
    </div>
  )
}

export default function RsvpPage() {
  const { slug } = useParams()
  const [search] = useSearchParams()
  const token = search.get('i') || ''
  const wantsPreview = search.get('preview') === '1'

  const [load, setLoad] = useState('loading') // loading | ready | missing | error
  const [data, setData] = useState(null)
  const [preview, setPreview] = useState(false)

  const [stage, setStage] = useState(import.meta.env.DEV && search.get('open') === '1' ? 'open' : 'closed') // closed | opening | leaving | open
  const [reading, setReading] = useState(-1)
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState([])
  const stopSpeech = useRef(null)
  const timers = useRef([])

  const [people, setPeople] = useState([blankPerson()])
  const [extra, setExtra] = useState({ song: '', message: '', contact: '' })
  const [sending, setSending] = useState(false)
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState(false)
  const [celebrate, setCelebrate] = useState(false)

  // ── Load the page ────────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        // Local preview only: /rsvp/sample shows made-up data without a database.
        let page = import.meta.env.DEV && slug === 'sample'
          ? {
              partner1: 'Thandi', partner2: 'Pieter', wedding_date: '2027-03-13', personal: true,
              guests: [{ id: 'g1', name: 'Anna Botha', attending: null }, { id: 'g2', name: 'Ben Botha', attending: null }],
              details: {
                welcome: 'We can not wait to celebrate with the people we love most. Come hungry and bring your dancing shoes.',
                ceremonyTime: '15:00', receptionTime: '18:00', venueName: 'Babylonstoren',
                venueAddress: 'Klapmuts - Simondium Rd, Franschhoek', dressCode: 'Garden formal', rsvpBy: '2027-01-31',
                theme: search.get('theme') || undefined,
                design: search.get('design') || undefined,
                wording: search.get('wording') || undefined,
              },
            }
          : await fetchRsvpPage(slug, token)
        let isPreview = false
        // The couple can preview a page that is still switched off.
        if (!page && wantsPreview) {
          const { data: own } = await supabase.from('wedding_pages').select('owner_id, details').eq('slug', slug).maybeSingle()
          if (own) {
            const { data: prof } = await supabase.from('profiles').select('partner1, partner2, wedding_date').eq('id', own.owner_id).maybeSingle()
            page = { ...(prof || {}), details: own.details, personal: false, guests: [] }
            isPreview = true
          }
        }
        if (!alive) return
        if (!page) { setLoad('missing'); return }
        setData(page)
        setPreview(isPreview)
        if (page.personal && page.guests?.length) {
          setPeople(page.guests.map((g) => ({
            guest_id: g.id, name: g.name, attending: g.attending ?? null, allergies: [], allergy_note: '',
          })))
        }
        setLoad('ready')
      } catch {
        if (alive) setLoad('error')
      }
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, token, wantsPreview])

  useEffect(() => {
    let alive = true
    loadVoices().then((v) => { if (alive) setVoices(v) })
    return () => {
      alive = false
      timers.current.forEach(clearTimeout)
      stopSpeech.current?.()
    }
  }, [])

  const d = data?.details || {}
  const theme = THEMES[d.theme] || THEMES[DEFAULT_THEME]
  const design = findDesign(d.design)
  useInviteFonts(design)
  const style = voiceStyle(d)
  const names = coupleNames(data?.partner1, data?.partner2)
  const initials = [data?.partner1, data?.partner2].filter(Boolean).map((n) => n.trim()[0]?.toUpperCase()).filter(Boolean).join('&')
  const dateText = formatLongDate(data?.wedding_date)
  const parts = dateParts(data?.wedding_date)
  const rsvpByText = formatLongDate(d.rsvpBy)
  const invited = data?.personal ? (data.guests || []) : []
  const firstNames = invited.map((g) => String(g.name || '').split(' ')[0]).filter(Boolean)
  const alreadyReplied = invited.some((g) => g.attending !== null && g.attending !== undefined)
  const address = d.venueAddress || d.venueName

  // The wedding as a calendar event, with a link back to this invitation.
  const calEvent = useMemo(() => {
    const span = weddingSpan(data?.wedding_date, d.ceremonyTime, d.receptionTime)
    if (!span) return null
    const back = `${window.location.origin}/rsvp/${slug}${token ? `?i=${encodeURIComponent(token)}` : ''}`
    return {
      title: `${names} wedding`,
      span,
      location: [d.venueName, d.venueAddress].filter(Boolean).join(', '),
      details: [d.dressCode ? `Dress code: ${d.dressCode}` : '', `Your invitation: ${back}`].filter(Boolean).join('\n'),
      uid: `${slug}-${span.start}`,
    }
  }, [data?.wedding_date, d.ceremonyTime, d.receptionTime, d.venueName, d.venueAddress, d.dressCode, names, slug, token])

  // The card, line by line. "say" is what is read out loud.
  const lines = useMemo(() => {
    const card = data ? { ...data, guests: data.personal ? (data.guests || []) : [] } : null
    return buildInviteLines(card).map((l) => ({ ...l, cls: LINE_CLS[l.k] || 'font-corm text-base' }))
  }, [data])

  // The couple's recording, only if it still matches this exact wording.
  const clip = useMemo(() => {
    const rec = data?.details?.recording
    if (!rec?.url || !Array.isArray(rec.marks) || !Array.isArray(rec.keys)) return null
    const now = recordingScript({ partner1: data.partner1, partner2: data.partner2, wedding_date: data.wedding_date, details: data.details })
    return rec.fp === now.fp ? rec : null
  }, [data])

  // Start fetching the recording while the guest looks at the envelope.
  const audioRef = useRef(null)
  useEffect(() => {
    if (!clip) return undefined
    const a = new Audio()
    a.preload = 'auto'
    a.src = clip.url
    audioRef.current = a
    return () => { a.pause(); a.src = ''; audioRef.current = null }
  }, [clip])

  // ── Read aloud ───────────────────────────────────────────────────────────
  const stopReading = () => {
    stopSpeech.current?.()
    stopSpeech.current = null
    setSpeaking(false)
    setReading(-1)
  }

  // The recording: the card line being read lights up as it plays.
  const playClip = (fromStart) => {
    const a = audioRef.current
    if (!a) return false
    const onTime = () => {
      let i = 0
      while (i + 1 < clip.marks.length && clip.marks[i + 1] <= a.currentTime + 0.05) i++
      setReading(lines.findIndex((l) => l.k === clip.keys[i]))
    }
    const end = () => {
      a.pause()
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('ended', end)
      setSpeaking(false)
      setReading(-1)
    }
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('ended', end)
    try { a.currentTime = fromStart ? 0 : (clip.marks[1] || 0) } catch { /* not loaded yet */ }
    setSpeaking(true)
    a.play().catch(end)
    stopSpeech.current = end
    return true
  }

  // intro: an opening line read while the envelope opens.
  const readAloud = (intro) => {
    stopReading()
    if (clip && playClip(!!intro)) return
    if (!SPEECH_OK || !lines.length) return
    const said = intro ? [intro, ...lines.map((l) => l.say)] : lines.map((l) => l.say)
    const offset = intro ? 1 : 0
    setSpeaking(true)
    stopSpeech.current = speakLines(said, style, voices, {
      onLine: (i) => setReading(i - offset),
      onEnd: () => { setSpeaking(false); setReading(-1) },
    })
  }

  // Tap on the envelope. Speech has to start inside the tap or phones block it.
  const openEnvelope = () => {
    if (stage !== 'closed') return
    const who = firstNames.length ? `${firstNames.join(firstNames.length > 2 ? ', ' : ' and ')}, you` : 'You'
    readAloud(`${who} have mail from ${names.replace('&', 'and')}.`)
    if (reducedMotion()) { setStage('open'); return }
    setStage('opening')
    timers.current.push(setTimeout(() => setStage('leaving'), 2500))
    timers.current.push(setTimeout(() => { setStage('open'); window.scrollTo(0, 0) }, 3150))
  }

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  // ── Form ────────────────────────────────────────────────────────────────
  const setPerson = (i, patch) => setPeople((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  const toggleAllergy = (i, a) => setPeople((prev) => prev.map((p, j) => {
    if (j !== i) return p
    const has = p.allergies.includes(a)
    return { ...p, allergies: has ? p.allergies.filter((x) => x !== a) : [...p.allergies, a] }
  }))

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (preview || (import.meta.env.DEV && slug === 'sample')) { setFormError('This is a preview. Switch your page on to take replies.'); return }
    if (people.some((p) => !p.name.trim())) { setFormError('Please add a name for everyone.'); return }
    if (people.some((p) => p.attending === null)) { setFormError('Please tell us if each person is coming.'); return }
    setSending(true)
    try {
      await sendRsvp(slug, token, people.map((p) => ({
        guest_id: p.guest_id, name: p.name.trim(), attending: p.attending,
        allergies: p.attending ? p.allergies : [], allergy_note: p.attending ? p.allergy_note.trim() : '',
      })), {
        song: extra.song.trim(), message: extra.message.trim(), contact: extra.contact.trim(),
      })
      setDone(true)
      if (people.some((p) => p.attending)) setCelebrate(true)
      scrollTo('rsvp')
    } catch (err) {
      setFormError(err?.message && !/fetch|network/i.test(err.message)
        ? err.message
        : 'We could not send your reply. Please check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
  const vars = { ...theme.vars, ...designVars(design) }

  if (load !== 'ready') {
    return (
      <div className="silk min-h-screen flex items-center justify-center px-4" style={vars}>
        <div className="paper rounded-md shadow-2xl text-center max-w-sm px-8 py-10">
          <div className="font-pinyon text-5xl mb-3" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>HitchedSA</div>
          <p className="font-corm text-lg">
            {load === 'loading' && 'Opening your invitation…'}
            {load === 'missing' && 'This invitation could not be found, or the couple has not opened it yet. Please check the link you were sent.'}
            {load === 'error' && 'We could not load this invitation. Please check your connection and try again.'}
          </p>
        </div>
      </div>
    )
  }

  // ── The sealed envelope ─────────────────────────────────────────────────
  if (stage !== 'open') {
    const opening = stage === 'opening' || stage === 'leaving'
    return (
      <div className="silk min-h-screen relative overflow-hidden" style={vars}>
        <div className="grain absolute inset-0 pointer-events-none opacity-70" aria-hidden="true" />
        <Petals />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-14 text-center text-white">
          <p className="font-corm uppercase tracking-[0.35em] text-xs sm:text-sm opacity-90">
            {firstNames.length ? `Dear ${firstNames.join(firstNames.length > 2 ? ', ' : ' & ')}, you have mail from` : 'You have mail from'}
          </p>
          <h1 className="font-pinyon text-5xl sm:text-7xl leading-[1.2] mt-2 mb-8 sm:mb-10 px-2"
            style={{ textShadow: '0 4px 24px rgba(0,0,0,0.35)', color: 'color-mix(in srgb, var(--color-accent-light) 55%, #fff)' }}>
            {names}
          </h1>

          <button
            type="button"
            onClick={openEnvelope}
            className={`env2 ${opening ? 'is-opening' : ''} ${stage === 'leaving' ? 'is-leaving' : ''}`}
            aria-label="Open your invitation"
          >
            <div className="env2-back" />
            <div className="env2-letter paper">
              <div className="font-corm uppercase tracking-[0.3em] text-[0.55rem] sm:text-[0.65rem] opacity-70">You are</div>
              <div className="font-pinyon text-4xl sm:text-5xl leading-none mt-1" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>Invited</div>
              <div className="font-corm text-xs sm:text-sm mt-2 opacity-80">{names}</div>
            </div>
            <svg className="env2-pocket" viewBox="0 0 310 200" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="pkSide" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 80%, #fff)' }} />
                  <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 88%, #000)' }} />
                </linearGradient>
                <linearGradient id="pkSideR" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 80%, #fff)' }} />
                  <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 88%, #000)' }} />
                </linearGradient>
                <linearGradient id="pkBottom" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 86%, #fff)' }} />
                  <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--color-primary) 92%, #000)' }} />
                </linearGradient>
              </defs>
              <path d="M0 4 Q0 0 4 0 L158 112 L0 200 Z" fill="url(#pkSide)" />
              <path d="M310 4 Q310 0 306 0 L152 112 L310 200 Z" fill="url(#pkSideR)" />
              <path d="M0 200 L155 92 L310 200 Z" fill="url(#pkBottom)" />
              <path d="M0 200 L155 92 L310 200" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <path d="M2 199 L155 93.5 L308 199" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1.5" />
            </svg>
            <div className="env2-flap">
              <div className="face front" />
              <div className="face back" />
            </div>
            <div className="env2-grain grain" />
            <div className="env2-shine" />
            <div className="env2-seal">
              <WaxSeal initials={initials} size={96} className="half l" />
              <WaxSeal initials={initials} size={96} className="half r" />
            </div>
            <div className="env2-burst" aria-hidden="true">
              {SPARKS.map((s, i) => <i key={i} style={{ '--a': s.a, '--d': s.d, animationDelay: `${(i % 3) * 0.05}s` }} />)}
            </div>
          </button>

          <div className={`mt-10 flex flex-col items-center gap-3 transition-opacity duration-500 ${opening ? 'opacity-0' : ''}`}>
            <p className="font-corm uppercase tracking-[0.35em] text-xs sm:text-sm">Tap the envelope to open</p>
            <div className="tap-line" />
            {SPEECH_OK && (
              <p className="text-white/70 text-xs inline-flex items-center gap-1.5 mt-1">
                <Icon name="volume" size={14} /> Sound on: your invitation will be read to you
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── The opened invitation suite ─────────────────────────────────────────
  return (
    <div className="linen min-h-screen relative" style={{ ...vars, color: 'var(--inv-ink, #3b3430)' }}>
      <Petals burst />
      <Celebration show={celebrate} onDone={() => setCelebrate(false)} />

      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-14 pb-12 space-y-10">
        {preview && (
          <div className="paper rounded-md shadow p-3 text-sm text-center" style={{ color: 'var(--color-warning)' }}>
            Preview only. Your page is switched off, so guests can not see it yet.
          </div>
        )}

        {/* ── The letter ────────────────────────────────────────────── */}
        <section className="invite-card paper rounded-md px-7 sm:px-14 pt-16 pb-12 text-center suite-in">
          <WaxSeal initials={initials} size={78} className="absolute left-1/2 -top-9 -translate-x-1/2 drop-shadow-lg" />
          <CardDecor kind={design.deco} />
          {SPEECH_OK && (
            <button
              type="button"
              onClick={() => (speaking ? stopReading() : readAloud())}
              className={`play-orb absolute right-5 bottom-5 sm:right-7 sm:bottom-7 z-10 ${speaking ? 'is-on' : ''}`}
              aria-label={speaking ? 'Stop reading' : 'Read my invitation to me'}
              title={speaking ? 'Stop reading' : 'Read it to me'}
            >
              <Icon name={speaking ? 'stop' : 'play'} size={20} />
            </button>
          )}
          <div className="space-y-4 relative">
            {lines.map((line, i) => (
              <div
                key={line.k}
                className={`invite-line ${line.cls} ${reading === i ? 'is-reading' : ''}`}
                style={{ color: line.k === 'names' ? 'var(--color-heading)' : undefined }}
              >
                {line.show}
              </div>
            ))}
          </div>
        </section>

        {/* ── The suite: date, details, map and RSVP ───────────────── */}
        <section className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 pt-2 suite-in-2">
          {parts && (
            <button type="button" onClick={() => scrollTo('details')}
              className="tile rounded-md px-3 py-6 text-center text-white"
              style={{ transform: 'rotate(-3deg)', background: 'linear-gradient(160deg, var(--color-primary), color-mix(in srgb, var(--color-primary) 70%, #000))' }}>
              <div className="font-corm uppercase tracking-[0.3em] text-[0.6rem] opacity-80">Save the date</div>
              <div className="font-corm text-6xl font-semibold leading-none mt-3">{parts.day}</div>
              <div className="font-pinyon text-3xl sm:text-4xl leading-tight" style={{ color: 'var(--color-accent-light)' }}>{parts.month}</div>
              <div className="font-corm tracking-[0.3em] text-sm">{parts.year}</div>
              {d.ceremonyTime && <div className="font-corm text-xs mt-2 opacity-85 uppercase tracking-[0.2em]">{parts.weekday} at {d.ceremonyTime}</div>}
            </button>
          )}

          <button type="button" onClick={() => scrollTo('details')} className="flex items-center justify-center" aria-label="See the details">
            <Scallop className="tile w-36 h-36 sm:w-44 sm:h-44 rounded-full" style={{ transform: 'rotate(5deg)' }}>
              <div className="font-corm uppercase tracking-[0.25em] text-[0.6rem]" style={{ color: 'var(--color-heading)' }}>Tap for the</div>
              <div className="font-pinyon text-4xl sm:text-5xl leading-tight" style={{ color: 'var(--color-heading)' }}>Details</div>
            </Scallop>
          </button>

          {address && (
            <a href={mapsLink(address)} target="_blank" rel="noreferrer" className="tile polaroid" style={{ transform: 'rotate(3deg)' }} aria-label="Directions to the venue">
              <span className="tape" />
              <div className="aspect-square overflow-hidden bg-gray-100">
                <iframe title="Venue map" src={mapsEmbed(address)} className="w-full h-full border-0 pointer-events-none" loading="lazy" referrerPolicy="no-referrer-when-downgrade" tabIndex={-1} />
              </div>
              <div className="absolute left-0 right-0 bottom-1.5 text-center" style={{ fontFamily: "'Caveat', cursive", fontSize: '1.25rem', color: '#4a4038' }}>
                Find us here
              </div>
            </a>
          )}

          <button type="button" onClick={() => scrollTo('rsvp')}
            className={`tile paper rounded-md px-3 py-7 text-center ${address ? '' : 'col-span-2 max-w-xs mx-auto w-full'}`}
            style={{ transform: 'rotate(-2deg)' }}>
            <WaxSeal initials={initials} size={50} className="absolute -left-4 -top-4" />
            <div className="font-pinyon text-3xl leading-none" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>Kindly</div>
            <div className="font-corm text-5xl tracking-[0.12em] font-semibold" style={{ color: 'var(--color-heading)' }}>RSVP</div>
            <div className="font-pinyon text-2xl leading-none" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>here</div>
            {rsvpByText && <div className="font-corm text-[0.65rem] uppercase tracking-[0.2em] mt-3 opacity-75">by {rsvpByText}</div>}
          </button>
        </section>

        {/* ── Countdown ─────────────────────────────────────────────── */}
        {data?.wedding_date && (
          <section className="rounded-md px-6 py-7 text-white relative overflow-hidden suite-in-3"
            style={{ background: 'linear-gradient(160deg, var(--color-primary), color-mix(in srgb, var(--color-primary) 65%, #000))', boxShadow: '0 24px 40px -20px rgba(0,0,0,0.5)' }}>
            <div className="grain absolute inset-0 pointer-events-none opacity-60" aria-hidden="true" />
            <div className="relative">
              <p className="font-pinyon text-3xl text-center mb-4" style={{ color: 'var(--color-accent-light)' }}>Counting down to forever</p>
              <Countdown date={data.wedding_date} time={d.ceremonyTime} />
            </div>
          </section>
        )}

        {/* ── The details ───────────────────────────────────────────── */}
        <section id="details" className="invite-card paper rounded-md px-7 sm:px-12 py-12 scroll-mt-6">
          <h2 className="font-pinyon text-5xl text-center mb-8" style={{ color: 'var(--color-heading)' }}>The Details</h2>
          <div className="space-y-6 font-corm text-lg relative">
            {(d.ceremonyTime || d.receptionTime) && (
              <div className="grid grid-cols-2 gap-4 text-center">
                {d.ceremonyTime && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.25em] opacity-70">Ceremony</div>
                    <div className="text-2xl font-semibold">{d.ceremonyTime}</div>
                  </div>
                )}
                {d.receptionTime && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.25em] opacity-70">Reception</div>
                    <div className="text-2xl font-semibold">{d.receptionTime}</div>
                  </div>
                )}
              </div>
            )}
            {dateText && (
              <div className="text-center">
                <div className="text-xs uppercase tracking-[0.25em] opacity-70">When</div>
                <div className="text-xl">{dateText}</div>
                <CalendarButtons event={calEvent} className="mt-3 font-sans" />
              </div>
            )}
            {address && (
              <div className="text-center">
                <div className="text-xs uppercase tracking-[0.25em] opacity-70">Where</div>
                {d.venueName && <div className="text-xl font-semibold" style={{ color: 'var(--color-heading)' }}>{d.venueName}</div>}
                {d.venueAddress && <div className="opacity-80">{d.venueAddress}</div>}
                <div className="flex flex-wrap justify-center gap-2 mt-3 font-sans">
                  <a className="btn-primary !px-5 !py-2 text-sm" href={mapsLink(address)} target="_blank" rel="noreferrer">
                    <Icon name="map" size={15} /> Google Maps
                  </a>
                  <a className="btn-outline !px-5 !py-2 text-sm" href={wazeLink(address)} target="_blank" rel="noreferrer">
                    <Icon name="car" size={15} /> Waze
                  </a>
                </div>
              </div>
            )}
            {d.dressCode && (
              <div className="text-center">
                <div className="text-xs uppercase tracking-[0.25em] opacity-70">Dress code</div>
                <div className="text-xl italic">{d.dressCode}</div>
              </div>
            )}
            {d.welcome && (
              <blockquote className="text-center italic text-xl leading-relaxed whitespace-pre-line border-t pt-6"
                style={{ borderColor: 'color-mix(in srgb, var(--color-accent) 40%, transparent)' }}>
                {d.welcome}
              </blockquote>
            )}
          </div>
        </section>

        {/* ── RSVP ──────────────────────────────────────────────────── */}
        <section id="rsvp" className="scroll-mt-6">
          {done ? (
            <div className="invite-card paper rounded-md px-7 py-12 text-center">
              <div className="font-pinyon text-6xl mb-3" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>Thank you</div>
              <p className="font-corm text-xl mb-5">
                {people.some((p) => p.attending)
                  ? `${names} can not wait to celebrate with you.`
                  : `${names} will miss you, and thank you for letting them know.`}
              </p>
              {people.some((p) => p.attending) && calEvent && (
                <div className="mb-6 relative">
                  <p className="font-corm text-base mb-2 opacity-80">Save the day in your calendar</p>
                  <CalendarButtons event={calEvent} />
                </div>
              )}
              <button className="btn-outline text-sm relative" onClick={() => setDone(false)}>Change my answer</button>
            </div>
          ) : (
            <form onSubmit={submit} className="invite-card paper rounded-md px-5 sm:px-10 py-12 space-y-6">
              <div className="text-center">
                <div className="font-pinyon text-3xl leading-none" style={{ color: 'var(--inv-script-ink, var(--color-primary))' }}>Kindly</div>
                <h2 className="font-corm text-4xl font-semibold tracking-[0.12em]" style={{ color: 'var(--color-heading)' }}>RSVP</h2>
                {rsvpByText && <p className="font-corm text-sm mt-1 opacity-75">Please reply by {rsvpByText}</p>}
                {alreadyReplied && (
                  <p className="text-xs mt-2 opacity-75">You have replied before. Sending again updates your answer.</p>
                )}
              </div>

              {people.map((p, i) => (
                <div key={i} className="relative rounded-md p-4 space-y-3 border" style={{ background: 'var(--inv-panel, rgba(255,255,255,0.6))', borderColor: 'color-mix(in srgb, var(--color-accent) 30%, transparent)' }}>
                  {p.guest_id ? (
                    <div className="font-corm text-xl font-semibold" style={{ color: 'var(--color-heading)' }}>{p.name}</div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        className="input-field"
                        placeholder={i === 0 ? 'Your full name' : 'Their full name'}
                        maxLength={120}
                        value={p.name}
                        onChange={(e) => setPerson(i, { name: e.target.value })}
                      />
                      {i > 0 && (
                        <button type="button" className="chip" aria-label="Remove this person"
                          onClick={() => setPeople((prev) => prev.filter((_, j) => j !== i))}>
                          <Icon name="close" size={14} />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {[{ v: true, label: 'Joyfully accepts', icon: 'check' }, { v: false, label: 'Regretfully declines', icon: 'close' }].map((opt) => (
                      <button
                        key={String(opt.v)}
                        type="button"
                        onClick={() => setPerson(i, { attending: opt.v })}
                        className={`menu-item justify-center px-3 py-2.5 text-sm border ${p.attending === opt.v ? 'active' : ''}`}
                        style={{ borderColor: 'var(--color-border)' }}
                        aria-pressed={p.attending === opt.v}
                      >
                        <Icon name={opt.icon} size={15} /> {opt.label}
                      </button>
                    ))}
                  </div>

                  {p.attending && (
                    <div>
                      <div className="text-xs font-medium mb-2 opacity-75">Any allergies or food needs?</div>
                      <div className="flex flex-wrap gap-1.5">
                        {ALLERGENS.map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => toggleAllergy(i, a)}
                            className={`chip ${p.allergies.includes(a) ? 'active' : ''}`}
                            aria-pressed={p.allergies.includes(a)}
                          >
                            {p.allergies.includes(a) && <Icon name="check" size={12} />} {a}
                          </button>
                        ))}
                      </div>
                      <input
                        className="input-field mt-2"
                        placeholder="Anything else the kitchen should know?"
                        maxLength={300}
                        value={p.allergy_note}
                        onChange={(e) => setPerson(i, { allergy_note: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              ))}

              {!data.personal && people.length < 10 && (
                <button type="button" className="chip relative" onClick={() => setPeople((prev) => [...prev, blankPerson()])}>
                  <Icon name="plus" size={14} /> Add someone in your party
                </button>
              )}

              <div className="space-y-3 relative">
                <div>
                  <label className="label inline-flex items-center gap-1.5"><Icon name="music" size={14} /> Song request</label>
                  <input className="input-field" maxLength={200} placeholder="The song that will get you on the dance floor"
                    value={extra.song} onChange={(e) => setExtra((x) => ({ ...x, song: e.target.value }))} />
                </div>
                <div>
                  <label className="label inline-flex items-center gap-1.5"><Icon name="heart" size={14} /> A note for {names}</label>
                  <textarea className="input-field min-h-[90px]" maxLength={1000}
                    value={extra.message} onChange={(e) => setExtra((x) => ({ ...x, message: e.target.value }))} />
                </div>
                {!data.personal && (
                  <div>
                    <label className="label">Phone or email (optional)</label>
                    <input className="input-field" maxLength={120} placeholder="So the couple can reach you"
                      value={extra.contact} onChange={(e) => setExtra((x) => ({ ...x, contact: e.target.value }))} />
                  </div>
                )}
              </div>

              {formError && <p className="text-sm text-center" style={{ color: 'var(--color-danger)' }}>{formError}</p>}

              <div className="text-center relative">
                <button type="submit" className="btn-primary" disabled={sending}>
                  <Icon name="send" size={16} /> {sending ? 'Sending…' : 'Send my reply'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ── Sign-off ──────────────────────────────────────────────── */}
        <footer className="text-center pt-4">
          <div className="font-pinyon text-4xl" style={{ color: 'var(--color-heading)' }}>With love &amp; gratitude</div>
          <div className="font-corm uppercase tracking-[0.3em] text-sm mt-1">{names.replace('&', 'and')}</div>
          <p className="text-xs mt-8 opacity-60">
            Made with <Link to="/" className="underline">HitchedSA</Link>, the South African wedding planner
          </p>
        </footer>
      </div>
    </div>
  )
}
