// The invitation card's wording, line by line. Plain JavaScript with no
// browser or React imports, so it can be shared and tested anywhere.

import { sayList } from './namePronounce'

export function coupleNames(p1, p2) {
  return [p1, p2].filter(Boolean).join(' & ') || 'We'
}

export function formatLongDate(iso) {
  if (!iso) return ''
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

// Opening wordings the couple can pick: the line above their names and the
// line below. The card itself is always in English.
export const WORDINGS = [
  { id: 'classic', top: 'Together with their families', bottom: 'invite you to celebrate their wedding' },
  { id: 'honour', top: 'Together with their families', bottom: 'request the honour of your presence at their marriage' },
  { id: 'joy', top: 'With joy in their hearts', bottom: 'request the pleasure of your company at their wedding' },
  { id: 'join', top: 'Please join us to celebrate the marriage of', bottom: '' },
  { id: 'hearts', top: 'Two hearts, one love', bottom: 'invite you to share in their joy' },
  { id: 'grace', top: 'By the grace of God', bottom: 'invite you to witness their marriage vows' },
  { id: 'party', top: '', bottom: 'are getting married and would love you to be there' },
  { id: 'story', top: 'Because you are part of their story', bottom: 'invite you to celebrate the next chapter' },
  { id: 'parents', top: 'Along with their parents', bottom: 'joyfully invite you to their wedding celebration' },
  { id: 'company', top: 'The pleasure of your company is requested at the wedding of', bottom: '' },
]

export const findWording = (id) => WORDINGS.find((w) => w.id === id) || WORDINGS[0]

// The card, line by line. `show` is printed, `say` is read out loud.
// page: { partner1, partner2, wedding_date, details, guests }
export function buildInviteLines(page) {
  if (!page) return []
  const d = page.details || {}
  const guests = Array.isArray(page.guests) ? page.guests : []
  const names = coupleNames(page.partner1, page.partner2)
  const dateText = formatLongDate(page.wedding_date)
  const rsvpByText = formatLongDate(d.rsvpBy)
  const out = []

  if (guests.length) {
    const who = guests.map((g) => String(g.name || '').split(' ')[0]).filter(Boolean)
      .join(guests.length > 2 ? ', ' : ' and ')
    if (who) out.push({ k: 'dear', show: `Dear ${who}`, say: `Dear ${who}.` })
  }
  const w = findWording(d.wording)
  if (w.top) out.push({ k: 'fam', show: w.top, say: w.top.endsWith(' of') ? w.top : `${w.top},` })
  out.push({ k: 'names', show: names, say: w.bottom ? names.replace('&', 'and') : `${names.replace('&', 'and')},` })
  if (w.bottom) out.push({ k: 'invite', show: w.bottom, say: `${w.bottom},` })
  if (dateText) out.push({ k: 'date', show: dateText, say: `on ${dateText}.` })
  if (d.ceremonyTime || d.receptionTime) {
    const show = [d.ceremonyTime && `Ceremony ${d.ceremonyTime}`, d.receptionTime && `Reception ${d.receptionTime}`].filter(Boolean).join('  ·  ')
    const say = [d.ceremonyTime && `The ceremony starts at ${d.ceremonyTime}`, d.receptionTime && `the reception at ${d.receptionTime}`].filter(Boolean).join(', and ')
    out.push({ k: 'time', show, say: `${say}.` })
  }
  if (d.venueName || d.venueAddress) {
    const where = [d.venueName, d.venueAddress].filter(Boolean).join(', ')
    out.push({ k: 'venue', show: where, say: `At ${where}.` })
  }
  if (d.dressCode) out.push({ k: 'dress', show: `Dress code: ${d.dressCode}`, say: `The dress code is ${d.dressCode}.` })
  if (d.welcome) out.push({ k: 'welcome', show: d.welcome, say: d.welcome })
  if (rsvpByText) out.push({ k: 'rsvp', show: `Kindly reply by ${rsvpByText}`, say: `Kindly reply by ${rsvpByText}.` })
  return out
}

// What the couple's recording says: a short opening, then every card line
// except the personal "Dear ..." line (one recording serves every guest).
// keys[i] names the card line that texts[i] reads.
export function recordingScript(page) {
  if (!page) return { keys: [], texts: [], fp: '' }
  const names = coupleNames(page.partner1, page.partner2).replace('&', 'and')
  const lines = buildInviteLines({ ...page, guests: [] })
  const keys = ['intro', ...lines.map((l) => l.k)]
  const texts = [`You have mail from ${names}.`, ...lines.map((l) => l.say)]
  // how the names are said is part of the recording too
  const say = sayList(page.details?.voice?.say)
    .map(([w, v]) => `${w}=${v.as}${v.as === 'spell' ? `:${String(v.spell).trim()}` : ''}`).sort().join(',')
  return { keys, texts, fp: fingerprint(texts.join('|') + (say ? `#${say}` : '')) }
}

// Does the couple's saved recording still match their invitation?
// 'none' (never recorded), 'ok', or 'outdated' (words, date, venue or
// how a name is said changed since). page: { partner1, partner2, wedding_date, details }
export function recordingStatus(page) {
  const rec = page?.details?.recording
  if (!rec?.url) return 'none'
  return rec.fp === recordingScript(page).fp ? 'ok' : 'outdated'
}

// Short text fingerprint, so an old recording is not played after the
// couple changes their wording, date or venue.
export function fingerprint(s) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
