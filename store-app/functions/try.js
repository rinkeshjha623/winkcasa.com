import { getSettings, activeProducts, categoriesOf, publicProduct } from '../src/store.js';
import '../public/try-logic.js';
import { SITE, headTags, pageShell, faqLd, breadcrumbLd, esc } from '../src/seo.js';

const FAQ = [
  { q: 'What is the WinkCasa face shape finder?', a: 'Find your look is a free tool that reads your face shape from a selfie, shows where earrings, necklaces, hair clips and facial massage tools sit on your face, and suggests matching pieces from the WinkCasa store.' },
  { q: 'Is my photo uploaded or stored?', a: 'No. Face detection runs inside your browser, so your photo stays on your device. A photo is only saved if you tick the consent box and press Save, and saved photos are deleted automatically after 90 days.' },
  { q: 'Does it work for men?', a: 'Yes. Choose Men before or after adding your photo and you will see chains, bracelets, rings and grooming tools instead of earrings and hair accessories.' },
  { q: 'Which face shapes does it recognise?', a: 'Oval, round, square, heart and long (oblong). If the suggestion does not feel right, you can switch shape with one tap.' },
  { q: 'Is it accurate?', a: 'It is a styling guide, not an exact measurement. Use a bright, front-facing photo with your hair tucked back for the best result.' },
  { q: 'Which earrings suit my face shape?', a: 'Drops suit round faces, hoops suit square faces, teardrops suit heart-shaped faces, wide hoops and studs suit long faces, and oval faces suit almost anything. See the full earring guide on our blog.' },
];

