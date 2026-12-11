// Vocabulary for Talk2Bill: number words, filler words and product aliases in
// English, Roman Urdu and Urdu script. Extend these tables to teach the parser new words;
// no code changes are needed.

// Quantity words. "do" (2) and "to/too" are handled in context by the parser because
// they are also filler words ("add kar do", "add to bill").
export const NUMBERS = {
  // English
  one: 1, a: 1, an: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, dozen: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, pair: 2, couple: 2,
  // Roman Urdu
  ek: 1, aik: 1, ik: 1, ikk: 1, aek: 1, teen: 3, tin: 3, tean: 3, char: 4, chaar: 4, chaar_: 4, panch: 5, paanch: 5, panj: 5,
  chay: 6, chhe: 6, che: 6, chhay: 6, chah: 6, chhah: 6, saat: 7, sat: 7, aath: 8, ath: 8, aat: 8, nau: 9, naw: 9,
  das: 10, dus: 10, gyarah: 11, gyara: 11, barah: 12, baarah: 12, darjan: 12, pandrah: 15, bees: 20, pachees: 25, tees: 30, chalees: 40, pachas: 50, sau: 100,
  // Urdu script
  'ایک': 1, 'دو': 2, 'تین': 3, 'چار': 4, 'پانچ': 5, 'چھ': 6, 'چھے': 6, 'سات': 7, 'آٹھ': 8, 'نو': 9, 'دس': 10,
  'گیارہ': 11, 'بارہ': 12, 'درجن': 12, 'پندرہ': 15, 'بیس': 20, 'پچیس': 25, 'تیس': 30, 'چالیس': 40, 'پچاس': 50, 'سو': 100,
}

// Words that only mean 2 when a product follows them
export const CONTEXT_TWO = new Set(['do', 'doh', 'to', 'too'])

// "aadha liter" / "half litre" -> 500ml
export const HALF = new Set(['half', 'aadha', 'adha', 'aada', 'آدھا', 'آدھی'])

// Words that join items in one command
export const SEPARATORS = new Set([',', 'and', 'aur', 'or', 'ore', 'اور', 'plus', 'phir', 'then', 'also', 'bhi', 'بھی', 'پھر', 'sath', 'saath'])

// Words that turn an item into a removal ("pepsi hatao", "remove bread")
export const REMOVE = new Set(['remove', 'delete', 'cancel', 'hatao', 'hata', 'hatado', 'hatain', 'hataen', 'nikalo', 'nikal', 'nikaal', 'nikaalo', 'kam', 'minus', 'ہٹاؤ', 'ہٹا', 'ہٹائیں', 'نکالو', 'نکال', 'نکالیں', 'کینسل', 'کم'])

// Filler words that carry no product meaning
export const FILLER = new Set([
  'i', 'we', 'you', 'add', 'added', 'put', 'give', 'get', 'sell', 'want', 'need', 'please', 'plz', 'pls', 'bill', 'cart', 'in', 'into', 'the', 'of', 'for', 'me', 'my', 'some', 'with', 'is', 'are', 'it', 'this', 'that',
  'pcs', 'pc', 'piece', 'pieces', 'unit', 'units', 'nos', 'qty', 'quantity', 'x', 'item', 'items', 'packet', 'packets', 'bottle', 'bottles', 'can', 'cans',
  'karo', 'kro', 'kar', 'kr', 'kardo', 'krdo', 'kardein', 'kardain', 'karein', 'karen', 'karna', 'kerdo', 'dedo', 'de', 'dein', 'dain', 'dena', 'dijiye', 'dijye', 'den',
  'mujhe', 'muje', 'mjhe', 'hamein', 'humein', 'chahiye', 'chahye', 'chaiye', 'chahie', 'chaheye', 'mein', 'main', 'mai', 'ma', 'ka', 'ki', 'ke', 'ko', 'se', 'wala', 'wali', 'wale',
  'daal', 'daalo', 'dal', 'dalo', 'likho', 'likh', 'adad', 'ada', 'ok', 'okay', 'acha', 'achha', 'bas', 'jee', 'ji', 'haan', 'han', 'yeh', 'ye', 'woh', 'wo',
  'شامل', 'کرو', 'کریں', 'کر', 'کردو', 'کردیں', 'دیں', 'دے', 'دیجیے', 'دیجئے', 'مجھے', 'ہمیں', 'چاہیے', 'چاہئے', 'بل', 'میں', 'کا', 'کی', 'کے', 'کو', 'سے', 'عدد', 'پیکٹ', 'ڈال', 'ڈالو', 'لکھو', 'والا', 'والی', 'بس', 'جی', 'یہ', 'وہ', 'ایڈ',
])

