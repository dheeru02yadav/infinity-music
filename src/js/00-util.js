/* 00-util — RNG, math, easing, storage, colour, noise, sprites, pixel font.
   Every fragment is its own IIFE and only shares the global IM namespace. */
(function () {
  'use strict';
  var IM = window.IM;
  IM.scenes = IM.scenes || {};

  /* ---------- seeded RNG: xmur3 + mulberry32 ---------- */
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* rng() -> [0,1). Methods: range(a,b) float, int(a,b) inclusive, pick(arr),
     chance(p), weighted([[item, w], ...]) or weighted({item:w}), sign(), gauss(), fork(name). */
  function makeRng(seedStr) {
    seedStr = String(seedStr);
    var r = mulberry32(xmur3(seedStr)());
    var f = function () { return r(); };
    f.seedStr = seedStr;
    f.range = function (a, b) { return a + (b - a) * r(); };
    f.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    f.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    f.chance = function (p) { return r() < p; };
    f.sign = function () { return r() < 0.5 ? -1 : 1; };
    f.gauss = function () { return (r() + r() + r() + r() - 2) / 2; };
    f.weighted = function (list) {
      if (!Array.isArray(list)) list = Object.keys(list).map(function (k) { return [k, list[k]]; });
      var tot = 0, i; for (i = 0; i < list.length; i++) tot += list[i][1];
      var x = r() * tot;
      for (i = 0; i < list.length; i++) { x -= list[i][1]; if (x < 0) return list[i][0]; }
      return list[list.length - 1][0];
    };
    f.fork = function (name) { return makeRng(seedStr + '/' + name); };
    return f;
  }
  IM.xmur3 = xmur3;
  IM.mulberry32 = mulberry32;
  IM.makeRng = makeRng;
  /* hash any string to an int (deterministic) */
  IM.hashStr = function (s) { return xmur3(String(s))(); };
  /* cheap deterministic 0..1 from numbers (humanise etc.) */
  IM.hash01 = function () {
    var s = Array.prototype.join.call(arguments, ':');
    return xmur3(s)() / 4294967296;
  };
  IM.randomSeed = function () {
    var c = '0123456789abcdefghijklmnopqrstuvwxyz', s = '';
    var a = new Uint32Array(6);
    try { crypto.getRandomValues(a); } catch (e) { for (var j = 0; j < 6; j++) a[j] = Math.random() * 1e9; }
    for (var i = 0; i < 6; i++) s += c[a[i] % 36];
    return s;
  };

  /* ---------- math / easing ---------- */
  IM.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  IM.lerp = function (a, b, t) { return a + (b - a) * t; };
  IM.smooth = function (t) { t = IM.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  IM.fract = function (x) { return x - Math.floor(x); };
  IM.TAU = Math.PI * 2;
  IM.ease = {
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inOutCubic: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    outBack: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outQuad: function (t) { return 1 - (1 - t) * (1 - t); },
    inQuad: function (t) { return t * t; }
  };
  IM.dbToGain = function (db) { return Math.pow(10, db / 20); };
  IM.mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  /* frame-rate independent approach: x += (target-x)*k(dt,tau) */
  IM.approach = function (dt, tau) { return 1 - Math.exp(-dt / Math.max(1e-4, tau)); };

  /* ---------- value noise ---------- */
  var perm = new Uint8Array(512), grad = new Float32Array(256);
  (function () {
    var r = makeRng('noise-1337'), p = [], i;
    for (i = 0; i < 256; i++) { p[i] = i; grad[i] = r() * 2 - 1; }
    for (i = 255; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  function fade(t) { return t * t * (3 - 2 * t); }
  /* IM.noise2(x, y) -> -1..1, smooth value noise */
  IM.noise2 = function (x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    xi &= 255; yi &= 255;
    var a = grad[perm[xi + perm[yi]]], b = grad[perm[xi + 1 + perm[yi]]];
    var c = grad[perm[xi + perm[yi + 1]]], d = grad[perm[xi + 1 + perm[yi + 1]]];
    var u = fade(xf), v = fade(yf);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  };
  IM.noise1 = function (x) { return IM.noise2(x, 7.31); };
  IM.fbm2 = function (x, y) { return IM.noise2(x, y) * 0.6 + IM.noise2(x * 2.03, y * 2.03) * 0.3 + IM.noise2(x * 4.1, y * 4.1) * 0.1; };

  /* ---------- storage (try/catch, memory fallback) ---------- */
  var KEY = 'infinityMusic.v1', mem = null;
  function defaults() {
    return { likes: [], autoplay: true, loopOne: false, hintSeen: false, reduceMotion: false, quality: 'auto', catWeights: {} };
  }
  IM.store = {
    get: function () {
      if (mem) return mem;
      var d = defaults();
      try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) d[k] = o[k]; } } catch (e) {}
      mem = d; return mem;
    },
    set: function (patch) {
      var s = IM.store.get();
      for (var k in patch) s[k] = patch[k];
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
      return s;
    }
  };

  /* ---------- colour ---------- */
  IM.hex2rgb = function (hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  IM.rgb2hex = function (r, g, b) {
    function h(x) { x = Math.round(IM.clamp(x, 0, 255)).toString(16); return x.length < 2 ? '0' + x : x; }
    return '#' + h(r) + h(g) + h(b);
  };
  /* IM.rgba('#ff0000', 0.5) -> 'rgba(255,0,0,0.5)' */
  IM.rgba = function (hex, a) {
    var c = IM.hex2rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : +a.toFixed(4)) + ')';
  };
  /* IM.mix(hexA, hexB, t) -> hex */
  IM.mix = function (a, b, t) {
    var x = IM.hex2rgb(a), y = IM.hex2rgb(b);
    return IM.rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  };
  /* IM.shade(hex, amt) amt -1..1 (towards black / white) */
  IM.shade = function (hex, amt) { return amt < 0 ? IM.mix(hex, '#000000', -amt) : IM.mix(hex, '#ffffff', amt); };
  IM.hsl = function (h, s, l, a) { return 'hsla(' + (h % 360) + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')'; };

  IM.SIGMA_PAL = ['#000000', '#0E0E0E', '#E10600', '#FFFFFF', '#8A0000'];

  /* ---------- canvas helpers ---------- */
  IM.makeCanvas = function (w, h) {
    var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c;
  };
  var spriteCache = {};
  /* IM.sprite(color, radius, core?) -> canvas (2r x 2r) soft radial glow, colour -> transparent.
     core 0..1 = size of the solid centre (default 0). Draw with ctx.drawImage(s, x - r, y - r). */
  IM.sprite = function (color, radius, core) {
    radius = Math.max(2, Math.round(radius)); core = core || 0;
    var key = color + '|' + radius + '|' + core;
    var s = spriteCache[key]; if (s) return s;
    s = IM.makeCanvas(radius * 2, radius * 2);
    var g = s.getContext('2d'), gr = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
    gr.addColorStop(0, IM.rgba(color, 1));
    if (core > 0) gr.addColorStop(core, IM.rgba(color, 0.9));
    gr.addColorStop(Math.max(core, 0.0) + (1 - core) * 0.35, IM.rgba(color, 0.35));
    gr.addColorStop(1, IM.rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, radius * 2, radius * 2);
    spriteCache[key] = s; return s;
  };
  /* IM.drawSprite(ctx, color, x, y, r, alpha?) convenience (uses a cached 64 px sprite scaled) */
  IM.drawSprite = function (ctx, color, x, y, r, alpha) {
    var s = IM.sprite(color, 64);
    if (alpha !== undefined) { var ga = ctx.globalAlpha; ctx.globalAlpha = ga * alpha; ctx.drawImage(s, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = ga; }
    else ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  };
  /* IM.pixelSprite(rows, map) -> canvas; rows = array of equal-length strings, map = {char: '#hex'}; '.' or ' ' = transparent */
  IM.pixelSprite = function (rows, map) {
    var h = rows.length, w = rows[0].length, c = IM.makeCanvas(w, h), g = c.getContext('2d');
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ch = rows[y][x]; if (ch === '.' || ch === ' ' || !map[ch]) continue;
      g.fillStyle = map[ch]; g.fillRect(x, y, 1, 1);
    }
    return c;
  };
  /* ∞ path centred at cx,cy with total width w (lemniscate of Gerono-ish) */
  IM.infinityPath = function (ctx, cx, cy, w, h) {
    h = h || w * 0.42;
    ctx.beginPath();
    for (var i = 0; i <= 64; i++) {
      var t = i / 64 * IM.TAU, d = 1 + Math.sin(t) * Math.sin(t);
      var x = cx + (w / 2) * Math.cos(t) / d, y = cy + h * Math.sin(t) * Math.cos(t) / d;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  /* ---------- 3x5 pixel font (HUD text in game scenes) ---------- */
  var F = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111',
    '9': '111101111001110', ':': '000010000010000', '/': '001001010100100', '-': '000000111000000', '.': '000000000000010',
    '!': '010010010000010', 'x': '000101010101000', '+': '000010111010000', ' ': '000000000000000', '♥': '000101111111010'
  };
  /* IM.pixelText(ctx, str, x, y, scale, color) — draws in whatever space ctx is in; char cell = 4*scale wide */
  IM.pixelText = function (ctx, str, x, y, scale, color) {
    str = String(str).toUpperCase(); scale = scale || 1;
    if (color) ctx.fillStyle = color;
    for (var i = 0; i < str.length; i++) {
      var g = F[str[i]] || F[' '];
      for (var p = 0; p < 15; p++) if (g[p] === '1') ctx.fillRect(x + i * 4 * scale + (p % 3) * scale, y + ((p / 3) | 0) * scale, scale, scale);
    }
  };
  IM.pixelTextWidth = function (str, scale) { return String(str).length * 4 * (scale || 1) - (scale || 1); };

  /* scene registry: IM.defineScene({id, kind, init, draw, resize}) */
  IM.defineScene = function (def) { IM.scenes[def.id] = def; };
})();
