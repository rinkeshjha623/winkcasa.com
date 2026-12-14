import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { onRequestGet } from '../../functions/api/cutout.js';

// 14 Dec 2026: owner asked for the free AI try-on. The model ships with the site and runs on the shopper's phone.
const js = readFileSync(new URL('../../public/try.js', import.meta.url), 'utf8');
const model = new URL('../../public/models/u2netp.onnx', import.meta.url);

test('the cut-out model ships with the site', () => {
  assert.ok(existsSync(model)); assert.ok(statSync(model).size > 4e6 && statSync(model).size < 6e6);
  assert.ok(existsSync(new URL('../../public/models/LICENSE-u2net.txt', import.meta.url)), 'its Apache 2.0 notice ships too');
});

test('the model is served with a long cache', () => {
  const h = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  assert.match(h, /\/models\/\*\n\s+Cache-Control: public, max-age=\d{6,}/);
});

test('try.js runs the model in the browser with onnxruntime-web, on one thread', () => {
  assert.match(js, /cdn\.jsdelivr\.net\/npm\/onnxruntime-web@\d+\.\d+\.\d+\/dist\//);
  assert.match(js, /'\/models\/u2netp\.onnx'/);
  assert.match(js, /numThreads\s*=\s*1/);
  assert.match(js, /T\.u2Input\(/); assert.match(js, /T\.maskOk\(/); assert.match(js, /T\.alphaOf\(/);
});

test('product photos that show a person\'s face are skipped', () => {
  const lc = js.slice(js.indexOf('function loadCut'), js.indexOf('function makeCut'));
  assert.match(lc, /hasFace\(/);
  assert.match(js, /function hasFace\(/);
});

test('the old colour cut-out is only a fallback when the AI model cannot run', () => {
  const lc = js.slice(js.indexOf('function loadCut'), js.indexOf('function makeCut'));
  assert.match(lc, /aiCut\(/);
  assert.ok(lc.indexOf('aiCut(') < lc.indexOf('makeCut('), 'AI first');
});

test('hair pieces use the new placement', () => { assert.match(js, /T\.hairSpot\(/); });

async function get(u) { return onRequestGet({ request: new Request('https://winkcasa.com/api/cutout?u=' + encodeURIComponent(u)) }); }

test('the image relay accepts the CJ product-centre image host', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response(new Uint8Array([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]), { status: 200 });
  try { const r = await get('https://cj-product-center.oss-accelerate.aliyuncs.com/a/b.jpg'); assert.equal(r.status, 200); }
  finally { globalThis.fetch = real; }
});

test('the image relay still refuses other aliyuncs hosts and look-alikes', async () => {
  for (const u of ['https://evil.oss-accelerate.aliyuncs.com/x.jpg', 'https://cj-product-center.oss-accelerate.aliyuncs.com.evil.com/x.jpg', 'http://cj-product-center.oss-accelerate.aliyuncs.com/x.jpg']) {
    assert.equal((await get(u)).status, 403, u);
  }
});
