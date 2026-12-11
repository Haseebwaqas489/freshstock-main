import { createContext, useContext, useEffect, useReducer, useState, useCallback } from 'react'
import { seedItems, seedHistory, toISODate, startOfToday, TALK2BILL_SEED_NAMES } from './data'
import { seedSales } from './billing/seedSales'
import { buildSale, productKey, receiptNo } from './billing/catalog'

// Same key as before Talk2Bill so existing shops keep their stock; `schema` drives the one-time upgrade
const KEY = 'freshstock-demo-v1'
const SCHEMA = 2

export const emptyCart = () => ({ lines: [], discount: { type: 'pct', value: 0 } })

function salesStart() {
  const sales = seedSales()
  return { sales, saleSeq: sales.length + 1 }
}

function initial() {
  return {
    onboarded: false,
    shop: { name: 'Madina General Store', owner: '', city: 'Lahore' },
    plan: 'free',
    items: seedItems(),
    history: seedHistory(),
    events: [],
    readAlerts: [],
    settings: { urgentDays: 3, nearDays: 7, summaryTime: '08:00', whatsappSummary: true, lang: 'en', voiceLang: 'en-IN' },
    // Talk2Bill
    ...salesStart(),
    cart: emptyCart(),
    schema: SCHEMA,
  }
}

// Shops saved before Talk2Bill: keep every product, sale and setting they have,
// add the new demo drinks they are missing, and start the sales ledger.
function upgrade(saved) {
  if (saved.schema >= SCHEMA) return saved
  const have = new Set((saved.items || []).map((it) => productKey(it.name)))
  const extra = seedItems().filter((it) => TALK2BILL_SEED_NAMES.includes(it.name) && !have.has(productKey(it.name)))
  return { ...saved, items: [...(saved.items || []), ...extra], ...salesStart(), cart: emptyCart(), schema: SCHEMA }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = upgrade(JSON.parse(raw))
      const base = initial()
      return { ...base, ...saved, settings: { ...base.settings, ...saved.settings }, cart: saved.cart?.lines ? saved.cart : emptyCart() }
    }
  } catch {}
  return initial()
}

const today = () => toISODate(startOfToday())

function logEvent(state, type, it, qty, value) {
  return [{ id: Date.now() + Math.random(), type, itemId: it.id, name: it.name, category: it.category, qty, value, date: today() }, ...state.events]
}

// The existing one-batch sale on the product screen also goes into the sales ledger
function quickSale(state, it, qty, unit) {
  const at = new Date()
  const total = unit * qty
  return {
    id: `s${at.getTime()}`,
    no: receiptNo(state.saleSeq),
    at: at.toISOString(),
    date: today(),
    lines: [{ key: productKey(it.name), name: it.name, qty, total, listTotal: it.price * qty, cost: it.cost * qty, parts: [{ itemId: it.id, qty, unit, list: it.price, discountPct: it.discount || 0, expiry: it.expiry, cost: it.cost }] }],
    units: qty, listTotal: it.price * qty, subtotal: total, markdown: it.price * qty - total, discount: 0, discountRule: null,
    total, cost: it.cost * qty, profit: total - it.cost * qty,
    payment: { method: 'cash', received: null, change: null },
    source: 'product',
  }
}

function cartReducer(cart, a) {
  switch (a.type) {
    case 'cartAdd': {
      const i = cart.lines.findIndex((l) => l.key === a.key)
      if (i === -1) return { ...cart, lines: [...cart.lines, { key: a.key, qty: a.qty, via: a.via || 'manual' }] }
      return { ...cart, lines: cart.lines.map((l, j) => (j === i ? { ...l, qty: l.qty + a.qty } : l)) }
    }
    case 'cartSet':
      return a.qty > 0
        ? { ...cart, lines: cart.lines.map((l) => (l.key === a.key ? { ...l, qty: a.qty } : l)) }
        : { ...cart, lines: cart.lines.filter((l) => l.key !== a.key) }
    case 'cartRemove':
      return { ...cart, lines: cart.lines.filter((l) => l.key !== a.key) }
    case 'cartDiscount':
      return { ...cart, discount: a.discount }
    case 'cartClear':
      return emptyCart()
    default:
      return cart
  }
}

