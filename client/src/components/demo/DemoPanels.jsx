// Read-only previews of the real planner tools, built from DEMO_* sample data.
// They reuse the production design-system classes and CSS variables (photo
// heroes, glossy buttons, chips, underlined tabs) so what a visitor sees here
// matches the actual app. Nothing is interactive: there are no handlers and no
// context, so the panels are inherently read-only.
import { useState, useEffect } from 'react'
import Icon from '../Icon'
import { Sprig, GoldRule } from '../PageHeading'
import WeddingMindMap from '../WeddingMindMap'
import { useCountdown } from '../../hooks/useCountdown'
import { THEMES } from '../../themes/themes'
import { PIECES } from '../../content/weddingPieces'
import {
  DEMO_PARTNERS, DEMO_WEDDING_DATE, DEMO_VENUE_LOCATION,
  DEMO_GUESTS, DEMO_BUDGET, DEMO_BUDGET_TOTAL, DEMO_CHECKLIST, DEMO_CHECKLIST_FLAT,
  DEMO_TABLES, DEMO_IDEAS, DEMO_BUILDER, DEMO_VENUES, DEMO_SUPPLIERS,
  DEMO_SUPPLIER_CATEGORIES, DEMO_NOTES, DEMO_STATS, demoMoney,
} from '../../content/demoData'

const prettyDate = new Date(DEMO_WEDDING_DATE).toLocaleDateString('en-ZA', {
  day: 'numeric', month: 'long', year: 'numeric',
})

const NAV = ['Dashboard', 'My Wedding', 'Guests', 'Seating', 'Venues', 'Suppliers', 'Ideas', 'Notebook', 'Budget', 'Checklist']

// ── Shared pieces ────────────────────────────────────────────────────────────

// A small copy of the planner's photo hero: the transparent menu on top, the
// photo fading into the page, and theme-coloured heading text.
function DemoHero({ image, active, title, script, children, height = 190 }) {
  return (
    <div className="page-hero relative overflow-hidden" style={{ minHeight: height }}>
      <div className="page-hero-fade absolute inset-0">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${image}')` }} />
        <div className="absolute inset-0 hero-overlay-soft" />
      </div>

      {/* The menu, white over the photo, with the current page underlined in gold */}
      <div className="relative flex items-center justify-between gap-3 px-4 pt-2.5">
        <span className="font-vibes text-xl leading-none text-white shrink-0" style={{ textShadow: '0 1px 6px rgba(0,0,0,0.35)' }}>
          HitchedSA
        </span>
        <span
          className="hidden sm:flex gap-2.5 text-[9px] font-medium text-white/90 overflow-hidden min-w-0"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, #000 85%, transparent)',
            maskImage: 'linear-gradient(to right, #000 85%, transparent)',
          }}
        >
          {NAV.map((n) => (
            <span
              key={n}
              className="pb-0.5 whitespace-nowrap"
              style={n === active ? { color: '#fff', fontWeight: 700, borderBottom: '1.5px solid var(--color-accent)' } : undefined}
            >
              {n}
            </span>
          ))}
        </span>
      </div>

      <div className="relative flex flex-col items-center justify-center text-center px-4 pt-3 pb-8" style={{ minHeight: height - 34 }}>
        {children ?? <DemoHeading title={title} script={script} />}
      </div>
    </div>
  )
}

function DemoHeading({ title, script }) {
  return (
    <div>
      <Sprig color="var(--hero-gold)" width={90} className="mx-auto mb-1" />
      <div
        className="hero-ink font-display uppercase text-base sm:text-lg leading-none"
        style={{ fontWeight: 400, letterSpacing: '0.3em', paddingLeft: '0.3em' }}
      >
        {title}
      </div>
      {script && (
        <div className="font-vibes text-3xl sm:text-4xl leading-tight" style={{ color: 'var(--hero-gold)', textShadow: 'var(--hero-halo)' }}>
          {script}
        </div>
      )}
      <GoldRule color="var(--hero-gold)" className="mt-1.5" />
    </div>
  )
}

