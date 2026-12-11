# FreshStock: product plan

## 1. The problem

Small grocery shops (kiryana stores, general stores, bakeries, small marts) lose money on stock that expires on the shelf. Expiry dates are printed on the packs, but nobody writes them down anywhere. Shopkeepers usually find out a product has expired when a customer complains or during a monthly clean-out, by which point it can only be thrown away.

Perishables such as milk, yogurt, bread, cream and eggs have the shortest shelf life and the thinnest margins, so every expired batch eats directly into profit.

## 2. Who it is for

| Segment | Pain | What they need |
| --- | --- | --- |
| Kiryana and general store owners (primary) | Lose stock to expiry every week, no time for paperwork | A phone app that is faster than a notebook |
| Small marts and bakeries | Several staff and many SKUs, nobody owns expiry | Shared alerts, reports, supplier returns |
| Distributors (later) | Take back expired stock, which costs them too | Earlier returns, cleaner data |

## 3. The solution

An inventory app built around one question: *what do I need to do today so nothing expires on my shelf?*

1. **Record expiry dates** when a delivery arrives: scan the barcode, check the date on the pack, save.
2. **Find near-expiry products**: every item shows a date stamp (Today, Tomorrow, 3 days…) and the Home screen shows the rupee value at risk this week.
3. **Suggest discounts automatically**: the closer to expiry, the deeper the markdown (50% on the last day, 35% the day before, 25% within 3 days, 10% within a week). Prices round to Rs 5 so they are easy to write on a sticker.
4. **Send alerts**: expired, expiring today or tomorrow, supplier return window closing, low stock.
5. **Supplier returns**: many dairy and bakery distributors take back unsold stock until shortly before expiry. FreshStock reminds the shopkeeper while that is still possible.
6. **Share deals on WhatsApp** with regular customers in one tap.
7. **Reports**: rupees recovered by discounts and returns compared with rupees written off, month by month.

## 4. Business model

Monthly subscription, payable through JazzCash, Easypaisa or bank card.

| Plan | Price | For |
| --- | --- | --- |
| Starter | Free | Up to 50 products, in-app alerts, scanning. The free tier is how shops start using it. |
| Dukaan | Rs 1,499 / month | A single store: unlimited products, discount suggestions, WhatsApp summary, deal sharing, return reminders |
| Superstore | Rs 4,999 / month | Marts and small chains: 3 branches, 5 staff logins, PDF reports, priority support |

Yearly billing gives 2 months free.

**Why a shop would pay:** if a store writes off even Rs 5,000 a month in expired goods and FreshStock recovers a third of that, the Dukaan plan pays for itself.

Later revenue streams: anonymised expiry and waste data for distributors and FMCG brands, and referral fees from distributors whose returns get cheaper.

## 5. Prototype scope (what is built)

| Screen | What it shows |
| --- | --- |
| Welcome | Shop setup, loads 22 sample products |
| Home | Stock at risk this week, counts of expired and near-expiry items, the expiry runway chart, an Act today list, month summary |
| Stock | Search, expiry filters, category filter, every item with its date stamp |
| Add stock | Barcode scanning (real camera on Android Chrome, demo scan elsewhere), quick expiry chips, form validation |
| Product | Expiry, prices, value at cost, suggested discount with recover vs lose, record a sale, return to supplier, write off |
| Deals | All suggested markdowns, apply one or all, share on WhatsApp |
| Alerts | Expired, urgent, near-expiry, return window and low-stock alerts |
| Reports | Recovered, returned, written off, waste rate, 6-month chart, risk by category |
| Plans | The three subscription tiers |
| Settings | Language (English or Urdu, right to left), voice language, alert windows, daily WhatsApp summary, reset demo |
| Talk2Bill | Voice billing in English, Roman Urdu and Urdu; typed commands, search and barcode; asks when a product is unclear; refuses expired stock; bill discount; cash/JazzCash/Easypaisa/card recorded; confirm; stock deducted oldest batch first |
| Receipt and Sales | Receipt with print, image and WhatsApp; sales history; Home shows today's sales and profit |
| Reports, Sales tab | Revenue, gross profit, margin, average bill, 7-day chart, best sellers, reorder suggestions, slow movers, payment split |

Technical notes: React + Vite. Billing logic is plain JavaScript in `src/billing/` with unit tests. Voice uses the browser's Web Speech API (no API keys). Data is saved on the device (localStorage), so the prototype works with no server and no login. It installs to the home screen like an app (PWA) and works offline.

## 6. Roadmap after the prototype

1. **Pilot**: 10 shops in one area for 4 weeks. Measure rupees written off before vs after.
2. **Backend and accounts**: cloud sync, multiple staff per shop (Supabase or Firebase free tier).
3. **Voice entry** for the expiry date when adding stock (voice billing is already built).
4. **Real WhatsApp summaries** through the WhatsApp Business API.
5. **Distributor dashboard**: see returns coming, plan pick-ups.
6. **Udhaar / khata**: customer credit on bills, and customer purchase history.
7. **Real payments and thermal printing**: JazzCash/Easypaisa merchant integration, Bluetooth receipt printers.

## 7. How success is measured

- Waste rate: written off ÷ (written off + recovered + returned)
- Rupees recovered per shop per month
- Weekly active shops, free-to-paid conversion
- Pilot target: cut written-off value by 40% in 4 weeks
