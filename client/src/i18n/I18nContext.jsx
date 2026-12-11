// Language support for the signed-in planner.
//
// How it works:
// - The English text itself is the key: t('Guest List') looks up 'Guest List' in
//   the chosen language's dictionary and falls back to the English text when a
//   translation is missing, so the UI can never show a blank or a raw key.
// - Placeholders use braces: t('{count} guests', { count: 12 }).
// - tx('...') marks a string for translation without translating it, for text
//   that lives in constants or saved starter data (checklist tasks, budget
//   categories). Render it later with t(value).
// - Public pages are wrapped in <EnglishOnly>, so they always stay in English.
// - The choice is stored on the device only (localStorage). Nothing is written
//   to the database, and saved wedding data is never changed by a language.
// - Dictionaries are loaded on demand, so English users download none of them.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const LANGUAGES = [
  { code: 'en',  name: 'English' },
  { code: 'af',  name: 'Afrikaans' },
  { code: 'zu',  name: 'isiZulu' },
  { code: 'xh',  name: 'isiXhosa' },
  { code: 'nso', name: 'Sepedi' },
  { code: 'tn',  name: 'Setswana' },
  { code: 'st',  name: 'Sesotho' },
  { code: 'ts',  name: 'Xitsonga' },
  { code: 'ss',  name: 'siSwati' },
  { code: 've',  name: 'Tshivenda' },
  { code: 'nr',  name: 'isiNdebele' },
]

const LOADERS = {
  af:  () => import('./locales/af.json'),
  zu:  () => import('./locales/zu.json'),
  xh:  () => import('./locales/xh.json'),
  nso: () => import('./locales/nso.json'),
  tn:  () => import('./locales/tn.json'),
  st:  () => import('./locales/st.json'),
  ts:  () => import('./locales/ts.json'),
  ss:  () => import('./locales/ss.json'),
  ve:  () => import('./locales/ve.json'),
  nr:  () => import('./locales/nr.json'),
}

const LS_KEY = 'hitchedsa_lang'

// Marks a string for extraction. Returns it unchanged.
export const tx = (s) => s

function fill(text, vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m))
}

function makeT(dict) {
  return (text, vars) => {
    if (typeof text !== 'string' || !text) return text
    const hit = dict && dict[text]
    return fill(typeof hit === 'string' && hit ? hit : text, vars)
  }
}

const englishT = makeT(null)

// Default value: English, no-op setter. Used during prerendering and anywhere
// outside the provider, so shared components render English safely.
const I18nContext = createContext({ lang: 'en', setLang: () => {}, t: englishT })

function readStoredLang() {
  try {
    const v = localStorage.getItem(LS_KEY)
    return LANGUAGES.some((l) => l.code === v) ? v : 'en'
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang)
  const [dict, setDict] = useState(null)

  useEffect(() => {
    let cancelled = false
    if (lang === 'en' || !LOADERS[lang]) {
      setDict(null)
      return
    }
    LOADERS[lang]()
      .then((m) => { if (!cancelled) setDict(m.default || m) })
      .catch(() => { if (!cancelled) setDict(null) }) // offline: stay in English
    return () => { cancelled = true }
  }, [lang])

  const setLang = useCallback((code) => {
    if (!LANGUAGES.some((l) => l.code === code)) return
    try { localStorage.setItem(LS_KEY, code) } catch { /* private mode */ }
    setLangState(code)
  }, [])

  const value = useMemo(() => ({ lang, setLang, t: makeT(dict) }), [lang, setLang, dict])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// Keeps everything inside it in English (public pages).
export function EnglishOnly({ children }) {
  const { setLang } = useContext(I18nContext)
  const value = useMemo(() => ({ lang: 'en', setLang, t: englishT }), [setLang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useT() {
  return useContext(I18nContext).t
}

export function useLang() {
  const { lang, setLang } = useContext(I18nContext)
  return { lang, setLang, languages: LANGUAGES }
}
