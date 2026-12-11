import { useEffect, useState } from 'react'
import Icon from './Icon'
import { useT } from '../i18n/I18nContext'

// Shown while a partner is viewing someone else's wedding. Makes it clear the
// planner is view only, and briefly explains when they try to change something.
export default function ViewingBanner({ names, notice, onLeave }) {
  const [flash, setFlash] = useState(false)
  const t = useT()

  useEffect(() => {
    if (!notice) return
    setFlash(true)
    const timer = setTimeout(() => setFlash(false), 2600)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 bottom-4 z-[60] w-[calc(100%-2rem)] max-w-xl rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3 animate-fade-in"
      style={{
        background: 'var(--color-card-bg)',
        border: `1px solid ${flash ? 'var(--color-primary)' : 'var(--color-border)'}`,
        boxShadow: flash ? '0 0 0 3px color-mix(in srgb, var(--color-primary) 25%, transparent), 0 10px 30px rgba(0,0,0,0.12)' : undefined,
        transition: 'border-color .25s, box-shadow .25s',
      }}
      role="status"
    >
      <span className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'var(--color-surface)', color: 'var(--color-primary)' }}>
        <Icon name="users" size={17} />
      </span>
      <div className="flex-1 min-w-0 text-sm leading-snug">
        <p className="font-semibold truncate" style={{ color: 'var(--color-heading)' }}>
          {t("Viewing {names}'s wedding", { names: t(names) })}
        </p>
        <p className="text-xs" style={{ color: flash ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
          {flash ? t('This planner is view only, so changes are not saved.') : t('View only. Only they can make changes.')}
        </p>
      </div>
      <button className="btn-outline !text-xs !px-3 !py-1.5 shrink-0" onClick={onLeave}>
        {t('My own planner')}
      </button>
    </div>
  )
}
