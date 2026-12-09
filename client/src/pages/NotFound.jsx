import PageHero from '../components/PageHero'
import PageHeading from '../components/PageHeading'
import { Link } from 'react-router-dom'
import { useMeta } from '../hooks/useMeta'

// Real 404 page. Replaces the old catch-all redirect to "/", which Google
// treated as a soft 404 and which dropped mistyped-URL visitors on the homepage
// with no explanation.
export default function NotFound() {
  useMeta({
    title: 'Page Not Found',
    description: 'The page you were looking for could not be found. Explore HitchedSA wedding guides, venues by province, and free planning tools.',
    url: '/404',
    noindex: true,
  })

  return (
    <>
    <PageHero image="/images/venue-types/garden.jpg">
      <PageHeading onPhoto title="Page not" script="found" subtitle="The link may be broken or the page may have moved." className="mb-0" />
    </PageHero>
    <div className="max-w-xl mx-auto px-4 pb-20 text-center animate-fade-in">
      <p className="font-display italic text-base mb-6" style={{ color: 'var(--color-text-muted)' }}>
        Here are some good places to pick up your planning.
      </p>

      <div className="flex flex-wrap gap-3 justify-center">
        <Link to="/" className="btn-primary text-sm px-6">
          Back to Home
        </Link>
        <Link to="/wedding-venues" className="btn-outline text-sm px-6">
          Wedding Venues
        </Link>
        <Link to="/articles" className="btn-outline text-sm px-6">
          Guides &amp; Articles
        </Link>
      </div>
    </div>
    </>
  )
}
