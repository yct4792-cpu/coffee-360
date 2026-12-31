/* Brew methods 2: moka pot, Vietnamese phin, Nanyang kopi */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, C = H.C, clamp = H.clamp, rnd = H.rnd;
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  /* a gas ring with blue flames; size(S) 0..1 */
  function stove(K, pos, size) {
    var M = K.m, g = K.group(pos);
    K.cyl(0.75, 0.8, 0.12, M.black(), [0, 0.06, 0], { p: g });
    K.cyl(0.3, 0.32, 0.1, M.iron(), [0, 0.16, 0], { p: g });
    for (var a = 0; a < 4; a++) { var an = a * Math.PI / 2 + 0.4; K.box(0.62, 0.06, 0.07, M.iron(), [Math.cos(an) * 0.42, 0.36, Math.sin(an) * 0.42], { p: g, ry: -an, r: 0.01 }); }
    var fl = [];
    for (var i = 0; i < 16; i++) { var b = i / 16 * Math.PI * 2; fl.push(K.glow([Math.cos(b) * 0.3, 0.24, Math.sin(b) * 0.3], '#3d8bff', 0.22, { p: g })); }
    K.on(function (S) { var k = size(S); fl.forEach(function (f, j) { f.material.opacity = k > 0.02 ? 0.5 + 0.4 * Math.sin(S.t * 20 + j) * 0.3 : 0; f.scale.setScalar(0.12 + k * 0.22 + 0.03 * Math.sin(S.t * 17 + j * 2)); f.position.y = 0.24 + k * 0.06; }); });
    return g;
  }

  /* ================= MOKA POT ================= */
  function mokaModel(heat, S) {
    var x = (S && S.x) || {}, hot = x.start == null ? 1 : x.start, g = x.grind || 3;
    var time = (hot ? 240 : 420) / Math.pow(heat / 3, 0.7);
    var E = 19.5 + (heat - 3) * 1.1 + (hot ? 0 : 1.8) + (3 - g) * 1.2;
    var sputter = heat >= 4;
    return { heat: heat, hot: hot, time: time, E: E, tds: 3 + (E - 20) * 0.15 + (3 - g) * 0.3, sputter: sputter, bar: 1 + heat * 0.1 };
  }
  H.item({
    id: 'moka', room: 'brew', e: '🫖', n: '摩卡壶|Moka pot',
    what: '放在炉子上的意大利铝壶。下层的水被加热，蒸汽压力把热水推上去穿过咖啡粉，浓咖啡从中间的管子冒到上层。味道浓、厚，接近意式浓缩但不完全一样。|An Italian stovetop pot. Water in the bottom chamber heats up, steam pressure pushes it up through the grounds, and strong coffee rises out of the central column into the top. It is strong and full, close to espresso but not the same.',
    how: '下层的水加热后，水面上的空气和水蒸气膨胀，压力约 1–1.5 bar（意式机约 9 bar）。这个压力把热水压进漏斗，穿过咖啡粉，再从上层的管子冒出来。火太大，水太热、流太快，咖啡会苦、会喷；用热水开始可以缩短在火上的时间，咖啡不容易有焦苦味。|As the bottom heats, the air and steam above the water expand to about 1–1.5 bar (an espresso machine uses about 9). That pressure forces hot water up the funnel, through the grounds and out of the column at the top. Too much heat makes the water too hot and fast, so the coffee turns bitter and spurts. Starting with hot water shortens the time on the stove and avoids a burnt taste.',
    nums: [['比例|Ratio', '约 1:7–1:10（3 杯壶约 15–17 g : 150 ml）|about 1:7–1:10 (3-cup pot: 15–17 g : 150 ml)'], ['研磨|Grind', '细，比手冲细、比意式粗|Fine: finer than pour-over, coarser than espresso'], ['火力|Heat', '中小火|Medium-low'], ['时间|Time', '约 4–5 分钟|about 4–5 minutes'], ['压力|Pressure', '约 1–1.5 bar|about 1–1.5 bar']],
    gear: '摩卡壶、炉子、细研磨咖啡、热水|Moka pot, stove, finely ground coffee, hot water',
    method: ['下层倒热水，水面在安全阀下面。|Fill the bottom with hot water, below the safety valve.', '漏斗装满细咖啡粉，刮平，不要压紧。|Fill the funnel with fine coffee and level it; do not tamp.', '用布包着拧紧上下两部分（下层很烫）。|Screw the top on tightly, holding the hot base with a cloth.', '中小火加热，盖子打开看着。|Heat on medium-low with the lid open so you can watch.', '咖啡开始变浅、发出咕噜声时马上离火，可以用冷毛巾包住底部停止萃取。|When the coffee turns pale and starts to gurgle, take it off the heat at once; a cold towel round the base stops the brew.'],
    fixes: [['苦、焦|Bitter, burnt', '火小一点，用热水开始，咕噜声一出现就离火。|Lower the heat, start with hot water, and take it off as soon as it gurgles.'], ['淡、酸|Weak, sour', '磨细一点，漏斗装满。|Grind finer and fill the funnel fully.'], ['从中间漏水|Leaks at the middle', '胶圈旧了或螺纹有粉，清干净或换胶圈。|The gasket is old or grounds are on the thread; clean it or replace the gasket.']],
    year: 1933, place: ['意大利奥梅尼亚|Omegna, Italy', 45.88, 8.41],
    hist: '阿方索·比亚莱蒂（Alfonso Bialetti）在 1933 年推出八角形铝制摩卡壶，设计据说参考了当时的洗衣煮锅。它让意大利家庭在家也能做出浓咖啡。|Alfonso Bialetti introduced the eight-sided aluminium moka pot in 1933; the idea is said to come from a laundry boiler of the time. It let Italian families make strong coffee at home.',
    facts: ['摩卡壶的“杯”是小小的意式杯，3 杯壶只有约 150 ml。|A moka pot "cup" is a small espresso cup: a 3-cup pot makes only about 150 ml.', '摩卡壶的压力只有意式机的大约十分之一，所以几乎没有 crema。|A moka pot has about one-tenth of an espresso machine\'s pressure, so there is almost no crema.'],
    safety: '水不要加超过安全阀。加热时下层有压力，不要打开；离火后等它冷一点再拆，手柄以外的地方都很烫。|Never fill above the safety valve. The base is under pressure while hot, so do not open it; let it cool before unscrewing, and touch only the handle.',
    quiz: [['摩卡壶靠什么把水推上去？|What pushes the water up in a moka pot?', ['水泵|A pump', '下层的蒸汽压力|Steam pressure in the bottom chamber', '重力|Gravity'], 1, '加热后蒸汽和空气膨胀，产生约 1–1.5 bar 的压力。|Heat expands steam and air to about 1–1.5 bar.'], ['什么时候应该离火？|When should you take it off the heat?', ['咖啡开始变浅、咕噜作响时|When the coffee turns pale and gurgles', '等全部烧干|When it boils dry', '一放上去就离火|As soon as you put it on'], 0, '之后出来的是又苦又稀的部分。|What comes after that is thin and bitter.'], ['为什么用热水开始比较好？|Why start with hot water?', ['咖啡粉在火上烤的时间比较短，不容易焦苦|The grounds spend less time heating, so less burnt taste', '比较省咖啡|It saves coffee', '为了有 crema|To make crema'], 0, '时间短，金属和粉都不会过热。|Less time on the stove means the metal and grounds don\'t overheat.']],
    wiki: ['Moka pot', '摩卡壺'], media: 'moka pot stove',
    ctrl: { n: '火力|Heat', min: 1, max: 5, step: 1, val: 2, names: ['很小|Very low', '中小|Medium-low', '中|Medium', '大|High', '很大|Very high'] },
    more: [{ id: 'start', e: '💧', n: '开始的水|Starting water', min: 0, max: 1, step: 1, val: 1, names: ['冷水|Cold', '热水|Hot'] }, { id: 'grind', e: '⚙️', n: '研磨|Grind', min: 1, max: 5, step: 1, val: 3, names: ['极细|Extra fine', '很细|Very fine', '细|Fine', '中细|Medium-fine', '中|Medium'] }],
    out: function (v, S) { var m = mokaModel(v, S), ts = C.taste(m.sputter ? Math.max(m.E, 22.5) : m.E)[0].split('|'); return [['时间|Time', mmss(m.time)], ['萃取率|Extraction', C.pct(m.E)], ['浓度|Strength (TDS)', C.pct(m.tds)], ['味道|Taste', m.sputter ? ts[0] + '，会喷|' + ts[1] + ', spurts' : ts.join('|')]]; },
    chain: ['水与粉|Water & grounds', '加热|Heat', '蒸汽压力|Steam pressure', '冒出咖啡|Coffee rises', '离火|Off the heat'],
    view: { cam: [3.0, 3.0, 6.2], at: [0, 1.55, 0.3] }, powerAt: 1,
    steps: [
      { c: '下层倒热水（不超过安全阀），漏斗装满细咖啡粉，刮平不要压，拧紧上层。|Fill the base with hot water (below the safety valve), fill the funnel with fine coffee, level it without tamping, and screw on the top.', chain: 0, xray: true, d: 7 },
      { c: '中小火加热。X 光：水变热，水面上的蒸汽和空气越来越挤。|Heat on medium-low. X-ray: the water warms and the steam and air above it get squeezed.', chain: 1, xray: true, d: 7 },
      { c: '蒸汽压力（约 1–1.5 bar）把热水推进漏斗、穿过咖啡粉，再从中间的管子往上走。|Steam pressure (about 1–1.5 bar) pushes hot water up the funnel, through the coffee, and up the central column.', chain: 2, xray: true, cam: [2.2, 2.4, 4.2], at: [0, 1.4, 0.3], d: 8 },
      { c: '浓咖啡从管子口冒出来，流进上层，先深后浅。X 光可以看到上层慢慢装满。|Strong coffee bubbles out of the column into the top chamber, dark first, then paler. X-ray shows the top filling up.', chain: 3, xray: true, cam: [2.2, 3.2, 4.6], at: [0, 1.8, 0.3], d: 8 },
      { c: '变浅并开始咕噜咕噜时马上离火，倒进小杯。|When it turns pale and starts to gurgle, take it off the heat at once and pour into small cups.', chain: 4, d: 7 }
    ],
    sound: 'bubble', loud: function (S) { return S.step >= 3 ? 0.5 + (S.v - 2) * 0.12 : S.step >= 1 ? 0.15 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#3f3b37', tile: '#e9e4dc' });
      var Z = 0.3;
      stove(K, [0, 0, Z], function (S2) { return S2.step >= 1 && S2.step < 4 ? S.v / 5 : S2.step === 4 ? clamp(1 - S2.f * 4) * S.v / 5 : 0; });
      var pot = K.group([0, 0.42, Z]), alu = M.metal('#c4c8cc', { roughness: 0.45 });
      var oct = { seg: 8 };
      /* base: octagonal, narrower at the waist */
      K.lathe([[0.001, 0], [0.58, 0], [0.6, 0.04], [0.5, 0.85], [0.42, 0.9]], alu, null, { p: pot, seg: 8, shell: true });
      K.lathe([[0.44, 0.92], [0.5, 0.98], [0.62, 1.85], [0.6, 1.9]], alu, null, { p: pot, seg: 8, shell: true });
      var lid = K.group([0, 1.9, 0], { p: pot });
      K.lathe([[0.001, 0.12], [0.3, 0.1], [0.6, 0.0]], alu, null, { p: lid, seg: 8, shell: true });
      K.ball(0.08, M.black(), [0, 0.14, 0], { p: lid });
      K.extrude([[0, 0], [0.2, -0.08], [0.24, 0.02], [0.05, 0.12]], 0.3, alu, [0.58, 1.78, 0], { p: pot, ry: 0, shell: true }); /* spout */
      K.tube([[-0.55, 1.75, 0], [-0.92, 1.72, 0], [-0.98, 1.2, 0], [-0.55, 1.05, 0]], 0.08, M.black(), { p: pot, seg: 40 });
      K.cyl(0.06, 0.06, 0.12, M.brass(), [0.53, 0.55, 0], { p: pot, rz: Math.PI / 2 });
      K.label('安全阀|Safety valve', [0.75, 0.95, Z + 0.2], { to: 1 });
      /* inside: water, funnel with grounds, filter plate, column */
      var water = K.liquid([0, 0.04, 0], 0.48, 0.6, '#58b4ff', { p: pot });
      var funnel = K.group([0, 0, 0], { p: pot });
      K.cyl(0.45, 0.42, 0.24, M.steel(), [0, 0.78, 0], { p: funnel, open: true });
      K.cyl(0.05, 0.05, 0.65, M.steel(), [0, 0.35, 0], { p: funnel, open: true });
      var cake = K.cyl(0.43, 0.41, 0.2, CM.grounds, [0, 0.79, 0], { p: funnel });
      K.cyl(0.45, 0.45, 0.02, M.metal('#888'), [0, 0.92, 0], { p: pot });
      var col = K.cyl(0.07, 0.07, 0.55, M.steel(), [0, 1.2, 0], { p: pot, open: true });
      var topCoffee = K.liquid([0, 0.98, 0], 0.47, 0.8, '#2a140a', { p: pot });
      C.dull(topCoffee);
      [water.g, funnel, col, topCoffee.g].forEach(function (o) { o.userData.inside = true; });
      K.label('漏斗和咖啡粉|Funnel with coffee', [0.55, 1.2, Z + 0.55], { xray: true, from: 0, to: 2 });
      K.label('中间的管子|Central column', [-0.5, 2.0, Z + 0.4], { xray: true, from: 2, to: 2 });
      /* steam bubbles and pressure arrows in X-ray */
      K.bubbles([0, 0.5, Z], 0.4, 0.5, function (S2) { return S2.step >= 1 && S2.step < 4 ? S.v / 5 : 0; }, { n: 50 });
      var arr = K.group([0, 0.42, Z]);
      [-0.3, 0.3].forEach(function (x) { K.arrow([x, 0.75, 0], [x, 0.65, 0], '#ff4d6d', 0.03, { p: arr }); });
      K.arrow([0, 0.2, 0], [0, 1.6, 0], '#ff8a2a', 0.035, { p: arr });
      K.onlyXray(arr);
      K.label('蒸汽压力 约 1–1.5 bar|Steam pressure, about 1–1.5 bar', [0, 1.05, Z + 0.7], { xray: true, from: 2, to: 2 });
      /* the fountain out of the column */
      var fount = K.particles(60, '#3a1d0d', 0.08, function (i, v, S2) {
        if (S2.step < 3 || (S2.step === 4 && S2.f > 0.6)) return false;
        var u = H.frac(S2.t * (1 + S.v * 0.25) + rnd(i)), a = rnd(i + 1) * 6.28, sp = m.sputter ? 0.5 : 0.18;
        v.set(Math.cos(a) * u * sp, 1.75 + 0.42 + Math.sin(u * Math.PI) * (m.sputter ? 0.35 : 0.12), Math.sin(a) * u * sp + Z);
      }, { tex: 'drop', o: 1 });
      var cups = [C.cup(K, [-1.5, 0, Z + 0.9], 0.28, 0.38), C.cup(K, [1.5, 0, Z + 0.9], 0.28, 0.38)];
      var m = mokaModel(2, S), cc = new T.Color();
      K.on(function () {
        m = mokaModel(S.v, S);
        var up = S.step < 2 ? 0 : S.step === 2 ? S.f * 0.35 : S.step === 3 ? 0.35 + S.f * 0.55 : 1;
        water.set(0.6 * (1 - up * 0.8) + 0.02, S.step >= 1 ? 0.01 * S.v : 0, S.t);
        water.mat.color.set(S.step >= 1 ? '#7fbfff' : '#58b4ff').lerp(cc.set('#ff9f6b'), S.step >= 1 ? 0.15 + 0.08 * S.v : 0);
        topCoffee.set(Math.max(0.001, up * 0.6), 0.01, S.t); topCoffee.g.visible = up > 0.02;
        C.brewColor(topCoffee.mat.color, 0.95 - up * 0.35, m.E);
        lid.visible = S.step < 3;
        arr.visible = S.xray && S.step === 2;
        var pour = S.step === 4 ? clamp((S.f - 0.4) * 2) * 0.75 : 0;
        cups.forEach(function (c) { c.fill(pour, 0.004, S.t); C.brewColor(c.mat.color, 0.85, m.E); c.topMat.color.copy(c.mat.color).lerp(cc.set('#9a6a40'), 0.2); });
      });
    }
  });

  /* ================= VIETNAMESE PHIN ================= */
  function phinModel(press, S) {
    var x = (S && S.x) || {}, milk = x.milk == null ? 2 : x.milk;
    var time = 120 + press * 55;
    var E = C.ext(C.x({ grind: 6 - press * 0.6, grind0: 3.6, temp: 96, temp0: 96, time: time, time0: 255 }));
    return { press: press, time: time, E: E, tds: C.tds(E, 20, 100 - 40), milk: milk, sweet: ['不甜|Not sweet', '微甜|Lightly sweet', '甜|Sweet', '很甜|Very sweet', '超甜|Extra sweet'][milk] };
  }
  H.item({
    id: 'phin', room: 'world', e: '🇻🇳', n: '越南滴漏咖啡（Phin）|Vietnamese phin coffee',
    what: '越南的小型金属滴滤器放在杯子上，咖啡一滴一滴慢慢落下，大约 4–5 分钟。杯底常先放炼乳，搅匀后加冰就是越南冰奶咖啡。|A small Vietnamese metal filter sits on top of a glass and the coffee drips slowly for about 4–5 minutes. Condensed milk often waits at the bottom; stir it and add ice for Vietnamese iced coffee with milk.',
    how: '滴滤器底部有很多小孔，里面的压片压在咖啡粉上。压得越紧，水流得越慢，萃取越多，咖啡越浓。越南常用深烘的罗布斯塔豆，又浓又苦，所以配上甜甜的炼乳刚好平衡。|The phin has small holes in its base and a press disc that sits on the grounds. The tighter the press, the slower the water flows, so more dissolves and the coffee is stronger. Vietnam often uses dark-roasted Robusta, which is strong and bitter, so sweet condensed milk balances it.',
    nums: [['粉量|Coffee', '约 20 g|about 20 g'], ['水|Water', '约 100 ml，95–100 °C|about 100 ml, 95–100 °C'], ['研磨|Grind', '中粗|Medium-coarse'], ['时间|Time', '4–5 分钟|4–5 minutes'], ['炼乳|Condensed milk', '1–3 汤匙|1–3 tablespoons']],
    gear: '越南滴滤器（phin）、玻璃杯、炼乳、冰块|Phin filter, glass, condensed milk, ice',
    method: ['杯底放 2 汤匙炼乳。|Put 2 tablespoons of condensed milk in the glass.', '滴滤器放在杯上，加 20 g 咖啡粉，轻摇平，放上压片。|Set the phin on the glass, add 20 g of coffee, shake it level and set the press disc on top.', '倒约 20 ml 热水闷蒸 30 秒。|Pour about 20 ml of hot water to bloom for 30 seconds.', '加满热水，盖上盖子，等它滴 4–5 分钟。|Fill with hot water, put the lid on and let it drip for 4–5 minutes.', '拿开滤器，搅匀，可以倒在冰上。|Remove the phin, stir well, and pour over ice if you like.'],
    fixes: [['滴得太快、淡|Drips too fast, weak', '把压片压紧一点，或磨细一点。|Press the disc a little tighter, or grind finer.'], ['完全不滴|Won\'t drip', '压片太紧或粉太细，放松一点。|The press is too tight or the grind too fine; loosen it.']],
    year: 1857, yearKind: '咖啡传入越南（常见说法，不是滤杯的发明年份）|Coffee reaches Vietnam (commonly cited; not the year the phin was invented)', place: ['越南|Vietnam', 16.05, 108.2],
    hist: '法国传教士在 1850 年代把咖啡带到越南。因为鲜奶不容易保存，人们用炼乳，越南冰奶咖啡因此诞生。今天越南是全球第二大咖啡生产国，大多是罗布斯塔豆。phin 滤杯本身没有记录的发明者或年份，一般认为是从法国的金属滴滤器改来的。|French missionaries brought coffee to Vietnam in the 1850s. Fresh milk was hard to keep, so people used condensed milk, and Vietnamese iced coffee with milk was born. Vietnam is now the world\'s second-largest coffee producer, mostly Robusta. The phin itself has no recorded inventor or date; it is usually described as an adaptation of French metal drip filters.',
    facts: ['越南还有“蛋咖啡”：把蛋黄和炼乳打发后放在咖啡上。|Vietnam also has egg coffee: egg yolk whipped with condensed milk on top of coffee.', '罗布斯塔的咖啡因大约是阿拉比卡的两倍。|Robusta has roughly twice the caffeine of Arabica.'],
    safety: '金属滤器滴的时候很烫，用盖子当托盘把它拿开。炼乳很甜，小朋友不宜喝咖啡。|The metal phin is hot while dripping; lift it off using its lid as a tray. Condensed milk is very sweet, and coffee is not for young children.',
    quiz: [['越南滴漏为什么常加炼乳？|Why is phin coffee often served with condensed milk?', ['鲜奶以前不容易保存，炼乳也能平衡苦味|Fresh milk was hard to keep, and it balances the bitterness', '为了让咖啡变冷|To cool the coffee', '法律规定|It is the law'], 0, '炼乳甜而耐放，配浓苦的罗布斯塔刚好。|Sweet, long-lasting condensed milk suits strong Robusta.'], ['压片压得更紧会怎样？|What happens if the press disc is tighter?', ['滴得更慢、更浓|Slower drip, stronger coffee', '滴得更快|Faster drip', '没有变化|No change'], 0, '水更难流过，接触时间更长。|Water passes more slowly, with longer contact.'], ['越南最常种的是哪种咖啡？|Which coffee is grown most in Vietnam?', ['罗布斯塔|Robusta', '阿拉比卡|Arabica', '利比里卡|Liberica'], 0, '越南是罗布斯塔的大产国。|Vietnam is a major Robusta producer.']],
    wiki: ['Vietnamese iced coffee', '越南咖啡'], media: 'vietnamese phin coffee',
    ctrl: { n: '压片松紧|Press tightness', min: 1, max: 5, step: 1, val: 3, names: ['很松|Very loose', '松|Loose', '刚好|Just right', '紧|Tight', '很紧|Very tight'] },
    more: [{ id: 'milk', e: '🥛', n: '炼乳|Condensed milk', min: 0, max: 4, step: 1, val: 2, names: ['0 匙|0 tbsp', '1 匙|1 tbsp', '2 匙|2 tbsp', '3 匙|3 tbsp', '4 匙|4 tbsp'] }],
    out: function (v, S) { var m = phinModel(v, S); return [['滴的时间|Drip time', mmss(m.time)], ['萃取率|Extraction', C.pct(m.E)], ['味道|Taste', C.taste(m.E)[0]], ['甜度|Sweetness', m.sweet]]; },
    chain: ['炼乳与粉|Milk & grounds', '闷蒸|Bloom', '慢滴|Slow drip', '搅匀加冰|Stir & ice'],
    view: { cam: [2.6, 2.6, 5.6], at: [0, 1.4, 0.3] }, powerAt: 1,
    steps: [
      { c: '杯底放炼乳。滤器放在杯上，加 20 g 咖啡粉，放上压片。|Condensed milk in the glass. Set the phin on top, add 20 g of coffee and the press disc.', chain: 0, d: 6 },
      { c: '先倒一点热水闷蒸 30 秒，咖啡粉吸水膨胀。|Pour a little hot water to bloom for 30 seconds; the grounds soak and swell.', chain: 1, d: 6 },
      { c: '加满热水盖上盖子。X 光：水被压片和小孔挡住，只能慢慢穿过咖啡，一滴一滴落下。|Fill up and cover. X-ray: the press disc and small holes hold the water back, so it seeps through the coffee and falls drop by drop.', chain: 2, xray: true, cam: [1.8, 2.4, 3.8], at: [0, 1.7, 0.3], d: 8 },
      { c: '显微镜：深烘罗布斯塔溶出很多苦味物质（紫），所以要配甜炼乳。|Microscope: dark-roasted Robusta gives up lots of bitter compounds (purple), which is why it is paired with sweet milk.', chain: 2, xray: true, cam: [1.4, 2.0, 4.4], at: [-0.5, 1.5, 0.6], d: 7 },
      { c: '拿开滤器，搅匀咖啡和炼乳，倒在冰上。|Lift off the phin, stir the coffee and milk together, and pour over ice.', chain: 3, d: 8 }
    ],
    sound: 'drip', loud: function (S) { return S.step >= 2 && S.step < 4 ? 0.3 + S.v * 0.05 : 0; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#8b5a3c', tile: '#eae3d6' });
      var Z = 0.3;
      var glass = C.cup(K, [0, 0, Z], 0.48, 1.25, { glass: true, saucer: false });
      var milkL = K.cyl(0.42, 0.42, 1, M.gloss('#f3e6c8', { own: true }), [0, 0, Z]);
      /* the phin */
      var ph = K.group([0, 1.27, Z]), steel = M.steel();
      K.cyl(0.62, 0.62, 0.03, steel, [0, 0, 0], { p: ph });
      K.cyl(0.4, 0.36, 0.55, steel, [0, 0.29, 0], { p: ph, open: true, shell: true });
      K.cyl(0.36, 0.36, 0.02, M.metal('#999'), [0, 0.03, 0], { p: ph });
      var bed = K.cyl(0.36, 0.36, 0.16, CM.grounds, [0, 0.12, 0], { p: ph });
      var disc = K.group([0, 0.22, 0], { p: ph });
      K.cyl(0.35, 0.35, 0.02, steel, [0, 0, 0], { p: disc });
      K.cyl(0.05, 0.05, 0.25, steel, [0, 0.12, 0], { p: disc });
      var hot = K.cyl(0.36, 0.36, 1, M.water(0.5), [0, 0, 0], { p: ph });
      var lid = K.group([0, 0.6, 0], { p: ph });
      K.cyl(0.42, 0.42, 0.04, steel, [0, 0, 0], { p: lid }); K.cyl(0.08, 0.1, 0.06, steel, [0, 0.05, 0], { p: lid });
      K.label('压片|Press disc', disc, { xray: true });
      K.label('炼乳|Condensed milk', [0.55, 0.25, Z + 0.4], { to: 3 });
      K.label('滤器（phin）|Phin filter', [0.75, 1.75, Z], { to: 1 });
      var drops = K.particles(12, '#24120a', 0.08, function (i, v, S2) { if (S2.step < 2 || S2.step === 4) return false; var u = H.frac(S2.t * (0.35 + (6 - S.v) * 0.12) + rnd(i)); v.set((rnd(i + 1) - 0.5) * 0.3, 1.25 - u * (1.1 - lvl), Z + (rnd(i + 2) - 0.5) * 0.3); }, { tex: 'drop', o: 1 });
      var seep = K.particles(40, '#58b4ff', 0.07, function (i, v, S2) { if (!S2.xray || S2.step < 2) return false; var u = H.frac(S2.t * (0.15 + (6 - S.v) * 0.05) + rnd(i)), a = rnd(i + 3) * 6.28, r = Math.sqrt(rnd(i + 4)) * 0.3; v.set(Math.cos(a) * r, 1.27 + 0.5 - u * 0.45, Z + Math.sin(a) * r); }, { tex: 'spark', o: 1 });
      var ice = K.group([1.3, 0, Z + 0.6]);
      var ig = C.cup(K, [0, 0, 0], 0.4, 1.05, { glass: true, saucer: false, p: ice });
      for (var c = 0; c < 4; c++) K.box(0.22, 0.2, 0.22, M.glass('#ffffff', 0.55), [Math.cos(c * 1.7) * 0.12, 0.3 + c * 0.18, Math.sin(c * 1.7) * 0.12], { p: ice, r: 0.04, ry: c, rx: c * 0.6 });
      var spoon = K.group([0.15, 1.0, Z]);
      K.rod([0, 0, 0], [0.05, 1.0, 0.1], 0.025, steel, { p: spoon });
      C.micro(K, S, [-1.1, 2.0, Z + 0.7], 0.55, function (S2) { return S2.step === 3; }, function () { return clamp(m.E / 21); });
      var m = phinModel(3, S), lvl = 0, cc = new T.Color();
      K.on(function () {
        m = phinModel(S.v, S);
        var dripped = S.step < 2 ? 0 : S.step === 2 ? S.f * 0.7 : S.step === 3 ? 0.7 + S.f * 0.3 : 1;
        var milkH = 0.05 + m.milk * 0.07;
        milkL.visible = S.step < 4 && m.milk > 0; milkL.scale.y = milkH; milkL.position.y = 0.08 + milkH / 2;
        lvl = 0.08 + milkH + dripped * 0.35;
        glass.fill(S.step === 4 ? 0.0 : (milkH + dripped * 0.35) / 1.2, 0.003, S.t);
        C.brewColor(glass.mat.color, 0.9, m.E); glass.topMat.color.copy(glass.mat.color);
        ph.visible = S.step < 4 || S.f < 0.25; ph.position.x = S.step === 4 ? -S.f * 4 : 0;
        hot.visible = S.step >= 1 && S.step < 4; var wl = S.step === 1 ? 0.1 : clamp(0.35 * (1 - dripped)) + 0.02; hot.scale.y = wl; hot.position.y = 0.23 + wl / 2;
        lid.visible = S.step >= 2;
        disc.position.y = 0.22 - S.v * 0.012;
        bed.scale.y = 1 + (S.step === 1 ? 0.25 * S.f : S.step > 1 ? 0.25 : 0) - S.v * 0.05;
        spoon.visible = S.step === 4 && S.f < 0.5; spoon.rotation.y = S.t * 6;
        /* the iced drink: coffee + milk stirred */
        var mix = cc.set('#2a140a').lerp(new T.Color('#d9b48a'), clamp(m.milk * 0.15));
        ice.visible = true; ig.fill(S.step === 4 ? clamp((S.f - 0.3) * 2) * 0.7 : 0, 0.003, S.t);
        ig.mat.color.copy(mix); ig.topMat.color.copy(mix);
      });
    }
  });

  /* ================= NANYANG KOPI ================= */
  var KOPI = [
    ['Kopi O Kosong', '黑咖啡，不加糖|Black, no sugar', 0, 0, 0, 0],
    ['Kopi O', '黑咖啡加糖|Black with sugar', 0, 2, 0, 0],
    ['Kopi', '加炼乳（最常见）|With condensed milk (the usual)', 2, 0, 0, 0],
    ['Kopi C', '加淡奶和糖|With evaporated milk and sugar', 0, 2, 2, 0],
    ['Kopi Peng', '冰的，加炼乳|Iced, with condensed milk', 2, 0, 0, 1],
    ['Kopi Siew Dai', '少甜|Less sweet', 1, 0, 0, 0],
    ['Kopi Gau', '更浓|Stronger', 2, 0, 0, 0]
  ];
  H.item({
    id: 'kopi', room: 'world', e: '🇲🇾', n: '南洋咖啡（Kopi）|Nanyang kopi',
    what: '马来西亚、新加坡咖啡店（kopitiam）的传统咖啡。豆子常用罗布斯塔或利比里卡，和牛油或植物油、糖一起炒，用布袋过滤，又浓又香，再按客人要求加炼乳、淡奶、糖或冰。|The traditional coffee of Malaysian and Singapore coffee shops (kopitiam). Robusta or Liberica beans are often roasted with butter or margarine and sugar, brewed through a cloth sock, and made strong and fragrant, then finished with condensed milk, evaporated milk, sugar or ice as you order.',
    how: '炒豆时加的糖和油会焦糖化，包在豆子外面，带来深色、焦糖和烟熏香。细粉放在布袋里，用刚滚的水冲泡，再把咖啡从高处倒来倒去（“拉”），让它混匀、降温、起一点泡沫。点单的名字就是配方：O 是不加奶，C 是淡奶，Kosong 是不加糖，Peng 是加冰。|Sugar and fat added during roasting caramelise around the beans, giving a dark colour and caramel, smoky aromas. The fine grounds sit in a cloth sock and are brewed with just-boiled water, then the coffee is poured back and forth from a height ("pulled") to mix, cool and froth it a little. The order names are the recipe: O means no milk, C means evaporated milk, Kosong means no sugar, Peng means iced.',
    nums: [['豆子|Beans', '罗布斯塔或利比里卡，加油和糖炒|Robusta or Liberica, roasted with fat and sugar'], ['研磨|Grind', '细|Fine'], ['水|Water', '刚滚的水|Just-boiled water'], ['浸泡|Steep', '3–5 分钟（各店不同）|3–5 minutes (each shop differs)'], ['杯子|Cup', '厚瓷杯配碟|Thick china cup and saucer']],
    gear: '布袋（咖啡袜）、长嘴咖啡壶、厚瓷杯、炼乳或淡奶|Cloth sock filter, long-spout kopi pot, thick china cup, condensed or evaporated milk',
    method: ['把细咖啡粉放进布袋，挂在壶里。|Put the fine coffee in the cloth sock and hang it in the pot.', '冲入刚滚的水，泡几分钟。|Pour in just-boiled water and let it steep a few minutes.', '提起布袋，把咖啡在两个壶之间从高处倒来倒去几次。|Lift the sock out and pour the coffee between two pots from a height a few times.', '按点单准备杯子：炼乳、淡奶、糖或冰。|Prepare the cup for the order: condensed milk, evaporated milk, sugar or ice.', '倒入咖啡，搅匀。Kopi Peng 要倒在冰上。|Pour in the coffee and stir. For Kopi Peng, pour it over ice.'],
    fixes: [['太苦|Too bitter', '点 Kopi 或 Kopi C，加奶平衡；或泡短一点。|Order Kopi or Kopi C so milk balances it, or steep for less time.'], ['太甜|Too sweet', '说 “Siew Dai”（少甜）或 “Kosong”（不加糖）。|Ask for "Siew Dai" (less sweet) or "Kosong" (no sugar).']],
    year: 1920, place: ['马来西亚怡保|Ipoh, Malaysia', 4.6, 101.08],
    hist: '十九世纪末到二十世纪初，海南等地的华人移民在马来亚和新加坡开设咖啡店，用便宜的豆子加油和糖炒，做出浓香的南洋咖啡。怡保“白咖啡”则是用较少焦糖、以人造黄油炒的豆子，加炼乳的版本。|From the late 1800s to the early 1900s, Hainanese and other Chinese migrants opened coffee shops in Malaya and Singapore, roasting affordable beans with fat and sugar for a strong, fragrant brew. Ipoh "white coffee" is a version roasted with margarine and less caramel, served with condensed milk.',
    facts: ['“Kopi” 来自马来语，“O” 来自福建话的“乌”（黑），“C” 据说来自海南话或一个淡奶牌子的名字。|"Kopi" is Malay; "O" comes from the Hokkien word for black; "C" is said to come from Hainanese or an evaporated-milk brand name.', '在马来西亚，利比里卡豆仍在柔佛等地种植，香味很独特。|In Malaysia, Liberica is still grown, for example in Johor, and has a very distinctive aroma.'],
    safety: '“拉”咖啡时液体滚烫，要在大人或熟练的师傅手上做；小心长嘴壶溅出来。|Pulling the coffee involves very hot liquid; leave it to an adult or a skilled hand and watch for splashes from the long spout.',
    quiz: [['“Kopi O” 是什么？|What is "Kopi O"?', ['黑咖啡加糖|Black coffee with sugar', '加炼乳的咖啡|Coffee with condensed milk', '冰咖啡|Iced coffee'], 0, 'O 表示不加奶，默认有糖。|O means no milk; sugar is included unless you say otherwise.'], ['“Peng” 是什么意思？|What does "Peng" mean?', ['加冰|With ice', '加蛋|With egg', '不加糖|No sugar'], 0, 'Peng 是冰。|Peng means iced.'], ['南洋咖啡豆为什么颜色特别深、带焦糖香？|Why are kopi beans so dark with a caramel smell?', ['炒的时候加了油和糖|They are roasted with fat and sugar', '用了很热的水|Very hot water is used', '加了巧克力|Chocolate is added'], 0, '糖和油在炒的时候焦糖化，包住豆子。|Sugar and fat caramelise around the beans in the roaster.']],
    wiki: ['Kopi', '南洋咖啡'], media: 'kopi tiam coffee sock',
    ctrl: { n: '点什么？|What do you order?', min: 0, max: 6, step: 1, val: 2, names: KOPI.map(function (k) { return k[0]; }) },
    out: function (v) { var k = KOPI[v]; return [['意思|Means', k[1]], ['甜度|Sweetness', k[0] === 'Kopi O Kosong' ? '0|0' : k[0] === 'Kopi Siew Dai' ? '少|Low' : '甜|Sweet'], ['冷热|Hot or iced', k[5] ? '冰|Iced' : '热|Hot']]; },
    chain: ['加糖炒豆|Sugar-roasted beans', '布袋冲泡|Cloth sock brew', '拉咖啡|Pulling', '按点单调|Made to order'],
    view: { cam: [2.8, 2.9, 6.2], at: [0, 1.5, 0.3] }, powerAt: 1,
    steps: [
      { c: '传统南洋咖啡豆用罗布斯塔或利比里卡，和油、糖一起炒，表面亮亮的、颜色很深。|Traditional kopi beans are Robusta or Liberica, roasted with fat and sugar, so they are glossy and very dark.', chain: 0, cam: [0.6, 2.2, 4.6], at: [-0.8, 0.5, 1.2], d: 6 },
      { c: '细粉放进布袋，挂在长嘴壶里，冲入刚滚的水，泡几分钟。|The fine grounds go into the cloth sock inside the long-spout pot, and just-boiled water is poured in to steep.', chain: 1, d: 7 },
      { c: 'X 光：热水穿过布袋，把咖啡溶出来，布袋挡住细粉。|X-ray: hot water passes through the cloth and dissolves the coffee, while the cloth holds back the fine grounds.', chain: 1, xray: true, d: 7 },
      { c: '把咖啡从高处倒进另一个壶，来回几次：混匀、降一点温，还起一点泡沫。|The coffee is poured from a height into another pot and back a few times: it mixes, cools a little and froths.', chain: 2, cam: [3.2, 3.2, 6.8], at: [0.3, 2.0, 0.3], d: 7 },
      { c: '按点单调好：看滑块的名字，杯里会加炼乳、淡奶、糖或冰。|Made to order: the name on the slider decides whether condensed milk, evaporated milk, sugar or ice goes into the cup.', chain: 3, cam: [2.4, 2.5, 5.0], at: [0.6, 0.7, 1.0], d: 8 }
    ],
    sound: 'pour', loud: function (S) { return S.step === 1 || S.step === 3 ? 0.6 : 0.05; },
    build: function (K, S) {
      var M = K.m, CM = C.mats(K);
      K.room('counter', { top: '#e9e2d4', tile: '#d9efe4' });
      var Z = 0.3, steel = M.steel();
      function pot(pos) {
        var g = K.group(pos);
        K.lathe([[0.001, 0], [0.5, 0], [0.55, 0.06], [0.58, 1.3], [0.6, 1.36]], steel, null, { p: g, shell: true });
        K.tube([[0.4, 0.15, 0], [0.75, 0.4, 0], [0.95, 1.0, 0], [1.05, 1.4, 0]], 0.06, steel, { p: g, seg: 40 });
        K.tube([[-0.56, 1.15, 0], [-0.85, 1.1, 0], [-0.88, 0.45, 0], [-0.56, 0.35, 0]], 0.05, M.black(), { p: g, seg: 30 });
        var tip = K.group([1.07, 1.45, 0], { p: g });
        var lq = K.liquid([0, 0.05, 0], 0.54, 1.2, '#2a140a', { p: g });
        C.dull(lq);
        return { g: g, lq: lq, tip: tip };
      }
      var p1 = pot([-0.55, 0, Z - 0.2]), p2 = pot([1.0, 0, Z - 0.6]);
      p2.g.rotation.y = Math.PI;
      /* cloth sock with a ring and long handle */
      var sock = K.group([-0.55, 1.4, Z - 0.2]);
      K.torus(0.34, 0.025, steel, [0, 0, 0], { p: sock, rx: Math.PI / 2 });
      K.lathe([[0.34, 0], [0.32, -0.3], [0.22, -0.75], [0.001, -0.9]], M.fabric('#efe5cf'), null, { p: sock, shell: true });
      K.rod([0.34, 0, 0], [1.1, 0.45, 0], 0.03, steel, { p: sock });
      var sg = K.cyl(0.25, 0.08, 0.5, CM.grounds, [0, -0.55, 0], { p: sock });
      K.label('布袋（咖啡袜）|Cloth sock', [0.2, 1.9, Z], { from: 1, to: 2 });
      var pull = C.pour(K, '#4a2412'), pullFrom = new T.Vector3(), pullTo = new T.Vector3();
      /* beans on a plate (sugar-roasted: glossy, very dark) */
      var plate = K.group([-0.9, 0, Z + 1.1]);
      K.cyl(0.55, 0.45, 0.06, M.ceramic('#f4f1ea'), [0, 0.03, 0], { p: plate });
      var bm = M.gloss('#24130a', { own: true });
      for (var b = 0; b < 22; b++) C.bean(K, bm, [Math.cos(b * 2.4) * 0.38 * Math.sqrt((b + 1) / 22), 0.1 + (b % 3) * 0.02, Math.sin(b * 2.4) * 0.38 * Math.sqrt((b + 1) / 22)], 0.085, [rnd(b) * 3, rnd(b + 1) * 6, rnd(b + 2) * 3], { p: plate });
      K.label('加油和糖炒的豆|Beans roasted with fat & sugar', [-0.9, 0.5, Z + 1.1], { to: 0 });
      /* the kopitiam cup and what goes in it */
      var cup = C.cup(K, [0.9, 0, Z + 1.1], 0.42, 0.55);
      var cond = K.cyl(0.26, 0.26, 0.07, M.gloss('#f3e6c8', { own: true }), [0.9, 0.17, Z + 1.1]);
      var sugar = K.group([0.9, 0.7, Z + 1.55]);
      K.box(0.12, 0.12, 0.12, M.matte('#ffffff'), [0, 0, 0], { p: sugar, r: 0.01 }); K.box(0.12, 0.12, 0.12, M.matte('#ffffff'), [0.15, 0, 0.05], { p: sugar, r: 0.01, ry: 0.4 });
      var evap = K.particles(30, '#fbf3e2', 0.09, function (i, v, S2) { if (!(S2.step === 4 && k[4])) return false; var a = rnd(i) * 6.28 + S2.t * 2, r = rnd(i + 1) * 0.3; v.set(0.9 + Math.cos(a) * r, 0.2 + lvlK * 0.35 + 0.02, Z + 1.1 + Math.sin(a) * r); }, { o: 0.9 });
      var glass = C.cup(K, [0.9, 0, Z + 1.1], 0.42, 0.95, { glass: true, saucer: false });
      var ice = K.group([0.9, 0, Z + 1.1]);
      for (var c = 0; c < 4; c++) K.box(0.2, 0.18, 0.2, M.glass('#ffffff', 0.55), [Math.cos(c * 1.7) * 0.12, 0.3 + c * 0.16, Math.sin(c * 1.7) * 0.12], { p: ice, r: 0.04, ry: c, rx: c * 0.6 });
      K.label('点的饮料|Your order', [0.9, 1.25, Z + 1.1], { from: 4 });
      var cc = new T.Color(), k = KOPI[2], lvlK = 0;
      K.particles(30, '#4ab3ff', 0.07, function (i, v, S2) { if (!S2.xray || S2.step !== 2) return false; var u = H.frac(S2.t * 0.4 + rnd(i)), a = rnd(i + 1) * 6.28, r = (0.3 - u * 0.2); v.set(-0.55 + Math.cos(a) * r, 1.35 - u * 0.85, Z - 0.2 + Math.sin(a) * r); }, { tex: 'spark', o: 1 });
      K.on(function () {
        k = KOPI[S.v];
        var iced = !!k[5];
        p1.lq.set(S.step >= 1 ? (S.step === 3 ? 0.8 - 0.4 * Math.abs(Math.sin(S.f * Math.PI * 2)) : 0.8) : 0.001, 0.01, S.t);
        p1.lq.g.visible = S.step >= 1;
        C.brewColor(p1.lq.mat.color, S.step === 1 ? 0.3 + S.f * 0.6 : 0.95, null);
        p2.lq.set(S.step === 3 ? 0.4 * Math.abs(Math.sin(S.f * Math.PI * 2)) + 0.05 : 0.001, 0.02, S.t); p2.lq.g.visible = S.step === 3;
        p2.lq.mat.color.copy(p1.lq.mat.color);
        sock.visible = S.step >= 1 && S.step < 3; sg.visible = sock.visible;
        /* pulling: pot 2 lifted high, stream between */
        var lift = S.step === 3 ? Math.sin(S.f * Math.PI) : 0;
        p2.g.position.y = lift * 1.6; p2.g.rotation.z = -lift * 0.9;
        p2.g.updateMatrixWorld(true); p2.tip.getWorldPosition(pullFrom);
        pullTo.set(-0.5, 1.3, Z - 0.2);
        pull.set(pullFrom, pullTo, lift > 0.35 ? 1 : 0, 0.04);
        /* cup */
        cup.g.visible = !iced; glass.g.visible = ice.visible = iced && S.step === 4;
        var pourU = S.step === 4 ? clamp((S.f - 0.25) * 2) : 0;
        lvlK = pourU;
        cond.visible = !iced && k[2] > 0 && S.step === 4 && pourU < 0.15; cond.scale.y = k[2] / 2;
        sugar.visible = S.step === 4 && k[3] > 0 && pourU < 0.3;
        var col = C.brewColor(cc, k[0] === 'Kopi Gau' ? 1 : 0.92, null);
        if (k[2]) col.lerp(new T.Color('#c9935e'), 0.32 * k[2] / 2);
        if (k[4]) col.lerp(new T.Color('#b98a5c'), 0.35);
        var tgt = iced ? glass : cup;
        tgt.fill(pourU * (iced ? 0.8 : 0.85), 0.004, S.t); tgt.mat.color.copy(col); tgt.topMat.color.copy(col).lerp(new T.Color('#c69a6a'), 0.25);
        (iced ? cup : glass).fill(0, 0, 0);
      });
    }
  });
})();
