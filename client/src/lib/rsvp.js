// Online RSVP helpers shared by the couple's Invitations page and the public
// guest page (/rsvp/:slug). The database side is SUPABASE_MIGRATION_rsvp.sql.
import { supabase } from './supabase'
import { tx } from '../i18n/I18nContext'
import { coupleNames, formatLongDate } from './inviteCard'

export { coupleNames, formatLongDate }

// Links point at whichever site the couple is using (the live site, or the
// local preview while testing).
export const SITE_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://hitchedsa.co.za'

// Common allergies and needs a guest can tick. Stored in English.
export const ALLERGENS = [
  tx('Nuts'), tx('Peanuts'), tx('Shellfish'), tx('Fish'), tx('Gluten'), tx('Dairy'),
  tx('Eggs'), tx('Soy'), tx('Sesame'), tx('Vegetarian'), tx('Vegan'), tx('Halaal'), tx('Kosher'),
]

// Random, URL-safe token (128 bits). Used for personal invite links.
export function makeToken() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// "stephan-and-tineke-k3x9" style address. The random ending stops anyone
// guessing a couple's page from their names.
export function makeSlug(p1, p2) {
  const clean = (s) => (s || '').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)
  const names = [clean(p1), clean(p2)].filter(Boolean).join('-and-') || 'our-wedding'
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  let tail = ''
  for (const b of bytes) tail += chars[b % chars.length]
  return `${names}-${tail}`
}

export const pageUrl = (slug) => `${SITE_ORIGIN}/rsvp/${slug}`
export const inviteUrl = (slug, token) => `${pageUrl(slug)}?i=${encodeURIComponent(token)}`


export function inviteMessage({ names, guestName, url, date }) {
  const hello = guestName ? `Hi ${guestName}!` : 'Hi!'
  const when = date ? ` on ${formatLongDate(date)}` : ''
  return `${hello} ${names} would love you to join our wedding${when}. ` +
    `Please open your invitation and let us know if you can make it: ${url}`
}

// WhatsApp opens with the message filled in. With a number it opens that chat,
// otherwise the guest is picked in WhatsApp.
export function whatsappLink(phone, text) {
  let digits = (phone || '').replace(/\D/g, '')
  if (digits.startsWith('0') && digits.length === 10) digits = `27${digits.slice(1)}` // SA local number
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function emailLink(email, subject, text) {
  return `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
}


// A gentle nudge for guests who have not replied yet.
export function reminderMessage({ names, guestName, url, rsvpBy }) {
  const hello = guestName ? `Hi ${guestName}!` : 'Hi!'
  const by = rsvpBy ? ` by ${formatLongDate(rsvpBy)}` : ''
  return `${hello} Just a friendly reminder from ${names}: please let us know${by} if you can make it to our wedding. ` +
    `It only takes a minute: ${url}`
}

export function wazeLink(address) {
  return `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`
}

export function mapsLink(address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}
export function mapsEmbed(address) {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`
}

// ─── Guest side (no sign-in) ─────────────────────────────────────────────────

export async function fetchRsvpPage(slug, token) {
  const { data, error } = await supabase.rpc('get_rsvp_page', { p_slug: slug, p_token: token || null })
  if (error) throw error
  return data
}

export async function sendRsvp(slug, token, replies, extra) {
  const { data, error } = await supabase.rpc('submit_rsvp', {
    p_slug: slug, p_token: token || null, p_replies: replies, p_extra: extra || {},
  })
  if (error) throw error
  return data
}
