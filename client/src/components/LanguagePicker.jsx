import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useLang, useT } from '../i18n/I18nContext'

// Language dropdown for the signed-in planner. Language names are always shown
// in their own language (isiZulu, Afrikaans...) so anyone can find theirs.
// compact: small globe + code for the navbar, opening a themed menu panel;
// otherwise a full labelled select.
export default function LanguagePicker({ compact = false, color }) {
  const { lang, setLang, languages } = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (compact) {
    return (
      <div ref={boxRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={t('Language')}
          title={t('Language')}
          className="nav-tab inline-flex items-center gap-1 !px-2 py-1 !rounded-lg text-xs font-semibold uppercase"
          style={{ color, borderBottomColor: 'transparent' }}
        >
          <Icon name="globe" size={15} />
          <span>{lang}</span>
        </button>

        {open && (
          <ul
            role="listbox"
            aria-label={t('Language')}
            className="menu-panel absolute right-0 mt-2 w-48 p-1.5 z-50 animate-fade-in"
          >
            {languages.map((l) => {
              const active = l.code === lang
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => { setLang(l.code); setOpen(false) }}
                    className={`menu-item px-3 py-2 text-sm ${active ? 'active' : ''}`}
                  >
                    <span className="flex-1">{l.name}</span>
                    <span className="text-[0.65rem] uppercase tracking-wide opacity-60">{l.code}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  return (
    <select
      aria-label={t('Language')}
      value={lang}
      onChange={(e) => setLang(e.target.value)}
      className="input-field text-sm max-w-xs"
    >
      {languages.map((l) => (
        <option key={l.code} value={l.code}>{l.name}</option>
      ))}
    </select>
  )
}
