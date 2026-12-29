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
  assert.match(indexHtml, /id==='sources'\|\|id==='source'\|\|id==='sellers'\)id='home'/);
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
  assert.match(indexHtml, /backdrop-filter: blur\(22px\) saturate\(185%\)/);
  assert.match(indexHtml, /@supports \(\(backdrop-filter: blur\(1px\)\)/);
  assert.match(indexHtml, /prefers-reduced-transparency: reduce/);
  assert.match(indexHtml, /prefers-reduced-motion: reduce/);
});

test('sidebar routes are unique so exactly one nav item can be active', () => {
  const aside = indexHtml.slice(
    indexHtml.indexOf('<aside class="qcv-sidebar"'),
    indexHtml.indexOf('</aside>'),
  );
  const routes = [...aside.matchAll(/class="qcv-sidebtn[^"]*" data-route="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(routes.length >= 15, `expected sidebar routes, got ${routes.length}`);
  assert.equal(new Set(routes).size, routes.length, `duplicate sidebar routes: ${routes.join(',')}`);
  assert.ok(routes.includes('history') && routes.includes('notifications'));
  assert.ok(routes.includes('guide') && routes.includes('help'));
  // Active marking is scoped to the sidebar/mobile navs, not every
  // data-route button on the page (top bar, footer, shelf links).
  assert.match(indexHtml, /querySelectorAll\('\.qcv-sidebar \[data-route\],\.qmobile \[data-route\]'\)/);
});

test('settings icon is a gear, not a sun/brightness icon', () => {
  assert.match(indexHtml, /M19\.4 15a1\.65 1\.65 0 0 0 \.33 1\.82/);
  assert.ok(!indexHtml.includes('M12 2.8v2.6'), 'old sun-like settings icon still present');
  assert.ok(!/toggle-theme|dark mode/i.test(indexHtml), 'unexpected theme toggle');
});

test('home shelves deduplicate products across sections', () => {
  assert.match(indexHtml, /seenShelfIds/);
  assert.equal(indexHtml.split('takeDistinct(').length - 1, 5); // 5 shelves incl. Recently viewed
  assert.match(indexHtml, /takeDistinctShelfItems/);
});

test('missing product images get a designed placeholder and one retry', () => {
  assert.match(indexHtml, /qimg-initial/);
  assert.match(indexHtml, /referrerpolicy="no-referrer"/);
  assert.match(indexHtml, /qcv-retry=1/);
  assert.match(indexHtml, /No image available/);
});

test('sidebar labels have room and the footer is pinned', () => {
  assert.match(indexHtml, /\.qcv-sidebar \{\n  display: flex; flex-direction: column; width: 224px/);
  assert.match(indexHtml, /#qcv-functional \{ padding-left: 224px/);
  assert.match(indexHtml, /\.qcv-sidefoot \{ flex: none;/);
  assert.match(indexHtml, /\.qcv-sidenav \{[^}]*overflow-y: auto/);
});

test('active nav items keep readable text on hover and focus', () => {
  // The base `#qcv-functional button:hover` ink rule must be outranked for
  // active sidebar items (white label on the black pill), mobile nav, and
  // pill nav.
  assert.match(indexHtml, /#qcv-functional \.qcv-sidebtn\.active:hover,/);
  assert.match(indexHtml, /#qcv-functional \.qcv-sidebtn\.active:focus-visible \{\n  background: linear-gradient\(180deg, #2b2b2b, #111\) !important;\n  color: #fff !important;/);
  assert.match(indexHtml, /\.qcv-sidebtn\.active:hover \.qcv-sidelabel/);
  assert.match(indexHtml, /\.qcv-sidebtn\.active:hover \.qcv-sideicon svg/);
  assert.match(indexHtml, /#qcv-functional \.qmobile button\.active:hover,/);
  assert.match(indexHtml, /#qcv-functional \.qnav button\.active:hover,/);
});

test('active category chip and active sidebar item keep readable contrast', () => {
  const theme = read('src/qc-vault-theme.css');
  for (const css of [indexHtml, theme]) {
    // Chip: black pill must beat the liquid-glass white .qchip background
    // (!important) in normal/hover/focus, with white label.
    assert.match(css, /#qcv-functional \.qchip\.active,\n#qcv-functional \.qchip\.active:hover,\n#qcv-functional \.qchip\.active:focus,\n#qcv-functional \.qchip\.active:focus-visible \{\n  background: linear-gradient\(180deg, #2b2b2b, #111\) !important;\n  color: #fff !important;\n  border-color: #111 !important;\n\}/);
    // Sidebar: active item incl. bottom-pinned footer items, white
    // label/icon on black in normal/hover/focus.
    assert.match(css, /#qcv-functional \.qcv-sidebtn\.active,\n#qcv-functional \.qcv-sidebtn\.active:hover,/);
    assert.match(css, /#qcv-functional \.qcv-sidebtn\.active \.qcv-sidelabel,/);
    assert.match(css, /#qcv-functional \.qcv-sidebtn\.active \.qcv-sideicon svg,/);
    assert.match(css, /\.qcv-sidebtn\.active:focus-visible \.qcv-sidelabel \{ color: #fff !important; \}/);
    assert.match(css, /\.qcv-sidebtn\.active:focus-visible \.qcv-sideicon svg \{ stroke: #fff !important; \}/);
  }
});

test('compact desktop sidebar fits main nav, Explore, Tools and footer at 800px height', () => {
  const theme = read('src/qc-vault-theme.css');
  const compact = theme.slice(theme.indexOf('Compact desktop sidebar'));
  assert.match(compact, /@media \(min-width: 1100px\)/);
  const px = (re) => Number(compact.match(re)[1]);
  const sidebarPad = px(/\.qcv-sidebar \{ padding: (\d+)px 12px (\d+)px/) ;
  const sidebarPadBottom = Number(compact.match(/\.qcv-sidebar \{ padding: \d+px 12px (\d+)px/)[1]);
  const brand = 19 * 1.15 + px(/\.qcv-sidebrand \{ padding: 0 10px (\d+)px/);
  const row = px(/\.qcv-sidebtn \{ min-height: (\d+)px/);
  const label = 11 * 1.2 + 7 + 3;
  const foot = px(/\.qcv-sidefoot \{ margin-top: (\d+)px/) + 7 + 1 + 3 * row;
  // Collapsed Explore: 9 main + 6 categories + Show more + 4 tools = 20 rows,
  // plus Explore and Tools section labels.
  const total = sidebarPad + sidebarPadBottom + brand + 20 * row + 2 * label + foot;
  assert.ok(total <= 800, `compact sidebar needs ${total.toFixed(1)}px, over an 800px viewport`);
});

test('home shelves dedupe by normalized name and image, not only id', () => {
  const enhancements = read('src/qcv-enhancements.js');
  assert.match(enhancements, /normalizeShelfName/);
  assert.match(enhancements, /seen\.has\(`name:\$\{nameKey\}`\)/);
  assert.match(enhancements, /seen\.has\(`img:\$\{imageKey\}`\)/);
  // Fallback path in the canonical app dedupes the same way, and the
  // recommendation pool is wide enough to backfill after dedupe.
  assert.match(indexHtml, /seenShelfIds\.has\('name:'\+n\)/);
  assert.match(indexHtml, /\{limit:120\}/);
});

test('300-seller directory page is removed and old links route home', () => {
  assert.ok(!indexHtml.includes('sellers.json'), 'canonical app still references sellers.json');
  assert.ok(!indexHtml.includes('data-route="sellers"'), 'canonical app still has a Sellers nav entry');
  assert.ok(!indexHtml.includes('qsellers-'), 'canonical app still has sellers search/filter UI');
  assert.ok(!indexHtml.includes('renderSellers'), 'canonical app still renders the sellers directory');
  assert.ok(!indexHtml.includes('300-seller'), 'canonical app still mentions the 300-seller directory');
  assert.ok(!indexHtml.includes('Browse sellers'), 'guide still links to the removed sellers page');
  assert.ok(!existsSync(path.join(appRoot, 'public/sellers.json')), 'public/sellers.json should be deleted');
  assert.match(indexHtml, /id==='sellers'\)id='home'/);
  const sitemap = read('public/sitemap.xml');
  assert.ok(!sitemap.includes('#/sellers'), 'sitemap still lists the removed sellers page');
  // Catalogue seller names/info stay: product cards and the individual
  // seller profile route are not part of the directory page.
  assert.ok(indexHtml.includes('sellerName'), 'catalogue seller names should stay');
  assert.ok(indexHtml.includes('function renderSeller(name)'), 'individual seller profile should stay');
});

test('catalogue, product and guide quality wiring is present', () => {
  assert.match(indexHtml, /Most QC references/);
  assert.match(indexHtml, /qcat-chips/);
  assert.match(indexHtml, /No products match these filters/);
  assert.match(indexHtml, /qbreadcrumbs/);
  assert.match(indexHtml, /Related products/);
  assert.match(indexHtml, /share-product/);
  assert.match(indexHtml, /watch-product/);
  assert.match(indexHtml, /Recently viewed/);
  assert.match(indexHtml, /data-saved-badge/);
  assert.match(indexHtml, /Frequently asked questions/);
  assert.match(indexHtml, /QC checklist/);
  assert.ok(existsSync(path.join(appRoot, 'public/sitemap.xml')));
});

test('built-in catalogue has no sample/demo products without QC', () => {
  const lines = indexHtml.split('\n').filter((l) => l.trim().startsWith('{id:'));
  assert.equal(lines.length, 191, 'built-in catalogue should contain 191 records');
  for (const line of lines) {
    assert.ok(!line.includes('demo:true'), `sample/demo record still present: ${line.slice(0, 80)}`);
    const qc = line.match(/\bqc:(\d+(?:\.\d+)?)/);
    assert.ok(qc && Number(qc[1]) > 0, `built-in record without QC references: ${line.slice(0, 80)}`);
  }
  for (const removed of [
    'Retro runner low-top sneaker',
    'Heavyweight washed zip hoodie',
    'Technical shell jacket',
    'Vintage graphic cotton tee',
    'Everyday crossbody shoulder bag',
    'Minimal steel bracelet watch',
    'Mesh panel running trainer',
    'Wireless gaming controller',
    'Relaxed fit straight denim',
    'Everyday fleece sweatpants',
    'Structured baseball cap',
    'Canvas weekend tote',
  ]) {
    assert.ok(!indexHtml.includes(removed), `removed sample product still present: ${removed}`);
  }
  assert.ok(!indexHtml.includes('12 records are sample'), 'stale sample copy remains');
  // User data paths stay intact: imported/saved products are restored from
  // localStorage regardless of QC count, and unknown product IDs route away.
  assert.ok(indexHtml.includes("restoreImported(get('imported',[]))"), 'imported-product restore missing');
  assert.ok(indexHtml.includes("toast('Product not found')"), 'removed-ID handling missing');
});

test('Discovery page is wired separately from the QC catalogue', () => {
  assert.ok(existsSync(path.join(appRoot, 'public/discovery.json')), 'discovery.json asset missing');
  const discovery = JSON.parse(read('public/discovery.json'));
  assert.equal(discovery.count, discovery.products.length, 'discovery count field must match records');
  assert.ok(discovery.products.length > 0, 'discovery dataset is empty');
  const ids = discovery.products.map((p) => p.product_id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate discovery product ids');
  for (const product of discovery.products) {
    for (const field of ['product_id', 'product_name', 'category', 'manufacturer',
      'product_url', 'quality_classification', 'source_reliability', 'research_date']) {
      assert.ok(field in product, `discovery record missing ${field}`);
    }
    assert.ok(['A', 'B', 'C', 'D'].includes(product.quality_classification),
      `bad quality classification ${product.quality_classification}`);
  }
  // If the research dataset is present locally, counts must agree exactly.
  const sourcePath = path.join(process.env.HOME || '', 'workspace/qc-vault-products/products.json');
  if (existsSync(sourcePath)) {
    const source = JSON.parse(readFileSync(sourcePath, 'utf8'));
    const rows = Array.isArray(source) ? source : source.products;
    assert.equal(discovery.products.length, rows.length,
      'discovery.json is stale vs products.json; run node scripts/build-discovery.mjs');
  }
  for (const marker of ['data-route="discovery"', "discovery:['RESEARCHED PRODUCTS','Discovery']",
    'qdiscovery-body', 'loadDiscovery', 'Browse Discovery', 'growing toward 10,000']) {
    assert.ok(indexHtml.includes(marker), `canonical app is missing ${marker}`);
  }
  assert.ok(read('public/sitemap.xml').includes('#/discovery'), 'sitemap missing discovery');
  const enhancements = read('src/qcv-enhancements.js');
  for (const marker of ['filterDiscovery', '/discovery.json', 'qdiscovery-search',
    'discovery-category', 'discovery-more', 'Evidence', 'not</b> QC-photo listings']) {
    assert.ok(enhancements.includes(marker), `enhancements missing ${marker}`);
  }
  // Clothing-first: Discovery defaults to Clothing, copy is honest about
  // earlier mixed batches, and counts are computed, not hardcoded.
  assert.ok(enhancements.includes("DISCOVERY_DEFAULT_CATEGORY = 'Clothing'"),
    'Discovery default category is not Clothing');
  assert.ok(enhancements.includes('category: DISCOVERY_DEFAULT_CATEGORY'),
    'Discovery state does not default to the clothing category');
  assert.ok(enhancements.includes('Clothing first:'),
    'Discovery intro does not lead with clothing');
  assert.ok(enhancements.includes('new batches are clothing-only'),
    'Discovery intro missing clothing-only batches note');
  assert.ok(indexHtml.includes('Discovery — researched clothing'),
    'home Discovery teaser does not lead with clothing');
});
