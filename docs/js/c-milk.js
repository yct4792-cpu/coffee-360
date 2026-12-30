/* Milk: steaming, microfoam and latte art (the latte) */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;

  function milkModel(temp, S) {
    var x = (S && S.x) || {}, air = x.air == null ? 3 : x.air, art = x.art || 0;
    var foam = Math.round(5 + air * 5.5);                       /* % more volume */
    var drink = air <= 1 ? ['平白咖啡（很薄的奶泡）|Flat white (very thin foam)', 'flat'] : air <= 4 ? ['拿铁|Latte', 'latte'] : air <= 7 ? ['卡布奇诺|Cappuccino', 'capp'] : ['干卡布奇诺（很多奶泡）|Dry cappuccino (lots of foam)', 'dry'];
    var scorch = temp > 70, cold = temp < 50;
    var q = clamp(1 - Math.abs(air - 3) / 6 - (scorch ? 0.35 : 0) - (cold ? 0.15 : 0));   /* how good the art can be */
    var sweet = temp < 45 ? '不太甜|Not very sweet' : temp <= 65 ? '最甜 ✓|Sweetest ✓' : temp <= 70 ? '开始变淡|Starting to fade' : '煮熟味|Cooked taste';
    return { temp: temp, air: air, art: art, foam: foam, drink: drink, scorch: scorch, q: q, sweet: sweet, bubble: air > 6 || temp > 72 ? 'big' : air < 1 ? 'none' : 'micro' };
  }
  var ART = ['心形|Heart', '郁金香|Tulip', '叶子（Rosetta）|Rosetta'];

  /* draw the cup surface: crema, then the milk pattern growing with p 0..1 */
  function drawArt(x, W, m, p, t) {
    x.fillStyle = '#a5652e'; x.fillRect(0, 0, W, W);
    var gr = x.createRadialGradient(W / 2, W / 2, W * 0.1, W / 2, W / 2, W * 0.5);
    gr.addColorStop(0, '#c7834a'); gr.addColorStop(1, '#6e3b18'); x.fillStyle = gr; x.fillRect(0, 0, W, W);
    if (p <= 0) return;
    var q = m.q, cx = W / 2, white = 'rgba(253,248,238,' + (0.55 + q * 0.45) + ')';
    x.fillStyle = white; x.strokeStyle = white;
    function blob(y, r, sx) { x.beginPath(); x.ellipse(cx, y, r * (sx || 1), r * 0.8, 0, 0, 7); x.fill(); }
    var base = clamp(p / 0.55);
    if (m.drink[1] === 'dry' || q < 0.2) { blob(W * 0.5, W * 0.34 * base, 1.05); return; }   /* too much foam: a white cap, no pattern */
    if (m.art === 0) {
      blob(W * 0.5, W * 0.26 * base);
      if (p > 0.6) { var u = clamp((p - 0.6) / 0.4); x.lineWidth = W * 0.035; x.strokeStyle = '#8c5026';
        /* the pull-through cuts the circle into a heart */
        x.beginPath(); x.moveTo(cx, W * 0.24); x.lineTo(cx, W * 0.24 + u * W * 0.52); x.stroke();
        x.fillStyle = '#8c5026'; x.beginPath(); x.moveTo(cx - W * 0.09 * u, W * 0.27); x.quadraticCurveTo(cx, W * 0.36, cx + W * 0.09 * u, W * 0.27); x.lineTo(cx, W * 0.25); x.fill(); }
    } else if (m.art === 1) {
      for (var k = 0; k < 3; k++) { var s = clamp((p - k * 0.2) / 0.3); if (s > 0) blob(W * (0.62 - k * 0.14), W * (0.22 - k * 0.04) * s, 1.15); }
      if (p > 0.75) { var v = clamp((p - 0.75) / 0.25); x.lineWidth = W * 0.03; x.strokeStyle = '#a5652e'; x.beginPath(); x.moveTo(cx, W * 0.28); x.lineTo(cx, W * 0.28 + v * W * 0.5); x.stroke(); }
    } else {
      var n = 11, show = Math.floor(clamp(p / 0.8) * n);
      for (var i = 0; i < show; i++) { var y = W * (0.78 - i * 0.05), w = W * (0.3 - i * 0.022); x.beginPath(); x.ellipse(cx, y, w, W * 0.03, 0, Math.PI, 0); x.lineWidth = W * 0.028; x.stroke(); }
      if (p > 0.82) { x.lineWidth = W * 0.022; x.beginPath(); x.moveTo(cx, W * 0.22); x.lineTo(cx, W * 0.82); x.stroke(); }
    }
    if (m.bubble === 'big') for (var b = 0; b < 26; b++) { x.strokeStyle = 'rgba(120,80,50,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(rnd(b) * W, rnd(b + 3) * W, 3 + rnd(b + 5) * 7, 0, 7); x.stroke(); }
  }

  H.item({
    id: 'latte', room: 'milk', e: '🥛', n: '打奶泡与拿铁拉花|Steamed milk & latte art',
    what: '用咖啡机的蒸汽棒把冷牛奶加热并打进空气，做出像油漆一样亮滑的“微奶泡”，再倒进浓缩咖啡里拉出心形、郁金香或叶子。奶泡的多少决定是拿铁、平白还是卡布奇诺。|The steam wand heats cold milk and folds in air to make glossy, paint-like "microfoam", which is then poured into espresso to draw a heart, tulip or rosetta. How much foam there is decides whether it is a latte, flat white or cappuccino.',
    how: '打奶分两段：先把蒸汽嘴放在奶面下一点点，“嘶嘶”地吸进空气（打发）；再把嘴放深一点，让牛奶形成漩涡，把大泡泡卷碎成看不见的小泡泡（整合）。牛奶里的蛋白质包住小气泡，脂肪让口感顺滑。约 55–65 °C 时奶最甜；超过约 70 °C 蛋白质变性，奶泡变粗，还有煮熟味。拉花靠流速和高度：高处细流让奶沉到咖啡下面，贴近杯面加快流速，白色奶泡才浮在上面画出图案。|Steaming has two stages: first the tip sits just under the surface and hisses, drawing in air (stretching); then it goes a little deeper so the milk spins in a whirlpool that breaks big bubbles into invisible tiny ones (texturing). Milk proteins wrap the tiny bubbles and the fat makes it silky. Milk tastes sweetest at about 55–65 °C; above about 70 °C the proteins change, the foam coarsens and it tastes cooked. Latte art depends on flow and height: a thin stream from high up sinks under the coffee, then bringing the jug close and pouring faster lets the white foam float and draw the pattern.',
    nums: [['奶温|Milk temperature', '55–65 °C（手摸刚好太烫）|55–65 °C (just too hot to hold)'], ['打发时间|Stretching', '拿铁约 2–4 秒，卡布约 5–7 秒|about 2–4 s for a latte, 5–7 s for a cappuccino'], ['奶量|Milk', '奶缸装到壶嘴下方约 1/3|Fill the jug to about a third, below the spout'], ['奶泡厚度|Foam depth', '平白约 0.5 cm，拿铁约 1 cm，卡布约 1.5–2 cm|flat white ~0.5 cm, latte ~1 cm, cappuccino ~1.5–2 cm']],
    gear: '有蒸汽棒的咖啡机、不锈钢拉花缸、冷的全脂牛奶、温度计（可选）|Machine with a steam wand, steel milk jug, cold whole milk, thermometer (optional)',
    method: ['先放一下蒸汽，把蒸汽棒里的水冲掉。|Purge the wand to clear out water.', '冷牛奶倒进奶缸到约三分之一，把蒸汽嘴放在奶面下一点点、偏一侧。|Pour cold milk to about a third of the jug and put the tip just under the surface, off to one side.', '全开蒸汽，听到轻轻的“嘶嘶”声，让奶慢慢涨高（拿铁 2–4 秒）。|Open the steam fully and listen for a gentle hiss as the milk rises (2–4 s for a latte).', '把嘴放深一点，让牛奶旋转，加热到奶缸刚好太烫拿不住（约 60–65 °C），关蒸汽。|Lower the tip so the milk spins, heat until the jug is just too hot to hold (about 60–65 °C), then close the steam.', '擦干净蒸汽棒并放一下蒸汽。敲一敲奶缸、转一转，让表面亮滑。|Wipe and purge the wand. Tap and swirl the jug until the surface is glossy.', '杯子倾斜，从高处细流倒入，接近一半时把奶缸贴近杯面，加快流速画出图案，最后提高收尾。|Tilt the cup and pour a thin stream from high; at about half full bring the jug close, pour faster to draw, and lift to finish.'],
    fixes: [['大泡泡|Big bubbles', '打发太猛：蒸汽嘴太高或太久。|Too much air too fast: the tip is too high or stays up too long.'], ['奶泡太少，画不出白色|Too little foam, no white shows', '多打发 1–2 秒。|Stretch for 1–2 seconds longer.'], ['图案散开、模糊|Pattern spreads and blurs', '奶缸太高或倒太慢，贴近杯面再加快。|The jug is too high or too slow; bring it close and pour faster.'], ['奶有煮熟味|Milk tastes cooked', '不要超过约 70 °C。|Don\'t go above about 70 °C.']],
    year: 1988, place: ['美国西雅图|Seattle, USA', 47.61, -122.33],
    hist: '意大利早就有加奶泡的卡布奇诺。在杯面上拉出心形和叶子的“拉花”，常被认为是 1980 年代西雅图的咖啡师大卫·肖默（David Schomer）推广开来的，意大利也有咖啡师更早做出类似图案。|Italy long had cappuccino with foamed milk. Free-pour latte art with hearts and leaves is often credited to Seattle barista David Schomer, who popularised it in the 1980s, while Italian baristas made similar patterns earlier.',
    facts: ['燕麦奶有专门的“咖啡师版”，加了油和稳定剂，比较容易打出奶泡。|Oat milk comes in "barista" versions with added oil and stabilisers so it foams more easily.', '全脂奶最容易拉花；脱脂奶泡多但比较干，像肥皂泡。|Whole milk is easiest for art; skim milk makes lots of foam but it is dry and soapy.'],
    safety: '蒸汽棒和刚打完的奶缸很烫；蒸汽嘴一定要在奶里才开蒸汽，不然热奶会喷出来。用完马上擦干净。|The wand and the steamed jug are very hot. Only open the steam with the tip in the milk, or hot milk sprays out. Wipe the wand straight after use.',
    quiz: [['打奶时第一段“嘶嘶”声在做什么？|What is the first hissing stage doing?', ['把空气打进牛奶|Folding air into the milk', '把牛奶煮沸|Boiling the milk', '冷却牛奶|Cooling the milk'], 0, '这叫打发，让牛奶涨高。|This is stretching: the milk grows in volume.'], ['牛奶在多少度最甜？|At about what temperature does milk taste sweetest?', ['约 30 °C|about 30 °C', '约 55–65 °C|about 55–65 °C', '约 90 °C|about 90 °C'], 1, '太热蛋白质会变性，甜味变淡、有煮熟味。|Too hot and the proteins change, sweetness fades and it tastes cooked.'], ['卡布奇诺和拿铁最大的分别是？|What mainly separates a cappuccino from a latte?', ['卡布奇诺的奶泡比较厚|A cappuccino has thicker foam', '拿铁不用咖啡|A latte has no coffee', '卡布奇诺是冰的|A cappuccino is iced'], 0, '打发时间更长，奶泡层更厚。|Longer stretching gives a deeper foam layer.']],
    wiki: ['Latte art', '拉花'], media: 'latte art milk steaming',
    ctrl: { n: '奶温|Milk temperature', min: 40, max: 80, step: 1, val: 60, unit: '°C' },
    more: [{ id: 'air', e: '💨', n: '打发时间|Stretching time', min: 0, max: 10, step: 1, val: 3, unit: 's' }, { id: 'art', e: '🎨', n: '图案|Pattern', min: 0, max: 2, step: 1, val: 0, names: ART }],
    out: function (v, S) { var m = milkModel(v, S); return [['做出来是|You made', m.drink[0]], ['奶泡|Foam', '+' + m.foam + ' %'], ['甜度|Sweetness', m.sweet], ['泡泡|Bubbles', m.bubble === 'big' ? '大泡泡 ✗|Big bubbles ✗' : m.bubble === 'none' ? '几乎没有|Almost none' : '细小亮滑 ✓|Fine and glossy ✓']]; },
    chain: ['冷牛奶|Cold milk', '打发（进空气）|Stretch (air in)', '整合（漩涡）|Texture (whirlpool)', '微奶泡|Microfoam', '拉花|Latte art'],
    view: { cam: [2.6, 2.8, 5.8], at: [0, 1.5, 0.3] }, powerAt: 1,
    steps: [
      { c: '冷的全脂牛奶倒进不锈钢奶缸，大约三分之一满。先放一下蒸汽，冲掉蒸汽棒里的水。|Cold whole milk goes into the steel jug, about a third full. Purge the wand first to clear out water.', chain: 0, d: 6 },
      { c: '打发：蒸汽嘴在奶面下一点点，“嘶嘶”吸进空气，牛奶慢慢涨高。X 光：小气泡被卷进去。|Stretch: the tip sits just under the surface and hisses, pulling in air as the milk rises. X-ray: bubbles are drawn in.', chain: 1, xray: true, cam: [1.9, 2.5, 4.4], at: [-0.35, 1.15, 0.3], d: 7 },
      { c: '整合：蒸汽嘴放深一点，牛奶旋转成漩涡，把大泡泡卷碎，加热到约 60 °C。|Texture: the tip goes deeper and the milk spins in a whirlpool, breaking big bubbles, while it heats to about 60 °C.', chain: 2, xray: true, cam: [1.5, 2.9, 3.9], at: [-0.3, 1.0, 0.3], d: 7 },
      { c: '显微镜：好的微奶泡是很多大小一样的小泡泡，被牛奶蛋白质包住，所以表面像油漆一样亮。|Microscope: good microfoam is many tiny, even bubbles wrapped in milk protein, which is why it shines like wet paint.', chain: 3, cam: [1.2, 2.4, 4.4], at: [-0.6, 1.8, 0.6], d: 7 },
      { c: '拉花：杯子倾斜，先高处细流，再贴近杯面加快，白色奶泡浮在 crema 上画出图案。|Latte art: tilt the cup, pour a thin stream from high, then bring the jug close and pour faster so white foam floats on the crema and draws the pattern.', chain: 4, cam: [3.1, 1.9, 3.3], at: [0.85, 0.75, 0.9], d: 9 }
    ],
    sound: 'steam', loud: function (S) { return S.step === 1 ? 0.95 : S.step === 2 ? 0.6 : 0; },
    build: function (K, S) {
      var M = K.m, chrome = M.chrome();
      K.room('counter', { top: '#d9d2c6', tile: '#f2ede5' });
      var Z = 0.3;
      /* corner of the machine with the steam wand */
      K.box(1.2, 2.6, 1.4, M.gloss('#5a2a1c'), [-2.0, 1.3, -0.9], { r: 0.08 });
      K.box(0.3, 0.3, 0.2, M.black(), [-1.25, 2.3, 0.15], { r: 0.05 });
      var wand = K.group([-1.2, 2.3, 0.25]);
      K.rod([0, 0, 0], [0.5, -0.12, 0.05], 0.05, chrome, { p: wand });
      var arm = K.group([0.5, -0.12, 0.05], { p: wand });
      K.rod([0, 0, 0], [0.55, -1.62, 0], 0.04, chrome, { p: arm });
      var tipP = K.group([0.55, -1.65, 0], { p: arm });
      K.cyl(0.03, 0.045, 0.1, chrome, [0, 0, 0], { p: tipP, rz: -0.48 });
      K.label('蒸汽棒|Steam wand', [-0.9, 2.5, 0.4], { to: 2 });
      /* the milk jug: steel, with spout and handle; pivot near the spout for pouring */
      var jugPivot = K.group([-0.15, 0, Z]);
      var jug = K.group([0, 0, 0], { p: jugPivot });
      K.lathe([[0.001, 0], [0.42, 0], [0.45, 0.05], [0.47, 0.5], [0.42, 0.95], [0.43, 1.0]], M.steel(), null, { p: jug, shell: true });
      K.extrude([[0, 0], [0.22, 0.12], [0.2, 0.18], [0, 0.12]], 0.22, M.steel(), [0.4, 0.88, 0], { p: jug, shell: true });
      K.tube([[-0.45, 0.85, 0], [-0.75, 0.78, 0], [-0.78, 0.3, 0], [-0.46, 0.2, 0]], 0.05, M.steel(), { p: jug, seg: 30 });
      var milk = K.liquid([0, 0.05, 0], 0.42, 0.9, '#fbf6ec', { p: jug });
      milk.mat.opacity = 1; milk.mat.transparent = false; milk.mat.depthWrite = true; milk.mat.envMapIntensity = 0.35; milk.mat.roughness = 0.25;
      var foamL = K.cyl(0.43, 0.43, 1, M.matte('#fffdf8', { own: true }), [0, 0, 0], { p: jug });
      /* clip-on thermometer */
      var th = K.group([0.33, 0.95, 0.2], { p: jug });
      K.rod([0, 0, 0], [0, -0.6, 0], 0.012, chrome, { p: th });
      K.cyl(0.13, 0.13, 0.04, chrome, [0, 0.12, 0], { p: th, rx: Math.PI / 2 });
      K.screen(0.22, 0.22, function (x, W, Hh) {
        x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.48, 0, 7); x.fill();
        x.fillStyle = 'rgba(46,160,67,.35)'; x.beginPath(); x.moveTo(W / 2, Hh / 2); x.arc(W / 2, Hh / 2, W * 0.45, -Math.PI / 2 + (55 / 100) * 6.28, -Math.PI / 2 + (65 / 100) * 6.28); x.fill();
        var a = -Math.PI / 2 + (tempNow / 100) * 6.28; x.strokeStyle = '#c92a2a'; x.lineWidth = 12; x.beginPath(); x.moveTo(W / 2, Hh / 2); x.lineTo(W / 2 + Math.cos(a) * W * 0.4, Hh / 2 + Math.sin(a) * W * 0.4); x.stroke();
        x.fillStyle = '#222'; x.font = '700 ' + W * 0.2 + 'px system-ui'; x.textAlign = 'center'; x.fillText(Math.round(tempNow) + '°', W / 2, Hh * 0.82);
      }, [0, 0.12, 0.025], { p: th });
      K.label('温度计|Thermometer', [0.5, 1.45, Z + 0.3], { from: 1, to: 2 });
      /* air bubbles drawn in (stretch) and the whirlpool (texture), visible in X-ray */
      var swirl = K.particles(80, '#ffffff', 0.06, function (i, v, S2) {
        if (!S2.xray) return false;
        var a = rnd(i) * 6.28 + S2.t * (S2.step === 2 ? 5 : 1.5), r = 0.08 + rnd(i + 1) * 0.3, y = 0.15 + rnd(i + 2) * milkH;
        if (S2.step === 1) { var u = H.frac(S2.t * 0.8 + rnd(i + 4)); r = 0.25 - u * 0.15; y = milkH + 0.05 - u * 0.35; }
        v.set(Math.cos(a) * r - 0.15, y, Math.sin(a) * r + Z);
      }, { tex: 'drop', o: 0.9 });
      var steam = K.steam([-0.1, 1.2, Z], function (S2) { return S2.step === 1 || S2.step === 2 ? 0.6 : 0; }, { h: 1.2, r: 0.15 });
      var arrowG = K.group([-0.15, 0, Z]);
      for (var a = 0; a < 6; a++) { var an = a / 6 * 6.28; K.arrow([Math.cos(an) * 0.3, 0.45, Math.sin(an) * 0.3], [Math.cos(an + 0.8) * 0.3, 0.45, Math.sin(an + 0.8) * 0.3], '#ff8a2a', 0.022, { p: arrowG }); }
      K.onlyXray(arrowG);
      K.label('漩涡|Whirlpool', [0.4, 0.9, Z + 0.4], { xray: true, from: 2, to: 2 });
      /* microscope of the foam */
      var lensG = K.group([-0.85, 1.9, Z + 0.7]);
      K.torus(0.62, 0.035, M.metal('#5b4636'), [0, 0, 0], { p: lensG, cast: false });
      K.mesh(new T.CircleGeometry(0.6, 48), new T.MeshBasicMaterial({ color: '#fbf5ea', toneMapped: false }), [0, 0, -0.02], { p: lensG, cast: false });
      var bubs = [];
      for (var b = 0; b < 40; b++) { var bm = K.torus(1, 0.12, M.glass('#dfe9f2', 0.6), [0, 0, 0], { p: lensG, cast: false }); bubs.push(bm); }
      K.label('蛋白质包住小气泡|Proteins wrap tiny bubbles', [-0.85, 1.15, Z + 0.7], { from: 3, to: 3 });
      /* the latte cup with espresso; pattern drawn on its surface */
      var cup = C.cup(K, [1.15, 0, Z + 0.6], 0.55, 0.62);
      var cv = document.createElement('canvas'); cv.width = cv.height = 256;
      var cx = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
      cup.topMat.map = tex; cup.topMat.color.set('#ffffff'); cup.topMat.roughness = 0.45; cup.topMat.clearcoat = 0.3; cup.topMat.needsUpdate = true;
      cup.mat.color.set('#6b3a1a');
      var pourS = C.pour(K, '#fbf6ec'), spout = new T.Vector3(), aim = new T.Vector3();
      var spoutG = K.group([0.58, 1.0, 0], { p: jug });
      var m = milkModel(60, S), tempNow = 5, milkH = 0.3, lastP = -1, lastKey = '';
      /* pouring: put the spout tip just above the cup's surface, then make sure no part of the jug is inside the cup */
      var tipW = new T.Vector3(), tgt = new T.Vector3(), rest = new T.Vector3(-0.15, 0, Z), sp = new T.Vector3(), CUP = { x: 1.15, z: Z + 0.6, r: 0.62, top: 0.68 };
      var probe = [];
      [0, 0.25, 0.5, 0.75, 0.95, 1.0].forEach(function (y) { var r = y < 0.1 ? 0.43 : y > 0.9 ? 0.43 : 0.47; for (var a = 0; a < 16; a++) probe.push(new T.Vector3(Math.cos(a / 16 * 6.283) * r, y, Math.sin(a / 16 * 6.283) * r)); });
      probe.push(new T.Vector3(0.5, 0.9, 0.1), new T.Vector3(0.5, 0.9, -0.1));
      function clash() {
        jugPivot.updateMatrixWorld(true); var worst = 0;
        for (var i = 0; i < probe.length; i++) { sp.copy(probe[i]); jug.localToWorld(sp); var d = Math.hypot(sp.x - CUP.x, sp.z - CUP.z); if (d < CUP.r && sp.y < CUP.top && sp.y > -0.05) worst = Math.max(worst, CUP.top - sp.y); }
        return worst;
      }
      function placeJug(move, pourU) {
        var phi = 0.85 + pourU * 0.45;                 /* the jug tips further as it empties: about 50° to 75° */
        jug.rotation.z = -phi * move;
        jugPivot.position.set(0, 0, 0); jugPivot.updateMatrixWorld(true);
        spoutG.getWorldPosition(tipW);
        /* aim a little left of the centre, 1 cm above the rising surface */
        tgt.set(CUP.x - 0.12, 0.6 + pourU * 0.06 + 0.08, CUP.z);
        tgt.lerpVectors(rest.clone().setY(1.2), tgt, move);
        jugPivot.position.copy(tgt).sub(tipW);
        for (var k = 0; k < 40; k++) { var c = clash(); if (c <= 0) break; jugPivot.position.y += Math.min(0.05, c + 0.01); }
        window.__latteClash = Math.max(window.__latteClash || 0, clash());
      }
      K.on(function () {
        m = milkModel(S.v, S);
        var stretch = S.step === 1 ? clamp(S.f / 0.8) : S.step > 1 ? 1 : 0;
        var heat = S.step === 1 ? S.f * 0.3 : S.step === 2 ? 0.3 + S.f * 0.7 : S.step > 2 ? 1 : 0;
        tempNow = 5 + (m.temp - 5) * heat;
        milkH = 0.32 * (1 + stretch * m.foam / 100);
        var pourU = S.step === 4 ? clamp((S.f - 0.12) / 0.6) : 0;
        var left = 1 - pourU * 0.85;
        milk.set(milkH * left, S.step === 2 ? 0.02 : 0.005, S.t);
        var fh = 0.02 + stretch * m.air * 0.012;
        foamL.visible = stretch > 0.05 && left > 0.15; foamL.scale.y = fh; foamL.position.y = 0.05 + milkH * left + fh / 2 - 0.01;
        /* wand dips into the jug while steaming */
        var inJug = S.step === 1 || S.step === 2;
        arm.rotation.z = inJug ? 0 : 0.5;
        tipP.position.y = -1.65;
        arm.position.y = -0.12 - (S.step === 2 ? 0.1 : 0);
        arrowG.visible = S.step === 2;
        th.visible = S.step < 4; /* the clip-on thermometer comes off before pouring, so nothing dips into the cup */
        /* pour: jug moves over the cup and tilts */
        var move = S.step === 4 ? H.ease(clamp(S.f / 0.12)) * (1 - H.ease(clamp((S.f - 0.74) / 0.06))) : 0;
        if (move > 0.001) placeJug(move, pourU); else { jugPivot.position.set(-0.15, 0, Z); jug.rotation.z = 0; }
        spoutG.getWorldPosition(spout); aim.set(1.15, 0.62, Z + 0.6);
        pourS.set(spout, aim, S.step === 4 && S.f > 0.12 && S.f < 0.72 ? 1 : 0, 0.02 + pourU * 0.02);
        /* foam under the microscope */
        lensG.visible = S.step === 3;
        if (lensG.visible) bubs.forEach(function (bb, j) { var big = m.bubble === 'big' && j % 4 === 0, s = m.bubble === 'none' ? 0.001 : big ? 0.11 + rnd(j) * 0.05 : 0.035 + rnd(j) * 0.012; bb.scale.setScalar(s); var a2 = rnd(j + 2) * 6.28, r2 = Math.sqrt(rnd(j + 3)) * 0.5; bb.position.set(Math.cos(a2) * r2 + Math.sin(S.t + j) * 0.01, Math.sin(a2) * r2, 0.02); });
        /* the cup: espresso first, then milk raises the level and draws */
        var lvl = S.step === 4 ? 0.35 + pourU * 0.6 : 0.35;
        cup.fill(lvl, 0.0015, 0);
        cup.mat.color.set('#6b3a1a').lerp(new T.Color('#c99a6c'), pourU * 0.7);
        var p = S.step === 4 ? clamp((pourU - 0.35) / 0.65) : 0, key = m.art + '|' + m.q.toFixed(2) + '|' + m.bubble + '|' + m.drink[1];
        if (Math.abs(p - lastP) > 0.01 || key !== lastKey || S.force) { drawArt(cx, 256, m, p, S.t); tex.needsUpdate = true; lastP = p; lastKey = key; }
      });
    }
  });
})();
