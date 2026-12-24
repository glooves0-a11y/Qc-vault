# Qualit.ly live QC search connection

QC Vault includes a read-only server-side adapter for the documented Qualit.ly REST API.

## Cloudflare Pages deployment

The static frontend calls:

`GET /api/qc/qualitly/search?q=<query>&storefront=<weidian|taobao|1688>`

The route is implemented as a Cloudflare Pages Function at:

`functions/api/qc/qualitly/search.js`

Cloudflare Pages maps the file path to the API URL. The function runs on the server edge; the Qualit.ly key is never sent to the browser.

### Enable live search

1. Create a Qualit.ly account and generate an API key in its developer dashboard.
2. In Cloudflare, open **Workers & Pages** and select the **qc-vault** Pages project.
3. Open **Settings → Variables and Secrets**.
4. Add a secret named `QUALITLY_API_KEY` and paste the key as its value. Add it to the **Production** environment; add it to **Preview** too only if preview deployments should use the live provider.
5. Save the setting and redeploy the latest `qc-vault-modernisation` deployment, or trigger a new deployment after adding the secret.
6. Open QC Vault → Home → **Search live QC records**.

Until the secret is configured, the function safely returns `configured: false` and the app links to the public Qualit.ly catalogue. Do not paste the key into QC Vault, browser developer tools, chat, Git, a frontend `.env` file, or a client-side setting.

## What the Basic tier supports

The adapter calls the provider's `GET /products/search` endpoint with `has_qc=true` and a maximum of five results. It displays up to five provider-supplied QC preview thumbnails per result and links to the original Qualit.ly record. Successful searches are cached for 60 seconds and requests are throttled as a best-effort safeguard.

The Basic tier does **not** provide the full QC image-list endpoint. Preview thumbnails are not represented as complete galleries. QC Vault accepts preview images only from the provider's `cdn.qualit.ly` host.

## Safety and data provenance

The endpoint is read-only. It does not place orders, alter source listings, upload images, or certify authenticity. Returned provider URLs are validated before they are displayed. Provider errors and quota limits are surfaced as user-safe messages.

Live results are labelled `Qualit.ly`. Keep the provider's product URL, listing ID and record link attached when exporting or saving any result. QC images are third-party inspection evidence and are not an authenticity guarantee.

## Separate Node API

The repository also retains an Express implementation at `artifacts/api-server/src/routes/qualitly.ts` for a separately hosted Node API. The Cloudflare Pages Function is self-contained and does not require that Express service or a database.
