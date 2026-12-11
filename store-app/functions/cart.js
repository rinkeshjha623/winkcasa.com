import { getSettings, activeProducts, categoriesOf, publicProduct } from '../src/store.js';
import { SITE, headTags, pageShell } from '../src/seo.js';

// /cart — the cart and checkout page. The cart itself lives in the shopper's browser.
export async function onRequestGet({ env }) {
  const [rows, S] = await Promise.all([activeProducts(env), getSettings(env)]);
  const cats = categoriesOf(rows, S);
  const main = `<main class="wrap" id="cartPage"><div class="cathead"><p class="label">Checkout</p><h1>Your cart</h1></div><div id="cartRoot"><noscript><p>Please turn on JavaScript to use the cart.</p></noscript></div></main>`;
  const html = pageShell({
    head: headTags({ title: 'Your cart | WinkCasa', description: 'Review your WinkCasa cart and pay securely by UPI, card or net banking. Delivered within 10 to 20 days across India.', canonical: SITE + '/cart', noindex: true }),
    S, cats, main, scripts: `<script>window.WC_CAT=${cartCatalog(rows, S)};</script><script src="https://checkout.razorpay.com/v1/checkout.js" async></script><script src="/cartpage.js" defer></script>`,
  });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// The cart draws from this inline copy instead of waiting for /api/catalog (the whole catalogue, slow on phones).
function cartCatalog(rows, S) {
  const products = rows.map(publicProduct).map(({ id, name, room, price, mrp, dim, url, image, soldOut }) => ({ id, name, room, price, mrp, dim: (dim || '').slice(0, 200), url, image, soldOut }));
  const data = { settings: S, config: { freeShippingAbove: S.shipping.freeShippingAbove, shipping: S.shipping.charge, cod: S.cod }, products };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
