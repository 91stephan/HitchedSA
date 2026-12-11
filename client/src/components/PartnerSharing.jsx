import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import Icon from './Icon'
import { useT, tx } from '../i18n/I18nContext'

// A long random token, so invite links cannot be guessed.
function newToken() {
  const a = crypto.randomUUID().replace(/-/g, '')
  const b = crypto.randomUUID().replace(/-/g, '')
  return a + b
}

const linkFor = (token) => `${window.location.origin}/join/${token}`

// Settings section: invite a partner to view your plan, see who has access,
// and switch to a wedding someone shared with you.
export default function PartnerSharing() {
  const { user } = useAuth()
  const { readOnly, viewing, sharedWithMe, viewWedding, viewOwnPlanner } = useApp()
  const [shares, setShares] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const t = useT()

  const load = async () => {
    if (!user) return
    setLoading(true)
    const { data, error: err } = await supabase
      .from('wedding_shares')
      .select('id, token, partner_id, partner_email, created_at, joined_at')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
    if (err) setError(tx('Partner sharing is not available right now. Please try again later.'))
    else { setShares(data || []); setError('') }
    setLoading(false)
  }

  useEffect(() => { if (!readOnly) load() }, [user, readOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  const createInvite = async () => {
    setBusy(true)
    setError('')
    const { error: err } = await supabase.from('wedding_shares').insert({ owner_id: user.id, token: newToken() })
    if (err) setError(tx('Could not create the invite link. Please try again.'))
    await load()
    setBusy(false)
  }

  const removeShare = async (id) => {
    setBusy(true)
    const { error: err } = await supabase.from('wedding_shares').delete().eq('id', id).eq('owner_id', user.id)
    if (err) setError(tx('Could not remove access. Please try again.'))
    await load()
    setBusy(false)
  }

  const leaveShare = async (ownerId) => {
    setBusy(true)
    await supabase.from('wedding_shares').delete().eq('owner_id', ownerId).eq('partner_id', user.id)
    setBusy(false)
    viewOwnPlanner()
  }

  const copy = async (token) => {
    try {
      await navigator.clipboard.writeText(linkFor(token))
      setCopied(token)
      setTimeout(() => setCopied(''), 2000)
    } catch { /* clipboard blocked */ }
  }

  const whatsapp = (token) =>
    `https://wa.me/?text=${encodeURIComponent(t('Come and see our wedding plans on HitchedSA: {link}', { link: linkFor(token) }))}`

  const waiting = shares.filter((s) => !s.partner_id)
  const joined = shares.filter((s) => s.partner_id)

  return (
    <div className="card mb-6">
      <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--color-accent)' }}>
        {t('Share With Your Partner')}
      </h2>

      {!readOnly && (
        <>
          <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
            {t('Send your partner a private link. They sign in with their own account and can see your guests, budget, checklist, ideas and Wedding Builder. They can look, but only you can make changes.')}
          </p>

          {error && <p className="text-sm mb-3" style={{ color: 'var(--color-danger)' }}>{t(error)}</p>}

          {loading ? (
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('Loading...')}</p>
          ) : (
            <div className="space-y-3">
              {joined.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <Icon name="checkCircle" size={18} style={{ color: 'var(--color-success)' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-heading)' }}>{s.partner_email || t('Your partner')}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{t('Can view your plan')}</p>
                  </div>
                  <button className="btn-outline !text-xs !px-3 !py-1.5" disabled={busy} onClick={() => removeShare(s.id)}>
                    {t('Remove access')}
                  </button>
                </div>
              ))}

              {waiting.map((s) => (
                <div key={s.id} className="rounded-xl px-3 py-3" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <p className="text-xs mb-2" style={{ color: 'var(--color-text-muted)' }}>
                    {t('Invite link, waiting for your partner to open it. It works once.')}
                  </p>
                  <input className="input-field !text-xs mb-2" readOnly value={linkFor(s.token)} onFocus={(e) => e.target.select()} />
                  <div className="flex flex-wrap gap-2">
                    <button className={`chip font-semibold inline-flex items-center gap-1.5 ${copied === s.token ? 'active' : ''}`} onClick={() => copy(s.token)}>
                      <Icon name={copied === s.token ? 'check' : 'link'} size={13} />
                      {copied === s.token ? t('Copied') : t('Copy link')}
                    </button>
                    <a className="chip font-semibold inline-flex items-center gap-1.5" href={whatsapp(s.token)} target="_blank" rel="noopener noreferrer">
                      <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z" /></svg>
                      {t('Send on WhatsApp')}
                    </a>
                    <button className="chip font-semibold" disabled={busy} onClick={() => removeShare(s.id)}>
                      {t('Cancel invite')}
                    </button>
                  </div>
                </div>
              ))}

              {waiting.length === 0 && (
                <button className="btn-primary text-sm inline-flex items-center gap-1.5" disabled={busy} onClick={createInvite}>
                  <Icon name="send" size={15} /> {joined.length ? t('Invite someone else') : t('Create invite link')}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {sharedWithMe.length > 0 && (
        <div className={readOnly ? '' : 'mt-6 pt-5'} style={readOnly ? undefined : { borderTop: '1px solid var(--color-border)' }}>
          <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-heading)' }}>{t('Shared with you')}</p>
          <div className="space-y-2">
            {sharedWithMe.map((s) => {
              const isCurrent = viewing?.ownerId === s.ownerId
              return (
                <div key={s.ownerId} className="flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <Icon name="heart" size={16} style={{ color: 'var(--color-primary)' }} />
                  <p className="flex-1 min-w-0 text-sm font-semibold truncate" style={{ color: 'var(--color-heading)' }}>
                    {t("{names}'s wedding", { names: t(s.names) })}
                  </p>
                  {isCurrent ? (
                    <button className="btn-outline !text-xs !px-3 !py-1.5" onClick={viewOwnPlanner}>{t('My own planner')}</button>
                  ) : (
                    <button className="btn-primary !text-xs !px-3 !py-1.5" onClick={() => viewWedding(s.ownerId)}>{t('View')}</button>
                  )}
                  <button className="text-xs underline" style={{ color: 'var(--color-text-muted)' }} disabled={busy} onClick={() => leaveShare(s.ownerId)}>
                    {t('Stop viewing')}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {readOnly && sharedWithMe.length === 0 && (
        <button className="btn-outline text-sm" onClick={viewOwnPlanner}>{t('Back to my own planner')}</button>
      )}
    </div>
  )
}
