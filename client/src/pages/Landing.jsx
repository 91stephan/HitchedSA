import { Link } from 'react-router-dom'
import AdBanner from '../components/AdBanner'
import { useMeta } from '../hooks/useMeta'
import { PROVINCE_LIST } from '../content/provinces'
import Icon from '../components/Icon'
import BrowserFrame from '../components/demo/BrowserFrame'
import { DemoDashboardPanel, DemoGuestPanel } from '../components/demo/DemoPanels'
import Testimonials from '../components/Testimonials'
import PageHero from '../components/PageHero'
import PageHeading, { Sprig, GoldRule } from '../components/PageHeading'

const HERO_IMAGE = 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1920&q=80'

const FEATURES = [
  { icon: 'clipboard', title: 'Interactive Checklist', desc: 'A comprehensive South African wedding checklist with 50+ tasks grouped by how far out you are: 12 months, 6 months, 3 months, and wedding week.' },
  { icon: 'wallet', title: 'Budget Tracker', desc: 'Set your total wedding budget and track spending across 10 categories including venue, catering, photography, décor, and more. Never go over budget again.' },
  { icon: 'users', title: 'Guest List Manager', desc: 'Add guests, track RSVPs, manage dietary requirements, and assign table numbers. Export your full guest list to CSV anytime.' },
  { icon: 'building', title: 'Venue Search', desc: 'Search real South African wedding venues powered by Google Maps: Cape Town, Stellenbosch, Franschhoek, Johannesburg, Durban and beyond.' },
  { icon: 'camera', title: 'Supplier Directory', desc: 'Find photographers, DJs, florists, caterers, makeup artists, cake designers, car hire and décor suppliers across South Africa.' },
  { icon: 'bulb', title: 'Ideas & Mood Board', desc: 'Save wedding inspiration images from the web, organise them into categories, and share your vision with your partner and suppliers.' },
  { icon: 'chair', title: 'Seating Planner', desc: 'Create tables, assign guests, and visualise your reception layout. Plan the perfect seating arrangement with an easy drag-and-drop interface.' },
  { icon: 'cloud', title: 'Wedding Day Weather', desc: 'See the weather forecast for your venue location as your wedding day approaches, powered by live OpenWeatherMap data.' },
]

const STEPS = [
  { num: '1', title: 'Create your free account', desc: 'Sign up in under 30 seconds. No credit card required, no hidden fees. HitchedSA is completely free for couples.' },
  { num: '2', title: 'Set your date and venue', desc: 'Enter your wedding date and location. Your countdown clock starts immediately and your checklist phases update automatically.' },
  { num: '3', title: 'Plan everything in one place', desc: 'Budget, guests, suppliers, checklist, seating, ideas: every tool you need, all connected, all synced to the cloud.' },
]

