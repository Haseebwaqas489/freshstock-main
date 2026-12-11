// Turns a spoken or typed billing command into item requests.
//   "Do Pepsi, teen bread aur aik milk add karo"
//   -> [{ qty: 2, terms: ['pepsi'] }, { qty: 3, terms: ['bread'] }, { qty: 1, terms: ['milk'] }]
// Pure function: no React, no store. Product lookup happens in catalog.js.

import { normalize, rawTokens, sizeToken, stem, UNIT } from './text'
import { NUMBERS, CONTEXT_TWO, HALF, SEPARATORS, REMOVE, FILLER, PHRASES, ALIASES } from './vocab'

const NUM_RE = /^\d+(\.\d+)?$/
const GLUED_SIZE_RE = /^(\d+(?:\.\d+)?)(ml|l|ltr|litre|liter|g|gm|gms|kg)$/

function classify(tokens) {
  const out = []
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    const next = tokens[i + 1]
    const nextIsUnit = next !== undefined && UNIT[next] !== undefined

    const glued = tok.match(GLUED_SIZE_RE)
    if (glued) { out.push({ type: 'word', value: sizeToken(glued[1], glued[2]), raw: tok, size: true }); continue }

    if (HALF.has(tok) && nextIsUnit && UNIT[next] === 'l') { out.push({ type: 'word', value: '500ml', raw: `${tok} ${next}`, size: true }); i++; continue }

    if (NUM_RE.test(tok) || (NUMBERS[tok] !== undefined && !CONTEXT_TWO.has(tok))) {
      const value = NUM_RE.test(tok) ? Number(tok) : NUMBERS[tok]
      if (nextIsUnit) { out.push({ type: 'word', value: sizeToken(value, next), raw: `${tok} ${next}`, size: true }); i++; continue }
      out.push({ type: 'num', value, raw: tok })
      continue
    }
    if (CONTEXT_TWO.has(tok) || tok === 'دو') { out.push({ type: 'maybe2', raw: tok }); continue }
    if (UNIT[tok]) continue
    if (SEPARATORS.has(tok)) { out.push({ type: 'sep', raw: tok }); continue }
    if (REMOVE.has(tok)) { out.push({ type: 'remove', raw: tok }); continue }
    if (FILLER.has(tok)) { out.push({ type: 'filler', raw: tok }); continue }
    out.push({ type: 'word', value: stem(ALIASES[tok] ?? tok), raw: tok })
  }
  // "do"/"to"/"دو" mean 2 only when a product word follows ("do pepsi"), not in "add kar do"
  return out.map((t, i) => (t.type === 'maybe2' ? (out[i + 1]?.type === 'word' ? { type: 'num', value: 2, raw: t.raw } : { type: 'filler', raw: t.raw }) : t))
}

// Commands without "and"/commas ("2 pepsi 3 bread") are split on quantities.
// The first meaningful token tells us whether quantities come before or after the product.
function splitOnQuantities(seg, qtyFirst) {
  const parts = []
  let cur = []
  let sawWord = false
  for (const t of seg) {
    if (t.type === 'num') {
      if (qtyFirst && sawWord) { parts.push(cur); cur = []; sawWord = false }
      cur.push(t)
      if (!qtyFirst && sawWord) { parts.push(cur); cur = []; sawWord = false }
      continue
    }
    if (t.type === 'word') sawWord = true
    cur.push(t)
  }
  if (cur.length) parts.push(cur)
  return parts
}

export function parseCommand(text) {
  let s = normalize(text)
  for (const [re, rep] of PHRASES) s = s.replace(re, ` ${rep} `)
  const typed = classify(rawTokens(s))

  const segments = [[]]
  for (const t of typed) {
    if (t.type === 'sep') { if (segments.at(-1).length) segments.push([]); continue }
    segments.at(-1).push(t)
  }

  const firstMeaningful = typed.find((t) => t.type === 'num' || t.type === 'word')
  const qtyFirst = !firstMeaningful || firstMeaningful.type === 'num'

  const items = []
  for (const seg of segments) {
    for (const part of splitOnQuantities(seg, qtyFirst)) {
      const words = part.filter((t) => t.type === 'word')
      if (!words.length) {
        // "pepsi, hatao": a trailing remove word applies to the item before it
        if (part.some((t) => t.type === 'remove') && items.length) items.at(-1).intent = 'remove'
        continue
      }
      const num = part.find((t) => t.type === 'num')
      items.push({
        qty: num ? Math.max(1, Math.round(num.value)) : 1,
        qtyGiven: Boolean(num),
        terms: words.map((w) => w.value),
        phrase: words.map((w) => w.raw).join(' '),
        intent: part.some((t) => t.type === 'remove') ? 'remove' : 'add',
      })
    }
  }
  return { items }
}
