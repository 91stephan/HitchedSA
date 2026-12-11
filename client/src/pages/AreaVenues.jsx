import { Link, Navigate, useParams } from 'react-router-dom'
import AdBanner from '../components/AdBanner'
import ShareButtons from '../components/ShareButtons'
import Icon from '../components/Icon'
import PageHero, { HeroText } from '../components/PageHero'
import PageBackdrop from '../components/PageBackdrop'
import VenueDirectory, { venueListSchema } from '../components/VenueDirectory'
import { useMeta } from '../hooks/useMeta'
import { PROVINCES } from '../content/provinces'
import { areaGuide, areaGuides, areaMetaTitle } from '../content/venueData'

// One area inside a province, e.g. /wedding-venues/western-cape/stellenbosch.
// Built from src/content/venues/<province>.js (AREA_GUIDES + VENUES).

function buildSchema(p, a, url, title) {
  return [
    venueListSchema(a.venues, url, `Wedding venues in ${a.name}`),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: title,
      description: a.metaDescription,
      author: { '@type': 'Organization', name: 'HitchedSA', url: 'https://hitchedsa.co.za' },
      publisher: { '@type': 'Organization', name: 'HitchedSA', url: 'https://hitchedsa.co.za' },
      url,
      image: `https://hitchedsa.co.za${p.image}`,
      inLanguage: 'en-ZA',
      datePublished: '2026-12-11',
      dateModified: '2026-12-11',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: a.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://hitchedsa.co.za/' },
        { '@type': 'ListItem', position: 2, name: 'Wedding Venues', item: 'https://hitchedsa.co.za/wedding-venues' },
        { '@type': 'ListItem', position: 3, name: p.name, item: `https://hitchedsa.co.za/wedding-venues/${p.slug}` },
        { '@type': 'ListItem', position: 4, name: a.name.replace(/^the /, ''), item: url },
      ],
    },
  ]
}

const H2 = ({ children }) => (
  <h2 className="font-display text-2xl font-bold mb-4" style={{ color: 'var(--color-heading)' }}>{children}</h2>
)

