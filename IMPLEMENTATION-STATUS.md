# QC Vault implementation status — 23 December 2026

## Implemented in this build

- Replaced the React placeholder screen with the supplied functional mobile-first QC Vault app.
- Kept the existing product detail, QC gallery, saved items, local watchlist, CSV/Google Sheets import, JSON/CSV export, spreadsheet collections, outfits, finder, settings and shipping calculator features from the prototype.
- Connected the For You home feed to the tested recommendation engine, using saved-item feedback, QC coverage, freshness, popularity and diversity. Recommendation cards can display an explainable reason.
- Added a Qualit.ly search panel and a server-side API route. It uses the provider's documented search endpoint, filters to listings with QC, limits results to five, caches repeated searches for 60 seconds and throttles outbound requests.
- Kept provider API credentials server-side using `QUALITLY_API_KEY`; no key is included in the project.
- Removed the hard-coded USD-to-GBP conversion from the product cards. Source prices display in their recorded currency, or explicitly say the currency is unknown.
- Marked the 12 starter examples as sample data and removed their placeholder QC counts. (Superseded 2026-12-29: those 12 sample/demo no-QC records were removed from the built-in catalogue, leaving 191 records, all with QC references. User saved/imported local data is untouched.)
- Marked 42 metadata-only rows transcribed from `doppel-fit.cn` as unverified, with USD source currency and explicit source-page links. They have no QC photos or seller listing URLs in this snapshot. The domain is not asserted to be affiliated with `doppel.fit`.

## Verification performed

- All five inline JavaScript blocks in the static app pass `node --check`.
- `recommendation-engine.mjs` passes `node --check`.
- 15 automated tests pass across the recommendation engine and QC Vault enhancements.

## Not yet activated or verified

- The live Qualit.ly integration requires an administrator to add a free API key as the `QUALITLY_API_KEY` secret for the API server. Without it, the app directs users to the public Qualit.ly catalogue.
- The API server route has been added to the existing Express router but a full pnpm workspace build was not run in this environment.
- No full QC photo gallery has been imported from a paid provider endpoint. Basic-tier search returns previews only; full galleries are plan-gated by Qualit.ly.
- There is no hosted database, authentication, cross-device sync or push-notification service wired up yet. Existing saves/imports remain browser-local.
- The Replit account connector did not return a QC Vault app that can be edited directly, so this is an updated project archive rather than a live change to the user's Replit workspace.


## Next build pass — mobile and desktop UX polish (23 Dec 2026)

Updated the actual `public/qc-vault.html` application used by the React iframe entry point:
- Improved desktop/tablet/mobile catalogue grid breakpoints and content width.
- Added sticky translucent header treatment and iOS safe-area handling.
- Increased touch target sizing and input sizing for iOS Safari.
- Improved QC gallery image framing, metadata cards and product image containment.
- Added visible keyboard focus treatment and reduced-motion support.
- Added `/` keyboard shortcut to focus global search when the hero is visible.
- Kept the existing data model and localStorage keys intact; no user data schema was changed.

Still pending API credentials: Qualit.ly live catalogue search requires `QUALITLY_API_KEY` as a server-side secret. No new genuine product listings or QC photos are claimed in this pass.

## Update — 24 December 2026

### Functional and data-safety improvements

- Normalised route handling so `/qc-vault.html` and static-host deep links resolve to a visible page; invalid routes fall back to Home before visibility is changed.
- Added page-level rendering recovery messages instead of failing silently.
- Restored the For You feed to use the recommendation engine when loaded, deriving category, brand and style preferences from locally saved products. Recommendations remain separate from authenticity or quality claims.
- Normalised saved-product and watchlist IDs so imports containing numeric IDs can still match string-based browser storage.
- Separated locally attached QC image URLs from external source-reported QC reference counts.
- Added all QC image types to the add-image form, dynamic gallery size options, and a confirmed action to remove a local image reference without deleting the hosted image.
- CSV exports now include product metadata and actual QC image URLs. CSV imports recognise exported IDs and matching source URLs to skip repeat imports.
- Added merge-based JSON backup restore. Imported data can be merged without replacing existing product IDs, saved items, galleries, collections or outfits.
- Removing imported products now also cleans dependent local saved items, watchlists, QC images, collection memberships and outfit references.

### Cloudflare live QC search

- Added a Cloudflare Pages Function at `functions/api/qc/qualitly/search.js`, mapping to `/api/qc/qualitly/search`.
- The function reads `QUALITLY_API_KEY` only from the server-side Pages environment; it does not expose the key to the browser.
- Added request validation, provider error handling, preview-image host validation, short-lived caching and best-effort request throttling.
- Updated setup documentation. Live search remains in safe “not configured” mode until the administrator adds `QUALITLY_API_KEY` as a Cloudflare Pages secret and the new deployment is active.

### Verification boundaries

- A read-only desktop browser session on 24 December 2026 passed the homepage, all 14 tested navigation targets, search, product-to-QC-gallery navigation and refresh/deep-link behaviour. This session happened **before** the latest CSV, gallery-management and Pages Function changes.
- The latest static app's four classic inline scripts pass JavaScript syntax parsing; the ES module script was not executed by that classic-script check.
- The Pages Function was parsed and its short-query, invalid-storefront and missing-secret responses were exercised with mocked request/response objects. The live provider call, Cloudflare deployment and secret-backed response have not yet been tested.
- No full workspace build or automated package test run is claimed for this update. No dedicated iPhone viewport test has been completed.
- The catalogue's genuine product/QC data has not been bulk-enriched or replaced with invented images. Source-reported QC counts remain distinct from actual image URLs stored locally.

## Final deployment check — 24 December 2026

