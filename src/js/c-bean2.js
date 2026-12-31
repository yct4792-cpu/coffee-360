/* Bean to grounds, part 2: the four coffee species, five ways to process the cherry, brew water, freshness and decaf */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;

  /* ================= shared helpers for this file ================= */
  var dummy = new T.Object3D(), tmpC = new T.Color();
  /* many copies of one shape in one draw call. list rows: [x,y,z, rx,ry,rz, sx,sy,sz, colour] */
  function inst(K, geo, mat, list, p) {
    var m = new T.InstancedMesh(geo, mat, Math.max(1, list.length));
    list.forEach(function (a, i) {
      dummy.position.set(a[0], a[1], a[2]); dummy.rotation.set(a[3] || 0, a[4] || 0, a[5] || 0);
      var s = a[6] == null ? 1 : a[6]; dummy.scale.set(s, a[7] == null ? s : a[7], a[8] == null ? s : a[8]);
      dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      if (a[9]) m.setColorAt(i, tmpC.set(a[9]));
    });
    if (!list.length) m.count = 0;
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    (p || K.root).add(m);
    return m;
  }
  var GEO = {};
  function shared(k, f) { var g = GEO[k]; if (!g) { g = GEO[k] = f(); g.userData.shared = true; } return g; }
  function sphereGeo(n) { return shared('sph' + n, function () { return new T.SphereGeometry(1, n, Math.round(n * 0.7)); }); }

  /* a coffee leaf: pointed oval, folded a little along the midrib and drooping at the tip; wavy = rippled edge */
  function leafGeo(len, wid, wavy) {
    return shared('leaf' + [len, wid, wavy], function () {
      var g = new T.PlaneGeometry(1, 1, 14, 4), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i) + 0.5, v = p.getY(i) * 2;
        var w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + x * 0.94)), 0.8);
        p.setXYZ(i, x * len, Math.abs(v) * w * 0.35 - x * x * len * 0.2 + wavy * 0.014 * Math.sin(x * 24) * Math.abs(v), v * w);
      }
      g.computeVertexNormals();
      return g;
    });
  }

  /* bean shapes by species: w width, l half-length, h height, crease curve, asym (lopsided), tear (one end wider), tip (pointed end) */
  var BEAN = {
    arabica: { w: 0.62, l: 1.0, h: 0.52, curve: 0.13, fq: 3.0, asym: 0, tear: 0, tip: 0 },
    robusta: { w: 0.76, l: 0.86, h: 0.6, curve: 0, fq: 0, asym: 0, tear: 0, tip: 0 },
    liberica: { w: 0.6, l: 1.16, h: 0.5, curve: 0.07, fq: 2.2, asym: 0.24, tear: 0, tip: 0.32 },
    excelsa: { w: 0.66, l: 0.98, h: 0.56, curve: 0.06, fq: 2.4, asym: 0.12, tear: 0.34, tip: 0 }
  };
  /* the flat face (with the crease) is +y, the long axis is z, total length 2*l */
  function beanGeo(kind) {
    return shared('bean' + kind, function () {
      var P = BEAN[kind], g = new T.SphereGeometry(1, 48, 36), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        var xs = P.w * (1 + P.tear * z) * (1 - P.tip * Math.pow(Math.max(0, z), 2));
        var X = x * xs; X *= X > 0 ? 1 + P.asym : 1 - P.asym * 0.6;
        var Y = y < 0 ? y * P.h : y * P.h * 0.36;
        var xc = P.curve * Math.sin(z * P.fq);
        var gr = Math.exp(-Math.pow((X - xc) / 0.075, 2)) * (1 - z * z * 0.7);
        if (y > 0.2) Y -= gr * 0.17 * Math.min(1, (y - 0.2) / 0.35);
        p.setXYZ(i, X, Y, z * P.l);
      }
      g.computeVertexNormals();
      return g;
    });
  }
  /* one bean of a species, total length `len` units. flatUp: crease up; long axis along x */
  function bean(K, kind, mat, pos, len, o) {
    o = o || {};
    var P = BEAN[kind], s = len / (2 * P.l);
    var m = K.mesh(beanGeo(kind), mat, null, { p: o.p });
    m.scale.setScalar(s);
    m.rotation.set(o.down ? Math.PI : 0, o.ry == null ? Math.PI / 2 : o.ry, 0);
    m.position.set(pos[0], pos[1] + (o.down ? P.h * 0.36 : P.h) * s, pos[2]);
    return m;
  }

  /* a coffee plant: stem(s), pairs of side branches, pairs of leaves and clusters of cherries at the nodes */
  function plant(K, pos, o) {
    var M = K.m, g = K.group(pos), bark = M.wood(o.bark || '#7b5b3d');
    var leafM = M.gloss(o.leafCol || '#24552b', { own: true, side: T.DoubleSide, clearcoat: o.dull ? 0.2 : 0.9, roughness: o.dull ? 0.55 : 0.2 });
    var chM = M.gloss('#ffffff', { own: true });
    var L = [], CH = [], stems = o.stems || 1, cols = o.cols || ['#c0262b'];
    for (var s = 0; s < stems; s++) {
      var sa = s * 2.3 + 0.4, lean = stems > 1 ? 0.22 : 0.03, ox = stems > 1 ? Math.cos(sa) * 0.1 : 0, oz = stems > 1 ? Math.sin(sa) * 0.1 : 0;
      var hh = o.h * (stems > 1 ? 1 - s * 0.08 : 1);
      var tx = ox + Math.cos(sa) * lean * hh, tz = oz + Math.sin(sa) * lean * hh;
      var stem = K.tube([[ox, 0, oz], [ox + (tx - ox) * 0.35 + (o.bend || 0), hh * 0.45, oz + (tz - oz) * 0.35], [tx, hh, tz]], o.tr || 0.05, bark, { p: g, seg: 24, sides: 10 });
      if (o.trunkTop) K.tube([[tx, hh, tz], [tx, hh + 0.08, tz]], (o.tr || 0.05) * 0.5, bark, { p: g });
      for (var i = 0; i < o.tiers; i++) {
        var u = o.tiers > 1 ? i / (o.tiers - 1) : 0, yy = o.c0 + (hh * 0.95 - o.c0) * u;
        var sp = stem.curve.getPoint(clamp(yy / hh));
        var len = o.l0 + (o.l1 - o.l0) * u;
        for (var side = 0; side < 2; side++) {
          var a = i * 1.5708 + side * Math.PI + s * 0.9 + (o.ph || 0) + (rnd(i * 7 + s) - 0.5) * 0.4;
          var dx = Math.cos(a), dz = Math.sin(a), up = o.up == null ? 0.12 : o.up, dr = o.droop == null ? 0.22 : o.droop;
          var br = K.tube([[sp.x, sp.y, sp.z], [sp.x + dx * len * 0.5, sp.y + len * up, sp.z + dz * len * 0.5], [sp.x + dx * len, sp.y + len * (up - dr), sp.z + dz * len]], o.br || 0.016, bark, { p: g, seg: 12, sides: 6 });
          var nodes = Math.max(2, Math.round((o.nodes || 4) * (0.6 + 0.4 * len / o.l0)));
          for (var n = 1; n <= nodes; n++) {
            var t = Math.min(0.97, n / nodes), P = br.curve.getPoint(t), sc = 0.75 + 0.25 * (1 - t) + rnd(n + i * 5) * 0.15;
            for (var k = -1; k <= 1; k += 2) {
              var ph = a + k * (1.25 + rnd(n * 3 + i + k) * 0.3);
              L.push([P.x, P.y, P.z, 0, -ph, -0.15 + rnd(n + k * 9 + i) * 0.35, sc]);
            }
            if (t > 0.12 && t < 0.92 && rnd(n * 11 + i * 3 + side) > (o.skip || 0)) {
              var per = o.per || 4, qx = -dz, qz = dx;
              for (var c = 0; c < per; c++) {
                var b = c * 2.4 + n, ring = Math.floor(c / 6), R = o.cr * (1.15 + 0.2 * ring);
                var ax = (ring - (per > 6 ? 0.5 : 0)) * o.cr * 1.6 + (c % 2 ? 0.3 : -0.3) * o.cr;
                var cx = P.x + qx * Math.cos(b) * R + dx * ax, cy = P.y + Math.sin(b) * R * 0.8 - o.cr * 0.55, cz = P.z + qz * Math.cos(b) * R + dz * ax;
                var col = cols[Math.floor(rnd(c * 13 + n * 7 + i * 3 + s) * cols.length)];
                CH.push([cx, cy, cz, (rnd(c + n) - 0.5) * 0.6, 0, (rnd(c + i) - 0.5) * 0.6, o.cr, o.cr * (o.el || 1.12), o.cr, col]);
              }
            }
          }
        }
      }
      /* a few young leaves at the top */
      for (var tl = 0; tl < 4; tl++) L.push([tx, hh, tz, 0, -tl * 1.57, 0.55, 0.6]);
    }
    var lv = inst(K, leafGeo(o.leaf[0], o.leaf[1], o.leaf[2] || 0), leafM, L, g);
    var ch = inst(K, sphereGeo(14), chM, CH, g);
    return { g: g, leaves: lv, cher: ch, n: CH.length, list: CH, leafM: leafM };
  }

  /* a big cut-away cherry: skin (shell), pulp, mucilage, parchment and two seeds of the species */
  function cherry(K, pos, r, kind, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), el = o.el || 1.12;
    K.ball(r, M.gloss(o.skin || '#b81f2a'), [0, 0, 0], { p: g, s: [1, el, 0.95], shell: true });
    K.cyl(r * 0.16, r * 0.1, r * 0.06, M.matte('#3b2a1a'), [0, -r * el, 0], { p: g });
    K.cyl(r * 0.03, r * 0.03, r * 0.3, M.wood('#6e4b2a'), [0, r * el + r * 0.12, 0], { p: g });
    var inner = K.group(null, { p: g });
    var thick = o.pulp || 0.86;
    /* cut-away: only the back half of each layer, so the seeds show in front */
    var half = shared('halfSph', function () { return new T.SphereGeometry(1, 32, 22, Math.PI, Math.PI); });
    function layer(rad, mat) { var m = K.mesh(half, mat, [0, 0, 0], { p: inner, cast: false }); m.scale.set(rad, rad * el, rad * 0.95); return m; }
    layer(r * 0.95, M.matte(o.pulpCol || '#f2a650', { own: true, side: T.DoubleSide }));
    layer(r * thick * 0.8, M.gloss('#fff3c8', { own: true, side: T.DoubleSide, transparent: true, opacity: 0.85 }));
    K.mesh(new T.RingGeometry(r * thick * 0.8, r * 0.95, 40), M.matte(o.cutCol || '#f6c77f', { own: true, side: T.DoubleSide }), [0, 0, 0], { p: inner, cast: false }).scale.y = el;
    var seeds = K.group(null, { p: inner }), sl = o.seedLen || r * el * thick * 1.45;
    var gm = M.matte(o.seedCol || '#97b064'), pm = M.matte('#efe3c5', { own: true, side: T.DoubleSide });
    [-1, 1].forEach(function (sd) {
      var sg = K.group([sd * r * 0.02, 0, 0], { p: seeds }); sg.rotation.y = sd < 0 ? -Math.PI / 2 : Math.PI / 2;
      var P = BEAN[kind], s = sl / (2 * P.l);
      var m = K.mesh(beanGeo(kind), gm, [0, 0, P.h * 0.36 * s + r * 0.01], { p: sg, rx: -Math.PI / 2 }); m.scale.setScalar(s);
      var pc = K.mesh(half, pm, [sd * (0.68 * P.h * s + r * 0.04), 0, 0], { p: seeds, cast: false });
      pc.scale.set(0.68 * P.h * s * 1.35, P.l * s * 1.1, P.w * s * 1.2);
    });
    K.onlyXray(inner);
    return { g: g, inner: inner, seeds: seeds };
  }

  /* a wooden board with a millimetre ruler, the species' beans and a see-through comparison bean */
  var MM = 0.05;
  function beanBoard(K, pos, kind, mm, cmp, cmpMm, roastCol) {
    var M = K.m, g = K.group(pos);
    K.box(1.4, 0.06, 1.0, M.wood('#d2ab7e'), [0, 0.03, 0], { p: g, r: 0.02 });
    K.screen(1.3, 0.13, function (x, W, Hh) {
      x.fillStyle = '#f6efd8'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#333'; x.strokeStyle = '#333'; x.lineWidth = 2;
      var u = W / 1.3 * MM; x.font = '700 ' + Hh * 0.34 + 'px system-ui'; x.textAlign = 'center';
      for (var i = 0; i <= 25; i++) { var X = W * 0.04 + i * u, L = i % 10 === 0 ? 0.55 : i % 5 === 0 ? 0.4 : 0.25; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, Hh * L); x.stroke(); if (i % 5 === 0) x.fillText(i + (i === 25 ? ' mm' : ''), X, Hh * 0.9); }
    }, [0, 0.062, 0.42], { p: g, rx: -Math.PI / 2 });
    var x0 = -0.65 + 1.3 * 0.04;
    var gm = M.matte('#a6b37f'), rm = M.plastic(roastCol || '#6b3f22', { own: true, roughness: 0.4 });
    /* back row, long axis front-to-back: green bean (crease up), roasted (crease up), roasted (round side up) */
    var bl = mm * MM;
    var b1 = bean(K, kind, gm, [-0.45, 0.06, -0.16], bl, { p: g, ry: 0 });
    var b2 = bean(K, kind, rm, [0, 0.06, -0.16], bl, { p: g, ry: 0 });
    var b3 = bean(K, kind, rm, [0.45, 0.06, -0.16], bl, { p: g, ry: 0, down: true });
    /* front row on the ruler: this bean from the zero mark, and the comparison as a see-through ghost */
    var len = mm * MM, b4 = bean(K, kind, rm, [x0 + len / 2, 0.06, 0.25], len, { p: g });
    var ghost = null;
    if (cmp) ghost = bean(K, cmp, M.glass('#5aa0ff', 0.35), [x0 + cmpMm * MM / 2, 0.075, 0.25], cmpMm * MM, { p: g });
    return { g: g, roastMat: rm, beans: [b1, b2, b3, b4], ghost: ghost };
  }

  /* a round "lens" showing caffeine molecules (purple dots, an illustration) */
  function caffLens(K, pos, size, count, when, o) {
    o = o || {};
    var M = K.m, g = K.group(pos);
    if (o.ry) g.rotation.y = o.ry;
    K.torus(size * 1.02, size * 0.06, M.brass(), [0, 0, 0], { p: g, cast: false });
    K.mesh(new T.CircleGeometry(size, 40), new T.MeshBasicMaterial({ color: o.bg || '#f4eedf', transparent: true, opacity: 0.94, toneMapped: false }), [0, 0, -0.01], { p: g, cast: false });
    var pts = K.particles(40, o.color || '#7b3fa6', size * 0.2, function (i, v, S2) {
      if (!when(S2) || i >= count(S2)) return false;
      var a = rnd(i) * 6.28 + S2.t * (0.15 + rnd(i + 3) * 0.25) * (i % 2 ? 1 : -1), r = Math.sqrt(rnd(i + 7)) * size * 0.82;
      v.set(Math.cos(a) * r, Math.sin(a) * r, 0.02);
    }, { p: g, tex: 'spark', o: 1 });
    pts.material.depthTest = false; pts.renderOrder = 9;
    K.on(function (S2) { g.visible = !!when(S2); });
    return g;
  }

  /* little flavour objects (an illustration of tasting notes). show(['nut','choc']) arranges the chosen ones in an arc */
  function flavours(K, pos, kinds, R) {
    var M = K.m, g = K.group(pos), it = {};
    R = R || 0.42;
    function add(k, f) { if (kinds.indexOf(k) < 0) return; var q = K.group(null, { p: g }); f(q); it[k] = q; }
    add('nut', function (q) { K.ball(0.07, M.plastic('#b77b45'), [0, 0.07, 0], { p: q, s: [1, 0.9, 1.2] }); K.ball(0.06, M.plastic('#c98d55'), [0.1, 0.06, 0.04], { p: q, s: [1, 0.9, 1.2] }); K.dome(0.05, M.matte('#7c4f2b'), [0.1, 0.1, 0.04], { p: q }); });
    add('choc', function (q) { K.box(0.2, 0.05, 0.14, M.plastic('#4a2516'), [0, 0.025, 0], { p: q, r: 0.01 }); for (var i = 0; i < 2; i++) K.box(0.08, 0.025, 0.06, M.plastic('#5a2e1b'), [-0.045 + i * 0.09, 0.06, 0], { p: q, r: 0.008 }); });
    add('caramel', function (q) { K.box(0.11, 0.08, 0.11, M.gloss('#c77d22'), [0, 0.04, 0], { p: q, r: 0.025 }); K.box(0.09, 0.07, 0.09, M.gloss('#d99a3d'), [0.08, 0.035, 0.07], { p: q, r: 0.025 }); });
    add('berry', function (q) { [['#4c1a57', 0, 0], ['#5b2266', 0.08, 0.03], ['#b3263a', 0.03, 0.08], ['#3f1748', -0.06, 0.06]].forEach(function (b) { K.ball(0.045, M.gloss(b[0]), [b[1], 0.045, b[2]], { p: q }); }); });
    add('citrus', function (q) { K.cyl(0.09, 0.09, 0.035, M.gloss('#f2c230'), [0, 0.05, 0], { p: q, rx: 1.1 }); K.cyl(0.075, 0.075, 0.037, M.matte('#fbe7a0'), [0, 0.05, 0.002], { p: q, rx: 1.1 }); });
    add('flower', function (q) { for (var i = 0; i < 5; i++) K.ball(0.05, M.matte('#fdfbf4'), [Math.cos(i * 1.257) * 0.055, 0.04, Math.sin(i * 1.257) * 0.055], { p: q, s: [1.3, 0.3, 0.8], ry: -i * 1.257 }); K.ball(0.025, M.matte('#f2c230'), [0, 0.05, 0], { p: q }); });
    add('wood', function (q) { K.cyl(0.05, 0.05, 0.22, M.wood('#8a5a32'), [0, 0.05, 0], { p: q, rz: Math.PI / 2 }); K.cyl(0.04, 0.04, 0.2, M.wood('#a47447'), [0.02, 0.12, 0.03], { p: q, rz: Math.PI / 2 }); });
    add('smoke', function (q) { for (var i = 0; i < 3; i++) K.ball(0.05 + i * 0.012, M.matte('#8d8d8d', { own: true, transparent: true, opacity: 0.55 }), [i * 0.03, 0.06 + i * 0.07, 0], { p: q }); });
    add('jack', function (q) { K.ball(0.09, M.matte('#b5ad43'), [0, 0.1, 0], { p: q, s: [1, 1.35, 1] }); var bumps = []; for (var i = 0; i < 46; i++) { var a = i * 2.4, yv = 1 - 2 * (i + 0.5) / 46, rr = Math.sqrt(1 - yv * yv); bumps.push([Math.cos(a) * rr * 0.09, 0.1 + yv * 0.12, Math.sin(a) * rr * 0.09, 0, 0, 0, 0.014, 0.014, 0.014, '#8e8a2e']); } inst(K, sphereGeo(6), M.matte('#ffffff', { own: true }), bumps, q); });
    add('plum', function (q) { K.ball(0.075, M.gloss('#5b1430'), [0, 0.075, 0], { p: q }); K.ball(0.06, M.gloss('#7a1d3c'), [0.1, 0.06, 0.04], { p: q }); });
    add('grape', function (q) { for (var i = 0; i < 6; i++) K.ball(0.04, M.gloss('#6b2a5a'), [(i % 3 - 1) * 0.05, 0.04 + Math.floor(i / 3) * 0.05, (i % 2) * 0.03], { p: q }); });
    add('grain', function (q) { for (var i = 0; i < 4; i++) K.ball(0.04, M.matte('#e3c98f'), [(i % 2) * 0.07 - 0.03, 0.035, Math.floor(i / 2) * 0.06 - 0.03], { p: q, s: [1.3, 0.8, 1] }); });
    add('earth', function (q) { K.dome(0.1, M.matte('#5a4330'), [0, 0, 0], { p: q }); K.mesh(leafGeo(0.12, 0.05, 0), M.gloss('#3d7a34'), [0, 0.09, 0], { p: q, rz: 0.6 }); });
    add('spice', function (q) { K.cyl(0.025, 0.025, 0.24, M.matte('#8a4b25'), [0, 0.03, 0], { p: q, rz: Math.PI / 2 }); K.cyl(0.025, 0.025, 0.22, M.matte('#7a3f1f'), [0, 0.03, 0.06], { p: q, rz: Math.PI / 2 }); });
    add('herb', function (q) { for (var i = 0; i < 3; i++) K.mesh(leafGeo(0.16, 0.06, 0), M.gloss('#4f8a3a'), [0, 0.03, 0], { p: q, ry: i * 2.1, rz: 0.3 }); });
    add('tropical', function (q) { K.box(0.1, 0.08, 0.1, M.gloss('#f3b62a'), [0, 0.04, 0], { p: q, r: 0.02 }); K.box(0.09, 0.07, 0.09, M.gloss('#f8cf4a'), [0.08, 0.035, 0.07], { p: q, r: 0.02 }); });
    var cur = '';
    return { g: g, it: it, show: function (list) {
      var key = list.join(); if (key === cur) return; cur = key;
      Object.keys(it).forEach(function (k) { it[k].visible = false; });
      list.forEach(function (k, i) { var q = it[k]; if (!q) return; q.visible = true; var a = list.length > 1 ? -1.35 + 2.7 * i / (list.length - 1) : 0; q.position.set(Math.sin(a) * R, 0, Math.cos(a) * R * 0.85); });
    } };
  }

  /* a signpost with a live board: draw(ctx, W, H, S) */
  function sign(K, pos, w, h, draw, o) {
    o = o || {};
    var M = K.m, g = K.group(pos);
    if (o.ry) g.rotation.y = o.ry;
    var top = o.top || 1.3;
    K.cyl(0.04, 0.05, top, M.wood('#7a5532'), [0, top / 2, -0.04], { p: g });
    K.box(w + 0.08, h + 0.08, 0.05, M.wood('#9a6b40'), [0, top - h / 2 + 0.05, 0], { p: g, r: 0.02 });
    K.screen(w, h, draw, [0, top - h / 2 + 0.05, 0.03], { p: g });
    return g;
  }
  function board(x, W, Hh, bg, lines) {
    x.fillStyle = bg || '#f7f0df'; x.fillRect(0, 0, W, Hh);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(function (l) { x.fillStyle = l[3] || '#3b2a1c'; x.font = '700 ' + Hh * l[2] + 'px system-ui, sans-serif'; x.fillText(l[0], W / 2, Hh * l[1]); });
  }
  /* rows of simple bushes far away, made of a few balls each (one draw call) */
  function bushes(K, spots, col, size, p) {
    var L = [];
    spots.forEach(function (s, i) {
      for (var k = 0; k < 3; k++) L.push([s[0] + (k - 1) * size * 0.5, s[1] + size * (0.75 + (k === 1 ? 0.35 : 0)), s[2] + (rnd(i + k) - 0.5) * size * 0.3, 0, 0, 0, size * 0.6, size * 0.75, size * 0.6, col]);
    });
    return inst(K, sphereGeo(12), K.m.matte('#ffffff', { own: true }), L, p);
  }
  /* a simple shade / background tree: trunk + flattened crown */
  function shadeTree(K, pos, h, crown, col) {
    var M = K.m, g = K.group(pos);
    K.tube([[0, 0, 0], [0.08, h * 0.5, 0], [-0.04, h, 0]], 0.07, M.wood('#6a4b34'), { p: g });
    for (var i = 0; i < 6; i++) K.ball(crown * (0.45 + rnd(i) * 0.2), M.matte(col || '#4f7d3c'), [Math.cos(i * 1.05) * crown * 0.55, h + (rnd(i + 3) - 0.3) * crown * 0.3, Math.sin(i * 1.05) * crown * 0.4], { p: g, s: [1.3, 0.55, 1.1] });
    return g;
  }
  /* raised drying bed (African bed): legs, mesh top */
  function raisedBed(K, pos, w, d, p) {
    var M = K.m, g = K.group(pos, p ? { p: p } : {});
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.cyl(0.03, 0.03, 0.62, M.wood('#7a5532'), [sx * (w / 2 - 0.05), 0.31, sz * (d / 2 - 0.05)], { p: g }); }); });
    K.box(w, 0.04, d, M.fabric('#3f4a36'), [0, 0.62, 0], { p: g, r: 0.01 });
    K.box(w + 0.04, 0.06, 0.04, M.wood('#8a6238'), [0, 0.64, d / 2], { p: g, r: 0.01 });
    K.box(w + 0.04, 0.06, 0.04, M.wood('#8a6238'), [0, 0.64, -d / 2], { p: g, r: 0.01 });
    return g;
  }
  /* a heap of many small items on a surface (cherries / beans): returns the instanced mesh */
  function heap(K, cx, cz, w, d, y, n, r, cols, p, el) {
    var L = [];
    for (var i = 0; i < n; i++) L.push([cx + (rnd(i * 3) - 0.5) * w, y + r * 0.8 + (rnd(i * 5) > 0.7 ? r * 0.9 : 0), cz + (rnd(i * 7) - 0.5) * d, rnd(i) * 3, rnd(i + 1) * 3, 0, r, r * (el || 1), r, cols[i % cols.length]]);
    return inst(K, sphereGeo(10), K.m.gloss('#ffffff', { own: true }), L, p);
  }
  function setCols(m, list, f) { for (var i = 0; i < list.length; i++) m.setColorAt(i, f(i, tmpC)); if (m.instanceColor) m.instanceColor.needsUpdate = true; }

  var ROAST = [
    ['浅烘|Light', '#b7834e'], ['中浅烘|Medium-light', '#9a6337'], ['中烘|Medium', '#7a4a28'], ['中深烘|Medium-dark', '#56321b'], ['深烘|Dark', '#2e1a0e']
  ];

  /* one green seed taken out of the X-ray cherry, true relative size (SEEDK units per mm), on a card with a mm ruler:
     top = flat side with its crease, bottom = round back, so each species' outline and size can be compared */
  var SEEDK = 0.062;
  function seedCard(K, pos, kind, mm) {
    var M = K.m, g = K.group(pos), P = BEAN[kind], len = mm * SEEDK, s = len / (2 * P.l), W = 1.2, Hc = 1.04;
    g.rotation.x = -0.32;
    K.box(W, Hc, 0.04, M.matte('#f7f2e6'), [0, Hc / 2, 0], { p: g, r: 0.02 });
    K.box(W + 0.06, 0.05, 0.08, M.wood('#9a6b40'), [0, 0.02, 0.01], { p: g, r: 0.015 });
    var x0 = -W / 2 + 0.06;
    K.screen(W - 0.04, 0.14, function (x, Wc, Hh) {
      x.fillStyle = '#f6efd8'; x.fillRect(0, 0, Wc, Hh); x.fillStyle = '#333'; x.strokeStyle = '#333'; x.lineWidth = 2;
      var u = Wc / (W - 0.04) * SEEDK, z0 = Wc / (W - 0.04) * 0.04; x.font = '700 ' + Hh * 0.34 + 'px system-ui'; x.textAlign = 'center';
      for (var i = 0; i <= 17; i++) { var X = z0 + i * u, L = i % 10 === 0 ? 0.6 : i % 5 === 0 ? 0.45 : 0.28; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, Hh * L); x.stroke(); if (i % 5 === 0) x.fillText(i + (i === 15 ? ' mm' : ''), X + (i === 15 ? 10 : 0), Hh * 0.88); }
    }, [0, 0.13, 0.025], { p: g });
    var gm = M.matte('#97b064');
    /* rows: flat side (crease) towards the viewer, then the round back */
    var rows = [], spinners = [];
    [[0.82, 1], [0.4, -1]].forEach(function (r) {
      var row = K.group([x0 + len / 2, r[0], 0.02], { p: g, rz: Math.PI / 2 });
      var m = K.mesh(beanGeo(kind), gm, [0, 0, (r[1] > 0 ? P.h : P.h * 0.36) * s], { p: row, rx: r[1] * Math.PI / 2 });
      m.scale.setScalar(s); rows.push(row); spinners.push(m);
    });
    /* a dashed line from the zero mark to the seed's tip */
    K.box(0.006, Hc * 0.86, 0.005, M.matte('#c0392b'), [x0, 0.6, 0.03], { p: g, r: 0 });
    K.box(0.006, Hc * 0.86, 0.005, M.matte('#c0392b'), [x0 + len, 0.6, 0.03], { p: g, r: 0 });
    var wob = 0;
    return { g: g, turn: function (S) { wob += S.dt * (S.step === 2 ? 1.2 : 0); rows[1].rotation.x = Math.sin(wob) * 0.25; rows[0].rotation.x = Math.sin(wob + 1.5) * 0.12; } };
  }

  /* ---------- parts shared by the four species scenes ---------- */
  /* crate with the bean board (step 3), the big X-ray cherry (step 2), the caffeine lens (step 3),
     and cherries that ripen from green on the plant during step 1 */
  function speciesParts(K, S, o) {
    var M = K.m, cx = o.crate[0], cz = o.crate[1];
    var crate = K.group([cx, 0, cz]);
    K.box(1.5, 0.55, 0.9, M.wood('#a7794a'), [0, 0.275, 0], { p: crate, r: 0.03 });
    for (var i = 0; i < 3; i++) K.box(1.52, 0.03, 0.02, M.wood('#7d5530'), [0, 0.1 + i * 0.17, 0.455], { p: crate, r: 0 });
    var bd = beanBoard(K, [0, 0.55, 0], o.kind, o.mm, o.cmp, o.cmpMm, o.roast);
    crate.add(bd.g);
    var cho = o.cherry || {}; cho.seedLen = o.mm * SEEDK;
    var ch = cherry(K, o.cherryAt, o.cr, o.kind, cho);
    var card = seedCard(K, [o.cherryAt[0], 0.12, o.cherryAt[2] + 0.3], o.kind, o.mm);
    var lens = caffLens(K, [cx, 1.5, cz - 0.55], 0.36, function () { return o.caff; }, function (S2) { return S2.step === 3; });
    lens.rotation.x = -0.3;
    var tree = o.tree, fin = tree.list.map(function (r) { return new T.Color(r[9]); }), green = new T.Color('#7fa64a'), lastStep = -1, cAng = 0, spin = 0;
    K.on(function () {
      ch.g.visible = card.g.visible = S.step === 2; crate.visible = S.step >= 3;
      card.turn(S);
      cAng += S.dt * (S.step === 2 ? 0.8 : 0); ch.g.rotation.y = (o.face || 0.35) + Math.sin(cAng) * 0.35;
      spin += S.dt * (S.step === 3 ? 0.6 : 0); bd.beans[1].rotation.y = spin; bd.beans[2].rotation.y = -spin * 0.8;
      bd.g.visible = S.step === 3;
      if (bd.ghost) bd.ghost.material.opacity = 0.28 + 0.12 * Math.sin(S.t * 3);
      if (S.step === 1 || lastStep !== S.step) {
        var u = S.step === 1 ? S.f : 1;
        setCols(tree.cher, fin, function (j, c) { return c.copy(green).lerp(fin[j], clamp(u * 1.8 - rnd(j * 3) * 0.8)); });
        lastStep = S.step;
      }
    });
    return { crate: crate, board: bd, cherry: ch, lens: lens };
  }
  /* the cherry front-most and at a good height: label anchor for step 1 */
  function frontCherry(tree, pos, y0, y1) {
    var best = null;
    tree.list.forEach(function (r) { if (r[1] > y0 && r[1] < y1 && (!best || r[2] > best[2])) best = r; });
    best = best || tree.list[0];
    return [pos[0] + best[0], pos[1] + best[1], pos[2] + best[2]];
  }
  function cherryLabels(K, at, r) {
    K.label('果皮|Skin', [at[0] + r * 0.9, at[1] + r * 1.0, at[2]], { xray: true, from: 2, to: 2 });
    K.label('果肉|Pulp', [at[0] - r * 0.9, at[1] - r * 0.6, at[2] + 0.2], { xray: true, from: 2, to: 2 });
    K.label('羊皮纸层里的种子|Seeds in parchment', [at[0], at[1] + 0.05, at[2] + r + 0.1], { xray: true, from: 2, to: 2 });
  }
  function fmtAlt(v) { return v >= 1000 ? Math.floor(v / 1000) + ',' + ('00' + (v % 1000)).slice(-3) : String(v); }
  function mist(K, S, amount, o) {
    o = o || {};
    return K.particles(o.n || 50, o.color || '#ffffff', o.size || 1.5, function (i, v, S2) {
      if (i >= (o.n || 50) * amount(S2)) return false;
      v.set(-7 + H.frac(S2.t * 0.02 + rnd(i)) * 14, (o.y0 || 1.0) + rnd(i + 2) * (o.dy || 2.4), (o.z0 || -2.5) - rnd(i + 4) * (o.dz || 7));
    }, { o: o.o || 0.32 });
  }

  /* ================= ARABICA ================= */
  function arabicaOut(v) {
    var temp = Math.round(24 - (v - 600) / 1600 * 10), mon = Math.round(6.5 + (v - 600) / 1600 * 3.5);
    var fl = v < 1000 ? '柔和、坚果、巧克力，酸很低|Soft, nutty, chocolate, low acidity' : v < 1500 ? '焦糖、坚果，带一点水果酸|Caramel, nuts, a little fruity acidity' : v < 1900 ? '明亮、多汁、甜，像莓果和柑橘|Bright, juicy and sweet: berries and citrus' : '很明亮、花香、柑橘，层次复杂|Very bright: floral, citrus, complex';
    var ok = v < 900 ? '偏热：叶锈病和虫害更多|Too warm: more leaf rust and pests' : v <= 2000 ? '适合 ✓|Good ✓' : '偏冷：怕霜，产量低|Cold: frost risk, low yield';
    var dense = v < 1000 ? '较软|Softer' : v < 1500 ? '中等|Medium' : '密、硬|Dense, hard';
    return [['平均气温|Average temperature', '约 ' + temp + ' °C|about ' + temp + ' °C'], ['果实成熟|Cherries ripen in', '约 ' + mon + ' 个月|about ' + mon + ' months'], ['豆子|Bean', dense], ['味道|Flavour', fl], ['种植|Growing', ok]];
  }
  H.item({
    id: 'arabica', room: 'bean', e: '🌿', n: '阿拉比卡咖啡|Arabica coffee',
    what: '阿拉比卡（小粒咖啡）是世界上种得最多的咖啡，大约占六成。它是长在凉爽高地上的灌木，豆子椭圆形，中间的裂纹弯成 S 形。味道香、甜、带果酸，层次多，咖啡因大约只有罗布斯塔的一半。|Arabica (Coffea arabica) is the most widely grown coffee, about 60 % of the world\'s crop. It is a shrub of cool highlands with oval beans whose centre crease curves like an S. It tastes aromatic, sweet and bright, with many layers, and has only about half the caffeine of Robusta.',
    how: '阿拉比卡喜欢约 15–24 °C、有雨季和旱季的地方，通常种在海拔约 1,000–2,000 米的山坡上，常和遮阴树一起种。越高越冷，果实成熟得越慢，豆子长得更密、更硬，积累更多糖和酸，所以喝起来更明亮、更复杂；低处的豆子更柔和，像坚果和巧克力。它能自己给自己授粉，基因比较单一，容易得叶锈病，既怕热也怕霜。|Arabica likes about 15–24 °C with wet and dry seasons, and is usually grown on slopes at about 1,000–2,000 m, often under shade trees. Higher up it is cooler, so cherries ripen more slowly and the beans grow denser and harder, storing more sugars and acids: the cup is brighter and more complex. Lower down the beans taste softer, of nuts and chocolate. It pollinates itself, has little genetic variety, catches leaf rust easily, and dislikes both heat and frost.',
    nums: [['全球产量|Share of world coffee', '约 60 %|about 60 %'], ['海拔|Altitude', '约 1,000–2,000 m|about 1,000–2,000 m'], ['气温|Temperature', '约 15–24 °C|about 15–24 °C'], ['咖啡因|Caffeine', '约占豆重 1.2–1.5 %|about 1.2–1.5 % of the bean'], ['豆子|Bean', '长约 10 mm，椭圆，S 形中线|about 10 mm, oval, S-shaped crease']],
    gear: '高地山坡、遮阴树、排水好的土壤；冲煮：手冲壶、滤杯、磨豆机、秤|A highland slope, shade trees, well-drained soil; to brew: kettle, dripper, grinder, scale',
    method: [
      '看包装：品种、产地、海拔、处理法和烘焙日期。|Read the bag: species, origin, altitude, process and roast date.',
      '想喝出果香，选浅烘到中烘、烘焙后约 1–4 周的豆子。|For fruity notes, choose a light to medium roast, about 1–4 weeks after roasting.',
      '用手冲：15 g 粉配 240 g 约 92–94 °C 的水（约 1:16），中细研磨。|Brew pour-over: 15 g coffee to 240 g water at about 92–94 °C (about 1:16), medium-fine grind.',
      '稍微放凉再喝，酸甜和香味会更明显。|Let it cool a little: sweetness, acidity and aroma show more.',
      '比较不同海拔的豆子，记下你喜欢的味道。|Compare beans from different altitudes and note what you like.'
    ],
    fixes: [['太酸、太淡|Too sour, thin', '磨细一点或水温高一点。|Grind a little finer or use slightly hotter water.'], ['平淡、没有果香|Flat, no fruitiness', '豆子可能太旧或烘太深；试试高海拔、浅中烘、新鲜的豆。|The beans may be stale or too dark; try fresh, light-medium, high-grown beans.'], ['苦、涩|Bitter, harsh', '磨粗一点或缩短时间。|Grind coarser or shorten the brew.']],
    year: 1450, place: ['也门摩卡|Mocha, Yemen', 13.32, 43.25],
    hist: '阿拉比卡原本野生在埃塞俄比亚西南部的高地森林里。大约 15 世纪，也门已经在梯田上种植并煮咖啡，红海边的摩卡港把它运往世界各地，所以很多早期的咖啡都叫“摩卡”。后来荷兰人、法国人把树苗带到亚洲和美洲。|Arabica grows wild in the highland forests of south-western Ethiopia. By about the 1400s, Yemen was growing it on terraces and brewing it, and the Red Sea port of Mocha shipped it around the world, which is why so much early coffee was called "Mocha". Later, Dutch and French traders carried seedlings to Asia and the Americas.',
    facts: ['阿拉比卡有四套染色体，所以能自花授粉；其他大部分咖啡种需要别的树的花粉。|Arabica has four sets of chromosomes, so it can pollinate itself; most other coffee species need pollen from another tree.', '常见的阿拉比卡品种有铁皮卡、波旁、瑰夏等，都是同一个种。|Typica, Bourbon and Gesha are all varieties of the same species, Arabica.', '咖啡叶锈病是阿拉比卡最怕的病之一，会让叶子长出橙色斑点并掉光。|Coffee leaf rust is one of Arabica\'s worst diseases: orange spots appear and the leaves fall.'],
    safety: '咖啡因对小朋友不好，儿童不建议喝咖啡。山坡采摘时要穿防滑鞋，不要乱吃不认识的野果。|Caffeine is not good for young children, so children should avoid coffee. On steep slopes wear non-slip shoes, and never eat wild berries you do not know.',
    quiz: [['阿拉比卡最喜欢长在哪里？|Where does Arabica grow best?', ['凉爽的高地|Cool highlands', '炎热的海边|Hot seashores', '沙漠|Deserts'], 0, '通常在海拔约 1,000–2,000 米。|Typically at about 1,000–2,000 m.'], ['为什么高海拔的豆子更明亮？|Why do high-grown beans taste brighter?', ['因为果实成熟得慢，豆子更密，糖和酸更多|Cherries ripen slowly, so beans are denser with more sugars and acids', '因为离太阳近|They are closer to the sun', '因为加了柠檬|Lemon is added'], 0, '冷的夜晚让成熟变慢。|Cool nights slow ripening.'], ['和罗布斯塔比，阿拉比卡的咖啡因大约是多少？|Compared with Robusta, how much caffeine does Arabica have?', ['一样多|The same', '大约一半|About half', '两倍|Twice as much'], 1, '约 1.2–1.5 % 对比约 2.2–2.7 %。|About 1.2–1.5 % versus about 2.2–2.7 %.']],
    wiki: ['Coffea arabica', '小粒咖啡'], media: 'Coffea arabica plant cherries',
    ctrl: { n: '海拔|Altitude', min: 600, max: 2200, step: 100, val: 1600, unit: 'm' },
    out: function (v) { return arabicaOut(v); },
    chain: ['高地|Highland', '灌木|The shrub', '果实|Cherry', '种子|Seed', '一杯|The cup'],
    view: { cam: [2.4, 3.3, 6.6], at: [0, 1.4, 0] }, powerAt: 0, bg: '#d6e3ec',
    steps: [
      { c: '阿拉比卡长在凉爽、常有雾的高地梯田上，常种在高高的遮阴树下。拖动滑块改变海拔，看看雾和气温。|Arabica grows on cool, often misty highland terraces, often under tall shade trees. Drag the slider to change the altitude and watch the mist and temperature.', chain: 0, d: 7 },
      { c: '近看：一对对深绿、有光泽、边缘微微起伏的叶子；果实在叶腋一小簇一小簇，从绿慢慢变红。|Close up: pairs of dark, glossy, slightly wavy leaves; small clusters of cherries where the leaves join, slowly turning from green to red.', chain: 1, cam: [1.0, 2.0, 2.8], at: [-0.2, 1.5, 0.5], d: 7 },
      { c: 'X 光看一颗果实：红果皮、甜果肉、黏膜、羊皮纸层，里面两颗椭圆的种子平面相对。下面是取出的一颗种子（上：平面和 S 形中线；下：圆背），放在毫米尺上：长约 10 毫米。|X-ray of one cherry: red skin, sweet pulp, mucilage and parchment, with two oval seeds lying flat side to flat side. Below, one seed taken out on a millimetre ruler (top: flat side with its S-shaped crease; bottom: round back): about 10 mm long.', chain: 2, xray: true, cam: [2.0, 1.85, 4.95], at: [1.05, 1.1, 1.45], d: 8 },
      { c: '豆子放大：长约 10 毫米、椭圆，中线弯成 S 形；蓝色透明的是罗布斯塔，作比较。圆镜里的紫点是咖啡因（示意），比罗布斯塔约少一半。|The bean, magnified: about 10 mm, oval, with an S-shaped crease; the blue ghost is Robusta for comparison. Purple dots in the lens are caffeine (illustration): about half as many as Robusta.', chain: 3, cam: [0.95, 2.6, 4.2], at: [0.75, 0.9, 1.1], d: 8 },
      { c: '海拔越高，杯里越明亮、像水果和花；越低越像坚果和巧克力。小东西代表味道（示意），用滑块比较。|The higher it grows, the brighter the cup, like fruit and flowers; lower down it tastes of nuts and chocolate. The little objects show the flavours (illustration): compare with the slider.', chain: 4, cam: [1.3, 1.7, 3.3], at: [0.6, 0.7, 1.3], d: 8 }
    ],
    sound: 'air', loud: function (S) { return S.step === 0 ? 0.25 : 0.08; },
    build: function (K, S) {
      var M = K.m;
      K.room('studio', { ground: '#78955a' });
      /* terraces climbing the slope, with rows of coffee */
      var soil = M.matte('#8a6a48'), grass = M.matte('#6f8f4f'), spots = [];
      for (var i = 0; i < 4; i++) {
        var hh = 0.35 * (i + 1), z = -1.6 - i * 1.15;
        K.box(14, hh, 1.15, soil, [0, hh / 2, z], { r: 0.02, cast: false });
        K.box(14, 0.04, 1.0, grass, [0, hh + 0.01, z + 0.05], { r: 0.01, cast: false });
        for (var x = -6; x <= 6; x += 0.62) spots.push([x + (i % 2) * 0.31, hh, z + 0.15]);
      }
      bushes(K, spots, '#2c5a2e', 0.32);
      [[-5, -12, 7, 3.4], [2.5, -13, 8, 4.6], [8, -11, 5, 2.8]].forEach(function (h) { K.ball(1, M.matte('#5d7d70'), [h[0], 0, h[1]], { s: [h[2], h[3], 3], cast: false }); });
      shadeTree(K, [1.85, 0.35, -1.55], 2.9, 1.1, '#4a7a3a');
      shadeTree(K, [-2.1, 0.35, -1.7], 2.5, 1.0, '#557f40');
      var altK = 0.6;
      mist(K, S, function () { return altK; }, { y0: 1.3, o: 0.5, size: 1.8, n: 60 });
      /* the arabica shrub */
      var P = [-0.25, 0, 0.15];
      K.dome(0.5, M.matte('#6a4f36'), P).scale.y = 0.25;
      var tree = plant(K, P, { h: 2.55, tiers: 8, c0: 0.45, l0: 0.9, l1: 0.3, nodes: 5, leaf: [0.4, 0.15, 1], leafCol: '#1f4f27', cr: 0.05, el: 1.18, per: 3, skip: 0.3, cols: ['#b51f2b', '#c8282d', '#a01826', '#d8452e', '#e0a13a', '#c0262b'], droop: 0.25 });
      K.label('阿拉比卡灌木|Arabica shrub', [-0.25, 2.85, 0.15], { to: 0 });
      K.label('遮阴树|Shade tree', [1.85, 3.3, -1.55], { to: 0 });
      var fc = frontCherry(tree, P, 1.2, 1.9);
      K.label('一小簇果实|Small cluster', fc, { from: 1, to: 1 });
      K.label('光亮、波浪边的叶|Glossy, wavy leaves', [fc[0] - 0.35, fc[1] + 0.3, fc[2] - 0.1], { from: 1, to: 1 });
      /* altitude sign */
      var sgn = sign(K, [1.45, 0, 0.25], 0.8, 0.48, function (x, W, Hh, S2) {
        board(x, W, Hh, '#f7f0df', [['海拔 Altitude', 0.2, 0.17], [fmtAlt(S2.v) + ' m', 0.52, 0.34, '#2b5d34'], ['≈ ' + Math.round(24 - (S2.v - 600) / 1600 * 10) + ' °C', 0.83, 0.2, '#8a4a1c']]);
      }, { top: 1.4, ry: -0.3 });
      var parts = speciesParts(K, S, { kind: 'arabica', crate: [0.75, 1.35], mm: 10, cmp: 'robusta', cmpMm: 8, roast: '#6b3f22', cherryAt: [1.05, 1.55, 1.25], cr: 0.55, cherry: { el: 1.15 }, lensAt: [-0.35, 1.25, 1.5], caff: 13, tree: tree });
      cherryLabels(K, [1.05, 1.55, 1.25], 0.55);
      K.label('约 10 mm，S 形中线|About 10 mm, S crease', [0.75, 0.78, 0.95], { from: 3, to: 3 });
      K.label('蓝色 = 罗布斯塔|Blue = Robusta', [0.25, 0.7, 1.85], { from: 3, to: 3 });
      K.label('咖啡因（示意）|Caffeine (illustration)', [0.75, 1.95, 0.8], { from: 3, to: 3 });
      /* step 4: a cup and the flavour notes */
      var res = K.group([0.75, 0.55, 1.2]);
      var cup = C.cup(K, [0, 0, 0], 0.22, 0.3, { p: res });
      cup.mat.color.set('#3a1d0d'); cup.topMat.color.set('#4a2512');
      var fl = flavours(K, [0.75, 0.55, 1.2], ['nut', 'choc', 'caramel', 'berry', 'citrus', 'flower'], 0.58);
      K.steam([0.75, 0.9, 1.2], function (S2) { return S2.step === 4 ? 0.45 : 0; }, { h: 0.8, r: 0.1, size: 0.2 });
      K.label('风味（示意）|Flavours (illustration)', [0.75, 1.2, 1.3], { from: 4 });
      var sway = 0;
      K.on(function () {
        var v = S.v; altK = 0.1 + (v - 600) / 1600 * 0.9;
        sway += S.dt;
        tree.g.rotation.z = Math.sin(sway * 0.9) * 0.012; tree.g.rotation.x = Math.sin(sway * 0.7) * 0.008;
        tree.g.scale.setScalar(1.06 - (v - 600) / 1600 * 0.14);
        res.visible = fl.g.visible = S.step === 4; sgn.visible = S.step < 2;
        cup.fill(0.82, 0.003, S.t);
        fl.show(v < 1000 ? ['nut', 'choc', 'caramel'] : v < 1500 ? ['caramel', 'nut', 'citrus'] : v < 1900 ? ['berry', 'citrus', 'caramel'] : ['flower', 'citrus', 'berry']);
        });
    }
  });

  /* ================= ROBUSTA ================= */
  var RFL = [
    ['谷物、花生，有点涩|Grainy, peanut-like, a little astringent', ['grain', 'nut', 'earth'], '少见；多用来做速溶|Rare; often for instant coffee'],
    ['坚果、可可|Nutty, cocoa', ['nut', 'choc', 'grain'], '意式拼配|Espresso blends'],
    ['黑巧克力、坚果，口感厚|Dark chocolate and nuts, heavy body', ['choc', 'nut', 'wood'], '意式拼配、越南咖啡|Espresso blends, Vietnamese coffee'],
    ['苦巧克力、木头、烟熏|Bitter chocolate, wood, smoke', ['choc', 'wood', 'smoke'], '越南咖啡、南洋咖啡|Vietnamese coffee, kopi'],
    ['很苦、烟熏、焦|Very bitter, smoky, burnt', ['smoke', 'wood', 'choc'], '南洋咖啡（常加炼乳）|Kopi (often with condensed milk)']
  ];
  H.item({
    id: 'robusta', room: 'bean', e: '💪', n: '罗布斯塔咖啡|Robusta coffee',
    what: '罗布斯塔（中粒咖啡，学名 Coffea canephora）大约占全球咖啡的四成。它是长在炎热低地的强壮灌木，豆子小而圆，中线直。味道苦、浓、像坚果和巧克力，咖啡因大约是阿拉比卡的两倍。|Robusta (Coffea canephora) is about 40 % of the world\'s coffee. It is a tough, bushy plant of hot lowlands, with small, round beans and a straight crease. It tastes strong and bitter, of nuts and chocolate, with about twice the caffeine of Arabica.',
    how: '罗布斯塔喜欢约 24–30 °C、雨水多的低地，通常在海拔约 0–800 米。它长得快、产量高，比阿拉比卡更不怕叶锈病和虫害，部分原因是咖啡因多，对虫子来说又苦又有毒。它需要别的树的花粉（异花授粉），一簇果实可以很密。豆子含糖较少、绿原酸和咖啡因较多，所以更苦；做意式时油脂（crema）厚而持久，常加进意式拼配、速溶咖啡、越南咖啡和南洋咖啡。|Robusta likes about 24–30 °C and plenty of rain, typically at about 0–800 m. It grows fast, yields a lot and resists leaf rust and pests better than Arabica, partly because its extra caffeine is bitter and toxic to insects. It needs pollen from another plant (cross-pollination), and its cherry clusters can be very dense. The beans hold less sugar and more chlorogenic acids and caffeine, so they taste more bitter; in espresso they give thick, lasting crema. It is used in espresso blends, instant coffee, Vietnamese coffee and kopi.',
    nums: [['全球产量|Share of world coffee', '约 40 %|about 40 %'], ['海拔|Altitude', '约 0–800 m|about 0–800 m'], ['气温|Temperature', '约 24–30 °C|about 24–30 °C'], ['咖啡因|Caffeine', '约 2.2–2.7 %，约阿拉比卡两倍|about 2.2–2.7 %, about twice Arabica'], ['豆子|Bean', '长约 8 mm，圆，中线直|about 8 mm, round, straight crease']],
    gear: '炎热多雨的低地、红土、灌溉；冲煮：越南滴漏、摩卡壶或意式机|A hot, rainy lowland, red soil, irrigation; to brew: phin, moka pot or espresso machine',
    method: [
      '买罗布斯塔或含罗布斯塔的拼配，看烘焙日期。|Buy Robusta or a blend with Robusta, and check the roast date.',
      '中深烘最常见，适合越南滴漏或摩卡壶。|Medium-dark is most common; it suits a phin or moka pot.',
      '越南滴漏：约 20 g 粉、约 90 ml 热水，滴 4–5 分钟。|Phin: about 20 g coffee and about 90 ml hot water, dripping for 4–5 minutes.',
      '它很浓很苦，可以加炼乳或冰块。|It is strong and bitter: add condensed milk or ice if you like.',
      '做意式时，加 10–20 % 罗布斯塔能让 crema 更厚。|For espresso, 10–20 % Robusta in a blend gives thicker crema.'
    ],
    fixes: [['太苦、像橡胶|Too bitter or rubbery', '用新鲜、品质好的豆，烘得别太深，或和阿拉比卡拼配。|Use fresh, good-quality beans, a less dark roast, or blend with Arabica.'], ['喝了心跳快|Heart racing after drinking', '咖啡因多：喝少一点，下午后别喝。|It is high in caffeine: drink less and avoid it later in the day.']],
    year: 1900, place: ['印度尼西亚爪哇|Java, Indonesia', -7.6, 110.2],
    hist: '罗布斯塔原本野生在西非和中非的森林里，19 世纪末才被科学家描述。大约 1900 年前后，爪哇的种植者因为叶锈病毁了很多阿拉比卡，开始大量改种它。今天越南是最大的罗布斯塔产地，巴西、印度尼西亚、乌干达也种很多。|Robusta grows wild in the forests of West and Central Africa and was described by scientists in the late 1800s. Around 1900, planters in Java turned to it after leaf rust destroyed many Arabica farms. Today Vietnam grows the most Robusta, with Brazil, Indonesia and Uganda also big growers.',
    facts: ['越南大约是世界第二大咖啡生产国，绝大部分是罗布斯塔。|Vietnam is about the world\'s second-largest coffee producer, mostly Robusta.', '罗布斯塔的一簇果实可以有几十颗，挤得满满的。|A Robusta cluster can hold dozens of cherries packed tightly together.', '同样一杯，罗布斯塔的咖啡因大约是阿拉比卡的两倍。|Cup for cup, Robusta has about twice the caffeine of Arabica.'],
    safety: '罗布斯塔咖啡因很高，孕妇、儿童和对咖啡因敏感的人要特别注意。一天咖啡因不要太多。|Robusta is high in caffeine: pregnant people, children and anyone sensitive to caffeine should take extra care. Keep daily caffeine moderate.',
    quiz: [['罗布斯塔的豆子是什么样子？|What do Robusta beans look like?', ['小而圆，中线直|Small and round with a straight crease', '大而歪|Large and lopsided', '长而尖|Long and pointed'], 0, '阿拉比卡的中线是弯的。|Arabica\'s crease is curved.'], ['罗布斯塔为什么更不怕虫？|Why do pests bother Robusta less?', ['咖啡因多，对虫子又苦又有毒|More caffeine, which is bitter and toxic to insects', '叶子是塑料的|Its leaves are plastic', '它长在雪里|It grows in snow'], 0, '咖啡因是植物天然的防虫物质。|Caffeine is the plant\'s natural defence.'], ['意式拼配里加罗布斯塔常是为了什么？|Why add Robusta to an espresso blend?', ['更厚的 crema 和更浓的口感|Thicker crema and a heavier body', '更多花香|More floral notes', '更甜的酸|Sweeter acidity'], 0, '罗布斯塔的 crema 厚而持久。|Robusta gives thick, lasting crema.']],
    wiki: ['Coffea canephora', '中粒咖啡'], media: 'Coffea canephora robusta cherries',
    ctrl: { n: '烘焙深度|Roast level', min: 0, max: 4, step: 1, val: 3, names: ROAST.map(function (r) { return r[0]; }) },
    out: function (v) { var r = RFL[v]; return [['味道|Flavour', r[0]], ['crema|Crema', v >= 2 ? '厚而持久|Thick and lasting' : '中等|Medium'], ['咖啡因|Caffeine', '约 2.2–2.7 %，烘焙几乎不变|about 2.2–2.7 %, roast barely changes it'], ['常用于|Used for', r[2]]]; },
    chain: ['低地|Lowland', '灌木|The bush', '果实|Cherry', '种子|Seed', '一杯|The cup'],
    view: { cam: [2.4, 3.3, 6.6], at: [0, 1.4, 0] }, powerAt: 0, bg: '#f2e6cd',
    steps: [
      { c: '罗布斯塔长在炎热多雨的低地，红土上一排排种着；先下一阵热带雨，再出大太阳。|Robusta grows in hot, rainy lowlands, in rows on red soil: first a tropical shower, then strong sun.', chain: 0, d: 7 },
      { c: '近看：叶子又大又软、表面起皱，颜色较浅；果实小而圆，一簇挤得满满的，从绿变红。|Close up: big, soft, crinkled, lighter leaves; small round cherries packed into dense clusters, ripening from green to red.', chain: 1, cam: [1.0, 1.9, 2.8], at: [-0.25, 1.45, 0.5], d: 7 },
      { c: 'X 光看一颗果实：比阿拉比卡小一点、更圆，里面两颗圆圆的种子。下面是取出的一颗（上：平面，中线是直的；下：圆背），放在毫米尺上：只有约 8 毫米，短而圆胖。|X-ray of one cherry: a little smaller and rounder than Arabica, holding two round seeds. Below, one seed taken out on a millimetre ruler (top: flat side with a straight crease; bottom: round back): only about 8 mm, short and plump.', chain: 2, xray: true, cam: [2.0, 1.8, 4.85], at: [1.05, 1.05, 1.45], d: 8 },
      { c: '豆子放大：长约 8 毫米、圆，中线直；蓝色透明的是阿拉比卡。圆镜里的咖啡因（示意）大约是阿拉比卡的两倍。|The bean, magnified: about 8 mm, round, with a straight crease; the blue ghost is Arabica. The lens shows caffeine (illustration): about twice Arabica.', chain: 3, cam: [0.95, 2.6, 4.2], at: [0.75, 0.9, 1.1], d: 8 },
      { c: '用滑块改变烘焙深度：豆子颜色、浓缩的 crema 和味道都会变，咖啡因几乎不变。|Change the roast with the slider: the bean colour, the espresso\'s crema and the flavour change, while caffeine stays about the same.', chain: 4, cam: [1.3, 1.6, 3.2], at: [0.6, 0.7, 1.3], d: 8 }
    ],
    sound: 'water', loud: function (S) { return S.step === 0 && S.f < 0.5 ? 0.6 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('studio', { ground: '#a4643c' });
      /* flat rows of robusta on red soil, with furrows */
      var spots = [];
      for (var r = 0; r < 6; r++) { var z = -1.7 - r * 1.15; K.box(14, 0.03, 0.25, M.matte('#7d4628'), [0, 0.015, z + 0.55], { r: 0, cast: false }); for (var x = -6.5; x <= 6.5; x += 0.8) spots.push([x + (r % 2) * 0.4, 0, z]); }
      bushes(K, spots, '#3f7a34', 0.75);
      /* banana plants: a lowland sign */
      function banana(at, h) {
        var g = K.group(at);
        K.cyl(0.09, 0.12, h, M.matte('#7d8f4a'), [0, h / 2, 0], { p: g });
        for (var k = 0; k < 7; k++) K.mesh(leafGeo(1.3, 0.42, 0.5), M.gloss('#4f9a3c', { side: T.DoubleSide }), [0, h, 0], { p: g, ry: -k * 0.9, rz: 0.35 + rnd(k) * 0.4 });
      }
      banana([-2.1, 0, -1.9], 2.3); banana([2.4, 0, -2.6], 2.6);
      /* sun and rain */
      var sun = K.glow([2.4, 4.6, -6], '#ffd36b', 3.2);
      var cloud = K.group([-0.3, 4.4, -1.5]);
      for (var c = 0; c < 7; c++) K.ball(0.5 + rnd(c) * 0.3, M.matte('#8d97a3', { own: true, transparent: true, opacity: 0.9 }), [(c - 3) * 0.6, rnd(c + 1) * 0.3, rnd(c + 2) * 0.4], { p: cloud, s: [1.2, 0.7, 1], cast: false });
      var rain = K.particles(240, '#6fa9dc', 0.1, function (i, v, S2) {
        if (!(S2.step === 0 && S2.f < 0.5)) return false;
        var u = H.frac(S2.t * (1.4 + rnd(i) * 0.6) + rnd(i + 3));
        v.set(-3 + rnd(i + 1) * 6, 4.2 - u * 4.3, -3 + rnd(i + 2) * 4.6);
      }, { tex: 'drop', o: 0.85 });
      /* the multi-stem robusta bush */
      var P = [-0.4, 0, 0.15];
      K.dome(0.55, M.matte('#8a4c2b'), P).scale.y = 0.22;
      var tree = plant(K, P, { h: 2.7, stems: 3, tiers: 6, c0: 0.5, l0: 0.8, l1: 0.45, nodes: 3, leaf: [0.52, 0.21, 2.2], leafCol: '#3b7a33', dull: true, cr: 0.045, el: 1.0, per: 12, cols: ['#b51f2b', '#c8282d', '#9e1a28', '#d03a2c', '#b4242d'], droop: 0.15, skip: 0.1 });
      K.label('多枝干的罗布斯塔|Many-stemmed Robusta', [-0.4, 2.95, 0.15], { to: 0 });
      K.label('香蕉树（低地）|Bananas (lowland)', [-2.0, 2.5, -1.9], { to: 0 });
      var fc = frontCherry(tree, P, 1.1, 1.9);
      K.label('密密的小圆果|Dense, small, round', fc, { from: 1, to: 1 });
      K.label('大而起皱的叶|Big, crinkled leaves', [fc[0] - 0.4, fc[1] + 0.35, fc[2] - 0.1], { from: 1, to: 1 });
      var sgn = sign(K, [1.45, 0, 0.25], 0.8, 0.48, function (x, W, Hh) {
        board(x, W, Hh, '#f7f0df', [['海拔 Altitude', 0.2, 0.17], ['0–800 m', 0.52, 0.32, '#2b5d34'], ['24–30 °C', 0.83, 0.2, '#8a4a1c']]);
      }, { top: 1.4, ry: -0.3 });
      var parts = speciesParts(K, S, { kind: 'robusta', crate: [0.75, 1.35], mm: 8, cmp: 'arabica', cmpMm: 10, roast: '#5a351c', cherryAt: [1.05, 1.5, 1.25], cr: 0.46, cherry: { el: 1.0, skin: '#a81d2a', pulp: 0.8 }, lensAt: [-0.35, 1.25, 1.5], caff: 27, tree: tree });
      cherryLabels(K, [1.05, 1.5, 1.25], 0.46);
      K.label('约 8 mm，中线直|About 8 mm, straight crease', [0.75, 0.78, 0.95], { from: 3, to: 3 });
      K.label('蓝色 = 阿拉比卡|Blue = Arabica', [0.25, 0.7, 1.85], { from: 3, to: 3 });
      K.label('咖啡因约两倍（示意）|Caffeine x2 (illustration)', [0.75, 1.95, 0.8], { from: 3, to: 3 });
      /* step 4: a bowl of beans at this roast, an espresso with crema, flavours */
      var res = K.group([0.75, 0.55, 1.2]);
      var bowl = K.group([-0.42, 0, -0.05], { p: res });
      K.lathe([[0.001, 0], [0.2, 0.01], [0.27, 0.1], [0.29, 0.16], [0.26, 0.16], [0.23, 0.1], [0.001, 0.03]], M.ceramic('#d9cfc2'), null, { p: bowl });
      var bm = M.plastic('#56321b', { own: true, roughness: 0.4 }), BL = [];
      for (var b = 0; b < 22; b++) BL.push([Math.cos(b * 2.4) * 0.17 * Math.sqrt((b + 1) / 22), 0.12 + (b % 3) * 0.02, Math.sin(b * 2.4) * 0.17 * Math.sqrt((b + 1) / 22), rnd(b) * 0.6, rnd(b + 1) * 6, 0, 0.035]);
      inst(K, beanGeo('robusta'), bm, BL, bowl);
      var cup = C.cup(K, [0.12, 0, -0.05], 0.17, 0.22, { p: res });
      cup.mat.color.set('#2a150a');
      var fl = flavours(K, [0.75, 0.55, 1.2], ['grain', 'nut', 'earth', 'choc', 'wood', 'smoke'], 0.6);
      K.label('crema 油脂|Crema', [0.9, 0.95, 1.2], { from: 4 });
      K.label('风味（示意）|Flavours (illustration)', [0.75, 1.2, 1.45], { from: 4 });
      var sway = 0, col = new T.Color(), dk = new T.Color('#6e3c1c');
      K.on(function () {
        sway += S.dt;
        tree.g.rotation.z = Math.sin(sway * 1.1) * 0.012;
        var rainy = S.step === 0 && S.f < 0.5;
        cloud.visible = S.step === 0; cloud.position.x = -0.3 + (S.step === 0 ? S.f * 2.5 : 0);
        sun.material.opacity = rainy ? 0.15 : 0.9;
        res.visible = fl.g.visible = S.step === 4; sgn.visible = S.step < 2;
        bm.color.set(ROAST[S.v][1]); bm.clearcoat = S.v >= 3 ? 0.9 : 0.2;
        cup.fill(0.8, 0.002, S.t);
        cup.topMat.color.copy(col.set('#c8894a').lerp(dk, S.v / 5)); cup.topMat.roughness = 0.6;
        fl.show(RFL[S.v][1]);
      });
    }
  });

  /* ================= LIBERICA ================= */
  function palm(K, at, h, lean) {
    var M = K.m, g = K.group(at), pts = [];
    for (var i = 0; i <= 6; i++) { var u = i / 6; pts.push([lean * u * u, h * u, 0]); }
    K.tube(pts, 0.09, M.matte('#8a7a62'), { p: g, seg: 40 });
    for (var k = 0; k < 9; k++) K.mesh(leafGeo(1.5, 0.4, 0), M.gloss('#3f7d3a', { side: T.DoubleSide }), [lean, h, 0], { p: g, ry: -k * 0.7, rz: 0.15 - rnd(k) * 0.45 });
    for (var n = 0; n < 4; n++) K.ball(0.08, M.matte('#6b5a2a'), [lean + Math.cos(n * 1.6) * 0.1, h - 0.1, Math.sin(n * 1.6) * 0.1], { p: g });
    return g;
  }
  function libOut(v) {
    var temp = Math.round(28 - v * 0.0065), vig = v <= 600 ? 1 : v <= 1000 ? 0.65 : 0.35;
    return [['海拔|Altitude', fmtAlt(v) + ' m'], ['适合吗|Suitability', v <= 600 ? '很好 ✓ 低地|Very good ✓ lowland' : v <= 1000 ? '还可以|OK' : '偏冷，长得慢|Too cool, slow'],
      ['平均气温|Average temperature', '约 ' + temp + ' °C|about ' + temp + ' °C'], ['产量|Yield', vig === 1 ? '高|High' : vig > 0.5 ? '中|Medium' : '低|Low'],
      ['味道|Flavour', '浓、烟熏、木头，像菠萝蜜的果香|Bold, smoky, woody, jackfruit-like aroma']];
  }
  H.item({
    id: 'liberica', room: 'bean', e: '🌳', n: '利比里卡咖啡|Liberica coffee',
    what: '利比里卡（大粒咖啡，学名 Coffea liberica）是高大的咖啡树，叶子大而厚，果实和豆子都很大，豆子一边鼓、一头尖，歪歪的。它在马来西亚，特别是柔佛州很有名，是传统南洋咖啡常用的豆。味道浓、烟熏、带木头味，还有一种有人说像菠萝蜜的果香。|Liberica (Coffea liberica) is a tall coffee tree with big, thick leaves and large cherries and beans; the beans bulge on one side with a pointed tip, so they look lopsided. It is famous in Malaysia, especially in Johor, and is a classic bean for traditional kopi. It tastes bold, smoky and woody, with a fruity aroma some people compare to jackfruit.',
    how: '利比里卡喜欢炎热潮湿的低地，大约海拔 0–600 米长得最好；在柔佛常种在泥炭土上。它可以长到约 10–20 米高，所以农民会修剪，再用梯子采摘。果实大、果皮硬、果肉厚，成熟时间不一致，同一根枝上常同时有绿、黄、红的果实。它比阿拉比卡更耐热、更不怕叶锈病，所以 19 世纪末叶锈病毁掉亚洲很多阿拉比卡时，不少农场改种它。它在全球产量里只占很小一部分（常说约 1–2 % 或更少）。|Liberica likes hot, humid lowlands and grows best at about 0–600 m; in Johor it is often planted on peat soil. It can grow to about 10–20 m tall, so farmers prune it and pick from ladders. The cherries are big, with tough skin and thick pulp, and ripen unevenly, so one branch often shows green, yellow and red together. It copes with heat and leaf rust better than Arabica, so when leaf rust wiped out much of Asia\'s Arabica in the late 1800s, many farms switched to it. It is only a small share of world coffee (often quoted as about 1–2 % or less).',
    nums: [['海拔|Altitude', '约 0–600 m 最好|best at about 0–600 m'], ['树高|Tree height', '野生约 10–20 m，常修剪|about 10–20 m wild, usually pruned'], ['豆子|Bean', '约 12–15 mm，歪、一头尖|about 12–15 mm, lopsided, pointed'], ['咖啡因|Caffeine', '约 1.2–1.5 %，和阿拉比卡相近（数字不一）|about 1.2–1.5 %, close to Arabica (figures vary)'], ['全球产量|Share of world coffee', '很少，约 1–2 % 或更少|small, about 1–2 % or less']],
    gear: '低地、梯子、采果篮；冲煮：咖啡袜（布袋）、热水壶、厚瓷杯|A lowland farm, a ladder, a picking basket; to brew: a coffee sock, a kettle, a thick china cup',
    method: [
      '选利比里卡豆或柔佛的南洋咖啡粉，看烘焙日期。|Choose Liberica beans or Johor-style kopi powder, and check the roast date.',
      '咖啡袜：约 30 g 粉放进布袋，冲入约 250 ml 刚滚的水。|Coffee sock: put about 30 g of coffee in the cloth filter and pour in about 250 ml of just-boiled water.',
      '让它泡 2–4 分钟，再把咖啡来回倒几次，让味道更浓。|Let it steep 2–4 minutes, then pour it back and forth a few times to make it stronger.',
      '加炼乳是 Kopi，加糖是 Kopi O，什么都不加是 Kopi O Kosong。|With condensed milk it is Kopi, with sugar Kopi O, and with nothing Kopi O Kosong.',
      '想喝出果香，也可以用中烘的利比里卡做手冲。|For more fruit aroma, try a medium-roast Liberica as pour-over.'
    ],
    fixes: [['太苦、有焦味|Too bitter, burnt', '烘焙太深或泡太久：缩短浸泡，或换中烘的豆。|Roast too dark or steeped too long: shorten the steep or try a medium roast.'], ['太淡|Too weak', '多放一点粉，或多来回倒几次。|Use a little more coffee or pour back and forth a few more times.']],
    year: 1880, place: ['利比里亚蒙罗维亚|Monrovia, Liberia', 6.3, -10.8],
    hist: '利比里卡以西非的利比里亚命名，人们在那里一带发现了它。大约 19 世纪 70–80 年代起，它被带到东南亚，包括当时的马来亚，因为叶锈病正毁掉那里的阿拉比卡。后来罗布斯塔更流行，但柔佛等地一直种着利比里卡，成了马来西亚咖啡的特色。|Liberica is named after Liberia in West Africa, where it was found. From about the 1870s–1880s it was taken to Southeast Asia, including what was then Malaya, because leaf rust was destroying Arabica there. Robusta later became more popular, but places such as Johor kept growing Liberica, and it became a speciality of Malaysian coffee.',
    facts: ['利比里卡的叶子可以有阿拉比卡的两倍长，又厚又硬。|Liberica leaves can be about twice as long as Arabica\'s, thick and stiff.', '因为果实成熟不一致，常要分几次采摘。|Because cherries ripen unevenly, farms often pick the same tree several times.', '马来西亚的南洋咖啡传统上会把豆子和糖、人造黄油一起烘，让它更香更深色。|In Malaysia, kopi beans are traditionally roasted with sugar and margarine for a darker, richer roast.'],
    safety: '用梯子采摘要有人扶着，脚要踩稳。传统焦糖化烘焙非常烫，会冒烟，要通风；儿童不建议喝咖啡。|When picking from a ladder, have someone hold it and keep your footing. Traditional sugar roasting is extremely hot and smoky, so ventilate; children should avoid coffee.',
    quiz: [['利比里卡在马来西亚哪里特别有名？|Where in Malaysia is Liberica especially famous?', ['柔佛|Johor', '金马伦高原的雪山|Snowy mountains', '沙漠|A desert'], 0, '柔佛的低地和泥炭土很适合它。|Johor\'s lowlands and peat soils suit it.'], ['利比里卡的豆子是什么样子？|What do Liberica beans look like?', ['小而圆|Small and round', '大、歪、一头尖|Large, lopsided, pointed at one end', '方形|Square'], 1, '它的豆子是几种咖啡里最大的之一。|Its beans are among the largest of the coffees.'], ['为什么 19 世纪末亚洲很多农场改种利比里卡？|Why did many Asian farms switch to Liberica in the late 1800s?', ['叶锈病毁了阿拉比卡|Leaf rust destroyed Arabica', '它更甜|It is sweeter', '它长在雪里|It grows in snow'], 0, '利比里卡比较不怕叶锈病。|Liberica copes better with leaf rust.']],
    wiki: ['Coffea liberica', '大粒咖啡'], media: 'Coffea liberica cherries tree',
    ctrl: { n: '海拔|Altitude', min: 0, max: 1500, step: 100, val: 100, unit: 'm' },
    out: function (v) { return libOut(v); },
    chain: ['低地|Lowland', '大树|The tree', '果实|Cherry', '种子|Seed', '一杯|The cup'],
    view: { cam: [2.4, 3.2, 7.0], at: [0, 1.6, 0] }, powerAt: 0, bg: '#dcebe0',
    steps: [
      { c: '利比里卡是高大的树，长在炎热潮湿的低地，例如柔佛的泥炭地，旁边有椰子树和水沟。左边蓝色透明的是阿拉比卡灌木，比一比大小。|Liberica is a tall tree of hot, humid lowlands, such as Johor\'s peatlands, among coconut palms and drains. The blue see-through shrub on the left is Arabica, for size.', chain: 0, d: 7 },
      { c: '近看：叶子又大又厚，像皮革；果实很大，成熟时间不一样，同一枝上有绿、黄、红。|Close up: leaves are big, thick and leathery; cherries are large and ripen unevenly, green, yellow and red on one branch.', chain: 1, cam: [1.3, 2.4, 3.0], at: [0, 1.9, 0.4], d: 7 },
      { c: 'X 光：果皮硬，果肉又厚又多纤维，里面两颗大而歪的种子。下面是取出的一颗，放在毫米尺上：长约 14 毫米，一边鼓一边平，一头尖。|X-ray: tough skin and thick, fibrous pulp around two large, lopsided seeds. Below, one seed taken out on a millimetre ruler: about 14 mm long, bulging on one side and pointed at one end.', chain: 2, xray: true, cam: [2.0, 1.95, 5.15], at: [1.0, 1.15, 1.5], d: 8 },
      { c: '豆子放大：长约 12–15 毫米，一边鼓、一头尖，中线略弯；蓝色透明的是阿拉比卡。圆镜里的咖啡因（示意）和阿拉比卡差不多。|The bean, magnified: about 12–15 mm, bulging on one side with a pointed tip and a slightly curved crease; the blue ghost is Arabica. Caffeine in the lens (illustration) is about the same as Arabica.', chain: 3, cam: [0.95, 2.6, 4.2], at: [0.75, 0.9, 1.1], d: 8 },
      { c: '传统咖啡店用它冲 kopi：浓、烟熏、木头味，带菠萝蜜般的香（示意）。拖动海拔滑块：太高太冷，树长得慢，果实也少。|Traditional coffee shops brew it as kopi: bold, smoky and woody, with a jackfruit-like aroma (illustration). Drag the altitude slider: too high and cool, and the tree grows slowly with fewer cherries.', chain: 4, cam: [1.9, 2.4, 4.6], at: [0.4, 1.1, 0.8], d: 8 }
    ],
    sound: 'air', loud: function (S) { return 0.12; },
    build: function (K, S) {
      var M = K.m;
      K.room('studio', { ground: '#4d3b29' });
      /* drains and the lowland around */
      K.box(16, 0.04, 0.7, M.gloss('#35554c'), [0, 0.0, -2.1], { r: 0, cast: false });
      K.box(16, 0.06, 0.15, M.matte('#3b2c1e'), [0, 0.03, -1.7], { r: 0, cast: false });
      K.box(0.5, 0.04, 6, M.gloss('#35554c'), [-3.2, 0.0, -4], { r: 0, cast: false });
      palm(K, [-1.9, 0, -2.7], 3.6, 0.35); palm(K, [2.0, 0, -3.1], 4.0, -0.4); palm(K, [3.4, 0, -5], 3.4, 0.2);
      var far = [];
      for (var i = 0; i < 18; i++) far.push([-7 + i * 0.8, 0, -4.2 - (i % 3) * 0.7]);
      bushes(K, far, '#2f5d32', 0.9);
      var altK = 0;
      mist(K, S, function () { return altK; }, { y0: 0.8, o: 0.45 });
      /* the tall Liberica tree */
      var P = [0, 0, 0];
      var tree = plant(K, P, { h: 3.35, tr: 0.1, tiers: 7, c0: 1.05, l0: 1.15, l1: 0.5, nodes: 4, leaf: [0.62, 0.27, 0.6], leafCol: '#2d5a2a', cr: 0.085, el: 1.22, per: 3, cols: ['#d23a26', '#e27b26', '#c42a25', '#9bb04a', '#e2b13a', '#7fa64a'], up: 0.25, droop: 0.32, bark: '#6a5038', skip: 0.25 });
      K.dome(0.45, M.matte('#3b2c1e'), P).scale.y = 0.2;
      /* arabica shrub to compare sizes */
      K.lathe([[0.001, 0], [0.07, 0], [0.07, 0.3], [0.42, 0.42], [0.5, 0.75], [0.36, 1.12], [0.001, 1.3]], M.glass('#5aa0ff', 0.3), [-1.5, 0, 0.6]);
      K.label('阿拉比卡（比较）|Arabica, for size', [-1.5, 1.5, 0.6], { to: 0 });
      K.label('利比里卡大树|Tall Liberica tree', [0, 3.6, 0], { to: 0 });
      /* ladder and picking basket */
      var lad = K.group(null);
      [[0.95, 0.85, 0.35, 0.28], [1.2, 0.6, 0.6, 0.03]].forEach(function (r) { K.rod([r[0], 0, r[1]], [r[2], 2.4, r[3]], 0.025, M.wood('#b58a5a'), { p: lad }); });
      for (var k = 1; k < 8; k++) { var u = k / 8; K.rod([0.95 - 0.6 * u, 2.4 * u, 0.85 - 0.57 * u], [1.2 - 0.6 * u, 2.4 * u, 0.6 - 0.57 * u], 0.018, M.wood('#a77b4c'), { p: lad }); }
      var bk = K.group([-0.75, 0, 1.0]);
      K.lathe([[0.001, 0], [0.22, 0], [0.3, 0.3], [0.31, 0.32]], M.fabric('#b08a52'), null, { p: bk });
      heap(K, 0, 0, 0.36, 0.36, 0.2, 16, 0.07, ['#c42a25', '#e27b26', '#d23a26'], bk, 1.2);
      K.label('梯子和采果篮|Ladder and basket', [0.6, 2.6, 0.4], { from: 0, to: 1 });
      var fc = frontCherry(tree, P, 1.4, 2.4);
      K.label('大果，熟得不一致|Big, uneven ripening', fc, { from: 1, to: 1 });
      K.label('大而厚的叶|Big, leathery leaves', [fc[0] - 0.4, fc[1] + 0.4, fc[2] - 0.15], { from: 1, to: 1 });
      var sgn = sign(K, [1.55, 0, 0.35], 0.8, 0.48, function (x, W, Hh, S2) {
        board(x, W, Hh, '#f7f0df', [['海拔 Altitude', 0.2, 0.17], [fmtAlt(S2.v) + ' m', 0.52, 0.34, S2.v <= 600 ? '#2b5d34' : '#a33a1a'], ['≈ ' + Math.round(28 - S2.v * 0.0065) + ' °C', 0.83, 0.2, '#8a4a1c']]);
      }, { top: 1.4, ry: -0.3 });
      var parts = speciesParts(K, S, { kind: 'liberica', crate: [0.75, 1.4], mm: 14, cmp: 'arabica', cmpMm: 10, roast: '#4a2a17', cherryAt: [1.0, 1.65, 1.3], cr: 0.62, cherry: { el: 1.22, skin: '#d0462a', pulp: 0.68, pulpCol: '#e9a94e', cutCol: '#efbf6c' }, caff: 13, tree: tree });
      cherryLabels(K, [1.0, 1.65, 1.3], 0.62);
      K.label('约 12–15 mm，歪、一头尖|About 12–15 mm, lopsided', [0.75, 0.78, 1.0], { from: 3, to: 3 });
      K.label('蓝色 = 阿拉比卡|Blue = Arabica', [0.25, 0.7, 1.9], { from: 3, to: 3 });
      K.label('咖啡因（示意）|Caffeine (illustration)', [0.75, 1.95, 0.85], { from: 3, to: 3 });
      /* step 4: a marble-top coffee shop table with kopi */
      var tb = K.group([0.75, 0, 1.25]);
      K.cyl(0.58, 0.58, 0.05, M.ceramic('#f0eeea'), [0, 0.8, 0], { p: tb });
      K.cyl(0.6, 0.6, 0.03, M.black(), [0, 0.765, 0], { p: tb });
      K.cyl(0.05, 0.06, 0.76, M.iron(), [0, 0.38, 0], { p: tb });
      K.cyl(0.32, 0.36, 0.04, M.iron(), [0, 0.02, 0], { p: tb });
      var cup = C.cup(K, [0, 0.825, -0.08], 0.2, 0.27, { p: tb });
      cup.mat.color.set('#2a150a'); cup.topMat.color.set('#3a1d0d');
      var fl = flavours(K, [0.75, 0.825, 1.17], ['jack', 'smoke', 'wood', 'choc'], 0.42);
      fl.show(['jack', 'smoke', 'wood', 'choc']);
      K.steam([0.75, 1.1, 1.17], function (S2) { return S2.step === 4 ? 0.45 : 0; }, { h: 0.7, r: 0.08, size: 0.18 });
      K.label('一杯 Kopi O|A cup of kopi O', [0.75, 1.25, 1.17], { from: 4 });
      K.label('菠萝蜜般的香（示意）|Jackfruit-like aroma', [0.5, 0.95, 1.7], { from: 4 });
      var sway = 0;
      K.on(function () {
        var v = S.v, vig = v <= 600 ? 1 : 1 - (v - 600) / 900 * 0.65;
        altK = v <= 600 ? 0 : (v - 600) / 900 * 0.8;
        sway += S.dt;
        tree.g.rotation.z = Math.sin(sway * 0.6) * 0.008;
        tree.g.scale.setScalar(0.8 + 0.2 * vig);
        tree.cher.count = Math.max(1, Math.round(tree.n * (0.25 + 0.75 * vig)));
        tb.visible = fl.g.visible = S.step === 4;
        lad.visible = S.step <= 1; parts.crate.visible = S.step === 3;
        sgn.visible = S.step < 2;
        cup.fill(0.82, 0.002, S.t);
      });
    }
  });

  /* ================= EXCELSA ================= */
  function exOut(v) {
    var fl = v === 0 ? '纯阿拉比卡：明亮、甜|Arabica only: bright and sweet' : v <= 30 ? '多了酸甜的深色水果味，余味更长|Adds tart dark-fruit notes and a longer finish' : v <= 70 ? '酸、果香，加上烤谷物和木头味，层次多|Tart and fruity with toasty, woody depth; many layers' : '很有个性：酸、深色水果、木头（描述因人而异）|Distinctive: tart, dark fruit, woody (descriptions vary)';
    return [['拼配|Blend', (100 - v) + ' % 阿拉比卡 + ' + v + ' % Excelsa|' + (100 - v) + ' % Arabica + ' + v + ' % Excelsa'], ['味道|Flavour', fl],
      ['口感|Body', v < 30 ? '中等|Medium' : v < 70 ? '较厚|Fuller' : '厚|Full'], ['咖啡因|Caffeine', '和阿拉比卡差不多|About the same as Arabica']];
  }
  H.item({
    id: 'excelsa', room: 'bean', e: '🌲', n: 'Excelsa 咖啡（Coffea dewevrei）|Excelsa coffee (Coffea dewevrei)',
    what: 'Excelsa 是高大的咖啡树。英国皇家植物园邱园（Kew）的植物名录现在把它列为独立的种 Coffea dewevrei；2006 年到 2025 年间，它通常被归为利比里卡的变种 Coffea liberica var. dewevrei。农民和烘豆师还常叫它 Excelsa。豆子比利比里卡小，一头宽一头窄，像水滴或杏仁。味道酸、果香重，又带烤香和木头味，常被加进拼配。|Excelsa is a tall coffee tree. Kew\'s Plants of the World Online now accepts it as its own species, Coffea dewevrei; from 2006 until a 2025 revision it was usually classed as a Liberica variety, Coffea liberica var. dewevrei. Farmers and roasters still call it Excelsa. Its beans are smaller than Liberica\'s, wider at one end like a teardrop or an almond. It tastes tart and fruity with toasty, woody depth, and is often added to blends.',
    how: '它和利比里卡一样喜欢炎热的低地，通常在海拔约 1,000 米以下。树高大、根深，比较耐旱、耐病。枝条较往上长，叶子比利比里卡小，果实中等大小，成熟时深红色。咖啡因和阿拉比卡差不多或少一点（不同资料数字不一）。它的味道同时有像浅烘的果酸和像深烘的烤香，所以加一点进拼配，可以让咖啡更有“深度”、余味更长。产量很少，主要在越南、菲律宾以及东南亚和非洲的一些地方。|Like Liberica, it likes hot lowlands, typically below about 1,000 m. The tree is tall with deep roots and copes fairly well with drought and disease. Its branches reach upward, its leaves are smaller than Liberica\'s, and its medium-sized cherries ripen deep red. Its caffeine is about the same as Arabica or a little lower (figures vary between sources). It tastes of both light-roast fruitiness and dark-roast toastiness, so a little in a blend adds depth and a longer finish. Very little is grown, mainly in Vietnam, the Philippines and parts of Southeast Asia and Africa.',
    nums: [['分类|Classification', 'Kew 接受的种 Coffea dewevrei；旧名 C. liberica var. dewevrei、C. excelsa|Species Coffea dewevrei (accepted by Kew); older names C. liberica var. dewevrei, C. excelsa'], ['海拔|Altitude', '通常约 1,000 m 以下|typically below about 1,000 m'], ['豆子|Bean', '约 10–12 mm，像水滴|about 10–12 mm, teardrop-shaped'], ['咖啡因|Caffeine', '约 1–1.5 %（数字不一）|about 1–1.5 % (figures vary)'], ['全球产量|Share of world coffee', '很少|very small']],
    gear: '低地河谷、修剪工具；冲煮：手冲或越南滴漏，和阿拉比卡拼配|A lowland valley, pruning tools; to brew: pour-over or phin, blended with Arabica',
    method: [
      '先试一包纯 Excelsa，记住它的酸和果香。|Try a bag of pure Excelsa first and notice its tartness and fruit.',
      '在阿拉比卡里加约 10–30 % Excelsa，拌匀再磨。|Mix about 10–30 % Excelsa into Arabica beans, then grind.',
      '手冲：15 g 粉配 240 g 约 93 °C 的水，中细研磨。|Pour-over: 15 g coffee to 240 g water at about 93 °C, medium-fine grind.',
      '比较不同比例，找出你喜欢的“深度”。|Compare different shares and find the depth you like.'
    ],
    fixes: [['太酸|Too tart', '减少 Excelsa 的比例，或选烘得深一点的。|Use less Excelsa, or a slightly darker roast.'], ['味道太杂|Muddled taste', '每次只改一样：比例或研磨。|Change one thing at a time: the share or the grind.']],
    year: 1903, place: ['中非沙里河一带|Chari River region, Central Africa', 9.1, 18.4],
    hist: '大约 1903 年，法国植物学家奥古斯特·舍瓦利耶在中非沙里河一带描述了这种高大的咖啡，取名 excelsa，拉丁文意思是“高大的”。其实同一种植物 1899 年已被命名为 Coffea dewevrei。2006 年的一项研究把它归入利比里卡，成为变种 dewevrei；邱园的名录依据 2025 年的研究，又把它列为独立的种 Coffea dewevrei，excelsa 成了它的异名。在越南，人们有时把 Excelsa 和利比里卡叫作“菠萝蜜咖啡”。|Around 1903, the French botanist Auguste Chevalier described this tall coffee in the Chari River region of Central Africa and named it excelsa, Latin for "tall". The same plant had already been named Coffea dewevrei in 1899. A 2006 study placed it within Liberica as the variety dewevrei; Kew\'s list, following a 2025 study, now accepts it as its own species, Coffea dewevrei, with excelsa as a synonym. In Vietnam, Excelsa and Liberica are sometimes called "jackfruit coffee".',
    facts: ['名字 excelsa 来自拉丁文，意思是“高大的”。|The name excelsa is Latin for "tall".', '因为分类改过几次，旧书常写“利比里卡变种 var. dewevrei”，新的名录写独立的种 Coffea dewevrei。|Because the classification changed more than once, older books say Liberica var. dewevrei while current lists say the species Coffea dewevrei.', '它常被描述为“同时有浅烘和深烘的味道”。|It is often described as tasting of light and dark roast at once.'],
    safety: '修剪高树要用安全的梯子和工具。儿童不建议喝咖啡；对咖啡因敏感的人要少喝。|Pruning tall trees needs a safe ladder and tools. Children should avoid coffee, and people sensitive to caffeine should drink little.',
    quiz: [['邱园（Kew）的植物名录现在怎样列 Excelsa？|How does Kew\'s plant list now treat Excelsa?', ['独立的种 Coffea dewevrei|As its own species, Coffea dewevrei', '阿拉比卡的一个品种|As a variety of Arabica', '罗布斯塔的别名|As another name for Robusta'], 0, '2006–2025 年常被当作利比里卡的变种，现在 Kew 接受 Coffea dewevrei 为独立的种。|From 2006 to 2025 it was often treated as a Liberica variety; Kew now accepts Coffea dewevrei as a species.'], ['Excelsa 的豆子像什么？|What do Excelsa beans look like?', ['像水滴，一头宽一头窄|A teardrop, wider at one end', '完全圆|Perfectly round', '像米粒一样小|As small as rice'], 0, '比利比里卡小，形状像杏仁。|Smaller than Liberica, almond-shaped.'], ['为什么人们把 Excelsa 加进拼配？|Why add Excelsa to a blend?', ['增加酸甜果味和深度|For tart fruit and depth', '为了让咖啡变绿|To make it green', '为了去掉咖啡因|To remove caffeine'], 0, '一点点就能让余味更长。|A little gives a longer finish.']],
    wiki: ['Coffea dewevrei', '大粒咖啡'], media: 'Coffea excelsa dewevrei',
    ctrl: { n: 'Excelsa 比例|Excelsa share', min: 0, max: 100, step: 10, val: 30, unit: '%' },
    out: function (v) { return exOut(v); },
    chain: ['低地河谷|Lowland valley', '大树|The tree', '果实|Cherry', '种子|Seed', '拼配|The blend'],
    view: { cam: [2.4, 3.2, 7.0], at: [0, 1.6, 0] }, powerAt: 0, bg: '#e2ebd8',
    steps: [
      { c: 'Excelsa 是高大的树，枝条往上长，常长在炎热的低地河谷。牌子上写着它的分类：现在 Kew 列为独立的种 Coffea dewevrei。|Excelsa is a tall tree with upward-reaching branches, often in hot lowland river valleys. The sign shows its classification: Kew now lists it as its own species, Coffea dewevrei.', chain: 0, d: 7 },
      { c: '近看：叶子中等大小，比利比里卡的小；果实中等大小，熟了是深红色。|Close up: medium leaves, smaller than Liberica\'s; medium cherries that ripen deep red.', chain: 1, cam: [1.3, 2.4, 3.0], at: [0, 1.95, 0.4], d: 7 },
      { c: 'X 光：果实里两颗种子，一头宽一头窄，像水滴。下面是取出的一颗，放在毫米尺上：长约 11 毫米，比利比里卡小，一头明显更宽。|X-ray: two seeds inside, wider at one end, like teardrops. Below, one seed taken out on a millimetre ruler: about 11 mm long, smaller than Liberica, clearly wider at one end.', chain: 2, xray: true, cam: [1.95, 1.85, 4.9], at: [1.0, 1.1, 1.45], d: 8 },
      { c: '豆子放大：长约 10–12 毫米，像水滴或杏仁；蓝色透明的是更大的利比里卡。咖啡因（示意）和阿拉比卡差不多。|The bean, magnified: about 10–12 mm, shaped like a teardrop or almond; the blue ghost is the bigger Liberica. Caffeine (illustration) is about the same as Arabica.', chain: 3, cam: [0.95, 2.6, 4.2], at: [0.75, 0.9, 1.1], d: 8 },
      { c: 'Excelsa 常被加进拼配。用滑块改变比例：罐子里深色的是 Excelsa，浅色的是阿拉比卡，看看味道怎样变。|Excelsa is often added to blends. Change the share with the slider: the darker beans in the jar are Excelsa, the lighter ones Arabica. Watch how the flavour changes.', chain: 4, cam: [1.5, 2.1, 4.0], at: [0.65, 0.9, 1.2], d: 8 }
    ],
    sound: 'water', loud: function (S) { return S.step === 0 ? 0.3 : 0.1; },
    build: function (K, S) {
      var M = K.m;
      K.room('studio', { ground: '#7f8a52' });
      /* the river and its banks */
      K.box(16, 0.04, 1.5, M.gloss('#4f90ad', { own: true, transparent: true, opacity: 0.92 }), [0, 0.0, -2.4], { r: 0, cast: false });
      K.box(16, 0.08, 0.2, M.matte('#8a7a58'), [0, 0.03, -1.6], { r: 0, cast: false });
      var rocks = [];
      for (var i = 0; i < 14; i++) rocks.push([-4 + i * 0.6 + rnd(i) * 0.3, 0.02, -1.55 - rnd(i + 2) * 0.2, 0, rnd(i) * 3, 0, 0.12 + rnd(i + 5) * 0.08, 0.06, 0.1 + rnd(i + 7) * 0.06, '#9a968c']);
      inst(K, sphereGeo(10), M.matte('#ffffff', { own: true }), rocks);
      K.particles(40, '#ffffff', 0.12, function (j, v, S2) { v.set(4 - H.frac(S2.t * 0.08 + rnd(j)) * 8, 0.04, -1.8 - rnd(j + 1) * 1.2); }, { o: 0.7 });
      [[-4, -9, 6, 2.6], [3, -10, 7, 3.4]].forEach(function (h) { K.ball(1, M.matte('#6f8f62'), [h[0], 0, h[1]], { s: [h[2], h[3], 3], cast: false }); });
      shadeTree(K, [-2.0, 0, -3.6], 2.9, 1.2, '#3f6d36'); shadeTree(K, [2.2, 0, -3.8], 3.3, 1.3, '#4a7a3a'); shadeTree(K, [0.4, 0, -4.6], 2.6, 1.1, '#3a6332');
      /* the tall, upright Excelsa tree */
      var P = [0, 0, 0];
      K.dome(0.45, M.matte('#5d5636'), P).scale.y = 0.2;
      var tree = plant(K, P, { h: 3.3, tr: 0.085, tiers: 7, c0: 0.95, l0: 1.0, l1: 0.45, nodes: 4, leaf: [0.44, 0.17, 0.4], leafCol: '#2f6a35', cr: 0.062, el: 1.06, per: 4, cols: ['#8e1d3a', '#a3213a', '#7a1631', '#b52a33', '#8e1d3a'], up: 0.4, droop: 0.14, bark: '#73583e', skip: 0.2 });
      K.label('高大、枝条往上的 Excelsa|Tall, upright Excelsa', [0, 3.6, 0], { to: 0 });
      var fc = frontCherry(tree, P, 1.4, 2.5);
      K.label('深红的中等果实|Medium, deep-red cherries', fc, { from: 1, to: 1 });
      K.label('中等大小的叶|Medium-sized leaves', [fc[0] - 0.4, fc[1] + 0.4, fc[2] - 0.15], { from: 1, to: 1 });
      /* the family sign */
      var sgn = sign(K, [1.5, 0, 0.35], 1.0, 0.72, function (x, W, Hh) {
        x.fillStyle = '#f7f0df'; x.fillRect(0, 0, W, Hh);
        x.strokeStyle = '#5a4630'; x.lineWidth = 4; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#2b5d34'; x.font = '700 ' + Hh * 0.11 + 'px system-ui'; x.fillText('Coffea liberica 利比里卡', W / 2, Hh * 0.14);
        x.beginPath(); x.moveTo(W / 2, Hh * 0.24); x.lineTo(W / 2, Hh * 0.34); x.moveTo(W * 0.25, Hh * 0.34); x.lineTo(W * 0.75, Hh * 0.34); x.moveTo(W * 0.25, Hh * 0.34); x.lineTo(W * 0.25, Hh * 0.44); x.moveTo(W * 0.75, Hh * 0.34); x.lineTo(W * 0.75, Hh * 0.44); x.stroke();
        x.fillStyle = '#3b2a1c'; x.font = '700 ' + Hh * 0.085 + 'px system-ui';
        x.fillText('var. liberica', W * 0.25, Hh * 0.53); x.fillText('利比里卡', W * 0.25, Hh * 0.65);
        x.fillStyle = '#8e1d3a'; x.fillText('var. dewevrei', W * 0.75, Hh * 0.53); x.fillText('= Excelsa', W * 0.75, Hh * 0.65);
        x.fillStyle = '#6b5a48'; x.font = '600 ' + Hh * 0.075 + 'px system-ui'; x.fillText('2006–2025 旧分类 old view', W / 2, Hh * 0.86);
      }, { top: 1.55, ry: -0.3 });
      var parts = speciesParts(K, S, { kind: 'excelsa', crate: [0.75, 1.35], mm: 11, cmp: 'liberica', cmpMm: 14, roast: '#4e2c18', cherryAt: [1.0, 1.55, 1.25], cr: 0.5, cherry: { el: 1.06, skin: '#8e1d3a', pulp: 0.8, pulpCol: '#e59a5a' }, caff: 12, tree: tree });
      cherryLabels(K, [1.0, 1.55, 1.25], 0.5);
      K.label('约 10–12 mm，像水滴|About 10–12 mm, teardrop', [0.75, 0.78, 0.95], { from: 3, to: 3 });
      K.label('蓝色 = 利比里卡|Blue = Liberica', [0.25, 0.7, 1.85], { from: 3, to: 3 });
      K.label('咖啡因（示意）|Caffeine (illustration)', [0.75, 1.95, 0.8], { from: 3, to: 3 });
      /* step 4: the blend jar, layered by share, and a cup */
      var res = K.group([0.75, 0.55, 1.2]);
      var jar = K.group([-0.3, 0, -0.05], { p: res });
      K.lathe([[0.001, 0], [0.22, 0], [0.24, 0.04], [0.24, 0.6], [0.2, 0.64], [0.2, 0.68]], M.glass('#f2fbff', 0.2), null, { p: jar });
      K.cyl(0.22, 0.22, 0.05, M.wood('#a57a4c'), [0, 0.7, 0], { p: jar });
      var arM = M.plastic('#8a5a33', { own: true, roughness: 0.45 }), exM = M.plastic('#3f2414', { own: true, roughness: 0.45 });
      var lowL = K.cyl(0.215, 0.215, 1, arM, [0, 0, 0], { p: jar }), topL = K.cyl(0.215, 0.215, 1, exM, [0, 0, 0], { p: jar });
      var topBeans = K.group(null, { p: jar }), TB = [];
      for (var b = 0; b < 16; b++) TB.push([Math.cos(b * 2.4) * 0.16 * Math.sqrt((b + 1) / 16), 0, Math.sin(b * 2.4) * 0.16 * Math.sqrt((b + 1) / 16), 0, rnd(b) * 6, 0, 0.04]);
      var tbm = inst(K, beanGeo('excelsa'), M.plastic('#ffffff', { own: true }), TB, topBeans);
      var cup = C.cup(K, [0.35, 0, 0.0], 0.2, 0.27, { p: res });
      cup.mat.color.set('#2e170b'); cup.topMat.color.set('#3c1f0f');
      var fl = flavours(K, [0.75, 0.55, 1.2], ['citrus', 'caramel', 'berry', 'plum', 'grain', 'wood', 'tropical'], 0.62);
      K.label('深色 = Excelsa，浅色 = 阿拉比卡|Dark = Excelsa, light = Arabica', [0.45, 1.45, 1.15], { from: 4 });
      var sway = 0, last = -1;
      K.on(function () {
        var p = S.v / 100;
        sway += S.dt;
        tree.g.rotation.z = Math.sin(sway * 0.7) * 0.008;
        res.visible = fl.g.visible = S.step === 4;
        sgn.visible = S.step < 2;
        var H0 = 0.52, ha = Math.max(0.001, H0 * (1 - p)), he = Math.max(0.001, H0 * p);
        lowL.scale.y = ha; lowL.position.y = 0.02 + ha / 2; lowL.visible = p < 1;
        topL.scale.y = he; topL.position.y = 0.02 + ha + he / 2; topL.visible = p > 0;
        topBeans.position.y = 0.02 + H0 + 0.01;
        if (S.v !== last) { last = S.v; setCols(tbm, TB, function (j, c) { return c.set(rnd(j * 5) < p ? '#3f2414' : '#8a5a33'); }); }
        cup.fill(0.8, 0.002, S.t);
        fl.show(S.v === 0 ? ['citrus', 'caramel', 'berry'] : S.v <= 30 ? ['berry', 'plum', 'caramel'] : S.v <= 70 ? ['plum', 'grain', 'wood'] : ['plum', 'wood', 'tropical']);
      });
    }
  });
  /* ================= helpers for processing, water, freshness and decaf ================= */
  var ZA = new T.Vector3(0, 0, 1);
  /* an open chute / trough from a to b, w wide, with two low side walls */
  function slab(K, a, b, w, mat, o) {
    o = o || {};
    var A = H.V(a), B = H.V(b), d = B.clone().sub(A), L = d.length();
    var g = K.group(null, o); g.position.copy(A).addScaledVector(d, 0.5);
    g.quaternion.setFromUnitVectors(ZA, d.normalize());
    K.box(w, 0.025, L, mat, [0, 0, 0], { p: g, r: 0.008 });
    [-1, 1].forEach(function (s) { K.box(0.025, 0.08, L, mat, [s * w / 2, 0.035, 0], { p: g, r: 0.008 }); });
    return g;
  }
  /* a round magnifier lens with a live 2D drawing inside: draw(ctx, W, H, S); shown while when(S) */
  function lens(K, pos, size, draw, when, o) {
    o = o || {};
    var M = K.m, g = K.group(pos);
    g.rotation.set(o.rx || 0, o.ry || 0, 0);
    K.torus(size * 1.02, size * 0.05, M.brass(), [0, 0, 0], { p: g, cast: false });
    var sc = K.screen(size * 2, size * 2, function (x, W, Hh, S) {
      x.clearRect(0, 0, W, Hh); x.save(); x.beginPath(); x.arc(W / 2, Hh / 2, W / 2 - 2, 0, 7); x.clip(); draw(x, W, Hh, S); x.restore();
    }, [0, 0, 0], { p: g });
    sc.material.transparent = true;
    K.on(function (S) { g.visible = !!when(S); });
    return g;
  }
  function ell(x, cx, cy, rx, ry, col) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, 7); x.fill(); }
  function tag(x, s, X, Y, size, col) { x.font = '700 ' + size + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = size * 0.22; x.strokeStyle = 'rgba(255,255,255,.85)'; x.strokeText(s, X, Y); x.fillStyle = col || '#3b2a1c'; x.fillText(s, X, Y); }
  /* cross-section of one seed and the layers round it, drawn in a lens. L: {skin, pulp, muc, parch 0..1, skinCol, pulpCol, mucCol, seedCol, bg} */
  function section(x, W, Hh, L) {
    var cx = W / 2, cy = Hh / 2, a = W * 0.15, b = W * 0.21;
    x.fillStyle = L.bg || '#eef5f6'; x.fillRect(0, 0, W, Hh);
    var pa = W * 0.03 * (L.parch == null ? 1 : L.parch), m = W * 0.08 * (L.muc || 0), p = W * 0.11 * (L.pulp || 0), sk = W * 0.022 * (L.skin || 0);
    if (L.skin) ell(x, cx, cy, a + pa + m + p + sk, b + pa + m + p + sk, L.skinCol || '#b81f2a');
    if (L.pulp) ell(x, cx, cy, a + pa + m + p, b + pa + m + p, L.pulpCol || '#f2a650');
    if (L.muc) ell(x, cx, cy, a + pa + m, b + pa + m, L.mucCol || 'rgba(238,196,84,.92)');
    if (pa > 0.5) { ell(x, cx, cy, a + pa, b + pa, '#efe3c5'); x.strokeStyle = '#c9b88f'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, a + pa, b + pa, 0, 0, 7); x.stroke(); }
    ell(x, cx, cy, a, b, L.seedCol || '#9db36f');
    x.strokeStyle = 'rgba(60,70,40,.55)'; x.lineWidth = W * 0.012; x.beginPath(); x.moveTo(cx, cy - b * 0.8); x.bezierCurveTo(cx + a * 0.35, cy - b * 0.3, cx - a * 0.35, cy + b * 0.3, cx, cy + b * 0.8); x.stroke();
    return { cx: cx, cy: cy, a: a, b: b, rm: a + pa + m * 0.5, rmy: b + pa + m * 0.5, ro: a + pa + m + p + sk, roy: b + pa + m + p + sk };
  }
  /* a drum pulper: hopper on top, a turning knobbed drum inside the housing, a skin chute (left) and a bean chute to `to` (local) */
  function pulper(K, pos, to, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), steel = M.steel(), paint = M.plastic(o.col || '#2f6b8f');
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(0.07, 1.0, 0.07, M.iron(), [sx * 0.36, 0.5, sz * 0.28], { p: g, r: 0.01 }); }); });
    K.box(0.9, 0.62, 0.72, paint, [0, 1.31, 0], { p: g, r: 0.05, shell: true });
    K.lathe([[0.16, 0], [0.5, 0.5], [0.53, 0.56]], steel, [0, 1.6, 0], { p: g, seg: 4, ry: Math.PI / 4, shell: true });
    var drum = K.group([0, 1.31, 0], { p: g });
    K.cyl(0.22, 0.22, 0.6, M.metal('#a7adb5'), [0, 0, 0], { p: drum, rx: Math.PI / 2 });
    var kn = [];
    for (var i = 0; i < 72; i++) { var a = (i % 12) / 12 * Math.PI * 2 + Math.floor(i / 12) * 0.26; kn.push([Math.cos(a) * 0.225, Math.sin(a) * 0.225, -0.26 + Math.floor(i / 12) * 0.104, 0, 0, 0, 0.028]); }
    inst(K, sphereGeo(8), M.metal('#6f757e'), kn, drum);
    K.box(0.05, 0.42, 0.6, M.iron(), [0.3, 1.31, 0], { p: g, r: 0.01 });
    var pulley = K.group([0, 1.31, -0.42], { p: g });
    K.cyl(0.22, 0.22, 0.05, M.iron(), [0, 0, 0], { p: pulley, rx: Math.PI / 2 });
    for (var s = 0; s < 4; s++) K.box(0.4, 0.04, 0.06, M.metal('#8a9099'), [0, 0, 0.01], { p: pulley, rz: s * 0.785 });
    K.box(0.32, 0.26, 0.3, M.plastic('#3d4650'), [0, 0.32, -0.24], { p: g, r: 0.04 });
    K.rod([0.2, 1.31, -0.45], [0.12, 0.36, -0.42], 0.018, M.rubber(), { p: g });
    K.rod([-0.2, 1.31, -0.45], [-0.12, 0.36, -0.42], 0.018, M.rubber(), { p: g });
    slab(K, [-0.42, 1.12, 0], [-0.85, 0.42, 0], 0.26, steel, { p: g });
    slab(K, [0.05, 1.08, 0.34], to, 0.24, steel, { p: g });
    return { g: g, drum: drum, pulley: pulley };
  }
  /* an open rectangular tank (concrete or tile): front wall is a shell so X-ray sees in. Returns {g, water} */
  function tank(K, pos, w, h, d, mat, wcol, o) {
    o = o || {};
    var g = K.group(pos), t = 0.08;
    K.box(w, h, t, mat, [0, h / 2, d / 2 - t / 2], { p: g, r: 0.02, shell: true });
    K.box(w, h, t, mat, [0, h / 2, -d / 2 + t / 2], { p: g, r: 0.02 });
    [-1, 1].forEach(function (s) { K.box(t, h, d, mat, [s * (w / 2 - t / 2), h / 2, 0], { p: g, r: 0.02 }); });
    K.box(w, 0.06, d, mat, [0, 0.03, 0], { p: g, r: 0.01 });
    var wm = K.m.water(o.op == null ? 0.6 : o.op).clone(); wm.color.set(wcol || '#7fb6d6');
    var water = K.box(w - 2 * t - 0.01, 1, d - 2 * t - 0.01, wm, [0, 0, 0], { p: g, r: 0 });
    water.userData.h = h;
    return { g: g, water: water, set: function (lv) { water.scale.y = Math.max(0.001, lv); water.position.y = 0.06 + lv / 2; } };
  }
  /* beans (seed shape) scattered on a flat area: list of rows for inst() */
  function beanRows(n, cx, cy, cz, w, d, len, col, seed) {
    var L = [], s = len / 2;
    for (var i = 0; i < n; i++) { var k = i + (seed || 0) * 977; L.push([cx + (rnd(k * 3) - 0.5) * w, cy + 0.52 * s * 0.6 + (rnd(k * 5) > 0.75 ? s * 0.5 : 0), cz + (rnd(k * 7) - 0.5) * d, (rnd(k) - 0.5) * 0.6, rnd(k + 1) * 6.28, (rnd(k + 2) - 0.5) * 0.6, s * 0.62, s * 0.62, s * 0.62, col]); }
    return L;
  }

  /* ================= WASHED PROCESS ================= */
  function washState(v, S) {
    var air = (S && S.x && S.x.air) || 22, r = v * Math.pow(1.07, air - 22) / 24;
    return { r: r, left: clamp(1 - r), ph: 5.6 - 1.6 * clamp(r / 2.2), over: r > 1.6, under: r < 0.6 };
  }
  H.item({
    id: 'washed', room: 'bean', e: '💧', n: '水洗处理法|Washed process',
    what: '水洗法（湿处理）先用去果皮机去掉果皮和果肉，再把带着黏膜的种子放进发酵池约 12–48 小时，让微生物把黏膜分解，然后在水槽里洗干净，最后晒到含水约 10–12 %。喝起来干净、明亮，酸质清楚。|The washed (wet) process strips the skin and pulp off with a pulper, leaves the sticky seeds in a fermentation tank for about 12–48 hours so microbes loosen the mucilage, washes them clean in a channel and dries them to about 10–12 % moisture. The cup is clean and bright, with clear acidity.',
    how: '黏膜是一层又甜又滑的果胶，光用水冲不掉。在发酵池里，天然的酵母和细菌吃掉黏膜里的糖和果胶，让它变松；用手搓豆子，会从滑滑的变成粗粗的“像沙砾”，就可以洗了。天气越热发酵越快。洗的时候在长水槽里推动豆子：重的好豆沉在下面，轻的坏豆和残渣浮起来被捞走。因为果肉很早就去掉，种子吸收的水果味少，所以更能尝到产地和品种本身的味道。缺点是要用很多水，废水也要处理。|The mucilage is a sweet, slippery layer of pectin that water alone cannot rinse off. In the tank, wild yeasts and bacteria eat its sugars and pectin and loosen it; rubbed in the hand, the beans go from slimy to gritty, "like gravel", and then they are ready to wash. The warmer the weather, the faster this goes. In the long channel the beans are pushed along: heavy good beans sink, while light defective beans and bits float and are skimmed off. Because the fruit comes off early, little fruit flavour reaches the seed, so the cup shows more of the origin and variety itself. The downside is that it uses a lot of water, and the waste water must be treated.',
    nums: [['发酵|Fermentation', '约 12–48 小时|about 12–48 hours'], ['晾晒|Drying', '约 1–3 周，到含水 10–12 %|about 1–3 weeks, to 10–12 % moisture'], ['用水|Water use', '较多，新设备可减少|High; newer equipment uses less'], ['味道|Cup', '干净、明亮、酸质清楚|Clean, bright, clear acidity']],
    gear: '去果皮机、发酵池、洗涤水槽、高架晾晒床、含水率计|Pulper, fermentation tank, washing channel, raised drying beds, moisture meter',
    method: [
      '采摘成熟的红果，最好当天就处理。|Pick ripe red cherries and process them the same day.',
      '倒进水里，捞走浮起的果子和杂物，再送进去果皮机。|Tip them into water, skim off floaters and debris, then feed the pulper.',
      '带黏膜的种子放进发酵池约 12–48 小时，常常用手搓一搓检查。|Leave the sticky seeds in the tank for about 12–48 hours, rubbing a handful often to check.',
      '搓起来不滑、像沙砾时，放进水槽冲洗、推动，捞掉浮豆。|When they feel gritty, not slimy, wash them along the channel and skim off floaters.',
      '在高架床上晒约 1–3 周，常翻动，到含水约 10–12 %，再带着羊皮纸层存放休息。|Dry on raised beds for about 1–3 weeks, turning often, to about 10–12 % moisture, then rest them in their parchment.'
    ],
    fixes: [['豆子还滑、洗不干净|Beans still slimy', '发酵不够；再等几小时，天冷要更久。|Not fermented enough: wait a few more hours, longer in cool weather.'], ['有醋味、洋葱味|Vinegar or onion notes', '发酵过头；缩短时间，池子保持干净、凉快。|Over-fermented: shorten the time and keep tanks clean and cool.'], ['味道不均匀|Uneven flavour', '晾晒时铺薄一点、多翻动。|Spread thinner and turn more often while drying.']],
    year: 1850, place: ['危地马拉安提瓜|Antigua, Guatemala', 14.56, -90.73],
    hist: '一般认为水洗法在 18 世纪的殖民地种植园就有人用。到 19 世纪中期左右，它在中美洲的咖啡园普及开来，例如危地马拉安提瓜附近的庄园，水洗咖啡也成了“干净、明亮”的代表。|The washed process is generally thought to have been used on colonial plantations in the 1700s. By around the mid-1800s it had spread across Central American farms, such as those around Antigua, Guatemala, and washed coffee became the model of a "clean, bright" cup.',
    facts: ['在水槽里沉下去的豆比较密实；浮起来的常常是没熟或有虫的。|Beans that sink in the channel are denser; floaters are often unripe or insect-damaged.', '农民常靠手感判断发酵够不够：豆子从滑变成粗糙。|Farmers often judge fermentation by feel: the beans turn from slimy to gritty.', '有些产区发酵、洗净后再浸泡一次，常被称为“双重发酵”。|Some regions ferment, wash and then soak again, often called "double fermentation".'],
    safety: '去果皮机的滚筒在转，手绝对不能伸进料斗。发酵池边地面湿滑。发酵废水很酸，不能直接排进河里。|The pulper drum turns: never reach into the hopper. Tank edges are slippery. Fermentation waste water is acidic and must never go straight into rivers.',
    quiz: [
      ['发酵池的作用是什么？|What is the fermentation tank for?', ['让微生物分解黏膜，方便洗掉|Letting microbes loosen the mucilage so it washes off', '给豆子染色|Dyeing the beans', '去掉咖啡因|Removing caffeine'], 0, '黏膜是果胶，水冲不掉，要先发酵变松。|Mucilage is pectin; it must be loosened before water can remove it.'],
      ['水洗咖啡通常是什么味道？|How does washed coffee usually taste?', ['干净、明亮|Clean and bright', '很重的酒味|Heavy and boozy', '泥土味很重|Very earthy'], 0, '果肉很早去掉，水果味进入种子少。|The fruit comes off early, so little fruit flavour reaches the seed.'],
      ['最后要晒到含水约多少？|About what moisture do the beans dry to?', ['约 10–12 %|About 10–12 %', '约 50 %|About 50 %', '0 %|0 %'], 0, '太湿会发霉，太干会变脆、失去味道。|Too wet goes mouldy; too dry turns brittle and flat.']
    ],
    wiki: ['Coffee processing', '咖啡豆'], media: 'washed coffee fermentation tank washing channel',
    ctrl: { n: '发酵时间|Fermentation time', min: 6, max: 72, step: 6, val: 24, unit: 'h' },
    more: [{ id: 'air', e: '🌡️', n: '气温|Air temperature', min: 14, max: 32, step: 1, val: 22, unit: '°C' }],
    out: function (v, S) {
      var w = washState(v, S);
      return [['黏膜还剩|Mucilage left', Math.round(w.left * 100) + ' %'],
        ['状态|State', w.under ? '还滑，不能洗|Still slimy, not ready' : w.over ? (w.r > 2.2 ? '发酵过头 ✗|Over-fermented ✗' : '有点过|A little over') : '像沙砾，可以洗 ✓|Gritty, ready to wash ✓'],
        ['发酵水 pH（约）|Tank pH (about)', w.ph.toFixed(1)],
        ['杯中|In the cup', w.under ? '可能不均匀、有黏膜味|May be uneven, a little muddy' : w.over ? (w.r > 2.2 ? '醋、洋葱、发酸|Vinegar, onion, sour' : '更酸、像酒|Sharper, a little winey') : '干净、明亮、柑橘和花|Clean and bright: citrus, flowers']];
    },
    chain: ['果实|Cherries', '去皮|Pulping', '发酵|Fermenting', '清洗|Washing', '晾晒|Drying'],
    view: { cam: [2.4, 3.3, 6.9], at: [0, 1.1, 0.1] }, powerAt: 1, bg: '#d7e6ef',
    steps: [
      { c: '当天摘的熟红果倒进去果皮机上面的料斗。|Ripe red cherries picked that day are tipped into the pulper\'s hopper.', chain: 0, cam: [0.7, 2.8, 2.5], at: [-0.95, 1.65, -1.0], d: 6 },
      { c: 'X 光：带凸点的滚筒把果子压在挡板上：果皮和果肉从左边槽掉出（红），滑滑的种子从前面的槽滑进发酵池（黄白）。|X-ray: the knobbed drum squeezes the cherries against a plate: skin and pulp drop out of the left chute (red), and the slippery seeds slide down the front chute into the tank (cream).', chain: 1, xray: true, cam: [0.55, 2.05, 2.5], at: [-0.7, 1.15, -0.75], d: 7 },
      { c: 'X 光：种子泡在发酵池约 12–48 小时（拖动滑块），酵母和细菌（圆点和小棒，示意）吃掉黄色的黏膜，冒出小气泡，水变酸。圆镜里看一颗种子的黏膜越来越薄。|X-ray: the seeds sit in the tank for about 12–48 hours (drag the slider) while yeasts and bacteria (dots and rods, an illustration) eat the yellow mucilage, giving off small bubbles and souring the water. The lens shows one seed\'s mucilage getting thinner.', chain: 2, xray: true, cam: [0.95, 2.2, 3.05], at: [0.55, 1.25, -0.6], d: 8 },
      { c: '黏膜搓起来像沙砾，就放进长水槽冲洗：沉在下面的好豆被推着走，浮起来的轻豆和渣被网捞走。|When the mucilage feels gritty, the beans are washed along a long channel: good beans sink and are pushed along, while light floaters and bits are netted off.', chain: 3, cam: [0.55, 2.3, 2.45], at: [0.1, 0.5, 0.55], d: 7 },
      { c: '带着羊皮纸层的豆子在高架床上晒约 1–3 周，常翻动，含水从约 50 % 降到约 10–12 %。杯中干净、明亮，像柑橘和花（示意）。|Beans in parchment dry on raised beds for about 1–3 weeks, turned often, from about 50 % moisture down to about 10–12 %. The cup is clean and bright, like citrus and flowers (illustration).', chain: 4, cam: [0.45, 1.95, 4.5], at: [0.3, 0.7, 1.65], d: 8 }
    ],
    sound: 'water', loud: function (S) { return S.step === 1 ? 0.55 : S.step === 3 ? 0.8 : 0.25; },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { ground: '#a99d82', paint: '#efe4cf', wall: -3.2 });
      var conc = M.matte('#c3bcb0'), steel = M.steel();
      /* ----- pulper (back left) ----- */
      var PU = [-0.95, 0, -1.0];
      var pu = pulper(K, PU, [0.95, 0.92, 0.42]);
      inst(K, sphereGeo(12), M.gloss('#ffffff', { own: true }), (function () { var L = []; for (var i = 0; i < 40; i++) { var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.3; L.push([Math.cos(a) * q, 2.06 + rnd(i + 2) * 0.08, Math.sin(a) * q, 0, 0, 0, 0.06, 0.068, 0.06, i % 6 ? '#b51f2a' : '#d03a2c']); } return L; })(), pu.g);
      var pile = heap(K, -0.98, 0.05, 0.36, 0.4, 0.0, 34, 0.05, ['#9e1b26', '#c65a2c', '#7d1622', '#d98b3b'], pu.g, 0.6);
      K.label('去果皮机|Pulper', [-0.95, 2.45, -1.0], { to: 1 });
      K.label('果皮和果肉|Skin and pulp', [-1.75, 0.55, -0.6], { from: 1, to: 1 });
      K.label('转动的滚筒|Turning drum', [-0.55, 1.55, -0.55], { xray: true, from: 1, to: 1 });
      /* basket tipping cherries in (step 0) */
      var bk = K.group([-0.95, 2.7, -1.0]);
      K.lathe([[0.001, 0], [0.22, 0.01], [0.3, 0.22], [0.31, 0.25]], M.wood('#b08a55'), [0, 0, 0], { p: bk });
      var fallC = K.particles(40, '#b51f2a', 0.11, function (i, v, S2) {
        if (S2.step > 1) return false;
        var u = H.frac(S2.t * (S2.step === 0 ? 1.1 : 0.9) + rnd(i));
        if (S2.step === 0) { v.set(-0.95 + 0.25 + (rnd(i + 1) - 0.5) * 0.18, 2.75 - u * 0.65, -1.0 + (rnd(i + 2) - 0.5) * 0.2); return; }
        v.set(-0.95 + (rnd(i + 1) - 0.5) * 0.2, 1.62 - u * 0.15, -1.0 + (rnd(i + 2) - 0.5) * 0.3);
      }, { o: 1 });
      /* skins out (left) and seeds out (front) while pulping */
      K.particles(36, '#a3202a', 0.075, function (i, v, S2) {
        if (S2.step !== 1) return false;
        var u = H.frac(S2.t * 0.8 + rnd(i)); v.set(-0.95 - 0.42 - u * 0.43, 1.14 - u * 0.68, -1.0 + (rnd(i + 3) - 0.5) * 0.15);
      }, { o: 1 });
      K.particles(40, '#efe0b0', 0.065, function (i, v, S2) {
        if (S2.step !== 1) return false;
        var u = H.frac(S2.t * 0.7 + rnd(i)); v.set(-0.95 + 0.05 + u * 0.9, 1.11 - u * 0.15, -1.0 + 0.34 + u * 0.08 + (rnd(i + 5) - 0.5) * 0.1);
      }, { o: 1 });
      /* ----- fermentation tank (back right) ----- */
      var TK = [0.55, 0, -0.62];
      var tk = tank(K, TK, 1.4, 0.88, 1.0, conc, '#d2c08e', { op: 0.55 });
      tk.set(0.62);
      var tb = inst(K, beanGeo('arabica'), M.gloss('#ffffff', { own: true, roughness: 0.25 }), beanRows(110, 0, 0.06, 0, 1.15, 0.78, 0.09, '#e8d49a', 1), tk.g);
      var bub = K.bubbles([TK[0], 0.12, TK[2]], 0.42, 0.55, function (S2) { return S2.step === 2 ? clamp(0.2 + wCur.r * 0.5) : S2.step === 3 ? 0.1 : 0; }, { n: 70, size: 0.06 });
      K.label('发酵池|Fermentation tank', [0.55, 1.05, -0.12], { from: 2, to: 2 });
      /* microbes in the tank (X-ray illustration) */
      var mic = K.particles(40, '#7b3fa6', 0.07, function (i, v, S2) {
        if (S2.step !== 2 || !S2.xray) return false;
        var a = rnd(i) * 6.28 + S2.t * 0.3 * (i % 2 ? 1 : -1);
        v.set(TK[0] + Math.cos(a) * 0.5 * rnd(i + 1), 0.15 + rnd(i + 2) * 0.12, TK[2] + Math.sin(a) * 0.36 * rnd(i + 3));
      }, { tex: 'spark', o: 1 });
      mic.material.depthTest = false; mic.renderOrder = 8;
      var hours = sign(K, [1.62, 0, -0.35], 0.62, 0.46, function (x, W, Hh, S2) {
        var w = wCur, h = S2.step === 2 ? Math.round(S2.v * S2.f) : S2.v;
        board(x, W, Hh, '#f7f0df', [['发酵 Fermenting', 0.18, 0.16], [h + ' h', 0.5, 0.36, '#2b5d34'], ['pH ' + (5.6 - (5.6 - w.ph) * (S2.step === 2 ? S2.f : 1)).toFixed(1), 0.84, 0.2, '#8a4a1c']]);
      }, { top: 1.25, ry: -0.35 });
      /* lens: one seed in the tank, its mucilage thinning */
      lens(K, [0.5, 1.95, -0.25], 0.46, function (x, W, Hh, S2) {
        var w = wCur, u = S2.step === 2 ? S2.f : 1, left = 1 - (1 - w.left) * u;
        var bgc = w.over ? 'rgba(236,226,170,1)' : '#e7f0ec';
        var L = section(x, W, Hh, { muc: Math.max(0.04, left), bg: bgc });
        for (var i = 0; i < 22; i++) {
          var a = rnd(i) * 6.28 + S2.t * (0.2 + rnd(i + 2) * 0.3), rr = 1 + (rnd(i + 4) - 0.5) * 0.25 * left + (left < 0.1 ? 0.18 : 0);
          var X = L.cx + Math.cos(a) * L.rm * rr, Y = L.cy + Math.sin(a) * L.rmy * rr;
          x.fillStyle = i % 3 ? '#7b3fa6' : '#2f8a5b';
          if (i % 3) { x.beginPath(); x.arc(X, Y, W * 0.016, 0, 7); x.fill(); } else { x.save(); x.translate(X, Y); x.rotate(a); x.fillRect(-W * 0.025, -W * 0.008, W * 0.05, W * 0.016); x.restore(); }
        }
        for (var j = 0; j < 8; j++) { var k = H.frac(S2.t * 0.4 + rnd(j)); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.beginPath(); x.arc(W * (0.15 + rnd(j + 9) * 0.7), Hh * (0.95 - k * 0.9), W * 0.014, 0, 7); x.stroke(); }
        tag(x, '黏膜 mucilage ' + Math.round(left * 100) + '%', W / 2, Hh * 0.1, W * 0.06, '#7a5a10');
        tag(x, '羊皮纸 parchment', W / 2, Hh * 0.82, W * 0.055, '#6b5a3a');
        tag(x, Math.round(S2.v * u) + ' h · pH ' + (5.6 - (5.6 - w.ph) * u).toFixed(1), W / 2, Hh * 0.92, W * 0.06, '#2b5d34');
      }, function (S2) { return S2.step === 2; }, { ry: -0.2 });
      K.label('黏膜变薄（示意）|Mucilage thinning (illustration)', [0.5, 2.5, -0.25], { from: 2, to: 2 });
      /* ----- washing channel (front) ----- */
      var CY = 0.46, CZ = 0.55;
      [-1.6, -0.5, 0.6, 1.6].forEach(function (x) { K.box(0.06, CY, 0.06, M.wood('#7a5532'), [x, CY / 2, CZ], { r: 0.01 }); });
      K.box(3.5, 0.04, 0.34, M.matte('#5f6b66'), [0.05, CY, CZ], { r: 0.01 });
      [-1, 1].forEach(function (s) { K.box(3.5, 0.1, 0.035, conc, [0.05, CY + 0.05, CZ + s * 0.17], { r: 0.01 }); });
      var chW = K.box(3.44, 0.02, 0.3, M.water(0.4), [0.05, CY + 0.065, CZ], { r: 0 }); chW.renderOrder = -1;
      K.rod([-1.7, 1.0, CZ], [-1.7, CY + 0.2, CZ], 0.04, M.rubber('#3b6ea5'));
      var spout = C.stream(K, [-1.7, CY + 0.2, CZ], [-1.6, CY + 0.1, CZ], '#8fd0ff', 0.03);
      K.wind([-1.6, CY + 0.085, CZ], [1, 0, 0], function (S2) { return S2.step === 3 ? 0.7 : 0; }, { n: 30, spread: 0.1, len: 3.2, color: '#e9f6ff', speed: 0.8 });
      K.particles(70, '#f0dc9c', 0.1, function (i, v, S2) {
        if (S2.step !== 3) return false;
        var u = H.frac(S2.t * 0.1 + rnd(i)); v.set(-1.55 + u * 3.25, CY + 0.05 + rnd(i + 1) * 0.015, CZ + (rnd(i + 2) - 0.5) * 0.24);
      }, { o: 1 });
      K.particles(14, '#8a5a2a', 0.1, function (i, v, S2) {
        if (S2.step !== 3) return false;
        var u = H.frac(S2.t * 0.13 + rnd(i + 30)), x = -1.55 + u * 1.9;
        if (x > 0.32) return false;
        v.set(x, CY + 0.09, CZ + (rnd(i + 2) - 0.5) * 0.22);
      }, { o: 1 });
      var net = K.group([0.4, CY + 0.1, CZ]);
      K.torus(0.15, 0.012, M.iron(), [0, 0, 0], { p: net, ry: Math.PI / 2 });
      K.dome(0.14, M.fabric('#e8e0cc', { own: true, transparent: true, opacity: 0.7 }), [0, 0, 0], { p: net, rz: Math.PI / 2 });
      K.rod([0, 0.13, 0], [0.25, 0.85, 0.3], 0.018, M.wood('#8a6238'), { p: net });
      K.label('洗涤水槽|Washing channel', [-0.9, 0.95, CZ], { from: 3, to: 3 });
      K.label('捞走浮豆|Netting floaters', [0.4, 1.05, CZ + 0.1], { from: 3, to: 3 });
      /* ----- raised drying bed (front) ----- */
      var BED = [0.25, 0, 1.45];
      var rb = raisedBed(K, BED, 1.8, 0.72);
      var dbm = M.matte('#ffffff', { own: true });
      var dry = inst(K, beanGeo('arabica'), dbm, beanRows(150, 0, 0.64, 0, 1.68, 0.62, 0.1, '#ffffff', 3), rb);
      var moist = sign(K, [1.05, 0, 2.1], 0.56, 0.44, function (x, W, Hh, S2) {
        var m = S2.step === 4 ? Math.round(50 - 39 * S2.f) : S2.step > 4 ? 11 : 50;
        board(x, W, Hh, '#f7f0df', [['含水 Moisture', 0.18, 0.15], [m + ' %', 0.52, 0.38, m <= 12 ? '#2b5d34' : '#8a4a1c'], [m <= 12 ? '✓ 10–12 %' : '→ 10–12 %', 0.85, 0.18]]);
      }, { top: 1.15, ry: -0.4 });
      K.label('高架晾晒床|Raised drying bed', [0.0, 1.0, 1.45], { from: 4 });
      var sun = K.glow([-1.6, 3.5, -1.6], '#ffd27a', 1.4);
      var res = K.group([-0.45, 0, 2.15]);
      var cup = C.cup(K, [0, 0, 0], 0.22, 0.3, { p: res });
      cup.mat.color.set('#4a2410'); cup.topMat.color.set('#6b3a18');
      var fl = flavours(K, [-0.45, 0, 2.15], ['citrus', 'flower', 'berry', 'caramel', 'grain', 'nut', 'grape', 'wood'], 0.4);
      K.label('干净、明亮（示意）|Clean, bright (illustration)', [-0.45, 0.75, 2.25], { from: 4 });
      var wCur = washState(24, S), ang = 0, wetC = new T.Color('#d9c07e'), dryC = new T.Color('#efe3c5'), lastD = -1;
      K.on(function () {
        wCur = washState(S.v, S);
        ang += S.dt * (S.step === 1 ? 7 : 0);
        pu.drum.rotation.z = -ang; pu.pulley.rotation.z = -ang;
        bk.visible = S.step === 0; bk.rotation.z = -0.5 - Math.sin(S.f * 3.14) * 0.3; bk.position.x = -0.95 + 0.15;
        /* tank water clouds and yellows as it ferments; beans go from glossy to matte */
        var u = S.step === 2 ? S.f : S.step > 2 ? 1 : 0, r = Math.min(2.5, wCur.r) * u;
        tk.water.material.color.setRGB(0.55 + r * 0.1, 0.72 - r * 0.04, 0.82 - r * 0.2);
        tk.water.material.opacity = 0.45 + clamp(r / 2.5) * 0.35;
        tb.material.roughness = 0.2 + clamp(r) * 0.6;
        tk.g.visible = S.step >= 1; tb.visible = S.step >= 1;
        spout.set(S.step === 3 ? 1 : 0); chW.visible = S.step >= 3;
        net.visible = S.step === 3; net.rotation.x = Math.sin(S.t * 1.5) * 0.15;
        /* drying beans: from wet gold to pale parchment */
        var d = S.step === 4 ? S.f : S.step > 4 ? 1 : 0;
        if (Math.abs(d - lastD) > 0.02) { lastD = d; dbm.color.copy(wetC).lerp(dryC, d); }
        rb.visible = S.step >= 4; moist.visible = S.step >= 4; res.visible = fl.g.visible = S.step === 4;
        sun.material.opacity = S.step === 4 ? 0.9 : 0.3;
        cup.fill(0.82, 0.003, S.t);
        fl.show(wCur.over ? ['citrus', 'grape', 'wood'] : wCur.under ? ['grain', 'nut', 'citrus'] : ['citrus', 'flower', 'berry']);
      });
    }
  });

  /* ================= NATURAL PROCESS ================= */
  function natState(v, S) {
    var th = (S && S.x && S.x.layer) || 4;
    var days = Math.round(clamp(12 + th * 1.6 - v * 0.6, 12, 35));
    var un = clamp((th - 3) / 7) * 0.55 + clamp((4 - v) / 4) * 0.55;
    var risk = clamp((th - 4) / 6 * 0.65 + (3 - v) / 3 * 0.65);
    return { th: th, days: days, un: clamp(un), risk: risk };
  }
  var NAT_RAMP = ['#b81f2a', '#7a1a2c', '#55202a', '#46241a', '#35231b'].map(function (c) { return new T.Color(c); });
  function natCol(t, out) { t = clamp(t) * (NAT_RAMP.length - 1); var i = Math.min(NAT_RAMP.length - 2, Math.floor(t)); return out.copy(NAT_RAMP[i]).lerp(NAT_RAMP[i + 1], t - i); }
  H.item({
    id: 'natural', room: 'bean', e: '☀️', n: '日晒处理法|Natural (dry) process',
    what: '日晒法（自然处理、干处理）把整颗咖啡果直接铺在高架床或晒场上，晒约 2–4 周，常常翻动；干透以后，再把干果壳和羊皮纸层一起磨掉。种子在果实里慢慢变干，吸收了果肉的味道，所以喝起来果味重、口感厚。|The natural (dry) process spreads whole cherries on raised beds or patios to dry for about 2–4 weeks, turned often; once dry, the shrivelled husk and parchment are milled off together. The seeds dry slowly inside the fruit and take on its flavour, so the cup is fruity and heavy-bodied.',
    how: '刚摘的果子含水约 60 %，要晒到约 10–12 %。太阳和风把水带走，同时果肉里的糖被果子里的酵母和细菌慢慢发酵，产生水果、莓果、酒香的味道并进入种子。所以要铺薄、经常翻：铺太厚或不翻，下面的果子又湿又热，会发酵过头甚至发霉，味道变成酒精、醋和霉味。晚上和下雨时要盖起来。这是最古老、用水最少的方法，在埃塞俄比亚、也门和巴西很常见。|Fresh cherries hold about 60 % water and must dry to about 10–12 %. Sun and wind carry the water away while yeasts and bacteria in the fruit slowly ferment its sugars, making fruity, berry and winey flavours that reach the seed. So the layer must be thin and turned often: too thick or left alone, the cherries underneath stay damp and hot, over-ferment or even go mouldy, and the cup tastes of alcohol, vinegar and mould. They are covered at night and in rain. It is the oldest method and uses the least water, common in Ethiopia, Yemen and Brazil.',
    nums: [['晾晒时间|Drying time', '约 2–4 周|about 2–4 weeks'], ['含水|Moisture', '约 60 % → 10–12 %|about 60 % → 10–12 %'], ['翻动|Turning', '每天好几次|several times a day'], ['豆层|Layer', '薄，约 2–4 cm|thin, about 2–4 cm'], ['味道|Cup', '果味、莓果、口感厚|fruity, berry-like, heavy']],
    gear: '高架晾晒床或晒场、木耙、防雨布、含水率计、脱壳机|Raised beds or a patio, a wooden rake, rain covers, a moisture meter, a huller',
    method: [
      '只挑成熟的红果，先放进水里捞走浮果。|Pick only ripe red cherries and float off the light ones in water.',
      '在高架床上铺成薄薄一层，约 2–4 cm。|Spread them thinly on raised beds, about 2–4 cm deep.',
      '每天翻很多次，晚上和下雨时盖上，早上再打开。|Turn them many times a day; cover them at night and in rain, and uncover in the morning.',
      '约 2–4 周后，果子变深棕、摇起来沙沙响，含水约 10–12 %。|After about 2–4 weeks they turn dark brown, rattle when shaken and reach about 10–12 % moisture.',
      '放几周休息，再用脱壳机去掉干果壳，挑掉坏豆。|Rest them a few weeks, then hull off the dry husk and sort out defects.'
    ],
    fixes: [['有霉味、土味|Musty or mouldy taste', '铺太厚或翻太少；铺薄、多翻，晚上盖好。|Layer too thick or turned too little: spread thinner, turn more, cover at night.'], ['酒味、醋味太重|Too boozy or vinegary', '干得太慢、发酵过头；改善通风，铺薄一点。|Drying too slowly, over-fermenting: improve airflow and spread thinner.'], ['颜色不一，味道杂|Mixed colours, muddled taste', '果子成熟度不一样；采摘时只挑红果。|Mixed ripeness: pick only red cherries.']],
    year: 1450, place: ['埃塞俄比亚哈勒尔|Harar, Ethiopia', 9.31, 42.12],
    hist: '日晒是最古老的处理法。大约 15 世纪，也门和埃塞俄比亚开始喝咖啡时，人们就把整颗咖啡果直接晒干再去壳。埃塞俄比亚东部的哈勒尔至今以日晒咖啡出名。|Natural drying is the oldest way to process coffee. By about the 1400s, when coffee drinking began in Yemen and Ethiopia, people simply dried whole cherries in the sun and then hulled them. Harar in eastern Ethiopia is still famous for its natural coffee.',
    facts: ['晒干的咖啡果壳可以泡成一种果茶，叫 cascara。|Dried coffee cherry husks can be steeped into a fruity tea called cascara.', '干透的咖啡果摇一摇，里面的种子会沙沙响。|Shake a fully dried cherry and the seeds inside rattle.', '在巴西，有些果子会先在树上半干再采下来晒。|In Brazil some cherries are left to half-dry on the tree before being picked and dried.'],
    safety: '晒场很晒、很热，要戴帽子、多喝水。发霉的果子不能吃也不能用，霉菌可能产生毒素。|Drying yards are hot and sunny: wear a hat and drink water. Never eat or use mouldy cherries: some moulds make toxins.',
    quiz: [
      ['日晒法和水洗法最大的不同是什么？|What is the big difference from the washed process?', ['整颗果实带着果肉一起晒干|Whole cherries dry with the fruit still on', '要用很多水冲洗|It uses lots of washing water', '不需要晒干|There is no drying'], 0, '种子在果实里干，吸收了果味。|The seeds dry inside the fruit and take on its flavour.'],
      ['为什么要经常翻动？|Why turn the cherries often?', ['干得均匀，避免发霉和发酵过头|To dry evenly and avoid mould and over-fermentation', '让果子变红|To make them red', '为了好看|For looks'], 0, '不翻的话，下面的果子又湿又热。|Unturned, the bottom cherries stay damp and hot.'],
      ['日晒咖啡常见什么味道？|What does natural coffee often taste like?', ['果味、莓果、口感厚|Fruity, berry-like, heavy', '像清水|Like plain water', '只有咸味|Only salty'], 0, '果肉的糖发酵出水果和酒香。|Fermenting fruit sugars give fruity and winey notes.']
    ],
    wiki: ['Coffee processing', '咖啡豆'], media: 'natural process coffee cherries drying raised beds',
    ctrl: { n: '每天翻动|Turns per day', min: 0, max: 8, step: 1, val: 4, names: ['不翻|Never', '1 次|1×', '2 次|2×', '3 次|3×', '4 次|4×', '5 次|5×', '6 次|6×', '7 次|7×', '8 次|8×'] },
    more: [{ id: 'layer', e: '📏', n: '豆层厚度|Layer depth', min: 2, max: 10, step: 1, val: 4, unit: 'cm' }],
    out: function (v, S) {
      var n = natState(v, S);
      return [['晒到 10–12 %|Days to 10–12 %', '约 ' + n.days + ' 天|about ' + n.days + ' days'],
        ['干得均匀吗|Even drying', n.un < 0.3 ? '均匀 ✓|Even ✓' : n.un < 0.6 ? '有点不均匀|A little uneven' : '很不均匀|Very uneven'],
        ['发霉、过度发酵|Mould, over-ferment', n.risk < 0.2 ? '风险低 ✓|Low risk ✓' : n.risk < 0.5 ? '有一些风险|Some risk' : '风险高 ✗|High risk ✗'],
        ['杯中|In the cup', n.risk < 0.5 ? '水果、莓果、酒香，口感厚|Fruit, berries, a winey note, heavy body' : '酒精、醋、霉味|Boozy, vinegary, musty']];
    },
    chain: ['果实|Cherries', '铺开|Spreading', '晒和翻|Sun and turning', '慢慢发酵|Slow fermenting', '去壳|Hulling'],
    view: { cam: [2.2, 3.3, 6.6], at: [0, 0.9, 0.3] }, powerAt: 1, bg: '#d4e6f2',
    steps: [
      { c: '刚摘的整颗红果铺在高架床上，铺成薄薄一层。|Freshly picked whole red cherries are spread in a thin layer on a raised bed.', chain: 0, cam: [1.2, 2.1, 3.7], at: [0, 0.7, 0.25], d: 6 },
      { c: '太阳和风把水带走（蓝点），一天用耙子翻好几次；拖动滑块改翻动次数和豆层厚度。几天里果子从红变紫，再变深棕。|Sun and wind carry the water away (blue dots), and the cherries are raked over several times a day: use the sliders for turns and layer depth. Over the days they go from red to purple to dark brown.', chain: 1, cam: [1.4, 2.6, 4.5], at: [0, 0.9, 0.2], d: 8 },
      { c: 'X 光看一颗正在变干的果子：水往外走（蓝），果肉里的糖和水果味慢慢进入种子（橙，示意）。|X-ray of one drying cherry: water moves out (blue) while sugars and fruity flavours from the pulp move into the seeds (orange, an illustration).', chain: 2, xray: true, cam: [1.55, 2.0, 3.15], at: [0.6, 1.3, 0.8], d: 7 },
      { c: '铺太厚、翻太少，下面又湿又热，会发酵过头、长霉（白绿色斑点），还会招来果蝇。铺薄、勤翻，就干得均匀。|Too thick or too few turns and the bottom stays damp and hot: the cherries over-ferment, grow mould (white-green spots) and draw fruit flies. Thin layers turned often dry evenly.', chain: 3, cam: [0.45, 2.0, 3.6], at: [-0.25, 0.65, 0.65], d: 7 },
      { c: '约 2–4 周后，果子干到约 10–12 %，摇起来沙沙响；脱壳后露出绿色生豆。杯中：水果、莓果、酒香，口感厚（示意）。|After about 2–4 weeks the cherries reach about 10–12 % and rattle; hulled, they show the green beans. In the cup: fruit, berries, a winey note and a heavy body (illustration).', chain: 4, cam: [0.15, 2.0, 4.2], at: [0, 0.55, 1.3], d: 8 }
    ],
    sound: 'air', loud: function (S) { return S.step === 1 ? 0.35 : 0.12; },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { ground: '#c2ab80', house: false });
      [[-5, -12, 7, 3.4, '#7f9a6a'], [2.5, -13, 8, 4.2, '#6f8f5f'], [8, -11, 5, 2.6, '#86a070']].forEach(function (h) { K.ball(1, M.matte(h[4]), [h[0], 0, h[1]], { s: [h[2], h[3], 3], cast: false }); });
      var sp = []; for (var x = -6; x <= 6; x += 0.7) sp.push([x, 0, -5.2 + rnd(x * 3) * 0.3]);
      bushes(K, sp, '#2f5d30', 0.42);
      shadeTree(K, [-2.6, 0, -3.4], 2.8, 1.2, '#4f7d3c');
      /* a patio behind with an older batch, already dark */
      K.box(5.2, 0.05, 1.5, M.matte('#d2c9b9'), [0, 0.025, -1.75], { r: 0.01, cast: false });
      heap(K, 0, -1.75, 4.8, 1.3, 0.04, 320, 0.045, ['#4e1b22', '#5f1d2a', '#45241a', '#3a2219']);
      K.label('晒场上早几天的一批|An older batch on the patio', [-1.2, 0.45, -1.75], { from: 1, to: 1 });
      /* the raised bed with today's cherries */
      var BZ = 0.25, bed = raisedBed(K, [0, 0, BZ], 2.4, 1.0), N = 1300, RR = 0.036;
      var rows = [];
      for (var i = 0; i < N; i++) rows.push([(rnd(i * 3) - 0.5) * 2.28, 0, (rnd(i * 7) - 0.5) * 0.9, rnd(i) * 3, rnd(i + 1) * 3, 0, RR, RR * 1.1, RR, '#b81f2a']);
      var chm = inst(K, sphereGeo(10), M.gloss('#ffffff', { own: true }), rows, bed);
      var lastTh = -1, lastKey = '', cc = new T.Color(), yf = new Float32Array(N);
      function place(th) {
        var cnt = Math.round(N * clamp(th / 10, 0.3, 1));
        for (var i = 0; i < N; i++) {
          var y = 0.66 + RR + rnd(i * 11) * Math.max(0, th - 1) * 0.022;
          yf[i] = th > 1 ? (y - 0.66 - RR) / ((th - 1) * 0.022) : 1;
          dummy.position.set(rows[i][0], y, rows[i][2]); dummy.rotation.set(rows[i][3], rows[i][4], 0); dummy.scale.set(RR, RR * 1.1, RR); dummy.updateMatrix(); chm.setMatrixAt(i, dummy.matrix);
        }
        chm.count = cnt; chm.instanceMatrix.needsUpdate = true;
      }
      K.label('高架晾晒床|Raised drying bed', [-1.2, 1.0, BZ + 0.3], { to: 0 });
      /* rake */
      var rake = K.group([0, 0.75, BZ]);
      K.box(0.08, 0.07, 0.7, M.wood('#9a6b40'), [0, 0, 0], { p: rake, r: 0.02 });
      for (var t = 0; t < 7; t++) K.box(0.02, 0.08, 0.02, M.wood('#7a5532'), [0, -0.05, -0.27 + t * 0.09], { p: rake, r: 0.004 });
      K.rod([0, 0.02, 0], [0.75, 1.0, 0.55], 0.03, M.wood('#b08a55'), { p: rake });
      K.label('木耙翻动|Raking', rake, { from: 1, to: 1 });
      /* sun, heat and water leaving */
      var sun = K.glow([-1.7, 3.4, -1.2], '#ffd27a', 1.5);
      K.waves([0, 0.9, BZ], { axis: 'y', move: [0, 1.0, 0], r0: 0.4, r1: 1.6, color: '#ffb347', n: 3, when: function (S2) { return S2.step === 1; } });
      K.particles(46, '#6fbdf5', 0.09, function (i, v, S2) {
        if (S2.step !== 1) return false;
        if (i > 46 * (1 - S2.f * 0.7)) return false;
        var u = H.frac(S2.t * 0.35 + rnd(i)); v.set((rnd(i + 1) - 0.5) * 2.2, 0.8 + u * 1.2, BZ + (rnd(i + 2) - 0.5) * 0.8);
      }, { tex: 'drop', o: 0.9 });
      /* mould and flies when the layer is thick or unturned */
      var mould = K.particles(70, '#e3ecd2', 0.1, function (i, v, S2) {
        if (S2.step < 3 || i >= 70 * nCur.risk) return false;
        var j = (i * 37) % Math.max(1, chm.count);
        v.set(rows[j][0], 0.66 + RR * 2.2 + Math.max(0, nCur.th - 1) * 0.022, BZ + rows[j][2]);
      }, { o: 0.95 });
      var flies = K.particles(16, '#1d1d1d', 0.05, function (i, v, S2) {
        if (S2.step !== 3 || i >= 16 * nCur.risk) return false;
        var a = S2.t * (2 + rnd(i) * 2) + i;
        v.set(-0.6 + Math.cos(a) * 0.4 + (rnd(i + 3) - 0.5) * 1.2, 1.05 + Math.sin(a * 1.7) * 0.12, BZ + Math.sin(a) * 0.3);
      }, { o: 1 });
      K.label('霉斑（示意）|Mould spots (illustration)', [-0.6, 1.25, BZ + 0.3], { from: 3, to: 3 });
      /* a comparison tray, always too thick and never turned */
      var demo = K.group([-0.7, 0, 1.25]);
      K.box(0.5, 0.42, 0.42, M.wood('#a7794a'), [0, 0.21, 0], { p: demo, r: 0.03 });
      K.box(0.62, 0.05, 0.5, M.wood('#8a6238'), [0, 0.445, 0], { p: demo, r: 0.01 });
      [-1, 1].forEach(function (s2) { K.box(0.62, 0.12, 0.03, M.wood('#8a6238'), [0, 0.52, s2 * 0.24], { p: demo, r: 0.01 }); K.box(0.03, 0.12, 0.5, M.wood('#8a6238'), [s2 * 0.3, 0.52, 0], { p: demo, r: 0.01 }); });
      var dr = []; for (var di = 0; di < 150; di++) dr.push([(rnd(di * 3 + 5) - 0.5) * 0.52, 0.5 + rnd(di * 7 + 1) * 0.2, (rnd(di * 9 + 2) - 0.5) * 0.42, rnd(di) * 3, rnd(di + 1) * 3, 0, RR, RR * 1.1, RR, di % 4 ? '#5a1d24' : '#7a2a2a']);
      inst(K, sphereGeo(10), M.gloss('#ffffff', { own: true, roughness: 0.5 }), dr, demo);
      K.particles(50, '#f2f7e4', 0.15, function (i, v, S2) { if (S2.step !== 3) return false; var r2 = dr[(i * 7) % dr.length]; v.set(-0.7 + r2[0], 0.74, 1.25 + r2[2]); }, { o: 1 });
      K.particles(10, '#1d1d1d', 0.05, function (i, v, S2) { if (S2.step !== 3) return false; var a = S2.t * (2.5 + rnd(i) * 2) + i; v.set(-0.7 + Math.cos(a) * 0.3, 0.95 + Math.sin(a * 1.7) * 0.1, 1.25 + Math.sin(a) * 0.25); }, { o: 1 });
      K.label('太厚、不翻：发霉|Too thick, never turned: mould', [-0.7, 1.15, 1.3], { from: 3, to: 3 });
      var day = sign(K, [1.2, 0, -0.5], 0.62, 0.48, function (x, W, Hh, S2) {
        var n = nCur, d = S2.step < 1 ? 0 : S2.step === 1 ? Math.round(n.days * 0.55 * S2.f) : S2.step === 2 ? Math.round(n.days * 0.6) : S2.step === 3 ? Math.round(n.days * 0.75) : n.days;
        var m = Math.round(60 - 49 * clamp(d / n.days));
        board(x, W, Hh, '#f7f0df', [['第 ' + d + ' 天 · Day ' + d, 0.2, 0.17], [m + ' %', 0.52, 0.34, m <= 12 ? '#2b5d34' : '#8a4a1c'], [n.risk < 0.2 ? '✓ OK' : n.risk < 0.5 ? '⚠ 注意 Watch' : '✗ 霉 Mould', 0.84, 0.18, n.risk < 0.5 ? '#3b2a1c' : '#b02a2a']]);
      }, { top: 1.3, ry: -0.35 });
      /* X-ray: one drying cherry, big */
      var CA = [0.62, 1.32, 0.85], ch = cherry(K, CA, 0.42, 'arabica', { skin: '#5e1626', pulpCol: '#b5562e', cutCol: '#c46a3a', pulp: 0.8, el: 1.08 });
      var flowP = K.particles(48, '#ffffff', 0.13, function (i, v, S2) {
        if (S2.step !== 2) return false;
        var u = H.frac(S2.t * 0.35 + rnd(i)), a = rnd(i + 1) * 6.28, out = i % 2 === 0;
        var r = out ? 0.22 + u * 0.5 : 0.5 - u * 0.36;
        v.set(CA[0] + Math.cos(a) * r, CA[1] + Math.sin(a) * r * 1.05, CA[2] + 0.38);
      }, { tex: 'spark', o: 1 });
      flowP.material.depthTest = false; flowP.renderOrder = 9; flowP.material.vertexColors = true;
      var fc = new Float32Array(48 * 3); for (var q = 0; q < 48; q++) { cc.set(q % 2 === 0 ? '#3aa0ff' : '#ff8a2a'); fc[q * 3] = cc.r; fc[q * 3 + 1] = cc.g; fc[q * 3 + 2] = cc.b; }
      flowP.geometry.setAttribute('color', new T.BufferAttribute(fc, 3));
      cherryLabels(K, CA, 0.42);
      K.label('水往外（蓝）|Water out (blue)', [CA[0] + 0.55, CA[1] + 0.45, CA[2] + 0.2], { from: 2, to: 2 });
      K.label('糖和果味往里（橙）|Sugars in (orange)', [CA[0] - 0.55, CA[1] + 0.45, CA[2] + 0.2], { from: 2, to: 2 });
      /* step 4: a bowl of dried cherries being hulled, green beans and the cup */
      var bowl = K.group([-0.5, 0, 1.35]);
      K.lathe([[0.001, 0], [0.3, 0.02], [0.42, 0.16], [0.45, 0.24], [0.42, 0.24], [0.38, 0.16], [0.001, 0.05]], M.wood('#a77b50'), null, { p: bowl });
      var dl = []; for (var k = 0; k < 14; k++) dl.push([Math.cos(k * 2.4) * 0.25 * Math.sqrt((k + 1) / 14), 0.13 + (k % 3) * 0.03, Math.sin(k * 2.4) * 0.25 * Math.sqrt((k + 1) / 14), rnd(k) * 3, rnd(k + 1) * 3, 0, 0.065, 0.06, 0.07, k % 3 ? '#3a2219' : '#4a2a1c']);
      inst(K, shared('wrink', function () { var g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var vv = new T.Vector3().fromBufferAttribute(p, i), n = 1 + 0.12 * Math.sin(vv.x * 13) * Math.cos(vv.y * 11) + 0.06 * Math.sin(vv.z * 17); vv.multiplyScalar(n); p.setXYZ(i, vv.x, vv.y, vv.z); } g.computeVertexNormals(); return g; }), M.matte('#ffffff', { own: true }), dl, bowl);
      var gb = []; for (var b = 0; b < 9; b++) gb.push([-0.1 + (b % 3) * 0.13, 0.03, 0.38 + Math.floor(b / 3) * 0.1, 0, rnd(b) * 6, 0, 0.055, 0.055, 0.055]);
      inst(K, beanGeo('arabica'), M.matte('#a8b07a'), gb, bowl);
      K.label('干果壳和生豆|Dry husks and green beans', [-0.4, 0.55, 1.4], { from: 4 });
      var res = K.group([0.45, 0, 1.5]);
      var cup = C.cup(K, [0, 0, 0], 0.22, 0.3, { p: res });
      cup.mat.color.set('#3a1a0c'); cup.topMat.color.set('#5a2a12');
      var fl = flavours(K, [0.45, 0, 1.5], ['berry', 'tropical', 'plum', 'grape', 'smoke', 'earth'], 0.4);
      K.label('风味（示意）|Flavours (illustration)', [0.45, 0.75, 1.6], { from: 4 });
      var nCur = natState(4, S), ph = 0, cAng = 0;
      K.on(function () {
        nCur = natState(S.v, S);
        if (nCur.th !== lastTh) { lastTh = nCur.th; place(nCur.th); lastKey = ''; }
        var P = S.step === 0 ? 0 : S.step === 1 ? S.f * 0.55 : S.step === 2 ? 0.62 : S.step === 3 ? 0.75 : 1;
        var key = [P.toFixed(2), S.v, nCur.th].join();
        if (key !== lastKey) {
          lastKey = key;
          setCols(chm, rows, function (j, c) { var lag = nCur.un * (0.55 * (1 - yf[j]) + 0.35 * rnd(j * 13)); return natCol(P * (1 - lag) + (S.step >= 3 && nCur.risk > 0.4 && rnd(j * 5) < nCur.risk * 0.3 ? 0.12 : 0), c); });
        }
        ph += S.dt * (S.step === 1 ? S.v * 0.35 : 0);
        rake.visible = S.step === 1 && S.v > 0;
        rake.position.x = Math.sin(ph) * 0.95; rake.rotation.y = Math.cos(ph) * 0.15;
        sun.material.opacity = S.step === 1 || S.step === 4 ? 0.95 : 0.45;
        day.visible = S.step >= 1 && S.step !== 2;
        ch.g.visible = S.step === 2; cAng += S.dt * (S.step === 2 ? 0.6 : 0); ch.g.rotation.y = 0.35 + Math.sin(cAng) * 0.3;
        ch.g.scale.setScalar(1 - 0.12 * (S.step === 2 ? S.f : 0));
        bowl.visible = res.visible = fl.g.visible = S.step === 4; demo.visible = S.step === 3;
        cup.fill(0.82, 0.003, S.t);
        fl.show(nCur.risk >= 0.5 ? ['grape', 'smoke', 'earth'] : ['berry', 'tropical', 'plum']);
      });
    }
  });
  /* shared with c-bean3.js */
  H.BN = { inst: inst, sphereGeo: sphereGeo, beanGeo: beanGeo, bean: bean, cherry: cherry, heap: heap, setCols: setCols, raisedBed: raisedBed, sign: sign, board: board, lens: lens, section: section, tag: tag, tank: tank, beanRows: beanRows, flavours: flavours, shadeTree: shadeTree, bushes: bushes, ell: ell };
})();
