// Download every guest and every RSVP reply as a CSV that opens in Excel or
// Google Sheets: for the caterer, the venue and the couple's own records.

// Guests type some of this text themselves. A cell that starts with = + - @
// could run as a formula in Excel, so those get a leading apostrophe.
function cell(value) {
  let s = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const day = (iso) => (iso ? String(iso).slice(0, 10) : '')

export function buildRsvpCsv({ guests, responses, labels }) {
  const L = labels
  // newest reply per guest (responses arrive newest first)
  const latest = new Map()
  for (const r of responses) if (r.guest_id && !latest.has(r.guest_id)) latest.set(r.guest_id, r)

  const rows = [[L.name, L.family, L.phone, L.email, L.reply, L.allergies, L.note, L.song, L.message, L.repliedOn]]
  const sorted = [...guests].sort((a, b) =>
    String(a.group || '').localeCompare(String(b.group || '')) || String(a.name || '').localeCompare(String(b.name || '')))
  for (const g of sorted) {
    const r = latest.get(g.id)
    rows.push([
      g.name, g.group || '', g.phone || '', g.email || '',
      r ? (r.attending ? L.coming : L.notComing) : L.noReply,
      r?.attending ? (r.allergies || []).join('; ') : '',
      r?.attending ? r.allergy_note || '' : '',
      r?.song || '', r?.message || '', r ? day(r.created_at) : '',
    ])
  }
  // Replies from the open link that are not matched to a guest yet.
  const known = new Set(guests.map((g) => g.id))
  for (const r of responses) {
    if (r.guest_id && known.has(r.guest_id)) continue
    rows.push([
      r.name, L.openLink, r.contact || '', '',
      r.attending ? L.coming : L.notComing,
      r.attending ? (r.allergies || []).join('; ') : '',
      r.attending ? r.allergy_note || '' : '',
      r.song || '', r.message || '', day(r.created_at),
    ])
  }
  // BOM so Excel reads names like "Zoë" and "Nomvuyo" correctly.
  return `﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`
}

export function downloadCsv(text, filename) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
