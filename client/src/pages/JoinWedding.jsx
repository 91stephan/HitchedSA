import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LS_JOIN_TOKEN } from '../context/AppContext'
import PageHero, { HeroText } from '../components/PageHero'
import PageBackdrop from '../components/PageBackdrop'

// Landing page for a partner invite link (/join/:token). The token is kept in
// this browser until the partner is signed in; the planner then accepts it and
// opens the shared wedding in view-only mode.
export default function JoinWedding() {
  const { token } = useParams()
  const { user } = useAuth()

  useEffect(() => {
    if (!token) return
    try { localStorage.setItem(LS_JOIN_TOKEN, token) } catch { /* private mode */ }
    // Already signed in: reload into the planner so the invite is accepted now.
    if (user) window.location.assign('/dashboard')
  }, [token, user])

  return (
    <>
      <PageBackdrop src="/images/venue-types/garden.jpg" />
      <PageHero image="/images/venue-types/garden.jpg" minHeight={420}>
        <HeroText
          kicker="You are invited"
          title="See our wedding plans"
          subtitle="Your partner has shared their HitchedSA wedding planner with you."
        />
      </PageHero>
      <div className="max-w-md mx-auto px-4 pb-16 text-center">
        <div className="card">
          {user ? (
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Opening the wedding plan...</p>
          ) : (
            <>
              <p className="text-sm mb-5" style={{ color: 'var(--color-text-muted)' }}>
                Sign in, or create a free account, to see their guests, budget, checklist, ideas and
                Wedding Builder. You can look at everything; only they can make changes.
              </p>
              <Link to="/login" className="btn-primary inline-block">Sign in or create an account</Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