// /try — "Find your look": on-device face-shape detection, placement guide and product picks.
export async function onRequestGet({ env }) {
  const [rows, S] = await Promise.all([activeProducts(env), getSettings(env)]);
  const cats = categoriesOf(rows, S);
  const show = globalThis.WCTryLogic.showcase(rows.map(publicProduct));
  const tile = (p) => `<a class="tpitem" href="${esc(p.url)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" width="160" height="200" loading="lazy" decoding="async"><span class="tpname">${esc(p.name)}</span><b>₹${Number(p.price).toLocaleString('en-IN')}</b></a>`;
  const row = (label, list) => (list.length ? `<p class="tprow">${label}</p><div class="tpgrid">${list.map(tile).join('')}</div>` : '');
  const main = `<main class="wrap" id="tryPage"><div class="cathead tryhero"><p class="label">Find your look</p><h1>Styled to your face</h1>
<p>Add a selfie. We read your face shape, show where each piece sits and pick what suits you.</p>
<ul class="trybadges"><li>Free to use</li><li>Your photo stays on your device</li><li>For women and men</li></ul></div>
<div class="tryshell"><div class="trystage">
<div class="trysteps"><div class="trystep" id="tryFor"><p class="label"><b>1</b> Who are you styling?</p><div class="chips forpick" role="group" aria-label="Who are you styling?"><button type="button" class="chip" data-for="women" aria-pressed="false">Women</button><button type="button" class="chip" data-for="men" aria-pressed="false">Men</button></div></div>
<div class="trystep"><p class="label"><b>2</b> Add your photo</p><div class="trysrc" id="trySrc"><button class="btn" type="button" id="bSelfie">Take a selfie</button><label class="btn alt">Upload a photo<input type="file" id="fUpload" accept="image/*" hidden></label></div>
<input type="file" id="fSelfie" accept="image/*" capture="user" hidden><p class="fine">Use a bright, front-facing photo with your hair tucked back so your ears show.</p></div></div>
<div class="trybox" id="tryBox"><canvas id="tryCanvas" width="640" height="800" aria-label="Your photo with placement guide"></canvas>
<div class="tryempty" id="tryEmpty"><div class="tryicon">✦</div><p>Your photo and placement guide will show here.</p></div><div class="tryload" id="tryLoad" hidden>Reading your face…</div><div class="tryask" id="tryAsk" hidden><p class="askhead">Your look is ready</p><p>Can WinkCasa save this photo? I agree that WinkCasa may save this photo for 90 days to improve style suggestions. I can ask for it to be deleted at any time.</p><div class="askbtns"><button class="btn" type="button" id="aYes">Yes, save my photo</button><button class="btn alt" type="button" id="aNo">No, just show my look</button></div><p class="fine">Your look shows either way.</p></div></div>
<div class="trycam" id="tryCam" hidden><video id="tryVideo" playsinline muted></video><p class="camtip">Look straight at the camera, then press the round button.</p><div class="camctl" id="camCtl"><button class="camx" type="button" id="bCancel" aria-label="Close camera">×</button><button class="shutter" type="button" id="bSnap" aria-label="Capture photo"><span></span></button></div></div></div>
<div class="tryres" id="tryRes"><div class="trypreview"><p class="label">What you will get</p>
<div class="tpcard"><span class="tpico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><path d="M8.5 15c2 2 5 2 7 0"/></svg></span><div><h3>Your face shape</h3><p>We match your face to one of five shapes. You can switch shape with one tap.</p><ul class="tpshapes"><li><svg viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="24" rx="13" ry="18"/></svg><span>Oval</span></li><li><svg viewBox="0 0 40 48" aria-hidden="true"><circle cx="20" cy="24" r="16"/></svg><span>Round</span></li><li><svg viewBox="0 0 40 48" aria-hidden="true"><rect x="5" y="7" width="30" height="34" rx="7"/></svg><span>Square</span></li><li><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M5 12c0-4 5-6 15-6s15 2 15 6c0 12-7 26-15 32C12 38 5 24 5 12z"/></svg><span>Heart</span></li><li><svg viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="24" rx="11" ry="21"/></svg><span>Long</span></li></ul></div></div>
<div class="tpcard"><span class="tpico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg></span><div><h3>Placement guide</h3><p>See on your own photo where each piece sits, from earring drop to chain length.</p></div></div>
<div class="tpcard"><span class="tpico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg></span><div><h3>Picks for you</h3><p>Earrings, necklaces and hair accessories for women, or chains, bracelets and rings for men, chosen for your face shape.</p>${row('For women', show.women)}${row('For men', show.men)}</div></div>
</div></div></div>
<section class="sec tryinfo"><p class="label">Simple and private</p><h2>How Find your look works</h2>
<ol class="hwsteps"><li class="hwstep"><span class="hwnum">1</span><h3>Choose who it is for</h3><p>Pick Women or Men so the picks suit the person in the photo.</p></li><li class="hwstep"><span class="hwnum">2</span><h3>Add a front-facing photo</h3><p>Your browser finds your face and compares your forehead, cheekbones and jaw with the length of your face.</p></li><li class="hwstep"><span class="hwnum">3</span><h3>See your shape and picks</h3><p>Get your face shape, a placement guide on your photo and pieces from our store that suit you.</p></li></ol>
<p class="hwnote">Your photo stays on your device. Nothing is uploaded unless you choose to save it.</p>
<div class="hwlinks"><p class="label">Style guides</p><a href="/blog/earrings-for-your-face-shape">Earrings for your face shape</a><a href="/blog/how-to-find-your-face-shape-at-home">Find your face shape at home</a><a href="/blog/necklace-for-your-face-shape-and-neckline">Necklace for your face shape</a><a href="/blog/claw-clip-styles-for-your-face-shape">Claw clip styles</a></div>
<div class="tryfaq"><h2>Frequently asked questions</h2>${FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section></main>`;
  const html = pageShell({
    head: headTags({ title: 'Find your look: face shape and jewellery suggestions | WinkCasa', description: 'Upload a selfie to find your face shape and see which earrings, necklaces and hair accessories suit you. Private: your photo never leaves your device.', canonical: SITE + '/try', image: '/pins/find-your-look.png' }),
    S, cats, main, scripts: '<script src="/try-logic.js" defer></script><script src="/try.js" defer></script>',
    jsonld: [faqLd(FAQ), breadcrumbLd([{ name: 'Home', url: SITE + '/' }, { name: 'Find your look', url: SITE + '/try' }]),
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'WinkCasa Find your look', url: SITE + '/try', applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description: 'Free, private face shape finder that suggests earrings, necklaces and hair accessories.', publisher: { '@id': SITE + '/#organization' } }],
  });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
