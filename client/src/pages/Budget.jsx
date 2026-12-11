import { useState } from 'react'
import { useApp } from '../context/AppContext'
import Icon from '../components/Icon'
import PageHero from '../components/PageHero'
import AdBanner from '../components/AdBanner'
import PageBackdrop from '../components/PageBackdrop'
import { useT } from '../i18n/I18nContext'

const CATEGORY_ICONS = {
  'Venue': 'building', 'Catering': 'utensils', 'Photography & Video': 'camera',
  'DJ & Entertainment': 'music', 'Flowers & Floral': 'flower', 'Wedding Cake': 'cake',
  'Dress & Attire': 'dress', 'Décor & Styling': 'sparkles', 'Transport': 'car', 'Other': 'box',
}

export default function Budget() {
  const t = useT()
  const { budget, setBudget, budgetTotal, setBudgetTotal, totalSpent, totalAllocated, budgetProgress } = useApp()
  const [totalInput, setTotalInput] = useState(String(budgetTotal))
  const [editingTotal, setEditingTotal] = useState(false)

  const remaining = budgetTotal - totalSpent
  const remainingPct = budgetTotal > 0 ? Math.max(0, (remaining / budgetTotal) * 100) : 100

  const updateCategory = (id, field, value) => {
    setBudget((prev) => prev.map((cat) => cat.id === id ? { ...cat, [field]: field === 'depositPaid' ? value : Number(value) || 0 } : cat))
  }

  const saveTotal = () => {
    const parsed = Number(totalInput.replace(/[^0-9.]/g, ''))
    if (!isNaN(parsed) && parsed > 0) setBudgetTotal(parsed)
    setEditingTotal(false)
  }

  return (
    <>
    <PageBackdrop src="/images/articles/best-wedding-season-south-africa.jpg" />
    <PageHero image="/images/articles/best-wedding-season-south-africa.jpg" title={t('Budget')} script={t('tracker')} subtitle={t('Plan and track every rand of your wedding spend')} />
    <div className="max-w-5xl mx-auto px-4 pb-8 animate-fade-in">

      {/* Total Budget */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--color-accent)' }}>{t('Total Wedding Budget')}</h2>
          {editingTotal ? (
            <div className="flex items-center gap-2">
              <span className="font-medium" style={{ color: 'var(--color-text)' }}>R</span>
              <input
                className="input-field w-40 text-right"
                value={totalInput}
                onChange={(e) => setTotalInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveTotal()}
                autoFocus
              />
              <button className="btn-primary text-sm" onClick={saveTotal}>{t('Save')}</button>
              <button className="btn-ghost text-sm" onClick={() => { setEditingTotal(false); setTotalInput(String(budgetTotal)) }}>{t('Cancel')}</button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="font-display text-3xl font-bold" style={{ color: 'var(--color-primary)' }}>
                R{budgetTotal.toLocaleString('en-ZA')}
              </span>
              <button className="btn-outline text-sm" onClick={() => setEditingTotal(true)}>{t('Edit')}</button>
            </div>
          )}
        </div>

        {/* Allocated vs total quick reference */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4 text-sm">
          <span style={{ color: 'var(--color-text-muted)' }}>
            {t('Allocated across categories:')}{' '}
            <strong style={{ color: totalAllocated > budgetTotal ? 'var(--color-danger)' : 'var(--color-accent)' }}>
              R{totalAllocated.toLocaleString('en-ZA')}
            </strong>{' '}
            {t('of {amount} total', { amount: `R${budgetTotal.toLocaleString('en-ZA')}` })}
            {totalAllocated > budgetTotal && ` (${t('over allocated')})`}
          </span>
          {totalAllocated !== budgetTotal && totalAllocated > 0 && (
            <button
              className="btn-outline text-xs px-3 py-1"
              onClick={() => { setBudgetTotal(totalAllocated); setTotalInput(String(totalAllocated)) }}
            >
              {t('Set total budget to {amount}', { amount: `R${totalAllocated.toLocaleString('en-ZA')}` })}
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="progress-bar-track mb-3">
          <div className="progress-bar-fill" style={{ width: `${budgetProgress}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="font-display text-xl font-bold" style={{ color: 'var(--color-danger)' }}>
              R{totalSpent.toLocaleString('en-ZA')}
            </div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{t('Spent')}</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold" style={{ color: remaining < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
              R{Math.abs(remaining).toLocaleString('en-ZA')}
            </div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{remaining < 0 ? t('Over budget') : t('Remaining')}</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold" style={{ color: 'var(--color-accent)' }}>
              {Math.round(budgetProgress)}%
            </div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{t('Used')}</div>
          </div>
        </div>
      </div>

      <AdBanner slot="budget-mid" size="leaderboard" />

      {/* Category Breakdown */}
      <div className="space-y-3">
        {budget.map((cat) => {
          const catProgress = cat.allocated > 0 ? Math.min((cat.spent / cat.allocated) * 100, 100) : 0
          const catRemaining = cat.allocated - cat.spent
          const isOver = catRemaining < 0

          return (
            <div key={cat.id} className="card">
              <div className="flex items-center gap-3 mb-3">
                <Icon name={CATEGORY_ICONS[cat.category] || 'box'} size={20} />
                <h3 className="font-display font-semibold flex-1" style={{ color: 'var(--color-accent)' }}>{t(cat.category)}</h3>
                <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--color-text-muted)' }}>
                  <input
                    type="checkbox"
                    checked={cat.depositPaid}
                    onChange={(e) => updateCategory(cat.id, 'depositPaid', e.target.checked)}
                    style={{ accentColor: 'var(--color-success)' }}
                  />
                  {t('Deposit paid')}
                </label>
                {isOver && (
                  <span className="badge text-xs px-2 py-0.5" style={{ background: 'var(--color-danger)', color: '#fff' }}>
                    {t('Over budget')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="label text-xs">{t('Allocated (R)')}</label>
                  <input
                    type="number"
                    className="input-field text-sm"
                    value={cat.allocated || ''}
                    placeholder="0"
                    onChange={(e) => updateCategory(cat.id, 'allocated', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label text-xs">{t('Spent (R)')}</label>
                  <input
                    type="number"
                    className="input-field text-sm"
                    value={cat.spent || ''}
                    placeholder="0"
                    onChange={(e) => updateCategory(cat.id, 'spent', e.target.value)}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="label text-xs">{t('Remaining')}</label>
                  <div
                    className="input-field text-sm flex items-center font-semibold"
                    style={{ color: isOver ? 'var(--color-danger)' : 'var(--color-success)', background: 'var(--color-surface)' }}
                  >
                    {isOver ? '-' : ''}R{Math.abs(catRemaining).toLocaleString('en-ZA')}
                  </div>
                </div>
              </div>

              <div className="progress-bar-track">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${catProgress}%`,
                    background: isOver ? 'var(--color-danger)' : 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Payment Reminders Placeholder */}
      <div
        className="card mt-6 p-5 text-center"
        style={{ background: 'var(--color-surface)', border: '1px dashed var(--color-border)' }}
      >
        <div className="text-3xl mb-2" style={{ color: 'var(--color-accent)', opacity: 0.5 }}>◎</div>
        <p className="text-sm font-medium" style={{ color: 'var(--color-text-muted)' }}>
          {/* PAYMENT REMINDERS - wire up later */}
          {t('Payment reminders will appear here. Connect your calendar to get notified before deposits are due.')}
        </p>
      </div>
    </div>
    </>
  )
}
