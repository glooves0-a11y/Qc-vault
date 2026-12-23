# Qualit.ly live QC search connection

QC Vault now includes an optional server-side adapter for the documented Qualit.ly REST API.

## Enable it

1. Create a free Qualit.ly account and generate an API key in its developer dashboard.
2. Add the key to the API server's Replit Secrets / environment as `QUALITLY_API_KEY`.
3. Restart the API server and open QC Vault → Home → **Search live QC records**.

Do not paste the API key into the browser, commit it to Git, or add it to the frontend `.env` file.

## What the free tier supports

The adapter calls the documented `GET /products/search` endpoint with `has_qc=true` and a maximum of five results. It displays up to five QC preview thumbnails per result and links to the original Qualit.ly record. It caches identical searches for 60 seconds and throttles outbound requests below the documented Basic-tier limit.

The Basic tier does **not** provide the full QC image-list endpoint. Full galleries require a higher plan, so QC Vault does not pretend that the preview thumbnails are a complete gallery. The integration returns only provider-supplied preview image URLs from `cdn.qualit.ly`.

## API routes

- `GET /api/qc/qualitly/search?q=<query>&storefront=<weidian|taobao|1688>`

The route is read-only. It does not place orders, alter source listings, download images into QC Vault, or certify authenticity. Provider errors and quota limits are surfaced as user-safe messages.

## Data provenance

Live results are labelled `Qualit.ly`. Keep the provider's product URL, listing ID and record link attached when exporting or saving any result. QC images are third-party inspection evidence and are not an authenticity guarantee.
