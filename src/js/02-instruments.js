/* 02-instruments — every recipe of PLAN section 3.
   Signature: IM.inst[name](tr, t, a, ev, dur)  tr = {ctx, B (bus), M (master), song, cfg, live}
   a = linear amplitude (velocity x mix), ev = bar event ({midi, notes, x...}), dur = seconds. */
(function () {
  'use strict';
  var IM = window.IM, E = IM.engine, mtof = IM.mtof;
  var I = IM.inst = {};
  var S = IM.audio.stats;

  /* ---------- voice: collects nodes, disconnects all when its last source ends ---------- */
  function V(tr) {
    this.tr = tr; this.ctx = tr.ctx; this.nodes = []; this.srcs = 0; this.dead = false;
    tr.live = (tr.live || 0) + 1; S.created++;
    this.t0 = 1e9; this.t1 = 0; if (tr.spans) tr.spans.push(this);
  }
  V.prototype._src = function (s, t, end) {
    var self = this; this.srcs++; this.nodes.push(s); S.nodes++;
    s.onended = function () { if (--self.srcs <= 0) self.done(); };
    s.start(t); s.stop(end); if (t < this.t0) this.t0 = t; if (end > this.t1) this.t1 = end;
    return s;
  };
  V.prototype.done = function () {
    if (this.dead) return; this.dead = true;
    for (var i = 0; i < this.nodes.length; i++) { try { this.nodes[i].disconnect(); } catch (e) {} }
    this.nodes = []; this.tr.live--; S.ended++;
  };
  V.prototype.osc = function (type, f, t, end, wave) {
    var o = this.ctx.createOscillator();
    if (wave) o.setPeriodicWave(wave); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    return this._src(o, t, end);
  };
  V.prototype.noise = function (t, end, pink, rate) {
    var s = this.ctx.createBufferSource(); s.buffer = pink ? this.tr.M.pink : this.tr.M.white; s.loop = true;
    if (rate) s.playbackRate.value = rate;
    this.srcs++; this.nodes.push(s); var self = this;
    s.onended = function () { if (--self.srcs <= 0) self.done(); };
    s.start(t, Math.random() * 1.6); s.stop(end); if (t < this.t0) this.t0 = t; if (end > this.t1) this.t1 = end;
    return s;
  };
  V.prototype.gain = function (v) { var g = this.ctx.createGain(); g.gain.value = v === undefined ? 1 : v; this.nodes.push(g); return g; };
  V.prototype.filter = function (type, f, Q) {
    var b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (Q !== undefined) b.Q.value = Q; this.nodes.push(b); return b;
  };
  V.prototype.pan = function (p) { var n = this.ctx.createStereoPanner(); n.pan.value = IM.clamp(p, -1, 1); this.nodes.push(n); return n; };
  V.prototype.send = function (node, rev, dly) {
    if (rev) { var r = this.gain(rev * (this.tr.cfg.revMul || 1)); node.connect(r); r.connect(this.tr.B.rev); }
    if (dly) { var d = this.gain(dly); node.connect(d); d.connect(this.tr.B.dly); }
  };
  function chain() { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; }
  /* percussive amp: 0 -> a in A, decay tau D/3 */
  function perc(p, t, a, A, D) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(a, t + A); p.setTargetAtTime(0, t + A, D / 3); return t + A + D * 2.4 + 0.02; }
  I._V = V;

  /* ================= DRUMS ================= */
  var KICKS = {
    punch: [160, 50, 0.05, 0.22, 0.25, 0], house: [120, 45, 0.07, 0.38, 0.12, 0.1], hard: [200, 52, 0.04, 0.26, 0.40, 0.6],
    trap: [150, 48, 0.03, 0.16, 0.35, 0.2], acoustic: [130, 58, 0.035, 0.18, 0.5, 0], dusty: [110, 46, 0.06, 0.24, 0.08, 0.15], soft: [90, 44, 0.08, 0.30, 0, 0]
  };
  I.kick = function (tr, t, a, ev) {
    var k = KICKS[(ev && ev.x && ev.x.variant) || tr.cfg.kick || 'punch'], v = new V(tr);
    var end = t + k[3] * 2.6 + 0.05;
    var o = v.osc('sine', k[0], t, end);
    o.frequency.exponentialRampToValueAtTime(k[1], t + k[2]);
    var g = v.gain(0), out = g;
    if (k[5] > 0) { perc(g.gain, t, 0.9, 0.0015, k[3]); var ws = E.tanhShaper(tr.ctx, 1 + k[5] * 4); v.nodes.push(ws); g.connect(ws); out = v.gain(a * 0.9); ws.connect(out); }
    else perc(g.gain, t, a, 0.0015, k[3]);
    o.connect(g); out.connect(tr.B.dry);
    // upper "beater" layer so the kick reads on phone speakers
    var o2 = v.osc('triangle', k[0] * 2, t, t + 0.08); o2.frequency.exponentialRampToValueAtTime(k[1] * 2.2, t + k[2]);
    var g2 = v.gain(0); perc(g2.gain, t, a * 0.22, 0.001, 0.05); o2.connect(g2); g2.connect(tr.B.dry);
    if (k[4] > 0) {
      var n = v.noise(t, t + 0.03), hp = v.filter('highpass', 2000, 0.7), gn = v.gain(0);
      perc(gn.gain, t, a * k[4], 0.0005, 0.003);
      chain(n, hp, gn, tr.B.dry);
      if (tr.cfg.kick === 'acoustic') { var n2 = v.noise(t, t + 0.06), lp = v.filter('lowpass', 900, 0.7), g3 = v.gain(0); perc(g3.gain, t, a * 0.5, 0.001, 0.025); chain(n2, lp, g3, tr.B.dry); }
      if (tr.cfg.kick === 'dusty') hp.type = 'lowpass', hp.frequency.value = 2500;
    }
    tr.B.duckAt(t, tr.cfg.duck);
  };
  I.snare = function (tr, t, a, ev) {
    var kind = (ev && ev.x && ev.x.kind) || tr.cfg.snare || 'std', v = new V(tr);
    var bodyF = { std: 220, rock: 190, gated: 210, lofi: 180, trap: 240 }[kind] || 220;
    var bodyD = kind === 'rock' ? 0.14 : 0.11, nD = { std: 0.16, rock: 0.22, gated: 0.28, lofi: 0.12, trap: 0.13 }[kind] || 0.16;
    if (kind === 'lofi') t += 0.012;
    var o = v.osc('triangle', bodyF, t, t + bodyD * 3); o.frequency.linearRampToValueAtTime(bodyF * 0.77, t + 0.03);
    var gb = v.gain(0); perc(gb.gain, t, a * 0.5, 0.001, bodyD); chain(o, gb, tr.B.dry);
    var end = t + nD * 3;
    var n = v.noise(t, end), hp = v.filter('highpass', kind === 'trap' ? 2000 : 1200, 0.7), bp = v.filter('bandpass', 3500, 0.6);
    var gn = v.gain(0);
    if (kind === 'gated') {
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(a * 0.8, t + 0.001); gn.gain.setTargetAtTime(a * 0.45, t + 0.001, 0.12);
      gn.gain.setTargetAtTime(0, t + 0.22, 0.004);
    } else perc(gn.gain, t, a * 0.8, 0.001, nD);
    chain(n, hp, bp, gn, tr.B.dry);
    if (kind === 'lofi') { bp.type = 'lowpass'; bp.frequency.value = 4500; }
    var rev = { std: 0.15, rock: 0.25, gated: 0.6, lofi: 0.15, trap: 0.12 }[kind];
    if (kind === 'gated') {
      var rg = v.gain(0); rg.gain.setValueAtTime(rev, t); rg.gain.setTargetAtTime(0, t + 0.25, 0.004);
      gn.connect(rg); rg.connect(tr.B.rev); gb.connect(rg);
    } else v.send(gn, rev);
  };
  I.clap = function (tr, t, a) {
    a *= 3; // narrow band-pass loses most of the noise energy
    var v = new V(tr), n = v.noise(t, t + 0.6), bp = v.filter('bandpass', 1400, 1.1), hp = v.filter('highpass', 600, 0.7), g = v.gain(0);
    var p = g.gain; p.setValueAtTime(0, t);
    [0, 0.010, 0.021].forEach(function (d) { p.setValueAtTime(a, t + d); p.setTargetAtTime(0, t + d + 0.001, 0.003); });
    p.setValueAtTime(a, t + 0.033); p.setTargetAtTime(0, t + 0.034, 0.14 / 3);
    chain(n, bp, hp, g, tr.B.dry); v.send(g, 0.3);
  };
  I.hat = function (tr, t, a, ev) {
    var v = new V(tr), n = v.noise(t, t + 0.12), hp = v.filter('highpass', 7500, 0.8), g = v.gain(0);
    perc(g.gain, t, a, 0.001, (ev && ev.x && ev.x.d) || 0.035);
    var last = chain(n, hp, g);
    if (tr.cfg.lofiHat) { var lp = v.filter('lowpass', 8000, 0.7); last.connect(lp); last = lp; }
    last.connect(tr.B.dry);
    if (tr.oh) { try { tr.oh.gain.setTargetAtTime(0, t, 0.01); } catch (e) {} tr.oh = null; }
  };
  I.ohat = function (tr, t, a) {
    var v = new V(tr), n = v.noise(t, t + 0.9), hp = v.filter('highpass', 6500, 0.7), bp = v.filter('bandpass', 9000, 0.7), g = v.gain(0);
    perc(g.gain, t, a, 0.002, 0.28); chain(n, hp, bp, g, tr.B.dry); tr.oh = g;
  };
  I.rim = function (tr, t, a) {
    var v = new V(tr), end = t + 0.08;
    var o1 = v.osc('sine', 1700, t, end), o2 = v.osc('triangle', 480, t, end), g = v.gain(0); perc(g.gain, t, a * 0.6, 0.0005, 0.02);
    o1.connect(g); o2.connect(g); g.connect(tr.B.dry);
    var n = v.noise(t, end), bp = v.filter('bandpass', 2500, 4), gn = v.gain(0); perc(gn.gain, t, a * 0.8, 0.0005, 0.012); chain(n, bp, gn, tr.B.dry);
  };
  I.tom = function (tr, t, a, ev) {
    var f = [160, 120, 90][(ev && ev.x && ev.x.w) || 0], v = new V(tr), end = t + 0.8;
    var o = v.osc('sine', f, t, end); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.12);
    var o2 = v.osc('triangle', f * 2, t, t + 0.2); o2.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.12);
    var g = v.gain(0); perc(g.gain, t, a, 0.001, 0.25); o.connect(g);
    var g2 = v.gain(0); perc(g2.gain, t, a * 0.25, 0.001, 0.08); o2.connect(g2); g2.connect(tr.B.dry);
    var n = v.noise(t, t + 0.05), lp = v.filter('lowpass', 1000, 0.7), gn = v.gain(0); perc(gn.gain, t, a * 0.4, 0.001, 0.03);
    chain(n, lp, gn, tr.B.dry); g.connect(tr.B.dry); v.send(g, 0.2);
  };
  I.crash = function (tr, t, a) {
    var v = new V(tr), n = v.noise(t, t + 3.4), hp = v.filter('highpass', 4000, 0.7), bp = v.filter('bandpass', 7000, 0.5), g = v.gain(0);
    perc(g.gain, t, a * 0.35 * 2, 0.002, 1.4); chain(n, hp, bp, g, tr.B.dry); v.send(g, 0.4);
  };
  I.ride = function (tr, t, a) {
    var v = new V(tr), n = v.noise(t, t + 0.9), bp = v.filter('bandpass', 6500, 2), g = v.gain(0);
    perc(g.gain, t, a, 0.001, 0.35); chain(n, bp, g, tr.B.dry);
    var o = v.osc('square', 5300, t, t + 0.9), go = v.gain(0); perc(go.gain, t, a * 0.1, 0.001, 0.35); chain(o, go, tr.B.dry);
  };
  I.shaker = function (tr, t, a) {
    var v = new V(tr), n = v.noise(t, t + 0.15), bp = v.filter('bandpass', 6000, 1.2), g = v.gain(0);
    perc(g.gain, t, a, 0.012, 0.045); chain(n, bp, g, tr.B.dry);
  };
  I.hatpedal = function (tr, t, a) {
    var v = new V(tr), n = v.noise(t, t + 0.08), hp = v.filter('bandpass', 8000, 1.5), g = v.gain(0); perc(g.gain, t, a, 0.004, 0.03); chain(n, hp, g, tr.B.dry);
  };
  I.riser = function (tr, t, a, ev, dur) {
    var v = new V(tr), end = t + dur + 0.1, n = v.noise(t, end), bp = v.filter('bandpass', 400, 1.5), g = v.gain(0);
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(6000, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    chain(n, bp, g, tr.B.dry); v.send(g, 0.3);
  };
  I.impact = function (tr, t, a) {
    var v = new V(tr), o = v.osc('sine', 110, t, t + 1.2); o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
    var g = v.gain(0); perc(g.gain, t, a * 0.8, 0.002, 0.5); chain(o, g, tr.B.dry);
    var n = v.noise(t, t + 3), lp = v.filter('lowpass', 1200, 0.7), gn = v.gain(0); perc(gn.gain, t, a * 0.4, 0.004, 1.2);
    chain(n, lp, gn, tr.B.dry); v.send(gn, 0.6); v.send(g, 0.3);
  };

  /* ================= BASS ================= */
  I.b808 = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), hold = tr.cfg.hold808;
    a = a / ((tr.cfg.__lin && tr.cfg.__lin.bass) || 1) * 0.5; // mix gain is applied after the drive stage
    var D = IM.clamp(dur, 0.9, 1.6), end = hold ? t + dur + 0.2 : t + Math.max(dur, 0.2) + 0.2;
    var o = v.osc('sine', f * 2.2, t, end);
    if (ev.x && ev.x.glideFrom) { o.frequency.setValueAtTime(mtof(ev.x.glideFrom), t); o.frequency.setTargetAtTime(f, t + 0.01, 0.03); }
    else o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (ev.x && ev.x.glideTo) o.frequency.setTargetAtTime(mtof(ev.x.glideTo), t + dur * 0.5, 0.08);
    var o2 = v.osc('triangle', f * 2, t, end); o2.frequency.setValueAtTime(f * 2, t);
    if (ev.x && ev.x.glideFrom) { o2.frequency.setValueAtTime(mtof(ev.x.glideFrom) * 2, t); o2.frequency.setTargetAtTime(f * 2, t + 0.01, 0.03); }
    var g2 = v.gain(0.12); o2.connect(g2);
    var g = v.gain(0); o.connect(g); g2.connect(g);
    var p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(a, t + 0.004);
    if (hold) { p.setTargetAtTime(a * 0.8, t + 0.004, 0.4); p.setTargetAtTime(0, t + dur, 0.02); }
    else { p.setTargetAtTime(0, t + 0.004, D / 3); p.setTargetAtTime(0, t + Math.max(dur, 0.12), 0.02); }
    g.connect(tr.B.get('drive808'));
  };
  I.sub = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), pl = tr.cfg.subPluck;
    var tOff = t + dur, o = v.osc('sine', f, t, tOff + 0.3), o2 = v.osc('triangle', f * 2, t, tOff + 0.3);
    var g2 = v.gain(0.15), lp = v.filter('lowpass', 500, 0.7), g = v.gain(0);
    o2.connect(g2); g2.connect(lp); o.connect(lp);
    // harmonic layer for phone speakers
    var o3 = v.osc('sawtooth', f * 2, t, tOff + 0.3), l3 = v.filter('lowpass', 1200, 0.7), g3 = v.gain(0.22); chain(o3, l3, g3, g);
    var end = pl ? E.env(g.gain, t, 0.01, 0.18, 0.3, a, tOff, 0.08) : E.env(g.gain, t, 0.01, 0.2, 0.8, a, tOff, 0.08);
    lp.connect(g); g.connect(tr.B.duck);
  };
  I.saw = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), funk = tr.cfg.funkBass, tOff = t + dur, end = tOff + 0.2;
    var l1 = v.filter('lowpass', 180, funk ? 6 : 4), l2 = v.filter('lowpass', 180, 0.7);
    [-7, 7].forEach(function (c) { var o = v.osc('sawtooth', f, t, end); o.detune.value = c; o.connect(l1); });
    if (tr.cfg.subSquare) { var sq = v.osc('square', f / 2, t, end), gs = v.gain(0.3); chain(sq, gs, l1); }
    [l1.frequency, l2.frequency].forEach(function (p) { p.setValueAtTime(180, t); p.linearRampToValueAtTime(1400, t + 0.01); p.setTargetAtTime(300 + (funk ? 300 : 0), t + 0.01, 0.05 + 0.04); });
    var g = v.gain(0); E.env(g.gain, t, 0.004, 0.18, 0.55, a * 0.5, tOff, 0.06);
    chain(l1, l2, g, tr.B.duck);
  };
  I.pick = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur, end = tOff + 0.2;
    var o = v.osc('sawtooth', f, t, end), o2 = v.osc('square', f, t, end), g2 = v.gain(0.5), lp = v.filter('lowpass', 1600, 0.8);
    o.connect(lp); o2.connect(g2); g2.connect(lp);
    var ws = E.tanhShaper(tr.ctx, 1.9); v.nodes.push(ws);
    var g = v.gain(0); E.env(g.gain, t, 0.003, 0.25, 0.6, a * 0.5, tOff, 0.05);
    chain(lp, ws, g, tr.B.duck);
  };
  I.walk = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur, end = tOff + 0.3;
    var lp = v.filter('lowpass', 900, 0.8); lp.frequency.setValueAtTime(900, t); lp.frequency.setTargetAtTime(350, t, 0.05);
    [['triangle', 1, 1], ['sine', 1, 0.6], ['sine', 2, 0.2]].forEach(function (d) {
      var o = v.osc(d[0], f * d[1] * 0.97, t, end); o.frequency.setTargetAtTime(f * d[1], t, 0.01);
      var g = v.gain(d[2]); o.connect(g); g.connect(lp);
    });
    var g = v.gain(0); E.env(g.gain, t, 0.008, 0.35, 0.35, a, tOff, 0.09); lp.connect(g); g.connect(tr.B.duck);
    var n = v.noise(t, t + 0.05), nl = v.filter('lowpass', 400, 0.7), gn = v.gain(0); perc(gn.gain, t, a * 0.25, 0.001, 0.012); chain(n, nl, gn, tr.B.dry);
  };
  I.chiptri = function (tr, t, a, ev, dur) {
    var v = new V(tr), tOff = t + dur, o = v.osc('triangle', mtof(ev.midi), t, tOff + 0.1), g = v.gain(0);
    E.env(g.gain, t, 0.002, 0.01, 1, a, tOff, 0.02); chain(o, g, tr.B.dry);
  };

  /* ================= KEYS / PADS / LEADS ================= */
  I.epiano = function (tr, t, a, ev, dur) {
    var notes = ev.notes || [ev.midi], lofi = tr.cfg.lofiKeys;
    var v = new V(tr), tOff = t + dur, end = tOff + 0.9;
    var lp = v.filter('lowpass', lofi ? 2800 : 5000, 0.7), pn = v.pan(0);
    var lfo = v.osc('sine', 4.8, t, end), lg = v.gain(0.25); lfo.connect(lg); lg.connect(pn.pan);
    var wow = null; if (lofi) { wow = v.osc('sine', 0.45, t, end); }
    var vel = ev.vel || 0.8, g = v.gain(0);
    E.env(g.gain, t, 0.003, 1.2, 0.25, a / Math.sqrt(notes.length), tOff, 0.25);
    notes.forEach(function (m) {
      var f = mtof(m), c = v.osc('sine', f, t, end), mod = v.osc('sine', f, t, end), mg = v.gain(0);
      mg.gain.setValueAtTime(f * 1.6 * vel, t); mg.gain.setTargetAtTime(f * 0.3 * vel, t, 0.35);
      mod.connect(mg); mg.connect(c.frequency);
      var c2 = v.osc('sine', f, t, t + 0.4), m2 = v.osc('sine', f * 14, t, t + 0.4), m2g = v.gain(0), c2g = v.gain(0.25);
      m2g.gain.setValueAtTime(f * 14 * 0.5, t); m2g.gain.setTargetAtTime(0, t, 0.02); m2.connect(m2g); m2g.connect(c2.frequency);
      c2.connect(c2g); c2g.connect(g); c.connect(g);
      if (wow) { var wg = v.gain(9); wow.connect(wg); wg.connect(c.detune); }
    });
    chain(g, lp, pn, tr.B.duck); v.send(pn, 0.25, tr.cfg.keysDly || 0);
  };
  I.piano = function (tr, t, a, ev, dur) {
    var notes = ev.notes || [ev.midi], vel = ev.vel || 0.8;
    notes.forEach(function (m, i) {
      var v = new V(tr), f = mtof(m), D = IM.clamp(2.8 - (m - 48) / 36 * 1.8, 1.0, 2.8);
      var tOff = t + Math.min(dur, D * 1.2), end = tOff + 0.6;
      var lp = v.filter('lowpass', 1800 + vel * 3500, 0.5); lp.frequency.setTargetAtTime(700, t, 0.25);
      var g = v.gain(0); E.env(g.gain, t, 0.003, D, 0, a / Math.sqrt(notes.length), tOff, 0.18);
      var o1 = v.osc('triangle', f, t, end); o1.connect(lp);
      var o2 = v.osc('sine', f * 2, t, end), g2 = v.gain(0); perc(g2.gain, t, 0.35, 0.003, D * 0.6); o2.connect(g2); g2.connect(lp);
      var o3 = v.osc('sawtooth', f, t, end); o3.detune.value = 3; var g3 = v.gain(0.18); o3.connect(g3); g3.connect(lp);
      var n = v.noise(t, t + 0.03), bp = v.filter('bandpass', 2500, 1), gn = v.gain(0); perc(gn.gain, t, 0.08, 0.001, 0.008); chain(n, bp, gn, lp);
      var pn = v.pan((m - 66) / 40); chain(lp, g, pn, tr.B.duck); v.send(pn, tr.cfg.pianoRev || 0.28, tr.cfg.pianoDly || 0);
    });
  };
  I.pad = function (tr, t, a, ev, dur) {
    var notes = (ev.notes || [ev.midi]).slice(0, 4), v = new V(tr), tOff = t + dur, end = tOff + 4.5;
    var three = tr.cfg.pad3, cut = tr.cfg.padLP || 1600;
    var lp = v.filter('lowpass', cut, 0.8), lfo = v.osc('sine', 0.12, t, end), lg = v.gain(300); lfo.connect(lg); lg.connect(lp.frequency);
    var det = three ? [-14, 0, 14] : [-11, 11], per = 1 / Math.sqrt(notes.length * det.length);
    notes.forEach(function (m) {
      det.forEach(function (c) { var o = v.osc('sawtooth', mtof(m + (ev.x && ev.x.oct ? ev.x.oct : 0)), t, end); o.detune.value = c; var g = v.gain(per); o.connect(g); g.connect(lp); });
    });
    var g = v.gain(0); E.env(g.gain, t, 0.6, 0.8, 0.8, a, tOff, 1.4);
    chain(lp, g, tr.B.duck); v.send(g, 0.5);
  };
  I.strings = function (tr, t, a, ev, dur) {
    var notes = (ev.notes || [ev.midi]).slice(0, 4), v = new V(tr), tOff = t + dur, end = tOff + 3;
    var lp = v.filter('lowpass', 2200, 0.7), hp = v.filter('highpass', 180, 0.7);
    var vib = v.osc('sine', 5.2, t, end), vg = v.gain(0); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(6, t + 0.4); vib.connect(vg);
    var per = 1 / Math.sqrt(notes.length * 2.2);
    notes.forEach(function (m) {
      [[0, -8, 1], [0, 8, 1], [12, 0, 0.2]].forEach(function (d) {
        var o = v.osc('sawtooth', mtof(m + d[0]), t, end); o.detune.value = d[1]; vg.connect(o.detune);
        var g = v.gain(per * d[2]); o.connect(g); g.connect(lp);
      });
    });
    var g = v.gain(0); E.env(g.gain, t, tr.cfg.strAtk || 0.35, 0.5, 0.85, a, tOff, 0.9);
    chain(lp, hp, g, tr.B.duck); v.send(g, 0.45);
  };
  I.pluck = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + Math.min(dur, 0.5), end = tOff + 0.4;
    var o = v.osc('sawtooth', f, t, end), o2 = v.osc('square', f, t, end), g2 = v.gain(0.5), lp = v.filter('lowpass', 5000, 2);
    lp.frequency.setValueAtTime(5000, t); lp.frequency.setTargetAtTime(500, t, 0.05);
    o.connect(lp); o2.connect(g2); g2.connect(lp);
    var g = v.gain(0); E.env(g.gain, t, 0.002, 0.22, 0, a * 0.6, tOff, 0.1);
    chain(lp, g, tr.B.dry); v.send(g, 0.2, 0.3);
  };
  I.bell = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + Math.min(2, Math.max(0.6, dur * 3)), end = tOff + 1.05;
    var c = v.osc('sine', f, t, end), m = v.osc('sine', f * 3.5, t, end), mg = v.gain(0);
    mg.gain.setValueAtTime(f * 3.5 * 2.2 * 0.3, t); mg.gain.setTargetAtTime(f * 3.5 * 0.2 * 0.3, t, 0.4); m.connect(mg); mg.connect(c.frequency);
    var p = v.osc('sine', f * 2.76, t, end), pg = v.gain(0.2); p.connect(pg);
    var g = v.gain(0); E.env(g.gain, t, 0.002, 1.8, 0, a, tOff, 0.5);
    c.connect(g); pg.connect(g); g.connect(tr.B.dry); v.send(g, 0.5, 0.25);
  };
  I.brass = function (tr, t, a, ev, dur) {
    var notes = ev.notes || [ev.midi], v = new V(tr), lead = ev.x && ev.x.lead, tOff = t + dur, end = tOff + 0.5;
    var vel = ev.vel || 0.8, ws = E.tanhShaper(tr.ctx, 1.6); v.nodes.push(ws);
    var lp = v.filter('lowpass', 400, 1.2), pk = lead ? 2400 : 2800 + vel * 1500;
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(pk, t + 0.04); lp.frequency.setTargetAtTime(1500, t + 0.04, 0.12);
    var vib = null;
    if (lead && dur > 0.25) { vib = v.osc('sine', 5.5, t, end); var vgg = v.gain(0); vgg.gain.setValueAtTime(0, t + 0.25); vgg.gain.linearRampToValueAtTime(10, t + 0.45); vib.connect(vgg); vib = vgg; }
    else if (dur > 0.4) { vib = v.osc('sine', 5.5, t, end); var vg2 = v.gain(0); vg2.gain.setValueAtTime(0, t + 0.3); vg2.gain.linearRampToValueAtTime(8, t + 0.5); vib.connect(vg2); vib = vg2; }
    var per = 0.6 / Math.sqrt(notes.length * 2);
    notes.forEach(function (m) {
      [-5, 5].forEach(function (c) {
        var o = v.osc('sawtooth', mtof(m), t, end); o.detune.setValueAtTime(c - 35, t); o.detune.linearRampToValueAtTime(c, t + 0.05);
        if (ev.x && ev.x.fall) o.detune.linearRampToValueAtTime(c - 300, tOff);
        if (vib) vib.connect(o.detune);
        var g = v.gain(per); o.connect(g); g.connect(ws);
      });
    });
    var g = v.gain(0); E.env(g.gain, t, lead ? 0.03 : 0.02, 0.12, 0.75, a, tOff, 0.09);
    chain(ws, lp, g, tr.B.dry); v.send(g, 0.2, lead ? 0.15 : 0);
  };
  I.power = function (tr, t, a, ev, dur) {
    var root = ev.midi, mute = ev.x && ev.x.mute;
    a = a / ((tr.cfg.__lin && tr.cfg.__lin.chords) || 1) * 0.5;
    ['gtrL', 'gtrR'].forEach(function (side, si) {
      var v = new V(tr), t0 = t + (si ? 0.011 : 0), tOff = t0 + dur, end = tOff + 0.25;
      var g = v.gain(0);
      if (mute) E.env(g.gain, t0, 0.004, 0.08, 0, a, tOff, 0.05); else E.env(g.gain, t0, 0.004, 0.3, 0.8, a, tOff, 0.05);
      var sum = v.gain(1), last = sum;
      if (mute) { var lp = v.filter('lowpass', 700, 0.7); sum.connect(lp); last = lp; }
      [0, 7, 12].forEach(function (iv, k) { var o = v.osc('sawtooth', mtof(root + iv), t0 + k * 0.006, end); if (si) o.detune.value = 6; var gg = v.gain(0.4); o.connect(gg); gg.connect(sum); });
      chain(last, g, tr.B.get(side));
    });
  };
  I.leadgtr = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur, end = tOff + 0.3;
    a = a / ((tr.cfg.__lin && tr.cfg.__lin.lead) || 1) * 0.5;
    var o = v.osc('sawtooth', f, t, end), o2 = v.osc('square', f, t, end), g2 = v.gain(0.4);
    if (ev.x && ev.x.bend) { [o, o2].forEach(function (x) { x.detune.setValueAtTime(-200, t); x.detune.linearRampToValueAtTime(0, t + 0.09); }); }
    if (dur > 0.18) { var vb = v.osc('sine', 5.8, t, end), vg = v.gain(0); vg.gain.setValueAtTime(0, t + 0.18); vg.gain.linearRampToValueAtTime(14, t + 0.35); vb.connect(vg); vg.connect(o.detune); vg.connect(o2.detune); }
    var g = v.gain(0); E.env(g.gain, t, 0.005, 0.2, 0.8, a, tOff, 0.08);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(tr.B.get('gtrLead'));
  };
  I.square = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur * 0.92, end = tOff + 0.1;
    var o = v.osc('square', f, t, end, tr.M.waves[tr.cfg.duty || 'p25']);
    if (dur > 0.15) { var vb = v.osc('sine', 6, t, end), vg = v.gain(0); vg.gain.setValueAtTime(0, t + 0.15); vg.gain.linearRampToValueAtTime(12, t + 0.25); vb.connect(vg); vg.connect(o.detune); }
    var g = v.gain(0); E.env(g.gain, t, 0.001, 0.05, 0.7, a, tOff, 0.02);
    o.connect(g); g.connect(tr.B.dry); if (ev.x && ev.x.dly !== 0) v.send(g, 0, tr.cfg.leadDly || 0);
  };
  I.chiparp = function (tr, t, a, ev, dur) {
    var v = new V(tr), tOff = t + dur * 0.9, o = v.osc('square', mtof(ev.midi), t, tOff + 0.05, tr.M.waves.p125), g = v.gain(0);
    E.env(g.gain, t, 0.001, 0.01, 1, a * 0.5, tOff, 0.01); o.connect(g); g.connect(tr.B.dry);
  };
  I.chipnoise = function (tr, t, a, ev) {
    var w = ev.x.w, v = new V(tr);
    if (w === 'k') {
      var o = v.osc('triangle', 180, t, t + 0.12); o.frequency.exponentialRampToValueAtTime(40, t + 0.06);
      var g = v.gain(0); perc(g.gain, t, a, 0.001, 0.06); chain(o, g, tr.B.dry);
      var n = v.noise(t, t + 0.1, false, 0.3), gn = v.gain(0); perc(gn.gain, t, a * 0.5, 0.001, 0.04); chain(n, gn, tr.B.dry);
    } else {
      var rate = w === 's' ? 1.0 : 2.0, D = w === 's' ? 0.09 : 0.02;
      var n2 = v.noise(t, t + D * 3, false, rate), lp = v.filter('lowpass', w === 's' ? 6000 : 12000, 0.5), g2 = v.gain(0); perc(g2.gain, t, a, 0.001, D); chain(n2, lp, g2, tr.B.dry);
    }
  };
  I.arp = function (tr, t, a, ev, dur) {
    var v = new V(tr), tOff = t + Math.min(dur, 0.2), end = tOff + 0.3, o = v.osc('sawtooth', mtof(ev.midi), t, end);
    var lp = v.filter('lowpass', 3500, 1); lp.frequency.setTargetAtTime(600, t, 0.06);
    var g = v.gain(0); E.env(g.gain, t, 0.002, 0.15, 0, a, tOff, 0.08); chain(o, lp, g, tr.B.dry); v.send(g, 0.15, 0.35);
  };
  I.supersaw = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur, end = tOff + 0.5, lp = v.filter('lowpass', 4500, 0.7);
    var vb = null; if (dur > 0.2) { vb = v.osc('sine', 5.5, t, end); var vg = v.gain(0); vg.gain.setValueAtTime(0, t + 0.2); vg.gain.linearRampToValueAtTime(8, t + 0.35); vb.connect(vg); vb = vg; }
    [-12, 0, 12].forEach(function (c) { var o = v.osc('sawtooth', f, t, end); o.detune.value = c; if (vb) vb.connect(o.detune); var g = v.gain(0.4); o.connect(g); g.connect(lp); });
    var g = v.gain(0); E.env(g.gain, t, 0.01, 0.2, 0.7, a, tOff, 0.15); chain(lp, g, tr.B.dry); v.send(g, 0.25, 0.3);
  };

  /* ================= DESI ================= */
  I.sitar = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), end = t + Math.max(dur, 1.5) + 1, W = tr.M.waves.sitar;
    var o = v.osc('sine', f, t, end, W);
    if (ev.x && ev.x.from) { o.frequency.setValueAtTime(mtof(ev.x.from), t); o.frequency.setTargetAtTime(f, t + 0.03, 0.05); }
    if (dur >= tr.song.stepDur * 4) { var l = v.osc('sine', 4.2, t, end), lg = v.gain(0); lg.gain.setValueAtTime(0, t + 0.2); lg.gain.linearRampToValueAtTime(20, t + 0.5); l.connect(lg); lg.connect(o.detune); }
    var dry = v.gain(0.5), bp = v.filter('bandpass', 900, 2.5), wet = v.gain(0.9);
    bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(3200, t + 0.08); bp.frequency.setTargetAtTime(1400, t + 0.08, 0.5);
    var g = v.gain(0); E.env(g.gain, t, 0.002, 1.4, 0, a, t + Math.max(dur, 0.3) + 0.6, 0.2);
    o.connect(dry); o.connect(bp); bp.connect(wet); dry.connect(g); wet.connect(g); g.connect(tr.B.dry); v.send(g, 0.4);
  };
  I.tanpura = function (tr, t, a, ev) {
    var v = new V(tr), f = mtof(ev.midi), end = t + 5, o = v.osc('sine', f, t, end, tr.M.waves.tanpura);
    var bp = v.filter('bandpass', 600, 3); bp.frequency.setValueAtTime(600, t); bp.frequency.linearRampToValueAtTime(2400, t + 0.5); bp.frequency.linearRampToValueAtTime(800, t + 1.2);
    var dry = v.gain(0.4), g = v.gain(0); E.env(g.gain, t, 0.05, 2.5, 0, a, t + 3, 0.5);
    o.connect(bp); o.connect(dry); bp.connect(g); dry.connect(g); g.connect(tr.B.dry); v.send(g, 0.5);
  };
  I.bansuri = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), tOff = t + dur, end = tOff + 0.6;
    var o = v.osc('sine', f, t, end), o2 = v.osc('sine', f * 2, t, end), g2 = v.gain(0.18);
    if (ev.x && ev.x.from) { [o, o2].forEach(function (x, i) { x.frequency.setValueAtTime(mtof(ev.x.from) * (i + 1), t); x.frequency.linearRampToValueAtTime(f * (i + 1), t + 0.06); }); }
    if (dur > 0.3) { var vb = v.osc('sine', 5, t, end), vg = v.gain(0); vg.gain.setValueAtTime(0, t + 0.3); vg.gain.linearRampToValueAtTime(12, t + 0.5); vb.connect(vg); vg.connect(o.detune); vg.connect(o2.detune); }
    var n = v.noise(t, end), bp = v.filter('bandpass', f * 2, 6), gn = v.gain(0.06 * 4);
    var g = v.gain(0); E.env(g.gain, t, 0.09, 0.2, 0.85, a, tOff, 0.2);
    o.connect(g); o2.connect(g2); g2.connect(g); chain(n, bp, gn, g); g.connect(tr.B.dry); v.send(g, 0.45);
  };
  I.dhollo = function (tr, t, a) {
    var v = new V(tr), end = t + 1, o = v.osc('sine', 95, t, end); o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
    var o2 = v.osc('triangle', 190, t, end); o2.frequency.exponentialRampToValueAtTime(110, t + 0.09); var g2 = v.gain(0.3);
    var g = v.gain(0); perc(g.gain, t, a, 0.002, 0.32); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(tr.B.dry);
    var n = v.noise(t, t + 0.05), lp = v.filter('lowpass', 300, 0.7), gn = v.gain(0); perc(gn.gain, t, a * 0.6, 0.001, 0.015); chain(n, lp, gn, tr.B.dry);
    v.send(g, 0.12); tr.B.duckAt(t, tr.cfg.duck);
  };
  I.dholhi = function (tr, t, a) {
    var v = new V(tr), end = t + 0.3, o = v.osc('triangle', 420, t, end); o.frequency.exponentialRampToValueAtTime(380, t + 0.05);
    var g = v.gain(0); perc(g.gain, t, a, 0.001, 0.07); chain(o, g, tr.B.dry);
    var n = v.noise(t, end), bp = v.filter('bandpass', 1800, 3), gn = v.gain(0); perc(gn.gain, t, a * 1.2, 0.001, 0.05); chain(n, bp, gn, tr.B.dry);
    v.send(g, 0.15);
  };
  I.tabla = function (tr, t, a, ev) {
    var bol = ev.x.bol, T = tr.song.tablaT || 480;
    function treble(open) {
      var v = new V(tr), D = open ? 0.35 : 0.12, end = t + D * 3, g = v.gain(0); perc(g.gain, t, a, 0.001, D);
      [[1, 1], [2.0, 0.5], [3.01, 0.3]].forEach(function (p) { var o = v.osc('sine', T * p[0], t, end), gg = v.gain(p[1]); o.connect(gg); gg.connect(g); });
      var n = v.noise(t, t + 0.02), bp = v.filter('bandpass', 3000, 1), gn = v.gain(0); perc(gn.gain, t, a * 0.4, 0.0005, 0.006); chain(n, bp, gn, tr.B.dry);
      g.connect(tr.B.dry); v.send(g, 0.12);
    }
    function bayan(acc) {
      var v = new V(tr), end = t + 1, o = v.osc('sine', 110, t, end); o.frequency.exponentialRampToValueAtTime(70, t + 0.05);
      if (acc) o.frequency.linearRampToValueAtTime(120, t + 0.2);
      var o2 = v.osc('triangle', 220, t, t + 0.3), g2 = v.gain(0); perc(g2.gain, t, a * 0.2, 0.001, 0.08); o2.connect(g2); g2.connect(tr.B.dry);
      var g = v.gain(0); perc(g.gain, t, a * 1.1, 0.002, 0.30); chain(o, g, tr.B.dry);
    }
    if (bol === 'na') treble(false);
    else if (bol === 'tin') treble(true);
    else if (bol === 'ge') bayan(ev.vel > 0.9);
    else if (bol === 'dha') { bayan(ev.vel > 0.9); treble(false); }
    else if (bol === 'dhin') { bayan(false); treble(true); }
    else { // ke
      var v = new V(tr), n = v.noise(t, t + 0.1), bp = v.filter('bandpass', 900, 2), g = v.gain(0); perc(g.gain, t, a, 0.001, 0.03); chain(n, bp, g, tr.B.dry);
    }
  };
  I.manjira = function (tr, t, a) {
    var v = new V(tr), end = t + 1.6, g = v.gain(0); perc(g.gain, t, a * 0.2 * 2.5, 0.001, 0.5);
    [2900, 4300].forEach(function (f) { var o = v.osc('sine', f, t, end); o.connect(g); });
    g.connect(tr.B.dry); v.send(g, 0.3);
  };
  I.drop = function (tr, t, a, ev) {
    var v = new V(tr), o = v.osc('sine', ev.x.f, t, t + 0.12), g = v.gain(0); perc(g.gain, t, a, 0.001, 0.03); chain(o, g, tr.B.dry); v.send(g, 0.3);
  };
  I.tone = function (tr, t, a, ev, dur) {
    // automation of track.tone (filter sweeps), not a voice
    var p = tr.B.tone.frequency, x = ev.x, cap = tr.cfg.toneCap || 18000;
    if (x.to !== undefined) { p.cancelScheduledValues(t); p.setTargetAtTime(Math.min(cap, x.from), t, 0.01); p.setTargetAtTime(Math.min(cap, x.to), t + 0.02, Math.max(0.05, dur / 3)); }
    else { p.cancelScheduledValues(t); p.setTargetAtTime(Math.min(cap, x.set), t, x.tau || 0.05); }
  };
  I.fader = function (tr, t, a, ev, dur) {
    tr.B.fader.gain.cancelScheduledValues(t); tr.B.revFader.gain.cancelScheduledValues(t);
    tr.B.fader.gain.setTargetAtTime(0, t, dur / 3); tr.B.revFader.gain.setTargetAtTime(0, t, dur / 3);
  };

  I.cowbell = function (tr, t, a, ev, dur) {
    var v = new V(tr), f = mtof(ev.midi), end = t + 1.2;
    var o1 = v.osc('square', f, t, end), o2 = v.osc('square', f * 1.481, t, end);
    var bp = v.filter('bandpass', IM.clamp(f * 2.4, 900, 3200), 3), ws = E.tanhShaper(tr.ctx, 2.5); v.nodes.push(ws);
    var g = v.gain(0), p = g.gain;
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(a, t + 0.001); p.setTargetAtTime(a * 0.35, t + 0.001, 0.007); p.setTargetAtTime(0, t + 0.02, 0.28 / 3);
    var mx = v.gain(1.4); o1.connect(mx); o2.connect(mx);
    chain(mx, bp, ws, g, tr.B.dry); v.send(g, 0.18, 0.12);
  };
})();
