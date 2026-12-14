/* Tyeon Ford, MIT portfolio. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* keep scroll offsets in sync with the sticky window chrome */
  var chromeEl = $('.chrome');
  function measureChrome() {
    if (chromeEl) document.documentElement.style.setProperty('--chrome-h', chromeEl.offsetHeight + 'px');
  }
  measureChrome();
  window.addEventListener('resize', measureChrome);

  var projects = $$('.proj');
  var cats = $$('.cat');          // work, grouped by type
  var sections = $$('.spy');      // the groups plus honors and all files

  function iconUse(id) {
    return '<svg class="ico16" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }

  /* ---------- contents tree (task pane) and start menu ---------- */
  (function buildNav() {
    var tree = cats.map(function (c) {
      var items = $$('.proj', c).map(function (p) {
        return '<li><a href="#' + p.id + '" data-target="' + p.id + '">' + iconUse(p.getAttribute('data-icon')) +
          '<span>' + p.getAttribute('data-short') + '</span></a></li>';
      }).join('');
      return '<p class="tp-cat"><a href="#' + c.id + '">' + c.getAttribute('data-name') + '</a></p><ul>' + items + '</ul>';
    }).join('');
    tree += '<p class="tp-cat"><a href="#honors">Honors and awards</a></p><p class="tp-cat"><a href="#all-files">All files</a></p>';
    var jump = $('#tp-jump');
    if (jump) jump.innerHTML = tree;
    var sm = $('#sm-sections');
    if (sm) sm.innerHTML = sections.map(function (sec) {
      var icon = sec.id === 'honors' ? 'i-trophy' : 'i-folder';
      return '<li><a href="#' + sec.id + '">' + iconUse(icon) + '<span>' + sec.getAttribute('data-name') + '</span></a></li>';
    }).join('');
  })();

  /* ---------- where you are: toolbar, address bar, status bar, contents ---------- */
  var addr = $('#addr-path'), where = $('#sb-where');
  var tbBtns = $$('.tb-btn');
  function keepVisible(b) {
    var bar = b.closest('.toolbar');
    if (bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = Math.max(0, b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2);
    }
  }
  function setSection(sec) {
    addr.textContent = 'C:\\Tyeon\\MIT_Portfolio' + (sec ? '\\' + sec.getAttribute('data-path') : '');
    where.textContent = sec ? sec.getAttribute('data-name') : 'Introduction';
    tbBtns.forEach(function (b) {
      if (sec && b.getAttribute('href') === '#' + sec.id) { b.setAttribute('aria-current', 'true'); keepVisible(b); }
      else b.removeAttribute('aria-current');
    });
  }
  function markProject(id) {
    $$('#tp-jump a[data-target]').forEach(function (a) {
      var on = a.getAttribute('data-target') === id;
      a.classList.toggle('here', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  setSection(null);
  if ('IntersectionObserver' in window) {
    var secSeen = {}, projSeen = {};
    var secSpy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { secSeen[e.target.id] = e.isIntersecting; });
      var cur = null;
      sections.forEach(function (s) { if (!cur && secSeen[s.id]) cur = s; });
      setSection(cur);
    }, { rootMargin: '-30% 0px -60% 0px' });
    sections.forEach(function (s) { secSpy.observe(s); });

    var projSpy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { projSeen[e.target.id] = e.isIntersecting; });
      var cur = null;
      projects.forEach(function (p) { if (!cur && projSeen[p.id]) cur = p.id; });
      markProject(cur);
    }, { rootMargin: '-35% 0px -55% 0px' });
    projects.forEach(function (p) { projSpy.observe(p); });
  }

  /* ---------- start menu ---------- */
  var startBtn = $('#start-btn');
  var startMenu = $('#start-menu');
  function openStart(open) {
    startMenu.hidden = !open;
    startBtn.setAttribute('aria-expanded', String(open));
    if (open) { var f = $('a', startMenu); if (f) f.focus(); }
  }
  startBtn.addEventListener('click', function (e) { e.stopPropagation(); openStart(startMenu.hidden); });
  document.addEventListener('click', function (e) {
    if (!startMenu.hidden && !startMenu.contains(e.target) && e.target !== startBtn) openStart(false);
  });
  startMenu.addEventListener('click', function (e) { if (e.target.closest('a')) openStart(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !startMenu.hidden) { openStart(false); startBtn.focus(); }
  });

  /* ---------- clock ---------- */
  var clock = $('#clock');
  function tick() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    clock.textContent = ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  tick(); setInterval(tick, 20000);

  /* ---------- optional images (removed if the file is missing) ---------- */
  $$('[data-optional] img').forEach(function (img) {
    var fig = img.closest('[data-optional]');
    function changed() { document.dispatchEvent(new CustomEvent('optional-change')); }
    function show() { fig.classList.add('ok'); changed(); }
    function drop() { if (fig && fig.parentNode) fig.parentNode.removeChild(fig); changed(); }
    if (img.complete) { if (img.naturalWidth > 0) show(); else drop(); }
    img.addEventListener('load', show);
    img.addEventListener('error', drop);
    img.loading = 'eager';
  });

  /* ================================================================
     Light ring
  ================================================================ */
  var WAVES = {
    sinusoidal: function (x) { return 0.5 + 0.5 * Math.sin(2 * Math.PI * x); },
    triangle:   function (x) { var f = x - Math.floor(x); return 1 - Math.abs(2 * f - 1); },
    rectangle:  function (x) { var f = x - Math.floor(x); return f < 0.5 ? 1 : 0.06; },
    modulated:  function (x) {
      var carrier = 0.5 + 0.5 * Math.sin(2 * Math.PI * 4 * x);
      var envelope = 0.5 + 0.5 * Math.sin(2 * Math.PI * x);
      return carrier * (0.2 + 0.8 * envelope);
    }
  };
  var TONES = { '#F5A623': 330, '#4FD8E8': 262, '#B79CFF': 392 };
  var audio = { ctx: null, osc: null, gain: null };

  var ringSvg = $('#ring');
  var ledsG = $('#ring-leds');
  var glowG = $('#ring-glow');
  var NS = 'http://www.w3.org/2000/svg';
  var LEDN = 6, CX = 160, CY = 160, R_IN = 52, R_OUT = 70;
  var leds = [], glows = [];

  function arcPath(a0, a1, r0, r1) {
    var p = function (a, r) { return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
    var A = p(a0, r1), B = p(a1, r1), C = p(a1, r0), D = p(a0, r0);
    return 'M' + A[0].toFixed(2) + ' ' + A[1].toFixed(2) +
      ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + B[0].toFixed(2) + ' ' + B[1].toFixed(2) +
      ' L' + C[0].toFixed(2) + ' ' + C[1].toFixed(2) +
      ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + D[0].toFixed(2) + ' ' + D[1].toFixed(2) + ' Z';
  }
  if (ringSvg) {
    var span = (2 * Math.PI) / LEDN, gap = 0.2;
    for (var i = 0; i < LEDN; i++) {
      var a0 = -Math.PI / 2 + i * span + gap / 2;
      var a1 = a0 + span - gap;
      var d = arcPath(a0, a1, R_IN, R_OUT);
      var g = document.createElementNS(NS, 'path'); g.setAttribute('d', arcPath(a0, a1, R_IN - 6, R_OUT + 10));
      glowG.appendChild(g); glows.push(g);
      var l = document.createElementNS(NS, 'path'); l.setAttribute('d', d);
      l.setAttribute('stroke', '#15131c'); l.setAttribute('stroke-width', '1.5');
      ledsG.appendChild(l); leds.push(l);
    }
  }

  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(c1, c2, t) {
    return 'rgb(' + Math.round(c1[0] + (c2[0] - c1[0]) * t) + ',' + Math.round(c1[1] + (c2[1] - c1[1]) * t) + ',' + Math.round(c1[2] + (c2[2] - c1[2]) * t) + ')';
  }
  var OFF = [42, 37, 52];

  var ring = {
    wave: 'sinusoidal', color: '#F5A623', speed: 0.8,
    playing: !reduceMotion, t: 0.15, booting: !reduceMotion, bootStart: 0,
    sound: false, visible: true, history: []
  };

  var scope = $('#scope');
  var sctx = scope ? scope.getContext('2d') : null;
  var roWave = $('#ro-wave'), roVal = $('#ro-val');
  var lastRead = 0;

  function drawRing(now) {
    var rgb = hexToRgb(ring.color);
    var fn = WAVES[ring.wave];
    var bootLit = LEDN;
    if (ring.booting) {
      bootLit = Math.floor((now - ring.bootStart) / 140);
      if (bootLit >= LEDN + 2) ring.booting = false;
    }
    var b0 = 0;
    for (var i = 0; i < LEDN; i++) {
      var b = fn(ring.t - i / LEDN);
      if (ring.booting) b = i < bootLit ? 1 : 0;
      if (i === 0) b0 = b;
      leds[i].setAttribute('fill', mix(OFF, rgb, b));
      glows[i].setAttribute('fill', ring.color);
      glows[i].setAttribute('opacity', (0.85 * b).toFixed(3));
    }
    if (!ring.booting) {
      ring.history.push(b0);
      if (ring.history.length > 140) ring.history.shift();
    }
    drawScope(rgb);
    if (now - lastRead > 120) {
      roWave.textContent = ring.wave;
      roVal.textContent = 'brightness ' + b0.toFixed(2);
      lastRead = now;
    }
    if (audio.gain) audio.gain.gain.setTargetAtTime(ring.sound && ring.playing ? b0 * 0.12 : 0, audio.ctx.currentTime, 0.03);
  }

  function drawScope(rgb) {
    if (!sctx) return;
    var W = scope.width, H = scope.height;
    sctx.clearRect(0, 0, W, H);
    sctx.strokeStyle = 'rgba(154,143,208,.25)'; sctx.lineWidth = 1;
    sctx.beginPath(); sctx.moveTo(0, H - 6); sctx.lineTo(W, H - 6); sctx.stroke();
    var hist = ring.history.length ? ring.history : previewHistory();
    sctx.strokeStyle = mix([255, 255, 255], rgb, 0.85); sctx.lineWidth = 3; sctx.lineJoin = 'round';
    sctx.beginPath();
    for (var k = 0; k < hist.length; k++) {
      var x = W - (hist.length - 1 - k) * (W / 139);
      var y = H - 6 - hist[k] * (H - 14);
      if (k === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
    }
    sctx.stroke();
  }
  function previewHistory() {
    var arr = [], fn = WAVES[ring.wave];
    for (var k = 0; k < 140; k++) arr.push(fn(ring.t - (139 - k) * 0.02));
    return arr;
  }

  var lastNow = 0, rafId = null;
  function loop(now) {
    rafId = null;
    var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    if (ring.playing && !ring.booting) ring.t += dt * ring.speed;
    drawRing(now);
    if (ring.playing && ring.visible && !document.hidden) rafId = requestAnimationFrame(loop);
  }
  function kick() { if (!rafId && ring.playing && ring.visible && !document.hidden) { lastNow = 0; rafId = requestAnimationFrame(loop); } }
  function redraw() { ring.history = []; drawRing(performance.now()); }

  if (ringSvg) {
    ring.bootStart = performance.now();
    drawRing(ring.bootStart);
    kick();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        ring.visible = es[0].isIntersecting; kick();
      }).observe(ringSvg);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspendAudio(); kick(); });

    $$('#wave-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        ring.wave = b.getAttribute('data-wave');
        $$('#wave-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        redraw();
      });
    });
    $$('#color-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        ring.color = b.getAttribute('data-color');
        $$('#color-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (audio.osc) audio.osc.frequency.setTargetAtTime(TONES[ring.color] || 330, audio.ctx.currentTime, 0.05);
        redraw();
      });
    });
    $('#speed').addEventListener('input', function (e) { ring.speed = parseFloat(e.target.value); });

    var playBtn = $('#play-btn');
    function syncPlay() {
      playBtn.textContent = ring.playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', String(ring.playing));
    }
    syncPlay();
    playBtn.addEventListener('click', function () {
      ring.playing = !ring.playing; ring.booting = false; syncPlay();
      if (ring.playing) kick(); else drawRing(performance.now());
    });

    $('#sound-btn').addEventListener('click', function (e) {
      ring.sound = !ring.sound;
      e.currentTarget.textContent = ring.sound ? 'Sound on' : 'Sound off';
      e.currentTarget.setAttribute('aria-pressed', String(ring.sound));
      if (ring.sound) startAudio(); else suspendAudio();
      if (ring.sound && !ring.playing) { ring.playing = true; ring.booting = false; syncPlay(); kick(); }
    });
  }

  /* ---------- tone (Web Audio) ---------- */
  function startAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audio.ctx) {
      audio.ctx = new AC();
      audio.osc = audio.ctx.createOscillator();
      audio.gain = audio.ctx.createGain();
      audio.osc.type = 'sine';
      audio.osc.frequency.value = TONES[ring.color] || 330;
      audio.gain.gain.value = 0;
      audio.osc.connect(audio.gain).connect(audio.ctx.destination);
      audio.osc.start();
    }
    audio.ctx.resume();
    pauseTrack();
  }
  function suspendAudio() {
    if (audio.ctx) { audio.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.02); setTimeout(function () { if (!ring.sound || document.hidden) audio.ctx.suspend(); }, 120); }
  }

  /* ---------- waveform strip ---------- */
  (function drawStrip() {
    var svg = $('#wavestrip');
    if (!svg) return;
    var names = ['sinusoidal', 'triangle', 'rectangle', 'modulated'];
    var colors = ['#F5A623', '#4FD8E8', '#B79CFF', '#F2C14E'];
    var w = 880 / 4, out = '';
    names.forEach(function (n, k) {
      var x0 = k * w + 18, x1 = (k + 1) * w - 14, top = 40, bot = 122, d = '';
      for (var s = 0; s <= 120; s++) {
        var u = s / 120, x = x0 + u * (x1 - x0), y = bot - WAVES[n](u * 2) * (bot - top);
        d += (s ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
      }
      out += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + bot + '" y2="' + bot + '" stroke="#2f2856"/>';
      out += '<path d="' + d + '" fill="none" stroke="' + colors[k] + '" stroke-width="3" stroke-linejoin="round"/>';
      out += '<text x="' + x0 + '" y="26" fill="#d9d0ff" font-family="VT323, monospace" font-size="22">' + n + '</text>';
      if (k) out += '<line x1="' + (k * w) + '" x2="' + (k * w) + '" y1="12" y2="138" stroke="#2f2856"/>';
    });
    svg.innerHTML = out;
  })();

  /* ================================================================
     Video facade
  ================================================================ */
  $$('.yt').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-yt');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      f.title = 'Interconnected, human-robot dance performance';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      btn.parentNode.replaceChild(f, btn);
      pauseTrack();
    });
  });

  /* ================================================================
     Music player
  ================================================================ */
  var audioEl = $('#audio');
  var esWrap = $('#es-wrap'), esFrame = $('#es-frame');
  var npTitle = $('#np-title'), npMeta = $('#np-meta');
  var eqBars = $$('.eq i');
  var eqTimer = null;

  function eq(on) {
    clearInterval(eqTimer);
    if (on && !reduceMotion) {
      eqTimer = setInterval(function () { eqBars.forEach(function (b) { b.style.height = (6 + Math.random() * 30) + 'px'; }); }, 140);
    } else {
      eqBars.forEach(function (b) { b.style.height = '5px'; });
    }
  }
  function pauseTrack() { if (audioEl && !audioEl.paused) audioEl.pause(); }

  $$('.playlist button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.playlist button').forEach(function (x) { x.classList.toggle('on', x === b); });
      npTitle.textContent = b.getAttribute('data-title');
      npMeta.textContent = b.getAttribute('data-meta');
      if (ring.sound) { ring.sound = false; var sb = $('#sound-btn'); sb.textContent = 'Sound off'; sb.setAttribute('aria-pressed', 'false'); suspendAudio(); }
      var src = b.getAttribute('data-src');
      if (src) {
        esFrame.src = 'about:blank'; esWrap.hidden = true;
        audioEl.hidden = false;
        if (audioEl.getAttribute('src') !== src) audioEl.src = src;
        audioEl.play().catch(function () { /* user can press play */ });
      } else {
        pauseTrack(); audioEl.hidden = true; eq(false);
        esFrame.src = 'https://earsketch.gatech.edu/earsketch2/?sharing=' + b.getAttribute('data-earsketch') + '&embedded=true';
        esWrap.hidden = false;
      }
    });
  });
  if (audioEl) {
    audioEl.addEventListener('play', function () { eq(true); });
    audioEl.addEventListener('pause', function () { eq(false); });
    audioEl.addEventListener('ended', function () { eq(false); });
  }

  /* ================================================================
     All files: sorting + thumbnails
  ================================================================ */
  var tbody = $('#index-body');
  var rows = $$('tr', tbody);
  var featuredIds = projects.map(function (p) { return '#' + p.id; });
  rows.forEach(function (r) {
    var a = $('td a', r);
    if (a && featuredIds.indexOf(a.getAttribute('href')) > -1) r.classList.add('feat');
  });
  var sortState = { key: 'year', dir: -1 };
  function cellText(r, i) { return r.children[i].textContent.trim().toLowerCase(); }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  var byName = function (a, b) { return cmp(cellText(a, 0), cellText(b, 0)); };
  var byType = function (a, b) { return cmp(cellText(a, 1), cellText(b, 1)); };
  /* ties fall back to name */
  function sortRows(key, dir) {
    rows.sort(function (a, b) {
      if (key === 'type') return dir * byType(a, b) || byName(a, b);
      return dir * byName(a, b);
    });
    rows.forEach(function (r) { tbody.appendChild(r); });
    $$('.details th').forEach(function (th) {
      var btn = $('button', th);
      if (!btn) return;
      th.setAttribute('aria-sort', btn.getAttribute('data-sort') === key ? (dir === 1 ? 'ascending' : 'descending') : 'none');
    });
    sortState = { key: key, dir: dir };
    if (!$('#thumbs').hidden) buildThumbs();
  }
  $$('.details th button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-sort');
      var dir = sortState.key === key ? -sortState.dir : 1;
      sortRows(key, dir);
    });
  });
  sortRows('type', 1);

  function buildThumbs() {
    var ul = $('#thumbs');
    ul.innerHTML = rows.map(function (r) {
      var a = $('td a', r);
      var name = r.children[0].textContent.trim();
      var thumb = r.getAttribute('data-thumb');
      var icon = r.getAttribute('data-icon') || 'i-folder';
      var frame = '<span class="thumb-frame">' + (thumb
        ? '<img src="' + thumb + '" alt="" loading="lazy">'
        : '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>') + '</span>';
      var label = '<span>' + name + '</span>';
      return a
        ? '<li><a href="' + a.getAttribute('href') + '">' + frame + label + '</a></li>'
        : '<li><span class="tcell">' + frame + label + '</span></li>';
    }).join('');
    $$('img', ul).forEach(function (img) {
      img.addEventListener('error', function () {
        var li = img.closest('li'), row = rows.filter(function (r) { return r.getAttribute('data-thumb') === img.getAttribute('src'); })[0];
        var icon = (row && row.getAttribute('data-icon')) || 'i-folder';
        img.parentNode.innerHTML = '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>';
      });
    });
  }
  $$('.view-toggle button').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-view');
      $$('.view-toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#details').hidden = v !== 'details';
      $('#thumbs').hidden = v !== 'thumbs';
      if (v === 'thumbs') buildThumbs();
    });
  });

  /* ---------- slideshows (picture viewer) ----------
     Each .slideshow holds plain <figure>s. Without JS they stack.
     With JS: one picture at a time, arrows, a filmstrip, autoplay that
     pauses on hover, focus, any manual step, when off screen, and for
     reduced motion. */
  var ICON_PREV = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 4v8M10.5 4v8"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="fill" d="M5.5 3.8v8.4L12 8z"/></svg>';

  function slideshow(root) {
    var label = root.getAttribute('data-label') || 'Pictures';
    var delay = parseInt(root.getAttribute('data-autoplay') || '6000', 10);
    if (root.getAttribute('data-ratio')) root.style.setProperty('--ss-ratio', root.getAttribute('data-ratio'));
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'slideshow');
    root.setAttribute('aria-label', label);

    var stage = document.createElement('div');
    stage.className = 'ss-stage';
    var figs = $$(':scope > figure', root);
    figs.forEach(function (f) { stage.appendChild(f); f.setAttribute('aria-roledescription', 'slide'); });

    var bar = document.createElement('div');
    bar.className = 'ss-bar';
    bar.innerHTML =
      '<button type="button" class="ss-btn ss-prev" aria-label="Previous picture">' + ICON_PREV + '</button>' +
      '<button type="button" class="ss-btn ss-next" aria-label="Next picture">' + ICON_NEXT + '</button>' +
      '<span class="ss-count"></span>' +
      '<button type="button" class="ss-btn ss-play"></button>' +
      '<a class="ss-full" target="_blank" rel="noopener">Open full size</a>';
    var strip = document.createElement('div');
    strip.className = 'ss-thumbs';

    root.appendChild(stage);
    root.appendChild(bar);
    root.appendChild(strip);
    root.classList.add('ss-ready');

    var btnPrev = $('.ss-prev', bar), btnNext = $('.ss-next', bar), btnPlay = $('.ss-play', bar);
    var count = $('.ss-count', bar), full = $('.ss-full', bar);
    var idx = 0, userPaused = reduceMotion, hovering = false, focused = false, inView = false, timer = 0;

    function slides() {
      return figs.filter(function (f) {
        return f.parentNode === stage && (!f.hasAttribute('data-optional') || f.classList.contains('ok'));
      });
    }
    function captionOf(f) {
      var c = $('figcaption', f), img = $('img', f);
      return (c && c.textContent.trim()) || (img && img.getAttribute('alt')) || '';
    }
    function buildStrip() {
      var list = slides();
      strip.innerHTML = '';
      list.forEach(function (f, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ss-thumb';
        b.setAttribute('aria-label', 'Show picture ' + (i + 1) + ': ' + captionOf(f));
        var img = $('img', f);
        if (img) {
          var t = document.createElement('img');
          t.src = img.getAttribute('src'); t.alt = ''; t.loading = 'lazy';
          b.appendChild(t);
        } else {
          b.innerHTML = '<svg aria-hidden="true"><use href="#i-doc"/></svg>';
        }
        b.addEventListener('click', function () { go(i, true); });
        strip.appendChild(b);
      });
    }
    function render() {
      var list = slides(), n = list.length;
      if (idx >= n) idx = 0;
      figs.forEach(function (f) {
        var on = f === list[idx];
        f.classList.toggle('is-active', on);
        if (on) { f.removeAttribute('aria-hidden'); f.inert = false; }
        else { f.setAttribute('aria-hidden', 'true'); f.inert = true; }
      });
      list.forEach(function (f, i) { f.setAttribute('aria-label', (i + 1) + ' of ' + n); });
      count.textContent = (idx + 1) + ' of ' + n;
      $$('.ss-thumb', strip).forEach(function (t, i) {
        if (i === idx) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      var cur = list[idx], img = cur && !cur.classList.contains('video') && $('img', cur);
      if (img) { full.href = img.getAttribute('src'); full.hidden = false; } else { full.hidden = true; }
      var many = n > 1;
      btnPrev.hidden = btnNext.hidden = btnPlay.hidden = count.hidden = !many;
      strip.hidden = !many;
      btnPlay.innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
      btnPlay.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
      btnPlay.setAttribute('aria-pressed', String(!userPaused));
      var t = $$('.ss-thumb', strip)[idx];
      if (t && strip.scrollWidth > strip.clientWidth) {
        var l = t.offsetLeft - strip.clientWidth / 2 + t.offsetWidth / 2;
        strip.scrollTo({ left: l, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
    function go(i, manual) {
      var n = slides().length;
      if (!n) return;
      idx = (i + n) % n;
      if (manual) {
        userPaused = true;
        count.setAttribute('aria-live', 'polite');
      }
      render();
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      var run = !userPaused && !hovering && !focused && inView && !document.hidden && slides().length > 1;
      if (run) timer = setTimeout(function () { count.removeAttribute('aria-live'); go(idx + 1, false); }, delay);
    }

    stage.addEventListener('click', function (e) {
      if (e.target.closest('.yt, iframe')) { userPaused = true; render(); schedule(); }
    });
    btnPrev.addEventListener('click', function () { go(idx - 1, true); });
    btnNext.addEventListener('click', function () { go(idx + 1, true); });
    btnPlay.addEventListener('click', function () {
      userPaused = !userPaused;
      render();
      if (!userPaused) { clearTimeout(timer); timer = setTimeout(function () { go(idx + 1, false); }, 1200); }
      else schedule();
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1, true); }
    });
    if (window.matchMedia('(hover: hover)').matches) {
      root.addEventListener('mouseenter', function () { hovering = true; schedule(); });
      root.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    }
    root.addEventListener('focusin', function () { focused = true; schedule(); });
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) { focused = false; schedule(); }
    });
    var x0 = null;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1), true);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; schedule(); }, { threshold: 0.6 }).observe(stage);
    } else { inView = true; }
    document.addEventListener('visibilitychange', schedule);
    document.addEventListener('optional-change', function () { buildStrip(); render(); });

    buildStrip();
    render();
    schedule();
  }
  $$('.slideshow').forEach(slideshow);

  /* ---------- full screen from the title bar's maximize button ---------- */
  (function () {
    var btn = $('#win-max'), root = document.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!btn || !req) return;
    btn.hidden = false;
    function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
    function sync() {
      var on = isFull();
      btn.setAttribute('aria-label', on ? 'Exit full screen' : 'View full screen');
      btn.title = on ? 'Exit full screen' : 'Full screen';
      btn.setAttribute('aria-pressed', String(on));
    }
    btn.addEventListener('click', function () {
      if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else req.call(root);
    });
    document.addEventListener('fullscreenchange', function () { sync(); measureChrome && measureChrome(); });
    document.addEventListener('webkitfullscreenchange', sync);
    sync();
  })();

  /* ---------- Dresscode playground ---------- */
  (function () {
    var cv = $('#dc-canvas'), code = $('#dc-code');
    if (!cv || !code) return;
    var ctx = cv.getContext('2d');
    var DIR = 'assets/img/dc-play/';
    var START = code.value;
    var wardrobe = {
      skin: { original: 'skin-original.png', warm: 'skin-warm.png', olive: 'skin-olive.png' },
      hair: { swoop: 'hair-swoop.png', bob: 'hair-bob.svg' },
      top: { tee: 'top-tee.png', blouse: 'top-blouse.svg', cardigan: 'top-cardigan.svg' },
      bottom: { shorts: 'bottom-shorts.png', skirt: 'bottom-skirt.svg' },
      shoes: { boots: 'shoes-boots.png', flats: 'shoes-flats.svg' },
      accessory: { bow: 'accessory-bow.svg', necklace: 'accessory-necklace.svg' }
    };
    var colors = { original: null, rose: '#e59aa8', sage: '#9cb98f', lavender: '#b7a3e0', sky: '#8fc3e8', butter: '#f1d47a' };
    var order = ['bottom', 'shoes', 'top', 'hair', 'accessory'];
    var names = ['skin', 'hair', 'top', 'topColor', 'bottom', 'shoes', 'accessory'];
    var cache = {};
    var state = { skin: 'original', hair: 'swoop', top: 'tee', topColor: 'original', bottom: 'shorts', shoes: 'boots', accessory: 'bow' };
    var status = $('#dc-status');

    function load(file) {
      if (!cache[file]) cache[file] = new Promise(function (res) {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () { res(null); };
        im.src = DIR + file;
      });
      return cache[file];
    }
    function hexRGB(h) {
      h = h.replace('#', '');
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    /* recolor a layer by its brightness, so the line art stays dark */
    function tinted(im, hex) {
      var c = document.createElement('canvas'); c.width = 400; c.height = 600;
      var x = c.getContext('2d');
      x.drawImage(im, 0, 0, 400, 600);
      try {
        var d = x.getImageData(0, 0, 400, 600), p = d.data, sum = 0, n = 0, i, L;
        for (i = 0; i < p.length; i += 4) {
          if (p[i + 3] < 200) continue;
          L = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
          if (L > 0.35) { sum += L; n++; }
        }
        var ref = n ? sum / n : 0.6, t = hexRGB(hex);
        for (i = 0; i < p.length; i += 4) {
          if (!p[i + 3]) continue;
          L = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255 / ref;
          p[i] = Math.min(255, t[0] * L); p[i + 1] = Math.min(255, t[1] * L); p[i + 2] = Math.min(255, t[2] * L);
        }
        x.putImageData(d, 0, 0);
      } catch (e) { /* a tainted canvas keeps the original colors */ }
      return c;
    }
    var drawId = 0;
    function draw() {
      var id = ++drawId;
      var files = [wardrobe.skin[state.skin], 'eyes.png'];
      order.forEach(function (k) { if (state[k] !== 'none') files.push(wardrobe[k][state[k]]); });
      return Promise.all(files.map(load)).then(function (ims) {
        if (id !== drawId) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.setTransform(2, 0, 0, 2, -128, -60);
        ims.forEach(function (im, i) {
          if (!im) return;
          var tint = state.topColor !== 'original' && files[i] === wardrobe.top[state.top] ? (colors[state.topColor] || state.topColor) : null;
          ctx.drawImage(tint ? tinted(im, tint) : im, 0, 0, 400, 600);
        });
        var bits = [state.skin + ' skin'];
        if (state.hair !== 'none') bits.push(state.hair + ' hair');
        if (state.top !== 'none') bits.push((state.topColor !== 'original' ? state.topColor + ' ' : '') + state.top);
        ['bottom', 'shoes', 'accessory'].forEach(function (k) { if (state[k] !== 'none') bits.push(state[k]); });
        cv.setAttribute('aria-label', 'The Dresscode character wearing: ' + bits.join(', '));
      });
    }
    function say(msg, err) { status.textContent = msg; status.classList.toggle('err', !!err); }
    function closest(word, list) {
      var best = null, bd = 99;
      list.forEach(function (w) {
        var a = word.toLowerCase(), b = w.toLowerCase(), m = [], i, j;
        for (i = 0; i <= a.length; i++) { m[i] = [i]; for (j = 1; j <= b.length; j++) m[i][j] = i ? Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; }
        if (m[a.length][b.length] < bd) { bd = m[a.length][b.length]; best = w; }
      });
      return bd <= 3 ? best : null;
    }
    /* a tiny parser: the code is read, never executed */
    function run() {
      var lines = code.value.split('\n'), next = {}, changed = [], k;
      for (k in state) next[k] = state[k];
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/\/\/.*$/, '').trim();
        if (!line) continue;
        var m = line.match(/^(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*=\s*(.*?)\s*;?$/);
        if (!m) return say('Line ' + (i + 1) + ': I expected something like const top = "tee";', true);
        var name = m[2], raw = m[3];
        if (names.indexOf(name) < 0) {
          var guess = closest(name, names);
          return say('Line ' + (i + 1) + ': there is no variable called ' + name + '.' + (guess ? ' Did you mean ' + guess + '?' : ''), true);
        }
        var sm = raw.match(/^(["'`])(.*)\1$/);
        if (!sm) return say('Line ' + (i + 1) + ': ' + name + ' needs a string, so put the value in quotes, like "' + raw.replace(/["'`;]/g, '') + '".', true);
        var val = sm[2].trim();
        var okVals = name === 'topColor' ? Object.keys(colors) : Object.keys(wardrobe[name]).concat(name === 'skin' ? [] : ['none']);
        var valid = okVals.indexOf(val) >= 0 || (name === 'topColor' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(val));
        if (!valid) {
          var g = closest(val, okVals);
          return say('Line ' + (i + 1) + ': "' + val + '" is not in the wardrobe for ' + name + '.' + (g ? ' Did you mean "' + g + '"?' : ' Try ' + okVals.slice(0, 3).map(function (v) { return '"' + v + '"'; }).join(', ') + '.'), true);
        }
        next[name] = val;
      }
      for (k in next) if (next[k] !== state[k]) changed.push(k + ' is now "' + next[k] + '"');
      state = next;
      draw();
      say(!changed.length ? 'Ran it. Nothing changed, so try a new value.' :
        changed.length < 3 ? 'Ran it. ' + changed.join(', and ') + '.' :
        'Ran it. ' + changed.length + ' values changed.');
    }
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
    $('#dc-run').addEventListener('click', run);
    code.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    $('#dc-shuffle').addEventListener('click', function () {
      var v = {
        skin: pick(Object.keys(wardrobe.skin)), hair: pick(Object.keys(wardrobe.hair)), top: pick(Object.keys(wardrobe.top)),
        topColor: pick(Object.keys(colors)), bottom: pick(Object.keys(wardrobe.bottom)), shoes: pick(Object.keys(wardrobe.shoes)),
        accessory: pick(Object.keys(wardrobe.accessory).concat(['none']))
      };
      code.value = names.map(function (n) { return 'const ' + n + ' = "' + v[n] + '";'; }).join('\n');
      run();
    });
    $('#dc-reset').addEventListener('click', function () { code.value = START; run(); });
    draw();
  })();

  /* ---------- Soap film toy ---------- */
  (function () {
    var cv = $('#film-canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var slider = $('#film-thick'), out = $('#film-nm'), marker = $('#film-marker'), strip = $('#film-strip');
    var playBtn = $('#film-play'), stirBtn = $('#film-stir');
    var N_D = 701, D_STEP = 2, N_C = 32;          // thickness 0 to 1400 nm, 32 viewing angles
    var lut = null, n = 1.33;

    /* CIE 1931 colour matching functions, multi-lobe fit (Wyman, Sloan and Shirley 2013) */
    function g(l, mu, s1, s2) { var t = (l - mu) / (l < mu ? s1 : s2); return Math.exp(-0.5 * t * t); }
    function xbar(l) { return 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2); }
    function ybar(l) { return 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1); }
    function zbar(l) { return 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8); }
    function toRGB(X, Y, Z) {
      return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
    }
    function gamma(c) { c = c < 0 ? 0 : c > 1 ? 1 : c; return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
    /* reflectance of a thin film in air: two Fresnel interfaces with Airy summation, s and p averaged */
    function airy(r, cd) { var r2 = r * r; return 2 * r2 * (1 - cd) / (1 + r2 * r2 - 2 * r2 * cd); }
    function build() {
      var L = [], i, j, k, l;
      for (l = 380; l <= 780; l += 5) L.push(l);
      var xs = L.map(xbar), ys = L.map(ybar), zs = L.map(zbar), W = [0, 0, 0];
      for (k = 0; k < L.length; k++) { W[0] += xs[k]; W[1] += ys[k]; W[2] += zs[k]; }
      var white = toRGB(W[0] / W[1], 1, W[2] / W[1]);
      lut = new Uint8ClampedArray(N_D * N_C * 3);
      for (j = 0; j < N_C; j++) {
        var ci = Math.max(0.02, j / (N_C - 1)), si = Math.sqrt(1 - ci * ci);
        var ct = Math.sqrt(1 - (si / n) * (si / n));
        var rs = (ci - n * ct) / (ci + n * ct), rp = (n * ci - ct) / (n * ci + ct);
        for (i = 0; i < N_D; i++) {
          var d = i * D_STEP, X = 0, Y = 0, Z = 0;
          for (k = 0; k < L.length; k++) {
            var cd = Math.cos(4 * Math.PI * n * d * ct / L[k]);
            var R = 0.5 * (airy(rs, cd) + airy(rp, cd));
            X += R * xs[k]; Y += R * ys[k]; Z += R * zs[k];
          }
          var c = toRGB(X / W[1], Y / W[1], Z / W[1]), o = (j * N_D + i) * 3, EXP = 5;
          for (var q = 0; q < 3; q++) lut[o + q] = 255 * gamma(EXP * c[q] / white[q]);
        }
      }
    }

    /* the stripe under the slider: colours from 0 to 1200 nm, seen straight on */
    function drawStrip() {
      var sx = strip.getContext('2d'), w = strip.width, h = strip.height, im = sx.createImageData(w, h);
      for (var x = 0; x < w; x++) {
        var i = Math.min(N_D - 1, Math.round(x / (w - 1) * 1200 / D_STEP)), o = ((N_C - 1) * N_D + i) * 3;
        for (var y = 0; y < h; y++) { var p = (y * w + x) * 4; im.data[p] = lut[o]; im.data[p + 1] = lut[o + 1]; im.data[p + 2] = lut[o + 2]; im.data[p + 3] = 255; }
      }
      sx.putImageData(im, 0, 0);
    }

    /* geometry of the bubble, worked out once per canvas size */
    var W, H, R, geo, base, img, G = 96, field = new Float32Array(G * G);
    function setup() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var css = cv.getBoundingClientRect().width || 300;
      W = H = Math.max(200, Math.round(css * dpr));
      cv.width = W; cv.height = H;
      R = W * 0.43;
      img = ctx.createImageData(W, H);
      base = new Uint8ClampedArray(W * H * 4);
      geo = { idx: new Int32Array(W * H).fill(-1), cov: new Float32Array(W * H), cosI: new Uint8Array(W * H), env: new Float32Array(W * H), add: new Float32Array(W * H), gx: new Float32Array(W * H), gy: new Float32Array(W * H) };
      var cx = W / 2, cy = H / 2, px = 0;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++, px++) {
        var u = (x + 0.5 - cx) / (W * 0.62), v = (y + 0.5 - cy) / (H * 0.62), rr = Math.sqrt(u * u + v * v);
        var bg = [35 - 17 * Math.min(1, rr), 29 - 15 * Math.min(1, rr), 68 - 32 * Math.min(1, rr)];
        var o = px * 4; base[o] = bg[0]; base[o + 1] = bg[1]; base[o + 2] = bg[2]; base[o + 3] = 255;
        var nx = (x + 0.5 - cx) / R, ny = (y + 0.5 - cy) / R, r2 = nx * nx + ny * ny;
        var edge = R - Math.sqrt(r2) * R;
        if (edge <= -0.5) continue;
        if (r2 > 0.9999) { var k = Math.sqrt(0.9999 / r2); nx *= k; ny *= k; r2 = 0.9999; }
        var nz = Math.sqrt(1 - r2);
        geo.idx[px] = px;
        geo.cov[px] = Math.min(1, edge + 0.5);
        geo.cosI[px] = Math.round(nz * (N_C - 1));
        geo.env[px] = 0.55 + 0.35 * (0.5 - 0.5 * ny);                 // brighter sky above
        var hx = nx + 0.4, hy = ny + 0.45, hl = Math.exp(-(hx * hx * 22 + hy * hy * 40)) * 0.75;   // window reflection
        var rim = Math.pow(1 - nz, 8) * 0.25;
        geo.add[px] = (hl + rim) * 255;
        geo.gx[px] = (nx * 0.5 + 0.5) * (G - 1); geo.gy[px] = (ny * 0.5 + 0.5) * (G - 1);
      }
    }

    /* film thickness: gravity drains it into bands, then swirls and stirring bend the bands */
    var vortices = [], t = 0, thick = +slider.value;
    var P0 = 0.02 + 0.98 * Math.pow(0.5, 1.15);
    function profile(y) { return (0.02 + 0.98 * Math.pow((Math.max(-1, Math.min(1, y)) + 1) / 2, 1.15)) / P0; }
    function updateField() {
      var now = t, i, j, k;
      for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
        var x = i / (G - 1) * 2 - 1, y = j / (G - 1) * 2 - 1;
        for (k = 0; k < vortices.length; k++) {
          var v = vortices[k], age = now - v.t0;
          var a = v.s * (1 - Math.exp(-age / 0.7)) * Math.exp(-age / 22);
          var dx = x - v.x, dy = y - v.y, f = a * Math.exp(-(dx * dx + dy * dy) / (v.r * v.r));
          var c = Math.cos(f), s = Math.sin(f);
          x = v.x + dx * c - dy * s; y = v.y + dx * s + dy * c;
        }
        var x1 = x + 0.16 * Math.sin(2.3 * y + now * 0.31) + 0.05 * Math.sin(5.1 * y - now * 0.5);
        var y1 = y + 0.10 * Math.sin(2.7 * x1 - now * 0.23) + 0.04 * Math.sin(6.3 * x1 + now * 0.41);
        var fine = 0.06 * Math.sin(9 * x1 + 4 * y1 + now * 0.6) + 0.04 * Math.sin(13 * y1 - 7 * x1 - now * 0.45);
        field[j * G + i] = thick * profile(y1) * (1 + fine);
      }
    }
    function render() {
      updateField();
      var d = img.data, n4 = W * H, px, o, cov = geo.cov, idx = geo.idx, cI = geo.cosI, env = geo.env, add = geo.add, gx = geo.gx, gy = geo.gy;
      d.set(base);
      for (px = 0; px < n4; px++) {
        if (idx[px] < 0) continue;
        var fx = gx[px], fy = gy[px], ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, q = iy * G + ix;
        var th = (field[q] * (1 - tx) + field[q + 1] * tx) * (1 - ty) + (field[q + G] * (1 - tx) + field[q + G + 1] * tx) * ty;
        var di = th / D_STEP; di = di < 0 ? 0 : di > N_D - 1 ? N_D - 1 : di | 0;
        var l = (cI[px] * N_D + di) * 3, e = env[px], a = add[px], cv1 = cov[px], b0;
        o = px * 4;
        b0 = d[o]; d[o] = b0 + (b0 * -0.45 + lut[l] * e + a) * cv1;
        b0 = d[o + 1]; d[o + 1] = b0 + (b0 * -0.45 + lut[l + 1] * e + a) * cv1;
        b0 = d[o + 2]; d[o + 2] = b0 + (b0 * -0.45 + lut[l + 2] * e + a) * cv1;
      }
      ctx.putImageData(img, 0, 0);
    }

    function setThick() {
      thick = +slider.value;
      out.textContent = thick + ' nm';
      marker.style.left = (thick / 1200 * 100) + '%';
      if (!running) render();
    }
    function stir(x, y, s) {
      vortices.push({ x: x, y: y, s: s, r: 0.32 + Math.random() * 0.1, t0: t });
      if (vortices.length > 36) vortices.shift();
    }

    var running = false, userPaused = reduceMotion, inView = false, last = 0, raf = 0, started = false;
    function loop(ts) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
      t += dt;
      render();
      raf = requestAnimationFrame(loop);
    }
    function sync() {
      var go = started && inView && !userPaused && !document.hidden;
      if (go && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
      else if (!go && running) { running = false; cancelAnimationFrame(raf); }
      playBtn.textContent = userPaused ? 'Play' : 'Pause';
      playBtn.setAttribute('aria-pressed', String(!userPaused));
    }
    function start() {
      if (started) return;
      build(); drawStrip(); setup();
      stir(-0.25, 0.1, 2.2); stir(0.3, -0.2, -1.8);
      t = 3;
      started = true; setThick(); render(); sync();
    }

    slider.addEventListener('input', setThick);
    playBtn.addEventListener('click', function () { userPaused = !userPaused; sync(); });
    stirBtn.addEventListener('click', function () {
      stir((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2));
      if (!running) { var steps = 0; (function settle() { t += 0.12; render(); if (++steps < 12 && !running) requestAnimationFrame(settle); })(); }
    });

    /* drag to stir: each move adds a small swirl, turning the way you moved */
    var drag = null;
    function pos(e) {
      var r = cv.getBoundingClientRect(), s = W / r.width;
      return { x: ((e.clientX - r.left) * s - W / 2) / R, y: ((e.clientY - r.top) * s - H / 2) / R };
    }
    cv.addEventListener('pointerdown', function (e) { if (!started) return; drag = pos(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var p = pos(e), dx = p.x - drag.x, dy = p.y - drag.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.05) return;
      var cross = drag.x * dy - drag.y * dx;
      stir(p.x, p.y, (cross >= 0 ? 1 : -1) * Math.min(1.6, dist * 6));
      drag = p;
      if (!running) { t += 0.08; render(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { cv.addEventListener(ev, function () { drag = null; }); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        inView = es[0].isIntersecting;
        if (inView) start();
        sync();
      }, { rootMargin: '200px 0px' }).observe(cv);
    } else { inView = true; start(); }
    document.addEventListener('visibilitychange', sync);
    var rt = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (!started) return; var w = Math.round(cv.getBoundingClientRect().width * Math.min(window.devicePixelRatio || 1, 1.5)); if (Math.abs(w - W) > 8) { setup(); render(); } }, 150);
    });
  })();

  /* ---------- Keychain Bots ---------- */
  (function () {
    var svg = $('#bots');
    if (!svg) return;
    var NS = 'http://www.w3.org/2000/svg', INK = '#1a1a1a';
    /* each feeling has a color, one of my four light-library waveforms, and a way of moving */
    var FEEL = {
      happy:   { color: '#FFC93C', wave: 'triangle',   period: 1.2,  arms: 28,  max: 1,    damp: 0.8 },
      calm:    { color: '#4FD8E8', wave: 'sinusoidal', period: 3.2,  arms: -14, max: 1,    damp: 0.9 },
      excited: { color: '#FF6FB5', wave: 'modulated',  period: 1.6,  arms: 58,  max: 1,    damp: 0.5 },
      sad:     { color: '#5B8DEF', wave: 'sinusoidal', period: 5,    arms: -48, max: 0.5,  damp: 2.4 },
      angry:   { color: '#F0443A', wave: 'rectangle',  period: 0.45, arms: 6,   max: 1,    damp: 1.2 },
      scared:  { color: '#B79CFF', wave: 'rectangle',  period: 0.2,  arms: 72,  max: 0.85, damp: 1.4 }
    };
    var ORDER = ['happy', 'calm', 'excited', 'sad', 'angry', 'scared'];
    var NAMES = ['Pip', 'Bix', 'Tok', 'Zib', 'Nim', 'Wob', 'Kip', 'Dot', 'Lumi', 'Fizz', 'Bop', 'Zig', 'Tin', 'Mo', 'Rivet', 'Sprocket', 'Widget', 'Chip', 'Juno', 'Kiwi', 'Mochi', 'Taro', 'Boba', 'Sprout', 'Pebble', 'Gizmo', 'Nori', 'Bolt'];

    function rng(seed) {
      return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function pick(r, a) { return a[Math.floor(r() * a.length)]; }
    function f(n) { return Math.round(n * 10) / 10; }
    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }

    /* hand-drawn strokes: lines overshoot their ends a little and bow slightly */
    function rl(r, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len;
      var o1 = r() * 2.2, o2 = r() * 2.2, bow = (r() - 0.5) * Math.min(4, len * 0.06);
      var ax = x1 - ux * o1, ay = y1 - uy * o1, bx = x2 + ux * o2, by = y2 + uy * o2;
      return 'M' + f(ax) + ' ' + f(ay) + 'Q' + f((ax + bx) / 2 - uy * bow) + ' ' + f((ay + by) / 2 + ux * bow) + ' ' + f(bx) + ' ' + f(by);
    }
    function rrect(r, x, y, w, h) { return rl(r, x, y, x + w, y) + rl(r, x + w, y, x + w, y + h) + rl(r, x + w, y + h, x, y + h) + rl(r, x, y + h, x, y); }
    function rcirc(r, cx, cy, rad) {
      var n = rad > 9 ? 18 : 10, a0 = r() * 6.283, pts = [], i;
      for (i = 0; i <= n + 1; i++) {
        var a = a0 + (6.283 + 0.4) * i / n, rr = rad * (1 + (r() - 0.5) * 0.07);
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      for (i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        d += 'Q' + f(pts[i][0]) + ' ' + f(pts[i][1]) + ' ' + f(mx) + ' ' + f(my);
      }
      return d;
    }

    /* faces, shared by the bots and the stickers */
    function face(feel, cx, cy, s, r) {
      var ex = 11 * s, ey = cy - 3 * s, my = cy + 9 * s, k = s, L = cx - ex, R = cx + ex;
      var line = function (d, w) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (w || 2.2) + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
      var dot = function (x, y, rad, fill) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rad) + '" fill="' + (fill || INK) + '"/>'; };
      var eyes = '', mouth = '';
      if (feel === 'happy') {
        eyes = line(rl(r, L - 5 * k, ey + 2 * k, L, ey - 3 * k) + rl(r, L, ey - 3 * k, L + 5 * k, ey + 2 * k) + rl(r, R - 5 * k, ey + 2 * k, R, ey - 3 * k) + rl(r, R, ey - 3 * k, R + 5 * k, ey + 2 * k));
        mouth = line('M' + f(cx - 7 * k) + ' ' + f(my) + 'Q' + f(cx) + ' ' + f(my + 8 * k) + ' ' + f(cx + 7 * k) + ' ' + f(my));
      } else if (feel === 'calm') {
        eyes = line('M' + f(L - 5 * k) + ' ' + f(ey) + 'Q' + f(L) + ' ' + f(ey + 5 * k) + ' ' + f(L + 5 * k) + ' ' + f(ey) + 'M' + f(R - 5 * k) + ' ' + f(ey) + 'Q' + f(R) + ' ' + f(ey + 5 * k) + ' ' + f(R + 5 * k) + ' ' + f(ey));
        mouth = line('M' + f(cx - 4 * k) + ' ' + f(my + k) + 'Q' + f(cx) + ' ' + f(my + 4 * k) + ' ' + f(cx + 4 * k) + ' ' + f(my + k));
      } else if (feel === 'excited') {
        eyes = line(rcirc(r, L, ey, 5.5 * k) + rcirc(r, R, ey, 5.5 * k), 2) + dot(L, ey - k, 2.8 * k) + dot(R, ey - k, 2.8 * k) + dot(L - k, ey - 2 * k, 0.9 * k, '#fff') + dot(R - k, ey - 2 * k, 0.9 * k, '#fff');
        mouth = '<path d="M' + f(cx - 7 * k) + ' ' + f(my) + 'Q' + f(cx) + ' ' + f(my + 13 * k) + ' ' + f(cx + 7 * k) + ' ' + f(my) + 'Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>';
      } else if (feel === 'sad') {
        eyes = dot(L, ey, 2.4 * k) + dot(R, ey, 2.4 * k) + line(rl(r, L - 5 * k, ey - 5 * k, L + 5 * k, ey - 9 * k) + rl(r, R + 5 * k, ey - 5 * k, R - 5 * k, ey - 9 * k), 1.8);
        mouth = line('M' + f(cx - 6 * k) + ' ' + f(my + 4 * k) + 'Q' + f(cx) + ' ' + f(my - 3 * k) + ' ' + f(cx + 6 * k) + ' ' + f(my + 4 * k));
      } else if (feel === 'angry') {
        eyes = dot(L, ey, 2.4 * k) + dot(R, ey, 2.4 * k) + line(rl(r, L - 6 * k, ey - 9 * k, L + 5 * k, ey - 4 * k) + rl(r, R + 6 * k, ey - 9 * k, R - 5 * k, ey - 4 * k), 2.4);
        mouth = line('M' + f(cx - 8 * k) + ' ' + f(my) + 'L' + f(cx - 4 * k) + ' ' + f(my - 3 * k) + 'L' + f(cx) + ' ' + f(my) + 'L' + f(cx + 4 * k) + ' ' + f(my - 3 * k) + 'L' + f(cx + 8 * k) + ' ' + f(my), 2);
      } else {
        eyes = line(rcirc(r, L, ey, 6 * k) + rcirc(r, R, ey, 6 * k), 2) + dot(L, ey, 1.5 * k) + dot(R, ey, 1.5 * k);
        mouth = line('M' + f(cx - 8 * k) + ' ' + f(my) + 'Q' + f(cx - 4 * k) + ' ' + f(my - 4 * k) + ' ' + f(cx) + ' ' + f(my) + 'Q' + f(cx + 4 * k) + ' ' + f(my + 4 * k) + ' ' + f(cx + 8 * k) + ' ' + f(my), 2);
      }
      return { eyes: eyes, mouth: mouth, ey: ey };
    }

    /* ---------- a new bot design, in the shape of my 3D printed keychains ---------- */
    function design(seed) {
      var r = rng(seed);
      var d = {
        seed: seed,
        hw: Math.round(62 + r() * 28), hh: Math.round(48 + r() * 22),
        bw: Math.round(52 + r() * 30), bh: Math.round(46 + r() * 26),
        arm: Math.round(22 + r() * 14), leg: Math.round(24 + r() * 16),
        antenna: pick(r, ['none', 'none', 'one', 'two', 'spring']),
        face: pick(r, ['screen', 'plain', 'visor']),
        panel: pick(r, ['square', 'circle', 'heart', 'grille']),
        extra: pick(r, ['bolts', 'stitch', 'patch', 'none']),
        hatch: r() < 0.75
      };
      d.name = pick(r, NAMES) + (r() < 0.35 ? '-' + Math.floor(r() * 9 + 1) : '');
      return d;
    }

    var slot = 180, H = 320, PIVOT_Y = 72;
    var bots = [], selected = null, glowId = 'bot-glow';
    var layer, rail;

    function drawScene(n) {
      svg.innerHTML = '';
      var W = n * slot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var defs = el('defs', {}, svg);
      var flt = el('filter', { id: glowId, x: '-80%', y: '-80%', width: '260%', height: '260%' }, defs);
      el('feGaussianBlur', { stdDeviation: 7 }, flt);
      var pat = el('pattern', { id: 'bot-dots', width: 18, height: 18, patternUnits: 'userSpaceOnUse' }, defs);
      el('circle', { cx: 9, cy: 9, r: 1, fill: '#d9d4c6' }, pat);
      el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#bot-dots)' }, svg);
      var r = rng(7);
      /* stitched edge, like felt */
      el('rect', { x: 9, y: 9, width: W - 18, height: H - 18, rx: 10, fill: 'none', stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '7 6', opacity: 0.55 }, svg);
      /* the cardboard rail */
      rail = el('g', { 'aria-hidden': 'true' }, svg);
      el('rect', { x: 22, y: 30, width: W - 44, height: 24, fill: '#fff' }, rail);
      var corr = '';
      for (var x = 30; x < W - 30; x += 9) corr += 'M' + x + ' 36Q' + (x + 4.5) + ' 42 ' + x + ' 48';
      el('path', { d: corr, fill: 'none', stroke: INK, 'stroke-width': 1, opacity: 0.16 }, rail);
      el('path', { d: rrect(r, 22, 30, W - 44, 24), fill: 'none', stroke: INK, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, rail);
      [[30, -8], [W - 30, 7]].forEach(function (t) {
        var g = el('g', { transform: 'translate(' + t[0] + ' 42) rotate(' + t[1] + ')' }, rail);
        el('path', { d: 'M-14 -16L14 -16L12 -12L14 -8L12 -4L14 0L12 4L14 8L12 12L14 16L-14 16L-12 12L-14 8L-12 4L-14 0L-12 -4L-14 -8L-12 -12Z', fill: '#fff', stroke: INK, 'stroke-width': 1.4, opacity: 0.92 }, g);
      });
      layer = el('g', {}, svg);
    }

    function hookPath(x) { return 'M' + x + ' 54L' + x + ' ' + (PIVOT_Y - 4) + 'Q' + x + ' ' + (PIVOT_Y + 4) + ' ' + (x - 6) + ' ' + (PIVOT_Y + 1); }

    function buildBot(i, d, feel) {
      var px = slot * i + slot / 2;
      var b = { i: i, d: d, feel: feel, px: px, th: 0, om: 0, armA: FEEL[feel].arms, by: 0, bv: 0, drop: 0, dropV: 0,
        phase: Math.random(), next: 1 + Math.random() * 2, blink: 2 + Math.random() * 3, blinkT: 0, badge: null };
      el('path', { d: hookPath(px), fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'aria-hidden': 'true' }, rail);
      b.tag = el('g', { 'aria-hidden': 'true' }, rail);
      b.label = el('text', { x: px, y: 47.5, 'text-anchor': 'middle', 'font-family': 'VT323, monospace', 'font-size': 17, fill: INK, 'aria-hidden': 'true' });
      b.g = el('g', { 'data-bot': i, tabindex: 0, role: 'button' }, layer);
      draw(b);
      return b;
    }

    function draw(b) {
      var d = b.d, r = rng(d.seed), g = b.g;
      g.innerHTML = '';
      /* a strip of masking tape on the rail with the bot's name */
      var tw = d.name.length * 7.4 + 12, tr = rng(d.seed + 5);
      b.tag.innerHTML = '';
      el('rect', { x: b.px - tw / 2, y: 34.5, width: tw, height: 16, fill: '#fff' }, b.tag);
      el('path', { d: rrect(tr, b.px - tw / 2, 34.5, tw, 16), fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round' }, b.tag);
      b.tag.appendChild(b.label);
      b.label.textContent = d.name;
      var stroke = { fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      var headT = 40, headB = 40 + d.hh, bodyT = headB - 2, bodyB = bodyT + d.bh;
      b.bodyT = bodyT; b.len = (bodyT + 10) * 0.9;
      /* selection outline, hidden until the bot is chosen */
      var reach = Math.max(d.hw, d.bw + 2 * d.arm) / 2 + 12;
      b.sel = el('rect', { x: -reach, y: 0, width: reach * 2, height: bodyB + d.leg + 14, rx: 14, fill: 'none', stroke: '#1d3a8a', 'stroke-width': 2, 'stroke-dasharray': '6 5', opacity: 0 }, g);
      /* arms and legs sit behind the body, like the printed bars */
      b.armL = el('g', { transform: 'translate(' + (-d.bw / 2 + 2) + ' ' + (bodyT + 14) + ')' }, g);
      b.armR = el('g', { transform: 'translate(' + (d.bw / 2 - 2) + ' ' + (bodyT + 14) + ')' }, g);
      [[b.armL, -1], [b.armR, 1]].forEach(function (a) {
        a[0].appendChild(el('rect', { x: a[1] < 0 ? -d.arm : 0, y: -3.5, width: d.arm, height: 7, fill: '#fff' }));
        el('path', Object.assign({ d: rrect(r, a[1] < 0 ? -d.arm : 0, -3.5, d.arm, 7) }, stroke, { 'stroke-width': 2 }), a[0]);
        a[0].inner = el('g', {}, a[0]);
      });
      b.legs = [];
      [-1, 1].forEach(function (s) {
        var lg = el('g', { transform: 'translate(' + (s * d.bw * 0.24) + ' ' + (bodyB - 4) + ')' }, g);
        el('rect', { x: -4, y: 0, width: 8, height: d.leg, fill: '#fff' }, lg);
        el('path', Object.assign({ d: rrect(r, -4, 0, 8, d.leg) }, stroke, { 'stroke-width': 2 }), lg);
        b.legs.push(lg);
      });
      /* key ring and the loop it threads through */
      el('rect', { x: -9, y: 26, width: 18, height: 16, fill: '#fff' }, g);
      el('path', Object.assign({ d: rrect(r, -9, 26, 18, 16) + rcirc(r, 0, 33, 3.6) }, stroke, { 'stroke-width': 2 }), g);
      /* antenna */
      b.bulbs = [];
      var ants = d.antenna === 'two' ? [-0.28, 0.28] : d.antenna === 'none' ? [] : [0.3];
      ants.forEach(function (t) {
        var ax = t * d.hw, ad = d.antenna === 'spring'
          ? 'M' + ax + ' ' + headT + 'L' + (ax - 4) + ' ' + (headT - 4) + 'L' + (ax + 4) + ' ' + (headT - 8) + 'L' + (ax - 4) + ' ' + (headT - 12) + 'L' + (ax + 4) + ' ' + (headT - 16) + 'L' + ax + ' ' + (headT - 19)
          : rl(r, ax, headT, ax + t * 10, headT - 18);
        el('path', Object.assign({ d: ad }, stroke, { 'stroke-width': 2 }), g);
        var bx = d.antenna === 'spring' ? ax : ax + t * 10;
        b.bulbs.push(el('circle', { cx: bx, cy: headT - 22, r: 4.5, fill: FEEL[b.feel].color }, g));
        el('path', Object.assign({ d: rcirc(r, bx, headT - 22, 4.5) }, stroke, { 'stroke-width': 1.8 }), g);
      });
      /* head */
      el('rect', { x: -d.hw / 2, y: headT, width: d.hw, height: d.hh, fill: '#fff' }, g);
      el('path', Object.assign({ d: rrect(r, -d.hw / 2, headT, d.hw, d.hh) }, stroke), g);
      if (d.face === 'screen') el('path', Object.assign({ d: rrect(r, -d.hw / 2 + 8, headT + 8, d.hw - 16, d.hh - 16) }, stroke, { 'stroke-width': 1.6 }), g);
      if (d.face === 'visor') el('path', Object.assign({ d: rl(r, -d.hw / 2 + 5, headT + d.hh * 0.32, d.hw / 2 - 5, headT + d.hh * 0.32) + rl(r, -d.hw / 2 + 5, headT + d.hh * 0.62, d.hw / 2 - 5, headT + d.hh * 0.62) }, stroke, { 'stroke-width': 1.6 }), g);
      /* body */
      el('rect', { x: -d.bw / 2, y: bodyT, width: d.bw, height: d.bh, fill: '#fff' }, g);
      el('path', Object.assign({ d: rrect(r, -d.bw / 2, bodyT, d.bw, d.bh) }, stroke), g);
      /* pencil shading down one side */
      if (d.hatch) {
        var hd = '', y;
        for (y = headT + 6; y < headB - 4; y += 6) hd += rl(r, d.hw / 2 - 11, y + 7, d.hw / 2 - 3, y);
        for (y = bodyT + 6; y < bodyB - 4; y += 6) hd += rl(r, d.bw / 2 - 11, y + 7, d.bw / 2 - 3, y);
        el('path', { d: hd, fill: 'none', stroke: INK, 'stroke-width': 1, opacity: 0.45 }, g);
      }
      if (d.extra === 'bolts') {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { el('circle', { cx: c[0] * (d.hw / 2 - 6), cy: (c[1] < 0 ? headT + 6 : headB - 6), r: 2, fill: INK }, g); });
      } else if (d.extra === 'stitch') {
        el('rect', { x: -d.bw / 2 + 5, y: bodyT + 5, width: d.bw - 10, height: d.bh - 10, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, g);
      } else if (d.extra === 'patch') {
        el('rect', { x: -d.hw / 2 + 5, y: headB - 17, width: 12, height: 12, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '3 2', transform: 'rotate(-8 ' + (-d.hw / 2 + 11) + ' ' + (headB - 11) + ')' }, g);
      }
      /* the chest light: the only color on the bot */
      var p = Math.min(d.bw, d.bh) * 0.38, pcy = bodyT + d.bh * 0.5, shape;
      if (d.panel === 'circle') shape = 'M' + (-p / 2) + ' ' + pcy + 'a' + p / 2 + ' ' + p / 2 + ' 0 1 0 ' + p + ' 0a' + p / 2 + ' ' + p / 2 + ' 0 1 0 ' + (-p) + ' 0Z';
      else if (d.panel === 'heart') shape = 'M0 ' + f(pcy + p * 0.45) + 'C' + f(-p * 0.8) + ' ' + f(pcy - p * 0.05) + ' ' + f(-p * 0.4) + ' ' + f(pcy - p * 0.65) + ' 0 ' + f(pcy - p * 0.22) + 'C' + f(p * 0.4) + ' ' + f(pcy - p * 0.65) + ' ' + f(p * 0.8) + ' ' + f(pcy - p * 0.05) + ' 0 ' + f(pcy + p * 0.45) + 'Z';
      else shape = 'M' + f(-p / 2) + ' ' + f(pcy - p / 2) + 'h' + f(p) + 'v' + f(p) + 'h' + f(-p) + 'Z';
      b.halo = el('circle', { cx: 0, cy: pcy, r: p * 1.05, fill: FEEL[b.feel].color, filter: 'url(#' + glowId + ')', opacity: 0.5 }, g);
      b.light = el('path', { d: shape, fill: FEEL[b.feel].color }, g);
      var outline = d.panel === 'circle' ? rcirc(r, 0, pcy, p / 2) : d.panel === 'heart' ? shape : rrect(r, -p / 2, pcy - p / 2, p, p);
      if (d.panel === 'grille') for (var gi = 1; gi < 4; gi++) outline += rl(r, -p / 2 + 2, pcy - p / 2 + gi * p / 4, p / 2 - 2, pcy - p / 2 + gi * p / 4);
      el('path', Object.assign({ d: outline }, stroke, { 'stroke-width': 2 }), g);
      /* face */
      b.faceG = el('g', {}, g);
      b.faceCy = headT + d.hh / 2; b.faceS = Math.min(d.hw - (d.face === 'screen' ? 16 : 0), d.hh) / 52;
      b.badgeG = el('g', { transform: 'translate(' + (-d.bw / 2 + 10) + ' ' + (bodyB - 10) + ') rotate(-12)' }, g);
      setFace(b);
      label(b);
    }

    function setFace(b) {
      var fc = face(b.feel, 0, b.faceCy, b.faceS, rng(b.d.seed + ORDER.indexOf(b.feel) * 101));
      b.faceG.innerHTML = '<g class="eyes">' + fc.eyes + '</g>' + fc.mouth;
      b.eyes = b.faceG.firstChild; b.ey = fc.ey;
      var c = FEEL[b.feel].color;
      b.light.setAttribute('fill', c); b.halo.setAttribute('fill', c);
      b.bulbs.forEach(function (x) { x.setAttribute('fill', c); });
      if (b.badge) {
        var bf = face(b.badge, 0, 0, 0.42, rng(3));
        b.badgeG.innerHTML = '<circle r="10.5" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>' + bf.eyes.replace(/stroke-width="[\d.]+"/g, 'stroke-width="1.3"') + bf.mouth.replace(/stroke-width="[\d.]+"/g, 'stroke-width="1.3"');
      }
    }
    function label(b) { b.g.setAttribute('aria-label', b.d.name + ', a keychain bot feeling ' + b.feel + '. Press Enter to poke it.'); }

    /* ---------- stickers ---------- */
    var sheet = $('#stickers'), statusEl = $('#bots-status'), selEl = $('#bots-sel');
    ORDER.forEach(function (feel, i) {
      var fc = face(feel, 0, 1, 1, rng(40 + i));
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'sticker'; btn.setAttribute('data-feel', feel);
      btn.style.setProperty('--feel', FEEL[feel].color);
      btn.style.setProperty('--tilt', ((i % 2 ? 1 : -1) * (3 + i)) + 'deg');
      btn.innerHTML = '<span class="disc"><svg viewBox="-20 -20 40 40" aria-hidden="true">' + fc.eyes + fc.mouth + '</svg></span>' + feel.charAt(0).toUpperCase() + feel.slice(1);
      sheet.appendChild(btn);
    });
    function announce(msg) { statusEl.textContent = msg; }
    function select(b) {
      selected = b;
      bots.forEach(function (x) { x.sel.setAttribute('opacity', x === b ? 1 : 0); });
      selEl.textContent = b ? 'Selected: ' + b.d.name : '';
      $$('.sticker', sheet).forEach(function (s) { s.setAttribute('aria-label', 'Make ' + (b ? b.d.name : 'the selected bot') + ' ' + s.getAttribute('data-feel')); });
    }
    function setFeel(b, feel) {
      if (!b) return;
      var was = b.feel;
      b.feel = feel; b.badge = feel;
      setFace(b); label(b);
      b.om += (Math.random() < 0.5 ? -1 : 1) * (feel === 'excited' ? 2.6 : feel === 'sad' ? 0.4 : 1.4);
      if (feel === 'happy' || feel === 'excited') b.bv -= 140;
      announce(b.d.name + (was === feel ? ' is still ' : ' is ') + feel + ' now.');
      kick(1.6);
    }

    var drag = null, suppressClick = false, ghost = null;
    sheet.addEventListener('pointerdown', function (e) {
      var s = e.target.closest('.sticker'); if (!s || e.button > 0) return;
      drag = { s: s, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) {
        drag.moved = true;
        ghost = document.createElement('div'); ghost.className = 'sticker-ghost'; ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML = drag.s.querySelector('svg').outerHTML; document.body.appendChild(ghost);
      }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; e.preventDefault(); }
    });
    window.addEventListener('pointerup', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        suppressClick = true;
        if (ghost) ghost.remove(); ghost = null;
        var hit = document.elementFromPoint(e.clientX, e.clientY), g = hit && hit.closest && hit.closest('[data-bot]');
        if (g) { var b = bots[+g.getAttribute('data-bot')]; select(b); setFeel(b, drag.s.getAttribute('data-feel')); }
        setTimeout(function () { suppressClick = false; }, 0);
      }
      drag = null;
    });
    window.addEventListener('pointercancel', function () { if (ghost) ghost.remove(); ghost = null; drag = null; });
    sheet.addEventListener('click', function (e) {
      var s = e.target.closest('.sticker'); if (!s || suppressClick) return;
      setFeel(selected || bots[0], s.getAttribute('data-feel'));
    });

    /* ---------- grabbing, poking and keyboard ---------- */
    function svgPoint(e) {
      var m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var q = pt.matrixTransform(m.inverse()); return { x: q.x, y: q.y };
    }
    var held = null, pointer = null;
    function angleTo(b, p) { return -Math.atan2(p.x - b.px, Math.max(10, p.y - PIVOT_Y)); }
    svg.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('[data-bot]'); if (!g || e.button > 0) return;
      var b = bots[+g.getAttribute('data-bot')], p = svgPoint(e);
      select(b);
      held = { b: b, off: b.th - angleTo(b, p), x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
      g.classList.add('held');
      svg.setPointerCapture(e.pointerId);
      kick(1);
    });
    svg.addEventListener('pointermove', function (e) {
      pointer = svgPoint(e);
      if (!held || e.pointerId !== held.id) return;
      if (Math.abs(e.clientX - held.x) + Math.abs(e.clientY - held.y) > 5) held.moved = true;
      held.target = Math.max(-1.3, Math.min(1.3, angleTo(held.b, pointer) + held.off));
      kick(1);
    });
    svg.addEventListener('pointerleave', function () { pointer = null; });
    function release(e) {
      if (!held || (e && e.pointerId !== held.id)) return;
      held.b.g.classList.remove('held');
      if (!held.moved) poke(held.b);
      held = null; kick(2.5);
    }
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    function poke(b) {
      var s = Math.random() < 0.5 ? -1 : 1;
      b.om += s * (b.feel === 'angry' ? 3.4 : b.feel === 'sad' ? 0.8 : 2.2);
      if (b.feel !== 'sad') b.bv -= b.feel === 'scared' ? 220 : 110;
      b.blinkT = 0.15;
      kick(2.5);
    }
    svg.addEventListener('focusin', function (e) { var g = e.target.closest('[data-bot]'); if (g) select(bots[+g.getAttribute('data-bot')]); });
    svg.addEventListener('keydown', function (e) {
      var g = e.target.closest('[data-bot]'); if (!g) return;
      var b = bots[+g.getAttribute('data-bot')];
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(b); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); b.om += e.key === 'ArrowLeft' ? 1.6 : -1.6; kick(2.5); }
      else if (/^[1-6]$/.test(e.key)) setFeel(b, ORDER[+e.key - 1]);
    });

    /* ---------- build ---------- */
    var START = [[1201, 'happy'], [3344, 'calm'], [8790, 'excited'], [5512, 'sad'], [9031, 'angry']];
    var designs = START.map(function (s) { return { d: design(s[0]), feel: s[1] }; });
    var count = 0;
    function layout() {
      var w = svg.getBoundingClientRect().width || 900;
      var n = w < 560 ? 3 : 5;
      if (n === count) return;
      bots.forEach(function (b, i) { designs[i] = { d: b.d, feel: b.feel, badge: b.badge }; });
      count = n;
      drawScene(n);
      bots = [];
      for (var i = 0; i < n; i++) { var b = buildBot(i, designs[i].d, designs[i].feel); b.badge = designs[i].badge || null; if (b.badge) setFace(b); bots.push(b); }
      select(bots[0]);
      render(0);
    }
    $('#bots-new').addEventListener('click', function () {
      var b = selected || bots[0];
      b.d = design(Math.floor(Math.random() * 1e9));
      b.feel = pick(Math.random, ORDER); b.badge = null;
      draw(b);
      b.drop = -300; b.dropV = 0; b.th = (Math.random() - 0.5) * 0.6; b.om = 0;
      select(b);
      announce('Built ' + b.d.name + ', who is feeling ' + b.feel + '.');
      kick(3);
    });

    /* ---------- motion ---------- */
    var t = 0, paused = reduceMotion, inView = false, running = false, settleUntil = 0, last = 0, raf = 0;
    var playBtn = $('#bots-play');
    function autonomous() { return !paused && inView && !document.hidden; }
    function step(dt) {
      t += dt;
      var auto = autonomous();
      bots.forEach(function (b) {
        var F = FEEL[b.feel], drive = 0;
        if (held && held.b === b && held.target != null) {
          var prev = b.th;
          b.th += (held.target - b.th) * Math.min(1, dt * 16);
          b.om = (b.th - prev) / Math.max(dt, 0.001);
        } else {
          if (auto) {
            b.next -= dt;
            if (b.feel === 'calm') drive = 0.7 * Math.sin(t * 1.1 + b.phase * 6);
            if (b.feel === 'sad') drive = 0.18 * Math.sin(t * 0.5 + b.phase * 6);
            if (b.next <= 0) {
              if (b.feel === 'happy') { b.bv -= 90; b.om += (Math.random() - 0.5) * 1.2; b.next = 1.2 + Math.random(); }
              else if (b.feel === 'excited') { b.om += (Math.random() - 0.5) * 4; b.bv -= 60; b.next = 0.5 + Math.random() * 0.7; }
              else if (b.feel === 'angry') { b.om += (Math.random() < 0.5 ? -1 : 1) * 1.4; b.next = 1.5 + Math.random() * 2; }
              else b.next = 2 + Math.random() * 2;
            }
            if (pointer && (b.feel === 'scared' || b.feel === 'excited')) {
              var dx = pointer.x - b.px, dy = pointer.y - (PIVOT_Y + 120), dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 240) drive += (b.feel === 'scared' ? 7 : -4) * (dx > 0 ? 1 : -1) * (1 - dist / 240);
            }
          }
          b.om += (-16 * Math.sin(b.th) - F.damp * b.om + drive) * dt;
          b.th += b.om * dt;
        }
        /* bounce on the ring, and drop in for new bots */
        b.bv += (-320 * b.by - 9 * b.bv) * dt; b.by += b.bv * dt;
        if (b.drop < 0 || b.dropV) { b.dropV += 1800 * dt; b.drop += b.dropV * dt; if (b.drop >= 0) { b.drop = 0; b.dropV = Math.abs(b.dropV) > 120 ? -b.dropV * 0.25 : 0; if (!b.dropV) b.bv -= 80; } }
        b.armA += ((F.arms + (auto && b.feel === 'excited' ? 14 * Math.sin(t * 9 + b.phase * 6) : 0)) - b.armA) * Math.min(1, dt * 8);
        if (auto) { b.blink -= dt; if (b.blink <= 0) { b.blinkT = 0.13; b.blink = 2.5 + Math.random() * 3.5; } }
        if (b.blinkT > 0) b.blinkT -= dt;
      });
    }
    function render() {
      var auto = autonomous();
      bots.forEach(function (b) {
        var F = FEEL[b.feel], jit = 0;
        if (auto && b.feel === 'angry') jit = 0.03 * Math.sin(t * 55 + b.phase * 9);
        if (auto && b.feel === 'scared') jit = 0.014 * Math.sin(t * 71 + b.phase * 9);
        b.g.setAttribute('transform', 'translate(' + f(b.px) + ' ' + f(PIVOT_Y + b.drop + Math.max(-14, Math.min(14, b.by))) + ') rotate(' + f((b.th + jit) * 57.3) + ')');
        b.armL.inner.parentNode.setAttribute('transform', b.armL.getAttribute('transform').replace(/ rotate\([^)]*\)/, '') + ' rotate(' + f(b.armA) + ')');
        b.armR.setAttribute('transform', b.armR.getAttribute('transform').replace(/ rotate\([^)]*\)/, '') + ' rotate(' + f(-b.armA) + ')');
        var lag = Math.max(-28, Math.min(28, -b.om * 9));
        b.legs.forEach(function (lg) { lg.setAttribute('transform', lg.getAttribute('transform').replace(/ rotate\([^)]*\)/, '') + ' rotate(' + f(lag) + ')'); });
        var lv = auto ? F.max * WAVES[F.wave](t / F.period + b.phase) : F.max * 0.85;
        b.light.setAttribute('opacity', f(0.25 + 0.75 * lv));
        b.halo.setAttribute('opacity', f(0.55 * lv));
        b.bulbs.forEach(function (x) { x.setAttribute('opacity', f(0.3 + 0.7 * lv)); });
        var k = b.blinkT > 0 ? 0.12 : 1;
        b.eyes.setAttribute('transform', k === 1 ? '' : 'translate(0 ' + f(b.ey) + ') scale(1 ' + k + ') translate(0 ' + f(-b.ey) + ')');
      });
    }
    function loop(ts) {
      var dt = last ? Math.min(0.04, (ts - last) / 1000) : 0.016; last = ts;
      step(dt); render();
      if (autonomous() || held || performance.now() < settleUntil) raf = requestAnimationFrame(loop);
      else { running = false; last = 0; }
    }
    function kick(sec) {
      if (sec) settleUntil = Math.max(settleUntil, performance.now() + sec * 1000);
      if (!running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
    }
    function syncPlay() { playBtn.textContent = paused ? 'Play' : 'Pause'; playBtn.setAttribute('aria-pressed', String(!paused)); if (autonomous()) kick(); else render(); }
    playBtn.addEventListener('click', function () { paused = !paused; syncPlay(); });
    document.addEventListener('visibilitychange', syncPlay);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; syncPlay(); }).observe(svg);
    else inView = true;
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 150); });
    layout();
    syncPlay();
  })();

  /* ---------- status bar ---------- */
  var workCount = $$('.proj:not(.teach)').length;
  $('#sb-count').textContent = workCount + ' projects in ' + cats.length + ' sections, ' + rows.length + ' items in All files';
})();
