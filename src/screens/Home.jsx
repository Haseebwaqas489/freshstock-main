import { useMemo } from 'react'
import { Settings, BarChart3, Mic, Plus } from 'lucide-react'
import { useStore } from '../store'
import { daysLeft, rs, suggestDiscount, startOfToday, isoFromOffset, fmtDate, monthTotals } from '../data'
import { t, shelf, pcs, isRTL, locale } from '../i18n'
import { TopBar, ItemRow, SectionHead, Stamp, go, ICON } from '../components/ui'
import { dayStats } from '../billing/analytics'

function Runway({ items }) {
  // Rupees (at cost) expiring on each of the next 14 days
  const days = useMemo(() => {
    const arr = Array.from({ length: 14 }, (_, i) => ({ i, value: 0, count: 0 }))
    for (const it of items) {
      const d = daysLeft(it.expiry)
      if (d >= 0 && d < 14 && it.qty > 0) {
        arr[d].value += it.cost * it.qty
        arr[d].count += 1
      }
    }
    return arr
  }, [items])
  const max = Math.max(...days.map((d) => d.value), 1)
  const W = 320, H = 132, gap = 6
  const bw = (W - gap * 13) / 14
  const today = startOfToday()
  const rtl = isRTL()

  return (
    <div className="card runway">
      <div className="runway-head">
        <div>
          <div className="card-label">{t('runway.title')}</div>
          <div className="runway-sub">{t('runway.sub')}</div>
        </div>
        <div className="legend">
          <span><i className="dot dot-danger" />{t('runway.legend')}</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="runway-svg" role="img" aria-label={t('runway.aria')}>
        {[0.5, 1].map((f) => (
          <line key={f} x1="0" x2={W} y1={H - H * f + 0.5} y2={H - H * f + 0.5} className="grid" />
        ))}
        <line x1="0" x2={W} y1={H + 0.5} y2={H + 0.5} className="axis" />
        {days.map((d) => {
          const h = d.value ? Math.max(4, (d.value / max) * (H - 8)) : 0
          // Time runs from the reading start: left to right in English, right to left in Urdu
          const x = rtl ? W - bw - d.i * (bw + gap) : d.i * (bw + gap)
          const date = new Date(today)
          date.setDate(date.getDate() + d.i)
          return (
            <g key={d.i}>
              <title>{t('runway.tip', { date: fmtDate(isoFromOffset(d.i)), rs: rs(d.value), n: d.count })}</title>
              {h > 0 && <rect x={x} y={H - h} width={bw} height={h} rx="3" className={d.i <= 3 ? 'bar-hot' : 'bar'} />}
              {h === 0 && <rect x={x} y={H - 2} width={bw} height={2} rx="1" className="bar-zero" />}
              {(d.i === 0 || d.i % 3 === 0) && (
                <text x={x + bw / 2} y={H + 16} textAnchor="middle" className="tick">
                  {d.i === 0 ? t('stamp.today') : date.getDate()}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function Home() {
  const { state } = useStore()
  const live = state.items.filter((it) => it.qty > 0)
  const { urgentDays, nearDays } = state.settings

  const expired = live.filter((it) => daysLeft(it.expiry) < 0)
  const in3 = live.filter((it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= urgentDays })
  const in7 = live.filter((it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= nearDays })
  const atRisk = in7.reduce((s, it) => s + it.cost * it.qty, 0)

  const actToday = [...expired, ...in3.filter((it) => daysLeft(it.expiry) <= 1)]
    .sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
    .slice(0, 5)

  const month = monthTotals(state.events)
  const today = dayStats(state.sales, 0)
  const yesterday = dayStats(state.sales, -1)
  const dateTitle = startOfToday().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <>
      <TopBar
        sub={<bdi>{state.shop.name}</bdi>}
        title={dateTitle}
        right={
          <button className="icon-btn" onClick={() => go('/settings')} aria-label={t('settings')}>
            <Settings {...ICON} />
          </button>
        }
      />
      <div className="screen-body">
        <div className="quick">
          <button className="quick-btn quick-primary" onClick={() => go('/bill')}>
            <span className="quick-icon"><Mic size={20} strokeWidth={1.8} /></span>
            <span><span className="quick-title">{t('home.newBill')}</span><span className="quick-sub">{t('home.newBillSub')}</span></span>
          </button>
          <button className="quick-btn" onClick={() => go('/add')}>
            <span className="quick-icon"><Plus size={20} strokeWidth={1.8} /></span>
            <span><span className="quick-title">{t('home.addStock')}</span><span className="quick-sub">{t('home.addStockSub')}</span></span>
          </button>
        </div>

        <button className="card today-card" onClick={() => go('/sales')}>
          <div className="today-main">
            <div className="card-label">{t('home.today')}</div>
            <div className="month-figure num">{rs(today.revenue)}</div>
            <div className="row-meta num">
              {today.bills ? <>{t('home.bills', { n: today.bills })} · {t('home.profit')} {rs(today.profit)}</> : t('home.noSales')}
            </div>
          </div>
          <div className="month-side">
            <div className="card-label num">{t('home.yesterday', { rs: rs(yesterday.revenue) })}</div>
            <span className="link-btn">{t('home.history')}</span>
          </div>
        </button>

        <section className="card hero-stat fade-in">
          <div className="card-label">{t('home.atRisk')}</div>
          <div className="hero-figure num">{rs(atRisk)}</div>
          <div className="hero-note">{t('home.atRiskNote', { n: in7.length, d: nearDays })}</div>
          <div className="stat-strip">
            <button className="stat" onClick={() => go('/stock?f=expired')}>
              <span className="stat-value num tone-danger">{expired.length}</span>
              <span className="stat-label">{t('home.expired')}</span>
            </button>
            <button className="stat" onClick={() => go('/stock?f=3')}>
              <span className="stat-value num">{in3.length}</span>
              <span className="stat-label">{t('home.inDays', { d: urgentDays })}</span>
            </button>
            <button className="stat" onClick={() => go('/stock?f=7')}>
              <span className="stat-value num">{in7.length}</span>
              <span className="stat-label">{t('home.inDays', { d: nearDays })}</span>
            </button>
          </div>
        </section>

        <Runway items={live} />

        <section>
          <SectionHead title={t('home.actToday')} action={t('home.allStock')} onAction={() => go('/stock?f=3')} />
          {actToday.length ? (
            <div className="list card">
              {actToday.map((it) => {
                const d = daysLeft(it.expiry)
                const s = suggestDiscount(it)
                return (
                  <ItemRow
                    key={it.id}
                    it={it}
                    meta={
                      d < 0
                        ? t('home.pull', { shelf: shelf(it.shelf), pcs: pcs(it.qty) })
                        : it.discount
                          ? t('home.markedDown', { p: it.discount, pcs: pcs(it.qty) })
                          : t('home.suggest', { p: s?.pct, rs: rs(s?.recover || 0) })
                    }
                    trailing={<Stamp expiry={it.expiry} />}
                  />
                )
              })}
            </div>
          ) : (
            <div className="card empty-inline">{t('home.clear')}</div>
          )}
        </section>

        <section>
          <SectionHead title={t('home.month')} action={t('home.reports')} onAction={() => go('/reports?tab=waste')} />
          <button className="card month-card" onClick={() => go('/reports?tab=waste')}>
            <div>
              <div className="card-label">{t('home.saved')}</div>
              <div className="month-figure num tone-accent">{rs(month.recovered + month.returned)}</div>
            </div>
            <div className="month-side">
              <div className="card-label">{t('home.writtenOff')}</div>
              <div className="month-small num">{rs(month.wasted)}</div>
            </div>
            <BarChart3 {...ICON} className="muted-icon" />
          </button>
        </section>
      </div>
    </>
  )
}