- The latest deployed site was checked in a second read-only desktop browser session after the CSV, backup-restore, QC-gallery and Pages Function changes.
- Homepage rendering passed.
- Import page exposed CSV import/export, JSON export, merge-based JSON restore, and public Google Sheets import controls.
- QC gallery displayed all expected image-type filters. Remove-reference controls were correctly absent when the tested galleries contained zero local image URLs.
- Settings data-management controls rendered.
- The live Qualit.ly search returned the expected `configured: false` response and linked to the provider's public catalogue.
- No user data was changed during browser QA.
- The Pages Function's successful-response mapping was also exercised with a mocked provider response: only HTTPS preview URLs from `cdn.qualit.ly` were retained, and the API key was not included in the returned payload.
- A real provider-key request has not been tested because no `QUALITLY_API_KEY` secret has been configured. Dedicated iPhone-width testing and a full pnpm workspace build remain outstanding.


## Update — 28 December 2026 (canonical app + light monochrome)

Base: `qc-vault-liquid-glass` branch (the most complete code: expanded
catalogue, home shelves, repeat-safe CSV import, JSON backup restore,
`sources.html`, and the Qualit.ly Cloudflare Pages Function), plus the
typography (DM Sans / Space Grotesk / Poppins) and sidebar navigation from
`restore-cloudflare-project`, rebuilt inside the functional app. The
dark/liquid-glass colours were replaced with the user-selected light
monochrome theme. **Not deployed yet** — production (`main`) still needs this
project merged/uploaded; see README deploy steps.

- One canonical app: `index.html` and `public/qc-vault.html` are now
  byte-identical and both include recommendations, the Qualit.ly panel,
  provenance labelling, and the shipping calculator / currency settings
  (`public/qcv-enhancements.js`, kept in sync with the `src/` copy).
  Automated tests fail if the copies drift apart again.
- Removed the hidden legacy UI, redesign layer and their scripts/styles
  (including the example "30% Coupon & $500 Bonus" promo and unverified
  seller-directory counts). Only the catalogue data the app needs is kept.
  Canonical HTML is ~271 KB, down from ~314 KB on the liquid-glass branch,
  despite adding the shipping/settings features.
- Legacy browser data is preserved: `qcv-saved` ids merge into `qcv2-saved`,
  and `qcv-imported` products load alongside `qcv2-imported`.
- Accessibility: labelled filter/search controls, save buttons with
  `aria-label`/`aria-pressed`, keyboard-operable product titles, modal
  `role="dialog"` with focus trap/Escape/focus restore, lazy/async images.
- Meta/platform: light `theme-color`, description, Open Graph/Twitter tags,
  canonical URL, manifest with icon, `public/_headers` security headers
  (no CSP, so inline scripts keep working; `/api/*` is no-store/noindex).
- Repo hygiene: removed the nested migration zip, the obsolete unpack
  workflow and committed `*.tsbuildinfo` files; `.gitignore` covers them.

Still pending: `QUALITLY_API_KEY` must be added as a Cloudflare Pages secret
for live search (never committed); no backend/auth/database or cross-device
sync; the Express API workspace remains unhosted.

## Update — 28 December 2026 (quality pass, not yet deployed)

- QC Sources page removed entirely (`public/sources.html` deleted, all links
  removed; old `#/sources` links land on Home).
- Reference-style layout: slim white sidebar with thin line icons, Explore
  categories with Show more/less, Tools, Notifications/Settings/Help at the
  bottom; centred wordmark + rounded search pill hero (single hero); clean
  product cards (bold converted price + source price, seller, QC count,
  image fallback placeholder). Pill navigation removed.
- Hamburger works: desktop collapse to icon rail (persisted), mobile drawer
  with overlay, Escape and focus handling.
- Notifications: new bell icon with unread badge; real local activity log
  (saves, imports, outfits, watchlist) plus watchlist; no fake notifications.
- Settings: 14 display currencies, delivery preferences, editable
  approximate exchange rates with reset; prices convert immediately
  everywhere (no more "GBP unavailable").
- Liquid-glass treatment: frosted translucent sidebar/top bar/search/cards
  over a soft monochrome gradient, with solid fallbacks and
  prefers-reduced-transparency / reduced-motion support.
- Shipping calculator: simple agent-first flow with 27 agents verified
  operating in Dec 2026 checks (closed agents such as Pandabuy, Wegobuy,
  Mulebuy, Hoobuy, CNFans, ACBuy, AllChinaBuy and Hagobuy excluded;
  status-checked note shown in the calculator),
  editable per-agent rate presets saved locally, instant total + breakdown.
  Presets are labelled editable estimates, not live/official pricing.


## Overnight quality pass (29 Dec 2026)

- Catalogue: category chips, most-QC-references sort, result counts with
  aria-live, empty state with clear-filters that recovers in place.
- Product: breadcrumbs, related products (distinct names), watch and
  share/copy-link actions, recently-viewed shelf on Home, saved-count badge.
- Guide/Help: agent/QC/shipping/currency guidance, QC checklist, FAQ accordion.
- SEO/PWA/perf: per-route title/description/OG/Twitter meta, sitemap.xml,
  robots sitemap reference, manifest categories/lang, image dimensions and
  qcradar preconnect.
- Verified: 44/44 tests, Vite production build (sitemap in output), 24/24 jsdom DOM smoke checks against the built app.
- The 300-seller directory page was removed at the user's request
  (29 Dec 2026): Sellers nav/route, directory UI and `sellers.json`
  deleted; `#/sellers` now lands on Home. Catalogue seller names stay.

## Discovery removal (29 Dec 2026)

- The Discovery section added earlier the same day was removed at the user's
  request: `#/discovery` page/route, sidebar + mobile nav, home teaser,
  route metadata, sitemap entry, Discovery CSS and enhancements code deleted.
- `artifacts/qc-vault/public/discovery.json` and
  `scripts/build-discovery.mjs` deleted locally (repo deletions handled by
  the deploying agent). Old `#/discovery` links land on Home, like
  `#/sources` and `#/sellers`.
- The QC catalogue (all with QC references, no-QC samples removed) and all
  other features are unchanged by the Discovery removal.
- 2026-12-29: 60 QC-backed Taobao clothing items (IDs 1001–1060) from
  Reddit/QC-site research batch QCV-0301–QCV-0400 added to the main
  catalogue (251 records total); 40 no-QC batch items remain dataset-only.

