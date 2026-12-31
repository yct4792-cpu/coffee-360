// node tools/fill-audit.cjs <Motion-audit.csv> <verify.json> <out.csv>
// Fills Evidence, CorrectedCue and Validation for every V1 move row, pointing it at the V2.1 timeline move that replaces it.
global.window = global; const path = require('path'), fs = require('fs');
for (const f of ['art-sim.js', 'art-patterns.js', 'art-patterns2.js']) require(path.join(__dirname, '../src/js', f));
const AP = H360.ArtPatterns, A = H360.ArtSim;
const [inp, vj, out] = process.argv.slice(2), V = fs.existsSync(vj) ? JSON.parse(fs.readFileSync(vj, 'utf8')) : {};
function parse(line) { const r = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { r.push(cur); cur = ''; } else cur += c; } r.push(cur); return r; }
const lines = fs.readFileSync(inp, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean), head = parse(lines[0]);
const SRC = { 'clive-heart': 'Clive Coffee heart guide', 'clive-mistakes': 'Clive Coffee top 6 mistakes', 'prima-guide': 'Prima Coffee complete guide', 'prima-video': 'Prima Coffee video overview (not frame-compared)', 'flower-study': 'V2.1 Flower.html shape study (not a measured pour)' };
function en(s) { s = String(s || ''); const k = s.indexOf('|'); return k < 0 ? s : s.slice(k + 1); }
function r1(v) { return Math.round(v * 10) / 10; }
function nums(m) { if (m.tool !== 'jug') return m.tool + (m.strokes ? ', ' + m.strokes.length + ' strokes' : ''); if (m.lift) return 'no flow'; const g = [].concat(m.gap), q = [].concat(m.flow), t = [].concat(m.tilt); return 'gap ' + g.map(r1).join('→') + ' cm, flow ' + q.map(r1).join('→') + ' ml/s, cup ' + t.map(r1).join('→') + '°' + (m.wig ? ', wiggle ' + r1(m.wig.amp * 2) + ' cm × ' + m.wig.hz + ' Hz' : '') + ', ' + r1(m.dur) + ' s'; }
const byPat = {}; lines.slice(1).forEach(l => { const r = parse(l); (byPat[r[0]] = byPat[r[0]] || []).push(r); });
const rows = [head.join(',')];
for (const [id, list] of Object.entries(byPat)) {
  const sp = AP.byId(id), ms = sp ? sp.moves : [], v = V[id];
  let cutI = -1; if (sp && sp.kind === 'free') for (let i = ms.length - 1; i > 1; i--) if (/lift and thin/i.test(en(ms[i].n))) { cutI = i; break; }
  const design = ms.map((m, i) => i).filter(i => i > 1 && (cutI < 0 || i < cutI));
  list.forEach((r, k) => {
    const name = r[3] || '', last = k === list.length - 1;
    let j;
    if (k === 0) j = 0; else if (/drop|lower|white circle|fill nearly/i.test(name) && k === 1) j = 1;
    else if (last && sp && sp.kind === 'free') { j = cutI >= 0 ? cutI + 1 : ms.length - 2; }
    else { const f = list.length > 3 ? (k - 2) / Math.max(1, list.length - 4) : 0; j = design.length ? design[Math.min(design.length - 1, Math.round(f * (design.length - 1)))] : ms.length - 1; }
    /* prefer a V2.1 move whose name shares a key word with the V1 move (neck, head, beak, wing, leaf, layer, dots, petals...) */
    const kw = (name.toLowerCase().match(/neck|head|beak|wing|leaf|leaves|layer|dot|petal|spiral|ring|ear|face|whisker|ray|tail|body|heart|bud|centre|muzzle|star|valley|sweep|colour|foam/g) || []);
    if (kw.length && k > 0) { const hit = ms.findIndex((mm, i) => i > 1 && kw.some(w => en(mm.n).toLowerCase().indexOf(w.replace(/s$/, '')) >= 0)); if (hit > 0) j = hit; }
    const m = ms[j] || {};
    const pc = v ? Object.entries(v.checks).filter(([, c]) => !c.pass).map(([n]) => n) : null;
    r[12] = sp ? (sp.src || []).map(s => SRC[s] || s).join('; ') + (sp.concept ? '; no matching professional demonstration found (concept)' : '') : 'lesson not found';
    r[13] = sp ? 'V2.1 move ' + (j + 1) + ' "' + en(m.n) + '": ' + en(m.cue) + ' [' + nums(m) + ']' : '';
    r[14] = !sp ? 'NOT MAPPED' : (v ? (pc.length ? 'SIM-FAIL (' + pc.join(' ') + ')' : 'SIM-CHECKED') : 'SIM-UNTESTED') + '; ' + (sp.concept ? 'CONCEPT 示意; ' : '') + 'PENDING real-cup validation 尚待实杯验证';
    rows.push(r.map(x => /[",\n]/.test(x) ? '"' + String(x).replace(/"/g, '""') + '"' : x).join(','));
  });
}
fs.writeFileSync(out, '\uFEFF' + rows.join('\n') + '\n');
console.log('rows', rows.length - 1);
