import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Square, Search, ScanBarcode, CornerDownLeft, X, Minus, Plus, Check, CircleAlert, CircleHelp, Ban, History, Sparkles, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { rs } from '../data'
import { t, pcs } from '../i18n'
import { TopBar, Stamp, Name, go, ICON } from '../components/ui'
import Scanner from '../components/Scanner'
import { payLabel, partsNote } from '../components/Receipt'
import { parseCommand } from '../billing/parser'
import { buildProducts, matchProduct, searchProducts, findByBarcode, cartTotals, buildSale } from '../billing/catalog'
import { useSpeech } from '../billing/useSpeech'

const SAMPLES = ['Do Pepsi, teen bread aur aik milk', '2 juice aur ek anda', 'دو پیپسی اور ایک دودھ']
const METHODS = ['cash', 'jazzcash', 'easypaisa', 'card']

// How many of a command's items would resolve: used to pick the best speech alternative
function resolvable(text, products) {
  return parseCommand(text).items.reduce((s, i) => {
    const r = matchProduct(i.terms, products).status
    return s + (r === 'matched' ? 1 : r === 'ambiguous' || r === 'unavailable' ? 0.5 : 0)
  }, 0)
}

function VoicePanel({ speech, voiceLang, setVoiceLang, onMic }) {
  const listening = speech.status === 'listening'
  let title = t('bill.tapToSpeak')
  let sub = t('bill.example')
  if (listening) { title = t('bill.listening'); sub = speech.interim || '…' }
  if (!speech.supported) { title = t('bill.tapToSpeak'); sub = t('bill.unsupported') }
  return (
    <section className={`card voice${listening ? ' is-listening' : ''}`}>
      <div className="voice-main">
        <button
          className={`mic${listening ? ' mic-on' : ''}`}
          onClick={onMic}
          disabled={!speech.supported}
          aria-pressed={listening}
          aria-label={listening ? t('bill.micStop') : t('bill.micStart')}
        >
          {listening && <><span className="mic-ring" /><span className="mic-ring mic-ring-2" /></>}
          {listening ? <Square size={22} strokeWidth={2} fill="currentColor" /> : <Mic size={26} strokeWidth={1.8} />}
        </button>
        <div className="voice-text" aria-live="polite">
          <div className="voice-title">{title}</div>
          <div className={`voice-sub${listening && speech.interim ? ' voice-live' : ''}`} dir="auto">{sub}</div>
        </div>
      </div>
      {speech.status === 'error' && (
        <div className="note note-danger" role="alert"><CircleAlert {...ICON} size={16} />{t('bill.err.' + speech.error)}</div>
      )}
      <div className="segmented segmented-compact" role="group" aria-label={t('bill.voiceLang')}>
        <button aria-pressed={voiceLang === 'en-IN'} className={voiceLang === 'en-IN' ? 'active' : ''} onClick={() => setVoiceLang('en-IN')}>{t('bill.vEn')}</button>
        <button aria-pressed={voiceLang === 'ur-PK'} className={`ur-label${voiceLang === 'ur-PK' ? ' active' : ''}`} onClick={() => setVoiceLang('ur-PK')}>اردو</button>
      </div>
    </section>
  )
}

