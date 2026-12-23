# QC Vault — QC-source research and implementation notes

Research date: 23 December 2026

## Executive summary

QC images are not product catalogue images. They are warehouse inspection photos taken after a buyer's order reaches an agent. A useful QC Vault record must therefore preserve the exact source listing identity, source agent, inspection date/batch, image URL, and provenance. A product may have many QC sets from different buyers and agents; do not merge them into one indistinguishable image group or discard duplicates without recording the source relationship.

The lowest-cost integration path is a provider-adapter design. Start with public product/QC preview data and user-submitted listing URLs. Add paid full-image APIs only if the free limits prove insufficient. Do not scrape around Cloudflare, CAPTCHA, login walls, or undocumented private endpoints.

## Source findings

### Doppel.fit

- The requested domain is `https://doppel.fit`. Direct access from the current research browser was not available; the request failed before page content could be inspected. Search indexing describes it as a QC finder and product-discovery platform for QC photos from popular agents and ecommerce platforms.
- A search result for `doppelsfit.com` is a different domain and must not be treated as the canonical Doppel.fit website. Do not copy its content or use it as evidence of the real site's current feature set.
- A third-party listing describes the Doppel.fit bot commands `/find`, `/search`, `/raw`, and `/imgsearch`, but this is secondary evidence, not a verified current product specification.
- Action: obtain a permitted live browser session or user-provided screenshots/URLs for a proper feature-by-feature audit before reproducing any current page layout or behavior.

### JadeShip

- JadeShip's public extension page says the extension converts links on Reddit, Yupoo and supported agent pages, and adds product titles and QC-picture access. It is available for Chromium browsers and Firefox; the page says it is open source.
- The public GitHub repository README says QC pictures are obtained through `findqc.com`, while JadeShip supplies link conversion, supported-agent handling and page enrichment. It lists Weidian, Taobao, Tmall and 1688 plus many current and legacy agents.
- JadeShip's converter handles marketplace and agent URLs, including shortened links, and has a separately documented API. The API page lists item-details pricing at $3 per 1,000 requests. Therefore it is not a zero-cost bulk ingestion source.
- The extension repository is GPL-3.0. Study its behavior and reuse only if the project is prepared to comply with the licence; do not silently copy GPL code into a differently licensed closed-source application.

### Qualit.ly

- Public API documentation uses `https://backend.qualit.ly/api/v1`, Bearer-token authentication and listing identifiers for Weidian, Taobao and 1688.
- Basic/free tier limits documented: 30 requests/minute and 1,000/month. Product search returns at most 5 results on Basic; product lookup returns product metadata and up to 5 QC preview thumbnails.
- The complete QC image-list endpoint is marked Pro+. The public website separately advertises a free browsing tier (10 QC photos per item without an account, 20 with a free account) and paid tiers for complete access. Do not assume the free API tier grants the complete image archive.
- Best use: opt-in free API key stored only on the server; request metadata/previews; cache results; show the user when the provider's free quota is exhausted. Never expose a provider key in browser JavaScript.

### Other public QC discovery sources

- **QCRadar** publicly describes a catalogue of Weidian, Taobao and 1688 listings with QC histories from 13 agent warehouses, and a browser extension for desktop Chrome/Edge/Firefox. Its homepage currently advertises millions of items/photos and 30-agent shipping comparisons. These are provider claims and should be rechecked before quoting in the product UI. No public developer API was established in this review.
- **QC Photo Finder** says it accepts agent links and raw Taobao, Weidian and 1688 links, unwraps supported agent links, and groups photos by date. Its site describes a free, no-account search experience. No documented bulk API was established in this review.
- **FindQC** publicly exposes product discovery features including trending, sellers, karma, reviews, hauls, image search, spreadsheets, link conversion and a QC bot. JadeShip's README identifies FindQC as its QC-picture provider.
- **QCFinder.eu** describes public warehouse-photo archives, with source agent, date and optional parcel measurements where supplied.
- **Haul Helper**, **RepSheets**, **OnlyFinds** and **KoiPick** are additional public catalogue/finder surfaces worth evaluating for user-submitted links and curated product discovery. Their public pages are not proof of a permitted bulk API.

## Suggested QC Vault ingestion architecture