- 2026-12-29: Batch QCV-0601–QCV-0700 reviewed for the catalogue; only
  1 QC-photograph-backed Taobao item added (ID 1099, Camo Workwear
  Shorts, 12 QC photos; 290 records total). The batch's other
  QC-backed Taobao item (Insoboyz letter-print jogging pants) was
  logo-flagged and skipped, as were all 1688/Weidian-labelled and
  no-QC records.

- 2026-12-29: Batch QCV-0701–QCV-0800 reviewed for the catalogue; only
  2 QC-photograph-backed Taobao items added (IDs 1100–1101, Union Kingdom
  slim-fit T-shirt, 67 QC photos, and Union Kingdom heavyweight hoodie,
  66 QC photos; 292 records total). The batch's other QC-backed Taobao
  item (classic polo) was logo-flagged (pony-embroidery check) and
  skipped, as were all 1688/Weidian-labelled and no-QC records.

- 2026-12-29: Batch QCV-0801–QCV-0900 reviewed for the catalogue; 0 items
  added (292 records total, unchanged). None of the batch's 29
  QC-photograph-backed records was Taobao — 17 were Weidian-labelled and
  12 were 1688-labelled — and the other 71 records had no qc_photographs,
  so all 100 remain dataset-only under the same mapping rules.

- 2026-12-29: Batch QCV-0901–QCV-1000 reviewed for the catalogue; 0 items
  added (292 records total, unchanged). None of the batch's 20
  QC-photograph-backed records was Taobao — 17 were 1688-labelled and
  3 were Weidian-labelled — and the other 80 records had no
  qc_photographs, so all 100 remain dataset-only under the same mapping
  rules.

- 2026-12-29: Batch QCV-1101–QCV-1200 reviewed for the catalogue; 15
  QC-photograph-backed Taobao items added (IDs 1102–1116; 307 records
  total), including Never Part Fashion House skateboard jeans, Kuyiou
  pleated wide-leg pants, a 68-QC-photo minimalist hooded sweatshirt and
  ImgQC knitwear/polo items. Skipped: 36 QC-backed 1688/Weidian-labelled
  records, 44 records with no qc_photographs, and 5 logo-flagged Taobao
  records (logo/trademark/label checks) under the same mapping rules.

- 2026-12-29: Batch QCV-1201–QCV-1300 reviewed for the catalogue; 14
  QC-photograph-backed Taobao items added (IDs 1117–1130; 321 records
  total), including 2359 Timestore bamboo-embroidered wide-leg jeans,
  Derschutz/Derschutze cherry-blossom jeans, Xanvas pleated wide-leg
  trousers and a 54-QC-photo TOPX polo. Skipped: 32 QC-backed
  1688/Weidian-labelled records, 50 records with no qc_photographs, and
  4 logo-flagged Taobao records (lettering/artwork checks) under the same
  mapping rules.

- 2026-12-29: Batch QCV-1301–QCV-1400 reviewed for the catalogue; 11
  QC-photograph-backed Taobao items added (IDs 1131–1141; 332 records
  total), including Noemosen cracked-texture micro-flared jeans, AA
  Lolita organza petticoat skirt, Yibuyi ramie harem pants and a
  50-QC-photo oversized crew-neck tee. Skipped: 44 QC-backed
  1688/Weidian-labelled records, 42 records with no qc_photographs, and
  3 logo-flagged Taobao records (print/patch/branding checks) under the
  same mapping rules.

- 2026-12-29: Batch QCV-1401–QCV-1500 reviewed for the catalogue; 5
  QC-photograph-backed Taobao items added (IDs 1142–1146; 337 records
  total), including Linmusen water-repellent cargo hiking pants, STORIES
  detachable wide-leg cargo work pants and a double-knit hoodie/sweatpants
  tracksuit set. Skipped: 47 QC-backed 1688/Weidian-labelled records and
  48 records with no qc_photographs; no logo-flagged records among the
  QC-backed Taobao items, under the same mapping rules.

- 2026-12-29: Batch QCV-1501–QCV-1600 reviewed for the catalogue; 15
  QC-photograph-backed Taobao items added (IDs 1147–1161; 352 records
  total), including American Retro washed wide-leg jeans, Cultum
  double-pleat trousers, a champagne one-shoulder mermaid evening dress
  and an IDLT 320g striped drop-shoulder tee. Skipped: 27 QC-backed
  1688/Weidian-labelled records, 54 records with no qc_photographs, and
  4 logo-flagged Taobao records (patch/design/branding/logo checks)
  under the same mapping rules.

- 2026-12-29: Batch QCV-2001–QCV-2100 reviewed for the catalogue; 6
  QC-photograph-backed Taobao items added (IDs 1188–1193; 384 records
  total), including high-waisted yoga leggings, Woodpecker wedding suit
  set, CULTUM French linen Windsor-collar shirt and a black evening
  dress. Skipped: 25 QC-backed 1688/Weidian-labelled records, 62 records
  with no qc_photographs, and 7 logo-flagged (verify no brand logo/copy)
  Taobao records, under the same mapping rules.

- 2026-12-29: Batch QCV-2101–QCV-2200 reviewed for the catalogue; 1
  QC-photograph-backed Taobao item added (ID 1194; 385 records total),
  men's elastic-drawstring knitted five-point sports shorts with 80 QC
  photos stated. Skipped: 25 QC-backed 1688/Weidian-labelled records, 72
  records with no qc_photographs, and 2 logo-flagged ('trendy brand'
  logo-check) Taobao records, under the same mapping rules.

- 2026-12-29: Batch QCV-2201–QCV-2300 reviewed for the catalogue; 2
  QC-photograph-backed Taobao items added (IDs 1195–1196; 387 records
  total): loose wide-leg all-cotton floor-length jeans and a women's
  high-neck cape sweater two-piece set. Skipped: 15 QC-backed
  1688/Weidian-labelled records, 82 records with no qc_photographs, and
  1 logo-flagged ('ins Trendy Brand' logo-check) Taobao record, under
  the same mapping rules.

