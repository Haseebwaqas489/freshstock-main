import { useState } from 'react'
import { Minus, Plus, Undo2, Trash2, Check } from 'lucide-react'
import { useStore } from '../store'
import { daysLeft, rs, fmtDate, suggestDiscount, canReturn, returnDeadline } from '../data'
import { t, cat, shelf, supplier, pcs } from '../i18n'
import { TopBar, Stamp, Sticker, Empty, Name, back, ICON } from '../components/ui'

export default function Item({ id }) {
  const { state, dispatch, notify } = useStore()
  const it = state.items.find((x) => x.id === id)
  const [sellQty, setSellQty] = useState(1)

  if (!it) return (<><TopBar title={t('item.title')} onBack={() => back('/stock')} /><div className="screen-body"><Empty title={t('item.notFound')} /></div></>)

  const d = daysLeft(it.expiry)
  const s = suggestDiscount(it)
  const price = it.discount ? it.salePrice : it.price
  const rd = returnDeadline(it)
  const gone = it.qty === 0

  const sell = () => {
    const q = Math.min(sellQty, it.qty)
    dispatch({ type: 'sell', id: it.id, qty: q })
    notify(t('toast.sold', { q, name: it.name, rs: rs(q * price) }))
    setSellQty(1)
  }

  return (
    <>
      <TopBar sub={`${cat(it.category)} · ${shelf(it.shelf)}`} title={<Name>{it.name}</Name>} onBack={() => back('/stock')} />
      <div className="screen-body">
        <section className="card expiry-card">
          <div>
            <div className="card-label">{t('item.expires')}</div>
            <div className="expiry-date">{fmtDate(it.expiry, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
          <Stamp expiry={it.expiry} large />
        </section>

        <section className="card facts">
          <div className="fact"><span>{t('item.onShelf')}</span><b className="num">{pcs(it.qty)}</b></div>
          <div className="fact"><span>{t('item.price')}</span><b className="num">{it.discount ? <><s className="muted">{rs(it.price)}</s> {rs(it.salePrice)}</> : rs(it.price)}</b></div>
          <div className="fact"><span>{t('item.cost')}</span><b className="num">{rs(it.cost)}</b></div>
          <div className="fact"><span>{t('item.value')}</span><b className="num">{rs(it.cost * it.qty)}</b></div>
          <div className="fact"><span>{t('item.supplier')}</span><b><bdi>{supplier(it.supplier)}</bdi></b></div>
          <div className="fact"><span>{t('item.barcode')}</span><b className="num mono" dir="ltr">{it.barcode}</b></div>
        </section>

        {!gone && s && !it.discount && (
          <section className="card suggest">
            <Sticker pct={s.pct} was={it.price} now={s.newPrice} />
            <div className="suggest-body">
              <div className="suggest-title">{t('item.markdown', { p: s.pct })}</div>
              <p className="suggest-text">
                {t('item.suggestText', {
                  n: it.qty,
                  price: rs(s.newPrice),
                  recover: <b className="num">{rs(s.recover)}</b>,
                  loss: <b className="num">{rs(s.loss)}</b>,
                })}
              </p>
              <button className="btn btn-primary" onClick={() => { dispatch({ type: 'discount', id: it.id, pct: s.pct, price: s.newPrice }); notify(t('toast.priceChanged', { rs: rs(s.newPrice) })) }}>
                {t('item.apply')}
              </button>
            </div>
          </section>
        )}

        {!gone && it.discount > 0 && (
          <div className="note note-accent"><Check {...ICON} size={16} /> {t('item.marked', { p: it.discount, price: rs(it.salePrice) })}</div>
        )}

        {!gone && d >= 0 && (
          <section className="card sell">
            <div className="card-label">{t('item.sale')}</div>
            <div className="sell-row">
              <div className="stepper">
                <button className="icon-btn" onClick={() => setSellQty((q) => Math.max(1, q - 1))} aria-label={t('item.fewer')}><Minus {...ICON} size={16} /></button>
                <span className="num">{sellQty}</span>
                <button className="icon-btn" onClick={() => setSellQty((q) => Math.min(it.qty, q + 1))} aria-label={t('item.more')}><Plus {...ICON} size={16} /></button>
              </div>
              <button className="btn btn-secondary" onClick={sell}><span className="num">{t('item.soldFor', { rs: rs(sellQty * price) })}</span></button>
            </div>
          </section>
        )}

        {!gone && (
          <div className="actions">
            {canReturn(it) && (
              <button className="btn btn-secondary btn-block" onClick={() => { dispatch({ type: 'return', id: it.id }); notify(t('toast.returned', { pcs: pcs(it.qty), supplier: supplier(it.supplier) })); back('/stock') }}>
                <Undo2 {...ICON} size={16} className="icon-dir" /> {t('item.return')}
                <span className="btn-meta">{rd > 0 ? t('item.returnIn', { d: rd }) : rd === 0 ? t('item.returnLast') : ''}</span>
              </button>
            )}
            {d < 0 && (
              <button className="btn btn-danger btn-block" onClick={() => { dispatch({ type: 'writeoff', id: it.id }); notify(t('toast.writeoff', { rs: rs(it.cost * it.qty) })); back('/stock') }}>
                <Trash2 {...ICON} size={16} /> {t('item.writeoff')}
              </button>
            )}
          </div>
        )}

        {gone && <Empty title={t('item.goneT')} body={t('item.goneB')} />}
      </div>
    </>
  )
}
