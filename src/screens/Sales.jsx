import { useState } from 'react'
import { Mic } from 'lucide-react'
import { useStore } from '../store'
import { rs, fmtDate, isoFromOffset } from '../data'
import { t, locale } from '../i18n'
import { TopBar, Empty, back, go, ICON } from '../components/ui'
import { payLabel } from '../components/Receipt'
import { since, stats } from '../billing/analytics'

const PERIODS = [['today', 1], ['7', 7], ['30', 30]]

export default function Sales() {
  const { state } = useStore()
  const [period, setPeriod] = useState('today')
  const [limit, setLimit] = useState(40)
  const days = PERIODS.find((p) => p[0] === period)[1]
  const list = since(state.sales, days)
  const s = stats(list)

  const groups = []
  for (const sale of list.slice(0, limit)) {
    if (groups.at(-1)?.date !== sale.date) groups.push({ date: sale.date, sales: [] })
    groups.at(-1).sales.push(sale)
  }
  const dayLabel = (iso) => (iso === isoFromOffset(0) ? t('sales.today') : iso === isoFromOffset(-1) ? t('sales.yesterday') : fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'short' }))
  const time = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' })

  return (
    <>
      <TopBar
        sub="Talk2Bill"
        title={t('sales.title')}
        onBack={() => back('/home')}
        right={<button className="icon-btn" onClick={() => go('/bill')} aria-label={t('nav.bill')}><Mic {...ICON} /></button>}
      />
      <div className="screen-body">
        <div className="segmented" role="tablist" aria-label={t('sales.title')}>
          {PERIODS.map(([id]) => (
            <button key={id} role="tab" aria-selected={period === id} className={period === id ? 'active' : ''} onClick={() => { setPeriod(id); setLimit(40) }}>{t('sales.' + id)}</button>
          ))}
        </div>

        <div className="stat-grid">
          <div className="card stat-card">
            <div className="card-label">{t('sales.revenue')}</div>
            <div className="stat-big num tone-accent">{rs(s.revenue)}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('sales.profit')}</div>
            <div className="stat-big num">{rs(s.profit)}</div>
            <div className="stat-change num tone-muted">{t('sales.margin', { p: Math.round(s.margin * 100) })}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('sales.bills')}</div>
            <div className="stat-big num">{s.bills}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('sales.avg')}</div>
            <div className="stat-big num">{rs(s.avg)}</div>
          </div>
        </div>

        {groups.length ? (
          groups.map((g) => (
            <section key={g.date}>
              <h2 className="section-title">{dayLabel(g.date)}</h2>
              <div className="card list">
                {g.sales.map((sale) => (
                  <button key={sale.id} className="row" onClick={() => go(`/sale/${sale.id}`)}>
                    <div className="row-main">
                      <div className="row-title"><span className="mono" dir="ltr">{sale.no}</span> <span className="row-time num">· {time(sale.at)}</span></div>
                      <div className="row-meta">
                        {t('rc.items', { n: sale.units })} · {payLabel(sale.payment.method)}
                        {sale.source === 'voice' || sale.source === 'mixed' ? <> · <span className="tag tag-accent">{t('src.voice')}</span></> : null}
                        {sale.source === 'product' ? <> · {t('src.product')}</> : null}
                        {sale.sample ? <> · <span className="tag">{t('sales.sample')}</span></> : null}
                      </div>
                    </div>
                    <span className="num row-amount">{rs(sale.total)}</span>
                  </button>
                ))}
              </div>
            </section>
          ))
        ) : (
          <Empty title={t('sales.emptyT')} body={t('sales.emptyB')} />
        )}
        {list.length > limit && <button className="btn btn-secondary btn-block" onClick={() => setLimit((l) => l + 40)}>{t('sales.more')}</button>}
        {state.sales.some((x) => x.sample) && <p className="hint">{t('sales.hint')}</p>}
      </div>
    </>
  )
}