function reducer(state, a) {
  switch (a.type) {
    case 'onboard':
      return { ...state, onboarded: true, shop: { ...state.shop, ...a.shop } }
    case 'add':
      return { ...state, items: [{ ...a.item, id: 'p' + Date.now(), discount: 0, addedOn: today() }, ...state.items] }
    case 'discount': {
      const items = state.items.map((it) => (it.id === a.id ? { ...it, discount: a.pct, salePrice: a.price } : it))
      return { ...state, items }
    }
    case 'sell': {
      const it = state.items.find((x) => x.id === a.id)
      const unit = it.discount ? it.salePrice : it.price
      const qty = Math.min(a.qty, it.qty)
      const items = state.items.map((x) => (x.id === a.id ? { ...x, qty: Math.max(0, x.qty - qty) } : x))
      return {
        ...state,
        items,
        events: logEvent(state, it.discount ? 'recovered' : 'sold', it, qty, unit * qty),
        sales: [quickSale(state, it, qty, unit), ...state.sales],
        saleSeq: state.saleSeq + 1,
      }
    }
    case 'cartAdd':
    case 'cartSet':
    case 'cartRemove':
    case 'cartDiscount':
    case 'cartClear':
      return { ...state, cart: cartReducer(state.cart, a) }
    case 'checkout': {
      // Priced again against live stock: the UI checks first, this keeps the ledger safe either way
      const names = Object.fromEntries(state.items.map((it) => [productKey(it.name), it.name]))
      const res = buildSale(state.items, state.cart, { seq: state.saleSeq, payment: a.payment, source: a.source, at: new Date(a.at), names })
      if (res.error) return state
      const byId = Object.fromEntries(state.items.map((it) => [it.id, it]))
      let events = state.events
      for (const line of res.sale.lines) {
        for (const p of line.parts) {
          events = logEvent({ events }, p.discountPct ? 'recovered' : 'sold', byId[p.itemId], p.qty, p.unit * p.qty)
        }
      }
      const items = state.items.map((it) => (res.deduct[it.id] ? { ...it, qty: Math.max(0, it.qty - res.deduct[it.id]) } : it))
      return { ...state, items, events, sales: [res.sale, ...state.sales], saleSeq: state.saleSeq + 1, cart: emptyCart() }
    }
    case 'return': {
      const it = state.items.find((x) => x.id === a.id)
      const items = state.items.map((x) => (x.id === a.id ? { ...x, qty: 0 } : x))
      return { ...state, items, events: logEvent(state, 'returned', it, it.qty, it.cost * it.qty) }
    }
    case 'writeoff': {
      const it = state.items.find((x) => x.id === a.id)
      const items = state.items.map((x) => (x.id === a.id ? { ...x, qty: 0 } : x))
      return { ...state, items, events: logEvent(state, 'wasted', it, it.qty, it.cost * it.qty) }
    }
    case 'readAlerts':
      return { ...state, readAlerts: Array.from(new Set([...state.readAlerts, ...a.ids])) }
    case 'plan':
      return { ...state, plan: a.plan }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...a.settings } }
    case 'shop':
      return { ...state, shop: { ...state.shop, ...a.shop } }
    case 'reset':
      return { ...initial(), onboarded: true, shop: state.shop, settings: { ...initial().settings, lang: state.settings.lang, voiceLang: state.settings.voiceLang } }
    default:
      return state
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // Storage full or blocked (private mode): the app keeps working for this session
    }
  }, [state])

  const notify = useCallback((msg) => {
    setToast({ msg, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  return <Ctx.Provider value={{ state, dispatch, notify, toast }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
