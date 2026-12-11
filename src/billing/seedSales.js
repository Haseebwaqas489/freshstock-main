// Two weeks of sample bills for the demo shop, so sales reports have history on day one.
// Marked sample: true. They never touch stock: only bills made in the app deduct inventory.
import { seedItems, isoFromOffset } from '../data'
import { productKey, receiptNo } from './catalog'

// Deterministic random numbers so the demo looks the same on every device
function rng(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// [name, weight, max qty per bill]. Jam, ketchup, nuggets and shampoo are left out on purpose: they show up as slow movers.
const POPULAR = [
  ['Olper’s Full Cream Milk 1L', 10, 2], ['Dawn Sandwich Bread Large', 8, 2], ['Pepsi 500ml', 7, 3], ['Nestlé Dahi 400g', 6, 2],
  ["Lay’s Masala 60g", 6, 3], ['Kolson Slanty Vegetable 20g', 5, 4], ['Pakola Ice Cream Soda 345ml', 5, 3], ['Peek Freans Sooper Family Pack', 4, 2],
  ['7Up 500ml', 3, 2], ['Farm Eggs (tray of 30)', 3, 1], ['Tapal Danedar 190g', 3, 1], ['Safeguard Soap 135g', 2, 2],
  ['Shan Biryani Masala 50g', 2, 2], ['Rusk Family Pack', 2, 1], ['Nestlé Fruita Vitals Apple 1L', 2, 1], ['Nurpur Salted Butter 200g', 1, 1],
  ['Olper’s Dairy Cream 200ml', 1, 1], ['Dawn Plain Paratha (20)', 1, 1],
]

const METHODS = [['cash', 70], ['jazzcash', 12], ['easypaisa', 12], ['card', 6]]

function pick(r, list) {
  const total = list.reduce((s, x) => s + x[1], 0)
  let n = r() * total
  for (const x of list) { if ((n -= x[1]) < 0) return x }
  return list[0]
}

export function seedSales(days = 13) {
  const r = rng(2026)
  const catalog = Object.fromEntries(seedItems().map((it) => [it.name, it]))
  const sales = []
  let seq = 1
  for (let d = -days; d <= -1; d++) {
    const date = isoFromOffset(d)
    const weekend = new Date(`${date}T00:00:00`).getDay() % 6 === 0
    const bills = 9 + Math.floor(r() * 7) + (weekend ? 4 : 0)
    const times = Array.from({ length: bills }, () => 9 * 60 + Math.floor(r() * 13 * 60)).sort((a, b) => a - b)
    for (const minutes of times) {
      const lineCount = 1 + Math.floor(r() * 3.2)
      const lines = new Map()
      for (let i = 0; i < lineCount; i++) {
        const [name, , max] = pick(r, POPULAR)
        const it = catalog[name]
        if (!it) continue
        const qty = 1 + Math.floor(r() * max)
        const cur = lines.get(name) || { key: productKey(name), name, qty: 0, total: 0, listTotal: 0, cost: 0, parts: [] }
        cur.qty += qty
        cur.total += qty * it.price
        cur.listTotal += qty * it.price
        cur.cost += qty * it.cost
        lines.set(name, cur)
      }
      const ls = [...lines.values()]
      if (!ls.length) continue
      const at = new Date(`${date}T00:00:00`)
      at.setMinutes(minutes)
      const total = ls.reduce((s, l) => s + l.total, 0)
      const cost = ls.reduce((s, l) => s + l.cost, 0)
      sales.push({
        id: `seed-${seq}`,
        no: receiptNo(seq++),
        at: at.toISOString(),
        date,
        lines: ls,
        units: ls.reduce((s, l) => s + l.qty, 0),
        listTotal: total, subtotal: total, markdown: 0, discount: 0, discountRule: null,
        total, cost, profit: total - cost,
        payment: { method: pick(r, METHODS)[0], received: null, change: null },
        source: 'sample',
        sample: true,
      })
    }
  }
  return sales.reverse() // newest first, like bills made in the app
}
