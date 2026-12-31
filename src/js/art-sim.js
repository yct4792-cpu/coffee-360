/* Coffee 360 V2.1 — latte art pour model.
   ONE immutable timeline drives everything: the cup pose, the pitcher pose, the stream, the tools
   and the marks on the coffee. Marks only ever appear where milk actually lands or where a tool
   actually touches, and existing marks only move because the surface under them moves.

   This is a teaching approximation, not a fluid solver and not lab-measured physics:
   - The surface is a 2D field (white foam, chocolate) moved by a simple velocity field: a spreading
     source where foam surfaces, a forward push from the stream's momentum, a drag along the moving
     stream or tool, and the cup wall. Numbers are tuned by eye to look and behave like real pours.
   - Stream landing uses free fall from the lip with a horizontal exit speed that grows with flow.
   - Cup and pitcher sizes are one demonstration setup (below), not a standard.
   Coordinates: cup frame, centimetres. x = right +, y = toward the pitcher / the person pouring +
   (6 o'clock), far rim (12 o'clock) is y < 0. Pattern files use u = x / R, w = y / R (R = rim radius). */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var H = root.H360 = root.H360 || {};
  function clamp(v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  var G = 981; /* cm/s² */

  /* ---------------- the demonstration setup ---------------- */
  var CUP = { R: 4.5, R0: 2.3, D: 6.4, k: 0.62 };      /* rim inner radius, bottom radius, inner depth (cm), bowl shape */
  CUP.r = function (h) { h = clamp(h, 0, CUP.D); return CUP.R0 + (CUP.R - CUP.R0) * Math.pow(h / CUP.D, CUP.k); };
  (function () { /* volume table */
    var n = 256, v = 0, T = [[0, 0]];
    for (var i = 1; i <= n; i++) { var h0 = CUP.D * (i - 1) / n, h1 = CUP.D * i / n, r = CUP.r((h0 + h1) / 2); v += Math.PI * r * r * (h1 - h0); T.push([h1, v]); }
    CUP.T = T; CUP.cap = v;
  })();
  CUP.h = function (vol) { var T = CUP.T; if (vol <= 0) return 0; for (var i = 1; i < T.length; i++) if (T[i][1] >= vol) { var a = T[i - 1], b = T[i]; return a[0] + (b[0] - a[0]) * (vol - a[1]) / (b[1] - a[1]); } return CUP.D + (vol - CUP.cap) / (Math.PI * CUP.R * CUP.R); };
  var JUG = { R: 3.8, H: 9.0, k: 60, Ls: 1.8, hs: 1.0, clr: 0.05 };                  /* 350 ml class pitcher: radius, height (cm), flow constant */
  JUG.cap = Math.PI * JUG.R * JUG.R * JUG.H;
  var SETUP = {
    espresso: 36, milkCold: 180, foamGrowth: 0.28, stop: 0.92,
    cupName: '约 300 ml 拿铁杯，内口 9 cm|About 300 ml latte cup, 9 cm inner opening',
    jugName: '350 ml 尖嘴拉花缸|350 ml pitcher with a pointed spout'
  };
  SETUP.milk = SETUP.milkCold * (1 + SETUP.foamGrowth);

  /* stream: horizontal exit speed (cm/s) grows with flow; travel before it meets the liquid */
  function jetSpeed(q) { return 9 + 0.55 * q; }
  function fallTime(gap) { return Math.sqrt(2 * Math.max(0.05, gap) / G); }
  /* pitcher tilt (deg from upright) that gives flow q (ml/s) with milk volume vj left in the pitcher */
  /* pitcher tilt from upright (deg): a cylinder holding vj ml stands hm cm deep; tilted by a, its surface meets the lip when
     tan a = (H - hm) / R. To pour q ml/s the surface must stand a head h above the lip, from a simple weir estimate
     q = 26.6 h^1.5 (1.5 cm wide spout). An approximation for drawing and rim clearance, not a measured pitcher. */
  function jugTilt(q, vj) {
    var hm = vj / (Math.PI * JUG.R * JUG.R), h = q > 0.05 ? Math.pow(q / 26.6, 2 / 3) : -0.3;
    return Math.atan(Math.max(0, JUG.H - hm + h) / JUG.R) * 180 / Math.PI;
  }

  /* ---------------- the liquid surface in a tilted cup ---------------- */
  /* boundary radius (cm, in the rim plane projection) toward direction phi, for axis fill height h0 and tilt (rad, near side down) */
  function bound(h0, tilt, phi) {
    var s = Math.sin(phi), t = Math.tan(tilt), r = CUP.r(h0);
    for (var i = 0; i < 8; i++) r = CUP.r(h0 + t * r * s);
    return r;
  }
  function surf(vol, tiltDeg) {
    var h0 = CUP.h(vol), th = tiltDeg * Math.PI / 180, B = [];
    for (var i = 0; i < 64; i++) B.push(bound(h0, th, i / 64 * Math.PI * 2));
    var spill = h0 + Math.tan(th) * B[16] > CUP.D - 0.05; /* phi = 90° is +y, the near side */
    return { h0: h0, tilt: th, B: B, spill: spill, Zs: h0 * Math.cos(th) };
  }
  function bAt(sf, x, y) { var a = Math.atan2(y, x); if (a < 0) a += Math.PI * 2; var f = a / (Math.PI * 2) * 64, i = Math.floor(f) % 64, j = (i + 1) % 64, u = f - Math.floor(f); return sf.B[i] * (1 - u) + sf.B[j] * u; }
  /* cup frame (x, y, z) -> world (x, horizontal toward pitcher, vertical), pivot at the cup's foot */
  function toWorld(sf, x, y, z) { var c = Math.cos(sf.tilt), s = Math.sin(sf.tilt); return [x, y * c + z * s, z * c - y * s]; }
  function surfZ(sf, y) { return sf.h0 + y * Math.tan(sf.tilt); }
  function rimWorld(sf, y) { return toWorld(sf, 0, y, CUP.D); }

  /* ---------------- timeline ---------------- */
  /* A pattern is a list of moves. Each move: {tool, dur, path:[[u,w],...] (landing / contact points, piecewise linear in time),
     gap:[a,b] cm, flow:[a,b] ml/s, tilt:[a,b] deg, wig:{amp cm, hz, ramp}, lift:true (no contact), ...words}.
     compile() makes the one immutable timeline, with clock times, accumulated volume and lift intervals. */
  function pathAt(P, f) {
    if (P.length === 1) return P[0];
    var L = [0], i;
    for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var tot = L[L.length - 1]; if (tot < 1e-9) return P[0];
    var d = f * tot;
    for (i = 1; i < P.length; i++) if (d <= L[i] || i === P.length - 1) { var u = (d - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]; }
    return P[P.length - 1];
  }
  function ab(v, f, e) { if (v == null) return 0; if (typeof v === 'number') return v; return lerp(v[0], v[1], e === 'lin' ? f : smooth(f)); }
  function compile(spec, opt) {
    opt = opt || {};
    var mir = opt.left ? -1 : 1, aimOff = opt.aimOff || [0, 0], gapAdd = opt.gapAdd || 0, flowK = opt.flowK || 1, timeK = opt.timeK || 1, t = 0, out = [];
    spec.moves.forEach(function (m, k) {
      var dur = m.dur * (m.tool === 'jug' && !m.lift ? timeK : 1);
      var mm = Object.assign({}, m, { k: k, t0: t, t1: t + dur, dur: dur });
      mm.P = (m.path || [[0, 0]]).map(function (p) { return [mir * p[0] * CUP.R + (m.tool === 'jug' ? aimOff[0] : 0), p[1] * CUP.R + (m.tool === 'jug' ? aimOff[1] : 0)]; });
      if (m.strokes) mm.S = m.strokes.map(function (s) { return { a: s.a, b: s.b, P: s.P.map(function (p) { return [mir * p[0] * CUP.R, p[1] * CUP.R]; }) }; });
      mm.gapAdd = m.tool === 'jug' && !m.lift ? gapAdd : 0; mm.flowK = m.tool === 'jug' ? flowK : 1; mm.mir = mir;
      out.push(mm); t += dur;
    });
    return { spec: spec, moves: out, T: t, opt: opt };
  }
  /* the state of every input at clock time t: one function, used by the field, the views, the log and the tests */
  function inputs(TL, t) {
    if (TL.rec) { /* a practice pour: the learner's own samples, one per model step */
      var R = TL.rec, i0 = Math.max(0, Math.min(R.length - 1, Math.floor(t / DT))), r = R[i0] || { aim: [0, 0], gap: 8, q: 0, tilt: 0 };
      var tl = r.tool || 'jug';
      if (tl !== 'jug') return { t: t, k: 0, move: { k: 0, t0: 0, tool: tl, dotR: tl === 'sauce' ? 0.2 : 0, pickW: 1 }, f: 0, tool: tl, tip: [r.aim[0], r.aim[1]], contact: !!r.down, q: 0, tilt: 0, gap: null, stroke: r.stroke || 0 };
      return { t: t, k: 0, move: TL.moves[0], f: 0, tool: 'jug', aim: [r.aim[0], r.aim[1]], gap: r.gap, q: r.q, tilt: r.tilt, contact: r.q > 0.05, wigAmp: 0 };
    }
    var M = TL.moves, m = M[M.length - 1], i;
    for (i = 0; i < M.length; i++) if (t < M[i].t1) { m = M[i]; break; }
    var f = clamp((t - m.t0) / Math.max(1e-6, m.t1 - m.t0)), el = t - m.t0;
    var st = { t: t, k: m.k, move: m, f: f, tool: m.tool, contact: false };
    if (m.tool === 'jug') {
      var p = pathAt(m.P, m.ease === 'lin' ? f : smooth(f));
      if (m.wig) { var amp = m.wig.amp * (m.wig.taper ? lerp(1, m.wig.taper, f) : 1) * clamp(el / (m.wig.ramp || 0.25)); var ph = 2 * Math.PI * m.wig.hz * el; st.wig = amp * Math.sin(ph); p = m.wig.axis === 'y' ? [p[0], p[1] + st.wig] : [p[0] + st.wig * m.mir, p[1]]; st.wigAmp = amp; st.wigHz = m.wig.hz; }
      st.aim = p; st.gap = ab(m.gap, f) + m.gapAdd; st.q = m.lift ? 0 : ab(m.flow, f) * m.flowK; st.tilt = ab(m.tilt, f);
      if (m.stopAt != null && f > m.stopAt) st.q *= clamp(1 - (f - m.stopAt) / 0.08);
      st.contact = st.q > 0.05;
    } else {
      st.tilt = m.tiltHold == null ? 0 : m.tiltHold; st.q = 0; st.gap = null;
      if (m.S) { /* separate strokes with lifts and relocations between them */
        var s = null, j, a = 0;
        for (j = 0; j < m.S.length; j++) { var S0 = m.S[j]; if (f < S0.a) { s = null; a = j; break; } if (f <= S0.b) { s = S0; a = j; break; } a = j + 1; }
        if (s) { st.tip = pathAt(s.P, smooth((f - s.a) / Math.max(1e-6, s.b - s.a))); st.contact = true; st.stroke = j; }
        else { /* travelling above the surface to the next stroke start, or resting after the last */
          var prev = a > 0 ? m.S[a - 1] : null, nxt = a < m.S.length ? m.S[a] : null;
          var pa = prev ? prev.P[prev.P.length - 1] : (nxt ? nxt.P[0] : [0, 0]), pb = nxt ? nxt.P[0] : pa;
          var fa = prev ? prev.b : 0, fb = nxt ? nxt.a : 1, u = smooth((f - fa) / Math.max(1e-6, fb - fa));
          st.tip = [lerp(pa[0], pb[0], u), lerp(pa[1], pb[1], u)]; st.lift = 1; st.stroke = a;
        }
      } else st.tip = [0, 0];
    }
    return st;
  }
  /* milk volume poured up to t (exact integral of the timeline's flow, so it never grows during zero inflow) */
  function volumeAt(TL, t) {
    var v = 0, dt = 1 / 120;
    for (var s = 0; s < t; s += dt) { var q = inputs(TL, Math.min(t, s + dt / 2)).q; v += q * Math.min(dt, t - s); }
    return v;
  }

  /* ---------------- the pose solver: cup, then pitcher with rim clearance, then the stream ---------------- */
  function pose(TL, t, vol) {
    var st = inputs(TL, t), V = SETUP.espresso + vol, sf = surf(V, st.tilt);
    st.vol = vol; st.V = V; st.sf = sf; st.fill = V / CUP.cap;
    if (st.tool === 'jug') {
      var x = st.aim[0], y = st.aim[1], rb = bAt(sf, x, y), rr = Math.hypot(x, y);
      if (rr > rb * 0.97) { x *= rb * 0.97 / rr; y *= rb * 0.97 / rr; }
      var zs = surfZ(sf, y), Pw = toWorld(sf, x, y, zs);
      var vj = jetSpeed(Math.max(st.q, 2)), gap = Math.max(0.4, st.gap), trav, lip, tries = 0, jt, vjug = SETUP.milk - vol;
      for (;;) {
        trav = vj * fallTime(gap);
        lip = [Pw[0], Pw[1] + trav, Pw[2] + gap];
        jt = jugTilt(Math.max(st.q, 0.3), Math.max(20, vjug));
        /* a pointed spout: its tip (the lip) sits JUG.Ls cm ahead of the body's front wall and JUG.hs cm below the top of
           that wall. The wall then runs down the pitcher's axis. Body and spout must pass over the near rim; resting on the
           rim is allowed (clearance JUG.clr), since many baristas pour with the pitcher touching it. */
        var a = Math.max(0.2, jt * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), rim = rimWorld(sf, CUP.R);
        var bh = lip[1] + JUG.Ls * ca + JUG.hs * sa, bz = lip[2] + JUG.Ls * sa - JUG.hs * ca, dH = rim[1] - bh;
        var ok = true;
        if (rim[1] > lip[1]) {
          if (dH <= 0) { /* rim is under the spout itself: the spout's underside runs straight from the lip to the wall top */
            var u = (rim[1] - lip[1]) / Math.max(1e-6, bh - lip[1]); if (lip[2] + (bz - lip[2]) * u < rim[2] + JUG.clr) ok = false;
          } else if (dH / sa < JUG.H) { if (bz - dH * ca / sa < rim[2] + JUG.clr) ok = false; }
        }
        st.clear = ok;
        if (ok || tries > 40) break;
        gap += 0.1; tries++;
      }
      st.gapUsed = gap; st.gapRaised = gap > Math.max(0.4, st.gap) + 0.05; st.trav = trav; st.lip = lip; st.jugTilt = jt; st.vj = vj;
      st.land = st.q > 0.05 ? [x, y] : null;            /* actual landing point (cup frame) or null in a lift */
      st.proj = [x, y + trav / Math.cos(sf.tilt)];       /* point straight below the lip */
      st.landW = Pw;
    }
    return st;
  }

  /* ---------------- the surface field ---------------- */
  var N = 128, CELL = 2 * CUP.R / N, GX = new Float32Array(N), GR = new Float32Array(N * N), GA = new Float32Array(N * N);
  (function () { for (var i = 0; i < N; i++) GX[i] = (i + 0.5) * CELL - CUP.R; for (var j = 0; j < N; j++) for (var i2 = 0; i2 < N; i2++) { var x = GX[i2], y = GX[j], a = Math.atan2(y, x); if (a < 0) a += Math.PI * 2; GR[j * N + i2] = Math.hypot(x, y); GA[j * N + i2] = a / (Math.PI * 2) * 64; } })();
  function Field() { this.W = new Float32Array(N * N); this.C = new Float32Array(N * N); this.M = new Float32Array(N * N); this.D = new Float32Array(N * N); this.G = new Float32Array(N * N); this.Hh = new Float32Array(N * N); this.surge = 0; this.flowing = false; this.t = 0; this.v = 0; this.sunk = 0; this.prev = null; this.log = []; }
  Field.prototype.clone = function () { var f = new Field(); f.W.set(this.W); f.C.set(this.C); f.M.set(this.M); f.D.set(this.D); f.G.set(this.G); f.Hh.set(this.Hh); f.surge = this.surge; f.anyDye = this.anyDye; f.flowing = this.flowing; f.everDepo = this.everDepo; f.t = this.t; f.v = this.v; f.sunk = this.sunk; f.prev = this.prev ? JSON.parse(JSON.stringify(this.prev)) : null; return f; };
  function samp(A, gx, gy) {
    gx = clamp(gx, 0, N - 1.001); gy = clamp(gy, 0, N - 1.001);
    var i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * N + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v;
  }
  /* material properties from the milk (texture 0 runny .. 2 right .. 4 stiff) */
  function milkProps(tex) {
    return { gc: [1.0, 1.6, 2.3, 2.6, 2.8][tex], spread: [1.35, 1.15, 1, 0.75, 0.5][tex], white: [0.55, 0.8, 1, 1, 0.95][tex], lump: [0, 0, 0, 0.15, 0.4][tex], stand: [0.35, 0.55, 0.8, 1, 1][tex] };
  }
  var DT = 1 / 60;
  /* advance the field from its time to t1 with fixed steps (deterministic: same inputs, same result) */
  function advance(F, TL, t1, opt) {
    opt = opt || {}; var MP = milkProps(opt.tex == null ? 2 : opt.tex);
    var W = F.W, Cc = F.C, Pp = F.M, Dd = F.D, Gg = F.G, Wn = new Float32Array(N * N), Cn = new Float32Array(N * N), Pn = new Float32Array(N * N), Dn = new Float32Array(N * N), Gn = new Float32Array(N * N);
    while (F.t + DT <= t1 + 1e-9) {
      var tm = F.t + DT / 2, st = pose(TL, tm, F.v), sf = st.sf;
      var src = null, drag = null, push = null, depo = null, choc = null, sink = 0, ent = null;
      if (st.tool === 'jug' && st.land) {
        var q = st.q, gap = st.gapUsed, fill = st.fill;
        /* does foam come up? (needs a low spout, enough depth, good texture) */
        var sfc = clamp((MP.gc - gap) / (MP.gc - 0.7)) * clamp((fill - 0.36) / 0.14) * MP.white;
        sink = q * (1 - sfc);
        var lx = st.land[0], ly = st.land[1];
        /* the plunging stream carries foam forward: it surfaces just ahead of the impact ("the white appears in front of the spout") */
        var off = 0.032 * st.vj * clamp(gap / 1.2, 0.6, 1.4);
        if (sfc > 0.01) {
          src = { x: lx, y: ly - off, A: 0.42 * q * sfc * MP.spread };
          depo = { x: lx, y: ly - off * 0.8, r: 0.2 + 0.035 * Math.sqrt(q), k: sfc };
        }
        st.rise = sfc > 0.01 ? [lx, ly - off] : null;
        /* the plunging stream drags the surface around it down and in, so foam does not spread back over it */
        if (sfc > 0.25) ent = { x: lx, y: ly, v: (1.2 + 0.12 * q) * clamp((sfc - 0.25) / 0.4), s: 0.55 };
        push = { x: lx, y: ly - off * 0.5, v: (0.01 + 0.1 * sfc) * st.vj, s: 0.7 };
        if (F.prev && F.prev.land) {
          var mvx = (lx - F.prev.land[0]) / DT, mvy = (ly - F.prev.land[1]) / DT, sp = Math.hypot(mvx, mvy);
          if (sp < 300) drag = { x: lx, y: ly, vx: mvx, vy: mvy, k: st.wigAmp ? 0.45 + 0.4 * clamp(q / 12) : 0.75 + 0.25 * clamp(q / 8), s: st.wigAmp ? 0.7 : 0.42 };
        }
      }
      if (st.tool === 'pick' && st.contact && F.prev && F.prev.tip && F.prev.contact) {
        var tx = st.tip[0], ty = st.tip[1];
        drag = { x: tx, y: ty, vx: (tx - F.prev.tip[0]) / DT, vy: (ty - F.prev.tip[1]) / DT, k: 0.92, s: 0.2 * (st.move.pickW || 1) * (opt.pickW || 1) };
      }
      if ((st.tool === 'sauce' || st.tool === 'dropper') && st.contact) choc = { x: st.tip[0], y: st.tip[1], r: (st.move.dotR || 0.32) * (opt.dotK || 1), col: st.tool === 'dropper' ? (st.move.colours ? st.move.colours[st.stroke % st.move.colours.length] : 'pink') : null };
      var spoon = st.tool === 'spoon' && st.contact ? { x: st.tip[0], y: st.tip[1], r: (st.move.blobRs ? st.move.blobRs[st.stroke] : st.move.blobR || 0.6) * CUP.R, h: (st.move.heights ? st.move.heights[st.stroke] : st.move.height || 1.5) * (MP.stand || 1) } : null;
      /* velocity at a point (cm/s), before the wall */
      var vel = function (x, y, o2) {
        var vx = 0, vy = 0, dx, dy, d2, e;
        if (src) { dx = x - src.x; dy = y - src.y; d2 = dx * dx + dy * dy; if (d2 < 0.12) d2 = 0.12; e = src.A / (6.283185 * d2); vx += dx * e; vy += dy * e; }
        if (push) { dx = x - push.x; dy = y - push.y; vy -= push.v * Math.exp(-(dx * dx + dy * dy) / (push.s * push.s)); }
        if (ent) { dx = x - ent.x; dy = y - ent.y; d2 = dx * dx + dy * dy; if (d2 < 4) { var dd = Math.sqrt(d2) + 0.05; e = ent.v * Math.exp(-d2 / (ent.s * ent.s)) / dd; vx -= dx * e; vy -= dy * e; } }
        if (drag) { dx = x - drag.x; dy = y - drag.y; d2 = (dx * dx + dy * dy) / (drag.s * drag.s); if (d2 < 9) { e = drag.k * Math.exp(-d2); vx += drag.vx * e; vy += drag.vy * e; } }
        o2[0] = vx; o2[1] = vy;
      };
      var moving = !!(src || push || drag || ent), va = [0, 0], vb = [0, 0];
      if (moving) {
        var BR = sf.B;
        for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
          var k = j * N + i, x = GX[i], y = GX[j];
          vel(x, y, va);
          vel(x - va[0] * DT * 0.5, y - va[1] * DT * 0.5, vb);
          /* the wall: no flow out through it */
          var r = GR[k];
          if (r > 1e-6) { var ai = GA[k], i0 = ai | 0, fu = ai - i0, rb = BR[i0 & 63] * (1 - fu) + BR[(i0 + 1) & 63] * fu, nx = x / r, ny = y / r, vn = vb[0] * nx + vb[1] * ny, wf = (rb - r) / 0.55; if (wf < 1 && vn > 0) { wf = wf < 0 ? 0 : wf; vb[0] -= vn * nx * (1 - wf); vb[1] -= vn * ny * (1 - wf); } }
          var bx = (x - vb[0] * DT + CUP.R) / CELL - 0.5, by = (y - vb[1] * DT + CUP.R) / CELL - 0.5;
          Wn[k] = samp(W, bx, by); Cn[k] = samp(Cc, bx, by); Pn[k] = samp(Pp, bx, by);
          if (F.anyDye) { Dn[k] = samp(Dd, bx, by); Gn[k] = samp(Gg, bx, by); }
        }
      } else { Wn.set(W); Cn.set(Cc); Pn.set(Pp); if (F.anyDye) { Dn.set(Dd); Gn.set(Gg); } }
      var tmp = W; W = Wn; Wn = tmp; tmp = Cc; Cc = Cn; Cn = tmp; tmp = Pp; Pp = Pn; Pn = tmp;
      if (F.anyDye) { tmp = Dd; Dd = Dn; Dn = tmp; tmp = Gg; Gg = Gn; Gn = tmp; }
      /* fresh milk only under the stream; colour only under the nozzle */
      /* surge phase: a new surge each time flow restarts, and one per wrist cycle while wiggling */
      var fl = st.tool === 'jug' && st.q > 0.05 && !!depo;
      if (fl && !F.flowing && F.everDepo) F.surge += 1;
      if (fl) F.everDepo = true;
      F.flowing = fl;
      var phase = F.surge + (st.wigHz ? st.wigHz * (st.t - st.move.t0) : 0);
      if (ent) stamp(W, ent.x, ent.y, 0.16, -0.35);
      /* a moving thin stream still lays a thin white line where it drags the foam (the stitch of a cut) */
      if (drag && st.tool === 'jug' && !st.wigAmp && !depo && st.gapUsed < 4.5) { var kl = clamp((4.5 - st.gapUsed) / 2.5) * 0.6; stamp(W, drag.x, drag.y - 0.15, 0.11, kl); }
      if (depo) { stampP(W, Pp, depo.x, depo.y, depo.r, Math.min(1, 9 * depo.k * DT), phase); }
      if (spoon) { /* stiff foam piled into a dome; it stands on the surface and is not carried by the flow */
        stampH(F.Hh, spoon.x, spoon.y, spoon.r, spoon.h, Math.min(1, 2.2 * DT)); stamp(W, spoon.x, spoon.y, spoon.r * 0.95, Math.min(1, 6 * DT));
      }
      if (choc && choc.col) { /* tinted foam from the dropper: foam with colour in it */
        F.anyDye = true; var tgt = choc.col === 'green' ? Gg : Dd; stamp(tgt, choc.x, choc.y, choc.r, Math.min(1, 7 * DT)); stamp(W, choc.x, choc.y, choc.r, Math.min(1, 7 * DT)); choc = null;
      }
      if (choc) {
        /* sauce: a continuous line between this and the last nozzle position while in contact, a dot when still */
        var pv = F.prev && F.prev.contact && F.prev.tool === st.tool && F.prev.stroke === st.stroke ? F.prev.tip : null;
        if (pv && Math.hypot(choc.x - pv[0], choc.y - pv[1]) > 0.02) { var Ls = Math.hypot(choc.x - pv[0], choc.y - pv[1]), ns = Math.max(1, Math.ceil(Ls / (choc.r * 0.4))); for (var si = 1; si <= ns; si++) stamp(Cc, pv[0] + (choc.x - pv[0]) * si / ns, pv[1] + (choc.y - pv[1]) * si / ns, choc.r, 0.85); }
        else stamp(Cc, choc.x, choc.y, choc.r, Math.min(1, 7 * DT));
      }
      /* mask: outside the liquid there is nothing */
      F.sunk += sink * DT;
      F.v += st.q * DT; F.t += DT;
      F.prev = { land: st.land, tip: st.tip, contact: st.contact, tool: st.tool, stroke: st.stroke };
      if (opt.log) F.log.push(logRow(st, src, depo, choc, F));
    }
    F.W = W; F.C = Cc; F.M = Pp; F.D = Dd; F.G = Gg;
    return F;
  }
  function stampH(A, cx, cy, r, h, k) {
    var i0 = Math.floor((cx - r + CUP.R) / CELL), i1 = Math.ceil((cx + r + CUP.R) / CELL), j0 = Math.floor((cy - r + CUP.R) / CELL), j1 = Math.ceil((cy + r + CUP.R) / CELL);
    for (var j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (var i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
      var x = (i + 0.5) * CELL - CUP.R, y = (j + 0.5) * CELL - CUP.R, d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1) { var tg = h * Math.sqrt(1 - d * d), p = A[j * N + i]; if (tg > p) A[j * N + i] = p + (tg - p) * k; }
    }
  }
  function stamp(A, cx, cy, r, k) {
    var i0 = Math.floor((cx - r * 1.6 + CUP.R) / CELL), i1 = Math.ceil((cx + r * 1.6 + CUP.R) / CELL), j0 = Math.floor((cy - r * 1.6 + CUP.R) / CELL), j1 = Math.ceil((cy + r * 1.6 + CUP.R) / CELL);
    for (var j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (var i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
      var x = (i + 0.5) * CELL - CUP.R, y = (j + 0.5) * CELL - CUP.R, d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1.6) { var g = d < 1 ? 1 : 1 - (d - 1) / 0.6; var p = A[j * N + i]; A[j * N + i] = k < 0 ? p * (1 + k * g) : p + (1 - p) * k * g; }
    }
  }
  function stampP(A, Pa, cx, cy, r, k, ph) {
    var i0 = Math.floor((cx - r * 1.6 + CUP.R) / CELL), i1 = Math.ceil((cx + r * 1.6 + CUP.R) / CELL), j0 = Math.floor((cy - r * 1.6 + CUP.R) / CELL), j1 = Math.ceil((cy + r * 1.6 + CUP.R) / CELL);
    for (var j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (var i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
      var x = (i + 0.5) * CELL - CUP.R, y = (j + 0.5) * CELL - CUP.R, d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1.6) { var g = d < 1 ? 1 : 1 - (d - 1) / 0.6, kk = k * g, p = A[j * N + i]; A[j * N + i] = p + (1 - p) * kk; if (d < 1) Pa[j * N + i] = ph; }
    }
  }
  function r2(v) { return v == null ? null : Math.round(v * 100) / 100; }
  function logRow(st, src, depo, choc, F) {
    return { t: r2(st.t), move: st.k + 1, tool: st.tool, lip: st.lip ? st.lip.map(r2) : null, land: st.land ? st.land.map(r2) : null, proj: st.proj ? st.proj.map(r2) : null,
      tip: st.tip ? st.tip.map(r2) : null, contact: st.contact, gapSet: r2(st.gap), gap: r2(st.gapUsed), raised: !!st.gapRaised, tilt: r2(st.tilt), flow: r2(st.q), vol: r2(F.v),
      wig: st.wigAmp ? [r2(st.wigAmp), st.wigHz] : null, pig: depo ? [r2(depo.x), r2(depo.y)] : choc ? [r2(choc.x), r2(choc.y)] : null, spill: st.sf.spill, jug: r2(st.jugTilt) };
  }

  /* ---------------- run with checkpoints ---------------- */
  function Run(spec, opt) {
    this.opt = opt || {}; this.TL = compile(spec, this.opt); this.cp = []; this.F = new Field(); this.cp.push(this.F.clone());
    this.step = 0.5;
  }
  Run.prototype.at = function (t) {
    t = clamp(t, 0, this.TL.T);
    if (t < this.F.t - 1e-9) { var c = Math.min(this.cp.length - 1, Math.floor(t / this.step)); this.F = this.cp[c].clone(); }
    while (this.F.t + DT <= t + 1e-9) {
      var next = Math.min(t, (Math.floor(this.F.t / this.step + 1e-6) + 1) * this.step);
      advance(this.F, this.TL, next, this.opt);
      var ci = Math.round(this.F.t / this.step);
      if (Math.abs(this.F.t - ci * this.step) < 1e-6 && ci === this.cp.length) this.cp.push(this.F.clone());
      if (next >= t) break;
    }
    return this.F;
  };
  /* a practice run: samples are appended as the learner pours; the model follows them step by step */
  function Practice(opt) {
    this.opt = opt || {}; this.TL = { rec: [], moves: [{ k: 0, t0: 0, t1: 1e9, tool: 'jug', n: '练习|Practice' }], T: 0, opt: this.opt, spec: { moves: [] } };
    this.F = new Field(); this.cp = [this.F.clone()]; this.step = 0.5;
  }
  Practice.prototype.push = function (sample) { this.TL.rec.push(sample); this.TL.T = this.TL.rec.length * DT; };
  Practice.prototype.at = Run.prototype.at;
  Practice.prototype.state = function (t) { var F = this.at(t); return pose(this.TL, Math.min(t, Math.max(0, this.TL.T - 1e-6)), F.v); };
  Run.prototype.state = function (t) { var F = this.at(t); return pose(this.TL, Math.min(t, this.TL.T - 1e-6), F.v); };

  /* ---------------- reading the result (for feedback and tests) ---------------- */
  function stats(F) {
    var W = F.W, n = 0, sx = 0, sy = 0, sxx = 0, asym = 0, tot = 0;
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var w = W[j * N + i]; if (w < 0.5) continue;
      var x = (i + 0.5) * CELL - CUP.R, y = (j + 0.5) * CELL - CUP.R; n++; sx += x; sy += y; sxx += x * x;
      var mi = (N - 1 - i), wm = W[j * N + mi]; asym += wm < 0.5 ? 1 : 0;
    }
    var area = n * CELL * CELL;
    return { area: area, cx: n ? sx / n : 0, cy: n ? sy / n : 0, sym: n ? 1 - asym / n : 0, white: n / (N * N * Math.PI / 4) };
  }
  /* white/brown alternations along the centre line from far (12) to near (6): counts bands (leaves, tiers, rings) */
  function bands(F, x0, half) {
    var W = F.W, c = 0, prev = 0, i = Math.round((x0 + CUP.R) / CELL - 0.5), y0 = -CUP.R * 0.95, y1 = CUP.R * 0.95;
    for (var y = y0; y <= y1; y += CELL * 0.5) { var j = (y + CUP.R) / CELL - 0.5, w = 0; for (var d = -(half || 0); d <= (half || 0); d++) w = Math.max(w, samp(W, i + d, j)); var b = w > 0.55 ? 1 : 0; if (b && !prev) c++; prev = b; }
    return c;
  }
  function iou(A, B) { var a = 0, u = 0; for (var k = 0; k < A.length; k++) { var x = A[k] > 0.5, y = B[k] > 0.5; if (x && y) a++; if (x || y) u++; } return u ? a / u : 1; }

  H.ArtSim = { CUP: CUP, JUG: JUG, SETUP: SETUP, N: N, CELL: CELL, DT: DT, compile: compile, inputs: inputs, pose: pose, surf: surf, bAt: bAt, toWorld: toWorld, surfZ: surfZ,
    Field: Field, advance: advance, Run: Run, Practice: Practice, stats: stats, bands: bands, iou: iou, samp: samp, volumeAt: volumeAt, jugTilt: jugTilt, milkProps: milkProps, clamp: clamp, smooth: smooth, lerp: lerp };
})();
