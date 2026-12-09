import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import SaveStatus from '../components/SaveStatus'
import { EMPTY_BUILDER, normaliseBuilder } from '../content/weddingPieces'

const AppContext = createContext(null)

// ─── localStorage helpers ───────────────────────────────────────────────────

const LS_VENUE_SHORTLIST    = 'hitchedsa_venue_shortlist'
const LS_SUPPLIER_SHORTLIST = 'hitchedsa_supplier_shortlist'

function lsLoad(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function lsSave(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)) } catch {}
}

// ─── Supabase sync helpers ──────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Runs an async action, retrying on failure with backoff. A paused free-tier
// Supabase project rejects the first request while it wakes, so the retries
// give it time to come back before we give up.
async function withRetry(fn, attempts = 3) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try { return await fn() }
    catch (err) {
      lastErr = err
      if (i < attempts - 1) await sleep(1200 * (i + 1))
    }
  }
  throw lastErr
}

// Replaces the whole set of rows for a user in one table (delete then insert,
// matching the INSERT/DELETE permissions the database already grants).
// Throws on any error so the caller can retry and surface a save-failed state
// instead of losing the change silently. withRetry re-runs the whole operation,
// so a delete-succeeds-then-insert-fails hiccup is recovered on the next attempt.
async function syncTable(table, userId, rows) {
  const { error: delErr } = await supabase.from(table).delete().eq('user_id', userId)
  if (delErr) throw delErr
  if (rows.length > 0) {
    const { error: insErr } = await supabase.from(table).insert(rows)
    if (insErr) throw insErr
  }
}

// ─── Row mappers ────────────────────────────────────────────────────────────

const guestToDb = (g, userId) => ({
  id:         g.id,
  user_id:    userId,
  name:       g.name       || '',
  email:      g.email      || '',
  phone:      g.phone      || '',
  rsvp:       g.rsvp       || 'pending',
  dietary:    g.dietary    || '',
  table_id:   g.tableId    || g.table || '',
  plus_one:   g.plusOne    || false,
  age_group:  g.ageGroup   || 'adult',
  created_at: g.createdAt  || new Date().toISOString(),
})

const guestFromDb = (r) => ({
  id:        r.id,
  name:      r.name,
  email:     r.email,
  phone:     r.phone,
  rsvp:      r.rsvp,
  dietary:   r.dietary,
  tableId:   r.table_id,
  table:     r.table_id    || '',
  plusOne:   r.plus_one,
  ageGroup:  r.age_group   || 'adult',
  createdAt: r.created_at,
})

const budgetToDb = (b, userId) => ({
  id:           b.id,
  user_id:      userId,
  category:     b.category,
  allocated:    b.allocated    || 0,
  spent:        b.spent        || 0,
  deposit_paid: b.depositPaid  || false,
})

const budgetFromDb = (r) => ({
  id:          r.id,
  category:    r.category,
  allocated:   r.allocated,
  spent:       r.spent,
  depositPaid: r.deposit_paid,
})

const checklistToDb = (c, userId, idx) => ({
  id:         c.id,
  user_id:    userId,
  phase:      c.phase      || '',
  label:      c.label      || '',
  done:       c.done       || false,
  notes:      c.notes      || '',
  due_date:   c.dueDate    || '',
  sort_order: idx,
})

const checklistFromDb = (r) => ({
  id:      r.id,
  phase:   r.phase,
  label:   r.label,
  done:    r.done,
  notes:   r.notes,
  dueDate: r.due_date,
})

const ideaToDb = (i, userId) => ({
  id:          i.id,
  user_id:     userId,
  title:       i.title       || '',
  description: i.description || '',
  category:    i.category    || 'General',
  colour:      i.colour      || '',
  image_url:   i.imageUrl    || '',
  thumb_url:   i.thumbUrl    || '',
  source:      i.source      || '',
  note:        i.note        || '',
  created_at:  i.createdAt   || new Date().toISOString(),
})

