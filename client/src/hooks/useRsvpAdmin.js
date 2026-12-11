import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { makeSlug, makeToken } from '../lib/rsvp'

// The couple's side of online RSVP: their wedding page, personal invite links
// and the replies guests sent.
//
// Data safety:
//  - These three tables are separate from the guest list and are written row
//    by row, never with the guest list's replace-all save.
//  - A reply is copied onto the guest's RSVP status here, through the normal
//    guest save, and only marked "applied" once that save has finished. If the
//    save fails, the reply stays unapplied and is tried again next time.
//  - Until SUPABASE_MIGRATION_rsvp.sql has run, status is 'missing' and the
//    page shows setup instructions instead of any controls.
//  - A partner viewing someone else's wedding can see everything but nothing
//    is ever written.

const isMissingTable = (err) => {
  const m = `${err?.code || ''} ${err?.message || ''}`
  return /42P01|PGRST205|PGRST202|does not exist|Could not find the (table|function)/i.test(m)
}

export function useRsvpAdmin() {
  const { user } = useAuth()
  const { viewing, readOnly, guests, setGuests, syncStatus } = useApp()
  const ownerId = viewing?.ownerId || user?.id

  const [status, setStatus] = useState('loading') // loading | missing | ready | error
  const [page, setPage] = useState(null)
  const [invites, setInvites] = useState([])
  const [responses, setResponses] = useState([])

  const load = useCallback(async () => {
    if (!ownerId) return
    try {
      const pg = await supabase.from('wedding_pages').select('*').eq('owner_id', ownerId).maybeSingle()
      if (pg.error) {
        setStatus(isMissingTable(pg.error) ? 'missing' : 'error')
        return
      }
      const [inv, res] = await Promise.all([
        supabase.from('rsvp_invites').select('*').eq('owner_id', ownerId).order('created_at'),
        supabase.from('rsvp_responses').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }),
      ])
      if (inv.error || res.error) {
        setStatus(isMissingTable(inv.error || res.error) ? 'missing' : 'error')
        return
      }
      setPage(pg.data || null)
      setInvites(inv.data || [])
      setResponses(res.data || [])
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [ownerId])

  useEffect(() => { load() }, [load])

  // ── Wedding page ─────────────────────────────────────────────────────────
  const savePage = useCallback(async ({ enabled, details }, names) => {
    if (readOnly || !ownerId) return null
    if (page) {
      const patch = { updated_at: new Date().toISOString() }
      if (enabled !== undefined) patch.enabled = enabled
      if (details !== undefined) patch.details = details
      const { data, error } = await supabase.from('wedding_pages').update(patch).eq('owner_id', ownerId).select().single()
      if (error) throw error
      setPage(data)
      return data
    }
    const row = {
      owner_id: ownerId,
      slug: makeSlug(names?.partner1, names?.partner2),
      enabled: !!enabled,
      details: details || {},
    }
    const { data, error } = await supabase.from('wedding_pages').insert(row).select().single()
    if (error) throw error
    setPage(data)
    return data
  }, [page, ownerId, readOnly])

  // ── Personal invite links ────────────────────────────────────────────────
  const createInvite = useCallback(async (guestIds, label) => {
    if (readOnly || !ownerId) return null
    const row = { token: makeToken(), owner_id: ownerId, guest_ids: guestIds, label: label || '' }
    const { data, error } = await supabase.from('rsvp_invites').insert(row).select().single()
    if (error) throw error
    setInvites((prev) => [...prev, data])
    return data
  }, [ownerId, readOnly])

  const updateInviteGuests = useCallback(async (token, guestIds) => {
    if (readOnly || !ownerId) return
    const { data, error } = await supabase.from('rsvp_invites')
      .update({ guest_ids: guestIds }).eq('token', token).eq('owner_id', ownerId).select().single()
    if (error) throw error
    setInvites((prev) => prev.map((i) => (i.token === token ? data : i)))
  }, [ownerId, readOnly])

  // ── Replies ──────────────────────────────────────────────────────────────
  const linkResponse = useCallback(async (id, guestId) => {
    if (readOnly) return
    const { data, error } = await supabase.from('rsvp_responses')
      .update({ guest_id: guestId, applied_at: null }).eq('id', id).eq('owner_id', ownerId).select().single()
    if (error) throw error
    setResponses((prev) => prev.map((r) => (r.id === id ? data : r)))
  }, [ownerId, readOnly])

  const deleteResponse = useCallback(async (id) => {
    if (readOnly) return
    const { error } = await supabase.from('rsvp_responses').delete().eq('id', id).eq('owner_id', ownerId)
    if (error) throw error
    setResponses((prev) => prev.filter((r) => r.id !== id))
  }, [ownerId, readOnly])

  // ── Copy new replies onto the guest list ─────────────────────────────────
  // Newest unapplied reply per guest wins. Marked applied only after the guest
  // save reports 'saved'.
  const pendingApply = useRef([])
  const sawSaving = useRef(false)
  const failedOnce = useRef(false) // after a failed save, wait for the next visit

  const markApplied = useCallback((ids) => {
    const now = new Date().toISOString()
    supabase.from('rsvp_responses').update({ applied_at: now }).in('id', ids).eq('owner_id', ownerId)
      .then(({ error }) => {
        if (!error) setResponses((prev) => prev.map((r) => (ids.includes(r.id) ? { ...r, applied_at: now } : r)))
      })
  }, [ownerId])

  useEffect(() => {
    if (readOnly || status !== 'ready' || pendingApply.current.length || failedOnce.current) return
    const byId = new Map(guests.map((g) => [g.id, g]))
    const fresh = responses.filter((r) => !r.applied_at && r.guest_id && byId.has(r.guest_id))
    if (!fresh.length) return

    const latest = new Map() // guest_id -> newest reply (responses are newest first)
    for (const r of fresh) if (!latest.has(r.guest_id)) latest.set(r.guest_id, r)

    const want = (r) => (r.attending ? 'confirmed' : 'declined')
    const changes = [...latest.values()].filter((r) => byId.get(r.guest_id).rsvp !== want(r))
    const ids = fresh.map((r) => r.id)

    // Guest list already shows these answers: nothing to save, just mark them.
    if (!changes.length) { markApplied(ids); return }

    pendingApply.current = ids
    sawSaving.current = false
    setGuests((prev) => prev.map((g) => {
      const r = latest.get(g.id)
      return r ? { ...g, rsvp: want(r) } : g
    }))
  }, [responses, guests, status, readOnly, setGuests, markApplied])

  useEffect(() => {
    if (!pendingApply.current.length) return
    if (syncStatus === 'saving') { sawSaving.current = true; return }
    if (syncStatus === 'error') { pendingApply.current = []; failedOnce.current = true; return }
    if (syncStatus === 'saved' && sawSaving.current) {
      const ids = pendingApply.current
      pendingApply.current = []
      markApplied(ids)
    }
  }, [syncStatus, markApplied])

  return {
    status, readOnly, page, invites, responses,
    reload: load, savePage, createInvite, updateInviteGuests, linkResponse, deleteResponse,
  }
}
