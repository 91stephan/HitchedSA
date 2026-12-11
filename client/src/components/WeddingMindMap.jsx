import { useMemo } from 'react'
import { allPieces } from '../content/weddingPieces'
import { useT, tx } from '../i18n/I18nContext'

// A hand-drawn style mind map of the whole wedding. It is display only and is
// built fresh from the planner data every render, so it is always up to date.

const INK = {
  pink:   '#e0607e',
  purple: '#8a63c9',
  blue:   '#3f8fd6',
  green:  '#4caf6a',
  orange: '#ef9a3c',
  teal:   '#2fa8a0',
  red:    '#d95c5c',
  gold:   '#c9a227',
  plum:   '#b45fb0',
}

const PHASES = [
  { key: 'early',   label: tx('Early Planning'), color: INK.green },
  { key: 'serious', label: tx('Getting Serious'), color: INK.orange },
  { key: 'final',   label: tx('Final Stretch'), color: INK.purple },
  { key: 'week',    label: tx('Wedding Week'), color: INK.red },
]

const TEAM_KEYS  = ['officiant', 'photographer', 'videographer', 'catering', 'dj', 'beauty', 'transport']
const STYLE_KEYS = ['florist', 'decor', 'cake', 'dress', 'attire', 'rings', 'stationery', 'honeymoon']

// Layout (SVG units)
const W = 1700
const CX = W / 2
const ROW = 30
const BRANCH_GAP = 28
const PAD = 70
const BRANCH_DX = 330   // centre to branch label
const LEAF_DX = 540     // centre to leaf marker
const MAX_LEAVES = 12
const MAX_CHARS = 34
const HAND = "'Caveat', 'Comic Sans MS', cursive"

