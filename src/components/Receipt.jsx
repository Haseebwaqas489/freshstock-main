import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, ImageDown, MessageCircle } from 'lucide-react'
import { rs } from '../data'
import { t, isRTL, locale, getLang } from '../i18n'
import { useStore } from '../store'
import { ICON, Name } from './ui'

export const payLabel = (m) => t('pay.' + m)

const when = (iso) => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

// One line on the receipt. Mixed batches (some marked down) are listed part by part.
export function partsNote(line) {
  const groups = new Map()
  for (const p of line.parts || []) {
    const k = `${p.unit}|${p.discountPct}`
    const g = groups.get(k) || { unit: p.unit, pct: p.discountPct, qty: 0 }
    g.qty += p.qty
    groups.set(k, g)
  }
  const list = [...groups.values()]
  if (!list.length) return t('rc.qtyAt', { q: line.qty, rs: rs(line.total / line.qty) })
  return list.map((g) => t('rc.qtyAt', { q: g.qty, rs: rs(g.unit) }) + (g.pct ? ` (${t('rc.off', { p: g.pct })})` : '')).join(' · ')
}

export function Receipt({ sale, shop }) {
  const saved = sale.markdown + sale.discount
  return (
    <article className="receipt" aria-label={t('rc.no', { no: sale.no })}>
      <header className="rc-head">
        <div className="rc-shop"><bdi>{shop.name}</bdi></div>
        {shop.city && <div className="rc-muted"><bdi>{shop.city}</bdi></div>}
        <div className="rc-meta">
          <span className="mono" dir="ltr">{sale.no}</span>
          <span>{when(sale.at)}</span>
        </div>
      </header>
      <ul className="rc-lines">
        {sale.lines.map((l) => (
          <li key={l.key}>
            <div className="rc-line-top">
              <span className="rc-name"><Name>{l.name}</Name></span>
              <span className="num">{rs(l.total)}</span>
            </div>
            <div className="rc-muted num">{partsNote(l)}</div>
          </li>
        ))}
      </ul>
      <dl className="rc-totals">
        <div><dt>{t('rc.items', { n: sale.units })}</dt><dd className="num">{rs(sale.listTotal)}</dd></div>
        {sale.markdown > 0 && <div><dt>{t('bill.markdown')}</dt><dd className="num">−{rs(sale.markdown)}</dd></div>}
        {sale.discount > 0 && (
          <div><dt>{t('bill.discount')}{sale.discountRule?.type === 'pct' ? <bdi dir="ltr"> ({sale.discountRule.value}%)</bdi> : ''}</dt><dd className="num">−{rs(sale.discount)}</dd></div>
        )}
        <div className="rc-grand"><dt>{t('bill.total')}</dt><dd className="num">{rs(sale.total)}</dd></div>
      </dl>
      <div className="rc-pay">
        <span>{t('rc.paidBy', { m: payLabel(sale.payment.method) })}</span>
        {sale.payment.received != null && (
          <span className="num">{t('rc.received', { rs: rs(sale.payment.received) })} · {t('rc.change', { rs: rs(sale.payment.change) })}</span>
        )}
      </div>
      {saved > 0 && <div className="rc-saved">{t('rc.saved', { rs: rs(saved) })}</div>}
      <footer className="rc-foot">
        <div>{t('rc.thanks')}</div>
        <div className="rc-muted">{t('rc.powered')}</div>
      </footer>
    </article>
  )
}

// Plain-text version for WhatsApp, in the shopkeeper's language
export function receiptText(sale, shop) {
  const lines = [
    `*${shop.name}*${shop.city ? ` · ${shop.city}` : ''}`,
    `${t('rc.receipt')} ${sale.no} · ${when(sale.at)}`,
    '',
    ...sale.lines.map((l) => `${l.qty} × ${l.name} = ${rs(l.total)}`),
    '',
  ]
  if (sale.markdown > 0) lines.push(`${t('bill.markdown')}: −${rs(sale.markdown)}`)
  if (sale.discount > 0) lines.push(`${t('bill.discount')}: −${rs(sale.discount)}`)
  lines.push(`*${t('bill.total')}: ${rs(sale.total)}*`, t('rc.paidBy', { m: payLabel(sale.payment.method) }), '', t('rc.thanks'))
  return lines.join('\n')
}

// Pakistani mobile numbers: 03xx-xxxxxxx or +92 3xx… -> 923xxxxxxxxx
export function waNumber(input) {
  const d = String(input || '').replace(/\D/g, '')
  if (/^03\d{9}$/.test(d)) return '92' + d.slice(1)
  if (/^923\d{9}$/.test(d)) return d
  if (/^3\d{9}$/.test(d)) return '92' + d
  return d.length >= 10 ? d : ''
}

