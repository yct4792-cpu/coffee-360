/* Screenshot the V2.1 latte art trainer and report page errors.
   node tools/trainer-shot.cjs id1,id2 [outdir] [--wide] [--nogl]
   For each lesson: setup (t=0), the middle of the pour and the end, plus the practice screen once. */
const launch = require('./browser');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../src');
const args = process.argv.slice(2), ids = args[0].split(','), OUT = path.resolve(args[1] && !args[1].startsWith('--') ? args[1] : path.resolve(__dirname, '../test/trainer')) + '/';
fs.mkdirSync(OUT, { recursive: true });
const wide = args.includes('--wide'), nogl = args.includes('--nogl');
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await launch();
  const pg = await b.newPage({ viewport: wide ? { width: 1280, height: 900 } : { width: 390, height: 844 }, deviceScaleFactor: wide ? 1 : 2, hasTouch: !wide });
  const errs = []; let cur = '';
  pg.on('pageerror', e => errs.push(cur + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(cur + ': ' + m.text()); });
  if (nogl) await pg.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await pg.goto('http://127.0.0.1:' + port + '/index.html');
  const res = {};
  for (const id of ids) {
    cur = id;
    await pg.evaluate(id => { location.hash = '#i-' + id; }, id); await pg.waitForTimeout(400);
    const ok = await pg.evaluate(() => !!(window.H360.current && window.H360.current.trainer));
    if (!ok) { errs.push(id + ': trainer did not start'); continue; }
    const T = await pg.evaluate(() => { const t = window.H360.current.trainer; t.play(false); return t.state().T; });
    const shots = [['setup', 0.02], ['mid', T * 0.72], ['end', T]];
    for (const [nm, t] of shots) {
      await pg.evaluate(t => window.H360.current.trainer.seek(t), t); await pg.waitForTimeout(60);
      await pg.locator('#simbox').screenshot({ path: OUT + id + '-' + nm + '.png' });
    }
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) errs.push(id + ' page overflows sideways by ' + over);
    res[id] = { T: Math.round(T * 10) / 10 };
    process.stdout.write(id + ' ');
  }
  if (args.includes('--practice')) {
    cur = 'practice';
    await pg.evaluate(() => window.H360.current.trainer.setMode('practice')); await pg.waitForTimeout(200);
    const box = await pg.locator('#aTop').boundingBox();
    await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.48);
    await pg.mouse.down(); await pg.mouse.up();
    await pg.evaluate(() => { const s = document.getElementById('pGap'); s.value = 1; s.oninput(); });
    const pb = await pg.locator('#pPour').boundingBox();
    await pg.mouse.move(pb.x + 10, pb.y + 10); await pg.mouse.down(); await pg.waitForTimeout(3500); await pg.mouse.up();
    await pg.click('#pDone'); await pg.waitForTimeout(100);
    await pg.locator('#simbox').screenshot({ path: OUT + 'practice.png' });
    res.practice = await pg.evaluate(() => document.getElementById('pFb').innerText);
  }
  console.log('\n' + JSON.stringify(res));
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no page errors');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