export default function Landing() {
  useMeta({
    title: 'Free South African Wedding Planner',
    description: 'Plan your perfect South African wedding for free: venue search, budget tracker, guest list, supplier directory, seating planner and more. Built for SA couples.',
    url: '/',
  })
  return (
    <div>
      {/* Hero */}
      <PageHero image={HERO_IMAGE} minHeight={540}>
        <Sprig color="var(--hero-gold)" width={150} className="mx-auto mb-1" />
        <p className="hero-ink font-vibes text-6xl md:text-7xl leading-tight">HitchedSA</p>
        <h1
          className="hero-ink font-display uppercase text-lg md:text-2xl mt-2 max-w-3xl leading-snug"
          style={{ fontWeight: 400, letterSpacing: '0.22em', paddingLeft: '0.22em' }}
        >
          Plan Your Perfect South African Wedding, Free
        </h1>
        <GoldRule color="var(--hero-gold)" className="mt-4" />
        <p className="hero-soft text-base md:text-lg mt-4 mb-8 max-w-xl font-display italic">
          The all-in-one wedding planner built for South African couples
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/login" className="btn-primary text-base px-8 py-3.5">
            Get Started Free
          </Link>
          <Link to="/demo" className="btn-outline text-base px-8 py-3.5">
            View the Live Demo
          </Link>
        </div>
      </PageHero>

      <div className="max-w-6xl mx-auto px-4 pt-6 pb-16">

        {/* How it works */}
        <section className="mb-20 text-center">
          <PageHeading size="sm" title="How it" script="works" subtitle="Start planning your wedding in minutes" className="!mb-10" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step) => (
              <div key={step.num} className="card text-center p-8">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-xl mx-auto mb-4"
                  style={{ background: 'var(--color-primary)', color: '#fff' }}
                >
                  {step.num}
                </div>
                <h3 className="font-display font-semibold text-base mb-2" style={{ color: 'var(--color-heading)' }}>
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* See it in action - live framed previews of the real planner */}
        <section className="mb-20">
          <PageHeading size="sm" title="See it in" script="action" subtitle="A look inside the real planner, shown with a sample wedding" className="!mb-10" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div>
              <BrowserFrame url="hitchedsa.co.za/dashboard">
                <div style={{ pointerEvents: 'none' }}><DemoDashboardPanel /></div>
              </BrowserFrame>
              <p className="text-sm text-center mt-3 font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Your dashboard: countdown, guests, budget and checklist at a glance
              </p>
            </div>
            <div>
              <BrowserFrame url="hitchedsa.co.za/guests">
                <div style={{ pointerEvents: 'none' }}><DemoGuestPanel /></div>
              </BrowserFrame>
              <p className="text-sm text-center mt-3 font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Guest list: track RSVPs, dietary needs, plus-ones and more
              </p>
            </div>
          </div>
          <div className="text-center mt-8">
            <Link to="/demo" className="btn-primary text-sm px-8 py-3">
              Explore the Full Demo →
            </Link>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mb-20">
          <PageHeading size="sm" title="Everything you need" script="to plan your wedding" subtitle="Eight powerful tools, one free platform" className="!mb-10" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-5">
                <div className="mb-3"><Icon name={f.icon} size={36} style={{ color: 'var(--color-primary)' }} /></div>
                <h3 className="font-display font-semibold text-sm mb-2" style={{ color: 'var(--color-heading)' }}>
                  {f.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Ad - shown to public visitors, verifiable by Google */}
        <div className="mb-12">
          <AdBanner slot="landing-mid" size="leaderboard" />
        </div>

        {/* Guide teaser */}
        <section className="mb-20">
          <div className="card p-8" style={{ background: 'var(--color-surface)' }}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <Icon name="book" size={40} className="shrink-0" style={{ color: 'var(--color-primary)' }} />
              <div className="flex-1">
                <h2 className="font-display text-xl font-bold mb-1" style={{ color: 'var(--color-heading)' }}>
                  The Complete SA Wedding Planning Guide
                </h2>
                <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
                  Timelines, budgets, venue tips, supplier advice, cultural traditions, and everything else you need to know, written for South African couples.
                </p>
                <Link to="/wedding-guide" className="btn-primary text-sm">
                  Read the Guide →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Venue guides by province */}
        <section className="mb-20">
          <PageHeading size="sm" title="Find wedding venues" script="by province" subtitle="In-depth local guides: areas, real price ranges, best seasons and booking tips" className="!mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {PROVINCE_LIST.map((p) => (
              <Link key={p.slug} to={`/wedding-venues/${p.slug}`} className="card p-0 block overflow-hidden hover:shadow-md transition-shadow">
                {p.image && (
                  <img
                    src={p.image}
                    alt={p.imageAlt}
                    width="800"
                    height="360"
                    loading="lazy"
                    className="w-full object-cover"
                    style={{ aspectRatio: '20 / 9' }}
                  />
                )}
                <div className="p-6">
                  <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--color-heading)' }}>
                    {p.name}
                  </h3>
                  <p className="text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>{p.tagline}</p>
                  <span className="text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                    Read the guide →
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="text-center">
            <Link to="/wedding-venues" className="btn-outline text-sm px-8">
              All Provinces →
            </Link>
          </div>
        </section>

        {/* Why HitchedSA */}
        <section className="mb-20">
          <div className="card p-10 text-center" style={{ background: 'var(--color-surface)' }}>
            <PageHeading size="sm" title="Built for" script="South African couples" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto text-left">
              {[
                { icon: 'flag', title: 'South African Venues & Suppliers', desc: 'Search real wedding venues and suppliers in Cape Town, Johannesburg, Durban, Pretoria, the Winelands and beyond, powered by Google Maps.' },
                { icon: 'cloud', title: 'Synced to the Cloud', desc: 'Your wedding data is securely stored and synced across all your devices via Supabase. Access your planner on your phone, tablet or laptop.' },
                { icon: 'gem', title: 'Free Forever', desc: 'HitchedSA is completely free for couples. No subscriptions, no paywalls, no premium tiers. The service is funded by the ads you see on the site, so every planning feature stays free for everyone.' },
              ].map((item) => (
                <div key={item.title}>
                  <div className="mb-2"><Icon name={item.icon} size={26} style={{ color: 'var(--color-primary)' }} /></div>
                  <h3 className="font-semibold text-sm mb-1" style={{ color: 'var(--color-heading)' }}>{item.title}</h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Wedding stories from couples who planned with HitchedSA */}
        <Testimonials />

        {/* Ad - bottom placement above final CTA */}
        <div className="mb-12">
          <AdBanner slot="landing-bottom" size="leaderboard" />
        </div>

        {/* CTA */}
        <section className="text-center">
          <PageHeading size="sm" title="Ready to start" script="planning?" subtitle="Join South African couples who are planning their dream wedding on HitchedSA." />
          <Link
            to="/login"
            className="btn-primary text-base px-10 py-4"
           
          >
            Create Your Free Account
          </Link>
          <p className="text-xs mt-4" style={{ color: 'var(--color-text-muted)' }}>
            No credit card required · Free forever · No hidden costs
          </p>
        </section>
      </div>
    </div>
  )
}