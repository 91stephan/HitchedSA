import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Decorations for the guest invitation: wax seal, botanical sprigs, falling
// petals and a scalloped badge. All drawn in SVG so they take the couple's
// theme colours and stay sharp on any screen.

// A wax seal with a poured, uneven edge and pressed initials.
const SEAL_EDGE = (() => {
  const pts = []
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2
    const r = 46 + Math.sin(a * 7) * 1.6 + Math.sin(a * 3 + 1) * 1.2 + Math.cos(a * 11) * 0.8
    pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
})()

// Script capitals have long swashes on one side, so centring by letter width
// leaves them off centre. Measure the ink itself and shift it to the middle.
function useInkCentre(ref, text, fontSize) {
  const [pos, setPos] = useState({ x: 50, y: 59 })
  useIsoLayoutEffect(() => {
    if (!text || typeof document === 'undefined') return undefined
    let alive = true
    const measure = () => {
      const el = ref.current
      if (!el || !alive) return
      const family = getComputedStyle(el).fontFamily
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx) return
      ctx.font = `${fontSize * 4}px ${family}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      const m = ctx.measureText(text)
      if (!m.actualBoundingBoxRight && !m.actualBoundingBoxLeft) return
      const k = 1 / 4
      const dx = ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * k
      const dy = ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k
      setPos({ x: 50 + dx, y: 50 + dy })
    }
    measure()
    document.fonts?.ready.then(measure)
    document.fonts?.addEventListener?.('loadingdone', measure)
    return () => { alive = false; document.fonts?.removeEventListener?.('loadingdone', measure) }
  }, [ref, text, fontSize])
  return pos
}

export function WaxSeal({ initials = '', size = 88, className = '', style }) {
  const id = useId().replace(/:/g, '')
  const [a, b] = String(initials).split('&')
  const label = a ? (b ? `${a}\u2009${b}` : a) : ''
  const fontSize = b ? 27 : 34
  const textRef = useRef(null)
  const pos = useInkCentre(textRef, label, fontSize)
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={`wax${id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 55%, #fff)' }} />
          <stop offset="0.45" style={{ stopColor: 'var(--color-accent)' }} />
          <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 62%, #000)' }} />
        </radialGradient>
        <radialGradient id={`press${id}`} cx="55%" cy="60%" r="70%">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 92%, #fff)' }} />
          <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 80%, #000)' }} />
        </radialGradient>
      </defs>
      <path d={SEAL_EDGE} fill={`url(#wax${id})`} />
      <circle cx="50" cy="50" r="33" fill={`url(#press${id})`} />
      {/* pressed rim: dark on top-left, light on bottom-right */}
      <path d="M22 44 A30 30 0 0 1 62 21" fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M78 56 A30 30 0 0 1 38 79" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="50" r="27.5" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="0.8" />
      <g style={{ fontFamily: "var(--inv-script, 'Pinyon Script'), 'Great Vibes', cursive" }} textAnchor="middle">
        {a ? (
          <>
            <text x={pos.x + 0.8} y={pos.y + 0.8} fontSize={fontSize} fill="rgba(255,255,255,0.5)">{label}</text>
            <text ref={textRef} x={pos.x} y={pos.y} fontSize={fontSize} style={{ fill: 'color-mix(in srgb, var(--color-accent) 50%, #000)' }}>{label}</text>
          </>
        ) : (
          <path d="M50 64s-12-7.5-15.5-15A7.5 7.5 0 0 1 50 41a7.5 7.5 0 0 1 15.5 8C62 56.5 50 64 50 64Z"
            style={{ fill: 'color-mix(in srgb, var(--color-accent) 55%, #000)' }} />
        )}
      </g>
      {/* gloss */}
      <ellipse cx="36" cy="27" rx="13" ry="6" fill="rgba(255,255,255,0.28)" transform="rotate(-28 36 27)" />
    </svg>
  )
}

// A curved branch with leaves and buds, for card corners.
export function Sprig({ className = '', style, flip = false, size = 120 }) {
  const leaves = [
    [22, 84, -40], [34, 70, 30], [44, 60, -35], [56, 49, 28], [64, 40, -30], [75, 31, 25], [82, 22, -20],
  ]
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className}
      style={{ ...style, transform: `${style?.transform || ''} ${flip ? 'scaleX(-1)' : ''}` }} aria-hidden="true">
      <path d="M8 96 C 30 80, 50 62, 90 14" fill="none" style={{ stroke: 'color-mix(in srgb, var(--color-primary) 55%, #4a5a3a)' }} strokeWidth="1.4" strokeLinecap="round" />
      {leaves.map(([x, y, r], i) => (
        <path
          key={i}
          d="M0 0 C 4 -5, 13 -5, 17 0 C 13 5, 4 5, 0 0 Z"
          transform={`translate(${x} ${y}) rotate(${r - 45}) scale(${1 - i * 0.05})`}
          style={{ fill: i % 2 ? 'color-mix(in srgb, var(--color-primary) 45%, #7d9470)' : 'color-mix(in srgb, var(--color-primary) 30%, #9db38f)' }}
          opacity="0.9"
        />
      ))}
      {[[90, 14, 3.2], [84, 10, 2.2], [93, 22, 2]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} style={{ fill: 'color-mix(in srgb, var(--color-accent) 75%, #fff)' }} />
      ))}
    </svg>
  )
}

