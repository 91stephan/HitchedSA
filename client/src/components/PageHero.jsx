import { useEffect, useRef } from 'react'
import PageHeading, { Sprig, GoldRule } from './PageHeading'

// The shared photo banner at the top of every planner page. The navbar sits
// transparent over it (see HERO_PATHS in Navbar.jsx). As the page scrolls the
// photo drifts slower than the page and fades out. The photo frame is masked
// to fade to fully transparent at the bottom (see .page-hero in index.css), so
// it dissolves into the page's faint backdrop with no visible edge. Text sits
// in theme colours over a light veil (.hero-overlay-soft).
//
//   <PageHero image="/images/..." title="Wedding" script="checklist" subtitle="..." />
//   <PageHero image="...">{custom content}</PageHero>
//
// Pass children to replace the standard heading (the dashboard uses this for
// the names and countdown).
export default function PageHero({
  image,
  position = 'center',
  title,
  script,
  subtitle,
  children,
  minHeight = 360,
  className = '',
}) {
  const heroRef = useRef(null)
  const photoRef = useRef(null)
  const contentRef = useRef(null)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const hero = heroRef.current
      if (!hero) return
      const h = hero.offsetHeight || 1
      const y = Math.max(0, window.scrollY)
      const p = Math.min(1, y / h)
      if (photoRef.current) {
        photoRef.current.style.transform = `translate3d(0, ${y * 0.4}px, 0) scale(1.06)`
        photoRef.current.style.opacity = String(1 - p * 0.85)
      }
      if (contentRef.current) {
        contentRef.current.style.transform = `translate3d(0, ${y * 0.2}px, 0)`
        contentRef.current.style.opacity = String(Math.max(0, 1 - p * 1.6))
      }
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section
      ref={heroRef}
      className={`page-hero relative overflow-hidden no-print ${className}`}
      style={{ minHeight }}
    >
      {/* The fade mask sits on a still frame; the photo drifts inside it */}
      <div className="page-hero-fade absolute inset-0">
        <div ref={photoRef} className="absolute inset-0 will-change-transform" style={{ transform: 'scale(1.06)' }}>
          <div
            className="absolute inset-0 bg-cover"
            style={{ backgroundImage: `url('${image}')`, backgroundPosition: position }}
          />
          <div className="absolute inset-0 hero-overlay-soft" />
        </div>
      </div>

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-24 pb-20"
        style={{ minHeight }}
      >
        {children ?? (
          <PageHeading onPhoto title={title} script={script} subtitle={subtitle} className="mb-0" />
        )}
      </div>
    </section>
  )
}

// Hero text for pages that need their own full h1 wording (guides, articles,
// SEO pages): a sprig, small gold capitals, the title in the heading serif,
// a gold rule and an italic line, all in theme colours over the photo.
//
//   <PageHero image="..."><HeroText kicker="Guides" title="..." subtitle="..." meta="12 min read" /></PageHero>
export function HeroText({ kicker, title, subtitle, meta, children }) {
  return (
    <header className="max-w-3xl mx-auto">
      <Sprig color="var(--hero-gold)" width={140} className="mx-auto mb-2" />
      {kicker && (
        <p
          className="text-xs font-semibold uppercase mb-3"
          style={{ color: 'var(--hero-gold)', letterSpacing: '0.3em', paddingLeft: '0.3em', textShadow: 'var(--hero-halo)' }}
        >
          {kicker}
        </p>
      )}
      <h1 className="hero-ink font-display text-3xl md:text-5xl leading-tight" style={{ fontWeight: 500 }}>
        {title}
      </h1>
      <GoldRule color="var(--hero-gold)" className="mt-4" />
      {subtitle && (
        <p className="hero-soft font-display italic text-base md:text-lg mt-4 max-w-2xl mx-auto">{subtitle}</p>
      )}
      {meta && (
        <p className="hero-soft text-xs uppercase mt-3" style={{ letterSpacing: '0.2em' }}>{meta}</p>
      )}
      {children}
    </header>
  )
}
