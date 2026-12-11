(function () {
  var root = document.getElementById('cartRoot'); if (!root) return;
  var MODE = 'online', COUP = null, CODE = '', CERR = '', P = {}, CFG = { freeShippingAbove: 999, shipping: 79 }, CLOSED = false, busy = false, S = null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rupee = function (n) { n = Number(n); return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };

  function lines() {
    var c = WC.cart(), out = [];
    Object.keys(c).forEach(function (id) { var p = P[id]; if (!p || p.soldOut) { WC.set(id, 0); return; } out.push({ p: p, q: c[id] }); });
    return out;
  }
  function totals(ls) {
    var sub = ls.reduce(function (a, l) { return a + l.p.price * l.q; }, 0);
    var ship = sub === 0 ? 0 : (sub >= CFG.freeShippingAbove ? 0 : CFG.shipping);
    var disc = COUP && COUP.discount ? COUP.discount / 100 : 0, soff = COUP && COUP.shippingOff ? COUP.shippingOff / 100 : 0;
    ship = Math.max(0, ship - soff);
    var codOn = MODE === 'cod' && CFG.cod && CFG.cod.enabled, fee = codOn ? CFG.cod.fee : 0, total = Math.max(1, sub - disc + ship) + fee;
  var adv = codOn ? Math.min(CFG.cod.advance, total - 1) : 0;
  var mrpT = ls.reduce(function (a, l) { return a + (l.p.mrp || l.p.price) * l.q; }, 0), cnt = ls.reduce(function (a, l) { return a + l.q; }, 0);
  return { mrpT: mrpT, mrpOff: mrpT - sub, cnt: cnt, sub: sub, ship: ship, disc: disc, cod: fee, total: total, adv: adv, due: codOn ? total - adv : 0, codOn: codOn };
  }

  function couponBox() {
    if (COUP && COUP.code && !COUP.auto) return '<div class="cpn on"><span>🏷 <b>' + esc(COUP.code) + '</b> · ' + esc(COUP.label) + ' applied</span><button type="button" id="cpRm">Remove</button></div>';
    var auto = COUP && COUP.auto ? '<div class="cpn on" style="margin-bottom:8px"><span>🏷 Offer applied: <b>' + esc(COUP.label) + '</b></span></div>' : '';
    return auto + '<div class="cpn"><div class="cprow"><input id="cpIn" placeholder="Discount code" autocapitalize="characters" autocomplete="off" value="' + esc(CODE) + '"><button type="button" id="cpGo">Apply</button></div>' + (CERR ? '<div class="cperr">' + esc(CERR) + '</div>' : '') + '</div>';
  }
  async function refreshCoupon(code, manual) {
    if (code !== undefined) CODE = code;
    var items = lines().map(function (l) { return { id: l.p.id, qty: l.q }; });
    if (!items.length) { COUP = null; return; }
    var f = $('co'), email = f && f.elements.email ? f.elements.email.value : '';
    try {
      var r = await post('/api/coupon', { items: items, code: CODE, email: email });
      CERR = ''; COUP = r.none ? null : r;
    } catch (e) {
      if (manual) { CERR = e.message; }
      if (CODE) { CODE = ''; try { var r2 = await post('/api/coupon', { items: items, code: '', email: email }); COUP = r2.none ? null : r2; } catch (x) { COUP = null; } } else COUP = null;
    }
    keepForm(); render();
  }
  function payOpts(t) {
  var c = CFG.cod, on = c && c.enabled;
  return '<fieldset class="payopts"><legend>Payment method</legend>' +
    '<label class="po' + (MODE === 'online' || !on ? ' on' : '') + '"><input type="radio" name="paymode" value="online"' + (MODE === 'online' || !on ? ' checked' : '') + '> <span><b>Pay online now</b><small>UPI, cards or net banking. Secure, via Razorpay.</small></span></label>' +
    (on ? '<label class="po' + (MODE === 'cod' ? ' on' : '') + '"><input type="radio" name="paymode" value="cod"' + (MODE === 'cod' ? ' checked' : '') + '> <span><b>Cash on Delivery</b><small>Pay ' + rupee(c.advance) + ' now online, and the rest in cash when it arrives. A ' + rupee(c.fee) + ' cash on delivery fee applies. The advance is not refunded if you refuse the parcel at the door. It is refunded if you cancel before dispatch, or if the item is damaged or wrong.</small></span></label>'
      : '<label class="po off" aria-disabled="true"><input type="radio" name="paymode" value="cod" disabled> <span><b>Cash on Delivery <em>Coming soon</em></b><small>Not available yet. Pay online for now, and damaged or wrong items can be returned within 7 days.</small></span></label>') +
    '</fieldset>';
}

  var SK = 'wc_saved';
  function getSaved() { try { return JSON.parse(localStorage.getItem(SK) || '[]').filter(function (id) { return P[id] && !P[id].soldOut; }); } catch (e) { return []; } }
  function putSaved(a) { try { localStorage.setItem(SK, JSON.stringify(a)); } catch (e) {} }
  function pct(p) { return p.mrp && p.mrp > p.price ? Math.round((p.mrp - p.price) / p.mrp * 100) : 0; }
  function priceHtml(p, q) {
    var d = pct(p);
    return '<div class="lp">' + (d ? '<span class="off">↓' + d + '%</span><s>' + rupee(p.mrp * q) + '</s>' : '') + '<b>' + rupee(p.price * q) + '</b></div>';
  }
  function missed(ls) {
    var inCart = {}; ls.forEach(function (l) { inCart[l.p.id] = 1; });
    var list = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return !inCart[p.id] && !p.soldOut && p.image; });
    var cat = ls.length ? ls[0].p.room : '';
    list.sort(function (a, b) { return (b.room === cat) - (a.room === cat) || pct(b) - pct(a); });
    list = list.slice(0, 10); if (!list.length) return '';
    return '<section class="missed"><h2>Items you may have missed</h2><div class="mrow">' + list.map(function (p) {
      var d = pct(p);
      return '<div class="mcard"><a href="' + esc(p.url) + '"><img loading="lazy" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" width="150" height="150"></a><a class="mn" href="' + esc(p.url) + '">' + esc(p.name) + '</a>' +
        '<div class="lp">' + (d ? '<span class="off">↓' + d + '%</span><s>' + rupee(p.mrp) + '</s>' : '') + '<b>' + rupee(p.price) + '</b></div><button type="button" class="btn alt sm" data-add="' + p.id + '">Add to cart</button></div>';
    }).join('') + '</div></section>';
  }
  function savedBox() {
    var ids = getSaved(); if (!ids.length) return '';
    return '<section class="savedbox"><h2>Saved for later (' + ids.length + ')</h2>' + ids.map(function (id) {
      var p = P[id];
      return '<div class="cline"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" width="72" height="90"><div><h3><a href="' + esc(p.url) + '">' + esc(p.name) + '</a></h3>' + priceHtml(p, 1) +
        '<div class="lact"><button type="button" data-unsave="' + id + '">Move to cart</button><button type="button" data-rmsaved="' + id + '">Remove</button></div></div></div>';
    }).join('') + '</section>';
  }
