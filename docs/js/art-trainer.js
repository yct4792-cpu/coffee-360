/* Coffee 360 V2.1 — latte art trainer: Watch, Step and Practice, with the learner's top view, a side view and a barista-eye view.
   Everything on screen is read from one pour timeline (H360.ArtSim) at one clock time. Works without WebGL (Canvas 2D only). */
(function () {
  'use strict';
  var H = window.H360, A = H.ArtSim, RD = H.ArtRender, CUP = A.CUP, clamp = A.clamp;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KIND = {
    free: ['自由倒（直接拉花）|Free pour', '只用拉花缸和牛奶流动做出图案|The design comes only from the pitcher and the flow of milk'],
    etch: ['巧克力雕花|Chocolate etching', '先倒白底，再用酱瓶和拉花针|A white base first, then the sauce bottle and a pick'],
    colour: ['彩色奶泡装饰|Coloured foam decoration', '用调色的奶泡点上或拉出颜色|Colour comes from tinted foam dropped or drawn on'],
    sculpt: ['3D 奶泡雕塑|3D foam sculpting', '用勺子把硬的奶泡堆成立体形状|Stiff foam is spooned into a raised shape'],
    mixed: ['混合技法|Mixed method', '自由倒加上工具|A free pour finished with tools']
  };
  var TOOLN = { jug: '拉花缸|Pitcher', sauce: '巧克力酱瓶|Sauce bottle', pick: '拉花针|Etching pick', spoon: '勺子|Spoon', dropper: '滴管|Dropper' };
  var SPEEDS = [0.25, 0.5, 1];
  var SRCS = {
    'clive-heart': ['Clive Coffee: How to pour a heart', 'https://clivecoffee.com/blogs/learn/latte-art-how-to-pour-a-heart', '起始约 4 英寸高、杯子向拉花缸倾斜、半满到四分之三满时降低、白色出现在壶嘴前方、提起后一口气穿过|Start about 4 in up, cup angled toward the pitcher, lower at half to three-quarters full, white appears in front of the spout, lift and strike through in one motion'],
    'clive-mistakes': ['Clive Coffee: The top 6 latte art mistakes', 'https://clivecoffee.com/blogs/learn/the-top-6-latte-art-mistakes', '高处融合、低处画图、再提高收尾；收尾时慢慢提起穿到图案末端|High to incorporate, low to draw, high again to strike through; lift slowly and finish at the end of the design'],
    'prima-guide': ['Prima Coffee: The complete guide to pouring latte art', 'https://prima-coffee.com/blog/the-complete-guide-to-pouring-latte-art/', '杯子倾斜 30–45°；郁金香是把点一个个滑进前一个；叶子用手指小幅摆动，从中心往上画波纹，最后穿过|Tilt 30–45°; tulips slide each dot into the previous one; rosetta uses small finger motions, waves drawn from the centre, then a cut through'],
    'prima-video': ['Prima Coffee video overview', 'https://prima-coffee.com/learn/video/blog/video-overview-how-to-pour-latte-art/how-pour-latte-art-overview', '视频，未逐帧对照|Video, not compared frame by frame'],
    'flower-study': ['V2.1 包里的 Flower.html 形状研究|Flower.html shape study in the V2.1 package', '', '只是形状插值，不是测量的倒法|A shape interpolation only, not a measured pour']
  };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function r1(v) { return Math.round(v * 10) / 10; }

  function mount(box, it, U) {
    var B = U.B, P = it.trainer, kind = KIND[P.kind] || KIND.free;
    var st = { mode: REDUCED ? 'step' : 'watch', left: false, clean: false, view: 'side', speed: 1, playing: false, loop: false, t: 0, mist: null, opt: {}, tex: 2, temp: 60 };
    var run = null, ideal = null, prac = null, raf = 0, last = 0, holdUntil = -1;
    box.classList.add('atr-box');
    box.innerHTML =
      '<div class="atr">' +
      '<div class="atr-tabs" role="tablist">' + [['watch', '看|Watch'], ['step', '分步|Step'], ['practice', '练习|Practice']].map(function (m) { return '<button type="button" role="tab" data-mode="' + m[0] + '">' + B(m[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="atr-opts"><button type="button" id="aHand">' + B('右手|Right hand') + '</button><button type="button" id="aView">' + B('侧面|Side view') + '</button><button type="button" id="aClean">' + B('隐藏提示|Hide guides') + '</button><button type="button" id="aSetup">' + B('准备|Setup') + '</button></div>' +
      '<div class="atr-banner" id="aBan" hidden></div>' +
      '<div class="atr-views"><div class="atr-ov"><canvas id="aTop" aria-label="Top view of the cup, pitcher side at the bottom"></canvas></div><div class="atr-sv"><canvas id="aSide" aria-label="Side view: cup tilt, pitcher, stream and spout height"></canvas></div></div>' +
      '<div class="atr-prac" id="aPrac" hidden></div>' +
      '<div class="atr-bar"><button type="button" id="aRe" title="Restart" aria-label="Restart">⏮</button><button type="button" id="aPrev" aria-label="Previous move">◀◀</button><button type="button" id="aPP" class="big" aria-label="Play or pause">▶</button><button type="button" id="aNext" aria-label="Next move">▶▶</button><button type="button" id="aLoop" aria-label="Loop this move">🔁</button>' +
      '<select id="aSpd" aria-label="Speed">' + SPEEDS.map(function (s) { return '<option value="' + s + '"' + (s === 1 ? ' selected' : '') + '>' + s + '×</option>'; }).join('') + '</select></div>' +
      '<div class="atr-scrub"><input type="range" id="aT" min="0" max="1000" value="0" aria-label="Time"><output id="aTt"></output></div>' +
      '<div class="atr-cue" id="aCue" aria-live="polite"></div>' +
      '<div class="atr-read" id="aRead"></div>' +
            '<div class="atr-mist" id="aMist"></div>' +
      '<div class="atr-setup" id="aSet" hidden></div>' +
      '</div>';
    var $ = function (q) { return box.querySelector(q); };
    var cTop = $('#aTop'), cSide = $('#aSide'), gTop = cTop.getContext('2d'), gSide = cSide.getContext('2d');
    var S = 256, off = document.createElement('canvas'); off.width = off.height = S; var gOff = off.getContext('2d'), img = gOff.createImageData(S, S);

    function rebuild() {
      var o = Object.assign({}, st.opt, { left: st.left, tex: effTex() });
      run = new A.Run(P, o);
      if (!ideal || ideal.left !== st.left) { ideal = new A.Run(P, { left: st.left }); ideal.left = st.left; }
      st.t = Math.min(st.t, run.TL.T);
      setupCard(); mistakes(); draw();
    }
    function effTex() { var t = st.tex; if (st.temp > 68) t = Math.min(4, t + 1); return t; }
    function T() { return prac ? prac.TL.T : run.TL.T; }
    function curRun() { return prac || run; }

    /* ---------- size ---------- */
    function size() {
      var w = Math.min(box.clientWidth || 360, 520), dpr = Math.min(2, window.devicePixelRatio || 1);
      var ot = Math.round(Math.min(w, 420)), sh = Math.round(w * 0.72);
      cTop.style.width = ot + 'px'; cTop.style.height = ot + 'px'; cTop.width = ot * dpr; cTop.height = ot * dpr;
      cSide.style.width = w + 'px'; cSide.style.height = sh + 'px'; cSide.width = w * dpr; cSide.height = sh * dpr;
      draw();
    }

    /* ---------- drawing ---------- */
    function draw() {
      if (!run) return;
      var R = curRun(), t = Math.min(st.t, Math.max(0, T() - 1e-6)), F = R.at(t), s = R.state(t);
      RD.render(F, s.sf, S, img.data); gOff.putImageData(img, 0, 0);
      drawTop(F, s, R); if (st.view === 'side') drawSide(F, s); else drawEye(F, s);
      ui(s, F);
    }
    var INS = 0.84; /* the cup image fills 84% of the top view, leaving room for the handle */
    function P2(D, x, y) { var p = RD.toPx(x, y, S); return [D * (1 - INS) / 2 + p[0] / S * D * INS, D * (1 - INS) / 2 + p[1] / S * D * INS]; }
    function drawTop(F, s, R) {
      var D = cTop.width, g = gTop, k = D / 360;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, D, D); g.imageSmoothingEnabled = true; g.drawImage(off, D * (1 - INS) / 2, D * (1 - INS) / 2, D * INS, D * INS);
      /* handle on the side of the hand that holds the cup */
      var hs = st.left ? 1 : -1, c = P2(D, 0, 0), rr = P2(D, CUP.R + 0.45, 0)[0] - c[0];
      g.fillStyle = '#e8e3da'; g.strokeStyle = '#c9c1b4'; g.lineWidth = 2 * k; g.beginPath(); g.ellipse(c[0] + hs * (rr + 10 * k), c[1], 11 * k, 22 * k, 0, 0, 7); g.fill(); g.stroke();
      var done = !prac && st.t >= T() - 1e-3; /* the finished cup: no tools or markers over the design */
      if (st.clean || done) { if (done && !st.clean) { g.font = '600 ' + Math.round(12 * k) + 'px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(U.tx('完成：杯子放平，从正上方看|Finished: cup level, seen from straight above'), D / 2, D - 6 * k); } return; }
      g.font = '600 ' + Math.round(12 * k) + 'px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3 * k;
      function lab(txt, x, y) { g.strokeText(txt, x, y); g.fillText(txt, x, y); }
      lab(U.tx('12 远端|12 far rim'), D / 2, 14 * k); lab(U.tx('6 拉花缸（你）|6 pitcher (you)'), D / 2, D - 6 * k); lab(U.tx('手柄|handle'), c[0] + hs * (rr - 6 * k), c[1] + 40 * k);
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1 * k; g.beginPath(); g.moveTo(c[0] - 6 * k, c[1]); g.lineTo(c[0] + 6 * k, c[1]); g.moveTo(c[0], c[1] - 6 * k); g.lineTo(c[0], c[1] + 6 * k); g.stroke();
      /* future path of the landing point or tool tip (dotted) */
      if (!prac) {
        g.setLineDash([3 * k, 5 * k]); g.strokeStyle = 'rgba(255,214,120,.9)'; g.lineWidth = 2 * k; g.beginPath();
        var first = true;
        for (var dt = 0; dt <= 1.6; dt += 0.04) { var q = A.inputs(R.TL, Math.min(R.TL.T, st.t + dt)); var pt = q.tool === 'jug' ? (q.q > 0.05 ? (q.wig ? (q.move.wig.axis === 'y' ? [q.aim[0], q.aim[1] - q.wig] : [q.aim[0] - q.wig * q.move.mir, q.aim[1]]) : q.aim) : null) : (q.contact ? q.tip : null); if (!pt) { first = true; continue; } var pp = P2(D, pt[0], pt[1]); if (first) g.moveTo(pp[0], pp[1]); else g.lineTo(pp[0], pp[1]); first = false; }
        g.stroke(); g.setLineDash([]);
      }
      if (s.tool === 'jug') {
        if (s.proj) { var pj = P2(D, s.proj[0], s.proj[1]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(pj[0] - 7 * k, pj[1]); g.lineTo(pj[0] + 7 * k, pj[1]); g.moveTo(pj[0], pj[1] - 7 * k); g.lineTo(pj[0], pj[1] + 7 * k); g.stroke(); }
        if (s.land) {
          var lp = P2(D, s.land[0], s.land[1]); g.strokeStyle = '#ff9f1c'; g.lineWidth = 3 * k; g.beginPath(); g.arc(lp[0], lp[1], 9 * k, 0, 7); g.stroke();
          if (s.rise) { var rp = P2(D, s.rise[0], s.rise[1]); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(rp[0], rp[1], 3.5 * k, 0, 7); g.fill(); }
          var nx = A.inputs(R.TL, Math.min(R.TL.T, st.t + 0.25));
          if (!prac && nx.aim && nx.q > 0.05) { var np = P2(D, nx.aim[0], nx.aim[1]), dx = np[0] - lp[0], dy = np[1] - lp[1], L = Math.hypot(dx, dy); if (L > 8 * k && !s.wigAmp) arrow(g, lp[0], lp[1], lp[0] + dx / L * 34 * k, lp[1] + dy / L * 34 * k, k); }
          if (s.wigAmp) { var a = P2(D, s.land[0] - s.wigAmp, s.land[1] + 0.9), b = P2(D, s.land[0] + s.wigAmp, s.land[1] + 0.9); g.strokeStyle = '#7fd1ff'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.moveTo(a[0], a[1] - 5 * k); g.lineTo(a[0], a[1] + 5 * k); g.moveTo(b[0], b[1] - 5 * k); g.lineTo(b[0], b[1] + 5 * k); g.stroke(); }
        }
      } else if (s.tip) {
        var tp = P2(D, s.tip[0], s.tip[1]);
        g.lineWidth = 3 * k; g.strokeStyle = s.contact ? '#ff9f1c' : 'rgba(255,255,255,.8)';
        if (s.tool === 'pick') { g.beginPath(); g.moveTo(tp[0], tp[1]); g.lineTo(tp[0] + 26 * k * (st.left ? -1 : 1), tp[1] + 30 * k); g.stroke(); }
        g.beginPath(); g.arc(tp[0], tp[1], (s.contact ? 5 : 8) * k, 0, 7); g.stroke();
        if (!s.contact) { g.setLineDash([2 * k, 3 * k]); g.beginPath(); g.arc(tp[0], tp[1], 12 * k, 0, 7); g.stroke(); g.setLineDash([]); }
      }
      if (s.sf.spill) { g.fillStyle = 'rgba(180,30,20,.85)'; g.fillRect(0, D - 34 * k, D, 22 * k); g.fillStyle = '#fff'; g.font = '700 ' + Math.round(12 * k) + 'px system-ui'; g.fillText(U.tx('快满了：停止倒|Nearly full: stop pouring'), D / 2, D - 18 * k); }
    }
    function arrow(g, x0, y0, x1, y1, k) { g.strokeStyle = '#ff9f1c'; g.fillStyle = '#ff9f1c'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); var a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - 0.5) * 10 * k, y1 - Math.sin(a - 0.5) * 10 * k); g.lineTo(x1 - Math.cos(a + 0.5) * 10 * k, y1 - Math.sin(a + 0.5) * 10 * k); g.closePath(); g.fill(); }

    /* side view: far rim on the left, the pitcher on the right; world units (cm) */
    function drawSide(F, s) {
      var Wd = cSide.width, Hd = cSide.height, g = gSide, k = Wd / 400, sc = Math.min(Wd / 24, Hd / 21), ox = Wd * 0.36, oy = Hd * 0.95;
      function X(h) { return ox + h * sc; } function Y(z) { return oy - z * sc; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
      var sf = s.sf, i, wp;
      /* cup walls */
      var far = [], near = [];
      for (i = 0; i <= 16; i++) { var hh = CUP.D * i / 16; far.push(A.toWorld(sf, 0, -CUP.r(hh), hh)); near.push(A.toWorld(sf, 0, CUP.r(hh), hh)); }
      /* liquid */
      var zs = sf.Zs, bN = A.bAt(sf, 0, 1), bF = A.bAt(sf, 0, -1), pN = A.toWorld(sf, 0, bN, A.surfZ(sf, bN)), pF = A.toWorld(sf, 0, -bF, A.surfZ(sf, -bF));
      g.beginPath(); g.moveTo(X(pF[1]), Y(pF[2]));
      for (i = 16; i >= 0; i--) { wp = far[i]; if (wp[2] <= zs + 1e-6) g.lineTo(X(wp[1]), Y(wp[2])); }
      for (i = 0; i <= 16; i++) { wp = near[i]; if (wp[2] <= zs + 1e-6) g.lineTo(X(wp[1]), Y(wp[2])); }
      g.lineTo(X(pN[1]), Y(pN[2])); g.closePath();
      var lg = g.createLinearGradient(0, Y(zs), 0, Y(0)); lg.addColorStop(0, '#8a4a22'); lg.addColorStop(1, '#3a1a0b'); g.fillStyle = lg; g.fill();
      /* the liquid surface stays level in the room while the cup tilts */
      g.strokeStyle = 'rgba(250,240,222,.95)'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(X(pF[1]), Y(pF[2])); g.lineTo(X(pN[1]), Y(pN[2])); g.stroke();
      if (P.kind === 'sculpt') { /* raised foam seen from the side: the tallest point across the cup at each distance */
        var N2 = A.N, Hh = F.Hh, prof = [], any = false;
        for (var jj = 0; jj < N2; jj++) { var mx = 0; for (var ii = 0; ii < N2; ii++) mx = Math.max(mx, Hh[jj * N2 + ii]); prof.push(mx); if (mx > 0.05) any = true; }
        if (any) {
          g.beginPath(); g.moveTo(X(-CUP.R), Y(zs));
          for (jj = 0; jj < N2; jj++) { var yy = (jj + 0.5) * A.CELL - CUP.R; g.lineTo(X(yy), Y(zs + prof[jj])); }
          g.lineTo(X(CUP.R), Y(zs)); g.closePath(); g.fillStyle = 'rgba(252,248,240,.97)'; g.fill(); g.strokeStyle = '#d8ccba'; g.lineWidth = 1.5 * k; g.stroke();
          var top = 0; prof.forEach(function (v) { top = Math.max(top, v); });
          g.fillStyle = '#6b5240'; g.font = '600 ' + Math.round(11 * k) + 'px system-ui'; g.textAlign = 'left'; g.fillText(U.tx('奶泡高出液面约 ' + r1(top) + ' cm|Foam stands about ' + r1(top) + ' cm above the coffee'), 8 * k, 64 * k);
        }
      }
      g.lineWidth = 6 * k; g.strokeStyle = '#d9d1c4'; g.lineJoin = 'round';
      g.beginPath(); far.forEach(function (p, j) { if (j) g.lineTo(X(p[1]), Y(p[2])); else g.moveTo(X(p[1]), Y(p[2])); }); g.stroke();
      g.beginPath(); near.forEach(function (p, j) { if (j) g.lineTo(X(p[1]), Y(p[2])); else g.moveTo(X(p[1]), Y(p[2])); }); g.stroke();
      g.beginPath(); g.moveTo(X(far[0][1]), Y(far[0][2])); g.lineTo(X(near[0][1]), Y(near[0][2])); g.stroke();
      /* table and level line */
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1 * k; g.beginPath(); g.moveTo(0, Y(zs)); g.lineTo(Wd, Y(zs)); g.stroke();
      g.font = '600 ' + Math.round(11 * k) + 'px system-ui'; g.fillStyle = '#6b5240'; g.textAlign = 'left';
      g.fillText(U.tx('远端|far'), X(far[16][1]) - 6 * k, Y(far[16][2]) - 8 * k);
      g.fillText(U.tx('杯子倾斜 ' + Math.round(s.tilt) + '°|Cup tilt ' + Math.round(s.tilt) + '°'), 8 * k, 16 * k);
      if (s.tool === 'jug') {
        var lip = s.lip, a = s.jugTilt * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        /* pitcher outline in its own frame (lip at origin, x back toward you, y up) then tilted forward by its pour angle */
        var R2 = A.JUG.R * 2, Hj = A.JUG.H;
        var Ls = A.JUG.Ls, hs = A.JUG.hs, BK = Ls + R2;
        var pts = [[0, 0], [BK, -hs], [BK, -hs - Hj], [Ls, -hs - Hj], [Ls, -hs], [Ls * 0.45, -hs * 0.7]];
        /* upright frame: x back toward you, y up, lip at 0; tipping forward by a turns up into (-sin a, cos a) */
        function J(p) { return [lip[1] + p[0] * ca - p[1] * sa, lip[2] + p[0] * sa + p[1] * ca]; }
        g.beginPath(); pts.forEach(function (p, j) { var q = J(p); if (j) g.lineTo(X(q[0]), Y(q[1])); else g.moveTo(X(q[0]), Y(q[1])); }); g.closePath();
        var jg = g.createLinearGradient(X(lip[1]), 0, X(lip[1] + 8), 0); jg.addColorStop(0, '#dfe3e8'); jg.addColorStop(0.5, '#a9b0b8'); jg.addColorStop(1, '#eef1f4'); g.fillStyle = jg; g.fill(); g.strokeStyle = '#7d858d'; g.lineWidth = 1.5 * k; g.stroke();
        /* handle */
        var h1 = J([BK, -hs - 1.2]), h2 = J([BK + 2.4, -hs - 3.6]), h3 = J([BK, -hs - 6.2]);
        g.strokeStyle = '#7d858d'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(X(h1[0]), Y(h1[1])); g.quadraticCurveTo(X(h2[0]), Y(h2[1]), X(h3[0]), Y(h3[1])); g.stroke();
        g.fillStyle = '#6b5240'; g.fillText(U.tx(st.left ? '左手|left hand' : '右手|right hand'), X(h2[0]) + 6 * k, Y(h2[1]));
        if (s.q > 0.05 && s.landW) {
          /* the stream: leaves the lip with the exit speed, falls to the first contact with the liquid */
          var L = s.landW, w0 = 0.8 + 0.06 * s.q;
          g.strokeStyle = 'rgba(250,244,232,.95)'; g.lineWidth = Math.max(2, w0 * sc * 0.35); g.lineCap = 'round';
          g.beginPath(); g.moveTo(X(lip[1]), Y(lip[2])); g.quadraticCurveTo(X((lip[1] + L[1]) / 2 + 0.2), Y(lip[2] - 0.15), X(L[1]), Y(L[2])); g.stroke();
        }
        if (!st.clean) {
          /* gap ruler: from the liquid surface straight up to the lip */
          var zl = lip[2], zsu = s.landW ? s.landW[2] : zs, xr = X(lip[1]) + 14 * k;
          g.strokeStyle = '#ff9f1c'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(xr, Y(zsu)); g.lineTo(xr, Y(zl)); g.moveTo(xr - 5 * k, Y(zsu)); g.lineTo(xr + 5 * k, Y(zsu)); g.moveTo(xr - 5 * k, Y(zl)); g.lineTo(xr + 5 * k, Y(zl)); g.stroke();
          g.fillStyle = '#c4610a'; g.font = '700 ' + Math.round(12 * k) + 'px system-ui';
          g.fillText(r1(s.gapUsed) + ' cm' + (s.gapRaised ? ' ⚠' : ''), xr + 8 * k, Y((zsu + zl) / 2) + 4 * k);
          g.fillStyle = '#6b5240'; g.font = '600 ' + Math.round(11 * k) + 'px system-ui';
          g.fillText(U.tx('流量 ' + r1(s.q) + ' ml/s|Flow ' + r1(s.q) + ' ml/s'), 8 * k, 32 * k);
          g.fillText(U.tx('拉花缸倾斜 ' + Math.round(s.jugTilt) + '°|Pitcher tilt ' + Math.round(s.jugTilt) + '°'), 8 * k, 48 * k);
        }
      } else if (s.tip) {
        /* sauce bottle or pick above or touching the surface */
        var tw = A.toWorld(sf, s.tip[0], s.tip[1], A.surfZ(sf, s.tip[1])), up = s.contact ? 0 : 1.2;
        g.strokeStyle = s.tool === 'pick' ? '#c9ccd0' : '#5a2e17'; g.lineWidth = (s.tool === 'pick' ? 3 : 14) * k; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X(tw[1]), Y(tw[2] + up)); g.lineTo(X(tw[1] + (s.tool === 'pick' ? 4 : 1.5)), Y(tw[2] + up + 9)); g.stroke();
        g.fillStyle = '#6b5240'; g.fillText(U.tx(s.contact ? '接触表面|touching the foam' : '提起移动|lifted, moving'), 8 * k, 32 * k);
      }
    }
    /* the barista's eye: looking down at the cup from behind the pitcher */
    function drawEye(F, s) {
      var Wd = cSide.width, Hd = cSide.height, g = gSide, d = Math.min(Wd * 0.62, Hd * 1.5);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
      g.fillStyle = '#efe6d8'; g.fillRect(0, 0, Wd, Hd);
      g.save(); g.translate(Wd / 2, Hd * 0.46); g.scale(1, 0.55); g.drawImage(off, -d / 2, -d / 2, d, d); g.restore();
      g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(Wd / 2, Hd * 0.46 + d * 0.3, d * 0.5, d * 0.12, 0, 0, 7); g.fill();
      if (s.tool === 'jug' && s.proj) {
        var px = Wd / 2 + s.proj[0] / (CUP.R * RD.VIEW) * d / 2, py = Hd * 0.46 + s.proj[1] / (CUP.R * RD.VIEW) * d / 2 * 0.55 - s.gapUsed * d / 18;
        g.fillStyle = '#b8bec5'; g.strokeStyle = '#7d858d'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - d * 0.2, Hd + 10); g.lineTo(px + d * 0.2, Hd + 10); g.closePath(); g.fill(); g.stroke();
        if (s.q > 0.05 && s.land) { var lx = Wd / 2 + s.land[0] / (CUP.R * RD.VIEW) * d / 2, ly = Hd * 0.46 + s.land[1] / (CUP.R * RD.VIEW) * d / 2 * 0.55; g.strokeStyle = 'rgba(250,244,232,.95)'; g.lineWidth = 3 + s.q * 0.15; g.beginPath(); g.moveTo(px, py); g.lineTo(lx, ly); g.stroke(); }
      }
      g.fillStyle = '#6b5240'; g.font = '600 ' + Math.round(Wd / 34) + 'px system-ui'; g.fillText(U.tx('你看到的样子|What you see from behind the pitcher'), 10, 18);
    }

    /* ---------- words and numbers ---------- */
    function ui(s, F) {
      var R = curRun(), m = prac ? null : s.move, n = prac ? 0 : R.TL.moves.length;
      $('#aT').value = Math.round(st.t / Math.max(1e-6, T()) * 1000);
      $('#aTt').textContent = r1(st.t) + ' / ' + r1(T()) + ' s';
      $('#aPP').textContent = st.playing ? '⏸' : '▶';
      var cue = $('#aCue');
      if (prac) cue.innerHTML = '<p><b>' + B('练习|Practice') + '</b> ' + B('在上面的杯子里拖动手指来瞄准，按住“倒”开始流，用滑块调高度、流量和杯子倾斜。|Drag on the cup above to aim, hold Pour to start the flow, and set height, flow and cup tilt with the sliders.') + '</p>';
      else {
        var key = (st.mist ? 'm' : '') + s.k + st.mode;
        if (cue.dataset.k !== key) {
          cue.dataset.k = key;
          cue.innerHTML = '<div class="mv"><em>' + (s.k + 1) + '/' + n + '</em><b>' + B(m.n) + '</b><span class="tool">' + B(TOOLN[m.tool] || m.tool) + '</span></div>' +
            '<p class="cue">' + B(m.cue) + '</p>' + (m.fail ? '<p class="fail">⚠️ ' + B(m.fail) + ' → ' + B(m.fix) + '</p>' : '') +
            (st.mode === 'step' ? '<button type="button" class="btn" id="aGo">' + B('下一步 ▶|Next ▶') + '</button>' : '');
          var go = cue.querySelector('#aGo'); if (go) go.onclick = function () { nextMove(); };
        }
      }
      var rd = [];
      if (s.tool === 'jug') {
        rd.push([B('工具|Tool'), B(TOOLN.jug) + (s.q > 0.05 ? '' : ' · ' + B('停流|no flow'))]);
        rd.push([B('壶嘴高度|Spout height'), (s.gapRaised ? B('设定 ' + r1(s.gap) + ' → 实际 ' + r1(s.gapUsed) + ' cm（避开杯沿）|set ' + r1(s.gap) + ' → ' + r1(s.gapUsed) + ' cm to clear the rim') : r1(s.gapUsed) + ' cm')]);
        rd.push([B('流量|Flow'), r1(s.q) + ' ml/s']);
        rd.push([B('杯子 / 拉花缸|Cup / pitcher tilt'), Math.round(s.tilt) + '° / ' + Math.round(s.jugTilt) + '°']);
        if (s.wigAmp) rd.push([B('摆动|Wiggle'), r1(s.wigAmp * 2) + ' cm × ' + s.wigHz + ' Hz']);
        rd.push([B('已倒|Poured'), Math.round(F.v) + ' ml · ' + B('杯子|cup') + ' ' + Math.round(s.fill * 100) + '%']);
      } else {
        rd.push([B('工具|Tool'), B(TOOLN[s.tool] || s.tool)]);
        rd.push([B('接触|Contact'), s.contact ? B('接触奶泡|on the foam') : B('提起|lifted')]);
      }
      var html = rd.map(function (r) { return '<span><small>' + r[0] + '</small><b>' + r[1] + '</b></span>'; }).join('');
      var rdEl = $('#aRead'); if (rdEl.dataset.h !== html) { rdEl.dataset.h = html; rdEl.innerHTML = html; }
    }
    function setupCard() {
      var SU = A.SETUP, srcs = (P.src || []).map(function (k) { var x = SRCS[k]; return x ? '<li>' + (x[1] ? '<a href="' + x[1] + '" target="_blank" rel="noopener">' + x[0] + ' ↗</a>' : x[0]) + '<br><small>' + B(x[2]) + '</small></li>' : ''; }).join('');
      $('#aSet').innerHTML = '<h3>' + B('开始之前|Before you start') + '</h3>' +
        '<p class="kind"><b>' + B(kind[0]) + '</b> · ' + B(kind[1]) + '</p>' +
        (P.concept ? '<p class="status">🧪 ' + B('示意 Concept：这个图案的倒法我们没有找到对得上的专业示范视频或文章，这里只是按同一个模型推出来的做法。|Concept: we could not match this technique to a professional demonstration, so these moves are worked out with the same model only.') + '</p>' : '') +
        '<p class="status">🟡 ' + B('尚待实杯验证：这些数字是示范用的目标值，不是测量值，也没有咖啡师或学员实测确认。|Pending real-cup validation: these numbers are demonstration targets, not measured values, and no barista or learner trial has confirmed them yet.') + '</p>' +
        '<dl class="nums"><div><dt>' + B('杯子|Cup') + '</dt><dd>' + B(SU.cupName) + ' · ' + B('模型容量|model capacity') + ' ' + Math.round(CUP.cap) + ' ml</dd></div>' +
        '<div><dt>' + B('拉花缸|Pitcher') + '</dt><dd>' + B(SU.jugName) + '</dd></div>' +
        '<div><dt>' + B('浓缩|Espresso') + '</dt><dd>' + SU.espresso + ' g</dd></div>' +
        '<div><dt>' + B('牛奶|Milk') + '</dt><dd>' + B('冷牛奶约 ' + SU.milkCold + ' ml，打发后约 ' + Math.round(SU.milk) + ' ml|About ' + SU.milkCold + ' ml cold, about ' + Math.round(SU.milk) + ' ml after steaming') + '</dd></div>' +
        '<div><dt>' + B('奶泡准备好了吗|Is the milk ready') + '</dt><dd>' + B('表面像湿油漆一样亮，没有大泡，转动时会流动；约 55–65 °C|Glossy like wet paint, no big bubbles, flows when swirled; about 55–65 °C') + '</dd></div>' +
        '<div><dt>' + B('什么时候停|When to stop') + '</dt><dd>' + B('杯子约九成满就停，画面会提示|Stop at about nine-tenths full; the view warns you') + '</dd></div></dl>' +
        '<div class="sl"><label>' + B('奶泡质地|Milk texture') + ' <select id="aTex">' + [[0, '太稀|Too runny'], [1, '偏稀|A bit runny'], [2, '刚好|Just right'], [3, '偏硬|A bit stiff'], [4, '太干|Too dry']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === st.tex ? ' selected' : '') + '>' + U.tx(o[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label>' + B('牛奶温度|Milk temperature') + ' <input type="range" id="aTemp" min="50" max="75" step="1" value="' + st.temp + '"> <b id="aTempV">' + st.temp + ' °C</b></label>' +
        '<p class="note">' + B('模型限制：奶泡和温度只是改变“出白”的高度、扩散和均匀度，是简化的示意，不是流体模拟。|Model limits: texture and temperature only change how low you must pour for white to appear, how far it spreads and how even it is. This is a simplified illustration, not a fluid simulation.') + '</p></div>' +
        (srcs ? '<h4>' + B('参考来源|Sources') + '</h4><ul class="src">' + srcs + '</ul>' : '') +
        '<p class="note">' + B('从上面看：拉花缸在 6 点钟（下方），远端在 12 点钟。上桌时通常会把杯子转 180°。|Top view: the pitcher is at 6 o\'clock (bottom), the far rim at 12. Cafés usually turn the cup 180° to serve.') + '</p>';
      $('#aTex').onchange = function () { st.tex = +this.value; rebuild(); };
      $('#aTemp').oninput = function () { st.temp = +this.value; $('#aTempV').textContent = st.temp + ' °C'; };
      $('#aTemp').onchange = function () { rebuild(); };
    }
    /* ---------- mistakes: the same model with one setting wrong ---------- */
    var MIST_FREE = [
      ['high', '倒得太高|Pouring too high', '壶嘴比指引高 2.5 cm：牛奶沉下去，白色出不来|The spout is 2.5 cm higher than guided: the milk sinks and little white comes up', { gapAdd: 2.5 }],
      ['fast', '流量太大|Pouring too fast', '流量多 50%：杯子太早满，图案被冲开|50% more flow: the cup fills too soon and the design washes out', { flowK: 1.5 }],
      ['right', '对准偏右 1 cm|Aim 1 cm to the right', '整个图案跟着偏到右边|The whole design moves to the right with it', { aimOff: [1, 0] }],
      ['runny', '奶泡太稀|Runny milk', '要更低才出白，白色薄、边缘糊|You must pour lower for white, and it is thin with soft edges', { tex: 0 }],
      ['dry', '奶泡太干|Stiff, dry milk', '白色一团一团，推不开|The white comes out in lumps and does not spread', { tex: 4 }]
    ];
    var MIST_ETCH = [
      ['thick', '拉花针太粗、插太深|Pick too wide or too deep', '拉出来的线变粗、颜色混浊|Lines come out thick and muddy', { pickW: 1.8 }],
      ['dots', '巧克力点太大|Chocolate dots too big', '点互相碰到，花瓣挤在一起|Dots touch and the petals crowd', { dotK: 1.6 }]
    ];
    function mistakes() {
      var list = P.kind === 'etch' ? MIST_ETCH.concat(MIST_FREE.slice(0, 1)) : MIST_FREE;
      $('#aMist').innerHTML = '<h4>' + B('常见错误示范|See a common mistake') + '</h4><div class="row">' + list.map(function (m) { return '<button type="button" class="chip' + (st.mist === m[0] ? ' on' : '') + '" data-m="' + m[0] + '">' + B(m[1]) + '</button>'; }).join('') +
        (st.mist ? '<button type="button" class="chip ok" data-m="">' + B('看正确的|Back to the correct pour') + '</button>' : '') + '</div>';
      box.querySelectorAll('#aMist button').forEach(function (b) { b.onclick = function () {
        var m = null; list.forEach(function (x) { if (x[0] === b.dataset.m) m = x; });
        st.mist = m ? m[0] : null; st.opt = m ? m[3] : {}; if (m && m[3].tex != null) st.tex = m[3].tex; else if (!m) st.tex = 2;
        banner(m ? '⚠️ ' + B('错误示范|Mistake shown') + '：' + B(m[1]) + ' — ' + B(m[2]) : null);
        st.t = 0; rebuild(); play(true);
      }; });
    }
    function banner(h) { var b = $('#aBan'); b.hidden = !h; b.innerHTML = h || ''; }

    /* ---------- playback ---------- */
    function play(on) {
      st.playing = on && !prac;
      if (st.playing && st.t >= T() - 1e-3) st.t = 0;
      cancelAnimationFrame(raf); last = 0;
      if (st.playing || prac) raf = requestAnimationFrame(tick);
      draw();
    }
    function tick(now) {
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      if (prac) { pracTick(dt); raf = requestAnimationFrame(tick); return; }
      var t1 = st.t + dt * st.speed, m = A.inputs(run.TL, Math.min(st.t, run.TL.T - 1e-6)).move;
      if (st.loop && t1 >= m.t1) t1 = m.t0;
      else if (st.mode === 'step' && holdUntil >= 0 && t1 >= holdUntil) { t1 = holdUntil; st.playing = false; holdUntil = -1; }
      if (t1 >= run.TL.T) { t1 = run.TL.T; st.playing = false; }
      st.t = t1; draw();
      if (st.playing) raf = requestAnimationFrame(tick);
    }
    function moveIndex() { return A.inputs(run.TL, Math.min(st.t + 1e-4, run.TL.T - 1e-6)).k; }
    function goMove(k) { var M = run.TL.moves; k = clamp(k, 0, M.length - 1); st.t = M[k].t0; if (st.mode === 'step') holdUntil = M[k].t1 - 1e-4; draw(); }
    function nextMove() { var M = run.TL.moves, k = moveIndex(); if (st.t >= M[k].t1 - 2e-3) k++; if (k >= M.length) return; goMove(k); play(true); }

    /* ---------- practice ---------- */
    var PR = { aim: [0, 0.05 * CUP.R], gap: 8, q: 14, tilt: 25, pour: false, tool: 'jug', down: false, stroke: 0, acc: 0 };
    function practiceUI() {
      var pr = $('#aPrac');
      pr.innerHTML = '<div class="row">' + ['jug', 'sauce', 'pick'].map(function (k) { return '<button type="button" class="chip' + (PR.tool === k ? ' on' : '') + '" data-tool="' + k + '">' + B(TOOLN[k]) + '</button>'; }).join('') + '</div>' +
        '<label>' + B('壶嘴高度|Spout height') + ' <input type="range" id="pGap" min="0.5" max="10" step="0.1" value="' + PR.gap + '"><b id="pGapV"></b></label>' +
        '<label>' + B('流量|Flow') + ' <input type="range" id="pQ" min="3" max="28" step="1" value="' + PR.q + '"><b id="pQV"></b></label>' +
        '<label>' + B('杯子倾斜|Cup tilt') + ' <input type="range" id="pTilt" min="0" max="40" step="1" value="' + PR.tilt + '"><b id="pTiltV"></b></label>' +
        '<div class="row"><button type="button" class="btn big" id="pPour">' + B('按住倒|Hold to pour') + '</button><button type="button" class="btn ghost" id="pDone">' + B('完成并评分|Finish and score') + '</button><button type="button" class="btn ghost" id="pAgain">' + B('重来|Start again') + '</button></div>' +
        '<div id="pFb" class="fb" aria-live="polite"></div>';
      function sync() { $('#pGapV').textContent = r1(PR.gap) + ' cm'; $('#pQV').textContent = PR.q + ' ml/s'; $('#pTiltV').textContent = PR.tilt + '°'; }
      sync();
      $('#pGap').oninput = function () { PR.gap = +this.value; sync(); };
      $('#pQ').oninput = function () { PR.q = +this.value; sync(); };
      $('#pTilt').oninput = function () { PR.tilt = +this.value; sync(); };
      box.querySelectorAll('#aPrac [data-tool]').forEach(function (b) { b.onclick = function () { PR.tool = b.dataset.tool; practiceUI(); }; });
      var pb = $('#pPour');
      var on = function (e) { e.preventDefault(); PR.pour = true; pb.classList.add('on'); }, offF = function () { PR.pour = false; pb.classList.remove('on'); };
      pb.addEventListener('pointerdown', on); pb.addEventListener('pointerup', offF); pb.addEventListener('pointerleave', offF); pb.addEventListener('pointercancel', offF);
      pb.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') on(e); }); pb.addEventListener('keyup', offF);
      $('#pDone').onclick = scorePractice;
      $('#pAgain').onclick = function () { startPractice(); };
    }
    function startPractice() { prac = new A.Practice({ tex: effTex(), left: st.left }); st.t = 0; PR.stroke = 0; $('#pFb') && ($('#pFb').innerHTML = ''); play(false); }
    function pracTick(dt) {
      PR.acc += dt;
      while (PR.acc >= A.DT) {
        PR.acc -= A.DT;
        var smp = PR.tool === 'jug' ? { tool: 'jug', aim: [PR.aim[0], PR.aim[1]], gap: PR.gap, q: PR.pour ? PR.q : 0, tilt: PR.tilt } : { tool: PR.tool, aim: [PR.aim[0], PR.aim[1]], down: PR.down, stroke: PR.stroke };
        prac.push(smp);
        if (prac.TL.T > 60) break;
      }
      st.t = prac.TL.T; draw();
    }
    function aimFromEvent(e) { var r = cTop.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width - (1 - INS) / 2) / INS * S, py = ((e.clientY - r.top) / r.height - (1 - INS) / 2) / INS * S; return RD.fromPx(px, py, S); }
    cTop.addEventListener('pointerdown', function (e) { if (!prac) return; e.preventDefault(); cTop.setPointerCapture(e.pointerId); PR.aim = aimFromEvent(e); PR.down = true; PR.stroke++; });
    cTop.addEventListener('pointermove', function (e) { if (!prac || !(e.buttons || e.pointerType === 'touch')) return; PR.aim = aimFromEvent(e); });
    cTop.addEventListener('pointerup', function () { PR.down = false; });
    function scorePractice() {
      if (!prac) return;
      var F = prac.at(prac.TL.T), G = ideal.at(ideal.TL.T), a = A.stats(F), b = A.stats(G), io = A.iou(F.W, G.W);
      var dc = Math.hypot(a.cx - b.cx, a.cy - b.cy), ar = b.area ? a.area / b.area : 0, sc = Math.round(clamp(io * 100 * (1 - Math.min(0.5, dc / 6)), 0, 100));
      var tip, why;
      var fill = prac.state(prac.TL.T).fill;
      if (a.area < 0.5 && fill < 0.42) { why = '杯子只有约 ' + Math.round(fill * 100) + '% 满，奶泡还浮不上来。|The cup was only about ' + Math.round(fill * 100) + '% full, too low for the foam to float.'; tip = '先在高处打底到约一半满，再降低壶嘴|Pour the base from high up to about half full, then lower the spout'; }
      else if (a.area < 0.5) { why = '几乎没有白色。|Almost no white came up.'; tip = '把壶嘴降到约 1 cm，等白点出现|Lower the spout to about 1 cm and wait for the white dot'; }
      else if (dc > 0.8) { why = '图案偏离中心约 ' + r1(dc) + ' cm。|The design is about ' + r1(dc) + ' cm off target.'; tip = '先对准中心，再开始画|Aim at the centre before you start drawing'; }
      else if (ar > 1.5) { why = '白色太多，图案被冲开。|Too much white: the design washes out.'; tip = '流量小一点，或早一点收尾|Use less flow or cut through sooner'; }
      else if (ar < 0.6) { why = '白色太少，图案太小。|Too little white: the design is small.'; tip = '贴近液面多倒一会儿|Pour close to the surface a little longer'; }
      else if (a.sym < 0.85) { why = '左右不对称。|The two sides do not match.'; tip = '保持在中线上移动|Keep your moves on the centre line'; }
      else { why = '形状和示范接近。|The shape is close to the demonstration.'; tip = '慢慢加快速度练习|Now practise it at real speed'; }
      $('#pFb').innerHTML = '<p><b>' + B('示意评分|Illustrative score') + ' ' + sc + '/100</b> · ' + B('和示范重叠|overlap with the demo') + ' ' + Math.round(io * 100) + '% · ' + B('偏移|offset') + ' ' + r1(dc) + ' cm</p><p>' + B(why) + ' ' + B('建议：|Tip: ') + B(tip) + '</p><p class="note">' + B('这是模型算出的示意分数，不是测量结果。|This is an illustrative score from the model, not a measured result.') + '</p>';
    }

    /* ---------- controls ---------- */
    function setMode(m) {
      st.mode = m; box.querySelectorAll('.atr-tabs button').forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      var p = m === 'practice'; $('#aPrac').hidden = !p; box.querySelector('.atr-bar').hidden = p; box.querySelector('.atr-scrub').hidden = p; $('#aMist').hidden = p;
      if (p) { practiceUI(); startPractice(); raf = requestAnimationFrame(tick); }
      else { prac = null; cancelAnimationFrame(raf); if (m === 'step') { goMove(moveIndex()); } draw(); }
      $('#aCue').dataset.k = '';
    }
    box.querySelectorAll('.atr-tabs button').forEach(function (b) { b.onclick = function () { setMode(b.dataset.mode); }; });
    $('#aPP').onclick = function () { if (st.mode === 'step' && !st.playing) { var M = run.TL.moves, k = moveIndex(); holdUntil = M[k].t1 - 1e-4; } play(!st.playing); };
    $('#aRe').onclick = function () { st.t = 0; holdUntil = st.mode === 'step' ? run.TL.moves[0].t1 - 1e-4 : -1; play(st.mode !== 'step'); };
    $('#aPrev').onclick = function () { var k = moveIndex(); if (st.t - run.TL.moves[k].t0 < 0.3) k--; goMove(k); };
    $('#aNext').onclick = function () { goMove(moveIndex() + 1); };
    $('#aLoop').onclick = function () { st.loop = !st.loop; this.classList.toggle('on', st.loop); };
    $('#aSpd').onchange = function () { st.speed = +this.value; };
    $('#aT').oninput = function () { st.playing = false; st.t = +this.value / 1000 * T(); draw(); };
    $('#aHand').onclick = function () { st.left = !st.left; this.innerHTML = B(st.left ? '左手|Left hand' : '右手|Right hand'); ideal = null; if (prac) startPractice(); rebuild(); };
    $('#aView').onclick = function () { st.view = st.view === 'side' ? 'eye' : 'side'; this.innerHTML = B(st.view === 'side' ? '侧面|Side view' : '拉花者视角|Barista view'); draw(); };
    $('#aClean').onclick = function () { st.clean = !st.clean; this.classList.toggle('on', st.clean); this.innerHTML = B(st.clean ? '显示提示|Show guides' : '隐藏提示|Hide guides'); draw(); };
    $('#aSetup').onclick = function () { var s = $('#aSet'); s.hidden = !s.hidden; this.classList.toggle('on', !s.hidden); if (!s.hidden) s.scrollIntoView({ block: 'nearest' }); };
    box.addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || st.mode === 'practice') return; if (e.key === ' ') { e.preventDefault(); $('#aPP').click(); } else if (e.key === 'ArrowRight') $('#aNext').click(); else if (e.key === 'ArrowLeft') $('#aPrev').click(); });
    var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(box); else window.addEventListener('resize', size);
    rebuild(); setMode(st.mode); size();
    $('#aSet').hidden = false; $('#aSetup').classList.add('on');
    if (st.mode === 'watch') play(true); else if (st.mode === 'step') holdUntil = run.TL.moves[0].t1 - 1e-4;
    var api = {
      destroy: function () { cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', size); run = ideal = prac = null; },
      redraw: function () { $('#aCue').dataset.k = ''; setupCard(); mistakes(); if (st.mode === 'practice') practiceUI(); draw(); },
      seek: function (t) { st.playing = false; st.t = t; draw(); }, state: function () { return { t: st.t, T: T(), mode: st.mode, left: st.left }; },
      practice: function () { return { pour: PR.pour, gap: PR.gap, q: PR.q, T: prac ? prac.TL.T : null }; },
      run: function () { return run; }, setMode: setMode, play: play, opt: function (o) { st.opt = o || {}; st.mist = null; rebuild(); }
    };
    return api;
  }
  H.ArtTrainer = { mount: mount, KIND: KIND, SRCS: SRCS };
})();
