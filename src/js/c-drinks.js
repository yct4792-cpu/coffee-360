/* Coffee 360 — espresso drinks, milk drinks and coffees of the world (30 items).
   A parametric "drink builder" first: vessels with a real inner shape, liquid layers that fill as they are
   poured (by volume, so the share of each layer is honest), foam domes, ice, pour tools with streams,
   an X-ray side-view card that lists every layer with its millilitres and share, and a microscope lens. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd, ease = H.ease;

  /* ---------- small helpers ---------- */
  function lang() { try { return (document.body && document.body.dataset && document.body.dataset.lang) || 'both'; } catch (e) { return 'both'; } }
  function tx(s) { s = String(s); var i = s.indexOf('|'); if (i < 0) return s; var L = lang(); return L === 'zh' ? s.slice(0, i) : L === 'en' ? s.slice(i + 1) : s.slice(0, i) + ' ' + s.slice(i + 1); }
  function X(S, id, d) { var x = S && S.x; return x && x[id] != null ? x[id] : d; }
  function val(f, S) { return typeof f === 'function' ? f(S) : f; }
  var SHOT = 65; /* mg of caffeine in one single espresso shot: a rough guide, real shots are about 60–75 mg */
  function cafTxt(mg) { var n = Math.max(0, Math.round(mg / 5) * 5); return '约 ' + n + ' mg|about ' + n + ' mg'; }
  function mlTxt(v) { return Math.round(v) + ' ml'; }
  function ratioTxt(c, m) { if (m < 0.5) return '只有咖啡|Coffee only'; return '1 : ' + (m / Math.max(0.5, c)).toFixed(1); }
  function cmTxt(c) { return c < 0.05 ? '几乎没有|Almost none' : '约 ' + c.toFixed(1) + ' cm|about ' + c.toFixed(1) + ' cm'; }
  var L_TOTAL = '总量|Total', L_RATIO = '咖啡 : 奶|Coffee : milk', L_CAF = '咖啡因（粗估）|Caffeine (rough)', L_FOAM = '奶泡厚度|Foam depth';
  /* progress 0..1 of a window [step, f0, f1] */
  function prog1(at, S) { if (S.step > at[0]) return 1; if (S.step < at[0]) return 0; return clamp((S.f - at[1]) / Math.max(0.01, at[2] - at[1])); }
  /* at = [step, f0, f1] or a list of such windows, each with a 4th number = its share */
  function multi(at) { return at && Array.isArray(at[0]); }
  function prog(at, S) {
    if (!at) return 1;
    if (!multi(at)) return prog1(at, S);
    var s = 0; at.forEach(function (w) { s += (w[3] == null ? 1 / at.length : w[3]) * prog1(w, S); }); return s;
  }
  function active(at, S) { if (!at) return false; var ws = multi(at) ? at : [at]; for (var i = 0; i < ws.length; i++) if (S.step === ws[i][0] && S.f >= ws[i][1] && S.f <= ws[i][2]) return true; return false; }
  function winK(w, S) { if (S.step !== w[0]) return 0; var a = ease((S.f - (w[1] - 0.14)) / 0.12), b = ease((S.f - w[2] - 0.02) / 0.1); return a * (1 - b); }

  /* ---------- vessels: inner wall [[radius, y], ...] from the floor edge up to the rim (display units) ---------- */
  var VS = {
    demi: { in: [[0.3, 0.17], [0.43, 0.4], [0.53, 0.78], [0.57, 0.98]], th: 0.085, handle: [0.6, 0.19, 0.05], saucer: 0.98, ml: 75, cm: 6 },
    dcup: { in: [[0.34, 0.17], [0.5, 0.42], [0.62, 0.85], [0.66, 1.06]], th: 0.085, handle: [0.6, 0.21, 0.055], saucer: 1.1, ml: 110, cm: 6.5 },
    lcup: { in: [[0.3, 0.16], [0.44, 0.45], [0.5, 1.1], [0.52, 1.3]], th: 0.08, handle: [0.62, 0.23, 0.052], saucer: 0.98, ml: 130, cm: 8 },
    cup: { in: [[0.36, 0.16], [0.62, 0.45], [0.8, 0.85], [0.86, 1.05]], th: 0.07, handle: [0.58, 0.24, 0.06], saucer: 1.32, ml: 180, cm: 7 },
    fw: { in: [[0.42, 0.15], [0.62, 0.48], [0.72, 0.85], [0.74, 0.98]], th: 0.075, handle: [0.55, 0.22, 0.055], saucer: 1.2, ml: 160, cm: 6.5 },
    acup: { in: [[0.4, 0.16], [0.66, 0.48], [0.82, 1.0], [0.85, 1.14]], th: 0.07, handle: [0.6, 0.25, 0.06], saucer: 1.36, ml: 240, cm: 8 },
    mug: { in: [[0.56, 0.14], [0.58, 0.8], [0.6, 1.55]], th: 0.08, handle: [0.55, 0.33, 0.07], ml: 330, cm: 10 },
    bowl: { in: [[0.4, 0.2], [0.82, 0.52], [1.08, 0.92], [1.12, 1.02]], th: 0.07, ml: 400, cm: 7 },
    gib: { in: [[0.5, 0.24], [0.53, 0.6], [0.58, 1.14]], th: 0.045, glass: true, ml: 135, cm: 7 },
    picc: { in: [[0.4, 0.2], [0.44, 0.55], [0.5, 0.98]], th: 0.04, glass: true, ml: 90, cm: 6.5 },
    dwall: { in: [[0.42, 0.32], [0.5, 0.8], [0.58, 1.22]], th: 0.025, glass: true, dwall: true, ml: 150, cm: 8 },
    tall: { in: [[0.38, 0.3], [0.44, 1.4], [0.5, 2.3]], th: 0.04, glass: true, ml: 300, cm: 15 },
    tumb: { in: [[0.5, 0.22], [0.62, 2.0]], th: 0.045, glass: true, ml: 400, cm: 14 },
    rocks: { in: [[0.6, 0.3], [0.66, 1.25]], th: 0.05, glass: true, ml: 250, cm: 9 },
    gmug: { in: [[0.5, 0.22], [0.54, 1.6]], th: 0.045, glass: true, handle: [0.55, 0.34, 0.065], ml: 300, cm: 11 },
    irish: { in: [[0.3, 1.02], [0.5, 1.28], [0.6, 2.25]], th: 0.04, glass: true, stem: [0.55, 0.9], ml: 240, cm: 15 },
    coupe: { in: [[0.14, 0.7], [0.55, 0.82], [0.88, 1.1], [0.96, 1.25]], th: 0.04, glass: true, stem: [0.55, 0.6], ml: 200, cm: 10 },
    jarr: { in: [[0.4, 0.16], [0.5, 0.6], [0.56, 1.2], [0.6, 1.32]], th: 0.09, clay: true, handle: [0.6, 0.26, 0.07], ml: 250, cm: 10 },
    hk: { in: [[0.42, 0.32], [0.55, 0.9], [0.6, 1.2]], th: 0.14, handle: [0.62, 0.22, 0.08], saucer: 1.2, ml: 220, cm: 8 },
    kt: { in: [[0.38, 0.2], [0.55, 0.7], [0.64, 1.12]], th: 0.1, handle: [0.6, 0.22, 0.065], saucer: 1.18, ml: 200, cm: 7.5 },
    eggc: { in: [[0.34, 0.16], [0.42, 0.5], [0.48, 0.95]], th: 0.07, handle: [0.6, 0.2, 0.05], ml: 120, cm: 6 },
    high: { in: [[0.42, 0.26], [0.56, 2.5]], th: 0.04, glass: true, ml: 350, cm: 17 },
    wide: { in: [[0.56, 0.22], [0.68, 1.7]], th: 0.045, glass: true, ml: 330, cm: 12 },
    lbowl: { in: [[0.4, 0.18], [0.8, 0.6], [0.98, 1.05], [1.0, 1.12]], th: 0.07, handle: [0.6, 0.26, 0.06], saucer: 1.5, ml: 280, cm: 8 },
    ctum: { in: [[0.5, 0.16], [0.52, 0.6], [0.56, 1.5]], th: 0.08, ml: 250, cm: 10 }
  };

  var D = {};
  /* a vessel; o = {k: scale, col: ceramic colour, sau: saucer colour, hr: handle angle, band: rim band colour} */
  D.vessel = function (K, type, pos, o) {
    o = o || {};
    var M = K.m, sp = VS[type], k = o.k || 1, i;
    var inn = sp.in.map(function (p) { return [p[0] * k, p[1] * k]; }), th = sp.th * k, n = inn.length;
    var y0 = inn[0][1], y1 = inn[n - 1][1];
    function rad(y) {
      if (y <= y0) return inn[0][0];
      for (var j = 1; j < n; j++) if (y <= inn[j][1]) { var a = inn[j - 1], b = inn[j]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); }
      return inn[n - 1][0];
    }
    var g = K.group(pos), lift = 0;
    var glassM = M.glass('#f2fbff', 0.2);
    var mat = sp.glass ? glassM : sp.clay ? M.matte(o.col || '#b5653a', { roughness: 0.78 }) : M.ceramic(o.col || '#fbfaf6');
    if (sp.saucer) {
      var R = sp.saucer * k;
      K.lathe([[0.001, 0], [R * 0.55, 0.005], [R * 0.6, 0.035], [R * 0.66, 0.02], [R * 0.9, 0.04], [R, 0.085], [R * 0.97, 0.1], [R * 0.86, 0.065], [R * 0.6, 0.058], [0.001, 0.055]], o.sau ? M.ceramic(o.sau) : sp.glass ? M.ceramic('#fbfaf6') : mat, null, { p: g, seg: 56 });
      lift = 0.058;
    }
    var body = K.group([0, lift, 0], { p: g });
    var prof = [];
    if (sp.stem) {
      var fr = sp.stem[0] * k, st = sp.stem[1] * k;
      K.lathe([[0.001, 0], [fr, 0.0], [fr, 0.03], [fr * 0.55, 0.06], [0.09 * k, 0.12 * k], [0.06 * k, st * 0.55], [0.1 * k, st]], glassM, null, { p: body, seg: 40 });
      prof.push([0.08 * k, st], [inn[0][0] * 0.7 + th, y0 - th * 0.6]);
    } else prof.push([0.001, 0], [inn[0][0] * 0.82 + th, 0], [inn[0][0] + th, Math.min(0.05 * k, y0 * 0.4)]);
    for (i = 0; i < n; i++) prof.push([inn[i][0] + th, i === 0 ? Math.max(inn[0][1] * 0.8, prof[prof.length - 1][1] + 0.01) : inn[i][1]]);
    var Lp = inn[n - 1];
    prof.push([Lp[0] + th * 0.5, Lp[1] + th * 0.32]);
    for (i = n - 1; i >= 0; i--) prof.push([inn[i][0], inn[i][1]]);
    prof.push([0.001, y0]);
    var wall = K.lathe(prof, mat, null, { p: body, shell: !sp.glass, seg: 56 });
    if (sp.dwall) K.lathe([[0.001, 0], [inn[0][0] + 0.2 * k, 0.01], [inn[1][0] + 0.24 * k, y1 * 0.55], [Lp[0] + 0.12 * k, y1 * 0.92], [Lp[0] + th, y1]], glassM, null, { p: body, seg: 56 });
    if (o.band) K.torus(Lp[0] + th * 1.02, 0.022 * k, M.ceramic(o.band), [0, y1 - 0.07 * k, 0], { p: body, rx: Math.PI / 2, shell: true });
    if (sp.handle) {
      var hy = y0 + (y1 - y0) * sp.handle[0], R2 = sp.handle[1] * k, r2 = sp.handle[2] * k, xr = rad(hy) + th;
      var hg = K.group(null, { p: body }); hg.rotation.y = o.hr == null ? -0.5 : o.hr;
      K.torus(R2, r2, sp.glass ? M.glass('#f2fbff', 0.38) : mat, [xr + R2 * 0.3, hy, 0], { p: hg, arc: Math.PI * 1.25, rz: -Math.PI * 0.62, shell: !sp.glass });
    }
    /* volume table, so millilitres turn into heights with the real shape of the vessel */
    var N = 160, vt = new Float32Array(N + 1), acc = 0, dy = (y1 - y0) / N;
    for (i = 0; i < N; i++) { vt[i] = acc; var rr = rad(y0 + (i + 0.5) * dy) * 0.985; acc += Math.PI * rr * rr * dy; }
    vt[N] = acc;
    var mlPer = sp.ml / acc;
    function ml2y(ml) {
      var v = ml / mlPer;
      if (v <= 0) return y0; if (v >= acc) return y1;
      var lo = 0, hi = N;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (vt[mid] <= v) lo = mid; else hi = mid; }
      return y0 + (lo + (v - vt[lo]) / Math.max(1e-9, vt[lo + 1] - vt[lo])) * dy;
    }
    var maxR = 0; inn.forEach(function (p) { maxR = Math.max(maxR, p[0]); });
    return { g: g, body: body, wall: wall, inn: inn, rad: rad, y0: y0, y1: y1, th: th, k: k, sp: sp, ml: sp.ml, ml2y: ml2y, mlPer: mlPer,
      outR: maxR + th, rimR: Lp[0], top: y1 + lift + th * 0.3, lift: lift, x: pos[0], z: pos[2], by: pos[1] };
  };

  /* a flattened half-sphere cap with planar UVs, for liquid tops and foam domes */
  var capGeo = null;
  function getCap() {
    if (capGeo) return capGeo;
    capGeo = new T.SphereGeometry(1, 48, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    var p = capGeo.attributes.position, uv = capGeo.attributes.uv;
    for (var i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, 0.5 - p.getZ(i) * 0.5);
    capGeo.userData.shared = true;
    return capGeo;
  }

  /* ---------- canvas tops: crema, foam, dusting, shavings, marks ---------- */
  function topTex(x, W, o) {
    var c = W / 2, g, i;
    if (o.crema != null) {
      var d = o.crema;
      g = x.createRadialGradient(c, c, W * 0.04, c, c, W * 0.5);
      g.addColorStop(0, d > 0.6 ? '#a8693a' : '#dfa769'); g.addColorStop(0.65, d > 0.6 ? '#7d4522' : '#bd7a40'); g.addColorStop(1, '#6a3618');
      x.fillStyle = g; x.fillRect(0, 0, W, W);
      for (i = 0; i < 300; i++) { x.fillStyle = i % 3 ? 'rgba(95,48,18,.35)' : 'rgba(250,215,165,.35)'; x.beginPath(); x.ellipse(rnd(i) * W, rnd(i + 1) * W, 1 + rnd(i + 2) * 3, 0.6 + rnd(i + 3) * 1.4, rnd(i + 4) * 3, 0, 7); x.fill(); }
    } else {
      var base = o.base || '#fffaf1', edge = o.edge || '#efe2cd';
      g = x.createRadialGradient(c, c, W * 0.1, c, c, W * 0.5); g.addColorStop(0, base); g.addColorStop(0.8, base); g.addColorStop(1, edge);
      x.fillStyle = g; x.fillRect(0, 0, W, W);
      var bub = o.bubbles == null ? 0.4 : o.bubbles;
      for (i = 0; i < 160 * bub; i++) { x.strokeStyle = 'rgba(150,120,90,' + (0.12 + rnd(i) * 0.2) + ')'; x.lineWidth = 1; x.beginPath(); x.arc(rnd(i + 5) * W, rnd(i + 6) * W, 0.8 + rnd(i + 7) * (o.big ? 6 : 2.2), 0, 7); x.stroke(); }
    }
    if (o.dot) { /* a "mark" of foam: the macchiato */
      var r = W * 0.13 * o.dot;
      g = x.createRadialGradient(c, c, r * 0.4, c, c, r * 1.25); g.addColorStop(0, '#fffaf2'); g.addColorStop(0.75, '#f6ead6'); g.addColorStop(1, 'rgba(160,100,55,0)');
      x.fillStyle = g; x.beginPath(); x.arc(c, c, r * 1.25, 0, 7); x.fill();
    }
    if (o.ring) { x.strokeStyle = o.ring; x.lineWidth = W * 0.05; x.beginPath(); x.arc(c, c, W * 0.47, 0, 7); x.stroke(); }
    if (o.swirl) { for (i = 0; i < 7; i++) { x.strokeStyle = 'rgba(140,80,30,.28)'; x.lineWidth = 5; x.beginPath(); for (var a = 0; a < 6.3; a += 0.2) { var rr = W * (0.05 + i * 0.055) + Math.sin(a * 3 + i) * 6; x.lineTo(c + Math.cos(a + i) * rr, c + Math.sin(a + i) * rr); } x.stroke(); } }
    if (o.dust) { for (i = 0; i < 1400 * o.dust; i++) { var a2 = rnd(i + 11) * 6.28, q = Math.pow(rnd(i + 12), 0.7) * W * (o.dustR || 0.42); x.fillStyle = 'rgba(' + (o.dustCol || '92,52,28') + ',' + (0.35 + rnd(i + 13) * 0.5) + ')'; x.fillRect(c + Math.cos(a2) * q, c + Math.sin(a2) * q, 1.6 + rnd(i + 14) * 2.4, 1.6 + rnd(i + 15) * 2.4); } }
    if (o.shave) { for (i = 0; i < 26; i++) { x.strokeStyle = i % 3 ? '#3d2112' : '#6a3a1e'; x.lineWidth = 5 + rnd(i) * 4; x.beginPath(); var sx = c + (rnd(i + 1) - 0.5) * W * 0.6, sy = c + (rnd(i + 2) - 0.5) * W * 0.6; x.arc(sx, sy, 6 + rnd(i + 3) * 8, rnd(i + 4) * 6, rnd(i + 4) * 6 + 2.5); x.stroke(); } }
    if (o.drizzle) { x.strokeStyle = o.drizzle; x.lineWidth = 6; x.beginPath(); for (i = 0; i < 5; i++) { x.moveTo(W * 0.2, W * (0.25 + i * 0.12)); x.bezierCurveTo(W * 0.4, W * (0.2 + i * 0.12), W * 0.6, W * (0.32 + i * 0.12), W * 0.8, W * (0.25 + i * 0.12)); } x.stroke(); }
    if (o.flecks) { for (i = 0; i < 60 * o.flecks; i++) { x.fillStyle = 'rgba(245,238,220,.9)'; x.beginPath(); x.arc(rnd(i + 30) * W, rnd(i + 31) * W, 2 + rnd(i + 32) * 4, 0, 7); x.fill(); } }
  }

  /* ---------- pour tools. Spout faces -x; returns {g, tip, tilt, rest, content} ---------- */
  D.tool = function (K, kind, rest, o) {
    o = o || {};
    var M = K.m, g = K.group(rest), t = { g: g, kind: kind, tilt: 1.1, rest: H.V(rest), win: [], hideX: o.hideX !== false, hgt: 0.3 };
    var col = o.col || '#2a1408', steel = M.steel(), chrome = M.chrome(), cm;
    if (kind === 'shot') { /* small glass pitcher with a handle */
      K.lathe([[0.001, 0], [0.2, 0], [0.22, 0.04], [0.24, 0.42], [0.26, 0.46]], M.glass('#f4fbff', 0.3), null, { p: g });
      K.torus(0.12, 0.03, M.glass('#f4fbff', 0.45), [0.27, 0.25, 0], { p: g, arc: Math.PI * 1.2, rz: -Math.PI * 0.6 });
      cm = M.gloss(col, { own: true }); t.content = K.cyl(0.2, 0.19, 0.3, cm, [0, 0.2, 0], { p: g, cast: false }); t.cH = 0.3; t.cY = 0.05;
      t.tip = K.group([-0.27, 0.46, 0], { p: g }); t.tilt = 1.6; t.hgt = 0.15;
    } else if (kind === 'jug') { /* steel milk jug */
      var s = o.s || 1;
      K.lathe([[0.001, 0], [0.32 * s, 0], [0.35 * s, 0.04 * s], [0.37 * s, 0.4 * s], [0.32 * s, 0.72 * s], [0.33 * s, 0.78 * s]], steel, null, { p: g });
      K.extrude([[0, 0], [-0.2 * s, 0.1 * s], [-0.19 * s, 0.15 * s], [0, 0.1 * s]], 0.18 * s, steel, [-0.3 * s, 0.68 * s, 0], { p: g });
      K.tube([[0.35 * s, 0.68 * s, 0], [0.6 * s, 0.62 * s, 0], [0.62 * s, 0.25 * s, 0], [0.36 * s, 0.16 * s, 0]], 0.04 * s, steel, { p: g, seg: 30 });
      cm = M.matte(o.col || '#fbf6ec', { own: true }); t.content = K.cyl(0.33 * s, 0.33 * s, 0.4 * s, cm, [0, 0.25 * s, 0], { p: g, cast: false }); t.cH = 0.4 * s; t.cY = 0.05 * s;
      t.tip = K.group([-0.5 * s, 0.8 * s, 0], { p: g }); t.tilt = 1.05; t.hgt = 0.25;
    } else if (kind === 'kettle') { /* small gooseneck kettle */
      var km = o.mat || M.metal('#2b2d31', { roughness: 0.35 });
      K.lathe([[0.001, 0], [0.4, 0.01], [0.44, 0.06], [0.44, 0.46], [0.38, 0.56], [0.22, 0.62], [0.001, 0.63]], km, null, { p: g });
      K.cyl(0.08, 0.06, 0.08, M.wood('#6b4426'), [0, 0.67, 0], { p: g });
      K.tube([[-0.38, 0.12, 0], [-0.62, 0.18, 0], [-0.72, 0.45, 0], [-0.76, 0.7, 0], [-0.9, 0.78, 0]], 0.035, km, { p: g, seg: 50 });
      K.tube([[0.4, 0.5, 0], [0.62, 0.46, 0], [0.62, 0.2, 0], [0.42, 0.12, 0]], 0.045, M.wood('#6b4426'), { p: g, seg: 30 });
      t.tip = K.group([-0.92, 0.78, 0], { p: g }); t.tilt = 0.55; t.hgt = 0.35;
    } else if (kind === 'pot') { /* long-spout pot (kopi pot, coffee pot, tea pot) */
      var pm = o.mat || steel, ps = o.s || 1;
      K.lathe([[0.001, 0], [0.36 * ps, 0], [0.4 * ps, 0.08 * ps], [0.4 * ps, 0.6 * ps], [0.32 * ps, 0.78 * ps], [0.3 * ps, 0.82 * ps]], pm, null, { p: g });
      K.tube([[-0.34 * ps, 0.12 * ps, 0], [-0.55 * ps, 0.3 * ps, 0], [-0.7 * ps, 0.7 * ps, 0], [-0.8 * ps, 0.86 * ps, 0]], 0.04 * ps, pm, { p: g, seg: 40 });
      K.tube([[0.4 * ps, 0.65 * ps, 0], [0.62 * ps, 0.6 * ps, 0], [0.62 * ps, 0.22 * ps, 0], [0.4 * ps, 0.15 * ps, 0]], 0.045 * ps, o.hmat || M.black(), { p: g, seg: 30 });
      if (o.lid !== false) K.dome(0.3 * ps, pm, [0, 0.8 * ps, 0], { p: g, s: [1, 0.35, 1] });
      t.tip = K.group([-0.82 * ps, 0.88 * ps, 0], { p: g }); t.tilt = 0.75; t.hgt = 0.35;
    } else if (kind === 'bottle') { /* bottle: amber glass, sauce bottle... */
      var bm = o.mat || M.glass(o.glass || '#b8742a', 0.55), bs = o.s || 1;
      K.lathe([[0.001, 0], [0.22 * bs, 0], [0.24 * bs, 0.05 * bs], [0.24 * bs, 0.62 * bs], [0.12 * bs, 0.8 * bs], [0.07 * bs, 0.86 * bs], [0.07 * bs, 1.08 * bs], [0.08 * bs, 1.12 * bs]], bm, null, { p: g });
      if (o.label) K.cyl(0.245 * bs, 0.245 * bs, 0.28 * bs, M.matte(o.label), [0, 0.34 * bs, 0], { p: g, open: true });
      if (o.inner) { cm = M.gloss(o.inner, { own: true }); t.content = K.cyl(0.21 * bs, 0.21 * bs, 0.55 * bs, cm, [0, 0.3 * bs, 0], { p: g, cast: false }); t.cH = 0.55 * bs; t.cY = 0.03 * bs; }
      t.tip = K.group([-0.03 * bs, 1.13 * bs, 0], { p: g }); t.tilt = 2.0; t.hgt = 0.3;
    } else if (kind === 'can') { /* open tin (condensed milk) */
      K.cyl(0.26, 0.26, 0.5, M.metal('#c9ced6'), [0, 0.25, 0], { p: g, open: true });
      K.cyl(0.262, 0.262, 0.32, M.matte(o.label || '#2f6db3'), [0, 0.25, 0], { p: g, open: true });
      K.cyl(0.25, 0.25, 0.02, M.metal('#c9ced6'), [0, 0.01, 0], { p: g });
      K.torus(0.26, 0.015, M.metal('#dfe3e8'), [0, 0.5, 0], { p: g, rx: Math.PI / 2 });
      cm = M.gloss(o.col || '#f3e2bd', { own: true }); t.content = K.cyl(0.24, 0.24, 0.4, cm, [0, 0.25, 0], { p: g, cast: false }); t.cH = 0.4; t.cY = 0.03;
      t.tip = K.group([-0.27, 0.5, 0], { p: g }); t.tilt = 1.75; t.hgt = 0.2;
    } else if (kind === 'carton') { /* gable-top carton (plant milk, half-and-half) */
      var cc = o.box || '#e8e2d2';
      K.box(0.5, 0.9, 0.5, M.matte(cc), [0, 0.45, 0], { p: g, r: 0.02 });
      K.extrude([[-0.25, 0], [0.25, 0], [0, 0.22]], 0.5, M.matte(cc), [0, 0.9, 0], { p: g, ry: 0, bevel: 0.005 });
      K.box(0.04, 0.08, 0.5, M.matte(cc), [0, 1.14, 0], { p: g, r: 0.005 });
      K.cyl(0.07, 0.07, 0.08, M.plastic(o.cap || '#3b7a52'), [-0.13, 1.02, 0], { p: g, rz: 0.85 });
      if (o.stripe) K.box(0.505, 0.22, 0.505, M.matte(o.stripe), [0, 0.5, 0], { p: g, r: 0.01 });
      t.tip = K.group([-0.18, 1.07, 0], { p: g }); t.tilt = 1.65; t.hgt = 0.2;
    } else if (kind === 'spoon') { /* a spoon carrying foam, cream or whipped coffee */
      var sm2 = M.chrome();
      K.ball(0.13, sm2, [0, 0, 0], { p: g, s: [1.25, 0.35, 0.9] });
      K.rod([0.13, 0.02, 0], [0.75, 0.16, 0], 0.025, sm2, { p: g });
      cm = M.matte(o.col || '#fffaf0', { own: true }); t.content = K.ball(0.13, cm, [0, 0.06, 0], { p: g, s: [1.1, 0.75, 0.85], cast: false }); t.blob = true;
      t.tip = K.group([-0.12, 0.02, 0], { p: g }); t.tilt = 1.1; t.hgt = 0.18; t.drop = !o.stream;
    } else if (kind === 'moka') { /* stovetop moka pot */
      var am = M.metal('#c3c7cc', { roughness: 0.4 });
      K.cyl(0.3, 0.34, 0.55, am, [0, 0.28, 0], { p: g, seg: 8 });
      K.cyl(0.36, 0.36, 0.08, am, [0, 0.58, 0], { p: g, seg: 8 });
      K.cyl(0.33, 0.27, 0.5, am, [0, 0.87, 0], { p: g, seg: 8 });
      K.cyl(0.25, 0.25, 0.06, am, [0, 1.15, 0], { p: g, seg: 8 });
      K.cyl(0.05, 0.05, 0.08, M.black(), [0, 1.21, 0], { p: g });
      K.extrude([[0, 0], [-0.16, 0.18], [-0.12, 0.22], [0, 0.1]], 0.12, am, [-0.3, 0.95, 0], { p: g });
      K.box(0.4, 0.09, 0.12, M.black(), [0.5, 0.85, 0], { p: g, rz: -0.5 });
      t.tip = K.group([-0.45, 1.16, 0], { p: g }); t.tilt = 1.0; t.hgt = 0.3;
    } else if (kind === 'shaker') { /* steel shaker */
      K.cyl(0.26, 0.22, 0.75, steel, [0, 0.38, 0], { p: g });
      K.cyl(0.27, 0.27, 0.06, chrome, [0, 0.78, 0], { p: g });
      cm = M.matte(o.col || '#b98a5a', { own: true }); t.content = K.cyl(0.24, 0.24, 0.5, cm, [0, 0.3, 0], { p: g, cast: false }); t.cH = 0.5; t.cY = 0.05;
      K.onlyXray(t.content);
      t.tip = K.group([-0.2, 0.82, 0], { p: g }); t.tilt = 1.9; t.hgt = 0.25;
    } else if (kind === 'ladle') { /* clay or steel ladle */
      var lm = o.mat || M.matte('#8a4a2a');
      K.lathe([[0.001, 0], [0.18, 0.03], [0.24, 0.12], [0.26, 0.2]], lm, null, { p: g });
      K.rod([0.24, 0.2, 0], [0.75, 0.75, 0], 0.035, M.wood('#6b4426'), { p: g });
      cm = M.gloss(o.col || '#3a1d0d', { own: true }); t.content = K.cyl(0.22, 0.17, 0.12, cm, [0, 0.12, 0], { p: g, cast: false }); t.cH = 0.12; t.cY = 0.06;
      t.tip = K.group([-0.26, 0.2, 0], { p: g }); t.tilt = 1.3; t.hgt = 0.2;
    }
    return t;
  };

  /* a compact espresso machine front: group head with two spouts over a drip tray */
  D.machine = function (K, pos, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), chrome = M.chrome(), steel = M.steel(), hy = o.hy || 1.8;
    var bodyM = o.body ? M.gloss(o.body) : steel;
    K.box(2.7, hy + 1.1, 1.0, bodyM, [0, (hy + 1.1) / 2, -1.1], { p: g, r: 0.08, shell: true });
    K.box(2.8, 0.1, 1.1, M.black(), [0, hy + 1.15, -1.1], { p: g, r: 0.03 });
    K.box(2.2, 0.08, 0.9, M.black(), [0, 0.04, -0.15], { p: g, r: 0.03 });
    K.box(1.5, 0.12, 0.95, steel, [0, 0.1, 0.1], { p: g, r: 0.03 });
    for (var s = 0; s < 8; s++) K.box(1.35, 0.02, 0.035, M.black(), [0, 0.165, -0.25 + s * 0.1], { p: g, r: 0 });
    K.box(0.6, 0.4, 0.5, chrome, [0, hy + 0.45, -0.5], { p: g, r: 0.06 });
    K.cyl(0.33, 0.37, 0.28, chrome, [0, hy + 0.32, -0.1], { p: g });
    K.cyl(0.33, 0.29, 0.17, chrome, [0, hy + 0.1, -0.1], { p: g });
    K.torus(0.34, 0.03, chrome, [0, hy + 0.18, -0.1], { p: g, rx: Math.PI / 2 });
    K.rod([0.25, hy + 0.12, 0.08], [0.75, hy + 0.06, 0.65], 0.065, M.wood('#4a2e1c'), { p: g });
    K.cyl(0.08, 0.07, 0.08, chrome, [0, hy - 0.02, -0.1], { p: g });
    var tips = [];
    [-0.09, 0.09].forEach(function (x) { K.cyl(0.032, 0.022, 0.12, chrome, [x, hy - 0.1, -0.1], { p: g }); tips.push(K.group([pos[0] + x * 0.7, pos[1] + hy - 0.16, pos[2] - 0.1])); });
    for (var b = 0; b < 3; b++) K.led([-0.9 + b * 0.22, hy + 0.7, -0.59], b === 2 ? '#ff9f1c' : '#46d17c', 0.04, { p: g }).set(true);
    return { g: g, tips: tips, fixed: true, win: [], cup: [pos[0], pos[1] + 0.165, pos[2] - 0.1] };
  };

  /* ---------- the drink: vessel + layers + tools + ice ----------
     spec = {v, pos, k, col, sau, hr, band, L:[layer...], ice:{n(S), at, s}, hideTools}
     layer = {n:'名|Name', c:colour, r:mixed colour in the real view, ml:number|fn(S), at:[step,f0,f1], kind:'liq'|'foam'|'cream',
              src:tool, sr:stream radius, tex:fn(ctx,W,S), key:fn(S), mound} — listed bottom to top. */
  D.make = function (K, S, spec) {
    var M = K.m, V = D.vessel(K, spec.v, spec.pos, spec);
    var bodyProf = [[0.001, V.y0]].concat(V.inn.map(function (p) { return [p[0] * 0.985, p[1]]; }));
    var wv = new T.Vector3(), tgt = new T.Vector3(), cA = new T.Color(), cB = new T.Color();
    var tools = [];
    var Ls = spec.L.map(function (d) {
      var ct = new T.Plane(new T.Vector3(0, -1, 0), 0), cb = new T.Plane(new T.Vector3(0, 1, 0), 0);
      var soft = d.kind === 'foam' || d.kind === 'cream';
      var mat = soft ? M.matte(d.c, { own: true, roughness: 0.9 }) : M.gloss(d.c, { own: true, roughness: 0.16, clearcoat: 0.3, envMapIntensity: 0.5 });
      mat.clippingPlanes = [ct, cb];
      var body = K.lathe(bodyProf, mat, null, { p: V.body, seg: 48, cast: false });
      body.material = mat; mat.side = T.DoubleSide;
      var capMat = soft ? M.matte(d.c, { own: true, roughness: 0.85 }) : M.gloss(d.c, { own: true, roughness: 0.12, clearcoat: 0.35, envMapIntensity: 0.5 });
      var cap = K.mesh(getCap(), capMat, null, { p: V.body, cast: false });
      var Lr = { d: d, mat: mat, capMat: capMat, body: body, cap: cap, ct: ct, cb: cb, p: 0, v: 0, full: 0, ya: V.y0, yb: V.y0, key: null, c0: new T.Color(d.c), c1: new T.Color(d.r || d.c) };
      if (d.tex) {
        var cv = document.createElement('canvas'); cv.width = cv.height = 256;
        Lr.ctx = cv.getContext('2d'); Lr.tex = new T.CanvasTexture(cv); Lr.tex.encoding = T.sRGBEncoding;
        capMat.map = Lr.tex; capMat.color.set('#ffffff'); capMat.needsUpdate = true;
      }
      var srcs = d.src ? (d.src.length ? d.src : [d.src]) : [];
      Lr.streams = [];
      srcs.forEach(function (src) {
        if (tools.indexOf(src) < 0) tools.push(src);
        if (d.at) (multi(d.at) ? d.at : [d.at]).forEach(function (w) { src.win.push(w); });
        (src.layers = src.layers || []).push(Lr);
        if (!src.drop) (src.tips || [src.tip]).forEach(function (tp) { var st = C.pour(K, d.sc || d.c); st.mat.opacity = 0.96; st.mat.transparent = false; st.mat.depthWrite = true; Lr.streams.push({ s: st, tip: tp, src: src }); });
      });
      return Lr;
    });
    /* place every moving tool so that, tilted, its tip ends just above the rim */
    tools.forEach(function (t) {
      if (t.fixed) return;
      var tl = t.tip.position, c = Math.cos(t.tilt), s = Math.sin(t.tilt);
      var ox = tl.x * c - tl.y * s, oy = tl.x * s + tl.y * c;
      t.pose = new T.Vector3(V.x + V.rimR * (t.off == null ? 0.2 : t.off) - ox, V.by + V.top + t.hgt - oy, V.z - tl.z);
    });
    /* ice cubes */
    var ice = null;
    if (spec.ice) {
      var sz = (spec.ice.s || 0.3) * V.k, cubes = [], im = M.glass('#eaf7ff', 0.55), per = spec.ice.per || 3;
      for (var j = 0; j < (spec.ice.max || 12); j++) {
        var lvl = Math.floor(j / per), yy = V.y0 + sz * 0.55 + lvl * sz * 0.92, ang = j * (6.283 / per) + lvl * 0.9, rr2 = Math.max(0, V.rad(yy) - sz * 0.62);
        var cube = K.box(sz, sz, sz, im, [0, yy, 0], { p: V.body, r: sz * 0.18, cast: false });
        cube.rotation.set(rnd(j) * 0.6, rnd(j + 1) * 3, rnd(j + 2) * 0.6);
        cubes.push({ m: cube, x: Math.cos(ang) * rr2, z: Math.sin(ang) * rr2, y: yy });
      }
      ice = { cubes: cubes, sz: sz, ml: sz * sz * sz * V.mlPer * 0.92, n: 0, top: V.y0 };
    }
    var B = { V: V, L: Ls, tools: tools, ice: ice, total: 0, topY: V.y0, dome: 0, iceMl: 0 };
    K.on(function () {
      V.body.getWorldPosition(wv); var wy = wv.y, i;
      /* ice first: how many cubes, where the pile ends */
      var iceMl = 0, iceTop = V.y0;
      if (ice) {
        var ip = prog(spec.ice.at, S), nIce = val(spec.ice.n, S) * ip, nv = Math.floor(nIce + 0.001);
        ice.cubes.forEach(function (cu, j) {
          var on = j < Math.ceil(nIce - 0.001); cu.m.visible = on; if (!on) return;
          var fall = j === nv && nIce - nv > 0.001 ? (1 - (nIce - nv)) * 1.3 : 0;
          cu.m.position.set(cu.x, cu.y + fall, cu.z);
          if (j < nv || fall < 0.5) iceTop = Math.max(iceTop, cu.y + ice.sz * 0.5);
        });
        iceMl = ice.ml * Math.min(nIce, ice.cubes.length); ice.n = nIce; ice.top = iceTop;
      }
      B.iceMl = iceMl;
      function lev(ml) {
        var y = V.ml2y(ml);
        if (iceMl > 0) { var f = clamp((y - V.y0) / Math.max(0.02, iceTop - V.y0)); y = V.ml2y(ml + iceMl * f); }
        return y;
      }
      var cum = 0, topI = -1;
      for (i = 0; i < Ls.length; i++) {
        var Lr = Ls[i], d = Lr.d;
        Lr.p = d.p ? d.p(S) : prog(d.at, S); Lr.full = Math.max(0, val(d.ml, S)); Lr.v = Lr.full * Lr.p;
        Lr.ya = lev(cum); cum += Lr.v; Lr.yb = lev(cum);
        if (Lr.v > 0.3) topI = i;
      }
      B.total = cum; B.topY = topI >= 0 ? Ls[topI].yb : V.y0;
      var excess = Math.max(0, cum + iceMl - V.ml);
      B.dome = clamp(excess / V.mlPer / (Math.PI * V.rimR * V.rimR * 0.5), 0, 0.6 * V.k);
      for (i = 0; i < Ls.length; i++) {
        var L2 = Ls[i], d2 = L2.d, on = L2.v > 0.3;
        L2.body.visible = L2.cap.visible = on;
        if (on) {
          L2.ct.constant = wy + L2.yb + 0.001; L2.cb.constant = -(wy + L2.ya);
          var r = V.rad(L2.yb) * 0.985, dome = i === topI ? B.dome + (d2.mound || 0) * V.k * L2.p : 0;
          L2.cap.position.y = L2.yb; L2.cap.scale.set(r, Math.max(0.002, dome), r);
          var mix = S.xray ? 0 : d2.mix ? d2.mix(S) : 1;
          cA.copy(L2.c0).lerp(L2.c1, mix);
          L2.mat.color.copy(cA); if (!L2.tex) L2.capMat.color.copy(cA);
          if (L2.tex) { var key = (d2.key ? d2.key(S) : '') + (S.xray ? 'x' : ''); if (key !== L2.key) { L2.key = key; d2.tex(L2.ctx, 256, S, S.xray); L2.tex.needsUpdate = true; } }
        }
      }
      /* tools move in, tilt, pour and go back */
      tools.forEach(function (t) {
        var k = 0; t.win.forEach(function (w) { k = Math.max(k, winK(w, S)); }); t.k = k;
        if (!t.fixed) {
          t.g.position.lerpVectors(t.rest, t.pose, k); t.g.position.y += Math.sin(k * Math.PI) * 0.3;
          t.g.rotation.z = t.tilt * ease((k - 0.45) / 0.55);
          t.g.visible = !(spec.hideTools !== false && t.hideX && S.xray && k < 0.02);
        }
        if (t.content && t.layers) {
          var used = 0; t.layers.forEach(function (Lx) { used += Lx.p; }); used /= t.layers.length;
          var left = Math.max(t.blob ? 0 : 0.06, 1 - used);
          if (t.blob) { t.content.visible = left > 0.02; t.content.scale.set(1.1 * left + 0.001, 0.75 * left + 0.001, 0.85 * left + 0.001); }
          else { t.content.scale.y = left; t.content.position.y = t.cY + t.cH * left / 2; }
        }
      });
      tgt.set(V.x, wy + B.topY + B.dome, V.z);
      Ls.forEach(function (Lr) {
        var on = active(Lr.d.at, S);
        Lr.streams.forEach(function (st, j) {
          var ok = on && (st.src.fixed || st.src.k > 0.9);
          if (st.src.fixed && Lr.streams.length > 1) tgt.x = V.x + (j ? 0.05 : -0.05) * V.k; else tgt.x = V.x;
          st.s.set(st.tip, tgt, ok ? 1 : 0, (Lr.d.sr || 0.03) * (Lr.d.srk ? Lr.d.srk(S) : 1));
        });
      });
    });
    return B;
  };

  /* ---------- the X-ray side-view card: a cut-away of the vessel with every layer, its millilitres and share ---------- */
  function lines(s) { s = String(s); var i = s.indexOf('|'); if (i < 0) return [s]; var L = lang(); return L === 'zh' ? [s.slice(0, i)] : L === 'en' ? [s.slice(i + 1)] : [s.slice(0, i), s.slice(i + 1)]; }
  function fit(x, str, px, wt, maxW) { x.font = wt + ' ' + px + 'px system-ui, sans-serif'; var w = x.measureText(str).width; if (w > maxW) x.font = wt + ' ' + Math.floor(px * maxW / w) + 'px system-ui, sans-serif'; }
  D.panel = function (K, S, B, pos, w, h, o) {
    o = o || {};
    var V = B.V;
    function topL() { var t = null; B.L.forEach(function (Lr) { if (Lr.v > 0.3) t = Lr; }); return t; }
    var m = K.screen(w, h, function (x, W, Hh) {
      x.clearRect(0, 0, W, Hh);
      x.fillStyle = 'rgba(255,253,248,0.96)'; x.strokeStyle = '#8a6a4a'; x.lineWidth = 5;
      x.beginPath(); if (x.roundRect) x.roundRect(4, 4, W - 8, Hh - 8, 26); else x.rect(4, 4, W - 8, Hh - 8); x.fill(); x.stroke();
      x.textAlign = 'left'; x.textBaseline = 'middle';
      var tl = lines(o.title || 'X 光侧视：每一层|X-ray side view'), ty = 36;
      tl.forEach(function (t, i) { x.fillStyle = '#4a2c17'; fit(x, t, i ? 32 : 38, '800', W - 40); x.fillText(t, 22, ty); ty += i ? 34 : 40; });
      if (o.note) { lines(o.note).forEach(function (t) { x.fillStyle = '#9a6a40'; fit(x, t, 26, '600', W - 40); x.fillText(t, 22, ty); ty += 28; }); }
      var top = ty + 14, bot = Hh - 74, bx = 66, bw = 46;
      var ymax = V.y1 + B.dome + 0.1 * V.k, ys = function (y) { return bot - (y - V.y0) / (ymax - V.y0) * (bot - top); };
      var rmax = 0; V.inn.forEach(function (p) { rmax = Math.max(rmax, p[0]); });
      var xs = function (r) { return r / rmax * bw; };
      var tot = Math.max(0.001, B.total), list = [], tL = topL();
      B.L.forEach(function (Lr) {
        if (Lr.v <= 0.3) return;
        var isTop = Lr === tL, yb = ys(Lr.yb + (isTop ? B.dome : 0)), k2, yy;
        x.fillStyle = '#' + Lr.c0.getHexString(); x.beginPath();
        for (k2 = 0; k2 <= 10; k2++) { yy = Lr.ya + (Lr.yb - Lr.ya) * k2 / 10; x.lineTo(bx - xs(V.rad(yy)), ys(yy)); }
        if (isTop && B.dome > 0.001) { for (var q = 0; q <= 10; q++) { var a = Math.PI - q / 10 * Math.PI; x.lineTo(bx + Math.cos(a) * xs(V.rad(Lr.yb)), ys(Lr.yb) - Math.sin(a) * (ys(Lr.yb) - yb)); } }
        for (k2 = 10; k2 >= 0; k2--) { yy = Lr.ya + (Lr.yb - Lr.ya) * k2 / 10; x.lineTo(bx + xs(V.rad(yy)), ys(yy)); }
        x.closePath(); x.fill();
        list.push({ n: Lr.d.n, c: '#' + Lr.c0.getHexString(), ml: Lr.v, y: (ys(Lr.ya) + yb) / 2 });
      });
      if (B.ice && B.ice.n > 0.5) {
        x.strokeStyle = 'rgba(80,150,210,.9)'; x.fillStyle = 'rgba(225,243,255,.6)'; x.lineWidth = 3;
        B.ice.cubes.forEach(function (cu, j) { if (!cu.m.visible) return; var s = xs(B.ice.sz) * 0.75, cx = bx + (cu.x >= 0 ? 1 : -1) * Math.min(bw - s / 2, xs(Math.abs(cu.x)) + s * 0.2); x.beginPath(); x.rect(cx - s / 2, ys(cu.y) - s / 2, s, s); x.fill(); x.stroke(); });
      }
      x.strokeStyle = '#6b5240'; x.lineWidth = 5; x.beginPath();
      for (var k3 = V.inn.length - 1; k3 >= 0; k3--) x.lineTo(bx - xs(V.inn[k3][0]), ys(V.inn[k3][1]));
      for (k3 = 0; k3 < V.inn.length; k3++) x.lineTo(bx + xs(V.inn[k3][0]), ys(V.inn[k3][1]));
      x.stroke();
      /* rows, top layer first, spread so they never overlap */
      var extra = o.rows ? o.rows(S) : [];
      if (B.ice && B.ice.n > 0.5) extra = extra.concat([{ n: '冰块（另计）|Ice (extra)', c: '#dff1fd', ml: B.iceMl, g: true }]);
      var nl = lines('a|b').length, gap = 34 * nl + 40, rx = 128, y = top + 20;
      list.reverse();
      list.forEach(function (r) { r.ty = Math.max(r.y, y); y = r.ty + gap; });
      var lim = bot - extra.length * gap + 10, over = (list.length ? list[list.length - 1].ty : 0) - (extra.length ? lim - gap / 2 - 10 : lim); if (over > 0) list.forEach(function (r) { r.ty -= over; });
      for (var j = list.length - 2; j >= 0; j--) if (list[j].ty > list[j + 1].ty - gap) list[j].ty = list[j + 1].ty - gap;
      function row(r, yy, lead) {
        var ln = lines(r.n), y0 = yy - (ln.length * 34 + 34) / 2 + 17;
        if (lead) { x.strokeStyle = 'rgba(90,60,40,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx + bw * 0.7, r.y); x.lineTo(rx - 4, y0); x.stroke(); }
        x.fillStyle = r.c; x.strokeStyle = '#6b5240'; x.lineWidth = 3; x.fillRect(rx, y0 - 13, 26, 26); x.strokeRect(rx, y0 - 13, 26, 26);
        ln.forEach(function (t, i) { x.fillStyle = '#2b1a10'; fit(x, t, i ? 30 : 36, i ? '600' : '800', W - rx - 58); x.fillText(t, rx + 36, y0 + i * 34); });
        x.fillStyle = '#8a4a1c'; fit(x, Math.round(r.ml) + (r.g ? ' g' : ' ml') + (r.g ? '' : '  ·  ' + Math.round(r.ml / tot * 100) + ' %'), 34, '800', W - rx - 20);
        x.fillText(Math.round(r.ml) + (r.g ? ' g' : ' ml') + (r.g ? '' : '  ·  ' + Math.round(r.ml / tot * 100) + ' %'), rx + 36, y0 + ln.length * 34);
      }
      list.forEach(function (r) { row(r, r.ty, true); });
      extra.forEach(function (r, i) { row(r, lim + i * gap + gap / 2 - 10, false); });
      x.fillStyle = '#4a2c17'; fit(x, tx('合计|Total') + '  ' + Math.round(B.total) + ' ml', 36, '800', W - 40);
      x.fillText(tx('合计|Total') + '  ' + Math.round(B.total) + ' ml', 22, Hh - 38);
    }, pos);
    m.rotation.y = o.ry || 0;
    m.material.transparent = true;
    K.on(function () { m.visible = o.when ? o.when(S) : S.xray; });
    return m;
  };

  /* ---------- the microscope lens: parts = [{n, col, r:[min,max] (share of lens), shape:'bubble'|'ball'|'cube', sz(S), cnt(S), sp}] ---------- */
  D.lens = function (K, pos, size, when, parts, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), items = [];
    K.torus(size * 1.02, size * 0.05, M.metal('#5b4636'), [0, 0, 0], { p: g, cast: false });
    K.mesh(new T.CircleGeometry(size, 48), new T.MeshBasicMaterial({ color: o.bg || '#f7efe2', toneMapped: false }), [0, 0, -0.03], { p: g, cast: false });
    parts.forEach(function (pt, pi) {
      var mat = pt.shape === 'bubble' ? M.glass(pt.col || '#cfe0ee', 0.8) : pt.shape === 'cube' ? M.glass(pt.col || '#ffffff', 0.85) : M.gloss(pt.col, { roughness: 0.3 });
      for (var i = 0; i < pt.n; i++) {
        var m = pt.shape === 'bubble' ? K.torus(1, 0.1, mat, null, { p: g, cast: false }) : pt.shape === 'cube' ? K.box(1, 1, 1, mat, null, { p: g, r: 0.15, cast: false }) : K.ball(1, mat, null, { p: g, cast: false });
        var s = pt.r[0] + (pt.r[1] - pt.r[0]) * rnd(i * 5 + pi * 13 + 2), a = rnd(i * 7 + pi * 31) * 6.283, rr = Math.sqrt(rnd(i * 3 + pi * 17 + 1)) * (0.86 - s) * size;
        if (pt.shape === 'cube') m.rotation.set(rnd(i) * 3, rnd(i + 1) * 3, 0);
        items.push({ m: m, pt: pt, x: Math.cos(a) * rr, y: Math.sin(a) * rr, s: s, i: i });
      }
    });
    K.on(function (S) {
      var on = when(S); g.visible = on; if (!on) return;
      items.forEach(function (it) {
        var pt = it.pt, cnt = pt.cnt ? pt.cnt(S) : 1, show = it.i < pt.n * cnt;
        it.m.visible = show; if (!show) return;
        var s = it.s * size * (pt.sz ? pt.sz(S) : 1), sp = pt.sp == null ? 0.8 : pt.sp;
        it.m.scale.setScalar(Math.max(0.001, s));
        it.m.position.set(it.x + Math.sin(S.t * sp + it.i) * size * 0.025, it.y + Math.cos(S.t * sp * 0.9 + it.i * 1.7) * size * 0.025, pt.shape === 'bubble' ? 0.03 : 0.0);
      });
    });
    return g;
  };

  /* ---------- props ---------- */
  D.spoon = function (K, pos, ry, s, o) {
    o = o || {}; s = s || 1;
    var g = K.group(pos), m = o.mat || K.m.chrome();
    g.rotation.y = ry || 0;
    K.ball(0.1 * s, m, [0, 0.02 * s, 0], { p: g, s: [1.5, 0.3, 1] });
    K.rod([0.14 * s, 0.025 * s, 0], [0.75 * s * (o.long || 1), 0.04 * s, 0], 0.018 * s, m, { p: g });
    return g;
  };
  D.sugar = function (K, pos, n, o) {
    o = o || {};
    var g = K.group(pos), m = K.m.matte(o.col || '#fbf8f2');
    for (var i = 0; i < n; i++) K.box(0.15, 0.15, 0.15, m, [(i % 2) * 0.17, Math.floor(i / 2) * 0.155 + 0.075, (i % 3) * 0.02], { p: g, r: 0.015, ry: rnd(i) * 0.3 });
    return g;
  };
  D.beans = function (K, pos, n, spread) {
    var bm = C.mats(K).bean(3), g = K.group(pos);
    for (var i = 0; i < n; i++) C.bean(K, bm, [(rnd(i) - 0.5) * spread, 0.03, (rnd(i + 9) - 0.5) * spread * 0.6], 0.065, [0, rnd(i + 3) * 6, 0], { p: g });
    return g;
  };
  D.straw = function (K, a, b, col) { return K.rod(a, b, 0.045, K.m.plastic(col || '#2f7a5a'), {}); };
  D.cinnamon = function (K, pos, len, ry, rz) {
    var g = K.group(pos); g.rotation.set(0, ry || 0, rz || 0);
    var m = K.m.matte('#8a4b24', { roughness: 0.95 });
    K.cyl(0.07, 0.07, len, m, [0, 0, 0], { p: g, rz: Math.PI / 2, open: true });
    K.torus(0.05, 0.022, m, [len / 2, 0, 0], { p: g, ry: Math.PI / 2, arc: Math.PI * 1.6 });
    K.torus(0.05, 0.022, m, [-len / 2, 0, 0], { p: g, ry: Math.PI / 2, arc: Math.PI * 1.6 });
    return g;
  };
  D.water = function (K, pos, k) { /* a glass of water on the side */
    k = k || 1;
    var g = K.group(pos);
    K.lathe([[0.001, 0], [0.26 * k, 0], [0.28 * k, 0.9 * k], [0.29 * k, 0.92 * k]], K.m.glass('#f2fbff', 0.22), null, { p: g });
    var w = K.liquid([0, 0.04 * k, 0], 0.25 * k, 0.8 * k, '#cfeaff', { p: g }); w.set(0.68 * k, 0, 0);
    return g;
  };
  D.cookie = function (K, pos, col) { var g = K.group(pos); K.cyl(0.22, 0.22, 0.05, K.m.matte(col || '#c98d4a'), [0, 0.025, 0], { p: g, seg: 24 }); for (var i = 0; i < 6; i++) K.ball(0.025, K.m.matte('#5a3018'), [Math.cos(i) * 0.12, 0.05, Math.sin(i * 1.7) * 0.12], { p: g }); return g; };
  D.scale = function (K, pos, w, read) { return C.scale(K, pos, w, read); };
  D.hot = function (K, B, amount, o) { /* steam above a hot drink */
    o = o || {};
    return K.steam([B.V.x, B.V.by + B.V.top + 0.1, B.V.z], amount, { h: o.h || 1.1, r: (o.r || 0.18) * B.V.k, n: 26, size: 0.22, o: 0.4 });
  };

  /* the size of a vessel without building it (for cameras and the X-ray card) */
  D.geom = function (type, pos, k) {
    var sp = VS[type], mr = 0; k = k || 1;
    sp.in.forEach(function (p) { mr = Math.max(mr, p[0]); });
    var lift = sp.saucer ? 0.058 : 0, y1 = sp.in[sp.in.length - 1][1] * k;
    return { x: pos[0], z: pos[2], by: pos[1], top: lift + y1 + sp.th * k * 0.3, outR: (mr + sp.th) * k, rimR: sp.in[sp.in.length - 1][0] * k };
  };
  /* ---------- cameras: frame a box [x0..x1] x [y0..y1] at depth z, seen from direction dir ---------- */
  function frame(x0, x1, y0, y1, z, dir) {
    dir = dir || [0.3, 0.35, 1];
    var w = x1 - x0, h = y1 - y0, r = Math.max(w / 0.56, h / 0.64, 2.2), L = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]);
    var at = [(x0 + x1) / 2, (y0 + y1) / 2, z];
    return { cam: [at[0] + dir[0] / L * r, at[1] + dir[1] / L * r, at[2] + dir[2] / L * r], at: at };
  }
  D.frame = frame;
  /* where the X-ray card goes (right of the vessel) */
  D.panelAt = function (G, w, h) { return [G.x + G.outR + 0.14 + w / 2, G.by + h / 2 + 0.04, G.z + 0.1]; };
  D.cams = function (G, pw, ph, lp) {
    var x = G.x, z = G.z, top = G.by + G.top, R = G.outR, pp = D.panelAt(G, pw, ph);
    return {
      view: frame(x - R - 0.25, x + R + 1.2, 0, top + 1.0, z, [0.3, 0.38, 1]),
      build: frame(x - R - 0.15, x + R + 1.05, G.by * 0.5, top + 0.95, z, [0.3, 0.36, 1]),
      xray: frame(x - R - 0.12, pp[0] + pw / 2 + 0.1, Math.min(G.by, pp[1] - ph / 2) - 0.05, Math.max(top, pp[1] + ph / 2) + 0.12, z + 0.05, [0.05, 0.12, 1]),
      served: frame(x - R - 0.3, x + R + 0.3, G.by, top + 0.25, z, [0.25, 0.8, 1]),
      lens: frame(lp[0] - 0.72, lp[0] + 0.72, lp[1] - 0.78, lp[1] + 0.7, lp[2], [0.12, 0.12, 1])
    };
  };

  /* @@ITEMS@@ */
  /* ---------- item helpers ---------- */
  /* layout of one scene: vessel size, cameras, X-ray card and lens positions */
  function lay(type, pos, k, o) {
    o = o || {};
    var G = D.geom(type, pos, k), pw = o.pw || 1.5, ph = o.ph || 2.0, pp = D.panelAt(G, pw, ph);
    var lp = o.lens || [G.x + G.outR + 0.75, G.by + G.top + 0.45, G.z + 0.6];
    var c = D.cams(G, pw, ph, lp);
    return { G: G, c: c, pw: pw, ph: ph, pp: pp, ry: Math.atan2(c.xray.cam[0] - pp[0], c.xray.cam[2] - pp[2]) * 0.7, lp: lp };
  }
  function stp(c, chain, cam, o) { o = o || {}; var s = { c: c, chain: chain, cam: o.cam || cam.cam, at: o.at || cam.at, d: o.d || 7 }; if (o.xray) s.xray = true; return s; }
  function cremaTex(d) { return function (x, W) { topTex(x, W, { crema: d || 0.3 }); }; }
  function cremaLens(K, at, when) {
    return D.lens(K, at, 0.55, when, [
      { n: 34, col: '#e3eef6', r: [0.03, 0.07], shape: 'bubble' },
      { n: 14, col: '#d9a040', r: [0.025, 0.05], shape: 'ball' },
      { n: 22, col: '#3a1d0d', r: [0.012, 0.024], shape: 'ball' }], { bg: '#e6c193' });
  }
  function counter(K, top, tile) { K.room('counter', { top: top || '#d8cfc2', tile: tile || '#f1ebe2' }); }
  /* shared with c-drinks2.js (the other half of the drinks) */
  H.DK = { D: D, tx: tx, X: X, val: val, SHOT: SHOT, cafTxt: cafTxt, mlTxt: mlTxt, ratioTxt: ratioTxt, cmTxt: cmTxt,
    L_TOTAL: L_TOTAL, L_RATIO: L_RATIO, L_CAF: L_CAF, L_FOAM: L_FOAM, prog1: prog1, prog: prog, active: active, winK: winK,
    VS: VS, topTex: topTex, lines: lines, fit: fit, frame: frame, lay: lay, stp: stp, cremaTex: cremaTex, cremaLens: cremaLens, counter: counter };

  /* ================= ESPRESSO FAMILY ================= */

  /* ----- ristretto ----- */
  function rist(v) { var y = v, cr = y * 0.22; return { y: y, t: 11 + (y - 12) * 0.55, cr: cr, total: y * 0.95 + cr, caf: 2 * SHOT * (0.8 + 0.2 * clamp((y - 14) / 22)),
    taste: y < 18 ? '很浓稠，可能偏酸|Very thick, may be sour' : y <= 27 ? '浓稠、甜、少苦 ✓|Thick, sweet, little bitterness ✓' : '接近普通浓缩|Close to a normal espresso' }; }
  var LR = lay('demi', [-0.4, 0.165, 0.2], 1);
  H.item({
    id: 'ristretto', room: 'espresso', e: '🤏', n: '芮斯崔朵（Ristretto）|Ristretto',
    what: '“Ristretto” 在意大利语里是“受限制的”：用和普通浓缩一样多的粉，只萃取大约一半的量（比例约 1:1 到 1:1.5），得到一小口更浓、更稠、更甜、苦味更少的咖啡。|"Ristretto" means "restricted" in Italian: the same dose as a normal espresso, but only about half the liquid (a ratio of about 1:1 to 1:1.5). The result is a small sip that is thicker, sweeter and less bitter.',
    how: '一杯浓缩刚开始时，先流出的是最浓的部分：酸、糖和厚重的油脂；苦涩的物质大多要到后段才溶出。芮斯崔朵在前段就停下，所以更甜、更稠，但总的萃取比较少，有些豆子会偏酸。常见做法是磨细一点，让水流得慢，在约 15–20 秒得到约 18–27 g。|At the start of a shot the strongest part flows first: acids, sugars and heavy oils. Harsh bitter compounds mostly come out later. A ristretto stops early, so it is sweeter and denser, but less is extracted overall and some beans taste a little sour. The usual way is to grind finer so the water runs slower, giving about 18–27 g in about 15–20 seconds.',
    nums: [['粉量|Dose', '18 g（双份粉碗）|18 g (double basket)'], ['出液量|Yield', '约 18–27 g，比例 1:1–1:1.5|about 18–27 g, ratio 1:1–1:1.5'], ['时间|Time', '约 15–20 秒|about 15–20 s'], ['水温|Water', '90–94 °C'], ['杯子|Cup', '温过的 60–90 ml 小杯|a warmed 60–90 ml demitasse']],
    gear: '意式咖啡机、磨豆机、电子秤、温过的小杯|Espresso machine, grinder, scale, a warmed demitasse',
    method: ['预热咖啡机和小杯。|Warm up the machine and the little cup.', '称 18 g 咖啡豆，比平时做浓缩磨细一点点。|Weigh 18 g of beans and grind a touch finer than for your usual espresso.', '布粉、填压，锁上手柄，杯子放在秤上归零。|Level, tamp, lock in the handle and zero the cup on the scale.', '开始萃取并计时，到约 20–25 g 就停（约 15–20 秒）。|Start the shot and the timer; stop at about 20–25 g (about 15–20 s).', '马上喝：先搅一搅，让 crema 和下面的咖啡混合。|Drink it straight away: stir first so the crema mixes with the coffee below.'],
    fixes: [['太酸、像柠檬|Too sour, lemony', '磨细一点让时间变长，或多出 2–3 g。|Grind finer so it runs longer, or let 2–3 g more through.'], ['太苦、很涩|Bitter, harsh', '可能烘焙很深，或磨太细出现阻塞；粗一点点。|The roast may be very dark, or the grind so fine it chokes; go a little coarser.'], ['量太少不好控制|Too little to control', '用秤看克数停，不要只看时间。|Stop by weight on a scale, not only by time.']],
    year: 1948, place: ['意大利米兰|Milan, Italy', 45.46, 9.19],
    hist: '1940 年代末，米兰出现了能产生高压的杠杆式咖啡机，咖啡师可以自己决定每一杯流多少，于是有了更短更浓的 ristretto 和更长的 lungo。它没有单一的发明者，是意大利咖啡吧的日常做法。|In the late 1940s, lever machines that make high pressure appeared in Milan. Baristas could now decide how much each shot ran, which gave the shorter, stronger ristretto and the longer lungo. It has no single inventor; it grew out of everyday Italian bar practice.',
    facts: ['芮斯崔朵的咖啡因不比普通浓缩少很多，因为咖啡因大部分在前段就溶出。|A ristretto has only a little less caffeine than a normal shot, because most caffeine dissolves early.', '澳洲的平白咖啡和 piccolo 常用双份芮斯崔朵做底。|In Australia, flat whites and piccolos are often built on a double ristretto.', '它的口感常被形容为“像糖浆一样”。|Its texture is often described as syrupy.'],
    safety: '冲煮头和刚出的咖啡很烫；萃取时不要拆手柄，里面有压力。含咖啡因的饮料不适合小孩。|The group head and fresh coffee are very hot; never remove the handle mid-shot, it is under pressure. Caffeinated drinks are not for young children.',
    quiz: [['芮斯崔朵和普通浓缩最大的不同是？|What mainly sets a ristretto apart from a normal espresso?', ['同样的粉，更少的水|Same coffee, less water', '更多的粉，更多的水|More coffee, more water', '加了牛奶|It has milk'], 0, '它是“受限制”的浓缩：比例约 1:1–1:1.5。|It is a "restricted" shot: about 1:1–1:1.5.'], ['为什么芮斯崔朵通常没那么苦？|Why is a ristretto usually less bitter?', ['苦味物质大多在后段才溶出|Bitter compounds mostly come out late', '加了糖|Sugar is added', '水是冷的|The water is cold'], 0, '在前段停下，就少拿了后面的苦涩物质。|Stopping early leaves most late bitter compounds behind.'], ['常见的芮斯崔朵大约萃取多少秒？|About how long does a typical ristretto run?', ['5 秒|5 s', '15–20 秒|15–20 s', '60 秒|60 s'], 1, '磨细一点，在约 15–20 秒停。|Grind a bit finer and stop at about 15–20 s.']],
    wiki: ['Ristretto', '芮斯崔朵'], media: 'ristretto espresso demitasse',
    ctrl: { n: '出液量|Yield', min: 14, max: 36, step: 1, val: 22, unit: 'g' },
    out: function (v) { var m = rist(v); return [['比例|Ratio', '1 : ' + (v / 18).toFixed(1)], ['时间|Time', '约 ' + Math.round(m.t) + ' 秒|about ' + Math.round(m.t) + ' s'], [L_TOTAL, mlTxt(m.total)], ['口感|Taste', m.taste], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['细粉 18 g|18 g fine grounds', '前段萃取|Early extraction', '提早停|Stop early', '一小口|A short sip'],
    view: LR.c.view, powerAt: 0,
    steps: [
      stp('同样 18 g 粉，磨得细一点。按下开关，先流出的是深色、像糖浆一样的咖啡。|The same 18 g of coffee, ground a little finer. Press start: the first coffee to flow is dark and syrupy.', 0, LR.c.build, { d: 6 }),
      stp('在约 15–20 秒、约 18–27 g 时就停。左边的小玻璃杯是普通双份浓缩（36 g），用来比较。|Stop at about 15–20 s and 18–27 g. The small glass on the left is a normal double espresso (36 g) for comparison.', 1, LR.c.build, { cam: [0.2, 2.2, 4.6], at: [-0.75, 0.8, 0.4], d: 8 }),
      stp('X 光侧视：杯里只有两层，下面是浓稠的咖啡液，上面是 crema。卡片写着每层的毫升数和比例。|X-ray side view: just two layers, dense coffee below and crema on top. The card gives each layer in ml and as a share.', 2, LR.c.xray, { xray: true }),
      stp('显微镜看 crema（示意）：很多细小的二氧化碳气泡、金色的咖啡油滴和极细的咖啡颗粒。|Crema under the microscope (illustration): many tiny carbon dioxide bubbles, golden coffee-oil droplets and very fine coffee particles.', 2, LR.c.lens),
      stp('上桌：小杯配碟和小勺。先搅一搅，一两口喝完。|Served: a demitasse with saucer and spoon. Stir, then drink it in a sip or two.', 3, LR.c.served, { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step <= 1 ? 0.7 : 0; },
    build: function (K, S) {
      counter(K, '#d2c8bb', '#efe7dc');
      var m = rist(S.v);
      var mach = D.machine(K, [-0.4, 0, 0.3], { hy: 1.72, body: '#3c3f45' });
      var B = D.make(K, S, { v: 'demi', pos: mach.cup, col: '#fbfaf6', L: [
        { n: '浓稠咖啡液|Dense coffee', c: '#2a1408', ml: function () { return m.y * 0.95; }, at: [[0, 0.55, 0.95, 0.3], [1, 0.05, 0.8, 0.7]], src: mach, sr: 0.016 },
        { n: 'crema 油脂泡沫|Crema', c: '#c98a4c', kind: 'foam', ml: function () { return m.cr; }, at: [[0, 0.55, 0.95, 0.3], [1, 0.05, 0.8, 0.7]], tex: cremaTex(0.25), mound: 0.015 }] });
      /* a normal double espresso in a little glass, for comparison */
      D.make(K, S, { v: 'picc', pos: [-1.55, 0, 1.0], k: 0.62, L: [{ n: '浓缩|Espresso', c: '#2a1408', ml: 34 }, { n: 'crema', c: '#c98a4c', kind: 'foam', ml: 6, tex: cremaTex(0.35) }] });
      K.label('普通双份 36 g（对比）|Normal double, 36 g', [-1.55, 0.85, 1.0], { from: 1, to: 1 });
      K.label('芮斯崔朵|Ristretto', [-0.4, 1.35, 0.4], { from: 1, to: 1 });
      K.label('crema', [-0.4, 1.2, 0.2], { xray: true });
      D.panel(K, S, B, LR.pp, LR.pw, LR.ph, { ry: LR.ry });
      cremaLens(K, LR.lp, function (S2) { return S2.step === 3; });
      K.label('气泡和油滴（示意）|Bubbles and oil (illustration)', [LR.lp[0], LR.lp[1] - 0.72, LR.lp[2]], { from: 3, to: 3 });
      D.spoon(K, [0.15, 0.24, 0.55], 2.4, 0.8);
      D.sugar(K, [0.5, 0.165, -0.15], 2);
      D.water(K, [0.85, 0.0, 0.85], 0.9);
      D.hot(K, B, function (S2) { return S2.step === 4 ? 0.5 : 0; });
      K.on(function () { m = rist(S.v); });
    }
  });

  /* ----- lungo ----- */
  function lungo(v) { return { y: v, t: 22 + (v - 36) * 0.6, total: v * 0.97 + 5, caf: 2 * SHOT * (1 + 0.12 * clamp((v - 36) / 54)), E: clamp(19 + (v - 36) * 0.11, 18, 26),
    taste: v < 44 ? '接近普通浓缩|Close to an espresso' : v <= 70 ? '较淡、较大杯，有一点苦 ✓|Lighter, bigger, a little bitter ✓' : '水水的、很苦|Thin and bitter' }; }
  var LL = lay('lcup', [-0.4, 0.165, 0.2], 1);
  H.item({
    id: 'lungo', room: 'espresso', e: '📏', n: '朗戈（Lungo）|Lungo',
    what: '“Lungo” 是意大利语“长”的意思：同样的粉，让更多的水流过粉饼，得到比例约 1:2.5 到 1:4 的长萃浓缩。它比浓缩大杯、淡一点，但比较苦，因为后段溶出了更多苦味物质。|"Lungo" means "long" in Italian: the same dose with much more water pushed through the puck, giving a long shot of about 1:2.5 to 1:4. It is bigger and lighter than an espresso but more bitter, because the late part of the shot pulls out more bitter compounds.',
    how: '水一直穿过同一块粉饼。前段带走酸和糖，后段剩下的多是苦涩、木头味的物质，流出的咖啡颜色也越来越浅（“变金黄”）。所以朗戈和美式不同：美式是浓缩做好后再加热水，朗戈是所有的水都穿过咖啡粉。想让朗戈不那么苦，可以磨粗一点，让水流得快一些。|Water keeps passing through the same puck. The early part carries away acids and sugars; what is left for the late part is mostly bitter, woody compounds, and the stream turns paler ("blonding"). That is why a lungo is not an americano: an americano adds hot water after the shot, while in a lungo all the water goes through the coffee. To make it less bitter, grind a little coarser so it runs faster.',
    nums: [['粉量|Dose', '约 18 g（单份约 7–9 g）|about 18 g (single about 7–9 g)'], ['出液量|Yield', '约 45–70 g，比例 1:2.5–1:4|about 45–70 g, ratio 1:2.5–1:4'], ['时间|Time', '约 35–60 秒|about 35–60 s'], ['研磨|Grind', '比浓缩粗一点|a little coarser than espresso'], ['杯子|Cup', '约 120–150 ml|about 120–150 ml']],
    gear: '意式咖啡机、磨豆机、电子秤、较高的杯子|Espresso machine, grinder, scale, a taller cup',
    method: ['预热机器和较高的杯子。|Warm the machine and a taller cup.', '称 18 g 豆子，比浓缩磨粗一点点。|Weigh 18 g and grind slightly coarser than for espresso.', '布粉、填压、锁上手柄，杯子在秤上归零。|Level, tamp, lock in and zero the cup on the scale.', '萃取到约 50–60 g；颜色变浅以后不要再拖太久。|Run to about 50–60 g; once the stream turns pale, do not let it run much longer.', '尝一尝：太苦就磨粗一点或早点停。|Taste it: if too bitter, grind coarser or stop sooner.'],
    fixes: [['很苦、很涩|Very bitter, drying', '磨粗一点，或减少出液量。|Grind coarser or reduce the yield.'], ['水水的、没味道|Watery, flat', '出液太多；早点停，或换浅一点的烘焙。|Too much water; stop sooner, or try a lighter roast.'], ['杯子溢出来|Cup overflows', '先知道杯子装多少，用秤控制。|Know your cup size and stop by weight.']],
    year: 1950, place: ['意大利罗马|Rome, Italy', 41.9, 12.5],
    hist: '和芮斯崔朵一样，朗戈是 1940–50 年代杠杆式咖啡机普及以后，意大利咖啡吧常见的点法。欧洲很多“长咖啡”，例如法国的 café allongé，也和它接近。|Like the ristretto, the lungo became a common order in Italian bars after lever machines spread in the 1940s–50s. Many European "long coffees", such as the French café allongé, are close to it.',
    facts: ['胶囊咖啡机的“长杯”按钮，通常就是做朗戈。|The "long cup" button on capsule machines usually makes a lungo.', '朗戈的萃取率常比浓缩高，磨太细就很容易过度萃取。|A lungo usually reaches higher extraction than an espresso, so a fine grind easily over-extracts.'],
    safety: '冲煮头、手柄和咖啡都很烫，萃取时不要拆手柄。含咖啡因，小孩不宜。|The group head, handle and coffee are hot; never remove the handle during a shot. It contains caffeine, not for children.',
    quiz: [['朗戈和美式有什么不同？|How is a lungo different from an americano?', ['朗戈的水全部穿过咖啡粉|In a lungo all the water goes through the coffee', '美式不用浓缩|An americano has no espresso', '朗戈加了牛奶|A lungo has milk'], 0, '美式是浓缩加热水；朗戈是长时间萃取。|An americano is espresso plus hot water; a lungo is one long extraction.'], ['后段流出的咖啡颜色变浅，叫什么？|What is the pale late stream called?', ['变金黄（blonding）|Blonding', '起泡|Foaming', '冷萃|Cold brew'], 0, '变浅表示好味道快溶完了。|Paler means the good flavours are running out.'], ['朗戈太苦，先试什么？|A lungo is too bitter. What do you try first?', ['磨粗一点|Grind coarser', '磨更细|Grind finer', '多放咖啡粉|Use more coffee'], 0, '粗一点水流快，后段的苦味溶出得少。|Coarser runs faster and pulls fewer late bitter compounds.']],
    wiki: ['Caffè lungo', '朗戈咖啡'], media: 'caffe lungo espresso',
    ctrl: { n: '出液量|Yield', min: 36, max: 90, step: 2, val: 56, unit: 'g' },
    out: function (v) { var m = lungo(v); return [['比例|Ratio', '1 : ' + (v / 18).toFixed(1)], ['时间|Time', '约 ' + Math.round(m.t) + ' 秒|about ' + Math.round(m.t) + ' s'], ['萃取率|Extraction', '约 ' + m.E.toFixed(0) + ' %|about ' + m.E.toFixed(0) + ' %'], ['口感|Taste', m.taste], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['同样的粉|Same dose', '前段：浓、甜|Early: strong, sweet', '后段：浅、苦|Late: pale, bitter', '一杯长萃|A long shot'],
    view: LL.c.view, powerAt: 0,
    steps: [
      stp('开始萃取：前段的咖啡又深又浓，带着酸和甜。|The shot starts: the early coffee is dark and strong, with acids and sweetness.', 1, LL.c.build, { d: 6 }),
      stp('继续流：后段的咖啡越来越浅（“变金黄”），溶出的多是苦味物质。杯子越来越满。|It keeps running: the late coffee turns paler ("blonding") and carries mostly bitter compounds. The cup fills higher.', 2, LL.c.build, { d: 8 }),
      stp('X 光侧视：深色的前段在下面，浅色的后段在上面，crema 很薄。|X-ray side view: the dark early part below, the paler late part above, and only a thin crema.', 2, LL.c.xray, { xray: true }),
      stp('显微镜看一粒咖啡粉：长时间萃取后，苦味物质（紫）也大量溶出了。' + C.key + '|One ground under the microscope: after a long run, bitter compounds (purple) have dissolved too. ' + C.key.split('|')[1], 2, LL.c.lens),
      stp('上桌：一杯约 120 ml 的朗戈。比浓缩大杯、淡，但更苦。|Served: a lungo of about 120 ml. Bigger and lighter than an espresso, but more bitter.', 3, LL.c.served, { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step <= 1 ? 0.7 : 0; },
    build: function (K, S) {
      counter(K, '#cbbfae', '#f2ece3');
      var m = lungo(S.v);
      var mach = D.machine(K, [-0.4, 0, 0.3], { hy: 1.95, body: '#e9e0d0' });
      var B = D.make(K, S, { v: 'lcup', pos: mach.cup, col: '#2f3b4a', L: [
        { n: '前段：浓|Early part: strong', c: '#24110a', ml: function () { return Math.min(m.y, 36) * 0.95; }, at: [[0, 0.5, 0.95, 0.45], [1, 0.05, 0.3, 0.55]], src: mach, sr: 0.016 },
        { n: '后段：浅、苦|Late part: pale, bitter', c: '#7a4a24', ml: function () { return Math.max(0, m.y - 36); }, at: [1, 0.35, 0.92], src: mach, sr: 0.014, sc: '#b47a3e' },
        { n: 'crema（薄）|Crema (thin)', c: '#d8a56c', kind: 'foam', ml: 5, at: [0, 0.5, 0.95], tex: cremaTex(0.1) }] });
      K.label('变金黄|Blonding', [0.15, 1.65, 0.3], { from: 1, to: 1 });
      K.label('朗戈 约 120 ml|Lungo, about 120 ml', [-0.4, 1.7, 0.4], { from: 4 });
      D.panel(K, S, B, LL.pp, LL.pw, LL.ph, { ry: LL.ry });
      C.micro(K, S, LL.lp, 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 22); });
      D.spoon(K, [0.2, 0.24, 0.6], 2.5, 0.8);
      D.cookie(K, [0.75, 0.0, 0.95]);
      D.hot(K, B, function (S2) { return S2.step === 4 ? 0.55 : 0; });
      K.on(function () { m = lungo(S.v); });
    }
  });

  /* ----- doppio ----- */
  var DOP = [[8, 18, 1], [18, 36, 2], [21, 44, 2.5]];
  function dop(v) { var d = DOP[Math.round(v)]; return { dose: d[0], y: d[1], shots: d[2], cr: d[1] * 0.2, caf: d[2] * SHOT, total: d[1] * 0.95 + d[1] * 0.2 }; }
  var LD = lay('dcup', [-0.4, 0.165, 0.2], 1);
  H.item({
    id: 'doppio', room: 'espresso', e: '✌️', n: '双份浓缩（Doppio）|Doppio (double shot)',
    what: '“Doppio” 是意大利语“双份”：用双份粉碗（约 14–20 g 粉）萃取约 30–40 g 浓缩，倒在约 90–120 ml 的小杯里。今天很多咖啡店的拿铁、卡布奇诺都用双份浓缩做底。|"Doppio" is Italian for "double": a double basket of about 14–20 g of coffee makes about 30–40 g of espresso, served in a 90–120 ml cup. Many cafés today use a double as the base of every latte and cappuccino.',
    how: '双份粉碗比单份深，底部的小孔也多。粉多了，粉饼更厚，水流的阻力更大，所以研磨和粉量要配合粉碗。比例仍是约 1:2，时间约 25–30 秒。单份粉碗形状像漏斗，反而比较难做稳定，所以很多咖啡师宁愿每次都做双份。|A double basket is deeper, with more holes in its floor. More coffee makes a thicker puck with more resistance, so the grind and dose must suit the basket. The ratio stays about 1:2 in about 25–30 seconds. Single baskets are funnel-shaped and harder to get consistent, which is one reason many baristas always pull doubles.',
    nums: [['粉量|Dose', '约 18 g（14–20 g）|about 18 g (14–20 g)'], ['出液量|Yield', '约 36 g|about 36 g'], ['时间|Time', '25–30 秒|25–30 s'], ['比例|Ratio', '约 1:2|about 1:2'], ['单份对比|A single shot', '约 7–9 g 粉，出约 18 g|about 7–9 g in, about 18 g out']],
    gear: '意式咖啡机、双份粉碗、磨豆机、电子秤、填压器|Espresso machine, double basket, grinder, scale, tamper',
    method: ['预热机器和杯子。|Warm the machine and the cup.', '把 18 g 咖啡磨好，装进双份粉碗。|Grind 18 g of coffee into the double basket.', '布粉、垂直压平，锁上手柄。|Level, tamp straight and lock in the handle.', '杯子放在两个出口下面一起接，约 25–30 秒得到约 36 g。|Put one cup under both spouts and collect about 36 g in 25–30 s.', '直接喝，或拿去做奶咖。|Drink it as it is, or use it for a milk drink.'],
    fixes: [['双份比单份淡|Double tastes weaker than single', '粉量不够或磨太粗；双份粉碗要装满到建议量。|Too little coffee or too coarse; fill the double basket to its rated dose.'], ['只从一个出口流|Flows from one spout only', '机器或杯子没放平，或粉饼不均匀。|The machine or cup is not level, or the puck is uneven.'], ['填压后碰到冲煮头|Puck touches the shower screen', '粉太多了，减少 1 g。|Too much coffee; take off 1 g.']],
    year: 1990, place: ['美国西雅图|Seattle, USA', 47.61, -122.33],
    hist: '在意大利，最常点的仍是单份浓缩。1980–90 年代咖啡吧在美国等地兴起后，很多店把双份当成每一杯的标准做底，“doppio”这个词也因此流行。|In Italy the single shot is still the usual order. When coffee bars boomed in the US and elsewhere in the 1980s–90s, many began using a double as the standard base of every drink, and the word "doppio" became widely known.',
    facts: ['双份浓缩的咖啡因大约是单份的两倍（粗估约 120–150 mg）。|A double has roughly twice the caffeine of a single (very roughly 120–150 mg).', '有些咖啡店用三份粉碗（约 20–22 g），叫 triple。|Some cafés use triple baskets (about 20–22 g).'],
    safety: '萃取时手柄和冲煮头有压力和高温，不要拆开；咖啡因加倍，不适合小孩，也别一次喝太多。|The handle and group head are hot and under pressure during a shot. The caffeine is doubled: not for children, and don\'t overdo it.',
    quiz: [['“Doppio” 是什么意思？|What does "doppio" mean?', ['双份|Double', '加奶|With milk', '冰的|Iced'], 0, '意大利语的“双”。|Italian for "double".'], ['双份浓缩通常用多少粉？|How much coffee does a double usually use?', ['约 3 g|about 3 g', '约 14–20 g|about 14–20 g', '约 60 g|about 60 g'], 1, '常见约 18 g。|Commonly about 18 g.'], ['双份和单份的比例差很多吗？|Is the ratio of a double very different from a single?', ['差不多，都是约 1:2|About the same, near 1:2', '双份是 1:10|A double is 1:10', '单份不用水|A single uses no water'], 0, '粉和水都加倍，比例不变。|Both coffee and water double; the ratio stays.']],
    wiki: ['Doppio', '意式濃縮咖啡'], media: 'doppio espresso double shot',
    ctrl: { n: '粉碗|Basket', min: 0, max: 2, step: 1, val: 1, names: ['单份 约 8 g|Single, about 8 g', '双份 约 18 g|Double, about 18 g', '三份 约 21 g|Triple, about 21 g'] },
    out: function (v) { var m = dop(v); return [['粉量 → 出液|Dose → yield', m.dose + ' g → ' + m.y + ' g'], ['时间|Time', '约 25–30 秒|about 25–30 s'], [L_TOTAL, mlTxt(m.total)], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['双份粉碗|Double basket', '两个出口|Two spouts', '一杯双份|One double cup', '上桌|Served'],
    view: LD.c.view, powerAt: 1,
    steps: [
      stp('双份粉碗比较深：18 g 咖啡粉落进去，堆成小山，等一下要压平。|The double basket is deeper: 18 g of grounds fall in and form a mound, ready to be tamped.', 0, LD.c.build, { cam: [1.6, 1.6, 3.4], at: [0.55, 0.55, 1.05], d: 6 }),
      stp('锁上手柄开始萃取：两个出口一起流进同一个杯子，约 25–30 秒得到约 36 g。|Lock in and start: both spouts flow into the same cup, about 36 g in 25–30 s.', 1, LD.c.build, { d: 8 }),
      stp('X 光：手柄里的粉饼厚度跟着粉量变；杯里是咖啡液和 crema 两层。|X-ray: the puck in the handle is as thick as the dose; the cup holds coffee and crema.', 2, LD.c.xray, { xray: true, at: [0.15, 1.05, 0.2] }),
      stp('上桌：双份浓缩可以直接喝，也是拿铁、卡布奇诺的底。|Served: drink the double on its own, or use it as the base of a latte or cappuccino.', 3, LD.c.served, { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step === 1 ? 0.75 : 0; },
    build: function (K, S) {
      counter(K, '#c9c2b6', '#e9edef');
      var M = K.m, m = dop(S.v), chrome = M.chrome();
      var mach = D.machine(K, [-0.4, 0, 0.3], { hy: 1.82, body: '#a3342a' });
      var B = D.make(K, S, { v: 'dcup', pos: mach.cup, col: '#1f1f22', L: [
        { n: '咖啡液|Coffee', c: '#2a1408', ml: function () { return m.y * 0.95; }, at: [1, 0.12, 0.9], src: mach, sr: 0.017 },
        { n: 'crema', c: '#c98a4c', kind: 'foam', ml: function () { return m.cr; }, at: [1, 0.12, 0.9], tex: cremaTex(0.3), mound: 0.015 }] });
      /* puck inside the handle, seen in X-ray */
      var puck = K.cyl(0.28, 0.27, 0.15, C.mats(K).grounds, [-0.4, 1.82 + 0.4, 0.2]);
      K.onlyXray(puck);
      K.label('粉饼|Puck', puck, { xray: true });
      /* the portafilter on the counter, being filled */
      var pf = K.group([0.6, 0.0, 1.05]);
      K.cyl(0.33, 0.29, 0.2, chrome, [0, 0.38, 0], { p: pf, open: true });
      K.cyl(0.29, 0.29, 0.02, chrome, [0, 0.29, 0], { p: pf });
      K.torus(0.34, 0.035, chrome, [0, 0.48, 0], { p: pf, rx: Math.PI / 2 });
      K.rod([0, 0.38, 0.3], [0, 0.36, 1.0], 0.06, M.wood('#4a2e1c'), { p: pf });
      K.cyl(0.06, 0.08, 0.28, chrome, [0, 0.14, 0], { p: pf });
      var mound = K.ball(0.3, C.mats(K).grounds, [0, 0.42, 0], { p: pf, s: [1, 0.4, 1] });
      K.label('双份粉碗|Double basket', [0.6, 0.85, 1.05], { to: 0 });
      K.particles(60, '#4a2a17', 0.06, function (i, v) {
        if (S.step !== 0 || S.f > 0.7) return false;
        var u = H.frac(S.t * 0.9 + rnd(i)); v.set(0.6 + (rnd(i + 2) - 0.5) * 0.2, 1.3 - u * 0.8, 1.05 + (rnd(i + 4) - 0.5) * 0.2);
      }, { o: 1 });
      D.panel(K, S, B, LD.pp, LD.pw, LD.ph, { ry: LD.ry });
      D.water(K, [0.85, 0.0, -0.1], 0.9);
      D.cookie(K, [0.35, 0.18, 0.75]);
      D.hot(K, B, function (S2) { return S2.step === 3 ? 0.5 : 0; });
      K.on(function () {
        m = dop(S.v);
        pf.visible = S.step === 0;
        var s = 0.6 + m.dose / 30; mound.scale.set(s, 0.4 * clamp(S.step === 0 ? S.f / 0.7 : 1) * (m.dose / 18) + 0.01, s);
        puck.scale.y = m.dose / 18;
      });
    }
  });

  /* ----- americano ----- */
  function amer(v, S) { var sh = X(S, 'shots', 2), esp = sh * 18, water = v, tot = esp + water + sh * 3; return { sh: sh, esp: esp, water: water, total: tot, tds: 9 * esp / (esp + water), caf: sh * SHOT }; }
  var LA = lay('acup', [-0.45, 0, 0.3], 1);
  H.item({
    id: 'americano', room: 'espresso', e: '🇺🇸', n: '美式咖啡|Americano',
    what: '浓缩咖啡加热水：常见是一份双份浓缩（约 36 g）加约 120–200 ml 热水，做成和手冲差不多大小的一杯，但带着浓缩的厚度和焦糖香。|Espresso topped up with hot water: usually a double shot (about 36 g) with about 120–200 ml of hot water, making a cup the size of a filter coffee but with espresso\'s body and caramel notes.',
    how: '加水不会改变萃取，只是把浓缩稀释：浓度从约 8–12 % 降到约 1.5–3 %，和滴滤咖啡差不多。先放浓缩再冲水，crema 会被冲散，表面变成一层浅色的泡沫；先放水再放浓缩，就是“长黑”，crema 会留着。水温约 85–95 °C 比较好，滚水会让苦味更明显。|Adding water does not change the extraction; it only dilutes the espresso, from about 8–12 % strength to about 1.5–3 %, close to filter coffee. Espresso first, then water, breaks the crema into a pale froth; water first, then espresso, is a "long black" that keeps the crema. Water at about 85–95 °C is best; boiling water makes bitterness stand out.',
    nums: [['浓缩|Espresso', '双份约 36 g（1–2 份）|a double, about 36 g (1–2 shots)'], ['热水|Hot water', '约 120–200 ml，85–95 °C|about 120–200 ml at 85–95 °C'], ['比例|Ratio', '浓缩 : 水 约 1:3–1:5|espresso : water about 1:3–1:5'], ['杯子|Cup', '约 240–300 ml|about 240–300 ml']],
    gear: '意式咖啡机或浓缩小杯、热水壶、约 250 ml 的杯子|Espresso machine or a shot glass of espresso, kettle, a 250 ml cup',
    method: ['预热杯子。|Warm the cup.', '萃取一份双份浓缩（约 36 g），倒进杯里。|Pull a double espresso (about 36 g) and pour it into the cup.', '把水烧开后等一下，降到约 90 °C。|Boil water and let it rest to about 90 °C.', '慢慢冲入约 150 ml 热水。|Slowly pour in about 150 ml of hot water.', '尝一尝，再按口味加水或加一份浓缩。|Taste, then add more water or another shot as you like.'],
    fixes: [['太淡、像水|Too weak, watery', '少加水，或用两份浓缩。|Use less water, or two shots.'], ['苦味太突出|Bitterness stands out', '水不要滚烫，约 85–90 °C；浓缩本身也别过度萃取。|Don\'t use boiling water, about 85–90 °C; and don\'t over-extract the shot.'], ['想留住 crema|Want to keep the crema', '改做长黑：先放水，再放浓缩。|Make a long black instead: water first, then espresso.']],
    year: 1944, place: ['意大利罗马|Rome, Italy', 41.9, 12.5],
    hist: '传统的说法是：第二次世界大战期间，驻意大利的美国士兵觉得浓缩太浓，就加热水喝成家乡那样的大杯咖啡，意大利人便叫它“美国人的咖啡”。这个故事很流行，但没有确切的记录。|The traditional story says that during the Second World War, American soldiers in Italy found espresso too strong and added hot water to make a big cup like at home, so Italians called it "the American\'s coffee". The story is popular, but there is no exact record.',
    facts: ['美式和长黑用的材料一样，只是倒的先后不同。|An americano and a long black use the same things; only the order differs.', '一杯美式的咖啡因主要看浓缩份数，水多水少不会改变。|An americano\'s caffeine depends on the shots, not on how much water you add.'],
    safety: '热水和热杯会烫伤，冲水时慢一点，杯子不要放在桌边；含咖啡因，小孩不宜。|Hot water and a hot cup can scald; pour slowly and keep the cup away from the table edge. Contains caffeine, not for children.',
    quiz: [['美式咖啡是怎么做的？|How is an americano made?', ['浓缩加热水|Espresso plus hot water', '浓缩加牛奶|Espresso plus milk', '冷水泡一晚|Steeped in cold water overnight'], 0, '加水只是稀释，不改变萃取。|Water only dilutes; it does not change the extraction.'], ['多加水，咖啡因会怎样？|More water does what to the caffeine?', ['不变|Stays the same', '加倍|Doubles', '变成零|Drops to zero'], 0, '咖啡因来自浓缩份数。|Caffeine comes from the number of shots.'], ['先放水再放浓缩叫什么？|Water first, then espresso, is called?', ['长黑|Long black', '拿铁|Latte', '摩卡|Mocha'], 0, '长黑会保留 crema。|A long black keeps the crema.']],
    wiki: ['Caffè Americano', '美式咖啡'], media: 'caffe americano cup',
    ctrl: { n: '热水|Hot water', min: 40, max: 200, step: 10, val: 140, unit: 'ml' },
    more: [{ id: 'shots', e: '☕', n: '浓缩份数|Espresso', min: 1, max: 2, step: 1, val: 2, names: ['单份 约 18 g|Single, about 18 g', '双份 约 36 g|Double, about 36 g'] }],
    out: function (v, S) { var m = amer(v, S); return [[L_TOTAL, mlTxt(m.total)], ['浓缩 : 水|Espresso : water', '1 : ' + (m.water / m.esp).toFixed(1)], ['浓度|Strength', '约 ' + m.tds.toFixed(1) + ' %|about ' + m.tds.toFixed(1) + ' %'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['双份浓缩|Double espresso', '加热水|Add hot water', '稀释|Diluted', '一大杯|A big cup'],
    view: LA.c.view, powerAt: 1,
    steps: [
      stp('先把刚萃好的双份浓缩从小玻璃杯倒进温过的杯子。|First the freshly pulled double espresso is poured from its little glass into the warm cup.', 0, LA.c.build, { d: 6 }),
      stp('再慢慢冲入约 90 °C 的热水：crema 被冲散，变成表面一层浅色泡沫。|Then hot water at about 90 °C goes in slowly: the crema breaks up into a pale froth on top.', 1, LA.c.build, { d: 8 }),
      stp('X 光侧视（为了比较，把浓缩和水分开画）：其实它们一倒进去就混在一起了。|X-ray side view (espresso and water drawn apart to compare): in the cup they mix as soon as they meet.', 2, LA.c.xray, { xray: true }),
      stp('显微镜（示意）：同样多的咖啡物质（棕色）分散在更多的水（蓝色）里，所以味道变淡，咖啡因却不变。|Microscope (illustration): the same coffee solids (brown) spread through more water (blue), so it tastes lighter but the caffeine stays the same.', 2, LA.c.lens),
      stp('上桌：一大杯美式，配碟和小勺。|Served: a big americano with saucer and spoon.', 3, LA.c.served, { d: 8 })
    ],
    sound: 'pour', loud: function (S) { return S.step <= 1 ? 0.55 : 0; },
    build: function (K, S) {
      counter(K, '#ddd2c2', '#e8eef0');
      var m = amer(S.v, S), mixC = new T.Color(), cw = new T.Color('#b07a46');
      var shot = D.tool(K, 'shot', [1.1, 0, -0.4]);
      var kettle = D.tool(K, 'kettle', [1.25, 0, -0.75]);
      var B = D.make(K, S, { v: 'acup', pos: [-0.45, 0, 0.3], col: '#f6f1e7', band: '#2e5d8a', L: [
        { n: '浓缩|Espresso', c: '#2a1408', ml: function () { return m.esp; }, at: [0, 0.2, 0.9], src: shot, sr: 0.03 },
        { n: '热水|Hot water', c: '#8fc8ee', ml: function () { return m.water; }, at: [1, 0.15, 0.9], src: kettle, sr: 0.03, sc: '#bfe2fa' },
        { n: '碎 crema 泡沫|Broken crema froth', c: '#c99560', kind: 'foam', ml: function () { return m.sh * 3; }, at: [0, 0.2, 0.9], tex: function (x, W) { topTex(x, W, { base: '#c7915c', edge: '#8a5228', bubbles: 1, big: true }); } }] });
      B.L[0].d.mix = B.L[1].d.mix = function () { return B.L[1].p; };
      D.panel(K, S, B, LA.pp, LA.pw, LA.ph, { ry: LA.ry, note: '（实际会混合）|(mixed in the cup)' });
      D.lens(K, LA.lp, 0.55, function (S2) { return S2.step === 3; }, [
        { n: 40, col: '#5a2f14', r: [0.03, 0.05], shape: 'ball', cnt: function () { return clamp(m.esp / (m.esp + m.water) * 3.2); } },
        { n: 46, col: '#6fb6ea', r: [0.02, 0.035], shape: 'ball', cnt: function () { return clamp(0.25 + m.water / 200); } }], { bg: '#f3ead9' });
      K.label('棕＝咖啡物质，蓝＝水|brown = coffee solids, blue = water', [LA.lp[0], LA.lp[1] - 0.72, LA.lp[2]], { from: 3, to: 3 });
      K.label('热水|Hot water', [1.25, 1.0, -0.75], { from: 1, to: 1 });
      D.spoon(K, [0.4, 0.1, 0.95], 2.6, 0.9);
      D.cookie(K, [-1.45, 0.0, 0.9]);
      D.hot(K, B, function (S2) { return S2.step >= 1 && !S2.xray ? 0.5 : 0; });
      K.on(function () {
        m = amer(S.v, S);
        C.brewColor(mixC, clamp(0.25 + m.esp / (m.esp + m.water) * 2.2), null);
        B.L[0].c1.copy(mixC); B.L[1].c1.copy(mixC);
      });
    }
  });


  /* ================= helpers for the drinks below ================= */
  /* geometry of a vessel without building it: millilitres -> real height in cm (for the foam-depth readout) */
  var GT = {};
  function gt(type) {
    if (GT[type]) return GT[type];
    var sp = VS[type], inn = sp.in, n = inn.length, y0 = inn[0][1], y1 = inn[n - 1][1], N = 160, vt = new Float32Array(N + 1), acc = 0, dy = (y1 - y0) / N, i;
    function rad(y) { if (y <= y0) return inn[0][0]; for (var j = 1; j < n; j++) if (y <= inn[j][1]) { var a = inn[j - 1], b = inn[j]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return inn[n - 1][0]; }
    for (i = 0; i < N; i++) { vt[i] = acc; var rr = rad(y0 + (i + 0.5) * dy) * 0.985; acc += Math.PI * rr * rr * dy; }
    vt[N] = acc;
    var per = sp.ml / acc;
    function ml2y(ml) { var v = ml / per; if (v <= 0) return y0; if (v >= acc) return y1; var lo = 0, hi = N; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (vt[mid] <= v) lo = mid; else hi = mid; } return y0 + (lo + (v - vt[lo]) / Math.max(1e-9, vt[lo + 1] - vt[lo])) * dy; }
    return (GT[type] = { ml2y: ml2y, y0: y0, y1: y1, cmPer: sp.cm / (y1 - y0) });
  }
  function hcm(type, ml) { var g = gt(type); return (g.ml2y(ml) - g.y0) * g.cmPer; }
  /* depth in cm of a layer of `ml` sitting on `below` ml (above the rim it keeps going as a dome, roughly) */
  function layCm(type, below, ml) {
    var g = gt(type), cap = VS[type].ml, top = below + ml, h = hcm(type, Math.min(top, cap)) - hcm(type, Math.min(below, cap));
    if (top > cap) { var slope = (hcm(type, cap) - hcm(type, cap * 0.92)) / (cap * 0.08); h += (top - Math.max(below, cap)) * slope * 1.5; }
    return Math.max(0, h);
  }
  /* a drink built at its home position starts at `from` (under the machine) and moves home while u(S) goes 0 -> 1.
     Runs before every other update, so the liquid clipping always uses the new position. */
  function slide(K, B, from, u) {
    var g = B.V.g, home = g.position.clone(), A = H.V(from);
    K.updates.unshift(function (S) { var k = ease(u(S)); g.position.lerpVectors(A, home, k); g.position.y += Math.sin(k * Math.PI) * 0.22; });
  }
  /* the machine's two spouts pouring into a drink wherever it stands */
  function pull(K, S, mach, B, at, o) {
    o = o || {};
    var tgt = new T.Vector3(), wv = new T.Vector3();
    var st = mach.tips.map(function () { var s = C.pour(K, '#3a1d0d'); s.mat.opacity = 0.96; s.mat.transparent = false; s.mat.depthWrite = true; return s; });
    K.on(function () {
      var on = active(at, S), u = prog(at, S);
      B.V.body.getWorldPosition(wv);
      st.forEach(function (s, j) {
        tgt.set(wv.x + (j ? 0.05 : -0.05) * B.V.k, wv.y + B.topY + B.dome, wv.z);
        s.set(mach.tips[j], tgt, on ? 1 : 0, o.r || 0.016);
        C.brewColor(s.mat.color, 0.95 - u * (o.pale || 0.4), null);
      });
    });
  }
  /* a steam wand from a machine side (base) down to its tip; steam puffs while on(S) */
  function wand(K, base, tip, on, o) {
    o = o || {};
    var M = K.m, ch = M.chrome(), mid = [base[0] + (tip[0] - base[0]) * 0.3, base[1] - 0.06, base[2] + (tip[2] - base[2]) * 0.3];
    K.cyl(0.09, 0.09, 0.1, M.black(), [base[0], base[1] + 0.2, base[2] - 0.02], { rx: Math.PI / 2 });
    K.cyl(0.07, 0.07, 0.14, ch, base, { rx: Math.PI / 2 });
    K.rod(base, mid, 0.045, ch); K.rod(mid, tip, 0.032, ch);
    K.cyl(0.02, 0.034, 0.1, ch, [tip[0], tip[1] - 0.04, tip[2]]);
    K.steam([tip[0], tip[1] + (o.dy || 0.32), tip[2]], function (S) { return on(S) ? 0.75 : 0; }, { h: 0.9, r: 0.14, n: 28, size: 0.22, o: 0.45 });
  }
  /* the milk in a jug swells while it is stretched: k(S) 0..1 extra height share */
  function swell(K, t, k) {
    K.on(function (S) {
      if (!t.content) return;
      var e = 1 + k(S), h = t.content.scale.y * e;
      t.content.scale.y = h; t.content.position.y = t.cY + t.cH * h / 2;
    });
  }
  /* the microscope lens for milk: air bubbles, fat globules, protein clusters (+ extra parts) */
  function milkLens(K, pos, when, o) {
    o = o || {};
    return D.lens(K, pos, 0.55, when, [
      { n: 34, col: '#dbe7f2', r: [0.03, 0.06], shape: 'bubble', sz: o.bub, cnt: o.nb },
      { n: 26, col: '#fff6dc', r: [0.016, 0.03], shape: 'ball', cnt: o.fat },
      { n: 18, col: '#e2c48c', r: [0.008, 0.014], shape: 'ball', cnt: o.prot }].concat(o.parts || []), { bg: o.bg || '#fbf5ea' });
  }
  /* a wider 'served' camera than D.cams gives, showing the drink with its props */
  function srv(L, o) { o = o || {}; var G = L.G; return D.frame(G.x - G.outR - (o.l || 0.6), G.x + G.outR + (o.r || 0.6), 0, G.by + G.top + (o.t || 0.3), G.z, o.dir || [0.3, 0.62, 1]); }
  function texOf(f) { return function (x, W, S, xr) { topTex(x, W, typeof f === 'function' ? f(S, xr) : f); }; }
  /* a printed card (menu-style) that stands on the counter */
  function card(K, pos, ry, s1, s2, o) {
    o = o || {};
    var g = K.group(pos); g.rotation.y = ry || 0;
    K.box(0.62, 0.42, 0.03, K.m.matte(o.bg || '#fffaf0'), [0, 0.21, 0], { p: g, r: 0.01 });
    K.box(0.05, 0.3, 0.2, K.m.wood('#7a5234'), [0, 0.06, -0.08], { p: g, r: 0.01, rx: 0.3 });
    K.text(s1, 0.56, 0.13, [0, 0.3, 0.02], { p: g, color: o.c || '#4a2c17' });
    if (s2) K.text(s2, 0.56, 0.11, [0, 0.14, 0.02], { p: g, color: '#8a5a33' });
    return g;
  }
  var TMPC = new T.Color('#5a2e12');
  /* the colour of coffee + milk mixed together, in the real view */
  function mixCol(out, cof, milk) { var r = cof / Math.max(1, cof + milk); return out.set('#efe3cf').lerp(TMPC, clamp(Math.pow(r, 0.75) * 1.25)); }
  H.DK.gt = gt; H.DK.layCm = layCm; H.DK.slide = slide; H.DK.pull = pull; H.DK.wand = wand; H.DK.swell = swell; H.DK.milkLens = milkLens; H.DK.texOf = texOf; H.DK.mixCol = mixCol;

  /* ----- long black ----- */
  function lblack(v, S) { var sh = X(S, 'shots', 2), esp = sh * 20, cr = sh * 4, water = v; return { sh: sh, esp: esp, cr: cr, water: water, total: water + esp + cr, tds: 9 * esp / (esp + water), caf: sh * SHOT }; }
  var LB = lay('cup', [-0.4, 0.165, 0.2], 1);
  H.item({
    id: 'long-black', room: 'espresso', e: '🖤', n: '长黑咖啡（Long black）|Long black',
    what: '先在杯里放热水，再把双份浓缩直接萃取在水面上。材料和美式一样，只是倒的先后相反，所以上面那层金色的 crema 能完整留下，香气更集中。澳大利亚和新西兰的咖啡馆很常见。|Hot water goes into the cup first, then a double espresso is pulled straight on top. It uses the same things as an americano in the opposite order, so the golden crema stays whole on top and the aroma is more concentrated. It is a staple in Australian and New Zealand cafés.',
    how: '浓缩落在热水上，因为比较轻、温度相近，crema 浮在表面，没有被水流冲散。下面的咖啡液慢慢和水混合。美式是浓缩在先、热水从上面冲下，会把 crema 打碎成浅色泡沫。长黑通常水比较少（约 100–120 ml），所以比一般美式浓一点；咖啡因只看浓缩份数。|The espresso lands on the hot water; the crema floats and is not broken up by a jet of water, while the coffee underneath slowly mixes in. In an americano the espresso goes first and hot water is poured on top, which breaks the crema into a pale froth. A long black usually has less water (about 100–120 ml), so it tastes a bit stronger than most americanos; the caffeine depends only on the number of shots.',
    nums: [['热水|Hot water', '约 100–120 ml，约 90 °C|about 100–120 ml at about 90 °C'], ['浓缩|Espresso', '双份约 36–40 g（常用 18 g 粉）|a double, about 36–40 g (from about 18 g)'], ['比例|Ratio', '浓缩 : 水 约 1:2.5–1:3|espresso : water about 1:2.5–1:3'], ['杯子|Cup', '约 150–180 ml|about 150–180 ml']],
    gear: '意式咖啡机、热水（机器热水口或水壶）、约 180 ml 的杯子|Espresso machine, hot water (machine tap or kettle), a cup of about 180 ml',
    method: ['预热杯子，倒入约 100 ml、约 90 °C 的热水。|Warm the cup and pour in about 100 ml of water at about 90 °C.', '把有水的杯子放在冲煮头下面。|Put the cup of water under the group head.', '直接在水面上萃取双份浓缩（约 36–40 g，25–30 秒）。|Pull a double espresso (about 36–40 g, 25–30 s) straight onto the water.', '不要搅拌，先闻 crema 的香气再喝。|Don\'t stir; smell the crema first, then drink.'],
    fixes: [['crema 还是散了|Crema still broke up', '水太满或浓缩离水面太高；水少一点，杯子放近出口。|Too much water or the spouts are far above it; use less water and keep the cup close.'], ['太淡|Too weak', '少放水，约 80–100 ml。|Use less water, about 80–100 ml.'], ['太苦|Too bitter', '水不要滚烫；浓缩本身也别萃取过头。|Don\'t use boiling water, and don\'t over-extract the shot.']],
    year: 1990, place: ['澳大利亚墨尔本|Melbourne, Australia', -37.81, 144.96],
    hist: '长黑在澳大利亚和新西兰的意式咖啡馆里流行起来，大约是 1980–90 年代以后的事，确切起源没有记录。它常被当作“保留 crema 的美式”。|The long black caught on in the espresso cafés of Australia and New Zealand, roughly from the 1980s–90s; its exact origin is not recorded. It is often described as an americano that keeps its crema.',
    facts: ['长黑和美式的材料完全一样，差别只是倒的先后。|A long black and an americano use exactly the same things; only the order differs.', '很多咖啡师会用机器的热水口先放水，再把杯子推到冲煮头下。|Many baristas fill the water from the machine\'s hot-water tap, then slide the cup under the group head.'],
    safety: '热水和刚萃取的浓缩都很烫，杯子要放稳；萃取中不要拆手柄。含咖啡因，小孩不宜。|The hot water and fresh espresso are very hot; keep the cup steady and never remove the handle mid-shot. Contains caffeine, not for children.',
    quiz: [['长黑和美式最大的不同是？|What is the key difference between a long black and an americano?', ['先放水，再放浓缩|Water first, then espresso', '长黑加了牛奶|A long black has milk', '长黑用冷水|A long black uses cold water'], 0, '顺序相反，crema 才不会被冲散。|The reversed order keeps the crema whole.'], ['为什么长黑的 crema 能留住？|Why does a long black keep its crema?', ['浓缩轻轻落在水面，没有被水冲散|The espresso lands gently on the water and is not blasted by a jet', '因为加了糖|Because of sugar', '因为水是冰的|Because the water is iced'], 0, '美式是水从上面冲下来，把 crema 打碎。|In an americano the water jet breaks it.'], ['多加水，咖啡因会变吗？|Does more water change the caffeine?', ['不会，只看浓缩份数|No, only the shots count', '会加倍|It doubles', '会变成零|It drops to zero'], 0, '水只是稀释。|Water only dilutes.']],
    wiki: ['Long black', '長黑咖啡'], media: 'long black coffee crema',
    ctrl: { n: '热水|Hot water', min: 60, max: 150, step: 10, val: 100, unit: 'ml' },
    more: [{ id: 'shots', e: '☕', n: '浓缩份数|Espresso', min: 1, max: 2, step: 1, val: 2, names: ['单份 约 20 ml|Single, about 20 ml', '双份 约 40 ml|Double, about 40 ml'] }],
    out: function (v, S) { var m = lblack(v, S); return [[L_TOTAL, mlTxt(m.total)], ['浓缩 : 水|Espresso : water', '1 : ' + (m.water / m.esp).toFixed(1)], ['浓度|Strength', '约 ' + m.tds.toFixed(1) + ' %|about ' + m.tds.toFixed(1) + ' %'], ['crema', '完整保留 ✓|Kept whole ✓'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['热水先放|Water first', '浓缩落在水上|Espresso on top', 'crema 浮着|Crema floats', '一杯长黑|A long black'],
    view: LB.c.view, powerAt: 1,
    steps: [
      stp('先把约 90 °C 的热水倒进温过的杯子（约 100 ml），杯子已经放在冲煮头下面。|First about 100 ml of water at about 90 °C goes into the warmed cup, already under the group head.', 0, LB.c.build, { d: 6 }),
      stp('再把双份浓缩直接萃取在水面上：浓缩轻轻落下，金色的 crema 浮在最上面。|Then a double espresso is pulled straight onto the water: it lands gently and the golden crema floats on top.', 1, LB.c.build, { cam: [0.9, 2.3, 3.6], at: [-0.4, 1.3, 0.2], d: 8 }),
      stp('X 光侧视（为了比较分开画）：下面是热水，中间是浓缩，最上面是完整的 crema。其实咖啡液会慢慢和水混合。|X-ray side view (drawn apart to compare): hot water below, espresso in the middle and whole crema on top. In the cup the coffee slowly mixes with the water.', 2, LB.c.xray, { xray: true }),
      stp('显微镜看 crema（示意）：细小的二氧化碳气泡和咖啡油滴都还在，所以香气浓。|Crema under the microscope (illustration): the tiny carbon dioxide bubbles and coffee-oil droplets are still there, which is why it smells so rich.', 2, LB.c.lens),
      stp('上桌：右边小杯是先放浓缩再冲水的美式，crema 被冲成浅色碎泡；长黑的 crema 完整。|Served: the little cup on the right is an americano (espresso first, water on top) with broken pale froth; the long black keeps a whole crema.', 3, D.frame(-1.45, 1.95, 0.0, 1.75, 0.6, [0.25, 0.7, 1]), { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step === 1 ? 0.7 : S.step === 0 ? 0.3 : 0; },
    build: function (K, S) {
      counter(K, '#c9bba6', '#efe8de');
      var m = lblack(S.v, S), mixC = new T.Color();
      var mach = D.machine(K, [-0.4, 0, 0.3], { hy: 2.1, body: '#2d4a3e' });
      var kettle = D.tool(K, 'kettle', [1.35, 0, -0.35]);
      var B = D.make(K, S, { v: 'cup', pos: mach.cup, col: '#1d1d20', L: [
        { n: '热水（先放）|Hot water (first)', c: '#8fc8ee', ml: function () { return m.water; }, at: [0, 0.18, 0.85], src: kettle, sr: 0.03, sc: '#bfe2fa' },
        { n: '浓缩（后放）|Espresso (second)', c: '#2a1408', ml: function () { return m.esp; }, at: [1, 0.1, 0.85], src: mach, sr: 0.016 },
        { n: '完整的 crema|Whole crema', c: '#c98a4c', kind: 'foam', ml: function () { return m.cr; }, at: [1, 0.1, 0.85], tex: cremaTex(0.22), mound: 0.012 }] });
      B.L[0].d.mix = B.L[1].d.mix = function () { return B.L[1].p; };
      /* an americano for comparison: crema broken into froth */
      var cmpA = D.make(K, S, { v: 'demi', pos: [1.35, 0, 1.05], k: 0.62, col: '#f6f1e7', L: [{ n: '美式|Americano', c: '#5a3418', ml: 62 }, { n: '碎泡|Froth', c: '#c7915c', kind: 'foam', ml: 4, tex: texOf({ base: '#c7915c', edge: '#8a5228', bubbles: 1, big: true }) }] });
      K.label('美式：crema 被冲散|Americano: crema broken', [1.35, 0.85, 1.05], { from: 4 });
      K.label('长黑：crema 完整|Long black: crema whole', [-0.4, 1.55, 0.35], { from: 1, to: 1 });
      K.label('热水 约 90 °C|Hot water, about 90 °C', [1.0, 1.75, 0.2], { from: 0, to: 0 });
      D.panel(K, S, B, LB.pp, LB.pw, LB.ph, { ry: LB.ry, note: '（实际会慢慢混合）|(slowly mixes in the cup)' });
      cremaLens(K, LB.lp, function (S2) { return S2.step === 3; });
      K.label('气泡和油滴还在（示意）|Bubbles and oil kept (illustration)', [LB.lp[0], LB.lp[1] - 0.72, LB.lp[2]], { from: 3, to: 3 });
      D.spoon(K, [0.5, 0.24, 0.75], 2.5, 0.85);
      D.hot(K, B, function (S2) { return S2.step >= 1 && !S2.xray ? 0.45 : 0; });
      K.on(function () {
        m = lblack(S.v, S); cmpA.V.g.visible = !S.xray;
        mixC.set('#8fc8ee').lerp(TMPC, clamp(0.35 + m.esp / (m.esp + m.water) * 2.2)); mixC.lerp(TMPC, 0.4);
        B.L[0].c1.copy(mixC); B.L[1].c1.copy(mixC);
      });
    }
  });

  /* ----- espresso macchiato ----- */
  function macc(v) { var esp = 25, cr = 5, foam = 6 * v; return { esp: esp, cr: cr, foam: foam, milk: foam * 0.35, total: esp + cr + foam, caf: SHOT, cm: layCm('demi', esp + cr, foam) }; }
  var MCA = [-0.75, 0.165, -0.45], LM = lay('demi', [0.35, 0, 0.75], 1.05);
  H.item({
    id: 'macchiato', room: 'espresso', e: '⚪', n: '玛奇朵（意式浓缩玛奇朵）|Macchiato (espresso macchiato)',
    what: '一份浓缩上面，只加一小勺奶泡“做个记号”。“Macchiato” 是意大利语“有斑点的、做了记号的”。它几乎还是一杯浓缩，只是奶泡把最冲的苦味柔和了一点。（和很多连锁店的“焦糖玛奇朵”不是同一种东西。）|A single espresso "marked" with a spoonful of milk foam. "Macchiato" is Italian for "stained" or "marked". It is still almost an espresso; the foam just softens the sharpest edge. (Not the same as the big sweet "caramel macchiato" sold by some chains.)',
    how: '奶泡大部分是空气，只含很少的液体牛奶，所以一勺奶泡几乎不会稀释咖啡，只在中间留下一个白点。奶泡里的蛋白质包着小气泡，浮在 crema 上面；第一口先碰到奶泡，再喝到浓缩。有人用小奶缸直接倒一点点，也有人用勺子舀，结果都是“一点点奶”。|Foam is mostly air with very little liquid milk, so a spoonful hardly dilutes the coffee: it just leaves a white spot in the middle. Milk proteins hold the tiny bubbles so the foam floats on the crema; the first sip meets the foam, then the espresso. Some baristas pour a dash from a small jug, others spoon it; either way it is just a touch of milk.',
    nums: [['浓缩|Espresso', '单份约 25–30 ml（7–9 g 粉）|a single, about 25–30 ml (7–9 g coffee)'], ['奶泡|Foam', '1–2 小勺，约 5–15 ml|1–2 teaspoons, about 5–15 ml'], ['奶温|Milk', '约 55–65 °C|about 55–65 °C'], ['杯子|Cup', '60–90 ml 小杯|a 60–90 ml demitasse']],
    gear: '意式咖啡机、小奶缸、冷牛奶、小勺、温过的小杯|Espresso machine, small milk jug, cold milk, teaspoon, warm demitasse',
    method: ['预热小杯，萃取一份浓缩（约 25–30 ml）。|Warm a demitasse and pull a single espresso (about 25–30 ml).', '在小奶缸里打一点奶泡，多打发几秒让泡沫比较厚。|Steam a little milk in a small jug, stretching a few seconds longer for thicker foam.', '敲一敲奶缸，让大泡泡破掉。|Tap the jug to pop any big bubbles.', '用小勺舀 1–2 勺奶泡放在浓缩中间。|Spoon 1–2 teaspoons of foam onto the middle of the espresso.', '马上喝，趁 crema 和奶泡都还在。|Drink at once, while the crema and foam are fresh.'],
    fixes: [['白色一大片，像小卡布|A big white cap, like a mini cappuccino', '奶泡太多，一勺就够。|Too much foam; one spoon is enough.'], ['奶泡马上沉下去|Foam sinks at once', '奶泡太稀；多打发一点，让它厚一些。|The foam is too thin; stretch it a bit more so it is thicker.'], ['浓缩变凉|Espresso goes cold', '先打好奶再萃取，或动作快一点。|Steam the milk first, or work faster.']],
    year: 1950, place: ['意大利米兰|Milan, Italy', 45.46, 9.19],
    hist: '玛奇朵是意大利咖啡吧的传统点法，大约在 20 世纪中期已经很常见，确切起源没有记录（年份是大概）。常见的说法是：上面的奶泡记号让服务员分辨出“加了一点奶”的那杯浓缩。|The macchiato is a traditional Italian bar order, common by around the mid-20th century; its exact origin is not recorded (the year is approximate). The usual story is that the mark of foam let waiters tell the "touch of milk" espresso apart.',
    facts: ['“Latte macchiato” 刚好相反：是牛奶被一点浓缩“做了记号”。|A "latte macchiato" is the opposite: milk marked with a little espresso.', '在意大利点 “macchiato”，得到的是一小杯，不是大杯甜饮。|Order a "macchiato" in Italy and you get a tiny cup, not a big sweet drink.'],
    safety: '蒸汽棒和刚打的奶很烫，蒸汽嘴要在奶里才开；浓缩也很烫。含咖啡因，小孩不宜。|The steam wand and fresh milk are very hot; only open the steam with the tip in the milk. The espresso is hot too. Contains caffeine, not for children.',
    quiz: [['“Macchiato” 是什么意思？|What does "macchiato" mean?', ['做了记号的、有斑点的|Marked or stained', '冰的|Iced', '很大杯|Very large'], 0, '浓缩被一点奶泡“做了记号”。|The espresso is marked with a little foam.'], ['为什么一勺奶泡几乎不会冲淡浓缩？|Why does a spoon of foam barely dilute the shot?', ['奶泡大部分是空气|Foam is mostly air', '奶泡是冷的|Foam is cold', '奶泡会沉到杯底|Foam sinks to the bottom'], 0, '里面的液体牛奶很少。|There is very little liquid milk in it.'], ['意式玛奇朵用多大的杯子？|What size cup does an espresso macchiato use?', ['60–90 ml 小杯|A 60–90 ml demitasse', '500 ml 大杯|A 500 ml mug', '高玻璃杯|A tall glass'], 0, '它基本还是一杯浓缩。|It is still basically an espresso.']],
    wiki: ['Caffè macchiato', '玛奇朵咖啡'], media: 'espresso macchiato demitasse',
    ctrl: { n: '奶泡|Foam', min: 1, max: 3, step: 1, val: 1, names: ['1 小勺|1 teaspoon', '2 小勺|2 teaspoons', '3 小勺（太多了）|3 teaspoons (too much)'] },
    out: function (v) { var m = macc(v); return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk)], [L_FOAM, cmTxt(m.cm)], ['看起来|Looks like', v < 3 ? '中间一个白点 ✓|A white spot in the middle ✓' : '白色盖子，像小卡布|A white cap, like a mini cappuccino'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['一份浓缩|A single shot', '一勺奶泡|A spoon of foam', '做个记号|The mark', '一小杯|A tiny cup'],
    view: LM.c.view, powerAt: 0,
    steps: [
      stp('浓缩直接萃取进温过的小杯，约 25 ml，上面是一层 crema。|A single espresso, about 25 ml, is pulled straight into the warm demitasse, with crema on top.', 0, D.frame(-2.0, 0.55, 0.0, 2.3, -0.45, [0.4, 0.3, 1]), { d: 6 }),
      stp('杯子移到前面。从刚打好的奶泡里舀一小勺，放在浓缩正中间：这就是“记号”。|The cup moves to the front. A teaspoon of freshly steamed foam is placed in the middle of the shot: the "mark".', 1, D.frame(-0.55, 1.85, 0.0, 1.55, 0.5, [0.25, 0.55, 1]), { d: 8 }),
      stp('X 光侧视：浓缩、crema，上面一点点奶泡。卡片上可以看到牛奶只占很小一部分。|X-ray side view: espresso, crema and a little foam on top. The card shows how small the milk share is.', 2, LM.c.xray, { xray: true }),
      stp('显微镜（示意）：白色的是奶泡的小气泡，被牛奶蛋白质包住；棕色的是 crema 的气泡和油滴。|Microscope (illustration): the white ones are foam bubbles wrapped in milk protein; the brown ones are crema bubbles and oil.', 2, LM.c.lens),
      stp('上桌：小杯配碟、小勺和一杯水。中间一个白点，一两口喝完。|Served: a demitasse with saucer, spoon and a glass of water. One white spot; drink it in a sip or two.', 3, LM.c.served, { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step === 0 ? 0.7 : 0; },
    build: function (K, S) {
      counter(K, '#d6ccbd', '#f1ebe1');
      var m = macc(S.v);
      var mach = D.machine(K, [-0.75, 0, -0.35], { hy: 1.8, body: '#e6ddcc' });
      D.tool(K, 'jug', [1.3, 0, 0.05], { s: 0.75, col: '#fffaf2' });
      var spoon = D.tool(K, 'spoon', [1.25, 0.62, 0.05], { col: '#fffaf2' });
      var B = D.make(K, S, { v: 'demi', pos: [0.35, 0, 0.75], k: 1.05, col: '#fbfaf6', L: [
        { n: '浓缩|Espresso', c: '#2a1408', ml: m.esp, at: [0, 0.15, 0.8] },
        { n: 'crema', c: '#c98a4c', kind: 'foam', ml: m.cr, at: [0, 0.15, 0.8], tex: cremaTex(0.3) },
        { n: '奶泡（记号）|Foam (the mark)', c: '#fbf6ec', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.3, 0.8], src: spoon, mound: 0.05,
          tex: function (x, W, S2) { topTex(x, W, { crema: 0.3, dot: 0.8 + (S2.v - 1) * 0.75 }); }, key: function (S2) { return 'd' + S2.v; } }] });
      slide(K, B, MCA, function (S2) { return prog1([0, 0.84, 1], S2); });
      pull(K, S, mach, B, [0, 0.15, 0.8]);
      K.label('一小勺奶泡|A spoon of foam', [1.25, 1.1, 0.05], { from: 1, to: 1 });
      K.label('记号|The mark', [0.35, 1.35, 0.85], { from: 4 });
      D.panel(K, S, B, LM.pp, LM.pw, LM.ph, { ry: LM.ry });
      D.lens(K, LM.lp, 0.55, function (S2) { return S2.step === 3; }, [
        { n: 30, col: '#eef4fa', r: [0.03, 0.055], shape: 'bubble' },
        { n: 18, col: '#c98a4c', r: [0.025, 0.05], shape: 'bubble' },
        { n: 14, col: '#d9a040', r: [0.02, 0.04], shape: 'ball' },
        { n: 16, col: '#fff6dc', r: [0.012, 0.022], shape: 'ball' }], { bg: '#e8c79b' });
      K.label('白＝奶泡，棕＝crema|white = foam, brown = crema', [LM.lp[0], LM.lp[1] - 0.72, LM.lp[2]], { from: 3, to: 3 });
      D.water(K, [-0.6, 0, 1.0], 0.85);
      D.sugar(K, [1.0, 0.0, 1.2], 2);
      D.hot(K, B, function (S2) { return S2.step === 4 ? 0.4 : 0; });
      K.on(function () { m = macc(S.v); });
    }
  });

  /* ----- cortado ----- */
  function cort(v) { var esp = 36, cr = 4, milk = v, foam = 3 + v * 0.06; return { esp: esp, cr: cr, milk: milk, foam: foam, total: esp + cr + milk + foam, caf: 2 * SHOT, cm: layCm('gib', esp + cr + milk, foam) }; }
  var CTA = [-0.8, 0.165, -0.5], LC = lay('gib', [0.3, 0.03, 0.7], 1.05, { ph: 2.35 });
  H.item({
    id: 'cortado', room: 'espresso', e: '✂️', n: '可塔多（Cortado）|Cortado',
    what: '西班牙语 “cortar” 是“切”：用差不多等量的温牛奶把双份浓缩“切”一下，压住它的酸和苦。奶泡很少，通常装在约 120–150 ml 的小玻璃杯里，比卡布奇诺小、比玛奇朵多奶。|From the Spanish "cortar", to cut: a double espresso "cut" with about the same amount of warm milk, which tames its sharpness. There is very little foam, and it is usually served in a small glass of about 120–150 ml: smaller than a cappuccino, milkier than a macchiato.',
    how: '浓缩和牛奶大约 1:1。牛奶只加热到约 55–60 °C，几乎不打发，所以口感是顺滑的液体，不是绵密的奶泡。牛奶的脂肪和蛋白质会包住一部分苦味和酸味物质，所以喝起来更圆润，但咖啡味仍然很明显。|Espresso and milk at about 1:1. The milk is only warmed to about 55–60 °C with hardly any air, so the texture is silky liquid, not thick foam. Milk fat and proteins wrap some of the bitter and sour compounds, so it tastes rounder while the coffee still leads.',
    nums: [['浓缩|Espresso', '双份约 36 ml|a double, about 36 ml'], ['温牛奶|Warm milk', '约 30–60 ml，55–60 °C|about 30–60 ml at 55–60 °C'], ['比例|Ratio', '约 1:1（1:0.5–1:2）|about 1:1 (1:0.5–1:2)'], ['奶泡|Foam', '很薄，约 0.5 cm 以下|very thin, under about 0.5 cm'], ['杯子|Glass', '约 120–150 ml|about 120–150 ml']],
    gear: '意式咖啡机、小奶缸、牛奶、约 135 ml 的小玻璃杯|Espresso machine, small milk jug, milk, a 135 ml glass',
    method: ['预热小玻璃杯，萃取双份浓缩（约 36 ml）到杯里。|Warm the glass and pull a double espresso (about 36 ml) into it.', '奶缸里放约 60 ml 冷牛奶，蒸汽嘴放深一点，只打发 1 秒左右。|Put about 60 ml of cold milk in the jug, tip deep, and stretch for only about a second.', '加热到约 55–60 °C（手摸温热），关蒸汽。|Heat to about 55–60 °C (warm to the hand), then close the steam.', '敲一敲、转一转，倒入约等量的温奶。|Tap, swirl, and pour in about the same volume of milk.', '马上喝。|Drink straight away.'],
    fixes: [['奶泡太多，像小卡布|Too much foam, like a small cappuccino', '少打发，蒸汽嘴一开始就放深。|Stretch less; start with the tip deeper.'], ['咖啡味太淡|Coffee taste too faint', '牛奶太多，回到约 1:1。|Too much milk; go back to about 1:1.'], ['太烫拿不住玻璃杯|Glass too hot to hold', '牛奶不要超过约 60 °C；拿杯子下面。|Keep the milk under about 60 °C; hold it near the base.']],
    year: 1950, place: ['西班牙马德里|Madrid, Spain', 40.42, -3.7],
    hist: '可塔多是西班牙咖啡吧的日常咖啡，大约在 20 世纪中期已经很普遍，确切起源没有记录（年份是大概）。在葡萄牙、拉丁美洲也有类似的“剪一下”的咖啡；美国一些咖啡馆后来流行用小玻璃杯装它。|The cortado is an everyday coffee in Spanish bars, common by around the mid-20th century; its exact origin is not recorded (the year is approximate). Portugal and Latin America have similar "cut" coffees, and cafés in the US later made it popular in a small glass.',
    facts: ['在西班牙，加炼奶的版本叫 “café bombón”。|In Spain, the version with condensed milk is called "café bombón".', '可塔多的咖啡因和一杯双份浓缩一样，只是更顺口。|A cortado has the same caffeine as a double espresso; it is just smoother.'],
    safety: '玻璃杯装热饮会烫手，拿杯子下半部分；蒸汽棒和刚打的奶很烫。含咖啡因，小孩不宜。|A glass of hot coffee gets hot; hold it near the base. The steam wand and fresh milk are hot. Contains caffeine, not for children.',
    quiz: [['“Cortado” 的意思是？|What does "cortado" mean?', ['切过的|Cut', '冰的|Iced', '很甜的|Very sweet'], 0, '浓缩被等量的奶“切”一下。|The espresso is "cut" with milk.'], ['可塔多的浓缩和牛奶大约是多少比例？|About what is the espresso-to-milk ratio?', ['约 1:1|about 1:1', '约 1:10|about 1:10', '只有咖啡|coffee only'], 0, '大约一样多。|About the same amount.'], ['可塔多的奶泡应该怎样？|What should the foam be like?', ['很薄，几乎没有|Very thin, almost none', '很厚，像云|Thick like a cloud', '冰的|Iced'], 0, '牛奶几乎不打发。|The milk is barely stretched.']],
    wiki: ['Cortado', '可塔朵'], media: 'cortado coffee glass',
    ctrl: { n: '温牛奶|Warm milk', min: 20, max: 80, step: 5, val: 40, unit: 'ml' },
    out: function (v) { var m = cort(v); return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk + m.foam * 0.4)], [L_FOAM, cmTxt(m.cm)], ['口感|Taste', v < 30 ? '很浓，接近玛奇朵|Strong, close to a macchiato' : v <= 55 ? '浓而顺滑 ✓|Strong and silky ✓' : '偏淡，像小拿铁|Milder, like a small latte'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['双份浓缩|Double espresso', '温牛奶（几乎不打发）|Warm milk (barely foamed)', '约 1:1|About 1:1', '一小杯|A small glass'],
    view: LC.c.view, powerAt: 0,
    steps: [
      stp('双份浓缩直接萃取进温过的小玻璃杯，约 36 ml。|A double espresso, about 36 ml, is pulled straight into the warm little glass.', 0, D.frame(-2.0, 0.5, 0.0, 2.3, -0.5, [0.4, 0.3, 1]), { d: 6 }),
      stp('杯子移到前面，倒入差不多一样多的温牛奶（约 55–60 °C），只有一层很薄的奶泡。|The glass moves to the front and about the same amount of warm milk (about 55–60 °C) goes in, with only a very thin foam.', 1, D.frame(-0.4, 1.9, 0.0, 1.8, 0.5, [0.2, 0.4, 1]), { d: 8 }),
      stp('X 光侧视：浓缩、crema、温牛奶，最上面薄薄一层奶泡。卡片写着每层的毫升数。|X-ray side view: espresso, crema, warm milk and a thin skin of foam. The card gives each layer in ml.', 2, LC.c.xray, { xray: true }),
      stp('显微镜（示意）：牛奶的脂肪球（黄白）和蛋白质（黄）包住了咖啡颗粒（棕），所以味道变圆润；小气泡很少。|Microscope (illustration): milk fat globules (cream) and proteins (yellow) wrap coffee particles (brown), which rounds the taste; there are few bubbles.', 2, LC.c.lens),
      stp('上桌：小玻璃杯放在金属托盘上，旁边一杯水和一包糖。|Served: the little glass on a metal tray, with a glass of water and a sugar packet.', 3, srv(LC, { l: 1.0, r: 0.7 }), { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step === 0 ? 0.7 : 0; },
    build: function (K, S) {
      counter(K, '#b9a68f', '#efe3d2');
      var M = K.m, m = cort(S.v), mixC = new T.Color();
      var mach = D.machine(K, [-0.8, 0, -0.4], { hy: 1.8, body: '#8a2f24' });
      K.box(1.1, 0.03, 0.8, M.steel(), [0.3, 0.015, 0.7], { r: 0.012 });
      var jug = D.tool(K, 'jug', [1.35, 0, 0.0], { s: 0.8, col: '#f8f0e2' });
      var B = D.make(K, S, { v: 'gib', pos: [0.3, 0.03, 0.7], k: 1.05, L: [
        { n: '浓缩|Espresso', c: '#2a1408', ml: m.esp, at: [0, 0.15, 0.8] },
        { n: 'crema', c: '#c98a4c', kind: 'foam', ml: m.cr, at: [0, 0.15, 0.8], tex: cremaTex(0.3) },
        { n: '温牛奶|Warm milk', c: '#f6eee0', ml: function () { return m.milk; }, at: [1, 0.15, 0.8], src: jug, sr: 0.03 },
        { n: '薄奶泡|Thin foam', c: '#fffaf1', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.72, 0.85], src: jug, sr: 0.022, mound: 0.01,
          tex: texOf({ base: '#f2e2c8', edge: '#b98250', bubbles: 0.5, ring: 'rgba(170,110,60,.55)' }) }] });
      slide(K, B, CTA, function (S2) { return prog1([0, 0.84, 1], S2); });
      pull(K, S, mach, B, [0, 0.15, 0.8]);
      B.L[0].d.mix = B.L[1].d.mix = B.L[2].d.mix = function () { return B.L[2].p; };
      K.label('温牛奶 约 1:1|Warm milk, about 1:1', [1.3, 1.25, 0.1], { from: 1, to: 1 });
      K.label('可塔多|Cortado', [0.3, 1.45, 0.8], { from: 4 });
      D.panel(K, S, B, LC.pp, LC.pw, LC.ph, { ry: LC.ry });
      milkLens(K, LC.lp, function (S2) { return S2.step === 3; }, { nb: function () { return 0.25; }, parts: [{ n: 22, col: '#5a2f14', r: [0.02, 0.035], shape: 'ball' }] });
      K.label('脂肪球包住咖啡颗粒（示意）|Fat globules wrap coffee bits (illustration)', [LC.lp[0], LC.lp[1] - 0.72, LC.lp[2]], { from: 3, to: 3 });
      D.water(K, [-0.55, 0.03, 0.85], 0.8);
      K.box(0.32, 0.02, 0.16, M.matte('#f3ead9'), [0.75, 0.04, 1.0], { r: 0.008, ry: 0.4 });
      K.box(0.12, 0.021, 0.16, M.matte('#b5533c'), [0.75, 0.041, 1.0], { r: 0.004, ry: 0.4 });
      D.spoon(K, [0.65, 0.04, 0.45], 2.8, 0.7);
      D.hot(K, B, function (S2) { return S2.step === 4 ? 0.35 : 0; });
      K.on(function () { m = cort(S.v); mixCol(mixC, m.esp, m.milk); B.L[0].c1.copy(mixC); B.L[1].c1.copy(mixC); B.L[2].c1.copy(mixC); });
    }
  });

  /* ----- piccolo ----- */
  function picc(v, S) { var r = X(S, 'shot', 0), esp = r ? 30 : 20, cr = r ? 4 : 3, milk = v, foam = 4 + v * 0.05; return { r: r, esp: esp, cr: cr, milk: milk, foam: foam, total: esp + cr + milk + foam, caf: r ? SHOT : SHOT * 0.85, cm: layCm('picc', esp + cr + milk, foam) }; }
  var PCA = [-0.85, 0.165, -0.55], LP = lay('picc', [0.3, 0.06, 0.75], 1.1, { ph: 2.35 });
  H.item({
    id: 'piccolo', room: 'espresso', e: '🥃', n: '短笛拿铁（Piccolo）|Piccolo (piccolo latte)',
    what: '“Piccolo” 是意大利语“小”。在澳大利亚，它是一杯迷你拿铁：一份芮斯崔朵（约 20 ml）加约 60 ml 温热的丝滑牛奶，装在约 90 ml 的小玻璃杯里。咖啡味比大杯拿铁浓得多，但仍然顺口。|"Piccolo" is Italian for "small". In Australia it means a mini latte: one ristretto (about 20 ml) topped with about 60 ml of silky warm milk in a small glass of about 90 ml. It tastes much more of coffee than a big latte, yet stays smooth.',
    how: '芮斯崔朵比较甜、稠，苦味少，所以即使奶不多也不会太冲。牛奶像拿铁一样打一点点空气，做出薄薄一层微奶泡（约 0.5–1 cm），倒进小杯里，咖啡和奶混成浓浓的焦糖色。因为杯子小，牛奶比例只有大杯拿铁的大约四分之一到一半。|A ristretto is sweet and thick with little bitterness, so even with not much milk it is not harsh. The milk is stretched a little, as for a latte, to make a thin layer of microfoam (about 0.5–1 cm). In the small glass the coffee and milk blend into a deep caramel colour. Because the glass is small, there is only about a quarter to half the milk of a big latte.',
    nums: [['咖啡|Coffee', '一份芮斯崔朵约 15–20 ml（有的用单份浓缩）|one ristretto, about 15–20 ml (some use a single espresso)'], ['牛奶|Milk', '约 50–70 ml，55–60 °C|about 50–70 ml at 55–60 °C'], ['奶泡|Foam', '约 0.5–1 cm|about 0.5–1 cm'], ['杯子|Glass', '约 90 ml 小玻璃杯|a glass of about 90 ml']],
    gear: '意式咖啡机、小奶缸、牛奶、约 90 ml 小玻璃杯|Espresso machine, small milk jug, milk, a 90 ml glass',
    method: ['预热小玻璃杯，萃取一份芮斯崔朵（约 20 ml）进杯。|Warm the little glass and pull one ristretto (about 20 ml) into it.', '小奶缸放约 100 ml 冷牛奶，打发 1–2 秒，再加热到约 60 °C。|Put about 100 ml of cold milk in a small jug, stretch 1–2 s, then heat to about 60 °C.', '敲、转让表面亮滑。|Tap and swirl until glossy.', '倒入约 60 ml，可以拉一个小心形。|Pour about 60 ml; you can finish with a small heart.', '马上喝。|Serve at once.'],
    fixes: [['太淡，像普通拿铁|Too weak, like an ordinary latte', '牛奶太多，或咖啡只有一点；用约 60 ml 奶。|Too much milk or too little coffee; use about 60 ml milk.'], ['太酸|Too sour', '芮斯崔朵太快、太短；磨细一点。|The ristretto ran too fast and short; grind a bit finer.'], ['奶太多浪费|Wasting milk', '用最小的奶缸，少打一点。|Use the smallest jug and steam less.']],
    year: 2005, place: ['澳大利亚悉尼|Sydney, Australia', -33.87, 151.21],
    hist: '短笛拿铁据说最早是悉尼的咖啡师为了每天试豆子而做的小杯拿铁，大约在 2000 年代流行起来；这个说法流传很广，但没有确切的记录（年份是大概）。|The piccolo is said to have started with Sydney baristas who made small lattes to taste each day\'s coffee, and it became popular around the 2000s. The story is widely told, but there is no exact record (the year is approximate).',
    facts: ['短笛拿铁的咖啡因和一份芮斯崔朵差不多（粗估约 50–65 mg）。|A piccolo has about the caffeine of one ristretto (very roughly 50–65 mg).', '在意大利点 “piccolo” 不一定得到同样的东西，这是澳大利亚的叫法。|Ordering a "piccolo" in Italy will not necessarily get you this: it is an Australian name.'],
    safety: '小玻璃杯装热饮会烫，拿杯子下半部分；蒸汽棒很烫。含咖啡因，小孩不宜。|A small glass of hot coffee gets hot; hold it near the base. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['短笛拿铁的咖啡底通常是什么？|What coffee base does a piccolo usually use?', ['一份芮斯崔朵|One ristretto', '一壶手冲|A pot of filter coffee', '冷萃|Cold brew'], 0, '芮斯崔朵甜而稠。|A ristretto is sweet and thick.'], ['短笛拿铁大约多大？|About how big is a piccolo?', ['约 90 ml|about 90 ml', '约 500 ml|about 500 ml', '约 20 ml|about 20 ml'], 0, '是迷你拿铁。|It is a mini latte.'], ['为什么短笛拿铁比大杯拿铁咖啡味浓？|Why does a piccolo taste more of coffee than a big latte?', ['牛奶比较少|There is less milk', '加了更多糖|More sugar', '它是冰的|It is iced'], 0, '同样的咖啡，牛奶少很多。|Similar coffee, much less milk.']],
    wiki: ['Piccolo latte', '拿鐵咖啡'], media: 'piccolo latte glass',
    ctrl: { n: '牛奶|Milk', min: 30, max: 70, step: 5, val: 55, unit: 'ml' },
    more: [{ id: 'shot', e: '☕', n: '咖啡底|Coffee base', min: 0, max: 1, step: 1, val: 0, names: ['芮斯崔朵 约 20 ml|Ristretto, about 20 ml', '单份浓缩 约 30 ml|Single espresso, about 30 ml'] }],
    out: function (v, S) { var m = picc(v, S); return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk + m.foam * 0.4)], [L_FOAM, cmTxt(m.cm)], ['装得下吗|Fits the glass?', m.total <= 92 ? '刚好 ✓|Fits ✓' : '太满了|Too full'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['一份芮斯崔朵|One ristretto', '丝滑温奶|Silky warm milk', '迷你拿铁|A mini latte', '上桌|Served'],
    view: LP.c.view, powerAt: 0,
    steps: [
      stp('一份芮斯崔朵直接萃取进约 90 ml 的小玻璃杯，只有约 20 ml。|One ristretto, only about 20 ml, is pulled straight into a small glass of about 90 ml.', 0, D.frame(-2.0, 0.45, 0.0, 2.3, -0.55, [0.4, 0.3, 1]), { d: 6 }),
      stp('杯子移到木板上，倒入约 60 ml 丝滑温奶，最上面一层薄薄的微奶泡。|The glass moves onto the board and about 60 ml of silky warm milk goes in, with a thin layer of microfoam on top.', 1, D.frame(-0.45, 1.85, 0.0, 1.6, 0.6, [0.2, 0.45, 1]), { d: 8 }),
      stp('X 光侧视：芮斯崔朵、crema、温奶和微奶泡。卡片写着每层的毫升数。|X-ray side view: ristretto, crema, warm milk and microfoam. The card gives each layer in ml.', 2, LP.c.xray, { xray: true }),
      stp('显微镜（示意）：微奶泡里的小气泡又小又均匀，被牛奶蛋白质包住，所以表面亮滑。|Microscope (illustration): the bubbles in microfoam are tiny and even, wrapped in milk protein, which is why the surface is glossy.', 2, LP.c.lens),
      stp('上桌：小杯放在木板上，旁边是大杯拿铁。短笛拿铁只有它的大约三分之一大。|Served on a wooden board next to a big latte: the piccolo is only about a third of its size.', 3, D.frame(-1.75, 1.0, 0.0, 1.9, 0.75, [0.3, 0.55, 1]), { d: 8 })
    ],
    sound: 'pump', loud: function (S) { return S.step === 0 ? 0.7 : 0; },
    build: function (K, S) {
      counter(K, '#cdbfa9', '#e9eef0');
      var M = K.m, m = picc(S.v, S), mixC = new T.Color();
      var mach = D.machine(K, [-0.85, 0, -0.45], { hy: 1.8, body: '#4f6a7a' });
      K.box(1.0, 0.06, 0.7, M.wood('#a8743f'), [0.3, 0.03, 0.75], { r: 0.02 });
      var jug = D.tool(K, 'jug', [1.35, 0, 0.0], { s: 0.7, col: '#f8f0e2' });
      var B = D.make(K, S, { v: 'picc', pos: [0.3, 0.06, 0.75], k: 1.1, L: [
        { n: '芮斯崔朵|Ristretto', c: '#2a1408', ml: function () { return m.esp; }, at: [0, 0.15, 0.8] },
        { n: 'crema', c: '#c98a4c', kind: 'foam', ml: function () { return m.cr; }, at: [0, 0.15, 0.8], tex: cremaTex(0.3) },
        { n: '温奶|Warm milk', c: '#f6eee0', ml: function () { return m.milk; }, at: [1, 0.15, 0.75], src: jug, sr: 0.026 },
        { n: '微奶泡|Microfoam', c: '#fffaf1', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.66, 0.85], src: jug, sr: 0.02, mound: 0.015,
          tex: texOf({ base: '#f6ead6', edge: '#a8693a', bubbles: 0.3, ring: 'rgba(160,100,55,.6)' }) }] });
      slide(K, B, PCA, function (S2) { return prog1([0, 0.84, 1], S2); });
      pull(K, S, mach, B, [0, 0.15, 0.8], { r: 0.014 });
      B.L[0].d.mix = B.L[1].d.mix = B.L[2].d.mix = function () { return B.L[2].p; };
      /* a big latte for comparison */
      D.make(K, S, { v: 'tall', pos: [-1.35, 0, 1.0], k: 0.72, L: [{ n: '浓缩|Espresso', c: '#2a1408', r: '#c9a077', ml: 36 }, { n: '牛奶|Milk', c: '#f6eee0', r: '#d8b48a', ml: 220 }, { n: '奶泡|Foam', c: '#fffaf1', kind: 'foam', ml: 25, tex: texOf({ base: '#f6ead6', edge: '#c7915c', bubbles: 0.3 }) }] });
      K.label('大杯拿铁（对比）|Big latte (compare)', [-1.35, 1.95, 1.0], { from: 4 });
      K.label('短笛 约 80 ml|Piccolo, about 80 ml', [0.3, 1.45, 0.85], { from: 1 });
      D.panel(K, S, B, LP.pp, LP.pw, LP.ph, { ry: LP.ry });
      milkLens(K, LP.lp, function (S2) { return S2.step === 3; }, { nb: function () { return 0.9; }, bub: function () { return 0.8; } });
      K.label('小而均匀的气泡（示意）|Tiny, even bubbles (illustration)', [LP.lp[0], LP.lp[1] - 0.72, LP.lp[2]], { from: 3, to: 3 });
      D.cookie(K, [0.7, 0.06, 1.0], '#d3a062');
      D.hot(K, B, function (S2) { return S2.step === 4 ? 0.35 : 0; });
      K.on(function () { m = picc(S.v, S); mixCol(mixC, m.esp, m.milk); mixC.lerp(TMPC, 0.12); B.L[0].c1.copy(mixC); B.L[1].c1.copy(mixC); B.L[2].c1.copy(mixC); });
    }
  });

  /* ----- affogato ----- */
  function affo(v, S) { var sc = X(S, 'scoops', 1), esp = 30, g = sc * 55, melt = clamp(0.06 + v * 0.17); return { sc: sc, esp: esp, g: g, melt: melt, caf: SHOT, temp: Math.round(70 - 45 * clamp(v / 3) * (0.6 + 0.4 * sc / 2)) }; }
  var LF = lay('coupe', [0.15, 0, 0.6], 1, { pw: 1.5, ph: 2.5 });
  H.item({
    id: 'affogato', room: 'espresso', e: '🍨', n: '阿芙佳朵（Affogato）|Affogato',
    what: '“Affogato” 是意大利语“淹没”：把一份热浓缩直接浇在一球香草冰淇淋上，一半是甜点，一半是咖啡。热和冷、苦和甜同时出现，冰淇淋慢慢融化成一层咖啡奶霜。|"Affogato" means "drowned" in Italian: a hot shot of espresso poured straight over a scoop of vanilla ice cream. Half dessert, half coffee: hot and cold, bitter and sweet at once, as the ice cream slowly melts into a coffee cream.',
    how: '约 90 °C 的浓缩碰到约 −12 °C 的冰淇淋，热量马上让表面融化，咖啡顺着冰淇淋流下去，在杯底积成一小池。冰淇淋里有很多小冰晶、脂肪和空气：冰晶融化成水，脂肪让咖啡变得像奶霜一样滑。越等越融，冷热的对比越少，所以最好马上吃。|Espresso at about 90 °C meets ice cream at about −12 °C. The heat melts the surface at once and the coffee runs down the scoop to pool at the bottom. Ice cream holds many tiny ice crystals, fat and air: the crystals melt into water and the fat turns the coffee creamy. The longer you wait, the more it melts and the less hot-cold contrast is left, so eat it straight away.',
    nums: [['冰淇淋|Ice cream', '一球约 50–60 g 香草冰淇淋|one scoop, about 50–60 g of vanilla'], ['浓缩|Espresso', '一份约 25–35 ml，刚萃取的|one fresh shot, about 25–35 ml'], ['杯子|Glass', '冰过的小玻璃杯或碗|a chilled small glass or bowl'], ['什么时候吃|When to eat', '马上，1–2 分钟内|at once, within 1–2 minutes']],
    gear: '浓缩（咖啡机或摩卡壶）、香草冰淇淋、冰淇淋勺、冰过的小杯、小勺|Espresso (machine or moka pot), vanilla ice cream, scoop, a chilled glass, a spoon',
    method: ['把小玻璃杯放进冰箱冷冻约 10 分钟。|Chill the small glass in the freezer for about 10 minutes.', '挖一球圆圆的香草冰淇淋放进杯里。|Scoop a round ball of vanilla ice cream into it.', '萃取一份浓缩（约 30 ml）。|Pull one espresso (about 30 ml).', '端上桌后，在客人面前把浓缩浇在冰淇淋上。|At the table, pour the espresso over the ice cream.', '马上用小勺吃。|Eat at once with a spoon.'],
    fixes: [['一下子全化了|Melts all at once', '杯子没冰过，或冰淇淋太软；先冰杯子。|The glass was not chilled or the ice cream was soft; chill the glass first.'], ['太苦|Too bitter', '用中深烘焙、比较甜的浓缩，或多一点冰淇淋。|Use a sweeter medium-dark espresso, or more ice cream.'], ['太甜、没咖啡味|Too sweet, no coffee taste', '用双份浓缩或小一点的冰淇淋球。|Use a double shot or a smaller scoop.']],
    year: 1950, place: ['意大利|Italy', 41.9, 12.5],
    hist: '阿芙佳朵是意大利的传统甜点，在家里和冰淇淋店里都常见，确切的起源和年份不清楚，大约是 20 世纪中期以后才普遍（年份是大概）。|The affogato is a traditional Italian dessert found in homes and gelato shops; its exact origin and date are unclear, and it became common roughly from the mid-20th century (the year is approximate).',
    facts: ['有人会再加一点咖啡利口酒，那是大人的版本。|Some add a dash of coffee liqueur: that version is for adults only.', '一份阿芙佳朵的咖啡因和一份浓缩差不多（粗估约 60–75 mg）。|An affogato has the caffeine of one espresso (very roughly 60–75 mg).'],
    safety: '浓缩很烫，倒的时候小心；冰淇淋里有牛奶，乳糖不耐受的人要注意。小孩可以吃不含咖啡因的版本（用无咖啡因咖啡或热巧克力）。|The espresso is very hot, pour carefully. Ice cream contains dairy, so take care with lactose intolerance. For children, use decaf or hot chocolate instead.',
    quiz: [['“Affogato” 是什么意思？|What does "affogato" mean?', ['淹没|Drowned', '冰冻|Frozen', '甜的|Sweet'], 0, '冰淇淋被浓缩“淹没”。|The ice cream is "drowned" in espresso.'], ['为什么阿芙佳朵要马上吃？|Why eat an affogato straight away?', ['冰淇淋很快会融化，冷热对比消失|The ice cream melts fast and the hot-cold contrast fades', '咖啡会变冰|The coffee freezes', '杯子会裂|The glass cracks'], 0, '越等越融。|The longer you wait, the more it melts.'], ['冰淇淋里的什么让咖啡变得像奶霜一样滑？|What in the ice cream makes the coffee creamy?', ['脂肪|Fat', '盐|Salt', '冰块|Ice cubes'], 0, '融化的脂肪包住咖啡的苦味。|Melted fat wraps the coffee\'s bitterness.']],
    wiki: ['Affogato', '阿法奇朵'], media: 'affogato espresso ice cream',
    ctrl: { n: '等了几分钟|Minutes waited', min: 0, max: 5, step: 0.5, val: 1, unit: 'min' },
    more: [{ id: 'scoops', e: '🍨', n: '冰淇淋|Ice cream', min: 1, max: 2, step: 1, val: 1, names: ['一球 约 55 g|One scoop, about 55 g', '两球 约 110 g|Two scoops, about 110 g'] }],
    out: function (v, S) { var m = affo(v, S); return [[L_TOTAL, Math.round(m.esp + m.g * m.melt * 0.9) + ' ml + ' + Math.round(m.g * (1 - m.melt)) + ' g'], ['咖啡 : 冰淇淋|Coffee : ice cream', m.esp + ' ml : ' + m.g + ' g'], ['融化了|Melted', Math.round(m.melt * 100) + ' %'], ['底部温度（粗估）|Pool temperature (rough)', '约 ' + m.temp + ' °C|about ' + m.temp + ' °C'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['冰过的杯子|Chilled glass', '一球冰淇淋|A scoop', '浇上热浓缩|Hot espresso over', '融成奶霜|Melts to cream'],
    view: LF.c.view, powerAt: 1,
    steps: [
      stp('从盒子里挖一球香草冰淇淋，放进冰过的玻璃杯。|A ball of vanilla ice cream is scooped from the tub into the chilled glass.', 1, D.frame(-2.0, 1.0, 0.0, 2.1, 0.3, [0.3, 0.45, 1]), { d: 7 }),
      stp('把刚萃取的热浓缩浇在冰淇淋上：咖啡顺着冰淇淋流下去，表面开始融化。|The fresh hot espresso is poured over the ice cream: it runs down the scoop and the surface starts to melt.', 2, LF.c.build, { cam: [1.2, 2.6, 3.4], at: [0.15, 1.15, 0.6], d: 8 }),
      stp('X 光侧视：杯底是浓缩，上面是融化的冰淇淋奶霜；卡片下面写着还没融的冰淇淋（克）。|X-ray side view: espresso at the bottom with melted ice-cream cream above; the card also lists the ice cream still solid (in grams).', 3, LF.c.xray, { xray: true }),
      stp('显微镜（示意）：冰淇淋里的小冰晶（白色方块）在融化，脂肪球（黄白）和空气泡被咖啡包围。|Microscope (illustration): the tiny ice crystals (white cubes) melt while fat globules (cream) and air bubbles end up in the coffee.', 3, LF.c.lens),
      stp('上桌：配一把小勺马上吃。拉动滑杆看看等越久融得越多。|Served with a little spoon: eat it now. Move the slider to see how it melts the longer you wait.', 3, srv(LF, { l: 0.5, r: 0.9, dir: [0.35, 0.5, 1] }), { d: 8 })
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 ? 0.4 : 0; },
    build: function (K, S) {
      counter(K, '#e0d3c0', '#f4eee6');
      var M = K.m, m = affo(S.v, S), mixC = new T.Color(), cream = new T.Color('#c89a6a'), meltNow = 0;
      var shot = D.tool(K, 'shot', [1.25, 0, 0.0]);
      var B = D.make(K, S, { v: 'coupe', pos: [0.15, 0, 0.6], hideTools: false, L: [
        { n: '浓缩|Espresso', c: '#2a1408', ml: function () { return m.esp; }, at: [1, 0.2, 0.8], src: shot, sr: 0.024 },
        { n: '融化的冰淇淋|Melted ice cream', c: '#efdcb8', ml: function () { return m.g * meltNow * 0.9; } }] });
      B.L[0].d.mix = B.L[1].d.mix = function () { return 1; };
      /* the scoop(s): lumpy balls with a canvas skin that gets coffee streaks */
      var cv = document.createElement('canvas'); cv.width = cv.height = 256;
      var cx = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
      var icg = new T.SphereGeometry(1, 40, 28), ip = icg.attributes.position;
      for (var i = 0; i < ip.count; i++) { var x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), n = 1 + 0.06 * Math.sin(x * 9 + z * 5) * Math.cos(y * 7) + 0.04 * Math.sin(z * 13 + y * 4); if (y < -0.55) n *= 0.92; ip.setXYZ(i, x * n, y * n * 0.92, z * n); }
      icg.computeVertexNormals();
      var icm = new T.MeshStandardMaterial({ map: tex, roughness: 0.62 });
      var balls = [K.mesh(icg, icm, [0, 0, 0], { p: B.V.body }), K.mesh(icg, icm, [0, 0, 0], { p: B.V.body })];
      var lastK = '';
      function skin(cov, melt) {
        cx.fillStyle = '#f6ecd2'; cx.fillRect(0, 0, 256, 256);
        for (var s = 0; s < 260; s++) { cx.fillStyle = 'rgba(60,35,20,' + (0.4 + rnd(s) * 0.4) + ')'; cx.fillRect(rnd(s + 1) * 256, rnd(s + 2) * 256, 1.5, 1.5); }
        for (var b = 0; b < 30; b++) { cx.fillStyle = 'rgba(255,255,255,.45)'; cx.beginPath(); cx.arc(rnd(b + 40) * 256, rnd(b + 41) * 256, 3 + rnd(b + 42) * 6, 0, 7); cx.fill(); }
        if (cov > 0) {
          /* the top is coated in coffee, with a few uneven drips running down */
          var g = cx.createLinearGradient(0, 0, 0, 256 * (0.12 + cov * 0.3)); g.addColorStop(0, 'rgba(62,30,12,' + (0.8 + melt * 0.15) + ')'); g.addColorStop(0.7, 'rgba(95,52,24,.55)'); g.addColorStop(1, 'rgba(120,70,35,0)');
          cx.fillStyle = g; cx.fillRect(0, 0, 256, 256);
          for (var d = 0; d < 11; d++) {
            var dx = (d + rnd(d + 60) * 0.6) * 256 / 11, len = 256 * (0.18 + cov * 0.5) * (0.35 + rnd(d + 61) * 0.65), w = 3 + rnd(d + 62) * 5;
            cx.strokeStyle = 'rgba(70,34,14,' + (0.45 + rnd(d + 63) * 0.3) + ')'; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(dx, 0);
            cx.bezierCurveTo(dx + (rnd(d + 64) - 0.5) * 18, len * 0.35, dx + (rnd(d + 65) - 0.5) * 18, len * 0.7, dx + (rnd(d + 66) - 0.5) * 10, len); cx.stroke();
            cx.fillStyle = cx.strokeStyle; cx.beginPath(); cx.arc(dx + (rnd(d + 66) - 0.5) * 10, len, w * 0.9, 0, 7); cx.fill();
          }
        }
        tex.needsUpdate = true;
      }
      /* tub, lid and scoop */
      var tub = K.group([-1.3, 0, 0.0]);
      K.cyl(0.5, 0.44, 0.62, M.matte('#f2eadb'), [0, 0.31, 0], { p: tub, open: true });
      K.cyl(0.44, 0.44, 0.02, M.matte('#f2eadb'), [0, 0.01, 0], { p: tub });
      K.cyl(0.47, 0.47, 0.06, M.matte('#f6ecd2'), [0, 0.55, 0], { p: tub });
      K.cyl(0.502, 0.48, 0.2, M.matte('#8ab0d4'), [0, 0.3, 0], { p: tub, open: true });
      K.cyl(0.53, 0.53, 0.05, M.matte('#f2eadb'), [-1.85, 0.3, 0.45], { rz: 1.35, ry: 0.4 });
      var scoop = K.group([-1.3, 0.75, 0.0]);
      K.dome(0.2, M.chrome(), [0, 0.05, 0], { p: scoop, rx: Math.PI });
      K.rod([0.18, 0.1, 0], [0.75, 0.55, 0], 0.035, M.black(), { p: scoop });
      K.label('香草冰淇淋|Vanilla ice cream', [-1.3, 0.95, 0.3], { from: 0, to: 0 });
      K.label('热浓缩 约 90 °C|Hot espresso, about 90 °C', [1.25, 1.6, 0.3], { from: 1, to: 1 });
      var rows = function () { return [{ n: '冰淇淋（还没融）|Ice cream (still solid)', c: '#f6ecd2', ml: m.g * (1 - meltNow), g: true }]; };
      D.panel(K, S, B, LF.pp, LF.pw, LF.ph, { ry: LF.ry, rows: rows });
      D.lens(K, LF.lp, 0.55, function (S2) { return S2.step === 3; }, [
        { n: 20, col: '#ffffff', r: [0.035, 0.07], shape: 'cube', cnt: function () { return clamp(1.05 - meltNow); }, sz: function () { return 1 - meltNow * 0.5; } },
        { n: 24, col: '#fff3d0', r: [0.016, 0.03], shape: 'ball' },
        { n: 16, col: '#dbe7f2', r: [0.03, 0.05], shape: 'bubble', cnt: function () { return clamp(1 - meltNow * 0.6); } },
        { n: 18, col: '#4a2410', r: [0.015, 0.03], shape: 'ball', cnt: function () { return clamp(0.2 + meltNow); } }], { bg: '#f3e6cc' });
      K.label('冰晶、脂肪、空气（示意）|Ice crystals, fat, air (illustration)', [LF.lp[0], LF.lp[1] - 0.72, LF.lp[2]], { from: 3, to: 3 });
      D.spoon(K, [0.85, 0.0, 1.15], 2.7, 0.9);
      var tip = new T.Vector3(), top = new T.Vector3();
      K.on(function () {
        m = affo(S.v, S);
        /* how far it has melted: nothing before the pour, then towards the slider's value */
        var pm = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.25 : S.step === 2 ? 0.3 + S.f * 0.2 : S.step === 3 ? 0.5 : 0.5 + S.f * 0.5;
        meltNow = m.melt * pm;
        var cov = S.step < 1 ? 0 : S.step === 1 ? clamp((S.f - 0.25) / 0.6) : 1;
        var key = (cov * 10 | 0) + '|' + (meltNow * 10 | 0); if (key !== lastK) { skin(cov, meltNow); lastK = key; }
        mixC.set('#3a1d0d').lerp(cream, clamp(meltNow * 1.4)); B.L[0].c1.copy(mixC); B.L[1].c1.copy(mixC);
        /* scoop flies from the tub into the glass in step 0 */
        var two = m.sc > 1, r = (two ? 0.3 : 0.37) * Math.cbrt(1 - meltNow * 0.75), fly = S.step === 0 ? ease(clamp((S.f - 0.15) / 0.55)) : 1;
        balls.forEach(function (b, j) {
          b.visible = j === 0 || two;
          var hx = two ? (j ? 0.27 : -0.27) : 0, hy = 1.04 - (0.37 - r) * 0.8 + (two ? 0.06 : 0);
          var sx = -1.45 + j * 0.1 - B.V.x, sy = 0.95 - B.V.by, sz = -B.V.z;
          b.position.set(sx + (hx - sx) * fly, sy + (hy - sy) * fly + Math.sin(fly * Math.PI) * 0.6, sz * (1 - fly));
          b.scale.setScalar(S.step === 0 ? (two ? 0.3 : 0.37) * clamp(S.f / 0.15) : r);
          b.rotation.y = 0.5 + j;
        });
        scoop.visible = S.step === 0;
        var sp = balls[0].position; scoop.position.set(sp.x + B.V.x, sp.y + B.V.by + 0.32, sp.z + B.V.z); scoop.rotation.z = S.f > 0.7 && S.step === 0 ? -0.6 : 0;
        if (S.step === 0 && S.f < 0.15) scoop.position.set(-1.3, 0.75 + S.f * 2, 0);
        /* the espresso lands on top of the ice cream */
        var st = B.L[0].streams[0]; if (st) { st.tip.getWorldPosition(tip); top.set(B.V.x + balls[0].position.x * 0.3, B.V.by + balls[0].position.y + r * 0.95, B.V.z); st.s.set(tip, top, S.step === 1 && S.f > 0.2 && S.f < 0.8 && shot.k > 0.9 ? 1 : 0, 0.024); }
      });
    }
  });
  /* @@MORE@@ */
})();
