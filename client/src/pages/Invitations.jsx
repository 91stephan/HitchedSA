import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import PageHero from '../components/PageHero'
import PageBackdrop from '../components/PageBackdrop'
import { useT } from '../i18n/I18nContext'
import { useRsvpAdmin } from '../hooks/useRsvpAdmin'
import { useTheme } from '../context/ThemeContext'
import DesignPicker from '../components/invite/DesignPicker'
import WordingPicker from '../components/invite/WordingPicker'
import QrCodeModal from '../components/invite/QrCodeModal'
import { recordingStatus } from '../lib/inviteCard'
import { buildRsvpCsv, downloadCsv } from '../lib/rsvpExport'
import {
  coupleNames, emailLink, formatLongDate, inviteMessage, inviteUrl, pageUrl, reminderMessage, whatsappLink,
} from '../lib/rsvp'

const EMPTY_DETAILS = {
  welcome: '', ceremonyTime: '', receptionTime: '', venueName: '', venueAddress: '',
  dressCode: '', rsvpBy: '',
}

const groupKey = (g) => (g.group || '').trim().toLowerCase()

// When each family was last sent a reminder. Kept on this device only.
const remindKey = (slug) => `hsa_rsvp_reminded:${slug}`
function readReminded(slug) {
  try { return JSON.parse(localStorage.getItem(remindKey(slug)) || '{}') || {} } catch { return {} }
}

// WhatsApp chat bubble (inline SVG, no external icon).
function WhatsAppIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
    </svg>
  )
}

function Stat({ value, label, color }) {
  return (
    <div className="card !p-4 text-center">
      <div className="text-2xl font-bold" style={{ color: color || 'var(--color-heading)' }}>{value}</div>
      <div className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>{label}</div>
    </div>
  )
}