// Draws the receipt on a canvas and downloads a PNG the shopkeeper can forward or keep
async function saveImage(sale, shop) {
  try { await document.fonts?.ready } catch {}
  const rtl = isRTL()
  const ur = getLang() === 'ur'
  const W = 576, pad = 32, scale = 2
  const body = ur ? "'Noto Nastaliq Urdu', 'Figtree', serif" : "'Figtree', system-ui, sans-serif"
  const lh = ur ? 1.9 : 1.35

  const rows = []
  const add = (text, opts = {}) => rows.push({ text, size: 20, weight: 400, ...opts })
  add(shop.name, { size: 30, weight: 600, align: 'center' })
  if (shop.city) add(shop.city, { align: 'center', color: '#736e65' })
  add(`${sale.no} · ${when(sale.at)}`, { align: 'center', color: '#736e65', size: 18 })
  rows.push({ rule: true })
  for (const l of sale.lines) {
    add(l.name, { right: rs(l.total), weight: 500, latin: true })
    add(partsNote(l), { color: '#736e65', size: 17 })
    rows.push({ gap: 8 })
  }
  rows.push({ rule: true })
  add(t('rc.items', { n: sale.units }), { right: rs(sale.listTotal) })
  if (sale.markdown > 0) add(t('bill.markdown'), { right: '−' + rs(sale.markdown) })
  if (sale.discount > 0) add(t('bill.discount'), { right: '−' + rs(sale.discount) })
  add(t('bill.total'), { right: rs(sale.total), size: 28, weight: 600 })
  add(t('rc.paidBy', { m: payLabel(sale.payment.method) }), { color: '#57534c' })
  if (sale.payment.received != null) add(`${t('rc.received', { rs: rs(sale.payment.received) })} · ${t('rc.change', { rs: rs(sale.payment.change) })}`, { color: '#57534c', size: 18 })
  rows.push({ rule: true })
  if (sale.markdown + sale.discount > 0) add(t('rc.saved', { rs: rs(sale.markdown + sale.discount) }), { align: 'center', weight: 600, color: '#1a5c3c' })
  add(t('rc.thanks'), { align: 'center' })
  add(t('rc.powered'), { align: 'center', color: '#736e65', size: 16 })

  const height = rows.reduce((h, r) => h + (r.gap || (r.rule ? 24 : r.size * lh + 6)), pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = Math.ceil(height) * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, height)
  ctx.textBaseline = 'middle'
  ctx.direction = rtl ? 'rtl' : 'ltr'
  const startX = rtl ? W - pad : pad
  const endX = rtl ? pad : W - pad

  let y = pad
  for (const r of rows) {
    if (r.gap) { y += r.gap; continue }
    if (r.rule) {
      ctx.strokeStyle = '#d8d5cd'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(pad, y + 12)
      ctx.lineTo(W - pad, y + 12)
      ctx.stroke()
      ctx.setLineDash([])
      y += 24
      continue
    }
    const h = r.size * lh + 6
    const cy = y + h / 2
    // Product names are Latin script even in Urdu mode
    ctx.font = `${r.weight} ${r.size}px ${r.latin ? "'Figtree', sans-serif" : body}`
    ctx.fillStyle = r.color || '#1c1b19'
    if (r.align === 'center') {
      ctx.textAlign = 'center'
      ctx.fillText(r.text, W / 2, cy, W - pad * 2)
    } else {
      ctx.textAlign = 'start'
      ctx.fillText(r.text, startX, cy, r.right ? W - pad * 2 - 150 : W - pad * 2)
      if (r.right) {
        ctx.font = `${r.weight} ${r.size}px ${body}`
        ctx.textAlign = 'end'
        ctx.fillText(r.right, endX, cy)
      }
    }
    y += h
  }

  const filename = `receipt-${sale.no}.png`
  // Inside Claude the page is sandboxed: the platform's downloads capability saves the file
  if (typeof window.claude?.use === 'function') {
    const dl = await window.claude.use('downloads').catch(() => null)
    if (dl) {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
      await dl.save({ filename, data: blob })
      return true
    }
  }
  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  return true
}

// Printing is blocked in the claude.ai preview frame; on your own site it works
const canPrint = () => typeof window.claude?.use !== 'function'

export function ReceiptActions({ sale }) {
  const { state, notify } = useStore()
  const [phone, setPhone] = useState('')

  const waHref = `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(receiptText(sale, state.shop))}`
  const save = () =>
    saveImage(sale, state.shop)
      .then(() => notify(t('rc.downloaded')))
      .catch((e) => { if (e?.code !== 'declined') notify(t('rc.saveFailed')) })

  return (
    <div className="rc-actions">
      <div className={`rc-buttons${canPrint() ? '' : ' rc-buttons-one'}`}>
        {canPrint() && <button className="btn btn-secondary" onClick={() => window.print()}><Printer {...ICON} size={16} />{t('rc.print')}</button>}
        <button className="btn btn-secondary" onClick={save}><ImageDown {...ICON} size={16} />{t('rc.download')}</button>
      </div>
      <div className="rc-wa">
        <input className="input num" type="tel" inputMode="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('rc.phonePh')} aria-label={t('rc.phonePh')} />
        <a className="btn btn-secondary" href={waHref} target="_blank" rel="noopener noreferrer"><MessageCircle {...ICON} size={16} />{t('rc.send')}</a>
      </div>
      {/* The printed copy lives outside the phone frame so nothing clips it */}
      {createPortal(<div className="print-root" dir={isRTL() ? 'rtl' : 'ltr'}><Receipt sale={sale} shop={state.shop} /></div>, document.body)}
    </div>
  )
}
