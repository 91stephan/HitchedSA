import { Fragment, useState, useEffect, useRef, useCallback } from 'react'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import VenueCard from '../components/VenueCard'
import VenueIllustration from '../components/illustrations/VenueIllustration'
import PageHero from '../components/PageHero'
import AdBanner from '../components/AdBanner'
import Modal from '../components/Modal'
import UpgradeModal from '../components/UpgradeModal'
import Celebration from '../components/Celebration'
import { runSearch, fetchSearchStatus, refreshPlacePhotos, SEARCH_LIMIT } from '../lib/placesApi'
import PageBackdrop from '../components/PageBackdrop'
import { useT, tx } from '../i18n/I18nContext'

const QUICK_LOCATIONS = [
  'Cape Town', 'Stellenbosch', 'Franschhoek', 'Johannesburg',
  'Pretoria', 'Durban', 'Garden Route', 'Winelands',
]

const STAR_RATINGS = [
  { value: '', label: tx('Any Rating') },
  { value: '4', label: tx('4+ Stars') },
  { value: '4.5', label: tx('4.5+ Stars') },
]

function mapPlace(place) {
  const priceLevelMap = ['', 'R–RR', 'RR–RRR', 'RRR–RRRR', 'RRRR+']
  return {
    id: place.id,
    name: place.displayName?.text || 'Unknown Venue',
    location: place.formattedAddress || '',
    description: place.editorialSummary?.text || tx('Contact for more information about this venue.'),
    image: place.photoUri || null,
    rating: typeof place.rating === 'number' ? place.rating : 0,
    priceRange: priceLevelMap[place.priceLevel] || tx('Contact for pricing'),
    capacity: 0,
    catering: false,
    accommodation: false,
    mapsQuery: encodeURIComponent(place.formattedAddress || place.displayName?.text || ''),
    contact: place.nationalPhoneNumber || '',
    website: place.websiteUri || '',
  }
}

