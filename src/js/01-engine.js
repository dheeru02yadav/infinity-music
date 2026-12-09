/* 01-engine — audio context, master chain, generated IRs, noise buffers, per-track bus, voice helpers.
   Every function takes ctx so the same code runs in an OfflineAudioContext. */
(function () {
  'use strict';
  var IM = window.IM;
  var E = IM.engine = {};
  IM.audio = IM.audio || {};
  IM.audio.stats = { created: 0, ended: 0, nodes: 0 };

  /* ---------- buffers built in plain JS, cached per sample rate ---------- */
  var dataCache = {};
  function buildIR(sr, T, pre, c0, c1, taps, rng) {
    var n = Math.floor(T * sr), preN = Math.floor(pre * sr), out = [new Float32Array(n), new Float32Array(n)];
    for (var ch = 0; ch < 2; ch++) {
      var a = out[ch], y = 0;
      for (var i = preN; i < n; i++) {
        var k = (i - preN) / (n - preN), tt = (i - preN) / sr;
        var c = c0 + (c1 - c0) * k;
        var x = (rng() * 2 - 1) * Math.exp(-6.9 * tt / T);
        y = c * x + (1 - c) * y;
        a[i] = y;
      }
    }
    if (taps) {
      for (var j = 0; j < 6; j++) {
        var tm = 0.007 + j * (0.036 / 5), g = 0.5 - j * 0.06, idx = Math.floor(tm * sr);
        out[j % 2][idx] += g * (rng() < 0.5 ? -1 : 1) * 4;
      }
    }
    var s = 0; for (ch = 0; ch < 2; ch++) for (i = 0; i < n; i++) s += out[ch][i] * out[ch][i];
    // shape normalised to RMS 0.05 per spec, then scaled so the tail energy per channel is ~0.3
    // (with normalize=false a raw RMS-0.05 IR of 2.8 s would add ~+25 dB of reverb)
    var rms = Math.sqrt(s / (2 * n)) || 1, norm = (0.05 / rms) * Math.sqrt(0.3 / (0.0025 * n));
    for (ch = 0; ch < 2; ch++) for (i = 0; i < n; i++) out[ch][i] *= norm;
    return out;
  }
  function getData(sr) {
    if (dataCache[sr]) return dataCache[sr];
    var rng = IM.makeRng('1337');
    var d = {};
    d.room = buildIR(sr, 0.7, 0.006, 0.9, 0.35, false, rng.fork('room'));
    d.hall = buildIR(sr, 2.8, 0.014, 0.8, 0.15, true, rng.fork('hall'));
    var n = sr * 2, w = new Float32Array(n), p = new Float32Array(n), r = rng.fork('noise');
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var i = 0; i < n; i++) {
      var x = r() * 2 - 1; w[i] = x;
      b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.96900 * b2 + x * 0.1538520;
      b3 = 0.86650 * b3 + x * 0.3104856; b4 = 0.55000 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.0168980;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
    }
    d.white = w; d.pink = p;
    // vinyl crackle 4 s: pink at -38 dB + Poisson impulses 14/s
    var cn = sr * 4, cr = new Float32Array(cn), rc = rng.fork('crackle'), pk = IM.dbToGain(-38) / 0.3;
    for (i = 0; i < cn; i++) cr[i] = p[i % n] * pk;
    var tpos = 0;
    while (true) {
      tpos += -Math.log(1 - rc()) / 14; var at = Math.floor(tpos * sr); if (at >= cn - 4) break;
      var len = 1 + Math.floor(rc() * 3), amp = (0.05 + rc() * 0.35) * (rc() < 0.5 ? -1 : 1);
      for (var q = 0; q < len; q++) cr[at + q] += amp * (1 - q / len);
    }
    d.crackle = cr;
    dataCache[sr] = d; return d;
  }
  function toBuffer(ctx, chans) {
    var b = ctx.createBuffer(chans.length, chans[0].length, ctx.sampleRate);
    for (var c = 0; c < chans.length; c++) b.getChannelData(c).set(chans[c]);
    return b;
  }

  /* PeriodicWaves */
  function waves(ctx) {
    var W = {};
    function fromAmps(amps) {
      var re = new Float32Array(amps.length + 1), im = new Float32Array(amps.length + 1);
      for (var i = 0; i < amps.length; i++) im[i + 1] = amps[i];
      return ctx.createPeriodicWave(re, im, { disableNormalization: false });
    }
    function pulse(duty) {
      var a = []; for (var n = 1; n <= 40; n++) a.push((2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty));
      // pulse = cos series; use real part
      var re = new Float32Array(41), im = new Float32Array(41);
      for (n = 1; n <= 40; n++) re[n] = a[n - 1];
      return ctx.createPeriodicWave(re, im);
    }
    var s = []; for (var n = 1; n <= 28; n++) s.push(Math.pow(n, -0.55) * (1 + 0.6 * Math.sin(1.3 * n)));
    W.sitar = fromAmps(s);
    var t = []; for (n = 1; n <= 20; n++) t.push(Math.pow(n, -0.8));
    W.tanpura = fromAmps(t);
    W.p125 = pulse(0.125); W.p25 = pulse(0.25); W.p50 = pulse(0.5);
    return W;
  }

  function makeShaper(ctx, fn, n) {
    var ws = ctx.createWaveShaper(), c = new Float32Array(n || 2048);
    for (var i = 0; i < c.length; i++) { var x = i / (c.length - 1) * 2 - 1; c[i] = fn(x); }
    ws.curve = c; return ws;
  }
  E.makeShaper = makeShaper;
  E.tanhShaper = function (ctx, k) {
    var t = Math.tanh(k); return makeShaper(ctx, function (x) { return Math.tanh(k * x) / t; }, 1024);
  };

  /* ---------- master chain (once per context) ---------- */
  E.master = function (ctx) {
    if (ctx.__imMaster) return ctx.__imMaster;
    var M = {};
    var d = getData(ctx.sampleRate);
    M.input = ctx.createGain();
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.7;
    var ca = ctx.createDynamicsCompressor();
    ca.threshold.value = -16; ca.knee.value = 10; ca.ratio.value = 3.5; ca.attack.value = 0.006; ca.release.value = 0.2;
    var mk = ctx.createGain(); mk.gain.value = IM.dbToGain(3);
    var cb = ctx.createDynamicsCompressor();
    cb.threshold.value = -3; cb.knee.value = 0; cb.ratio.value = 20; cb.attack.value = 0.001; cb.release.value = 0.08;
    var tn = Math.tanh(1.4);
    var ws = makeShaper(ctx, function (x) { return 0.97 * Math.tanh(1.4 * x) / tn; }, 2048); ws.oversample = 'none';
    M.vol = ctx.createGain(); M.vol.gain.value = 0.9;
    M.analyser = ctx.createAnalyser(); M.analyser.fftSize = 1024; M.analyser.smoothingTimeConstant = 0.78;
    M.input.connect(hp); hp.connect(ca); ca.connect(mk); mk.connect(cb); cb.connect(ws); ws.connect(M.vol);
    M.vol.connect(M.analyser); M.analyser.connect(ctx.destination);
    M.revReturn = ctx.createGain(); M.revReturn.gain.value = 0.9; M.revReturn.connect(M.input);
    M.conv = {};
    ['room', 'hall'].forEach(function (k) {
      var cv = ctx.createConvolver(); cv.normalize = false; cv.buffer = toBuffer(ctx, d[k]); cv.connect(M.revReturn); M.conv[k] = cv;
    });
    M.white = toBuffer(ctx, [d.white]); M.pink = toBuffer(ctx, [d.pink]); M.crackle = toBuffer(ctx, [d.crackle]);
    M.waves = waves(ctx);
    ctx.__imMaster = M; return M;
  };

  /* ---------- per-track bus ---------- */
  E.makeBus = function (ctx, song, cfg) {
    var M = E.master(ctx), B = { ctx: ctx, M: M, nodes: [] };
    function g(v) { var n = ctx.createGain(); n.gain.value = v; B.nodes.push(n); return n; }
    function f(type, fr, q) { var n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = fr; if (q !== undefined) n.Q.value = q; B.nodes.push(n); return n; }
    B.fader = g(0); B.revFader = g(0);
    B.tone = f('lowpass', cfg.toneCap || 18000, 0.5);
    B.dry = g(1); B.duck = g(1);
    B.dly = g(1);
    var dl = ctx.createDelay(3); B.nodes.push(dl);
    dl.delayTime.value = (cfg.quarterDelay ? 1.0 : 0.75) * 60 / song.bpm;
    var fl = f('lowpass', 2800, 0.5), fh = f('highpass', 300, 0.5), fb = g(0.38), dw = g(0.8);
    B.dly.connect(dl); dl.connect(fl); fl.connect(fh); fh.connect(fb); fb.connect(dl); fh.connect(dw); dw.connect(B.tone);
    B.dry.connect(B.tone); B.duck.connect(B.tone);
    B.tone.connect(B.fader); B.fader.connect(M.input);
    B.rev = g(cfg.revBoost || 1); B.rev.connect(B.revFader); B.revFader.connect(M.conv[cfg.ir || 'hall']);
    B.dispose = function () { B.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} }); B.nodes = []; if (B.loops) B.loops.forEach(function (s) { try { s.stop(); } catch (e) {} }); };
    B.setFader = function (v, t, tau) {
      [B.fader.gain, B.revFader.gain].forEach(function (p) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); });
    };
    B.duckAt = function (t, depth) {
      if (!depth) return;
      B.duck.gain.setTargetAtTime(1 - depth, t, 0.004);
      B.duck.gain.setTargetAtTime(1, t + 0.025, 0.09);
    };
    // lazily built shared buses
    B.get = function (name) {
      if (B[name]) return B[name];
      var inp;
      if (name === 'drive808') {
        inp = g(1); var k = 1 + (cfg.drive808 || 0.5) * 7, sh = E.tanhShaper(ctx, k); B.nodes.push(sh);
        var lp = f('lowpass', cfg.lp808 || 3000, 0.7), mk = g(0.3 * (cfg.__lin ? cfg.__lin.bass : 1));
        inp.connect(sh); sh.connect(lp); lp.connect(mk); mk.connect(B.duck);
      } else if (name === 'gtrL' || name === 'gtrR') {
        inp = g(1); var hp = f('highpass', 110, 0.7);
        var s2 = makeShaper(ctx, function (x) { return x >= 0 ? Math.tanh(22 * x) : Math.tanh(16 * x) * 0.92; }, 1024); s2.oversample = '2x'; B.nodes.push(s2);
        var l2 = f('lowpass', 4200, 0.7), pk = f('peaking', 850, 1); pk.gain.value = 3;
        var pn = ctx.createStereoPanner(); pn.pan.value = name === 'gtrL' ? -0.7 : 0.7; B.nodes.push(pn);
        var lv = g(0.32 * (cfg.__lin ? cfg.__lin.chords : 1));
        inp.connect(hp); hp.connect(s2); s2.connect(l2); l2.connect(pk); pk.connect(lv); lv.connect(pn); pn.connect(B.dry);
        var rs = g(0.12); lv.connect(rs); rs.connect(B.rev);
      } else if (name === 'gtrLead') {
        inp = g(1); var s3 = E.tanhShaper(ctx, 14); B.nodes.push(s3);
        var l3 = f('lowpass', 3200, 0.7), lv3 = g(0.35 * (cfg.__lin ? cfg.__lin.lead : 1));
        inp.connect(s3); s3.connect(l3); l3.connect(lv3); lv3.connect(B.dry);
        var ds = g(0.25); lv3.connect(ds); ds.connect(B.dly);
      }
      B[name] = inp; return inp;
    };
    // texture loops
    B.loops = [];
    B.startLoop = function (kind, t, gainDb) {
      var src = ctx.createBufferSource(); src.loop = true; B.loops.push(src); B.nodes.push(src);
      var out = g(IM.dbToGain(gainDb));
      if (kind === 'crackle') {
        src.buffer = M.crackle; var bp = f('bandpass', 3000, 0.5); src.connect(bp); bp.connect(out); out.gain.value *= 3;
      } else if (kind === 'rain') {
        src.buffer = M.white; var h1 = f('highpass', 500, 0.7), b1 = f('bandpass', 2400, 0.4);
        var lfo = ctx.createOscillator(); lfo.frequency.value = 0.2; var lg = g(IM.dbToGain(gainDb) * 0.15);
        lfo.connect(lg); lg.connect(out.gain); lfo.start(t); B.loops.push(lfo); B.nodes.push(lfo);
        src.connect(h1); h1.connect(b1); b1.connect(out); out.gain.value *= 0.4;
      } else if (kind === 'wind') {
        src.buffer = M.pink; var b2 = f('bandpass', 500, 1.2);
        var l2 = ctx.createOscillator(); l2.frequency.value = 0.07; var lg2 = g(250);
        l2.connect(lg2); lg2.connect(b2.frequency); l2.start(t); B.loops.push(l2); B.nodes.push(l2);
        src.connect(b2); b2.connect(out); out.gain.value *= 2.5;
      }
      var tgt = out.gain.value; out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(tgt, t, 0.5);
      out.connect(B.dry); src.start(t, Math.random() * 1.5);
      return out;
    };
    return B;
  };

  /* ---------- envelope helper (never exponential to 0) ---------- */
  /* returns the time the voice may stop */
  E.env = function (p, t, A, D, S, peak, tOff, R) {
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + A);
    p.setTargetAtTime(S * peak, t + A, Math.max(0.001, D / 3));
    if (tOff === undefined || tOff === null) return t + A + D * 2.2 + 0.02;
    tOff = Math.max(tOff, t + A);
    p.setTargetAtTime(0, tOff, Math.max(0.001, R / 3));
    return tOff + R * 2 + 0.02;
  };

  /* ---------- context ---------- */
  IM.audio.unlock = function () {
    var A = IM.audio;
    if (!A.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      try { A.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { A.ctx = new AC(); }
      var M = E.master(A.ctx); A.analyser = M.analyser;
    }
    if (A.ctx.state !== 'running') { try { A.ctx.resume(); } catch (e) {} }
    return A.ctx;
  };
  IM.audio.outputLatency = function () {
    var c = IM.audio.ctx; if (!c) return 0;
    var l = (c.outputLatency || 0) + (c.baseLatency || 0);
    return isFinite(l) ? Math.min(l, 0.5) : 0;
  };
})();