- 2026-12-29: Batch QCV-2301–QCV-2400 reviewed for the catalogue; 3
  QC-photograph-backed Taobao items added (IDs 1197–1199; 390 records
  total): double-sided zipper hooded sweatshirt jacket, organic/pure
  cotton hooded sweatshirt and a black/gray beanie. Skipped: 42
  QC-backed 1688-labelled records, 50 records with no qc_photographs
  evidence, and 5 logo-flagged (logo-risk/branding-check) Taobao
  records, under the same mapping rules.

- 2026-12-29: Batch QCV-2401–QCV-2500 reviewed for the catalogue; 8
  QC-photograph-backed Taobao items added (IDs 1200–1207; 398 records
  total), including Etheria 540g cotton hoodie, Single-Stitched 380g
  sweatshirt, Union Kingdom 240g boxy cropped tee and a splatter-ink
  zip-collar hoodie. Skipped: 47 QC-backed 1688/Weidian-labelled
  records (36 1688, 11 Weidian) and 45 records with no qc_photographs;
  no logo-flagged records among the QC-backed Taobao items, under the
  same mapping rules.

- 2026-12-29: Batch QCV-2501–QCV-2600 reviewed for the catalogue; 7
  QC-photograph-backed Taobao items added (IDs 1208–1214; 405 records
  total), including IDLT waffle-knit Henley-collar long-sleeve tee, 600g
  fleece-lined sweatshirt, GTAL G02 280g tee, women's waterproof raincoat
  (8 QC) and burgundy petite/maternity evening gown (4 QC). Skipped: 30
  QC-backed 1688/Weidian-labelled records (26 1688, 4 Weidian), 2
  QC-backed non-Taobao records and 61 records with no qc_photographs; no
  logo-flagged records among the QC-backed Taobao items, under the same
  mapping rules.

- 2026-12-29: Batch QCV-2601–QCV-2700 reviewed for the catalogue; 3
  QC-photograph-backed Taobao items added (IDs 1215–1217; 408 records
  total): Califans cleanfit base tee and IDLT cooling-cotton 260g Sorona
  tee (exact QC photo sets) and a 400g pure-cotton terry hooded
  pullover. Skipped: 27 QC-backed 1688/Weidian-labelled records
  (25 1688, 2 Weidian), 3 QC-backed non-Taobao records, 64 records with
  no qc_photographs, and 3 logo-flagged (verify no logo/branding /
  verify plain/no logo) Taobao records, under the same mapping rules.

- 2026-12-29: Batch QCV-2701–QCV-2800 reviewed for the catalogue; 5
  QC-photograph-backed Taobao items added (IDs 1218–1222; 413 records
  total): two men's training/mesh shorts, a Japanese-style Henry-collar
  cotton base shirt, Fm double-layer waffle-knit long-sleeve shirt
  (exact QC photo) and a dark red Henry sweatshirt. Skipped: 35
  QC-backed 1688/Weidian-labelled records (23 1688, 12 Weidian), 6
  QC-backed platform-unverified records, 41 records with no
  qc_photographs, and 13 logo/print-flagged (verify no
  logo/branding/print-originality before publishing) Taobao records,
  under the same mapping rules.

- 2026-12-29: Batch QCV-2801–QCV-2900 reviewed for the catalogue; 0
  items added (413 records total, IDs still ending at 1222). Of the 100
  records, 50 have qc_photographs: 25 QC-backed 1688/Weidian-labelled
  records (23 1688, 2 Weidian) skipped, and all 25 QC-backed Taobao
  records carry a logo/print verify-before-publishing flag (verify no
  logo/graphic copy, embroidery-motif originality, Championship/Fog
  branding checks) and were skipped under the same rule as prior
  batches, including the Union Kingdom/IDLT blank hoodies and tees;
  the remaining 50 records have no qc_photographs. If generic-flag
  Taobao items are approved for inclusion, this batch alone would add
  up to 25 records.

- 2026-12-29: Batch QCV-2901–QCV-3000 reviewed for the catalogue; 0
  items added (413 records total, IDs still ending at 1222). Of the 100
  records, 51 have qc_photographs: 27 QC-backed 1688/Weidian-labelled
  records (23 1688, 4 Weidian) skipped, and all 24 QC-backed Taobao
  records carry a logo/print verify-before-publishing flag (generic
  verify no logo/graphic copy, plus Erd lettering, slogan-print and
  Fog Style coded-brand checks) and were skipped under the same rule
  as prior batches pending the user's generic-flag decision; the
  remaining 49 records have no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to
  24 records.

- 2026-12-29: Batch QCV-3001–QCV-3100 reviewed for the catalogue; 0
  items added (413 records total, IDs still ending at 1222). Of the 100
  records, 51 have qc_photographs: 35 QC-backed 1688/Weidian-labelled
  records (27 1688, 8 Weidian) and 4 QC-backed platform-unverified
  FindQC records skipped, and all 12 QC-backed Taobao records carry a
  logo/print verify-before-publishing flag (generic verify no
  logo/graphic copy on the IDLT tees and canvas jacket, plus Saint
  Alexander lettering, Kaslead designer-copy, embroidery-logo, Richbro
  trucker arcuate/tab, Cabinet 399 branded-tartan, Madwitch
  hardware-logo, Number One Player archive-designer and UPF50+ jacket
  On Running similars checks) and were skipped under the same rule as
  prior batches pending the user's generic-flag decision; the remaining
  49 records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 12 records.

- 2026-12-29: Batch QCV-3101–QCV-3200 reviewed for the catalogue; 0
  items added (413 records total, IDs still ending at 1222). Of the 100
  records, 64 have qc_photographs: 50 QC-backed 1688/Weidian-labelled
  records (38 1688, 12 Weidian) and 9 QC-backed platform-unverified
  FindQC records skipped, and all 5 QC-backed Taobao records carry a
  logo/print verify-before-publishing flag (coded-brand seller jeans,
  generic verify logo/graphic copy on the Art Fashion and Jhyq tees,
  and floral/printed-dress print-originality FLAGs) and were skipped
  under the same rule as prior batches pending the user's generic-flag
  decision; the remaining 36 records have no qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 5 records.