export default function VenueSearch() {
  const {
    venueShortlist, setVenueShortlist, readOnly, shortlistNotes, setShortlistNotes, shortlistRatings, setShortlistRatings,
    setWeddingDate, weddingDate, setVenueLocation, setWeddingBuilder } = useApp()
  const t = useT()
  const [tab, setTab] = useState('search')
  const [location, setLocation] = useState('')
  const [keywords, setKeywords] = useState('')
  const [minRating, setMinRating] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [compareList, setCompareList] = useState([])
  const [showCompare, setShowCompare] = useState(false)
  const [bookingVenue, setBookingVenue] = useState(null)
  const [bookingDate, setBookingDate] = useState(weddingDate || '')
  const [showCelebration, setShowCelebration] = useState(false)
  const [plan, setPlan] = useState('free')
  const [remaining, setRemaining] = useState(null)
  const [showUpgrade, setShowUpgrade] = useState(false)

  // Google photo links expire, so saved venues can lose their picture. When a
  // shortlist card has no working image, ask for a fresh one (each venue at
  // most once per visit) and keep it on the shortlist so it is saved.
  const photoTried = useRef(new Set())
  const photoQueue = useRef(new Set())
  const photoTimer = useRef(null)
  const [freshPhotos, setFreshPhotos] = useState({})
  const requestPhoto = useCallback((venue) => {
    if (!venue?.id || photoTried.current.has(venue.id)) return
    photoTried.current.add(venue.id)
    photoQueue.current.add(venue.id)
    clearTimeout(photoTimer.current)
    photoTimer.current = setTimeout(async () => {
      const ids = [...photoQueue.current].slice(0, 12)
      photoQueue.current.clear()
      try {
        const photos = await refreshPlacePhotos(ids)
        const found = Object.fromEntries(Object.entries(photos).filter(([, url]) => url))
        if (!Object.keys(found).length) return
        setFreshPhotos((prev) => ({ ...prev, ...found }))
        // Viewing a partner's wedding is view only: show the photo, save nothing.
        if (!readOnly) {
          setVenueShortlist((prev) => prev.map((v) => (found[v.id] ? { ...v, image: found[v.id] } : v)))
        }
      } catch { /* keep the placeholder */ }
    }, 400)
  }, [readOnly, setVenueShortlist])
  useEffect(() => () => clearTimeout(photoTimer.current), [])

  useEffect(() => {
    let active = true
    fetchSearchStatus()
      .then((s) => { if (active) { setPlan(s.plan); setRemaining(s.remaining) } })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const doSearch = async (overrideLocation) => {
    const loc = (overrideLocation ?? location).trim()
    if (!loc) { setError(tx('Please enter a location to search')); return }
    setLoading(true)
    setError('')
    try {
      const textQuery = `wedding venue${keywords ? ' ' + keywords : ''} ${loc} South Africa`
      const data = await runSearch('venue', textQuery)
      setResults((data.results || []).map(mapPlace))
      setSearched(true)
      setPlan(data.plan)
      setRemaining(data.remaining)
      if (overrideLocation !== undefined) setLocation(overrideLocation)
    } catch (e) {
      if (e.code === 'limit') { setShowUpgrade(true); setRemaining(0) }
      else setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const filtered = minRating ? results.filter((v) => v.rating >= Number(minRating)) : results

  const addToShortlist = (venue) => {
    setVenueShortlist((prev) =>
      prev.some((v) => v.id === venue.id)
        ? prev.filter((v) => v.id !== venue.id)
        : [...prev, { ...venue, personalNotes: '', personalRating: 0 }]
    )
  }

  const toggleCompare = (venue) => {
    setCompareList((prev) => {
      if (prev.some((v) => v.id === venue.id)) return prev.filter((v) => v.id !== venue.id)
      if (prev.length >= 3) return prev
      return [...prev, venue]
    })
  }

  const confirmBooking = () => {
    if (!bookingDate) return
    setWeddingDate(bookingDate)
    setVenueLocation(bookingVenue?.location || '')
    // Record which venue was booked on the Wedding Builder, keeping any
    // details the couple already typed there for the same venue.
    if (bookingVenue) {
      setWeddingBuilder((prev) => {
        const existing = prev.items?.venue
        const sameVenue = existing?.name && existing.name === bookingVenue.name
        return {
          ...prev,
          items: {
            ...prev.items,
            venue: {
              ...(sameVenue ? existing : {}),
              status: 'booked',
              name: bookingVenue.name,
              location: bookingVenue.location || existing?.location || '',
              phone: bookingVenue.contact || (sameVenue ? existing.phone : '') || '',
              website: bookingVenue.website || (sameVenue ? existing.website : '') || '',
              updatedAt: new Date().toISOString(),
            },
          },
        }
      })
    }
    setBookingVenue(null)
    setShowCelebration(true)
  }

  return (
    <>
    <PageBackdrop src="/images/venue-types/beach.jpg" />
    <PageHero image="/images/venue-types/beach.jpg" title={t('Find your')} script={t('venue')} subtitle={t('Find the perfect South African wedding venue')} />
    <div className="max-w-7xl mx-auto px-4 pb-8 animate-fade-in">
      <Celebration show={showCelebration} onDone={() => setShowCelebration(false)} />

      <UpgradeModal open={showUpgrade} onClose={() => setShowUpgrade(false)} />

      <div className="flex justify-center mb-8">
      <div className="tab-group">
        <button className={`tab-btn inline-flex items-center gap-1.5 ${tab === 'search' ? 'active' : ''}`} onClick={() => setTab('search')}>
          <Icon name="search" size={16} /> {t('Search Venues')}
        </button>
        <button className={`tab-btn inline-flex items-center gap-1.5 ${tab === 'shortlist' ? 'active' : ''}`} onClick={() => setTab('shortlist')}>
          <Icon name="heart" size={16} filled /> {t('My Shortlist ({count})', { count: venueShortlist.length })}
        </button>
      </div>
      </div>

      {tab === 'search' && (
        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-72 shrink-0">
            <div className="card sticky top-20">
              <h2 className="font-display text-base font-semibold mb-4" style={{ color: 'var(--color-accent)' }}>
                {t('Search Venues')}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="label">{t('Location *')}</label>
                  <input
                    className="input-field"
                    placeholder={t('e.g. Cape Town, Stellenbosch...')}
                    value={location}
                    onChange={(e) => { setLocation(e.target.value); setError('') }}
                    onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                  />
                </div>
                <div>
                  <label className="label">{t('Venue Style (optional)')}</label>
                  <input
                    className="input-field"
                    placeholder={t('e.g. vineyard, beach, garden...')}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                  />
                </div>
                <div>
                  <label className="label">{t('Min Rating')}</label>
                  <select className="input-field" value={minRating} onChange={(e) => setMinRating(e.target.value)}>
                    {STAR_RATINGS.map((r) => <option key={r.value} value={r.value}>{t(r.label)}</option>)}
                  </select>
                </div>
                <div>
                  <p className="label mb-2">{t('Quick Locations')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_LOCATIONS.map((p) => (
                      <button
                        key={p}
                        onClick={() => doSearch(p)}
                        className={`chip !px-3 !py-1 ${location === p ? 'active' : ''}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {error && <p className="text-xs" style={{ color: 'var(--color-danger)' }}>{t(error)}</p>}

                <button className="btn-primary w-full inline-flex items-center justify-center gap-1.5" onClick={() => doSearch()} disabled={loading}>
                  <Icon name="search" size={16} className={loading ? 'animate-spin' : ''} /> {loading ? t('Searching...') : t('Search')}
                </button>

                {plan === 'pro' ? (
                  <p className="text-xs text-center inline-flex items-center justify-center gap-1.5 w-full" style={{ color: 'var(--color-accent)' }}>
                    <Icon name="sparkles" size={14} /> {t('Pro: unlimited searches')}
                  </p>
                ) : remaining !== null && (
                  <p className="text-xs text-center" style={{ color: remaining === 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                    {t('{remaining} of {limit} free searches left this week', { remaining, limit: SEARCH_LIMIT })}
                    {remaining === 0 && (
                      <> · <button className="underline" style={{ color: 'var(--color-primary)' }} onClick={() => setShowUpgrade(true)}>{t('Upgrade')}</button></>
                    )}
                  </p>
                )}

                {searched && !loading && (
                  <button
                    className="btn-outline w-full text-sm"
                    onClick={() => { setResults([]); setSearched(false); setKeywords(''); setMinRating(''); setError('') }}
                  >
                    {t('Clear Results')}
                  </button>
                )}
              </div>

              <p className="text-xs mt-4" style={{ color: 'var(--color-text-muted)' }}>
                {t('Tip: click')} <Icon name="compare" size={14} className="inline align-text-bottom" /> {t('on 2–3 venues then compare them side by side.')}
              </p>
              {compareList.length >= 2 && (
                <button className="btn-accent w-full mt-2 text-sm inline-flex items-center justify-center gap-1.5" onClick={() => setShowCompare(true)}>
                  <Icon name="compare" size={16} /> Compare ({compareList.length}) Venues
                </button>
              )}
            </div>
          </aside>

          <div className="flex-1">
            {loading && (
              <>
                <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                  {t('Searching venues near {location}...', { location: location || 'South Africa' })}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="card p-0 overflow-hidden animate-pulse">
                      <div style={{ aspectRatio: '16 / 10', background: 'var(--color-surface)' }} />
                      <div className="p-4">
                        <div className="h-4 rounded mb-3" style={{ width: '75%', background: 'var(--color-surface)' }} />
                        <div className="h-3 rounded mb-2" style={{ width: '90%', background: 'var(--color-surface)' }} />
                        <div className="h-3 rounded" style={{ width: '55%', background: 'var(--color-surface)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {!loading && searched && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                    {filtered.length === 1 ? t('1 venue found near {location}', { location }) : t('{count} venues found near {location}', { count: filtered.length, location })}
                    {minRating ? (
                      <span className="inline-flex items-center gap-1"> · <Icon name="star" size={14} filled style={{ color: 'var(--color-accent)' }} /> {t('{rating}+ filter active', { rating: minRating })}</span>
                    ) : ''}
                  </p>
                  {compareList.length > 0 && (
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      {t('{count}/3 selected for comparison', { count: compareList.length })}
                    </p>
                  )}
                </div>

                {filtered.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filtered.map((venue, idx) => (
                      <Fragment key={venue.id}>
                        <VenueCard
                          venue={venue}
                          onAddShortlist={addToShortlist}
                          onCompareToggle={toggleCompare}
                          compareSelected={compareList.some((v) => v.id === venue.id)}
                          showCompare
                        />
                        {idx === 2 && (
                          <div className="md:col-span-2 xl:col-span-3">
                            <AdBanner slot="venue-results-mid" size="leaderboard" />
                          </div>
                        )}
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="flex justify-center mb-4"><VenueIllustration size={160} /></div>
                    <p className="text-lg font-display font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
                      {t('No venues found')}
                    </p>
                    <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                      {t('Try a different location or remove the rating filter')}
                    </p>
                  </div>
                )}
              </>
            )}

            {!loading && !searched && (
              <div className="text-center py-20">
                <div className="flex justify-center mb-6"><VenueIllustration size={180} /></div>
                <p className="font-display text-xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
                  {t('Find your dream venue')}
                </p>
                <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
                  {t('Enter a city or area on the left and click Search')}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK_LOCATIONS.slice(0, 4).map((p) => (
                    <button key={p} onClick={() => doSearch(p)} className="btn-outline text-sm">{p}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'shortlist' && (
        <div>
          {venueShortlist.length === 0 ? (
            <div className="text-center py-16">
              <div className="flex justify-center mb-4"><Icon name="heart" size={48} style={{ color: 'var(--color-primary)' }} /></div>
              <p className="font-display text-xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
                {t('Your shortlist is empty')}
              </p>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                {t('Browse venues and click "Save" to add your favourites here.')}
              </p>
              <button className="btn-primary" onClick={() => setTab('search')}>{t('Browse Venues')}</button>
            </div>
          ) : (
            <>
              {compareList.length >= 2 && (
                <button className="btn-accent mb-6 text-sm inline-flex items-center gap-1.5" onClick={() => setShowCompare(true)}>
                  <Icon name="compare" size={16} /> Compare ({compareList.length}) Venues
                </button>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {venueShortlist.map((venue) => (
                    <VenueCard
                      key={venue.id}
                      venue={freshPhotos[venue.id] ? { ...venue, image: freshPhotos[venue.id] } : venue}
                      onImageMissing={requestPhoto}
                      onAddShortlist={addToShortlist}
                      onCompareToggle={toggleCompare}
                      compareSelected={compareList.some((v) => v.id === venue.id)}
                      showCompare
                    >
                    <div className="px-5 pb-5 pt-4 space-y-3" style={{ borderTop: '1px solid var(--color-border)' }}>
                      <div>
                        <label className="label text-xs">{t('Your Rating')}</label>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => setShortlistRatings((r) => ({ ...r, [venue.id]: star }))}
                              className="transition-transform hover:scale-110"
                              style={{ color: star <= ((shortlistRatings || {})[venue.id] || 0) ? 'var(--color-accent)' : 'var(--color-border)' }}
                            >
                              <Icon name="star" size={20} filled />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="label text-xs">{t('Personal Notes')}</label>
                        <textarea
                          className="input-field text-xs"
                          rows={2}
                          placeholder={t('Add your notes, available dates, questions...')}
                          value={(shortlistNotes || {})[venue.id] || ''}
                          onChange={(e) => setShortlistNotes((n) => ({ ...n, [venue.id]: e.target.value }))}
                        />
                      </div>
                      <button
                        className="btn-primary w-full text-sm inline-flex items-center justify-center gap-1.5"
                        onClick={() => { setBookingVenue(venue); setBookingDate(weddingDate || '') }}
                      >
                        <Icon name="calendar" size={16} /> {t('Book This Venue')}
                      </button>
                    </div>
                  </VenueCard>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Compare Modal */}
      <Modal open={showCompare} onClose={() => setShowCompare(false)} title={t('Venue Comparison')} maxWidth="max-w-4xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left py-2 pr-4" style={{ color: 'var(--color-text-muted)' }}>{t('Feature')}</th>
                {compareList.map((v) => (
                  <th key={v.id} className="text-left py-2 px-2 font-display" style={{ color: 'var(--color-text)' }}>{v.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { label: t('Location'),    key: 'location' },
                { label: t('Price Range'), key: 'priceRange', fmt: (v) => t(v) },
                { label: t('Rating'),      key: 'rating',  fmt: (v) => v > 0 ? <span className="inline-flex items-center gap-1"><Icon name="star" size={12} filled style={{ color: 'var(--color-accent)' }} /> {v.toFixed(1)}</span> : t('N/A') },
                { label: t('Phone'),       key: 'contact', fmt: (v) => v || '–' },
                { label: t('Website'),     key: 'website', fmt: (v) => v ? <a href={v} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>{t('Visit site')}</a> : '–' },
              ].map((row) => (
                <tr key={row.key} style={{ borderTop: '1px solid var(--color-border)' }}>
                  <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--color-text-muted)' }}>{row.label}</td>
                  {compareList.map((v) => (
                    <td key={v.id} className="py-2.5 px-2" style={{ color: 'var(--color-text)' }}>
                      {row.fmt ? row.fmt(v[row.key]) : v[row.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Book This Venue Modal */}
      <Modal open={!!bookingVenue} onClose={() => setBookingVenue(null)} title={t('Book {venue}', { venue: bookingVenue?.name })}>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          {t('Setting your wedding date will update the countdown, checklist and weather widget across the app.')}
        </p>
        <div className="mb-6">
          <label className="label">{t('Wedding Date')}</label>
          <input
            type="date"
            className="input-field"
            value={bookingDate}
            min={new Date().toISOString().split('T')[0]}
            onChange={(e) => setBookingDate(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <button className="btn-outline flex-1" onClick={() => setBookingVenue(null)}>{t('Cancel')}</button>
          <button className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5" onClick={confirmBooking} disabled={!bookingDate}>
            <Icon name="rings" size={16} /> {t('Confirm Date')}
          </button>
        </div>
      </Modal>
    </div>
    </>
  )
}