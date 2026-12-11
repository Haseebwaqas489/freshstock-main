import { describe, it, expect } from 'vitest'
import { parseCommand } from './parser'
import { buildProducts, matchProduct, allocate, cartTotals, buildSale, productKey, searchProducts, findByBarcode } from './catalog'
import { seedItems, isoFromOffset } from '../data'
import { seedSales } from './seedSales'
import { reorderSuggestions, slowMovers, since, topSellers } from './analytics'

const simple = (cmd) => parseCommand(cmd).items.map((i) => [i.qty, i.terms.join(' '), i.intent])

describe('parseCommand', () => {
  it('reads the Roman Urdu example', () => {
    expect(simple('Do Pepsi, teen bread aur aik milk add karo.')).toEqual([[2, 'pepsi', 'add'], [3, 'bread', 'add'], [1, 'milk', 'add']])
  })
  it('reads Urdu script, including دو at the end meaning "give"', () => {
    expect(simple('دو پیپسی، تین ڈبل روٹی اور ایک دودھ شامل کر دو')).toEqual([[2, 'pepsi', 'add'], [3, 'bread', 'add'], [1, 'milk', 'add']])
  })
  it('reads English with digits and no separators', () => {
    expect(simple('2 pepsi 3 bread 1 milk')).toEqual([[2, 'pepsi', 'add'], [3, 'bread', 'add'], [1, 'milk', 'add']])
  })
  it('reads quantity after the product', () => {
    expect(simple('pepsi 2, bread 3')).toEqual([[2, 'pepsi', 'add'], [3, 'bread', 'add']])
  })
  it('does not read "kar do" as two', () => {
    expect(simple('pepsi add kar do')).toEqual([[1, 'pepsi', 'add']])
  })
  it('treats a number before a unit as a pack size', () => {
    expect(simple('do 250ml milk')).toEqual([[2, '250ml milk', 'add']])
    expect(simple('aik liter doodh')).toEqual([[1, '1l milk', 'add']])
  })
  it('understands removals', () => {
    expect(simple('pepsi hatao')).toEqual([[1, 'pepsi', 'remove']])
    expect(simple('remove 2 bread')).toEqual([[2, 'bread', 'remove']])
  })
  it('handles Urdu digits', () => {
    expect(simple('۳ انڈے')).toEqual([[3, 'egg', 'add']])
  })
})

describe('matching against FreshStock stock', () => {
  const products = buildProducts(seedItems())
  const m = (cmd) => matchProduct(parseCommand(cmd).items[0].terms, products)

  it('finds the example products', () => {
    expect(m('pepsi').product.name).toBe('Pepsi 500ml')
    expect(m('bread').product.name).toBe('Dawn Sandwich Bread Large')
    // The 250ml milk batch is expired, so plain "milk" goes to the 1L pack
    expect(m('milk').product.name).toBe('Olper’s Full Cream Milk 1L')
  })
  it('says why when the asked-for product is expired', () => {
    const r = m('milk 250ml')
    expect(r.status).toBe('unavailable')
    expect(r.reason).toBe('expired')
  })
  it('asks when a word fits several products', () => {
    const r = m('juice')
    expect(r.status).toBe('ambiguous')
    expect(r.candidates.map((p) => p.name).sort()).toEqual(['Nestlé Fruita Vitals Apple 1L', 'Shezan Mango Juice 1L'])
    expect(m('mango juice').product.name).toBe('Shezan Mango Juice 1L')
  })
  it('handles Roman Urdu and Urdu names and typos', () => {
    expect(m('anday').product.name).toBe('Farm Eggs (tray of 30)')
    expect(m('چائے').product.name).toBe('Tapal Danedar 190g')
    expect(m('pepsy').product.name).toBe('Pepsi 500ml')
    expect(m('dahi').product.name).toBe('Nestlé Dahi 400g')
  })
  it('does not guess for unknown products', () => {
    expect(m('cigarette').status).toBe('notFound')
  })
  it('search and barcode lookup work', () => {
    expect(searchProducts('ketch', products)[0].name).toBe('National Tomato Ketchup 800g')
    expect(findByBarcode('8961100200500', products).name).toBe('Pepsi 500ml')
  })
})

