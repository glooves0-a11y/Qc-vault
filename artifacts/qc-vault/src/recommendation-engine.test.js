import test from 'node:test';
import assert from 'node:assert/strict';
import { rankRecommendations, scoreProduct } from './recommendation-engine.js';

const now = Date.parse('2026-12-23T12:00:00Z');
const sample = [
  { id: 'a', category: 'Shoes', brand: 'Brand A', styles: ['retro'], qcCount: 20, qcSourceCount: 3, hasRecentQc: true, updatedAt: '2026-12-22T12:00:00Z', price: 50 },
  { id: 'b', category: 'Shoes', brand: 'Brand B', styles: ['minimal'], qcCount: 2, qcSourceCount: 1, updatedAt: '2026-10-01T12:00:00Z', price: 40 },
  { id: 'c', category: 'Bags', brand: 'Brand C', styles: ['retro'], qcCount: 8, qcSourceCount: 2, updatedAt: '2026-12-20T12:00:00Z', price: 60 },
  { id: 'd', category: 'Bags', brand: 'Brand C', styles: ['retro'], qcCount: 7, qcSourceCount: 2, updatedAt: '2026-12-20T12:00:00Z', price: 60 },
];

test('personal preferences influence product ranking', () => {
  const result = rankRecommendations(sample, { categories: ['Bags'], styles: ['retro'] }, { now, limit: 4 });
  assert.equal(result[0].id, 'c');
});

test('cold-start ranking favours fresh products with useful QC coverage', () => {
  const result = rankRecommendations(sample, {}, { now, limit: 4 });
  assert.equal(result[0].id, 'a');
  assert.equal(result[0].recommendation.coldStart, true);
});

test('diversity caps limit repeated brands and categories', () => {
  const result = rankRecommendations(sample, {}, { now, limit: 4, categoryLimit: 1, brandLimit: 1 });
  assert.equal(new Set(result.slice(0, 2).map((p) => p.category)).size, 2);
  assert.equal(new Set(result.slice(0, 2).map((p) => p.brand)).size, 2);
});

test('blocked and unavailable products are excluded; authenticity defaults to unverified', () => {
  const result = rankRecommendations([
    { id: 'ok', category: 'Shoes' },
    { id: 'blocked', isBlocked: true },
    { id: 'unavailable', isAvailable: false },
  ], {}, { now });
  assert.deepEqual(result.map((p) => p.id), ['ok']);
  assert.equal(result[0].authenticityStatus, 'unverified');
});

test('score is deterministic for a fixed clock', () => {
  const a = scoreProduct(sample[0], {}, { now });
  const b = scoreProduct(sample[0], {}, { now });
  assert.equal(a.score, b.score);
});
