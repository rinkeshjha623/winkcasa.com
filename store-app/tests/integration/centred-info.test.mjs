import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 14 Dec 2026 (owner, screenshot of /c/dresses-and-ethnic-wear): the "About ..." and FAQ text
// hugged the left with an empty right half. "also all page about us, faq ... should be center line".
const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const css = read('public/site.css');

test('category and type pages: about + FAQ block is centred, FAQ answers in cards', () => {
  for (const f of ['functions/c/[slug].js', 'src/jpage.js']) {
    const s = read(f);
    assert.doesNotMatch(s, /max-width:70ch;margin:40px 0/, f + ' still pins the block to the left');
    assert.match(s, /<div class="cfaq"><h3>/, f + ' FAQ items are cards');
  }
  assert.match(css, /html:root:root:root \.catinfo\{[^}]*margin:48px auto[^}]*text-align:center/);
  assert.match(css, /html:root:root:root \.catinfo p\{[^}]*margin-left:auto;margin-right:auto/);
  assert.match(css, /html:root:root:root \.catinfo \.cfaq\{/);
});

test('about us page sits in the centre', () => {
  assert.match(read('functions/about.js'), /class="legal aboutpage"/);
  assert.match(css, /html:root:root:root \.aboutpage\{[^}]*margin-left:auto;margin-right:auto/);
  assert.match(css, /html:root:root:root \.aboutpage>h1,[^{]*\{[^}]*text-align:center/);
});
