import { useEffect, useRef } from 'react'
import PageHeading from './PageHeading'

// The shared photo banner at the top of every planner page. The navbar sits
// transparent over it (see HERO_PATHS in Navbar.jsx). As the page scrolls the
// photo drifts slower than the page and fades out, and its bottom edge melts
// into the page background, so the top of every page looks the same.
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
      className={`relative overflow-hidden no-print ${className}`}
      style={{ minHeight }}
    >
      <div ref={photoRef} className="absolute inset-0 will-change-transform" style={{ transform: 'scale(1.06)' }}>
        <div
          className="absolute inset-0 bg-cover"
          style={{ backgroundImage: `url('${image}')`, backgroundPosition: position }}
        />
        <div className="absolute inset-0 hero-overlay" />
      </div>

      {/* Bottom edge melts into the page background */}
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, color-mix(in srgb, var(--color-bg) 88%, transparent))' }}
      />

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-24 pb-20"
        style={{ minHeight }}
      >
        {children ?? (
          <PageHeading light title={title} script={script} subtitle={subtitle} className="mb-0" />
        )}
      </div>
    </section>
  )
}
