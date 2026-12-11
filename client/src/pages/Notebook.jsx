import { useState, useEffect, useRef } from 'react'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import AdBanner from '../components/AdBanner'
import PageBackdrop from '../components/PageBackdrop'
import PageHero from '../components/PageHero'
import { useT, tx } from '../i18n/I18nContext'

const LS_FONT = 'hitchedsa_notebook_font'
const PAGES = [tx('Notes'), tx('To-Do'), tx('Inspiration'), tx('Questions')]

// Ruled-line height. The text line-height matches this so writing sits
// in the gap above each rule, not on top of it.
const LINE_H = 34

const FONTS = [
  { id: 'serif', label: tx('Classic Serif'), stack: '"Georgia", "Times New Roman", serif' },
  { id: 'hand',  label: tx('Handwriting'), stack: '"Segoe Script", "Bradley Hand", "Comic Sans MS", cursive' },
  { id: 'sans',  label: tx('Modern Sans'), stack: 'system-ui, "Segoe UI", Roboto, sans-serif' },
  { id: 'mono',  label: tx('Typewriter'), stack: '"Courier New", Courier, monospace' },
]

function loadFont() {
  try { return localStorage.getItem(LS_FONT) || 'serif' } catch { return 'serif' }
}

export default function Notebook() {
  // Pages are saved to the account (see AppContext), so they show on every
  // device. The font is a per-device preference and stays in this browser.
  const { partners, notebook, setNotebook, syncStatus, notebookInCloud, readOnly } = useApp()
  const pages = notebook && typeof notebook === 'object' ? notebook : {}
  const [activePage, setActivePage] = useState(0)
  const [typing, setTyping] = useState(false)
  const [fontId, setFontId] = useState(loadFont)
  const saveTimer = useRef(null)
  const t = useT()

  const fontStack = (FONTS.find((f) => f.id === fontId) || FONTS[0]).stack

  const changeFont = (id) => {
    setFontId(id)
    try { localStorage.setItem(LS_FONT, id) } catch {}
  }

  const coupleLabel =
    partners.partner1 && partners.partner2
      ? `${partners.partner1} & ${partners.partner2}`
      : t('Our Wedding')

  const handleChange = (text) => {
    setNotebook((prev) => ({ ...(prev || {}), [activePage]: text }))
    setTyping(true)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => setTyping(false), 1200)
  }

  const saved = !typing && syncStatus !== 'saving'

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  return (
    <>
    <PageBackdrop src="/images/suppliers/florists.jpg" />
    <PageHero image="/images/suppliers/florists.jpg" title={t('Wedding')} script={t('notebook')} subtitle={t('Your private space for wedding notes, ideas and reminders')} />
    <div className="max-w-4xl mx-auto px-4 pb-8 animate-fade-in">

      <AdBanner size="leaderboard" className="mb-6" />

      {/* Book wrapper */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          boxShadow: '0 12px 48px rgba(0,0,0,0.18), -4px 0 0 0 var(--color-accent)',
        }}
      >
        {/* Book header / cover strip */}
        <div
          className="flex items-center justify-between px-6 py-3"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
        >
          <span className="font-vibes text-2xl">{coupleLabel} · {t('Wedding Notebook')}</span>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.22)' }}
          >
            {saved ? <span className="inline-flex items-center gap-1"><Icon name="check" size={12} /> {t('Saved')}</span> : t('…saving')}
          </span>
        </div>

        {/* Page tabs row */}
        <div
          className="flex gap-0 border-b"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          {PAGES.map((name, i) => (
            <button
              key={i}
              onClick={() => setActivePage(i)}
              className="pop-tab flex-1 py-2.5 text-sm font-medium border-r last:border-r-0"
              style={{
                borderColor: 'var(--color-border)',
                background: activePage === i ? 'var(--color-card-bg)' : 'transparent',
                color: activePage === i ? 'var(--color-accent)' : 'var(--color-text-muted)',
                borderBottom: activePage === i ? `2px solid var(--color-accent)` : '2px solid transparent',
              }}
            >
              <span>{t(name)}</span>
            </button>
          ))}
        </div>

        {/* Font picker row */}
        <div
          className="flex items-center justify-end gap-2 px-4 py-2 border-b"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <label className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>{t('Font')}</label>
          <select
            className="input-field text-xs py-1 w-auto"
            value={fontId}
            onChange={(e) => changeFont(e.target.value)}
          >
            {FONTS.map((f) => <option key={f.id} value={f.id}>{t(f.label)}</option>)}
          </select>
        </div>

        {/* Writing area */}
        <div style={{ background: 'var(--color-card-bg)' }}>
          {/* Page section header */}
          <div
            className="flex items-center gap-3 px-6 pt-5 pb-2 border-b"
            style={{ borderColor: 'rgba(230,179,179,0.5)' }}
          >
            <span className="font-vibes text-3xl" style={{ color: 'var(--color-accent)', lineHeight: 1 }}>
              {t(PAGES[activePage])}
            </span>
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {t('page {page} of {total}', { page: activePage + 1, total: PAGES.length })}
            </span>
          </div>

          {/* Text area - lined. Rules live on the textarea so they always
              line up with the text; writing rests in the gap above each rule. */}
          <textarea
            className="w-full focus:outline-none resize-none"
            style={{
              background: 'transparent',
              backgroundImage: `
                linear-gradient(90deg, transparent 55px, rgba(230,179,179,0.4) 55px, rgba(230,179,179,0.4) 57px, transparent 57px),
                repeating-linear-gradient(
                  transparent 0,
                  transparent ${LINE_H - 1}px,
                  var(--color-border) ${LINE_H - 1}px,
                  var(--color-border) ${LINE_H}px
                )
              `,
              backgroundPositionY: '12px',
              color: 'var(--color-text)',
              lineHeight: `${LINE_H}px`,
              paddingTop: '12px',
              paddingLeft: '70px',
              paddingRight: '32px',
              paddingBottom: '24px',
              minHeight: '510px',
              fontFamily: fontStack,
              fontSize: '15px',
              caretColor: 'var(--color-primary)',
            }}
            placeholder={t('Start writing your {page} here…', { page: t(PAGES[activePage]).toLowerCase() })}
            value={pages[activePage] || ''}
            onChange={(e) => handleChange(e.target.value)}
            readOnly={readOnly}
          />
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-6 py-2.5 border-t text-xs"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          <span>{t('{count} characters', { count: (pages[activePage] || '').length })}</span>
          <span>{notebookInCloud ? t('Saved to your account') : t('Saved in this browser')}</span>
        </div>
      </div>

      <p className="text-xs text-center mt-4" style={{ color: 'var(--color-text-muted)' }}>
        {readOnly
          ? t('You are viewing this notebook. Only its owners can make changes.')
          : notebookInCloud
            ? t('Your notebook saves automatically and shows on every device you sign in on.')
            : t('Your notebook saves automatically in this browser.')}
      </p>
    </div>
    </>
  )
}