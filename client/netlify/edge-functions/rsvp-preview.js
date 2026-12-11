// Link previews for wedding invitations (/rsvp/<slug>).
//
// When a couple shares their invite on WhatsApp, Facebook or by SMS, the app
// shows a preview card built from the page's <head>. The site is a single page
// app, so without this every invite would preview as plain "HitchedSA". This
// edge function adds the couple's names, the date and an invitation image to
// the page before it is sent.
//
// Safe by design:
//  - It only reads what the guest page itself shows (the get_rsvp_page RPC,
//    called without a personal token, so no guest names ever appear).
//  - Pages that are switched off, unknown slugs, slow or failed lookups and any
//    error all fall back to the normal page, unchanged.

const SLUG = /^[a-z0-9-]{6,80}$/

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function longDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  if (!m) return ''
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12))
  return d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function previewTags(page, pageUrl, origin) {
  const p1 = String(page.partner1 || '').trim()
  const p2 = String(page.partner2 || '').trim()
  const names = p1 && p2 ? `${p1} & ${p2}` : p1 || p2
  if (!names) return null
  const title = `${names} are getting married`
  const when = longDate(page.wedding_date)
  const venue = String(page.details?.venueName || '').trim()
  const description = [
    'You are invited to celebrate with us',
    when ? ` on ${when}` : '',
    venue ? ` at ${venue}` : '',
    '. Tap to open your invitation and RSVP.',
  ].join('')
  const image = `${origin}/images/invite-share.jpg`
  return {
    title,
    head: [
      `<meta name="description" content="${esc(description)}" />`,
      '<meta property="og:type" content="website" />',
      '<meta property="og:site_name" content="HitchedSA" />',
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:url" content="${esc(pageUrl)}" />`,
      `<meta property="og:image" content="${esc(image)}" />`,
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      '<meta property="og:image:alt" content="A wedding invitation card" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      `<meta name="twitter:title" content="${esc(title)}" />`,
      `<meta name="twitter:description" content="${esc(description)}" />`,
      `<meta name="twitter:image" content="${esc(image)}" />`,
    ].join('\n    '),
  }
}

export function injectTags(html, tags) {
  if (!html.includes('</head>')) return html
  // Replacer functions so a "$" in a couple's names is never treated as a replace pattern.
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(tags.title)}</title>`)
  // drop any default description/social tags so ours are the only ones
  out = out.replace(/\s*<meta (?:name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/g, '')
  return out.replace('</head>', () => `    ${tags.head}\n  </head>`)
}

const env = (k) => {
  try { return globalThis.Netlify?.env?.get(k) || '' } catch { return '' }
}

export default async function rsvpPreview(request, context) {
  const response = await context.next()
  try {
    if (request.method !== 'GET') return response
    if (!(response.headers.get('content-type') || '').includes('text/html')) return response
    const url = new URL(request.url)
    const slug = decodeURIComponent(url.pathname.split('/')[2] || '').toLowerCase()
    if (!SLUG.test(slug)) return response

    const base = env('VITE_SUPABASE_URL')
    const key = env('VITE_SUPABASE_ANON_KEY')
    if (!base || !key) return response

    const res = await fetch(`${base.replace(/\/$/, '')}/rest/v1/rpc/get_rsvp_page`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_slug: slug, p_token: null }),
      signal: AbortSignal.timeout(1200),
    })
    if (!res.ok) return response
    const page = await res.json()
    if (!page || typeof page !== 'object') return response

    const tags = previewTags(page, `${url.origin}/rsvp/${slug}`, url.origin)
    if (!tags) return response

    const html = await response.text()
    const headers = new Headers(response.headers)
    headers.delete('content-length')
    headers.delete('content-encoding')
    headers.delete('etag')
    headers.set('cache-control', 'public, max-age=0, must-revalidate')
    return new Response(injectTags(html, tags), { status: response.status, headers })
  } catch {
    // Body untouched until the very end, so the original page can still go out.
    return response.bodyUsed ? context.next() : response
  }
}

export const config = { path: '/rsvp/*' }