- 2026-12-29: Batch QCV-3201–QCV-3300 reviewed for the catalogue; 2
  QC-backed Taobao items added (IDs 1223–1224, 415 records total). Of
  the 100 records, 43 have qc_photographs: 26 QC-backed
  1688/Weidian-labelled records (21 1688, 5 Weidian) and 3
  platform-unverified FindQC records skipped; of 14 QC-backed Taobao
  records, 12 carry a logo/print verify-before-publishing flag
  (generic verify logo/graphic copy on the hoodies/sweaters,
  butterfly-motif and embroidery-logo checks) and were skipped under
  the same rule as prior batches pending the user's generic-flag
  decision, while the 2 added suspender dresses carry only
  colour-mismatch flags (title mint green/pink vs black QC), noted in
  their descriptions; the remaining 57 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 12 more records.

- 2026-12-29: Batch QCV-3301–QCV-3400 reviewed for the catalogue; 6
  QC-backed Taobao items added (IDs 1225–1230, 421 records total). Of
  the 100 records, 68 have qc_photographs: 45 QC-backed
  1688/Weidian-labelled records (35 1688, 10 Weidian) and 2
  platform-unverified FindQC records skipped; of 21 QC-backed Taobao
  records, 15 carry a logo/print verify-before-publishing flag
  (generic verify no logo/graphic copy, skull/butterfly print,
  designer/named-brand and pony-embroidery checks) and were skipped
  under the same rule as prior batches pending the user's generic-flag
  decision, while the 6 added jumpsuits/dresses carry no logo/print
  flag; the remaining 32 records have no qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 15 more records.

- 2026-12-29: Batch QCV-3401–QCV-3500 reviewed for the catalogue; 0
  QC-backed Taobao items added (421 records total, IDs still end at
  1230). Of the 100 records, 68 have qc_photographs: 47 QC-backed
  1688/Weidian-labelled records (35 1688, 12 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic verify patch/hardware/branding/logo checks, embroidery/
  stripe placement checks, named-brand authorisation FLAGs on the
  Etheria cardigan and Protocol Index Detroit jacket, and logo/patch
  and stripe/logo FLAGs on the work jacket and striped shorts) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 32 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 21 more records.

- 2026-12-29: Batch QCV-3501–QCV-3600 reviewed for the catalogue; 3
  QC-backed Taobao items added (IDs 1231–1233, 424 records total):
  French retro puff-sleeve white linen long dress, women's cotton-linen
  vest tank top and shorts two-piece set, and women's solid-colour
  hooded pullover and straight-leg pants set. Of the 100 records, 72
  have qc_photographs: 46 QC-backed 1688/Weidian-labelled records
  (29 1688, 17 Weidian) and 2 platform-unverified FindQC records
  skipped; of 24 QC-backed Taobao records, 21 carry a logo/print
  verify-before-publishing flag (generic FLAG verify logo/print/patch/
  hardware branding, chest-branding/embossed-motif/pony-embroidery,
  named-brand authorisation and print-originality checks, plus the
  blazer-button hardware check) and were skipped under the same rule
  as prior batches pending the user's generic-flag decision, while the
  3 added dress/sets carry no logo/print flag; the remaining 28
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 21 more
  records.

- 2026-12-29: Batch QCV-3601–QCV-3700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 71 have qc_photographs: 50 QC-backed
  1688/Weidian-labelled records (31 1688, 19 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims; lace/checkered/embroidery print-originality FLAGs;
  logo-labelled QC shots on two dresses; buttons/hardware checks;
  named-maker authorisation FLAGs on the Boyue vest and Bmc Nofaith
  parka; Chanel-style tweed interlocking-logo button check) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 29 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 21 more records.

- 2026-12-29: Batch QCV-3701–QCV-3800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 94 have qc_photographs: 69 QC-backed
  1688/Weidian-labelled records (52 1688, 17 Weidian) and 1
  platform-unverified FindQC record skipped; all 24 QC-backed Taobao
  records carry a logo/print verify-before-publishing flag (generic
  FLAG verify logo/print/patch/hardware/label branding and fibre
  claims; hardware, plaid/print, rhinestone-embellishment, lace and
  wave-point print-originality FLAGs; pony-logo-heavy half-zip pool
  and Weidong branding checks) and were skipped under the same rule
  as prior batches pending the user's generic-flag decision; the
  remaining 6 records have no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to
  24 more records.

- 2026-12-29: Batch QCV-3801–QCV-3900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 92 have qc_photographs: 67 QC-backed
  1688/Weidian-labelled records (54 1688, 13 Weidian) skipped; all 25
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims; embroidery/lace/floral print-originality FLAGs;
  LAOSHU, Sei Jauiq, Tmor and Wrels label/branding checks;
  designer-copy and trendy-brand logo checks) and were skipped under
  the same rule as prior batches pending the user's generic-flag
  decision; the remaining 8 records have no qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 25 more records.

- 2026-12-29: Batch QCV-3901–QCV-4000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 36 QC-backed
  1688/Weidian-labelled records (22 1688, 14 Weidian) and 6
  platform-unverified records skipped; all 32 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims;
  print/lettering/embroidery originality FLAGs; Trendy Brand, Fm, Ve2
  and Tabbic branding checks; Polo pony-logo and gift-box branding
  checks) and were skipped under the same rule as prior batches pending
  the user's generic-flag decision; the remaining 26 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 32 more records.

- 2026-12-29: Batch QCV-4001–QCV-4100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 86 have qc_photographs: 57 QC-backed
  1688/Weidian-labelled records (42 1688, 15 Weidian) and 3
  platform-unverified records skipped; all 26 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims;
  heart-motif designer-logo, Colehenr/Cabinet/Pusumede named-brand,
  lace/print-originality, coded-style-number and hardware checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 14 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 26 more records.

- 2026-12-29: Batch QCV-4101–QCV-4200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 71 have qc_photographs: 39 QC-backed
  1688/Weidian-labelled records (33 1688, 6 Weidian) and 9
  platform-unverified records skipped; all 23 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, incl. the
  Idlt Silhouette 400g sweatshirt, striped long-sleeve tee and
  large-size long dress exact-QC items) and were skipped under the
  same rule as prior batches pending the user's generic-flag decision;
  the remaining 29 records have no qc_photographs. If generic-flag
  Taobao items are approved for inclusion, this batch alone would add
  up to 23 more records.

