import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LogoRingIllustration from './illustrations/LogoRingIllustration'
import Icon from './Icon'
import BackToTop from './BackToTop'
import { EnglishOnly } from '../i18n/I18nContext'
import { PROVINCE_LIST } from '../content/provinces'
import { ARTICLE_LIST } from '../content/articles'

const GUIDE_LINKS = [
  { to: '/wedding-guide', label: 'Wedding Planning Guide', desc: 'Timelines, budgets and SA advice' },
  { to: '/wedding-venues-guide', label: 'Venues Guide', desc: 'Regions, price guides and booking tips' },
  { to: '/articles', label: 'Guides & Articles', desc: 'Costs, seasons, traditions and more' },
]

function PublicNavbar() {
  const { user } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // Every public page opens with a photo hero (PageHero), so the navbar sits
  // transparent over it with white text, then turns solid once scrolled, the
  // same way the planner navbar behaves.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMobileOpen(false)
    setScrolled(window.scrollY > 40)
  }, [location.pathname])

  const isSolid = scrolled || mobileOpen
  const linkColor = isSolid ? '#2d2d2d' : '#ffffff'
  const logoColor = isSolid ? 'var(--color-accent)' : '#ffffff'
  const linkStyle = { color: linkColor, opacity: isSolid ? 1 : 0.9 }
  const isActive = (to) => location.pathname === to || location.pathname.startsWith(to + '/')
  const tabStyle = (to) =>
    isActive(to)
      ? { color: isSolid ? 'var(--color-primary)' : '#ffffff', borderBottomColor: isSolid ? 'var(--color-primary)' : 'var(--color-accent)', fontWeight: 600 }
      : linkStyle
  const guidesActive = GUIDE_LINKS.some((g) => isActive(g.to))

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50"
      style={
        isSolid
          ? {
              background: 'var(--color-card-bg)',
              borderBottom: '1px solid var(--color-border)',
              boxShadow: '0 1px 20px rgba(0,0,0,0.08)',
              transition: 'background 0.3s ease, box-shadow 0.3s ease',
            }
          : { background: 'transparent', transition: 'background 0.3s ease, box-shadow 0.3s ease' }
      }
    >
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <LogoRingIllustration size={26} color={logoColor} />
          <span
            className="font-vibes text-3xl leading-none"
            style={{ color: logoColor, textShadow: isSolid ? 'none' : '0 1px 8px rgba(0,0,0,0.35)' }}
          >
            HitchedSA
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          <Link to="/wedding-venues" className="nav-tab" style={tabStyle('/wedding-venues')}>
            Venues
          </Link>

          {/* Guides dropdown (hover to reveal) */}
          <div className="relative group">
            <button
              className="nav-tab flex items-center gap-1"
              style={guidesActive ? tabStyle(location.pathname) : linkStyle}
            >
              Guides <Icon name="chevronDown" size={14} />
            </button>
            <div className="absolute right-0 top-full pt-3 hidden group-hover:block">
              <div
                className="rounded-xl p-2 w-72"
                style={{ background: 'var(--color-card-bg)', border: '1px solid var(--color-border)', boxShadow: '0 12px 32px rgba(0,0,0,0.12)' }}
              >
                {GUIDE_LINKS.map((g) => (
                  <Link
                    key={g.to}
                    to={g.to}
                    className="guide-link block px-3 py-2.5 rounded-lg"
                  >
                    <span className="block text-sm font-medium" style={{ color: 'var(--color-heading)' }}>{g.label}</span>
                    <span className="block text-xs" style={{ color: 'var(--color-text-muted)' }}>{g.desc}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link to="/demo" className="nav-tab" style={tabStyle('/demo')}>
            Demo
          </Link>
          <Link to="/about" className="nav-tab" style={tabStyle('/about')}>
            About
          </Link>
          <Link to="/contact" className="nav-tab" style={tabStyle('/contact')}>
            Contact
          </Link>
          {user ? (
            <Link to="/dashboard" className="btn-primary text-sm ml-3">My Planner</Link>
          ) : (
            <Link to="/login" className="btn-primary text-sm ml-3">Sign In</Link>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          {user ? (
            <Link to="/dashboard" className="btn-primary text-sm">My Planner</Link>
          ) : (
            <Link to="/login" className="btn-primary text-sm">Sign In</Link>
          )}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="p-2 rounded-lg"
            style={{ color: isSolid ? 'var(--color-heading)' : '#ffffff' }}
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} size={24} />
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div
          className="md:hidden animate-fade-in"
          style={{ borderTop: '1px solid var(--color-border)', background: 'var(--color-card-bg)' }}
        >
          <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col">
            <Link to="/wedding-venues" className="py-2.5 text-sm font-medium" style={{ color: 'var(--color-heading)' }}>
              Venues
            </Link>
            <span className="pt-3 pb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--color-text-muted)' }}>
              Guides
            </span>
            {GUIDE_LINKS.map((g) => (
              <Link key={g.to} to={g.to} className="py-2 text-sm pl-3" style={{ color: 'var(--color-text-muted)' }}>
                {g.label}
              </Link>
            ))}
            <div className="my-2" style={{ borderTop: '1px solid var(--color-border)' }} />
            <Link to="/demo" className="py-2.5 text-sm font-medium" style={{ color: 'var(--color-heading)' }}>
              Demo
            </Link>
            <Link to="/about" className="py-2.5 text-sm font-medium" style={{ color: 'var(--color-heading)' }}>
              About
            </Link>
            <Link to="/contact" className="py-2.5 text-sm font-medium" style={{ color: 'var(--color-heading)' }}>
              Contact
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}

function PublicFooter() {
  return (
    <footer className="relative" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-accent) 35%, transparent)', background: 'color-mix(in srgb, var(--color-surface) 88%, transparent)', backdropFilter: 'blur(6px)' }}>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 text-xs" style={{ color: 'var(--color-text-muted)' }}>
          <div>
            <p className="font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-heading)' }}>Wedding venues by province</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {PROVINCE_LIST.map((p) => (
                <Link key={p.slug} to={`/wedding-venues/${p.slug}`} className="footer-link">{p.name}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-heading)' }}>Lobola and traditions</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {ARTICLE_LIST.filter((a) => a.category === 'Traditions').map((a) => (
                <Link key={a.slug} to={`/articles/${a.slug}`} className="footer-link">{a.navLabel || a.metaTitle.split(':')[0]}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <LogoRingIllustration size={20} color="var(--color-accent)" />
            <span className="font-vibes text-2xl" style={{ color: 'var(--color-accent)' }}>HitchedSA</span>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <Link to="/demo" className="footer-link">Demo</Link>
            <Link to="/wedding-venues" className="footer-link">Venues by Province</Link>
            <Link to="/articles" className="footer-link">Guides & Articles</Link>
            <Link to="/wedding-guide" className="footer-link">Wedding Guide</Link>
            <Link to="/wedding-venues-guide" className="footer-link">Venues Guide</Link>
            <Link to="/about" className="footer-link">About</Link>
            <Link to="/contact" className="footer-link">Contact</Link>
            <Link to="/privacy" className="footer-link">Privacy Policy</Link>
            <Link to="/terms" className="footer-link">Terms of Service</Link>
          </div>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            © {new Date().getFullYear()} HitchedSA. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default function PublicLayout({ children }) {
  // Public pages always stay in English; the language choice only applies to
  // the signed-in planner.
  return (
    <EnglishOnly>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicNavbar />
        <main className="flex-1">{children}</main>
        <PublicFooter />
        <BackToTop />
      </div>
    </EnglishOnly>
  )
}