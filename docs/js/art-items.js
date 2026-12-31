/* Coffee 360 V2.1 — attach the pour-model trainer to the latte art lessons that have a timeline.
   Lessons with a trainer drop the old drawn-shape 3D demo: their steps, method and numbers come from the same timeline. */
(function () {
  'use strict';
  var H = window.H360, AP = H.ArtPatterns, A = H.ArtSim;
  if (!AP || !A) return;
  var TOOLW = { jug: '拉花缸|Pitcher', sauce: '酱瓶|Sauce bottle', pick: '拉花针|Pick', spoon: '勺子|Spoon', dropper: '滴管|Dropper' };
  function zh(s) { s = String(s); var k = s.indexOf('|'); return k < 0 ? s : s.slice(0, k); }
  function en(s) { s = String(s); var k = s.indexOf('|'); return k < 0 ? s : s.slice(k + 1); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function nums(m) {
    if (m.tool !== 'jug') return ['', ''];
    if (m.lift) return ['（停流）', ' (no flow)'];
    var g = Array.isArray(m.gap) ? m.gap : [m.gap, m.gap], q = Array.isArray(m.flow) ? m.flow : [m.flow, m.flow], t = Array.isArray(m.tilt) ? m.tilt : [m.tilt, m.tilt];
    function rg(a, u) { return Math.abs(a[0] - a[1]) < 0.05 ? r1(a[0]) + u : r1(a[0]) + '→' + r1(a[1]) + u; }
    var w = m.wig ? ['，摆动 ' + r1(m.wig.amp * 2) + ' cm × ' + m.wig.hz + ' Hz', ', wiggle ' + r1(m.wig.amp * 2) + ' cm × ' + m.wig.hz + ' Hz'] : ['', ''];
    return ['（高度 ' + rg(g, ' cm') + '，流量 ' + rg(q, ' ml/s') + '，杯子 ' + rg(t, '°') + w[0] + '，约 ' + r1(m.dur) + ' 秒）', ' (height ' + rg(g, ' cm') + ', flow ' + rg(q, ' ml/s') + ', cup ' + rg(t, '°') + w[1] + ', about ' + r1(m.dur) + ' s)'];
  }
  AP.list.forEach(function (sp) {
    var it = H.byId[sp.id];
    if (!it) return;
    it.trainer = sp;
    var TL = A.compile(sp, {});
    it.method = sp.moves.map(function (m, i) { var n = nums(m); return (i + 1) + '. ' + zh(m.n) + '：' + zh(m.cue) + n[0] + '|' + (i + 1) + '. ' + en(m.n) + ': ' + en(m.cue) + n[1]; });
    it.steps = sp.moves.map(function (m) { return { c: zh(TOOLW[m.tool] || m.tool) + ' · ' + zh(m.n) + '|' + en(TOOLW[m.tool] || m.tool) + ' · ' + en(m.n) }; });
    it.nums = [['奶温|Milk temperature', '55–65 °C'], ['示范杯|Demonstration cup', A.SETUP.cupName], ['拉花缸|Pitcher', A.SETUP.jugName],
      ['全程|Whole demonstration', '约 ' + r1(TL.T) + ' 秒|about ' + r1(TL.T) + ' s'], ['状态|Status', '尚待实杯验证|Pending real-cup validation']];
    it.gear = sp.kind === 'etch' ? '意式咖啡机、拉花缸、宽口杯、巧克力酱瓶、拉花针|Espresso machine, pitcher, wide cup, chocolate sauce bottle, etching pick' : '意式咖啡机、350 ml 尖嘴拉花缸、宽口拿铁杯|Espresso machine, 350 ml pointed-spout pitcher, wide latte cup';
    it.v21 = true;
  });
  /* lesson-specific quiz from each lesson's own moves: its method, one key move and one mistake with its fix.
     Wrong answers come from other lessons' moves, so every prompt names this lesson and differs from the others. */
  var KINDQ = { free: '自由倒（只用拉花缸）|Free pour (pitcher only)', etch: '巧克力雕花（酱瓶和拉花针）|Chocolate etching (sauce and pick)', colour: '彩色奶泡装饰|Coloured foam decoration', sculpt: '3D 奶泡雕塑（勺子堆高）|3D foam sculpting (spooned up)' };
  var KEYS = Object.keys(KINDQ), all = AP.list.filter(function (sp) { return H.byId[sp.id]; });
  function pickMove(sp, k) { var ms = sp.moves.filter(function (m) { return m.n && m.cue && !/^打底|^靠近液面/.test(m.n); }); return ms[Math.min(ms.length - 1, k)] || sp.moves[0]; }
  function others(i, f, ex) { var out = [], j = 1; while (out.length < 2 && j < all.length * 3) { var v = f(all[(i + j * 7) % all.length]); if (v && out.indexOf(v) < 0 && v !== ex) out.push(v); j++; } return out; }
  all.forEach(function (sp, i) {
    var it = H.byId[sp.id], nm = sp.n, key = pickMove(sp, 0), mm = sp.moves.filter(function (m) { return m.fail && m.fix && m !== key; }), mis = mm[Math.floor(mm.length / 2)] || key;
    var k0 = KINDQ[sp.kind], kw = KEYS.filter(function (k) { return k !== sp.kind; }).slice(0, 2).map(function (k) { return KINDQ[k]; });
    var cueW = others(i, function (o) { return pickMove(o, 0).cue; }, key.cue), fixW = others(i, function (o) { var x = o.moves.filter(function (m) { return m.fix; }); return x.length ? x[Math.floor(x.length / 2)].fix : null; }, mis.fix);
    it.quiz = [
      [zh(nm) + '属于哪一类拉花？|Which kind of latte art is the ' + en(nm) + '?', [k0].concat(kw), 0, zh(KINDQ[sp.kind]) + '：这一课的每一个动作都用这种方法。|' + en(KINDQ[sp.kind]) + ': every move in this lesson uses this method.'],
      [zh(nm) + '：“' + zh(key.n) + '”这一步要做什么？|' + en(nm) + ': what do you do in the step "' + en(key.n) + '"?', [key.cue].concat(cueW), 0, '这是示范里这一步的做法（尚待实杯验证）。|This is how the demonstration does this step (pending real-cup validation).'],
      [zh(nm) + '：如果“' + zh(mis.fail) + '”，该怎么改？|' + en(nm) + ': if "' + en(mis.fail) + '", what should you change?', [mis.fix].concat(fixW), 0, '在“' + zh(mis.n) + '”这一步常见。|A common problem in the step "' + en(mis.n) + '".']
    ];
  });
})();