export default function Invitations({ embedded = false }) {
  const t = useT()
  const { partners, weddingDate, guests, setGuests, venueLocation } = useApp()
  const rsvp = useRsvpAdmin()
  const { themeId } = useTheme()
  const { status, readOnly, page, invites, responses } = rsvp

  const [details, setDetails] = useState(EMPTY_DETAILS)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [copied, setCopied] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [error, setError] = useState('')
  const [showQr, setShowQr] = useState(false)
  const [reminded, setReminded] = useState({})

  useEffect(() => { if (page?.slug) setReminded(readReminded(page.slug)) }, [page?.slug])
  const noteReminded = (key) => {
    if (!page?.slug) return
    const next = { ...readReminded(page.slug), [key]: new Date().toISOString() }
    try { localStorage.setItem(remindKey(page.slug), JSON.stringify(next)) } catch { /* private mode */ }
    setReminded(next)
  }

  useEffect(() => {
    if (page) setDetails({ ...EMPTY_DETAILS, venueAddress: venueLocation || '', ...(page.details || {}) })
    else setDetails((d) => ({ ...d, venueAddress: d.venueAddress || venueLocation || '' }))
  }, [page, venueLocation])

  const names = coupleNames(partners.partner1, partners.partner2)

  // Invite units: each family (group) shares one link; guests without a group
  // get their own.
  const units = useMemo(() => {
    const byGroup = new Map()
    const list = []
    for (const g of guests) {
      const k = groupKey(g)
      if (k) {
        if (!byGroup.has(k)) {
          const unit = { key: `group:${k}`, title: g.group.trim(), guests: [] }
          byGroup.set(k, unit)
          list.push(unit)
        }
        byGroup.get(k).guests.push(g)
      } else {
        list.push({ key: `guest:${g.id}`, title: g.name, guests: [g] })
      }
    }
    return list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')))
  }, [guests])

  const inviteFor = (unit) => invites.find((i) => i.label === unit.key)

  // Latest reply per guest.
  const replyByGuest = useMemo(() => {
    const m = new Map()
    for (const r of responses) if (r.guest_id && !m.has(r.guest_id)) m.set(r.guest_id, r)
    return m
  }, [responses])

  const unmatched = responses.filter((r) => !r.guest_id || !guests.some((g) => g.id === r.guest_id))

  // Allergy list for the caterer: everyone coming, grouped by allergy.
  const allergyList = useMemo(() => {
    const latest = new Map()
    for (const r of responses) {
      const key = r.guest_id || `r:${r.id}`
      if (!latest.has(key)) latest.set(key, r)
    }
    const byAllergy = new Map()
    const notes = []
    for (const r of latest.values()) {
      if (!r.attending) continue
      for (const a of r.allergies || []) {
        if (!byAllergy.has(a)) byAllergy.set(a, [])
        byAllergy.get(a).push(r.name)
      }
      if (r.allergy_note) notes.push({ name: r.name, note: r.allergy_note })
    }
    return { groups: [...byAllergy.entries()].sort((a, b) => b[1].length - a[1].length), notes }
  }, [responses])

  const extras = responses.filter((r) => r.song || r.message)

  const comingCount = [...replyByGuest.values()].filter((r) => r.attending).length
    + unmatched.filter((r) => r.attending).length
  const notComingCount = [...replyByGuest.values()].filter((r) => !r.attending).length
    + unmatched.filter((r) => !r.attending).length
  const waitingCount = guests.filter((g) => !replyByGuest.has(g.id)).length

  // ── Actions ──────────────────────────────────────────────────────────────
  const savePage = async (enabled, nextDetails = details) => {
    setSaving(true); setSaveMsg(''); setError('')
    try {
      await rsvp.savePage({ enabled: enabled ?? page?.enabled ?? false, details: { ...nextDetails, theme: themeId } }, partners)
      setSaveMsg(t('Saved'))
      setTimeout(() => setSaveMsg(''), 2500)
    } catch {
      setError(t('Could not save. Please check your connection and try again.'))
    } finally {
      setSaving(false)
    }
  }

  const copy = async (text, key) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 2000) }
    catch { window.prompt(t('Copy this link'), text) }
  }

  // Make sure the unit has a link (created on first use) and that it still
  // covers everyone in the family.
  const ensureInvite = async (unit) => {
    const ids = unit.guests.map((g) => g.id)
    const existing = inviteFor(unit)
    if (existing) {
      const same = existing.guest_ids.length === ids.length && ids.every((id) => existing.guest_ids.includes(id))
      if (!same) await rsvp.updateInviteGuests(existing.token, ids)
      return existing
    }
    return rsvp.createInvite(ids, unit.key)
  }

  // kind: 'invite' for the first message, 'remind' for a nudge later on.
  const sendInvite = async (unit, via, kind = 'invite') => {
    if (!page?.slug) return
    setError(''); setBusyKey(`${unit.key}:${via}`)
    // Open WhatsApp's tab straight away so the browser does not block it.
    const win = via === 'whatsapp' ? window.open('', '_blank') : null
    try {
      const inv = await ensureInvite(unit)
      const url = inviteUrl(page.slug, inv.token)
      const contact = unit.guests.find((g) => (via === 'email' ? g.email : g.phone))
      const firstNames = unit.guests.map((g) => String(g.name || '').split(' ')[0]).filter(Boolean)
      const greet = unit.guests.length > 1 ? (unit.title || firstNames.join(', ')) : firstNames[0]
      const msg = kind === 'remind'
        ? reminderMessage({ names, guestName: greet, url, rsvpBy: page.details?.rsvpBy })
        : inviteMessage({ names, guestName: greet, url, date: weddingDate })
      if (kind === 'remind' && via !== 'copy') noteReminded(unit.key)
      if (via === 'whatsapp') {
        const link = whatsappLink(contact?.phone, msg)
        if (win) win.location.href = link
        else window.location.href = link
      } else if (via === 'email') {
        window.location.href = emailLink(contact?.email, kind === 'remind' ? `${names}: a friendly RSVP reminder` : `${names}: wedding invitation`, msg)
      } else {
        await copy(url, unit.key)
      }
    } catch {
      if (win) win.close()
      setError(t('Could not create the invite link. Please try again.'))
    } finally {
      setBusyKey('')
    }
  }

  const addAsGuest = async (r) => {
    const id = `guest_${Date.now()}`
    setGuests((prev) => [...prev, {
      id, name: r.name, email: '', phone: '', rsvp: r.attending ? 'confirmed' : 'declined',
      dietary: 'None', table: '', ageGroup: 'adult', group: '',
    }])
    try { await rsvp.linkResponse(r.id, id) } catch { setError(t('Could not link the reply. Please try again.')) }
  }

  const matchGuest = async (r, guestId) => {
    if (!guestId) return
    try { await rsvp.linkResponse(r.id, guestId) } catch { setError(t('Could not link the reply. Please try again.')) }
  }

  const removeReply = async (r) => {
    if (!window.confirm(t('Remove this reply? This cannot be undone.'))) return
    try { await rsvp.deleteResponse(r.id) } catch { setError(t('Could not remove the reply. Please try again.')) }
  }

  const field = (key, label, props = {}) => (
    <div>
      <label className="label">{label}</label>
      <input
        className="input-field"
        value={details[key] || ''}
        disabled={readOnly}
        onChange={(e) => setDetails((d) => ({ ...d, [key]: e.target.value }))}
        {...props}
      />
    </div>
  )

  const hero = embedded ? null : (
    <>
      <PageBackdrop src="/images/venue-types/garden.jpg" />
      <PageHero image="/images/venue-types/garden.jpg" title={t('Invitations')} script={t('& RSVP')} subtitle={t('Send invites by WhatsApp or email and watch the replies come in')} />
    </>
  )

  if (status !== 'ready') {
    return (
      <>
        {hero}
        <div className="max-w-2xl mx-auto px-4 pb-16 text-center">
          <div className="card">
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {status === 'loading' && t('Loading your invitations…')}
              {status === 'missing' && t('Online RSVP is not switched on for HitchedSA yet. Please check back soon.')}
              {status === 'error' && t('Could not load your invitations. Please check your connection.')}
            </p>
            {status === 'error' && <button className="btn-outline mt-4" onClick={rsvp.reload}>{t('Try again')}</button>}
          </div>
        </div>
      </>
    )
  }

  const live = !!page?.enabled
  // the saved voice recording has to match the saved invitation
  const recState = page ? recordingStatus({
    partner1: partners.partner1, partner2: partners.partner2, wedding_date: weddingDate, details: page.details,
  }) : 'none'
  const openUrl = page?.slug ? pageUrl(page.slug) : ''

  // Families with someone who has not replied yet, and the reply deadline.
  const waitingUnits = units.filter((u) => u.guests.some((g) => !replyByGuest.has(g.id)))
  const rsvpBy = page?.details?.rsvpBy || ''
  const daysLeft = rsvpBy ? Math.ceil((new Date(`${rsvpBy}T23:59:59`) - new Date()) / 864e5) : null
  const shortDate = (iso) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })

  const exportReplies = () => {
    const csv = buildRsvpCsv({
      guests, responses,
      labels: {
        name: t('Name'), family: t('Family'), phone: t('Phone'), email: t('Email'), reply: t('Reply'),
        allergies: t('Allergies'), note: t('Note for the kitchen'), song: t('Song request'), message: t('Message'),
        repliedOn: t('Replied on'), coming: t('Coming'), notComing: t('Not coming'), noReply: t('No reply yet'),
        openLink: t('Open link'),
      },
    })
    downloadCsv(csv, `rsvp-replies-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  return (
    <>
      {hero}
      <div className="max-w-6xl mx-auto px-4 pb-16 animate-fade-in space-y-8">

        {error && (
          <div className="card !p-4 text-sm flex items-center gap-2" style={{ color: 'var(--color-danger)' }}>
            <Icon name="warning" size={16} /> {error}
          </div>
        )}

        {/* ── Stats ─────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-end gap-2 -mb-5">
          <button type="button" className="chip" onClick={exportReplies} disabled={!guests.length && !responses.length}
            title={t('Every guest and reply in one sheet, for your caterer or venue')}>
            <Icon name="download" size={14} /> {t('Download for Excel')}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={responses.length} label={t('Replies')} />
          <Stat value={comingCount} label={t('Coming')} color="var(--color-success)" />
          <Stat value={notComingCount} label={t('Not coming')} color="var(--color-danger)" />
          <Stat value={waitingCount} label={t('Still to reply')} color="var(--color-warning)" />
        </div>

        {/* Sending is locked until the couple switches it on in Settings */}
        {!live && (
          <div className="card !p-4 flex flex-wrap items-center gap-3" style={{ border: '1px solid var(--color-warning)' }}>
            <span style={{ color: "var(--color-warning)" }}><Icon name="warning" size={18} /></span>
            <p className="text-sm flex-1 min-w-[14rem]" style={{ color: 'var(--color-text)' }}>
              {t('Sending is switched off, so nothing can go out by accident. Set up your page here, then switch on "Ready to send RSVP invites" in Settings.')}
            </p>
            <Link to="/settings" className="btn-outline text-sm">{t('Settings')}</Link>
          </div>
        )}

        {/* ── Wedding page setup ────────────────────────────────────── */}
        <section className="card">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="section-title !mb-1">{t('Your wedding page')}</h2>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {t('Guests open this page from their invite. Your names and wedding date come from your planner.')}
              </p>
            </div>
            {page && (
              <span className={`chip ${live ? 'active' : ''}`}>
                <span className="w-2 h-2 rounded-full" style={{ background: live ? 'var(--color-success)' : 'var(--color-text-muted)' }} />
                {live ? t('Page is live') : t('Page is off')}
              </span>
            )}
          </div>

          {recState === 'outdated' && !readOnly && (
            <div className="rounded-lg p-4 mb-6 flex flex-wrap items-start gap-3 border"
              style={{ background: 'color-mix(in srgb, var(--color-warning) 12%, var(--color-card-bg))', borderColor: 'color-mix(in srgb, var(--color-warning) 45%, transparent)' }}
              role="status">
              <span style={{ color: 'var(--color-warning)' }}><Icon name="volume" size={20} /></span>
              <div className="flex-1 min-w-[14rem]">
                <div className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{t('Record your invitation again')}</div>
                <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                  {t('You changed your invitation, so your voice recording no longer matches it. Until you record it again, guests hear their own phone voice instead.')}
                </p>
              </div>
              <Link to="/settings#invite-voice" className="btn-primary !py-2">
                <Icon name="arrowRight" size={16} /> {t('Record it again')}
              </Link>
            </div>
          )}
          {recState === 'none' && page && !readOnly && (
            <p className="text-sm mb-6 flex items-center gap-2" style={{ color: 'var(--color-text-muted)' }}>
              <Icon name="volume" size={16} />
              <span>
                {t('Want guests to hear your invitation read out loud?')}{' '}
                <Link to="/settings#invite-voice" className="underline font-medium" style={{ color: 'var(--color-primary)' }}>{t('Record it in Settings')}</Link>
              </span>
            </p>
          )}

          <div className="mb-6">
            <DesignPicker
              value={details.design}
              names={names}
              disabled={readOnly || saving}
              onChange={(id) => {
                const next = { ...details, design: id }
                setDetails(next)
                // once the page exists, a new look is saved straight away
                if (page) savePage(undefined, next)
              }}
            />
          </div>

          <div className="mb-6">
            <WordingPicker
              value={details.wording}
              names={names}
              disabled={readOnly || saving}
              onChange={(id) => {
                const next = { ...details, wording: id }
                setDetails(next)
                if (page) savePage(undefined, next)
              }}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">{t('Welcome message')}</label>
              <textarea
                className="input-field min-h-[90px]"
                maxLength={600}
                disabled={readOnly}
                placeholder={t('We can not wait to celebrate with you...')}
                value={details.welcome}
                onChange={(e) => setDetails((d) => ({ ...d, welcome: e.target.value }))}
              />
            </div>
            {field('venueName', t('Venue name'), { maxLength: 120 })}
            {field('venueAddress', t('Venue address (for the map)'), { maxLength: 200 })}
            {field('ceremonyTime', t('Ceremony time'), { type: 'time' })}
            {field('receptionTime', t('Reception time'), { type: 'time' })}
            {field('dressCode', t('Dress code'), { maxLength: 120, placeholder: t('e.g. Smart casual, garden friendly shoes') })}
            {field('rsvpBy', t('Please reply by'), { type: 'date' })}
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button className="btn-primary" disabled={saving} onClick={() => savePage()}>
                <Icon name="check" size={16} /> {page ? t('Save details') : t('Create my wedding page')}
              </button>
              {saveMsg && <span className="text-sm" style={{ color: 'var(--color-success)' }}>{saveMsg}</span>}
            </div>
          )}

          {page && (
            <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div className="label">{t('Open link for everyone')}</div>
              <p className="text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>
                {t('Guests type their own name on this link. Use personal links below where you can, so replies match your guest list automatically.')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="text-xs px-3 py-2 rounded-lg break-all" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>{openUrl}</code>
                {live && (<>
                <button className="chip" onClick={() => copy(openUrl, 'open')}>
                  <Icon name="clipboard" size={14} /> {copied === 'open' ? t('Copied') : t('Copy')}
                </button>
                <a className="chip" href={whatsappLink('', inviteMessage({ names, url: openUrl, date: weddingDate }))} target="_blank" rel="noreferrer">
                  <WhatsAppIcon size={14} /> WhatsApp
                </a>
                <a className="chip" href={emailLink('', `${names}: wedding invitation`, inviteMessage({ names, url: openUrl, date: weddingDate }))}>
                  <Icon name="mail" size={14} /> {t('Email')}
                </a>
                </>)}
                <button type="button" className="chip" onClick={() => setShowQr(true)}>
                  <Icon name="qr" size={14} /> {t('QR code')}
                </button>
                <a className="chip" href={`${openUrl}${live ? '' : '?preview=1'}`} target="_blank" rel="noreferrer">
                  <Icon name="arrowRight" size={14} /> {t('Preview')}
                </a>
              </div>
            </div>
          )}
        </section>

        {/* ── Personal invites ──────────────────────────────────────── */}
        {page && (
          <section className="card">
            <h2 className="section-title !mb-1">{t('Personal invites')}</h2>
            <p className="text-sm mb-5" style={{ color: 'var(--color-text-muted)' }}>
              {t('Each family shares one link and can answer for everyone in it. Give guests the same family name on your guest list to group them.')}
            </p>
            {units.length === 0 ? (
              <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                <p className="mb-3">{t('Add guests to your guest list to send personal invites.')}</p>
                <Link to="/guests" className="btn-outline text-sm">{t('Go to guest list')}</Link>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                {units.map((unit) => {
                  const inv = inviteFor(unit)
                  const replied = unit.guests.filter((g) => replyByGuest.has(g.id)).length
                  const hasPhone = unit.guests.some((g) => g.phone)
                  const hasEmail = unit.guests.some((g) => g.email)
                  return (
                    <div key={unit.key} className="py-3 flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--color-border)' }}>
                      <div className="flex-1 min-w-[200px]">
                        <div className="font-medium text-sm flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                          <Icon name={unit.guests.length > 1 ? 'users' : 'user'} size={15} />
                          {unit.title}
                        </div>
                        {unit.guests.length > 1 && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                            {unit.guests.map((g) => g.name).join(', ')}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {unit.guests.map((g) => {
                            const r = replyByGuest.get(g.id)
                            if (!r) return null
                            return (
                              <span key={g.id} className="text-[0.7rem] px-2 py-0.5 rounded-full"
                                style={{
                                  background: `color-mix(in srgb, ${r.attending ? 'var(--color-success)' : 'var(--color-danger)'} 14%, transparent)`,
                                  color: r.attending ? 'var(--color-success)' : 'var(--color-danger)',
                                }}>
                                {String(g.name || '').split(' ')[0]}: {r.attending ? t('Coming') : t('Not coming')}
                              </span>
                            )
                          })}
                          {replied === 0 && (
                            <span className="text-[0.7rem]" style={{ color: 'var(--color-text-muted)' }}>
                              {inv ? t('Invite sent, no reply yet') : t('Not sent yet')}
                            </span>
                          )}
                        </div>
                      </div>
                      {!readOnly && live && (
                        <div className="flex flex-wrap gap-1.5">
                          <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'whatsapp')}
                            title={hasPhone ? '' : t('No phone number saved: you will pick the chat in WhatsApp')}>
                            <WhatsAppIcon size={14} /> WhatsApp
                          </button>
                          <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'email')}
                            title={hasEmail ? '' : t('No email address saved')}>
                            <Icon name="mail" size={14} /> {t('Email')}
                          </button>
                          <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'copy')}>
                            <Icon name="link" size={14} /> {copied === unit.key ? t('Copied') : t('Copy link')}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ── Still to reply: deadline and reminders ─────────────────── */}
        {page && units.length > 0 && (
          <section className="card">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="section-title !mb-1 flex items-center gap-2"><Icon name="bell" size={18} /> {t('Still to reply')}</h2>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  {t('Send a friendly reminder to anyone who has not answered yet. It opens WhatsApp or email with the message ready.')}
                </p>
              </div>
              {rsvpBy ? (
                <span className="chip" style={daysLeft < 0 ? { color: 'var(--color-danger)' } : daysLeft <= 7 ? { color: 'var(--color-warning)' } : undefined}>
                  <Icon name="hourglass" size={14} />
                  {daysLeft < 0
                    ? t('Reply date passed ({date})', { date: formatLongDate(rsvpBy) })
                    : daysLeft === 0
                      ? t('Replies are due today')
                      : t('{n} days left to reply', { n: daysLeft })}
                </span>
              ) : (
                <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {t('Tip: set a "Please reply by" date above so guests know the deadline.')}
                </span>
              )}
            </div>

            {waitingUnits.length === 0 ? (
              <p className="text-sm flex items-center gap-2" style={{ color: 'var(--color-success)' }}>
                <Icon name="checkCircle" size={16} /> {t('Everyone has replied.')}
              </p>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                {waitingUnits.map((unit) => {
                  const inv = inviteFor(unit)
                  const missing = unit.guests.filter((g) => !replyByGuest.has(g.id))
                  const when = reminded[unit.key]
                  return (
                    <div key={unit.key} className="py-3 flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--color-border)' }}>
                      <div className="flex-1 min-w-[200px]">
                        <div className="font-medium text-sm flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                          <Icon name={unit.guests.length > 1 ? 'users' : 'user'} size={15} /> {unit.title}
                        </div>
                        {unit.guests.length > 1 && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                            {t('Waiting on: {names}', { names: missing.map((g) => g.name).join(', ') })}
                          </div>
                        )}
                        <div className="text-[0.7rem] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                          {!inv ? t('Invite not sent yet') : when ? t('Reminder sent {date}', { date: shortDate(when) }) : t('Invite sent, no reminder yet')}
                        </div>
                      </div>
                      {!readOnly && live && (
                        <div className="flex flex-wrap gap-1.5">
                          {inv ? (<>
                            <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'whatsapp', 'remind')}>
                              <WhatsAppIcon size={14} /> {t('Remind')}
                            </button>
                            <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'email', 'remind')}>
                              <Icon name="mail" size={14} /> {t('Email')}
                            </button>
                          </>) : (
                            <button className="chip" disabled={!!busyKey} onClick={() => sendInvite(unit, 'whatsapp')}>
                              <WhatsAppIcon size={14} /> {t('Send invite')}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ── Replies that need matching ────────────────────────────── */}
        {unmatched.length > 0 && (
          <section className="card">
            <h2 className="section-title !mb-1">{t('Replies to match')}</h2>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
              {t('These came in through the open link. Match each one to a guest, or add them to your guest list.')}
            </p>
            <div className="space-y-3">
              {unmatched.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
                  <div className="flex-1 min-w-[180px]">
                    <div className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>{r.name}</div>
                    <div className="text-xs" style={{ color: r.attending ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {r.attending ? t('Coming') : t('Not coming')}
                    </div>
                  </div>
                  {!readOnly && (
                    <>
                      <select className="input-field text-xs py-1.5 w-auto" defaultValue="" onChange={(e) => matchGuest(r, e.target.value)}>
                        <option value="">{t('Match to a guest...')}</option>
                        {[...guests].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))).map((g) => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </select>
                      <button className="chip" onClick={() => addAsGuest(r)}><Icon name="plus" size={14} /> {t('Add to guest list')}</button>
                      <button className="chip" onClick={() => removeReply(r)} aria-label={t('Remove')}><Icon name="trash" size={14} /></button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* ── Allergy list ───────────────────────────────────────── */}
          <section className="card">
            <h2 className="section-title !mb-1 flex items-center gap-2"><Icon name="utensils" size={18} /> {t('Allergy list')}</h2>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
              {t('From guests who are coming. Share it with your caterer.')}
            </p>
            {allergyList.groups.length === 0 && allergyList.notes.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('No allergies reported yet.')}</p>
            ) : (
              <div className="space-y-3">
                {allergyList.groups.map(([allergy, who]) => (
                  <div key={allergy}>
                    <div className="text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>
                      {t(allergy)} <span className="font-normal" style={{ color: 'var(--color-text-muted)' }}>({who.length})</span>
                    </div>
                    <div className="text-xs" style={{ color: 'var(--color-text)' }}>{who.join(', ')}</div>
                  </div>
                ))}
                {allergyList.notes.map((n, i) => (
                  <div key={i} className="text-xs p-2 rounded-lg" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>
                    <strong>{n.name}:</strong> {n.note}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ── Songs and messages ─────────────────────────────────── */}
          <section className="card">
            <h2 className="section-title !mb-1 flex items-center gap-2"><Icon name="music" size={18} /> {t('Song requests and notes')}</h2>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
              {t('What your guests want to dance to, and what they wrote to you.')}
            </p>
            {extras.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('Nothing yet.')}</p>
            ) : (
              <div className="space-y-3">
                {extras.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
                    <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-heading)' }}>{r.name}</div>
                    {r.song && (
                      <div className="text-sm flex items-center gap-1.5" style={{ color: 'var(--color-text)' }}>
                        <Icon name="music" size={13} /> {r.song}
                      </div>
                    )}
                    {r.message && <p className="text-sm italic mt-1" style={{ color: 'var(--color-text)' }}>"{r.message}"</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
      <QrCodeModal
        open={showQr}
        onClose={() => setShowQr(false)}
        url={openUrl}
        names={names}
        dateText={formatLongDate(weddingDate)}
        live={live}
      />
    </>
  )
}
