# QC Vault — move away from Replit

## Chosen stack

- **GitHub** — source control and the permanent home of the project.
- **Cloudflare Pages** — static frontend hosting and preview deployments.
- **Cloudflare Workers + D1** — planned API/database home once the existing Express/Postgres routes are ported and tested. Do not point production traffic at an incomplete worker.
- **GitHub Codespaces** — optional browser-based development environment. On a personal GitHub Free account, the included quota is 120 core-hours and 15 GB-month storage; stop Codespaces when finished to preserve quota.

Target running cost: **£0/month initially**, subject to Cloudflare/GitHub current free-plan limits and any external API provider charges.

## What has been made hosting-neutral

- Removed the Vite config's hard dependency on Replit runtime plugins and Replit-only environment variables.
- Vite now builds to `artifacts/qc-vault/dist/public` with a normal `/` base path.
- Added `wrangler.toml` for Cloudflare Pages project configuration.
- Kept the existing React shell, static QC Vault prototype, recommendation engine, and local browser storage untouched.

## Deploy the frontend on Cloudflare Pages

1. Create a GitHub repository named `qc-vault` and upload/push the contents of this project folder (the folder containing this file, not the outer ZIP).
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and connect the `qc-vault` repository.
3. Configure the build:
   - Framework preset: **None**
   - Build command: `corepack enable && corepack prepare pnpm@10.28.0 --activate && pnpm install --no-frozen-lockfile && pnpm --filter @workspace/qc-vault build`
   - Build output directory: `artifacts/qc-vault/dist/public`
   - Root directory: `/` (repository root)
4. Deploy. Cloudflare will provide a `*.pages.dev` address. Test it on iPhone Safari before connecting a custom domain.

## Qualit.ly live search on Pages

A server-side Cloudflare Pages Function now handles the existing live QC search route:

- Source file: `functions/api/qc/qualitly/search.js`
- Public endpoint: `/api/qc/qualitly/search`
- Required runtime secret: `QUALITLY_API_KEY`

The `functions` directory is at the repository root, which is the Pages project root for this deployment. Do not move it into `artifacts/qc-vault/public` or the generated `dist` directory. Pages discovers the function from the project source and deploys it alongside the static build.

To enable it, add `QUALITLY_API_KEY` under the Pages project's **Settings → Variables and Secrets** for Production, then trigger a new deployment. Add it to Preview only if preview builds should call the live provider. The secret is read through the function's server-side environment and never bundled into the frontend. Until configured, the endpoint returns a safe not-configured response and the UI links to Qualit.ly's public catalogue.

The separate Express API and PostgreSQL/Drizzle workspace are still not migrated to Workers/D1. This Pages Function only provides the standalone, read-only Qualit.ly search endpoint; it does not provide authentication, cross-device storage, push notifications or a general API/database replacement.

See [QUALITLY-CONNECTION.md](./QUALITLY-CONNECTION.md) for the exact setup and provider limits.

## Important: the general API backend is still a separate migration

The frontend is hosted as a static site. The existing Express API and PostgreSQL/Drizzle workspace are **not** automatically hosted by Pages. The standalone Qualit.ly search endpoint is now handled by the Pages Function described above, but this does not migrate the rest of the API or create a database.

Authentication, cross-device catalogue sync, push notifications and other database-backed services remain unavailable until the wider API and data model are ported and tested on Cloudflare Workers/D1 (or another suitable host). Never put `QUALITLY_API_KEY` in frontend variables or commit it to GitHub; add it only as a server-side Pages secret.

## Local / Codespaces development

From the repository root:

```bash
corepack enable
corepack prepare pnpm@10.28.0 --activate
pnpm install --no-frozen-lockfile
pnpm --filter @workspace/qc-vault dev
```

Open the forwarded port 5173 preview. Stop the Codespace when not actively using it.

## No paid services enabled

No paid hosting, add-ons, research credits, or API subscriptions have been enabled by this migration. Check the current provider dashboard limits before enabling any paid tier.

## Canonical app and production branch (28 Dec 2026)

- Production builds from `main`. Side-branch updates do not deploy until
  merged/uploaded to `main`.
- `/` and `/qc-vault` serve the identical canonical app
  (`artifacts/qc-vault/index.html` == `artifacts/qc-vault/public/qc-vault.html`,
  enforced by tests). Static assets (`qcv-enhancements.js`,
  `recommendation-engine.mjs`, `sources.html`, `manifest.webmanifest`,
  `_headers`, `robots.txt`, `favicon.svg`) live in
  `artifacts/qc-vault/public/` and are copied to the build output root.
- `functions/` stays at the repository root for the Qualit.ly Pages Function.
