import { t, locale } from './i18n'

// Seed data and pure business logic for the FreshStock prototype.
// Expiry dates are stored as offsets from "today" in the seed so the demo always looks current.

export const CATEGORIES = ['Dairy', 'Bakery', 'Beverages', 'Snacks', 'Packaged food', 'Frozen', 'Personal care']

export function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

// Local YYYY-MM-DD (toISOString would shift the date in UTC+5)
export function toISODate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isoFromOffset(offset) {
  const d = startOfToday()
  d.setDate(d.getDate() + offset)
  return toISODate(d)
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function daysLeft(expiry) {
  return Math.round((parseISO(expiry) - startOfToday()) / 86400000)
}

export const rs = (n) => t('rs', { n: Math.round(n).toLocaleString('en-PK') })

export const fmtDate = (iso, opts = { day: 'numeric', month: 'short' }) =>
  parseISO(iso).toLocaleDateString(locale(), opts)

export const monthLabel = (d, style = 'short') => d.toLocaleDateString(locale(), { month: style })

// Suppliers that take back unsold stock if it is returned before a cut-off
export const SUPPLIERS = {
  'Olper’s distributor': { returnDays: 2 },
  'Nestlé distributor': { returnDays: 3 },
  'Dawn Foods': { returnDays: 1 },
  'Metro Cash & Carry': { returnDays: 0 },
  'Local wholesale': { returnDays: 0 },
}

// Products the demo scanner "knows" (stands in for a barcode database)
export const CATALOG = [
  { barcode: '8964000150237', name: 'Olper’s Full Cream Milk 1L', category: 'Dairy', cost: 270, price: 300, supplier: 'Olper’s distributor', shelfLife: 5 },
  { barcode: '8961008200512', name: 'Nestlé Nesvita Yogurt 400g', category: 'Dairy', cost: 170, price: 195, supplier: 'Nestlé distributor', shelfLife: 12 },
  { barcode: '8964000870013', name: 'Dawn Brown Bread Large', category: 'Bakery', cost: 210, price: 240, supplier: 'Dawn Foods', shelfLife: 4 },
  { barcode: '8961100301884', name: 'Shezan Mango Juice 1L', category: 'Beverages', cost: 260, price: 300, supplier: 'Metro Cash & Carry', shelfLife: 180 },
  { barcode: '8964001234520', name: 'Prema Cheddar Slices 200g', category: 'Dairy', cost: 610, price: 690, supplier: 'Local wholesale', shelfLife: 30 },
]

let seq = 100
const item = (name, category, qty, cost, price, offset, shelf, supplier, barcode, minQty = 0) => ({
  id: 'p' + seq++,
  name, category, qty, cost, price,
  expiry: isoFromOffset(offset),
  shelf, supplier, barcode, minQty,
  discount: 0,
  addedOn: isoFromOffset(-Math.max(3, Math.min(30, offset < 0 ? 10 : 6))),
})

export function seedItems() {
  seq = 100
  return [
    item('Olper’s Full Cream Milk 1L', 'Dairy', 18, 270, 300, 1, 'Fridge 1', 'Olper’s distributor', '8964000150237', 12),
    item('Olper’s Milk 250ml', 'Dairy', 6, 72, 85, -2, 'Fridge 1', 'Olper’s distributor', '8964000150244'),
    item('Nestlé Dahi 400g', 'Dairy', 14, 165, 190, 3, 'Fridge 1', 'Nestlé distributor', '8961008200420', 6),
    item('Olper’s Dairy Cream 200ml', 'Dairy', 10, 160, 185, 6, 'Fridge 1', 'Olper’s distributor', '8964000150510'),
    item('Nurpur Salted Butter 200g', 'Dairy', 6, 520, 580, 9, 'Fridge 2', 'Local wholesale', '8964000980026'),
    item('Farm Eggs (tray of 30)', 'Dairy', 4, 900, 1020, 7, 'Counter', 'Local wholesale', '0000000000301', 3),
    item('Dawn Sandwich Bread Large', 'Bakery', 9, 190, 220, 2, 'Rack B1', 'Dawn Foods', '8964000870020', 6),
    item('Bake Parlor Burger Buns (6)', 'Bakery', 5, 140, 170, 0, 'Rack B1', 'Local wholesale', '8964000871119'),
    item('Rusk Family Pack', 'Bakery', 12, 230, 270, 24, 'Rack B2', 'Local wholesale', '8964000872222'),
    item('Nestlé Fruita Vitals Apple 1L', 'Beverages', 12, 300, 350, 5, 'Fridge 2', 'Nestlé distributor', '8961008310203'),
    item('Pakola Ice Cream Soda 345ml', 'Beverages', 24, 70, 90, 20, 'Fridge 3', 'Metro Cash & Carry', '8961100100345', 12),
    item('Tapal Danedar 190g', 'Beverages', 20, 410, 460, 210, 'Rack C1', 'Metro Cash & Carry', '8964000400190'),
    item('Peek Freans Sooper Family Pack', 'Snacks', 22, 55, 70, -1, 'Rack D1', 'Metro Cash & Carry', '8964000600112'),
    item('Lay’s Masala 60g', 'Snacks', 40, 80, 100, 16, 'Rack D2', 'Metro Cash & Carry', '8964000500605', 15),
    item('Kolson Slanty Vegetable 20g', 'Snacks', 36, 22, 30, 62, 'Rack D2', 'Local wholesale', '8964000700020'),
    item('Shan Biryani Masala 50g', 'Packaged food', 30, 95, 120, 140, 'Rack C2', 'Metro Cash & Carry', '8964000210050'),
    item('National Tomato Ketchup 800g', 'Packaged food', 8, 390, 450, 45, 'Rack C2', 'Metro Cash & Carry', '8964000220800'),
    item('Mitchell’s Mixed Fruit Jam 450g', 'Packaged food', 7, 420, 480, 180, 'Rack C3', 'Local wholesale', '8964000230450'),
    item('Dawn Plain Paratha (20)', 'Frozen', 7, 560, 640, 10, 'Freezer', 'Dawn Foods', '8964000873020'),
    item('K&N’s Chicken Nuggets 1kg', 'Frozen', 5, 1650, 1850, 25, 'Freezer', 'Local wholesale', '8964000910001'),
    item('Sunsilk Shampoo 360ml', 'Personal care', 9, 690, 780, 300, 'Rack E1', 'Metro Cash & Carry', '8964000950360'),
    item('Safeguard Soap 135g', 'Personal care', 24, 140, 165, 420, 'Rack E1', 'Metro Cash & Carry', '8964000960135', 10),
    // Added with Talk2Bill: soft drinks, a second juice and a second bread batch (sold oldest first)
    item('Pepsi 500ml', 'Beverages', 20, 85, 100, 60, 'Fridge 3', 'Metro Cash & Carry', '8961100200500', 12),
    item('7Up 500ml', 'Beverages', 12, 85, 100, 75, 'Fridge 3', 'Metro Cash & Carry', '8961100200517', 6),
    item('Shezan Mango Juice 1L', 'Beverages', 8, 260, 300, 40, 'Rack C1', 'Metro Cash & Carry', '8961100301884'),
    item('Dawn Sandwich Bread Large', 'Bakery', 4, 190, 220, 5, 'Rack B1', 'Dawn Foods', '8964000870020'),
  ]
}

// Seed rows that older saved shops are missing get added once, without touching their own stock
export const TALK2BILL_SEED_NAMES = ['Pepsi 500ml', '7Up 500ml', 'Shezan Mango Juice 1L']

// Previous months for the reports screen (demo shop history)
export function seedHistory() {
  const now = startOfToday()
  const rows = [
    { recovered: 6200, returned: 3100, wasted: 14800 },
    { recovered: 9400, returned: 4200, wasted: 12100 },
    { recovered: 13800, returned: 5600, wasted: 9300 },
    { recovered: 16900, returned: 6100, wasted: 7400 },
    { recovered: 19300, returned: 7800, wasted: 5200 },
  ]
  return rows.map((r, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (rows.length - i), 1)
    return { month: d.toLocaleDateString('en-GB', { month: 'short' }), date: toISODate(d), ...r }
  })
}

