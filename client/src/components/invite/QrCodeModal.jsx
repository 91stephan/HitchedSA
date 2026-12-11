import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import Modal from '../Modal'
import Icon from '../Icon'
import { useT } from '../../i18n/I18nContext'

// QR code for the couple's open RSVP link, for printed invitations, save the
// dates or a sign at the venue. Two downloads: a ready-to-print card with the
// names and date, and the bare code for a designer or printer.

const INK = '#2f2a27'

async function makeCard({ url, names, dateText }) {
  const W = 1200, H = 1600
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, W, H)
  // thin double frame
  g.strokeStyle = '#c9b48a'
  g.lineWidth = 4; g.strokeRect(40, 40, W - 80, H - 80)
  g.lineWidth = 1.5; g.strokeRect(58, 58, W - 116, H - 116)

  try { await document.fonts.load('120px "Great Vibes"') } catch { /* system font is fine */ }
  g.textAlign = 'center'
  g.fillStyle = INK
  g.font = '600 34px Inter, Arial, sans-serif'
  g.fillText('KINDLY RSVP', W / 2, 170)

  // names, shrunk to fit
  let size = 130
  g.font = `${size}px "Great Vibes", cursive`
  while (g.measureText(names).width > W - 200 && size > 60) { size -= 6; g.font = `${size}px "Great Vibes", cursive` }
  g.fillText(names, W / 2, 330)

  if (dateText) {
    g.font = '500 36px Inter, Arial, sans-serif'
    g.fillText(dateText.toUpperCase(), W / 2, 410)
  }

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, url, { width: 760, margin: 2, errorCorrectionLevel: 'M', color: { dark: INK, light: '#ffffff' } })
  g.drawImage(qr, (W - 760) / 2, 470)

  g.font = '500 38px Inter, Arial, sans-serif'
  g.fillText('Scan with your phone camera', W / 2, 1310)
  g.font = '400 30px Inter, Arial, sans-serif'
  g.fillStyle = '#6b625c'
  g.fillText('to open our invitation and reply', W / 2, 1360)
  g.font = '400 24px Inter, Arial, sans-serif'
  let shown = url.replace(/^https?:\/\//, '')
  while (g.measureText(shown).width > W - 200 && shown.length > 20) shown = `${shown.slice(0, -4)}…`
  g.fillText(shown, W / 2, 1460)
  return c.toDataURL('image/png')
}

function save(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export default function QrCodeModal({ open, onClose, url, names, dateText, live }) {
  const t = useT()
  const [card, setCard] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open || !url) return undefined
    let alive = true
    setFailed(false)
    makeCard({ url, names, dateText })
      .then((png) => { if (alive) setCard(png) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [open, url, names, dateText])

  const slugPart = (names || 'wedding').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  const saveCodeOnly = async () => {
    try {
      const png = await QRCode.toDataURL(url, { width: 1200, margin: 2, errorCorrectionLevel: 'M', color: { dark: INK, light: '#ffffff' } })
      save(png, `${slugPart}-rsvp-qr-code.png`)
    } catch { setFailed(true) }
  }

  return (
    <Modal open={open} onClose={onClose} title={t('QR code for your invitations')} maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {t('Print this on paper invitations, save the dates or a sign at the venue. Guests scan it with their phone camera and land on your RSVP page.')}
        </p>
        {!live && (
          <p className="text-sm flex items-start gap-2 p-3 rounded-lg" style={{ color: 'var(--color-warning)', background: 'color-mix(in srgb, var(--color-warning) 10%, transparent)' }}>
            <Icon name="warning" size={16} />
            <span>{t('Your page is still switched off. The code works, but guests will only see your invitation once you switch it on in Settings.')}</span>
          </p>
        )}
        {failed ? (
          <p className="text-sm" style={{ color: 'var(--color-danger)' }}>{t('Could not make the QR code. Please try again.')}</p>
        ) : card ? (
          <img src={card} alt={t('QR code card')} className="w-full max-w-[18rem] mx-auto rounded-lg shadow border" style={{ borderColor: 'var(--color-border)' }} />
        ) : (
          <p className="text-sm text-center py-10" style={{ color: 'var(--color-text-muted)' }}>{t('Making your QR code…')}</p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn-primary !py-2 text-sm" disabled={!card} onClick={() => save(card, `${slugPart}-rsvp-card.png`)}>
            <Icon name="download" size={15} /> {t('Download card')}
          </button>
          <button type="button" className="btn-outline !py-2 text-sm" onClick={saveCodeOnly}>
            <Icon name="qr" size={15} /> {t('Download code only')}
          </button>
        </div>
        <p className="text-xs text-center break-all" style={{ color: 'var(--color-text-muted)' }}>{url}</p>
      </div>
    </Modal>
  )
}
