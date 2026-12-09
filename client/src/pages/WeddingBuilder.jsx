import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import FloralDivider from '../components/FloralDivider'
import AdBanner from '../components/AdBanner'
import PageBackdrop from '../components/PageBackdrop'
import WeddingRingsIllustration from '../components/illustrations/WeddingRingsIllustration'
import {
  allPieces, STATUSES, taskMatchesPiece, bookingTaskFor,
} from '../content/weddingPieces'

const EMPTY_ITEM = {
  status: 'open', name: '', contact: '', phone: '', email: '', website: '',
  location: '', time: '', price: '', depositPaid: false, notes: '',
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

function StatusBadge({ status }) {
  const styles = {
    booked:      { background: 'var(--color-primary)', color: 'var(--color-button-text)' },
    considering: { background: 'color-mix(in srgb, var(--color-accent) 30%, transparent)', color: 'var(--color-text)' },
    open:        { background: 'var(--color-surface)', color: 'var(--color-text-muted)' },
  }
  return (
    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0" style={styles[status]}>
      {status === 'booked' && <Icon name="check" size={11} />}
      {STATUSES[status].label}
    </span>
  )
}

// ─── One piece of the wedding ────────────────────────────────────────────────

function PieceCard({ piece, item, tasks, budgetCat, weddingDate, onEdit, onToggleTask }) {
  const status = item?.status || 'open'
  const chosen = status !== 'open' && item?.name
  const doneCount = tasks.filter((t) => t.done).length
  const price = Number(item?.price) || 0

  return (
    <div id={`piece-${piece.key}`} className="rounded-2xl p-4 flex flex-col transition-all scroll-mt-24" style={cardStyle(status)}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: status === 'booked' ? 'var(--color-card-bg)' : 'var(--color-surface)',
            color: status === 'open' ? 'var(--color-text-muted)' : 'var(--color-primary)',
          }}
        >
          <Icon name={piece.icon} size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            {piece.label}
          </div>
          <StatusBadge status={status} />
        </div>
        <button
          onClick={onEdit}
          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: 'var(--color-card-bg)', color: 'var(--color-primary)', border: '1px solid var(--color-border)' }}
          aria-label={`Edit ${piece.label}`}
        >
          <Icon name={chosen ? 'edit' : 'plus'} size={15} />
        </button>
      </div>

      {/* Who was chosen */}
      <div className="mt-3 flex-1">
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
                      (budget {formatRand(budgetCat.allocated || 0)})
                    </span>
                  )}
                  {item.depositPaid && <span className="tag text-[11px]">Deposit paid</span>}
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
            className="w-full text-left text-sm py-2"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {status === 'considering' ? 'Considering, no name added yet.' : 'Not chosen yet.'}{' '}
            <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Add who you chose</span>
          </button>
        )}
      </div>

      {/* Linked checklist tasks */}
      {tasks.length > 0 && (
        <div className="mt-3 pt-3" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-border) 80%, transparent)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide inline-flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Icon name="clipboard" size={12} /> Checklist
            </span>
            <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>{doneCount}/{tasks.length} done</span>
          </div>
          <ul className="space-y-1">
            {tasks.map((t) => (
              <li key={t.id}>
                <label className="flex items-start gap-2 text-xs cursor-pointer" style={{ color: 'var(--color-text)' }}>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => onToggleTask(t.id)}
                    className="mt-0.5 w-3.5 h-3.5 shrink-0 cursor-pointer"
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <span style={{ textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.65 : 1 }}>{t.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// ─── Add / edit a piece ──────────────────────────────────────────────────────

function EditPieceModal({ piece, item, open, onClose, onSave, onClear, onRemovePiece, shortlist, bookingTask, weddingDate, setWeddingDate }) {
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

  const save = () => {
    const status = form.status === 'open' && form.name.trim() ? 'considering' : form.status
    if (piece.key === 'venue' && date !== (weddingDate || '')) setWeddingDate(date || null)
    onSave(
      { ...form, status, name: form.name.trim() },
      status === 'booked' && bookingTask && !bookingTask.done && tickBooking ? bookingTask.id : null
    )
  }

  return (
    <Modal open={open} onClose={onClose} title={piece.label}>
      <div className="space-y-4">
        {/* Status */}
        <div>
          <label className="label">Where are you with this?</label>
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
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {shortlist.length > 0 && (
          <div>
            <label className="label">Pick from your shortlist</label>
            <select className="input-field" value="" onChange={(e) => pickFromShortlist(e.target.value)}>
              <option value="">Choose a saved {piece.shortlist === 'venue' ? 'venue' : 'supplier'}...</option>
              {shortlist.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="label">{piece.key === 'venue' ? 'Venue name' : 'Who did you choose?'}</label>
          <input className="input-field" placeholder={piece.key === 'venue' ? 'e.g. Lourensford Estate' : 'Business or person name'} value={form.name} onChange={set('name')} />
        </div>

        {piece.key === 'venue' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Wedding date</label>
              <input type="date" className="input-field" value={date || ''} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="label">{piece.timeLabel}</label>
              <input type="time" className="input-field" value={form.time} onChange={set('time')} />
            </div>
          </div>
        )}

        {piece.key === 'venue' && (
          <div>
            <label className="label">Address or area</label>
            <input className="input-field" placeholder="e.g. Somerset West, Western Cape" value={form.location} onChange={set('location')} />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Contact person</label>
            <input className="input-field" value={form.contact} onChange={set('contact')} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input type="tel" className="input-field" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className="input-field" value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="label">Website</label>
            <input className="input-field" value={form.website} onChange={set('website')} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 items-end">
          <div>
            <label className="label">Price (R)</label>
            <input type="number" min="0" inputMode="numeric" className="input-field" value={form.price} onChange={set('price')} />
          </div>
          <label className="flex items-center gap-2 text-sm pb-3 cursor-pointer" style={{ color: 'var(--color-text)' }}>
            <input type="checkbox" checked={form.depositPaid} onChange={set('depositPaid')} className="w-4 h-4" style={{ accentColor: 'var(--color-primary)' }} />
            Deposit paid
          </label>
        </div>

        {piece.key !== 'venue' && (
          <div>
            <label className="label">Time on the day (optional)</label>
            <input className="input-field" placeholder="e.g. Arrives 13:00, plays 18:00 to 00:00" value={form.time} onChange={set('time')} />
          </div>
        )}

        <div>
          <label className="label">Notes</label>
          <textarea className="input-field" rows={2} placeholder="Package, what is included, anything to remember" value={form.notes} onChange={set('notes')} />
        </div>

        {form.status === 'booked' && bookingTask && !bookingTask.done && (
          <label className="flex items-start gap-2 text-sm p-3 rounded-xl cursor-pointer" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>
            <input type="checkbox" checked={tickBooking} onChange={(e) => setTickBooking(e.target.checked)} className="mt-0.5 w-4 h-4" style={{ accentColor: 'var(--color-primary)' }} />
            <span>Also tick <strong>{bookingTask.label}</strong> on my checklist</span>
          </label>
        )}

        <div className="flex gap-3 pt-1">
          <button className="btn-outline flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-1" onClick={save}>Save</button>
        </div>

        <div className="flex justify-between pt-1">
          {item && item.status !== 'open' ? (
            <button className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-danger)' }} onClick={onClear}>
              <Icon name="trash" size={13} /> Clear this choice
            </button>
          ) : <span />}
          {piece.custom && (
            <button className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-danger)' }} onClick={onRemovePiece}>
              <Icon name="close" size={13} /> Remove {piece.label}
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
    checklist, setChecklist, budget,
    venueShortlist, supplierShortlist,
    weddingBuilder, setWeddingBuilder,
  } = useApp()
  const { hash } = useLocation()

  const [editingKey, setEditingKey] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newLabel, setNewLabel] = useState('')

  const pieces = allPieces(weddingBuilder)
  const items = weddingBuilder.items || {}
  const bookedCount = pieces.filter((p) => items[p.key]?.status === 'booked').length
  const consideringCount = pieces.filter((p) => items[p.key]?.status === 'considering').length
  const pct = pieces.length ? Math.round((bookedCount / pieces.length) * 100) : 0
  const venue = items.venue

  // Arriving from a checklist link (/wedding#piece-dj) scrolls to that card.
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [hash])

  const editingPiece = pieces.find((p) => p.key === editingKey) || null

  const toggleTask = (id) =>
    setChecklist((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const saveItem = (data, tickTaskId) => {
    const key = editingKey
    setWeddingBuilder((prev) => ({
      ...prev,
      items: { ...prev.items, [key]: { ...data, updatedAt: new Date().toISOString() } },
    }))
    if (tickTaskId) {
      setChecklist((prev) => prev.map((t) => (t.id === tickTaskId ? { ...t, done: true } : t)))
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
    : 'Our Wedding'

  return (
    <>
      <PageBackdrop src="/images/suppliers/decor.jpg" />
      <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in">
        {/* Heading */}
        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-5">
            <WeddingRingsIllustration size={90} />
            <div>
              <h1 className="section-title mb-1">Wedding Builder</h1>
              <p className="section-subtitle mb-0">
                Fill in each piece as you choose it. Your wedding colours in as you go.
              </p>
            </div>
          </div>
          <button className="btn-primary text-sm shrink-0" onClick={() => setShowAdd(true)}>
            + Add Something Else
          </button>
        </div>

        {/* The wedding at a glance */}
        <div className="card mb-6">
          <div className="grid gap-5 md:grid-cols-[1.4fr_1fr] items-center">
            <div>
              <div className="font-vibes text-4xl leading-tight" style={{ color: 'var(--color-heading)' }}>{coupleTitle}</div>
              <div className="mt-2 space-y-1.5 text-sm" style={{ color: 'var(--color-text)' }}>
                <div className="flex items-center gap-2">
                  <Icon name="calendar" size={15} />
                  {weddingDate ? formatDate(weddingDate) : <span style={{ color: 'var(--color-text-muted)' }}>No date set yet</span>}
                  {venue?.time && <span>at {venue.time}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <Icon name="building" size={15} />
                  {venue?.name
                    ? <span><strong>{venue.name}</strong>{venue.status !== 'booked' && <span style={{ color: 'var(--color-text-muted)' }}> (considering)</span>}</span>
                    : <span style={{ color: 'var(--color-text-muted)' }}>No venue chosen yet</span>}
                </div>
              </div>
              <button className="text-xs font-semibold mt-3 inline-flex items-center gap-1" style={{ color: 'var(--color-primary)' }} onClick={() => setEditingKey('venue')}>
                <Icon name="edit" size={13} /> {venue?.name ? 'Edit venue and date' : 'Add your venue and date'}
              </button>
            </div>
            <div>
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--color-accent)' }}>Booked so far</span>
                <span className="font-display text-2xl font-bold" style={{ color: 'var(--color-primary)' }}>{bookedCount} of {pieces.length}</span>
              </div>
              <div className="progress-bar-track mb-3">
                <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap gap-3 text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                {['booked', 'considering', 'open'].map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded" style={cardStyle(s)} />
                    {STATUSES[s].label}
                    {s === 'booked' && ` (${bookedCount})`}
                    {s === 'considering' && ` (${consideringCount})`}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <AdBanner slot="builder-top" size="leaderboard" />

        <FloralDivider />

        {/* The pieces */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map((piece) => (
            <PieceCard
              key={piece.key}
              piece={piece}
              item={items[piece.key]}
              tasks={checklist.filter((t) => taskMatchesPiece(t.label, piece))}
              budgetCat={budget.find((b) => b.id === piece.budgetId)}
              weddingDate={weddingDate}
              onEdit={() => setEditingKey(piece.key)}
              onToggleTask={toggleTask}
            />
          ))}
        </div>

        <p className="text-xs text-center mt-8" style={{ color: 'var(--color-text-muted)' }}>
          Tasks under each piece come from your <Link to="/checklist" className="underline">checklist</Link>. Ticking them here ticks them there too.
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

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setNewLabel('') }} title="Add Something Else">
        <div className="space-y-4">
          <div>
            <label className="label">What is it?</label>
            <input
              className="input-field"
              placeholder="e.g. Photo booth, Bar service, Wedding planner"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustomPiece()}
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => { setShowAdd(false); setNewLabel('') }}>Cancel</button>
            <button className="btn-primary flex-1" onClick={addCustomPiece} disabled={!newLabel.trim()}>Add</button>
          </div>
        </div>
      </Modal>
    </>
  )
}
