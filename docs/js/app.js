/* Coffee 360 — pages: home, list, one item, tools (brew calculator, fix my coffee), timeline + map, quiz, about. */
(function () {
  'use strict';
  var H = window.H360;
  var view = document.getElementById('view'), nav = document.getElementById('nav');
  var sim = null, lang = 'both';
  /* ---------- saved progress: one versioned record on this device only (no cloud sync) ---------- */
  var STORE = 'cf360-v2', store = { v: 2, lang: 'both', best: 0 }, storeOk = true;
  try {
    var raw = localStorage.getItem(STORE);
    if (raw) store = Object.assign(store, JSON.parse(raw));
    else { /* migrate the V1 keys once */
      var ol = localStorage.getItem('cf360-lang'), ob = +localStorage.getItem('cf360-best') || 0;
      if (ol) store.lang = ol; if (ob) store.best = ob;
      localStorage.setItem(STORE, JSON.stringify(store));
    }
  } catch (e) { storeOk = false; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(store)); storeOk = true; } catch (e) { storeOk = false; } }
  lang = /^(zh|en|both)$/.test(store.lang) ? store.lang : 'both';
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var ROOMS = [
    ['bean', '🫘', '从咖啡豆开始|Bean to grounds'], ['brew', '🫖', '冲煮方法|Brew methods'], ['espresso', '☕', '意式浓缩饮品|Espresso drinks'],
    ['milk', '🥛', '奶咖与打奶|Milk drinks & foam'], ['art', '🎨', '拉花|Latte art'], ['world', '🌏', '世界各地咖啡|Coffee around the world']
  ];
  var roomById = {};
  ROOMS.forEach(function (r) { roomById[r[0]] = r; });

  function part(s, i) { s = String(s == null ? '' : s); var k = s.indexOf('|'); return k < 0 ? s : i ? s.slice(k + 1) : s.slice(0, k); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* bilingual html: both languages are always there, CSS shows the chosen ones */
  function B(s) {
    s = String(s == null ? '' : s);
    if (s.indexOf('|') < 0) return esc(s);
    return '<span class="zh">' + esc(part(s, 0)) + '</span><span class="en">' + esc(part(s, 1)) + '</span>';
  }
  /* plain text in the chosen language(s), for canvas tags and attributes */
  function tx(s) { if (String(s).indexOf('|') < 0) return String(s); return lang === 'zh' ? part(s, 0) : lang === 'en' ? part(s, 1) : part(s, 0) + ' ' + part(s, 1); }
  function $(q, el) { return (el || document).querySelector(q); }
  function $$(q, el) { return Array.from((el || document).querySelectorAll(q)); }
  var inClaude = /claude|anthropic/i.test(location.hostname) || location.protocol === 'about:';

  /* ---------- language ---------- */
  function setLang(l) {
    lang = l; store.lang = l; save();
    document.body.dataset.lang = l;
    document.documentElement.lang = l === 'en' ? 'en' : 'zh';
    $$('#langs button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === l); });
  }
  /* the page holds both languages, so a switch changes only what CSS shows. Canvas words are redrawn in place;
     a 3D lesson (whose labels are textures) is rebuilt and returned to the same step and scroll position. */
  $$('#langs button').forEach(function (b) { b.onclick = function () {
    setLang(b.dataset.l);
    if (sim && sim.trainer) sim.trainer.redraw();
    else if (sim && sim.S) { var k = sim.S.step, y = window.scrollY, pl = sim.st && sim.st.playing; route(true); if (sim && sim.go) { sim.go(k, 0); if (!pl && sim.play) sim.play(false); } window.scrollTo(0, y); }
  }; });

  /* ---------- pieces ---------- */
  function items() { return H.items.filter(function (i) { return !i.special; }); }
  function card(it) {
    return '<a class="card" href="#i-' + it.id + '"><span class="pic"><em>' + it.e + '</em><img loading="lazy" alt="" src="' + ((window.THUMBS && window.THUMBS[it.id]) || 'img/' + it.id + '.jpg') + '" onerror="this.remove()"></span><b>' + B(it.n) + '</b></a>';
  }
  function quizBlock(q, n) {
    var order = q[1].map(function (_, i) { return i; });
    shuffle(order);
    return '<div class="quiz"><p class="qq"><i>' + n + '</i> ' + B(q[0]) + '</p>' + order.map(function (i) {
      return '<button type="button" data-ok="' + (i === q[2] ? 1 : 0) + '">' + B(q[1][i]) + '</button>';
    }).join('') + '<p class="why" hidden>' + B(q[3]) + '</p></div>';
  }
  function wireQuiz(root, done) {
    var got = 0, answered = 0, total = $$('.quiz', root).length;
    $$('.quiz', root).forEach(function (box) {
      $$('button', box).forEach(function (b) {
        b.onclick = function () {
          if (box.dataset.done) return;
          box.dataset.done = 1; answered++;
          if (b.dataset.ok === '1') got++; else b.classList.add('bad');
          $('button[data-ok="1"]', box).classList.add('good');
          $('.why', box).hidden = false;
          done(got, answered, total);
        };
      });
    });
  }

  /* ---------- pop-up for Wikipedia, photos, videos, maps ---------- */
  var modal = document.getElementById('modal'), mbody = document.getElementById('mbody'), mtitle = document.getElementById('mtitle'), mtabs = document.getElementById('mtabs');
  function closeModal() { modal.hidden = true; mbody.textContent = ''; }
  $('#mclose').onclick = closeModal;
  modal.onclick = function (e) { if (e.target === modal) closeModal(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  function out(url, label) { return '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(url) + '">' + label + ' ↗</a>'; }
  function openModal(it, tab) {
    modal.hidden = false;
    mtitle.innerHTML = it.e + ' ' + B(it.n);
    var tabs = [['wiki', '📖', '维基|Wiki'], ['photo', '🖼️', '照片|Photos'], ['video', '🎬', '视频|Videos'], ['map', '🗺️', '地图|Map']];
    mtabs.innerHTML = tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + ' ' + B(t[2]) + '</button>'; }).join('');
    $$('button', mtabs).forEach(function (b) { b.onclick = function () { openModal(it, b.dataset.t); }; });
    mbody.textContent = '';
    var offline = inClaude ? '<p class="note">' + B('这个预览页不能载入外部网站，请用下面的按钮打开。安装版（网页托管后）会在这里直接显示。|This preview page cannot load outside sites, so use the button below. The hosted app shows it right here.') + '</p>' : '';
    if (tab === 'wiki') {
      var codes = lang === 'en' ? ['en', 'zh'] : ['zh', 'en'];
      var show = function (c) {
        var title = it.wiki[c === 'en' ? 0 : 1];
        var url = 'https://' + c + '.m.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')) + (c === 'zh' ? '?variant=zh-cn' : '');
        mbody.innerHTML = '<div class="row">' + codes.map(function (k) { return '<button type="button" class="chip ' + (k === c ? 'on' : '') + '" data-c="' + k + '">' + (k === 'zh' ? '中文' : 'English') + '</button>'; }).join('') + out(url, B('在浏览器打开|Open in browser')) + '</div>' + offline + (inClaude ? '' : '<iframe title="Wikipedia" src="' + esc(url) + '"></iframe>');
        $$('button[data-c]', mbody).forEach(function (b) { b.onclick = function () { show(b.dataset.c); }; });
      };
      show(codes[0]);
    } else if (tab === 'map') {
      var p = it.place, lat = p[1], lon = p[2];
      var osm = 'https://www.openstreetmap.org/export/embed.html?bbox=' + [lon - 9, lat - 6, lon + 9, lat + 6].join('%2C') + '&layer=mapnik&marker=' + lat + '%2C' + lon;
      mbody.innerHTML = '<p><b>📍 ' + B(p[0]) + '</b> · ' + it.year + '</p><p>' + B(it.hist) + '</p>' + offline + (inClaude ? '' : '<iframe title="Map" src="' + osm + '"></iframe>') + '<div class="row">' + out('https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lon + '#map=8/' + lat + '/' + lon, B('打开大地图|Open full map')) + '</div>';
    } else {
      var video = tab === 'video';
      var search = video ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent('how does a ' + it.wiki[0] + ' work') : 'https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(it.media) + '&title=Special%3AMediaSearch&type=image';
      var foot = '<div class="row">' + out(search, video ? B('在 YouTube 搜索原理视频|Search YouTube for how it works') : B('在 Wikimedia 看更多|More on Wikimedia')) + '</div>';
      if (inClaude) { mbody.innerHTML = offline + foot; return; }
      mbody.innerHTML = '<p class="note">' + B('正在载入…|Loading…') + '</p>' + foot;
      var api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=' + (video ? 8 : 18) +
        '&gsrsearch=' + encodeURIComponent(it.media + (video ? ' filetype:video' : ' filetype:bitmap')) +
        (video ? '&prop=videoinfo&viprop=url|mime|derivatives&viurlwidth=480' : '&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480');
      fetch(api).then(function (r) { return r.json(); }).then(function (j) {
        if (modal.hidden || !$('button[data-t="' + tab + '"].on', mtabs)) return;
        var pages = Object.values((j.query && j.query.pages) || {}).sort(function (a, b) { return a.index - b.index; });
        var html = '';
        pages.forEach(function (pg) {
          var name = esc(pg.title.replace(/^File:/, '').replace(/\.\w+$/, ''));
          if (video) {
            var vi = pg.videoinfo && pg.videoinfo[0]; if (!vi) return;
            var src = (vi.derivatives || []).filter(function (d) { return /webm|mp4|quicktime/.test(d.type) && (d.height || 999) <= 480; });
            html += '<figure><video controls playsinline preload="none" poster="' + esc(vi.thumburl || '') + '">' + src.map(function (d) { return '<source src="' + esc(d.src) + '" type=\'' + esc(d.type) + '\'>'; }).join('') + '<source src="' + esc(vi.url) + '"></video><figcaption><a target="_blank" rel="noopener" href="' + esc(vi.descriptionurl) + '">' + name + ' ↗</a></figcaption></figure>';
          } else {
            var ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) return;
            html += '<figure class="ph"><img loading="lazy" src="' + esc(ii.thumburl) + '" alt="' + name + '"><figcaption><a target="_blank" rel="noopener" href="' + esc(ii.descriptionurl) + '">' + name + ' ↗</a></figcaption></figure>';
          }
        });
        mbody.innerHTML = (html ? '<div class="' + (video ? 'vids' : 'grid') + '">' + html + '</div>' : '<p class="note">' + B('没有找到，试试下面的按钮。|Nothing found. Try the button below.') + '</p>') + '<p class="note">' + B('来自 Wikimedia Commons 搜索，未逐一核对。|From a Wikimedia Commons search, not checked one by one.') + '</p>' + foot;
        $$('figure.ph img', mbody).forEach(function (im) { im.onclick = function () { im.parentNode.classList.toggle('big'); }; });
      }).catch(function () { mbody.innerHTML = '<p class="note">' + B('载入失败（需要网络）。|Could not load (needs internet).') + '</p>' + foot; });
    }
  }

  /* ---------- one item ---------- */
  function itemPage(it) {
    var list = items(), i = list.indexOf(it), prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
    var c = it.ctrl;
    var room = roomById[it.room];
    view.innerHTML =
      '<div class="ih"><a href="' + (room ? '#list-' + it.room : '#home') + '" class="back" aria-label="Back">‹</a><h1>' + it.e + ' ' + B(it.n) + '</h1></div>' +
      '<div id="simbox"><div id="stage">' +
      '<div class="ov tl" id="modes"><button type="button" data-m="auto" class="on">' + B('自动|Auto') + '</button><button type="button" data-m="real">' + B('外观|Outside') + '</button><button type="button" data-m="xray">' + B('X光|X-ray') + '</button></div>' +
      '<div class="ov tr"><button type="button" id="full" title="Full screen">⛶</button><button type="button" id="sound" title="Sound">🔇</button><button type="button" id="tags" title="Labels" class="on">🏷️</button></div>' +
      '<div class="ov br"><button type="button" id="zin" title="Zoom in">＋</button><button type="button" id="zout" title="Zoom out">－</button><button type="button" id="rst" title="Reset view">⟲</button></div>' +
      '</div><div id="panel">' +
      '<div class="cap" id="cap"></div>' +
      '<div class="chain">' + it.chain.map(function (x, k) { return (k ? '<i>→</i>' : '') + '<span data-k="' + k + '">' + B(x) + '</span>'; }).join('') + '</div>' +
      '<div class="ctl"><button type="button" id="pre" title="Previous step">⏮</button><button type="button" id="pp" title="Play or pause" class="big">⏸</button><button type="button" id="nx" title="Next step">⏭</button><button type="button" id="re" title="Replay">↻</button><select id="spd" aria-label="Speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="3">3×</option></select></div>' +
      '<div class="steps" id="steps">' + it.steps.map(function (s, k) { return '<button type="button" data-i="' + k + '"><i></i>' + (k + 1) + '</button>'; }).join('') + '</div>' +
      '<label class="slider"><span>🎚️ ' + B(c.n) + ' <b id="cval"></b></span><input type="range" id="ctrl" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + c.val + '"></label>' +
      (it.more || []).map(function (m) { return '<label class="slider"><span>' + (m.e || '🎚️') + ' ' + B(m.n) + ' <b data-mv="' + m.id + '"></b></span><input type="range" data-mx="' + m.id + '" min="' + m.min + '" max="' + m.max + '" step="' + m.step + '" value="' + m.val + '"></label>'; }).join('') +
      '<div class="reads" id="reads"></div>' +
      '</div></div>' +
      (it.special ? '' : '<div class="row media"><button type="button" class="btn" data-t="wiki">📖 ' + B('维基|Wiki') + '</button><button type="button" class="btn" data-t="photo">🖼️ ' + B('照片|Photos') + '</button><button type="button" class="btn" data-t="video">🎬 ' + B('视频|Videos') + '</button><button type="button" class="btn" data-t="map">🗺️ ' + B('地图|Map') + '</button></div>') +
      '<section><h2>' + B('这是什么|What it is') + '</h2><p>' + B(it.what) + '</p></section>' +
      '<section><h2>' + B('关键数字|Recipe and key numbers') + '</h2><dl class="nums">' + it.nums.map(function (n) { return '<div><dt>' + B(n[0]) + '</dt><dd>' + B(n[1]) + '</dd></div>'; }).join('') + '</dl><p class="note">' + B('常见的起点，不是唯一答案。按豆子、烘焙度和口味调整。|Common starting points, not the only answer. Adjust for your beans, roast and taste.') + '</p></section>' +
      (it.method ? '<section><h2>' + B('一步一步做|Step by step') + '</h2><ol class="method">' + it.method.map(function (s) { return '<li>' + B(s) + '</li>'; }).join('') + '</ol>' + (it.gear ? '<p><b>' + B('需要|You need') + ':</b> ' + B(it.gear) + '</p>' : '') + '</section>' : '') +
      '<section><h2>' + B('原理|The science') + '</h2><p>' + B(it.how) + '</p><h3>' + B('3D 演示步骤|In the 3D view') + '</h3><ol class="how">' + it.steps.map(function (s, k) { return '<li data-i="' + k + '">' + B(s.c) + '</li>'; }).join('') + '</ol></section>' +
      (it.fixes ? '<section><h2>' + B('常见问题与调整|Problems and fixes') + '</h2><dl class="fixes">' + it.fixes.map(function (f) { return '<div><dt>' + B(f[0]) + '</dt><dd>' + B(f[1]) + '</dd></div>'; }).join('') + '</dl></section>' : '') +
      (it.year ? '<section><h2>' + B('历史|History') + '</h2><p><b>' + it.year + '</b>' + (it.yearKind ? ' (' + B(it.yearKind) + ')' : '') + ' · ' + B(it.place[0]) + '</p><p>' + B(it.hist) + '</p></section>' : '') +
      '<section><h2>' + B('趣味知识|Fun facts') + '</h2><ul>' + it.facts.map(function (f) { return '<li>' + B(f) + '</li>'; }).join('') + '</ul></section>' +
      '<section class="safe"><h2>⚠️ ' + B('安全|Safety') + '</h2><p>' + B(it.safety) + '</p><p><b>' + B('热水和蒸汽会烫伤。小朋友要在大人陪同下才靠近热饮，咖啡因也不适合小孩。|Hot water and steam burn. Children stay near hot drinks only with an adult, and caffeine is not for young children.') + '</b></p></section>' +
      '<section id="quizzes"><h2>' + B('小测验|Quiz') + ' <span id="score"></span></h2>' + it.quiz.map(function (q, k) { return quizBlock(q, k + 1); }).join('') + '</section>' +
      (it.special ? '' : '<div class="pn"><a href="#i-' + prev.id + '">‹ ' + prev.e + ' ' + B(prev.n) + '</a><a href="#i-' + next.id + '">' + B(next.n) + ' ' + next.e + ' ›</a></div>');

    $$('.media .btn', view).forEach(function (b) { b.onclick = function () { openModal(it, b.dataset.t); }; });
    wireQuiz($('#quizzes'), function (got, n, total) { $('#score').textContent = '⭐ ' + got + ' / ' + total; });

    var stage = $('#stage'), box = $('#simbox');
    if (it.trainer && H.ArtTrainer) {
      try { var tr = H.ArtTrainer.mount(box, it, { B: B, tx: tx }); sim = { stop: tr.destroy, trainer: tr }; H.current = sim; } catch (e) { console.error(e); box.innerHTML = '<p class="note pad">' + B('练习器无法载入。文字与测验仍可使用。|The trainer could not load. Text and quiz still work.') + '</p>'; }
      return;
    }
    if (!H.webgl()) {
      /* no WebGL: a working step-by-step panel with the same steps, buttons and quiz; 3D-only controls are hidden */
      $$('#modes, .ov.tr, .ov.br', box).forEach(function (e) { e.remove(); });
      var k2 = 0, sb = $$('#steps button'), hl = $$('.how li'), ch2 = $$('.chain span');
      $('#pp').hidden = true; $('#spd').hidden = true;
      var show = function (k) {
        k2 = Math.max(0, Math.min(it.steps.length - 1, k)); var s2 = it.steps[k2], cur = s2.chain == null ? Math.min(k2, it.chain.length - 1) : s2.chain;
        stage.innerHTML = '<div class="nogl"><div class="ng-e" aria-hidden="true">' + it.e + '</div><p class="ng-k">' + B('第 ' + (k2 + 1) + ' 步，共 ' + it.steps.length + ' 步|Step ' + (k2 + 1) + ' of ' + it.steps.length) + ' · ' + B(it.chain[cur]) + '</p>' +
          '<ol class="ng-chain">' + it.chain.map(function (c, j) { return '<li class="' + (j < cur ? 'done' : j === cur ? 'on' : '') + '">' + B(c) + '</li>'; }).join('') + '</ol>' +
          '<p class="note">' + B('这台设备没有 3D（WebGL 未开启），这里用文字和步骤图代替。|This device has no 3D (WebGL is off), so the steps are shown as text and a simple diagram.') + '</p></div>';
        $('#cap').innerHTML = '<em>' + (k2 + 1) + '/' + it.steps.length + '</em><p>' + B(s2.c) + '</p>';
        sb.forEach(function (b2, j) { b2.classList.toggle('on', j === k2); b2.classList.toggle('done', j < k2); b2.firstChild.style.width = j <= k2 ? '100%' : '0'; });
        hl.forEach(function (li, j) { li.classList.toggle('on', j === k2); });
        ch2.forEach(function (e2, j) { e2.classList.toggle('on', j === cur); });
      };
      $('#pre').onclick = function () { show(k2 - 1); }; $('#nx').onclick = function () { show(k2 + 1); }; $('#re').onclick = function () { show(0); };
      sb.forEach(function (b2) { b2.onclick = function () { show(+b2.dataset.i); }; });
      hl.forEach(function (li) { li.onclick = function () { show(+li.dataset.i); box.scrollIntoView({ behavior: 'smooth' }); }; });
      var cv0 = $('#ctrl'); if (cv0) cv0.closest('.slider').hidden = true; $$('input[data-mx]').forEach(function (x) { x.closest('.slider').hidden = true; });
      show(0); return;
    }
    var stepBtns = $$('#steps button'), how = $$('.how li'), chain = $$('.chain span');
    var hooks = {
      text: tx,
      step: function (k) {
        var s = it.steps[k];
        $('#cap').innerHTML = '<em>' + (k + 1) + '/' + it.steps.length + '</em><p>' + B(s.c) + '</p>';
        stepBtns.forEach(function (b, j) { b.classList.toggle('on', j === k); b.classList.toggle('done', j < k); });
        how.forEach(function (li, j) { li.classList.toggle('on', j === k); });
        var cur = s.chain == null ? Math.min(k, it.chain.length - 1) : s.chain;
        chain.forEach(function (e, j) { e.classList.toggle('on', j === cur); });
      },
      view: function (m) { $$('#modes button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); }); },
      play: function (p) { $('#pp').textContent = p ? '⏸' : '▶'; },
      tick: function (S) {
        var bar = stepBtns[S.step] && stepBtns[S.step].firstChild;
        stepBtns.forEach(function (b, j) { b.firstChild.style.width = j < S.step ? '100%' : j > S.step ? '0' : Math.round(S.f * 100) + '%'; });
        (it.more || []).forEach(function (m) { var el = $('b[data-mv="' + m.id + '"]'), x = S.x[m.id]; if (el) el.innerHTML = m.names ? B(m.names[Math.round((x - m.min) / m.step)]) : esc(x + (m.unit ? ' ' + m.unit : '')); });
        var names = c.names;
        $('#cval').innerHTML = names ? B(names[Math.round((S.v - c.min) / c.step)]) : esc(c.unit ? S.v + ' ' + c.unit : S.v);
        if (it.out) {
          var r = it.out(S.v, S);
          var html = r.map(function (x) { return '<span><small>' + B(x[0]) + '</small><b>' + B(x[1]) + '</b></span>'; }).join('');
          var el = $('#reads'); if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
        }
      }
    };
    try { sim = H.Sim(stage, it, hooks); }
    catch (err) { console.error(err); stage.innerHTML = '<p class="note pad">3D error: ' + esc(err.message) + '</p>'; return; }
    H.current = sim;
    $$('#modes button').forEach(function (b) { b.onclick = function () { sim.view(b.dataset.m); }; });
    $('#pp').onclick = function () { sim.play(!sim.st.playing); };
    $('#re').onclick = function () { sim.replay(); };
    $('#pre').onclick = function () { sim.go(sim.S.step - 1, 0); };
    $('#nx').onclick = function () { sim.go(sim.S.step + 1, 0); };
    stepBtns.forEach(function (b) { b.onclick = function () { sim.go(+b.dataset.i, 0); sim.play(true); }; });
    how.forEach(function (li) { li.onclick = function () { sim.go(+li.dataset.i, 0); sim.play(true); box.scrollIntoView({ behavior: 'smooth' }); }; });
    $('#spd').onchange = function () { sim.speed(+this.value); };
    $('#ctrl').oninput = function () { sim.value(+this.value); };
    $$('input[data-mx]').forEach(function (inp) { inp.oninput = function () { sim.S.x[inp.dataset.mx] = +inp.value; sim.value(sim.S.v); }; });
    $('#zin').onclick = function () { sim.zoom(1 / 1.22); };
    $('#zout').onclick = function () { sim.zoom(1.22); };
    $('#rst').onclick = function () { sim.reset(); };
    $('#tags').onclick = function () { var on = !this.classList.contains('on'); this.classList.toggle('on', on); sim.labels(on); };
    var sbtn = $('#sound');
    sbtn.textContent = H.sound.on ? '🔊' : '🔇';
    sbtn.onclick = function () { sbtn.textContent = H.sound.toggle() ? '🔊' : '🔇'; };
    $('#full').onclick = function () {
      var on = !box.classList.contains('fs');
      box.classList.toggle('fs', on); document.body.classList.toggle('has-fs', on);
      $('#full').textContent = on ? '✕' : '⛶';
      try {
        if (on && box.requestFullscreen) box.requestFullscreen().catch(function () {});
        else if (!on && document.fullscreenElement) document.exitFullscreen();
      } catch (e) {}
    };
  }
  document.addEventListener('fullscreenchange', function () {
    var box = document.getElementById('simbox');
    if (!document.fullscreenElement && box && box.classList.contains('fs')) { box.classList.remove('fs'); document.body.classList.remove('has-fs'); var f = document.getElementById('full'); if (f) f.textContent = '⛶'; }
  });

  /* ---------- pages ---------- */
  function home() {
    var all = items();
    var pick = all.length ? all[Math.floor(Math.random() * all.length)] : null;
    view.innerHTML = '<div class="hero"><h1>' + B('咖啡 360|Coffee 360') + '</h1><p>' + B('从一颗咖啡豆到一杯咖啡：' + all.length + ' 堂互动咖啡课，可调研磨、粉量、水温和时间，练习拉花，看 X 光透视、显微镜下的萃取和小测验。|From one bean to the cup: ' + all.length + ' interactive coffee lessons. Change grind, dose, water temperature and time, practise latte art, and see X-ray views, extraction under the microscope and a quiz.') + '</p>' +
      '<input id="gq" type="search" placeholder="🔍 搜索全部课程 search all lessons" aria-label="Search all lessons"></div>' +
      '<div class="tools2"><a class="journey" href="#tools-calc"><span>🧮</span><div><b>' + B('冲煮计算器|Brew calculator') + '</b><small>' + B('选方法和杯数，得出粉量、水量、研磨和时间|Pick a method and cups, get dose, water, grind and time') + '</small></div></a>' +
      '<a class="journey" href="#tools-fix"><span>🩺</span><div><b>' + B('咖啡哪里不对？|Fix my coffee') + '</b><small>' + B('酸、苦、淡、没有奶泡……一步一步修正|Sour, bitter, weak, flat foam: what to change') + '</small></div></a></div>' +
      '<h2>' + B('按类别找|Find by family') + '</h2><div class="rooms">' + ROOMS.map(function (r) {
        var n = all.filter(function (i) { return i.room === r[0]; }).length;
        return n ? '<a href="#list-' + r[0] + '"><span>' + r[1] + '</span><b>' + B(r[2]) + '</b><small>' + n + '</small></a>' : '';
      }).join('') + '</div>' +
      (pick ? '<h2>' + B('今天试试|Try one') + '</h2><div class="cards one">' + card(pick) + '</div>' : '') +
      '<div class="row"><button type="button" class="btn" id="install" hidden>⬇️ ' + B('安装到手机|Install app') + '</button><a class="btn ghost" href="#about">ℹ️ ' + B('关于与说明|About and notes') + '</a></div>';
    $('#gq').onkeydown = function (e) { if (e.key === 'Enter') { q = this.value; location.hash = '#list'; } };
    var ib = $('#install');
    if (deferred) { ib.hidden = false; ib.onclick = function () { deferred.prompt(); deferred = null; ib.hidden = true; }; }
  }
  var q = '';
  function listPage(room) {
    var all = items();
    view.innerHTML = '<h1>' + B('全部咖啡|All coffee') + '</h1><input id="q" type="search" placeholder="🔍 搜索 search: latte, 拿铁, kopi…" value="' + esc(q) + '">' +
      '<div class="chips"><a class="chip' + (!room ? ' on' : '') + '" href="#list">' + B('全部|All') + '</a>' + ROOMS.map(function (r) {
        return all.some(function (i) { return i.room === r[0]; }) ? '<a class="chip' + (room === r[0] ? ' on' : '') + '" href="#list-' + r[0] + '">' + r[1] + ' ' + B(r[2]) + '</a>' : '';
      }).join('') + '</div><p class="note" id="count"></p><div class="cards" id="cards"></div>';
    function fill() {
      var s = q.trim().toLowerCase();
      var list = all.filter(function (i) { return (!room || i.room === room) && (!s || (i.n + ' ' + i.id + ' ' + i.wiki.join(' ') + ' ' + i.what).toLowerCase().indexOf(s) >= 0); });
      if (s) list.sort(function (a, b) { return (b.n.toLowerCase().indexOf(s) >= 0) - (a.n.toLowerCase().indexOf(s) >= 0); });
      $('#cards').innerHTML = list.map(card).join('');
      var inRoom = room ? all.filter(function (i) { return i.room === room; }).length : all.length;
      $('#count').innerHTML = list.length + ' / ' + inRoom + (room && s ? ' · <a href="#list">' + B('在全部课程里搜索|Search all lessons') + '</a>' : '');
    }
    $('#q').oninput = function () { q = this.value; fill(); };
    fill();
    var on = $('.chips .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60;
  }
  function timePage() {
    var all = items().filter(function (i) { return i.year; }).sort(function (a, b) { return a.year - b.year; });
    view.innerHTML = '<h1>' + B('咖啡时间线与地图|Coffee timeline & map') + '</h1><p class="note">' + B('点地图上的圆点看那里出现了哪种咖啡。很多年份只是大约，或是最早有记录的时间；很多做法有不止一个起源说法，这里只列一个代表。|Tap a dot to see which coffee came from there. Many years are approximate or the earliest record, and many methods have more than one origin story; one is shown for each.') + '</p><canvas id="map" width="1000" height="500"></canvas><div id="picked"></div><ol class="line" id="line"></ol>';
    var cv = $('#map'), g = cv.getContext('2d');
    var X = function (lon) { return (lon + 180) / 360 * 1000; }, Y = function (lat) { return (84 - lat) / 144 * 500; };
    g.fillStyle = '#d9ecfb'; g.fillRect(0, 0, 1000, 500);
    g.fillStyle = '#c6dfae'; g.strokeStyle = '#8fb877'; g.lineWidth = 1;
    (window.LAND || []).forEach(function (r) { g.beginPath(); r.forEach(function (p, k) { if (k) g.lineTo(X(p[0]), Y(p[1])); else g.moveTo(X(p[0]), Y(p[1])); }); g.closePath(); g.fill(); g.stroke(); });
    all.forEach(function (i) { g.beginPath(); g.arc(X(i.place[2]), Y(i.place[1]), 6, 0, 7); g.fillStyle = '#e8590c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); });
    var rows = function (list) {
      return list.map(function (i) { return '<li><span class="yr">' + i.year + '</span><a href="#i-' + i.id + '">' + i.e + ' ' + B(i.n) + '<small>📍 ' + B(i.place[0]) + '</small></a></li>'; }).join('');
    };
    $('#line').innerHTML = rows(all);
    cv.onclick = function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1000, y = (e.clientY - r.top) / r.height * 500;
      var near = all.filter(function (i) { return Math.hypot(X(i.place[2]) - x, Y(i.place[1]) - y) < 22; });
      $('#picked').innerHTML = near.length ? '<ol class="line picked">' + rows(near) + '</ol>' : '';
    };
  }
  function quizPage() {
    var pool = [];
    items().forEach(function (it) { it.quiz.forEach(function (qq) { pool.push([it, qq]); }); });
    shuffle(pool);
    var ten = [], seen = {};
    for (var pi = 0; pi < pool.length && ten.length < 10; pi++) { var key = String(pool[pi][1][0]).toLowerCase(); if (seen[key]) continue; seen[key] = 1; ten.push(pool[pi]); }
    var best = store.best || 0;
    view.innerHTML = '<h1>' + B('咖啡大挑战|Big coffee quiz') + '</h1><p><b id="score">⭐ 0 / 10</b> <span class="note">' + B('最高分|Best') + ': <b id="best">' + best + '</b>' + (storeOk ? '' : ' · ' + B('这台设备不能保存成绩|This device cannot save scores')) + '</span></p><div id="quizzes">' + ten.map(function (p, k) {
      return '<div class="qi"><a href="#i-' + p[0].id + '">' + p[0].e + ' ' + B(p[0].n) + ' ›</a>' + quizBlock(p[1], k + 1) + '</div>';
    }).join('') + '</div><div class="row"><button type="button" class="btn" id="again">↻ ' + B('换一组题目|New questions') + '</button></div>';
    wireQuiz($('#quizzes'), function (got, n, total) {
      $('#score').textContent = '⭐ ' + got + ' / ' + total;
      if (got > best) { best = got; store.best = got; save(); $('#best').textContent = got; }
    });
    $('#again').onclick = function () { quizPage(); window.scrollTo(0, 0); };
  }
  function aboutPage() {
    view.innerHTML = '<h1>' + B('关于|About') + '</h1>' +
      '<section><h2>' + B('哪些只是示意|What is only an illustration') + '</h2><ul>' +
      '<li>' + B('所有 3D 器具都是代码画出的简化模型，没有任何品牌或咖啡店的标志，尺寸和内部零件只是大约。|All 3D brewers are simplified models made in code. They carry no brand or café marks, and sizes and inner parts are approximate.') + '</li>' +
      '<li>' + B('显微镜画面、萃取的彩色小点、热、压力和水流箭头是帮助理解的画法，真实里看不到。|The microscope view, coloured extraction dots, heat, pressure and flow arrows are drawn to help you understand; you cannot see them in real life.') + '</li>' +
      '<li>' + B('萃取率、浓度和“味道”读数来自一个简化的教学模型，只能看出方向（太细太久会苦，太粗太短会酸），不是实验室数字。|Extraction, strength and the "taste" readout come from a simplified teaching model. It shows the direction (too fine or too long turns bitter, too coarse or too short turns sour), not lab numbers.') + '</li>' +
      '<li>' + B('冲煮时间被加快或放慢了。声音由浏览器合成。地图上的陆地是手画的大概形状。|Brew times are sped up or slowed down. Sounds are made by the browser. The land shapes on the map are rough hand-drawn outlines.') + '</li></ul></section>' +
      '<section><h2>' + B('哪些内容没有核对|What was not checked') + '</h2><ul>' +
      '<li>' + B('比例、温度和时间是常见的起点，参考了精品咖啡协会（SCA）等公开指南的一般范围，但没有逐条对照来源。|Ratios, temperatures and times are common starting points from the general ranges in public guides such as the Specialty Coffee Association (SCA), but were not checked against a source one by one.') + '</li>' +
      '<li>' + B('历史年份和地点很多是大约或传说，来自一般知识。|Many years and places are approximate or traditional stories, from general knowledge.') + '</li>' +
      '<li>' + B('维基、照片、视频和地图来自外部网站，需要网络，内容没有逐一看过。|Wikipedia, photos, videos and maps come from outside sites, need internet and were not reviewed one by one.') + '</li></ul></section>' +
      '<section class="safe"><h2>⚠️ ' + B('安全第一|Safety first') + '</h2><p>' + B('沸水、蒸汽棒和有压力的摩卡壶都会烫伤。摩卡壶不要装水超过安全阀，也不要在有压力时打开。咖啡因：孕妇、小孩和对咖啡因敏感的人要少喝或请教医生。|Boiling water, steam wands and pressurised moka pots can burn. Never fill a moka pot above its safety valve or open it while under pressure. Caffeine: pregnant people, children and people sensitive to caffeine should have less or ask a doctor.') + '</p></section>' +
      '<section><h2>' + B('装到手机|Install on your phone') + '</h2><ul><li>Android (Chrome): ⋮ → ' + B('添加到主屏幕|Add to Home screen') + '</li><li>iPhone (Safari): ' + B('分享 → 添加到主屏幕|Share → Add to Home Screen') + '</li></ul></section>' +
      '<section><h2>' + B('你的进度|Your progress') + '</h2><p class="note">' + B('进度只保存在这台设备的浏览器里，不会同步到云端。|Progress is kept only in this browser on this device. It is not synced anywhere.') + '</p>' +
      '<p>' + B('最高分|Best quiz score') + ': <b id="pbest">' + (store.best || 0) + '</b>' + (storeOk ? '' : ' · ' + B('这台设备不能保存|This device cannot save') ) + '</p>' +
      '<div class="row"><button type="button" class="btn" id="pexp">⬇️ ' + B('导出|Export') + '</button><label class="btn ghost">⬆️ ' + B('导入|Import') + '<input type="file" id="pimp" accept="application/json,.json" hidden></label><button type="button" class="btn ghost" id="preset">🗑️ ' + B('清除进度|Reset progress') + '</button></div><p class="note" id="pmsg" aria-live="polite"></p></section>';
    $('#pexp').onclick = function () {
      var blob = new Blob([JSON.stringify(store, null, 1)], { type: 'application/json' }), a2 = document.createElement('a');
      a2.href = URL.createObjectURL(blob); a2.download = 'coffee360-progress.json'; document.body.appendChild(a2); a2.click(); setTimeout(function () { URL.revokeObjectURL(a2.href); a2.remove(); }, 500);
    };
    $('#pimp').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () {
        try { var o = JSON.parse(rd.result); if (!o || typeof o !== 'object') throw 0; store.best = Math.max(0, Math.min(10, +o.best || 0)); if (/^(zh|en|both)$/.test(o.lang)) setLang(o.lang); save(); $('#pbest').textContent = store.best; $('#pmsg').innerHTML = B('已导入|Imported'); }
        catch (e) { $('#pmsg').innerHTML = B('这个文件读不出来|That file could not be read'); }
      }; rd.readAsText(f);
    };
    $('#preset').onclick = function () {
      if (!window.confirm(tx('确定清除这台设备上的进度吗？|Clear your progress on this device?'))) return;
      store = { v: 2, lang: lang, best: 0 }; save(); try { localStorage.removeItem('cf360-best'); } catch (e) {} $('#pbest').textContent = 0; $('#pmsg').innerHTML = B('已清除|Cleared');
    };
  }

  /* ---------- tools: brew calculator and fix my coffee ---------- */
  var METHODS = [
    ['drip', '滴滤咖啡机|Drip machine', 16, 250, '中等|Medium', '92–96 °C', '4–6 min'],
    ['v60', '手冲（V60 等）|Pour-over (V60 etc.)', 16, 250, '中细|Medium-fine', '92–96 °C', '2:30–3:30'],
    ['chemex', '厚滤纸手冲壶|Thick-filter pour-over', 16, 250, '中粗|Medium-coarse', '93–96 °C', '4–5 min'],
    ['press', '法压壶|French press', 14, 250, '粗|Coarse', '93–96 °C', '4 min'],
    ['aero', '爱乐压|AeroPress', 14, 220, '中细|Medium-fine', '80–92 °C', '1–2 min'],
    ['moka', '摩卡壶|Moka pot', 8, 120, '细（比手冲细，比意式粗）|Fine (finer than pour-over, coarser than espresso)', '热水起步|Start with hot water', '4–5 min'],
    ['espresso', '意式浓缩|Espresso', 2, 36, '极细|Very fine', '90–96 °C', '25–30 s'],
    ['cold', '冷萃（浓缩液）|Cold brew (concentrate)', 6, 250, '很粗|Very coarse', '冷水|Cold water', '12–24 h'],
    ['turkish', '土耳其咖啡|Turkish coffee', 10, 70, '粉末状|Powder fine', '接近沸腾，不要滚|Just below boiling', '2–3 min'],
    ['phin', '越南滴漏|Vietnamese phin', 6, 120, '中粗|Medium-coarse', '95–100 °C', '4–5 min'],
    ['kopi', '南洋咖啡（布袋）|Nanyang kopi (cloth sock)', 8, 200, '细|Fine', '刚沸腾|Just boiled', '3–5 min']
  ];
  var FIXES = [
    ['sour', '😖', '酸、尖、淡、喝完很快没味道|Sour, sharp, thin, finishes fast', '萃取不足。|Under-extracted.', ['磨细一点|Grind a little finer', '水温高一点（2–3 °C）|Use hotter water (2–3 °C more)', '延长冲煮时间，或手冲时慢一点注水|Brew longer, or pour more slowly', '意式：粉量不变，多出一点咖啡液（例如 1:2 → 1:2.3）|Espresso: same dose, a little more yield (for example 1:2 → 1:2.3)']],
    ['bitter', '😣', '苦、涩、口干、像烧焦|Bitter, harsh, drying, burnt', '萃取过度，或烘焙太深。|Over-extracted, or roasted very dark.', ['磨粗一点|Grind a little coarser', '水温低一点|Use slightly cooler water', '缩短时间，法压壶到 4 分钟就倒出|Brew shorter; pour a French press off at 4 minutes', '深烘豆用 88–92 °C|For dark roasts use 88–92 °C']],
    ['weak', '💧', '像水、太淡|Watery, too weak', '浓度太低：粉太少或水太多。|Strength too low: too little coffee or too much water.', ['多放粉，例如 1:17 → 1:15|Use more coffee, for example 1:17 → 1:15', '如果同时也酸，先磨细|If it is also sour, grind finer first']],
    ['strong', '🥃', '太浓、太重|Too strong, too heavy', '浓度太高。|Strength too high.', ['少放粉或多加水|Use less coffee or more water', '意式可以做成美式或长黑咖啡|Turn espresso into an americano or long black']],
    ['fast', '⏱️', '意式流太快（少于 20 秒）|Espresso runs too fast (under 20 s)', '粉层阻力太小。|The coffee bed resists too little.', ['磨细|Grind finer', '确认粉量足够，填压平均|Check the dose and tamp evenly', '豆子太旧也会流得快|Stale beans also run fast']],
    ['slow', '🐢', '意式流太慢或滴不下来|Espresso drips or chokes', '粉太细或太多。|Too fine or too much coffee.', ['磨粗|Grind coarser', '少一点粉|Use slightly less coffee']],
    ['channel', '💥', '意式喷溅、颜色不均匀|Espresso spurts, uneven colour', '水找到了裂缝（通道效应）。|Water found a crack (channeling).', ['布粉要均匀，可用细针打散结块|Spread the grounds evenly; break clumps with a fine needle', '填压要平，不要敲歪粉饼|Tamp level and don\'t knock the puck crooked']],
    ['bubbles', '🫧', '奶泡有大泡泡|Big bubbles in the milk', '进气太猛或打太久。|Too much air too fast, or too long.', ['蒸汽嘴贴近奶面，只“嘶嘶”一下下|Keep the tip just under the surface for short hisses', '打完敲一敲杯、转一转奶|Tap and swirl the jug after steaming']],
    ['flat', '🥛', '奶泡太少，拉不出花|Flat milk, no art', '进气太少。|Not enough air.', ['开始几秒让蒸汽嘴更靠近表面|Keep the tip nearer the surface for the first seconds', '用冷的全脂奶，奶缸冷的更好|Use cold whole milk and a cold jug']],
    ['scorch', '🔥', '奶有煮熟味，不甜|Milk tastes cooked, not sweet', '太热了（超过约 70 °C）。|Too hot (above about 70 °C).', ['手摸奶缸觉得太烫拿不住就停（约 60–65 °C）|Stop when the jug is just too hot to hold (about 60–65 °C)']]
  ];
  function toolsPage(which) {
    which = which || 'calc';
    view.innerHTML = '<h1>' + B('咖啡工具|Coffee tools') + '</h1><div class="chips"><a class="chip' + (which === 'calc' ? ' on' : '') + '" href="#tools-calc">🧮 ' + B('冲煮计算器|Brew calculator') + '</a><a class="chip' + (which === 'fix' ? ' on' : '') + '" href="#tools-fix">🩺 ' + B('咖啡哪里不对？|Fix my coffee') + '</a></div><div id="tool"></div>';
    var box = $('#tool');
    if (which === 'calc') {
      box.innerHTML = '<section><label class="fl">' + B('方法|Method') + '<select id="cm">' + METHODS.map(function (m, i) { return '<option value="' + i + '">' + esc(tx(m[1])) + '</option>'; }).join('') + '</select></label>' +
        '<label class="slider"><span>☕ ' + B('杯数|Cups') + ' <b id="cnv"></b></span><input type="range" id="cn" min="1" max="6" step="1" value="1"></label>' +
        '<label class="slider"><span>💪 ' + B('浓淡|Strength') + ' <b id="csv"></b></span><input type="range" id="cs" min="0" max="2" step="1" value="1"></label>' +
        '<dl class="nums" id="cout"></dl><p class="note" id="cnote"></p></section>';
      var fill = function () {
        var m = METHODS[+$('#cm').value], n = +$('#cn').value, s = +$('#cs').value;
        var ratio = m[2] * [1.12, 1, 0.9][s], water = m[3] * n, dose = water / ratio;
        if (m[0] === 'espresso') { dose = 18 * n; water = dose * [2.5, 2, 1.5][s]; ratio = water / dose; }
        $('#cnv').textContent = n; $('#csv').innerHTML = B(['淡一点|Lighter', '标准|Standard', '浓一点|Stronger'][s]);
        var ex = m[0] === 'espresso', rows = [[ex ? '咖啡粉（总共）|Coffee (total)' : '咖啡粉|Coffee', dose.toFixed(dose < 20 ? 1 : 0) + ' g' + (ex && n > 1 ? ' = ' + n + ' × 18 g' : '')], [ex ? '出液量（总共）|Yield in the cups (total)' : '倒入的水|Water poured in', Math.round(water) + (ex ? ' g' + (n > 1 ? ' = ' + n + ' × ' + Math.round(water / n) + ' g' : '') : ' ml')], ['比例|Ratio', '1:' + ratio.toFixed(1)], ['研磨|Grind', m[4]], ['水温|Water', m[5]], ['时间|Time', m[6]]];
        $('#cout').innerHTML = rows.map(function (r) { return '<div><dt>' + B(r[0].split('|').slice(0, 2).join('|')) + '</dt><dd>' + B(r[1]) + '</dd></div>'; }).join('');
        $('#cnote').innerHTML = B(m[0] === 'cold' ? '这是浓缩液：喝之前约 1:1 加水或加奶。|This is a concentrate: dilute about 1:1 with water or milk before drinking.' : m[0] === 'espresso' ? (n > 1 ? '要分开萃取 ' + n + ' 次双份，每次手柄里放 18 g 粉，不是一次放 ' + Math.round(dose) + ' g。' : '一次双份：手柄里放 18 g 粉。') + '出液量是杯里浓缩的重量，用秤量，不是加进去的水。|' + (n > 1 ? 'Pull ' + n + ' separate doubles with 18 g in the basket each time, not ' + Math.round(dose) + ' g at once. ' : 'One double: 18 g in the basket. ') + 'Yield is the weight of espresso in the cup, weighed on a scale, not water added.' : m[0] === 'kopi' || m[0] === 'phin' ? '传统做法常加炼乳或糖，比例可以按口味。|Traditionally served with condensed milk or sugar; adjust to taste.' : '常见起点。先用这个，再按“咖啡哪里不对？”调整。|A common starting point. Start here, then adjust with Fix my coffee.');
      };
      $('#cm').onchange = fill; $('#cn').oninput = fill; $('#cs').oninput = fill; fill();
    } else {
      box.innerHTML = '<p>' + B('你的咖啡怎样？|How does your coffee taste?') + '</p><div class="chips wrap">' + FIXES.map(function (f) { return '<button type="button" class="chip" data-f="' + f[0] + '">' + f[1] + ' ' + B(f[2]) + '</button>'; }).join('') + '</div><div id="fixout"></div>';
      $$('button[data-f]', box).forEach(function (b) {
        b.onclick = function () {
          $$('button[data-f]', box).forEach(function (x) { x.classList.toggle('on', x === b); });
          var f = FIXES.filter(function (x) { return x[0] === b.dataset.f; })[0];
          $('#fixout').innerHTML = '<section><h2>' + f[1] + ' ' + B(f[3]) + '</h2><ol class="method">' + f[4].map(function (s) { return '<li>' + B(s) + '</li>'; }).join('') + '</ol><p class="note">' + B('一次只改一样，再试一杯。|Change one thing at a time, then brew again.') + '</p></section>';
        };
      });
    }
  }

  /* ---------- router ---------- */
  var scroll = {}, prevHash = '';
  function route(keepScroll) {
    if (sim) { sim.stop(); sim = null; H.current = null; }
    closeModal(); document.body.classList.remove('has-fs');
    scroll[prevHash] = window.scrollY;
    var h = location.hash.slice(1) || 'home';
    var tab = 'home';
    if (h.indexOf('i-') === 0 && H.byId[h.slice(2)]) { itemPage(H.byId[h.slice(2)]); tab = 'list'; if (h === 'i-journey') tab = 'home'; }
    else if (h === 'list' || h.indexOf('list-') === 0) { listPage(h.slice(5)); tab = 'list'; }
    else if (h === 'time') { timePage(); tab = 'time'; }
    else if (h === 'quiz') { quizPage(); tab = 'quiz'; }
    else if (h === 'about') { aboutPage(); tab = 'home'; }
    else if (h === 'tools' || h.indexOf('tools-') === 0) { toolsPage(h.slice(6)); tab = 'tools'; }
    else home();
    $$('a', nav).forEach(function (a) { a.classList.toggle('on', a.dataset.t === tab); });
    if (keepScroll !== true) window.scrollTo(0, h.indexOf('list') === 0 ? scroll[h] || 0 : 0);
    prevHash = h;
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (!location.hash || location.hash === '#home') route(); });
  window.addEventListener('hashchange', route);
  setLang(lang);
  route();
})();
