/* 08a-scenes-game — original pixel-game scenes: runner, blaster, racer, bricks.
   All characters, sprites and layouts are original. Pixel scenes draw into a low-res
   buffer (short side 120 px, racer 160) and are upscaled with smoothing off. */
(function () {
  'use strict';
  var IM = window.IM;
  var TAU = Math.PI * 2;

  /* ---------- shared helpers ---------- */
  function makeBuf(st, w, h, short) {
    short = short || 120;
    var bw, bh;
    if (w <= h) { bw = short; bh = Math.max(short, Math.round(short * h / w)); }
    else { bh = short; bw = Math.max(short, Math.round(short * w / h)); }
    st.bw = bw; st.bh = bh;
    if (!st.buf) st.buf = IM.makeCanvas(bw, bh); else { st.buf.width = bw; st.buf.height = bh; }
    st.g = st.buf.getContext('2d');
    st.g.imageSmoothingEnabled = false;
  }
  function blit(ctx, st, w, h) {
    st.g.globalAlpha = 1; st.g.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    var s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(st.buf, 0, 0, st.bw, st.bh, 0, 0, w, h);
    ctx.imageSmoothingEnabled = s;
  }
  function clampDt(f) { return Math.min(0.05, Math.max(0, f.dt || 0.016)); }
  function ev(f, type) {
    var e = f.events; if (!e) return null;
    for (var i = 0; i < e.length; i++) if (e[i].type === type) return e[i];
    return null;
  }
  function pad(n, l) { n = String(Math.max(0, Math.floor(n))); while (n.length < l) n = '0' + n; return n; }
  function pcirc(g, cx, cy, r) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (var dy = -r; dy <= r; dy++) { var hw = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6)); g.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
  }
  function pring(g, cx, cy, r) {
    var n = Math.max(8, Math.round(r * 6));
    for (var i = 0; i < n; i++) { var a = i / n * TAU; g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); }
  }
  function addP(arr, cap, x, y, vx, vy, life, c, grav, size) {
    if (arr.length >= cap) arr.shift();
    arr.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: c, g: grav || 0, s: size || 1 });
  }
  function stepP(g, arr, dt) {
    for (var i = arr.length - 1; i >= 0; i--) {
      var p = arr[i]; p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = Math.min(1, p.life / p.max * 1.6);
      g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    g.globalAlpha = 1;
  }
  function hudText(g, str, x, y, col) {
    IM.pixelText(g, str, x + 1, y + 1, 1, 'rgba(0,0,0,0.55)');
    IM.pixelText(g, str, x, y, 1, col || '#ffffff');
  }
  function secInfo(song, f) {
    var ss = song && song.sections;
    if (ss) for (var i = 0; i < ss.length; i++) {
      var s = ss[i];
      if (f.bar >= s.startBar && f.bar < s.startBar + s.bars)
        return { p: IM.clamp((f.beat + f.beatPhase - s.startBar * 4) / (s.bars * 4), 0, 1) };
    }
    return { p: ((f.beat + f.beatPhase) % 32) / 32 };
  }
  function count(rng, lowTier, n) { return lowTier ? Math.round(n * 0.6) : n; }

  /* =====================================================================
     RUNNER — side-scroller with original hero "Bit" (robot kid + scarf)
     ===================================================================== */
  var BIT_HEAD = ['....Y.....', '....K.....', '..KKKKKK..', '.KWWWWWWK.', '.KWBBBBBK.', '.KWBCBBCK.', '.KWWWWWWK.'];
  var BIT_BODY = [
    ['SSSKKKKK..', '.SKWWWWKW.', 'W.KWGGWK..', '..K...K...', '.KK....KK.'],
    ['.SSKKKKK..', 'SSKWWWWK..', '..KWGGWKW.', '...K.K....', '..KK.KK...'],
    ['SSSKKKKK..', '.SKWWWWK..', '.WKWGGWKW.', '...KK.....', '...KKK....'],
    ['.SSKKKKK..', 'SSKWWWWKW.', 'W.KWGGWK..', '..K..K....', '.KK..KK...'],
    ['SSSKKKKKW.', 'S.KWWWWK..', '.WKWGGWK..', '..KK.KK...', '..........']
  ];
  var SLIME = [
    ['..GGGG..', '.GLLGGG.', 'GLWKGWKG', 'GGGGGGGG', 'GGGGGGGG', '.GG..GG.'],
    ['........', '..GGGG..', '.GLLGGG.', 'GLWKGWKG', 'GGGGGGGG', 'GGGGGGGG']
  ];
  var CRATE = ['KKKKKKKK', 'KOLOOOLK', 'KOKOOKOK', 'KOOKKOOK', 'KOOKKOOK', 'KOKOOKOK', 'KLOOOOOK', 'KKKKKKKK'];
  var SPIKE = ['...W...', '..WGW..', '..WGW..', '.WGGGW.', 'WGGGGGW'];

  function runnerLayout(st, w, h) {
    makeBuf(st, w, h, 120);
    st.gy = Math.round(st.bh * (st.bh > st.bw * 1.2 ? 0.7 : 0.8));
    st.hx = Math.round(st.bw * 0.26);
  }
  function runnerSpawn(st) {
    var r = st.rng(), x = st.nextX, gy = st.gy, o;
    if (r < 0.3) {
      var n = st.rng.int(3, 5);
      for (var i = 0; i < n; i++) st.objs.push({ t: 'coin', x: x + i * 8, y: gy - 10 - Math.round(Math.sin(i / (n - 1) * Math.PI) * 10) });
      x += n * 8;
    } else if (r < 0.48) {
      st.objs.push({ t: 'crate', x: x, y: gy - 8, haz: 1 });
      if (st.rng.chance(0.5)) st.objs.push({ t: 'coin', x: x + 1, y: gy - 22 });
    } else if (r < 0.62) {
      st.objs.push({ t: 'spike', x: x, y: gy - 5, haz: 1 });
    } else if (r < 0.8) {
      st.objs.push({ t: 'slime', x: x, y: gy - 6, haz: 1, vx: -8, dead: 0 });
    } else {
      var tiles = st.rng.int(3, 5), py = gy - st.rng.int(26, 34);
      st.objs.push({ t: 'plat', x: x, y: py, n: tiles });
      for (var k = 0; k < tiles; k++) st.objs.push({ t: 'coin', x: x + 1 + k * 6, y: py - 8 });
      x += tiles * 6;
    }
    st.nextX = x + st.rng.range(34, 66);
  }

  IM.defineScene({
    id: 'runner', kind: 'game',
    init: function (w, h, rng, pal, song) {
      var st = { rng: rng, pal: pal, song: song, cam: 0, objs: [], parts: [], score: 0, coins: 0, sunset: 0, nextX: 70,
        hero: { h: 0, vy: 0, ph: 0 }, lastBeat: -1 };
      runnerLayout(st, w, h);
      st.skyTop = IM.mix(pal[1], pal[2], 0.3);
      st.skyBot = IM.mix(pal[2], '#c8ecff', 0.5);
      st.grass = IM.mix('#4cc85a', pal[3], 0.25);
      st.grassD = IM.shade(st.grass, -0.3); st.grassL = IM.shade(st.grass, 0.35);
      st.dirt = IM.mix('#8a5634', pal[0], 0.12); st.dirtD = IM.shade(st.dirt, -0.3); st.dirtL = IM.shade(st.dirt, 0.15);
      st.hill = IM.mix('#2f8f4e', pal[1], 0.3); st.hillD = IM.shade(st.hill, -0.25); st.hillL = IM.shade(st.hill, 0.2);
      st.mtnPh = []; st.mtnA = [];
      var i;
      st.mtn = new Float32Array(256); st.hills = new Float32Array(256);
      var ph = [rng() * TAU, rng() * TAU, rng() * TAU, rng() * TAU];
      for (i = 0; i < 256; i++) {
        var a = i / 256 * TAU;
        st.mtn[i] = 22 + 9 * Math.sin(a * 2 + ph[0]) + 6 * Math.sin(a * 5 + ph[1]) + 3 * Math.abs(Math.sin(a * 11 + ph[2])) * 2;
        st.hills[i] = 11 + 4 * Math.sin(a * 3 + ph[3]) + 2.5 * Math.sin(a * 7 + ph[1]);
      }
      st.trees = []; for (var tx = 4; tx < 256; tx += rng.int(14, 26)) st.trees.push({ x: tx, r: rng.int(3, 5) });
      st.stars = []; for (i = 0; i < 24; i++) st.stars.push({ x: rng(), y: rng() * 0.45, p: rng() * TAU });
      st.clouds = []; for (i = 0; i < 4; i++) st.clouds.push({ x: rng() * 1.4, y: 0.08 + rng() * 0.3, s: rng.int(0, 1) });
      var map = { K: '#1b1b2a', W: '#eef3ff', B: '#203050', C: '#7df9ff', S: '#ff5a4e', G: '#9aa6c0', Y: '#ffe14d' };
      st.bit = BIT_BODY.map(function (b) { return IM.pixelSprite(BIT_HEAD.concat(b), map); });
      var sc = IM.mix('#b84dff', pal[4], 0.2);
      var smap = { G: sc, L: IM.shade(sc, 0.4), W: '#ffffff', K: '#1b1b2a' };
      st.slime = SLIME.map(function (r) { return IM.pixelSprite(r, smap); });
      st.crate = IM.pixelSprite(CRATE, { K: '#3a2214', O: '#b8763e', L: '#e0a060' });
      st.spike = IM.pixelSprite(SPIKE, { W: '#f0f0f8', G: '#8890a8' });
      while (st.nextX < st.bw + 40) runnerSpawn(st);
      return st;
    },
    resize: function (st, w, h) { runnerLayout(st, w, h); st.objs = []; st.nextX = st.cam + 70; },
    draw: function (ctx, st, f) {
      var g = st.g, bw = st.bw, bh = st.bh, gy = st.gy, dt = clampDt(f), pal = st.pal, i, x, y;
      st.sunset += ((f.chorus ? 1 : 0) - st.sunset) * IM.approach(dt, 0.9);
      var speed = (34 + f.bass * 26 + (f.chorus ? 16 : 0)) * (f.playing === false ? 0.35 : 1);
      st.cam += speed * dt;
      var cam = st.cam;
      /* sky */
      var top = IM.mix(st.skyTop, '#2a0f4d', st.sunset), bot = IM.mix(st.skyBot, '#ff8a4c', st.sunset);
      var N = 14;
      for (i = 0; i < N; i++) { g.fillStyle = IM.mix(top, bot, i / (N - 1)); g.fillRect(0, Math.floor(i * gy / N), bw, Math.ceil(gy / N) + 1); }
      /* stars (twinkle on snare) */
      var sa = 0.25 + 0.5 * st.sunset;
      for (i = 0; i < st.stars.length; i++) {
        var s = st.stars[i], tw = 0.5 + 0.5 * Math.sin(f.t * 3 + s.p);
        g.globalAlpha = IM.clamp(sa * tw + f.snare * 0.6, 0, 1); g.fillStyle = '#ffffff';
        g.fillRect(Math.round(s.x * bw), Math.round(s.y * gy), 1, 1);
      }
      g.globalAlpha = 1;
      /* pixel sun with scrolling stripe gaps */
      var sr = 9 + Math.round(3 * st.sunset + f.bass * 1.5), sx = Math.round(bw * 0.72), sy = Math.round(IM.lerp(gy * 0.24, gy * 0.6, st.sunset));
      g.fillStyle = IM.rgba(IM.mix('#fff3b0', '#ffb36b', st.sunset), 0.25); pcirc(g, sx, sy, sr + 3);
      for (var dy = -sr; dy <= sr; dy++) {
        if (dy > 1 && ((dy + Math.floor(f.t * 5)) % 4) === 0) continue;
        var hw = Math.floor(Math.sqrt(sr * sr - dy * dy + sr * 0.6));
        g.fillStyle = IM.mix(IM.mix('#fff6a8', '#ffd84a', st.sunset), IM.mix('#ffb03a', '#ff4f6a', st.sunset), (dy + sr) / (2 * sr));
        g.fillRect(sx - hw, sy + dy, hw * 2 + 1, 1);
      }
      /* clouds */
      for (i = 0; i < st.clouds.length; i++) {
        var c = st.clouds[i]; x = Math.round(((c.x * bw - cam * 0.06) % (bw * 1.4) + bw * 1.4) % (bw * 1.4) - 20); y = Math.round(c.y * gy);
        g.fillStyle = IM.rgba(IM.mix('#ffffff', '#ffc8a8', st.sunset), 0.85);
        g.fillRect(x, y, 16, 3); g.fillRect(x + 3, y - 2, 8, 2); g.fillRect(x + 5, y - 3, 4, 1);
        if (c.s) { g.fillRect(x + 12, y - 1, 8, 4); }
      }
      /* far mountains */
      var mc = IM.mix(IM.mix(pal[1], st.skyBot, 0.4), '#6a2a6a', st.sunset * 0.5), mcl = IM.shade(mc, 0.25);
      var mo = Math.floor(cam * 0.12);
      for (x = 0; x < bw; x++) {
        var mh = Math.round(st.mtn[(x + mo) & 255]);
        g.fillStyle = mc; g.fillRect(x, gy - mh - 6, 1, mh + 6);
        g.fillStyle = mcl; g.fillRect(x, gy - mh - 6, 1, 2);
      }
      /* tree hills */
      var ho = Math.floor(cam * 0.38);
      for (x = 0; x < bw; x++) {
        var hh = Math.round(st.hills[(x + ho) & 255]);
        g.fillStyle = st.hill; g.fillRect(x, gy - hh, 1, hh);
        g.fillStyle = st.hillL; g.fillRect(x, gy - hh, 1, 1);
      }
      for (i = 0; i < st.trees.length; i++) {
        var tr = st.trees[i];
        for (var rep = 0; rep < 2; rep++) {
          x = tr.x + rep * 256 - (cam * 0.38 % 256);
          if (x < -8 || x > bw + 8) continue;
          var ty = gy - Math.round(st.hills[(Math.round(x) + ho) & 255]);
          g.fillStyle = '#4a2e1c'; g.fillRect(Math.round(x), ty - 3, 1, 4);
          g.fillStyle = st.hillD; pcirc(g, x, ty - 4 - tr.r, tr.r);
          g.fillStyle = st.hillL; g.fillRect(Math.round(x) - 1, ty - 4 - tr.r * 2 + 1, 2, 1);
        }
      }
      /* ground */
      var go = Math.floor(cam);
      g.fillStyle = st.dirt; g.fillRect(0, gy + 3, bw, bh - gy - 3);
      for (x = 0; x < bw; x++) {
        var wx = x + go;
        g.fillStyle = st.grass; g.fillRect(x, gy, 1, 3);
        if (wx % 7 === 0) { g.fillStyle = st.grassL; g.fillRect(x, gy - 1, 1, 1); }
        if (wx % 16 === 0) { g.fillStyle = st.grassD; g.fillRect(x, gy + 3, 1, 1); }
        g.fillStyle = st.grassD; g.fillRect(x, gy + 2, 1, 1);
        if (wx % 16 === 8) { g.fillStyle = st.dirtD; g.fillRect(x, gy + 3, 1, bh - gy); }
        var hsh = (wx * 2654435761) >>> 0;
        if ((hsh & 7) === 0) { g.fillStyle = st.dirtL; g.fillRect(x, gy + 5 + ((hsh >> 4) % Math.max(1, bh - gy - 7)), 1, 1); }
        if ((hsh & 31) === 3 && bh - gy > 24) { g.fillStyle = '#c9d2e0'; g.fillRect(x, gy + 12 + ((hsh >> 6) % (bh - gy - 16)), 2, 1); }
      }
      for (y = gy + 9, i = 1; y < bh; y += 9, i++) { g.fillStyle = 'rgba(0,0,0,' + Math.min(0.5, i * 0.07).toFixed(2) + ')'; g.fillRect(0, y, bw, 9); g.fillStyle = IM.rgba(st.dirtD, 0.5); g.fillRect(0, y, bw, 1); }
      /* chorus speed lines */
      if (st.sunset > 0.05) {
        g.globalAlpha = 0.5 * st.sunset; g.fillStyle = '#ffffff';
        for (i = 0; i < 7; i++) {
          var ly = Math.round(gy * (0.15 + 0.11 * i) + 3 * Math.sin(i * 7.1));
          var lx = bw + 20 - ((f.t * 230 + i * 53) % (bw + 40));
          g.fillRect(Math.round(lx), ly, 8 + (i % 3) * 5, 1);
        }
        g.globalAlpha = 1;
      }
      /* world objects */
      while (st.nextX < cam + bw + 30) runnerSpawn(st);
      var hero = st.hero, hx = st.hx, grounded = hero.h <= 0 && hero.vy <= 0;
      var nextHaz = 1e9;
      for (i = 0; i < st.objs.length; i++) { var oo = st.objs[i]; if (oo.haz && !oo.dead) { var d = oo.x - cam - (hx + 9); if (d > -2 && d < nextHaz) nextHaz = d; } }
      function jump(v) { hero.vy = v || 168; hero.h = 0.01; }
      if (grounded && nextHaz >= 1 && nextHaz <= 9) jump();
      if (ev(f, 'kick') && grounded && hero.h <= 0) {
        if (nextHaz < 30 && nextHaz > 0) jump();
        else if (f.chorus && !(nextHaz > 30 && nextHaz < 62)) jump(140);
      }
      if (hero.h > 0 || hero.vy > 0) {
        hero.vy -= 520 * dt; hero.h += hero.vy * dt;
        if (hero.h <= 0) { hero.h = 0; hero.vy = 0; for (i = 0; i < 3; i++) addP(st.parts, 60, hx + 3 + i * 2, gy - 1, (i - 1) * 12, -10, 0.25, st.grassL, 30); }
      }
      hero.ph += dt * (speed / 9);
      var heroTop = gy - 12 - Math.round(hero.h);
      for (i = st.objs.length - 1; i >= 0; i--) {
        var o = st.objs[i];
        if (o.t === 'slime' && !o.dead) o.x += o.vx * dt;
        x = Math.round(o.x - cam);
        if (x < -24) { st.objs.splice(i, 1); continue; }
        if (x > bw + 10) continue;
        if (o.t === 'plat') {
          for (var k = 0; k < o.n; k++) {
            var px = x + k * 6;
            g.fillStyle = '#5a2e1a'; g.fillRect(px, o.y, 6, 4);
            g.fillStyle = IM.mix('#c8643a', pal[2], 0.2); g.fillRect(px, o.y, 5, 3);
            g.fillStyle = '#f0a070'; g.fillRect(px, o.y, 5, 1);
          }
        } else if (o.t === 'coin') {
          if (o.got) {
            o.got -= dt; if (o.got <= 0) { st.objs.splice(i, 1); continue; }
            o.y -= 40 * dt; g.globalAlpha = IM.clamp(o.got * 3, 0, 1); g.fillStyle = '#fff6a0'; g.fillRect(x + 1, Math.round(o.y), 2, 2); g.globalAlpha = 1; continue;
          }
          var cf = Math.floor(f.t * 8 + o.x * 0.3) % 4, cw = [5, 3, 1, 3][cf];
          var cx0 = x + 2 - (cw >> 1);
          g.fillStyle = '#b8860b'; g.fillRect(cx0, o.y, cw, 5);
          g.fillStyle = '#ffd94a'; g.fillRect(cx0, o.y, Math.max(1, cw - 1), 4);
          if (cw > 2) { g.fillStyle = '#fff6c0'; g.fillRect(cx0, o.y + 1, 1, 2); }
          if (f.high > 0.5 && ((o.x | 0) + Math.floor(f.t * 10)) % 5 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x + 4, o.y - 2, 1, 1); g.fillRect(x + 3, o.y - 1, 3, 1); }
          if (x + 4 >= hx + 1 && x <= hx + 8 && o.y + 5 >= heroTop && o.y <= heroTop + 12) {
            o.got = 0.3; st.score += 10; st.coins++;
            for (k = 0; k < 6; k++) addP(st.parts, 60, x + 2, o.y + 2, Math.cos(k) * 30, Math.sin(k * 2.1) * 30 - 10, 0.4, k % 2 ? '#ffe14d' : '#ffffff', 40);
          }
        } else if (o.t === 'crate') {
          g.drawImage(st.crate, x, o.y);
        } else if (o.t === 'spike') {
          g.drawImage(st.spike, x, o.y); g.drawImage(st.spike, x + 6, o.y);
        } else if (o.t === 'slime') {
          if (o.dead) {
            o.dead -= dt; if (o.dead <= 0) { st.objs.splice(i, 1); continue; }
            g.fillStyle = IM.mix('#b84dff', pal[4], 0.2); g.fillRect(x, o.y + 4, 8, 2);
            continue;
          }
          var sf = Math.floor(f.t * 4 + o.x) % 2;
          g.drawImage(st.slime[sf], x, o.y);
          if (x + 7 >= hx + 1 && x <= hx + 8 && heroTop + 12 >= o.y && heroTop + 12 <= o.y + 5 && hero.vy < 0) {
            o.dead = 0.4; o.haz = 0; hero.vy = 120; hero.h = Math.max(hero.h, 0.5); st.score += 50;
            for (k = 0; k < 8; k++) addP(st.parts, 60, x + 4, o.y + 3, Math.cos(k * 0.8) * 40, -Math.abs(Math.sin(k * 0.8)) * 40, 0.5, IM.mix('#b84dff', pal[4], 0.2), 120);
          }
        }
      }
      /* hero */
      var fr = (hero.h > 0.5) ? 4 : Math.floor(hero.ph) % 4;
      g.fillStyle = 'rgba(0,0,0,0.25)'; var shw = Math.max(4, 8 - Math.round(hero.h / 6)); g.fillRect(hx + 5 - (shw >> 1), gy, shw, 1);
      g.drawImage(st.bit[fr], hx, heroTop);
      /* scarf tail flutter */
      g.fillStyle = '#ff5a4e'; var tf = Math.floor(f.t * 12) % 2;
      g.fillRect(hx - 1 - tf, heroTop + 7 + tf, 1, 1);
      if (Math.floor(hero.ph * 2) % 2 === 0 && grounded) { addP(st.parts, 60, hx + 1, gy - 1, -20, -6, 0.3, 'rgba(255,255,255,0.6)', 0); }
      stepP(g, st.parts, dt);
      /* HUD */
      g.save(); g.translate(0, Math.round(g.canvas.height * 0.13)); /* keep HUD clear of the art tags */
      st.score += dt * 3;
      hudText(g, 'SCORE ' + pad(st.score, 6), 3, 3);
      var ct = 'x' + pad(st.coins, 2), cwid = IM.pixelTextWidth(ct, 1);
      g.fillStyle = '#b8860b'; g.fillRect(bw - cwid - 9, 3, 4, 5); g.fillStyle = '#ffd94a'; g.fillRect(bw - cwid - 9, 3, 3, 4);
      hudText(g, ct, bw - cwid - 3, 3);
      g.restore();
      blit(ctx, st, f.w, f.h);
    }
  });

  /* =====================================================================
     BLASTER — vertical arcade shooter, delta-wing ship, geometric drones, boss
     ===================================================================== */
  var SHIP = ['.....W.....', '....WAW....', '....WCW....', '...WWCWW...', '..WWWWWWW..', '.WWDWWWDWW.', 'WWDDWAWDDWW', 'WD..WWW..DW', 'W...D.D...W'];
  var EN = {
    diamond: [['...A...', '..AAA..', '.AAWAA.', 'AAWKWAA', '.AAWAA.', '..AAA..', '...A...'],
              ['...A...', '..AWA..', '.AAAAA.', 'AWAKAWA', '.AAAAA.', '..AWA..', '...A...']],
    tripod: [['.BBBBB.', 'BBKWKBB', 'BBBBBBB', '.B.B.B.', '.B.B.B.', 'B..B..B'],
             ['.BBBBB.', 'BBWKWBB', 'BBBBBBB', '.B.B.B.', 'B..B..B', '...B...']],
    ring: [['..CCC..', '.C...C.', 'C..W..C', 'C.WKW.C', 'C..W..C', '.C...C.', '..CCC..'],
           ['..CCC..', '.CC.CC.', 'C..W..C', 'C.WKW.C', 'C..W..C', '.CC.CC.', '..CCC..']]
  };
  function blasterLayout(st, w, h) {
    makeBuf(st, w, h, 120);
    st.shipY = Math.round(st.bh * 0.84) - 6;
    if (!st.ship) st.ship = { x: st.bw / 2 };
    st.ship.x = IM.clamp(st.ship.x, 8, st.bw - 8);
  }
  function blasterExplode(st, x, y, big) {
    var n = big ? 40 : 14, cols = ['#ffffff', st.pal[4], st.pal[2], '#ffe9a0'];
    for (var i = 0; i < n; i++) {
      var a = st.rng() * TAU, v = (big ? 20 : 12) + st.rng() * (big ? 70 : 45);
      addP(st.parts, 150, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.3 + st.rng() * (big ? 0.9 : 0.4), cols[i % 4], 0, st.rng() < 0.25 ? 2 : 1);
    }
    st.booms.push({ x: x, y: y, life: big ? 0.6 : 0.3, max: big ? 0.6 : 0.3, r: big ? 26 : 9 });
    st.score += big ? 5000 : 100;
  }
  IM.defineScene({
    id: 'blaster', kind: 'game',
    init: function (w, h, rng, pal, song) {
      var st = { rng: rng, pal: pal, song: song, bullets: [], ebul: [], enemies: [], parts: [], booms: [], score: 0, lives: 3,
        waveT: 0, last8: -1, boss: null, laser: null, wob: rng() * 10 };
      blasterLayout(st, w, h);
      st.stars = [];
      for (var i = 0; i < 120; i++) st.stars.push({ x: rng() * 400, y: rng() * 800, l: i % 3 });
      var shipMap = { W: '#e8f0ff', A: pal[2], C: '#7df9ff', D: '#6a7aa0' };
      st.shipSpr = IM.pixelSprite(SHIP, shipMap);
      var emap = { A: pal[2], B: pal[4], C: IM.mix(pal[3], '#7df9ff', 0.3), W: '#ffffff', K: '#10101a' };
      st.enSpr = {};
      for (var k in EN) st.enSpr[k] = EN[k].map(function (r) { return IM.pixelSprite(r, emap); });
      return st;
    },
    resize: function (st, w, h) { blasterLayout(st, w, h); },
    draw: function (ctx, st, f) {
      var g = st.g, bw = st.bw, bh = st.bh, dt = clampDt(f), pal = st.pal, i, j, e, b;
      /* background + nebula */
      g.fillStyle = pal[0]; g.fillRect(0, 0, bw, bh);
      var ny = ((f.t * 6) % (bh + 120)) - 60;
      IM.drawSprite(g, pal[1], bw * 0.3, ny, bw * 0.55, 0.7);
      IM.drawSprite(g, IM.mix(pal[1], pal[2], 0.3), bw * 0.8, ((ny + bh * 0.6) % (bh + 120)) - 30, bw * 0.4, 0.45);
      /* starfield, 3 layers */
      var sm = (1 + 1.6 * f.bass) * (st.boss ? 1.4 : 1);
      var sp = [8, 22, 48], nst = f.lowTier ? 72 : 120;
      for (i = 0; i < nst; i++) {
        var s = st.stars[i]; s.y += sp[s.l] * sm * dt;
        var sx = Math.floor(s.x % bw), sy = Math.floor(s.y % bh);
        g.fillStyle = s.l === 0 ? IM.rgba(pal[3], 0.4) : s.l === 1 ? IM.rgba('#ffffff', 0.6) : '#ffffff';
        g.fillRect(sx, sy, 1, s.l === 2 && (f.chorus || f.bass > 0.7) ? 3 : 1);
      }
      /* ship movement */
      var ship = st.ship, tx = bw / 2 + Math.sin(f.t * 0.9 + st.wob) * bw * 0.3;
      var best = null;
      for (i = 0; i < st.enemies.length; i++) { e = st.enemies[i]; if (e.y > 4 && e.y < st.shipY - 20 && (!best || e.y > best.y)) best = e; }
      if (st.boss) tx = st.boss.x + Math.sin(f.t * 1.7) * 18;
      else if (best) tx = best.x;
      ship.x += (IM.clamp(tx, 7, bw - 7) - ship.x) * IM.approach(dt, 0.28);
      var shx = Math.round(ship.x), shy = st.shipY;
      /* fire on every 8th */
      var e8 = Math.floor((f.beat + f.beatPhase) * 2);
      if (e8 !== st.last8) {
        st.last8 = e8;
        if (f.high > 0.55 || f.chorus) { st.bullets.push({ x: shx - 4, y: shy + 4 }); st.bullets.push({ x: shx + 4, y: shy + 4 }); }
        else st.bullets.push({ x: shx, y: shy - 1 });
        if (st.bullets.length > 40) st.bullets.splice(0, st.bullets.length - 40);
      }
      /* waves */
      if (!st.boss) {
        st.waveT -= dt;
        if (st.waveT <= 0 && st.enemies.length < 14) {
          var types = ['diamond', 'tripod', 'ring'], ty = st.rng.pick(types), pat = st.rng.pick(['sine', 'swoop', 'dive']);
          var n = st.rng.int(4, 5), x0 = st.rng.range(bw * 0.25, bw * 0.75), dir = st.rng.sign();
          for (i = 0; i < n; i++) st.enemies.push({ ty: ty, pat: pat, t: -i * 0.28, x0: x0, dir: dir, x: -20, y: -20, ph: i * 0.6, hp: ty === 'diamond' ? 2 : ty === 'tripod' ? 3 : 4 });
          st.waveT = st.rng.range(0.7, 1.3);
        }
      }
      /* boss lifecycle */
      if (f.chorus && !st.boss) {
        st.boss = { x: bw / 2, y: -30, rot: 0, hit: 0 };
        for (i = 0; i < st.enemies.length; i++) st.enemies[i].flee = 1;
      }
      if (!f.chorus && st.boss) { blasterExplode(st, st.boss.x, st.boss.y, true); st.boss = null; }
      /* kick → laser kill */
      if (ev(f, 'kick')) {
        var tgt = null;
        for (i = 0; i < st.enemies.length; i++) { e = st.enemies[i]; if (e.y > bh * 0.3 && e.y < shy - 10 && !e.flee && (!tgt || e.y > tgt.y)) tgt = e; }
        if (tgt) { st.laser = { x: tgt.x, y: tgt.y, life: 0.08 }; blasterExplode(st, tgt.x, tgt.y); tgt.hp = 0; }
        else if (st.boss) { st.laser = { x: st.boss.x, y: st.boss.y, life: 0.08 }; st.boss.hit = 1; }
      }
      /* enemy shots on snare */
      if (ev(f, 'snare') && st.enemies.length) {
        e = st.enemies[Math.floor(st.rng() * st.enemies.length)];
        if (e.y > 0 && e.y < shy - 20 && st.ebul.length < 12) st.ebul.push({ x: e.x, y: e.y + 4, vx: (shx - e.x) * 0.4, vy: 55 });
      }
      if (st.boss && ev(f, 'snare') && st.ebul.length < 16) {
        for (i = -1; i <= 1; i++) st.ebul.push({ x: st.boss.x, y: st.boss.y + 8, vx: i * 22, vy: 60 });
      }
      /* enemies */
      for (i = st.enemies.length - 1; i >= 0; i--) {
        e = st.enemies[i]; e.t += dt;
        if (e.hp <= 0) { st.enemies.splice(i, 1); continue; }
        if (e.t < 0) continue;
        if (e.flee) { e.y -= 60 * dt; e.x += e.dir * 30 * dt; if (e.y < -20) st.enemies.splice(i, 1); else g.drawImage(st.enSpr[e.ty][0], Math.round(e.x - 3), Math.round(e.y - 3)); continue; }
        if (e.pat === 'sine') { e.x = e.x0 + Math.sin(e.t * 1.8 + e.ph) * bw * 0.28; e.y = -8 + e.t * 26; }
        else if (e.pat === 'swoop') { e.x = bw / 2 + e.dir * bw * 0.42 * Math.cos(e.t * 0.85 + e.ph * 0.3); e.y = -8 + e.t * 24 + 14 * Math.sin(e.t * 1.7); }
        else { e.y = -8 + e.t * 34; e.x = IM.lerp(e.x0 + (e.ph - 1.2) * 14, shx, Math.min(1, e.t / 5) * 0.6); }
        if (e.y > bh + 10) { st.enemies.splice(i, 1); continue; }
        var fr = Math.floor(f.t * 5 + e.ph) % 2;
        g.drawImage(st.enSpr[e.ty][fr], Math.round(e.x - 3), Math.round(e.y - 3));
      }
      /* boss */
      var boss = st.boss;
      if (boss) {
        var by = Math.round(bh * (bh > bw * 1.3 ? 0.24 : 0.3));
        boss.y += (by - boss.y) * IM.approach(dt, 0.6);
        boss.x = bw / 2 + Math.sin(f.t * 0.7) * bw * 0.22;
        boss.rot += dt * (0.8 + f.bass);
        boss.hit *= Math.exp(-dt / 0.1);
        var hp = 1 - secInfo(st.song, f).p, bx = Math.round(boss.x), byy = Math.round(boss.y);
        /* shield segments */
        var segs = Math.max(1, Math.ceil(hp * 6));
        for (j = 0; j < 6; j++) {
          if (j >= segs) continue;
          var a0 = boss.rot + j * TAU / 6;
          g.fillStyle = j % 2 ? pal[3] : pal[4];
          for (var q = 0; q < 7; q++) {
            var aa = a0 + q * 0.11, rr = 16 + (q % 2);
            g.fillRect(Math.round(bx + Math.cos(aa) * rr), Math.round(byy + Math.sin(aa) * rr), 2, 2);
          }
        }
        /* hex core */
        var hr = 10;
        g.fillStyle = IM.shade(pal[2], -0.35);
        g.beginPath(); for (j = 0; j < 6; j++) { var ha = j * TAU / 6 + Math.PI / 6; g.lineTo(bx + Math.cos(ha) * (hr + 1), byy + Math.sin(ha) * (hr + 1)); } g.closePath(); g.fill();
        g.fillStyle = boss.hit > 0.75 ? IM.mix(pal[2], '#ffffff', 0.7) : pal[2];
        g.beginPath(); for (j = 0; j < 6; j++) { ha = j * TAU / 6 + Math.PI / 6; g.lineTo(bx + Math.cos(ha) * hr, byy + Math.sin(ha) * hr); } g.closePath(); g.fill();
        g.fillStyle = pal[0]; pcirc(g, bx, byy, 5);
        g.fillStyle = IM.mix(pal[4], '#ffffff', f.bass * 0.6); pcirc(g, bx, byy, 2 + Math.round(f.bass * 2));
        g.fillStyle = '#ffffff'; g.fillRect(bx - 1, byy - 1, 1, 1);
        g.fillStyle = IM.shade(pal[2], -0.2); g.fillRect(bx - 14, byy + 6, 4, 5); g.fillRect(bx + 10, byy + 6, 4, 5);
        /* HP bar */
        g.save(); g.translate(0, Math.round(g.canvas.height * 0.13)); /* keep HUD clear of the art tags */
        var barW = bw - 34;
        hudText(g, 'BOSS', 3, 11, pal[4]);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(21, 11, barW + 2, 5);
        g.fillStyle = IM.shade(pal[2], -0.5); g.fillRect(22, 12, barW, 3);
        g.fillStyle = pal[2]; g.fillRect(22, 12, Math.round(barW * hp), 3);
        g.restore();
        g.fillStyle = '#ffffff'; g.fillRect(22, 12, Math.round(barW * hp), 1);
      }
      /* player bullets */
      g.fillStyle = IM.mix(pal[3], '#ffffff', 0.5);
      for (i = st.bullets.length - 1; i >= 0; i--) {
        b = st.bullets[i]; b.y -= 170 * dt;
        if (b.y < -4) { st.bullets.splice(i, 1); continue; }
        var hit = false;
        for (j = 0; j < st.enemies.length; j++) {
          e = st.enemies[j];
          if (e.t >= 0 && !e.flee && e.hp > 0 && Math.abs(e.x - b.x) < 4 && Math.abs(e.y - b.y) < 4) { e.hp--; hit = true; if (e.hp <= 0) blasterExplode(st, e.x, e.y); else { addP(st.parts, 150, b.x, b.y, -15, -25, 0.18, '#ffffff'); addP(st.parts, 150, b.x, b.y, 15, -25, 0.18, st.pal[4]); } break; }
        }
        if (!hit && boss && Math.abs(boss.x - b.x) < 11 && Math.abs(boss.y - b.y) < 11) { boss.hit = 1; hit = true; addP(st.parts, 150, b.x, b.y, 0, -20, 0.15, '#ffffff'); }
        if (hit) { st.bullets.splice(i, 1); continue; }
        g.fillStyle = '#ffffff'; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 3);
        g.fillStyle = pal[3]; g.fillRect(Math.round(b.x), Math.round(b.y) + 3, 1, 1);
      }
      /* enemy bullets */
      for (i = st.ebul.length - 1; i >= 0; i--) {
        b = st.ebul[i]; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y > bh + 4 || b.x < -4 || b.x > bw + 4) { st.ebul.splice(i, 1); continue; }
        g.fillStyle = Math.floor(f.t * 12) % 2 ? '#ff5fa8' : '#ffffff'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y), 2, 2);
      }
      /* laser */
      if (st.laser) {
        st.laser.life -= dt;
        if (st.laser.life <= 0) st.laser = null;
        else {
          g.fillStyle = IM.rgba(pal[3], 0.5); var lx = Math.round(st.laser.x), ly = Math.round(st.laser.y);
          var top = Math.min(ly, shy), len = Math.abs(shy - ly);
          for (j = 0; j < len; j += 1) { var xx = Math.round(IM.lerp(shx, lx, j / Math.max(1, len))); g.fillRect(xx - 1, shy - j, 3, 1); }
          g.fillStyle = '#ffffff'; for (j = 0; j < len; j += 1) { xx = Math.round(IM.lerp(shx, lx, j / Math.max(1, len))); g.fillRect(xx, shy - j, 1, 1); }
          void top;
        }
      }
      /* booms */
      for (i = st.booms.length - 1; i >= 0; i--) {
        var bm = st.booms[i]; bm.life -= dt;
        if (bm.life <= 0) { st.booms.splice(i, 1); continue; }
        var k = 1 - bm.life / bm.max;
        g.globalAlpha = 1 - k; g.fillStyle = k < 0.3 ? '#ffffff' : pal[4];
        pring(g, bm.x, bm.y, 2 + k * bm.r);
        if (k < 0.25) { g.fillStyle = '#ffffff'; pcirc(g, bm.x, bm.y, Math.round(2 + (bm.r / 6) * (1 - k * 4))); }
        g.globalAlpha = 1;
      }
      stepP(g, st.parts, dt);
      /* ship + engine flame */
      var fl = 2 + Math.round(f.bass * 3) + (Math.floor(f.t * 30) % 2);
      g.fillStyle = '#ffb03a'; g.fillRect(shx - 2, shy + 9, 1, fl); g.fillRect(shx + 2, shy + 9, 1, fl);
      g.fillStyle = '#ffffff'; g.fillRect(shx - 2, shy + 9, 1, 1); g.fillRect(shx + 2, shy + 9, 1, 1);
      g.globalAlpha = 0.35; IM.drawSprite(g, pal[3], shx, shy + 10, 6); g.globalAlpha = 1;
      g.drawImage(st.shipSpr, shx - 5, shy);
      /* HUD */
      g.save(); g.translate(0, Math.round(g.canvas.height * 0.13)); /* keep HUD clear of the art tags */
      st.score += dt * 7;
      hudText(g, pad(st.score, 7), 3, 3);
      for (i = 0; i < st.lives; i++) {
        var lxx = bw - 6 - i * 6;
        g.fillStyle = '#e8f0ff'; g.fillRect(lxx + 1, 3, 1, 1); g.fillRect(lxx, 4, 3, 2); g.fillStyle = pal[2]; g.fillRect(lxx + 1, 5, 1, 1);
      }
      g.restore();
      blit(ctx, st, f.w, f.h);
    }
  });

  /* =====================================================================
     RACER — pseudo-3D neon road, wedge car from behind, traffic, arches
     ===================================================================== */
  var SEG = 200, ROADW = 1000, CAMH = 1000, NTRACK = 420, NDRAW = 60;
  function racerLayout(st, w, h) {
    makeBuf(st, w, h, 160);
    var bw = st.bw, bh = st.bh;
    st.hy = Math.round(bh * (bh > bw * 1.3 ? 0.46 : 0.5));
    st.sx = bw / 2;
    st.sy = (bh - st.hy) / 1.16;
    /* sky gradient bands precomputed as colours */
    st.skyCols = [];
    for (var i = 0; i < 16; i++) st.skyCols.push(IM.mix(st.pal[0], IM.mix(st.pal[1], st.pal[2], 0.55), Math.pow(i / 15, 1.6)));
    /* skyline (period 2*bw) */
    st.city = []; var x = 0, r = st.rng.fork('city');
    while (x < bw * 2) { var bwid = r.int(5, 12); st.city.push({ x: x, w: bwid, h: r.int(6, 22), far: r.chance(0.5), win: r.int(0, 1e6) }); x += bwid + r.int(0, 2); }
    st.cityP = bw * 2;
  }
  IM.defineScene({
    id: 'racer', kind: 'game',
    init: function (w, h, rng, pal, song) {
      var st = { rng: rng, pal: pal, song: song, pos: 0, skyOff: 0, flare: 0, archFlash: 0, fov: 1, nitro: 0, steer: 0 };
      st.moon = rng.chance(0.35);
      racerLayout(st, w, h);
      /* seeded track curves */
      st.curve = new Float32Array(NTRACK);
      var i = 0;
      while (i < NTRACK) {
        var len = rng.int(25, 70), c = rng.chance(0.25) ? 0 : rng.range(-3.2, 3.2);
        for (var k = 0; k < len && i < NTRACK; k++, i++) st.curve[i] = c * Math.sin(Math.PI * k / len);
      }
      st.cars = [];
      var cc = [pal[4], pal[3], '#e8e8f0', IM.mix(pal[2], '#ffffff', 0.3)];
      for (i = 0; i < 6; i++) st.cars.push({ z: 2500 + i * 2200 + rng() * 800, lane: rng.pick([-0.55, 0, 0.55]), col: cc[i % 4] });
      st.streaks = []; for (i = 0; i < 70; i++) st.streaks.push({ a: rng() * TAU, d: rng(), s: 0.6 + rng() * 0.8 });
      return st;
    },
    resize: function (st, w, h) { racerLayout(st, w, h); },
    draw: function (ctx, st, f) {
      var g = st.g, bw = st.bw, bh = st.bh, hy = st.hy, dt = clampDt(f), pal = st.pal, i, n, x, y;
      var chorus = f.chorus ? 1 : 0;
      st.nitro += (chorus - st.nitro) * IM.approach(dt, 0.4);
      st.fov = 1 + 0.15 * st.nitro;
      var speed = (5200 + f.bass * 3200 + st.nitro * 2600) * (f.playing === false ? 0.3 : 1);
      st.pos += speed * dt;
      if (ev(f, 'kick')) { st.flare = 1; st.archFlash = 1; }
      st.flare *= Math.exp(-dt / 0.12); st.archFlash *= Math.exp(-dt / 0.15);
      var base = Math.floor(st.pos / SEG), frac = (st.pos % SEG) / SEG;
      var curHere = st.curve[base % NTRACK] * (0.6 + f.mid * 0.8);
      st.skyOff += curHere * speed * dt * 0.0016;
      st.steer += (curHere - st.steer) * IM.approach(dt, 0.3);
      /* sky */
      var bandH = hy / 16;
      for (i = 0; i < 16; i++) { g.fillStyle = st.skyCols[i]; g.fillRect(0, Math.floor(i * bandH), bw, Math.ceil(bandH) + 1); }
      /* stars */
      for (i = 0; i < 30; i++) {
        var hs = (i * 2654435761) >>> 0;
        g.fillStyle = IM.rgba('#ffffff', 0.3 + 0.5 * ((hs >> 8) % 100) / 100 * (0.6 + 0.4 * Math.sin(f.t * 2 + i)));
        g.fillRect(((hs % 997) / 997 * bw + st.skyOff * 0.2 % bw + bw) % bw | 0, ((hs >> 12) % 100) / 100 * hy * 0.55 | 0, 1, 1);
      }
      /* sun / moon */
      var cx = Math.round(bw / 2 - ((st.skyOff * 0.3) % (bw * 1.5)) * 0 - st.steer * 6);
      var sr = Math.round(bw * 0.2 * (1 + f.bass * 0.05));
      if (st.moon) {
        g.fillStyle = IM.rgba('#ffffff', 0.12); pcirc(g, cx, hy - sr * 0.6, sr + 4);
        g.fillStyle = IM.mix('#f4f0ff', pal[3], 0.15); pcirc(g, cx, hy - sr * 0.6, sr);
        g.fillStyle = IM.mix('#c8c4e0', pal[1], 0.2); pcirc(g, cx - sr * 0.3, hy - sr * 0.8, Math.round(sr * 0.2)); pcirc(g, cx + sr * 0.35, hy - sr * 0.45, Math.round(sr * 0.14)); pcirc(g, cx + sr * 0.1, hy - sr * 1.1, Math.round(sr * 0.1));
      } else {
        var scy = Math.round(hy - sr * 0.55);
        g.globalAlpha = 0.25; g.fillStyle = pal[2]; pcirc(g, cx, scy, sr + 5); g.globalAlpha = 1;
        for (var dy = -sr; dy <= sr; dy++) {
          if (dy > -sr * 0.1 && ((dy + Math.floor(f.t * 8)) % 5) < 1 + (dy + sr) / (2 * sr) * 2) continue;
          var hw = Math.floor(Math.sqrt(sr * sr - dy * dy));
          g.fillStyle = IM.mix(pal[4], pal[2], (dy + sr) / (2 * sr));
          g.fillRect(cx - hw, scy + dy, hw * 2 + 1, 1);
        }
      }
      /* skyline, two layers */
      for (var layer = 0; layer < 2; layer++) {
        var off = st.skyOff * (layer ? 0.9 : 0.5), colL = layer ? IM.mix(pal[0], pal[1], 0.35) : IM.mix(pal[1], pal[2], 0.25);
        for (i = 0; i < st.city.length; i++) {
          var b = st.city[i]; if (b.far !== !layer) continue;
          x = ((b.x - off) % st.cityP + st.cityP) % st.cityP - bw * 0.25;
          if (x > bw || x + b.w < 0) continue;
          var bhh = layer ? b.h : Math.round(b.h * 1.3);
          g.fillStyle = colL; g.fillRect(Math.round(x), hy - bhh, b.w, bhh);
          if (layer) {
            for (var wy = hy - bhh + 2; wy < hy - 2; wy += 3) for (var wx = 1; wx < b.w - 1; wx += 2) {
              if (((b.win + wy * 7 + wx * 13) % 9) === 0) { g.fillStyle = ((b.win + wx) % 3) ? pal[4] : pal[3]; g.fillRect(Math.round(x) + wx, wy, 1, 1); }
            }
          }
        }
      }
      /* horizon glow */
      for (i = 0; i < 6; i++) { g.fillStyle = IM.rgba(pal[2], 0.35 - i * 0.055 + st.archFlash * 0.05); g.fillRect(0, hy - 1 - i, bw, 1); }
      /* project segment edges */
      var P = st.proj || (st.proj = []);
      var xacc = 0, dx = -st.curve[base % NTRACK] * frac * 26, camX = Math.sin(f.t * 0.35) * 260;
      var D = 1 / st.fov;
      for (n = 0; n <= NDRAW; n++) {
        var z = (n + 1 - frac) * SEG, p = D / z;
        var pr = P[n] || (P[n] = {});
        pr.X = bw / 2 + (xacc - camX) * p * st.sx;
        pr.W = ROADW * p * st.sx;
        pr.Y = hy + CAMH * p * st.sy;
        pr.p = p; pr.idx = (base + n) % NTRACK;
        xacc += dx; dx += st.curve[(base + n) % NTRACK] * 26 * (0.6 + f.mid * 0.6);
      }
      /* bucket traffic by segment */
      var carsAt = {};
      for (i = 0; i < st.cars.length; i++) {
        var car = st.cars[i]; car.z += speed * 0.55 * dt;
        var rel = car.z - st.pos;
        if (rel < 150) { car.z = st.pos + 9000 + st.rng() * 3000; car.lane = st.rng.pick([-0.55, 0, 0.55]); rel = car.z - st.pos; }
        var sn = Math.floor(rel / SEG + frac) - 1;
        if (sn >= 0 && sn < NDRAW) (carsAt[sn] || (carsAt[sn] = [])).push(car);
      }
      /* ground + road, far to near, scanlines */
      var gA = pal[0], gB = IM.mix(pal[0], pal[1], 0.45), roadA = IM.mix(pal[0], '#2a2a3a', 0.55), roadB = IM.mix(pal[0], '#34344a', 0.6);
      var rumA = pal[2], rumB = IM.mix(pal[3], '#ffffff', 0.25), lane = IM.mix('#ffffff', pal[3], 0.3), grid = IM.rgba(pal[2], 0.55), gridV = IM.rgba(pal[3], 0.35);
      for (n = NDRAW - 1; n >= 0; n--) {
        var near = P[n], far = P[n + 1], idx = near.idx;
        var y0 = Math.max(hy, Math.ceil(far.Y)), y1 = Math.min(bh - 1, Math.floor(near.Y));
        for (y = y0; y <= y1; y++) {
          var tt = (near.Y - far.Y) > 0.001 ? (y - far.Y) / (near.Y - far.Y) : 0;
          var X = far.X + (near.X - far.X) * tt, W = far.W + (near.W - far.W) * tt;
          g.fillStyle = (idx >> 1) % 2 ? gA : gB; g.fillRect(0, y, bw, 1);
          /* perspective grid lines on the ground */
          g.fillStyle = gridV;
          for (var k = 2; k <= 9; k++) { var gx = W * 1.6 * k * 0.5; g.fillRect(Math.round(X + gx + W * 0.4), y, 1, 1); g.fillRect(Math.round(X - gx - W * 0.4), y, 1, 1); }
          g.fillStyle = idx % 2 ? rumA : rumB; g.fillRect(Math.round(X - W * 1.12), y, Math.round(W * 2.24) + 1, 1);
          g.fillStyle = idx % 2 ? roadA : roadB; g.fillRect(Math.round(X - W), y, Math.round(W * 2) + 1, 1);
          if (idx % 4 < 2) { g.fillStyle = lane; var lw = Math.max(1, Math.round(W * 0.035)); g.fillRect(Math.round(X - W * 0.33 - lw / 2), y, lw, 1); g.fillRect(Math.round(X + W * 0.33 - lw / 2), y, lw, 1); }
        }
        if (idx % 3 === 0 && y1 >= y0) { g.fillStyle = grid; g.fillRect(0, y1, Math.max(0, Math.round(near.X - near.W * 1.12)), 1); g.fillRect(Math.round(near.X + near.W * 1.12), y1, bw, 1); }
        /* roadside sprites at this segment's near edge */
        var pp = near.p, sxx = st.sx, syy = st.sy, Yn = near.Y;
        if (Yn < hy + 1) continue;
        if (idx % 3 === 0) {
          var ph = Math.max(1, 700 * pp * syy), pw = Math.max(1, Math.round(50 * pp * sxx));
          for (var sd = -1; sd <= 1; sd += 2) {
            var pxp = Math.round(near.X + sd * near.W * 1.35);
            g.fillStyle = IM.shade(pal[1], -0.3); g.fillRect(pxp, Math.round(Yn - ph), pw, Math.round(ph));
            g.fillStyle = (idx >> 1) % 2 ? pal[2] : pal[3]; g.fillRect(pxp, Math.round(Yn - ph), pw, Math.max(1, Math.round(ph * 0.25)));
            if (n < 14) { g.globalAlpha = 0.35; IM.drawSprite(g, (idx >> 1) % 2 ? pal[2] : pal[3], pxp + pw / 2, Yn - ph, Math.max(2, ph * 0.3)); g.globalAlpha = 1; }
          }
        }
        if (idx % 16 === 0 && n >= 4) {
          var ah = 1300 * pp * syy, at = Math.max(1, Math.round(45 * pp * sxx)), al = Math.round(near.X - near.W * 1.2), ar = Math.round(near.X + near.W * 1.2);
          g.fillStyle = IM.mix(pal[3], '#ffffff', st.archFlash * 0.45);
          g.fillRect(al, Math.round(Yn - ah), at, Math.round(ah)); g.fillRect(ar - at, Math.round(Yn - ah), at, Math.round(ah));
          g.fillRect(al, Math.round(Yn - ah), ar - al, at);
          g.fillStyle = IM.mix(pal[2], '#ffffff', st.archFlash * 0.6);
          g.fillRect(al, Math.round(Yn - ah) + at, ar - al, Math.max(1, Math.round(at * 0.5)));
        }
        if (idx % 24 === 8 && n >= 3) {
          var sdb = (idx % 48 === 8) ? -1 : 1, bwd = 1000 * pp * sxx, bht = 560 * pp * syy, bpost = 380 * pp * syy;
          var bxl = Math.round(near.X + sdb * near.W * 2.1 - bwd / 2), byt = Math.round(Yn - bpost - bht);
          if (bwd > 3) {
            g.fillStyle = IM.shade(pal[1], -0.4); g.fillRect(Math.round(bxl + bwd / 2) - 1, Math.round(Yn - bpost), Math.max(1, Math.round(bwd * 0.06)), Math.round(bpost));
            g.fillStyle = pal[2]; g.fillRect(bxl - 1, byt - 1, Math.round(bwd) + 2, Math.round(bht) + 2);
            g.fillStyle = IM.mix(pal[1], pal[0], 0.3); g.fillRect(bxl, byt, Math.round(bwd), Math.round(bht));
            g.fillStyle = pal[4]; pcirc(g, bxl + bwd * 0.3, byt + bht * 0.5, Math.max(1, Math.round(bht * 0.28)));
            g.fillStyle = pal[3];
            for (var sl = 0; sl < 3; sl++) g.fillRect(Math.round(bxl + bwd * 0.55), Math.round(byt + bht * (0.25 + sl * 0.2)), Math.round(bwd * (0.35 - sl * 0.08)), Math.max(1, Math.round(bht * 0.08)));
          }
        }
        /* traffic */
        var cl = carsAt[n];
        if (cl && n >= 2) for (i = 0; i < cl.length; i++) {
          var cr = cl[i], cwd = 520 * pp * sxx, cht = cwd * 0.5;
          if (cwd < 2) continue;
          var ccx = near.X + cr.lane * near.W;
          var cxl = Math.round(ccx - cwd / 2), cyt = Math.round(Yn - cht);
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cxl, Math.round(Yn) - 1, Math.round(cwd), 1);
          g.fillStyle = IM.shade(cr.col, -0.45); g.fillRect(cxl, cyt, Math.round(cwd), Math.round(cht));
          g.fillStyle = cr.col; g.fillRect(cxl, cyt, Math.round(cwd), Math.max(1, Math.round(cht * 0.45)));
          g.fillStyle = '#ff2a4a';
          var tl = Math.max(1, Math.round(cwd * 0.18));
          g.fillRect(cxl + 1, Math.round(cyt + cht * 0.55), tl, Math.max(1, Math.round(cht * 0.18)));
          g.fillRect(cxl + Math.round(cwd) - 1 - tl, Math.round(cyt + cht * 0.55), tl, Math.max(1, Math.round(cht * 0.18)));
        }
      }
      /* speed streaks */
      var sAmt = IM.clamp(Math.max(f.high - 0.35, 0) * 1.5 + st.nitro * 0.8, 0, 1);
      if (sAmt > 0.02) {
        g.fillStyle = IM.rgba('#ffffff', 0.55 * sAmt);
        var vx = bw / 2, vy = hy, maxR = Math.max(bw, bh);
        var nS = f.lowTier ? 40 : 70;
        for (i = 0; i < nS; i++) {
          var s = st.streaks[i]; s.d += dt * s.s * (1.2 + f.bass);
          if (s.d > 1) { s.d -= 1; s.a = st.rng() * TAU; }
          var r0 = maxR * 0.25 + s.d * s.d * maxR * 0.8, ca = Math.cos(s.a), sa = Math.sin(s.a);
          if (sa < -0.2) continue;
          for (var q = 0; q < 4; q++) g.fillRect(Math.round(vx + ca * (r0 + q * 2)), Math.round(vy + sa * (r0 + q * 2) * 0.6), 1, 1);
        }
      }
      /* player car (wedge from behind) */
      var cw = Math.round(Math.min(bw * 0.36, 64)), chh = Math.round(cw * 0.42);
      var ccx2 = Math.round(bw / 2 - st.steer * 3), cby = bh - Math.round(bh * 0.05) - 2, cty = cby - chh;
      var bob = (Math.floor(f.t * 20) % 2) && f.bass > 0.6 ? 1 : 0; cty += bob; cby += bob;
      var cl2 = ccx2 - (cw >> 1);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(cl2 - 2, cby, cw + 4, 3);
      /* tyres */
      g.fillStyle = '#0a0a10'; g.fillRect(cl2, cby - 6, 6, 7); g.fillRect(cl2 + cw - 6, cby - 6, 6, 7);
      /* lower body */
      var body = IM.mix(pal[2], '#ffffff', 0.05), bodyD = IM.shade(pal[2], -0.45), bodyL = IM.mix(pal[2], '#ffffff', 0.4);
      g.fillStyle = bodyD; g.fillRect(cl2 + 1, cty + Math.round(chh * 0.45), cw - 2, Math.round(chh * 0.55) - 2);
      /* wedge cabin */
      g.fillStyle = body;
      g.beginPath(); g.moveTo(cl2 + 1, cty + chh * 0.5); g.lineTo(cl2 + cw * 0.22, cty + 1); g.lineTo(cl2 + cw * 0.78, cty + 1); g.lineTo(cl2 + cw - 1, cty + chh * 0.5); g.closePath(); g.fill();
      g.fillStyle = IM.mix('#10102a', pal[3], 0.25);
      g.beginPath(); g.moveTo(cl2 + cw * 0.18, cty + chh * 0.42); g.lineTo(cl2 + cw * 0.28, cty + 3); g.lineTo(cl2 + cw * 0.72, cty + 3); g.lineTo(cl2 + cw * 0.82, cty + chh * 0.42); g.closePath(); g.fill();
      g.fillStyle = IM.rgba('#ffffff', 0.35); g.fillRect(Math.round(cl2 + cw * 0.3), cty + 4, Math.round(cw * 0.12), 1);
      g.fillStyle = bodyL; g.fillRect(Math.round(cl2 + cw * 0.22), cty + 1, Math.round(cw * 0.56), 1);
      /* spoiler */
      g.fillStyle = bodyD; g.fillRect(cl2 - 1, cty + Math.round(chh * 0.36), cw + 2, 2);
      /* tail-light strip */
      var tly = cty + Math.round(chh * 0.56);
      g.fillStyle = '#5a0a1a'; g.fillRect(cl2 + 2, tly, cw - 4, 3);
      g.fillStyle = IM.mix('#ff2a4a', '#ffffff', st.flare * 0.5);
      g.fillRect(cl2 + 2, tly, Math.round(cw * 0.25), 3); g.fillRect(cl2 + cw - 2 - Math.round(cw * 0.25), tly, Math.round(cw * 0.25), 3);
      g.fillStyle = IM.rgba('#ff4060', 0.6); g.fillRect(cl2 + 2 + Math.round(cw * 0.25), tly + 1, cw - 4 - Math.round(cw * 0.5), 1);
      /* plate (blank) */
      g.fillStyle = '#d8d8e0'; g.fillRect(ccx2 - 4, tly + 4, 8, 3);
      /* tail-light flare */
      g.globalCompositeOperation = 'lighter';
      var fr = 4 + st.flare * 10;
      IM.drawSprite(g, '#ff2a4a', cl2 + 2 + cw * 0.12, tly + 1, fr, 0.5 + st.flare * 0.5);
      IM.drawSprite(g, '#ff2a4a', cl2 + cw - 2 - cw * 0.12, tly + 1, fr, 0.5 + st.flare * 0.5);
      /* nitro flames */
      if (st.nitro > 0.05) {
        for (var fx = -1; fx <= 1; fx += 2) {
          var ex = Math.round(ccx2 + fx * cw * 0.3), fl = Math.round((3 + (Math.floor(f.t * 30 + fx) % 3) * 2) * st.nitro);
          g.fillStyle = IM.rgba(pal[3], 0.9); g.fillRect(ex - 1, cby - 3, 3, fl);
          g.fillStyle = '#ffffff'; g.fillRect(ex, cby - 3, 1, Math.max(1, fl - 2));
          IM.drawSprite(g, pal[3], ex, cby, 6 * st.nitro, 0.6);
        }
      }
      g.globalCompositeOperation = 'source-over';
      /* HUD */
      g.save(); g.translate(0, Math.round(g.canvas.height * 0.13)); /* keep HUD clear of the art tags */
      var kmh = Math.round(speed / 26);
      IM.pixelText(g, pad(kmh, 3), 5, 5, 2, 'rgba(0,0,0,0.5)');
      IM.pixelText(g, pad(kmh, 3), 4, 4, 2, pal[4]);
      hudText(g, 'KM/H', 4 + IM.pixelTextWidth('000', 2) + 3, 9, '#ffffff');
      var segsN = 10, lit = Math.round(IM.clamp(f.bass * 0.7 + st.nitro * 0.3, 0, 1) * segsN);
      for (i = 0; i < segsN; i++) { g.fillStyle = i < lit ? (i > 7 ? pal[2] : i > 4 ? pal[4] : pal[3]) : 'rgba(255,255,255,0.15)'; g.fillRect(4 + i * 3, 16, 2, 2); }
      if (st.nitro > 0.5 && Math.floor(f.t * 4) % 2) hudText(g, 'NITRO', bw - IM.pixelTextWidth('NITRO', 1) - 4, 4, pal[3]);
      g.restore();
      blit(ctx, st, f.w, f.h);
    }
  });

  /* =====================================================================
     BRICKS — self-playing brick breaker
     ===================================================================== */
  var INF_ROWS = ['.##..##.', '#..##..#', '#..##..#', '#..##..#', '.##..##.'];
  function bricksLayout(st, w, h) {
    makeBuf(st, w, h, 120);
    var bw = st.bw, bh = st.bh;
    st.cols = 8; st.rows = 10;
    st.bwid = Math.floor((bw - 6) / st.cols); st.bht = bh > bw * 1.3 ? 6 : 5;
    st.ox = Math.floor((bw - st.bwid * st.cols) / 2); st.oy = 14;
    st.padY = bh - (bh > bw * 1.3 ? 18 : 10);
    st.padW = Math.round(bw * 0.18);
  }
  function bricksNewLevel(st) {
    var kind = st.rng.pick(['full', 'checker', 'diamond', 'inf']);
    st.level = (st.level || 0) + 1;
    st.bricks = [];
    for (var r = 0; r < st.rows; r++) for (var c = 0; c < st.cols; c++) {
      var on = true;
      if (kind === 'checker') on = (r + c) % 2 === 0;
      else if (kind === 'diamond') on = Math.abs(c - 3.5) + Math.abs(r - 4.5) <= 5;
      else if (kind === 'inf') on = r >= 2 && r <= 6 && INF_ROWS[r - 2].charAt(c) === '#';
      if (on) st.bricks.push({ r: r, c: c, hp: r < 2 && kind !== 'inf' ? 2 : 1, hit: 0 });
    }
    st.kind = kind;
  }
  function bricksBall(st, x, y, a) {
    return { x: x, y: y, vx: Math.cos(a), vy: Math.sin(a), trail: [] };
  }
  IM.defineScene({
    id: 'bricks', kind: 'game',
    init: function (w, h, rng, pal, song) {
      var st = { rng: rng, pal: pal, song: song, parts: [], score: 0, pop: 0, lives: 3 };
      bricksLayout(st, w, h);
      bricksNewLevel(st);
      st.padX = st.bw / 2;
      st.spd = 70 + (song && song.bpm ? song.bpm : 110) * 0.45;
      st.balls = [bricksBall(st, st.bw / 2, st.padY - 6, -Math.PI / 2 + 0.5)];
      st.rowCols = [];
      var cols = [pal[2], pal[4], pal[3], IM.mix(pal[2], pal[4], 0.5), IM.mix(pal[3], pal[4], 0.5)];
      for (var r = 0; r < 10; r++) st.rowCols.push(cols[r % cols.length]);
      return st;
    },
    resize: function (st, w, h) { bricksLayout(st, w, h); st.padX = st.bw / 2; for (var i = 0; i < st.balls.length; i++) { st.balls[i].x = st.bw / 2; st.balls[i].y = st.padY - 8; st.balls[i].trail = []; } },
    draw: function (ctx, st, f) {
      var g = st.g, bw = st.bw, bh = st.bh, dt = clampDt(f), pal = st.pal, i, j, b, br;
      if (ev(f, 'kick')) st.pop = 1;
      st.pop *= Math.exp(-dt / 0.1);
      /* background: grid + frame */
      g.fillStyle = pal[0]; g.fillRect(0, 0, bw, bh);
      g.fillStyle = IM.rgba(pal[1], 0.55);
      for (var gx = 0; gx < bw; gx += 8) g.fillRect(gx, 0, 1, bh);
      for (var gy = (Math.floor(f.t * 6) % 8); gy < bh; gy += 8) g.fillRect(0, gy, bw, 1);
      g.globalAlpha = 0.5 + f.bass * 0.5; IM.drawSprite(g, pal[1], bw / 2, st.oy + st.rows * st.bht * 0.6, bw * 0.7); g.globalAlpha = 1;
      g.fillStyle = IM.mix(pal[1], '#ffffff', 0.15); g.fillRect(0, 10, 2, bh - 10); g.fillRect(bw - 2, 10, 2, bh - 10); g.fillRect(0, 10, bw, 2);
      g.fillStyle = pal[2]; for (i = 14; i < bh; i += 12) { g.fillRect(0, i, 2, 2); g.fillRect(bw - 2, i, 2, 2); }
      /* chorus → 3 balls */
      if (f.chorus && st.balls.length < 3) {
        var src = st.balls[0];
        while (st.balls.length < 3) st.balls.push(bricksBall(st, src.x, src.y, -Math.PI / 2 + (st.balls.length - 1.5) * 0.9));
      }
      /* bricks */
      var glow = f.bass;
      var pop = Math.round(st.pop * 1.2);
      for (i = 0; i < st.bricks.length; i++) {
        br = st.bricks[i];
        var x = st.ox + br.c * st.bwid, y = st.oy + br.r * (st.bht + 1), w = st.bwid - 1, h = st.bht;
        x -= pop; y -= pop > 0 ? 0 : 0; w += pop * 2;
        var col = st.rowCols[br.r];
        if (br.hp > 1) col = IM.shade(col, -0.25);
        br.hit *= Math.exp(-dt / 0.08);
        if (br.hit > 0.3) col = '#ffffff';
        g.fillStyle = IM.shade(col, -0.45);
        g.fillRect(x + 1, y + 1, w - 2, h); g.fillRect(x, y + 2, w, h - 2);
        g.fillStyle = col;
        g.fillRect(x + 1, y, w - 2, h - 1); g.fillRect(x, y + 1, w, h - 3);
        g.fillStyle = IM.mix(col, '#ffffff', 0.35 + glow * 0.4);
        g.fillRect(x + 1, y, w - 2, 1);
        if (br.hp > 1) { g.fillStyle = IM.rgba('#ffffff', 0.5); g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(x + w - 3, y + 2, 1, 1); }
      }
      /* balls */
      var trailLen = Math.round(6 + f.high * 18);
      var lowest = null;
      for (j = 0; j < st.balls.length; j++) { b = st.balls[j]; if (b.vy > 0 && (!lowest || b.y > lowest.y)) lowest = b; }
      var target = lowest ? lowest.x + (lowest.vx * (st.padY - lowest.y) / Math.max(0.2, lowest.vy)) * 0.4 : bw / 2 + Math.sin(f.t) * 10;
      target = IM.clamp(target, st.padW / 2 + 2, bw - st.padW / 2 - 2);
      var mv = (target - st.padX) * IM.approach(dt, 0.09);
      var maxMv = 260 * dt; st.padX += IM.clamp(mv, -maxMv, maxMv);
      for (j = st.balls.length - 1; j >= 0; j--) {
        b = st.balls[j];
        var steps = 4, sdt = dt / steps, spd = st.spd * (1 + f.energy * 0.15);
        for (var s = 0; s < steps; s++) {
          b.x += b.vx * spd * sdt; b.y += b.vy * spd * sdt;
          if (b.x < 3) { b.x = 3; b.vx = Math.abs(b.vx); }
          if (b.x > bw - 4) { b.x = bw - 4; b.vx = -Math.abs(b.vx); }
          if (b.y < 13) { b.y = 13; b.vy = Math.abs(b.vy); }
          if (b.vy > 0 && b.y >= st.padY - 2 && b.y < st.padY + 3) {
            var off = IM.clamp((b.x - st.padX) / (st.padW / 2), -1, 1);
            var ang = -Math.PI / 2 + off * 1.0 + (st.rng() - 0.5) * 0.15;
            b.vx = Math.cos(ang); b.vy = Math.sin(ang); b.y = st.padY - 2;
            for (i = 0; i < 3; i++) addP(st.parts, 160, b.x, st.padY, (i - 1) * 20, -15, 0.25, pal[3], 60);
            if (!f.chorus && st.balls.length > 1) { st.balls.splice(j, 1); break; }
          }
          if (b.y > bh + 4) { b.x = st.padX; b.y = st.padY - 6; b.vx = 0.5; b.vy = -0.86; }
          /* brick collision */
          var cc = Math.floor((b.x - st.ox) / st.bwid), rr = Math.floor((b.y - st.oy) / (st.bht + 1));
          if (cc >= 0 && cc < st.cols && rr >= 0 && rr < st.rows) {
            for (i = 0; i < st.bricks.length; i++) {
              br = st.bricks[i];
              if (br.c !== cc || br.r !== rr) continue;
              var bx0 = st.ox + cc * st.bwid, by0 = st.oy + rr * (st.bht + 1);
              var dxl = Math.min(b.x - bx0, bx0 + st.bwid - b.x), dyl = Math.min(b.y - by0, by0 + st.bht - b.y);
              if (dxl < dyl) b.vx = -b.vx; else b.vy = -b.vy;
              b.x += b.vx * 1.5; b.y += b.vy * 1.5;
              br.hp--; br.hit = 1;
              if (br.hp <= 0) {
                st.bricks.splice(i, 1); st.score += 50;
                var colr = st.rowCols[br.r];
                var nsh = f.lowTier ? 5 : 9;
                for (var q = 0; q < nsh; q++) addP(st.parts, f.lowTier ? 96 : 160, bx0 + st.rng() * st.bwid, by0 + st.rng() * st.bht, (st.rng() - 0.5) * 70, -st.rng() * 40, 0.5 + st.rng() * 0.5, q % 3 ? colr : '#ffffff', 140, q % 4 === 0 ? 2 : 1);
              } else st.score += 10;
              break;
            }
          }
        }
        if (!st.balls[j] || st.balls[j] !== b) continue;
        b.trail.push(b.x, b.y);
        while (b.trail.length > trailLen * 2) b.trail.splice(0, 2);
      }
      if (st.bricks.length === 0) bricksNewLevel(st);
      /* trails + balls */
      for (j = 0; j < st.balls.length; j++) {
        b = st.balls[j];
        var tn = b.trail.length / 2;
        for (i = 0; i < tn; i++) {
          g.globalAlpha = (i / tn) * 0.6; g.fillStyle = i > tn - 4 ? '#ffffff' : pal[3];
          g.fillRect(Math.round(b.trail[i * 2]) - (i > tn * 0.6 ? 1 : 0), Math.round(b.trail[i * 2 + 1]) - (i > tn * 0.6 ? 1 : 0), i > tn * 0.6 ? 2 : 1, i > tn * 0.6 ? 2 : 1);
        }
        g.globalAlpha = 0.4; IM.drawSprite(g, pal[3], b.x, b.y, 6); g.globalAlpha = 1;
        g.fillStyle = '#ffffff'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3);
        g.fillStyle = pal[4]; g.fillRect(Math.round(b.x) + 1, Math.round(b.y) + 1, 1, 1);
      }
      stepP(g, st.parts, dt);
      /* paddle */
      var plx = Math.round(st.padX - st.padW / 2), py = st.padY;
      g.fillStyle = IM.shade(pal[2], -0.4); g.fillRect(plx, py + 1, st.padW, 3);
      g.fillStyle = pal[2]; g.fillRect(plx + 1, py, st.padW - 2, 3);
      g.fillStyle = '#ffffff'; g.fillRect(plx + 2, py, st.padW - 4, 1);
      g.fillStyle = pal[4]; g.fillRect(plx, py + 1, 2, 2); g.fillRect(plx + st.padW - 2, py + 1, 2, 2);
      /* HUD */
      g.save(); g.translate(0, Math.round(g.canvas.height * 0.13)); /* keep HUD clear of the art tags */
      hudText(g, pad(st.score, 6), 3, 3);
      var lv = 'LV ' + st.level; hudText(g, lv, bw - IM.pixelTextWidth(lv, 1) - 3, 3, pal[4]);
      for (i = 0; i < st.lives; i++) IM.pixelText(g, '♥', Math.round(bw / 2) - 6 + i * 5, 3, 1, pal[2]);
      g.restore();
      blit(ctx, st, f.w, f.h);
    }
  });
})();
