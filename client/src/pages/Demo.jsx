import { Link } from 'react-router-dom'
import { useMeta } from '../hooks/useMeta'
import Icon from '../components/Icon'
import PageHero, { HeroText } from '../components/PageHero'
import PageHeading from '../components/PageHeading'
import PageBackdrop from '../components/PageBackdrop'
import BrowserFrame from '../components/demo/BrowserFrame'
import {
  DemoDashboardPanel, DemoBuilderPanel, DemoMindMapPanel, DemoGuestPanel, DemoSeatingPanel,
  DemoVenuesPanel, DemoSuppliersPanel, DemoBudgetPanel, DemoChecklistPanel, DemoIdeasPanel,
  DemoNotebookPanel, DemoThemesPanel,
} from '../components/demo/DemoPanels'

// wide: the preview needs the full width, so the text sits above it.
const SECTIONS = [
  { id: 'dashboard', url: 'hitchedsa.co.za/dashboard', icon: 'heart', kicker: 'Dashboard', title: 'Your wedding dashboard',
    desc: 'Your names over a soft photo, a live countdown to the big day, and your guests, budget and checklist at a glance the moment you log in.',
    Panel: DemoDashboardPanel },
  { id: 'builder', url: 'hitchedsa.co.za/wedding', icon: 'sparkles', kicker: 'My Wedding', title: 'The Wedding Builder',
    desc: 'Every piece of your day on one page: venue, marriage officer, photographer, catering, DJ, flowers, cake, dress and more. Each photo stays black and white until you choose someone, then colours in once it is booked. Prices link to your budget and tasks link to your checklist.',
    Panel: DemoBuilderPanel },
  { id: 'mindmap', url: 'hitchedsa.co.za/wedding', icon: 'bulb', kicker: 'My Wedding', title: 'Your whole wedding as a mind map',
    desc: 'Switch the builder to mind map view and see everything in one picture: who you have booked, your guests, your budget and every checklist phase, ticked off as you go. It updates by itself as your plans change.',
    Panel: DemoMindMapPanel, wide: true, swipe: true },
  { id: 'guests', url: 'hitchedsa.co.za/guests', icon: 'users', kicker: 'Guests', title: 'Guest list & RSVPs',
    desc: 'Track who is coming, dietary needs, plus-ones and children. Filter by RSVP, import a list you already have, and export the whole thing to CSV.',
    Panel: DemoGuestPanel },
  { id: 'seating', url: 'hitchedsa.co.za/seating', icon: 'chair', kicker: 'Seating', title: 'Seating planner',
    desc: 'Create your tables, set each table capacity and assign guests to seats so your reception layout is sorted well before the day.',
    Panel: DemoSeatingPanel },
  { id: 'venues', url: 'hitchedsa.co.za/venues', icon: 'building', kicker: 'Venues', title: 'Venue search',
    desc: 'Search real South African wedding venues by town or region, with ratings, photos and price levels. Save your favourites to a shortlist and compare them side by side.',
    Panel: DemoVenuesPanel },
  { id: 'suppliers', url: 'hitchedsa.co.za/suppliers', icon: 'camera', kicker: 'Suppliers', title: 'Supplier directory',
    desc: 'Find photographers, DJs, florists, caterers, makeup artists, cake designers, car hire and décor near your venue, and keep the ones you like on your shortlist.',
    Panel: DemoSuppliersPanel },
  { id: 'budget', url: 'hitchedsa.co.za/budget', icon: 'wallet', kicker: 'Budget', title: 'Budget tracker',
    desc: 'Set your total budget in rand and split it across every category. See what you have spent, what is left, and which deposits are paid.',
    Panel: DemoBudgetPanel },
  { id: 'checklist', url: 'hitchedsa.co.za/checklist', icon: 'clipboard', kicker: 'Checklist', title: 'Planning checklist',
    desc: 'A South African wedding checklist grouped by how far out you are, from 12 months to the wedding week. Add your own tasks, and tick them off here or straight from the Wedding Builder.',
    Panel: DemoChecklistPanel },
  { id: 'ideas', url: 'hitchedsa.co.za/ideas', icon: 'bulb', kicker: 'Ideas', title: 'Ideas & mood board',
    desc: 'Discover inspiration for dresses, flowers, décor, cakes and more, or add your own pictures. Save what you love to your board, sorted by category, to share with your partner and suppliers.',
    Panel: DemoIdeasPanel },
  { id: 'notebook', url: 'hitchedsa.co.za/notebook', icon: 'book', kicker: 'Notebook', title: 'Wedding notebook',
    desc: 'A lined notebook with pages for notes, to-dos, inspiration and questions for your suppliers. Pick a handwriting, serif or typewriter font, and it saves as you type.',
    Panel: DemoNotebookPanel },
  { id: 'themes', url: 'hitchedsa.co.za/settings', icon: 'flower', kicker: 'Settings', title: 'Make it yours',
    desc: 'Choose from four colour themes: Blossom, Sapphire, Garden and Noir. The whole planner, from the headings to the buttons, changes to match.',
    Panel: DemoThemesPanel },
]

