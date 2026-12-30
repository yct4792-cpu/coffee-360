/* Latte art: one precise pour engine + 34 patterns.
   Every pattern is a list of moves. Each move gives the numbers a barista follows (cup tilt, jug tilt, spout height,
   where the spout aims, flow, wiggle, how far to move, how long). The same move list drives the 3D cup and jug,
   the pattern drawn on the coffee, the angle guides and the captions.
   Pattern coordinates: u = left/right, w = far (-1, away from you) to near (+1, your side), 1 = the inner rim.
   1 cm on the real cup (9 cm wide inside) = 1/4.5 of the radius. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  var CM = 0.14;                      /* scene units per real cm */
  var RCM = 4.5;                      /* inner radius of the cup in cm */
  var CREMA = '#9b5a2b', CREMA_D = '#5c3214', GAP = '#a2622f', WHITE = '253,248,238', CHOC = '#3a1a0b';

  /* ---------------- words for the guide ---------------- */
  var FLOW = ['细流慢倒|a thin, slow stream', '中等流速|a medium stream', '流速加快|a faster, fuller stream'];
  function cmTxt(v) { return Math.round(v * RCM * 2) / 2; }
  function posTxt(at) {
    var u = at[0], w = at[1], zh = [], en = [];
    if (Math.abs(u) < 0.06 && Math.abs(w) < 0.06) return ['对准中心', 'aimed at the centre'];
    if (Math.abs(w) >= 0.06) { var d = cmTxt(Math.abs(w)); zh.push(w < 0 ? '中心往远端约 ' + d + ' cm' : '中心往你这边约 ' + d + ' cm'); en.push(w < 0 ? 'about ' + d + ' cm past the centre, toward the far rim' : 'about ' + d + ' cm from the centre, toward you'); }
    if (Math.abs(u) >= 0.06) { var e = cmTxt(Math.abs(u)); zh.push((u < 0 ? '偏左 ' : '偏右 ') + e + ' cm'); en.push('about ' + e + ' cm to the ' + (u < 0 ? 'left' : 'right')); }
    return ['对准' + zh.join('、'), 'aimed ' + en.join(', ')];
  }
  function moveTxt(a, b) {
    var du = b[0] - a[0], dw = b[1] - a[1], d = cmTxt(Math.hypot(du, dw));
    if (d < 0.5) return ['', ''];
    var dir = Math.abs(dw) >= Math.abs(du) ? (dw > 0 ? ['往你这边', 'toward you'] : ['往远端', 'toward the far rim']) : (du > 0 ? ['往右', 'to the right'] : ['往左', 'to the left']);
    return ['，同时' + dir[0] + '移动约 ' + d + ' cm', ', moving about ' + d + ' cm ' + dir[1]];
  }
  function guide(m) {
    if (m.tool === 'pick') return [m.n.split('|')[0] + '：拉花针和液面约成 ' + m.ang + '°，针尖插进奶泡约 ' + m.depth + ' mm，' + m.how.split('|')[0] + '，约 ' + m.t + ' 秒。', m.n.split('|')[1] + ': hold the pick at about ' + m.ang + '° to the surface with the tip about ' + m.depth + ' mm into the foam, ' + m.how.split('|')[1] + ', for about ' + m.t + ' s.'];
    if (m.tool === 'sauce' || m.tool === 'dropper') return [m.n.split('|')[0] + '：' + (m.tool === 'sauce' ? '巧克力酱瓶嘴' : '滴管') + '离液面约 ' + m.h + ' cm，' + m.how.split('|')[0] + '，约 ' + m.t + ' 秒。', m.n.split('|')[1] + ': ' + (m.tool === 'sauce' ? 'the sauce nozzle' : 'the dropper') + ' about ' + m.h + ' cm above the surface, ' + m.how.split('|')[1] + ', for about ' + m.t + ' s.'];
    if (m.tool === 'spoon') return [m.n.split('|')[0] + '：' + m.how.split('|')[0] + '，约 ' + m.t + ' 秒。', m.n.split('|')[1] + ': ' + m.how.split('|')[1] + ', about ' + m.t + ' s.'];
    var p = posTxt(m.at), mv = m.to ? moveTxt(m.at, m.to) : ['', ''], f = FLOW[m.flow].split('|');
    var wg = m.wig ? ['，左右摆动约 ' + m.wig[0] + ' cm 宽、每秒约 ' + m.wig[1] + ' 下', ', wiggling side to side about ' + m.wig[0] + ' cm wide, about ' + m.wig[1] + ' times a second'] : ['', ''];
    var nt = m.note ? m.note.split('|') : ['', ''];
    return [m.n.split('|')[0] + '：杯子倾斜 ' + m.cup + '°，拉花缸倾斜 ' + m.jug + '°，壶嘴离液面约 ' + m.h + ' cm，' + p[0] + mv[0] + wg[0] + '，' + f[0] + '约 ' + m.t + ' 秒。' + nt[0],
      m.n.split('|')[1] + ': cup tilted ' + m.cup + '°, jug tilted ' + m.jug + '°, spout about ' + m.h + ' cm above the surface, ' + p[1] + mv[1] + wg[1] + ', ' + f[1] + ' for about ' + m.t + ' s. ' + nt[1]];
  }
  function bi(a) { return a[0] + '|' + a[1]; }

  /* ---------------- common moves ---------------- */
  function BASE(o) {
    o = o || {};
    return { n: '打底|Base pour', tool: 'jug', t: o.t || 4, cup: o.cup || 35, jug: 30, h: o.h || 8, at: [0, 0], flow: 0, fill: o.fill || 0.55, x: true, cam: 'side', ch: 1,
      note: '牛奶从高处细细落下，沉到 crema 下面和咖啡混合，表面不会变白。|From this height the milk sinks under the crema and mixes into the coffee, so no white shows.', draw: [{ k: 'base' }] };
  }
  function DROP(at, draw, o) {
    o = o || {};
    return { n: o.n || '下降出白|Drop in', tool: 'jug', t: o.t || 1, cup: o.cup || 25, jug: o.jug || 50, h: o.h || 1, at: at, to: o.to, flow: o.flow == null ? 2 : o.flow, fill: o.fill || 0.62, x: !!o.x, cam: o.cam || 'eye', ch: 2,
      note: o.note || '把壶嘴降到几乎贴着液面并加快流速，白色奶泡开始浮在表面。|Lower the spout until it almost touches the surface and speed up: white foam starts to float.', draw: draw };
  }
  function POUR(n, at, to, draw, o) {
    o = o || {};
    return { n: n, tool: 'jug', t: o.t || 2, cup: o.cup == null ? 15 : o.cup, jug: o.jug || 60, h: o.h || 1, at: at, to: to, wig: o.wig, flow: o.flow == null ? 1 : o.flow, fill: o.fill || 0.8, cam: o.cam || 'over', ch: o.ch || 3, x: !!o.x, note: o.note, draw: draw };
  }
  function PULL(a, b, draw, o) {
    o = o || {};
    return { n: o.n || '提起拉线收尾|Lift and pull through', tool: 'jug', t: o.t || 1, cup: o.cup == null ? 0 : o.cup, jug: o.jug || 70, h: o.h || 3, at: a, to: b, flow: 0, fill: o.fill || 0.93, cam: o.cam || 'over', ch: 4,
      note: o.note || '把拉花缸提高、流量变细，一口气穿过图案，到边缘前停止。|Raise the jug, thin the stream and cut straight through the design in one go; stop before the rim.', draw: draw };
  }
  function TOOL(tool, n, how, path, draw, o) {
    o = o || {};
    return { n: n, tool: tool, how: how, t: o.t || 4, cup: 0, h: o.h || 1.5, ang: o.ang || 50, depth: o.depth || 3, path: path, at: path[0], fill: 0.93, cam: o.cam || 'top', ch: o.ch || 3, draw: draw };
  }
  function FILLW(o) {
    o = o || {};
    return DROP([0, 0.05], [{ k: 'fill', c: [0, 0.02], r: o.r || 0.86 }], { n: '倒出白色圆面|Pour a white disc', t: o.t || 3, cup: 10, jug: 55, fill: 0.93, flow: 1, note: '壶嘴贴近中心稳定地倒，让白色奶泡铺满大部分表面，像一杯卡布奇诺。|Keep the spout low over the centre and pour steadily until white foam covers most of the surface, like a cappuccino.' });
  }
  /* geometry helpers for patterns */
  function arc(c, r, a0, a1, n) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return p; }
  function ring(n, r, off) { var p = []; for (var i = 0; i < n; i++) { var a = (off || 0) + i / n * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }

  /* ---------------- drawing the surface ---------------- */
  var CW = 512;
  function X(u) { return CW / 2 + u * 240; }
  function Y(w) { return CW / 2 + w * 240; }
  function R(r) { return r * 240; }
  function white(a) { return 'rgba(' + WHITE + ',' + a + ')'; }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); g.fill(); }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function polyLen(pts) { var L = 0; for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
  function strokePart(g, pts, p) {
    var L = polyLen(pts) * p, acc = 0;
    g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1]));
    for (var i = 1; i < pts.length; i++) {
      var s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc + s >= L) { var q = (L - acc) / (s || 1); g.lineTo(X(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q), Y(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q)); break; }
      g.lineTo(X(pts[i][0]), Y(pts[i][1])); acc += s;
    }
    g.stroke();
  }
  function heartPath(g, x, y, s, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0); g.beginPath();
    g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.3, 0, -s * 0.7, -s * 0.95, 0, -s * 0.4); g.bezierCurveTo(s * 0.7, -s * 0.95, s * 1.3, 0, 0, s * 0.9);
    g.fill(); g.restore();
  }
  var PRIM = {
    base: function () {},
    circle: function (g, P, p, Q) {
      if (p <= 0) return;
      var r = R(P.r) * Q.grow * (P.nogrow ? 1 : eo(p)), cx = X(P.c[0]), cy = Y(P.c[1] - (P.drift || 0) * p), sx = P.sx || 1;
      var gp = 7 * Q.gap * (P.gap == null ? 1 : P.gap);
      if (gp > 0.6) { g.fillStyle = GAP; ell(g, cx, cy, r * sx + gp, r + gp); }
      g.fillStyle = white(Q.alpha); ell(g, cx, cy, r * sx, r);
    },
    rings: function (g, P, p, Q) { /* ripples or onion rings inside a white circle: thin crema rings */
      var n = P.n, cx = X(P.c[0]), cy = Y(P.c[1]);
      g.strokeStyle = GAP; g.lineWidth = Math.max(1.2, 4 * Q.gap);
      for (var i = 0; i < n; i++) { if (p * n < i + 0.3) break; var r = R(P.r) * Q.grow * (1 - (i + 1) / (n + 1)); g.beginPath(); if (P.half) g.ellipse(cx, cy + (P.dy || 0) * R(1) * (i + 1) / n, r * 1.05, r * 0.8, 0, P.half[0], P.half[1]); else g.ellipse(cx, cy - r * 0.12, r, r * 0.92, 0, 0, 7); g.stroke(); }
    },
    leaves: function (g, P, p, Q) {
      var n = P.n, L = R(P.w1 - P.c[1]), k = Math.min(n, p * n + 0.0001);
      g.save(); g.translate(X(P.c[0]), Y(P.c[1])); g.rotate(P.rot || 0);
      for (var i = 0; i < Math.ceil(k); i++) {
        var gr = Math.min(1, k - i), y = L * i / Math.max(1, n - 1);
        var hw = R(P.width) * (1 - (P.taper == null ? 0.5 : P.taper) * i / Math.max(1, n - 1)) * Math.sqrt(Q.grow) * (0.6 + 0.4 * gr), ry = hw * (P.round || 0.42);
        var th = R(P.th || 0.045) * (0.45 + 0.55 * Q.gap), dir = P.flip ? -1 : 1;
        g.fillStyle = white(Q.alpha); ell(g, 0, y, hw, ry);
        g.fillStyle = GAP; ell(g, 0, y + dir * th, hw * 0.93, ry * 0.92);
      }
      g.restore();
    },
    wings: function (g, P, p, Q) { /* wrapping arcs around a centre, opening toward you */
      var n = P.n, cx = X(P.c[0]), cy = Y(P.c[1]);
      for (var i = 0; i < n; i++) {
        if (p * n < i) break;
        var r = R(P.r) * (1 - i * (P.step || 0.09)) * Math.sqrt(Q.grow), th = R(P.th || 0.05) * (0.5 + 0.5 * Q.gap);
        g.fillStyle = white(Q.alpha); g.beginPath(); g.ellipse(cx, cy, r * (P.sx || 1.05), r, 0, Math.PI * (1 - (P.open || 0.1)), Math.PI * (2 + (P.open || 0.1))); g.fill();
        g.fillStyle = GAP; g.beginPath(); g.ellipse(cx, cy + th, (r - th) * (P.sx || 1.05), r - th, 0, 0, 7); g.fill();
      }
    },
    pull: function (g, P, p, Q) {
      if (p <= 0) return;
      var a = P.a, b = P.b, e = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p];
      if (P.tri && p > 0.2) {
        var q = clamp((p - 0.2) / 0.8), c = P.tri.c, r = P.tri.r * Q.grow, dir = P.tri.dir || -1;
        g.fillStyle = white(Q.alpha);
        g.beginPath(); g.moveTo(X(c[0] - r * 0.86), Y(c[1] + dir * r * 0.3)); g.lineTo(X(c[0] + r * 0.86), Y(c[1] + dir * r * 0.3)); g.lineTo(X(c[0]), Y(c[1] + dir * (r + (P.tri.len || 0.2) * q))); g.closePath(); g.fill();
        g.fillStyle = GAP; var nw = r * 0.3, ny = c[1] - dir * r;
        g.beginPath(); g.moveTo(X(c[0] - nw), Y(ny - dir * 0.02)); g.lineTo(X(c[0] + nw), Y(ny - dir * 0.02)); g.lineTo(X(c[0]), Y(ny + dir * r * 0.42 * q)); g.closePath(); g.fill();
      }
      g.strokeStyle = white(Q.alpha * 0.95); g.lineCap = 'round'; g.lineWidth = R(P.w || 0.018);
      g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(e[0]), Y(e[1])); g.stroke();
    },
    stroke: function (g, P, p, Q) {
      if (p <= 0) return;
      g.strokeStyle = P.col === 'choc' ? CHOC : P.col === 'crema' ? GAP : P.col || white(Q.alpha); g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = R(P.w || 0.03) * (P.col ? Q.etch : Math.sqrt(Q.grow)); g.globalAlpha = P.col ? Q.etchA : 1;
      strokePart(g, P.pts, p); g.globalAlpha = 1;
    },
    spiral: function (g, P, p) {
      var pts = []; for (var i = 0; i <= 160; i++) { var u = i / 160, a = u * P.turns * Math.PI * 2, r = P.r0 + (P.r1 - P.r0) * u; pts.push([P.c[0] + Math.cos(a) * r, P.c[1] + Math.sin(a) * r]); }
      g.strokeStyle = P.col || CHOC; g.lineWidth = R(P.w || 0.035); g.lineCap = 'round'; strokePart(g, pts, p);
    },
    circles: function (g, P, p) { /* sauce rings */
      g.strokeStyle = P.col || CHOC; g.lineWidth = R(P.w || 0.035);
      for (var i = 0; i < P.rs.length; i++) { var q = clamp(p * P.rs.length - i); if (q <= 0) break; g.beginPath(); g.arc(X(P.c[0]), Y(P.c[1]), R(P.rs[i]), -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); g.stroke(); }
    },
    dots: function (g, P, p) {
      for (var i = 0; i < P.pts.length; i++) { if (p * P.pts.length < i + 0.2) break; g.fillStyle = P.cols ? P.cols[i % P.cols.length] : P.col || CHOC; ell(g, X(P.pts[i][0]), Y(P.pts[i][1]), R(P.r), R(P.r)); }
    },
    drags: function (g, P, p, Q) { /* the pick dragged along each path in turn: it pulls the colours it crosses into thin tails */
      var n = P.paths.length;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (var i = 0; i < n; i++) {
        var q = clamp(p * n - i); if (q <= 0) break;
        g.strokeStyle = P.col || 'rgba(176,118,70,.85)'; g.lineWidth = R(P.w || 0.012) * Q.etch; g.globalAlpha = Q.etchA;
        strokePart(g, P.paths[i], q); g.globalAlpha = 1;
      }
    },
    chain: function (g, P, p) { /* dots turned into hearts as the pick passes through them */
      var n = P.pts.length;
      for (var i = 0; i < n; i++) {
        var c = P.pts[i], passed = p * n > i + 0.5, nx = P.pts[(i + 1) % n], ang = Math.atan2(Y(nx[1]) - Y(c[1]), X(nx[0]) - X(c[0])) - Math.PI / 2;
        g.fillStyle = P.col || CHOC;
        if (passed) heartPath(g, X(c[0]), Y(c[1]), R(P.r) * 1.05, ang); else ell(g, X(c[0]), Y(c[1]), R(P.r), R(P.r));
      }
      g.strokeStyle = P.col || CHOC; g.lineWidth = 2; g.globalAlpha = 0.5; strokePart(g, P.pts.concat(P.closed ? [P.pts[0]] : []), p); g.globalAlpha = 1;
    },
    fill: function (g, P, p, Q) { if (p <= 0) return; g.fillStyle = white(Math.max(0.5, Q.alpha)); var r = R(P.r) * eo(p); ell(g, X(P.c[0]), Y(P.c[1]), r, r); },
    tri: function (g, P, p) { /* white triangle (cat ears) */
      if (p <= 0) return; g.fillStyle = white(1); g.beginPath(); g.moveTo(X(P.a[0]), Y(P.a[1])); g.lineTo(X(P.b[0]), Y(P.b[1])); var t = [P.b[0] + (P.t[0] - P.b[0]) * p, P.b[1] + (P.t[1] - P.b[1]) * p]; g.lineTo(X(t[0]), Y(t[1])); g.closePath(); g.fill();
    },
    mound: function () {}  /* 3D foam, drawn as meshes */
  };
  function drawSurface(g, spec, st, Q) {
    /* crema, lightened by the milk that sank in the base pour */
    var m = st.sunk;
    var gr = g.createRadialGradient(CW / 2, CW / 2, 20, CW / 2, CW / 2, CW / 2);
    gr.addColorStop(0, m > 0 ? '#c08048' : '#b06a33'); gr.addColorStop(0.75, m > 0 ? '#a5622f' : CREMA); gr.addColorStop(1, CREMA_D);
    g.fillStyle = gr; g.fillRect(0, 0, CW, CW);
    for (var i = 0; i < 90; i++) { g.fillStyle = 'rgba(70,35,12,' + (0.06 + rnd(i) * 0.08) + ')'; ell(g, rnd(i + 3) * CW, rnd(i + 7) * CW, 2 + rnd(i + 9) * 6, 2 + rnd(i + 11) * 5); }
    for (var k = 0; k < spec.moves.length; k++) {
      var mp = st.prog[k]; if (mp <= 0) break;
      var mv = spec.moves[k];
      (mv.draw || []).forEach(function (P) { var a = P.at ? P.at[0] : 0, b = P.at ? P.at[1] : 1, p = clamp((mp - a) / (b - a)); if (p > 0) PRIM[P.k](g, P, p, Q); });
    }
    /* soft edge where foam meets the cup */
    var eg = g.createRadialGradient(CW / 2, CW / 2, CW * 0.43, CW / 2, CW / 2, CW * 0.5); eg.addColorStop(0, 'rgba(60,30,10,0)'); eg.addColorStop(1, 'rgba(60,30,10,.55)');
    g.fillStyle = eg; g.fillRect(0, 0, CW, CW);
  }

  /* ---------------- quality from the sliders ---------------- */
  var HN = ['贴着液面 0.5 cm|Touching, 0.5 cm', '低 1 cm|Low, 1 cm', '刚好（按指引）|Just right (as guided)', '偏高 3 cm|A bit high, 3 cm', '太高 6 cm|Too high, 6 cm'];
  var FN = ['太慢|Too slow', '刚好|Just right', '太快|Too fast'];
  var DN = ['太浅 1 mm|Too shallow, 1 mm', '浅 2 mm|Shallow, 2 mm', '刚好 3 mm|Just right, 3 mm', '深 5 mm|Deep, 5 mm', '太深 8 mm|Too deep, 8 mm'];
  var SN = ['太稀|Too runny', '偏稀|A bit runny', '刚好|Just right', '偏硬|A bit stiff', '太干|Too dry'];
  function quality(spec, S) {
    var v = S.v, fl = S.x && S.x.flow != null ? S.x.flow : 1;
    if (spec.mode === 'etch') return { alpha: 1, grow: 1, gap: 1, etch: [0.45, 0.75, 1, 1.7, 2.6][v], etchA: [0.35, 0.75, 1, 1, 0.85][v], mound: 1 };
    if (spec.mode === '3d') return { alpha: 1, grow: 1, gap: 1, etch: 1, etchA: 1, mound: [0.35, 0.65, 1, 1.15, 1.2][v], spread: [1.3, 1.12, 1, 0.95, 0.9][v] };
    return {
      alpha: [1, 1, 1, 0.72, 0.35][v] * [0.85, 1, 1][fl],
      grow: [1.2, 1.08, 1, 0.8, 0.5][v] * [0.85, 1, 1.17][fl],
      gap: [0.3, 0.75, 1, 1, 0.9][v] * [1.1, 1, 0.5][fl], etch: 1, etchA: 1, mound: 1
    };
  }
  function readouts(spec, v, S) {
    var Q = quality(spec, S || { v: v, x: {} }), fl = S && S.x && S.x.flow != null ? S.x.flow : 1, stars = '★★★★★'.slice(0, spec.level) + '☆☆☆☆☆'.slice(0, 5 - spec.level);
    if (spec.mode === 'etch') return [['线条|Lines', v === 2 ? '清楚细致 ✓|Clean and fine ✓' : v < 2 ? '太淡、断续|Faint and broken' : '太粗、混浊|Thick and muddy'], ['清晰度|Sharpness', Math.round(Q.etchA * (v > 2 ? 70 : 100)) + ' %'], ['难度|Difficulty', stars]];
    if (spec.mode === '3d') return [['奶泡|Foam', v === 2 ? '能立起来 ✓|Holds its shape ✓' : v < 2 ? '会塌下去|Slumps' : '干、裂开|Dry and cracking'], ['高度|Height', Math.round(Q.mound * 2.2 * 10) / 10 + ' cm'], ['难度|Difficulty', stars]];
    var contrast = Math.round(Q.alpha * 100), sharp = Math.round(Math.min(100, Q.gap * 88 + 8)), sym = Math.max(40, 96 - Math.abs(v - 2) * 8 - Math.abs(fl - 1) * 11);
    var note = v >= 3 ? '牛奶沉下去，白色太少|Milk sinks: too little white' : v <= 0 ? '一团白，线条糊在一起|A white blob: lines merge' : fl === 2 ? '流太快，图案被冲开|Too fast: the design washes out' : fl === 0 ? '流太慢，白色断开|Too slow: the white breaks up' : '图案清楚 ✓|Crisp design ✓';
    return [['结果|Result', note], ['对比|Contrast', contrast + ' %'], ['清晰|Sharpness', sharp + ' %'], ['对称|Symmetry', sym + ' %'], ['难度|Difficulty', stars]];
  }

  /* ---------------- the 3D scene ---------------- */
  var CAMS = {
    side: { cam: [4.6, 1.9, 0.7], at: [0, 1.35, 0.3] },
    top: { cam: [0.02, 4.6, 1.05], at: [0, 0.95, 0.05] },
    over: { cam: [3.4, 3.5, 0.5], at: [0, 1.0, 0.15] },
    eye: { cam: [1.6, 2.7, 3.9], at: [0, 1.1, 0.3] }
  };
  /* inner profile of the cup: [radius, axial height] */
  var IN = [[0.33, 0.1], [0.48, 0.3], [0.59, 0.55], [0.635, 0.75]];
  function rin(s) { for (var i = 1; i < IN.length; i++) if (s <= IN[i][1] || i === IN.length - 1) { var a = IN[i - 1], b = IN[i], u = clamp((s - a[1]) / (b[1] - a[1])); return a[0] + (b[0] - a[0]) * u; } return IN[0][0]; }
  var SRIM = 0.75;

  function textTag(K, w) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 112;
    var g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    var s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    s.scale.set(w || 0.8, (w || 0.8) * 112 / 512, 1); s.renderOrder = 20; K.root.add(s);
    var last = '';
    s.set = function (str, col) {
      if (str === last) return; last = str;
      g.clearRect(0, 0, 512, 112); g.fillStyle = 'rgba(255,255,255,.93)'; g.strokeStyle = col || '#8a4b22'; g.lineWidth = 6;
      g.beginPath(); if (g.roundRect) g.roundRect(4, 4, 504, 104, 26); else g.rect(4, 4, 504, 104); g.fill(); g.stroke();
      g.fillStyle = col || '#8a4b22'; g.font = '800 62px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, 256, 60);
      t.needsUpdate = true;
    };
    return s;
  }
  function lineObj(K, color, n, dashed) {
    var geo = new T.BufferGeometry(), arr = new Float32Array(n * 3);
    geo.setAttribute('position', new T.BufferAttribute(arr, 3));
    var mat = dashed ? new T.LineDashedMaterial({ color: color, dashSize: 0.05, gapSize: 0.035, depthTest: false, transparent: true }) : new T.LineBasicMaterial({ color: color, depthTest: false, transparent: true, linewidth: 2 });
    var l = new T.Line(geo, mat); l.renderOrder = 19; l.frustumCulled = false; K.root.add(l);
    l.setPts = function (pts) { for (var i = 0; i < n; i++) { var p = pts[Math.min(i, pts.length - 1)]; arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z; } geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, Math.min(n, pts.length)); if (dashed) l.computeLineDistances(); };
    return l;
  }

  function buildArt(spec) {
    return function (K, S) {
      var M = K.m, CMATS = C.mats(K);
      K.room('counter', { top: '#d6cfc4', tile: '#f1ece4' });
      var Q = quality(spec, S);
      /* ----- the cup, held in a hand, tilting about its base ----- */
      var P0 = new T.Vector3(0, 0.42, 0);
      var cupG = K.group([P0.x, P0.y, P0.z]);
      var cer = M.ceramic('#fbfaf6');
      K.lathe([[0.001, 0], [0.26, 0], [0.32, 0.03], [0.5, 0.26], [0.64, 0.52], [0.7, 0.76], [0.66, 0.77], IN[3], IN[2], IN[1], IN[0], [0.001, 0.1]], cer, null, { p: cupG, shell: true, seg: 56 });
      K.torus(0.17, 0.045, cer, [0.72, 0.45, 0], { p: cupG, arc: Math.PI * 1.25, rz: -Math.PI * 0.62, shell: true });
      var skin = M.matte('#e2ad84');
      K.ball(0.36, skin, [-0.05, -0.07, 0], { p: cupG, s: [1.15, 0.28, 1.15] });
      [-0.22, -0.075, 0.075, 0.22].forEach(function (z, i) { var tip = [-0.5 - (i === 0 || i === 3 ? 0 : 0.02), 0.32 - Math.abs(z) * 0.4, z * 1.1]; K.rod([-0.3, -0.05, z], tip, 0.055, skin, { p: cupG }); K.ball(0.056, skin, tip, { p: cupG }); });
      K.rod([0.15, -0.08, 0.32], [0.42, 0.18, 0.4], 0.06, skin, { p: cupG });
      K.rod([-0.25, -0.12, 0.05], [-1.25, -0.6, 0.55], 0.17, skin, { p: cupG });
      /* the level coffee surface (its outline follows the tilted cup wall) */
      var NB = 64, pos = new Float32Array((NB + 2) * 3), uv = new Float32Array((NB + 2) * 2), idx = [];
      for (var i = 0; i < NB; i++) idx.push(0, i + 2, i + 1);
      var sg = new T.BufferGeometry(); sg.setIndex(idx); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.BufferAttribute(uv, 2));
      var cv = document.createElement('canvas'); cv.width = cv.height = CW;
      var g2 = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      var smat = new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0, envMapIntensity: 0.6 });
      var surf = new T.Mesh(sg, smat); surf.receiveShadow = true; K.root.add(surf);
      uv[0] = 0.5; uv[1] = 0.5;
      for (var j = 0; j <= NB; j++) { var a = j / NB * Math.PI * 2; uv[(j + 1) * 2] = 0.5 + 0.5 * Math.cos(a); uv[(j + 1) * 2 + 1] = 0.5 - 0.5 * Math.sin(a); }
      var bnd = []; for (var b = 0; b <= NB; b++) bnd.push(new T.Vector3());
      var ctr = new T.Vector3();
      function toWorld(x, s, z, th, out) { return out.set(P0.x + x, P0.y + s * Math.cos(th) - z * Math.sin(th), P0.z + s * Math.sin(th) + z * Math.cos(th)); }
      var lastKey = '';
      function shapeSurface(th, Ly) {
        var key = th.toFixed(4) + ',' + Ly.toFixed(4); if (key === lastKey) return; lastKey = key;
        var sc = (Ly - P0.y) / Math.cos(th);
        toWorld(0, sc, 0, th, ctr); pos[0] = ctr.x; pos[1] = Ly + 0.004; pos[2] = ctr.z;
        for (var j = 0; j <= NB; j++) {
          var a = j / NB * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), lo = 0.1, hi = SRIM;
          for (var it = 0; it < 22; it++) { var md = (lo + hi) / 2, y = P0.y + md * Math.cos(th) - rin(md) * sa * Math.sin(th); if (y > Ly) hi = md; else lo = md; }
          var s = (lo + hi) / 2, r = rin(s) * 0.985;
          toWorld(r * ca, s, r * sa, th, bnd[j]);
          pos[(j + 1) * 3] = bnd[j].x; pos[(j + 1) * 3 + 1] = Ly + 0.004; pos[(j + 1) * 3 + 2] = bnd[j].z;
        }
        sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); sg.computeBoundingSphere();
      }
      /* pattern point (u, w) -> world point on the surface */
      function onSurf(u, w, out) {
        var r = Math.min(1, Math.hypot(u, w)), a = Math.atan2(w, u); if (a < 0) a += Math.PI * 2;
        var f = a / (Math.PI * 2) * NB, j = Math.floor(f), q = f - j, b0 = bnd[j], b1 = bnd[Math.min(NB, j + 1)];
        out.set(b0.x + (b1.x - b0.x) * q, b0.y + (b1.y - b0.y) * q, b0.z + (b1.z - b0.z) * q);
        out.sub(ctr).multiplyScalar(r).add(ctr); out.y = ctr.y; return out;
      }
      /* ----- cut-away panel (X-ray): what happens under the surface ----- */
      var pc = document.createElement('canvas'); pc.width = 320; pc.height = 180;
      var pg = pc.getContext('2d'), ptex = new T.CanvasTexture(pc); ptex.encoding = T.sRGBEncoding;
      var panel = K.mesh(new T.PlaneGeometry(1.6, 0.9), new T.MeshBasicMaterial({ map: ptex, transparent: true, side: T.DoubleSide, toneMapped: false, depthWrite: false }), [0.02, 0.4, 0], { p: cupG, ry: Math.PI / 2, cast: false });
      K.onlyXray(panel);
      function pz(z) { return (0.8 - z) / 1.6 * 320; }
      function ps(s) { return (0.85 - s) / 0.9 * 180; }
      function drawPanel(th, Ly, mv, mp, sunkAmt, whiteAmt) {
        pg.clearRect(0, 0, 320, 180); pg.save(); pg.beginPath();
        pg.moveTo(pz(-IN[3][0]), ps(IN[3][1])); for (var i = 3; i >= 0; i--) pg.lineTo(pz(-IN[i][0]), ps(IN[i][1])); for (var k = 0; k < 4; k++) pg.lineTo(pz(IN[k][0]), ps(IN[k][1]));
        pg.closePath(); pg.clip();
        var Lr = Ly - P0.y;
        function sl(z) { return (Lr + z * Math.sin(th)) / Math.cos(th); }
        /* coffee below the level line */
        pg.fillStyle = sunkAmt > 0.1 ? '#7a4626' : '#3d1f0e'; pg.beginPath(); pg.moveTo(pz(-0.8), ps(sl(-0.8))); pg.lineTo(pz(0.8), ps(sl(0.8))); pg.lineTo(pz(0.8), 180); pg.lineTo(pz(-0.8), 180); pg.fill();
        /* crema band */
        pg.strokeStyle = '#c98a4c'; pg.lineWidth = 7; pg.beginPath(); pg.moveTo(pz(-0.8), ps(sl(-0.8)) + 3); pg.lineTo(pz(0.8), ps(sl(0.8)) + 3); pg.stroke();
        if (mv && mv.tool === 'jug' && mp > 0 && mp < 1) {
          var zt = (mv.to ? mv.at[1] + (mv.to[1] - mv.at[1]) * mp : mv.at[1]) * 0.6, x0 = pz(zt), y0 = ps(sl(zt));
          if (mv.h >= 4) { /* high: the stream dives under the crema and curls into the coffee */
            pg.strokeStyle = 'rgba(250,244,232,.85)'; pg.lineWidth = 5;
            for (var c = 0; c < 4; c++) { pg.beginPath(); pg.moveTo(x0, y0); pg.bezierCurveTo(x0 + (c - 1.5) * 18, y0 + 30, x0 + (c - 1.5) * 40, y0 + 55 + c * 8, x0 + (c - 1.5) * 25, y0 + 85); pg.stroke(); }
          } else { /* low: foam floats and spreads on top */
            pg.fillStyle = 'rgba(253,248,238,.95)'; pg.beginPath(); pg.ellipse(x0 - 20, y0 + 4, 30 + whiteAmt * 70, 7 + whiteAmt * 4, -th * 0.9, 0, 7); pg.fill();
          }
        } else if (whiteAmt > 0.05) { pg.fillStyle = 'rgba(253,248,238,.9)'; pg.beginPath(); pg.ellipse(pz(0), ps(sl(0)) + 4, 40 + whiteAmt * 70, 6, -th * 0.9, 0, 7); pg.fill(); }
        pg.restore();
        pg.font = '700 15px system-ui'; pg.fillStyle = '#fff'; pg.fillText(mv && mv.tool === 'jug' && mv.h >= 4 ? '⬇ 沉到下面 / sinks' : '⬆ 浮在上面 / floats', 8, 172);
        ptex.needsUpdate = true;
      }
      /* ----- the milk jug ----- */
      var jugP = K.group([1.6, 0, 1.0]), jug = K.group(null, { p: jugP }), steel = M.steel();
      K.lathe([[0.001, 0], [0.4, 0], [0.45, 0.05], [0.47, 0.45], [0.44, 0.95], [0.4, 1.22], [0.42, 1.28]], steel, null, { p: jug, shell: true });
      var spCone = K.cyl(0.03, 0.15, 0.36, steel, [0, 1.2, -0.48], { p: jug, shell: true });
      spCone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0, 0.33, -1).normalize());
      K.tube([[0, 1.15, 0.42], [0, 1.15, 0.75], [0, 0.55, 0.78], [0, 0.35, 0.44]], 0.055, M.black(), { p: jug, seg: 40 });
      var milkTop = K.cyl(0.43, 0.43, 0.02, M.matte('#fbf6ec'), [0, 0.7, 0], { p: jug }); K.onlyXray(milkTop);
      var tipL = new T.Vector3(0, 1.2, -0.48).add(new T.Vector3(0, 0.33, -1).normalize().multiplyScalar(0.19));
      var probe = [];
      [0.02, 0.3, 0.6, 0.9, 1.2, 1.28].forEach(function (y) { var r = y > 1.1 ? 0.42 : y < 0.05 ? 0.4 : 0.46; for (var a = 0; a < 18; a++) probe.push(new T.Vector3(Math.cos(a / 18 * 6.283) * r, y, Math.sin(a / 18 * 6.283) * r)); });
      for (var q = 0; q <= 4; q++) probe.push(new T.Vector3(0, 1.2 + q * 0.012, -0.48 - q * 0.035));
      /* ----- other tools ----- */
      var pick = K.group([-1.4, 0.03, 1.2]);
      K.rod([0, 0, 0], [0, 0.55, 0], 0.012, M.chrome(), { p: pick });
      K.cyl(0.035, 0.035, 0.32, M.wood('#8a5a33'), [0, 0.7, 0], { p: pick });
      var bottle = K.group([-1.5, 0, 0.3]);
      K.cyl(0.16, 0.16, 0.55, M.plastic('#4a2412'), [0, 0.4, 0], { p: bottle });
      K.cyl(0.03, 0.09, 0.14, M.plastic('#d8d2c8'), [0, 0.07, 0], { p: bottle });
      var dropper = K.group([-1.7, 0, 0.6]);
      K.cyl(0.035, 0.03, 0.45, M.glass('#ffffff', 0.4), [0, 0.25, 0], { p: dropper });
      var dropFill = K.cyl(0.028, 0.025, 0.3, M.plastic(spec.dye || '#7fb04f'), [0, 0.2, 0], { p: dropper });
      K.ball(0.06, M.rubber('#d33'), [0, 0.52, 0], { p: dropper, s: [1, 1.4, 1] });
      var spoon = K.group([1.6, 0.02, -0.4]);
      K.dome(0.1, M.steel(), [0, 0, 0], { p: spoon, rx: Math.PI });
      K.rod([0, 0.02, 0.08], [0, 0.32, 0.75], 0.018, M.steel(), { p: spoon });
      var toolStream = C.pour(K, '#fbf6ec'), sauceStream = C.pour(K, '#3a1a0b');
      /* foam mounds for 3D art */
      var mounds = [];
      spec.moves.forEach(function (mv, k) { (mv.draw || []).forEach(function (P) { if (P.k === 'mound') { var mm = K.ball(1, M.matte('#fffaf0', { own: true }), [0, 0, 0], { cast: true }); mm.visible = false; mounds.push({ m: mm, P: P, k: k }); } }); });
      /* ----- guides: angle arcs, height bar, target ring, tags ----- */
      var cupArc = lineObj(K, '#2f7ad6', 26), cupRef = lineObj(K, '#2f7ad6', 2, true), cupAx = lineObj(K, '#2f7ad6', 2);
      var jugArc = lineObj(K, '#d6492f', 26), jugRef = lineObj(K, '#d6492f', 2, true), jugAx = lineObj(K, '#d6492f', 2);
      var hBar = lineObj(K, '#2f9e44', 2, true);
      var cupTag = textTag(K, 0.62), jugTag = textTag(K, 0.62), hTag = textTag(K, 0.52), posTag = textTag(K, 0.62);
      var target = K.torus(0.06, 0.012, M.glow('#ffcc33', 1.2), [0, 0, 0], { rx: Math.PI / 2, cast: false });
      target.renderOrder = 18; target.material.depthTest = false;
      var pathLine = lineObj(K, '#ffcc33', 60, true);
      /* microscope of the microfoam */
      var lens = K.group([-1.15, 1.75, 0.9]);
      K.torus(0.55, 0.035, M.metal('#5b4636'), [0, 0, 0], { p: lens, cast: false });
      K.mesh(new T.CircleGeometry(0.53, 48), new T.MeshBasicMaterial({ color: '#fbf5ea', toneMapped: false }), [0, 0, -0.02], { p: lens, cast: false });
      var bub = []; for (var bb = 0; bb < 36; bb++) bub.push(K.torus(1, 0.12, M.glass('#d9e6f0', 0.65), [0, 0, 0], { p: lens, cast: false }));
      lens.visible = false;

      /* ----- the timeline ----- */
      var moves = spec.moves, NM = moves.length;
      var st = { prog: [], sunk: 0 };
      function stateAt(k, p) { /* interpolated pose for move k at progress p */
        var m = moves[k], prev = moves[k - 1] || { cup: m.cup, jug: m.jug || 30, h: 10, fill: 0.32, at: m.at };
        var e = H.ease(clamp(p / 0.18));
        var at = m.to ? [m.at[0] + (m.to[0] - m.at[0]) * p, m.at[1] + (m.to[1] - m.at[1]) * p] : m.at.slice();
        if (m.path) { var L = polyLen(m.path) * p, acc = 0, pt = m.path[m.path.length - 1]; for (var i = 1; i < m.path.length; i++) { var s = Math.hypot(m.path[i][0] - m.path[i - 1][0], m.path[i][1] - m.path[i - 1][1]); if (acc + s >= L) { var qq = (L - acc) / (s || 1); pt = [m.path[i - 1][0] + (m.path[i][0] - m.path[i - 1][0]) * qq, m.path[i - 1][1] + (m.path[i][1] - m.path[i - 1][1]) * qq]; break; } acc += s; } at = pt; }
        if (m.wig) at[0] += (m.wig[0] / 2 / RCM) * Math.sin(p * m.t * m.wig[1] * Math.PI * 2) * (1 - 0.3 * p);
        return {
          cup: (prev.cup + (m.cup - prev.cup) * e) * (m.tool === 'jug' ? 1 : 1),
          jug: m.tool === 'jug' ? (prev.tool === 'jug' ? prev.jug + (m.jug - prev.jug) * e : m.jug) : 0,
          h: m.tool === 'jug' ? (prev.tool === 'jug' ? prev.h + (m.h - prev.h) * e : m.h) : m.h,
          fill: (prev.fill || 0.32) + ((m.fill || prev.fill || 0.32) - (prev.fill || 0.32)) * (m.tool === 'jug' ? p : 1),
          at: at, flow: m.tool === 'jug' && p > 0.06 && p < 0.97 ? 1 : 0
        };
      }
      var tmp = new T.Vector3(), tip = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(), loc = new T.Vector3(), pivotInv = new T.Matrix4();
      var lastDraw = '';
      var curLy = 0;
      function clashDepth(th) {
        /* how far up the jug must move so that no part of it is in the cup wall or under the coffee surface */
        jugP.updateMatrixWorld(true); var worst = 0;
        for (var i = 0; i < probe.length; i++) {
          tmp.copy(probe[i]); jug.localToWorld(tmp);
          var dy = tmp.y - P0.y, dz = tmp.z - P0.z, s = dy * Math.cos(th) + dz * Math.sin(th), z = -dy * Math.sin(th) + dz * Math.cos(th), x = tmp.x - P0.x;
          if (s < -0.02 || s > 0.8) continue;
          var rr = Math.hypot(x, z), ri = rin(Math.min(Math.max(s, 0.1), SRIM));
          var inWall = rr > ri - 0.02 && rr < ri + 0.07, inCoffee = rr <= ri && tmp.y < curLy + 0.005, under = s < 0.1 && rr < 0.36;
          if (inWall || inCoffee || under) worst = Math.max(worst, inCoffee ? curLy + 0.01 - tmp.y : 0.02);
        }
        return worst;
      }
      K.on(function () {
        Q = quality(spec, S);
        /* which move, and how far through it */
        var mk = S.step - 1, p = S.f, done = S.step > NM;
        for (var k = 0; k < NM; k++) st.prog[k] = done || k < mk ? 1 : k === mk ? clamp(p) : 0;
        var cur = mk >= 0 && mk < NM ? moves[mk] : null;
        var ps0 = cur ? stateAt(mk, clamp(p)) : done ? { cup: 0, jug: 0, h: 10, fill: moves[NM - 1].fill || 0.93, at: [0, 0], flow: 0 } : { cup: moves[0].cup, jug: 0, h: 10, fill: 0.32, at: [0, 0], flow: 0 };
        var hRule = spec.mode ? 1 : [0.5, 0.65, 1, 1.6, 2.6][S.v];   /* the slider changes the real spout height in the design moves */
        var realH = cur && cur.tool === 'jug' && cur.h <= 2 ? ps0.h * hRule : ps0.h;
        st.sunk = clamp(st.prog[0] * 1.2);
        var th = ps0.cup * Math.PI / 180;
        cupG.rotation.x = th;
        /* liquid level: from the fill fraction, kept below the low (near) rim */
        var sFill = 0.1 + (SRIM - 0.1) * ps0.fill, Ly = P0.y + sFill * Math.cos(th);
        var nearRim = P0.y + SRIM * Math.cos(th) - rin(SRIM) * Math.sin(th) - 0.03;
        Ly = Math.min(Ly, nearRim);
        shapeSurface(th, Ly); curLy = Ly;
        /* pattern */
        var key = S.step + ':' + Math.round(p * 80) + ':' + S.v + ':' + (S.x ? S.x.flow : 1);
        if (key !== lastDraw || S.force) { lastDraw = key; drawSurface(g2, spec, st, Q); tex.needsUpdate = true; }
        /* tools */
        var useJug = !!cur && cur.tool === 'jug';
        onSurf(ps0.at[0], ps0.at[1], A);
        if (useJug) {
          var phi = ps0.jug * Math.PI / 180;
          jug.rotation.x = -phi; jugP.position.set(0, 0, 0); jugP.updateMatrixWorld(true);
          tip.copy(tipL); jug.localToWorld(tip);
          jugP.position.set(A.x - tip.x, A.y + realH * CM - tip.y, A.z - tip.z);
          var lift = 0; for (var it = 0; it < 30; it++) { var c = clashDepth(th); if (c <= 0) break; jugP.position.y += Math.min(0.04, c); lift += Math.min(0.04, c); }
          window.__artLift = lift;
          jugP.updateMatrixWorld(true); tip.copy(tipL); jug.localToWorld(tip);
          toolStream.set(tip, A, ps0.flow ? 1 : 0, [0.008, 0.014, 0.022][cur.flow] * (cur.h > 3 ? 0.8 : 1.2));
          milkTop.position.y = 0.7 - 0.4 * clamp(ps0.fill);
        } else {
          jugP.position.set(1.55, 0, 1.05); jug.rotation.x = 0; toolStream.set(A, A, 0);
        }
        /* pick, sauce bottle, dropper, spoon */
        var tl = cur ? cur.tool : '';
        pick.position.set(-1.4, 0.03, 1.2); pick.rotation.set(0, 0, Math.PI / 2);
        bottle.position.set(-1.5, 0, 0.3); bottle.rotation.set(0, 0, 0);
        dropper.position.set(-1.7, 0, 0.6); dropper.rotation.set(0, 0, 0);
        spoon.position.set(1.6, 0.02, -0.4); spoon.rotation.set(0, 0, 0);
        sauceStream.set(A, A, 0);
        if (tl === 'pick') { pick.position.set(A.x, A.y - cur.depth * 0.014, A.z); pick.rotation.set((90 - cur.ang) * Math.PI / 180, 0, 0); }
        if (tl === 'sauce' || tl === 'dropper') {
          var tool = tl === 'sauce' ? bottle : dropper;
          tool.position.set(A.x, A.y + cur.h * CM, A.z); tool.rotation.set(0.25, 0, 0);
          sauceStream.mat.color.set(tl === 'sauce' ? '#3a1a0b' : spec.dye || '#7fb04f');
          sauceStream.set(tmp.copy(tool.position), A, p > 0.05 && p < 0.97 ? 1 : 0, 0.012);
        }
        if (tl === 'spoon') { spoon.position.set(A.x, A.y + 0.12 + 0.1 * Math.sin(p * Math.PI * 4), A.z + 0.05); spoon.rotation.set(-0.2, 0, 0); }
        /* foam mounds */
        mounds.forEach(function (o) {
          var pr = st.prog[o.k]; o.m.visible = pr > 0; if (!pr) return;
          var a0 = o.P.at ? o.P.at[0] : 0, b0 = o.P.at ? o.P.at[1] : 1, g3 = clamp((pr - a0) / (b0 - a0)); o.m.visible = g3 > 0;
          onSurf(o.P.c[0], o.P.c[1], B);
          var r = o.P.r * rin(SRIM) * (Q.spread || 1) * eo(g3);
          o.m.position.set(B.x, B.y, B.z); o.m.scale.set(r, r * (o.P.h || 0.9) * Q.mound, r);
        });
        /* guides */
        var showG = !!cur && S.step <= NM;
        [cupArc, cupRef, cupAx, cupTag].forEach(function (o) { o.visible = showG; });
        var gx = 0.95, piv = new T.Vector3(gx, P0.y, P0.z);
        if (showG) {
          var pts = [], R0 = 0.75;
          for (var i = 0; i <= 25; i++) { var a = th * i / 25; pts.push(new T.Vector3(gx, P0.y + Math.cos(a) * R0, P0.z + Math.sin(a) * R0)); }
          cupArc.setPts(pts); cupRef.setPts([piv, new T.Vector3(gx, P0.y + 1.05, P0.z)]);
          cupAx.setPts([piv, new T.Vector3(gx, P0.y + Math.cos(th) * 1.05, P0.z + Math.sin(th) * 1.05)]);
          cupTag.position.set(gx + 0.05, P0.y + 1.2, P0.z + Math.sin(th / 2) * 0.6 - 0.15); cupTag.set('杯 Cup ' + Math.round(ps0.cup) + '°', '#2f7ad6');
        }
        var jg = !!(useJug && showG);
        [jugArc, jugRef, jugAx, jugTag, hBar, hTag].forEach(function (o) { o.visible = jg; });
        if (jg) {
          up.set(0, 1, 0).applyQuaternion(jug.getWorldQuaternion(new T.Quaternion()));
          var jpts = [], R1 = 0.45, phi2 = ps0.jug * Math.PI / 180;
          for (var j = 0; j <= 25; j++) { var a2 = phi2 * j / 25; jpts.push(new T.Vector3(tip.x + 0.25, tip.y + Math.cos(a2) * R1, tip.z - Math.sin(a2) * R1)); }
          jugArc.setPts(jpts); jugRef.setPts([new T.Vector3(tip.x + 0.25, tip.y, tip.z), new T.Vector3(tip.x + 0.25, tip.y + 0.62, tip.z)]);
          jugAx.setPts([new T.Vector3(tip.x + 0.25, tip.y, tip.z), new T.Vector3(tip.x + 0.25 + up.x * 0.62, tip.y + up.y * 0.62, tip.z + up.z * 0.62)]);
          jugTag.position.set(tip.x + 0.3, tip.y + 0.78, tip.z + 0.1); jugTag.set('壶 Jug ' + Math.round(ps0.jug) + '°', '#d6492f');
          hBar.setPts([new T.Vector3(tip.x - 0.12, tip.y, tip.z), new T.Vector3(tip.x - 0.12, A.y, tip.z)]);
          hTag.position.set(tip.x - 0.55, (tip.y + A.y) / 2 + 0.12, tip.z + 0.15); hTag.set('↕ ' + (Math.round(realH * 10) / 10) + ' cm', '#2f9e44');
        }
        posTag.visible = showG && S.step > 0;
        target.visible = posTag.visible;
        if (showG) { target.position.set(A.x, A.y + 0.008, A.z); posTag.position.set(A.x - 0.35, A.y + 0.18, A.z + 0.55); posTag.set(cur.tool === 'pick' ? '针 Pick ' + cur.ang + '°' : cur.tool === 'jug' ? (FLOW[cur.flow].split('|')[1].replace('a ', '').replace(' stream', '')) : cur.tool === 'spoon' ? 'spoon' : '↧ ' + cur.h + ' cm', '#a1600a'); }
        /* the path of the move, drawn on the surface */
        pathLine.visible = showG && !!(cur.to || cur.path || cur.wig);
        if (pathLine.visible) {
          var src = cur.path || (cur.wig ? null : [cur.at, cur.to]), pp = [];
          if (!src) { for (var w = 0; w <= 59; w++) { var u2 = w / 59, ww = cur.at[1] + (cur.to[1] - cur.at[1]) * u2, uu = cur.at[0] + (cur.to[0] - cur.at[0]) * u2 + (cur.wig[0] / 2 / RCM) * Math.sin(u2 * cur.t * cur.wig[1] * Math.PI * 2) * (1 - 0.3 * u2); pp.push(onSurf(uu, ww, new T.Vector3()).setY(Ly + 0.01)); } }
          else { var Lp = polyLen(src); for (var s2 = 0; s2 <= 59; s2++) { var L2 = Lp * s2 / 59, acc2 = 0, pt2 = src[src.length - 1]; for (var i2 = 1; i2 < src.length; i2++) { var seg = Math.hypot(src[i2][0] - src[i2 - 1][0], src[i2][1] - src[i2 - 1][1]); if (acc2 + seg >= L2) { var q2 = (L2 - acc2) / (seg || 1); pt2 = [src[i2 - 1][0] + (src[i2][0] - src[i2 - 1][0]) * q2, src[i2 - 1][1] + (src[i2][1] - src[i2 - 1][1]) * q2]; break; } acc2 += seg; } pp.push(onSurf(pt2[0], pt2[1], new T.Vector3()).setY(Ly + 0.01)); } }
          pathLine.setPts(pp);
        }
        /* X-ray panel and microscope */
        drawPanel(th, Ly, cur, p, st.sunk, clamp(st.prog.reduce(function (a2, b2) { return a2 + b2; }, 0) / NM));
        lens.visible = S.step === NM + 2;
        if (lens.visible) bub.forEach(function (b3, j2) { var big = S.v >= 4 && j2 % 4 === 0, s3 = big ? 0.1 + rnd(j2) * 0.04 : 0.032 + rnd(j2) * 0.012, a3 = rnd(j2 + 2) * 6.28, r3 = Math.sqrt(rnd(j2 + 3)) * 0.45; b3.scale.setScalar(s3); b3.position.set(Math.cos(a3) * r3 + Math.sin(S.t + j2) * 0.01, Math.sin(a3) * r3, 0.02); });
      });
      K.label('拿铁杯 约 9 cm 宽|Latte cup, about 9 cm wide', [-0.2, 1.35, -0.6], { to: 0 });
      K.label('拉花缸|Milk jug', [1.55, 1.55, 1.05], { to: 0 });
    };
  }

  /* ---------------- shared words ---------------- */
  var FIX = {
    heart: [['只有一团没有白色|No white appears', '壶嘴放得太高或流太慢：下降到约 1 cm 并加快。|The spout is too high or the flow too slow: come down to about 1 cm and pour faster.'], ['心形歪一边|Heart leans to one side', '拉线没有走直线，或者杯子没有放平。|The pull-through wasn\'t straight, or the cup wasn\'t level at the end.'], ['心形没有尖|No point on the heart', '收尾时提高并加快移动，拉线要穿过白色到边缘前。|Lift and move faster on the pull-through, going right through the white.']],
    tulip: [['层与层混在一起|Layers merge', '每层之间要停（提起）一下，再在稍近的位置下降。|Stop (lift) between layers, then drop in slightly nearer each time.'], ['层被推得太远|Layers are pushed too far', '每层倒得少一点、短一点。|Pour each layer smaller and shorter.'], ['最后一层太大|The last layer is too big', '留意剩下的空间，最后一层只要小小一团。|Watch the space left: the last layer is a small dot.']],
    rosetta: [['叶子太粗、太少|Leaves too thick and few', '摆动更快、更小，后退速度慢一点。|Wiggle faster and narrower, and move back more slowly.'], ['只有波浪没有叶子|Ripples but no leaves', '壶嘴要更低、贴近液面，杯子再多倾斜一点。|Bring the spout lower, right on the surface, and tilt the cup a little more.'], ['叶子歪|Crooked leaves', '手腕左右摆，不要整只手臂动；后退要走直线。|Wiggle from the wrist, not the arm, and move back in a straight line.']],
    swan: [['天鹅脖子断开|Neck breaks', '画脖子时流量要稳定，提高约 2 cm 继续倒。|Keep the flow steady for the neck, raised about 2 cm.'], ['头太大|Head too big', '头只倒半秒，马上提起收尾。|Pour the head for half a second, then lift away.']],
    etch: [['线条糊|Lines smudge', '拉花针每拉一下就擦干净；针不要插太深。|Wipe the pick after every drag and don\'t push it too deep.'], ['巧克力酱散开|Sauce spreads', '奶泡要够厚（约 1.5 cm），酱要冷一点、浓一点。|Make the foam thicker (about 1.5 cm) and use cooler, thicker sauce.']],
    d3: [['奶泡塌下去|Foam slumps', '多打发一些空气，用勺子舀最上面最硬的奶泡。|Stretch the milk more and spoon only the stiff top foam.'], ['脸部太糊|Face smudges', '用干净的针尖点巧克力酱，一下就提起。|Use a clean pick tip with sauce and lift straight away.']]
  };
  function stars(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }

  /* ---------------- the 34 patterns ---------------- */
  var C0 = [0, 0];
  var HEART_PULL = function (c, r) { return [{ k: 'pull', a: [0, c[1] + r + 0.18], b: [0, c[1] - r - 0.3], w: 0.016, tri: { c: c, r: r, len: 0.22 } }]; };
  function tulipLayers(n, wFar, wNear, rFar, rNear, sx) {
    var L = []; for (var i = 0; i < n; i++) { var u = n === 1 ? 0 : i / (n - 1); L.push({ c: [0, wFar + (wNear - wFar) * u], r: rFar + (rNear - rFar) * u, sx: sx || 1.15, gap: 1 }); } return L;
  }
  function layerMoves(L, per, o) {
    o = o || {}; var mv = [];
    for (var i = 0; i < L.length; i += per) {
      var grp = L.slice(i, i + per), draws = grp.map(function (l, j) { return { k: 'circle', c: l.c, r: l.r, sx: l.sx, drift: 0.04, at: [j / grp.length, (j + 1) / grp.length] }; });
      var a = grp[0].c, b = grp[grp.length - 1].c;
      var label = grp.length > 1 ? '第 ' + (i + 1) + '–' + (i + grp.length) + ' 层|Layers ' + (i + 1) + '–' + (i + grp.length) : '第 ' + (i + 1) + ' 层|Layer ' + (i + 1);
      var cup = Math.max(0, 22 - i * 3), jug = Math.min(80, 52 + i * 4);
      if (i === 0) mv.push(DROP([0, a[1] + 0.05], draws, { n: label, t: 1 + 0.6 * grp.length, cup: cup, jug: jug, to: [0, b[1] + 0.05], fill: 0.62 + 0.25 * (i + grp.length) / L.length, note: o.firstNote || '下降到约 1 cm 倒出第一团白色，然后停（提起一下）。|Drop to about 1 cm for the first white dot, then stop by lifting a little.' }));
      else mv.push(POUR(label, [0, a[1] + 0.05], [0, b[1] + 0.05], draws, { t: 0.8 + 0.6 * grp.length, cup: cup, jug: jug, fill: 0.62 + 0.28 * (i + grp.length) / L.length, note: '每层：下降、倒一小团把前一层往前推、停。每层都比前一层更靠近你一点。|Each layer: drop, pour a small dot that pushes the last one forward, stop. Each layer starts a little nearer to you.' }));
    }
    return mv;
  }
  function rosettaMoves(o) {
    o = o || {};
    var n = o.n || 11, w0 = o.w0 == null ? -0.68 : o.w0, w1 = o.w1 == null ? 0.5 : o.w1;
    return [
      DROP([o.u || 0, -0.05], [{ k: 'circle', c: [o.u || 0, w0 + 0.05], r: 0.1, gap: 0 }], { n: '下降出白|Drop in', cup: 25, jug: 50, fill: 0.62, note: '在中心偏远一点下降，白色一出现就开始摆动。|Drop in just past the centre; as soon as white appears, start wiggling.' }),
      POUR(o.name || '摆动后退画叶子|Wiggle back to make the leaves', [o.u || 0, -0.05], [o.u || 0, w1 + 0.08], [{ k: 'leaves', c: [o.u || 0, w0], w1: w1, n: n, width: o.width || 0.62, th: o.th || 0.045, round: o.round, taper: o.taper, rot: o.rot, flip: o.flip }],
        { t: o.t || 4, wig: o.wig || [2.5, 4], cup: 20, jug: 60, flow: 1, fill: 0.88, note: o.note || '手腕左右摆动，一边慢慢往你这边后退；每一下摆动都会变成一片叶子，被推向远端。|Wiggle from the wrist while slowly moving back toward you; each swing becomes a leaf and is pushed toward the far side.' })
    ];
  }
  var P = [];
  function add(o) { P.push(o); }

  /* ----- hearts ----- */
  add({ id: 'art-heart', name: '心形|Heart', e: '❤️', base: 'heart', level: 1, micro: true,
    what: '最基本的拉花：先倒出一个白色圆形，再从中间拉一条线穿过它，把圆变成心形。几乎所有图案都从它开始。|The most basic latte art: pour a white circle, then pull a line through it to turn it into a heart. Nearly every other pattern starts here.',
    moves: [BASE(), DROP([0, 0], [{ k: 'circle', c: [0, 0.02], r: 0.22, drift: 0.04 }], { t: 1, x: true, cam: 'side' }),
      POUR('稳定倒出圆形|Grow the circle', [0, 0], [0, 0], [{ k: 'circle', c: [0, -0.02], r: 0.5, drift: 0.06 }], { t: 2.5, cup: 10, jug: 68, fill: 0.86, note: '壶嘴保持低、位置不动，一边倒一边慢慢把杯子放平；圆形会一直变大。|Keep the spout low and still while slowly levelling the cup; the circle keeps growing.' }),
      PULL([0, 0.62], [0, -0.85], HEART_PULL([0, -0.08], 0.5))] });
  add({ id: 'art-solid-heart', name: '实心心形（和尚头）|Solid heart (monk\'s head)', e: '🤍', base: 'heart', level: 1,
    what: '心形的变化：圆形倒好后只轻轻向前收一下，不用穿过，形成一个干净的白色圆头，常用来练习控制。|A variation of the heart: once the circle is poured you only nudge forward a little without cutting through, leaving a clean round "monk\'s head". Good for practising control.',
    moves: [BASE(), DROP([0, 0.05], [{ k: 'circle', c: [0, 0.05], r: 0.25 }], { t: 1 }),
      POUR('稳定倒出圆形|Grow the circle', [0, 0.05], [0, 0.05], [{ k: 'circle', c: [0, 0.02], r: 0.55, drift: 0.04 }], { t: 3, cup: 8, jug: 68, fill: 0.88 }),
      PULL([0, 0.2], [0, 0.0], [{ k: 'pull', a: [0, 0.62], b: [0, 0.4], w: 0.014 }], { n: '轻收不穿过|Lift without cutting', t: 0.5, h: 4, note: '只往前收约 1 cm 就提起，不要穿过白色圆。|Move forward only about 1 cm and lift away without cutting the circle.' })] });
  add({ id: 'art-inverted-heart', name: '反向心形|Inverted heart', e: '💗', base: 'heart', level: 2,
    what: '心形的变化：圆形倒在远端，再从远端往你这边拉线，心尖指向你。|A variation of the heart: the circle sits toward the far side and the pull goes back toward you, so the point faces you.',
    moves: [BASE(), DROP([0, -0.25], [{ k: 'circle', c: [0, -0.2], r: 0.24 }], { t: 1, cup: 22 }),
      POUR('稳定倒出圆形|Grow the circle', [0, -0.25], [0, -0.25], [{ k: 'circle', c: [0, -0.18], r: 0.46 }], { t: 2.5, cup: 10, jug: 66, fill: 0.86 }),
      PULL([0, -0.75], [0, 0.82], [{ k: 'pull', a: [0, -0.7], b: [0, 0.82], w: 0.016, tri: { c: [0, -0.18], r: 0.46, len: 0.24, dir: 1 } }], { n: '从远端往你这边拉|Pull back toward you', note: '提高壶嘴移到图案远端，再细流一直往你这边拉过去。|Lift, move the spout past the far side of the circle, then pull a thin stream back through it toward you.' })] });
  add({ id: 'art-onion-heart', name: '洋葱心（多层心）|Onion heart', e: '🧅', base: 'heart', level: 3,
    what: '心形的变化：倒圆形时壶嘴前后小幅推动，形成一圈圈的白环，最后拉成心形。|A variation of the heart: small forward pushes while pouring the circle make rings inside it, then a pull-through turns it into a heart.',
    moves: [BASE(), DROP([0, 0.05], [{ k: 'circle', c: [0, 0.02], r: 0.2 }], { t: 1 }),
      POUR('前后推出层次|Push rings', [0, 0.05], [0, 0.0], [{ k: 'circle', c: [0, -0.02], r: 0.52, drift: 0.05 }, { k: 'rings', c: [0, -0.05], r: 0.52, n: 5 }], { t: 3, cup: 10, jug: 66, fill: 0.86, note: '每秒约 2 下、前后 1 cm 的小推动；每推一下就多一圈。|Small pushes about 1 cm forward and back, about twice a second; each push adds a ring.' }),
      PULL([0, 0.62], [0, -0.85], HEART_PULL([0, -0.08], 0.52))] });
  add({ id: 'art-ripple-heart', name: '波纹心|Ripple heart', e: '💞', base: 'heart', level: 2,
    what: '心形的变化：倒圆形时轻轻左右摆动，圆形下半部出现细细的波纹，然后拉成心形。|A variation of the heart: a gentle side-to-side wiggle while pouring the circle puts fine ripples in it before the pull-through.',
    moves: [BASE(), DROP([0, 0.05], [{ k: 'circle', c: [0, 0.02], r: 0.2 }], { t: 1 }),
      POUR('轻摆出波纹|Wiggle in ripples', [0, 0.05], [0, 0.1], [{ k: 'circle', c: [0, -0.02], r: 0.5, drift: 0.05 }, { k: 'rings', c: [0, 0.05], r: 0.5, n: 6, half: [0.15, Math.PI - 0.15], dy: 0.25 }], { t: 3, wig: [1, 3], cup: 10, jug: 66, fill: 0.86, note: '摆动很小（约 1 cm），位置几乎不动。|Keep the wiggle small, about 1 cm, without moving the spout\'s position much.' }),
      PULL([0, 0.62], [0, -0.85], HEART_PULL([0, -0.08], 0.5))] });
  add({ id: 'art-heart-stack', name: '叠心|Stacked hearts', e: '💕', base: 'heart', level: 2,
    what: '心形的变化：在一条线上倒两三个小圆，最后一条拉线把它们全部变成一串心。|A variation of the heart: two or three small circles in a line, then one pull-through turns them all into hearts.',
    moves: [BASE(), DROP([0, -0.4], [{ k: 'circle', c: [0, -0.45], r: 0.22 }], { n: '第一个小圆|First small circle', t: 1, cup: 20 }),
      POUR('第二个小圆|Second small circle', [0, -0.02], [0, -0.02], [{ k: 'circle', c: [0, -0.05], r: 0.2 }], { t: 1, cup: 12, jug: 62, fill: 0.78, note: '提起一下再在中间下降。|Lift briefly, then drop in at the centre.' }),
      POUR('第三个小圆|Third small circle', [0, 0.36], [0, 0.36], [{ k: 'circle', c: [0, 0.33], r: 0.18 }], { t: 1, cup: 6, jug: 68, fill: 0.86, note: '再提起一下，在靠近你的位置下降。|Lift again and drop in nearer to you.' }),
      PULL([0, 0.62], [0, -0.82], [{ k: 'pull', a: [0, 0.6], b: [0, -0.82], w: 0.014, tri: { c: [0, -0.45], r: 0.22, len: 0.16 } }, { k: 'pull', a: [0, 0.6], b: [0, 0.6], w: 0.01, tri: { c: [0, -0.05], r: 0.2, len: 0.12 } }, { k: 'pull', a: [0, 0.6], b: [0, 0.6], w: 0.01, tri: { c: [0, 0.33], r: 0.18, len: 0.1 } }])] });

  /* ----- tulips ----- */
  function tulip(id, n, name, level, per, extra) {
    var L = tulipLayers(n, -0.55, 0.38, 0.36, 0.2), last = L[L.length - 1];
    add(Object.assign({ id: id, name: name, e: '🌷', base: 'tulip', level: level, micro: n === 3,
      what: n + ' 层的郁金香：一团一团地倒，每团把前一团往前推成弯弯的一层，最后拉线穿过。它由心形的“圆”叠出来。|A ' + n + '-layer tulip: dot after dot, each one pushing the last into a curved layer, then a pull-through. It is built by stacking the heart\'s circle.',
      moves: [BASE()].concat(layerMoves(L, per)).concat([PULL([0, 0.68], [0, -0.85], [{ k: 'pull', a: [0, 0.66], b: [0, -0.86], w: 0.014, tri: { c: last.c, r: last.r, len: 0.08 } }])]) }, extra || {}));
  }
  tulip('art-tulip-3', 3, '三层郁金香|3-layer tulip', 2, 1);
  tulip('art-tulip-5', 5, '五层郁金香|5-layer tulip', 3, 2);
  tulip('art-tulip-7', 7, '七层郁金香|7-layer tulip', 4, 2);
  add({ id: 'art-wing-tulip', name: '翅膀郁金香|Wing tulip', e: '🪽', base: 'tulip', level: 4,
    what: '郁金香的变化：第一层用摆动倒出一圈包住整个图案的“翅膀”，里面再叠郁金香。|A variation of the tulip: the first layer is wiggled into wings that wrap the whole design, then tulip layers go inside.',
    moves: [BASE(), DROP([0, -0.15], [{ k: 'circle', c: [0, -0.2], r: 0.12, gap: 0 }], { t: 0.8 }),
      POUR('摆出翅膀|Wiggle the wings', [0, -0.15], [0, 0.2], [{ k: 'wings', c: [0, 0.1], r: 0.75, n: 6, th: 0.05, step: 0.07 }], { t: 3, wig: [3, 4], cup: 18, jug: 58, fill: 0.72, note: '摆动比叶子更宽（约 3 cm），后退距离短；翅膀会包住后面的层。|Wiggle wider than for leaves (about 3 cm) and move back only a little; the wings will wrap the later layers.' })]
      .concat(layerMoves(tulipLayers(3, -0.12, 0.32, 0.27, 0.17), 3).map(function (m) { m.n = '在翅膀里叠三层|Three layers inside the wings'; return m; }))
      .concat([PULL([0, 0.68], [0, -0.7], [{ k: 'pull', a: [0, 0.66], b: [0, -0.7], w: 0.014, tri: { c: [0, 0.32], r: 0.17, len: 0.08 } }])]) });
  add({ id: 'art-inverted-tulip', name: '反向郁金香|Inverted tulip', e: '🔻', base: 'tulip', level: 4,
    what: '郁金香的变化：层从你这边往远端叠，最后从远端往你这边拉，图案方向反过来。|A variation of the tulip: layers stack from your side toward the far side, and the pull comes back toward you, so the whole design points the other way.',
    moves: [BASE()].concat(layerMoves(tulipLayers(4, 0.5, -0.38, 0.34, 0.2), 2, { firstNote: '先在靠近你的位置倒第一团，后面的每一团都更靠远端。|Pour the first dot near you; every next dot goes further away.' }))
      .concat([PULL([0, -0.75], [0, 0.85], [{ k: 'pull', a: [0, -0.72], b: [0, 0.86], w: 0.014, tri: { c: [0, -0.38], r: 0.2, len: 0.08, dir: 1 } }], { n: '从远端往你这边拉|Pull back toward you' })]) });
  add({ id: 'art-wave-tulip', name: '波浪郁金香|Wave tulip', e: '🌊', base: 'tulip', level: 4,
    what: '郁金香的变化：每一层都边倒边轻轻摆动，层的边缘变成波浪。|A variation of the tulip: each layer is wiggled slightly as it is poured, so the layer edges become waves.',
    moves: [BASE()].concat(layerMoves(tulipLayers(4, -0.5, 0.35, 0.36, 0.22), 2).map(function (m) { m.wig = [1.2, 4]; (m.draw || []).forEach(function (d) { m.draw.push({ k: 'rings', c: d.c, r: d.r, n: 3, half: [0.2, Math.PI - 0.2], dy: 0.12, at: d.at }); }); return m; }))
      .concat([PULL([0, 0.68], [0, -0.85], [{ k: 'pull', a: [0, 0.66], b: [0, -0.86], w: 0.014, tri: { c: [0, 0.35], r: 0.22, len: 0.08 } }])]) });
  add({ id: 'art-lotus', name: '莲花|Lotus', e: '🪷', base: 'tulip', level: 5,
    what: '郁金香和翅膀的组合：几层宽宽的翅膀像花瓣一样叠起来，中间一个小心形。|A combination of tulip and wings: several wide wing layers stack like petals around a small heart in the middle.',
    moves: [BASE(), DROP([0, -0.1], [{ k: 'circle', c: [0, -0.15], r: 0.12, gap: 0 }], { t: 0.8 }),
      POUR('第一层花瓣|First petals', [0, -0.1], [0, 0.1], [{ k: 'wings', c: [0, 0.05], r: 0.78, n: 4, th: 0.06, step: 0.09 }], { t: 2.5, wig: [3, 3.5], cup: 18, jug: 58, fill: 0.7 }),
      POUR('第二层花瓣|Second petals', [0, 0.1], [0, 0.25], [{ k: 'wings', c: [0, 0.18], r: 0.5, n: 4, th: 0.05, step: 0.11 }], { t: 2, wig: [2, 4], cup: 12, jug: 64, fill: 0.82 }),
      POUR('中心小圆|Small centre circle', [0, 0.3], [0, 0.3], [{ k: 'circle', c: [0, 0.27], r: 0.16 }], { t: 1, cup: 5, jug: 70, fill: 0.88 }),
      PULL([0, 0.6], [0, 0.0], [{ k: 'pull', a: [0, 0.58], b: [0, 0.02], w: 0.012, tri: { c: [0, 0.27], r: 0.16, len: 0.08 } }], { n: '短拉线成心|Short pull into a heart' })] });
  add({ id: 'art-tulip-wings', name: '郁金香加叶子|Tulip with leaves', e: '🌿', base: 'tulip', level: 5,
    what: '郁金香和叶子的组合：先在两边各摆出一小片斜的叶子，再在中间叠郁金香。|A combination: a small slanted rosetta on each side, then a tulip in the middle.',
    moves: [BASE()].concat(rosettaMoves({ u: -0.32, w0: -0.55, w1: 0.25, n: 7, width: 0.26, rot: 0.35, name: '左边的叶子|Left leaf', t: 2 }).slice(0, 2))
      .concat([POUR('右边的叶子|Right leaf', [0.32, -0.05], [0.32, 0.3], [{ k: 'leaves', c: [0.32, -0.55], w1: 0.25, n: 7, width: 0.26, rot: -0.35 }], { t: 2, wig: [1.8, 4], cup: 15, jug: 62, fill: 0.78, note: '提起移到右边，用同样的摆动画第二片。|Lift, move to the right and wiggle the second leaf the same way.' })])
      .concat(layerMoves(tulipLayers(3, -0.35, 0.3, 0.2, 0.13), 3).map(function (m) { m.n = '中间叠三层|Three layers in the middle'; m.fill = 0.9; return m; }))
      .concat([PULL([0, 0.68], [0, -0.7], [{ k: 'pull', a: [0, 0.66], b: [0, -0.7], w: 0.012, tri: { c: [0, 0.3], r: 0.13, len: 0.06 } }])]) });

  /* ----- rosettas ----- */
  function rosetta(id, name, level, o, extra) {
    add(Object.assign({ id: id, name: name, e: '🌿', base: 'rosetta', level: level,
      moves: [BASE()].concat(rosettaMoves(o)).concat([PULL([0, (o.w1 == null ? 0.5 : o.w1) + 0.18], [0, (o.w0 == null ? -0.68 : o.w0) - 0.15], [{ k: 'pull', a: [0, (o.w1 == null ? 0.5 : o.w1) + 0.16], b: [0, (o.w0 == null ? -0.68 : o.w0) - 0.16], w: 0.016 }])]) }, extra));
  }
  rosetta('art-rosetta', '叶子（Rosetta）|Rosetta', 3, {}, { micro: true, what: '摆动拉出一片有很多叶脉的叶子，是三种基本图案之一。|A leaf with many layers, made by wiggling; one of the three base shapes.' });
  rosetta('art-slowsetta', '慢摇叶子（Slowsetta）|Slowsetta', 4, { n: 7, width: 0.6, th: 0.07, round: 0.55, taper: 0.35, wig: [2, 2], t: 6, note: '摆动很慢（每秒约 2 下）、后退也慢，叶子会又圆又厚、层层分明。|Wiggle slowly (about twice a second) and move back slowly too, so the leaves are round, thick and distinct.' },
    { what: '叶子的变化：用很慢的摆动做出又圆又厚的叶子。|A variation of the rosetta: a slow wiggle makes round, thick leaves.' });
  rosetta('art-feather', '羽毛|Feather', 4, { n: 18, width: 0.5, th: 0.025, wig: [1.5, 6], t: 4, taper: 0.6 },
    { what: '叶子的变化：摆动又快又小，得到很多很细的羽毛状叶脉。|A variation of the rosetta: a fast, narrow wiggle gives many fine, feather-like lines.' });
  add({ id: 'art-reverse-rosetta', name: '反向叶子|Reverse rosetta', e: '🍃', base: 'rosetta', level: 4,
    what: '叶子的变化：一边摆动一边往远端推，叶子开口朝远端，最后往你这边拉。|A variation of the rosetta: you wiggle while pushing toward the far side, so the leaves open the other way, then pull back toward you.',
    moves: [BASE(), DROP([0, 0.45], [{ k: 'circle', c: [0, 0.55], r: 0.1, gap: 0 }], { cup: 22, note: '在靠近你的一边下降。|Drop in on your side of the cup.' }),
      POUR('摆动往前推|Wiggle forward', [0, 0.45], [0, -0.5], [{ k: 'leaves', c: [0, 0.62], w1: -0.55, n: 10, width: 0.58, flip: true }], { t: 4, wig: [2.5, 4], cup: 15, jug: 62, fill: 0.86 }),
      PULL([0, -0.75], [0, 0.82], [{ k: 'pull', a: [0, -0.72], b: [0, 0.82], w: 0.016 }], { n: '从远端往你这边拉|Pull back toward you' })] });
  add({ id: 'art-rosetta-heart', name: '叶子加心|Rosetta with heart', e: '💚', base: 'rosetta', level: 3,
    what: '叶子和心形的组合：叶子拉到一半停住，在靠近你的一端倒一个小圆，再拉线穿过两者。|A combination: wiggle a rosetta, stop, pour a small circle at your end, then pull through both.',
    moves: [BASE()].concat(rosettaMoves({ w0: -0.7, w1: 0.15, n: 9, width: 0.6 }))
      .concat([POUR('小圆|Small circle', [0, 0.42], [0, 0.42], [{ k: 'circle', c: [0, 0.4], r: 0.2 }], { t: 1, cup: 5, jug: 68, fill: 0.9, note: '提起一下，在靠近你的地方下降倒一个小圆。|Lift briefly, then drop in near you for a small circle.' }),
        PULL([0, 0.66], [0, -0.85], [{ k: 'pull', a: [0, 0.65], b: [0, -0.86], w: 0.014, tri: { c: [0, 0.4], r: 0.2, len: 0.1 } }])]) });
  add({ id: 'art-twin-rosetta', name: '双叶子|Twin rosettas', e: '🌱', base: 'rosetta', level: 4,
    what: '叶子的组合：两片斜放的叶子并排，像一对翅膀或植物的两片叶。|A combination: two slanted rosettas side by side, like a pair of leaves.',
    moves: [BASE()].concat(rosettaMoves({ u: -0.3, w0: -0.6, w1: 0.4, n: 9, width: 0.33, rot: 0.25, name: '左边的叶子|Left rosetta', t: 3 }))
      .concat([POUR('右边的叶子|Right rosetta', [0.3, -0.05], [0.3, 0.45], [{ k: 'leaves', c: [0.3, -0.6], w1: 0.4, n: 9, width: 0.33, rot: -0.25 }], { t: 3, wig: [2, 4], cup: 12, jug: 64, fill: 0.88, note: '提起移到右边，下降后用同样的摆动后退。|Lift, move to the right, drop in and wiggle back the same way.' }),
        PULL([0, 0.7], [0, -0.3], [{ k: 'pull', a: [-0.3, 0.55], b: [-0.12, -0.72], w: 0.012 }, { k: 'pull', a: [0.3, 0.55], b: [0.12, -0.72], w: 0.012 }], { n: '两条拉线|Two pull-throughs', t: 1.5, note: '分别从两片叶子底部往远端斜拉一条细线。|Pull a thin line up through each rosetta in turn, angled toward the far side.' })]) });
  add({ id: 'art-tulip-rosetta', name: '叶子加郁金香|Rosetta with tulip', e: '🌺', base: 'rosetta', level: 4,
    what: '叶子和郁金香的组合：先摆一片短叶子在远端，再在下面叠两层郁金香。|A combination: a short rosetta at the far end, then two tulip layers below it.',
    moves: [BASE()].concat(rosettaMoves({ w0: -0.72, w1: -0.05, n: 7, width: 0.55, t: 3 }))
      .concat(layerMoves(tulipLayers(2, 0.12, 0.42, 0.24, 0.18), 2).map(function (m) { m.n = '两层郁金香|Two tulip layers'; m.fill = 0.9; return m; }))
      .concat([PULL([0, 0.68], [0, -0.86], [{ k: 'pull', a: [0, 0.66], b: [0, -0.86], w: 0.014, tri: { c: [0, 0.42], r: 0.18, len: 0.08 } }])]) });

  /* ----- swans and phoenix ----- */
  function swanMoves(side, u0, sc) {
    var s = side, k = sc || 1;
    return [
      POUR(s < 0 ? '摆出翅膀（左）|Wiggle the wing (left)' : '摆出翅膀（右）|Wiggle the wing (right)', [u0, -0.2], [u0 + s * 0.1 * k, 0.45 * k], [{ k: 'leaves', c: [u0, -0.6 * k], w1: 0.4 * k, n: 9, width: 0.38 * k, rot: s * 0.45 }], { t: 3, wig: [2.2, 4], cup: 18, jug: 60, fill: 0.74, note: '在一边斜斜地摆动后退，翅膀会偏向一边。|Wiggle back at a slant on one side so the wing leans over.' }),
      POUR('拉出脖子|Draw the neck', [u0 + s * 0.15 * k, 0.5 * k], [-u0 * 0.2, -0.45 * k], [{ k: 'stroke', pts: [[u0 + s * 0.15 * k, 0.5 * k], [-s * 0.25 * k + u0 * 0.3, 0.32 * k], [-s * 0.3 * k + u0 * 0.3, 0.0], [-s * 0.12 * k + u0 * 0.3, -0.3 * k], [u0 * 0.3 + s * 0.05 * k, -0.45 * k]], w: 0.05 * k }], { t: 1.5, h: 2, cup: 8, jug: 66, fill: 0.82, note: '提高到约 2 cm，流量稳定，画一条 S 形的线绕回远端。|Lift to about 2 cm and, with a steady stream, draw an S-shaped line curving back toward the far side.' }),
      POUR('倒出头|Pour the head', [u0 * 0.3 + s * 0.05 * k, -0.45 * k], [u0 * 0.3 + s * 0.05 * k, -0.45 * k], [{ k: 'circle', c: [u0 * 0.3 + s * 0.05 * k, -0.47 * k], r: 0.11 * k }], { t: 0.6, h: 0.5, cup: 5, jug: 70, fill: 0.86, note: '在脖子的尽头下降半秒，倒出一个小圆当头。|Drop in at the end of the neck for half a second to make a small round head.' })
    ];
  }
  add({ id: 'art-swan', name: '天鹅|Swan', e: '🦢', base: 'rosetta', level: 5,
    what: '叶子加心形的组合：一边是摆出来的翅膀，再用一条 S 形的线画脖子，最后一个小心形当头。|A combination of rosetta and heart: a wiggled wing on one side, an S-shaped line for the neck and a tiny heart for the head.',
    moves: [BASE(), DROP([-0.15, -0.2], [{ k: 'circle', c: [-0.15, -0.55], r: 0.08, gap: 0 }], { t: 0.8 })].concat(swanMoves(-1, -0.15))
      .concat([PULL([0.0, -0.4], [0.12, -0.6], [{ k: 'pull', a: [0.0, -0.44], b: [0.12, -0.62], w: 0.01 }], { n: '拉出嘴巴|Pull the beak', t: 0.4, note: '提起时向前轻轻一拉，拉出尖尖的嘴。|As you lift, flick forward a little to pull out a pointed beak.' })]) });
  add({ id: 'art-double-swan', name: '双天鹅|Double swan', e: '🦢', base: 'rosetta', level: 5,
    what: '天鹅的组合：两只面对面的小天鹅，左右对称。|A combination: two smaller swans facing each other, mirrored left and right.',
    moves: [BASE(), DROP([-0.3, -0.2], [{ k: 'circle', c: [-0.3, -0.5], r: 0.06, gap: 0 }], { t: 0.6 })].concat(swanMoves(-1, -0.32, 0.72)).concat(swanMoves(1, 0.32, 0.72).map(function (m) { m.n = m.n.replace('（右）', '（右边第二只）').replace('(right)', '(second swan, right)'); return m; })) });
  add({ id: 'art-phoenix', name: '凤凰|Phoenix', e: '🔥', base: 'rosetta', level: 5,
    what: '叶子的组合：两片大翅膀从两边包上来，中间一条长长的身体和头，像展翅的凤凰。|A combination of rosettas: two large wings sweep up from both sides around a long body and head, like a phoenix spreading its wings.',
    moves: [BASE(), DROP([-0.35, -0.1], [{ k: 'circle', c: [-0.35, -0.5], r: 0.06, gap: 0 }], { t: 0.6 }),
      POUR('左翅膀|Left wing', [-0.35, -0.1], [-0.25, 0.45], [{ k: 'leaves', c: [-0.38, -0.6], w1: 0.45, n: 10, width: 0.32, rot: 0.55 }], { t: 3, wig: [2, 4.5], cup: 18, jug: 60, fill: 0.72 }),
      POUR('右翅膀|Right wing', [0.35, -0.1], [0.25, 0.45], [{ k: 'leaves', c: [0.38, -0.6], w1: 0.45, n: 10, width: 0.32, rot: -0.55 }], { t: 3, wig: [2, 4.5], cup: 12, jug: 64, fill: 0.82, note: '提起移到右边，用同样的摆动画对称的翅膀。|Lift, move to the right and wiggle a matching wing.' }),
      POUR('身体和头|Body and head', [0, 0.6], [0, -0.45], [{ k: 'stroke', pts: [[0, 0.62], [0.06, 0.3], [-0.06, 0.0], [0, -0.35]], w: 0.06 }, { k: 'circle', c: [0, -0.45], r: 0.12, at: [0.75, 1] }], { t: 2, h: 2, cup: 4, jug: 68, fill: 0.9, note: '从你这边往远端画一条微微弯的线，到尽头下降倒出小头。|Draw a slightly wavy line from your side to the far side, then drop in at the end for the head.' }),
      PULL([0, -0.4], [0, -0.68], [{ k: 'pull', a: [0, -0.4], b: [0, -0.7], w: 0.01, tri: { c: [0, -0.45], r: 0.12, len: 0.08 } }], { n: '收尾|Finish', t: 0.4 })] });

  /* ----- etched (pick and sauce) ----- */
  var ETCH = { mode: 'etch', base: 'etch' };
  function etch(o) { add(Object.assign({}, ETCH, o)); }
  var spokes = function (n, r0, r1, alt) { var p = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 - Math.PI / 2, out = !alt || i % 2 === 0; p.push(out ? [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]] : [[Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a) * r0, Math.sin(a) * r0]]); } return p; };
  etch({ id: 'art-etch-web', name: '蜘蛛网（雕花）|Spider web (etched)', e: '🕸️', level: 1,
    what: '雕花：在白色奶泡上用巧克力酱画几个同心圆，再用拉花针从中心往外、从外往中心交替拉，拉成蜘蛛网。|Etching: chocolate rings on white foam, then a pick dragged alternately outwards and inwards turns them into a spider web.',
    moves: [BASE({ cup: 30 }), FILLW(),
      TOOL('sauce', '挤巧克力酱圆圈|Pipe chocolate rings', '从中心开始挤 4 个同心圆，间隔约 1 cm|pipe 4 rings from the centre outwards, about 1 cm apart', ring(24, 0.2).concat(ring(24, 0.4)).concat(ring(24, 0.6)).concat(ring(24, 0.78)), [{ k: 'circles', c: C0, rs: [0.2, 0.4, 0.6, 0.78], w: 0.035 }], { t: 5, h: 1.5 }),
      TOOL('pick', '交替拉线|Drag alternately', '从中心往外拉一条、从边缘往中心拉一条，绕一圈共 8 条|one drag out from the centre, the next in from the edge, 8 in all around the cup', [].concat.apply([], spokes(8, 0.06, 0.84, true)), [{ k: 'drags', paths: spokes(8, 0.06, 0.84, true), w: 0.014 }], { t: 6, ang: 45, depth: 3 })] });
  etch({ id: 'art-etch-flower', name: '小花（雕花）|Little flower (etched)', e: '🌼', level: 1,
    what: '雕花：在白色奶泡上点一圈巧克力酱，用拉花针穿过每一点拉向中心，变成花瓣。|Etching: a ring of chocolate dots on white foam; drag the pick through each dot to the centre to make petals.',
    moves: [BASE({ cup: 30 }), FILLW(),
      TOOL('sauce', '点一圈巧克力|Dot a ring of chocolate', '在半径约 2.5 cm 处点 8 个小点，中心再点 1 点|8 small dots on a circle about 2.5 cm out, and one in the centre', ring(8, 0.55).concat([[0, 0]]), [{ k: 'dots', pts: ring(8, 0.55, -Math.PI / 2).concat([[0, 0]]), r: 0.06 }], { t: 4, h: 1 }),
      TOOL('pick', '拉成花瓣|Drag into petals', '针尖放在每一点外侧，穿过点拉向中心，每次拉完擦针|put the tip just outside each dot, drag through it to the centre, wipe the pick each time', [].concat.apply([], spokes(8, 0.7, 0.08)), [{ k: 'drags', paths: spokes(8, 0.7, 0.08), w: 0.02, col: 'rgba(80,40,18,.85)' }], { t: 6, ang: 50, depth: 3 })] });
  etch({ id: 'art-etch-bear', name: '小熊（雕花）|Bear face (etched)', e: '🐻', level: 2,
    what: '雕花：倒一个白色圆脸和两只小耳朵，再用沾了巧克力酱的针点出眼睛、鼻子和嘴。|Etching: pour a white round face and two small ears, then use a pick dipped in chocolate to dot the eyes, nose and mouth.',
    moves: [BASE({ cup: 30 }), DROP([0, 0.1], [{ k: 'circle', c: [0, 0.08], r: 0.5 }], { n: '倒出脸|Pour the face', t: 2.5, cup: 10, jug: 62, fill: 0.86, flow: 1 }),
      POUR('两只耳朵|Two ears', [-0.4, -0.42], [0.4, -0.42], [{ k: 'circle', c: [-0.4, -0.42], r: 0.15, at: [0, 0.45] }, { k: 'circle', c: [0.4, -0.42], r: 0.15, at: [0.55, 1] }], { t: 1.5, cup: 4, jug: 68, fill: 0.9, note: '左右各下降一下倒小圆，中间提起移过去。|Drop in once on each side for a small circle, lifting to move across.' }),
      TOOL('pick', '眼睛鼻子嘴|Eyes, nose and mouth', '针尖沾巧克力酱，点两只眼睛和鼻子，再画一个小 w 嘴|dip the tip in chocolate, dot two eyes and the nose, then draw a small w for the mouth', [[-0.18, 0.0], [0.18, 0.0], [0, 0.17], [-0.12, 0.28], [0, 0.32], [0.12, 0.28]], [{ k: 'dots', pts: [[-0.18, 0.0], [0.18, 0.0]], r: 0.05 }, { k: 'dots', pts: [[0, 0.17]], r: 0.065, at: [0.3, 0.5] }, { k: 'stroke', pts: [[-0.12, 0.27], [-0.06, 0.32], [0, 0.27], [0.06, 0.32], [0.12, 0.27]], w: 0.018, col: 'choc', at: [0.5, 1] }], { t: 5, ang: 70, depth: 2 })] });
  etch({ id: 'art-etch-cat', name: '小猫（雕花）|Cat face (etched)', e: '🐱', level: 2,
    what: '雕花：倒一个白色圆脸，用针从脸的边缘往外拉出两只尖耳朵，再画眼睛和胡子。|Etching: pour a white round face, drag two pointed ears out from its edge with the pick, then draw eyes and whiskers.',
    moves: [BASE({ cup: 30 }), DROP([0, 0.1], [{ k: 'circle', c: [0, 0.1], r: 0.52 }], { n: '倒出脸|Pour the face', t: 2.5, cup: 10, jug: 62, fill: 0.88, flow: 1 }),
      TOOL('pick', '拉出耳朵|Drag out the ears', '针尖插在脸边缘的白色里，往外斜拉约 1.5 cm，左右各一下|put the tip into the white at the edge of the face and drag out about 1.5 cm at a slant, once each side', [[-0.32, -0.3], [-0.42, -0.62], [0.32, -0.3], [0.42, -0.62]], [{ k: 'tri', a: [-0.48, -0.18], b: [-0.16, -0.38], t: [-0.44, -0.66], at: [0, 0.5] }, { k: 'tri', a: [0.48, -0.18], b: [0.16, -0.38], t: [0.44, -0.66], at: [0.5, 1] }], { t: 3, ang: 40, depth: 4 }),
      TOOL('pick', '眼睛和胡子|Eyes and whiskers', '沾巧克力酱点眼睛和鼻子，再从脸颊往外拉三条胡子|dip in chocolate, dot the eyes and nose, then draw three whiskers out from each cheek', [[-0.2, 0.02], [0.2, 0.02], [0, 0.2], [-0.15, 0.25], [-0.6, 0.15]], [{ k: 'dots', pts: [[-0.2, 0.02], [0.2, 0.02]], r: 0.05 }, { k: 'dots', pts: [[0, 0.2]], r: 0.045, at: [0.2, 0.35] }, { k: 'stroke', pts: [[-0.14, 0.24], [-0.58, 0.14]], w: 0.012, col: 'choc', at: [0.35, 0.5] }, { k: 'stroke', pts: [[-0.14, 0.28], [-0.6, 0.3]], w: 0.012, col: 'choc', at: [0.45, 0.6] }, { k: 'stroke', pts: [[0.14, 0.24], [0.58, 0.14]], w: 0.012, col: 'choc', at: [0.6, 0.75] }, { k: 'stroke', pts: [[0.14, 0.28], [0.6, 0.3]], w: 0.012, col: 'choc', at: [0.75, 0.9] }], { t: 5, ang: 70, depth: 2 })] });
  var star = []; for (var si = 0; si < 10; si++) { var sa = si / 10 * Math.PI * 2 - Math.PI / 2, sr = si % 2 ? 0.28 : 0.7; star.push([Math.cos(sa) * sr, Math.sin(sa) * sr]); } star.push(star[0]);
  etch({ id: 'art-etch-star', name: '星星（雕花）|Star (etched)', e: '⭐', level: 1,
    what: '雕花：挤一个巧克力圆圈，用针从圆圈往外和往内交替拉，圆圈被拉成五角星。|Etching: pipe a chocolate ring, then drag the pick alternately outwards and inwards across it so the ring becomes a five-pointed star.',
    moves: [BASE({ cup: 30 }), FILLW(),
      TOOL('sauce', '挤一个圆圈|Pipe one ring', '在半径约 2 cm 处挤一个圆圈|pipe one ring about 2 cm from the centre', ring(30, 0.45), [{ k: 'circles', c: C0, rs: [0.45], w: 0.04 }], { t: 2.5, h: 1.5 }),
      TOOL('pick', '拉出五个尖|Drag out five points', '五下从圆圈往外拉出尖角，五下在两尖之间往中心推|five drags outwards to make the points, five drags inwards between them', star, [{ k: 'stroke', pts: star, w: 0.035, col: 'choc' }, { k: 'drags', paths: spokes(10, 0.25, 0.72, true), w: 0.01 }], { t: 6, ang: 45, depth: 3 })] });
  var chain = ring(10, 0.5, -Math.PI / 2);
  etch({ id: 'art-etch-heart-chain', name: '心形串（雕花）|Chain of hearts (etched)', e: '💝', level: 1,
    what: '雕花：在白色奶泡上点一圈巧克力点，用针一笔穿过所有点的中心，每一点都变成小心形。|Etching: a ring of chocolate dots on white foam; drag the pick through the middle of every dot in one stroke and each one becomes a little heart.',
    moves: [BASE({ cup: 30 }), FILLW(),
      TOOL('sauce', '点一圈点|Dot a ring', '在半径约 2 cm 处等距点 10 个大小相同的点|10 even dots of the same size about 2 cm from the centre', chain, [{ k: 'dots', pts: chain, r: 0.07 }], { t: 4, h: 1 }),
      TOOL('pick', '一笔穿过|One stroke through', '针尖插入第一点前，不提起地一直穿过每一点的中心绕一圈|start just before the first dot and, without lifting, drag through the middle of every dot all the way round', chain.concat([chain[0]]), [{ k: 'chain', pts: chain, r: 0.07, closed: true }], { t: 5, ang: 45, depth: 3 })] });
  etch({ id: 'art-etch-sun', name: '太阳（雕花）|Sun (etched)', e: '☀️', level: 1,
    what: '雕花：在白色中心挤一个巧克力圆圈，用针从圆圈往外拉出一圈光芒。|Etching: pipe a chocolate ring around the centre, then drag rays outwards from it with the pick.',
    moves: [BASE({ cup: 30 }), FILLW(),
      TOOL('sauce', '挤圆圈和中心|Pipe a ring and a centre', '中心挤一小圈，外面再挤一圈|a small ring in the centre, then one more around it', ring(20, 0.12).concat(ring(24, 0.3)), [{ k: 'circles', c: C0, rs: [0.12, 0.3], w: 0.04 }], { t: 3, h: 1.5 }),
      TOOL('pick', '拉出光芒|Drag out the rays', '从内圈往外拉 12 条光芒，长短交替|drag 12 rays outwards from the inner ring, long and short in turn', [].concat.apply([], spokes(12, 0.12, 0.78)), [{ k: 'drags', paths: spokes(12, 0.12, 0.78).map(function (p, i) { return i % 2 ? [p[0], [p[1][0] * 0.75, p[1][1] * 0.75]] : p; }), w: 0.016, col: 'rgba(70,32,12,.9)' }], { t: 6, ang: 50, depth: 3 })] });
  etch({ id: 'art-colour', name: '彩色拉花|Colour art', e: '🎨', level: 2, dye: '#d9658f',
    what: '雕花的变化：在白色心形旁边滴上用食用色素调的彩色奶泡，再用针拉成彩色的花。|A variation of etching: drops of milk foam tinted with food colouring are dotted around a white heart and dragged into a colourful flower.',
    moves: [BASE({ cup: 30 }), DROP([0, 0.05], [{ k: 'circle', c: [0, 0.03], r: 0.42 }], { n: '白色圆形|White circle', t: 2, cup: 10, jug: 62, fill: 0.88, flow: 1 }),
      TOOL('dropper', '滴彩色奶泡|Drop coloured foam', '在白色圆形外滴一圈粉红和绿色的奶泡点|drop a ring of pink and green foam dots around the white circle', ring(8, 0.62), [{ k: 'dots', pts: ring(8, 0.62, -Math.PI / 2), r: 0.09, cols: ['#e07ba3', '#8fbf5a'] }], { t: 4, h: 1 }),
      TOOL('pick', '绕圈拉|Drag round', '针尖从一点开始，绕着圆形穿过每一点拉一圈|start at one dot and drag round through every dot in one circle', ring(32, 0.62, -Math.PI / 2).concat([[0, -0.62]]), [{ k: 'chain', pts: ring(8, 0.62, -Math.PI / 2), r: 0.09, col: '#e07ba3', closed: true }], { t: 5, ang: 45, depth: 3 })] });
  var spiralPath = []; for (var sp = 0; sp <= 60; sp++) { var su = sp / 60, sang = su * 4 * Math.PI * 2; spiralPath.push([Math.cos(sang) * (0.06 + su * 0.72), Math.sin(sang) * (0.06 + su * 0.72)]); }
  etch({ id: 'art-choc-web', name: '巧克力螺旋花|Chocolate spiral flower', e: '🍫', level: 1,
    what: '雕花：在卡布奇诺的白色奶泡上挤一条巧克力螺旋，再用针穿过中心来回拉 8 条线，螺旋变成一朵花。|Etching: pipe a chocolate spiral on a cappuccino\'s white foam, then drag 8 lines straight through the centre and the spiral turns into a flower.',
    moves: [BASE({ cup: 30 }), FILLW({ r: 0.9 }),
      TOOL('sauce', '挤螺旋|Pipe a spiral', '从中心开始往外挤 4 圈螺旋|pipe a spiral of 4 turns from the centre outwards', spiralPath, [{ k: 'spiral', c: C0, r0: 0.06, r1: 0.78, turns: 4, w: 0.032 }], { t: 5, h: 1.5 }),
      TOOL('pick', '穿过中心拉线|Drag through the centre', '从边缘穿过中心拉到对面，换方向共 8 条|drag from the edge through the centre to the other side, 8 times at even angles', [].concat.apply([], spokes(8, -0.84, 0.84)), [{ k: 'drags', paths: spokes(8, -0.84, 0.84).map(function (p, i) { return i % 2 ? p.slice().reverse() : p; }), w: 0.012 }], { t: 6, ang: 45, depth: 3 })] });
  add({ id: 'art-3d-bear', name: '立体奶泡小熊|3D foam bear', e: '🧸', mode: '3d', base: '3d', level: 3,
    what: '立体拉花：用很硬的奶泡一勺一勺堆出小熊的头和耳朵，浮在咖啡上，再用针点脸。|3D latte art: very stiff foam is spooned on to build a bear\'s head and ears that stand up above the coffee, then the face is dotted with a pick.',
    moves: [BASE({ cup: 30 }), DROP([0, 0.1], [{ k: 'circle', c: [0, 0.1], r: 0.62 }], { n: '倒奶到快满|Fill nearly to the top', t: 2.5, cup: 8, jug: 60, fill: 0.9, flow: 1, note: '先把杯子倒到快满，表面留一层白色。|Fill the cup almost to the top, leaving white on the surface.' }),
      TOOL('spoon', '堆出头|Spoon the head', '用勺子舀最上面最硬的奶泡，在中间堆成一个圆顶，高出液面约 2 cm|scoop the stiffest foam from the top of the jug and pile a dome in the middle, about 2 cm above the surface', [[0, 0.05], [0.05, 0.08], [-0.05, 0.05], [0, 0.02]], [{ k: 'mound', c: [0, 0.05], r: 0.48, h: 0.75 }], { t: 5 }),
      TOOL('spoon', '耳朵和嘴巴|Ears and muzzle', '再舀两小团当耳朵，一小团放在脸下方当嘴巴|two small scoops for the ears and one small one low on the face for the muzzle', [[-0.38, -0.32], [0.38, -0.32], [0, 0.25]], [{ k: 'mound', c: [-0.4, -0.35], r: 0.17, h: 0.9, at: [0, 0.35] }, { k: 'mound', c: [0.4, -0.35], r: 0.17, h: 0.9, at: [0.35, 0.7] }, { k: 'mound', c: [0, 0.28], r: 0.16, h: 0.6, at: [0.7, 1] }], { t: 4 }),
      TOOL('pick', '点出脸|Dot the face', '针尖沾巧克力酱，轻轻点眼睛和鼻子|dip the pick in chocolate and lightly dot the eyes and nose', [[-0.16, -0.02], [0.16, -0.02], [0, 0.2]], [{ k: 'dots', pts: [[-0.16, -0.02], [0.16, -0.02], [0, 0.22]], r: 0.045 }], { t: 3, ang: 75, depth: 1 })] });

  /* jug angles checked in 3D so the jug never touches the cup (tools/tune: smallest angle that clears, plus 3°) */
  var TUNE = {"art-heart":[33,68,81,73],"art-solid-heart":[33,73,71,73],"art-inverted-heart":[33,68,69,73],"art-onion-heart":[33,73,79,73],"art-ripple-heart":[33,73,79,73],"art-heart-stack":[33,68,80,71,73],"art-tulip-3":[33,65,74,63,73],"art-tulip-5":[33,65,73,71,73],"art-tulip-7":[33,65,73,71,79,73],"art-wing-tulip":[33,68,76,70,73],"art-inverted-tulip":[33,55,68,73],"art-wave-tulip":[33,65,63,73],"art-lotus":[33,68,76,67,73,73],"art-tulip-wings":[33,73,73,70,75,73],"art-rosetta":[33,73,73,73],"art-slowsetta":[33,73,73,73],"art-feather":[33,73,73,73],"art-reverse-rosetta":[33,58,75,73],"art-rosetta-heart":[33,73,73,71,73],"art-twin-rosetta":[33,73,73,72,73],"art-tulip-rosetta":[33,73,73,60,73],"art-swan":[33,68,73,69,73,73],"art-double-swan":[33,73,73,69,73,73,69,73],"art-phoenix":[33,73,73,72,71,73],"art-etch-web":[33,58,null,null],"art-etch-flower":[33,58,null,null],"art-etch-bear":[33,65,71,null],"art-etch-cat":[33,65,null,null],"art-etch-star":[33,58,null,null],"art-etch-heart-chain":[33,58,null,null],"art-etch-sun":[33,58,null,null],"art-colour":[33,80,null,null],"art-choc-web":[33,58,null,null],"art-3d-bear":[33,63,null,null,null]};
  /* ---------------- make the items ---------------- */
  P.forEach(function (sp) {
    (TUNE[sp.id] || []).forEach(function (j, k) { if (j != null && sp.moves[k] && sp.moves[k].tool === 'jug' && sp.moves[k].h <= 2) sp.moves[k].jug = j; });
    var moves = sp.moves, total = Math.round(moves.reduce(function (a, m) { return a + (m.tool === 'jug' ? m.t : 0); }, 0) * 2) / 2;
    var steps = [{ c: '准备：拿铁杯里有一份浓缩（约 36 g），牛奶打到 55–65 °C、表面亮滑；杯子先向你倾斜约 ' + moves[0].cup + '°。看杯子和拉花缸的角度线和高度。|Get ready: a shot of espresso (about 36 g) in the cup, milk steamed to 55–65 °C and glossy; tilt the cup toward you about ' + moves[0].cup + '°. Watch the angle lines and the height marker.', chain: 0, cam: CAMS.eye.cam, at: CAMS.eye.at, d: 5 }];
    moves.forEach(function (m, i) { var cam = CAMS[m.cam] || CAMS.eye; steps.push({ c: '第 ' + (i + 1) + ' 步 ' + bi(guide(m)), chain: m.ch == null ? 3 : m.ch, xray: !!m.x, cam: cam.cam, at: cam.at, d: Math.max(4, Math.min(9, m.t * 1.6)) }); });
    steps.push({ c: '完成：杯子放平，从正上方看图案。' + (sp.mode ? '' : '用滑块试试壶嘴太高或贴太近、流速太快或太慢会怎样。') + '|Done: the cup is level; this is the pattern from straight above.' + (sp.mode ? '' : ' Use the sliders to see what happens when the spout is too high or too low, or the flow too fast or too slow.'), chain: 4, cam: CAMS.top.cam, at: CAMS.top.at, d: 6 });
    if (sp.micro) steps.push({ c: '显微镜：好的奶泡是很多大小一样、看不见的小气泡，被牛奶蛋白质包住，所以能浮在 crema 上画出线条。把高度滑块拉到“太高”看大泡泡。|Microscope: good foam is countless tiny, even bubbles wrapped in milk protein, which is why it floats on the crema and holds a line. Set the height slider to too high to see big bubbles.', chain: 3, cam: [-0.2, 2.0, 3.6], at: [-0.9, 1.6, 0.8], d: 6 });
    sp.moves.forEach(function (m) { if (!m.how) m.how = ''; });
    var fam = FIX[sp.base === '3d' ? 'd3' : sp.base] || FIX.heart, family = { heart: '心形|heart', tulip: '郁金香|tulip', rosetta: '叶子|rosetta', etch: '雕花|etching', '3d': '立体奶泡|3D foam' }[sp.base];
    var designH = (moves.filter(function (m) { return m.tool === 'jug' && m.h <= 2; })[0] || { h: 1 }).h;
    H.item({
      id: sp.id, room: 'art', e: sp.e, n: sp.name,
      what: sp.what,
      how: sp.mode === 'etch' ? '雕花不靠倒奶的流动，而是在已经铺好的白色奶泡上用酱和拉花针“画”：针尖插进奶泡几毫米，拖动时把颜色拉成细尾巴。奶泡要稍厚、细腻，酱要浓。|Etching doesn\'t rely on the pour: you draw on a white foam surface with sauce and a pick. The tip goes a few millimetres into the foam and drags colours into thin tails. The foam should be a little thicker and fine, and the sauce thick.' : sp.mode === '3d' ? '立体拉花用打发更多空气、比较硬的奶泡，用勺子堆出能立起来的形状。奶泡要在一两分钟内完成，不然会慢慢塌下去。|3D art uses stiffer, more aerated foam spooned into shapes that stand up. Work within a minute or two, before the foam slowly slumps.' : '所有倒出来的拉花都靠两件事：高度和流速。壶嘴高、流细，牛奶穿过 crema 沉下去做底；壶嘴贴近液面、流量加大，奶泡就浮在 crema 上变成白色。杯子的倾斜让液面靠近壶嘴，摆动、推动和拉线决定形状。这个图案是从“' + family.split('|')[0] + '”变化来的。|All poured latte art comes down to height and flow. High and thin, the milk dives under the crema to build the base; low and fuller, the foam floats on the crema as white. Tilting the cup brings the surface up to the spout, and the wiggles, pushes and pull-through give the shape. This pattern is built from the ' + family.split('|')[1] + '.',
      nums: [['奶温|Milk temperature', '55–65 °C'], ['奶泡厚度|Foam depth', sp.mode === '3d' ? '很厚，2 cm 以上|very thick, over 2 cm' : sp.mode === 'etch' ? '约 1.5 cm|about 1.5 cm' : '约 1 cm|about 1 cm'], ['杯子|Cup', '宽口拿铁杯 240–300 ml|wide latte cup, 240–300 ml'], ['倒奶时间|Pour time', '约 ' + total + ' 秒|about ' + total + ' s'], ['难度|Difficulty', stars(sp.level)]],
      gear: '意式咖啡机、350 ml 尖嘴拉花缸、宽口拿铁杯' + (sp.mode ? '、拉花针、巧克力酱' : '') + (sp.dye ? '、食用色素、滴管' : '') + (sp.mode === '3d' ? '、小勺' : '') + '|Espresso machine, 350 ml milk jug with a pointed spout, wide latte cup' + (sp.mode ? ', etching pick, chocolate sauce' : '') + (sp.dye ? ', food colouring, dropper' : '') + (sp.mode === '3d' ? ', small spoon' : ''),
      method: ['准备：一份浓缩在拿铁杯里，牛奶打到 55–65 °C，敲一敲、转一转让表面亮滑。|Get ready: a shot of espresso in the cup, milk steamed to 55–65 °C, tapped and swirled until glossy.'].concat(moves.map(function (m, i) { return (i + 1) + '. ' + bi(guide(m)); })),
      fixes: fam.concat(sp.fixes || []),
      year: 0, place: ['美国西雅图|Seattle, USA', 47.61, -122.33],
      hist: '拉花在 1980 年代于西雅图和意大利的咖啡馆流行起来；很多图案没有确定的发明者，是咖啡师互相学习、变化出来的。|Latte art became popular in the 1980s in cafés in Seattle and Italy; most patterns have no single inventor and grew as baristas learned from each other.',
      facts: ['很多拉花比赛规定只能用牛奶自然倒出，不可以用工具；雕花和立体拉花属于另一类。|Many latte art contests allow only free-poured milk, no tools; etched and 3D art are a separate category.', sp.mode ? '雕花和立体拉花比自由倒的图案更容易上手，但要很快完成，奶泡会慢慢塌下。|Etched and 3D art are easier to start with than free-pour designs, but must be done quickly before the foam settles.' : '同一个图案，换一个杯子大小或奶泡厚度，角度和高度都要跟着调整。|For the same pattern, a different cup size or foam depth means adjusting the angles and heights.'],
      safety: '刚打好的牛奶和蒸汽棒都很烫，拉花缸和杯子拿稳；小朋友可以用温水和不加咖啡的热可可练习。|Freshly steamed milk and the steam wand are very hot; hold the jug and cup firmly. Children can practise with warm cocoa instead of coffee.',
      quiz: [
        ['开始倒“打底”时，壶嘴大约离液面多高？|How high is the spout for the base pour?', ['约 8–10 cm|about 8–10 cm', '贴着液面|touching the surface', '30 cm 以上|over 30 cm'], 0, '高处细流让牛奶沉到 crema 下面，不会变白。|A thin stream from high up sinks under the crema, so no white shows.'],
        [sp.mode === 'etch' ? '雕花时拉花针插进奶泡大约多深？|How deep does the pick go into the foam?' : '要让白色浮出来，壶嘴大约离液面多高？|How high is the spout to make the white float?', sp.mode === 'etch' ? ['约 2–3 mm|about 2–3 mm', '插到杯底|to the bottom of the cup', '不碰到|not touching'] : [designH + ' cm 左右|about ' + designH + ' cm', '约 15 cm|about 15 cm', '约 30 cm|about 30 cm'], 0, sp.mode === 'etch' ? '太浅拉不动颜色，太深会把咖啡拉上来弄糊。|Too shallow drags nothing; too deep pulls coffee up and smudges.' : '贴近液面，奶泡才会浮在 crema 上。|Close to the surface, the foam floats on the crema.'],
        ['这个图案是从哪种基本图案变化来的？|Which base shape is this pattern built from?', [family, sp.base === 'heart' ? '叶子|rosetta' : '心形|heart', '冷萃|cold brew'], 0, '大部分拉花都是心形、郁金香、叶子的变化或组合。|Most latte art is a variation or combination of the heart, tulip and rosetta.']
      ],
      wiki: ['Latte art', '拉花'], media: 'latte art ' + sp.name.split('|')[1].replace(/\(.*\)/, ''),
      ctrl: sp.mode === 'etch' ? { n: '拉花针深度|Pick depth', min: 0, max: 4, step: 1, val: 2, names: DN } : sp.mode === '3d' ? { n: '奶泡硬度|Foam stiffness', min: 0, max: 4, step: 1, val: 2, names: SN } : { n: '你做图案时的壶嘴高度|Your spout height while drawing', min: 0, max: 4, step: 1, val: 2, names: HN },
      more: sp.mode ? undefined : [{ id: 'flow', e: '🚰', n: '流速|Flow', min: 0, max: 2, step: 1, val: 1, names: FN }],
      out: function (v, S) { return readouts(sp, v, S); },
      chain: ['准备|Get ready', '打底|Base', '出白|White appears', '图案|Design', '收尾|Finish'],
      view: CAMS.eye, powerAt: 1, steps: steps,
      sound: 'pour', loud: function (S) { var m = moves[S.step - 1]; return m && m.tool === 'jug' ? 0.4 + m.flow * 0.2 : 0; },
      build: buildArt(sp), _spec: sp
    });
  });
})();
