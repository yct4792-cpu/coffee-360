/* Coffee 360 — the last bean, processing and water items: honey process, anaerobic, wet-hulled, water, freshness, decaf.
   Uses the helpers that c-bean2.js shares as H.BN. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd, BN = H.BN;
  var inst = BN.inst, sphereGeo = BN.sphereGeo, beanGeo = BN.beanGeo, heap = BN.heap, setCols = BN.setCols, raisedBed = BN.raisedBed;
  var sign = BN.sign, board = BN.board, lens = BN.lens, section = BN.section, tag = BN.tag, tank = BN.tank, beanRows = BN.beanRows, flavours = BN.flavours;
  var tmpC = new T.Color();
  function X(S, id, d) { var x = S && S.x; return x && x[id] != null ? x[id] : d; }
  function lerpHex(a, b, t, out) { return out.set(a).lerp(tmpC.set(b), clamp(t)); }
  /* farm yard: ground, back wall of trees and bushes */
  function yard(K, ground) {
    K.room('outdoor', { ground: ground || '#a99d82', house: false });
    BN.bushes(K, [[-3.2, 0, -2.6], [-2.2, 0, -2.9], [-1.0, 0, -3.0], [0.4, 0, -3.1], [1.6, 0, -2.9], [2.8, 0, -2.7]], '#3f6e34', 0.55);
    BN.shadeTree(K, [-3.0, 0, -2.2], 2.1, 0.9, '#4a7a3a');
    BN.shadeTree(K, [3.1, 0, -2.0], 2.3, 1.0, '#55833e');
  }
  /* beans on a raised bed, recoloured by col(i, out) every frame */
  function bedBeans(K, pos, w, d, n, col, p) {
    var bed = raisedBed(K, pos, w, d, p);
    var m = inst(K, beanGeo('arabica'), K.m.gloss('#ffffff', { own: true, roughness: 0.35 }), beanRows(n, 0, 0.64, 0, w * 0.9, d * 0.85, 0.075, '#e0c890', 3), bed);
    K.on(function (S) { setCols(m, new Array(n), function (i, out) { return col(i, out, S); }); });
    return { bed: bed, m: m };
  }
  function flav(K, S, pos, pick) { var f = flavours(K, pos, ['berry', 'citrus', 'flower', 'caramel', 'choc', 'nut', 'tropical', 'grape', 'plum', 'spice', 'earth', 'wood', 'herb', 'smoke', 'grain'], 0.5); K.on(function () { f.g.visible = S.step === 4; f.show(pick()); }); return f; }

  /* ================= HONEY PROCESS ================= */
  function honey(v, S) {
    var shade = X(S, 'shade', 0), m = v / 100;
    var name = m < 0.25 ? '白蜜|White honey' : m < 0.5 ? '黄蜜|Yellow honey' : m < 0.8 ? '红蜜|Red honey' : '黑蜜|Black honey';
    var days = Math.round(8 + m * 14 + shade * 8), risk = clamp((m - 0.6) * 1.2 + shade * 0.25 - 0.1);
    return { m: m, shade: shade, name: name, days: days, risk: risk };
  }
  var HONEY = ['#e9d9a6', '#e3b54e', '#c0662c', '#6e2d1a'];
  function honeyCol(m, out) { var t = clamp(m) * 3, i = Math.min(2, Math.floor(t)); return out.set(HONEY[i]).lerp(tmpC.set(HONEY[i + 1]), t - i); }
  H.item({
    id: 'honey-process', room: 'bean', e: '🍯', n: '蜜处理法|Honey process',
    what: '蜜处理（honey 或 miel）先去掉果皮和大部分果肉，但故意把一部分黏黏的“蜜”（果胶黏膜）留在种子上，直接拿去晒干。留得越多、晒得越慢，豆子颜色越深，叫白蜜、黄蜜、红蜜、黑蜜。|In the honey (miel) process the skin and most of the pulp are removed, but some of the sticky "honey" (the mucilage) is deliberately left on the seed, which then dries as it is. The more that is left and the slower it dries, the darker the beans: white, yellow, red and black honey.',
    how: '黏膜里有糖和果胶。留在豆子上晒的时候，它慢慢变干、变成琥珀色的硬壳，一部分糖和果香进入种子，所以蜜处理通常比水洗甜、口感更厚，又比日晒干净。留得越多、晒得越慢（在阴凉处），颜色和味道越重，但也更容易发霉、发酵过头，要常常翻动。“蜜”只是因为摸起来黏，和蜂蜜无关。|Mucilage holds sugars and pectin. Left on while drying, it hardens into an amber shell and some sugars and fruit notes pass into the seed, so honey coffees are usually sweeter and fuller than washed ones and cleaner than naturals. More mucilage and slower (shaded) drying give darker colour and stronger flavour, but more risk of mould and over-fermenting, so the beans need frequent turning. "Honey" refers to the sticky feel; no honey is involved.',
    nums: [['留下的黏膜|Mucilage left', '约 0–100 %（白蜜少、黑蜜多）|about 0–100 % (little for white, most for black)'], ['晒干时间|Drying time', '约 8–30 天|about 8–30 days'], ['最后含水|Final moisture', '约 10–12 %|about 10–12 %'], ['翻动|Turning', '刚开始每小时翻一次|hourly at first']],
    gear: '去果皮机（可以调整留下多少黏膜）、高架床、耙子、湿度计|Pulper (adjustable for how much mucilage stays), raised beds, rake, moisture meter',
    method: ['采摘成熟的红果，当天去果皮。|Pick ripe red cherries and pulp them the same day.', '调整去果皮机，决定留下多少黏膜。|Set the pulper for how much mucilage to leave.', '把黏黏的豆子薄薄铺在高架床上。|Spread the sticky beans thinly on raised beds.', '刚开始常常翻动，免得黏在一起或发霉。|Turn them often at first so they don\'t clump or go mouldy.', '晒到含水约 10–12 %，带着羊皮纸层休息几周。|Dry to about 10–12 % moisture and rest in parchment for a few weeks.'],
    fixes: [['豆子黏成一团|Beans stick together', '铺薄一点，头几天常常翻。|Spread thinner and turn often in the first days.'], ['有霉味或酒味太重|Mouldy or too boozy', '黏膜太多或晒太慢：减少黏膜或多晒太阳。|Too much mucilage or too slow: leave less or give more sun.']],
    year: 2000, place: ['哥斯达黎加中央谷|Central Valley, Costa Rica', 10.0, -84.1],
    hist: '蜜处理在 2000 年代在哥斯达黎加的小型处理厂流行起来（巴西的“半日晒”更早），部分原因是它比水洗省水（年份是大概）。|The honey process spread among Costa Rica\'s micro-mills in the 2000s (Brazil\'s "pulped natural" came earlier), partly because it uses far less water than washing (the year is approximate).',
    facts: ['白蜜、黄蜜、红蜜、黑蜜的分法各地不同，没有统一标准。|The white, yellow, red and black names vary between farms; there is no single standard.', '蜜处理比水洗用的水少很多。|Honey processing uses far less water than washing.'],
    safety: '去果皮机有转动的部件，手不要伸进去。晒场要防雨防霉。|Pulpers have moving parts; keep hands out. Protect drying beans from rain and mould.',
    quiz: [['蜜处理的“蜜”指的是什么？|What is the "honey" in honey process?', ['留在豆上的黏膜|The mucilage left on the bean', '真的蜂蜜|Real honey', '糖浆|Syrup'], 0, '摸起来黏，像蜜。|It feels sticky, like honey.'], ['黑蜜和白蜜的分别？|How does black honey differ from white?', ['黏膜更多、晒得更慢|More mucilage, slower drying', '用黑色的豆子|Black beans are used', '加了咖啡因|Caffeine is added'], 0, '颜色和味道更重。|Darker colour and stronger flavour.'], ['蜜处理通常喝起来怎样？|How do honey coffees usually taste?', ['比水洗甜、口感厚|Sweeter and fuller than washed', '很咸|Salty', '像醋|Like vinegar'], 0, '黏膜的糖帮了忙。|Sugars from the mucilage help.']],
    wiki: ['Coffee processing', '咖啡豆处理'], media: 'honey processed coffee drying beds',
    ctrl: { n: '留下的黏膜|Mucilage left', min: 0, max: 100, step: 10, val: 50, unit: '%' },
    more: [{ id: 'shade', e: '⛱️', n: '晒干|Drying', min: 0, max: 1, step: 1, val: 0, names: ['太阳下|In the sun', '阴凉处（慢）|In shade (slower)'] }],
    out: function (v, S) {
      var h = honey(v, S);
      return [['类型|Type', h.name], ['晒干时间（约）|Drying time (about)', h.days + ' 天|' + h.days + ' days'], ['风险|Risk', h.risk > 0.6 ? '容易发霉、过度发酵，要常翻|Mould or over-fermenting, turn often' : h.risk > 0.3 ? '中等|Medium' : '低|Low'],
        ['杯中|In the cup', h.m < 0.25 ? '干净、明亮，接近水洗|Clean and bright, close to washed' : h.m < 0.5 ? '甜、蜂蜜和杏|Sweet, honey and apricot' : h.m < 0.8 ? '更甜、焦糖和红色水果|Sweeter, caramel and red fruit' : '很浓郁、果酱和酒感|Rich, jammy and winey']];
    },
    chain: ['果实|Cherries', '去果皮|Pulping', '留下黏膜|Leaving mucilage', '晒干|Drying', '杯中|In the cup'],
    view: { cam: [1.6, 3.2, 6.4], at: [0.2, 0.8, 0] }, powerAt: 1, bg: '#dce9f0',
    steps: [
      { c: '当天摘的熟红果倒进去果皮机。机器挤掉果皮和果肉，但可以调整留下多少黏膜。|Ripe cherries picked that day go into the pulper. It squeezes off skin and pulp, and can be set to leave some of the mucilage.', chain: 0, cam: [0.4, 2.6, 3.0], at: [-1.4, 1.2, -0.6], d: 6 },
      { c: 'X 光：滚筒和刮板之间的距离决定留下多少黏膜（拖动滑块）。距离越大，黏膜越多。|X-ray: the gap between drum and scraper sets how much mucilage stays (drag the slider). A wider gap leaves more.', chain: 1, cam: [-0.6, 1.8, 2.2], at: [-1.4, 1.1, -0.6], xray: true },
      { c: '黏黏的豆子薄薄铺在高架床上晒，耙子常常翻动。黏膜越多，豆子越快变成黄、红、深棕。|The sticky beans dry thinly on raised beds, raked often. More mucilage turns them yellow, red and dark brown faster.', chain: 3, cam: [1.4, 2.6, 3.4], at: [0.7, 0.6, 0.1], d: 8 },
      { c: '放大镜：种子外面有一层羊皮纸，再外面是留下的黏膜，晒干后变成琥珀色的硬壳。|Lens: the seed is wrapped in parchment, and outside that is the mucilage left on, which dries to an amber shell.', chain: 2, cam: [0.9, 2.2, 2.6], at: [0.8, 1.5, 0.2] },
      { c: '杯中（示意）：黏膜越多，甜感、果香和口感越重。|In the cup (illustration): the more mucilage, the more sweetness, fruit and body.', chain: 4, cam: [1.6, 2.4, 3.6], at: [0.9, 0.8, 0.6], d: 7 }
    ],
    sound: 'water', loud: function (S) { return S.step <= 1 ? 0.35 : 0.1; },
    build: function (K, S) {
      var M = K.m; yard(K);
      var h = honey(S.v, S);
      /* pulper */
      var PU = K.group([-1.4, 0, -0.6]), steel = M.steel();
      K.box(0.8, 0.9, 0.6, M.gloss('#2f6a8a'), [0, 0.65, 0], { p: PU, r: 0.04, shell: true });
      [-1, 1].forEach(function (sx) { K.box(0.06, 0.25, 0.06, M.iron(), [sx * 0.32, 0.12, 0.2], { p: PU }); K.box(0.06, 0.25, 0.06, M.iron(), [sx * 0.32, 0.12, -0.2], { p: PU }); });
      K.lathe([[0.12, 0], [0.42, 0.42], [0.45, 0.46]], steel, [0, 1.1, 0], { p: PU });
      var drum = K.group([0, 0.72, 0], { p: PU });
      K.cyl(0.24, 0.24, 0.5, M.chrome(), [0, 0, 0], { p: drum, rx: Math.PI / 2 });
      for (var i = 0; i < 14; i++) K.ball(0.035, M.iron(), [Math.cos(i * 0.9) * 0.24, Math.sin(i * 0.9) * 0.24, (rnd(i) - 0.5) * 0.4], { p: drum });
      var scr = K.box(0.06, 0.5, 0.48, M.iron(), [0.34, 0.72, 0], { p: PU });
      K.label('去果皮机|Pulper', [-1.4, 1.85, -0.6], { to: 1 });
      K.label('留下的黏膜|Mucilage left', [-0.75, 1.3, -0.3], { xray: true, from: 1, to: 1 });
      K.on(function (S2) { drum.rotation.z = -S2.t * 4; scr.position.x = 0.3 + honey(S2.v, S2).m * 0.08; });
      heap(K, -2.15, -0.3, 0.4, 0.4, 0, 40, 0.05, ['#a61d27', '#c43a2c', '#7d1622'], null, 1.1);
      K.particles(36, '#b51f2a', 0.1, function (j, v, S2) { if (S2.step > 1) return false; var u = H.frac(S2.t * 0.9 + rnd(j)); v.set(-1.4 + (rnd(j + 1) - 0.5) * 0.3, 1.9 - u * 0.75, -0.6 + (rnd(j + 2) - 0.5) * 0.3); }, { o: 1 });
      var sticky = K.particles(40, '#e3b54e', 0.075, function (j, v, S2) { if (S2.step > 1) return false; var u = H.frac(S2.t * 0.7 + rnd(j)); v.set(-1.0 + u * 0.8, 0.55 - u * 0.4, -0.45 + (rnd(j + 4) - 0.5) * 0.2); }, { o: 1 });
      K.particles(30, '#9e1b26', 0.07, function (j, v, S2) { if (S2.step > 1) return false; var u = H.frac(S2.t * 0.8 + rnd(j)); v.set(-1.8 - u * 0.3, 0.6 - u * 0.5, -0.6 + (rnd(j + 6) - 0.5) * 0.2); }, { o: 1 });
      /* drying beds: colour grows with mucilage and drying progress */
      var beds = [[0.2, -0.3], [1.55, -0.3]].map(function (p, k) {
        return bedBeans(K, [p[0], 0, p[1]], 1.2, 0.8, 160, function (i, out, S2) {
          var hh = honey(S2.v, S2), dry = S2.step < 2 ? 0 : S2.step === 2 ? S2.f : 1;
          var tone = hh.m * (0.35 + 0.65 * dry) + (rnd(i + k * 200) - 0.5) * 0.12;
          if (hh.m < 0.05) return out.set('#e8dcb5');
          return honeyCol(tone, out);
        });
      });
      K.label('高架床|Raised beds', [0.85, 1.0, -0.75], { from: 2, to: 2 });
      var rake = K.group([0.6, 0.66, 0.2]);
      K.box(0.5, 0.03, 0.06, M.wood('#9a6b40'), [0, 0, 0], { p: rake });
      K.rod([0, 0.02, 0], [0.2, 0.7, 0.5], 0.02, M.wood('#8a6238'), { p: rake });
      K.on(function (S2) { rake.visible = S2.step === 2; rake.position.x = 0.4 + Math.sin(S2.t * 1.3) * 0.35; });
      /* drying-days board */
      sign(K, [2.55, 0, 0.1], 0.66, 0.5, function (x, W, Hh, S2) {
        var hh = honey(S2.v, S2);
        board(x, W, Hh, '#f7f0df', [[hh.name.split('|')[0] + ' ' + hh.name.split('|')[1], 0.2, 0.15, '#7a4a1c'], [hh.days + ' 天 days', 0.52, 0.3, '#2b5d34'], ['黏膜 mucilage ' + Math.round(hh.m * 100) + '%', 0.84, 0.15]]);
      }, { top: 1.3, ry: -0.4 });
      /* lens: section of one bean with its mucilage */
      lens(K, [0.8, 1.5, 0.2], 0.48, function (x, W, Hh, S2) {
        var hh = honey(S2.v, S2), c = honeyCol(hh.m * 0.9, new T.Color());
        var L = section(x, W, Hh, { muc: Math.max(0.03, hh.m), mucCol: 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',.95)', bg: '#f3ecdb' });
        tag(x, '黏膜 mucilage ' + Math.round(hh.m * 100) + '%', W / 2, Hh * 0.1, W * 0.06, '#7a4a1c');
        tag(x, '羊皮纸 parchment', W / 2, Hh * 0.84, W * 0.055, '#6b5a3a');
        tag(x, '种子 seed', L.cx, L.cy, W * 0.055, '#2b4a1c');
      }, function (S2) { return S2.step === 3; }, { ry: -0.15 });
      K.label('一颗豆子的切面（示意）|One bean cut open (illustration)', [0.8, 0.92, 0.2], { from: 3, to: 3 });
      /* cup and flavours */
      var cup = C.cup(K, [0.9, 0.0, 1.1], 0.26, 0.34, {});
      K.on(function (S2) { cup.g.visible = S2.step === 4; cup.fill(S2.step === 4 ? 0.85 : 0); });
      flav(K, S, [0.9, 0.05, 1.1], function () { var hh = honey(S.v, S); return hh.m < 0.25 ? ['citrus', 'flower', 'herb'] : hh.m < 0.5 ? ['caramel', 'citrus', 'nut'] : hh.m < 0.8 ? ['caramel', 'berry', 'plum'] : ['plum', 'grape', 'choc']; });
    }
  });

  /* ================= ANAEROBIC FERMENTATION ================= */
  function anaer(v, S) {
    var t = X(S, 'temp', 20), r = v / 72 * Math.pow(1.08, t - 20);
    return { r: r, ph: 5.4 - 1.6 * clamp(r / 2.5), co2: clamp(r / 2), over: r > 2.4, mild: r < 0.6 };
  }
  H.item({
    id: 'anaerobic', room: 'bean', e: '🛢️', n: '厌氧发酵|Anaerobic fermentation',
    what: '把咖啡果实（或去皮的种子）关进密封桶或钢罐，不让空气进去，只让发酵产生的二氧化碳从单向阀跑出来，泡几十到几百小时，再拿去晒干。喝起来常有很浓的热带水果、葡萄酒、肉桂这类味道。|Coffee cherries (or pulped seeds) are sealed in barrels or steel tanks with no air, letting only the carbon dioxide from fermentation escape through a one-way valve, for tens to hundreds of hours, and then dried. The cups often taste of intense tropical fruit, wine and cinnamon.',
    how: '没有氧气时，需要氧气的霉菌长不起来，换成酵母和乳酸菌等能在缺氧环境工作的微生物吃掉糖，产生酸、酒精和许多香味分子，压力和二氧化碳也让果汁更深入种子。时间越长、温度越高，味道越重，但太久会变成醋味、像腐烂水果。生产者会量 pH、温度和糖度来决定何时停止。“二氧化碳浸渍法”（carbonic maceration）是先灌入二氧化碳再密封的版本，来自葡萄酒。|Without oxygen, moulds that need air can\'t grow; yeasts and lactic acid bacteria that work without oxygen eat the sugars instead, making acids, alcohol and many aroma compounds, while pressure and CO2 push juice deeper into the seed. Longer and warmer means stronger flavour, but too long tastes of vinegar and rotten fruit. Producers watch pH, temperature and sugar (Brix) to decide when to stop. "Carbonic maceration" flushes the tank with CO2 before sealing, an idea borrowed from winemaking.',
    nums: [['时间|Time', '约 24–200 小时|about 24–200 hours'], ['温度|Temperature', '约 15–25 °C，常常控温|about 15–25 °C, often controlled'], ['pH|pH', '从约 5.5 降到约 3.8–4.5|from about 5.5 down to about 3.8–4.5'], ['晒干|Drying', '之后晒约 2–4 周|then about 2–4 weeks of drying']],
    gear: '密封桶或不锈钢罐、单向排气阀、pH 计、温度计、糖度计、高架床|Sealed barrel or steel tank, one-way valve, pH meter, thermometer, refractometer, raised beds',
    method: ['选成熟度一致的果实，洗干净。|Choose evenly ripe cherries and wash them.', '装进罐子，加盖密封，装上单向排气阀（可以先灌二氧化碳）。|Load the tank, seal it and fit a one-way valve (optionally flush with CO2 first).', '放在阴凉处，每天量 pH 和温度。|Keep it cool and check pH and temperature daily.', '到预定的 pH 或时间就打开。|Open it at the planned pH or time.', '马上铺在高架床上晒干，常翻动。|Spread on raised beds at once and dry, turning often.'],
    fixes: [['醋味、指甲油味|Vinegar or nail-polish notes', '发酵太久或太热：缩短时间、降低温度。|Too long or too warm: shorten the time and cool the tank.'], ['味道不明显|Flavour is faint', '时间太短或温度太低。|Too short or too cool.'], ['每批味道都不一样|Every batch tastes different', '记录 pH、温度和时间，用一样的成熟度。|Log pH, temperature and time and use even ripeness.']],
    year: 2015, place: ['哥伦比亚（广泛使用）|Colombia (widely used)', 4.57, -74.3],
    hist: '密封发酵在 2015 年左右因咖啡比赛走红：当年世界咖啡师冠军 Saša Šestić 用了二氧化碳浸渍法处理的豆子。之后在哥伦比亚、哥斯达黎加等地快速流行。|Sealed fermentation took off around 2015 through competitions: that year\'s World Barista Champion, Saša Šestić, used carbonic-maceration coffee. It then spread quickly in Colombia, Costa Rica and beyond.',
    facts: ['单向阀和葡萄酒、啤酒用的发酵锁一样：气体只出不进。|The one-way valve works like a wine or beer airlock: gas goes out, air can\'t get in.', '有人在罐里加水果或香料（“co-ferment”），这是有争议的做法。|Some producers add fruit or spices to the tank ("co-fermenting"), which is debated.'],
    safety: '密封罐里的二氧化碳会累积，打开时不要把头伸进去，在通风处操作。|CO2 builds up in a sealed tank; don\'t put your head inside when opening it, and work somewhere ventilated.',
    quiz: [['厌氧发酵的“厌氧”是什么意思？|What does "anaerobic" mean?', ['没有氧气|Without oxygen', '很热|Very hot', '用水洗|Washed with water'], 0, '密封后空气进不去。|Air can\'t get in once sealed.'], ['单向阀的作用？|What does the one-way valve do?', ['让气体出去、空气进不来|Lets gas out, keeps air out', '加糖|Adds sugar', '加热|Heats it'], 0, '像葡萄酒的发酵锁。|Like a wine airlock.'], ['发酵太久会怎样？|What if it ferments too long?', ['出现醋味、腐烂水果味|Vinegar and rotten-fruit notes', '变成水洗咖啡|It becomes washed coffee', '没有咖啡因|No caffeine left'], 0, '要看 pH 决定何时停。|Watch pH to know when to stop.']],
    wiki: ['Coffee processing', '咖啡豆处理'], media: 'anaerobic fermentation coffee tank',
    ctrl: { n: '密封时间|Sealed time', min: 24, max: 240, step: 12, val: 96, unit: 'h' },
    more: [{ id: 'temp', e: '🌡️', n: '罐内温度|Tank temperature', min: 12, max: 30, step: 1, val: 20, unit: '°C' }],
    out: function (v, S) {
      var a = anaer(v, S);
      return [['pH（约）|pH (about)', a.ph.toFixed(1)], ['状态|State', a.over ? '过度发酵 ✗|Over-fermented ✗' : a.mild ? '很轻|Light' : '目标范围 ✓|In range ✓'],
        ['杯中|In the cup', a.over ? '醋、指甲油、腐烂水果|Vinegar, nail polish, rotten fruit' : a.mild ? '比日晒稍浓的果香|A little fruitier than natural' : a.r > 1.5 ? '热带水果、葡萄酒、肉桂|Tropical fruit, wine, cinnamon' : '莓果、酸奶、甜|Berries, yogurt, sweet']];
    },
    chain: ['果实|Cherries', '密封|Sealing', '缺氧发酵|Fermenting without air', '量 pH|Checking pH', '晒干和杯中|Drying and the cup'],
    view: { cam: [1.0, 2.8, 6.0], at: [0, 0.9, 0] }, powerAt: 1, bg: '#dfe6ee',
    steps: [
      { c: '成熟度一致的红果倒进不锈钢罐里。|Evenly ripe cherries are tipped into the steel tank.', chain: 0, cam: [0.6, 3.0, 3.2], at: [-0.4, 1.2, -0.3], d: 6 },
      { c: '盖子锁紧，装上单向阀：发酵产生的二氧化碳把水里的阀冒出泡泡，空气进不来。|The lid is clamped and a one-way valve fitted: CO2 from fermentation bubbles out through the water lock, and no air gets in.', chain: 1, cam: [0.9, 2.6, 2.4], at: [-0.1, 1.7, -0.3], d: 8 },
      { c: 'X 光：罐里没有氧气，酵母（紫点）和乳酸菌（绿棒）吃掉糖，产生酸和香味，气泡往上走（示意）。|X-ray: there is no oxygen inside; yeasts (purple dots) and lactic bacteria (green rods) eat sugars and make acids and aromas, while bubbles rise (illustration).', chain: 2, cam: [0.2, 1.6, 3.0], at: [-0.4, 0.9, -0.3], xray: true },
      { c: '看仪表：时间越长、越热，pH 越低（越酸）。拖动滑块看看什么时候会过头。|Watch the gauges: longer and warmer means lower pH (more acid). Drag the slider to see when it goes too far.', chain: 3, cam: [1.4, 2.0, 2.6], at: [1.1, 1.1, 0], d: 8 },
      { c: '打开后马上铺在高架床上晒约 2–4 周。杯中（示意）：时间对的话，有热带水果和葡萄酒的味道。|Once opened, the cherries dry on raised beds for about 2–4 weeks. In the cup (illustration): at the right time, tropical fruit and wine.', chain: 4, cam: [1.0, 2.6, 4.4], at: [0.6, 0.6, 1.1], d: 8 }
    ],
    sound: 'bubble', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.45 : 0.1; },
    build: function (K, S) {
      var M = K.m; yard(K, '#b2a68b');
      var TP = [-0.4, 0, -0.3], tg = K.group(TP), steel = M.steel();
      var body = K.cyl(0.55, 0.55, 1.3, steel, [0, 0.85, 0], { p: tg, shell: true });
      [-1, 1, 0].forEach(function (a, i) { var an = i * 2.1; K.cyl(0.03, 0.03, 0.22, M.iron(), [Math.cos(an) * 0.45, 0.1, Math.sin(an) * 0.45], { p: tg }); });
      K.torus(0.56, 0.03, M.chrome(), [0, 1.5, 0], { p: tg, rx: Math.PI / 2 });
      var lid = K.group([0, 1.52, 0], { p: tg });
      K.dome(0.56, steel, [0, 0, 0], { p: lid, s: [1, 0.25, 1] });
      for (var c = 0; c < 6; c++) K.box(0.05, 0.1, 0.05, M.iron(), [Math.cos(c * 1.05) * 0.57, -0.02, Math.sin(c * 1.05) * 0.57], { p: lid });
      var juice = K.liquid([0, 0.22, 0], 0.5, 1.2, '#7a1c24', { p: tg }); juice.set(0.95, 0, 0);
      var ch = inst(K, sphereGeo(10), M.gloss('#ffffff', { own: true }), (function () { var L = []; for (var i = 0; i < 90; i++) { var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.42; L.push([Math.cos(a) * q, 0.3 + rnd(i + 2) * 1.0, Math.sin(a) * q, 0, 0, 0, 0.06, 0.068, 0.06, ['#a61d27', '#7d1622', '#c43a2c'][i % 3]]); } return L; })(), tg);
      /* airlock */
      var al = K.group([0.2, 1.68, 0], { p: tg });
      K.rod([0, 0, 0], [0, 0.18, 0], 0.03, M.plastic('#e8e8e8'), { p: al });
      K.lathe([[0.001, 0], [0.09, 0], [0.1, 0.24], [0.06, 0.28]], M.glass('#f2fbff', 0.3), [0, 0.18, 0], { p: al });
      var alW = K.liquid([0, 0.2, 0], 0.08, 0.2, '#bfe3ff', { p: al }); alW.set(0.12, 0, 0);
      K.bubbles([TP[0] + 0.2, 1.88, TP[2]], 0.05, 0.14, function (S2) { return S2.step >= 1 && S2.step <= 3 ? 0.4 + anaer(S2.v, S2).co2 * 0.6 : 0; }, { n: 16, size: 0.03 });
      K.label('单向阀|One-way valve', [TP[0] + 0.55, 2.2, TP[2]], { from: 1, to: 1 });
      K.label('密封罐|Sealed tank', [TP[0] - 0.75, 1.9, TP[2]], { to: 2 });
      K.bubbles([TP[0], 0.3, TP[2]], 0.4, 1.0, function (S2) { return S2.step === 2 ? 0.3 + anaer(S2.v, S2).co2 * 0.7 : 0; }, { n: 50, size: 0.05 });
      var mic = K.particles(60, '#7b3fa6', 0.08, function (i, v, S2) {
        if (S2.step !== 2 || !S2.xray) return false;
        var a = rnd(i) * 6.28 + S2.t * 0.25 * (i % 2 ? 1 : -1), q = 0.45 * Math.sqrt(rnd(i + 1));
        v.set(TP[0] + Math.cos(a) * q, 0.3 + rnd(i + 2) * 1.05, TP[2] + Math.sin(a) * q);
      }, { tex: 'spark', o: 1 });
      mic.material.depthTest = false; mic.renderOrder = 8;
      var lab = K.particles(40, '#2f8a5b', 0.09, function (i, v, S2) {
        if (S2.step !== 2 || !S2.xray) return false;
        var a = rnd(i + 50) * 6.28 - S2.t * 0.2, q = 0.4 * Math.sqrt(rnd(i + 51));
        v.set(TP[0] + Math.cos(a) * q, 0.3 + rnd(i + 52) * 1.05, TP[2] + Math.sin(a) * q);
      }, { tex: 'spark', o: 1 });
      lab.material.depthTest = false; lab.renderOrder = 8;
      K.label('没有氧气（示意）|No oxygen (illustration)', [TP[0], 0.15, TP[2] + 0.75], { xray: true, from: 2, to: 2 });
      K.on(function (S2) { lid.position.y = S2.step === 0 ? 1.52 + 0.5 * (1 - S2.f) + 0.3 : S2.step === 4 ? 2.0 : 1.52; lid.rotation.z = S2.step === 0 ? -0.6 * (1 - S2.f) : S2.step === 4 ? -0.6 : 0; ch.count = S2.step === 0 ? Math.round(90 * S2.f) : S2.step === 4 ? 30 : 90; juice.set(S2.step === 0 ? 0.2 * S2.f : S2.step === 4 ? 0.3 : 0.25 + 0.7 * clamp(anaer(S2.v, S2).r / 2), 0, 0); });
      K.particles(36, '#b51f2a', 0.1, function (j, v, S2) { if (S2.step !== 0) return false; var u = H.frac(S2.t * 1.0 + rnd(j)); v.set(TP[0] + 0.3 + (rnd(j + 1) - 0.5) * 0.2, 2.2 - u * 0.9, TP[2] + (rnd(j + 2) - 0.5) * 0.2); }, { o: 1 });
      /* gauges board */
      sign(K, [1.1, 0, 0.0], 0.9, 0.7, function (x, W, Hh, S2) {
        var a = anaer(S2.v, S2), h = Math.round(S2.v * (S2.step === 2 ? S2.f : 1));
        board(x, W, Hh, a.over ? '#f6dfd4' : '#eef3ea', [['密封 Sealed  ' + h + ' h · ' + X(S2, 'temp', 20) + ' °C', 0.14, 0.12, '#3b2a1c'], ['pH ' + a.ph.toFixed(1), 0.4, 0.26, a.over ? '#b3261e' : '#2b5d34'],
          [a.over ? '过头了 Over-fermented' : a.mild ? '还很轻 Still light' : '目标范围 In range', 0.66, 0.13, a.over ? '#b3261e' : '#2b5d34'], ['二氧化碳 CO₂ ' + Math.round(a.co2 * 100) + '%', 0.86, 0.12, '#5a5a5a']]);
        x.fillStyle = '#dcdcdc'; x.fillRect(W * 0.1, Hh * 0.53, W * 0.8, Hh * 0.03); x.fillStyle = a.over ? '#b3261e' : '#2f8a5b'; x.fillRect(W * 0.1, Hh * 0.53, W * 0.8 * clamp(a.r / 3), Hh * 0.03);
      }, { top: 1.55, ry: -0.3 });
      bedBeans(K, [1.3, 0, 1.0], 1.2, 0.7, 120, function (i, out, S2) { return out.set(['#5a1a22', '#4a1c1e', '#6e2228'][i % 3]); });
      K.on(function (S2) { /* beds only when drying */ });
      var cup = C.cup(K, [-0.2, 0, 1.3], 0.26, 0.34, {});
      K.on(function (S2) { cup.g.visible = S2.step === 4; cup.fill(S2.step === 4 ? 0.85 : 0); });
      flav(K, S, [-0.2, 0.05, 1.3], function () { var a = anaer(S.v, S); return a.over ? ['grape', 'smoke', 'earth'] : a.mild ? ['berry', 'choc', 'caramel'] : a.r > 1.5 ? ['tropical', 'grape', 'spice'] : ['berry', 'plum', 'caramel']; });
    }
  });

  /* ================= WET-HULLED ================= */
  function wh(v) {
    var m = v, days = Math.round(4 + (m - 25) * 0.25), dark = clamp((m - 25) / 25);
    return { m: m, days: Math.max(2, days), dark: dark, crack: clamp((m - 38) / 14) };
  }
  H.item({
    id: 'wet-hulled', room: 'bean', e: '🌧️', n: '湿刨法（Giling basah）|Wet-hulled (giling basah)',
    what: '印尼（特别是苏门答腊）常用的处理法：去果皮、短暂发酵和清洗后，只晒一两天，在豆子还很湿（含水约 30–50 %）时就用机器把羊皮纸层刨掉，再把“裸豆”晒干。豆子颜色偏深蓝绿，咖啡喝起来泥土味、草本、厚重，酸度低。|A method common in Indonesia, especially Sumatra: after pulping, a short ferment and washing, the beans dry for only a day or two and the parchment is hulled off while they are still very wet (about 30–50 % moisture); the "naked" beans then finish drying. They look dark bluish-green, and the cup is earthy, herbal and heavy-bodied with low acidity.',
    how: '一般处理法会带着羊皮纸层晒到约 11 %，再脱壳。湿刨法提早脱壳，所以豆子很快晒干，适合多雨的地方和需要快点卖豆的小农。但湿软的豆子在刨的时候会被压扁、裂开（“羊蹄”状），没有羊皮纸保护，晒的时候也更容易沾到泥土和霉，形成这种独特的厚重和泥土味。|Usually beans dry in their parchment to about 11 % before hulling. Wet-hulling strips the parchment early, so beans dry fast: useful in rainy regions and for smallholders who need to sell quickly. But soft wet beans get squashed and split in the huller (a "goat\'s hoof" shape), and without parchment they pick up earthy and musty notes as they dry, which gives the heavy, earthy cup.',
    nums: [['刨壳时含水|Moisture at hulling', '约 30–50 %|about 30–50 %'], ['刨壳前晒|Drying before hulling', '约 1–2 天|about 1–2 days'], ['裸豆再晒|Drying after hulling', '约 2–5 天到约 12–13 %|about 2–5 days to about 12–13 %']],
    gear: '去果皮机、帆布或水泥晒场、湿刨机（giling basah 机）|Pulper, tarps or concrete patio, wet huller (giling basah machine)',
    method: ['摘果后去果皮，放一晚让黏膜松开。|Pulp the cherries and leave them overnight to loosen the mucilage.', '洗掉黏膜，晒约 1–2 天。|Wash off the mucilage and dry for about 1–2 days.', '豆子含水约 30–50 % 时送进湿刨机，去掉羊皮纸层。|At about 30–50 % moisture, put them through the wet huller to strip the parchment.', '把湿的裸豆铺开晒到约 12–13 %。|Spread the wet naked beans and dry them to about 12–13 %.'],
    fixes: [['豆子裂开很多|Many split beans', '刨的时候太湿；再晒久一点。|Too wet at hulling; dry a little longer first.'], ['霉味|Musty taste', '裸豆晒的时候要铺薄、避雨、常翻。|Spread naked beans thin, keep off rain and turn often.']],
    year: 1975, place: ['印尼苏门答腊|Sumatra, Indonesia', 2.6, 98.7],
    hist: '湿刨法大约从 1970 年代起在苏门答腊和印尼其他岛普及（年份是大概），因为当地多雨，小农也需要快点把豆子卖给收购商。|Wet-hulling spread across Sumatra and other Indonesian islands from around the 1970s (the year is approximate), because of the rainy climate and smallholders\' need to sell quickly to collectors.',
    facts: ['在印尼语里，“giling basah”就是“湿磨”的意思。|In Indonesian, "giling basah" means "wet grinding".', '湿刨的生豆常常是深蓝绿色，和别的产区很不一样。|Wet-hulled green beans are often a distinctive dark bluish-green.'],
    safety: '刨壳机有转动部件和皮带，手要远离。|Hullers have moving parts and belts; keep hands clear.',
    quiz: [['湿刨法什么时候刨掉羊皮纸层？|When is the parchment removed in wet-hulling?', ['豆子还很湿的时候|While the beans are still wet', '烘焙以后|After roasting', '从不去掉|Never'], 0, '含水约 30–50 %。|At about 30–50 % moisture.'], ['湿刨咖啡通常是什么味道？|How does wet-hulled coffee usually taste?', ['泥土、厚重、低酸|Earthy, heavy, low acidity', '很酸、像柠檬|Very sour, lemony', '像牛奶|Milky'], 0, '这是苏门答腊咖啡的特色。|That is the classic Sumatra profile.'], ['为什么印尼常用湿刨法？|Why is it common in Indonesia?', ['多雨、要快点卖豆|Rainy climate and quick sales', '比较冷|It is cold', '为了去掉咖啡因|To remove caffeine'], 0, '豆子干得快很多。|The beans dry much faster.']],
    wiki: ['Wet-hulling', '湿刨法'], media: 'giling basah wet hulled sumatra',
    ctrl: { n: '刨壳时含水|Moisture at hulling', min: 25, max: 55, step: 5, val: 40, unit: '%' },
    out: function (v) {
      var w = wh(v);
      return [['之后再晒（约）|Drying after (about)', w.days + ' 天|' + w.days + ' days'], ['生豆颜色|Green bean colour', w.dark > 0.6 ? '深蓝绿|Dark bluish-green' : w.dark > 0.3 ? '蓝绿|Bluish-green' : '偏浅绿|Paler green'],
        ['裂豆|Split beans', w.crack > 0.5 ? '很多 ✗|Many ✗' : w.crack > 0 ? '一些|Some' : '少|Few'], ['杯中|In the cup', w.dark > 0.5 ? '很厚重、泥土、草本|Very heavy, earthy, herbal' : '厚重、少一点泥土味|Heavy, a little less earthy']];
    },
    chain: ['去皮清洗|Pulp and wash', '晒 1–2 天|Dry 1–2 days', '湿刨|Wet hulling', '裸豆再晒|Naked beans dry', '杯中|In the cup'],
    view: { cam: [1.2, 3.0, 6.2], at: [0, 0.8, 0] }, powerAt: 1, bg: '#d9e2e6',
    steps: [
      { c: '去皮、洗过的带壳豆（羊皮纸层是浅黄色）在帆布上只晒一两天，天空常常有雨云。|Pulped, washed beans in their pale parchment dry on tarps for just a day or two, under frequent rain clouds.', chain: 1, cam: [-0.2, 2.6, 3.2], at: [-1.2, 0.3, 0], d: 7 },
      { c: '豆子还很湿就送进湿刨机。|While still wet, the beans go into the wet huller.', chain: 2, cam: [0.8, 2.6, 2.8], at: [0.2, 1.0, -0.4], d: 6 },
      { c: 'X 光：滚筒把湿软的羊皮纸层刨掉（左边出来），裸豆从前面出来，有些被压扁裂开（示意）。|X-ray: the drum strips off the soft wet parchment (out on the left), and naked beans come out at the front, some squashed and split (illustration).', chain: 2, cam: [0.6, 1.6, 2.2], at: [0.2, 0.8, -0.4], xray: true },
      { c: '湿的裸豆铺开晒，颜色变成深蓝绿。|The wet naked beans dry spread out, turning dark bluish-green.', chain: 3, cam: [2.0, 2.2, 2.8], at: [1.5, 0.2, 0.5], d: 8 },
      { c: '杯中（示意）：厚重、泥土和草本味，酸度低。|In the cup (illustration): heavy, earthy and herbal, with low acidity.', chain: 4, cam: [1.4, 2.2, 3.4], at: [0.4, 0.6, 1.0], d: 7 }
    ],
    sound: 'water', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.4 : 0.15; },
    build: function (K, S) {
      var M = K.m; yard(K, '#8f8a78');
      /* rain cloud */
      var cl = K.group([-1.2, 3.0, -0.6]);
      for (var i = 0; i < 6; i++) K.ball(0.3 + rnd(i) * 0.15, M.matte('#9aa3ad'), [(i - 2.5) * 0.28, rnd(i + 1) * 0.15, rnd(i + 2) * 0.2], { p: cl });
      K.particles(50, '#9fc5e8', 0.05, function (j, v, S2) { if (S2.step !== 0) return false; var u = H.frac(S2.t * 1.4 + rnd(j)); v.set(-1.2 + (rnd(j + 1) - 0.5) * 1.5, 2.8 - u * 2.6, -0.6 + (rnd(j + 2) - 0.5) * 0.6); }, { o: 0.8 });
      K.on(function (S2) { cl.visible = S2.step === 0; });
      /* tarp with parchment beans */
      K.box(1.5, 0.02, 1.1, M.fabric('#2f6db3'), [-1.2, 0.01, 0.1], { r: 0.005 });
      var pb = inst(K, beanGeo('arabica'), M.gloss('#ffffff', { own: true, roughness: 0.4 }), beanRows(180, -1.2, 0.02, 0.1, 1.35, 0.95, 0.08, '#e7d7a8', 5));
      K.label('带壳湿豆 约 50 %|Wet beans in parchment, about 50 %', [-1.2, 0.5, 0.1], { to: 1 });
      /* huller */
      var HU = K.group([0.2, 0, -0.4]);
      K.box(0.9, 0.8, 0.6, M.gloss('#a33b2a'), [0, 0.6, 0], { p: HU, r: 0.04, shell: true });
      K.lathe([[0.1, 0], [0.38, 0.36], [0.4, 0.4]], M.steel(), [0, 1.0, 0], { p: HU });
      var hd = K.group([0, 0.62, 0], { p: HU });
      K.cyl(0.22, 0.22, 0.48, M.chrome(), [0, 0, 0], { p: hd, rx: Math.PI / 2 });
      for (var r = 0; r < 8; r++) K.box(0.03, 0.06, 0.46, M.iron(), [Math.cos(r * 0.785) * 0.22, Math.sin(r * 0.785) * 0.22, 0], { p: hd, rz: r * 0.785 });
      K.cyl(0.18, 0.18, 0.12, M.iron(), [0.55, 0.45, 0.0], { p: HU, rx: Math.PI / 2 });
      K.box(0.04, 0.5, 0.06, M.rubber('#222'), [0.55, 0.65, 0.07], { p: HU });
      K.box(0.3, 0.05, 0.25, M.steel(), [0, 0.18, 0.4], { p: HU, rx: 0.35 });
      K.on(function (S2) { hd.rotation.z = -S2.t * 5; });
      K.label('湿刨机|Wet huller', [0.2, 1.65, -0.4], { from: 1, to: 2 });
      K.label('羊皮纸层|Parchment', [-0.55, 0.85, -0.4], { xray: true, from: 2, to: 2 });
      K.label('裸豆|Naked beans', [0.2, 0.25, 0.4], { from: 2, to: 2 });
      K.particles(36, '#e7d7a8', 0.07, function (j, v, S2) { if (S2.step < 1 || S2.step > 2) return false; var u = H.frac(S2.t * 0.9 + rnd(j)); v.set(0.2 + (rnd(j + 1) - 0.5) * 0.3, 1.5 - u * 0.75, -0.4 + (rnd(j + 2) - 0.5) * 0.3); }, { o: 1 });
      K.particles(40, '#efe3c5', 0.05, function (j, v, S2) { if (S2.step !== 2) return false; var u = H.frac(S2.t * 0.8 + rnd(j)); v.set(-0.25 - u * 0.4, 0.7 - u * 0.6 + Math.sin(u * 9 + j) * 0.03, -0.4 + (rnd(j + 3) - 0.5) * 0.25); }, { o: 1 });
      var nb = K.particles(36, '#5c7a6a', 0.07, function (j, v, S2) { if (S2.step !== 2) return false; var u = H.frac(S2.t * 0.7 + rnd(j)); v.set(0.2 + (rnd(j + 1) - 0.5) * 0.2, 0.3 - u * 0.25, -0.1 + u * 0.55); }, { o: 1 });
      /* naked beans drying: colour by moisture at hulling */
      K.box(1.4, 0.02, 1.0, M.fabric('#3a3f45'), [1.5, 0.01, 0.6], { r: 0.005 });
      var nk = inst(K, beanGeo('arabica'), M.gloss('#ffffff', { own: true, roughness: 0.3 }), beanRows(170, 1.5, 0.02, 0.6, 1.25, 0.85, 0.075, '#4f6f68', 9));
      K.on(function (S2) {
        var w = wh(S2.v), dry = S2.step === 3 ? S2.f : S2.step > 3 ? 1 : 0;
        nk.visible = S2.step >= 3;
        setCols(nk, new Array(170), function (j, out) { var split = rnd(j + 77) < w.crack * 0.5; return lerpHex('#8ea79a', w.dark > 0.5 ? '#2f5a5a' : '#4f7a6a', dry * (0.7 + w.dark * 0.3) + (rnd(j) - 0.5) * 0.1, out).offsetHSL(0, 0, split ? -0.08 : 0); });
      });
      K.label('裸豆变深蓝绿|Naked beans turn bluish-green', [1.5, 0.55, 0.6], { from: 3, to: 3 });
      sign(K, [2.45, 0, -0.3], 0.62, 0.46, function (x, W, Hh, S2) { var w = wh(S2.v); board(x, W, Hh, '#f2f0e8', [['刨壳时 at hulling', 0.17, 0.13], [w.m + ' %', 0.47, 0.3, '#2b5d34'], ['再晒 ' + w.days + ' 天 days', 0.8, 0.15, '#3b5a70']]); }, { top: 1.25, ry: -0.4 });
      var cup = C.cup(K, [0.4, 0, 1.1], 0.26, 0.34, {});
      K.on(function (S2) { cup.g.visible = S2.step === 4; cup.fill(S2.step === 4 ? 0.85 : 0); pb.visible = S2.step <= 2; });
      flav(K, S, [0.4, 0.05, 1.1], function () { return wh(S.v).dark > 0.5 ? ['earth', 'herb', 'wood'] : ['earth', 'choc', 'spice']; });
    }
  });

  /* ================= WATER ================= */
  function wat(v, S) {
    var gh = v, kh = X(S, 'kh', 40), tds = Math.round(gh * 0.75 + kh * 0.75 + 15);
    var ext = clamp(gh / 120) * 0.8 + 0.2, buf = clamp(kh / 80);
    var verdict = gh < 30 ? 'flat' : gh > 200 ? 'hard' : kh > 90 ? 'dull' : kh < 15 ? 'sour' : 'good';
    return { gh: gh, kh: kh, tds: tds, ext: ext, buf: buf, verdict: verdict, scale: clamp((gh - 120) / 150) };
  }
  H.item({
    id: 'water', room: 'bean', e: '🚰', n: '冲咖啡的水|Water for coffee',
    what: '一杯咖啡约 98 % 是水，所以水的成分会大大改变味道。最重要的是“硬度”（钙、镁）和“碱度”（碳酸氢根）：硬度帮忙把味道萃取出来，碱度会中和咖啡的酸。|A cup of coffee is about 98 % water, so what is in the water changes the taste a lot. The two big numbers are hardness (calcium and magnesium), which helps pull flavour out, and alkalinity (bicarbonate), which neutralises coffee\'s acids.',
    how: '镁和钙离子带正电，能“抓住”咖啡里的一些香味分子，把它们从咖啡粉带进水里；太软（例如纯净水、蒸馏水）萃取不够，味道扁平、空洞。碳酸氢根像缓冲剂，会吃掉咖啡的酸：一点点让味道平衡，太多就让咖啡变得沉闷、像粉笔。太硬的水还会在热水壶和咖啡机里结水垢。精品咖啡协会（SCA）建议的范围（大约）：总溶解固体约 75–250 mg/L（目标约 150），总硬度约 50–175 ppm，碱度约 40 ppm，没有氯味。|Magnesium and calcium ions are positively charged and can grab some flavour molecules, carrying them from the grounds into the water; water that is too soft (pure or distilled) under-extracts and tastes flat and hollow. Bicarbonate is a buffer that eats coffee\'s acids: a little gives balance, too much makes coffee dull and chalky. Very hard water also leaves scale in kettles and machines. The Specialty Coffee Association suggests roughly: total dissolved solids about 75–250 mg/L (target about 150), total hardness about 50–175 ppm and alkalinity about 40 ppm, with no chlorine.',
    nums: [['总溶解固体|Total dissolved solids', '约 75–250 mg/L，目标约 150|about 75–250 mg/L, target about 150'], ['硬度|Hardness', '约 50–175 ppm（以 CaCO₃ 计）|about 50–175 ppm as CaCO₃'], ['碱度|Alkalinity', '约 40 ppm|about 40 ppm'], ['pH|pH', '约 6.5–7.5|about 6.5–7.5']],
    gear: 'TDS 笔、滤水壶或滤芯、矿物质包（自己调水）、电子秤|TDS pen, filter jug or cartridge, mineral packets (to make your own water), scale',
    method: ['先尝尝和量一下你的自来水（TDS 笔）。|Taste and measure your tap water first (TDS pen).', '有氯味就用活性炭滤水壶过滤。|If it tastes of chlorine, use a carbon filter jug.', '太硬就过滤或混一点纯净水。|If it is very hard, filter it or mix in some pure water.', '太软（纯净水）就加矿物质包。|If it is very soft (pure water), add a mineral packet.', '用同一种豆子冲两杯比较，选你喜欢的。|Brew the same beans with two waters and compare.'],
    fixes: [['咖啡很扁、空洞|Coffee tastes flat and hollow', '水太软，加一点矿物质或混自来水。|The water is too soft; add minerals or mix in tap water.'], ['咖啡沉闷、像粉笔|Dull or chalky coffee', '碱度太高，过滤或混纯净水。|Alkalinity is too high; filter it or mix with pure water.'], ['水壶里有白色水垢|White scale in the kettle', '水太硬，用滤水或定期除垢。|Hard water; filter it and descale regularly.']],
    year: 2009, place: ['英国（研究常被引用）|UK (much-cited research)', 51.38, -2.36],
    hist: '水对咖啡的影响很早就被注意到。2014 年左右，英国巴斯大学的化学研究和咖啡师 Maxwell Colonna-Dashwood 合著的书《Water for Coffee》让大家更重视镁和碱度（年份是大概）。SCA 的水质标准后来也更新过。|People noticed long ago that water changes coffee. Around 2014, chemistry work from the University of Bath with barista Maxwell Colonna-Dashwood (the book "Water for Coffee") made magnesium and alkalinity famous (the year is approximate). The SCA water standard has also been updated.',
    facts: ['同一包豆子在不同城市冲，味道可能很不一样，就是因为水。|The same beans can taste very different in two cities just because of the water.', '蒸馏水冲出来的咖啡往往很酸、很空。|Coffee brewed with distilled water often tastes sharp and empty.'],
    safety: '不要喝含铅或不干净的水；调水用食品级矿物质，照说明的分量。|Don\'t drink unsafe or contaminated water; use food-grade minerals at the stated doses.',
    quiz: [['一杯咖啡大约多少是水？|About how much of a cup of coffee is water?', ['约 98 %|About 98 %', '约 50 %|About 50 %', '约 10 %|About 10 %'], 0, '所以水很重要。|That is why water matters.'], ['水里的碳酸氢根（碱度）会怎样影响咖啡？|What does bicarbonate (alkalinity) do?', ['中和咖啡的酸|Neutralises acids', '增加咖啡因|Adds caffeine', '让咖啡变甜|Adds sugar'], 0, '太多会让咖啡沉闷。|Too much makes coffee dull.'], ['用蒸馏水冲咖啡通常会？|Brewing with distilled water usually tastes?', ['扁平、空洞、偏酸|Flat, hollow, sharp', '很甜很浓|Sweet and strong', '有泥土味|Earthy'], 0, '没有矿物质帮忙萃取。|No minerals help extraction.']],
    wiki: ['Water hardness', '硬水'], media: 'coffee water TDS chemistry',
    ctrl: { n: '硬度（钙镁）|Hardness (calcium, magnesium)', min: 0, max: 300, step: 10, val: 80, unit: 'ppm' },
    more: [{ id: 'kh', e: '🧪', n: '碱度（碳酸氢根）|Alkalinity (bicarbonate)', min: 0, max: 150, step: 5, val: 40, unit: 'ppm' }],
    out: function (v, S) {
      var w = wat(v, S);
      return [['总溶解固体（约）|Total dissolved solids (about)', w.tds + ' mg/L'], ['萃取|Extraction', w.gh < 30 ? '不够|Too little' : w.gh > 200 ? '太多，容易苦|Too much, may be harsh' : '刚好 ✓|Good ✓'], ['酸|Acidity', w.kh > 90 ? '被吃掉，沉闷|Flattened, dull' : w.kh < 15 ? '很尖锐|Sharp' : '平衡 ✓|Balanced ✓'],
        ['杯中|In the cup', { flat: '扁平、空洞|Flat and hollow', hard: '苦、粗糙，水壶结垢|Harsh, with kettle scale', dull: '沉闷、像粉笔|Dull and chalky', sour: '很酸、尖锐|Very sharp and sour', good: '甜、清楚、平衡 ✓|Sweet, clear, balanced ✓' }[w.verdict]]];
    },
    chain: ['水|Water', '硬度：抓住香味|Hardness grabs flavour', '碱度：中和酸|Alkalinity buffers acid', '水垢|Scale', '杯中|In the cup'],
    view: { cam: [0.6, 2.3, 4.6], at: [0, 0.8, 0] }, powerAt: 1,
    steps: [
      { c: '三壶水：纯净水、你调的水、很硬的水。TDS 笔量出水里溶解了多少东西。|Three jugs: pure water, your water and very hard water. A TDS pen measures how much is dissolved.', chain: 0, cam: [0.2, 1.8, 3.2], at: [0, 0.7, 0], d: 6 },
      { c: '放大镜（示意）：镁和钙离子（绿、蓝）抓住咖啡粉里的香味分子（橙），把它们带进水里。硬度越高，抓得越多。|Lens (illustration): magnesium and calcium ions (green, blue) grab flavour molecules (orange) from the grounds and carry them into the water. More hardness grabs more.', chain: 1, cam: [0.2, 1.6, 2.7], at: [0.1, 1.35, 0.4] },
      { c: '放大镜（示意）：碳酸氢根（白）遇到咖啡的酸（红）就把它中和掉。一点点刚好，太多就把酸都吃光了。|Lens (illustration): bicarbonate (white) meets coffee acids (red) and neutralises them. A little is right; too much eats all the acidity.', chain: 2, cam: [0.2, 1.6, 2.7], at: [0.1, 1.35, 0.4] },
      { c: 'X 光：硬水加热后，钙变成白色水垢粘在水壶底和电热管上。|X-ray: when hard water is heated, calcium forms white scale on the kettle bottom and element.', chain: 3, cam: [-0.6, 1.4, 2.2], at: [-1.2, 0.6, 0.2], xray: true },
      { c: '同一包豆子冲出来的咖啡（示意）：看颜色和右边的味道卡。|The same beans brewed (illustration): see the colour and the taste card on the right.', chain: 4, cam: [0.5, 1.6, 2.9], at: [0.4, 0.5, 0.6], d: 7 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 4 ? 0.3 : 0.05; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { top: '#d9d2c4', tile: '#eef2f2' });
      function jug(pos, col, name, lvl) {
        var g = K.group(pos);
        K.lathe([[0.001, 0], [0.28, 0], [0.3, 0.05], [0.3, 0.8], [0.24, 0.92], [0.25, 0.95]], M.glass('#f2fbff', 0.22), null, { p: g });
        K.tube([[0.3, 0.75, 0], [0.48, 0.7, 0], [0.48, 0.3, 0], [0.3, 0.25, 0]], 0.03, M.glass('#f2fbff', 0.4), { p: g, seg: 20 });
        var w = K.liquid([0, 0.04, 0], 0.27, 0.8, col, { p: g }); w.set(lvl, 0, 0);
        K.label(name, [pos[0], 1.1 + (Math.abs(pos[0]) > 0.1 ? 0.12 : 0), pos[2]], { to: 0 });
        return g;
      }
      jug([-0.8, 0, -0.4], '#e8f6ff', '纯净水|Pure water', 0.6);
      var mine = jug([0, 0, -0.4], '#cfeaff', '你的水|Your water', 0.66);
      jug([0.8, 0, -0.4], '#d7e6d8', '硬水|Hard water', 0.62);
      /* TDS pen */
      var pen = K.group([0.05, 0.9, -0.4]);
      K.box(0.08, 0.5, 0.06, M.plastic('#2d3a4a'), [0, 0.25, 0], { p: pen, r: 0.02 });
      K.screen(0.06, 0.12, function (x, W, Hh, S2) { x.fillStyle = '#c8e6c9'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#1b3a1b'; x.font = '700 ' + Hh * 0.32 + 'px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(wat(S2.v, S2).tds), W / 2, Hh / 2); }, [0, 0.34, 0.035], { p: pen });
      K.on(function (S2) { pen.visible = S2.step === 0; pen.position.y = 0.5 + Math.max(0, 0.3 - S2.f * 0.6); });
      /* ion lens */
      var LP = [0.1, 1.4, 0.4], lg = K.group(LP);
      K.torus(0.56, 0.03, M.brass(), [0, 0, 0], { p: lg, cast: false });
      K.mesh(new T.CircleGeometry(0.55, 40), new T.MeshBasicMaterial({ color: '#f4f8fb', transparent: true, opacity: 0.95, toneMapped: false }), [0, 0, -0.01], { p: lg, cast: false });
      function ions(n, col, sz, fn) { var p = K.particles(n, col, sz * 2, fn, { p: lg, tex: 'spark', o: 1 }); p.material.depthTest = false; p.renderOrder = 9; return p; }
      ions(40, '#2f8a5b', 0.07, function (i, v, S2) { var w = wat(S2.v, S2); if (S2.step !== 1 || i >= Math.round(40 * clamp(w.gh / 250))) return false; var a = rnd(i) * 6.28 + S2.t * 0.3, r = 0.45 * Math.sqrt(rnd(i + 1)); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.02); });
      ions(30, '#3b6ea5', 0.07, function (i, v, S2) { var w = wat(S2.v, S2); if (S2.step !== 1 || i >= Math.round(30 * clamp(w.gh / 250))) return false; var a = rnd(i + 40) * 6.28 - S2.t * 0.25, r = 0.45 * Math.sqrt(rnd(i + 41)); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.02); });
      ions(30, '#e0862f', 0.06, function (i, v, S2) { if (S2.step !== 1) return false; var w = wat(S2.v, S2), free = rnd(i + 80) < w.ext, u = H.frac(S2.t * 0.15 + rnd(i)); v.set(-0.45 + (free ? u * 0.9 : 0.05 * rnd(i + 3)), -0.35 + rnd(i + 5) * 0.7, 0.02); });
      ions(40, '#c62828', 0.06, function (i, v, S2) { if (S2.step !== 2) return false; var w = wat(S2.v, S2); if (rnd(i + 90) < w.buf * 0.95) return false; var a = rnd(i + 91) * 6.28 + S2.t * 0.2, r = 0.45 * Math.sqrt(rnd(i + 92)); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.02); });
      ions(40, '#ffffff', 0.08, function (i, v, S2) { if (S2.step !== 2 || i >= Math.round(40 * clamp(wat(S2.v, S2).kh / 150))) return false; var a = rnd(i + 120) * 6.28 - S2.t * 0.2, r = 0.45 * Math.sqrt(rnd(i + 121)); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.03); });
      K.screen(0.9, 0.14, function (x, W, Hh, S2) { x.clearRect(0, 0, W, Hh); tag(x, S2.step === 1 ? 'Mg²⁺ · Ca²⁺ → 香味 flavour' : 'HCO₃⁻ + 酸 acid', W / 2, Hh / 2, Hh * 0.55, '#2b3a4a'); }, [0, -0.66, 0.02], { p: lg }).material.transparent = true;
      K.on(function (S2) { lg.visible = S2.step === 1 || S2.step === 2; });
      /* kettle with scale (X-ray) */
      var KP = [-1.2, 0, 0.2], kg = K.group(KP);
      K.box(0.62, 0.05, 0.62, M.black(), [0, 0.025, 0], { p: kg, r: 0.03 });
      K.lathe([[0.001, 0.05], [0.3, 0.05], [0.32, 0.12], [0.3, 0.7], [0.18, 0.82]], M.steel(), null, { p: kg, shell: true });
      var kw = K.liquid([0, 0.1, 0], 0.28, 0.6, '#cfeaff', { p: kg }); kw.set(0.5, 0, 0);
      K.torus(0.18, 0.025, M.chrome(), [0, 0.14, 0], { p: kg, rx: Math.PI / 2 });
      var sc = inst(K, sphereGeo(8), M.matte('#f4f1e8', { own: true }), (function () { var L = []; for (var i = 0; i < 120; i++) { var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.27; L.push([Math.cos(a) * q, 0.1 + rnd(i + 2) * 0.02, Math.sin(a) * q, 0, 0, 0, 0.03 + rnd(i + 3) * 0.03, 0.018, 0.03 + rnd(i + 4) * 0.03]); } return L; })(), kg);
      K.steam([KP[0], 0.95, KP[2]], function (S2) { return S2.step === 3 ? 0.6 : 0; }, { h: 0.8, r: 0.1, n: 20, size: 0.18, o: 0.4 });
      K.label('水垢|Scale', [KP[0] + 0.55, 0.3, KP[2] + 0.2], { xray: true, from: 3, to: 3 });
      K.on(function (S2) { var w = wat(S2.v, S2); sc.count = Math.round(120 * clamp((w.gh - 30) / 220)); });
      /* brewed cup + taste card */
      var cup = C.cup(K, [0.2, 0, 0.7], 0.26, 0.34, {});
      K.on(function (S2) { var w = wat(S2.v, S2); cup.fill(S2.step === 4 ? 0.85 : 0.0); cup.g.visible = S2.step === 4; C.brewColor(cup.mat.color, 0.45 + w.ext * 0.35 + w.buf * 0.15, null); cup.topMat.color.copy(cup.mat.color); C.dull(cup); });
      var wsign = sign(K, [1.05, 0, 0.6], 0.7, 0.5, function (x, W, Hh, S2) {
        var w = wat(S2.v, S2), good = w.verdict === 'good';
        board(x, W, Hh, good ? '#eef6ea' : '#f8ede4', [['硬度 ' + w.gh + ' · 碱度 ' + w.kh + ' ppm', 0.17, 0.12], ['TDS ' + w.tds, 0.42, 0.22, '#2b3a4a'],
          [{ flat: '扁平 Flat', hard: '粗糙 Harsh', dull: '沉闷 Dull', sour: '尖酸 Sharp', good: '平衡 Balanced ✓' }[w.verdict], 0.72, 0.2, good ? '#2b5d34' : '#b3261e']]);
      }, { top: 0.95, ry: -0.35 });
      K.on(function (S2) { wsign.visible = S2.step === 4 || S2.step === 0; });
    }
  });

  /* ================= FRESHNESS ================= */
  function fresh(v, S) {
    var st = X(S, 'store', 1), loss = [2.2, 1.0, 0.8, 0.35][st], d = v * loss;
    var co2 = Math.exp(-v / (st === 3 ? 30 : 9)), aroma = clamp(1 - Math.max(0, d - 10) / 50);
    var stage = v < 3 ? 'rest' : d <= 30 ? 'peak' : d <= 60 ? 'fading' : 'stale';
    return { d: v, st: st, co2: co2, aroma: aroma, stage: stage, bloom: clamp(co2 * 1.1) };
  }
  H.item({
    id: 'freshness', room: 'bean', e: '📅', n: '新鲜度和保存|Freshness and storage',
    what: '刚烘好的咖啡豆里充满二氧化碳，几天后才适合冲；之后香味慢慢跑掉、和氧气反应变旧。豆子大约在烘焙后几天到一个月最好喝，磨成粉后香味十几分钟就跑掉很多。|Freshly roasted beans are full of carbon dioxide and are best brewed after a few days of rest; after that the aromas slowly escape and react with oxygen until the coffee is stale. Beans taste best from a few days to about a month after roasting, and ground coffee loses much of its aroma within minutes.',
    how: '烘焙时豆子里产生大量二氧化碳，之后几天到几周慢慢排出（“排气”）。太新鲜时气体会把水推开，萃取不均，浓缩的 crema 很多、很粗；所以手冲常等约 3–14 天，浓缩约 7–21 天。气体少了以后，氧气、水分、热和光会让油脂氧化、香味分子跑掉，咖啡变得扁平、像纸板。所以要用密封、不透光的容器，放阴凉处；冷冻也可以，但要分小包、密封，拿出来回温后再打开，以免结水。冲煮时的“闷蒸”（bloom）鼓起来的高度，就是二氧化碳还剩多少的简单指标。|Roasting makes lots of CO2, which leaves over days and weeks ("degassing"). Too fresh, the gas pushes water away, extraction is uneven and espresso crema is huge and coarse, so many people wait about 3–14 days for filter and 7–21 for espresso. Once the gas is low, oxygen, moisture, heat and light oxidise the oils and let aromas escape, and coffee turns flat and papery. So store it airtight, away from light, somewhere cool; freezing works if portioned and sealed and thawed before opening so no water condenses. The bloom when you first wet the grounds is a simple sign of how much CO2 is left.',
    nums: [['休息|Resting', '手冲约 3–14 天，浓缩约 7–21 天|about 3–14 days for filter, 7–21 for espresso'], ['最好喝|Best', '烘焙后约 1 个月内|within about a month of roasting'], ['磨粉后|After grinding', '约 15–30 分钟就少很多香味|much aroma lost within about 15–30 minutes'], ['保存|Storage', '密封、避光、阴凉|airtight, dark, cool']],
    gear: '有单向排气阀的袋子或密封罐、标着烘焙日期的包装、磨豆机|A valve bag or airtight canister, bags marked with the roast date, a grinder',
    method: ['买有烘焙日期的豆子，不要只看保质期。|Buy beans with a roast date, not just a best-before date.', '装在单向阀袋子或密封罐，放在阴凉、不透光的地方。|Keep them in a valve bag or airtight canister somewhere cool and dark.', '每次冲之前才磨。|Grind just before brewing.', '吃不完的分小包密封冷冻，拿出来回到室温再打开。|Portion and seal extras in the freezer, and let them reach room temperature before opening.'],
    fixes: [['浓缩冒很多大泡、很难稳定|Espresso is foamy and erratic', '豆子太新鲜，再放几天。|The beans are too fresh; rest them a few more days.'], ['咖啡扁平、像纸板|Coffee tastes flat or papery', '豆子太旧或保存不好。|The beans are stale or stored badly.'], ['闷蒸几乎不鼓|The bloom barely rises', '二氧化碳已经很少，豆子可能太旧。|Little CO2 is left; the beans may be old.']],
    year: 1960, place: ['意大利（单向排气阀）|Italy (one-way valve)', 45.4, 11.9],
    hist: '单向排气阀袋子在 1960 年代由意大利的 Goglio 公司发明，让新鲜烘焙的豆子可以马上包装，又不会胀破（年份是大概）。|The one-way degassing valve for bags was invented in Italy by the Goglio company in the 1960s, so freshly roasted beans could be packed straight away without bursting (the year is approximate).',
    facts: ['冰箱冷藏（不是冷冻）反而容易让豆子吸味、受潮。|The fridge (not the freezer) can make beans absorb smells and moisture.', '透明玻璃罐好看，但光会加快变旧。|Clear glass jars look nice, but light speeds up staling.'],
    safety: '冷冻的豆子回温后再打开，避免水汽凝结。没有安全问题，只是味道会变差。|Let frozen beans warm before opening so water doesn\'t condense. Stale coffee is safe, it just tastes worse.',
    quiz: [['刚烘好的豆子为什么要“休息”几天？|Why rest freshly roasted beans a few days?', ['让二氧化碳排出一些|To let some CO2 escape', '让它变冷|To cool them', '让咖啡因增加|To add caffeine'], 0, '气体太多会萃取不均。|Too much gas makes extraction uneven.'], ['单向排气阀的作用？|What does a one-way valve do?', ['让气体出去，空气进不来|Lets gas out, keeps air out', '加热豆子|Heats beans', '磨豆子|Grinds beans'], 0, '袋子不会胀破，氧气也进不来。|The bag won\'t burst and oxygen stays out.'], ['什么时候磨豆子最好？|When is the best time to grind?', ['冲之前才磨|Just before brewing', '买回来就全部磨|All at once when bought', '冲完再磨|After brewing'], 0, '磨粉后香味跑得很快。|Ground coffee loses aroma fast.']],
    wiki: ['Coffee preparation', '咖啡'], media: 'coffee bloom degassing roast date',
    ctrl: { n: '烘焙后天数|Days since roasting', min: 0, max: 90, step: 1, val: 10, unit: '天|days' },
    more: [{ id: 'store', e: '🫙', n: '保存方式|Storage', min: 0, max: 3, step: 1, val: 1, names: ['开着的袋子|Open bag', '单向阀袋|Valve bag', '密封罐|Airtight canister', '密封冷冻|Sealed in freezer'] }],
    out: function (v, S) {
      var f = fresh(v, S);
      return [['二氧化碳还剩（约）|CO₂ left (about)', Math.round(f.co2 * 100) + ' %'], ['香味还剩（约）|Aroma left (about)', Math.round(f.aroma * 100) + ' %'],
        ['状态|State', { rest: '太新鲜，先休息|Too fresh, rest it', peak: '最好喝 ✓|At its best ✓', fading: '开始变淡|Starting to fade', stale: '变旧了 ✗|Stale ✗' }[f.stage]], ['闷蒸|Bloom', f.bloom > 0.6 ? '鼓很高|Rises high' : f.bloom > 0.25 ? '鼓起来 ✓|Rises ✓' : '几乎不鼓|Barely rises']];
    },
    chain: ['烘焙|Roasting', '排气|Degassing', '保存|Storage', '闷蒸|Bloom', '杯中|In the cup'],
    view: { cam: [0.6, 2.2, 4.6], at: [0, 0.8, 0] }, powerAt: 1,
    steps: [
      { c: '刚烘好的豆子装进有单向阀的袋子：二氧化碳从阀口出来，袋子不会胀破。|Fresh roasted beans go into a bag with a one-way valve: CO2 escapes through it so the bag doesn\'t burst.', chain: 1, cam: [-0.4, 1.6, 2.6], at: [-0.9, 0.8, -0.2], d: 7 },
      { c: 'X 光：豆子里的二氧化碳（白）慢慢跑出来；香味分子（橙）也在流失，氧气（蓝）会让油脂变旧（示意）。拖动滑块看天数。|X-ray: CO2 (white) slowly leaves the beans; aroma molecules (orange) escape too, and oxygen (blue) stales the oils (illustration). Drag the slider for days.', chain: 1, cam: [0.25, 1.5, 2.6], at: [0.2, 1.25, 0.4], xray: true },
      { c: '保存：开着的袋子、单向阀袋、密封罐、冷冻。看右边的卡片，豆子在哪种方式下老得最慢。|Storage: an open bag, a valve bag, an airtight canister or the freezer. The card shows which keeps beans freshest.', chain: 2, cam: [0.2, 1.7, 2.8], at: [0.2, 0.6, 0.1], d: 7 },
      { c: '闷蒸：热水一淋，咖啡粉冒泡、鼓起来。越新鲜，鼓得越高。|Bloom: hot water hits the grounds, which bubble and rise. The fresher the beans, the higher they rise.', chain: 3, cam: [0.6, 1.9, 2.0], at: [0.5, 1.1, 0.5], d: 8 },
      { c: '杯中（示意）：在最好喝的时候，香味最多；变旧以后扁平、像纸板。|In the cup (illustration): at its best it has the most aroma; stale coffee is flat and papery.', chain: 4, cam: [0.5, 1.8, 3.1], at: [0.35, 0.5, 0.75], d: 7 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 3 ? 0.35 : 0.05; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { top: '#cdbfa8', tile: '#f1ece2' });
      /* valve bag */
      var BP = [-0.9, 0, -0.2], bg = K.group(BP);
      var bag = K.box(0.55, 0.85, 0.3, M.matte('#3c2c22'), [0, 0.425, 0], { p: bg, r: 0.06 });
      K.box(0.56, 0.08, 0.06, M.matte('#2a1e17'), [0, 0.88, 0], { p: bg, r: 0.02 });
      K.cyl(0.05, 0.05, 0.02, M.plastic('#d9d0c0'), [0, 0.6, 0.16], { p: bg, rx: Math.PI / 2 });
      K.screen(0.36, 0.14, function (x, W, Hh, S2) { x.fillStyle = '#efe2c8'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#3c2c22'; x.font = '700 ' + Hh * 0.3 + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('烘焙后 ' + S2.v + ' 天', W / 2, Hh * 0.32); x.fillText(S2.v + ' days roasted', W / 2, Hh * 0.72); }, [0, 0.36, 0.16], { p: bg });
      K.steam([BP[0], 0.62, BP[2] + 0.2], function (S2) { return S2.step === 0 ? clamp(fresh(S2.v, S2).co2 * 1.2) * 0.6 : 0; }, { h: 0.6, r: 0.05, n: 16, size: 0.12, o: 0.4 });
      K.on(function (S2) { var f = fresh(S2.v, S2); bag.scale.z = 1 + f.co2 * 0.35; });
      K.label('单向排气阀|One-way valve', [BP[0], 1.15, BP[2]], { to: 0 });
      /* beans lens */
      var LP = [0.2, 1.3, 0.4], lg = K.group(LP);
      K.torus(0.56, 0.03, M.brass(), [0, 0, 0], { p: lg, cast: false });
      K.mesh(new T.CircleGeometry(0.55, 40), new T.MeshBasicMaterial({ color: '#f4efe6', transparent: true, opacity: 0.95, toneMapped: false }), [0, 0, -0.01], { p: lg, cast: false });
      var bm = M.plastic('#5a3018', { own: true, roughness: 0.4 });
      for (var b = 0; b < 3; b++) { var bb = BN.bean(K, 'arabica', bm, [-0.25 + b * 0.25, -0.1, 0.02], 0.22, { p: lg, ry: 0.3 }); bb.rotation.x = Math.PI / 2; }
      function dots(n, col, sz, fn) { var p = K.particles(n, col, sz * 2, fn, { p: lg, tex: 'spark', o: 1 }); p.material.depthTest = false; p.renderOrder = 9; return p; }
      dots(50, '#ffffff', 0.06, function (i, v, S2) { if (S2.step !== 1) return false; var f = fresh(S2.v, S2); if (rnd(i + 3) > f.co2) return false; var u = H.frac(S2.t * 0.2 + rnd(i)); v.set(-0.35 + rnd(i + 1) * 0.7, -0.15 + u * 0.55, 0.05); });
      dots(30, '#e0862f', 0.06, function (i, v, S2) { if (S2.step !== 1) return false; var f = fresh(S2.v, S2); if (rnd(i + 30) > f.aroma) return false; var a = rnd(i + 31) * 6.28 + S2.t * 0.3; v.set(Math.cos(a) * 0.35 * rnd(i + 32), -0.1 + Math.sin(a) * 0.15, 0.05); });
      dots(30, '#3b6ea5', 0.06, function (i, v, S2) { if (S2.step !== 1) return false; var f = fresh(S2.v, S2); if (rnd(i + 60) > (1 - f.co2) * (f.st === 0 ? 1 : f.st === 3 ? 0.15 : 0.5)) return false; var a = rnd(i + 61) * 6.28 - S2.t * 0.2; v.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05); });
      K.screen(0.95, 0.14, function (x, W, Hh) { x.clearRect(0, 0, W, Hh); tag(x, 'CO₂ · 香味 aroma · O₂', W / 2, Hh / 2, Hh * 0.45, '#2b3a4a'); }, [0, -0.66, 0.02], { p: lg }).material.transparent = true;
      K.on(function (S2) { lg.visible = S2.step === 1; });
      /* storage row */
      var row = K.group([0.2, 0, 0.1]);
      K.box(0.4, 0.5, 0.25, M.matte('#8a6a4a'), [-0.95, 0.25, 0], { p: row, r: 0.05 });
      K.box(0.4, 0.6, 0.25, M.matte('#3c2c22'), [-0.45, 0.3, 0], { p: row, r: 0.05 });
      K.cyl(0.18, 0.18, 0.55, M.steel(), [0.05, 0.275, 0], { p: row });
      K.cyl(0.19, 0.19, 0.06, M.black(), [0.05, 0.58, 0], { p: row });
      K.box(0.6, 0.62, 0.5, M.white(), [0.62, 0.31, 0], { p: row, r: 0.04 });
      K.box(0.5, 0.04, 0.02, M.chrome(), [0.62, 0.5, 0.26], { p: row });
      var hl = K.box(0.5, 0.02, 0.35, M.matte('#2f8a5b'), [0, 0.01, 0.3], { p: row });
      K.on(function (S2) { row.visible = S2.step === 2; var st = X(S2, 'store', 1); hl.position.x = [-0.95, -0.45, 0.05, 0.62][st]; });
      K.label('开袋|Open', [-0.75, 0.75, 0.1], { from: 2, to: 2 }); K.label('阀袋|Valve bag', [-0.25, 0.85, 0.1], { from: 2, to: 2 });
      K.label('密封罐|Canister', [0.25, 0.85, 0.1], { from: 2, to: 2 }); K.label('冷冻|Freezer', [0.82, 0.9, 0.1], { from: 2, to: 2 });
      /* pour-over bloom */
      var DP = [0.5, 0, 0.5], dg = K.group(DP);
      K.lathe([[0.001, 0], [0.22, 0], [0.24, 0.45], [0.2, 0.52]], M.glass('#f2fbff', 0.22), null, { p: dg });
      K.lathe([[0.06, 0.55], [0.08, 0.55], [0.32, 0.9], [0.34, 0.92]], M.matte('#f4f1ea'), null, { p: dg });
      var bed = K.dome(0.24, M.matte('#5a3720', { own: true, roughness: 0.95 }), [0, 0.68, 0], { p: dg, s: [1, 0.2, 1] });
      var kt = C.kettle(K, [-0.05, 1.15, 0.5]); kt.g.scale.setScalar(0.4); kt.g.rotation.z = -0.5;
      var st = C.pour(K, '#cfeaff'), tgtV = new T.Vector3();
      K.bubbles([DP[0], 0.72, DP[2]], 0.18, 0.12, function (S2) { return S2.step === 3 ? fresh(S2.v, S2).bloom : 0; }, { n: 30, size: 0.03 });
      K.on(function (S2) {
        var f = fresh(S2.v, S2), on = S2.step === 3;
        dg.visible = S2.step >= 3; kt.g.visible = on;
        var rise = on ? clamp(S2.f * 2.5) * f.bloom : S2.step === 4 ? f.bloom * 0.6 : 0;
        bed.scale.y = 0.2 + rise * 0.6; bed.position.y = 0.68 + rise * 0.06;
        st.set(kt.tip, tgtV.set(DP[0], 0.8 + rise * 0.1, DP[2]), on && S2.f < 0.4 ? 1 : 0, 0.018);
      });
      K.label('闷蒸鼓起来|The bloom rises', [DP[0], 1.35, DP[2]], { from: 3, to: 3 });
      var fsign = sign(K, [1.35, 0, 0.3], 0.66, 0.5, function (x, W, Hh, S2) {
        var f = fresh(S2.v, S2), good = f.stage === 'peak';
        board(x, W, Hh, good ? '#eef6ea' : '#f8ede4', [[S2.v + ' 天 days · ' + ['开袋 open', '阀袋 valve', '密封罐 canister', '冷冻 freezer'][f.st], 0.17, 0.11],
          [{ rest: '先休息 Rest', peak: '最好喝 Best ✓', fading: '变淡 Fading', stale: '变旧 Stale' }[f.stage], 0.45, 0.2, good ? '#2b5d34' : '#b3261e'], ['香味 aroma ' + Math.round(f.aroma * 100) + '%', 0.78, 0.14]]);
      }, { top: 1.0, ry: -0.4 });
      K.on(function (S2) { fsign.visible = S2.step >= 2; });
      var cup = C.cup(K, [0.1, 0, 0.9], 0.24, 0.32, {});
      K.on(function (S2) { cup.g.visible = S2.step === 4; cup.fill(0.85); C.dull(cup); });
      K.steam([0.1, 0.45, 0.9], function (S2) { return S2.step === 4 ? 0.2 + fresh(S2.v, S2).aroma * 0.5 : 0; }, { h: 0.8, r: 0.12, n: 20, size: 0.18, o: 0.4 });
    }
  });

  /* ================= DECAF ================= */
  var DEC = [
    { n: '瑞士水处理法|Swiss Water method', rm: 0.999, k: '只用水和活性炭|Water and carbon filters only', t: 10, c: '#2f8a5b' },
    { n: '二氧化碳法|Supercritical CO₂', rm: 0.985, k: '高压二氧化碳溶解咖啡因|High-pressure CO₂ dissolves caffeine', t: 10, c: '#3b6ea5' },
    { n: '乙酸乙酯（“天然”）法|Ethyl acetate ("sugarcane")', rm: 0.97, k: '溶剂带走咖啡因，再蒸掉|A solvent takes caffeine away, then is steamed off', t: 10, c: '#c77d22' },
    { n: '二氯甲烷法|Methylene chloride', rm: 0.975, k: '溶剂法，残留受法规严格限制|Solvent method; residues tightly limited by law', t: 10, c: '#7b3fa6' }
  ];
  function dec(v) { var d = DEC[v], left = 95 * (1 - d.rm); return { d: d, left: Math.max(1, Math.round(left)), pct: Math.round(d.rm * 1000) / 10 }; }
  H.item({
    id: 'decaf', room: 'bean', e: '🌙', n: '低咖啡因咖啡|Decaf coffee',
    what: '低咖啡因咖啡（decaf）是在生豆阶段先把大部分咖啡因拿走，再拿去烘焙。美国的标准是去掉至少 97 %，欧盟要求烘焙豆的咖啡因不超过 0.1 %。一杯 decaf 大约还有 2–15 mg 咖啡因，不是完全没有。|Decaf beans have most of their caffeine removed while still green, before roasting. US practice is at least 97 % removed; the EU allows no more than 0.1 % caffeine in roasted beans. A cup of decaf still has about 2–15 mg, so it is not caffeine-free.',
    how: '先用水或蒸汽把生豆泡软、打开孔隙，咖啡因才能出来。瑞士水法用“生豆萃取液”（已经饱和了其他味道、但没有咖啡因的水）泡豆，只有咖啡因会从豆子跑进水里，再用活性炭把咖啡因抓住，水可以重复用。二氧化碳法在高压下让二氧化碳像液体一样，专门溶解咖啡因。溶剂法用乙酸乙酯或二氯甲烷把咖啡因带走，再用蒸汽把溶剂蒸掉；烘焙温度远高于它们的沸点。去咖啡因也会带走一点味道，所以 decaf 常常比较平淡，要小心烘焙。|Green beans are first soaked or steamed so their pores open and caffeine can leave. The Swiss Water method soaks beans in "green coffee extract": water already full of the other flavour compounds but without caffeine, so only caffeine moves out of the beans; carbon filters then trap the caffeine and the water is reused. The CO2 method uses high-pressure CO2 that acts like a liquid and dissolves caffeine selectively. Solvent methods use ethyl acetate or methylene chloride to carry caffeine away and steam the solvent off afterwards; roasting is far above their boiling points. Removing caffeine also takes some flavour, so decaf is often milder and needs careful roasting.',
    nums: [['去掉的咖啡因|Caffeine removed', '至少约 97 %（美国做法）|at least about 97 % (US practice)'], ['一杯 decaf|A cup of decaf', '约 2–15 mg（普通约 80–100 mg）|about 2–15 mg (regular about 80–100 mg)'], ['时间|Time', '约 8–12 小时|about 8–12 hours']],
    gear: '在工厂完成：浸泡罐、萃取槽、活性炭柱或高压罐、干燥机|Done in factories: soaking tanks, extractors, carbon columns or pressure vessels, dryers',
    method: ['用水或蒸汽把生豆泡软。|Soak or steam the green beans.', '让咖啡因离开豆子（水、二氧化碳或溶剂）。|Let caffeine leave the beans (by water, CO2 or solvent).', '把咖啡因从液体里抓走（活性炭等）。|Remove caffeine from the liquid (carbon filters and so on).', '把豆子晒干或烘干到约 11 %，再像普通豆一样烘焙。|Dry the beans to about 11 % and roast as usual.'],
    fixes: [['decaf 喝起来很平淡|Decaf tastes flat', '选新鲜的、处理法好的 decaf，烘焙别太深。|Choose fresh, well-processed decaf and don\'t roast it too dark.'], ['喝了还是睡不着|Still can\'t sleep', 'decaf 仍有少量咖啡因；晚上少喝或问医生。|Decaf still has a little caffeine; drink less at night or ask a doctor.']],
    year: 1906, place: ['德国不来梅|Bremen, Germany', 53.08, 8.8],
    hist: '德国商人路德维希·罗塞柳斯（Ludwig Roselius）在 1900 年代初发明了第一种商业去咖啡因方法（当时用的苯现在已经不用了），品牌叫 Kaffee HAG。二氧化碳法在 1970 年代由德国科学家 Kurt Zosel 发展出来，瑞士水法在 1980 年代商业化。|German merchant Ludwig Roselius invented the first commercial decaf process in the early 1900s (the benzene it used is no longer used), sold as Kaffee HAG. The CO2 method was developed in the 1970s by German scientist Kurt Zosel, and the Swiss Water method was commercialised in the 1980s.',
    facts: ['拿走的咖啡因常常卖给饮料和药厂。|The caffeine removed is often sold to drink and drug makers.', '乙酸乙酯天然存在于水果里，所以常被叫作“天然”法。|Ethyl acetate occurs naturally in fruit, which is why it is called "natural".'],
    safety: 'decaf 不是零咖啡因，对咖啡因很敏感、怀孕或吃某些药的人要注意分量，必要时问医生。|Decaf is not caffeine-free; people very sensitive to caffeine, pregnant, or on certain medicines should watch how much they drink and ask a doctor if unsure.',
    quiz: [['一杯 decaf 还有咖啡因吗？|Does a cup of decaf have caffeine?', ['有一点，约 2–15 mg|A little, about 2–15 mg', '完全没有|None', '比普通咖啡多|More than regular'], 0, '大部分被去掉，不是全部。|Most is removed, not all.'], ['瑞士水法用什么去咖啡因？|What does the Swiss Water method use?', ['水和活性炭|Water and carbon filters', '酒精|Alcohol', '牛奶|Milk'], 0, '没有化学溶剂。|No chemical solvents.'], ['咖啡因是在什么阶段被去掉？|When is caffeine removed?', ['生豆阶段，烘焙之前|As green beans, before roasting', '冲好以后|After brewing', '摘果之前|Before picking'], 0, '然后才烘焙。|Roasting comes afterwards.']],
    wiki: ['Decaffeination', '低咖啡因咖啡'], media: 'swiss water decaf process',
    ctrl: { n: '方法|Method', min: 0, max: 3, step: 1, val: 0, names: DEC.map(function (d) { return d.n; }) },
    out: function (v) {
      var r = dec(v);
      return [['去掉的咖啡因（约）|Caffeine removed (about)', r.pct + ' %'], ['一杯还剩（约）|Left in a cup (about)', r.left + ' mg（普通约 95 mg）|' + r.left + ' mg (regular about 95 mg)'], ['怎么做|How', r.d.k]];
    },
    chain: ['泡软生豆|Soften green beans', '咖啡因离开|Caffeine leaves', '抓走咖啡因|Trap the caffeine', '干燥|Drying', '烘焙和杯中|Roast and cup'],
    view: { cam: [0.6, 2.6, 5.2], at: [0, 1.0, 0] }, powerAt: 1, bg: '#e3e8ee',
    steps: [
      { c: '绿色的生豆先泡在温水里或用蒸汽蒸软，豆子变大，孔隙打开。|The green beans are soaked in warm water or steamed: they swell and their pores open.', chain: 0, cam: [-0.4, 2.2, 3.0], at: [-1.0, 0.9, -0.2], d: 7 },
      { c: 'X 光：咖啡因分子（紫）从豆子跑进周围的液体，其他味道（橙）大多留在豆子里（示意）。|X-ray: caffeine molecules (purple) move from the beans into the liquid around them, while most other flavours (orange) stay in the beans (illustration).', chain: 1, cam: [-0.6, 1.6, 2.4], at: [-1.0, 0.9, -0.2], xray: true },
      { c: '液体流过过滤柱：活性炭或其他方法把咖啡因抓住，干净的液体可以再用（拖动滑块换方法）。|The liquid flows through the column: carbon (or another method) traps the caffeine and the clean liquid can be reused (drag the slider to switch method).', chain: 2, cam: [0.8, 2.2, 3.0], at: [0.6, 1.1, -0.2], d: 8 },
      { c: '豆子烘干到约 11 %，颜色稍微变深，之后像普通生豆一样烘焙。|The beans are dried to about 11 %, a little darker, and then roasted like any green coffee.', chain: 3, cam: [1.6, 1.8, 2.6], at: [1.6, 0.4, 0.8], d: 6 },
      { c: '杯中：圆镜里比较一杯普通咖啡和一杯 decaf 的咖啡因（紫点，示意）。|In the cup: the lenses compare the caffeine in a regular cup and a decaf (purple dots, illustration).', chain: 4, cam: [0.25, 1.5, 4.0], at: [0.2, 0.8, 0.85], d: 7 }
    ],
    sound: 'bubble', loud: function (S) { return S.step <= 2 ? 0.3 : 0.05; },
    build: function (K, S) {
      var M = K.m; K.room('studio', { ground: '#e6e9ec' });
      K.box(4.6, 0.04, 2.6, M.matte('#c9cdd2'), [0, 0.02, 0], { r: 0.01, cast: false });
      /* soak tank */
      var TP = [-1.0, 0, -0.2], tg = K.group(TP), steel = M.steel();
      K.cyl(0.55, 0.55, 1.2, M.glass('#eaf6ff', 0.3), [0, 0.7, 0], { p: tg, shell: true });
      K.cyl(0.57, 0.57, 0.08, steel, [0, 0.12, 0], { p: tg }); K.cyl(0.57, 0.57, 0.06, steel, [0, 1.32, 0], { p: tg });
      var liq = K.liquid([0, 0.15, 0], 0.52, 1.1, '#c9d9a8', { p: tg }); liq.set(0.9, 0, 0);
      var gb = inst(K, beanGeo('arabica'), M.gloss('#ffffff', { own: true, roughness: 0.4 }), (function () { var L = []; for (var i = 0; i < 110; i++) { var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.44; L.push([Math.cos(a) * q, 0.2 + rnd(i + 2) * 0.55, Math.sin(a) * q, rnd(i + 3) * 3, rnd(i + 4) * 3, 0, 0.045, 0.045, 0.045, '#9db36f']); } return L; })(), tg);
      K.steam([TP[0], 1.45, TP[2]], function (S2) { return S2.step === 0 ? 0.5 : 0; }, { h: 0.7, r: 0.3, n: 22, size: 0.2, o: 0.35 });
      K.label('浸泡罐|Soaking tank', [TP[0], 1.75, TP[2]], { to: 1 });
      K.on(function (S2) { var sw = S2.step === 0 ? 1 + 0.25 * S2.f : 1.25; gb.scale.set(sw, sw, sw); gb.position.y = -(sw - 1) * 0.3; });
      function mol(n, col, fn) { var p = K.particles(n, col, 0.14, fn, { tex: 'spark', o: 1 }); p.material.depthTest = false; p.renderOrder = 8; return p; }
      mol(50, '#7b3fa6', function (i, v, S2) {
        if (S2.step !== 1 || !S2.xray) return false;
        var u = clamp(S2.f * 1.4 - rnd(i) * 0.4), a = rnd(i + 1) * 6.28, q0 = Math.sqrt(rnd(i + 2)) * 0.35, q = q0 + u * (0.5 - q0);
        v.set(TP[0] + Math.cos(a + S2.t * 0.1) * q, 0.25 + rnd(i + 3) * 0.6 + u * 0.3, TP[2] + Math.sin(a + S2.t * 0.1) * q);
      });
      mol(30, '#e0862f', function (i, v, S2) { if (S2.step !== 1 || !S2.xray) return false; var a = rnd(i + 40) * 6.28, q = Math.sqrt(rnd(i + 41)) * 0.35; v.set(TP[0] + Math.cos(a) * q, 0.25 + rnd(i + 42) * 0.55, TP[2] + Math.sin(a) * q); });
      K.label('咖啡因离开豆子（示意）|Caffeine leaves the beans (illustration)', [TP[0], 0.0, TP[2] + 0.8], { xray: true, from: 1, to: 1 });
      /* filter column with pipes */
      var CP = [0.6, 0, -0.2], cg = K.group(CP);
      K.cyl(0.25, 0.25, 1.6, M.glass('#eef4f8', 0.3), [0, 0.9, 0], { p: cg, shell: true });
      var carbon = inst(K, sphereGeo(8), M.matte('#ffffff', { own: true }), (function () { var L = []; for (var i = 0; i < 160; i++) { var a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 1)) * 0.22; L.push([Math.cos(a) * q, 0.2 + rnd(i + 2) * 1.35, Math.sin(a) * q, 0, 0, 0, 0.04, 0.04, 0.04, '#2b2b2b']); } return L; })(), cg);
      K.rod([TP[0] + 0.55, 1.1, TP[2]], [CP[0], 1.85, CP[2]], 0.04, steel); K.rod([CP[0], 0.1, CP[2]], [TP[0] + 0.55, 0.3, TP[2]], 0.04, steel);
      K.cyl(0.27, 0.27, 0.08, steel, [CP[0], 1.72, CP[2]]); K.cyl(0.27, 0.27, 0.08, steel, [CP[0], 0.1, CP[2]]);
      var trapped = mol(60, '#7b3fa6', function (i, v, S2) { if (S2.step !== 2) return false; var u = H.frac(S2.t * 0.25 + rnd(i)), stop = 0.2 + rnd(i + 5) * 0.6; var y = 1.65 - Math.min(u, stop) * 1.4, a = rnd(i + 6) * 6.28, q = Math.sqrt(rnd(i + 7)) * 0.2; v.set(CP[0] + Math.cos(a) * q, y, CP[2] + Math.sin(a) * q); });
      K.label('过滤柱|Filter column', [CP[0], 2.2, CP[2]], { from: 2, to: 2 });
      sign(K, [1.5, 0, -0.4], 0.8, 0.5, function (x, W, Hh, S2) { var r = dec(S2.v); board(x, W, Hh, '#eef2f6', [[r.d.n.split('|')[0], 0.17, 0.13, r.d.c], [r.d.n.split('|')[1], 0.36, 0.11, r.d.c], ['去掉 removed ' + r.pct + '%', 0.6, 0.16, '#2b3a4a'], ['一杯 cup ≈ ' + r.left + ' mg', 0.84, 0.14, '#5a3a6a']]); }, { top: 1.35, ry: -0.35 });
      K.on(function (S2) { var r = dec(S2.v); setCols(carbon, new Array(160), function (i, out) { return out.set(S2.v === 0 ? '#2b2b2b' : S2.v === 1 ? '#9fb7d6' : '#d7c7a6'); }); });
      /* dried beans tray */
      K.box(0.9, 0.04, 0.6, steel, [1.6, 0.06, 0.8], { r: 0.01 });
      var db = inst(K, beanGeo('arabica'), M.gloss('#ffffff', { own: true, roughness: 0.35 }), beanRows(70, 1.6, 0.08, 0.8, 0.8, 0.5, 0.07, '#a9a56a', 4));
      K.label('烘干的 decaf 生豆|Dried decaf green beans', [1.6, 0.5, 0.8], { from: 3, to: 3 });
      K.on(function (S2) { db.visible = S2.step >= 3; });
      /* two cups with caffeine lenses */
      [[-0.35, '普通|Regular', 95], [0.75, 'decaf', -1]].forEach(function (c, k) {
        var cup = C.cup(K, [c[0], 0.04, 0.9], 0.22, 0.3, {});
        K.on(function (S2) { cup.g.visible = S2.step === 4; cup.fill(0.85); C.dull(cup); });
        var lg = K.group([c[0], 1.0, 0.9]);
        K.torus(0.32, 0.025, M.brass(), [0, 0, 0], { p: lg, cast: false });
        K.mesh(new T.CircleGeometry(0.31, 36), new T.MeshBasicMaterial({ color: '#f4efe6', transparent: true, opacity: 0.95, toneMapped: false }), [0, 0, -0.01], { p: lg, cast: false });
        var p = K.particles(60, '#7b3fa6', 0.1, function (i, v, S2) { var n = c[2] > 0 ? 60 : Math.max(1, Math.round(dec(S2.v).left / 95 * 60)); if (S2.step !== 4 || i >= n) return false; var a = rnd(i + k * 70) * 6.28 + S2.t * 0.2, q = Math.sqrt(rnd(i + 1 + k * 70)) * 0.26; v.set(Math.cos(a) * q, Math.sin(a) * q, 0.02); }, { p: lg, tex: 'spark', o: 1 });
        p.material.depthTest = false; p.renderOrder = 9;
        K.on(function (S2) { lg.visible = S2.step === 4; });
        K.label(c[1] === 'decaf' ? 'decaf|Decaf' : c[1], [c[0], 1.45, 0.9], { from: 4 });
      });
    }
  });
})();
