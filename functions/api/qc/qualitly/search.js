const API_ROOT = "https://backend.qualit.ly/api/v1";
const MAX_RESULTS = 5;
const CACHE_SECONDS = 60;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const recentRequests = [];

const cleanText = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function safeHttpUrl(value, allowedHosts) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (allowedHosts && !allowedHosts.includes(parsed.hostname.toLowerCase())) return "";
    return parsed.toString().slice(0, 500);
  } catch {
    return "";
  }
}

function normaliseRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, MAX_RESULTS).map((row) => {
    const previews = Array.isArray(row?.qc_preview)
      ? row.qc_preview
          .map((url) => safeHttpUrl(url, ["cdn.qualit.ly"]))
          .filter((url) => url.startsWith("https://"))
          .slice(0, MAX_RESULTS)
      : [];

    const qcCount = Number(row?.qc_count);
    return {
      name: cleanText(row?.name, 180) || "Untitled listing",
      storefront: cleanText(row?.storefront, 20),
      listing_id: cleanText(row?.listing_id, 80),
      price: cleanText(row?.price, 40),
      product_url: safeHttpUrl(row?.product_url),
      qualitly_url: safeHttpUrl(row?.qualitly_url, ["qualit.ly", "www.qualit.ly"]),
      qc_count: Number.isFinite(qcCount) ? Math.max(0, qcCount) : 0,
      qc_preview: previews,
    };
  });
}

async function readCache(cache, key) {
  if (!cache) return null;
  try {
    const hit = await cache.match(key);
    if (!hit) return null;
    const payload = await hit.json();
    return json(payload, 200, {
      "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
      "X-QC-Cache": "HIT",
    });
  } catch {
    return null;
  }
}

async function writeCache(cache, key, response, context) {
  if (!cache) return;
  try {
    const task = cache.put(key, response.clone());
    if (context?.waitUntil) context.waitUntil(task);
    else await task;
  } catch {
    // Caching is an optimisation; a cache failure must not fail a live search.
  }
}

export async function onRequestGet(context) {
  const requestUrl = new URL(context.request.url);
  const query = cleanText(requestUrl.searchParams.get("q"), 80);
  const storefront = cleanText(requestUrl.searchParams.get("storefront"), 20).toLowerCase();

  if (query.length < 2) {
    return json({ message: "Search must be at least two characters." }, 400);
  }
  if (storefront && !["weidian", "taobao", "1688"].includes(storefront)) {
    return json({ message: "Unsupported storefront." }, 400);
  }

  const apiKey = cleanText(context.env?.QUALITLY_API_KEY, 500);
  if (!apiKey) {
    return json({
      configured: false,
      source: "Qualit.ly",
      data: [],
      message: "Live QC search is not configured on this deployment yet.",
    });
  }

  const cache = globalThis.caches?.default;
  const cacheUrl = new URL("/__qcv_cache/qualitly-search", requestUrl.origin);
  cacheUrl.searchParams.set("q", query.toLowerCase());
  if (storefront) cacheUrl.searchParams.set("storefront", storefront);
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });

  const cached = await readCache(cache, cacheKey);
  if (cached) return cached;

  const now = Date.now();
  while (recentRequests.length && recentRequests[0] <= now - WINDOW_MS) {
    recentRequests.shift();
  }
  if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
    return json(
      { message: "QC search is temporarily rate-limited. Please try again shortly." },
      429,
      { "Retry-After": "60" },
    );
  }
  recentRequests.push(now);

  const params = new URLSearchParams({
    q: query,
    has_qc: "true",
    limit: String(MAX_RESULTS),
  });
  if (storefront) params.set("storefront", storefront);

  let upstream;
  try {
    upstream = await fetch(`${API_ROOT}/products/search?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return json({ message: "The live QC provider could not be reached. Please try again later." }, 502);
  }

  if (!upstream.ok) {
    if (upstream.status === 429) {
      return json(
        { message: "The QC provider's API quota or rate limit has been reached." },
        429,
        { "Retry-After": upstream.headers.get("Retry-After") || "60" },
      );
    }
    if (upstream.status === 401 || upstream.status === 403) {
      return json(
        { message: "The configured QC provider key is invalid or does not have access." },
        503,
      );
    }
    return json({ message: "The QC provider could not complete the search." }, 502);
  }

  let body;
  try {
    body = await upstream.json();
  } catch {
    return json({ message: "The QC provider returned an unreadable response." }, 502);
  }

  const payload = {
    configured: true,
    source: "Qualit.ly",
    data: normaliseRows(body?.data),
  };
  const response = json(payload, 200, {
    "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
    "X-QC-Cache": "MISS",
  });
  await writeCache(cache, cacheKey, response, context);
  return response;
}
