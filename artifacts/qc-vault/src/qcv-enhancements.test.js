import assert from 'node:assert/strict';
import { test } from 'node:test';
import './qcv-enhancements.js';

const qcv = globalThis.QCVEnhancements;

test('formats an amount as the requested currency', () => {
  assert.equal(
    qcv.formatCurrency(12.5, 'EUR'),
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'EUR',
    }).format(12.5),
  );
});

test('converts with manual rates first, then built-in approximate rates', () => {
  assert.equal(qcv.convertAmount(10, 'USD', 'GBP', { 'USD:GBP': 0.8 }), 8);
  assert.equal(qcv.convertAmount(10, 'USD', 'GBP', {}), 7.9);
  assert.equal(qcv.convertAmount(10, 'GBP', 'GBP', {}), 10);
  assert.ok(Math.abs(qcv.convertAmount(79, 'GBP', 'USD', {}) - 100) < 1e-9);
  assert.equal(qcv.convertAmount(10, 'XXX', 'GBP', {}), null);
});

test('formats product prices from source amount without changing source data', () => {
  const product = { price: 20, sourceAmount: 20, sourceCurrency: 'USD' };
  const display = qcv.formatProductPrice(product, {
    currency: 'GBP',
    legacyCurrency: '',
    fxRates: { 'USD:GBP': 0.8 },
  });
  assert.match(display, /£16\.00/);
  assert.match(display, /\$20\.00/);
  assert.equal(product.sourceAmount, 20);
  assert.equal(product.sourceCurrency, 'USD');
});

test('converts prices immediately with default rates (no GBP unavailable)', () => {
  const display = qcv.formatProductPrice(
    { price: 14.91, sourceCurrency: 'USD' },
    { currency: 'GBP', legacyCurrency: 'USD', fxRates: {}, fxDefaults: {} },
  );
  assert.match(display, /£11\.78/);
  assert.ok(!display.includes('unavailable'));
  // Older records without a currency use the legacy currency setting.
  assert.match(
    qcv.formatProductPrice({ price: 25 }, { currency: 'GBP', legacyCurrency: 'USD', fxRates: {}, fxDefaults: {} }),
    /£19\.75/,
  );
});

test('renders currency and delivery settings with a clearly local persistence note', () => {
  const html = qcv.renderSettings();
  for (const currency of ['GBP', 'USD', 'EUR', 'CNY', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'PLN', 'NZD', 'HKD', 'SGD', 'KRW']) {
    assert.match(html, new RegExp(`${currency} —`));
  }
  assert.match(html, /Delivery destination country/);
  assert.match(html, /saved in this browser/);
  assert.match(html, /approximate rates are used/i);
  assert.match(html, /Reset rates to defaults/);
});

test('renders the simple agent shipping calculator', () => {
  const html = qcv.renderShipping();
  for (const id of ['ship-agent-search', 'ship-agentId', 'ship-country', 'ship-weightKg', 'ship-subtotal', 'ship-subtotalCurrency', 'ship-quantity', 'agent-feePct', 'agent-firstKgUsd']) {
    assert.ok(html.includes(`id="${id}"`), `expected ${id} in the shipping calculator`);
  }
  assert.match(html, /editable estimates/);
  assert.match(html, /not live quotes or official pricing/);
  assert.ok(qcv.AGENTS.length >= 25, `expected 25+ agents, got ${qcv.AGENTS.length}`);
  for (const name of ['Sugargoo', 'CSSBuy', 'Superbuy', 'Basetao', 'KakoBuy', 'Joyagoo', 'Fishgoo', 'ParcelUp']) {
    assert.ok(html.includes(name), `agent list missing ${name}`);
  }
});

test('agent calculator maths: preset, weight tiers and conversion', () => {
  const result = qcv.calculateAgentShipping(
    { agentId: 'basetao', country: 'GB', weightKg: '2', subtotal: '725', subtotalCurrency: 'CNY', quantity: '2', customs: '' },
    { currency: 'GBP', legacyCurrency: 'USD', fxRates: {}, fxDefaults: {} },
    {},
  );
  assert.equal(result.valid, true);
  const byKey = Object.fromEntries(result.lines.map((line) => [line.key, line.amount]));
  assert.ok(Math.abs(byKey.items - 79) < 1e-9); // 725 CNY = 100 USD = 79 GBP
  assert.ok(Math.abs(byKey.international - (15 + 7.5) * 0.79) < 1e-9);
  assert.ok(Math.abs(byKey.serviceFee - 79 * 0.05) < 1e-9); // Basetao 5% preset
  assert.ok(Math.abs(result.total - (79 + 79 * 0.05 + 22.5 * 0.79)) < 1e-9);
  assert.ok(Math.abs(result.perItem - result.total / 2) < 1e-9);
});

