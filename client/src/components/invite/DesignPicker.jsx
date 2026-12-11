import { useEffect } from 'react'
import { INVITE_DESIGNS, designVars, loadDesignFonts } from '../../lib/inviteDesigns'
import { useT } from '../../i18n/I18nContext'
import Icon from '../Icon'

// Setup: the couple picks how their guest invitation looks. Each tile is a
// small sample of the card in that design's paper, colours and fonts.
export default function DesignPicker({ value, onChange, names, disabled }) {
  const t = useT()
  useEffect(() => { loadDesignFonts(INVITE_DESIGNS) }, [])

  return (
    <div>
      <div className="label">{t('Invitation design')}</div>
      <p className="text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>
        {t('Pick the look guests see when they open your invitation. Use Preview to see the whole page.')}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {INVITE_DESIGNS.map((d) => {
          const active = (value || 'classic') === d.id
          return (
            <button
              key={d.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(d.id)}
              className="text-left rounded-lg p-1.5 border-2 transition-transform hover:-translate-y-0.5"
              style={{ borderColor: active ? 'var(--color-primary)' : 'transparent' }}
            >
              <div
                className="paper relative rounded-md h-24 flex flex-col items-center justify-center overflow-hidden px-2 text-center"
                style={{ ...designVars(d), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}
              >
                <div className="absolute inset-1.5 rounded pointer-events-none"
                  style={{ border: '1px solid color-mix(in srgb, var(--color-accent) 55%, transparent)' }} />
                <div className="font-corm uppercase text-[0.5rem] tracking-[0.25em] opacity-80">{t('Together with their families')}</div>
                <div className="font-pinyon text-2xl leading-tight truncate max-w-full" style={{ color: 'var(--color-heading)' }}>{names}</div>
                <div className="w-8 h-px mt-1" style={{ background: 'var(--color-accent)' }} />
                {active && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full inline-flex items-center justify-center"
                    style={{ background: 'var(--color-primary)', color: '#fff' }}>
                    <Icon name="check" size={12} />
                  </span>
                )}
              </div>
              <div className="mt-1.5 px-0.5">
                <div className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{t(d.name)}</div>
                <div className="text-[0.7rem] leading-snug" style={{ color: 'var(--color-text-muted)' }}>{t(d.note)}</div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
