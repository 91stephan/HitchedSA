import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useRsvpAdmin } from '../hooks/useRsvpAdmin'
import { useT } from '../i18n/I18nContext'
import InviteVoiceSettings from './InviteVoiceSettings'

// Settings: one safety switch for online RSVP. While it is off, invites can
// not be sent from Guests > Invitations & RSVP and guests can not open the
// wedding page. Everything is set up under Guests. Hidden until the RSVP
// tables exist, and hidden while viewing a partner's wedding (view only).
export default function RsvpSettings() {
  const t = useT()
  const { partners } = useApp()
  const rsvp = useRsvpAdmin()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  if (rsvp.readOnly || rsvp.status !== 'ready') return null

  const live = !!rsvp.page?.enabled

  const toggle = async () => {
    setBusy(true); setFailed(false)
    try { await rsvp.savePage({ enabled: !live }, partners) }
    catch { setFailed(true) }
    finally { setBusy(false) }
  }

  return (
    <>
    <div className="card mb-6">
      <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--color-accent)' }}>
        {t('Online RSVP')}
      </h2>
      <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
        {t('Keep this off while you set up your invitations under Guests. While it is off, no invites can be sent and guests can not open your wedding page.')}
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={live}
          aria-label={t('Ready to send RSVP invites')}
          disabled={busy}
          onClick={toggle}
          className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-60"
          style={{ background: live ? 'var(--color-success)' : 'var(--color-border)' }}
        >
          <span
            className="inline-block h-5 w-5 rounded-full bg-white shadow transition-transform"
            style={{ transform: live ? 'translateX(1.5rem)' : 'translateX(0.25rem)' }}
          />
        </button>
        <button type="button" disabled={busy} onClick={toggle} className="text-sm font-medium text-left" style={{ color: 'var(--color-text)' }}>
          {t('Ready to send RSVP invites')}
        </button>
        <span className={`chip ml-auto ${live ? 'active' : ''}`}>
          <span className="w-2 h-2 rounded-full" style={{ background: live ? 'var(--color-success)' : 'var(--color-text-muted)' }} />
          {live ? t('On') : t('Off')}
        </span>
      </div>

      {failed && (
        <p className="text-sm mt-3" style={{ color: 'var(--color-danger)' }}>
          {t('Could not save. Please check your connection and try again.')}
        </p>
      )}
    </div>
    <InviteVoiceSettings rsvp={rsvp} partners={partners} />
    </>
  )
}
