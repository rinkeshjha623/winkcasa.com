import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 11 Dec 2026: blog and legal body text was near-white (#d8d2c2) on the light background.
const css = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8');
const lastRule = (sel) => { const i = Math.max(css.lastIndexOf(sel + ','), css.lastIndexOf(sel + '{')); return i < 0 ? '' : css.slice(i, css.indexOf('}', i) + 1); };

test('blog and legal body text follows the theme colour, not a fixed light colour', () => {
  for (const sel of ['html:root:root:root .article p', 'html:root:root:root .legal p']) {
    const r = lastRule(sel);
    assert.match(r, /color:var\(--fg\)/, sel);
  }
  assert.ok(css.lastIndexOf('html:root:root:root .article p') > css.lastIndexOf('#d8d2c2'), 'override must come after the old rule');
});

test('the article kicker keeps the accent colour', () => {
  assert.match(lastRule('html:root:root:root .article p.label'), /color:var\(--accent\)/);
});

test('the stylesheet version matches on every page', () => {
  const v = (f) => (readFileSync(new URL(f, import.meta.url), 'utf8').match(/site\.css\?v=(\w+)/) || [])[1];
  assert.equal(v('../../src/seo.js'), v('../../public/index.html'));
});
