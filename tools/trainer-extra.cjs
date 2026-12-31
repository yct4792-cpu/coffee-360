/* Extra trainer screenshots: flower at 50% of etching, left hand, barista view, mistake demos, practice, no-WebGL.
   node tools/trainer-extra.cjs <outdir> */
const launch = require('./browser');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../src'), OUT = path.resolve(process.argv[2]) + '/'; fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await launch(), errs = [];
  async function page(nogl) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    if (nogl) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto('http://127.0.0.1:' + port + '/index.html'); return pg;
  }
  const pg = await page(false);
  const go = async id => { await pg.evaluate(id => { location.hash = '#i-' + id; }, id); await pg.waitForTimeout(400); await pg.evaluate(() => window.H360.current.trainer.play(false)); };
  const shot = async (n, sel) => { await pg.waitForTimeout(80); await pg.locator(sel || '#simbox').screenshot({ path: OUT + n + '.png' }); };
  /* flower at 50% of the etching move */
  await go('art-etch-flower');
  await pg.evaluate(() => { const tr = window.H360.current.trainer, M = tr.run().TL.moves, m = M[M.length - 1]; tr.seek(m.t0 + (m.t1 - m.t0) * 0.5); });
  await shot('art-etch-flower-etch50');
  /* heart: left hand, barista view, mistakes */
  await go('art-heart');
  await pg.click('#aHand'); await pg.evaluate(() => window.H360.current.trainer.seek(7.5)); await shot('art-heart-left-mid');
  await pg.click('#aHand'); await pg.click('#aView'); await pg.evaluate(() => window.H360.current.trainer.seek(7.5)); await shot('art-heart-barista-view');
  await pg.click('#aView');
  for (const m of ['right', 'high', 'fast', 'runny']) {
    await pg.click('#aMist button[data-m="' + m + '"]'); await pg.evaluate(() => { const tr = window.H360.current.trainer; tr.play(false); tr.seek(tr.state().T); });
    await shot('art-heart-mistake-' + m);
  }
  /* rosetta in step mode */
  await go('art-rosetta'); await pg.evaluate(() => window.H360.current.trainer.setMode('step')); await pg.evaluate(() => window.H360.current.trainer.seek(6.6)); await shot('art-rosetta-step');
  /* 3D foam bear side view */
  await go('art-3d-bear'); await pg.evaluate(() => { const tr = window.H360.current.trainer; tr.seek(tr.state().T - 2.6); }); await shot('art-3d-bear-side');
  /* practice: aim near centre, base from high, then low */
  await go('art-heart'); await pg.evaluate(() => window.H360.current.trainer.setMode('practice')); await pg.waitForTimeout(200);
  await pg.locator('#aTop').scrollIntoViewIfNeeded(); const bx = await pg.locator('#aTop').boundingBox(); await pg.mouse.click(bx.x + bx.width / 2, bx.y + bx.height * 0.52);
  const set = async (id, v) => pg.evaluate(([id, v]) => { const s = document.getElementById(id); s.value = v; s.oninput(); }, [id, v]);
  const pour = async ms => { await pg.locator('#pPour').scrollIntoViewIfNeeded(); const p = await pg.locator('#pPour').boundingBox(); await pg.mouse.move(p.x + 10, p.y + 10); await pg.mouse.down(); await pg.waitForTimeout(ms); await pg.mouse.up(); };
  await set('pGap', 9); await set('pQ', 16); await set('pTilt', 28); await pour(4200);
  await set('pGap', 1); await set('pQ', 20); await set('pTilt', 12); await pour(2600);
  await pg.click('#pDone'); await shot('practice-heart-attempt');
  console.log('practice feedback:', (await pg.evaluate(() => document.getElementById('pFb').innerText)).replace(/\n+/g, ' '));
  /* a 3D lesson without WebGL */
  const p2 = await page(true); await p2.evaluate(() => { location.hash = '#i-espresso'; }); await p2.waitForTimeout(300); await p2.click('#nx'); await p2.locator('#simbox').screenshot({ path: OUT + 'nogl-espresso.png' });
  await p2.evaluate(() => { location.hash = '#i-art-heart'; }); await p2.waitForTimeout(400); await p2.evaluate(() => window.H360.current.trainer.seek(8.5)); await p2.locator('#simbox').screenshot({ path: OUT + 'nogl-art-heart.png' });
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
