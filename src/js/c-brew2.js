/* Brew methods 2: electric drip machine, hourglass glass brewer, flat-bottom wave dripper, immersion dripper with valve,
   press brewer (AeroPress-style), siphon (vacuum) brewer, stovetop percolator */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  var GR = ['极细|Extra fine', '很细|Very fine', '细|Fine', '中细|Medium-fine', '中|Medium', '中粗|Medium-coarse', '粗|Coarse', '很粗|Very coarse', '特粗|Extra coarse'];
  var HEAT = ['小火|Low', '中火|Medium', '大火|High'];
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  var tmpV = new T.Vector3();

  /* liquid inside a round vessel of any profile (inner wall [[radius, y], ...] bottom to top, local to parent).
     set(y) fills it to local height y; the surface stays level in the world (clipping plane). */
  function vessel(K, parent, prof, color, o) {
    o = o || {};
    var clip = new T.Plane(new T.Vector3(0, -1, 0), 0);
    var mat = K.m.gloss(color || '#3a1d0d', { own: true, clippingPlanes: [clip], clearcoat: 0.25, roughness: 0.14, envMapIntensity: 0.55 });
    var topMat = K.m.gloss(color || '#3a1d0d', { own: true, clearcoat: 0.3, roughness: 0.16, envMapIntensity: 0.5 });
    if (o.op != null) { [mat, topMat].forEach(function (m) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }); }
    var body = K.lathe([[0.001, prof[0][1]]].concat(prof), mat, null, { p: parent, seg: 40, cast: false });
    mat.side = T.DoubleSide; body.material = mat; body.castShadow = false;
    topMat.side = T.DoubleSide;
    var top = K.mesh(new T.CircleGeometry(1, 40), topMat, null, { p: parent, rx: -Math.PI / 2, cast: false });
    var lo = prof[0][1], hi = prof[prof.length - 1][1];
    function rad(y) { for (var i = 1; i < prof.length; i++) if (y <= prof[i][1] || i === prof.length - 1) { var a = prof[i - 1], b = prof[i], u = clamp((y - a[1]) / Math.max(0.0001, b[1] - a[1])); return a[0] + (b[0] - a[0]) * u; } return prof[0][0]; }
    var api = { body: body, top: top, mat: mat, topMat: topMat, lo: lo, hi: hi, rad: rad, y: lo,
      set: function (y) {
        var on = y > lo + 0.004; body.visible = top.visible = on; api.y = y; if (!on) return;
        y = Math.min(y, hi);
        parent.updateWorldMatrix(true, false); tmpV.set(0, y, 0); parent.localToWorld(tmpV); clip.constant = tmpV.y;
        var r = rad(y) * 0.99; top.position.y = y; top.scale.set(r, r, 1);
      },
      color: function (c) { mat.color.copy(c); topMat.color.copy(c); } };
    return api;
  }
  /* one simple falling-drip stream: n drops from point a (world) down to height yb(S) */
  function drips(K, n, color, size, a, yb, when, rate) {
    return K.particles(n, color, size, function (i, v, S) {
      if (!when(S)) return false;
      var u = H.frac(S.t * (rate ? rate(S) : 1.3) + rnd(i));
      var y0 = a[1], y1 = yb(S);
      v.set(a[0] + (rnd(i + 3) - 0.5) * 0.02, y0 - u * (y0 - y1), a[2] + (rnd(i + 4) - 0.5) * 0.02);
    }, { tex: 'drop', o: 1 });
  }
  /* bloom bubbles on a round bed top at world centre c, radius r */
  function bloom(K, c, r, when) {
    return K.particles(36, '#e9d2b2', 0.07, function (i, v, S) {
      if (!when(S)) return false;
      var u = H.frac(S.t * 0.7 + rnd(i)), a = rnd(i + 3) * 6.28, q = Math.sqrt(rnd(i + 4)) * r;
      if (u > 0.85) return false;
      v.set(c[0] + Math.cos(a) * q, c[1] + u * 0.1, c[2] + Math.sin(a) * q);
    }, { tex: 'drop', o: 0.9 });
  }
  /* colours one particle system's points from blue (water) to brown (coffee) by how far down they are, u 0..1 */
  function tint(p, n, uOf, E) {
    p.material.vertexColors = true; p.material.color.set('#ffffff');
    var arr = new Float32Array(n * 3), cc = new T.Color(), brown = new T.Color();
    p.geometry.setAttribute('color', new T.BufferAttribute(arr, 3));
    return function (S) {
      C.brewColor(brown, 0.7, E());
      for (var i = 0; i < n; i++) { cc.set('#58b4ff').lerp(brown, clamp(uOf(i, S) * 1.3)); arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; }
      p.geometry.attributes.color.needsUpdate = true;
    };
  }

  /* ================= ELECTRIC DRIP MACHINE ================= */
  function dripModel(g, S) {
    var x = (S && S.x) || {}, dose = x.dose || 45, water = 750;
    var time = 300 + 40 * Math.pow(5 / g, 1.2);              /* the heater pumps about 150 ml a minute, plus the last drips */
    var E = C.ext(C.x({ grind: g, grind0: 5, gk: 0.85, temp: 93, temp0: 93, time: time, time0: 340, tk: 0.5 }) * Math.pow(45 / dose, 0.2));
    var drink = water - 2 * dose;
    return { dose: dose, water: water, time: time, E: E, drink: drink, tds: C.tds(E, dose, drink), flood: g <= 2 };
  }
  H.item({
    id: 'drip-machine', room: 'brew', e: '☕', n: '电动滴滤咖啡机|Electric drip coffee machine',
    what: '按一下开关，机器自己把水烧热、洒在滤纸里的咖啡粉上，咖啡滴进下面放在保温板上的玻璃壶。一次可以做一整壶，适合家里和办公室。|Press one switch and the machine heats the water itself, sprinkles it over grounds in a paper filter, and the coffee drips into a glass carafe sitting on a warming plate. It makes a whole pot at once, for homes and offices.',
    how: '机器里没有水泵。水箱的水先流进底部一根铝管，铝管旁边贴着加热丝。管里的水一沸腾，蒸汽泡就把一小段一小段的热水往上推，经过竖管送到顶部的淋水头，就像“气泡泵”；单向阀让水不能倒流回水箱。热水洒在粉上，穿过滤纸滴进壶里。同一根加热丝也在下面把保温板加热。|There is no pump inside. Water from the tank runs into an aluminium tube at the bottom, with the heating wire pressed against it. When the water in the tube boils, steam bubbles push small slugs of hot water up a riser tube to the shower head at the top, like a "bubble pump"; a one-way valve stops water going back to the tank. The hot water sprinkles over the grounds and drips through the paper into the carafe. The same heater also warms the plate under the carafe.',
    nums: [['比例|Ratio', '每 1 L 水约 55–65 g 粉（1:15–1:18）|About 55–65 g per litre (1:15–1:18)'], ['一壶|One pot', '约 45 g 粉 + 750 ml 水|about 45 g coffee + 750 ml water'], ['研磨|Grind', '中，像砂糖|Medium, like sand'], ['水温|Water', '好的机器约 92–96 °C|about 92–96 °C on a good machine'], ['时间|Time', '一壶约 4–6 分钟|about 4–6 minutes a pot']],
    gear: '滴滤咖啡机、合适大小的滤纸、中研磨咖啡、量勺或电子秤、冷水|Drip coffee machine, the right size paper filter, medium-ground coffee, scoop or scale, cold water',
    method: ['水箱加冷水，例如 750 ml（看水箱上的刻度）。|Fill the tank with cold water, for example 750 ml (use the marks on the tank).', '滤篮里放滤纸，加入约 45 g 中研磨咖啡粉，轻摇让表面平。|Put a paper filter in the basket and add about 45 g of medium-ground coffee; shake it level.', '把滤篮装回去，玻璃壶放在保温板上，按开关。|Swing the basket back in, put the carafe on the warming plate and switch on.', '等到不再滴（约 4–6 分钟），取出壶摇一摇再倒。|Wait until it stops dripping (about 4–6 minutes), then swirl the carafe and pour.', '最好 30 分钟内喝完；想保温就倒进保温壶，不要一直放在保温板上。|Drink it within about 30 minutes; to keep it hot, pour it into a thermal jug rather than leaving it on the plate.'],
    fixes: [['淡、酸|Weak, sour', '多放一点粉，或磨细一点；也可能是机器水温太低。|Use a little more coffee or grind finer; the machine may also run too cool.'], ['苦、焦味|Bitter, burnt taste', '磨粗一点；不要在保温板上放太久。|Grind coarser, and do not leave it on the warming plate for long.'], ['滤篮溢出|Basket overflows', '粉太细或太多，水下不去；磨粗一点。|The grind is too fine or too much, so water cannot drain; go coarser.'], ['有水垢味、变慢|Scale taste, slow brewing', '用白醋或除垢剂按说明除垢。|Descale with vinegar or descaler as the manual says.']],
    year: 1972, place: ['美国克利夫兰|Cleveland, USA', 41.5, -81.69],
    hist: '1950 年代德国已经有早期的电动滴滤咖啡机。1972 年，一款在美国克利夫兰推出的自动滴滤机大受欢迎，几年内就让滴滤机成为美国家庭最常见的咖啡机之一，代替了渗滤壶。|Early electric drip machines appeared in Germany in the 1950s. In 1972 an automatic drip maker launched in Cleveland, USA, became a huge hit, and within a few years drip machines were among the most common coffee makers in American homes, replacing the percolator.',
    facts: ['机器顶部冒出的“咕噜咕噜”声，就是气泡把热水推上竖管的声音。|The gurgling you hear is the bubbles pushing hot water up the riser tube.', '很多机器在滤篮下有“防滴阀”：拿走玻璃壶时会自动关上，咖啡不会滴到保温板上。|Many machines have a drip-stop valve under the basket that closes when you take the carafe away, so coffee does not drip onto the plate.'],
    safety: '保温板和玻璃壶都很烫；壶空的时候不要放在开着的保温板上，玻璃可能裂。打开顶盖时小心蒸汽。|The warming plate and carafe get very hot; never leave an empty carafe on a hot plate, the glass can crack. Watch out for steam when you open the lid.',
    quiz: [['滴滤机怎样把热水送到顶部？|How does a drip machine lift hot water to the top?', ['电动水泵|An electric pump', '沸腾的气泡把水推上去|Boiling bubbles push it up', '人手倒进去|You pour it in'], 1, '铝管里的水一沸腾，蒸汽泡就把热水推上竖管。|When the water in the tube boils, steam bubbles push it up the riser.'], ['单向阀有什么用？|What is the one-way valve for?', ['让热水不倒流回水箱|Stops hot water flowing back to the tank', '让咖啡变甜|Makes coffee sweeter', '计时|Keeps time'], 0, '所以气泡只能把水往上推。|So the bubbles can only push water upwards.'], ['一壶咖啡为什么不要在保温板上放太久？|Why not leave coffee on the warming plate for long?', ['会结冰|It freezes', '会慢慢变苦、有焦味|It slowly turns bitter and stewed', '会变成茶|It turns into tea'], 1, '一直加热会让香气跑掉、味道变苦。|Constant heat drives off aroma and makes it taste stewed.']],
    wiki: ['Coffeemaker', '咖啡机'], media: 'drip coffee maker carafe',
    ctrl: { n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 5, names: GR },
    more: [{ id: 'dose', e: '⚖️', n: '粉量（750 ml 水）|Coffee (for 750 ml)', min: 30, max: 60, step: 1, val: 45, unit: 'g' }],
    out: function (v, S) {
      var m = dripModel(v, S);
      return [['冲煮时间|Brew time', mmss(m.time)], ['比例|Ratio', '1:' + (m.water / m.dose).toFixed(1)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)],
        ['味道|Taste', m.flood ? '滤篮可能溢出！|Basket may overflow!' : C.taste(m.E)[0]]];
    },
    chain: ['冷水|Cold water', '加热管|Heating tube', '气泡泵|Bubble pump', '淋水萃取|Shower and brew', '一壶|A pot'],
    view: { cam: [3.2, 2.8, 6.5], at: [0, 1.5, 0.2] }, powerAt: 1,
    steps: [
      { c: '水箱加 750 ml 冷水（看侧面的水位窗）。滤篮转出来，放滤纸和约 45 g 中研磨咖啡粉。|Fill the tank with 750 ml of cold water (see the level window). Swing out the basket and add a paper filter and about 45 g of medium-ground coffee.', chain: 0, cam: [1.0, 4.0, 5.4], at: [-0.3, 1.9, 0.5], d: 7 },
      { c: '按开关。X 光：水箱的水靠重力经过单向阀，流进保温板下面的铝管；旁边的加热丝开始发热。|Switch on. X-ray: water runs down by gravity through a one-way valve into the aluminium tube under the warming plate; the heater beside it warms up.', chain: 1, xray: true, cam: [3.8, 2.8, 6.6], at: [0, 1.4, 0], d: 7 },
      { c: 'X 光：铝管里的水沸腾，蒸汽泡把一小段一小段热水推上竖管（“气泡泵”）；单向阀关上，水不会倒流回水箱。|X-ray: the water in the tube boils and steam bubbles push slugs of hot water up the riser (a "bubble pump"); the one-way valve shuts so it cannot flow back to the tank.', chain: 2, xray: true, cam: [3.2, 2.0, 4.4], at: [0.4, 1.25, -0.2], d: 8 },
      { c: 'X 光：约 92–96 °C 的热水从淋水头洒在粉上，穿过滤纸滴进壶里。显微镜：' + C.key.split('|')[0] + '。|X-ray: water at about 92–96 °C sprinkles from the shower head over the grounds and drips through the paper into the carafe. Microscope: ' + C.key.split('|')[1] + '.', chain: 3, xray: true, cam: [2.3, 2.9, 4.8], at: [-0.4, 1.9, 0.4], d: 8 },
      { c: '约 5 分钟后水箱空了，咖啡滴完。保温板让咖啡保持热，但最好 30 分钟内喝完，不然会变苦。|After about 5 minutes the tank is empty and the dripping stops. The warming plate keeps it hot, but drink it within about 30 minutes or it turns bitter.', chain: 4, d: 8 }
    ],
    sound: 'bubble', loud: function (S) { return S.step >= 2 && S.step <= 3 ? 0.7 : S.step === 4 ? 0.15 : S.step === 1 ? 0.2 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d9d2c6', tile: '#eef1f3' });
      var body = M.plastic('#2a2c31'), dark = M.black(), steel = M.steel();
      /* ----- housing ----- */
      K.box(1.8, 0.3, 1.95, body, [0, 0.15, 0.075], { r: 0.08, shell: true });
      [-0.75, 0.75].forEach(function (x) { [-0.7, 0.9].forEach(function (z) { K.cyl(0.07, 0.08, 0.03, M.rubber(), [x, 0.0, z]); }); });
      K.box(1.8, 2.3, 0.75, body, [0, 1.45, -0.45], { r: 0.08, shell: true });
      K.box(1.82, 0.08, 0.77, steel, [0, 2.25, -0.45], { r: 0.02, shell: true });
      K.box(1.8, 0.42, 1.6, body, [0, 2.79, 0.075], { r: 0.1, shell: true });
      K.box(1.5, 0.04, 0.9, M.plastic('#3b3f46'), [0, 3.01, -0.15], { r: 0.02, shell: true });
      for (var vs = 0; vs < 5; vs++) K.box(0.5, 0.012, 0.03, dark, [0, 3.035, -0.45 + vs * 0.08], { r: 0, shell: true });
      /* warming plate */
      var plateMat = M.glow('#ff4a1a', 0); plateMat.color.set('#3a3b40'); plateMat.metalness = 0.6; plateMat.roughness = 0.35;
      K.cyl(0.55, 0.55, 0.035, plateMat, [0, 0.318, 0.35]);
      K.torus(0.55, 0.02, steel, [0, 0.32, 0.35], { rx: Math.PI / 2 });
      /* front: switch and timer display */
      var power = K.led([-0.6, 0.15, 1.06], '#ff5b2e', 0.05);
      K.box(0.22, 0.14, 0.03, dark, [-0.6, 0.15, 1.045], { r: 0.02 });
      K.screen(0.56, 0.16, function (x, W, Hh) {
        x.fillStyle = '#081210'; x.fillRect(0, 0, W, Hh);
        x.fillStyle = S.on ? '#7dffb0' : '#24453a'; x.font = '700 ' + Hh * 0.72 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(mmss(clock), W / 2, Hh * 0.55);
      }, [0.45, 0.15, 1.055]);
      /* tank level window on the column */
      K.box(0.18, 1.12, 0.03, M.glass('#d6ecfa', 0.4), [-0.72, 1.76, -0.06]);
      var winW = K.box(0.12, 1, 0.02, M.water(0.85), [-0.72, 1.3, -0.065], { r: 0 });
      for (var tk = 0; tk < 5; tk++) K.box(0.06, 0.012, 0.01, M.white(), [-0.6, 1.3 + tk * 0.24, -0.06], { r: 0 });
      /* ----- inside (seen in X-ray) ----- */
      K.box(1.4, 1.45, 0.55, M.glass('#d8eefc', 0.3), [0, 1.78, -0.45]);
      var tankW = K.box(1.34, 1, 0.5, M.water(0.6), [0, 1.6, -0.45], { r: 0 });
      var pipe = M.metal('#c5cbd2'), alu = M.metal('#b9c0c8', { roughness: 0.45 });
      var cold = [[-0.45, 1.05, -0.45], [-0.45, 0.55, -0.45], [-0.45, 0.25, -0.3], [-0.42, 0.2, 0.0], [-0.39, 0.2, 0.19]];
      var arc = [];
      for (var ai = 0; ai <= 12; ai++) { var th = -0.6 + (Math.PI + 1.2) * ai / 12; arc.push([-0.42 * Math.cos(th), 0.2, 0.35 + 0.42 * Math.sin(th)]); }
      var riser = [[0.39, 0.2, 0.19], [0.6, 0.2, -0.1], [0.8, 0.26, -0.42], [0.8, 1.2, -0.45], [0.8, 2.45, -0.45], [0.74, 2.7, -0.2], [0.4, 2.74, 0.2], [0, 2.66, 0.35]];
      K.tube(cold, 0.035, pipe, { seg: 60 });
      K.tube(arc, 0.055, alu, { seg: 80 });
      K.tube(riser, 0.05, M.glass('#f4fbff', 0.4), { seg: 90 });
      var harc = []; for (var hi = 0; hi <= 12; hi++) { var th2 = -0.6 + (Math.PI + 1.2) * hi / 12; harc.push([0.5 * Math.cos(th2), 0.2, 0.35 + 0.5 * Math.sin(th2)]); }
      var heater = K.tube(harc, 0.028, M.glow('#ff5a1f', 0), { seg: 80 });
      heater.material.metalness = 0.6;
      /* one-way valve: a ball in a glass housing on the cold pipe */
      K.cyl(0.075, 0.075, 0.2, M.glass('#ffffff', 0.35), [-0.45, 0.7, -0.45]);
      var vball = K.ball(0.055, M.plastic('#e04848'), [-0.45, 0.66, -0.45]);
      K.flow(cold.concat(arc.slice(1)), { color: '#3aa0ff', size: 0.12, when: function (S2) { return S2.step >= 1 && p < 0.97; } });
      K.flow(riser, { color: '#ff7a2a', size: 0.12, speed: 1.6, when: function (S2) { return S2.step >= 2 && p < 0.97; } });
      var rcv = K.curve(riser);
      var bub = K.particles(30, '#e8f6ff', 0.16, function (i, v, S2) {
        if (!(S2.step >= 2 && p < 0.97)) return false;
        var u = H.frac(S2.t * (0.35 + rnd(i) * 0.25) + rnd(i + 1));
        rcv.getPointAt(u, v); v.x += (rnd(i + 2) - 0.5) * 0.03;
      }, { tex: 'drop', o: 0.95 });
      bub.material.depthTest = false; bub.renderOrder = 7;
      /* shower head */
      K.cyl(0.3, 0.3, 0.05, M.metal('#8d939b'), [0, 2.575, 0.35]);
      for (var sh = 0; sh < 9; sh++) K.cyl(0.02, 0.02, 0.01, dark, [Math.cos(sh * 0.7) * 0.18 * (sh % 3) / 2, 2.548, 0.35 + Math.sin(sh * 0.7) * 0.18 * (sh % 3) / 2], { seg: 8 });
      K.particles(36, '#7cc6ff', 0.07, function (i, v, S2) {
        if (!(S2.step >= 2 && p < 0.97)) return false;
        var u = H.frac(S2.t * 1.6 + rnd(i)), a = rnd(i + 2) * 6.28, q = Math.sqrt(rnd(i + 3)) * 0.26;
        v.set(Math.cos(a) * q, 2.54 - u * 0.25, 0.35 + Math.sin(a) * q);
      }, { tex: 'drop', o: 1 });
      K.label('水箱|Water tank', [0.2, 2.35, -0.2], { xray: true, from: 1, to: 1 });
      K.label('铝管 + 加热丝|Aluminium tube + heater', [0.7, 0.42, 0.95], { xray: true, from: 1, to: 2 });
      K.label('单向阀|One-way valve', [-0.45, 0.95, -0.25], { xray: true, from: 2, to: 2 });
      K.label('气泡把热水推上去|Bubbles lift hot water', [0.85, 1.75, -0.2], { xray: true, from: 2, to: 2 });
      K.label('淋水头|Shower head', [0.45, 2.45, 0.7], { xray: true, from: 3, to: 3 });
      K.label('保温板|Warming plate', [0.75, 0.42, 0.95], { from: 4 });
      /* ----- the swing-out filter basket ----- */
      var bp = K.group([-0.62, 1.95, 0.35]), bk = K.group([0.62, 0, 0], { p: bp });
      K.lathe([[0.001, 0], [0.2, 0], [0.24, 0.03], [0.55, 0.55], [0.6, 0.58], [0.56, 0.58]], body, null, { p: bk, shell: true });
      K.box(0.42, 0.08, 0.22, body, [0.72, 0.5, 0], { p: bk, r: 0.03, shell: true });
      K.cyl(0.07, 0.05, 0.1, dark, [0, -0.05, 0], { p: bk });
      K.lathe([[0.17, 0.03], [0.5, 0.52], [0.56, 0.64]], CM.paper, null, { p: bk, shell: true });
      var bed = C.bed(K, [0, 0.15, 0], 0.2, 0.33, 0.24, { p: bk });
      var slurry = vessel(K, bk, [[0.18, 0.04], [0.47, 0.5]], '#6b3b1b', { op: 0.9 });
      var bkW = new T.Vector3();
      K.particles(60, '#4a2a17', 0.06, function (i, v, S2) {
        if (S2.step !== 0 || S2.f < 0.2 || S2.f > 0.62) return false;
        var u = H.frac(S2.t * 0.9 + rnd(i));
        v.set(bkW.x + (rnd(i + 1) - 0.5) * 0.3, 2.95 - u * 0.65, bkW.z + (rnd(i + 2) - 0.5) * 0.3);
      }, { o: 1 });
      K.label('滤纸 + 咖啡粉|Paper + grounds', [-0.3, 3.25, 1.1], { from: 0, to: 0 });
      /* ----- glass carafe on the plate ----- */
      var srv = C.server(K, [0, 0.335, 0.35], 0.52, 1.15);
      K.tube([[0.5, 1.28, 0.35], [0.86, 1.24, 0.35], [0.9, 0.62, 0.35], [0.56, 0.5, 0.35]], 0.055, dark, { seg: 40 });
      K.cyl(0.36, 0.35, 0.1, dark, [0, 1.38, 0.35], { open: true });
      K.lathe([[0.09, 1.44], [0.3, 1.46], [0.36, 1.49]], dark, null, {});
      drips(K, 10, '#3a1d0d', 0.07, [0, 1.84, 0.35], function () { return 0.4 + level * 0.67; }, function (S2) { return S2.step >= 2 && p > 0.06 && p < 0.99; });
      K.steam([0, 3.05, -0.3], function (S2) { return S2.step >= 2 && p < 0.97 ? 0.8 : 0; }, { h: 0.6, r: 0.12, n: 20, size: 0.26, o: 0.35 });
      K.steam([0, 1.5, 0.35], function (S2) { return S2.step === 4 ? 0.6 : 0; }, { h: 0.9, r: 0.12, n: 18, size: 0.3, o: 0.3 });
      C.micro(K, S, [-1.3, 1.55, 0.95], 0.5, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      /* ----- animation ----- */
      var m = dripModel(5, S), p = 0, clock = 0, level = 0, hot = 0, col = new T.Color();
      K.on(function () {
        m = dripModel(S.v, S);
        p = S.step < 1 ? 0 : S.step === 1 ? 0.04 * S.f : S.step === 2 ? 0.04 + 0.26 * S.f : S.step === 3 ? 0.3 + 0.45 * S.f : 0.75 + 0.25 * clamp(S.f / 0.7);
        clock = p * m.time;
        /* basket swings out in step 0 */
        var open = S.step === 0 ? (S.f < 0.12 ? H.ease(S.f / 0.12) : S.f < 0.82 ? 1 : 1 - H.ease((S.f - 0.82) / 0.15)) : 0;
        bp.rotation.y = -1.3 * open;
        bk.getWorldPosition(bkW);
        bed.visible = S.step > 0 || S.f > 0.3;
        bed.scale.y = (S.step === 0 ? clamp((S.f - 0.25) / 0.35) * 0.8 + 0.2 : 1) * (m.dose / 45) * (S.step >= 2 ? 1.08 : 1);
        bed.position.y = 0.04 + 0.12 * bed.scale.y;
        /* water: tank fills in step 0, empties as it brews */
        var tankU = S.step === 0 ? clamp(S.f * 1.6) : 1 - p;
        tankW.scale.y = Math.max(0.001, tankU * 1.3); tankW.position.y = 1.08 + tankW.scale.y / 2; tankW.visible = tankU > 0.01;
        winW.scale.y = Math.max(0.001, tankU * 1.0); winW.position.y = 1.25 + winW.scale.y / 2; winW.visible = tankU > 0.01;
        /* the slurry in the basket: floods when the grind is too fine */
        var sl = S.step === 2 ? clamp((S.f - 0.4) * 3) : S.step === 3 ? 1 : S.step === 4 ? clamp(1 - S.f * 2.5) : 0;
        slurry.set(0.1 + sl * (m.flood ? 0.42 : 0.22 + clamp((5 - S.v) / 4) * 0.12));
        C.brewColor(col, 0.55, m.E); slurry.color(col);
        level = clamp((p - 0.08) / 0.92) * (m.drink / 660) * 0.92;
        srv.fill(level, 0.004, S.t);
        C.brewColor(srv.liquid.mat.color, clamp(0.45 + (m.tds - 1.1) * 0.9), m.E); srv.liquid.topMat.color.copy(srv.liquid.mat.color);
        hot += ((S.on ? 1 : 0) - hot) * Math.min(1, S.dt * 2);
        K.heat(heater, hot * (p < 0.97 ? 1 : 0.45));
        plateMat.emissiveIntensity = hot * 0.25;
        power.set(S.on);
        vball.position.y = 0.66 + (S.step >= 1 && p < 0.97 ? (S.step >= 2 ? 0.02 + 0.03 * Math.abs(Math.sin(S.t * 7)) : 0.06) : 0);
      });
    }
  });

  /* ================= HOURGLASS GLASS BREWER ================= */
  function chemexModel(g, S) {
    var x = (S && S.x) || {}, temp = x.temp || 94, dose = 30, water = 500;
    var time = 255 * Math.pow(6 / g, 1.1);
    var E = C.ext(C.x({ grind: g, grind0: 6, gk: 0.8, temp: temp, temp0: 94, time: time, time0: 255, tk: 0.5 }));
    return { temp: temp, dose: dose, water: water, time: time, E: E, tds: C.tds(E, dose, water - 2.2 * dose), clog: g <= 3 };
  }
  H.item({
    id: 'chemex', room: 'brew', e: '⏳', n: '沙漏形玻璃手冲壶|Hourglass glass brewer',
    what: '一个像沙漏的玻璃壶，腰上有木头护套和皮绳。用很厚的折叠滤纸慢慢冲，一次可以做几杯，咖啡特别清澈、干净，像茶一样透亮。|An hourglass-shaped glass brewer with a wooden collar and a leather tie at the waist. You brew slowly through a very thick folded paper and make several cups at once. The coffee is especially clear and clean, almost like tea.',
    how: '它的滤纸比一般滤纸厚很多，水穿过得慢，也把几乎所有咖啡油和细粉都挡住，所以杯子非常干净、透亮。滤纸折成三折，三层厚的那一边要对着壶嘴：这样滤纸不会塌进壶嘴里，壶嘴的沟槽就能让下面的空气跑出来，咖啡才能顺畅滴下。因为纸厚，研磨要比普通手冲粗一点。|Its paper is much thicker than ordinary filters, so water passes more slowly and almost all the coffee oils and fines are held back, which makes the cup very clean and bright. The paper is folded in thirds, and the three-layer side goes toward the spout: then the paper cannot collapse into the spout, the spout groove lets air escape from below, and the coffee can drip freely. Because the paper is thick, the grind is a little coarser than for ordinary pour-over.',
    nums: [['比例|Ratio', '1:15–1:17（30 g : 500 g）|1:15–1:17 (30 g : 500 g)'], ['研磨|Grind', '中粗，像粗砂|Medium-coarse, like coarse sand'], ['水温|Water', '93–96 °C'], ['总时间|Total time', '约 4–5 分钟|about 4–5 minutes'], ['闷蒸|Bloom', '约 60 g 水，30–45 秒|about 60 g of water, 30–45 s']],
    gear: '沙漏形玻璃壶、专用厚滤纸、细嘴壶、电子秤、中粗研磨咖啡|Hourglass glass brewer, its thick paper filter, gooseneck kettle, scale, medium-coarse coffee',
    method: ['把方形或圆形的厚滤纸折成三折打开，三层的一边对着壶嘴放好。|Open the folded thick paper so one side has three layers, and put that side toward the spout.', '用热水把滤纸冲湿，再从壶嘴把这些水倒掉（滤纸留在里面）。|Rinse the paper with hot water, then pour that water out through the spout (keep the paper in).', '加入 30 g 中粗咖啡粉，倒约 60 g 水闷蒸 30–45 秒。|Add 30 g of medium-coarse coffee and pour about 60 g of water to bloom for 30–45 seconds.', '分几次慢慢绕圈注水到 500 g，水面保持在滤纸边以下。|Pour slowly in circles in several rounds up to 500 g, keeping the water below the paper edge.', '约 4–5 分钟滴完，拿掉滤纸，摇一摇再倒。|It finishes in about 4–5 minutes. Lift out the paper, swirl and pour.'],
    fixes: [['滴得很慢、超过 6 分钟|Drains very slowly, over 6 minutes', '磨粗一点；检查三层的一边是不是对着壶嘴。|Grind coarser; check the three-layer side faces the spout.'], ['停住不滴|Stops dripping', '滤纸贴住壶嘴把空气封住了，转一下滤纸。|The paper has sealed the spout and trapped the air; turn the paper.'], ['太淡、偏酸|Too weak, sour', '磨细一点或注水慢一点。|Grind a little finer or pour more slowly.']],
    year: 1941, place: ['美国纽约|New York, USA', 40.71, -74.0],
    hist: '1941 年，化学家彼得·施伦博姆（Peter Schlumbohm）在美国设计了这种沙漏形玻璃咖啡壶。它的样子像实验室的烧瓶和漏斗合在一起，后来还被放进博物馆，作为好设计的例子。|In 1941 the chemist Peter Schlumbohm designed this hourglass glass coffee maker in the USA. It looks like a laboratory flask and funnel joined together, and it was later shown in museums as an example of good design.',
    facts: ['木头护套和皮绳是用来隔热的，倒咖啡时就握着它。|The wooden collar and leather tie are there to insulate: you hold it there to pour.', '壶嘴上那条沟不只是倒咖啡用的，也是让下面空气跑出来的通道。|The groove at the spout is not only for pouring; it is also the channel that lets air out from below.'],
    safety: '玻璃壶很烫又容易碎，倒的时候握住木护套。不要放在明火或电炉上直接加热（除非说明书说可以）。|The glass gets hot and is fragile; hold it by the wooden collar to pour. Do not put it straight on a flame or hob unless the maker says it is safe.',
    quiz: [['三层厚的滤纸那一边为什么要对着壶嘴？|Why does the three-layer side of the paper face the spout?', ['好看|It looks nicer', '不会塌进壶嘴，让空气能跑出来|So it does not collapse into the spout and air can escape', '让咖啡变甜|Makes the coffee sweeter'], 1, '空气跑不出来，咖啡就滴不下去。|If air cannot escape, the coffee cannot drip down.'], ['这种壶的咖啡为什么特别清澈？|Why is the coffee from this brewer so clear?', ['加了牛奶|Milk is added', '很厚的滤纸挡住油和细粉|The thick paper holds back oils and fines', '用冷水冲|It uses cold water'], 1, '厚纸几乎把所有的油和细粉都挡住了。|The thick paper catches almost all the oil and fines.'], ['和一般手冲比，研磨应该怎样？|Compared with ordinary pour-over, how should the grind be?', ['粗一点|A little coarser', '细很多|Much finer', '像面粉|Like flour'], 0, '纸厚、流得慢，粗一点才不会太久太苦。|Thick paper flows slowly, so a coarser grind stops it running too long.']],
    wiki: ['Chemex Coffeemaker', '手冲咖啡'], media: 'hourglass glass coffee maker wooden collar',
    ctrl: { n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 6, names: GR },
    more: [{ id: 'temp', e: '🌡️', n: '水温|Water temperature', min: 85, max: 100, step: 1, val: 94, unit: '°C' }],
    out: function (v, S) {
      var m = chemexModel(v, S);
      return [['滴完时间|Drawdown time', mmss(m.time) + (m.clog ? ' 🐢' : '')], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)],
        ['清澈度|Clarity', v >= 5 ? '非常清澈|Very clear' : v >= 3 ? '清澈|Clear' : '偏混，可能堵住|Hazy, may clog'], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['厚滤纸|Thick paper', '闷蒸|Bloom', '慢慢注水|Slow pours', '清澈萃取|Clear extraction', '一壶|The pot'],
    view: { cam: [2.6, 2.8, 5.8], at: [-0.1, 1.45, 0.3] }, powerAt: 1,
    steps: [
      { c: '厚滤纸折成三折，三层的一边对着壶嘴放进去，冲湿后倒掉水。加入 30 g 中粗咖啡粉。|Fold the thick paper in thirds and put it in with the three-layer side toward the spout; rinse and pour that water away. Add 30 g of medium-coarse coffee.', chain: 0, cam: [2.6, 3.3, 5.6], at: [0, 1.55, 0.3], d: 7 },
      { c: '闷蒸：先倒约 60 g 热水，粉层冒泡鼓起，等 30–45 秒。|Bloom: pour about 60 g of hot water first; the bed bubbles and swells. Wait 30–45 seconds.', chain: 1, cam: [2.2, 3.5, 5.0], at: [0, 1.7, 0.3], d: 7 },
      { c: 'X 光：分几次慢慢注水到 500 g。厚滤纸让水慢慢穿过；壶嘴的沟让下面的空气跑出来，咖啡才能滴下。|X-ray: pour slowly in rounds up to 500 g. The thick paper lets water through slowly; the spout groove lets air escape from below so the coffee can drip.', chain: 2, xray: true, d: 9 },
      { c: '显微镜：' + C.key.split('|')[0] + '。厚滤纸把油和细粉都挡住，所以咖啡清澈透亮。|Microscope: ' + C.key.split('|')[1] + '. The thick paper catches the oils and fines, so the coffee is clear and bright.', chain: 3, xray: true, cam: [1.4, 2.5, 4.6], at: [-0.5, 1.6, 0.6], d: 7 },
      { c: '约 4–5 分钟滴完。拿掉滤纸，摇一摇，从壶嘴倒出；握着木护套就不烫手。|It drains in about 4–5 minutes. Lift out the paper, swirl, and pour from the spout, holding the wooden collar so it is not too hot.', chain: 4, d: 8 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.6 : S.step === 3 ? 0.15 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#e0d7c9', tile: '#f1eee8' });
      var Z = 0.3;
      C.scale(K, [0, 0, Z], 1.45, function () { return [poured, clock]; });
      var g = K.group([0, 0.14, Z]);
      var glass = M.glass('#e8f4ff', 0.36);
      K.lathe([[0.001, 0], [0.5, 0], [0.56, 0.04], [0.6, 0.12], [0.42, 0.6], [0.22, 1.0], [0.17, 1.15], [0.2, 1.3], [0.42, 1.7], [0.66, 2.15], [0.72, 2.3], [0.74, 2.36], [0.75, 2.38]], glass, null, { p: g });
      /* the spout groove (air channel) on the +x side */
      var sp = K.mesh(new T.CylinderGeometry(0.075, 0.06, 0.62, 16, 1, true, -Math.PI / 2, Math.PI), glass, [0.6, 2.06, 0], { p: g, rz: -0.47 });
      sp.material = glass;
      K.torus(0.05, 0.012, glass, [0.76, 2.37, 0], { p: g, rx: Math.PI / 2, arc: Math.PI });
      K.torus(0.745, 0.014, M.glass('#ffffff', 0.5), [0, 2.375, 0], { p: g, rx: Math.PI / 2 });
      K.torus(0.54, 0.02, M.glass('#ffffff', 0.5), [0, 0.03, 0], { p: g, rx: Math.PI / 2 });
      /* wooden collar in two halves, with the leather tie and a wooden bead */
      var wood = M.wood('#9a6a3d'), prof = [[0.29, 0.86], [0.34, 0.92], [0.36, 1.15], [0.34, 1.4], [0.3, 1.47]];
      K.lathe(prof, wood, null, { p: g, start: Math.PI / 2 + 0.16, arc: Math.PI - 0.32 });
      K.lathe(prof, wood, null, { p: g, start: -Math.PI / 2 + 0.16, arc: Math.PI - 0.32 });
      var leather = M.matte('#6b3d22');
      K.torus(0.365, 0.02, leather, [0, 1.16, 0], { p: g, rx: Math.PI / 2 });
      K.tube([[0, 1.16, 0.37], [0.03, 1.05, 0.4], [0.05, 0.88, 0.41]], 0.016, leather, { p: g, seg: 20 });
      K.tube([[0, 1.16, 0.37], [-0.04, 1.03, 0.4], [-0.06, 0.9, 0.4]], 0.016, leather, { p: g, seg: 20 });
      K.ball(0.05, M.wood('#7a4a28'), [0.05, 0.84, 0.41], { p: g, s: [1, 1.3, 1] });
      K.ball(0.05, M.wood('#7a4a28'), [-0.06, 0.86, 0.4], { p: g, s: [1, 1.3, 1] });
      /* the thick paper: one layer at the back, three layers toward the spout, corners standing above the rim */
      var pg = K.group(null, { p: g });
      var pprof = [[0.03, 1.29], [0.19, 1.34], [0.4, 1.71], [0.64, 2.16], [0.7, 2.31], [0.78, 2.55]];
      K.lathe(pprof, CM.paper, null, { p: pg, shell: true });
      [0.97, 0.94].forEach(function (s) { K.lathe(pprof.map(function (q) { return [q[0] * s, q[1] + (1 - s) * 0.4]; }), M.matte('#ebe3d4'), null, { p: pg, start: Math.PI / 2 - 1.05, arc: 2.1, shell: true }); });
      [0.4, 2.0, 3.6, 5.2].forEach(function (a) { K.extrude([[-0.13, 0], [0.13, 0], [0, 0.2]], 0.01, CM.paper, [Math.sin(a) * 0.77, 2.5, Math.cos(a) * 0.77], { p: pg, ry: a + Math.PI / 2, bevel: 0 }); });
      var bed = C.bed(K, [0, 1.57, 0], 0.17, 0.42, 0.42, { p: pg });
      var slurry = vessel(K, pg, [[0.16, 1.4], [0.38, 1.71], [0.61, 2.15], [0.66, 2.28]], '#6b3b1b', { op: 0.88 });
      var lower = vessel(K, g, [[0.52, 0.03], [0.55, 0.11], [0.39, 0.6], [0.2, 1.0], [0.15, 1.12]], '#3a1d0d');
      K.label('三层厚的一边对着壶嘴|Three layers toward the spout', [0.3, 2.95, Z + 0.2], { from: 0, to: 0 });
      K.label('木护套 + 皮绳|Wooden collar + leather tie', [0.55, 1.15, Z + 0.55], { from: 0, to: 1 });
      K.label('空气通道|Air channel', [1.0, 2.2, Z], { xray: true, from: 2, to: 2 });
      K.label('厚滤纸|Thick paper', [-0.75, 2.3, Z + 0.3], { xray: true, from: 2, to: 3 });
      /* air leaving through the spout groove (X-ray) */
      K.particles(14, '#ffffff', 0.08, function (i, v, S2) {
        if (!S2.xray || S2.step < 2) return false;
        var u = H.frac(S2.t * 0.6 + rnd(i));
        v.set(0.5 + u * 0.3 + (rnd(i + 1) - 0.5) * 0.04, 1.75 + u * 0.75 + 0.14, Z + (rnd(i + 2) - 0.5) * 0.06);
      }, { tex: 'spark', o: 0.9 });
      /* water through the bed (X-ray), blue to brown */
      var perc = K.particles(60, '#ffffff', 0.07, function (i, v, S2) {
        if (!S2.xray || S2.step < 2 || slurryU < 0.05) return false;
        var u = H.frac(S2.t * (0.18 + 0.05 * S2.v / 6) + rnd(i)), a = rnd(i + 5) * 6.28, r = (0.5 - u * 0.4) * Math.sqrt(rnd(i + 6));
        v.set(Math.cos(a) * r, 2.15 - u * 0.85, Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 1 });
      var tintP = tint(perc, 60, function (i, S2) { return H.frac(S2.t * (0.18 + 0.05 * S2.v / 6) + rnd(i)); }, function () { return m.E; });
      drips(K, 8, '#3a1d0d', 0.07, [0, 1.42, Z], function () { return 0.14 + lower.y; }, function (S2) { return S2.step >= 1 && S2.step <= 3 || (S2.step === 4 && S2.f < 0.2); }, function () { return 0.6 + 4 / Math.max(2, m.time / 60) * 0.3; });
      bloom(K, [0, 1.81, Z], 0.38, function (S2) { return S2.step === 1; });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f < 0.35 || S2.f > 0.75) return false; var u = H.frac(S2.t + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.3, 2.9 - u * 1.0, Z + (rnd(i + 2) - 0.5) * 0.3); }, { o: 1 });
      var kt = C.kettle(K, [-1.95, 2.75, Z]); kt.g.scale.setScalar(0.85);
      var stream = C.pour(K), target = new T.Vector3();
      var cup = C.cup(K, [1.4, 0, Z + 1.0], 0.34, 0.52);
      C.micro(K, S, [-1.1, 1.6, Z + 0.7], 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      var m = chemexModel(6, S), poured = 0, clock = 0, slurryU = 0, col = new T.Color();
      K.on(function () {
        m = chemexModel(S.v, S);
        var bloomW = 60;
        clock = S.step < 1 ? 0 : S.step === 1 ? S.f * 40 : S.step === 2 ? 40 + S.f * (m.time - 110) : S.step === 3 ? m.time - 70 + S.f * 40 : m.time - 30 + 30 * clamp(S.f / 0.3);
        poured = S.step < 1 ? 0 : S.step === 1 ? Math.min(bloomW, S.f * 3 * bloomW) : S.step === 2 ? bloomW + (m.water - bloomW) * clamp(S.f * 1.15) : m.water;
        /* paper drops in at the start of step 0, and lifts out in step 4 */
        var py = S.step === 0 ? (1 - H.ease(S.f / 0.3)) * 1.2 : S.step === 4 ? H.ease((S.f - 0.15) / 0.4) * 1.6 : 0;
        pg.position.set(S.step === 4 ? -H.ease((S.f - 0.3) / 0.4) * 1.3 : 0, py, 0);
        pg.visible = !(S.step === 4 && S.f > 0.7);
        bed.visible = S.step > 0 || S.f > 0.4;
        bed.scale.y = S.step === 0 ? clamp((S.f - 0.38) / 0.35) * 0.8 + 0.2 : S.step === 1 ? 1 + 0.2 * Math.sin(Math.min(1, S.f * 2) * Math.PI / 2) : 1.05;
        bed.position.y = 1.36 + 0.21 * bed.scale.y;
        /* pours in three rounds during step 2: the level rises and falls */
        var ph = H.frac(S.f * 3);
        slurryU = S.step === 1 ? clamp(S.f * 3) * 0.25 * (1 - clamp((S.f - 0.6) * 2.5)) : S.step === 2 ? clamp(S.f * 4) * (0.55 + 0.35 * (ph < 0.5 ? ph * 2 : 1 - (ph - 0.5))) : S.step === 3 ? 0.4 * (1 - S.f) + 0.1 : 0;
        slurry.set(1.62 + slurryU * 0.6);
        C.brewColor(col, 0.5, m.E); slurry.color(col);
        var pouring = (S.step === 1 && S.f < 0.33) || (S.step === 2 && ph < 0.5 && S.f < 0.9);
        kt.body.rotation.z += ((pouring ? -0.55 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        var ang = S.t * 2.2, rr = S.step === 2 ? 0.1 + 0.14 * Math.abs(Math.sin(S.t * 0.6)) : 0.03;
        target.set(Math.cos(ang) * rr, 2.0, Z + Math.sin(ang) * rr);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.4 ? 1 : 0, 0.024);
        var drawn = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.03 : S.step === 2 ? 0.03 + S.f * 0.55 : S.step === 3 ? 0.58 + S.f * 0.32 : 0.9 + 0.1 * clamp(S.f / 0.3);
        lower.set(0.03 + drawn * 0.72);
        C.brewColor(col, clamp(0.42 + (m.tds - 1.15) * 0.9), m.E); lower.color(col);
        lower.top.rotation.z = 0;
        var cf = S.step === 4 ? clamp((S.f - 0.5) * 2.5) * 0.82 : 0;
        cup.fill(cf, 0.003, S.t); cup.mat.color.copy(col); cup.topMat.color.copy(col);
        tintP(S);
      });
    }
  });

  /* ================= FLAT-BOTTOM WAVE DRIPPER ================= */
  function waveModel(n, S) {
    var x = (S && S.x) || {}, g = x.grind || 5, water = 250, dose = 15;
    var time = 170 * Math.pow(5 / g, 0.9) + (n - 1) * 12;
    var E = C.ext(C.x({ grind: g, grind0: 5, gk: 0.8, temp: 93, temp0: 93, time: time, time0: 206, tk: 0.5 }) * (1 + (n - 4) * 0.025));
    return { n: n, g: g, water: water, dose: dose, time: time, E: E, tds: C.tds(E, dose, water - 2 * dose), each: (water - 40) / n };
  }
  H.item({
    id: 'kalita', room: 'brew', e: '〰️', n: '平底波浪滤杯|Flat-bottom wave dripper',
    what: '一个平底的滤杯，底部只有三个小孔，配一张有很多波浪褶的滤纸。分几次“脉冲式”小量注水，粉层平平的，萃取很均匀，比较不怕手法不稳。|A dripper with a flat bottom and only three small holes, used with a paper that has many wave-shaped pleats. You pour in several small "pulses". The bed stays flat, the extraction is very even, and it forgives an unsteady hand.',
    how: '锥形滤杯的粉层中间深、边上浅，水容易往中间走。平底滤杯的粉层每个地方一样厚，所以水穿过每一部分的路程都差不多，萃取更均匀。底部三个小孔让水不会流得太快；波浪滤纸只有褶子的尖端碰到杯壁，水不会顺着杯壁溜走，而是从粉层中间往下穿。|In a cone, the bed is deep in the middle and thin at the edges, so water tends to rush to the centre. A flat bottom makes the bed the same depth everywhere, so water travels about the same distance through every part and extracts more evenly. The three small holes stop the water draining too fast, and the wave paper touches the wall only at the tips of its pleats, so water does not slip down the wall but goes through the bed.',
    nums: [['比例|Ratio', '1:15–1:17（15 g : 250 g）|1:15–1:17 (15 g : 250 g)'], ['研磨|Grind', '中|Medium'], ['水温|Water', '92–96 °C'], ['注水|Pours', '闷蒸后分 3–5 次，每次约 40–60 g|3–5 pulses of about 40–60 g after the bloom'], ['总时间|Total time', '约 3–4 分钟|about 3–4 minutes']],
    gear: '平底波浪滤杯、波浪滤纸、细嘴壶、电子秤、分享壶|Flat-bottom wave dripper, wave papers, gooseneck kettle, scale, server',
    method: ['滤纸放进滤杯，用热水冲湿；不要把波浪褶压平。|Put the wave paper in and rinse it with hot water; do not flatten the pleats.', '加入 15 g 中研磨咖啡粉，轻轻摇平。|Add 15 g of medium-ground coffee and shake it flat.', '倒 40 g 水闷蒸约 30 秒。|Pour 40 g of water and bloom for about 30 seconds.', '分 4 次左右，每次在中间小圈注约 50 g，等水面下降一点再倒下一次，加到 250 g。|In about 4 pulses, pour about 50 g each in small circles in the middle, letting the level drop a little before the next, up to 250 g.', '约 3–4 分钟滴完，粉层应该是平的。|It finishes in about 3–4 minutes, and the bed should be flat.'],
    fixes: [['太快、偏酸|Too fast, sour', '磨细一点或多分几次注水。|Grind finer or use more, smaller pours.'], ['太慢、苦|Too slow, bitter', '磨粗一点；注水不要冲到滤纸边。|Grind coarser; keep the pour off the paper edge.'], ['粉层不平|Bed not flat', '最后一次注水后轻轻转一下滤杯。|Give the dripper a gentle swirl after the last pour.']],
    year: 1958, yearKind: '公司成立年份，不是波浪滤杯上市年份|Year a company was founded, not the release of the wave dripper', place: ['日本（东京一带）|Tokyo area, Japan', 35.68, 139.76],
    hist: '日本的咖啡器具公司从 1950 年代起就做平底、底部有几个小孔的滤杯，1958 年成立的一家公司让这种设计很有名。配波浪滤纸的版本在 2010 年代传遍世界的精品咖啡店。|Japanese coffee-equipment makers have made flat-bottomed drippers with a few small holes since the 1950s; a company founded in 1958 made the design famous. The version with wave papers spread through speciality cafés around the world in the 2010s.',
    facts: ['常见的波浪滤纸有约 20 个褶。|A common wave paper has about 20 pleats.', '“脉冲式注水”就是一小份一小份地倒，让水位不要太高也不要干掉。|"Pulse pouring" means pouring small amounts at a time, so the level never gets too high or runs dry.'],
    safety: '金属或陶瓷滤杯冲完会很烫，拿的时候握着边缘或用布垫。|A metal or ceramic dripper gets hot; hold it by the rim or with a cloth when you move it.',
    quiz: [['平底滤杯为什么萃取比较均匀？|Why does a flat-bottom dripper extract more evenly?', ['粉层每个地方一样厚|The bed is the same depth everywhere', '它的水更热|Its water is hotter', '它不用滤纸|It needs no paper'], 0, '水穿过每一部分的路程差不多。|Water travels about the same distance through every part.'], ['波浪滤纸的褶有什么用？|What do the paper\'s pleats do?', ['让水不顺着杯壁溜走|Keep water from slipping down the wall', '装饰|Decoration', '让咖啡变冷|Cool the coffee'], 0, '只有褶的尖端碰到杯壁，水从粉层中间穿过。|Only the pleat tips touch the wall, so water goes through the bed.'], ['“脉冲式注水”是什么？|What is "pulse pouring"?', ['一次倒满|Pour it all at once', '分几次小量倒|Pour in several small amounts', '用冷水|Use cold water'], 1, '小量多次让水位稳定。|Small, repeated pours keep the level steady.']],
    wiki: ['Drip coffee', '手冲咖啡'], media: 'flat bottom wave coffee dripper',
    ctrl: { n: '注水次数|Number of pours', min: 1, max: 6, step: 1, val: 4, names: ['1 次|1 pour', '2 次|2 pours', '3 次|3 pours', '4 次|4 pours', '5 次|5 pours', '6 次|6 pours'] },
    more: [{ id: 'grind', e: '⚙️', n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 5, names: GR }],
    out: function (v, S) {
      var m = waveModel(v, S);
      return [['每次注水|Each pour', Math.round(m.each) + ' g'], ['总时间|Brew time', mmss(m.time)], ['萃取率|Extraction', C.pct(m.E)],
        ['均匀度|Evenness', v <= 1 ? '一般（一次倒太满）|Fair (one big pour)' : v <= 2 ? '好|Good' : '很均匀|Very even'], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['平底粉层|Flat bed', '闷蒸|Bloom', '脉冲注水|Pulse pours', '均匀萃取|Even extraction', '滴完|Drawdown'],
    view: { cam: [2.9, 3.0, 6.4], at: [-0.2, 1.45, 0.3] }, powerAt: 1,
    steps: [
      { c: '波浪滤纸放进平底滤杯，冲湿；加入 15 g 中研磨咖啡粉，摇平，粉层是平的。|Put the wave paper in the flat-bottom dripper and rinse it; add 15 g of medium-ground coffee and shake it flat. The bed is flat.', chain: 0, cam: [2.0, 3.5, 4.4], at: [0, 1.6, 0.3], d: 6 },
      { c: '闷蒸：倒约 40 g 水，咖啡放出二氧化碳，冒泡，等约 30 秒。|Bloom: pour about 40 g of water; the coffee releases carbon dioxide and bubbles. Wait about 30 seconds.', chain: 1, cam: [2.0, 3.5, 4.4], at: [0, 1.6, 0.3], d: 6 },
      { c: 'X 光：分几次小量注水，水位升起又降下。波浪褶让水不顺着杯壁溜走，从粉层中间往下穿。|X-ray: pour in small pulses; the level rises and falls. The pleats stop water slipping down the wall, so it passes through the bed.', chain: 2, xray: true, d: 9 },
      { c: 'X 光：平平的粉层每处一样厚，水往下的路程一样，萃取均匀；底部三个小孔让水不会流太快。显微镜：' + C.key.split('|')[0] + '。|X-ray: the flat bed is the same depth everywhere, so water travels the same distance and extracts evenly; three small holes stop it draining too fast. Microscope: ' + C.key.split('|')[1] + '.', chain: 3, xray: true, cam: [2.2, 2.1, 4.0], at: [-0.2, 1.35, 0.3], d: 8 },
      { c: '约 3–4 分钟滴完，粉层平平的。摇一摇分享壶就可以倒了。|It drains in about 3–4 minutes with a flat bed. Swirl the server and pour.', chain: 4, d: 7 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.6 : 0.1; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#ddd5c8', tile: '#eef1ef' });
      var Z = 0.3;
      C.scale(K, [0, 0, Z], 1.3, function () { return [poured, clock]; });
      var srv = C.server(K, [0, 0.14, Z], 0.5, 1.0);
      /* the dripper: white ceramic, flat bottom, base plate with three holes */
      var dr = K.group([0, 1.18, Z]), cer = M.ceramic('#f4f2ee');
      K.cyl(0.56, 0.56, 0.05, cer, [0, 0.0, 0], { p: dr, shell: true });
      K.cyl(0.3, 0.32, 0.06, cer, [0, 0.05, 0], { p: dr, shell: true });
      K.lathe([[0.001, 0.07], [0.28, 0.07], [0.32, 0.09], [0.64, 0.74], [0.7, 0.78], [0.66, 0.8], [0.6, 0.76], [0.26, 0.11], [0.001, 0.11]], cer, null, { p: dr, shell: true });
      [-0.1, 0, 0.1].forEach(function (x) { K.cyl(0.022, 0.022, 0.13, M.black(), [x, 0.04, 0], { p: dr, seg: 10 }); });
      K.torus(0.12, 0.04, cer, [0.74, 0.45, 0], { p: dr, rx: Math.PI / 2, shell: true });
      /* the wave paper: about 20 pleats */
      var lg = new T.LatheGeometry([[0.22, 0.115], [0.4, 0.4], [0.57, 0.72], [0.64, 0.9]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 120);
      var lp = lg.attributes.position;
      for (var i = 0; i < lp.count; i++) { var x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i), a = Math.atan2(x, z), k = 1 + 0.07 * clamp((y - 0.115) / 0.3) * Math.sin(20 * a); lp.setXYZ(i, x * k, y, z * k); }
      lg.computeVertexNormals();
      var paperM = CM.paper.clone(); paperM.side = T.DoubleSide;
      var paperG = K.group(null, { p: dr });
      K.mesh(lg, paperM, null, { p: paperG, shell: true });
      K.cyl(0.22, 0.22, 0.005, CM.paper, [0, 0.115, 0], { p: paperG });
      var bed = C.bed(K, [0, 0.24, 0], 0.22, 0.33, 0.25, { p: dr });
      var slurry = vessel(K, dr, [[0.21, 0.12], [0.36, 0.4], [0.52, 0.72]], '#6b3b1b', { op: 0.88 });
      K.label('平底 + 三个小孔|Flat bottom, 3 small holes', [0.75, 1.05, Z + 0.4], { from: 0, to: 0 });
      K.label('波浪滤纸|Wave paper', [-0.7, 2.15, Z + 0.3], { from: 0, to: 2 });
      K.label('粉层每处一样厚|Same depth everywhere', [0.75, 1.95, Z + 0.3], { xray: true, from: 3, to: 3 });
      /* X-ray: even arrows straight down through the flat bed */
      var arrows = K.group([0, 1.18, Z]);
      for (var a2 = 0; a2 < 5; a2++) K.arrow([(a2 - 2) * 0.12, 0.5, 0.05], [(a2 - 2) * 0.12, 0.2, 0.05], '#ff8a2a', 0.022, { p: arrows });
      K.onlyXray(arrows);
      arrows.traverse(function (o) { if (o.material) { o.material.depthTest = false; o.renderOrder = 8; } });
      var perc = K.particles(70, '#ffffff', 0.07, function (i, v, S2) {
        if (!S2.xray || S2.step < 2) return false;
        var u = H.frac(S2.t * 0.3 + rnd(i)), row = (rnd(i + 5) - 0.5) * 0.6, dep = (rnd(i + 6) - 0.5) * 0.5;
        v.set(row * (0.65 + 0.35 * (1 - u)), 1.18 + 0.62 - u * 0.52, Z + dep * (0.65 + 0.35 * (1 - u)));
      }, { tex: 'spark', o: 1 });
      var tintP = tint(perc, 70, function (i, S2) { return clamp((H.frac(S2.t * 0.3 + rnd(i)) - 0.3) / 0.6); }, function () { return m.E; });
      /* three streams out of the three holes */
      [-0.1, 0, 0.1].forEach(function (x, j) {
        drips(K, 6, '#3a1d0d', 0.06, [x, 1.13, Z], function () { return 0.22 + level * 0.6; }, function (S2) { return S2.step >= 1 && !(S2.step === 4 && S2.f > 0.6); }, function () { return 1.2 + j * 0.13; });
      });
      bloom(K, [0, 1.52, Z], 0.3, function (S2) { return S2.step === 1; });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f > 0.55) return false; var u = H.frac(S2.t + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.3, 2.5 - u * 1.0, Z + (rnd(i + 2) - 0.5) * 0.3); }, { o: 1 });
      var kt = C.kettle(K, [-1.95, 2.3, Z]); kt.g.scale.setScalar(0.85);
      var stream = C.pour(K), target = new T.Vector3();
      C.micro(K, S, [-1.1, 1.75, Z + 0.7], 0.5, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      var m = waveModel(4, S), poured = 0, clock = 0, level = 0, col = new T.Color();
      K.on(function () {
        m = waveModel(S.v, S);
        var n = m.n, ph = H.frac(S.f * n), amp = clamp(1.5 / n + 0.2, 0.3, 1);
        clock = S.step < 1 ? 0 : S.step === 1 ? S.f * 35 : S.step === 2 ? 35 + S.f * (m.time - 80) : S.step === 3 ? m.time - 45 + S.f * 25 : m.time - 20 + 20 * clamp(S.f / 0.5);
        poured = S.step < 1 ? 0 : S.step === 1 ? Math.min(40, S.f * 120) : S.step === 2 ? 40 + (Math.floor(S.f * n) + clamp(ph / 0.45)) * m.each : m.water;
        poured = Math.min(poured, m.water);
        var pouring = (S.step === 1 && S.f < 0.33) || (S.step === 2 && ph < 0.45);
        kt.body.rotation.z += ((pouring ? -0.5 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 5);
        var ang = S.t * 3, rr = 0.06 + 0.05 * Math.abs(Math.sin(S.t));
        target.set(Math.cos(ang) * rr, 1.66, Z + Math.sin(ang) * rr);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.38 ? 1 : 0, 0.022);
        var lv = S.step === 1 ? clamp(S.f * 3) * 0.15 * (1 - clamp((S.f - 0.6) * 2.5)) : S.step === 2 ? amp * (ph < 0.45 ? ph / 0.45 : 1 - 0.7 * (ph - 0.45) / 0.55) : S.step === 3 ? 0.3 * (1 - S.f) : 0;
        slurry.set(0.36 + lv * 0.36);
        C.brewColor(col, 0.5, m.E); slurry.color(col);
        bed.visible = S.step > 0 || S.f > 0.2;
        bed.scale.y = S.step === 0 ? clamp((S.f - 0.15) / 0.4) * 0.8 + 0.2 : S.step === 1 ? 1 + 0.18 * Math.sin(Math.min(1, S.f * 2) * Math.PI / 2) : 1.02;
        bed.position.y = 0.115 + 0.125 * bed.scale.y;
        level = S.step < 1 ? 0 : S.step === 1 ? S.f * 0.03 : S.step === 2 ? 0.03 + S.f * 0.6 : S.step === 3 ? 0.63 + S.f * 0.25 : 0.88 + 0.08 * clamp(S.f / 0.5);
        srv.fill(level, 0.004, S.t);
        C.brewColor(srv.liquid.mat.color, clamp(0.42 + (m.tds - 1.15) * 0.9), m.E); srv.liquid.topMat.color.copy(srv.liquid.mat.color);
        arrows.children.forEach(function (ar, j) { ar.position.y = -H.frac(S.t * 0.6 + j * 0.13) * 0.12; ar.visible = S.step >= 2 && S.step <= 3; });
        tintP(S);
      });
    }
  });

  /* ================= IMMERSION DRIPPER WITH VALVE ================= */
  function cleverModel(mins, S) {
    var x = (S && S.x) || {}, g = x.grind || 5, dose = 18, water = 280;
    var E = C.ext(C.x({ grind: g, grind0: 5, gk: 0.8, temp: 94, temp0: 94, time: mins + 1, time0: 4, tk: 0.45 }));
    var drain = 50 + 30 * Math.pow(5 / g, 1.3);
    return { mins: mins, g: g, E: E, tds: C.tds(E, dose, water - 2 * dose), drain: drain, total: 30 + mins * 60 + drain };
  }
  H.item({
    id: 'clever', room: 'brew', e: '🔽', n: '带阀门的浸泡式滤杯|Immersion dripper with valve',
    what: '一个像手冲滤杯的杯子，但底部有阀门。放在桌上时阀门关着，咖啡粉和水一起泡；放到杯子上，杯口把阀门顶开，咖啡就穿过滤纸流下去。有法压壶的浓郁，又有滤纸的干净，而且很容易做。|It looks like a pour-over dripper, but there is a valve in the bottom. On the table the valve is shut and the coffee steeps in the water; set it on a mug and the rim pushes the valve open, so the coffee flows down through the paper. It is rich like a French press, clean like paper filter coffee, and very easy.',
    how: '这是“浸泡 + 过滤”的冲法：先把所有水和粉一起泡几分钟（跟法压壶一样，时间是主要的开关），再让咖啡穿过滤纸流出来。阀门是一块橡胶片盖住底部的小孔，下面连着一个环；杯口把环往上顶，橡胶片就离开小孔，咖啡流下；拿起来时它自己落回去关上。滤纸挡住细粉和大部分油，所以比法压壶干净。|It is "steep, then filter": all the water and coffee steep together for a few minutes (like a French press, so time is the main control), then the coffee drains through the paper. The valve is a rubber seal over a small hole, linked to a ring underneath; the mug rim pushes the ring up, the seal lifts off the hole and the coffee flows. Lift it off and the seal drops back and closes. The paper holds back fines and most oils, so it is cleaner than a French press.',
    nums: [['比例|Ratio', '1:15–1:17（18 g : 280 g）|1:15–1:17 (18 g : 280 g)'], ['研磨|Grind', '中|Medium'], ['水温|Water', '92–96 °C'], ['浸泡|Steep', '约 2–4 分钟|about 2–4 minutes'], ['滴完|Drawdown', '约 1 分钟|about 1 minute']],
    gear: '带阀门的浸泡式滤杯、锥形滤纸、热水、勺子、电子秤、马克杯|Immersion dripper with valve, cone paper filter, hot water, spoon, scale, mug',
    method: ['放好滤纸，冲湿后把滤杯放在杯子上让水流走，再放回桌上或秤上（阀门关上）。|Put in a paper, rinse it, set the dripper on a cup to drain the water, then put it back on the table or scale (valve shut).', '加入 18 g 中研磨咖啡粉，倒入 280 g 约 94 °C 的水。|Add 18 g of medium-ground coffee and pour in 280 g of water at about 94 °C.', '轻轻搅几下，盖上盖子，浸泡 2–4 分钟。|Stir gently a few times, put the lid on and steep for 2–4 minutes.', '把滤杯放到马克杯上，阀门打开，约 1 分钟滴完。|Set the dripper on the mug; the valve opens and it drains in about 1 minute.', '拿起滤杯，阀门自己关上，不会滴到桌上。|Lift the dripper off; the valve closes itself so it does not drip on the table.'],
    fixes: [['淡、偏酸|Weak, sour', '泡久一点或磨细一点。|Steep longer or grind a little finer.'], ['苦|Bitter', '缩短浸泡时间，或磨粗一点。|Steep for less time or grind coarser.'], ['放上杯子不流|Nothing flows on the mug', '杯口太小或太大顶不到环，换个杯子。|The mug rim is too small or too wide to push the ring; try another mug.'], ['滴完要很久|Takes ages to drain', '粉太细把滤纸塞住，磨粗一点。|Fine grounds clog the paper; grind coarser.']],
    year: 2008, place: ['台湾（一般说法）|Taiwan (commonly given)', 25.03, 121.56],
    hist: '底部带阀门的浸泡式滤杯一般认为是台湾的一家器具公司在 2000 年代后期推出的。它把法压壶式的浸泡和手冲的滤纸结合起来，因为简单、不挑手法，在咖啡爱好者中流行起来。|The immersion dripper with a bottom valve is generally said to have been introduced by a Taiwanese housewares company in the late 2000s. It joins French-press-style steeping with pour-over paper, and became popular with coffee lovers because it is simple and forgiving.',
    facts: ['因为所有的水一直泡着粉，它比手冲更不在意注水手法。|Because all the water steeps with the grounds, it cares much less about pouring skill than pour-over.', '也可以先放水再放粉，这样粉不会塞住滤纸底部，流得更快。|Some people add water first and coffee second, so grounds do not clog the bottom of the paper and it drains faster.'],
    safety: '放上杯子时用手扶稳，杯子要够稳、够大，热咖啡会一下子流进去。|Hold it steady when you set it on the mug; use a stable, big enough mug because hot coffee rushes in all at once.',
    quiz: [['阀门怎样打开？|How does the valve open?', ['按一个按钮|Press a button', '杯口把下面的环顶上去|The mug rim pushes the ring up', '水太热就打开|It opens when the water is hot'], 1, '环把橡胶片顶离小孔。|The ring lifts the rubber seal off the hole.'], ['这种滤杯最主要靠什么控制萃取？|What mainly controls extraction in this dripper?', ['浸泡时间|Steeping time', '注水的高度|Pouring height', '杯子颜色|Mug colour'], 0, '水和粉一直泡在一起，跟法压壶一样。|Water and coffee steep together, like a French press.'], ['为什么它比法压壶干净？|Why is it cleaner than a French press?', ['有滤纸挡住细粉和油|A paper filter catches fines and oils', '水比较少|There is less water', '泡得比较久|It steeps longer'], 0, '滤纸挡住了金属网挡不住的东西。|The paper stops what a metal mesh lets through.']],
    wiki: ['Coffee filter', '咖啡滤纸'], media: 'immersion coffee dripper valve',
    ctrl: { n: '浸泡时间|Steep time', min: 0.5, max: 8, step: 0.5, val: 3, unit: 'min' },
    more: [{ id: 'grind', e: '⚙️', n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 5, names: GR }],
    out: function (v, S) {
      var m = cleverModel(v, S);
      return [['总时间|Total time', mmss(m.total)], ['滴完|Drawdown', mmss(m.drain)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['阀门关|Valve shut', '浸泡|Steep', '阀门开|Valve opens', '过滤|Filter', '一杯|A cup'],
    view: { cam: [2.6, 2.8, 6.2], at: [-0.05, 1.2, 0.3] }, powerAt: 1,
    steps: [
      { c: '放好滤纸冲湿，滤杯放在秤上（阀门关着）。加入 18 g 中研磨咖啡粉和 280 g 约 94 °C 的水，搅一搅。|Put in a rinsed paper and set the dripper on the scale (valve shut). Add 18 g of medium-ground coffee and 280 g of water at about 94 °C, and stir.', chain: 0, cam: [1.6, 2.9, 5.2], at: [-0.6, 1.1, 0.3], d: 7 },
      { c: 'X 光：盖上盖子浸泡 2–4 分钟。橡胶片压住底部的小孔，一滴都不漏，所有的水一直泡着所有的粉。|X-ray: lid on, steep for 2–4 minutes. The rubber seal sits on the hole in the bottom, so not a drop leaks: all the water stays with all the coffee.', chain: 1, xray: true, cam: [1.6, 2.2, 5.2], at: [-0.5, 0.85, 0.3], d: 7 },
      { c: 'X 光：把滤杯放到马克杯上。杯口把下面的环往上顶，橡胶片离开小孔，咖啡开始流下去。|X-ray: set the dripper on the mug. The rim pushes the ring underneath up, the seal lifts off the hole, and the coffee starts to flow.', chain: 2, xray: true, cam: [2.4, 1.9, 3.8], at: [0.55, 1.0, 0.4], d: 8 },
      { c: '约 1 分钟，咖啡穿过滤纸流进杯子，粉留在纸上。显微镜：' + C.key.split('|')[0] + '。|In about a minute the coffee drains through the paper and the grounds stay behind. Microscope: ' + C.key.split('|')[1] + '.', chain: 3, cam: [1.6, 2.4, 4.8], at: [0.0, 1.2, 0.5], d: 7 },
      { c: '拿起滤杯，阀门自己落回去关上，不会滴。一杯干净又浓郁的咖啡做好了。|Lift the dripper off: the valve drops back and shuts, so it does not drip. A clean, rich cup is ready.', chain: 4, d: 8 }
    ],
    sound: 'water', loud: function (S) { return S.step === 0 ? 0.5 : S.step >= 2 && S.step <= 3 ? 0.35 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#dbd3c7', tile: '#edf0f2' });
      var Z = 0.3, A = [-0.85, 0.14, Z], B = [0.75, 0, Z + 0.2];
      C.scale(K, [A[0], 0, Z], 1.25, function () { return [water, clock]; });
      var mug = C.cup(K, B, 0.46, 0.85, { saucer: false });
      var D = K.group(A.slice());
      var shellM = M.plastic('#6e5d4f', { own: true, transparent: true, opacity: 0.5, depthWrite: false });
      for (var f = 0; f < 4; f++) { var fa = f * Math.PI / 2 + Math.PI / 4; K.box(0.07, 0.1, 0.07, M.plastic('#3d342d'), [Math.cos(fa) * 0.53, 0.05, Math.sin(fa) * 0.53], { p: D, r: 0.02 }); }
      K.lathe([[0.12, 0.1], [0.56, 0.1], [0.58, 0.13], [0.56, 0.16], [0.24, 0.16]], M.plastic('#4a3f36'), null, { p: D, shell: true });
      K.lathe([[0.001, 0.16], [0.21, 0.16], [0.25, 0.18], [0.62, 0.95], [0.67, 0.98], [0.63, 0.99], [0.58, 0.96], [0.22, 0.2], [0.07, 0.2], [0.07, 0.16]], shellM, null, { p: D, shell: true });
      K.tube([[-0.45, 0.82, 0], [-0.82, 0.78, 0], [-0.86, 0.42, 0], [-0.32, 0.34, 0]], 0.05, M.plastic('#4a3f36'), { p: D, seg: 30, shell: true });
      K.torus(0.07, 0.015, M.black(), [0, 0.165, 0], { p: D, rx: Math.PI / 2 });
      /* the valve: seal + stem + spokes + push ring move together */
      var valve = K.group([0, 0, 0], { p: D });
      K.cyl(0.11, 0.11, 0.03, M.rubber('#3b3f45'), [0, 0.185, 0], { p: valve });
      K.rod([0, 0.18, 0], [0, 0.06, 0], 0.015, M.metal('#9aa0a8'), { p: valve });
      [0, Math.PI].forEach(function (a) { K.rod([0, 0.06, 0], [Math.cos(a) * 0.45, 0.04, Math.sin(a) * 0.45], 0.012, M.plastic('#3d342d'), { p: valve }); });
      K.torus(0.45, 0.02, M.plastic('#3d342d'), [0, 0.035, 0], { p: valve, rx: Math.PI / 2 });
      /* paper, coffee, grounds */
      K.lathe([[0.05, 0.2], [0.2, 0.23], [0.57, 0.95], [0.63, 1.06]], CM.paper, null, { p: D, shell: true });
      var lq = vessel(K, D, [[0.19, 0.23], [0.55, 0.93]], '#3a1d0d', { op: 0.93 });
      var crust = K.cyl(0.5, 0.45, 0.08, CM.grounds, [0, 0.8, 0], { p: D });
      var bed = C.bed(K, [0, 0.33, 0], 0.18, 0.34, 0.2, { p: D });
      var dW = new T.Vector3();
      K.particles(70, '#4a2a17', 0.06, function (i, v, S2) {
        if (lq.y < 0.3 || S2.step > 3) return false;
        var a = rnd(i) * 6.28, top = lq.y - 0.05, y = 0.28 + rnd(i + 2) * (top - 0.28), r = Math.sqrt(rnd(i + 1)) * lq.rad(y) * 0.85;
        v.set(dW.x + Math.cos(a) * r, dW.y + y + Math.sin(S2.t + i) * 0.02, dW.z + Math.sin(a) * r);
      }, { o: 1 });
      /* lid */
      var lid = K.group([0, 1.0, 0], { p: D });
      K.lathe([[0.001, 0.06], [0.3, 0.05], [0.66, 0.0], [0.68, -0.02]], M.plastic('#4a3f36'), null, { p: lid });
      K.cyl(0.08, 0.1, 0.07, M.plastic('#3d342d'), [0, 0.09, 0], { p: lid });
      /* flow out of the hole */
      var out = C.pour(K, '#3a1d0d'), hole = new T.Vector3(), mugTop = new T.Vector3();
      K.label('橡胶片盖住小孔|Seal covers the hole', [-0.85, 0.4, Z + 0.6], { xray: true, from: 1, to: 1 });
      K.label('杯口把环顶上去|Rim pushes the ring up', [1.35, 0.95, Z + 0.4], { xray: true, from: 2, to: 2 });
      K.label('浸泡 2–4 分钟|Steep 2–4 min', [-0.85, 1.55, Z], { from: 1, to: 1 });
      /* X-ray arrows through the open valve */
      var arrows = K.group([0, 0, 0], { p: D });
      [-0.06, 0.06].forEach(function (x) { K.arrow([x, 0.34, 0.12], [x, 0.05, 0.12], '#ff8a2a', 0.02, { p: arrows }); });
      K.onlyXray(arrows);
      arrows.traverse(function (o) { if (o.material) { o.material.depthTest = false; o.renderOrder = 8; } });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f > 0.3) return false; var u = H.frac(S2.t + rnd(i)); v.set(A[0] + (rnd(i + 1) - 0.5) * 0.3, 2.1 - u * 1.6, Z + (rnd(i + 2) - 0.5) * 0.3); }, { o: 1 });
      var kt = C.kettle(K, [-2.0, 2.25, Z]); kt.g.scale.setScalar(0.8);
      var stream = C.pour(K), target = new T.Vector3(A[0] + 0.05, 1.0, Z);
      var spoon = K.group([A[0], 1.25, Z]);
      K.rod([0, 0, 0], [0, 0.9, 0], 0.025, M.wood('#b58a5a'), { p: spoon });
      K.box(0.16, 0.3, 0.03, M.wood('#b58a5a'), [0, -0.12, 0], { p: spoon, r: 0.01 });
      C.micro(K, S, [-0.95, 1.95, Z + 0.6], 0.5, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      var m = cleverModel(3, S), clock = 0, water = 0, col = new T.Color();
      var restB = B[1] + 0.85 - 0.065, touchB = B[1] + 0.85 - 0.015;
      K.on(function () {
        m = cleverModel(S.v, S);
        /* where the dripper is: on the scale, carried over, resting on the mug, then back */
        var px = A[0], py = A[1], st = S.step, f = S.f;
        function over(u) { px = H.lerp(A[0], B[0], H.ease(u)); py = H.lerp(A[1], 1.35, H.ease(clamp(u * 1.6))); }
        if (st === 2) { if (f < 0.4) over(f / 0.4); else { px = B[0]; py = H.lerp(1.35, restB, H.ease((f - 0.4) / 0.15)); } }
        else if (st === 3) { px = B[0]; py = restB; }
        else if (st === 4) { if (f < 0.4) { px = B[0]; py = restB; } else { var u = H.ease((f - 0.4) / 0.35); px = H.lerp(B[0], A[0], u); py = H.lerp(restB, A[1], u) + Math.sin(u * Math.PI) * 0.5; } }
        D.position.set(px, py, st >= 2 && !(st === 4 && f > 0.75) ? H.lerp(Z, B[2], clamp((px - A[0]) / (B[0] - A[0]))) : Z);
        D.getWorldPosition(dW);
        /* the rim pushes the ring up only when the dripper sits on the mug */
        var onMug = Math.abs(px - B[0]) < 0.01 && py < touchB + 0.001;
        var lift = onMug ? clamp((touchB - py) / 0.05) : 0;
        valve.position.y = lift * 0.05;
        var open = lift > 0.6;
        /* coffee level in the dripper and the mug */
        var fill = st === 0 ? clamp((f - 0.15) / 0.55) : 1;
        var drained = st < 2 ? 0 : st === 2 ? (open ? clamp((f - 0.55) / 0.45) * 0.35 : 0) : st === 3 ? 0.35 + 0.65 * clamp(f / 0.85) : 1;
        water = st === 0 ? 280 * fill : 280;
        clock = st < 1 ? 0 : st === 1 ? 30 + f * m.mins * 60 : st === 2 ? 30 + m.mins * 60 + (open ? clamp((f - 0.55) / 0.45) * m.drain * 0.35 : 0) : st === 3 ? 30 + m.mins * 60 + m.drain * (0.35 + 0.65 * clamp(f / 0.85)) : m.total;
        lq.set(0.23 + (0.66 * fill) * (1 - drained));
        var dark = st === 0 ? 0.15 + fill * 0.3 : st === 1 ? 0.45 + 0.4 * f * clamp(m.mins / 4) : clamp(0.45 + (m.tds - 1.1) * 0.9);
        C.brewColor(col, dark, st >= 1 ? m.E : null); lq.color(col);
        crust.visible = (st === 0 && fill > 0.3) || (st === 1 && f < 0.6);
        crust.position.y = lq.y - 0.03;
        bed.visible = st >= 2 && drained > 0.1; bed.scale.y = clamp(drained * 1.5) + 0.05; bed.position.y = 0.23 + 0.1 * bed.scale.y;
        lid.visible = st === 1 || (st === 0 && f > 0.92);
        lid.position.y = 1.0 + (st === 0 ? (1 - (f - 0.92) / 0.08) * 0.5 : 0);
        mug.fill(drained * 0.82, 0.004, S.t); mug.mat.color.copy(col); mug.topMat.color.copy(col);
        hole.set(dW.x, dW.y + 0.1, dW.z); mugTop.set(B[0], B[1] + 0.12 + 0.6 * drained, B[2]);
        out.set(hole, mugTop, open && drained < 0.97 ? 1 : 0, 0.028 * (1 - drained * 0.6));
        arrows.visible = open && drained < 0.97;
        /* kettle and spoon */
        var pouring = st === 0 && f > 0.12 && f < 0.7;
        kt.body.rotation.z += ((pouring ? -0.55 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.4 ? 1 : 0, 0.026);
        spoon.visible = st === 0 && f > 0.72 && f < 0.92;
        spoon.rotation.y += S.dt * 6;
      });
    }
  });

  /* ================= PRESS BREWER (AEROPRESS-STYLE) ================= */
  function aeroModel(mins, S) {
    var x = (S && S.x) || {}, temp = x.temp == null ? 88 : x.temp, inv = (x.method || 0) === 1, dose = 15, water = 220;
    var E = C.ext(C.x({ grind: 1, grind0: 1, temp: temp, temp0: 88, time: mins + 0.5, time0: 2, tk: 0.42 })) * (inv ? 1.01 : 0.98);
    return { mins: mins, temp: temp, inv: inv, E: E, tds: C.tds(E, dose, water - 2 * dose), total: 30 + mins * 60 + 25 };
  }
  H.item({
    id: 'aeropress', room: 'brew', e: '💉', n: '压杆冲煮器（爱乐压式）|Press brewer (AeroPress-style)',
    what: '一个像大针筒的塑料冲煮器：粉和热水在筒里泡 1–2 分钟，再用推杆把咖啡压过一张小圆滤纸，20–30 秒就压完。又快又干净，可以做出像手冲一样清爽，或者很浓、像浓缩一样的咖啡，也很适合带去旅行。|A plastic brewer like a big syringe: coffee and hot water steep in the chamber for 1–2 minutes, then the plunger pushes the coffee through a small round paper filter in 20–30 seconds. It is quick and clean, can make anything from a light, pour-over-like cup to a strong, espresso-like concentrate, and is great for travel.',
    how: '推杆的橡胶塞把筒密封住。往下压时，橡胶塞和咖啡之间的空气被压缩，压力把咖啡推过滤纸。压力只比大气高一点（远低于浓缩咖啡机），但比单靠重力快得多。浸泡时间和水温是主要的开关；常用比较低的水温（约 80–90 °C），味道更甜、更柔和。“倒置法”是先把推杆插进筒里、倒过来泡，咖啡就不会在浸泡时先滴下去。|The plunger\'s rubber seal closes the chamber. As you push, the air between the seal and the coffee is squeezed, and that pressure pushes the coffee through the paper. The pressure is only a little above normal air pressure (far below an espresso machine), but much faster than gravity alone. Steep time and water temperature are the main controls, and slightly cooler water (about 80–90 °C) is common for a sweeter, softer cup. In the "inverted method" the plunger goes in first and the brewer stands upside down, so no coffee drips out while it steeps.',
    nums: [['粉和水|Coffee and water', '约 15 g : 200–240 g|about 15 g : 200–240 g'], ['研磨|Grind', '中细|Medium-fine'], ['水温|Water', '约 80–95 °C|about 80–95 °C'], ['浸泡|Steep', '约 1–2 分钟|about 1–2 minutes'], ['压|Press', '约 20–30 秒，压到听见“嘶”声就停|about 20–30 s, stop at the hiss']],
    gear: '压杆冲煮器（筒、推杆、滤盖）、小圆滤纸、搅拌棒、热水、电子秤、结实的马克杯|Press brewer (chamber, plunger, filter cap), small paper filters, paddle, hot water, scale, sturdy mug',
    method: ['滤纸放进滤盖，用热水冲湿，拧到筒上，放在结实的杯子上。|Put a paper in the cap, rinse it, screw it onto the chamber and stand it on a sturdy mug.', '加入约 15 g 中细咖啡粉，倒入约 220 g 80–95 °C 的水。|Add about 15 g of medium-fine coffee and pour in about 220 g of water at 80–95 °C.', '搅拌约 10 秒，把推杆插进去一点点（形成真空，减少滴漏），浸泡 1–2 分钟。|Stir for about 10 seconds, put the plunger in just a little (the vacuum stops most dripping) and steep for 1–2 minutes.', '用稳定的力往下压，约 20–30 秒；听到“嘶”的一声就停。|Press down steadily for about 20–30 seconds; stop when you hear a hiss.', '倒置法：推杆先插进筒，倒过来放；加粉加水泡好后，拧上滤盖，扣上杯子一起翻过来再压。|Inverted: put the plunger in first and stand it upside down; after steeping, screw on the cap, put the mug on top, flip both over together and press.'],
    fixes: [['很难压下去|Very hard to press', '粉太细或太多，磨粗一点；不要用力过猛。|The grind is too fine or too much; go coarser and do not force it.'], ['淡、偏酸|Weak, sour', '泡久一点、水温高一点或磨细一点。|Steep longer, use hotter water, or grind finer.'], ['倒置时漏水|Leaks when inverted', '橡胶塞要插稳，倒置时别装太满。|Seat the plunger firmly and do not overfill when inverted.']],
    year: 2005, place: ['美国加州帕洛阿尔托|Palo Alto, USA', 37.44, -122.14],
    hist: '2005 年，美国发明家艾伦·阿德勒（Alan Adler）在加州设计了 AeroPress（爱乐压）。使用者很快发明了“倒置法”，从 2008 年起世界各地还每年举办用它冲咖啡的比赛。|In 2005 the American inventor Alan Adler designed the AeroPress in California. Users soon invented the "inverted method", and since 2008 there have been yearly brewing competitions with it around the world.',
    facts: ['压的时候是空气在推咖啡，所以最后会听到“嘶”的一声，那是空气穿过粉饼。|It is the air that pushes the coffee, which is why you hear a hiss at the end as air goes through the puck.', '压完把滤盖拿下，推一下，干干的粉饼就“砰”地掉进垃圾桶。|After pressing, take off the cap and push: the dry puck pops straight into the bin.'],
    safety: '用结实、够大的杯子，压的时候扶稳，不要用全身的力气压，杯子可能翻倒或破裂。倒置法要小心，翻转时热咖啡可能漏出来。|Use a strong, wide enough mug and hold it steady; do not lean your whole weight on it, the mug can tip or crack. Take care with the inverted method: hot coffee can leak when you flip it.',
    quiz: [['往下压时，是什么把咖啡推过滤纸？|When you press, what pushes the coffee through the filter?', ['被压缩的空气|Squeezed air', '电动泵|An electric pump', '磁铁|A magnet'], 0, '橡胶塞压缩上面的空气，空气推咖啡。|The seal squeezes the air above, and the air pushes the coffee.'], ['为什么要用“倒置法”？|Why use the inverted method?', ['浸泡时咖啡不会先滴下去|So coffee does not drip out while steeping', '让咖啡更热|To make it hotter', '不用滤纸|To skip the paper'], 0, '倒过来，滤盖在上面，水只能等着。|Upside down, the cap is on top, so the water has to wait.'], ['压的时候听到“嘶”声表示什么？|What does the hiss at the end mean?', ['空气开始穿过粉饼，压完了|Air is getting through the puck: you are done', '滤纸破了|The paper tore', '水开了|The water boiled'], 0, '咖啡已经压出来，剩下空气。|The coffee is out and only air is left.']],
    wiki: ['AeroPress', '爱乐压'], media: 'aeropress coffee brewing',
    ctrl: { n: '浸泡时间|Steep time', min: 0.5, max: 4, step: 0.25, val: 1.5, unit: 'min' },
    more: [{ id: 'temp', e: '🌡️', n: '水温|Water temperature', min: 75, max: 96, step: 1, val: 88, unit: '°C' }, { id: 'method', e: '🔄', n: '方法|Method', min: 0, max: 1, step: 1, val: 0, names: ['标准|Standard', '倒置|Inverted'] }],
    out: function (v, S) {
      var m = aeroModel(v, S);
      return [['总时间|Total time', mmss(m.total)], ['压|Press', '20–30 s'], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['粉和滤纸|Coffee + paper', '热水|Hot water', '浸泡|Steep', '空气压力|Air pressure', '一杯|A cup'],
    view: { cam: [2.6, 2.8, 6.4], at: [-0.2, 1.35, 0.3] }, powerAt: 1,
    steps: [
      { c: '滤纸放进滤盖冲湿，拧到筒上，放在马克杯上；加入约 15 g 中细咖啡粉。（倒置法：推杆先插进筒，倒过来放。）|Rinse a paper in the cap, screw it on and stand the chamber on a mug; add about 15 g of medium-fine coffee. (Inverted: plunger in first, brewer upside down.)', chain: 0, d: 7 },
      { c: '倒入约 220 g 80–95 °C 的热水，搅拌约 10 秒，让所有粉都湿透。|Pour in about 220 g of water at 80–95 °C and stir for about 10 seconds so all the coffee is wet.', chain: 1, cam: [2.0, 3.0, 5.4], at: [-0.3, 1.6, 0.3], d: 7 },
      { c: '浸泡 1–2 分钟。标准法把推杆插进一点点，形成真空，咖啡就不太滴；倒置法这时拧上滤盖，扣上杯子翻过来。显微镜：' + C.key.split('|')[0] + '。|Steep for 1–2 minutes. In the standard method the plunger goes in a little, and the vacuum stops most dripping; in the inverted method you screw on the cap and flip it onto the mug now. Microscope: ' + C.key.split('|')[1] + '.', chain: 2, d: 8 },
      { c: 'X 光：慢慢往下压 20–30 秒。橡胶塞压缩上面的空气（浅蓝），空气的压力把咖啡推过滤纸，粉留成一块粉饼。|X-ray: press down slowly for 20–30 seconds. The rubber seal squeezes the air above the coffee (light blue), and that pressure pushes the coffee through the paper, leaving a puck of grounds.', chain: 3, xray: true, cam: [2.6, 2.0, 5.0], at: [0.3, 1.15, 0.3], d: 8 },
      { c: '听到“嘶”一声就停：咖啡压完了。可以直接喝，也可以加热水或牛奶。|Stop at the hiss: the coffee is out. Drink it as it is, or top it up with hot water or milk.', chain: 4, d: 7 }
    ],
    sound: 'water', loud: function (S) { return S.step === 1 ? 0.5 : S.step === 3 ? 0.4 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d6d0c6', tile: '#eceef0' });
      var Z = 0.3, MB = [0.35, 0, Z];
      var mug = C.cup(K, MB, 0.46, 0.8, { saucer: false });
      var dark = M.plastic('#2d3035'), smoke = M.plastic('#8b8f95', { own: true, transparent: true, opacity: 0.42, depthWrite: false });
      /* the chamber + cap (P), origin at the bottom of the cap */
      var P = K.group([MB[0], 0.625, Z]);
      K.cyl(0.33, 0.33, 1.25, smoke, [0, 0.725, 0], { p: P, open: true, shell: true });
      K.torus(0.335, 0.022, dark, [0, 1.35, 0], { p: P, rx: Math.PI / 2 });
      K.cyl(0.37, 0.37, 0.07, dark, [0, 0.14, 0], { p: P, shell: true });
      K.cyl(0.58, 0.58, 0.05, dark, [0, 0.2, 0], { p: P, seg: 6 });
      for (var n = 1; n <= 4; n++) {
        K.torus(0.045, 0.008, M.white(), [Math.sin(0.4) * 0.335, 0.32 + n * 0.17, Math.cos(0.4) * 0.335], { p: P, ry: 0.4 });
        K.text(String(n), 0.07, 0.07, [Math.sin(0.4) * 0.34, 0.32 + n * 0.17, Math.cos(0.4) * 0.34], { p: P, ry: 0.4, color: '#ffffff' });
      }
      var capG = K.group([0, 0, 0], { p: P });
      K.cyl(0.37, 0.37, 0.1, dark, [0, 0.05, 0], { p: capG });
      for (var r = 0; r < 12; r++) K.box(0.03, 0.1, 0.02, dark, [Math.cos(r * 0.524) * 0.37, 0.05, Math.sin(r * 0.524) * 0.37], { p: capG, ry: -r * 0.524, r: 0.005 });
      K.cyl(0.31, 0.31, 0.01, CM.paper, [0, 0.105, 0], { p: capG });
      /* liquid, puck and the air cushion, all inside P */
      var cof = K.cyl(0.32, 0.32, 1, M.gloss('#3a1d0d', { own: true, transparent: true, opacity: 0.92 }), [0, 0.5, 0], { p: P, cast: false });
      var puck = K.cyl(0.31, 0.31, 1, CM.grounds, [0, 0.15, 0], { p: P });
      var air = K.cyl(0.31, 0.31, 1, M.glass('#9fd6ff', 0.4), [0, 1, 0], { p: P });
      K.onlyXray(air);
      var airArrows = K.group([0, 0, 0], { p: P });
      [-0.15, 0, 0.15].forEach(function (x) { K.arrow([x, 0.15, 0.12], [x, -0.12, 0.12], '#2f9be8', 0.02, { p: airArrows }); });
      K.onlyXray(airArrows);
      airArrows.traverse(function (o) { if (o.material) { o.material.depthTest = false; o.renderOrder = 8; } });
      K.particles(60, '#4a2a17', 0.055, function (i, v, S2) {
        if (lb - la < 0.08 || S2.step > 3 || (S2.step === 3 && S2.f > 0.85)) return false;
        var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.27;
        v.set(Math.cos(a) * q, la + 0.03 + rnd(i + 2) * (lb - la - 0.06) + Math.sin(S2.t * 1.3 + i) * 0.015, Math.sin(a) * q);
      }, { o: 1, p: P });
      /* the plunger, positioned by hand each frame */
      var PL = K.group([0, 0, 0]);
      K.cyl(0.315, 0.315, 0.1, M.rubber('#3d4146'), [0, 0.05, 0], { p: PL });
      K.cyl(0.29, 0.29, 1.25, smoke, [0, 0.725, 0], { p: PL, open: true, shell: true });
      K.cyl(0.29, 0.29, 0.02, dark, [0, 0.11, 0], { p: PL });
      K.cyl(0.42, 0.42, 0.06, dark, [0, 1.38, 0], { p: PL });
      /* the cap lying on the counter in the inverted method */
      var looseCap = K.group([-1.55, 0, Z + 0.7]);
      K.cyl(0.37, 0.37, 0.1, dark, [0, 0.05, 0], { p: looseCap });
      K.cyl(0.31, 0.31, 0.01, CM.paper, [0, 0.105, 0], { p: looseCap });
      /* coffee out of the cap */
      var jet = C.stream(K, [MB[0], 0.6, Z], [MB[0], 0.12, Z], '#3a1d0d', 0.03);
      var dripsP = drips(K, 6, '#3a1d0d', 0.06, [MB[0], 0.6, Z], function () { return 0.12 + mugLv * 0.6; }, function (S2) { return std && (S2.step === 1 || (S2.step === 2 && S2.f < 0.2)); }, function () { return 0.5; });
      K.label('空气被压缩|Squeezed air', [MB[0] + 0.75, 1.75, Z], { xray: true, from: 3, to: 3 });
      K.label('滤纸|Paper filter', [MB[0] + 0.75, 0.75, Z + 0.3], { xray: true, from: 3, to: 3 });
      K.label('橡胶塞|Rubber seal', [MB[0] - 0.75, 2.2, Z + 0.2], { from: 2, to: 2 });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f < 0.3 || S2.f > 0.8) return false; var u = H.frac(S2.t + rnd(i)); v.set(openX + (rnd(i + 1) - 0.5) * 0.25, openY + 0.9 - u * 0.9, Z + (rnd(i + 2) - 0.5) * 0.25); }, { o: 1 });
      var kt = C.kettle(K, [-0.95, 2.35, Z]); kt.g.scale.setScalar(0.8);
      var stream = C.pour(K), target = new T.Vector3();
      var paddle = K.group([0, 0, 0]);
      K.box(0.05, 1.1, 0.02, dark, [0, 0.55, 0], { p: paddle, r: 0.01 });
      K.box(0.2, 0.25, 0.02, dark, [0, 0.1, 0], { p: paddle, r: 0.01 });
      C.micro(K, S, [-1.15, 1.25, Z + 0.7], 0.5, function (S2) { return S2.step === 2; }, function () { return clamp(m.E / 24) * (S.step === 2 ? 0.4 + 0.6 * S.f : 1); });
      var m = aeroModel(1.5, S), std = true, la = 0.12, lb = 0.12, mugLv = 0, openX = MB[0], openY = 2, col = new T.Color();
      var FILL = 0.85, INV_P = 2.53;
      K.on(function () {
        m = aeroModel(S.v, S); std = !m.inv;
        var st = S.step, f = S.f, rot = 0, sealY = 1.3, attached = true, flipU = 0, pourU = st === 0 ? 0 : st === 1 ? clamp(S.f / 0.55) : 1;
        if (std) { P.position.set(MB[0], 0.625, Z); attached = st >= 3 || (st === 2 && f > 0.15); sealY = st === 3 ? H.lerp(1.3, 0.24, H.ease(clamp(f / 0.85))) : st === 4 ? 0.24 : 1.3; }
        else {
          flipU = st < 2 ? 0 : st === 2 ? H.ease(clamp((f - 0.55) / 0.4)) : 1;
          rot = Math.PI * (1 - flipU);
          P.position.set(H.lerp(-0.85, MB[0], flipU), H.lerp(INV_P, 0.625, flipU) + Math.sin(flipU * Math.PI) * 0.6, Z);
          sealY = st === 3 ? H.lerp(1.12, 0.24, H.ease(clamp(f / 0.85))) : st === 4 ? 0.24 : 1.12;
        }
        P.rotation.z = rot;
        /* cap: on the chamber, or lying on the counter until it is screwed on (inverted) */
        var capOn = std || st > 2 || (st === 2 && f > 0.42);
        capG.position.y = std || st > 2 ? 0 : -H.ease(clamp((0.42 - f) / 0.12)) * 0.6;
        capG.visible = std || st > 2 || (st === 2 && f > 0.3);
        looseCap.visible = !std && !capG.visible;
        /* plunger: in the chamber at sealY, or standing on the counter (standard method, early steps) */
        if (attached) {
          var s = Math.sin(rot), c = Math.cos(rot);
          var lift = std && st === 2 ? (1 - H.ease(clamp((f - 0.15) / 0.25))) * 1.2 : 0;
          PL.position.set(P.position.x - s * (sealY + lift), P.position.y + c * (sealY + lift), Z); PL.rotation.z = rot;
        } else { PL.position.set(-0.85, 0, Z + 0.1); PL.rotation.z = 0; }
        if (std && st === 2 && f <= 0.15) { PL.position.set(MB[0], 0.625 + 1.3 + 1.2, Z); }
        /* the liquid column inside P (local y from la to lb) */
        var fillLen = FILL * pourU, top0;
        var pressOut = 0;
        if (std || flipU >= 1) {
          var puckH = st >= 3 ? 0.04 + 0.08 * clamp(f / 0.7) * (st === 3 ? 1 : 0) + (st === 4 ? 0.12 : 0) : 0;
          la = 0.12 + puckH; top0 = 0.12 + fillLen;
          lb = Math.min(top0, sealY - (st >= 3 ? 0.2 : 0.15));
          pressOut = st >= 3 ? clamp((top0 - lb) / FILL) : 0;
          if (st === 4) pressOut = 1;
          lb = Math.max(lb, la);
          puck.visible = puckH > 0.01; puck.scale.y = Math.max(0.01, puckH); puck.position.y = 0.12 + puckH / 2;
        } else {
          var a0 = 1.12 - fillLen, b0 = 1.12, a1 = 0.12, b1 = 0.12 + FILL;
          la = H.lerp(a0, a1, flipU); lb = H.lerp(b0, b1, flipU); puck.visible = false;
        }
        cof.visible = lb - la > 0.01; cof.scale.y = Math.max(0.001, lb - la); cof.position.y = (la + lb) / 2;
        var dk = st === 0 ? 0.2 : st === 1 ? 0.25 + 0.3 * f : clamp(0.5 + (m.tds - 1.2) * 0.7);
        C.brewColor(cof.material.color, dk, st >= 2 ? m.E : null);
        if (st <= 1 && pourU < 0.3) cof.material.color.lerp(col.set('#8fc8f0'), 0.5);
        /* air between seal and coffee (X-ray) */
        var airOn = st === 3 && lb > la && sealY - lb > 0.02;
        air.scale.y = Math.max(0.001, sealY - lb); air.position.y = (sealY + lb) / 2; air.visible = S.xray && airOn;
        airArrows.position.y = lb + 0.05 + H.frac(S.t * 1.2) * 0.12; airArrows.visible = S.xray && airOn;
        /* mug */
        var preDrip = std && st >= 1 ? 0.04 * (st === 1 ? f : 1) : 0;
        mugLv = clamp(preDrip + pressOut * 0.78);
        mug.fill(mugLv, 0.004, S.t); C.brewColor(mug.mat.color, clamp(0.55 + (m.tds - 1.2) * 0.7), m.E); mug.topMat.color.copy(mug.mat.color).lerp(col.set('#b07a48'), 0.3);
        jet.set(st === 3 && f < 0.88 ? 1 : 0, 1);
        /* kettle and paddle aim at the open top */
        openX = std ? MB[0] : -0.85; openY = std ? 0.625 + 1.35 : INV_P - 0.1;
        kt.g.position.set(std ? -0.95 : -1.95, std ? 2.35 : 2.8, Z); kt.g.scale.setScalar(std ? 0.8 : 0.72);
        var pouring = st === 1 && f < 0.5;
        kt.body.rotation.z += ((pouring ? -0.55 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        target.set(openX - 0.05, openY - 0.2, Z);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.4 ? 1 : 0, 0.024);
        paddle.visible = st === 1 && f > 0.55 && f < 0.95;
        paddle.position.set(openX, openY - 0.75, Z); paddle.rotation.y += S.dt * 7;
      });
    }
  });

  /* ================= SIPHON (VACUUM) BREWER ================= */
  function siphonModel(sec, S) {
    var x = (S && S.x) || {}, heat = x.heat || 2, temp = [88, 91, 94][heat - 1], dose = 20, water = 300;
    var E = C.ext(C.x({ grind: 1, grind0: 1, temp: temp, temp0: 91, time: sec + 45, time0: 105, tk: 0.45 }));
    return { sec: sec, heat: heat, temp: temp, E: E, tds: C.tds(E, dose, water - 2 * dose), total: 220 + sec + 45 };
  }
  H.item({
    id: 'siphon', room: 'brew', e: '⚗️', n: '虹吸壶|Siphon (vacuum) brewer',
    what: '像化学实验一样的咖啡壶：下面的玻璃球装水，加热后水自己“爬”上上面的玻璃壶，和咖啡粉一起泡约 1 分钟；关火后，咖啡又被“吸”回下面的球里，穿过布滤网。咖啡干净、香、很热，过程也很好看。|A coffee maker that looks like a chemistry set. Water in the lower glass globe is heated and climbs by itself into the upper chamber, where it steeps with the coffee for about a minute; when the heat is removed, the coffee is sucked back down into the globe through a cloth filter. The cup is clean, aromatic and hot, and it is fun to watch.',
    how: '下球加热时，里面的水汽越来越多，水面上的压力变大，把水从长管推上上壶（只留一点在下面）。上壶的水温由火力控制，咖啡在这里浸泡。关火后，下球的水汽冷下来又变回水，球里的压力变得比外面低（部分真空），外面的大气压把上面的咖啡压下来，穿过布滤网流回下球，这叫“下压”或“回流”。|As the lower globe heats, more and more water vapour builds up above the water and the pressure grows, pushing the water up the long tube into the upper chamber (a little stays below). The heat setting controls the temperature up top, where the coffee steeps. When the heat is removed, the vapour in the globe cools and turns back into water, so the pressure inside drops below the air outside (a partial vacuum). The outside air pressure then pushes the coffee down through the cloth filter into the globe: the "drawdown".',
    nums: [['比例|Ratio', '1:14–1:16（20 g : 300 g）|1:14–1:16 (20 g : 300 g)'], ['研磨|Grind', '中到中细|Medium to medium-fine'], ['上壶水温|Upper chamber', '约 88–94 °C|about 88–94 °C'], ['浸泡|Steep', '约 1 分钟（45–90 秒）|about 1 minute (45–90 s)'], ['下压|Drawdown', '约 30–60 秒|about 30–60 s']],
    gear: '虹吸壶（下球、上壶、布滤网）、热源（卤素灯炉、酒精灯或小瓦斯炉）、竹搅拌棒、电子秤|Siphon (globe, upper chamber, cloth filter), heat source (halogen beam heater, spirit lamp or small gas burner), bamboo paddle, scale',
    method: ['下球装 300 g 热水（省时间），擦干外面。布滤网装进上壶，挂钩扣在长管底。|Fill the globe with 300 g of hot water (it saves time) and dry the outside. Fit the cloth filter in the upper chamber and hook the chain to the bottom of the tube.', '开火，上壶斜插着；水开始冒大泡时，把上壶插直、压紧。|Turn on the heat with the upper chamber resting at an angle; when big bubbles start, seat it straight and firmly.', '水上到上壶后，把火调小，加入 20 g 咖啡粉，轻轻搅拌，让粉全部湿透。|When the water has risen, turn the heat down, add 20 g of coffee and stir gently until all of it is wet.', '浸泡约 1 分钟，再轻搅一下后关火（或移开热源）。|Steep for about 1 minute, give one more gentle stir, then remove the heat.', '咖啡在 30–60 秒内被吸回下球，上面留下一个圆顶形的粉饼。拔下上壶，倒出咖啡。|The coffee is pulled back down in 30–60 seconds, leaving a dome of grounds on top. Lift off the upper chamber and pour.'],
    fixes: [['下压很慢或停住|Drawdown is slow or stalls', '粉太细或搅太多，把滤网塞住；磨粗一点、少搅。|The grind is too fine or it was stirred too much, clogging the filter; go coarser and stir less.'], ['苦、涩|Bitter, harsh', '火太大让上壶太热，或泡太久；调小火、缩短时间。|Too much heat made the top too hot, or it steeped too long; lower the heat and shorten the time.'], ['水上不去|Water will not rise', '上壶没插紧漏气，检查橡胶圈。|The upper chamber is not sealed; check the rubber gasket.']],
    year: 1830, place: ['德国柏林|Berlin, Germany', 52.52, 13.4],
    hist: '真空式咖啡壶最早的一种一般认为是 1830 年代柏林的一位发明者做的；1840 年代苏格兰和法国也出现了改进的版本。20 世纪它在日本的咖啡馆里很受欢迎，所以今天很多人叫它“虹吸壶”。|One of the first vacuum coffee makers is generally credited to an inventor in Berlin in the 1830s; improved versions appeared in Scotland and France in the 1840s. In the 20th century it became a favourite of Japanese cafés, which is why many people know it today as the "siphon".',
    facts: ['名字叫“虹吸”，其实主要是水汽压力和大气压在推水，不是真正的虹吸原理。|It is called a "siphon", but it is really vapour pressure and air pressure doing the work, not a true siphon.', '下球里总会留一点水没上去，因为长管的底端离球底还有一点距离。|A little water always stays in the globe, because the bottom of the tube stops just above the bottom.'],
    safety: '玻璃很烫又薄，只拿手柄或支架；下球外面要擦干才加热，不然可能裂。关火后不要马上拔上壶，等咖啡全部下来。|The glass is thin and very hot: hold only the handle or stand. Dry the outside of the globe before heating or it can crack. Do not pull off the upper chamber until all the coffee has come down.',
    quiz: [['是什么把水推上上壶？|What pushes the water up into the upper chamber?', ['下球里水汽的压力|Vapour pressure in the globe', '电动泵|An electric pump', '磁铁|A magnet'], 0, '加热让水汽变多、压力变大。|Heating makes more vapour and more pressure.'], ['关火后咖啡为什么会流回下球？|Why does the coffee go back down when the heat is removed?', ['下球的水汽冷下来，压力变低|The vapour in the globe cools and the pressure drops', '咖啡变重了|The coffee gets heavier', '滤网把它推下去|The filter pushes it'], 0, '外面的大气压把咖啡压下去。|The outside air pressure pushes the coffee down.'], ['虹吸壶通常泡多久？|How long does a siphon usually steep?', ['约 1 分钟|About 1 minute', '约 1 小时|About 1 hour', '约 5 秒|About 5 seconds'], 0, '常见是 45–90 秒。|45–90 seconds is common.']],
    wiki: ['Vacuum coffee maker', '虹吸式咖啡壶'], media: 'siphon vacuum coffee maker',
    ctrl: { n: '浸泡时间|Steep time', min: 20, max: 180, step: 5, val: 60, unit: 's' },
    more: [{ id: 'heat', e: '🔥', n: '火力|Heat', min: 1, max: 3, step: 1, val: 2, names: HEAT }],
    out: function (v, S) {
      var m = siphonModel(v, S);
      return [['上壶水温|Upper chamber', '约 ' + m.temp + ' °C|about ' + m.temp + ' °C'], ['总时间|Total time', mmss(m.total)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['加热|Heat', '水汽压力|Vapour pressure', '浸泡|Steep', '真空下压|Vacuum drawdown', '一壶|The pot'],
    view: { cam: [2.6, 2.8, 6.6], at: [0, 1.65, 0.3] }, powerAt: 0,
    steps: [
      { c: '下球装 300 g 水，上壶装好布滤网，插紧。开火：水慢慢变热，球底开始冒泡。|Fill the globe with 300 g of water, fit the upper chamber with its cloth filter and seal it. Heat: the water warms and bubbles start at the bottom.', chain: 0, d: 7 },
      { c: 'X 光：水汽的压力（橙色）压在水面上，把水从长管推上上壶；只留一点水在下面。|X-ray: the vapour pressure (orange) presses on the water and pushes it up the tube into the upper chamber; a little stays below.', chain: 1, xray: true, d: 8 },
      { c: '火调小，加入 20 g 咖啡粉，用竹棒轻轻搅拌，浸泡约 1 分钟。上面一层泡沫，中间是粉，下面是咖啡。|Turn the heat down, add 20 g of coffee, stir gently with a bamboo paddle and steep for about 1 minute: foam on top, grounds in the middle, coffee below.', chain: 2, cam: [2.0, 3.1, 4.6], at: [0, 2.35, 0.3], d: 8 },
      { c: 'X 光：关火。下球的水汽冷下来变回水，压力变低（部分真空），外面的空气把咖啡压回下球，穿过布滤网（蓝色箭头）。|X-ray: heat off. The vapour in the globe cools back into water and the pressure drops (a partial vacuum), so the outside air pushes the coffee down through the cloth filter (blue arrows).', chain: 3, xray: true, d: 8 },
      { c: '约 30–60 秒全部下来，上面留下一个圆顶形的粉饼，代表萃取均匀。拔下上壶，倒出咖啡。显微镜：' + C.key.split('|')[0] + '。|In about 30–60 seconds it is all down, leaving a neat dome of grounds on top, a sign of even extraction. Lift off the top and pour. Microscope: ' + C.key.split('|')[1] + '.', chain: 4, d: 8 }
    ],
    sound: 'boil', loud: function (S) { return S.step <= 1 ? 0.6 : S.step === 2 ? 0.3 : S.step === 3 ? 0.2 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d7cfc3', tile: '#eceae6' });
      var Z = 0.3, chrome = M.chrome(), glass = M.glass('#eaf6ff', 0.32);
      /* stand: base plate, rod and clamp */
      K.box(1.5, 0.08, 1.15, M.metal('#34373c'), [-0.1, 0.04, Z - 0.05], { r: 0.03 });
      K.cyl(0.045, 0.05, 2.0, chrome, [-0.75, 1.08, Z - 0.35]);
      K.rod([-0.75, 1.78, Z - 0.35], [-0.15, 1.78, Z - 0.08], 0.035, chrome);
      K.torus(0.2, 0.03, chrome, [0, 1.78, Z], { rx: Math.PI / 2 });
      /* halogen beam heater */
      var bur = K.group([0, 0.08, Z]);
      K.box(0.86, 0.32, 0.86, M.black(), [0, 0.16, 0], { p: bur, r: 0.1, shell: true });
      K.cyl(0.34, 0.34, 0.02, M.glass('#3a2a22', 0.7), [0, 0.33, 0], { p: bur });
      var lampM = M.glow('#ffb347', 0);
      K.ball(0.12, lampM, [0, 0.22, 0], { p: bur });
      K.cyl(0.26, 0.2, 0.08, M.metal('#c9cdd2'), [0, 0.14, 0], { p: bur });
      var halo = K.glow([0, 0.48, Z], '#ffb347', 1.2);
      var beam = K.beam([0, 0.42, Z], [0, 0.72, Z], 0.38, '#ffcf7a');
      K.cyl(0.07, 0.07, 0.06, M.metal('#9aa0a8'), [0.25, 0.18, 0.44], { p: bur, rx: Math.PI / 2 });
      K.screen(0.32, 0.12, function (x, W, Hh) {
        x.fillStyle = '#100806'; x.fillRect(0, 0, W, Hh);
        x.fillStyle = hot > 0.05 ? '#ffb05a' : '#4a2a1a'; x.font = '700 ' + Hh * 0.7 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(Math.round(tempNow) + '°C', W / 2, Hh * 0.55);
      }, [-0.15, 0.18, 0.435], { p: bur });
      /* lower globe */
      var LG = K.group([0, 0, Z]), prof = [[0.001, 0.55]];
      for (var a = -80; a <= 72; a += 8) prof.push([0.55 * Math.cos(a * Math.PI / 180), 1.1 + 0.55 * Math.sin(a * Math.PI / 180)]);
      prof.push([0.17, 1.65], [0.17, 1.84], [0.19, 1.86]);
      K.lathe(prof, glass, null, { p: LG });
      var lprof = [];
      for (var b = -86; b <= 66; b += 8) lprof.push([0.53 * Math.cos(b * Math.PI / 180), 1.1 + 0.53 * Math.sin(b * Math.PI / 180)]);
      var low = vessel(K, LG, lprof, '#59b7f0', { op: 0.6 });
      K.tube([[0.5, 1.35, 0], [0.82, 1.4, 0], [0.86, 0.95, 0], [0.54, 0.85, 0]], 0.05, M.plastic('#2a2a2a'), { p: LG, seg: 30 });
      /* upper chamber with tube, gasket, cloth filter and chain */
      var UG = K.group([0, 0, Z]);
      K.cyl(0.055, 0.055, 1.35, glass, [0, 1.3, 0], { p: UG, open: true });
      K.cyl(0.19, 0.16, 0.18, M.rubber('#2b2b2e'), [0, 1.8, 0], { p: UG });
      K.lathe([[0.055, 1.9], [0.2, 1.95], [0.36, 2.04], [0.42, 2.2], [0.42, 3.05], [0.45, 3.08]], glass, null, { p: UG });
      K.torus(0.44, 0.014, M.glass('#ffffff', 0.5), [0, 3.07, 0], { p: UG, rx: Math.PI / 2 });
      K.cyl(0.21, 0.21, 0.025, M.fabric('#efe8dc'), [0, 1.99, 0], { p: UG });
      K.torus(0.21, 0.015, chrome, [0, 1.99, 0], { p: UG, rx: Math.PI / 2 });
      K.tube([[0.02, 1.98, 0], [0.02, 1.4, 0.01], [0.015, 0.8, 0], [0.02, 0.62, 0]], 0.008, chrome, { p: UG, seg: 30 });
      K.ball(0.035, chrome, [0.02, 0.6, 0], { p: UG });
      var tubeW = K.cyl(0.04, 0.04, 1, M.water(0.75), [0, 1.3, 0], { p: UG });
      var up = vessel(K, UG, [[0.06, 1.95], [0.2, 1.98], [0.35, 2.07], [0.4, 2.2], [0.4, 3.0]], '#59b7f0', { op: 0.7 });
      var foam = K.cyl(0.4, 0.4, 0.07, M.matte('#c8a27a'), [0, 2.6, 0], { p: UG });
      var dome = K.lathe([[0.001, 0.0], [0.2, 0.0], [0.33, 0.06], [0.37, 0.12], [0.3, 0.2], [0.15, 0.25], [0.001, 0.26]], CM.grounds, [0, 2.0, 0], { p: UG });
      K.particles(70, '#4a2a17', 0.06, function (i, v, S2) {
        if (!(S2.step === 2 || (S2.step === 3 && up.y > 2.15))) return false;
        if (S2.step === 2 && S2.f < 0.12) return false;
        var aa = rnd(i) * 6.28 + S2.t * (S2.step === 2 ? 0.8 : 0), q = Math.sqrt(rnd(i + 1)) * 0.36, y = 2.05 + rnd(i + 2) * (up.y - 2.12);
        v.set(Math.cos(aa) * q, y, Z + Math.sin(aa) * q);
      }, { o: 1 });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 2 || S2.f > 0.2) return false; var u = H.frac(S2.t + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.3, 3.5 - u * 0.9, Z + (rnd(i + 2) - 0.5) * 0.3); }, { o: 1 });
      /* bubbles: boiling in the globe, then vapour rising through the upper chamber */
      K.particles(40, '#ffffff', 0.08, function (i, v, S2) {
        if (hot < 0.3 || low.y < 0.62) return false;
        var u = H.frac(S2.t * (0.6 + rnd(i) * 0.5) + rnd(i + 1)), aa = rnd(i + 2) * 6.28, q = Math.sqrt(rnd(i + 3)) * 0.3 * (1 - u * 0.5);
        if (i > 40 * hot * (S2.step === 0 ? S2.f : 1)) return false;
        v.set(Math.cos(aa) * q, 0.62 + u * (low.y - 0.62), Z + Math.sin(aa) * q);
      }, { tex: 'drop', o: 0.9 });
      K.particles(30, '#ffffff', 0.07, function (i, v, S2) {
        if (!(S2.step === 1 || S2.step === 2) || up.y < 2.1) return false;
        var u = H.frac(S2.t * 0.8 + rnd(i)), aa = rnd(i + 2) * 6.28, q = Math.sqrt(rnd(i + 3)) * 0.12;
        v.set(Math.cos(aa) * q, 1.98 + u * (up.y - 1.98), Z + Math.sin(aa) * q);
      }, { tex: 'drop', o: 0.8 });
      /* X-ray arrows: vapour pressure down on the water, then the vacuum pulling the coffee down */
      var push = K.group([0, 0, Z]);
      [-0.22, 0, 0.22].forEach(function (x) { K.arrow([x, 1.5, 0.15], [x, 1.25, 0.15], '#ff7a2a', 0.022, { p: push }); });
      K.arrow([0.1, 0.9, 0.1], [0.1, 1.6, 0.1], '#3aa0ff', 0.022, { p: push });
      var pull = K.group([0, 0, Z]);
      [-0.2, 0, 0.2].forEach(function (x) { K.arrow([x, 2.55, 0.25], [x, 2.15, 0.25], '#3aa0ff', 0.022, { p: pull }); });
      K.arrow([0.12, 1.7, 0.1], [0.12, 1.0, 0.1], '#3aa0ff', 0.022, { p: pull });
      [push, pull].forEach(function (g) { K.onlyXray(g); g.traverse(function (o) { if (o.material) { o.material.depthTest = false; o.renderOrder = 8; } }); });
      K.label('水汽压力|Vapour pressure', [0.75, 1.45, Z + 0.2], { xray: true, from: 1, to: 1 });
      K.label('部分真空|Partial vacuum', [0.75, 1.1, Z + 0.2], { xray: true, from: 3, to: 3 });
      K.label('布滤网|Cloth filter', [-0.7, 2.05, Z + 0.3], { from: 2, to: 4 });
      K.label('卤素灯加热|Halogen heater', [0.75, 0.35, Z + 0.5], { from: 0, to: 0 });
      /* bamboo paddle */
      var paddle = K.group([0.05, 2.35, Z]);
      K.box(0.05, 1.2, 0.02, M.wood('#d1b07a'), [0, 0.6, 0], { p: paddle, r: 0.01 });
      K.box(0.16, 0.32, 0.02, M.wood('#d1b07a'), [0, 0.05, 0], { p: paddle, r: 0.02 });
      var cup = C.cup(K, [1.35, 0, Z + 0.95], 0.34, 0.5);
      C.micro(K, S, [-1.25, 2.4, Z + 0.4], 0.5, function (S2) { return S2.step === 4; }, function () { return clamp(m.E / 24); });
      var m = siphonModel(60, S), hot = 0, tempNow = 25, col = new T.Color(), water = new T.Color('#59b7f0');
      K.on(function () {
        m = siphonModel(S.v, S);
        var st = S.step, f = S.f;
        var heatOn = st <= 2;
        hot += ((heatOn ? (st === 2 ? 0.55 + 0.15 * m.heat : 1) : 0) - hot) * Math.min(1, S.dt * 2.5);
        lampM.emissiveIntensity = hot * 2.2; halo.material.opacity = hot * 0.85; beam.material.opacity = hot * 0.25;
        tempNow = st === 0 ? 30 + 62 * f : st === 1 ? 92 + 4 * f : st === 2 ? m.temp : st === 3 ? m.temp - 8 * f : 80;
        /* how much of the water is up top (0..1) */
        var rise = st === 1 ? H.ease(clamp((f - 0.15) / 0.65)) : st === 2 ? 1 : st === 3 ? 1 - H.ease(clamp((f - 0.1) / 0.75)) : st === 4 ? 0 : 0;
        var upF = 0.88 * rise, lowF = 1 - upF;
        low.set(0.57 + 0.62 * Math.pow(lowF, 0.85));
        up.set(upF > 0.01 ? 1.95 + 0.82 * upF + (st === 2 ? 0.05 : 0) : 1.9);
        var coffeeDown = st === 3 ? clamp((f - 0.1) / 0.75) : st === 4 ? 1 : 0;
        C.brewColor(col, clamp(0.45 + (m.tds - 1.2) * 0.8), m.E);
        var lowC = col.clone().lerp(water, 1 - coffeeDown); low.color(lowC);
        low.mat.opacity = low.topMat.opacity = 0.6 + 0.35 * coffeeDown;
        var upC = st <= 1 ? water : col.clone().lerp(water, st === 2 ? clamp(1 - f * 1.5) * 0.6 : 0); up.color(upC);
        up.mat.opacity = up.topMat.opacity = st <= 1 ? 0.6 : 0.9;
        tubeW.visible = (st === 1 && f > 0.15 && f < 0.85) || (st === 3 && coffeeDown > 0 && coffeeDown < 0.98);
        tubeW.material.color.copy(st === 3 ? col : water);
        tubeW.scale.y = 1.35; tubeW.position.y = 1.3;
        foam.visible = st === 2 && f > 0.15; foam.position.y = up.y - 0.02;
        dome.visible = st === 4 || (st === 3 && coffeeDown > 0.6); dome.scale.y = st === 4 ? 1 : clamp((coffeeDown - 0.6) / 0.4) + 0.05;
        paddle.visible = st === 2 && f > 0.15 && f < 0.9; paddle.rotation.y += S.dt * 5; paddle.position.y = 2.15;
        push.visible = S.xray && st === 1; pull.visible = S.xray && st === 3;
        push.children.forEach(function (ar, j) { if (j < 3) ar.position.y = -H.frac(S.t * 0.8 + j * 0.3) * 0.08; });
        pull.children.forEach(function (ar, j) { ar.position.y = -H.frac(S.t * 0.8 + j * 0.3) * 0.12; });
        UG.visible = !(st === 4 && f > 0.55);
        cup.fill(st === 4 ? clamp((f - 0.55) * 2.5) * 0.8 : 0, 0.003, S.t); cup.mat.color.copy(col); cup.topMat.color.copy(col);
      });
    }
  });

  /* ================= STOVETOP PERCOLATOR ================= */
  function percModel(mins, S) {
    var x = (S && S.x) || {}, heat = x.heat || 2, hf = [0.85, 1, 1.15][heat - 1];
    var E = 28 * (1 - Math.exp(-1.25 * Math.pow(mins / 5 * hf, 0.6)));
    var cpm = [3, 5, 8][heat - 1];
    return { mins: mins, heat: heat, E: E, cycles: Math.round(mins * cpm), tds: C.tds(E, 40, 700 - 2 * 40), temp: ['约 90 °C|about 90 °C', '约 95 °C|about 95 °C', '接近沸腾|Near boiling'][heat - 1] };
  }
  H.item({
    id: 'percolator', room: 'brew', e: '🫖', n: '炉上渗滤壶|Stovetop percolator',
    what: '一种老式的金属咖啡壶：放在炉上煮，壶里的水被反复推上中间的管子，洒在上面装粉的篮子里，再滴回壶底，一圈又一圈。顶上的玻璃小盖可以看到咖啡“噗噗”地冒上来。咖啡很热、很浓，但很容易煮过头变苦。|An old-style metal coffee pot that sits on the stove. The water is pushed up a central tube again and again, sprinkles over a basket of grounds at the top and drips back to the bottom, round and round. Through the little glass knob on the lid you can see the coffee bubbling up. It makes hot, strong coffee, but it is easy to overdo and turn bitter.',
    how: '壶底中间管子的宽脚下面，水先沸腾；蒸汽泡把一小股热水推上管子，从顶上喷出，打在玻璃盖上，散在篮子的多孔盖上，再穿过咖啡粉滴回去。因为已经煮好的咖啡又会一次次穿过粉，而且接近沸腾，萃取会一直增加，时间长就过度萃取，变苦、变涩。所以要用小火、粗粉，时间控制在约 6–8 分钟。|Under the wide foot of the central tube, the water boils first; steam bubbles push a small gush of hot water up the tube, it spurts out of the top against the glass knob, spreads over the perforated cover of the basket and drips back through the grounds. Because the brewed coffee goes through the grounds again and again, close to boiling, extraction keeps rising, and if it runs too long it over-extracts and turns bitter and harsh. So use gentle heat, a coarse grind and about 6–8 minutes.',
    nums: [['比例|Ratio', '约 1:15–1:18（40 g : 700 ml）|about 1:15–1:18 (40 g : 700 ml)'], ['研磨|Grind', '粗，像粗海盐|Coarse, like coarse sea salt'], ['火力|Heat', '小到中火，看到慢慢冒泡就好|Low to medium: a slow, steady perk'], ['时间|Time', '开始冒泡后约 6–8 分钟|about 6–8 minutes once it starts perking']],
    gear: '炉上渗滤壶（壶、中管、粉篮、多孔盖、玻璃顶盖）、粗研磨咖啡、炉子|Stovetop percolator (pot, tube, basket, spreader cover, glass knob), coarse coffee, stove',
    method: ['壶里加冷水，水位在粉篮下面。|Fill the pot with cold water, below the basket.', '粉篮装在中管上，放入约 40 g 粗咖啡粉，盖上多孔盖，再盖上壶盖。|Put the basket on the tube, add about 40 g of coarse coffee, put on the spreader cover and the lid.', '中火加热到玻璃盖里开始冒咖啡，马上调到小火。|Heat on medium until coffee starts to bubble into the glass knob, then turn it down to low.', '保持慢慢冒泡约 6–8 分钟。|Keep a slow, steady perk for about 6–8 minutes.', '离火，取出粉篮再倒，不然粉渣会滴进咖啡里。|Take it off the heat and lift out the basket before pouring, so grounds do not drip into the coffee.'],
    fixes: [['苦、涩、有焦味|Bitter, harsh, burnt', '火太大或煮太久；小火、6–8 分钟就好。|Too much heat or too long; use low heat and 6–8 minutes.'], ['杯里有渣|Grounds in the cup', '粉太细会穿过篮子的孔，用粗粉。|A fine grind slips through the basket holes; use a coarse grind.'], ['淡|Weak', '多放一点粉，或多煮一两分钟。|Add a little more coffee, or perk a minute or two longer.']],
    year: 1889, place: ['美国伊利诺伊州|Illinois, USA', 40.0, -89.2],
    hist: '更早的“渗滤”壶只让水穿过咖啡一次。1889 年，美国伊利诺伊州的汉森·古德里奇（Hanson Goodrich）为现代这种会自己循环的炉上渗滤壶申请了专利。直到 1970 年代滴滤机流行以前，它是美国家庭最常见的咖啡壶之一。|Earlier "percolating" pots passed the water through the coffee only once. In 1889 Hanson Goodrich of Illinois, USA, patented the modern stovetop percolator that cycles by itself. Until drip machines took over in the 1970s, it was one of the most common coffee makers in American homes.',
    facts: ['玻璃小盖里的咖啡颜色越来越深，就是在告诉你萃取在增加。|The coffee in the glass knob gets darker and darker: that is extraction rising.', '露营时很多人还用金属渗滤壶，因为它结实、能直接放在火上。|Many campers still use metal percolators, because they are tough and can sit straight on a fire.'],
    safety: '壶身、壶盖和玻璃顶都会很烫，用手柄拿，倒之前先离火。不要让它干烧。|The pot, lid and glass knob all get very hot: use the handle and take it off the heat before pouring. Never let it boil dry.',
    quiz: [['渗滤壶为什么容易煮苦？|Why does a percolator easily turn bitter?', ['煮好的咖啡一次次穿过粉，又很热|Brewed coffee goes through the grounds again and again, very hot', '水太少|Too little water', '壶是金属的|The pot is metal'], 0, '萃取一直增加，就会过度萃取。|Extraction keeps rising until it over-extracts.'], ['是什么把水推上中间的管子？|What pushes the water up the central tube?', ['蒸汽泡|Steam bubbles', '电动泵|An electric pump', '手动推杆|A hand plunger'], 0, '管子宽脚下面的水先沸腾，蒸汽把水推上去。|Water under the tube\'s wide foot boils first and steam pushes it up.'], ['渗滤壶应该用什么研磨？|What grind suits a percolator?', ['粗|Coarse', '极细|Extra fine', '粉状|Powder'], 0, '粗粉不会穿过篮子的孔，也不容易过度萃取。|Coarse grounds stay in the basket and over-extract less.']],
    wiki: ['Coffee percolator', '渗滤式咖啡壶'], media: 'stovetop coffee percolator glass knob',
    ctrl: { n: '冒泡时间|Perk time', min: 2, max: 15, step: 1, val: 7, unit: 'min' },
    more: [{ id: 'heat', e: '🔥', n: '火力|Heat', min: 1, max: 3, step: 1, val: 2, names: HEAT }],
    out: function (v, S) {
      var m = percModel(v, S);
      return [['穿过粉的次数|Passes through grounds', '约 ' + m.cycles + ' 次|about ' + m.cycles], ['咖啡温度|Coffee temperature', m.temp], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', C.taste(m.E)[0]]];
    },
    chain: ['冷水 + 粗粉|Water + coarse coffee', '加热|Heat', '冒泡上管|Up the tube', '一圈又一圈|Round and round', '一壶|The pot'],
    view: { cam: [2.7, 2.7, 6.4], at: [0, 1.4, 0.3] }, powerAt: 1,
    steps: [
      { c: '壶里加冷水，水位在粉篮下面。粉篮套在中管上，放入约 40 g 粗咖啡粉，盖上多孔盖，再盖上壶盖。|Fill the pot with cold water, below the basket. Put the basket on the central tube, add about 40 g of coarse coffee, then the perforated cover and the lid.', chain: 0, cam: [2.6, 3.4, 6.2], at: [0, 1.9, 0.3], d: 8 },
      { c: 'X 光：开火加热。中管宽脚下面的水最先沸腾，开始冒蒸汽泡。|X-ray: heat on. The water under the wide foot of the tube boils first and steam bubbles form.', chain: 1, xray: true, cam: [2.4, 1.8, 5.0], at: [0, 0.9, 0.3], d: 7 },
      { c: 'X 光：蒸汽泡把热水推上中管，从顶上喷到玻璃盖，散在多孔盖上，再穿过咖啡粉滴回壶底。|X-ray: steam bubbles push hot water up the tube; it spurts into the glass knob, spreads over the perforated cover, and drips through the grounds back to the bottom.', chain: 2, xray: true, d: 8 },
      { c: 'X 光：同一壶咖啡一次又一次穿过粉，而且接近沸腾，萃取一直增加；太久就过度萃取，变苦（紫）。显微镜：' + C.key.split('|')[0] + '。|X-ray: the same coffee passes through the grounds again and again near boiling, so extraction keeps rising; too long and it over-extracts and turns bitter (purple). Microscope: ' + C.key.split('|')[1] + '.', chain: 3, xray: true, cam: [1.8, 2.4, 5.0], at: [-0.4, 1.6, 0.4], d: 8 },
      { c: '小火慢慢冒泡约 6–8 分钟后离火，取出粉篮再倒，咖啡又热又浓。|After about 6–8 minutes of gentle perking, take it off the heat, lift out the basket and pour: hot and strong.', chain: 4, d: 8 }
    ],
    sound: 'bubble', loud: function (S) { return S.step >= 2 && S.step <= 3 ? 0.7 : S.step === 1 ? 0.3 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#cfc8bd', tile: '#ecebe7' });
      var Z = 0.3, steel = M.steel(), chrome = M.chrome(), iron = M.iron();
      /* gas burner and pan support */
      K.cyl(0.62, 0.66, 0.06, M.black(), [0, 0.03, Z]);
      K.cyl(0.3, 0.32, 0.08, iron, [0, 0.1, Z]);
      K.cyl(0.22, 0.22, 0.03, M.black(), [0, 0.155, Z]);
      for (var gs = 0; gs < 4; gs++) {
        var ga = gs * Math.PI / 2 + Math.PI / 4;
        K.box(0.4, 0.04, 0.05, iron, [Math.cos(ga) * 0.45, 0.24, Z + Math.sin(ga) * 0.45], { ry: -ga, r: 0.01 });
        K.box(0.05, 0.2, 0.05, iron, [Math.cos(ga) * 0.64, 0.14, Z + Math.sin(ga) * 0.64], { r: 0.01 });
      }
      var flames = K.particles(48, '#4f8bff', 0.13, function (i, v, S2) {
        if (fl < 0.05) return false;
        var a = (i / 48) * 6.28, u = H.frac(S2.t * 2.2 + rnd(i)), r = 0.27 + u * 0.06 * fl;
        v.set(Math.cos(a) * r, 0.16 + u * 0.1 * (0.5 + fl), Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 0.95, add: true });
      var fglow = K.glow([0, 0.2, Z], '#5b8cff', 1.4);
      K.cyl(0.08, 0.08, 0.06, M.black(), [0.5, 0.06, Z + 0.62], { rx: Math.PI / 2 });
      /* the pot */
      var G = K.group([0, 0.26, Z]);
      K.lathe([[0.001, 0], [0.55, 0], [0.6, 0.04], [0.62, 0.15], [0.58, 1.5], [0.5, 1.95], [0.46, 2.0], [0.47, 2.03]], steel, null, { p: G, shell: true });
      K.torus(0.6, 0.015, chrome, [0, 0.15, 0], { p: G, rx: Math.PI / 2, shell: true });
      K.cyl(0.05, 0.12, 0.62, steel, [0.7, 1.66, 0], { p: G, rz: -0.7, shell: true });
      K.tube([[-0.5, 1.85, 0], [-0.92, 1.78, 0], [-0.98, 1.2, 0], [-0.9, 0.7, 0], [-0.58, 0.55, 0]], 0.065, M.plastic('#1f1f22'), { p: G, seg: 40 });
      var lid = K.group([0, 0, 0], { p: G });
      K.lathe([[0.47, 2.0], [0.46, 2.06], [0.32, 2.14], [0.17, 2.18], [0.16, 2.2]], steel, null, { p: lid, shell: true });
      var knobG = M.glass('#f3fbff', 0.3);
      K.lathe([[0.14, 2.18], [0.17, 2.28], [0.16, 2.42], [0.1, 2.5], [0.001, 2.52]], knobG, null, { p: lid });
      var knobC = K.cyl(0.12, 0.14, 1, M.gloss('#5a2e12', { own: true, transparent: true, opacity: 0.85 }), [0, 2.2, 0], { p: lid, cast: false });
      /* inside: tube with a wide foot, basket, perforated cover, grounds, liquid */
      var inner = K.group([0, 0, 0], { p: G });
      K.lathe([[0.32, 0.03], [0.3, 0.07], [0.12, 0.3], [0.05, 0.4]], M.metal('#c9ced4'), null, { p: inner });
      K.cyl(0.045, 0.045, 1.8, M.glass('#ffffff', 0.45), [0, 1.3, 0], { p: inner });
      var pc = document.createElement('canvas'); pc.width = pc.height = 128; var px = pc.getContext('2d');
      px.fillStyle = '#c9ced4'; px.fillRect(0, 0, 128, 128); px.fillStyle = '#2a2d31';
      for (var hy = 4; hy < 128; hy += 9) for (var hx = (hy % 18 ? 4 : 8); hx < 128; hx += 9) { px.beginPath(); px.arc(hx, hy, 2.2, 0, 7); px.fill(); }
      var ptex = new T.CanvasTexture(pc); ptex.wrapS = ptex.wrapT = T.RepeatWrapping; ptex.repeat.set(6, 2); ptex.encoding = T.sRGBEncoding;
      var perfM = new T.MeshStandardMaterial({ map: ptex, metalness: 0.7, roughness: 0.35, side: T.DoubleSide });
      K.cyl(0.42, 0.4, 0.45, perfM, [0, 1.62, 0], { p: inner, open: true });
      K.cyl(0.4, 0.4, 0.02, perfM, [0, 1.4, 0], { p: inner });
      K.cyl(0.43, 0.43, 0.02, perfM, [0, 1.87, 0], { p: inner });
      var grounds = K.cyl(0.4, 0.39, 0.3, CM.grounds, [0, 1.56, 0], { p: inner });
      var lq = vessel(K, G, [[0.55, 0.03], [0.6, 0.15], [0.58, 1.3]], '#59b7f0', { op: 0.75 });
      /* the cycle: bubbles under the foot, slugs up the tube, spurts in the knob, drips through the basket */
      var bub = K.particles(30, '#ffffff', 0.08, function (i, v, S2) {
        if (boil < 0.05) return false;
        var u = H.frac(S2.t * (0.9 + rnd(i)) + rnd(i + 1)), a = rnd(i + 2) * 6.28, q = 0.25 * (1 - u) * Math.sqrt(rnd(i + 3));
        if (i > 30 * boil) return false;
        v.set(Math.cos(a) * q, 0.3 + u * 0.1 + G.position.y - 0.26 + 0.26 - 0.2, Z + Math.sin(a) * q);
      }, { tex: 'drop', o: 0.9 });
      var slug = K.particles(26, '#ffffff', 0.09, function (i, v, S2) {
        if (perk < 0.05) return false;
        var u = H.frac(S2.t * (0.55 + perk * 0.4) + i / 26);
        v.set(0, 0.26 + 0.4 + u * 1.72, Z);
      }, { tex: 'spark', o: 1 });
      slug.material.depthTest = false; slug.renderOrder = 7;
      var spurt = K.particles(40, '#7a3e18', 0.07, function (i, v, S2) {
        if (perk < 0.05) return false;
        var u = H.frac(S2.t * (1.1 + rnd(i) * 0.6) + rnd(i + 1)), a = rnd(i + 2) * 6.28, sp = 0.15 + rnd(i + 3) * 0.3;
        var r = u * sp, y = 0.26 + 2.12 + Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.28 - (u > 0.7 ? (u - 0.7) * 1.6 : 0);
        v.set(Math.cos(a) * r, Math.max(0.26 + 1.89, y), Z + Math.sin(a) * r);
      }, { tex: 'drop', o: 1 });
      var drip = K.particles(30, '#7a3e18', 0.06, function (i, v, S2) {
        if (perk < 0.05 && !(S2.step === 4 && S2.f < 0.2)) return false;
        var u = H.frac(S2.t * 1.2 + rnd(i)), a = rnd(i + 2) * 6.28, q = Math.sqrt(rnd(i + 3)) * 0.36;
        v.set(Math.cos(a) * q, 0.26 + 1.38 - u * (1.38 - (lq.y)), Z + Math.sin(a) * q);
      }, { tex: 'drop', o: 1 });
      K.steam([0.95, 2.25, Z], function (S2) { return perk > 0.05 ? 0.7 : S2.step === 4 ? 0.5 : 0; }, { h: 0.9, r: 0.1, n: 22, size: 0.28, o: 0.35 });
      K.particles(50, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f > 0.36) return false; var u = H.frac(S2.t + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.4, 3.45 - u * 0.8, Z + (rnd(i + 2) - 0.5) * 0.4); }, { o: 1 });
      K.label('中管|Central tube', [0.75, 1.1, Z + 0.4], { xray: true, from: 1, to: 2 });
      K.label('粉篮 + 多孔盖|Basket + spreader', [-0.95, 2.05, Z + 0.4], { xray: true, from: 2, to: 3 });
      K.label('玻璃顶盖|Glass knob', [0.6, 2.95, Z], { from: 0, to: 4 });
      var cup = C.cup(K, [1.4, 0, Z + 0.95], 0.34, 0.5);
      /* a kitchen timer */
      var tmr = K.group([-1.35, 0, Z + 0.7]);
      K.box(0.5, 0.36, 0.22, M.plastic('#e8e4dc'), [0, 0.18, 0], { p: tmr, r: 0.06 });
      K.screen(0.4, 0.16, function (x, W, Hh) { x.fillStyle = '#0d1512'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#7dffb0'; x.font = '700 ' + Hh * 0.7 + 'px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(mmss(perkClock), W / 2, Hh * 0.55); }, [0, 0.22, 0.111], { p: tmr });
      C.micro(K, S, [-1.25, 1.9, Z + 0.5], 0.5, function (S2) { return S2.step === 3; }, function () { return clamp(curE / 24); });
      var m = percModel(7, S), fl = 0, boil = 0, perk = 0, perkClock = 0, curE = 0, col = new T.Color(), water = new T.Color('#59b7f0');
      K.on(function () {
        m = percModel(S.v, S);
        var st = S.step, f = S.f;
        /* assembly drops into the pot, then the lid goes on (step 0) */
        inner.position.y = st === 0 ? (1 - H.ease((f - 0.35) / 0.3)) * 1.3 : 0;
        lid.position.y = st === 0 ? (1 - H.ease((f - 0.68) / 0.22)) * 1.4 : 0;
        grounds.visible = st > 0 || f > 0.06; grounds.scale.y = st === 0 ? clamp(f / 0.36) * 0.9 + 0.1 : 1; grounds.position.y = 1.41 + 0.15 * grounds.scale.y;
        var heatK = st >= 1 && st <= 3 ? [0.55, 0.8, 1][m.heat - 1] : 0;
        fl += (heatK - fl) * Math.min(1, S.dt * 3);
        flames.visible = fl > 0.05; fglow.material.opacity = fl * 0.6;
        boil = st === 1 ? clamp((f - 0.3) / 0.5) : st === 2 || st === 3 ? 1 : 0;
        perk = st === 2 ? clamp(f * 3) * fl : st === 3 ? fl : 0;
        perkClock = st < 2 ? 0 : st === 2 ? f * 60 : st === 3 ? 60 + f * (m.mins * 60 - 90) : m.mins * 60;
        var prog = clamp(perkClock / (m.mins * 60));
        curE = st < 2 ? 0 : st === 4 ? m.E : m.E * (0.35 + 0.65 * prog);
        lq.set(st === 0 && f < 0.1 ? 0.03 + f * 8 : 0.95);
        var dark = st < 2 ? 0 : clamp(0.2 + 0.8 * curE / 22);
        C.brewColor(col, clamp(0.3 + dark * 0.55 + (m.tds - 1.2) * 0.4), curE || null);
        var c2 = col.clone().lerp(water, st < 2 ? 1 : clamp(1 - dark * 1.4)); lq.color(c2);
        lq.mat.opacity = lq.topMat.opacity = st < 2 ? 0.6 : 0.93;
        spurt.material.color.copy(c2); drip.material.color.copy(c2);
        var kl = perk > 0.05 ? 0.06 + 0.12 * Math.abs(Math.sin(S.t * 5)) : 0.0;
        knobC.visible = kl > 0.01; knobC.scale.y = Math.max(0.001, kl); knobC.position.y = 2.19 + kl / 2; knobC.material.color.copy(col);
        inner.visible = !(st === 4 && f > 0.35);
        cup.fill(st === 4 ? clamp((f - 0.4) * 2.5) * 0.8 : 0, 0.003, S.t); cup.mat.color.copy(col); cup.topMat.color.copy(col);
      });
    }
  });
})();
