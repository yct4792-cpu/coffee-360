/* Coffee 360 V2.1 — the other 29 latte art lessons as pour timelines (same model and rules as art-patterns.js).
   Every number is a nominal teaching setting for the demonstration setup, tuned so the model reproduces the design.
   None is measured from a real pour or checked by a barista: every lesson stays 'pending' (尚待实杯验证).
   Lessons marked concept: true follow a technique we could not match to a professional demonstration; they say so. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var H = root.H360, AP = H.ArtPatterns, h = AP.h, bi = h.bi, BASE = h.BASE, LOWER = h.LOWER, LIFTCUT = h.LIFTCUT, PUSH = h.PUSH, DISC = h.DISC, dotsMove = h.dotsMove, add = h.add, ringPts = AP.ringPts;

  /* ---------- small builders ---------- */
  function HOLD(a, b, dur, o) {
    o = o || {};
    return { tool: 'jug', dur: dur, path: [a, b], gap: [o.g || 0.9, o.g || 0.9], flow: [o.q0 || 21, o.q1 || 19], tilt: [o.t0 == null ? 22 : o.t0, o.t1 == null ? 6 : o.t1], wig: o.wig, view: 'top', ease: o.ease,
      n: o.n || bi('稳住，让白色变大', 'Hold steady while the white grows'), cue: o.cue || bi('壶嘴贴近液面不动，白色在壶嘴前方慢慢变大，同时慢慢放平杯子', 'Keep the lip low and still; the white grows in front of the spout while you slowly level the cup'),
      fail: o.fail || bi('白色拉成长条', 'The white stretches into a band'), fix: o.fix || bi('壶嘴停在同一点', 'Keep the lip on one spot') };
  }
  function MOVE(a, b, dur, o) {
    o = o || {};
    return { tool: 'jug', lift: true, dur: dur || 0.45, path: [a, b], gap: [o.g0 || 1.0, o.g1 || 1.6], flow: 0, tilt: [o.t == null ? 8 : o.t, o.t == null ? 8 : o.t], view: 'top',
      n: o.n || bi('停流、移位', 'Stop and move'), cue: o.cue || bi('停流，把壶嘴移到下一个位置', 'Stop the flow and move the lip to the next spot'),
      fail: bi('移动时还在流', 'Still pouring while moving'), fix: bi('先停流，再移动', 'Stop first, then move') };
  }
  function DROP(at, o) {
    o = o || {};
    return { tool: 'jug', lift: true, dur: o.dur || 0.3, path: [at], gap: [o.g0 || 1.6, 0.9], flow: 0, tilt: [o.t == null ? 8 : o.t, o.t == null ? 8 : o.t], view: 'top',
      n: bi('降回液面', 'Lower again'), cue: o.cue || bi('壶嘴降回几乎贴着液面', 'Bring the lip back down almost onto the liquid'), fail: bi('从太高处开始', 'Starting too high'), fix: bi('先贴近再开流', 'Get close before you start the flow') };
  }
  function WIG(a, b, dur, amp, hz, o) {
    o = o || {};
    return { tool: 'jug', dur: dur, path: o.path || [a, b], gap: [o.g || 0.9, o.g1 || o.g || 1.0], flow: [o.q0 || 20, o.q1 || 17], tilt: [o.t0 == null ? 19 : o.t0, o.t1 == null ? 4 : o.t1], wig: { amp: amp, hz: hz, ramp: o.ramp || 0.3, taper: o.taper, axis: o.axis }, ease: 'lin', view: 'top',
      n: o.n || bi('边摆边退', 'Wiggle while moving back'), cue: o.cue || bi('壶嘴贴近，手指带动拉花缸左右小幅摆动，同时慢慢往你这边退', 'Lip low, rock the pitcher side to side with your fingers while drifting back toward you'),
      fail: o.fail || bi('叶片挤成一团', 'Leaves bunch into a blob'), fix: o.fix || bi('后退快一点，摆动稳定', 'Move back a little faster with a steady rhythm') };
  }
  function THIN(path, dur, o) {
    o = o || {};
    return { tool: 'jug', dur: dur, path: path, gap: [o.g || 2.2, o.g || 2.2], flow: [o.q || 8, o.q1 || o.q || 7], tilt: [0, 0], ease: 'lin', stopAt: o.stopAt, view: 'top',
      n: o.n || bi('细流画线', 'Draw a line with a thin stream'), cue: o.cue || bi('提高约 2 cm，用细流沿路线画过去', 'Lift about 2 cm and trace the route with a thin stream'),
      fail: bi('线太粗', 'The line is thick'), fix: bi('流再细一点、移动快一点', 'Thinner stream, move a little faster') };
  }
  function AWAY(at) { return { tool: 'jug', lift: true, dur: 0.5, path: [at, [at[0], at[1] + 0.12]], gap: [2.5, 8], flow: 0, tilt: [0, 0], view: 'top', n: bi('提走', 'Lift away'), cue: bi('停流，把拉花缸提开', 'Stop the flow and lift the pitcher away'), fail: bi('提起时滴一滴', 'A drip as you lift'), fix: bi('先把拉花缸立直再提', 'Tip the pitcher upright before lifting') }; }
  function strokes(list, w) { var n = list.length, gapF = w == null ? 0.62 : w; return list.map(function (P, i) { var a = (i + (1 - gapF) / 2) / n; return { a: a, b: a + gapF / n, P: P }; }); }
  function SAUCE(list, dur, o) {
    o = o || {};
    return { tool: 'sauce', dur: dur, strokes: strokes(list, o.w), dotR: o.r || 0.16, view: 'top', n: o.n || bi('挤巧克力酱', 'Pipe chocolate'), cue: o.cue,
      fail: o.fail || bi('酱线太粗', 'The sauce line is too thick'), fix: o.fix || bi('瓶嘴贴近，压力轻而均匀', 'Nozzle close, light even pressure') };
  }
  function PICK(list, dur, o) {
    o = o || {};
    return { tool: 'pick', dur: dur, strokes: strokes(list, o.w), pickW: o.pickW || 1, view: 'top', n: o.n || bi('用拉花针拉', 'Draw with the pick'), cue: o.cue,
      fail: o.fail || bi('拉出刮痕', 'Scratch marks'), fix: o.fix || bi('针尖只插进 2–3 mm，每一笔之后提起', 'Tip only 2–3 mm in, lift after each stroke') };
  }
  function DROPPER(pts, colours, dur, o) {
    o = o || {};
    return { tool: 'dropper', dur: dur, strokes: strokes(pts.map(function (p) { return [p, p]; }), 0.4), colours: colours, dotR: o.r || 0.2, view: 'top',
      n: o.n || bi('滴彩色奶泡', 'Drop tinted foam'), cue: o.cue || bi('用滴管把调了食用色素的奶泡一点一点滴上去', 'With a dropper, place drops of foam tinted with food colouring'),
      fail: bi('颜色晕开', 'Colour bleeds'), fix: bi('奶泡要稠，滴管贴近表面', 'Use thick foam and keep the dropper close') };
  }
  function SPOON(pts, rs, hs, dur, o) {
    o = o || {};
    return { tool: 'spoon', dur: dur, strokes: strokes(pts.map(function (p) { return [p, p]; }), 0.7), blobRs: rs, heights: hs, view: 'side',
      n: o.n, cue: o.cue, fail: o.fail || bi('奶泡塌下去', 'The foam slumps'), fix: o.fix || bi('打发更多空气，舀最上面最硬的奶泡', 'Stretch the milk longer and scoop the stiffest foam from the top') };
  }
  function line(a, b) { return [a, b]; }
  function circle(r, n, a0, c) { var p = []; c = c || [0, 0]; for (var i = 0; i <= n; i++) { var a = (a0 == null ? -Math.PI / 2 : a0) + i * 2 * Math.PI / n; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return p; }
  function tulip(n, w0, step, back, o) {
    /* n pushes. Each one starts just behind the near edge of the last and pushes forward into it */
    o = o || {};
    var mv = [], at = w0, t = 22, dt = (22 - 4) / n;
    for (var i = 1; i <= n; i++) {
      var to = [0, at - (i === 1 ? 0.16 : back)], nx = [0, at + step];
      var d = Math.max(0.42, (i === 1 ? 1.1 : 0.9) * Math.pow(0.86, i - 1) * (o.k || 1));
      var pp = PUSH([0, at], to, i, n, { t0: t, t1: t - dt, dur: d, q: o.q || 20, next: nx, rest: 0.3 });
      if (o.wig) pp[0].wig = { amp: o.wig, hz: 4, ramp: 0.15 };
      if (i < n) { mv = mv.concat(pp); mv.push(DROP(nx, { t: t - dt })); } else mv.push(pp[0]);
      at = nx[1]; t -= dt;
    }
    return { moves: mv, last: [0, at - back] };
  }

  /* ================= hearts ================= */
  add({ id: 'art-solid-heart', kind: 'free', level: 1, n: bi('实心心形（和尚头）', 'Solid heart (monk\'s head)'), src: ['clive-heart', 'prima-guide'],
    target: bi('一个平滑的圆形白头，没有刻意的波纹', 'Smooth filled heart with no deliberate ripple bands'),
    moves: [BASE(), LOWER([0, 0.08], { from: [0, 0.05] }), HOLD([0, 0.08], [0, 0.1], 3.0, { t0: 23, t1: 6 }),
      { tool: 'jug', dur: 0.45, path: [[0, 0.1], [0, -0.05]], gap: [0.9, 3.0], flow: [18, 5], tilt: [6, 6], stopAt: 0.7, view: 'top',
        n: bi('轻收不穿过', 'Lift without cutting through'), cue: bi('一边提高一边往前收约 0.7 cm 就停流，不要穿过白色', 'Lift while easing forward only about 0.7 cm, then stop; do not cross the white'),
        fail: bi('拉出一条线变成心形', 'A line forms and it turns into a heart'), fix: bi('提早停流', 'Stop the flow sooner') }, AWAY([0, -0.05])] });

  add({ id: 'art-inverted-heart', kind: 'free', level: 2, n: bi('反向心形', 'Inverted heart'), src: ['clive-heart'], concept: true,
    target: bi('拉线方向反过来，尖朝向你', 'Reverse the pull direction and finish with the point toward you'),
    moves: [BASE({ t0: 30, t1: 25 }), LOWER([0, -0.28], { from: [0, 0.05], t1: 21 }), HOLD([0, -0.28], [0, -0.26], 2.6, { t0: 21, t1: 6 }),
      MOVE([0, -0.26], [0, -0.82], 0.5, { g0: 1, g1: 3.2, t: 3, n: bi('停流，移到远端', 'Stop and move past the far side'), cue: bi('停流，把壶嘴提高约 3 cm，移到白色远端外面', 'Stop, lift about 3 cm and move past the far edge of the white') }),
      { tool: 'jug', dur: 0.8, path: [[0, -0.82], [0, 0.3]], gap: [3.2, 3.6], flow: [6, 4], tilt: [3, 0], stopAt: 0.85, ease: 'lin', view: 'top',
        n: bi('往你这边穿过', 'Cut back toward you'), cue: bi('细流从远端穿过白色中心，过了白色就停', 'With a thin stream, cut from the far side through the centre of the white toward you'),
        fail: bi('尖歪向一边', 'The point leans to one side'), fix: bi('沿中线直直地拉', 'Pull straight along the centre line') }, AWAY([0, 0.3])] });

  add({ id: 'art-onion-heart', kind: 'free', level: 3, n: bi('洋葱心（多层心）', 'Onion heart'), src: ['prima-guide'],
    target: bi('一圈圈套着的心形轮廓，中间有 crema 分开', 'Nested heart contours with visible crema separating them'),
    moves: [BASE(), LOWER([0, 0.08], { from: [0, 0.05] }),
      HOLD([0, 0.08], [0, 0.14], 3.0, { t0: 22, t1: 6, wig: { amp: 0.35, hz: 2, ramp: 0.4, axis: 'y' }, n: bi('前后小推', 'Small pushes to and fro'),
        cue: bi('壶嘴贴近，前后小幅推动（约 0.7 cm，每秒约 2 下），每推一下多一圈', 'Lip low, small pushes to and fro (about 0.7 cm, about twice a second); each push adds a ring'),
        fail: bi('圈很模糊', 'The rings blur'), fix: bi('推动要短而有节奏', 'Keep the pushes short and rhythmic') })].concat(LIFTCUT([0, 0.14], [0, -0.8])) });

  add({ id: 'art-ripple-heart', kind: 'free', level: 2, n: bi('波纹心', 'Ripple heart'), src: ['prima-guide', 'clive-mistakes'],
    target: bi('一边摆动一边倒，最后只留一个尖', 'Wiggle the lip while keeping a single tapered tip'),
    moves: [BASE(), LOWER([0, 0.08], { from: [0, 0.05] }),
      HOLD([0, 0.08], [0, 0.16], 2.8, { t0: 22, t1: 6, wig: { amp: 0.5, hz: 3, ramp: 0.4 }, n: bi('轻摆出波纹', 'Gentle wiggle for ripples'),
        cue: bi('壶嘴贴近，左右小摆（约 1 cm 宽），位置几乎不动', 'Lip low, a small side-to-side wiggle about 1 cm wide, hardly moving the spot'),
        fail: bi('摆得太大，变成叶子', 'Too wide: it becomes a rosetta'), fix: bi('像拉花缸里有一颗弹珠那样轻轻摇', 'Rock gently, like a marble rolling in the pitcher') })].concat(LIFTCUT([0, 0.16], [0, -0.8])) });

  add({ id: 'art-heart-stack', kind: 'free', level: 2, n: bi('叠心', 'Stacked hearts'), src: ['prima-guide'],
    target: bi('几颗分开的心叠成一串，每次倒之间有停顿', 'Distinct stacked heart shapes with a pause between deposits'),
    moves: [BASE({ t0: 30, t1: 26 }), LOWER([0, -0.38], { from: [0, 0.05], t1: 21 }),
      HOLD([0, -0.38], [0, -0.38], 1.2, { t0: 21, t1: 17, n: bi('第一颗', 'First circle') }), MOVE([0, -0.38], [0, 0.0], 0.45, { t: 17 }), DROP([0, 0.0], { t: 15 }),
      HOLD([0, 0.0], [0, 0.0], 1.0, { t0: 15, t1: 10, n: bi('第二颗', 'Second circle'), cue: bi('在第一颗靠你这边的后面倒第二颗', 'Pour the second just behind the first, on your side') }), MOVE([0, 0.0], [0, 0.34], 0.45, { t: 9 }), DROP([0, 0.34], { t: 8 }),
      HOLD([0, 0.34], [0, 0.34], 0.85, { t0: 8, t1: 4, q0: 18, q1: 16, n: bi('第三颗', 'Third circle') })].concat(LIFTCUT([0, 0.34], [0, -0.82])) });

  /* ================= tulips ================= */
  function tulipLesson(id, n, name, level, w0, step, back, o) {
    o = o || {};
    var T = tulip(n, w0, step, back, o);
    add({ id: id, kind: 'free', level: level, n: name, src: ['prima-guide', 'clive-mistakes'], target: o.target, concept: o.concept,
      moves: [BASE({ dur: o.base || 5.0 }), LOWER([0, w0], { from: [0, 0.05], dur: 1.0 })].concat(T.moves).concat(LIFTCUT(T.last, [0, -0.72], { g0: 0.9, q0: 17, d2: 0.6 })) });
  }
  tulipLesson('art-tulip-5', 5, bi('五层郁金香', '5-layer tulip'), 3, -0.22, 0.13, 0.1, { base: 4.6, k: 0.85, target: bi('五次推，留出最后穿过的空间', 'Five pushes spaced to leave room for the final cut') });
  tulipLesson('art-tulip-7', 7, bi('七层郁金香', '7-layer tulip'), 4, -0.3, 0.1, 0.07, { base: 4.4, k: 0.72, q: 19, target: bi('七条层的分界在手机上也看得清', 'Seven distinct tier boundaries even on a phone') });
  tulipLesson('art-wave-tulip', 4, bi('波浪郁金香', 'Wave tulip'), 4, -0.22, 0.15, 0.12, { base: 4.8, k: 0.95, wig: 0.35, target: bi('每层边缘摆出波浪，层与层不黏在一起', 'Oscillate along each layer edge without merging adjacent layers') });

  add({ id: 'art-wing-tulip', kind: 'free', level: 4, n: bi('翅膀郁金香', 'Wing tulip'), src: ['prima-guide'],
    target: bi('先做出包住外圈的翅膀，再在中间倒', 'Make the outer wrapping wing first and then deposit the centre'),
    moves: [BASE({ dur: 4.8 }), LOWER([0, -0.12], { from: [0, 0.05] }),
      WIG([0, -0.12], [0, 0.12], 2.4, 1.6, 3.2, { t0: 22, t1: 14, n: bi('摆出翅膀', 'Wiggle the wings'), cue: bi('摆动比叶子宽（约 3 cm），后退距离很短，翅膀会包住后面的层', 'Wider than a rosetta (about 3 cm) with very little backward travel; the wings will wrap the later layers') }),
      MOVE([0, 0.12], [0, 0.18], 0.35, { t: 13 }), DROP([0, 0.18], { t: 12 })]
      .concat(PUSH([0, 0.18], [0, 0.06], 1, 2, { t0: 12, t1: 8, dur: 0.8, next: [0, 0.34] })).concat([DROP([0, 0.34], { t: 8 })])
      .concat(PUSH([0, 0.34], [0, 0.26], 2, 2, { t0: 8, t1: 4, dur: 0.6, q: 17 }).slice(0, 1)).concat(LIFTCUT([0, 0.26], [0, -0.72], { q0: 17, d2: 0.6 })) });

  add({ id: 'art-inverted-tulip', kind: 'free', level: 4, n: bi('反向郁金香', 'Inverted tulip'), src: ['prima-guide'], concept: true,
    target: bi('叠层的顺序和收尾方向都反过来', 'Reverse both the stacking order and the finishing direction'),
    moves: [BASE({ dur: 5.2 }), LOWER([0, 0.4], { from: [0, 0.05], t1: 20 }),
      HOLD([0, 0.4], [0, 0.4], 0.5, { t0: 20, t1: 17, n: bi('第一层靠近你', 'First layer near you') }), MOVE([0, 0.4], [0, 0.04], 0.45, { t: 16 }), DROP([0, 0.04], { t: 15 }),
      HOLD([0, 0.04], [0, 0.04], 0.45, { t0: 15, t1: 11, n: bi('第二层往远端', 'Second layer further away') }), MOVE([0, 0.04], [0, -0.32], 0.45, { t: 10 }), DROP([0, -0.32], { t: 9 }),
      HOLD([0, -0.32], [0, -0.32], 0.4, { t0: 9, t1: 5, q0: 18, q1: 16, n: bi('第三层最远', 'Third layer furthest away') }),
      MOVE([0, -0.32], [0, -0.84], 0.45, { g0: 1, g1: 3.2, t: 3, n: bi('移到远端', 'Move past the far side') }),
      { tool: 'jug', dur: 0.9, path: [[0, -0.84], [0, 0.62]], gap: [3.2, 3.4], flow: [6, 4], tilt: [2, 0], stopAt: 0.9, ease: 'lin', view: 'top',
        n: bi('往你这边穿过', 'Cut back toward you'), cue: bi('细流从远端一直穿到靠你这边', 'With a thin stream, cut from the far side all the way toward you'), fail: bi('线歪了', 'The line wanders'), fix: bi('沿中线直拉', 'Keep to the centre line') }, AWAY([0, 0.62])] });

  add({ id: 'art-lotus', kind: 'free', level: 5, n: bi('莲花', 'Lotus'), src: ['prima-guide'], concept: true,
    target: bi('外圈花瓣围着中间一个较高的花苞，之间有缝', 'Outer petals frame a taller central bud with clear gaps'),
    moves: [BASE({ dur: 4.6 }), LOWER([0, -0.1], { from: [0, 0.05] }),
      WIG([0, -0.1], [0, 0.04], 1.9, 1.7, 3, { t0: 22, t1: 15, n: bi('第一圈花瓣', 'First petals'), cue: bi('很宽的摆动（约 3.4 cm），几乎不后退', 'A very wide wiggle (about 3.4 cm), hardly moving back') }),
      MOVE([0, 0.04], [0, 0.12], 0.35, { t: 14 }), DROP([0, 0.12], { t: 13 }),
      WIG([0, 0.12], [0, 0.22], 1.5, 1.0, 3.5, { t0: 13, t1: 8, n: bi('第二圈花瓣', 'Second petals'), cue: bi('窄一点的摆动（约 2 cm）', 'A narrower wiggle, about 2 cm') }),
      MOVE([0, 0.22], [0, 0.34], 0.35, { t: 7 }), DROP([0, 0.34], { t: 6 }),
      HOLD([0, 0.34], [0, 0.32], 0.8, { t0: 6, t1: 3, q0: 17, q1: 15, n: bi('中间花苞', 'Central bud') })].concat(LIFTCUT([0, 0.32], [0, -0.05], { q0: 15, d2: 0.45 })) });

  add({ id: 'art-tulip-wings', kind: 'free', level: 5, n: bi('郁金香加叶子', 'Tulip with leaves'), src: ['prima-guide'], concept: true,
    target: bi('两片分开的叶子夹着中间的郁金香', 'Two separate leaf strokes flank a central stack'),
    moves: [BASE({ dur: 4.6 }), LOWER([-0.42, -0.1], { from: [0, 0.05] }),
      WIG([-0.42, -0.1], [-0.4, 0.3], 1.3, 0.38, 4.5, { t0: 22, t1: 17, taper: 0.5, n: bi('左边的叶子', 'Left leaf') }),
      THIN([[-0.4, 0.3], [-0.44, -0.4]], 0.45, { g: 2.6, q: 6, stopAt: 0.9, n: bi('左叶收尾', 'Cut the left leaf') }),
      MOVE([-0.44, -0.4], [0.42, -0.1], 0.5, { g0: 2.6, g1: 1.6, t: 17 }), DROP([0.42, -0.1], { t: 17 }),
      WIG([0.42, -0.1], [0.4, 0.3], 1.3, 0.38, 4.5, { t0: 17, t1: 12, taper: 0.5, n: bi('右边的叶子', 'Right leaf') }),
      THIN([[0.4, 0.3], [0.44, -0.4]], 0.45, { g: 2.6, q: 6, stopAt: 0.9, n: bi('右叶收尾', 'Cut the right leaf') }),
      MOVE([0.44, -0.4], [0, 0.0], 0.5, { g0: 2.6, g1: 1.6, t: 12 }), DROP([0, 0.0], { t: 12 })]
      .concat(PUSH([0, 0.0], [0, -0.12], 1, 2, { t0: 12, t1: 8, dur: 0.7, next: [0, 0.2] })).concat([DROP([0, 0.2], { t: 8 })])
      .concat(PUSH([0, 0.2], [0, 0.12], 2, 2, { t0: 8, t1: 4, dur: 0.55, q: 16 }).slice(0, 1)).concat(LIFTCUT([0, 0.12], [0, -0.6], { q0: 16, d2: 0.5 })) });

  /* ================= rosettas ================= */
  add({ id: 'art-slowsetta', kind: 'free', level: 4, n: bi('慢摇叶子（Slowsetta）', 'Slowsetta'), src: ['prima-guide'],
    target: bi('摆得更慢，叶片更少更宽', 'Slower oscillation gives fewer wider leaves than Rosetta'),
    moves: [BASE(), LOWER([0, -0.12], { from: [0, 0.05] }),
      WIG([0, -0.12], [0, -0.12], 1.2, 1.0, 1.6, { t0: 23, t1: 18, n: bi('原地慢摆', 'Slow wiggle in place'), cue: bi('每秒只摆约 1.6 下，每一下都让波纹往前推开', 'Only about 1.6 swings a second; let each one push a wave forward') }),
      WIG([0, -0.12], [0, 0.5], 3.0, 1.2, 1.6, { q0: 18, q1: 15, t0: 18, t1: 3, taper: 0.5, n: bi('慢摆后退', 'Slow wiggle while moving back') })].concat(LIFTCUT([0, 0.52], [0, -0.82], { d2: 0.8 })) });

  add({ id: 'art-feather', kind: 'free', level: 4, n: bi('羽毛', 'Feather'), src: ['prima-guide'], concept: true,
    target: bi('细长、不对称的羽枝长在一条弯的羽轴上', 'Slender asymmetric fronds on a curving spine'),
    moves: [BASE(), LOWER([0.1, -0.2], { from: [0, 0.05] }),
      WIG(null, null, 3.6, 0.7, 4.5, { path: [[0.1, -0.2], [0.18, 0.05], [0.12, 0.3], [-0.02, 0.5]], t0: 23, t1: 4, taper: 0.4, n: bi('沿弯线细摆', 'Fine wiggle along a curve'), cue: bi('窄而快的摆动（约 1.4 cm，每秒约 4.5 下），后退时画一条弯线', 'A narrow, quick wiggle (about 1.4 cm, about 4.5 a second) while drifting back along a curve') }),
      THIN([[-0.02, 0.5], [0.12, 0.3], [0.18, 0.05], [0.12, -0.35], [0.0, -0.62]], 0.9, { g: 3.0, q: 6, stopAt: 0.92, n: bi('沿羽轴收尾', 'Cut along the spine') }), AWAY([0, -0.62])] });

  add({ id: 'art-reverse-rosetta', kind: 'free', level: 4, n: bi('反向叶子', 'Reverse rosetta'), src: ['prima-guide'], concept: true,
    target: bi('茎的方向和摆动前进方向一起反过来', 'Reverse the stem direction and oscillation travel together'),
    moves: [BASE(), LOWER([0, 0.42], { from: [0, 0.05], t1: 20 }),
      WIG([0, 0.42], [0, -0.28], 3.2, 1.1, 3, { t0: 20, t1: 4, taper: 0.5, n: bi('边摆边往前', 'Wiggle while moving forward'), cue: bi('从靠你这边开始，一边摆一边往远端前进', 'Start near you and wiggle while moving toward the far side') }),
      MOVE([0, -0.28], [0, -0.8], 0.4, { g0: 1, g1: 3.2, t: 3 }),
      { tool: 'jug', dur: 0.85, path: [[0, -0.8], [0, 0.78]], gap: [3.2, 3.2], flow: [6, 5], tilt: [2, 0], stopAt: 0.9, ease: 'lin', view: 'top', n: bi('往你这边收尾', 'Cut back toward you'), cue: bi('细流从远端沿中线拉回来', 'Pull a thin stream back along the centre line from the far side'), fail: bi('茎歪', 'Crooked stem'), fix: bi('沿中线拉', 'Follow the centre line') }, AWAY([0, 0.78])] });

  add({ id: 'art-rosetta-heart', kind: 'free', level: 4, n: bi('叶子加心', 'Rosetta with heart'), src: ['prima-guide'],
    target: bi('叶子上面有一个分开的心形', 'Preserve a distinct heart cap above separated leaves'),
    moves: [BASE({ dur: 4.8 }), LOWER([0, -0.2], { from: [0, 0.05] }),
      WIG([0, -0.2], [0, 0.3], 2.8, 1.15, 3, { t0: 22, t1: 8, taper: 0.5 }), MOVE([0, 0.3], [0, 0.42], 0.4, { t: 7, n: bi('停一下', 'Pause'), cue: bi('停流，往你这边移一点', 'Stop the flow and move a little toward you') }), DROP([0, 0.42], { t: 6 }),
      HOLD([0, 0.42], [0, 0.4], 0.9, { t0: 6, t1: 3, q0: 18, q1: 16, n: bi('倒一个小心', 'Pour a small heart') })].concat(LIFTCUT([0, 0.4], [0, -0.82], { q0: 16, d2: 0.8 })) });

  add({ id: 'art-twin-rosetta', kind: 'free', level: 4, n: bi('双叶子', 'Twin rosettas'), src: ['prima-guide'], concept: true,
    target: bi('两条独立的茎，中间没有意外的接缝', 'Two independent spines with no unintended seam between them'),
    moves: [BASE({ dur: 4.6 }), LOWER([-0.3, -0.2], { from: [0, 0.05] }),
      WIG([-0.3, -0.2], [-0.3, 0.38], 2.2, 0.6, 4, { t0: 22, t1: 15, taper: 0.5, n: bi('左边叶子', 'Left rosetta') }),
      THIN([[-0.3, 0.38], [-0.3, -0.6]], 0.55, { g: 2.8, q: 6, stopAt: 0.9, n: bi('左边收尾', 'Cut the left one') }),
      MOVE([-0.3, -0.6], [0.3, -0.2], 0.55, { g0: 2.8, g1: 1.6, t: 15 }), DROP([0.3, -0.2], { t: 15 }),
      WIG([0.3, -0.2], [0.3, 0.38], 2.2, 0.6, 4, { t0: 15, t1: 6, taper: 0.5, n: bi('右边叶子', 'Right rosetta') }),
      THIN([[0.3, 0.38], [0.3, -0.6]], 0.55, { g: 2.8, q: 6, stopAt: 0.9, n: bi('右边收尾', 'Cut the right one') }), AWAY([0.3, -0.6])] });

  add({ id: 'art-tulip-rosetta', kind: 'free', level: 5, n: bi('叶子加郁金香', 'Rosetta with tulip'), src: ['prima-guide'],
    target: bi('叶子的纹路和中间郁金香的推都看得清', 'Keep both the rosetta texture and the central tulip pushes readable'),
    moves: [BASE({ dur: 4.6 }), LOWER([0, -0.28], { from: [0, 0.05] }),
      WIG([0, -0.28], [0, 0.08], 2.2, 1.1, 3, { t0: 22, t1: 12, taper: 0.55 }), MOVE([0, 0.08], [0, 0.2], 0.35, { t: 11 }), DROP([0, 0.2], { t: 10 })]
      .concat(PUSH([0, 0.2], [0, 0.1], 1, 2, { t0: 10, t1: 7, dur: 0.7, next: [0, 0.36] })).concat([DROP([0, 0.36], { t: 7 })])
      .concat(PUSH([0, 0.36], [0, 0.3], 2, 2, { t0: 7, t1: 3, dur: 0.55, q: 16 }).slice(0, 1)).concat(LIFTCUT([0, 0.3], [0, -0.84], { q0: 16, d2: 0.8 })) });

  /* ================= swans and phoenix ================= */
  function swanMoves(s, o) {
    /* s = +1 swan facing right (wing on the left), -1 mirrored */
    o = o || {};
    var x = function (v) { return v * s; };
    return [
      WIG(null, null, o.wd || 2.8, o.amp || 0.75, 4, { path: [[x(-0.22), -0.25], [x(-0.3), 0.05], [x(-0.18), 0.32]], t0: o.t0 || 22, t1: o.t1 || 10, taper: 0.5, n: bi('摆出翅膀', 'Wiggle the wing'), cue: bi('在一侧摆出叶子当翅膀，后退时稍微往外弯', 'Wiggle a rosetta on one side for the wing, curving slightly outward as you move back') }),
      THIN([[x(-0.18), 0.32], [x(-0.22), -0.08], [x(-0.24), -0.42]], 0.45, { g: 2.8, q: 6, stopAt: 0.88, n: bi('翅膀收尾', 'Cut through the wing') }),
      MOVE([x(-0.24), -0.42], [x(0.05), 0.45], 0.5, { g0: 2.8, g1: 2.2, t: 6 }),
      THIN([[x(0.05), 0.45], [x(0.24), 0.22], [x(0.2), -0.08], [x(0.08), -0.32]], 1.1, { g: 1.3, q: 9, n: bi('画脖子', 'Draw the neck'), cue: bi('细流从翅膀下方开始，沿弧线往远端画出脖子', 'With a thin stream, start below the wing and draw the neck in an arc toward the far side') }),
      HOLD([x(0.08), -0.32], [x(0.08), -0.33], 0.7, { g: 0.9, q0: 14, q1: 12, t0: 0, t1: 0, n: bi('点出头', 'Dot the head'), cue: bi('在脖子尽头降低一下，多倒一点做出头', 'At the end of the neck, dip a little and pour a touch more for the head') }),
      THIN([[x(0.08), -0.33], [x(0.0), -0.4]], 0.2, { g: 2.6, q: 5, stopAt: 0.7, n: bi('拉出嘴', 'Flick the beak') })];
  }
  add({ id: 'art-swan', kind: 'free', level: 5, n: bi('天鹅', 'Swan'), src: ['prima-guide'], concept: true,
    target: bi('一边羽毛翅膀，一条连续弯的脖子和小嘴', 'One feathered wing and a continuous curved neck with small beak'),
    moves: [BASE({ dur: 5 }), LOWER([-0.22, -0.25], { from: [0, 0.05] })].concat(swanMoves(1)).concat([AWAY([0, -0.4])]) });
  add({ id: 'art-double-swan', kind: 'free', level: 5, n: bi('双天鹅', 'Double swan'), src: ['prima-guide'], concept: true,
    target: bi('两个分开的头和脖子，面对面', 'Two distinct heads and separate necks facing inward'),
    moves: [BASE({ dur: 4.4 }), LOWER([-0.22, -0.25], { from: [0, 0.05] })].concat(swanMoves(1, { wd: 2.0, amp: 0.55, t1: 14 }))
      .concat([MOVE([0, -0.4], [0.22, -0.25], 0.5, { g0: 2.6, g1: 1.2, t: 12 }), DROP([0.22, -0.25], { t: 12 })]).concat(swanMoves(-1, { wd: 2.0, amp: 0.55, t0: 12, t1: 4 })).concat([AWAY([0, -0.4])]) });
  add({ id: 'art-phoenix', kind: 'free', level: 5, n: bi('凤凰', 'Phoenix'), src: ['prima-guide'], concept: true,
    target: bi('身体清楚，翅膀往上展开，尾巴分开拖在后面', 'Clear body with rising wings and a separate trailing tail'),
    moves: [BASE({ dur: 4.6 }), LOWER([-0.32, -0.05], { from: [0, 0.05] }),
      WIG(null, null, 1.6, 0.5, 4, { path: [[-0.32, -0.05], [-0.42, -0.35]], t0: 22, t1: 17, taper: 0.5, n: bi('左翅膀', 'Left wing'), cue: bi('在左边摆动，同时往远端斜着往上走', 'Wiggle on the left while travelling up and outward toward the far side') }),
      MOVE([-0.42, -0.35], [0.32, -0.05], 0.5, { t: 17 }), DROP([0.32, -0.05], { t: 17 }),
      WIG(null, null, 1.6, 0.5, 4, { path: [[0.32, -0.05], [0.42, -0.35]], t0: 17, t1: 12, taper: 0.5, n: bi('右翅膀', 'Right wing') }),
      MOVE([0.42, -0.35], [0, 0.05], 0.5, { t: 12 }), DROP([0, 0.05], { t: 12 }),
      HOLD([0, 0.05], [0, 0.0], 1.0, { t0: 12, t1: 6, n: bi('身体', 'Body') }),
      THIN([[0, 0.05], [0.06, 0.3], [-0.04, 0.5], [0.04, 0.66]], 0.9, { g: 2.0, q: 7, n: bi('拖出尾巴', 'Trail the tail'), cue: bi('细流从身体往你这边拖出一条弯弯的尾巴', 'Trail a thin, wavy tail from the body toward you') }),
      MOVE([0.04, 0.66], [0, 0.02], 0.45, { g0: 2, g1: 2.6, t: 0 }),
      THIN([[0, 0.02], [0, -0.42]], 0.4, { g: 2.6, q: 6, stopAt: 0.85, n: bi('点出头', 'Draw the head and neck') }), AWAY([0, -0.42])] });

  /* ================= etching ================= */
  var ETCH = ['flower-study'];
  function rays(n, r0, r1, a0, alt) { var out = []; for (var i = 0; i < n; i++) { var a = (a0 == null ? -Math.PI / 2 : a0) + i * 2 * Math.PI / n, rr = alt && i % 2 ? alt : r1; out.push([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * rr, Math.sin(a) * rr]]); } return out; }
  add({ id: 'art-etch-web', kind: 'etch', level: 2, n: bi('蜘蛛网（雕花）', 'Spider web (etched)'), src: ETCH,
    target: bi('穿过同心圆来回拉放射线，边缘成扇贝形', 'Pull alternating radial strokes through rings leaving scalloped edges'),
    moves: DISC.concat([SAUCE([circle(0.22, 60), circle(0.44, 80), circle(0.66, 100)], 6, { r: 0.12, w: 0.8, n: bi('挤三个圆圈', 'Pipe three rings'), cue: bi('从里到外挤三个同心圆', 'Pipe three rings from the inside out') }),
      PICK(rays(8, 0.08, 0.8).map(function (p, i) { return i % 2 ? [p[1], p[0]] : p; }), 7, { pickW: 0.8, n: bi('来回拉放射线', 'Radial strokes in and out'), cue: bi('从中心往外拉一条，下一条从外往中心拉，一共 8 条', 'Draw one stroke outward, the next inward, eight in all') })]) });
  add({ id: 'art-etch-star', kind: 'etch', level: 2, n: bi('星星（雕花）', 'Star (etched)'), src: ETCH, concept: true,
    target: bi('五个长尖和五个往内的凹交替', 'Alternate five long tips with five inward valleys'),
    moves: DISC.concat([SAUCE([circle(0.45, 90)], 3.5, { r: 0.13, w: 0.9, n: bi('挤一个圆圈', 'Pipe one ring') }),
      PICK(rays(5, 0.3, 0.86).concat(rays(5, 0.72, 0.3, -Math.PI / 2 + Math.PI / 5)), 7, { pickW: 0.9, n: bi('拉出尖和凹', 'Draw tips and valleys'), cue: bi('先往外拉 5 个尖，再在两尖之间往内推 5 次', 'Pull five tips outward, then push inward five times between them') })]) });
  add({ id: 'art-etch-heart-chain', kind: 'etch', level: 2, n: bi('心形串（雕花）', 'Chain of hearts (etched)'), src: ETCH,
    target: bi('一笔不断地穿过一圈点，每个点被拉成心', 'One continuous directed sweep through a ring of dots pinches each heart'),
    moves: DISC.concat([dotsMove(ringPts(10, 0.58), 4.6, { r: 0.26, n: bi('挤一圈点', 'Pipe a ring of dots') }),
      { tool: 'pick', dur: 5, pickW: 0.7, view: 'top', strokes: [{ a: 0.04, b: 0.96, P: circle(0.58, 120) }], n: bi('一笔绕圈', 'One sweep round'), cue: bi('针尖放在一个点上，不提起，绕一整圈穿过每个点的中心', 'Put the tip in one dot and, without lifting, sweep one full circle through the centre of every dot'),
        fail: bi('心的方向不一样', 'The hearts point different ways'), fix: bi('一直往同一个方向绕', 'Keep going round in one direction') }]) });
  add({ id: 'art-etch-sun', kind: 'etch', level: 2, n: bi('太阳（雕花）', 'Sun (etched)'), src: ETCH, concept: true,
    target: bi('十二条收尖的光芒，长短交替', 'Twelve tapered rays with alternating length'),
    moves: DISC.concat([SAUCE([circle(0.18, 50), circle(0.3, 70)], 3.5, { r: 0.13, w: 0.85, n: bi('挤中心的圆', 'Pipe the centre rings') }),
      PICK(rays(12, 0.12, 0.84, null, 0.62), 8, { pickW: 0.8, n: bi('拉出光芒', 'Draw out the rays'), cue: bi('从中心往外拉 12 条，长短交替', 'Draw 12 rays outward from the centre, long and short in turn') })]) });
  var FACE = [BASE({ t0: 28, t1: 25 }), LOWER([0, 0.22], { from: [0, 0.05], t1: 18 }), HOLD([0, 0.22], [0, 0.24], 3.0, { t0: 18, t1: 0, n: bi('倒出圆脸', 'Pour a round face'), cue: bi('贴近中心稳定地倒出一个大圆', 'Pour steadily, low at the centre, for one large round face') })];
  add({ id: 'art-etch-bear', kind: 'etch', level: 2, n: bi('小熊（雕花）', 'Bear face (etched)'), src: ETCH, concept: true, mixed: true,
    target: bi('两只圆耳朵和清楚的巧克力五官，在平的奶泡上', 'Two round ears and readable chocolate facial marks on flat foam'),
    moves: FACE.concat([MOVE([0, 0.24], [-0.46, -0.5], 0.5, { t: 0 }), DROP([-0.46, -0.5], { t: 0 }), HOLD([-0.46, -0.5], [-0.46, -0.5], 0.8, { t0: 0, t1: 0, q0: 16, q1: 14, n: bi('左耳', 'Left ear') }),
      MOVE([-0.46, -0.5], [0.46, -0.5], 0.5, { t: 0 }), DROP([0.46, -0.5], { t: 0 }), HOLD([0.46, -0.5], [0.46, -0.5], 0.8, { t0: 0, t1: 0, q0: 16, q1: 14, n: bi('右耳', 'Right ear') }), AWAY([0.46, -0.5]),
      SAUCE([[[-0.2, -0.12], [-0.2, -0.12]], [[0.2, -0.12], [0.2, -0.12]], [[0, 0.08], [0, 0.08]], [[-0.13, 0.24], [0, 0.3], [0.13, 0.24]]], 4, { r: 0.12, w: 0.5, n: bi('点五官', 'Dot the face'), cue: bi('酱瓶点两只眼睛、一个鼻子，再画一个小小的嘴', 'With the sauce, dot two eyes and a nose, then draw a small mouth') })]) });
  add({ id: 'art-etch-cat', kind: 'etch', level: 3, n: bi('小猫（雕花）', 'Cat face (etched)'), src: ETCH, concept: true, mixed: true,
    target: bi('尖耳朵和分开的胡子，每笔之间提针', 'Pointed ears and separate whiskers with the pick raised between marks'),
    moves: FACE.concat([AWAY([0, 0.24]),
      PICK([[[-0.36, -0.34], [-0.5, -0.66]], [[0.36, -0.34], [0.5, -0.66]]], 2.4, { pickW: 1.6, w: 0.5, n: bi('拉出尖耳朵', 'Pull out pointed ears'), cue: bi('拉花针从脸的上方两侧往外斜拉，把白色拉成两个尖', 'Drag the pick outward from the top two sides of the face to pull the white into two points') }),
      SAUCE([[[-0.18, -0.1], [-0.18, -0.1]], [[0.18, -0.1], [0.18, -0.1]], [[0, 0.06], [0, 0.06]],
        [[-0.1, 0.1], [-0.42, 0.04]], [[-0.1, 0.15], [-0.42, 0.2]], [[0.1, 0.1], [0.42, 0.04]], [[0.1, 0.15], [0.42, 0.2]]], 5, { r: 0.07, w: 0.55, n: bi('点眼鼻、画胡子', 'Eyes, nose and whiskers'), cue: bi('点眼睛和鼻子，每条胡子单独画，画完一条就提起', 'Dot the eyes and nose; draw each whisker separately, lifting after each one') })]) });

  /* ================= coloured foam ================= */
  add({ id: 'art-colour', kind: 'colour', level: 2, n: bi('彩色拉花', 'Colour art'), src: ETCH, concept: true,
    target: bi('白色心形旁边几点食用色素，花瓣一片一片分开', 'Small food-colour accents beside a white heart with isolated petals'),
    moves: [BASE(), LOWER([0, 0.08], { from: [0, 0.05] }), HOLD([0, 0.08], [0, 0.1], 2.0, { t0: 22, t1: 6 })].concat(LIFTCUT([0, 0.1], [0, -0.55]))
      .concat([DROPPER(ringPts(8, 0.7, -Math.PI / 2 + Math.PI / 8), ['pink', 'green'], 4.5, { r: 0.36 }),
        PICK(ringPts(8, 0.7, -Math.PI / 2 + Math.PI / 8).map(function (p) { var a = Math.atan2(p[1], p[0]); return [[Math.cos(a) * 0.8, Math.sin(a) * 0.8], [Math.cos(a) * 0.6, Math.sin(a) * 0.6]]; }), 5, { pickW: 1.1, w: 0.5, n: bi('拉成花瓣', 'Pull into petals'), cue: bi('每一点从外往内短拉一下，拉完就提针', 'Pull each drop a little inward and lift after each') })]) });

  /* ================= 3D foam ================= */
  add({ id: 'art-3d-bear', kind: 'sculpt', level: 3, n: bi('立体奶泡小熊', '3D foam bear'), src: ETCH, concept: true,
    target: bi('鼻口、耳朵和头立起来，侧面看有高度和影子', 'Raised muzzle ears and head should show side-view parallax and cast contact shadows'),
    moves: [BASE({ dur: 5.5 }), LOWER([0, 0.05], { from: [0, 0.05], t1: 16 }), HOLD([0, 0.05], [0, 0.08], 3.0, { t0: 16, t1: 0, n: bi('倒到快满', 'Fill nearly to the top') }), AWAY([0, 0.08]),
      SPOON([[0, 0.02]], [0.42], [1.6], 4, { n: bi('堆出头', 'Spoon the head'), cue: bi('舀拉花缸最上面最硬的奶泡，在中间堆成圆顶，高出液面约 1.5 cm', 'Scoop the stiffest foam from the top of the pitcher and pile a dome in the middle, about 1.5 cm high') }),
      SPOON([[-0.36, -0.34], [0.36, -0.34], [0, 0.2]], [0.15, 0.15, 0.17], [1.9, 1.9, 1.95], 4, { n: bi('耳朵和鼻口', 'Ears and muzzle'), cue: bi('再舀两小团当耳朵，一小团放在脸下方当鼻口', 'Two small scoops for the ears and one low on the face for the muzzle') }),
      SAUCE([[[-0.15, -0.06], [-0.15, -0.06]], [[0.15, -0.06], [0.15, -0.06]], [[0, 0.17], [0, 0.17]]], 2.5, { r: 0.07, w: 0.4, n: bi('点脸', 'Dot the face'), cue: bi('用巧克力酱轻轻点眼睛和鼻子', 'Lightly dot the eyes and nose with chocolate') })] });
})();
