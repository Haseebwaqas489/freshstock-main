// Billing business logic: products built from FreshStock batches, product matching,
// first-expiry-first-out allocation, pricing, cart totals and the sale record.
// Pure functions over plain data so they can be unit tested without React.

import { daysLeft } from '../data'
import { normalize, rawTokens, stem, levenshtein } from './text'
import { PHRASES, ALIASES, TAGS, WEAK } from './vocab'

// In FreshStock every inventory row is one batch with its own expiry date.
// Batches with the same name are one product for billing.
export const productKey = (name) => normalize(name).replace(/\s+/g, ' ').trim()

const sellable = (b) => b.qty > 0 && daysLeft(b.expiry) >= 0

export function nameTokens(name) {
  let s = normalize(name)
  for (const [re, rep] of PHRASES) s = s.replace(re, ` ${rep} `)
  const toks = rawTokens(s)
    .filter((t) => t !== ',' && !/^\d+$/.test(t)) // pack counts like "(6)" are not search words
    .map((t) => stem(ALIASES[t] ?? t))
  for (const [re, tags] of TAGS) if (re.test(s)) toks.push(...tags)
  return Array.from(new Set(toks))
}

export function buildProducts(items) {
  const map = new Map()
  for (const it of items) {
    const key = productKey(it.name)
    if (!map.has(key)) map.set(key, { key, name: it.name, category: it.category, batches: [] })
    map.get(key).batches.push(it)
  }
  const out = []
  for (const p of map.values()) {
    p.batches.sort((a, b) => (a.expiry < b.expiry ? -1 : a.expiry > b.expiry ? 1 : 0))
    const live = p.batches.filter(sellable)
    p.available = live.reduce((s, b) => s + b.qty, 0)
    p.expiredQty = p.batches.filter((b) => b.qty > 0 && daysLeft(b.expiry) < 0).reduce((s, b) => s + b.qty, 0)
    const first = live[0] || p.batches[0]
    p.price = first.discount ? first.salePrice : first.price
    p.listPrice = first.price
    p.discount = first.discount || 0
    p.barcodes = Array.from(new Set(p.batches.map((b) => b.barcode).filter((c) => c && c !== '—')))
    p.status = p.available > 0 ? 'ok' : p.expiredQty > 0 ? 'expired' : 'soldout'
    p.nextExpiry = live[0]?.expiry ?? null
    p.tokens = nameTokens(p.name)
    out.push(p)
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

// How well one spoken word matches a product's words: 1 exact, 0.85 one typo, 0.7 prefix
function termScore(term, tokens) {
  let best = 0
  for (const tok of tokens) {
    if (tok === term) return 1
    const isSize = /^\d/.test(term) || /^\d/.test(tok)
    if (isSize) continue
    if (term.length >= 4 && tok.length >= 4) {
      const d = levenshtein(term, tok)
      if (d === 1 || (d === 2 && Math.min(term.length, tok.length) >= 7)) best = Math.max(best, 0.85)
    }
    if (term.length >= 3 && tok.startsWith(term)) best = Math.max(best, 0.7)
    if (tok.length >= 4 && term.startsWith(tok)) best = Math.max(best, 0.7)
  }
  return best
}

export function scoreProduct(terms, product) {
  if (!terms.length) return 0
  let sum = 0
  let strong = false
  for (const term of terms) {
    const s = termScore(term, product.tokens)
    sum += s
    if (s >= 0.7 && !WEAK.has(term) && !/^\d/.test(term)) strong = true
  }
  if (!strong) return 0
  let score = sum / terms.length
  // A size that was said but does not match ("milk 250ml" vs a 1L pack) counts heavily against
  const sizes = terms.filter((t) => /^\d/.test(t))
  const pSizes = product.tokens.filter((t) => /^\d/.test(t))
  if (sizes.length && pSizes.length && !sizes.some((s) => pSizes.includes(s))) score -= 0.35
  // Slight preference for products whose name is mostly covered by what was said
  score += 0.05 * Math.min(1, terms.length / product.tokens.length)
  return score
}

const MIN_SCORE = 0.5
const TIE = 0.12

// Resolve one spoken item to a product.
// Returns { status: 'matched' | 'ambiguous' | 'unavailable' | 'notFound', product?, candidates? }
export function matchProduct(terms, products) {
  const scored = products
    .map((p) => ({ p, s: scoreProduct(terms, p) }))
    .filter((x) => x.s >= MIN_SCORE)
    .sort((a, b) => b.s - a.s)
  if (!scored.length) return { status: 'notFound' }

  const live = scored.filter((x) => x.p.status === 'ok')
  const top = scored[0]
  // Best match cannot be sold and nothing sellable is nearly as good: say why
  if (top.p.status !== 'ok' && (!live.length || top.s - live[0].s > 0.2)) {
    return { status: 'unavailable', product: top.p, reason: top.p.status }
  }
  const close = live.filter((x) => live[0].s - x.s <= TIE)
  if (close.length > 1) return { status: 'ambiguous', candidates: close.slice(0, 5).map((x) => x.p) }
  return { status: 'matched', product: live[0].p }
}

export function findByBarcode(code, products) {
  return products.find((p) => p.barcodes.includes(String(code))) || null
}

// Manual search box: name contains, or fuzzy token match, or barcode prefix
export function searchProducts(query, products) {
  const q = normalize(query).trim()
  if (!q) return []
  const terms = q.split(/\s+/).map((t) => stem(ALIASES[t] ?? t))
  return products
    .map((p) => {
      const contains = normalize(p.name).includes(q) ? 1.2 : 0
      const code = p.barcodes.some((c) => c.startsWith(q)) ? 1.1 : 0
      return { p, s: Math.max(contains, code, scoreProduct(terms, p)) }
    })
    .filter((x) => x.s >= 0.5)
    .sort((a, b) => (b.p.status === 'ok') - (a.p.status === 'ok') || b.s - a.s)
    .map((x) => x.p)
}

// First expiry, first out: sell from the batch that expires soonest. Expired batches are never used.
export function allocate(items, key, qty) {
  const batches = items
    .filter((b) => productKey(b.name) === key && sellable(b))
    .sort((a, b) => (a.expiry < b.expiry ? -1 : a.expiry > b.expiry ? 1 : 0))
  const parts = []
  let left = qty
  for (const b of batches) {
    if (left <= 0) break
    const take = Math.min(b.qty, left)
    const unit = b.discount ? b.salePrice : b.price
    parts.push({ itemId: b.id, qty: take, unit, list: b.price, discountPct: b.discount || 0, cost: b.cost, expiry: b.expiry })
    left -= take
  }
  return { parts, short: left }
}

export function priceLine(items, line) {
  const { parts, short } = allocate(items, line.key, line.qty)
  const total = parts.reduce((s, p) => s + p.qty * p.unit, 0)
  const listTotal = parts.reduce((s, p) => s + p.qty * p.list, 0)
  const cost = parts.reduce((s, p) => s + p.qty * p.cost, 0)
  const sold = parts.reduce((s, p) => s + p.qty, 0)
  return { ...line, parts, short, sold, total, listTotal, cost, mixed: new Set(parts.map((p) => p.unit)).size > 1 }
}

export function billDiscountAmount(subtotal, discount) {
  if (!discount || !(discount.value > 0)) return 0
  const raw = discount.type === 'pct' ? (subtotal * Math.min(100, discount.value)) / 100 : discount.value
  return Math.min(subtotal, Math.round(raw))
}

export function cartTotals(items, cart) {
  const lines = cart.lines.map((l) => priceLine(items, l))
  const subtotal = lines.reduce((s, l) => s + l.total, 0)
  const listTotal = lines.reduce((s, l) => s + l.listTotal, 0)
  const markdown = listTotal - subtotal
  const discount = billDiscountAmount(subtotal, cart.discount)
  const total = Math.round(subtotal - discount)
  const cost = lines.reduce((s, l) => s + l.cost, 0)
  const units = lines.reduce((s, l) => s + l.sold, 0)
  const problems = lines.filter((l) => l.short > 0)
  return { lines, subtotal, listTotal, markdown, discount, total, cost, units, problems }
}

export const receiptNo = (n) => `FS-${String(n).padStart(5, '0')}`

// Everything checkout needs, computed against the live stock at the moment of confirmation.
// Returns { error } if any line can no longer be filled (stock changed, batch expired at midnight).
export function buildSale(items, cart, { seq, payment, source, at = new Date(), names = {} }) {
  const totals = cartTotals(items, cart)
  if (!totals.lines.length) return { error: 'empty' }
  if (totals.problems.length) return { error: 'stock', problems: totals.problems }

  const deduct = {}
  for (const l of totals.lines) for (const p of l.parts) deduct[p.itemId] = (deduct[p.itemId] || 0) + p.qty

  const sale = {
    id: `s${at.getTime()}`,
    no: receiptNo(seq),
    at: at.toISOString(),
    date: localDate(at),
    lines: totals.lines.map((l) => ({
      key: l.key,
      name: names[l.key] || l.key,
      qty: l.sold,
      total: l.total,
      listTotal: l.listTotal,
      cost: l.cost,
      parts: l.parts.map(({ itemId, qty, unit, list, discountPct, expiry, cost }) => ({ itemId, qty, unit, list, discountPct, expiry, cost })),
    })),
    units: totals.units,
    listTotal: totals.listTotal,
    subtotal: totals.subtotal,
    markdown: totals.markdown,
    discount: totals.discount,
    discountRule: cart.discount?.value > 0 ? cart.discount : null,
    total: totals.total,
    cost: totals.cost,
    profit: totals.total - totals.cost,
    payment: {
      method: payment?.method || 'cash',
      received: payment?.method === 'cash' && payment.received > 0 ? payment.received : null,
      change: payment?.method === 'cash' && payment.received > 0 ? Math.max(0, payment.received - totals.total) : null,
    },
    source: source || 'manual',
  }
  return { sale, deduct }
}

function localDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
