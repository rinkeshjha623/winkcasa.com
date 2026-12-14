/* Find your look: which products to suggest. Pure logic, shared by /try.js and the unit tests. */
(function (root) {
  var SHAPES = {
    oval: { name: 'Oval', note: 'Balanced proportions: almost every style suits you. Statement hoops, layered chains and clips all work.', ear: ['hoop', 'drop', 'stud'], neck: ['layered', 'pendant', 'choker', 'pearl'], hair: ['claw', 'headband', 'clip'] },
    round: { name: 'Round', note: 'Soft, full cheeks. Lengthening drops and V-shaped pendants add vertical line; high clips add height.', ear: ['drop', 'hoop'], neck: ['pendant', 'layered', 'pearl'], hair: ['claw', 'headband', 'clip'] },
    square: { name: 'Square', note: 'Strong jawline. Curved hoops and soft pearls soften angles; round shapes sit beautifully.', ear: ['hoop', 'drop', 'stud'], neck: ['pearl', 'pendant', 'layered'], hair: ['clip', 'headband', 'claw'] },
    heart: { name: 'Heart', note: 'Wider forehead, narrower chin. Pieces that widen towards the bottom, like drops, balance the face.', ear: ['drop', 'hoop', 'stud'], neck: ['choker', 'pearl', 'pendant'], hair: ['clip', 'claw', 'headband'] },
    long: { name: 'Long', note: 'Elegant length. Wide studs and hoops add width; chokers and pearls keep proportions balanced.', ear: ['hoop', 'stud', 'drop'], neck: ['choker', 'pearl', 'layered'], hair: ['clip', 'headband', 'claw'] }
  };
  var MEN_NOTES = {
    oval: 'Balanced proportions: most pieces suit you. A mid-length chain, a curb bracelet and a plain band ring are easy wins.',
    round: 'Soft, full cheeks. A longer chain that sits below the collarbone adds vertical line; slim links look sharper than chunky ones.',
    square: 'Strong jawline. Rounded links and bead bracelets balance the angles; a medium-length chain sits well.',
    heart: 'Wider forehead, narrower chin. A shorter, slightly heavier chain adds weight near the chin.',
    long: 'Long face. A shorter chain close to the neck and a wider band ring keep the proportions balanced.'
  };

  // Pieces styled for women: never suggested to men.
  var FEMININE = /\b(women|woman|ladies|girls?|female|bridal)\b|earring|\bstuds?\b|hoop|pearl|butterfly|flower|floral|\bbows?\b|heart|rhinestone|crystal|tassel|anklet|choker|charm|zircon|evil eye|boho|bohemian|enamel|abalone|leopard|ring set|stacking|open ring|hair|claw|headband|makeup|eyelash|nail/i;
  // Pieces that read as men's or unisex.
  var MASCULINE = /\b(unisex|men|mens|man|boys?|couples?)\b|curb|box chain|link chain|\bid\b|band ring|lava|pixiu|cuban|rope chain|kada/i;

  function kind(p) {
    var n = String(p.name || '').toLowerCase();
    if (/earring/.test(n)) return { g: 'ear', t: /hoop|huggie/.test(n) ? 'hoop' : /stud|zircon|needle/.test(n) ? 'stud' : /butterfly|tassel|drop|dangle|bell|pendant/.test(n) ? 'drop' : 'stud' };
    if (/necklace|choker|pendant/.test(n) && !/anklet|bracelet/.test(n)) return { g: 'neck', t: /choker/.test(n) ? 'choker' : /layer|double/.test(n) ? 'layered' : /pearl/.test(n) ? 'pearl' : 'pendant' };
    if (/claw|clip|headband|barrette|hair/.test(n) && p.room === 'Hair & accessories') return { g: 'hair', t: /claw/.test(n) ? 'claw' : /headband/.test(n) ? 'headband' : 'clip' };
    if (/roller|massage|lymph|cleansing|stick/.test(n)) return { g: 'beauty', t: 'tool' };
    return null;
  }
  // What a man might wear or use: chain, bracelet, ring or grooming tool, or null.
  function menKind(p) {
    var n = String(p.name || '');
    if (/razor|shaver|trimmer|beard|scalp massager|ice roller|cleansing brush/i.test(n) && !/makeup|eyelash|nail/i.test(n)) return 'groom';
    if (p.room && p.room !== 'Jewellery') return null;
    if (FEMININE.test(n) || !MASCULINE.test(n)) return null;
    if (/bracelet|bangle|kada/i.test(n)) return 'bracelet';
    if (/\brings?\b/i.test(n)) return 'ring';
    if (/necklace|chain|pendant/i.test(n)) return 'neck';
    return null;
  }

  function cheapestFirst(list, n) {
    var out = [], seen = {};
    list.forEach(function (p) { if (out.length < n && !seen[p.id]) { seen[p.id] = 1; out.push(p); } });
    return out;
  }
  function pick(products, g, order, n) {
    var list = products.map(function (p) { var k = kind(p); return k && k.g === g ? { p: p, r: order.indexOf(k.t) } : null; }).filter(function (x) { return x && x.r >= 0 && !x.p.soldOut; });
    list.sort(function (a, b) { return a.r - b.r || a.p.price - b.p.price; });
    return cheapestFirst(list.map(function (x) { return x.p; }), n);
  }
  function pickMen(products, k, n) {
    var list = products.filter(function (p) { return !p.soldOut && menKind(p) === k; });
    list.sort(function (a, b) { return a.price - b.price; });
    return cheapestFirst(list, n);
  }
  function pickBeauty(products) { return products.filter(function (p) { var k = kind(p); return k && k.g === 'beauty' && !p.soldOut; }).slice(0, 3); }

  function noteFor(who, shape) { return who === 'men' ? MEN_NOTES[shape] : SHAPES[shape].note; }
  function wearGroups(who) { return who === 'men' ? ['neck'] : ['ear', 'neck', 'hair']; }

  // The result sections for a shopper. who is 'women' or 'men'; anything else means they have not chosen yet.
  function groupsFor(who, shape, products) {
    var s = SHAPES[shape] || SHAPES.oval, out;
    products = products || [];
    if (who === 'men') {
      out = [
        { key: 'neck', title: 'Chains for you', why: 'Lengths that suit a ' + s.name.toLowerCase() + ' face.', items: pickMen(products, 'neck', 3), wear: 'neck' },
        { key: 'bracelet', title: 'Bracelets', why: 'Steel, curb and bead styles that go with a chain.', items: pickMen(products, 'bracelet', 3) },
        { key: 'ring', title: 'Rings', why: 'Plain and textured band rings.', items: pickMen(products, 'ring', 3) },
        { key: 'groom', title: 'Grooming', why: 'Everyday tools for skin and beard.', items: pickMen(products, 'groom', 3) }
      ];
    } else if (who === 'women') {
      out = [
        { key: 'ear', title: 'Earrings for you', why: 'Chosen for a ' + s.name.toLowerCase() + ' face.', items: pick(products, 'ear', s.ear, 3), wear: 'ear' },
        { key: 'neck', title: 'Necklaces for you', why: 'Lines that flatter your neckline.', items: pick(products, 'neck', s.neck, 3), wear: 'neck' },
        { key: 'hair', title: 'Hair accessories', why: 'Placed to frame your face.', items: pick(products, 'hair', s.hair, 3), wear: 'hair' },
        { key: 'beauty', title: 'Facial massage tools', why: 'Follow the arrows on the guide to roll upward and outward.', items: pickBeauty(products) }
      ];
    } else return [];
    return out.filter(function (g) { return g.items.length; });
  }

  // A few real pieces to show before any photo: one per kind, with photos, for women and for men.
  function showcase(products) {
    var withImg = (products || []).filter(function (p) { return p && p.image; });
    function firsts(who) {
      var seen = {}, out = [];
      groupsFor(who, 'oval', withImg).forEach(function (g) { var it = g.items.filter(function (p) { return !seen[p.id]; })[0]; if (it && out.length < 4) { seen[it.id] = 1; out.push(it); } });
      return out;
    }
    return { women: firsts('women'), men: firsts('men') };
  }


  /* ---------- free AI cut-out (U2-Net small, runs on the shopper's phone) ---------- */
  var MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
  // RGBA pixels of an n x n image -> model input, channels first, scaled by the brightest value.
  function u2Input(px, n) {
    var N = n * n, out = new Float32Array(3 * N), mx = 0, i, c;
    for (i = 0; i < N; i++) for (c = 0; c < 3; c++) if (px[i * 4 + c] > mx) mx = px[i * 4 + c];
    if (!mx) mx = 1;
    for (c = 0; c < 3; c++) for (i = 0; i < N; i++) out[c * N + i] = (px[i * 4 + c] / mx - MEAN[c]) / STD[c];
    return out;
  }
  function normMask(o) {
    var lo = Infinity, hi = -Infinity, i, m = new Float32Array(o.length);
    for (i = 0; i < o.length; i++) { if (o[i] < lo) lo = o[i]; if (o[i] > hi) hi = o[i]; }
    if (!(hi - lo > 1e-6)) return m;
    for (i = 0; i < o.length; i++) m[i] = (o[i] - lo) / (hi - lo);
    return m;
  }
  // Soft edge: fully clear below 0.3, fully solid above 0.7.
  function alphaOf(v) { var t = (v - 0.3) / 0.4; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.round(t * t * (3 - 2 * t) * 255); }
  function maskStats(m, w, h) {
    var n = w * h, fg = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, i, seen = new Uint8Array(n), qu = new Int32Array(n), sizes = [];
    for (i = 0; i < n; i++) if (m[i] >= 0.5) { fg++; var x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (i = 0; i < n; i++) if (m[i] >= 0.5 && !seen[i]) {
      var a = 0, b = 0, cnt = 0; qu[b++] = i; seen[i] = 1;
      while (a < b) { var q = qu[a++], qx = q % w; cnt++;
        [qx > 0 ? q - 1 : -1, qx < w - 1 ? q + 1 : -1, q - w, q + w].forEach(function (k) { if (k >= 0 && k < n && !seen[k] && m[k] >= 0.5) { seen[k] = 1; qu[b++] = k; } }); }
      sizes.push(cnt);
    }
    sizes.sort(function (p, q) { return q - p; });
    var edges = fg ? (x0 === 0) + (y0 === 0) + (x1 === w - 1) + (y1 === h - 1) : 0;
    return { frac: fg / n, box: { x0: x0, y0: y0, x1: x1, y1: y1 }, edges: edges, top2: fg ? ((sizes[0] || 0) + (sizes[1] || 0)) / fg : 0 };
  }
  // Keep the cut-out only when it looks like one product: not empty, not the whole photo, not scattered bits.
  function maskOk(s) { return s.frac >= 0.01 && s.frac <= 0.6 && s.edges < 3 && s.top2 >= 0.75; }
  // Hair pieces: a headband across the top; clips and claws on the side of the head, above the hairline.
  function hairSpot(G, t) {
    var c = Math.cos(G.roll), s = Math.sin(G.roll);
    if (t === 'headband') return { x: G.top.x + s * G.Lh * 0.03, y: G.top.y - c * G.Lh * 0.03, rot: G.roll };
    var side = G.W * 0.4, up = G.Lh * 0.05;
    return { x: G.top.x + c * side + s * up, y: G.top.y + s * side - c * up, rot: G.roll + 0.35 };
  }

  root.WCTryLogic = { showcase: showcase, SHAPES: SHAPES, MEN_NOTES: MEN_NOTES, kind: kind, menKind: menKind, pick: pick, groupsFor: groupsFor, noteFor: noteFor, wearGroups: wearGroups, u2Input: u2Input, normMask: normMask, alphaOf: alphaOf, maskStats: maskStats, maskOk: maskOk, hairSpot: hairSpot };
})(typeof window !== 'undefined' ? window : globalThis);
