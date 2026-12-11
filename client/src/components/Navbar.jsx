import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import Icon from './Icon'
import LogoRingIllustration from './illustrations/LogoRingIllustration'
import LanguagePicker from './LanguagePicker'
import { useT, useLang, tx } from '../i18n/I18nContext'

const NAV_ITEMS = [
  { path: '/dashboard', label: tx('Dashboard') },
  { path: '/wedding',   label: tx('My Wedding') },
  { path: '/guests',    label: tx('Guests')    },
  { path: '/seating',   label: tx('Seating')   },
  { path: '/venues',    label: tx('Venues')    },
  { path: '/suppliers', label: tx('Suppliers') },
  { path: '/ideas',     label: tx('Ideas')     },
  { path: '/notebook',  label: tx('Notebook')  },
  { path: '/budget',    label: tx('Budget')    },
  { path: '/checklist', label: tx('Checklist') },
  { path: '/settings',  label: tx('Settings')  },
]

// These pages open with a full-bleed photo hero (PageHero) under the navbar,
// so the navbar starts transparent. All other pages get a solid navbar.
const HERO_PATHS = [
  '/dashboard', '/wedding', '/guests', '/seating', '/venues', '/suppliers',
  '/ideas', '/notebook', '/budget', '/checklist', '/settings', '/invitations',
]

export default function Navbar() {
  const { partners } = useApp()
  const { isAdmin } = useAuth()
  const location = useLocation()
  const t = useT()
  const { lang } = useLang()
  // Translated labels run longer than English, so other languages switch to
  // the hamburger menu one breakpoint earlier to avoid an overflowing bar.
  const wide = lang === 'en'
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const isHeroPage = HERO_PATHS.includes(location.pathname)

  // On hero pages: transparent until scrolled past 40px.
  // On all other pages: always solid - text starts dark immediately.
  const isSolid = !isHeroPage || scrolled

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll() // Evaluate on mount in case page loaded mid-scroll
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Re-evaluate scroll state instantly on route change
  useEffect(() => {
    setScrolled(window.scrollY > 40)
    setMenuOpen(false)
  }, [location.pathname])

  const partnerLabel =
    partners.partner1 && partners.partner2
      ? `${partners.partner1} & ${partners.partner2}`
      : null

  // ── Style tokens ──────────────────────────────────────────────────
  // Solid state  → white background, dark charcoal text, accent logo
  // Transparent  → no background, white text (readable over dark hero overlay)

  const navStyle = isSolid
    ? {
        background: 'var(--color-card-bg)',          // always white/off-white
        boxShadow: '0 1px 20px rgba(0,0,0,0.08)',
        borderBottom: '1px solid var(--color-border)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        transition: 'background 0.3s ease, box-shadow 0.3s ease',
      }
    : {
        background: 'transparent',
        boxShadow: 'none',
        borderBottom: 'none',
        transition: 'background 0.3s ease, box-shadow 0.3s ease',
      }

  // Link text: solid → dark charcoal; transparent → white
  const linkColor  = isSolid ? '#2d2d2d' : '#ffffff'
  const linkOpacity = isSolid ? 1 : 0.9

  // Active underline tab. On solid nav the active item is primary-coloured
  // text + primary underline. On the transparent hero the text stays white
  // (readable over the dark overlay) and the underline uses the gold accent.
  const activeTextColor = isSolid ? 'var(--color-primary)' : '#ffffff'
  const activeUnderline = isSolid ? 'var(--color-primary)' : 'var(--color-accent)'

  // Logo (Great Vibes): solid → theme accent (gold / rose gold); transparent → white
  const logoColor     = isSolid ? 'var(--color-accent)' : '#ffffff'
  const logoShadow    = isSolid ? 'none' : '0 1px 8px rgba(0,0,0,0.35)'

  // Partner subtext: solid → readable mid-grey; transparent → soft white
  const partnerColor  = isSolid ? '#555555' : 'rgba(255,255,255,0.78)'

  // Hamburger lines
  const burgerColor   = isSolid ? '#2d2d2d' : '#ffffff'

  return (
    <nav className="fixed top-0 left-0 right-0 z-50" style={navStyle}>
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ──────────────────────────────────────────────── */}
          <NavLink to="/dashboard" className="flex items-center gap-2 shrink-0">
            <LogoRingIllustration size={28} color={logoColor} />
            <div className="leading-none">
              <span
                className="font-vibes text-3xl leading-none"
                style={{ color: logoColor, textShadow: logoShadow }}
              >
                HitchedSA
              </span>
              {partnerLabel && (
                <div
                  className="text-xs leading-none mt-0.5 font-medium"
                  style={{ color: partnerColor }}
                >
                  {partnerLabel}
                </div>
              )}
            </div>
          </NavLink>

          {/* ── Desktop nav links (underline tabs) ────────────────── */}
          <div className={`${wide ? 'hidden xl:flex' : 'hidden 2xl:flex'} items-center gap-0.5`}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className="nav-tab !px-2.5"
                style={({ isActive }) =>
                  isActive
                    ? { color: activeTextColor, borderBottomColor: activeUnderline, fontWeight: 600 }
                    : { color: linkColor, opacity: linkOpacity }
                }
              >
                {t(item.label)}
              </NavLink>
            ))}

            {/* Admin switch: only rendered for the owner account. Always the
                gold accent so it reads as a distinct control, same tab shape. */}
            {isAdmin && (
              <NavLink
                to="/admin"
                className="nav-tab !px-2.5 ml-1 inline-flex items-center gap-1.5 font-semibold"
                style={({ isActive }) => ({
                  color: 'var(--color-accent)',
                  borderBottomColor: isActive ? 'var(--color-accent)' : 'transparent',
                })}
              >
                <Icon name="sparkles" size={15} /> Admin
              </NavLink>
            )}
            <span className="ml-1"><LanguagePicker compact color={linkColor} /></span>
          </div>

          {/* ── Mobile hamburger ──────────────────────────────────── */}
          <div className={`${wide ? 'xl:hidden' : '2xl:hidden'} flex items-center gap-1`}>
          <LanguagePicker compact color={burgerColor} />
          <button
            className="flex flex-col gap-1.5 p-2 rounded-xl"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={t('Toggle menu')}
          >
            <span
              className={`block w-6 h-0.5 rounded-full transition-all duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`}
              style={{ background: burgerColor }}
            />
            <span
              className={`block w-6 h-0.5 rounded-full transition-opacity duration-200 ${menuOpen ? 'opacity-0' : ''}`}
              style={{ background: burgerColor }}
            />
            <span
              className={`block w-6 h-0.5 rounded-full transition-all duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`}
              style={{ background: burgerColor }}
            />
          </button>
          </div>
        </div>

        {/* ── Mobile dropdown menu: frosted theme panel ─────────── */}
        {menuOpen && (
          <div
            className={`${wide ? 'xl:hidden' : '2xl:hidden'} menu-panel mb-3 p-2 animate-fade-in max-h-[calc(100vh-5rem)] overflow-y-auto`}
          >
            <div className="grid sm:grid-cols-2 gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `menu-item px-4 py-2.5 text-sm ${isActive ? 'active' : ''}`}
                >
                  {t(item.label)}
                </NavLink>
              ))}

              {/* Admin switch (mobile): only rendered for the owner account. */}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `menu-item px-4 py-2.5 text-sm ${isActive ? 'active' : 'accent'}`}
                >
                  <Icon name="sparkles" size={15} /> Admin
                </NavLink>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