- 2026-12-29: Batch QCV-4201–QCV-4300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 88 have qc_photographs: 41 QC-backed
  1688/Weidian-labelled records (24 1688, 17 Weidian) and 17
  platform-unverified records skipped; all 30 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims; pig-motif,
  floral-print, embellishment and swimwear logo/print FLAGs) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 12 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 30 more records.

- 2026-12-29: Batch QCV-4301–QCV-4400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 66 have qc_photographs: 31 QC-backed
  1688/Weidian-labelled records (18 1688, 13 Weidian) and 1
  platform-unverified record skipped; all 34 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims;
  embroidered-logo, LAOSHU, Cabinet/No Faith Studios named-brand,
  alpaca/fur fibre and swimwear stripe-originality checks) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 34 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 34 more records.

- 2026-12-29: Batch QCV-4401–QCV-4500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 78 have qc_photographs: 43 QC-backed
  1688/Weidian-labelled records (37 1688, 6 Weidian) skipped; all 35
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, some also coded-brand/replica risk) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 22 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 35 more records.

- 2026-12-29: Batch QCV-4501–QCV-4600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 80 have qc_photographs: 61 QC-backed
  1688/Weidian-labelled records (46 1688, 15 Weidian) and 6
  platform-unverified records skipped; all 13 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, some also
  designer-copy/coded-brand risk) and were skipped under the same rule
  as prior batches pending the user's generic-flag decision; the
  remaining 20 records have no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to 13
  more records.

- 2026-12-29: Batch QCV-4601–QCV-4700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 88 have qc_photographs: 71 QC-backed
  1688/Weidian-labelled records (48 1688, 23 Weidian) skipped; all 17
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 12
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 17 more
  records.

- 2026-12-29: Batch QCV-4701–QCV-4800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 68 have qc_photographs: 43 QC-backed
  1688/Weidian-labelled records (36 1688, 7 Weidian) skipped; all 25
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, some also named-outfit/designer-wording checks)
  and were skipped under the same rule as prior batches pending the
  user's generic-flag decision; the remaining 32 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 25 more records.

- 2026-12-29: Batch QCV-4801–QCV-4900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 48 QC-backed
  1688/Weidian-labelled records (34 1688, 14 Weidian) skipped; all 26
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 26
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 26 more
  records.

- 2026-12-29: Batch QCV-4901–QCV-5000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 64 have qc_photographs: 48 QC-backed
  1688/Weidian-labelled records (32 1688, 16 Weidian) skipped; all 16
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 36
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 16 more
  records.

- 2026-12-29: Batch QCV-5001–QCV-5100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 50 QC-backed
  1688/Weidian-labelled records (42 1688, 8 Weidian) skipped; all 24
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 26
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 24 more
  records.

- 2026-12-29: Batch QCV-5101–QCV-5200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 72 have qc_photographs: 48 QC-backed
  1688/Weidian-labelled records (40 1688, 8 Weidian) skipped; all 24
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 28
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 24 more
  records.

- 2026-12-29: Batch QCV-5201–QCV-5300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 93 have qc_photographs: 52 QC-backed
  1688/Weidian-labelled records (40 1688, 12 Weidian) and 9
  platform-unverified records skipped; all 32 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 7 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 32 more records.

- 2026-12-29: Batch QCV-5301–QCV-5400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 95 have qc_photographs: 51 QC-backed
  1688/Weidian-labelled records (41 1688, 10 Weidian) and 12
  platform-unverified records skipped; all 32 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 5 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 32 more records.

- 2026-12-29: Batch QCV-5401–QCV-5500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 93 have qc_photographs: 47 QC-backed
  1688/Weidian-labelled records (33 1688, 14 Weidian) and 29
  platform-unverified records skipped; all 17 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 7 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 17 more records.

- 2026-12-29: Batch QCV-5501–QCV-5600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 91 have qc_photographs: 44 QC-backed
  1688/Weidian-labelled records (31 1688, 13 Weidian) and 23
  platform-unverified records skipped; all 24 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 9 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 24 more records.

- 2026-12-29: Batch QCV-5601–QCV-5700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 84 have qc_photographs: 56 QC-backed
  1688/Weidian-labelled records (46 1688, 10 Weidian) and 5
  platform-unverified records skipped; all 23 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 16 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 23 more records.

- 2026-12-29: Batch QCV-5701–QCV-5800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 90 have qc_photographs: 56 QC-backed
  1688/Weidian-labelled records (42 1688, 14 Weidian) skipped; all 34
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 10
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 34 more
  records.

- 2026-12-29: Batch QCV-5801–QCV-5900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 90 have qc_photographs: 61 QC-backed
  1688/Weidian-labelled records (37 1688, 24 Weidian) skipped; all 29
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 10
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 29 more
  records.

- 2026-12-29: Batch QCV-5901–QCV-6000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 91 have qc_photographs: 73 QC-backed
  1688/Weidian-labelled records (51 1688, 22 Weidian) skipped; all 18
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 9
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 18 more
  records.

- 2026-12-29: Batch QCV-6001–QCV-6100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 64 have qc_photographs: 42 QC-backed
  1688/Weidian-labelled records (27 1688, 15 Weidian) skipped; all 22
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 36
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 22 more
  records.

- 2026-12-29: Batch QCV-6101–QCV-6200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 55 QC-backed
  1688/Weidian-labelled records (46 1688, 9 Weidian) skipped; all 19
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 26
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 19 more
  records.

- 2026-12-29: Batch QCV-6201–QCV-6300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 94 have qc_photographs: 66 QC-backed
  1688/Weidian-labelled records (45 1688, 21 Weidian) skipped; all 28
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 6
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 28 more
  records.

- 2026-12-30: Batch QCV-6301–QCV-6400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 86 have qc_photographs: 59 QC-backed
  1688/Weidian-labelled records (29 1688, 30 Weidian) skipped; all 27
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 14
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 27 more
  records.