describe('inventory deduction', () => {
  it('matches the brief: 20/15/10 minus 2/1/3 gives 18/14/7', () => {
    const items = [
      { id: 'a', name: 'Pepsi', qty: 20, price: 100, cost: 80, expiry: isoFromOffset(30), discount: 0 },
      { id: 'b', name: 'Milk', qty: 15, price: 300, cost: 270, expiry: isoFromOffset(3), discount: 0 },
      { id: 'c', name: 'Bread', qty: 10, price: 220, cost: 190, expiry: isoFromOffset(2), discount: 0 },
    ]
    const cart = { lines: [{ key: 'pepsi', qty: 2 }, { key: 'milk', qty: 1 }, { key: 'bread', qty: 3 }] }
    const { sale, deduct } = buildSale(items, cart, { seq: 1 })
    expect(deduct).toEqual({ a: 2, b: 1, c: 3 })
    const after = items.map((it) => it.qty - (deduct[it.id] || 0))
    expect(after).toEqual([18, 14, 7])
    expect(sale.total).toBe(2 * 100 + 300 + 3 * 220)
    expect(sale.profit).toBe(sale.total - (160 + 270 + 570))
  })

  it('sells the batch closest to expiry first and never an expired one', () => {
    const items = [
      { id: 'old', name: 'Bread', qty: 2, price: 220, salePrice: 165, discount: 25, cost: 190, expiry: isoFromOffset(1) },
      { id: 'new', name: 'Bread', qty: 5, price: 220, cost: 190, expiry: isoFromOffset(6), discount: 0 },
      { id: 'dead', name: 'Bread', qty: 9, price: 220, cost: 190, expiry: isoFromOffset(-1), discount: 0 },
    ]
    const { parts, short } = allocate(items, 'bread', 4)
    expect(parts.map((p) => [p.itemId, p.qty, p.unit])).toEqual([['old', 2, 165], ['new', 2, 220]])
    expect(short).toBe(0)
    expect(allocate(items, 'bread', 9).short).toBe(2)
  })

  it('refuses a sale that stock can no longer cover', () => {
    const items = [{ id: 'a', name: 'Pepsi', qty: 1, price: 100, cost: 80, expiry: isoFromOffset(30), discount: 0 }]
    expect(buildSale(items, { lines: [{ key: 'pepsi', qty: 3 }] }, { seq: 1 }).error).toBe('stock')
  })

  it('applies a bill discount after markdowns', () => {
    const items = [{ id: 'a', name: 'Pepsi', qty: 10, price: 100, cost: 80, expiry: isoFromOffset(30), discount: 0 }]
    const t = cartTotals(items, { lines: [{ key: productKey('Pepsi'), qty: 3 }], discount: { type: 'pct', value: 10 } })
    expect([t.subtotal, t.discount, t.total]).toEqual([300, 30, 270])
    const t2 = cartTotals(items, { lines: [{ key: 'pepsi', qty: 1 }], discount: { type: 'amt', value: 500 } })
    expect(t2.total).toBe(0)
  })
})

describe('analytics on sample sales', () => {
  const sales = seedSales()
  const products = buildProducts(seedItems())
  it('generates two weeks of sample bills, none today', () => {
    expect(sales.length).toBeGreaterThan(100)
    expect(sales.some((s) => s.date === isoFromOffset(0))).toBe(false)
  })
  it('ranks best sellers and finds slow movers', () => {
    expect(topSellers(since(sales, 7))[0].name).toMatch(/Milk|Bread|Pepsi|Lay/)
    const slow = slowMovers(products, since(sales, 14)).map((x) => x.p.name)
    expect(slow).toContain('K&N’s Chicken Nuggets 1kg')
  })
  it('suggests reorders only for products that sell', () => {
    for (const r of reorderSuggestions(products, sales)) expect(r.perDay).toBeGreaterThan(0)
  })
})