// Urgency tone for the date-stamp chip
export function stamp(d) {
  if (d < 0) return { label: t('stamp.expired'), tone: 'danger' }
  if (d === 0) return { label: t('stamp.today'), tone: 'danger' }
  if (d === 1) return { label: t('stamp.tomorrow'), tone: 'danger' }
  if (d <= 7) return { label: t('stamp.days', { n: d }), tone: 'warn' }
  if (d <= 60) return { label: t('stamp.days', { n: d }), tone: 'ok' }
  return { label: t('stamp.months', { n: Math.round(d / 30) }), tone: 'ok' }
}

// Discount rule: the closer to expiry, the deeper the markdown.
// Prices round to the nearest Rs 5 so they are easy to write on a sticker.
export function suggestDiscount(it) {
  const d = daysLeft(it.expiry)
  if (d < 0 || it.qty <= 0) return null
  const pct = d === 0 ? 50 : d === 1 ? 35 : d <= 3 ? 25 : d <= 7 ? 10 : 0
  if (!pct) return null
  const newPrice = Math.max(5, Math.round((it.price * (1 - pct / 100)) / 5) * 5)
  return {
    pct,
    newPrice,
    recover: newPrice * it.qty,
    loss: it.cost * it.qty,
  }
}

// Returnable only while the supplier's window is still open, and only flagged once expiry is close
export function canReturn(it) {
  const s = SUPPLIERS[it.supplier]
  if (!s || !s.returnDays) return false
  const rd = daysLeft(it.expiry) - s.returnDays
  return rd >= 0 && rd <= 3
}