function Heard({ heard, onChoose, onSkip, onDismiss, onSearch }) {
  return (
    <section className="card heard" aria-live="polite">
      <div className="heard-head">
        <div className="min0">
          <div className="card-label">{heard.via === 'voice' ? t('bill.heard') : t('bill.typed')}</div>
          <div className="heard-text" dir="auto">“{heard.text}”</div>
        </div>
        <button className="icon-btn" onClick={onDismiss} aria-label={t('bill.dismiss')}><X {...ICON} size={18} /></button>
      </div>
      <ul className="heard-list">
        {heard.results.length === 0 && (
          <li className="res res-warn"><CircleHelp {...ICON} size={16} /><span>{t('bill.r.nothing')}</span></li>
        )}
        {heard.results.map((r, i) => {
          const name = r.product ? <Name>{r.product.name}</Name> : null
          if (r.kind === 'added') return <li key={i} className="res res-ok"><Check {...ICON} size={16} /><span>{t('bill.r.added', { q: r.qty, name })}</span></li>
          if (r.kind === 'partial') return <li key={i} className="res res-warn"><CircleAlert {...ICON} size={16} /><span>{t('bill.r.partial', { n: r.qty, name })}</span></li>
          if (r.kind === 'noStock') return <li key={i} className="res res-warn"><CircleAlert {...ICON} size={16} /><span>{t('bill.r.noStock', { name })}</span></li>
          if (r.kind === 'removed') return <li key={i} className="res res-ok"><Check {...ICON} size={16} /><span>{t('bill.r.removed', { name })}</span></li>
          if (r.kind === 'reduced') return <li key={i} className="res res-ok"><Check {...ICON} size={16} /><span>{t('bill.r.reduced', { name, q: r.qty })}</span></li>
          if (r.kind === 'notInCart') return <li key={i} className="res res-warn"><CircleHelp {...ICON} size={16} /><span>{t('bill.r.notInCart', { phrase: <bdi>{r.phrase}</bdi> })}</span></li>
          if (r.kind === 'unavailable')
            return <li key={i} className="res res-bad"><Ban {...ICON} size={16} /><span>{t(r.reason === 'expired' ? 'bill.r.expired' : 'bill.r.soldout', { name })}</span></li>
          if (r.kind === 'notFound')
            return (
              <li key={i} className="res res-bad">
                <CircleHelp {...ICON} size={16} />
                <span className="res-grow">{t('bill.r.notFound', { phrase: <bdi>{r.phrase}</bdi> })}</span>
                <button className="link-btn" onClick={() => onSearch(r.phrase)}>{t('bill.r.search')}</button>
              </li>
            )
          if (r.kind === 'choose')
            return (
              <li key={i} className="res res-ask">
                <div className="res-row"><CircleHelp {...ICON} size={16} /><span className="res-grow">{t('bill.r.choose', { phrase: <bdi>{r.phrase}</bdi>, q: r.qty })}</span><button className="link-btn" onClick={() => onSkip(i)}>{t('bill.r.skip')}</button></div>
                <div className="choices">
                  {r.candidates.map((p) => (
                    <button key={p.key} className="choice" onClick={() => onChoose(i, p)}>
                      <span className="choice-name"><Name>{p.name}</Name></span>
                      <span className="choice-meta num">{rs(p.price)} · {t('bill.left', { n: p.available })}</span>
                    </button>
                  ))}
                </div>
              </li>
            )
          return null
        })}
      </ul>
    </section>
  )
}

function CartLine({ line, product, dispatch }) {
  const unit = line.parts[0]?.unit ?? product?.price ?? 0
  const first = line.parts[0]
  const max = product?.available ?? line.qty
  const name = product?.name ?? line.key
  return (
    <li className={`cart-line${line.short ? ' cart-short' : ''}`}>
      <div className="cart-top">
        <div className="cart-name"><Name>{name}</Name></div>
        <div className="cart-total num">{rs(line.total)}</div>
      </div>
      <div className="cart-meta num">
        {line.mixed
          ? partsNote({ ...line, qty: line.sold })
          : first?.discountPct
            ? <><s>{rs(first.list)}</s> {t('bill.each', { rs: rs(unit) })} · <bdi dir="ltr">−{first.discountPct}%</bdi></>
            : t('bill.each', { rs: rs(unit) })}
      </div>
      <div className="cart-bottom">
        <div className="stepper stepper-sm">
          <button className="icon-btn" onClick={() => dispatch({ type: 'cartSet', key: line.key, qty: line.qty - 1 })} aria-label={t('item.fewer')}><Minus {...ICON} size={16} /></button>
          <span className="num" aria-live="polite">{line.qty}</span>
          <button className="icon-btn" disabled={line.qty >= max} onClick={() => dispatch({ type: 'cartSet', key: line.key, qty: line.qty + 1 })} aria-label={t('item.more')}><Plus {...ICON} size={16} /></button>
        </div>
        {first && <Stamp expiry={first.expiry} />}
        <span className="cart-left">{t('bill.left', { n: max })}</span>
        <button className="icon-btn cart-x" onClick={() => dispatch({ type: 'cartRemove', key: line.key })} aria-label={t('bill.removeLine', { name })}><Trash2 {...ICON} size={16} /></button>
      </div>
      {line.short > 0 && <div className="field-error">{t('bill.short', { n: line.sold })}</div>}
    </li>
  )
}