export default function AreaVenues() {
  const { slug, area } = useParams()
  const p = PROVINCES[slug]
  const a = p ? areaGuide(slug, area) : null
  const path = a ? `/wedding-venues/${slug}/${a.slug}` : `/wedding-venues/${slug || ''}`
  const url = `https://hitchedsa.co.za${path}`
  const title = a ? areaMetaTitle(a) : 'Wedding Venues'

  useMeta({
    title,
    description: a ? a.metaDescription : undefined,
    url: path,
    image: p ? p.image : undefined,
  })

  if (!p) return <Navigate to="/wedding-venues" replace />
  if (!a) return <Navigate to={`/wedding-venues/${slug}`} replace />

  const siblings = areaGuides(slug).filter((o) => o.slug !== a.slug)
  const nearby = (a.nearby || []).map((s) => siblings.find((o) => o.slug === s)).filter(Boolean)
  const rest = siblings.filter((o) => !nearby.includes(o))
  const plain = a.name.replace(/^the /, '')

  return (
    <>
    <PageBackdrop src={p.image} strength={0.1} />
    <PageHero image={p.image} minHeight={400}>
      <HeroText
        kicker={`${p.name} Wedding Venues`}
        title={`Wedding Venues in ${a.name}`}
        subtitle={`${a.tagline}. ${a.venues.length} venues, real prices and local advice.`}
        meta="Updated December 2026"
      />
    </PageHero>
    <div className="max-w-4xl mx-auto px-4 pb-12 animate-fade-in">

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildSchema(p, a, url, title)) }}
      />

      <nav className="text-xs mb-6 text-center" style={{ color: 'var(--color-text-muted)' }}>
        <Link to="/" className="hover:underline">Home</Link>
        <span className="mx-1">›</span>
        <Link to="/wedding-venues" className="hover:underline">Wedding Venues</Link>
        <span className="mx-1">›</span>
        <Link to={`/wedding-venues/${p.slug}`} className="hover:underline">{p.name}</Link>
        <span className="mx-1">›</span>
        <span style={{ color: 'var(--color-text)' }}>{plain}</span>
      </nav>

      <div className="mb-8">
        <ShareButtons title={`Wedding Venues in ${a.name}`} url={url} />
      </div>

      <div className="space-y-14" style={{ color: 'var(--color-text)', lineHeight: 1.8 }}>

        <section>
          {a.intro.map((para, i) => (
            <p key={i} className="text-sm mb-4">{para}</p>
          ))}
          <a href="#venues" className="btn-outline text-sm inline-flex items-center gap-2 mt-2">
            <Icon name="map" size={16} /> Jump to the {a.venues.length} venues
          </a>
        </section>

        {a.whyMarryHere?.length > 0 && (
          <section>
            <H2>Why Couples Choose {plain}</H2>
            <ul className="space-y-2">
              {a.whyMarryHere.map((t, i) => (
                <li key={i} className="text-sm flex gap-2" style={{ color: 'var(--color-text-muted)' }}>
                  <Icon name="check" size={16} className="shrink-0 mt-1" style={{ color: 'var(--color-accent)' }} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <AdBanner slot={`area-${p.slug}-${a.slug}-mid-1`} size="leaderboard" />

        <section id="venues" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold mb-2" style={{ color: 'var(--color-heading)' }}>
            {a.venues.length} Wedding Venues in {a.name}
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
            Real, operating venues, checked December 2026. Confirm packages and dates with each venue directly.
          </p>
          <VenueDirectory venues={a.venues} shareUrl={url} adSlot={`area-${p.slug}-${a.slug}-venues`} />
        </section>

        {a.pricing?.length > 0 && (
          <section>
            <H2>What a Wedding in {plain} Costs</H2>
            <div className="card p-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th className="text-left py-2 pr-4 font-semibold" style={{ color: 'var(--color-heading)' }}>Item</th>
                    <th className="text-left py-2 font-semibold" style={{ color: 'var(--color-heading)' }}>Typical range</th>
                  </tr>
                </thead>
                <tbody>
                  {a.pricing.map((row) => (
                    <tr key={row.item} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td className="py-2.5 pr-4" style={{ color: 'var(--color-text)' }}>{row.item}</td>
                      <td className="py-2.5 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>{row.range}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>
              Ranges are indicative for 2026 and vary by season, day of the week and guest count.
            </p>
          </section>
        )}

        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {a.bestTime && (
              <div className="card p-5">
                <h3 className="font-semibold text-sm mb-1 flex items-center gap-2" style={{ color: 'var(--color-accent)' }}>
                  <Icon name="sun" size={16} /> Best time to marry
                </h3>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{a.bestTime}</p>
              </div>
            )}
            {a.gettingThere && (
              <div className="card p-5">
                <h3 className="font-semibold text-sm mb-1 flex items-center gap-2" style={{ color: 'var(--color-accent)' }}>
                  <Icon name="map" size={16} /> Getting there
                </h3>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{a.gettingThere}</p>
              </div>
            )}
          </div>
        </section>

        {a.tips?.length > 0 && (
          <section>
            <H2>Booking Tips for {plain}</H2>
            <ul className="text-sm space-y-2 list-disc list-inside" style={{ color: 'var(--color-text-muted)' }}>
              {a.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </section>
        )}

        <AdBanner slot={`area-${p.slug}-${a.slug}-mid-2`} size="leaderboard" />

        {a.faqs?.length > 0 && (
          <section>
            <H2>{plain} Wedding Venue FAQs</H2>
            <div className="space-y-4">
              {a.faqs.map((f) => (
                <div key={f.q} className="card p-5">
                  <h3 className="font-semibold text-sm mb-2" style={{ color: 'var(--color-heading)' }}>{f.q}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <H2>More {p.shortName} Wedding Venues</H2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...nearby, ...rest].map((o) => (
              <Link key={o.slug} to={`/wedding-venues/${p.slug}/${o.slug}`} className="card p-5 block hover:shadow-md transition-shadow">
                <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--color-heading)' }}>
                  Wedding venues in {o.name}
                </h3>
                <p className="text-xs mb-2" style={{ color: 'var(--color-text-muted)' }}>{o.tagline}</p>
                <p className="text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>{o.venues.length} venues →</p>
              </Link>
            ))}
            <Link to={`/wedding-venues/${p.slug}`} className="card p-5 block hover:shadow-md transition-shadow">
              <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--color-heading)' }}>
                All {p.shortName} wedding venues
              </h3>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>The full province guide: every area, prices and seasons</p>
            </Link>
          </div>
        </section>

        <section>
          <div className="card p-8 text-center" style={{ background: 'var(--color-surface)' }}>
            <div className="flex justify-center mb-3"><Icon name="rings" size={32} style={{ color: 'var(--color-primary)' }} /></div>
            <h2 className="font-display text-xl font-bold mb-2" style={{ color: 'var(--color-heading)' }}>
              Planning a Wedding in {plain}?
            </h2>
            <p className="text-sm mb-4 max-w-md mx-auto" style={{ color: 'var(--color-text-muted)' }}>
              Shortlist venues, compare quotes and track your budget in rand with HitchedSA's free planner.
            </p>
            <Link to="/login" className="btn-primary text-sm px-8">Start Planning Free</Link>
          </div>
        </section>
      </div>
    </div>
    </>
  )
}
