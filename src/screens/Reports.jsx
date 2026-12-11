import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { rs, monthTotals, startOfToday, daysLeft, parseISO, monthLabel, CATEGORIES, fmtDate } from '../data'
import { t, cat, isRTL, pcs } from '../i18n'
import { TopBar, Name, back, go } from '../components/ui'
import { payLabel } from '../components/Receipt'
import { buildProducts } from '../billing/catalog'
import { since, stats, dailySeries, topSellers, slowMovers, reorderSuggestions, paymentSplit } from '../billing/analytics'

function TrendChart({ rows }) {
  // Grouped bars: saved (accent) vs written off (neutral). Time runs from the reading start.
  const W = 320, H = 150
  const max = Math.max(...rows.flatMap((r) => [r.saved, r.wasted]), 1)
  const group = W / rows.length
  const bw = Math.min(14, group / 3.2)
  const rtl = isRTL()
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="trend-svg" role="img" aria-label={t('reports.chartAria')}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1="0" x2={W} y1={H - H * f + 0.5} y2={H - H * f + 0.5} className="grid" />
      ))}
      <line x1="0" x2={W} y1={H + 0.5} y2={H + 0.5} className="axis" />
      {rows.map((r, i) => {
        const slot = rtl ? rows.length - 1 - i : i
        const cx = group * slot + group / 2
        const hs = (r.saved / max) * (H - 6)
        const hw = (r.wasted / max) * (H - 6)
        const last = i === rows.length - 1
        // Saved sits on the reading-start side of each pair
        const xs = rtl ? cx + 1.5 : cx - bw - 1.5
        const xw = rtl ? cx - bw - 1.5 : cx + 1.5
        return (
          <g key={i}>
            <title>{t('reports.chartTip', { m: r.month, s: rs(r.saved), w: rs(r.wasted) })}</title>
            <rect x={xs} y={H - hs} width={bw} height={hs} rx="3" className={last ? 'bar-accent' : 'bar-accent-soft'} />
            <rect x={xw} y={H - hw} width={bw} height={hw} rx="3" className="bar" />
            <text x={cx} y={H + 16} textAnchor="middle" className={`tick${last ? ' tick-strong' : ''}`}>{r.month}</text>
          </g>
        )
      })}
    </svg>
  )
}

function DailyChart({ rows }) {
  const W = 320, H = 132, gap = 10
  const max = Math.max(...rows.map((r) => r.revenue), 1)
  const bw = (W - gap * (rows.length - 1)) / rows.length
  const rtl = isRTL()
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="trend-svg" role="img" aria-label={t('rep.dailyAria')}>
      {[0.5, 1].map((f) => <line key={f} x1="0" x2={W} y1={H - H * f + 0.5} y2={H - H * f + 0.5} className="grid" />)}
      <line x1="0" x2={W} y1={H + 0.5} y2={H + 0.5} className="axis" />
      {rows.map((r, i) => {
        const x = rtl ? W - bw - i * (bw + gap) : i * (bw + gap)
        const h = r.revenue ? Math.max(4, (r.revenue / max) * (H - 8)) : 0
        const last = i === rows.length - 1
        return (
          <g key={r.iso}>
            <title>{t('rep.dailyTip', { d: fmtDate(r.iso, { weekday: 'short', day: 'numeric' }), rs: rs(r.revenue), n: r.bills })}</title>
            {h > 0 ? <rect x={x} y={H - h} width={bw} height={h} rx="3" className={last ? 'bar-accent' : 'bar-accent-soft'} /> : <rect x={x} y={H - 2} width={bw} height={2} rx="1" className="bar-zero" />}
            <text x={x + bw / 2} y={H + 16} textAnchor="middle" className={`tick${last ? ' tick-strong' : ''}`}>{last ? t('stamp.today') : fmtDate(r.iso, { weekday: 'short' })}</text>
          </g>
        )
      })}
    </svg>
  )
}

const PAY_TONE = { cash: 'var(--accent)', jazzcash: '#c78a2c', easypaisa: '#6f9a83', card: '#9a958b' }