// Phrases replaced before tokenising (multi-word aliases)
export const PHRASES = [
  [/double ?roti/g, 'bread'],
  [/ڈبل ?روٹی/g, 'bread'],
  [/seven ?up|\b7 ?up\b/g, 'sevenup'],
  [/سیون ?اپ/g, 'sevenup'],
  [/coca ?cola/g, 'coke'],
  [/ice ?cream ?soda/g, 'icecreamsoda'],
  [/آئس ?کریم ?سوڈا/g, 'icecreamsoda'],
  [/burger ?bun/g, 'bun'],
  [/chicken ?nugget/g, 'nugget'],
  [/full ?cream/g, 'fullcream'],
  [/سن ?سلک/g, 'sunsilk'],
  [/سیف ?گارڈ/g, 'safeguard'],
  [/cold ?drink/g, 'soda'],
]

// Spoken word -> canonical token used in product names or tags
export const ALIASES = {
  // Products
  doodh: 'milk', dudh: 'milk', dood: 'milk', dhoodh: 'milk', 'دودھ': 'milk', mlk: 'milk', 'ملک': 'milk',
  bred: 'bread', braid: 'bread', brad: 'bread', 'بریڈ': 'bread',
  dahee: 'dahi', dahii: 'dahi', yogurt: 'dahi', yoghurt: 'dahi', curd: 'dahi', 'دہی': 'dahi',
  anda: 'egg', anday: 'egg', ande: 'egg', andey: 'egg', 'انڈے': 'egg', 'انڈا': 'egg', 'انڈہ': 'egg',
  makhan: 'butter', makkhan: 'butter', 'مکھن': 'butter', 'بٹر': 'butter',
  malai: 'cream', 'ملائی': 'cream', 'کریم': 'cream',
  chai: 'tea', chaye: 'tea', chae: 'tea', chaey: 'tea', patti: 'tea', pati: 'tea', 'چائے': 'tea', 'چاۓ': 'tea', 'پتی': 'tea',
  joos: 'juice', jooce: 'juice', jus: 'juice', 'جوس': 'juice',
  chip: 'chips', crisps: 'chips', 'چپس': 'chips',
  biskut: 'biscuit', biscut: 'biscuit', biskit: 'biscuit', cookie: 'biscuit', cookies: 'biscuit', 'بسکٹ': 'biscuit',
  sauce: 'ketchup', 'کیچپ': 'ketchup', 'ساس': 'ketchup',
  'جام': 'jam', 'جیم': 'jam',
  sabun: 'soap', saboon: 'soap', 'صابن': 'soap',
  'شیمپو': 'shampoo',
  parata: 'paratha', parontha: 'paratha', paratha: 'paratha', 'پراٹھا': 'paratha', 'پراٹھے': 'paratha',
  nugget: 'nugget', 'نگٹس': 'nugget',
  bun: 'bun', 'بن': 'bun',
  ras: 'rusk', 'رس': 'rusk', 'رسک': 'rusk',
  masaala: 'masala', 'مصالحہ': 'masala', 'مسالہ': 'masala',
  'بریانی': 'biryani', biriyani: 'biryani',
  pepsy: 'pepsi', pepsee: 'pepsi', pepci: 'pepsi', pepasi: 'pepsi', 'پیپسی': 'pepsi', 'پیپسى': 'pepsi',
  'سوڈا': 'soda', 'بوتل': 'soda',
  'کوک': 'coke',
  aam: 'mango', 'آم': 'mango', seb: 'apple', 'سیب': 'apple',
  'icecreamsoda': 'icecreamsoda',
  // Brands said in Urdu script
  'اولپرز': 'olper', 'اولپر': 'olper', olpers: 'olper', 'نیسلے': 'nestle', 'ڈان': 'dawn', 'شان': 'shan', 'نیشنل': 'national',
  'لیز': 'lay', lays: 'lay', 'کولسن': 'kolson', 'ٹپال': 'tapal', 'سیفگارڈ': 'safeguard',
  'پاکولا': 'pakola', 'شیزان': 'shezan', 'نورپور': 'nurpur', 'فروٹا': 'fruita', 'سوپر': 'sooper', 'مچلز': 'mitchell',
  // Size words
  bara: 'large', bari: 'large', bada: 'large', big: 'large', 'بڑا': 'large', 'بڑی': 'large',
  chota: 'small', choti: 'small', 'چھوٹا': 'small', 'چھوٹی': 'small',
}

// Extra search tags for products whose printed name does not contain the everyday word
export const TAGS = [
  [/tapal|lipton|danedar|supreme/, ['tea']],
  [/lay|slanty|chips|kurkure/, ['chips']],
  [/sooper|biscuit|peek freans|rio|prince|tuc/, ['biscuit']],
  [/fruita|juice|shezan|slice/, ['juice']],
  [/pakola|pepsi|sevenup|coke|sprite|fanta|mirinda|dew/, ['soda']],
  [/safeguard|lux|lifebuoy|soap/, ['soap']],
  [/egg/, ['anda']],
  [/bread|bun|rusk|paratha/, ['bakery']],
  [/dahi|yogurt/, ['yogurt']],
]

// Tokens too generic to identify a product on their own
export const WEAK = new Set(['large', 'small', 'family', 'pack', 'full', 'fullcream', 'plain', 'mixed', 'fruit', 'tray', 'vegetable', 'salted', 'bakery'])
