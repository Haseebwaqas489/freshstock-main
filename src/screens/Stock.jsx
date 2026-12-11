import { useState } from 'react'
import { Search, ScanBarcode, Plus } from 'lucide-react'
import { useStore } from '../store'
import { daysLeft, CATEGORIES } from '../data'
import { t, cat as catLabel, pcs } from '../i18n'
import { TopBar, ItemRow, Empty, go, ICON } from '../components/ui'

const FILTERS = ['all', 'expired', '3', '7', 'fresh']

export default function Stock({ query }) {
  const { state } = useStore()
  const [filter, setFilter] = useState(query.get('f') || 'all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const { urgentDays, nearDays } = state.settings

  const match = (it) => {
    const d = daysLeft(it.expiry)
    if (filter === 'expired' && d >= 0) return false
    if (filter === '3' && (d < 0 || d > urgentDays)) return false
    if (filter === '7' && (d < 0 || d > nearDays)) return false
    if (filter === 'fresh' && d <= nearDays) return false
    if (cat !== 'All' && it.category !== cat) return false
    if (q && !it.name.toLowerCase().includes(q.toLowerCase()) && !it.barcode.includes(q)) return false
    return true
  }

  const live = state.items.filter((it) => it.qty > 0)
  const rows = live.filter(match).sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
  const units = rows.reduce((s, it) => s + it.qty, 0)

  return (
    <>
      <TopBar
        sub={t('stock.sub', { n: live.length })}
        title={t('stock.title')}
        right={
          <>
            <button className="icon-btn" onClick={() => go('/add?scan=1')} aria-label={t('stock.scan')}>
              <ScanBarcode {...ICON} />
            </button>
            <button className="icon-btn" onClick={() => go('/add')} aria-label={t('nav.add')}>
              <Plus {...ICON} />
            </button>
          </>
        }
      />
      <div className="screen-body">
        <div className="search">
          <Search {...ICON} size={16} className="search-icon" />
          <input className="input search-input" dir="auto" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search.aria')} />
        </div>

        <div className="chips" role="tablist" aria-label={t('filter.aria')}>
          {FILTERS.map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} className={`chip${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
              {t('filter.' + f)}
            </button>
          ))}
        </div>

        <div className="cat-row">
          <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('stock.category')}>
            <option value="All">{t('stock.allCats')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
          </select>
          <span className="count num">{t('stock.count', { n: rows.length, pcs: pcs(units) })}</span>
        </div>

        {rows.length ? (
          <div className="list card">
            {rows.map((it) => <ItemRow key={it.id} it={it} />)}
          </div>
        ) : (
          <Empty title={t('stock.emptyT')} body={t('stock.emptyB')} />
        )}
      </div>
    </>
  )
}
