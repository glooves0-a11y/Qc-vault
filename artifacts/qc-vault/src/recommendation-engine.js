/**
 * QC Vault recommendation ranking.
 * Deterministic, dependency-free and suitable for client-side previews or API use.
 * It ranks discovery relevance; it does not make authenticity claims.
 */
const clamp01 = (value) => Math.max(0, Math.min(1, Number(value) || 0));
const norm = (value) => String(value ?? '').trim().toLowerCase();
const asSet = (values = []) => new Set((Array.isArray(values) ? values : []).map(norm).filter(Boolean));
const overlap = (values, preferred) => {
  if (!preferred.size) return 0;
  const items = (Array.isArray(values) ? values : []).map(norm).filter(Boolean);
  if (!items.length) return 0;
  return items.reduce((sum, item) => sum + (preferred.has(item) ? 1 : 0), 0) / items.length;
};
const recency = (date, now) => {
  const timestamp = date ? new Date(date).getTime() : NaN;
  if (!Number.isFinite(timestamp)) return 0.25;
  const ageDays = Math.max(0, (now - timestamp) / 86_400_000);
  return Math.exp(-ageDays / 30);
};
const popularity = (product) => {
  // Log scaling prevents viral items from overwhelming relevance.
  const signals = Math.max(0, Number(product.views) || 0)
    + 3 * Math.max(0, Number(product.saves) || 0)
    + 2 * Math.max(0, Number(product.hauls) || 0);
  return Math.min(1, Math.log1p(signals) / Math.log1p(500));
};
const qcCoverage = (product) => {
  const count = Math.max(0, Number(product.qcCount) || 0);
  const sources = Math.max(0, Number(product.qcSourceCount) || 0);
  const recent = clamp01(product.hasRecentQc ? 1 : 0);
  return Math.min(1, Math.log1p(count) / Math.log1p(30)) * 0.7
    + Math.min(1, sources / 4) * 0.2 + recent * 0.1;
};

export function scoreProduct(product, profile = {}, options = {}) {
  const now = Number(options.now) || Date.now();
  const categories = asSet(profile.categories);
  const brands = asSet(profile.brands);
  const styles = asSet(profile.styles);
  const agents = asSet(profile.agents);
  const seen = asSet(profile.dismissedProductIds);
  const saved = asSet(profile.savedProductIds);
  const liked = asSet(profile.likedProductIds);
  const skipped = asSet(profile.skippedProductIds);
  const id = norm(product.id);

  const categoryFit = categories.has(norm(product.category)) ? 1 : 0;
  const brandFit = brands.has(norm(product.brand)) ? 1 : 0;
  const styleFit = overlap(product.styles, styles);
  const agentFit = overlap(product.availableAgents, agents);
  const engagement = liked.has(id) || saved.has(id) ? 1 : skipped.has(id) ? -1 : 0;
  const novelty = seen.has(id) ? 0 : 1;
  const fresh = recency(product.updatedAt || product.createdAt, now);
  const qc = qcCoverage(product);
  const popular = popularity(product);
  const priceFit = typeof profile.maxPrice === 'number' && Number.isFinite(Number(product.price))
    ? (Number(product.price) <= profile.maxPrice ? 1 : 0.15)
    : 0.5;

  // Cold-start users receive a balanced mix of QC coverage, freshness and quality signals.
  const hasPreferences = categories.size + brands.size + styles.size + agents.size > 0;
  const weights = hasPreferences
    ? { categoryFit: 0.19, brandFit: 0.14, styleFit: 0.16, agentFit: 0.06, qc: 0.19, fresh: 0.09, popular: 0.06, priceFit: 0.05, novelty: 0.06 }
    : { categoryFit: 0.08, brandFit: 0.04, styleFit: 0.08, agentFit: 0.04, qc: 0.28, fresh: 0.18, popular: 0.10, priceFit: 0.06, novelty: 0.14 };

  const components = { categoryFit, brandFit, styleFit, agentFit, qc, fresh, popular, priceFit, novelty };
  let score = Object.entries(weights).reduce((total, [key, weight]) => total + components[key] * weight, 0);
  score += engagement * 0.08;
  if (product.isAvailable === false || product.isBlocked === true) score = -1;

  const reasons = [];
  if (categoryFit) reasons.push(`Matches ${product.category}`);
  if (brandFit) reasons.push(`From ${product.brand}`);
  if (styleFit >= 0.5) reasons.push('Matches your style preferences');
  if (qc > 0.55) reasons.push(`${Number(product.qcCount) || 0} QC photos across ${Number(product.qcSourceCount) || 0} sources`);
  if (fresh > 0.7) reasons.push('Recently updated');
  if (popular > 0.65) reasons.push('Popular with the community');
  if (saved.has(id) || liked.has(id)) reasons.push('Based on items you liked or saved');
  if (!reasons.length) reasons.push('A discovery pick');

  return { score, components, reasons, coldStart: !hasPreferences };
}

/** Rank and diversify results so one brand/category cannot fill the whole feed. */
export function rankRecommendations(products = [], profile = {}, options = {}) {
  const categoryLimit = Math.max(1, Number(options.categoryLimit) || 3);
  const brandLimit = Math.max(1, Number(options.brandLimit) || 2);
  const limit = Math.max(1, Number(options.limit) || 40);
  const ranked = products
    .map((product) => ({ product, ...scoreProduct(product, profile, options) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score || norm(a.product.id).localeCompare(norm(b.product.id)));

  const categoryCounts = new Map();
  const brandCounts = new Map();
  const selected = [];
  const deferred = [];
  for (const entry of ranked) {
    const category = norm(entry.product.category) || 'uncategorised';
    const brand = norm(entry.product.brand) || 'unbranded';
    if ((categoryCounts.get(category) || 0) >= categoryLimit || (brandCounts.get(brand) || 0) >= brandLimit) {
      deferred.push(entry);
      continue;
    }
    selected.push(entry);
    categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
    brandCounts.set(brand, (brandCounts.get(brand) || 0) + 1);
    if (selected.length >= limit) break;
  }
  for (const entry of deferred) {
    if (selected.length >= limit) break;
    selected.push(entry);
  }
  return selected.map(({ product, score, components, reasons, coldStart }) => ({
    ...product,
    recommendation: { score: Math.round(score * 1000) / 1000, components, reasons, coldStart },
    authenticityStatus: product.authenticityStatus || 'unverified',
  }));
}
