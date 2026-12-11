import { useState, useRef, Fragment } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Invitations from './Invitations'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import GuestIllustration from '../components/illustrations/GuestIllustration'
import PageHero from '../components/PageHero'
import AdBanner from '../components/AdBanner'
import Modal from '../components/Modal'
import PageBackdrop from '../components/PageBackdrop'
import { useT, tx } from '../i18n/I18nContext'

const RSVP_OPTIONS = ['pending', 'confirmed', 'declined']
const RSVP_STYLES = {
  pending:   { bg: 'var(--color-warning)', text: '#fff' },
  confirmed: { bg: 'var(--color-success)', text: '#fff' },
  declined:  { bg: 'var(--color-danger)',  text: '#fff' },
}
const RSVP_LABELS = {
  pending:   { icon: 'hourglass', text: tx('Pending') },
  confirmed: { icon: 'check',     text: tx('Confirmed') },
  declined:  { icon: 'xCircle',   text: tx('Declined') },
}

// Stored values stay English; tx() only marks them so the label can be translated.
const DIETARY_OPTIONS = [tx('None'), tx('Vegetarian'), tx('Vegan'), tx('Halal'), tx('Kosher'), tx('Gluten-Free'), tx('Dairy-Free'), tx('Nut Allergy'), tx('Other')]

const SORT_OPTIONS = [
  { value: 'name',     label: tx('Name (A–Z)') },
  { value: 'rsvp',    label: tx('RSVP Status') },
  { value: 'table',   label: tx('Table Number') },
  { value: 'age',     label: tx('Age Group') },
  { value: 'group',   label: tx('Family / group') },
]

const NO_GROUP = '__none__'
const groupKey = (g) => (g.group || '').trim().toLowerCase()

const EMPTY_FORM = { name: '', email: '', phone: '', rsvp: 'pending', dietary: 'None', table: '', ageGroup: 'adult', group: '' }

// Parse pasted or uploaded rows into guest objects. Column order matches the
// CSV export: Name, Email, Phone, RSVP, Dietary, Table, Age Group, Group. Only Name is
// required; a single-column line is treated as just a name.
function parseGuests(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return []
  const first = lines[0].toLowerCase()
  const hasHeader = first.includes('name') && (first.includes('email') || first.includes('phone') || first.includes('rsvp') || first.includes('table'))
  const out = []
  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim())
    const name = cols[0]
    if (!name) continue
    const rsvpRaw = (cols[3] || '').toLowerCase()
    const rsvp = ['confirmed', 'declined', 'pending'].find((r) => rsvpRaw.includes(r)) || 'pending'
    const ageGroup = (cols[6] || '').toLowerCase().includes('child') ? 'child' : 'adult'
    out.push({
      name,
      email:   cols[1] || '',
      phone:   cols[2] || '',
      rsvp,
      dietary: cols[4] || 'None',
      table:   cols[5] || '',
      ageGroup,
      group:   cols[7] || '',
    })
  }
  return out
}

