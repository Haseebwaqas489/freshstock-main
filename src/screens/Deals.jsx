import { MessageCircle } from 'lucide-react'
import { useStore } from '../store'
import { daysLeft, rs, suggestDiscount } from '../data'
import { t, pcs } from '../i18n'
import { TopBar, Sticker, Stamp, Empty, Name, go, ICON } from '../components/ui'

export default function Deals() {
  const { state, dispatch, notify } = useStore()
  const live = state.items.filter((it) => it.qty > 0 && daysLeft(it.expiry) >= 0)
  const suggested = live.filter((it) => !it.discount && suggestDiscount(it)).sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
  const active = live.filter((it) => it.discount > 0)

  const totalRecover = suggested.reduce((s, it) => s + suggestDiscount(it).recover, 0)

  const applyAll = () => {
    suggested.forEach((it) => {
      const s = suggestDiscount(it)
      dispatch({ type: 'discount', id: it.id, pct: s.pct, price: s.newPrice })
    })
    notify(t('toast.appliedAll', { n: suggested.length }))
  }

  // The WhatsApp message goes out in the language the shopkeeper is using
  const share = () => {
    const list = active.length ? active : suggested.map((it) => ({ ...it, discount: suggestDiscount(it).pct, salePrice: suggestDiscount(it).newPrice }))
    const lines = list.map((it) => t('wa.line', { name: it.name, now: rs(it.salePrice), was: rs(it.price), p: it.discount }))
    const text = `${t('wa.head', { shop: state.shop.name })}\n\n${lines.join('\n')}\n\n${t('wa.foot')}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <>
      <TopBar sub={t('deals.sub')} title={t('deals.title')} />
      <div className="screen-body">
        {suggested.length > 0 && (
          <section className="card deals-summary">
            <div>
              <div className="card-label">{t('deals.ifAll', { n: suggested.length })}</div>
              <div className="hero-figure num tone-accent">{rs(totalRecover)}</div>
              <div className="hero-note">{t('deals.comesBack')}</div>
            </div>
            <button className="btn btn-primary btn-block" onClick={applyAll}>{t('deals.applyAll')}</button>
          </section>
        )}

        {suggested.length > 0 && (
          <section>
            <h2 className="section-title">{t('deals.suggested')}</h2>
            <div className="deal-list">
              {suggested.map((it) => {
                const s = suggestDiscount(it)
                return (
                  <div key={it.id} className="card deal">
                    <Sticker pct={s.pct} was={it.price} now={s.newPrice} size="sm" />
                    <button className="deal-body" onClick={() => go(`/item/${it.id}`)}>
                      <div className="row-title"><Name>{it.name}</Name></div>
                      <div className="row-meta num">{t('deals.recover', { pcs: pcs(it.qty), rs: rs(s.recover) })}</div>
                      <Stamp expiry={it.expiry} />
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => { dispatch({ type: 'discount', id: it.id, pct: s.pct, price: s.newPrice }); notify(t('toast.nowPrice', { name: it.name, rs: rs(s.newPrice) })) }}>
                      {t('deals.apply')}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <section>
          <div className="section-head">
            <h2>{t('deals.onOffer')}</h2>
            {(active.length > 0 || suggested.length > 0) && (
              <button className="link-btn" onClick={share}><MessageCircle {...ICON} size={16} /> {t('deals.share')}</button>
            )}
          </div>
          {active.length ? (
            <div className="list card">
              {active.map((it) => (
                <button key={it.id} className="row" onClick={() => go(`/item/${it.id}`)}>
                  <div className="row-main">
                    <div className="row-title"><Name>{it.name}</Name></div>
                    <div className="row-meta num"><s>{rs(it.price)}</s> {rs(it.salePrice)} · {t('deals.left', { pcs: pcs(it.qty) })}</div>
                  </div>
                  <Stamp expiry={it.expiry} />
                </button>
              ))}
            </div>
          ) : (
            <Empty title={t('deals.emptyT')} body={t('deals.emptyB')} />
          )}
        </section>
      </div>
    </>
  )
}
