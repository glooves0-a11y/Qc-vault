// Regenerate artifacts/qc-vault/public/discovery.json from the researched
// product dataset. Future batches: merge new records into products.json in
// the research workspace, then run:
//   node scripts/build-discovery.mjs [path-to-products.json]
// Default source: ~/workspace/qc-vault-products/products.json
// (override with DISCOVERY_SOURCE env var or the first CLI argument).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2] || process.env.DISCOVERY_SOURCE ||
  path.join(homedir(), 'workspace/qc-vault-products/products.json');
const out = path.join(repoRoot, 'artifacts/qc-vault/public/discovery.json');

// Only the fields the Discovery page needs; product_id stays stable.
const FIELDS = [
  'product_id', 'product_name', 'category', 'subcategory', 'product_type',
  'manufacturer', 'model', 'product_url', 'source_url', 'additional_sources',
  'main_image', 'price', 'currency', 'availability', 'description',
  'materials', 'construction', 'colours', 'sizes', 'dimensions',
  'quality_evidence', 'independent_reviews', 'quality_classification',
  'source_reliability', 'verification_status', 'research_date',
];
const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());

const raw = JSON.parse(readFileSync(source, 'utf8'));
const rows = Array.isArray(raw) ? raw : raw.products;
if (!Array.isArray(rows)) throw new Error(`No product array in ${source}`);

const seen = new Set();
const products = [];
for (const row of rows) {
  const id = clean(row.product_id);
  if (!id || seen.has(id)) continue; // dedupe by stable id, first wins
  seen.add(id);
  const product = {};
  for (const field of FIELDS) product[field] = clean(row[field]);
  const price = Number(product.price);
  product.price = Number.isFinite(price) && price > 0 ? price : null;
  products.push(product);
}
products.sort((a, b) => a.product_id.localeCompare(b.product_id, undefined, { numeric: true }));

const payload = {
  generated_from: 'qc-vault-products/products.json',
  target: 10000,
  count: products.length,
  research_dates: [...new Set(products.map((p) => p.research_date).filter(Boolean))].sort(),
  products,
};
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(payload));
console.log(`discovery.json: ${products.length} products from ${source} -> ${out}`);
