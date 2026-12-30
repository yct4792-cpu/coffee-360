/* Brew methods 3: Turkish coffee, Neapolitan flip pot, South Indian filter, cold-drip tower,
   Japanese iced (flash brew), cowboy (campfire) coffee, capsule machine */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function hm(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } return hh + ' h ' + (mm < 10 ? '0' : '') + mm + ' min'; }
  function seen(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
  function canvasTex(draw, rep) {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    draw(c.getContext('2d'));
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.userData.shared = true;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); }
    return t;
  }
  var TXC = {};
  /* fine tan foam with tiny bubbles (Turkish coffee, crema, milk foam on filter coffee) */
  function foamTex(base, light, dark) {
    var k = 'foam' + base;
    return TXC[k] || (TXC[k] = canvasTex(function (g) {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (var i = 0; i < 2200; i++) {
        g.fillStyle = 'rgba(' + (rnd(i + 1) > 0.45 ? light : dark) + ',' + (0.25 + rnd(i + 2) * 0.55) + ')';
        g.beginPath(); g.arc(rnd(i + 3) * 256, rnd(i + 4) * 256, 0.6 + rnd(i) * 2.4, 0, 7); g.fill();
      }
    }, 2));
  }
  /* a steel plate full of small holes */
  function holeTex() {
    return TXC.holes || (TXC.holes = canvasTex(function (g) {
      g.fillStyle = '#c9cdd2'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#25282c';
      for (var row = 0; row < 15; row++) for (var x = 8 + (row % 2) * 9; x < 256; x += 18) { g.beginPath(); g.arc(x, 8 + row * 17.5, 3.4, 0, 7); g.fill(); }
    }));
  }
  function holeMat() { return new T.MeshStandardMaterial({ map: holeTex(), metalness: 0.6, roughness: 0.38 }); }

  /* A liquid that fills any lathe-shaped vessel. inner = [[radius, y], ...] in the parent's local space.
     The surface stays level in the world even when the vessel tilts (clipping plane + an elliptical top).
     set(level) = local height along the vessel's axis; set(y, true) = world height. */
  function vessel(K, parent, inner, color, o) {
    o = o || {};
    var k = o.k || 1;
    var clip = new T.Plane(new T.Vector3(0, -1, 0), 0);
    var mat = K.m.gloss(color, { own: true, clippingPlanes: [clip], roughness: 0.16, clearcoat: 0.3, envMapIntensity: 0.5 });
    var prof = [[0.001, inner[0][1]]].concat(inner.map(function (q) { return [q[0] * k, q[1]]; }));
    var body = K.lathe(prof, mat, null, { p: parent, seg: 40, cast: false });
    mat.side = T.DoubleSide; body.material = mat;
    var topMat = o.topMat || K.m.gloss(color, { own: true, roughness: 0.15, clearcoat: 0.3, envMapIntensity: 0.5 });
    var hold = K.group(null), top = K.mesh(new T.CircleGeometry(1, 40), topMat, null, { p: hold, rx: -Math.PI / 2, cast: false });
    if (o.clear) { [mat, topMat].forEach(function (m) { m.transparent = true; m.opacity = o.clear; m.depthWrite = false; }); }
    var o0 = new T.Vector3(), d = new T.Vector3();
    function rad(y) {
      for (var i = 1; i < inner.length; i++) if (y <= inner[i][1] || i === inner.length - 1) { var a = inner[i - 1], b = inner[i], u = clamp((y - a[1]) / (b[1] - a[1])); return (a[0] + (b[0] - a[0]) * u) * k; }
      return inner[0][0] * k;
    }
    var api = { mat: mat, topMat: topMat, top: top, body: body, hold: hold, rad: rad, s: 0,
      set: function (lv, world) {
        parent.updateMatrixWorld(true);
        o0.set(0, 0, 0); parent.localToWorld(o0);
        d.set(0, 1, 0); parent.localToWorld(d); d.sub(o0);
        var dy = Math.max(0.12, d.y), s = world ? (lv - o0.y) / dy : lv;
        var y0 = inner[0][1], y1 = inner[inner.length - 1][1];
        var on = s > y0 + 0.004 && seen(parent);
        body.visible = hold.visible = on; api.s = s;
        if (!on) return;
        s = Math.min(s, y1);
        clip.constant = o0.y + d.y * s;
        hold.position.copy(o0).addScaledVector(d, s);
        var L = d.length(), r = rad(s) * L * 0.985;
        hold.rotation.set(0, -Math.atan2(d.z, d.x), 0);
        top.scale.set(r * L / dy, r, 1);
      } };
    return api;
  }
  /* Point a pouring vessel: tilt it, then move it so its tip lands on target. k 0..1 blends from the rest pose. */
  var _w = new T.Vector3(), _off = new T.Vector3();
  function aimTip(g, tip, base, target, rot, k, rot0) {
    rot0 = rot0 || [0, rot[1], 0];
    g.rotation.set(H.lerp(rot0[0], rot[0], k), H.lerp(rot0[1], rot[1], k), H.lerp(rot0[2], rot[2], k));
    g.position.copy(base); g.updateMatrixWorld(true);
    tip.getWorldPosition(_w);
    g.position.addScaledVector(_off.copy(target).sub(_w), k);
    g.updateMatrixWorld(true);
  }
  /* a gas ring with blue flames; size(S) 0..1 */
  function stove(K, pos, size, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), R = o.r || 0.75;
    K.cyl(R, R + 0.05, 0.12, M.black(), [0, 0.06, 0], { p: g });
    K.cyl(R * 0.4, R * 0.43, 0.1, M.iron(), [0, 0.16, 0], { p: g });
    K.cyl(R * 0.3, R * 0.3, 0.04, M.metal('#3a3d42'), [0, 0.22, 0], { p: g });
    for (var a = 0; a < 4; a++) { var an = a * Math.PI / 2 + 0.4; K.box(R * 0.82, 0.06, 0.07, M.iron(), [Math.cos(an) * R * 0.56, 0.36, Math.sin(an) * R * 0.56], { p: g, ry: -an, r: 0.01 }); }
    K.cyl(0.09, 0.09, 0.12, M.black(), [R * 0.75, 0.1, R * 0.75], { p: g, rx: Math.PI / 2 });
    var fl = [];
    for (var i = 0; i < 18; i++) { var b = i / 18 * Math.PI * 2; fl.push(K.glow([Math.cos(b) * R * 0.4, 0.24, Math.sin(b) * R * 0.4], '#3d8bff', 0.22, { p: g })); }
    K.on(function (S) { var k = size(S); fl.forEach(function (f, j) { f.material.opacity = k > 0.02 ? 0.55 + 0.15 * Math.sin(S.t * 20 + j) : 0; f.scale.setScalar(0.12 + k * 0.22 + 0.03 * Math.sin(S.t * 17 + j * 2)); f.position.y = 0.24 + k * 0.06; }); });
    return g;
  }
  /* a pouring jug with a lip at +x. Returns {g, tip, liq} */
  function jug(K, pos, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), mat = o.mat || M.glass('#f4fbff', 0.28), s = o.s || 1;
    K.lathe([[0.001, 0], [0.22 * s, 0], [0.24 * s, 0.03], [0.25 * s, 0.4 * s], [0.2 * s, 0.5 * s], [0.23 * s, 0.57 * s]], mat, null, { p: g, shell: !!o.shell });
    K.extrude([[0, -0.07 * s], [0.11 * s, 0], [0, 0.07 * s]], 0.02, mat, [0.2 * s, 0.565 * s, 0], { p: g, rx: Math.PI / 2 });
    K.tube([[-0.24 * s, 0.45 * s, 0], [-0.4 * s, 0.42 * s, 0], [-0.4 * s, 0.14 * s, 0], [-0.25 * s, 0.1 * s, 0]], 0.028 * s, o.handle || mat, { p: g, seg: 30 });
    var tip = K.group([0.31 * s, 0.57 * s, 0], { p: g });
    var liq = o.color ? vessel(K, g, [[0.21 * s, 0.02], [0.235 * s, 0.4 * s], [0.19 * s, 0.5 * s]], o.color, { clear: o.clear }) : null;
    return { g: g, tip: tip, liq: liq };
  }
  /* ice cubes: n rounded clear boxes in a parent; returns the meshes */
  function iceCubes(K, n, size, place, o) {
    var mat = K.m.glass('#ffffff', 0.5, { own: true }), cubes = [];
    mat.roughness = 0.12; mat.color.set('#eef8ff');
    for (var i = 0; i < n; i++) {
      var p = place(i);
      cubes.push(K.box(size, size * 0.92, size, mat, p, { p: o && o.p, r: size * 0.18, rx: rnd(i) * 0.8, ry: rnd(i + 1) * 3, rz: rnd(i + 2) * 0.6 }));
    }
    return cubes;
  }

  /* ================= TURKISH COFFEE ================= */
  var SUGAR = ['Sade 不加糖|Sade (no sugar)', 'Az şekerli 少糖|Az şekerli (a little)', 'Orta 中糖|Orta (medium)', 'Şekerli 甜|Şekerli (sweet)'];
  function turkModel(sug, S) {
    var x = (S && S.x) || {}, heat = x.heat == null ? 2 : x.heat;
    var time = 210 * Math.pow(2 / heat, 0.75), boil = heat >= 4;
    var E = C.ext(C.x({ grind: 0.6, grind0: 0.6, temp: 96, temp0: 96, time: time, time0: 210, tk: 0.35 })) + (boil ? 2 : 0);
    return { sug: sug, heat: heat, time: time, boil: boil, E: E,
      foam: heat <= 2 ? '厚而细|Thick and fine' : heat === 3 ? '较薄|Thinner' : '冲出来、散掉|Boils over and collapses',
      tsp: ['0|0', '约 ½ 茶匙|about ½ tsp', '约 1 茶匙|about 1 tsp', '约 2 茶匙|about 2 tsp'][sug] };
  }
  H.item({
    id: 'turkish', room: 'world', e: '🇹🇷', n: '土耳其咖啡（铜壶 cezve）|Turkish coffee (cezve)',
    what: '把磨得像面粉一样细的咖啡粉、冷水和（按口味）糖一起放进长柄小铜壶（cezve，也叫 ibrik），在小火或热沙上慢慢加热，泡沫升到壶口、还没滚之前离火，连泡沫一起倒进小杯，粉渣沉在杯底。|Powder-fine coffee, cold water and sugar to taste go into a small long-handled copper pot (cezve, also called ibrik). It is heated slowly on low heat or in hot sand; when the foam rises to the rim, just before it boils, it is taken off and poured with its foam into a small cup, where the grounds settle.',
    how: '咖啡粉极细，所以不用过滤：粉直接留在咖啡里，慢慢加热时一边溶出味道，一边和气泡一起形成又厚又细的泡沫（köpük）。火要小，让泡沫慢慢升起；一旦滚开，泡沫会散掉，味道也变苦。糖要在加热前放，因为之后搅拌会弄坏泡沫。倒好后等一两分钟，粉渣沉到杯底再喝。在中东一些地区，人们还会加小豆蔻。|The coffee is so fine that it is never filtered: the powder stays in the drink, dissolving as it slowly heats and helping trap bubbles into a thick, fine foam (köpük). Low heat lets the foam rise gently; if it boils, the foam collapses and the taste turns bitter. Sugar goes in before heating, because stirring later would spoil the foam. After pouring, wait a minute or two for the grounds to settle before sipping. In parts of the Middle East cardamom is added too.',
    nums: [['粉量|Coffee', '每杯约 6–8 g（一满茶匙）|about 6–8 g per cup (a heaped teaspoon)'], ['水|Water', '每杯约 60–70 ml 冷水|about 60–70 ml cold water per cup'], ['研磨|Grind', '最细，像面粉|The finest, like flour'], ['火力|Heat', '小火或热沙|Low heat or hot sand'], ['时间|Time', '约 3–4 分钟到起泡|about 3–4 minutes to foam']],
    gear: '长柄铜壶（cezve）、极细咖啡粉、冷水、糖（可选）、小杯和一杯清水|Long-handled cezve, powder-fine coffee, cold water, sugar (optional), small cup and a glass of water',
    method: [
      '用要喝的小杯量冷水，倒进 cezve，每杯一份。|Measure cold water with the cup you will drink from and pour it into the cezve, one cupful per person.',
      '每杯加一满茶匙（约 7 g）极细咖啡粉，按口味加糖，轻轻搅匀（之后就不要再搅）。|Add a heaped teaspoon (about 7 g) of powder-fine coffee per cup and sugar to taste, and stir gently (do not stir again later).',
      '放在小火或热沙上慢慢加热，大约 3–4 分钟。|Heat slowly on low heat or in hot sand for about 3–4 minutes.',
      '泡沫升到壶口、快要滚的时候马上离火。|As soon as the foam rises to the rim, just before it boils, take it off the heat.',
      '先把泡沫分到每个杯子，再慢慢倒入咖啡。|Share the foam between the cups first, then pour in the coffee slowly.',
      '等一两分钟让粉渣沉底，配一杯清水慢慢喝，杯底的粉渣不要喝。|Wait a minute or two for the grounds to settle, sip slowly with a glass of water, and leave the sludge at the bottom.'
    ],
    fixes: [
      ['没有泡沫|No foam', '火太大或滚开了；用小火，泡沫一升起就离火。粉要新鲜、够细。|The heat was too high or it boiled; use low heat and lift it as soon as the foam rises. Use fresh, very fine coffee.'],
      ['溢出炉面|Boils over', '一直看着它，泡沫快到壶口就拿起来。|Watch it the whole time and lift it as the foam nears the rim.'],
      ['喝到很多粉|Gritty to drink', '倒好后多等一会儿，慢慢喝，留下最后一口。|Wait a little longer after pouring, sip slowly and leave the last mouthful.']
    ],
    year: 1554, place: ['土耳其伊斯坦布尔|Istanbul, Türkiye', 41.01, 28.97],
    hist: '据传 1554 年，伊斯坦布尔开了最早的一批咖啡馆之一，之后用 cezve 煮的咖啡传遍奥斯曼帝国、中东和巴尔干。2013 年，联合国教科文组织把“土耳其咖啡文化与传统”列入人类非物质文化遗产名录。|Traditionally, one of the first coffee houses in Istanbul opened in 1554, and coffee made in a cezve spread across the Ottoman Empire, the Middle East and the Balkans. In 2013 UNESCO listed "Turkish coffee culture and tradition" as Intangible Cultural Heritage of Humanity.',
    facts: ['传统上咖啡会配一杯清水，有时还配一块土耳其软糖。|It is traditionally served with a glass of water, sometimes with a piece of Turkish delight.', '有些人喝完会把杯子倒扣在碟上，看杯底粉渣的图案“算命”，这是一种好玩的习俗。|Some people turn the finished cup upside down on the saucer and "read" the pattern of the grounds, a playful custom.', '在热沙上煮是很老的方法：沙子包住壶身，热得很均匀。|Brewing in hot sand is an old method: the sand hugs the pot and heats it very evenly.'],
    safety: '铜壶和长柄会很烫，泡沫会突然冲出来，要一直看着。热沙关掉后还会烫很久，不要用手摸。小朋友不宜喝咖啡。|The copper pot and its handle get very hot and the foam can surge up suddenly, so watch it all the time. Hot sand stays hot long after it is switched off; never touch it. Coffee is not for young children.',
    quiz: [
      ['土耳其咖啡什么时候离火？|When do you take Turkish coffee off the heat?', ['滚开 5 分钟后|After boiling for 5 minutes', '泡沫升到壶口、还没滚开时|When the foam reaches the rim, before it boils', '一放上去就拿开|As soon as it is put on'], 1, '滚开会让泡沫散掉、味道变苦。|Boiling collapses the foam and makes it bitter.'],
      ['糖应该什么时候加？|When is the sugar added?', ['加热前，和冷水、咖啡一起|Before heating, with the cold water and coffee', '倒进杯子以后|After pouring into the cup', '最后撒在泡沫上|Sprinkled on the foam at the end'], 0, '加热后再搅拌会弄坏泡沫。|Stirring after heating would spoil the foam.'],
      ['为什么不要喝最后一口？|Why leave the last sip?', ['因为太甜|It is too sweet', '因为已经冷了|It has gone cold', '因为粉渣沉在杯底|The grounds have settled there'], 2, '土耳其咖啡不过滤，细粉都沉在杯底。|Turkish coffee is not filtered, so the fine grounds settle at the bottom.']
    ],
    wiki: ['Turkish coffee', '土耳其咖啡'], media: 'turkish coffee cezve',
    ctrl: { n: '糖（点单说法）|Sugar (how you order)', min: 0, max: 3, step: 1, val: 2, names: SUGAR },
    more: [{ id: 'heat', e: '🔥', n: '火力|Heat', min: 1, max: 5, step: 1, val: 2, names: ['很小|Very low', '小（推荐）|Low (best)', '中|Medium', '大|High', '很大|Very high'] }],
    out: function (v, S) {
      var m = turkModel(v, S);
      return [['每杯糖|Sugar per cup', m.tsp], ['起泡时间|Time to foam', mmss(m.time)], ['泡沫|Foam', m.foam], ['味道|Taste', m.boil ? '偏苦、泡沫少|Bitter, little foam' : v === 0 ? '浓、厚、微苦|Strong, thick, a little bitter' : v === 3 ? '浓、厚、很甜|Strong, thick, very sweet' : '浓、厚、带甜|Strong, thick, sweetened']];
    },
    chain: ['冷水与细粉|Cold water & powder', '慢慢加热|Slow heat', '泡沫升起|Foam rises', '连泡沫倒出|Pour with foam', '粉渣沉底|Grounds settle'],
    view: { cam: [2.5, 2.5, 5.7], at: [0.2, 1.05, 0.2] }, powerAt: 1,
    steps: [
      { c: '倒入冷水（每杯约 65 ml），加一满茶匙像面粉一样细的咖啡粉，按点单加糖，轻轻搅匀。|Pour in cold water (about 65 ml per cup), add a heaped teaspoon of flour-fine coffee and sugar for your order, and stir gently.', chain: 0, cam: [2.3, 3.0, 6.0], at: [0.0, 1.55, 0.2], d: 8 },
      { c: 'cezve 埋进热沙里慢慢加热。X 光：热从下面穿过沙子包住壶身，细粉在水里慢慢翻动、溶出味道。|The cezve sits deep in hot sand and warms slowly. X-ray: heat rises through the sand and wraps the pot, while the fine powder slowly turns over in the water and dissolves.', chain: 1, xray: true, cam: [1.4, 1.9, 4.4], at: [-0.45, 0.85, 0.2], d: 7 },
      { c: 'X 光看泡沫：细粉和小气泡挤在一起，一层厚泡沫慢慢升到壶口。快要滚开时马上把壶提起来。|X-ray of the foam: fine powder and tiny bubbles pack together and a thick layer creeps up to the rim. Lift the pot just before it boils.', chain: 2, xray: true, cam: [1.1, 2.2, 3.7], at: [-0.45, 1.25, 0.2], d: 8 },
      { c: '先把泡沫倒进小杯，再慢慢倒入咖啡，泡沫浮在最上面。|Pour the foam into the little cup first, then the coffee slowly, so the foam stays on top.', chain: 3, cam: [2.9, 2.6, 5.7], at: [0.35, 1.2, 0.5], d: 8 },
      { c: 'X 光：没有过滤的细粉慢慢沉到杯底。等一两分钟再喝，配一口清水，杯底的粉渣留下。|X-ray: the unfiltered powder slowly sinks to the bottom. Wait a minute or two, sip with some water, and leave the sludge behind.', chain: 4, xray: true, cam: [2.3, 2.0, 4.6], at: [0.45, 0.75, 0.6], d: 9 }
    ],
    sound: 'bubble', loud: function (S) { return S.step === 2 ? 0.35 : S.step === 1 ? 0.12 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#6e4b33', tile: '#efe4cf' });
      var Z = 0.2, SX = -0.45, brass = M.brass(), cu = M.copper();
      /* ----- the hot-sand heater ----- */
      var heater = K.group([SX, 0, Z]);
      K.cyl(0.98, 1.04, 0.34, M.iron(), [0, 0.17, 0], { p: heater, shell: true });
      var slitM = M.glow('#ff6a1a', 0);
      for (var s = 0; s < 7; s++) { var th = (s - 3) * 0.2; K.box(0.06, 0.16, 0.03, slitM, [Math.sin(th) * 1.02, 0.17, Math.cos(th) * 1.02], { p: heater, ry: th, r: 0.01 }); }
      K.lathe([[0.001, 0.34], [0.95, 0.34], [1.02, 0.4], [1.06, 0.66], [1.12, 0.68], [1.09, 0.7]], brass, null, { p: heater, shell: true });
      var sandM = new T.MeshStandardMaterial({ map: H.tex.speckle('#c99d5e'), roughness: 0.96 });
      K.cyl(1.03, 0.96, 0.3, sandM, [0, 0.5, 0], { p: heater, shell: true });
      var mound = K.torus(0.47, 0.07, sandM, [0, 0.64, 0], { p: heater, rx: Math.PI / 2 });
      mound.scale.z = 0.6;
      var elem = K.element([SX, 0.2, Z], 1.3, 1.0, 8, 0.035);
      K.label('热沙|Hot sand', [SX - 0.75, 0.75, Z + 0.55], { to: 2 });
      /* heat rising through the sand (X-ray) */
      K.particles(46, '#ff7a2a', 0.08, function (i, v, S2) {
        if (!S2.xray || !S2.on || S2.step > 2 || hot < 0.1) return false;
        var u = H.frac(S2.t * (0.3 + hot * 0.3) + rnd(i)), a = rnd(i + 1) * 6.28, r = 0.3 + rnd(i + 2) * 0.62;
        v.set(SX + Math.cos(a) * r * (1 - u * 0.4), 0.22 + u * 0.45, Z + Math.sin(a) * r * (1 - u * 0.4));
      }, { tex: 'spark', o: 0.9, add: true });
      /* ----- the cezve ----- */
      var F = 1.3, cz = K.group([SX, 0.38, Z]);
      cz.scale.setScalar(F);
      K.lathe([[0.001, 0], [0.3, 0], [0.33, 0.03], [0.36, 0.25], [0.33, 0.5], [0.25, 0.75], [0.245, 0.82], [0.3, 0.92], [0.315, 0.935], [0.3, 0.94]], cu, null, { p: cz, shell: true });
      K.torus(0.253, 0.016, brass, [0, 0.79, 0], { p: cz, rx: Math.PI / 2 });
      K.torus(0.345, 0.012, M.copper({ roughness: 0.5 }), [0, 0.3, 0], { p: cz, rx: Math.PI / 2 });
      K.extrude([[0, -0.1], [0.14, 0], [0, 0.1]], 0.022, cu, [0.27, 0.93, 0], { p: cz, rx: Math.PI / 2, shell: true });
      K.box(0.1, 0.12, 0.06, brass, [-0.26, 0.72, 0], { p: cz, r: 0.015 });
      K.rod([-0.28, 0.72, 0], [-0.62, 0.9, 0], 0.028, brass, { p: cz });
      K.rod([-0.6, 0.89, 0], [-1.02, 1.1, 0], 0.052, M.wood('#4a2c18'), { p: cz });
      K.ball(0.06, brass, [-1.03, 1.105, 0], { p: cz });
      var czTip = K.group([0.42, 0.95, 0], { p: cz });
      var INNER = [[0.29, 0.03], [0.335, 0.25], [0.305, 0.5], [0.226, 0.75], [0.232, 0.82], [0.28, 0.91]];
      var foamM = new T.MeshStandardMaterial({ map: foamTex('#a8703f', '214,170,120', '96,56,28'), roughness: 0.75 });
      var lq = vessel(K, cz, INNER, '#3a1d0d');
      var foam = vessel(K, cz, INNER, '#b07a48', { k: 0.97, topMat: foamM });
      foam.mat.roughness = 0.7; foam.mat.clearcoat = 0;
      K.label('长柄铜壶 cezve|Cezve, the long-handled pot', [SX - 1.0, 1.85, Z - 0.6], { to: 1 });
      K.label('泡沫 köpük|Foam (köpük)', [SX + 0.55, 1.6, Z + 0.3], { xray: true, from: 2, to: 2 });
      /* fine grounds swirling inside, foam bubbles (local to the cezve) */
      K.particles(70, '#2a160b', 0.035, function (i, v, S2) {
        if (S2.step > 2 || !(S2.step > 0 || S2.f > 0.42)) return false;
        var lvl = Math.min(lq.s, 0.85), a = rnd(i) * 6.28 + S2.t * (0.2 + hot * 0.8) * (rnd(i + 3) > 0.5 ? 1 : -1), r = Math.sqrt(rnd(i + 1)) * 0.22;
        var y = S2.step === 0 ? lvl - 0.02 - rnd(i + 2) * (S2.f > 0.65 ? lvl - 0.1 : 0.04) : 0.08 + H.frac(rnd(i + 2) + S2.t * 0.08 * hot) * (lvl - 0.1);
        if (S2.step === 2 && i % 3 === 0) y = lvl + rnd(i + 4) * Math.max(0, foam.s - lvl);
        v.set(Math.cos(a) * r, y, Math.sin(a) * r);
      }, { p: cz, o: 1 });
      K.particles(60, '#fff6e6', 0.03, function (i, v, S2) {
        if (!S2.xray || S2.step !== 2 || foam.s <= lq.s + 0.01) return false;
        var a = rnd(i) * 6.28 + S2.t * 0.3, r = Math.sqrt(rnd(i + 1)) * 0.21, y = lq.s + rnd(i + 2) * (foam.s - lq.s);
        v.set(Math.cos(a) * r, y + Math.sin(S2.t * 5 + i) * 0.006, Math.sin(a) * r);
      }, { p: cz, tex: 'drop', o: 0.95 });
      /* boil-over when the heat is too high */
      K.particles(24, '#8a5a32', 0.07, function (i, v, S2) {
        if (!(m.boil && S2.step === 2 && S2.f > 0.5 && S2.f < 0.86)) return false;
        var u = H.frac(S2.t * 0.9 + rnd(i));
        _tp.set(0.33, 0.93 - u * 0.75, (rnd(i + 1) - 0.5) * 0.2); cz.localToWorld(_tp); v.copy(_tp);
      }, { o: 1 });
      var _tp = new T.Vector3();
      /* ----- water jug, powder, sugar and spoon for step 0 ----- */
      var jg = jug(K, [0.75, 0, Z - 0.75], { color: '#bfe6ff', clear: 0.5 });
      var jBase = new T.Vector3(0.75, 0, Z - 0.75), jTgt = new T.Vector3(SX + 0.08, 1.88, Z), stream = C.pour(K, '#cdeeff');
      var mouth = new T.Vector3(SX, 1.2, Z);
      K.particles(60, '#3b2112', 0.05, function (i, v, S2) {
        if (S2.step !== 0 || S2.f < 0.36 || S2.f > 0.56) return false;
        var u = H.frac(S2.t * 1.3 + rnd(i)); v.set(SX + (rnd(i + 1) - 0.5) * 0.12, 2.25 - u * 0.75, Z + (rnd(i + 2) - 0.5) * 0.12);
      }, { o: 1 });
      var spoonCoffee = K.group([SX + 0.05, 2.3, Z]);
      K.rod([0, 0, 0], [0.5, 0.18, 0], 0.016, brass, { p: spoonCoffee });
      K.ball(0.07, brass, [0, -0.01, 0], { p: spoonCoffee, s: [1, 0.4, 0.75] });
      K.ball(0.05, CM.grounds, [0, 0.015, 0], { p: spoonCoffee, s: [1, 0.45, 0.8] });
      var sugars = [];
      for (var q = 0; q < 3; q++) sugars.push(K.box(0.09, 0.09, 0.09, M.matte('#fbfbf7'), [SX, 2, Z], { r: 0.01 }));
      var stir = K.group([SX, 1.3, Z]);
      K.rod([0.08, -0.15, 0], [0.22, 0.75, 0.05], 0.014, M.steel(), { p: stir });
      /* coffee tin */
      var tin = K.group([-1.45, 0, Z + 1.0]);
      K.cyl(0.24, 0.24, 0.5, brass, [0, 0.25, 0], { p: tin });
      K.cyl(0.25, 0.25, 0.06, M.copper(), [0, 0.52, 0], { p: tin });
      K.torus(0.245, 0.012, M.copper(), [0, 0.15, 0], { p: tin, rx: Math.PI / 2 });
      /* ----- the cup (fincan), saucer, glass of water, Turkish delight ----- */
      var CX = 1.12, CZ = Z + 0.78;
      var cup = C.cup(K, [CX, 0, CZ], 0.25, 0.36);
      K.torus(0.245, 0.016, M.gloss('#1d8c8c'), [0, 0.29, 0], { p: cup.g, rx: Math.PI / 2 });
      K.torus(0.25, 0.008, M.brass(), [0, 0.36, 0], { p: cup.g, rx: Math.PI / 2 });
      cup.topMat.map = foamM.map; cup.topMat.color.set('#ffffff'); cup.topMat.roughness = 0.75; cup.topMat.clearcoat = 0; cup.topMat.needsUpdate = true;
      cup.mat.color.set('#2a150a');
      var telve = K.cyl(0.15, 0.13, 0.05, CM.grounds, [CX, 0.14, CZ]);
      var wg = C.cup(K, [1.55, 0, Z - 0.2], 0.19, 0.55, { glass: true, saucer: false });
      wg.mat.color.set('#d9f1ff'); wg.mat.transparent = true; wg.mat.opacity = 0.45; wg.topMat.color.set('#d9f1ff'); wg.topMat.transparent = true; wg.topMat.opacity = 0.5;
      var plate = K.group([0.3, 0, Z + 1.35]);
      K.cyl(0.3, 0.25, 0.04, M.ceramic('#f6f1e8'), [0, 0.02, 0], { p: plate });
      for (var lk = 0; lk < 3; lk++) K.box(0.14, 0.12, 0.14, M.matte(lk === 1 ? '#f4c66a' : '#f2a7b8'), [Math.cos(lk * 2.1) * 0.11, 0.1, Math.sin(lk * 2.1) * 0.11], { p: plate, r: 0.03, ry: lk });
      K.label('粉渣沉底|Grounds settle', [CX + 0.35, 0.25, CZ + 0.15], { xray: true, from: 4 });
      /* settling grounds in the cup (X-ray) */
      var settleP = K.particles(60, '#9a6238', 0.05, function (i, v, S2) {
        if (S2.step < 3 || cupLvl < 0.05 || !S2.xray) return false;
        var a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 1)) * 0.17, top = 0.13 + cupLvl * 0.22;
        var settle = S2.step === 4 ? clamp(S2.f * (1.2 + rnd(i + 2) * 1.4)) : 0;
        v.set(CX + Math.cos(a) * r * (1 - settle * 0.25), H.lerp(0.14 + rnd(i + 3) * (top - 0.14), 0.15, settle), CZ + Math.sin(a) * r * (1 - settle * 0.25));
      }, { o: 1 });
      settleP.material.depthTest = false; settleP.renderOrder = 9;
      /* ----- animation ----- */
      var m = turkModel(2, S), hot = 0, cupLvl = 0, inSand = new T.Vector3(SX, 0.38, Z), cupTgt = new T.Vector3(CX - 0.02, 0.8, CZ - 0.02), cupIn = new T.Vector3(CX, 0.3, CZ);
      var wcol = new T.Color('#9fd4f5'), ccol = new T.Color('#3a1d0d'), tmp = new T.Color();
      K.on(function () {
        m = turkModel(S.v, S);
        hot += ((S.on && S.step <= 2 ? 1 : 0) - hot) * Math.min(1, S.dt * 1.5);
        var hk = hot * (0.35 + m.heat * 0.13);
        K.heat(elem, hk); slitM.emissiveIntensity = hk * 1.6;
        /* step 0: water, then coffee, sugar and a stir */
        var water = S.step === 0 ? clamp(S.f / 0.32) : 1;
        var lvl = 0.03 + 0.57 * water + (S.step > 0 || S.f > 0.45 ? 0.02 : 0);
        var pourJ = S.step === 0 ? clamp(S.f / 0.06) * clamp((0.36 - S.f) / 0.05) : 0;
        aimTip(jg.g, jg.tip, jBase, jTgt, [0, Math.PI, -1.25], H.ease(pourJ));
        jg.liq.set(0.42 - (S.step > 0 ? 0.3 : 0.3 * clamp(S.f / 0.32)));
        stream.set(jg.tip, mouth, pourJ > 0.9 ? 1 : 0, 0.028);
        spoonCoffee.visible = S.step === 0 && S.f > 0.34 && S.f < 0.58;
        spoonCoffee.rotation.z = -clamp((S.f - 0.36) / 0.15) * 1.2;
        sugars.forEach(function (c, j) {
          var u = S.step === 0 ? clamp((S.f - 0.56 - j * 0.025) / 0.06) : 1;
          c.visible = j < S.v && S.step === 0 && u > 0 && u < 1;
          c.position.set(SX + (j - 1) * 0.06, 2.1 - u * 0.75, Z); c.rotation.set(u * 3, u * 2, 0);
        });
        stir.visible = S.step === 0 && S.f > 0.64 && S.f < 0.95;
        stir.rotation.y += S.dt * 5;
        /* where the cezve is: in the sand, lifted, pouring */
        var lift = S.step === 2 ? H.ease((S.f - 0.84) / 0.14) : S.step > 2 ? 1 : 0;
        var go = S.step === 3 ? H.ease(S.f / 0.25) : S.step > 3 ? 1 : 0;
        var back = S.step === 3 ? H.ease((S.f - 0.86) / 0.14) : S.step > 3 ? 1 : 0;
        var k = go * (1 - back);
        _off.copy(inSand); _off.y += lift * 0.55 * (1 - back);
        aimTip(cz, czTip, _off, cupTgt, [0, -0.4, -1.05], k);
        mound.visible = lift * (1 - back) < 0.05;
        /* liquid and foam */
        var rise = S.step < 2 ? (S.step === 1 ? S.f * 0.02 : 0) : S.step === 2 ? H.ease(S.f / 0.82) : 1;
        var foamTop = lvl + (0.9 - lvl) * rise * (m.boil ? 1 : 0.97) + 0.01;
        if (m.boil && S.step === 2 && S.f > 0.6) foamTop = lvl + (0.9 - lvl) * (0.6 + 0.4 * Math.abs(Math.sin(S.t * 3)));
        var pouring = S.step === 3 ? clamp((S.f - 0.25) / 0.58) : S.step > 3 ? 1 : 0;
        if (S.step === 3 && k > 0.99) {
          czTip.getWorldPosition(_tp);
          var wl = _tp.y + 0.02 - pouring * 0.75;
          lq.set(wl, true); foam.set(wl + (m.boil ? 0.02 : 0.07) * (1 - pouring * 0.6), true);
        } else if (S.step >= 3) { lq.set(0); foam.set(0); }
        else { lq.set(lvl); foam.set(foamTop); }
        foam.body.visible = foam.hold.visible = foam.hold.visible && foam.s > lq.s + 0.012;
        tmp.copy(wcol).lerp(ccol, S.step === 0 ? clamp((S.f - 0.4) / 0.3) : 1);
        lq.mat.color.copy(tmp); lq.topMat.color.copy(tmp);
        /* the cup */
        cupLvl = S.step === 3 ? clamp((S.f - 0.28) / 0.55) * 0.86 : S.step > 3 ? 0.86 : 0;
        cup.fill(cupLvl, 0.002, S.t);
        cup.topMat.color.set(m.boil ? '#6b4a33' : '#ffffff');
        var pourC = S.step === 3 && pouring > 0 && pouring < 1 && k > 0.99;
        if (pourC) { cupIn.y = 0.12 + cupLvl * 0.22 + 0.08; cStream.set(czTip, cupIn, 1, 0.03); } else cStream.set(czTip, cupIn, 0, 0.03);
        C.brewColor(cStream.mat.color, 0.85, null).lerp(tmp.set('#a8703f'), pouring < 0.2 ? 0.7 : 0.1);
        telve.visible = S.step === 4; telve.scale.y = 0.2 + clamp(S.f * 1.5) * 0.8;
        wg.fill(0.8, 0.002, S.t);
      });
      var cStream = C.pour(K, '#3a1d0d'); cStream.mat.opacity = 1; cStream.mat.transparent = false;
    }
  });
  /* ================= NEAPOLITAN FLIP POT ================= */
  var GR5 = ['细|Fine', '中细|Medium-fine', '中粗（推荐）|Medium-coarse (best)', '粗|Coarse', '很粗|Very coarse'];
  function napModel(g) {
    var time = 240 * Math.pow(3 / g, 0.7);
    var E = C.ext(C.x({ grind: g, grind0: 3, gk: 0.35, temp: 90, temp0: 90, time: time, time0: 240, tk: 0.25 }));
    return { g: g, time: time, E: E, tds: C.tds(E, 20, 180) };
  }
  H.item({
    id: 'napoletana', room: 'world', e: '🇮🇹', n: '那不勒斯翻转壶（cuccumella）|Neapolitan flip pot (cuccumella)',
    what: '那不勒斯传统的“翻转”咖啡壶：先在下层把水烧热，再把整个壶倒过来，热水靠重力一滴一滴穿过咖啡粉，流进另一半壶里。不用压力，味道比摩卡壶柔和、干净。|The traditional "flip" coffee pot of Naples. Water is heated in the bottom half, then the whole pot is turned upside down and the hot water drips through the coffee by gravity into the other half. There is no pressure, so it tastes softer and cleaner than moka-pot coffee.',
    how: '壶有三部分：装水的下壶（靠近顶部有一个小孔）、中间装咖啡粉的滤篮，和倒扣在上面、带壶嘴的上壶。加热时，小孔冒出蒸汽或水，说明水快滚了。离火翻转后，热水在上面，只能靠重力慢慢渗过粉层，所以要几分钟，粉要比摩卡壶粗一点。传统上还会在壶嘴套一个小纸筒“cuppetiello”，据说可以留住香气。|The pot has three parts: the water half (with a small hole near its top), the filter basket with the coffee in the middle, and the half with the spout, which sits upside down on top. When steam or water comes out of the little hole, the water is nearly boiling. After the pot is taken off the heat and flipped, the hot water is on top and can only seep down through the coffee by gravity, so it takes a few minutes and the grind is a little coarser than for a moka pot. Traditionally a small paper cone, the "cuppetiello", is put over the spout, said to keep the aroma in.',
    nums: [['比例|Ratio', '约 1:10–1:12（约 20 g : 220 ml）|about 1:10–1:12 (about 20 g : 220 ml)'], ['研磨|Grind', '中粗，比摩卡壶粗|Medium-coarse, coarser than moka'], ['水|Water', '在壶里加热到接近沸腾|Heated in the pot until nearly boiling'], ['滴滤时间|Drip time', '约 3–5 分钟|about 3–5 minutes'], ['压力|Pressure', '没有，只靠重力|None, gravity only']],
    gear: '那不勒斯翻转壶、炉子、中粗咖啡粉、小纸筒（可选）、小杯|Neapolitan flip pot, stove, medium-coarse coffee, small paper cone (optional), small cups',
    method: [
      '在没有壶嘴的那一半倒水，水面在小孔下面。|Fill the half without the spout with water, below the small hole.',
      '滤篮装满中粗咖啡粉，盖上带孔的小盖，放进水壶里。|Fill the filter basket with medium-coarse coffee, put on its perforated cap and set it in the water half.',
      '把带壶嘴的另一半倒扣在上面，壶嘴朝下。|Put the spouted half on top, upside down, spout pointing down.',
      '中火加热，小孔冒出蒸汽或几滴水时离火。|Heat on medium; when steam or a few drops come out of the small hole, take it off the heat.',
      '握住两个把手，把整个壶翻过来，壶嘴套上纸筒，等 3–5 分钟滴完。|Hold both handles and flip the whole pot over, put a paper cone on the spout, and wait 3–5 minutes for it to drip through.',
      '拿掉上面的水壶和滤篮，用带壶嘴的那一半倒进小杯。|Lift off the water half and basket, and pour from the spouted half into small cups.'
    ],
    fixes: [['滴得很慢、很苦|Drips very slowly, bitter', '磨粗一点，粉不要压紧。|Grind coarser and don\'t pack the coffee down.'], ['很淡|Weak', '磨细一点，或滤篮装满一点。|Grind a little finer, or fill the basket fuller.'], ['小孔一直不冒气|The hole never steams', '水放太少或火太小，再等等；水不要加过小孔。|Too little water or too low a heat; wait a little longer, and never fill above the hole.']],
    year: 1819, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '一般认为翻转式滴滤壶是 1819 年巴黎一位叫莫里兹（Morize）的锡匠发明的。它后来在那不勒斯特别流行，成为当地家庭咖啡的象征，直到二十世纪摩卡壶普及。|The flip drip pot is generally credited to a Paris tinsmith named Morize in 1819. It later became especially popular in Naples and a symbol of home coffee there, until the moka pot spread in the twentieth century.',
    facts: ['“cuccumella” 来自那不勒斯话的 “cuccuma”，意思是铜或陶的小壶。|"Cuccumella" comes from the Neapolitan word "cuccuma", a small copper or clay pot.', '因为只靠重力，翻转壶的咖啡没有 crema，口感更像浓一点的滴滤咖啡。|Because it works by gravity alone, flip-pot coffee has no crema and is more like strong drip coffee.'],
    safety: '翻转时里面是接近沸腾的水：两只手握住把手，用布垫着，慢慢翻。不要堵住小孔，也不要在火上翻。|When you flip it, it holds nearly boiling water: grip both handles with a cloth and turn it slowly. Never block the small hole and never flip it over the flame.',
    quiz: [
      ['翻转壶靠什么让水穿过咖啡？|What moves the water through the coffee in a flip pot?', ['水泵|A pump', '翻过来以后的重力|Gravity, after flipping', '蒸汽压力|Steam pressure'], 1, '翻过来后热水在上面，自己往下滴。|After flipping, the hot water is on top and drips down by itself.'],
      ['什么时候可以离火翻转？|When is it ready to flip?', ['小孔冒出蒸汽或水的时候|When steam or water comes out of the small hole', '煮 10 分钟以后|After 10 minutes of boiling', '一放上炉子就翻|As soon as it is on the stove'], 0, '小孔冒气说明水快滚了。|Steam from the hole means the water is nearly boiling.'],
      ['“cuppetiello” 是什么？|What is the "cuppetiello"?', ['一种糖|A kind of sugar', '小咖啡杯|A small cup', '套在壶嘴上的小纸筒|A small paper cone over the spout'], 2, '传统上用来留住香气。|Traditionally used to keep the aroma in.']
    ],
    wiki: ['Neapolitan flip coffee pot', '那不勒斯咖啡壶'], media: 'neapolitan flip coffee pot cuccumella',
    ctrl: { n: '研磨粗细|Grind size', min: 1, max: 5, step: 1, val: 3, names: GR5 },
    out: function (v) { var m = napModel(v); return [['滴滤时间|Drip time', mmss(m.time)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds)], ['味道|Taste', C.taste(m.E)[0]]]; },
    chain: ['水和粉|Water & coffee', '加热|Heat', '翻转|Flip', '重力滴滤|Gravity drip', '倒出|Pour'],
    view: { cam: [2.4, 2.4, 5.4], at: [0, 1.4, 0.1] }, powerAt: 1,
    steps: [
      { c: '下壶倒水（不超过小孔），滤篮装中粗咖啡粉放进去，再把带壶嘴的上壶倒扣在上面。|Water goes in the bottom half (below the small hole), the basket of medium-coarse coffee sits in it, and the spouted half goes on top, upside down.', chain: 0, d: 9 },
      { c: '中火加热。X 光：水变热冒泡；小孔冒出蒸汽，说明水快滚了，可以离火。|Heat on medium. X-ray: the water heats and bubbles; steam from the small hole says it is nearly boiling and ready.', chain: 1, xray: true, cam: [1.9, 1.7, 4.4], at: [0, 1.0, 0], d: 7 },
      { c: '离火，握住两个把手，把整个壶翻过来：现在热水在上面，壶嘴朝上。|Off the heat, grip both handles and flip the whole pot over: now the hot water is on top and the spout points up.', chain: 2, cam: [2.6, 2.3, 5.2], at: [0, 1.5, 0], d: 7 },
      { c: 'X 光：没有压力，热水靠重力慢慢渗过咖啡粉，一滴一滴落进下面的壶。壶嘴套着纸筒 cuppetiello。|X-ray: with no pressure, the hot water seeps down through the coffee by gravity and drips into the lower half. A paper cone, the cuppetiello, sits on the spout.', chain: 3, xray: true, cam: [1.8, 1.9, 4.0], at: [0, 1.35, 0], d: 9 },
      { c: '拿掉上面的水壶和滤篮，用带壶嘴的那一半把咖啡倒进小杯。|Lift off the water half and basket, then pour the coffee from the spouted half into a small cup.', chain: 4, cam: [2.4, 2.3, 5.0], at: [0, 1.0, 0.5], d: 9 }
    ],
    sound: 'drip', loud: function (S) { return S.step === 3 ? 0.45 : S.step === 1 ? 0.15 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d9d2c4', tile: '#f4efe6' });
      var Z = 0.2, SZ = Z - 0.3;
      stove(K, [0, 0, SZ], function (S2) { return S2.step === 1 ? 0.75 : S2.step === 2 ? clamp(1 - S2.f * 6) * 0.75 : 0; });
      var alu = M.metal('#cfd3d8', { roughness: 0.36 }), black = M.black(), steel = M.steel();
      var pot = K.group([0, 1.3, SZ]);
      function boilerParts(p, shell) {
        K.lathe([[0.001, -0.86], [0.4, -0.86], [0.425, -0.83], [0.425, -0.08], [0.405, -0.05], [0.39, -0.02]], alu, null, { p: p, shell: shell });
        K.torus(0.426, 0.011, alu, [0, -0.5, 0], { p: p, rx: Math.PI / 2 });
        K.cyl(0.032, 0.032, 0.014, black, [0, -0.2, 0.424], { p: p, rx: Math.PI / 2 });
        K.rod([-0.42, -0.58, 0], [-0.62, -0.58, 0], 0.03, alu, { p: p });
        K.box(0.5, 0.1, 0.13, black, [-0.86, -0.58, 0], { p: p, r: 0.045 });
      }
      var bo = K.group(null, { p: pot });
      boilerParts(bo, true);
      /* the water half, set down upside down on the counter after pouring */
      var boRest = K.group([-1.25, 0.86, SZ + 0.25]); boRest.rotation.z = Math.PI; boilerParts(boRest, false); boRest.visible = false;
      /* filter basket */
      var fi = K.group(null, { p: pot });
      K.cyl(0.385, 0.375, 0.24, steel, [0, -0.01, 0], { p: fi, open: true });
      K.torus(0.41, 0.022, steel, [0, 0, 0], { p: fi, rx: Math.PI / 2 });
      K.cyl(0.37, 0.37, 0.012, holeMat(), [0, -0.13, 0], { p: fi });
      var cap = K.cyl(0.37, 0.37, 0.012, holeMat(), [0, 0.11, 0], { p: fi });
      var grounds = K.cyl(0.36, 0.36, 0.21, CM.grounds, [0, -0.015, 0], { p: fi });
      K.rod([0, 0.12, 0], [0, 0.17, 0], 0.03, steel, { p: fi });
      /* the spouted half */
      var sv = K.group(null, { p: pot });
      K.lathe([[0.39, 0.02], [0.405, 0.05], [0.425, 0.08], [0.425, 0.87], [0.4, 0.9], [0.001, 0.9]], alu, null, { p: sv, shell: true });
      K.torus(0.426, 0.011, alu, [0, 0.5, 0], { p: sv, rx: Math.PI / 2 });
      K.tube([[0, 0.36, 0.4], [0, 0.25, 0.53], [0, 0.11, 0.63], [0, -0.03, 0.69]], 0.05, alu, { p: sv, seg: 40 });
      var spTip = K.group([0, -0.08, 0.7], { p: sv });
      K.rod([-0.42, 0.58, 0], [-0.62, 0.58, 0], 0.03, alu, { p: sv });
      K.box(0.5, 0.1, 0.13, black, [-0.86, 0.58, 0], { p: sv, r: 0.045 });
      var cone = K.group([0, -0.12, 0.71], { p: sv });
      K.cyl(0.13, 0.02, 0.3, M.matte('#f1ece0'), [0, 0, 0], { p: cone, open: true });
      K.torus(0.12, 0.008, M.matte('#d9d0bd'), [0, 0.12, 0], { p: cone, rx: Math.PI / 2 });
      /* liquids (in the pot's own frame) */
      var wMat = M.water(0.6).clone(); wMat.color.set('#6fbaf0');
      var water = K.cyl(0.4, 0.4, 1, wMat, [0, -0.5, 0], { p: pot });
      var coffee = K.cyl(0.4, 0.4, 1, M.gloss('#2a140a', { own: true }), [0, 0.5, 0], { p: pot });
      K.label('小孔：冒蒸汽就翻|Small hole: steam means flip', [0.55, 0.95, SZ + 0.6], { from: 1, to: 1 });
      K.label('滤篮和咖啡粉|Basket of coffee', [0.75, 1.4, SZ + 0.3], { xray: true, from: 3, to: 3 });
      K.label('纸筒 cuppetiello|Paper cone (cuppetiello)', [0.35, 1.75, SZ + 0.85], { from: 3, to: 3 });
      K.label('翻过来！|Flip it!', [0.9, 2.3, SZ], { from: 2, to: 2 });
      /* steam out of the hole, bubbles in X-ray */
      K.steam([0, 1.1, SZ + 0.47], function (S2) { return S2.step === 1 && S2.f > 0.5 ? clamp((S2.f - 0.5) * 3) * 0.7 : 0; }, { r: 0.06, h: 0.9, n: 24, size: 0.2 });
      K.bubbles([0, 0.5, SZ], 0.34, 0.5, function (S2) { return S2.xray && S2.step === 1 ? 0.2 + S2.f * 0.8 : 0; }, { n: 50 });
      /* step 0: water from a jug, coffee into the basket */
      var jg = jug(K, [-1.45, 0, SZ + 0.55], { color: '#bfe6ff', clear: 0.5, s: 1.1 });
      var jBase = new T.Vector3(-1.45, 0, SZ + 0.55), jTgt = new T.Vector3(-0.2, 1.75, SZ), jTo = new T.Vector3(0, 0.9, SZ), wStream = C.pour(K, '#cdeeff');
      K.particles(50, '#3b2112', 0.055, function (i, v, S2) {
        if (S2.step !== 0 || S2.f < 0.3 || S2.f > 0.47) return false;
        var u = H.frac(S2.t * 1.2 + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.25, 2.65 - u * 0.75, SZ + (rnd(i + 2) - 0.5) * 0.25);
      }, { o: 1 });
      /* X-ray: water seeping through the coffee, then drops falling into the spouted half */
      var seep = K.particles(50, '#ffffff', 0.06, function (i, v, S2) {
        if (!S2.xray || S2.step !== 3 || u >= 0.99) return false;
        var q = H.frac(S2.t * (0.35 + spd * 0.25) + rnd(i)), a = rnd(i + 1) * 6.28, r = Math.sqrt(rnd(i + 2)) * 0.32;
        v.set(Math.cos(a) * r, J.y + 0.16 - q * 0.28, SZ + Math.sin(a) * r);
      }, { tex: 'spark', o: 1 });
      seep.material.vertexColors = true;
      var sc = new Float32Array(150), tc = new T.Color(), bc = new T.Color('#7a4320');
      for (var i = 0; i < 50; i++) { tc.set('#58b4ff').lerp(bc, rnd(i * 7) * 0.4); sc[i * 3] = tc.r; sc[i * 3 + 1] = tc.g; sc[i * 3 + 2] = tc.b; }
      seep.geometry.setAttribute('color', new T.BufferAttribute(sc, 3));
      K.particles(30, '#3a1d0d', 0.07, function (i, v, S2) {
        if (S2.step !== 3 || u >= 0.99 || !S2.xray) return false;
        var q = H.frac(S2.t * (0.8 + spd * 0.5) + rnd(i)), a = rnd(i + 1) * 6.28, r = Math.sqrt(rnd(i + 2)) * 0.3, bot = J.y - 0.88 + Lc;
        v.set(Math.cos(a) * r, J.y - 0.13 - q * (J.y - 0.13 - bot), SZ + Math.sin(a) * r);
      }, { tex: 'drop', o: 1 });
      /* the cup */
      var CZ = Z + 1.15, cup = C.cup(K, [0, 0, CZ], 0.27, 0.38), cTo = new T.Vector3(0, 0.5, CZ), cStream = C.pour(K, '#3a1d0d');
      cStream.mat.opacity = 1; cStream.mat.transparent = false;
      var m = napModel(3), u = 0, spd = 1, Lc = 0, J = new T.Vector3(), pBase = new T.Vector3(), pTgt = new T.Vector3(0, 0.98, CZ - 0.12), cc = new T.Color();
      K.on(function () {
        m = napModel(S.v); spd = 240 / m.time;
        /* step 0 assembly: water, coffee, basket in, spouted half flipped on top */
        var f0 = S.step === 0 ? S.f : 1;
        var Lw = 0.6 * clamp(f0 / 0.28);
        var pj = S.step === 0 ? clamp(S.f / 0.05) * clamp((0.29 - S.f) / 0.04) : 0;
        aimTip(jg.g, jg.tip, jBase, jTgt, [0, 0, -1.2], H.ease(pj));
        jg.liq.set(0.42 - 0.3 * clamp(f0 / 0.28));
        jTo.y = 0.46 + Lw;
        wStream.set(jg.tip, jTo, pj > 0.9 ? 1 : 0, 0.03);
        var bIn = H.ease((f0 - 0.47) / 0.13);
        fi.position.y = (1 - bIn) * 0.75;
        grounds.visible = f0 > 0.3; grounds.scale.y = clamp((f0 - 0.3) / 0.16) * 0.9 + 0.1;
        cap.visible = f0 > 0.47;
        var sIn = H.ease((f0 - 0.62) / 0.3);
        sv.rotation.z = Math.PI * (1 - sIn);
        sv.position.set(1.25 * (1 - sIn), -0.4 * (1 - sIn) + Math.sin(sIn * Math.PI) * 1.1, 0.45 * (1 - sIn));
        /* flip */
        var flip = S.step < 2 ? 0 : S.step === 2 ? H.ease((S.f - 0.25) / 0.5) : 1;
        var lift = S.step === 2 ? Math.sin(flip * Math.PI) * 0.45 : 0;
        u = S.step < 3 ? 0 : S.step === 3 ? clamp(S.f * 1.12 * spd) : 1;
        Lc = 0.55 * u;
        /* step 4: lift off the water half, then pour */
        var rem = S.step === 4 ? H.ease(S.f / 0.25) : 0, tilt = S.step === 4 ? H.ease((S.f - 0.3) / 0.15) * (1 - H.ease((S.f - 0.9) / 0.1)) : 0;
        bo.visible = fi.visible = rem < 0.98;
        bo.position.set(rem * 0.6, -rem * 0.9, 0); fi.position.x = rem * 0.6; if (S.step === 4) fi.position.y = -rem * 0.9;
        boRest.visible = rem >= 0.98;
        pBase.set(0, H.lerp(1.3, 1.35, flip) + lift, SZ);
        if (tilt > 0) aimTip(pot, spTip, pBase, pTgt, [0.95, 0, Math.PI], tilt, [0, 0, Math.PI]);
        else { pot.rotation.set(0, 0, flip * Math.PI); pot.position.copy(pBase); }
        J.copy(pot.position);
        cone.visible = S.step === 3;
        /* liquids */
        var A = flip < 0.02 && S.step < 2 || S.step < 2, B = flip > 0.98 && tilt < 0.02;
        if (A) { water.visible = Lw > 0.01; water.scale.y = Math.max(0.001, Lw); water.position.y = -0.84 + Lw / 2; }
        else if (B && S.step < 4) { var Lb = 0.6 * (1 - u) * 0.98; water.visible = Lb > 0.01; water.scale.y = Math.max(0.001, Lb); water.position.y = -0.14 - Lb / 2; }
        else water.visible = false;
        var pourU = S.step === 4 ? clamp((S.f - 0.45) / 0.42) : 0;
        var Lcc = Lc * (1 - pourU);
        coffee.visible = B && Lcc > 0.01 && S.step >= 3; coffee.scale.y = Math.max(0.001, Lcc); coffee.position.y = 0.885 - Lcc / 2;
        wMat.color.set('#6fbaf0').lerp(cc.set('#ff9a6b'), S.step >= 1 ? 0.25 : 0);
        var wet = S.step >= 3 ? 0.6 : 0;
        grounds.material = CM.grounds; grounds.scale.x = grounds.scale.z = 1 + wet * 0.02;
        C.brewColor(coffee.material.color, 0.8, m.E);
        /* pouring into the cup */
        var cl = pourU * 0.8;
        cup.fill(cl, 0.003, S.t); C.brewColor(cup.mat.color, 0.82, m.E); cup.topMat.color.copy(cup.mat.color).lerp(cc.set('#8a5a36'), 0.2);
        cTo.y = 0.12 + cl * 0.26 + 0.05;
        cStream.set(spTip, cTo, pourU > 0.01 && pourU < 0.99 && tilt > 0.98 ? 1 : 0, 0.028);
        C.brewColor(cStream.mat.color, 0.82, m.E);
      });
    }
  });

  /* ================= SOUTH INDIAN FILTER COFFEE ================= */
  var MILK = ['浓 1:1|Strong 1:1', '1:2|1:2', '经典 1:3|Classic 1:3', '淡 1:4|Mild 1:4'];
  function indModel(v, S) {
    var x = (S && S.x) || {}, chic = x.chic == null ? 20 : x.chic, parts = v + 1, dec = Math.round(150 / (1 + parts));
    return { parts: parts, dec: dec, milk: 150 - dec, chic: chic, dark: clamp(1.4 / (1 + parts) + chic / 300),
      taste: ['很浓、苦|Very strong, bitter', '浓、香|Strong and rich', '香浓顺滑（经典）|Rich and smooth (classic)', '温和、奶味重|Mild and milky'][v] };
  }
  H.item({
    id: 'indian-filter', room: 'world', e: '🇮🇳', n: '南印度滤滴咖啡|South Indian filter coffee',
    what: '南印度家庭每天早上的咖啡。两个叠在一起的不锈钢圆筒：上筒底部有很多小孔，咖啡粉（常混一些菊苣）压在一块带孔的压片下面，倒入滚水后，浓浓的“煎汁”（decoction）慢慢滴进下筒。再加煮滚的牛奶和糖，在高杯（tumbler）和小碗（dabarah）之间来回“拉”出泡沫。|The everyday morning coffee of South Indian homes. Two stacked stainless-steel cylinders: the top one has a perforated base, the coffee (often blended with some chicory) sits under a perforated pressing disc, and boiling water poured in drips slowly into the bottom cylinder as a thick "decoction". It is mixed with boiled milk and sugar and "pulled" between a tumbler and a dabarah bowl until frothy.',
    how: '这是慢速的重力滴滤：粉很细、压片压着，小孔又小，水要花十几分钟才能滴完，所以煎汁很浓，只用一小份配很多牛奶。菊苣根烘过后颜色深、溶得快，让咖啡更醇厚、带一点苦，又不加咖啡因。把咖啡从高处在两个容器之间来回倒，能混匀、稍微降温，还会打进空气，形成一层泡沫。|It is a slow gravity drip: the fine powder under the disc and the tiny holes make the water take ten minutes or more, so the decoction is very strong and only a little is mixed with plenty of milk. Roasted chicory root is dark and dissolves quickly, giving a fuller, slightly bitter cup without adding caffeine. Pouring the coffee back and forth from a height mixes it, cools it a little and whips in air for a layer of froth.',
    nums: [['粉量|Powder', '约 2–3 汤匙（约 20 g）|about 2–3 tablespoons (about 20 g)'], ['水|Water', '约 100 ml 滚水|about 100 ml boiling water'], ['滴滤|Drip', '约 10–15 分钟|about 10–15 minutes'], ['调配|Mix', '煎汁 : 热牛奶 约 1:3，加糖|Decoction : hot milk about 1:3, plus sugar'], ['菊苣|Chicory', '常见 10–30 %|commonly 10–30 %']],
    gear: '南印度咖啡滤器（两节不锈钢筒）、咖啡菊苣粉、热水、牛奶、糖、tumbler 和 dabarah|South Indian coffee filter (two steel cylinders), coffee-chicory powder, hot water, milk, sugar, tumbler and dabarah',
    method: [
      '在上筒放 2–3 汤匙咖啡粉，轻轻放上压片，不要压太紧。|Put 2–3 tablespoons of powder in the top cylinder and set the pressing disc on it gently, not too tight.',
      '倒入约 100 ml 滚水到上筒，盖上盖子。|Pour about 100 ml of boiling water into the top and put the lid on.',
      '等 10–15 分钟，让浓煎汁慢慢滴到下筒。|Wait 10–15 minutes while the thick decoction drips into the bottom.',
      '把牛奶煮滚。|Bring the milk to the boil.',
      '在 tumbler 里放糖，倒入约 ¼ 煎汁和 ¾ 热牛奶。|Put sugar in the tumbler, add about ¼ decoction and ¾ hot milk.',
      '在 tumbler 和 dabarah 之间从高处来回倒几次，起泡后连 dabarah 一起端上。|Pour back and forth between the tumbler and the dabarah from a height a few times until frothy, and serve the tumbler in the dabarah.'
    ],
    fixes: [['滴不下来|It won\'t drip', '粉太细或压太紧；松一点压片，或用稍粗的粉。|The powder is too fine or pressed too hard; loosen the disc or use a slightly coarser powder.'], ['太淡|Too weak', '多放一点粉、少放水，或者少加牛奶。|Use more powder and less water, or less milk.'], ['太苦|Too bitter', '减少菊苣比例，或多加牛奶。|Use less chicory, or more milk.']],
    year: 1670, place: ['印度奇克马加卢尔|Chikkamagaluru, India', 13.32, 75.77],
    hist: '传说十七世纪，苏菲圣人巴巴·布丹（Baba Budan）从也门带了七颗咖啡豆回到印度卡纳塔克邦的山区种下，这是印度种咖啡的开始（年份只是传说中的大约时间）。到了二十世纪，用金属滤器做的滤滴咖啡成为南印度家家户户的日常。|Legend says that in the 1600s the Sufi saint Baba Budan brought seven coffee seeds from Yemen and planted them in the hills of Karnataka, the start of coffee growing in India (the year is only the legend\'s rough date). By the twentieth century, filter coffee made in a metal filter had become part of daily life across South India.',
    facts: ['菊苣是一种植物的根，烘过磨碎后像咖啡，但不含咖啡因。|Chicory is a plant root; roasted and ground it looks like coffee but has no caffeine.', '“拉”咖啡的动作在泰米尔纳德邦等地很有名，倒得越高，泡沫越多。|The "pulling" pour is famous in places like Tamil Nadu: the higher the pour, the more froth.', '煎汁可以放进冰箱，第二天再兑热牛奶。|Leftover decoction can be kept in the fridge and mixed with hot milk the next day.'],
    safety: '滚水和煮滚的牛奶都很烫，“拉”的时候容易溅出来，先从低处练习。不锈钢杯会很烫，用 dabarah 托着拿。|Boiling water and boiled milk are very hot and pulling can splash, so practise from a low height first. The steel tumbler gets hot; hold it in its dabarah.',
    quiz: [
      ['滤器里的“煎汁”是怎样滴下来的？|How does the decoction come through the filter?', ['靠重力，从小孔慢慢滴下|By gravity, slowly through small holes', '用水泵压出来|Pushed by a pump', '用火煮出来|Boiled out over a fire'], 0, '上筒底部有小孔，压片压着粉，水慢慢渗下去。|The top has small holes and a disc on the powder, so water seeps down slowly.'],
      ['为什么要在 tumbler 和 dabarah 之间来回倒？|Why pour between the tumbler and dabarah?', ['让咖啡变甜|To make it sweet', '混匀、降温、起泡沫|To mix, cool and froth it', '为了过滤咖啡粉|To filter out grounds'], 1, '从高处倒会把空气打进去。|Pouring from a height whips in air.'],
      ['菊苣给咖啡带来什么？|What does chicory add?', ['更多咖啡因|More caffeine', '水果酸味|Fruity acidity', '更深的颜色和醇厚、微苦的味道|A darker colour and a fuller, slightly bitter taste'], 2, '菊苣没有咖啡因，但颜色深、溶得快。|Chicory has no caffeine but is dark and dissolves quickly.']
    ],
    wiki: ['Indian filter coffee', '印度过滤咖啡'], media: 'south indian filter coffee tumbler dabarah',
    ctrl: { n: '煎汁 : 牛奶|Decoction : milk', min: 0, max: 3, step: 1, val: 2, names: MILK },
    more: [{ id: 'chic', e: '🌿', n: '菊苣比例|Chicory share', min: 0, max: 40, step: 10, val: 20, unit: '%' }],
    out: function (v, S) {
      var m = indModel(v, S);
      return [['每杯 150 ml|Per 150 ml tumbler', m.dec + ' ml 煎汁 + ' + m.milk + ' ml 牛奶|' + m.dec + ' ml decoction + ' + m.milk + ' ml milk'], ['味道|Taste', m.taste],
        ['菊苣|Chicory', m.chic === 0 ? '0 %：纯咖啡，最清爽|0 %: pure coffee, lightest' : m.chic + ' %：更深、更醇厚、咖啡因更少|' + m.chic + ' %: darker, fuller, less caffeine'], ['煎汁滴完|Decoction ready', '约 10–15 分钟|about 10–15 min']];
    },
    chain: ['粉与压片|Powder & disc', '慢滴煎汁|Slow decoction', '煮牛奶|Boil milk', '调配|Mix', '拉出泡沫|Pull & froth'],
    view: { cam: [2.6, 2.7, 6.2], at: [0, 1.25, 0.3] }, powerAt: 1,
    steps: [
      { c: '上筒放 2–3 汤匙咖啡菊苣粉，放上带孔的压片，倒入滚水，盖上盖子。|Put 2–3 tablespoons of coffee-chicory powder in the top cylinder, set the perforated pressing disc on it, pour in boiling water and cover.', chain: 0, cam: [1.4, 2.6, 5.0], at: [-0.6, 1.3, 0.2], d: 9 },
      { c: 'X 光：水穿过压片和粉，从上筒底部的小孔一滴一滴落下，浓浓的煎汁慢慢积在下筒，大约 10–15 分钟。|X-ray: water passes the disc and the powder and falls drop by drop from the tiny holes, slowly collecting as thick decoction in the bottom, about 10–15 minutes.', chain: 1, xray: true, cam: [0.6, 1.6, 3.7], at: [-0.85, 0.95, 0.2], d: 9 },
      { c: '把牛奶煮到滚开冒泡。|Bring the milk up to the boil until it froths.', chain: 2, cam: [2.4, 2.3, 3.8], at: [0.9, 0.8, -0.3], d: 6 },
      { c: '在 tumbler 里倒入煎汁，再加热牛奶和糖。比例看滑块：经典是 1 份煎汁配 3 份牛奶。|Decoction goes into the tumbler, then hot milk and sugar. The slider sets the ratio: the classic is 1 part decoction to 3 parts milk.', chain: 3, cam: [1.8, 2.3, 4.8], at: [0.1, 1.0, 0.7], d: 9 },
      { c: '在 tumbler 和 dabarah 之间从高处来回倒：咖啡混匀、降温，表面起一层泡沫。|Pour between the tumbler and the dabarah from a height: the coffee mixes, cools and gets a frothy top.', chain: 4, cam: [2.5, 2.5, 6.3], at: [0.55, 1.2, 0.6], d: 10 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 0 || S.step >= 3 ? 0.55 : S.step === 1 ? 0.2 : 0.3; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#3f6a5a', tile: '#f3ead8' });
      var Z = 0.2, FX = -0.85, steel = M.steel(), chrome = M.chrome();
      /* ----- the two-part filter ----- */
      var fl = K.group([FX, 0, Z]);
      var lo = K.group(null, { p: fl });
      K.lathe([[0.001, 0], [0.46, 0], [0.5, 0.04], [0.5, 0.92], [0.53, 0.95], [0.51, 0.97]], steel, null, { p: lo, shell: true });
      K.torus(0.5, 0.012, chrome, [0, 0.12, 0], { p: lo, rx: Math.PI / 2 });
      var loTip = K.group([0.55, 0.97, 0], { p: lo });
      var dec = vessel(K, lo, [[0.46, 0.03], [0.48, 0.9]], '#1e0d05');
      var up = K.group(null, { p: fl });
      K.lathe([[0.4, 0.78], [0.43, 0.8], [0.44, 0.94], [0.47, 0.98], [0.47, 1.62], [0.5, 1.65], [0.48, 1.67]], steel, null, { p: up, shell: true });
      K.cyl(0.43, 0.43, 0.012, holeMat(), [0, 0.8, 0], { p: up });
      var pw = K.cyl(0.44, 0.43, 0.15, CM.grounds, [0, 0.885, 0], { p: up });
      var pd = K.group([0, 0.98, 0], { p: up });
      K.cyl(0.44, 0.44, 0.014, holeMat(), [0, 0, 0], { p: pd });
      K.cyl(0.028, 0.028, 0.5, steel, [0, 0.25, 0], { p: pd });
      K.ball(0.075, steel, [0, 0.52, 0], { p: pd });
      var wMat = M.water(0.55).clone(); wMat.color.set('#86c6f2');
      var hotW = K.cyl(0.455, 0.455, 1, wMat, [0, 1.2, 0], { p: up });
      var ld = K.group([0, 1.66, 0], { p: up });
      K.lathe([[0.51, 0], [0.5, 0.04], [0.4, 0.13], [0.2, 0.19], [0.001, 0.2]], steel, null, { p: ld, shell: true });
      K.cyl(0.05, 0.08, 0.1, steel, [0, 0.24, 0], { p: ld });
      K.ball(0.07, steel, [0, 0.3, 0], { p: ld });
      K.label('带孔压片|Perforated disc', [FX + 0.55, 1.35, Z + 0.45], { from: 0, to: 1 });
      K.label('煎汁 decoction|Decoction', [FX + 0.6, 0.35, Z + 0.45], { xray: true, from: 1, to: 1 });
      /* drops and seeping water (X-ray) */
      K.particles(16, '#2a1206', 0.07, function (i, v, S2) {
        if (S2.step !== 1) return false;
        var q = H.frac(S2.t * (0.7 + rnd(i) * 0.6) + rnd(i + 1)), a = rnd(i + 2) * 6.28, r = Math.sqrt(rnd(i + 3)) * 0.36, bot = 0.03 + decL;
        v.set(FX + Math.cos(a) * r, 0.78 - q * (0.78 - bot), Z + Math.sin(a) * r);
      }, { tex: 'drop', o: 1 });
      K.particles(40, '#58b4ff', 0.06, function (i, v, S2) {
        if (S2.step !== 1 || !S2.xray) return false;
        var q = H.frac(S2.t * 0.25 + rnd(i)), a = rnd(i + 2) * 6.28, r = Math.sqrt(rnd(i + 3)) * 0.38;
        v.set(FX + Math.cos(a) * r, 1.0 - q * 0.2, Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 1 });
      /* timer on the counter */
      var tmr = K.group([-1.5, 0, Z + 1.0]);
      K.box(0.5, 0.3, 0.2, M.plastic('#f3f1ec'), [0, 0.15, 0], { p: tmr, r: 0.05 });
      K.screen(0.4, 0.16, function (x, W, Hh) { x.fillStyle = '#102018'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#7dffb0'; x.font = '700 ' + Hh * 0.7 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(mmss(mins * 60), W / 2, Hh * 0.55); }, [0, 0.17, 0.101], { p: tmr });
      /* kettle of boiling water for step 0 */
      var kj = jug(K, [-1.55, 0, Z - 0.75], { mat: steel, handle: M.black(), shell: true, s: 1.15 });
      var kBase = new T.Vector3(-1.55, 0, Z - 0.75), kTgt = new T.Vector3(FX - 0.22, 2.05, Z), kTo = new T.Vector3(FX, 1.1, Z), kStream = C.pour(K, '#cdeeff');
      K.steam([-1.55, 0.7, Z - 0.75], function (S2) { return S2.step === 0 && S2.f < 0.7 ? 0.5 : 0; }, { r: 0.1, h: 0.9, n: 18, size: 0.22 });
      K.particles(40, '#3b2112', 0.05, function (i, v, S2) {
        if (S2.step !== 0 || S2.f > 0.2) return false;
        var q = H.frac(S2.t * 1.3 + rnd(i)); v.set(FX + (rnd(i + 1) - 0.5) * 0.25, 2.4 - q * 1.45, Z + (rnd(i + 2) - 0.5) * 0.25);
      }, { o: 1 });
      /* ----- milk on a small stove ----- */
      var PX = 1.0, PZ = Z - 0.75;
      stove(K, [PX, 0, PZ], function (S2) { return S2.step === 2 ? 0.7 : 0; }, { r: 0.55 });
      var pan = K.group([PX, 0.42, PZ]);
      K.lathe([[0.001, 0], [0.42, 0], [0.45, 0.03], [0.47, 0.42], [0.5, 0.45], [0.48, 0.46]], steel, null, { p: pan, shell: true });
      K.tube([[0.46, 0.36, 0], [0.7, 0.42, -0.3], [0.86, 0.47, -0.55]], 0.035, M.black(), { p: pan, seg: 24 });
      var panTip = K.group([-0.52, 0.46, 0], { p: pan });
      var milk = vessel(K, pan, [[0.42, 0.03], [0.46, 0.44]], '#fbf5ea');
      var milkFoamM = new T.MeshStandardMaterial({ map: foamTex('#f4ece0', '255,255,255', '214,200,180'), roughness: 0.7 });
      milk.top.material = milkFoamM;
      K.steam([PX, 0.95, PZ], function (S2) { return S2.step === 2 ? 0.3 + S2.f * 0.6 : S2.step === 3 ? 0.35 : 0; }, { r: 0.22, h: 1.2, n: 30 });
      K.bubbles([PX, 0.5, PZ], 0.36, 0.3, function (S2) { return S2.step === 2 ? 0.3 + S2.f * 0.7 : 0; }, { n: 30, color: '#ffffff' });
      K.label('煮滚的牛奶|Boiled milk', [PX + 0.2, 1.3, PZ], { from: 2, to: 3 });
      /* ----- tumbler and dabarah ----- */
      var TX = 0.35, TZ = Z + 0.95;
      var db = K.group([TX, 0, TZ]);
      K.lathe([[0.001, 0], [0.3, 0], [0.34, 0.05], [0.4, 0.2], [0.58, 0.3], [0.62, 0.33], [0.6, 0.345]], steel, null, { p: db, shell: true });
      var dbTip = K.group([-0.64, 0.34, 0], { p: db });
      var dbL = vessel(K, db, [[0.28, 0.04], [0.32, 0.07], [0.37, 0.19], [0.54, 0.3]], '#a8724a');
      var tb = K.group([TX, 0.045, TZ]);
      K.lathe([[0.001, 0], [0.25, 0], [0.27, 0.04], [0.32, 0.84], [0.35, 0.86], [0.34, 0.89]], steel, null, { p: tb, shell: true });
      K.torus(0.3, 0.01, chrome, [0, 0.62, 0], { p: tb, rx: Math.PI / 2 });
      var tbTip = K.group([0.37, 0.88, 0], { p: tb });
      var tbL = vessel(K, tb, [[0.24, 0.03], [0.31, 0.85]], '#a8724a');
      var froth = new T.MeshStandardMaterial({ map: foamTex('#d9b48a', '250,236,214', '168,120,80'), roughness: 0.7 });
      K.label('tumbler 和 dabarah|Tumbler and dabarah', [TX + 0.75, 0.55, TZ + 0.2], { from: 3 });
      var dStream = C.pour(K, '#24110a'), mStream = C.pour(K, '#f8f1e4'), pStream = C.pour(K, '#b27c52');
      [dStream, mStream, pStream].forEach(function (p) { p.mat.opacity = 1; p.mat.transparent = false; });
      var sugarG = K.particles(20, '#ffffff', 0.05, function (i, v, S2) {
        if (S2.step !== 3 || S2.f > 0.12) return false;
        var q = H.frac(S2.t * 1.4 + rnd(i)); v.set(TX + (rnd(i + 1) - 0.5) * 0.12, 1.5 - q * 1.3, TZ + (rnd(i + 2) - 0.5) * 0.12);
      }, { o: 1 });
      /* ----- animation ----- */
      var m = indModel(2, S), mins = 0, decL = 0, mixC = new T.Color(), A = new T.Vector3(), B = new T.Vector3(), cc = new T.Color(), dcol = new T.Color('#24110a'), mcol = new T.Color('#f6eee0');
      var loBase = new T.Vector3(0, 0, 0), panBase = new T.Vector3(PX, 0.42, PZ), tbHome = new T.Vector3(TX, 0.045, TZ), tbSide = new T.Vector3(TX + 0.95, 0, TZ - 0.25), dbHome = new T.Vector3(TX, 0, TZ);
      K.on(function () {
        m = indModel(S.v, S);
        var mix = mixC.copy(mcol).lerp(dcol, clamp(m.dark * 0.95));
        /* step 0: powder, disc, boiling water, lid */
        var f0 = S.step === 0 ? S.f : 1;
        pw.scale.y = clamp(f0 / 0.18) * 0.9 + 0.1;
        pd.position.y = 0.98 + (1 - H.ease((f0 - 0.2) / 0.12)) * 1.1;
        ld.position.set((1 - H.ease((f0 - 0.78) / 0.15)) * -0.0, 1.66 + (1 - H.ease((f0 - 0.78) / 0.15)) * 1.2, 0);
        var pk = S.step === 0 ? clamp((f0 - 0.34) / 0.05) * clamp((0.76 - f0) / 0.05) : 0;
        aimTip(kj.g, kj.tip, kBase, kTgt, [0, 0, -1.15], H.ease(pk));
        var Lw0 = clamp((f0 - 0.38) / 0.36) * 0.58;
        mins = S.step < 1 ? 0 : S.step === 1 ? S.f * 15 : 15;
        var drip = S.step < 1 ? 0 : S.step === 1 ? H.ease(S.f) : 1;
        var Lw = S.step === 0 ? Lw0 : 0.58 * (1 - drip);
        hotW.visible = Lw > 0.01 && S.step < 3; hotW.scale.y = Math.max(0.001, Lw); hotW.position.y = 1.0 + Lw / 2;
        kTo.y = 1.0 + Lw; kStream.set(kj.tip, kTo, pk > 0.9 ? 1 : 0, 0.03);
        /* step 3: upper part set aside, decoction then milk into the tumbler */
        var aside = S.step === 3 ? H.ease(S.f / 0.1) : S.step > 3 ? 1 : 0;
        up.position.set(-0.05 * aside, aside * 0.0, -0.9 * aside);
        if (aside > 0) up.position.y = Math.sin(aside * Math.PI) * 0.6 - 0.78 * aside;
        var pd3 = S.step === 3 ? clamp((S.f - 0.12) / 0.06) * clamp((0.42 - S.f) / 0.06) : 0;
        A.set(TX - 0.06, 1.25, TZ);
        aimTip(lo, loTip, loBase, A, [0, 0, -1.25], H.ease(pd3));
        var decIn = S.step === 3 ? clamp((S.f - 0.18) / 0.22) : S.step > 3 ? 1 : 0;
        decL = 0.42 * drip * (1 - decIn * 0.6);
        dec.set(pd3 > 0.05 ? 0 : 0.03 + decL);
        var pm = S.step === 3 ? clamp((S.f - 0.46) / 0.06) * clamp((0.88 - S.f) / 0.06) : 0;
        B.set(TX + 0.06, 1.5, TZ);
        aimTip(pan, panTip, panBase, B, [0, 0, 1.2], H.ease(pm));
        var milkIn = S.step === 3 ? clamp((S.f - 0.52) / 0.33) : S.step > 3 ? 1 : 0;
        var boilUp = S.step === 2 ? H.ease(S.f / 0.8) * 0.08 : S.step > 2 ? 0.06 : 0;
        milk.set(pm > 0.05 ? 0 : 0.36 + boilUp - milkIn * 0.26);
        /* the tumbler level and colour */
        var dShare = 1 / (1 + m.parts);
        var tLvl = 0.03 + 0.78 * (decIn * dShare + milkIn * (1 - dShare));
        var tcol = cc.copy(dcol).lerp(mcol, milkIn * (1 - dShare) / Math.max(0.01, decIn * dShare + milkIn * (1 - dShare)));
        if (S.step > 3) tcol.copy(mix);
        /* step 4: pull tumbler -> dabarah, then dabarah -> tumbler */
        var f4 = S.step === 4 ? S.f : 0;
        var up1 = S.step === 4 ? H.ease(f4 / 0.1) * (1 - H.ease((f4 - 0.45) / 0.1)) : 0;
        var p1 = S.step === 4 ? clamp((f4 - 0.1) / 0.33) : 0;
        var side = S.step === 4 ? H.ease((f4 - 0.45) / 0.1) * (1 - H.ease((f4 - 0.9) / 0.1)) : 0;
        var up2 = S.step === 4 ? H.ease((f4 - 0.55) / 0.08) * (1 - H.ease((f4 - 0.86) / 0.06)) : 0;
        var p2 = S.step === 4 ? clamp((f4 - 0.63) / 0.22) : 0;
        A.set(TX + 0.02, 2.05, TZ);
        _off.copy(tbHome).lerp(tbSide, side);
        if (up1 > 0) aimTip(tb, tbTip, tbHome, A, [0, 0, -1.7], up1, [0, 0, 0]);
        else { tb.rotation.set(0, 0, 0); tb.position.copy(_off); if (side > 0 && side < 1) tb.position.y += Math.sin(side * Math.PI) * 0.4; }
        B.set(tbSide.x - 0.03, 1.5, tbSide.z);
        aimTip(db, dbTip, dbHome, B, [0, 0, 1.45], up2, [0, 0, 0]);
        var inT = S.step < 4 ? tLvl : p1 < 1 ? H.lerp(tLvl, 0.03, p1) : H.lerp(0.03, 0.8, p2);
        var inD = S.step < 4 ? 0 : p1 < 1 ? H.lerp(0.04, 0.27, p1) : H.lerp(0.27, 0.04, p2);
        tbL.set(inT); dbL.set(inD);
        tbL.mat.color.copy(tcol); tbL.topMat.color.copy(tcol);
        dbL.mat.color.copy(mix);
        if (S.step === 4 && p1 > 0.1) { tbL.top.material = froth; } else tbL.top.material = tbL.topMat;
        dbL.top.material = p1 > 0.2 ? froth : dbL.topMat; dbL.topMat.color.copy(mix);
        /* streams */
        A.set(TX, 0.06 + tLvl * 0.95, TZ);
        dStream.set(loTip, A, pd3 > 0.95 && decIn > 0 && decIn < 1 ? 1 : 0, 0.025);
        mStream.set(panTip, A, pm > 0.95 && milkIn > 0 && milkIn < 1 ? 1 : 0, 0.035);
        if (up1 > 0.97 && p1 > 0 && p1 < 1) { B.set(TX, 0.05 + inD * 0.9, TZ); pStream.set(tbTip, B, 1, 0.03); }
        else if (up2 > 0.97 && p2 > 0 && p2 < 1) { B.set(tbSide.x, 0.05 + inT * 0.95, tbSide.z); pStream.set(dbTip, B, 1, 0.03); }
        else pStream.set(tbTip, B, 0, 0.03);
        pStream.mat.color.copy(mix);
        sugarG.visible = true;
      });
    }
  });
  /* ================= COLD DRIP TOWER ================= */
  var RATES = [0.3, 0.5, 0.75, 1, 1.5, 2];
  function dripModel(v) {
    var rate = RATES[v - 1] || 1, water = 700, dose = 70, drops = water / 0.05, hours = drops / rate / 3600;
    var E = C.ext(Math.pow(hours / 4, 0.45) * (rate > 1.4 ? 0.92 : 1));
    return { rate: rate, hours: hours, E: E, tds: C.tds(E, dose, water - 2 * dose), perMin: Math.round(rate * 60) };
  }
  H.item({
    id: 'cold-drip', room: 'brew', e: '💧', n: '冰滴咖啡（慢滴塔）|Cold drip (slow-drip tower)',
    what: '一座高高的玻璃滴滤塔：最上面装冰水，阀门调到大约每秒一滴，冰水一滴一滴落在咖啡粉上，慢慢渗下去，再沿着玻璃螺旋管流进最下面的壶。一壶要 3–12 小时，味道干净、圆润、带甜感。|A tall glass drip tower: ice water sits at the top, a valve lets it fall about one drop per second onto the coffee, it seeps slowly through, and the coffee runs down a glass coil into the carafe at the bottom. One batch takes 3–12 hours and tastes clean, rounded and sweet.',
    how: '和浸泡式冷萃不同，冰滴是“滴滤式”：每一滴冷水只经过粉层一次，带走溶解的咖啡后就往下走，所以味道比较干净、清透。冷水溶解得慢，就用很长的时间来补。滴得太快，水会从粉层里找快捷通道，味道淡、酸；滴得太慢，时间太长，会带出木头味和苦味。咖啡粉上面放一张滤纸，让水滴散开、均匀地湿透粉层。|Unlike steeped cold brew, cold drip is a percolation: each cold drop passes through the bed once and moves on with what it dissolved, so the cup is clean and clear. Cold water dissolves slowly, so long hours make up for it. Drip too fast and the water finds shortcuts through the bed, so it tastes thin and sour; too slow and the long time brings woody, bitter notes. A paper disc on top of the coffee spreads each drop so the bed wets evenly.',
    nums: [['比例|Ratio', '约 1:10（70 g : 700 g 冰水）|about 1:10 (70 g : 700 g ice water)'], ['研磨|Grind', '中细|Medium-fine'], ['滴速|Drip rate', '约每秒 1 滴（每分钟 40–60 滴）|about 1 drop per second (40–60 a minute)'], ['时间|Time', '3–12 小时|3–12 hours'], ['喝法|To serve', '冰镇，可加冰或水稀释|Chilled, over ice or diluted']],
    gear: '冰滴塔（上水瓶、阀门、粉槽、螺旋管、下壶）、滤纸片、冰块和冷水|Slow-drip tower (top water vessel, valve, coffee chamber, coil, carafe), paper disc, ice and cold water',
    method: [
      '把约 70 g 中细咖啡粉放进粉槽，加一点冷水先打湿，轻轻摇平。|Put about 70 g of medium-fine coffee in the chamber, wet it with a little cold water and level it gently.',
      '在粉上放一张圆滤纸，让水滴散开。|Lay a paper disc on top of the coffee to spread the drops.',
      '上瓶加冰块和冷水，一共约 700 g。|Fill the top vessel with ice and cold water, about 700 g in total.',
      '慢慢打开阀门，调到每秒约 1 滴，过一阵再检查一次。|Open the valve slowly to about one drop per second, and check it again after a while.',
      '等 3–12 小时滴完，咖啡放冰箱，可加冰或水喝。|Wait 3–12 hours for it to finish, keep it in the fridge, and serve over ice or diluted.'
    ],
    fixes: [['淡、酸|Thin, sour', '滴慢一点，或磨细一点；记得放滤纸让水滴散开。|Slow the drip, or grind a little finer; use the paper disc to spread the drops.'], ['有木头味、苦|Woody, bitter', '滴快一点，缩短总时间。|Drip a little faster to shorten the total time.'], ['滴速越来越慢|Drip keeps slowing', '冰融化、水位下降后压力变小，中途把阀门再开大一点。|As the ice melts and the level drops, the flow slows; open the valve a touch midway.']],
    year: 1920, place: ['日本京都|Kyoto, Japan', 35.01, 135.77],
    hist: '冷水慢滴咖啡在日本很有名，京都的老咖啡店常被认为把它发扬光大，所以英文里常叫“京都式冷滴”。至于最早由谁发明，说法不一，有一种传说认为和更早的荷兰商人有关。（这里的年份只是大约的时代。）|Slow cold-drip coffee is famous in Japan, and old Kyoto coffee shops are often credited with popularising it, which is why it is called "Kyoto-style". Who invented it first is uncertain; one story links it to earlier Dutch traders. (The year here is only a rough era.)',
    facts: ['每一滴水大约只有 0.05 ml，700 ml 冰水大约要滴 14,000 滴。|One drop is only about 0.05 ml, so 700 ml of ice water is about 14,000 drops.', '冰滴是一滴一滴“滤”出来的，浸泡式冷萃是“泡”出来的，所以两者味道不一样。|Cold drip is filtered drop by drop while cold brew is steeped, so they taste different.'],
    safety: '高高的玻璃塔要放在稳的地方，小朋友不要碰。冰滴咖啡很浓、咖啡因多，放冰箱并在几天内喝完。|Keep the tall glass tower somewhere steady, away from small children. Cold drip is strong and high in caffeine; keep it in the fridge and finish it within a few days.',
    quiz: [
      ['冰滴塔的阀门通常调到多快？|How fast is the valve usually set?', ['每秒约 1 滴|About 1 drop per second', '像水龙头一样一直流|A steady stream like a tap', '每小时 1 滴|1 drop per hour'], 0, '大约每分钟 40–60 滴是常见的起点。|About 40–60 drops a minute is a common start.'],
      ['粉上为什么要放一张滤纸？|Why put a paper disc on the coffee?', ['让咖啡变甜|To sweeten it', '让水滴散开、均匀湿透粉层|To spread the drops so the bed wets evenly', '挡住冰块|To stop the ice'], 1, '不然水滴会一直打在同一个点上。|Otherwise every drop hits the same spot.'],
      ['冰滴和浸泡式冷萃最大的不同是？|The main difference from steeped cold brew?', ['冰滴用热水|Cold drip uses hot water', '冰滴不用咖啡粉|Cold drip uses no coffee', '冰滴是一滴一滴滤过粉层，冷萃是把粉泡在水里|Cold drip filters drop by drop; cold brew steeps the coffee in water'], 2, '方法不同，冰滴通常更干净清透。|Different methods; cold drip is usually cleaner and clearer.']
    ],
    wiki: ['Cold brew coffee', '冰滴咖啡'], media: 'kyoto cold drip coffee tower',
    ctrl: { n: '滴速|Drip rate', min: 1, max: 6, step: 1, val: 4, names: ['每秒 0.3 滴|0.3 drops/s', '每秒 0.5 滴|0.5 drops/s', '每秒 0.75 滴|0.75 drops/s', '每秒 1 滴|1 drop/s', '每秒 1.5 滴|1.5 drops/s', '每秒 2 滴|2 drops/s'] },
    out: function (v) { var m = dripModel(v); return [['每分钟|Per minute', m.perMin + ' 滴|' + m.perMin + ' drops'], ['700 g 滴完|700 g takes', hm(m.hours)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds)], ['味道|Taste', m.E < 18 ? '淡、酸|Thin, sour' : m.E > 22 ? '木头味、苦|Woody, bitter' : '干净、圆润、带甜 ✓|Clean, round, sweet ✓']]; },
    chain: ['冰水与咖啡粉|Ice water & coffee', '一滴一滴|Drop by drop', '慢慢渗透|Slow percolation', '冷水溶解|Cold extraction', '螺旋管到下壶|Coil to carafe'],
    view: { cam: [2.5, 2.4, 6.9], at: [0, 1.75, 0.1] }, powerAt: 1,
    steps: [
      { c: '粉槽放约 70 g 中细咖啡粉，打湿、摇平，盖上一张圆滤纸。上瓶装满冰块和冷水。|About 70 g of medium-fine coffee goes in the chamber, wetted and levelled, with a paper disc on top. The top vessel is filled with ice and cold water.', chain: 0, d: 8 },
      { c: '慢慢打开阀门，调到大约每秒一滴（看滑块）。水滴先在阀门口长大，再落下来。|Open the valve slowly to about one drop per second (see the slider). Each drop grows at the valve tip, then falls.', chain: 1, cam: [1.3, 2.45, 3.0], at: [0, 2.15, 0.1], d: 8 },
      { c: 'X 光：滤纸把水滴散开，冷水一层一层往下湿透粉层（颜色变深），最后带着溶出的咖啡从底部渗出来。|X-ray: the paper spreads each drop and the cold water soaks down through the bed layer by layer (it darkens), then seeps out at the bottom carrying dissolved coffee.', chain: 2, xray: true, cam: [1.3, 1.85, 3.2], at: [0, 1.6, 0.1], d: 9 },
      { c: '显微镜：冷水溶解得很慢，尖锐的酸和苦味带出来比较少，所以要用好几个小时。|Microscope: cold water dissolves slowly and pulls out fewer sharp acids and bitter compounds, which is why it takes hours.', chain: 3, xray: true, cam: [0.8, 2.0, 4.6], at: [-0.5, 1.75, 0.4], d: 7 },
      { c: '几个小时后：咖啡沿着玻璃螺旋管慢慢流进下壶。冰镇着喝，可加冰或兑水。|Hours later: the coffee winds down the glass coil into the carafe. Serve it chilled, over ice or diluted.', chain: 4, cam: [2.2, 1.6, 5.2], at: [0.3, 1.0, 0.3], d: 9 }
    ],
    sound: 'drip', loud: function (S) { return S.step >= 1 ? 0.25 + (S.v - 1) * 0.06 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#2f2a27', tile: '#e8e2d8' });
      var Z = 0.1, wood = M.wood('#5a3a22'), glass = M.glass('#f2fbff', 0.22), brass = M.brass();
      /* wooden frame */
      K.box(1.8, 0.1, 1.05, wood, [0, 0.05, Z - 0.05], { r: 0.03 });
      [-0.72, 0.72].forEach(function (x) { K.box(0.12, 3.3, 0.12, wood, [x, 1.75, Z - 0.42], { r: 0.02 }); });
      K.box(1.62, 0.1, 0.14, wood, [0, 3.38, Z - 0.42], { r: 0.02 });
      [[2.55, 0.46], [1.88, 0.36], [1.22, 0.26]].forEach(function (q) {
        [-0.72, 0.72].forEach(function (x) { K.box(0.08, 0.07, 0.5, wood, [x, q[0], Z - 0.2], { r: 0.015 }); });
        K.box(1.5, 0.07, 0.08, wood, [0, q[0], Z - 0.42], { r: 0.015 });
        K.rod([-0.72, q[0], Z], [-q[1] - 0.02, q[0], Z], 0.03, wood); K.rod([0.72, q[0], Z], [q[1] + 0.02, q[0], Z], 0.03, wood);
        K.torus(q[1] + 0.02, 0.03, wood, [0, q[0], Z], { rx: Math.PI / 2 });
      });
      /* top: ice water vessel and valve */
      var tw = K.group([0, 2.36, Z]);
      K.lathe([[0.035, 0], [0.06, 0.06], [0.3, 0.26], [0.44, 0.5], [0.44, 0.96], [0.46, 0.99]], glass, null, { p: tw });
      K.cyl(0.47, 0.47, 0.04, M.metal('#2c2f33'), [0, 1.02, 0], { p: tw });
      var water = vessel(K, tw, [[0.05, 0.07], [0.29, 0.27], [0.425, 0.5], [0.425, 0.97]], '#cfeeff', { clear: 0.42 });
      var ice = iceCubes(K, 6, 0.17, function (i) { return [Math.cos(i * 1.9) * 0.2, 0.8, Math.sin(i * 1.9) * 0.2]; }, { p: tw });
      K.cyl(0.035, 0.035, 0.2, brass, [0, 2.27, Z]);
      var knob = K.group([0, 2.27, Z]);
      K.cyl(0.06, 0.06, 0.08, brass, [0, 0, 0.06], { p: knob, rx: Math.PI / 2 });
      K.box(0.2, 0.05, 0.04, M.black(), [0, 0, 0.12], { p: knob, r: 0.015 });
      var tipY = 2.16, hang = K.ball(0.035, M.water(0.75), [0, tipY - 0.03, Z]);
      K.label('阀门：约每秒 1 滴|Valve: about 1 drop a second', [0.55, 2.3, Z + 0.35], { from: 1, to: 1 });
      K.label('冰水|Ice water', [0.62, 3.0, Z + 0.2], { to: 0 });
      /* coffee chamber */
      var ch = K.group([0, 1.3, Z]);
      K.lathe([[0.03, 0], [0.1, 0.05], [0.3, 0.13], [0.33, 0.2], [0.33, 0.64], [0.35, 0.66]], glass, null, { p: ch });
      K.cyl(0.3, 0.3, 0.03, holeMat(), [0, 0.19, 0], { p: ch });
      var bed = K.cyl(0.315, 0.315, 0.3, CM.grounds, [0, 0.36, 0], { p: ch });
      var wetM = new T.MeshStandardMaterial({ map: CM.grounds.map, color: '#6e4f3e', roughness: 0.6 });
      var wet = K.cyl(0.318, 0.318, 1, wetM, [0, 0.5, 0], { p: ch });
      var paper = K.cyl(0.305, 0.305, 0.012, M.matte('#f4efe4'), [0, 0.52, 0], { p: ch });
      K.label('咖啡粉 + 滤纸|Coffee + paper disc', [0.62, 1.75, Z + 0.3], { from: 0, to: 2 });
      /* glass coil and carafe */
      K.rod([0, 1.31, Z], [0.2, 1.2, Z], 0.03, glass);
      K.coil([0, 0.96, Z], 0.2, 0.48, 4, 0.034, glass);
      var coilC = K.coil([0, 0.96, Z], 0.2, 0.48, 4, 0.02, M.gloss('#2a140a', { own: true }));
      K.rod([0.2, 0.72, Z], [0, 0.7, Z], 0.03, glass);
      var cf = K.group([0, 0.1, Z]);
      K.lathe([[0.001, 0], [0.36, 0.01], [0.39, 0.07], [0.4, 0.36], [0.24, 0.52], [0.17, 0.58], [0.2, 0.62]], glass, null, { p: cf });
      var cfL = vessel(K, cf, [[0.35, 0.02], [0.385, 0.35], [0.23, 0.51], [0.16, 0.57]], '#2a140a');
      K.label('玻璃螺旋管|Glass coil', [0.55, 0.95, Z + 0.3], { from: 4 });
      /* a glass of iced cold drip */
      var gl = C.cup(K, [1.3, 0, Z + 0.75], 0.32, 0.85, { glass: true, saucer: false });
      var gIce = iceCubes(K, 3, 0.18, function (i) { return [1.3 + Math.cos(i * 2.1) * 0.1, 0.3 + i * 0.17, Z + 0.75 + Math.sin(i * 2.1) * 0.1]; });
      /* clock with hours and drops a minute */
      var clk = K.group([0.55, 0.1, Z + 0.35]);
      K.box(0.5, 0.26, 0.12, M.black(), [0, 0.13, 0], { p: clk, r: 0.03 });
      K.screen(0.44, 0.2, function (x, W, Hh) { x.fillStyle = '#0c1410'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#7dffb0'; x.font = '700 ' + Hh * 0.42 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(hm(hrs).replace(' min', 'm'), W / 2, Hh * 0.32); x.fillStyle = '#ffd27a'; x.fillText(m.perMin + '/min', W / 2, Hh * 0.76); }, [0, 0.14, 0.061], { p: clk });
      /* falling drop */
      var drop = K.ball(0.035, M.water(0.75), [0, 2, Z]);
      /* X-ray: water spreading down through the bed */
      var perc = K.particles(70, '#ffffff', 0.05, function (i, v, S2) {
        if (!S2.xray || S2.step < 2) return false;
        var q = H.frac(S2.t * 0.12 * m.rate + rnd(i)), a = rnd(i + 1) * 6.28, r = Math.sqrt(rnd(i + 2)) * (0.08 + Math.min(1, q * 3) * 0.22);
        if (q > front + 0.05) return false;
        v.set(Math.cos(a) * r, 1.3 + 0.52 - q * 0.33, Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 1 });
      perc.material.vertexColors = true;
      var pc = new Float32Array(210), cA = new T.Color('#58b4ff'), cB = new T.Color('#8a4b22'), cT = new T.Color();
      for (var i = 0; i < 70; i++) { cT.copy(cA).lerp(cB, rnd(i * 5) * 0.8); pc[i * 3] = cT.r; pc[i * 3 + 1] = cT.g; pc[i * 3 + 2] = cT.b; }
      perc.geometry.setAttribute('color', new T.BufferAttribute(pc, 3));
      K.particles(10, '#3a1d0d', 0.05, function (i, v, S2) {
        if (S2.step < 2 || front < 0.95) return false;
        var q = H.frac(S2.t * 0.7 + rnd(i)); v.set(0, 1.3 - q * 0.08, Z);
        if (S2.step === 4) { var c = coilC.curve; return false; }
      }, { tex: 'drop', o: 1 });
      C.micro(K, S, [-1.05, 2.0, Z + 0.7], 0.5, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      var m = dripModel(4), hrs = 0, front = 0;
      K.on(function () {
        m = dripModel(S.v);
        /* step 0: fill */
        var f0 = S.step === 0 ? S.f : 1;
        bed.scale.y = clamp(f0 / 0.3) * 0.95 + 0.05;
        paper.visible = f0 > 0.35;
        hrs = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.05 * m.hours : S.step === 2 ? m.hours * (0.05 + S.f * 0.15) : S.step === 3 ? m.hours * (0.2 + S.f * 0.2) : m.hours * (0.4 + clamp(S.f / 0.9) * 0.6);
        var done = hrs / m.hours;
        var wl = 0.07 + 0.88 * clamp((f0 - 0.4) / 0.4) * (1 - done * 0.92);
        water.set(wl);
        ice.forEach(function (c, j) { var melt = clamp(1 - done * 1.4 - j * 0.05); c.visible = f0 > 0.45 + j * 0.05 && melt > 0.05; c.scale.setScalar(Math.max(0.05, melt)); c.position.y = Math.min(0.9, wl - 0.04) + Math.sin(S.t + j) * 0.01; });
        /* valve and drops */
        knob.rotation.z = S.step >= 1 ? -0.4 - m.rate * 0.5 : 0;
        var p = H.frac(S.t * m.rate), fall = Math.min(0.9, 0.38 * m.rate);
        var dripping = S.step >= 1 && done < 0.99;
        drop.visible = dripping && p < fall;
        drop.position.y = tipY - 0.05 - (p / fall) * (tipY - 0.05 - 1.84);
        hang.visible = dripping; hang.scale.setScalar(p < fall ? 0.4 : 0.4 + 0.7 * (p - fall) / (1 - fall));
        /* wet front in the bed */
        front = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.15 : S.step === 2 ? 0.15 + S.f * 0.85 : 1;
        wet.visible = front > 0.01; wet.scale.y = 0.3 * front * bed.scale.y; wet.position.y = 0.51 - wet.scale.y / 2;
        /* coil and carafe */
        var outU = S.step < 2 ? 0 : S.step === 2 ? clamp((S.f - 0.85) * 4) * 0.03 : S.step === 3 ? 0.03 + S.f * 0.07 : 0.1 + 0.9 * clamp(S.f / 0.9);
        coilC.visible = outU > 0.02;
        cfL.set(0.02 + 0.45 * outU * outU * 0 + 0.45 * outU);
        C.brewColor(cfL.mat.color, clamp(0.55 + m.tds / 4), m.E); cfL.topMat.color.copy(cfL.mat.color); coilC.material.color.copy(cfL.mat.color);
        gl.fill(S.step === 4 ? clamp((S.f - 0.55) / 0.35) * 0.7 : 0, 0.003, S.t);
        gl.mat.color.copy(cfL.mat.color); gl.topMat.color.copy(cfL.mat.color);
        gIce.forEach(function (c) { c.visible = S.step === 4; });
      });
    }
  });

  /* ================= JAPANESE ICED (FLASH BREW) ================= */
  function iceModel(share) {
    var total = 300, dose = 20, ice = Math.round(total * share / 100), hot = total - ice, mh = hot - 2 * dose;
    var E = C.ext(C.x({ grind: 3.4, grind0: 4, gk: 0.8, temp: 94, temp0: 94, time: 150, time0: 180, tk: 0.5, water: hot, water0: 250 }));
    var melt = Math.min(ice, mh * 75 / 80), T0 = ice <= melt ? (mh * 75 - ice * 80) / (mh + ice) : 1;
    var Tc = Math.max(1, Math.round(T0));
    return { share: share, ice: ice, hot: hot, mh: mh, E: E, T: Tc, left: Math.round(ice - melt), tds: C.tds(E, dose, mh + melt), dose: dose };
  }
  H.item({
    id: 'japanese-iced', room: 'brew', e: '🧊', n: '日式冰手冲（急冷）|Japanese iced coffee (flash brew)',
    what: '用热水手冲，但下面的分享壶里先放好冰块：大约把一半的冲煮水换成冰。热咖啡一滴下来就碰到冰，马上变冷。几分钟就能喝到冰咖啡，香气比冷萃更明亮、更有果香。|A hot pour-over brewed straight onto ice: about half of the brewing water is replaced by ice waiting in the server. Hot coffee is chilled the instant it lands on the ice, so iced coffee is ready in minutes, with a brighter, fruitier aroma than cold brew.',
    how: '热水能很快溶出咖啡里的酸、糖和香气，冰块马上把它降温，很多容易跑掉的香气就被“锁”在杯子里。因为热水只有平常的一半多，所以要磨细一点、冲慢一点，让这些较少的水也能萃取足够。冰块融化后正好补回剩下的水，所以最后的比例和普通手冲差不多。|Hot water quickly dissolves the acids, sugars and aromas, and the ice cools them at once, so many fleeting aromas are "locked" into the cup. Because only a little over half of the usual hot water is used, the grind is a bit finer and the pour a little slower so the smaller amount of water still extracts enough. As the ice melts it makes up the rest of the water, so the final ratio is close to a normal pour-over.',
    nums: [['粉量|Coffee', '约 20 g，比平常手冲细一点|about 20 g, a little finer than usual'], ['热水|Hot water', '约 180 g，92–96 °C|about 180 g at 92–96 °C'], ['冰|Ice', '约 120 g，放在壶里（约占 40 %）|about 120 g in the server (about 40 %)'], ['总比例|Overall ratio', '约 1:15（水和冰一起算）|about 1:15 (water and ice together)'], ['时间|Time', '约 2:30–3:00|about 2:30–3:00']],
    gear: '滤杯、滤纸、细嘴壶、分享壶、电子秤、冰块、温度计（可选）|Dripper, paper filter, gooseneck kettle, server, scale, ice, thermometer (optional)',
    method: ['分享壶里放约 120 g 冰块，放在秤上。|Put about 120 g of ice in the server on the scale.', '滤杯放上滤纸，加 20 g 比平常细一点的咖啡粉。|Set the dripper with paper and add 20 g of coffee ground a little finer than usual.', '倒约 40 g 热水闷蒸 30 秒。|Pour about 40 g of hot water and bloom for 30 seconds.', '慢慢绕圈加热水，到热水一共约 180 g。|Pour slowly in circles until about 180 g of hot water in total.', '拿开滤杯，摇一摇让冰继续融化，倒在装了新冰块的杯子里。|Remove the dripper, swirl to melt more ice, and pour over fresh ice in a glass.'],
    fixes: [['淡、水水的|Thin, watery', '磨细一点、注水慢一点，或冰少一点。|Grind finer, pour slower, or use a little less ice.'], ['不够冰|Not cold enough', '冰的比例提高一点，或倒在更多冰上。|Raise the ice share a little, or pour over more ice.'], ['苦、涩|Bitter, drying', '磨粗一点，热水温度降一点。|Grind a little coarser or use slightly cooler water.']],
    year: 1980, place: ['日本|Japan', 35.68, 139.69],
    hist: '把热咖啡直接冲在冰上的做法在日本咖啡店里流行了很多年，所以常被叫作“日式冰咖啡”。具体从哪一年开始很难说清楚，这里的年份只是大约的时代。|Brewing hot coffee straight onto ice has long been popular in Japanese coffee shops, which is why it is often called "Japanese iced coffee". Exactly when it began is hard to say; the year here is only a rough era.',
    facts: ['冰的重量要算在总水量里，所以冰融化后，咖啡浓度刚刚好。|The ice counts as part of the brewing water, so when it melts the strength comes out right.', '和冷萃比，急冷冰咖啡通常酸度更明亮、果香更多。|Compared with cold brew, flash-brewed iced coffee usually has brighter acidity and more fruit aroma.'],
    safety: '热水壶和热滤杯很烫；冰块放进玻璃壶时轻一点，避免玻璃受冷热冲击破裂。|The kettle and dripper are hot; add ice to a glass server gently, and avoid sudden heat shocks that could crack the glass.',
    quiz: [
      ['日式冰手冲大约把多少冲煮水换成冰？|About how much of the brewing water is replaced by ice?', ['约一半（常见 30–50 %）|About half (often 30–50 %)', '全部|All of it', '不用冰|None'], 0, '冰融化后补回剩下的水。|The melting ice makes up the rest of the water.'],
      ['为什么热水较少时要磨细一点？|Why grind finer when using less hot water?', ['让咖啡更凉|To make it colder', '让较少的热水也能萃取足够|So less hot water still extracts enough', '为了起更多泡|For more foam'], 1, '细粉表面积大，溶得更快。|Finer grounds have more surface and dissolve faster.'],
      ['和冷萃比，急冷冰咖啡的味道通常怎样？|Compared with cold brew, flash-brewed iced coffee usually tastes…', ['更明亮、果香更多|Brighter and fruitier', '更咸|Saltier', '完全一样|Exactly the same'], 0, '热水溶出更多酸和香气，冰块马上锁住它们。|Hot water dissolves more acids and aromas, and the ice locks them in.']
    ],
    wiki: ['Iced coffee', '冰咖啡'], media: 'japanese iced coffee pour over ice',
    ctrl: { n: '冰的比例|Ice share', min: 20, max: 60, step: 5, val: 40, unit: '%' },
    out: function (v) {
      var m = iceModel(v);
      return [['热水 / 冰|Hot water / ice', m.hot + ' g / ' + m.ice + ' g'], ['萃取率|Extraction', C.pct(m.E)],
        ['温度|Temperature', '约 ' + m.T + ' °C' + (m.left > 0 ? '，还剩 ' + m.left + ' g 冰' : '') + '|about ' + m.T + ' °C' + (m.left > 0 ? ', ' + m.left + ' g ice left' : '')],
        ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', m.T > 20 ? '不够冰，偏温|Not cold enough, lukewarm' : m.E < 18.5 ? '偏淡、偏酸|A bit thin and sour' : '明亮、清爽 ✓|Bright and refreshing ✓']];
    },
    chain: ['冰与咖啡粉|Ice & coffee', '闷蒸|Bloom', '热咖啡落在冰上|Hot onto ice', '冰融化|Ice melts', '倒在冰上|Over ice'],
    view: { cam: [2.7, 2.8, 6.3], at: [0, 1.45, 0.3] }, powerAt: 1,
    steps: [
      { c: '分享壶里先放冰块（看滑块的比例），滤杯里放 20 g 比平常细一点的咖啡粉。|Ice goes into the server first (the slider sets the share), and 20 g of coffee ground a little finer than usual goes in the dripper.', chain: 0, d: 8 },
      { c: '倒约 40 g 热水闷蒸，咖啡放出二氧化碳，鼓起来冒泡。|Pour about 40 g of hot water to bloom; the coffee releases carbon dioxide and puffs up.', chain: 1, cam: [2.0, 3.0, 4.6], at: [0, 1.8, 0.3], d: 6 },
      { c: 'X 光：热咖啡（橙色）一滴到冰上就马上变冷（蓝色），香气来不及跑掉。|X-ray: hot coffee (orange) turns cold (blue) the instant it lands on the ice, before the aromas can escape.', chain: 2, xray: true, cam: [1.7, 1.7, 3.6], at: [0, 0.9, 0.3], d: 9 },
      { c: '冰块越来越小，融化的水补回剩下的水量。温度计显示咖啡已经冰凉。|The ice shrinks and its melt water makes up the rest of the brew. The thermometer shows the coffee is already cold.', chain: 3, cam: [1.9, 1.5, 3.9], at: [0.1, 0.8, 0.3], d: 7 },
      { c: '拿开滤杯，摇一摇，倒在装了新冰块的杯子里。|Remove the dripper, give it a swirl and pour over fresh ice in a glass.', chain: 4, cam: [1.2, 2.2, 5.2], at: [-0.5, 1.0, 0.6], d: 9 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.6 : 0.1; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#ece6dc', tile: '#dbe9f0' });
      var Z = 0.3;
      C.scale(K, [0, 0, Z], 1.35, function () { return [grams, clock]; });
      /* glass server with ice */
      var sv = K.group([0, 0.14, Z]);
      K.lathe([[0.001, 0], [0.47, 0.01], [0.5, 0.08], [0.51, 0.47], [0.36, 0.79], [0.3, 0.86], [0.33, 1.05]], M.glass('#f4fbff', 0.2), null, { p: sv });
      K.tube([[-0.36, 0.78, 0], [-0.62, 0.72, 0], [-0.62, 0.3, 0], [-0.5, 0.2, 0]], 0.04, M.glass('#f4fbff', 0.3), { p: sv, seg: 30 });
      var svTip = K.group([0.36, 1.05, 0], { p: sv });
      var svL = vessel(K, sv, [[0.46, 0.02], [0.49, 0.45], [0.35, 0.78], [0.29, 0.86]], '#5a2d12');
      var ICE_N = 9, ice = iceCubes(K, ICE_N, 0.2, function (i) { var a = i * 2.4, r = i % 3 === 0 ? 0.05 : 0.26; return [Math.cos(a) * r, 0.12 + Math.floor(i / 4) * 0.17, Math.sin(a) * r]; }, { p: sv });
      K.label('冰块|Ice', [0.62, 0.55, Z + 0.35], { to: 3 });
      /* ceramic dripper */
      var dr = K.group([0, 1.22, Z]), glaze = M.ceramic('#3e6a8f');
      K.cyl(0.5, 0.5, 0.05, glaze, [0, 0, 0], { p: dr, shell: true });
      K.lathe([[0.1, 0.02], [0.16, 0.02], [0.66, 0.8], [0.7, 0.82], [0.64, 0.82], [0.13, 0.06], [0.1, 0.06]], glaze, null, { p: dr, shell: true });
      for (var rb = 0; rb < 10; rb++) { var ra = rb / 10 * Math.PI * 2; K.rod([Math.cos(ra) * 0.2, 0.08, Math.sin(ra) * 0.2], [Math.cos(ra) * 0.68, 0.82, Math.sin(ra) * 0.68], 0.018, glaze, { p: dr }); }
      K.lathe([[0.1, 0.07], [0.6, 0.78], [0.66, 0.9]], CM.paper, null, { p: dr });
      var bed = C.bed(K, [0, 0.28, 0], 0.16, 0.4, 0.3, { p: dr });
      var brewTop = K.cyl(0.5, 0.36, 0.28, M.gloss('#6b3b1b', { own: true, transparent: true, opacity: 0.85 }), [0, 0.5, 0], { p: dr });
      K.label('磨细一点的咖啡粉|Slightly finer grounds', [0.7, 2.15, Z], { to: 1 });
      /* thermometer clipped on the server */
      var th = K.group([0.32, 1.0, Z + 0.32]);
      K.rod([0, 0, 0], [-0.18, -0.75, -0.2], 0.012, M.steel(), { p: th });
      K.box(0.36, 0.2, 0.08, M.plastic('#f2f2ef'), [0.12, 0.1, 0.02], { p: th, r: 0.03 });
      K.screen(0.3, 0.13, function (x, W, Hh) { x.fillStyle = '#0d1a22'; x.fillRect(0, 0, W, Hh); x.fillStyle = tempNow > 20 ? '#ffb070' : '#8fd8ff'; x.font = '700 ' + Hh * 0.7 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(S.step < 2 ? '-- °C' : Math.round(tempNow) + ' °C', W / 2, Hh * 0.55); }, [0.12, 0.1, 0.065], { p: th });
      /* kettle on the right, pointing left */
      var kt = C.kettle(K, [1.85, 2.25, Z]);
      kt.g.scale.setScalar(0.85); kt.g.rotation.y = Math.PI;
      var stream = C.pour(K), target = new T.Vector3();
      /* bloom bubbles, drips, X-ray hot drops and cold swirl */
      K.particles(36, '#e9d2b2', 0.07, function (i, v, S2) { if (S2.step !== 1) return false; var u = H.frac(S2.t * 0.7 + rnd(i)), a = rnd(i + 3) * 6.28, r = Math.sqrt(rnd(i + 4)) * 0.4; v.set(Math.cos(a) * r, 1.79 + u * 0.12, Z + Math.sin(a) * r); if (u > 0.85) return false; }, { tex: 'drop', o: 0.9 });
      var hotD = K.particles(18, '#ff8a3a', 0.08, function (i, v, S2) {
        if (S2.step < 1 || S2.step > 3) return false;
        var q = H.frac(S2.t * 1.4 + rnd(i)), bot = 0.14 + Math.max(0.35, svLvl + 0.1);
        v.set((rnd(i + 1) - 0.5) * 0.06, 1.24 - q * (1.24 - bot), Z + (rnd(i + 2) - 0.5) * 0.06);
      }, { tex: 'drop', o: 1 });
      var coldP = K.particles(50, '#7fd0ff', 0.07, function (i, v, S2) {
        if (!S2.xray || S2.step < 2) return false;
        var a = rnd(i) * 6.28 + S2.t * (0.3 + rnd(i + 1) * 0.5), r = 0.1 + rnd(i + 2) * 0.32, y = 0.18 + rnd(i + 3) * Math.max(0.1, svLvl - 0.05);
        v.set(Math.cos(a) * r, y, Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 1, add: true });
      K.label('热咖啡一碰到冰就变冷|Hot coffee chilled on contact', [0.75, 1.0, Z + 0.4], { xray: true, from: 2, to: 2 });
      /* serving glass with fresh ice */
      var GX = -1.3, GZ = Z + 0.85;
      var gl = C.cup(K, [GX, 0, GZ], 0.36, 0.95, { glass: true, saucer: false });
      var gIce = iceCubes(K, 4, 0.2, function (i) { return [GX + Math.cos(i * 1.7) * 0.12, 0.25 + i * 0.17, GZ + Math.sin(i * 1.7) * 0.12]; });
      var gStream = C.pour(K, '#4a2412'); gStream.mat.opacity = 1; gStream.mat.transparent = false;
      var m = iceModel(40), grams = 0, clock = 0, svLvl = 0, tempNow = 0, base = new T.Vector3(0, 0.14, Z), gT = new T.Vector3(GX + 0.05, 1.45, GZ), gTo = new T.Vector3(GX, 0.5, GZ), cc = new T.Color();
      K.on(function () {
        m = iceModel(S.v);
        var nIce = Math.max(2, Math.round(ICE_N * m.ice / 180));
        /* timeline: bloom 0-40 g, then up to all the hot water */
        clock = S.step < 1 ? 0 : S.step === 1 ? S.f * 35 : S.step === 2 ? 35 + S.f * 110 : S.step === 3 ? 145 + S.f * 25 : 170;
        var poured = S.step < 1 ? 0 : S.step === 1 ? Math.min(40, S.f * 120) : S.step === 2 ? 40 + (m.hot - 40) * clamp(S.f * 1.15) : m.hot;
        var iceIn = S.step === 0 ? clamp(S.f / 0.5) : 1;
        grams = m.ice * iceIn + poured;
        var through = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.05 : S.step === 2 ? 0.05 + S.f * 0.75 : S.step === 3 ? 0.8 + S.f * 0.2 : 1;
        var meltU = S.step < 2 ? 0 : S.step === 2 ? S.f * 0.6 : S.step === 3 ? 0.6 + S.f * 0.4 : 1;
        var iceLeft = 1 - (1 - m.left / Math.max(1, m.ice)) * meltU;
        ice.forEach(function (c, j) {
          var drop = clamp((iceIn * ICE_N - j) * 1.2);
          c.visible = j < nIce && iceIn * ICE_N > j - 0.5;
          c.scale.setScalar(Math.max(0.05, Math.pow(iceLeft, 0.5)));
          c.position.y = 0.12 + Math.floor(j / 4) * 0.17 * Math.pow(iceLeft, 0.5) + (1 - drop) * 1.0;
        });
        svLvl = clamp((m.mh * through + m.ice * (1 - iceLeft)) / 300) * 0.62 + 0.03;
        svL.set(through > 0.01 ? svLvl : 0);
        var col = C.brewColor(cc, clamp(0.35 + m.tds * 0.3), m.E);
        svL.mat.color.copy(col); svL.topMat.color.copy(col);
        tempNow = S.step < 2 ? 0 : S.step === 2 ? 2 + S.f * 2 : S.step === 3 ? H.lerp(4, m.T, S.f) : m.T;
        /* kettle */
        var pouring = (S.step === 1 && S.f < 0.33) || (S.step === 2 && S.f < 0.85);
        kt.body.rotation.z += ((pouring ? -0.55 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        var ang = S.t * 2.4, rr = S.step === 2 ? 0.12 + 0.12 * Math.abs(Math.sin(S.t * 0.7)) : 0.02;
        target.set(Math.cos(ang) * rr, 1.94, Z + Math.sin(ang) * rr);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.4 ? 1 : 0, 0.022);
        bed.scale.y = 1 + (S.step === 1 ? 0.25 * Math.sin(Math.min(1, S.f * 2) * Math.PI / 2) : S.step >= 2 ? 0.1 : 0);
        var top = S.step === 2 ? clamp(S.f * 1.6) * clamp((1 - S.f) * 3) : S.step === 3 ? clamp(0.3 - S.f) : 0;
        brewTop.visible = top > 0.03; brewTop.scale.y = Math.max(0.05, top); brewTop.position.y = 0.44 + 0.15 * top;
        hotD.visible = S.step >= 1 && S.step <= 3 && !(S.step === 3 && S.f > 0.5);
        /* step 4: dripper off, pour over ice */
        var off = S.step === 4 ? H.ease(S.f / 0.15) : 0;
        dr.visible = off < 0.98; dr.position.set(off * 1.5, 1.22 + off * 1.2, Z - off * 0.5);
        var pk = S.step === 4 ? H.ease((S.f - 0.2) / 0.15) * (1 - H.ease((S.f - 0.9) / 0.1)) : 0;
        aimTip(sv, svTip, base, gT, [0, Math.PI, -1.25], pk, [0, 0, 0]);
        var pourU = S.step === 4 ? clamp((S.f - 0.38) / 0.45) : 0;
        if (S.step === 4) svL.set(pk > 0.95 ? (sv.updateMatrixWorld(true), svTip.getWorldPosition(_w), _w.y + 0.02 - pourU * 0.6) : svLvl * (1 - pourU * 0.9), pk > 0.95);
        gl.fill(pourU * 0.75, 0.003, S.t); gl.mat.color.copy(col); gl.topMat.color.copy(col);
        gTo.y = 0.12 + pourU * 0.6;
        gStream.set(svTip, gTo, pk > 0.95 && pourU > 0 && pourU < 1 ? 1 : 0, 0.035); gStream.mat.color.copy(col);
        gIce.forEach(function (c) { c.visible = S.step >= 3; });
      });
    }
  });

  /* ================= COWBOY (CAMPFIRE) COFFEE ================= */
  var GRC = ['细|Fine', '中|Medium', '中粗|Medium-coarse', '粗（推荐）|Coarse (best)', '很粗|Very coarse'];
  function cowModel(min, S) {
    var x = (S && S.x) || {}, g = x.grind == null ? 4 : x.grind;
    var E = C.ext(C.x({ grind: g, grind0: 4, gk: 0.55, temp: 93, temp0: 93, time: min * 60, time0: 240, tk: 0.45 }));
    return { min: min, g: g, E: E, tds: C.tds(E, 30, 480),
      grit: g <= 2 ? '多，杯底很浑|A lot, muddy at the bottom' : g === 3 ? '一些|Some' : '很少|Very little',
      gritK: [0, 1, 0.65, 0.3, 0.12, 0.06][g] || 0.1 };
  }
  /* blue enamel with white speckles (camp pots and mugs) */
  function enamelTex(base) {
    var k = 'en' + base;
    return TXC[k] || (TXC[k] = canvasTex(function (g) {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (var i = 0; i < 900; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd(i + 5) * 0.6) + ')';
        g.beginPath(); g.arc(rnd(i + 1) * 256, rnd(i + 2) * 256, 0.6 + rnd(i + 3) * 1.8, 0, 7); g.fill();
      }
    }, 3));
  }
  H.item({
    id: 'cowboy', room: 'brew', e: '🔥', n: '牛仔咖啡（篝火煮咖啡）|Cowboy coffee (campfire coffee)',
    what: '最简单的露营咖啡：在搪瓷壶或金属壶里把水在篝火上烧开，离火，放进粗咖啡粉浸泡约 4 分钟，再倒一点冷水让粉渣沉底，然后小心地倒进杯子。不用滤纸，也不用电。|The simplest camp coffee: water is boiled in an enamel or metal pot over a campfire, taken off the boil, coarse coffee is stirred in and steeped for about 4 minutes, then a splash of cold water helps the grounds sink before it is poured carefully into mugs. No filter and no electricity.',
    how: '这其实是一种“浸泡式”冲煮，就像没有滤网的法压壶：热水包住粗粉，慢慢溶出味道。水刚离火（约 93 °C）比一直滚着好，滚煮会把苦味和涩味煮出来。粉要粗，粗粉沉得快，也不容易喝到渣。最后倒一点冷水，冷水比热水重，往下沉时帮忙把漂浮的粉带到壶底，表面的粉层也会散开下沉。倒的时候要慢，最后一点有渣的留在壶里。|It is really an immersion brew, like a French press without the mesh: hot water surrounds coarse grounds and slowly dissolves their flavour. Water just off the boil (about 93 °C) is better than a rolling boil, which pulls out bitter, harsh flavours. The grind is coarse because coarse grounds sink faster and are less gritty to drink. The splash of cold water at the end is denser than the hot coffee, so as it sinks it helps carry floating grounds down and breaks up the crust on top. Pour slowly and leave the last muddy bit in the pot.',
    nums: [['比例|Ratio', '约 1:15（约 30 g 粉配 480 ml 水，约 2 汤匙一杯）|about 1:15 (about 30 g to 480 ml, about 2 tablespoons per mug)'], ['研磨|Grind', '粗，像粗海盐|Coarse, like coarse sea salt'], ['水温|Water', '烧开后离火，约 93 °C|Boiled, then off the heat, about 93 °C'], ['浸泡|Steep', '约 4 分钟|about 4 minutes'], ['沉淀|Settle', '一小杯冷水，再等约 1 分钟|a splash of cold water, then about 1 minute']],
    gear: '搪瓷壶或金属壶（没有塑料零件）、篝火或露营炉、粗咖啡粉、汤匙、一小杯冷水、隔热手套或布、杯子|Enamel or metal pot (no plastic parts), campfire or camp stove, coarse coffee, spoon, a small cup of cold water, heat-proof glove or cloth, mugs',
    method: [
      '壶里装水，放在篝火的烤架上烧开。|Fill the pot with water and bring it to a boil on the grate over the campfire.',
      '戴手套把壶拿离火，等约 30 秒，让水刚好不滚（约 93 °C）。|With a glove, lift the pot off the fire and wait about 30 seconds so it is just off the boil (about 93 °C).',
      '每杯放约 2 汤匙（约 10–15 g）粗咖啡粉，搅一搅，盖上盖子。|Stir in about 2 tablespoons (about 10–15 g) of coarse coffee per mug and put the lid on.',
      '浸泡约 4 分钟，中途轻轻搅一次。|Steep for about 4 minutes, stirring gently once halfway.',
      '倒进一小杯冷水（或轻敲壶边），等约 1 分钟让粉渣沉底。|Pour in a small splash of cold water (or tap the side of the pot) and wait about 1 minute for the grounds to settle.',
      '慢慢倒进杯子，最后有渣的部分留在壶里。|Pour slowly into the mugs and leave the muddy last part in the pot.'
    ],
    fixes: [
      ['很苦、很涩|Very bitter and harsh', '粉放进去后不要再煮滚；缩短浸泡时间，或磨粗一点。|Do not boil it after the coffee goes in; steep a little shorter or grind coarser.'],
      ['喝到很多渣|Lots of grit in the mug', '用更粗的粉，加冷水后多等一会儿，倒得慢一点。|Use a coarser grind, wait a little longer after the cold splash, and pour more slowly.'],
      ['太淡|Too weak', '多放一点粉，或多泡一两分钟。|Use a little more coffee or steep a minute or two longer.']
    ],
    year: 1866, place: ['美国圣安东尼奥|San Antonio, USA', 29.42, -98.49],
    hist: '在篝火上用壶煮咖啡比牛仔早得多，没有人能说是谁发明的。它的名字常和美国西部的赶牛时代连在一起：大约从 1866 年起，牛仔赶着牛群从得克萨斯一路往北走，晚上在营火旁用壶煮咖啡。|Boiling coffee in a pot over an open fire is far older than cowboys, and no one can say who invented it. Its name is usually linked to the cattle-drive era of the American West: from about 1866 cowboys drove herds north from Texas and brewed coffee in a pot by the campfire each night.',
    facts: ['一些老做法会放一点压碎的蛋壳帮粉渣沉底，这是民间小技巧。|Some old recipes add a little crushed eggshell to help the grounds settle, a folk trick.', '“牛仔咖啡”常被说成又浓又苦，多半是因为一直滚煮；离火后再放粉，味道会好很多。|Cowboy coffee is often called strong and bitter, mostly because it was kept boiling; adding the coffee off the boil tastes much better.', '同样的方法用露营炉也可以，在家用小锅也行。|The same method works on a camp stove, or in a small saucepan at home.'],
    safety: '火和壶都很烫：用手套或布拿壶，倒的时候壶嘴朝外，别对着人。小朋友离火堆远一点。离开前用水把火完全浇灭并搅开灰烬，遵守当地的禁火规定。咖啡不适合小朋友喝。|The fire and the pot are very hot: use a glove or cloth, and pour with the spout pointing away from people. Keep children well back from the fire. Before leaving, drown the fire with water and stir the ashes until cold, and follow any local fire bans. Coffee is not for young children.',
    quiz: [
      ['放粉之前，水应该怎样？|What should the water be like when the coffee goes in?', ['一直大滚|At a rolling boil', '刚离火、不再滚|Just off the boil', '冷水|Cold'], 1, '一直滚煮会煮出苦涩味。|Keeping it boiling pulls out bitter, harsh flavours.'],
      ['最后为什么要倒一点冷水？|Why add a splash of cold water at the end?', ['让咖啡变甜|To make it sweeter', '帮粉渣沉到壶底|To help the grounds sink', '让壶变轻|To make the pot lighter'], 1, '冷水比较重，往下沉时把漂浮的粉带下去。|Cold water is denser and carries floating grounds down as it sinks.'],
      ['牛仔咖啡用什么研磨？|What grind does cowboy coffee use?', ['像面粉一样细|Flour-fine', '粗，像粗海盐|Coarse, like coarse sea salt', '整颗豆子|Whole beans'], 1, '粗粉沉得快，杯里的渣也少。|Coarse grounds sink faster and leave less grit.']
    ],
    wiki: ['Cowboy coffee', '牛仔咖啡'], media: 'cowboy coffee campfire enamel pot',
    ctrl: { n: '浸泡时间|Steep time', min: 2, max: 8, step: 1, val: 4, unit: 'min' },
    more: [{ id: 'grind', e: '⚙️', n: '研磨粗细|Grind size', min: 1, max: 5, step: 1, val: 4, names: GRC }],
    out: function (v, S) {
      var m = cowModel(v, S);
      return [['浸泡|Steep', v + ' min'], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds)], ['杯里的渣|Grit in the mug', m.grit], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['烧开水|Boil water', '离火放粉|Off the boil, add coffee', '浸泡|Steep', '冷水沉渣|Cold splash settles', '慢慢倒|Pour slowly'],
    view: { cam: [2.6, 2.8, 6.4], at: [0.05, 1.15, 0.2] }, powerAt: 0, bg: '#46557a',
    steps: [
      { c: '搪瓷壶装水，放在篝火的烤架上烧开。火焰舔着壶底，壶嘴冒出蒸汽。|The enamel pot of water sits on the grate over the campfire until it boils. Flames lick the base and steam puffs from the spout.', chain: 0, cam: [1.9, 2.5, 5.0], at: [-0.4, 1.0, 0.0], d: 8 },
      { c: '戴手套把壶拿到旁边的石头上，等约 30 秒不再滚，打开盖子，每杯放约 2 汤匙粗咖啡粉，搅一搅。|With a glove the pot goes onto a flat stone; after about 30 seconds off the boil, open the lid, stir in about 2 tablespoons of coarse coffee per mug.', chain: 1, cam: [2.4, 2.7, 5.6], at: [0.4, 1.2, 0.1], d: 9 },
      { c: 'X 光：浸泡约 4 分钟（滑杆）。粗粉在热水里翻动、溶出味道，一部分浮在上面结成粉层。放大镜：先出酸（黄），再出糖（橙），时间太长苦味（紫）就多了。|X-ray: steep about 4 minutes (the slider). Coarse grounds tumble in the hot water and release flavour, and some float as a crust. Lens: acids come out first (yellow), then sugars (orange); too long brings more bitterness (purple).', chain: 2, xray: true, cam: [1.9, 2.3, 4.5], at: [0.45, 1.05, 0.0], d: 9 },
      { c: 'X 光：倒进一小杯冷水。冷水比较重，往下沉时把漂浮的粉带下去，粉渣约 1 分钟沉到壶底。|X-ray: a splash of cold water goes in. It is denser, so it sinks and carries floating grounds down; within about a minute they settle on the bottom.', chain: 3, xray: true, cam: [2.1, 2.6, 5.0], at: [0.5, 1.2, 0.15], d: 9 },
      { c: '盖上盖子，慢慢把咖啡倒进杯子。壶底的粉渣留在壶里，不要倒到最后一滴。|Lid on, pour slowly into the mug. The grounds stay at the bottom of the pot, so stop before the last drop.', chain: 4, cam: [2.5, 2.6, 5.6], at: [0.65, 1.05, 0.5], d: 9 }
    ],
    sound: 'boil', loud: function (S) { return S.step === 0 ? 0.45 : S.step === 4 ? 0.1 : 0.15; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('outdoor', { house: false, ground: '#5e6a45' });
      var FX = -0.8, FZ = -0.35, RX = 0.78, RZ = -0.1;
      /* dusk: the room dims and the fire lights the scene */
      var fireL = new T.PointLight('#ff8a3a', 2.2, 7, 1.4); fireL.position.set(FX, 0.7, FZ + 0.2); K.root.add(fireL);
      var dirtM = new T.MeshStandardMaterial({ map: H.tex.speckle('#6f5236'), roughness: 1 });
      K.cyl(2.3, 2.4, 0.02, dirtM, [0, 0.01, 0.1], { cast: false });
      var stoneM = new T.MeshStandardMaterial({ map: H.tex.speckle('#8e8a82'), roughness: 0.92 });
      /* pine trees and a few rocks far behind */
      var pineM = M.matte('#23402e'), trunkM = M.wood('#4a3020');
      [[-2.2, -3.2, 1.2], [-0.9, -4.0, 1.5], [0.6, -3.6, 1.3], [2.1, -3.0, 1.1], [1.4, -4.6, 1.6], [-1.7, -5.0, 1.7]].forEach(function (t) {
        K.cyl(0.1, 0.14, 0.6, trunkM, [t[0], 0.3, t[1]]);
        for (var l = 0; l < 3; l++) K.cyl(0.02, (0.75 - l * 0.17) * t[2], 0.9 * t[2], pineM, [t[0], 0.55 + l * 0.48 * t[2] + 0.45 * t[2], t[1]], { seg: 14 });
      });
      /* ----- fire ring, logs, grate ----- */
      for (var s = 0; s < 11; s++) {
        var a = s / 11 * Math.PI * 2;
        K.ball(0.22, stoneM, [FX + Math.cos(a) * 0.78, 0.14, FZ + Math.sin(a) * 0.78], { s: [1.25, 0.9, 1.0], ry: a + rnd(s) });
      }
      var ash = K.cyl(0.62, 0.66, 0.05, M.matte('#3a3532'), [FX, 0.03, FZ], { cast: false });
      var emberM = M.glow('#ff4a10', 1.2);
      var embers = K.cyl(0.42, 0.5, 0.06, emberM, [FX, 0.06, FZ], { cast: false });
      var barkM = M.wood('#5a3a22'), charM = M.matte('#1e1714');
      for (var lg = 0; lg < 5; lg++) {
        var b = lg / 5 * Math.PI * 2 + 0.3, r0 = 0.5, a0 = [FX + Math.cos(b) * r0, 0.08, FZ + Math.sin(b) * r0], a1 = [FX + Math.cos(b) * 0.06, 0.4, FZ + Math.sin(b) * 0.06];
        K.rod(a0, a1, 0.07, barkM);
        K.rod([H.lerp(a0[0], a1[0], 0.7), H.lerp(a0[1], a1[1], 0.7), H.lerp(a0[2], a1[2], 0.7)], a1, 0.072, charM);
      }
      K.rod([FX - 1.2, 0.08, FZ + 0.95], [FX - 0.2, 0.08, FZ + 1.25], 0.09, barkM);
      var ironM = M.iron();
      for (var gr = -2; gr <= 2; gr++) K.rod([FX - 0.62, 0.43, FZ + gr * 0.14], [FX + 0.62, 0.43, FZ + gr * 0.14], 0.018, ironM);
      [-1, 1].forEach(function (sx) { K.rod([FX + sx * 0.6, 0.43, FZ - 0.36], [FX + sx * 0.6, 0.43, FZ + 0.36], 0.026, ironM); K.rod([FX + sx * 0.6, 0.43, FZ], [FX + sx * 0.6, 0.18, FZ], 0.03, ironM); });
      /* flames */
      var flM = new T.MeshBasicMaterial({ color: '#ff7a1c', transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
      var flM2 = new T.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
      var FPROF = [[0.001, 0], [0.11, 0.06], [0.12, 0.16], [0.08, 0.32], [0.03, 0.48], [0.001, 0.56]];
      var flames = [];
      for (var f = 0; f < 9; f++) {
        var fa = f / 9 * Math.PI * 2, fr = f % 3 === 0 ? 0.05 : 0.27;
        var fg = K.group([FX + Math.cos(fa) * fr, 0.08, FZ + Math.sin(fa) * fr]);
        K.lathe(FPROF, flM, null, { p: fg, seg: 12, cast: false });
        var inner = K.lathe(FPROF, flM2, null, { p: fg, seg: 12, cast: false }); inner.scale.set(0.55, 0.6, 0.55);
        fg.children.forEach(function (c) { c.material = c === inner ? flM2 : flM; c.castShadow = false; });
        flames.push(fg);
      }
      var fireGlow = K.glow([FX, 0.45, FZ], '#ff8a2a', 2.2);
      var sparks = K.particles(26, '#ffb347', 0.06, function (i, v, S2) {
        var u = H.frac(S2.t * (0.25 + rnd(i) * 0.3) + rnd(i + 1)), a = rnd(i + 2) * 6.28 + u * 2;
        v.set(FX + Math.cos(a) * (0.1 + u * 0.4), 0.3 + u * 2.4 * fireK, FZ + Math.sin(a) * (0.1 + u * 0.4));
        if (u > 0.85) return false;
      }, { tex: 'spark', add: true, o: 1 });
      K.steam([FX - 0.15, 0.9, FZ - 0.35], function () { return 0.45 + fireK * 0.35; }, { color: '#8f8f8f', h: 2.8, r: 0.3, n: 26, size: 0.55, o: 0.28 });
      K.label('篝火|Campfire', [FX - 0.85, 0.55, FZ + 0.75], { to: 1 });
      /* ----- flat stone beside the fire ----- */
      var rock = K.lathe([[0.001, 0], [0.62, 0], [0.68, 0.09], [0.64, 0.24], [0.52, 0.3], [0.001, 0.31]], stoneM, [RX, 0, RZ]);
      rock.scale.set(1.0, 1, 0.85);
      /* ----- the enamel coffee pot ----- */
      var enM = new T.MeshPhysicalMaterial({ map: enamelTex('#24548a'), roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.15 });
      var rimM = M.gloss('#152c4a');
      var pot = K.group([FX, 0.45, FZ]);
      K.lathe([[0.001, 0], [0.42, 0], [0.46, 0.03], [0.47, 0.09], [0.44, 0.55], [0.36, 0.95], [0.33, 1.0], [0.345, 1.03]], enM, null, { p: pot, shell: true });
      K.torus(0.34, 0.018, rimM, [0, 1.03, 0], { p: pot, rx: Math.PI / 2 });
      K.torus(0.465, 0.02, rimM, [0, 0.05, 0], { p: pot, rx: Math.PI / 2 });
      /* spout: a tapered cone from the low belly up past the rim */
      var sp = K.group([0.38, 0.28, 0], { p: pot });
      sp.rotation.z = -0.55;
      K.cyl(0.04, 0.1, 0.78, enM, [0, 0.39, 0], { p: sp, open: true, shell: true });
      K.torus(0.04, 0.012, rimM, [0, 0.78, 0], { p: sp, rx: Math.PI / 2 });
      var potTip = K.group([0, 0.84, 0], { p: sp });
      K.tube([[-0.38, 0.88, 0], [-0.64, 0.84, 0], [-0.68, 0.45, 0], [-0.44, 0.25, 0]], 0.045, enM, { p: pot, seg: 30 });
      K.cyl(0.05, 0.05, 0.36, M.wood('#3e2616'), [-0.67, 0.62, 0], { p: pot, rz: 0.12 });
      /* hinged lid */
      var lidH = K.group([-0.33, 1.03, 0], { p: pot });
      K.lathe([[0.36, 0], [0.33, 0.05], [0.14, 0.12], [0.001, 0.13]], enM, [0.33, 0, 0], { p: lidH });
      K.ball(0.06, rimM, [0.33, 0.16, 0], { p: lidH, s: [1, 0.8, 1] });
      K.label('搪瓷咖啡壶|Enamel coffee pot', [FX - 0.25, 2.0, FZ], { to: 0 });
      /* the brew inside */
      var INNER = [[0.42, 0.03], [0.445, 0.09], [0.415, 0.55], [0.34, 0.94]];
      var lq = vessel(K, pot, INNER, '#9fc9e0');
      var bed = K.cyl(0.39, 0.42, 0.1, CM.grounds, [0, 0.08, 0], { p: pot });
      var crust = K.cyl(1, 1, 0.025, CM.grounds, [0, 0.6, 0], { p: pot, cast: false });
      K.bubbles([0, 0.05, 0], 0.34, 0.62, function (S2) { return S2.step === 0 ? clamp(S2.f * 1.6) : 0; }, { n: 50, p: pot });
      var LV = 0.68;
      var grP = K.particles(90, '#d9a066', 0.075, function (i, v, S2) {
        if (S2.step < 1 || (S2.step === 1 && S2.f < 0.48)) return false;
        var lv = Math.min(lq.s, 0.9), a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 1)), y;
        if (S2.step === 1) { var u = clamp((S2.f - 0.48 - rnd(i + 2) * 0.25) * 5); if (u <= 0) return false; y = H.lerp(lv + 0.35, lv - 0.02 - rnd(i + 3) * 0.12 * u, u); a += S2.t * 2 * clamp((S2.f - 0.78) * 5); }
        else if (S2.step === 2) { a += swirl * (0.6 + rnd(i + 4)); y = i % 2 ? lv - 0.015 - rnd(i + 3) * 0.05 : 0.1 + H.frac(rnd(i + 3) + S2.t * 0.05 * (rnd(i + 5) - 0.5)) * (lv - 0.15); }
        else {
          var y0 = i % 2 ? lv - 0.015 - rnd(i + 3) * 0.05 : 0.1 + rnd(i + 3) * (lv - 0.15);
          var sk = S2.step === 3 ? clamp((S2.f - 0.32) * (1.3 + rnd(i + 6) * 1.6)) : 1;
          if (rnd(i + 7) < m.gritK) sk *= 0.35;
          a += swirl * (0.6 + rnd(i + 4)) * (1 - sk * 0.7);
          y = H.lerp(y0, 0.12 + rnd(i + 8) * 0.06, sk); r *= 1 - sk * 0.1;
        }
        r *= INNER[1][0] * 0.88 * (y > 0.55 ? 0.85 : 1);
        v.set(Math.cos(a) * r, y, Math.sin(a) * r);
      }, { p: pot, o: 1 });
      grP.renderOrder = 3;
      /* cold water sinking (X-ray) */
      K.particles(36, '#7fd0ff', 0.06, function (i, v, S2) {
        if (S2.step !== 3 || S2.f < 0.2 || S2.f > 0.75 || !S2.xray) return false;
        var u = H.frac(S2.t * 0.7 + rnd(i)), a = rnd(i + 1) * 6.28, r = Math.sqrt(rnd(i + 2)) * 0.25 * (1 + u * 0.4);
        v.set(Math.cos(a) * r, LV - u * (LV - 0.15), Math.sin(a) * r);
      }, { p: pot, tex: 'drop', o: 0.95 });
      K.label('粗粉在浸泡|Coarse grounds steeping', [RX - 0.75, 1.65, RZ + 0.4], { xray: true, from: 2, to: 2 });
      K.label('粉渣沉底|Grounds settle', [RX + 0.6, 0.45, RZ + 0.45], { xray: true, from: 3, to: 3 });
      K.steam([RX, 1.5, RZ], function (S2) { return S2.step === 0 ? 0 : S2.step === 4 ? 0.15 : 0.3; }, { r: 0.12, h: 1.1, n: 16, size: 0.3, o: 0.4 });
      var spoutSteam = K.particles(24, '#ffffff', 0.3, function (i, v, S2) {
        if (S2.step !== 0 || S2.f < 0.35) return false;
        var u = H.frac(S2.t * (0.5 + rnd(i) * 0.3) + rnd(i + 1));
        potTip.getWorldPosition(v); v.x += u * 0.35 + Math.sin(S2.t * 2 + i) * 0.05 * u; v.y += u * 1.1; v.z += (rnd(i + 2) - 0.5) * 0.2 * u;
      }, { o: 0.45 });
      /* ----- coffee bag and spoon ----- */
      var bag = K.group([-1.25, 0, 1.4]); bag.rotation.y = 0.5;
      K.box(0.5, 0.62, 0.34, M.matte('#b48c5c'), [0, 0.31, 0], { p: bag, r: 0.04 });
      K.box(0.52, 0.14, 0.1, M.matte('#9c764a'), [0, 0.66, 0], { p: bag, r: 0.03, rx: 0.2 });
      K.text('咖啡 COFFEE', 0.42, 0.12, [0, 0.38, 0.172], { p: bag, color: '#3b2112' });
      var spoon = K.group([RX + 0.05, 1.75, RZ]);
      K.rod([0, 0, 0], [0.55, 0.22, 0], 0.018, M.steel(), { p: spoon });
      K.ball(0.09, M.steel(), [0, -0.01, 0], { p: spoon, s: [1, 0.4, 0.75] });
      K.ball(0.07, CM.grounds, [0, 0.02, 0], { p: spoon, s: [1, 0.5, 0.8] });
      K.particles(40, '#3b2112', 0.05, function (i, v, S2) {
        if (S2.step !== 1 || S2.f < 0.5 || S2.f > 0.72) return false;
        var u = H.frac(S2.t * 1.4 + rnd(i)); v.set(RX + (rnd(i + 1) - 0.5) * 0.14, 1.72 - u * 0.55, RZ + (rnd(i + 2) - 0.5) * 0.14);
      }, { o: 1 });
      var stick = K.group([RX, 1.2, RZ]);
      K.rod([0.1, -0.25, 0], [0.25, 0.75, 0.06], 0.02, M.wood('#9a6a3e'), { p: stick });
      /* ----- tin cup of cold water ----- */
      var TB = new T.Vector3(0.25, 0, 1.05), tin = K.group([TB.x, 0, TB.z]);
      K.lathe([[0.001, 0], [0.17, 0], [0.19, 0.03], [0.2, 0.3], [0.205, 0.32]], M.metal('#b9bdc2', { roughness: 0.4 }), null, { p: tin, shell: true });
      K.torus(0.2, 0.012, M.metal('#9aa0a6'), [0, 0.32, 0], { p: tin, rx: Math.PI / 2 });
      K.tube([[-0.19, 0.26, 0], [-0.32, 0.24, 0], [-0.32, 0.1, 0], [-0.19, 0.08, 0]], 0.02, M.metal('#9aa0a6'), { p: tin, seg: 20 });
      var tinTip = K.group([0.215, 0.32, 0], { p: tin });
      var tinW = vessel(K, tin, [[0.17, 0.02], [0.19, 0.3]], '#bfe6ff', { clear: 0.6 });
      var coldStream = C.pour(K, '#cdeeff'), coldTo = new T.Vector3(RX + 0.05, 1.05, RZ);
      K.label('冷水|Cold splash', tin, { from: 3, to: 3 });
      /* ----- tree stump, enamel mug, pocket watch timer ----- */
      var SX = 1.45, SZ = 1.0;
      K.cyl(0.42, 0.46, 0.5, barkM, [SX, 0.25, SZ]);
      K.cyl(0.4, 0.4, 0.02, M.wood('#d2a878'), [SX, 0.505, SZ], { cast: false });
      var mugM = new T.MeshPhysicalMaterial({ map: enamelTex('#f2efe8'), color: '#ffffff', roughness: 0.25, clearcoat: 0.8 });
      var mug = K.group([SX + 0.08, 0.51, SZ - 0.08]);
      K.lathe([[0.001, 0], [0.2, 0], [0.21, 0.02], [0.21, 0.42], [0.215, 0.43]], mugM, null, { p: mug, shell: true });
      K.torus(0.212, 0.014, rimM, [0, 0.43, 0], { p: mug, rx: Math.PI / 2 });
      K.torus(0.12, 0.025, mugM, [0.22, 0.24, 0], { p: mug, arc: Math.PI * 1.2, rz: -Math.PI * 0.6 });
      var mugL = vessel(K, mug, [[0.19, 0.02], [0.2, 0.41]], '#2a150a');
      var mugIn = new T.Vector3(SX + 0.08, 0.6, SZ - 0.08), potTgt = new T.Vector3(SX + 0.04, 1.12, SZ - 0.06);
      var pourS = C.pour(K, '#3a1d0d'); pourS.mat.opacity = 1; pourS.mat.transparent = false;
      var watch = K.group([0.88, 0.27, 1.5]); watch.rotation.set(-0.75, 0.35, 0); watch.scale.setScalar(0.8);
      K.cyl(0.26, 0.26, 0.06, M.brass(), [0, 0, 0], { p: watch, rx: Math.PI / 2 });
      K.torus(0.26, 0.02, M.brass(), [0, 0, 0.03], { p: watch });
      K.ball(0.045, M.brass(), [0, 0.3, 0], { p: watch });
      K.torus(0.06, 0.012, M.brass(), [0, 0.37, 0], { p: watch });
      K.rod([0, -0.2, -0.04], [0, -0.27, -0.22], 0.02, M.brass(), { p: watch });
      var mins = 0;
      K.screen(0.44, 0.44, function (x, W, Hh) {
        x.fillStyle = '#fbf6e8'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.49, 0, 7); x.fill();
        x.strokeStyle = '#3a2a1a'; x.lineWidth = W * 0.012;
        for (var k = 0; k < 12; k++) { var aa = k / 12 * Math.PI * 2; x.beginPath(); x.moveTo(W / 2 + Math.sin(aa) * W * 0.4, Hh / 2 - Math.cos(aa) * W * 0.4); x.lineTo(W / 2 + Math.sin(aa) * W * 0.46, Hh / 2 - Math.cos(aa) * W * 0.46); x.stroke(); }
        x.fillStyle = 'rgba(214,120,40,.55)'; x.beginPath(); x.moveTo(W / 2, Hh / 2); x.arc(W / 2, Hh / 2, W * 0.38, -Math.PI / 2, -Math.PI / 2 + (mins / 10) * Math.PI * 2); x.fill();
        x.fillStyle = '#2a1a0e'; x.font = '700 ' + W * 0.2 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(mmss(mins * 60), W / 2, Hh * 0.68);
        var ha = -Math.PI / 2 + (mins / 10) * Math.PI * 2; x.strokeStyle = '#2a1a0e'; x.lineWidth = W * 0.03;
        x.beginPath(); x.moveTo(W / 2, Hh / 2); x.lineTo(W / 2 + Math.cos(ha) * W * 0.34, Hh / 2 + Math.sin(ha) * W * 0.34); x.stroke();
      }, [0, 0, 0.032], { p: watch });
      K.label('计时|Timer', [0.55, 0.55, 1.6], { from: 2, to: 2 });
      /* microscope lens */
      C.micro(K, S, [1.3, 2.1, 0.4], 0.42, function (S2) { return S2.step === 2 && S2.f > 0.35; }, function (S2) { return clamp(m.E / 24) * clamp((S2.f - 0.35) / 0.6); });
      /* ----- animation ----- */
      var m = cowModel(4, S), fireK = 1, swirl = 0, onFire = new T.Vector3(FX, 0.45, FZ), onRock = new T.Vector3(RX, 0.31, RZ), base = new T.Vector3();
      var water = new T.Color('#9fc9e0'), brew = new T.Color(), tmp = new T.Color(), crustM = CM.grounds;
      K.on(function () {
        m = cowModel(S.v, S);
        fireK = S.step === 0 ? 1 : 0.7;
        var t = S.t;
        flames.forEach(function (fg, j) {
          var fl = 0.75 + 0.25 * Math.sin(t * (9 + j) + j * 2) + 0.12 * Math.sin(t * 23 + j);
          fg.scale.set(1 + 0.1 * Math.sin(t * 7 + j), fireK * fl * (j % 3 === 0 ? 1.35 : 1), 1 + 0.1 * Math.cos(t * 6 + j));
          fg.rotation.y = t * 0.5 + j;
        });
        var flick = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
        fireL.intensity = 2.0 * fireK * flick + 0.4;
        fireGlow.material.opacity = 0.55 * fireK * flick + 0.15;
        emberM.emissiveIntensity = 0.9 + 0.4 * Math.sin(t * 3);
        K.dim = 0.55;
        var xo = S.xray ? 0.38 : 1;
        if (lq.mat.opacity !== xo) [lq.mat, lq.topMat].forEach(function (mt) { mt.transparent = xo < 1; mt.opacity = xo; mt.depthWrite = xo >= 1; mt.needsUpdate = true; });
        /* pot: on the fire, lifted to the stone, tilted to pour */
        var mv = S.step === 0 ? 0 : S.step === 1 ? H.ease(S.f / 0.22) : 1;
        base.lerpVectors(onFire, onRock, mv); base.y += Math.sin(mv * Math.PI) * 0.6;
        var pk = S.step === 4 ? H.ease((S.f - 0.12) / 0.18) * (1 - H.ease((S.f - 0.9) / 0.1)) : 0;
        aimTip(pot, potTip, base, potTgt, [0, 0, -1.15], pk, [0, 0, 0]);
        /* lid open while adding coffee and the cold splash */
        var open = S.step === 1 ? H.ease((S.f - 0.28) / 0.12) : S.step === 2 ? 1 - H.ease((S.f - 0.05) / 0.1) : S.step === 3 ? H.ease(S.f / 0.08) * (1 - H.ease((S.f - 0.62) / 0.1)) : 0;
        lidH.rotation.z = open * 1.9;
        spoon.visible = S.step === 1 && S.f > 0.4 && S.f < 0.76; spoon.rotation.z = -clamp((S.f - 0.5) / 0.15) * 1.3;
        stick.visible = S.step === 1 && S.f > 0.78 && S.f < 0.98; stick.rotation.y += S.dt * 5;
        /* steeping progress and colour */
        var prog = S.step < 1 ? 0 : S.step === 1 ? clamp((S.f - 0.55) / 0.45) * 0.1 : S.step === 2 ? 0.1 + S.f * 0.9 : 1;
        mins = S.step === 2 ? S.f * m.min : S.step > 2 ? m.min + (S.step === 3 ? S.f : 1) : 0;
        swirl += S.dt * (S.step === 2 ? 0.9 : S.step === 3 ? 0.9 * clamp(1 - S.f * 1.5) : S.step === 1 && S.f > 0.78 ? 2.5 : 0);
        C.brewColor(brew, clamp(0.35 + prog * 0.55 * clamp(m.E / 20)), m.E * prog + 18 * (1 - prog));
        tmp.copy(water).lerp(brew, S.step === 1 ? clamp((S.f - 0.55) / 0.4) * 0.6 : S.step > 1 ? 1 : 0);
        lq.mat.color.copy(tmp); lq.topMat.color.copy(tmp);
        /* level: full, a little more after the cold splash, falls as it pours */
        var splash = S.step === 3 ? clamp((S.f - 0.18) / 0.3) * 0.05 : S.step > 3 ? 0.05 : 0;
        var pourU = S.step === 4 ? clamp((S.f - 0.32) / 0.5) : 0;
        if (S.step === 4 && pk > 0.98) { pot.updateMatrixWorld(true); potTip.getWorldPosition(_w); lq.set(_w.y - 0.02 - pourU * 0.32, true); }
        else lq.set(LV + splash);
        crust.visible = (S.step === 1 && S.f > 0.6) || S.step === 2 || (S.step === 3 && S.f < 0.55);
        var cr = S.step === 3 ? 1 - clamp((S.f - 0.25) / 0.3) : 1;
        crust.position.y = Math.min(lq.s, 0.9) - 0.005; var rr = lq.rad(crust.position.y) * 0.96 * (0.5 + 0.5 * cr);
        crust.scale.set(rr, 1, rr);
        bed.visible = S.step >= 3; bed.scale.y = S.step === 3 ? Math.max(0.05, clamp((S.f - 0.35) / 0.5)) : 1;
        /* the cold splash from the tin cup */
        var tk = S.step === 3 ? H.ease((S.f - 0.02) / 0.15) * (1 - H.ease((S.f - 0.5) / 0.15)) : 0;
        aimTip(tin, tinTip, TB, coldTo.set(RX + 0.1, 1.38, RZ + 0.05), [0, Math.PI, -1.3], tk, [0, 0, 0]);
        var cu = S.step === 3 ? clamp((S.f - 0.18) / 0.3) : S.step > 3 ? 1 : 0;
        if (tk > 0.98) { tin.updateMatrixWorld(true); tinTip.getWorldPosition(_w); tinW.set(_w.y + 0.02 - cu * 0.3, true); } else tinW.set(0.2 * (1 - cu) + 0.02);
        coldStream.set(tinTip, _off.set(RX + 0.06, 1.0, RZ), tk > 0.98 && cu > 0 && cu < 1 ? 1 : 0, 0.03);
        /* pouring into the mug */
        mugL.set(0.02 + pourU * 0.34); mugL.mat.color.copy(tmp); mugL.topMat.color.copy(tmp).offsetHSL(0, 0, 0.04);
        mugIn.y = 0.51 + 0.02 + pourU * 0.34;
        pourS.set(potTip, mugIn, S.step === 4 && pk > 0.98 && pourU > 0 && pourU < 1 ? 1 : 0, 0.028); pourS.mat.color.copy(tmp);
      });
    }
  });

  /* ================= CAPSULE / POD MACHINE (generic) ================= */
  var CUPML = [25, 40, 110];
  var CUPN = ['短杯（约 25 ml）|Short (about 25 ml)', '浓缩（约 40 ml）|Espresso (about 40 ml)', '长杯（约 110 ml）|Long (about 110 ml)'];
  function capModel(v) {
    var i = clamp(Math.round(v), 1, 3) - 1, ml = CUPML[i], time = 12 + ml * 0.4;
    var E = C.ext(Math.pow(ml / 40, 0.4));
    return { i: i, ml: ml, time: time, E: E, tds: C.tds(E, 5.5, ml),
      taste: ['浓、厚、甜感明显、偏亮|Strong, syrupy, sweet and bright', '平衡、有 crema|Balanced, with crema', '更淡、更大杯，略苦一些|Lighter and longer, a little more bitter'][i] };
  }
  /* one generic capsule, foil side down at y = 0 */
  var CAPPROF = [[0.27, 0], [0.275, 0.018], [0.236, 0.03], [0.222, 0.07], [0.152, 0.29], [0.12, 0.31], [0.001, 0.315]];
  function capsule(K, mat, foil, pos, o) {
    o = o || {};
    var g = K.group(pos, o.p ? { p: o.p } : {});
    K.lathe(CAPPROF, mat, null, { p: g, seg: 32, shell: !!o.shell });
    K.cyl(0.27, 0.27, 0.006, foil, [0, 0.003, 0], { p: g, seg: 32 });
    return g;
  }
  H.item({
    id: 'capsule', room: 'brew', e: '💊', n: '胶囊咖啡机|Capsule (pod) coffee machine',
    what: '把一颗密封的胶囊放进机器，合上把手，按一个键：机器把水加热，用水泵把高压热水打进胶囊，咖啡就流进杯子。每颗胶囊里约 5–6 g 磨好的咖啡，一杯一颗，又快又稳定。|Drop a sealed capsule into the machine, close the lever and press a button: the machine heats water and a pump forces it, hot and under pressure, through the capsule, and coffee flows into the cup. Each capsule holds about 5–6 g of ground coffee, one per cup, quick and consistent.',
    how: '合上把手时，几根小针刺穿胶囊的顶部。按下按键后，水泵把水箱的水打过加热块，几秒钟加热到约 90 °C，再从小孔注入胶囊。胶囊里的压力慢慢升高，底部的铝箔被压到一块带小凸点的板上，到一定压力时被戳出很多小裂口，咖啡从裂口流出，经出口流进杯子。按“短杯”或“长杯”只是改变流过的水量：同一颗胶囊，水越多，咖啡越淡、越大杯，萃取也越多、略苦。|When the lever closes, small needles pierce the top of the capsule. Press the button and the pump pushes water from the tank through a heater block, which heats it to about 90 °C in seconds, and injects it into the capsule. Pressure builds inside until the foil at the bottom is pressed onto a plate of small bumps and tears in many tiny places; coffee flows out through the tears and the spout into the cup. The short or long button only changes how much water flows: with the same capsule, more water means a bigger, lighter cup with more extraction and a little more bitterness.',
    nums: [['每颗粉量|Coffee per capsule', '约 5–6 g|about 5–6 g'], ['杯量|Cup size', '短约 25 ml，浓缩约 40 ml，长约 110 ml|short about 25 ml, espresso about 40 ml, long about 110 ml'], ['水温|Water', '约 88–92 °C|about 88–92 °C'], ['压力|Pressure', '水泵常标约 15–19 bar，胶囊里实际低一些|Pumps are often rated about 15–19 bar; it is lower inside the capsule'], ['时间|Time', '约 20–60 秒|about 20–60 s']],
    gear: '胶囊咖啡机、适配这台机器的胶囊、新鲜冷水、杯子、装用过胶囊的回收袋或盒|Capsule machine, capsules made for that machine, fresh cold water, a cup, a bag or box to collect used capsules for recycling',
    method: [
      '水箱装新鲜冷水，开机，等指示灯不再闪（通常不到 1 分钟）。|Fill the tank with fresh cold water, switch on and wait until the light stops blinking (usually under a minute).',
      '杯子放在出口下面的托盘上。|Put a cup on the tray under the spout.',
      '抬起把手，放进一颗胶囊，用力把把手压到底合上。|Lift the lever, drop in a capsule and press the lever firmly all the way closed.',
      '按短杯或长杯键，机器到量会自己停。|Press the short or long button; the machine stops by itself at the right amount.',
      '抬起把手，用过的胶囊掉进内部的收集盒；收集盒要常常倒空。|Lift the lever so the used capsule drops into the container inside; empty it often.',
      '用过的铝或塑料胶囊尽量回收（按当地规定，或交到回收点），机器每隔几个月除一次水垢。|Recycle used aluminium or plastic capsules where possible (follow local rules or use a collection point), and descale the machine every few months.'
    ],
    fixes: [
      ['咖啡太淡、像水|Weak and watery', '用短杯键，或换更浓的胶囊；一颗胶囊不要冲两次。|Use the short button or a stronger capsule; never brew one capsule twice.'],
      ['流得很慢、只有几滴|Very slow, only drips', '可能有水垢或水箱空了：加水并按说明除垢。|There may be scale or the tank is empty: refill and descale as the manual says.'],
      ['咖啡不够热|Not hot enough', '先空打一杯热水预热机器和杯子。|Run a cup of plain hot water first to warm the machine and the cup.'],
      ['漏水或没刺穿|Leaks or the capsule is not pierced', '把手要完全压下；只用适配这台机器的胶囊。|Close the lever fully, and use only capsules made for that machine.']
    ],
    year: 1976, place: ['瑞士沃韦|Vevey, Switzerland', 46.46, 6.84],
    hist: '一般认为，最早的一批密封咖啡胶囊系统之一在 1976 年于瑞士申请了专利，到 1980 年代末、1990 年代才慢慢进入家庭。今天有很多不同的胶囊系统，大小和形状各不相同，彼此不一定通用。|One of the first sealed espresso capsule systems is generally said to have been patented in Switzerland in 1976, and capsule machines reached homes from the late 1980s and 1990s. Today there are many capsule systems of different sizes and shapes, and they are often not interchangeable.',
    facts: ['很多胶囊是铝或塑料做的。用过的胶囊请尽量回收：有些地方有专门的回收点或寄回计划；也可以按当地规定处理。|Many capsules are made of aluminium or plastic. Please recycle used capsules where possible: some places have collection points or send-back schemes, or follow your local rules.', '铝可以一再回收，回收铝比从矿石炼铝省很多能源。|Aluminium can be recycled again and again, and recycling it saves a lot of energy compared with making new aluminium from ore.', '密封的胶囊把咖啡和空气隔开，所以粉能保持新鲜一段时间。|The sealed capsule keeps air away from the coffee, so the grounds stay fresh for a while.'],
    safety: '冲煮时不要抬起把手：里面是有压力的热水。出口和刚用过的胶囊都很烫，会滴热咖啡。用完记得倒空收集盒，定期除垢。小朋友不宜喝咖啡。|Never lift the lever while it is brewing: there is hot water under pressure inside. The spout and a just-used capsule are hot and can drip hot coffee. Empty the container after use and descale regularly. Coffee is not for young children.',
    quiz: [
      ['胶囊底部的铝箔是怎么打开的？|How does the foil at the bottom of the capsule open?', ['用手撕开|You peel it off', '压力把它压到带凸点的板上，戳出小裂口|Pressure pushes it onto a plate of bumps, which tears it', '机器用刀切开|The machine cuts it with a knife'], 1, '压力够了，铝箔就在很多小凸点上裂开。|Once the pressure is high enough, the foil tears on the many small bumps.'],
      ['同一颗胶囊按“长杯”，咖啡会怎样？|Same capsule, long button: what happens?', ['更浓|Stronger', '更淡、更大杯、略苦|Lighter, bigger and a little more bitter', '完全一样|Exactly the same'], 1, '水更多，咖啡被稀释，萃取也更多。|More water dilutes the coffee and extracts more from it.'],
      ['用过的铝胶囊最好怎么处理？|What is best to do with used aluminium capsules?', ['尽量回收|Recycle them where possible', '再冲一次|Brew them again', '埋在花园里|Bury them in the garden'], 0, '铝可以一再回收。|Aluminium can be recycled again and again.']
    ],
    wiki: ['Coffee capsule', '咖啡胶囊'], media: 'coffee capsule machine',
    ctrl: { n: '杯量|Cup size', min: 1, max: 3, step: 1, val: 2, names: CUPN },
    out: function (v) {
      var m = capModel(v);
      return [['水量|Water', '约 ' + m.ml + ' ml|about ' + m.ml + ' ml'], ['时间|Time', '约 ' + Math.round(m.time) + ' 秒|about ' + Math.round(m.time) + ' s'], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds)], ['味道|Taste', m.taste]];
    },
    chain: ['放入胶囊|Insert capsule', '加热、加压|Heat and pump', '注水、铝箔破开|Water in, foil bursts', '流进杯子|Into the cup', '回收胶囊|Recycle the capsule'],
    view: { cam: [3.0, 2.6, 5.4], at: [0, 1.25, 0.15] }, powerAt: 1,
    steps: [
      { c: '抬起把手，放进一颗胶囊（铝箔朝下），把把手压到底合上：几根小针刺穿胶囊顶部。|Lift the lever, drop in a capsule (foil side down) and press the lever all the way closed: small needles pierce the top of the capsule.', chain: 0, cam: [2.2, 3.0, 4.4], at: [0.35, 1.68, 0.2], d: 9 },
      { c: '按下杯量键。X 光：水泵把水箱的冷水打过加热块，几秒钟加热到约 90 °C，再送到胶囊上方。|Press the cup button. X-ray: the pump pushes cold water from the tank through the heater block, which heats it to about 90 °C in seconds, up to the capsule.', chain: 1, xray: true, cam: [3.2, 2.5, 3.9], at: [0, 1.2, -0.4], d: 8 },
      { c: 'X 光看胶囊里面：热水从刺孔注入，浸湿咖啡粉，压力升高，底部的铝箔被压到带凸点的板上，最后裂开很多小口。|X-ray inside the capsule: hot water enters through the pierced holes and soaks the coffee, pressure rises, and the foil is pushed onto the plate of bumps until it tears in many tiny places.', chain: 2, xray: true, cam: [0.8, 1.62, 1.8], at: [0, 1.66, 0.2], d: 9 },
      { c: '咖啡从小裂口流出，经出口流进杯子，上面有一层 crema。滑杆选短杯或长杯：水越多，越淡、越大杯。放大镜：' + C.key.split('|')[0] + '。|Coffee flows out through the tiny tears and the spout into the cup, with crema on top. The slider picks short or long: more water, lighter and bigger. Lens: ' + C.key.split('|')[1] + '.', chain: 3, cam: [2.2, 2.0, 3.9], at: [-0.15, 1.05, 0.25], d: 9 },
      { c: '抬起把手，用过的胶囊掉进内部的收集盒（X 光）。铝或塑料胶囊请尽量回收：倒空收集盒，按当地规定回收或交到回收点。|Lift the lever and the used capsule drops into the container inside (X-ray). Please recycle aluminium or plastic capsules where possible: empty the container and follow local rules or use a collection point.', chain: 4, xray: true, cam: [3.0, 2.5, 5.0], at: [-0.1, 1.1, 0.15], d: 9 }
    ],
    sound: 'pump', loud: function (S) { return S.step === 1 ? 0.5 : S.step === 2 ? 0.8 : S.step === 3 ? 0.65 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#cfc6b8', tile: '#eef0f2' });
      var bodyM = M.plastic('#3b3f46'), steel = M.steel(), dark = M.black(), chrome = M.chrome();
      var capM = M.metal('#b5482f', { roughness: 0.32 }), foilM = M.metal('#d9dce0', { roughness: 0.25 });
      var mach = K.group([0, 0, -0.35]);
      /* ----- body ----- */
      K.box(1.42, 0.16, 2.62, dark, [0, 0.08, -0.2], { p: mach, r: 0.06 });
      K.box(1.3, 2.0, 1.2, bodyM, [0, 1.16, -0.4], { p: mach, r: 0.16, shell: true });
      K.box(1.18, 0.72, 0.95, bodyM, [0, 1.84, 0.55], { p: mach, r: 0.2, shell: true });
      K.box(0.98, 0.46, 0.04, steel, [0, 1.86, 1.02], { p: mach, r: 0.02, shell: true });
      K.box(1.32, 0.06, 1.22, steel, [0, 0.5, -0.4], { p: mach, r: 0.02, shell: true });
      /* the lever (hinged at the back of the head) */
      var lev = K.group([0, 2.2, 0.1], { p: mach });
      K.box(1.06, 0.09, 0.96, steel, [0, 0.045, 0.47], { p: lev, r: 0.04 });
      K.box(0.56, 0.12, 0.09, dark, [0, 0.03, 0.96], { p: lev, r: 0.04 });
      K.cyl(0.05, 0.05, 1.1, chrome, [0, 0, 0], { p: lev, rz: Math.PI / 2 });
      K.cyl(0.3, 0.3, 0.012, dark, [0, 2.205, 0.55], { p: mach });
      /* buttons: small cup and tall cup, lit while brewing */
      var btnLit = [0, 0];
      [0, 1].forEach(function (b) {
        K.cyl(0.1, 0.1, 0.04, dark, [-0.2 + b * 0.4, 1.86, 1.045], { p: mach, rx: Math.PI / 2, shell: true });
        K.screen(0.15, 0.15, function (x, W, Hh) {
          var lit = btnLit[b];
          x.fillStyle = '#16181c'; x.fillRect(0, 0, W, Hh);
          x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.47, 0, 7); x.fill();
          x.strokeStyle = lit ? '#ffd27a' : '#8a8f98'; x.lineWidth = W * 0.06;
          var h = b ? 0.42 : 0.24, w = b ? 0.3 : 0.34;
          x.beginPath(); x.moveTo(W * (0.5 - w / 2), Hh * (0.36 + (0.42 - h) / 2)); x.lineTo(W * (0.5 - w / 2 + 0.04), Hh * (0.36 + (0.42 - h) / 2 + h)); x.lineTo(W * (0.5 + w / 2 - 0.04), Hh * (0.36 + (0.42 - h) / 2 + h)); x.lineTo(W * (0.5 + w / 2), Hh * (0.36 + (0.42 - h) / 2)); x.stroke();
          x.beginPath(); x.arc(W * (0.5 + w / 2 + 0.06), Hh * 0.6, W * 0.07, -1.4, 1.4); x.stroke();
          x.strokeStyle = lit ? 'rgba(255,190,90,.9)' : 'rgba(255,255,255,.15)'; x.lineWidth = W * 0.05; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.45, 0, 7); x.stroke();
        }, [-0.2 + b * 0.4, 1.86, 1.07], { p: mach, shell: true });
      });
      var power = K.led([0.43, 2.1, 1.04], '#46d17c', 0.03, { p: mach });
      /* spout and drip tray */
      K.cyl(0.09, 0.07, 0.1, chrome, [0, 1.45, 0.55], { p: mach });
      K.cyl(0.035, 0.035, 0.05, dark, [0, 1.38, 0.55], { p: mach });
      K.box(1.12, 0.12, 0.9, dark, [0, 0.24, 0.66], { p: mach, r: 0.04 });
      for (var sl = 0; sl < 8; sl++) K.box(0.96, 0.02, 0.035, steel, [0, 0.305, 0.3 + sl * 0.1], { p: mach, r: 0 });
      /* water tank at the back */
      K.box(1.05, 1.55, 0.42, M.glass('#dff1ff', 0.28), [0, 1.0, -1.25], { p: mach, r: 0.06 });
      K.box(1.09, 0.07, 0.46, dark, [0, 1.8, -1.25], { p: mach, r: 0.03 });
      var tankW = K.box(0.97, 1, 0.34, M.water(0.5), [0, 0.25, -1.25], { p: mach, r: 0.01 });
      K.label('水箱|Water tank', [0, 1.95, -1.35], { from: 1, to: 1 });
      /* ----- X-ray internals ----- */
      var pipeM = M.matte('#e9e3d6');
      var pumpG = K.group([0.32, 0.42, -0.65], { p: mach });
      K.cyl(0.11, 0.11, 0.46, M.metal('#8d939b'), [0, 0, 0], { p: pumpG, rx: Math.PI / 2 });
      K.coil([0, 0, 0], 0.13, 0.3, 9, 0.016, M.copper(), { p: pumpG, axis: 'z' });
      var piston = K.cyl(0.05, 0.05, 0.22, chrome, [0, 0, 0.25], { p: pumpG, rx: Math.PI / 2 });
      var heatG = K.group([-0.32, 1.12, -0.5], { p: mach });
      K.box(0.46, 0.36, 0.42, M.metal('#b9bdc3', { roughness: 0.5 }), [0, 0, 0], { p: heatG, r: 0.04 });
      var elem = K.element([-0.32, 1.31, -0.5], 0.36, 0.3, 6, 0.022, { p: mach });
      var chamber = K.group([0, 0, 0.55], { p: mach });
      K.cyl(0.31, 0.31, 0.44, M.metal('#7c828a'), [0, 1.8, 0], { p: chamber, open: true, seg: 32, shell: true });
      K.cyl(0.29, 0.29, 0.03, steel, [0, 1.585, 0], { p: chamber, seg: 32, shell: true });
      for (var px = -2; px <= 2; px++) for (var pz = -2; pz <= 2; pz++) if (px * px + pz * pz <= 5) K.cyl(0.001, 0.028, 0.045, steel, [px * 0.095, 1.62, pz * 0.095], { p: chamber, seg: 8 });
      var blades = K.group([0, 2.0, 0], { p: chamber });
      K.cyl(0.16, 0.16, 0.03, steel, [0, 0.03, 0], { p: blades, seg: 24 });
      for (var bl = 0; bl < 3; bl++) K.cyl(0.024, 0.001, 0.09, chrome, [Math.cos(bl * 2.09) * 0.06, -0.03, Math.sin(bl * 2.09) * 0.06], { p: blades, seg: 8 });
      var p1 = [[0.3, 0.25, -1.1], [0.32, 0.3, -0.95], [0.32, 0.42, -0.9]];
      var p2 = [[0.32, 0.42, -0.4], [0.2, 0.6, -0.3], [-0.1, 0.8, -0.4], [-0.32, 0.94, -0.5]];
      var p3 = [[-0.32, 1.3, -0.3], [-0.25, 1.9, -0.1], [-0.05, 2.15, 0.3], [0, 2.1, 0.55]];
      [p1, p2, p3].forEach(function (pp) { K.tube(pp, 0.03, pipeM, { p: mach }); });
      K.flow(p1.concat(p2.slice(0)), { p: mach, color: '#3aa0ff', size: 0.12, when: function (S2) { return S2.step >= 1 && S2.step <= 3 && pumping; } });
      K.flow(p3, { p: mach, color: '#ff7a2a', size: 0.12, when: function (S2) { return S2.step >= 1 && S2.step <= 3 && pumping; } });
      K.label('水泵|Pump', [0.75, 0.55, 0.0], { xray: true, from: 1, to: 1 });
      K.label('加热块 约 90 °C|Heater block, about 90 °C', [-0.55, 1.55, 0.0], { xray: true, from: 1, to: 1 });
      /* used-capsule container inside the base */
      var bin = K.group([0, 0.17, -0.2], { p: mach });
      K.box(1.0, 0.04, 0.7, M.plastic('#5a5f68'), [0, 0.02, 0], { p: bin, r: 0.01 });
      [-1, 1].forEach(function (s2) { K.box(1.0, 0.36, 0.04, M.plastic('#5a5f68'), [0, 0.18, s2 * 0.33], { p: bin, r: 0.01 }); K.box(0.04, 0.36, 0.7, M.plastic('#5a5f68'), [s2 * 0.48, 0.18, 0], { p: bin, r: 0.01 }); });
      [[-0.25, 0.04, 0.1, 1.4], [0.28, 0.04, -0.08, -1.2]].forEach(function (q) { var u = capsule(K, capM, foilM, [q[0], q[1] + 0.13, q[2]], { p: bin }); u.rotation.set(q[3], 0.3, 0.2); u.scale.setScalar(0.9); });
      K.tube([[0, 1.5, 0.3], [0, 1.0, 0.0], [0, 0.6, -0.15]], 0.012, M.plastic('#5a5f68'), { p: mach, shell: true });
      K.label('收集盒|Used-capsule container', [0.75, 0.6, 0.3], { xray: true, from: 4 });
      /* ----- the capsule ----- */
      var cap = K.group(null);
      K.lathe(CAPPROF, capM, null, { p: cap, seg: 36, shell: true });
      K.torus(0.27, 0.008, capM, [0, 0.018, 0], { p: cap, rx: Math.PI / 2 });
      var groundsM = new T.MeshStandardMaterial({ map: CM.grounds.map, color: '#c9a27a', roughness: 0.95 });
      K.lathe([[0.235, 0.012], [0.215, 0.07], [0.165, 0.22], [0.001, 0.225]], groundsM, null, { p: cap, seg: 32 });
      var foilFlat = K.cyl(0.27, 0.27, 0.006, foilM, [0, 0.003, 0], { p: cap, seg: 36 });
      var bulge = K.dome(0.25, foilM, [0, 0.006, 0], { p: cap, rx: Math.PI });
      var tears = K.group(null, { p: bulge });
      for (var tx = -2; tx <= 2; tx++) for (var tz = -2; tz <= 2; tz++) if (tx * tx + tz * tz <= 5) K.box(0.05, 0.02, 0.012, dark, [tx * 0.095, 0.17, tz * 0.095], { p: tears, r: 0, ry: rnd(tx * 7 + tz) * 3 });
      var capW = vessel(K, cap, [[0.235, 0.012], [0.215, 0.07], [0.145, 0.29]], '#8fd0ff', { clear: 0.55 });
      var holes = [];
      for (var hl = 0; hl < 3; hl++) holes.push(K.cyl(0.018, 0.018, 0.01, dark, [Math.cos(hl * 2.09) * 0.06, 0.317, Math.sin(hl * 2.09) * 0.06], { p: cap, seg: 10 }));
      K.label('胶囊|Capsule', cap, { to: 0 });
      K.label('铝箔裂开|Foil tears open', [0.55, 1.42, 0.45], { xray: true, from: 2, to: 2 });
      /* water jets in and pressure arrows (X-ray) */
      K.particles(40, '#ff9a4a', 0.07, function (i, v, S2) {
        if (S2.step !== 2 || S2.f > 0.85) return false;
        var u = H.frac(S2.t * 1.6 + rnd(i)), a = (i % 3) * 2.09, r = 0.06 + u * 0.04 * (rnd(i + 1) - 0.5);
        v.set(Math.cos(a) * r, 0.3 - u * Math.max(0.05, 0.3 - capW.s * 0.6), Math.sin(a) * r);
      }, { p: cap, tex: 'drop', o: 1 });
      var arrows = K.group([0, 0.12, 0], { p: cap });
      for (var ar = 0; ar < 4; ar++) K.arrow([(ar - 1.5) * 0.1, 0.14, 0.12], [(ar - 1.5) * 0.1, -0.08, 0.12], '#ff5a2a', 0.016, { p: arrows });
      K.onlyXray(arrows);
      /* coffee leaving the foil, down to the spout (X-ray) */
      K.particles(30, '#5a3018', 0.05, function (i, v, S2) {
        if (!((S2.step === 2 && S2.f > 0.85) || (S2.step === 3 && flowK > 0))) return false;
        var u = H.frac(S2.t * 2 + rnd(i)), a = rnd(i + 1) * 6.28, r = 0.2 * (1 - u) * Math.sqrt(rnd(i + 2));
        v.set(Math.cos(a) * r, 1.55 - u * 0.13, 0.2 + Math.sin(a) * r);
      }, { o: 1 });
      /* ----- dish of capsules, recycling box ----- */
      var dish = K.group([1.2, 0, -0.45]);
      K.lathe([[0.001, 0], [0.4, 0.005], [0.48, 0.06], [0.5, 0.08]], M.ceramic('#e9e4dc'), null, { p: dish });
      [[-0.18, 0.1, 1.45, 0.4, '#2f6a8a'], [0.17, -0.12, 1.5, -0.6, '#7a6a2e']].forEach(function (q) {
        var e2 = capsule(K, M.metal(q[4], { roughness: 0.32 }), foilM, [q[0], 0.13, q[1]], { p: dish }); e2.rotation.set(q[2], q[3], 0);
      });
      var rec = K.group([-1.45, 0, 0.75]);
      var recM = M.plastic('#2f8f5b');
      K.box(0.72, 0.05, 0.6, recM, [0, 0.025, 0], { p: rec, r: 0.02 });
      [-1, 1].forEach(function (s2) { K.box(0.72, 0.62, 0.04, recM, [0, 0.31, s2 * 0.28], { p: rec, r: 0.015 }); K.box(0.04, 0.62, 0.6, recM, [s2 * 0.34, 0.31, 0], { p: rec, r: 0.015 }); });
      K.text('回收 RECYCLE', 0.62, 0.14, [0, 0.42, 0.305], { p: rec, color: '#ffffff' });
      K.screen(0.16, 0.16, function (x, W, Hh) {
        x.fillStyle = '#2f8f5b'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#fff'; x.lineWidth = W * 0.08; x.lineJoin = 'round';
        for (var k = 0; k < 3; k++) { var a0 = k * 2.09 - 1.57, a1 = a0 + 1.6; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.3, a0, a1); x.stroke();
          var ex = W / 2 + Math.cos(a1) * W * 0.3, ey = Hh / 2 + Math.sin(a1) * W * 0.3; x.beginPath(); x.moveTo(ex + Math.cos(a1 - 0.9) * W * 0.12, ey + Math.sin(a1 - 0.9) * W * 0.12); x.lineTo(ex, ey); x.lineTo(ex + Math.cos(a1 - 2.4) * W * 0.12, ey + Math.sin(a1 - 2.4) * W * 0.12); x.stroke(); }
      }, [0, 0.2, 0.305], { p: rec });
      for (var rc = 0; rc < 4; rc++) { var rcg = capsule(K, M.metal(['#b5482f', '#2f6a8a', '#7a6a2e', '#6b3a7a'][rc], { roughness: 0.32 }), foilM, [(rc % 2 - 0.5) * 0.3, 0.5 + (rc >> 1) * 0.06, ((rc >> 1) - 0.5) * 0.22], { p: rec }); rcg.rotation.set(1 + rc, rc * 1.3, 0.5); rcg.scale.setScalar(0.85); }
      K.label('请回收用过的胶囊|Recycle used capsules', [-1.45, 0.95, 0.95], { from: 4 });
      /* ----- cups: small and tall ----- */
      var cupS = C.cup(K, [0, 0.31, 0.2], 0.26, 0.36, { saucer: false });
      var cupL = C.cup(K, [0, 0.31, 0.2], 0.33, 0.62, { saucer: false });
      [cupS, cupL].forEach(function (c) { c.mat.color.set('#2a150a'); c.topMat.color.set('#c8894a'); c.topMat.roughness = 0.55; c.topMat.clearcoat = 0.15; });
      var stream = C.pour(K, '#3a1d0d'); stream.mat.opacity = 0.95;
      var spoutTip = new T.Vector3(0, 1.36, 0.2), cupIn = new T.Vector3(0, 0.4, 0.2);
      K.label('crema 油脂|Crema', [0.55, 0.95, 0.45], { from: 3, to: 3 });
      /* steam from the cup */
      K.steam([0, 0.75, 0.2], function (S2) { return S2.step >= 3 ? 0.35 : 0; }, { r: 0.1, h: 0.9, n: 16, size: 0.22, o: 0.35 });
      C.micro(K, S, [-0.62, 1.85, 1.1], 0.36, function (S2) { return S2.step === 3 && S2.f > 0.2; }, function (S2) { return clamp(m.E / 24) * clamp((S2.f - 0.2) / 0.6); });
      /* ----- animation ----- */
      var m = capModel(2), pumping = false, flowK = 0, hot = 0, tankLv = 1;
      var dishP = new T.Vector3(1.2, 0.12, -0.45), slotP = new T.Vector3(0, 2.75, 0.2), inP = new T.Vector3(0, 1.62, 0.2);
      var binA = new T.Vector3(0, 1.1, 0.0), binB = new T.Vector3(0, 0.36, -0.5), wet = new T.Color('#3a1d0d'), dry = new T.Color('#c9a27a'), col = new T.Color(), crem = new T.Color();
      K.on(function () {
        m = capModel(S.v);
        var cup = m.i === 2 ? cupL : cupS;
        cupS.g.visible = m.i < 2; cupL.g.visible = m.i === 2;
        /* lever */
        var lv = S.step === 0 ? H.ease(S.f / 0.14) * (1 - H.ease((S.f - 0.64) / 0.16)) : S.step === 4 ? H.ease(S.f / 0.16) * (1 - H.ease((S.f - 0.78) / 0.14)) : 0;
        lev.rotation.x = -lv * 1.15;
        blades.position.y = 2.0 + lv * 0.25;
        /* capsule path */
        if (S.step === 0) {
          var a = H.ease((S.f - 0.14) / 0.34), d = H.ease((S.f - 0.5) / 0.12);
          cap.position.lerpVectors(dishP, slotP, a); cap.position.y += Math.sin(a * Math.PI) * 0.5;
          if (d > 0) cap.position.lerpVectors(slotP, inP, d);
          cap.rotation.set(0, a * 1.5, 0);
        } else if (S.step < 4) { cap.position.copy(inP); cap.rotation.set(0, 1.5, 0); }
        else {
          var fall = H.ease((S.f - 0.16) / 0.3);
          if (fall < 0.5) cap.position.lerpVectors(inP, binA, fall * 2); else cap.position.lerpVectors(binA, binB, fall * 2 - 1);
          cap.rotation.set(-fall * 1.6, 1.5, fall * 0.4);
        }
        var pierced = S.step > 0 || S.f > 0.75;
        holes.forEach(function (h) { h.visible = pierced; });
        /* water, heat, pump */
        pumping = S.on && (S.step === 1 || S.step === 2 || (S.step === 3 && flowK > 0 && flowK < 1));
        btnLit[0] = pumping && m.i < 2; btnLit[1] = pumping && m.i === 2;
        power.set(S.on);
        hot += ((S.on && S.step <= 3 ? 1 : 0) - hot) * Math.min(1, S.dt * 2.5);
        K.heat(elem, hot * (pumping ? 1 : 0.5));
        piston.position.z = 0.25 + (pumping ? Math.sin(S.t * 60) * 0.03 : 0);
        /* inside the capsule */
        var fill = S.step < 2 ? 0 : S.step === 2 ? clamp(S.f / 0.45) : S.step === 3 ? 1 : 0.6;
        capW.set(fill > 0.01 ? 0.012 + fill * 0.27 : 0);
        col.copy(dry).lerp(wet, S.step < 2 ? 0 : S.step === 2 ? clamp(S.f / 0.5) : 1);
        groundsM.color.copy(col);
        C.brewColor(capW.mat.color.set('#8fd0ff'), 0.6, null); capW.mat.color.lerp(col.set('#8fd0ff'), S.step === 2 ? clamp(1 - S.f * 2) : 0); capW.topMat.color.copy(capW.mat.color);
        var press = S.step === 2 ? clamp((S.f - 0.3) / 0.52) : S.step > 2 ? 1 : 0;
        var burst = S.step > 2 || (S.step === 2 && S.f > 0.82);
        foilFlat.visible = press < 0.02;
        bulge.visible = press >= 0.02; bulge.scale.set(1.05, 0.04 + press * 0.22 - (burst ? 0.08 : 0), 1.05);
        tears.visible = burst;
        arrows.visible = S.step === 2 && S.f > 0.25 && !burst;
        arrows.children.forEach(function (o, j) { o.position.y = -H.frac(S.t * 0.8 + j * 0.25) * 0.08; });
        /* coffee into the cup */
        var dur = 0.3 + 0.55 * m.ml / 110;
        flowK = S.step === 3 ? clamp(S.f / dur) : S.step > 3 ? 1 : 0;
        var flowing = S.step === 3 && flowK > 0.02 && flowK < 1;
        var lvl = flowK * (m.i === 2 ? m.ml / 160 : m.ml / 70);
        cup.fill(lvl, 0.003, S.t);
        cupIn.y = 0.31 + 0.12 + lvl * (cup.h - 0.14);
        stream.set(spoutTip, cupIn, flowing ? 1 : 0, 0.016 + 0.006 * m.i);
        C.brewColor(stream.mat.color, 0.95 - flowK * (0.25 + m.i * 0.2), m.E);
        C.brewColor(crem, 0.2 + (m.i === 0 ? 0.25 : 0), null).lerp(col.set(m.i === 2 ? '#d8b088' : '#e0a96a'), 0.4);
        cup.topMat.color.copy(crem);
        /* the tank empties a little with each cup */
        tankLv = 1 - (S.step >= 3 ? flowK * m.ml / 900 : 0) - (S.step > 3 ? 0 : 0);
        tankW.scale.y = 1.25 * tankLv; tankW.position.y = 0.2 + 0.625 * tankLv;
      });
    }
  });
})();
