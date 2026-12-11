import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeDB } from '../helpers/d1.mjs';
import { activeProducts, publicProduct, homeFeatured, categoriesOf, getSettings } from '../../src/store.js';
import * as cartPage from '../../functions/cart.js';

// 11 Dec 2026: no sales in two months. These cover the fixes found walking the store as a buyer.
const env = { DB: makeDB() };
const indexHtml = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
env.ASSETS = { fetch: async () => new Response(indexHtml, { headers: { 'content-type': 'text/html; charset=utf-8' } }) };
const img = (n) => JSON.stringify([`https://cf.cjdropshipping.com/${n}.jpg`]);

test.before(async () => {
  await activeProducts(env); // seeds the starter catalogue (ids 1-11, Unsplash stock photos)
  const ins = env.DB.raw.prepare('INSERT INTO products (id,name,category,price,active,images_json,sort) VALUES (?,?,?,?,1,?,?)');
  let id = 100;
  for (const c of ['Jewellery', 'Hair & accessories', 'Beauty tools']) for (let i = 0; i < 4; i++) ins.run(id, `${c} item ${i}`, c, 299 + i, img(id++), 50);
  ins.run(200, 'Halloween Door Banner', 'Festive Decor', 569, img(200), 1);
  ins.run(201, 'Rechargeable Camping Lantern', 'Lanterns & Lights', 1129, img(201), 1);
});

test('the cart page carries its catalogue inline, so the cart shows without waiting for a second download', async () => {
  const html = await (await cartPage.onRequestGet({ env, request: new Request('https://www.winkcasa.com/cart') })).text();
  const m = html.match(/<script>window\.WC_CAT=(.*?);<\/script>/s);
  assert.ok(m, 'inline catalogue present');
  const cat = JSON.parse(m[1].replace(/\\u003c/g, '<'));
  assert.ok(cat.products.some((p) => p.id === 100 && p.price === 299 && p.url && p.image));
  assert.equal(typeof cat.config.freeShippingAbove, 'number');
  assert.ok(cat.config.cod);
  assert.equal(typeof cat.settings.store.open, 'boolean');
  assert.ok(!('images' in cat.products[0]), 'only the fields the cart needs');
  assert.ok(cat.products.every((p) => (p.dim || '').length <= 200), 'descriptions trimmed');
});

test('the Razorpay script no longer blocks the cart from drawing', async () => {
  const html = await (await cartPage.onRequestGet({ env, request: new Request('https://www.winkcasa.com/cart') })).text();
  assert.match(html, /<script src="https:\/\/checkout\.razorpay\.com\/v1\/checkout\.js" async><\/script>/);
});

test('cart script uses the inline catalogue when it is there', () => {
  const js = readFileSync(new URL('../../public/cartpage.js', import.meta.url), 'utf8');
  assert.match(js, /window\.WC_CAT/);
});

test('no product is labelled Bestseller, because the store has no sales to back it', async () => {
  const rows = await activeProducts(env);
  assert.ok(rows.some((r) => r.tag === 'Bestseller'), 'seed data still has the label');
  assert.ok(rows.map(publicProduct).every((p) => p.tag !== 'Bestseller'));
});

test('the home page features real product photos from the core range, not stock photos or off-season decor', async () => {
  const rows = await activeProducts(env);
  const f = homeFeatured(rows.map(publicProduct), categoriesOf(rows, await getSettings(env)));
  const names = f.map((p) => p.name);
  assert.equal(f.length, 12);
  assert.ok(f.slice(0, 3).every((p) => !/unsplash/.test(p.image)), 'hero collage uses real photos');
  for (const n of ['Halloween Door Banner', 'Rechargeable Camping Lantern', 'Vitamin C Serum', 'Pearl Hoop Earrings']) assert.ok(!names.includes(n), n);
  assert.deepEqual(names.slice(0, 3), ['Jewellery item 0', 'Hair & accessories item 0', 'Beauty tools item 0']);
  const src = readFileSync(new URL('../../functions/index.js', import.meta.url), 'utf8');
  assert.match(src, /homeFeatured\(prods, cats\)/, 'home page uses it');
});

test('with too few core items the home page falls back to every category', () => {
  const p = (id, room) => ({ id, name: 'n' + id, room, image: 'https://cf.cjdropshipping.com/x.jpg' });
  const f = homeFeatured([p(1, 'Jewellery'), p(2, 'Festive Decor'), p(3, 'Lanterns & Lights')], [{ name: 'Jewellery' }, { name: 'Festive Decor' }, { name: 'Lanterns & Lights' }]);
  assert.equal(f.length, 3);
});

test('the footer describes what the store sells, not home decor', async () => {
  const html = await (await cartPage.onRequestGet({ env, request: new Request('https://www.winkcasa.com/cart') })).text();
  assert.doesNotMatch(html, /lived-in home/);
  assert.match(html, /Everyday jewellery, hair accessories and beauty tools/);
});
