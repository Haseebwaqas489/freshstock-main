# Talk2Bill: voice billing inside FreshStock

Talk2Bill is the billing counter of FreshStock. The shopkeeper says what the customer is buying, checks the bill, confirms, and FreshStock deducts the stock, records the sale and prints or shares a receipt. It uses the same products, batches and expiry dates as the rest of the app. It is not a separate application.

Open it from the green microphone button in the middle of the bottom bar, or **New bill** on Home.

## What works today

| Area | What it does |
| --- | --- |
| Voice | Tap the mic, speak, tap again or pause to stop. Live transcript while listening. English, Roman Urdu and Urdu script. |
| Understanding | Reads quantities and products from one sentence: “Do Pepsi, teen bread aur aik milk add karo” gives 2 × Pepsi, 3 × bread, 1 × milk. Works with or without “aur”, commas, digits or number words, quantity before or after the product, and pack sizes (“250ml milk”, “aik liter doodh”). |
| Removing | “Pepsi hatao”, “remove 2 bread”, “ek bread kam karo”. |
| Matching | Finds products in your FreshStock stock by name, brand, Urdu or Roman Urdu word (doodh, anday, chai, double roti, دودھ, انڈے…) and survives small typos (pepsy). |
| Unclear words | If a word fits several products (“juice”, “masala”, “cold drink”) it asks which one instead of guessing. |
| Unavailable stock | Expired products are refused with a reason. Sold-out products are named. If you ask for more than is on the shelf it adds what is there and tells you. Unknown words are shown with a Search button. |
| Typing and search | The same box searches products as you type and runs a full command on Enter, so the app is usable without a microphone. |
| Barcode | Scan button adds a product by barcode (real camera on Android Chrome, demo scan elsewhere). |
| Bill | Change quantities (capped at stock), remove lines, clear the bill. Each line shows the price, any expiry markdown, the date stamp of the batch being sold and stock left. |
| Sell first | Products already marked down for expiry are shown as one-tap chips above the bill. |
| Totals | Price before markdowns, expiry markdowns, subtotal, an optional bill discount in % or rupees, total. |
| Confirm | Review sheet with the lines, payment method (cash, JazzCash, Easypaisa, card), cash received and change, and how many units and batches will leave stock. |
| Stock update | On confirm, stock is deducted batch by batch, oldest expiry first. Expired batches are never sold. Stock is checked again at the moment of confirmation. |
| Receipt | Receipt number, shop, lines, markdowns, discount, total, payment, “you saved”. Print (receipt only, 80 mm friendly), save as PNG image, or send on WhatsApp (optionally to the customer’s number). |
| Records | Every bill goes into the sales ledger. Sales history (today, 7 days, 30 days) and any old receipt can be reopened and reprinted. |
| Reports | Sales tab: revenue, gross profit and margin, bills, average bill, 7-day chart, best sellers, reorder suggestions, slow movers, payment split. The original waste report is unchanged under the Waste tab. |
| Home | **New bill** and **Add stock** quick actions, and today’s sales with profit and yesterday’s total. |
| Languages | Every new screen is in English and Urdu with right-to-left layout. The voice language is chosen separately (English/Roman Urdu or Urdu). |

### How it connects to existing FreshStock data

* There is one store (`src/store.jsx`) and one list of stock items. Talk2Bill reads it and the `checkout` action changes it. Nothing is copied.
* In FreshStock each stock row is a **batch** with its own expiry date. Talk2Bill groups batches with the same name into one product and sells from the batch closest to expiry first (FEFO), which is exactly what an expiry-focused shop wants.
* Expiry markdowns set on the Product or Deals screens are the price Talk2Bill charges. A line that spans a marked-down batch and a full-price batch is priced part by part.
* Each batch sold also writes the same `sold`/`recovered` event the old “Record a sale” button wrote, so the waste report’s “Recovered by discounts” still counts markdown sales.
* Alerts are calculated from stock on every render, so expiry and low-stock alerts are correct straight after a sale.
* The old one-product sale on the Product screen still works and now also appears in the sales ledger.

Worked example (also an automated test): with Pepsi 20, Milk 15, Bread 10 in stock, selling 2 Pepsi, 1 Milk and 3 Bread leaves 18, 14 and 7.

### Existing shops keep their data

The data is still saved under the same browser key. A shop saved by the older version is upgraded once on first load: all its products, sales, events and settings are kept, the three new demo drinks (Pepsi, 7Up, Shezan Mango Juice) are added if missing, and the sales ledger starts. **Settings → Reset sample stock** restores the full demo.

## Speech recognition: choice and limits

Talk2Bill uses the browser’s built-in **Web Speech API** (`SpeechRecognition`). It adds no dependency, needs no API key, and nothing secret sits in the frontend.

