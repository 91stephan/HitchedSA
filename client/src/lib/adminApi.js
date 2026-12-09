// Client wrapper for the server-gated admin data function. The server is the
// real authority on who is an admin; this just attaches the login token.
import { supabase } from './supabase'

const ENDPOINT = '/.netlify/functions/admin-data'

async function post(payload, accessToken) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  })
  let data = {}
  try { data = await res.json() } catch { /* non-JSON error */ }
  return { res, data }
}

async function call(payload) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const e = new Error('Please sign in.')
    e.code = 'auth'
    throw e
  }

  let { res, data } = await post(payload, session.access_token)

  // A login token that has just expired is refreshed once and tried again.
  if (res.status === 401) {
    const { data: fresh } = await supabase.auth.refreshSession()
    if (fresh?.session?.access_token) {
      ({ res, data } = await post(payload, fresh.session.access_token))
    }
  }

  if (res.status === 404) {
    throw new Error('The admin data service is not running here. On the local preview it only works on the live site (hitchedsa.co.za/admin).')
  }

  if (res.status === 403) {
    const e = new Error('Your account does not have admin access.')
    e.code = 'forbidden'
    throw e
  }
  if (res.status === 401) {
    const e = new Error(data.reason
      ? `The server could not confirm your login: ${data.reason}. If you are signed in, the Supabase keys set on Netlify may not match the live project.`
      : 'Please sign in.')
    e.code = 'auth'
    throw e
  }
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status}).`)
  }
  return data
}

export function fetchAdminOverview() {
  return call({ action: 'overview' })
}

export function fetchAdminUsers() {
  return call({ action: 'users' })
}