1. **URL resolver:** accept Taobao, Tmall, Weidian, 1688 and known agent URLs; normalise the URL and extract the native storefront/listing ID. Keep the original submitted URL as provenance.
2. **Provider adapters:** implement one adapter per provider. Each adapter declares supported input types, authentication requirements, free-tier limits, whether it returns metadata, previews or full images, and a source attribution URL.
3. **Canonical listing key:** `(storefront, listing_id)`. Do not use product title as the unique key.
4. **QC set and image records:** preserve provider, agent, source QC set/order reference (when public), captured date, original image URL, thumbnail URL, image dimensions (if known), and source page URL. Use content hashes to flag possible duplicates, not silently delete them.
5. **Image delivery:** render permitted remote image URLs in the QC Vault gallery with lazy loading and a full-screen viewer. Keep a visible “Open original source” link. Only proxy/cache images where the source terms permit it; otherwise hotlink to the original URL and respect access controls.
6. **Truth labels:** distinguish `QC photo`, `seller image`, `community upload`, and `unknown`. Default product authenticity to `unverified`; a QC photo is evidence of what arrived for a prior order, not proof that a branded product is genuine.
7. **Caching and quotas:** cache product metadata and preview URLs, deduplicate requests, use exponential backoff for 429s, and show provider coverage/last-checked timestamps. Do not repeatedly poll providers.
8. **Fallback:** if no provider returns a match, show “No public QC photos found for this exact listing yet” and let the user try a different seller listing or submit their own QC link.

## For You recommendation algorithm

A first deterministic ranking model is implemented in `artifacts/qc-vault/src/recommendation-engine.js`.

Signals:
- category, brand, style and preferred-agent fit;
- QC coverage (photo count, distinct sources and recency);
- listing freshness;
- lightly weighted community popularity (log-scaled to prevent viral products dominating);
- price preference when a user's limit is known;
- novelty and saved/liked/skipped feedback;
- diversity caps across categories and brands.

The model supports cold-start users, returns explainable reason labels, excludes blocked/unavailable products, and defaults authenticity to `unverified`. It is a ranking utility only; the current UI/API does not yet call it.

## Uploaded ZIP audit

The ZIP is a Replit-generated pnpm workspace with React/Vite frontend, Express API, PostgreSQL/Drizzle package and shared API packages. It is not yet a functioning QC Vault frontend:

- `artifacts/qc-vault/src/App.tsx` renders a placeholder saying “Replit Agent is building...”.
- The API currently exposes only `/api/healthz`.
- `lib/db/src/schema/index.ts` contains no application tables.
- The existing `qcv-enhancements.js` contains currency, location, manual FX-rate and shipping-calculator functionality, with a Node test file.
- The app package already has a test script; it has been expanded to run all `src/*.test.js` files.
- No provider API keys or database URL were included in the inspected source tree. Do not add secrets to the ZIP or Git history.

## Changes made in this working copy

- Added a dependency-free recommendation engine and five Node tests.
- The tests pass with `node --test src/recommendation-engine.test.js`.
- Added this research/architecture note.
- No live provider integration has been enabled: Qualit.ly needs a user API key, JadeShip item-details API is paid, and no free public bulk API was verified for the other finder sites.
- No frontend redesign has been claimed or applied yet. The uploaded frontend is still a placeholder, and the real Doppel.fit site could not be directly inspected through this browser session.

## Primary references

- Doppel.fit domain: https://doppel.fit/
- JadeShip extension: https://www.jadeship.com/tools/extension
- JadeShip converter: https://www.jadeship.com/converter
- JadeShip API: https://www.jadeship.com/creators/api
- JadeShip open-source extension: https://github.com/cachho/jadeship-browser-extension
- Qualit.ly API docs: https://qualit.ly/docs
- Qualit.ly about/provenance: https://qualit.ly/about
- QCRadar: https://qcradar.com/
- QC Photo Finder: https://qcphotofinder.com/
- FindQC: https://findqc.com/
- QCFinder: https://qcfinder.eu/
- Haul Helper: https://www.thehaulhelper.com/
- RepSheets: https://repsheets.net/
- OnlyFinds: https://onlyfinds.net/
- KoiPick: https://koipick.com/
