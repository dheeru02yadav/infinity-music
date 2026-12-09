/* 09-ui — icons, layout, welcome, bubbles, tabs, wave player, nav, sheets, toasts, download. */
(function () {
  'use strict';
  var IM = window.IM;
  var UI = IM.ui = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- icons (inline SVG, stroke 1.75, round caps) ---------- */
  function svg(body, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (extra || 1.75) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  var INF = '<path d="M12 12c-2.2-2.6-4-4-6-4a4 4 0 0 0 0 8c2 0 3.8-1.4 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-3.8-1.4-6-4z"/>';
  var I = UI.icons = {
    shuffle: svg('<path d="M3 7h3.5c2.5 0 3.7 1.6 5 4.5s2.5 5.5 5 5.5H21"/><path d="M3 17h3.5c1.4 0 2.4-.5 3.2-1.4"/><path d="M14.3 8.4C15 7.6 16 7 17.5 7H21"/><path d="M18.5 4.5 21 7l-2.5 2.5"/><path d="M18.5 14.5 21 17l-2.5 2.5"/>'),
    repeat: svg('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/>'),
    repeat1: svg('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/><path d="M11 10.5l1.5-1v5"/>'),
    inf: svg(INF, 2),
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>', 2),
    download: svg('<path d="M12 4v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>', 2),
    expand: svg('<path d="M14 4h6v6"/><path d="M20 4l-6.5 6.5"/><path d="M10 20H4v-6"/><path d="M4 20l6.5-6.5"/>', 2),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.2),
    prev: svg('<path d="M5.5 5v14"/><path d="M19 5.5v13L9 12z"/>', 2),
    next: svg('<path d="M18.5 5v14"/><path d="M5 5.5v13L15 12z"/>', 2),
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2z" fill="currentColor"/></svg>',
    pause: svg('<path d="M9 6v12M15 6v12"/>', 2.6),
    home: svg('<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
    music: svg('<circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/><path d="M9.5 17.5V6.5L19.5 4.5v11"/><path d="M9.5 9.5l10-2"/>'),
    search: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'),
    people: svg('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.5-3.3 3-5.2 6-5.2s5.5 1.9 6 5.2"/><path d="M15.5 5.6a3.1 3.1 0 0 1 0 5.8"/><path d="M17.5 14.6c1.9.6 3.2 2.3 3.5 4.9"/>'),
    note: svg('<circle cx="8" cy="17" r="2.6"/><path d="M10.6 17V4.5l6 2.5"/>'),
    trash: svg('<path d="M5 7h14M10 7V4.8h4V7M6.5 7l1 12.5h9l1-12.5"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>')
  };
  /* 13 genre glyphs */
  var G = UI.glyphs = {
    foryou: svg(INF, 2),
    gym: svg('<path d="M6.5 8v8M17.5 8v8M4 10v4M20 10v4M6.5 12h11"/>', 2),
    pop: svg('<path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>'),
    rock: svg('<path d="M13.5 3 5.5 13.5h6L10.5 21l8-10.5h-6z"/>'),
    band: svg('<path d="M3.5 10.5v3h3l9 4.5v-12l-9 4.5z"/><path d="M15.5 8.5h3.5a1.5 1.5 0 0 1 0 7h-3.5"/><path d="M8 13.5v4"/>'),
    deep: svg('<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0" opacity=".5"/>'),
    sad: svg('<path d="M7 14.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 6.8a3.9 3.9 0 0 1 .5 7.7z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>'),
    lofi: svg('<path d="M5 9.5h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.8 1 .8 2-.2 3M12.5 3.5c-.8 1 .8 2-.2 3"/>'),
    synthwave: svg('<path d="M5 14a7 7 0 0 1 14 0"/><path d="M3 14h18M6 17h12M8.5 20h7"/><path d="M5.5 11h13" opacity=".6"/>'),
    ambient: svg('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M17 4.5v3M15.5 6h3"/>'),
    desi: svg('<path d="M4 14.5h16c-.8 3-4 5-8 5s-7.2-2-8-5z"/><path d="M12 12.5c-1.6-1.5-1.6-3.8 0-7.5 1.6 3.7 1.6 6 0 7.5z"/>'),
    trap: svg('<path d="M7 4.5h10l3.5 5L12 20 3.5 9.5z"/><path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5"/>'),
    chip: svg('<rect x="2.8" y="7.5" width="18.4" height="10" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".6" fill="currentColor"/><circle cx="17.8" cy="13.5" r=".6" fill="currentColor"/>')
  };

  /* ---------- toast ---------- */
  var toastT = 0;
  UI.toast = function (msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 1800);
  };

  /* ---------- layout (clamp-based sizes from the visible viewport) ---------- */
  UI.layout = function () {
    var W = window.innerWidth, H = window.innerHeight, root = document.documentElement, st = root.style;
    var cs = getComputedStyle(root);
    var sat = Math.max(parseFloat(cs.getPropertyValue('--sat')) || 0, UI.envSafe().t), sab = Math.max(parseFloat(cs.getPropertyValue('--sab')) || 0, UI.envSafe().b);
    var bubTop = sat + 14, bubH = IM.clamp(H * 0.11, 72, 100), waveH = IM.clamp(H * 0.24, 170, 204);
    var art = Math.round(Math.min(W - 112, H * 0.34));
    var titleSize = H < 700 ? 26 : 30;
    var bandTop = bubTop + bubH + 6, bandBot = H - sab - waveH + 14;
    var titleH = titleSize * 1.15 * 2 + 34;
    var gap = H < 700 ? 34 : 44;
    var groupH = art + gap + titleH;
    var top = Math.round(bandTop + Math.max(0, (bandBot - bandTop - groupH) * 0.38));
    st.setProperty('--W', W + 'px'); st.setProperty('--H', H + 'px');
    st.setProperty('--bubTop', bubTop + 'px'); st.setProperty('--bubH', bubH + 'px'); st.setProperty('--waveH', waveH + 'px');
    st.setProperty('--art', art + 'px'); st.setProperty('--artTop', top + 'px'); st.setProperty('--titleSize', titleSize + 'px');
    st.setProperty('--titleTop', (top + art + gap) + 'px');
    st.setProperty('--railTop', (bubTop + 6) + 'px'); st.setProperty('--railH', (top + art - bubTop + 10) + 'px');
    document.body.classList.toggle('nolabels', H < 640);
    document.body.classList.toggle('landscape', W > H);
    UI.metrics = { W: W, H: H, art: art, artTop: top, bubTop: bubTop, bubH: bubH, waveH: waveH, sat: sat, sab: sab };
    UI.placeMarker(); UI.drawWaves(); UI.drawSplash();
  };
  var envCache = null;
  UI.envSafe = function () {
    if (envCache) return envCache;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom);left:0;width:1px;visibility:hidden';
    document.body.appendChild(d); var r = d.getBoundingClientRect();
    envCache = { t: r.top, b: window.innerHeight - r.bottom }; d.remove(); return envCache;
  };

  /* ---------- grain tile (--grain) ---------- */
  UI.makeGrain = function () {
    var c = IM.makeCanvas(128, 128), g = c.getContext('2d'), r = IM.makeRng('ui-grain');
    for (var i = 0; i < 128 * 128 * 0.06; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(52,46,27,0.25)';
      g.fillRect(Math.floor(r() * 128), Math.floor(r() * 128), r() < 0.3 ? 2 : 1, 1);
    }
    UI.grainURL = c.toDataURL();
    document.documentElement.style.setProperty('--grain', 'url(' + UI.grainURL + ')');
  };

  /* ---------- waves (tileable irregular paths at 200 % width) ---------- */
  function wavePath(seed, top, amp, W, Hh) {
    // period = W/2 (two identical halves); sum of integer-harmonic sines
    var r = IM.makeRng(seed), comps = [[1, r.range(0.6, 1)], [2, r.range(0.3, 0.6)], [3, r.range(0.15, 0.35)]], ph = comps.map(function () { return r() * 6.28; });
    var P = W / 2, d = 'M0 ' + Hh + ' L0 ';
    for (var x = 0; x <= W; x += 8) {
      var y = 0; for (var i = 0; i < comps.length; i++) y += Math.sin(x / P * 6.283 * comps[i][0] + ph[i]) * comps[i][1];
      d += (x ? ' L' + x + ' ' : '') + (top + y * amp).toFixed(1);
    }
    return d + ' L' + W + ' ' + Hh + ' Z';
  }
  UI.drawWaves = function () {
    var m = UI.metrics; if (!m) return;
    var Wv = m.W * 2, hy = m.waveH + m.sab, hk = Math.round(hy * 0.46);
    var y = $('#wave-y'), k = $('#wave-k');
    var gid = 'gp';
    y.innerHTML = '<svg viewBox="0 0 ' + Wv + ' ' + hy + '" preserveAspectRatio="none"><defs><pattern id="' + gid + '" patternUnits="userSpaceOnUse" width="128" height="128"><image href="' + (UI.grainURL || '') + '" width="128" height="128"/></pattern></defs>' +
      '<path d="' + wavePath('wy', 26, 14, Wv, hy) + '" fill="#FFE695"/><path d="' + wavePath('wy', 26, 14, Wv, hy) + '" fill="url(#' + gid + ')"/></svg>';
    k.innerHTML = '<svg viewBox="0 0 ' + Wv + ' ' + hk + '" preserveAspectRatio="none"><path d="' + wavePath('wk3', 22, 18, Wv, hk) + '" fill="#342E1B"/></svg>';
  };

  /* ---------- welcome splash (white liquid ring + drips) ---------- */
  UI.drawSplash = function () {
    var m = UI.metrics, el = $('.w-splash'); if (!m || !el) return;
    var W = m.W, H = m.H, R = W * 0.625 + 22, cx = W * 1.05 - 8, cy = H * 0.33;
    var ang = Math.PI * 0.86, ex = cx + Math.cos(ang) * R, ey = cy + Math.sin(ang) * R; // lower-left of ring
    var yT = ey - W * 0.2, yB = ey + W * 0.02;
    // band from ring to left edge with wavy edges and 3 drips
    var d = 'M' + (ex + 30) + ' ' + (yT - 10) +
      ' C' + (ex - 10) + ' ' + (yT + 6) + ' ' + (ex - 30) + ' ' + (yT - 18) + ' ' + (ex - 60) + ' ' + (yT - 6) +
      ' S' + (W * 0.12) + ' ' + (yT + 8) + ' ' + (W * 0.06) + ' ' + (yT - 4) + ' S0 ' + (yT + 4) + ' -4 ' + (yT + 2) +
      ' L-4 ' + (yB + 26) +
      ' C' + (W * 0.03) + ' ' + (yB + 30) + ' ' + (W * 0.05) + ' ' + (yB + 10) + ' ' + (W * 0.08) + ' ' + (yB + 14) +
      ' C' + (W * 0.1) + ' ' + (yB + 18) + ' ' + (W * 0.1) + ' ' + (yB + 52) + ' ' + (W * 0.125) + ' ' + (yB + 52) +
      ' C' + (W * 0.15) + ' ' + (yB + 52) + ' ' + (W * 0.145) + ' ' + (yB + 16) + ' ' + (W * 0.19) + ' ' + (yB + 10) +
      ' C' + (W * 0.24) + ' ' + (yB + 4) + ' ' + (W * 0.25) + ' ' + (yB + 26) + ' ' + (W * 0.29) + ' ' + (yB + 24) +
      ' C' + (W * 0.32) + ' ' + (yB + 22) + ' ' + (W * 0.31) + ' ' + (yB + 4) + ' ' + (ex - 40) + ' ' + (yB - 2) +
      ' C' + (ex - 10) + ' ' + (yB - 6) + ' ' + (ex + 10) + ' ' + (yB + 40) + ' ' + (ex + 60) + ' ' + (yB + 70) + ' Z';
    var dots = [[W * 0.13, yB + 74, 4.5], [W * 0.27, yB + 50, 3], [W * 0.05, yT - 30, 3.5], [W * 0.34, yT - 26, 2.5]];
    el.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el.innerHTML = '<defs><pattern id="wgp" patternUnits="userSpaceOnUse" width="128" height="128"><image href="' + (UI.grainURL || '') + '" width="128" height="128"/></pattern></defs>' +
      '<path d="' + d + '" fill="#fff"/><path d="' + d + '" fill="url(#wgp)" opacity=".5"/>' +
      dots.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + p[2] + '" fill="#fff"/>'; }).join('');
  };

  /* ---------- bubbles ---------- */
  UI.catList = function () { return ['foryou'].concat(IM.CATS); };
  UI.catName = function (c) { return c === 'foryou' ? 'For You' : IM.CAT_INFO[c].name; };
  UI.catTint = function (c) { return c === 'foryou' ? '#FFE695' : IM.mix(IM.CAT_INFO[c].palette[2], '#ffffff', 0.72); };
  function bubbleHTML(c, on) {
    return '<button class="bub' + (on ? ' on' : '') + '" data-cat="' + c + '" role="tab" aria-label="' + UI.catName(c) + '"><span class="disc" style="background:' + UI.catTint(c) + '">' + G[c] + '</span><span class="lbl">' + UI.catName(c) + '</span></button>';
  }
  UI.buildBubbles = function () {
    var b = $('#bubbles');
    b.innerHTML = UI.catList().map(function (c) { return bubbleHTML(c, c === 'foryou'); }).join('');
    b.addEventListener('click', function (e) {
      var t = e.target.closest('.bub'); if (!t || UI.dragMoved) return;
      IM.feed.pickCategory(t.dataset.cat);
    });
  };
  UI.setBubble = function (cat) {
    var on = null;
    document.querySelectorAll('#bubbles .bub').forEach(function (el) { var a = el.dataset.cat === cat; el.classList.toggle('on', a); if (a) on = el; });
    if (on) {
      var box = $('#bubbles'), x = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2;
      try { box.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); } catch (e) { box.scrollLeft = x; }
    }
  };

  /* ---------- tab rail ---------- */
  UI.buildRail = function () {
    document.querySelectorAll('#rail .tab').forEach(function (b) {
      b.innerHTML = '<span>' + b.textContent + '</span>';
      b.addEventListener('click', function () {
        var t = b.dataset.tab;
        if (t === 'foryou') IM.feed.pickCategory('foryou');
        else if (t === 'genre') UI.openGenreSheet(false);
        else if (t === 'liked') IM.feed.setLikedMode();
      });
    });
  };
  UI.tab = 'foryou';
  UI.setTab = function (t) { UI.tab = t; document.querySelectorAll('#rail .tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); }); UI.placeMarker(); };
  UI.placeMarker = function () {
    var on = $('#rail .tab.on'), mk = $('#rail-marker'); if (!on || !mk) return;
    mk.style.transform = 'translateY(' + (on.offsetTop + on.offsetHeight / 2 - 44) + 'px)';
  };

  /* ---------- wave player ---------- */
  var bars = [], showRemain = false;
  UI.buildPlayer = function () {
    var wf = $('#waveform'); bars = [];
    for (var i = 0; i < 22; i++) { var el = document.createElement('i'); wf.appendChild(el); bars.push(el); }
    $('#btn-prev').innerHTML = I.prev; $('#btn-next').innerHTML = I.next;
    $('#btn-play').innerHTML = I.pause; $('#imm-play').innerHTML = I.pause; $('#imm-close').innerHTML = I.close;
    $('#btn-prev').addEventListener('click', function () { IM.feed.go(-1); });
    $('#btn-next').addEventListener('click', function () { IM.feed.go(1); });
    $('#btn-play').addEventListener('click', UI.togglePlay);
    $('#imm-play').addEventListener('click', UI.togglePlay);
    $('#imm-close').addEventListener('click', function () { UI.immersive(false); });
    $('#time').addEventListener('click', function () { showRemain = !showRemain; });
    // seek: tap / drag
    var seeking = false;
    function seekAt(x) {
      var r = wf.getBoundingClientRect(), fr = IM.clamp((x - r.left) / r.width, 0, 0.999);
      var st = IM.player.state(); if (!st.song) return;
      IM.player.seekBar(Math.floor(fr * st.song.totalBars));
    }
    wf.addEventListener('pointerdown', function (e) { seeking = true; try { wf.setPointerCapture(e.pointerId); } catch (er) {} seekAt(e.clientX); });
    wf.addEventListener('pointermove', function (e) { if (seeking) { UI.previewSeek(e.clientX); } });
    wf.addEventListener('pointerup', function (e) { if (seeking) { seeking = false; seekAt(e.clientX); } });
    wf.addEventListener('pointercancel', function () { seeking = false; });
    UI.previewSeek = function (x) { var r = wf.getBoundingClientRect(); UI.seekPreview = IM.clamp((x - r.left) / r.width, 0, 1); };
  };
  UI.setPlayIcons = function (playing) {
    var ic = playing ? I.pause : I.play, lab = playing ? 'Pause' : 'Play';
    ['#btn-play', '#imm-play'].forEach(function (s) { var b = $(s); if (b.dataset.st !== String(playing)) { b.innerHTML = ic; b.dataset.st = String(playing); b.setAttribute('aria-label', lab); } });
    document.body.classList.toggle('playing', !!playing);
  };
  UI.togglePlay = function () {
    if (!IM.player.state().song) { IM.feed.activateCurrent(true); return; }
    IM.player.toggle(); UI.setPlayIcons(IM.player.playing);
  };
  function fmt(s) { s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
  var lastKickBump = 0, lastTimeTxt = '';
  UI.frame = function (f) {
    var st = IM.player.state(), song = st.song;
    if (song) {
      var prof = song.energyProfile || [], fr = st.duration ? st.pos / st.duration : 0, ph = Math.floor(fr * 22);
      for (var i = 0; i < 22; i++) {
        var hgt = 8 + (prof[i] || 0.5) * 40;
        if (i === ph || i === ph - 1) hgt *= 0.75 + f.level * 0.6;
        bars[i].style.height = hgt.toFixed(1) + 'px';
        var played = i < ph; if (bars[i].__p !== played) { bars[i].classList.toggle('p', played); bars[i].__p = played; }
      }
      var txt = showRemain ? '-' + fmt(st.duration - st.pos) : fmt(st.pos);
      if (txt !== lastTimeTxt) { $('#time').innerHTML = '<span>' + txt + '</span>'; lastTimeTxt = txt; }
      var live = document.querySelector('.card.active .tag.live');
      if (live && live.__s !== st.section) { live.__s = st.section; live.textContent = 'Live · ' + st.section; }
    }
    UI.setPlayIcons(IM.player.playing);
    var kicked = false;
    for (var k = 0; k < f.events.length; k++) if (f.events[k].type === 'kick') kicked = true;
    if (kicked && !(IM.store.get().reduceMotion)) {
      var now = performance.now();
      if (now - lastKickBump > 150) {
        lastKickBump = now;
        var wb = $('#wave-block'), bp = $('#btn-play');
        wb.classList.add('bump'); bp.classList.add('kick');
        setTimeout(function () { wb.classList.remove('bump'); bp.classList.remove('kick'); }, 120);
      }
    }
  };

  /* ---------- nav ---------- */
  UI.buildNav = function () {
    var items = [['home', I.home, 'Home'], ['music', I.music, 'Liked tracks'], ['search', I.search, 'Search genres or a track code'], ['people', I.people, 'Share this track'], ['inf', '<span class="inf">' + I.inf + '</span>', 'Settings and about']];
    $('#nav').innerHTML = items.map(function (it) { return '<button data-nav="' + it[0] + '" aria-label="' + it[2] + '">' + it[1] + '</button>'; }).join('');
    $('#nav').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var n = b.dataset.nav;
      if (n === 'home') IM.feed.pickCategory('foryou');
      else if (n === 'music') UI.openLikedSheet();
      else if (n === 'search') UI.openGenreSheet(true);
      else if (n === 'people') UI.share();
      else if (n === 'inf') UI.openSettings();
    });
  };
  UI.setNav = function (n) { document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.nav === n); }); };
  UI.syncNav = function () {
    var open = UI.sheetName;
    UI.setNav(open === 'liked' ? 'music' : open === 'genre' ? 'search' : open === 'settings' ? 'inf' : 'home');
  };

  /* ---------- sheets ---------- */
  UI.sheetName = null;
  UI.openSheet = function (name, html) {
    $('#sheet-body').innerHTML = html; UI.sheetName = name;
    document.body.classList.add('sheet-open'); UI.syncNav();
    try { history.pushState({ im: 'sheet' }, ''); UI.pushed = (UI.pushed || 0) + 1; } catch (e) {}
  };
  UI.closeSheet = function (fromPop) {
    if (!UI.sheetName) return;
    document.body.classList.remove('sheet-open'); UI.sheetName = null; UI.syncNav();
    if (!fromPop && UI.pushed) { UI.pushed--; UI.ignorePop = true; try { history.back(); } catch (e) {} }
  };
  UI.openGenreSheet = function (withCode) {
    var cur = IM.feed.mode.indexOf('genre:') === 0 ? IM.feed.mode.slice(6) : (IM.feed.mode === 'foryou' ? 'foryou' : '');
    var html = '<h2>' + (withCode ? 'Search' : 'By genre') + '</h2>' +
      (withCode ? '<div class="sub">Pick a genre, or paste a track code to jump to it.</div><div class="field"><input id="code-in" placeholder="gym-k3f9x2" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Track code"><button class="pill" id="code-go">Go</button></div><div style="height:14px"></div>' : '') +
      '<div class="grid4">' + UI.catList().map(function (c) { return bubbleHTML(c, c === cur); }).join('') + '</div>';
    UI.openSheet('genre', html);
    $('#sheet-body .grid4').addEventListener('click', function (e) { var t = e.target.closest('.bub'); if (!t) return; UI.closeSheet(); IM.feed.pickCategory(t.dataset.cat); });
    if (withCode) $('#code-go').addEventListener('click', function () {
      var v = ($('#code-in').value || '').trim().toLowerCase();
      if (IM.feed.parseId(v)) { UI.closeSheet(); IM.feed.jumpTo(v); } else UI.toast('Not a track code');
    });
  };
  UI.openLikedSheet = function () {
    var likes = IM.store.get().likes;
    var html = '<h2>Liked</h2>' + (likes.length ? '' : '<div class="empty">Nothing liked yet. Double-tap the art or press the heart.</div>') +
      likes.map(function (l) {
        var pal = IM.CAT_INFO[l.cat] ? IM.CAT_INFO[l.cat].palette : ['#333', '#333', '#FFE695'];
        return '<div class="row" data-id="' + l.id + '"><span class="sw" style="background:' + pal[1] + ';color:' + pal[2] + '">' + (G[l.cat] || G.foryou) + '</span>' +
          '<div class="info"><b>' + esc(l.title) + '</b><span>' + UI.catName(l.cat) + ' · ' + l.bpm + ' BPM · ' + esc(l.key || '') + '</span></div>' +
          '<button class="pl" aria-label="Play ' + esc(l.title) + '">' + I.play + '</button><button class="rm" aria-label="Remove">' + I.trash + '</button></div>';
      }).join('') + (likes.length ? '<div style="margin-top:16px"><button class="pill" id="liked-feed">Play liked feed</button></div>' : '');
    UI.openSheet('liked', html);
    $('#sheet-body').addEventListener('click', function (e) {
      var row = e.target.closest('.row');
      if (e.target.closest('#liked-feed')) { UI.closeSheet(); IM.feed.setLikedMode(); return; }
      if (!row) return;
      if (e.target.closest('.pl')) { UI.closeSheet(); IM.feed.jumpTo(row.dataset.id); }
      else if (e.target.closest('.rm')) { UI.unlike(row.dataset.id); row.remove(); UI.toast('Removed'); }
    });
  };
  UI.openSettings = function () {
    var s = IM.store.get();
    var html = '<h2>INFINITY</h2><div class="sub">Endless instrumental music, generated live.</div>' +
      '<div class="set"><div>Autoplay ∞<small>Go to the next track when one ends</small></div><button class="sw-toggle' + (s.autoplay && !s.loopOne ? ' on' : '') + '" data-set="autoplay" aria-label="Autoplay"></button></div>' +
      '<div class="set"><div>Loop one<small>Repeat the current track</small></div><button class="sw-toggle' + (s.loopOne ? ' on' : '') + '" data-set="loopOne" aria-label="Loop one"></button></div>' +
      '<div class="set"><div>Reduce motion<small>No flashes, shake or drifting waves</small></div><button class="sw-toggle' + (s.reduceMotion ? ' on' : '') + '" data-set="reduceMotion" aria-label="Reduce motion"></button></div>' +
      '<div class="set"><div>Visual quality</div><div class="seg"><button data-q="auto" class="' + (s.quality !== 'low' ? 'on' : '') + '">Auto</button><button data-q="low" class="' + (s.quality === 'low' ? 'on' : '') + '">Low</button></div></div>' +
      '<div class="set"><div>Clear likes<small>' + s.likes.length + ' liked</small></div><button class="pill ghost" id="clear-likes">Clear</button></div>' +
      '<p class="about"><b>About.</b> Every track is composed and played live on your phone with Web Audio, every picture is drawn live. No recordings, no network, no vocals. Download any track as a WAV for free.<br><br><b>Credits.</b> Rubik typeface by Hubert &amp; Fischer, licensed under the SIL Open Font License 1.1. All music, scenes and characters are original.</p>';
    UI.openSheet('settings', html);
    $('#sheet-body').addEventListener('click', function (e) {
      var t = e.target.closest('[data-set]');
      if (t) {
        var k = t.dataset.set, v = !t.classList.contains('on'), patch = {}; patch[k] = v;
        if (k === 'loopOne') { patch.autoplay = !v; } if (k === 'autoplay') { patch.loopOne = !v; }
        IM.store.set(patch); UI.applySettings(); UI.openSettingsRefresh(); return;
      }
      var q = e.target.closest('[data-q]');
      if (q) { IM.store.set({ quality: q.dataset.q }); IM.vis.autoLow = false; UI.openSettingsRefresh(); IM.vis.resizeActive(); return; }
      if (e.target.closest('#clear-likes')) { IM.store.set({ likes: [] }); UI.refreshLikes(); UI.toast('Removed'); UI.openSettingsRefresh(); }
    });
  };
  UI.openSettingsRefresh = function () {
    var s = IM.store.get();
    document.querySelectorAll('#sheet-body [data-set]').forEach(function (b) {
      var k = b.dataset.set; b.classList.toggle('on', k === 'autoplay' ? (s.autoplay && !s.loopOne) : !!s[k]);
    });
    document.querySelectorAll('#sheet-body [data-q]').forEach(function (b) { b.classList.toggle('on', (s.quality === 'low') === (b.dataset.q === 'low')); });
  };
  UI.applySettings = function () {
    var s = IM.store.get();
    IM.player.loopOne = !!s.loopOne;
    document.body.classList.toggle('reduce', !!s.reduceMotion);
    IM.vis.setReduce(s.reduceMotion || matchMediaReduce());
    UI.syncModeIcons();
  };
  function matchMediaReduce() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  UI.syncModeIcons = function () {
    var s = IM.store.get();
    document.querySelectorAll('.tblock .rep').forEach(function (b) {
      b.classList.toggle('on', true);
      var want = s.loopOne ? 'one' : 'all';
      if (b.dataset.m !== want) { b.dataset.m = want; b.innerHTML = s.loopOne ? I.repeat1 : I.repeat; b.setAttribute('aria-label', s.loopOne ? 'Loop one (tap for autoplay)' : 'Autoplay on (tap for loop one)'); }
    });
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  UI.esc = esc;

  /* ---------- likes ---------- */
  UI.isLiked = function (id) { return IM.store.get().likes.some(function (l) { return l.id === id; }); };
  UI.like = function (song, force) {
    var s = IM.store.get(), liked = UI.isLiked(song.id);
    if (liked && force) return;
    if (liked) { UI.unlike(song.id); UI.toast('Removed'); return; }
    var likes = s.likes.slice(); likes.unshift({ id: song.id, cat: song.cat, seed: song.seed, title: song.title, bpm: song.bpm, key: song.key.label, ts: Date.now() });
    if (likes.length > 200) likes.length = 200;
    var cw = s.catWeights || {}; cw[song.cat] = Math.min(3, (cw[song.cat] || 1) + 0.25);
    IM.store.set({ likes: likes, catWeights: cw }); UI.refreshLikes(); UI.toast('Liked');
  };
  UI.unlike = function (id) { IM.store.set({ likes: IM.store.get().likes.filter(function (l) { return l.id !== id; }) }); UI.refreshLikes(); };
  UI.refreshLikes = function () { document.querySelectorAll('.card').forEach(function (c) { var b = c.querySelector('.like'); if (b) b.classList.toggle('on', UI.isLiked(c.dataset.id)); }); };

  /* ---------- share / copy ---------- */
  UI.copy = function (text, msg) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {} ta.remove(); UI.toast(msg || 'Track code copied');
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { UI.toast(msg || 'Track code copied'); }, fallback); return; } } catch (e) {}
    fallback();
  };
  UI.share = function () {
    var song = IM.feed.activeSong(); if (!song) return;
    var text = 'Listen to "' + song.title + '" on INFINITY — track code ' + song.id;
    if (navigator.share) { navigator.share({ title: song.title, text: text }).catch(function () {}); }
    else UI.copy(song.id);
  };

  /* ---------- download (offline WAV render) ---------- */
  var rendering = false;
  UI.download = function (song) {
    if (rendering) { UI.toast('Rendering… please wait'); return; }
    if (!IM.renderOffline || !window.OfflineAudioContext) { UI.toast('Could not render on this device'); UI.copy(song.id); return; }
    rendering = true; UI.toast('Rendering… 0 %', 60000);
    IM.renderOffline(song, { onProgress: function (p) { UI.toast('Rendering… ' + Math.round(p * 100) + ' %', 60000); } }).then(function (buf) {
      var blob = IM.encodeWav(buf), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'Infinity - ' + song.title + ' (' + song.id + ').wav';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
      rendering = false; UI.toast('Saved WAV');
    }).catch(function (e) {
      console.warn(e); rendering = false; UI.toast('Could not render on this device'); setTimeout(function () { UI.copy(song.id); }, 1900);
    });
  };

  /* ---------- immersive (FLIP) ---------- */
  UI.immersiveOn = false;
  UI.immersive = function (on, fromPop) {
    var card = document.querySelector('.card.active'); if (!card) return;
    var art = card.querySelector('.art');
    if (on === UI.immersiveOn) return;
    var first = art.getBoundingClientRect();
    UI.immersiveOn = on;
    document.body.classList.toggle('immersive', on);
    card.classList.toggle('imm', on);
    if (on) {
      art.style.left = '0px'; art.style.top = '0px'; art.style.width = '100%'; art.style.height = '100%'; art.style.borderRadius = '0px';
      var s = IM.feed.activeSong(); $('#imm-title').innerHTML = esc(s.title) + '<small>' + esc(UI.metaLine(s)) + '</small>';
      try { history.pushState({ im: 'imm' }, ''); UI.pushed = (UI.pushed || 0) + 1; } catch (e) {}
    } else {
      art.style.left = art.style.top = art.style.width = art.style.height = art.style.borderRadius = '';
      if (!fromPop && UI.pushed) { UI.pushed--; UI.ignorePop = true; try { history.back(); } catch (e) {} }
    }
    var lastR = art.getBoundingClientRect();
    var sx = first.width / lastR.width, sy = first.height / lastR.height;
    art.style.transition = 'none';
    art.style.transform = 'translate(' + (first.left - lastR.left) + 'px,' + (first.top - lastR.top) + 'px) scale(' + sx + ',' + sy + ')';
    art.getBoundingClientRect();
    art.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1)';
    art.style.transform = '';
    setTimeout(function () { art.style.transition = ''; IM.vis.resizeActive(on ? 1.5 : 2); }, 360);
    IM.vis.resizeActive(on ? 1.5 : 2);
  };
  UI.metaLine = function (s) { return IM.CAT_INFO[s.cat].name + ' · ' + s.bpm + ' BPM · ' + s.key.label; };

  /* ---------- welcome ---------- */
  UI.buildWelcome = function (onStart) {
    var w = $('#welcome');
    $('.w-play').innerHTML = I.play; $('.w-tag .ico-note').innerHTML = I.note;
    var started = false;
    function go(e) {
      if (started) return; started = true;
      if (e) e.preventDefault();
      w.classList.add('spinup');
      try { onStart(); } catch (err) { console.error(err); }
      setTimeout(function () { w.classList.add('out'); }, 120);
      setTimeout(function () { w.classList.add('gone'); }, 700);
    }
    w.addEventListener('click', go);
    UI.startNow = go;
  };

  /* ---------- swipe hint ---------- */
  UI.maybeHint = function () {
    if (IM.store.get().hintSeen) return;
    setTimeout(function () {
      var h = $('#hint'), c = document.querySelector('.card.active');
      h.classList.add('show'); if (c) c.classList.add('nudge');
      setTimeout(function () { h.classList.remove('show'); if (c) c.classList.remove('nudge'); }, 3200);
      IM.store.set({ hintSeen: true });
    }, 2500);
  };
})();