export default function Demo() {
  useMeta({
    title: 'See the Wedding Planner in Action',
    description: 'Take a look inside the free HitchedSA wedding planner: dashboard, guest list, budget tracker, checklist, seating planner and mood board, all shown with a sample wedding.',
    url: '/demo',
  })

  return (
    <>
      <PageBackdrop src="/images/venue-types/garden.jpg" />
      <PageHero image="/images/venue-types/garden.jpg">
        <HeroText
          kicker="Live Demo · Sample Wedding"
          title="See exactly what you get before you sign up"
          subtitle="This is the real HitchedSA planner, filled with a sample wedding so you can look around. Everything here is view-only. Create your free account to start planning your own."
        >
          <div className="mt-6">
            <Link to="/login" className="btn-primary text-base px-8 py-3.5">
              Start Planning Free
            </Link>
          </div>
        </HeroText>
      </PageHero>
    <div className="max-w-5xl mx-auto px-4 pb-14">
      {/* Tool previews */}
      <div className="mt-6 space-y-16">
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} className={s.wide ? '' : 'grid grid-cols-1 lg:grid-cols-5 gap-6 items-center'}>
            <div className={s.wide ? 'max-w-2xl mx-auto text-center mb-6' : `lg:col-span-2 ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
              <div className={`flex items-center gap-2 mb-2 ${s.wide ? 'justify-center' : ''}`}>
                <Icon name={s.icon} size={20} style={{ color: 'var(--color-accent)' }} />
                <span className="text-xs font-semibold uppercase" style={{ color: 'var(--color-accent)', letterSpacing: '0.25em' }}>
                  {s.kicker}
                </span>
              </div>
              <h2 className="font-display text-2xl font-semibold mb-2" style={{ color: 'var(--color-heading)' }}>{s.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{s.desc}</p>
            </div>
            <div className={s.wide ? '' : `lg:col-span-3 ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
              {/* pointer-events disabled: the demo is strictly view-only. The mind map has
                  nothing clickable, so it may be swiped sideways on phones. */}
              <BrowserFrame url={s.url}>
                {s.swipe && (
                  <p className="sm:hidden text-xs text-center pt-2" style={{ color: 'var(--color-text-muted)' }}>Swipe sideways to see the whole map</p>
                )}
                <div style={{ pointerEvents: s.swipe ? 'auto' : 'none' }}>
                  <s.Panel />
                </div>
              </BrowserFrame>
            </div>
          </section>
        ))}
      </div>

      {/* Closing CTA */}
      <section className="text-center mt-20 card p-10" style={{ background: 'var(--color-surface)' }}>
        <PageHeading size="sm" title="Ready to plan" script="your own wedding?" subtitle="Every tool you just saw is free to use. Set your date, build your wedding piece by piece and start ticking off your checklist today." />
        <Link to="/login" className="btn-primary text-base px-10 py-4">
          Create Your Free Account
        </Link>
        <p className="text-xs mt-4" style={{ color: 'var(--color-text-muted)' }}>
          No credit card required · Free forever
        </p>
      </section>
    </div>
    </>
  )
}
