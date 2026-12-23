import { Router, type IRouter } from "express";

const router: IRouter = Router();
const API_ROOT = "https://backend.qualit.ly/api/v1";
const cache = new Map<string, { expiresAt: number; payload: unknown }>();
const requestTimes: number[] = [];

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

router.get("/qc/qualitly/search", async (req, res) => {
  const query = cleanText(req.query.q, 80);
  const storefront = cleanText(req.query.storefront, 20).toLowerCase();

  if (query.length < 2) {
    res.status(400).json({ message: "Search must be at least two characters." });
    return;
  }
  if (storefront && !["weidian", "taobao", "1688"].includes(storefront)) {
    res.status(400).json({ message: "Unsupported storefront." });
    return;
  }

  const apiKey = process.env.QUALITLY_API_KEY;
  if (!apiKey) {
    res.json({ configured: false, data: [] });
    return;
  }

  const cacheKey = `${query.toLowerCase()}|${storefront}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader("X-QC-Cache", "HIT");
    res.json(cached.payload);
    return;
  }

  // Keep below Qualit.ly's documented Basic-tier ceiling and avoid bursts.
  const now = Date.now();
  while (requestTimes.length && requestTimes[0] < now - 60_000) requestTimes.shift();
  if (requestTimes.length >= 20) {
    res.status(429).json({ message: "QC search is temporarily rate-limited. Please try again shortly." });
    return;
  }
  requestTimes.push(now);

  const params = new URLSearchParams({ q: query, has_qc: "true", limit: "5" });
  if (storefront) params.set("storefront", storefront);

  try {
    const upstream = await fetch(`${API_ROOT}/products/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : upstream.status === 401 || upstream.status === 403 ? 503 : 502;
      res.status(status).json({
        message: upstream.status === 429
          ? "The QC provider's API quota or rate limit has been reached."
          : upstream.status === 401 || upstream.status === 403
            ? "The configured QC provider key is invalid or does not have access."
            : "The QC provider could not complete the search.",
      });
      return;
    }

    const body = await upstream.json() as { data?: unknown[] };
    const payload = {
      configured: true,
      source: "Qualit.ly",
      data: Array.isArray(body.data) ? body.data.slice(0, 5).map((row: any) => ({
        name: cleanText(row?.name, 180),
        storefront: cleanText(row?.storefront, 20),
        listing_id: cleanText(row?.listing_id, 80),
        price: cleanText(row?.price, 40),
        product_url: cleanText(row?.product_url, 500),
        qualitly_url: cleanText(row?.qualitly_url, 500),
        qc_count: Number.isFinite(Number(row?.qc_count)) ? Number(row.qc_count) : 0,
        qc_preview: Array.isArray(row?.qc_preview)
          ? row.qc_preview.filter((url: unknown) => typeof url === "string" && /^https:\/\/cdn\.qualit\.ly\//i.test(url)).slice(0, 5)
          : [],
      })) : [],
    };
    cache.set(cacheKey, { expiresAt: Date.now() + 60_000, payload });
    res.setHeader("X-QC-Cache", "MISS");
    res.json(payload);
  } catch {
    res.status(502).json({ message: "The live QC provider could not be reached. Please try again later." });
  }
});

export default router;
