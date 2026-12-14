import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// 14 Dec 2026: a man's photo on /try got earrings, hair clips and women's necklaces.
// The picks logic lives in public/try-logic.js (loaded by the browser); run it here in a sandbox.
const src = readFileSync(new URL('../../public/try-logic.js', import.meta.url), 'utf8');
const box = { window: {} }; vm.runInNewContext(src, box);
const L = box.window.WCTryLogic;
// Arrays made inside the sandbox have another prototype: copy them before deepEqual.
const J = (x) => JSON.parse(JSON.stringify(x));

let id = 0;
const P = (name, room = 'Jewellery', extra = {}) => ({ id: ++id, name, room, price: 400 + id, soldOut: false, ...extra });
// Names copied from the live catalogue (14 Dec 2026).
const catalog = [
  P('Pearl Hoop Earrings'), P('Exquisite Butterfly Earrings'), P('Gold Plated Zircon Teardrop Dangle Earrings'), P('Punk Square Black Zircon Stud Earrings Set 6mm'),
  P('Layered Chain Necklace'), P('Zodiac Heart Pendant Necklace'), P('Heart & Soul Choker Necklace'), P('Isle Freshwater Pearl Necklace'),
  P('Minimalist Chain Necklace for Women'), P('Stainless Steel Layered Oval Link Tag Pendant Necklace For Women'),
  P('Unisex Stainless Steel Mixed Link Chain Necklace'), P('Minimalist Stainless Steel Box Chain Necklace With Lobster Clasp'),
  P('Charm Bracelet'), P('Stainless Steel Layered Heart Bracelet For Women'), P('Stainless Steel Heart Cutout Bar Curb Chain Bracelet Unisex'),
  P('Unisex Stainless Steel ID Curb Chain Bracelet'), P('Stainless Steel Polished ID Bar Curb Chain Bracelet Unisex'), P('Black Lava Stone Bead Bracelet'), P('Gold-Plated PiXiu Bracelet'),
  P('Stacking Ring Set'), P('Enamel Butterfly and Flower Open Ring'),
  P('8mm Stainless Steel Brushed Groove Band Ring Unisex'), P('Stainless Steel 4MM Polished Beveled Edge Band Ring Unisex'), P('4MM Stainless Steel Geometric Band Ring For Couples'),
  P('Satin Bow Hair Claw Clip for Women', 'Hair & accessories'), P('Pearl Crystal Headband for Women', 'Hair & accessories'),
  P('Facial Massager Roller', 'Beauty tools'), P('Silicone Ice Roller for Face', 'Beauty tools'), P('Electric razor razor rechargeable', 'Beauty tools'),
  P('Electric Scalp Massager, Vibrating Head Massager', 'Beauty tools'), P('Makeup Brush Set, 14 Pieces', 'Beauty tools'), P('Classic Eyelash Curler', 'Beauty tools'),
  P('Retro Tassel Anklet for Women'),
];
const names = (groups) => groups.flatMap((g) => g.items.map((p) => p.name));
const group = (groups, key) => (groups.find((g) => g.key === key) || { items: [] }).items.map((p) => p.name);

test('men get no earrings, hair accessories or women-styled pieces', () => {
  for (const shape of Object.keys(L.SHAPES)) {
    const got = names(L.groupsFor('men', shape, catalog));
    assert.ok(got.length > 0, shape);
    for (const n of got) assert.doesNotMatch(n, /earring|claw|headband|hair clip|anklet|pearl|butterfly|heart|for women|choker|makeup|eyelash/i, `${shape}: ${n}`);
  }
});

test('men get chains, bracelets and rings that suit them', () => {
  const g = L.groupsFor('men', 'round', catalog);
  assert.deepEqual(J(g.map((x) => x.key).slice(0, 3)), ['neck', 'bracelet', 'ring']);
  assert.ok(group(g, 'neck').includes('Unisex Stainless Steel Mixed Link Chain Necklace'));
  assert.ok(group(g, 'neck').includes('Minimalist Stainless Steel Box Chain Necklace With Lobster Clasp'));
  for (const n of ['Unisex Stainless Steel ID Curb Chain Bracelet', 'Stainless Steel Polished ID Bar Curb Chain Bracelet Unisex', 'Black Lava Stone Bead Bracelet'])
    assert.ok(group(g, 'bracelet').includes(n), n);
  assert.ok(group(g, 'ring').includes('8mm Stainless Steel Brushed Groove Band Ring Unisex'));
});

