import { WORDINGS } from '../../lib/inviteCard'
import { useT } from '../../i18n/I18nContext'
import Icon from '../Icon'

// Setup: the couple picks the words around their names on the invitation.
// The invitation is in English, so the samples are too.
export default function WordingPicker({ value, onChange, names, disabled }) {
  const t = useT()
  return (
    <div>
      <div className="label">{t('Invitation wording')}</div>
      <p className="text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>
        {t('Pick the words around your names. Your date and details follow below them.')}
      </p>
      <div className="grid sm:grid-cols-2 gap-2">
        {WORDINGS.map((w) => {
          const active = (value || 'classic') === w.id
          return (
            <button
              key={w.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(w.id)}
              className="relative rounded-lg border px-4 py-3 text-center"
              style={{
                borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                background: active ? 'var(--color-primary-light)' : 'var(--color-card-bg)',
                color: 'var(--color-text)',
              }}
            >
              {active && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full inline-flex items-center justify-center"
                  style={{ background: 'var(--color-primary)', color: '#fff' }}>
                  <Icon name="check" size={12} />
                </span>
              )}
              {w.top && <div className="text-[0.65rem] uppercase tracking-[0.2em] opacity-75 px-5">{w.top}</div>}
              <div className="font-display text-lg font-semibold my-0.5" style={{ color: 'var(--color-heading)' }}>{names}</div>
              {w.bottom && <div className="text-sm italic opacity-85">{w.bottom}</div>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
