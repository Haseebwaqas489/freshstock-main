import { useState } from 'react'
import { ScanBarcode } from 'lucide-react'
import { useStore } from '../store'
import { CATALOG, CATEGORIES, SUPPLIERS, isoFromOffset, daysLeft } from '../data'
import { t, cat, supplier } from '../i18n'
import { TopBar, Stamp, back, go } from '../components/ui'
import Scanner from '../components/Scanner'

const QUICK = [
  { key: 'add.q3d', d: 3 },
  { key: 'add.q1w', d: 7 },
  { key: 'add.q1m', d: 30 },
  { key: 'add.q6m', d: 180 },
]

export default function Add({ query }) {
  const { state, dispatch, notify } = useStore()
  const [scan, setScan] = useState(query.get('scan') === '1')
  const [f, setF] = useState({
    name: '', category: 'Dairy', qty: 12, cost: '', price: '', expiry: isoFromOffset(7), shelf: '', supplier: 'Local wholesale', barcode: '', minQty: 0,
  })
  const [errors, setErrors] = useState({})
  const [found, setFound] = useState(null)

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))

  const onScan = (code) => {
    setScan(false)
    const hit = CATALOG.find((c) => c.barcode === code) || state.items.find((c) => c.barcode === code)
    if (hit) {
      setF((p) => ({ ...p, barcode: code, name: hit.name, category: hit.category, cost: hit.cost, price: hit.price, supplier: hit.supplier, expiry: isoFromOffset(hit.shelfLife ?? 7) }))
      setFound(hit.name)
    } else {
      setF((p) => ({ ...p, barcode: code }))
      setFound('')
    }
  }

  const save = (e) => {
    e.preventDefault()
    const err = {}
    if (!f.name.trim()) err.name = 'err.name'
    if (!(Number(f.qty) > 0)) err.qty = 'err.qty'
    if (!(Number(f.price) > 0)) err.price = 'err.price'
    if (Number(f.cost) > Number(f.price)) err.cost = 'err.cost'
    if (!f.expiry) err.expiry = 'err.expiry'
    setErrors(err)
    if (Object.keys(err).length) return
    dispatch({
      type: 'add',
      item: { ...f, name: f.name.trim(), qty: Number(f.qty), cost: Number(f.cost) || Number(f.price) * 0.85, price: Number(f.price), shelf: f.shelf.trim() || 'Unassigned', barcode: f.barcode || '—', minQty: Number(f.minQty) || 0 },
    })
    notify(t('toast.added', { name: f.name.trim() }))
    go('/stock')
  }

  const d = f.expiry ? daysLeft(f.expiry) : null

  return (
    <>
      <TopBar title={t('add.title')} sub={t('add.sub')} onBack={() => back('/home')} />
      <div className="screen-body">
        <button className="scan-cta card" onClick={() => setScan(true)}>
          <ScanBarcode size={22} strokeWidth={1.6} />
          <div>
            <div className="scan-cta-title">{t('add.scan')}</div>
            <div className="scan-cta-sub">{t('add.scanSub')}</div>
          </div>
        </button>
        {found !== null && (
          <div className="note note-accent">
            {found ? t('add.found', { name: <bdi>{found}</bdi> }) : t('add.new', { code: <bdi>{f.barcode}</bdi> })}
          </div>
        )}

        <form className="form" onSubmit={save} noValidate>
          <label className="field">
            <span className="field-label">{t('add.name')}</span>
            <input className={`input${errors.name ? ' invalid' : ''}`} dir="auto" value={f.name} onChange={set('name')} placeholder={t('add.namePh')} />
            {errors.name && <span className="field-error">{t(errors.name)}</span>}
          </label>

          <div className="field-row">
            <label className="field">
              <span className="field-label">{t('add.category')}</span>
              <select className="select" value={f.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{cat(c)}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">{t('add.qty')}</span>
              <input className={`input num${errors.qty ? ' invalid' : ''}`} type="number" inputMode="numeric" min="1" value={f.qty} onChange={set('qty')} />
              {errors.qty && <span className="field-error">{t(errors.qty)}</span>}
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field-label">{t('add.cost')}</span>
              <input className={`input num${errors.cost ? ' invalid' : ''}`} type="number" inputMode="numeric" value={f.cost} onChange={set('cost')} />
              {errors.cost && <span className="field-error">{t(errors.cost)}</span>}
            </label>
            <label className="field">
              <span className="field-label">{t('add.price')}</span>
              <input className={`input num${errors.price ? ' invalid' : ''}`} type="number" inputMode="numeric" value={f.price} onChange={set('price')} />
              {errors.price && <span className="field-error">{t(errors.price)}</span>}
            </label>
          </div>

          <div className="field">
            <span className="field-label">{t('add.expiry')}</span>
            <div className="expiry-input">
              <input className="input num" type="date" value={f.expiry} onChange={set('expiry')} aria-label={t('add.expiry')} />
              {d !== null && <Stamp expiry={f.expiry} />}
            </div>
            <div className="chips chips-tight">
              {QUICK.map((q) => (
                <button type="button" key={q.d} className={`chip${f.expiry === isoFromOffset(q.d) ? ' active' : ''}`} onClick={() => setF((p) => ({ ...p, expiry: isoFromOffset(q.d) }))}>
                  {t(q.key)}
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field-label">{t('add.shelf')}</span>
              <input className="input" dir="auto" value={f.shelf} onChange={set('shelf')} placeholder={t('add.shelfPh')} />
            </label>
            <label className="field">
              <span className="field-label">{t('add.supplier')}</span>
              <select className="select" value={f.supplier} onChange={set('supplier')}>
                {Object.keys(SUPPLIERS).map((s) => <option key={s} value={s}>{supplier(s)}</option>)}
              </select>
            </label>
          </div>

          <button className="btn btn-primary btn-block" type="submit">{t('add.save')}</button>
        </form>
      </div>
      {scan && <Scanner onResult={onScan} onClose={() => setScan(false)} demoCodes={CATALOG.map((c) => c.barcode)} />}
    </>
  )
}
