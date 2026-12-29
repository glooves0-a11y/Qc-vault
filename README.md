# QC Vault

Independent product discovery and QC evidence organiser for Weidian, Taobao
and 1688 listings: search the catalogue, inspect QC photo references, save a
shortlist, import spreadsheets, check marketplace links with QC Finder,
estimate shipping, and (optionally) search live QC records via Qualit.ly.

Live site: https://qc-vault.pages.dev/qc-vault

## Deploying (GitHub → Cloudflare Pages)

Production deploys from the GitHub repository's **`main`** branch. Updates
that only exist on side branches do not reach the live site — merge or upload
this project to `main` to deploy it.

1. Upload/push the **contents of this folder** to the root of the GitHub
   repository (`glooves0-a11y/Qc-vault`), on the `main` branch. The repo root
   must contain `package.json`, `artifacts/`, `functions/` and `wrangler.toml`
   directly — not a zip and not a nested `QC-Vault/` folder.
2. In Cloudflare Dashboard → **Workers & Pages → qc-vault → Settings →
   Builds**, confirm:
   - Production branch: `main`
   - Framework preset: **None**
   - Build command:
     `corepack enable && corepack prepare pnpm@10.28.0 --activate && pnpm install --no-frozen-lockfile && pnpm --filter @workspace/qc-vault build`
   - Build output directory: `artifacts/qc-vault/dist/public`
   - Root directory: `/` (repository root)
3. Deploy (pushing to `main` triggers a production build automatically).
4. Optional live search: add `QUALITLY_API_KEY` as a **secret** under
   **Settings → Variables and Secrets** (Production), then redeploy. The key
   is read only by the Pages Function in `functions/api/qc/qualitly/search.js`;
   never commit it or put it in frontend variables. See
   [QUALITLY-CONNECTION.md](./QUALITLY-CONNECTION.md).

`functions/` must stay at the repository root so Cloudflare Pages discovers
the `/api/qc/qualitly/search` endpoint. Do not move it into `public/` or the
build output.

## Canonical app rule (important)

There is **one** app, served identically at `/` and `/qc-vault`:

- `artifacts/qc-vault/index.html` and
  `artifacts/qc-vault/public/qc-vault.html` must stay **byte-identical**.
- `artifacts/qc-vault/src/qcv-enhancements.js` (shipping calculator,
  currency/settings) and `artifacts/qc-vault/public/qcv-enhancements.js`
  must stay identical; same for the recommendation engine
  (`src/recommendation-engine.js` / `public/recommendation-engine.mjs`).
- The light monochrome theme lives in `artifacts/qc-vault/src/qc-vault-theme.css`
  and is inlined into both HTML files; keep them in sync.

`node --test src/*.test.js` in `artifacts/qc-vault` enforces all of the above
and fails if the copies drift apart.

## Catalogue honesty

- The 12 sample/demo records with no QC references were removed on
  2026-12-29; every built-in record now has QC references (191 records).
- The records are unverified listings copied from public QC index
  pages (ImgQC / QCRadar / doppel-fit.cn snapshots). Prices and QC counts are
  source snapshots, not guarantees of stock, quality or authenticity.
- Saved items, imports, outfits, watchlists, preferences and shipping
  calculations are stored in the visitor's browser (`qcv2-*` localStorage
  keys; legacy `qcv-saved` / `qcv-imported` data is migrated on load).
  There is no account system, hosted database or cross-device sync yet.

## Local development

```bash
corepack enable
corepack prepare pnpm@10.28.0 --activate
pnpm install --no-frozen-lockfile
pnpm --filter @workspace/qc-vault dev
```

Tests (no install needed):

```bash
cd artifacts/qc-vault
node --test src/*.test.js
```

## Project layout

- `artifacts/qc-vault/` — the website (canonical HTML app + static assets in
  `public/`).
- `functions/` — Cloudflare Pages Function for Qualit.ly live search.
- `artifacts/api-server/`, `lib/` — retained Express/Postgres workspace; not
  hosted by Pages and not required for the static site or the Pages Function.
- `CLOUDFLARE-MIGRATION.md`, `IMPLEMENTATION-STATUS.md`,
  `QUALITLY-CONNECTION.md` — deployment and status notes.

## Discovery (researched products)

The Discovery page (`#/discovery`) lists researched legitimate, original and
unbranded products with a quality-evidence classification (A independently
verified, B partially supported, C seller-provided, D no evidence). It is
separate from the QC-photo catalogue and claims no QC photographs or ratings.
Data lazy-loads from `artifacts/qc-vault/public/discovery.json`.

To add a new research batch: merge it into the research dataset
(`~/workspace/qc-vault-products/products.json`), then regenerate the site
asset and commit it:

```sh
node scripts/build-discovery.mjs
```

The page count is read from the generated asset, so it stays honest as the
dataset grows toward 10,000 records.
