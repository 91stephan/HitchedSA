import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import ThemePreviewCard from '../components/ThemePreviewCard'
import Modal from '../components/Modal'
import FloralDivider from '../components/FloralDivider'
import PageHero from '../components/PageHero'
import PageBackdrop from '../components/PageBackdrop'
import PartnerSharing from '../components/PartnerSharing'

export default function Settings() {
  const {
    partners, setPartners, weddingDate, setWeddingDate, clearAllData,
    guests, budget, budgetTotal, checklist, ideas, venueShortlist, supplierShortlist,
    venueLocation, readOnly, notebook, seating, shortlistNotes, shortlistRatings,
  } = useApp()
  const { themeId, applyTheme, themes } = useTheme()
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  // Download all planning data as a single JSON backup file. Lets couples keep a
  // copy or move between devices, and is a safety net before "Clear All Data".
  const exportData = () => {
    const backup = {
      app: 'HitchedSA',
      version: 2,
      exportedAt: new Date().toISOString(),
      account: user?.email || null,
      partners,
      weddingDate,
      venueLocation,
      theme: themeId,
      budgetTotal,
      guests,
      budget,
      checklist,
      ideas,
      venueShortlist,
      supplierShortlist,
      seating,
      notebook,
      shortlistNotes,
      shortlistRatings,
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const stamp = new Date().toISOString().slice(0, 10)
    const a = document.createElement('a')
    a.href = url
    a.download = `hitchedsa-backup-${stamp}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const [partner1, setPartner1] = useState(partners.partner1)
  const [partner2, setPartner2] = useState(partners.partner2)
  const [dateInput, setDateInput] = useState(weddingDate || '')
  const [savedNames, setSavedNames] = useState(false)
  const [savedDate, setSavedDate] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const saveNames = () => {
    setPartners({ partner1: partner1.trim(), partner2: partner2.trim() })
    setSavedNames(true)
    setTimeout(() => setSavedNames(false), 2000)
  }

  const saveDate = () => {
    setWeddingDate(dateInput || null)
    setSavedDate(true)
    setTimeout(() => setSavedDate(false), 2000)
  }

  const clearDate = () => {
    setDateInput('')
    setWeddingDate(null)
    setSavedDate(true)
    setTimeout(() => setSavedDate(false), 2000)
  }

  return (
    <>
    <PageBackdrop src="/images/venue-types/heritage.jpg" />
    <PageHero image="/images/venue-types/heritage.jpg" title="Your" script="settings" subtitle="Customise your HitchedSA experience" />
    <div className="max-w-3xl mx-auto px-4 pb-8 animate-fade-in">

      {/* Theme Switcher */}
      <div className="card mb-6">
        <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--color-accent)' }}>
          Wedding Theme
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Selecting a theme instantly updates the entire app.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.values(themes).map((t) => (
            <ThemePreviewCard
              key={t.id}
              theme={t}
              selected={themeId === t.id}
              onClick={() => applyTheme(t.id)}
            />
          ))}
        </div>
      </div>

      <PartnerSharing />

      {/* Your own wedding details. Hidden while viewing a partner's wedding,
          which is view only. */}
      {!readOnly && (<>
      {/* Partner Names */}
      <div className="card mb-6">
        <h2 className="font-display text-lg font-semibold mb-4" style={{ color: 'var(--color-accent)' }}>
          Partner Names
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Partner 1</label>
            <input
              className="input-field"
              value={partner1}
              onChange={(e) => setPartner1(e.target.value)}
              placeholder="Partner 1 name"
            />
          </div>
          <div>
            <label className="label">Partner 2</label>
            <input
              className="input-field"
              value={partner2}
              onChange={(e) => setPartner2(e.target.value)}
              placeholder="Partner 2 name"
            />
          </div>
        </div>
        <button className="btn-primary text-sm inline-flex items-center gap-1.5" onClick={saveNames}>
          {savedNames ? <><Icon name="check" size={16} /> Saved!</> : 'Save Names'}
        </button>
      </div>

      {/* Wedding Date */}
      <div className="card mb-6">
        <h2 className="font-display text-lg font-semibold mb-4" style={{ color: 'var(--color-accent)' }}>
          Wedding Date
        </h2>
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {weddingDate
            ? `Currently set to: ${new Date(weddingDate).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
            : 'No date set. Setting a date enables the countdown clock and date-based checklist.'}
        </p>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-48">
            <label className="label">Wedding Date</label>
            <input
              type="date"
              className="input-field"
              value={dateInput}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setDateInput(e.target.value)}
            />
          </div>
          <button className="btn-primary text-sm inline-flex items-center gap-1.5" onClick={saveDate}>
            {savedDate ? <><Icon name="check" size={16} /> Saved!</> : 'Save Date'}
          </button>
          {weddingDate && (
            <button className="btn-ghost text-sm" onClick={clearDate}>
              Clear Date
            </button>
          )}
        </div>
      </div>

      <FloralDivider />

      {/* Backup */}
      <div className="card p-5 mb-6">
        <h2 className="font-display text-lg font-semibold mb-2" style={{ color: 'var(--color-accent)' }}>
          Backup Your Plan
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Download a copy of everything: guests, budget, checklist, ideas, venue and supplier
          shortlists, seating plan, notebook, your venue location, theme, partner names and date.
          Keep it safe or use it to move between devices.
        </p>
        <button className="btn-outline text-sm inline-flex items-center gap-1.5" onClick={exportData}>
          <Icon name="download" size={16} /> Download My Plan (JSON)
        </button>
      </div>

      <FloralDivider />

      {/* Data Management */}
      <div
        className="card p-5"
        style={{ border: '2px solid var(--color-danger)', background: `color-mix(in srgb, var(--color-card-bg) 95%, var(--color-danger))` }}
      >
        <h2 className="font-display text-lg font-semibold mb-2" style={{ color: 'var(--color-danger)' }}>
          Danger Zone
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Clearing all data permanently removes your guests, budget, ideas, checklists, and settings from this device. This cannot be undone.
        </p>
        <button className="btn-danger inline-flex items-center gap-1.5" onClick={() => setShowClearConfirm(true)}>
          <Icon name="trash" size={16} /> Clear All Data
        </button>
      </div>

      {/* Confirm Clear Modal */}
      <Modal open={showClearConfirm} onClose={() => setShowClearConfirm(false)} title="Clear All Data?">
        <div className="text-center">
          <div className="flex justify-center mb-4"><Icon name="warning" size={32} style={{ color: 'var(--color-danger)', opacity: 0.7 }} /></div>
          <p className="text-sm mb-2" style={{ color: 'var(--color-text)' }}>
            This will permanently delete all your wedding planning data including:
          </p>
          <ul className="text-sm mb-6 space-y-1" style={{ color: 'var(--color-text-muted)' }}>
            <li>• All guests and RSVPs</li>
            <li>• Budget entries</li>
            <li>• Ideas board</li>
            <li>• Checklist progress</li>
            <li>• Venue and supplier shortlists</li>
            <li>• Partner names and wedding date</li>
          </ul>
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => setShowClearConfirm(false)}>
              Cancel
            </button>
            <button className="btn-danger flex-1" onClick={clearAllData}>
              Yes, Clear Everything
            </button>
          </div>
        </div>
      </Modal>
      </>)}

      {/* Account */}
      <div className="card mb-6">
        <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--color-accent)' }}>
          Account
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Signed in as <strong>{user?.email}</strong>
        </p>
        <button className="btn-outline text-sm" onClick={handleSignOut}>
          Sign Out
        </button>
      </div>

      {/* App Info */}
      <div className="text-center mt-6">
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          HitchedSA v0.2.0 · Data synced securely to the cloud
        </p>
      </div>
    </div>
    </>
  )
}
