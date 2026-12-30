/* Bean to grounds: from cherry to roasted bean, and grinding */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  var ROAST = [
    ['浅烘|Light', '#b7834e', 205, 12, '花香、果酸、像茶|Floral, fruity, tea-like', '手冲|Pour-over'],
    ['中浅烘|Medium-light', '#9a6337', 212, 13, '水果、焦糖、明亮|Fruit, caramel, bright', '手冲、爱乐压|Pour-over, AeroPress'],
    ['中烘|Medium', '#7a4a28', 220, 15, '焦糖、坚果、平衡|Caramel, nuts, balanced', '滴滤、法压、意式|Drip, French press, espresso'],
    ['中深烘|Medium-dark', '#56321b', 228, 17, '巧克力、厚、微苦|Chocolate, heavy, a little bitter', '意式、摩卡壶|Espresso, moka pot'],
    ['深烘|Dark', '#2e1a0e', 238, 19, '烟熏、苦、油亮|Smoky, bitter, oily', '南洋咖啡、越南咖啡|Kopi, Vietnamese coffee']
  ];
  H.item({
    id: 'bean', room: 'bean', e: '🫘', n: '咖啡豆：从果实到烘焙|The coffee bean: cherry to roast',
    what: '咖啡豆其实是咖啡树果实（咖啡樱桃）里的种子。每颗果实通常有两颗平面相对的种子。种子取出、晒干后是绿色的“生豆”，烘焙后才变成棕色、有香味的咖啡豆。|A coffee bean is really the seed inside the fruit of the coffee tree, the coffee cherry. Each cherry usually holds two seeds lying flat side to flat side. Taken out and dried, they are green "green coffee"; only roasting turns them brown and fragrant.',
    how: '果实成熟变红后采摘。处理法决定果肉怎样去掉：水洗法先去果肉再发酵洗净，味道干净明亮；日晒法整颗晒干，带更多水果甜味；蜜处理留一部分黏膜晒，介于两者之间。烘焙时豆子在热的转鼓里翻滚：水分蒸发，糖和氨基酸发生美拉德反应和焦糖化，产生几百种香味物质；约 196 °C 时豆子“一爆”裂开，深烘会到“二爆”。烘得越深，酸越少、苦和烟熏越多，豆子变大变轻。|Cherries are picked when ripe and red. The process decides how the fruit is removed: washed coffee is pulped, fermented and washed, giving a clean, bright cup; natural coffee dries whole in the fruit, giving more fruity sweetness; honey process dries with some of the sticky layer left, in between. In the roaster the beans tumble in a hot drum: water boils off, and sugars and amino acids react (Maillard reactions and caramelisation) to form hundreds of aroma compounds. Around 196 °C the beans crack ("first crack"); dark roasts go on to a second crack. The darker the roast, the less acidity and the more bitterness and smoke, and the beans grow bigger and lighter.',
    nums: [['阿拉比卡|Arabica', '约占全球六成，香、酸、复杂|about 60 % of the world\'s coffee: aromatic, bright, complex'], ['罗布斯塔|Robusta', '更苦、更浓，咖啡因约两倍|more bitter and strong, about twice the caffeine'], ['一爆|First crack', '约 196 °C|about 196 °C'], ['烘焙失重|Weight lost', '约 12–20 %|about 12–20 %'], ['最好喝的时间|Best to brew', '烘焙后约 1–4 周|about 1–4 weeks after roasting']],
    method: ['采摘成熟、红色的咖啡果。|Pick ripe red coffee cherries.', '处理：水洗、日晒或蜜处理，把种子取出并干燥到含水约 10–12 %。|Process them (washed, natural or honey) and dry the seeds to about 10–12 % moisture.', '去掉羊皮纸层，得到绿色生豆，按大小和瑕疵分级。|Hull off the parchment to get green beans, then sort them by size and defects.', '在转鼓里烘焙 10–15 分钟，听一爆，按想要的深度出锅，马上冷却。|Roast in a drum for 10–15 minutes, listen for first crack, drop at the colour you want and cool quickly.', '烘好后放几天排气，密封避光保存，喝前才磨。|Rest the beans a few days to release gas, store them sealed and dark, and grind just before brewing.'],
    year: 850, place: ['埃塞俄比亚卡法|Kaffa, Ethiopia', 7.25, 36.23],
    hist: '传说埃塞俄比亚的牧羊人卡尔迪发现山羊吃了红色果子后蹦蹦跳跳。这只是传说，但咖啡树确实原产埃塞俄比亚。15 世纪也门的苏菲派修士开始烘焙和煮咖啡，之后传到全世界。|Legend says the Ethiopian goatherd Kaldi noticed his goats dancing after eating red berries. It is only a story, but the coffee tree does come from Ethiopia. Sufi monks in Yemen were roasting and brewing coffee in the 15th century, and from there it spread around the world.',
    facts: ['大约 5–10 % 的咖啡果里只有一颗圆形的种子，叫“圆豆”。|About 5–10 % of cherries hold a single round seed, called a peaberry.', '生豆可以放一年左右，烘好的豆子几星期就会变得不新鲜。|Green coffee keeps about a year, but roasted beans go stale in weeks.', '马来西亚种植的利比里卡豆，豆子又大又不对称。|Liberica, grown in Malaysia, has large, lopsided beans.'],
    safety: '烘豆机和豆子非常烫，烘焙会产生烟，要通风。在家用平底锅炒豆要有大人看着。|Roasters and beans are extremely hot, and roasting makes smoke, so ventilate. Pan-roasting at home needs an adult watching.',
    quiz: [['咖啡豆其实是什么？|What is a coffee bean really?', ['咖啡樱桃里的种子|The seed inside a coffee cherry', '一种豆类植物|A kind of legume', '树根|A tree root'], 0, '每颗果实通常有两颗种子。|Each cherry usually holds two seeds.'], ['“一爆”大约在多少度？|At about what temperature is first crack?', ['约 100 °C|about 100 °C', '约 196 °C|about 196 °C', '约 400 °C|about 400 °C'], 1, '豆子里的水蒸气和气体让豆子裂开。|Steam and gas inside make the beans crack.'], ['烘得越深会怎样？|What happens with a darker roast?', ['更酸|More acidic', '更苦、烟熏，酸变少|More bitter and smoky, less acidity', '变绿|It turns green'], 1, '酸被分解，焦糖和苦味增加。|Acids break down while roasty, bitter flavours grow.']],
    wiki: ['Coffee bean', '咖啡豆'], media: 'coffee cherries roasting',
    ctrl: { n: '烘焙深度|Roast level', min: 0, max: 4, step: 1, val: 2, names: ROAST.map(function (r) { return r[0]; }) },
    out: function (v) { var r = ROAST[v]; return [['出锅温度|Drop temperature', '约 ' + r[2] + ' °C|about ' + r[2] + ' °C'], ['失重|Weight lost', '约 ' + r[3] + ' %|about ' + r[3] + ' %'], ['味道|Flavour', r[4]], ['适合|Suits', r[5]]]; },
    chain: ['咖啡果|Cherry', '种子|Seeds', '晒干|Drying', '烘焙|Roasting', '咖啡豆|Roasted beans'],
    view: { cam: [3.0, 2.9, 6.6], at: [0, 1.5, 0.2] }, powerAt: 3,
    steps: [
      { c: '咖啡树的果实叫咖啡樱桃，成熟时从绿变黄再变红，要一颗颗挑熟的摘。|The coffee tree\'s fruit is the coffee cherry. It ripens from green to yellow to red, and ripe ones are picked one by one.', chain: 0, cam: [-1.0, 2.5, 3.6], at: [-1.3, 2.15, -0.2], d: 6 },
      { c: 'X 光看一颗果实：红色果皮、甜的果肉、黏膜、羊皮纸层，里面两颗平面相对的种子。|X-ray of one cherry: red skin, sweet pulp, sticky mucilage, parchment, and two seeds facing flat side to flat side.', chain: 1, xray: true, cam: [0.6, 2.0, 3.6], at: [0.1, 1.6, 0.8], d: 7 },
      { c: '处理后种子在高架床上晒干，去壳后就是绿色的生豆。|After processing, the seeds dry on raised beds; hulled, they become green coffee.', chain: 2, cam: [2.4, 2.0, 4.2], at: [1.2, 0.6, 1.0], d: 6 },
      { c: '烘焙：豆子在热的转鼓里翻滚，从绿到黄到棕。约 196 °C “一爆”；深烘还会“二爆”。|Roasting: beans tumble in a hot drum, going green to yellow to brown. First crack comes at about 196 °C; dark roasts reach a second crack.', chain: 3, xray: true, cam: [1.6, 2.6, 4.6], at: [0.3, 1.5, -0.4], d: 8 },
      { c: '烘好的豆子变大、变轻，颜色和香味由烘焙深度决定，用滑块比较。|Roasted beans are bigger and lighter; their colour and flavour depend on the roast level. Compare with the slider.', chain: 4, cam: [1.4, 2.0, 3.6], at: [0.6, 0.5, 1.2], d: 8 }
    ],
    sound: 'heat', loud: function (S) { return S.step === 3 ? 0.8 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('outdoor', { ground: '#b9a27e', paint: '#f2e6d0' });
      /* a coffee branch with leaves and cherries */
      var br = K.group([-1.3, 2.3, -0.2]);
      K.tube([[-1.2, 0.5, 0], [-0.6, 0.25, 0.05], [0, 0, 0], [0.6, -0.2, 0.1], [1.0, -0.4, 0.15]], 0.05, M.wood('#6e4b2a'), { p: br, seg: 40 });
      var leafM = M.gloss('#2f6b34', { own: true });
      for (var l = 0; l < 7; l++) { var lx = -1.0 + l * 0.32, lg = K.group([lx, 0.36 - l * 0.13, 0], { p: br }); lg.rotation.set(0.3 * (l % 2 ? 1 : -1), l, l % 2 ? 0.6 : -0.6); K.ball(0.22, leafM, [0.25, 0, 0], { p: lg, s: [1.4, 0.12, 0.55] }); }
      var cherryCols = ['#c0262b', '#d8342e', '#e9a23b', '#7ba64a', '#b51f2b'];
      for (var c = 0; c < 12; c++) { var t = c / 11, x = -0.9 + t * 1.75; K.ball(0.1, M.gloss(cherryCols[c % 5]), [x + (rnd(c) - 0.5) * 0.08, 0.3 - t * 0.6 - 0.12 + (rnd(c + 1) - 0.5) * 0.1, (rnd(c + 2) - 0.5) * 0.18], { p: br, s: [1, 1.15, 1] }); }
      K.label('咖啡樱桃|Coffee cherries', [-1.3, 1.85, 0.3], { to: 1 });
      /* the big cut-away cherry */
      var ch = K.group([0.1, 1.6, 0.8]);
      K.ball(0.62, M.gloss('#c0262b'), [0, 0, 0], { p: ch, s: [1, 1.1, 0.95], shell: true });
      var pulp = K.ball(0.55, M.matte('#f0c27a', { own: true, transparent: true, opacity: 0.55 }), [0, 0, 0], { p: ch, s: [1, 1.1, 0.95] });
      var seeds = K.group(null, { p: ch });
      var parch = M.matte('#efe2c2');
      [-1, 1].forEach(function (s) {
        var sg = K.group([s * 0.17, 0, 0], { p: seeds });
        K.ball(0.27, parch, [0, 0, 0], { p: sg, s: [0.62, 1.15, 0.85] });
        C.bean(K, M.matte('#9db07a'), [s * 0.01, 0, 0], 0.32, [0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2], { p: sg });
      });
      K.onlyXray(pulp); K.onlyXray(seeds);
      K.label('果皮|Skin', [0.75, 2.1, 0.9], { xray: true, from: 1, to: 1 });
      K.label('果肉|Pulp', [0.65, 1.2, 1.1], { xray: true, from: 1, to: 1 });
      K.label('两颗种子|Two seeds', [0.1, 1.6, 1.4], { xray: true, from: 1, to: 1 });
      /* raised drying bed with green beans */
      var bed = K.group([1.2, 0, 1.0]);
      [-0.6, 0.6].forEach(function (x) { [-0.35, 0.35].forEach(function (z) { K.cyl(0.03, 0.03, 0.5, M.wood('#7a5532'), [x, 0.25, z], { p: bed }); }); });
      K.box(1.4, 0.04, 0.9, M.fabric('#4b5a3a'), [0, 0.5, 0], { p: bed, r: 0.01 });
      var gm = M.matte('#a7b27f');
      for (var g = 0; g < 26; g++) C.bean(K, gm, [-0.6 + rnd(g) * 1.2, 0.55, -0.35 + rnd(g + 1) * 0.7], 0.05, [0, rnd(g + 2) * 6, 0], { p: bed });
      K.label('晒干的生豆|Drying green beans', [1.2, 0.85, 1.0], { from: 2, to: 2 });
      /* the drum roaster */
      var ro = K.group([0.6, 0, -0.7]);
      K.box(1.4, 0.9, 1.0, M.gloss('#2c3e50'), [0, 0.45, 0], { p: ro, r: 0.06 });
      var drum = K.group([0, 1.4, 0], { p: ro });
      K.cyl(0.55, 0.55, 1.0, M.steel(), [0, 0, 0], { p: drum, rx: Math.PI / 2, shell: true });
      K.cyl(0.58, 0.58, 0.06, M.black(), [0, 0, 0.52], { p: ro, rx: Math.PI / 2 });
      K.ball(0.2, M.glass('#ffe7b8', 0.45), [0, 1.4, 0.56], { p: ro, s: [1, 1, 0.4] });
      K.lathe([[0.42, 0], [0.42, 0.4], [0.2, 0.7]], M.steel(), [0, 1.85, -0.1], { p: ro });
      var flame = []; for (var f = 0; f < 6; f++) flame.push(K.glow([-0.4 + f * 0.16, 0.85, -0.7], '#ff7a1a', 0.3));
      var drumBeans = [], rb = [];
      for (var b = 0; b < 30; b++) { var bm = M.plastic('#9db07a', { own: true }); rb.push(bm); drumBeans.push(C.bean(K, bm, [0, 0, 0], 0.06, [rnd(b) * 3, rnd(b + 1) * 3, 0], { p: drum })); }
      var probe = K.screen(0.6, 0.24, function (x, W, Hh) { x.fillStyle = '#111'; x.fillRect(0, 0, W, Hh); x.fillStyle = roastT > 196 ? '#ffb347' : '#7dffb0'; x.font = '700 ' + Hh * 0.6 + 'px ui-monospace,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(Math.round(roastT) + ' °C', W / 2, Hh / 2); }, [0.45, 0.65, 0.51], { p: ro });
      K.label('转鼓烘豆机|Drum roaster', [0.6, 2.4, -0.7], { from: 3, to: 3 });
      K.label('一爆 约 196 °C|First crack, about 196 °C', [-0.3, 1.0, -0.1], { from: 3, to: 3 });
      var cracks = K.particles(20, '#fff1c9', 0.12, function (i, v, S2) { if (S2.step !== 3 || roastT < 196) return false; var u = H.frac(S2.t * 1.5 + rnd(i)); if (u > 0.3) return false; v.set(0.6 + (rnd(i + 1) - 0.5) * 0.8, 1.4 + (rnd(i + 2) - 0.5) * 0.6, -0.7 + 0.6); }, { tex: 'spark', o: 1, add: true });
      K.steam([0.6, 2.6, -0.8], function (S2) { return S2.step === 3 ? 0.4 + S.v * 0.12 : 0; }, { color: '#c9c3ba', h: 1.0 });
      /* a tray of the finished beans */
      var tray = K.group([0.7, 0, 1.3]);
      K.cyl(0.62, 0.55, 0.08, M.wood('#a77b50'), [0, 0.04, 0], { p: tray });
      var finM = M.plastic('#7a4a28', { own: true }), fin = [];
      for (var k = 0; k < 24; k++) fin.push(C.bean(K, finM, [Math.cos(k * 2.4) * 0.45 * Math.sqrt((k + 1) / 24), 0.13, Math.sin(k * 2.4) * 0.45 * Math.sqrt((k + 1) / 24)], 0.08, [rnd(k) * 0.4, rnd(k + 1) * 6, 0], { p: tray }));
      var greenRef = C.bean(K, M.matte('#a7b27f'), [1.55, 0.12, 1.5], 0.06, [0, 0.4, 0]);
      K.label('生豆|Green', [1.6, 0.4, 1.55], { from: 4 });
      K.label('烘好的豆|Roasted', [0.7, 0.5, 1.3], { from: 4 });
      var roastT = 25, cc = new T.Color(), green = new T.Color('#9db07a'), yel = new T.Color('#d9b86b');
      K.on(function () {
        var r = ROAST[S.v];
        var u = S.step === 3 ? S.f : S.step > 3 ? 1 : 0;
        roastT = 25 + (r[2] - 25) * Math.min(1, u * 1.1);
        drum.rotation.z += S.dt * (S.step === 3 ? 2.2 : 0);
        flame.forEach(function (fl, j) { fl.material.opacity = S.step === 3 ? 0.6 + 0.3 * Math.sin(S.t * 18 + j) : 0; });
        /* bean colour along the roast: green -> yellow -> brown -> target */
        cc.copy(green);
        if (u > 0) cc.lerp(yel, clamp(u * 3));
        if (u > 0.33) cc.lerp(new T.Color(r[1]), clamp((u - 0.33) * 1.6));
        drumBeans.forEach(function (bb, j) { var a = -drum.rotation.z + j * 0.21 + Math.sin(S.t * 3 + j) * 0.2, rr = 0.25 + rnd(j) * 0.22; bb.position.set(Math.cos(a) * rr * 0.4, -0.25 - Math.abs(Math.sin(a)) * 0.2 + rnd(j + 4) * 0.1, (rnd(j + 6) - 0.5) * 0.8); rb[j].color.copy(cc); bb.scale.setScalar(0.06 * (1 + u * (0.2 + S.v * 0.06))); });
        finM.color.set(r[1]); finM.clearcoat = S.v >= 3 ? 0.9 : 0.2; finM.roughness = S.v >= 3 ? 0.2 : 0.5;
        fin.forEach(function (bb) { bb.scale.setScalar(0.08 * (1 + 0.2 + S.v * 0.06)); });
        ch.visible = S.step === 1; bed.visible = S.step >= 2; ro.visible = S.step >= 3; tray.visible = greenRef.visible = S.step >= 4;
      });
    }
  });

  /* ================= GRINDING ================= */
  var SIZE = [
    ['粉末|Powder', 150, '土耳其咖啡|Turkish coffee', '面粉|Flour'],
    ['极细|Extra fine', 250, '意式浓缩|Espresso', '细砂糖|Caster sugar'],
    ['细|Fine', 350, '摩卡壶、南洋咖啡|Moka pot, kopi', '细盐|Table salt'],
    ['中细|Medium-fine', 550, '手冲（V60）、爱乐压|Pour-over (V60), AeroPress', '细海盐|Fine sea salt'],
    ['中|Medium', 700, '滴滤咖啡机|Drip machine', '沙子|Sand'],
    ['中粗|Medium-coarse', 850, '厚滤纸手冲、越南滴漏|Thick-filter pour-over, phin', '粗沙|Coarse sand'],
    ['粗|Coarse', 1000, '法压壶|French press', '粗海盐|Coarse sea salt'],
    ['很粗|Very coarse', 1300, '冷萃|Cold brew', '胡椒碎|Cracked pepper']
  ];
  H.item({
    id: 'grind', room: 'bean', e: '⚙️', n: '研磨：粗细决定一切|Grinding: size decides everything',
    what: '磨豆机把烘好的豆子切碎成粉。粉的粗细决定水碰到多少咖啡表面、流得多快，所以每种冲法都需要不同的研磨度。|A grinder breaks roasted beans into grounds. The grind size decides how much coffee surface the water touches and how fast it flows, so every brew method needs its own grind.',
    how: '平刀或锥刀磨豆机用两片有齿的金属刀盘，把豆子一点点压碎、切碎；两片刀盘的距离决定粉的大小。磨得越细，表面积越大，溶得越快，水也越难流过，所以浓缩用很细的粉、几十秒；冷萃用很粗的粉、十几个小时。刀片式磨豆机像搅拌机一样乱打，粗细不均匀，冲出来同时又苦又酸。磨好的粉几分钟内香味就开始跑掉，所以最好喝前才磨。|Burr grinders, flat or conical, crush and cut beans between two toothed metal burrs; the gap between them sets the particle size. The finer the grind, the more surface there is, the faster it dissolves and the harder water flows through, so espresso uses very fine coffee for seconds while cold brew uses very coarse coffee for many hours. Blade grinders chop like a blender, giving uneven sizes that taste bitter and sour at once. Ground coffee starts losing aroma within minutes, so grind just before brewing.',
    nums: [['浓缩|Espresso', '约 200–300 µm|about 200–300 µm'], ['手冲|Pour-over', '约 500–700 µm|about 500–700 µm'], ['法压|French press', '约 900–1100 µm|about 900–1100 µm'], ['刀盘|Burrs', '锥刀或平刀|Conical or flat']],
    method: ['先确定用什么方法冲，再选研磨度（看滑块的“适合”）。|Choose the brew method first, then the grind (see "suits" on the slider).', '称好豆子再磨，磨多少用多少。|Weigh the beans before grinding, and grind only what you need.', '先试一杯，酸就磨细一点，苦就磨粗一点。|Brew a cup: if sour, go finer; if bitter, go coarser.', '定期用刷子清理刀盘里的旧粉和油。|Brush old grounds and oils out of the burrs regularly.'],
    year: 1842, place: ['法国|France', 48.85, 2.35],
    hist: '最早人们用石臼把咖啡捣碎。土耳其和中东很早就有铜制的手摇磨豆器；十九世纪欧洲出现了带可调刀盘的家用手摇磨豆机，二十世纪又有了电动锥刀和平刀磨豆机。|People first pounded coffee in mortars. Brass hand mills were used early in Turkey and the Middle East; in the 1800s Europe had home hand grinders with adjustable burrs, and electric conical and flat burr grinders followed in the 1900s.',
    facts: ['一颗豆子大约可以磨成几千到几万粒粉，粗细由刀盘距离决定。|One bean breaks into thousands to tens of thousands of particles, sized by the burr gap.', '“细粉”是很小的碎屑，太多会让咖啡变苦、手冲滴得很慢。|"Fines" are tiny crumbs; too many make coffee bitter and pour-over slow.'],
    safety: '磨豆机的刀盘很利，清理前一定要拔掉电源，手指不要伸进去。|Burrs are sharp: unplug before cleaning and never put fingers inside.',
    quiz: [['为什么浓缩要用很细的粉？|Why does espresso need very fine coffee?', ['只有几十秒，要大表面积快速萃取|It has only seconds, so it needs lots of surface to extract fast', '为了好看|For looks', '粗粉会爆炸|Coarse grounds explode'], 0, '细粉表面积大，也让水流慢下来。|Fine grounds have more surface and slow the water.'], ['冷萃应该用什么粗细？|What grind suits cold brew?', ['粉末|Powder', '很粗|Very coarse', '极细|Extra fine'], 1, '泡十几个小时，粗粉才不会太苦，也好过滤。|It steeps for hours, so coarse grounds avoid bitterness and filter easily.'], ['刀片磨豆机的问题是什么？|What is the problem with blade grinders?', ['太安静|Too quiet', '粗细不均匀|Uneven particle sizes', '会把豆子变绿|They turn beans green'], 1, '大颗萃取不足、小颗过度，同时酸又苦。|Big bits under-extract, small bits over-extract, so it\'s sour and bitter at once.']],
    wiki: ['Coffee grinder', '磨豆機'], media: 'coffee grinder burrs',
    ctrl: { n: '研磨度|Grind setting', min: 0, max: 7, step: 1, val: 3, names: SIZE.map(function (s) { return s[0]; }) },
    out: function (v) { var s = SIZE[v]; return [['颗粒大小|Particle size', '约 ' + s[1] + ' µm|about ' + s[1] + ' µm'], ['像|Looks like', s[3]], ['适合|Suits', s[2]], ['表面积（比较）|Surface (relative)', (1000 / s[1]).toFixed(1) + '×']]; },
    chain: ['豆子|Beans', '刀盘|Burrs', '间距|Gap', '粉的大小|Particle size', '配对冲法|Match the method'],
    view: { cam: [2.2, 2.4, 4.8], at: [0, 1.25, 0] }, powerAt: 1,
    steps: [
      { c: '烘好的豆子放进上面的豆仓。|Roasted beans go into the hopper on top.', chain: 0, d: 5 },
      { c: 'X 光：马达带动下面的锥形刀盘转，豆子被压碎、切成小粒，从外圈掉出来。|X-ray: the motor turns the conical burr, which crushes and cuts the beans; the grounds fall out around the edge.', chain: 1, xray: true, cam: [1.5, 2.6, 3.6], at: [0, 1.9, 0.3], d: 7 },
      { c: '转动调节环会改变两片刀盘的距离：越近越细，越远越粗。|Turning the adjustment ring changes the gap between the burrs: closer is finer, wider is coarser.', chain: 2, xray: true, cam: [1.2, 2.2, 3.0], at: [0, 1.8, 0.3], d: 7 },
      { c: '同样的豆子，不同粗细：从像面粉的粉末到像胡椒碎的粗粒。|The same beans at different sizes: from flour-like powder to cracked-pepper chunks.', chain: 3, cam: [0, 2.6, 4.4], at: [0, 0.3, 1.35], d: 7 },
      { c: '每种冲法有它的研磨度：时间越短用越细，时间越长用越粗。|Each method has its grind: the shorter the brew, the finer; the longer, the coarser.', chain: 4, cam: [0.2, 3.0, 6.0], at: [0, 0.7, 0.9], d: 8 }
    ],
    sound: 'grind', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.9 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#ddd5c9', tile: '#efe9df' });
      var Z = -0.3, gr = K.group([0, 0, Z]);
      /* body */
      K.box(1.0, 1.4, 1.0, M.gloss('#2d2f33'), [0, 0.7, 0], { p: gr, r: 0.12, shell: true });
      K.box(1.1, 0.12, 1.1, M.black(), [0, 0.06, 0], { p: gr, r: 0.04 });
      var ring = K.group([0, 1.55, 0], { p: gr });
      K.cyl(0.5, 0.5, 0.2, M.metal('#b0b5bc'), [0, 0, 0], { p: ring, seg: 36, shell: true });
      for (var t = 0; t < 24; t++) K.box(0.02, 0.06, 0.04, M.black(), [Math.cos(t * 0.2618) * 0.5, 0.0, Math.sin(t * 0.2618) * 0.5], { p: ring, ry: -t * 0.2618 });
      K.lathe([[0.25, 1.65], [0.32, 1.8], [0.55, 2.4], [0.57, 2.45]], M.glass('#e9e2d6', 0.3), null, { p: gr });
      K.cyl(0.58, 0.58, 0.05, M.black(), [0, 2.47, 0], { p: gr });
      var bm = CM.bean(3), hop = [];
      for (var b = 0; b < 30; b++) hop.push(C.bean(K, bm, [Math.cos(b * 2.4) * 0.3 * Math.sqrt((b + 1) / 30), 1.85 + (b % 5) * 0.07, Math.sin(b * 2.4) * 0.3 * Math.sqrt((b + 1) / 30)], 0.07, [rnd(b) * 3, rnd(b + 1) * 6, rnd(b + 2) * 3], { p: gr }));
      K.label('豆仓|Hopper', [0.75, 2.3, Z], { to: 1 });
      K.label('调节环|Adjustment ring', [0.85, 1.55, Z + 0.3], { from: 1 });
      /* conical burrs (inside) */
      var outer = K.lathe([[0.32, 1.3], [0.36, 1.45], [0.26, 1.6]], M.metal('#cfd3d8'), null, { p: gr, seg: 24 });
      var inner = K.group([0, 1.38, 0], { p: gr });
      K.cyl(0.05, 0.24, 0.32, M.metal('#9aa0a8'), [0, 0, 0], { p: inner, seg: 12 });
      for (var r = 0; r < 12; r++) K.box(0.03, 0.3, 0.05, M.metal('#7d838c'), [Math.cos(r * 0.5236) * 0.15, 0, Math.sin(r * 0.5236) * 0.15], { p: inner, ry: -r * 0.5236, rz: 0.55 });
      var motor = K.motor([0, 0.65, 0], { p: gr, r: 0.3, len: 0.5, axis: 'y' });
      K.rod([0, 0.95, 0], [0, 1.3, 0], 0.03, M.chrome(), { p: gr });
      [outer, inner, motor.g].forEach(function (o) { o.userData.k = 1; });
      K.label('锥形刀盘|Conical burrs', [0.5, 1.15, Z + 0.4], { xray: true, from: 1, to: 2 });
      K.label('马达|Motor', [-0.5, 0.6, Z + 0.4], { xray: true, from: 1, to: 1 });
      /* grounds falling out into a catch cup */
      var catchC = C.cup(K, [0, 0.12, Z + 0.75], 0.3, 0.42, { saucer: false });
      catchC.mat.color.set('#3b2314');
      K.box(0.25, 0.2, 0.3, M.black(), [0, 0.9, Z + 0.55], { r: 0.04 });
      var fall = K.particles(80, '#4a2a17', 0.05, function (i, v, S2) { if (S2.step < 1 || S2.step > 2) return false; var u = H.frac(S2.t * 1.4 + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.12, 0.82 - u * 0.4, Z + 0.72 + (rnd(i + 2) - 0.5) * 0.12); }, { o: 1 });
      /* gap arrows */
      var gapA = K.group([0, 1.4, Z + 0.32]);
      var a1 = K.arrow([0.18, 0, 0], [0.05, 0, 0], '#ff4d6d', 0.02, { p: gapA }), a2 = K.arrow([-0.18, 0, 0], [-0.05, 0, 0], '#ff4d6d', 0.02, { p: gapA });
      K.onlyXray(gapA);
      /* the row of piles: one per grind size */
      var piles = [], labels = [];
      for (var p = 0; p < SIZE.length; p++) {
        var pg = K.group([-0.8 + (p % 4) * 0.53, 0, 1.1 + Math.floor(p / 4) * 0.6]);
        K.cyl(0.2, 0.2, 0.03, M.ceramic('#fbfaf6'), [0, 0.015, 0], { p: pg });
        var sz = SIZE[p][1] / 1300, n = Math.round(10 + (1 - sz) * 20);
        for (var q = 0; q < n; q++) { var a = rnd(q + p * 40) * 6.28, rr = Math.sqrt(rnd(q + p * 40 + 1)) * 0.14; K.ball(0.012 + sz * 0.035, M.matte('#4a2a17'), [Math.cos(a) * rr, 0.04 + (0.14 - rr) * 0.6 * rnd(q + 3), Math.sin(a) * rr], { p: pg }); }
        var ringM = M.glow('#ffb347', 0);
        var hl = K.torus(0.23, 0.015, ringM, [0, 0.02, 0], { p: pg, rx: Math.PI / 2 });
        piles.push({ g: pg, m: ringM });
      }
      K.label('粉末|Powder', [-0.8, 0.3, 1.1], { from: 3 });
      K.label('很粗|Very coarse', [0.8, 0.3, 1.7], { from: 3 });
      var sel = K.group([0, 0.55, 0]);
      K.arrow([0, 0.35, 0], [0, 0.05, 0], '#ffb347', 0.03, { p: sel });
      K.label('这个研磨度|This grind', sel, { from: 3 });
      var cc = new T.Color(), ang = 0;
      K.on(function () {
        var on = S.step === 1 || S.step === 2;
        ang += S.dt * (on ? 9 : 0);
        inner.rotation.y = ang; motor.run(ang, on ? 1 : 0);
        ring.rotation.y = S.v * 0.25;
        var gap = 0.03 + S.v * 0.012;
        inner.position.y = 1.38 - S.v * 0.012;
        a1.position.x = gap; a2.position.x = -gap;
        hop.forEach(function (h, j) { h.visible = !(on && j < Math.floor((S.step === 2 ? 1 : S.f) * 12)); });
        catchC.fill(S.step === 0 ? 0 : S.step === 1 ? S.f * 0.4 : S.step === 2 ? 0.4 + S.f * 0.2 : 0.6, 0, 0);
        piles.forEach(function (p2, j) { p2.m.emissiveIntensity = j === S.v ? 1.6 : 0; p2.m.color.set(j === S.v ? '#ffb347' : '#cccccc'); });
        sel.position.set(piles[S.v].g.position.x, 0.42, piles[S.v].g.position.z);
        sel.visible = S.step >= 3;
      });
    }
  });
})();