// A round badge with a scalloped edge, like a stamped paper seal.
export function Scallop({ children, className = '', style }) {
  const d = useMemo(() => {
    const n = 22
    const R = 46
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2
      return [50 + Math.cos(a) * R, 50 + Math.sin(a) * R]
    })
    const bump = (Math.sin(Math.PI / n) * R) * 1.05
    return `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}` +
      pts.map((_, i) => {
        const [x, y] = pts[(i + 1) % n]
        return `A${bump.toFixed(2)},${bump.toFixed(2)} 0 0 1 ${x.toFixed(2)},${y.toFixed(2)}`
      }).join('') + 'Z'
  }, [])
  return (
    <div className={`relative ${className}`} style={style}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <path d={d} style={{ fill: 'color-mix(in srgb, var(--color-primary) 22%, var(--inv-paper, #fdf9f2))', stroke: 'color-mix(in srgb, var(--color-primary) 35%, transparent)' }} strokeWidth="0.6" />
        <circle cx="50" cy="50" r="38" fill="none" style={{ stroke: 'color-mix(in srgb, var(--color-primary) 45%, transparent)' }} strokeWidth="0.5" strokeDasharray="1.5 1.5" />
      </svg>
      <div className="relative h-full w-full flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

// Soft petals drifting down the screen.
const PETALS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 1.7) % 9).toFixed(2),
  dur: (9 + ((i * 2.3) % 7)).toFixed(2),
  size: 10 + ((i * 5) % 10),
  drift: (i % 2 ? 1 : -1) * (30 + ((i * 13) % 50)),
  tint: i % 3,
}))

export function Petals({ burst = false }) {
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 20 24"
          width={p.size}
          height={p.size * 1.2}
          className={`petal ${burst ? 'petal-burst' : ''}`}
          style={{
            left: `${p.left}%`,
            animationDelay: burst ? `${(i % 8) * 0.12}s` : `${p.delay}s`,
            animationDuration: burst ? `${4 + (i % 5) * 0.6}s` : `${p.dur}s`,
            '--drift': `${p.drift}px`,
          }}
        >
          <path
            d="M10 0 C 17 7, 17 17, 10 24 C 3 17, 3 7, 10 0 Z"
            style={{ fill: p.tint === 0 ? '#fff' : p.tint === 1 ? 'var(--color-primary-light)' : 'color-mix(in srgb, var(--color-accent-light) 80%, #fff)' }}
            opacity="0.85"
          />
        </svg>
      ))}
    </div>
  )
}

