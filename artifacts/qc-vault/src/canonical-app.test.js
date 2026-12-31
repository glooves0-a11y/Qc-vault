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
  assert.match(indexHtml, /id==='sources'\|\|id==='source'\|\|id==='sellers'\|\|id==='discovery'\)id='home'/);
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
  // Collapsed Explore: 8 main + 6 categories + Show more + 4 tools = 19 rows,
  // plus Explore and Tools section labels.
  const total = sidebarPad + sidebarPadBottom + brand + 19 * row + 2 * label + foot;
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
  assert.match(indexHtml, /id==='sellers'\|\|id==='discovery'\)id='home'/);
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
  assert.equal(lines.length, 801, 'built-in catalogue should contain 191 existing + 233 QC-backed Taobao + 377 QC-backed 1688/Weidian clothing records');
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
  // Reddit/QC-site Taobao clothing batch: only QC-backed items catalogued.
  const added = lines.filter((l) => l.includes('reddit-qc'));
  assert.equal(added.length, 610, 'expected 233 QC-backed Taobao + 377 QC-backed 1688/Weidian clothing additions');
  // Batch 501-600: only qc_photographs-backed Taobao items added (IDs 1083-1098);
  // 1688/Weidian-labelled and no-QC records skipped.
  const batch501 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1083 && id <= 1098; });
  assert.equal(batch501.length, 16, 'expected 16 Batch 501-600 additions');
  for (const line of batch501) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 501-600 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  // Batch 601-700: only 1 qc_photographs-backed Taobao item added (ID 1099);
  // 1688/Weidian, no-QC and logo-flagged (Insoboyz letter-print) records skipped.
  const batch601 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1099 && id <= 1099; });
  assert.equal(batch601.length, 1, 'expected 1 Batch 601-700 addition');
  for (const line of batch601) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 601-700 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  assert.ok(!indexHtml.includes('Insoboyz Letter Print Jogging Pants'), 'logo-flagged Batch 601-700 item added');
  // Batch 701-800: only 2 qc_photographs-backed Taobao items added (IDs 1100-1101);
  // 1688/Weidian, no-QC and logo-flagged (classic polo, pony-embroidery check) records skipped.
  const batch701 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1100 && id <= 1101; });
  assert.equal(batch701.length, 2, 'expected 2 Batch 701-800 additions');
  for (const line of batch701) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 701-800 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  assert.ok(!indexHtml.includes('710444688840'), 'logo-flagged Batch 701-800 polo added');
  // Batch 801-900: 0 qc_photographs-backed Taobao items added; all 29
  // QC-backed records were 1688/Weidian-labelled and the other 71 had no
  // qc_photographs.
  for (const skipped of ['5357460006', '981676179776', '7704772525', '905659406647']) {
    assert.ok(!indexHtml.includes(skipped), `1688/Weidian Batch 801-900 item added: ${skipped}`);
  }
  // Batch 901-1000: 0 qc_photographs-backed Taobao items added; all 20
  // QC-backed records were 1688/Weidian-labelled (17 1688, 3 Weidian) and
  // the other 80 had no qc_photographs. (7874920838 and 713591529579 were
  // later added by the 2026-12-30 1688/Weidian backfill, IDs 1234-1610.)
  for (const skipped of ['1092176042293', '7785096489']) {
    assert.ok(!indexHtml.includes(skipped), `1688/Weidian Batch 901-1000 item added: ${skipped}`);
  }
  // Batch 1101-1200: 15 qc_photographs-backed Taobao items added (IDs
  // 1102-1116); 36 QC-backed 1688/Weidian, 44 no-QC and 5 logo-flagged
  // (logo/trademark/label-check) Taobao records skipped.
  const batch1101 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1102 && id <= 1116; });
  assert.equal(batch1101.length, 15, 'expected 15 Batch 1101-1200 additions');
  for (const line of batch1101) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1101-1200 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['814477238859', '655643608446', '596525730300', '815290883272', '958827579425']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1101-1200 item added: ${skipped}`);
  }
  // Batch 1201-1300: 14 qc_photographs-backed Taobao items added (IDs
  // 1117-1130); 32 QC-backed 1688/Weidian, 50 no-QC and 4 logo-flagged
  // (lettering/artwork-check) Taobao records skipped.
  const batch1201 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1117 && id <= 1130; });
  assert.equal(batch1201.length, 14, 'expected 14 Batch 1201-1300 additions');
  for (const line of batch1201) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1201-1300 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['999132559076', '1029208331723', '991462690874', '783702161369']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1201-1300 item added: ${skipped}`);
  }
  // Batch 1301-1400: 11 qc_photographs-backed Taobao items added (IDs
  // 1131-1141); 44 QC-backed 1688/Weidian, 42 no-QC and 3 logo-flagged
  // (print/patch/branding-check) Taobao records skipped.
  const batch1301 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1131 && id <= 1141; });
  assert.equal(batch1301.length, 11, 'expected 11 Batch 1301-1400 additions');
  for (const line of batch1301) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1301-1400 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['798994758233', '918209452215', '1008231959984']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1301-1400 item added: ${skipped}`);
  }
  // Batch 1401-1500: 5 qc_photographs-backed Taobao items added (IDs
  // 1142-1146); 47 QC-backed 1688/Weidian and 48 no-QC records skipped,
  // no logo-flagged Taobao records among the QC-backed Taobao items.
  const batch1401 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1142 && id <= 1146; });
  assert.equal(batch1401.length, 5, 'expected 5 Batch 1401-1500 additions');
  for (const line of batch1401) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1401-1500 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  // Batch 1501-1600: 15 qc_photographs-backed Taobao items added (IDs
  // 1147-1161); 27 QC-backed 1688/Weidian, 54 no-QC and 4 logo-flagged
  // (patch/design/branding/logo checks) Taobao records skipped.
  const batch1501 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1147 && id <= 1161; });
  assert.equal(batch1501.length, 15, 'expected 15 Batch 1501-1600 additions');
  for (const line of batch1501) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1501-1600 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['735231493929', '877002480224', '818914758725', '1032493683006']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1501-1600 item added: ${skipped}`);
  }
  // Batch 1601-1700: 14 qc_photographs-backed Taobao items added (IDs
  // 1162-1175); 23 QC-backed 1688/Weidian, 58 no-QC and 5 logo-flagged
  // (designer-copy/branding/print/logo checks) Taobao records skipped.
  const batch1601 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1162 && id <= 1175; });
  assert.equal(batch1601.length, 14, 'expected 14 Batch 1601-1700 additions');
  for (const line of batch1601) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1601-1700 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['777314338502', '1020174425917', '825544561168', '892616416451', '1009176473934']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1601-1700 item added: ${skipped}`);
  }
  // Batch 1701-1800: 7 qc_photographs-backed Taobao items added (IDs
  // 1176-1182); 21 QC-backed 1688/Weidian, 66 no-QC and 6 logo-flagged
  // (artwork/branding/embroidery/print/logo/designer-copy checks) Taobao
  // records skipped.
  const batch1701 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1176 && id <= 1182; });
  assert.equal(batch1701.length, 7, 'expected 7 Batch 1701-1800 additions');
  for (const line of batch1701) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1701-1800 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['974134104544', '906568718853', '909462910902', '774048565832', '839174614258', '640884345082']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1701-1800 item added: ${skipped}`);
  }
  // Batch 1801-1900: 1 qc_photographs-backed Taobao item added (ID 1183);
  // 12 QC-backed 1688/Weidian, 86 no-QC and 1 logo-flagged
  // (verify front has no logo/motif) Taobao record skipped.
  const batch1801 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1183 && id <= 1183; });
  assert.equal(batch1801.length, 1, 'expected 1 Batch 1801-1900 addition');
  for (const line of batch1801) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1801-1900 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  assert.ok(!indexHtml.includes('1007429668941'), 'logo-flagged Batch 1801-1900 item added');
  // Batch 1901-2000: 4 qc_photographs-backed Taobao items added (IDs
  // 1184-1187); 49 QC-backed 1688/Weidian, 45 no-QC and 2 logo-flagged
  // (verify no brand logo/copy) Taobao records skipped.
  const batch1901 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1184 && id <= 1187; });
  assert.equal(batch1901.length, 4, 'expected 4 Batch 1901-2000 additions');
  for (const line of batch1901) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 1901-2000 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['892518151608', '908304072943']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 1901-2000 item added: ${skipped}`);
  }
  // Batch 2001-2100: 6 qc_photographs-backed Taobao items added (IDs
  // 1188-1193); 25 QC-backed 1688/Weidian, 62 no-QC and 7 logo-flagged
  // (verify no brand logo/copy) Taobao records skipped.
  const batch2001 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1188 && id <= 1193; });
  assert.equal(batch2001.length, 6, 'expected 6 Batch 2001-2100 additions');
  for (const line of batch2001) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2001-2100 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['995020534875', '845394829387', '675559773095', '844800121291', '911591183138', '684421234427', '909527027454']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 2001-2100 item added: ${skipped}`);
  }
  // Batch 2101-2200: 1 qc_photographs-backed Taobao item added (ID 1194);
  // 25 QC-backed 1688/Weidian, 72 no-QC and 2 logo-flagged
  // ('trendy brand' logo-check) Taobao records skipped.
  const batch2101 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1194 && id <= 1194; });
  assert.equal(batch2101.length, 1, 'expected 1 Batch 2101-2200 addition');
  for (const line of batch2101) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2101-2200 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['923703149294', '829293288507']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 2101-2200 item added: ${skipped}`);
  }
  // Batch 2201-2300: 2 qc_photographs-backed Taobao items added (IDs
  // 1195-1196); 15 QC-backed 1688/Weidian, 82 no-QC and 1 logo-flagged
  // ('ins Trendy Brand' logo-check) Taobao record skipped.
  const batch2201 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1195 && id <= 1196; });
  assert.equal(batch2201.length, 2, 'expected 2 Batch 2201-2300 additions');
  for (const line of batch2201) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2201-2300 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  assert.ok(!indexHtml.includes('673519715968'), 'logo-flagged Batch 2201-2300 item added');
  // Batch 2301-2400: 3 qc_photographs-backed Taobao items added (IDs
  // 1197-1199); 42 QC-backed 1688 records, 50 records with no
  // qc_photographs evidence and 5 logo-flagged (logo-risk/branding-check)
  // Taobao records skipped.
  const batch2301 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1197 && id <= 1199; });
  assert.equal(batch2301.length, 3, 'expected 3 Batch 2301-2400 additions');
  for (const line of batch2301) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2301-2400 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['824024181248', '922083273215', '952606434192', '1028753487819', '769598783092']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 2301-2400 item added: ${skipped}`);
  }
  // Batch 2401-2500: 8 qc_photographs-backed Taobao items added (IDs
  // 1200-1207); 47 QC-backed 1688/Weidian records (36 1688, 11 Weidian)
  // and 45 records with no qc_photographs skipped; no logo-flagged
  // records among the QC-backed Taobao items.
  const batch2401 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1200 && id <= 1207; });
  assert.equal(batch2401.length, 8, 'expected 8 Batch 2401-2500 additions');
  for (const line of batch2401) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2401-2500 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  // Batch 2501-2600: 7 qc_photographs-backed Taobao items added (IDs
  // 1208-1214); 30 QC-backed 1688/Weidian records (26 1688, 4 Weidian),
  // 2 QC-backed non-Taobao records and 61 records with no qc_photographs
  // skipped; no logo-flagged records among the QC-backed Taobao items.
  const batch2501 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1208 && id <= 1214; });
  assert.equal(batch2501.length, 7, 'expected 7 Batch 2501-2600 additions');
  for (const line of batch2501) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2501-2600 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  // Batch 2601-2700: 3 qc_photographs-backed Taobao items added (IDs
  // 1215-1217); 27 QC-backed 1688/Weidian records (25 1688, 2 Weidian),
  // 3 QC-backed non-Taobao records, 64 records with no qc_photographs
  // and 3 logo-flagged (verify no logo/branding, verify plain/no logo)
  // Taobao records skipped.
  const batch2601 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1215 && id <= 1217; });
  assert.equal(batch2601.length, 3, 'expected 3 Batch 2601-2700 additions');
  for (const line of batch2601) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2601-2700 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['737901319702', '761749956886', 'IDLT Pre-Dyed 310g']) {
    assert.ok(!indexHtml.includes(skipped), `logo-flagged Batch 2601-2700 item added: ${skipped}`);
  }
  // Batch 2701-2800: 5 qc_photographs-backed Taobao items added (IDs
  // 1218-1222); 35 QC-backed 1688/Weidian records (23 1688, 12 Weidian),
  // 6 QC-backed platform-unverified records, 41 records with no
  // qc_photographs and 13 logo/print-flagged (verify no
  // logo/branding/print-originality before publishing) Taobao records
  // skipped.
  const batch2701 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1218 && id <= 1222; });
  assert.equal(batch2701.length, 5, 'expected 5 Batch 2701-2800 additions');
  for (const line of batch2701) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 2701-2800 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['852400435273', '985435246293', '983264289760', '893196430512', '762507329404', 'Minimalist Shark Graffiti', 'Flame Arm Element', 'IDLT Fleece-Lined Short']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 2701-2800 item added: ${skipped}`);
  }
  // Batch 2801-2900: 0 items added (catalogue stays at 413, IDs still end
  // at 1222). Of 100 records, 50 have qc_photographs: 25 are 1688/Weidian
  // (23 1688, 2 Weidian) and all 25 QC-backed Taobao records carry a
  // logo/print verify-before-publishing flag (verify no logo/graphic
  // copy, embroidery-motif, Championship/Fog branding checks), so they
  // were skipped under the same rule as prior batches; the remaining 50
  // records have no qc_photographs.
  // (IDs above 1222 belong to Batch 3201-3300; skipped-item checks below.)
  for (const skipped of ['747951505729', '857970723182', '1094986269002', '1043675877315', '800730211778', '800776279759', '1046665056979', '622741344038', '1016215732784', '656664337080', '609557178678', 'Fat Tiger Championship', 'Fog Solid Color Crewneck', 'Pw018 Waffle', 'Rosederosee', 'Kai Zhu Li', 'Heavy Embroidery Y2K']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 2801-2900 item added: ${skipped}`);
  }
  // Batch 2901-3000: 0 items added (catalogue stays at 413, IDs still end
  // at 1222). Of 100 records, 51 have qc_photographs: 27 are 1688/Weidian
  // (23 1688, 4 Weidian) and all 24 QC-backed Taobao records carry a
  // logo/print verify-before-publishing flag (generic verify no
  // logo/graphic copy, plus Erd lettering, slogan-print and Fog Style
  // coded-brand checks), so they were skipped under the same rule as
  // prior batches pending the user's generic-flag decision; the
  // remaining 49 records have no qc_photographs.
  // (IDs above 1222 belong to Batch 3201-3300; skipped-item checks below.)
  for (const skipped of ['968734752496', '981925583624', '684632053297', '625359970266', '858692872576', '971295617899', '858430021668', '763390161377', '680412581654', '1012905191692', '696603619733', '983880628084', '625075749514', '998181543609', 'Erd New Vintage', 'Protocol Index Talk', 'Cddd Long-Sleeve', 'Autonomous 25Ss']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 2901-3000 item added: ${skipped}`);
  }
  // Batch 3001-3100: 0 items added (catalogue stays at 413, IDs still end
  // at 1222). Of 100 records, 51 have qc_photographs: 35 are 1688/Weidian
  // (27 1688, 8 Weidian), 4 are platform-unverified FindQC records, and
  // all 12 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic verify no logo/graphic copy,
  // plus Saint Alexander lettering, designer-copy, embroidery-logo,
  // trucker arcuate/tab, branded-tartan, hardware-logo, archive-designer
  // and On Running similars checks), so they were skipped under the same
  // rule as prior batches pending the user's generic-flag decision; the
  // remaining 49 records have no qc_photographs.
  // (IDs above 1222 belong to Batch 3201-3300; skipped-item checks below.)
  for (const skipped of ['973657194855', '960112723028', '1044337651634', '1075391282841', '1005143642971', '981351016941', '740644763703', '915093685955', 'Saint Alexander Tracksuit', 'Kaslead Slim-Fit', 'Richbro Trucker', 'Cabinet 399', 'Madwitch Retro', 'Number One Player Handmade', 'Lightweight UPF50']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3001-3100 item added: ${skipped}`);
  }
  // Batch 3101-3200: 0 items added (catalogue stays at 413, IDs still end
  // at 1222). Of 100 records, 64 have qc_photographs: 50 are 1688/Weidian
  // (38 1688, 12 Weidian), 9 are platform-unverified FindQC records, and
  // all 5 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (coded-brand seller jeans, generic
  // verify logo/graphic copy on the Art Fashion/Jhyq tees, and floral /
  // printed-dress print-originality FLAGs), so they were skipped under
  // the same rule as prior batches pending the user's generic-flag
  // decision; the remaining 36 records have no qc_photographs.
  // (IDs above 1222 belong to Batch 3201-3300; skipped-item checks below.)
  for (const skipped of ['768461173289', '1037154818785', 'Art Fashion Solid Color', 'Jhyq Basic Breathable', 'Niche Floral Strapless', 'French Court-Style Lace Trim']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3101-3200 item added: ${skipped}`);
  }
  // Batch 3201-3300: 2 items added (IDs 1223-1224; catalogue 415). Of
  // 100 records, 43 have qc_photographs: 26 are 1688/Weidian (21 1688,
  // 5 Weidian), 3 are platform-unverified FindQC records, and 14 are
  // Taobao. 12 of the Taobao records carry a logo/print
  // verify-before-publishing flag (generic verify logo/graphic copy on
  // the hoodies/sweaters, butterfly-motif and embroidery-logo checks)
  // and were skipped under the same rule as prior batches pending the
  // user's generic-flag decision; the 2 added dresses carry only
  // colour-mismatch flags (title colour vs black QC), noted in their
  // descriptions. The remaining 57 records have no qc_photographs.
  const batch3201 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1223 && id <= 1224; });
  assert.equal(batch3201.length, 2, 'expected 2 Batch 3201-3300 additions');
  for (const line of batch3201) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 3201-3300 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['747692967232', '1078075609491', 'MRCYC Half-Zip', 'MRCYC Striped', 'Y2K Street Hoodie', 'Twist Knit Wool', 'Butterfly Embroidered', 'Italian-Style Lapel', 'Letter Patches', 'Printed Letter Loose']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3201-3300 item added: ${skipped}`);
  }
  // Batch 3301-3400: 6 items added (IDs 1225-1230; catalogue 421). Of
  // 100 records, 68 have qc_photographs: 45 are 1688/Weidian (35 1688,
  // 10 Weidian), 2 are platform-unverified FindQC records, and 21 are
  // Taobao. 15 of the Taobao records carry a logo/print
  // verify-before-publishing flag (generic verify no logo/graphic copy,
  // skull/butterfly print, designer/named-brand and pony-embroidery
  // checks) and were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the 6 added
  // jumpsuits/dresses carry no logo/print flag. The remaining 32
  // records have no qc_photographs.
  const batch3301 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1225 && id <= 1230; });
  assert.equal(batch3301.length, 6, 'expected 6 Batch 3301-3400 additions');
  for (const line of batch3301) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 3301-3400 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['Lgb Visual Style', 'Aloneadv European', 'Skull Butterfly Cardigan', 'Oneofyou Dark', 'No Faith Studios Multi-Button', 'Outdoor Tactical Waterproof Laminated Poncho']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3301-3400 item added: ${skipped}`);
  }
  // Batch 3401-3500: 0 items added (catalogue stays at 421, IDs still end
  // at 1230). Of 100 records, 68 have qc_photographs: 47 are 1688/Weidian
  // (35 1688, 12 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // verify patch/hardware/branding/logo checks on the jeans, pants, tees,
  // hoodie, tank, jumpsuit and cardigan; embroidery/stripe placement
  // checks on the Hanfu and skirt suit; named-brand authorisation FLAGs
  // on the Etheria cardigan and Protocol Index Detroit jacket; logo/patch
  // and stripe/logo FLAGs on the work jacket and striped shorts), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 32 records have no
  // qc_photographs.
  for (const skipped of ["Tailang's Shop American Retro Wide-Leg", 'Fyredwrld Original White', '350g Union Kingdom Baggy', 'Mrcyc Henry', 'Digital Black Long Sleeve', '90S90S90S', 'Hanru Chuhui', 'Rockmore American', 'Etheria Light Gray', 'Protocol Index Washed', '55041904']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3401-3500 item added: ${skipped}`);
  }
  // Batch 3501-3600: 3 items added (IDs 1231-1233; catalogue 424). Of
  // 100 records, 72 have qc_photographs: 46 are 1688/Weidian (29 1688,
  // 17 Weidian), 2 are platform-unverified FindQC records, and 24 are
  // Taobao. 21 of the Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware branding, chest-branding/embossed-motif/pony-embroidery,
  // named-brand authorisation and print-originality checks, plus the
  // blazer-button hardware check) and were skipped under the same rule
  // as prior batches pending the user's generic-flag decision; the 3
  // added dress/sets carry no logo/print flag. The remaining 28
  // records have no qc_photographs.
  const batch3501 = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1231 && id <= 1233; });
  assert.equal(batch3501.length, 3, 'expected 3 Batch 3501-3600 additions');
  for (const line of batch3501) {
    assert.ok(line.includes('platform:"Taobao"'), `Batch 3501-3600 record not Taobao: ${line.slice(0, 80)}`);
    assert.ok(!/qcSourceUrl:"[^"]*(1688|weidian)/i.test(line), `1688/Weidian QC source added: ${line.slice(0, 80)}`);
  }
  for (const skipped of ['Fyredwrld Loose Washed Jeans', 'Oo Long-Sleeve Sweatshirt', 'Cabinet 319', 'Republic of China Style Vest', 'Indigowhale', 'Woodpecker Men White', 'Korean Dongdaemun Petite Vest', 'Cable-Knit Cotton Quarter-Zip']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3501-3600 item added: ${skipped}`);
  }
  // Batch 3601-3700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 71 have qc_photographs: 50 are 1688/Weidian
  // (31 1688, 19 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims; lace/checkered/embroidery print-originality FLAGs; logo-
  // labelled QC shots on two dresses; buttons/hardware checks; named-
  // maker authorisation FLAGs on the Boyue vest and Bmc Nofaith parka;
  // Chanel-style tweed interlocking-logo button check), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 29 records have no
  // qc_photographs.
  for (const skipped of ['Aa Lolita Fashion] New 12m', 'Shorty Idea LAOSHU', "Men's Sports Casual Jogger Pants with Tapered Cuffs", 'Etheria Leopard Print', 'Dreamy Louvre', 'Boyue Men', 'Tweed Short Jacket for Women 2025', 'Bmc Nofaith', 'Champagne-Colored Evening Dress']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3601-3700 item added: ${skipped}`);
  }
  // Batch 3701-3800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 94 have qc_photographs: 69 are 1688/Weidian
  // (52 1688, 17 Weidian), 1 is platform-unverified, and 24 are Taobao.
  // All 24 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims; hardware, plaid/print,
  // rhinestone-embellishment, lace and wave-point print-originality
  // FLAGs; pony-logo-heavy half-zip pool and Weidong branding checks),
  // so they were skipped under the same rule as prior batches pending
  // the user's generic-flag decision; the remaining 6 records have no
  // qc_photographs.
  for (const skipped of ['Dingpin In-Stock Double Knee', "Men's Linen Short Men's Linen Shorts", 'Gray Horse Long Sleeve', 'Customized Trendy Style All-Over Printed', 'Ahagaga European', 'Wave Point Casual Short-Sleeve', 'Black Baseball Uniform with White Sleeves', 'Sports Fishing Vest, Breathable', 'Weidong Pulse Professional Basketball Socks']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3701-3800 item added: ${skipped}`);
  }
  // Batch 3801-3900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 92 have qc_photographs: 67 are 1688/Weidian
  // (54 1688, 13 Weidian) and 25 are Taobao. All 25 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims; embroidery/lace/floral print-originality FLAGs; LAOSHU,
  // Sei Jauiq, Tmor and Wrels label/branding checks; designer-copy and
  // trendy-brand logo checks), so they were skipped under the same rule
  // as prior batches pending the user's generic-flag decision; the
  // remaining 8 records have no qc_photographs.
  for (const skipped of ['Double R Dark Blue Corduroy', 'Original Design Tweed Pearl Chain', 'Loose Thick Material Chino Xx001', 'Fyredwrld Comfortable and Stylish', 'Blank Map American Vintage Ribbed', 'LAOSHU Backless Top', 'Sei Jauiq', 'Tmor Autumn and Winter Workwear', 'Vless Wool Double-Breasted', "Women's Fencing Jacket", 'Motorcycle Girl Heavy Industry', 'Wrels Marathon Socks']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3801-3900 item added: ${skipped}`);
  }
  // Batch 3901-4000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 36 are 1688/Weidian
  // (22 1688, 14 Weidian), 6 are platform-unverified, and 32 are Taobao.
  // All 32 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims; print/lettering/embroidery
  // originality FLAGs; Trendy Brand, Fm, Ve2 and Tabbic branding checks;
  // Polo pony-logo and gift-box branding checks), so they were skipped
  // under the same rule as prior batches pending the user's generic-flag
  // decision; the remaining 26 records have no qc_photographs.
  for (const skipped of ['Thorn Rose Baggy', 'Mobius V2 Baggy', 'Rtimfd Vintage Fruit', 'Idlt Paper Yarn', 'Ve2 Show Pioneer', 'Tabbic 26Ss', 'Polo Beach Shorts', 'Gift Box Socks', 'Embroidered Letter Logo']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 3901-4000 item added: ${skipped}`);
  }
  // Batch 4001-4100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 86 have qc_photographs: 57 are 1688/Weidian
  // (42 1688, 15 Weidian), 3 are platform-unverified, and 26 are Taobao.
  // All 26 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims; heart-motif designer-logo,
  // Colehenr/Cabinet/Pusumede named-brand, lace/print-originality,
  // coded-style-number and hardware checks), so they were skipped
  // under the same rule as prior batches pending the user's generic-flag
  // decision; the remaining 14 records have no qc_photographs.
  for (const skipped of ['Little Heart Striped', 'Colehenr White Stripesd', 'Pusumede High-End Velvet', 'Cabinet 799', 'Cabinet 529', 'Blood Supply Original', 'Heza Slightly Plump', 'Seamless One-Piece Panties', 'Cross-Patterned Distressed Tassel', 'Winter Softshell Pants']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4001-4100 item added: ${skipped}`);
  }
  // Batch 4101-4200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 71 have qc_photographs: 39 are 1688/Weidian
  // (33 1688, 6 Weidian), 9 are platform-unverified, and 23 are Taobao.
  // All 23 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims, incl. the Idlt Silhouette
  // 400g sweatshirt and striped long-sleeve tee exact-QC items), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 29 records have no
  // qc_photographs.
  for (const skipped of ['Idlt Silhouette Sweatshirt 400g', 'Red-Edged Denim with a Dull Finish', 'Xanvas Three-Color', 'Fyredwrld Red-Ear Scimitar', 'Rinmei Mori-Style', 'Cultum Commuter Casual Slim-Fit Suit Vest', 'Adwysd Sun-Rolled', 'Two-Color Sweatshirt with Star String']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4101-4200 item added: ${skipped}`);
  }
  // Batch 4201-4300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 88 have qc_photographs: 41 are 1688/Weidian
  // (24 1688, 17 Weidian), 17 are platform-unverified, and 30 are Taobao.
  // All 30 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims; pig-motif, floral-print,
  // embellishment and swimwear logo/print FLAGs), so they were skipped
  // under the same rule as prior batches pending the user's generic-flag
  // decision; the remaining 12 records have no qc_photographs.
  for (const skipped of ['Casual Letter Retro Printed Shorts', 'Cabinet 299!', 'Bum【Chinese Mastermind】', 'Romon Groom Suit', 'Idlt 15oz Detroit Cotton Jacket', 'Cabinet 799! 2025 Autumn', 'Swimwear Bikini Women Swim suit']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4201-4300 item added: ${skipped}`);
  }
  // Batch 4301-4400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 66 have qc_photographs: 31 are 1688/Weidian
  // (18 1688, 13 Weidian), 1 is platform-unverified, and 34 are Taobao.
  // All 34 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify logo/print/patch/
  // hardware/label branding and fibre claims; embroidered-logo, LAOSHU,
  // Cabinet/No Faith Studios named-brand, alpaca/fur fibre and swimwear
  // stripe-originality checks), so they were skipped under the same rule
  // as prior batches pending the user's generic-flag decision; the
  // remaining 34 records have no qc_photographs.
  for (const skipped of ['Ro Style Trendy Dark Multi-Pocket', 'Taichiism Suede Pleated', 'Let Me See LAOSHU', 'Idlt High-Quality Silhouette Pullover', 'Fyredwrld Retro Plaid Patchwork', 'No Illusions X Mrs. Chen', '2025 Alpaca Cloud Sweater', 'Cabinet 1.3W Z Series', 'No Faith Studios Lambswool Suede Biker', 'Jiao Nei Heat Pi 5 Series']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4301-4400 item added: ${skipped}`);
  }
  // Batch 4401-4500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 78 have qc_photographs: 43 are 1688/Weidian
  // (37 1688, 6 Weidian) and 35 are Taobao. All 35 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, some also coded-brand/replica risk), so they were skipped
  // under the same rule as prior batches pending the user's generic-flag
  // decision; the remaining 22 records have no qc_photographs.
  for (const skipped of ['Special Offer 23Fw Pleated Shorts', 'Oakmoo', 'Holidayqueen Black and White Plaid Dress', 'ILNya', 'Luxury Plush Unisex Bathrobe', 'Pp Meow Studio', 'Square Peony Midsummer']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4401-4500 item added: ${skipped}`);
  }
  // Batch 4501-4600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 80 have qc_photographs: 61 are 1688/Weidian
  // (46 1688, 15 Weidian), 6 are platform-unverified and 13 are Taobao.
  // All 13 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims, some also
  // designer-copy/coded-brand risk), so they were skipped under the same
  // rule as prior batches pending the user's generic-flag decision; the
  // remaining 20 records have no qc_photographs.
  for (const skipped of ['Tabbic Lake Blue', 'Betweenandx Ollie Frog', 'Ys Independent Light', "Tailang's Shop Autumn American Retro Airplane Buckle"]) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4501-4600 item added: ${skipped}`);
  }
  // Batch 4601-4700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 88 have qc_photographs: 71 are 1688/Weidian
  // (48 1688, 23 Weidian) and 17 are Taobao. All 17 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 12 records
  // have no qc_photographs.
  for (const skipped of ['Boting Foreign Trade', 'Cabinet 329', 'Ys Independent Spring/Summer', 'Cezphison', 'Woostop Retro Black', 'Curiouscat Autumn and Winter Retro Lace', 'Ghostly Girl in a Black', 'Winter Casual and Versatile Unisex down Jacket', 'Custom-Dyed Fabric']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4601-4700 item added: ${skipped}`);
  }
  // Batch 4701-4800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 68 have qc_photographs: 43 are 1688/Weidian
  // (36 1688, 7 Weidian) and 25 are Taobao. All 25 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, some also named-outfit/designer-wording checks), so they
  // were skipped under the same rule as prior batches pending the
  // user's generic-flag decision; the remaining 32 records have no
  // qc_photographs.
  for (const skipped of ['Printed Straight Leg Denim Pants for Women', 'Etheria Embroidered Preserved Flower', 'Mobius Dragon Jorts', 'Custom Skull M-Style', 'Audwyn Custom Fabric', 'Lamb Wool Sweatshirt for Men', 'Richill Melancholy', 'Anxious Rabbit Lolita']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4701-4800 item added: ${skipped}`);
  }
  // Batch 4801-4900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 48 are 1688/Weidian
  // (34 1688, 14 Weidian) and 26 are Taobao. All 26 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 26 records
  // have no qc_photographs.
  for (const skipped of ['kumikumi French', 'Rabbit.B', 'Startexceedend', 'Vlabmade', 'Baolaidie', 'Aa Lolita Fashion']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4801-4900 item added: ${skipped}`);
  }
  // Batch 4901-5000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 64 have qc_photographs: 48 are 1688/Weidian
  // (32 1688, 16 Weidian) and 16 are Taobao. All 16 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 36 records
  // have no qc_photographs.
  for (const skipped of ["Women's Pocket Shark Pants", 'Japanese-Style Vintage Set for Women', 'Haining Autumn New Genuine Leather Jacket', 'European and American Cuff Bead Cardigan', 'Personalized Custom Denim Cotton Jacket', 'New Plus Size Sexy Solid Color Halter']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 4901-5000 item added: ${skipped}`);
  }
  // Batch 5001-5100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 50 are 1688/Weidian
  // (42 1688, 8 Weidian) and 24 are Taobao. All 24 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 26 records
  // have no qc_photographs.
  for (const skipped of ['Thirteen Lines Suit Skirt', 'White Cake Skirt for Women', 'Geechoosemoney', 'Milui Retro', 'Cabinet 329', 'Brown Double-Sided Cashmere Coat']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5001-5100 item added: ${skipped}`);
  }
  // Batch 5101-5200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 72 have qc_photographs: 48 are 1688/Weidian
  // (40 1688, 8 Weidian) and 24 are Taobao. All 24 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 28 records
  // have no qc_photographs.
  for (const skipped of ['19Studio Wayneprince', 'Etheria Striped Fleece', 'Chipchipshop', 'Cabinet 399', 'Snowproof Khaki Snowboard', '852Lolita']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5101-5200 item added: ${skipped}`);
  }
  // Batch 5201-5300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 93 have qc_photographs: 52 are 1688/Weidian
  // (40 1688, 12 Weidian), 9 are platform-unverified and 32 are Taobao.
  // All 32 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 7 records have no qc_photographs.
  for (const skipped of ['Snowproof Solid', 'Filfr Retro', 'Vujade012', 'Twomoons', 'Acestudios', 'Onewash Selvedge']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5201-5300 item added: ${skipped}`);
  }
  // Batch 5301-5400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 95 have qc_photographs: 51 are 1688/Weidian
  // (41 1688, 10 Weidian), 12 are platform-unverified and 32 are Taobao.
  // All 32 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 5 records have no qc_photographs.
  for (const skipped of ['Cabinet 139', 'Xu Quai', 'Oakmoo', 'Lolitaroji', 'Dukeen', 'Sososry']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5301-5400 item added: ${skipped}`);
  }
  // Batch 5401-5500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 93 have qc_photographs: 47 are 1688/Weidian
  // (33 1688, 14 Weidian), 29 are platform-unverified and 17 are Taobao.
  // All 17 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 7 records have no qc_photographs.
  for (const skipped of ['Slight Vogue', 'Chemical Girl', 'Zuo Yin Situ', 'Cabinet 549', 'Cabinet 699', 'Earth Store Soft']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5401-5500 item added: ${skipped}`);
  }
  // Batch 5501-5600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 91 have qc_photographs: 44 are 1688/Weidian
  // (31 1688, 13 Weidian), 23 are platform-unverified and 24 are Taobao.
  // All 24 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 9 records have no qc_photographs.
  for (const skipped of ['Double Arrowhead Cushion', 'Syn Pro Tech', 'Xanvas Intellectual', 'Blood Supply Original', 'Fentengkean', 'Vlabmade']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5501-5600 item added: ${skipped}`);
  }
  // Batch 5601-5700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 84 have qc_photographs: 56 are 1688/Weidian
  // (46 1688, 10 Weidian), 5 are platform-unverified and 23 are Taobao.
  // All 23 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 16 records have no qc_photographs.
  for (const skipped of ['New Golf Men', 'Vintage Old-Style Striped', 'Summer Thin Cotton and Linen Suit', 'Heavy Wool Knitted Large Shawl', 'Gothic Rose Original']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5601-5700 item added: ${skipped}`);
  }
  // Batch 5701-5800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 90 have qc_photographs: 56 are 1688/Weidian
  // (42 1688, 14 Weidian) and 34 are Taobao. All 34 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 10 records
  // have no qc_photographs.
  for (const skipped of ['Overseas Orders Tail Goods', 'Cabinet 419', 'Solva', 'Lifegoeson', 'Kittybxllet', 'Madwitch Summer']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5701-5800 item added: ${skipped}`);
  }
  // Batch 5801-5900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 90 have qc_photographs: 61 are 1688/Weidian
  // (37 1688, 24 Weidian) and 29 are Taobao. All 29 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 10 records
  // have no qc_photographs.
  for (const skipped of ['Little D Embroidered', 'Feminine slim fit backless', 'Gorilla Funny Spoof', 'Sososry Independent', 'Children of the Rich', 'Za2025 Autumn']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5801-5900 item added: ${skipped}`);
  }
  // Batch 5901-6000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 91 have qc_photographs: 73 are 1688/Weidian
  // (51 1688, 22 Weidian) and 18 are Taobao. All 18 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 9 records
  // have no qc_photographs.
  for (const skipped of ['Japanese Hepburn Style Dark Retro', 'Vaporwave Hoodie', 'Prison Bird Short Leather Jacket', 'Visual Kei', 'Jk Soft Waxy Cashmere', 'American Retro Washed Striped Patchwork Scimitar']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 5901-6000 item added: ${skipped}`);
  }
  // Batch 6001-6100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 64 have qc_photographs: 42 are 1688/Weidian
  // (27 1688, 15 Weidian) and 22 are Taobao. All 22 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 36 records
  // have no qc_photographs.
  for (const skipped of ['FDC Aying', 'Evanxx Original', 'Nordic Order Heavy Jacquard', 'Pansk Striped', 'Kaslead', 'Hangzhou Silk']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6001-6100 item added: ${skipped}`);
  }
  // Batch 6101-6200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 55 are 1688/Weidian
  // (46 1688, 9 Weidian) and 19 are Taobao. All 19 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 26 records
  // have no qc_photographs.
  for (const skipped of ['Simple Project', 'White Crane Short Jeans', 'British Court Gothic', 'Quilted Blazer for Women', 'Oversized Handsome Suit', 'Vintage Corduroy Straight-Leg']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6101-6200 item added: ${skipped}`);
  }
  // Batch 6201-6300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 94 have qc_photographs: 66 are 1688/Weidian
  // (45 1688, 21 Weidian) and 28 are Taobao. All 28 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 6 records
  // have no qc_photographs.
  for (const skipped of ['Union Kingdom Hoodie', 'Ef Lagran', 'Winter Gloves Waterproof', 'Nanyou Haute Couture', 'Tencel Knitted Stretch', 'Gahoz']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6201-6300 item added: ${skipped}`);
  }
  // Batch 6301-6400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 86 have qc_photographs: 59 are 1688/Weidian
  // (29 1688, 30 Weidian) and 27 are Taobao. All 27 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 14 records
  // have no qc_photographs.
  for (const skipped of ['Outdoor Functional Paratrooper', 'Fleece-Lined Tummy Control', 'Tweed Yuppie', 'MCCEVTG', 'Cabinet 399', 'Heavyweight Selvedge Denim Autumn']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6301-6400 item added: ${skipped}`);
  }
  // Batch 6401-6500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 87 have qc_photographs: 57 are 1688/Weidian
  // (47 1688, 10 Weidian) and 30 are Taobao. All 30 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 13 records
  // have no qc_photographs.
  for (const skipped of ['55042230', 'Amekaji', 'Ranwear', 'Lazy Didi', 'Gideon GN', 'Decesolo']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6401-6500 item added: ${skipped}`);
  }
  // Batch 6501-6600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 49 are 1688/Weidian
  // (35 1688, 14 Weidian) and 25 are Taobao. All 25 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 26 records
  // have no qc_photographs.
  for (const skipped of ['Blue Bridesmaid', 'Srys Ame', 'Five-Finger Socks', 'Little Rain', 'Eodup', 'Etheria Workwear']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6501-6600 item added: ${skipped}`);
  }
  // Batch 6601-6700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 86 have qc_photographs: 62 are 1688/Weidian
  // (40 1688, 22 Weidian) and 24 are Taobao. All 24 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 14 records
  // have no qc_photographs.
  for (const skipped of ['Velvet Over-The-Knee Socks', 'Button Color-Blocked Stacked', 'Lostmyself', 'Forest-Style Palace-Style', 'Croixdragon', 'Turtlenk']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6601-6700 item added: ${skipped}`);
  }
  // Batch 6701-6800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 98 have qc_photographs: 77 are 1688/Weidian
  // (49 1688, 28 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 2 records
  // have no qc_photographs.
  for (const skipped of ['Hollow-Out Knit Slim-Fitting', 'Off-Shoulder Short-Sleeve T-Shirt', 'Brin Tattered', 'WEEK10 RIPSTOP', '6682-60L', 'American Retro Structured Cut Scimitar Sweatpants']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6701-6800 item added: ${skipped}`);
  }
  // Batch 6801-6900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 73 have qc_photographs: 53 are 1688/Weidian
  // (41 1688, 12 Weidian) and 20 are Taobao. All 20 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 27 records
  // have no qc_photographs.
  for (const skipped of ['Velvet Casual Trousers Naples', 'Raffia Hat Sun Hat', 'Denim Bucket Hat', '5111805', 'Zonoyi', 'Ice Silk Pajamas for Women']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6801-6900 item added: ${skipped}`);
  }
  // Batch 6901-7000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 77 have qc_photographs: 50 are 1688/Weidian
  // (41 1688, 9 Weidian) and 27 are Taobao. All 27 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 23 records
  // have no qc_photographs.
  for (const skipped of ['Wool Flared Trousers', 'Sheepskin Biker', 'Pure Cotton 300g Heavyweight Terry', 'Fisherman Hat for Women', 'Black Wool Beret', 'Retro Gentleman']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 6901-7000 item added: ${skipped}`);
  }
  // Batch 7001-7100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 86 have qc_photographs: 63 are 1688/Weidian
  // (46 1688, 17 Weidian), 1 is platform-unverified and 22 are Taobao.
  // All 22 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 14 records have no
  // qc_photographs.
  for (const skipped of ['Flared Shark Pants', 'Tiger Independent S-Style', 'Korean Golf Clothing', 'Warm Bathrobe for Home Use', 'Lei Feng Hat', 'American Style Oversized Cardigan']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7001-7100 item added: ${skipped}`);
  }
  // Batch 7101-7200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 93 have qc_photographs: 62 are 1688/Weidian
  // (45 1688, 17 Weidian), 3 are platform-unverified and 28 are Taobao.
  // All 28 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims, or a
  // specific logo/print/patch/lettering check), so they were skipped
  // under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 7 records have no
  // qc_photographs.
  for (const skipped of ['Woolen Flared Straight-Leg Trousers', 'Customer Custom Polo Collar', 'New Golf Hats', 'Japanese Raffia Sun Hat', 'Groomsmen Suit', 'Herringbone Pattern Woolen']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7101-7200 item added: ${skipped}`);
  }
  // Batch 7201-7300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 82 have qc_photographs: 52 are 1688/Weidian
  // (41 1688, 11 Weidian), 9 are platform-unverified and 21 are Taobao.
  // All 21 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims, in some
  // cases with lettering/pattern checks), so they were skipped under the
  // same rule as prior batches pending the user's generic-flag decision;
  // the remaining 18 records have no qc_photographs.
  for (const skipped of ['Men Jeans Wide Leg Denim Cargo', 'Cleanfit American Retro Wide-Leg Jeans', 'European and American Style Long-Sleeved Shirt', 'Summer Breathable Thin Linen Large Size', 'Genuine Leather Driving Gloves', 'White Modal Camisole']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7201-7300 item added: ${skipped}`);
  }
  // Batch 7301-7400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 81 have qc_photographs: 50 are 1688/Weidian
  // (40 1688, 10 Weidian), 12 are platform-unverified and 19 are Taobao.
  // All 19 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 19 records have no
  // qc_photographs.
  for (const skipped of ['Trendyy', '4391747', 'Balaclava Hat', 'Belted Large Lapel Trench', 'Genuine Leather Touchscreen Gloves', 'Italian Genuine Leather Kid']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7301-7400 item added: ${skipped}`);
  }
  // Batch 7401-7500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 54 have qc_photographs: 23 are 1688/Weidian
  // (15 1688, 8 Weidian), 20 are platform-unverified and 11 are Taobao.
  // All 11 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 46 records have no
  // qc_photographs.
  for (const skipped of ['Cabinet 529', 'V-Neck Hollow-Out Knit', 'Cabinet 319', '51210217', 'Imperial Red Short Cotton Jacket', 'Australian Wool 100% Wool Retro']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7401-7500 item added: ${skipped}`);
  }
  // Batch 7501-7600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 56 have qc_photographs: 36 are 1688/Weidian
  // (30 1688, 6 Weidian), 1 is platform-unverified and 19 are Taobao.
  // All 19 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 44 records have no
  // qc_photographs.
  for (const skipped of ['American Street Fashion Brand Pleated', 'Premium European French-Style Heavy Beaded', 'Winter Outdoor Ski Gloves Warm Fleece', 'Large Satin Bow Tie', 'Black Zip-Up Tie', 'European Cotton and Linen Wrinkled Shirt']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7501-7600 item added: ${skipped}`);
  }
  // Batch 7601-7700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 72 have qc_photographs: 51 are 1688/Weidian
  // (42 1688, 9 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with pattern/lettering checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 28 records have no
  // qc_photographs.
  for (const skipped of ['Scimitar Jeans for Women', 'American Retro Chore Jacket', "Women's Winter Waterproof Ski Gloves", 'Suit Neck Scarf', 'Korean Canvas Unisex Minimalist', 'Rain Shoe Covers']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7601-7700 item added: ${skipped}`);
  }
  // Batch 7701-7800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 70 have qc_photographs: 51 are 1688/Weidian
  // (42 1688, 9 Weidian) and 19 are Taobao. All 19 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern/hardware checks), so
  // they were skipped under the same rule as prior batches pending the
  // user's generic-flag decision; the remaining 30 records have no
  // qc_photographs.
  for (const skipped of ['Dip-Dyed Three-Needle Pocket', 'Zuoshan Diao Style', 'Chinese Trendy Brand Denim Cotton Jacket', 'Nordic Rainbow Plaid Scarf', 'Harbin Snow Scene Photography', 'Doll Collar Sweater for Layering']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7701-7800 item added: ${skipped}`);
  }
  // Batch 7801-7900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 85 have qc_photographs: 50 are 1688/Weidian
  // (42 1688, 8 Weidian) and 35 are Taobao. All 35 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 15 records
  // have no qc_photographs.
  for (const skipped of ['Raglan Patchwork Long-Sleeve', 'Plush Three-Piece Pajamas', 'Maillard Outdoor Motorcycle Lei Feng Hat', 'Clearance Sale New Style Wool Blazer', 'Retro Tassel Belt Cross Strap', 'Fz0 Spring and Autumn']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7801-7900 item added: ${skipped}`);
  }
  // Batch 7901-8000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 93 have qc_photographs: 66 are 1688/Weidian
  // (53 1688, 13 Weidian) and 27 are Taobao. All 27 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with print/pattern/lettering checks), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 7 records have no
  // qc_photographs.
  for (const skipped of ['Xiaonili Bf American-Style', 'Autumn long Jackets winter Jacket', 'Goatskin Suede Genuine Leather Gloves', "Men's Casual Pin Buckle Thick Knitted Canvas Belt", 'Paisley Pattern Retro', 'White Shorts']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 7901-8000 item added: ${skipped}`);
  }
  // Batch 8001-8100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 75 have qc_photographs: 62 are 1688/Weidian
  // (46 1688, 16 Weidian) and 13 are Taobao. All 13 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 25 records
  // have no qc_photographs.
  for (const skipped of ['American High Street Vibe Retro Denim', 'Summer Surfing Skateboard Street Niche', 'Color-Blocked Bustier Long-Sleeved', 'Subculture Gothic Punk Cosplay', 'Chinese Style Small Square Scarf', 'E-Elastic Woven Original Single Belt']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8001-8100 item added: ${skipped}`);
  }
  // Batch 8101-8200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 74 have qc_photographs: 48 are 1688/Weidian
  // (37 1688, 11 Weidian) and 26 are Taobao. All 26 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 26 records have no
  // qc_photographs.
  for (const skipped of ['Seiqing Star Functional Racing', 'Cabinet 319', 'Cabinet 399', 'Hong Kong Style ins', 'Oclin Mock Neck', 'Fashionable Hairdressing Cape']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8101-8200 item added: ${skipped}`);
  }
  // Batch 8201-8300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 99 have qc_photographs: 63 are 1688/Weidian
  // (53 1688, 10 Weidian), 1 is platform-unverified and 35 are Taobao.
  // All 35 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims, in some
  // cases with lettering/pattern checks), so they were skipped under the
  // same rule as prior batches pending the user's generic-flag decision;
  // the remaining 1 record has no qc_photographs.
  for (const skipped of ['Retro Chinese Style Short Socks', 'Lace Long Stockings', 'Cabinet 329', 'Japanese Pure Cotton Cut Velvet', 'Loose Fit High-End Quality Pure Black Jeans', 'Fair Isle Shetland Pattern']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8201-8300 item added: ${skipped}`);
  }
  // Batch 8301-8400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 65 are 1688/Weidian
  // (59 1688, 6 Weidian) and 35 are Taobao. All 35 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; no records lack
  // qc_photographs.
  for (const skipped of ['Wheat-Colored Heavy Tweed', 'Dqstore Basic V-Neck', 'Mink Fur Cotton Coat', 'Golf Gloves', 'Paisley Bandana Hip-Hop', 'Blue and White Patchwork Three-Stripe']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8301-8400 item added: ${skipped}`);
  }
  // Batch 8401-8500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 78 have qc_photographs: 55 are 1688/Weidian
  // (45 1688, 10 Weidian) and 23 are Taobao. All 23 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 22 records
  // have no qc_photographs.
  for (const skipped of ['Heavy Embroidery Denim Trendy Street Shorts', 'French-Style Niche Lace-Trimmed Chiffon Blouse', 'Strapless Bra for Women with Small Bust', 'Fake Two-Piece Black Long-Sleeve', 'Leopard Print Autumn and Winter Home Wear', 'Rhinestone Punk Style']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8401-8500 item added: ${skipped}`);
  }
  // Batch 8501-8600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 90 have qc_photographs: 65 are 1688/Weidian
  // (52 1688, 13 Weidian) and 25 are Taobao. All 25 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 10 records
  // have no qc_photographs.
  for (const skipped of ['American-Style Heavy-Duty Hand-Brushed Waxed', 'Non-marking Nude Feeling', 'Korean Chic Autumn French-Style', 'Patterned Tie, Retro Casual', 'Luxurious and Stylish Patchwork White Plaid Belt', 'Dark Blue Striped Patchwork Scimitar Jeans']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8501-8600 item added: ${skipped}`);
  }
  // Batch 8601-8700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 65 are 1688/Weidian
  // (56 1688, 9 Weidian) and 35 are Taobao. All 35 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; no records lack qc_photographs.
  for (const skipped of ['Sequin Punk Style Fashion Casual Mini Skirt', 'Subculture Black Slim-Fit Hooded', 'Cashew Flower Headscarf', "Men's Simple Tie Clip", 'American Style Trendy White Scimitar Jeans', 'Japanese Style Fresh Round Neck Sweater Cardigan']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8601-8700 item added: ${skipped}`);
  }
  // Batch 8701-8800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 70 are 1688/Weidian
  // (44 1688, 26 Weidian) and 30 are Taobao. All 30 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; no records lack
  // qc_photographs.
  for (const skipped of ['Hip-Hop Loose Wide-Leg Jeans Trendy', 'Contrasting Color Lapels', 'Suzhou Embroidery', "Captain's Uniform", 'Motorcycle gloves, summer riding', 'Left Embroidery Orange/Green']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8701-8800 item added: ${skipped}`);
  }
  // Batch 8801-8900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 55 are 1688/Weidian
  // (49 1688, 6 Weidian) and 45 are Taobao. All 45 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; no records lack qc_photographs.
  for (const skipped of ['Plus Size Bottoming Camisole', 'Lobster-Button Detail', 'Korean Chic Spring New Style French Retro', 'Full Diamond Mohawk Soldier Belt', 'Cabinet 319! Spring New', 'Sleeveless Slim Fit Short Camisole']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8801-8900 item added: ${skipped}`);
  }
  // Batch 8901-9000: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 64 are 1688/Weidian
  // (51 1688, 13 Weidian) and 36 are Taobao. All 36 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; no records lack qc_photographs.
  for (const skipped of ['Wide-Leg Pants for Women, Autumn and Winter, Drapey', 'Black Fishnet Stockings for Women', 'Cabinet 199', 'Classic 8-inch short pants', 'Houndstooth Suit Tie', 'Bohemian Western Cowboy']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 8901-9000 item added: ${skipped}`);
  }
  // Batch 9001-9100: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). All 100 records have qc_photographs: 72 are 1688/Weidian
  // (59 1688, 13 Weidian) and 28 are Taobao. All 28 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; no records lack qc_photographs.
  for (const skipped of ["Women's Short Retro Textured Velvet", 'Sleeveless Asymmetrical Collar Embossed', '100% Linen Italian Stand Collar', "Gun color simple men's tie clip", 'Clever and Funny Big-Eyed Black Cat Hat', 'Cotton Jersey Scoop Neck French']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9001-9100 item added: ${skipped}`);
  }
  // Batch 9101-9200: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 81 have qc_photographs: 63 are 1688/Weidian
  // (55 1688, 8 Weidian), 1 is platform-unverified, and 17 are Taobao.
  // All 17 QC-backed Taobao records carry a logo/print
  // verify-before-publishing flag (generic FLAG verify
  // logo/print/patch/hardware/label branding and fibre claims, in some
  // cases with lettering/pattern checks), so they were skipped under the
  // same rule as prior batches pending the user's generic-flag decision;
  // the remaining 19 records have no qc_photographs.
  for (const skipped of ['Tiger Faux Fur Solid Color', 'Skull Embossed Belt', 'Nightcap Shower Cap', "Golf Gloves Men", 'Y2K Gothic Style Jeans', 'Black and White Striped Knitted Vest']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9101-9200 item added: ${skipped}`);
  }
  // Batch 9201-9300: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 80 have qc_photographs: 59 are 1688/Weidian
  // (40 1688, 19 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 20 records have no
  // qc_photographs.
  for (const skipped of ['Seersucker Striped Pants Bubble', 'Blue Double-Sided Plaid Sweatshirt', 'Lolita Bow Lace Socks', 'Black and Red Disc-Shaped Dragon', 'Silk Texture Hanging Neck Collar', 'Temperature-Sensitive Color-Changing Mask']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9201-9300 item added: ${skipped}`);
  }
  // Batch 9301-9400: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 63 have qc_photographs: 39 are 1688/Weidian
  // (35 1688, 4 Weidian) and 24 are Taobao. All 24 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims), so they were skipped under the same rule as prior batches
  // pending the user's generic-flag decision; the remaining 37 records
  // have no qc_photographs.
  for (const skipped of ['Red Wind Heavy-Duty Xinjiang Cotton', 'Black Blazer for Women 2026', 'Leopard Print Plush Belt', 'Rhinestone Loose Casual Denim Shorts', 'New Cashmere Camisole for Women', 'Ice Silk Hot Girl Style']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9301-9400 item added: ${skipped}`);
  }
  // Batch 9401-9500: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 75 have qc_photographs: 58 are 1688/Weidian
  // (42 1688, 16 Weidian) and 17 are Taobao. All 17 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 25 records have no
  // qc_photographs.
  for (const skipped of ['Winter Thickened Tweed Gurkha Pants', 'Japanese Trendy Brand Short Socks', 'Sexy Solid Color One-Shoulder Split Swimsuit', 'Pure Cotton Pajamas for Women', 'Heavy Duty Disposable Nitrile Gloves', 'Lapel Raccoon Fur Design Ribbed Sweater']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9401-9500 item added: ${skipped}`);
  }
  // Batch 9501-9600: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 76 have qc_photographs: 53 are 1688/Weidian
  // (46 1688, 7 Weidian) and 23 are Taobao. All 23 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern/embroidery checks), so
  // they were skipped under the same rule as prior batches pending the
  // user's generic-flag decision; the remaining 24 records have no
  // qc_photographs.
  for (const skipped of ['American Retro Washed Loose Gray Denim Cargo', 'White Duck Down', 'Yokosuka Dragon Embroidered', 'Hot-Selling New Cashmere Minimalist', 'European and American Y2K Autumn', 'Tough Guy Style Ripped Camouflage']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9501-9600 item added: ${skipped}`);
  }
  // Batch 9601-9700: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 60 have qc_photographs: 43 are 1688/Weidian
  // (31 1688, 12 Weidian) and 17 are Taobao. All 17 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with lettering/pattern checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 40 records have no
  // qc_photographs.
  for (const skipped of ['Large Size 150kg', 'Striped Color-Blocking, American Street', 'Thin Ribbed Socks for Foreign Trade', 'Japanese-Style Lightweight Functional', 'Vintage Neckties Blind Box', 'Clearance Ice Silk Knit Top']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9601-9700 item added: ${skipped}`);
  }
  // Batch 9701-9800: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 91 have qc_photographs: 75 are 1688/Weidian
  // (60 1688, 15 Weidian) and 16 are Taobao. All 16 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with print/pattern/patch checks), so they were
  // skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 9 records have no
  // qc_photographs.
  for (const skipped of ['Nylon quick drying pants', 'Palm Tree Fountain Print', 'Polka Dot Tee', 'Studded Classic Design Punk Belt', 'Leopard Print Beanie', 'French Red New Autumn']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9701-9800 item added: ${skipped}`);
  }
  // Batch 9801-9900: 0 items added (catalogue stays at 424, IDs still end
  // at 1233). Of 100 records, 62 have qc_photographs: 41 are 1688/Weidian
  // (33 1688, 8 Weidian) and 21 are Taobao. All 21 QC-backed Taobao
  // records carry a logo/print verify-before-publishing flag (generic
  // FLAG verify logo/print/patch/hardware/label branding and fibre
  // claims, in some cases with print/pattern/hardware checks), so they
  // were skipped under the same rule as prior batches pending the user's
  // generic-flag decision; the remaining 38 records have no
  // qc_photographs.
  for (const skipped of ['Metal Small Heart Jeans', 'Washed Silver Skinny Jeans', 'Gugr 300g Brushed Cotton', 'Aurora Independent 400g', 'So Powerful, High-Performance', 'Dreadlock Hat for Men']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9801-9900 item added: ${skipped}`);
  }
  // FINAL Batch 9901-10000: 0 items added (catalogue stays at 424, IDs
  // still end at 1233). Of 100 records, 72 have qc_photographs: 43 are
  // 1688/Weidian (34 1688, 9 Weidian) and 29 are Taobao. All 29
  // QC-backed Taobao records carry a logo/print verify-before-publishing
  // flag (generic FLAG verify logo/print/patch/hardware/label branding
  // and fibre claims, in some cases with print/pattern/hardware checks),
  // so they were skipped under the same rule as prior batches pending
  // the user's generic-flag decision; the remaining 28 records have no
  // qc_photographs.
  for (const skipped of ['Vintage Export Y2K Millennial', 'European and American High Street 350g', 'From the Street American Retro', 'House of French-Style', 'White Headband for Women, Sponge', 'Three-Color Russian Baseball Cap']) {
    assert.ok(!indexHtml.includes(skipped), `logo/print-flagged Batch 9901-10000 item added: ${skipped}`);
  }
  // 1688 + Weidian backfill (2026-12-30, user approved): 377 QC-backed
  // clothing items added from the full 10,000-product dataset (IDs
  // 1234-1610; 319 1688, 58 Weidian; catalogue 801). Logo/print-flagged
  // items incl. generic FLAG, no-QC, Taobao, platform-unverified and
  // duplicates were still skipped.
  const backfill = lines.filter((l) => { const id = Number(l.match(/^\{id:(\d+)/)[1]); return id >= 1234 && id <= 1610; });
  assert.equal(backfill.length, 377, 'expected 377 1688/Weidian backfill additions');
  assert.equal(backfill.filter((l) => l.includes('platform:"1688"')).length, 319, 'expected 319 1688 backfill records');
  assert.equal(backfill.filter((l) => l.includes('platform:"Weidian"')).length, 58, 'expected 58 Weidian backfill records');
  for (const line of backfill) {
    assert.ok(/platform:"(1688|Weidian)"/.test(line), `backfill record not 1688/Weidian: ${line.slice(0, 80)}`);
    assert.ok(line.includes('reddit-qc') && line.includes('qc-listed'), `backfill record missing tags: ${line.slice(0, 80)}`);
  }
  const seen = new Set();
  for (const line of lines) {
    const id = line.match(/^\{id:(\d+)/)[1];
    assert.ok(!seen.has(id), `duplicate catalogue id ${id}`); seen.add(id);
    assert.ok(Number(id) > 12, `removed sample ID reused: ${id}`);
  }
  const nameSeller = new Set();
  for (const line of lines) {
    const name = (line.match(/name:(?:"([^"]+)"|'([^']+)')/) || []).slice(1).find(Boolean) || '';
    const seller = (line.match(/sellerName:(?:"([^"]*)"|'([^']*)')/) || []).slice(1).find((v) => v !== undefined) || '';
    const key = `${name.toLowerCase()}|${seller.toLowerCase()}`;
    if (seller) { assert.ok(!nameSeller.has(key), `duplicate name+seller: ${key}`); nameSeller.add(key); }
  }
  for (const name of ['IDLT 320g Oversized Drop-Shoulder Heavyweight Crew Neck T-Shirt',
    'American Retro Boxy Heavyweight 480g Zip-Up Hooded Sweatshirt',
    'Wide-leg Denim Jeans', "Men's Pure-Cotton Long-Sleeve T-Shirt No.142-D", 'Plain Denim Shorts', 'Camouflage Cargo Pants', 'Oversized Solid Light-Blue T-Shirt (Taobao, unbranded)', 'Camo Workwear Shorts']) {
    assert.ok(indexHtml.includes(name), `added Taobao clothing item missing: ${name}`);
  }
  // User data paths stay intact: imported/saved products are restored from
  // localStorage regardless of QC count, and unknown product IDs route away.
  assert.ok(indexHtml.includes("restoreImported(get('imported',[]))"), 'imported-product restore missing');
  assert.ok(indexHtml.includes("toast('Product not found')"), 'removed-ID handling missing');
});

test('Discovery section is removed and old links route home', () => {
  assert.ok(!existsSync(path.join(appRoot, 'public/discovery.json')),
    'discovery.json asset still present');
  assert.ok(!existsSync(path.join(appRoot, '../../scripts/build-discovery.mjs')),
    'build-discovery script still present');
  for (const marker of ['data-route="discovery"', "discovery:['RESEARCHED PRODUCTS','Discovery']",
    'qdiscovery', 'loadDiscovery', 'Browse Discovery', 'Discovery — researched clothing',
    'growing toward 10,000']) {
    assert.ok(!indexHtml.includes(marker), `canonical app still contains ${marker}`);
  }
  assert.ok(!read('public/sitemap.xml').includes('#/discovery'),
    'sitemap still lists the removed Discovery page');
  const enhancements = read('src/qcv-enhancements.js');
  for (const marker of ['filterDiscovery', '/discovery.json', 'qdiscovery',
    'discovery-category', 'discoveryState', 'DISCOVERY_DEFAULT_CATEGORY']) {
    assert.ok(!enhancements.includes(marker), `enhancements still contain ${marker}`);
  }
  assert.ok(!read('src/qc-vault-theme.css').includes('qdiscovery'),
    'theme still contains Discovery styles');
  // Old #/discovery links land on Home, like #/sources and #/sellers.
  assert.match(indexHtml, /id==='sellers'\|\|id==='discovery'\)id='home'/);
});

test('every inline script parses (a syntax error kills all buttons)', () => {
  const scripts = [...indexHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m => m[1]).filter(s => s.trim());
  assert.ok(scripts.length >= 2, 'expected inline scripts');
  for (const [i, src] of scripts.entries()) {
    assert.doesNotThrow(() => new Function(src), `inline script ${i} does not parse`);
  }
});
