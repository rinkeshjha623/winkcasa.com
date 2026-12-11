import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { makeDB } from '../helpers/d1.mjs';
import { activeProducts } from '../../src/store.js';
import * as feed from '../../functions/feed.xml.js';

// Search Console (26 Nov 2026): "Duplicate, Google chose different canonical than user".
// Without a top-level 404.html, Cloudflare Pages serves the home page with status 200 for any unknown URL.
test('a static 404 page exists, is noindex and links back into the shop', () => {
  const f = new URL('../../public/404.html', import.meta.url);
  assert.ok(existsSync(f), 'public/404.html is missing');
  const html = readFileSync(f, 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /rel="canonical"/);
  for (const href of ['/', '/search', '/earrings-for-women', '/hair-claw-clips', '/makeup-brush-sets']) assert.match(html, new RegExp(`href="${href}"`), href);
});

const env = { DB: makeDB() };
let xml;
test.before(async () => {
  await activeProducts(env);
  const ins = env.DB.raw.prepare('INSERT INTO products (id,name,category,price,active,images_json) VALUES (?,?,?,?,1,?)');
  ins.run(201, 'Gold Plated Hoop Earrings', 'Jewellery', 349, JSON.stringify(['https://cf.cjdropshipping.com/a.jpg']));
  ins.run(202, 'Satin Bow Hair Claw Clip', 'Hair & Accessories', 409, JSON.stringify(['https://cf.cjdropshipping.com/b.jpg']));
  ins.run(203, 'Floral Midi Dress', 'Dresses & Ethnic Wear', 899, JSON.stringify(['https://cf.cjdropshipping.com/c.jpg']));
  xml = await (await feed.onRequestGet({ env })).text();
});
const item = (id) => (xml.match(new RegExp(`<item><g:id>${id}</g:id>.*?</item>`)) || [''])[0];

test('feed leaves out starter products that only have stock photos', () => {
  assert.equal(item(7), '', 'product 7 uses an Unsplash photo and should not be listed');
  assert.doesNotMatch(xml, /images\.unsplash\.com/);
  assert.ok(item(201));
});

test('feed titles say who the product is for, so they match what Indian shoppers search', () => {
  assert.match(item(201), /<g:title>Gold Plated Hoop Earrings for Women<\/g:title>/);
  assert.match(item(202), /<g:title>Satin Bow Hair Claw Clip for Women<\/g:title>/);
  assert.match(item(203), /<g:title>Floral Midi Dress for Women<\/g:title>/);
});

test('feed does not double up "for Women" when the name already says it', async () => {
  env.DB.raw.prepare('INSERT INTO products (id,name,category,price,active,images_json) VALUES (?,?,?,?,1,?)').run(204, 'Pearl Necklace for Women', 'Jewellery', 499, JSON.stringify(['https://cf.cjdropshipping.com/d.jpg']));
  const x = await (await feed.onRequestGet({ env })).text();
  assert.match(x, /<g:title>Pearl Necklace for Women<\/g:title>/);
});

test('feed marks women\'s jewellery, hair and dresses with gender and age group', () => {
  for (const id of [201, 202, 203]) {
    assert.match(item(id), /<g:gender>female<\/g:gender>/, String(id));
    assert.match(item(id), /<g:age_group>adult<\/g:age_group>/, String(id));
  }
});

// On a phone the shortcut links wrap onto two rows; inline links let the rows' borders overlap.
test('404 shortcut links are blocks, so wrapped rows on a phone do not overlap', () => {
  const html = readFileSync(new URL('../../public/404.html', import.meta.url), 'utf8');
  const rule = html.match(/ul a\{[^}]*\}/);
  assert.ok(rule, 'no ul a rule');
  assert.match(rule[0], /display:inline-block/);
});
