import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import { tx } from '../i18n/I18nContext'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import SaveStatus from '../components/SaveStatus'
import ViewingBanner from '../components/ViewingBanner'
import { EMPTY_BUILDER, normaliseBuilder } from '../content/weddingPieces'

const AppContext = createContext(null)

// ─── localStorage helpers ───────────────────────────────────────────────────

const LS_VENUE_SHORTLIST    = 'hitchedsa_venue_shortlist'
const LS_SUPPLIER_SHORTLIST = 'hitchedsa_supplier_shortlist'
// Partner sharing: the invite token waiting to be accepted after sign in, and
// the owner whose wedding this browser is currently viewing (view only).
export const LS_JOIN_TOKEN = 'hitchedsa_join_token'
export const LS_VIEWING    = 'hitchedsa_viewing'

function lsLoad(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function lsSave(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)) } catch {}
}

// ─── Account-synced extras ──────────────────────────────────────────────────
// These used to live only in this browser. Each now has its own jsonb column
// on the profile row so it follows the account to every device. The browser
// copy is kept as well, as a backup and so the page opens instantly.
//
// Never-lose-data rules:
//  * If a column does not exist yet, that item stays browser-only, exactly as
//    before, and nothing is written to the cloud for it.
//  * Browser data that has not yet reached the cloud is MERGED with the cloud
//    copy (nothing is overwritten), then uploaded.
//  * Only once an upload has succeeded is the browser copy treated as a mirror
//    of the cloud. Until then it stays marked "not yet uploaded".
//  * Browser data that belongs to a different account is set aside under a
//    backup key and merged back when that account signs in again.

const EXTRAS = {
  notebook:          { col: 'notebook',           ls: 'hitchedsa_notebook',          empty: {}, kind: 'text' },
  seating:           { col: 'seating',            ls: 'hitchedsa_seating',           empty: [], kind: 'list' },
  venueShortlist:    { col: 'venue_shortlist',    ls: LS_VENUE_SHORTLIST,            empty: [], kind: 'list' },
  supplierShortlist: { col: 'supplier_shortlist', ls: LS_SUPPLIER_SHORTLIST,         empty: [], kind: 'list' },
  shortlistNotes:    { col: 'shortlist_notes',    ls: 'hitchedsa_shortlist_notes',   empty: {}, kind: 'text' },
  shortlistRatings:  { col: 'shortlist_ratings',  ls: 'hitchedsa_shortlist_ratings', empty: {}, kind: 'map' },
}
const EXTRA_KEYS = Object.keys(EXTRAS)
const LS_LOCAL_OWNER = 'hitchedsa_local_owner'   // account the browser copy belongs to
const LS_SYNCED      = 'hitchedsa_cloud_synced'  // { [userId]: { [key]: true } }
const backupKey = (userId) => `hitchedsa_backup_${userId}`

const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

function isEmptyExtra(v) {
  if (v == null) return true
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'object') return Object.values(v).every((x) => x == null || x === '' || x === 0)
  return false
}

// Two versions of the same text: keep both unless one already contains the other.
function mergeText(cloud, local) {
  const c = typeof cloud === 'string' ? cloud : ''
  const l = typeof local === 'string' ? local : ''
  if (!l.trim()) return c
  if (!c.trim()) return l
  if (c.includes(l)) return c
  if (l.includes(c)) return l
  return `${c}\n\n${l}`
}

function mergeExtra(kind, cloud, local) {
  if (isEmptyExtra(local)) return cloud
  if (isEmptyExtra(cloud)) return local
  if (kind === 'list') {
    const c = Array.isArray(cloud) ? cloud : []
    const l = Array.isArray(local) ? local : []
    const ids = new Set(c.map((x) => (x && x.id != null ? x.id : JSON.stringify(x))))
    return [...c, ...l.filter((x) => !ids.has(x && x.id != null ? x.id : JSON.stringify(x)))]
  }
  const c = cloud && typeof cloud === 'object' ? cloud : {}
  const l = local && typeof local === 'object' ? local : {}
  if (kind === 'map') return { ...l, ...c }
  const out = { ...c }
  for (const k of Object.keys(l)) out[k] = mergeText(c[k], l[k])
  return out
}