const rand = (n) => `R${Math.round(Number(n) || 0).toLocaleString('en-ZA')}`
const clip = (s) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1).trimEnd()}...` : s)
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const statusState = (status) => (status === 'booked' ? 'done' : status === 'considering' ? 'part' : 'todo')

function pieceLeaf(piece, item, t) {
  const status = item?.status || 'open'
  const name = status !== 'open' && item?.name ? item.name : ''
  return {
    text: name ? t('{piece}: {name}', { piece: t(piece.label), name }) : t(piece.label),
    state: statusState(status),
  }
}

// Shorten a long list so one branch never swamps the page.
function capLeaves(leaves, t) {
  if (leaves.length <= MAX_LEAVES) return leaves
  return [...leaves.slice(0, MAX_LEAVES - 1), { text: t('+ {count} more', { count: leaves.length - MAX_LEAVES + 1 }), state: 'info' }]
}

function buildBranches({ weddingBuilder, weddingDate, checklist, guests, budget, budgetTotal }, t) {
  const items = weddingBuilder.items || {}
  const pieces = allPieces(weddingBuilder)
  const byKey = Object.fromEntries(pieces.map((p) => [p.key, p]))
  const venue = items.venue

  // Right side: who and what
  const venueLeaves = [
    venue?.name && venue.status !== 'open'
      ? { text: venue.name, state: statusState(venue.status) }
      : { text: t('Venue not chosen yet'), state: 'todo' },
    weddingDate ? { text: fmtDate(weddingDate), state: 'done' } : { text: t('No date set yet'), state: 'todo' },
  ]
  if (venue?.time) venueLeaves.push({ text: t('Ceremony at {time}', { time: venue.time }), state: 'info' })
  if (venue?.location) venueLeaves.push({ text: venue.location, state: 'info' })

  const custom = pieces.filter((p) => p.custom)
  const teamLeaves  = TEAM_KEYS.map((k) => pieceLeaf(byKey[k], items[k], t))
  const styleLeaves = [...STYLE_KEYS.map((k) => byKey[k]), ...custom].map((p) => pieceLeaf(p, items[p.key], t))

  const confirmed = guests.filter((g) => g.rsvp === 'confirmed').length
  const declined  = guests.filter((g) => g.rsvp === 'declined').length
  const pending   = guests.length - confirmed - declined
  const guestLeaves = guests.length
    ? [
        { text: t('{count} invited', { count: guests.length }), state: 'info' },
        { text: t('{count} confirmed', { count: confirmed }), state: confirmed ? 'done' : 'todo' },
        { text: t('{count} still to reply', { count: pending }), state: pending ? 'part' : 'done' },
        { text: t('{count} declined', { count: declined }), state: 'info' },
      ]
    : [{ text: t('No guests added yet'), state: 'todo' }]

  const spent = budget.reduce((s, b) => s + (Number(b.spent) || 0), 0)
  const left = (Number(budgetTotal) || 0) - spent
  const deposits = budget.filter((b) => b.depositPaid).length
  const budgetLeaves = [
    { text: t('Budget {amount}', { amount: rand(budgetTotal) }), state: 'info' },
    { text: t('Spent {amount}', { amount: rand(spent) }), state: spent ? 'done' : 'todo' },
    left >= 0
      ? { text: t('{amount} left', { amount: rand(left) }), state: 'info' }
      : { text: t('Over by {amount}', { amount: rand(-left) }), state: 'over' },
    { text: deposits === 1 ? t('1 deposit paid') : t('{count} deposits paid', { count: deposits }), state: deposits ? 'done' : 'todo' },
  ]

  const right = [
    { label: t('Venue & Date'), color: INK.pink,   leaves: venueLeaves },
    { label: t('The Team'), color: INK.blue,   leaves: teamLeaves },
    { label: t('Style & Extras'), color: INK.plum,   leaves: capLeaves(styleLeaves, t) },
    { label: t('Guests'), color: INK.teal,   leaves: guestLeaves },
    { label: t('Budget'), color: INK.gold,   leaves: budgetLeaves },
  ]

  // Left side: the checklist, one branch per planning phase
  const known = PHASES.map((p) => p.key)
  const phases = [...PHASES]
  if (checklist.some((task) => !known.includes(task.phase))) {
    phases.push({ key: '__other', label: tx('Other Tasks'), color: INK.blue })
  }
  const left_ = phases.map((p) => {
    const tasks = checklist.filter((task) => (p.key === '__other' ? !known.includes(task.phase) : task.phase === p.key))
    const done = tasks.filter((task) => task.done).length
    return {
      label: t(p.label),
      sub: tasks.length ? `${done}/${tasks.length}` : '',
      color: p.color,
      leaves: tasks.length
        ? capLeaves(tasks.map((task) => ({ text: t(task.label), state: task.done ? 'done' : 'todo' })), t)
        : [{ text: t('No tasks here'), state: 'info' }],
    }
  })

  return { right, left: left_ }
}

// Stack branches down one side and work out every position.
function layoutSide(branches, height, dir) {
  const blocks = branches.map((b) => b.leaves.length * ROW)
  const total = blocks.reduce((s, h) => s + h, 0) + BRANCH_GAP * (branches.length - 1)
  let y = (height - total) / 2
  return branches.map((b, i) => {
    const top = y
    y += blocks[i] + BRANCH_GAP
    return {
      ...b,
      dir,
      y: top + blocks[i] / 2,
      leaves: b.leaves.map((l, j) => ({ ...l, y: top + ROW / 2 + j * ROW })),
    }
  })
}

const sideHeight = (branches) =>
  branches.reduce((s, b) => s + b.leaves.length * ROW, 0) + BRANCH_GAP * (branches.length - 1)

// ── Drawing pieces ───────────────────────────────────────────────────────────

const curve = (x1, y1, x2, y2) => {
  const mx = (x1 + x2) / 2
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
}

function Heart({ x, y, s = 1, color, rotate = 0 }) {
  return (
    <path
      transform={`translate(${x},${y}) rotate(${rotate}) scale(${s})`}
      d="M0,-3 C-4,-10 -14,-6 -10,2 C-8,6 -3,9 0,13 C3,9 8,6 10,2 C14,-6 4,-10 0,-3Z"
      fill={color}
      opacity="0.8"
    />
  )
}

function Flower({ x, y, color }) {
  return (
    <g transform={`translate(${x},${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-8" rx="5" ry="8" fill={color} opacity="0.55" transform={`rotate(${a})`} />
      ))}
      <circle r="4" fill={INK.gold} />
    </g>
  )
}