const ideaFromDb = (r) => ({
  id:          r.id,
  title:       r.title,
  description: r.description,
  category:    r.category,
  colour:      r.colour,
  imageUrl:    r.image_url,
  thumbUrl:    r.thumb_url,
  source:      r.source,
  note:        r.note,
  createdAt:   r.created_at,
})

// ─── Provider ────────────────────────────────────────────────────────────────

export function AppProvider({ children }) {
  const { user } = useAuth()

  const [appLoading, setAppLoading] = useState(true)
  // The id of the user whose cloud data we've finished attempting to load.
  // Until this matches the signed-in user, routing must wait: firstLaunchDone
  // is still its default (false) and would wrongly bounce a returning user to
  // the "add your names" welcome page during the load.
  const [loadedUserId, setLoadedUserId] = useState(null)
  // True only after the profile query has SUCCEEDED. A returning user is sent to
  // the welcome/"add your names" page only when this is true and there are still
  // no partner names. If the load failed (e.g. the free-tier DB was waking up),
  // this stays false so we never mistake a returning user for a brand-new one
  // and never let them overwrite their saved profile.
  const [profileReady, setProfileReady] = useState(false)

  // Save status shown to the user: 'idle' | 'saving' | 'saved' | 'error'.
  // Without this a failed cloud write was invisible and looked saved.
  const [syncStatus, setSyncStatus] = useState('idle')
  const syncInFlight = useRef(0)
  const syncErrored  = useRef(false)
  const syncChains   = useRef({}) // per-table promise chain, serialises writes
  // True once cloud data has loaded successfully. Until then we never push a
  // sync, so a failed load (e.g. a paused database) can't overwrite the real
  // cloud data with empty local state.
  const dataLoadedRef = useRef(false)

  // Queue a table sync. Writes to the same table are serialised so a burst of
  // edits can't race the delete/insert; the aggregate status flips to 'saved'
  // only once every queued write for every table has settled.
  // queueWrite runs any write (key = which chain to serialise on) with retries
  // and save-status tracking; queueSync is the table delete/insert case.
  const queueWrite = useCallback((key, writeFn) => {
    // Never push before a successful load, or we could overwrite real cloud
    // data with empty/default local state after a failed load.
    if (!dataLoadedRef.current) return Promise.resolve()
    if (syncInFlight.current === 0) syncErrored.current = false
    syncInFlight.current += 1
    setSyncStatus('saving')

    const prev = syncChains.current[key] || Promise.resolve()
    const next = prev
      .catch(() => {})
      .then(() => withRetry(writeFn))
      .catch((err) => {
        console.error('[HitchedSA] sync failed for', key, err)
        syncErrored.current = true
      })
      .finally(() => {
        syncInFlight.current = Math.max(0, syncInFlight.current - 1)
        if (syncInFlight.current === 0) {
          setSyncStatus(syncErrored.current ? 'error' : 'saved')
        }
      })
    syncChains.current[key] = next
    return next
  }, [])

  const queueSync = useCallback(
    (table, userId, rows) => queueWrite(table, () => syncTable(table, userId, rows)),
    [queueWrite]
  )

  // The Wedding Builder lives in one jsonb column on the profile row, saved
  // with a plain UPDATE (the profile policy already allows it).
  const queueBuilderSave = useCallback(
    (userId, data) => queueWrite('wedding_builder', async () => {
      const { error } = await supabase.from('profiles').update({ wedding_builder: data }).eq('id', userId)
      if (error) throw error
    }),
    [queueWrite]
  )

  const [partners,         setPartnersState]        = useState({ partner1: '', partner2: '' })
  const [weddingDate,      setWeddingDateState]      = useState(null)
  const [firstLaunchDone,  setFirstLaunchDone]       = useState(false)
  const [guests,           setGuestsState]           = useState([])
  const [budget,           setBudgetState]           = useState(getDefaultBudget())
  const [budgetTotal,      setBudgetTotalState]      = useState(200000)
  const [checklist,        setChecklistState]        = useState(getDefaultChecklist())
  const [ideas,            setIdeasState]            = useState([])
  const [venueShortlist,   setVenueShortlistState]   = useState(() => lsLoad(LS_VENUE_SHORTLIST, []))
  const [supplierShortlist,setSupplierShortlistState]= useState(() => lsLoad(LS_SUPPLIER_SHORTLIST, []))
  const [venueLocation,    setVenueLocationState]    = useState('')
  const [weddingBuilder,   setWeddingBuilderState]   = useState(EMPTY_BUILDER)
  const weddingBuilderRef   = useRef(EMPTY_BUILDER)

  // Refs so callbacks always have latest values without being recreated
  const guestsRef           = useRef([])
  const budgetRef           = useRef(getDefaultBudget())
  const checklistRef        = useRef(getDefaultChecklist())
  const ideasRef            = useRef([])
  const venueShortlistRef   = useRef([])
  const supplierShortlistRef= useRef([])

  useEffect(() => { guestsRef.current            = guests           }, [guests])
  useEffect(() => { budgetRef.current             = budget            }, [budget])
  useEffect(() => { checklistRef.current          = checklist         }, [checklist])
  useEffect(() => { ideasRef.current              = ideas             }, [ideas])
  useEffect(() => { venueShortlistRef.current     = venueShortlist    }, [venueShortlist])
  useEffect(() => { supplierShortlistRef.current  = supplierShortlist }, [supplierShortlist])

  // ── Load all data when user changes ──────────────────────────────────────

  useEffect(() => {
    if (!user) { setAppLoading(false); setLoadedUserId(null); setProfileReady(false); return }
    loadAllData(user.id)
  }, [user])

  async function loadAllData(userId) {
    setAppLoading(true)
    setProfileReady(false)
    try {
      const [profileRes, guestsRes, budgetRes, checklistRes, ideasRes] = await withRetry(() => Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('guests').select('*').eq('user_id', userId),
        supabase.from('budget_categories').select('*').eq('user_id', userId),
        supabase.from('checklist_items').select('*').eq('user_id', userId).order('sort_order'),
        supabase.from('ideas').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      ]).then((results) => {
        const failed = results.find((r) => r.error && r.status !== 406) // 406 = .single() no-row, expected
        if (failed) throw failed.error
        return results
      }))

      if (profileRes.data) {
        const p = profileRes.data
        const p1 = p.partner1 || ''
        const p2 = p.partner2 || ''
        setPartnersState({ partner1: p1, partner2: p2 })
        setWeddingDateState(p.wedding_date || null)
        setBudgetTotalState(Number(p.budget_total) || 200000)
        setVenueLocationState(p.venue_location || '')
        const wb = normaliseBuilder(p.wedding_builder)
        setWeddingBuilderState(wb)
        weddingBuilderRef.current = wb
        setFirstLaunchDone(!!(p1 && p2))
      }

      if (guestsRes.data?.length) {
        const mapped = guestsRes.data.map(guestFromDb)
        setGuestsState(mapped)
        guestsRef.current = mapped
      }

      if (budgetRes.data?.length) {
        const mapped = budgetRes.data.map(budgetFromDb)
        setBudgetState(mapped)
        budgetRef.current = mapped
      } else {
        const defaults = getDefaultBudget()
        setBudgetState(defaults)
        budgetRef.current = defaults
        await supabase.from('budget_categories').insert(defaults.map(b => budgetToDb(b, userId)))
      }

      if (checklistRes.data?.length) {
        const mapped = checklistRes.data.map(checklistFromDb)
        setChecklistState(mapped)
        checklistRef.current = mapped
      } else {
        const defaults = getDefaultChecklist()
        setChecklistState(defaults)
        checklistRef.current = defaults
        await supabase.from('checklist_items').insert(defaults.map((c, i) => checklistToDb(c, userId, i)))
      }

      if (ideasRes.data?.length) {
        const mapped = ideasRes.data.map(ideaFromDb)
        setIdeasState(mapped)
        ideasRef.current = mapped
      }

      // The profile query itself succeeded (a genuinely new user simply returns
      // no row), so it is now safe for routing to decide first-launch vs return.
      setProfileReady(true)
      dataLoadedRef.current = true
      setSyncStatus('idle')
    } catch (err) {
      console.error('HitchedSA: failed to load data', err)
      // Load failed (most likely the free-tier database is waking up). Do NOT
      // mark data as loaded, so edits won't overwrite the cloud, and show the
      // user an error with a Retry action instead of a silent blank planner.
      dataLoadedRef.current = false
      setSyncStatus('error')
    } finally {
      // Mark this user's load as attempted (success or failure) so routing can
      // stop waiting. On success firstLaunchDone now reflects the real profile.
      setLoadedUserId(userId)
      setAppLoading(false)
    }
  }

  // ── Profile setters ───────────────────────────────────────────────────────

  const updateProfile = useCallback((fields) => {
    if (!user) return
    supabase.from('profiles').update(fields).eq('id', user.id)
      .then(({ error }) => { if (error) console.error('Profile update error:', error) })
  }, [user])

  const setPartners = useCallback((val) => {
    setPartnersState(val)
    updateProfile({ partner1: val.partner1, partner2: val.partner2 })
  }, [updateProfile])

  const setWeddingDate = useCallback((val) => {
    setWeddingDateState(val)
    updateProfile({ wedding_date: val })
  }, [updateProfile])

  const completeFirstLaunch = useCallback((data) => {
    setPartnersState(data.partners)
    if (data.weddingDate) setWeddingDateState(data.weddingDate)
    setFirstLaunchDone(true)
    if (user) {
      supabase.from('profiles')
        .update({
          partner1:     data.partners.partner1,
          partner2:     data.partners.partner2,
          wedding_date: data.weddingDate || null,
        })
        .eq('id', user.id)
        .then(({ error }) => { if (error) console.error('completeFirstLaunch error:', error) })
    }
  }, [user])

  const setVenueLocation = useCallback((val) => {
    setVenueLocationState(val)
    updateProfile({ venue_location: val })
  }, [updateProfile])

  // ── Collection setters ────────────────────────────────────────────────────

  const setGuests = useCallback((val) => {
    const next = typeof val === 'function' ? val(guestsRef.current) : val
    setGuestsState(next)
    guestsRef.current = next
    if (user) queueSync('guests', user.id, next.map(g => guestToDb(g, user.id)))
  }, [user, queueSync])

  const setBudget = useCallback((val) => {
    const next = typeof val === 'function' ? val(budgetRef.current) : val
    setBudgetState(next)
    budgetRef.current = next
    if (user) queueSync('budget_categories', user.id, next.map(b => budgetToDb(b, user.id)))
  }, [user, queueSync])

  const setBudgetTotal = useCallback((val) => {
    setBudgetTotalState(val)
    updateProfile({ budget_total: val })
  }, [updateProfile])

  const setChecklist = useCallback((val) => {
    const next = typeof val === 'function' ? val(checklistRef.current) : val
    setChecklistState(next)
    checklistRef.current = next
    if (user) queueSync('checklist_items', user.id, next.map((c, i) => checklistToDb(c, user.id, i)))
  }, [user, queueSync])

  const setIdeas = useCallback((val) => {
    const next = typeof val === 'function' ? val(ideasRef.current) : val
    setIdeasState(next)
    ideasRef.current = next
    if (user) queueSync('ideas', user.id, next.map(i => ideaToDb(i, user.id)))
  }, [user, queueSync])

  const setVenueShortlist = useCallback((val) => {
    const next = typeof val === 'function' ? val(venueShortlistRef.current) : val
    setVenueShortlistState(next)
    venueShortlistRef.current = next
    lsSave(LS_VENUE_SHORTLIST, next)
  }, [])

  const setSupplierShortlist = useCallback((val) => {
    const next = typeof val === 'function' ? val(supplierShortlistRef.current) : val
    setSupplierShortlistState(next)
    supplierShortlistRef.current = next
    lsSave(LS_SUPPLIER_SHORTLIST, next)
  }, [])

  const setWeddingBuilder = useCallback((val) => {
    const next = typeof val === 'function' ? val(weddingBuilderRef.current) : val
    setWeddingBuilderState(next)
    weddingBuilderRef.current = next
    if (user) queueBuilderSave(user.id, next)
  }, [user, queueBuilderSave])

  // ── Retry after a failed save/load ────────────────────────────────────────

  const retrySync = useCallback(() => {
    if (!user) return
    if (dataLoadedRef.current) {
      // A save failed after a good load: re-push the current local state.
      queueSync('guests',            user.id, guestsRef.current.map(g => guestToDb(g, user.id)))
      queueSync('budget_categories', user.id, budgetRef.current.map(b => budgetToDb(b, user.id)))
      queueSync('checklist_items',   user.id, checklistRef.current.map((c, i) => checklistToDb(c, user.id, i)))
      queueSync('ideas',             user.id, ideasRef.current.map(i => ideaToDb(i, user.id)))
      queueBuilderSave(user.id, weddingBuilderRef.current)
    } else {
      // The initial load failed: try loading again.
      loadAllData(user.id)
    }
  }, [user, queueSync, queueBuilderSave])

  // ── Clear all data ────────────────────────────────────────────────────────

  const clearAllData = useCallback(async () => {
    if (!user) return
    await Promise.all([
      supabase.from('guests').delete().eq('user_id', user.id),
      supabase.from('budget_categories').delete().eq('user_id', user.id),
      supabase.from('checklist_items').delete().eq('user_id', user.id),
      supabase.from('ideas').delete().eq('user_id', user.id),
      supabase.from('seating_tables').delete().eq('user_id', user.id),
      supabase.from('profiles').update({
        partner1: '', partner2: '', wedding_date: null, budget_total: 200000, venue_location: '',
      }).eq('id', user.id),
      // Separate update so a missing column can never block the reset above.
      supabase.from('profiles').update({ wedding_builder: EMPTY_BUILDER }).eq('id', user.id),
    ])
    window.location.reload()
  }, [user])

  // ── Derived stats ─────────────────────────────────────────────────────────

  const guestCount       = guests.length
  const confirmedCount   = guests.filter((g) => g.rsvp === 'confirmed').length
  const pendingCount     = guests.filter((g) => g.rsvp === 'pending').length
  const declinedCount    = guests.filter((g) => g.rsvp === 'declined').length
  const totalSpent       = budget.reduce((sum, cat) => sum + (Number(cat.spent) || 0), 0)
  const totalAllocated   = budget.reduce((sum, cat) => sum + (Number(cat.allocated) || 0), 0)
  const budgetProgress   = budgetTotal > 0 ? Math.min((totalSpent / budgetTotal) * 100, 100) : 0
  const checklistDone    = checklist.filter((t) => t.done).length
  const checklistProgress= checklist.length > 0 ? Math.round((checklistDone / checklist.length) * 100) : 0

  // Busy while auth data loads OR while a signed-in user's cloud data hasn't
  // been loaded yet. Gating routing on this prevents the login race that dumped
  // returning users onto the welcome/"add your names" page before their profile
  // had loaded.
  const appBusy = appLoading || (!!user && loadedUserId !== user.id)

  return (
    <AppContext.Provider value={{
      appLoading: appBusy,
      partners,          setPartners,
      weddingDate,       setWeddingDate,
      firstLaunchDone,   completeFirstLaunch,
      profileReady,
      guests,            setGuests,
      budget,            setBudget,
      budgetTotal,       setBudgetTotal,
      checklist,         setChecklist,
      ideas,             setIdeas,
      venueShortlist,    setVenueShortlist,
      supplierShortlist, setSupplierShortlist,
      venueLocation,     setVenueLocation,
      weddingBuilder,    setWeddingBuilder,
      syncStatus,        retrySync,
      clearAllData,
      guestCount, confirmedCount, pendingCount, declinedCount,
      totalSpent, totalAllocated, budgetProgress,
      checklistDone, checklistProgress, checklistTotal: checklist.length,
    }}>
      {children}
      <SaveStatus />
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

// ─── Default data ─────────────────────────────────────────────────────────────

function getDefaultBudget() {
  return [
    { id: 'venue',       category: 'Venue',                allocated: 60000, spent: 0, depositPaid: false },
    { id: 'catering',    category: 'Catering',             allocated: 40000, spent: 0, depositPaid: false },
    { id: 'photography', category: 'Photography & Video',  allocated: 25000, spent: 0, depositPaid: false },
    { id: 'dj',          category: 'DJ & Entertainment',   allocated: 15000, spent: 0, depositPaid: false },
    { id: 'flowers',     category: 'Flowers & Floral',     allocated: 12000, spent: 0, depositPaid: false },
    { id: 'cake',        category: 'Wedding Cake',         allocated:  5000, spent: 0, depositPaid: false },
    { id: 'dress',       category: 'Dress & Attire',       allocated: 20000, spent: 0, depositPaid: false },
    { id: 'decor',       category: 'Décor & Styling',      allocated: 10000, spent: 0, depositPaid: false },
    { id: 'transport',   category: 'Transport',            allocated:  8000, spent: 0, depositPaid: false },
    { id: 'other',       category: 'Other',                allocated:  5000, spent: 0, depositPaid: false },
  ]
}

function getDefaultChecklist() {
  const tasks = [
    { phase: 'early',   label: 'Set your wedding budget' },
    { phase: 'early',   label: 'Decide on a rough guest list size' },
    { phase: 'early',   label: 'Research and shortlist venues' },
    { phase: 'early',   label: 'Book your venue' },
    { phase: 'early',   label: 'Set your wedding date' },
    { phase: 'early',   label: 'Choose your wedding theme and colours' },
    { phase: 'early',   label: 'Start researching photographers' },
    { phase: 'early',   label: 'Start looking at wedding dresses' },
    { phase: 'serious', label: 'Book photographer and videographer' },
    { phase: 'serious', label: 'Book DJ or live band' },
    { phase: 'serious', label: 'Book florist' },
    { phase: 'serious', label: 'Send save-the-dates' },
    { phase: 'serious', label: 'Book makeup artist and hair stylist' },
    { phase: 'serious', label: 'Order wedding cake or dessert table' },
    { phase: 'serious', label: 'Book wedding transport (car hire)' },
    { phase: 'serious', label: 'Plan honeymoon' },
    { phase: 'final',   label: 'Send out formal invitations' },
    { phase: 'final',   label: 'Finalise menu with caterer' },
    { phase: 'final',   label: 'Arrange seating plan' },
    { phase: 'final',   label: 'Confirm all supplier bookings' },
    { phase: 'final',   label: 'Purchase wedding rings' },
    { phase: 'final',   label: 'Final dress fitting' },
    { phase: 'final',   label: 'Collect RSVPs and finalise guest list' },
    { phase: 'week',    label: 'Confirm venue setup details' },
    { phase: 'week',    label: 'Deliver items to venue' },
    { phase: 'week',    label: 'Prepare wedding day schedule' },
    { phase: 'week',    label: 'Delegate tasks to wedding party' },
    { phase: 'week',    label: 'Rehearsal dinner' },
    { phase: 'week',    label: 'Prepare supplier payments / envelopes' },
  ]
  return tasks.map((t, i) => ({ ...t, id: `task_${i}`, done: false, notes: '', dueDate: '' }))
}