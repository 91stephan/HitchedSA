import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import AdBanner from '../components/AdBanner'
import PageBackdrop from '../components/PageBackdrop'
import PageHeading from '../components/PageHeading'
import PageHero from '../components/PageHero'
import WeddingMindMap from '../components/WeddingMindMap'
import { lookupPlace } from '../lib/placesApi'
import { useT } from '../i18n/I18nContext'
import {
  allPieces, STATUSES, taskMatchesPiece, bookingTaskFor,
} from '../content/weddingPieces'

const EMPTY_ITEM = {
  status: 'open', name: '', contact: '', phone: '', email: '', website: '',
  location: '', time: '', price: '', depositPaid: false, notes: '',
}

// Words added to a quick-fill search so Google knows what kind of business to
// look for. Custom pieces fall back to their own label.
const SEARCH_HINT = {
  venue: 'wedding venue',
  officiant: 'marriage officer',
  photographer: 'wedding photographer',
  videographer: 'wedding videographer',
  catering: 'catering',
  dj: 'DJ',
  florist: 'florist',
  decor: 'wedding decor',
  cake: 'cakes',
  dress: 'bridal shop',
  attire: 'suit hire',
  beauty: 'hair and makeup',
  transport: 'wedding car hire',
  rings: 'jeweller',
  stationery: 'wedding stationery',
  honeymoon: '',
}

const formatRand = (n) => `R${Number(n).toLocaleString('en-ZA')}`

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''

// Websites typed without a scheme still open as links.
const toUrl = (w) => (/^https?:\/\//i.test(w) ? w : `https://${w}`)

// How each status colours in its card.
function cardStyle(status) {
  if (status === 'booked') {
    return {
      background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-accent-light))',
      border: '1.5px solid var(--color-primary)',
    }
  }
  if (status === 'considering') {
    return {
      background: 'color-mix(in srgb, var(--color-accent-light) 40%, var(--color-card-bg))',
      border: '1.5px solid color-mix(in srgb, var(--color-accent) 55%, transparent)',
    }
  }
  return { background: 'var(--color-card-bg)', border: '1.5px dashed var(--color-border)' }
}

// Photo treatment per status: grey until chosen, colouring in as it is booked.
const PHOTO_FILTER = {
  open:        'grayscale(1) brightness(0.95)',
  considering: 'grayscale(0.45)',
  booked:      'none',
}

function StatusBadge({ status }) {
  const t = useT()
  const styles = {
    booked:      { background: 'var(--color-primary)', color: 'var(--color-button-text)' },
    considering: { background: 'rgba(255,255,255,0.92)', color: 'var(--color-text)' },
    open:        { background: 'rgba(0,0,0,0.45)', color: '#fff', backdropFilter: 'blur(4px)' },
  }
  return (
    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0" style={styles[status]}>
      {status === 'booked' && <Icon name="check" size={11} />}
      {t(STATUSES[status].label)}
    </span>
  )
}

// A frosted number box in the hero, matching the dashboard countdown.
function HeroStat({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className="hero-glass h-20 px-3 rounded-2xl flex items-center justify-center text-3xl font-bold font-display"
        style={{ minWidth: '5rem' }}
      >
        {value}
      </div>
      <span className="hero-soft text-xs mt-2 font-semibold uppercase tracking-widest">
        {label}
      </span>
    </div>
  )
}

// ─── One piece of the wedding ────────────────────────────────────────────────

// Online RSVP summary on the Invitations piece, from the guest list.
function RsvpStrip({ guests }) {
  const t = useT()
  const { rsvpAccess } = useAuth()
  const coming = guests.filter((g) => g.rsvp === 'confirmed').length
  const notComing = guests.filter((g) => g.rsvp === 'declined').length
  const waiting = guests.length - coming - notComing
  if (!rsvpAccess) return null
  return (
    <div className="mt-3 pt-3" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-border) 80%, transparent)' }}>
      <span className="text-[11px] font-semibold uppercase tracking-wide inline-flex items-center gap-1 mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
        <Icon name="mail" size={12} /> {t('Online RSVP')}
      </span>
      {guests.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mb-2" style={{ color: 'var(--color-text)' }}>
          <span><strong style={{ color: 'var(--color-success)' }}>{coming}</strong> {t('Coming')}</span>
          <span><strong style={{ color: 'var(--color-danger)' }}>{notComing}</strong> {t('Not coming')}</span>
          <span><strong style={{ color: 'var(--color-warning)' }}>{waiting}</strong> {t('Still to reply')}</span>
        </div>
      )}
      <Link to="/guests?tab=rsvp" className="btn-outline !py-1.5 !px-3 text-xs w-full justify-center">
        <Icon name="mail" size={13} /> {t('Invitations & RSVP')}
      </Link>
    </div>
  )
}