function Tabs({ items, active }) {
  return (
    <div className="flex justify-center mb-4">
      <div className="tab-group">
        {items.map((t) => (
          <span key={t} className={`tab-btn !text-[10px] ${t === active ? 'active' : ''}`}>{t}</span>
        ))}
      </div>
    </div>
  )
}

function Chips({ items, active, className = 'justify-center' }) {
  return (
    <div className={`flex flex-wrap gap-1.5 mb-4 ${className}`}>
      {items.map((c) => (
        <span key={c} className={`chip !text-[11px] !px-3 !py-1 ${c === active ? 'active' : ''}`}>{c}</span>
      ))}
    </div>
  )
}

function RsvpBadge({ rsvp }) {
  const map = {
    confirmed: { label: 'Confirmed', color: 'var(--color-success)' },
    pending: { label: 'Pending', color: 'var(--color-warning)' },
    declined: { label: 'Declined', color: 'var(--color-danger)' },
  }
  const s = map[rsvp] || map.pending
  return (
    <span
      className="badge text-xs font-semibold px-2 py-0.5 rounded-lg"
      style={{ background: `color-mix(in srgb, ${s.color} 15%, transparent)`, color: s.color }}
    >
      {s.label}
    </span>
  )
}

function ProgressBar({ value }) {
  return (
    <div className="progress-bar-track">
      <div className="progress-bar-fill" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

function Stars({ rating }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--color-text)' }}>
      <Icon name="star" size={12} filled style={{ color: 'var(--color-accent)' }} /> {rating.toFixed(1)}
    </span>
  )
}

// A frosted number box, as in the dashboard and builder heroes.
function GlassBox({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <div className="hero-glass w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-lg sm:text-xl font-bold font-display">
        {value}
      </div>
      <span className="hero-soft text-[9px] mt-1 font-semibold uppercase tracking-widest">{label}</span>
    </div>
  )
}

// The live countdown ticks only after mount. During prerender it would show
// build-time seconds that never match the client, so it holds fixed values
// until hydration.
function DemoCountdown() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const live = useCountdown(DEMO_WEDDING_DATE)
  const fixedDays = Math.max(0, Math.round((new Date(DEMO_WEDDING_DATE).getTime() - new Date('2026-07-28').getTime()) / 86400000))
  const t = mounted && live && !live.isPast ? live : { days: fixedDays, hours: 0, minutes: 0, seconds: 0 }
  const pad = (n) => String(n).padStart(2, '0')
  return (
    <div className="flex justify-center gap-2.5">
      <GlassBox value={t.days} label="Days" />
      <GlassBox value={pad(t.hours)} label="Hours" />
      <GlassBox value={pad(t.minutes)} label="Minutes" />
      <GlassBox value={pad(t.seconds)} label="Seconds" />
    </div>
  )
}