// Art deco corner: stepped gold lines with a small fan.
export function DecoCorner({ className = '', style, size = 70 }) {
  const gold = { stroke: 'var(--color-accent)' }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} aria-hidden="true" fill="none">
      <path d="M4 96 V4 H96" style={gold} strokeWidth="1.6" />
      <path d="M12 96 V12 H96" style={gold} strokeWidth="0.8" opacity="0.8" />
      <path d="M20 70 V20 H70" style={gold} strokeWidth="0.8" opacity="0.6" />
      {[0, 15, 30, 45, 60, 75, 90].map((a) => (
        <line key={a} x1="20" y1="20" x2={20 + 26 * Math.cos((a * Math.PI) / 180)} y2={20 + 26 * Math.sin((a * Math.PI) / 180)}
          style={gold} strokeWidth="0.7" opacity="0.75" />
      ))}
      <circle cx="20" cy="20" r="3" style={{ fill: 'var(--color-accent)' }} />
    </svg>
  )
}

// A small cluster of five-petal blooms with leaves.
export function Blooms({ className = '', style, size = 120 }) {
  const flower = (x, y, r, k, tint) => (
    <g key={k} transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.42} ry={r * 0.62} transform={`rotate(${a})`}
          style={{ fill: tint }} opacity="0.92" />
      ))}
      <circle r={r * 0.26} style={{ fill: 'color-mix(in srgb, var(--color-accent) 80%, #fff)' }} />
    </g>
  )
  const leaf = (x, y, rot, k) => (
    <path key={k} d="M0 0 C 5 -6, 15 -6, 20 0 C 15 6, 5 6, 0 0 Z" transform={`translate(${x} ${y}) rotate(${rot})`}
      style={{ fill: 'color-mix(in srgb, var(--color-accent) 35%, #8aa07a)' }} opacity="0.85" />
  )
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} aria-hidden="true">
      {leaf(30, 74, -40, 'a')}{leaf(40, 80, 10, 'b')}{leaf(18, 62, -95, 'c')}{leaf(52, 70, -20, 'd')}
      {flower(22, 80, 13, 'f1', 'var(--color-primary)')}
      {flower(42, 66, 9, 'f2', 'var(--color-primary-light)')}
      {flower(14, 56, 7, 'f3', 'color-mix(in srgb, var(--color-primary) 60%, #fff)')}
      {[[56, 58, 2.4], [60, 64, 1.8], [30, 50, 2]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} style={{ fill: 'color-mix(in srgb, var(--color-accent) 70%, #fff)' }} />
      ))}
    </svg>
  )
}

// The card decoration for a design: greenery, blooms, deco corners or a fine line.
export function CardDecor({ kind = 'sprig' }) {
  if (kind === 'corners') {
    return (
      <>
        <DecoCorner className="absolute left-5 top-5 pointer-events-none" />
        <DecoCorner className="absolute right-5 top-5 pointer-events-none" style={{ transform: 'scaleX(-1)' }} />
        <DecoCorner className="absolute left-5 bottom-5 pointer-events-none" style={{ transform: 'scaleY(-1)' }} />
        <DecoCorner className="absolute right-5 bottom-5 pointer-events-none" style={{ transform: 'scale(-1, -1)' }} />
      </>
    )
  }
  if (kind === 'flowers') {
    return (
      <>
        <Blooms size={120} className="absolute -left-4 -bottom-4 pointer-events-none" />
        <Blooms size={120} className="absolute -right-4 -top-4 pointer-events-none" style={{ transform: 'rotate(180deg)' }} />
      </>
    )
  }
  if (kind === 'line') {
    return (
      <div className="absolute left-1/2 bottom-8 -translate-x-1/2 w-16 h-px pointer-events-none"
        style={{ background: 'var(--color-accent)' }} aria-hidden="true" />
    )
  }
  return (
    <>
      <Sprig size={110} className="absolute -left-3 -bottom-3 opacity-90 pointer-events-none" />
      <Sprig size={110} className="absolute -right-3 -top-3 opacity-90 pointer-events-none" style={{ transform: 'rotate(180deg)' }} />
    </>
  )
}
