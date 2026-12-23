# QC Vault implementation status — 23 December 2026

## Implemented in this build

- Replaced the React placeholder screen with the supplied functional mobile-first QC Vault app.
- Kept the existing product detail, QC gallery, saved items, local watchlist, CSV/Google Sheets import, JSON/CSV export, spreadsheet collections, outfits, finder, settings and shipping calculator features from the prototype.
- Connected the For You home feed to the tested recommendation engine, using saved-item feedback, QC coverage, freshness, popularity and diversity. Recommendation cards can display an explainable reason.
- Added a Qualit.ly search panel and a server-side API route. It uses the provider's documented search endpoint, filters to listings with QC, limits results to five, caches repeated searches for 60 seconds and throttles outbound requests.
- Kept provider API credentials server-side using `QUALITLY_API_KEY`; no key is included in the project.
- Removed the hard-coded USD-to-GBP conversion from the product cards. Source prices display in their recorded currency, or explicitly say the currency is unknown.
- Marked the 12 starter examples as sample data and removed their placeholder QC counts.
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