// ── Dashboard ───────────────────────────────────────────────────────────────
export function DemoDashboardPanel() {
  const s = DEMO_STATS
  const stats = [
    { icon: 'users', label: 'Guests', value: `${s.confirmed}/${s.guestCount}`, sub: 'confirmed' },
    { icon: 'wallet', label: 'Budget used', value: demoMoney(s.totalSpent), sub: `of ${demoMoney(s.budgetTotal)}` },
    { icon: 'clipboard', label: 'Checklist', value: `${s.checklistDone}/${s.checklistTotal}`, sub: 'tasks done' },
    { icon: 'building', label: 'Venue', value: 'Stellenbosch', sub: 'Western Cape' },
  ]
  return (
    <div>
      <DemoHero
        image="https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=70"
        active="Dashboard"
        height={280}
      >
        <Sprig color="var(--hero-gold)" width={90} className="mx-auto" />
        <p className="hero-ink font-vibes text-4xl sm:text-5xl leading-tight">
          {DEMO_PARTNERS.partner1} &amp; {DEMO_PARTNERS.partner2}
        </p>
        <p className="hero-soft font-display italic text-xs sm:text-sm mb-3">
          {prettyDate} · {DEMO_VENUE_LOCATION}
        </p>
        <DemoCountdown />
      </DemoHero>
      <div className="px-5 pb-5">
        <div className="grid grid-cols-2 gap-3 mb-4">
          {stats.map((st) => (
            <div key={st.label} className="stat-card items-center text-center min-w-0" style={{ padding: '0.85rem' }}>
              <div className="flex justify-center mb-1"><Icon name={st.icon} size={18} style={{ color: 'var(--color-primary)' }} /></div>
              <p className="w-full font-display font-bold text-base leading-tight truncate" style={{ color: 'var(--color-heading)' }}>{st.value}</p>
              <p className="text-xs leading-tight" style={{ color: 'var(--color-text-muted)' }}>{st.label}</p>
              <p className="text-xs leading-tight truncate w-full" style={{ color: 'var(--color-text-muted)' }}>{st.sub}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="card p-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>Budget</span>
              <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{s.budgetProgress}%</span>
            </div>
            <ProgressBar value={s.budgetProgress} />
          </div>
          <div className="card p-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>Checklist</span>
              <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{s.checklistProgress}%</span>
            </div>
            <ProgressBar value={s.checklistProgress} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Wedding Builder (cards) ─────────────────────────────────────────────────
const PHOTO_FILTER = { open: 'grayscale(1) brightness(0.95)', considering: 'grayscale(0.45)', booked: 'none' }
const STATUS_LABEL = { open: 'Not chosen yet', considering: 'Considering', booked: 'Booked' }
const STATUS_STYLE = {
  booked:      { background: 'var(--color-primary)', color: 'var(--color-button-text)' },
  considering: { background: 'rgba(255,255,255,0.92)', color: 'var(--color-text)' },
  open:        { background: 'rgba(0,0,0,0.45)', color: '#fff' },
}

function BuilderCard({ piece }) {
  const item = DEMO_BUILDER.items[piece.key]
  const status = item?.status || 'open'
  return (
    <div
      className="rounded-xl overflow-hidden flex flex-col"
      style={{
        background: 'var(--color-card-bg)',
        border: status === 'booked' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
        boxShadow: '0 4px 14px rgba(0,0,0,0.07)',
      }}
    >
      <div className="relative h-20 overflow-hidden">
        <img src={piece.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" style={{ filter: PHOTO_FILTER[status] }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0) 70%)' }} />
        <span className="absolute top-1.5 right-1.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5" style={STATUS_STYLE[status]}>
          {status === 'booked' && <Icon name="check" size={9} />}{STATUS_LABEL[status]}
        </span>
        <span className="absolute bottom-1.5 left-2 right-2 flex items-center gap-1.5 font-display text-sm font-semibold text-white truncate">
          <Icon name={piece.icon} size={13} /> {piece.label}
        </span>
      </div>
      <div className="px-2.5 py-2 text-xs min-h-[2.4rem]">
        {item?.name ? (
          <span className="font-display font-semibold" style={{ color: 'var(--color-text)' }}>{item.name}</span>
        ) : (
          <span style={{ color: 'var(--color-primary)' }} className="font-semibold">Add who you chose</span>
        )}
      </div>
    </div>
  )
}

export function DemoBuilderPanel() {
  const items = DEMO_BUILDER.items
  const booked = Object.values(items).filter((i) => i.status === 'booked').length
  const considering = Object.values(items).filter((i) => i.status === 'considering').length
  const shown = ['venue', 'photographer', 'catering', 'dj', 'florist', 'cake']
  return (
    <div>
      <DemoHero image="/images/suppliers/decor.jpg" active="My Wedding" height={250}>
        <p className="text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--hero-gold)', letterSpacing: '0.3em', textShadow: 'var(--hero-halo)' }}>
          Wedding Builder
        </p>
        <p className="hero-ink font-vibes text-4xl leading-tight mb-3">
          {DEMO_PARTNERS.partner1} &amp; {DEMO_PARTNERS.partner2}
        </p>
        <div className="flex justify-center gap-2.5 mb-3">
          <GlassBox value={booked} label="Booked" />
          <GlassBox value={considering} label="Considering" />
          <GlassBox value={PIECES.length - booked - considering} label="To choose" />
        </div>
        <div className="flex gap-2">
          <span className="btn-primary !text-xs !px-4 !py-1.5">Edit venue and date</span>
          <span className="btn-outline !text-xs !px-4 !py-1.5">Add something else</span>
        </div>
      </DemoHero>
      <div className="px-5 pb-5">
        <Tabs items={['Cards', 'Mind map']} active="Cards" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {shown.map((k) => <BuilderCard key={k} piece={PIECES.find((p) => p.key === k)} />)}
        </div>
      </div>
    </div>
  )
}

// ── Wedding Builder (mind map) ──────────────────────────────────────────────
export function DemoMindMapPanel() {
  return (
    <div className="p-4">
      <Tabs items={['Cards', 'Mind map']} active="Mind map" />
      <div className="overflow-hidden rounded-2xl">
        <WeddingMindMap
          partners={DEMO_PARTNERS}
          weddingDate={DEMO_WEDDING_DATE}
          weddingBuilder={DEMO_BUILDER}
          checklist={DEMO_CHECKLIST_FLAT}
          guests={DEMO_GUESTS}
          budget={DEMO_BUDGET}
          budgetTotal={DEMO_BUDGET_TOTAL}
        />
      </div>
    </div>
  )
}

// ── Guest list ────────────────────────────────────────────────────────────────
export function DemoGuestPanel() {
  const s = DEMO_STATS
  return (
    <div>
      <DemoHero image="/images/articles/small-wedding-ideas-south-africa.jpg" active="Guests" title="Guest" script="list" />
      <div className="px-5 pb-5">
        <div className="flex justify-center gap-2 mb-4">
          <span className="btn-outline !text-xs !px-4 !py-1.5">Import</span>
          <span className="btn-primary !text-xs !px-4 !py-1.5">Add Guest</span>
        </div>
        <div className="flex flex-wrap gap-3 mb-4">
          {[
            { label: 'Confirmed', value: s.confirmed, color: 'var(--color-success)' },
            { label: 'Pending', value: s.pending, color: 'var(--color-warning)' },
            { label: 'Declined', value: s.declined, color: 'var(--color-danger)' },
            { label: 'Total', value: s.guestCount, color: 'var(--color-primary)' },
          ].map((st) => (
            <div key={st.label} className="stat-card flex-1 min-w-[70px] text-center">
              <p className="font-display font-bold text-xl" style={{ color: st.color }}>{st.value}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{st.label}</p>
            </div>
          ))}
        </div>
        <Chips items={['All', 'Confirmed', 'Pending', 'Declined']} active="All" className="justify-start" />
        <div className="card p-0 overflow-hidden overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 320 }}>
            <thead>
              <tr style={{ background: 'var(--color-surface)' }}>
                <th className="text-left px-4 py-2 font-semibold" style={{ color: 'var(--color-text-muted)' }}>Guest</th>
                <th className="text-left px-4 py-2 font-semibold hidden sm:table-cell" style={{ color: 'var(--color-text-muted)' }}>Dietary</th>
                <th className="text-left px-4 py-2 font-semibold" style={{ color: 'var(--color-text-muted)' }}>RSVP</th>
              </tr>
            </thead>
            <tbody>
              {DEMO_GUESTS.slice(0, 6).map((g) => (
                <tr key={g.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                  <td className="px-4 py-2.5" style={{ color: 'var(--color-text)' }}>
                    {g.name}
                    {g.plusOne && <span className="tag ml-2 text-xs">+1</span>}
                    {g.ageGroup === 'child' && <span className="tag ml-2 text-xs">Child</span>}
                  </td>
                  <td className="px-4 py-2.5 hidden sm:table-cell" style={{ color: 'var(--color-text-muted)' }}>
                    {g.dietary || 'None'}
                  </td>
                  <td className="px-4 py-2.5"><RsvpBadge rsvp={g.rsvp} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── Venues ────────────────────────────────────────────────────────────────────
export function DemoVenuesPanel() {
  return (
    <div>
      <DemoHero image="/images/venue-types/beach.jpg" active="Venues" title="Find your" script="venue" />
      <div className="px-5 pb-5">
        <Tabs items={['Search Venues', 'My Shortlist (2)']} active="Search Venues" />
        <div className="flex gap-2 mb-3">
          <div className="input-field !rounded-full !py-2 text-xs flex-1" style={{ color: 'var(--color-text-muted)' }}>Stellenbosch</div>
          <span className="btn-primary !text-xs !px-4 !py-1.5">Search</span>
        </div>
        <Chips items={['Cape Town', 'Stellenbosch', 'Franschhoek', 'Durban', 'Winelands']} active="Stellenbosch" className="justify-start" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DEMO_VENUES.map((v) => (
            <div key={v.id} className="card p-0 overflow-hidden">
              <div className="relative h-24">
                <img src={v.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                <span className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.92)', color: 'var(--color-primary)' }}>
                  <Icon name="heart" size={14} filled={v.saved} />
                </span>
              </div>
              <div className="p-3">
                <p className="font-display font-semibold text-sm truncate" style={{ color: 'var(--color-heading)' }}>{v.name}</p>
                <p className="text-xs mb-1.5" style={{ color: 'var(--color-text-muted)' }}>{v.area} · {v.type}</p>
                <div className="flex justify-between items-center">
                  <Stars rating={v.rating} />
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{v.price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Suppliers ─────────────────────────────────────────────────────────────────
export function DemoSuppliersPanel() {
  return (
    <div>
      <DemoHero image="/images/articles/wedding-flowers-south-africa.jpg" active="Suppliers" title="Wedding" script="suppliers" />
      <div className="px-5 pb-5">
        <Tabs items={['Search', 'My Shortlist (2)']} active="Search" />
        <div className="flex gap-2 mb-4 overflow-hidden">
          {DEMO_SUPPLIER_CATEGORIES.map((c, i) => (
            <div
              key={c.label}
              className="relative shrink-0 w-20 h-14 rounded-xl overflow-hidden"
              style={{ border: i === 0 ? '2px solid var(--color-accent)' : '1px solid var(--color-border)' }}
            >
              <img src={c.image} alt="" loading="lazy" className="w-full h-full object-cover" />
              <span className="absolute inset-0 flex items-end justify-center pb-1 text-[10px] font-semibold text-white" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent 70%)' }}>
                {c.label}
              </span>
            </div>
          ))}
        </div>
        <div className="space-y-2.5">
          {DEMO_SUPPLIERS.map((s) => (
            <div key={s.id} className="card p-3 flex items-center gap-3">
              <img src={s.image} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-sm truncate" style={{ color: 'var(--color-heading)' }}>{s.name}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{s.speciality} · {s.area}</p>
                <Stars rating={s.rating} />
              </div>
              <span className={`${s.saved ? 'btn-primary' : 'btn-outline'} !text-[11px] !px-3 !py-1 shrink-0`}>
                {s.saved ? 'Saved' : 'Save'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Budget ────────────────────────────────────────────────────────────────────
export function DemoBudgetPanel() {
  const s = DEMO_STATS
  return (
    <div>
      <DemoHero image="/images/articles/best-wedding-season-south-africa.jpg" active="Budget" title="Wedding" script="budget" />
      <div className="px-5 pb-5">
        <div className="card p-4 mb-3">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>Total spent</span>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
              {demoMoney(s.totalSpent)} <span style={{ color: 'var(--color-text-muted)' }}>/ {demoMoney(s.budgetTotal)}</span>
            </span>
          </div>
          <ProgressBar value={s.budgetProgress} />
        </div>
        <div className="space-y-2.5">
          {DEMO_BUDGET.slice(0, 6).map((c) => {
            const pct = c.allocated ? Math.round((c.spent / c.allocated) * 100) : 0
            return (
              <div key={c.id} className="card p-3">
                <div className="flex justify-between items-center gap-3 mb-1.5">
                  <span className="text-sm font-medium flex items-center gap-2 min-w-0" style={{ color: 'var(--color-heading)' }}>
                    <span className="truncate">{c.category}</span>
                    {c.depositPaid && (
                      <span className="badge text-xs px-1.5 py-0.5 rounded-lg inline-flex items-center gap-1 shrink-0"
                        style={{ background: 'color-mix(in srgb, var(--color-success) 15%, transparent)', color: 'var(--color-success)' }}>
                        <Icon name="check" size={11} /> Deposit
                      </span>
                    )}
                  </span>
                  <span className="text-xs shrink-0 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                    {demoMoney(c.spent)} / {demoMoney(c.allocated)}
                  </span>
                </div>
                <ProgressBar value={pct} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Checklist ─────────────────────────────────────────────────────────────────
export function DemoChecklistPanel() {
  const s = DEMO_STATS
  return (
    <div>
      <DemoHero image="/images/suppliers/decor.jpg" active="Checklist" title="Wedding" script="checklist" />
      <div className="px-5 pb-5">
        <div className="flex justify-center mb-4">
          <span className="btn-primary !text-xs !px-4 !py-1.5">+ Custom Task</span>
        </div>
        <div className="card p-4 mb-3">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-semibold" style={{ color: 'var(--color-heading)' }}>Overall progress</span>
            <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{s.checklistDone} of {s.checklistTotal}</span>
          </div>
          <ProgressBar value={s.checklistProgress} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DEMO_CHECKLIST.map((phase) => (
            <div key={phase.phase} className="card p-4">
              <h4 className="font-display font-semibold text-sm mb-2.5" style={{ color: 'var(--color-heading)' }}>{phase.phase}</h4>
              <ul className="space-y-1.5">
                {phase.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 text-xs">
                    <span
                      className="w-4 h-4 rounded flex items-center justify-center shrink-0"
                      style={item.done
                        ? { background: 'var(--color-success)', color: '#fff' }
                        : { border: '1.5px solid var(--color-border)' }}
                    >
                      {item.done && <Icon name="check" size={11} />}
                    </span>
                    <span style={{ color: item.done ? 'var(--color-text-muted)' : 'var(--color-text)', textDecoration: item.done ? 'line-through' : 'none' }}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Seating ───────────────────────────────────────────────────────────────────
export function DemoSeatingPanel() {
  return (
    <div>
      <DemoHero
        image="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=70"
        active="Seating"
        title="Seating"
        script="planner"
      />
      <div className="px-5 pb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DEMO_TABLES.map((t) => {
            const seated = DEMO_GUESTS.filter((g) => g.tableId === t.id)
            return (
              <div key={t.id} className="card p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-display font-semibold text-sm flex items-center gap-2 min-w-0" style={{ color: 'var(--color-heading)' }}>
                    <Icon name="chair" size={15} className="shrink-0" style={{ color: 'var(--color-primary)' }} />
                    <span className="truncate">{t.name}</span>
                  </span>
                  <span className="text-xs shrink-0" style={{ color: 'var(--color-text-muted)' }}>{seated.length}/{t.capacity}</span>
                </div>
                <ul className="space-y-1.5">
                  {seated.map((g) => (
                    <li key={g.id} className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>
                      {g.name}
                    </li>
                  ))}
                  <li className="text-xs px-2.5 py-1.5 rounded-lg border border-dashed" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}>
                    Empty seat
                  </li>
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Ideas & mood board ────────────────────────────────────────────────────────
export function DemoIdeasPanel() {
  return (
    <div>
      <DemoHero image="/images/venue-types/wine-farm.jpg" active="Ideas" title="Ideas" script="board" />
      <div className="px-5 pb-5">
        <Tabs items={['Discover', 'My Board (6)']} active="My Board (6)" />
        <Chips items={['All', 'Ceremony', 'Flowers', 'Reception', 'Décor', 'Cake']} active="All" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {DEMO_IDEAS.map((idea) => (
            <div key={idea.id} className="card p-0 overflow-hidden">
              <img src={idea.image} alt={idea.title} loading="lazy" className="w-full object-cover" style={{ aspectRatio: '4 / 3' }} />
              <div className="p-2.5">
                <span className="tag text-xs">{idea.category}</span>
                <p className="text-xs mt-1.5 font-medium" style={{ color: 'var(--color-heading)' }}>{idea.title}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Notebook ──────────────────────────────────────────────────────────────────
export function DemoNotebookPanel() {
  const pages = ['Notes', 'To-Do', 'Inspiration', 'Questions']
  return (
    <div>
      <DemoHero image="/images/suppliers/florists.jpg" active="Notebook" title="Wedding" script="notebook" />
      <div className="px-5 pb-5">
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-border)', boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}>
          <div className="flex border-b" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
            {pages.map((name, i) => (
              <span
                key={name}
                className="pop-tab flex-1 text-center py-2 text-xs font-medium border-r last:border-r-0"
                style={{
                  borderColor: 'var(--color-border)',
                  background: i === 0 ? 'var(--color-card-bg)' : 'transparent',
                  color: i === 0 ? 'var(--color-accent)' : 'var(--color-text-muted)',
                  borderBottom: i === 0 ? '2px solid var(--color-accent)' : '2px solid transparent',
                }}
              >
                <span>{name}</span>
              </span>
            ))}
          </div>
          <div className="px-5 pt-3 pb-4" style={{ background: 'var(--color-card-bg)' }}>
            <p className="font-vibes text-3xl mb-1" style={{ color: 'var(--color-accent)' }}>Notes</p>
            <div
              style={{
                fontFamily: "'Caveat', cursive",
                fontSize: 19,
                lineHeight: '30px',
                color: 'var(--color-text)',
                backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 29px, color-mix(in srgb, var(--color-primary) 22%, transparent) 29px, color-mix(in srgb, var(--color-primary) 22%, transparent) 30px)',
              }}
            >
              {DEMO_NOTES.map((n) => <div key={n}>{n}</div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Themes ────────────────────────────────────────────────────────────────────
// The same little hero shown in each colour theme. The theme's variables are
// set on the wrapper, so every class inside picks them up.
export function DemoThemesPanel() {
  return (
    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
      {Object.values(THEMES).map((t) => (
        <div key={t.id} className="rounded-xl overflow-hidden" style={{ ...t.vars, background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
          <DemoHero image="/images/venue-types/garden.jpg" active="Dashboard" height={170}>
            <p className="hero-ink font-vibes text-3xl leading-tight">
              {DEMO_PARTNERS.partner1} &amp; {DEMO_PARTNERS.partner2}
            </p>
            <GoldRule color="var(--hero-gold)" className="my-1.5" />
            <span className="btn-primary !text-[11px] !px-4 !py-1 mt-1">Find Your Venue</span>
          </DemoHero>
          <div className="px-3 pb-3 flex items-center justify-between">
            <span className="font-display font-semibold text-sm" style={{ color: 'var(--color-heading)' }}>{t.name}</span>
            <span className="flex gap-1">
              <span className="w-4 h-4 rounded-full" style={{ background: t.preview.primary }} />
              <span className="w-4 h-4 rounded-full" style={{ background: t.preview.accent }} />
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
