// The looks a couple can pick for the guest invitation (/rsvp/:slug).
// Each design sets the two fonts, the paper, the colours and the little
// decoration on the card. "Classic" keeps the couple's own site colours.
// Plain data, so the setup page and the guest page read the same list.

import { tx } from '../i18n/I18nContext'

const CORM = 'Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500'

// Colours that make a dark card readable (form boxes, inputs, muted text).
const dark = (ink, muted, card, surface, border) => ({
  '--inv-panel': 'rgba(255,255,255,0.06)',
  '--color-text': ink,
  '--color-text-muted': muted,
  '--color-card-bg': card,
  '--color-surface': surface,
  '--color-bg': card,
  '--color-border': border,
})

export const INVITE_DESIGNS = [
  {
    id: 'classic', name: tx('Classic'), note: tx('Your site colours, soft greenery'),
    fonts: [CORM, 'Pinyon+Script'], script: "'Pinyon Script'", serif: "'Cormorant Garamond'", deco: 'sprig',
    vars: {},
  },
  {
    id: 'blacktie', name: tx('Black Tie'), note: tx('Black card with gold lettering'),
    fonts: ['Great+Vibes', 'Playfair+Display:ital,wght@0,400;0,600;1,400'], script: "'Great Vibes'", serif: "'Playfair Display'", deco: 'corners',
    vars: {
      '--color-primary': '#2a2a30', '--color-primary-light': '#4a4a52', '--color-accent': '#c9a84c', '--color-accent-light': '#ecd9a0',
      '--color-heading': '#dcc06e', '--inv-orb': '#b8963e', '--inv-script-ink': '#e6cf8a', '--inv-paper': '#1c1c21', '--inv-paper-2': '#121216', '--inv-ink': '#ece3cc', '--inv-grain': '0',
      '--inv-bg-1': '#0d0d10', '--inv-bg-2': '#1b1b20',
      ...dark('#ece3cc', '#b3a98f', '#22222a', '#2a2a32', '#4a4535'),
    },
  },
  {
    id: 'minimal', name: tx('Modern Minimal'), note: tx('Crisp white, clean lettering'),
    fonts: ['Italiana', 'Jost:ital,wght@0,300;0,400;0,500;1,300'], script: "'Italiana'", serif: "'Jost'", deco: 'line',
    vars: {
      '--color-primary': '#2b2b2b', '--color-primary-light': '#e4e4e1', '--color-accent': '#8f8f8f', '--color-accent-light': '#dedede',
      '--color-heading': '#151515', '--inv-paper': '#ffffff', '--inv-paper-2': '#f7f7f5', '--inv-ink': '#2a2a2a', '--inv-grain': '0',
      '--inv-bg-1': '#f4f4f2', '--inv-bg-2': '#e9e9e6',
    },
  },
  {
    id: 'blush', name: tx('Blush Romance'), note: tx('Soft pink with little blooms'),
    fonts: ['Parisienne', 'Lora:ital,wght@0,400;0,600;1,400'], script: "'Parisienne'", serif: "'Lora'", deco: 'flowers',
    vars: {
      '--color-primary': '#d08aa0', '--color-primary-light': '#f6d3dc', '--color-accent': '#c9a27a', '--color-accent-light': '#f1dcc4',
      '--color-heading': '#b0627a', '--inv-paper': '#fffafa', '--inv-paper-2': '#fbecef', '--inv-ink': '#4a2c35',
      '--inv-bg-1': '#fdf3f5', '--inv-bg-2': '#f6e3e8',
    },
  },
  {
    id: 'artdeco', name: tx('Art Deco'), note: tx('Midnight navy and gold, Gatsby style'),
    fonts: ['Poiret+One', 'Josefin+Sans:ital,wght@0,300;0,400;0,600;1,300'], script: "'Poiret One'", serif: "'Josefin Sans'", deco: 'corners',
    vars: {
      '--color-primary': '#132a4a', '--color-primary-light': '#2f4a70', '--color-accent': '#d4af37', '--color-accent-light': '#f2dc8b',
      '--color-heading': '#e4c55e', '--inv-orb': '#c29f34', '--inv-script-ink': '#efd88c', '--inv-paper': '#14284a', '--inv-paper-2': '#0c1a33', '--inv-ink': '#f1e8cf', '--inv-grain': '0',
      '--inv-bg-1': '#09152b', '--inv-bg-2': '#132544',
      ...dark('#f1e8cf', '#b9b08f', '#182f55', '#1d3760', '#4a5570'),
    },
  },
  {
    id: 'kraft', name: tx('Rustic Kraft'), note: tx('Brown paper and olive leaves'),
    fonts: ['Sacramento', 'EB+Garamond:ital,wght@0,400;0,600;1,400'], script: "'Sacramento'", serif: "'EB Garamond'", deco: 'sprig',
    vars: {
      '--color-primary': '#6b7d4f', '--color-primary-light': '#cdd5b4', '--color-accent': '#a8743a', '--color-accent-light': '#e6cb9e',
      '--color-heading': '#4f3d28', '--inv-paper': '#ecdfc6', '--inv-paper-2': '#dcc8a5', '--inv-ink': '#45372a',
      '--inv-bg-1': '#efe6d6', '--inv-bg-2': '#e0d2bb',
    },
  },
  {
    id: 'boho', name: tx('Terracotta Boho'), note: tx('Warm clay and dried grasses'),
    fonts: ['Alex+Brush', 'Josefin+Sans:ital,wght@0,300;0,400;0,600;1,300'], script: "'Alex Brush'", serif: "'Josefin Sans'", deco: 'sprig',
    vars: {
      '--color-primary': '#c0643f', '--color-primary-light': '#f0cbb5', '--color-accent': '#b88a4a', '--color-accent-light': '#ecd3a8',
      '--color-heading': '#a4502f', '--inv-paper': '#fcf4eb', '--inv-paper-2': '#f3e1cd', '--inv-ink': '#5a3a2a',
      '--inv-bg-1': '#f8ece0', '--inv-bg-2': '#efdcc8',
    },
  },
  {
    id: 'dustyblue', name: tx('Dusty Blue'), note: tx('Powder blue with silver'),
    fonts: ['Great+Vibes', CORM], script: "'Great Vibes'", serif: "'Cormorant Garamond'", deco: 'flowers',
    vars: {
      '--color-primary': '#7d97b3', '--color-primary-light': '#d3dfeb', '--color-accent': '#a3aeb9', '--color-accent-light': '#e2e7ec',
      '--color-heading': '#4f6a88', '--inv-paper': '#fbfcfd', '--inv-paper-2': '#ebf0f5', '--inv-ink': '#2e3a48',
      '--inv-bg-1': '#f1f5f9', '--inv-bg-2': '#e1e8ef',
    },
  },
  {
    id: 'burgundy', name: tx('Burgundy and Gold'), note: tx('Deep wine with gold, rich and formal'),
    fonts: ['Italianno', 'Libre+Baskerville:ital,wght@0,400;0,700;1,400'], script: "'Italianno'", serif: "'Libre Baskerville'", deco: 'corners',
    vars: {
      '--color-primary': '#7a2333', '--color-primary-light': '#e8c4c8', '--color-accent': '#c19a4b', '--color-accent-light': '#efd9a6',
      '--color-heading': '#7a2333', '--inv-paper': '#fffaf3', '--inv-paper-2': '#f4e7d6', '--inv-ink': '#3d1f24',
      '--inv-bg-1': '#f7ede4', '--inv-bg-2': '#ead8c9',
    },
  },
  {
    id: 'protea', name: tx('Protea Bloom'), note: tx('King protea pink and fynbos green'),
    fonts: ['Allura', 'Marcellus'], script: "'Allura'", serif: "'Marcellus'", deco: 'flowers',
    vars: {
      '--color-primary': '#c25a7c', '--color-primary-light': '#f3c9d6', '--color-accent': '#6f8a5c', '--color-accent-light': '#cfdcc0',
      '--color-heading': '#a63f62', '--inv-paper': '#fffbf8', '--inv-paper-2': '#f7e9e5', '--inv-ink': '#3e2a2e',
      '--inv-bg-1': '#fbf1ee', '--inv-bg-2': '#f0e0dc',
    },
  },
]

export const DEFAULT_DESIGN = 'classic'

export function findDesign(id) {
  return INVITE_DESIGNS.find((d) => d.id === id) || INVITE_DESIGNS[0]
}

// CSS variables for a design: fonts first, then its colours.
export function designVars(design) {
  return {
    '--inv-script': `${design.script}, 'Pinyon Script', cursive`,
    '--inv-serif': `${design.serif}, 'Cormorant Garamond', Georgia, serif`,
    ...design.vars,
  }
}

// Loads the fonts for the given designs from Google Fonts, once each.
export function loadDesignFonts(designs) {
  if (typeof document === 'undefined') return
  const families = [...new Set(designs.flatMap((d) => d.fonts))]
    .filter((f) => !document.getElementById(`invite-font-${f.split(':')[0]}`))
  if (!families.length) return
  families.forEach((f) => {
    const marker = document.createElement('meta')
    marker.id = `invite-font-${f.split(':')[0]}`
    document.head.appendChild(marker)
  })
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&')}&display=swap`
  document.head.appendChild(link)
}