function render() {
    var ls = lines(), t = totals(ls);
    if (!ls.length) {
      root.innerHTML = '<div class="emptycart"><h2 style="font-family:var(--display);font-weight:500;font-size:1.8rem;color:var(--fg)">Your cart is empty</h2><p>Add something you like and it will wait for you here.</p><a class="btn" href="/#shop">Continue shopping</a></div><div class="cartgrid one"><div>' + savedBox() + missed([]) + '</div></div>';
      return;
    }
    root.innerHTML =
            '<div class="cartgrid"><div id="items"><div class="cartsec">' + ls.map(function (l) {
        var p = l.p, img = p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" width="96" height="120">' : '<div class="ph"></div>';
        return '<div class="cline">' + img + '<div class="lbody"><h3><a href="' + esc(p.url) + '">' + esc(p.name) + '</a></h3><div class="dim">' + esc(p.dim) + '</div>' +
          priceHtml(p, l.q) + '<div class="ldel">Delivery in 10 to 20 days · Free over ' + rupee(CFG.freeShippingAbove) + '</div>' +
          '<div class="qtyc"><button data-dec="' + p.id + '" aria-label="Fewer">−</button><span>' + l.q + '</span><button data-inc="' + p.id + '" aria-label="More">+</button></div>' +
          '<div class="lact"><button type="button" data-save="' + p.id + '">Save for later</button><button type="button" data-rm="' + p.id + '">Remove</button><button type="button" data-buy="' + p.id + '">Buy this now</button></div></div></div>';
      }).join('') + '</div>' + savedBox() + missed(ls) + '<p class="contshop"><a href="/#shop">← Continue shopping</a></p><ul class="assure"><li><b>Secure payment</b><span>UPI, cards and net banking via Razorpay</span></li><li><b>Delivery in 10 to 20 days</b><span>Tracked, across India</span></li><li><b>Easy returns</b><span>If it arrives damaged or wrong</span></li><li><b>Support</b><span>support@winkcasa.com</span></li></ul></div>' +
            '<aside class="summary"><h2>Price details</h2>' +
      '<div class="srow"><span>Price (' + t.cnt + ' item' + (t.cnt > 1 ? 's' : '') + ')</span><span>' + rupee(t.mrpT) + '</span></div>' +
      ((t.mrpOff + t.disc) > 0 ? '<div class="srow disc"><span>Discount' + (t.disc && COUP.code ? ' (incl. ' + esc(COUP.code) + ')' : '') + '</span><span>−' + rupee(t.mrpOff + t.disc) + '</span></div>' : '') +
      '<div class="srow"><span>Delivery charges</span><span>' + (t.ship ? rupee(t.ship) : (t.sub ? '<s>' + rupee(CFG.shipping) + '</s> <span class="free">Free</span>' : 'Free')) + '</span></div>' +
      (t.ship ? '<div class="srow" style="font-size:.8rem">Add ' + rupee(CFG.freeShippingAbove - t.sub) + ' more for free delivery</div>' : '') +
      couponBox() +
      (t.codOn ? '<div class="srow"><span>Cash on delivery fee</span><span>' + rupee(t.cod) + '</span></div>' : '') +
      '<div class="srow t"><span>Total amount</span><span>' + rupee(t.total) + '</span></div>' +
      ((t.mrpOff + t.disc + (t.ship ? 0 : 0)) > 0 ? '<div class="savebanner">You will save ' + rupee(t.mrpOff + t.disc) + ' on this order</div>' : '') +
      (t.codOn ? '<div class="srow"><span>Pay now (advance)</span><span>' + rupee(t.adv) + '</span></div><div class="srow"><span>Pay in cash on delivery</span><span>' + rupee(t.due) + '</span></div>' : '') +
      '<div class="paym" aria-label="Payment options"><span class="pm">UPI</span><span class="pm">Credit &amp; debit cards</span><span class="pm">Net banking</span></div>' +
      payOpts(t) +
      '<form class="form" id="co" novalidate><h2 style="margin-top:14px">Delivery details</h2>' +
      '<label for="f_name">Full name</label><input id="f_name" name="name" autocomplete="name" required>' +
      '<div class="two"><div><label for="f_phone">Mobile number</label><input id="f_phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></div>' +
      '<div><label for="f_email">Email</label><input id="f_email" name="email" type="email" autocomplete="email" required></div></div>' +
      '<label for="f_address">Delivery address</label><textarea id="f_address" name="address" rows="3" autocomplete="street-address" required></textarea>' +
      '<div class="two"><div><label for="f_city">City</label><input id="f_city" name="city" autocomplete="address-level2" required></div>' +
      '<div><label for="f_pincode">Pincode</label><input id="f_pincode" name="pincode" inputmode="numeric" maxlength="6" autocomplete="postal-code" required></div></div>' +
      '<label for="f_state">State</label><input id="f_state" name="state" autocomplete="address-level1" required>' +
      '<button class="btn full" id="pay" type="submit"' + (CLOSED ? ' disabled' : '') + '>' + (CLOSED ? 'Store closed' : (t.codOn ? 'Pay ' + rupee(t.adv) + ' advance and place order' : 'Pay ' + rupee(t.total) + ' securely')) + '</button>' +
      '<p class="msg" id="msg" role="status">' + (CLOSED ? esc(S.store.closedMessage) : '') + '</p>' +
      '<p style="font-size:.78rem;color:var(--muted);margin:8px 0 0">' + (MODE === 'cod' ? 'The advance is paid by UPI, card or net banking on the next screen.' : 'Pay by UPI, card or net banking on the next screen.') + ' By paying you agree to our <a href="/terms">Terms</a> and <a href="/returns">Returns policy</a>.</p></form>' +
      '<p class="trustnote">🔒 Safe and secure payments. Easy returns if it arrives damaged or wrong. Support: support@winkcasa.com</p></aside></div>' +
      '<div class="cartbar"><div class="cbt">' + (t.mrpOff + t.disc > 0 ? '<s>' + rupee(t.mrpT) + '</s> ' : '') + '<b>' + rupee(t.total) + '</b>' + (t.codOn ? '<small>Pay ' + rupee(t.adv) + ' now</small>' : '') + '</div><button type="button" class="btn" id="barPay"' + (CLOSED ? ' disabled' : '') + '>Place order</button></div>';
    WC.paint(); var e = root.querySelector('[data-eta]'); if (e) e.innerHTML = WC.etaHtml(new Date());
    $('co').onsubmit = function (ev) { ev.preventDefault(); pay(); };
    $('barPay').onclick = function () { var f = $('co'); if (f.requestSubmit) f.requestSubmit(); else $('pay').click(); };
  Array.prototype.forEach.call(root.querySelectorAll('input[name=paymode]'), function (r) { r.onchange = function () { if (r.value === MODE) return; MODE = r.value; keepForm(); render(); }; });
    if ($('cpGo')) { $('cpGo').onclick = function () { var v = $('cpIn').value.trim(); if (v) refreshCoupon(v.toUpperCase(), true); }; $('cpIn').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); $('cpGo').click(); } }; }
    if ($('cpRm')) $('cpRm').onclick = function () { CERR = ''; refreshCoupon('', false); };
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var c = WC.cart();
    if (b.dataset.inc) WC.set(b.dataset.inc, (c[b.dataset.inc] || 0) + 1);
    else if (b.dataset.dec) WC.set(b.dataset.dec, (c[b.dataset.dec] || 0) - 1);
    else if (b.dataset.rm) WC.set(b.dataset.rm, 0);
    else if (b.dataset.add) { WC.set(b.dataset.add, 1); try { gtag('event', 'add_to_cart', { currency: 'INR', value: P[b.dataset.add].price, items: [{ item_id: String(b.dataset.add), item_name: P[b.dataset.add].name, price: P[b.dataset.add].price, quantity: 1 }] }); } catch (x) {} }
    else if (b.dataset.save) { var sv = getSaved(); if (sv.indexOf(b.dataset.save) < 0) sv.push(b.dataset.save); putSaved(sv); WC.set(b.dataset.save, 0); }
    else if (b.dataset.unsave) { putSaved(getSaved().filter(function (x) { return x !== b.dataset.unsave; })); WC.set(b.dataset.unsave, 1); }
    else if (b.dataset.rmsaved) { putSaved(getSaved().filter(function (x) { return x !== b.dataset.rmsaved; })); }
    else if (b.dataset.buy) { var sv2 = getSaved(); Object.keys(c).forEach(function (id) { if (id !== b.dataset.buy) { if (sv2.indexOf(id) < 0) sv2.push(id); WC.set(id, 0); } }); putSaved(sv2); var f0 = $('co'); keepForm(); render(); refreshCoupon(); var f1 = $('co'); if (f1) f1.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    else return;
    keepForm(); render(); refreshCoupon();
  });
  var saved = {};
  function keepForm() { var f = $('co'); if (!f) return; ['name', 'phone', 'email', 'address', 'city', 'pincode', 'state'].forEach(function (k) { saved[k] = f.elements[k].value; }); }
  var origRender = render; render = function () { origRender(); var f = $('co'); if (f) Object.keys(saved).forEach(function (k) { f.elements[k].value = saved[k]; }); };


  // Logged-in customers: fill the form from their default saved address.
  if (/(?:^|;\s*)wc_in=1/.test(document.cookie)) fetch('/api/account', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d.customer) return; var a = (d.addresses || [])[0] || {}, c = d.customer, f = $('co');
    var pre = { name: a.name || c.name, phone: a.phone || c.phone || '', email: c.email, address: a.address || '', city: a.city || '', pincode: a.pincode || '', state: a.state || '' };
    Object.keys(pre).forEach(function (k) { if (!saved[k]) saved[k] = pre[k] || ''; if (f && f.elements[k] && !f.elements[k].value) f.elements[k].value = pre[k] || ''; });
  }).catch(function () {});

  function say(t, cls) { var m = $('msg'); if (m) { m.textContent = t; m.className = 'msg ' + (cls || ''); } }
  function setBusy(v) { busy = v; var b = $('pay'); if (b) { b.disabled = v || CLOSED; var tt = totals(lines()); b.textContent = v ? 'Please wait…' : (tt.codOn ? 'Pay ' + rupee(tt.adv) + ' advance and place order' : 'Pay ' + rupee(tt.total) + ' securely'); } }
  async function post(url, data) {
    var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    var d = {}; try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
    return d;
  }
  function parseUtc(s) { return new Date(String(s).replace(' ', 'T') + 'Z'); }

  function gitems() { return lines().map(function (l) { return { item_id: String(l.p.id), item_name: l.p.name, price: l.p.price, quantity: l.q }; }); }

  async function pay() {
    if (busy || CLOSED) return;
    var f = $('co'); if (!f.reportValidity()) return;
    try { gtag('event', 'begin_checkout', { currency: 'INR', value: totals(lines()).total, items: gitems() }); } catch (x) {}
    var customer = {}; ['name', 'phone', 'email', 'address', 'city', 'pincode', 'state'].forEach(function (k) { customer[k] = f.elements[k].value; });
    var items = lines().map(function (l) { return { id: l.p.id, qty: l.q }; });
    setBusy(true); say('Creating your order…');
    try {
      var d = await post('/api/checkout', { items: items, customer: customer, coupon: CODE, mode: MODE });
      if (!window.Razorpay) throw new Error('The payment window did not load. Check your connection and try again.');
      var rz = new Razorpay({ key: d.keyId, amount: d.amount, currency: 'INR', name: 'WinkCasa', description: 'Order ' + d.orderRef, order_id: d.razorpayOrderId,
        prefill: { name: customer.name, email: customer.email, contact: customer.phone }, theme: { color: '#C9A45C' },
        handler: async function (resp) {
          say('Confirming your payment…');
          try { var v = await post('/api/verify', resp); done(v.orderRef || d.orderRef, d, customer); }
          catch (e) { say('Payment received, but we could not confirm it on screen. Your order ' + d.orderRef + ' is safe. Save this number and contact us if you do not hear from us.', 'err'); setBusy(false); }
        },
        modal: { ondismiss: function () { say('Payment cancelled. Your cart is saved.'); setBusy(false); } } });
      rz.on('payment.failed', function (e) { say((e.error && e.error.description) || 'Payment failed. Please try again.', 'err'); setBusy(false); });
      rz.open();
    } catch (e) { say(e.message, 'err'); setBusy(false); }
  }

  function done(ref, d, c) {
    var placed = parseUtc(d.placedAt), mn = parseUtc(d.deliveryMinAt), mx = parseUtc(d.deliveryMaxAt);
    try {
      var sent = false; try { sent = sessionStorage.getItem('wc_pur_' + ref) === '1'; } catch (e) {}
      if (!sent) { gtag('event', 'purchase', { transaction_id: ref, value: (d.orderTotal || d.amount) / 100, currency: 'INR', items: gitems() }); try { sessionStorage.setItem('wc_pur_' + ref, '1'); } catch (e) {} }
    } catch (x) {}
    WC.clear();
    document.title = 'Order confirmed | WinkCasa';
    root.innerHTML = '<div class="done"><h1>Thank you, your order is confirmed</h1><p style="color:var(--muted)">' + (d.mode === 'cod' ? 'We have received your advance. Keep your order number to track delivery, and keep the balance ready in cash for the delivery person.' : 'We have received your payment. Keep your order number to track delivery.') + '</p>' +
      '<dl><dt>Order number</dt><dd><b>' + esc(ref) + '</b></dd><dt>Order placed</dt><dd>' + esc(WC.fmtDT(placed)) + '</dd>' +
      '<dt>Expected delivery</dt><dd>' + esc(WC.fmtD(mn)) + ' to ' + esc(WC.fmtD(mx)) + ', by 9:00 PM</dd>' +
      '<dt>' + (d.mode === 'cod' ? 'Advance paid' : 'Amount paid') + '</dt><dd>' + rupee(d.amount / 100) + '</dd>' + (d.mode === 'cod' ? '<dt>Pay in cash on delivery</dt><dd>' + rupee((d.orderTotal - d.amount) / 100) + '</dd>' : '') + '<dt>Delivering to</dt><dd>' + esc(c.name) + ', ' + esc(c.address) + ', ' + esc(c.city) + ' ' + esc(c.pincode) + '</dd></dl>' +
      '<a class="btn" href="/track?ref=' + encodeURIComponent(ref) + '">Track your order</a> &nbsp; <a class="btn alt" href="/">Continue shopping</a></div>';
    window.scrollTo(0, 0);
  }

  (window.WC_CAT ? Promise.resolve(window.WC_CAT) : fetch('/api/catalog').then(function (r) { return r.json(); })).then(function (c) {
    c.products.forEach(function (p) { P[p.id] = p; });
    CFG = c.config; S = c.settings; CLOSED = !S.store.open; render(); refreshCoupon();
  }).catch(function () { root.innerHTML = '<p class="emptycart">We could not load your cart. Please refresh the page.</p>'; });
})();
