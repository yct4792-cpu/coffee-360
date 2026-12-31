/* Coffee 360 — coffees of the world, part 2 (8 items), built with the drink builder from c-drinks.js (H.DK):
   irish-coffee, dalgona, cafe-de-olla, egg-coffee, yuanyang, ipoh-white-coffee, cafe-cubano, greek-frappe.
   Shared props for this file (stove, whisking bowl, balloon whisk, hand frother, wok...) are defined below. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd, ease = H.ease;
  var DK = H.DK, D = DK.D, X = DK.X, cafTxt = DK.cafTxt, mlTxt = DK.mlTxt, topTex = DK.topTex, lay = DK.lay, stp = DK.stp,
    frame = DK.frame, counter = DK.counter, L_TOTAL = DK.L_TOTAL, L_CAF = DK.L_CAF, prog1 = DK.prog1;
  var PI = Math.PI;

  /* ---------- extra vessels (read by D.vessel through the shared VS table) ---------- */
  DK.VS.olla = { in: [[0.4, 0.14], [0.62, 0.36], [0.7, 0.58], [0.6, 0.9], [0.62, 1.0]], th: 0.09, clay: true, ml: 1000, cm: 16 };
  DK.VS.cubcup = { in: [[0.22, 0.13], [0.3, 0.3], [0.36, 0.56], [0.38, 0.66]], th: 0.06, handle: [0.6, 0.13, 0.035], saucer: 0.7, ml: 60, cm: 5 };
  DK.VS.frappe = { in: [[0.36, 0.3], [0.42, 1.4], [0.5, 2.45]], th: 0.04, glass: true, ml: 330, cm: 17 };

  /* ---------- small shared helpers ---------- */
  function stepIs(S, s, f0, f1) { return S.step === s && S.f >= (f0 || 0) && S.f <= (f1 == null ? 1 : f1); }
  function stepK(S, s, f0, f1) { return prog1([s, f0, f1], S); }
  function camFor(x0, x1, y0, y1, z, dir) { return frame(x0, x1, y0, y1, z, dir); }
  function lensCam(lp) { return frame(lp[0] - 0.72, lp[0] + 0.72, lp[1] - 0.78, lp[1] + 0.7, lp[2], [0.12, 0.12, 1]); }

  /* a gas ring: heat(S) 0..1 sets the flame. Returns {g, top} (top = y where a pot sits) */
  function stove(K, pos, heat) {
    var M = K.m, g = K.group(pos), iron = M.iron(), i;
    K.box(1.55, 0.18, 1.35, M.metal('#2b2e33', { roughness: 0.45 }), [0, 0.09, 0], { p: g, r: 0.06 });
    K.box(1.45, 0.02, 1.25, M.black(), [0, 0.185, 0], { p: g, r: 0.01 });
    K.cyl(0.3, 0.33, 0.06, M.metal('#3a3d42'), [0, 0.22, 0], { p: g });
    K.cyl(0.22, 0.22, 0.04, M.metal('#6a6e75'), [0, 0.26, 0], { p: g, seg: 24 });
    for (i = 0; i < 4; i++) {
      var a = i * PI / 2 + PI / 4;
      K.rod([Math.cos(a) * 0.16, 0.33, Math.sin(a) * 0.16], [Math.cos(a) * 0.6, 0.33, Math.sin(a) * 0.6], 0.025, iron, { p: g });
      K.rod([Math.cos(a) * 0.6, 0.19, Math.sin(a) * 0.6], [Math.cos(a) * 0.6, 0.34, Math.sin(a) * 0.6], 0.025, iron, { p: g });
    }
    K.torus(0.6, 0.022, iron, [0, 0.33, 0], { p: g, rx: PI / 2 });
    var knob = K.group([0.55, 0.1, 0.68], { p: g });
    K.cyl(0.08, 0.08, 0.06, M.black(), [0, 0, 0], { p: knob, rx: PI / 2 });
    K.box(0.03, 0.12, 0.03, M.metal('#bfc3c9'), [0, 0, 0.04], { p: knob, r: 0.008 });
    var fl = [];
    for (i = 0; i < 14; i++) { var b = i / 14 * PI * 2; fl.push(K.glow([pos[0] + Math.cos(b) * 0.25, pos[1] + 0.3, pos[2] + Math.sin(b) * 0.25], '#3d8bff', 0.22)); }
    var tongues = K.particles(42, '#6fb0ff', 0.09, function (i2, v, S) {
      var h = heat(S); if (i2 >= 42 * h) return false;
      var b2 = (i2 % 14) / 14 * PI * 2, u = H.frac(S.t * 3 + rnd(i2)), r = 0.25 + u * 0.05;
      v.set(pos[0] + Math.cos(b2) * r, pos[1] + 0.29 + u * 0.08, pos[2] + Math.sin(b2) * r);
    }, { tex: 'spark', add: true, o: 0.9 });
    K.on(function (S) { var h = heat(S); knob.rotation.z = -h * 1.2; fl.forEach(function (f, j) { f.material.opacity = h * (0.65 + 0.3 * Math.sin(S.t * 13 + j * 2.1)); }); });
    return { g: g, top: pos[1] + 0.335, tongues: tongues };
  }

  /* a balloon whisk (wire loops on a handle). Put it in a group you move/spin. */
  function whisk(K, pos, s) {
    s = s || 1;
    var M = K.m, g = K.group(pos), wire = M.chrome();
    for (var i = 0; i < 6; i++) {
      var lg = K.group(null, { p: g }); lg.rotation.y = i / 6 * PI;
      var t = K.torus(0.17 * s, 0.008 * s, wire, [0, 0.27 * s, 0], { p: lg });
      t.scale.set(1, 1.75, 1);
    }
    K.cyl(0.035 * s, 0.03 * s, 0.1 * s, wire, [0, 0.62 * s, 0], { p: g });
    K.cyl(0.04 * s, 0.035 * s, 0.5 * s, M.plastic('#2d2f33'), [0, 0.92 * s, 0], { p: g });
    return g;
  }

  /* a mixing bowl with something being whisked inside. o = {r, col}. set(level 0..1, foam 0..1, liquidColour, foamColour) */
  function bowl(K, pos, o) {
    o = o || {};
    var M = K.m, r = o.r || 0.62, g = K.group(pos);
    var prof = [[0.001, 0], [r * 0.5, 0], [r * 0.55, 0.03], [r * 0.85, r * 0.3], [r, r * 0.62], [r * 1.03, r * 0.66], [r * 0.97, r * 0.64], [r * 0.82, r * 0.32], [r * 0.48, r * 0.07], [0.001, r * 0.07]];
    K.lathe(prof, o.mat || M.ceramic(o.col || '#f3efe8'), null, { p: g, shell: true, seg: 48 });
    var liqM = M.gloss('#2a1408', { own: true, roughness: 0.15 }), foamM = M.matte('#c68c52', { own: true, roughness: 0.85 });
    var liq = K.cyl(1, 1, 1, liqM, [0, 0, 0], { p: g, cast: false, seg: 40 });
    var foam = K.dome(1, foamM, [0, 0, 0], { p: g, cast: false });
    foam.material = foamM;
    var in0 = r * 0.5, in1 = r * 0.97, h1 = r * 0.62, y0 = r * 0.07;
    function rad(y) { return in0 + (in1 - in0) * clamp((y - y0) / (h1 - y0)); }
    return { g: g, r: r, liqM: liqM, foamM: foamM, top: pos[1] + h1,
      set: function (lv, fm, cl, cf) {
        var y = y0 + (h1 * 0.7 - y0) * clamp(lv), on = lv > 0.01;
        liq.visible = on; foam.visible = on && fm > 0.01;
        if (on) { var rr = rad((y + y0) / 2); liq.scale.set(rr * 0.98, Math.max(0.001, y - y0), rr * 0.98); liq.position.y = (y + y0) / 2; }
        if (foam.visible) { var ry = rad(y) * 0.98; foam.position.y = y - 0.01; foam.scale.set(ry, 0.02 + fm * r * 0.55, ry); }
        if (cl) liqM.color.copy(cl); if (cf) foamM.color.copy(cf);
        return y;
      } };
  }

  /* a hand-held electric frother: spinning spring head at the bottom of the shaft. Group origin = head */
  function frother(K, pos) {
    var M = K.m, g = K.group(pos), steel = M.steel();
    K.rod([0, 0.04, 0], [0, 0.9, 0], 0.018, steel, { p: g });
    var head = K.group([0, 0.02, 0], { p: g });
    K.torus(0.075, 0.012, steel, [0, 0, 0], { p: head, rx: PI / 2 });
    for (var i = 0; i < 10; i++) K.torus(0.018, 0.006, steel, [Math.cos(i / 10 * PI * 2) * 0.075, 0, Math.sin(i / 10 * PI * 2) * 0.075], { p: head, ry: -i / 10 * PI * 2 });
    K.cyl(0.07, 0.06, 0.55, M.plastic('#33363c'), [0, 1.15, 0], { p: g });
    K.cyl(0.03, 0.03, 0.02, M.plastic('#d8473a'), [0, 1.3, 0.06], { p: g, rx: PI / 2 });
    return { g: g, head: head };
  }

  /* a heap / cone of something on a small plate or dish */
  function dish(K, pos, r, col) { return K.lathe([[0.001, 0], [r * 0.8, 0], [r, 0.06], [r * 1.05, 0.09], [r * 0.95, 0.09], [r * 0.75, 0.03], [0.001, 0.03]], K.m.ceramic(col || '#f6f2ea'), pos, { seg: 40 }); }
  function heap(K, pos, r, h, col) { return K.cyl(0.001, r, h, K.m.matte(col, { roughness: 0.95 }), [pos[0], pos[1] + h / 2, pos[2]], { seg: 24 }); }

  /* a simple glass jar with granules (instant coffee) */
  function jar(K, pos, col, lid) {
    var M = K.m, g = K.group(pos);
    K.lathe([[0.001, 0], [0.24, 0], [0.26, 0.04], [0.26, 0.5], [0.22, 0.56], [0.2, 0.6]], M.glass('#f4fbff', 0.25), null, { p: g });
    K.cyl(0.235, 0.235, 0.36, M.matte(col || '#4a2612', { roughness: 1 }), [0, 0.2, 0], { p: g });
    K.cyl(0.225, 0.225, 0.1, M.plastic(lid || '#c8342a'), [0, 0.64, 0], { p: g });
    return g;
  }

  /* falling granules / sugar from above a point into something below: when(S) */
  function sprinkle(K, n, col, size, from, to, when) {
    return K.particles(n, col, size, function (i, v, S) {
      var k = when(S); if (k <= 0 || i >= n * k) return false;
      var u = H.frac(S.t * 1.2 + rnd(i)), a = rnd(i + 3) * 6.28, q = rnd(i + 5) * 0.08;
      v.set(from[0] + (to[0] - from[0]) * u + Math.cos(a) * q, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u + Math.sin(a) * q);
    }, { o: 1 });
  }

  /* mix the real-view colour of some layers by what has been poured so far (w = weight of each layer's colour) */
  var _mc = new T.Color(), _mc2 = new T.Color();
  function mixAll(B, idx, w, out) {
    var r = 0, g = 0, b = 0, tot = 0;
    idx.forEach(function (i, j) { var L = B.L[i], k = L.v * (w ? w[j] : 1); if (k <= 0) return; r += L.c0.r * k; g += L.c0.g * k; b += L.c0.b * k; tot += k; });
    if (tot <= 0) return null;
    _mc.setRGB(r / tot, g / tot, b / tot);
    idx.forEach(function (i) { B.L[i].c1.copy(_mc); });
    if (out) out.copy(_mc);
    return _mc;
  }
  /* where a tool must stand so that, tilted, its tip is at point P (+ height h) */
  function poseFor(t, P, h, out) {
    var tl = t.tip.position, c = Math.cos(t.tilt), sn = Math.sin(t.tilt);
    return out.set(P.x - (tl.x * c - tl.y * sn), P.y + (h || 0) - (tl.x * sn + tl.y * c), P.z - tl.z);
  }
  /* move a free tool between its rest and a pose with a little arc, tilting near the end (k 0..1) */
  function swing(t, pose, k) {
    t.g.position.lerpVectors(t.rest, pose, k); t.g.position.y += Math.sin(k * PI) * 0.3;
    t.g.rotation.z = t.tilt * ease((k - 0.45) / 0.55);
  }
  function winK(S, s, f0, f1) { if (S.step !== s) return 0; return ease((S.f - f0 + 0.12) / 0.12) * (1 - ease((S.f - f1 - 0.02) / 0.1)); }

  /* ======================================================================================
     IRISH COFFEE
     ====================================================================================== */
  var WHIP = ['液态（没打发）|Liquid (not whipped)', '稍微打一下|Barely whipped', '轻打发、能流动 ✓|Lightly whipped, still pourable ✓', '湿性发泡|Soft peaks', '硬性发泡|Stiff peaks'];
  function irish(v, S) {
    var w = Math.round(v), wh = X(S, 'whiskey', 40);
    var cream = [8, 18, 35, 35, 35][w], sink = [0.8, 0.4, 0, 0, 0][w];
    return { w: w, wh: wh, cream: cream, sink: sink, coffee: 120, sugar: 8, total: 120 + 8 + wh + cream,
      float: ['沉下去，和咖啡混成浑浊的奶咖|Sinks and clouds the coffee', '一半沉下去，层次不清|Half of it sinks, the layers blur', '浮在上面，一条整齐的白线 ✓|Floats in a neat white band ✓', '浮着，但很厚、不好喝过|Floats, but thick and hard to sip through', '一团团坐在上面，不流动|Sits in lumps that do not flow'][w],
      alc: wh * 0.4 * 0.79, caf: 120 * 0.45 };
  }
  var LI = lay('irish', [-0.35, 0, 0.3], 1, { ph: 2.3 });
  H.item({
    id: 'irish-coffee', room: 'world', e: '🥃', n: '爱尔兰咖啡|Irish coffee',
    what: '一杯热的黑咖啡，加红糖和爱尔兰威士忌，最上面浮着一层轻轻打发的冷奶油。不搅拌，隔着冷奶油喝下面热的甜咖啡。含酒精，只适合成年人。|Hot black coffee with brown sugar and Irish whiskey, topped with a floating layer of lightly whipped cold cream. You do not stir it: you sip the hot, sweet coffee through the cool cream. It contains alcohol and is for adults only.',
    how: '奶油能浮起来，靠的是两件事：糖让下面的咖啡变得更重（密度更大），而打发进去的空气让奶油变轻。奶油要打到“刚好变稠、还能倒”的程度，再贴着倒扣的勺背慢慢倒，让它轻轻铺在咖啡表面，不会冲下去。没打发的奶油会沉下去混成浑浊的奶咖；打得太硬又会变成一团团，喝不到下面的咖啡。|Two things make the cream float: the sugar makes the coffee below heavier (denser), and the air whipped into the cream makes it lighter. The cream is whipped just until it thickens but still pours, then poured slowly over the back of an upturned spoon so it spreads gently over the surface instead of plunging in. Unwhipped cream sinks and clouds the coffee; cream whipped too stiff sits in lumps and you cannot drink through it.',
    nums: [['热咖啡|Hot coffee', '约 120 ml，较浓的滴滤咖啡|about 120 ml of strong filter coffee'], ['红糖|Brown sugar', '约 1–2 茶匙（约 8 g）|about 1–2 tsp (about 8 g)'], ['爱尔兰威士忌|Irish whiskey', '约 40 ml（成人）|about 40 ml (adults)'], ['奶油|Cream', '约 30–40 ml，轻打发|about 30–40 ml, lightly whipped'], ['杯子|Glass', '约 240 ml 的高脚耐热玻璃杯|a 240 ml heat-proof stemmed glass']],
    gear: '耐热高脚玻璃杯、热咖啡、红糖、爱尔兰威士忌、高脂奶油（脂肪约 35 % 以上）、小碗和打蛋器、勺子|Heat-proof stemmed glass, hot coffee, brown sugar, Irish whiskey, heavy cream (about 35 % fat or more), a small bowl and whisk, a spoon',
    method: ['用热水把玻璃杯温热，再倒掉热水。|Warm the glass with hot water, then tip the water out.', '放入红糖，倒入约 120 ml 热咖啡，搅到糖完全溶化。|Add the brown sugar, pour in about 120 ml of hot coffee and stir until the sugar has completely dissolved.', '成年人的版本：加入约 40 ml 爱尔兰威士忌，再搅一下。|For the adult version: add about 40 ml of Irish whiskey and stir once more.', '把冷奶油打到刚好变稠、还能慢慢倒的程度。|Whisk the cold cream just until it thickens but can still be poured slowly.', '把勺子倒扣贴在咖啡表面，沿着勺背慢慢倒奶油，让它浮成一层。不要搅拌，直接喝。|Hold a spoon upside down just touching the coffee and pour the cream slowly over its back so it floats. Do not stir; drink it as it is.'],
    fixes: [['奶油沉下去了|The cream sinks', '奶油再多打几下；糖要完全溶化；倒的时候贴着勺背慢慢倒。|Whip the cream a little more, make sure the sugar is fully dissolved, and pour slowly over the back of a spoon.'], ['奶油一块一块的|The cream is lumpy', '打过头了；加一点没打的奶油轻轻拌开。|It is over-whipped; fold in a splash of unwhipped cream.'], ['太烈、太辣|Too strong, too boozy', '少放威士忌，或多一点咖啡。|Use less whiskey, or more coffee.'], ['不想要酒精|Want it without alcohol', '不放威士忌，其它步骤一样，就是“无酒精版”。|Leave out the whiskey; everything else stays the same.']],
    year: 1943, place: ['爱尔兰福因斯|Foynes, Ireland', 52.61, -9.11],
    hist: '传统的说法是：1940 年代初，在爱尔兰西部福因斯的水上飞机候机站，一位厨师给又冷又累的旅客端上加了威士忌和奶油的热咖啡，后来这里的旅客把它带到了世界各地；1950 年代它在美国旧金山的一家酒吧流行起来。细节各有说法，但它和这个候机站的故事联系最紧。|The traditional story says that in the early 1940s, at the flying-boat terminal in Foynes in the west of Ireland, a chef served cold, tired passengers hot coffee with whiskey and cream, and travellers carried the idea around the world; in the 1950s it became popular in a bar in San Francisco. The details vary between tellings, but the drink is most closely tied to that terminal.',
    facts: ['传统做法不加鲜奶油喷罐，也不在上面挤花，而是一层平平的、能喝过的奶油。|The traditional version uses no aerosol cream and no piped swirl, just a flat layer of cream you can drink through.', '红糖不只是甜味：它让咖啡更重，奶油才更容易浮起来。|Brown sugar is not only for sweetness: it makes the coffee denser, which helps the cream float.', '不放威士忌也能用同样的方法做出漂亮的层次。|You can make the same neat layers with no whiskey at all.'],
    safety: '含酒精，只适合达到法定饮酒年龄的成年人；儿童、孕妇、要开车的人都不要喝，可以做无酒精版。热咖啡和刚温过的玻璃杯都很烫，要用耐热玻璃杯。|It contains alcohol: for adults of legal drinking age only. Not for children, during pregnancy, or before driving; make the alcohol-free version instead. Hot coffee and a freshly warmed glass are very hot; use a heat-proof glass.',
    quiz: [['爱尔兰咖啡上的奶油为什么能浮起来？|Why does the cream float on an Irish coffee?', ['奶油打进了空气变轻，糖让咖啡变重|Whipped-in air makes the cream lighter and sugar makes the coffee heavier', '奶油是冷冻过的|The cream was frozen', '威士忌把奶油推上去|The whiskey pushes it up'], 0, '密度不同：轻的浮在重的上面。|Different densities: the lighter layer floats on the heavier one.'], ['倒奶油时常用什么帮忙？|What helps when pouring the cream?', ['倒扣的勺背|The back of an upturned spoon', '吸管|A straw', '打蛋器|A whisk'], 0, '勺背让奶油慢慢铺开，不会冲进咖啡里。|The spoon spreads the cream gently instead of letting it plunge in.'], ['做好后要怎么喝？|How do you drink it?', ['不搅拌，隔着奶油喝|Unstirred, through the cream', '先用力搅匀|Stir it hard first', '用吸管从底部吸|Through a straw from the bottom'], 0, '冷奶油和热甜咖啡一起入口。|Cool cream and hot sweet coffee arrive together.']],
    wiki: ['Irish coffee', '爱尔兰咖啡'], media: 'irish coffee glass cream layer',
    ctrl: { n: '奶油打发程度|Cream whipping', min: 0, max: 4, step: 1, val: 2, names: WHIP },
    more: [{ id: 'whiskey', e: '🥃', n: '威士忌（成人）|Whiskey (adults)', min: 0, max: 50, step: 10, val: 40, unit: 'ml' }],
    out: function (v, S) {
      var m = irish(v, S);
      return [['奶油会怎样？|What does the cream do?', m.float], [L_TOTAL, mlTxt(m.total)],
        ['酒精|Alcohol', m.wh > 0 ? '约 ' + Math.round(m.alc) + ' g，仅限成人|about ' + Math.round(m.alc) + ' g, adults only' : '无酒精版|Alcohol-free version'],
        [L_CAF, cafTxt(m.caf)]];
    },
    chain: ['红糖 + 热咖啡|Brown sugar + hot coffee', '威士忌（成人）|Whiskey (adults)', '奶油浮在上面|Cream floats on top', '隔着奶油喝|Sip through the cream'],
    view: LI.c.view, powerAt: 0,
    steps: [
      stp('温热的高脚玻璃杯里先放约 8 g 红糖，再倒入约 120 ml 热咖啡，搅到糖完全溶化。|Brown sugar (about 8 g) goes into the warmed glass, then about 120 ml of hot coffee; it is stirred until the sugar dissolves.', 0, LI.c.build, { d: 8 }),
      stp('成年人的版本再加约 40 ml 爱尔兰威士忌（把滑块调到 0 就是无酒精版），再搅一下。|For adults, about 40 ml of Irish whiskey goes in (set its slider to 0 for the alcohol-free version), and it is stirred again.', 1, LI.c.build, { d: 7 }),
      stp('勺子倒扣贴着咖啡表面，轻打发的冷奶油沿着勺背慢慢倒下，铺成一层浮在上面。拖动滑块看看：没打发的奶油会沉下去。|A spoon is held upside down at the surface and lightly whipped cold cream is poured slowly over its back, spreading into a floating layer. Try the slider: unwhipped cream sinks.', 2, LI.c.build, { cam: [0.75, 2.75, 3.4], at: [-0.25, 1.85, 0.3], d: 8 }),
      stp('X 光侧视（为了看清，把各层分开画）：糖和咖啡在最下面，威士忌其实已经混进咖啡里，奶油浮在最上面。|X-ray side view (layers drawn apart to show them): sugar and coffee at the bottom, the whiskey actually mixed into the coffee, and the cream floating on top.', 2, LI.c.xray, { xray: true }),
      stp('显微镜看打发的奶油（示意）：小气泡被一圈圈脂肪球包住撑起来，所以奶油变轻、浮得住。|Whipped cream under the microscope (illustration): tiny air bubbles held up by rings of fat globules, which make the cream light enough to float.', 3, LI.c.lens, { d: 8 })
    ],
    sound: 'pour', loud: function (S) { return S.step <= 2 ? 0.45 : 0; },
    build: function (K, S) {
      counter(K, '#3e2c22', '#d9cbb7');
      var M = K.m, m = irish(S.v, S);
      var spoonT = D.tool(K, 'spoon', [0.55, 0.16, 1.15], { col: '#8a5a2b' });
      var pot = D.tool(K, 'pot', [1.3, 0, -0.85], { mat: M.metal('#3b3f45', { roughness: 0.3 }), hmat: M.wood('#5a3520') });
      var bottle = D.tool(K, 'bottle', [1.45, 0, 0.2], { glass: '#c58a3a', inner: '#b8742a', label: '#efe6d2' });
      var jug = D.tool(K, 'jug', [0.6, 0, -0.95], { s: 0.6, col: '#fff7e8' });
      var coffeeC = new T.Color('#140803'), cloud = new T.Color('#a57a55'), tmpC = new T.Color();
      var creamTex = function (x, W) {
        var w = m.w;
        topTex(x, W, { base: '#fffaf0', edge: '#f1e5cf', bubbles: w >= 3 ? 0.9 : 0.35, big: w >= 3 });
        if (w >= 3) for (var i = 0; i < 30 * (w - 2); i++) { x.fillStyle = 'rgba(225,205,175,.5)'; x.beginPath(); x.arc(rnd(i + 3) * W, rnd(i + 4) * W, 6 + rnd(i + 5) * 12, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(rnd(i + 3) * W - 3, rnd(i + 4) * W - 3, 4 + rnd(i + 5) * 7, 0, 7); x.fill(); }
        if (w <= 1) { x.fillStyle = 'rgba(140,95,60,' + (w ? 0.35 : 0.6) + ')'; for (var j = 0; j < 9; j++) { x.beginPath(); x.ellipse(W / 2 + Math.cos(j) * W * 0.25, W / 2 + Math.sin(j * 1.7) * W * 0.25, W * 0.12, W * 0.05, j, 0, 7); x.fill(); } }
      };
      var B = D.make(K, S, { v: 'irish', pos: [-0.35, 0, 0.3], L: [
        { n: '红糖（会溶化）|Brown sugar (dissolves)', c: '#8a5528', r: '#2a1408', ml: function () { return m.sugar; }, at: [0, 0.04, 0.2], src: spoonT, mix: function () { return stepK(S, 0, 0.25, 0.55); } },
        { n: '热咖啡|Hot coffee', c: '#2a1408', r: '#140803', ml: function () { return m.coffee; }, at: [0, 0.3, 0.72], src: pot, sr: 0.035 },
        { n: '威士忌（实际混在咖啡里）|Whiskey (mixed into the coffee)', c: '#c4863a', r: '#2a1408', ml: function () { return m.wh; }, at: [1, 0.1, 0.5], src: bottle, sr: 0.022, sc: '#c98c40' },
        { n: '轻打发的奶油|Lightly whipped cream', c: '#fff8ea', kind: 'cream', ml: function () { return m.cream; }, at: [2, 0.25, 0.85], src: jug, sr: 0.035, sc: '#fffaf0', tex: creamTex, key: function () { return 'w' + m.w; }, mound: 0 }] });
      /* the bar spoon that stirs, and the upturned spoon the cream is poured over */
      var stir = K.group([-0.35, 0, 0.3]);
      var sm = M.chrome();
      K.rod([0.18, 1.05, 0], [0.32, 2.75, 0], 0.018, sm, { p: stir });
      K.ball(0.07, sm, [0.18, 1.06, 0], { p: stir, s: [1.3, 0.4, 1] });
      var fsp = K.group([0, 0, 0]);
      K.ball(0.13, sm, [0, 0, 0], { p: fsp, s: [1.35, 0.32, 1], rx: PI });
      K.rod([0.16, 0.02, 0], [0.95, 0.42, 0.2], 0.022, sm, { p: fsp });
      /* warm sugar bowl */
      dish(K, [0.55, 0, 1.15], 0.3, '#f6efe4');
      heap(K, [0.55, 0.05, 1.15], 0.2, 0.1, '#8a5528');
      K.label('威士忌（仅限成人）|Whiskey (adults only)', [1.45, 1.4, 0.2], { from: 1, to: 1 });
      K.label('勺背|Back of the spoon', [0.3, 2.45, 0.3], { from: 2, to: 2 });
      B.V.wall.material.envMapIntensity = 0.45; B.V.wall.material.opacity = 0.13;
      K.label('奶油浮层|Floating cream', [-0.35, 2.4, 0.3], { xray: true });
      D.panel(K, S, B, LI.pp, LI.pw, LI.ph, { ry: LI.ry, note: '（威士忌其实混在咖啡里）|(the whiskey is mixed in)' });
      D.lens(K, LI.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 26, col: '#e9f3fb', r: [0.06, 0.12], shape: 'bubble', cnt: function () { return clamp(m.w / 3); }, sz: function () { return 1.25 - m.w * 0.1; } },
        { n: 70, col: '#f3dc8a', r: [0.02, 0.035], shape: 'ball', sp: 0.4 },
        { n: 16, col: '#8fc8ee', r: [0.015, 0.025], shape: 'ball' }], { bg: '#fffaf0' });
      K.label('气泡＋脂肪球（示意）|Bubbles and fat globules (illustration)', [LI.lp[0], LI.lp[1] - 0.72, LI.lp[2]], { from: 4, to: 4 });
      D.hot(K, B, function (S2) { return S2.step < 2 && S2.step >= 0 && !S2.xray ? 0.5 : S2.step >= 2 && !S2.xray ? 0.2 : 0; });
      var sa = 0;
      K.on(function () {
        m = irish(S.v, S);
        /* stirring after the coffee and after the whiskey */
        var st = stepIs(S, 0, 0.74, 1) || stepIs(S, 1, 0.55, 0.95);
        stir.visible = st && !S.xray; if (st) sa += S.dt * 5;
        stir.rotation.y = sa;
        /* the upturned spoon sits on the coffee while the cream is poured */
        var B0 = B.V;
        fsp.visible = stepIs(S, 2, 0.12, 0.95) && !S.xray;
        fsp.position.set(B0.x, B0.by + B0.lift + B.topY + 0.05, B0.z);
        /* badly whipped cream sinks and clouds the coffee */
        var cp = B.L[3].p, mixAmt = m.sink * cp;
        tmpC.copy(coffeeC).lerp(cloud, mixAmt);
        B.L[1].c1.copy(tmpC); B.L[2].c1.copy(tmpC); B.L[0].c1.copy(tmpC);
        B.L[3].d.mound = [0, 0, 0, 0.05, 0.13][m.w];
      });
    }
  });

  /* ======================================================================================
     DALGONA (whipped coffee)
     ====================================================================================== */
  var DSUG = ['不加糖|No sugar', '一半的糖|Half the sugar', '和咖啡一样多（1:1:1）✓|As much as the coffee (1:1:1) ✓'];
  function dal(v, S) {
    var sg = X(S, 'sugar', 2), sf = [0.45, 0.78, 1][sg], t = v;
    var grow = (1 - Math.exp(-t / 1.8)) * sf, base = 10 + 12.5 * sg + 30 * 0.8;
    var vol = base * (1 + 2.6 * grow), stiff = grow;
    var state = t < 0.4 ? '还是深色的液体|Still a dark liquid' : stiff < 0.35 ? '变浅、起泡，还很稀|Paler and frothy, still runny' : stiff < 0.62 ? '像缎带一样落下|Falls in ribbons' : stiff < 0.82 ? '湿性发泡，尖角会弯|Soft peaks that droop' : '硬性发泡，能立住 ✓|Stiff peaks that hold ✓';
    if (sg === 0 && t >= 0.4) state = '泡沫很快塌下去|Froths, then quickly collapses';
    return { t: t, sg: sg, vol: vol, stiff: stiff, state: state, caf: 2 * 60 * 0.8 + 0, milk: 180 };
  }
  var LG = lay('wide', [-0.45, 0, 0.45], 1);
  H.item({
    id: 'dalgona', room: 'world', e: '☁️', n: '达尔戈纳咖啡（打发咖啡）|Dalgona coffee (whipped coffee)',
    what: '速溶咖啡、糖和热水按 1:1:1 打发成又厚又滑、焦糖色的咖啡泡沫，再用勺子铺在加了冰块的冷牛奶上。喝之前拌匀，又像奶咖又像甜点。|Instant coffee, sugar and hot water whipped 1:1:1 into a thick, glossy, caramel-coloured foam, spooned over cold milk and ice. Stir it in before drinking: half milky coffee, half dessert.',
    how: '速溶咖啡里的物质能让泡沫的“墙”变得结实，糖溶在少量热水里成为浓稠的糖浆，把打进去的空气小泡紧紧包住，所以泡沫能立住很久。普通现煮咖啡浓度太低，打不起来。打的时间越长，气泡越多越细，颜色从深咖啡变成浅焦糖色，从流动的液体变成能立起尖角的泡沫。少放糖也能打，但泡沫比较松，很快会塌。|Substances in instant coffee strengthen the walls of the bubbles, and the sugar dissolves in the little hot water into a thick syrup that holds the whipped-in air tightly, so the foam stands for a long time. Ordinary brewed coffee is far too dilute to whip. The longer you whisk, the more and finer the bubbles: the colour goes from dark brown to pale caramel, and the liquid becomes a foam that holds peaks. With less sugar it still whips, but the foam is looser and collapses sooner.',
    nums: [['速溶咖啡|Instant coffee', '2 汤匙（约 10 g）|2 tbsp (about 10 g)'], ['糖|Sugar', '2 汤匙（约 25 g）|2 tbsp (about 25 g)'], ['热水|Hot water', '2 汤匙（约 30 ml）|2 tbsp (about 30 ml)'], ['打发|Whisking', '手打约 5–10 分钟，电动约 2–4 分钟|about 5–10 min by hand, 2–4 min with a mixer'], ['牛奶|Milk', '约 180–200 ml 冷牛奶，加冰|about 180–200 ml cold milk with ice']],
    gear: '速溶咖啡、白糖、热水、碗、打蛋器（或电动打蛋器）、杯子、冰块、冷牛奶、勺子|Instant coffee, white sugar, hot water, a bowl, a whisk (or hand mixer), a glass, ice, cold milk, a spoon',
    method: ['在碗里放 2 汤匙速溶咖啡、2 汤匙糖、2 汤匙热水。|Put 2 tbsp instant coffee, 2 tbsp sugar and 2 tbsp hot water in a bowl.', '用打蛋器快速打：先起泡，再慢慢变稠、变浅色。|Whisk fast: first it froths, then it slowly thickens and turns pale.', '打到颜色像浅焦糖、提起打蛋器能立起尖角就好。|Stop when it is pale caramel and holds a peak when you lift the whisk.', '杯里放冰块，倒入约 180 ml 冷牛奶，留一点空间。|Fill a glass with ice and about 180 ml of cold milk, leaving some room.', '用勺子把咖啡泡沫一勺一勺铺在牛奶上，喝之前拌匀。|Spoon the coffee foam on top of the milk; stir it in before drinking.'],
    fixes: [['怎么打都打不起来|It will not whip', '要用速溶咖啡，不是现煮咖啡；水不要放太多。|Use instant coffee, not brewed coffee, and not too much water.'], ['泡沫很快塌了|The foam collapses fast', '糖太少或打得不够久；按 1:1:1 再多打一会。|Too little sugar or not whisked long enough; use 1:1:1 and keep going.'], ['太甜|Too sweet', '可以少放一点糖，但泡沫会松一点；或多加牛奶。|Use a little less sugar (the foam will be looser) or add more milk.'], ['太苦|Too bitter', '把泡沫和更多牛奶拌匀。|Stir the foam into more milk.']],
    year: 2020, place: ['韩国首尔|Seoul, South Korea', 37.57, 126.98],
    hist: '把速溶咖啡和糖打发的做法其实早就有了，例如印度和巴基斯坦的“打发咖啡”、希腊的冰咖啡泡沫。2020 年初它在韩国流行起来，被叫作 “dalgona”，因为颜色像韩国一种叫 dalgona 的焦糖蜂巢糖；之后在网上传遍全世界。|Whipping instant coffee with sugar is much older: in India and Pakistan it is known as beaten coffee, and Greek iced coffee uses a similar foam. In early 2020 it became a craze in South Korea under the name "dalgona", because its colour looks like a Korean honeycomb toffee called dalgona, and it then spread around the world online.',
    facts: ['名字来自韩国的焦糖蜂巢糖 dalgona，饮料本身并不含这种糖。|The name comes from dalgona honeycomb toffee; the drink itself contains none.', '打好的咖啡泡沫放在冰箱里可以保持几个小时。|The whipped foam keeps its shape in the fridge for hours.', '同样的泡沫也可以加在热牛奶上。|The same foam can go on hot milk too.'],
    safety: '泡速溶咖啡的热水要小心烫；一杯约含两茶匙速溶咖啡的咖啡因，小孩和对咖啡因敏感的人不宜。糖也不少，适量喝。|Take care with the hot water. One glass has the caffeine of about two teaspoons of instant coffee, not suitable for children or caffeine-sensitive people. It is also quite sugary; enjoy it now and then.',
    quiz: [['达尔戈纳咖啡的经典比例是？|What is the classic dalgona ratio?', ['咖啡 : 糖 : 热水 = 1:1:1|Coffee : sugar : hot water = 1:1:1', '1:5:10', '只用咖啡粉|Coffee only'], 0, '各约 2 汤匙。|About 2 tablespoons of each.'], ['为什么一定要用速溶咖啡？|Why must it be instant coffee?', ['它很浓、能撑起泡沫|It is concentrated and can hold a foam', '它比较便宜|It is cheaper', '它是冷的|It is cold'], 0, '现煮咖啡太稀了，打不起来。|Brewed coffee is too dilute to whip.'], ['打得越久，泡沫会怎样？|What happens the longer you whisk?', ['更浅色、更稠|Paler and thicker', '更黑、更稀|Darker and thinner', '变成冰|It turns to ice'], 0, '更多更细的气泡让它变浅、变稠。|More, finer bubbles make it paler and thicker.']],
    wiki: ['Dalgona coffee', '达尔戈纳咖啡'], media: 'dalgona whipped coffee glass milk',
    ctrl: { n: '打发时间（手打）|Whisking time (by hand)', min: 0, max: 8, step: 0.5, val: 6, unit: 'min' },
    more: [{ id: 'sugar', e: '🍚', n: '糖|Sugar', min: 0, max: 2, step: 1, val: 2, names: DSUG }],
    out: function (v, S) {
      var m = dal(v, S);
      return [['泡沫状态|Foam', m.state], ['泡沫体积|Foam volume', '约 ' + Math.round(m.vol) + ' ml|about ' + Math.round(m.vol) + ' ml'], ['颜色|Colour', m.stiff < 0.3 ? '深咖啡色|Dark brown' : m.stiff < 0.7 ? '焦糖色|Caramel' : '浅焦糖色|Pale caramel'], [L_CAF, cafTxt(80)]];
    },
    chain: ['1:1:1 放进碗|1:1:1 in a bowl', '打进空气|Whisk in air', '浮在冷牛奶上|Float on cold milk', '拌匀再喝|Stir and drink'],
    view: LG.c.view, powerAt: 1,
    steps: [
      stp('碗里放 2 汤匙速溶咖啡、2 汤匙糖和 2 汤匙热水：三样一样多。|Into the bowl: 2 tbsp instant coffee, 2 tbsp sugar and 2 tbsp hot water, equal amounts of each.', 0, camFor(-0.1, 2.0, 0, 1.5, -0.5, [0.2, 0.55, 1]), { d: 7 }),
      stp('快速打发：打进去的空气变成无数小泡，颜色从深咖啡变成浅焦糖色，越来越稠。拖动滑块改变打发时间。|Whisking fast: the air beaten in becomes countless tiny bubbles; the colour turns from dark brown to pale caramel and it thickens. Drag the slider to change the whisking time.', 1, camFor(0.0, 1.8, 0.1, 1.6, -0.3, [0.2, 0.9, 1]), { d: 8 }),
      stp('杯里先放冰块，倒入冷牛奶，再一勺一勺铺上咖啡泡沫。|Ice goes into the glass, then cold milk, then the coffee foam is spooned on top.', 2, LG.c.build, { d: 9 }),
      stp('X 光侧视：冰块和牛奶在下面，厚厚的咖啡泡沫浮在最上面。|X-ray side view: ice and milk below, a thick layer of coffee foam floating on top.', 2, LG.c.xray, { xray: true }),
      stp('显微镜看泡沫（示意）：许多细小气泡，被溶了糖和咖啡的浓糖浆包住。喝之前把泡沫拌进牛奶里。|The foam under the microscope (illustration): many tiny air bubbles wrapped in a thick syrup of sugar and coffee. Stir the foam into the milk before drinking.', 3, LG.c.lens, { d: 8 })
    ],
    sound: 'air', loud: function (S) { return S.step === 1 ? 0.5 : 0; },
    build: function (K, S) {
      counter(K, '#e7ddd0', '#f3eee6');
      var M = K.m, m = dal(S.v, S);
      var BW = [0.95, 0, -0.35];
      var bw = bowl(K, BW, { r: 0.6, col: '#f4efe6' });
      var wk = K.group([BW[0], BW[1] + 0.08, BW[2]]);
      var wsk = whisk(K, [0, 0, 0], 1.0); wk.add(wsk);
      jar(K, [1.75, 0, -0.75], '#4a2612', '#2f7a5a');
      dish(K, [0.15, 0, -0.75], 0.25); heap(K, [0.15, 0.03, -0.75], 0.17, 0.09, '#fbf8f2');
      var kettle = D.tool(K, 'kettle', [0, 0, 0]), kg = K.group([BW[0] - 0.05, 1.05, BW[2] - 0.8]); kg.scale.setScalar(0.75);
      kg.rotation.y = PI / 2; kg.add(kettle.g); kettle.g.position.set(0, 0, 0); kettle.g.rotation.z = 0.5;
      var hot = C.pour(K, '#cfeaff'), hotB = new T.Vector3(BW[0], 0.2, BW[2]);
      var carton = D.tool(K, 'carton', [-1.55, 0, -0.55], { box: '#f2f0ea', stripe: '#3f7fc4', cap: '#3f7fc4' });
      var spoonT = D.tool(K, 'spoon', [BW[0] - 0.35, 0.62, BW[2] + 0.35], { col: '#c99a62' });
      var foamC = new T.Color('#c99a62');
      var foamTex = function (x, W) {
        topTex(x, W, { base: '#d7ab77', edge: '#b88653', bubbles: 0.5 });
        for (var i = 0; i < 14; i++) { x.strokeStyle = 'rgba(150,95,45,.45)'; x.lineWidth = 6; x.beginPath(); var a = rnd(i) * 6.28, r = W * (0.1 + rnd(i + 1) * 0.3); x.arc(W / 2 + Math.cos(a) * r * 0.5, W / 2 + Math.sin(a) * r * 0.5, 14 + rnd(i + 2) * 22, a, a + 2.4); x.stroke(); x.strokeStyle = 'rgba(245,215,170,.7)'; x.lineWidth = 3; x.stroke(); }
      };
      var B = D.make(K, S, { v: 'wide', pos: [-0.45, 0, 0.45], ice: { n: 7, at: [2, 0.02, 0.22], s: 0.34, per: 3, max: 8 }, L: [
        { n: '冷牛奶|Cold milk', c: '#fbf6ec', ml: function () { return m.milk; }, at: [2, 0.25, 0.55], src: carton, sr: 0.04 },
        { n: '打发的咖啡泡沫|Whipped coffee foam', c: '#c99a62', kind: 'foam', ml: function () { return Math.min(130, m.vol * 0.8); }, at: [2, 0.62, 0.96], src: spoonT, tex: foamTex, key: function () { return 'f'; }, mound: 0.1 }] });
      K.label('速溶咖啡|Instant coffee', [1.75, 0.9, -0.75], { from: 0, to: 0 });
      K.label('糖|Sugar', [0.15, 0.4, -0.75], { from: 0, to: 0 });
      K.label('打进空气|Whisking in air', [BW[0], 1.55, BW[2]], { from: 1, to: 1 });
      K.label('咖啡泡沫|Coffee foam', [-0.45, 2.05, 0.45], { xray: true });
      D.panel(K, S, B, LG.pp, LG.pw, LG.ph, { ry: LG.ry });
      D.lens(K, LG.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 46, col: '#f6e7cf', r: [0.03, 0.09], shape: 'bubble', cnt: function () { return clamp(0.2 + m.stiff); }, sz: function () { return 1.3 - m.stiff * 0.5; } },
        { n: 30, col: '#6b3a18', r: [0.012, 0.022], shape: 'ball' },
        { n: 22, col: '#ffffff', r: [0.02, 0.035], shape: 'cube', sp: 0.3 }], { bg: '#e3b886' });
      K.label('气泡＋糖浆（示意）|Bubbles in syrup (illustration)', [LG.lp[0], LG.lp[1] - 0.72, LG.lp[2]], { from: 4, to: 4 });
      sprinkle(K, 40, '#4a2612', 0.06, [BW[0] + 0.3, 1.2, BW[2] + 0.2], [BW[0], 0.15, BW[2]], function (S2) { return stepIs(S2, 0, 0.08, 0.35) ? 1 : 0; });
      sprinkle(K, 40, '#ffffff', 0.05, [BW[0] - 0.3, 1.2, BW[2] + 0.2], [BW[0], 0.15, BW[2]], function (S2) { return stepIs(S2, 0, 0.38, 0.62) ? 1 : 0; });
      var dark = new T.Color('#2a1408'), pale = new T.Color('#d8ad78'), cL = new T.Color(), cF = new T.Color(), wa = 0;
      K.on(function () {
        m = dal(S.v, S);
        var fill = S.step === 0 ? clamp(S.f / 0.9) : S.step > 0 ? 1 : 0;
        /* whisk progress within step 1 scales with the slider's time */
        var wp = S.step === 1 ? clamp(S.f / 0.85) : S.step > 1 ? 1 : 0, g = m.stiff * wp;
        var take = S.step === 2 ? stepK(S, 2, 0.6, 0.95) : S.step > 2 ? 1 : 0;
        cL.copy(dark).lerp(pale, g * 0.6); cF.copy(dark).lerp(pale, clamp(0.25 + g));
        bw.set(fill * (1 - take * 0.7), clamp(g * (1 - take) * (1 + 0.5 * m.sg / 2)), cL, cF);
        foamC.copy(cF); B.L[1].c0.copy(cF); B.L[1].c1.copy(cF);
        /* hot water from the kettle in step 0 */
        var pourOn = stepIs(S, 0, 0.64, 0.9);
        kg.visible = pourOn;
        hot.set(kettle.tip, hotB, pourOn ? 1 : 0, 0.025);
        /* whisking: spin + small orbit, only while whisking */
        var wOn = S.step === 1 && S.f < 0.9 && S.v > 0;
        if (wOn) wa += S.dt * 9;
        wk.visible = S.step <= 1 || (S.step === 2 && S.f < 0.5);
        wk.position.set(BW[0] + Math.cos(wa) * 0.18 * (wOn ? 1 : 0), BW[1] + 0.08 + (wOn ? 0 : 0.45), BW[2] + Math.sin(wa) * 0.18 * (wOn ? 1 : 0));
        wk.rotation.set(wOn ? 0.25 : -0.5, wa * 1.5, wOn ? 0.15 : 0.6);
      });
    }
  });

  /* ======================================================================================
     CAFÉ DE OLLA (Mexico)
     ====================================================================================== */
  function olla(v, S) {
    var t = v, pil = X(S, 'pil', 70), E = C.ext(C.x({ grind: 1, grind0: 1, temp: 90, temp0: 92, time: t, time0: 6 }));
    var tds = C.tds(E, 55, 900), tt = C.taste(E);
    return { t: t, pil: pil, E: E, tds: tds, taste: tt[0], sweet: pil < 10 ? '不甜|Not sweet' : pil < 50 ? '微甜|Lightly sweet' : pil <= 90 ? '甜，带糖蜜香 ✓|Sweet, molasses notes ✓' : '很甜|Very sweet' };
  }
  var OS = [-0.65, 0, -0.35], OJ = [1.2, 0, -0.3];
  var OL = lay('jarr', OJ, 0.8);
  var OLP = [0.6, 2.0, 0.3];
  H.item({
    id: 'cafe-de-olla', room: 'world', e: '🇲🇽', n: '陶罐咖啡（Café de olla）|Café de olla',
    what: '墨西哥的传统咖啡：在陶土锅（olla）里把水、肉桂条和 piloncillo（一种锥形的未精制红糖）一起煮，关火后放入咖啡粉浸泡，再过滤倒进小陶杯里。甜、香、带肉桂味。|A traditional Mexican coffee: water, a cinnamon stick and piloncillo (unrefined cane sugar shaped into cones) are heated together in a clay pot (olla); the heat goes off, coarse coffee steeps in it, and it is strained into small clay mugs. Sweet, spiced and fragrant.',
    how: '先煮水，让 piloncillo 慢慢溶化，肉桂里的香味油（主要是肉桂醛）也溶进热水里。关火、等水稍微降温到约 90 °C 再放咖啡粉，就不会把咖啡煮得太苦。这是“浸泡式”萃取：粉和水一起泡几分钟，泡得越久越浓也越苦。最后用细网或布过滤掉咖啡渣。很多人说陶土锅会给咖啡带来一点泥土香，陶锅也很保温。|First the water heats and the piloncillo slowly dissolves, while the fragrant oil in the cinnamon (mainly cinnamaldehyde) passes into the hot water. The heat goes off and the water cools a little, to about 90 °C, before the coffee goes in, so it is not boiled bitter. This is immersion brewing: grounds and water steep together for a few minutes, and the longer they steep the stronger and more bitter it gets. A fine sieve or cloth strains out the grounds. Many people say the clay adds an earthy note, and the clay pot holds the heat well.',
    nums: [['水|Water', '约 1 升|about 1 litre'], ['咖啡粉|Coffee', '约 50–60 g，中粗研磨，深烘|about 50–60 g, medium-coarse, dark roast'], ['Piloncillo|Piloncillo', '约 60–100 g（或深色红糖）|about 60–100 g (or dark brown sugar)'], ['肉桂|Cinnamon', '1 根肉桂条（锡兰肉桂）|1 cinnamon stick (Ceylon type)'], ['浸泡|Steep', '关火后约 5–8 分钟|about 5–8 minutes off the heat']],
    gear: '陶土锅（或普通锅）、炉子、肉桂条、piloncillo 或深色红糖、中粗研磨的咖啡、细网筛、长柄勺、小陶杯|A clay pot (or any pot), a stove, a cinnamon stick, piloncillo or dark brown sugar, medium-coarse coffee, a fine sieve, a ladle, small clay mugs',
    method: ['锅里放约 1 升水、1 根肉桂条和 piloncillo，小火加热。|Put about 1 litre of water, a cinnamon stick and the piloncillo in the pot over medium-low heat.', '一边加热一边搅，等 piloncillo 完全溶化、快要沸腾。|Stir as it heats until the piloncillo has dissolved and it is close to boiling.', '关火，等约 1 分钟，放入约 55 g 中粗咖啡粉，搅一下。|Turn off the heat, wait about a minute, add about 55 g of medium-coarse coffee and stir once.', '盖上盖子浸泡约 5–8 分钟。|Cover and steep for about 5–8 minutes.', '用细网筛过滤，用长柄勺盛进小陶杯，趁热喝。|Strain through a fine sieve, ladle into small clay mugs and drink hot.'],
    fixes: [['太苦|Too bitter', '咖啡粉不要在沸水里煮；浸泡时间缩短。|Do not boil the grounds; shorten the steep.'], ['太淡|Too weak', '多放一点咖啡，或多泡几分钟。|Use a little more coffee or steep a few minutes longer.'], ['杯里有渣|Grounds in the cup', '用更细的网筛，或在筛子里垫一块布。|Use a finer sieve, or line it with a cloth.'], ['新陶锅有泥土味太重|A new clay pot tastes too earthy', '先用水煮几次“开锅”，并确认是食品级、无铅的陶器。|Season it by boiling water in it a few times, and make sure it is food-safe, lead-free clay.']],
    year: 1910, place: ['墨西哥城|Mexico City, Mexico', 19.43, -99.13],
    hist: '在墨西哥的乡村，人们用陶土锅煮加了肉桂和 piloncillo 的咖啡已经有很长的历史。传统的说法把它和墨西哥革命（1910 年代）联系在一起：据说随军的妇女（soldaderas）用陶罐煮这种甜咖啡给士兵提神。这个说法很流行，但没有确切的记录。|In rural Mexico, coffee boiled in clay pots with cinnamon and piloncillo has a long history. Tradition links it to the Mexican Revolution of the 1910s: the women who travelled with the armies (soldaderas) are said to have brewed this sweet coffee in clay pots to keep the soldiers going. The story is popular, but there is no firm record.',
    facts: ['Piloncillo 是把甘蔗汁煮浓后倒进锥形模具做成的，带糖蜜和焦糖味。|Piloncillo is made by boiling cane juice down and pouring it into cone-shaped moulds; it tastes of molasses and caramel.', '有些家庭还会加橙皮、丁香或八角。|Some families also add orange peel, cloves or star anise.', '墨西哥常用的是锡兰肉桂，比较软、香味比较柔和。|Mexican cooks usually use Ceylon cinnamon, which is softer and milder.'],
    safety: '炉火和滚水要小心；陶锅很重、很烫，要用隔热手套。只用标明“食品级、无铅”的陶器煮东西。含咖啡因和糖，小孩不宜。|Mind the flame and the boiling water; a clay pot is heavy and very hot, so use oven gloves. Only cook in clay marked food-safe and lead-free. It contains caffeine and sugar, not for children.',
    quiz: [['Piloncillo 是什么？|What is piloncillo?', ['锥形的未精制红糖|Unrefined cane sugar in a cone', '一种咖啡豆|A kind of coffee bean', '陶土杯|A clay cup'], 0, '甘蔗汁煮浓后倒进模具做成。|Cane juice boiled down and set in a mould.'], ['为什么关火后才放咖啡粉？|Why is the coffee added after the heat goes off?', ['避免把咖啡煮得太苦|To avoid boiling it bitter', '让糖结冰|So the sugar freezes', '让陶锅变色|To colour the pot'], 0, '约 90 °C 浸泡比沸腾温和。|Steeping at about 90 °C is gentler than boiling.'], ['这种做法属于哪一类萃取？|What kind of brewing is this?', ['浸泡式|Immersion', '加压式|Pressure', '冷萃|Cold brew'], 0, '粉和水一起泡几分钟，再过滤。|Grounds and water steep together, then are strained.']],
    wiki: ['Café de olla', '陶罐咖啡'], media: 'cafe de olla clay pot cinnamon piloncillo',
    ctrl: { n: '浸泡时间|Steep time', min: 1, max: 15, step: 1, val: 6, unit: 'min' },
    more: [{ id: 'pil', e: '🍯', n: 'Piloncillo（每升）|Piloncillo (per litre)', min: 0, max: 120, step: 10, val: 70, unit: 'g' }],
    out: function (v, S) {
      var m = olla(v, S);
      return [['口感|Taste', m.taste], ['萃取率|Extraction', '约 ' + m.E.toFixed(0) + ' %|about ' + m.E.toFixed(0) + ' %'], ['甜度|Sweetness', m.sweet], [L_CAF, cafTxt(90) + '（每杯约 240 ml）|' + cafTxt(90).split('|')[1] + ' (per 240 ml mug)']];
    },
    chain: ['水 + 肉桂 + piloncillo|Water + cinnamon + piloncillo', '加热溶糖|Heat to dissolve', '关火泡咖啡|Steep the coffee off the heat', '过滤进陶杯|Strain into clay mugs'],
    view: camFor(-1.6, 1.75, 0, 2.2, 0.0, [0.3, 0.42, 1]), powerAt: 1,
    steps: [
      stp('陶土锅里倒入约 1 升水，放进一根肉桂条和一块锥形的 piloncillo。|About a litre of water goes into the clay pot, then a cinnamon stick and a cone of piloncillo.', 0, camFor(-1.6, 1.1, 0, 2.4, -0.2, [0.3, 0.5, 1]), { d: 8 }),
      stp('开火加热：piloncillo 慢慢溶化，肉桂的香味溶进热水，水变成琥珀色，快要沸腾。|The flame goes on: the piloncillo slowly dissolves, the cinnamon scents the water, which turns amber and nears the boil.', 1, camFor(-1.6, 0.9, 0, 2.2, -0.2, [0.3, 0.45, 1]), { d: 7 }),
      stp('X 光：关火后放入咖啡粉，搅一下，泡几分钟。陶锅里粉在热水中翻动，把咖啡溶出来。拖动滑块改变浸泡时间。|X-ray: off the heat, the coffee goes in, is stirred once and steeps. Inside the clay pot the grounds tumble in the hot water and release the coffee. Drag the slider to change the steep time.', 2, camFor(-1.5, 0.2, 0.3, 1.8, -0.35, [0.12, 0.3, 1]), { xray: true, d: 9 }),
      stp('显微镜看一粒咖啡粉：浸泡越久，溶出的物质越多。' + C.key + '|One ground under the microscope: the longer it steeps, the more dissolves. ' + C.key.split('|')[1], 2, lensCam(OLP), { d: 7 }),
      stp('用长柄勺把咖啡舀起，经过细网筛倒进小陶杯，上桌时插一根肉桂条。|The coffee is ladled through a fine sieve into a small clay mug and served with a cinnamon stick.', 3, camFor(-1.4, 1.7, 0, 2.0, 0.2, [0.3, 0.42, 1]), { d: 9 })
    ],
    sound: 'boil', loud: function (S) { return S.step === 1 ? 0.6 : S.step === 2 ? 0.15 : 0; },
    build: function (K, S) {
      counter(K, '#c7b096', '#e9dccb');
      var M = K.m, m = olla(S.v, S);
      var heat = function (S2) { return S2.step === 0 ? clamp((S2.f - 0.8) * 5) * 0.6 : S2.step === 1 ? 1 : 0; };
      var st = stove(K, OS, heat), top = st.top;
      var kettle = D.tool(K, 'kettle', [0.35, 0, -1.1]);
      var ladle = D.tool(K, 'ladle', [OS[0] + 0.15, top + 0.7, OS[2]], { col: '#2a1408' });
      var clay = M.matte('#a4532c', { roughness: 0.8 });
      var B = D.make(K, S, { v: 'olla', pos: [OS[0], top, OS[2]], col: '#a4532c', L: [
        { n: '水 → 咖啡|Water → coffee', c: '#9ccbe8', ml: 900, at: [0, 0.04, 0.4], src: kettle, sr: 0.04, sc: '#cfeaff' }] });
      [-1, 1].forEach(function (sd) { K.torus(0.11, 0.035, clay, [OS[0] + sd * 0.68, top + 0.8, OS[2]], { rz: sd * 0.3, shell: true }); });
      K.torus(0.66, 0.04, M.matte('#e9d2a8'), [OS[0], top + 0.75, OS[2]], { rx: PI / 2, shell: true });
      /* the clay mug and the sieve */
      var B2 = D.make(K, S, { v: 'jarr', pos: OJ, k: 0.8, col: '#a85a30', band: '#f1e3c4', L: [
        { n: '陶罐咖啡|Café de olla', c: '#2a1408', ml: 200, at: [4, 0.2, 0.85], src: ladle, sr: 0.03 }] });
      var sieve = K.group([OJ[0], B2.V.top + 0.12, OJ[2]]);
      K.dome(0.3, M.metal('#c3c8ce', { own: true, transparent: true, opacity: 0.6, roughness: 0.5 }), [0, 0, 0], { p: sieve, rx: PI });
      K.torus(0.3, 0.02, M.steel(), [0, 0, 0], { p: sieve, rx: PI / 2 });
      K.rod([0.3, 0, 0], [0.95, 0.12, 0.25], 0.025, M.steel(), { p: sieve });
      var raftS = K.cyl(0.2, 0.2, 0.04, C.mats(K).grounds, [0, -0.12, 0], { p: sieve });
      /* plate with cinnamon and piloncillo, which go into the pot */
      dish(K, [0.35, 0, 0.75], 0.42, '#efe3cf');
      var cin = D.cinnamon(K, [0, 0, 0], 0.7, 0, 0), pilG = K.group([0, 0, 0]);
      var pilM = K.cyl(0.001, 0.15, 0.3, M.matte('#6e3b16', { roughness: 0.9 }), [0, 0.15, 0], { p: pilG });
      var cin2 = D.cinnamon(K, [OJ[0] + 0.15, 1.45, OJ[2] + 0.05], 0.75, 0.4, 1.25);
      /* coffee grounds: falling, floating, then tumbling inside */
      var bag = K.group([OS[0] + 0.25, top + 1.5, OS[2] + 0.1]);
      K.lathe([[0.001, 0], [0.18, 0.02], [0.2, 0.3], [0.16, 0.38]], M.fabric('#c9b48d'), null, { p: bag });
      var CP = [OS[0], 0, OS[2]], lvl = 0;
      sprinkle(K, 60, '#3b2314', 0.06, [OS[0] + 0.15, top + 1.45, OS[2] + 0.1], [OS[0], top + 0.85, OS[2]], function (S2) { return stepIs(S2, 2, 0.04, 0.24) ? 1 : 0; });
      var raft = K.cyl(0.55, 0.55, 0.05, C.mats(K).grounds, [OS[0], 0, OS[2]], { cast: false });
      K.particles(70, '#3b2314', 0.06, function (i, v, S2) {
        if (S2.step !== 2 || S2.f < 0.2) return false;
        var a = rnd(i) * 6.28 + S2.t * (0.4 + rnd(i + 1) * 0.6), r = 0.12 + rnd(i + 2) * 0.45, h = rnd(i + 3);
        v.set(CP[0] + Math.cos(a) * r, top + 0.2 + h * (lvl - 0.25) + Math.sin(S2.t * 2 + i) * 0.03, CP[2] + Math.sin(a) * r);
      }, { o: 1 });
      K.particles(40, '#e99a3a', 0.07, function (i, v, S2) {
        if (!S2.xray || S2.step > 2) return false;
        var u = H.frac(S2.t * 0.3 + rnd(i)), a = rnd(i + 1) * 6.28 + u * 3, r = 0.05 + u * 0.45;
        v.set(CP[0] + 0.1 + Math.cos(a) * r, top + 0.25 + u * (lvl - 0.3), CP[2] + Math.sin(a) * r);
      }, { tex: 'spark', o: 0.8 });
      K.bubbles([OS[0], top + 0.2, OS[2]], 0.42, 0.6, function (S2) { return S2.step === 1 ? 0.3 + S2.f * 0.7 : 0; }, { n: 50 });
      K.steam([OS[0], top + 1.05, OS[2]], function (S2) { return S2.step === 1 ? 0.3 + S2.f * 0.7 : S2.step === 2 ? 0.4 : 0; }, { h: 1.0, r: 0.3, n: 30 });
      D.hot(K, B2, function (S2) { return S2.step === 4 && !S2.xray ? 0.5 : 0; });
      /* wooden spoon for stirring */
      var spoonW = K.group([0, 0, 0]);
      K.rod([0, 0, 0], [0.2, 1.05, 0], 0.03, M.wood('#9a6a3a'), { p: spoonW });
      K.ball(0.1, M.wood('#9a6a3a'), [0, 0, 0], { p: spoonW, s: [1, 1.5, 0.4] });
      K.label('肉桂条|Cinnamon stick', [0.15, 0.45, 0.9], { from: 0, to: 0 });
      K.label('Piloncillo 糖锥|Piloncillo cone', [0.6, 0.6, 0.6], { from: 0, to: 0 });
      K.label('咖啡粉在热水里翻动|Grounds tumbling in hot water', [OS[0], top + 0.45, OS[2] + 0.4], { xray: true });
      K.label('细网筛|Fine sieve', [OJ[0] - 0.4, B2.V.top + 0.3, OJ[2]], { from: 4 });
      D.panel(K, S, B2, OL.pp, OL.pw, OL.ph, { ry: OL.ry, when: function (S2) { return S2.xray && S2.step === 4; } });
      C.micro(K, S, OLP, 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 22); });
      var w = new T.Color('#9ccbe8'), amb = new T.Color('#b97a33'), cof = new T.Color(), cc = new T.Color(), sa = 0;
      K.on(function () {
        m = olla(S.v, S);
        lvl = B.topY;
        var wy = top + B.topY;
        /* colour: water → piloncillo amber → coffee */
        var a = S.step === 1 ? S.f : S.step > 1 ? 1 : 0;
        var c = S.step === 2 ? stepK(S, 2, 0.25, 0.95) : S.step > 2 ? 1 : 0;
        C.brewColor(cof, clamp(0.45 + m.E / 40), m.E);
        cc.copy(w).lerp(amb, clamp(a * (0.3 + m.pil / 120))).lerp(cof, c);
        B.L[0].c0.copy(cc); B.L[0].c1.copy(cc);
        /* cinnamon and piloncillo: on the plate, then into the pot */
        var dropC = stepK(S, 0, 0.42, 0.6), dropP = stepK(S, 0, 0.6, 0.78);
        var fl = S.step >= 1 || dropC >= 1;
        cin.position.set(fl ? OS[0] + 0.15 : 0.2 + (OS[0] + 0.15 - 0.2) * dropC, fl ? wy + 0.03 : 0.12 + Math.sin(dropC * PI) * 1.2 + dropC * (top + 1.0 - 0.12), fl ? OS[2] - 0.1 : 0.78 + (OS[2] - 0.1 - 0.78) * dropC);
        cin.rotation.set(0, 0.5 + dropC * 0.6, fl ? 0 : dropC * 0.8);
        var inP = S.step >= 1 || dropP >= 1, dis = S.step === 1 ? S.f : S.step > 1 ? 1 : 0;
        pilG.position.set(inP ? OS[0] - 0.2 : 0.55 + (OS[0] - 0.2 - 0.55) * dropP, inP ? top + 0.15 : 0.06 + Math.sin(dropP * PI) * 1.2 + dropP * (top + 0.5), inP ? OS[2] + 0.1 : 0.68 + (OS[2] + 0.1 - 0.68) * dropP);
        var ps = clamp(1 - dis * (0.4 + m.pil / 120)) * Math.min(1, 0.2 + m.pil / 80);
        pilG.scale.setScalar(Math.max(0.01, ps)); pilG.visible = ps > 0.03;
        pilM.visible = !inP || S.xray || S.step === 0;
        /* grounds */
        bag.visible = stepIs(S, 2, 0, 0.3) && !S.xray;
        var fr = S.step === 2 ? clamp((S.f - 0.18) / 0.1) * (1 - clamp((S.f - 0.5) / 0.3)) : 0;
        raft.visible = fr > 0.02; raft.position.y = wy + 0.01; raft.scale.set(fr, 1, fr);
        /* stirring */
        var stir = stepIs(S, 2, 0.28, 0.5) || stepIs(S, 1, 0.2, 0.5);
        spoonW.visible = stir; if (stir) sa += S.dt * 4;
        spoonW.position.set(OS[0] + Math.cos(sa) * 0.3, top + 0.25, OS[2] + Math.sin(sa) * 0.3);
        spoonW.rotation.set(0, -sa, -0.2);
        /* the ladle only appears for serving; the sieve holds a few grounds */
        ladle.g.visible = S.step >= 4;
        sieve.visible = S.step >= 4;
        raftS.visible = S.step >= 4 && B2.L[0].p > 0.2; raftS.scale.set(1, 1, 1);
        cin2.visible = S.step >= 4 && S.f > 0.88;
        B2.L[0].c0.copy(cof); B2.L[0].c1.copy(cof);
      });
    }
  });

  /* ======================================================================================
     EGG COFFEE (Hanoi)
     ====================================================================================== */
  var EBATH = ['不用热水碗|No hot-water bowl', '放在热水碗里 ✓|Sitting in hot water ✓'];
  function eggc(v, S) {
    var t = v, bath = X(S, 'bath', 1), g = 1 - Math.exp(-t / 1.6);
    var vol = 30 + 45 * g;
    return { t: t, g: g, bath: bath, vol: vol, coffee: 50,
      state: t < 0.3 ? '还是蛋黄和炼乳的液体|Still runny yolk and condensed milk' : g < 0.45 ? '起泡但很稀，会沉进咖啡|Frothy but thin; it sinks into the coffee' : g < 0.8 ? '浅黄、像蛋奶酱|Pale, like custard' : '又厚又绵，能浮在咖啡上 ✓|Thick and airy, floats on the coffee ✓',
      temp: bath ? '约 60–65 °C|about 60–65 °C' : '约 45–50 °C|about 45–50 °C' };
  }
  var EP = [-0.45, 0.06, 0.4];
  var LE = lay('eggc', EP, 1, { lens: [0.8, 1.95, 0.9] });
  var EB = [1.0, 0, -0.45];
  H.item({
    id: 'egg-coffee', room: 'world', e: '🥚', n: '鸡蛋咖啡（越南河内）|Egg coffee (Hanoi)',
    what: '越南河内的特色咖啡：把蛋黄和炼乳打成又厚又绵、像蛋奶酱的泡沫，铺在一小杯很浓的热咖啡上。杯子常放在一碗热水里保温，用小勺挖着吃、再喝下面的咖啡。|A Hanoi speciality: egg yolk whisked with sweetened condensed milk into a thick, airy, custard-like foam, spooned over a small cup of very strong hot coffee. The cup often sits in a bowl of hot water to stay warm; you spoon up the foam and sip the coffee beneath.',
    how: '蛋黄里的蛋白质和卵磷脂能把打进去的空气小泡包住，炼乳的糖让泡沫更稠、更稳定，所以它能像一层奶油一样浮在咖啡上。打得越久，泡沫越浅色、越轻、越厚。咖啡要很浓（通常用越南滴漏壶 phin 慢慢滴），才能穿过甜甜的泡沫仍然尝得到咖啡味。下面的热水碗让这一小杯在慢慢吃的时候不会变凉。|Proteins and lecithin in the yolk wrap around the whipped-in air bubbles, and the sugar in condensed milk makes the foam thicker and more stable, so it floats on the coffee like a layer of cream. The longer you whisk, the paler, lighter and thicker it gets. The coffee must be very strong (usually dripped slowly through a Vietnamese phin) so it still tastes of coffee under the sweet foam. The hot-water bowl keeps the small cup warm while you take your time.',
    nums: [['蛋黄|Egg yolk', '1 个巴氏杀菌鸡蛋的蛋黄（或巴氏杀菌蛋黄液）|1 yolk from a pasteurised egg (or pasteurised liquid yolk)'], ['炼乳|Condensed milk', '约 2 茶匙（约 15–20 g）|about 2 tsp (about 15–20 g)'], ['咖啡|Coffee', '约 40–60 ml 很浓的滴漏咖啡|about 40–60 ml of very strong phin coffee'], ['打发|Whisking', '电动约 3–5 分钟|about 3–5 min with a mixer'], ['保温|Keeping warm', '杯子放在一碗热水里|the cup sits in a bowl of hot water']],
    gear: '越南滴漏壶（phin）、深烘咖啡粉、小杯、装热水的碗、巴氏杀菌鸡蛋（或巴氏杀菌蛋黄液）、炼乳、小碗和打蛋器（或电动打蛋器）、小勺|A Vietnamese phin filter, dark-roast coffee, a small cup, a bowl of hot water, a pasteurised egg (or pasteurised liquid yolk), condensed milk, a small bowl and whisk (or hand mixer), a teaspoon',
    method: ['用 phin 慢慢滴出约 50 ml 很浓的咖啡，杯子放在一碗热水里。|Drip about 50 ml of very strong coffee through a phin into a small cup sitting in a bowl of hot water.', '用巴氏杀菌的鸡蛋（包装上会写已杀菌）或巴氏杀菌蛋黄液。把蛋黄放进小碗。|Use a pasteurised egg (the label says it has been treated) or pasteurised liquid yolk. Put the yolk in a small bowl.', '加入约 2 茶匙炼乳，用打蛋器快速打约 3–5 分钟，打到颜色很浅、又厚又绵。|Add about 2 tsp condensed milk and whisk hard for about 3–5 minutes, until very pale, thick and airy.', '用勺子把蛋奶泡沫轻轻铺在咖啡上。|Spoon the egg foam gently over the coffee.', '先用小勺挖着吃泡沫，再喝咖啡，或者拌在一起。|Eat the foam with a teaspoon, then sip the coffee, or stir them together.'],
    fixes: [['泡沫沉进咖啡|The foam sinks into the coffee', '再多打几分钟，打到很稠、能堆起来。|Whisk a few minutes more, until thick enough to pile up.'], ['有蛋腥味|It tastes eggy', '只用蛋黄，多打一会，咖啡要够浓。|Use only the yolk, whisk longer and make the coffee strong enough.'], ['很快就凉了|It cools fast', '杯子放在热水碗里，杯子先温热。|Sit the cup in hot water and warm it first.']],
    year: 1946, place: ['越南河内|Hanoi, Vietnam', 21.03, 105.85],
    hist: '传统的说法是：1940 年代中期，河内牛奶短缺，一位在酒店工作的调酒师用打发的蛋黄代替牛奶加进咖啡，后来他的家人开了咖啡馆，鸡蛋咖啡就成了河内的特色。细节以家族的说法为主。|The traditional story says that in the mid-1940s, when milk was scarce in Hanoi, a bartender working at a hotel whipped egg yolk to use in coffee in place of milk; his family later opened a café, and egg coffee became a Hanoi speciality. The details come mainly from the family\'s own account.',
    facts: ['越南的咖啡大多是罗布斯塔豆，味道浓、苦，正好配甜的蛋奶泡沫。|Most Vietnamese coffee is Robusta: strong and bitter, a good match for the sweet egg foam.', '在河内也能吃到“鸡蛋可可”和冰的鸡蛋咖啡。|In Hanoi you can also find egg cocoa and iced egg coffee.', '它常被形容为“喝的提拉米苏”。|It is often described as a drinkable tiramisu.'],
    safety: '这道饮品里的蛋黄没有煮熟。生蛋可能带有沙门氏菌，新鲜、蛋壳完整或倒上热咖啡都不能保证安全，所以要用巴氏杀菌的鸡蛋或巴氏杀菌蛋制品（美国 FDA 建议）。做好马上吃。小孩、老人、孕妇和免疫力弱的人风险更高。热咖啡和热水碗很烫。含咖啡因。|The yolk in this drink is not cooked. Raw egg can carry Salmonella, and a fresh, uncracked shell or hot coffee poured on top does not make it safe, so use pasteurised eggs or pasteurised egg products (US FDA advice). Serve it straight away. Children, older adults, pregnant women and people with weakened immune systems are at greater risk. The coffee and the hot-water bowl are hot. Contains caffeine.',
    quiz: [['鸡蛋咖啡用的是蛋的哪部分？|Which part of the egg goes in egg coffee?', ['蛋黄|The yolk', '蛋白|The white', '蛋壳|The shell'], 0, '蛋黄和炼乳一起打发。|The yolk is whisked with condensed milk.'], ['做鸡蛋咖啡，哪种蛋最安全？|Which eggs make egg coffee safest?', ['巴氏杀菌的鸡蛋或蛋制品|Pasteurised eggs or egg products', '刚买的新鲜鸡蛋|Any freshly bought egg', '蛋壳没有裂的鸡蛋|Any egg with an uncracked shell'], 0, '蛋黄没有煮熟，所以 FDA 建议用巴氏杀菌的蛋或蛋制品；新鲜或蛋壳完整都不够。|The yolk is not cooked, so the FDA advises pasteurised eggs or egg products; fresh or uncracked is not enough.'], ['为什么杯子要放在热水碗里？|Why does the cup sit in a bowl of hot water?', ['保温|To keep it warm', '让泡沫变冷|To cool the foam', '为了好看|Just for looks'], 0, '一小杯慢慢吃，很容易变凉。|A small cup eaten slowly cools quickly.']],
    wiki: ['Egg coffee', '鸡蛋咖啡'], media: 'ca phe trung egg coffee hanoi',
    ctrl: { n: '打发时间|Whisking time', min: 0, max: 6, step: 0.5, val: 4, unit: 'min' },
    more: [{ id: 'bath', e: '♨️', n: '热水碗|Hot-water bowl', min: 0, max: 1, step: 1, val: 1, names: EBATH }],
    out: function (v, S) {
      var m = eggc(v, S);
      return [['蛋奶泡沫|Egg foam', m.state], ['泡沫约|Foam, about', Math.round(m.vol) + ' ml'], ['5 分钟后温度|Temperature after 5 min', m.temp], [L_CAF, cafTxt(110)]];
    },
    chain: ['滴出浓咖啡|Drip strong coffee', '蛋黄 + 炼乳打发|Whisk yolk + condensed milk', '铺在咖啡上|Spoon onto the coffee', '热水碗保温|Kept warm in hot water'],
    view: LE.c.view, powerAt: 1,
    steps: [
      stp('小杯放在一碗热水里，越南滴漏壶（phin）慢慢滴出约 50 ml 很浓的咖啡。|The small cup sits in a bowl of hot water while a Vietnamese phin slowly drips about 50 ml of very strong coffee into it.', 0, camFor(-1.4, 0.75, 0, 1.9, 0.4, [0.3, 0.45, 1]), { d: 8 }),
      stp('另一个碗里：一个巴氏杀菌蛋的蛋黄加约 2 茶匙炼乳，快速打发。打进去的空气让它变浅、变厚。拖动滑块改变打发时间。|In another bowl, one pasteurised yolk and about 2 tsp of condensed milk are whisked hard. The air beaten in makes it paler and thicker. Drag the slider to change the whisking time.', 1, camFor(0.2, 1.9, 0, 1.6, -0.45, [0.2, 0.8, 1]), { d: 9 }),
      stp('用勺子把蛋奶泡沫一勺一勺铺在热咖啡上，像一层厚厚的奶油。|The egg foam is spooned onto the hot coffee, like a thick layer of cream.', 2, LE.c.build, { d: 8 }),
      stp('X 光侧视：下面是很浓的咖啡，上面是厚厚的蛋奶泡沫；杯子外面的热水让它保持温暖（橙色是热）。|X-ray side view: very strong coffee below, a thick egg foam above, and hot water around the cup keeping it warm (orange shows the heat).', 2, LE.c.xray, { xray: true }),
      stp('显微镜看蛋奶泡沫（示意）：空气小泡被蛋黄的蛋白质和卵磷脂（黄色）包住，糖让它稳定。|The egg foam under the microscope (illustration): air bubbles wrapped by yolk proteins and lecithin (yellow), steadied by sugar.', 3, LE.c.lens, { d: 8 })
    ],
    sound: 'drip', loud: function (S) { return S.step === 0 ? 0.5 : S.step === 1 ? 0.3 : 0; },
    build: function (K, S) {
      counter(K, '#5a4636', '#e7d8c0');
      var M = K.m, m = eggc(S.v, S), steel = M.steel();
      /* the hot-water bowl around the cup */
      var wb = bowl(K, [EP[0], 0, EP[2]], { r: 0.95, col: '#e9eef2' });
      wb.liqM.transparent = true; wb.liqM.opacity = 0.5; wb.liqM.color.set('#9fd3f5'); wb.liqM.depthWrite = false;
      /* phin on the cup: a fixed pour tool for the builder */
      var G = D.geom('eggc', EP, 1), phin = K.group([EP[0], EP[1] + G.top, EP[2]]);
      K.cyl(0.62, 0.62, 0.03, steel, [0, 0.015, 0], { p: phin });
      K.cyl(0.3, 0.27, 0.5, steel, [0, 0.27, 0], { p: phin, open: true, shell: true });
      K.cyl(0.32, 0.32, 0.07, steel, [0, 0.56, 0], { p: phin });
      K.cyl(0.06, 0.06, 0.05, steel, [0, 0.62, 0], { p: phin });
      var phinG = K.cyl(0.26, 0.26, 0.12, C.mats(K).grounds, [0, 0.08, 0], { p: phin });
      var phinW = K.cyl(0.26, 0.26, 0.25, M.water(0.5), [0, 0.27, 0], { p: phin, cast: false });
      var tipG = K.group([EP[0], EP[1] + G.top - 0.02, EP[2]]);
      var phinT = { g: phin, fixed: true, tips: [tipG], win: [] };
      var spoonT = D.tool(K, 'spoon', [EB[0] - 0.4, 0.55, EB[2] + 0.35], { col: '#f3d98a' });
      var eggTex = function (x, W) {
        topTex(x, W, { base: '#f7e3a4', edge: '#e6c66c', bubbles: 0.6 });
        for (var i = 0; i < 9; i++) { x.strokeStyle = 'rgba(205,160,70,.35)'; x.lineWidth = 7; x.beginPath(); x.arc(W / 2, W / 2, W * (0.06 + i * 0.045), i, i + 3.6); x.stroke(); }
        for (var j = 0; j < 260; j++) { x.fillStyle = 'rgba(120,70,30,' + (0.25 + rnd(j) * 0.3) + ')'; x.fillRect(W / 2 + (rnd(j + 1) - 0.5) * W * 0.3, W / 2 + (rnd(j + 2) - 0.5) * W * 0.3, 2, 2); }
      };
      var B = D.make(K, S, { v: 'eggc', pos: EP, col: '#fbfaf6', band: '#d9b65c', L: [
        { n: '很浓的咖啡|Very strong coffee', c: '#1f0d05', ml: function () { return m.coffee; }, at: [0, 0.12, 0.92], src: phinT, sr: 0.012 },
        { n: '蛋黄 + 炼乳泡沫|Yolk and condensed-milk foam', c: '#f3d98a', kind: 'foam', ml: function () { return m.vol * (0.35 + 0.65 * m.g); }, at: [2, 0.12, 0.9], src: spoonT, tex: eggTex, key: function () { return 'e'; }, mound: 0.08 }] });
      /* the whisking bowl, egg shells and condensed milk */
      var eb = bowl(K, EB, { r: 0.5, col: '#fbfaf6' });
      var wk = K.group([EB[0], 0.08, EB[2]]); wk.add(whisk(K, [0, 0, 0], 0.85));
      var yolk = K.ball(0.11, M.gloss('#f2a81a'), [EB[0], 0.2, EB[2]], { s: [1, 0.6, 1] });
      var shell = K.group([1.6, 0, 0.45]), shM = M.ceramic('#f7efe0');
      K.dome(0.16, shM, [0, 0.0, 0], { p: shell, rx: PI, s: [1, 1, 1] }).position.y = 0.16;
      K.dome(0.15, shM, [0.3, 0.15, 0.12], { p: shell, rx: PI * 0.8 });
      var can = D.tool(K, 'can', [1.7, 0, -0.65], { label: '#2f6db3', col: '#f3e2bd' });
      var milkS = C.pour(K, '#f3e2bd'), msTo = new T.Vector3(EB[0], 0.2, EB[2]);
      var water = K.particles(40, '#ff9a3a', 0.08, function (i, v, S2) {
        if (!S2.xray || !m.bath) return false;
        var a = rnd(i) * 6.28, u = H.frac(S2.t * 0.35 + rnd(i + 1)), r = 0.62 + rnd(i + 2) * 0.22 - u * 0.12;
        v.set(EP[0] + Math.cos(a) * r, 0.1 + u * 0.35, EP[2] + Math.sin(a) * r);
      }, { tex: 'spark', o: 0.9 });
      void water;
      K.steam([EP[0] + 0.55, 0.45, EP[2] + 0.3], function (S2) { return m.bath && !S2.xray ? 0.45 : 0; }, { h: 0.8, r: 0.2, n: 20 });
      D.hot(K, B, function (S2) { return S2.step >= 2 && !S2.xray ? 0.35 : 0; });
      D.spoon(K, [0.45, 0.02, 1.25], 2.7, 0.75);
      K.label('越南滴漏壶 phin|Vietnamese phin', [EP[0], 2.0, EP[2]], { from: 0, to: 0 });
      K.label('热水碗|Hot-water bowl', [EP[0] - 0.75, 0.7, EP[2] + 0.4], { from: 0, to: 2 });
      K.label('蛋黄 + 炼乳|Yolk + condensed milk', [EB[0], 1.35, EB[2]], { from: 1, to: 1 });
      K.label('蛋奶泡沫|Egg foam', [EP[0], 1.45, EP[2]], { xray: true });
      D.panel(K, S, B, LE.pp, LE.pw, LE.ph, { ry: LE.ry });
      D.lens(K, LE.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 36, col: '#eef4fa', r: [0.05, 0.1], shape: 'bubble', cnt: function () { return clamp(0.15 + m.g); } },
        { n: 60, col: '#f2c64a', r: [0.015, 0.03], shape: 'ball', sp: 0.5 },
        { n: 14, col: '#ffffff', r: [0.02, 0.03], shape: 'cube' }], { bg: '#fbefc9' });
      K.label('气泡＋蛋黄蛋白质（示意）|Bubbles and yolk proteins (illustration)', [LE.lp[0], LE.lp[1] - 0.72, LE.lp[2]], { from: 4, to: 4 });
      var yC = new T.Color('#f0a21a'), pC = new T.Color('#f8e6ae'), c1 = new T.Color(), c2 = new T.Color(), wa = 0;
      K.on(function () {
        m = eggc(S.v, S);
        wb.set(m.bath ? 0.75 : 0, 0, null, null);
        phin.visible = S.step === 0 || (S.step === 1 && S.f < 0.1);
        var dr = S.step === 0 ? S.f : 1; phinW.scale.y = Math.max(0.02, 1 - dr); phinW.position.y = 0.15 + 0.125 * (1 - dr);
        phinG.visible = true;
        /* whisking */
        var wp = S.step === 1 ? clamp((S.f - 0.3) / 0.6) : S.step > 1 ? 1 : 0, g = m.g * wp;
        var take = S.step === 2 ? stepK(S, 2, 0.1, 0.92) : S.step > 2 ? 1 : 0;
        var fill = S.step === 1 ? clamp(S.f / 0.3) : S.step > 1 ? 1 : 0;
        c1.copy(yC).lerp(pC, g); c2.copy(c1);
        eb.set(fill * 0.45 * (1 - take * 0.85), g * 0.9 * (1 - take), c1, c2);
        B.L[1].c0.copy(c2).lerp(pC, 0.4); B.L[1].c1.copy(B.L[1].c0);
        yolk.visible = stepIs(S, 1, 0, 0.12); yolk.position.y = 0.9 - S.f * 5;
        var wOn = S.step === 1 && S.f > 0.3 && S.f < 0.92 && S.v > 0;
        if (wOn) wa += S.dt * 9;
        wk.visible = S.step === 1;
        wk.position.set(EB[0] + Math.cos(wa) * 0.13 * (wOn ? 1 : 0), wOn ? 0.06 : 0.5, EB[2] + Math.sin(wa) * 0.13 * (wOn ? 1 : 0));
        wk.rotation.set(wOn ? 0.25 : -0.4, wa * 1.5, wOn ? 0.15 : 0.5);
        /* condensed milk from the can */
        var cm = stepIs(S, 1, 0.12, 0.3);
        can.g.position.set(cm ? EB[0] + 0.5 : 1.7, cm ? 0.75 : 0, cm ? EB[2] : -0.65); can.g.rotation.z = cm ? 1.75 : 0;
        can.g.updateMatrixWorld(true);
        milkS.set(can.tip, msTo, cm ? 1 : 0, 0.025);
      });
    }
  });

  /* ======================================================================================
     YUANYANG (Hong Kong)
     ====================================================================================== */
  function yy(v, S) {
    var share = v / 100, iced = X(S, 'iced', 0), liq = iced ? 170 : 165, milk = iced ? 45 : 40;
    var cof = liq * share, tea = liq - cof;
    return { share: share, iced: iced, cof: cof, tea: tea, milk: milk, total: cof + tea + milk,
      caf: cof * 0.55 + tea * 0.22,
      taste: share < 0.15 ? '几乎是港式奶茶|Almost plain milk tea' : share <= 0.4 ? '茶香和咖啡香都在 ✓|Both tea and coffee come through ✓' : '咖啡味盖过茶|Coffee drowns the tea' };
  }
  var YP = [-0.4, 0, 0.35];
  var LYh = lay('hk', YP, 1), LYi = lay('tall', YP, 1);
  H.item({
    id: 'yuanyang', room: 'world', e: '🇭🇰', n: '鸳鸯（咖啡奶茶）|Yuanyang (coffee with milk tea)',
    what: '香港茶餐厅的经典饮品：港式奶茶加咖啡，常见约七分奶茶、三分咖啡。热的用厚厚的瓷杯，冰的叫“冻鸳鸯”。名字来自总是成双成对的鸳鸯：两种不同的饮品配在一起。|A classic of Hong Kong cafés (cha chaan teng): Hong Kong-style milk tea mixed with coffee, commonly about seven parts milk tea to three parts coffee. Hot, it comes in a thick china cup; iced, it is "dung yuanyang". The name comes from mandarin ducks, which always appear in pairs: two different drinks matched together.',
    how: '港式奶茶用几种红茶拼配，煮得很浓，再用细布袋（俗称“丝袜”）反复过滤，让茶又滑又香，然后加淡奶（无糖炼奶）。咖啡也要够浓，才不会被奶茶盖过。混合以后，牛奶里的蛋白质会和茶里的单宁结合，让苦涩变柔和；茶的香气、咖啡的焙烤香和奶的厚度叠在一起。调整咖啡的比例，就能决定哪一边的味道更突出。|Hong Kong milk tea uses a blend of black teas brewed very strong and strained again and again through a fine cloth bag (nicknamed the "silk stocking") so it is smooth and fragrant; then evaporated milk is added. The coffee must be strong too, or the milk tea hides it. Once mixed, milk proteins bind the tea\'s tannins and soften the astringency, and tea aroma, roasted coffee notes and creamy milk stack together. Changing the coffee share decides which side comes through more.',
    nums: [['比例|Ratio', '约 7 份奶茶 : 3 份咖啡|about 7 parts milk tea : 3 parts coffee'], ['红茶|Black tea', '浓煮约 5–8 分钟，用布袋过滤|brewed strong for about 5–8 min, strained through cloth'], ['淡奶|Evaporated milk', '约 40–50 ml 一杯|about 40–50 ml per cup'], ['咖啡|Coffee', '较浓的滴滤或手冲咖啡|strong filter coffee'], ['杯子|Cup', '约 220 ml 厚瓷杯；冰的用高玻璃杯|a thick 220 ml china cup; iced in a tall glass']],
    gear: '红茶（拼配）、细布过滤袋、两个壶、淡奶、浓咖啡、糖、厚瓷杯或高玻璃杯、冰块|Black tea blend, a fine cloth filter bag, two pots, evaporated milk, strong coffee, sugar, a thick china cup or tall glass, ice',
    method: ['红茶加水煮约 5 分钟，倒过布袋过滤到另一个壶，来回几次。|Simmer the black tea about 5 minutes and pour it through the cloth bag into another pot, back and forth a few times.', '冲一杯较浓的咖啡。|Brew a strong cup of coffee.', '杯里先放约 40 ml 淡奶（想要甜就加糖）。|Put about 40 ml evaporated milk in the cup (add sugar if you like it sweet).', '倒入约七分的热奶茶，再倒入约三分的咖啡。|Pour in about seven parts hot tea, then about three parts coffee.', '要冰的：先把奶茶和咖啡放凉，倒进装满冰块的高杯里。|For iced: cool the tea and coffee first and pour over a tall glass full of ice.'],
    fixes: [['喝不出咖啡味|Can\'t taste the coffee', '咖啡比例调高一点，或把咖啡冲浓一点。|Raise the coffee share or brew the coffee stronger.'], ['太涩|Too astringent', '茶别煮太久；多一点淡奶。|Don\'t stew the tea too long; add a little more evaporated milk.'], ['冰的变得很淡|The iced one tastes watery', '茶和咖啡都冲浓一点，先放凉再加冰。|Brew both stronger and cool them before adding ice.']],
    year: 1952, place: ['香港|Hong Kong, China', 22.28, 114.16],
    hist: '一般认为鸳鸯在 1950 年代前后出现在香港的大排档和茶餐厅，最早由谁调出来已经说不清。它和港式奶茶、丝袜过滤一起，成了香港街头饮食文化的代表之一。|Yuanyang is generally thought to have appeared around the 1950s at Hong Kong\'s open-air food stalls (dai pai dong) and cafés; who first mixed it is no longer known. Together with milk tea and the "silk stocking" filter, it became one of the symbols of Hong Kong street food culture.',
    facts: ['所谓“丝袜”其实是细布做的滤袋，用久了被茶染成深褐色，看起来像丝袜。|The "silk stocking" is really a fine cloth bag; stained brown by years of tea, it looks like a stocking.', '香港奶茶的制作技艺已被列入香港的非物质文化遗产清单。|The making of Hong Kong-style milk tea is on Hong Kong\'s list of intangible cultural heritage.', '有人把咖啡和茶的比例反过来，叫法各店不同。|Some shops flip the ratio; names vary from shop to shop.'],
    safety: '煮茶和倒茶时液体滚烫，过滤袋和壶都很热。咖啡加茶的咖啡因不少，小孩和孕妇少喝；冰饮别一口气喝太快。|The tea is scalding while it is brewed and poured, and the bag and pots are hot. Coffee plus tea adds up to a fair amount of caffeine: limit it for children and in pregnancy. Don\'t gulp iced drinks too fast.',
    quiz: [['鸳鸯是哪两种饮品混在一起？|Which two drinks make a yuanyang?', ['港式奶茶和咖啡|Hong Kong milk tea and coffee', '可乐和咖啡|Cola and coffee', '豆浆和茶|Soy milk and tea'], 0, '常见约七分奶茶、三分咖啡。|Commonly about seven parts milk tea to three parts coffee.'], ['“丝袜奶茶”的丝袜是什么？|What is the "silk stocking" in silk-stocking milk tea?', ['细布滤袋|A fine cloth filter bag', '真的丝袜|A real stocking', '一种茶叶|A kind of tea leaf'], 0, '被茶染成褐色，看起来像丝袜。|Stained brown by tea, it looks like a stocking.'], ['为什么叫“鸳鸯”？|Why is it called yuanyang (mandarin ducks)?', ['两种不同的东西配成一对|Two different things paired together', '因为它是绿色的|Because it is green', '因为要用鸭蛋|Because it uses duck eggs'], 0, '鸳鸯总是成双成对出现。|Mandarin ducks always appear in pairs.']],
    wiki: ['Yuenyeung (drink)', '鸳鸯 (饮品)'], media: 'yuenyeung hong kong coffee tea drink',
    ctrl: { n: '咖啡占多少|Coffee share', min: 0, max: 60, step: 10, val: 30, unit: '%' },
    more: [{ id: 'iced', e: '🧊', n: '热还是冰|Hot or iced', min: 0, max: 1, step: 1, val: 0, names: ['热（厚瓷杯）|Hot (thick china cup)', '冰（冻鸳鸯）|Iced (dung yuanyang)'] }],
    out: function (v, S) {
      var m = yy(v, S);
      return [['奶茶 : 咖啡|Milk tea : coffee', Math.round(100 - v) + ' : ' + Math.round(v)], ['味道|Taste', m.taste], [L_TOTAL, mlTxt(m.total)], [L_CAF, cafTxt(m.caf)]];
    },
    chain: ['浓红茶 + 布袋过滤|Strong tea + cloth filter', '加淡奶|Add evaporated milk', '加咖啡|Add coffee', '鸳鸯|Yuanyang'],
    view: LYi.c.view, powerAt: 1,
    steps: [
      stp('浓浓的红茶倒过细布滤袋（“丝袜”），来回过滤几次，茶变得又滑又香。|Strong black tea is poured through the fine cloth bag (the "silk stocking") a few times, which makes it smooth and fragrant.', 0, camFor(0.1, 2.0, 0, 2.6, -0.7, [0.3, 0.35, 1]), { d: 8 }),
      stp('杯里先倒入淡奶，再倒入热奶茶。冰的版本先放满冰块。|Evaporated milk goes into the cup first, then the hot tea. For the iced version the glass is filled with ice first.', 1, LYi.c.build, { d: 9 }),
      stp('再倒入浓咖啡：常见约七分奶茶、三分咖啡。拖动滑块改变咖啡的比例。|Then strong coffee: usually about seven parts milk tea to three parts coffee. Drag the slider to change the coffee share.', 2, LYi.c.build, { d: 8 }),
      stp('X 光侧视（为了看清，把三样分开画，其实已经混在一起）：淡奶、奶茶和咖啡各占多少。|X-ray side view (drawn apart to show them; really they are mixed): how much evaporated milk, tea and coffee there is.', 2, LYi.c.xray, { xray: true }),
      stp('显微镜（示意）：牛奶的蛋白质（米色）抓住茶的单宁（红褐色），涩味变柔和；白色是奶油小油滴，深色是咖啡物质。|Microscope (illustration): milk proteins (beige) catch the tea\'s tannins (red-brown), softening the astringency; white dots are milk fat and dark ones coffee solids.', 3, LYi.c.lens, { d: 8 })
    ],
    sound: 'pour', loud: function (S) { return S.step <= 2 ? 0.5 : 0; },
    build: function (K, S) {
      counter(K, '#2f5d55', '#f1ece0');
      var M = K.m, m = yy(S.v, S), steel = M.steel();
      function drink(iced) {
        var tea = D.tool(K, 'pot', [1.25, 0, -0.85], { s: 0.95 });
        var cof = D.tool(K, 'pot', [1.55, 0, 0.15], { s: 0.75, mat: M.metal('#3b3f45', { roughness: 0.3 }) });
        var can = D.tool(K, 'can', [-1.5, 0, -0.55], { label: '#d9b43a', col: '#f4ead2' });
        var B = D.make(K, S, { v: iced ? 'tall' : 'hk', pos: YP, col: '#fbfaf6', sau: '#fbfaf6', band: iced ? null : '#2f6d4f',
          ice: iced ? { n: 6, at: [1, 0.0, 0.08], s: 0.3, per: 3, max: 6 } : null, L: [
            { n: '淡奶|Evaporated milk', c: '#f3e6c6', ml: function () { return m.milk; }, at: [1, 0.12, 0.32], src: can, sr: 0.03 },
            { n: '浓红茶|Strong black tea', c: '#8a3e12', ml: function () { return m.tea; }, at: [1, 0.42, 0.92], src: tea, sr: 0.035 },
            { n: '咖啡|Coffee', c: '#2a1408', ml: function () { return m.cof; }, at: [2, 0.12, 0.78], src: cof, sr: 0.03 }] });
        D.panel(K, S, B, LYi.pp, LYi.pw, LYi.ph, { ry: LYi.ry, note: '（实际已混在一起）|(mixed in the cup)', when: function (S2) { return S2.xray && !!m.iced === iced; } });
        return { B: B, tools: [tea, cof, can], iced: iced };
      }
      var dH = drink(false), dI = drink(true);
      /* the cloth "silk stocking" bag on a ring, dripping tea between two pots in step 0 */
      var bagG = K.group([1.05, 0, -0.75]);
      var potA = K.group([0, 0, 0], { p: bagG });
      K.lathe([[0.001, 0], [0.4, 0], [0.44, 0.06], [0.46, 0.9], [0.48, 0.95]], M.metal('#d8d2c2', { roughness: 0.35 }), null, { p: potA, shell: true });
      K.tube([[0.46, 0.75, 0], [0.7, 0.72, 0], [0.7, 0.3, 0], [0.46, 0.25, 0]], 0.04, M.black(), { p: potA, seg: 30 });
      var teaIn = K.cyl(0.42, 0.42, 0.6, M.gloss('#6a2c0c'), [0, 0.35, 0], { p: potA, cast: false });
      var sock = K.group([0, 1.35, 0], { p: bagG });
      K.torus(0.3, 0.025, steel, [0, 0, 0], { p: sock, rx: PI / 2 });
      K.lathe([[0.3, 0], [0.28, -0.25], [0.2, -0.6], [0.001, -0.72]], M.fabric('#9a6a3c'), null, { p: sock });
      K.rod([-0.3, 0, 0], [-0.85, 0.35, 0], 0.03, M.wood('#6b4426'), { p: sock });
      var potB = K.group([-0.15, 0, 0], { p: bagG });
      K.lathe([[0.001, 0], [0.3, 0], [0.34, 0.05], [0.36, 0.7], [0.38, 0.74]], M.metal('#d8d2c2', { roughness: 0.35 }), null, { p: potB });
      K.tube([[-0.3, 0.12, 0], [-0.5, 0.3, 0], [-0.6, 0.62, 0], [-0.66, 0.76, 0]], 0.035, M.metal('#d8d2c2'), { p: potB, seg: 30 });
      var potBtip = K.group([-0.67, 0.78, 0], { p: potB });
      var tPour = C.pour(K, '#7a3410'), tTo = new T.Vector3(1.05, 1.3, -0.75), drip = C.pour(K, '#6a2c0c'), dFrom = new T.Vector3(1.05, 0.62, -0.75), dTo = new T.Vector3(1.05, 0.5, -0.75);
      K.steam([1.05, 1.1, -0.75], function (S2) { return S2.step === 0 ? 0.6 : 0; }, { h: 0.9, r: 0.25, n: 24 });
      K.label('布袋（“丝袜”）|Cloth bag ("silk stocking")', [1.25, 2.3, -0.75], { from: 0, to: 0 });
      K.label('淡奶|Evaporated milk', [-1.5, 0.85, -0.55], { from: 1, to: 1 });
      K.label('咖啡|Coffee', [1.55, 1.1, 0.15], { from: 2, to: 2 });
      D.lens(K, LYi.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 30, col: '#fbf7ee', r: [0.025, 0.05], shape: 'ball', sp: 0.5 },
        { n: 34, col: '#e8d3ad', r: [0.02, 0.035], shape: 'ball' },
        { n: 30, col: '#8a3a16', r: [0.012, 0.022], shape: 'ball', sp: 0.3 },
        { n: 24, col: '#2a1408', r: [0.012, 0.02], shape: 'ball', cnt: function () { return clamp(m.share * 2.4); } }], { bg: '#c99a6a' });
      K.label('蛋白质抓住单宁（示意）|Proteins catch tannins (illustration)', [LYi.lp[0], LYi.lp[1] - 0.72, LYi.lp[2]], { from: 4, to: 4 });
      var hotSteam = D.hot(K, dH.B, function (S2) { return !m.iced && S2.step >= 1 && !S2.xray ? 0.45 : 0; });
      void hotSteam;
      var sp = new T.Vector3();
      K.on(function () {
        m = yy(S.v, S);
        [dH, dI].forEach(function (d) {
          var on = !!m.iced === d.iced;
          d.B.V.g.visible = on;
          if (!on) { d.tools.forEach(function (t) { t.g.visible = false; }); d.B.L.forEach(function (L) { L.streams.forEach(function (st) { st.s.m.visible = false; }); }); }
          if (on) mixAll(d.B, [0, 1, 2], [3.2, 1, 1]);
        });
        /* step 0: pour tea from the small pot through the bag, drip into the big pot */
        bagG.visible = S.step === 0;
        var k = winK(S, 0, 0.15, 0.85);
        potB.position.set(-0.15 + k * 0.1, 0.0 + k * 1.75, 0.0);
        potB.rotation.z = -1.0 * ease((k - 0.4) / 0.6);
        bagG.updateMatrixWorld(true);
        tPour.set(potBtip, tTo, S.step === 0 && k > 0.9 ? 1 : 0, 0.035);
        drip.set(dFrom, dTo, S.step === 0 && S.f > 0.25 && S.f < 0.95 ? 1 : 0, 0.02);
        teaIn.scale.y = 0.55 + (S.step === 0 ? S.f * 0.45 : 0.45); teaIn.position.y = 0.05 + 0.3 * teaIn.scale.y;
        void sp;
      });
    }
  });

  /* ======================================================================================
     IPOH WHITE COFFEE (Malaysia)
     ====================================================================================== */
  function ipoh(v, S) {
    var cm = v, pulls = X(S, 'pulls', 3);
    return { cm: cm, pulls: pulls, coffee: 150, froth: pulls * 4.5, total: 150 + cm + pulls * 4.5, caf: 150 * 0.6,
      sweet: cm < 5 ? '几乎不甜|Barely sweet' : cm < 20 ? '微甜|Lightly sweet' : cm <= 30 ? '甜、顺滑 ✓|Sweet and smooth ✓' : '很甜|Very sweet',
      frothTxt: pulls === 0 ? '没有泡沫，炼乳沉在杯底|No froth; the condensed milk sits at the bottom' : pulls < 3 ? '一点点泡沫|A little froth' : pulls <= 5 ? '一层绵密泡沫 ✓|A layer of fine froth ✓' : '泡沫很厚，咖啡变温|Thick froth; the coffee cools down' };
  }
  var IP = [0.25, 0, 0.55], IW = [-0.85, 0, -0.75];
  var LP = lay('kt', IP, 1);
  H.item({
    id: 'ipoh-white-coffee', room: 'world', e: '🤍', n: '怡保白咖啡|Ipoh white coffee',
    what: '马来西亚怡保的特色咖啡：咖啡豆用人造黄油（植物黄油）炒，不加或只加很少的糖，冲出来的咖啡颜色比一般南洋咖啡浅，再加炼乳，常常“拉”几次起泡。“白”指的是这种较浅、较少焦糖的炒法，不是说咖啡是白色的。|The speciality of Ipoh, Malaysia: the beans are roasted with margarine and little or no sugar, so the brew is lighter than ordinary kopi; it is served with sweetened condensed milk and often "pulled" a few times to froth it. "White" refers to this lighter, less caramelised roast, not to a white drink.',
    how: '一般南洋咖啡豆和糖一起炒，糖焦化成一层深色外衣，带来苦和焦香。白咖啡用人造黄油炒，油脂包在豆子外面，颜色较浅，味道比较顺、带奶油香。冲好以后加炼乳，再在杯子和钢杯之间从高处来回倒几次：混匀炼乳、降一点温，打进空气，表面形成一层细细的泡沫。|Ordinary kopi beans are roasted with sugar, which caramelises into a dark coat that brings bitterness and a burnt-sugar aroma. White coffee beans are roasted with margarine: the fat coats the beans, the colour stays lighter, and the taste is smoother with a buttery note. After brewing, condensed milk goes in and the coffee is poured from a height between the cup and a steel jug a few times: this mixes in the condensed milk, cools it a little and beats in air, leaving a fine froth on top.',
    nums: [['豆子|Beans', '用人造黄油炒（少糖或无糖）|roasted with margarine (little or no sugar)'], ['咖啡|Coffee', '约 150 ml，用布袋冲泡|about 150 ml, brewed in a cloth sock'], ['炼乳|Condensed milk', '约 20–30 ml|about 20–30 ml'], ['拉|Pulling', '来回约 3–5 次|about 3–5 times back and forth'], ['杯子|Cup', '约 200 ml 厚瓷杯|a thick 200 ml china cup']],
    gear: '白咖啡粉（人造黄油炒）、布袋、长嘴壶、炼乳、厚瓷杯、钢杯|White coffee grounds (margarine roast), a cloth sock filter, a long-spout pot, condensed milk, a thick china cup, a steel jug',
    method: ['把咖啡粉放进布袋，冲入刚滚的水，泡几分钟。|Put the grounds in the cloth sock, pour in just-boiled water and steep a few minutes.', '杯里先放约 25 ml 炼乳。|Put about 25 ml condensed milk in the cup.', '把约 150 ml 咖啡从壶里倒进杯子。|Pour about 150 ml of coffee from the pot into the cup.', '在杯子和钢杯之间从高处来回倒 3–5 次，起一层泡沫。|Pour between the cup and a steel jug from a height 3–5 times to raise a froth.', '趁热喝；也可以加冰做成冰白咖啡。|Drink it hot, or pour it over ice for iced white coffee.'],
    fixes: [['太甜|Too sweet', '少放炼乳，或说“少甜”。|Use less condensed milk, or ask for less sweet.'], ['没有泡沫|No froth', '倒的距离高一点，多拉几次。|Pour from higher and pull a few more times.'], ['炼乳沉在杯底|Condensed milk stays at the bottom', '要拉或搅匀。|Pull or stir it in.']],
    year: 1930, place: ['马来西亚怡保|Ipoh, Malaysia', 4.6, 101.08],
    hist: '怡保在二十世纪初因锡矿而繁荣，旧街场的华人咖啡店（多由海南人和广东人经营）开始用人造黄油炒豆，做出颜色较浅、加炼乳的咖啡，大约在二十世纪上半叶就有了名气。后来 “Ipoh white coffee” 成了这座城市的招牌，也有了速溶的版本。|Ipoh boomed on tin mining in the early 1900s. Chinese coffee shops in its Old Town, many run by Hainanese and Cantonese families, began roasting beans with margarine for a lighter brew served with condensed milk, and it was known by around the first half of the century. "Ipoh white coffee" later became the city\'s signature, and instant versions followed.',
    facts: ['“白”是指炒法比较浅，不是因为加了很多牛奶。|"White" refers to the lighter roast, not to lots of milk.', '人造黄油炒豆会让咖啡带一点奶油香和顺滑感。|Roasting with margarine gives a buttery aroma and a smooth feel.', '在怡保，白咖啡常配烤面包、咖椰和半熟蛋。|In Ipoh it is often enjoyed with toast, kaya and soft-boiled eggs.'],
    safety: '炒豆时锅和油很烫，会冒烟；“拉”咖啡时滚烫的液体可能溅出，要由熟练的大人来做。炼乳糖分高，含咖啡因，小孩不宜多喝。|The wok and fat are very hot and smoky while roasting; pulling sends scalding coffee through the air, so leave it to a practised adult. Condensed milk is very sugary and the drink contains caffeine: not much for children.',
    quiz: [['怡保白咖啡的“白”是指什么？|What does "white" mean in Ipoh white coffee?', ['豆子用人造黄油炒，颜色较浅|Beans roasted with margarine, so lighter', '咖啡是白色的|The coffee is white', '只加牛奶不加咖啡|Milk with no coffee'], 0, '较少焦糖，颜色比一般南洋咖啡浅。|Less caramelised, lighter than ordinary kopi.'], ['为什么要“拉”咖啡？|Why is the coffee "pulled"?', ['混匀、降温、起泡沫|To mix, cool and froth it', '为了让它变冷冻|To freeze it', '为了加盐|To add salt'], 0, '从高处倒会打进空气。|Pouring from a height beats in air.'], ['白咖啡通常加什么？|What is usually added to white coffee?', ['炼乳|Condensed milk', '酱油|Soy sauce', '柠檬汁|Lemon juice'], 0, '炼乳让它甜和顺滑。|Condensed milk makes it sweet and smooth.']],
    wiki: ['Ipoh white coffee', '怡保白咖啡'], media: 'ipoh white coffee cup',
    ctrl: { n: '炼乳|Condensed milk', min: 0, max: 40, step: 5, val: 25, unit: 'ml' },
    more: [{ id: 'pulls', e: '↕️', n: '拉几次|Pulls', min: 0, max: 6, step: 1, val: 3 }],
    out: function (v, S) {
      var m = ipoh(v, S);
      return [['甜度|Sweetness', m.sweet], ['泡沫|Froth', m.frothTxt], [L_TOTAL, mlTxt(m.total)], [L_CAF, cafTxt(m.caf)]];
    },
    chain: ['人造黄油炒豆|Margarine roast', '布袋冲泡|Cloth sock brew', '加炼乳|Condensed milk', '拉出泡沫|Pull to froth'],
    view: LP.c.view, powerAt: 0,
    steps: [
      stp('炒豆：锅里的咖啡豆加一块人造黄油一起翻炒，油脂包住豆子，颜色从浅绿变成亮亮的中褐色。|Roasting: the beans are tossed in a wok with a knob of margarine; the fat coats them and they turn from pale green to a glossy mid-brown.', 0, camFor(-1.75, 0.2, 0, 1.5, -0.7, [-0.45, 0.85, 0.75]), { d: 9 }),
      stp('磨好的白咖啡粉放在布袋里，冲入刚滚的水泡几分钟。杯里先放炼乳。|The ground white coffee sits in a cloth sock while just-boiled water steeps it. Condensed milk goes into the cup first.', 1, LP.c.build, { d: 8 }),
      stp('把咖啡倒进杯里，炼乳沉在杯底。|The coffee is poured into the cup; the condensed milk stays at the bottom.', 2, LP.c.build, { d: 6 }),
      stp('“拉”：在钢杯和杯子之间从高处来回倒，炼乳混匀，表面起一层细泡沫。拖动“拉几次”滑块看看。|Pulling: the coffee goes between a steel jug and the cup from a height; the condensed milk mixes in and a fine froth rises. Try the Pulls slider.', 3, camFor(-0.8, 1.6, 0, 2.6, 0.5, [0.3, 0.35, 1]), { d: 9 }),
      stp('X 光侧视：咖啡、炼乳和泡沫各有多少（其实已经拉匀了）。|X-ray side view: how much coffee, condensed milk and froth (they are really mixed by the pulling).', 3, LP.c.xray, { xray: true })
    ],
    sound: 'pour', loud: function (S) { return S.step === 0 ? 0.2 : 0.5; },
    build: function (K, S) {
      counter(K, '#e6e2d8', '#cfe6dc');
      var M = K.m, m = ipoh(S.v, S), steel = M.steel();
      var st = stove(K, IW, function (S2) { return S2.step === 0 ? 1 : 0; });
      /* the wok with beans and margarine */
      var wok = K.group([IW[0], st.top + 0.02, IW[2]]);
      K.lathe([[0.001, 0.0], [0.35, 0.03], [0.62, 0.16], [0.78, 0.34], [0.8, 0.36], [0.76, 0.36], [0.6, 0.19], [0.34, 0.07], [0.001, 0.05]], M.metal('#26282c', { roughness: 0.45 }), null, { p: wok, seg: 48 });
      K.tube([[0.78, 0.33, 0], [1.05, 0.38, 0], [1.3, 0.42, 0]], 0.035, steel, { p: wok }); K.cyl(0.05, 0.05, 0.3, M.wood('#5a3520'), [1.42, 0.43, 0], { p: wok, rz: PI / 2 });
      var beanM = M.plastic('#9aa868', { own: true, roughness: 0.35, clearcoat: 0.8 }), beans = [];
      for (var i = 0; i < 34; i++) { var a = i * 2.4, r = 0.45 * Math.sqrt((i + 1) / 34); beans.push({ m: C.bean(K, beanM, [Math.cos(a) * r, 0.1, Math.sin(a) * r], 0.075, [rnd(i) * 3, rnd(i + 1) * 6, 0], { p: wok }), a: a, r: r, i: i }); }
      var marg = K.box(0.22, 0.12, 0.16, M.matte('#f6dc6a'), [0.15, 0.13, 0.1], { p: wok, r: 0.03 });
      var spat = K.group([0, 0.2, 0], { p: wok });
      K.box(0.28, 0.02, 0.22, M.wood('#a77a4a'), [0, 0, 0], { p: spat, r: 0.01 }); K.rod([0.12, 0, 0], [0.75, 0.65, 0], 0.025, M.wood('#a77a4a'), { p: spat });
      K.steam([IW[0], st.top + 0.4, IW[2]], function (S2) { return S2.step === 0 ? 0.35 + S2.f * 0.5 : 0; }, { h: 1.0, r: 0.35, n: 26, color: '#ddd6cc' });
      K.label('人造黄油|Margarine', [IW[0] + 0.15, st.top + 0.6, IW[2] + 0.1], { from: 0, to: 0 });
      /* brewing: a long-spout pot with a cloth sock */
      var pot = D.tool(K, 'pot', [1.35, 0, -0.55], { s: 1.05 });
      var sock = K.group([0, 0.95, 0], { p: pot.g });
      K.torus(0.24, 0.02, steel, [0, 0, 0], { p: sock, rx: PI / 2 });
      K.lathe([[0.24, 0], [0.22, -0.25], [0.12, -0.6], [0.001, -0.68]], M.fabric('#efe5cf'), null, { p: sock });
      K.rod([0.24, 0, 0], [0.7, 0.4, 0], 0.025, steel, { p: sock });
      var can = D.tool(K, 'can', [1.45, 0, 0.75], { label: '#c43c2f', col: '#f3e2bd' });
      var B = D.make(K, S, { v: 'kt', pos: IP, col: '#fbfaf6', band: '#3b7a55', L: [
        { n: '炼乳|Condensed milk', c: '#f1dfb4', ml: function () { return m.cm; }, at: [1, 0.55, 0.85], src: can, sr: 0.025 },
        { n: '白咖啡|White coffee', c: '#5b3218', ml: function () { return m.coffee; }, at: [2, 0.12, 0.82], src: pot, sr: 0.035 },
        { n: '拉出来的泡沫|Pulled froth', c: '#d9b38a', kind: 'foam', ml: function () { return m.froth; }, p: function (S2) { return S2.step === 3 ? clamp((S2.f - 0.1) / 0.75) : S2.step > 3 ? 1 : 0; }, tex: function (x, W) { topTex(x, W, { base: '#dcb98f', edge: '#b88a5c', bubbles: 1, big: true }); }, key: function () { return 'p'; }, mound: 0.02 }] });
      /* the steel jug used for pulling */
      var jug = D.tool(K, 'jug', [-0.75, 0, 0.75], { s: 0.75, col: '#a77a52' });
      var jugP = new T.Vector3(), jugT = new T.Vector3(), up = C.pour(K, '#9c6a42'), down = C.pour(K, '#9c6a42');
      D.panel(K, S, B, LP.pp, LP.pw, LP.ph, { ry: LP.ry, note: '（拉过以后已混匀）|(mixed by the pulling)' });
      D.hot(K, B, function (S2) { return S2.step >= 2 && !S2.xray ? 0.45 : 0; });
      K.label('布袋|Cloth sock', [1.35, 1.7, -0.55], { from: 1, to: 1 });
      K.label('炼乳|Condensed milk', [1.45, 0.85, 0.75], { from: 1, to: 1 });
      K.label('从高处来回倒|Poured from a height', [0.9, 2.4, 0.55], { from: 3, to: 3 });
      var green = new T.Color('#9aa868'), brown = new T.Color('#6b3f1e'), coffeeC = new T.Color('#5b3218'), milkC = new T.Color('#f1dfb4'), mixC = new T.Color(), ta = 0;
      var cupTop = new T.Vector3(IP[0], 1.3, IP[2]);
      K.on(function () {
        m = ipoh(S.v, S);
        /* roasting */
        var rp = S.step === 0 ? S.f : 1;
        beanM.color.copy(green).lerp(brown, ease(rp)); beanM.clearcoat = 0.2 + rp * 0.8;
        if (S.step === 0) ta += S.dt * 3;
        beans.forEach(function (b) {
          var hop = S.step === 0 ? Math.max(0, Math.sin(ta * 1.3 + b.i * 0.9)) * 0.18 : 0;
          b.m.position.set(Math.cos(b.a + ta * 0.4) * b.r, 0.1 + hop + (0.45 - b.r) * -0.12 + b.r * 0.25, Math.sin(b.a + ta * 0.4) * b.r);
        });
        marg.visible = S.step === 0 && S.f < 0.55; marg.scale.set(1, Math.max(0.05, 1 - S.f * 1.8), 1);
        spat.visible = S.step === 0; spat.rotation.y = Math.sin(ta) * 0.8;
        wok.visible = S.step <= 1;
        sock.visible = pot.k < 0.05;
        /* colour: the condensed milk stays at the bottom until it is pulled */
        var pk = S.step === 3 ? clamp((S.f - 0.1) / 0.75) : S.step > 3 ? 1 : 0, mixed = m.pulls > 0 ? pk : 0;
        mixC.copy(coffeeC).lerp(milkC, clamp(m.cm / 150 * 2.2));
        B.L[1].c1.copy(coffeeC).lerp(mixC, mixed); B.L[0].c1.copy(milkC).lerp(mixC, mixed);
        /* pulling: the jug goes up high and pours into the cup, a few times */
        var pull = S.step === 3 && m.pulls > 0 && S.f > 0.08 && S.f < 0.9;
        var cyc = pull ? H.frac((S.f - 0.08) / 0.82 * Math.max(1, m.pulls)) : 0;
        var hk = pull ? Math.sin(cyc * PI) : 0;
        jugT.set(IP[0], 1.25 + hk * 1.0, IP[2]);
        poseFor(jug, jugT, 0.05, jugP);
        if (S.step === 3 && m.pulls > 0) { jug.g.position.copy(jugP); jug.g.rotation.z = jug.tilt * (0.75 + 0.25 * hk); } else { jug.g.position.copy(jug.rest); jug.g.rotation.z = 0; }
        jug.g.visible = !(S.xray && S.step !== 3);
        cupTop.y = B.V.by + B.V.lift + B.topY + B.dome;
        jug.g.updateMatrixWorld(true);
        down.set(jug.tip, cupTop, pull && hk > 0.25 ? 1 : 0, 0.035);
        up.set(cupTop, cupTop, 0, 0);
      });
    }
  });

  /* ======================================================================================
     CAFÉ CUBANO (Cuba)
     ====================================================================================== */
  var CDROP = ['只有几滴|Only a few drops', '约 1 茶匙 ✓|About 1 tsp ✓', '太多（约 1 汤匙）|Too much (about 1 tbsp)'];
  function cub(v, S) {
    var sg = v, dr = X(S, 'drops', 1), df = [0.55, 1, 0.4][dr], q = clamp(sg / 18) * df;
    var state = sg < 4 ? '糖太少，打不出 espumita|Too little sugar for espumita' : dr === 0 ? '太干，糖粒粗糙|Too dry and gritty' : dr === 2 ? '太稀，泡沫很快消失|Too runny, the foam fades fast' : q < 0.6 ? '薄薄一层浅色泡沫|A thin pale foam' : sg > 26 ? '很厚，非常甜|Very thick and very sweet' : '浓稠的浅褐色 espumita ✓|Thick, pale-tan espumita ✓';
    return { sg: sg, dr: dr, q: q, state: state, foam: 2 + 6 * q, coffee: 45, perCup: sg / 3,
      sweet: sg < 4 ? '几乎不甜|Barely sweet' : sg < 12 ? '微甜|Lightly sweet' : sg <= 24 ? '很甜（古巴人的标准）✓|Very sweet (the Cuban norm) ✓' : '极甜|Extremely sweet' };
  }
  var CS = [-1.05, 0, -0.45], CP = [0.5, 0, 0.75], CJ = [-0.1, 0, -0.5];
  var LC = lay('cubcup', CP, 1.3, { lens: [1.2, 1.6, 0.9] });
  function pitcher(K, rest, col) {
    var M = K.m, g = K.group(rest), steel = M.steel();
    K.lathe([[0.001, 0], [0.2, 0], [0.22, 0.03], [0.23, 0.32], [0.21, 0.42], [0.22, 0.45]], steel, null, { p: g, shell: true });
    K.extrude([[0, 0], [-0.13, 0.06], [-0.12, 0.1], [0, 0.06]], 0.12, steel, [-0.2, 0.4, 0], { p: g });
    K.tube([[0.22, 0.38, 0], [0.4, 0.36, 0], [0.4, 0.12, 0], [0.22, 0.1, 0]], 0.025, steel, { p: g, seg: 24 });
    var cm = M.matte(col || '#d9b07a', { own: true });
    var content = K.cyl(0.21, 0.2, 0.36, cm, [0, 0.21, 0], { p: g, cast: false });
    var tip = K.group([-0.31, 0.47, 0], { p: g });
    return { g: g, tip: tip, tilt: 1.45, rest: H.V(rest), win: [], hideX: true, hgt: 0.12, content: content, cH: 0.36, cY: 0.03, cm: cm };
  }
  H.item({
    id: 'cafe-cubano', room: 'world', e: '🇨🇺', n: '古巴咖啡（Café cubano）|Café cubano (Cuban coffee)',
    what: '古巴和迈阿密的小杯甜浓缩咖啡（cafecito）：用摩卡壶或意式咖啡机煮出浓咖啡，最先流出的几滴和糖一起用力搅打，变成浅褐色、像奶油一样的 espumita，再把其余的咖啡倒进去，表面浮着一层甜甜的泡沫。|The small, sweet strong coffee (cafecito) of Cuba and Miami: brewed in a stovetop pot or espresso machine, with the first few drops whipped hard with sugar into a pale-tan, creamy paste called espumita; the rest of the coffee is then stirred in and a sweet foam floats on top.',
    how: '最先流出的咖啡最浓。只用约一茶匙这种浓咖啡去湿润大量的糖，再用勺子快速搅打，糖粒互相摩擦，部分溶成浓糖浆，同时打进很多小气泡，咖啡里的油脂也被包进去，颜色变浅、体积变大。之后倒入其余的咖啡，这层糖浆泡沫浮到表面，看起来像 crema。如果一开始咖啡加太多，糖全溶了，就打不出泡沫；太少则又干又粗。|The first coffee out of the pot is the strongest. Only about a teaspoon of it wets a lot of sugar, and fast beating with a spoon rubs the crystals together, partly dissolving them into a thick syrup while trapping many tiny bubbles and the coffee oils; it turns paler and grows. When the rest of the coffee goes in, this syrupy foam rises to the top and looks like crema. Too much coffee at the start dissolves all the sugar and nothing whips; too little leaves it dry and gritty.',
    nums: [['咖啡粉|Coffee', '约 18–20 g 细研磨深烘（3 杯摩卡壶）|about 18–20 g fine dark roast (3-cup stovetop pot)'], ['糖|Sugar', '约 15–20 g（约 1–1.5 汤匙）|about 15–20 g (about 1–1.5 tbsp)'], ['第一步的咖啡|First drops', '约 1 茶匙|about 1 teaspoon'], ['一杯|One cup', '约 45–60 ml，小杯（tacita）|about 45–60 ml in a small cup (tacita)']],
    gear: '摩卡壶（或意式咖啡机）、深烘细咖啡粉、白糖、小钢杯或小量杯、小勺、小咖啡杯|A stovetop pot (or espresso machine), fine dark-roast coffee, white sugar, a small steel jug or measuring cup, a teaspoon, small cups',
    method: ['摩卡壶下壶装水，粉槽装满细咖啡粉，放在中火上。|Fill the base of the stovetop pot with water and the basket with fine coffee; set it on medium heat.', '小钢杯里放约 1–1.5 汤匙糖。|Put about 1–1.5 tbsp sugar in a small jug.', '咖啡刚开始流出时，倒约 1 茶匙到糖上，马上把壶放回火上。|As soon as the coffee starts to come out, pour about 1 tsp onto the sugar and put the pot back on the heat.', '用勺子用力搅打约 1 分钟，直到变成浅褐色、浓稠的 espumita。|Beat hard with a spoon for about a minute, until it becomes a pale-tan, thick espumita.', '把其余的咖啡慢慢倒进去，轻轻拌匀，分到小杯里，泡沫会浮在上面。|Slowly pour in the rest of the coffee, stir gently and share it into small cups; the foam floats on top.'],
    fixes: [['打不出泡沫，变成糖水|No foam, just syrup', '第一步的咖啡太多了；只用约 1 茶匙。|Too much coffee at first; use only about 1 tsp.'], ['又干又粗|Dry and gritty', '再加几滴咖啡，继续打。|Add a few more drops and keep beating.'], ['泡沫一下就没了|The foam vanishes at once', '多打一会，倒其余咖啡时慢一点。|Beat longer and pour the rest more slowly.']],
    year: 1748, place: ['古巴哈瓦那|Havana, Cuba', 23.11, -82.37],
    hist: '一般认为咖啡在 1748 年前后传入古巴，后来古巴成为重要的咖啡产地。小杯、很甜的 cafecito 是古巴日常生活的一部分；1960 年代以后，大批古巴人移居美国迈阿密，把这种喝法和街边窗口咖啡的文化带了过去。|Coffee is generally said to have reached Cuba around 1748, and Cuba later became an important coffee grower. The small, very sweet cafecito is part of everyday Cuban life; from the 1960s many Cubans moved to Miami and brought the drink, and its street-window coffee culture, with them.',
    facts: ['在迈阿密，一大杯古巴咖啡（colada）配几个小杯，是和同事分享的。|In Miami a larger cup (a colada) comes with several tiny cups for sharing with friends or co-workers.', '加一点热牛奶的版本叫 cortadito。|With a little steamed milk it becomes a cortadito.', 'Espumita 在西班牙语里是“小泡沫”的意思。|Espumita means "little foam" in Spanish.'],
    safety: '摩卡壶在火上会产生压力，不要打开正在加热的壶，安全阀不能堵住；壶身和咖啡都很烫。糖和咖啡因都多，小孩不宜。|A stovetop pot builds pressure on the heat: never open it while hot and never block its safety valve; the pot and coffee are very hot. Lots of sugar and caffeine: not for children.',
    quiz: [['Espumita 是怎么做出来的？|How is espumita made?', ['最先的几滴咖啡和糖用力搅打|Whipping the first drops of coffee with sugar', '加打发的牛奶|Adding steamed milk', '加蛋白|Adding egg white'], 0, '少量浓咖啡 + 大量糖，用力打。|A little strong coffee plus lots of sugar, beaten hard.'], ['为什么第一步只用约 1 茶匙咖啡？|Why only about 1 tsp of coffee at first?', ['太多会让糖全溶化，打不出泡沫|More would dissolve all the sugar and nothing would whip', '咖啡不够|There is not enough coffee', '为了让它变冷|To cool it'], 0, '要的是浓稠的糖浆泡沫。|The aim is a thick, syrupy foam.'], ['加一点热牛奶的古巴咖啡叫什么？|What is Cuban coffee with a little steamed milk called?', ['Cortadito', 'Colada', 'Frappé'], 0, 'Colada 是分享用的大杯。|A colada is the large cup for sharing.']],
    wiki: ['Cuban espresso', '古巴咖啡'], media: 'cafecito cuban coffee espumita',
    ctrl: { n: '糖（一壶 3 杯）|Sugar (3-cup pot)', min: 0, max: 30, step: 3, val: 18, unit: 'g' },
    more: [{ id: 'drops', e: '💧', n: '第一步倒多少咖啡|How much coffee first', min: 0, max: 2, step: 1, val: 1, names: CDROP }],
    out: function (v, S) {
      var m = cub(v, S);
      return [['Espumita', m.state], ['甜度|Sweetness', m.sweet], ['一杯|One cup', '约 ' + Math.round(m.coffee + m.foam) + ' ml，糖约 ' + Math.round(m.perCup) + ' g|about ' + Math.round(m.coffee + m.foam) + ' ml, sugar about ' + Math.round(m.perCup) + ' g'], [L_CAF, cafTxt(60)]];
    },
    chain: ['摩卡壶煮咖啡|Stovetop brew', '最先几滴 + 糖|First drops + sugar', '打成 espumita|Beat into espumita', '倒入其余咖啡|Add the rest'],
    view: camFor(-1.8, 1.4, 0, 2.2, 0.0, [0.3, 0.42, 1]), powerAt: 0,
    steps: [
      stp('摩卡壶在火上加热，下壶的水被蒸汽压力推上去穿过咖啡粉。旁边的小钢杯里放好了糖。|The stovetop pot heats on the flame; steam pressure pushes the water up through the coffee. The small steel jug beside it holds the sugar.', 0, camFor(-1.8, 1.2, 0, 2.2, -0.4, [0.3, 0.42, 1]), { d: 8 }),
      stp('咖啡刚流出，就把约 1 茶匙倒在糖上，然后用勺子用力搅打：糖和咖啡变成浅褐色、浓稠的 espumita。|As soon as the coffee appears, about a teaspoon goes onto the sugar, and it is beaten hard with a spoon: sugar and coffee become a pale-tan, thick espumita.', 1, camFor(-1.0, 0.8, 0, 1.7, -0.5, [0.25, 0.75, 1]), { d: 9 }),
      stp('其余的咖啡倒进小钢杯，轻轻拌匀，再倒进小杯：泡沫浮到最上面。|The rest of the coffee goes into the jug, is stirred gently, then poured into the small cups: the foam rises to the top.', 2, camFor(-1.3, 1.6, 0, 2.0, 0.1, [0.3, 0.42, 1]), { d: 10 }),
      stp('X 光侧视：小杯里是很浓的甜咖啡，上面一层糖浆泡沫 espumita。|X-ray side view: very strong sweet coffee in the small cup, with a layer of syrupy espumita on top.', 3, LC.c.xray, { xray: true }),
      stp('显微镜看 espumita（示意）：没溶完的小糖晶（白）、细小气泡和咖啡油滴（金色）挤在浓糖浆里。|Espumita under the microscope (illustration): undissolved sugar crystals (white), tiny bubbles and coffee-oil droplets (gold) packed in thick syrup.', 3, LC.c.lens, { d: 8 })
    ],
    sound: 'bubble', loud: function (S) { return S.step === 0 ? 0.45 : S.step <= 2 ? 0.25 : 0; },
    build: function (K, S) {
      counter(K, '#f0e6d6', '#b9d7d0');
      var M = K.m, m = cub(S.v, S);
      var heat = function (S2) { return S2.step <= 1 || (S2.step === 2 && S2.f < 0.4) ? 1 : 0; };
      var st = stove(K, CS, heat);
      var moka = D.tool(K, 'moka', [CS[0], st.top, CS[2]]);
      var pit = pitcher(K, CJ, '#fbf8f2');
      var espTex = function (x, W) { topTex(x, W, { base: '#d8ad78', edge: '#a8713e', bubbles: 0.8 }); for (var i = 0; i < 180; i++) { x.fillStyle = 'rgba(255,250,240,.7)'; x.fillRect(rnd(i) * W, rnd(i + 1) * W, 2, 2); } };
      var B = D.make(K, S, { v: 'cubcup', pos: CP, k: 1.3, col: '#fbfaf6', band: '#c8a24a', L: [
        { n: '浓咖啡|Strong coffee', c: '#24110a', ml: function () { return m.coffee; }, at: [2, 0.58, 0.88], src: pit, sr: 0.03 },
        { n: 'Espumita 糖浆泡沫|Espumita foam', c: '#cf9f68', kind: 'foam', ml: function () { return m.foam; }, at: [2, 0.58, 0.88], tex: espTex, key: function () { return 'e'; }, mound: 0.02 }] });
      var B2 = D.make(K, S, { v: 'cubcup', pos: [1.45, 0, 0.55], k: 1.1, col: '#fbfaf6', band: '#c8a24a', L: [
        { n: '浓咖啡|Strong coffee', c: '#24110a', ml: 45, p: function (S2) { return S2.step >= 2 && (S2.step > 2 || S2.f > 0.9) ? 1 : 0; } },
        { n: 'Espumita', c: '#cf9f68', kind: 'foam', ml: function () { return m.foam; }, p: function (S2) { return S2.step >= 2 && (S2.step > 2 || S2.f > 0.9) ? 1 : 0; }, tex: espTex, key: function () { return 'e'; } }] });
      void B2;
      /* a spoon that beats the sugar, and the first-drops stream from the pot */
      var sp = K.group([0, 0, 0]), chrome = M.chrome();
      K.rod([0, 0, 0], [0.12, 0.7, 0], 0.018, chrome, { p: sp });
      K.ball(0.06, chrome, [0, 0.0, 0], { p: sp, s: [1.3, 0.4, 1] });
      var mPose = new T.Vector3(), mTgt = new T.Vector3(CJ[0], 0.5, CJ[2]), first = C.pour(K, '#2a1408');
      sprinkle(K, 40, '#ffffff', 0.05, [CJ[0] + 0.1, 1.0, CJ[2]], [CJ[0], 0.3, CJ[2]], function (S2) { return stepIs(S2, 0, 0.45, 0.8) ? 1 : 0; });
      dish(K, [1.3, 0, -0.55], 0.3); heap(K, [1.3, 0.03, -0.55], 0.2, 0.12, '#fbf8f2');
      K.label('糖|Sugar', [1.3, 0.45, -0.55], { from: 0, to: 0 });
      K.label('摩卡壶|Stovetop pot', [CS[0], 2.0, CS[2]], { from: 0, to: 0 });
      K.label('Espumita', [CJ[0], 0.95, CJ[2]], { from: 1, to: 1 });
      K.label('糖浆泡沫|Syrupy foam', [CP[0], 1.25, CP[2]], { xray: true });
      D.panel(K, S, B, LC.pp, LC.pw, LC.ph, { ry: LC.ry });
      D.lens(K, LC.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 28, col: '#ffffff', r: [0.03, 0.06], shape: 'cube', cnt: function () { return clamp(0.2 + m.sg / 30 - (m.dr === 2 ? 0.5 : 0)); }, sp: 0.2 },
        { n: 40, col: '#f1e2c8', r: [0.02, 0.05], shape: 'bubble', cnt: function () { return clamp(m.q); } },
        { n: 24, col: '#d9a040', r: [0.012, 0.025], shape: 'ball' }], { bg: '#c99560' });
      K.label('糖晶＋气泡＋油滴（示意）|Sugar, bubbles, oil (illustration)', [LC.lp[0], LC.lp[1] - 0.72, LC.lp[2]], { from: 4, to: 4 });
      K.steam([CS[0], st.top + 1.25, CS[2]], function (S2) { return heat(S2) ? 0.4 : 0; }, { h: 0.7, r: 0.12, n: 16 });
      D.hot(K, B, function (S2) { return S2.step >= 2 && !S2.xray ? 0.35 : 0; });
      var white = new T.Color('#fbf8f2'), tan = new T.Color('#d9ad76'), dark = new T.Color('#3a1a0a'), cc = new T.Color(), sa = 0;
      K.on(function () {
        m = cub(S.v, S);
        /* the stovetop pot: first drops (step 1) and the rest (step 2) into the jug */
        var k1 = winK(S, 1, 0.1, 0.3), k2 = winK(S, 2, 0.06, 0.34), k = Math.max(k1, k2);
        mTgt.y = 0.55; poseFor(moka, mTgt, 0.12, mPose); swing(moka, mPose, k);
        moka.g.updateMatrixWorld(true);
        first.set(moka.tip, mTgt, k > 0.92 ? 1 : 0, k1 > 0.9 ? 0.012 : 0.028);
        /* the jug: sugar → wet sugar → espumita → full of coffee (the builder takes over while it pours) */
        if (S.step < 2 || (S.step === 2 && S.f < 0.45)) {
          var lv, col;
          if (S.step === 0) { lv = 0.3 * stepK(S, 0, 0.45, 0.8); col = white; }
          else if (S.step === 1) { var w = stepK(S, 1, 0.38, 0.95); lv = 0.3 + 0.22 * w * m.q; cc.copy(white).lerp(tan, clamp(stepK(S, 1, 0.25, 0.35) * 0.4 + w * 0.6)); col = cc; }
          else { lv = 0.52 + 0.43 * stepK(S, 2, 0.06, 0.4); cc.copy(tan).lerp(dark, stepK(S, 2, 0.06, 0.4) * 0.85); col = cc; }
          pit.content.visible = lv > 0.01; pit.content.scale.y = Math.max(0.01, lv); pit.content.position.y = pit.cY + pit.cH * lv / 2;
          pit.cm.color.copy(col);
        } else pit.cm.color.copy(dark).lerp(tan, 0.15);
        /* beating with the spoon */
        var beat = stepIs(S, 1, 0.38, 0.95) || stepIs(S, 2, 0.4, 0.52);
        sp.visible = beat && !S.xray; if (beat) sa += S.dt * (S.step === 1 ? 10 : 4);
        sp.position.set(CJ[0] + Math.cos(sa) * 0.1, 0.12, CJ[2] + Math.sin(sa) * 0.1); sp.rotation.set(Math.sin(sa) * 0.2, 0, -0.2 + Math.cos(sa) * 0.2);
      });
    }
  });

  /* ======================================================================================
     GREEK FRAPPÉ
     ====================================================================================== */
  var FORD = ['Sketos：不加糖|Sketos: no sugar', 'Metrios：中甜|Metrios: medium sweet', 'Glykos：甜|Glykos: sweet'];
  var FMILK = ['不加奶|No milk', '一点点（约 20 ml）|A splash (about 20 ml)', '约 40 ml|About 40 ml', '约 60 ml|About 60 ml'];
  function fra(v, S) {
    var o = Math.round(v), sg = [0, 8, 14][o], milk = X(S, 'milk', 1) * 20, base = 35 + sg * 0.6;
    var foam = base * [2.2, 2.6, 2.75][o];
    return { o: o, sg: sg, milk: milk, base: base, foam: foam, water: 170 - milk * 0.5, total: 4 + sg * 0.6 + 35 + (170 - milk * 0.5) + milk,
      cm: foam * 0.045, caf: 4 * 30 };
  }
  var FP = [-0.35, 0, 0.35];
  var LF = lay('frappe', FP, 1, { ph: 2.7, lens: [0.95, 2.35, 0.95] });
  H.item({
    id: 'greek-frappe', room: 'world', e: '🇬🇷', n: '希腊冰咖啡（Frappé）|Greek frappé',
    what: '希腊夏天最常见的冰咖啡：速溶咖啡、糖和少量冷水用摇杯或电动打泡器打成厚厚的泡沫，倒进高杯，加冰块和冷水（可加牛奶），泡沫浮在最上面，用吸管慢慢喝。点单时说要多甜：sketos 不加糖、metrios 中甜、glykos 甜。|Greece\'s everyday summer iced coffee: instant coffee, sugar and a little cold water are shaken or frothed into a thick foam, poured into a tall glass with ice and cold water (milk optional), and the foam floats on top; it is sipped slowly through a straw. You order the sweetness: sketos (none), metrios (medium) or glykos (sweet).',
    how: '速溶咖啡是喷雾或冷冻干燥做成的，溶解后的咖啡物质能把空气小泡包住，所以只用冷水也能打出很厚、很持久的泡沫，现煮咖啡就做不到。糖让泡沫的“墙”更稠，泡沫更细更稳。加冷水时，水从泡沫下面把整层泡沫往上托，泡沫浮到杯口，下面是冰凉、较淡的咖啡。|Instant coffee is made by spray- or freeze-drying, and the dissolved coffee solids can wrap around air bubbles, so even cold water whips into a thick, long-lasting foam; brewed coffee cannot do this. Sugar thickens the bubble walls, making the foam finer and steadier. When cold water is added, it goes in beneath the foam and lifts the whole layer up to the rim, with cold, lighter coffee below.',
    nums: [['速溶咖啡|Instant coffee', '约 2 茶匙（约 4 g）|about 2 tsp (about 4 g)'], ['糖|Sugar', 'Sketos 0、Metrios 约 2 茶匙、Glykos 约 4 茶匙|Sketos 0, Metrios about 2 tsp, Glykos about 4 tsp'], ['打泡的水|Water to froth', '约 30–40 ml 冷水|about 30–40 ml cold water'], ['加入|Then', '冰块 + 约 150 ml 冷水，牛奶可选|ice + about 150 ml cold water, milk optional'], ['杯子|Glass', '约 330 ml 高杯 + 吸管|a tall 330 ml glass + straw']],
    gear: '速溶咖啡、糖、冷水、高玻璃杯、摇杯或电动打泡器、冰块、吸管，牛奶可选|Instant coffee, sugar, cold water, a tall glass, a shaker or hand frother, ice, a straw, milk optional',
    method: ['在高杯（或摇杯）里放 2 茶匙速溶咖啡和按口味的糖。|Put 2 tsp instant coffee and sugar to taste in a tall glass (or a shaker).', '加约 30–40 ml 冷水。|Add about 30–40 ml cold water.', '用电动打泡器打约 30–60 秒，或盖紧用力摇约 20–30 秒，直到泡沫很厚。|Froth with a hand frother for about 30–60 seconds, or seal and shake hard for about 20–30 seconds, until the foam is thick.', '加冰块，再慢慢加入冷水（喜欢可加牛奶），泡沫会浮到杯口。|Add ice, then slowly pour in cold water (and milk if you like); the foam rises to the rim.', '插上吸管，慢慢喝。|Add a straw and sip slowly.'],
    fixes: [['泡沫很薄|Thin foam', '一定要用速溶咖啡；水少一点，多打一会。|It must be instant coffee; use less water and froth longer.'], ['泡沫很快消失|The foam fades fast', '加一点糖，泡沫会更稳。|A little sugar makes it steadier.'], ['太浓太苦|Too strong and bitter', '多加冷水或牛奶。|Add more cold water or milk.']],
    year: 1957, place: ['希腊塞萨洛尼基|Thessaloniki, Greece', 40.64, 22.94],
    hist: '传统的说法是：1957 年在希腊塞萨洛尼基的国际博览会上，一家咖啡公司展台的员工想喝咖啡却找不到热水，就把速溶咖啡和冷水放进摇杯里摇，结果得到一杯满是泡沫的冰咖啡。之后它在希腊流行起来，成为夏天的代表饮品。|The traditional story says that in 1957, at the international fair in Thessaloniki, Greece, an employee at a coffee company\'s stand wanted a coffee but had no hot water, so he shook instant coffee with cold water in a shaker and got a foamy iced coffee. It then caught on across Greece and became the drink of summer.',
    facts: ['希腊人常常一杯 frappé 慢慢喝上一两个小时，边喝边聊天。|Greeks often make one frappé last an hour or two of conversation.', '“Frappé” 来自法语，意思是“被摇过的、冰镇的”。|"Frappé" comes from French, meaning shaken or chilled.', '后来希腊又流行用浓缩咖啡做的 freddo espresso 和 freddo cappuccino。|Later, espresso-based freddo espresso and freddo cappuccino also became popular in Greece.'],
    safety: '一杯含约两茶匙速溶咖啡的咖啡因，喝得慢也要注意总量；小孩不宜。电动打泡器只在杯里液体中开动，别碰旋转头。|One glass has the caffeine of about two teaspoons of instant coffee: mind the total even when sipping slowly, and not for children. Switch the frother on only inside the liquid and keep fingers off the spinning head.',
    quiz: [['点 “Metrios” 是什么意思？|What does ordering "metrios" mean?', ['中甜|Medium sweet', '不加糖|No sugar', '加双份冰|Double ice'], 0, 'Sketos 不加糖，Glykos 甜。|Sketos is no sugar, glykos is sweet.'], ['希腊冰咖啡用的是什么咖啡？|What coffee goes into a Greek frappé?', ['速溶咖啡|Instant coffee', '冷萃咖啡|Cold brew', '手冲咖啡|Pour-over'], 0, '速溶咖啡用冷水也能打出厚泡沫。|Instant coffee foams thickly even with cold water.'], ['加冷水后，泡沫会怎样？|What happens to the foam when cold water is added?', ['被托到杯口|It is lifted to the rim', '沉到杯底|It sinks', '变成冰|It turns to ice'], 0, '水从下面进去，泡沫较轻，浮在上面。|Water goes in below; the lighter foam floats up.']],
    wiki: ['Frappé coffee', '冰咖啡'], media: 'greek frappe coffee glass straw foam',
    ctrl: { n: '要多甜|Sweetness order', min: 0, max: 2, step: 1, val: 1, names: FORD },
    more: [{ id: 'milk', e: '🥛', n: '牛奶|Milk', min: 0, max: 3, step: 1, val: 1, names: FMILK }],
    out: function (v, S) {
      var m = fra(v, S);
      return [['糖|Sugar', m.sg ? '约 ' + m.sg + ' g|about ' + m.sg + ' g' : '0 g'], ['泡沫约|Foam, about', m.cm.toFixed(1) + ' cm'], [L_TOTAL, mlTxt(m.total)], [L_CAF, cafTxt(m.caf)]];
    },
    chain: ['速溶咖啡 + 糖 + 少量水|Instant + sugar + a little water', '打出厚泡沫|Froth it thick', '冰块 + 冷水托起泡沫|Ice and water lift the foam', '吸管慢慢喝|Sip through a straw'],
    view: LF.c.view, powerAt: 1,
    steps: [
      stp('高杯里放 2 茶匙速溶咖啡和按点单的糖，再倒入约 35 ml 冷水。|Into the tall glass: 2 tsp instant coffee and the sugar for the order, then about 35 ml of cold water.', 0, LF.c.build, { d: 8 }),
      stp('用电动打泡器打约 30–60 秒：深色的咖啡变成一大团浅褐色的厚泡沫。|A hand frother whirls for about 30–60 seconds: the dark coffee turns into a big, thick, light-brown foam.', 1, camFor(-1.1, 0.5, 0.2, 2.6, 0.35, [0.25, 0.3, 1]), { d: 8 }),
      stp('加入冰块，再慢慢倒入冷水（和牛奶）：水从泡沫下面进去，把泡沫托到杯口。|Ice goes in, then cold water (and milk) is poured slowly: it slips in beneath the foam and lifts it to the rim.', 2, LF.c.build, { d: 10 }),
      stp('X 光侧视：底下是冰凉较淡的咖啡和冰块，最上面是厚厚的泡沫。|X-ray side view: cold, lighter coffee and ice below, a thick foam on top.', 2, LF.c.xray, { xray: true }),
      stp('显微镜看泡沫（示意）：很多小气泡被溶解的速溶咖啡物质和糖包住。插上吸管，慢慢喝。|The foam under the microscope (illustration): many small bubbles wrapped in dissolved instant-coffee solids and sugar. Add a straw and sip slowly.', 3, LF.c.lens, { d: 8 })
    ],
    sound: 'air', loud: function (S) { return S.step === 1 ? 0.55 : S.step === 2 ? 0.3 : 0; },
    build: function (K, S) {
      counter(K, '#dfe9ee', '#f7f3ea');
      var M = K.m, m = fra(S.v, S);
      var shot = D.tool(K, 'shot', [1.1, 0, 0.85], { col: '#cfe9f8' });
      var bottle = D.tool(K, 'bottle', [1.35, 0, -0.65], { glass: '#e8f6ff', inner: '#cfe9f8', label: '#2f7ab8' });
      var carton = D.tool(K, 'carton', [-1.55, 0, -0.65], { box: '#f2f0ea', stripe: '#d64b3a', cap: '#d64b3a' });
      var foamTex = function (x, W) { topTex(x, W, { base: '#d5ab7c', edge: '#b0804f', bubbles: 1, big: false }); for (var i = 0; i < 90; i++) { x.fillStyle = 'rgba(120,70,35,.25)'; x.beginPath(); x.arc(rnd(i) * W, rnd(i + 1) * W, 2 + rnd(i + 2) * 5, 0, 7); x.fill(); } };
      var fp = function (S2) { return S2.step === 1 ? ease(clamp(S2.f / 0.85)) : S2.step > 1 ? 1 : 0; };
      var B = D.make(K, S, { v: 'frappe', pos: FP, ice: { n: 6, at: [2, 0.02, 0.22], s: 0.3, per: 3, max: 6 }, L: [
        { n: '咖啡 + 糖 + 少量水|Coffee, sugar and a little water', c: '#2e1406', ml: function () { return m.base * (1 - 0.8 * fp(S)); }, at: [0, 0.5, 0.88], src: shot, sr: 0.02, sc: '#d9eefb' },
        { n: '冷水|Cold water', c: '#cfe9f8', ml: function () { return m.water; }, at: [2, 0.3, 0.68], src: bottle, sr: 0.035 },
        { n: '牛奶（可选）|Milk (optional)', c: '#fbf6ec', ml: function () { return m.milk; }, at: [2, 0.72, 0.92], src: carton, sr: 0.035 },
        { n: '咖啡泡沫|Coffee foam', c: '#c99a66', kind: 'foam', ml: function () { return m.foam * fp(S); }, tex: foamTex, key: function () { return 'f'; }, mound: 0.06 }] });
      var fr = frother(K, [FP[0], 0.4, FP[2]]);
      jar(K, [1.5, 0, 0.3], '#4a2612', '#c8342a');
      dish(K, [0.75, 0, -0.85], 0.28); heap(K, [0.75, 0.03, -0.85], 0.18, 0.1, '#fbf8f2');
      sprinkle(K, 40, '#4a2612', 0.06, [FP[0] + 0.2, 2.9, FP[2]], [FP[0], 0.4, FP[2]], function (S2) { return stepIs(S2, 0, 0.04, 0.24) ? 1 : 0; });
      sprinkle(K, 40, '#ffffff', 0.05, [FP[0] - 0.2, 2.9, FP[2]], [FP[0], 0.4, FP[2]], function (S2) { return m.sg > 0 && stepIs(S2, 0, 0.26, 0.46) ? 1 : 0; });
      var straw = D.straw(K, [FP[0] + 0.12, 0.5, FP[2]], [FP[0] + 0.42, 3.25, FP[2] - 0.08], '#2f9a6a');
      K.label('速溶咖啡|Instant coffee', [1.5, 0.95, 0.3], { from: 0, to: 0 });
      K.label('电动打泡器|Hand frother', [FP[0] + 0.5, 2.6, FP[2]], { from: 1, to: 1 });
      K.label('泡沫被托上来|Foam lifted up', [FP[0], 2.7, FP[2]], { from: 2, to: 2 });
      K.label('厚泡沫|Thick foam', [FP[0], 2.55, FP[2]], { xray: true });
      D.panel(K, S, B, LF.pp, LF.pw, LF.ph, { ry: LF.ry, note: '（咖啡、水和奶其实已混合）|(coffee, water and milk are mixed)' });
      D.lens(K, LF.lp, 0.55, function (S2) { return S2.step === 4; }, [
        { n: 50, col: '#f3e4cc', r: [0.03, 0.08], shape: 'bubble', sz: function () { return 1.15 - m.o * 0.12; } },
        { n: 30, col: '#5a2f14', r: [0.012, 0.022], shape: 'ball' },
        { n: 18, col: '#ffffff', r: [0.015, 0.03], shape: 'cube', cnt: function () { return m.o / 2; } }], { bg: '#d9b083' });
      K.label('气泡＋咖啡物质（示意）|Bubbles and coffee solids (illustration)', [LF.lp[0], LF.lp[1] - 0.72, LF.lp[2]], { from: 4, to: 4 });
      var fa = 0, dark = new T.Color('#2e1406');
      K.on(function () {
        m = fra(S.v, S);
        var on = S.step === 1 && S.f < 0.9;
        fr.g.visible = (S.step === 1) && !S.xray;
        if (on) fa += S.dt * 40;
        fr.head.rotation.y = fa;
        var bot = B.V.by + B.V.y0 + 0.08;
        fr.g.position.set(FP[0] + (on ? Math.sin(S.t * 2) * 0.08 : 0), on ? bot + 0.05 + Math.max(0, B.topY - B.V.y0) * 0.3 : 2.2, FP[2]);
        mixAll(B, [0, 1, 2], [8, 1, 2.5]);
        if (S.step < 2) { B.L[0].c1.copy(dark); }
        straw.visible = S.step >= 4 || (S.step === 3 && !S.xray);
      });
    }
  });
})();
