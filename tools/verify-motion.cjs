// Movement verification for the V2.1 pour model (no browser).
// node tools/verify-motion.cjs [id,id...] [--json out.json]
// Every check here tests the model against itself and against simple physical rules. None of it is a real-cup test.
global.window = global;
const path = require('path'), fs = require('fs');
for (const f of ['art-sim.js', 'art-patterns.js', 'art-patterns2.js']) require(path.join(__dirname, '../src/js', f));
const A = H360.ArtSim, AP = H360.ArtPatterns, N = A.N, CELL = A.CELL, R = A.CUP.R;
const args = process.argv.slice(2), ji = args.indexOf('--json');
const ids = args[0] && !args[0].startsWith('--') ? args[0].split(',') : AP.list.map(p => p.id);
function sum(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s * CELL * CELL; }
function maxDiff(a, b) { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; }
function mirrorX(a) { const o = new Float32Array(a.length); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) o[j * N + i] = a[j * N + (N - 1 - i)]; return o; }
function cellXY(k) { return [((k % N) + 0.5) * CELL - R, (((k / N) | 0) + 0.5) * CELL - R]; }
const out = {};
for (const id of ids) {
  const sp = AP.byId(id); if (!sp) { console.log(id, 'not found'); continue; }
  const r = { id, kind: sp.kind, moves: sp.moves.length, checks: {} }, C = r.checks;
  const run = new A.Run(sp, {}), TL = run.TL, T = TL.T;
  /* 1. step through the whole pour at the model step, checking each instant */
  let jumps = 0, maxStep = 0, clip = 0, raised = 0, flowSteps = 0, volBad = 0, remote = 0, whiteNoFlow = 0, chocNoSauce = 0, spill = false, outside = 0;
  let prev = null, prevW = null, prevC = 0, prevWm = 0, prevV = 0;
  for (let t = 0; t <= T + 1e-9; t += A.DT * 3) {
    const F = run.at(t), s = run.state(t), Wm = sum(F.W), Cm = sum(F.C), V = F.v;
    const pt = s.tool === 'jug' ? (s.lip ? [s.lip[0], s.lip[1], s.lip[2]] : null) : [s.tip[0], s.tip[1], s.contact ? 0 : 1];
    if (prev && pt && prev.tool === s.tool) { const d = Math.hypot(pt[0] - prev.p[0], pt[1] - prev.p[1], pt[2] - prev.p[2]), sp_ = d / (A.DT * 3); maxStep = Math.max(maxStep, sp_); if (sp_ > 60) jumps++; }
    if (s.tool === 'jug') { if (s.q > 0.05) { flowSteps++; if (s.clear === false) clip++; if (s.gapRaised) raised++; } }
    else if (Math.hypot(s.tip[0], s.tip[1]) > A.bAt(s.sf, s.tip[0], s.tip[1]) + 0.05) outside++;
    if (prev) {
      if (s.q <= 0.05 && prev.q <= 0.05 && V > prevV + 1e-6) volBad++;
      const foamTool = t => (t.tool === 'dropper' || t.tool === 'spoon') && t.contact; /* tinted or spooned foam is put on by hand */
      if (s.q <= 0.05 && prev.q <= 0.05 && !foamTool(s) && !foamTool(prev) && Wm > prevWm * 1.01 + 0.05) whiteNoFlow++;
      if (!(s.tool === 'sauce' && s.contact) && !(prev.tool === 'sauce' && prev.contact) && Cm > prevC * 1.01 + 0.05) chocNoSauce++;
      if (s.tool === 'jug' && s.q > 0.05 && s.land && prevW) { /* new white must appear near the stream */
        for (let k = 0; k < F.W.length; k += 2) if (F.W[k] - prevW[k] > 0.3) { const c = cellXY(k); if (Math.hypot(c[0] - s.land[0], c[1] - s.land[1]) > 3.2) { remote++; break; } }
      }
    }
    if (s.sf.spill) spill = true;
    prev = { p: pt || (prev && prev.p), tool: s.tool, q: s.q, contact: s.contact }; prevW = Float32Array.from(F.W); prevC = Cm; prevWm = Wm; prevV = V;
  }
  C.noJumps = { pass: jumps === 0, maxSpeed_cm_s: +maxStep.toFixed(1) };
  C.pitcherClearsRim = { pass: clip === 0, stepsWithFlow: flowSteps, stepsHeightRaisedToClear: raised };
  C.toolInsideCup = { pass: outside === 0 };
  C.noVolumeWithoutFlow = { pass: volBad === 0 };
  C.noWhiteWithoutFlow = { pass: whiteNoFlow === 0 };
  C.noChocolateWithoutSauce = { pass: chocNoSauce === 0 };
  C.whiteOnlyNearStream = { pass: remote === 0, framesWithRemoteWhite: remote };
  C.noSpill = { pass: !spill };
  const Fend = run.at(T), st = A.stats(Fend), Wend = Float32Array.from(Fend.W);
  r.final = { area_cm2: +st.area.toFixed(2), cx: +st.cx.toFixed(2), cy: +st.cy.toFixed(2), sym: +st.sym.toFixed(3), poured_ml: Math.round(Fend.v), seconds: +T.toFixed(1) };
  /* 2. deterministic replay and seeking */
  const r2 = new A.Run(sp, {}); r2.at(T * 0.7); r2.at(T * 0.2); const Fb = r2.at(T);
  const r3 = new A.Run(sp, {}); const Fc = r3.at(T);
  C.replayDeterministic = { pass: maxDiff(Wend, Fb.W) < 1e-5 && maxDiff(Wend, Fc.W) < 1e-5 && maxDiff(Fend.C, Fc.C) < 1e-5, maxDiff: +Math.max(maxDiff(Wend, Fb.W), maxDiff(Wend, Fc.W)).toExponential(1) };
  /* 3. left hand mirrors the design */
  const L = new A.Run(sp, { left: true }).at(T);
  const mi = A.iou(mirrorX(L.W), Wend), mc = sp.kind === 'etch' ? A.iou(mirrorX(L.C), Fend.C) : 1;
  C.leftHandMirrors = { pass: mi > 0.97 && mc > 0.97, iou: +mi.toFixed(3) };
  /* 4. changing the pitcher position changes the result (free pours) or moves the base (etching) */
  if (sp.kind === 'sculpt') { /* raised foam: the height comes from the spoon and from how stiff the foam is */
    const hmax = F => { let m = 0; for (const v of F.Hh) m = Math.max(m, v); return m; };
    const h0 = hmax(Fend), hr = hmax(new A.Run(sp, { tex: 0 }).at(T));
    C.runnyFoamStandsLower = { pass: hr < h0 * 0.7, height_cm: +h0.toFixed(2), runny_cm: +hr.toFixed(2) };
    C.raisedFoamPresent = { pass: h0 > 1.2, height_cm: +h0.toFixed(2) };
    const offB = new A.Run(sp, { aimOff: [1, 0] }), Tb = offB.TL.moves[3].t1, b0 = A.stats(new A.Run(sp, {}).at(Tb)), b1 = A.stats(offB.at(Tb));
    C.aimRight1cmMovesPouredBase = { pass: b1.cx - b0.cx > 0.4, shift_cm: +(b1.cx - b0.cx).toFixed(2) };
    r.pass = Object.values(C).every(c => c.pass); out[id] = r;
    const fl = Object.entries(C).filter(([, c]) => !c.pass).map(([k, c]) => k + ' ' + JSON.stringify(c));
    console.log((r.pass ? 'PASS ' : 'FAIL ') + id.padEnd(24) + JSON.stringify(r.final) + (fl.length ? '\n   ' + fl.join('\n   ') : ''));
    continue;
  }
  const off = new A.Run(sp, { aimOff: [1, 0] }).at(T), so = A.stats(off), dx = so.cx - st.cx;
  C.aimRight1cmMovesDesign = { pass: dx > 0.5 && dx < 1.5, shift_cm: +dx.toFixed(2), iouWithCorrect: +A.iou(off.W, Wend).toFixed(3) };
  /* 5. wrong pours give wrong results */
  const hi = new A.Run(sp, { gapAdd: 2.5 }).at(T), sh = A.stats(hi);
  C.tooHighGivesLessWhite = { pass: sh.area < st.area * 0.5, area_cm2: +sh.area.toFixed(2), ofCorrect: +(sh.area / Math.max(1e-6, st.area)).toFixed(2) };
  const fr = new A.Run(sp, { flowK: 1.5 }), ff = fr.at(fr.TL.T), sfast = A.stats(ff), sf2 = fr.state(fr.TL.T - 1e-3);
  C.tooFastChangesResult = { pass: A.iou(ff.W, Wend) < 0.85 || sf2.sf.spill || sf2.fill > 0.9, iouWithCorrect: +A.iou(ff.W, Wend).toFixed(3), fill: +sf2.fill.toFixed(2), spill: !!sf2.sf.spill };
  const ru = new A.Run(sp, { tex: 0 }).at(T), dr = new A.Run(sp, { tex: 4 }).at(T);
  C.milkTextureChangesResult = { pass: A.iou(ru.W, Wend) < 0.9 && A.iou(dr.W, Wend) < 0.95, runnyIou: +A.iou(ru.W, Wend).toFixed(3), dryIou: +A.iou(dr.W, Wend).toFixed(3) };
  if (sp.kind === 'free') C.endsWithWhite = { pass: st.area > 4, area_cm2: +st.area.toFixed(2) };
  /* pattern-specific checks from the V2.1 package */
  if (id === 'art-etch-flower') {
    const pk = TL.moves[TL.moves.length - 1], Fh = new A.Run(sp, {}).at(pk.t0 + (pk.t1 - pk.t0) * 0.5);
    let petals = 0, dots = 0; const res = [];
    AP.ringPts(8, 0.6).forEach((p, i) => { const a = Math.atan2(p[1], p[0]), inn = [Math.cos(a) * 0.38 * R, Math.sin(a) * 0.38 * R];
      const gi = x => (x + R) / CELL - 0.5, c = A.samp(Fh.C, gi(inn[0]), gi(inn[1])); const isPetal = c > 0.25; isPetal ? petals++ : dots++; res.push(isPetal ? 'P' : 'D'); });
    C.flowerHalfway4Petals4Dots = { pass: petals === 4 && dots === 4 && res.slice(0, 4).join('') === 'PPPP', order_from_12: res.join('') };
    const cen = A.samp(Fend.C, (0 + R) / CELL - 0.5, (0 + R) / CELL - 0.5); C.flowerCentreDotKept = { pass: cen > 0.4, choc: +cen.toFixed(2) };
  }
  if (id === 'art-choc-web') {
    const pk = sp.moves[sp.moves.length - 1], ok = pk.strokes.length === 8 && pk.strokes.every((s, i) => { const th = i * Math.PI / 8, a = s.P[0], b = s.P[1], e = [Math.cos(th) * 0.84, Math.sin(th) * 0.84];
      const fw = Math.hypot(a[0] - e[0], a[1] - e[1]) < 1e-9 && Math.hypot(b[0] + e[0], b[1] + e[1]) < 1e-9, bw = Math.hypot(a[0] + e[0], a[1] + e[1]) < 1e-9 && Math.hypot(b[0] - e[0], b[1] - e[1]) < 1e-9; return i % 2 ? bw : fw; });
    const sm = sp.moves[sp.moves.length - 2]; let turns = 0; const P = sm.strokes[0].P; for (let i = 1; i < P.length; i++) { let d = Math.atan2(P[i][1], P[i][0]) - Math.atan2(P[i - 1][1], P[i - 1][0]); if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI; turns += d / (2 * Math.PI); }
    C.webEightDiameters22_5deg = { pass: ok }; C.webSpiralFourTurns = { pass: Math.abs(turns - 4) < 0.02, turns: +turns.toFixed(2) };
  }
  r.pass = Object.values(C).every(c => c.pass);
  out[id] = r;
  const fails = Object.entries(C).filter(([, c]) => !c.pass).map(([k, c]) => k + ' ' + JSON.stringify(c));
  console.log((r.pass ? 'PASS ' : 'FAIL ') + id.padEnd(24) + JSON.stringify(r.final) + (fails.length ? '\n   ' + fails.join('\n   ') : ''));
}
if (ji >= 0) fs.writeFileSync(args[ji + 1], JSON.stringify(out, null, 1));