- 2026-12-30: Batch QCV-6401–QCV-6500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 87 have qc_photographs: 57 QC-backed
  1688/Weidian-labelled records (47 1688, 10 Weidian) skipped; all 30
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 13
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 30 more
  records.

- 2026-12-30: Batch QCV-6501–QCV-6600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 49 QC-backed
  1688/Weidian-labelled records (35 1688, 14 Weidian) skipped; all 25
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 26
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 25 more
  records.

- 2026-12-30: Batch QCV-6601–QCV-6700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 86 have qc_photographs: 62 QC-backed
  1688/Weidian-labelled records (40 1688, 22 Weidian) skipped; all 24
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 14
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 24 more
  records.

- 2026-12-30: Batch QCV-6701–QCV-6800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 98 have qc_photographs: 77 QC-backed
  1688/Weidian-labelled records (49 1688, 28 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 2
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 21 more
  records.

- 2026-12-30: Batch QCV-6801–QCV-6900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 73 have qc_photographs: 53 QC-backed
  1688/Weidian-labelled records (41 1688, 12 Weidian) skipped; all 20
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 27
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 20 more
  records.

- 2026-12-30: Batch QCV-6901–QCV-7000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 77 have qc_photographs: 50 QC-backed
  1688/Weidian-labelled records (41 1688, 9 Weidian) skipped; all 27
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 23
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 27 more
  records.

- 2026-12-30: Batch QCV-7001–QCV-7100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 86 have qc_photographs: 63 QC-backed
  1688/Weidian-labelled records (46 1688, 17 Weidian) and 1 QC-backed
  platform-unverified record skipped; all 22 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 14 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 22 more records.

- 2026-12-30: Batch QCV-7101–QCV-7200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 93 have qc_photographs: 62 QC-backed
  1688/Weidian-labelled records (45 1688, 17 Weidian) and 3 QC-backed
  platform-unverified records skipped; all 28 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, or a
  specific logo/print/patch/lettering check) and were skipped under the
  same rule as prior batches pending the user's generic-flag decision;
  the remaining 7 records have no qc_photographs. If generic-flag
  Taobao items are approved for inclusion, this batch alone would add
  up to 28 more records.

- 2026-12-30: Batch QCV-7201–QCV-7300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 82 have qc_photographs: 52 QC-backed
  1688/Weidian-labelled records (41 1688, 11 Weidian) and 9 QC-backed
  platform-unverified records skipped; all 21 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, in some
  cases with lettering/pattern checks) and were skipped under the same
  rule as prior batches pending the user's generic-flag decision; the
  remaining 18 records have no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to 21
  more records.

- 2026-12-30: Batch QCV-7301–QCV-7400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 81 have qc_photographs: 50 QC-backed
  1688/Weidian-labelled records (40 1688, 10 Weidian) and 12 QC-backed
  platform-unverified records skipped; all 19 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 19 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 19 more records.

- 2026-12-30: Batch QCV-7401–QCV-7500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 54 have qc_photographs: 23 QC-backed
  1688/Weidian-labelled records (15 1688, 8 Weidian) and 20 QC-backed
  platform-unverified records skipped; all 11 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 46 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 11 more records.

- 2026-12-30: Batch QCV-7501–QCV-7600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 56 have qc_photographs: 36 QC-backed
  1688/Weidian-labelled records (30 1688, 6 Weidian) and 1 QC-backed
  platform-unverified record skipped; all 19 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims) and were
  skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 44 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 19 more records.

- 2026-12-30: Batch QCV-7601–QCV-7700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 72 have qc_photographs: 51 QC-backed
  1688/Weidian-labelled records (42 1688, 9 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with pattern/lettering checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 28 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 21 more records.

- 2026-12-30: Batch QCV-7701–QCV-7800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 70 have qc_photographs: 51 QC-backed
  1688/Weidian-labelled records (42 1688, 9 Weidian) skipped; all 19
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern/hardware
  checks) and were skipped under the same rule as prior batches pending
  the user's generic-flag decision; the remaining 30 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 19 more records.

- 2026-12-30: Batch QCV-7801–QCV-7900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 85 have qc_photographs: 50 QC-backed
  1688/Weidian-labelled records (42 1688, 8 Weidian) skipped; all 35
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 15
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 35 more
  records.

- 2026-12-30: Batch QCV-7901–QCV-8000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 93 have qc_photographs: 66 QC-backed
  1688/Weidian-labelled records (53 1688, 13 Weidian) skipped; all 27
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with print/pattern/lettering checks)
  and were skipped under the same rule as prior batches pending the
  user's generic-flag decision; the remaining 7 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 27 more records.

- 2026-12-30: Batch QCV-8001–QCV-8100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 75 have qc_photographs: 62 QC-backed
  1688/Weidian-labelled records (46 1688, 16 Weidian) skipped; all 13
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 25
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 13 more
  records.

- 2026-12-30: Batch QCV-8101–QCV-8200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 74 have qc_photographs: 48 QC-backed
  1688/Weidian-labelled records (37 1688, 11 Weidian) skipped; all 26
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 26 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 26 more records.

- 2026-12-30: Batch QCV-8201–QCV-8300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 99 have qc_photographs: 63 QC-backed
  1688/Weidian-labelled records (53 1688, 10 Weidian) and 1 QC-backed
  platform-unverified record skipped; all 35 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, in some
  cases with lettering/pattern checks) and were skipped under the same
  rule as prior batches pending the user's generic-flag decision; the
  remaining 1 record has no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to 35
  more records.

- 2026-12-30: Batch QCV-8301–QCV-8400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 65 QC-backed
  1688/Weidian-labelled records (59 1688, 6 Weidian) skipped; all 35
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; no records lack
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 35 more records.

- 2026-12-30: Batch QCV-8401–QCV-8500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 78 have qc_photographs: 55 QC-backed
  1688/Weidian-labelled records (45 1688, 10 Weidian) skipped; all 23
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 22
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 23 more
  records.