function SalesReport() {
  const { state } = useStore()
  const products = useMemo(() => buildProducts(state.items), [state.items])
  const week = since(state.sales, 7)
  const s = stats(week)
  const series = dailySeries(state.sales, 7)
  const best = topSellers(week, 5)
  const bestMax = Math.max(...best.map((b) => b.revenue), 1)
  const reorder = reorderSuggestions(products, state.sales).slice(0, 5)
  const slow = slowMovers(products, since(state.sales, 14), 4)
  const split = paymentSplit(week)
  const splitTotal = Object.values(split).reduce((a, b) => a + b, 0) || 1

  return (
    <>
      <div className="stat-grid">
        <div className="card stat-card">
          <div className="card-label">{t('sales.revenue')}</div>
          <div className="stat-big num tone-accent">{rs(s.revenue)}</div>
          <div className="stat-change tone-muted">{t('rep.last7')}</div>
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

      <section className="card">
        <div className="runway-head">
          <div>
            <div className="card-label">{t('rep.daily')}</div>
            <div className="runway-sub">{t('rep.dailySub')}</div>
          </div>
        </div>
        <DailyChart rows={series} />
      </section>

      <section className="card">
        <div className="card-label">{t('rep.best')}</div>
        <div className="runway-sub">{t('rep.bestSub')}</div>
        <div className="cat-bars">
          {best.map((b) => (
            <div key={b.key} className="cat-bar best-bar">
              <div className="cat-bar-top"><span className="min0 ellipsis"><Name>{b.name}</Name></span><span className="num">{rs(b.revenue)}</span></div>
              <div className="cat-track"><div className="cat-fill fill-accent" style={{ transform: `scaleX(${b.revenue / bestMax})` }} /></div>
              <div className="row-meta num">{t('rep.soldN', { n: b.qty })}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">{t('rep.reorder')}</h2>
        <div className="card list">
          {reorder.length ? reorder.map((r) => (
            <button key={r.p.key} className="row" onClick={() => go(`/item/${r.p.batches.at(-1).id}`)}>
              <div className="row-main">
                <div className="row-title"><Name>{r.p.name}</Name></div>
                <div className="row-meta num">{r.p.available ? t('rep.reorderRow', { n: r.p.available, d: Math.max(0, Math.round(r.cover * 10) / 10), q: r.suggest }) : t('rep.reorderOut', { q: r.suggest })}</div>
              </div>
            </button>
          )) : <div className="empty-inline">{t('rep.reorderNone')}</div>}
        </div>
        <p className="hint hint-start">{t('rep.reorderSub')}</p>
      </section>

      {slow.length > 0 && (
        <section>
          <h2 className="section-title">{t('rep.slow')}</h2>
          <div className="card list">
            {slow.map((x) => (
              <button key={x.p.key} className="row" onClick={() => go(`/item/${x.p.batches.find((b) => b.qty > 0)?.id}`)}>
                <div className="row-main">
                  <div className="row-title"><Name>{x.p.name}</Name></div>
                  <div className="row-meta num">{t('rep.slowRow', { pcs: pcs(x.p.available), sold: x.qty })}</div>
                </div>
                <span className="num row-amount">{rs(x.value)}</span>
              </button>
            ))}
          </div>
          <p className="hint hint-start">{t('rep.slowSub')}</p>
        </section>
      )}

      {s.revenue > 0 && (
        <section className="card">
          <div className="card-label">{t('rep.pay')}</div>
          <div className="runway-sub">{t('rep.paySub')}</div>
          <div className="pay-bar" aria-hidden="true">
            {Object.entries(split).sort((a, b) => b[1] - a[1]).map(([m, v]) => <span key={m} style={{ flexGrow: v, background: PAY_TONE[m] }} />)}
          </div>
          <div className="legend legend-wrap">
            {Object.entries(split).sort((a, b) => b[1] - a[1]).map(([m, v]) => (
              <span key={m}><i className="dot" style={{ background: PAY_TONE[m] }} />{payLabel(m)} <b className="num"><bdi dir="ltr">{Math.round((v / splitTotal) * 100)}%</bdi></b></span>
            ))}
          </div>
        </section>
      )}
      {state.sales.some((x) => x.sample) && <p className="hint">{t('sales.hint')}</p>}
    </>
  )
}

export default function Reports({ query }) {
  const [tab, setTab] = useState(query?.get('tab') === 'waste' ? 'waste' : 'sales')
  const now = startOfToday()
  const monthName = monthLabel(now, 'long') + ' ' + now.getFullYear()
  return (
    <>
      <TopBar sub={t('reports.sub')} title={monthName} onBack={() => back('/home')} />
      <div className="screen-body">
        <div className="segmented" role="tablist" aria-label={t('rep.tabs')}>
          <button role="tab" aria-selected={tab === 'sales'} className={tab === 'sales' ? 'active' : ''} onClick={() => setTab('sales')}>{t('rep.sales')}</button>
          <button role="tab" aria-selected={tab === 'waste'} className={tab === 'waste' ? 'active' : ''} onClick={() => setTab('waste')}>{t('rep.waste')}</button>
        </div>
        {tab === 'sales' ? <SalesReport /> : <WasteReport />}
      </div>
    </>
  )
}

function WasteReport() {
  const { state } = useStore()
  const m = monthTotals(state.events)
  const now = startOfToday()
  const label = (h) => (h.date ? monthLabel(parseISO(h.date)) : h.month)
  const rows = [
    ...state.history.map((h) => ({ month: label(h), saved: h.recovered + h.returned, wasted: h.wasted })),
    { month: monthLabel(now), saved: m.recovered + m.returned, wasted: m.wasted },
  ]
  const prev = state.history.at(-1)
  const wasteRate = (w, s) => Math.round((w / (w + s)) * 100)
  const rateNow = wasteRate(m.wasted, m.recovered + m.returned)
  const ratePrev = wasteRate(prev.wasted, prev.recovered + prev.returned)
  const prevName = label(prev)

  // Where stock is at risk right now, by category (value at cost, expiring within the near window)
  const byCat = CATEGORIES.map((c) => ({
    c,
    v: state.items
      .filter((it) => it.category === c && it.qty > 0)
      .filter((it) => daysLeft(it.expiry) <= state.settings.nearDays)
      .reduce((s, it) => s + it.cost * it.qty, 0),
  })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v)
  const catMax = Math.max(...byCat.map((x) => x.v), 1)

  return (
    <>
        <div className="stat-grid">
          <div className="card stat-card">
            <div className="card-label">{t('reports.recovered')}</div>
            <div className="stat-big num tone-accent">{rs(m.recovered)}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('reports.returned')}</div>
            <div className="stat-big num">{rs(m.returned)}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('reports.writtenOff')}</div>
            <div className="stat-big num">{rs(m.wasted)}</div>
          </div>
          <div className="card stat-card">
            <div className="card-label">{t('reports.wasteRate')}</div>
            <div className="stat-big num"><bdi dir="ltr">{rateNow}%</bdi></div>
            <div className={`stat-change num ${rateNow <= ratePrev ? 'tone-accent' : 'tone-danger'}`}>
              {rateNow === ratePrev
                ? t('reports.same', { m: prevName })
                : rateNow < ratePrev
                  ? t('reports.lower', { n: ratePrev - rateNow, m: prevName })
                  : t('reports.higher', { n: rateNow - ratePrev, m: prevName })}
            </div>
          </div>
        </div>

        <section className="card">
          <div className="runway-head">
            <div>
              <div className="card-label">{t('reports.chart')}</div>
              <div className="runway-sub">{t('reports.chartSub')}</div>
            </div>
            <div className="legend">
              <span><i className="dot dot-accent" />{t('reports.saved')}</span>
              <span><i className="dot dot-neutral" />{t('reports.wasted')}</span>
            </div>
          </div>
          <TrendChart rows={rows} />
        </section>

        <section className="card">
          <div className="card-label">{t('reports.byCat')}</div>
          <div className="cat-bars">
            {byCat.map((x) => (
              <div key={x.c} className="cat-bar">
                <div className="cat-bar-top"><span>{cat(x.c)}</span><span className="num">{rs(x.v)}</span></div>
                <div className="cat-track"><div className="cat-fill" style={{ transform: `scaleX(${x.v / catMax})` }} /></div>
              </div>
            ))}
          </div>
        </section>
        <p className="hint">{t('reports.hint', { m: monthLabel(now, 'long') })}</p>
    </>
  )
}
