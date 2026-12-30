/* Espresso: the standard item. Every other item copies its shape. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp;

  /* the shot model shared by the readouts and the scene */
  function shot(g, S) {
    var x = S.x || {}, dose = x.dose || 18, temp = x.temp || 93, yld = x.yield || 36;
    var resist = Math.pow(5 / g, 1.8) * Math.pow(dose / 18, 1.5);
    var time = 27 * resist * Math.pow(yld / 36, 0.9);
    var E = C.ext(C.x({ grind: g, grind0: 5, gk: 0.7, temp: temp, temp0: 93, time: time, time0: 27, tk: 0.3, water: yld, water0: 36 }) * Math.pow(18 / dose, 0.45));
    var tds = C.tds(E, dose, yld);
    return { dose: dose, temp: temp, yld: yld, time: time, E: E, tds: tds, flow: yld / time, choke: time > 45, gush: time < 16, channel: g <= 2 };
  }

  H.item({
    id: 'espresso', room: 'espresso', e: '☕', n: '意式浓缩咖啡|Espresso',
    what: '用约 9 bar 的压力，把 90–96 °C 的热水在 25–30 秒内压过一小块压紧的细咖啡粉，得到一小杯浓、厚、上面有一层金色油脂（crema）的咖啡。拿铁、卡布奇诺、美式都从它开始。|Hot water at 90–96 °C is pushed at about 9 bar through a small, tightly packed puck of fine coffee in 25–30 seconds. The result is a small, strong, thick shot with a golden foam on top called crema. Lattes, cappuccinos and americanos all start here.',
    how: '压力让水能穿过很细的粉，所以几十秒就能溶出很多味道。粉越细，水越难流过，时间越长，溶出越多；粉越粗，流得越快，味道越少。热水先溶出酸，再到糖和焦糖味，最后才是苦涩的物质，所以“太快”偏酸，“太慢”偏苦。压力也把咖啡里的二氧化碳和油压成细小的泡沫，那就是 crema。|Pressure lets water pass through very fine grounds, so a lot dissolves in seconds. Finer grounds slow the water, so it takes longer and pulls out more; coarser grounds run fast and pull out less. Hot water dissolves acids first, then sugars and caramel flavours, and harsh bitter compounds last, so a shot that runs too fast tastes sour and one that runs too slow tastes bitter. Pressure also whips carbon dioxide and coffee oils into tiny bubbles: the crema.',
    nums: [['粉量（双份）|Dose (double)', '18 g（16–20 g）|18 g (16–20 g)'], ['出液量|Yield', '约 36 g，比例 1:2|about 36 g, ratio 1:2'], ['时间|Time', '25–30 秒|25–30 s'], ['水温|Water', '90–96 °C'], ['压力|Pressure', '约 9 bar|about 9 bar'], ['研磨|Grind', '极细，像细砂糖|Very fine, like fine sugar']],
    gear: '意式咖啡机、磨豆机、填压器、电子秤、小杯|Espresso machine, grinder, tamper, scale, small cup',
    method: [
      '预热咖啡机 15–20 分钟，杯子也放在上面温热。|Warm the machine for 15–20 minutes, with the cup on top to warm too.',
      '称 18 g 新鲜咖啡豆（烘焙后约 7–30 天最好），磨成很细的粉。|Weigh 18 g of fresh beans (about 7–30 days after roasting is best) and grind them very fine.',
      '把粉装进手柄的粉碗，轻敲或用布粉器弄平，再垂直、平均地压紧。|Put the grounds in the basket, level them by tapping or with a distributor, then tamp straight and evenly.',
      '先放一点水冲洗冲煮头，再锁上手柄，把杯子放在秤上，归零。|Flush a little water through the group head, lock in the handle, put the cup on the scale and zero it.',
      '马上开始萃取并计时。大约 25–30 秒得到 36 g 咖啡时停止。|Start the shot and the timer at once. Stop at about 36 g in 25–30 seconds.',
      '尝一尝：酸就磨细，苦就磨粗。一次只改一样。|Taste it: if sour grind finer, if bitter grind coarser. Change one thing at a time.'
    ],
    fixes: [
      ['太快（少于 20 秒），酸、淡|Too fast (under 20 s), sour, thin', '磨细一点，或多放 0.5–1 g 粉。|Grind finer, or add 0.5–1 g more coffee.'],
      ['太慢（多于 35 秒），苦、涩|Too slow (over 35 s), bitter, harsh', '磨粗一点，或少放一点粉。|Grind coarser, or use slightly less coffee.'],
      ['喷溅、颜色不均匀|Spurting, uneven colour', '布粉不均或填压歪了，水从裂缝冲过（通道效应）。|Uneven grounds or a crooked tamp let water rush through a crack (channeling).'],
      ['crema 很薄或没有|Thin or no crema', '豆子可能太旧；新鲜的豆子二氧化碳多，crema 才厚。|The beans may be stale; fresh beans hold more CO2 and make thicker crema.']
    ],
    year: 1884, place: ['意大利都灵|Turin, Italy', 45.07, 7.69],
    hist: '安杰洛·莫里翁多（Angelo Moriondo）在都灵为一种蒸汽咖啡机申请专利，是早期的意式咖啡机之一；1901 年米兰人路易吉·贝策拉（Luigi Bezzera）改进成一杯杯现做的机器。1940 年代末，杠杆式机器才做出今天带 crema 的高压浓缩。|Angelo Moriondo patented a steam coffee machine in Turin, one of the early espresso machines. In 1901 Luigi Bezzera of Milan improved it to make single cups to order. High-pressure lever machines in the late 1940s gave espresso the crema we know today.',
    facts: ['“Espresso” 在意大利语里有“特地为你快速做的”的意思。|"Espresso" in Italian carries the idea of "made quickly, just for you".', '一份双份浓缩只有约 36 g，但咖啡因大约和一杯手冲差不多或少一点。|A double shot is only about 36 g, yet it has about as much caffeine as a cup of filter coffee, or a little less.', '9 bar 大约是海平面气压的 9 倍。|9 bar is about nine times the air pressure at sea level.'],
    safety: '冲煮头、手柄和蒸汽棒都很烫。萃取中不要拆手柄，里面有压力，热水和粉会喷出来。清洁前先关机冷却。|The group head, handle and steam wand are very hot. Never remove the handle during a shot: it is under pressure and hot water and grounds can spray out. Switch off and let it cool before cleaning.',
    quiz: [
      ['浓缩太快、喝起来酸，首先应该怎样调？|A shot runs too fast and tastes sour. What do you change first?', ['磨细一点|Grind finer', '磨粗一点|Grind coarser', '多加冰|Add ice'], 0, '更细的粉让水流得慢，溶出更多甜和厚度。|Finer grounds slow the water so more sweetness and body dissolve.'],
      ['常见的双份浓缩比例是多少？|What is a common ratio for a double espresso?', ['1:2，例如 18 g 粉得到 36 g 咖啡|1:2, like 18 g in, 36 g out', '1:16|1:16', '1:100|1:100'], 0, '1:2 是常见起点，可在 1:1.5 到 1:3 之间调。|1:2 is a common start; people range from 1:1.5 to 1:3.'],
      ['crema 是什么？|What is crema?', ['加进去的奶泡|Added milk foam', '二氧化碳和咖啡油形成的细泡沫|Tiny bubbles of CO2 and coffee oils', '糖浆|Syrup'], 1, '压力把气体和油压成细泡沫。|Pressure whips gas and oils into a fine foam.']
    ],
    wiki: ['Espresso', '意式濃縮咖啡'], media: 'espresso shot crema',
    ctrl: { n: '研磨粗细|Grind size', min: 1, max: 9, step: 1, val: 5, names: ['极细|Extra fine', '很细|Very fine', '细|Fine', '偏细|Fine-ish', '刚好|Just right', '偏粗|Coarse-ish', '粗|Coarse', '很粗|Very coarse', '像手冲|Filter coarse'] },
    more: [
      { id: 'dose', e: '⚖️', n: '粉量|Dose', min: 15, max: 21, step: 0.5, val: 18, unit: 'g' },
      { id: 'yield', e: '☕', n: '出液量|Yield', min: 24, max: 60, step: 1, val: 36, unit: 'g' },
      { id: 'temp', e: '🌡️', n: '水温|Water temperature', min: 86, max: 98, step: 1, val: 93, unit: '°C' }
    ],
    out: function (v, S) {
      var s = shot(v, S || { x: {} });
      return [['萃取时间|Shot time', s.choke ? Math.round(s.time) + ' s 🐢|' + Math.round(s.time) + ' s 🐢' : Math.round(s.time) + ' s'],
        ['比例|Ratio', '1:' + (s.yld / s.dose).toFixed(1)],
        ['萃取率|Extraction', C.pct(s.E)], ['浓度|Strength (TDS)', C.pct(s.tds)],
        ['味道|Taste', s.channel ? C.taste(s.E)[0].replace('|', '，可能喷溅|') + ', may spurt' : C.taste(s.E)[0]]];
    },
    chain: ['咖啡粉|Grounds', '热水|Hot water', '压力|Pressure', '萃取|Extraction', '一杯|The shot'],
    view: { cam: [3.4, 2.7, 6.4], at: [0, 1.25, 0.4] },
    powerAt: 1,
    steps: [
      { c: '称 18 g 新鲜咖啡豆，磨成很细的粉，装进手柄的粉碗，再用填压器垂直压平。|Weigh 18 g of fresh beans, grind them very fine, fill the basket and tamp it flat and level.', chain: 0, cam: [3.0, 2.1, 4.6], at: [0.6, 0.65, 1.1], d: 6 },
      { c: '手柄锁上冲煮头。X 光：水箱的水被水泵抽进锅炉，加热到约 93 °C。|The handle locks into the group head. X-ray: the pump draws water from the tank into the boiler, which heats it to about 93 °C.', chain: 1, xray: true, cam: [3.6, 2.6, 4.6], at: [0, 1.4, 0], d: 7 },
      { c: '水泵加压到约 9 bar（看压力表），热水穿过压紧的粉饼。粉越细，水越难穿过。|The pump builds about 9 bar (see the gauge) and hot water forces through the packed puck. The finer the grind, the harder it is to pass.', chain: 2, xray: true, cam: [1.9, 2.2, 3.8], at: [-0.25, 1.4, 0.9], d: 7 },
      { c: '显微镜看一粒咖啡粉：热水先带走酸（黄），再带走糖（橙），最后是苦味物质（紫）。|Under the microscope, one ground: water carries away acids first (yellow), then sugars (orange), and bitter compounds last (purple).', chain: 3, xray: true, cam: [1.5, 2.0, 4.4], at: [-0.4, 1.35, 1.0], d: 7 },
      { c: '咖啡从出口流进杯子：先是深色浓稠，后来变浅（“变金黄”）。目标约 36 g、25–30 秒，上面有一层 crema。|The coffee flows into the cup: dark and thick at first, then paler ("blonding"). Aim for about 36 g in 25–30 seconds, with crema on top.', chain: 4, cam: [1.5, 2.1, 3.1], at: [0, 0.8, 1.1], d: 9 }
    ],
    sound: 'pump',
    loud: function (S) { return S.step >= 2 ? 0.8 : S.step === 1 ? 0.25 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#d8cfc2', tile: '#f3ece2' });
      var steel = M.steel(), dark = M.black(), chrome = M.chrome();
      /* ----- the machine body ----- */
      var mach = K.group([0, 0, -0.1]);
      K.box(2.7, 2.3, 1.9, steel, [0, 1.25, 0], { p: mach, r: 0.08, shell: true });
      K.box(0.06, 2.1, 1.7, M.plastic('#7a2e1f'), [-1.36, 1.25, 0], { p: mach, shell: true });
      K.box(0.06, 2.1, 1.7, M.plastic('#7a2e1f'), [1.36, 1.25, 0], { p: mach, shell: true });
      K.box(2.8, 0.12, 2.0, dark, [0, 2.44, 0], { p: mach, r: 0.04, shell: true });
      for (var i = -1; i <= 1; i += 2) K.rod([i * 1.3, 2.52, -0.9], [i * 1.3, 2.52, 0.9], 0.03, chrome, { p: mach });
      K.rod([-1.3, 2.52, 0.9], [1.3, 2.52, 0.9], 0.03, chrome, { p: mach });
      for (var c = 0; c < 2; c++) { var tc = C.cup(K, [-0.55 + c * 1.1, 2.5, -0.2], 0.26, 0.38, { saucer: false, p: mach }); tc.g.rotation.y = 1.2 + c; }
      K.box(2.7, 0.2, 1.9, dark, [0, 0.1, 0], { p: mach, r: 0.05, shell: true });
      [-1.1, 1.1].forEach(function (x) { [-0.8, 0.8].forEach(function (z) { K.cyl(0.08, 0.1, 0.08, M.rubber(), [x, -0.04 + 0.04, z], { p: mach }); }); });
      /* front: group head, gauge, buttons, steam wand, drip tray */
      var front = 0.96;
      var gh = K.group([0, 1.62, front + 0.18], { p: mach });
      K.cyl(0.36, 0.4, 0.32, chrome, [0, 0.1, 0], { p: gh, shell: true });
      K.cyl(0.32, 0.32, 0.08, M.metal('#8c9098'), [0, -0.09, 0], { p: gh, shell: true });
      K.box(0.5, 0.3, 0.3, chrome, [0, 0.12, -0.2], { p: gh, shell: true });
      var screenFace = K.screen(0.52, 0.52, function (x, W, Hh, S2) {
        var bar = gaugeBar;
        x.fillStyle = '#fbfaf6'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.48, 0, 7); x.fill();
        x.strokeStyle = '#333'; x.lineWidth = 6; x.stroke();
        x.fillStyle = '#2b8a3e'; x.beginPath(); x.moveTo(W / 2, Hh / 2); x.arc(W / 2, Hh / 2, W * 0.42, Math.PI * 0.75 + (8 / 16) * Math.PI * 1.5, Math.PI * 0.75 + (11 / 16) * Math.PI * 1.5); x.fill();
        x.fillStyle = '#fbfaf6'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.33, 0, 7); x.fill();
        x.fillStyle = '#222'; x.font = '700 ' + W * 0.09 + 'px system-ui'; x.textAlign = 'center';
        for (var k = 0; k <= 16; k += 4) { var a = Math.PI * 0.75 + (k / 16) * Math.PI * 1.5; x.fillText(k, W / 2 + Math.cos(a) * W * 0.27, Hh / 2 + Math.sin(a) * W * 0.27 + W * 0.03); }
        x.fillText('BAR', W / 2, Hh * 0.72);
        var na = Math.PI * 0.75 + (bar / 16) * Math.PI * 1.5;
        x.strokeStyle = '#c92a2a'; x.lineWidth = 9; x.beginPath(); x.moveTo(W / 2, Hh / 2); x.lineTo(W / 2 + Math.cos(na) * W * 0.4, Hh / 2 + Math.sin(na) * W * 0.4); x.stroke();
        x.fillStyle = '#222'; x.beginPath(); x.arc(W / 2, Hh / 2, W * 0.05, 0, 7); x.fill();
      }, [-0.82, 1.95, front + 0.02], { p: mach });
      K.torus(0.27, 0.03, chrome, [-0.82, 1.95, front + 0.02], { p: mach });
      var gaugeBar = 0;
      var btns = [];
      for (var b = 0; b < 3; b++) btns.push(K.led([0.55 + b * 0.25, 2.0, front + 0.03], b === 2 ? '#ff9f1c' : '#46d17c', 0.05, { p: mach }));
      K.cyl(0.11, 0.11, 0.1, dark, [1.0, 1.55, front + 0.05], { p: mach, rx: Math.PI / 2 });
      /* steam wand (right) */
      K.rod([1.15, 1.6, front + 0.05], [1.2, 1.5, front + 0.3], 0.05, chrome, { p: mach });
      K.rod([1.2, 1.5, front + 0.3], [1.32, 0.75, front + 0.5], 0.035, chrome, { p: mach });
      K.cyl(0.02, 0.035, 0.12, chrome, [1.33, 0.69, front + 0.51], { p: mach });
      K.label('蒸汽棒|Steam wand', [1.35, 0.95, front + 0.55], { to: 1 });
      /* drip tray */
      K.box(2.3, 0.14, 0.75, steel, [0, 0.28, front + 0.25], { p: mach, r: 0.03 });
      for (var sl = 0; sl < 9; sl++) K.box(2.1, 0.02, 0.035, dark, [0, 0.355, front - 0.05 + sl * 0.07], { p: mach, r: 0 });
      /* ----- X-ray internals ----- */
      var tank = K.box(1.6, 1.3, 0.35, M.glass('#bfe3ff', 0.35), [0, 1.2, -0.72], { p: mach });
      var tankWater = K.box(1.5, 1.0, 0.3, M.water(0.5), [0, 1.05, -0.72], { p: mach, r: 0.01 });
      K.onlyXray(tank); K.onlyXray(tankWater);
      var pump = K.motor([-0.75, 0.55, 0.0], { p: mach, r: 0.22, len: 0.4, axis: 'x' });
      K.box(0.3, 0.3, 0.32, M.metal('#5c6470'), [-0.4, 0.55, 0.0], { p: mach });
      var boiler = K.group([0.2, 1.45, -0.05], { p: mach });
      K.cyl(0.42, 0.42, 1.4, M.copper(), null, { p: boiler, rz: Math.PI / 2 });
      [-0.7, 0.7].forEach(function (x) { K.cyl(0.43, 0.43, 0.04, M.brass(), [x, 0, 0], { p: boiler, rz: Math.PI / 2 }); });
      var elem = K.element([0.2, 1.3, -0.05], 1.0, 0.3, 6, 0.03, { p: mach });
      var pipeM = M.copper();
      var p1 = [[-0.4, 0.62, -0.6], [-0.6, 0.62, -0.35], [-0.75, 0.55, -0.15]];
      var p2 = [[-0.4, 0.55, 0.15], [-0.25, 0.9, 0.2], [-0.4, 1.3, 0.25], [-0.5, 1.45, 0.1]];
      var p3 = [[0.6, 1.45, 0.35], [0.4, 1.6, 0.6], [0.1, 1.7, 0.9], [0, 1.72, 1.05]];
      [p1, p2, p3].forEach(function (pp) { K.tube(pp, 0.035, pipeM, { p: mach }); });
      K.flow(p1, { p: mach, color: '#3aa0ff', when: function (S2) { return S2.step >= 1; }, size: 0.14 });
      K.flow(p2, { p: mach, color: '#3aa0ff', when: function (S2) { return S2.step >= 1; }, size: 0.14 });
      K.flow(p3, { p: mach, color: '#ff7a2a', when: function (S2) { return S2.step >= 1; }, size: 0.14 });
      K.label('锅炉 约 93 °C|Boiler, about 93 °C', [0.2, 1.95, -0.05], { xray: true, from: 1, to: 3 });
      K.label('水泵|Pump', [-0.8, 0.9, 0.2], { xray: true, from: 1, to: 2 });
      K.label('水箱|Water tank', [0, 1.9, -0.72], { xray: true, from: 1, to: 1 });
      /* ----- portafilter with the puck ----- */
      var pf = K.group([0.9, 0.42, 1.25]);
      K.cyl(0.33, 0.29, 0.2, chrome, [0, 0, 0], { p: pf, open: true, shell: true });
      K.cyl(0.29, 0.29, 0.02, chrome, [0, -0.1, 0], { p: pf, shell: true });
      K.torus(0.34, 0.035, chrome, [0, 0.1, 0], { p: pf, rx: Math.PI / 2 });
      K.rod([0, 0, 0.3], [0, -0.02, 1.0], 0.06, M.wood('#5a3a22'), { p: pf });
      K.rod([0, 0, 0.28], [0, 0, 0.36], 0.07, chrome, { p: pf });
      var puck = K.cyl(0.28, 0.27, 0.13, CM.grounds, [0, -0.02, 0], { p: pf });
      var pours = [];
      [-0.09, 0.09].forEach(function (x) { K.cyl(0.03, 0.022, 0.12, chrome, [x, -0.19, 0], { p: pf }); });
      K.cyl(0.07, 0.06, 0.08, chrome, [0, -0.13, 0], { p: pf });
      K.label('粉饼 18 g|Puck, 18 g', puck, { xray: true, from: 2, to: 3 });
      K.label('手柄|Portafilter', [0.9, 0.7, 1.9], { to: 0 });
      /* tamper used in step 0 */
      var tamper = K.group([0.9, 1.2, 1.25]);
      K.cyl(0.27, 0.27, 0.07, steel, [0, 0, 0], { p: tamper });
      K.lathe([[0.06, 0.035], [0.08, 0.15], [0.12, 0.28], [0.14, 0.42], [0.1, 0.5], [0.001, 0.52]], CM.wood, null, { p: tamper });
      K.label('填压器|Tamper', [1.3, 1.5, 1.25], { to: 0 });
      /* grounds falling into the basket in step 0 */
      K.particles(70, '#4a2a17', 0.06, function (i, v, S2) {
        if (S2.step !== 0 || S2.f > 0.45) return false;
        var u = H.frac(S2.t * 0.9 + H.rnd(i)); v.set(0.9 + (H.rnd(i + 2) - 0.5) * 0.25, 1.15 - u * 0.7, 1.25 + (H.rnd(i + 4) - 0.5) * 0.25);
      }, { o: 1 });
      /* beans in a little bowl */
      var bowl = K.group([-1.25, 0, 1.45]);
      K.lathe([[0.001, 0], [0.3, 0.02], [0.42, 0.18], [0.45, 0.28], [0.42, 0.28], [0.38, 0.18], [0.001, 0.05]], M.ceramic('#d6cbbd'), null, { p: bowl });
      var bm = CM.bean(3);
      for (var k = 0; k < 18; k++) C.bean(K, bm, [Math.cos(k * 2.4) * 0.22 * (k % 3) / 2, 0.2 + (k % 4) * 0.03, Math.sin(k * 2.4) * 0.22 * (k % 3) / 2], 0.075, [H.rnd(k) * 3, H.rnd(k + 1) * 6, H.rnd(k + 2) * 3], { p: bowl });
      K.label('新鲜咖啡豆|Fresh beans', [-1.25, 0.45, 1.45], { to: 0 });
      /* ----- cup on the scale ----- */
      var scale = C.scale(K, [0, 0.36, 1.12], 0.75, function (S2) { var g = clamp(timeNow / shotT, 0, 1); return [Math.max(0, (g - 0.18) / 0.82) * cur.yld, timeNow]; });
      var cup = C.cup(K, [0, 0.5, 1.12], 0.3, 0.42, { saucer: false });
      cup.topMat.color.set('#c8894a'); cup.topMat.roughness = 0.55; cup.topMat.clearcoat = 0.15; cup.topMat.envMapIntensity = 0.5;
      var stream = [C.stream(K, [-0.09, 1.3, 1.12], [-0.06, 0.62, 1.12], '#3a1d0d', 0.018), C.stream(K, [0.09, 1.3, 1.12], [0.06, 0.62, 1.12], '#3a1d0d', 0.018)];
      var drips = K.particles(16, '#3a1d0d', 0.07, function (i, v, S2) {
        if (!(S2.step >= 2 && cur.choke)) return false;
        var u = H.frac(S2.t * 1.6 + H.rnd(i)); v.set(i % 2 ? 0.08 : -0.08, 1.28 - u * 0.66, 1.12);
      }, { tex: 'drop', o: 1 });
      var spurts = K.particles(24, '#5a3018', 0.05, function (i, v, S2) {
        if (!(S2.step >= 2 && cur.channel)) return false;
        var u = H.frac(S2.t * 2 + H.rnd(i)), a = H.rnd(i + 3) * 6.28;
        v.set(Math.cos(a) * u * 0.5, 1.28 - u * 0.3 - u * u * 0.4, 1.12 + Math.sin(a) * u * 0.5);
      }, { o: 1 });
      K.label('秤和计时器|Scale and timer', [0.5, 0.4, 1.55], { from: 4 });
      K.label('crema 油脂|Crema', [0.42, 0.98, 1.2], { from: 4 });
      /* X-ray arrows: water pushed through the puck */
      var arrows = K.group([0, 1.3, 1.12 - 0.1]);
      for (var a = 0; a < 5; a++) K.arrow([(a - 2) * 0.11, 0.38, 0], [(a - 2) * 0.11, -0.02, 0], '#ff7a2a', 0.022, { p: arrows });
      K.onlyXray(arrows);
      K.label('约 9 bar 压力|About 9 bar', [0.45, 1.75, 1.15], { xray: true, from: 2, to: 2 });
      /* microscope */
      C.micro(K, S, [-0.75, 1.55, 1.5], 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(cur.E / 24); }, { bloom: function (S2) { return S2.f < 0.4 ? 1 : 0; } });
      /* ----- animation ----- */
      var cur = shot(5, S), shotT = 27, timeNow = 0, hot = 0, A = new T.Vector3(0.9, 0.42, 1.25), B = new T.Vector3(0, 1.32, 1.12), col = new T.Color();
      K.on(function () {
        cur = shot(S.v, S);
        shotT = Math.min(cur.time, 70);
        /* where the portafilter is */
        var lock = S.step === 0 ? H.ease((S.f - 0.85) / 0.15) : 1;
        pf.position.lerpVectors(A, B, lock);
        pf.rotation.y = (1 - lock) * 0.6 - 0.15;
        tamper.visible = S.step === 0 && S.f < 0.85;
        var tu = S.step === 0 ? clamp((S.f - 0.45) / 0.35) : 0;
        tamper.position.y = 1.2 - Math.sin(tu * Math.PI) * 0.62;
        puck.scale.y = S.step === 0 ? (S.f < 0.45 ? 0.3 + S.f * 2 : 1.2 - 0.2 * clamp((S.f - 0.45) / 0.2)) : 1;
        puck.scale.y *= cur.dose / 18;
        /* boiler heat and pressure */
        hot += ((S.on ? 1 : 0) - hot) * Math.min(1, S.dt * 2);
        K.heat(elem, hot * (0.4 + 0.6 * clamp((cur.temp - 84) / 14)));
        var pumping = S.step >= 2;
        pump.run((pump._a = (pump._a || 0) + S.dt * (pumping ? 14 : S.on ? 3 : 0)), pumping ? 1 : S.on ? 0.3 : 0);
        gaugeBar += ((pumping ? (cur.choke ? 10.5 : cur.gush ? 6.5 : 9) : S.on ? 1 : 0) - gaugeBar) * Math.min(1, S.dt * 3);
        btns[0].set(S.on); btns[1].set(pumping); btns[2].set(S.on && hot < 0.95);
        arrows.children.forEach(function (ar, j) { ar.position.y = -H.frac(S.t * (0.4 + cur.flow * 0.35) + j * 0.2) * 0.2; ar.visible = pumping; });
        /* the shot clock: step 2 = first 20 %, step 3 = next 25 %, step 4 = the rest */
        var u = S.step < 2 ? 0 : S.step === 2 ? S.f * 0.2 : S.step === 3 ? 0.2 + S.f * 0.25 : 0.45 + clamp(S.f / 0.85) * 0.55;
        timeNow = u * shotT;
        var flowing = u > 0.18 && u < 1 && !cur.choke;
        var g = clamp((u - 0.18) / 0.82);
        stream.forEach(function (s) { s.set(flowing ? 1 : 0, 0.6 + clamp(cur.flow / 1.4) * 1.2); C.brewColor(s.mat.color, 0.95 - g * 0.55, cur.E); });
        var level = Math.max(0, g) * cur.yld / 75;
        cup.fill(level, 0.004, S.t);
        cup.mat.color.set('#2a150a');
        C.brewColor(cup.topMat.color, 0.25 + (cur.E < 18 ? 0.25 : 0) + (cur.E > 23 ? 0.45 : 0), null).lerp(col.set('#e0a96a'), 0.35);
      });
    }
  });
})();
