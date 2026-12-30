/* Brew methods 1: pour-over, French press, cold brew */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  var GR = ['极细|Extra fine', '很细|Very fine', '细|Fine', '中细|Medium-fine', '中|Medium', '中粗|Medium-coarse', '粗|Coarse', '很粗|Very coarse', '特粗|Extra coarse'];
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }

  /* ================= POUR-OVER ================= */
  function pourModel(g, S) {
    var x = (S && S.x) || {}, ratio = x.ratio || 16, temp = x.temp || 94, water = 250, dose = water / ratio;
    var time = 180 * Math.pow(4 / g, 1.0) * Math.pow(dose / 15.6, 0.4);
    var E = C.ext(C.x({ grind: g, grind0: 4, gk: 0.8, temp: temp, temp0: 94, time: time, time0: 180, tk: 0.5 }) * Math.pow(ratio / 16, 0.3));
    return { ratio: ratio, temp: temp, water: water, dose: dose, time: time, E: E, tds: C.tds(E, dose, water - 2 * dose) };
  }
  H.item({
    id: 'pour-over', room: 'brew', e: '🫖', n: '手冲咖啡（V60 等）|Pour-over (V60 and similar)',
    what: '把热水慢慢绕圈倒在滤纸里的咖啡粉上，咖啡靠重力滴进下面的壶。味道干净、清楚，能喝出豆子的果香和花香。|Hot water is poured slowly in circles over grounds in a paper filter, and coffee drips by gravity into the server below. The cup is clean and clear, showing the fruit and floral notes of the beans.',
    how: '先倒少量水“闷蒸”：新鲜咖啡会放出二氧化碳，冒泡膨胀，让后面的水能均匀接触咖啡。之后分几次绕圈注水。水穿过粉层的时间由研磨粗细决定：越细越慢，萃取越多。滤纸把细粉和油留住，所以杯子很干净。|First a little water "blooms" the coffee: fresh grounds release carbon dioxide and puff up, so later water can reach them evenly. Then water is poured in circles in a few rounds. How long water takes to pass through the bed depends on the grind: finer is slower and extracts more. The paper holds back fines and oils, so the cup is very clean.',
    nums: [['比例|Ratio', '1:15–1:17（15 g 粉 : 250 g 水）|1:15–1:17 (15 g : 250 g)'], ['研磨|Grind', '中细，像细海盐|Medium-fine, like fine sea salt'], ['水温|Water', '92–96 °C（浅烘可更高）|92–96 °C (hotter for light roasts)'], ['总时间|Total time', '2:30–3:30'], ['闷蒸|Bloom', '2 倍粉重的水，30–45 秒|2× the coffee weight in water, 30–45 s']],
    gear: '锥形滤杯、滤纸、细嘴壶、电子秤、分享壶或杯子|Cone dripper, paper filter, gooseneck kettle, scale, server or mug',
    method: ['把水烧到约 94 °C。用热水冲湿滤纸，倒掉这些水。|Heat water to about 94 °C. Rinse the paper with hot water and pour that water away.', '放入 15 g 中细咖啡粉，轻摇让表面平。秤归零。|Add 15 g of medium-fine coffee, shake it level and zero the scale.', '开始计时，倒 30–45 g 水让它闷蒸 30–45 秒。|Start the timer and pour 30–45 g of water. Let it bloom for 30–45 seconds.', '从中间往外慢慢绕圈注水，分 2–3 次加到 250 g，不要直接冲在滤纸上。|Pour slowly in circles from the centre outwards, in 2–3 rounds up to 250 g, avoiding the paper itself.', '等水全部滴完，大约 2:30–3:30。摇一摇壶，倒进杯子。|Let it drain completely, about 2:30–3:30. Swirl the server and pour.'],
    fixes: [['滴得太快、酸|Drains fast, sour', '磨细一点，或注水更慢。|Grind finer, or pour more slowly.'], ['滴得太慢、苦、涩|Drains slowly, bitter, drying', '磨粗一点；粉层塞住时少搅拌。|Grind coarser; stir less if the bed clogs.'], ['粉层一边高一边低|Bed is lopsided', '绕圈要平均，最后轻轻摇一下滤杯。|Pour evenly and give the dripper a gentle swirl at the end.']],
    year: 1908, place: ['德国德累斯顿|Dresden, Germany', 51.05, 13.74],
    hist: '梅丽塔·本茨（Melitta Bentz）用吸墨纸做咖啡滤纸并申请专利，是纸滤手冲的开始。今天常见的 60 度锥形滤杯在 2000 年代于日本流行起来。|Melitta Bentz patented a paper coffee filter made from blotting paper, the start of paper-filter pour-over. The 60-degree cone dripper common today became popular in Japan in the 2000s.',
    facts: ['闷蒸时冒的泡就是烘焙后留在豆子里的二氧化碳。|The bubbles in the bloom are carbon dioxide left in the beans from roasting.', '滤纸会吸走大部分咖啡油，所以手冲比法压壶“清爽”。|Paper soaks up most coffee oils, which is why pour-over tastes cleaner than a French press.'],
    safety: '细嘴壶里是接近沸腾的水，倒的时候扶稳滤杯和壶。|The kettle holds near-boiling water; keep the dripper and server steady while pouring.',
    quiz: [['闷蒸时为什么会冒泡？|Why does coffee bubble during the bloom?', ['水太热|The water is too hot', '咖啡放出二氧化碳|The coffee releases carbon dioxide', '滤纸在溶解|The paper is dissolving'], 1, '新鲜烘焙的豆子里留有二氧化碳。|Freshly roasted beans still hold carbon dioxide.'], ['手冲滴得很快又很酸，怎样调？|Pour-over drains fast and tastes sour. What helps?', ['磨细|Grind finer', '磨粗|Grind coarser', '用冷水|Use cold water'], 0, '更细的粉让水流慢，萃取更多。|Finer grounds slow the water and extract more.'], ['15 g 咖啡粉用 1:16 比例要多少水？|15 g of coffee at 1:16 needs how much water?', ['about 150 g|about 150 g', '约 240 g|about 240 g', '约 500 g|about 500 g'], 1, '15 × 16 = 240。|15 × 16 = 240.']],
    wiki: ['Drip coffee', '手冲咖啡'], media: 'pour-over coffee dripper',
    ctrl: { n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 4, names: GR },
    more: [{ id: 'ratio', e: '⚖️', n: '比例 1:|Ratio 1:', min: 13, max: 18, step: 0.5, val: 16 }, { id: 'temp', e: '🌡️', n: '水温|Water temperature', min: 85, max: 100, step: 1, val: 94, unit: '°C' }],
    out: function (v, S) { var m = pourModel(v, S); return [['粉量|Coffee', m.dose.toFixed(1) + ' g'], ['总时间|Brew time', mmss(m.time)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['味道|Taste', C.taste(m.E)[0]]]; },
    chain: ['咖啡粉|Grounds', '闷蒸|Bloom', '注水|Pouring', '萃取|Extraction', '滴完|Drawdown'],
    view: { cam: [2.8, 3.0, 6.2], at: [-0.2, 1.5, 0.3] }, powerAt: 1,
    steps: [
      { c: '冲湿滤纸，放入约 15 g 中细咖啡粉，摇平。秤归零。|Rinse the paper, add about 15 g of medium-fine coffee and shake it level. Zero the scale.', chain: 0, cam: [2.4, 3.1, 5.2], at: [-0.3, 1.6, 0.3], d: 6 },
      { c: '闷蒸：先倒约 40 g 水。新鲜咖啡放出二氧化碳，粉层冒泡鼓起。|Bloom: pour about 40 g of water first. Fresh coffee releases carbon dioxide and the bed bubbles up.', chain: 1, cam: [2.0, 3.4, 4.6], at: [-0.3, 1.8, 0.3], d: 7 },
      { c: '从中间向外慢慢绕圈注水到 250 g。X 光：水穿过粉层，带着溶解的咖啡滴下去。|Pour slowly in circles from the centre to 250 g. X-ray: water passes through the bed and drips out carrying dissolved coffee.', chain: 2, xray: true, d: 8 },
      { c: '显微镜：热水先溶出酸（黄），再溶出糖（橙），时间太久才会带出苦味（紫）。|Microscope: hot water dissolves acids first (yellow), then sugars (orange); bitter compounds (purple) come only if it runs too long.', chain: 3, xray: true, cam: [1.4, 2.4, 4.6], at: [-0.5, 1.6, 0.6], d: 7 },
      { c: '水全部滴完，大约 3 分钟。粉层平平的、中间微凹就对了。摇一摇壶再倒出来。|All the water drains through in about 3 minutes. A flat bed with a slight dip is a good sign. Swirl and serve.', chain: 4, d: 8 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.7 : S.step >= 3 ? 0.2 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#e2d8ca', tile: '#eef2ee' });
      var Z = 0.3;
      var sc = C.scale(K, [0, 0, Z], 1.3, function () { return [poured, clock]; });
      var srv = C.server(K, [0, 0.14, Z], 0.5, 1.05);
      /* dripper */
      var dr = K.group([0, 1.2, Z]);
      K.cyl(0.55, 0.55, 0.06, M.ceramic('#f6f3ee'), [0, 0, 0], { p: dr, shell: true });
      K.lathe([[0.1, 0.02], [0.16, 0.02], [0.66, 0.8], [0.7, 0.82], [0.64, 0.82], [0.13, 0.06], [0.1, 0.06]], M.ceramic('#f6f3ee'), null, { p: dr, shell: true });
      K.torus(0.13, 0.045, M.ceramic('#f6f3ee'), [0.74, 0.5, 0], { p: dr, rx: Math.PI / 2, shell: true });
      var paper = K.lathe([[0.1, 0.07], [0.6, 0.78], [0.66, 0.9]], CM.paper, null, { p: dr });
      var bed = C.bed(K, [0, 0.28, 0], 0.16, 0.38, 0.32, { p: dr });
      var brew = K.cyl(0.5, 0.36, 0.3, M.gloss('#6b3b1b', { own: true, transparent: true, opacity: 0.85 }), [0, 0.5, 0], { p: dr });
      K.label('滤纸|Paper filter', [0.75, 2.05, Z], { to: 1 });
      K.label('咖啡粉 15 g|Grounds, 15 g', [0, 1.55, Z + 0.4], { to: 0 });
      K.label('分享壶|Server', [0.6, 0.6, Z + 0.4], { from: 4 });
      /* kettle */
      var kt = C.kettle(K, [-1.95, 2.2, Z]);
      kt.g.scale.setScalar(0.9);
      var stream = C.pour(K);
      var target = new T.Vector3();
      /* grounds falling in at the start, bloom bubbles, drips */
      K.particles(60, '#4a2a17', 0.06, function (i, v, S2) { if (S2.step !== 0 || S2.f > 0.5) return false; var u = H.frac(S2.t + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.3, 2.4 - u * 0.9, Z + (rnd(i + 2) - 0.5) * 0.3); }, { o: 1 });
      K.particles(40, '#e9d2b2', 0.07, function (i, v, S2) { if (S2.step !== 1) return false; var u = H.frac(S2.t * 0.7 + rnd(i)), a = rnd(i + 3) * 6.28, r = Math.sqrt(rnd(i + 4)) * 0.4; v.set(Math.cos(a) * r, 1.72 + u * 0.12, Z + Math.sin(a) * r); if (u > 0.85) return false; }, { tex: 'drop', o: 0.9 });
      K.particles(14, '#3a1d0d', 0.07, function (i, v, S2) { if (S2.step < 1 || (S2.step === 4 && S2.f > 0.85)) return false; var u = H.frac(S2.t * (1.2 + dripRate) + rnd(i)); v.set(0, 1.2 - u * (1.05 - level * 0.55), Z); }, { tex: 'drop', o: 1 });
      /* X-ray: water moving down through the bed, turning brown */
      var perc = K.particles(70, '#ffffff', 0.07, function (i, v, S2) {
        if (!S2.xray || S2.step < 2) return false;
        var u = H.frac(S2.t * (0.25 + dripRate * 0.3) + rnd(i)), a = rnd(i + 5) * 6.28, r = (0.4 - u * 0.25) * Math.sqrt(rnd(i + 6));
        v.set(Math.cos(a) * r, 1.95 - u * 0.7, Z + Math.sin(a) * r);
      }, { tex: 'spark', o: 1 });
      perc.material.vertexColors = true;
      var pc = new Float32Array(70 * 3), cc = new T.Color();
      perc.geometry.setAttribute('color', new T.BufferAttribute(pc, 3));
      C.micro(K, S, [-1.05, 2.0, Z + 0.6], 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); }, { bloom: function (S2) { return S2.f < 0.3 ? 1 : 0; } });
      var m = pourModel(4, S), poured = 0, clock = 0, level = 0, dripRate = 1;
      K.on(function () {
        m = pourModel(S.v, S);
        dripRate = clamp(180 / m.time, 0.4, 2.5);
        var bloomW = 2.6 * m.dose;
        /* timeline of the brew in seconds */
        clock = S.step < 1 ? 0 : S.step === 1 ? S.f * 40 : S.step === 2 ? 40 + S.f * (m.time - 80) : S.step === 3 ? 40 + (m.time - 80) + S.f * 15 : Math.min(m.time, m.time - 25 + S.f * 40);
        poured = S.step < 1 ? 0 : S.step === 1 ? Math.min(bloomW, S.f * 3 * bloomW) : S.step === 2 ? bloomW + (m.water - bloomW) * clamp(S.f * 1.2) : m.water;
        var pouring = (S.step === 1 && S.f < 0.33) || (S.step === 2 && S.f < 0.83);
        var tilt = pouring ? 1 : 0;
        kt.body.rotation.z += ((tilt ? -0.55 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        var ang = S.t * 2.4, rr = S.step === 2 ? 0.12 + 0.12 * Math.abs(Math.sin(S.t * 0.7)) : 0.02;
        target.set(Math.cos(ang) * rr, 1.92, Z + Math.sin(ang) * rr);
        stream.set(kt.tip, target, kt.body.rotation.z < -0.4 ? 1 : 0, 0.022);
        /* bed rises in the bloom, brew layer above it while pouring */
        bed.scale.y = 1 + (S.step === 1 ? 0.25 * Math.sin(Math.min(1, S.f * 2) * Math.PI / 2) : S.step >= 2 ? 0.1 : 0);
        bed.scale.x = bed.scale.z = 1;
        var top = S.step === 2 ? clamp(S.f * 1.6) * clamp((1 - S.f) * 3) : S.step === 3 ? 0.35 : S.step === 4 ? clamp(1 - S.f * 1.6) * 0.35 : 0;
        brew.visible = top > 0.03; brew.scale.y = Math.max(0.05, top); brew.position.y = 0.44 + 0.15 * top;
        level = S.step < 2 ? (S.step === 1 ? S.f * 0.04 : 0) : S.step === 2 ? 0.05 + S.f * 0.45 : S.step === 3 ? 0.55 : 0.55 + S.f * 0.2;
        level = level * (m.water - 2 * m.dose) / 220;
        srv.fill(level, 0.004, S.t);
        C.brewColor(srv.liquid.mat.color, clamp(0.4 + (m.tds - 1.1) * 0.9), m.E); srv.liquid.topMat.color.copy(srv.liquid.mat.color);
        for (var i = 0; i < 70; i++) { var u = H.frac(S.t * (0.25 + dripRate * 0.3) + rnd(i)); cc.set('#58b4ff').lerp(C.brewColor(new T.Color(), 0.7, m.E), clamp(u * 1.4)); pc[i * 3] = cc.r; pc[i * 3 + 1] = cc.g; pc[i * 3 + 2] = cc.b; }
        perc.geometry.attributes.color.needsUpdate = true;
      });
    }
  });

  /* ================= FRENCH PRESS ================= */
  function pressModel(mins, S) {
    var x = (S && S.x) || {}, g = x.grind || 7, temp = x.temp || 94, dose = 17, water = 250;
    var E = C.ext(C.x({ grind: g, grind0: 7, gk: 0.8, temp: temp, temp0: 94, time: mins, time0: 4, tk: 0.45 }));
    return { mins: mins, g: g, temp: temp, E: E, tds: C.tds(E, dose, water - 2 * dose), silt: clamp((8 - g) / 6) };
  }
  H.item({
    id: 'french-press', room: 'brew', e: '🫙', n: '法压壶|French press',
    what: '把粗咖啡粉泡在热水里大约 4 分钟，再把金属滤网压下去，把粉留在底部。咖啡口感厚实、油润，带一点细粉。|Coarse coffee steeps in hot water for about 4 minutes, then a metal mesh is pressed down to trap the grounds at the bottom. The coffee is full-bodied and oily, with a little sediment.',
    how: '这是“浸泡式”冲法：所有的粉和水一直在一起，所以浸泡时间就是萃取的开关。粉要粗，因为金属网挡不住细粉，太细也会泡出苦味。金属网不吸油，咖啡油都留在杯里，所以口感比滤纸冲的厚。|This is an immersion brew: all the coffee and water stay together, so steeping time is the main control of extraction. The grind is coarse because the metal mesh cannot stop fine powder, and fine powder over-extracts. Metal does not absorb oil, so the coffee oils stay in the cup and the body is heavier than paper-filtered coffee.',
    nums: [['比例|Ratio', '1:12–1:15（17 g : 250 g）|1:12–1:15 (17 g : 250 g)'], ['研磨|Grind', '粗，像粗海盐|Coarse, like coarse sea salt'], ['水温|Water', '93–96 °C'], ['浸泡|Steep', '约 4 分钟|about 4 minutes']],
    gear: '法压壶、粗研磨咖啡、热水、勺子、计时器|French press, coarse coffee, hot water, spoon, timer',
    method: ['预热法压壶。放入 17 g 粗咖啡粉。|Warm the press. Add 17 g of coarse coffee.', '倒入 250 g 约 94 °C 的水，确认所有粉都湿了，盖上盖子（不要压）。|Pour in 250 g of water at about 94 °C, make sure all the coffee is wet, and put the lid on without pressing.', '浸泡 4 分钟。|Steep for 4 minutes.', '搅开表面的粉层，捞掉浮沫（可选，更干净）。|Break the crust on top and skim off the foam (optional, for a cleaner cup).', '慢慢把滤网压到底，马上全部倒出来，不要让咖啡继续泡在粉上。|Press the plunger slowly to the bottom and pour it all out at once, so it doesn\'t keep steeping on the grounds.'],
    fixes: [['苦、涩|Bitter, harsh', '缩短浸泡，或磨粗；压完要马上倒出来。|Steep shorter or grind coarser; pour off right after pressing.'], ['杯底很多渣|Lots of sludge', '磨粗一点，压慢一点，最后一口不要喝。|Grind coarser, press slower, leave the last sip.'], ['压不下去|Plunger is hard to push', '粉太细，下次磨粗。|The grind is too fine; go coarser next time.']],
    year: 1929, place: ['意大利米兰|Milan, Italy', 45.46, 9.19],
    hist: '米兰的阿蒂利奥·卡利马尼（Attilio Calimani）和朱利奥·莫内塔（Giulio Moneta）为一种活塞式咖啡壶申请专利；更早的法国也有类似的压壶设计，所以名字叫“法压壶”。|Attilio Calimani and Giulio Moneta of Milan patented a plunger coffee pot. Similar presses appeared earlier in France, which gave it the name "French press".',
    facts: ['法压壶也可以用来打奶泡：上下快速拉动滤网就行。|A French press can also froth milk: pump the plunger up and down quickly.', '冷萃咖啡也常用法压壶来做和过滤。|Many people make and filter cold brew in a French press too.'],
    safety: '倒热水时扶好玻璃壶，不要用力猛压，滚烫的咖啡可能从壶嘴喷出。玻璃有裂纹就别再用。|Hold the glass while pouring hot water and press gently; pushing hard can squirt hot coffee out of the spout. Stop using a cracked glass.',
    quiz: [['法压壶为什么要用粗粉？|Why does a French press use coarse grounds?', ['金属网挡不住细粉|The mesh can\'t hold back fine powder', '粗粉比较便宜|Coarse is cheaper', '粗粉更甜|Coarse is sweeter'], 0, '细粉会穿过滤网，也容易泡出苦味。|Fine powder slips through the mesh and over-extracts.'], ['法压壶最主要靠什么控制萃取？|What mainly controls extraction in a French press?', ['浸泡时间|Steeping time', '压的力气|How hard you press', '杯子大小|Cup size'], 0, '粉和水一直在一起，时间越长溶出越多。|Coffee and water stay together, so longer means more extraction.'], ['为什么法压壶咖啡口感比较厚？|Why does French press coffee feel heavier?', ['加了奶|Milk is added', '咖啡油没被滤纸吸走|Coffee oils are not caught by paper', '水比较少|There is less water'], 1, '金属网让油和细粉进入杯子。|The metal mesh lets oils and fine particles into the cup.']],
    wiki: ['French press', '法式滤压壶'], media: 'french press coffee',
    ctrl: { n: '浸泡时间|Steep time', min: 1, max: 10, step: 0.5, val: 4, unit: 'min' },
    more: [{ id: 'grind', e: '⚙️', n: '研磨粗细|Grind size', min: 3, max: 9, step: 1, val: 7, names: GR.slice(2) }, { id: 'temp', e: '🌡️', n: '水温|Water temperature', min: 85, max: 100, step: 1, val: 94, unit: '°C' }],
    out: function (v, S) { var m = pressModel(v, S); return [['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds, 2)], ['杯底细粉|Sediment', m.silt > 0.6 ? '很多|Lots' : m.silt > 0.25 ? '一些|Some' : '很少|Little'], ['味道|Taste', C.taste(m.E)[0]]]; },
    chain: ['粗粉|Coarse grounds', '浸泡|Steep', '溶解|Dissolving', '压下|Press', '倒出|Pour'],
    view: { cam: [3.0, 2.8, 6.4], at: [0, 1.4, 0.3] }, powerAt: 1,
    steps: [
      { c: '放入 17 g 粗咖啡粉，倒进 250 g 约 94 °C 的热水，让所有粉都湿透。|Add 17 g of coarse coffee and pour in 250 g of water at about 94 °C, wetting all the grounds.', chain: 0, d: 7 },
      { c: '盖上盖子浸泡。粉浮在上面形成一层“粉盖”，下面的水慢慢变成咖啡。|Lid on, steep. The grounds float up as a crust while the water below turns into coffee.', chain: 1, d: 7 },
      { c: 'X 光：咖啡粉在水里慢慢下沉，溶出的咖啡（棕色）散到整壶水里。|X-ray: the grounds slowly sink and the dissolved coffee (brown) spreads through all the water.', chain: 2, xray: true, d: 7 },
      { c: '显微镜：时间越长，溶出越多。4 分钟左右甜和酸平衡，泡太久苦味（紫）出来。|Microscope: the longer it steeps, the more dissolves. Around 4 minutes acids and sweetness balance; too long brings bitterness (purple).', chain: 2, xray: true, cam: [1.4, 2.2, 4.6], at: [-0.5, 1.5, 0.6], d: 7 },
      { c: '慢慢把金属滤网压到底，粉被留在下面，马上倒出咖啡。|Press the metal mesh slowly to the bottom, trapping the grounds, and pour the coffee out right away.', chain: 3, d: 8 }
    ],
    sound: 'water', loud: function (S) { return S.step === 0 ? 0.6 : S.step === 4 ? 0.3 : 0.05; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d7d2c8', tile: '#f1ede6' });
      var Z = 0.3, g = K.group([0, 0, Z]);
      var chrome = M.chrome();
      /* glass beaker, frame and handle */
      K.lathe([[0.001, 0.12], [0.6, 0.12], [0.62, 0.16], [0.62, 2.0], [0.6, 2.02]], M.glass('#f2fbff', 0.18), null, { p: g });
      K.cyl(0.68, 0.7, 0.12, chrome, [0, 0.06, 0], { p: g, shell: true });
      [0.5, 1.95].forEach(function (y) { K.torus(0.64, 0.03, chrome, [0, y, 0], { p: g, rx: Math.PI / 2 }); });
      for (var s = 0; s < 4; s++) { var a = s * Math.PI / 2 + Math.PI / 4; K.rod([Math.cos(a) * 0.64, 0.12, Math.sin(a) * 0.64], [Math.cos(a) * 0.64, 1.95, Math.sin(a) * 0.64], 0.025, chrome, { p: g }); }
      K.tube([[-0.64, 1.75, 0], [-1.05, 1.7, 0], [-1.1, 0.7, 0], [-0.64, 0.6, 0]], 0.08, M.black(), { p: g, seg: 40 });
      K.box(0.16, 0.06, 0.25, chrome, [0.66, 2.0, 0], { p: g });
      /* lid + plunger */
      var plg = K.group([0, 0, 0], { p: g });
      K.cyl(0.66, 0.66, 0.1, chrome, [0, 2.08, 0], { p: g, shell: true });
      var rod = K.cyl(0.035, 0.035, 2.2, chrome, [0, 2.0, 0], { p: plg });
      K.ball(0.13, M.black(), [0, 3.12, 0], { p: plg });
      var mesh = K.group([0, 0.9, 0], { p: plg });
      K.cyl(0.6, 0.6, 0.04, M.metal('#9aa0a8', { own: true, transparent: true, opacity: 0.75 }), [0, 0, 0], { p: mesh });
      K.torus(0.6, 0.02, chrome, [0, 0, 0], { p: mesh, rx: Math.PI / 2 });
      for (var k = 0; k < 12; k++) K.rod([Math.cos(k * 0.52) * 0.08, 0.03, Math.sin(k * 0.52) * 0.08], [Math.cos(k * 0.52) * 0.58, 0.03, Math.sin(k * 0.52) * 0.58], 0.008, chrome, { p: mesh });
      K.label('金属滤网|Metal mesh', mesh, { from: 2 });
      /* coffee liquid inside (a simple cylinder that fills), crust on top, grounds at the bottom */
      var cof = K.cyl(0.59, 0.59, 1, M.gloss('#3a1d0d', { own: true, transparent: true, opacity: 0.9 }), [0, 0, 0], { p: g });
      var crust = K.cyl(0.58, 0.58, 0.14, CM.grounds, [0, 0, 0], { p: g });
      var sludge = K.cyl(0.58, 0.58, 0.12, CM.grounds, [0, 0.22, 0], { p: g });
      var floaters = K.particles(110, '#4a2a17', 0.07, function (i, v, S2) {
        if (S2.step < 1) return false;
        var sink = S2.step === 1 ? 0.15 * S2.f : S2.step === 2 ? 0.15 + S2.f * 0.5 : 0.65 + (S2.step === 3 ? S2.f * 0.2 : 0.2);
        var a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 1)) * 0.55, fall = clamp(sink + rnd(i + 2) * 0.4 - 0.2);
        var y = 1.75 - fall * 1.5 + Math.sin(S2.t + i) * 0.03;
        if (S2.step === 4) y = Math.min(y, mesh.position.y - 0.05);
        v.set(Math.cos(a) * r, y, Math.sin(a) * r).add(g.position);
      }, { o: 1 });
      var kt = C.kettle(K, [-1.75, 2.6, Z]); kt.g.scale.setScalar(0.85);
      var stream = C.pour(K), tgt = new T.Vector3(0.1, 1.9, Z);
      var cup = C.cup(K, [1.35, 0, Z + 0.9], 0.38, 0.62);
      K.label('粉盖|Crust', [0.5, 2.25, Z + 0.4], { from: 1, to: 1 });
      K.label('计时 4 分钟|Steep 4 minutes', [-0.2, 3.05, Z], { from: 1, to: 3 });
      C.micro(K, S, [-1.1, 2.0, Z + 0.7], 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 24); });
      var m = pressModel(4, S), cc = new T.Color();
      K.on(function () {
        m = pressModel(S.v, S);
        var fill = S.step === 0 ? clamp(S.f * 1.3) : 1;
        var top = 0.16 + 1.62 * fill;
        cof.scale.y = 1.62 * fill + 0.001; cof.position.y = 0.16 + cof.scale.y / 2; cof.visible = fill > 0.02;
        C.brewColor(cof.material.color, S.step === 0 ? 0.2 + S.f * 0.3 : clamp(0.45 + m.E / 40 + (S.step >= 2 ? 0.1 : 0)), m.E);
        crust.visible = S.step >= 1 && S.step < 4; crust.position.y = top - 0.03;
        crust.scale.y = S.step === 1 ? 1 : S.step === 2 ? 1 - S.f * 0.6 : 0.4;
        sludge.scale.y = S.step >= 2 ? 0.3 + (S.step === 4 ? 1.2 : S.f) : 0.2;
        var tilt = S.step === 0 && S.f < 0.78;
        kt.body.rotation.z += ((tilt ? -0.6 : 0) - kt.body.rotation.z) * Math.min(1, S.dt * 4);
        stream.set(kt.tip, tgt, tilt && kt.body.rotation.z < -0.45 ? 1 : 0, 0.03);
        /* plunger goes down in the last step, quicker with coarser coffee */
        var press = S.step === 4 ? H.ease(clamp(S.f * (0.9 + (m.g - 3) * 0.15))) : 0;
        mesh.position.y = 1.85 - press * 1.45;
        rod.position.y = mesh.position.y + 1.1;
        plg.children[1].position.y = mesh.position.y + 2.22;
        cup.fill(S.step === 4 ? clamp((S.f - 0.5) * 3) * 0.85 : 0, 0.004, S.t);
        cup.mat.color.copy(cof.material.color); cup.topMat.color.copy(cof.material.color).lerp(cc.set('#a9764a'), 0.25);
      });
    }
  });

  /* ================= COLD BREW ================= */
  function coldModel(hours, S) {
    var x = (S && S.x) || {}, ratio = x.ratio || 6, dose = 100, water = dose * ratio;
    var E = 21 * (1 - Math.exp(-hours / 8));
    var conc = C.tds(E, dose, water - 2 * dose);
    return { hours: hours, ratio: ratio, E: E, conc: conc, drink: conc / 2 };
  }
  H.item({
    id: 'cold-brew', room: 'brew', e: '🧊', n: '冷萃咖啡|Cold brew',
    what: '用冷水或室温水泡很粗的咖啡粉 12–24 小时，过滤后得到浓缩液，再加水、冰或奶喝。味道圆润、低酸、带巧克力和坚果味。|Very coarse coffee steeps in cold or room-temperature water for 12–24 hours. It is filtered into a concentrate, then diluted with water, ice or milk. It tastes smooth and low in acidity, with chocolate and nutty notes.',
    how: '冷水溶解得很慢，所以要用时间来代替热度。很多尖锐的酸和一些香气在低温下溶得少，所以冷萃喝起来比较柔和、不太酸，但香味也比较少。因为浸泡时间长，粉要很粗，过滤也比较容易。|Cold water dissolves things slowly, so time takes the place of heat. Many sharp acids and some aromas dissolve less in the cold, so cold brew tastes softer and less acidic, but also less fragrant. Because the steep is long, the grind is very coarse, which also makes filtering easier.',
    nums: [['比例（浓缩液）|Ratio (concentrate)', '1:5–1:8|1:5–1:8'], ['研磨|Grind', '很粗|Very coarse'], ['水|Water', '冷水或室温|Cold or room temperature'], ['时间|Time', '冰箱 12–24 小时|12–24 h in the fridge'], ['喝之前|To serve', '约 1:1 加水、冰或奶|Dilute about 1:1 with water, ice or milk']],
    gear: '大玻璃罐或法压壶、很粗的咖啡粉、过滤布或滤纸、冰箱|Large jar or French press, very coarse coffee, cloth or paper filter, fridge',
    method: ['100 g 很粗的咖啡粉放进罐子。|Put 100 g of very coarse coffee in a jar.', '加入 600 g 冷水（1:6），搅拌让所有粉湿透。|Add 600 g of cold water (1:6) and stir until all the coffee is wet.', '盖好，放进冰箱 12–24 小时。|Cover and put it in the fridge for 12–24 hours.', '用滤布或滤纸过滤，得到浓缩液，冷藏可放约一星期。|Filter through cloth or paper to get the concentrate. It keeps about a week in the fridge.', '喝的时候 1 份浓缩液加 1 份水或奶，加冰。|To serve, mix 1 part concentrate with 1 part water or milk, over ice.'],
    fixes: [['太淡|Too weak', '少加水稀释，或下次用 1:5。|Dilute less, or use 1:5 next time.'], ['苦、像木头|Bitter or woody', '缩短浸泡时间，或换比较新鲜的豆。|Steep for less time, or use fresher beans.'], ['很混浊|Cloudy', '用滤纸再过滤一次。|Filter again through paper.']],
    year: 1964, place: ['美国纽约州伊萨卡|Ithaca, New York, USA', 42.44, -76.5],
    hist: '在日本，京都很早就有用冰水一滴一滴做的冷滴咖啡；1964 年，美国化学系毕业生托德·辛普森（Todd Simpson）设计了一种家用冷萃系统，让冷萃在北美流行起来。|In Japan, Kyoto has long been known for slow ice-water drip coffee. In 1964 Todd Simpson, an American chemistry graduate, designed a home cold-brew system that made cold brew popular in North America.',
    facts: ['冷萃不是“冰咖啡”：冰咖啡通常是热咖啡倒在冰上。|Cold brew is not iced coffee: iced coffee is usually hot coffee poured over ice.', '冷萃浓缩液很浓，咖啡因也多，记得要稀释。|Cold brew concentrate is strong and high in caffeine, so dilute it.'],
    safety: '冷萃要放在冰箱里，做好的浓缩液约一星期内喝完；有怪味就倒掉。|Keep cold brew in the fridge and finish the concentrate within about a week; throw it away if it smells off.',
    quiz: [['冷萃为什么要泡这么久？|Why does cold brew steep so long?', ['冷水溶解得慢|Cold water dissolves slowly', '要等冰融化|To let ice melt', '让豆子发芽|To sprout the beans'], 0, '温度低，所以用时间补回来。|Low temperature is made up for with time.'], ['冷萃浓缩液通常怎样喝？|How is cold brew concentrate usually served?', ['直接喝|Straight', '约 1:1 加水、冰或奶|Diluted about 1:1 with water, ice or milk', '煮沸再喝|Boiled'], 1, '浓缩液很浓，要稀释。|The concentrate is strong and needs diluting.'], ['冷萃喝起来通常怎样？|How does cold brew usually taste?', ['很酸|Very sour', '柔和、低酸|Smooth, low acidity', '咸|Salty'], 1, '很多酸在低温下溶得少。|Many acids dissolve less in the cold.']],
    wiki: ['Cold brew coffee', '冷萃咖啡'], media: 'cold brew coffee jar',
    ctrl: { n: '浸泡时间|Steep time', min: 2, max: 30, step: 1, val: 16, unit: 'h' },
    more: [{ id: 'ratio', e: '⚖️', n: '水比例 1:|Water ratio 1:', min: 4, max: 10, step: 0.5, val: 6 }],
    out: function (v, S) { var m = coldModel(v, S); return [['萃取率|Extraction', C.pct(m.E)], ['浓缩液浓度|Concentrate TDS', C.pct(m.conc, 1)], ['1:1 稀释后|After 1:1', C.pct(m.drink, 2)], ['味道|Taste', m.E < 15 ? '淡、像茶|Thin, tea-like' : m.hours > 24 ? '开始变苦、像木头|Turning bitter, woody' : '圆润、低酸 ✓|Smooth, low acid ✓']]; },
    chain: ['粗粉 + 冷水|Coarse grounds + cold water', '慢慢浸泡|Slow steep', '过滤|Filter', '稀释|Dilute'],
    view: { cam: [3.2, 2.9, 6.6], at: [0, 1.5, 0.3] }, powerAt: 1,
    steps: [
      { c: '100 g 很粗的咖啡粉加 600 g 冷水，搅拌到全部湿透。|Mix 100 g of very coarse coffee with 600 g of cold water until it is all wet.', chain: 0, d: 6 },
      { c: '盖上放进冰箱。时钟转了一圈又一圈：12–24 小时，咖啡才慢慢变深。|Lid on, into the fridge. The clock goes round and round: 12–24 hours before the coffee slowly darkens.', chain: 1, d: 8 },
      { c: 'X 光：冷水里的分子动得慢（蓝色），所以溶解要很长时间。|X-ray: molecules in cold water move slowly (blue), so dissolving takes a long time.', chain: 1, xray: true, d: 7 },
      { c: '用滤纸或滤布过滤，粉留在上面，深色的浓缩液滴进瓶子。|Filter through paper or cloth: the grounds stay behind and dark concentrate drips into the bottle.', chain: 2, cam: [2.4, 2.6, 5.4], at: [0.6, 1.4, 0.3], d: 7 },
      { c: '倒在冰上，1 份浓缩液加 1 份水或奶。|Pour over ice: 1 part concentrate to 1 part water or milk.', chain: 3, cam: [2.0, 2.1, 4.4], at: [1.1, 0.75, 1.2], d: 8 }
    ],
    sound: 'drip', loud: function (S) { return S.step === 3 ? 0.7 : S.step === 0 ? 0.4 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#dcd6cc', tile: '#eaf1f5' });
      var Z = 0.3;
      /* the jar */
      var jar = K.group([-0.55, 0, Z]);
      K.lathe([[0.001, 0.02], [0.62, 0.02], [0.68, 0.12], [0.68, 1.9], [0.55, 2.05], [0.55, 2.15]], M.glass('#eef9ff', 0.2), null, { p: jar });
      var lid = K.cyl(0.58, 0.58, 0.16, M.metal('#b8bcc2'), [0, 2.2, 0], { p: jar });
      var brew = K.cyl(0.64, 0.64, 1, M.gloss('#3a1d0d', { own: true, transparent: true, opacity: 0.88 }), [0, 0.5, 0], { p: jar });
      var grounds = K.cyl(0.64, 0.64, 0.4, CM.grounds, [0, 0.25, 0], { p: jar });
      K.particles(90, '#4a2a17', 0.07, function (i, v, S2) { if (S2.step > 2) return false; var a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 1)) * 0.6; v.set(Math.cos(a) * r - 0.55, 0.5 + rnd(i + 2) * 1.2 * (S2.step === 0 ? S2.f : 1) + Math.sin(S2.t * 0.3 + i) * 0.03, Math.sin(a) * r + Z); }, { o: 1 });
      /* fridge clock */
      var clockG = K.group([-0.55, 2.95, Z]);
      K.cyl(0.42, 0.42, 0.08, M.white(), [0, 0, 0], { p: clockG, rx: Math.PI / 2 });
      K.torus(0.42, 0.03, M.plastic('#3d7fd6'), [0, 0, 0.04], { p: clockG });
      for (var h = 0; h < 12; h++) K.box(0.02, 0.07, 0.01, M.black(), [Math.sin(h * 0.5236) * 0.33, Math.cos(h * 0.5236) * 0.33, 0.05], { p: clockG, rz: -h * 0.5236 });
      var hh = K.group([0, 0, 0.06], { p: clockG }), mh = K.group([0, 0, 0.07], { p: clockG });
      K.box(0.035, 0.2, 0.01, M.black(), [0, 0.09, 0], { p: hh });
      K.box(0.025, 0.3, 0.01, M.plastic('#d33'), [0, 0.14, 0], { p: mh });
      var hourTxt = K.screen(0.6, 0.18, function (x, W, Hh) { x.fillStyle = '#f7fbff'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#1d3b6b'; x.font = '700 ' + Hh * 0.7 + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(Math.round(hoursNow) + ' h', W / 2, Hh / 2); }, [0, -0.58, 0.02], { p: clockG });
      K.label('冰箱里 12–24 小时|12–24 h in the fridge', [-0.55, 3.55, Z], { from: 1, to: 2 });
      /* cold molecules in X-ray */
      K.particles(50, '#4ab3ff', 0.09, function (i, v, S2) { if (!S2.xray) return false; var a = rnd(i) * 6.28 + S2.t * 0.15 * (rnd(i + 3) - 0.5), r = Math.sqrt(rnd(i + 1)) * 0.6; v.set(Math.cos(a) * r - 0.55, 0.3 + rnd(i + 2) * 1.5 + Math.sin(S2.t * 0.5 + i) * 0.05, Math.sin(a) * r + Z); }, { tex: 'spark', o: 1 });
      K.label('冷水分子动得慢|Cold molecules move slowly', [-0.55, 1.2, Z + 0.7], { xray: true });
      /* filter stage: funnel with paper over a bottle */
      var filt = K.group([1.0, 0, Z]);
      var bottle = K.group([0, 0, 0], { p: filt });
      K.lathe([[0.001, 0.02], [0.4, 0.02], [0.42, 0.1], [0.42, 1.0], [0.2, 1.25], [0.14, 1.45]], M.glass('#f2fbff', 0.22), null, { p: bottle });
      var conc = K.cyl(0.39, 0.39, 1, M.gloss('#24120a', { own: true }), [0, 0.5, 0], { p: bottle });
      K.lathe([[0.08, 1.45], [0.14, 1.5], [0.6, 2.0], [0.63, 2.02]], M.plastic('#e8e1d8'), null, { p: filt });
      K.lathe([[0.07, 1.52], [0.56, 2.0]], CM.paper, null, { p: filt });
      var fbed = C.bed(K, [0, 1.75, 0], 0.15, 0.45, 0.25, { p: filt });
      K.particles(10, '#24120a', 0.07, function (i, v, S2) { if (S2.step !== 3) return false; var u = H.frac(S2.t * 1.3 + rnd(i)); v.set(1.0, 1.45 - u * (1.4 - concLevel), Z); }, { tex: 'drop', o: 1 });
      /* a glass of iced cold brew */
      var glass = C.cup(K, [1.25, 0, Z + 1.15], 0.38, 1.0, { glass: true, saucer: false }); var glassG = glass.g;
      var ice = K.group([1.25, 0, Z + 1.15]);
      var iceM = M.glass('#ffffff', 0.55);
      for (var c = 0; c < 4; c++) K.box(0.22, 0.2, 0.22, iceM, [Math.cos(c * 1.7) * 0.12, 0.3 + c * 0.17, Math.sin(c * 1.7) * 0.12], { p: ice, r: 0.04, ry: c, rx: c * 0.6 });
      var milk = K.particles(40, '#f7efe2', 0.1, function (i, v, S2) { if (S2.step !== 4 || S2.f < 0.5) return false; var a = rnd(i) * 6.28 + S2.t, r = rnd(i + 1) * 0.3; v.set(1.25 + Math.cos(a) * r, 0.25 + rnd(i + 2) * 0.6 * clamp((S2.f - 0.5) * 3), Z + 1.15 + Math.sin(a) * r); }, { o: 0.9 });
      K.label('浓缩液|Concentrate', [1.0, 1.0, Z + 0.45], { from: 3 });
      K.label('1:1 加水或奶|Add water or milk 1:1', [1.25, 1.25, Z + 1.5], { from: 4 });
      var m = coldModel(16, S), hoursNow = 0, concLevel = 0;
      K.on(function () {
        m = coldModel(S.v, S);
        hoursNow = S.step < 1 ? 0 : S.step === 1 ? S.f * m.hours : m.hours;
        hh.rotation.z = -hoursNow / 12 * Math.PI * 2; mh.rotation.z = -hoursNow * Math.PI * 2;
        var fill = S.step === 0 ? clamp(S.f * 1.4) : S.step >= 3 ? clamp(1 - (S.step === 3 ? S.f : 1)) : 1;
        brew.scale.y = 1.7 * fill + 0.001; brew.position.y = 0.04 + brew.scale.y / 2; brew.visible = fill > 0.02;
        var dark = S.step < 1 ? 0.05 : S.step === 1 ? coldModel(hoursNow, S).E / 21 : m.E / 21;
        C.brewColor(brew.material.color, clamp(dark * (6 / m.ratio) * 0.95), null);
        if (dark < 0.15) brew.material.color.lerp(new T.Color('#bfe3f5'), 0.6 * (1 - dark / 0.15));
        grounds.visible = S.step < 3; grounds.scale.y = 1 + (S.step >= 1 ? 0.5 : 0);
        lid.visible = S.step >= 1 && S.step < 3;
        concLevel = S.step === 3 ? S.f * 0.85 : S.step > 3 ? 0.85 : 0;
        conc.scale.y = concLevel + 0.001; conc.position.y = 0.05 + conc.scale.y / 2; conc.visible = concLevel > 0.02;
        C.brewColor(conc.material.color, clamp(m.conc / 5), null);
        fbed.visible = S.step >= 3; filt.visible = S.step === 3; jar.visible = S.step < 3;
        var gl = S.step === 4 ? clamp(S.f * 2) * 0.45 + clamp((S.f - 0.5) * 2) * 0.4 : 0;
        glass.fill(gl, 0.003, S.t);
        C.brewColor(glass.mat.color, clamp(m.drink / 2.2) * (S.f > 0.5 ? 0.7 : 1), null); glass.topMat.color.copy(glass.mat.color);
        ice.visible = glassG.visible = S.step === 4;
      });
    }
  });
})();
