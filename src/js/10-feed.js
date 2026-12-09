/* 10-feed — cards, observer, modes, hash, remix, preview-mode mouse drag. */
(function () {
  'use strict';
  var IM = window.IM;
  var FD = IM.feed = { mode: 'foryou', cards: [], active: -1, started: false };
  var UI, I, feedEl;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  FD.parseId = function (id) {
    var m = /^([a-z]+)-([0-9a-z]{6})$/.exec(String(id || '').trim().toLowerCase());
    if (!m || IM.CATS.indexOf(m[1]) < 0) return null;
    return { cat: m[1], seed: m[2] };
  };

  var lastCat = null, lastScene = null;
  function nextForYouCat() {
    var w = IM.store.get().catWeights || {}, list = [];
    IM.CATS.forEach(function (c) { if (c !== lastCat) list.push([c, Math.min(3, w[c] || 1)]); });
    var tot = 0; list.forEach(function (x) { tot += x[1]; });
    var r = Math.random() * tot;
    for (var i = 0; i < list.length; i++) { r -= list[i][1]; if (r < 0) return list[i][0]; }
    return list[0][0];
  }
  var likedQueue = [];
  function nextSpec() {
    if (FD.mode === 'liked') {
      var likes = IM.store.get().likes;
      if (!likes.length) { FD.mode = 'foryou'; return nextSpec(); }
      if (!likedQueue.length) { likedQueue = likes.map(function (l) { return l.id; }); for (var i = likedQueue.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = likedQueue[i]; likedQueue[i] = likedQueue[j]; likedQueue[j] = t; } }
      return FD.parseId(likedQueue.shift());
    }
    var cat = FD.mode.indexOf('genre:') === 0 ? FD.mode.slice(6) : nextForYouCat();
    return { cat: cat, seed: IM.randomSeed() };
  }

  function makeSong(spec) {
    var s = IM.composeTrack(spec.cat, spec.seed, { prevScene: lastScene });
    lastCat = spec.cat; lastScene = s.sceneId;
    if (FD.forceScene && IM.scenes[FD.forceScene]) { s.sceneOverride = FD.forceScene; s.sceneId = FD.forceScene; }
    return s;
  }

  function cardHTML(song) {
    var pal = song.palette || IM.CAT_INFO[song.cat].palette, liked = UI.isLiked(song.id);
    return '<div class="vinyl"><div class="spin"><div class="sheen"></div><div class="lab" style="background:' + pal[2] + '"><span class="mark"></span>' + I.inf + '</div></div></div>' +
      '<div class="art"><div class="ph"></div>' +
      '<span class="tag live">Live · ' + (song.sections[0] ? song.sections[0].name : 'intro') + '</span>' +
      '<button class="tag code" aria-label="Copy track code">INF ' + song.seed.toUpperCase() + '</button>' +
      '<button class="expand" aria-label="Full view"><span>' + I.expand + '</span></button>' +
      '<div class="glyph"></div><svg class="burst" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" fill="#FF4D6D" stroke="#fff" stroke-width="1.2"/></svg></div>' +
      '<div class="badges"><button class="round like' + (liked ? ' on' : '') + '" aria-label="Like">' + I.heart + '</button><button class="round dl" aria-label="Download WAV">' + I.download + '</button></div>' +
      '<div class="tblock"><div class="side"><button class="shuf" aria-label="Remix: new track in this genre">' + I.shuffle + '</button><button class="rep on" aria-label="Autoplay">' + I.repeat + '</button></div>' +
      '<div class="tx"><div class="tt">' + UI.esc(song.title) + '</div><div class="meta">' + UI.esc(UI.metaLine(song)) + '</div></div>' +
      '<button class="peek" aria-label="Next track"></button></div>';
  }

  function addCard(spec, atIndex) {
    var song = makeSong(spec);
    var el = document.createElement('section');
    el.className = 'card'; el.dataset.id = song.id; el.innerHTML = cardHTML(song);
    var c = { el: el, song: song };
    if (atIndex == null || atIndex >= FD.cards.length) { feedEl.appendChild(el); FD.cards.push(c); }
    else { feedEl.insertBefore(el, FD.cards[atIndex].el); FD.cards.splice(atIndex, 0, c); }
    wireCard(c); obs.observe(el);
    return c;
  }
  function refreshPeeks() {
    for (var i = 0; i < FD.cards.length; i++) {
      var p = FD.cards[i].el.querySelector('.peek'), n = FD.cards[i + 1];
      var html = n ? UI.esc(n.song.title.split(' ')[0]) + '<small>' + UI.esc(IM.CAT_INFO[n.song.cat].name) + '</small>' : '';
      if (p.__h !== html) { p.innerHTML = html; p.__h = html; }
    }
  }
  function ensureAhead() {
    while (FD.cards.length - 1 - Math.max(0, FD.active) < 3) addCard(nextSpec());
    refreshPeeks();
  }
  function dropAfterActive() {
    var keep = FD.active + 1;
    while (FD.cards.length > keep) { var c = FD.cards.pop(); obs.unobserve(c.el); IM.vis.release(c.el); c.el.remove(); }
  }

  /* ---------- per-card interactions ---------- */
  function wireCard(c) {
    var el = c.el, art = el.querySelector('.art'), tapT = 0, lastTap = 0;
    art.addEventListener('click', function (e) {
      if (e.target.closest('.tag,.expand')) return;
      if (dragMoved) return;
      var now = Date.now();
      if (now - lastTap < 260) { clearTimeout(tapT); lastTap = 0; doubleTap(c); return; }
      lastTap = now;
      tapT = setTimeout(function () { singleTap(c); }, 220);
    });
    el.querySelector('.tag.code').addEventListener('click', function () { UI.copy(c.song.id); });
    el.querySelector('.expand').addEventListener('click', function () { if (indexOf(c) !== FD.active) return; UI.immersive(!UI.immersiveOn); });
    el.querySelector('.like').addEventListener('click', function () { UI.like(c.song); });
    el.querySelector('.dl').addEventListener('click', function () { UI.download(c.song); });
    el.querySelector('.shuf').addEventListener('click', function () { FD.remix(); });
    el.querySelector('.rep').addEventListener('click', function () {
      var lo = !IM.store.get().loopOne; IM.store.set({ loopOne: lo, autoplay: !lo }); UI.applySettings(); UI.toast(lo ? 'Loop on' : 'Autoplay on');
    });
    el.querySelector('.peek').addEventListener('click', function () { FD.go(1); });
  }
  function indexOf(c) { return FD.cards.indexOf(c); }
  function singleTap(c) {
    if (indexOf(c) !== FD.active) return;
    if (!FD.started) { UI.startNow && UI.startNow(); return; }
    UI.togglePlay();
    var g = c.el.querySelector('.glyph'); g.innerHTML = IM.player.playing ? I.play : I.pause;
    g.classList.remove('show'); void g.offsetWidth; g.classList.add('show');
  }
  function doubleTap(c) {
    if (!UI.isLiked(c.song.id)) UI.like(c.song); else UI.toast('Liked');
    var b = c.el.querySelector('.burst'); b.classList.remove('show'); void b.getBoundingClientRect(); b.classList.add('show');
  }

  /* ---------- activation ---------- */
  var obs, debounceT = 0, pendingIdx = -1;
  function onIntersect(entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting && en.intersectionRatio >= 0.6) {
        var idx = FD.cards.findIndex(function (c) { return c.el === en.target; });
        if (idx >= 0) pendingIdx = idx;
      }
    });
    clearTimeout(debounceT);
    debounceT = setTimeout(function () { if (pendingIdx >= 0 && pendingIdx !== FD.active) activate(pendingIdx); }, 120);
  }
  function activate(idx, force) {
    if (idx === FD.active && !force) return;
    var prev = FD.cards[FD.active];
    if (prev) prev.el.classList.remove('active');
    if (UI.immersiveOn) UI.immersive(false);
    FD.active = idx;
    var c = FD.cards[idx]; c.el.classList.add('active');
    // canvases: active live, neighbours posters, the rest freed
    FD.cards.forEach(function (o, i) { if (Math.abs(i - idx) > 1) IM.vis.release(o.el); });
    IM.vis.setActive(c.el, c.song);
    setTimeout(function () {
      [idx - 1, idx + 1].forEach(function (i) { var o = FD.cards[i]; if (o && FD.active === idx) IM.vis.poster(o.el, o.song); });
    }, 450);
    if (FD.started) { IM.player.play(c.song); }
    ensureAhead();
    // chrome
    UI.setBubble(c.song.cat);
    UI.setTab(FD.mode === 'liked' ? 'liked' : FD.mode === 'foryou' ? 'foryou' : 'genre');
    UI.syncModeIcons();
    writeHash(c.song.id);
    // DOM cap
    if (FD.cards.length >= 200 && idx > 120) trimOld();
    IM.feed.onActivate && IM.feed.onActivate(c);
  }
  FD.activateCurrent = function (startAudio) { if (startAudio && FD.started) { var c = FD.cards[FD.active]; if (c) IM.player.play(c.song); } };
  FD.activeSong = function () { var c = FD.cards[FD.active]; return c ? c.song : null; };
  FD.activeCard = function () { return FD.cards[FD.active]; };
  function trimOld() {
    var n = 100, h = feedEl.clientHeight;
    feedEl.classList.add('nosnap');
    for (var i = 0; i < n; i++) { var c = FD.cards.shift(); obs.unobserve(c.el); IM.vis.release(c.el); c.el.remove(); }
    FD.active -= n; feedEl.scrollTop -= n * h;
    requestAnimationFrame(function () { feedEl.classList.remove('nosnap'); });
  }

  FD.go = function (d) {
    var i = IM.clamp(FD.active + d, 0, FD.cards.length - 1);
    scrollToIdx(i);
  };
  function scrollToIdx(i) {
    var el = FD.cards[i] && FD.cards[i].el; if (!el) return;
    try { feedEl.scrollTo({ top: el.offsetTop, behavior: 'smooth' }); } catch (e) { feedEl.scrollTop = el.offsetTop; }
  }
  FD.scrollToIdx = scrollToIdx;

  FD.pickCategory = function (cat) {
    UI.closeSheet();
    FD.mode = cat === 'foryou' ? 'foryou' : 'genre:' + cat;
    if (cat !== 'foryou') lastCat = null;
    dropAfterActive();
    for (var k = 0; k < 3; k++) addCard(nextSpec());
    refreshPeeks();
    UI.setTab(cat === 'foryou' ? 'foryou' : 'genre');
    if (cat !== 'foryou') UI.setBubble(cat);
    scrollToIdx(FD.active + 1);
  };
  FD.setLikedMode = function () {
    if (!IM.store.get().likes.length) { UI.toast('Like a track first'); return; }
    FD.mode = 'liked'; likedQueue = [];
    dropAfterActive(); for (var k = 0; k < 3; k++) addCard(nextSpec()); refreshPeeks();
    UI.setTab('liked'); scrollToIdx(FD.active + 1);
  };
  FD.remix = function () {
    var c = FD.cards[FD.active]; if (!c) return;
    var nx = FD.cards[FD.active + 1];
    if (nx) { obs.unobserve(nx.el); IM.vis.release(nx.el); nx.el.remove(); FD.cards.splice(FD.active + 1, 1); }
    addCard({ cat: c.song.cat, seed: IM.randomSeed() }, FD.active + 1);
    refreshPeeks(); UI.toast('Remix queued'); scrollToIdx(FD.active + 1);
  };
  FD.jumpTo = function (id) {
    var p = FD.parseId(id); if (!p) return;
    addCard(p, FD.active + 1); refreshPeeks(); scrollToIdx(FD.active + 1);
  };

  /* ---------- hash ---------- */
  var selfHash = null;
  function writeHash(id) {
    selfHash = '#' + id;
    try { history.replaceState(history.state, '', '#' + id); } catch (e) { try { location.hash = id; } catch (e2) {} }
  }
  window.addEventListener('hashchange', function () {
    if (location.hash === selfHash) return;
    var id = location.hash.slice(1); if (FD.parseId(id)) FD.jumpTo(id);
  });

  /* ---------- preview mode mouse drag (only with ?preview=1) ---------- */
  var dragMoved = false;
  function previewDrag() {
    document.body.classList.add('preview');
    var drag = null;
    feedEl.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('button,#waveform')) return;
      drag = { y: e.clientY, top: feedEl.scrollTop, t: performance.now(), lastY: e.clientY, lastT: performance.now(), v: 0, moved: false };
      dragMoved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dy) > 6) { drag.moved = true; dragMoved = true; feedEl.classList.add('nosnap', 'dragging'); }
      if (drag.moved) {
        feedEl.scrollTop = drag.top - dy;
        var now = performance.now(); drag.v = (e.clientY - drag.lastY) / Math.max(1, now - drag.lastT); drag.lastY = e.clientY; drag.lastT = now;
      }
    });
    window.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved) { dragMoved = false; return; }
      var dy = e.clientY - d.y, h = feedEl.clientHeight, idx = FD.active;
      if (dy < -0.18 * h || d.v < -0.5) idx++; else if (dy > 0.18 * h || d.v > 0.5) idx--;
      idx = IM.clamp(idx, 0, FD.cards.length - 1);
      feedEl.classList.remove('dragging');
      var el = FD.cards[idx].el;
      try { feedEl.scrollTo({ top: el.offsetTop, behavior: 'smooth' }); } catch (er) { feedEl.scrollTop = el.offsetTop; }
      setTimeout(function () { feedEl.classList.remove('nosnap'); dragMoved = false; }, 450);
    });
    // horizontal drag on the bubble row and vertical on sheet lists
    function hdrag(box, axis) {
      var dd = null;
      box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; dd = { p: axis === 'x' ? e.clientX : e.clientY, s: axis === 'x' ? box.scrollLeft : box.scrollTop, m: false }; box.style.scrollBehavior = 'auto'; });
      window.addEventListener('pointermove', function (e) {
        if (!dd) return; var d = (axis === 'x' ? e.clientX : e.clientY) - dd.p;
        if (Math.abs(d) > 6) { dd.m = true; UI.dragMoved = true; }
        if (dd.m) { if (axis === 'x') box.scrollLeft = dd.s - d; else box.scrollTop = dd.s - d; }
      });
      window.addEventListener('pointerup', function () { if (dd) { box.style.scrollBehavior = ''; dd = null; setTimeout(function () { UI.dragMoved = false; }, 30); } });
    }
    hdrag($('#bubbles'), 'x'); hdrag($('#sheet-body'), 'y');
  }

  FD.init = function (opts) {
    UI = IM.ui; I = UI.icons; feedEl = $('#feed');
    obs = new IntersectionObserver(onIntersect, { root: feedEl, threshold: [0.6] });
    if (opts.preview) previewDrag();
    FD.forceScene = opts.scene || null;
    var first = null;
    var h = FD.parseId(location.hash.slice(1));
    if (h) first = h;
    else if (opts.cat && IM.CATS.indexOf(opts.cat) >= 0) first = { cat: opts.cat, seed: opts.seed && /^[0-9a-z]{6}$/.test(opts.seed) ? opts.seed : IM.randomSeed() };
    if (opts.cat && IM.CATS.indexOf(opts.cat) >= 0) FD.mode = 'genre:' + opts.cat;
    addCard(first || nextSpec());
    activate(0, true);
    IM.player.onEnd = function () {
      var s = IM.store.get();
      if (s.autoplay !== false) FD.go(1);
    };
  };
  FD.start = function () {
    FD.started = true;
    var c = FD.cards[FD.active]; if (c) IM.player.play(c.song);
    UI.maybeHint();
  };
})();
