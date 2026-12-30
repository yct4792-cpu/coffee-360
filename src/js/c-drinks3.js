/* Coffee 360 — milk drinks (13), built with the drink builder from c-drinks.js (H.DK). */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  var DK = H.DK, D = DK.D, X = DK.X, SHOT = DK.SHOT, cafTxt = DK.cafTxt, mlTxt = DK.mlTxt, ratioTxt = DK.ratioTxt, cmTxt = DK.cmTxt;
  var L_TOTAL = DK.L_TOTAL, L_RATIO = DK.L_RATIO, L_CAF = DK.L_CAF, L_FOAM = DK.L_FOAM;
  var lay = DK.lay, stp = DK.stp, cremaTex = DK.cremaTex, counter = DK.counter, layCm = DK.layCm, slide = DK.slide, pull = DK.pull;
  var milkLens = DK.milkLens, texOf = DK.texOf, mixCol = DK.mixCol, prog1 = DK.prog1;

  /* foam surface looks */
  var FOAM = {
    art: function (o) { return texOf({ base: '#f6ead6', edge: '#a86a35', bubbles: 0.2, ring: 'rgba(160,100,50,.6)', swirl: o && o.swirl }); },
    thick: texOf({ base: '#fffaf1', edge: '#d9bf99', bubbles: 0.9 }),
    cocoa: texOf({ base: '#fbf3e4', edge: '#b88954', bubbles: 0.6, dust: 0.5, dustCol: '107,59,28' }),
    choc: texOf({ base: '#f4e6cf', edge: '#9b5f2e', bubbles: 0.4, drizzle: '#3b1c0c' }),
    dot: texOf({ base: '#fffaf2', edge: '#e2cfae', bubbles: 0.7, dot: 0 }),
    hole: texOf({ base: '#fffaf2', edge: '#e2cfae', bubbles: 0.7, ring: 'rgba(150,90,45,.25)' }),
    plain: texOf({ base: '#f1e3cc', edge: '#b98250', bubbles: 0.5 })
  };

  /* One milk drink. cfg: id, e, n, what, how, nums, gear, method, fixes, year, place, hist, facts, safety, quiz, wiki, media,
     v (vessel), k, model(v,S) -> {esp, milk, foam, extra..}, layers(m, tools) -> layer list, ctrl, more, out(m, v),
     caps [5 captions], body (machine colour), props(K, S, B, L), mix (true: coffee and milk colours blend), ice */
  function milk(cfg) {
    var POS = cfg.pos || [0.3, 0.03, 0.7], L = lay(cfg.v, POS, cfg.k || 1, { ph: cfg.ph || 2.3 });
    var START = cfg.start || [-0.8, 0.165, -0.5];
    H.item({
      id: cfg.id, room: cfg.room || 'milk', e: cfg.e, n: cfg.n, what: cfg.what, how: cfg.how, nums: cfg.nums, gear: cfg.gear, method: cfg.method, fixes: cfg.fixes,
      year: cfg.year, place: cfg.place, hist: cfg.hist, facts: cfg.facts, safety: cfg.safety, quiz: cfg.quiz, wiki: cfg.wiki, media: cfg.media,
      ctrl: cfg.ctrl, more: cfg.more,
      out: function (v, S) { return cfg.out(cfg.model(v, S || { x: {} }), v); },
      chain: cfg.chain, view: L.c.view, powerAt: 0,
      steps: [
        stp(cfg.caps[0], 0, cfg.cam0 || (cfg.pullAt === false ? L.c.build : D.frame(-2.0, 0.5, 0.0, 2.3, -0.5, [0.4, 0.3, 1])), { d: 6 }),
        stp(cfg.caps[1], 1, cfg.cam1 || D.frame(-0.5, 2.0, 0.0, 2.0, 0.5, [0.25, 0.45, 1]), { d: 8 }),
        stp(cfg.caps[2], 2, L.c.xray, { xray: true }),
        stp(cfg.caps[3], 2, L.c.lens),
        stp(cfg.caps[4], 3, D.frame(POS[0] - L.G.outR - 1.1, POS[0] + L.G.outR + 1.1, 0, L.G.by + L.G.top + 0.7, POS[2] + 0.2, [0.3, 0.5, 1]), { d: 8 })
      ],
      sound: cfg.sound || 'steam', loud: function (S) { return S.step === 0 ? 0.6 : S.step === 1 ? 0.45 : 0; },
      build: function (K, S) {
        counter(K, cfg.top || '#c9b8a2', cfg.tile || '#f1e8dc');
        var M = K.m, m = cfg.model(S.v, S), mixC = new T.Color();
        var mach = D.machine(K, [-0.8, 0, -0.4], { hy: 1.8, body: cfg.body || '#3c4048' });
        DK.wand(K, [0.45, 1.9, -0.95], [0.78, 1.05, -0.62], function (S2) { return S2.step === 0 && S2.f > 0.4; });
        K.box(1.2, 0.03, 0.9, cfg.tray || M.wood('#8e5b34'), [POS[0], 0.015, POS[2]], { r: 0.012 });
        var tools = { jug: D.tool(K, 'jug', [1.4, 0, 0.0], { s: 0.85, col: cfg.milkCol || '#f8f0e2' }) };
        if (cfg.tools) cfg.tools(K, tools);
        var B = D.make(K, S, { v: cfg.v, pos: POS, k: cfg.k || 1, ice: cfg.ice || null, L: cfg.layers(m, tools, S) });
        if (cfg.pullAt !== false) slide(K, B, START, function (S2) { return prog1([0, 0.84, 1], S2); });
        if (cfg.pullAt !== false) pull(K, S, mach, B, cfg.pullAt || [0, 0.15, 0.8]);
        if (cfg.mix !== false) {
          var n = B.L.length;
          B.L.forEach(function (Lr, i) { if ((Lr.d.mixable || (Lr.d.kind !== 'foam' && Lr.d.kind !== 'cream')) && !Lr.d.keep) Lr.d.mix = Lr.d.mix || function () { return clamp(B.L[Math.min(n - 1, cfg.mixBy || 2)].p); }; });
        }
        D.panel(K, S, B, L.pp, L.pw, L.ph, { ry: L.ry, note: cfg.panelNote });
        milkLens(K, L.lp, function (S2) { return S2.step === 3; }, cfg.lens || {});
        K.label(cfg.lensLabel || '小气泡、脂肪球和蛋白质（示意）|Tiny bubbles, fat and protein (illustration)', [L.lp[0], L.lp[1] - 0.72, L.lp[2]], { from: 3, to: 3 });
        K.label(cfg.nameLabel || cfg.n, [POS[0], L.G.by + L.G.top + 0.35, POS[2] + 0.1], { from: 4 });
        if (cfg.props) cfg.props(K, S, B, L, tools);
        if (tools.ctn) K.on(function () { tools.ctn.g.visible = S.step !== 2; });
        D.hot(K, B, function (S2) { return !cfg.ice && S2.step === 4 ? 0.35 : 0; });
        K.on(function () {
          m = cfg.model(S.v, S);
          if (cfg.mix !== false) { mixCol(mixC, m.esp + (m.cof || 0), m.milk + (m.foam || 0) * 0.3); B.L.forEach(function (Lr) { if ((Lr.d.mixable || (Lr.d.kind !== 'foam' && Lr.d.kind !== 'cream')) && !Lr.d.keep) Lr.c1.copy(mixC); }); }
          if (cfg.tick) cfg.tick(m, B, S);
        });
      }
    });
  }
  var ESP = { n: '浓缩|Espresso', c: '#2a1408' };
  function esp(ml, at) { return { n: ESP.n, c: ESP.c, ml: ml, at: at || [0, 0.15, 0.8] }; }
  function crema(ml, at) { return { n: 'crema', c: '#c98a4c', kind: 'foam', ml: ml, at: at || [0, 0.15, 0.8], tex: cremaTex(0.3), mixable: true }; }
  function stdOut(m, extra) {
    var r = [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp + (m.cof || 0), m.milk + (m.foam || 0) * 0.4)]];
    if (m.cm != null) r.push([L_FOAM, cmTxt(m.cm)]);
    if (extra) r = r.concat(extra);
    r.push([L_CAF, cafTxt(m.caf)]);
    return r;
  }

  /* ----- cappuccino ----- */
  function cap(v, S) { var e = 36, f = v, mk = 150 - 40 - f; return { esp: e, cr: 4, milk: Math.max(30, mk), foam: f, total: e + 4 + Math.max(30, mk) + f, caf: 2 * SHOT, cm: layCm('cup', e + 4 + Math.max(30, mk), f) }; }
  milk({
    id: 'cappuccino', e: '☕', n: '卡布奇诺|Cappuccino', v: 'cup', k: 1, body: '#7a2e1f',
    what: '浓缩加热牛奶，上面一层厚厚的奶泡。传统说法是浓缩、牛奶、奶泡各约三分之一，常用约 150–180 ml 的瓷杯，可以撒可可粉。|Espresso with steamed milk under a deep cap of foam. The traditional rule is about one-third each of espresso, milk and foam, in a 150–180 ml china cup, sometimes dusted with cocoa.',
    how: '打奶时多打发几秒（约 5–7 秒），牛奶涨高约 30–50 %，所以奶泡比拿铁厚很多。奶泡把热留住，也让第一口很轻、很绵；下面的牛奶和浓缩混合，咖啡味比拿铁明显。|The milk is stretched a few seconds longer (about 5–7 s), so it grows by about 30–50 % and the foam is much deeper than a latte\'s. The foam keeps the heat in and makes the first sip light and airy; underneath, milk and espresso mix with more coffee flavour than a latte.',
    nums: [['浓缩|Espresso', '单份或双份，约 18–36 ml|single or double, about 18–36 ml'], ['牛奶|Milk', '约 60–100 ml，60–65 °C|about 60–100 ml at 60–65 °C'], ['奶泡|Foam', '约 1.5–2 cm|about 1.5–2 cm'], ['打发|Stretching', '约 5–7 秒|about 5–7 s'], ['杯子|Cup', '约 150–180 ml|about 150–180 ml']],
    gear: '意式咖啡机、拉花缸、冷全脂奶、150–180 ml 瓷杯、可可粉（可选）|Espresso machine, milk jug, cold whole milk, 150–180 ml cup, cocoa (optional)',
    method: ['预热杯子，萃取双份浓缩（约 36 ml）。|Warm the cup and pull a double espresso (about 36 ml).', '奶缸装约 120 ml 冷牛奶，蒸汽嘴贴近表面打发 5–7 秒。|Put about 120 ml of cold milk in the jug and stretch with the tip near the surface for 5–7 s.', '放深一点让它旋转，加热到约 60–65 °C。|Lower the tip to spin it and heat to about 60–65 °C.', '敲掉大泡、转一转，先倒奶，再把厚奶泡盖在上面。|Tap out big bubbles, swirl, pour the milk, then let the thick foam cap the cup.', '喜欢的话撒一点可可粉。|Dust with cocoa if you like.'],
    fixes: [['奶泡很快塌掉|Foam collapses fast', '打发后整合不够，泡太大；多转一会儿。|Not textured enough after stretching; spin it longer.'], ['像拿铁|Tastes like a latte', '打发再久一点，让奶泡约 1.5–2 cm。|Stretch longer for about 1.5–2 cm of foam.'], ['奶泡干、像肥皂泡|Dry, soapy foam', '打发太猛或太久；用冷全脂奶。|Too much air too fast; use cold whole milk.']],
    year: 1930, place: ['意大利|Italy', 41.9, 12.5],
    hist: '名字来自嘉布遣会修士（Capuchin）衣服的棕色。意大利在二十世纪上半叶已有加奶的 “cappuccino”，带厚奶泡的现代版本在 1950 年代意式机普及后流行（年份是大概）。|The name comes from the brown habits of Capuchin friars. Italy had milky "cappuccino" in the early 1900s; the modern version with deep foam spread after espresso machines became common in the 1950s (the year is approximate).',
    facts: ['在意大利，很多人只在早上喝卡布奇诺。|In Italy many people drink cappuccino only in the morning.', '“湿”卡布奇诺奶多泡少，“干”卡布奇诺几乎全是奶泡。|A "wet" cappuccino has more milk and less foam; a "dry" one is nearly all foam.'],
    safety: '蒸汽棒和刚打的奶很烫；奶泡下面的咖啡比看起来热。含咖啡因，小孩不宜。|The steam wand and fresh milk are hot, and the coffee under the foam is hotter than it looks. Contains caffeine, not for children.',
    quiz: [['传统卡布奇诺大约怎样分？|What is the traditional cappuccino split?', ['浓缩、牛奶、奶泡各约三分之一|About a third each of espresso, milk and foam', '全是牛奶|All milk', '一半水一半咖啡|Half water, half coffee'], 0, '这是常见的说法，各家会调整。|It is the classic rule; cafés adjust it.'], ['卡布奇诺的奶泡为什么比拿铁厚？|Why is cappuccino foam deeper than a latte\'s?', ['打发时间更长|It is stretched longer', '用了奶油|Cream is used', '加了冰|Ice is added'], 0, '更多空气让牛奶涨得更高。|More air makes the milk grow more.'], ['名字来自什么？|Where does the name come from?', ['修士衣服的颜色|The colour of friars\' habits', '一座山|A mountain', '一种豆子|A kind of bean'], 0, '嘉布遣会修士穿棕色衣服。|Capuchin friars wear brown.']],
    wiki: ['Cappuccino', '卡布奇诺'], media: 'cappuccino cup foam',
    ctrl: { n: '奶泡多少|Foam amount', min: 20, max: 80, step: 5, val: 50, unit: 'ml' },
    model: cap,
    layers: function (m, t) { return [esp(36), crema(4), { n: '热牛奶|Steamed milk', c: '#f6eee0', ml: function () { return m.milk; }, at: [1, 0.15, 0.62], src: t.jug, sr: 0.03 },
      { n: '厚奶泡|Thick foam', c: '#fffaf1', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.62, 0.9], src: t.jug, sr: 0.028, mound: 0.05, tex: FOAM.cocoa }]; },
    out: function (m, v) { return stdOut(m, [['类型|Style', v < 35 ? '湿卡布（奶多泡少）|Wet (more milk)' : v > 65 ? '接近干卡布|Nearly dry' : '经典 ✓|Classic ✓']]); },
    chain: ['双份浓缩|Double espresso', '打发 5–7 秒|Stretch 5–7 s', '牛奶 + 厚奶泡|Milk + deep foam', '约各三分之一|About a third each'],
    caps: ['双份浓缩萃取进温过的瓷杯，约 36 ml。蒸汽棒同时在打奶。|A double espresso, about 36 ml, goes into the warmed cup while the wand steams the milk.',
      '先倒入热牛奶，再让厚奶泡盖满杯口，微微隆起。|Steamed milk goes in first, then the deep foam caps the cup and domes slightly.',
      'X 光侧视：浓缩、牛奶、奶泡大约各三分之一。卡片写着每层多少毫升。|X-ray side view: espresso, milk and foam, about a third each. The card shows each layer in ml.',
      '显微镜（示意）：卡布的奶泡里气泡比较多、比较大，但仍然细小平均。|Microscope (illustration): cappuccino foam holds more and slightly larger bubbles, still fine and even.',
      '上桌：撒一点可可粉，配小勺子。|Served with a dusting of cocoa and a small spoon.'],
    lens: { nb: function () { return 0.9; }, bub: function () { return 1.25; } },
    props: function (K) { D.spoon(K, [0.95, 0.04, 1.05], 2.6, 0.7); var g = K.group([-0.5, 0, 1.0]); K.cyl(0.14, 0.14, 0.36, K.m.metal('#c9ccd0'), [0, 0.18, 0], { p: g }); K.cyl(0.15, 0.15, 0.05, K.m.metal('#9da2a8'), [0, 0.38, 0], { p: g }); K.label('可可粉|Cocoa', [-0.5, 0.6, 1.0], { from: 4 }); }
  });

  /* ----- dry cappuccino ----- */
  function dry(v) { var e = 36, f = v, mk = Math.max(10, 120 - f); return { esp: e, cr: 4, milk: mk, foam: f, total: e + 4 + mk + f, caf: 2 * SHOT, cm: layCm('cup', e + 4 + mk, f) }; }
  milk({
    id: 'dry-cappuccino', e: '☁️', n: '干卡布奇诺|Dry cappuccino', v: 'cup', k: 0.95, body: '#2f3d4a',
    what: '几乎只有浓缩和奶泡、牛奶很少的卡布奇诺。拿起来很轻，第一口是绵密的泡，咖啡味浓。“骨干”（bone dry）则几乎没有液体牛奶。|A cappuccino with very little liquid milk: mostly espresso and foam. The cup feels light, the first sip is all foam, and the coffee is strong. "Bone dry" has almost no liquid milk at all.',
    how: '打发时间更长，牛奶几乎全部变成泡沫，再用勺子把奶泡舀到浓缩上，或让泡先倒出来。因为液体牛奶少，咖啡没被冲淡，所以比一般卡布更浓、更轻。奶泡里的空气也让它比较快变凉。|The milk is stretched much longer so nearly all of it becomes foam, which is spooned or poured onto the espresso. With little liquid milk the coffee is not diluted, so it is stronger and lighter than a regular cappuccino. All that air also lets it cool faster.',
    nums: [['浓缩|Espresso', '双份约 36 ml|a double, about 36 ml'], ['液体牛奶|Liquid milk', '很少，约 0–40 ml|very little, about 0–40 ml'], ['奶泡|Foam', '约 2–3 cm|about 2–3 cm'], ['打发|Stretching', '约 8–10 秒|about 8–10 s']],
    gear: '意式咖啡机、拉花缸、冷牛奶（脱脂奶泡更多更干）、勺子|Espresso machine, jug, cold milk (skim gives more, drier foam), spoon',
    method: ['萃取双份浓缩。|Pull a double espresso.', '冷牛奶打发 8–10 秒，让它涨很多。|Stretch cold milk for 8–10 s so it grows a lot.', '加热到约 60 °C，稍微静置让奶和泡分开。|Heat to about 60 °C and let it rest so foam and milk separate.', '用勺子挡住液体奶，先舀厚奶泡到杯里。|Hold back the liquid milk with a spoon and spoon the thick foam into the cup.', '只倒一点点液体奶，或完全不倒。|Add only a splash of liquid milk, or none.'],
    fixes: [['泡太稀|Foam is runny', '打发更久，奶要冷。|Stretch longer and start colder.'], ['泡很粗|Coarse bubbles', '打发后还要整合几秒，敲掉大泡。|Texture for a few seconds after stretching and tap out big bubbles.']],
    year: 1990, place: ['美国|USA', 39.5, -98.35],
    hist: '“湿”“干”卡布奇诺的点法在 1990 年代北美咖啡连锁流行的时候变得常见（年份是大概）。|Ordering cappuccinos "wet" or "dry" became common as café chains spread in North America in the 1990s (the year is approximate).',
    facts: ['干卡布拿起来比同样大小的拿铁轻很多。|A dry cappuccino feels much lighter in the hand than a latte of the same size.', '脱脂奶打出的泡多又硬，但口感比较干。|Skim milk makes lots of stiff foam, but it tastes drier.'],
    safety: '奶泡会隔热，下面的咖啡仍然很烫。蒸汽棒很烫。含咖啡因，小孩不宜。|Foam insulates, so the coffee underneath is still very hot. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['干卡布奇诺少了什么？|What does a dry cappuccino have less of?', ['液体牛奶|Liquid milk', '咖啡|Coffee', '奶泡|Foam'], 0, '几乎都是奶泡。|It is nearly all foam.'], ['要做干卡布，打发时间应该？|For a dry cappuccino, stretching should be?', ['更长|Longer', '更短|Shorter', '不用打发|None'], 0, '更多空气，更多奶泡。|More air means more foam.'], ['为什么干卡布比较快变凉？|Why does a dry cappuccino cool faster?', ['空气多，热的液体少|More air, less hot liquid', '杯子冷|The cup is cold', '加了冰|Ice is added'], 0, '液体少，能保存的热也少。|Less liquid holds less heat.']],
    wiki: ['Cappuccino', '卡布奇诺'], media: 'dry cappuccino foam',
    ctrl: { n: '奶泡多少|Foam amount', min: 60, max: 120, step: 5, val: 95, unit: 'ml' },
    model: dry,
    layers: function (m, t) { return [esp(36), crema(4), { n: '一点热牛奶|A splash of milk', c: '#f6eee0', ml: function () { return m.milk; }, at: [1, 0.15, 0.4], src: t.jug, sr: 0.025 },
      { n: '很厚的奶泡|Very deep foam', c: '#fffcf6', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.4, 0.92], src: t.spoonT, sr: 0.03, mound: 0.12, tex: FOAM.thick }]; },
    tools: function (K, t) { t.spoonT = D.tool(K, 'spoon', [1.3, 0, 0.9], { col: '#fffcf6' }); },
    out: function (m, v) { return stdOut(m, [['类型|Style', v >= 110 ? '骨干（几乎没奶）|Bone dry' : '干 ✓|Dry ✓']]); },
    chain: ['双份浓缩|Double espresso', '打发 8–10 秒|Stretch 8–10 s', '舀奶泡|Spoon the foam', '轻又浓|Light and strong'],
    caps: ['双份浓缩萃取进杯里。|A double espresso goes into the cup.',
      '用勺子挡住液体奶，把厚厚的奶泡舀到浓缩上，堆得高高的。|A spoon holds back the liquid milk and the deep foam is heaped onto the espresso.',
      'X 光侧视：浓缩在下，液体奶很少，上面一大层奶泡。|X-ray side view: espresso at the bottom, very little liquid milk, a tall layer of foam on top.',
      '显微镜（示意）：干的奶泡里空气多，牛奶薄膜很薄。|Microscope (illustration): dry foam is mostly air held in thin films of milk.',
      '上桌：杯子拿起来很轻，奶泡比杯口高。|Served: the cup feels light and the foam rises above the rim.'],
    lens: { nb: function () { return 1; }, bub: function () { return 1.5; }, fat: function () { return 0.3; } }
  });

  /* ----- flat white ----- */
  function fw(v, S) { var e = X(S, 'shot', 1) ? 40 : 30, f = 6, mk = v; return { esp: e, cr: 3, milk: mk, foam: f, total: e + 3 + mk + f, caf: 2 * SHOT, cm: layCm('fw', e + 3 + mk, f) }; }
  milk({
    id: 'flat-white', e: '🤍', n: '平白咖啡（Flat white）|Flat white', v: 'fw', k: 1, body: '#1f4a3e',
    what: '来自澳洲和新西兰的奶咖：双份浓缩（常用较浓的 ristretto）加上很薄、像丝绒一样的微奶泡，杯子比拿铁小，约 150–180 ml，咖啡味更明显。|A milk coffee from Australia and New Zealand: a double espresso (often stronger ristretto shots) with thin, velvety microfoam, in a smaller cup than a latte, about 150–180 ml, so the coffee leads.',
    how: '牛奶只打发 1–2 秒，然后长时间整合，几乎没有可见的泡沫层（约 0.5 cm），奶和咖啡完全融合。表面平平的（所以叫 flat），通常拉一个小心形或叶子。比拿铁奶少，所以咖啡味浓。|The milk is stretched for only 1–2 seconds and then textured for a long time, so there is almost no visible foam layer (about 0.5 cm) and milk and coffee blend completely. The surface is flat (hence the name), usually with a small heart or rosetta. Less milk than a latte means a stronger coffee taste.',
    nums: [['浓缩|Espresso', '双份 ristretto 约 30–40 ml|double ristretto, about 30–40 ml'], ['牛奶|Milk', '约 100–130 ml，55–62 °C|about 100–130 ml at 55–62 °C'], ['奶泡|Foam', '约 0.5 cm，丝绒状|about 0.5 cm, velvety'], ['杯子|Cup', '约 150–180 ml|about 150–180 ml']],
    gear: '意式咖啡机、小拉花缸、冷全脂奶、约 160 ml 的杯子|Espresso machine, small jug, cold whole milk, about a 160 ml cup',
    method: ['萃取双份 ristretto（约 30–40 ml）进杯里。|Pull a double ristretto (about 30–40 ml) into the cup.', '牛奶只打发 1–2 秒，蒸汽嘴马上放深。|Stretch the milk for only 1–2 s, then lower the tip at once.', '旋转整合到约 55–62 °C，表面像油漆一样亮。|Spin and texture to about 55–62 °C until it shines like paint.', '贴近杯面快速倒入，拉一个小心形。|Pour close to the surface and quickly, finishing with a small heart.'],
    fixes: [['像拿铁|Tastes like a latte', '杯子太大或奶太多；用小杯。|Cup too big or too much milk; use a smaller cup.'], ['泡太厚|Foam too thick', '只打发 1–2 秒。|Stretch for only 1–2 seconds.'], ['表面没光泽|Surface looks dull', '整合久一点，倒之前转一转。|Texture longer and swirl before pouring.']],
    year: 1985, place: ['澳大利亚悉尼 / 新西兰惠灵顿|Sydney, Australia / Wellington, New Zealand', -33.87, 151.21],
    hist: '澳大利亚和新西兰都说平白是自己发明的，大约在 1980 年代中期出现在悉尼和惠灵顿的咖啡馆，起源仍有争论。|Both Australia and New Zealand claim the flat white; it appeared in cafés in Sydney and Wellington around the mid-1980s, and its origin is still argued over.',
    facts: ['“Flat” 指的是表面平、没有隆起的奶泡。|"Flat" refers to the flat surface with no domed foam.', '平白和拿铁的咖啡因一样，但奶更少。|A flat white has the same caffeine as a latte but less milk.'],
    safety: '蒸汽棒和刚打的奶很烫。含咖啡因，小孩不宜。|The steam wand and fresh milk are hot. Contains caffeine, not for children.',
    quiz: [['平白和拿铁最大的不同？|How does a flat white differ from a latte?', ['杯小、奶少、奶泡薄|Smaller cup, less milk, thinner foam', '没有咖啡|No coffee', '用冰|Uses ice'], 0, '所以咖啡味更明显。|So the coffee tastes stronger.'], ['平白来自哪里？|Where is the flat white from?', ['澳洲和新西兰|Australia and New Zealand', '巴西|Brazil', '日本|Japan'], 0, '两国都说是自己发明的。|Both countries claim it.'], ['平白的牛奶应该打发多久？|How long is the milk stretched?', ['约 1–2 秒|About 1–2 s', '约 10 秒|About 10 s', '不加热|It is not heated'], 0, '只要很少的空气。|Only a little air is needed.']],
    wiki: ['Flat white', '馥芮白'], media: 'flat white coffee',
    ctrl: { n: '牛奶|Milk', min: 70, max: 140, step: 5, val: 110, unit: 'ml' },
    more: [{ id: 'shot', e: '☕', n: '浓缩|Espresso', min: 0, max: 1, step: 1, val: 0, names: ['双份 ristretto 30 ml|Double ristretto 30 ml', '双份浓缩 40 ml|Double espresso 40 ml'] }],
    model: fw,
    layers: function (m, t) { return [esp(function () { return m.esp; }), crema(3), { n: '丝绒般的牛奶|Velvety milk', c: '#f4ead8', ml: function () { return m.milk; }, at: [1, 0.15, 0.8], src: t.jug, sr: 0.024 },
      { n: '薄微奶泡|Thin microfoam', c: '#f6ead6', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.72, 0.9], src: t.jug, sr: 0.02, mound: 0.005, tex: FOAM.art() }]; },
    out: function (m, v) { return stdOut(m, [['口感|Taste', v > 125 ? '偏淡，接近拿铁|Milder, latte-like' : '浓而顺滑 ✓|Strong and silky ✓']]); },
    chain: ['双份 ristretto|Double ristretto', '打发 1–2 秒|Stretch 1–2 s', '丝绒奶|Velvety milk', '平平的表面|A flat surface'],
    caps: ['双份 ristretto（约 30 ml）萃取进约 160 ml 的杯子。|A double ristretto (about 30 ml) goes into a 160 ml cup.',
      '丝绒般的牛奶贴近杯面倒入，表面平平的，拉一个小心形。|Velvety milk is poured close to the surface; it stays flat and finishes with a small heart.',
      'X 光侧视：牛奶和咖啡混在一起，只有薄薄一层奶泡（约 0.5 cm）。|X-ray side view: milk and coffee are blended, with only a thin skin of foam (about 0.5 cm).',
      '显微镜（示意）：气泡非常细小，牛奶像丝绒一样。|Microscope (illustration): very tiny bubbles, so the milk feels like velvet.',
      '上桌：平平的表面和小心形。|Served: a flat surface with a small heart.'],
    lens: { nb: function () { return 0.45; }, bub: function () { return 0.7; } }
  });

  /* ----- mocha ----- */
  function moc(v, S) { var ch = v, e = 36, mk = 150, f = 15, cr = X(S, 'cream', 1) ? 30 : 0; return { esp: e, ch: ch, milk: mk, foam: cr ? 0 : f, cream: cr, total: e + ch + mk + (cr || f), caf: 2 * SHOT, cm: layCm('gmug', e + ch + mk, cr || f) }; }
  milk({
    id: 'mocha', e: '🍫', n: '摩卡（Caffè mocha）|Mocha', v: 'gmug', k: 1, body: '#5a3320', mixBy: 3,
    what: '浓缩、巧克力酱和热牛奶，上面一点奶泡或打发奶油，常用玻璃杯或马克杯。像热巧克力和拿铁的结合。|Espresso, chocolate sauce and steamed milk, topped with a little foam or whipped cream, often in a glass mug. Think of a latte crossed with hot chocolate.',
    how: '先把巧克力酱放杯底，再萃取浓缩在上面搅匀，这样热的浓缩会把巧克力化开。巧克力的甜和可可苦味可以盖住咖啡的酸，所以深烘豆很搭。名字来自也门的摩卡港，以前那里的咖啡带一点巧克力味。|Chocolate sauce goes in the cup first and the espresso is pulled on top and stirred, so the hot coffee melts the chocolate. Chocolate sweetness and cocoa bitterness cover coffee acidity, so darker roasts suit it. The name comes from the port of Mocha in Yemen, whose coffee was said to taste a little chocolatey.',
    nums: [['浓缩|Espresso', '双份约 36 ml|a double, about 36 ml'], ['巧克力酱|Chocolate sauce', '约 15–30 ml|about 15–30 ml'], ['牛奶|Milk', '约 150 ml，60–65 °C|about 150 ml at 60–65 °C'], ['顶部|Top', '一点奶泡或打发奶油|a little foam or whipped cream']],
    gear: '意式咖啡机、巧克力酱、牛奶、玻璃马克杯、打发奶油（可选）|Espresso machine, chocolate sauce, milk, glass mug, whipped cream (optional)',
    method: ['杯底挤约 20 ml 巧克力酱。|Squeeze about 20 ml of chocolate sauce into the mug.', '把双份浓缩萃取在巧克力上，搅匀到完全化开。|Pull a double espresso onto it and stir until fully melted.', '打奶到约 60–65 °C，倒入杯里。|Steam milk to about 60–65 °C and pour it in.', '上面加一点奶泡或打发奶油，淋一点巧克力酱。|Top with a little foam or whipped cream and a drizzle of chocolate.'],
    fixes: [['杯底有一层没化的巧克力|Unmelted chocolate at the bottom', '先用热浓缩把巧克力搅开，再加奶。|Stir the chocolate into the hot espresso before adding milk.'], ['太甜|Too sweet', '少放巧克力酱，或用黑巧克力。|Use less sauce or dark chocolate.']],
    year: 1900, place: ['也门摩卡港（名字来源）|Mocha, Yemen (source of the name)', 13.32, 43.25],
    hist: '咖啡加巧克力在欧洲很早就有，例如意大利都灵的 bicerin（1800 年代）。今天的“摩卡”拿铁式做法在二十世纪后期的咖啡馆流行，名字来自也门的摩卡港。|Coffee with chocolate is old in Europe, like the bicerin of Turin in the 1800s. Today\'s latte-style mocha spread in cafés in the late 20th century; the name comes from the Yemeni port of Mocha.',
    facts: ['巧克力本身也有一点咖啡因。|Chocolate has a little caffeine of its own.', '白巧克力做的叫“白摩卡”。|Made with white chocolate it is a "white mocha".'],
    safety: '巧克力酱很甜，糖多。蒸汽棒很烫，玻璃杯装热饮会烫手。含咖啡因，小孩不宜。|Chocolate sauce is high in sugar. The steam wand is hot and a glass mug of hot drink gets hot. Contains caffeine, not for children.',
    quiz: [['摩卡里比拿铁多了什么？|What does a mocha add to a latte?', ['巧克力|Chocolate', '柠檬|Lemon', '盐|Salt'], 0, '巧克力酱放在杯底。|Chocolate sauce goes in first.'], ['为什么先把浓缩和巧克力搅匀？|Why stir espresso into the chocolate first?', ['热浓缩能化开巧克力|Hot espresso melts it', '为了变冷|To cool it', '为了好看|For looks'], 0, '加奶后再搅就不容易化开。|It melts less easily once milk is in.'], ['“摩卡”这个名字来自哪里？|Where does the name "mocha" come from?', ['也门的港口|A port in Yemen', '一种牛|A breed of cow', '一座山|A mountain'], 0, '摩卡港曾是重要的咖啡出口港。|Mocha was a major coffee port.']],
    wiki: ['Caffè mocha', '摩卡咖啡'], media: 'caffe mocha whipped cream',
    ctrl: { n: '巧克力酱|Chocolate sauce', min: 5, max: 40, step: 5, val: 20, unit: 'ml' },
    more: [{ id: 'cream', e: '🍦', n: '顶部|Topping', min: 0, max: 1, step: 1, val: 1, names: ['奶泡|Foam', '打发奶油|Whipped cream'] }],
    model: moc,
    tools: function (K, t) { t.choc = D.tool(K, 'bottle', [1.05, 0, -0.35], { glass: '#5a3420', s: 0.75, inner: '#3b1a0a', label: '#e9d6b4' }); t.cream = D.tool(K, 'spoon', [1.5, 0, 0.85], { col: '#fffaf0' }); },
    layers: function (m, t, S) { return [{ n: '巧克力酱|Chocolate sauce', c: '#3b1a0a', ml: function () { return m.ch; }, at: [0, 0.02, 0.12], src: t.choc, sr: 0.03, sc: '#3b1a0a', keep: true },
      esp(36), { n: '热牛奶|Steamed milk', c: '#f4e6d2', ml: function () { return m.milk; }, at: [1, 0.15, 0.7], src: t.jug, sr: 0.03 },
      { n: '奶泡或奶油|Foam or cream', c: '#fffaf1', kind: 'cream', ml: function () { return m.cream || m.foam; }, at: [1, 0.72, 0.92], src: t.cream, sr: 0.04, mound: 0.1, tex: FOAM.choc }]; },
    out: function (m, v) { return stdOut(m, [['甜度|Sweetness', v <= 10 ? '微甜|Lightly sweet' : v <= 25 ? '甜 ✓|Sweet ✓' : '很甜|Very sweet']]); },
    chain: ['巧克力酱|Chocolate sauce', '浓缩化开巧克力|Espresso melts it', '热牛奶|Steamed milk', '奶油顶|Cream on top'],
    caps: ['巧克力酱先放杯底，双份浓缩萃取在上面，热咖啡把巧克力化开。|Chocolate sauce goes in first and the double espresso is pulled on top, melting it.',
      '倒入热牛奶，再挤上打发奶油（或一点奶泡），淋巧克力酱。|Steamed milk goes in, then whipped cream (or a little foam) and a drizzle of chocolate.',
      'X 光侧视：巧克力、咖啡、牛奶、奶油四层。卡片写着每层多少毫升。|X-ray side view: chocolate, coffee, milk and cream. The card shows each layer in ml.',
      '显微镜（示意）：可可颗粒（深棕）和咖啡颗粒散在牛奶里，脂肪球包住它们。|Microscope (illustration): cocoa particles (dark brown) and coffee bits spread through the milk, wrapped by fat globules.',
      '上桌：玻璃马克杯看得到一层层的颜色。|Served: the glass mug shows the layers of colour.'],
    lens: { parts: [{ n: 26, col: '#3b1a0a', r: [0.02, 0.04], shape: 'ball' }] },
    lensLabel: '可可和咖啡颗粒在牛奶里（示意）|Cocoa and coffee in milk (illustration)'
  });

  /* ----- café au lait ----- */
  function aul(v) { var cof = 150, mk = v; return { esp: 0, cof: cof, milk: mk, foam: 0, total: cof + mk, caf: 95 }; }
  milk({
    id: 'cafe-au-lait', e: '🥣', n: '法式牛奶咖啡（Café au lait）|Café au lait', v: 'lbowl', k: 0.85, body: '#2b4a6b', pullAt: false,
    what: '法国早餐常喝的：滤泡或法压咖啡加差不多等量的热牛奶，常用大碗装，可以拿来蘸面包。和拿铁不同，它用的是一般冲煮的咖啡，不是浓缩。|A French breakfast coffee: brewed coffee (drip or press) with about the same amount of hot milk, often in a wide bowl for dunking bread. Unlike a latte it uses brewed coffee, not espresso.',
    how: '咖啡和热牛奶各约一半，同时从两个壶倒进碗里，所以混得很均匀。牛奶通常只是加热，不打发，所以几乎没有奶泡。因为是滤泡咖啡，咖啡味比拿铁淡、比较柔和。|Coffee and hot milk, about half and half, are poured into the bowl together so they mix evenly. The milk is only heated, not foamed, so there is almost no foam. Because the coffee is brewed, it tastes milder than a latte.',
    nums: [['咖啡|Coffee', '滤泡或法压约 150 ml|about 150 ml drip or press'], ['热牛奶|Hot milk', '约 100–150 ml，约 60 °C|about 100–150 ml at about 60 °C'], ['比例|Ratio', '约 1:1|about 1:1'], ['容器|Vessel', '大碗或大杯|a wide bowl or big cup']],
    gear: '法压壶或滴滤咖啡、小锅热牛奶、大碗|French press or drip coffee, small pan of hot milk, a wide bowl',
    method: ['冲一壶较浓的滤泡或法压咖啡。|Brew a fairly strong pot of drip or press coffee.', '小锅里把牛奶加热到冒小泡（约 60 °C），不要煮沸。|Heat milk in a pan until it steams (about 60 °C); don\'t boil it.', '一手拿咖啡壶、一手拿奶锅，同时倒进碗里。|Pour coffee and milk into the bowl at the same time, one in each hand.', '可以拿面包或牛角包来蘸。|Dunk bread or a croissant if you like.'],
    fixes: [['太淡|Too weak', '咖啡冲浓一点（例如 1:13）。|Brew stronger coffee (for example 1:13).'], ['牛奶有一层皮|Skin on the milk', '不要煮沸，加热时搅一搅。|Don\'t boil it, and stir while heating.']],
    year: 1700, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '咖啡加牛奶的喝法在 17–18 世纪就在法国流行，传说一位医生曾建议加奶喝；确切起源不明。新奥尔良也有自己的版本，常加菊苣咖啡。|Coffee with milk was popular in France by the 17th–18th centuries; one story credits a doctor recommending milk. The exact origin is unknown. New Orleans has its own version, often with chicory coffee.',
    facts: ['在法国很多家庭早餐用碗喝，方便蘸面包。|Many French families drink it from a bowl at breakfast, handy for dunking.', '西班牙的 café con leche 很像，但常用浓缩。|Spain\'s café con leche is similar but often uses espresso.'],
    safety: '两手同时倒热液体要小心，碗放稳。含咖啡因，小孩不宜。|Pouring two hot liquids at once needs care; keep the bowl steady. Contains caffeine, not for children.',
    quiz: [['法式牛奶咖啡和拿铁的分别？|How does café au lait differ from a latte?', ['用滤泡咖啡，不是浓缩|It uses brewed coffee, not espresso', '没有牛奶|It has no milk', '是冰的|It is iced'], 0, '所以味道比较柔和。|So it tastes milder.'], ['咖啡和牛奶大约多少比例？|About what ratio of coffee to milk?', ['约 1:1|About 1:1', '约 1:10|About 1:10', '只有牛奶|Milk only'], 0, '各一半左右。|About half each.'], ['传统常用什么装？|What is it traditionally served in?', ['大碗|A wide bowl', '小玻璃杯|A small glass', '铁罐|A tin can'], 0, '方便蘸面包。|Handy for dunking bread.']],
    wiki: ['Café au lait', '法式牛奶咖啡'], media: 'cafe au lait bowl',
    ctrl: { n: '热牛奶|Hot milk', min: 60, max: 180, step: 10, val: 130, unit: 'ml' },
    model: aul,
    tools: function (K, t) { t.pot = D.tool(K, 'pot', [-1.4, 0, 0.6], { col: '#2a1408' }); },
    layers: function (m, t) { return [{ n: '滤泡咖啡|Brewed coffee', c: '#3a1d0d', ml: function () { return m.cof; }, at: [1, 0.1, 0.7], src: t.pot, sr: 0.035 },
      { n: '热牛奶（同时倒）|Hot milk (poured together)', c: '#f6efe2', ml: function () { return m.milk; }, at: [1, 0.12, 0.72], src: t.jug, sr: 0.035 }]; },
    mixBy: 1,
    out: function (m) { return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.cof, m.milk)], ['口感|Taste', m.milk > 150 ? '很柔和|Very mild' : '柔和 ✓|Mellow ✓'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['滤泡咖啡|Brewed coffee', '热牛奶|Hot milk', '同时倒|Poured together', '一大碗|A big bowl'],
    caps: ['先冲一壶滤泡咖啡，碗在温热的托盘上等着。|A pot of brewed coffee is made while the bowl waits on the warm tray.',
      '一边是咖啡壶，一边是奶壶，两道水流同时倒进碗里。|Coffee pot in one hand, milk jug in the other: both streams pour into the bowl at once.',
      'X 光侧视：咖啡和牛奶约各一半，混得很均匀，几乎没有奶泡。|X-ray side view: about half coffee, half milk, evenly mixed, with almost no foam.',
      '显微镜（示意）：脂肪球和蛋白质散在咖啡里，几乎没有气泡。|Microscope (illustration): fat globules and proteins spread through the coffee, with almost no bubbles.',
      '上桌：一大碗，旁边是牛角包。|Served in a wide bowl with a croissant on the side.'],
    lens: { nb: function () { return 0.08; }, parts: [{ n: 18, col: '#5a2f14', r: [0.02, 0.035], shape: 'ball' }] },
    props: function (K) { var g = K.group([-0.75, 0.03, 1.15]); K.ball(0.24, K.m.matte('#d79a4b'), [0, 0.1, 0], { p: g, s: [1.6, 0.6, 0.8] }); K.ball(0.18, K.m.matte('#c58434'), [0.3, 0.08, 0.05], { p: g, s: [1, 0.55, 0.7] }); K.label('牛角包|Croissant', [-0.75, 0.45, 1.15], { from: 4 }); }
  });

  /* ----- breve ----- */
  function brv(v) { var e = 36, mk = v, f = 25; return { esp: e, cr: 4, milk: mk, foam: f, total: e + 4 + mk + f, caf: 2 * SHOT, cm: layCm('acup', e + 4 + mk, f), fat: 10.5 }; }
  milk({
    id: 'breve', e: '🧈', n: '布雷维（Breve）|Breve', v: 'acup', k: 0.95, body: '#6b4a2b', milkCol: '#fbf0d8',
    what: '用“半奶半奶油”（half-and-half，约 10–12 % 脂肪）代替牛奶的拿铁，非常浓郁、像甜点。|A latte made with half-and-half (about 10–12 % fat) instead of milk: very rich and dessert-like.',
    how: '脂肪多，奶泡比较厚、比较稳，但比较难打出大量泡沫，口感像融化的冰淇淋。脂肪会包住咖啡里的苦味物质，所以喝起来很圆润，甜感也强，但热量比拿铁高很多。|More fat gives a denser, more stable foam but less volume, and a mouthfeel like melted ice cream. Fat wraps the bitter compounds in coffee, so it tastes very round and sweet, but it has far more calories than a latte.',
    nums: [['浓缩|Espresso', '双份约 36 ml|a double, about 36 ml'], ['半奶半奶油|Half-and-half', '约 150–200 ml，约 60 °C|about 150–200 ml at about 60 °C'], ['脂肪|Fat', '约 10–12 %（全脂奶约 3.5 %）|about 10–12 % (whole milk about 3.5 %)']],
    gear: '意式咖啡机、半奶半奶油（或一半全脂奶一半淡奶油）、拉花缸|Espresso machine, half-and-half (or half whole milk, half cream), milk jug',
    method: ['萃取双份浓缩。|Pull a double espresso.', '奶缸装冷的半奶半奶油，打发 2–3 秒（它不会涨很多）。|Stretch cold half-and-half for 2–3 s (it won\'t grow much).', '整合到约 60 °C，不要太热，否则会分离。|Texture to about 60 °C; hotter can make it separate.', '倒入浓缩，表面很滑。|Pour onto the espresso; the surface is very smooth.'],
    fixes: [['奶泡太少|Little foam', '半奶半奶油本来泡少；多打发一点或混一点全脂奶。|It foams less by nature; stretch a little more or mix in whole milk.'], ['表面有油|Oily surface', '加热太高，脂肪分离了，下次低一点。|Overheated so the fat separated; heat less next time.']],
    year: 1990, place: ['美国|USA', 39.5, -98.35],
    hist: '“Breve” 在意大利语里是“短”的意思；用半奶半奶油做的 breve 拿铁主要在美国的咖啡馆流行（年份是大概）。|"Breve" is Italian for "short"; the half-and-half breve latte is mainly an American café drink (the year is approximate).',
    facts: ['半奶半奶油的脂肪大约是全脂奶的三倍。|Half-and-half has about three times the fat of whole milk.', '因为浓郁，很多人点小杯。|Because it is so rich, many people order a small one.'],
    safety: '脂肪和热量很高，偶尔喝就好。蒸汽棒很烫。含咖啡因，小孩不宜。|High in fat and calories, so best as a treat. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['Breve 用什么代替牛奶？|What replaces the milk in a breve?', ['半奶半奶油|Half-and-half', '水|Water', '果汁|Juice'], 0, '约 10–12 % 脂肪。|About 10–12 % fat.'], ['为什么喝起来特别圆润？|Why does it taste so round?', ['脂肪包住了苦味|Fat wraps the bitterness', '加了盐|Salt is added', '咖啡很淡|The coffee is weak'], 0, '脂肪多，口感厚。|More fat, richer feel.'], ['半奶半奶油加热太高会怎样？|What if half-and-half gets too hot?', ['脂肪分离、表面有油|The fat separates and looks oily', '变成冰|It freezes', '变绿|It turns green'], 0, '约 60 °C 刚好。|About 60 °C is right.']],
    wiki: ['Caffè breve', '布雷维咖啡'], media: 'breve latte',
    ctrl: { n: '半奶半奶油|Half-and-half', min: 100, max: 200, step: 10, val: 150, unit: 'ml' },
    model: brv,
    tools: function (K, t) { t.ctn = D.tool(K, 'carton', [1.75, 0, 0.6], { box: '#f4ecd6', stripe: '#c9a25a' }); },
    layers: function (m, t) { return [esp(36), crema(4), { n: '热半奶半奶油|Steamed half-and-half', c: '#f9edd2', ml: function () { return m.milk; }, at: [1, 0.15, 0.75], src: t.jug, sr: 0.028 },
      { n: '浓密奶泡|Dense foam', c: '#fbf2de', kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.75, 0.9], src: t.jug, sr: 0.022, mound: 0.02, tex: FOAM.art() }]; },
    out: function (m) { return stdOut(m, [['脂肪|Fat', '约 10–12 %|about 10–12 %']]); },
    chain: ['双份浓缩|Double espresso', '半奶半奶油|Half-and-half', '浓密奶泡|Dense foam', '像甜点|Dessert-like'],
    caps: ['双份浓缩萃取进杯里。旁边是一盒半奶半奶油。|A double espresso goes into the cup; a carton of half-and-half waits beside it.',
      '倒入热的半奶半奶油，表面滑得像融化的冰淇淋。|Steamed half-and-half goes in, the surface as smooth as melted ice cream.',
      'X 光侧视：浓缩、半奶半奶油和一层浓密的奶泡。|X-ray side view: espresso, half-and-half and a dense foam layer.',
      '显微镜（示意）：很多大的脂肪球（黄白），气泡比较少。|Microscope (illustration): many large fat globules (cream colour) and fewer bubbles.',
      '上桌：小杯慢慢喝。|Served small, to sip slowly.'],
    lens: { fat: function () { return 1; }, nb: function () { return 0.35; } },
    lensLabel: '很多脂肪球（示意）|Lots of fat globules (illustration)'
  });

  /* ----- Spanish latte ----- */
  function spl(v, S) { var e = 36, cond = v, mk = 150, ice = X(S, 'iced', 0); return { esp: e, cond: cond, milk: mk, foam: ice ? 0 : 12, total: e + cond + mk + (ice ? 0 : 12), caf: 2 * SHOT, iced: ice }; }
  milk({
    id: 'spanish-latte', e: '🍯', n: '西班牙拿铁|Spanish latte', v: 'tumb', k: 0.85, body: '#a0522d', ph: 2.6,
    what: '加了炼乳的拿铁，又甜又浓，常做成冰的。在中东和东南亚的咖啡馆特别受欢迎。灵感来自西班牙的 café con leche 和 café bombón。|A latte sweetened with condensed milk: rich and sweet, often served iced. Very popular in Middle Eastern and Southeast Asian cafés, inspired by Spain\'s café con leche and café bombón.',
    how: '炼乳先放杯底，比牛奶重，所以会沉在下面形成白色的一层。再加牛奶和浓缩，喝之前搅匀。炼乳的焦糖甜味和深烘浓缩很搭，比加糖浆的拿铁口感更厚。|Condensed milk goes in first; it is heavier than milk, so it stays at the bottom as a white layer. Milk and espresso follow, and you stir before drinking. Its caramel sweetness suits dark-roast espresso and feels richer than a syrup latte.',
    nums: [['浓缩|Espresso', '双份约 36 ml|a double, about 36 ml'], ['炼乳|Condensed milk', '约 20–40 ml|about 20–40 ml'], ['牛奶|Milk', '约 150 ml（冰的用冷奶）|about 150 ml (cold for iced)'], ['冰块|Ice', '冰的约半杯|about half a glass if iced']],
    gear: '意式咖啡机、炼乳、牛奶、玻璃杯、冰块（冰的做法）|Espresso machine, condensed milk, milk, glass, ice (iced version)',
    method: ['杯底放约 30 ml 炼乳。|Put about 30 ml of condensed milk in the glass.', '冰的：加冰块和冷牛奶；热的：加热牛奶。|Iced: add ice and cold milk. Hot: add steamed milk.', '最后倒入双份浓缩，看着它在白色上面散开。|Pour the double espresso on last and watch it spread over the white.', '喝之前搅匀。|Stir before drinking.'],
    fixes: [['太甜|Too sweet', '少放炼乳（约 20 ml）。|Use less condensed milk (about 20 ml).'], ['炼乳沉底搅不开|Condensed milk stuck at the bottom', '先用热浓缩把炼乳搅开，再加冰和奶。|Stir it into the hot espresso first, then add ice and milk.']],
    year: 2010, place: ['西班牙（灵感来源）|Spain (inspiration)', 40.42, -3.7],
    hist: '西班牙有 café bombón（浓缩加炼乳）。叫“西班牙拿铁”的甜拿铁大约在 2010 年代在中东和亚洲的咖啡馆流行（年份是大概）。|Spain has café bombón, espresso with condensed milk. The sweet "Spanish latte" became popular in Middle Eastern and Asian cafés around the 2010s (the year is approximate).',
    facts: ['在西班牙本地，你要点的是 “café bombón” 或 “café con leche”。|In Spain itself you would order café bombón or café con leche.', '炼乳比牛奶重，所以能分出漂亮的层次。|Condensed milk is denser than milk, which makes neat layers.'],
    safety: '炼乳糖很多。含咖啡因，小孩不宜。|Condensed milk is high in sugar. Contains caffeine, not for children.',
    quiz: [['西班牙拿铁用什么增甜？|What sweetens a Spanish latte?', ['炼乳|Condensed milk', '蜂蜜|Honey', '盐|Salt'], 0, '炼乳甜又浓。|Condensed milk is sweet and thick.'], ['为什么炼乳会沉在杯底？|Why does condensed milk stay at the bottom?', ['它比牛奶重|It is denser than milk', '它是冰的|It is frozen', '杯子有磁铁|The glass is magnetic'], 0, '密度高的液体在下面。|Denser liquids sink.'], ['西班牙本地类似的饮料叫什么？|What is a similar drink called in Spain?', ['café bombón|Café bombón', 'flat white|Flat white', 'kopi|Kopi'], 0, '浓缩加炼乳。|Espresso with condensed milk.']],
    wiki: ['Café bombón', '炼乳咖啡'], media: 'spanish latte condensed milk iced',
    ctrl: { n: '炼乳|Condensed milk', min: 10, max: 50, step: 5, val: 30, unit: 'ml' },
    more: [{ id: 'iced', e: '🧊', n: '冷热|Hot or iced', min: 0, max: 1, step: 1, val: 1, names: ['热|Hot', '冰|Iced'] }],
    model: spl,
    ice: { n: function (S) { return X(S, 'iced', 1) ? 6 : 0; }, at: [1, 0.02, 0.2], s: 0.3, per: 3, max: 6 },
    pullAt: false, mix: false,
    tools: function (K, t) { t.can = D.tool(K, 'can', [1.05, 0, -0.35], { col: '#f3e6c8', label: '#2f6db3' }); t.shot = D.tool(K, 'shot', [-1.0, 0.25, 0.5], { col: '#2a1408' }); },
    layers: function (m, t) { return [{ n: '炼乳|Condensed milk', c: '#f3e3c0', ml: function () { return m.cond; }, at: [0, 0.3, 0.7], src: t.can, sr: 0.03, sc: '#f3e3c0', keep: true },
      { n: '牛奶|Milk', c: '#fbf6ee', ml: function () { return m.milk; }, at: [1, 0.25, 0.6], src: t.jug, sr: 0.03, keep: true },
      { n: '浓缩（倒在最上面）|Espresso (poured on top)', c: '#3a1a08', ml: 36, at: [1, 0.66, 0.92], src: t.shot, sr: 0.022, keep: true }]; },
    out: function (m, v) { return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk + m.cond)], ['甜度|Sweetness', v <= 20 ? '微甜|Lightly sweet' : v <= 35 ? '甜 ✓|Sweet ✓' : '很甜|Very sweet'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['炼乳|Condensed milk', '冰和牛奶|Ice and milk', '浓缩在上|Espresso on top', '搅匀|Stir'],
    caps: ['炼乳先挤进玻璃杯，沉在杯底成白色的一层。|Condensed milk goes into the glass first and settles as a white layer.',
      '加冰块和牛奶，最后把浓缩倒在最上面，三层分得清清楚楚。|Ice and milk go in, and the espresso is poured last on top: three clear layers.',
      'X 光侧视：炼乳最重在下，牛奶在中，浓缩在上。|X-ray side view: the dense condensed milk at the bottom, milk in the middle, espresso on top.',
      '显微镜（示意）：炼乳里很多糖（白色小晶）和脂肪球。|Microscope (illustration): condensed milk is full of sugar (tiny white crystals) and fat.',
      '上桌：附一根吸管，喝前搅匀。|Served with a straw; stir before drinking.'],
    lens: { nb: function () { return 0.1; }, parts: [{ n: 30, col: '#ffffff', r: [0.015, 0.03], shape: 'ball' }] },
    lensLabel: '糖和脂肪（示意）|Sugar and fat (illustration)',
    props: function (K, S, B, L) { D.straw(K, [L.G.x + 0.12, L.G.by + 0.3, L.G.z], [L.G.x + 0.32, L.G.by + L.G.top + 0.45, L.G.z + 0.1], '#2f7a5a'); }
  });

  /* ----- dirty latte ----- */
  function dirt(v) { var e = v, mk = 180; return { esp: e, milk: mk, foam: 0, total: e + mk, caf: (e / 18) * SHOT }; }
  milk({
    id: 'dirty-latte', e: '🌫️', n: '脏脏拿铁（Dirty latte）|Dirty latte', v: 'rocks', k: 0.95, body: '#33373d', pullAt: false, mix: false,
    what: '冰冷的鲜奶（不加冰），上面直接倒一份热的浓缩。热咖啡在冷牛奶上散开，像“弄脏”了白色，所以叫 dirty。要马上喝，才能尝到冷热和浓淡的对比。|Ice-cold fresh milk (no ice) with a hot shot of espresso poured straight on top. The hot coffee spreads over the cold milk as if "dirtying" it, hence the name. Drink it right away to taste the hot-cold, strong-mild contrast.',
    how: '冷牛奶比热浓缩重，所以热咖啡浮在上面，慢慢往下“流”成一条条的花纹。不加冰是为了不稀释。喝第一口是浓的热咖啡，后面是甜甜的冷牛奶。这款最早在亚洲的精品咖啡馆流行。|Cold milk is denser than hot espresso, so the coffee floats and slowly streaks downward. No ice is used, so nothing gets watered down. The first sip is strong hot coffee, then sweet cold milk. It first became popular in Asian specialty cafés.',
    nums: [['冷鲜奶|Cold milk', '约 150–200 ml，约 4 °C|about 150–200 ml at about 4 °C'], ['浓缩|Espresso', '双份 ristretto 约 30–40 ml|double ristretto, about 30–40 ml'], ['杯子|Glass', '冰过的玻璃杯|a chilled glass']],
    gear: '意式咖啡机、冰过的玻璃杯、很冷的鲜奶|Espresso machine, chilled glass, very cold fresh milk',
    method: ['玻璃杯放冰箱冰几分钟。|Chill the glass in the fridge for a few minutes.', '倒入很冷的鲜奶，约八分满。|Fill it about 80 % with very cold milk.', '萃取双份 ristretto，直接从咖啡机或小杯慢慢倒在牛奶中间。|Pull a double ristretto and pour it slowly onto the middle of the milk.', '不要搅，马上喝。|Don\'t stir; drink at once.'],
    fixes: [['咖啡一下子就混掉了|Coffee mixes in at once', '牛奶要很冷，浓缩倒慢一点、低一点。|Use colder milk and pour the espresso slowly and low.'], ['太淡|Too mild', '用浓一点的 ristretto，或少一点奶。|Use a stronger ristretto or less milk.']],
    year: 2016, place: ['日本东京（据说）|Tokyo, Japan (reportedly)', 35.68, 139.69],
    hist: '据说 2010 年代中期在东京的咖啡馆出现，后来在中国、马来西亚等地流行（起源说法不一）。|Said to have appeared in Tokyo cafés in the mid-2010s, later spreading to China, Malaysia and beyond (accounts differ).',
    facts: ['“Dirty” 指热咖啡把白牛奶“弄脏”的样子。|"Dirty" describes the coffee staining the white milk.', '有些地方“dirty”也指加了一份浓缩的茶饮，例如 dirty chai。|Elsewhere "dirty" can mean a tea drink with a shot added, like a dirty chai.'],
    safety: '浓缩很烫，冷玻璃突然遇热有可能裂，所以倒慢一点。含咖啡因，小孩不宜。|The espresso is hot, and a chilled glass can crack from a sudden shock, so pour gently. Contains caffeine, not for children.',
    quiz: [['脏脏拿铁的牛奶是怎样的？|What is the milk like in a dirty latte?', ['很冷，不加冰|Very cold, no ice', '煮沸的|Boiled', '打发成厚奶泡|Whipped into foam'], 0, '不加冰才不会稀释。|No ice, so nothing waters it down.'], ['为什么热浓缩会浮在冷牛奶上？|Why does hot espresso float on cold milk?', ['冷牛奶比较重|Cold milk is denser', '浓缩有油所以飞起来|Espresso flies', '杯子是斜的|The glass is tilted'], 0, '热的液体比较轻。|Warm liquid is lighter.'], ['为什么要马上喝？|Why drink it at once?', ['为了尝冷热和浓淡的对比|To taste the hot-cold contrast', '会结冰|It will freeze', '会变绿|It turns green'], 0, '放久了就混成普通冰拿铁。|Left too long it becomes an ordinary iced latte.']],
    wiki: ['Latte', '拿铁咖啡'], media: 'dirty coffee cold milk espresso',
    ctrl: { n: '浓缩|Espresso', min: 18, max: 54, step: 6, val: 36, unit: 'ml' },
    model: dirt,
    tools: function (K, t) { t.shot = D.tool(K, 'shot', [-1.0, 0.25, 0.5], { col: '#2a1408' }); t.bottle = D.tool(K, 'bottle', [1.6, 0, 0.1], { s: 0.75, mat: K.m.glass('#ffffff', 0.4), inner: '#fbf7f0' }); },
    layers: function (m, t) { return [{ n: '冷鲜奶 4 °C|Cold milk, 4 °C', c: '#fbf7f0', ml: function () { return m.milk; }, at: [1, 0.1, 0.55], src: t.bottle, sr: 0.032, sc: '#fbf7f0', keep: true },
      { n: '热浓缩（浮在上面）|Hot espresso (floats)', c: '#3b1a09', ml: function () { return m.esp; }, at: [1, 0.65, 0.92], src: t.shot, sr: 0.02, keep: true, tex: texOf({ base: '#6b3514', edge: '#2a1206', crema: 0.6, swirl: '#f5ead8' }) }]; },
    out: function (m, v) { return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk)], ['对比|Contrast', v >= 36 ? '强烈 ✓|Strong ✓' : '柔和|Gentle'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['冰过的杯子|Chilled glass', '冷鲜奶|Cold milk', '热浓缩浮在上面|Hot espresso floats', '马上喝|Drink at once'],
    caps: ['冰过的玻璃杯放在托盘上，旁边一瓶很冷的鲜奶。|A chilled glass on the tray beside a bottle of very cold milk.',
      '倒入冷鲜奶，再把热的 ristretto 慢慢倒在中间，咖啡浮在上面慢慢往下流。|Cold milk goes in, then the hot ristretto is poured gently into the middle; it floats and slowly streaks down.',
      'X 光侧视：下面是冷牛奶，上面一层热咖啡，中间有渐变。|X-ray side view: cold milk below, a layer of hot coffee above, with a gradient between.',
      '显微镜（示意）：热的咖啡分子（橙）动得快，冷牛奶（蓝）动得慢，所以不会马上混合。|Microscope (illustration): warm coffee molecules (orange) move fast, cold milk (blue) slowly, so they don\'t mix at once.',
      '上桌：不搅拌，马上喝。|Served unstirred, to drink right away.'],
    lens: { nb: function () { return 0.05; }, parts: [{ n: 26, col: '#ff9a4a', r: [0.02, 0.03], shape: 'ball' }, { n: 26, col: '#6fb6ea', r: [0.02, 0.03], shape: 'ball' }] },
    lensLabel: '热（橙）和冷（蓝）（示意）|Warm (orange) and cold (blue) (illustration)'
  });

  /* ----- iced latte ----- */
  function icl(v) { var e = 36, mk = v; return { esp: e, milk: mk, foam: 0, total: e + mk, caf: 2 * SHOT }; }
  milk({
    id: 'iced-latte', e: '🧋', n: '冰拿铁|Iced latte', v: 'high', k: 0.85, body: '#3b5d7a', ph: 2.7, pullAt: false, mix: false,
    what: '冰块、冷牛奶和浓缩，装在高玻璃杯里。牛奶不加热，一般也不打奶泡，喝起来清爽。|Ice, cold milk and espresso in a tall glass. The milk is not heated and usually not foamed, so it is light and refreshing.',
    how: '冰块先放，再倒冷牛奶，浓缩最后倒在上面，咖啡慢慢沉下去，形成好看的渐层。冰会慢慢融化稀释，所以浓缩要比热拿铁多一点或浓一点。也可以先把浓缩冷却，冰块融化得少。|Ice goes in first, then cold milk, and the espresso is poured last; it sinks slowly in pretty layers. Melting ice dilutes the drink, so the espresso should be a bit stronger or bigger than in a hot latte. Cooling the espresso first means less ice melts.',
    nums: [['浓缩|Espresso', '双份约 36–40 ml|a double, about 36–40 ml'], ['冷牛奶|Cold milk', '约 150–200 ml|about 150–200 ml'], ['冰块|Ice', '约半杯到满杯|half to a full glass'], ['杯子|Glass', '约 350 ml 高杯|about a 350 ml tall glass']],
    gear: '意式咖啡机（或浓的冷萃）、高玻璃杯、冰块、冷牛奶、吸管|Espresso machine (or strong cold brew), tall glass, ice, cold milk, straw',
    method: ['高杯装满冰块。|Fill a tall glass with ice.', '倒入冷牛奶到约三分之二。|Pour cold milk to about two-thirds.', '萃取双份浓缩，慢慢倒在最上面。|Pull a double espresso and pour it slowly on top.', '喜欢甜就加糖浆，搅匀后喝。|Add syrup if you like it sweet, stir and drink.'],
    fixes: [['很快变淡|Turns watery fast', '浓缩多一点，或先把浓缩冷却再倒。|Use more espresso or cool it before pouring.'], ['糖浆沉底不甜|Syrup sinks and it isn\'t sweet', '把糖浆先跟热浓缩搅匀。|Stir syrup into the hot espresso first.']],
    year: 1990, place: ['美国|USA', 39.5, -98.35],
    hist: '冰咖啡加牛奶在很多地方早就有，冰拿铁这个叫法在 1990 年代以后随咖啡连锁店流行（年份是大概）。|Iced coffee with milk has a long history in many places; the name "iced latte" spread with café chains from the 1990s (the year is approximate).',
    facts: ['在热带国家，冰拿铁常常比热拿铁卖得多。|In tropical countries iced lattes often outsell hot ones.', '用冰过的浓缩做“冰块”，就不会被冰稀释。|Coffee ice cubes stop the drink getting watery.'],
    safety: '冰饮也含咖啡因，喝得快容易不知不觉喝多。小孩不宜。|Iced drinks still contain caffeine, and it is easy to drink a lot fast. Not for children.',
    quiz: [['冰拿铁通常先放什么？|What usually goes into an iced latte first?', ['冰块|Ice', '浓缩|Espresso', '奶泡|Foam'], 0, '然后牛奶，最后浓缩。|Then milk, then espresso.'], ['为什么浓缩要浓一点？|Why make the espresso stronger?', ['冰会融化稀释|Melting ice dilutes it', '牛奶太甜|Milk is too sweet', '为了变热|To warm it'], 0, '冰会把咖啡冲淡。|Ice waters the coffee down.'], ['冰拿铁的牛奶要加热吗？|Is the milk heated in an iced latte?', ['不用|No', '要煮沸|Yes, boiled', '要打发 10 秒|Yes, stretched 10 s'], 0, '直接用冷牛奶。|Cold milk is used as is.']],
    wiki: ['Iced coffee', '冰咖啡'], media: 'iced latte glass',
    ctrl: { n: '冷牛奶|Cold milk', min: 100, max: 220, step: 10, val: 170, unit: 'ml' },
    model: icl,
    ice: { n: 8, at: [0, 0.2, 0.55], s: 0.32, per: 3, max: 9 },
    tools: function (K, t) { t.shot = D.tool(K, 'shot', [-1.0, 0.25, 0.5], { col: '#2a1408' }); },
    layers: function (m, t) { return [{ n: '冷牛奶|Cold milk', c: '#fbf7f0', ml: function () { return m.milk; }, at: [1, 0.1, 0.55], src: t.jug, sr: 0.03, keep: true },
      { n: '浓缩（慢慢沉下）|Espresso (sinks slowly)', c: '#4a2410', r: '#c9a27a', ml: 36, at: [1, 0.62, 0.92], src: t.shot, sr: 0.022, mix: function (S) { return S.step >= 4 ? 0.6 : 0; } }]; },
    out: function (m, v) { return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk)], ['口感|Taste', v > 190 ? '偏淡|Mild' : '清爽 ✓|Refreshing ✓'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['冰块|Ice', '冷牛奶|Cold milk', '浓缩在上|Espresso on top', '吸管|Straw'],
    caps: ['高玻璃杯里先放满冰块。|The tall glass is filled with ice first.',
      '倒入冷牛奶，再把双份浓缩慢慢倒在最上面，形成渐层。|Cold milk goes in, then the double espresso is poured slowly on top in layers.',
      'X 光侧视：冰块、冷牛奶和上面的咖啡层，每层多少毫升都写在卡片上。|X-ray side view: ice, cold milk and the coffee layer on top, each in ml on the card.',
      '显微镜（示意）：冷牛奶里的脂肪球（黄白）和咖啡颗粒，几乎没有气泡。|Microscope (illustration): fat globules and coffee bits in cold milk, almost no bubbles.',
      '上桌：插上吸管，喝之前可以搅一搅。|Served with a straw; stir if you like.'],
    lens: { nb: function () { return 0.05; }, parts: [{ n: 20, col: '#5a2f14', r: [0.02, 0.035], shape: 'ball' }] },
    props: function (K, S, B, L) { D.straw(K, [L.G.x + 0.12, L.G.by + 0.35, L.G.z], [L.G.x + 0.3, L.G.by + L.G.top + 0.5, L.G.z + 0.08], '#3d6fb0'); }
  });

  /* ----- latte macchiato ----- */
  function lmac(v) { var mk = v, f = 60, e = 30; return { esp: e, milk: mk, foam: f, total: e + mk + f, caf: 1.6 * SHOT, cm: layCm('tall', mk + f, 0) }; }
  milk({
    id: 'latte-macchiato', e: '🥛', n: '拿铁玛奇朵|Latte macchiato', v: 'tall', k: 0.9, body: '#7d6a54', ph: 2.7, pullAt: false, mix: false,
    what: '“被染色的牛奶”：高玻璃杯里先放热牛奶和奶泡，最后把浓缩慢慢倒进去，咖啡停在牛奶和奶泡中间，形成白、棕、白三层。|"Stained milk": a tall glass is filled with steamed milk and foam first, then the espresso is poured in slowly and settles between the milk and the foam, giving white, brown and white layers.',
    how: '热牛奶比浓缩重，奶泡比浓缩轻，所以浓缩会停在中间形成一层咖啡色。倒得越慢、越贴着奶泡中间，层次越清楚。和拿铁相反，它是“牛奶为主，咖啡后加”，咖啡味比较淡。|Warm milk is denser than espresso and foam is lighter, so the espresso stops in between as a brown band. The slower and more centred the pour through the foam, the clearer the layers. Unlike a latte it is milk first, coffee last, so it tastes milder.',
    nums: [['热牛奶|Steamed milk', '约 180–220 ml，60–65 °C|about 180–220 ml at 60–65 °C'], ['奶泡|Foam', '约 2–3 cm|about 2–3 cm'], ['浓缩|Espresso', '单份或双份，约 25–40 ml|single or double, about 25–40 ml'], ['杯子|Glass', '约 300 ml 高杯|about a 300 ml tall glass']],
    gear: '意式咖啡机、高玻璃杯、拉花缸、长勺|Espresso machine, tall glass, milk jug, long spoon',
    method: ['打一缸牛奶，打发 4–5 秒，加热到约 60–65 °C。|Steam a jug of milk, stretching 4–5 s, to about 60–65 °C.', '倒进高玻璃杯，让奶泡在上面约 2–3 cm。|Pour into the tall glass, leaving 2–3 cm of foam on top.', '等 20–30 秒让奶和泡分开。|Wait 20–30 s for milk and foam to separate.', '把浓缩很慢地倒在奶泡中间，看它沉到中间停住。|Pour the espresso very slowly into the middle of the foam and watch it stop halfway.'],
    fixes: [['没有分层，全混了|No layers, it all mixed', '倒得太快或太高；等牛奶和泡分开再慢慢倒。|Poured too fast or high; let milk and foam separate, then pour slowly.'], ['咖啡在奶泡上留下一个洞|A hole in the foam', '正常，这就是 “macchiato” 的“印记”。|That\'s normal: it is the "mark" of macchiato.']],
    year: 1980, place: ['意大利|Italy', 45.46, 9.19],
    hist: '在意大利，latte macchiato 本来是给小孩或不喜欢浓咖啡的人喝的“加一点咖啡的牛奶”；分层的玻璃杯版本在德国和北欧特别流行（年份是大概）。|In Italy, latte macchiato was milk "marked" with a little coffee, for children or people who disliked strong coffee; the layered tall-glass version became very popular in Germany and northern Europe (the year is approximate).',
    facts: ['“Macchiato” 是“有斑点、被染色”的意思。|"Macchiato" means "spotted" or "stained".', '它和“浓缩玛奇朵”正好相反：一个是奶上加咖啡，一个是咖啡上加奶。|It is the reverse of an espresso macchiato: coffee on milk instead of milk on coffee.'],
    safety: '高玻璃杯装热牛奶会烫手，要拿上面或用杯套。含咖啡因，小孩不宜。|A tall glass of hot milk gets hot; hold it near the top or use a sleeve. Contains caffeine, not for children.',
    quiz: [['拿铁玛奇朵先放什么？|What goes in first in a latte macchiato?', ['牛奶和奶泡|Milk and foam', '浓缩|Espresso', '冰块|Ice'], 0, '浓缩最后加。|The espresso goes last.'], ['为什么浓缩会停在中间？|Why does the espresso stop in the middle?', ['牛奶比它重，奶泡比它轻|Milk is denser, foam is lighter', '杯子有隔板|The glass has a divider', '浓缩是冰的|The espresso is frozen'], 0, '密度不同，所以分层。|Different densities make layers.'], ['“Macchiato” 是什么意思？|What does "macchiato" mean?', ['被染色的|Stained', '很大的|Very big', '冰冷的|Ice-cold'], 0, '牛奶被咖啡“染”了一下。|The milk is "stained" with coffee.']],
    wiki: ['Latte macchiato', '拿铁玛奇朵'], media: 'latte macchiato layers glass',
    ctrl: { n: '热牛奶|Steamed milk', min: 140, max: 230, step: 10, val: 190, unit: 'ml' },
    model: lmac,
    tools: function (K, t) { t.shot = D.tool(K, 'shot', [-1.0, 0.25, 0.5], { col: '#2a1408' }); },
    layers: function (m, t) { return [{ n: '热牛奶|Steamed milk', c: '#fbf5ea', ml: function () { return m.milk; }, at: [0, 0.3, 0.8], src: t.jug, sr: 0.03, keep: true },
      { n: '浓缩（停在中间）|Espresso (stops in the middle)', c: '#7a4a24', ml: 30, at: [1, 0.35, 0.8], src: t.shot, sr: 0.02, keep: true },
      { n: '奶泡|Foam', c: '#fffaf2', kind: 'foam', ml: function () { return m.foam; }, at: [0, 0.8, 0.95], src: t.jug, sr: 0.03, mound: 0.04, tex: FOAM.hole }]; },
    out: function (m) { return [[L_TOTAL, mlTxt(m.total)], [L_RATIO, ratioTxt(m.esp, m.milk + m.foam * 0.4)], ['分层|Layers', '白 · 棕 · 白|White · brown · white'], [L_CAF, cafTxt(m.caf)]]; },
    chain: ['热牛奶|Steamed milk', '奶泡|Foam', '浓缩慢慢倒入|Espresso poured slowly', '三层|Three layers'],
    caps: ['高玻璃杯先装热牛奶和奶泡，等它们分开。|The tall glass is filled with steamed milk and foam first, which then separate.',
      '浓缩很慢地倒在奶泡中间，穿过奶泡，停在牛奶上面。|The espresso is poured very slowly through the middle of the foam and stops on the milk.',
      'X 光侧视：下面热牛奶，中间一层咖啡，上面奶泡，像三层蛋糕。|X-ray side view: milk below, a coffee band in the middle and foam on top, like a layer cake.',
      '显微镜（示意）：奶泡层里很多小气泡，所以比咖啡轻。|Microscope (illustration): the foam layer is full of tiny bubbles, which is why it is lighter than coffee.',
      '上桌：配长勺，可以看到清楚的三层。|Served with a long spoon, showing three clear layers.'],
    lens: { nb: function () { return 0.95; }, bub: function () { return 1.1; } },
    props: function (K, S, B, L) { D.spoon(K, [L.G.x + 0.85, 0.04, L.G.z + 0.35], 2.4, 1.1); }
  });

  /* ----- plant milks ----- */
  function plant(id, e, zh, en, col, info) {
    function pm(v) { var e2 = 36, f = 10 + v * info.foamK, mk = 160 - f * 0.5; return { esp: e2, cr: 4, milk: mk, foam: f, total: e2 + 4 + mk + f, caf: 2 * SHOT, cm: layCm('acup', e2 + 4 + mk, f), curdle: info.curdle && v < 1 }; }
    milk({
      id: id, e: e, n: zh + '拿铁|' + en + ' latte', v: 'acup', k: 0.95, body: info.body, milkCol: col,
      what: info.what, how: info.how, nums: info.nums, gear: info.gear, method: info.method, fixes: info.fixes,
      year: info.year, place: info.place, hist: info.hist, facts: info.facts, safety: info.safety, quiz: info.quiz, wiki: info.wiki, media: info.media,
      ctrl: { n: '奶的种类|Milk type', min: 0, max: 1, step: 1, val: 1, names: ['普通版|Regular', '咖啡师版|Barista version'] },
      model: pm,
      tools: function (K, t) { t.ctn = D.tool(K, 'carton', [1.75, 0, 0.6], { box: info.box, stripe: info.edge }); },
      layers: function (m, t) { return [esp(36), crema(4), { n: zh + '（热）|Steamed ' + en.toLowerCase(), c: col, ml: function () { return m.milk; }, at: [1, 0.15, 0.75], src: t.jug, sr: 0.028 },
        { n: '奶泡|Foam', c: col, kind: 'foam', ml: function () { return m.foam; }, at: [1, 0.75, 0.9], src: t.jug, sr: 0.022, mound: 0.02, tex: function (x, W, S) { DK.topTex(x, W, { base: col, edge: info.edge, bubbles: S && S.v < 1 ? 1 : 0.3, flecks: S && S.v < 1 && info.curdle ? 1 : 0 }); }, key: function (S) { return S.v; } }]; },
      out: function (m, v) { return stdOut(m, [['奶泡|Foam', v ? info.good : info.bad]]); },
      chain: ['双份浓缩|Double espresso', zh + '|' + en, '打发|Steam', '拿铁|Latte'],
      caps: ['双份浓缩萃取进杯子，旁边是一盒' + zh + '。|A double espresso goes into the cup beside a carton of ' + en.toLowerCase() + '.',
        '倒入打好的' + zh + '。看滑块：普通版和咖啡师版的奶泡不一样。|The steamed ' + en.toLowerCase() + ' goes in. Use the slider to compare regular and barista versions.',
        'X 光侧视：浓缩、' + zh + '和奶泡。|X-ray side view: espresso, ' + en.toLowerCase() + ' and foam.',
        info.lensCap, '上桌：一杯' + zh + '拿铁。|Served: a ' + en.toLowerCase() + ' latte.'],
      lens: info.lens, lensLabel: info.lensLabel
    });
  }
  plant('oat-milk', '🌾', '燕麦奶', 'Oat milk', '#efe2c6', {
    foamK: 28, body: '#8a6f3a', box: '#e9d9b0', edge: '#b08a50', good: '细腻稳定 ✓|Fine and stable ✓', bad: '泡少、很快塌|Little foam, collapses fast', curdle: false,
    what: '用燕麦奶做的拿铁，味道微甜、带一点谷物香，是最受欢迎的植物奶。|A latte made with oat milk: lightly sweet with a cereal note, the most popular plant milk in cafés.',
    how: '燕麦里的淀粉被酶分解成糖，所以燕麦奶本身有点甜。普通燕麦奶蛋白质少，打不出稳定的泡；“咖啡师版”加了油和稳定剂（例如酸度调节剂），在热咖啡里不容易分离，奶泡细腻，可以拉花。|Enzymes turn oat starch into sugars, which is why oat milk tastes a little sweet. Regular oat milk has little protein and foams poorly; "barista" versions add oil and stabilisers (such as acidity regulators) so they don\'t split in hot coffee and make fine foam that can take latte art.',
    nums: [['燕麦奶|Oat milk', '约 150–180 ml，55–60 °C|about 150–180 ml at 55–60 °C'], ['蛋白质|Protein', '约 1 g/100 ml（牛奶约 3.3）|about 1 g per 100 ml (cow\'s milk about 3.3)'], ['打发|Stretching', '约 3–4 秒|about 3–4 s']],
    gear: '咖啡师版燕麦奶（冷的）、意式咖啡机、拉花缸|Barista oat milk (cold), espresso machine, milk jug',
    method: ['用冷的咖啡师版燕麦奶，摇一摇。|Use cold barista oat milk and shake it.', '打发 3–4 秒，比牛奶早一点停。|Stretch 3–4 s, stopping a little earlier than with cow\'s milk.', '加热到约 55–60 °C，不要更热。|Heat to about 55–60 °C, no hotter.', '倒在双份浓缩上，可以拉花。|Pour onto a double espresso; latte art works.'],
    fixes: [['泡塌了|Foam collapses', '用咖啡师版，别加热超过 60 °C。|Use a barista version and don\'t exceed 60 °C.'], ['太甜|Too sweet', '选无糖款。|Choose an unsweetened one.']],
    year: 1994, place: ['瑞典隆德|Lund, Sweden', 55.7, 13.19],
    hist: '燕麦奶在 1990 年代由瑞典隆德大学的研究开发出来，2010 年代后在咖啡馆大流行。|Oat milk was developed from research at Lund University in Sweden in the 1990s and took off in cafés from the 2010s.',
    facts: ['燕麦奶是很多咖啡师最喜欢的植物奶，因为味道不会盖过咖啡。|Many baristas prefer oat milk because it doesn\'t mask the coffee.', '有麸质过敏的人要选无麸质认证的燕麦奶。|People with coeliac disease need certified gluten-free oat milk.'],
    safety: '对燕麦或麸质敏感的人要看标签。蒸汽棒很烫。含咖啡因，小孩不宜。|Check the label if you react to oats or gluten. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['燕麦奶为什么本身有点甜？|Why does oat milk taste a little sweet?', ['淀粉被分解成糖|Starch is broken into sugars', '加了盐|Salt is added', '用了蜂蜜|Honey is used'], 0, '酶把淀粉变成糖。|Enzymes turn starch into sugar.'], ['“咖啡师版”加了什么？|What do barista versions add?', ['油和稳定剂|Oil and stabilisers', '咖啡|Coffee', '冰|Ice'], 0, '让它在热咖啡里不分离、打得出泡。|So it holds up in hot coffee and foams.'], ['燕麦奶应该加热到多少？|How hot should oat milk get?', ['约 55–60 °C|About 55–60 °C', '约 90 °C|About 90 °C', '不加热|Not at all'], 0, '太热泡会塌。|Hotter makes the foam collapse.']],
    wiki: ['Oat milk', '燕麦奶'], media: 'oat milk latte',
    lensCap: '显微镜（示意）：燕麦奶蛋白质少（黄点少），咖啡师版靠油滴（白）和稳定剂撑住气泡。|Microscope (illustration): oat milk has little protein (few yellow dots); barista versions hold bubbles with oil droplets (white) and stabilisers.',
    lens: { prot: function () { return 0.25; } }, lensLabel: '蛋白质少，油滴撑泡（示意）|Little protein, oil holds the foam (illustration)'
  });
  plant('soy-milk', '🫘', '豆奶', 'Soy milk', '#f3ead2', {
    foamK: 35, body: '#4a6b3a', box: '#e7f0d8', edge: '#b9a370', good: '泡多、稳定 ✓|Lots of stable foam ✓', bad: '可能结块（凝结）|May curdle', curdle: true,
    what: '用豆奶做的拿铁。豆奶蛋白质多，奶泡最接近牛奶，但遇到很热、很酸的咖啡容易结成小块。|A latte made with soy milk. Soy is high in protein and foams most like cow\'s milk, but very hot, acidic coffee can make it curdle into small flecks.',
    how: '豆奶的蛋白质约 3 g/100 ml，和牛奶差不多，所以打得出很多泡。但咖啡的酸加上高温，会让大豆蛋白凝结（像做豆腐的原理），表面出现小颗粒。解决办法：用咖啡师版（加了酸度调节剂）、先把豆奶倒进杯子再加咖啡、别太烫、选烘焙深一点、酸度低的豆子。|Soy has about 3 g of protein per 100 ml, close to cow\'s milk, so it makes lots of foam. But coffee acidity plus heat can make soy protein clump (the same idea as making tofu), leaving flecks on top. Fixes: use a barista version (with acidity regulators), pour the milk first and the coffee onto it, keep it below very hot, and choose darker, less acidic beans.',
    nums: [['豆奶|Soy milk', '约 150–180 ml，55–60 °C|about 150–180 ml at 55–60 °C'], ['蛋白质|Protein', '约 3 g/100 ml|about 3 g per 100 ml'], ['打发|Stretching', '约 3–5 秒|about 3–5 s']],
    gear: '咖啡师版豆奶（冷的）、意式咖啡机、拉花缸|Barista soy milk (cold), espresso machine, milk jug',
    method: ['用冷的咖啡师版豆奶。|Use cold barista soy milk.', '打发 3–5 秒，整合到约 55–60 °C。|Stretch 3–5 s and texture to about 55–60 °C.', '稍微等浓缩降一点温，或先倒豆奶再倒咖啡。|Let the espresso cool slightly, or pour the soy first and the coffee onto it.', '倒好就喝。|Drink straight away.'],
    fixes: [['表面有小颗粒|Flecks on top', '豆奶凝结了：用咖啡师版、温度低一点、用酸度低的豆子。|The soy curdled: use a barista version, less heat and a less acidic coffee.'], ['有豆腥味|Beany taste', '换牌子或选香草味版本。|Try another brand or a vanilla version.']],
    year: 1980, place: ['中国（豆浆的故乡）|China (home of soy milk)', 34.3, 108.9],
    hist: '豆浆在中国已经喝了很多个世纪（确切年代不明）；在西方咖啡馆，豆奶拿铁大约从 1980–90 年代开始流行。|Soy milk has been drunk in China for many centuries (the exact date is unknown); soy lattes spread in Western cafés from about the 1980s–90s.',
    facts: ['豆奶凝结和做豆腐是同一个道理：蛋白质遇酸和热会凝固。|Soy curdling works like tofu-making: protein sets with acid and heat.', '豆奶是植物奶里蛋白质最多的之一。|Soy is one of the highest-protein plant milks.'],
    safety: '对大豆过敏的人不要喝。蒸汽棒很烫。含咖啡因，小孩不宜。|Not for people allergic to soy. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['为什么豆奶能打出很多泡？|Why does soy milk foam well?', ['蛋白质多|It is high in protein', '有很多糖|It has lots of sugar', '是冰的|It is iced'], 0, '蛋白质包住气泡。|Protein wraps the bubbles.'], ['豆奶在咖啡里结块的原因是？|Why can soy curdle in coffee?', ['酸和高温让蛋白质凝结|Acid and heat set the protein', '咖啡太甜|The coffee is too sweet', '杯子太大|The cup is too big'], 0, '和做豆腐一样的原理。|Like making tofu.'], ['怎样减少结块？|How do you reduce curdling?', ['用咖啡师版、温度低一点|Use a barista version and less heat', '加柠檬|Add lemon', '煮沸豆奶|Boil the soy milk'], 0, '咖啡师版加了酸度调节剂。|Barista versions add acidity regulators.']],
    wiki: ['Soy milk', '豆浆'], media: 'soy milk latte',
    lensCap: '显微镜（示意）：豆奶蛋白质多（很多黄点），普通版在酸和热里会凝成小团。|Microscope (illustration): soy is rich in protein (many yellow dots); a regular one can clump in acid and heat.',
    lens: { prot: function () { return 1; } }, lensLabel: '蛋白质多，可能凝结（示意）|Rich in protein, may clump (illustration)'
  });
  plant('almond-milk', '🌰', '杏仁奶', 'Almond milk', '#f1e6d6', {
    foamK: 14, body: '#9a6b4a', box: '#efe2cf', edge: '#b48a62', good: '轻、泡比较大|Light, larger bubbles', bad: '泡很少、会分离|Very little foam, may split', curdle: true,
    what: '用杏仁奶做的拿铁，口感轻、带坚果香，热量比较低，但比较难打出稳定的奶泡。|A latte made with almond milk: light, nutty and lower in calories, but harder to foam well.',
    how: '杏仁奶大部分是水，蛋白质很少（约 0.5 g/100 ml），所以奶泡大、容易塌，也容易在热咖啡里分离。咖啡师版加了蛋白质或稳定剂，打得比较好。打的时候要低温、短时间，倒好就喝。|Almond milk is mostly water with very little protein (about 0.5 g per 100 ml), so the foam is bubbly and collapses easily, and it can separate in hot coffee. Barista versions add protein or stabilisers and foam better. Steam it cooler and briefly, and drink it straight away.',
    nums: [['杏仁奶|Almond milk', '约 150–180 ml，约 55 °C|about 150–180 ml at about 55 °C'], ['蛋白质|Protein', '约 0.5 g/100 ml|about 0.5 g per 100 ml'], ['打发|Stretching', '约 2–3 秒|about 2–3 s']],
    gear: '咖啡师版杏仁奶（冷的）、意式咖啡机、拉花缸|Barista almond milk (cold), espresso machine, milk jug',
    method: ['用冷的咖啡师版杏仁奶，摇匀。|Use cold barista almond milk, shaken well.', '打发 2–3 秒，加热到约 55 °C 就停。|Stretch 2–3 s and stop at about 55 °C.', '先把杏仁奶倒进杯子，再倒浓缩，可以减少分离。|Pour the almond milk in first and the espresso onto it to reduce splitting.', '倒好马上喝，泡不会久留。|Drink at once; the foam won\'t last.'],
    fixes: [['分离成水和小颗粒|Splits into water and flecks', '温度低一点，用咖啡师版，咖啡别太酸。|Lower the heat, use a barista version and a less acidic coffee.'], ['泡太大|Bubbles too big', '打发时间短一点，多整合。|Stretch for less time and texture more.']],
    year: 1990, place: ['美国加州（杏仁主产地）|California, USA (main almond region)', 36.78, -119.42],
    hist: '杏仁奶在中世纪的欧洲和中东就有（当时用来代替牛奶）；盒装杏仁奶大约从 1990 年代开始普及（年份是大概）。|Almond milk was used in medieval Europe and the Middle East as a milk substitute; cartons became common from about the 1990s (the year is approximate).',
    facts: ['大部分盒装杏仁奶里杏仁只占几个百分比。|Most carton almond milk is only a few percent almonds.', '种杏仁需要很多水，这是它被讨论的环保问题之一。|Almonds need a lot of water to grow, one of their environmental debates.'],
    safety: '对坚果过敏的人一定不能喝。蒸汽棒很烫。含咖啡因，小孩不宜。|Never for people with a nut allergy. The steam wand is hot. Contains caffeine, not for children.',
    quiz: [['杏仁奶为什么难打泡？|Why is almond milk hard to foam?', ['蛋白质很少|It has very little protein', '太甜|It is too sweet', '太浓|It is too thick'], 0, '蛋白质才能包住气泡。|Protein is what holds bubbles.'], ['怎样减少杏仁奶在咖啡里分离？|How do you reduce splitting?', ['先倒奶、温度低一点|Milk first and less heat', '加更多浓缩|Add more espresso', '煮沸|Boil it'], 0, '让它慢慢接触咖啡。|Let it meet the coffee gently.'], ['谁绝对不能喝杏仁奶？|Who must never drink almond milk?', ['对坚果过敏的人|People with a nut allergy', '喜欢咖啡的人|Coffee lovers', '大人|Adults'], 0, '坚果过敏可能很严重。|Nut allergies can be severe.']],
    wiki: ['Almond milk', '杏仁奶'], media: 'almond milk latte',
    lensCap: '显微镜（示意）：杏仁奶几乎没有蛋白质（很少黄点），所以气泡大、容易破。|Microscope (illustration): almond milk has almost no protein (few yellow dots), so bubbles are big and pop easily.',
    lens: { prot: function () { return 0.1; }, bub: function () { return 1.6; } }, lensLabel: '蛋白质很少，气泡大（示意）|Little protein, big bubbles (illustration)'
  });
})();