| | |
| --- | --- |
| Works in | Chrome and Edge on Android and desktop, Safari on iPhone/iPad (iOS 14.5+) and Mac. |
| Does not work in | Firefox and some in-app browsers. The mic button is disabled with an explanation; typing, search and scanning still work. |
| Needs | An https page (GitHub Pages, Netlify and Vercel are fine; localhost is allowed) and microphone permission. If permission is blocked the app says how to allow it. |
| Internet | Chrome sends the audio to Google’s speech service, so voice needs a connection even though the rest of FreshStock works offline. The app says so if the network fails. |
| Languages | “English / Roman Urdu” uses `en-IN`, which handles South Asian English and mixed Urdu-English speech well and returns Latin text that the parser reads as Roman Urdu. “Urdu” uses `ur-PK` and returns Urdu script, which the parser also reads. There is no dedicated “Roman Urdu” recognition language in any browser. |
| Accuracy | Brand names are usually heard correctly in `en-IN`; generic Urdu words (doodh, anday) are more reliable in `ur-PK`. The app asks for up to three alternatives from the recogniser and picks the one that matches the most products. |
| Privacy | Audio goes to the browser vendor’s speech service (Google for Chrome, Apple for Safari) under their terms. FreshStock does not store audio. |

To teach the parser new words (a new brand, a local name for a product), add them to `src/billing/vocab.js`. No code change is needed.

## Code map

```
src/billing/
  text.js         normalising English, Roman Urdu and Urdu text, sizes, fuzzy matching
  vocab.js        number words, filler words, aliases, product tags (edit this to add words)
  parser.js       sentence -> [{ qty, terms, intent }]
  catalog.js      batches -> products, matching, FEFO allocation, pricing, totals, sale record
  analytics.js    sales stats, daily series, best sellers, slow movers, reorder suggestions
  seedSales.js    two weeks of sample bills for the demo shop
  useSpeech.js    React hook around the Web Speech API (permissions, errors, alternatives)
  billing.test.js unit tests (npm test)
src/screens/Bill.jsx       Talk2Bill screen
src/screens/Sale.jsx       receipt after checkout and from history
src/screens/Sales.jsx      sales history
src/components/Receipt.jsx receipt, print, image, WhatsApp text
src/components/Scanner.jsx barcode scanner shared by Add stock and Talk2Bill
```

Business logic lives in `src/billing/` as plain functions with no React, so it is unit tested and could run on a server later unchanged.

## Testing done

* `npm test`: 21 unit tests for the parser (Roman Urdu, Urdu script, digits, sizes, removal), matching (aliases, typos, ambiguity, expired), FEFO allocation, the brief’s 20/15/10 example, stock refusal, discounts and analytics.
* Browser run in Chrome at phone (390 × 844), tablet (820 × 1180) and laptop (1440 × 900) sizes, English and Urdu, with the speech API simulated: voice command, ambiguous choice, expired and unknown items, manual search, removal by command, quantity cap at stock, bill discount, cash change, checkout, exact stock deduction including oldest-batch-first, sales record, receipt image download, print view, Home and Reports after the sale, alerts after the sale, Product screen sale, Deals markdown pricing in the bill, Add stock then bill the new product, Urdu voice in `ur-PK`, JazzCash checkout, and upgrading data saved by the previous version. 49 of 49 checks passed with no console errors.
* `npm run build` succeeds.

Real speech was not tested in that browser run (a headless browser has no microphone). Try it on a phone in Chrome with the deployed https link.

## What needs a backend for production

These are **not** built. The prototype keeps everything on one device in `localStorage`, and nothing in the app claims otherwise.

| Need | Why | Suggested approach |
| --- | --- | --- |
| Accounts and cloud sync | Data lives in one browser; clearing it or changing phone loses it, and two counters cannot share stock. | Postgres (Supabase or Firebase) with shop, product, batch, sale and sale_line tables; row-level security per shop; the app syncs and keeps working offline with a local queue. |
| Safe stock deduction across devices | Two phones selling the last item at once. | Do checkout as one server transaction that re-runs the same FEFO allocation (`buildSale` in `catalog.js` can move to the server as is) and rejects if stock changed. |
| Staff logins and permissions | Owner vs cashier (cashier cannot edit prices, delete bills or see profit). | Roles on the user record, enforced in the database policies, not only in the UI. |
| Better Urdu speech and offline voice | Browser speech needs internet and varies by browser. | A server endpoint that sends audio to Google Cloud Speech-to-Text (`ur-PK`, `en-IN`) or a hosted Whisper model; the API key stays on the server. The parser stays the same. |
| Real digital payments | JazzCash, Easypaisa and card are only recorded as the payment method today. | Merchant integration through the providers’ APIs or a payment gateway, with server-side callbacks to mark a bill paid. |
| Receipts by SMS or WhatsApp automatically | Today the shopkeeper taps Send and WhatsApp opens. | WhatsApp Business API or SMS gateway from the server. |
| Thermal printer | Today Print uses the browser print dialog. | Bluetooth ESC/POS printing through a small native wrapper or a print server. |
| Tax-compliant invoices | Larger stores may need FBR-integrated invoices. | FBR POS integration on the server. |

## Recommended next features (not built)

* **Udhaar / khata (customer credit)**: most kiryana stores sell on credit; add a customer to a bill and track what they owe.
* **Customer purchase history** linked to that khata.
* **Purchase orders to suppliers** generated from the reorder suggestions.
* **Returns and refunds** on a past receipt that put stock back.
* **Day close / cash drawer** summary for the owner at night.
