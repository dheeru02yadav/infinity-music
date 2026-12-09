/* 05-player — scheduler, crossfade, seek, offline render, WAV encode, audio QA hooks. */
(function () {
  'use strict';
  var IM = window.IM, E = IM.engine, T = IM.theory;
  IM.visQueue = IM.visQueue || [];
  /* Chrome's DynamicsCompressorNode adds automatic makeup gain (~+8 dB for the two stages here), so the
     mix-table dB values get a global trim into the track bus. Per-category fine trim = cfg.gain. */
  IM.TRIM_DB = -12;

  function trackCfg(song) {
    var base = IM.CATCFG[song.cat], c = {};
    for (var k in base) c[k] = base[k];
    c.duty = song.inst.duty;
    c.__lin = {}; for (var g in c.mix) c.__lin[g] = IM.dbToGain(c.mix[g] + (c.gain || 0) + IM.TRIM_DB);
    if (song.cat === 'band') { c.funkBass = song.sub === 'funk'; }
    return c;
  }

  /* ---------- a playing instance of a song on a context ---------- */
  function Track(ctx, song, startBar, when, offline) {
    this.ctx = ctx; this.song = song; this.cfg = trackCfg(song); this.M = E.master(ctx);
    this.B = E.makeBus(ctx, song, this.cfg); this.live = 0; this.maxLive = 0; this.offline = !!offline;
    this.barDur = 240 / song.bpm;
    this.t0 = when - startBar * this.barDur;
    this.startBar = startBar; this.nextBar = startBar; this.ended = false;
    this.endTime = this.t0 + song.duration;
    if (this.cfg.texture) {
      var lp = this.B.startLoop(this.cfg.texture, when, this.cfg.mix.texture + (this.cfg.gain || 0) + IM.TRIM_DB);
      var self = this; this.B.loops.forEach(function (s) { try { s.stop(self.endTime + 1); } catch (e) {} });
    }
  }
  Track.prototype.barStart = function (bar) { return this.t0 + bar * this.barDur; };
  Track.prototype.stepTime = function (bar, s) {
    var song = this.song, spb = 60 / song.bpm, step = Math.floor(s), frac = s - step;
    var beat = step >> 2, p = (step & 3) / 4, s8 = song.s8 || 0, s16 = song.s16 || 0;
    var pp = p < 0.5 ? p * (0.5 + s8) / 0.5 : 0.5 + s8 + (p - 0.5) * (0.5 - s8) / 0.5;
    var t = this.t0 + (bar * 4 + beat + pp) * spb;
    if (s16 && (step & 1)) t += s16 * song.stepDur * 0.5;
    return t + frac * song.stepDur;
  };
  Track.prototype.scheduleBar = function (bar) {
    var song = this.song, cfg = this.cfg, evs = IM.barEvents(song, bar), hz = (cfg.hz || 0) / 1000, hv = cfg.hv || 0;
    var gainDb = (cfg.gain || 0) + IM.TRIM_DB;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i], t = this.stepTime(bar, e.s);
      var vel = e.vel;
      if (e.g && e.g !== 'kick' && e.inst !== 'tone') {
        if (hz) t += (IM.hash01(song.id, bar, e.s, e.g, 't') * 2 - 1) * hz;
        if (hv) vel *= 1 + (IM.hash01(song.id, bar, e.s, e.g, 'v') * 2 - 1) * hv;
      }
      t = Math.max(t, this.ctx.currentTime + 0.002);
      if (e.vis && !this.offline) {
        var q = IM.visQueue; q.push({ t: t, type: e.vis, vel: vel, midi: e.midi, notes: e.notes, name: e.x && e.x.name });
        if (q.length > 400) q.splice(0, q.length - 400);
      }
      if (!e.inst) continue;
      var fn = IM.inst[e.inst]; if (!fn) continue;
      if (IM.__solo && e.g && IM.__solo.indexOf(e.g) < 0) continue;
      var amp = e.g ? vel * IM.dbToGain(cfg.mix[e.g] + gainDb) : 1;
      try { fn(this, t, amp, e, e.len * song.stepDur); } catch (err) { if (window.console) console.warn('inst', e.inst, err); }
      if (this.live > this.maxLive) this.maxLive = this.live;
    }
  };
  Track.prototype.fadeIn = function (t, dur) {
    [this.B.fader.gain, this.B.revFader.gain].forEach(function (p) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(1, t + dur); });
  };
  Track.prototype.kill = function (tau) {
    var ctx = this.ctx, B = this.B, now = ctx.currentTime;
    B.setFader(0, now, tau || 0.18);
    var self = this; self.dead = true;
    setTimeout(function () { B.dispose(); }, 900 + (tau || 0.18) * 1000);
  };

  /* ---------- live player ---------- */
  var P = IM.player = { playing: false, loopOne: false, onEnd: null, active: null };
  var timer = null;
  function ctx() { return IM.audio.ctx; }
  function tick() {
    var A = P.active; if (!A || !ctx()) return;
    var now = ctx().currentTime, la = document.hidden ? 1.5 : 0.15;
    while (A.nextBar < A.song.totalBars && A.barStart(A.nextBar) < now + la) { A.scheduleBar(A.nextBar); A.nextBar++; }
    if (!A.ended && now >= A.endTime) {
      A.ended = true;
      if (P.loopOne) {
        var v = A.song.sections.filter(function (s) { return s.name === 'verse'; })[0];
        P.seekBar(v ? v.startBar : 0);
      } else if (typeof P.onEnd === 'function') { try { P.onEnd(A.song); } catch (e) {} }
    }
  }
  function ensureTimer() { if (!timer) timer = setInterval(tick, 25); }
  function start(song, startBar, fadeOutTau, fadeInDur, lead) {
    var c = IM.audio.unlock();
    var old = P.active;
    if (old) old.kill(fadeOutTau);
    var when = c.currentTime + (lead || 0.06);
    var A = new Track(c, song, startBar || 0, when, false);
    A.fadeIn(when, fadeInDur);
    // drop queued visual events of the old track
    IM.visQueue.length = 0;
    P.active = A; P.playing = true;
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    ensureTimer(); tick();
    return A;
  }
  P.play = function (song) { return start(song, 0, 0.18, 0.3, 0.06); };
  P.seekBar = function (bar) {
    var A = P.active; if (!A) return;
    bar = IM.clamp(bar | 0, 0, A.song.totalBars - 1);
    return start(A.song, bar, 0.03, 0.08, 0.1);
  };
  P.pause = function () { var c = ctx(); if (c) { try { c.suspend(); } catch (e) {} } P.playing = false; };
  P.resume = function () { var c = IM.audio.unlock(); P.playing = !!P.active; if (c.state !== 'running') { try { c.resume(); } catch (e) {} } };
  P.toggle = function () { if (P.playing) P.pause(); else P.resume(); return P.playing; };
  P.stop = function () { if (P.active) P.active.kill(0.1); P.active = null; P.playing = false; };
  P.state = function () {
    var A = P.active;
    if (!A || !ctx()) return { song: null, pos: 0, bar: 0, section: null, sectionIndex: -1, energy: 0, duration: 0, playing: false, voices: 0 };
    var song = A.song, pos = IM.clamp(ctx().currentTime - IM.audio.outputLatency() - A.t0, 0, song.duration);
    var bar = Math.min(song.totalBars - 1, Math.floor(pos / A.barDur)), sec = T.sectionAt(song, bar), bis = bar - sec.startBar;
    var energy = sec.name === 'outro' ? 0.5 * (1 - bis / sec.bars) : sec.energy;
    return { song: song, pos: pos, bar: bar, section: sec.name, sectionIndex: song.sections.indexOf(sec), energy: energy, duration: song.duration, playing: P.playing, voices: A.live };
  };
  IM.Track = Track;

  /* ---------- offline render ---------- */
  IM.renderOffline = function (song, o) {
    o = o || {};
    var from = o.fromBar || 0, to = Math.min(o.toBar || song.totalBars, song.totalBars), sr = 44100;
    var barDur = 240 / song.bpm, len = (to - from) * barDur + (o.tail === undefined ? 2.5 : o.tail) + 0.05;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var oc = new OAC(2, Math.ceil(len * sr), sr);
    E.master(oc);
    var tr = new Track(oc, song, from, 0.05, true); tr.spans = [];
    var B = tr.B; [B.fader.gain, B.revFader.gain].forEach(function (p) { p.setValueAtTime(1, 0); });
    var next = from;
    function sched(upTo) { while (next < to && next < upTo) { tr.scheduleBar(next); next++; } }
    var canSuspend = typeof oc.suspend === 'function' && !o.noSuspend;
    if (canSuspend) {
      sched(from + 2);
      var q = 128 / sr, lastT = -1;
      for (var b = from + 2; b < to; b += 2) {
        var st = Math.floor((tr.barStart(b) - 0.4) / q) * q;
        if (st <= lastT || st <= 0 || st >= len) continue;
        lastT = st;
        (function (bb, stt) {
          oc.suspend(stt).then(function () {
            sched(bb + 2);
            if (o.onProgress) { try { o.onProgress((bb - from) / (to - from)); } catch (e) {} }
            oc.resume();
          });
        })(b, st);
      }
    } else sched(to);
    o.__track = tr;
    return oc.startRendering().then(function (buf) { if (o.onProgress) try { o.onProgress(1); } catch (e) {} buf.__maxLive = maxOverlap(tr.spans); return buf; });
  };

  function maxOverlap(spans) {
    var ev = []; spans.forEach(function (v) { if (v.t1 > v.t0) { ev.push([v.t0, 1]); ev.push([v.t1, -1]); } });
    ev.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var c = 0, m = 0; ev.forEach(function (e) { c += e[1]; if (c > m) m = c; }); return m;
  }
  /* ---------- WAV ---------- */
  IM.encodeWav = function (buf) {
    var ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate;
    var L = buf.getChannelData(0), R = ch > 1 ? buf.getChannelData(1) : L;
    var ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
    function ws(o, s) { for (var i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); }
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
    var o = 44;
    for (var i = 0; i < n; i++) {
      var l = Math.max(-1, Math.min(1, L[i] || 0)), r = Math.max(-1, Math.min(1, R[i] || 0));
      dv.setInt16(o, l < 0 ? l * 0x8000 : l * 0x7FFF, true); dv.setInt16(o + 2, r < 0 ? r * 0x8000 : r * 0x7FFF, true); o += 4;
    }
    return new Blob([ab], { type: 'audio/wav' });
  };

  /* ---------- QA ---------- */
  function biquad(x, type, f, sr) {
    var w = 2 * Math.PI * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.7071), b0, b1, b2, a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
    var y = new Float32Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < x.length; i++) {
      var v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }
  function analyse(buf, startS, secs) {
    var sr = buf.sampleRate, a = Math.floor(startS * sr), n = Math.min(buf.length - a, Math.floor(secs * sr));
    var L = buf.getChannelData(0), R = buf.getChannelData(1), mono = new Float32Array(n);
    var peak = 0, sum = 0, dc = 0, nan = false;
    for (var i = 0; i < n; i++) {
      var l = L[a + i], r = R[a + i];
      if (l !== l || r !== r) { nan = true; continue; }
      peak = Math.max(peak, Math.abs(l), Math.abs(r)); sum += (l * l + r * r) / 2; dc += (l + r) / 2; mono[i] = (l + r) / 2;
    }
    var rms = Math.sqrt(sum / n), win = Math.floor(sr * 0.5), sil = 0, nw = 0;
    for (var w = 0; w + win <= n; w += win) {
      var s2 = 0; for (var j = w; j < w + win; j++) s2 += mono[j] * mono[j];
      nw++; if (20 * Math.log10(Math.sqrt(s2 / win) + 1e-12) < -50) sil++;
    }
    var band = biquad(biquad(mono, 'hp', 150, sr), 'lp', 4000, sr), eb = 0, et = 0;
    for (i = 0; i < n; i++) { eb += band[i] * band[i]; et += mono[i] * mono[i]; }
    function db(x) { return +(20 * Math.log10(x + 1e-12)).toFixed(2); }
    return { peakDb: db(peak), rmsDb: db(rms), crest: +(db(peak) - db(rms)).toFixed(2), dc: +(dc / n).toFixed(5), silentRatio: +(sil / Math.max(1, nw)).toFixed(3), midShare: +(eb / (et || 1)).toFixed(3), nan: nan };
  }
  IM.analyseBuffer = analyse;
  window.__renderTest = function (cat, seed, o) {
    o = o || {}; var secs = o.seconds || 20, secName = o.section || 'chorus';
    var song = IM.composeTrack(cat, seed || 'qa0001');
    var sec = song.sections.filter(function (s) { return s.name === secName; })[0] || song.sections[0];
    var barDur = 240 / song.bpm, bars = Math.ceil(secs / barDur) + 1;
    var t0 = performance.now();
    return IM.renderOffline(song, { fromBar: sec.startBar, toBar: Math.min(song.totalBars, sec.startBar + bars), tail: 0.5 }).then(function (buf) {
      var r = analyse(buf, 0.05, Math.min(secs, buf.length / buf.sampleRate - 0.1));
      r.bpm = song.bpm; r.key = song.key.label; r.bars = bars; r.voices = buf.__maxLive; r.cat = cat; r.seed = seed; r.section = secName;
      r.ms = Math.round(performance.now() - t0); r.title = song.title; r.sub = song.sub;
      return r;
    });
  };
  window.__renderAll = function (o) {
    o = o || {};
    var seeds = o.seeds || ['qa0001', 'k3f9x2', 'zz42ab'], rows = [], jobs = [];
    (o.cats || IM.CATS).forEach(function (c) { seeds.forEach(function (s) { ['verse', 'chorus'].forEach(function (sec) { jobs.push([c, s, sec]); }); }); });
    var i = 0;
    function next() {
      if (i >= jobs.length) return Promise.resolve(rows);
      var j = jobs[i++];
      return window.__renderTest(j[0], j[1], { seconds: o.seconds || 20, section: j[2] }).then(function (r) { rows.push(r); return next(); });
    }
    return next();
  };
})();
