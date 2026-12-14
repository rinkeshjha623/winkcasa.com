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

test('the capture button only lives inside the hidden camera view', () => {
  const m = stage.match(/<div class="trycam"[^>]*>/);
  assert.ok(m, 'camera view exists'); assert.match(m[0], /\shidden/);
  const cam = stage.slice(stage.indexOf(m[0]));
  assert.match(cam, /id="bSnap"/); assert.match(cam, /id="bCancel"/);
  assert.equal((stage.match(/id="bSnap"/g) || []).length, 1, 'only one capture button');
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

// 14 Dec 2026 (owner: "change more"): make the page look like a shop, not a form.
test('the hero is a coloured banner', () => {
  assert.match(html, /class="cathead tryhero"/);
  assert.match(css, /#tryPage \.tryhero\{[^}]*linear-gradient/);
});

test('real store pieces show before any photo, linked to their product pages', () => {
  const res = html.slice(html.indexOf('id="tryRes"'), html.indexOf('class="sec tryinfo"'));
  assert.match(res, /class="tpgrid"/);
  const links = [...res.matchAll(/<a class="tpitem" href="(\/p\/[^"]+)"/g)];
  assert.ok(links.length >= 3, 'at least three real pieces, got ' + links.length);
  assert.match(res, /<img [^>]*src="[^"]+"[^>]*loading="lazy"/);
  assert.match(res, /₹\d/);
});

// 14 Dec 2026 (owner: "capture button should be also on camera"): the shutter sits on the live camera view.
test('the capture and cancel buttons sit on top of the live camera view', () => {
  const m = stage.match(/<div class="trycam" id="tryCam" hidden>([\s\S]*?)<\/div><\/div>/);
  assert.ok(m, 'camera wrapper exists and starts hidden');
  assert.match(m[1], /<video id="tryVideo"/);
  assert.match(m[1], /id="bSnap"[^>]*aria-label="Capture photo"/);
  assert.match(m[1], /id="bCancel"/);
  assert.match(css, /#tryPage \.trycam \.camctl\{[^}]*position:absolute/);
  const js = readFileSync(new URL('../../public/try.js', import.meta.url), 'utf8');
  assert.match(js, /\$\('tryCam'\)/);
});

// 14 Dec 2026 (owner: "this also should be redesign, center align or more effective"):
// "How Find your look works" was a left-aligned dark poster with empty space beside it.
test('how it works is three centred step cards, not the dark poster', () => {
  const info = html.slice(html.indexOf('class="sec tryinfo"'), html.indexOf('</main>'));
  assert.doesNotMatch(info, /class="pinfig"/);
  const steps = info.match(/<li class="hwstep">/g) || [];
  assert.equal(steps.length, 3);
  assert.match(info, /class="hwlinks"/);
  assert.match(info, /class="tryfaq"/);
  assert.match(css, /#tryPage \.tryinfo\{[^}]*text-align:center/);
  assert.match(css, /#tryPage \.hwsteps\{[^}]*grid-template-columns:repeat\(3/);
});

test('the guide links and FAQ answers are all still there', () => {
  for (const s of ['earrings-for-your-face-shape', 'how-to-find-your-face-shape-at-home', 'necklace-for-your-face-shape-and-neckline', 'claw-clip-styles-for-your-face-shape']) assert.match(html, new RegExp('/blog/' + s));
  assert.equal((html.match(/<details>/g) || []).length, 6);
});

// Live check 14 Dec 2026: ".sec p{max-width:72ch}" left the "Simple and private"
// and "Style guides" labels sitting left of centre. Paragraphs in the section must centre.
test('labels in how it works sit in the centre', () => {
  assert.match(css, /#tryPage \.tryinfo p\{[^}]*margin-left:auto;margin-right:auto/);
  assert.match(css, /#tryPage \.hwlinks \.label\{[^}]*max-width:none/);
});

test('the "Simple and private" label is centred too', () => {
  assert.match(css, /#tryPage \.tryinfo>\.label\{margin:0 auto 6px/);
});

// 14 Dec 2026 (owner: "save my photo consent before show full image, i want photo"):
// ask about saving the photo first, before the full photo and picks show. Both answers
// still show the result, so consent stays a free choice.
test('the save-photo question comes before the full result', () => {
  const js = readFileSync(new URL('../../public/try.js', import.meta.url), 'utf8');
  const box = html.slice(html.indexOf('id="tryBox"'), html.indexOf('id="tryCam"'));
  assert.match(box, /<div class="tryask" id="tryAsk" hidden>/);
  assert.match(box, /I agree that WinkCasa may save this photo for 90 days/);
  assert.match(box, /id="aYes"[^>]*>Yes, save my photo</);
  assert.match(box, /id="aNo"[^>]*>No, just show my look</);
  assert.match(css, /#tryPage \.trybox\.asking canvas\{[^}]*filter:blur/);
  const an = js.slice(js.indexOf('async function analyse'), js.indexOf('// Ask about saving'));
  assert.match(an, /askSave\(\)/);
  assert.doesNotMatch(an, /results\(\)/);
  assert.match(js, /\$\('aNo'\)\.onclick/);
  assert.match(js, /\$\('aYes'\)\.onclick[\s\S]*\/api\/selfie/);
});
