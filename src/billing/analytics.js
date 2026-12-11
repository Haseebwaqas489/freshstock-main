// Sales analytics derived from the sales ledger. Pure functions, nothing stored twice.
import { isoFromOffset, daysLeft } from '../data'

export const since = (sales, days) => {
  const from = isoFromOffset(-(days - 1))
  return sales.filter((s) => s.date >= from)
}

export function stats(sales) {
  const revenue = sales.reduce((s, x) => s + x.total, 0)
  const profit = sales.reduce((s, x) => s + x.profit, 0)
  const units = sales.reduce((s, x) => s + x.units, 0)
  return { revenue, profit, units, bills: sales.length, avg: sales.length ? revenue / sales.length : 0, margin: revenue ? profit / revenue : 0 }
}

export function dayStats(sales, offset = 0) {
  const iso = isoFromOffset(offset)
  return stats(sales.filter((s) => s.date === iso))
}

// Oldest first, one entry per day including days with no sales
export function dailySeries(sales, days = 7) {
  return Array.from({ length: days }, (_, i) => {
    const offset = i - (days - 1)
    const iso = isoFromOffset(offset)
    return { iso, offset, ...stats(sales.filter((s) => s.date === iso)) }
  })
}

export function productSales(sales) {
  const map = new Map()
  for (const s of sales) {
    for (const l of s.lines) {
      const cur = map.get(l.key) || { key: l.key, name: l.name, qty: 0, revenue: 0, profit: 0 }
      cur.qty += l.qty
      cur.revenue += l.total
      cur.profit += l.total - l.cost
      map.set(l.key, cur)
    }
  }
  return map
}

export function topSellers(sales, n = 5) {
  return [...productSales(sales).values()].sort((a, b) => b.revenue - a.revenue).slice(0, n)
}

// Stock sitting on the shelf that has barely sold: candidates for a deal or a smaller next order
export function slowMovers(products, sales, n = 5) {
  const sold = productSales(sales)
  return products
    .filter((p) => p.available > 0)
    .map((p) => {
      const value = p.batches.filter((b) => b.qty > 0 && daysLeft(b.expiry) >= 0).reduce((s, b) => s + b.qty * b.cost, 0)
      return { p, value, qty: sold.get(p.key)?.qty || 0 }
    })
    .filter((x) => x.qty <= 1)
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
}

// Reorder when the shelf will run out within `leadDays` at the recent sales rate.
// Suggested quantity covers `coverDays` of sales.
export function reorderSuggestions(products, sales, { days = 7, leadDays = 3, coverDays = 7 } = {}) {
  const sold = productSales(since(sales, days))
  const out = []
  for (const p of products) {
    const q = sold.get(p.key)?.qty || 0
    if (!q) continue
    const perDay = q / days
    const cover = p.available / perDay
    if (cover >= leadDays) continue
    out.push({ p, perDay, cover, suggest: Math.max(1, Math.ceil(perDay * coverDays - p.available)) })
  }
  return out.sort((a, b) => a.cover - b.cover)
}

export function paymentSplit(sales) {
  const out = {}
  for (const s of sales) out[s.payment.method] = (out[s.payment.method] || 0) + s.total
  return out
}
