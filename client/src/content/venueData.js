// Venue directory data: the researched venue lists and area guides that sit
// under each province guide. One file per province in ./venues/ exporting
// VENUES and AREA_GUIDES. A province without a file falls back to the short
// list in provinces.js, so a missing file never breaks a page.
import { PROVINCES, PROVINCE_LIST } from './provinces'

const files = import.meta.glob('./venues/*.js', { eager: true })

const bySlug = {}
for (const [path, mod] of Object.entries(files)) {
  const slug = path.split('/').pop().replace(/\.js$/, '')
  bySlug[slug] = mod
}

// Provinces whose venue lists were researched in the December 2026 refresh.
export const RESEARCHED = new Set(Object.keys(bySlug).filter((s) => bySlug[s].VENUES?.length))

const YEAR = 2026

// Venues for a province: the researched list when present, otherwise the
// original featured venues.
export function provinceVenues(slug) {
  const mod = bySlug[slug]
  if (mod?.VENUES?.length) return mod.VENUES
  return PROVINCES[slug]?.venues || []
}

// Area guides that have enough venues to stand as their own page.
export function areaGuides(slug) {
  const mod = bySlug[slug]
  const venues = provinceVenues(slug)
  return (mod?.AREA_GUIDES || [])
    .map((a) => ({ ...a, province: slug, venues: venues.filter((v) => v.areaSlug === a.slug) }))
    .filter((a) => a.venues.length >= 4)
}

export function areaGuide(provinceSlug, areaSlug) {
  return areaGuides(provinceSlug).find((a) => a.slug === areaSlug) || null
}

// Search-matching titles. People type "wedding venues western cape", so the
// phrase leads; the venue count and year earn the click.
export function provinceMetaTitle(p) {
  const n = provinceVenues(p.slug).length
  return `Wedding Venues ${p.shortName}: ${n} Best Venues & Prices (${YEAR})`
}

export function areaMetaTitle(a) {
  const plain = a.name.replace(/^the /, '')
  return `Wedding Venues ${plain}: ${a.venues.length} Venues & Prices (${YEAR})`
}

export function totalVenues() {
  return PROVINCE_LIST.reduce((n, p) => n + provinceVenues(p.slug).length, 0)
}

// Rounded down to a tidy figure for the title ("280+"), so it never overstates.
export function hubMetaTitle() {
  const n = totalVenues()
  const tidy = n >= 100 ? `${Math.floor(n / 10) * 10}+` : String(n)
  return `Wedding Venues in South Africa: ${tidy} Venues by Province (${YEAR})`
}

export const HUB_DESCRIPTION =
  'Find wedding venues in South Africa by province and area: wine farms, beach venues, bush lodges and barns, with real price ranges, best months and booking tips.'

export const AREA_ROUTES = PROVINCE_LIST.flatMap((p) =>
  areaGuides(p.slug).map((a) => ({ province: p, area: a }))
)
