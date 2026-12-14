import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeDB } from '../helpers/d1.mjs';
import { onRequestGet } from '../../functions/try.js';

// 14 Dec 2026: "Take a selfie", "Upload a photo", "Use webcam" and "Capture" all showed at once and confused shoppers.
const env = { DB: makeDB() };
const html = await (await onRequestGet({ env })).text();
const css = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8');
const stage = html.slice(html.indexOf('class="trystage"'), html.indexOf('class="tryres"'));

test('the page first asks who the look is for: women or men', () => {
  assert.match(html, /data-for="women"/); assert.match(html, /data-for="men"/);
  assert.ok(html.indexOf('data-for="men"') < html.indexOf('id="fUpload"'), 'the choice comes before the photo buttons');
});

test('only two photo choices show at first: take a selfie and upload a photo', () => {
  const src = stage.slice(stage.indexOf('class="trysrc"'), stage.indexOf('</div>', stage.indexOf('class="trysrc"')));
  assert.match(src, /Take a selfie/); assert.match(src, /Upload a photo/);
  assert.doesNotMatch(stage, /Use webcam/i);
  assert.doesNotMatch(src, /Capture/);
});

test('the capture button only lives inside the hidden webcam controls', () => {
  const m = stage.match(/<div class="camctl"[^>]*>/);
  assert.ok(m, 'webcam controls exist'); assert.match(m[0], /\shidden/);
  const ctl = stage.slice(stage.indexOf(m[0]));
  assert.match(ctl.slice(0, ctl.indexOf('</div>')), /id="bSnap"[^>]*>Capture photo/);
  assert.match(ctl.slice(0, ctl.indexOf('</div>')), /id="bCancel"/);
});

test('hidden buttons on the try page really hide (the theme .btn display used to win over [hidden])', () => {
  assert.match(css, /html:root:root:root #tryPage \[hidden\]\{display:none!important\}/);
});

test('copy mentions men\'s pieces and the picks logic loads before the page script', () => {
  assert.match(html, /chains, bracelets and rings/i);
  assert.ok(html.indexOf('/try-logic.js') > 0 && html.indexOf('/try-logic.js') < html.indexOf('/try.js"'));
});

// 14 Dec 2026 (owner: "this ui design looks not good"): a big empty photo box filled the first screen,
// the steps sat below the fold and the right half of the page was blank.
test('the steps come before the photo box so shoppers see what to do first', () => {
  assert.ok(stage.indexOf('class="trysteps"') >= 0 && stage.indexOf('class="trysteps"') < stage.indexOf('id="tryBox"'));
});

test('before a photo, the right side previews what the shopper gets instead of a blank space', () => {
  const res = html.slice(html.indexOf('id="tryRes"'), html.indexOf('class="sec tryinfo"'));
  assert.match(res, /class="trypreview"/);
  for (const s of ['Oval', 'Round', 'Square', 'Heart', 'Long']) assert.match(res, new RegExp('>' + s + '<'));
  assert.match(res, /Placement guide/i); assert.match(res, /Picks for you/i);
  assert.match(res, /chains, bracelets and rings/i);
});

test('the hero shows short trust points instead of a long privacy paragraph', () => {
  const head = html.slice(html.indexOf('class="cathead'), html.indexOf('class="tryshell"'));
  assert.match(head, /class="trybadges"/);
  assert.match(head, /Free/); assert.match(head, /stays on your device/i);
});

test('the empty photo box shrinks instead of filling the screen', () => {
  assert.match(css, /#tryPage \.trybox:has\(\.tryempty:not\(\[hidden\]\)\)\{[^}]*aspect-ratio:auto/);
});
