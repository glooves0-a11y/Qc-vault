
## QC Vault working build notes

The React entry point now loads the supplied functional mobile-first prototype at `public/qc-vault.html`. It retains the existing browser-local catalogue, saved items, QC image references, imports, galleries, watchlist, spreadsheets and outfit tools while the full React migration is staged.

The home screen also includes an optional live Qualit.ly search. To enable it, configure `QUALITLY_API_KEY` as a secret for the API server. See `QUALITLY-CONNECTION.md`. Without the key, the local app continues to work and the live search directs users to the public provider catalogue.

Catalogue provenance is intentionally explicit: the 12 illustrative starter records are marked as sample data and have no asserted QC count. The 42 metadata-only rows transcribed from `doppel-fit.cn` are marked unverified, have no QC photos or seller listing URLs in this snapshot, and are not claimed to be affiliated with `doppel.fit`. Prices retain their USD source currency; the app no longer applies a hard-coded exchange rate.

The live provider integration has not been activated in this exported project because no API key was supplied. No user secrets are included in the archive.

The home screen's **For You** section now calls the recommendation engine when its module is loaded. It uses saved-item feedback, QC coverage, freshness and popularity signals, with a diversity-aware ranking and explainable reason labels. The recommendation module has automated tests.