function Marker({ x, state, color }) {
  if (state === 'done') {
    return (
      <g transform={`translate(${x},0)`}>
        <circle r="8" fill={color} />
        <path d="M-4,0 L-1,3.5 L4.5,-3.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    )
  }
  if (state === 'part') {
    return (
      <g transform={`translate(${x},0)`}>
        <circle r="7" fill="#fff" stroke={color} strokeWidth="2" />
        <circle r="3.5" fill={color} />
      </g>
    )
  }
  if (state === 'over') return <circle cx={x} r="6" fill={INK.red} />
  if (state === 'info') return <circle cx={x} r="3.5" fill={color} opacity="0.7" />
  return <circle cx={x} r="7" fill="#fff" stroke={color} strokeWidth="1.8" strokeDasharray="3 2.5" opacity="0.75" />
}

function Branch({ b, cy }) {
  const t = useT()
  const d = b.dir
  const fs = 30
  const labelW = b.label.length * fs * 0.42 + 28
  const lx = CX + d * BRANCH_DX
  const startX = CX + d * 190
  const startY = cy + (b.y - cy) * 0.15
  const leafX = CX + d * LEAF_DX
  const tilt = d * -1.2

  return (
    <g>
      {/* Thick branch from the centre */}
      <path d={curve(startX, startY, lx - d * (labelW / 2 + 6), b.y)} stroke={b.color} strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.85" />

      {/* Thin twigs to each leaf */}
      {b.leaves.map((l, i) => (
        <path
          key={i}
          d={curve(lx + d * (labelW / 2 + 6), b.y, leafX - d * 12, l.y)}
          stroke={b.color}
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
          opacity="0.7"
        />
      ))}

      {/* Highlighted label */}
      <g transform={`rotate(${tilt} ${lx} ${b.y})`}>
        <rect x={lx - labelW / 2} y={b.y - 21} width={labelW} height="40" rx="10" fill={b.color} opacity="0.22" />
        <text x={lx} y={b.y + 9} textAnchor="middle" fontFamily={HAND} fontSize={fs} fontWeight="700" fill="#3a3a3a">
          {b.label}
        </text>
      </g>
      {b.sub && (
        <text x={lx} y={b.y + 38} textAnchor="middle" fontFamily={HAND} fontSize="18" fill={b.color} fontWeight="700">
          {t('{progress} done', { progress: b.sub })}
        </text>
      )}

      {/* Leaves */}
      {b.leaves.map((l, i) => (
        <g key={i} transform={`translate(0,${l.y})`}>
          <Marker x={leafX} state={l.state} color={b.color} />
          <text
            x={leafX + d * 16}
            y="6"
            textAnchor={d > 0 ? 'start' : 'end'}
            fontFamily={HAND}
            fontSize="21"
            fontWeight={l.state === 'done' ? 700 : 500}
            fill={l.state === 'todo' ? '#9a9a9a' : l.state === 'over' ? INK.red : '#3a3a3a'}
          >
            {clip(l.text)}
          </text>
        </g>
      ))}
    </g>
  )
}

export default function WeddingMindMap({ partners, weddingDate, weddingBuilder, checklist, guests, budget, budgetTotal }) {
  const t = useT()
  const { right, left, height } = useMemo(() => {
    const { right, left } = buildBranches({ weddingBuilder, weddingDate, checklist, guests, budget, budgetTotal }, t)
    const height = Math.max(sideHeight(right), sideHeight(left), 520) + PAD * 2
    return { right: layoutSide(right, height, 1), left: layoutSide(left, height, -1), height }
  }, [weddingBuilder, weddingDate, checklist, guests, budget, budgetTotal, t])

  const cy = height / 2
  const names = partners?.partner1 && partners?.partner2 ? `${partners.partner1} & ${partners.partner2}` : t('Our Wedding')
  const nameSize = names.length > 20 ? 40 : 50

  return (
    <div className="rounded-2xl overflow-x-auto" style={{ background: '#fffdf8', border: '1px solid #eee6da', boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full h-auto block" style={{ minWidth: 980 }} role="img" aria-label={t('Mind map of your wedding plans')}>
        {/* Doodles */}
        <Heart x={70} y={60} s={1.1} color={INK.pink} rotate={-12} />
        <Heart x={W - 80} y={70} s={0.9} color={INK.purple} rotate={10} />
        <Flower x={60} y={height - 60} color={INK.pink} />
        <Flower x={W - 60} y={height - 55} color={INK.purple} />
        <Heart x={CX - 150} y={cy - 110} s={0.7} color={INK.red} rotate={-15} />
        <Heart x={CX + 160} y={cy + 105} s={0.6} color={INK.pink} rotate={15} />
        <Flower x={CX + 150} y={cy - 105} color={INK.blue} />

        {left.map((b) => <Branch key={b.label} b={b} cy={cy} />)}
        {right.map((b) => <Branch key={b.label} b={b} cy={cy} />)}

        {/* Centre */}
        <ellipse cx={CX} cy={cy} rx="195" ry="92" fill="#fff" stroke={INK.pink} strokeWidth="2.5" strokeDasharray="10 6" />
        <text x={CX} y={cy + 4} textAnchor="middle" fontFamily="'Great Vibes', cursive" fontSize={nameSize} fill="#5b3a66">
          {names}
        </text>
        <path d={`M${CX - 120},${cy + 22} q30,-10 60,0 t60,0 t60,0 t60,0`} stroke={INK.gold} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <text x={CX} y={cy + 52} textAnchor="middle" fontFamily={HAND} fontSize="22" fill="#6b6b6b">
          {weddingDate ? fmtDate(weddingDate) : t('Date to be decided')}
        </text>
      </svg>
    </div>
  )
}
