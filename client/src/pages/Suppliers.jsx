import { useState, useEffect } from 'react'
import SupplierCard from '../components/SupplierCard'
import SupplierIllustration from '../components/illustrations/SupplierIllustration'
import PageHero from '../components/PageHero'
import Icon from '../components/Icon'
import AdBanner from '../components/AdBanner'
import FloralDivider from '../components/FloralDivider'
import Modal from '../components/Modal'
import UpgradeModal from '../components/UpgradeModal'
import { useApp } from '../context/AppContext'
import { runSearch, fetchSearchStatus, SEARCH_LIMIT } from '../lib/placesApi'
import PageBackdrop from '../components/PageBackdrop'
import { useT, tx } from '../i18n/I18nContext'

const CATEGORIES = [
  { id: 'photographers', label: tx('Photographers'),  image: '/images/suppliers/photographers.jpg', query: 'wedding photographer' },
  { id: 'djs',           label: tx('DJs'),       image: '/images/suppliers/djs.jpg',           query: 'wedding DJ entertainment' },
  { id: 'florists',      label: tx('Florists'),  image: '/images/suppliers/florists.jpg',      query: 'wedding florist flowers' },
  { id: 'caterers',      label: tx('Caterers'),  image: '/images/suppliers/caterers.jpg',      query: 'wedding caterer catering' },
  { id: 'makeup',        label: tx('Makeup Artists'), image: '/images/suppliers/makeup.jpg',        query: 'wedding makeup artist bridal beauty' },
  { id: 'cakes',         label: tx('Wedding Cakes'),  image: '/images/suppliers/cakes.jpg',         query: 'wedding cake bakery' },
  { id: 'cars',          label: tx('Car Hire'),  image: '/images/suppliers/cars.jpg',          query: 'wedding car hire limousine' },
  { id: 'decor',         label: tx('Décor Hire'),     image: '/images/suppliers/decor.jpg',         query: 'wedding decor hire styling' },
]

const QUICK_CITIES = ['Cape Town', 'Johannesburg', 'Durban', 'Pretoria', 'Stellenbosch']

const PRICE_LEVEL_MAP = ['', tx('Budget'), tx('Mid-range'), tx('Premium'), tx('Luxury')]

const LISTING_CATEGORIES = [
  tx('Photographer'), tx('Videographer'), tx('DJ / Live Band'), tx('Florist'), tx('Caterer'),
  tx('Makeup Artist'), tx('Hair Stylist'), tx('Wedding Cake'), tx('Car Hire'), tx('Décor Hire'),
  tx('Officiant'), tx('Wedding Planner'), tx('Other'),
]

const EMPTY_LISTING = { business: '', category: 'Photographer', contact: '', email: '', phone: '', city: '', website: '', description: '' }

function mapPlaceToSupplier(place) {
  return {
    id: place.id,
    name: place.displayName?.text || 'Unknown',
    location: place.formattedAddress || '',
    rating: typeof place.rating === 'number' ? place.rating : 0,
    priceRange: PRICE_LEVEL_MAP[place.priceLevel] || tx('Contact for pricing'),
    speciality: place.editorialSummary?.text || null,
    mapsQuery: encodeURIComponent(place.formattedAddress || place.displayName?.text || ''),
    contact: place.nationalPhoneNumber || '',
  }
}


