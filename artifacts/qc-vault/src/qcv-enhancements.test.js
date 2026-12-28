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

test('converts only with a direct user-provided rate', () => {
  assert.equal(qcv.convertAmount(10, 'USD', 'GBP', { 'USD:GBP': 0.8 }), 8);
  assert.equal(qcv.convertAmount(10, 'USD', 'GBP', {}), null);
  assert.equal(qcv.convertAmount(10, 'GBP', 'GBP', {}), 10);
});

test('formats product prices from source amount without changing source data', () => {
  const product = { price: 20, sourceAmount: 20, sourceCurrency: 'USD' };
  const display = qcv.formatProductPrice(product, {
    currency: 'GBP',
    legacyCurrency: '',
    fxRates: { 'USD:GBP': 0.8 },
  });
  assert.match(display, /£16\.00/);
  assert.match(display, /manual FX from/);
  assert.equal(product.sourceAmount, 20);
  assert.equal(product.sourceCurrency, 'USD');
});

test('does not imply a source currency when catalogue data omits it', () => {
  assert.match(
    qcv.formatProductPrice({ price: 25 }, { currency: 'GBP', legacyCurrency: '', fxRates: {} }),
    /source currency unknown/,
  );
});

test('renders currency and delivery settings with a clearly local persistence note', () => {
  const html = qcv.renderSettings();
  for (const currency of ['GBP', 'USD', 'EUR', 'CNY', 'CAD', 'AUD', 'JPY']) {
    assert.match(html, new RegExp(`${currency} —`));
  }
  assert.match(html, /Delivery destination country/);
  assert.match(html, /saved in this browser/);
  assert.match(html, /No live FX feed is connected/);
});

test('renders the full shipping calculator and manual quote controls', () => {
  const html = qcv.renderShipping();
  for (const id of [
    'ship-country',
    'ship-currency',
    'ship-weightKg',
    'ship-subtotal',
    'ship-internationalShipping',
    'ship-domesticShipping',
    'ship-serviceFee',
    'ship-insurance',
    'ship-customs',
    'ship-quantity',
    'ship-quote-cost',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `expected ${id} in the shipping calculator`);
  }
  assert.match(html, /Reset calculation/);
  assert.match(html, /Save a carrier or agent quote you already received/);
  assert.match(html, /does not supply carrier quotes, delivery times, tax rates/);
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

test('withholds totals when any entered amount has no manual conversion rate', () => {
  const result = qcv.calculateShipping({
    country: 'CA',
    currency: 'GBP',
    weightKg: '1',
    quantity: '1',
    subtotal: '50',
    subtotalCurrency: 'CAD',
    internationalShipping: '10',
    internationalShippingCurrency: 'GBP',
  }, {});

  assert.equal(result.valid, true);
  assert.equal(result.total, null);
  assert.deepEqual(result.missingRates, [{ label: 'Item subtotal', from: 'CAD', to: 'GBP' }]);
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
