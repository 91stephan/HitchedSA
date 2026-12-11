// Client-side admin allowlist. This ONLY controls whether the "Admin" switch is
// shown in the UI; it is not a security boundary. Every piece of admin data is
// gated server-side in netlify/functions/admin-data.js, which independently
// verifies the caller's login token against its own allowlist before returning
// anything. Editing this file cannot grant anyone real admin access.
export const ADMIN_EMAILS = ['91stephan@gmail.com']

export function isAdminEmail(email) {
  return !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase())
}

// Online RSVP and invitations are on trial: only the admin account sees them
// (Guests tab, Settings, Wedding Builder links). Set this to true to give the
// feature to everyone. Guest pages at /rsvp/... work for any page that exists.
export const RSVP_FOR_EVERYONE = false

export const canUseRsvp = (isAdmin) => RSVP_FOR_EVERYONE || !!isAdmin