export function returnDeadline(it) {
  const s = SUPPLIERS[it.supplier]
  if (!s || !s.returnDays) return null
  return daysLeft(it.expiry) - s.returnDays
}

// Alerts are derived from stock so they always match the shelf.
// Text is returned as translation keys and the Alerts screen renders it.
export function buildAlerts(items, settings) {
  const out = []
  for (const it of items) {
    if (it.qty <= 0) continue
    const d = daysLeft(it.expiry)
    const base = { itemId: it.id, it }
    if (d < 0) {
      out.push({ ...base, id: `exp-${it.id}`, kind: 'expired', title: 'al.expired.t', body: 'al.expired.b', rank: 0 })
    } else if (d <= 1) {
      out.push({ ...base, id: `soon-${it.id}-${d}`, kind: 'urgent', title: d === 0 ? 'al.today.t' : 'al.tomorrow.t', body: it.discount ? 'al.urgentMarked.b' : 'al.urgentSuggest.b', pct: it.discount || suggestDiscount(it)?.pct, rank: 1 })
    } else if (d <= settings.urgentDays) {
      out.push({ ...base, id: `near-${it.id}-${d}`, kind: 'near', title: 'al.near.t', body: 'al.near.b', d, rank: 2 })
    }
    const rd = returnDeadline(it)
    if (rd !== null && rd >= 0 && rd <= 1) {
      out.push({ ...base, id: `ret-${it.id}-${rd}`, kind: 'return', title: rd === 0 ? 'al.returnToday.t' : 'al.returnTomorrow.t', body: 'al.return.b', rank: 1 })
    }
    if (it.minQty && it.qty <= it.minQty && d > settings.urgentDays) {
      out.push({ ...base, id: `low-${it.id}-${it.qty}`, kind: 'low', title: 'al.low.t', body: 'al.low.b', rank: 3 })
    }
  }
  return out.sort((a, b) => a.rank - b.rank)
}

// Month-to-date totals: a demo baseline for the first days of the month plus what the user did in the app
export const MONTH_BASE = { recovered: 8450, returned: 3400, wasted: 2100 }

export function monthTotals(events) {
  const t = { ...MONTH_BASE }
  for (const e of events) {
    if (e.type === 'recovered') t.recovered += e.value
    if (e.type === 'returned') t.returned += e.value
    if (e.type === 'wasted') t.wasted += e.value
  }
  return t
}