function DiscountControl({ discount, dispatch }) {
  const set = (d) => dispatch({ type: 'cartDiscount', discount: { ...discount, ...d } })
  return (
    <div className="disc">
      <div className="segmented segmented-compact" role="group" aria-label={t('bill.discount')}>
        <button aria-pressed={discount.type === 'pct'} className={discount.type === 'pct' ? 'active' : ''} onClick={() => set({ type: 'pct' })}>%</button>
        <button aria-pressed={discount.type === 'amt'} className={discount.type === 'amt' ? 'active' : ''} onClick={() => set({ type: 'amt' })}>{t('rs', { n: '' }).trim()}</button>
      </div>
      <input
        className="input input-sm num"
        type="number"
        inputMode="numeric"
        min="0"
        max={discount.type === 'pct' ? 100 : undefined}
        value={discount.value || ''}
        placeholder="0"
        onChange={(e) => set({ value: Math.max(0, Number(e.target.value) || 0) })}
        aria-label={t('bill.discountAria')}
      />
    </div>
  )
}

function ConfirmSheet({ totals, onCancel, onConfirm }) {
  const [method, setMethod] = useState('cash')
  const [received, setReceived] = useState('')
  const recv = Number(received) || 0
  const total = totals.total
  const quick = Array.from(new Set([total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, 5000].filter((v) => v >= total))).slice(0, 4)
  const batches = totals.lines.reduce((s, l) => s + l.parts.length, 0)
  const sheet = useRef(null)

  useEffect(() => {
    sheet.current?.focus()
    const key = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onCancel])

  return (
    <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="pay-title" tabIndex={-1} ref={sheet}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id="pay-title">{t('pay.title')}</h2>
          <div className="sheet-total num">{rs(total)}</div>
        </div>
        <ul className="sheet-lines">
          {totals.lines.map((l) => (
            <li key={l.key}><span className="num">{l.sold} ×</span> <span className="sheet-name"><Name>{l.name}</Name></span><span className="num">{rs(l.total)}</span></li>
          ))}
        </ul>

        <div className="field">
          <span className="field-label">{t('pay.method')}</span>
          <div className="pay-methods" role="radiogroup" aria-label={t('pay.method')}>
            {METHODS.map((m) => (
              <button key={m} role="radio" aria-checked={method === m} className={`chip${method === m ? ' active' : ''}`} onClick={() => setMethod(m)}>{payLabel(m)}</button>
            ))}
          </div>
        </div>

        {method === 'cash' ? (
          <div className="field">
            <span className="field-label">{t('pay.received')}</span>
            <div className="cash-row">
              <input className="input num" type="number" inputMode="numeric" min="0" value={received} placeholder={String(total)} onChange={(e) => setReceived(e.target.value)} aria-label={t('pay.received')} />
              <div className={`change num${recv && recv < total ? ' tone-danger' : ''}`}>
                <span className="card-label">{recv && recv < total ? t('pay.tooLittle') : t('pay.change')}</span>
                <b>{rs(Math.max(0, recv - total))}</b>
              </div>
            </div>
            <div className="chips chips-tight">
              {quick.map((v, i) => (
                <button key={v} className={`chip${recv === v ? ' active' : ''}`} onClick={() => setReceived(String(v))}>{i === 0 ? t('pay.exact') : <span className="num">{rs(v)}</span>}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="note">{t('pay.digitalNote')}</div>
        )}

        <div className="hint sheet-note">{t('pay.stockNote', { n: totals.units, b: batches })}</div>
        <div className="sheet-actions">
          <button className="btn btn-secondary" onClick={onCancel}>{t('pay.cancel')}</button>
          <button
            className="btn btn-primary"
            disabled={method === 'cash' && recv > 0 && recv < total}
            onClick={() => onConfirm({ method, received: method === 'cash' && recv >= total ? recv : null })}
          >
            <span className="num">{t('pay.confirm', { rs: rs(total) })}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Bill() {
  const { state, dispatch, notify } = useStore()
  const products = useMemo(() => buildProducts(state.items), [state.items])
  const byKey = useMemo(() => Object.fromEntries(products.map((p) => [p.key, p])), [products])
  const totals = useMemo(() => {
    const tot = cartTotals(state.items, state.cart)
    tot.lines.forEach((l) => { l.name = byKey[l.key]?.name ?? l.key })
    return tot
  }, [state.items, state.cart, byKey])

  const [q, setQ] = useState('')
  const [heard, setHeard] = useState(null)
  const [scan, setScan] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [discOpen, setDiscOpen] = useState(state.cart.discount?.value > 0)
  const input = useRef(null)
  const live = useRef({ state, products })
  live.current = { state, products }

  const voiceLang = state.settings.voiceLang || 'en-IN'
  const setVoiceLang = (v) => dispatch({ type: 'settings', settings: { voiceLang: v } })

  // Resolve a command against stock and the current bill. Reads live state so voice callbacks are never stale.
  const run = (text, via) => {
    const { state: st, products: ps } = live.current
    const inCart = Object.fromEntries(st.cart.lines.map((l) => [l.key, l.qty]))
    const results = []
    for (const item of parseCommand(text).items) {
      if (item.intent === 'remove') {
        const inBill = ps.filter((p) => inCart[p.key])
        const r = matchProduct(item.terms, inBill)
        const p = r.product || r.candidates?.[0]
        if (!p) { results.push({ kind: 'notInCart', phrase: item.phrase }); continue }
        if (item.qtyGiven && item.qty < inCart[p.key]) {
          inCart[p.key] -= item.qty
          dispatch({ type: 'cartSet', key: p.key, qty: inCart[p.key] })
          results.push({ kind: 'reduced', product: p, qty: inCart[p.key] })
        } else {
          delete inCart[p.key]
          dispatch({ type: 'cartRemove', key: p.key })
          results.push({ kind: 'removed', product: p })
        }
        continue
      }
      const r = matchProduct(item.terms, ps)
      if (r.status === 'matched') {
        const p = r.product
        const room = p.available - (inCart[p.key] || 0)
        if (room <= 0) { results.push({ kind: 'noStock', product: p }); continue }
        const qty = Math.min(item.qty, room)
        inCart[p.key] = (inCart[p.key] || 0) + qty
        dispatch({ type: 'cartAdd', key: p.key, qty, via })
        results.push({ kind: qty < item.qty ? 'partial' : 'added', product: p, qty })
      } else if (r.status === 'ambiguous') {
        results.push({ kind: 'choose', candidates: r.candidates, qty: item.qty, phrase: item.phrase, via })
      } else if (r.status === 'unavailable') {
        results.push({ kind: 'unavailable', product: r.product, reason: r.reason })
      } else {
        results.push({ kind: 'notFound', phrase: item.phrase })
      }
    }
    setHeard({ text, via, results })
  }

  const speech = useSpeech({
    lang: voiceLang,
    onResult: (alts) => {
      const ps = live.current.products
      const best = alts.reduce((a, b) => (resolvable(b, ps) > resolvable(a, ps) ? b : a), alts[0])
      run(best, 'voice')
    },
  })

  const onMic = () => (speech.status === 'listening' ? speech.stop() : speech.start())

  const addOne = (p, via = 'manual') => {
    const room = p.available - (state.cart.lines.find((l) => l.key === p.key)?.qty || 0)
    if (room <= 0) { notify(t('bill.r.noStock', { name: p.name })); return }
    dispatch({ type: 'cartAdd', key: p.key, qty: 1, via })
  }

  const choose = (i, p) => {
    const r = heard.results[i]
    const room = p.available - (state.cart.lines.find((l) => l.key === p.key)?.qty || 0)
    const qty = Math.min(r.qty, room)
    const results = heard.results.slice()
    if (qty <= 0) results[i] = { kind: 'noStock', product: p }
    else {
      dispatch({ type: 'cartAdd', key: p.key, qty, via: r.via })
      results[i] = { kind: qty < r.qty ? 'partial' : 'added', product: p, qty }
    }
    setHeard({ ...heard, results })
  }
  const skip = (i) => setHeard({ ...heard, results: heard.results.filter((_, j) => j !== i) })

  const submit = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    run(q.trim(), 'typed')
    setQ('')
  }

  const onScan = (code) => {
    setScan(false)
    const p = findByBarcode(code, products)
    if (!p) { notify(t('bill.notFoundBarcode', { code })); return }
    if (p.status !== 'ok') { setHeard({ text: p.name, via: 'scan', results: [{ kind: 'unavailable', product: p, reason: p.status }] }); return }
    addOne(p, 'scan')
    notify(t('bill.scanned', { name: p.name }))
  }

  const confirmSale = (payment) => {
    const at = Date.now()
    const vias = state.cart.lines.map((l) => l.via)
    const source = vias.every((v) => v === 'voice') ? 'voice' : vias.some((v) => v === 'voice') ? 'mixed' : 'manual'
    const check = buildSale(state.items, state.cart, { seq: state.saleSeq, payment, source, at: new Date(at) })
    if (check.error) { setConfirm(false); notify(t('pay.stockChanged')); return }
    dispatch({ type: 'checkout', payment, source, at })
    go(`/sale/s${at}?new=1`)
  }

  const results = q.trim() ? searchProducts(q, products).slice(0, 6) : []
  const sellFirst = products.filter((p) => p.status === 'ok' && p.discount > 0).slice(0, 8)
  const empty = !totals.lines.length

  return (
    <>
      <TopBar
        sub="Talk2Bill"
        title={t('bill.title')}
        right={<button className="icon-btn" onClick={() => go('/sales')} aria-label={t('bill.history')}><History {...ICON} /></button>}
      />
      <div className="screen-body bill-body">
        <VoicePanel speech={speech} voiceLang={voiceLang} setVoiceLang={setVoiceLang} onMic={onMic} />

        <form className="bill-input" onSubmit={submit}>
          <div className="search">
            <Search {...ICON} size={16} className="search-icon" />
            <input ref={input} className="input search-input" dir="auto" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('bill.inputPh')} aria-label={t('bill.inputAria')} enterKeyHint="go" />
          </div>
          {q.trim() ? (
            <button className="btn btn-primary btn-icon" type="submit" aria-label={t('bill.run')}><CornerDownLeft {...ICON} size={18} className="icon-dir" /></button>
          ) : (
            <button className="btn btn-secondary btn-icon" type="button" onClick={() => setScan(true)} aria-label={t('bill.scan')}><ScanBarcode {...ICON} size={18} /></button>
          )}
        </form>

        {q.trim() !== '' && (
          <div className="card list search-results">
            {results.length ? results.map((p) => (
              <button key={p.key} className="row" disabled={p.status !== 'ok'} onClick={() => { addOne(p); setQ('') }}>
                <div className="row-main">
                  <div className="row-title"><Name>{p.name}</Name></div>
                  <div className="row-meta num">{rs(p.price)} · {p.status === 'ok' ? pcs(p.available) : t(p.status === 'expired' ? 'bill.expiredTag' : 'bill.soldoutTag')}</div>
                </div>
                {p.status === 'ok' ? <Plus {...ICON} className="tone-accent" /> : <Ban {...ICON} className="muted-icon" />}
              </button>
            )) : <div className="empty-inline">{t('bill.noResults', { q: <bdi>{q}</bdi> })}</div>}
          </div>
        )}

        {heard && (
          <Heard
            heard={heard}
            onChoose={choose}
            onSkip={skip}
            onDismiss={() => setHeard(null)}
            onSearch={(phrase) => { setQ(phrase); setHeard(null); input.current?.focus() }}
          />
        )}

        {empty && !heard && !q && (
          <div className="samples">
            <span className="card-label"><Sparkles {...ICON} size={14} /> {t('bill.tryIt')}</span>
            <div className="chips chips-tight">
              {SAMPLES.map((s) => <button key={s} className="chip" dir="auto" onClick={() => run(s, 'typed')}>{s}</button>)}
            </div>
          </div>
        )}

        {sellFirst.length > 0 && (
          <section>
            <h2 className="section-title">{t('bill.sellFirst')}</h2>
            <div className="chips">
              {sellFirst.map((p) => (
                <button key={p.key} className="chip chip-deal" onClick={() => addOne(p)}>
                  <Plus {...ICON} size={14} /><Name>{p.name}</Name> <span className="num">{rs(p.price)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="section-head">
            <h2>{t('bill.cart')} {!empty && <span className="count num">· {pcs(totals.units)}</span>}</h2>
            {!empty && <button className="link-btn" onClick={() => { dispatch({ type: 'cartClear' }); setHeard(null); setDiscOpen(false); notify(t('bill.cleared')) }}>{t('bill.clear')}</button>}
          </div>
          {empty ? (
            <div className="card empty cart-empty">
              <div className="empty-title">{t('bill.emptyT')}</div>
              <div className="empty-body">{t('bill.emptyB')}</div>
            </div>
          ) : (
            <ul className="card cart">
              {totals.lines.map((l) => <CartLine key={l.key} line={l} product={byKey[l.key]} dispatch={dispatch} />)}
            </ul>
          )}
        </section>

        {!empty && (
          <section className="card summary">
            {totals.markdown > 0 && (
              <>
                <div className="sum-row"><span>{t('bill.mrp')}</span><span className="num">{rs(totals.listTotal)}</span></div>
                <div className="sum-row tone-accent"><span>{t('bill.markdown')}</span><span className="num">−{rs(totals.markdown)}</span></div>
              </>
            )}
            <div className="sum-row"><span>{t('bill.subtotal')}</span><span className="num">{rs(totals.subtotal)}</span></div>
            <div className="sum-row">
              <span>{t('bill.discount')}</span>
              {discOpen
                ? <span className="num">{totals.discount ? `−${rs(totals.discount)}` : rs(0)}</span>
                : <button className="link-btn" onClick={() => setDiscOpen(true)}>{t('bill.addDiscount')}</button>}
            </div>
            {discOpen && <DiscountControl discount={state.cart.discount} dispatch={dispatch} />}
            <div className="sum-row sum-total"><span>{t('bill.total')}</span><span className="num">{rs(totals.total)}</span></div>
          </section>
        )}
      </div>

      {!empty && (
        <div className="bill-bar">
          <div>
            <div className="card-label">{t('bill.total')} · {pcs(totals.units)}</div>
            <div className="bill-bar-total num">{rs(totals.total)}</div>
          </div>
          <button className="btn btn-primary" disabled={totals.problems.length > 0} onClick={() => setConfirm(true)}>{t('bill.review')}</button>
        </div>
      )}

      {confirm && <ConfirmSheet totals={totals} onCancel={() => setConfirm(false)} onConfirm={confirmSale} />}
      {scan && (
        <Scanner
          onResult={onScan}
          onClose={() => setScan(false)}
          demoCodes={products.filter((p) => p.status === 'ok' && p.barcodes.length).map((p) => p.barcodes[0])}
        />
      )}
    </>
  )
}

