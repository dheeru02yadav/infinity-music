/* 06-viscore — analyser bands, event queue, scene host, overlay particles, grain, vignette,
   flash/shake, sigma one-liners, posters, perf tiers. */
(function () {
  'use strict';
  var IM = window.IM;
  var V = IM.vis = {};
  var TAU = Math.PI * 2;

  /* ---------- shared pre-rendered layers ---------- */
  var grainTiles = [], vignette = null;
  function buildShared() {
    if (grainTiles.length) return;
    for (var k = 0; k < 4; k++) {
      var c = IM.makeCanvas(128, 128), g = c.getContext('2d'), img = g.createImageData(128, 128), d = img.data;
      var r = IM.makeRng('grain' + k);
      for (var i = 0; i < d.length; i += 4) {
        var v = r() < 0.5 ? 0 : 255, a = r() < 0.55 ? Math.floor(r() * 150) : 0;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = a;
      }
      g.putImageData(img, 0, 0);
      grainTiles.push(c);
    }
    vignette = IM.makeCanvas(256, 256);
    var vg = vignette.getContext('2d'), gr = vg.createRadialGradient(128, 128, 60, 128, 128, 182);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    vg.fillStyle = gr; vg.fillRect(0, 0, 256, 256);
  }
  V.grainPatterns = null;

  /* ---------- analyser state ---------- */
  var freq = new Uint8Array(512), td = new Uint8Array(1024);
  var spectrum = new Uint8Array(64), wave = new Uint8Array(256);
  var bandMax = [0.2, 0.2, 0.2], bandS = [0, 0, 0];
  var specIdx = []; // 64 log-spaced bins over 1..400
  for (var s = 0; s < 64; s++) specIdx.push([Math.floor(Math.pow(400, s / 64)), Math.max(Math.floor(Math.pow(400, s / 64)) + 1, Math.floor(Math.pow(400, (s + 1) / 64)))]);

  var F = {
    t: 0, dt: 1 / 60, w: 300, h: 300, u: 300, bass: 0, mid: 0, high: 0, level: 0, kick: 0, snare: 0,
    beat: 0, beatPhase: 0, bar: 0, section: 'intro', chorus: false, energy: 0.35, spectrum: spectrum, wave: wave,
    events: [], playing: false, lowTier: false, cat: 'pop', dpr: 1
  };
  V.f = F;

  function avg(a, i0, i1) { var s = 0; for (var i = i0; i <= i1; i++) s += a[i]; return s / (i1 - i0 + 1) / 255; }

  /* synthesised f: sine pulses at 100 bpm (before audio, posters) */
  function synthF(f, t, dt, energy) {
    var bp = t * 100 / 60, beat = Math.floor(bp), ph = bp - beat, pulse = Math.pow(1 - ph, 3);
    var newBeat = beat !== f.beat; f.bpm = 100;
    f.t = t; f.dt = dt; f.beat = beat; f.beatPhase = ph; f.bar = Math.floor(beat / 4);
    f.energy = energy;
    f.bass = 0.3 + 0.55 * pulse * energy; f.mid = 0.4 + 0.15 * Math.sin(t * 1.3); f.high = 0.3 + 0.2 * Math.abs(Math.sin(t * 2.1));
    f.level = (f.bass + f.mid + f.high) / 3;
    for (var i = 0; i < 64; i++) spectrum[i] = Math.max(0, Math.min(255, 255 * (0.9 - i / 80) * (0.5 + 0.5 * Math.sin(t * 3 + i * 0.4)) * (0.6 + 0.4 * pulse)));
    for (var j = 0; j < 256; j++) wave[j] = 128 + 80 * f.level * Math.sin(j / 256 * TAU * 4 + t * 6) * Math.sin(j / 256 * Math.PI);
    f.events = [];
    if (newBeat) { f.events.push({ type: 'kick', vel: 1 }); f.kick = 1; if (beat % 2) { f.events.push({ type: 'snare', vel: 0.8 }); f.snare = 1; } }
    f.kick *= Math.exp(-dt / 0.12); f.snare *= Math.exp(-dt / 0.12);
  }

  function liveF(f, dt) {
    var A = IM.audio, P = IM.player, st = P && P.state ? P.state() : null;
    f.dt = dt; f.t += dt;
    if (!A || !A.analyser || !st || !st.song) { synthF(f, f.t, dt, 0.5); f.playing = false; return; }
    f.playing = !!st.playing;
    A.analyser.getByteFrequencyData(freq);
    A.analyser.getByteTimeDomainData(td);
    var raw = [avg(freq, 1, 5), avg(freq, 6, 46), avg(freq, 47, 255)];
    for (var b = 0; b < 3; b++) {
      bandMax[b] = Math.max(raw[b], bandMax[b] * 0.995, 0.08);
      var n = raw[b] / bandMax[b], k = n > bandS[b] ? 0.5 : 0.12;
      bandS[b] += (n - bandS[b]) * k;
    }
    f.bass = bandS[0]; f.mid = bandS[1]; f.high = bandS[2]; f.level = (f.bass * 0.4 + f.mid * 0.4 + f.high * 0.2);
    for (var i = 0; i < 64; i++) { var p = specIdx[i], m = 0; for (var q = p[0]; q < p[1]; q++) if (freq[q] > m) m = freq[q]; spectrum[i] = m; }
    for (var j = 0; j < 256; j++) wave[j] = td[j * 4];
    var bpm = st.song.bpm, bp = st.pos * bpm / 60; f.bpm = bpm;
    f.beat = Math.floor(bp); f.beatPhase = bp - f.beat; f.bar = st.bar; f.energy = st.energy == null ? 0.6 : st.energy;
    if (st.section !== f.section) { f.section = st.section; }
    f.chorus = f.section === 'chorus';
    // events from the scheduler queue
    f.events = [];
    var now = A.ctx.currentTime - (A.outputLatency ? A.outputLatency() : 0), qq = IM.visQueue || [];
    var keep = 0;
    for (var qi = 0; qi < qq.length; qi++) {
      var e = qq[qi];
      if (e.t > now) { qq[keep++] = e; continue; }
      if (now - e.t > 0.5) continue; // stale
      f.events.push(e);
      if (e.type === 'kick' || e.type === 'dhollo') f.kick = 1;
      if (e.type === 'snare') f.snare = 1;
    }
    qq.length = keep;
    f.kick *= Math.exp(-dt / 0.12); f.snare *= Math.exp(-dt / 0.12);
  }

  /* ---------- overlay particles (6.6) ---------- */
  var OV = {
    gym: { kind: 'ember', n: 50, burst: 16, c: ['#FF1A1A', '#FF6A00', '#FFB15A'] },
    trap: { kind: 'ash', n: 45, burst: 12, c: ['#F72585', '#B5179E', '#BDBDBD'] },
    pop: { kind: 'confetti', n: 40, burst: 24, c: ['#FF4D9D', '#FFD23F', '#4CC9F0', '#FFFFFF'] },
    rock: { kind: 'spark', n: 30, burst: 24, c: ['#FFB000', '#FF3B1F', '#FFE08A'] },
    band: { kind: 'note', n: 14, burst: 8, c: ['#F2B544', '#FFD27A'] },
    deep: { kind: 'bokeh', n: 40, burst: 0, c: ['#1FB6FF', '#7AE7C7', '#C0FDFF'] },
    sad: { kind: 'dust', n: 40, burst: 0, c: ['#E8ECF5', '#A9B8D9'] },
    lofi: { kind: 'dust', n: 40, burst: 0, c: ['#F4A261', '#E9C46A', '#FFF1D0'] },
    synthwave: { kind: 'streak', n: 40, burst: 14, c: ['#05D9E8', '#FF2A6D'] },
    ambient: { kind: 'firefly', n: 30, burst: 0, c: ['#9EE493', '#E0FBFC'] },
    desi: { kind: 'petal', n: 45, burst: 20, c: ['#FF9933', '#FFD700', '#E4007C'] },
    chip: { kind: 'pixel', n: 40, burst: 16, c: ['#3FA9F5', '#3DDC84', '#FFE14D'] }
  };
  function spawn(o, cfg, w, h, burst) {
    var r = Math.random, k = cfg.kind;
    o.c = cfg.c[(r() * cfg.c.length) | 0]; o.life = 0; o.max = 3 + r() * 5; o.a = 0; o.rot = r() * TAU; o.vr = (r() - 0.5) * 3;
    o.x = r() * w; o.s = 1 + r() * 2.5; o.ph = r() * TAU;
    var rise = (k === 'ember' || k === 'ash' || k === 'note' || k === 'bokeh' || k === 'firefly' || k === 'spark' || k === 'pixel' || k === 'streak');
    o.y = burst ? h * (0.55 + r() * 0.45) : r() * h;
    o.vx = (r() - 0.5) * 10; o.vy = rise ? -(8 + r() * 22) : (6 + r() * 16);
    if (k === 'confetti' || k === 'petal') { o.vy = 18 + r() * 26; o.y = burst ? -10 - r() * h * 0.3 : r() * h; o.s = 2 + r() * 3; }
    if (k === 'spark') { o.vy = burst ? -(60 + r() * 120) : -(10 + r() * 20); o.vx = (r() - 0.5) * (burst ? 120 : 20); o.max = burst ? 1.2 + r() : 3; }
    if (k === 'streak') { o.vx = 0; o.vy = -(40 + r() * 80); o.s = 8 + r() * 18; }
    if (k === 'bokeh') { o.s = 3 + r() * 6; o.vy = -(3 + r() * 6); o.max = 6 + r() * 6; }
    if (k === 'firefly') { o.vy = -(2 + r() * 4); o.max = 4 + r() * 5; }
    if (k === 'note') { o.s = 3.5 + r() * 3; }
    if (burst) { o.vy *= 1.8; o.vx *= 2; o.max *= 0.6; }
    o.alive = true;
  }
  function drawParticles(ctx, P, f, dt, cfg) {
    var w = f.w, h = f.h, cap = f.lowTier ? 96 : 160;
    var target = Math.round(cfg.n * (f.lowTier ? 0.6 : 1)), alive = 0, i, o;
    for (i = 0; i < P.list.length; i++) if (P.list[i].alive) alive++;
    if (alive < target) for (i = 0; i < P.list.length && alive < target; i++) if (!P.list[i].alive) { spawn(P.list[i], cfg, w, h, false); alive++; }
    if (P.burst) { var nb = P.burst; P.burst = 0; for (i = 0; i < P.list.length && nb > 0 && alive < cap; i++) if (!P.list[i].alive) { spawn(P.list[i], cfg, w, h, true); nb--; alive++; } }
    var k = cfg.kind;
    ctx.save();
    if (k === 'ember' || k === 'bokeh' || k === 'firefly' || k === 'streak' || k === 'spark') ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < P.list.length; i++) {
      o = P.list[i]; if (!o.alive) continue;
      o.life += dt; if (o.life > o.max || o.y < -40 || o.y > h + 40) { o.alive = false; continue; }
      var fade = Math.min(1, o.life * 2, (o.max - o.life) * 1.5);
      var spd = 1 + f.bass * 0.6;
      if (k === 'spark') o.vy += 140 * dt;
      o.x += (o.vx + Math.sin(o.ph + o.life * 2) * 6) * dt * spd; o.y += o.vy * dt * spd; o.rot += o.vr * dt;
      ctx.globalAlpha = fade * 0.9;
      switch (k) {
        case 'ember': case 'firefly':
          var fl = k === 'firefly' ? 0.5 + 0.5 * Math.sin(o.life * 4 + o.ph) : 0.7 + 0.3 * Math.sin(o.life * 13 + o.ph);
          ctx.globalAlpha = fade * fl; ctx.drawImage(IM.sprite(o.c, 16), o.x - o.s * 3, o.y - o.s * 3, o.s * 6, o.s * 6);
          ctx.fillStyle = '#FFF4E0'; ctx.fillRect(o.x - 0.6, o.y - 0.6, 1.2, 1.2); break;
        case 'ash': ctx.fillStyle = o.c; ctx.fillRect(o.x, o.y, o.s * 0.9, o.s * 0.9); break;
        case 'dust': ctx.globalAlpha = fade * 0.55; ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.s * 0.5, 0, TAU); ctx.fill(); break;
        case 'bokeh': ctx.globalAlpha = fade * 0.18; ctx.drawImage(IM.sprite(o.c, 24, 0.5), o.x - o.s, o.y - o.s, o.s * 2, o.s * 2); break;
        case 'confetti': case 'petal':
          ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.fillStyle = o.c;
          if (k === 'petal') { ctx.beginPath(); ctx.ellipse(0, 0, o.s * 1.3, o.s * 0.6, 0, 0, TAU); ctx.fill(); }
          else ctx.fillRect(-o.s, -o.s * 0.45 * Math.abs(Math.cos(o.life * 5 + o.ph)), o.s * 2, o.s * 0.9 * Math.abs(Math.cos(o.life * 5 + o.ph)) + 0.5);
          ctx.setTransform(F.dpr, 0, 0, F.dpr, 0, 0); break;
        case 'spark': ctx.strokeStyle = o.c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx * 0.03, o.y - o.vy * 0.03); ctx.stroke(); break;
        case 'streak': ctx.globalAlpha = fade * 0.5; ctx.strokeStyle = o.c; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y + o.s); ctx.stroke(); break;
        case 'pixel': ctx.fillStyle = o.c; var ps = Math.max(2, Math.round(o.s * 1.3)); ctx.fillRect(Math.round(o.x), Math.round(o.y), ps, ps); break;
        case 'note':
          ctx.globalAlpha = fade * 0.6;
          ctx.fillStyle = o.c; ctx.strokeStyle = o.c; ctx.lineWidth = 1.4; var sx = o.x, sy = o.y, ss = o.s;
          ctx.beginPath(); ctx.ellipse(sx, sy, ss * 0.55, ss * 0.4, -0.4, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.moveTo(sx + ss * 0.5, sy - ss * 0.1); ctx.lineTo(sx + ss * 0.5, sy - ss * 1.6); ctx.quadraticCurveTo(sx + ss * 1.1, sy - ss * 1.3, sx + ss * 1.0, sy - ss * 0.8); ctx.stroke(); break;
      }
    }
    ctx.restore();
  }

  /* ---------- sigma one-liner ---------- */
  var fontsReady = false;
  try { document.fonts.ready.then(function () { fontsReady = true; }); } catch (e) { fontsReady = true; }
  function layoutLine(ctx, text, w) {
    var words = text.toUpperCase().split(/\s+/), size = w * 0.085, lines;
    for (var tries = 0; tries < 6; tries++) {
      ctx.font = '700 ' + size.toFixed(1) + 'px Rubik, system-ui, sans-serif';
      lines = []; var cur = [];
      for (var i = 0; i < words.length; i++) {
        var test = cur.concat(words[i]).join(' ');
        if (cur.length && ctx.measureText(test).width > w * 0.84) { lines.push(cur); cur = [words[i]]; } else cur.push(words[i]);
      }
      if (cur.length) lines.push(cur);
      if (lines.length <= 3) break;
      size *= 0.88;
    }
    return { size: size, lines: lines, n: words.length };
  }
  function drawLine(ctx, host, f) {
    var text = host.song.line;
    if (!text || !fontsReady) return;
    var t = host.lineAge; if (t < 0) return;
    var nWords = text.split(/\s+/).length, inDur = nWords * 0.22 + 0.3, hold = 5, out = 0.7;
    if (t > inDur + hold + out) return;
    if (!host.lay || host.lay.w !== f.w) { host.lay = layoutLine(ctx, text, f.w); host.lay.w = f.w; }
    var lay = host.lay;
    var gOut = t > inDur + hold ? 1 - (t - inDur - hold) / out : 1;
    ctx.save();
    ctx.font = '700 ' + lay.size.toFixed(1) + 'px Rubik, system-ui, sans-serif';
    ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    var lh = lay.size * 1.12, y0 = Math.max(f.h * 0.16, 46), wi = 0;
    for (var li = 0; li < lay.lines.length; li++) {
      var line = lay.lines[li], full = line.join(' '), x = f.w / 2 - ctx.measureText(full).width / 2;
      ctx.textAlign = 'left';
      for (var k = 0; k < line.length; k++) {
        var word = line[k], a = IM.clamp((t - wi * 0.22) / 0.3, 0, 1) * gOut;
        var last = wi === lay.n - 1, y = y0 + li * lh + (1 - a) * 6;
        if (a > 0) {
          if (f.kick > 0.3) { ctx.globalAlpha = a * f.kick * 0.8; ctx.fillStyle = '#E10600'; ctx.fillText(word, x + 1.5, y + 1); }
          ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#000'; ctx.fillText(word, x + 1, y + 2);
          ctx.globalAlpha = a; ctx.fillStyle = last ? '#E10600' : '#FFFFFF'; ctx.fillText(word, x, y);
        }
        x += ctx.measureText(word + ' ').width; wi++;
      }
    }
    ctx.restore();
  }

  /* ---------- scene host ---------- */
  function palFor(sc, song) { return sc.kind === 'sigma' ? IM.SIGMA_PAL : (song.palette || IM.CAT_INFO[song.cat].palette); }
  function sceneFor(song) {
    var id = song.sceneOverride || song.sceneId;
    if (!IM.scenes[id]) { var ks = Object.keys(IM.scenes); id = ks.length ? ks[0] : null; }
    return id ? IM.scenes[id] : null;
  }
  function makeHost(card, song, dprCap) {
    var art = card.querySelector('.art');
    var cv = art.querySelector('canvas');
    if (!cv) { cv = document.createElement('canvas'); art.insertBefore(cv, art.firstChild.nextSibling); }
    var host = { card: card, song: song, cv: cv, ctx: cv.getContext('2d', { alpha: false }), sc: sceneFor(song), st: null, w: 0, h: 0, dpr: 1, dprCap: dprCap || 2,
      parts: { list: [], burst: 0 }, flash: 0, flashCol: '#fff', shake: 0, zoom: 0, flashTimes: [], line: null, lineOn: false, frame: 0 };
    for (var i = 0; i < 160; i++) host.parts.list.push({ alive: false });
    var showLine = host.sc && host.sc.kind === 'sigma' || (/^(gym|trap|deep|sad)$/.test(song.cat) && IM.hash01(song.id, 'line') < 0.35);
    host.lineOn = showLine && !!song.line;
    sizeHost(host);
    return host;
  }
  function sizeHost(host) {
    var r = host.cv.parentNode.getBoundingClientRect();
    var w = Math.max(40, Math.round(r.width)), h = Math.max(40, Math.round(r.height));
    var dpr = Math.min(window.devicePixelRatio || 1, host.dprCap);
    if (IM.store.get().quality === 'low') dpr = Math.min(dpr, 1);
    if (w === host.w && h === host.h && dpr === host.dpr && host.st) return;
    host.w = w; host.h = h; host.dpr = dpr;
    host.cv.width = Math.round(w * dpr); host.cv.height = Math.round(h * dpr);
    if (!host.sc) return;
    if (host.st && host.sc.resize) { try { host.sc.resize(host.st, w, h); } catch (e) { host.st = null; } }
    if (!host.st || !host.sc.resize) {
      var rng = IM.makeRng(host.song.id).fork('visual').fork(host.sc.id);
      host.st = host.sc.init(w, h, rng, palFor(host.sc, host.song), host.song);
    }
    host.lay = null;
  }

  var reduce = false;
  V.setReduce = function (b) { reduce = !!b; };
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function renderHost(host, f, dt) {
    var ctx = host.ctx, song = host.song, cat = song.cat, sigma = host.sc && host.sc.kind === 'sigma';
    f.w = host.w; f.h = host.h; f.u = Math.min(host.w, host.h); f.cat = cat; f.dpr = host.dpr;
    // reactions to events
    var allowFx = !reduce && !IM.store.get().reduceMotion;
    for (var i = 0; i < f.events.length; i++) {
      var e = f.events[i];
      if (e.type === 'kick' || (cat === 'desi' && e.type === 'dhollo')) {
        if (allowFx) {
          addFlash(host, 0.06 + 0.08 * f.energy, palFor(host.sc, song)[2]);
          if (/^(gym|trap|rock)$/.test(cat)) host.shake = (2 + 4 * f.energy);
        }
        if (f.chorus) host.parts.burst += OV[cat] ? OV[cat].burst : 0;
      }
      if (e.type === 'section') {
        if (e.name === 'chorus') {
          if (allowFx) { addFlash(host, 0.3, '#ffffff'); host.zoom = 1; }
          if (host.lineOn) host.lineAge = 0;
        }
      }
    }
    if (host.lineOn && host.lineAge == null && f.playing && IM.player.state().pos > 6) host.lineAge = 0;
    ctx.setTransform(host.dpr, 0, 0, host.dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    var sx = 0, sy = 0, z = 1;
    if (host.shake > 0.05) { sx = (Math.random() - 0.5) * 2 * host.shake; sy = (Math.random() - 0.5) * 2 * host.shake; host.shake *= Math.exp(-dt / 0.09); }
    if (host.zoom > 0.01) { z = 1 + 0.04 * host.zoom; host.zoom = Math.max(0, host.zoom - dt / 0.3); }
    if (sx || sy || z !== 1) {
      var cx = host.w / 2, cy = host.h / 2;
      ctx.setTransform(host.dpr * z, 0, 0, host.dpr * z, host.dpr * (cx - cx * z + sx), host.dpr * (cy - cy * z + sy));
    }
    if (host.sc && host.st) {
      try { host.sc.draw(ctx, host.st, f); } catch (err) { if (!host.err) { host.err = 1; console.warn('scene', host.sc.id, err); } }
    } else { ctx.fillStyle = '#FFE695'; ctx.fillRect(0, 0, host.w, host.h); }
    ctx.setTransform(host.dpr, 0, 0, host.dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // overlay particles
    if (OV[cat]) drawParticles(ctx, host.parts, f, dt, OV[cat]);
    // flash
    if (host.flash > 0.005) {
      ctx.globalAlpha = Math.min(0.3, host.flash); ctx.fillStyle = host.flashCol; ctx.fillRect(0, 0, host.w, host.h);
      host.flash *= Math.exp(-dt / 0.12); ctx.globalAlpha = 1;
    }
    // grain
    var tile = grainTiles[host.frame & 3];
    ctx.globalAlpha = sigma ? 0.12 : 0.07;
    var ox = -((host.frame * 37) % 128), oy = -((host.frame * 53) % 128);
    for (var gx = ox; gx < host.w; gx += 128) for (var gy = oy; gy < host.h; gy += 128) ctx.drawImage(tile, gx, gy);
    ctx.globalAlpha = 1;
    ctx.drawImage(vignette, 0, 0, host.w, host.h);
    // one-liner
    if (host.lineOn && host.lineAge != null) {
      host.lineAge += dt;
      drawLine(ctx, host, f);
    }
    host.frame++;
  }
  function addFlash(host, a, col) {
    var now = performance.now();
    host.flashTimes = host.flashTimes.filter(function (t) { return now - t < 1000; });
    if (host.flashTimes.length >= 3) return;
    host.flashTimes.push(now); host.flash = Math.min(0.3, Math.max(host.flash, a)); host.flashCol = col;
  }

  /* ---------- public API ---------- */
  var active = null, posters = [];
  V.active = function () { return active; };
  V.setActive = function (card, song) {
    buildShared();
    if (active && active.card === card && active.song === song) return active;
    if (active && active.card !== card) { /* keep its canvas as a poster */ }
    active = makeHost(card, song, 2);
    if (song.sceneOverride && active.sc) song.sceneId = active.sc.id;
    F.section = 'intro'; F.t = 0;
    return active;
  };
  V.resizeActive = function (dprCap) { if (active) { if (dprCap) active.dprCap = dprCap; sizeHost(active); } };
  /* draw one static poster frame into a card (neighbours) */
  V.poster = function (card, song) {
    buildShared();
    if (card.__poster === song.id) return;
    card.__poster = song.id;
    var h = makeHost(card, song, 1.5), f = {};
    for (var k in F) f[k] = F[k];
    f.spectrum = spectrum; f.wave = wave; f.events = []; f.beat = -1; f.section = 'chorus'; f.chorus = true; f.playing = false;
    var saved = { s: spectrum.slice(), w: wave.slice() };
    try {
      for (var i = 0; i < 16; i++) { synthF(f, 2 + i / 12, 1 / 12, 0.8); f.w = h.w; f.h = h.h; f.u = Math.min(h.w, h.h); f.cat = song.cat; f.dpr = h.dpr; h.ctx.setTransform(h.dpr, 0, 0, h.dpr, 0, 0); if (h.sc && h.st) h.sc.draw(h.ctx, h.st, f); }
      h.ctx.setTransform(h.dpr, 0, 0, h.dpr, 0, 0); h.ctx.globalAlpha = 1; h.ctx.globalCompositeOperation = 'source-over';
      h.ctx.globalAlpha = 0.07; h.ctx.drawImage(grainTiles[0], 0, 0); h.ctx.globalAlpha = 1;
      h.ctx.drawImage(vignette, 0, 0, h.w, h.h);
    } catch (e) { console.warn('poster', e); }
    spectrum.set(saved.s); wave.set(saved.w);
    h.st = null; // free state, keep pixels
  };
  V.release = function (card) {
    var cv = card.querySelector('.art canvas');
    if (cv) { cv.width = 0; cv.height = 0; cv.parentNode.removeChild(cv); }
    card.__poster = null;
    if (active && active.card === card) active = null;
  };
  V.forceScene = function (id) {
    if (!active || !IM.scenes[id]) return false;
    active.song.sceneOverride = id; active.song.sceneId = id;
    var card = active.card, song = active.song; active = null;
    V.setActive(card, song); return true;
  };

  /* ---------- loop ---------- */
  var last = 0, frameTimes = [], skip = false, running = false;
  V.paused = false;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden || V.paused) { last = now; return; }
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now;
    var lowTier = IM.store.get().quality === 'low' || V.autoLow;
    if (lowTier && (skip = !skip)) return;
    var t0 = performance.now();
    liveF(F, lowTier ? dt * 2 : dt);
    F.lowTier = !!lowTier;
    if (active) {
      try { sizeHost(active); renderHost(active, F, lowTier ? dt * 2 : dt); } catch (e) { console.warn(e); }
    }
    if (V.onFrame) try { V.onFrame(F); } catch (e) { console.warn(e); }
    var ms = performance.now() - t0;
    frameTimes.push(ms); if (frameTimes.length > 240) frameTimes.shift();
    if (frameTimes.length >= 30 && IM.store.get().quality === 'auto') {
      var s = 0; for (var i = frameTimes.length - 30; i < frameTimes.length; i++) s += frameTimes[i];
      if (s / 30 > 22) V.autoLow = true;
    }
  }
  V.start = function () { if (running) return; running = true; buildShared(); requestAnimationFrame(loop); };
  V.perf = function () {
    var a = frameTimes.slice().sort(function (x, y) { return x - y; }), s = 0;
    for (var i = 0; i < a.length; i++) s += a[i];
    return { avg: a.length ? +(s / a.length).toFixed(2) : 0, p95: a.length ? +a[Math.floor(a.length * 0.95)].toFixed(2) : 0, frames: a.length, lowTier: !!V.autoLow, scene: active && active.sc ? active.sc.id : null };
  };
  V.resetPerf = function () { frameTimes = []; };
  V.particleCount = function () { if (!active) return 0; var n = 0; active.parts.list.forEach(function (o) { if (o.alive) n++; }); return n; };
})();