function exportCSV(guests) {
  const headers = ['Name', 'Email', 'Phone', 'RSVP', 'Dietary', 'Table', 'Age Group', 'Group']
  const rows = guests.map((g) => [g.name, g.email, g.phone, g.rsvp, g.dietary, g.table, g.ageGroup === 'child' ? 'Child (under 12)' : 'Adult', g.group || ''])
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c ?? ''}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'hitchedsa_guests.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export default function GuestList() {
  const { guests, setGuests, guestCount, confirmedCount, pendingCount, declinedCount, guestGroupsReady } = useApp()
  const t = useT()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [editId, setEditId] = useState(null)
  const [sortBy, setSortBy] = useState('name')
  const [filterRsvp, setFilterRsvp] = useState('all')
  const [params, setParams] = useSearchParams()
  const { rsvpAccess } = useAuth()
  const tab = rsvpAccess && params.get('tab') === 'rsvp' ? 'rsvp' : 'list'
  const setTab = (key) => setParams(key === 'rsvp' ? { tab: 'rsvp' } : {}, { replace: true })
  const [filterGroup, setFilterGroup] = useState('all')
  const [bulkGroup, setBulkGroup] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importText, setImportText] = useState('')
  const [importFileName, setImportFileName] = useState('')
  const formRef = useRef(null)

  const parsedImport = parseGuests(importText)

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => setImportText(String(reader.result || ''))
    reader.readAsText(file)
  }

  const doImport = () => {
    if (!parsedImport.length) return
    const ts = Date.now()
    setGuests((prev) => [...prev, ...parsedImport.map((g, i) => ({ ...g, id: `guest_${ts}_${i}` }))])
    setImportText('')
    setImportFileName('')
    setShowImport(false)
  }

  const closeImport = () => { setImportText(''); setImportFileName(''); setShowImport(false) }

  const adultsCount   = guests.filter((g) => g.ageGroup !== 'child').length
  const childrenCount = guests.filter((g) => g.ageGroup === 'child').length

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = tx('Name is required')
    return e
  }

  const handleSubmit = () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    if (editId) {
      setGuests((prev) => prev.map((g) => g.id === editId ? { ...g, ...form, group: form.group.trim(), id: editId } : g))
      setEditId(null)
    } else {
      setGuests((prev) => [...prev, { ...form, group: form.group.trim(), id: `guest_${Date.now()}` }])
    }
    setForm(EMPTY_FORM)
    setErrors({})
    setShowForm(false)
  }

  const startEdit = (guest) => {
    setForm({
      name: guest.name, email: guest.email, phone: guest.phone,
      rsvp: guest.rsvp, dietary: guest.dietary, table: guest.table || '',
      ageGroup: guest.ageGroup || 'adult',
      group: guest.group || '',
    })
    setEditId(guest.id)
    setShowForm(true)
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50)
  }

  const deleteGuest = (id) => setGuests((prev) => prev.filter((g) => g.id !== id))

  const toggleSelect  = (id) => setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id])
  const selectAll     = () => setSelectedIds(sortedFiltered.map((g) => g.id))
  const clearSelection = () => setSelectedIds([])
  const deleteSelected = () => { setGuests((prev) => prev.filter((g) => !selectedIds.includes(g.id))); setSelectedIds([]) }

  // Family / group names in use, spelled the way they were first typed.
  const groupNames = []
  const seenGroups = new Set()
  for (const g of guests) {
    const k = groupKey(g)
    if (k && !seenGroups.has(k)) { seenGroups.add(k); groupNames.push(g.group.trim()) }
  }
  groupNames.sort((a, b) => a.localeCompare(b))
  const hasUngrouped = guests.some((g) => !groupKey(g))

  const setGroupForSelected = () => {
    const name = bulkGroup.trim()
    setGuests((prev) => prev.map((g) => selectedIds.includes(g.id) ? { ...g, group: name } : g))
    setBulkGroup('')
  }

  const sortedFiltered = [...guests]
    .filter((g) => filterRsvp === 'all' || g.rsvp === filterRsvp)
    .filter((g) => filterGroup === 'all'
      || (filterGroup === NO_GROUP ? !groupKey(g) : groupKey(g) === filterGroup))
    .sort((a, b) => {
      if (sortBy === 'group') {
        // Families together (A to Z), people without a group last.
        const ga = groupKey(a), gb = groupKey(b)
        if (ga !== gb) {
          if (!ga) return 1
          if (!gb) return -1
          return ga.localeCompare(gb)
        }
        return a.name.localeCompare(b.name)
      }
      if (sortBy === 'name')  return a.name.localeCompare(b.name)
      if (sortBy === 'rsvp')  return a.rsvp.localeCompare(b.rsvp)
      if (sortBy === 'table') return (Number(a.table) || 0) - (Number(b.table) || 0)
      if (sortBy === 'age')   return (a.ageGroup || 'adult').localeCompare(b.ageGroup || 'adult')
      return 0
    })

  return (
    <>
    <PageBackdrop src="/images/articles/small-wedding-ideas-south-africa.jpg" />
    <PageHero image="/images/articles/small-wedding-ideas-south-africa.jpg" title={t('Guest')} script={t('list')} subtitle={t('Manage your wedding guests and RSVPs')} />
    {rsvpAccess && (
    <div className="max-w-6xl mx-auto px-4 mb-6 flex justify-center">
      <div role="tablist" className="menu-panel inline-flex gap-1 p-1.5">
        {[['list', 'users', t('Guest List')], ['rsvp', 'mail', t('Invitations & RSVP')]].map(([key, icon, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`menu-item px-4 py-2 text-sm font-semibold ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon name={icon} size={16} /> {label}
          </button>
        ))}
      </div>
    </div>
    )}
    {tab === 'rsvp' ? <Invitations embedded /> : (
    <div className="max-w-6xl mx-auto px-4 pb-8 animate-fade-in">
      <div ref={formRef} className="flex flex-wrap items-center justify-center gap-2 mb-6 scroll-mt-24">
          <button className="btn-outline text-sm inline-flex items-center gap-1.5" onClick={() => setShowImport(true)}>
            <Icon name="upload" size={16} /> {t('Import')}
          </button>
          <button className="btn-primary text-sm inline-flex items-center gap-1.5" onClick={() => { setShowForm((s) => !s); setEditId(null); setForm(EMPTY_FORM) }}>
            {showForm && !editId ? <><Icon name="close" size={16} /> {t('Close')}</> : <><Icon name="plus" size={16} /> {t('Add Guest')}</>}
          </button>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: t('Total'),     value: guestCount,     color: 'var(--color-primary)' },
          { label: t('Adults'),    value: adultsCount,    color: 'var(--color-accent)' },
          { label: t('Children'),  value: childrenCount,  color: 'var(--color-primary)' },
          { label: t('Confirmed'), value: confirmedCount, color: 'var(--color-success)' },
          { label: t('Pending'),   value: pendingCount,   color: 'var(--color-warning)' },
          { label: t('Declined'),  value: declinedCount,  color: 'var(--color-danger)' },
        ].map((s) => (
          <div key={s.label} className="card py-3 px-4 text-center">
            <div className="text-2xl font-bold font-display" style={{ color: s.color }}>{s.value}</div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <AdBanner slot="guests-mid" size="leaderboard" />

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card mb-6 animate-fade-in">
          <h2 className="font-display font-semibold mb-4" style={{ color: 'var(--color-accent)' }}>
            {editId ? t('Edit Guest') : t('Add New Guest')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label">{t('Full Name *')}</label>
              <input className="input-field" placeholder={t('e.g. Nandi Dlamini')} value={form.name}
                onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors((err) => ({ ...err, name: undefined })) }} />
              {errors.name && <p className="text-xs mt-1" style={{ color: 'var(--color-danger)' }}>{t(errors.name)}</p>}
            </div>
            <div>
              <label className="label">{t('Email')}</label>
              <input className="input-field" type="email" placeholder="email@example.com" value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Phone')}</label>
              <input className="input-field" placeholder="+27 ..." value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('RSVP Status')}</label>
              <select className="input-field" value={form.rsvp}
                onChange={(e) => setForm((f) => ({ ...f, rsvp: e.target.value }))}>
                {RSVP_OPTIONS.map((o) => <option key={o} value={o}>{t(RSVP_LABELS[o].text)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Age Group')}</label>
              <select className="input-field" value={form.ageGroup}
                onChange={(e) => setForm((f) => ({ ...f, ageGroup: e.target.value }))}>
                <option value="adult">{t('Adult')}</option>
                <option value="child">{t('Child (under 12)')}</option>
              </select>
            </div>
            <div>
              <label className="label">{t('Dietary Requirements')}</label>
              <select className="input-field" value={form.dietary}
                onChange={(e) => setForm((f) => ({ ...f, dietary: e.target.value }))}>
                {DIETARY_OPTIONS.map((o) => <option key={o} value={o}>{t(o)}</option>)}
              </select>
            </div>
            {guestGroupsReady && (
              <div>
                <label className="label">{t('Family / group')}</label>
                <input className="input-field" list="guest-groups" placeholder={t('e.g. Dlamini family')} value={form.group}
                  onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))} />
                <datalist id="guest-groups">
                  {groupNames.map((n) => <option key={n} value={n} />)}
                </datalist>
              </div>
            )}
            <div>
              <label className="label">{t('Table Number')}</label>
              <input className="input-field" type="number" placeholder={t('e.g. 5')} value={form.table}
                onChange={(e) => setForm((f) => ({ ...f, table: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button className="btn-outline" onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM) }}>{t('Cancel')}</button>
            <button className="btn-primary" onClick={handleSubmit}>{editId ? t('Update Guest') : t('Add Guest')}</button>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <div className="flex gap-2">
          {['all', ...RSVP_OPTIONS].map((r) => (
            <button key={r} onClick={() => setFilterRsvp(r)}
              className={`chip ${filterRsvp === r ? 'active' : ''}`}>
              {r === 'all' ? t('All') : <><Icon name={RSVP_LABELS[r].icon} size={13} /> {t(RSVP_LABELS[r].text)}</>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2 items-center flex-wrap">
          {guestGroupsReady && (groupNames.length > 0) && (
            <select
              className="input-field text-xs py-1.5 w-auto"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              aria-label={t('Show family or group')}
            >
              <option value="all">{t('All families / groups')}</option>
              {groupNames.map((n) => <option key={n} value={n.toLowerCase()}>{n}</option>)}
              {hasUngrouped && <option value={NO_GROUP}>{t('No group yet')}</option>}
            </select>
          )}
          <select
            className="input-field text-xs py-1.5 w-auto"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            {SORT_OPTIONS.filter((o) => o.value !== 'group' || guestGroupsReady).map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
          </select>
          <button
            className="btn-outline text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
            onClick={() => exportCSV(guests)}
          >
            <Icon name="download" size={14} /> {t('Export CSV')}
          </button>
        </div>
      </div>

      {/* Bulk actions */}
      {selectedIds.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-3 p-3 rounded-lg mb-4 text-sm"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <span style={{ color: 'var(--color-text)' }}>{t('{count} selected', { count: selectedIds.length })}</span>
          <button className="btn-ghost text-xs px-3 py-1" onClick={clearSelection}>{t('Clear')}</button>
          <button className="btn-ghost text-xs px-3 py-1" onClick={selectAll}>{t('Select All')}</button>
          {guestGroupsReady && (
            <span className="inline-flex items-center gap-1.5">
              <input
                className="input-field text-xs py-1 w-40"
                list="guest-groups-bulk"
                placeholder={t('Family / group')}
                value={bulkGroup}
                onChange={(e) => setBulkGroup(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setGroupForSelected()}
              />
              <datalist id="guest-groups-bulk">
                {groupNames.map((n) => <option key={n} value={n} />)}
              </datalist>
              <button className="btn-outline text-xs px-3 py-1.5 inline-flex items-center gap-1.5" onClick={setGroupForSelected}>
                <Icon name="users" size={14} /> {bulkGroup.trim() ? t('Set group') : t('Remove group')}
              </button>
            </span>
          )}
          <a
            href={`mailto:?subject=You're Invited!&body=We'd love you to join us on our special day. Please RSVP at: https://hitchedsa.co.za`}
            className="btn-outline text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
          >
            <Icon name="mail" size={14} /> {t('Send Evite')}
          </a>
          <button className="btn-danger text-xs px-3 py-1.5 ml-auto inline-flex items-center gap-1.5" onClick={deleteSelected}>
            <Icon name="trash" size={14} /> {t('Delete Selected')}
          </button>
        </div>
      )}

      {/* Table */}
      {guests.length === 0 ? (
        <div className="text-center py-16">
          <div className="flex justify-center mb-4"><GuestIllustration size={160} /></div>
          <p className="font-display text-xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>{t('No guests added yet')}</p>
          <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>{t('Start building your guest list!')}</p>
          <button className="btn-primary" onClick={() => setShowForm(true)}>{t('+ Add First Guest')}</button>
        </div>
      ) : sortedFiltered.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('No guests match this filter.')}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                <th className="py-3 px-4 text-left w-8">
                  <input type="checkbox" checked={selectedIds.length === sortedFiltered.length && sortedFiltered.length > 0}
                    onChange={(e) => e.target.checked ? selectAll() : clearSelection()}
                    style={{ accentColor: 'var(--color-primary)' }} />
                </th>
                <th className="py-3 px-4 text-left font-semibold" style={{ color: 'var(--color-text)' }}>{t('Name')}</th>
                <th className="py-3 px-4 text-left font-semibold hidden sm:table-cell" style={{ color: 'var(--color-text)' }}>{t('Contact')}</th>
                <th className="py-3 px-4 text-left font-semibold" style={{ color: 'var(--color-text)' }}>{t('RSVP')}</th>
                <th className="py-3 px-4 text-left font-semibold hidden md:table-cell" style={{ color: 'var(--color-text)' }}>{t('Age')}</th>
                <th className="py-3 px-4 text-left font-semibold hidden md:table-cell" style={{ color: 'var(--color-text)' }}>{t('Dietary')}</th>
                <th className="py-3 px-4 text-left font-semibold hidden lg:table-cell" style={{ color: 'var(--color-text)' }}>{t('Table')}</th>
                <th className="py-3 px-4 text-right font-semibold" style={{ color: 'var(--color-text)' }}>{t('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiltered.map((guest, i) => {
                const k = groupKey(guest)
                const startsGroup = sortBy === 'group' && guestGroupsReady && (i === 0 || groupKey(sortedFiltered[i - 1]) !== k)
                const members = startsGroup ? sortedFiltered.filter((g) => groupKey(g) === k) : []
                const confirmed = members.filter((g) => g.rsvp === 'confirmed').length
                return (
                <Fragment key={guest.id}>
                {startsGroup && (
                  <tr style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
                    <td colSpan={8} className="py-2 px-4">
                      <span className="inline-flex items-center gap-2 font-semibold text-sm" style={{ color: 'var(--color-heading)' }}>
                        <Icon name="users" size={15} style={{ color: 'var(--color-primary)' }} />
                        {k ? guest.group.trim() : t('No group yet')}
                        <span className="text-xs font-normal" style={{ color: 'var(--color-text-muted)' }}>
                          {members.length === 1
                            ? t('1 guest, {confirmed} confirmed', { confirmed })
                            : t('{count} guests, {confirmed} confirmed', { count: members.length, confirmed })}
                        </span>
                      </span>
                    </td>
                  </tr>
                )}
                <tr
                  style={{ borderBottom: '1px solid var(--color-border)', background: selectedIds.includes(guest.id) ? 'var(--color-surface)' : undefined }}
                >
                  <td className="py-2.5 px-4">
                    <input type="checkbox" checked={selectedIds.includes(guest.id)}
                      onChange={() => toggleSelect(guest.id)} style={{ accentColor: 'var(--color-primary)' }} />
                  </td>
                  <td className="py-2.5 px-4 font-medium" style={{ color: 'var(--color-text)' }}>
                    {guest.name}
                    {guestGroupsReady && guest.group && sortBy !== 'group' && (
                      <div className="text-xs font-normal inline-flex items-center gap-1 mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                        <Icon name="users" size={12} /> {guest.group}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 hidden sm:table-cell">
                    <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{guest.email}</div>
                    <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{guest.phone}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className="badge text-xs px-2 py-0.5"
                      style={{ background: RSVP_STYLES[guest.rsvp]?.bg, color: RSVP_STYLES[guest.rsvp]?.text }}
                    >
                      {RSVP_LABELS[guest.rsvp] ? t(RSVP_LABELS[guest.rsvp].text) : guest.rsvp}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 hidden md:table-cell">
                    <span className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                      <Icon name="user" size={13} /> {guest.ageGroup === 'child' ? t('Child') : t('Adult')}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 hidden md:table-cell">
                    <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{t(guest.dietary || 'None')}</span>
                  </td>
                  <td className="py-2.5 px-4 hidden lg:table-cell">
                    <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{guest.table || '–'}</span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button onClick={() => startEdit(guest)} className="btn-ghost text-xs px-2 py-1 mr-1">{t('Edit')}</button>
                    <button onClick={() => deleteGuest(guest.id)} className="text-xs px-2 py-1 rounded inline-flex items-center" style={{ color: 'var(--color-danger)' }}><Icon name="close" size={14} /></button>
                  </td>
                </tr>
                </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Import Guests Modal */}
      <Modal open={showImport} onClose={closeImport} title={t('Import Guests')} maxWidth="max-w-lg">
        <div className="space-y-4">
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            {t('Add many guests at once. Upload a CSV file or paste rows below, one guest per line.')}
          </p>

          <div
            className="text-xs p-3 rounded-lg"
            style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}
          >
            <p className="font-semibold mb-1" style={{ color: 'var(--color-text)' }}>{t('Format (only the name is required):')}</p>
            <code style={{ color: 'var(--color-text)' }}>Name, Email, Phone, RSVP, Dietary, Table, Age Group, Group</code>
            <p className="mt-2">{t('Example:')}</p>
            <code style={{ color: 'var(--color-text)' }}>Nandi Dlamini, nandi@mail.com, 082 123 4567, confirmed, Vegetarian, 5, adult</code>
            <p className="mt-2">{t('A file exported from HitchedSA works as-is. RSVP accepts pending, confirmed or declined. Age Group accepts adult or child. Group is the family name, for example Dlamini family.')}</p>
          </div>

          <div>
            <label className="label">{t('Upload CSV file')}</label>
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={handleImportFile}
              className="text-sm w-full"
              style={{ color: 'var(--color-text-muted)' }}
            />
            {importFileName && (
              <p className="text-xs mt-1" style={{ color: 'var(--color-success)' }}>{t('Loaded: {name}', { name: importFileName })}</p>
            )}
          </div>

          <div>
            <label className="label">{t('Or paste rows')}</label>
            <textarea
              className="input-field text-sm"
              rows={6}
              placeholder={'Nandi Dlamini, nandi@mail.com, 082 123 4567, confirmed\nSipho Khumalo\nAisha Patel, aisha@mail.com, , pending, Halal, 3, adult'}
              value={importText}
              onChange={(e) => { setImportText(e.target.value); setImportFileName('') }}
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <span className="text-sm mr-auto" style={{ color: parsedImport.length ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
              {parsedImport.length > 0
                ? (parsedImport.length === 1
                  ? t('1 guest ready to import')
                  : t('{count} guests ready to import', { count: parsedImport.length }))
                : t('No valid rows yet')}
            </span>
            <button className="btn-outline" onClick={closeImport}>{t('Cancel')}</button>
            <button className="btn-primary" onClick={doImport} disabled={!parsedImport.length}>
              {t('Import {count}', { count: parsedImport.length || '' })}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    )}
    </>
  )
}