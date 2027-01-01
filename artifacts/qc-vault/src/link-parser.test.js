import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProductLink, canonicalUrl, qcLookupLinks, agentBuyLinks, matchCatalogue } from './link-parser.js';

const here = path.dirname(fileURLToPath(import.meta.url));

test('link parser copies stay in sync and canonical app loads it', () => {
  assert.equal(readFileSync(path.join(here, 'link-parser.js'), 'utf8'),
    readFileSync(path.join(here, '../public/link-parser.js'), 'utf8'));
  assert.match(readFileSync(path.join(here, '../index.html'), 'utf8'),
    /<script src="\/link-parser\.js"><\/script>/);
});

test('parses Taobao and Tmall id links', () => {
  const a = parseProductLink('https://item.taobao.com/item.htm?spm=a1z&id=880952361809&ns=1');
  assert.equal(a.key, 'taobao:880952361809');
  assert.equal(a.canonicalUrl, 'https://item.taobao.com/item.htm?id=880952361809');
  assert.equal(parseProductLink('https://detail.tmall.com/item.htm?id=12345678901').platform, 'taobao');
});

test('parses Weidian itemID links', () => {
  const a = parseProductLink('https://weidian.com/item.html?itemID=7744757608&wfr=c');
  assert.equal(a.key, 'weidian:7744757608');
  assert.equal(a.canonicalUrl, 'https://weidian.com/item.html?itemID=7744757608');
});

test('parses 1688 offer links', () => {
  const a = parseProductLink('https://detail.1688.com/offer/799306064665.html?spm=x');
  assert.equal(a.key, '1688:799306064665');
  assert.equal(a.canonicalUrl, 'https://detail.1688.com/offer/799306064665.html');
});

test('unwraps Kakobuy url wrapper and item-host path', () => {
  const inner = encodeURIComponent('https://weidian.com/item.html?itemID=7744757608');
  assert.equal(parseProductLink(`https://www.kakobuy.com/item/details?url=${inner}`).key, 'weidian:7744757608');
  assert.equal(parseProductLink('https://item3.kakobuy.com/weidian/product/7744757608').key, 'weidian:7744757608');
});

test('parses Oopbuy product path', () => {
  assert.equal(parseProductLink('https://www.oopbuy.com/product/taobao/880952361809').key, 'taobao:880952361809');
  assert.equal(parseProductLink('https://www.oopbuy.com/product/1688/799306064665').key, '1688:799306064665');
});

test('unwraps double-encoded and nested wrappers', () => {
  const inner = encodeURIComponent(encodeURIComponent('https://item.taobao.com/item.htm?id=880952361809'));
  assert.equal(parseProductLink(`https://www.cssbuy.com/item?url=${inner}`).key, 'taobao:880952361809');
  const nested = `https://agent.example/go?productLink=${encodeURIComponent(`https://www.kakobuy.com/item/details?url=${encodeURIComponent('https://detail.1688.com/offer/799306064665.html')}`)}`;
  assert.equal(parseProductLink(nested).key, '1688:799306064665');
});

test('parses cnfans-style id + shop_type and QC index paths', () => {
  assert.equal(parseProductLink('https://cnfans.com/product?id=7744757608&shop_type=weidian').key, 'weidian:7744757608');
  assert.equal(parseProductLink('https://www.imgqc.com/products/taobao/880952361809').key, 'taobao:880952361809');
  assert.equal(parseProductLink('https://findqc.com/detail/TB/880952361809').key, 'taobao:880952361809');
  assert.equal(parseProductLink('https://findqc.com/detail/WD/7744757608').key, 'weidian:7744757608');
  assert.equal(parseProductLink('https://findqc.com/detail/T1688/799306064665').key, '1688:799306064665');
  assert.equal(parseProductLink('https://qualit.ly/ro/1688/799306064665').key, '1688:799306064665');
});

test('rejects invalid, shop, search and short-id links', () => {
  for (const bad of ['', 'hello', 'https://item.taobao.com/item.htm?id=123',
    'https://shop123.taobao.com/', 'https://s.taobao.com/search?q=shoes',
    'https://example.com/product/123456789', 'javascript:alert(1)']) {
    assert.equal(parseProductLink(bad), null, bad);
  }
});

test('builds QC lookup and agent buy links from verified templates', () => {
  const p = parseProductLink('https://weidian.com/item.html?itemID=7744757608');
  const qc = qcLookupLinks(p).map((l) => l.url);
  assert.ok(qc.includes('https://www.imgqc.com/products/weidian/7744757608'));
  assert.ok(qc.includes('https://findqc.com/detail/WD/7744757608'));
  const buy = agentBuyLinks(p).map((l) => l.url);
  assert.ok(buy[0].startsWith('https://www.kakobuy.com/item/details?url='));
  assert.equal(buy[1], 'https://www.oopbuy.com/product/weidian/7744757608');
  assert.equal(canonicalUrl('taobao', '12'), null);
});

test('matches catalogue by platform+ID across URL fields and wrappers', () => {
  const products = [
    { id: 1, sellerUrl: 'https://findqc.com/detail/TB/880952361809' },
    { id: 2, qcSourceUrl: 'https://www.imgqc.com/products/weidian/7744757608' },
  ];
  assert.equal(matchCatalogue(parseProductLink('https://item.taobao.com/item.htm?id=880952361809'), products).id, 1);
  assert.equal(matchCatalogue(parseProductLink('https://www.oopbuy.com/product/weidian/7744757608'), products).id, 2);
  assert.equal(matchCatalogue(parseProductLink('https://item.taobao.com/item.htm?id=999999999999'), products), null);
});
