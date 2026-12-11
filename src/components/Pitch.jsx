import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Logo } from './Logo'
import { LangSwitch } from './ui'
import { t } from '../i18n'
import { rs } from '../data'

// Shown beside the phone on laptops and projectors, so evaluators get the pitch and the live app together
export default function Pitch() {
  const [qr, setQr] = useState('')
  const url = window.location.href.split('#')[0]
  const local = /localhost|127\.0\.0\.1/.test(url)

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: '#1c1b19', light: '#ffffff' } }).then(setQr).catch(() => {})
  }, [url])

  return (
    <aside className="pitch" aria-label={t('pitch.about')}>
      <div className="pitch-top">
        <Logo size="lg" />
        <LangSwitch compact />
      </div>
      <h1 className="pitch-title">{t('app.tagline')}</h1>
      <p className="pitch-lead">{t('pitch.lead')}</p>

      <dl className="pitch-grid">
        <div>
          <dt>{t('pitch.problem')}</dt>
          <dd>{t('pitch.problemB')}</dd>
        </div>
        <div>
          <dt>{t('pitch.solution')}</dt>
          <dd>{t('pitch.solutionB')}</dd>
        </div>
        <div>
          <dt>{t('pitch.customers')}</dt>
          <dd>{t('pitch.customersB')}</dd>
        </div>
        <div>
          <dt>{t('pitch.revenue')}</dt>
          <dd>{t('pitch.revenueB', { a: rs(1499), b: rs(4999) })}</dd>
        </div>
      </dl>

      <div className="pitch-qr">
        {qr && <img src={qr} alt={t('pitch.qrAlt')} width="112" height="112" />}
        <div>
          <div className="pitch-qr-title">{t('pitch.qrTitle')}</div>
          <div className="pitch-qr-sub">{local ? t('pitch.qrLocal') : t('pitch.qrLive')}</div>
        </div>
      </div>
    </aside>
  )
}