function PieceCard({ piece, item, tasks, budgetCat, weddingDate, onEdit, onToggleTask, guests }) {
  const status = item?.status || 'open'
  const chosen = status !== 'open' && item?.name
  const t = useT()
  const doneCount = tasks.filter((task) => task.done).length
  const price = Number(item?.price) || 0

  return (
    <div
      id={`piece-${piece.key}`}
      className="group rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 scroll-mt-24"
      style={{
        background: 'var(--color-card-bg)',
        border: status === 'booked' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
        boxShadow: status === 'booked' ? '0 10px 28px rgba(0,0,0,0.14)' : '0 4px 16px rgba(0,0,0,0.07)',
      }}
    >
      {/* Photo: black and white until chosen, then it colours in */}
      <button
        type="button"
        onClick={onEdit}
        className="relative h-36 w-full overflow-hidden text-left"
        aria-label={chosen ? t('Edit {piece}', { piece: t(piece.label) }) : t('Add {piece}', { piece: t(piece.label) })}
      >
        <img
          src={piece.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105"
          style={{ filter: PHOTO_FILTER[status], opacity: status === 'open' ? 0.85 : 1 }}
        />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.1) 55%, rgba(0,0,0,0) 100%)' }} />
        <div className="absolute top-3 right-3"><StatusBadge status={status} /></div>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,0.4)', color: '#fff' }}
            >
              <Icon name={piece.icon} size={16} />
            </span>
            <span className="font-display text-lg font-semibold text-white truncate" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.5)' }}>
              {t(piece.label)}
            </span>
          </div>
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{ background: 'rgba(255,255,255,0.92)', color: 'var(--color-primary)' }}
          >
            <Icon name={chosen ? 'edit' : 'plus'} size={15} />
          </span>
        </div>
      </button>

      {/* Who was chosen */}
      <div className="p-4 flex-1 flex flex-col">
      <div className="flex-1">
        {chosen ? (
          <>
            <div className="font-display text-lg font-semibold leading-tight" style={{ color: 'var(--color-text)' }}>
              {item.name}
            </div>
            <div className="mt-2 space-y-1 text-xs" style={{ color: 'var(--color-text)' }}>
              {piece.key === 'venue' && weddingDate && (
                <div className="flex items-center gap-1.5">
                  <Icon name="calendar" size={13} /> {formatDate(weddingDate)}{item.time ? `, ${item.time}` : ''}
                </div>
              )}
              {piece.key !== 'venue' && item.time && (
                <div className="flex items-center gap-1.5"><Icon name="hourglass" size={13} /> {item.time}</div>
              )}
              {item.location && (
                <div className="flex items-center gap-1.5"><Icon name="map" size={13} /> <span className="truncate">{item.location}</span></div>
              )}
              {item.contact && (
                <div className="flex items-center gap-1.5"><Icon name="user" size={13} /> {item.contact}</div>
              )}
              {item.phone && (
                <a href={`tel:${item.phone.replace(/\s+/g, '')}`} className="flex items-center gap-1.5 hover:underline">
                  <Icon name="phone" size={13} /> {item.phone}
                </a>
              )}
              {item.email && (
                <a href={`mailto:${item.email}`} className="flex items-center gap-1.5 hover:underline">
                  <Icon name="mail" size={13} /> <span className="truncate">{item.email}</span>
                </a>
              )}
              {item.website && (
                <a href={toUrl(item.website)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:underline">
                  <Icon name="globe" size={13} /> <span className="truncate">{item.website.replace(/^https?:\/\//i, '')}</span>
                </a>
              )}
              {(price > 0 || item.depositPaid) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Icon name="wallet" size={13} />
                  {price > 0 && <span className="font-semibold">{formatRand(price)}</span>}
                  {budgetCat && price > 0 && (
                    <span style={{ color: price > (Number(budgetCat.allocated) || 0) ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                      {t('(budget {amount})', { amount: formatRand(budgetCat.allocated || 0) })}
                    </span>
                  )}
                  {item.depositPaid && <span className="tag text-[11px]">{t('Deposit paid')}</span>}
                </div>
              )}
              {item.notes && (
                <p className="pt-1 italic" style={{ color: 'var(--color-text-muted)' }}>{item.notes}</p>
              )}
            </div>
          </>
        ) : (
          <button
            onClick={onEdit}
            className="w-full text-left text-sm"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {status === 'considering' ? t('Considering, no name added yet.') : t('Not chosen yet.')}
            <span className="block mt-1 font-semibold" style={{ color: 'var(--color-primary)' }}>
              {t('Add who you chose')}
            </span>
          </button>
        )}
      </div>

      {piece.key === 'stationery' && guests && <RsvpStrip guests={guests} />}

      {/* Linked checklist tasks */}
      {tasks.length > 0 && (
        <div className="mt-3 pt-3" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-border) 80%, transparent)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide inline-flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Icon name="clipboard" size={12} /> {t('Checklist')}
            </span>
            <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>{t('{done}/{total} done', { done: doneCount, total: tasks.length })}</span>
          </div>
          <ul className="space-y-1">
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="flex items-start gap-2 text-xs cursor-pointer" style={{ color: 'var(--color-text)' }}>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => onToggleTask(task.id)}
                    className="mt-0.5 w-3.5 h-3.5 shrink-0 cursor-pointer"
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <span style={{ textDecoration: task.done ? 'line-through' : 'none', opacity: task.done ? 0.65 : 1 }}>{t(task.label)}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
    </div>
  )
}

// ─── Add / edit a piece ──────────────────────────────────────────────────────

// Search Google for the business and fill the form from the chosen match.
// Only runs when the couple presses Search, never on every keystroke.
function PlaceFinder({ piece, onPick }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState('')

  const hint = piece.custom ? piece.label : (SEARCH_HINT[piece.key] ?? '')
  const abroad = piece.key === 'honeymoon'

  const search = async () => {
    const text = q.trim()
    if (!text || loading) return
    setLoading(true)
    setError('')
    setPicked('')
    try {
      // A business name finds best on its own. Only when that finds nothing do
      // we try once more with the kind of business added, e.g. "DJ".
      let found = await lookupPlace(text, !abroad)
      if (found.length === 0 && hint && !text.toLowerCase().includes(hint.toLowerCase())) {
        found = await lookupPlace(`${text} ${hint}`, !abroad)
      }
      setResults(found)
    } catch (e) {
      setResults(null)
      setError(e.message || t('Search failed. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const choose = (r) => {
    onPick(r)
    setPicked(r.name)
    setResults(null)
  }

  return (
    <div className="rounded-2xl p-3" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <label className="label">{t('Search to fill this in')}</label>
      <div className="flex gap-2">
        <input
          className="input-field flex-1"
          placeholder={abroad ? t('e.g. a lodge, hotel or resort name') : piece.key === 'venue' ? t('Type the venue name') : t('Type a name, or e.g. "{example} Stellenbosch"', { example: hint || t(piece.label) })}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search() } }}
        />
        <button type="button" className="btn-primary px-4 shrink-0 inline-flex items-center gap-1.5" onClick={search} disabled={loading || !q.trim()}>
          <Icon name="search" size={14} />
          {loading ? t('Searching') : t('Search')}
        </button>
      </div>

      {error && <p className="text-xs mt-2" style={{ color: 'var(--color-danger)' }}>{error}</p>}

      {results && results.length === 0 && (
        <p className="text-xs mt-2" style={{ color: 'var(--color-text-muted)' }}>
          {t('Nothing found. Try a different spelling or add the town.')}
        </p>
      )}

      {results && results.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => choose(r)}
                className="guide-link w-full text-left rounded-xl px-3 py-2"
                style={{ background: 'var(--color-card-bg)', border: '1px solid var(--color-border)' }}
              >
                <span className="block">
                  <span className="block text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>{r.name}</span>
                  {r.address && <span className="block text-xs" style={{ color: 'var(--color-text-muted)' }}>{r.address}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked && (
        <p className="text-xs mt-2 inline-flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
          <Icon name="check" size={12} /> {t('Filled in from {name}. Check the details, then press Save.', { name: picked })}
        </p>
      )}

      {(results?.length > 0 || picked) && (
        <p className="text-[10px] mt-1.5" style={{ color: 'var(--color-text-muted)' }}>{t('Results from Google')}</p>
      )}
    </div>
  )
}

function EditPieceModal({ piece, item, open, onClose, onSave, onClear, onRemovePiece, shortlist, bookingTask, weddingDate, setWeddingDate }) {
  const t = useT()
  const { rsvpAccess } = useAuth()
  const [form, setForm] = useState(EMPTY_ITEM)
  const [tickBooking, setTickBooking] = useState(true)
  const [date, setDate] = useState(weddingDate || '')

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY_ITEM, ...(item || {}) })
      setTickBooking(true)
      setDate(weddingDate || '')
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!piece) return null
  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [field]: value }))
  }

  const pickFromShortlist = (id) => {
    const s = shortlist.find((x) => x.id === id)
    if (!s) return
    setForm((f) => ({
      ...f,
      name: s.name || f.name,
      phone: s.contact || f.phone,
      website: s.website || f.website,
      location: s.location || f.location,
      status: f.status === 'open' ? 'considering' : f.status,
    }))
  }

  // Fill only what Google found; anything it did not find keeps what was typed.
  const pickFromPlace = (p) => {
    setForm((f) => ({
      ...f,
      name: p.name || f.name,
      location: p.address || f.location,
      phone: p.phone || f.phone,
      website: p.website || f.website,
      status: f.status === 'open' ? 'considering' : f.status,
    }))
  }

  const save = () => {
    const status = form.status === 'open' && form.name.trim() ? 'considering' : form.status
    if (piece.key === 'venue' && date !== (weddingDate || '')) setWeddingDate(date || null)
    onSave(
      { ...form, status, name: form.name.trim() },
      status === 'booked' && bookingTask && !bookingTask.done && tickBooking ? bookingTask.id : null
    )
  }

  return (
    <Modal open={open} onClose={onClose} title={t(piece.label)}>
      <div className="space-y-4">
        {piece.key === 'stationery' && rsvpAccess && (
          <div className="rounded-2xl p-4 flex flex-wrap items-center gap-3" style={{ background: 'color-mix(in srgb, var(--color-primary) 10%, var(--color-card-bg))', border: '1px solid var(--color-border)' }}>
            <p className="text-sm flex-1 min-w-[12rem]" style={{ color: 'var(--color-text)' }}>
              {t('Send invites by WhatsApp or email and watch the replies come in')}
            </p>
            <Link to="/guests?tab=rsvp" className="btn-primary !py-2 text-sm" onClick={onClose}>
              <Icon name="mail" size={15} /> {t('Invitations & RSVP')}
            </Link>
          </div>
        )}
        {/* Status */}
        <div>
          <label className="label">{t('Where are you with this?')}</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(STATUSES).map(([key, s]) => (
              <button
                key={key}
                type="button"
                onClick={() => setForm((f) => ({ ...f, status: key }))}
                className="text-xs font-semibold py-2 rounded-xl transition-all"
                style={{
                  ...cardStyle(key),
                  outline: form.status === key ? '2px solid var(--color-primary)' : 'none',
                  outlineOffset: 2,
                  color: 'var(--color-text)',
                }}
              >
                {t(s.label)}
              </button>
            ))}
          </div>
        </div>

        {open && <PlaceFinder key={piece.key} piece={piece} onPick={pickFromPlace} />}

        {shortlist.length > 0 && (
          <div>
            <label className="label">{t('Pick from your shortlist')}</label>
            <select className="input-field" value="" onChange={(e) => pickFromShortlist(e.target.value)}>
              <option value="">{piece.shortlist === 'venue' ? t('Choose a saved venue...') : t('Choose a saved supplier...')}</option>
              {shortlist.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="label">{piece.key === 'venue' ? t('Venue name') : t('Who did you choose?')}</label>
          <input className="input-field" placeholder={piece.key === 'venue' ? t('e.g. Lourensford Estate') : t('Business or person name')} value={form.name} onChange={set('name')} />
        </div>

        {piece.key === 'venue' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">{t('Wedding date')}</label>
              <input type="date" className="input-field" value={date || ''} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="label">{t(piece.timeLabel)}</label>
              <input type="time" className="input-field" value={form.time} onChange={set('time')} />
            </div>
          </div>
        )}

        <div>
          <label className="label">{t('Address or area')}</label>
          <input className="input-field" placeholder={t('e.g. Somerset West, Western Cape')} value={form.location} onChange={set('location')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">{t('Contact person')}</label>
            <input className="input-field" value={form.contact} onChange={set('contact')} />
          </div>
          <div>
            <label className="label">{t('Phone')}</label>
            <input type="tel" className="input-field" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">{t('Email')}</label>
            <input type="email" className="input-field" value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="label">{t('Website')}</label>
            <input className="input-field" value={form.website} onChange={set('website')} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 items-end">
          <div>
            <label className="label">{t('Price (R)')}</label>
            <input type="number" min="0" inputMode="numeric" className="input-field" value={form.price} onChange={set('price')} />
          </div>
          <label className="flex items-center gap-2 text-sm pb-3 cursor-pointer" style={{ color: 'var(--color-text)' }}>
            <input type="checkbox" checked={form.depositPaid} onChange={set('depositPaid')} className="w-4 h-4" style={{ accentColor: 'var(--color-primary)' }} />
            {t('Deposit paid')}
          </label>
        </div>

        {piece.key !== 'venue' && (
          <div>
            <label className="label">{t('Time on the day (optional)')}</label>
            <input className="input-field" placeholder={t('e.g. Arrives 13:00, plays 18:00 to 00:00')} value={form.time} onChange={set('time')} />
          </div>
        )}

        <div>
          <label className="label">{t('Notes')}</label>
          <textarea className="input-field" rows={2} placeholder={t('Package, what is included, anything to remember')} value={form.notes} onChange={set('notes')} />
        </div>

        {form.status === 'booked' && bookingTask && !bookingTask.done && (
          <label className="flex items-start gap-2 text-sm p-3 rounded-xl cursor-pointer" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>
            <input type="checkbox" checked={tickBooking} onChange={(e) => setTickBooking(e.target.checked)} className="mt-0.5 w-4 h-4" style={{ accentColor: 'var(--color-primary)' }} />
            <span>
              {(() => {
                const [before, after] = t('Also tick {task} on my checklist').split('{task}')
                return <>{before}<strong>{t(bookingTask.label)}</strong>{after}</>
              })()}
            </span>
          </label>
        )}

        <div className="flex gap-3 pt-1">
          <button className="btn-outline flex-1" onClick={onClose}>{t('Cancel')}</button>
          <button className="btn-primary flex-1" onClick={save}>{t('Save')}</button>
        </div>

        <div className="flex justify-between pt-1">
          {item && item.status !== 'open' ? (
            <button className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-danger)' }} onClick={onClear}>
              <Icon name="trash" size={13} /> {t('Clear this choice')}
            </button>
          ) : <span />}
          {piece.custom && (
            <button className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-danger)' }} onClick={onRemovePiece}>
              <Icon name="close" size={13} /> {t('Remove {piece}', { piece: t(piece.label) })}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function WeddingBuilder() {
  const {
    partners, weddingDate, setWeddingDate, setVenueLocation,
    checklist, setChecklist, budget, budgetTotal, guests,
    venueShortlist, supplierShortlist,
    weddingBuilder, setWeddingBuilder,
  } = useApp()
  const { hash } = useLocation()
  const t = useT()

  // Cards or mind map, remembered on this device.
  const [view, setViewState] = useState(() => {
    try { return localStorage.getItem('builderView') === 'map' ? 'map' : 'cards' } catch { return 'cards' }
  })
  const setView = (v) => {
    setViewState(v)
    try { localStorage.setItem('builderView', v) } catch { /* private mode */ }
  }

  const [editingKey, setEditingKey] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newLabel, setNewLabel] = useState('')

  const pieces = allPieces(weddingBuilder)
  const items = weddingBuilder.items || {}
  const bookedCount = pieces.filter((p) => items[p.key]?.status === 'booked').length
  const consideringCount = pieces.filter((p) => items[p.key]?.status === 'considering').length
  const openCount = pieces.length - bookedCount - consideringCount
  const pct = pieces.length ? Math.round((bookedCount / pieces.length) * 100) : 0
  const venue = items.venue
  const daysToGo = weddingDate
    ? Math.max(0, Math.ceil((new Date(weddingDate).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000))
    : null

  // Arriving from a checklist link (/wedding#piece-dj) scrolls to that card.
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [hash])

  const editingPiece = pieces.find((p) => p.key === editingKey) || null

  const toggleTask = (id) =>
    setChecklist((prev) => prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task)))

  const saveItem = (data, tickTaskId) => {
    const key = editingKey
    setWeddingBuilder((prev) => ({
      ...prev,
      items: { ...prev.items, [key]: { ...data, updatedAt: new Date().toISOString() } },
    }))
    if (tickTaskId) {
      setChecklist((prev) => prev.map((task) => (task.id === tickTaskId ? { ...task, done: true } : task)))
    }
    // The dashboard weather follows the booked venue's area.
    if (key === 'venue' && data.status === 'booked' && data.location) setVenueLocation(data.location)
    setEditingKey(null)
  }

  const clearItem = () => {
    const key = editingKey
    setWeddingBuilder((prev) => {
      const nextItems = { ...prev.items }
      delete nextItems[key]
      return { ...prev, items: nextItems }
    })
    setEditingKey(null)
  }

  const removeCustomPiece = () => {
    const key = editingKey
    setWeddingBuilder((prev) => {
      const nextItems = { ...prev.items }
      delete nextItems[key]
      return { items: nextItems, custom: prev.custom.filter((c) => c.key !== key) }
    })
    setEditingKey(null)
  }

  const addCustomPiece = () => {
    const label = newLabel.trim()
    if (!label) return
    const key = `custom_${Date.now()}`
    setWeddingBuilder((prev) => ({ ...prev, custom: [...prev.custom, { key, label }] }))
    setNewLabel('')
    setShowAdd(false)
    setEditingKey(key)
  }

  const coupleTitle = partners.partner1 && partners.partner2
    ? `${partners.partner1} & ${partners.partner2}`
    : t('Our Wedding')

  return (
    <>
      <PageBackdrop src="/images/venue-types/garden.jpg" />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <PageHero image="/images/suppliers/decor.jpg" minHeight={440}>
          <p className="text-xs mb-1 font-semibold tracking-[0.3em] uppercase" style={{ color: 'var(--hero-gold)', textShadow: 'var(--hero-halo)' }}>{t('Wedding Builder')}</p>
          <p className="hero-ink font-vibes text-5xl md:text-6xl mb-2">
            {coupleTitle}
          </p>
          <p className="hero-soft text-sm font-medium tracking-wide uppercase">
            {weddingDate ? formatDate(weddingDate) : t('No date set yet')}
            {venue?.time ? ` ${t('at {time}', { time: venue.time })}` : ''}
          </p>
          <p className="hero-soft text-sm mt-1 mb-8 inline-flex items-center gap-1.5">
            <Icon name="building" size={14} />
            {venue?.name
              ? <span>{venue.name}{venue.status !== 'booked' ? ` ${t('(considering)')}` : ''}</span>
              : t('No venue chosen yet')}
          </p>

          {/* Progress in frosted boxes, like the dashboard countdown */}
          <div className="flex justify-center gap-4 flex-wrap">
            <HeroStat value={bookedCount} label={t('Booked')} />
            <HeroStat value={consideringCount} label={t('Considering')} />
            <HeroStat value={openCount} label={t('To choose')} />
            {daysToGo !== null && <HeroStat value={daysToGo} label={t('Days to go')} />}
          </div>

          <div className="w-full max-w-md mt-7">
            <div className="hero-glass h-2.5 rounded-full overflow-hidden">
              <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <p className="hero-soft text-xs mt-2">{t('Your wedding is {pct}% coloured in', { pct })}</p>
          </div>

          <div className="flex gap-3 mt-6 flex-wrap justify-center">
            <button onClick={() => setEditingKey('venue')} className="btn-primary px-5 py-2.5">
              <Icon name="edit" size={14} /> {venue?.name ? t('Edit venue and date') : t('Add venue and date')}
            </button>
            <button onClick={() => setShowAdd(true)} className="btn-outline px-5 py-2.5">
              <Icon name="plus" size={14} /> {t('Add something else')}
            </button>
          </div>
      </PageHero>

      <div className="max-w-6xl mx-auto px-4 pb-10 animate-fade-in">
        <PageHeading
          size="sm"
          title={view === 'map' ? t('Your wedding') : t('The pieces')}
          script={view === 'map' ? t('at a glance') : t('of your day')}
          subtitle={view === 'map'
            ? t('Everything in your planner on one page. It updates by itself as you plan.')
            : t('Each photo stays black and white until you choose someone, then it colours in.')}
          actions={
          <div className="tab-group">
            {[{ key: 'cards', label: t('Cards') }, { key: 'map', label: t('Mind map') }].map((v) => (
              <button
                key={v.key}
                onClick={() => setView(v.key)}
                className={`tab-btn ${view === v.key ? 'active' : ''}`}
              >
                {v.label}
              </button>
            ))}
          </div>
          }
        />

        <AdBanner slot="builder-top" size="leaderboard" className="mb-6" />

        {view === 'map' ? (
          <>
            <WeddingMindMap
              partners={partners}
              weddingDate={weddingDate}
              weddingBuilder={weddingBuilder}
              checklist={checklist}
              guests={guests}
              budget={budget}
              budgetTotal={budgetTotal}
            />
            <div className="flex flex-wrap justify-center gap-5 mt-4 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: 'var(--color-primary)' }} /> {t('Booked or done')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ border: '2px solid var(--color-primary)', background: 'radial-gradient(circle, var(--color-primary) 35%, transparent 40%)' }} /> {t('Considering')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ border: '1.5px dashed var(--color-text-muted)' }} /> {t('Still to do')}</span>
            </div>
          </>
        ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map((piece) => (
            <PieceCard
              key={piece.key}
              piece={piece}
              item={items[piece.key]}
              tasks={checklist.filter((task) => taskMatchesPiece(task.label, piece))}
              budgetCat={budget.find((b) => b.id === piece.budgetId)}
              weddingDate={weddingDate}
              onEdit={() => setEditingKey(piece.key)}
              onToggleTask={toggleTask}
              guests={piece.key === 'stationery' ? guests : undefined}
            />
          ))}
        </div>
        )}

        <p className="text-xs text-center mt-8" style={{ color: 'var(--color-text-muted)' }}>
          {(() => {
            const [before, after] = t('Tasks under each piece come from your {checklist}. Ticking them here ticks them there too.').split('{checklist}')
            return <>{before}<Link to="/checklist" className="underline">{t('checklist')}</Link>{after}</>
          })()}
        </p>
      </div>

      <EditPieceModal
        piece={editingPiece}
        item={editingPiece ? items[editingPiece.key] : null}
        open={!!editingPiece}
        onClose={() => setEditingKey(null)}
        onSave={saveItem}
        onClear={clearItem}
        onRemovePiece={removeCustomPiece}
        shortlist={editingPiece?.shortlist === 'venue' ? venueShortlist : editingPiece?.shortlist === 'supplier' ? supplierShortlist : []}
        bookingTask={editingPiece ? bookingTaskFor(editingPiece, checklist) : null}
        weddingDate={weddingDate}
        setWeddingDate={setWeddingDate}
      />

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setNewLabel('') }} title={t('Add Something Else')}>
        <div className="space-y-4">
          <div>
            <label className="label">{t('What is it?')}</label>
            <input
              className="input-field"
              placeholder={t('e.g. Photo booth, Bar service, Wedding planner')}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustomPiece()}
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => { setShowAdd(false); setNewLabel('') }}>{t('Cancel')}</button>
            <button className="btn-primary flex-1" onClick={addCustomPiece} disabled={!newLabel.trim()}>{t('Add')}</button>
          </div>
        </div>
      </Modal>
    </>
  )
}
