/* Coffee 360 V2.1 — latte art lessons as pour timelines.
   Every number here is a nominal teaching setting for the demonstration setup (H360.ArtSim.SETUP), tuned so the
   pour model reproduces the design. None of it is measured from a real pour or checked by a barista yet:
   every design carries status 'pending' (尚待实杯验证 / Pending real-cup validation) until it is.
   Positions [u, w]: u right +, w toward the person pouring +, 1 = the inner rim. Gap = spout lip above the liquid (cm).
   Flow in ml/s. Cup tilt in degrees toward the pitcher. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var H = root.H360 = root.H360 || {};
  var P = [];
  function bi(z, e) { return z + '|' + e; }

  /* ---------- shared moves ---------- */
  function BASE(o) {
    o = o || {};
    return { tool: 'jug', dur: o.dur || 5, path: [o.at || [0, 0.05]], gap: [o.g0 || 9, o.g1 || 7], flow: [o.q0 || 14, o.q1 || 18], tilt: [o.t0 || 30, o.t1 || 27], view: 'side',
      n: bi('打底', 'Base pour'),
      cue: bi('从约 9 cm 高处用细流倒进中心，牛奶沉到 crema 下面，表面不变白', 'From about 9 cm, pour a thin stream into the centre: the milk sinks under the crema and no white shows'),
      fail: bi('一开始就出现白点', 'White appears straight away'), fix: bi('拉高一点、流细一点，让牛奶先沉下去', 'Pour higher and thinner so the milk sinks first') };
  }
  function LOWER(at, o) {
    o = o || {};
    return { tool: 'jug', dur: o.dur || 1.1, path: [o.from || at, at], gap: [o.g0 || 7, o.g1 || 0.9], flow: [o.q0 || 18, o.q1 || 21], tilt: [o.t0 || 27, o.t1 || 23], view: 'side',
      n: o.n || bi('靠近液面', 'Lower to the surface'),
      cue: o.cue || bi('杯子约半满时，不停流，把壶嘴降到几乎贴着液面，等白点出现', 'At about half full, keep pouring and lower the lip almost onto the liquid until white appears'),
      fail: bi('白色一直不出现', 'No white appears'), fix: bi('壶嘴更低，检查奶泡是否够绵密', 'Bring the lip lower and check the milk is glossy microfoam') };
  }
  function LIFTCUT(from, to, o) {
    o = o || {};
    return [
      { tool: 'jug', dur: o.d1 || 0.35, path: [from], gap: [o.g0 || 0.9, o.g1 || 3.2], flow: [o.q0 || 20, o.q1 || 6], tilt: [o.t || 0, o.t || 0], view: 'top',
        n: bi('提起、流变细', 'Lift and thin the stream'), cue: bi('图案快填满时，提高约 3 cm，让水流变细', 'As the design fills the space, lift about 3 cm so the stream thins'),
        fail: bi('收尾线很粗', 'The final line is thick'), fix: bi('先提起、流变细，再穿过', 'Lift and thin before crossing') },
      { tool: 'jug', dur: o.d2 || 0.75, path: [from, to], gap: [o.g1 || 3.2, o.g1 || 3.2], flow: [o.q1 || 6, o.q2 || 5], tilt: [0, 0], stopAt: 0.9, ease: 'lin', view: 'top',
        n: bi('穿过收尾', 'Cut through'), cue: bi('细流一口气往远端穿过中心，到边缘前停', 'In one go, cross the centre away from you with the thin stream; stop before the far rim'),
        fail: bi('穿到杯边，弄脏边缘', 'Running into the far rim'), fix: bi('离远端约 1 cm 前停止并提走', 'Stop about 1 cm before the far rim and lift away') },
      { tool: 'jug', lift: true, dur: 0.5, path: [to, [to[0], to[1] + 0.15]], gap: [3.2, 8], flow: 0, tilt: [0, 0], view: 'top',
        n: bi('提走', 'Lift away'), cue: bi('停流，把拉花缸提开', 'Stop the flow and lift the pitcher away'), fail: bi('提起时滴一滴', 'A drip as you lift'), fix: bi('先把拉花缸立直再提', 'Tip the pitcher upright before lifting') }
    ];
  }
  function add(o) { o.status = o.status || 'pending'; P.push(o); return o; }

  /* ---------- 1. heart (free pour) ---------- */
  add({ id: 'art-heart', kind: 'free', level: 1, n: bi('心形', 'Heart'),
    src: ['clive-heart', 'clive-mistakes', 'prima-guide'],
    target: bi('两个圆瓣汇成一个干净的尖', 'Two lobes merge into a clean point as the stream lifts'),
    moves: [BASE(),
      LOWER([0, 0.1], { from: [0, 0.05] }),
      { tool: 'jug', dur: 2.6, path: [[0, 0.1], [0, 0.14]], gap: [0.9, 0.9], flow: [21, 20], tilt: [23, 6], view: 'top',
        n: bi('稳住，让圆变大', 'Hold steady while it grows'), cue: bi('壶嘴贴近不动，圆慢慢变大，同时把杯子慢慢放平', 'Hold the lip low and still while the circle grows, and slowly level the cup'),
        fail: bi('圆变成一条长带', 'The circle stretches into a band'), fix: bi('壶嘴不要前后移动，保持在同一点', 'Keep the lip on one spot, not moving to or fro') }]
      .concat(LIFTCUT([0, 0.14], [0, -0.8])) });

  /* ---------- 2. three-layer tulip ---------- */
  function PUSH(at, to, i, n, o) {
    o = o || {};
    return [{ tool: 'jug', dur: o.dur || 1.0, path: [at, to], gap: [o.g || 0.9, o.g || 0.9], flow: [o.q || 20, o.q || 18], tilt: [o.t0, o.t1], view: 'top',
      n: bi('第 ' + i + ' 层', 'Layer ' + i + ' of ' + n), cue: bi('贴近液面倒，轻轻往前推，然后停流', 'Pour low, push gently forward, then stop the flow'),
      fail: bi('几层黏成一团', 'Layers fuse into one blob'), fix: bi('每层之间完全停流，停顿要看得出来', 'Stop completely between layers so the breaks are visible') },
      { tool: 'jug', lift: true, dur: o.rest || 0.45, path: [to, o.next || to], gap: [o.g || 0.9, 1.6], flow: 0, tilt: [o.t1, o.t1], view: 'top',
        n: bi('停流、往回移', 'Stop and step back'), cue: bi('停流，壶嘴往你这边移一点', 'Stop the flow and move the lip a little toward you'),
        fail: bi('没停流就移动', 'Moving without stopping'), fix: bi('先停流，再移动', 'Stop first, then move') }];
  }
  add({ id: 'art-tulip-3', kind: 'free', level: 2, n: bi('三层郁金香', '3-layer tulip'), src: ['prima-guide', 'clive-mistakes'],
    target: bi('三次清楚的推，中间有细细的咖啡色缝', 'Three visible pushes with fine brown gaps'),
    moves: [BASE({ dur: 5.2 })]
      .concat([LOWER([0, -0.1], { from: [0, 0.05], dur: 1.0 })])
      .concat(PUSH([0, -0.1], [0, -0.26], 1, 3, { t0: 22, t1: 18, dur: 1.1, next: [0, 0.16] }))
      .concat([{ tool: 'jug', dur: 0.35, path: [[0, 0.16]], gap: [1.6, 0.9], flow: 0, lift: true, tilt: [18, 16], view: 'top', n: bi('再降下', 'Lower again'), cue: bi('在第一层靠你这边的边缘后面约半厘米处降下', 'Lower again about half a centimetre behind the near edge of the first layer'), fail: bi('降在第一层里面', 'Dropping inside the first layer'), fix: bi('对准第一层后面的咖啡色', 'Aim at the brown just behind the first layer') }])
      .concat(PUSH([0, 0.16], [0, 0.02], 2, 3, { t0: 16, t1: 12, dur: 0.95, next: [0, 0.36] }))
      .concat([{ tool: 'jug', dur: 0.35, path: [[0, 0.36]], gap: [1.6, 0.9], flow: 0, lift: true, tilt: [12, 8], view: 'top', n: bi('再降下', 'Lower again'), cue: bi('在第二层后面降下，留空间给最后一层', 'Lower behind the second layer, leaving room for a smaller last one'), fail: bi('没有空间', 'No room left'), fix: bi('前两层少倒一点', 'Pour a little less in the first two') }])
      .concat(PUSH([0, 0.36], [0, 0.26], 3, 3, { t0: 8, t1: 4, dur: 0.75, q: 17, next: [0, 0.26] }).slice(0, 1))
      .concat(LIFTCUT([0, 0.26], [0, -0.66], { g0: 0.9, q0: 17, d2: 0.6 })) });

  /* ---------- 3. rosetta (centre start) ---------- */
  add({ id: 'art-rosetta', kind: 'free', level: 3, n: bi('叶子（Rosetta）', 'Rosetta'), src: ['prima-guide', 'prima-video'],
    target: bi('叶片间距平均，一条细细的茎', 'Even leaf spacing and a single fine stem'),
    moves: [BASE(),
      LOWER([0, -0.05], { from: [0, 0.05] }),
      { tool: 'jug', dur: 1.0, path: [[0, -0.05]], gap: [0.9, 0.9], flow: [20, 20], tilt: [23, 19], wig: { amp: 0.9, hz: 3, ramp: 0.3 }, view: 'top',
        n: bi('原地摆动，做出底', 'Wiggle in place to build the base'), cue: bi('壶嘴贴近中心，手腕左右小幅摆动，波纹开始往前推', 'Lip low at the centre, rock the wrist side to side; ripples start to push forward'),
        fail: bi('没有波纹，只是一团白', 'No ripples, just a white blob'), fix: bi('摆动要来自手腕，节奏稳定', 'Rock from the wrist with a steady rhythm') },
      { tool: 'jug', dur: 3.0, path: [[0, -0.05], [0, 0.58]], gap: [0.9, 1.0], flow: [20, 17], tilt: [19, 3], wig: { amp: 1.25, hz: 3, taper: 0.45 }, ease: 'lin', view: 'top',
        n: bi('边摆边往后退', 'Wiggle while moving back'), cue: bi('继续摆动，同时慢慢往你这边退，摆动越来越小', 'Keep wiggling while drifting back toward you; make the swings smaller as you go'),
        fail: bi('叶片挤在一起', 'Leaves bunch together'), fix: bi('后退快一点，或摆得慢一点', 'Move back faster or wiggle a little slower') }]
      .concat(LIFTCUT([0, 0.58], [0, -0.84], { d2: 0.8 })) });

  /* ---------- 4. little flower (chocolate etching) ---------- */
  var DISC = [BASE({ t0: 28, t1: 25 }), LOWER([0, 0.28], { from: [0, 0.05], t0: 25, t1: 18 }),
    { tool: 'jug', dur: 4.2, path: [[0, 0.28], [0, 0.32]], gap: [0.8, 0.8], flow: [24, 22], tilt: [18, 0], view: 'top',
      n: bi('倒出白色圆面', 'Pour a plain white disc'), cue: bi('壶嘴贴近、对准中心靠你这边约 1.3 cm，稳定地倒；白色在壶嘴前方冒出，铺满大部分表面', 'Hold the lip low, about 1.3 cm from the centre toward you, and pour steadily; the white rises in front of the spout and covers most of the surface'),
      fail: bi('白面不平，有纹路', 'The white has ripples'), fix: bi('不要摆动，稳稳地倒', 'No wiggle: pour steadily') },
    { tool: 'jug', lift: true, dur: 0.6, path: [[0, 0.32], [0, 0.45]], gap: [0.9, 8], flow: 0, tilt: [0, 0], view: 'top', n: bi('停流放下拉花缸', 'Stop and put the pitcher down'), cue: bi('停流，把拉花缸放下，换工具', 'Stop pouring, put the pitcher down and change tools'), fail: bi('最后一滴落在中间', 'A last drip lands in the middle'), fix: bi('先立直拉花缸', 'Tip the pitcher upright first') }];
  function dotsMove(pts, dur, o) {
    o = o || {};
    var n = pts.length, S = [];
    pts.forEach(function (p, i) { var a = (i + 0.15) / n, b = a + 0.45 / n; S.push({ a: a, b: b, P: [p, p] }); });
    return { tool: 'sauce', dur: dur, strokes: S, dotR: o.r || 0.34, view: 'top',
      n: o.n || bi('挤巧克力点', 'Pipe chocolate dots'), cue: o.cue || bi('换巧克力酱瓶，瓶嘴贴近表面，每个位置挤一下、停、提起移到下一个', 'Switch to the sauce bottle: nozzle close to the foam, squeeze, stop and lift to the next spot'),
      fail: bi('点大小不一', 'Dots of different sizes'), fix: bi('每个点挤一样久', 'Squeeze for the same time each dot') };
  }
  function ringPts(n, r, a0) { var p = []; for (var i = 0; i < n; i++) { var a = (a0 == null ? -Math.PI / 2 : a0) + i * 2 * Math.PI / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
  var DOTS8 = ringPts(8, 0.6);
  add({ id: 'art-etch-flower', kind: 'etch', level: 2, n: bi('小花（雕花）', 'Little flower (etched)'), src: ['flower-study'],
    method: bi('巧克力雕花：先倒白色底，再用酱瓶点巧克力，最后用拉花针拉', 'Chocolate etching: pour a white base, dot chocolate with the bottle, then draw with a pick'),
    target: bi('八个圆点往内收尖，中心保留一个小点', 'Eight round outer dots taper inward with a small central dot retained'),
    moves: DISC.concat([dotsMove(DOTS8.concat([[0, 0]]), 4.4, { r: 0.34 }),
      { tool: 'pick', dur: 7.2, pickW: 1.6, view: 'top', strokes: DOTS8.map(function (p, i) {
        var a = Math.atan2(p[1], p[0]), r0 = 0.6 + 0.02, r1 = 0.16, s = (i + 0.2) / 8, e = s + 0.55 / 8;
        return { a: s, b: e, P: [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]] };
      }),
        n: bi('拉成花瓣', 'Draw into petals'), cue: bi('换拉花针，从 12 点开始：针尖放在点的外侧，往中心拉，收细，提针，再到下一个', 'Switch to the pick, start at 12 o\'clock: tip on the outer side of the dot, pull toward the centre, taper, lift, then the next'),
        fail: bi('花瓣之间有刮痕', 'Scratches between petals'), fix: bi('每瓣拉完就提针再移动', 'Lift the pick after every petal before moving') }]) });

  /* ---------- 5. chocolate spiral flower (etching) ---------- */
  function spiral(turns, r0, r1, n) { var p = []; for (var i = 0; i <= n; i++) { var u = i / n, a = -Math.PI / 2 + u * turns * 2 * Math.PI, r = r0 + (r1 - r0) * u; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
  var DIAM = []; for (var di = 0; di < 8; di++) { var th = di * Math.PI / 8, ex = Math.cos(th) * 0.84, ey = Math.sin(th) * 0.84; DIAM.push(di % 2 ? [[-ex, -ey], [ex, ey]] : [[ex, ey], [-ex, -ey]]); }
  add({ id: 'art-choc-web', kind: 'etch', level: 2, n: bi('巧克力螺旋花', 'Chocolate spiral flower'), src: ['flower-study'],
    method: bi('巧克力雕花：白色底上挤螺旋，再用拉花针穿过中心', 'Chocolate etching: pipe a spiral on a white base, then draw a pick through the centre'),
    target: bi('四圈螺旋被八条相隔 22.5° 的直线拉弯', 'Four turns bent by eight distinct diameter passes spaced by 22.5 degrees'),
    moves: DISC.concat([{ tool: 'sauce', dur: 5, strokes: [{ a: 0.04, b: 0.96, P: spiral(4, 0.06, 0.78, 160) }], dotR: 0.085, view: 'top',
        n: bi('挤四圈螺旋', 'Pipe a four-turn spiral'), cue: bi('从中心开始，瓶嘴贴近，均匀地挤出四圈，不要断', 'From the centre, nozzle close, pipe four even turns without a break'),
        fail: bi('线条断断续续', 'The line breaks'), fix: bi('手稳、压力一样', 'Steady hand, even pressure') },
      { tool: 'pick', dur: 8, pickW: 0.7, view: 'top', strokes: DIAM.map(function (d, i) { var s = (i + 0.1) / 8, e = s + 0.6 / 8; return { a: s, b: e, P: d }; }),
        n: bi('穿过中心八次', 'Eight passes through the centre'), cue: bi('拉花针每次穿过中心，相邻两次相隔 22.5°，方向一来一回', 'Draw the pick through the centre each time, 22.5° apart, alternating direction'),
        fail: bi('八条线变成四条', 'Eight lines look like four'), fix: bi('每次只转 22.5°，不要转 45°', 'Turn 22.5° each time, not 45°') }]) });

  H.ArtPatterns = { h: { bi: bi, BASE: BASE, LOWER: LOWER, LIFTCUT: LIFTCUT, PUSH: PUSH, DISC: DISC, dotsMove: dotsMove, add: add }, list: P, byId: function (id) { for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }, ringPts: ringPts, spiral: spiral };
})();
