import { Fragment, useMemo, useState } from 'react'
import AdBanner from './AdBanner'

const STYLE_LABELS = {
  vineyard: 'Vineyard', garden: 'Garden', beach: 'Beach', mountain: 'Mountain', bush: 'Bush',
  forest: 'Forest', barn: 'Barn', city: 'City', heritage: 'Heritage', chapel: 'Chapel',
  lakeside: 'Lakeside', riverside: 'Riverside', farm: 'Farm', luxury: 'Luxury',
  budget: 'Budget-friendly', intimate: 'Small & intimate',
}

const slugId = (s) => 'venue-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

// Venue files store capacity either as a number or as text.
const capacityText = (c) => (typeof c === 'number' ? `Up to ${c} guests` : c)

export function VenueCard({ v, shareUrl }) {
  return (
    <div id={slugId(v.name)} className="card p-5 scroll-mt-24">
      <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--color-heading)' }}>{v.name}</h3>
      <p className="text-xs mb-2" style={{ color: 'var(--color-primary)' }}>{v.area} · {v.type}</p>
      <p className="text-sm leading-relaxed mb-2" style={{ color: 'var(--color-text-muted)' }}>{v.description}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
        {v.capacity && <span><strong style={{ color: 'var(--color-text)' }}>Capacity:</strong> {capacityText(v.capacity)}</span>}
        {v.priceBand && <span><strong style={{ color: 'var(--color-text)' }}>Price:</strong> {v.priceBand}</span>}
        {v.website && (
          <a href={v.website} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline" style={{ color: 'var(--color-primary)' }}>
            Visit website →
          </a>
        )}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`Look at ${v.name} in ${v.area} for our wedding\n${shareUrl}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
          style={{ color: '#25D366' }}
        >
          Share on WhatsApp
        </a>
      </div>
    </div>
  )
}

// Full venue list with style filter chips. The prerendered HTML always holds
// every venue (filter starts on "All"), so crawlers see the whole list.
export default function VenueDirectory({ venues, shareUrl, adSlot }) {
  const [style, setStyle] = useState('all')

  const styles = useMemo(() => {
    const count = {}
    for (const v of venues) for (const s of v.style || []) count[s] = (count[s] || 0) + 1
    return Object.keys(STYLE_LABELS).filter((s) => count[s] >= 2)
  }, [venues])

  const shown = style === 'all' ? venues : venues.filter((v) => (v.style || []).includes(style))

  return (
    <>
      {styles.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter venues by style">
          {['all', ...styles].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyle(s)}
              aria-pressed={style === s}
              className="text-xs px-3 py-1.5 rounded-full border transition-colors"
              style={
                style === s
                  ? { background: 'var(--color-primary)', color: '#fff', borderColor: 'var(--color-primary)' }
                  : { borderColor: 'var(--color-border)', color: 'var(--color-text)' }
              }
            >
              {s === 'all' ? `All (${venues.length})` : STYLE_LABELS[s]}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-5">
        {shown.map((v, i) => (
          <Fragment key={v.name}>
            <VenueCard v={v} shareUrl={shareUrl} />
            {adSlot && i === 5 && <AdBanner slot={adSlot} size="leaderboard" />}
          </Fragment>
        ))}
      </div>
    </>
  )
}

// schema.org ItemList of the venues, so Google can read the list as a list of
// real places.
export function venueListSchema(venues, url, name) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url,
    numberOfItems: venues.length,
    itemListElement: venues.map((v, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'EventVenue',
        name: v.name,
        description: v.description,
        address: { '@type': 'PostalAddress', addressLocality: v.area, addressCountry: 'ZA' },
        ...(v.website ? { url: v.website } : {}),
        ...(v.capacity && /\d/.test(String(v.capacity)) ? { maximumAttendeeCapacity: Math.max(...String(v.capacity).match(/\d[\d,]*/g).map((n) => Number(n.replace(/,/g, '')))) } : {}),
      },
    })),
  }
}
