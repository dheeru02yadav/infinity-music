/* 08b-scenes-sigma — rooftop, wolf, king, walker, eyes.
   Black / red / white silhouette scenes. Grain, vignette, flash, overlay particles and the
   one-liner are drawn by the shared layer (06-viscore), not here. All art is original. */
(function () {
  'use strict';
  var IM = window.IM;
  var TAU = Math.PI * 2;
  var RED = '#E10600', DRED = '#8A0000';

  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function dtOf(f) { return Math.min(0.05, Math.max(0, f.dt || 0.016)); }
  function hasEvent(f, type) {
    var ev = f.events || [];
    for (var i = 0; i < ev.length; i++) if (ev[i].type === type) return ev[i];
    return null;
  }
  function lastChorusStart(song) {
    var s = (song && song.sections) || [], b = -1;
    for (var i = 0; i < s.length; i++) if (s[i].name === 'chorus') b = s[i].startBar;
    return b;
  }
  /* fill a path twice: offset rim copy in rimColor, then the body on top */
  function rimFill(ctx, pathFn, dx, dy, rimColor, rimAlpha, body) {
    if (rimAlpha > 0.01) {
      ctx.save(); ctx.translate(dx, dy); pathFn(); ctx.globalAlpha = rimAlpha; ctx.fillStyle = rimColor; ctx.fill(); ctx.restore();
      ctx.globalAlpha = 1;
    }
    pathFn(); ctx.fillStyle = body; ctx.fill();
  }

  /* ---------- rain ---------- */
  function makeRain(rng, n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push({ x: rng(), y: rng(), l: rng.range(0.6, 1.4), s: rng.range(0.75, 1.25) });
    return a;
  }
  function drawRain(ctx, drops, n, f, w, h, slant, speed, len, color, alpha, lw) {
    var dt = dtOf(f);
    ctx.beginPath();
    for (var i = 0; i < n && i < drops.length; i++) {
      var d = drops[i];
      d.y += speed * d.s * dt; d.x += slant * speed * d.s * dt * (h / w);
      if (d.y > 1.05) { d.y -= 1.1; d.x = Math.random() * 1.3 - 0.15; }
      if (d.x > 1.1) d.x -= 1.25; else if (d.x < -0.15) d.x += 1.25;
      var x = d.x * w, y = d.y * h, L = len * d.l;
      ctx.moveTo(x, y); ctx.lineTo(x - slant * L, y - L);
    }
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = lw || 1; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /* ---------- hooded figure, seen from behind. Unit height, feet at y=0, top at y=-1 ---------- */
  function hoodBackPath(ctx, x, y, H, o) {
    var fl = o.flap || 0, la = o.legA || 0, lb = o.legB || 0, sw = (o.sway || 0) * 0.008;
    ctx.beginPath();
    ctx.save(); ctx.translate(x, y); ctx.scale(H, H);
    ctx.moveTo(0, -1);
    ctx.bezierCurveTo(0.05, -1.0, 0.076, -0.965, 0.076, -0.915);
    ctx.bezierCurveTo(0.076, -0.885, 0.071, -0.87, 0.064, -0.858);
    ctx.bezierCurveTo(0.09, -0.85, 0.13, -0.846, 0.15, -0.832);
    ctx.bezierCurveTo(0.17, -0.816, 0.176, -0.79, 0.176, -0.76);
    ctx.lineTo(0.182 + sw, -0.62); ctx.lineTo(0.18 + sw, -0.5);
    ctx.quadraticCurveTo(0.178 + sw, -0.452, 0.158 + sw, -0.45);
    ctx.lineTo(0.138, -0.49);
    ctx.quadraticCurveTo(0.142 + fl * 0.3, -0.35, 0.168 + fl, -0.235);
    ctx.quadraticCurveTo(0.1 + fl * 0.5, -0.215 + fl * 0.4, 0.06, -0.232);
    ctx.lineTo(0.056, -0.02 - la); ctx.lineTo(0.074, -la); ctx.lineTo(0.016, -la); ctx.lineTo(0.018, -0.2);
    ctx.lineTo(-0.018, -0.2);
    ctx.lineTo(-0.016, -lb); ctx.lineTo(-0.074, -lb); ctx.lineTo(-0.056, -0.02 - lb); ctx.lineTo(-0.06, -0.232);
    ctx.quadraticCurveTo(-0.1 + fl * 0.3, -0.222 - fl * 0.2, -0.168 + fl * 0.5, -0.235);
    ctx.quadraticCurveTo(-0.142 + fl * 0.2, -0.35, -0.138, -0.49);
    ctx.lineTo(-0.158 - sw, -0.45);
    ctx.quadraticCurveTo(-0.178 - sw, -0.452, -0.18 - sw, -0.5);
    ctx.lineTo(-0.182 - sw, -0.62); ctx.lineTo(-0.176, -0.76);
    ctx.bezierCurveTo(-0.176, -0.79, -0.17, -0.816, -0.15, -0.832);
    ctx.bezierCurveTo(-0.13, -0.846, -0.09, -0.85, -0.064, -0.858);
    ctx.bezierCurveTo(-0.071, -0.87, -0.076, -0.885, -0.076, -0.915);
    ctx.bezierCurveTo(-0.076, -0.965, -0.05, -1.0, 0, -1);
    ctx.closePath();
    ctx.restore();
  }

  /* ---------- howling wolf (sitting, head raised), unit height, paws at y=0, facing right ---------- */
  function wolfPath(ctx, x, y, S, flip) {
    ctx.beginPath();
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -S : S, S);
    ctx.moveTo(0.27, 0);                                              // front paw toe
    ctx.lineTo(0.135, 0); ctx.lineTo(0.138, -0.1);                    // front paw, leg back edge
    ctx.quadraticCurveTo(0.12, -0.14, 0.09, -0.07);                   // gap to hind foot
    ctx.lineTo(0.115, -0.025); ctx.lineTo(0.115, 0);                  // hind toe
    ctx.lineTo(-0.3, 0);                                              // haunch on the ground
    ctx.bezierCurveTo(-0.42, 0.0, -0.56, 0.0, -0.68, -0.035);         // tail along the rock
    ctx.lineTo(-0.66, -0.06); ctx.lineTo(-0.63, -0.065);
    ctx.bezierCurveTo(-0.56, -0.1, -0.5, -0.13, -0.42, -0.16);        // tail top -> rump
    ctx.bezierCurveTo(-0.45, -0.3, -0.37, -0.43, -0.27, -0.5);        // haunch -> back
    ctx.bezierCurveTo(-0.19, -0.56, -0.11, -0.63, -0.07, -0.72);      // shoulders
    ctx.lineTo(-0.095, -0.75); ctx.lineTo(-0.045, -0.79);             // neck ruff
    ctx.lineTo(-0.07, -0.82); ctx.lineTo(-0.015, -0.86);
    ctx.lineTo(-0.01, -0.93);                                         // back of skull
    ctx.lineTo(-0.045, -1.08); ctx.lineTo(0.04, -0.995);              // ear
    ctx.lineTo(0.05, -1.035); ctx.lineTo(0.085, -0.995);              // second ear
    ctx.quadraticCurveTo(0.13, -1.04, 0.3, -1.19);                    // brow + snout top
    ctx.lineTo(0.315, -1.175); ctx.lineTo(0.305, -1.155);             // nose
    ctx.lineTo(0.205, -1.075);                                        // gape (open mouth)
    ctx.lineTo(0.285, -1.085); ctx.lineTo(0.275, -1.065);             // lower jaw tip
    ctx.quadraticCurveTo(0.2, -1.0, 0.165, -0.975);                   // jaw underside
    ctx.bezierCurveTo(0.17, -0.9, 0.19, -0.83, 0.2, -0.78);           // throat
    ctx.lineTo(0.235, -0.74); ctx.lineTo(0.215, -0.7); ctx.lineTo(0.255, -0.66); ctx.lineTo(0.235, -0.62); // chest fur
    ctx.bezierCurveTo(0.285, -0.52, 0.27, -0.4, 0.225, -0.32);        // chest
    ctx.lineTo(0.215, -0.04); ctx.lineTo(0.27, 0);                    // front leg
    ctx.closePath();
    ctx.restore();
  }

  /* =========================================================== ROOFTOP */
  function rtBuild(st) {
    var w = st.w, h = st.h, ctx = IM.makeCanvas(1, 1).getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#000000'); g.addColorStop(0.4, '#060101'); g.addColorStop(0.66, '#2a0303'); g.addColorStop(0.8, '#140101'); g.addColorStop(1, '#050000');
    st.sky = g;
    st.ledgeY = h * 0.8; st.horizon = h * 0.7;
    st.figH = Math.min(h * 0.32, st.u * 0.78);
  }
  function rtInit(w, h, rng, pal, song) {
    var st = { w: w, h: h, u: Math.min(w, h), layers: [], gust: 0, flash: 0, lastL: -9, bolt: null, splash: [], fog: [] };
    var cfg = [[0.14, 0.38, '#3a0909', 0.05, 0.07], [0.06, 0.24, '#1c0505', 0.07, 0.1], [0.02, 0.09, '#060303', 0.1, 0.16]];
    for (var L = 0; L < 3; L++) {
      var c = cfg[L], x = -0.05, b = [];
      while (x < 1.05) {
        var bw = rng.range(c[3], c[4]), bh = rng.range(c[0], c[1]);
        var win = [];
        if (L < 2) {
          var cols = Math.max(2, Math.floor(bw * 40)), rows = Math.floor(bh * 40);
          for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) if (rng() < (L === 0 ? 0.06 : 0.11)) win.push([(i + 0.5) / cols, (j + 0.6) / rows, rng() < 0.25 ? 1 : 0, rng()]);
        }
        b.push({ x: x, w: bw, h: bh, win: win, ant: rng() < 0.3, beacon: false, ph: rng() * TAU });
        x += bw + rng.range(0, 0.015);
      }
      var top = b.slice().sort(function (a, z) { return z.h - a.h; });
      if (L < 2) for (var k = 0; k < 2 && k < top.length; k++) top[k].beacon = true;
      st.layers.push({ b: b, col: c[2] });
    }
    st.rain = makeRain(rng, 220);
    for (var s = 0; s < 30; s++) st.splash.push({ x: rng(), life: rng() });
    for (var q = 0; q < 3; q++) st.fog.push({ x: rng(), y: rng.range(0.55, 0.78), s: rng.range(0.6, 1.2), v: rng.range(0.008, 0.02) });
    st.tankX = rng.range(0.1, 0.2); st.antX = st.tankX + rng.range(0.14, 0.2);
    st.figX = rng.range(0.6, 0.7);
    rtBuild(st);
    return st;
  }
  function rtDraw(ctx, st, f) {
    var w = st.w, h = st.h, dt = dtOf(f), ly = st.ledgeY;
    st.gust = Math.max(0, st.gust - dt * 2.5); st.flash = Math.max(0, st.flash - dt * 3.2);
    if (hasEvent(f, 'kick')) {
      st.gust = 1;
      if (f.chorus && (f.beat % 4 === 0) && f.t - st.lastL > 2) {
        st.lastL = f.t; st.flash = 1;
        var bx = (0.15 + Math.random() * 0.7) * w, pts = [[bx, 0]], yy = 0;
        while (yy < st.horizon * 0.95) { yy += h * (0.04 + Math.random() * 0.05); bx += (Math.random() - 0.5) * w * 0.08; pts.push([bx, yy]); }
        st.bolt = pts;
      }
    }
    ctx.fillStyle = st.sky; ctx.fillRect(0, 0, w, h);
    // city glow at the horizon
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(IM.sprite(DRED, 64), -w * 0.2, st.horizon - h * 0.22, w * 1.4, h * 0.44);
    ctx.globalCompositeOperation = 'source-over';
    // lightning
    if (st.flash > 0) {
      ctx.fillStyle = 'rgba(255,225,220,' + (0.22 * st.flash).toFixed(3) + ')'; ctx.fillRect(0, 0, w, ly);
      if (st.bolt) {
        ctx.beginPath(); for (var bi = 0; bi < st.bolt.length; bi++) { var p = st.bolt[bi]; if (bi) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
        ctx.lineJoin = 'round';
        ctx.strokeStyle = RED; ctx.globalAlpha = 0.6 * st.flash; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = st.flash; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    // fog behind the near layer
    var fogA = 0.3 + 0.15 * f.mid;
    for (var fi = 0; fi < st.fog.length; fi++) {
      var fo = st.fog[fi]; fo.x += fo.v * dt * (0.6 + f.mid); if (fo.x > 1.4) fo.x = -0.6;
      ctx.globalAlpha = fogA; ctx.drawImage(IM.sprite('#4a0808', 64), (fo.x - 0.5) * w, fo.y * h - h * 0.08 * fo.s, w * 1.1 * fo.s, h * 0.16 * fo.s);
    }
    ctx.globalAlpha = 1;
    // skyline layers
    var glow = 0.55 + 0.45 * f.bass;
    for (var L = 0; L < 3; L++) {
      var lay = st.layers[L], base = L === 2 ? ly : st.horizon + h * (0.04 + L * 0.03);
      ctx.fillStyle = lay.col;
      for (var i = 0; i < lay.b.length; i++) {
        var b = lay.b[i], bx0 = b.x * w, bw = b.w * w, bt = base - b.h * h;
        ctx.fillRect(bx0, bt, bw + 0.6, ly - bt + 2);
        if (b.ant) ctx.fillRect(bx0 + bw * 0.5, bt - h * 0.03, 1, h * 0.03);
      }
      for (i = 0; i < lay.b.length; i++) {
        b = lay.b[i]; bx0 = b.x * w; bw = b.w * w; bt = base - b.h * h;
        var bh = b.h * h;
        for (var k = 0; k < b.win.length; k++) {
          var wn = b.win[k];
          var on = 0.6 + 0.4 * Math.sin(f.t * 0.7 + wn[3] * 30);
          ctx.fillStyle = wn[2] ? 'rgba(255,225,200,' + (0.45 * glow * on * (L ? 1 : 0.5)).toFixed(3) + ')' : 'rgba(225,20,10,' + (0.55 * glow * on * (L ? 1 : 0.6)).toFixed(3) + ')';
          ctx.fillRect(bx0 + wn[0] * bw - 1, bt + wn[1] * bh * 0.9, L ? 2 : 1.4, L ? 2.4 : 1.6);
        }
        ctx.fillStyle = lay.col;
        if (b.beacon) {
          var on2 = Math.sin(f.t * 3 + b.ph) > 0.2 ? 1 : 0.15;
          ctx.globalCompositeOperation = 'lighter';
          IM.drawSprite(ctx, RED, bx0 + bw * 0.5, bt - 2, 8 + 6 * f.bass, on2 * 0.9);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = on2 > 0.5 ? '#ff3a2a' : '#400000'; ctx.fillRect(bx0 + bw * 0.5 - 1, bt - 3, 2, 2);
          ctx.fillStyle = lay.col;
        }
      }
    }
    // ledge
    ctx.fillStyle = '#020202'; ctx.fillRect(0, ly, w, h - ly);
    ctx.fillStyle = '#2a0505'; ctx.fillRect(0, ly, w, 1.2);
    ctx.fillStyle = '#080808'; ctx.fillRect(0, ly + 1.2, w, Math.max(3, h * 0.012));
    // water tank on legs
    var tx = st.tankX * w, tw = Math.min(w * 0.14, h * 0.1), th = tw * 1.05, tb = ly - th * 0.55;
    ctx.fillStyle = '#030303';
    ctx.fillRect(tx - tw * 0.42, tb, 2, ly - tb); ctx.fillRect(tx + tw * 0.4, tb, 2, ly - tb); ctx.fillRect(tx - 1, tb, 2, ly - tb);
    ctx.beginPath(); ctx.moveTo(tx - tw * 0.5, tb); ctx.lineTo(tx - tw * 0.5, tb - th); ctx.lineTo(tx, tb - th * 1.35); ctx.lineTo(tx + tw * 0.5, tb - th); ctx.lineTo(tx + tw * 0.5, tb); ctx.closePath();
    ctx.fillStyle = '#1a0202'; ctx.save(); ctx.translate(1.5, 0); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#030303'; ctx.fill();
    ctx.fillStyle = '#0d0d0d'; for (var bnd = 1; bnd < 4; bnd++) ctx.fillRect(tx - tw * 0.5, tb - th * bnd / 4, tw, 1);
    // antenna
    var ax = st.antX * w, ah = Math.min(h * 0.3, st.u * 0.55);
    ctx.fillStyle = '#030303'; ctx.fillRect(ax - 1, ly - ah, 2, ah);
    ctx.fillRect(ax - ah * 0.12, ly - ah * 0.78, ah * 0.24, 1.5); ctx.fillRect(ax - ah * 0.08, ly - ah * 0.6, ah * 0.16, 1.5);
    ctx.beginPath(); ctx.moveTo(ax, ly - ah * 0.5); ctx.lineTo(ax - ah * 0.15, ly); ctx.moveTo(ax, ly - ah * 0.5); ctx.lineTo(ax + ah * 0.15, ly);
    ctx.strokeStyle = '#050505'; ctx.lineWidth = 1; ctx.stroke();
    var aon = Math.sin(f.t * 2.2) > 0 ? 1 : 0.2;
    ctx.globalCompositeOperation = 'lighter'; IM.drawSprite(ctx, RED, ax, ly - ah, 10, aon); ctx.globalCompositeOperation = 'source-over';
    // hooded figure at the edge
    var fx = st.figX * w, H = st.figH;
    var flap = (0.025 + 0.05 * f.bass) * Math.sin(f.t * 6.5 + Math.sin(f.t * 2.3) * 2) + 0.03 + 0.04 * st.gust;
    var fig = function () { hoodBackPath(ctx, fx, ly + 1, H, { flap: flap, sway: Math.sin(f.t * 1.3) }); };
    rimFill(ctx, fig, -1.2, -0.5, RED, 0.75, '#000000');
    if (st.flash > 0) { ctx.save(); ctx.translate(1.2, -0.6); fig(); ctx.restore(); ctx.globalAlpha = 0.6 * st.flash; ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; fig(); ctx.fillStyle = '#000'; ctx.fill(); }
    // rain
    var n = f.lowTier ? 130 : 220, slant = 0.22 + 0.25 * st.gust;
    drawRain(ctx, st.rain, n, f, w, h, slant, 1.5 + 0.6 * st.gust, h * 0.035, '#ffffff', 0.08 + 0.16 * f.high + 0.15 * st.flash, 0.8);
    // splashes on the ledge
    ctx.beginPath();
    for (var s = 0; s < st.splash.length; s++) {
      var sp = st.splash[s]; sp.life -= dt * 3;
      if (sp.life <= 0) { sp.life = 1; sp.x = Math.random(); }
      var sx = sp.x * w, r = (1 - sp.life) * 4 + 1;
      ctx.moveTo(sx - r, ly - r * 0.6); ctx.lineTo(sx - r * 0.3, ly); ctx.moveTo(sx + r, ly - r * 0.6); ctx.lineTo(sx + r * 0.3, ly);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  IM.defineScene({ id: 'rooftop', kind: 'sigma', init: rtInit, draw: rtDraw, resize: function (st, w, h) { st.w = w; st.h = h; st.u = Math.min(w, h); rtBuild(st); } });

  /* =========================================================== WOLF */
  function wfBuild(st) {
    var w = st.w, h = st.h, u = st.u, ctx = IM.makeCanvas(1, 1).getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#000000'); g.addColorStop(0.45, '#0e0000'); g.addColorStop(0.78, '#260202'); g.addColorStop(1, '#070000');
    st.sky = g;
    st.R = 0.34 * u; st.mx = w * 0.5; st.my = h * 0.48;
    var R = st.R, mg = ctx.createRadialGradient(-0.3 * R, -0.35 * R, 0.05 * R, 0, 0, R);
    mg.addColorStop(0, '#ff5a32'); mg.addColorStop(0.45, '#e81a08'); mg.addColorStop(0.85, '#a00000'); mg.addColorStop(1, '#6a0000');
    st.moonGrad = mg;
    st.summit = [w * 0.64, h * 0.72];
    st.wolfS = 0.3 * u * 1.0;
    var cliff = [[w * 0.3, h], [w * 0.38, h * 0.92], [w * 0.45, h * 0.86], [w * 0.5, h * 0.84], [w * 0.55, h * 0.77], [w * 0.6, h * 0.735],
      [w * 0.64, h * 0.72], [w * 0.71, h * 0.725], [w * 0.76, h * 0.76], [w * 0.84, h * 0.78], [w * 0.92, h * 0.8], [w * 1.02, h * 0.79], [w * 1.02, h]];
    st.cliff = cliff;
    st.pines = [];
    for (var L = 0; L < 2; L++) {
      var x = -0.04;
      while (x < 1.06) {
        var ph = (L ? 0.11 + st.rng() * 0.08 : 0.08 + st.rng() * 0.06) * h;
        st.pines.push([L, x * w, ph, ph * 0.36, L ? 0 : h * 0.035]);
        x += (ph * 0.36 / w) * (L ? 1.3 : 1.0) + st.rng() * 0.03;
      }
    }
    st.pines.sort(function (a, b) { return a[0] - b[0]; });
  }
  function wfInit(w, h, rng, pal, song) {
    var st = { w: w, h: h, u: Math.min(w, h), rng: rng, stars: [], craters: [], clouds: [], embers: [], puffs: [], rings: [] };
    for (var i = 0; i < 40; i++) st.stars.push([rng(), rng() * 0.6, rng.range(0.4, 1.4), rng() * TAU]);
    for (i = 0; i < 9; i++) st.craters.push([rng.range(-0.6, 0.6), rng.range(-0.6, 0.6), rng.range(0.06, 0.18)]);
    for (i = 0; i < 5; i++) st.clouds.push({ y: rng.range(-0.7, 0.75), len: rng.range(1.2, 2.4), th: rng.range(0.07, 0.15), x: rng.range(-1.5, 1.5), v: rng.range(0.03, 0.07) * rng.sign() });
    for (i = 0; i < 70; i++) st.embers.push({ x: rng(), y: rng(), v: rng.range(0.03, 0.09), s: rng.range(0.6, 1.8), ph: rng() * TAU });
    st.lastChorus = lastChorusStart(song);
    wfBuild(st);
    return st;
  }
  function wfDraw(ctx, st, f) {
    var w = st.w, h = st.h, dt = dtOf(f), R = st.R;
    ctx.fillStyle = st.sky; ctx.fillRect(0, 0, w, h);
    // stars
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < st.stars.length; i++) {
      var s = st.stars[i], a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(f.t * 1.7 + s[3])) * (0.6 + 0.8 * f.high);
      ctx.globalAlpha = cl(a, 0, 1); ctx.fillRect(s[0] * w, s[1] * h, s[2], s[2]);
    }
    ctx.globalAlpha = 1;
    // halo + moon
    var sc = 1 + 0.06 * f.bass;
    ctx.globalCompositeOperation = 'lighter';
    IM.drawSprite(ctx, RED, st.mx, st.my, R * 2.1 * (1 + 0.15 * f.bass), 0.45 + 0.25 * f.bass);
    ctx.globalCompositeOperation = 'source-over';
    if (hasEvent(f, 'kick')) st.rings.push(0);
    ctx.save(); ctx.translate(st.mx, st.my); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = st.moonGrad; ctx.fill();
    ctx.fillStyle = 'rgba(80,0,0,0.33)';
    for (i = 0; i < st.craters.length; i++) { var c = st.craters[i]; ctx.beginPath(); ctx.arc(c[0] * R, c[1] * R, c[2] * R, 0, TAU); ctx.fill(); }
    // cloud bands
    for (i = 0; i < st.clouds.length; i++) {
      var cb = st.clouds[i]; cb.x += cb.v * dt * (0.5 + 1.5 * f.mid);
      if (cb.x > 2.2) cb.x = -2.2; if (cb.x < -2.2) cb.x = 2.2;
      ctx.fillStyle = 'rgba(8,0,0,0.88)';
      for (var k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.ellipse((cb.x + (k - 1) * cb.len * 0.3) * R, (cb.y + (k === 1 ? -cb.th * 0.4 : 0)) * R, cb.len * 0.3 * R, cb.th * R * (k === 1 ? 1.2 : 0.8), 0, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    for (i = st.rings.length - 1; i >= 0; i--) {
      st.rings[i] += dt * 1.6; var rr = st.rings[i];
      if (rr > 1) { st.rings.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(st.mx, st.my, R * sc * (1.04 + 0.5 * rr), 0, TAU);
      ctx.strokeStyle = 'rgba(255,60,30,' + (0.5 * (1 - rr)).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
    }
    // far hill (left)
    ctx.fillStyle = '#0e0101';
    ctx.beginPath(); ctx.moveTo(-2, h); ctx.lineTo(-2, h * 0.84); ctx.quadraticCurveTo(w * 0.12, h * 0.78, w * 0.24, h * 0.8); ctx.quadraticCurveTo(w * 0.36, h * 0.83, w * 0.48, h * 0.88); ctx.lineTo(w * 0.48, h); ctx.fill();
    if (f.chorus && st.lastChorus >= 0 && f.bar >= st.lastChorus) {
      wolfPath(ctx, w * 0.17, h * 0.79, st.wolfS * 0.32, false); ctx.fillStyle = '#000'; ctx.fill();
    }
    // cliff with rim light
    var cliffPath = function () { ctx.beginPath(); for (var j = 0; j < st.cliff.length; j++) { var p = st.cliff[j]; if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.closePath(); };
    rimFill(ctx, cliffPath, 0, -1.5, RED, 0.5, '#000000');
    // wolf with red rim
    var wx = st.summit[0], wy = st.summit[1] + 1, S = st.wolfS;
    rimFill(ctx, function () { wolfPath(ctx, wx, wy, S, false); }, -1.4, -0.6, RED, 0.9, '#000000');
    // breath mist in chorus
    if (f.chorus && hasEvent(f, 'kick')) st.puffs.push({ x: wx + S * 0.19, y: wy - S * 1.11, a: 1 });
    ctx.globalCompositeOperation = 'lighter';
    for (i = st.puffs.length - 1; i >= 0; i--) {
      var pf = st.puffs[i]; pf.a -= dt * 0.8; pf.x += dt * S * 0.18; pf.y -= dt * S * 0.35;
      if (pf.a <= 0) { st.puffs.splice(i, 1); continue; }
      IM.drawSprite(ctx, '#ffd8d0', pf.x, pf.y, S * (0.08 + 0.18 * (1 - pf.a)), 0.22 * pf.a);
    }
    ctx.globalCompositeOperation = 'source-over';
    // pines (tiered silhouettes)
    ctx.fillStyle = '#1c0202'; ctx.fillRect(0, h * 0.962, w, h * 0.04);
    for (i = 0; i < st.pines.length; i++) {
      var pn = st.pines[i], px = pn[1], ph = pn[2], pw = pn[3], by = h + 2 - pn[4];
      ctx.fillStyle = pn[0] ? '#000000' : '#1c0202';
      ctx.beginPath();
      var tiers = 5;
      for (var t = 0; t < tiers; t++) {
        var ty = by - ph + ph * t / tiers * 0.95, bw = pw * (0.3 + 0.7 * (t + 1) / tiers) * 0.5, byy = ty + ph * 0.3;
        ctx.moveTo(px, ty); ctx.lineTo(px + bw, byy); ctx.lineTo(px + bw * 0.35, byy - ph * 0.03); ctx.lineTo(px - bw * 0.35, byy - ph * 0.03); ctx.lineTo(px - bw, byy); ctx.closePath();
      }
      ctx.rect(px - pw * 0.04, by - ph * 0.2, pw * 0.08, ph * 0.2 + 2);
      ctx.fill();
    }
    ctx.fillStyle = '#000000'; ctx.fillRect(0, h * 0.985, w, h * 0.02);
    // embers
    ctx.globalCompositeOperation = 'lighter';
    var ne = f.lowTier ? 42 : 70;
    for (i = 0; i < ne; i++) {
      var e = st.embers[i]; e.y -= e.v * dt * (1 + f.energy); if (e.y < -0.02) { e.y = 1.02; e.x = Math.random(); }
      var ex = (e.x + 0.02 * Math.sin(f.t * 1.5 + e.ph)) * w, ey = e.y * h, tw = 0.5 + 0.5 * Math.sin(f.t * 6 + e.ph * 3);
      var al = (0.35 + 0.5 * tw * (0.4 + f.high)) * cl(e.y * 2, 0, 1);
      IM.drawSprite(ctx, i % 3 ? RED : '#ff7a3a', ex, ey, 3 + e.s * 2.5, al * 0.7);
      ctx.fillStyle = '#ffb08a'; ctx.globalAlpha = al; ctx.fillRect(ex - 0.5, ey - 0.5, e.s, e.s); ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  IM.defineScene({ id: 'wolf', kind: 'sigma', init: wfInit, draw: wfDraw, resize: function (st, w, h) { st.w = w; st.h = h; st.u = Math.min(w, h); wfBuild(st); } });

  /* =========================================================== KING */
  var KING = [[0, 0.22], [0.035, 0.22], [0.05, 0.19], [0.066, 0.205], [0.085, 0.17], [0.105, 0.13], [0.14, 0.112], [0.3, 0.088], [0.45, 0.072],
    [0.545, 0.066], [0.565, 0.112], [0.592, 0.112], [0.608, 0.076], [0.64, 0.084], [0.7, 0.118], [0.735, 0.135], [0.755, 0.118], [0.77, 0.08], [0.785, 0.045], [0.795, 0.035]];
  var PAWN = [[0, 0.2], [0.05, 0.2], [0.08, 0.15], [0.12, 0.13], [0.36, 0.075], [0.42, 0.13], [0.46, 0.13], [0.48, 0.07]];
  function lathe(ctx, prof, H, headR) {
    // right side up, smoothed with midpoint quadratics; mirrored back down
    ctx.beginPath();
    ctx.moveTo(-prof[0][1] * H, 0); ctx.lineTo(prof[0][1] * H, 0);
    var i, p, q;
    for (i = 1; i < prof.length; i++) { p = prof[i - 1]; q = prof[i]; ctx.quadraticCurveTo(p[1] * H, -p[0] * H, (p[1] + q[1]) * 0.5 * H, -(p[0] + q[0]) * 0.5 * H); }
    var last = prof[prof.length - 1];
    if (headR) { ctx.lineTo(last[1] * H, -last[0] * H); ctx.arc(0, -(last[0] + headR * 0.85) * H, headR * H, Math.PI * 0.62, Math.PI * 2.38, true); }
    ctx.lineTo(-last[1] * H, -last[0] * H);
    for (i = prof.length - 1; i > 0; i--) { p = prof[i]; q = prof[i - 1]; ctx.quadraticCurveTo(-p[1] * H, -p[0] * H, -(p[1] + q[1]) * 0.5 * H, -(p[0] + q[0]) * 0.5 * H); }
    ctx.closePath();
  }
  function kingPath(ctx, H) {
    lathe(ctx, KING, H, 0);
    // cross
    ctx.rect(-0.022 * H, -1.0 * H, 0.044 * H, 0.21 * H);
    ctx.rect(-0.075 * H, -0.93 * H, 0.15 * H, 0.04 * H);
  }
  function kgBuild(st) {
    var w = st.w, h = st.h, ctx = IM.makeCanvas(1, 1).getContext('2d');
    st.hy = h * 0.52; st.F = h * 0.5; st.cam = 1.25; st.zk = 4.2;
    st.base = st.hy + st.cam * st.F / st.zk;
    st.H = Math.min(h * 0.5, w * 1.05, (st.base - h * 0.12));
    var g = ctx.createLinearGradient(0, 0, 0, st.hy);
    g.addColorStop(0, '#000000'); g.addColorStop(0.7, '#090000'); g.addColorStop(1, '#1e0101');
    st.bg = g;
    var kg = ctx.createLinearGradient(-0.22 * st.H, 0, 0.22 * st.H, 0);
    kg.addColorStop(0, '#000000'); kg.addColorStop(0.6, '#040404'); kg.addColorStop(1, '#1c0303');
    st.kingGrad = kg;
    var cg = ctx.createLinearGradient(0, 0, 0, st.base);
    cg.addColorStop(0, 'rgba(255,255,255,0.0)'); cg.addColorStop(0.25, 'rgba(255,240,235,0.07)'); cg.addColorStop(1, 'rgba(255,240,235,0.16)');
    st.coneGrad = cg;
  }
  function kgInit(w, h, rng, pal, song) {
    var st = { w: w, h: h, u: Math.min(w, h), pawns: [], dust: [], smoke: [], rip: 0, ripR: 0, ripOn: false };
    var np = rng.int(3, 5);
    for (var i = 0; i < np; i++) st.pawns.push({ x: rng.sign() * rng.range(0.8, 2.2), z: rng.range(2.2, 4.8), dir: rng.sign(), rot: rng.range(-0.15, 0.15) });
    st.pawns.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < 80; i++) st.dust.push({ x: rng(), y: rng(), v: rng.range(0.005, 0.02), s: rng.range(0.6, 1.6), ph: rng() * TAU });
    for (i = 0; i < 6; i++) st.smoke.push({ x: rng(), s: rng.range(0.6, 1.3), v: rng.range(0.01, 0.03) * rng.sign() });
    kgBuild(st);
    return st;
  }
  function kgDraw(ctx, st, f) {
    var w = st.w, h = st.h, dt = dtOf(f), cx = w * 0.5, hy = st.hy, F = st.F, cam = st.cam;
    var brk = f.section === 'break';
    if (hasEvent(f, 'kick')) { st.ripOn = true; st.ripR = 0; st.rip = 1; }
    if (st.ripOn) { st.ripR += dt * 9; st.rip = Math.max(0, st.rip - dt * 1.2); if (st.rip <= 0) st.ripOn = false; }
    var push = 1 + 0.1 * cl(f.t / 160, 0, 1);
    ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, st.base); ctx.scale(push, push); ctx.translate(-cx, -st.base);
    // floor
    ctx.fillStyle = '#030303'; ctx.fillRect(-w, hy, w * 3, h);
    var cols = 7, z0 = 1.2, z1 = 14;
    for (var zi = Math.floor(z1); zi >= Math.floor(z0); zi--) {
      var za = zi, zb = zi + 1;
      var ya = hy + cam * F / zb, yb = hy + cam * F / za;
      for (var xi = -cols; xi < cols; xi++) {
        var dark = ((xi + zi) & 1) === 0;
        var d = Math.sqrt((xi + 0.5) * (xi + 0.5) + (zi + 0.5 - st.zk) * (zi + 0.5 - st.zk));
        var rp = st.ripOn ? st.rip * Math.exp(-(d - st.ripR) * (d - st.ripR) * 1.2) : 0;
        var near = Math.exp(-d * 0.35);
        var lv = (dark ? 4 : 20) * (brk ? 0.5 : 1) + near * (dark ? 6 : 26) * (0.6 + 0.6 * f.bass) * (brk ? 0.3 : 1);
        var rr = lv + rp * 70, gg = lv * 0.92 + rp * 8, bb = lv * 0.9 + rp * 6;
        ctx.fillStyle = 'rgb(' + (rr | 0) + ',' + (gg | 0) + ',' + (bb | 0) + ')';
        ctx.beginPath();
        ctx.moveTo(cx + xi * F / zb, ya); ctx.lineTo(cx + (xi + 1) * F / zb, ya); ctx.lineTo(cx + (xi + 1) * F / za, yb); ctx.lineTo(cx + xi * F / za, yb);
        ctx.closePath(); ctx.fill();
      }
    }
    // horizon fog line
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(IM.sprite(DRED, 64), -w * 0.2, hy - h * 0.06, w * 1.4, h * 0.12);
    ctx.globalCompositeOperation = 'source-over';
    // spotlight cone
    var H = st.H, spot = (brk ? 0.25 : 0.75 + 0.35 * f.bass);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = cl(spot, 0, 1.2) * 0.9;
    ctx.beginPath(); ctx.moveTo(cx - w * 0.03, -2); ctx.lineTo(cx + w * 0.03, -2); ctx.lineTo(cx + H * 0.42, st.base); ctx.lineTo(cx - H * 0.42, st.base); ctx.closePath();
    ctx.fillStyle = st.coneGrad; ctx.fill();
    ctx.globalAlpha = cl(spot, 0, 1) * 0.55;
    ctx.save(); ctx.translate(cx, st.base); ctx.scale(1, 0.22); IM.drawSprite(ctx, '#fff0ea', 0, 0, H * 0.55); ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // pawns (behind king first, then front)
    for (var pi = 0; pi < st.pawns.length; pi++) {
      var pw = st.pawns[pi];
      // lying pawn: rotate so axis is horizontal, lift by base radius so it rests on the floor
      var sy = hy + cam * F / pw.z, s = F / pw.z * 1.3, px = cx + pw.x * F / pw.z;
      ctx.save(); ctx.translate(px, sy - 0.19 * s); ctx.rotate(pw.dir * Math.PI / 2 + pw.rot);
      ctx.fillStyle = '#2a0303'; ctx.save(); ctx.translate(0, 0); ctx.scale(1.04, 1.04); lathe(ctx, PAWN, s, 0.1); ctx.fill(); ctx.restore();
      lathe(ctx, PAWN, s, 0.1); ctx.fillStyle = '#020202'; ctx.fill();
      ctx.restore();
    }
    // the king
    var rim = (brk ? 1 : 0.55) + 0.45 * f.kick;
    ctx.save(); ctx.translate(cx, st.base + 1);
    // contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.beginPath(); ctx.ellipse(0, 0, H * 0.3, H * 0.04, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(2.6, -0.5); kingPath(ctx, H); ctx.fillStyle = RED; ctx.globalAlpha = cl(rim, 0, 1); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(-1.2, -0.5); kingPath(ctx, H); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = brk ? 0.05 : 0.18 * spot; ctx.fill(); ctx.restore();
    ctx.globalAlpha = 1;
    kingPath(ctx, H); ctx.fillStyle = st.kingGrad; ctx.fill();
    if (f.chorus) {
      ctx.globalCompositeOperation = 'lighter';
      IM.drawSprite(ctx, RED, 0, -0.82 * H, H * (0.22 + 0.12 * f.bass), 0.55 + 0.35 * f.kick);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    ctx.restore(); // push-in
    // red sweep in chorus
    if (f.chorus) {
      var ang = Math.PI * 0.5 + Math.sin(f.t * 0.9) * 0.55;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16;
      ctx.beginPath(); ctx.moveTo(w * 0.5, -h * 0.05);
      ctx.lineTo(w * 0.5 + Math.cos(ang - 0.07) * h * 1.5, -h * 0.05 + Math.sin(ang - 0.07) * h * 1.5);
      ctx.lineTo(w * 0.5 + Math.cos(ang + 0.07) * h * 1.5, -h * 0.05 + Math.sin(ang + 0.07) * h * 1.5);
      ctx.closePath(); ctx.fillStyle = RED; ctx.fill();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // smoke along the floor
    for (var si = 0; si < st.smoke.length; si++) {
      var sm = st.smoke[si]; sm.x += sm.v * dt; if (sm.x > 1.3) sm.x = -0.3; if (sm.x < -0.3) sm.x = 1.3;
      ctx.globalAlpha = 0.35; ctx.drawImage(IM.sprite('#3a0606', 64), sm.x * w - w * 0.35 * sm.s, st.base - h * 0.06, w * 0.7 * sm.s, h * 0.12);
    }
    ctx.globalAlpha = 1;
    // dust in the cone
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff';
    var nd = f.lowTier ? 48 : 80;
    for (var di = 0; di < nd; di++) {
      var ds = st.dust[di]; ds.y += ds.v * dt; if (ds.y > 1) ds.y = 0;
      var yy = ds.y * st.base, half = w * 0.03 + (H * 0.42 - w * 0.03) * ds.y;
      var xx = cx + (ds.x * 2 - 1) * half + Math.sin(f.t * 0.6 + ds.ph) * 4;
      var tw = 0.5 + 0.5 * Math.sin(f.t * 3 + ds.ph * 5);
      ctx.globalAlpha = cl((0.15 + 0.5 * tw * f.high) * spot, 0, 1); ctx.fillRect(xx, yy, ds.s, ds.s);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  IM.defineScene({ id: 'king', kind: 'sigma', init: kgInit, draw: kgDraw, resize: function (st, w, h) { st.w = w; st.h = h; st.u = Math.min(w, h); kgBuild(st); } });

  /* =========================================================== WALKER */
  function wkBuild(st) {
    var w = st.w, h = st.h, ctx = IM.makeCanvas(1, 1).getContext('2d');
    st.vx = w * 0.5; st.vy = h * 0.47; st.F = Math.min(w, h * 0.8) * 0.5; st.cam = 1.0;
    var g = ctx.createLinearGradient(0, 0, 0, st.vy);
    g.addColorStop(0, '#000000'); g.addColorStop(1, '#1a0303'); st.sky = g;
    var gr = ctx.createLinearGradient(0, st.vy, 0, h);
    gr.addColorStop(0, '#2a0505'); gr.addColorStop(0.3, '#120303'); gr.addColorStop(1, '#0a0606'); st.ground = gr;
    var lw = ctx.createLinearGradient(0, 0, st.vx, 0);
    lw.addColorStop(0, '#0a0606'); lw.addColorStop(0.7, '#1e0808'); lw.addColorStop(1, '#3a0a0a'); st.wallL = lw;
    var rw = ctx.createLinearGradient(w, 0, st.vx, 0);
    rw.addColorStop(0, '#0a0606'); rw.addColorStop(0.7, '#1e0808'); rw.addColorStop(1, '#3a0a0a'); st.wallR = rw;
    st.figH = Math.min(h * 0.28, st.u * 0.7);
    st.feetY = h * 0.83;
  }
  function wkInit(w, h, rng, pal, song) {
    var st = { w: w, h: h, u: Math.min(w, h), neon: [], posts: [], rip: [], car: null, nextCar: rng.range(3, 7), rng: rng };
    for (var i = 0; i < 16; i++) st.neon.push({ z: 1 + i * 2.6 + rng.range(0, 1.5), side: i % 2 ? 1 : -1, y0: rng.range(0.9, 2.6), len: rng.range(0.4, 1.4), vert: rng() < 0.6, red: rng() < 0.7, fl: 1, ph: rng() * TAU });
    for (i = 0; i < 6; i++) st.posts.push({ z: 2 + i * 6, side: i % 2 ? 1 : -1 });
    st.wins = [];
    for (i = 0; i < 70; i++) st.wins.push({ z: rng.range(1, 42), Y: 1.4 + rng.int(0, 4) * 1.1, side: rng.sign(), lit: rng() < 0.35 ? (rng() < 0.3 ? 2 : 1) : 0 });
    st.rain = makeRain(rng, 160);
    for (i = 0; i < 40; i++) st.rip.push({ x: rng(), y: rng(), a: rng() });
    wkBuild(st);
    return st;
  }
  function wkProj(st, X, Y, z) { return [st.vx + X * st.F / z, st.vy + (st.cam - Y) * st.F / z]; }
  function wkDraw(ctx, st, f) {
    var w = st.w, h = st.h, dt = dtOf(f), vx = st.vx, vy = st.vy;
    var speed = 0.9 * (f.playing ? 1 : 0.2);
    ctx.fillStyle = st.sky; ctx.fillRect(0, 0, w, vy + 1);
    ctx.fillStyle = st.ground; ctx.fillRect(0, vy, w, h - vy);
    // glow at the vanishing point
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(IM.sprite(DRED, 64), vx - w * 0.5, vy - h * 0.12, w, h * 0.24);
    ctx.globalAlpha = 0.18 + 0.25 * f.bass;
    ctx.drawImage(IM.sprite('#a01010', 64), vx - w * 0.12, vy, w * 0.24, h * 0.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // walls
    var WX = 2.6, TOP = 7, zn = 0.4, zf = 80;
    var a = wkProj(st, -WX, TOP, zn), b = wkProj(st, -WX, TOP, zf), c = wkProj(st, -WX, 0, zf), d = wkProj(st, -WX, 0, zn);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = st.wallL; ctx.fill();
    a = wkProj(st, WX, TOP, zn); b = wkProj(st, WX, TOP, zf); c = wkProj(st, WX, 0, zf); d = wkProj(st, WX, 0, zn);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = st.wallR; ctx.fill();
    // facade structure: floor lines + seams that scroll with the walk
    ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var fy2 = 1.2; fy2 < TOP; fy2 += 1.1) {
      for (var sd2 = -1; sd2 <= 1; sd2 += 2) { var l1 = wkProj(st, sd2 * WX, fy2, zn), l2 = wkProj(st, sd2 * WX, fy2, zf); ctx.moveTo(l1[0], l1[1]); ctx.lineTo(l2[0], l2[1]); }
    }
    st.seam = ((st.seam || 0) + speed * dt) % 3;
    for (var zz = 3 - st.seam; zz < 50; zz += 3) {
      for (sd2 = -1; sd2 <= 1; sd2 += 2) { var s1 = wkProj(st, sd2 * WX, 0, zz), s2 = wkProj(st, sd2 * WX, TOP, zz); ctx.moveTo(s1[0], s1[1]); ctx.lineTo(s2[0], s2[1]); }
    }
    ctx.stroke();
    // windows on the facades
    for (var wi = 0; wi < st.wins.length; wi++) {
      var wn = st.wins[wi]; wn.z -= speed * dt; if (wn.z < 0.5) wn.z += 41.5;
      var wxp = wn.side * (WX - 0.01), w1 = wkProj(st, wxp, wn.Y + 0.6, wn.z), w2 = wkProj(st, wxp, wn.Y + 0.6, wn.z + 0.8), w3 = wkProj(st, wxp, wn.Y, wn.z + 0.8), w4 = wkProj(st, wxp, wn.Y, wn.z);
      var wf = cl((41 - wn.z) / 10, 0, 1);
      ctx.fillStyle = wn.lit === 2 ? 'rgba(255,220,200,' + (0.35 * wf).toFixed(3) + ')' : wn.lit ? 'rgba(200,30,20,' + (0.4 * wf).toFixed(3) + ')' : 'rgba(0,0,0,' + (0.55 * wf).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(w1[0], w1[1]); ctx.lineTo(w2[0], w2[1]); ctx.lineTo(w3[0], w3[1]); ctx.lineTo(w4[0], w4[1]); ctx.closePath(); ctx.fill();
    }
    // sidewalk edge blocks
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    for (sd2 = -1; sd2 <= 1; sd2 += 2) {
      var k1 = wkProj(st, sd2 * WX, 0, zn), k2 = wkProj(st, sd2 * WX, 0, zf), k3 = wkProj(st, sd2 * 1.3, 0, zf), k4 = wkProj(st, sd2 * 1.3, 0, zn);
      ctx.beginPath(); ctx.moveTo(k1[0], k1[1]); ctx.lineTo(k2[0], k2[1]); ctx.lineTo(k3[0], k3[1]); ctx.lineTo(k4[0], k4[1]); ctx.closePath(); ctx.fill();
    }
    // curb lines
    ctx.strokeStyle = 'rgba(120,20,20,0.35)'; ctx.lineWidth = 1; ctx.beginPath();
    var p1 = wkProj(st, -1.3, 0, 0.6), p2 = wkProj(st, -1.3, 0, zf); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
    p1 = wkProj(st, 1.3, 0, 0.6); p2 = wkProj(st, 1.3, 0, zf); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    // neon bars (far to near)
    var kick = hasEvent(f, 'kick');
    st.neon.sort(function (m, n) { return n.z - m.z; });
    var refl = 0.25 + 0.4 * f.bass;
    for (var i = 0; i < st.neon.length; i++) {
      var ne = st.neon[i]; ne.z -= speed * dt; if (ne.z < 0.7) { ne.z += 41; ne.red = Math.random() < 0.7; }
      if (kick && Math.random() < 0.3) ne.fl = 0.15; ne.fl += (1 - ne.fl) * IM.approach(dt, 0.08);
      var x = ne.side * (WX - 0.02), col = ne.red ? '#ff1a0a' : '#fff1ea';
      var fade = cl((40 - ne.z) / 10, 0, 1) * ne.fl;
      var q1, q2, q3, q4;
      if (ne.vert) { q1 = wkProj(st, x, ne.y0 + ne.len, ne.z); q2 = wkProj(st, x, ne.y0 + ne.len, ne.z + 0.12); q3 = wkProj(st, x, ne.y0, ne.z + 0.12); q4 = wkProj(st, x, ne.y0, ne.z); }
      else { q1 = wkProj(st, x, ne.y0 + 0.08, ne.z); q2 = wkProj(st, x, ne.y0 + 0.08, ne.z + ne.len); q3 = wkProj(st, x, ne.y0, ne.z + ne.len); q4 = wkProj(st, x, ne.y0, ne.z); }
      ctx.globalCompositeOperation = 'lighter';
      var mx = (q1[0] + q3[0]) / 2, my = (q1[1] + q3[1]) / 2, gr = Math.max(6, Math.abs(q1[1] - q3[1]) + Math.abs(q1[0] - q3[0]));
      IM.drawSprite(ctx, ne.red ? RED : '#ffd0c0', mx, my, gr * 0.9, 0.35 * fade);
      // reflection on the wet street
      var r1 = wkProj(st, x * 0.85, -ne.y0, ne.z), r2 = wkProj(st, x * 0.85, -(ne.y0 + (ne.vert ? ne.len : 0.08)), ne.z);
      if (r1[1] > vy) { ctx.globalAlpha = refl * fade * 0.5; ctx.drawImage(IM.sprite(ne.red ? RED : '#ffd0c0', 32), r1[0] - gr * 0.25, Math.min(r1[1], r2[1]), gr * 0.5, Math.max(4, Math.abs(r2[1] - r1[1]) * 1.4)); ctx.globalAlpha = 1; }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fade; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // fog
    ctx.globalAlpha = 0.25 + 0.3 * f.mid; ctx.drawImage(IM.sprite('#2a0808', 64), -w * 0.1, vy - h * 0.1, w * 1.2, h * 0.24); ctx.globalAlpha = 1;
    // lamp posts
    st.posts.sort(function (m, n) { return n.z - m.z; });
    for (i = 0; i < st.posts.length; i++) {
      var po = st.posts[i]; po.z -= speed * dt; if (po.z < 0.55) po.z += 36;
      var bx = po.side * 1.5, pb = wkProj(st, bx, 0, po.z), pt = wkProj(st, bx, 2.4, po.z), arm = wkProj(st, bx - po.side * 0.35, 2.4, po.z);
      var lwid = Math.max(1, 0.05 * st.F / po.z), fd = cl((36 - po.z) / 8, 0, 1);
      ctx.globalAlpha = fd;
      ctx.globalCompositeOperation = 'lighter';
      var gp = wkProj(st, bx - po.side * 0.35, 0, po.z);
      ctx.save(); ctx.translate(gp[0], gp[1]); ctx.scale(1, 0.25); IM.drawSprite(ctx, '#ffe0d6', 0, 0, 0.9 * st.F / po.z, 0.25 * fd); ctx.restore();
      IM.drawSprite(ctx, '#ffe6dc', arm[0], arm[1] + lwid, Math.min(w * 0.12, 0.3 * st.F / po.z), 0.45 * fd);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#050505'; ctx.fillRect(pb[0] - lwid / 2, pt[1], lwid, pb[1] - pt[1]);
      ctx.strokeStyle = '#050505'; ctx.lineWidth = lwid * 0.7; ctx.beginPath(); ctx.moveTo(pt[0], pt[1]); ctx.lineTo(arm[0], arm[1]); ctx.stroke();
      ctx.fillStyle = '#fff4ee'; ctx.fillRect(arm[0] - lwid, arm[1], lwid * 2, lwid * 0.6);
      ctx.globalAlpha = 1;
    }
    // passing car light streak
    st.nextCar -= dt;
    if (!st.car && st.nextCar <= 0) { st.car = { z: 30 }; st.nextCar = 5 + Math.random() * 6; }
    if (st.car) {
      st.car.z -= dt * 14;
      if (st.car.z < 0.8) st.car = null;
      else {
        var cz = st.car.z, h1 = wkProj(st, -0.55, 0.25, cz), h2 = wkProj(st, -0.55, 0.25, cz + 4), h3 = wkProj(st, -0.25, 0.25, cz), h4 = wkProj(st, -0.25, 0.25, cz + 4);
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,240,230,0.6)'; ctx.lineWidth = Math.max(1, 0.06 * st.F / cz);
        ctx.beginPath(); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.moveTo(h3[0], h3[1]); ctx.lineTo(h4[0], h4[1]); ctx.stroke();
        IM.drawSprite(ctx, '#ffffff', (h1[0] + h3[0]) / 2, h1[1], 0.5 * st.F / cz, 0.5);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
      }
    }
    // ground ripples
    if (kick) { var rp = st.rip[(Math.random() * st.rip.length) | 0]; rp.a = 0; rp.x = 0.5 + (Math.random() - 0.5) * 0.08; rp.y = 0.86; }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8;
    for (i = 0; i < st.rip.length; i++) {
      var r = st.rip[i]; r.a += dt * 1.4;
      if (r.a > 1) { r.a = 0; r.x = Math.random(); r.y = 0.5 + Math.random() * 0.5; }
      var ry = vy + (h - vy) * ((r.y - 0.45) / 0.55), sc = (ry - vy) / (h - vy);
      if (sc <= 0) continue;
      ctx.globalAlpha = 0.25 * (1 - r.a) * (0.5 + f.high);
      ctx.beginPath(); ctx.ellipse(r.x * w, ry, 1 + 14 * sc * r.a, 0.5 + 3.5 * sc * r.a, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // figure: long shadow, reflection, body
    var H = st.figH, fx = vx, fy = st.feetY, ph = (f.beat + f.beatPhase) * Math.PI;
    var la = Math.max(0, Math.sin(ph)) * 0.035, lb = Math.max(0, -Math.sin(ph)) * 0.035, bob = Math.abs(Math.cos(ph)) * 0.008 * H;
    var opts = { flap: 0.02 * Math.sin(ph * 2) + 0.01, legA: la, legB: lb, sway: Math.sin(ph) };
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.moveTo(fx - H * 0.07, fy); ctx.lineTo(fx + H * 0.07, fy); ctx.lineTo(fx + H * 0.22, h + 2); ctx.lineTo(fx - H * 0.22, h + 2); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, fy * 2); ctx.scale(1, -1);
    hoodBackPath(ctx, fx, fy, H, opts); ctx.globalAlpha = 0.35 + 0.35 * f.bass; ctx.fillStyle = '#000000'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
    rimFill(ctx, function () { hoodBackPath(ctx, fx, fy - bob, H, opts); }, 0, -1.5, RED, 0.7, '#000000');
    // rain
    drawRain(ctx, st.rain, f.lowTier ? 96 : 160, f, w, h, 0.08, 1.3, h * 0.035, '#ffffff', 0.08 + 0.16 * f.high, 0.8);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  IM.defineScene({ id: 'walker', kind: 'sigma', init: wkInit, draw: wkDraw, resize: function (st, w, h) { st.w = w; st.h = h; st.u = Math.min(w, h); wkBuild(st); } });

  /* =========================================================== EYES */
  function eyHoodPath(ctx, cx, cy, S) {
    ctx.beginPath();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(S, S);
    ctx.moveTo(-1.3, 3);
    ctx.lineTo(-1.15, 0.78);
    ctx.bezierCurveTo(-1.05, 0.5, -0.75, 0.42, -0.5, 0.34);
    ctx.bezierCurveTo(-0.56, 0.05, -0.54, -0.36, -0.32, -0.56);
    ctx.bezierCurveTo(-0.2, -0.68, -0.06, -0.72, 0.0, -0.73);
    ctx.bezierCurveTo(0.06, -0.72, 0.2, -0.68, 0.32, -0.56);
    ctx.bezierCurveTo(0.54, -0.36, 0.56, 0.05, 0.5, 0.34);
    ctx.bezierCurveTo(0.75, 0.42, 1.05, 0.5, 1.15, 0.78);
    ctx.lineTo(1.3, 3);
    ctx.closePath();
    ctx.restore();
  }
  function eyFacePath(ctx, cx, cy, S) {
    ctx.beginPath();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(S, S);
    ctx.moveTo(0, -0.46);
    ctx.bezierCurveTo(0.24, -0.46, 0.35, -0.22, 0.32, 0.05);
    ctx.bezierCurveTo(0.3, 0.24, 0.16, 0.36, 0, 0.38);
    ctx.bezierCurveTo(-0.16, 0.36, -0.3, 0.24, -0.32, 0.05);
    ctx.bezierCurveTo(-0.35, -0.22, -0.24, -0.46, 0, -0.46);
    ctx.closePath();
    ctx.restore();
  }
  function eyBuild(st) {
    var w = st.w, h = st.h, ctx = IM.makeCanvas(1, 1).getContext('2d');
    st.S = Math.min(w * 0.6, h * 0.42); st.cx = w * 0.5; st.cy = h * 0.64;
    var g = ctx.createRadialGradient(st.cx, st.cy - st.S * 0.2, 0, st.cx, st.cy - st.S * 0.2, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#d00800'); g.addColorStop(0.3, '#760000'); g.addColorStop(0.65, '#1a0000'); g.addColorStop(1, '#000000');
    st.bg = g;
    var t = ctx.createLinearGradient(0, 0, 0, h * 0.5);
    t.addColorStop(0, 'rgba(0,0,0,0.92)'); t.addColorStop(1, 'rgba(0,0,0,0)'); st.top = t;
    var hg = ctx.createLinearGradient(st.cx - st.S, 0, st.cx + st.S, 0);
    hg.addColorStop(0, '#0a0a0a'); hg.addColorStop(0.5, '#060606'); hg.addColorStop(1, '#110303'); st.hoodGrad = hg;
  }
  function eyInit(w, h, rng, pal, song) {
    var st = { w: w, h: h, u: Math.min(w, h), ash: [], wisps: [], breath: [], blink: 0, nextBlink: rng.int(2, 5), lastBar: -1, breathT: 0, flare: 0, rng: rng };
    for (var i = 0; i < 60; i++) st.ash.push({ x: rng(), y: rng(), v: rng.range(0.02, 0.07), s: rng.range(0.6, 1.8), ph: rng() * TAU, hot: rng() < 0.3 });
    for (i = 0; i < 10; i++) st.wisps.push({ x: rng(), y: rng(), v: rng.range(0.015, 0.04), s: rng.range(0.5, 1.2), ph: rng() * TAU });
    eyBuild(st);
    return st;
  }
  function eyDraw(ctx, st, f) {
    var w = st.w, h = st.h, dt = dtOf(f), S = st.S, cx = st.cx, cy = st.cy;
    ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, h);
    // vertical light slats
    var pulse = f.chorus ? 0.5 + 0.5 * Math.sin(f.t * TAU * Math.min(3, (f.bpm || 120) / 60)) : 0.5;
    ctx.globalCompositeOperation = 'lighter';
    var ns = 7, sw = w / ns;
    for (var i = 0; i < ns; i++) {
      ctx.globalAlpha = (0.05 + 0.07 * pulse * (f.chorus ? 1.6 : 1)) * (i % 2 ? 1 : 0.55);
      ctx.fillStyle = '#ff2a10'; ctx.fillRect(i * sw + sw * 0.3, 0, sw * 0.35, h);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = st.top; ctx.fillRect(0, 0, w, h * 0.5);
    // smoke wisps behind
    for (i = 0; i < st.wisps.length; i++) {
      var ws = st.wisps[i]; ws.y -= ws.v * dt; if (ws.y < -0.1) { ws.y = 1.05; ws.x = Math.random(); }
      ctx.globalAlpha = 0.28 * cl((1 - ws.y) * 3, 0, 1) * cl(ws.y * 3, 0, 1);
      ctx.drawImage(IM.sprite('#5a0a0a', 64), (ws.x + 0.05 * Math.sin(f.t * 0.5 + ws.ph)) * w - S * 0.4 * ws.s, ws.y * h - S * 0.6 * ws.s, S * 0.8 * ws.s, S * 1.2 * ws.s);
    }
    ctx.globalAlpha = 1;
    // hood: chorus edge split, rim, body
    if (f.chorus) {
      ctx.save(); ctx.translate(-3, 0); eyHoodPath(ctx, cx, cy, S); ctx.fillStyle = RED; ctx.globalAlpha = 0.85; ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(3, 0); eyHoodPath(ctx, cx, cy, S); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.55; ctx.fill(); ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.025, 1.012); ctx.translate(-cx, -cy); eyHoodPath(ctx, cx, cy, S); ctx.fillStyle = '#ff2a12'; ctx.globalAlpha = 0.55 + 0.3 * f.bass; ctx.fill(); ctx.restore();
    ctx.globalAlpha = 1;
    eyHoodPath(ctx, cx, cy, S); ctx.fillStyle = st.hoodGrad; ctx.fill();
    // fold lines
    ctx.strokeStyle = '#1a1414'; ctx.lineWidth = Math.max(1, S * 0.012); ctx.beginPath();
    ctx.moveTo(cx - S * 0.42, cy - S * 0.3); ctx.quadraticCurveTo(cx - S * 0.47, cy + S * 0.1, cx - S * 0.4, cy + S * 0.36);
    ctx.moveTo(cx + S * 0.42, cy - S * 0.3); ctx.quadraticCurveTo(cx + S * 0.47, cy + S * 0.1, cx + S * 0.4, cy + S * 0.36);
    ctx.moveTo(cx - S * 0.62, cy + S * 0.5); ctx.quadraticCurveTo(cx - S * 0.3, cy + S * 0.55, cx - S * 0.12, cy + S * 0.85);
    ctx.moveTo(cx + S * 0.62, cy + S * 0.5); ctx.quadraticCurveTo(cx + S * 0.3, cy + S * 0.55, cx + S * 0.12, cy + S * 0.85);
    ctx.stroke();
    // void face
    eyFacePath(ctx, cx, cy, S); ctx.fillStyle = '#000000'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,6,3,0.35)'; ctx.lineWidth = Math.max(1, S * 0.008); ctx.stroke();
    // blink logic
    if (f.bar !== st.lastBar) {
      st.lastBar = f.bar;
      if (--st.nextBlink <= 0) { st.blink = 0.12; st.nextBlink = 2 + ((Math.random() * 4) | 0); }
    }
    var open = 1;
    if (st.blink > 0) { st.blink -= dt; open = Math.abs(1 - 2 * cl(1 - st.blink / 0.12, 0, 1)); open = open * open; }
    if (f.section === 'break') open *= 0.45;
    open = Math.max(0.06, open);
    var bright = 0.5 + 0.5 * f.bass;
    if (hasEvent(f, 'kick')) st.flare = 1;
    st.flare = Math.max(0, st.flare - dt / 0.18);
    var ey = cy - S * 0.03, ex = S * 0.13, ew = S * 0.085, eh = S * 0.032 * open;
    ctx.globalCompositeOperation = 'lighter';
    for (var sd = -1; sd <= 1; sd += 2) {
      var x = cx + sd * ex;
      IM.drawSprite(ctx, RED, x, ey, S * 0.32, (0.35 + 0.45 * bright) * Math.min(1, open * 1.5));
      IM.drawSprite(ctx, '#ff8a6a', x, ey, S * 0.1, 0.6 * bright * open);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (sd = -1; sd <= 1; sd += 2) {
      x = cx + sd * ex;
      ctx.save(); ctx.translate(x, ey); ctx.rotate(sd * -0.16);
      ctx.beginPath(); ctx.moveTo(-ew, 0); ctx.quadraticCurveTo(0, -eh * 2, ew, sd * -eh * 0.2); ctx.quadraticCurveTo(0, eh * 1.6, -ew, 0); ctx.closePath();
      ctx.fillStyle = RED; ctx.fill();
      ctx.scale(0.62, 0.55); ctx.beginPath(); ctx.moveTo(-ew, 0); ctx.quadraticCurveTo(0, -eh * 2, ew, 0); ctx.quadraticCurveTo(0, eh * 1.6, -ew, 0); ctx.closePath();
      ctx.fillStyle = 'rgba(255,240,230,' + (0.55 + 0.45 * bright).toFixed(3) + ')'; ctx.fill();
      ctx.restore();
    }
    if (st.flare > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (sd = -1; sd <= 1; sd += 2) {
        x = cx + sd * ex;
        ctx.globalAlpha = 0.8 * st.flare;
        ctx.drawImage(IM.sprite('#ffd0c0', 32), x - S * 0.3, ey - 1.5, S * 0.6, 3);
        ctx.drawImage(IM.sprite('#ffd0c0', 32), x - 1, ey - S * 0.18, 2, S * 0.36);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // breath vapour
    st.breathT -= dt;
    if (st.breathT <= 0) { st.breathT = 1.6; st.breath.push({ x: cx, y: cy + S * 0.28, a: 1, dx: (Math.random() - 0.5) * 0.3 }); }
    ctx.globalCompositeOperation = 'lighter';
    for (i = st.breath.length - 1; i >= 0; i--) {
      var b = st.breath[i]; b.a -= dt * 0.55; b.y += dt * S * 0.12; b.x += dt * S * b.dx;
      if (b.a <= 0) { st.breath.splice(i, 1); continue; }
      IM.drawSprite(ctx, '#ffe0d8', b.x, b.y, S * (0.06 + 0.22 * (1 - b.a)), 0.13 * b.a);
    }
    // falling ash
    var na = f.lowTier ? 36 : 60;
    for (i = 0; i < na; i++) {
      var a = st.ash[i]; a.y += a.v * dt; if (a.y > 1.02) { a.y = -0.02; a.x = Math.random(); }
      var ax = (a.x + 0.015 * Math.sin(f.t * 0.9 + a.ph)) * w, ay = a.y * h;
      if (a.hot) { IM.drawSprite(ctx, RED, ax, ay, 2.5 + a.s * 2, 0.5); }
      ctx.globalAlpha = a.hot ? 0.9 : 0.45; ctx.fillStyle = a.hot ? '#ff9a7a' : '#bfb5b2'; ctx.fillRect(ax, ay, a.s, a.s);
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  IM.defineScene({ id: 'eyes', kind: 'sigma', init: eyInit, draw: eyDraw, resize: function (st, w, h) { st.w = w; st.h = h; st.u = Math.min(w, h); eyBuild(st); } });
})();
