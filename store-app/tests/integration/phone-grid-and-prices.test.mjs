import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseProduct, publicProduct, freshPrice } from '../../src/store.js';

// Live check, 11 Dec 2026: Satin Bow Claw Clip sells for ₹409 but its summary said "It is priced at ₹609".
// Text written when prices were different must show the live price everywhere it is read.
test('summary, meta description, description and FAQ show the live price', () => {
  const row = { id: 56, name: 'Satin Bow Hair Claw Clip for Women', category: 'Hair & accessories', price: 409, mrp: 459,
    ai_answer: 'Bow Claw Clip is a satin-look bow claw clip for quick updos. It is priced at ₹609 at WinkCasa. Delivery across India is free above ₹999.',
    seo_description: 'Buy Satin Bow Hair Claw Clip for Women, ₹609. Buy hair accessories online.',
    description: 'A soft bow at just ₹609. Delivery costs ₹79 below ₹999.',
    faq_json: JSON.stringify([{ q: 'How much does it cost?', a: 'It is priced at ₹609 including GST. Delivery is free above ₹999 across India.' }]),
    images_json: '[]', highlights_json: '[]' };
  const p = parseProduct(row);
  assert.match(p.ai_answer, /priced at ₹409 at WinkCasa/);
  assert.match(p.ai_answer, /free above ₹999/);
  assert.match(p.seo_description, /Women, ₹409\. Buy/);
  assert.match(p.description, /at just ₹409\./);
  assert.match(p.description, /costs ₹79 below ₹999/);
  assert.match(p.faq[0].a, /priced at ₹409 including GST/);
  assert.match(p.faq[0].a, /free above ₹999/);
  assert.match(publicProduct(row).dim, /at just ₹409\./);
});

test('freshPrice formats large prices the Indian way and leaves other amounts alone', () => {
  assert.equal(freshPrice('It is priced at ₹1,449 at WinkCasa.', 1019), 'It is priced at ₹1,019 at WinkCasa.');
  assert.equal(freshPrice('Massager at WinkCasa for ₹1,449. Free delivery over ₹999.', 1019), 'Massager at WinkCasa for ₹1,019. Free delivery over ₹999.');
  assert.equal(freshPrice('Cash on delivery fee of ₹79.', 409), 'Cash on delivery fee of ₹79.');
  assert.equal(freshPrice('Overview: a cover-up clip, priced at ₹609.', 409), 'Overview: a cover-up clip, priced at ₹409.');
  assert.equal(freshPrice('', 409), '');
  assert.equal(freshPrice(null, 409), null);
});

// Phones showed one product per screen: .grid uses minmax(240px,1fr), which fits one column under ~520px.
test('product grid shows two products per row on phones', () => {
  const css = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8');
  const m = css.match(/@media\(max-width:600px\)\{html:root:root:root \.grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.ok(m, 'no two-column phone rule for .grid');
});
