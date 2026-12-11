// Text normalisation shared by the voice parser and product matching.
// Handles English, Roman Urdu and Urdu script in one pass so a spoken command
// and a product name end up as comparable lowercase tokens.

const URDU_DIGITS = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' }
const ARABIC_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' }

export function normalize(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // Latin accents (Nestlé -> Nestle); Urdu letters are untouched
    .normalize('NFC')
    .toLowerCase()
    .replace(/[۰-۹]/g, (d) => URDU_DIGITS[d])
    .replace(/[٠-٩]/g, (d) => ARABIC_DIGITS[d])
    .replace(/[ً-ٰٟـ]/g, '') // Urdu short vowels, superscript alef, tatweel
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[هۃ]/g, 'ہ')
    .replace(/[’'`´]s\b/g, '') // Olper’s -> olper
    .replace(/[’'`´]/g, '')
}

export const UNIT = { ml: 'ml', l: 'l', ltr: 'l', litre: 'l', liter: 'l', liters: 'l', litres: 'l', g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', kg: 'kg', kilo: 'kg', 'لیٹر': 'l', 'گرام': 'g', 'کلو': 'kg' }

// "500 ML", "1.5L", "1 liter" all become one size token like "500ml" / "1.5l"
export function sizeToken(num, unit) {
  const u = UNIT[unit]
  if (!u) return null
  return `${Number(num)}${u}`
}

// Light stemming so "eggs" meets "egg" and "buns" meets "bun"
export function stem(tok) {
  if (/^\d/.test(tok)) return tok
  if (tok.length > 3 && tok.endsWith('s') && !tok.endsWith('ss')) return tok.slice(0, -1)
  return tok
}

// Split into word tokens; punctuation that separates items becomes its own "," token
export function rawTokens(s) {
  return normalize(s)
    .replace(/(\d)\.(\d)/g, '$1․$2') // protect decimals like 1.5
    .replace(/[,،;؛.!?؟۔|/\\()[\]{}"“”+&×*\-–—:]/g, ' , ')
    .replace(/․/g, '.')
    .replace(/(\d)([a-z؀-ۿ]+)/g, (m, d, rest) => (UNIT[rest] ? m : `${d} ${rest}`)) // "2pepsi" -> "2 pepsi", keep "500ml"
    .split(/\s+/)
    .filter(Boolean)
}

export function levenshtein(a, b) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > 2) return 3
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}
