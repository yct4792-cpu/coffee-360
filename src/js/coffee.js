/* Coffee 360 — shared coffee helpers: the extraction teaching model, coffee materials, beans, grounds, pours,
   the barista scale + timer, and the microscope view of one ground. Loaded after kit.js, before the items. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, rnd = H.rnd, clamp = H.clamp;
  var C = (H.C = {});

  /* ---------- the extraction teaching model ----------
     E (extraction %) = 28 * (1 - exp(-1.25 * x)), where x = 1 at the method's sweet spot.
     x grows with finer grind, hotter water, longer contact and more water. 18-22 % is "balanced".
     It is a simplified illustration of the direction of change, not lab chemistry. */
  C.ext = function (x) { return 28 * (1 - Math.exp(-1.25 * Math.max(0, x))); };
  C.x = function (o) {
    /* o: {grind, grind0 (bigger = coarser), temp, temp0, time, time0, water?, water0?} */
    var g = Math.pow(o.grind0 / Math.max(0.3, o.grind), o.gk == null ? 0.9 : o.gk);
    var tf = Math.exp(((o.temp == null ? 93 : o.temp) - (o.temp0 == null ? 93 : o.temp0)) / 16);
    var tm = Math.pow(Math.max(0.01, o.time / o.time0), o.tk == null ? 0.55 : o.tk);
    var w = o.water0 ? Math.pow(o.water / o.water0, 0.35) : 1;
    return g * tf * tm * w;
  };
  /* strength (TDS %) of the drink: dissolved coffee / drink weight. Grounds keep about 2 g of water per g. */
  C.tds = function (E, dose, drink) { return (E / 100) * dose / Math.max(1, drink + (E / 100) * dose) * 100; };
  C.taste = function (E) {
    if (E < 16) return ['很酸、很淡|Very sour, thin', 0];
    if (E < 18) return ['偏酸|A bit sour', 1];
    if (E <= 22) return ['平衡 ✓|Balanced ✓', 2];
    if (E <= 24) return ['偏苦|A bit bitter', 3];
    return ['很苦、涩|Very bitter, harsh', 4];
  };
  C.strength = function (tds, lo, hi) { return tds < lo ? '淡|Weak' : tds > hi ? '浓|Strong' : '刚好|Just right'; };
  C.pct = function (v, d) { return v.toFixed(d == null ? 1 : d) + ' %'; };
  /* colour of the brewed liquid for an extraction and strength (0..1 darkness) */
  var cA = new T.Color(), cB = new T.Color();
  C.brewColor = function (out, dark, E) {
    cA.set('#a8642a'); cB.set('#1e0d05');
    out.copy(cA).lerp(cB, clamp(dark));
    if (E != null) { cA.set(E < 18 ? '#c98a2c' : E > 22 ? '#1d1410' : out.getStyle()); out.lerp(cA, 0.25); }
    return out;
  };

  /* ---------- materials ---------- */
  C.mats = function (K) {
    var M = K.m;
    if (K._cm) return K._cm;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#3b2314'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 4200; i++) {
      var s = rnd(i * 3) * 0.9;
      g.fillStyle = 'rgba(' + (s > 0.5 ? '110,70,40' : '20,10,5') + ',' + (0.25 + rnd(i + 7) * 0.5) + ')';
      g.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 256, 1 + rnd(i + 3) * 3, 1 + rnd(i + 4) * 3);
    }
    var gt = new T.CanvasTexture(c); gt.encoding = T.sRGBEncoding; gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(2, 2);
    K._cm = {
      grounds: new T.MeshStandardMaterial({ map: gt, color: '#ffffff', roughness: 0.95 }),
      bean: function (roast) { return M.plastic(['#7fa35a', '#c69a5c', '#8a5a33', '#5a351c', '#2f1b10'][roast || 3], { own: true, roughness: 0.45, clearcoat: roast > 3 ? 0.8 : 0.3 }); },
      coffee: M.gloss('#2c160b', { own: true, transparent: true, opacity: 0.94 }),
      crema: M.matte('#c8894a', { own: true }),
      foam: M.matte('#fbf3e6', { own: true }),
      milk: M.gloss('#fbf5ea', { own: true }),
      cup: M.ceramic('#fbfaf6'),
      paper: M.matte('#f4efe4'),
      steel: M.steel(),
      wood: M.wood('#8e5b34')
    };
    return K._cm;
  };

  /* one coffee bean: an oval with the centre crease, lying with the flat side down */
  var beanGeo = null;
  C.bean = function (K, mat, pos, size, rot, o) {
    o = o || {};
    if (!beanGeo) {
      beanGeo = new T.SphereGeometry(1, 20, 14);
      var p = beanGeo.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (y < 0) y *= 0.55; /* flat side */
        var crease = y > 0 ? Math.exp(-x * x * 90) * 0.22 : 0;
        p.setXYZ(i, x * 0.72, y * 0.62 - crease, z * 1.0);
      }
      beanGeo.computeVertexNormals();
      beanGeo.userData.shared = true;
    }
    var m = K.mesh(beanGeo, mat, pos, o);
    m.scale.setScalar(size);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    return m;
  };

  /* a ceramic cup with handle (rim radius r, height h) on a saucer. Returns {g, liquid, top (crema disc)} */
  C.cup = function (K, pos, r, h, o) {
    o = o || {};
    var CM = C.mats(K), g = K.group(pos, o.p ? { p: o.p } : {});
    if (o.saucer !== false) K.lathe([[0, 0], [r * 1.5, 0.005], [r * 1.75, 0.05], [r * 1.8, 0.07]], CM.cup, null, { p: g });
    var prof = o.glass ? [[r * 0.82, 0.06], [r * 0.9, 0.08], [r, h]] : [[0.001, 0.06], [r * 0.62, 0.07], [r * 0.86, h * 0.35], [r, h], [r * 0.95, h], [r * 0.82, h * 0.35], [r * 0.56, 0.12], [0.001, 0.12]];
    if (!o.noWall) K.lathe(prof, o.glass ? K.m.glass('#ffffff', 0.22) : CM.cup, null, { p: g, shell: !o.glass && o.shell !== false });
    if (!o.glass) K.torus(h * 0.24, r * 0.07, CM.cup, [r * 1.08, h * 0.55, 0], { p: g, arc: Math.PI * 1.25, rz: -Math.PI * 0.62 });
    /* liquid: a body that follows the inner wall + a top surface that can carry crema or foam */
    var inner = o.glass ? [[r * 0.86, 0.08], [r * 0.95, h - 0.02]] : [[r * 0.54, 0.12], [r * 0.8, h * 0.35], [r * 0.93, h - 0.02]];
    function rad(y) { for (var i = 1; i < inner.length; i++) if (y <= inner[i][1] || i === inner.length - 1) { var a = inner[i - 1], b = inner[i], u = clamp((y - a[1]) / (b[1] - a[1])); return a[0] + (b[0] - a[0]) * u; } return inner[0][0]; }
    var clip = new T.Plane(new T.Vector3(0, -1, 0), 0), wp = new T.Vector3();
    var lmat = K.m.gloss(o.color || '#3a1d0d', { own: true, clippingPlanes: [clip], clearcoat: 0.25, roughness: 0.12, envMapIntensity: 0.55 });
    var bodyProf = [[0.001, 0]].concat(inner.map(function (q) { return [q[0], q[1] - inner[0][1]]; }));
    var bodyG = K.group([0, inner[0][1], 0], { p: g });
    var body = K.lathe(bodyProf, lmat, null, { p: bodyG, seg: 40 });
    lmat.side = T.DoubleSide; body.material = lmat; /* keep the shared clipping plane and colour */
    var topMat = K.m.gloss(o.color || '#3a1d0d', { own: true, clearcoat: 0.3, roughness: 0.15, envMapIntensity: 0.5 });
    var top = K.mesh(new T.CircleGeometry(1, 40), topMat, null, { p: g, rx: -Math.PI / 2, cast: false });
    var tp = top.geometry.attributes.position, base = tp.array.slice();
    bodyG.visible = top.visible = false;
    var span = (h - 0.02) - inner[0][1];
    return { g: g, r: r, h: h, mat: lmat, topMat: topMat, top: top, rad: rad,
      /* level u 0..1 of the cup */
      fill: function (u, wob, t) {
        var on = u > 0.01; bodyG.visible = top.visible = on; if (!on) return;
        var y = inner[0][1] + span * clamp(u);
        /* the body is the full inner shape, cut off at the liquid level by a clipping plane */
        g.getWorldPosition(wp); clip.constant = wp.y + y;
        var rr = rad(y) * 0.985; top.position.y = y; top.scale.set(rr, rr, 1);
        for (var i = 0; i < tp.count; i++) { var x = base[i * 3], yy = base[i * 3 + 1]; tp.array[i * 3 + 2] = (wob || 0) * Math.sin(x * 9 + (t || 0) * 8) * Math.cos(yy * 8 + (t || 0) * 6); }
        tp.needsUpdate = true;
      } };
  };

  /* a falling stream of liquid from a to b (vertical-ish), returns {m, set(on 0..1, thick)} */
  C.stream = function (K, a, b, color, r) {
    var mat = K.m.gloss(color || '#3a1d0d', { own: true });
    var m = K.rod(a, b, r || 0.025, mat, { cast: false });
    var base = m.scale.clone();
    return { m: m, mat: mat, set: function (k, thick) { m.visible = k > 0.02; m.scale.set(base.x * (thick || 1), base.y, base.z * (thick || 1)); } };
  };

  /* a digital barista scale with a timer. read(S) -> [grams, seconds] */
  C.scale = function (K, pos, w, read, o) {
    o = o || {};
    var g = K.group(pos, o.p ? { p: o.p } : {});
    K.box(w, 0.12, w * 0.9, K.m.black(), [0, 0.06, 0], { p: g, r: 0.04 });
    K.box(w * 0.9, 0.02, w * 0.8, K.m.metal('#3a3e45'), [0, 0.13, 0], { p: g, r: 0.01 });
    K.screen(w * 0.74, w * 0.2, function (x, W, Hh, S) {
      var r = read(S);
      x.fillStyle = '#0c1410'; x.fillRect(0, 0, W, Hh);
      x.fillStyle = '#7dffb0'; x.font = '700 ' + Hh * 0.5 + 'px ui-monospace, monospace'; x.textBaseline = 'middle';
      x.textAlign = 'left'; x.fillText(r[0].toFixed(r[0] >= 100 ? 0 : 1) + 'g', W * 0.04, Hh * 0.55);
      var s = Math.max(0, r[1]), mm = Math.floor(s / 60), ss = Math.floor(s % 60);
      x.textAlign = 'right'; x.fillStyle = '#ffd27a'; x.fillText(s >= 100 ? mm + ':' + (ss < 10 ? '0' : '') + ss : s.toFixed(0) + 's', W * 0.96, Hh * 0.55);
    }, [0, 0.07, w * 0.451], { p: g });
    return g;
  };

  /* the microscope view of ONE ground particle, as a round "lens" floating beside the brewer.
     amount(S) 0..1 = how far extraction has gone. Acids leave first (yellow), then sugars (orange), then bitter
     compounds (purple). Shows CO2 bubbles while bloom(S) > 0, and oil droplets when oil(S) > 0. */
  C.micro = function (K, S, pos, size, when, amount, o) {
    o = o || {};
    var M = K.m, g = K.group(pos);
    var lens = K.group(null, { p: g });
    K.torus(size * 1.02, size * 0.05, M.metal('#5b4636'), [0, 0, 0], { p: lens, cast: false });
    var bgm = new T.MeshBasicMaterial({ color: '#f6efe4', transparent: true, opacity: 0.93, toneMapped: false });
    K.mesh(new T.CircleGeometry(size, 48), bgm, [0, 0, -size * 0.3], { p: lens, cast: false });
    /* the particle: a lumpy porous sphere */
    var pg = new T.IcosahedronGeometry(size * 0.48, 3), pp = pg.attributes.position;
    for (var i = 0; i < pp.count; i++) { var v = new T.Vector3().fromBufferAttribute(pp, i), n = 1 + 0.12 * Math.sin(v.x * 37) * Math.cos(v.y * 29) + 0.07 * Math.sin(v.z * 51); v.multiplyScalar(n); pp.setXYZ(i, v.x, v.y, v.z); }
    pg.computeVertexNormals();
    var pm = new T.MeshStandardMaterial({ color: '#5a3520', roughness: 0.9, map: C.mats(K).grounds.map });
    var part = K.mesh(pg, pm, [0, 0, 0], { p: lens, cast: false });
    /* pores */
    for (var k = 0; k < 14; k++) {
      var a = rnd(k) * 6.28, b = (rnd(k + 3) - 0.5) * 2.6;
      K.ball(size * 0.05, M.matte('#1b0e07'), [Math.cos(a) * Math.cos(b) * size * 0.47, Math.sin(b) * size * 0.4, Math.sin(a) * Math.cos(b) * size * 0.3 + size * 0.12], { p: lens, cast: false });
    }
    var cols = ['#ffd84a', '#ff8a2a', '#7b3fa6'];
    var dots = K.particles(66, '#ffffff', size * 0.24, function (i, v, S2) {
      if (!when(S2)) return false;
      var am = clamp(amount(S2)), kind = i % 3, start = [0, 0.3, 0.62][kind], u = clamp((am - start) / 0.38);
      if (u <= 0) return false;
      var life = H.frac(S2.t * (0.25 + rnd(i) * 0.25) + rnd(i + 5));
      var a = rnd(i + 9) * 6.28, rr = size * (0.5 + life * 0.48);
      v.set(Math.cos(a) * rr, Math.sin(a) * rr, size * 0.2);
      if (life > 0.95) return false;
      return u > rnd(i + 11) ? undefined : false;
    }, { p: lens, o: 1, tex: 'spark' });
    dots.material.vertexColors = true;
    var ca = new Float32Array(66 * 3), cc = new T.Color();
    for (var j = 0; j < 66; j++) { cc.set(cols[j % 3]); ca[j * 3] = cc.r; ca[j * 3 + 1] = cc.g; ca[j * 3 + 2] = cc.b; }
    dots.geometry.setAttribute('color', new T.BufferAttribute(ca, 3));
    dots.material.color.set('#ffffff'); dots.material.depthTest = false; dots.renderOrder = 9;
    if (o.bloom) K.particles(20, '#bfe4ff', size * 0.12, function (i, v, S2) {
      if (!when(S2) || o.bloom(S2) <= 0.02) return false;
      var life = H.frac(S2.t * 0.6 + rnd(i)), a = rnd(i + 2) * 2 - 1;
      v.set(a * size * 0.4, size * (0.3 + life * 0.7), size * 0.25);
      if (life > 0.9) return false;
    }, { p: lens, tex: 'drop', o: 0.95 });
    K.on(function (S2) {
      var on = when(S2);
      g.visible = on;
      if (!on) return;
      var am = clamp(amount(S2));
      pm.color.setRGB(0.36 - am * 0.12, 0.22 - am * 0.08, 0.13 - am * 0.05);
      part.rotation.y += S2.dt * 0.25;
    });
    return g;
  };

  /* make a K.liquid read as opaque coffee, not shiny water */
  C.dull = function (lq) { var m = lq.mat; m.transparent = false; m.opacity = 1; m.depthWrite = true; m.envMapIntensity = 0.45; m.roughness = 0.18; return lq; };
  /* ---------- shared brewing props ---------- */
  /* gooseneck kettle; the spout tip is returned so a pour stream can start there. tilt 0..1 */
  C.kettle = function (K, pos, o) {
    o = o || {};
    var M = K.m, g = K.group(pos), body = K.group(null, { p: g });
    var mat = o.mat || M.metal('#2b2d31', { roughness: 0.35 });
    K.lathe([[0.001, 0], [0.5, 0.01], [0.56, 0.08], [0.56, 0.62], [0.5, 0.75], [0.3, 0.82], [0.001, 0.84]], mat, null, { p: body, shell: true });
    K.cyl(0.12, 0.08, 0.1, M.wood('#6b4426'), [0, 0.88, 0], { p: body });
    K.tube([[0.5, 0.15, 0], [0.82, 0.2, 0], [0.96, 0.5, 0], [1.0, 0.85, 0], [1.18, 0.95, 0]], 0.045, mat, { p: body, seg: 60 });
    K.tube([[-0.5, 0.65, 0], [-0.78, 0.6, 0], [-0.8, 0.25, 0], [-0.52, 0.15, 0]], 0.05, M.wood('#6b4426'), { p: body, seg: 40 });
    var tip = K.group([1.2, 0.95, 0], { p: body });
    var water = K.liquid([0, 0.05, 0], 0.5, 0.6, '#8fd0ff', { p: body });
    K.onlyXray(water.g); water.set(0.45, 0, 0);
    return { g: g, body: body, tip: tip, water: water };
  };
  /* a pour stream that follows the kettle tip down to a target point; set(k) shows it */
  C.pour = function (K, color) {
    var mat = new T.MeshPhysicalMaterial({ color: color || '#a9dcff', roughness: 0.05, transparent: true, opacity: 0.75, depthWrite: false });
    var geo = new T.CylinderGeometry(1, 1, 1, 10, 1, true); geo.translate(0, -0.5, 0);
    var m = new T.Mesh(geo, mat); K.root.add(m);
    var a = new T.Vector3(), d = new T.Vector3(), up = new T.Vector3(0, -1, 0);
    return { m: m, mat: mat, set: function (from, to, k, r) {
      m.visible = k > 0.02; if (!m.visible) return;
      from.getWorldPosition ? from.getWorldPosition(a) : a.copy(from);
      d.copy(to).sub(a); var L = d.length(); m.position.copy(a); m.scale.set(r || 0.025, L, r || 0.025);
      m.quaternion.setFromUnitVectors(up, d.normalize());
    } };
  };
  /* glass server / carafe (lathe), returns {g, fill(u)} using C.cup's liquid logic */
  C.server = function (K, pos, r, h, o) {
    o = o || {};
    var M = K.m, g = K.group(pos, o.p ? { p: o.p } : {});
    var prof = o.prof || [[0.001, 0], [r * 0.95, 0.01], [r, 0.08], [r * 1.02, h * 0.45], [r * 0.72, h * 0.75], [r * 0.6, h * 0.82], [r * 0.66, h]];
    K.lathe(prof, M.glass('#f4fbff', 0.2), null, { p: g });
    var lq = C.cup(K, [0, 0, 0], r * 0.98, h * 0.6, { glass: true, noWall: true, saucer: false, p: g });
    return { g: g, fill: lq.fill, liquid: lq };
  };
  /* a cone of coffee grounds (bed) inside a dripper: base at y0, radius r at top yTop */
  C.bed = function (K, pos, r0, r1, h, o) {
    return K.cyl(r1, r0, h, C.mats(K).grounds, pos, o || {});
  };
  /* key to the microscope colours, for the captions */
  C.key = '黄＝酸，橙＝糖，紫＝苦味物质|yellow = acids, orange = sugars, purple = bitter compounds';
})();