test('agent calculator honours saved per-agent rate overrides', () => {
  const result = qcv.calculateAgentShipping(
    { agentId: 'kakobuy', country: 'GB', weightKg: '1', subtotal: '100', subtotalCurrency: 'USD', quantity: '1', customs: '10' },
    { currency: 'GBP', legacyCurrency: 'USD', fxRates: {}, fxDefaults: {} },
    { kakobuy: { feePct: 10, domesticCny: 72.5, firstKgUsd: 20, addKgUsd: 10, insurancePct: 0 } },
  );
  assert.equal(result.valid, true);
  assert.equal(result.preset.customised, true);
  const byKey = Object.fromEntries(result.lines.map((line) => [line.key, line.amount]));
  assert.ok(Math.abs(byKey.items - 79) < 1e-9);
  assert.ok(Math.abs(byKey.serviceFee - 7.9) < 1e-9);
  assert.ok(Math.abs(byKey.domestic - 7.9) < 1e-9);
  assert.ok(Math.abs(byKey.international - 15.8) < 1e-9);
  assert.ok(Math.abs(byKey.customs - 10) < 1e-9);
});

test('agent calculator validates country, weight and subtotal', () => {
  const result = qcv.calculateAgentShipping(
    { agentId: 'kakobuy', country: '', weightKg: '0', subtotal: '', subtotalCurrency: 'CNY', quantity: '1' },
    { currency: 'GBP', fxRates: {}, fxDefaults: {} },
    {},
  );
  assert.equal(result.valid, false);
  assert.match(result.errors.join(' '), /destination country/);
  assert.match(result.errors.join(' '), /greater than zero/);
  assert.match(result.errors.join(' '), /Item subtotal is required/);
});

test('calculates an auditable landed total and per-item amount', () => {
  const result = qcv.calculateShipping({
    country: 'GB',
    currency: 'GBP',
    weightKg: '2,5',
    quantity: '2',
    subtotal: '100',
    subtotalCurrency: 'USD',
    internationalShipping: '10',
    internationalShippingCurrency: 'GBP',
    domesticShipping: '',
    domesticShippingCurrency: '',
    serviceFee: '2',
    serviceFeeCurrency: 'USD',
    insurance: '',
    insuranceCurrency: '',
    customs: '',
    customsCurrency: '',
  }, { 'USD:GBP': 0.8 });

  assert.equal(result.valid, true);
  assert.equal(result.total, 91.6);
  assert.equal(result.perItem, 45.8);
  assert.equal(result.weightKg, 2.5);
  assert.equal(result.lines.length, 6);
});

test('legacy calculator converts with built-in rates when no manual rate exists', () => {
  const result = qcv.calculateShipping({
    country: 'CA', currency: 'GBP', weightKg: '1', quantity: '1',
    subtotal: '50', subtotalCurrency: 'CAD',
    internationalShipping: '10', internationalShippingCurrency: 'GBP',
  }, {});
  assert.equal(result.valid, true);
  assert.deepEqual(result.missingRates, []);
  assert.ok(Math.abs(result.total - (50 / 1.36 * 0.79 + 10)) < 1e-9);
});

test('requires a currency for a nonzero item subtotal', () => {
  const result = qcv.calculateShipping({
    country: 'GB',
    currency: 'GBP',
    weightKg: '1',
    quantity: '1',
    subtotal: '20',
    subtotalCurrency: '',
    internationalShipping: '5',
    internationalShippingCurrency: 'GBP',
  }, {});

  assert.equal(result.valid, false);
  assert.match(result.errors.join(' '), /currency for item subtotal/);
});

test('rejects negative amounts, zero weight, and fractional item quantities', () => {
  const result = qcv.calculateShipping({
    country: 'US',
    currency: 'USD',
    weightKg: '0',
    quantity: '1.5',
    subtotal: '-2',
    subtotalCurrency: 'USD',
    internationalShipping: '4',
    internationalShippingCurrency: 'USD',
  }, {});

  assert.equal(result.valid, false);
  assert.match(result.errors.join(' '), /greater than zero/);
  assert.match(result.errors.join(' '), /whole number/);
  assert.match(result.errors.join(' '), /cannot be negative/);
});

test('agent list contains only agents verified operating in Dec 2026', () => {
  const names = qcv.AGENTS.map((agent) => agent.name);
  assert.ok(names.length >= 25);
  for (const closed of ['Pandabuy', 'Wegobuy', 'Joyabuy', 'Mulebuy', 'Hoobuy', 'CNFans', 'ACBuy', 'AllChinaBuy', 'Hagobuy', 'LoongBuy']) {
    assert.ok(!names.includes(closed), `closed agent ${closed} must not be listed`);
  }
  const html = qcv.renderShipping();
  assert.match(html, /status checked Dec 2026/);
  assert.match(html, /confirm your agent is still operating before sending money/);
});

