import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AppProvider, useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import PublicLayout from './components/PublicLayout'
import ScrollToTop from './components/ScrollToTop'
import ErrorBoundary from './components/ErrorBoundary'
import NotFound from './pages/NotFound'
import Auth from './pages/Auth'
import Welcome from './pages/Welcome'
import Landing from './pages/Landing'
import About from './pages/About'
import Contact from './pages/Contact'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import WeddingGuide from './pages/WeddingGuide'
import VenueGuide from './pages/VenueGuide'
import Articles from './pages/Articles'
import ArticlePage from './pages/ArticlePage'
import WeddingVenuesHub from './pages/WeddingVenuesHub'
import ProvinceVenues from './pages/ProvinceVenues'
import AreaVenues from './pages/AreaVenues'
import Demo from './pages/Demo'
import Dashboard from './pages/Dashboard'
import VenueSearch from './pages/VenueSearch'
import Suppliers from './pages/Suppliers'
import IdeasBoard from './pages/IdeasBoard'
import GuestList from './pages/GuestList'
import SeatingPlanner from './pages/SeatingPlanner'
import Budget from './pages/Budget'
import Checklist from './pages/Checklist'
import WeddingBuilder from './pages/WeddingBuilder'
import Settings from './pages/Settings'
import Notebook from './pages/Notebook'
import Admin from './pages/Admin'
import JoinWedding from './pages/JoinWedding'
import RsvpPage from './pages/RsvpPage'
import { LanguageProvider, EnglishOnly, useT } from './i18n/I18nContext'

function LoadingScreen() {
  const t = useT()
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="text-center animate-fade-in">
        <div className="font-vibes text-5xl mb-3" style={{ color: 'var(--color-primary)' }}>HitchedSA</div>
        <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('Loading your wedding planner…')}</div>
      </div>
    </div>
  )
}

// Wraps authenticated app pages - handles auth guard + navbar
function ProtectedRoute({ children }) {
  const { user } = useAuth()
  const { firstLaunchDone, profileReady } = useApp()
  if (!user) return <Navigate to="/" replace />
  // Only send to the "add your names" setup when the profile actually loaded and
  // genuinely has no names. If the load failed (e.g. free-tier DB waking up),
  // profileReady is false: keep the user in the app (which shows a retry banner)
  // rather than bounce a returning user to setup, where they could overwrite data.
  if (profileReady && !firstLaunchDone) return <Navigate to="/welcome-setup" replace />
  return (
    <>
      <Navbar />
      {/* No top padding: every planner page opens with a PageHero under the transparent navbar */}
      {children}
    </>
  )
}

// Admin-only route. The client guard here just keeps non-admins out of the UI;
// the admin data itself is independently gated server-side, so this is not the
// security boundary. firstLaunchDone is not required to reach the admin view.
function AdminRoute({ children }) {
  const { user, isAdmin } = useAuth()
  if (!user) return <Navigate to="/" replace />
  if (!isAdmin) return <Navigate to="/dashboard" replace />
  return (
    <EnglishOnly>
      <Navbar />
      <div className="pt-16">{children}</div>
    </EnglishOnly>
  )
}

function AppRoutes() {
  const { user, loading: authLoading } = useAuth()
  const { firstLaunchDone, appLoading, profileReady } = useApp()

  if (authLoading || appLoading) return <LoadingScreen />

  return (
    <Routes>
      {/* ── Always-public pages ──────────────────────────────────────────── */}
      <Route path="/about"   element={<PublicLayout><About /></PublicLayout>} />
      <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
      <Route path="/privacy" element={<PublicLayout><PrivacyPolicy /></PublicLayout>} />
      <Route path="/terms"   element={<PublicLayout><TermsOfService /></PublicLayout>} />
      <Route path="/wedding-guide"        element={<PublicLayout><WeddingGuide /></PublicLayout>} />
      <Route path="/wedding-venues-guide" element={<PublicLayout><VenueGuide /></PublicLayout>} />
      <Route path="/articles"             element={<PublicLayout><Articles /></PublicLayout>} />
      <Route path="/articles/:slug"       element={<PublicLayout><ArticlePage /></PublicLayout>} />
      <Route path="/wedding-venues"       element={<PublicLayout><WeddingVenuesHub /></PublicLayout>} />
      <Route path="/wedding-venues/:slug" element={<PublicLayout><ProvinceVenues /></PublicLayout>} />
      <Route path="/wedding-venues/:slug/:area" element={<PublicLayout><AreaVenues /></PublicLayout>} />
      <Route path="/demo"                 element={<PublicLayout><Demo /></PublicLayout>} />
      <Route path="/join/:token"          element={<PublicLayout><JoinWedding /></PublicLayout>} />
      {/* Guest wedding page: standalone, no site menu, always English */}
      <Route path="/rsvp/:slug"           element={<EnglishOnly><RsvpPage /></EnglishOnly>} />

      {/* ── Auth ─────────────────────────────────────────────────────────── */}
      <Route
        path="/login"
        element={user && firstLaunchDone ? <Navigate to="/dashboard" replace /> : <Auth />}
      />

      {/* ── Welcome setup ────────────────────────────────────────────────── */}
      <Route
        path="/welcome-setup"
        element={
          !user ? <Navigate to="/" replace />
            : firstLaunchDone ? <Navigate to="/dashboard" replace />
            : profileReady ? <Welcome />
            : <Navigate to="/dashboard" replace />
        }
      />

      {/* ── Root: always the public home page (ads render before entering the app).
             Logged-in visitors get a "My Planner" button in the navbar instead. ── */}
      <Route path="/" element={<PublicLayout><Landing /></PublicLayout>} />

      {/* ── Protected app routes ─────────────────────────────────────────── */}
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/venues"    element={<ProtectedRoute><VenueSearch /></ProtectedRoute>} />
      <Route path="/suppliers" element={<ProtectedRoute><Suppliers /></ProtectedRoute>} />
      <Route path="/ideas"     element={<ProtectedRoute><IdeasBoard /></ProtectedRoute>} />
      <Route path="/guests"    element={<ProtectedRoute><GuestList /></ProtectedRoute>} />
      <Route path="/invitations" element={<Navigate to="/guests?tab=rsvp" replace />} />
      <Route path="/seating"   element={<ProtectedRoute><SeatingPlanner /></ProtectedRoute>} />
      <Route path="/budget"    element={<ProtectedRoute><Budget /></ProtectedRoute>} />
      <Route path="/checklist" element={<ProtectedRoute><Checklist /></ProtectedRoute>} />
      <Route path="/wedding"   element={<ProtectedRoute><WeddingBuilder /></ProtectedRoute>} />
      <Route path="/notebook"  element={<ProtectedRoute><Notebook /></ProtectedRoute>} />
      <Route path="/settings"  element={<ProtectedRoute><Settings /></ProtectedRoute>} />

      {/* ── Admin (owner only; server-gated data) ────────────────────────── */}
      <Route path="/admin"     element={<AdminRoute><Admin /></AdminRoute>} />

      {/* ── Catch-all: real 404 page (not a redirect, so Google sees a proper
             not-found and users get a way back in) ─────────────────────────── */}
      <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <ThemeProvider>
          <AuthProvider>
            <LanguageProvider>
              <AppProvider>
                <AppRoutes />
              </AppProvider>
            </LanguageProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}