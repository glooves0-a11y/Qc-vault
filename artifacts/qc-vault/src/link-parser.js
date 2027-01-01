/**
 * QC Vault link parser: the Doppel-style identity key is (platform, item ID).
 * Taobao/Tmall id=, Weidian itemID=, 1688 /offer/<id>.html. Agent and QC
 * sites wrap that same ID in their own URL shapes, so any of those links can
 * be reduced to the same key, matched against the catalogue, and rebuilt as
 * a canonical marketplace link, QC lookup links and agent buy links.
 * Pure string parsing: no network calls, no scraping.
 */
const PLATFORM_LABELS = { taobao: 'Taobao', weidian: 'Weidian', '1688': '1688' };
const FINDQC_CODES = { taobao: 'TB', weidian: 'WD', '1688': 'T1688' };
const WRAPPER_PARAMS = ['url', 'productlink', 'goodsurl', 'product_url', 'link', 'target', 'redirect', 'u'];
const ID_RE = /^\d{5,22}$/;

const validId = (value) => {
  const id = String(value ?? '').trim();
  return ID_RE.test(id) ? id : null;
};

export function canonicalUrl(platform, itemId) {
  const id = validId(itemId);
  if (!id || !PLATFORM_LABELS[platform]) return null;
  if (platform === 'taobao') return `https://item.taobao.com/item.htm?id=${id}`;
  if (platform === 'weidian') return `https://weidian.com/item.html?itemID=${id}`;
  return `https://detail.1688.com/offer/${id}.html`;
}

const normalisePlatform = (value) => {
  const v = String(value ?? '').trim().toLowerCase();
  if (['taobao', 'tmall', 'tb', 'taobao.com'].includes(v)) return 'taobao';
  if (['weidian', 'wd', 'micro', 'weidian.com'].includes(v)) return 'weidian';
  if (['1688', 't1688', 'ali1688', '1688.com'].includes(v)) return '1688';
  return null;
};

function makeResult(platform, itemId, source) {
  const id = validId(itemId);
  if (!platform || !id) return null;
  return {
    platform,
    platformLabel: PLATFORM_LABELS[platform],
    itemId: id,
    key: `${platform}:${id}`,
    canonicalUrl: canonicalUrl(platform, id),
    source: source || platform,
  };
}

/** Parse one already-unwrapped URL object. Returns null when no key is found. */
function parseUrlObject(u) {
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const path = u.pathname || '';
  const q = u.searchParams;
  const param = (...names) => {
    for (const name of names) {
      for (const [k, v] of q.entries()) if (k.toLowerCase() === name) return v;
    }
    return null;
  };

  // Marketplace originals.
  if (/(^|\.)taobao\.com$/.test(host) || /(^|\.)tmall\.com$/.test(host)) {
    return makeResult('taobao', param('id'), host.includes('tmall') ? 'tmall' : 'taobao');
  }
  if (/(^|\.)weidian\.com$/.test(host)) {
    return makeResult('weidian', param('itemid', 'item_id', 'id'), 'weidian');
  }
  if (/(^|\.)1688\.com$/.test(host)) {
    const m = path.match(/\/offer\/(\d{5,22})(?:\.html)?/i);
    return makeResult('1688', m ? m[1] : param('offerid', 'id'), '1688');
  }

  // QC index paths keyed by platform + ID (verified against catalogue data).
  if (/(^|\.)imgqc\.com$/.test(host)) {
    const m = path.match(/\/products\/(taobao|weidian|1688)\/(\d{5,22})/i);
    if (m) return makeResult(normalisePlatform(m[1]), m[2], 'imgqc');
  }
  if (/(^|\.)findqc\.com$/.test(host)) {
    const m = path.match(/\/detail\/(TB|WD|T1688)\/(\d{5,22})/i);
    if (m) return makeResult(normalisePlatform(m[1]), m[2], 'findqc');
  }
  if (/(^|\.)qualit\.ly$/.test(host)) {
    const m = path.match(/\/(?:[a-z]{2}\/)?(taobao|weidian|1688)\/(\d{5,22})/i);
    if (m) return makeResult(normalisePlatform(m[1]), m[2], 'qualitly');
  }

  // Agent path shapes: /product/<platform>/<id>, /item/<platform>/<id>,
  // /weidian/product/<id> (kakobuy item host), /product/<id>?platform=...
  let m = path.match(/\/(?:product|item|goods|detail)\/(taobao|weidian|1688)\/(\d{5,22})/i);
  if (m) return makeResult(normalisePlatform(m[1]), m[2], host);
  m = path.match(/\/(taobao|weidian|1688)\/(?:product|item)\/(\d{5,22})/i);
  if (m) return makeResult(normalisePlatform(m[1]), m[2], host);

  // Agent query shapes: id + shop_type/platform/source params
  // (cnfans-style: ?id=123&shop_type=weidian; also platform=, type=, source=).
  const platformParam = normalisePlatform(param('shop_type', 'shoptype', 'platform', 'source', 'mall', 'type'));
  const idParam = param('id', 'itemid', 'item_id', 'goodsid', 'goods_id', 'productid', 'product_id', 'offerid');
  if (platformParam && idParam) return makeResult(platformParam, idParam, host);
  m = path.match(/\/(?:product|item|goods)\/(\d{5,22})/i);
  if (m && platformParam) return makeResult(platformParam, m[1], host);

  return null;
}

