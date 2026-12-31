/* Coffee 360 V2.1 — draw the pour field as pixels (browser canvas or plain arrays in tests).
   The image is the learner's view from above: the far rim (12 o'clock) at the top, the pitcher side (6 o'clock) at the bottom. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var H = root.H360 = root.H360 || {}, A = H.ArtSim;
  var CUP = A.CUP, N = A.N, CELL = A.CELL, clamp = A.clamp;
  var VIEW = 1.14, PINK = [222, 118, 160], GREEN = [132, 186, 92]; /* the image shows 1.14 × the rim radius, so the ceramic rim shows too */
  function hash(i, j) { var h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  /* colours (linear-ish RGB 0..255) */
  var CREMA0 = [176, 106, 51], CREMA1 = [110, 54, 22], TAN = [190, 132, 80], FOAM = [253, 248, 238], EDGE = [214, 170, 120], CHOC = [58, 26, 11], CER = [236, 232, 224], CER2 = [205, 198, 188], LINE = [176, 112, 60];
  function mix(a, b, t, o) { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; }
  /* render into rgba (Uint8ClampedArray S*S*4). sf = the liquid surface from the pose. o.tex for foam look. */
  var NC = {};
  function noiseTab(S) {
    if (NC[S]) return NC[S];
    var a = new Float32Array(S * S * 3), half = S / 2;
    for (var py = 0; py < S; py++) for (var px = 0; px < S; px++) { var x = ((px + 0.5) / half - 1) * CUP.R * VIEW, y = ((py + 0.5) / half - 1) * CUP.R * VIEW, k = (py * S + px) * 3; a[k] = noise(x * 2.2 + 3, y * 2.2); a[k + 1] = noise(x * 6 + 9, y * 6 - 4); a[k + 2] = noise(x * 9, y * 9); }
    return (NC[S] = a);
  }
  function render(F, sf, S, rgba, o) {
    o = o || {}; var NT = noiseTab(S);
    var c = [0, 0, 0], d = [0, 0, 0], sunk = clamp(F.sunk / 120), R = CUP.R, half = S / 2;
    for (var py = 0; py < S; py++) for (var px = 0; px < S; px++) {
      var x = ((px + 0.5) / half - 1) * R * VIEW, y = ((py + 0.5) / half - 1) * R * VIEW, r = Math.hypot(x, y), k = (py * S + px) * 4;
      if (r > R + 0.45) { rgba[k + 3] = 0; continue; }
      if (r > R) { /* the ceramic rim */
        var e = (r - R) / 0.45; mix(CER, CER2, e * 0.6, c); rgba[k] = c[0]; rgba[k + 1] = c[1]; rgba[k + 2] = c[2]; rgba[k + 3] = 255; continue;
      }
      var rb = A.bAt(sf, x, y);
      if (r > rb) { /* inside wall above the liquid */
        var e2 = clamp((r - rb) / Math.max(0.1, R - rb)); mix(CER2, CER, e2, c); rgba[k] = c[0]; rgba[k + 1] = c[1]; rgba[k + 2] = c[2]; rgba[k + 3] = 255; continue;
      }
      var gx = (x + R) / CELL - 0.5, gy = (y + R) / CELL - 0.5;
      var w = A.samp(F.W, gx, gy), ch = A.samp(F.C, gx, gy);
      /* crema: darker toward the wall, lighter where milk has sunk in, mottled */
      var nk = (py * S + px) * 3, n1 = NT[nk], n2 = NT[nk + 1];
      mix(CREMA0, CREMA1, clamp(Math.pow(r / Math.max(rb, 0.1), 2.2) * 0.85 + (n1 - 0.5) * 0.25), c);
      mix(c, TAN, sunk * (0.55 + 0.25 * n1), c);
      var dk = (n2 - 0.5) * 18; c[0] += dk; c[1] += dk * 0.7; c[2] += dk * 0.4;
      /* foam on top: crisp edge, golden fringe */
      var ws = ss(0.32, 0.62, w);
      if (ws > 0) {
        var fringe = clamp(1 - Math.abs(w - 0.47) / 0.22) * 0.55;
        mix(FOAM, EDGE, fringe * (1 - ws * 0.6), d);
        var gl = (NT[nk + 2] - 0.5) * 6; d[0] += gl; d[1] += gl; d[2] += gl;
        /* a thin crema line where foam from two surges meets (simplified stand-in for crema folding between pushes) */
        var ph = A.samp(F.M, gx, gy), pgx = A.samp(F.M, gx + 0.7, gy) - A.samp(F.M, gx - 0.7, gy), pgy = A.samp(F.M, gx, gy + 0.7) - A.samp(F.M, gx, gy - 0.7);
        var grad = Math.hypot(pgx, pgy) / (1.4 * CELL), fr = Math.abs(ph - Math.round(ph));
        if (grad > 0.05 && ph > 0.4) { var dist = fr / grad, lw = (o.line || 0.055), ln = 1 - ss(lw * 0.5, lw, dist); if (ln > 0) mix(d, EDGE, ln * 0.85, d); }
        mix(c, d, ws, c);
      }
      if (F.anyDye) { /* tinted foam */
        var dp = ss(0.2, 0.6, A.samp(F.D, gx, gy)), dg = ss(0.2, 0.6, A.samp(F.G, gx, gy));
        if (dp > 0) mix(c, PINK, dp * 0.92, c); if (dg > 0) mix(c, GREEN, dg * 0.92, c);
      }
      var cs = ss(0.25, 0.6, ch);
      if (cs > 0) mix(c, CHOC, cs * 0.95, c);
      /* raised foam: shade by slope (light from the top left) and a soft shadow down-right of each mound */
      var hh = A.samp(F.Hh, gx, gy);
      if (hh > 0.02 || A.samp(F.Hh, gx - 2.2, gy - 2.2) > 0.05) {
        var hx = A.samp(F.Hh, gx + 1, gy) - A.samp(F.Hh, gx - 1, gy), hy = A.samp(F.Hh, gx, gy + 1) - A.samp(F.Hh, gx, gy - 1);
        var nx = -hx / (2 * CELL), ny = -hy / (2 * CELL), nl = 1 / Math.sqrt(1 + nx * nx + ny * ny), lit = (nx * -0.55 + ny * -0.55 + 0.63) * nl;
        if (hh > 0.02) { var sh = clamp(0.55 + lit * 0.6); c[0] = Math.min(255, c[0] * sh + 18); c[1] = Math.min(255, c[1] * sh + 16); c[2] = Math.min(255, c[2] * sh + 12); }
        else { var shd = clamp(A.samp(F.Hh, gx - 2.2, gy - 2.2) / 1.2) * 0.35; c[0] *= 1 - shd; c[1] *= 1 - shd; c[2] *= 1 - shd; }
      }
      /* dark meniscus at the wall */
      var m = ss(rb - 0.35, rb, r); if (m > 0) { c[0] *= 1 - m * 0.35; c[1] *= 1 - m * 0.38; c[2] *= 1 - m * 0.4; }
      rgba[k] = c[0]; rgba[k + 1] = c[1]; rgba[k + 2] = c[2]; rgba[k + 3] = 255;
    }
    return rgba;
  }
  /* cup cm <-> view pixels (learner view; mirrored views flip x in the caller) */
  function toPx(x, y, S) { var half = S / 2; return [(x / (CUP.R * VIEW) + 1) * half, (y / (CUP.R * VIEW) + 1) * half]; }
  function fromPx(px, py, S) { var half = S / 2; return [(px / half - 1) * CUP.R * VIEW, (py / half - 1) * CUP.R * VIEW]; }
  H.ArtRender = { render: render, toPx: toPx, fromPx: fromPx, VIEW: VIEW };
})();
