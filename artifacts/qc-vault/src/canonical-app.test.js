import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const read = (rel) => readFileSync(path.join(appRoot, rel), 'utf8');

const indexHtml = read('index.html');
const publicHtml = read('public/qc-vault.html');

test('root and /qc-vault serve the identical canonical app', () => {
  assert.equal(
    indexHtml,
    publicHtml,
    'index.html and public/qc-vault.html drifted apart; update both (they must stay byte-identical)',
  );
});

test('enhancements and recommendation copies stay in sync', () => {
  assert.equal(
    read('src/qcv-enhancements.js'),
    read('public/qcv-enhancements.js'),
    'src/qcv-enhancements.js and public/qcv-enhancements.js drifted apart',
  );
  assert.equal(
    read('src/recommendation-engine.js'),
    read('public/recommendation-engine.mjs'),
    'src/recommendation-engine.js and public/recommendation-engine.mjs drifted apart',
  );
});

test('inlined theme matches src/qc-vault-theme.css', () => {
  const theme = read('src/qc-vault-theme.css').trim();
  assert.ok(
    indexHtml.includes(theme),
    'inlined #qcv-theme style drifted from src/qc-vault-theme.css',
  );
});

test('canonical app loads enhancements and recommendations as static assets', () => {
  assert.match(indexHtml, /<script src="\/qcv-enhancements\.js"><\/script>/);
  assert.match(indexHtml, /import\('\/recommendation-engine\.mjs'\)/);
  for (const asset of [
    'public/qcv-enhancements.js',
    'public/recommendation-engine.mjs',
    'public/manifest.webmanifest',
    'public/favicon.svg',
    'public/_headers',
    'public/robots.txt',
  ]) {
    assert.ok(existsSync(path.join(appRoot, asset)), `missing static asset ${asset}`);
  }
});

test('canonical app has the full feature set on both routes', () => {
  for (const marker of [
    'QCVEnhancements',
    'formatProductPrice',
    'renderSettings',
    'qcv-live-qc',
    'runQualitlySearch',
    'QCVRankRecommendations',
    'data-route="shipping"',
    'toggle-sidebar',
    'qcv-cats-expanded',
    'data-notifications-badge',
    'SAMPLE DATA',
    'qcv2-',
    'qcv-saved',
    'qcv-imported',
  ]) {
    assert.ok(indexHtml.includes(marker), `canonical app is missing ${marker}`);
  }
});

test('no dead legacy layers or fake promotions are served', () => {
  for (const banned of [
    '30% Coupon',
    '$500 Bonus',
    'class="app"',
    'qcv-redesign',
    'qcSellerInsights',
    '@import url',
  ]) {
    assert.ok(!indexHtml.includes(banned), `canonical app still contains ${banned}`);
  }
});

test('light monochrome meta, manifest and headers are consistent', () => {
  assert.match(indexHtml, /<meta name="theme-color" content="#ffffff">/);
  assert.match(indexHtml, /rel="canonical" href="https:\/\/qc-vault\.pages\.dev\/qc-vault"/);
  assert.match(indexHtml, /property="og:title"/);
  assert.match(indexHtml, /name="twitter:card"/);
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.theme_color, '#ffffff');
  assert.equal(manifest.background_color, '#ffffff');
  assert.ok(manifest.icons.length >= 1, 'manifest must declare at least one icon');
  const headers = read('public/_headers');
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /Referrer-Policy:/);
  assert.ok(!/Content-Security-Policy/i.test(headers), 'no CSP that could break inline scripts');
});

test('QC Sources page is removed and old links route home', () => {
  assert.ok(!indexHtml.includes('sources.html'), 'canonical app still links to sources.html');
  assert.ok(!indexHtml.includes('QC Sources'), 'canonical app still mentions QC Sources');
  assert.ok(!existsSync(path.join(appRoot, 'public/sources.html')), 'public/sources.html should be deleted');
  assert.match(indexHtml, /id==='sources'\|\|id==='source'\)id='home'/);
});

test('sidebar, hamburger and notifications are wired', () => {
  for (const marker of [
    'toggleSidebar', 'applySidebar', 'sidebar-collapsed', 'qcv-collapsed',
    'aria-controls="qcv-sidebar"', 'pushNotification', 'updateNotificationBadges',
    'toggle-categories', 'Explore', 'Help Center',
  ]) {
    assert.ok(indexHtml.includes(marker), `canonical app is missing ${marker}`);
  }
  assert.ok(!indexHtml.includes('id="qnav"'), 'duplicated pill navigation should be removed');
});

test('home hero is not duplicated by the page header', () => {
  assert.match(indexHtml, /if\(id==='home'\)return extra/);
  // Once in the hero markup, once in pageTitles for the document title.
  assert.equal(indexHtml.split('Find products. Check the evidence.').length - 1, 2);
});

test('liquid glass styles ship with solid and reduced-transparency fallbacks', () => {
  assert.match(indexHtml, /backdrop-filter: blur\(20px\) saturate\(160%\)/);
  assert.match(indexHtml, /@supports \(\(backdrop-filter: blur\(1px\)\)/);
  assert.match(indexHtml, /prefers-reduced-transparency: reduce/);
  assert.match(indexHtml, /prefers-reduced-motion: reduce/);
});