- 2026-12-30: Batch QCV-8501–QCV-8600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 90 have qc_photographs: 65 QC-backed
  1688/Weidian-labelled records (52 1688, 13 Weidian) skipped; all 25
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 10
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 25 more
  records.

- 2026-12-30: Batch QCV-8601–QCV-8700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 65 QC-backed
  1688/Weidian-labelled records (56 1688, 9 Weidian) skipped; all 35
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; no records lack qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 35 more records.

- 2026-12-30: Batch QCV-8701–QCV-8800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 70 QC-backed
  1688/Weidian-labelled records (44 1688, 26 Weidian) skipped; all 30
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; no records lack
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 30 more records.

- 2026-12-30: Batch QCV-8801–QCV-8900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 55 QC-backed
  1688/Weidian-labelled records (49 1688, 6 Weidian) skipped; all 45
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; no records lack qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 45 more records.

- 2026-12-30: Batch QCV-8901–QCV-9000 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 64 QC-backed
  1688/Weidian-labelled records (51 1688, 13 Weidian) skipped; all 36
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; no records lack qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 36 more records.

- 2026-12-30: Batch QCV-9001–QCV-9100 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). All 100 records have qc_photographs: 72 QC-backed
  1688/Weidian-labelled records (59 1688, 13 Weidian) skipped; all 28
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; no records lack qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 28 more records.

- 2026-12-30: Batch QCV-9101–QCV-9200 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 81 have qc_photographs: 63 QC-backed
  1688/Weidian-labelled records (55 1688, 8 Weidian) and 1
  platform-unverified record skipped; all 17 QC-backed Taobao records
  carry a logo/print verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, in some
  cases with lettering/pattern checks) and were skipped under the same
  rule as prior batches pending the user's generic-flag decision; the
  remaining 19 records have no qc_photographs. If generic-flag Taobao
  items are approved for inclusion, this batch alone would add up to 17
  more records.

- 2026-12-30: Batch QCV-9201–QCV-9300 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 80 have qc_photographs: 59 QC-backed
  1688/Weidian-labelled records (40 1688, 19 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 20 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 21 more records.

- 2026-12-30: Batch QCV-9301–QCV-9400 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 63 have qc_photographs: 39 QC-backed
  1688/Weidian-labelled records (35 1688, 4 Weidian) skipped; all 24
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims) and were skipped under the same rule as prior
  batches pending the user's generic-flag decision; the remaining 37
  records have no qc_photographs. If generic-flag Taobao items are
  approved for inclusion, this batch alone would add up to 24 more
  records.

- 2026-12-30: Batch QCV-9401–QCV-9500 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 75 have qc_photographs: 58 QC-backed
  1688/Weidian-labelled records (42 1688, 16 Weidian) skipped; all 17
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 25 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 17 more records.

- 2026-12-30: Batch QCV-9501–QCV-9600 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 76 have qc_photographs: 53 QC-backed
  1688/Weidian-labelled records (46 1688, 7 Weidian) skipped; all 23
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern/embroidery
  checks) and were skipped under the same rule as prior batches pending
  the user's generic-flag decision; the remaining 24 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 23 more records.

- 2026-12-30: Batch QCV-9601–QCV-9700 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 60 have qc_photographs: 43 QC-backed
  1688/Weidian-labelled records (31 1688, 12 Weidian) skipped; all 17
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with lettering/pattern checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 40 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 17 more records.

- 2026-12-30: Batch QCV-9701–QCV-9800 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 91 have qc_photographs: 75 QC-backed
  1688/Weidian-labelled records (60 1688, 15 Weidian) skipped; all 16
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with print/pattern/patch checks) and
  were skipped under the same rule as prior batches pending the user's
  generic-flag decision; the remaining 9 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 16 more records.

- 2026-12-30: Batch QCV-9801–QCV-9900 reviewed for the catalogue; 0
  QC-backed Taobao items added (424 records total, IDs still end at
  1233). Of the 100 records, 62 have qc_photographs: 41 QC-backed
  1688/Weidian-labelled records (33 1688, 8 Weidian) skipped; all 21
  QC-backed Taobao records carry a logo/print verify-before-publishing
  flag (generic FLAG verify logo/print/patch/hardware/label branding
  and fibre claims, in some cases with print/pattern/hardware checks)
  and were skipped under the same rule as prior batches pending the
  user's generic-flag decision; the remaining 38 records have no
  qc_photographs. If generic-flag Taobao items are approved for
  inclusion, this batch alone would add up to 21 more records.

- 2026-12-30: FINAL Batch QCV-9901–QCV-10000 reviewed for the
  catalogue; 0 QC-backed Taobao items added (424 records total, IDs
  still end at 1233). Of the 100 records, 72 have qc_photographs: 43
  QC-backed 1688/Weidian-labelled records (34 1688, 9 Weidian)
  skipped; all 29 QC-backed Taobao records carry a logo/print
  verify-before-publishing flag (generic FLAG verify
  logo/print/patch/hardware/label branding and fibre claims, in some
  cases with print/pattern/hardware checks) and were skipped under
  the same rule as prior batches pending the user's generic-flag
  decision; the remaining 28 records have no qc_photographs. If
  generic-flag Taobao items are approved for inclusion, this batch
  alone would add up to 29 more records.

- 2026-12-30: 1688 + Weidian backfill (user approved adding 1688/Weidian
  QC items; generic-flag items NOT approved). From the full
  10,000-product dataset, 377 QC-backed clothing items added locally
  (IDs 1234-1610; 319 1688, 58 Weidian; catalogue 424 -> 801).
  Skipped: 3,582 generic-FLAG plus 442 other logo/print-flagged
  1688/Weidian records, 3,037 clothing with no QC evidence, 1,999
  Taobao (already reviewed), 292 platform-unverified, 253
  non-clothing, 17 duplicates vs existing catalogue/within backfill,
  1 with no price. Platform determined as in prior per-batch reviews
  (explicit Platform= label, else FindQC/ImgQC URL or image host:
  ibank/cbu01=1688, geilicdn=Weidian); platform filter already
  supported 1688/Weidian, no UI change needed. Canonical copies
  byte-identical, tests 47/47. Not pushed/deployed.