test('men get grooming tools, not makeup', () => {
  const groom = group(L.groupsFor('men', 'oval', catalog), 'groom');
  assert.ok(groom.includes('Electric razor razor rechargeable'));
  assert.ok(!groom.some((n) => /makeup|eyelash/i.test(n)));
});

test('only the chain is tried on for men (no earrings or hair clip on the photo)', () => {
  const g = L.groupsFor('men', 'square', catalog);
  assert.deepEqual(J(g.filter((x) => x.wear).map((x) => x.wear)), ['neck']);
  assert.deepEqual(J(L.wearGroups('men')), ['neck']);
  assert.deepEqual(J(L.wearGroups('women')), ['ear', 'neck', 'hair']);
});

test('women still get earrings, necklaces and hair accessories', () => {
  const g = L.groupsFor('women', 'round', catalog);
  assert.deepEqual(J(g.map((x) => x.key).slice(0, 3)), ['ear', 'neck', 'hair']);
  assert.ok(group(g, 'ear').length > 0 && group(g, 'hair').length > 0);
});

test('no picks until the shopper says who the look is for', () => {
  assert.deepEqual(J(L.groupsFor(null, 'oval', catalog)), []);
  assert.deepEqual(J(L.groupsFor('', 'oval', catalog)), []);
});

test('sold-out pieces are never suggested', () => {
  const soldOut = catalog.map((p) => (/Box Chain/.test(p.name) ? { ...p, soldOut: true } : p));
  assert.ok(!names(L.groupsFor('men', 'oval', soldOut)).some((n) => /Box Chain/.test(n)));
});

test('each face shape has a men\'s note that talks about chains, not earrings', () => {
  for (const k of Object.keys(L.SHAPES)) {
    assert.ok(L.noteFor('men', k).length > 20, k);
    assert.doesNotMatch(L.noteFor('men', k), /earring|clip|drop|pearl/i, k);
  }
  assert.equal(L.noteFor('women', 'round'), L.SHAPES.round.note);
});

test('an empty catalogue gives no groups, not an error', () => {
  assert.deepEqual(J(L.groupsFor('men', 'oval', [])), []);
  assert.deepEqual(J(L.groupsFor('women', 'oval', [])), []);
});

// 14 Dec 2026: the /try page shows a few real pieces before any photo, one per kind, for women and for men.
test('showcase gives women and men one real piece per kind, with photos only', () => {
  const withImg = catalog.map((p, i) => ({ ...p, image: i % 7 === 3 ? '' : '/img/' + p.id + '.jpg' }));
  const s = J(L.showcase(withImg));
  assert.ok(s.women.length >= 3 && s.women.length <= 4, 'women: ' + s.women.length);
  assert.ok(s.men.length >= 3 && s.men.length <= 4, 'men: ' + s.men.length);
  for (const p of [...s.women, ...s.men]) assert.ok(p.image, p.name + ' has a photo');
  for (const p of s.men) assert.doesNotMatch(p.name, /earring|claw|headband|pearl|butterfly|heart|for women|choker|makeup/i, p.name);
  assert.ok(s.women.some((p) => /earring/i.test(p.name)), 'women include earrings');
  assert.ok(s.men.some((p) => /chain/i.test(p.name)) && s.men.some((p) => /bracelet/i.test(p.name)), 'men include a chain and a bracelet');
  assert.equal(new Set(s.women.map((p) => p.id)).size, s.women.length, 'no repeats');
});

test('showcase is empty, not broken, when nothing fits', () => {
  assert.deepEqual(J(L.showcase([])), { women: [], men: [] });
  assert.deepEqual(J(L.showcase(catalog.map((p) => ({ ...p, image: '' })))), { women: [], men: [] });
});
