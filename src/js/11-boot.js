/* 11-boot — init order, URL params, back button, visibility, wake lock, QA hooks. */
(function () {
  'use strict';
  var IM = window.IM;

  function params() {
    var q = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); } catch (e) {}
    return q;
  }
  var Q = IM.params = params();

  function boot() {
    var UI = IM.ui, root = document.documentElement.style;
    if (Q.sat) root.setProperty('--sat', (+Q.sat || 0) + 'px');
    if (Q.sab) root.setProperty('--sab', (+Q.sab || 0) + 'px');
    UI.makeGrain();
    UI.layout();
    UI.buildBubbles(); UI.buildRail(); UI.buildPlayer(); UI.buildNav();
    UI.setNav('home');
    IM.feed.init({ preview: Q.preview === '1', scene: Q.scene, cat: Q.cat, seed: Q.seed });
    UI.applySettings();
    UI.setTab(IM.feed.mode === 'foryou' ? 'foryou' : 'genre');
    IM.vis.onFrame = UI.frame;
    IM.vis.start();
    UI.buildWelcome(function () {
      try { IM.audio.unlock(); } catch (e) { console.warn('audio', e); }
      IM.feed.start();
      requestWake();
    });
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { UI.layout(); IM.vis.resizeActive(); checkRotate(); }, 80); });
    checkRotate();
    window.addEventListener('popstate', function () {
      if (UI.ignorePop) { UI.ignorePop = false; return; }
      if (UI.pushed) UI.pushed--;
      if (UI.sheetName) UI.closeSheet(true);
      else if (UI.immersiveOn) UI.immersive(false, true);
    });
    $('#sheet-backdrop').addEventListener('click', function () { UI.closeSheet(); });
    document.addEventListener('visibilitychange', function () {
      IM.vis.paused = document.hidden;
      if (!document.hidden && IM.player.playing) requestWake();
    });
    if (Q.autostart === '1') setTimeout(function () { UI.startNow(); }, 60);
  }
  function $(s) { return document.querySelector(s); }

  var wasPlaying = false;
  function checkRotate() {
    var land = window.innerWidth > window.innerHeight;
    document.body.classList.toggle('landscape', land);
    if (land && IM.player.playing) { wasPlaying = true; IM.player.pause(); }
    else if (!land && wasPlaying) { wasPlaying = false; IM.player.resume(); }
  }
  var wake = null;
  function requestWake() {
    try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () {}); } catch (e) {}
  }

  /* ---------- QA hooks (always present, harmless) ---------- */
  window.__scene = function (id, cat) {
    var s = IM.feed.activeSong();
    if (cat && s && s.cat !== cat) {
      IM.feed.forceScene = id;
      IM.feed.jumpTo(cat + '-' + IM.randomSeed());
      return 'jumping';
    }
    return IM.vis.forceScene(id);
  };
  window.__perf = function () { return IM.vis.perf(); };
  window.__resetPerf = function () { IM.vis.resetPerf(); };
  window.__stats = function () {
    var a = IM.audio && IM.audio.stats ? (typeof IM.audio.stats === 'function' ? IM.audio.stats() : IM.audio.stats) : {};
    return {
      voices: IM.player.state().voices, nodesLive: (a.created || 0) - (a.ended || 0), nodesCreated: a.created, nodesEnded: a.ended,
      cards: document.querySelectorAll('.card').length, canvases: document.querySelectorAll('.card canvas').length,
      particles: IM.vis.particleCount(), active: IM.feed.active, scene: IM.vis.active() && IM.vis.active().sc ? IM.vis.active().sc.id : null,
      song: IM.feed.activeSong() && IM.feed.activeSong().id
    };
  };
  window.__go = function (d) { IM.feed.go(d); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
