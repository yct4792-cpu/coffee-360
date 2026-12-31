/* Browser QA for every lesson (headless Chromium, phone 390x844, software WebGL).
   node tools/qa-run.cjs <out.csv> [--nogl] [ids]
   Per lesson and per language mode: page renders with its title, no page errors, no sideways overflow.
   With WebGL: the 3D scene or the latte art trainer starts, play/pause and next step respond.
   With --nogl: the step panel works (next moves the caption) and no 3D controls remain.
   Quiz: a wrong tap counts once and a second tap changes nothing.
   A model test does not check pixels by eye; screenshots are saved for review. */
const launch = require('./browser');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../src'), args = process.argv.slice(2), out = args[0], nogl = args.includes('--nogl');
const only = args.find((a, i) => i > 0 && !a.startsWith('--'));
const SHOT = path.resolve(__dirname, '../test/qa' + (nogl ? '-nogl' : '')) + '/'; fs.mkdirSync(SHOT, { recursive: true });
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  if (nogl) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  const pg = await ctx.newPage(); let errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + port + '/index.html');
  let ids = await pg.evaluate(() => window.H360.items.filter(i => !i.special).map(i => i.id)); if (only) ids = only.split(',');
  const rows = [];
  for (const id of ids) {
    const r = { id }; const notes = [];
    for (const L of (nogl ? ['zh', 'en', 'both'] : ['both'])) {
      errs = [];
      await pg.evaluate(L => { document.querySelector('#langs button[data-l="' + L + '"]').click(); }, L);
      await pg.evaluate(id => { location.hash = '#i-' + id; }, id); await pg.waitForTimeout(L === 'zh' ? 350 : 150);
      const st = await pg.evaluate((L) => {
        const h1 = document.querySelector('#view h1'), it = window.H360.byId[location.hash.slice(3)];
        const vis = el => el && getComputedStyle(el).display !== 'none' && el.offsetParent !== null;
        const zh = h1 && h1.querySelector('.zh'), en = h1 && h1.querySelector('.en');
        const shown = L === 'zh' ? vis(zh) && !vis(en) : L === 'en' ? vis(en) && !vis(zh) : vis(zh) && vis(en);
        return { title: !!h1 && h1.textContent.trim().length > 1, shown, over: document.documentElement.scrollWidth - innerWidth, steps: it.steps.length, quiz: it.quiz.length, trainer: !!it.trainer };
      }, L);
      r[L] = st.title && st.shown && st.over <= 1 && !errs.length ? 'PASS' : 'FAIL';
      if (r[L] === 'FAIL') notes.push(L + ': ' + (!st.shown ? 'language not shown; ' : '') + (st.over > 1 ? 'overflow ' + st.over + 'px; ' : '') + errs.slice(0, 2).join(' / '));
      r.steps = st.steps; r.quiz = st.quiz; r.trainer = st.trainer; r.over = Math.max(r.over || 0, st.over);
    }
    /* controls */
    errs = [];
    let ctl = 'FAIL', gl = nogl ? 'N/A' : 'FAIL', fb = nogl ? 'FAIL' : 'N/A';
    try {
      if (r.trainer) {
        const t = await pg.evaluate(async () => { const tr = window.H360.current && window.H360.current.trainer; if (!tr) return null; tr.play(false); const a = tr.state().t;
          document.getElementById('aNext').click(); const b = tr.state().t; document.getElementById('aPP').click(); await new Promise(r => setTimeout(r, 300)); const c = tr.state().t; document.getElementById('aPP').click(); return { a, b, c }; });
        if (t) { ctl = t.b > t.a && t.c > t.b ? 'PASS' : 'FAIL'; if (!nogl) gl = 'PASS'; else fb = 'PASS'; if (ctl === 'FAIL') notes.push('trainer controls ' + JSON.stringify(t)); }
        else notes.push('trainer missing');
      } else if (!nogl) {
        const t = await pg.evaluate(async () => { const s = window.H360.current; if (!s) return null; const a = s.S.step; document.getElementById('nx').click(); await new Promise(r => setTimeout(r, 120)); const b = s.S.step; document.getElementById('pp').click(); const p1 = s.st.playing; document.getElementById('pp').click(); const p2 = s.st.playing; return { a, b, p1, p2 }; });
        if (t) { gl = 'PASS'; ctl = t.b === t.a + 1 && t.p1 !== t.p2 ? 'PASS' : 'FAIL'; if (ctl === 'FAIL') notes.push('3D controls ' + JSON.stringify(t)); } else notes.push('3D did not start');
      } else {
        const t = await pg.evaluate(() => { const c0 = document.getElementById('cap').textContent; document.getElementById('nx').click(); const c1 = document.getElementById('cap').textContent; const dead = ['#modes', '#zin', '#full'].filter(q => document.querySelector(q)).length; return { moved: c0 !== c1, dead, panel: !!document.querySelector('.nogl') }; });
        fb = t.panel && t.moved && !t.dead ? 'PASS' : 'FAIL'; ctl = fb; if (fb === 'FAIL') notes.push('no-GL panel ' + JSON.stringify(t));
      }
    } catch (e) { notes.push('controls error ' + e.message); }
    r.controls = ctl; r.webgl = gl; r.fallback = fb;
    /* quiz: wrong then a second tap */
    const qz = await pg.evaluate(() => { const box = document.querySelector('#quizzes .quiz'); if (!box) return null; const bad = box.querySelector('button[data-ok="0"]'), good = box.querySelector('button[data-ok="1"]'); bad.click(); const s1 = document.getElementById('score').textContent; good.click(); const s2 = document.getElementById('score').textContent; return { s1, s2, why: !box.querySelector('.why').hidden }; });
    r.quizCheck = qz && qz.s1 === qz.s2 && /0 \/ 3/.test(qz.s1) && qz.why ? 'PASS' : 'FAIL'; if (r.quizCheck === 'FAIL') notes.push('quiz ' + JSON.stringify(qz));
    if (errs.length) notes.push('errors: ' + errs.slice(0, 2).join(' / '));
    r.mobile = r.over <= 1 ? 'PASS' : 'FAIL';
    await pg.locator('#simbox').screenshot({ path: SHOT + id + '.png' }).catch(() => {});
    r.notes = notes.join(' | ');
    rows.push(r); process.stdout.write((Object.values(r).includes('FAIL') ? 'F' : '.'));
  }
  const cols = ['id', 'steps', 'quiz'].concat(nogl ? ['zh', 'en', 'both'] : ['both']).concat([ 'webgl', 'fallback', 'controls', 'mobile', 'quizCheck', 'notes']);
  fs.writeFileSync(out, cols.join(',') + '\n' + rows.map(r => cols.map(c => '"' + String(r[c] == null ? '' : r[c]).replace(/"/g, "'") + '"').join(',')).join('\n'));
  const fails = rows.filter(r => Object.values(r).includes('FAIL'));
  console.log('\n' + rows.length + ' lessons, ' + fails.length + ' with a FAIL'); fails.slice(0, 30).forEach(r => console.log(r.id, r.notes));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
