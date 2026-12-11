// "Add to calendar" for the guest invitation page: a Google Calendar link and
// an .ics file (Apple Calendar, Outlook, Samsung and most others).
// South Africa has no daylight saving, so wedding times are always UTC+2.

const SA_OFFSET_H = 2
const pad = (n) => String(n).padStart(2, '0')
const isTime = (t) => /^\d{2}:\d{2}/.test(t || '')

// Start and end of the wedding. With a ceremony time it is a timed event that
// runs to the reception plus five hours (or six hours after the ceremony);
// without a time it is an all-day event.
export function weddingSpan(date, ceremonyTime, receptionTime) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date || ''))
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (!isTime(ceremonyTime)) {
    const next = new Date(Date.UTC(y, mo - 1, d + 1))
    return { allDay: true, start: `${m[1]}${m[2]}${m[3]}`, end: `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}` }
  }
  const at = (t) => {
    const [h, mi] = t.slice(0, 5).split(':').map(Number)
    return new Date(Date.UTC(y, mo - 1, d, h - SA_OFFSET_H, mi))
  }
  const start = at(ceremonyTime)
  let end = new Date(start.getTime() + 6 * 3600e3)
  if (isTime(receptionTime)) {
    const rec = at(receptionTime)
    if (rec > start) end = new Date(rec.getTime() + 5 * 3600e3)
  }
  const fmt = (x) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00Z`
  return { allDay: false, start: fmt(start), end: fmt(end) }
}

export function googleCalendarLink({ title, span, details, location }) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${span.start}/${span.end}` })
  if (details) q.set('details', details)
  if (location) q.set('location', location)
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}

const icsText = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

// Long lines must be folded at 75 octets (RFC 5545).
function fold(line) {
  const out = []
  let rest = line
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ` ${rest.slice(74)}` }
  out.push(rest)
  return out.join('\r\n')
}

export function icsFile({ title, span, details, location, uid }) {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const when = span.allDay
    ? [`DTSTART;VALUE=DATE:${span.start}`, `DTEND;VALUE=DATE:${span.end}`]
    : [`DTSTART:${span.start}`, `DTEND:${span.end}`]
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HitchedSA//Wedding invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid || `${span.start}`}@hitchedsa.co.za`,
    `DTSTAMP:${now}`,
    ...when,
    `SUMMARY:${icsText(title)}`,
    details ? `DESCRIPTION:${icsText(details)}` : null,
    location ? `LOCATION:${icsText(location)}` : null,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, 'TRIGGER:-P1D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean)
  return `${lines.map(fold).join('\r\n')}\r\n`
}

export function downloadIcs(event, filename = 'wedding.ics') {
  const blob = new Blob([icsFile(event)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