function ListingModal({ open, onClose }) {
  const [form, setForm] = useState(EMPTY_LISTING)
  const [submitted, setSubmitted] = useState(false)
  const t = useT()

  const handleClose = () => { setForm(EMPTY_LISTING); setSubmitted(false); onClose() }

  const handleSubmit = () => {
    if (!form.business.trim() || !form.email.trim()) return
    const body = encodeURIComponent(
      `Business Name: ${form.business}\nCategory: ${form.category}\nContact Person: ${form.contact}\nEmail: ${form.email}\nPhone: ${form.phone}\nCity/Area: ${form.city}\nWebsite: ${form.website}\n\nDescription:\n${form.description}`
    )
    window.open(`mailto:21rssolutions@gmail.com?subject=Supplier Listing Request – ${encodeURIComponent(form.business)}&body=${body}`)
    setSubmitted(true)
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('List Your Business on HitchedSA')} maxWidth="max-w-lg">
      {submitted ? (
        <div className="text-center py-6">
          <div className="flex justify-center mb-3"><Icon name="checkCircle" size={40} style={{ color: 'var(--color-primary)' }} /></div>
          <h3 className="font-display text-lg font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
            {t('Your email app should have opened!')}
          </h3>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
            {t("Send the pre-filled email to complete your listing request. We'll review and add you within 48 hours.")}
          </p>
          <button className="btn-primary" onClick={handleClose}>{t('Done')}</button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            {t("Fill in your details and we'll review your listing within 48 hours. Free to list.")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">{t('Business Name')} *</label>
              <input className="input-field" placeholder={t('e.g. Captured Moments Photography')} value={form.business}
                onChange={(e) => setForm(f => ({ ...f, business: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Category')} *</label>
              <select className="input-field" value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}>
                {LISTING_CATEGORIES.map(c => <option key={c} value={c}>{t(c)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('City / Area')} *</label>
              <input className="input-field" placeholder={t('e.g. Cape Town')} value={form.city}
                onChange={(e) => setForm(f => ({ ...f, city: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Contact Person')}</label>
              <input className="input-field" placeholder={t('Your name')} value={form.contact}
                onChange={(e) => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Phone')}</label>
              <input className="input-field" placeholder="+27 ..." value={form.phone}
                onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Email')} *</label>
              <input className="input-field" type="email" placeholder="business@example.com" value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <label className="label">{t('Website (optional)')}</label>
              <input className="input-field" placeholder="https://..." value={form.website}
                onChange={(e) => setForm(f => ({ ...f, website: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">{t('Brief Description')}</label>
              <textarea className="input-field" rows={2} placeholder={t('Tell couples what makes your business special...')}
                value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button className="btn-outline flex-1" onClick={handleClose}>{t('Cancel')}</button>
            <button className="btn-primary flex-1" onClick={handleSubmit}
              disabled={!form.business.trim() || !form.email.trim()}>
              {t('Submit Listing Request')}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function Suppliers() {
  const { supplierShortlist, setSupplierShortlist } = useApp()
  const [tab, setTab] = useState('search')
  const [activeCategory, setActiveCategory] = useState('photographers')
  const [location, setLocation] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [showListingModal, setShowListingModal] = useState(false)
  const [plan, setPlan] = useState('free')
  const [remaining, setRemaining] = useState(null)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const t = useT()

  const category = CATEGORIES.find((c) => c.id === activeCategory)

  useEffect(() => {
    let active = true
    fetchSearchStatus()
      .then((s) => { if (active) { setPlan(s.plan); setRemaining(s.remaining) } })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const doSearch = async (overrideLocation, overrideCat) => {
    const loc = (overrideLocation ?? location).trim()
    const cat = overrideCat ?? category
    if (!loc) { setError(tx('Please enter a city or area to search')); return }
    setLoading(true)
    setError('')
    try {
      const textQuery = `${cat.query} ${loc} South Africa`
      const data = await runSearch('supplier', textQuery)
      setResults((data.results || []).map(mapPlaceToSupplier))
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

  // Switching category only changes the active tab. It no longer fires a search
  // automatically, so a free user does not burn their weekly quota by browsing
  // categories. They pick a category, then click Search.
  const handleCategoryChange = (catId) => {
    setActiveCategory(catId)
    setResults([])
    setSearched(false)
    setError('')
  }

  return (
    <>
    <PageBackdrop src="/images/articles/wedding-flowers-south-africa.jpg" />
    <PageHero image="/images/articles/wedding-flowers-south-africa.jpg" title={t('Wedding')} script={t('suppliers')} subtitle={t("Discover South Africa's finest wedding suppliers")} />
    <div className="max-w-7xl mx-auto px-4 pb-8 animate-fade-in">
      <ListingModal open={showListingModal} onClose={() => setShowListingModal(false)} />
      <UpgradeModal open={showUpgrade} onClose={() => setShowUpgrade(false)} />

      {/* Main tabs */}
      <div className="flex justify-center mb-8">
      <div className="tab-group">
        <button className={`tab-btn inline-flex items-center gap-1.5 ${tab === 'search' ? 'active' : ''}`} onClick={() => setTab('search')}>
          <Icon name="search" size={16} /> {t('Search Suppliers')}
        </button>
        <button className={`tab-btn inline-flex items-center gap-1.5 ${tab === 'shortlist' ? 'active' : ''}`} onClick={() => setTab('shortlist')}>
          <Icon name="heart" size={16} filled /> {t('My Shortlist ({count})', { count: supplierShortlist.length })}
        </button>
      </div>
      </div>

      {tab === 'shortlist' && (
        <div>
          {supplierShortlist.length === 0 ? (
            <div className="text-center py-16">
              <div className="flex justify-center mb-4"><Icon name="heart" size={48} style={{ color: 'var(--color-primary)' }} /></div>
              <p className="font-display text-xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
                {t('No saved suppliers yet')}
              </p>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                {t('Search for suppliers and click "Shortlist" to save your favourites here.')}
              </p>
              <button className="btn-primary" onClick={() => setTab('search')}>{t('Browse Suppliers')}</button>
            </div>
          ) : (
            <>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                {supplierShortlist.length === 1 ? t('1 saved supplier') : t('{count} saved suppliers', { count: supplierShortlist.length })}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {supplierShortlist.map((supplier) => {
                  const cat = CATEGORIES.find(c => c.query.toLowerCase().includes(supplier.speciality?.split(' ')[0]?.toLowerCase() || ''))
                  return (
                    <SupplierCard
                      key={supplier.id}
                      supplier={supplier}
                      categoryImage={cat?.image || CATEGORIES[0].image}
                    />
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'search' && (
        <>
          {/* Location search bar */}
          <div className="card mb-6">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
              <div className="flex-1">
                <label className="label">{t('Search Location')} *</label>
                <input
                  className="input-field"
                  placeholder={t('e.g. Cape Town, Johannesburg, Durban...')}
                  value={location}
                  onChange={(e) => { setLocation(e.target.value); setError('') }}
                  onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                />
              </div>
              <button className="btn-primary shrink-0 inline-flex items-center gap-1.5" onClick={() => doSearch()} disabled={loading}>
                <Icon name="search" size={16} className={loading ? 'animate-spin' : ''} />
                {loading ? t('Searching...') : t('Search')}
              </button>
            </div>
            {plan === 'pro' ? (
              <p className="text-xs mt-2 inline-flex items-center gap-1" style={{ color: 'var(--color-accent)' }}><Icon name="sparkles" size={14} /> {t('Pro: unlimited searches')}</p>
            ) : remaining !== null && (
              <p className="text-xs mt-2" style={{ color: remaining === 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                {t('{remaining} of {limit} free searches left this week', { remaining, limit: SEARCH_LIMIT })}
                {remaining === 0 && (
                  <> · <button className="underline" style={{ color: 'var(--color-primary)' }} onClick={() => setShowUpgrade(true)}>{t('Upgrade')}</button></>
                )}
              </p>
            )}
            <div className="flex flex-wrap gap-2 mt-3">
              {QUICK_CITIES.map((city) => (
                <button
                  key={city}
                  onClick={() => doSearch(city)}
                  className={`chip !px-3 !py-1 ${location === city ? 'active' : ''}`}
                >
                  {city}
                </button>
              ))}
            </div>
            {error && <p className="text-xs mt-2" style={{ color: 'var(--color-danger)' }}>{t(error)}</p>}
          </div>

          {/* Category Tabs */}
          <div className="flex gap-2 mb-3 overflow-x-auto pt-2 pb-5 -mx-3 px-3 -mt-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`tab-btn whitespace-nowrap flex items-center gap-2 ${activeCategory === cat.id ? 'active' : ''}`}
              >
                <img src={cat.image} alt="" width="24" height="24" loading="lazy" className="w-6 h-6 rounded-full object-cover" />
                <span>{t(cat.label)}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1">
              {loading && (
                <div className="text-center py-16">
                  <div className="flex justify-center mb-4"><Icon name="search" size={40} className="animate-spin" style={{ color: 'var(--color-primary)' }} /></div>
                  <p className="text-sm mt-2" style={{ color: 'var(--color-text-muted)' }}>
                    {t('Finding {category} near {location}...', { category: t(category?.label)?.toLowerCase(), location })}
                  </p>
                </div>
              )}

              {!loading && searched && (
                <>
                  <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                    {t('{count} {category} found near {location}', { count: results.length, category: t(category?.label)?.toLowerCase(), location })}
                  </p>
                  {results.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {results.map((supplier) => (
                        <SupplierCard
                          key={supplier.id}
                          supplier={supplier}
                          categoryImage={category?.image}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16">
                      <div className="flex justify-center mb-4"><SupplierIllustration size={160} /></div>
                      <p className="font-display text-xl" style={{ color: 'var(--color-heading)' }}>
                        {t('No {category} found', { category: t(category?.label)?.toLowerCase() })}
                      </p>
                      <p className="text-sm mt-2" style={{ color: 'var(--color-text-muted)' }}>
                        {t('Try a different location or category')}
                      </p>
                    </div>
                  )}
                </>
              )}

              {!loading && !searched && (
                <div className="text-center py-16">
                  <div className="flex justify-center mb-4"><SupplierIllustration size={160} /></div>
                  <p className="font-display text-xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>
                    {t('Find {category}', { category: t(category?.label) })}
                  </p>
                  <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                    {t('Enter your city above and click Search, or choose a quick location')}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {QUICK_CITIES.map((city) => (
                      <button key={city} onClick={() => doSearch(city)} className="btn-outline text-sm">
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8">
                <FloralDivider />
                <AdBanner slot="suppliers-bottom" size="leaderboard" />
              </div>
            </div>

            {/* Sidebar */}
            <aside className="lg:w-72 shrink-0 space-y-4">
              <div className="card">
                <h3 className="font-display font-semibold mb-3" style={{ color: 'var(--color-accent)' }}>
                  {t('Booking Tips')}
                </h3>
                <ul className="text-xs space-y-2" style={{ color: 'var(--color-text-muted)' }}>
                  <li>• {t('Book photographers 12–18 months in advance')}</li>
                  <li>• {t('Secure your DJ at least 6 months ahead')}</li>
                  <li>• {t('Ask for itemised quotes to compare properly')}</li>
                  <li>• {t('Always confirm with a signed contract')}</li>
                  <li>• {t('Check payment terms and cancellation policies')}</li>
                </ul>
              </div>

              <AdBanner slot="suppliers-sidebar" size="sidebar" />

              {/* Business listing CTA */}
              <div
                className="card p-5"
                style={{ background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-accent-light))', border: '1px solid var(--color-border)' }}
              >
                <div className="mb-2"><Icon name="building" size={26} style={{ color: 'var(--color-primary)' }} /></div>
                <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--color-heading)' }}>
                  {t('List Your Business')}
                </h3>
                <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>
                  {t('Reach thousands of engaged couples across South Africa.')}
                </p>
                <ul className="text-xs space-y-1 mb-4" style={{ color: 'var(--color-text-muted)' }}>
                  <li className="flex items-center gap-1.5"><Icon name="check" size={14} style={{ color: 'var(--color-primary)' }} /> {t('Free to list')}</li>
                  <li className="flex items-center gap-1.5"><Icon name="check" size={14} style={{ color: 'var(--color-primary)' }} /> {t('Direct enquiries to your phone/email')}</li>
                  <li className="flex items-center gap-1.5"><Icon name="check" size={14} style={{ color: 'var(--color-primary)' }} /> {t('Verified supplier badge')}</li>
                </ul>
                <button
                  className="btn-primary w-full text-sm"
                  onClick={() => setShowListingModal(true)}
                >
                  {t('Get Listed')}
                </button>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
    </>
  )
}