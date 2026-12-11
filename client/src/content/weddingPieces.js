// The pieces of a wedding shown on the Wedding Builder page.
//
// Each piece links to the rest of the planner:
//   taskWords  checklist tasks whose label contains any of these words belong
//              to this piece (matched case-insensitively, as whole words), so
//              the builder can show and tick them, and the checklist can show
//              who was chosen.
//   budgetId   the budget category this piece is paid from.
//   shortlist  which saved shortlist to offer as a quick pick ('venue' or
//              'supplier').
//   timeLabel  optional extra time field, e.g. the ceremony time for the venue.
//   image      the card photo. It shows in black and white until the piece is
//              chosen, then colours in.

import { tx } from '../i18n/I18nContext'

const RINGS_IMAGE = 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=70'
const CUSTOM_IMAGE = '/images/articles/wedding-flowers-south-africa.jpg'

export const PIECES = [
  { key: 'venue',        label: tx('Venue'),               icon: 'building',  taskWords: ['venue', 'venues'],               budgetId: 'venue',       shortlist: 'venue',    timeLabel: tx('Ceremony time'), image: '/images/venue-types/wine-farm.jpg' },
  { key: 'officiant',    label: tx('Marriage Officer'),    icon: 'book',      taskWords: ['officiant', 'marriage officer'], budgetId: 'other',       image: '/images/articles/legal-requirements-marriage-south-africa.jpg' },
  { key: 'photographer', label: tx('Photographer'),        icon: 'camera',    taskWords: ['photographer', 'photographers'], budgetId: 'photography', shortlist: 'supplier', image: '/images/articles/wedding-photographer-south-africa.jpg' },
  { key: 'videographer', label: tx('Videographer'),        icon: 'camera',    taskWords: ['videographer'],                  budgetId: 'photography', shortlist: 'supplier', image: '/images/suppliers/photographers.jpg' },
  { key: 'catering',     label: tx('Catering'),            icon: 'utensils',  taskWords: ['caterer', 'menu'],               budgetId: 'catering',    shortlist: 'supplier', image: '/images/suppliers/caterers.jpg' },
  { key: 'dj',           label: tx('DJ or Band'),          icon: 'music',     taskWords: ['dj', 'band'],                    budgetId: 'dj',          shortlist: 'supplier', image: '/images/suppliers/djs.jpg' },
  { key: 'florist',      label: tx('Florist'),             icon: 'flower',    taskWords: ['florist'],                       budgetId: 'flowers',     shortlist: 'supplier', image: '/images/suppliers/florists.jpg' },
  { key: 'decor',        label: tx('Décor & Styling'),     icon: 'sparkles',  taskWords: ['theme', 'decor', 'décor'],       budgetId: 'decor',       shortlist: 'supplier', image: '/images/suppliers/decor.jpg' },
  { key: 'cake',         label: tx('Cake'),                icon: 'cake',      taskWords: ['cake', 'dessert'],               budgetId: 'cake',        shortlist: 'supplier', image: '/images/suppliers/cakes.jpg' },
  { key: 'dress',        label: tx('Dress'),               icon: 'dress',     taskWords: ['dress', 'dresses'],              budgetId: 'dress',       shortlist: 'supplier', image: '/images/articles/wedding-dresses-south-africa.jpg' },
  { key: 'attire',       label: tx('Suits & Attire'),      icon: 'user',      taskWords: ['suit', 'suits'],                 budgetId: 'dress',       image: '/images/articles/lobola-traditional-weddings-guide.jpg' },
  { key: 'beauty',       label: tx('Hair & Makeup'),       icon: 'star',      taskWords: ['makeup', 'hair'],                budgetId: 'other',       shortlist: 'supplier', image: '/images/suppliers/makeup.jpg' },
  { key: 'transport',    label: tx('Transport'),           icon: 'car',       taskWords: ['transport'],                     budgetId: 'transport',   shortlist: 'supplier', image: '/images/suppliers/cars.jpg' },
  { key: 'rings',        label: tx('Rings'),               icon: 'gem',       taskWords: ['rings'],                         budgetId: 'other',       image: RINGS_IMAGE },
  { key: 'stationery',   label: tx('Invitations & RSVP'),  icon: 'mail',      taskWords: ['invitations', 'save-the-dates'], budgetId: 'other',       image: '/images/articles/small-wedding-ideas-south-africa.jpg' },
  { key: 'honeymoon',    label: tx('Honeymoon'),           icon: 'globe',     taskWords: ['honeymoon'],                     budgetId: 'other',       image: '/images/venue-types/beach.jpg' },
]

export const STATUSES = {
  open:        { label: tx('Not chosen yet') },
  considering: { label: tx('Considering') },
  booked:      { label: tx('Booked') },
}

export const EMPTY_BUILDER = { items: {}, custom: [] }

// Builder data saved in older formats (or missing) always comes back usable.
export function normaliseBuilder(raw) {
  if (!raw || typeof raw !== 'object') return EMPTY_BUILDER
  return {
    items:  raw.items && typeof raw.items === 'object' ? raw.items : {},
    custom: Array.isArray(raw.custom) ? raw.custom : [],
  }
}

// Every piece the couple sees: the standard ones plus any they added.
export function allPieces(builder) {
  const custom = (builder?.custom || []).map((c) => ({
    key: c.key, label: c.label, icon: 'sparkles', taskWords: [], custom: true, image: CUSTOM_IMAGE,
  }))
  return [...PIECES, ...custom]
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// True when a checklist task label belongs to the given piece.
export function taskMatchesPiece(label, piece) {
  if (!label || !piece?.taskWords?.length) return false
  return piece.taskWords.some((w) =>
    new RegExp(`(^|[^\\p{L}])${escapeRe(w)}([^\\p{L}]|$)`, 'iu').test(label)
  )
}

// The pieces a checklist task belongs to (usually zero or one).
export function piecesForTask(label, builder) {
  return allPieces(builder).filter((p) => taskMatchesPiece(label, p))
}

// The "Book ..." task for a piece, ticked when the piece is marked booked.
export function bookingTaskFor(piece, checklist) {
  return checklist.find((t) => /^book\b/i.test(t.label) && taskMatchesPiece(t.label, piece)) || null
}
