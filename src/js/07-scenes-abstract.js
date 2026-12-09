/* 07-scenes-abstract — galaxy, flow, kaleido, blobs, radial, tunnel, ridges (PLAN 6.2) */
(function () {
  'use strict';
  var IM = window.IM;
  var TAU = Math.PI * 2;

  function sized(st, f) { return st.gw === f.w && st.gh === f.h; }
  function countFor(n, f) { return f.lowTier ? Math.floor(n * 0.6) : n; }
  function resetCtx(ctx) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  function radialBg(ctx, w, h, inner, outer, cx, cy) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.6);
    g.addColorStop(0, inner); g.addColorStop(1, outer); return g;
  }

  /* ============================== GALAXY ============================== */
  IM.defineScene({
    id: 'galaxy', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var st = { pal: pal, rot: rng() * TAU, buckets: [[], [], [], []], bg: [], clouds: [], rings: [], thrown: [], gw: 0, gh: 0 };
      st.cols = [IM.mix(pal[3], '#ffffff', 0.3), pal[2], pal[4], IM.mix(pal[2], pal[4], 0.5)];
      for (var i = 0; i < 900; i++) {
        var arm = i % 3, r = 0.03 + 0.97 * Math.pow(rng(), 1.5);
        var jit = rng.gauss() * 0.55 * (0.25 + r);
        var s = { arm: arm, r: r, lr: Math.log(r), base: arm * TAU / 3 + jit, size: 0.6 + Math.pow(rng(), 4) * 2.4, a: 0.35 + rng() * 0.65, i: i };
        var b = r < 0.18 ? 0 : (rng() < 0.45 ? 1 : (rng() < 0.6 ? 2 : 3));
        st.buckets[b].push(s);
      }
      for (var j = 0; j < 140; j++) st.bg.push({ x: rng(), y: rng(), s: 0.5 + rng() * 1.3, p: rng() * TAU });
      for (var k = 0; k < 14; k++) st.clouds.push({ arm: k % 3, r: 0.18 + rng() * 0.7, j: rng.gauss() * 0.3, c: rng.pick([pal[2], pal[4], pal[3]]), s: 0.12 + rng() * 0.16 });
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, cx = w / 2, cy = h / 2;
      if (!sized(st, f)) { st.gw = w; st.gh = h; st.bgGrad = radialBg(ctx, w, h, pal[1], pal[0], cx, cy); }
      ctx.fillStyle = st.bgGrad; ctx.fillRect(0, 0, w, h);
      // background star field (fills any aspect)
      ctx.fillStyle = pal[3];
      for (var b = 0; b < st.bg.length; b++) {
        var q = st.bg[b]; ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(f.t * 1.7 + q.p));
        ctx.fillRect(q.x * w, q.y * h, q.s, q.s);
      }
      st.rot += f.dt * (0.06 + 0.32 * f.mid);
      var twist = 2.3 + 0.9 * f.bass;
      var tall = h / w > 1.3;
      var rx = u * (tall ? 0.74 : 0.8), ry = rx * (tall ? 1.15 : 0.62);
      var tilt = tall ? 0.5 : -0.25;
      var ct = Math.cos(tilt), sn = Math.sin(tilt);
      // nebula clouds along arms
      ctx.globalCompositeOperation = 'lighter';
      for (var c = 0; c < st.clouds.length; c++) {
        var cl = st.clouds[c];
        var a0 = cl.arm * TAU / 3 + cl.j + twist * Math.log(cl.r) + st.rot * (1.2 - 0.6 * cl.r);
        var px = Math.cos(a0) * cl.r * rx, py = Math.sin(a0) * cl.r * ry;
        IM.drawSprite(ctx, cl.c, cx + px * ct - py * sn, cy + px * sn + py * ct, u * cl.s * (1 + 0.2 * f.bass), 0.16 + 0.1 * f.level);
      }
      ctx.globalCompositeOperation = 'source-over';
      var flashes = [];
      for (var bi = 0; bi < 4; bi++) {
        var list = st.buckets[bi]; ctx.fillStyle = st.cols[bi];
        var lim = f.lowTier ? Math.floor(list.length * 0.6) : list.length;
        for (var i = 0; i < lim; i++) {
          var s = list[i];
          var ang = s.base + twist * s.lr + st.rot * (1.25 - 0.65 * s.r);
          var x0 = Math.cos(ang) * s.r * rx, y0 = Math.sin(ang) * s.r * ry;
          var x = cx + x0 * ct - y0 * sn, y = cy + x0 * sn + y0 * ct;
          var sz = s.size * (0.85 + 0.3 * f.level);
          ctx.globalAlpha = s.a;
          ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          if (s.size > 2.2 || Math.random() < 0.08 * f.high * 0.25) flashes.push(x, y, s.size);
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (var fl = 0; fl < flashes.length; fl += 3) IM.drawSprite(ctx, '#ffffff', flashes[fl], flashes[fl + 1], flashes[fl + 2] * 2.6, 0.55);
      // core
      var coreR = u * (0.14 + 0.08 * f.bass);
      IM.drawSprite(ctx, pal[4], cx, cy, coreR * 2.2, 0.55);
      IM.drawSprite(ctx, pal[3], cx, cy, coreR * 1.2, 0.8);
      IM.drawSprite(ctx, '#ffffff', cx, cy, coreR * 0.55, 0.9);
      ctx.globalCompositeOperation = 'source-over';
      // kick: shock ring + thrown stars
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') {
        if (st.rings.length < 6) st.rings.push({ r: coreR * 0.6, a: 1 });
        for (var n = 0; n < 20; n++) {
          if (st.thrown.length > 120) st.thrown.shift();
          var aa = Math.random() * TAU, sp = u * (0.25 + Math.random() * 0.6);
          st.thrown.push({ x: cx, y: cy, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.8, l: 1 });
        }
      }
      ctx.lineWidth = 1.5;
      for (var ri = st.rings.length - 1; ri >= 0; ri--) {
        var rg = st.rings[ri]; rg.r += f.dt * u * 0.9; rg.a -= f.dt * 1.2;
        if (rg.a <= 0) { st.rings.splice(ri, 1); continue; }
        ctx.strokeStyle = IM.rgba(pal[3], rg.a * 0.6);
        ctx.beginPath(); ctx.ellipse(cx, cy, rg.r, rg.r * ry / rx, tilt, 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      for (var ti = st.thrown.length - 1; ti >= 0; ti--) {
        var p = st.thrown[ti]; p.x += p.vx * f.dt; p.y += p.vy * f.dt; p.l -= f.dt * 1.1;
        if (p.l <= 0) { st.thrown.splice(ti, 1); continue; }
        ctx.globalAlpha = p.l; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      resetCtx(ctx);
    }
  });

  /* ============================== FLOW ============================== */
  IM.defineScene({
    id: 'flow', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var N = 1400;
      var st = { pal: pal, N: N, x: new Float32Array(N), y: new Float32Array(N), age: new Float32Array(N), life: new Float32Array(N),
        phase: rng() * 100, zoff: rng() * 100, gw: 0, gh: 0, seg: [], cnt: new Int32Array(6) };
      st.cols = [pal[2], pal[3], pal[4], IM.mix(pal[2], pal[4], 0.5), IM.mix(pal[3], pal[2], 0.5), IM.mix(pal[4], pal[3], 0.5)];
      for (var b = 0; b < 6; b++) st.seg.push(new Float32Array(N * 4));
      for (var i = 0; i < N; i++) { st.x[i] = rng() * w; st.y[i] = rng() * h; st.life[i] = 2 + rng() * 5; st.age[i] = rng() * st.life[i]; }
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, i;
      if (!sized(st, f)) {
        if (st.gw) for (i = 0; i < st.N; i++) { st.x[i] = Math.random() * w; st.y[i] = Math.random() * h; }
        st.gw = w; st.gh = h;
        ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, w, h);
        st.glow = radialBg(ctx, w, h, IM.rgba(pal[1], 0.05), IM.rgba(pal[0], 0.0), w / 2, h / 2);
      }
      for (var e = 0; e < f.events.length; e++) {
        var ev = f.events[e];
        if (ev.type === 'kick') st.phase += 0.35;
        if (ev.type === 'section') st.zoff = Math.random() * 100;
      }
      ctx.fillStyle = IM.rgba(pal[0], 0.075); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = st.glow; ctx.fillRect(0, 0, w, h);
      var sc = 2.4 / u, drift = f.t * 0.04 * (0.5 + f.mid);
      var sp = (0.7 + 0.5 * f.energy) * (1 + 2 * f.bass) * (u / 300) * Math.min(3, f.dt * 60) * 1.3;
      var N = countFor(st.N, f), cnt = st.cnt;
      for (var b = 0; b < 6; b++) cnt[b] = 0;
      for (i = 0; i < N; i++) {
        var x = st.x[i], y = st.y[i];
        var X = x * sc + drift, Y = y * sc, E = 0.02;
        var n0 = psi(X, Y, st), gx = (psi(X + E, Y, st) - n0) / E, gy = (psi(X, Y + E, st) - n0) / E;
        var a = Math.atan2(-gx, gy);
        var nx = x + Math.cos(a) * sp, ny = y + Math.sin(a) * sp;
        st.age[i] += f.dt;
        if (nx < -2 || ny < -2 || nx > w + 2 || ny > h + 2 || st.age[i] > st.life[i]) {
          st.x[i] = Math.random() * w; st.y[i] = Math.random() * h; st.age[i] = 0; st.life[i] = 2 + Math.random() * 5; continue;
        }
        var hb = Math.floor(((a % TAU) + TAU) % TAU / TAU * 6) % 6;
        var arr = st.seg[hb], k = cnt[hb] * 4;
        arr[k] = x; arr[k + 1] = y; arr[k + 2] = nx; arr[k + 3] = ny; cnt[hb]++;
        st.x[i] = nx; st.y[i] = ny;
      }
      ctx.lineWidth = 0.8 + 1.5 * f.high; ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      for (b = 0; b < 6; b++) {
        var s = st.seg[b], c = cnt[b]; if (!c) continue;
        ctx.strokeStyle = st.cols[b]; ctx.beginPath();
        for (var j = 0; j < c; j++) { var q = j * 4; ctx.moveTo(s[q], s[q + 1]); ctx.lineTo(s[q + 2], s[q + 3]); }
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      resetCtx(ctx);
    }
  });

  function psi(X, Y, st) {
    var p = st.phase, z = st.zoff;
    var Xw = X + 0.7 * Math.sin(Y * 1.3 + z), Yw = Y + 0.7 * Math.sin(X * 1.1 + p * 0.5);
    return Math.sin(Xw * 1.2 + p) * Math.cos(Yw * 1.4 - z * 0.3) + 0.5 * Math.sin((Xw - Yw) * 0.9 + p * 0.7);
  }

  /* ============================== KALEIDO ============================== */
  function kShape(rng, pal, lite) {
    var cols = [pal[2], pal[3], pal[4], IM.mix(pal[2], pal[4], 0.5), IM.mix(pal[3], pal[2], 0.4)];
    return { type: rng.pick(['petal', 'petal', 'arc', 'tri', 'dot', 'diamond']), rr: 0.06 + rng() * 0.92, ang: rng.range(-0.45, 0.45),
      size: (lite ? 0.03 : 0.04) + rng() * 0.12, col: rng.pick(cols), rot: rng() * TAU, spin: rng.range(-1.5, 1.5), fill: rng.chance(0.65), born: 1 };
  }
  IM.defineScene({
    id: 'kaleido', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var st = { pal: pal, rng: rng, n: rng.pick([10, 12, 14]), shapes: [], rot: 0, rotT: 0, lastBeat: -1, rings: [], sparks: [], gw: 0, gh: 0, inner: 0 };
      for (var i = 0; i < 24; i++) st.shapes.push(kShape(rng, pal));
      for (var k = 0; k < 60; k++) st.sparks.push({ a: rng() * TAU, r: rng(), p: rng() * TAU });
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, pal = st.pal, cx = w / 2, cy = h / 2, i;
      var R = Math.hypot(w, h) * 0.5 + 2, a = TAU / st.n;
      var k = Math.min(2, f.dpr || 1);
      if (!sized(st, f)) {
        st.gw = w; st.gh = h;
        st.S = R; st.H = Math.ceil(2 * R * Math.sin(a / 2 + 0.02)) + 4;
        st.wedge = IM.makeCanvas(Math.ceil(R * k) + 2, Math.ceil(st.H * k));
        st.wctx = st.wedge.getContext('2d');
        st.bgGrad = radialBg(ctx, w, h, pal[1], pal[0], cx, cy);
        st.wGrad = st.wctx.createRadialGradient(0, st.H / 2, 0, 0, st.H / 2, R);
        st.wGrad.addColorStop(0, IM.rgba(pal[1], 1)); st.wGrad.addColorStop(0.5, IM.rgba(IM.mix(pal[1], pal[0], 0.5), 1)); st.wGrad.addColorStop(1, IM.rgba(pal[0], 1));
      }
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') {
        var idx = Math.floor(Math.random() * st.shapes.length);
        st.shapes[idx] = kShape(st.rng, pal, true); st.shapes[idx].born = 0;
        if (st.rings.length < 6) st.rings.push({ r: 0.05, a: 1 });
      }
      if (f.beat !== st.lastBeat) { st.lastBeat = f.beat; st.rotT += a / 4; }
      st.rot += (st.rotT - st.rot) * IM.approach(f.dt, 0.12);
      st.inner += f.dt * (0.2 + 1.4 * f.mid);
      // ---- draw wedge
      var g = st.wctx, S = st.S, H = st.H, H2 = H / 2;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, S + 2, H);
      g.save();
      g.beginPath(); g.moveTo(0, H2); g.arc(0, H2, S, -a / 2 - 0.012, a / 2 + 0.012); g.closePath(); g.clip();
      g.fillStyle = st.wGrad; g.fillRect(0, 0, S + 2, H);
      // concentric bands
      g.lineWidth = 1;
      for (var b = 1; b < 9; b++) { g.strokeStyle = IM.rgba(pal[3], 0.08 + (b % 3 === 0 ? 0.1 : 0)); g.beginPath(); g.arc(0, H2, S * b / 9, -a, a); g.stroke(); }
      for (i = 0; i < st.shapes.length; i++) {
        var sh = st.shapes[i];
        sh.born = Math.min(1, sh.born + f.dt * 3);
        var rr = sh.rr * S, ang = sh.ang * a + Math.sin(st.inner * 0.3 + i) * 0.05;
        var x = Math.cos(ang) * rr, y = H2 + Math.sin(ang) * rr;
        var sz = sh.size * S * (0.5 + 0.5 * IM.ease.outBack(sh.born)) * (sh.rr < 0.3 ? 0.7 : 1);
        g.save(); g.translate(x, y); g.rotate(sh.rot + st.inner * sh.spin);
        g.fillStyle = IM.rgba(sh.col, 0.85); g.strokeStyle = IM.rgba(sh.col, 0.95); g.lineWidth = Math.max(1, sz * 0.12);
        g.beginPath();
        if (sh.type === 'petal') { g.ellipse(0, 0, sz, sz * 0.38, 0, 0, TAU); }
        else if (sh.type === 'arc') { g.arc(0, 0, sz * 0.8, 0, Math.PI * 1.2); }
        else if (sh.type === 'tri') { g.moveTo(sz, 0); g.lineTo(-sz * 0.5, sz * 0.86); g.lineTo(-sz * 0.5, -sz * 0.86); g.closePath(); }
        else if (sh.type === 'diamond') { g.moveTo(sz, 0); g.lineTo(0, sz * 0.5); g.lineTo(-sz, 0); g.lineTo(0, -sz * 0.5); g.closePath(); }
        else { g.arc(0, 0, sz * 0.4, 0, TAU); }
        if (sh.type === 'arc' || !sh.fill) g.stroke(); else g.fill();
        if (sh.type === 'petal') { g.fillStyle = IM.rgba(pal[3], 0.5); g.beginPath(); g.ellipse(sz * 0.2, 0, sz * 0.35, sz * 0.12, 0, 0, TAU); g.fill(); }
        g.restore();
      }
      g.restore();
      // ---- stamp
      ctx.fillStyle = st.bgGrad; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(cx, cy);
      var pulse = 1 + 0.07 * f.bass; ctx.scale(pulse, pulse);
      for (i = 0; i < st.n; i++) {
        ctx.save(); ctx.rotate(i * a + st.rot);
        if (i % 2) ctx.scale(1, -1);
        ctx.drawImage(st.wedge, 0, -H2, st.wedge.width / k, st.wedge.height / k);
        ctx.restore();
      }
      ctx.restore();
      // centre jewel
      ctx.globalCompositeOperation = 'lighter';
      IM.drawSprite(ctx, pal[2], cx, cy, f.u * (0.16 + 0.08 * f.bass), 0.7);
      IM.drawSprite(ctx, pal[3], cx, cy, f.u * 0.06, 0.9);
      // sparkles
      ctx.fillStyle = '#ffffff';
      var ns = countFor(60, f);
      for (i = 0; i < ns; i++) {
        var sp = st.sparks[i], tw = 0.5 + 0.5 * Math.sin(f.t * 5 + sp.p);
        ctx.globalAlpha = tw * (0.2 + 0.8 * f.high);
        var sr = sp.r * R * 0.95, sa = sp.a + st.rot * 0.5;
        var px = cx + Math.cos(sa) * sr, py = cy + Math.sin(sa) * sr, z = 1 + tw * 1.5;
        ctx.fillRect(px - z / 2, py - z / 2, z, z);
      }
      ctx.globalCompositeOperation = 'source-over';
      // kick rings
      for (i = st.rings.length - 1; i >= 0; i--) {
        var rg = st.rings[i]; rg.r += f.dt * 0.9; rg.a -= f.dt * 1.4;
        if (rg.a <= 0) { st.rings.splice(i, 1); continue; }
        ctx.globalAlpha = rg.a * 0.7; ctx.strokeStyle = pal[3]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, rg.r * R, 0, TAU); ctx.stroke();
      }
      resetCtx(ctx);
    }
  });

  /* ============================== BLOBS ============================== */
  IM.defineScene({
    id: 'blobs', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var st = { pal: pal, blobs: [], bubbles: [], ripples: [], tt: rng() * 50, gw: 0, gh: 0, sq: 0 };
      var cols = [pal[2], pal[3], pal[4], IM.mix(pal[2], pal[4], 0.5), IM.mix(pal[2], pal[3], 0.5), pal[2], pal[4], IM.mix(pal[3], pal[4], 0.5), pal[2]];
      for (var i = 0; i < 12; i++) {
        var dark = i >= 9;
        st.blobs.push({ dark: dark, col: dark ? pal[0] : IM.mix(cols[i], pal[0], 0.2), fx: rng.range(0.13, 0.37), fy: rng.range(0.11, 0.33), px: rng() * TAU, py: rng() * TAU,
          ax: rng.range(0.22, 0.4), ay: rng.range(0.25, 0.4), r: dark ? rng.range(0.16, 0.24) : rng.range(0.2, 0.34) });
      }
      for (var b = 0; b < 40; b++) st.bubbles.push({ x: rng(), y: rng(), r: 1.5 + rng() * 4, s: 0.3 + rng() * 0.7, p: rng() * TAU });
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, i;
      if (!sized(st, f)) {
        st.gw = w; st.gh = h;
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, pal[1]); g.addColorStop(1, pal[0]); st.bg = g;
      }
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
      st.tt += f.dt * (0.35 + 1.3 * f.mid);
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') {
        st.sq = 1;
        if (st.ripples.length < 6) { var bb = st.blobs[Math.floor(Math.random() * 9)]; st.ripples.push({ bi: st.blobs.indexOf(bb), r: 0, a: 1 }); }
      }
      st.sq *= Math.exp(-f.dt / 0.15);
      var sqx = 1 + 0.16 * st.sq, sqy = 1 - 0.12 * st.sq;
      var pos = [];
      for (i = 0; i < 12; i++) {
        var b = st.blobs[i];
        var x = w / 2 + Math.sin(st.tt * b.fx + b.px) * w * b.ax, y = h / 2 + Math.sin(st.tt * b.fy + b.py) * h * b.ay;
        pos.push(x, y);
        var r = u * b.r * (b.dark ? 1 : (1 + 0.35 * f.bass));
        if (b.dark) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6; }
        else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.34; }
        var spr = IM.sprite(b.col, 96, b.dark ? 0.35 : 0.7);
        ctx.drawImage(spr, x - r * sqx, y - r * sqy, 2 * r * sqx, 2 * r * sqy);
      }
      // glossy highlights on bright blobs
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < 9; i += 2) IM.drawSprite(ctx, '#ffffff', pos[i * 2] - u * 0.06, pos[i * 2 + 1] - u * 0.07, u * 0.05, 0.12);
      ctx.globalCompositeOperation = 'source-over';
      // ripple rings
      ctx.lineWidth = 1.5;
      for (i = st.ripples.length - 1; i >= 0; i--) {
        var rp = st.ripples[i]; rp.r += f.dt * u * 0.7; rp.a -= f.dt * 1.5;
        if (rp.a <= 0) { st.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = IM.rgba(pal[3], rp.a * 0.6);
        ctx.beginPath(); ctx.arc(pos[rp.bi * 2], pos[rp.bi * 2 + 1], u * 0.15 + rp.r, 0, TAU); ctx.stroke();
      }
      // rising bubbles
      var nb = countFor(40, f);
      for (i = 0; i < nb; i++) {
        var q = st.bubbles[i];
        q.y -= f.dt * q.s * (0.04 + 0.18 * f.high);
        if (q.y < -0.05) { q.y = 1.05; q.x = Math.random(); }
        var bx = q.x * w + Math.sin(f.t * 1.3 + q.p) * 6, by = q.y * h;
        ctx.strokeStyle = IM.rgba(pal[3], 0.35 + 0.3 * f.high); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(bx, by, q.r, 0, TAU); ctx.stroke();
        ctx.fillStyle = IM.rgba('#ffffff', 0.5); ctx.fillRect(bx - q.r * 0.4, by - q.r * 0.5, 1.4, 1.4);
      }
      resetCtx(ctx);
    }
  });

  /* ============================== RADIAL ============================== */
  IM.defineScene({
    id: 'radial', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var st = { pal: pal, vals: new Float32Array(32), rings: [], sparks: [], flash: 0, rot: rng() * TAU, gw: 0, gh: 0, dust: [] };
      for (var i = 0; i < 70; i++) st.dust.push({ x: rng(), y: rng(), s: 0.5 + rng() * 1.5, p: rng() * TAU });
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, cx = w / 2, cy = h / 2, i;
      var R0 = u * (0.2 + 0.035 * f.bass), L = u * 0.2;
      if (!sized(st, f)) {
        st.gw = w; st.gh = h;
        st.bg = radialBg(ctx, w, h, pal[1], pal[0], cx, cy);
        var g = ctx.createRadialGradient(cx, cy, u * 0.18, cx, cy, u * 0.47);
        g.addColorStop(0, pal[4]); g.addColorStop(0.45, pal[2]); g.addColorStop(1, pal[3]);
        st.barGrad = g;
        var d = ctx.createRadialGradient(cx, cy - u * 0.05, 0, cx, cy, u * 0.24);
        d.addColorStop(0, IM.mix(pal[1], pal[3], 0.15)); d.addColorStop(1, pal[0]);
        st.disc = d;
      }
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
      // dust (fills tall frames)
      ctx.fillStyle = pal[3];
      for (i = 0; i < st.dust.length; i++) {
        var q = st.dust[i]; ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(f.t + q.p));
        ctx.fillRect(q.x * w, q.y * h, q.s, q.s);
      }
      ctx.globalAlpha = 1;
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') {
        st.flash = 1; if (st.rings.length < 6) st.rings.push({ r: R0, a: 1 });
      }
      st.flash *= Math.exp(-f.dt / 0.15);
      st.rot += f.dt * (0.08 + 0.2 * f.mid);
      // outer dotted orbits
      for (var o = 0; o < 3; o++) {
        var orr = u * (0.44 + o * 0.12), nd = 48 + o * 16;
        ctx.fillStyle = IM.rgba(o === 1 ? pal[2] : pal[3], 0.35 - o * 0.08);
        for (i = 0; i < nd; i++) {
          var oa = i / nd * TAU + st.rot * (o % 2 ? -0.6 : 0.4);
          ctx.fillRect(cx + Math.cos(oa) * orr - 1, cy + Math.sin(oa) * orr - 1, 2, 2);
        }
      }
      // rings
      for (i = st.rings.length - 1; i >= 0; i--) {
        var rg = st.rings[i]; rg.r += f.dt * u * 0.8; rg.a -= f.dt * 1.3;
        if (rg.a <= 0) { st.rings.splice(i, 1); continue; }
        ctx.strokeStyle = IM.rgba(pal[2], rg.a * 0.8); ctx.lineWidth = 3 * rg.a;
        ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, TAU); ctx.stroke();
      }
      // bars
      var spec = f.spectrum;
      for (i = 0; i < 32; i++) {
        var bin = Math.min(63, Math.floor(Math.pow(i / 32, 1.3) * 56) + 1);
        var v = spec[bin] / 255;
        st.vals[i] += (v - st.vals[i]) * IM.approach(f.dt, v > st.vals[i] ? 0.03 : 0.12);
      }
      var bw = Math.max(1.5, TAU * R0 / 64 * 0.55);
      ctx.lineCap = 'round'; ctx.lineWidth = bw; ctx.strokeStyle = st.barGrad;
      ctx.beginPath();
      var tips = [];
      for (i = 0; i < 64; i++) {
        var vi = i < 32 ? st.vals[i] : st.vals[63 - i];
        var ang = i / 64 * TAU - Math.PI / 2 + st.rot * 0.25;
        var len = 3 + vi * L * (0.6 + 0.6 * f.energy);
        var ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.moveTo(cx + ca * (R0 + 4), cy + sa * (R0 + 4));
        ctx.lineTo(cx + ca * (R0 + 4 + len), cy + sa * (R0 + 4 + len));
        tips.push(ca, sa, R0 + 4 + len);
      }
      ctx.stroke();
      if (st.flash > 0.03) { ctx.globalAlpha = st.flash; ctx.strokeStyle = pal[2]; ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.lineCap = 'butt';
      // sparks
      if (Math.random() < f.high * 0.9 && st.sparks.length < countFor(60, f)) {
        var ti = Math.floor(Math.random() * 64) * 3;
        st.sparks.push({ x: cx + tips[ti] * tips[ti + 2], y: cy + tips[ti + 1] * tips[ti + 2], vx: tips[ti] * u * 0.4, vy: tips[ti + 1] * u * 0.4, l: 1 });
      }
      ctx.globalCompositeOperation = 'lighter';
      for (i = st.sparks.length - 1; i >= 0; i--) {
        var p = st.sparks[i]; p.x += p.vx * f.dt; p.y += p.vy * f.dt; p.l -= f.dt * 1.6;
        if (p.l <= 0) { st.sparks.splice(i, 1); continue; }
        IM.drawSprite(ctx, pal[4], p.x, p.y, 4, p.l);
      }
      ctx.globalCompositeOperation = 'source-over';
      // centre disc + waveform ring
      ctx.fillStyle = st.disc; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.fill();
      ctx.strokeStyle = IM.rgba(pal[3], 0.25); ctx.lineWidth = 1; ctx.stroke();
      var wr = R0 * 0.78, wv = f.wave;
      ctx.strokeStyle = pal[4]; ctx.lineWidth = 1.6; ctx.beginPath();
      for (i = 0; i <= 128; i++) {
        var wa = i / 128 * TAU, sv = (wv[(i * 2) % 256] - 128) / 128;
        var rr = wr + sv * R0 * 0.18;
        if (i === 0) ctx.moveTo(cx + Math.cos(wa) * rr, cy + Math.sin(wa) * rr); else ctx.lineTo(cx + Math.cos(wa) * rr, cy + Math.sin(wa) * rr);
      }
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      IM.drawSprite(ctx, pal[2], cx, cy, R0 * (0.7 + 0.4 * f.bass), 0.35 + 0.3 * f.kick);
      ctx.globalCompositeOperation = 'source-over';
      var iw = R0 * (0.95 + 0.15 * f.kick);
      ctx.lineWidth = Math.max(2, R0 * 0.09); ctx.strokeStyle = pal[3]; ctx.lineJoin = 'round';
      IM.infinityPath(ctx, cx, cy, iw, iw * 0.36); ctx.stroke();
      ctx.lineJoin = 'miter';
      resetCtx(ctx);
    }
  });

  /* ============================== TUNNEL ============================== */
  IM.defineScene({
    id: 'tunnel', kind: 'abstract',
    init: function (w, h, rng, pal) {
      var st = { pal: pal, sides: rng.int(3, 8), rings: [], streaks: [], spike: 0, twist: rng.range(1.2, 2.4) * rng.sign(), gw: 0, gh: 0, cyc: 0 };
      var SP = 0.06;
      for (var i = 0; i < 26; i++) st.rings.push({ d: 0.08 + i * SP, k: i, fill: 0 });
      st.span = 26 * SP;
      for (var j = 0; j < 80; j++) st.streaks.push({ a: rng() * TAU, d: 0.05 + rng() * st.span });
      st.cols = [pal[2], pal[3], pal[4]];
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, i;
      if (!sized(st, f)) { st.gw = w; st.gh = h; }
      ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, w, h);
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') {
        st.spike = 1;
        var best = null; for (i = 0; i < st.rings.length; i++) { var r0 = st.rings[i]; if (r0.d > 0.25 && (!best || r0.d < best.d)) best = r0; }
        if (best) best.fill = 1;
      }
      st.spike *= Math.exp(-f.dt / 0.18);
      var speed = 0.16 + 0.45 * f.bass + 0.9 * st.spike;
      var vpx = w / 2 + IM.noise1(f.t * 0.15) * w * 0.18, vpy = h / 2 + IM.noise1(f.t * 0.12 + 40) * h * 0.12;
      var K = u * 0.09;
      ctx.globalCompositeOperation = 'lighter';
      IM.drawSprite(ctx, pal[2], vpx, vpy, u * 0.45, 0.45);
      IM.drawSprite(ctx, pal[3], vpx, vpy, u * 0.12, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      if (f.chorus) st.cyc += f.dt * 2;
      // sort far -> near
      for (i = 0; i < st.rings.length; i++) { var r = st.rings[i]; r.d -= speed * f.dt; if (r.d < 0.04) { r.d += st.span; r.k += 26; } r.fill *= Math.exp(-f.dt / 0.25); }
      st.rings.sort(function (a, b) { return b.d - a.d; });
      for (i = 0; i < st.rings.length; i++) {
        var rg = st.rings[i], d = rg.d;
        var near = 1 - d / st.span;
        var cxr = vpx + (w / 2 - vpx) * near * near, cyr = vpy + (h / 2 - vpy) * near * near;
        var rad = K / d;
        var rot = d * st.twist * (1 + f.mid) + f.t * 0.25;
        var alpha = IM.clamp((st.span - d) / 0.5, 0, 1) * IM.clamp((d - 0.04) / 0.08, 0, 1);
        var ci = (rg.k + Math.floor(st.cyc)) % 3;
        ctx.beginPath();
        for (var s = 0; s <= st.sides; s++) {
          var a = rot + s / st.sides * TAU;
          var px = cxr + Math.cos(a) * rad, py = cyr + Math.sin(a) * rad;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if (rg.fill > 0.02) { ctx.globalAlpha = 0.25 * rg.fill * alpha; ctx.fillStyle = st.cols[ci]; ctx.fill(); }
        ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.sin(f.t * 30 + rg.k) * f.high);
        ctx.strokeStyle = st.cols[ci]; ctx.lineWidth = IM.clamp(u * 0.0045 / d, 0.6, 7);
        ctx.stroke();
      }
      // streaks
      ctx.strokeStyle = pal[3]; ctx.lineWidth = 1;
      var ns = countFor(80, f);
      ctx.beginPath();
      for (i = 0; i < ns; i++) {
        var q = st.streaks[i]; q.d -= speed * 1.4 * f.dt;
        if (q.d < 0.03) { q.d += st.span; q.a = Math.random() * TAU; }
        var r1 = u * 0.05 / q.d, r2 = r1 * (1.08 + speed * 0.3);
        var nr = 1 - q.d / st.span, qx = vpx + (w / 2 - vpx) * nr * nr, qy = vpy + (h / 2 - vpy) * nr * nr;
        var ca = Math.cos(q.a), sa = Math.sin(q.a);
        ctx.moveTo(qx + ca * r1, qy + sa * r1); ctx.lineTo(qx + ca * r2, qy + sa * r2);
      }
      ctx.globalAlpha = 0.6; ctx.stroke();
      resetCtx(ctx);
    }
  });

  /* ============================== RIDGES ============================== */
  IM.defineScene({
    id: 'ridges', kind: 'abstract',
    init: function (w, h, rng, pal, song) {
      var st = { pal: pal, rows: [], acc: 0, bpm: (song && song.bpm) || 100, motes: [], seed: rng() * 100, n: 0, gw: 0, gh: 0, accentNext: false };
      for (var i = 0; i < 28; i++) st.rows.push({ v: new Float32Array(64), acc: false });
      for (var m = 0; m < 50; m++) st.motes.push({ x: rng(), y: rng(), s: 0.6 + rng() * 1.6, v: 0.2 + rng() * 0.8, p: rng() * TAU });
      // pre-fill with gentle noise so the first frame is never flat
      for (var r = 0; r < 28; r++) fillRow(st, st.rows[r], null, 0.4, 0.2, r);
      return st;
    },
    draw: function (ctx, st, f) {
      var w = f.w, h = f.h, u = f.u, pal = st.pal, i, j;
      if (!sized(st, f)) {
        st.gw = w; st.gh = h;
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, pal[1]); g.addColorStop(0.55, IM.mix(pal[1], pal[0], 0.6)); g.addColorStop(1, pal[0]);
        st.bg = g;
      }
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
      for (var e = 0; e < f.events.length; e++) if (f.events[e].type === 'kick') st.accentNext = true;
      var interval = 15 / st.bpm;
      st.acc += f.dt;
      while (st.acc >= interval) {
        st.acc -= interval;
        var row = st.rows.shift();
        fillRow(st, row, f.spectrum, f.bass, f.high, ++st.n);
        row.acc = st.accentNext; st.accentNext = false;
        st.rows.push(row);
      }
      var frac = st.acc / interval;
      // moon glow
      ctx.globalCompositeOperation = 'lighter';
      IM.drawSprite(ctx, pal[2], w / 2, h * 0.13, u * (0.32 + 0.06 * f.bass), 0.35);
      IM.drawSprite(ctx, pal[3], w / 2, h * 0.13, u * 0.08, 0.6);
      ctx.globalCompositeOperation = 'source-over';
      // motes
      ctx.fillStyle = pal[3];
      var nm = countFor(50, f);
      for (i = 0; i < nm; i++) {
        var m = st.motes[i]; m.y -= f.dt * 0.01 * m.v; if (m.y < 0) m.y = 1;
        ctx.globalAlpha = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(f.t * 2 + m.p));
        ctx.fillRect(m.x * w + Math.sin(f.t * 0.5 + m.p) * 5, m.y * h, m.s, m.s);
      }
      ctx.globalAlpha = 1;
      var top = h * 0.24, bottom = h * 0.97, sp = (bottom - top) / 27;
      var amp = Math.min(sp * 7, u * 0.22) * (0.75 + 0.5 * f.bass);
      var x0 = w * 0.07, x1 = w * 0.93, dx = (x1 - x0) / 63;
      ctx.lineJoin = 'round';
      for (i = 0; i < 28; i++) {
        var rw = st.rows[i], y = bottom - (27 - i + frac) * sp;
        if (y < top - sp) continue;
        var age = (27 - i + frac) / 27;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(x0, y);
        for (j = 0; j < 64; j++) {
          var jt = f.high * 0.6 * (Math.random() - 0.5) * rw.v[j] * 3;
          ctx.lineTo(x0 + j * dx, y - rw.v[j] * amp + jt);
        }
        ctx.lineTo(w, y);
        // rows behind never dip below their own baseline, so filling down to this baseline hides them (low overdraw)
        ctx.lineTo(w, y + 1.5); ctx.lineTo(0, y + 1.5); ctx.closePath();
        ctx.fillStyle = st.bg; ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(x0, y);
        for (j = 0; j < 64; j++) ctx.lineTo(x0 + j * dx, y - rw.v[j] * amp);
        ctx.lineTo(w, y);
        ctx.globalAlpha = IM.clamp(1 - age * 0.75, 0.15, 1) * IM.clamp((y - top + sp) / sp, 0, 1);
        ctx.strokeStyle = rw.acc ? pal[2] : (i % 4 === 0 ? pal[4] : pal[3]);
        ctx.lineWidth = rw.acc ? 2.2 : 1.3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.lineJoin = 'miter';
      resetCtx(ctx);
    }
  });
  function fillRow(st, row, spec, bass, high, n) {
    for (var j = 0; j < 64; j++) {
      var x = j / 63, c = Math.abs(x - 0.5) * 2;
      var env = Math.exp(-Math.pow((x - 0.5) / 0.2, 2));
      var nz = 0.5 + 0.5 * IM.noise2(j * 0.35, n * 0.45 + st.seed);
      var sv = spec ? spec[Math.min(63, Math.floor(c * 40))] / 255 : 0.4;
      var v = env * (0.35 * nz + 0.65 * sv * (0.5 + 0.6 * bass) * (0.7 + 0.6 * nz)) + 0.03 * nz;
      row.v[j] = v;
    }
  }
})();