function readSynced(userId) {
  return lsLoad(LS_SYNCED, {})?.[userId] || {}
}
function writeSynced(userId, key, value) {
  const all = lsLoad(LS_SYNCED, {}) || {}
  all[userId] = { ...(all[userId] || {}), [key]: value }
  lsSave(LS_SYNCED, all)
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

// group_name is only sent once the column is known to exist in the database
// (see SUPABASE_MIGRATION_guest_groups.sql). Sending a missing column would
// make every guest save fail.
const guestToDb = (g, userId, withGroup = false) => ({
  ...(withGroup ? { group_name: (g.group || '').trim() } : {}),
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
  group:     r.group_name  || '',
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

  // View-only partner mode. While true, NOTHING is written to the database:
  // every setter is blocked and every save path returns early. The database
  // also only grants partners read access, so this is a second lock.
  const readOnlyRef = useRef(false)
  const [viewing, setViewing] = useState(null) // { ownerId, names } or null
  const [sharedWithMe, setSharedWithMe] = useState([]) // [{ ownerId, names }]
  const [readOnlyNotice, setReadOnlyNotice] = useState(0)
  const blockedEdit = () => {
    if (!readOnlyRef.current) return false
    setReadOnlyNotice((n) => n + 1)
    return true
  }

  // Queue a table sync. Writes to the same table are serialised so a burst of
  // edits can't race the delete/insert; the aggregate status flips to 'saved'
  // only once every queued write for every table has settled.
  // queueWrite runs any write (key = which chain to serialise on) with retries
  // and save-status tracking; queueSync is the table delete/insert case.
  const queueWrite = useCallback((key, writeFn) => {
    // Never push before a successful load, or we could overwrite real cloud
    // data with empty/default local state after a failed load.
    if (!dataLoadedRef.current || readOnlyRef.current) return Promise.resolve()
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
  const guestGroupColRef = useRef(false)
  const [guestGroupsReady, setGuestGroupsReady] = useState(false)
  const [budget,           setBudgetState]           = useState(getDefaultBudget())
  const [budgetTotal,      setBudgetTotalState]      = useState(200000)
  const [checklist,        setChecklistState]        = useState(getDefaultChecklist())
  const [ideas,            setIdeasState]            = useState([])
  const [extras, setExtrasState] = useState(() =>
    Object.fromEntries(EXTRA_KEYS.map((k) => [k, lsLoad(EXTRAS[k].ls, EXTRAS[k].empty)]))
  )
  const extrasRef      = useRef(extras)
  const extraColsRef   = useRef(new Set()) // extras whose column exists in the database
  const extraVersion   = useRef({})        // bumps on every edit, per extra
  const extraTimers    = useRef({})        // debounce timers for cloud saves
  const dataIdRef      = useRef(null)      // whose data is on screen
  const [venueLocation,    setVenueLocationState]    = useState('')
  const [weddingBuilder,   setWeddingBuilderState]   = useState(EMPTY_BUILDER)
  const weddingBuilderRef   = useRef(EMPTY_BUILDER)

  // Refs so callbacks always have latest values without being recreated
  const guestsRef           = useRef([])
  const budgetRef           = useRef(getDefaultBudget())
  const checklistRef        = useRef(getDefaultChecklist())
  const ideasRef            = useRef([])

  useEffect(() => { guestsRef.current            = guests           }, [guests])
  useEffect(() => { budgetRef.current             = budget            }, [budget])
  useEffect(() => { checklistRef.current          = checklist         }, [checklist])
  useEffect(() => { ideasRef.current              = ideas             }, [ideas])

  // ── Account-synced extras: save, load, refresh ───────────────────────────

  const putExtras = (patch) => {
    extrasRef.current = { ...extrasRef.current, ...patch }
    setExtrasState(extrasRef.current)
  }

  // Uploads one extra. The "uploaded" mark is set only when the write succeeded
  // AND no newer edit happened meanwhile, so an unsent edit is never forgotten.
  const saveExtraNow = useCallback((key) => {
    clearTimeout(extraTimers.current[key])
    delete extraTimers.current[key]
    const userId = dataIdRef.current
    if (!userId || readOnlyRef.current || !extraColsRef.current.has(key)) return
    const version = extraVersion.current[key] || 0
    queueWrite(`extra_${key}`, async () => {
      const value = extrasRef.current[key]
      const { error } = await supabase.from('profiles').update({ [EXTRAS[key].col]: value }).eq('id', userId)
      if (error) throw error
      if ((extraVersion.current[key] || 0) === version) writeSynced(userId, key, true)
    })
  }, [queueWrite])

  const setExtra = useCallback((key, val) => {
    if (blockedEdit()) return
    const prev = extrasRef.current[key]
    const next = typeof val === 'function' ? val(prev) : val
    putExtras({ [key]: next })
    lsSave(EXTRAS[key].ls, next)
    extraVersion.current[key] = (extraVersion.current[key] || 0) + 1
    if (!user) return
    writeSynced(user.id, key, false)
    clearTimeout(extraTimers.current[key])
    extraTimers.current[key] = setTimeout(() => saveExtraNow(key), 800)
  }, [user, saveExtraNow])

  // Send any waiting edits straight away when the tab is hidden or closed.
  useEffect(() => {
    const flush = () => Object.keys(extraTimers.current).forEach((k) => saveExtraNow(k))
    const onVis = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', flush)
    }
  }, [saveExtraNow])

  // Works out what to show for each extra after the profile row has loaded,
  // following the never-lose-data rules above. Returns the extras to upload.
  function applyExtras(profile, userId, readOnly) {
    const cols = new Set(EXTRA_KEYS.filter((k) => profile && Object.prototype.hasOwnProperty.call(profile, EXTRAS[k].col)))
    extraColsRef.current = cols
    const next = {}

    if (readOnly) {
      // Viewing a partner's wedding: show their copy and never touch this browser's.
      for (const k of EXTRA_KEYS) next[k] = cols.has(k) && profile[EXTRAS[k].col] != null ? profile[EXTRAS[k].col] : EXTRAS[k].empty
      putExtras(next)
      return []
    }

    let owner = null
    try { owner = localStorage.getItem(LS_LOCAL_OWNER) } catch { /* private mode */ }
    const ours = !owner || owner === userId
    const legacy = Object.fromEntries(EXTRA_KEYS.map((k) => [k, lsLoad(EXTRAS[k].ls, EXTRAS[k].empty)]))

    // The browser copy belongs to another account: set aside anything of theirs
    // that has not reached the cloud yet, before this account uses the browser.
    if (!ours && cols.size) {
      const theirSynced = readSynced(owner)
      const theirs = lsLoad(backupKey(owner), {}) || {}
      let changed = false
      for (const k of cols) {
        if (!theirSynced[k] && !isEmptyExtra(legacy[k])) {
          theirs[k] = mergeExtra(EXTRAS[k].kind, theirs[k], legacy[k])
          changed = true
        }
      }
      if (changed) lsSave(backupKey(owner), theirs)
    }

    // Anything this account left behind earlier when someone else signed in here.
    const mine = lsLoad(backupKey(userId), null)
    const synced = readSynced(userId)
    const upload = []

    for (const k of EXTRA_KEYS) {
      const cfg = EXTRAS[k]
      if (!cols.has(k)) { next[k] = legacy[k]; continue } // column not there yet: browser only, as before
      const cloud = profile[cfg.col]
      let local = ours && !synced[k] ? legacy[k] : cfg.empty
      if (mine && !isEmptyExtra(mine[k])) local = mergeExtra(cfg.kind, local, mine[k])
      let value = cloud ?? cfg.empty
      if (!isEmptyExtra(local)) {
        value = mergeExtra(cfg.kind, cloud ?? cfg.empty, local)
        if (!sameJson(value, cloud)) { upload.push(k); writeSynced(userId, k, false) }
        else writeSynced(userId, k, true)
      } else if (!synced[k]) {
        writeSynced(userId, k, true)
      }
      next[k] = value
      lsSave(cfg.ls, value)
    }

    if (cols.size) {
      try { localStorage.setItem(LS_LOCAL_OWNER, userId) } catch { /* private mode */ }
      // Its contents are now in the browser copy, still marked "not yet uploaded".
      if (mine) { try { localStorage.removeItem(backupKey(userId)) } catch { /* private mode */ } }
    }
    putExtras(next)
    return upload
  }

  // When the tab comes back into view, pick up changes made on another device.
  // Skips any item with an edit that has not been uploaded yet.
  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== 'visible') return
      const id = dataIdRef.current
      const keys = [...extraColsRef.current]
      if (!user || !id || !dataLoadedRef.current || !keys.length) return
      const versions = Object.fromEntries(keys.map((k) => [k, extraVersion.current[k] || 0]))
      const { data, error } = await supabase.from('profiles').select(keys.map((k) => EXTRAS[k].col).join(',')).eq('id', id).single()
      if (error || !data || dataIdRef.current !== id) return
      const synced = readOnlyRef.current ? null : readSynced(id)
      const patch = {}
      for (const k of keys) {
        if ((extraVersion.current[k] || 0) !== versions[k] || extraTimers.current[k]) continue
        if (synced && !synced[k]) continue
        const value = data[EXTRAS[k].col] ?? EXTRAS[k].empty
        if (sameJson(value, extrasRef.current[k])) continue
        patch[k] = value
        if (!readOnlyRef.current) lsSave(EXTRAS[k].ls, value)
      }
      if (Object.keys(patch).length) putExtras(patch)
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [user])

  // ── Load all data when user changes ──────────────────────────────────────

  useEffect(() => {
    if (!user) { dataIdRef.current = null; dataLoadedRef.current = false; setAppLoading(false); setLoadedUserId(null); setProfileReady(false); return }
    loadAllData(user.id)
  }, [user])

  // Accepts a waiting invite, finds the weddings shared with this user and
  // decides whose data to show. Returns the owner id to view, or null for the
  // user's own planner. Any failure here (e.g. sharing not set up in the
  // database yet) simply falls back to the user's own planner.
  async function resolveSharing(userId) {
    let token = null
    let wanted = null
    try { token = localStorage.getItem(LS_JOIN_TOKEN) } catch { /* private mode */ }
    if (token) {
      const { data, error } = await supabase.rpc('join_wedding', { invite_token: token })
      // Keep the token for next time only if the database could not be reached;
      // a definite answer (accepted, or a clear "not valid") clears it.
      if (!error || error.code) {
        try { localStorage.removeItem(LS_JOIN_TOKEN) } catch { /* private mode */ }
      }
      if (error) console.error('[HitchedSA] invite not accepted:', error.message)
      else if (data) {
        wanted = data
        try { localStorage.setItem(LS_VIEWING, data) } catch { /* private mode */ }
      }
    }
    if (!wanted) {
      try { wanted = localStorage.getItem(LS_VIEWING) } catch { /* private mode */ }
    }

    let shares = []
    let sharesKnown = false
    try {
      const { data, error } = await supabase
        .from('wedding_shares')
        .select('owner_id')
        .eq('partner_id', userId)
      sharesKnown = !error
      if (!error && data?.length) {
        const ids = [...new Set(data.map((s) => s.owner_id))]
        const { data: profs } = await supabase.from('profiles').select('id, partner1, partner2').in('id', ids)
        shares = ids.map((id) => {
          const p = (profs || []).find((x) => x.id === id)
          const names = p && (p.partner1 || p.partner2) ? [p.partner1, p.partner2].filter(Boolean).join(' & ') : tx('Your partner')
          return { ownerId: id, names }
        })
      }
    } catch { /* sharing not available */ }
    setSharedWithMe(shares)

    const match = wanted && shares.find((s) => s.ownerId === wanted)
    if (!match) {
      // Only forget the choice when we know for sure the share is gone.
      if (wanted && sharesKnown) { try { localStorage.removeItem(LS_VIEWING) } catch { /* private mode */ } }
      readOnlyRef.current = false
      setViewing(null)
      return null
    }
    readOnlyRef.current = true
    setViewing(match)
    return match.ownerId
  }

  async function loadAllData(userId) {
    setAppLoading(true)
    setProfileReady(false)
    try {
      const viewOwner = await resolveSharing(userId).catch(() => null)
      const readOnly = !!viewOwner
      const dataId = viewOwner || userId
      const [profileRes, guestsRes, budgetRes, checklistRes, ideasRes] = await withRetry(() => Promise.all([
        supabase.from('profiles').select('*').eq('id', dataId).single(),
        supabase.from('guests').select('*').eq('user_id', dataId),
        supabase.from('budget_categories').select('*').eq('user_id', dataId),
        supabase.from('checklist_items').select('*').eq('user_id', dataId).order('sort_order'),
        supabase.from('ideas').select('*').eq('user_id', dataId).order('created_at', { ascending: false }),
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
      dataIdRef.current = dataId
      const extrasToUpload = applyExtras(profileRes.data, dataId, readOnly)

      // Does the guests table have the family/group column yet?
      let hasGroupCol = false
      if (guestsRes.data?.length) hasGroupCol = Object.prototype.hasOwnProperty.call(guestsRes.data[0], 'group_name')
      else {
        const probe = await supabase.from('guests').select('group_name').limit(1)
        hasGroupCol = !probe.error
      }
      guestGroupColRef.current = hasGroupCol
      setGuestGroupsReady(hasGroupCol)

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
        if (!readOnly) await supabase.from('budget_categories').insert(defaults.map(b => budgetToDb(b, userId)))
      }

      if (checklistRes.data?.length) {
        const mapped = checklistRes.data.map(checklistFromDb)
        setChecklistState(mapped)
        checklistRef.current = mapped
      } else {
        const defaults = getDefaultChecklist()
        setChecklistState(defaults)
        checklistRef.current = defaults
        if (!readOnly) await supabase.from('checklist_items').insert(defaults.map((c, i) => checklistToDb(c, userId, i)))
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
      // Browser-only notes, seating and shortlists go up to the account now.
      extrasToUpload.forEach((k) => saveExtraNow(k))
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
    if (blockedEdit()) return
    if (!user) return
    supabase.from('profiles').update(fields).eq('id', user.id)
      .then(({ error }) => { if (error) console.error('Profile update error:', error) })
  }, [user])

  const setPartners = useCallback((val) => {
    if (blockedEdit()) return
    setPartnersState(val)
    updateProfile({ partner1: val.partner1, partner2: val.partner2 })
  }, [updateProfile])

  const setWeddingDate = useCallback((val) => {
    if (blockedEdit()) return
    setWeddingDateState(val)
    updateProfile({ wedding_date: val })
  }, [updateProfile])

  const completeFirstLaunch = useCallback((data) => {
    if (blockedEdit()) return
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
    if (blockedEdit()) return
    setVenueLocationState(val)
    updateProfile({ venue_location: val })
  }, [updateProfile])

  // ── Collection setters ────────────────────────────────────────────────────

  const setGuests = useCallback((val) => {
    if (blockedEdit()) return
    const next = typeof val === 'function' ? val(guestsRef.current) : val
    setGuestsState(next)
    guestsRef.current = next
    if (user) queueSync('guests', user.id, next.map(g => guestToDb(g, user.id, guestGroupColRef.current)))
  }, [user, queueSync])

  const setBudget = useCallback((val) => {
    if (blockedEdit()) return
    const next = typeof val === 'function' ? val(budgetRef.current) : val
    setBudgetState(next)
    budgetRef.current = next
    if (user) queueSync('budget_categories', user.id, next.map(b => budgetToDb(b, user.id)))
  }, [user, queueSync])

  const setBudgetTotal = useCallback((val) => {
    if (blockedEdit()) return
    setBudgetTotalState(val)
    updateProfile({ budget_total: val })
  }, [updateProfile])

  const setChecklist = useCallback((val) => {
    if (blockedEdit()) return
    const next = typeof val === 'function' ? val(checklistRef.current) : val
    setChecklistState(next)
    checklistRef.current = next
    if (user) queueSync('checklist_items', user.id, next.map((c, i) => checklistToDb(c, user.id, i)))
  }, [user, queueSync])

  const setIdeas = useCallback((val) => {
    if (blockedEdit()) return
    const next = typeof val === 'function' ? val(ideasRef.current) : val
    setIdeasState(next)
    ideasRef.current = next
    if (user) queueSync('ideas', user.id, next.map(i => ideaToDb(i, user.id)))
  }, [user, queueSync])

  const setVenueShortlist    = useCallback((val) => setExtra('venueShortlist', val),    [setExtra])
  const setSupplierShortlist = useCallback((val) => setExtra('supplierShortlist', val), [setExtra])
  const setShortlistNotes    = useCallback((val) => setExtra('shortlistNotes', val),    [setExtra])
  const setShortlistRatings  = useCallback((val) => setExtra('shortlistRatings', val),  [setExtra])
  const setNotebook          = useCallback((val) => setExtra('notebook', val),          [setExtra])
  const setSeating           = useCallback((val) => setExtra('seating', val),           [setExtra])

  const setWeddingBuilder = useCallback((val) => {
    if (blockedEdit()) return
    const next = typeof val === 'function' ? val(weddingBuilderRef.current) : val
    setWeddingBuilderState(next)
    weddingBuilderRef.current = next
    if (user) queueBuilderSave(user.id, next)
  }, [user, queueBuilderSave])

  // ── Retry after a failed save/load ────────────────────────────────────────

  const retrySync = useCallback(() => {
    if (!user) return
    if (dataLoadedRef.current && !readOnlyRef.current) {
      // A save failed after a good load: re-push the current local state.
      queueSync('guests',            user.id, guestsRef.current.map(g => guestToDb(g, user.id, guestGroupColRef.current)))
      queueSync('budget_categories', user.id, budgetRef.current.map(b => budgetToDb(b, user.id)))
      queueSync('checklist_items',   user.id, checklistRef.current.map((c, i) => checklistToDb(c, user.id, i)))
      queueSync('ideas',             user.id, ideasRef.current.map(i => ideaToDb(i, user.id)))
      queueBuilderSave(user.id, weddingBuilderRef.current)
      const synced = readSynced(user.id)
      EXTRA_KEYS.forEach((k) => { if (!synced[k]) saveExtraNow(k) })
    } else {
      // The initial load failed: try loading again.
      loadAllData(user.id)
    }
  }, [user, queueSync, queueBuilderSave, saveExtraNow])

  // ── Clear all data ────────────────────────────────────────────────────────

  const clearAllData = useCallback(async () => {
    if (blockedEdit()) return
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
    // The shortlists are listed in the "clear everything" warning, so they go
    // too. The notebook and seating plan were never part of a reset and stay.
    const shortlistKeys = ['venueShortlist', 'supplierShortlist', 'shortlistNotes', 'shortlistRatings']
    const cloudCols = shortlistKeys.filter((k) => extraColsRef.current.has(k))
    if (cloudCols.length) {
      await supabase.from('profiles')
        .update(Object.fromEntries(cloudCols.map((k) => [EXTRAS[k].col, EXTRAS[k].empty])))
        .eq('id', user.id)
    }
    shortlistKeys.forEach((k) => { lsSave(EXTRAS[k].ls, EXTRAS[k].empty); writeSynced(user.id, k, true) })
    window.location.reload()
  }, [user])

  // ── Partner sharing: switch between your own planner and a shared one ────
  // A full reload keeps it simple and safe: everything is loaded fresh for the
  // chosen wedding and no half-switched state can ever be saved.

  const viewWedding = useCallback((ownerId) => {
    try { localStorage.setItem(LS_VIEWING, ownerId) } catch { /* private mode */ }
    window.location.assign('/dashboard')
  }, [])

  const viewOwnPlanner = useCallback(() => {
    try { localStorage.removeItem(LS_VIEWING) } catch { /* private mode */ }
    window.location.assign('/dashboard')
  }, [])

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
      guests,            setGuests, guestGroupsReady,
      budget,            setBudget,
      budgetTotal,       setBudgetTotal,
      checklist,         setChecklist,
      ideas,             setIdeas,
      venueShortlist:    extras.venueShortlist,    setVenueShortlist,
      supplierShortlist: extras.supplierShortlist, setSupplierShortlist,
      shortlistNotes:    extras.shortlistNotes,    setShortlistNotes,
      shortlistRatings:  extras.shortlistRatings,  setShortlistRatings,
      notebook:          extras.notebook,          setNotebook,
      seating:           extras.seating,           setSeating,
      notebookInCloud:   extraColsRef.current.has('notebook'),
      venueLocation,     setVenueLocation,
      weddingBuilder,    setWeddingBuilder,
      syncStatus,        retrySync,
      clearAllData,
      readOnly: !!viewing, viewing, sharedWithMe, viewWedding, viewOwnPlanner,
      guestCount, confirmedCount, pendingCount, declinedCount,
      totalSpent, totalAllocated, budgetProgress,
      checklistDone, checklistProgress, checklistTotal: checklist.length,
    }}>
      {children}
      <SaveStatus />
      {viewing && <ViewingBanner names={viewing.names} notice={readOnlyNotice} onLeave={viewOwnPlanner} />}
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
    { id: 'venue',       category: tx('Venue'),                allocated: 60000, spent: 0, depositPaid: false },
    { id: 'catering',    category: tx('Catering'),             allocated: 40000, spent: 0, depositPaid: false },
    { id: 'photography', category: tx('Photography & Video'),  allocated: 25000, spent: 0, depositPaid: false },
    { id: 'dj',          category: tx('DJ & Entertainment'),   allocated: 15000, spent: 0, depositPaid: false },
    { id: 'flowers',     category: tx('Flowers & Floral'),     allocated: 12000, spent: 0, depositPaid: false },
    { id: 'cake',        category: tx('Wedding Cake'),         allocated:  5000, spent: 0, depositPaid: false },
    { id: 'dress',       category: tx('Dress & Attire'),       allocated: 20000, spent: 0, depositPaid: false },
    { id: 'decor',       category: tx('Décor & Styling'),      allocated: 10000, spent: 0, depositPaid: false },
    { id: 'transport',   category: tx('Transport'),            allocated:  8000, spent: 0, depositPaid: false },
    { id: 'other',       category: tx('Other'),                allocated:  5000, spent: 0, depositPaid: false },
  ]
}

function getDefaultChecklist() {
  const tasks = [
    { phase: 'early',   label: tx('Set your wedding budget') },
    { phase: 'early',   label: tx('Decide on a rough guest list size') },
    { phase: 'early',   label: tx('Research and shortlist venues') },
    { phase: 'early',   label: tx('Book your venue') },
    { phase: 'early',   label: tx('Set your wedding date') },
    { phase: 'early',   label: tx('Choose your wedding theme and colours') },
    { phase: 'early',   label: tx('Start researching photographers') },
    { phase: 'early',   label: tx('Start looking at wedding dresses') },
    { phase: 'serious', label: tx('Book photographer and videographer') },
    { phase: 'serious', label: tx('Book DJ or live band') },
    { phase: 'serious', label: tx('Book florist') },
    { phase: 'serious', label: tx('Send save-the-dates') },
    { phase: 'serious', label: tx('Book makeup artist and hair stylist') },
    { phase: 'serious', label: tx('Order wedding cake or dessert table') },
    { phase: 'serious', label: tx('Book wedding transport (car hire)') },
    { phase: 'serious', label: tx('Plan honeymoon') },
    { phase: 'final',   label: tx('Send out formal invitations') },
    { phase: 'final',   label: tx('Finalise menu with caterer') },
    { phase: 'final',   label: tx('Arrange seating plan') },
    { phase: 'final',   label: tx('Confirm all supplier bookings') },
    { phase: 'final',   label: tx('Purchase wedding rings') },
    { phase: 'final',   label: tx('Final dress fitting') },
    { phase: 'final',   label: tx('Collect RSVPs and finalise guest list') },
    { phase: 'week',    label: tx('Confirm venue setup details') },
    { phase: 'week',    label: tx('Deliver items to venue') },
    { phase: 'week',    label: tx('Prepare wedding day schedule') },
    { phase: 'week',    label: tx('Delegate tasks to wedding party') },
    { phase: 'week',    label: tx('Rehearsal dinner') },
    { phase: 'week',    label: tx('Prepare supplier payments / envelopes') },
  ]
  return tasks.map((t, i) => ({ ...t, id: `task_${i}`, done: false, notes: '', dueDate: '' }))
}