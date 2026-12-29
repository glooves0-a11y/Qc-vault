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

## Discovery integration (29 Dec 2026)

- Added a separate Discovery page (`#/discovery`, sidebar + mobile nav, home
  teaser) for researched legitimate products, kept apart from the 191-record
  QC-reference catalogue.
- `artifacts/qc-vault/public/discovery.json` (200 records at integration) is
  generated by `scripts/build-discovery.mjs` from the research dataset and
  lazy-fetched only when Discovery opens, with loading/error/retry/empty
  states. Search, category chips with counts, quality-evidence (A-D) filter,
  name/converted-price sorting, 48-at-a-time show-more, detail modal with
  materials/construction/colours/sizes/evidence/sources.
- Prices convert with the existing approximate Settings rates and show the
  original alongside; research date and confirm-before-buying copy included.
  No QC photos or ratings are claimed for Discovery records.
- Future batches: merge into `products.json`, run
  `node scripts/build-discovery.mjs`, commit the regenerated asset.
