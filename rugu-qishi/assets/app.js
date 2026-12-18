/* 入谷七试 · app. Pure static, no network, no data collection. Only localStorage key: rg7_lang */
(function () {
  'use strict';
  // SVG namespace taken from an element the HTML parser creates, so no namespace string is hard-coded.
  var NS = (function () { var d = document.createElement('div'); d.innerHTML = '<svg></svg>'; return d.firstChild.namespaceURI; })();
  var app = document.getElementById('app');
  var LANG = 'zh';
  try { var q = (location.search.match(/[?&]lang=(zh|en)/) || [])[1]; LANG = q || localStorage.getItem('rg7_lang') || 'zh'; } catch (e) {}
  if (LANG !== 'en') LANG = 'zh';

  // ---------- i18n ----------
  function t(k, p) {
    var s = (I18N[LANG][k] != null ? I18N[LANG][k] : k);
    if (p) s = s.replace(/\{(\w+)\}/g, function (_, n) {
      var v = p[n]; if (typeof v === 'string' && v.charAt(0) === '@') v = t(v.slice(1)); return v;
    });
    return s;
  }
  function paint(el) {
    var k = el.getAttribute('data-k'); if (!k) return;
    var p = el.getAttribute('data-p'); el.textContent = t(k, p ? JSON.parse(p) : null);
  }
  function applyLang() {
    document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en';
    document.title = t('docTitle');
    document.querySelectorAll('[data-k]').forEach(paint);
    document.querySelectorAll('[data-href-zh]').forEach(function (el) {
      el.setAttribute('href', LANG === 'zh' ? el.getAttribute('data-href-zh') : el.getAttribute('data-href-en'));
    });
    document.getElementById('btn-lang').setAttribute('aria-label', t('langLabel'));
  }
  document.getElementById('btn-lang').addEventListener('click', function () {
    LANG = LANG === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('rg7_lang', LANG); } catch (e) {}
    applyLang();
  });

  // ---------- helpers ----------
  function h(tag, cls, k, p) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (k) { e.setAttribute('data-k', k); if (p) e.setAttribute('data-p', JSON.stringify(p)); paint(e); }
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function setK(el, k, p) { el.setAttribute('data-k', k); if (p) el.setAttribute('data-p', JSON.stringify(p)); else el.removeAttribute('data-p'); paint(el); }
  var timers = [], rafs = [];
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function frame(fn) { var id = requestAnimationFrame(fn); rafs.push(id); return id; }
  function clearAll() { timers.forEach(clearTimeout); rafs.forEach(cancelAnimationFrame); timers = []; rafs = []; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function badge(tribe, cls) {
    var B = BADGES[tribe], wrap = h('div', 'badge b ' + tribe + (cls ? ' ' + cls : ''));
    var s = sv('svg', { viewBox: B.vb, role: 'img', 'aria-label': tribe }, wrap);
    var g = sv('g', { transform: B.g, fill: 'currentColor' }, s);
    B.d.forEach(function (d) { sv('path', { d: d }, g); });
    return wrap;
  }
  function screen() { clearAll(); app.innerHTML = ''; window.scrollTo(0, 0); }

  // ---------- state ----------
  var results = {};
  var TRIALS = ['rope', 'echo', 'read', 'stones', 'breath', 'grass', 'link'];
  var MOUNT = {};

  // ---------- intro ----------
  function intro() {
    screen(); results = {};
    var w = h('section', 'intro');
    var left = h('div');
    left.appendChild(h('div', 'kicker', 'introKicker'));
    left.appendChild(h('h1', '', 'introTitle'));
    left.appendChild(h('p', 'lead', 'introBody1'));
    left.appendChild(h('p', 'lead', 'introBody2'));
    left.appendChild(h('p', 'muted', 'introMeta'));
    var b = h('button', 'btn', 'start'); b.id = 'btn-start'; b.onclick = function () { trial(0); };
    left.appendChild(b);
    left.appendChild(h('p', 'muted', 'privacy')).style.marginTop = '16px';
    var right = h('div', 'badge-ring');
    ['tesi', 'yaonan', 'shuoying', 'lage'].forEach(function (tr) {
      var cell = h('div', 'badge-cell'); cell.appendChild(badge(tr));
      if (tr === 'lage') cell.appendChild(h('div', 'badge-note c-lage', 'note_lage'));
      right.appendChild(cell);
    });
    w.appendChild(left); w.appendChild(right); app.appendChild(w);
  }

  // ---------- trial shell ----------
  function trial(i) {
    screen();
    var key = TRIALS[i];
    var prog = h('div', 'progress');
    for (var j = 0; j < 7; j++) { var d = document.createElement('i'); if (j <= i) d.className = 'on'; prog.appendChild(d); }
    app.appendChild(prog);
    var head = h('div', 'trial-head');
    head.appendChild(h('h2', '', 't' + (i + 1)));
    head.appendChild(h('span', 'status', 'trialOf', { n: i + 1 }));
    app.appendChild(head);
    app.appendChild(h('p', 'instr', 't' + (i + 1) + 'i'));
    var stage = h('div', 'stage'); stage.id = 'stage'; app.appendChild(stage);
    var fb = h('div', 'feedback'); fb.id = 'feedback'; app.appendChild(fb);
    var nav = h('div', 'row'); app.appendChild(nav);
    var finished = false;
    MOUNT[key](stage, fb, function done(res, fbKey) {
      if (finished) return; finished = true;
      results[key] = res;
      if (fbKey) setK(fb, fbKey);
      var last = i === 6;
      var nb = h('button', 'btn', last ? 'toResult' : 'next'); nb.id = 'btn-next';
      nb.onclick = function () { if (last) reveal(); else trial(i + 1); };
      nav.appendChild(nb);
      nb.focus({ preventScroll: true });
    });
  }

  // ---------- 1 rope net ----------
  MOUNT.rope = function (stage, fb, done) {
    var C = 5, R = 4, f;
    function safePath(f) {
      var ok = []; for (var r = 0; r < R; r++) ok[r] = !f[0][r];
      for (var c = 1; c < C; c++) { var n = []; for (var r2 = 0; r2 < R; r2++) n[r2] = !f[c][r2] && (ok[r2] || ok[r2 - 1] || ok[r2 + 1]) || false; ok = n; }
      return ok.some(Boolean);
    }
    for (;;) {
      f = []; for (var c = 0; c < C; c++) { f[c] = []; for (var r = 0; r < R; r++) f[c][r] = Math.random() < 0.42; }
      var straight = false; for (var r3 = 0; r3 < R; r3++) { var all = true; for (var c3 = 0; c3 < C; c3++) if (f[c3][r3]) all = false; if (all) straight = true; }
      var colsOk = f.every(function (col) { return col.some(function (x) { return !x; }) && col.some(Boolean); });
      if (!straight && colsOk && safePath(f)) break;
    }
    var X = function (c) { return 110 + c * 95; }, Y = function (r) { return 65 + r * 70; };
    var s = sv('svg', { viewBox: '0 0 600 340' }, stage);
    sv('rect', { x: 0, y: 0, width: 50, height: 340, fill: '#2a2620' }, s);
    sv('rect', { x: 550, y: 0, width: 50, height: 340, fill: '#2a2620' }, s);
    var ropes = sv('g', {}, s), walk = sv('g', {}, s), knots = sv('g', {}, s);
    for (var r4 = 0; r4 < R; r4++) {
      sv('line', { x1: 50, y1: Y(r4), x2: X(0), y2: Y(r4), class: 'rope' }, ropes);
      sv('line', { x1: X(C - 1), y1: Y(r4), x2: 550, y2: Y(r4), class: 'rope' }, ropes);
      for (var c4 = 0; c4 < C - 1; c4++) for (var dr = -1; dr <= 1; dr++) {
        var r5 = r4 + dr; if (r5 < 0 || r5 >= R) continue;
        sv('line', { x1: X(c4), y1: Y(r4), x2: X(c4 + 1), y2: Y(r5), class: 'rope' }, ropes);
      }
    }
    var pos = null, frayed = 0, nodes = {}, over = false;
    function can(c, r) { return pos === null ? c === 0 : (c === pos.c + 1 && Math.abs(r - pos.r) <= 1); }
    function refresh() {
      for (var k in nodes) { var n = nodes[k]; n.el.classList.toggle('can', !over && can(n.c, n.r)); }
    }
    for (var c5 = 0; c5 < C; c5++) for (var r6 = 0; r6 < R; r6++) (function (c, r) {
      var g = sv('g', { class: 'knot' + (f[c][r] ? ' frayed' : ''), tabindex: 0, role: 'button', 'data-c': c, 'data-r': r }, knots);
      sv('circle', { cx: X(c), cy: Y(r), r: 33, fill: 'transparent' }, g);
      sv('circle', { cx: X(c), cy: Y(r), r: 17, class: 'v' }, g);
      nodes[c + '_' + r] = { el: g, c: c, r: r };
      function go() {
        if (over || !can(c, r)) return;
        var fx = pos === null ? 50 : X(pos.c), fy = pos === null ? Y(r) : Y(pos.r);
        sv('line', { x1: fx, y1: fy, x2: X(c), y2: Y(r), class: 'rope walk' }, walk);
        if (pos) nodes[pos.c + '_' + pos.r].el.classList.replace('here', 'done');
        g.classList.add('here');
        if (f[c][r]) { frayed++; setK(fb, 't1shake'); } else fb.textContent = '';
        pos = { c: c, r: r };
        if (c === C - 1) {
          over = true;
          sv('line', { x1: X(c), y1: Y(r), x2: 550, y2: Y(r), class: 'rope walk' }, walk);
          done({ frayed: frayed }, null);
        }
        refresh();
      }
      g.addEventListener('click', go);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    })(c5, r6);
    refresh();
    stage.appendChild(h('p', 'muted', 't1legend')).style.marginTop = '8px';
  };

  // ---------- 2 echo ----------
  MOUNT.echo = function (stage, fb, done) {
    var N = 6, ex = rnd(N), ey = rnd(N), taps = 0, over = false;
    var area = h('div', 'dark'); area.id = 'dark'; stage.appendChild(area);
    var st = h('p', 'status', 't2count', { n: 0 }); st.style.textAlign = 'center'; st.style.marginTop = '8px'; stage.appendChild(st);
    function showExit() {
      var e = h('div', 'exit'); var sz = 100 / N;
      e.style.left = (ex * sz) + '%'; e.style.top = (ey * sz) + '%'; e.style.width = sz + '%'; e.style.height = sz + '%';
      area.appendChild(e);
    }
    function ping(px, py, d) {
      var w = area.clientWidth, alpha = [1, 1, .75, .5, .3, .2][Math.min(d, 5)], rings = d <= 1 ? 3 : d === 2 ? 2 : 1;
      var size = w * (0.18 + 0.13 * Math.min(d, 5));
      for (var i = 0; i < rings; i++) (function (i) {
        later(function () {
          var r = h('div', 'ripple'); r.style.left = px + 'px'; r.style.top = py + 'px';
          r.style.width = r.style.height = (size * (1 - i * 0.22)) + 'px'; r.style.opacity = alpha;
          r.style.borderColor = d <= 1 ? 'var(--accent)' : 'var(--text)';
          area.appendChild(r); later(function () { r.remove(); }, 1200);
        }, i * 140);
      })(i);
    }
    area.addEventListener('pointerdown', function (e) {
      if (over) return;
      var b = area.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
      var cx = Math.min(N - 1, Math.floor(px / b.width * N)), cy = Math.min(N - 1, Math.floor(py / b.height * N));
      taps++; setK(st, 't2count', { n: taps });
      var d = Math.max(Math.abs(cx - ex), Math.abs(cy - ey));
      if (d === 0) { over = true; showExit(); done({ taps: taps, found: true }, 't2found'); return; }
      ping(px, py, d);
      setK(fb, d === 1 ? 't2d1' : d === 2 ? 't2d2' : d === 3 ? 't2d3' : 't2d4');
      if (taps >= 14) { over = true; showExit(); done({ taps: taps, found: false }, 't2reveal'); }
    });
    area._exit = [ex, ey]; // for automated tests
  };

  // ---------- 3 read the intent ----------
  MOUNT.read = function (stage, fb, done) {
    var s = sv('svg', { viewBox: '0 0 600 300' }, stage);
    sv('rect', { x: 0, y: 268, width: 600, height: 32, fill: '#16201e' }, s);
    var kinds = shuffle(['threat', 'calm', 'basket']), xs = [110, 300, 490], over = false, t0 = performance.now(), figs = [];
    var bar = h('div', 'timer'); var bi = document.createElement('i'); bar.appendChild(bi); stage.appendChild(bar);
    function figure(kind, x) {
      var g = sv('g', { class: 'fig', tabindex: 0, role: 'button', 'data-kind': kind, transform: 'translate(' + x + ',0)' }, s);
      sv('rect', { x: -70, y: 30, width: 140, height: 240, fill: 'transparent' }, g);
      var b = sv('g', { class: 'body', transform: kind === 'threat' ? 'rotate(6 0 266)' : '' }, g);
      sv('circle', { cx: 0, cy: 70, r: 20 }, b);
      sv('rect', { x: -22, y: 94, width: 44, height: 96, rx: 14 }, b);
      sv('rect', { x: -19, y: 184, width: 15, height: 82, rx: 6 }, b);
      sv('rect', { x: 4, y: 184, width: 15, height: 82, rx: 6 }, b);
      sv('rect', { x: -35, y: 100, width: 11, height: 80, rx: 5 }, b);
      sv('ellipse', { cx: -29.5, cy: 186, rx: 6, ry: 8 }, b);
      if (kind === 'threat') {
        sv('rect', { x: 24, y: 100, width: 11, height: 46, rx: 5 }, b);
        sv('rect', { x: 14, y: 140, width: 22, height: 10, rx: 5 }, b);
        sv('circle', { cx: 14, cy: 146, r: 9 }, b);
      } else {
        sv('rect', { x: 24, y: 100, width: 11, height: 80, rx: 5 }, b);
        sv('ellipse', { cx: 29.5, cy: 186, rx: 6, ry: 8 }, b);
        if (kind === 'basket') sv('rect', { x: 26, y: 168, width: 30, height: 24, rx: 4 }, b);
      }
      var ey = kind === 'threat' ? 74 : 68, exo = kind === 'threat' ? 5 : 0;
      sv('circle', { cx: -7 + exo, cy: ey, r: 2.6, fill: '#1b1916' }, g.lastChild);
      sv('circle', { cx: 7 + exo, cy: ey, r: 2.6, fill: '#1b1916' }, g.lastChild);
      function pick() {
        if (over) return; over = true;
        var ms = performance.now() - t0, ok = kind === 'threat';
        figs.forEach(function (f) { if (f.getAttribute('data-kind') === 'threat') f.classList.add('lit'); });
        if (!ok) g.classList.add('wrong');
        done({ correct: ok, ms: Math.round(ms), timeout: false }, ok ? 't3hit' : 't3miss');
      }
      g.addEventListener('click', pick);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      figs.push(g);
    }
    kinds.forEach(function (k, i) { figure(k, xs[i]); });
    (function tick() {
      if (over) return;
      var el = performance.now() - t0, left = Math.max(0, 1 - el / 8000);
      bi.style.width = (left * 100) + '%';
      if (left <= 0) {
        over = true;
        figs.forEach(function (f) { if (f.getAttribute('data-kind') === 'threat') f.classList.add('lit'); });
        done({ correct: false, ms: 8000, timeout: true }, 't3late'); return;
      }
      frame(tick);
    })();
  };

  // ---------- 4 falling stones ----------
  MOUNT.stones = function (stage, fb, done) {
    var CYC = 2400, a = 0.10 + Math.random() * 0.08, z = [[a, a + 0.26], [a + 0.44 + Math.random() * 0.06, 0]];
    z[1][1] = Math.min(0.93, z[1][0] + 0.27);
    var track = h('div', 'track'); stage.appendChild(track);
    z.forEach(function (q) {
      var e = h('div', 'zone', 't4zone'); e.style.left = (q[0] * 100) + '%'; e.style.width = ((q[1] - q[0]) * 100) + '%'; track.appendChild(e);
    });
    var mk = h('div', 'marker'); track.appendChild(mk);
    var row = h('div', 'row'); row.style.marginTop = '14px'; stage.appendChild(row);
    var bw = h('button', 'btn ghost', 't4watch'); bw.id = 'btn-watch';
    var br = h('button', 'btn', 't4run'); br.id = 'btn-run';
    row.appendChild(bw); row.appendChild(br);
    var t0 = performance.now(), over = false;
    function posAt(now) { return ((now - t0) % CYC) / CYC; }
    (function tick() { if (over) return; mk.style.left = (posAt(performance.now()) * 100) + '%'; frame(tick); })();
    bw.onclick = function () {
      bw.disabled = true; br.disabled = true; setK(bw, 't4watching');
      later(function () { br.disabled = false; setK(bw, 't4watch'); }, CYC);
    };
    br.onclick = function () {
      if (over) return; over = true;
      var now = performance.now(), p = posAt(now), hit = z.some(function (q) { return p >= q[0] && p <= q[1]; });
      bw.disabled = br.disabled = true;
      mk.style.left = (p * 100) + '%';
      done({ success: !hit, watched: (now - t0) >= CYC, pos: p }, hit ? 't4hit' : 't4ok');
    };
    track._zones = z; track._t0 = t0; track._cyc = CYC; // for automated tests
  };

  // ---------- 5 breathe with the beast ----------
  MOUNT.breath = function (stage, fb, done) {
    var P = 4000, N = 3, wrap = h('div', 'breath'); stage.appendChild(wrap);
    var lung = h('div', 'lung'); wrap.appendChild(lung);
    var meter = h('div', 'meter'); var mi = document.createElement('i'); meter.appendChild(mi); wrap.appendChild(meter);
    var lab = h('div', 'status', 't5sync'); wrap.appendChild(lab);
    var btn = h('button', 'hold', 't5go'); btn.id = 'btn-hold'; wrap.appendChild(btn);
    var held = false, started = false, t0 = 0, ok = 0, tot = 0, over = false;
    function setHeld(v) { if (!started || over) return; held = v; btn.classList.toggle('on', v); lung.classList.toggle('held', v); }
    function start() {
      if (started) return; started = true; t0 = performance.now(); setK(btn, 't5hold');
      (function tick() {
        if (over) return;
        var el = performance.now() - t0, ph = (el % P) / P, growing = ph < 0.5;
        lung.style.transform = 'scale(' + (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph))) + ')';
        setK(lung, growing ? 't5in' : 't5out');
        tot++; if (held === growing) ok++;
        mi.style.width = Math.round(ok / tot * 100) + '%';
        if (el >= P * N) { over = true; btn.disabled = true; btn.classList.remove('on'); done({ sync: ok / tot }, 't5done'); return; }
        frame(tick);
      })();
    }
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!started) { start(); } setHeld(true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { btn.addEventListener(ev, function () { setHeld(false); }); });
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!started) start(); setHeld(true); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') setHeld(false); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  // ---------- 6 wind on the grass sea ----------
  MOUNT.grass = function (stage, fb, done) {
    var M = 8, s0 = rnd(M), k = [2, 3, -2, -3][rnd(4)], seq = [0, 1, 2].map(function (i) { return ((s0 + i * k) % M + M) % M; });
    var ans = ((s0 + 3 * k) % M + M) % M, replays = 0, phase = 'watch', over = false;
    var grid = h('div', 'grass'); stage.appendChild(grid);
    var patches = [];
    for (var i = 0; i < M; i++) (function (i) {
      var p = h('button', 'patch'); p.setAttribute('aria-label', String(i + 1)); p.setAttribute('data-i', i);
      p.onclick = function () {
        if (phase !== 'guess' || over) return; over = true;
        p.classList.add('pick'); patches[ans].classList.add('ans'); rb.disabled = true;
        done({ correct: i === ans, replays: replays }, i === ans ? 't6ok' : 't6no');
      };
      grid.appendChild(p); patches.push(p);
    })(i);
    var row = h('div', 'row'); row.style.marginTop = '12px'; stage.appendChild(row);
    var rb = h('button', 'btn ghost', 't6replay'); rb.id = 'btn-replay'; rb.disabled = true; row.appendChild(rb);
    function play() {
      phase = 'watch'; rb.disabled = true; setK(fb, 't6watchNow');
      seq.forEach(function (idx, n) {
        later(function () { patches[idx].classList.add('wind'); }, 500 + n * 1000);
        later(function () { patches[idx].classList.remove('wind'); }, 500 + n * 1000 + 700);
      });
      later(function () { phase = 'guess'; rb.disabled = false; setK(fb, 't6guess'); }, 500 + 3 * 1000);
    }
    rb.onclick = function () { if (phase !== 'guess' || over) return; replays++; play(); };
    grid._ans = ans; // for automated tests
    play();
  };

  // ---------- 7 one thought, many minds ----------
  MOUNT.link = function (stage, fb, done) {
    var W = 600, H = 380, pts = [], tries = 0;
    while (pts.length < 6 && tries < 5000) {
      tries++; var p = [50 + Math.random() * (W - 100), 45 + Math.random() * (H - 90)];
      if (pts.every(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) > 100; })) pts.push(p);
    }
    function dist(a, b) { return Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]); }
    function plen(o) { var L = 0; for (var i = 1; i < o.length; i++) L += dist(o[i - 1], o[i]); return L; }
    var best = Infinity;
    (function perm(o, rest) {
      if (!rest.length) { best = Math.min(best, plen(o)); return; }
      for (var i = 0; i < rest.length; i++) perm(o.concat(rest[i]), rest.slice(0, i).concat(rest.slice(i + 1)));
    })([], [0, 1, 2, 3, 4, 5]);
    var s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H }, stage);
    var lines = sv('g', {}, s), ng = sv('g', {}, s), path = [], over = false, els = [];
    var st = h('p', 'status', 't7left', { n: 6 }); st.style.marginTop = '8px'; stage.appendChild(st);
    var row = h('div', 'row'); stage.appendChild(row);
    var cb = h('button', 'btn ghost', 'retryLine'); cb.id = 'btn-clear'; row.appendChild(cb);
    cb.onclick = function () { if (over) return; path = []; lines.innerHTML = ''; els.forEach(function (e) { e.classList.remove('on'); }); setK(st, 't7left', { n: 6 }); };
    pts.forEach(function (p, i) {
      var g = sv('g', { class: 'node', tabindex: 0, role: 'button', 'data-i': i }, ng);
      sv('circle', { cx: p[0], cy: p[1], r: 36, fill: 'transparent' }, g);
      sv('circle', { cx: p[0], cy: p[1], r: 15, class: 'v' }, g);
      els.push(g);
      function tap() {
        if (over || path.indexOf(i) >= 0) return;
        if (path.length) { var a = pts[path[path.length - 1]]; sv('line', { x1: a[0], y1: a[1], x2: p[0], y2: p[1], class: 'link' }, lines); }
        path.push(i); g.classList.add('on'); setK(st, 't7left', { n: 6 - path.length });
        if (path.length === 6) { over = true; cb.disabled = true; done({ ratio: plen(path) / best, order: path.slice() }, 't7done'); }
      }
      g.addEventListener('click', tap);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    });
    s._best = best; s._pts = pts; // for automated tests
  };

  // ---------- reveal ----------
  function reveal() {
    screen();
    var out = Scoring.pick(results);
    app.appendChild(h('h2', '', 'revealTitle')).style.textAlign = 'center';
    var row = h('div', 'reveal'); app.appendChild(row);
    var order = Scoring.RING, els = {};
    order.forEach(function (tr) { els[tr] = badge(tr); row.appendChild(els[tr]); });
    var steps = 8 + order.indexOf(out.winner), n = 0;
    (function step() {
      order.forEach(function (tr) { els[tr].classList.remove('flash'); });
      if (n >= steps) { els[out.winner].classList.add('win'); later(function () { result(out); }, 900); return; }
      els[order[n % 4]].classList.add('flash'); n++; later(step, 220);
    })();
  }

  // ---------- result ----------
  function result(out) {
    screen();
    var w = out.winner, wrap = h('section', 'result');
    var left = h('div'); var big = badge(w, 'big c-' + w); left.appendChild(big);
    if (w === 'lage') { var nt = h('div', 'badge-note c-lage', 'note_lage'); nt.id = 'lage-note'; left.appendChild(nt); }
    wrap.appendChild(left);
    var right = h('div', 'card'); right.style.setProperty('--tc', 'var(--' + w + ')');
    var h2 = h('h2', 'c-' + w, 'takeIn', { tribe: '@' + w }); h2.id = 'result-title'; right.appendChild(h2);
    right.appendChild(h('p', '', 'verdict_' + w));
    right.appendChild(h('h3', '', 'strengthsH'));
    var ul = h('ul', 'strengths'); out.strengths.forEach(function (tag) { ul.appendChild(h('li', '', tag)); }); right.appendChild(ul);
    right.appendChild(h('h3', '', 'companionH'));
    right.appendChild(h('p', '', 'companion', { name: '@name_' + w }));
    right.appendChild(h('h3', '', 'nemesisH'));
    right.appendChild(h('p', '', 'nemesisLine', { a: '@' + out.breaks, b: '@' + out.brokenBy }));
    var ring = h('div', 'ring');
    Scoring.RING.concat(Scoring.RING[0]).forEach(function (tr, i) {
      if (i) ring.appendChild(document.createTextNode('→'));
      var b = h('b', 'c-' + tr, tr); if (tr === w) b.style.textDecoration = 'underline'; ring.appendChild(b);
    });
    right.appendChild(ring);
    right.appendChild(h('p', 'muted', 'ringNote')).style.marginTop = '4px';
    right.appendChild(h('h3', '', 'barsH'));
    var bars = h('div', 'bars'), mx = Math.max(1, Math.max.apply(null, Scoring.TRIBES.map(function (tr) { return out.scores[tr]; })));
    Scoring.TRIBES.forEach(function (tr) {
      var b = h('div', 'bar'); b.appendChild(h('span', 'c-' + tr, tr));
      var tk = h('span', 't'); var fi = document.createElement('i'); fi.className = 'bg-' + tr; fi.style.width = (out.scores[tr] / mx * 100) + '%';
      tk.appendChild(fi); b.appendChild(tk); bars.appendChild(b);
    });
    right.appendChild(bars);
    right.appendChild(h('p', 'muted', 'readMore')).style.marginTop = '18px';
    var acts = h('div', 'result-actions');
    var bPen = h('a', 'btn', 'readPenana'); bPen.id = 'btn-read-penana'; bPen.href = 'https://www.penana.com/story/234682'; bPen.target = '_blank'; bPen.rel = 'noopener noreferrer'; acts.appendChild(bPen);
    var bBlog = h('a', 'btn ghost', 'readBlog'); bBlog.id = 'btn-read-blog'; bBlog.href = 'https://yuanzikongjian.blogspot.com/'; bBlog.target = '_blank'; bBlog.rel = 'noopener noreferrer'; acts.appendChild(bBlog);
    var bHome = h('a', 'btn ghost', 'backHome'); bHome.id = 'btn-home'; bHome.setAttribute('data-href-zh', '../index.html'); bHome.setAttribute('data-href-en', '../en/index.html'); bHome.href = LANG === 'zh' ? '../index.html' : '../en/index.html'; acts.appendChild(bHome);
    var rb = h('button', 'btn ghost', 'restart'); rb.id = 'btn-restart'; rb.onclick = intro; acts.appendChild(rb);
    right.appendChild(acts);
    var dc = h('p', 'muted disclaimer', 'disclaimer'); dc.id = 'disclaimer'; right.appendChild(dc);
    wrap.appendChild(right); app.appendChild(wrap);
    app.setAttribute('data-winner', w);
  }

  // Test hooks (no network, no data leaves the page)
  window.RG = { intro: intro, trial: trial, reveal: reveal, result: function (r) { results = r; result(Scoring.pick(r)); }, results: function () { return results; } };
  applyLang();
  intro();
})();
