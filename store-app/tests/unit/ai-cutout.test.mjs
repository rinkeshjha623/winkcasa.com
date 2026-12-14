import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// 14 Dec 2026: the try-on pasted bits of the model's hair and skin onto the shopper's face.
// The free fix runs a small AI cut-out model (U2-Net small) on the shopper's phone; its maths lives in try-logic.js.
const src = readFileSync(new URL('../../public/try-logic.js', import.meta.url), 'utf8');
const box = { window: {} }; vm.runInNewContext(src, box);
const L = box.window.WCTryLogic;

test('u2Input turns RGBA pixels into the model input: channels first, scaled by the brightest value, then normalised', () => {
  // 2x2 image: white, black, red, grey(128)
  const px = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255, 128, 128, 128, 255]);
  const t = L.u2Input(px, 2);
  assert.equal(t.length, 12);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, a + ' vs ' + b);
  near(t[0], (1 - 0.485) / 0.229);            // R of white
  near(t[1], (0 - 0.485) / 0.229);            // R of black
  near(t[4 + 0], (1 - 0.456) / 0.224);        // G of white
  near(t[8 + 2], (0 - 0.406) / 0.225);        // B of red
  near(t[3], (128 / 255 - 0.485) / 0.229);    // R of grey
});

test('u2Input of a dull photo is scaled by its own brightest value', () => {
  const px = new Uint8ClampedArray([100, 100, 100, 255, 50, 50, 50, 255, 0, 0, 0, 255, 0, 0, 0, 255]);
  const t = L.u2Input(px, 2);
  assert.ok(Math.abs(t[0] - (1 - 0.485) / 0.229) < 1e-4);
});

test('normMask stretches the model output to 0..1', () => {
  const m = L.normMask(new Float32Array([2, 4, 6, 4]));
  assert.deepEqual(Array.from(m), [0, 0.5, 1, 0.5]);
  assert.deepEqual(Array.from(L.normMask(new Float32Array([3, 3]))), [0, 0], 'a flat output means nothing was found');
});

test('alphaOf gives soft edges instead of a hard cut', () => {
  assert.equal(L.alphaOf(0.1), 0); assert.equal(L.alphaOf(0.95), 255);
  const mid = L.alphaOf(0.5); assert.ok(mid > 60 && mid < 200, 'edge pixels are partly see-through');
});

// helpers to draw test masks
const W = 40, H = 40;
function mask(fill) { const m = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = fill(x, y) ? 1 : 0; return m; }

test('a clean piece in the middle of the photo is accepted, with its box', () => {
  const s = L.maskStats(mask((x, y) => x >= 12 && x < 28 && y >= 10 && y < 30), W, H);
  assert.equal(s.box.x0, 12); assert.equal(s.box.x1, 27); assert.equal(s.box.y0, 10); assert.equal(s.box.y1, 29);
  assert.equal(s.edges, 0);
  assert.ok(L.maskOk(s));
});

test('a pair of earrings (two pieces) is accepted', () => {
  const s = L.maskStats(mask((x, y) => (x >= 6 && x < 14 || x >= 26 && x < 34) && y >= 10 && y < 30), W, H);
  assert.ok(L.maskOk(s));
});

test('an empty or nearly empty result is rejected', () => {
  assert.equal(L.maskOk(L.maskStats(mask(() => false), W, H)), false);
  assert.equal(L.maskOk(L.maskStats(mask((x, y) => x === 20 && y === 20), W, H)), false);
});

test('a result that fills the photo (a model or a room) is rejected', () => {
  assert.equal(L.maskOk(L.maskStats(mask((x, y) => y > 4), W, H)), false);
});

test('a result that runs off three sides of the photo is rejected', () => {
  assert.equal(L.maskOk(L.maskStats(mask((x, y) => y >= 15 && y < 25 || x < 3), W, H)), false);
});

test('scattered bits (debris) are rejected', () => {
  const s = L.maskStats(mask((x, y) => x % 8 < 2 && y % 8 < 2), W, H);
  assert.equal(L.maskOk(s), false);
});

const G = { l: { x: 100, y: 200 }, r: { x: 300, y: 200 }, W: 200, roll: 0, chin: { x: 200, y: 420 }, nose: { x: 200, y: 290 }, top: { x: 200, y: 100 }, Lh: 320 };

test('a hair clip goes on the side of the head, above the hairline, not on the forehead', () => {
  ['claw', 'clip', undefined].forEach((t) => {
    const s = L.hairSpot(G, t);
    assert.ok(Math.abs(s.x - G.top.x) >= G.W * 0.35, 'to the side, x=' + s.x);
    assert.ok(s.y <= G.top.y, 'above the hairline, y=' + s.y);
  });
});

test('a headband sits across the top of the head', () => {
  const s = L.hairSpot(G, 'headband');
  assert.equal(s.x, G.top.x); assert.ok(s.y < G.top.y); assert.equal(s.rot, 0);
});