/**
 * Parse any pasted link into {platform, itemId, key, canonicalUrl, source}.
 * Unwraps nested encoded url/productLink/goodsUrl-style params up to 3 levels.
 * Also accepts a bare "platform:id" / "platform id" key. Returns null if the
 * input does not contain a recognisable marketplace item identity.
 */
export function parseProductLink(input) {
  let text = String(input ?? '').trim();
  if (!text) return null;
  const bare = text.match(/^(taobao|tmall|weidian|1688|tb|wd|t1688)[\s:/#-]+(\d{5,22})$/i);
  if (bare) return makeResult(normalisePlatform(bare[1]), bare[2], 'typed-key');
  // A link pasted inside surrounding text: take the first URL-looking token.
  const embedded = text.match(/https?:\/\/[^\s"'<>]+/i);
  if (embedded) text = embedded[0];
  if (!/^https?:\/\//i.test(text)) {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(text)) text = `https://${text}`;
    else return null;
  }

  let current = text;
  for (let depth = 0; depth <= 3; depth += 1) {
    let u;
    try { u = new URL(current); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const direct = parseUrlObject(u);
    if (direct) return direct;
    // Unwrap one level of agent redirect parameter, if present.
    let next = null;
    for (const [k, v] of u.searchParams.entries()) {
      if (!WRAPPER_PARAMS.includes(k.toLowerCase())) continue;
      let candidate = v.trim();
      // Values may be double-encoded; decode until it looks like a URL.
      for (let i = 0; i < 3 && !/^https?:\/\//i.test(candidate); i += 1) {
        try { candidate = decodeURIComponent(candidate); } catch { break; }
      }
      if (/^https?:\/\//i.test(candidate)) { next = candidate; break; }
    }
    if (!next || next === current) return null;
    current = next;
  }
  return null;
}

/** QC lookup deep links for a parsed key. Only patterns verified in site data. */
export function qcLookupLinks(parsed) {
  if (!parsed) return [];
  const { platform, itemId } = parsed;
  return [
    { label: 'ImgQC photos', url: `https://www.imgqc.com/products/${platform}/${itemId}` },
    { label: 'FindQC photos', url: `https://findqc.com/detail/${FINDQC_CODES[platform]}/${itemId}` },
    { label: 'Qualit.ly search', url: `https://qualit.ly/discover?q=${encodeURIComponent(itemId)}` },
  ];
}

/**
 * Agent buy links generated from templates. Only templates given/verified:
 * Kakobuy url-wrapper and Oopbuy /product/<platform>/<id> path.
 */
export function agentBuyLinks(parsed) {
  if (!parsed) return [];
  return [
    { label: 'Buy via Kakobuy', url: `https://www.kakobuy.com/item/details?url=${encodeURIComponent(parsed.canonicalUrl)}` },
    { label: 'Buy via Oopbuy', url: `https://www.oopbuy.com/product/${parsed.platform}/${parsed.itemId}` },
  ];
}

/** First catalogue product whose seller/source/QC URL reduces to the same key. */
export function matchCatalogue(parsed, products) {
  if (!parsed || !Array.isArray(products)) return null;
  for (const p of products) {
    for (const field of ['sellerUrl', 'sourceUrl', 'qcSourceUrl']) {
      const hit = p && p[field] ? parseProductLink(p[field]) : null;
      if (hit && hit.key === parsed.key) return p;
    }
  }
  return null;
}

const api = { parseProductLink, canonicalUrl, qcLookupLinks, agentBuyLinks, matchCatalogue, PLATFORM_LABELS, FINDQC_CODES };
if (typeof window !== 'undefined') window.QCVLinkParser = api;
export default api;
