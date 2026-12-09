/* 03-theory — scales, progression banks, chords + voicing, motif generator, arrangement templates. */
(function () {
  'use strict';
  var IM = window.IM;
  var T = IM.theory = {};

  T.SCALES = {
    ionian: [0, 2, 4, 5, 7, 9, 11], aeolian: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harmMinor: [0, 2, 3, 5, 7, 8, 11], minPent: [0, 3, 5, 7, 10],
    majPent: [0, 2, 4, 7, 9], blues: [0, 3, 5, 6, 7, 10],
    bhairav: [0, 1, 4, 5, 7, 8, 11], yaman: [0, 2, 4, 6, 7, 9, 11], kafi: [0, 2, 3, 5, 7, 9, 10], khamaj: [0, 2, 4, 5, 7, 9, 10], bhairavi: [0, 1, 3, 5, 7, 8, 10]
  };
  T.MINORISH = { aeolian: 1, dorian: 1, phrygian: 1, harmMinor: 1, kafi: 1, bhairavi: 1 };
  T.NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  T.MODE_LABEL = { ionian: 'major', aeolian: 'minor', dorian: 'dorian', mixolydian: 'mixolydian', phrygian: 'phrygian', lydian: 'lydian', harmMinor: 'harmonic minor' };
  T.RAGA_LABEL = { bhairav: 'Bhairav', yaman: 'Yaman', kafi: 'Kafi', khamaj: 'Khamaj', bhairavi: 'Bhairavi' };

  T.PROGS = {
    major: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 0, 4, 5], [5, 3, 0, 4], [0, 3, 5, 4], [0, 2, 3, 4], [1, 4, 0, 5], [0, 5, 1, 4], [3, 4, 2, 5], [0, 0, 3, 4]],
    minor: [[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 5, 4], [5, 6, 0, 0], [0, 2, 6, 5], [0, 5, 3, 4], [0, 0, 5, 6], [0, 3, 6, 2], [0, 0, 5, 4]],
    phrygian: [[0, 1, 0, 6]],
    bandII: [[1, 4, 0, 5, 1, 4, 0, 0]], bandBlues: [[0, 0, 3, 0, 4, 3, 0, 4]], bandFunk: [[0, 0, 3, 0]],
    desi: [[0, 0, 0, 0], [0, 0, 3, 0], [0, 6, 5, 0], [0, 3, 0, 4]], desiB: [[0, 1, 0, 0]]
  };

  /* scale degree (absolute, may be negative / > len) -> midi, relative to a base midi of degree 0 */
  T.deg2midi = function (scale, base, d) {
    var n = scale.length, o = Math.floor(d / n), i = d - o * n;
    return base + o * 12 + scale[i];
  };
  /* chord as scale degrees */
  T.chordDegs = function (deg, ext, rock) {
    if (rock) return [deg, deg + 4, deg + 7];
    if (ext === 9) return [deg, deg + 2, deg + 6, deg + 8];
    if (ext === 7) return [deg, deg + 2, deg + 4, deg + 6];
    return [deg, deg + 2, deg + 4];
  };
  /* voice in MIDI 52-72, inversion closest to centre (pure, approximates smallest movement) */
  T.voice = function (scale, rootPc, degs, centre) {
    centre = centre || 62;
    var base = 48 + rootPc;
    var pcs = degs.map(function (d) { return T.deg2midi(scale, base, d); });
    var best = null, bestCost = 1e9;
    for (var inv = 0; inv < pcs.length; inv++) {
      for (var oct = -2; oct <= 2; oct++) {
        var notes = [], prev = -1;
        for (var k = 0; k < pcs.length; k++) {
          var m = pcs[(inv + k) % pcs.length] + oct * 12;
          while (m <= prev) m += 12;
          notes.push(m); prev = m;
        }
        if (notes[0] < 52 || notes[notes.length - 1] > 74) continue;
        var avg = notes.reduce(function (a, b) { return a + b; }, 0) / notes.length, c = Math.abs(avg - centre);
        if (c < bestCost) { bestCost = c; best = notes; }
      }
    }
    if (!best) { best = pcs.map(function (m) { while (m < 52) m += 12; while (m > 72) m -= 12; return m; }).sort(function (a, b) { return a - b; }); }
    return best.slice(0, 4);
  };
  T.inRange = function (m, lo, hi) { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
  T.keyLabel = function (rootPc, mode, desi) {
    if (desi) return 'Sa = ' + T.NOTE[rootPc] + ' · ' + T.RAGA_LABEL[mode];
    return T.NOTE[rootPc] + ' ' + (T.MODE_LABEL[mode] || mode);
  };

  /* ---------- motif generator: 32 steps of {step, len, degree} ---------- */
  T.motif = function (rng, o) {
    var grid = o.grid === 16 ? 1 : 2, dens = o.density, notes = [], rest = 0;
    for (var s = 0; s < 32; s += grid) {
      var on = s === 0 || rng() < (grid === 2 ? dens * 1.5 : dens) || rest >= (grid === 2 ? 3 : 6);
      if (s === 16 && rng() < 0.6) on = true;
      if (on) {
        var st = s;
        if (grid === 2 && s > 0 && rng() < (o.sync || 0)) st = s + 1;
        notes.push({ step: st }); rest = 0;
      } else rest++;
    }
    // lengths
    for (var i = 0; i < notes.length; i++) {
      var nx = i + 1 < notes.length ? notes[i + 1].step : 32, gap = nx - notes[i].step;
      notes[i].len = Math.max(1, Math.min(o.long ? 8 : 6, gap - (rng() < 0.3 ? 1 : 0)));
    }
    // pitch walk
    var d = o.centre + rng.pick([0, 2, 4, -3]);
    var W = [[-2, 1], [-1, 4], [0, 2], [1, 4], [2, 1], [3, 0.5], [-3, 0.5], [4, 0.5], [-4, 0.5]];
    for (i = 0; i < notes.length; i++) {
      if (i > 0) d += rng.weighted(W);
      if (d > o.centre + 7) d -= 2; if (d < o.centre - 7) d += 2;
      notes[i].degree = d;
    }
    return notes;
  };
  T.variantB = function (rng, A, o) {
    if (rng() < 0.5) {
      var inv = rng() < 0.5, shift = 2;
      return A.map(function (n) { return { step: n.step, len: n.len, degree: inv ? 2 * o.centre - n.degree : n.degree + shift }; });
    }
    return T.motif(rng, o);
  };

  /* ---------- arrangement ---------- */
  T.TEMPLATES = [
    [['intro', 4], ['verse', 8], ['chorus', 8], ['break', 4], ['chorus', 8], ['outro', 8]],
    [['intro', 4], ['verse', 8], ['chorus', 8], ['verse', 8], ['chorus', 8], ['break', 8], ['chorus', 8], ['outro', 4]],
    [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['chorus', 8], ['break', 8], ['verse', 8], ['chorus', 8], ['outro', 8]],
    [['intro', 8], ['verse', 16], ['chorus', 16], ['verse', 8], ['chorus', 16], ['break', 8], ['chorus', 16], ['outro', 8]]
  ];
  var EN = { intro: 0.35, verse: 0.6, chorus: 1.0, break: 0.3, outro: 0.5 };
  T.arrange = function (bpm) {
    var best = null, bd = 1e9;
    T.TEMPLATES.forEach(function (tp) {
      var bars = tp.reduce(function (a, s) { return a + s[1]; }, 0), dur = bars * 240 / bpm, d = Math.abs(dur - 150);
      if (d < bd) { bd = d; best = tp; }
    });
    var secs = [], bar = 0, vIdx = 0, cIdx = 0, nCh = best.filter(function (s) { return s[0] === 'chorus'; }).length;
    best.forEach(function (s, i) {
      var name = s[0], sec = { name: name, startBar: bar, bars: s[1], index: i, energy: EN[name] };
      if (name === 'verse') { sec.verseNo = vIdx++; if (sec.verseNo > 0) sec.energy = 0.7; }
      if (name === 'chorus') { sec.chorusNo = cIdx++; sec.last = sec.chorusNo === nCh - 1; }
      secs.push(sec); bar += s[1];
    });
    for (var i = 0; i < secs.length; i++) { secs[i].prev = i > 0 ? secs[i - 1].name : null; secs[i].next = i + 1 < secs.length ? secs[i + 1].name : null; }
    return { sections: secs, totalBars: bar };
  };
  T.sectionAt = function (song, bar) {
    var s = song.sections;
    for (var i = s.length - 1; i >= 0; i--) if (bar >= s[i].startBar) return s[i];
    return s[0];
  };
  /* masks: 1 on, 0.5 filtered/soft, 0 off */
  T.mask = function (sec, barInSec) {
    var n = sec.name, half = barInSec < sec.bars / 2;
    if (n === 'intro') return { kick: 0, snare: 0, hats: 0.5, perc: 0, bass: 0, chords: 1, pad: 1, lead: 0.5, arp: 0, texture: 1 };
    if (n === 'verse') return sec.verseNo > 0 ? { kick: 1, snare: 1, hats: 1, perc: 1, bass: 1, chords: 1, pad: 0.5, lead: 1, arp: 0.5, texture: 1 }
      : { kick: 1, snare: 1, hats: 1, perc: 0, bass: 1, chords: 1, pad: 0.5, lead: 1, arp: 0, texture: 1 };
    if (n === 'chorus') return { kick: 1, snare: 1, hats: 1, perc: 1, bass: 1, chords: 1, pad: 1, lead: 1, arp: 1, texture: 1 };
    if (n === 'break') return { kick: 0, snare: 0, hats: 0.5, perc: 0, bass: 0, chords: 0.5, pad: 1, lead: 0.5, arp: 1, texture: 1 };
    return { kick: half ? 1 : 0, snare: half ? 1 : 0, hats: 1, perc: 0, bass: 1, chords: 1, pad: 1, lead: 0.5, arp: 0, texture: 1 };
  };

  /* ---------- pattern parsing ---------- */
  var VEL = { X: 1.0, x: 0.8, o: 0.4, r: 0.7, t: 0.7, P: 1, m: 0.8 };
  /* drum pattern -> [{s, vel}] (r = two 32nds, t = 16th triplet roll) */
  T.hits = function (pat) {
    var out = [];
    for (var i = 0; i < pat.length && i < 16; i++) {
      var c = pat[i];
      if (c === '.' || c === '-') continue;
      if (c === 'r') { out.push({ s: i, vel: 0.7 }); out.push({ s: i + 0.5, vel: 0.6 }); }
      else if (c === 't') { out.push({ s: i, vel: 0.7 }); out.push({ s: i + 1 / 3, vel: 0.6 }); out.push({ s: i + 2 / 3, vel: 0.65 }); }
      else out.push({ s: i, vel: VEL[c] || 0.8, ch: c });
    }
    return out;
  };
  /* rhythm with holds: X strike, - hold -> [{s, len, ch}] */
  T.holds = function (pat) {
    var out = [];
    for (var i = 0; i < 16; i++) {
      var c = pat[i];
      if (c && c !== '.' && c !== '-') {
        var len = 1; while (i + len < 16 && pat[i + len] === '-') len++;
        out.push({ s: i, len: len, ch: c });
      }
    }
    return out;
  };
})();
