/* 08c-scenes-genre — lofiroom, gridsun, mandala, rainpiano, stage, aurora (PLAN 6.5). All original art. */
(function () {
  'use strict';
  var IM = window.IM, TAU = Math.PI * 2;
  var GX = document.createElement('canvas').getContext('2d'); // gradient factory (gradients are context-independent)

  function lin(x0, y0, x1, y1, stops) {
    var g = GX.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rad(x, y, r0, r1, stops) {
    var g = GX.createRadialGradient(x, y, r0, x, y, r1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function base(w, h, rng, pal, song) {
    return { w: w, h: h, u: Math.min(w, h), seedStr: rng.seedStr, pal: pal, song: song || {} };
  }
  function reinit(def) {
    return function (st, w, h) {
      var n = def.init(w, h, IM.makeRng(st.seedStr), st.pal, st.song);
      for (var k in n) st[k] = n[k];
    };
  }
  function spr(ctx, color, x, y, r, a) { IM.drawSprite(ctx, color, x, y, r, a); }
  function sprE(ctx, color, x, y, rx, ry, a) {
    var s = IM.sprite(color, 64), ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * a; ctx.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = ga;
  }
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function done(ctx) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  function hasEv(f, type) { for (var i = 0; i < f.events.length; i++) if (f.events[i].type === type) return f.events[i]; return null; }

  /* =====================================================================
     LOFIROOM — cozy night room, window with rain, lamp, cat, vinyl
     ===================================================================== */
  var lofi = {
    id: 'lofiroom', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u;
      st.winX0 = w * 0.1; st.winX1 = w * 0.9; st.winY0 = h * 0.07;
      var winW = st.winX1 - st.winX0; st.winW = winW;
      st.winH = Math.min(h * 0.48, winW * 1.15); st.winY1 = st.winY0 + st.winH;
      st.sillH = u * 0.035;
      st.deskY = Math.max(st.winY1 + st.sillH + u * 0.18, h * 0.74);
      st.surfY = st.deskY + u * 0.055;
      st.wallG = lin(0, 0, 0, h, [[0, IM.mix(pal[1], pal[0], 0.25)], [1, IM.shade(pal[0], -0.25)]]);
      st.skyG = lin(0, st.winY0, 0, st.winY1, [[0, IM.shade(pal[0], -0.35)], [0.55, IM.mix(pal[1], pal[4], 0.3)], [1, IM.mix(pal[2], pal[1], 0.55)]]);
      st.deskG = lin(0, st.deskY, 0, h, [[0, IM.mix('#6b4630', pal[0], 0.15)], [0.12, IM.mix('#5a3a26', pal[0], 0.25)], [0.13, IM.mix('#3a2418', pal[0], 0.3)], [1, IM.mix('#24160f', pal[0], 0.4)]]);
      // skyline (2 layers)
      st.bld = [];
      for (var layer = 0; layer < 2; layer++) {
        var x = st.winX0 - rng.range(0, winW * 0.05);
        while (x < st.winX1) {
          var bw = winW * rng.range(0.07, 0.15), bh = st.winH * (layer ? rng.range(0.12, 0.38) : rng.range(0.25, 0.55));
          var b = { x: x, w: bw, h: bh, layer: layer, wins: [] };
          var cw = Math.max(2, u * 0.012), gap = cw * 1.9;
          for (var wy = st.winY1 - bh + gap; wy < st.winY1 - gap; wy += gap) for (var wx = x + gap * 0.6; wx < x + bw - cw; wx += gap)
            if (rng.chance(layer ? 0.3 : 0.18)) b.wins.push([wx, wy, rng.range(0.4, 1)]);
          st.bld.push(b); x += bw + (layer ? 0 : rng.range(0, winW * 0.03));
        }
      }
      st.moon = { x: st.winX0 + winW * rng.range(0.62, 0.8), y: st.winY0 + st.winH * 0.2, r: u * 0.055 };
      st.wstars = []; for (var i = 0; i < 18; i++) st.wstars.push([st.winX0 + rng() * winW, st.winY0 + rng() * st.winH * 0.45, rng()]);
      st.streaks = []; for (i = 0; i < 60; i++) st.streaks.push({ x: st.winX0 + rng() * winW, y: st.winY0 + rng() * st.winH, l: u * rng.range(0.02, 0.06), v: rng.range(0.6, 1.2) });
      st.drops = []; for (i = 0; i < 12; i++) st.drops.push({ x: st.winX0 + rng() * winW, y: st.winY0 + rng() * st.winH, v: rng.range(0.02, 0.08), r: u * rng.range(0.004, 0.009), p: rng() });
      st.steam = []; for (i = 0; i < 12; i++) st.steam.push({ a: i / 12, o: rng.range(-1, 1) });
      st.motes = []; for (i = 0; i < 40; i++) st.motes.push({ x: rng(), y: rng(), p: rng() * TAU, s: rng.range(0.4, 1) });
      st.bulbs = []; for (i = 0; i < 10; i++) st.bulbs.push({ s: (i + 0.5) / 10, c: [pal[2], pal[3], pal[4]][i % 3] });
      st.books = []; var bx = 0; for (i = 0; i < 9; i++) { var bw2 = u * rng.range(0.022, 0.04); st.books.push({ x: bx, w: bw2, h: u * rng.range(0.09, 0.14), c: IM.mix(rng.pick([pal[2], pal[3], pal[4], '#8c5a3c', '#5e7d6a']), pal[0], 0.35), lean: i === 6 ? 0.25 : 0 }); bx += bw2 + u * 0.004; }
      st.leaves = []; for (i = 0; i < 7; i++) st.leaves.push({ a: -Math.PI / 2 + (i - 3) * 0.33 + rng.range(-0.1, 0.1), l: u * rng.range(0.05, 0.085) });
      st.blink = 0; st.cone = 0;
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, x, y;
      if (hasEv(f, 'kick')) st.blink = 1;
      st.blink *= Math.exp(-f.dt / 0.15);
      ctx.fillStyle = st.wallG; ctx.fillRect(0, 0, w, h);
      // lamp glow on wall
      var lx = w * 0.13, bulbX = lx + u * 0.145, bulbY = st.surfY - u * 0.235;
      spr(ctx, p[3], bulbX, bulbY - u * 0.05, u * (0.55 + 0.12 * f.bass), 0.22 + 0.12 * f.bass);
      // ---- window
      ctx.save(); ctx.beginPath(); ctx.rect(st.winX0, st.winY0, st.winW, st.winH); ctx.clip();
      ctx.fillStyle = st.skyG; ctx.fillRect(st.winX0, st.winY0, st.winW, st.winH);
      for (i = 0; i < st.wstars.length; i++) { var s = st.wstars[i]; ctx.fillStyle = IM.rgba('#ffffff', 0.3 + 0.4 * Math.abs(Math.sin(t * 1.3 + s[2] * 9))); ctx.fillRect(s[0], s[1], 1.2, 1.2); }
      spr(ctx, p[4], st.moon.x, st.moon.y, st.moon.r * 3.2, 0.45);
      ell(ctx, st.moon.x, st.moon.y, st.moon.r, st.moon.r); ctx.fillStyle = IM.mix(p[3], '#ffffff', 0.55); ctx.fill();
      ell(ctx, st.moon.x - st.moon.r * 0.3, st.moon.y - st.moon.r * 0.15, st.moon.r * 0.22, st.moon.r * 0.22); ctx.fillStyle = IM.rgba(p[4], 0.35); ctx.fill();
      ell(ctx, st.moon.x + st.moon.r * 0.35, st.moon.y + st.moon.r * 0.3, st.moon.r * 0.14, st.moon.r * 0.14); ctx.fill();
      spr(ctx, p[2], st.winX0 + st.winW * 0.5, st.winY1, st.winW * 0.6, 0.35);
      for (i = 0; i < st.bld.length; i++) {
        var b = st.bld[i];
        ctx.fillStyle = b.layer ? IM.shade(IM.mix(p[0], p[1], 0.3), -0.2) : IM.mix(p[1], p[0], 0.35);
        if (b.layer === 0) { ctx.fillRect(b.x, st.winY1 - b.h, b.w, b.h); }
      }
      for (i = 0; i < st.bld.length; i++) {
        b = st.bld[i]; if (b.layer !== 1) continue;
        ctx.fillStyle = IM.shade(p[0], -0.3); ctx.fillRect(b.x, st.winY1 - b.h, b.w, b.h);
      }
      for (i = 0; i < st.bld.length; i++) {
        b = st.bld[i]; var cw = Math.max(1.5, u * 0.011);
        for (var k = 0; k < b.wins.length; k++) { var q = b.wins[k]; ctx.fillStyle = IM.rgba(b.layer ? p[3] : p[4], (0.35 + 0.35 * f.bass) * q[2] * (b.layer ? 1 : 0.6)); ctx.fillRect(q[0], q[1], cw, cw * 1.3); }
      }
      // rain on glass
      ctx.strokeStyle = IM.rgba('#dfe8ff', 0.18 + 0.32 * f.high); ctx.lineWidth = Math.max(0.7, u * 0.003); ctx.beginPath();
      for (i = 0; i < st.streaks.length; i++) {
        var r = st.streaks[i]; r.y += r.v * u * 1.6 * f.dt * (1 + f.high);
        if (r.y > st.winY1 + r.l) { r.y = st.winY0 - r.l; r.x = st.winX0 + Math.random() * st.winW; }
        ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.l * 0.18, r.y - r.l);
      }
      ctx.stroke();
      for (i = 0; i < st.drops.length; i++) {
        var d = st.drops[i]; d.p += f.dt; var mv = (Math.sin(d.p * 2.3) > 0.2) ? d.v : d.v * 0.1; d.y += mv * u * f.dt * 3;
        if (d.y > st.winY1) { d.y = st.winY0; d.x = st.winX0 + Math.random() * st.winW; }
        ctx.strokeStyle = IM.rgba('#dfe8ff', 0.12); ctx.lineWidth = d.r; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - u * 0.05); ctx.stroke();
        ell(ctx, d.x, d.y, d.r, d.r * 1.25); ctx.fillStyle = IM.rgba('#eaf2ff', 0.45); ctx.fill();
      }
      ctx.restore();
      // window frame
      var fw = u * 0.022, wood = IM.mix('#5b3a28', p[0], 0.35), woodL = IM.mix('#7a5038', p[0], 0.2);
      ctx.fillStyle = wood;
      ctx.fillRect(st.winX0 - fw, st.winY0 - fw, st.winW + fw * 2, fw);
      ctx.fillRect(st.winX0 - fw, st.winY0, fw, st.winH);
      ctx.fillRect(st.winX1, st.winY0, fw, st.winH);
      ctx.fillRect(st.winX0 + st.winW / 2 - fw * 0.35, st.winY0, fw * 0.7, st.winH);
      ctx.fillRect(st.winX0, st.winY0 + st.winH * 0.42, st.winW, fw * 0.6);
      // fairy lights
      var fy0 = st.winY0 + u * 0.03, sag = u * 0.05;
      ctx.strokeStyle = IM.rgba('#1a1210', 0.9); ctx.lineWidth = 1; ctx.beginPath();
      for (i = 0; i <= 20; i++) { x = st.winX0 + st.winW * i / 20; y = fy0 + Math.sin(Math.PI * i / 20) * sag; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      for (i = 0; i < st.bulbs.length; i++) {
        var bb = st.bulbs[i]; x = st.winX0 + st.winW * bb.s; y = fy0 + Math.sin(Math.PI * bb.s) * sag + u * 0.008;
        var on = 0.65 + 0.35 * Math.sin(t * 2 + i * 1.7); if (i % 2 === 0) on *= 1 - 0.7 * st.blink; else on = Math.min(1, on + 0.4 * st.blink);
        spr(ctx, bb.c, x, y, u * 0.04, 0.55 * on);
        ell(ctx, x, y, u * 0.007, u * 0.009); ctx.fillStyle = IM.mix(bb.c, '#ffffff', 0.4 * on); ctx.fill();
      }
      // sill
      ctx.fillStyle = woodL; ctx.fillRect(st.winX0 - fw * 2, st.winY1, st.winW + fw * 4, st.sillH);
      ctx.fillStyle = IM.rgba('#000000', 0.25); ctx.fillRect(st.winX0 - fw * 2, st.winY1 + st.sillH, st.winW + fw * 4, st.sillH * 0.35);
      // plant
      var px = st.winX0 + u * 0.08, py = st.winY1;
      ctx.save(); ctx.translate(px, py - u * 0.055);
      for (i = 0; i < st.leaves.length; i++) {
        var lf = st.leaves[i], a = lf.a + Math.sin(t * 0.9 + i) * 0.05;
        ctx.save(); ctx.rotate(a + Math.PI / 2); ell(ctx, 0, -lf.l * 0.5, lf.l * 0.22, lf.l * 0.5); ctx.fillStyle = i % 2 ? '#3d6b4c' : '#2f5a3f'; ctx.fill(); ctx.restore();
      }
      ctx.restore();
      ctx.fillStyle = IM.mix('#b5603a', p[0], 0.25);
      ctx.beginPath(); ctx.moveTo(px - u * 0.038, py - u * 0.06); ctx.lineTo(px + u * 0.038, py - u * 0.06); ctx.lineTo(px + u * 0.028, py); ctx.lineTo(px - u * 0.028, py); ctx.fill();
      // cat silhouette
      var cx = st.winX1 - u * 0.15, cy = st.winY1, cat = '#0c0910';
      ctx.fillStyle = cat;
      ell(ctx, cx, cy - u * 0.055, u * 0.05, u * 0.06); ctx.fill();
      ell(ctx, cx + u * 0.02, cy - u * 0.025, u * 0.045, u * 0.028); ctx.fill();
      var hx = cx - u * 0.012, hy = cy - u * 0.128;
      ell(ctx, hx, hy, u * 0.036, u * 0.032); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - u * 0.033, hy - u * 0.008); ctx.lineTo(hx - u * 0.026, hy - u * 0.058); ctx.lineTo(hx - u * 0.004, hy - u * 0.028); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx + u * 0.033, hy - u * 0.008); ctx.lineTo(hx + u * 0.026, hy - u * 0.058); ctx.lineTo(hx + u * 0.004, hy - u * 0.028); ctx.fill();
      var sw = Math.sin((f.beat + f.beatPhase) * Math.PI);
      ctx.strokeStyle = cat; ctx.lineWidth = u * 0.014; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(cx + u * 0.05, cy - u * 0.012);
      ctx.bezierCurveTo(cx + u * 0.1, cy - u * 0.0, cx + u * 0.1 + sw * u * 0.03, cy + u * 0.04, cx + u * 0.075 + sw * u * 0.05, cy + u * 0.085);
      ctx.stroke(); ctx.lineCap = 'butt';
      // rim light on cat from window
      ctx.strokeStyle = IM.rgba(p[4], 0.35); ctx.lineWidth = 1; ell(ctx, hx, hy, u * 0.036, u * 0.032); ctx.stroke();
      // wall shelf (when there is room)
      var gap = st.deskY - (st.winY1 + st.sillH);
      if (gap > u * 0.3) {
        var shY = st.winY1 + st.sillH + gap * 0.62, shX = w * 0.52;
        ctx.fillStyle = woodL; ctx.fillRect(shX, shY, w * 0.4, u * 0.015);
        for (i = 0; i < st.books.length; i++) { var bk = st.books[i]; if (shX + bk.x + bk.w > w * 0.9) break; ctx.save(); ctx.translate(shX + bk.x + u * 0.01, shY); ctx.rotate(bk.lean); ctx.fillStyle = bk.c; ctx.fillRect(0, -bk.h, bk.w, bk.h); ctx.fillStyle = IM.rgba('#ffffff', 0.18); ctx.fillRect(0, -bk.h * 0.8, bk.w, bk.h * 0.06); ctx.restore(); }
        // small frame on wall
        ctx.strokeStyle = woodL; ctx.lineWidth = u * 0.008; ctx.strokeRect(w * 0.14, shY - u * 0.14, u * 0.11, u * 0.13);
        ctx.fillStyle = IM.rgba(p[4], 0.35); ctx.fillRect(w * 0.14 + u * 0.01, shY - u * 0.13, u * 0.09, u * 0.11);
        ell(ctx, w * 0.14 + u * 0.055, shY - u * 0.06, u * 0.025, u * 0.025); ctx.fillStyle = IM.rgba(p[2], 0.6); ctx.fill();
      }
      // desk
      ctx.fillStyle = st.deskG; ctx.fillRect(0, st.deskY, w, h - st.deskY);
      ctx.fillStyle = IM.rgba(p[3], 0.18); ctx.fillRect(0, st.deskY, w, 1.5);
      // lamp cone + pool
      st.cone += ((0.75 + 0.25 * f.bass) - st.cone) * IM.approach(f.dt, 0.1);
      ctx.fillStyle = IM.rgba(p[3], 0.1 * st.cone);
      ctx.beginPath(); ctx.moveTo(bulbX - u * 0.02, bulbY); ctx.lineTo(bulbX + u * 0.04, bulbY); ctx.lineTo(bulbX + u * 0.33, st.surfY + u * 0.02); ctx.lineTo(bulbX - u * 0.12, st.surfY + u * 0.02); ctx.fill();
      sprE(ctx, p[3], bulbX + u * 0.1, st.surfY, u * 0.28, u * 0.06, 0.45 * st.cone);
      // motes in cone
      for (i = 0; i < st.motes.length; i++) {
        var m = st.motes[i]; m.y -= f.dt * 0.02 * m.s; if (m.y < 0) m.y += 1;
        var my = bulbY + (st.surfY - bulbY) * m.y, spread = (my - bulbY) / (st.surfY - bulbY);
        var mx = bulbX + u * 0.01 + (m.x - 0.35) * u * 0.42 * spread + Math.sin(t * 0.7 + m.p) * u * 0.01;
        ctx.fillStyle = IM.rgba(p[3], 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + m.p))); ctx.fillRect(mx, my, 1.3, 1.3);
      }
      // books stack on desk
      var bsx = w * 0.27;
      for (i = 0; i < 3; i++) { ctx.fillStyle = st.books[i].c; ctx.fillRect(bsx - i * u * 0.004, st.surfY - (i + 1) * u * 0.022, u * 0.12, u * 0.02); ctx.fillStyle = IM.rgba('#fff4dc', 0.5); ctx.fillRect(bsx + u * 0.11 - i * u * 0.004, st.surfY - (i + 1) * u * 0.022 + 2, u * 0.006, u * 0.014); }
      // lamp body
      var lc = IM.mix(p[2], '#000000', 0.25);
      ctx.fillStyle = lc; ell(ctx, lx, st.surfY - u * 0.006, u * 0.05, u * 0.012); ctx.fill();
      ctx.strokeStyle = lc; ctx.lineWidth = u * 0.01; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(lx, st.surfY - u * 0.01); ctx.lineTo(lx + u * 0.025, st.surfY - u * 0.17); ctx.lineTo(bulbX - u * 0.03, bulbY - u * 0.06); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.save(); ctx.translate(bulbX, bulbY - u * 0.02); ctx.rotate(-0.35);
      ctx.beginPath(); ctx.moveTo(-u * 0.035, -u * 0.04); ctx.lineTo(u * 0.035, -u * 0.04); ctx.lineTo(u * 0.065, u * 0.03); ctx.lineTo(-u * 0.065, u * 0.03); ctx.closePath(); ctx.fillStyle = p[2]; ctx.fill();
      ctx.fillStyle = IM.rgba('#ffffff', 0.2); ctx.fillRect(-u * 0.03, -u * 0.035, u * 0.02, u * 0.05);
      ctx.restore();
      spr(ctx, '#fff3c4', bulbX + u * 0.005, bulbY + u * 0.012, u * 0.05, 0.9);
      // mug + steam
      var mgx = w * 0.46, mgw = u * 0.065, mgh = u * 0.075;
      for (i = 0; i < st.steam.length; i++) {
        var sp = st.steam[i]; sp.a += f.dt * 0.25; if (sp.a > 1) { sp.a -= 1; sp.o = Math.random() * 2 - 1; }
        var sy = st.surfY - mgh - sp.a * u * 0.2, sx = mgx + mgw / 2 + Math.sin(sp.a * 5 + sp.o * 3) * u * 0.02;
        spr(ctx, '#fff2e0', sx, sy, u * (0.015 + sp.a * 0.03), 0.18 * Math.sin(sp.a * Math.PI));
      }
      ctx.fillStyle = IM.mix(p[4], '#ffffff', 0.15); ctx.fillRect(mgx, st.surfY - mgh, mgw, mgh);
      ctx.strokeStyle = IM.mix(p[4], '#ffffff', 0.15); ctx.lineWidth = u * 0.012; ell(ctx, mgx + mgw + u * 0.008, st.surfY - mgh * 0.55, u * 0.016, u * 0.02); ctx.stroke();
      ctx.fillStyle = IM.rgba('#000000', 0.18); ctx.fillRect(mgx + mgw * 0.6, st.surfY - mgh, mgw * 0.4, mgh);
      ctx.fillStyle = IM.rgba(p[2], 0.8); ctx.fillRect(mgx, st.surfY - mgh * 0.62, mgw, mgh * 0.14);
      // speaker
      var spx = w * 0.56, spw = u * 0.06, sph = u * 0.09;
      ctx.fillStyle = '#2a1d17'; ctx.fillRect(spx, st.surfY - sph, spw, sph);
      var cr = spw * 0.3 * (1 + 0.15 * f.kick);
      ell(ctx, spx + spw / 2, st.surfY - sph * 0.36, cr, cr); ctx.fillStyle = '#100a08'; ctx.fill();
      ell(ctx, spx + spw / 2, st.surfY - sph * 0.36, cr * 0.4, cr * 0.4); ctx.fillStyle = '#3a2a22'; ctx.fill();
      ell(ctx, spx + spw / 2, st.surfY - sph * 0.78, spw * 0.12, spw * 0.12); ctx.fillStyle = '#100a08'; ctx.fill();
      // record player
      var rx0 = w * 0.64, rx1 = w * 0.95, rh = u * 0.05, rtop = st.surfY - rh;
      ctx.fillStyle = IM.mix('#6b4630', p[0], 0.2); ctx.fillRect(rx0, rtop, rx1 - rx0, rh);
      ctx.fillStyle = IM.rgba('#ffffff', 0.1); ctx.fillRect(rx0, rtop, rx1 - rx0, 2);
      var vcx = rx0 + (rx1 - rx0) * 0.42, vr = (rx1 - rx0) * 0.36, vry = vr * 0.3;
      ell(ctx, vcx, rtop, vr * 1.05, vry * 1.08); ctx.fillStyle = '#2b2b2b'; ctx.fill();
      ell(ctx, vcx, rtop - 1, vr, vry); ctx.fillStyle = '#0c0b0c'; ctx.fill();
      ctx.strokeStyle = IM.rgba('#ffffff', 0.07); ctx.lineWidth = 0.8;
      for (i = 1; i < 4; i++) { ell(ctx, vcx, rtop - 1, vr * (0.4 + i * 0.15), vry * (0.4 + i * 0.15)); ctx.stroke(); }
      var ang = t * (st.song.bpm || 80) / 60 * Math.PI * 0.55;
      ctx.strokeStyle = IM.rgba('#ffffff', 0.25); ctx.lineWidth = 1.2; ctx.beginPath();
      ctx.moveTo(vcx + Math.cos(ang) * vr * 0.35, rtop - 1 + Math.sin(ang) * vry * 0.35); ctx.lineTo(vcx + Math.cos(ang) * vr * 0.95, rtop - 1 + Math.sin(ang) * vry * 0.95); ctx.stroke();
      ell(ctx, vcx, rtop - 1, vr * 0.3, vry * 0.3); ctx.fillStyle = p[2]; ctx.fill();
      ell(ctx, vcx + Math.cos(ang) * vr * 0.15, rtop - 1 + Math.sin(ang) * vry * 0.15, vr * 0.06, vry * 0.06); ctx.fillStyle = p[3]; ctx.fill();
      ctx.strokeStyle = '#c9b9a3'; ctx.lineWidth = u * 0.006; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(rx1 - u * 0.02, rtop - vry * 0.6); ctx.lineTo(rx1 - u * 0.035, rtop + vry * 0.1); ctx.lineTo(vcx + vr * 0.55, rtop + vry * 0.25); ctx.stroke(); ctx.lineCap = 'butt';
      done(ctx);
    }
  };
  lofi.resize = reinit(lofi);
  IM.defineScene(lofi);

  /* =====================================================================
     GRIDSUN — striped retro sun, wire mountains, scrolling neon grid
     ===================================================================== */
  var grid = {
    id: 'gridsun', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u, i;
      st.hor = h * (h > w * 1.4 ? 0.58 : 0.6);
      st.sunR = u * 0.31; st.sunX = w / 2; st.sunY = st.hor - st.sunR * 0.32;
      st.skyG = lin(0, 0, 0, st.hor, [[0, IM.shade(p0(pal), -0.2)], [0.45, IM.mix(pal[1], pal[0], 0.2)], [0.8, IM.mix(pal[2], pal[1], 0.55)], [1, IM.mix(pal[2], pal[1], 0.3)]]);
      st.sunG = lin(0, st.sunY - st.sunR, 0, st.sunY + st.sunR, [[0, pal[4]], [0.35, IM.mix(pal[4], pal[2], 0.45)], [0.7, pal[2]], [1, IM.mix(pal[2], pal[1], 0.4)]]);
      st.floorG = lin(0, st.hor, 0, h, [[0, IM.mix(pal[1], pal[2], 0.15)], [0.25, IM.shade(pal[1], -0.35)], [1, IM.shade(pal[0], -0.3)]]);
      st.stars = []; for (i = 0; i < 100; i++) st.stars.push([rng() * w, rng() * st.hor * 0.85, rng.range(0.6, 1.8), rng() * TAU]);
      st.mts = [];
      for (var L = 0; L < 2; L++) {
        var pts = [], n = 26;
        for (i = 0; i < n; i++) {
          var e = Math.abs(i / (n - 1) - 0.5) * 2; // 0 centre .. 1 edge
          var hh = (L === 0 ? u * 0.2 : u * 0.12) * (0.25 + 0.75 * Math.pow(e, 0.8)) * rng.range(0.55, 1.1);
          if (i % 2) hh *= rng.range(0.5, 0.8);
          pts.push(hh);
        }
        st.mts.push(pts);
      }
      st.pulses = []; st.shoot = []; st.las = 0; st.flash = 0;
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, x, y, hor = st.hor;
      if (hasEv(f, 'kick')) { st.pulses.push(0); st.flash = 1; if (st.pulses.length > 4) st.pulses.shift(); }
      st.flash *= Math.exp(-f.dt / 0.15);
      st.las += ((f.chorus ? 1 : 0) - st.las) * IM.approach(f.dt, 0.4);
      ctx.fillStyle = st.skyG; ctx.fillRect(0, 0, w, hor + 1);
      // stars
      for (i = 0; i < st.stars.length; i++) {
        var s = st.stars[i], tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + f.high * 3) + s[3]));
        ctx.fillStyle = IM.rgba('#ffffff', tw * (1 - s[1] / hor) * 0.9); ctx.fillRect(s[0], s[1], s[2], s[2]);
      }
      if (f.high > 0.5 && Math.random() < f.dt * 0.8 && st.shoot.length < 3) st.shoot.push({ x: Math.random() * w, y: Math.random() * hor * 0.4, a: 0 });
      ctx.lineWidth = 1.2;
      for (i = st.shoot.length - 1; i >= 0; i--) {
        var sh = st.shoot[i]; sh.a += f.dt * 1.6; if (sh.a > 1) { st.shoot.splice(i, 1); continue; }
        var sx = sh.x + sh.a * u * 0.5, sy = sh.y + sh.a * u * 0.2;
        ctx.strokeStyle = IM.rgba('#ffffff', 0.8 * Math.sin(sh.a * Math.PI)); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - u * 0.12, sy - u * 0.05); ctx.stroke();
      }
      // lasers (behind sun)
      if (st.las > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        for (i = 0; i < 8; i++) {
          var an = -Math.PI / 2 + (i - 3.5) * 0.2 + Math.sin(t * 1.3 + i * 0.7) * 0.12;
          ctx.strokeStyle = IM.rgba(i % 2 ? p[3] : p[2], 0.45 * st.las); ctx.lineWidth = Math.max(1, u * 0.006);
          ctx.beginPath(); ctx.moveTo(w / 2, hor); ctx.lineTo(w / 2 + Math.cos(an) * h * 1.2, hor + Math.sin(an) * h * 1.2); ctx.stroke();
          ctx.strokeStyle = IM.rgba(i % 2 ? p[3] : p[2], 0.12 * st.las); ctx.lineWidth = Math.max(3, u * 0.025); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // sun
      var R = st.sunR * (1 + 0.07 * f.bass);
      spr(ctx, p[2], st.sunX, st.sunY, R * 1.9, 0.55 + 0.2 * f.bass);
      ctx.save(); ell(ctx, st.sunX, st.sunY, R, R); ctx.clip();
      ctx.fillStyle = st.sunG; ctx.fillRect(st.sunX - R, st.sunY - R, R * 2, R * 2);
      ctx.fillStyle = st.skyG;
      var ph = IM.fract(t * 0.22);
      for (i = 0; i < 8; i++) {
        var k = (i + ph) / 8; y = st.sunY - R * 0.05 + k * R * 1.05;
        var th = R * (0.012 + 0.085 * k);
        ctx.fillRect(st.sunX - R, y, R * 2, th);
      }
      ctx.restore();
      // mountains (back then front), heights follow the spectrum
      for (var L = 0; L < 2; L++) {
        var pts = st.mts[L], n = pts.length, ys = [];
        for (i = 0; i < n; i++) {
          var sv = f.spectrum[(i * 2 + L * 7) % 48] / 255;
          ys.push(hor - pts[i] * (0.7 + 0.6 * sv * (0.4 + f.mid)));
        }
        ctx.beginPath(); ctx.moveTo(0, hor);
        for (i = 0; i < n; i++) ctx.lineTo(i / (n - 1) * w, ys[i]);
        ctx.lineTo(w, hor); ctx.closePath();
        ctx.fillStyle = L === 0 ? IM.mix(p[0], p[1], 0.6) : IM.shade(p[0], -0.1); ctx.fill();
        var col = L === 0 ? p[2] : p[3];
        ctx.strokeStyle = IM.rgba(col, L === 0 ? 0.35 : 0.5); ctx.lineWidth = 0.8; ctx.beginPath();
        for (i = 0; i < n; i++) { x = i / (n - 1) * w; ctx.moveTo(x, ys[i]); ctx.lineTo(x + (i % 2 ? 1 : -1) * w / (n - 1) * 0.5, hor); }
        ctx.moveTo(0, hor - (hor - ys[0]) * 0.5);
        for (i = 1; i < n; i++) ctx.lineTo(i / (n - 1) * w, hor - (hor - ys[i]) * 0.5);
        ctx.stroke();
        ctx.strokeStyle = IM.rgba(col, L === 0 ? 0.7 : 0.95); ctx.lineWidth = L === 0 ? 1 : 1.6; ctx.beginPath();
        for (i = 0; i < n; i++) { x = i / (n - 1) * w; if (i) ctx.lineTo(x, ys[i]); else ctx.moveTo(x, ys[i]); }
        ctx.stroke();
      }
      // floor
      ctx.fillStyle = st.floorG; ctx.fillRect(0, hor, w, h - hor);
      var bright = 0.45 + 0.45 * f.bass, fh = h - hor;
      var scroll = IM.fract(t * (st.song.bpm || 100) / 60 * 0.5);
      // pulse positions (depth 14 -> 0 over 0.6 s)
      var pd = [];
      for (i = st.pulses.length - 1; i >= 0; i--) { st.pulses[i] += f.dt; if (st.pulses[i] > 0.7) st.pulses.splice(i, 1); else pd.push(14 * (1 - st.pulses[i] / 0.7)); }
      for (k = 0; k < 18; k++) {
        var dpt = k + 1 - scroll, yy = hor + fh / (1 + dpt * 0.45);
        var boost = 0; for (i = 0; i < pd.length; i++) boost = Math.max(boost, 1 - Math.abs(dpt - pd[i]) / 1.2);
        var al = Math.min(1, (yy - hor) / fh * 2.2) * bright + boost * 0.6;
        ctx.strokeStyle = IM.rgba(boost > 0.2 ? p[3] : p[2], Math.min(1, al)); ctx.lineWidth = 1 + boost * 1.5 + (yy - hor) / fh * 1.2;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke();
      }
      ctx.strokeStyle = IM.rgba(p[2], 0.75 * bright); ctx.lineWidth = 1.2; ctx.beginPath();
      for (i = -14; i <= 14; i++) { ctx.moveTo(w / 2 + i * w * 0.012, hor); ctx.lineTo(w / 2 + i * w * 0.2, h); }
      ctx.stroke();
      // horizon glow
      var hs = IM.sprite(p[2], 64);
      ctx.globalAlpha = 0.5 + 0.4 * st.flash; ctx.drawImage(hs, -w * 0.2, hor - u * 0.08, w * 1.4, u * 0.16); ctx.globalAlpha = 1;
      ctx.fillStyle = IM.rgba(IM.mix(p[2], '#ffffff', 0.5), 0.6 + 0.4 * st.flash); ctx.fillRect(0, hor - 0.5, w, 1.5);
      done(ctx);
    }
  };
  function p0(pal) { return pal[0]; }
  grid.resize = reinit(grid);
  IM.defineScene(grid);

  /* =====================================================================
     MANDALA — rangoli rings, lotus, diyas, jali arch, marigold petals
     ===================================================================== */
  var mand = {
    id: 'mandala', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u, i;
      st.cx = w / 2; st.cy = h * (h > w * 1.3 ? 0.47 : 0.53);
      st.R = u * (h > w * 1.3 ? 0.46 : 0.355);
      st.bg = rad(st.cx, st.cy, 0, Math.max(w, h) * 0.75, [[0, IM.mix(pal[1], pal[2], 0.25)], [0.45, pal[1]], [1, IM.shade(pal[0], -0.3)]]);
      var types = ['petal', 'dot', 'tear', 'diamond', 'leaf', 'arc'];
      var cols = [pal[4], pal[2], pal[3], '#FFF3D6', pal[2], pal[4]];
      st.rings = [];
      for (i = 0; i < 6; i++) st.rings.push({ r: st.R * (0.26 + i * 0.145), type: i === 0 ? 'petal' : rng.pick(types), n: 16, col: cols[i], col2: cols[(i + 2) % 6], sz: st.R * rng.range(0.055, 0.08), pop: 0, dots: rng.chance(0.6) });
      st.petals = []; for (i = 0; i < 60; i++) st.petals.push({ x: rng() * w, y: rng() * h, vy: rng.range(0.04, 0.1), r: rng() * TAU, vr: rng.range(-2, 2), c: rng.pick([pal[2], pal[4], '#FF7A00']), s: rng.range(0.7, 1.3), ph: rng() * TAU });
      st.puffs = [];
      // diyas along the lower arc of the mandala
      st.diyas = [];
      var dr = st.R * 1.08;
      for (i = 0; i < 8; i++) { var a = Math.PI * (0.18 + 0.64 * i / 7); st.diyas.push({ x: st.cx + Math.cos(a) * dr * (w > h * 0.8 ? 1.15 : 1), y: Math.min(h - u * 0.05, st.cy + Math.sin(a) * dr * 0.9), ph: rng() * TAU }); }
      // jali arch, prerendered
      var S = 2, c = IM.makeCanvas(w * S, h * S), g = c.getContext('2d'); g.scale(S, S);
      var x0 = w * 0.04, x1 = w * 0.96, apex = h * 0.025, spring = Math.min(st.cy - st.R * 0.5, h * 0.3);
      function arch(gg) {
        gg.moveTo(x0, h + 2); gg.lineTo(x0, spring);
        gg.bezierCurveTo(x0, spring - (spring - apex) * 0.55, w / 2 - (w / 2 - x0) * 0.35, apex + (spring - apex) * 0.2, w / 2, apex);
        gg.bezierCurveTo(w / 2 + (x1 - w / 2) * 0.35, apex + (spring - apex) * 0.2, x1, spring - (spring - apex) * 0.55, x1, spring);
        gg.lineTo(x1, h + 2); gg.closePath();
      }
      g.beginPath(); g.rect(-2, -2, w + 4, h + 4); arch(g);
      g.fillStyle = IM.shade(pal[0], -0.45); g.fill('evenodd');
      g.save(); g.beginPath(); g.rect(-2, -2, w + 4, h + 4); arch(g); g.clip('evenodd');
      var cell = u * 0.045;
      for (var yy = cell / 2; yy < spring + cell; yy += cell) for (var xx = cell / 2; xx < w; xx += cell) {
        g.fillStyle = IM.rgba(pal[2], 0.22);
        g.beginPath(); g.moveTo(xx, yy - cell * 0.3); g.lineTo(xx + cell * 0.3, yy); g.lineTo(xx, yy + cell * 0.3); g.lineTo(xx - cell * 0.3, yy); g.fill();
        g.fillStyle = IM.rgba(pal[4], 0.18); g.beginPath(); g.arc(xx + cell / 2, yy + cell / 2, cell * 0.08, 0, TAU); g.fill();
      }
      g.restore();
      g.beginPath(); arch(g); g.strokeStyle = IM.rgba(pal[4], 0.75); g.lineWidth = u * 0.008; g.stroke();
      g.save(); g.translate(w / 2, 0); g.scale(0.96, 1.0); g.translate(-w / 2, u * 0.012); g.beginPath(); arch(g); g.strokeStyle = IM.rgba(pal[2], 0.5); g.lineWidth = u * 0.004; g.stroke(); g.restore();
      st.arch = c;
      // toran (marigold garland) under the apex
      st.toran = []; var n = 9;
      for (i = 0; i < n; i++) st.toran.push({ x: w * (0.18 + 0.64 * i / (n - 1)) });
      st.toranY = apex + (spring - apex) * (h > w * 1.3 ? 0.5 : 0.3);
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, k, e;
      for (i = 0; i < f.events.length; i++) {
        e = f.events[i];
        if (e.type === 'dhollo' || e.type === 'kick') st.rings[5].pop = st.rings[4].pop = 1;
        if (e.type === 'dholhi' || e.type === 'tabla' || e.type === 'snare') { st.rings[1].pop = 1; st.rings[2].pop = Math.max(st.rings[2].pop, 0.7); }
        if (e.type === 'kick' && f.chorus && st.puffs.length < 30) for (k = 0; k < 4; k++) { var a = Math.random() * TAU, rr = st.R * (0.6 + Math.random() * 0.5); st.puffs.push({ x: st.cx + Math.cos(a) * rr, y: st.cy + Math.sin(a) * rr, a: 0, c: [p[3], p[2], p[4], '#FF5FA2'][(Math.random() * 4) | 0] }); }
      }
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
      // slow rays
      ctx.fillStyle = IM.rgba(p[4], 0.035);
      for (i = 0; i < 16; i++) { var ra = t * 0.03 + i * TAU / 16; ctx.beginPath(); ctx.moveTo(st.cx, st.cy); ctx.arc(st.cx, st.cy, Math.max(w, h), ra, ra + TAU / 40); ctx.fill(); }
      spr(ctx, p[2], st.cx, st.cy, st.R * 1.2, 0.35 + 0.2 * f.bass);
      // rings outer -> inner
      for (i = st.rings.length - 1; i >= 0; i--) {
        var rg = st.rings[i]; rg.pop *= Math.exp(-f.dt / 0.14);
        var sc = 1 + rg.pop * 0.07, r = rg.r * sc, rot = t * 0.07 * (i % 2 ? -1 : 1) * (1 + i * 0.12);
        ctx.strokeStyle = IM.rgba(rg.col2, 0.35); ctx.lineWidth = 1; ell(ctx, st.cx, st.cy, r + rg.sz * 1.25, r + rg.sz * 1.25); ctx.stroke();
        for (k = 0; k < rg.n; k++) {
          var an = rot + k * TAU / rg.n;
          ctx.save(); ctx.translate(st.cx + Math.cos(an) * r, st.cy + Math.sin(an) * r); ctx.rotate(an + Math.PI / 2);
          var z = rg.sz * (1 + rg.pop * 0.35);
          drawMotif(ctx, rg.type, z, rg.col, rg.col2);
          ctx.restore();
          if (rg.dots) { var a2 = an + Math.PI / rg.n; ell(ctx, st.cx + Math.cos(a2) * (r + z * 1.1), st.cy + Math.sin(a2) * (r + z * 1.1), z * 0.16, z * 0.16); ctx.fillStyle = '#FFF3D6'; ctx.fill(); }
        }
      }
      // lotus
      var open = 0.45 + 0.55 * f.bass, L = st.R * 0.2;
      for (var layer = 0; layer < 2; layer++) {
        var cnt = 8, ll = L * (layer ? 0.7 : 1) * (0.75 + 0.35 * open), wd = L * (layer ? 0.28 : 0.36) * (0.7 + 0.5 * open);
        for (k = 0; k < cnt; k++) {
          var pa = k * TAU / cnt + (layer ? TAU / 16 : 0) + t * 0.05;
          ctx.save(); ctx.translate(st.cx, st.cy); ctx.rotate(pa);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(wd, -ll * 0.5, 0, -ll); ctx.quadraticCurveTo(-wd, -ll * 0.5, 0, 0);
          ctx.fillStyle = layer ? IM.mix(p[3], '#ffffff', 0.25) : p[3]; ctx.fill();
          ctx.strokeStyle = IM.rgba('#FFF3D6', 0.6); ctx.lineWidth = 0.8; ctx.stroke();
          ctx.restore();
        }
      }
      spr(ctx, p[4], st.cx, st.cy, L * 0.9, 0.9);
      ell(ctx, st.cx, st.cy, L * 0.22, L * 0.22); ctx.fillStyle = p[4]; ctx.fill();
      // gulal puffs
      for (i = st.puffs.length - 1; i >= 0; i--) {
        var pf = st.puffs[i]; pf.a += f.dt / 1.4; if (pf.a > 1) { st.puffs.splice(i, 1); continue; }
        spr(ctx, pf.c, pf.x, pf.y - pf.a * u * 0.05, u * (0.04 + pf.a * 0.14), 0.55 * (1 - pf.a));
      }
      // arch overlay
      ctx.drawImage(st.arch, 0, 0, w, h);
      // toran garland
      ctx.strokeStyle = IM.rgba('#3c6b2f', 0.9); ctx.lineWidth = 1; ctx.beginPath();
      var tx0 = st.toran[0].x, tx1 = st.toran[st.toran.length - 1].x;
      for (i = 0; i <= 24; i++) { var gx = tx0 + (tx1 - tx0) * i / 24, gy = st.toranY + Math.sin(i / 24 * Math.PI * 4) * u * 0.008 + Math.sin(i / 24 * Math.PI) * u * 0.02; if (i) ctx.lineTo(gx, gy); else ctx.moveTo(gx, gy); }
      ctx.stroke();
      for (i = 0; i < st.toran.length; i++) {
        var tr = st.toran[i], sway = Math.sin(t * 1.2 + i) * u * 0.006, ty = st.toranY + Math.sin(i / (st.toran.length - 1) * Math.PI) * u * 0.02;
        for (k = 0; k < 4; k++) { ell(ctx, tr.x + sway * k * 0.5, ty + k * u * 0.018, u * 0.01, u * 0.01); ctx.fillStyle = k % 2 ? p[4] : '#FF7A00'; ctx.fill(); }
        ctx.beginPath(); ctx.moveTo(tr.x + sway * 2 - u * 0.008, ty + u * 0.07); ctx.lineTo(tr.x + sway * 2 + u * 0.008, ty + u * 0.07); ctx.lineTo(tr.x + sway * 2, ty + u * 0.09); ctx.fillStyle = '#3c8a3a'; ctx.fill();
      }
      // diyas
      for (i = 0; i < st.diyas.length; i++) {
        var d = st.diyas[i], fl = 1 + (0.15 + 0.35 * f.high) * Math.sin(t * 17 + d.ph) * Math.sin(t * 7.3 + d.ph * 2);
        spr(ctx, p[4], d.x, d.y - u * 0.03, u * 0.07 * fl, 0.55);
        ctx.beginPath(); ctx.moveTo(d.x - u * 0.035, d.y - u * 0.012); ctx.quadraticCurveTo(d.x, d.y + u * 0.03, d.x + u * 0.035, d.y - u * 0.012); ctx.closePath(); ctx.fillStyle = '#B4532A'; ctx.fill();
        ctx.fillStyle = IM.rgba(p[4], 0.6); ctx.fillRect(d.x - u * 0.033, d.y - u * 0.014, u * 0.066, u * 0.004);
        var fhh = u * 0.035 * fl;
        ctx.beginPath(); ctx.moveTo(d.x, d.y - u * 0.012 - fhh); ctx.quadraticCurveTo(d.x + u * 0.012, d.y - u * 0.02, d.x, d.y - u * 0.012); ctx.quadraticCurveTo(d.x - u * 0.012, d.y - u * 0.02, d.x, d.y - u * 0.012 - fhh);
        ctx.fillStyle = '#FFB830'; ctx.fill();
        ell(ctx, d.x, d.y - u * 0.02, u * 0.004, u * 0.008); ctx.fillStyle = '#FFF6D0'; ctx.fill();
      }
      // falling marigold petals
      var np = f.lowTier ? 36 : 60;
      for (i = 0; i < np; i++) {
        var pt = st.petals[i]; pt.y += pt.vy * u * f.dt * 1.5; pt.r += pt.vr * f.dt;
        if (pt.y > h + 5) { pt.y = -5; pt.x = Math.random() * w; }
        var px = pt.x + Math.sin(t * 0.8 + pt.ph) * u * 0.03;
        ctx.save(); ctx.translate(px, pt.y); ctx.rotate(pt.r); ell(ctx, 0, 0, u * 0.009 * pt.s, u * 0.005 * pt.s * Math.abs(Math.cos(pt.r * 1.3)) + 0.5); ctx.fillStyle = pt.c; ctx.fill(); ctx.restore();
      }
      done(ctx);
    }
  };
  function drawMotif(ctx, type, z, c1, c2) {
    ctx.fillStyle = c1; ctx.strokeStyle = c2; ctx.lineWidth = Math.max(0.8, z * 0.08);
    ctx.beginPath();
    if (type === 'petal') { ctx.moveTo(0, z); ctx.quadraticCurveTo(z * 0.75, 0, 0, -z * 1.1); ctx.quadraticCurveTo(-z * 0.75, 0, 0, z); ctx.fill(); ctx.stroke(); ell(ctx, 0, z * 0.1, z * 0.18, z * 0.3); ctx.fillStyle = c2; ctx.fill(); }
    else if (type === 'dot') { ctx.arc(0, 0, z * 0.45, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, z * 0.72, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -z * 1.05, z * 0.15, 0, TAU); ctx.fillStyle = c2; ctx.fill(); }
    else if (type === 'tear') { ctx.moveTo(0, -z * 1.1); ctx.bezierCurveTo(z * 0.9, z * 0.1, z * 0.5, z * 0.8, 0, z * 0.8); ctx.bezierCurveTo(-z * 0.5, z * 0.8, -z * 0.9, z * 0.1, 0, -z * 1.1); ctx.fill(); ctx.stroke(); ell(ctx, 0, z * 0.3, z * 0.2, z * 0.2); ctx.fillStyle = c2; ctx.fill(); }
    else if (type === 'diamond') { ctx.moveTo(0, -z); ctx.lineTo(z * 0.55, 0); ctx.lineTo(0, z); ctx.lineTo(-z * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -z * 0.45); ctx.lineTo(z * 0.25, 0); ctx.lineTo(0, z * 0.45); ctx.lineTo(-z * 0.25, 0); ctx.fillStyle = c2; ctx.fill(); }
    else if (type === 'leaf') { ctx.moveTo(-z * 0.9, z * 0.4); ctx.quadraticCurveTo(0, -z * 1.3, z * 0.9, z * 0.4); ctx.quadraticCurveTo(0, -z * 0.2, -z * 0.9, z * 0.4); ctx.fill(); ctx.stroke(); }
    else { ctx.arc(0, z * 0.4, z * 0.9, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = z * 0.28; ctx.strokeStyle = c1; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -z * 0.6, z * 0.2, 0, TAU); ctx.fillStyle = c2; ctx.fill(); }
  }
  mand.resize = reinit(mand);
  IM.defineScene(mand);

  /* =====================================================================
     RAINPIANO — grand piano under a cold spotlight, rain window, 88 keys
     ===================================================================== */
  function pianoPath(ctx, x0, fy, s) {
    // side view, keyboard on the left; units of s (piano length)
    var LH = 0.19 * s, cb = fy - LH, CH = 0.11 * s, ct = cb - CH;
    ctx.beginPath();
    // case with rounded tail
    ctx.moveTo(x0 + 0.06 * s, cb); ctx.lineTo(x0 + 0.9 * s, cb);
    ctx.quadraticCurveTo(x0 + 1.0 * s, cb, x0 + 1.0 * s, cb - CH * 0.5);
    ctx.quadraticCurveTo(x0 + 1.0 * s, ct, x0 + 0.9 * s, ct);
    ctx.lineTo(x0 + 0.06 * s, ct); ctx.closePath();
    // keyboard block
    ctx.rect(x0 - 0.02 * s, cb - CH * 0.62, 0.1 * s, CH * 0.5);
    // lid (raised wing)
    ctx.moveTo(x0 + 0.2 * s, ct);
    ctx.quadraticCurveTo(x0 + 0.45 * s, ct - 0.46 * s, x0 + 0.8 * s, ct - 0.42 * s);
    ctx.lineTo(x0 + 0.99 * s, ct - 0.035 * s); ctx.lineTo(x0 + 0.95 * s, ct); ctx.closePath();
    // music stand
    ctx.moveTo(x0 + 0.1 * s, ct); ctx.lineTo(x0 + 0.13 * s, ct - 0.12 * s); ctx.lineTo(x0 + 0.15 * s, ct - 0.12 * s); ctx.lineTo(x0 + 0.13 * s, ct); ctx.closePath();
    // legs
    var legs = [0.1, 0.56, 0.9];
    for (var i = 0; i < 3; i++) { var lx = x0 + legs[i] * s; ctx.moveTo(lx - 0.022 * s, cb); ctx.lineTo(lx + 0.022 * s, cb); ctx.lineTo(lx + 0.012 * s, fy); ctx.lineTo(lx - 0.012 * s, fy); ctx.closePath(); }
    // pedal lyre
    ctx.rect(x0 + 0.27 * s, cb, 0.012 * s, LH * 0.85); ctx.rect(x0 + 0.31 * s, cb, 0.012 * s, LH * 0.85);
    ctx.rect(x0 + 0.25 * s, fy - LH * 0.18, 0.09 * s, 0.015 * s);
    // bench
    ctx.rect(x0 - 0.3 * s, fy - 0.17 * s, 0.2 * s, 0.035 * s);
    ctx.rect(x0 - 0.28 * s, fy - 0.14 * s, 0.015 * s, 0.14 * s); ctx.rect(x0 - 0.135 * s, fy - 0.14 * s, 0.015 * s, 0.14 * s);
    // prop stick
    ctx.moveTo(x0 + 0.68 * s, ct); ctx.lineTo(x0 + 0.69 * s, ct); ctx.lineTo(x0 + 0.74 * s, ct - 0.36 * s); ctx.lineTo(x0 + 0.73 * s, ct - 0.36 * s); ctx.closePath();
    return ct;
  }
  var rp = {
    id: 'rainpiano', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u, i;
      st.keyH = u * 0.1; st.keyTop = h - st.keyH;
      st.hor = h * 0.6;
      st.fy = IM.lerp(st.hor, st.keyTop, 0.45);
      st.pw = Math.min(w * 0.62, u * 0.7); st.px = w * 0.5 - st.pw * 0.38;
      st.win = { x: w * 0.6, y: h * 0.07, w: w * 0.28, h: st.hor - h * 0.1 };
      st.wallG = lin(0, 0, 0, st.hor, [[0, IM.shade(pal[0], -0.3)], [1, IM.mix(pal[1], pal[0], 0.55)]]);
      st.floorG = lin(0, st.hor, 0, st.keyTop, [[0, IM.mix(pal[1], pal[0], 0.35)], [1, IM.shade(pal[0], -0.2)]]);
      st.reflFade = lin(0, st.fy, 0, st.keyTop, [[0, IM.rgba(pal[0], 0.15)], [1, IM.rgba(pal[0], 0.95)]]);
      st.glassG = lin(0, st.win.y, 0, st.win.y + st.win.h, [[0, IM.mix(pal[2], pal[0], 0.55)], [1, IM.mix(pal[1], pal[0], 0.2)]]);
      var srcX = w * 0.42, srcY = -h * 0.05;
      st.spot = { x: srcX, y: srcY };
      st.spotG = lin(0, srcY, 0, st.fy, [[0, IM.rgba(pal[4], 0.28)], [1, IM.rgba(pal[4], 0.07)]]);
      st.rain = []; for (i = 0; i < 180; i++) st.rain.push({ x: rng(), y: rng(), v: rng.range(0.8, 1.4), l: rng.range(0.02, 0.05) });
      st.motes = []; for (i = 0; i < 50; i++) st.motes.push({ x: rng(), y: rng(), p: rng() * TAU });
      st.keys = new Float32Array(88); st.rings = []; st.rips = [];
      st.fog = []; for (i = 0; i < 5; i++) st.fog.push({ x: rng() * w, s: rng.range(0.5, 1), v: rng.range(-1, 1) });
      // key layout
      st.white = []; st.black = [];
      var wi = 0, isB = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
      for (var m = 21; m <= 108; m++) { if (isB[m % 12]) st.black.push({ m: m, wi: wi }); else { st.white.push({ m: m, wi: wi }); wi++; } }
      st.nWhite = wi;
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, e, k;
      var ct0 = st.fy - 0.3 * st.pw;
      for (i = 0; i < f.events.length; i++) {
        e = f.events[i];
        if ((e.type === 'lead' || e.type === 'chord' || e.type === 'bell') && e.midi) {
          var ns = e.notes || [e.midi];
          for (k = 0; k < ns.length; k++) { var mi = IM.clamp(Math.round(ns[k]), 21, 108) - 21; st.keys[mi] = 1; }
          if (st.rings.length < 12) st.rings.push({ x: st.px + st.pw * (0.25 + Math.random() * 0.5), y: ct0, a: 0, c: e.type === 'chord' ? p[3] : p[2] });
        }
        if (e.type === 'kick' && st.rips.length < 8) st.rips.push({ x: st.px + st.pw * (Math.random() * 1.2 - 0.1), y: IM.lerp(st.fy, st.keyTop, 0.2 + Math.random() * 0.6), a: 0 });
      }
      // wall
      ctx.fillStyle = st.wallG; ctx.fillRect(0, 0, w, st.hor + 1);
      // wall panels
      ctx.strokeStyle = IM.rgba(p[3], 0.05); ctx.lineWidth = 1;
      for (i = 0; i < 6; i++) ctx.strokeRect(w * (0.03 + i * 0.17), h * 0.12, w * 0.14, st.hor - h * 0.16);
      // window
      var W = st.win;
      spr(ctx, p[2], W.x + W.w / 2, W.y + W.h / 2, W.h * 0.9, 0.25);
      ctx.fillStyle = st.glassG; ctx.beginPath(); ctx.moveTo(W.x, W.y + W.w * 0.5); ctx.arc(W.x + W.w / 2, W.y + W.w * 0.5, W.w / 2, Math.PI, 0); ctx.lineTo(W.x + W.w, W.y + W.h); ctx.lineTo(W.x, W.y + W.h); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = IM.rgba(p[4], 0.25 + 0.25 * f.high); ctx.lineWidth = 0.8; ctx.beginPath();
      for (i = 0; i < 180; i++) {
        var r = st.rain[i]; r.y += r.v * f.dt * 1.1; if (r.y > 1) { r.y -= 1; r.x = Math.random(); }
        var rx = W.x + r.x * W.w, ry = W.y + r.y * W.h; ctx.moveTo(rx, ry); ctx.lineTo(rx - 1.5, ry - r.l * h);
      }
      ctx.stroke(); ctx.restore();
      ctx.strokeStyle = IM.shade(p[0], -0.4); ctx.lineWidth = Math.max(2, u * 0.012);
      ctx.beginPath(); ctx.moveTo(W.x + W.w / 2, W.y); ctx.lineTo(W.x + W.w / 2, W.y + W.h); ctx.moveTo(W.x, W.y + W.h * 0.55); ctx.lineTo(W.x + W.w, W.y + W.h * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W.x, W.y + W.w * 0.5); ctx.arc(W.x + W.w / 2, W.y + W.w * 0.5, W.w / 2, Math.PI, 0); ctx.lineTo(W.x + W.w, W.y + W.h); ctx.lineTo(W.x, W.y + W.h); ctx.closePath(); ctx.stroke();
      // floor
      ctx.fillStyle = st.floorG; ctx.fillRect(0, st.hor, w, st.keyTop - st.hor);
      // window light on floor
      ctx.fillStyle = IM.rgba(p[2], 0.07); ctx.beginPath();
      ctx.moveTo(W.x, st.hor); ctx.lineTo(W.x + W.w, st.hor); ctx.lineTo(W.x + W.w * 0.4, st.keyTop); ctx.lineTo(W.x - W.w * 1.1, st.keyTop); ctx.fill();
      // spotlight cone + pool
      var sx = st.spot.x, cxp = st.px + st.pw * 0.42, spread = st.pw * 0.7;
      ctx.fillStyle = st.spotG; ctx.beginPath(); ctx.moveTo(sx - u * 0.02, st.spot.y); ctx.lineTo(sx + u * 0.02, st.spot.y); ctx.lineTo(cxp + spread, st.fy); ctx.lineTo(cxp - spread, st.fy); ctx.fill();
      sprE(ctx, p[4], cxp, st.fy, spread * 1.1, u * 0.05, 0.35);
      // reflection
      ctx.save(); ctx.translate(0, st.fy * 2); ctx.scale(1, -1); ctx.globalAlpha = 0.5;
      pianoPath(ctx, st.px, st.fy, st.pw); ctx.fillStyle = IM.mix(p[1], p[0], 0.2); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.fillStyle = st.reflFade; ctx.fillRect(0, st.fy, w, st.keyTop - st.fy);
      // ripples
      for (i = st.rips.length - 1; i >= 0; i--) {
        var rp2 = st.rips[i]; rp2.a += f.dt / 1.2; if (rp2.a > 1) { st.rips.splice(i, 1); continue; }
        ctx.strokeStyle = IM.rgba(p[4], 0.35 * (1 - rp2.a)); ctx.lineWidth = 1; ell(ctx, rp2.x, rp2.y, u * 0.12 * rp2.a, u * 0.025 * rp2.a); ctx.stroke();
      }
      // piano
      var ct = pianoPath(ctx, st.px, st.fy, st.pw);
      ctx.fillStyle = '#04060b'; ctx.fill();
      ctx.strokeStyle = IM.rgba(p[4], 0.28 + 0.2 * f.bass); ctx.lineWidth = 1; ctx.stroke();
      // lid sheen
      ctx.fillStyle = IM.rgba(p[3], 0.1); ctx.beginPath(); ctx.moveTo(st.px + 0.24 * st.pw, ct - 0.02 * st.pw); ctx.quadraticCurveTo(st.px + 0.45 * st.pw, ct - 0.42 * st.pw, st.px + 0.78 * st.pw, ct - 0.39 * st.pw); ctx.lineTo(st.px + 0.6 * st.pw, ct - 0.05 * st.pw); ctx.fill();
      // keyboard glow line
      ctx.fillStyle = IM.rgba(p[4], 0.6); ctx.fillRect(st.px - 0.02 * st.pw, st.fy - 0.19 * st.pw - 0.11 * st.pw * 0.62, 0.1 * st.pw, 1.2);
      // motes in the spot
      for (i = 0; i < 50; i++) {
        var m = st.motes[i]; m.y += f.dt * 0.015; if (m.y > 1) m.y -= 1;
        var my = IM.lerp(st.spot.y, st.fy, m.y), sp = m.y * spread;
        var mx = IM.lerp(sx, cxp, m.y) + (m.x - 0.5) * 2 * sp * 0.9 + Math.sin(t * 0.6 + m.p) * u * 0.01;
        ctx.fillStyle = IM.rgba('#ffffff', 0.35 * (0.5 + 0.5 * Math.sin(t * 1.7 + m.p))); ctx.fillRect(mx, my, 1.2, 1.2);
      }
      // light rings rising from the piano
      for (i = st.rings.length - 1; i >= 0; i--) {
        var rg = st.rings[i]; rg.a += f.dt / 2.2; if (rg.a > 1) { st.rings.splice(i, 1); continue; }
        var ry2 = rg.y - rg.a * (rg.y + 0) * 0.85, rr = u * (0.03 + rg.a * 0.16);
        ctx.strokeStyle = IM.rgba(rg.c, 0.6 * (1 - rg.a)); ctx.lineWidth = 1.5; ell(ctx, rg.x, ry2, rr, rr * 0.28); ctx.stroke();
        spr(ctx, rg.c, rg.x, ry2, rr * 0.6, 0.2 * (1 - rg.a));
      }
      // fog
      var fa = 0.06 + 0.16 * f.mid * (0.5 + f.energy * 0.5);
      for (i = 0; i < st.fog.length; i++) {
        var fg = st.fog[i]; fg.x += fg.v * f.dt * u * 0.02; if (fg.x < -u * 0.4) fg.x = w + u * 0.4; if (fg.x > w + u * 0.4) fg.x = -u * 0.4;
        sprE(ctx, IM.mix(p[3], p[2], 0.5), fg.x, st.fy, u * 0.45 * fg.s, u * 0.09, fa);
      }
      // 88-key strip
      var kt = st.keyTop, kw = w / st.nWhite;
      ctx.fillStyle = '#05060a'; ctx.fillRect(0, kt - 2, w, st.keyH + 2);
      for (i = 0; i < st.white.length; i++) {
        var wk = st.white[i], g = st.keys[wk.m - 21];
        ctx.fillStyle = g > 0.02 ? IM.mix('#d9deea', p[2], Math.min(1, g)) : '#cfd4e0';
        ctx.fillRect(wk.wi * kw + 0.4, kt, kw - 0.8, st.keyH);
        if (g > 0.05) spr(ctx, p[2], wk.wi * kw + kw / 2, kt, u * 0.05, g * 0.7);
      }
      for (i = 0; i < st.black.length; i++) {
        var bk = st.black[i], g2 = st.keys[bk.m - 21];
        ctx.fillStyle = g2 > 0.02 ? IM.mix('#111318', p[3], Math.min(1, g2)) : '#111318';
        ctx.fillRect(bk.wi * kw - kw * 0.32, kt, kw * 0.64, st.keyH * 0.6);
        if (g2 > 0.05) spr(ctx, p[3], bk.wi * kw, kt, u * 0.05, g2 * 0.7);
      }
      ctx.fillStyle = IM.rgba(p[2], 0.6); ctx.fillRect(0, kt - 2, w, 1);
      for (i = 0; i < 88; i++) st.keys[i] *= Math.exp(-f.dt / 0.35);
      done(ctx);
    }
  };
  rp.resize = reinit(rp);
  IM.defineScene(rp);

  /* =====================================================================
     STAGE — concert: truss, sweeping additive cones, band, crowd
     ===================================================================== */
  function person(ctx, x, fy, hh, o) {
    // generic silhouette, facing the audience. o: {head dx, armL, armR (angles), legSpread}
    o = o || {};
    var hr = hh * 0.075, sh = fy - hh * 0.8, hip = fy - hh * 0.45;
    ell(ctx, x + (o.hx || 0), fy - hh * 0.9 + (o.hy || 0), hr, hr * 1.1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - hh * 0.11, sh); ctx.lineTo(x + hh * 0.11, sh); ctx.lineTo(x + hh * 0.08, hip); ctx.lineTo(x - hh * 0.08, hip); ctx.closePath(); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineWidth = hh * 0.065; ctx.beginPath();
    var ls = o.leg || 0.07;
    ctx.moveTo(x - hh * 0.05, hip); ctx.lineTo(x - hh * ls, fy);
    ctx.moveTo(x + hh * 0.05, hip); ctx.lineTo(x + hh * ls, fy); ctx.stroke();
    ctx.lineWidth = hh * 0.05; ctx.beginPath();
    var al = o.armL === undefined ? 2.0 : o.armL, ar = o.armR === undefined ? 1.1 : o.armR, alen = hh * 0.34;
    ctx.moveTo(x - hh * 0.1, sh + hh * 0.02); ctx.lineTo(x - hh * 0.1 + Math.cos(al) * alen, sh + hh * 0.02 + Math.sin(al) * alen);
    ctx.moveTo(x + hh * 0.1, sh + hh * 0.02); ctx.lineTo(x + hh * 0.1 + Math.cos(ar) * alen, sh + hh * 0.02 + Math.sin(ar) * alen);
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  var stage = {
    id: 'stage', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u, i;
      st.mode = st.song.cat === 'band' ? 'band' : 'rock';
      st.trussY = h * 0.07; st.deckY = h * (h > w * 1.3 ? 0.6 : 0.62); st.crowdTop = h * (h > w * 1.3 ? 0.74 : 0.76);
      st.ph = Math.min(u * 0.32, (st.deckY - st.trussY) * 0.55); // performer height
      st.bgG = lin(0, 0, 0, st.deckY, [[0, IM.shade(pal[0], -0.3)], [1, IM.mix(pal[1], pal[0], 0.3)]]);
      st.deckG = lin(0, st.deckY, 0, st.crowdTop + u * 0.05, [[0, IM.mix(pal[1], '#000000', 0.2)], [1, '#050404']]);
      st.cols = [pal[2], pal[4], pal[3]];
      st.L = Math.hypot(w, h) * 1.05;
      st.coneG = st.cols.map(function (c) { return lin(0, 0, 0, st.L, [[0, IM.rgba(c, 0.55)], [0.5, IM.rgba(c, 0.18)], [1, IM.rgba(c, 0)]]); });
      st.fix = []; for (i = 0; i < 6; i++) st.fix.push({ x: w * (0.08 + i * 0.168), base: (i - 2.5) * 0.16, ph: i * 1.3 });
      st.heads = [];
      for (i = 0; i < 40; i++) {
        var yy = rng();
        st.heads.push({ x: rng.range(-0.05, 1.05) * w, y: st.crowdTop + u * 0.04 + yy * (h - st.crowdTop) * 0.75, r: u * (0.028 + yy * 0.022), jump: rng.chance(0.55), ph: rng() * TAU, hand: rng.chance(0.3) ? rng.sign() : 0, phone: false });
      }
      var cnt = 0; for (i = 0; i < 40 && cnt < 8; i++) if (st.heads[i].hand) { st.heads[i].phone = true; cnt++; }
      st.heads.sort(function (a, b) { return a.y - b.y; });
      st.conf = [];
      st.ci = 0; st.blind = 0; st.flashBell = [0, 0, 0]; st.headbang = 0;
      st.haze = []; for (i = 0; i < 6; i++) st.haze.push({ x: rng() * w, y: IM.lerp(st.trussY, st.deckY, rng.range(0.3, 0.9)), s: rng.range(0.6, 1.1), v: rng.range(-1, 1) });
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, e;
      for (i = 0; i < f.events.length; i++) {
        e = f.events[i];
        if (e.type === 'kick') { st.blind = 1; st.headbang = 1; if (f.chorus) for (var k = 0; k < 8 && st.conf.length < 80; k++) st.conf.push({ x: Math.random() * w, y: -5, vx: (Math.random() - 0.5) * u * 0.1, vy: u * (0.15 + Math.random() * 0.2), r: Math.random() * TAU, c: [p[2], p[3], p[4], '#ffffff'][(Math.random() * 4) | 0] }); }
        if (e.type === 'snare') st.ci = (st.ci + 1) % 3;
        if (e.type === 'stab') { var bi = (Math.random() * 3) | 0; st.flashBell[bi] = 1; st.flashBell[(bi + 1) % 3] = Math.max(st.flashBell[(bi + 1) % 3], 0.6); }
      }
      st.blind *= Math.exp(-f.dt / 0.12); st.headbang *= Math.exp(-f.dt / 0.15);
      for (i = 0; i < 3; i++) st.flashBell[i] *= Math.exp(-f.dt / 0.2);
      ctx.fillStyle = st.bgG; ctx.fillRect(0, 0, w, st.deckY);
      // back wall LED columns
      for (i = 0; i < 9; i++) {
        var lv = f.spectrum[(i * 5) % 48] / 255;
        ctx.fillStyle = IM.rgba(st.cols[(i + st.ci) % 3], 0.05 + 0.12 * lv);
        ctx.fillRect(w * (0.06 + i * 0.1), st.trussY + u * 0.1, w * 0.06, (st.deckY - st.trussY - u * 0.1) * (0.4 + 0.6 * lv));
      }
      // haze
      for (i = 0; i < st.haze.length; i++) {
        var hz = st.haze[i]; hz.x += hz.v * f.dt * u * 0.02; if (hz.x < -u * 0.3) hz.x = w + u * 0.3; if (hz.x > w + u * 0.3) hz.x = -u * 0.3;
        sprE(ctx, st.cols[(i + st.ci) % 3], hz.x, hz.y, u * 0.5 * hz.s, u * 0.22 * hz.s, 0.08 + 0.14 * f.bass);
      }
      // band
      var fy = st.deckY - u * 0.005, ph = st.ph, ink = '#030303', rim = IM.rgba(st.cols[st.ci], 0.55);
      ctx.fillStyle = ink; ctx.strokeStyle = ink;
      if (st.mode === 'rock') {
        // amp stacks
        for (var side = 0; side < 2; side++) {
          var ax = side ? w * 0.8 : w * 0.03, aw = w * 0.17, ah = ph * 0.38;
          for (var c2 = 0; c2 < 2; c2++) {
            var ay = fy - ah * (c2 + 1);
            ctx.fillStyle = '#0d0c0c'; ctx.fillRect(ax, ay, aw, ah - 2);
            ctx.strokeStyle = IM.rgba(p[3], 0.15); ctx.lineWidth = 1; ctx.strokeRect(ax + 0.5, ay + 0.5, aw - 1, ah - 3);
            for (var q = 0; q < 4; q++) { ell(ctx, ax + aw * (0.28 + (q % 2) * 0.44), ay + ah * (0.28 + ((q / 2) | 0) * 0.44), aw * 0.17 * (1 + 0.06 * f.kick), aw * 0.17 * (1 + 0.06 * f.kick)); ctx.fillStyle = '#1b1918'; ctx.fill(); ctx.stroke(); }
          }
          ctx.fillStyle = '#141212'; ctx.fillRect(ax, fy - ah * 2 - ah * 0.35, aw, ah * 0.33);
          ctx.fillStyle = p[2]; ctx.fillRect(ax + aw * 0.1, fy - ah * 2 - ah * 0.2, 2, 2);
          ctx.fillStyle = IM.rgba(p[3], 0.6); for (q = 0; q < 5; q++) ctx.fillRect(ax + aw * (0.35 + q * 0.11), fy - ah * 2 - ah * 0.2, 1.5, 1.5);
        }
        // drum riser + kit
        var rx = w / 2, rw = w * 0.36, rh = ph * 0.14, rtop = fy - rh;
        ctx.fillStyle = '#0b0a0a'; ctx.fillRect(rx - rw / 2, rtop, rw, rh);
        ctx.fillStyle = IM.rgba(p[2], 0.5); ctx.fillRect(rx - rw / 2, rtop, rw, 1.5);
        // drummer
        ctx.fillStyle = ink; ctx.strokeStyle = ink;
        var dh = ph * 0.75, arm = st.headbang;
        person(ctx, rx, rtop - dh * 0.05, dh * 0.95, { armL: -2.4 + arm * 0.9 - 0.5, armR: -0.7 - arm * 0.9 + 0.5, hy: arm * dh * 0.03 });
        var bdR = ph * 0.15;
        ell(ctx, rx, rtop - bdR, bdR, bdR); ctx.fillStyle = '#080707'; ctx.fill();
        ctx.strokeStyle = IM.rgba(p[2], 0.8); ctx.lineWidth = 2; ctx.stroke();
        ell(ctx, rx, rtop - bdR, bdR * 0.55, bdR * 0.55); ctx.strokeStyle = IM.rgba(p[4], 0.5 + 0.5 * f.kick); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#0a0909';
        ell(ctx, rx - bdR * 1.25, rtop - bdR * 1.7, bdR * 0.4, bdR * 0.28); ctx.fill();
        ell(ctx, rx + bdR * 1.25, rtop - bdR * 1.7, bdR * 0.4, bdR * 0.28); ctx.fill();
        ell(ctx, rx + bdR * 1.9, rtop - bdR * 0.7, bdR * 0.5, bdR * 0.4); ctx.fill();
        ctx.strokeStyle = IM.rgba(p[4], 0.7); ctx.lineWidth = 1.2;
        var cyms = [[-2.3, 2.6, 0.75], [2.4, 2.8, 0.8], [-1.9, 1.95, 0.5]];
        for (q = 0; q < 3; q++) {
          var cxm = rx + bdR * cyms[q][0], cym = rtop - bdR * cyms[q][1] - (q === 0 ? f.kick : f.snare) * 2;
          ctx.beginPath(); ctx.moveTo(cxm, cym); ctx.lineTo(cxm, rtop); ctx.strokeStyle = '#151313'; ctx.stroke();
          ell(ctx, cxm, cym, bdR * cyms[q][2], bdR * 0.08, q === 1 ? -0.12 : 0.1); ctx.fillStyle = IM.mix('#2a2214', p[4], 0.25 + 0.5 * f.high); ctx.fill();
        }
        // guitarist + bassist
        ctx.fillStyle = ink; ctx.strokeStyle = ink;
        var gx = [w * 0.27, w * 0.73];
        for (q = 0; q < 2; q++) {
          var bang = st.headbang * (q ? 1 : 0.8);
          person(ctx, gx[q], fy, ph, { armL: 1.9 - bang * 0.2, armR: 0.5, hy: bang * ph * 0.04, hx: q ? -2 : 2, leg: 0.12 });
          ctx.save(); ctx.translate(gx[q], fy - ph * 0.48); ctx.rotate(q ? 0.5 : -0.5);
          ell(ctx, q ? ph * 0.06 : -ph * 0.06, 0, ph * 0.1, ph * 0.075); ctx.fill();
          ctx.lineWidth = ph * 0.025; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(q ? -ph * 0.38 : ph * 0.38, 0); ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = rim; ctx.lineWidth = 1; ell(ctx, gx[q] + (q ? -2 : 2), fy - ph * 0.9 + bang * ph * 0.04, ph * 0.075, ph * 0.083); ctx.stroke(); ctx.strokeStyle = ink;
        }
      } else {
        // small kit at back + 3 horn players
        var kx = w / 2, kt = fy - ph * 0.3;
        ctx.fillStyle = '#0b0a0a'; ell(ctx, kx, kt + ph * 0.18, ph * 0.12, ph * 0.12); ctx.fill();
        ctx.strokeStyle = IM.rgba(p[2], 0.7); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = ink; ctx.strokeStyle = ink;
        var hx = [w * 0.22, w * 0.5, w * 0.78], kinds = ['trumpet', 'sax', 'trombone'];
        for (q = 0; q < 3; q++) {
          var X = hx[q], sway = Math.sin((f.beat + f.beatPhase) * Math.PI + q) * ph * 0.015, Ph = ph * (q === 1 ? 1.02 : 0.96);
          var mouthX = X + sway, mouthY = fy - Ph * 0.86, bell = null;
          ctx.fillStyle = ink; ctx.strokeStyle = ink;
          if (kinds[q] === 'trumpet') {
            person(ctx, X + sway, fy, Ph, { armL: -0.6, armR: -0.2, hy: -2 });
            ctx.lineWidth = Ph * 0.025; ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(mouthX + Ph * 0.3, mouthY - Ph * 0.14); ctx.stroke();
            bell = [mouthX + Ph * 0.33, mouthY - Ph * 0.155];
            ctx.beginPath(); ctx.moveTo(bell[0] - Ph * 0.04, bell[1] + Ph * 0.01); ctx.lineTo(bell[0] + Ph * 0.03, bell[1] - Ph * 0.06); ctx.lineTo(bell[0] + Ph * 0.05, bell[1] + Ph * 0.01); ctx.closePath(); ctx.fill();
          } else if (kinds[q] === 'sax') {
            person(ctx, X + sway, fy, Ph, { armL: 1.2, armR: 1.9 });
            ctx.lineWidth = Ph * 0.045; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mouthX, mouthY + Ph * 0.03);
            ctx.quadraticCurveTo(mouthX + Ph * 0.02, mouthY + Ph * 0.4, mouthX - Ph * 0.02, mouthY + Ph * 0.48);
            ctx.quadraticCurveTo(mouthX + Ph * 0.12, mouthY + Ph * 0.55, mouthX + Ph * 0.14, mouthY + Ph * 0.38); ctx.stroke(); ctx.lineCap = 'butt';
            bell = [mouthX + Ph * 0.14, mouthY + Ph * 0.36];
            ell(ctx, bell[0], bell[1], Ph * 0.045, Ph * 0.03); ctx.fill();
          } else {
            person(ctx, X + sway, fy, Ph, { armL: -0.3, armR: 0.2 });
            ctx.lineWidth = Ph * 0.018; ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(mouthX - Ph * 0.42, mouthY + Ph * 0.12);
            ctx.moveTo(mouthX, mouthY + Ph * 0.035); ctx.lineTo(mouthX - Ph * 0.42, mouthY + Ph * 0.155); ctx.stroke();
            bell = [mouthX + Ph * 0.1, mouthY - Ph * 0.06];
            ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(bell[0], bell[1]); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(bell[0] - Ph * 0.01, bell[1] + Ph * 0.05); ctx.lineTo(bell[0] + Ph * 0.05, bell[1] - Ph * 0.04); ctx.lineTo(bell[0] + Ph * 0.07, bell[1] + Ph * 0.03); ctx.closePath(); ctx.fill();
          }
          var fb = st.flashBell[q] + (f.chorus ? 0.25 * f.kick : 0);
          spr(ctx, p[0] === '#140A04' ? p[2] : p[4], bell[0], bell[1], ph * (0.12 + 0.2 * fb), 0.35 + 0.65 * fb);
          ctx.strokeStyle = rim; ctx.lineWidth = 1; ell(ctx, X + sway, fy - Ph * 0.9, Ph * 0.075, Ph * 0.083); ctx.stroke();
        }
      }
      // deck
      ctx.fillStyle = st.deckG; ctx.fillRect(0, st.deckY, w, h - st.deckY);
      ctx.fillStyle = IM.rgba(st.cols[st.ci], 0.6); ctx.fillRect(0, st.deckY, w, 1.5);
      // footlights
      for (i = 0; i < 7; i++) spr(ctx, st.cols[(i + st.ci) % 3], w * (0.07 + i * 0.143), st.deckY + u * 0.012, u * 0.04, 0.5);
      // cones (additive)
      ctx.globalCompositeOperation = 'lighter';
      var ca = 0.55 + 0.35 * f.energy, hw = 0.15;
      for (i = 0; i < 6; i++) {
        var fx = st.fix[i], ang = fx.base + Math.sin((f.beat + f.beatPhase) * Math.PI / 2 + fx.ph) * 0.32;
        ctx.save(); ctx.translate(fx.x, st.trussY + u * 0.03); ctx.rotate(ang);
        ctx.globalAlpha = ca; ctx.fillStyle = st.coneG[(i + st.ci) % 3];
        ctx.beginPath(); ctx.moveTo(-u * 0.01, 0); ctx.lineTo(u * 0.01, 0); ctx.lineTo(st.L * hw, st.L); ctx.lineTo(-st.L * hw, st.L); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      // blinders
      for (i = 0; i < 4; i++) spr(ctx, '#fff4dc', w * (0.2 + i * 0.2), st.trussY + u * 0.025, u * (0.06 + 0.12 * st.blind), 0.25 + 0.75 * st.blind);
      ctx.globalCompositeOperation = 'source-over';
      // truss
      ctx.strokeStyle = '#2b2b2e'; ctx.lineWidth = 1.5; var ty = st.trussY, th = u * 0.035;
      ctx.beginPath(); ctx.moveTo(0, ty - th / 2); ctx.lineTo(w, ty - th / 2); ctx.moveTo(0, ty + th / 2); ctx.lineTo(w, ty + th / 2);
      for (var tx = 0; tx < w; tx += th) { ctx.moveTo(tx, ty - th / 2); ctx.lineTo(tx + th / 2, ty + th / 2); ctx.lineTo(tx + th, ty - th / 2); }
      ctx.stroke();
      for (i = 0; i < 6; i++) { ctx.fillStyle = '#121214'; ctx.fillRect(st.fix[i].x - u * 0.018, ty + th * 0.3, u * 0.036, u * 0.03); spr(ctx, st.cols[(i + st.ci) % 3], st.fix[i].x, ty + u * 0.035, u * 0.025, 0.9); }
      // crowd
      for (i = 0; i < st.heads.length; i++) {
        var hd = st.heads[i], jy = hd.jump ? -st.headbang * hd.r * 0.9 * (f.energy + 0.2) : 0;
        var bx = hd.x + Math.sin(t * 1.5 + hd.ph) * hd.r * 0.15, by = hd.y + jy;
        ctx.fillStyle = '#020202';
        if (hd.hand) {
          var hxp = bx + hd.hand * hd.r * 1.3, hyp = by - hd.r * 3.2 + Math.sin(t * 4 + hd.ph) * hd.r * 0.3;
          ctx.strokeStyle = '#020202'; ctx.lineWidth = hd.r * 0.45; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + hd.hand * hd.r * 0.8, by + hd.r * 1.2); ctx.lineTo(hxp, hyp); ctx.stroke(); ctx.lineCap = 'butt';
          ell(ctx, hxp, hyp, hd.r * 0.35, hd.r * 0.42); ctx.fill();
          if (hd.phone) { ctx.fillStyle = '#e8f0ff'; ctx.fillRect(hxp - hd.r * 0.22, hyp - hd.r * 0.75, hd.r * 0.44, hd.r * 0.6); spr(ctx, '#cfe0ff', hxp, hyp - hd.r * 0.45, hd.r * 1.8, 0.35); ctx.fillStyle = '#020202'; }
        }
        ell(ctx, bx, by + hd.r * 1.6, hd.r * 1.8, hd.r * 1.1); ctx.fill();
        ell(ctx, bx, by, hd.r, hd.r * 1.1); ctx.fill();
        ctx.strokeStyle = IM.rgba(st.cols[(i + st.ci) % 3], 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, by, hd.r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
      // confetti
      for (i = st.conf.length - 1; i >= 0; i--) {
        var cf = st.conf[i]; cf.x += cf.vx * f.dt; cf.y += cf.vy * f.dt; cf.r += f.dt * 6;
        if (cf.y > h) { st.conf.splice(i, 1); continue; }
        ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.r); ctx.fillStyle = cf.c; ctx.fillRect(-u * 0.008, -u * 0.004 * Math.abs(Math.cos(cf.r)), u * 0.016, u * 0.008 * Math.abs(Math.cos(cf.r)) + 0.5); ctx.restore();
      }
      done(ctx);
    }
  };
  stage.resize = reinit(stage);
  IM.defineScene(stage);

  /* =====================================================================
     AURORA — curtains of light, star sky, mountains, lake reflection
     ===================================================================== */
  var aur = {
    id: 'aurora', kind: 'genre',
    init: function (w, h, rng, pal, song) {
      var st = base(w, h, rng, pal, song), u = st.u, i;
      st.lake = h * 0.7;
      st.skyG = lin(0, 0, 0, st.lake, [[0, IM.shade(pal[0], -0.4)], [0.6, pal[0]], [1, IM.mix(pal[1], pal[2], 0.15)]]);
      st.lakeG = lin(0, st.lake, 0, h, [[0, IM.rgba(pal[0], 0.35)], [1, IM.rgba(pal[0], 0.85)]]);
      var cols = [pal[3], pal[2], '#8E7BFF', IM.mix(pal[3], pal[4], 0.4)];
      st.cur = [];
      for (i = 0; i < 4; i++) {
        var c = IM.makeCanvas(4, 128), g = c.getContext('2d');
        var gr = g.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, IM.rgba(cols[i], 0)); gr.addColorStop(0.45, IM.rgba(cols[i], 0.18)); gr.addColorStop(0.85, IM.rgba(cols[i], 0.75)); gr.addColorStop(0.93, IM.rgba(IM.mix(cols[i], '#ffffff', 0.5), 0.9)); gr.addColorStop(1, IM.rgba(cols[i], 0));
        g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
        st.cur.push({ spr: c, base: rng.range(0.3, 0.46), amp: rng.range(0.03, 0.07), fq: rng.range(0.8, 1.8), ph: rng() * TAU, hf: rng.range(0.18, 0.3), sp: rng.range(0.15, 0.35) * rng.sign(), off: rng() * 10 });
      }
      st.pole = { x: w * 0.5, y: -h * 0.2 };
      st.stars = []; for (i = 0; i < 200; i++) { var sx = rng() * w * 1.6 - w * 0.3, sy = rng() * st.lake * 1.3 - h * 0.2; st.stars.push({ r: Math.hypot(sx - st.pole.x, sy - st.pole.y), a: Math.atan2(sy - st.pole.y, sx - st.pole.x), s: rng.range(0.5, 1.6), p: rng() * TAU }); }
      st.mts = [];
      for (var L = 0; L < 2; L++) { var pts = [], n = 14; for (i = 0; i <= n; i++) pts.push(st.lake - u * (L ? 0.06 : 0.12) * (0.3 + rng() * (i % 2 ? 0.6 : 1.4))); st.mts.push(pts); }
      st.flies = []; for (i = 0; i < 30; i++) st.flies.push({ x: rng() * w, y: st.lake - u * rng.range(-0.02, 0.15), p: rng() * TAU, v: rng.range(0.3, 1) });
      st.shoot = [];
      return st;
    },
    draw: function (ctx, st, f) {
      var w = st.w, h = st.h, u = st.u, p = st.pal, t = f.t, i, j;
      if (hasEv(f, 'bell') && st.shoot.length < 3) st.shoot.push({ x: Math.random() * w, y: Math.random() * st.lake * 0.35, a: 0, d: Math.random() < 0.5 ? 1 : -1 });
      ctx.fillStyle = st.skyG; ctx.fillRect(0, 0, w, st.lake + 1);
      // stars, slowly rotating
      var rot = t * 0.004;
      for (i = 0; i < st.stars.length; i++) {
        var s = st.stars[i], x = st.pole.x + Math.cos(s.a + rot) * s.r, y = st.pole.y + Math.sin(s.a + rot) * s.r;
        if (y > st.lake || x < 0 || x > w || y < 0) continue;
        ctx.fillStyle = IM.rgba('#ffffff', (0.35 + 0.5 * Math.abs(Math.sin(t * (0.6 + f.high * 2) + s.p))) * (1 - y / st.lake * 0.6));
        ctx.fillRect(x, y, s.s, s.s);
      }
      for (i = st.shoot.length - 1; i >= 0; i--) {
        var sh = st.shoot[i]; sh.a += f.dt; if (sh.a > 1) { st.shoot.splice(i, 1); continue; }
        var hx = sh.x + sh.d * sh.a * u * 0.5, hy = sh.y + sh.a * u * 0.25;
        ctx.strokeStyle = IM.rgba('#ffffff', 0.8 * Math.sin(sh.a * Math.PI)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - sh.d * u * 0.14, hy - u * 0.07); ctx.stroke();
      }
      // aurora curtains
      ctx.globalCompositeOperation = 'lighter';
      var N = f.lowTier ? 45 : 90, sw = w * 1.3 / N * 1.7, hb = 0.65 + 0.55 * f.bass;
      for (j = 0; j < st.cur.length; j++) {
        var c = st.cur[j], spd = c.sp * (0.6 + f.mid);
        for (i = 0; i < N; i++) {
          var q = i / (N - 1);
          x = -w * 0.15 + q * w * 1.3 + Math.sin(q * 5 + t * 0.25 + c.ph) * w * 0.05;
          var yb = h * c.base + Math.sin(q * c.fq * TAU + t * spd + c.ph) * h * c.amp + IM.noise2(q * 4 + c.off, t * 0.15) * h * 0.03;
          var n = 0.5 + 0.5 * IM.noise2(q * 6 + c.off, t * 0.2 + j);
          var hh = h * c.hf * hb * (0.45 + 0.75 * n);
          ctx.globalAlpha = Math.min(1, (0.2 + 0.6 * n) * (0.45 + 0.35 * hb));
          ctx.drawImage(c.spr, x, yb - hh, sw, hh * 1.08);
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // mountains
      for (var L = 0; L < 2; L++) {
        var pts = st.mts[L], n2 = pts.length - 1;
        ctx.beginPath(); ctx.moveTo(0, st.lake + 1);
        for (i = 0; i <= n2; i++) ctx.lineTo(i / n2 * w, pts[i]);
        ctx.lineTo(w, st.lake + 1); ctx.closePath();
        ctx.fillStyle = L ? IM.shade(p[0], -0.5) : IM.mix(p[1], p[0], 0.55); ctx.fill();
        if (!L) { ctx.strokeStyle = IM.rgba(p[3], 0.18); ctx.lineWidth = 1; ctx.stroke(); }
      }
      // reflection of everything above the lake (copy of the canvas, flipped, sliced ripples)
      var m = ctx.getTransform(), rh = h - st.lake, slices = 14, cv = ctx.canvas;
      ctx.save(); ctx.translate(0, st.lake * 2); ctx.scale(1, -1);
      for (i = 0; i < slices; i++) {
        var y0 = st.lake - rh * (i + 1) / slices, y1 = st.lake - rh * i / slices;
        var dx = Math.sin(t * 1.4 + i * 1.1) * u * 0.006 * (i / slices + 0.2);
        var sx = m.e, sy = y0 * m.d + m.f, swd = w * m.a, sh2 = (y1 - y0) * m.d;
        if (sy < 0) continue;
        ctx.drawImage(cv, sx, sy, swd, sh2, dx, y0, w, y1 - y0 + 0.5);
      }
      ctx.restore();
      ctx.fillStyle = st.lakeG; ctx.fillRect(0, st.lake, w, h - st.lake);
      ctx.strokeStyle = IM.rgba(p[4], 0.08); ctx.lineWidth = 1; ctx.beginPath();
      for (i = 0; i < 10; i++) { var ly = st.lake + rh * (0.08 + i * 0.09), lx = IM.fract(i * 0.37 + t * 0.01) * w; ctx.moveTo(lx, ly); ctx.lineTo(lx + u * (0.1 + i * 0.02), ly); }
      ctx.stroke();
      ctx.fillStyle = IM.rgba(p[3], 0.25); ctx.fillRect(0, st.lake, w, 1);
      // fireflies
      for (i = 0; i < st.flies.length; i++) {
        var fl = st.flies[i], fx = fl.x + Math.sin(t * 0.4 * fl.v + fl.p) * u * 0.05, fy = fl.y + Math.cos(t * 0.5 * fl.v + fl.p) * u * 0.02;
        var b = Math.max(0, Math.sin(t * 1.3 * fl.v + fl.p * 3));
        spr(ctx, IM.mix(p[3], '#ffe98a', 0.5), fx, fy, u * 0.02, 0.6 * b);
      }
      done(ctx);
    }
  };
  aur.resize = reinit(aur);
  IM.defineScene(aur);
})();
