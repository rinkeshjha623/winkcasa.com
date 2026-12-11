import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDB } from '../helpers/d1.mjs';
import { activeProducts } from '../../src/store.js';
import * as productPage from '../../functions/p/[slug].js';
import { onRequest as middleware } from '../../functions/_middleware.js';

// Google's 7 Dec 2026 "Not found (404)" check failed because retired product URLs (/p/61, /p/76, ...) still return a bare 404.
const env = { DB: makeDB() };
const get = (slug) => productPage.onRequestGet({ params: { slug }, env, request: new Request('https://www.winkcasa.com/p/' + slug) });

test.before(async () => {
  await activeProducts(env); // seeds the starter catalogue (ids 1-11)
  const ins = env.DB.raw.prepare('INSERT INTO products (id,name,category,price,active) VALUES (?,?,?,?,0)');
  ins.run(61, 'Pearl Bow Hair Clip', 'Jewellery', 299); // retired, its category is still on sale
  ins.run(62, 'Old Candle Holder', 'Candles', 499); // retired, whole category gone
});

test('a retired product whose category is still sold redirects to that category', async () => {
  const r = await get('61-pearl-bow-hair-clip');
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), 'https://www.winkcasa.com/c/jewellery');
});

test('a retired product with no live category returns 410 Gone with a noindex page and a way back', async () => {
  for (const slug of ['62-old-candle-holder', '62']) {
    const r = await get(slug);
    assert.equal(r.status, 410, slug);
    const html = await r.text();
    assert.match(html, /noindex/);
    assert.match(html, /href="\/"/);
  }
});

test('a product id that is no longer in the catalogue at all returns 410 Gone, not a bare 404', async () => {
  const r = await get('216-some-deleted-product');
  assert.equal(r.status, 410);
  assert.match(r.headers.get('content-type'), /text\/html/);
});

test('live products still render and wrong slugs still 301 to the right one', async () => {
  const r = await get('1');
  assert.equal(r.status, 301);
  assert.match(r.headers.get('location'), /\/p\/1-/);
  const ok = await get(r.headers.get('location').split('/p/')[1]);
  assert.equal(ok.status, 200);
});

test('non-numeric product paths stay a plain 404', async () => {
  assert.equal((await get('hello')).status, 404);
});

test('the live Vitamin C blog post is no longer redirected to /blog by the old-URL rules', async () => {
  let passed = false;
  const res = await middleware({ request: new Request('https://www.winkcasa.com/blog/vitamin-c-serum-how-to-use-it'), env: {}, next: async () => { passed = true; return new Response('post', { headers: { 'content-type': 'text/plain' } }); }, waitUntil() {} });
  assert.equal(res.status, 200);
  assert.ok(passed, 'request reached the blog post handler');
});