test('takeDistinctShelfItems never repeats products across shelves', () => {
  const seen = new Set();
  const pool = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 }];
  assert.deepEqual(qcv.takeDistinctShelfItems(pool, seen, 3).map((p) => p.id), [1, 2, 3]);
  assert.deepEqual(qcv.takeDistinctShelfItems(pool, seen, 3).map((p) => p.id), [4, 5, 6]);
  assert.deepEqual(qcv.takeDistinctShelfItems(pool, seen, 3), []);
  // String/number ids collide, missing ids are skipped, order is preserved.
  const seen2 = new Set(['2']);
  assert.deepEqual(
    qcv.takeDistinctShelfItems([{ id: '2' }, { name: 'no id' }, { id: 9 }, { id: 7 }], seen2, 5).map((p) => p.id),
    [9, 7],
  );
});

test('takeDistinctShelfItems dedupes by normalized name and image, within and across shelves', () => {
  const seen = new Set();
  const pool = [
    { id: 416, name: 'Nike Elite Backpack Black/White', img: 'https://img.example/a.webp' },
    { id: 417, name: 'Nike Elite Backpack Black/White', img: 'https://img.example/b.webp' },
    { id: 418, name: 'nike elite backpack  black-white!', img: 'https://img.example/c.webp' },
    { id: 419, name: 'Polo Ralph Lauren Puffer Jacket Classic Fit', img: 'https://img.example/d.webp' },
    { id: 420, name: 'Different Name Same Photo', img: 'https://img.example/d.webp?v=2' },
    { id: 421, name: 'Polo Ralph Lauren Puffer Jacket Classic Fit', img: 'https://img.example/e.webp' },
    { id: 422, name: 'Cuban Link Bracelet', img: 'https://img.example/f.webp' },
  ];
  // Within one shelf: same-name records and same-image records are skipped,
  // and the shelf backfills from later distinct records.
  assert.deepEqual(
    qcv.takeDistinctShelfItems(pool, seen, 3).map((p) => p.id),
    [416, 419, 422],
  );
  // Across shelves sharing the seen set: nothing repeats by id, name, or image.
  assert.deepEqual(qcv.takeDistinctShelfItems(pool, seen, 3), []);
  assert.equal(qcv.normalizeShelfName('  Café  Hoodie — Black/White '), 'cafe hoodie black white');
});

test('seller directory data is complete and contains no personal contact details', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../public/sellers.json', import.meta.url), 'utf8'));
  assert.equal(data.count, 300);
  assert.equal(data.sellers.length, 300);
  const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  const platforms = new Set();
  for (const seller of data.sellers) {
    for (const field of ['name', 'platform', 'storeUrl', 'knownFor', 'activity', 'sourceUrl', 'confidence']) {
      assert.ok(String(seller[field] || '').trim(), `missing ${field} for ${seller.name}`);
    }
    assert.ok(Array.isArray(seller.categories) && seller.categories.length, `missing categories for ${seller.name}`);
    assert.match(seller.storeUrl, /^https?:\/\//);
    assert.ok(['high', 'medium'].includes(seller.confidence));
    assert.ok(!emailPattern.test(JSON.stringify(seller)), `email-like value in ${seller.name}`);
    platforms.add(seller.platform);
  }
  assert.deepEqual([...platforms].sort(), ['1688', 'Taobao', 'Weidian']);
});

test('filterSellers searches, filters by platform/category and sorts', () => {
  const sellers = [
    { name: 'Beta Shoes', platform: 'Taobao', categories: ['Shoes'], knownFor: 'Sneakers', confidence: 'medium' },
    { name: 'Alpha Bags', platform: '1688', categories: ['Bags'], knownFor: 'Totes', confidence: 'high' },
    { name: 'Gamma Shoes', platform: 'Taobao', categories: ['Shoes', 'Sneakers'], knownFor: 'Runners', confidence: 'high' },
  ];
  assert.deepEqual(qcv.filterSellers(sellers, { query: 'shoes' }).map((s) => s.name), ['Gamma Shoes', 'Beta Shoes']);
  assert.deepEqual(qcv.filterSellers(sellers, { platform: '1688' }).map((s) => s.name), ['Alpha Bags']);
  assert.deepEqual(qcv.filterSellers(sellers, { category: 'bags' }).map((s) => s.name), ['Alpha Bags']);
  assert.deepEqual(qcv.filterSellers(sellers, { sort: 'name' }).map((s) => s.name), ['Alpha Bags', 'Beta Shoes', 'Gamma Shoes']);
  assert.deepEqual(qcv.filterSellers(sellers, { query: 'shoes runners' }).map((s) => s.name), ['Gamma Shoes']);
  assert.deepEqual(qcv.sellerCategoryList(sellers)[0], { label: 'Shoes', count: 2 });
});
