// The premium page heading used across the planner, styled like a printed
// wedding planner cover: thin spaced serif capitals, a script word in gold
// beneath, a fine gold rule and a small botanical sprig.
//
//   <PageHeading title="Wedding" script="checklist" subtitle="..." actions={<button/>} />
//
// title    the capitals line, e.g. "Wedding"
// script   the handwritten line under it, e.g. "checklist" (optional)
// light    white version for use over a photo
// size     'lg' for page titles (h1), 'sm' for section titles (h2)

// A fine line-drawn sprig of leaves, mirrored either side of a small bud.
export function Sprig({ color = 'var(--color-accent)', width = 150, className = '' }) {
  const leaf = (x, y, rot, s = 1) => (
    <path
      d="M0,0 C3,-5 10,-6 14,-1 C10,3 4,3 0,0Z"
      transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}
      fill={color}
      fillOpacity="0.28"
      stroke={color}
      strokeWidth="0.8"
    />
  )
  const half = (
    <g>
      <path d="M80,20 C66,19 52,14 40,15 C28,16 18,21 6,19" fill="none" stroke={color} strokeWidth="1" strokeLinecap="round" />
      {leaf(66, 18, -160, 0.95)}
      {leaf(60, 17, 160, 0.8)}
      {leaf(50, 15, -170, 1)}
      {leaf(44, 15, 150, 0.85)}
      {leaf(34, 16, -175, 0.9)}
      {leaf(27, 17, 165, 0.75)}
      {leaf(18, 19, -185, 0.7)}
      <circle cx="6" cy="19" r="1.4" fill={color} />
    </g>
  )
  return (
    <svg viewBox="0 0 160 30" width={width} height={(width * 30) / 160} className={className} aria-hidden="true">
      {half}
      <g transform="translate(160,0) scale(-1,1)">{half}</g>
      <path d="M80,13 L83.5,19 L80,25 L76.5,19Z" fill={color} />
    </svg>
  )
}

// A hairline rule with a tiny diamond in the middle.
export function GoldRule({ color = 'var(--color-accent)', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-16" style={{ background: `linear-gradient(to left, ${color}, transparent)` }} />
      <span className="w-1.5 h-1.5 rotate-45" style={{ background: color }} />
      <span className="h-px w-16" style={{ background: `linear-gradient(to right, ${color}, transparent)` }} />
    </div>
  )
}

// onPhoto  theme colours with a soft light halo, for use over a photo hero
export default function PageHeading({ title, script, subtitle, actions, light = false, onPhoto = false, size = 'lg', className = '' }) {
  const Tag = size === 'lg' ? 'h1' : 'h2'
  const ink = light ? '#fff' : 'var(--color-heading)'
  const gold = light ? 'rgba(255,255,255,0.9)' : onPhoto ? 'var(--hero-gold)' : 'var(--color-accent)'
  const shadow = light ? { textShadow: '0 2px 14px rgba(0,0,0,0.35)' } : onPhoto ? { textShadow: 'var(--hero-halo)' } : undefined
  const big = size === 'lg'

  return (
    <header className={`text-center ${big ? 'mb-8' : 'mb-6'} ${className}`}>
      <Sprig color={gold} width={big ? 150 : 120} className="mx-auto mb-2" />
      <Tag className="leading-none" style={shadow}>
        <span
          className={`block font-display uppercase ${big ? 'text-3xl md:text-4xl' : 'text-xl md:text-2xl'}`}
          style={{ color: ink, fontWeight: 400, letterSpacing: '0.3em', paddingLeft: '0.3em' }}
        >
          {title}
        </span>
        {script && ' '}
        {script && (
          <span
            className={`block font-vibes ${big ? 'text-5xl md:text-6xl -mt-1' : 'text-4xl md:text-5xl -mt-0.5'}`}
            style={{ color: gold, lineHeight: 1.15 }}
          >
            {script}
          </span>
        )}
      </Tag>
      <GoldRule color={gold} className="mt-3" />
      {subtitle && (
        <p
          className="font-display italic text-sm md:text-base mt-3 max-w-xl mx-auto"
          style={{ color: light ? 'rgba(255,255,255,0.85)' : onPhoto ? 'var(--hero-soft)' : 'var(--color-text-muted)', ...shadow }}
        >
          {subtitle}
        </p>
      )}
      {actions && <div className="flex flex-wrap items-center justify-center gap-2 mt-5">{actions}</div>}
    </header>
  )
}
