/* 04-categories — 12 category configs (PLAN section 5), composeTrack, pure barEvents. */
(function () {
  'use strict';
  var IM = window.IM, T = IM.theory, H = IM.hash01;

  IM.CATS = ['gym', 'pop', 'rock', 'band', 'deep', 'sad', 'lofi', 'synthwave', 'ambient', 'desi', 'trap', 'chip'];
  IM.LINES = [
    'Silence is the loudest flex.', 'Built in the dark. Seen in the light.', 'Nobody is coming. Good.', 'Discipline is a debt you pay to your future.',
    "A wolf doesn't check the weather before the hunt.", 'Work until your excuses go quiet.', 'Alone is not the same as lonely.', "The grind doesn't clap. Do it anyway.",
    'Lose sleep, not focus.', 'Move in silence. Arrive in thunder.', 'Your comfort zone is a slow cage.', 'Be the storm they forecast wrong.',
    'Kings are made in empty rooms.', 'Pain is the rent for power.', "Don't explain. Outgrow.", 'Scars are receipts. Keep them.',
    'One more rep. One less doubt.', "The moon doesn't argue with the dark.", 'Hungry stays dangerous.', 'Small circle. Big vision.',
    'They sleep. You sharpen.', 'Cold mind. Steady hands.', 'Results talk. Everything else whispers.', 'Earn the quiet.'
  ];

  function W(s) { return s.split(',').map(function (x) { return x.trim(); }); }
  /* mix order: kick, snare, hats, perc, bass, chords, pad, lead, arp, texture */
  function MIX(arr) { var k = ['kick', 'snare', 'hats', 'perc', 'bass', 'chords', 'pad', 'lead', 'arp', 'texture'], o = {}; k.forEach(function (n, i) { o[n] = arr[i] === null ? -60 : arr[i]; }); return o; }

  var C = IM.CATCFG = {};
  C.gym = {
    name: 'Gym', bpm: [125, 150], modes: ['phrygian', 'aeolian', 'harmMinor'], ir: 'room', kick: 'hard', duck: 0.5, drive808: 0.75, lp808: 4500, snare: 'std',
    mix: MIX([-11, -8, -15, -14, -7, null, -18, -3, null, -16]),
    palette: ['#050505', '#1A0000', '#FF1A1A', '#FFFFFF', '#FF6A00'],
    titles: [W('Iron, Savage, Midnight, Relentless, Brutal, Cold, Feral, Heavy, Ruthless, Blackout'), W('Protocol, Rep, Drift, Engine, Pressure, Grind, Vein, Furnace, Hunter, Overdrive')],
    scenes: { wolf: 18, rooftop: 16, eyes: 16, king: 12, walker: 10, tunnel: 10, radial: 8, racer: 6, galaxy: 4 },
    drums: {
      A: { K: 'X...X...X...X...', CL: '....X.......X...', CH: 'xoxoxoxoxoxoxoxo', OH: '..X...X...X...X.' },
      B: { K: 'X..x..X...x.X...', CL: '....X.......X...', CH: 'xxxxxxxxxxxxxxrx', OH: '..........X.....' },
      C: { K: 'X.....X.X.....X.', CL: '....X.......X.x.', CH: 'x.xxx.xxx.xxx.xx', OH: '......X.......X.' }
    },
    sec: { verse: 'B', verse2: 'C', chorus: 'A', last: 'A', other: 'B' },
    bassInst: 'b808', bassRange: [28, 43],
    bass: { A: 'R-.R-.R-..R-o-..', B: 'R-----R---R-o---', C: 'R--R--R-..F-r---' },
    padInst: 'pad', padLP: 900,
    lead: { inst: 'cowbell', density: 0.55, grid: 8, sync: 0.35, range: [71, 86] },
    fill: 'clapRoll'
  };
  C.pop = {
    name: 'Pop', bpm: [96, 124], modes: ['ionian', 'ionian', 'ionian', 'ionian', 'ionian', 'ionian', 'ionian', 'aeolian', 'aeolian', 'aeolian'], ir: 'hall', kick: 'punch', duck: 0.35, hz: 4,
    layerClap: true, pad3: true, padLP: 2000,
    mix: MIX([-6, -9, -16, -16, -9, -12, -17, -10, -15, null]),
    palette: ['#1B0B3A', '#3A0CA3', '#FF4D9D', '#FFD23F', '#4CC9F0'],
    titles: [W('Golden, Sugar, Electric, Neon, Summer, Velvet, Bright, Wild, Sweet, Glitter'), W('Heartbeat, Daydream, Weekend, Skyline, Bubble, Echo, Postcard, Confetti, Sunrise, Crush')],
    scenes: { blobs: 18, kaleido: 16, galaxy: 14, radial: 14, flow: 10, bricks: 10, runner: 8, stage: 6, king: 4 },
    drums: {
      A: { K: 'X...X...X...X...', S: '....X.......X...', CH: 'x.x.x.x.x.x.x.x.', OH: '..............x.', SH: 'oxoxoxoxoxoxoxox' },
      B: { K: 'X.....X.X..x....', S: '....X.......X...', CH: 'x.x.x.x.x.x.x.xx' },
      C: { K: 'X...X...X...X...', RIM: '...x..x....x..x.', CL: '....X.......X...', CH: '..x...x...x...x.' },
      D: { K: 'X.........x.....', S: '........X.......', CH: 'x...x...x...x...' }
    },
    sec: { verse: 'B', verse2: 'C', chorus: 'A', last: 'A', break: 'D', other: 'B' },
    bassInst: 'saw', bass: { verse: 'R-..R-.R..R-R-..', verse2: 'R--R--R-R--R--F-', chorus: 'R.R.R.R.R.R.R.O.' },
    chords: { verse: 'X..X..X...X.X...', verse2: 'X.....X...X.....', chorus: 'X---------------', other: 'X---------------' },
    padInst: 'pad', arpChorus: true,
    lead: { inst: 'pluck', chorusInst: 'supersaw', density: 0.45, grid: 16, sync: 0.2, range: [67, 88] },
    fill: 'snareBuild'
  };
  C.rock = {
    name: 'Rock', bpm: [110, 165], modes: ['aeolian', 'dorian', 'mixolydian'], ir: 'room', kick: 'acoustic', duck: 0, snare: 'rock', hz: 8, hv: 0.12, rockChords: true,
    mix: MIX([-6, -7, -14, -13, -9, -9, null, -9, null, null]),
    palette: ['#0B0B0D', '#2A0A0A', '#FF3B1F', '#F5E6C8', '#FFB000'],
    titles: [W('Broken, Burning, Electric, Rusted, Loud, Midnight, Reckless, Hollow, Wired, Thunder'), W('Highway, Riot, Anthem, Wire, Avalanche, Engine, Bones, Static, Horizon, Machine')],
    scenes: { stage: 28, radial: 14, tunnel: 12, racer: 12, blaster: 10, wolf: 10, ridges: 8, rooftop: 6 },
    drums: {
      A: { K: 'X.....x.X.x.....', S: '....X.......X...', H: 'x.x.x.x.x.x.x.x.' },
      B: { K: 'X.x...x.X.x...x.', S: '....X.......X...', RIDE: 'x.x.x.x.x.x.x.x.' },
      C: { K: 'X.........x.X...', S: '........X.......', RIDE: 'x...x...x...x...' },
      D: { K: 'X.X...X.X.X...X.', S: '....X.......X...', RIDE: 'x.x.x.x.x.x.x.x.' }
    },
    sec: { verse: 'A', verse2: 'A', chorus: 'B', last: 'B', break: 'C', other: 'A' },
    bassInst: 'pick', bass: { verse: 'R.R.R.R.R.R.R.R.', chorus: 'R-R-R-R-R-R-F-A-' },
    gtr: { verse: 'P.m.m.m.P.m.m.m.', chorus: ['P--P--P-P--P--P-', 'P-------P---P---'], other: 'P---------------' },
    lead: { inst: 'leadgtr', density: 0.4, grid: 8, sync: 0.2, range: [64, 86], long: true, pent: true },
    fill: 'toms'
  };
  C.band = {
    name: 'Band', ir: 'room', kick: 'acoustic', duck: 0, hz: 10, snare: 'std',
    mix: MIX([-9, -10, -13, -15, -8, -12, null, -9, -8, null]),
    palette: ['#140A04', '#3B1D0A', '#F2B544', '#E4572E', '#FFF1D0'],
    titles: [W("Brass, Golden, Smoky, Midnight, Velvet, Swingin', Uptown, Lucky, Honey, Late"), W('Parade, Avenue, Strut, Session, Boulevard, Shuffle, Lounge, Stomp, Encore, Groove')],
    scenes: { stage: 40, kaleido: 14, radial: 12, blobs: 12, bricks: 8, galaxy: 8, king: 6 },
    drums: {
      A: { K: 'X..x..x...x.X...', S: '....X..o.o..X..o', H: 'x.xxx.xxx.xxx.xx' },
      B: { K: 'X..x......X..x..', S: '....X.o...o.X...', H: 'xxxxxxxxxxxxxx.x', OH: '..............x.' },
      C: { RIDE: 'x...x.x.x...x.x.', HATFOOT: '....x.......x...', K: 'o...o...o...o...', S: '......o......o..' },
      D: { RIDE: 'x...x.x.x...x.x.', HATFOOT: '....x.......x...', K: 'X.........x.....', S: '..........o...o.' }
    },
    lead: { inst: 'brass', density: 0.4, grid: 8, sync: 0.3, range: [64, 82] },
    fill: 'tripRoll'
  };
  C.deep = {
    name: 'Deep', bpm: [118, 124], modes: ['dorian', 'aeolian'], s16: 0.10, hz: 3, ir: 'hall', kick: 'house', duck: 0.6, ext: 9, subPluck: true, keysDly: 0.4, padLP: 1400,
    mix: MIX([-10, -10, -15, -17, -15, -8, -17, -10, null, null]),
    palette: ['#020B14', '#06283D', '#1FB6FF', '#7AE7C7', '#C0FDFF'],
    titles: [W('Deep, Blue, Liquid, Slow, Hidden, Late, Warm, Under, Quiet, Distant'), W('Current, Harbor, Motion, Tide, Room, Pulse, Signal, Lagoon, Afterhour, Depth')],
    scenes: { walker: 16, rooftop: 12, king: 9, eyes: 8, blobs: 15, flow: 12, tunnel: 10, galaxy: 10, ridges: 8 },
    drums: {
      A: { K: 'X...X...X...X...', CL: '....X.......X...', OH: '..X...X...X...X.', SH: 'oxoxoxoxoxoxoxox' },
      B: { K: 'X...X...X...X...', CL: '....X.......X.o.', OH: '..X...X...X...X.', RIM: '..x..x....x..x..', CH: 'x.x.x.xxx.x.x.xx' },
      C: { K: 'X...X...X...X.x.', CL: '....X.......X...', OH: '..X...X...X...X.', SH: 'oxoxoxoxoxoxoxox' }
    },
    sec: { verse: 'A', verse2: 'A', chorus: 'B', last: 'C', other: 'A' },
    bassInst: 'sub', bass: { verse: '..R...R...R..R..', verse2: 'R..R..R...R.F...', chorus: 'R-.R-.R-.O..R-..' },
    chordInst: 'epiano', chords: { verse: '..X..X....X..X..', verse2: '..X..X....X..X..', chorus: 'X.....X...X.....', other: 'X---------------' },
    padInst: 'pad',
    lead: { inst: 'bell', alt: 'pluck', density: 0.25, grid: 8, sync: 0.3, range: [67, 88] },
    fill: 'deepFill'
  };
  C.sad = {
    name: 'Sad', bpm: [56, 76], modes: ['aeolian', 'harmMinor', 'dorian'], hz: 15, hv: 0.15, ir: 'hall', kick: 'soft', duck: 0, quarterDelay: true, pianoRev: 0.45, strAtk: 0.7,
    mix: MIX([-14, -18, -22, -18, -18, -7, -13, -8, -15, -24]),
    palette: ['#070A12', '#16213E', '#5C7AEA', '#A9B8D9', '#E8ECF5'],
    titles: [W('Empty, Fading, Last, Quiet, Hollow, Winter, Paper, Lost, Pale, Unsent'), W('Letter, Room, Goodbye, Station, Window, Promise, Rain, Photograph, Winter, Echo')],
    scenes: { rainpiano: 25, rooftop: 16, walker: 14, wolf: 8, king: 7, flow: 10, galaxy: 8, aurora: 6, ridges: 6 },
    drums: { B: { K: 'X.........x.....', RIM: '........x.......' }, C: { K: 'X.......x.......', HAT: '..o...o...o...o.' } },
    bassInst: 'sub', texture: 'rain',
    lead: { inst: 'piano', density: 0.28, grid: 8, sync: 0.15, range: [72, 91], long: true },
    fill: 'none'
  };
  C.lofi = {
    name: 'Lo-fi', bpm: [68, 88], modes: ['dorian', 'aeolian', 'ionian'], s16: 0.20, hz: 10, ir: 'room', kick: 'dusty', duck: 0.25, ext: 9, toneCap: 7500, quarterDelay: true,
    snare: 'lofi', lofiHat: true, lofiKeys: true,
    mix: MIX([-10, -11, -17, -15, -14, -9, -19, -10, null, -26]),
    palette: ['#1A1423', '#3D314A', '#F4A261', '#E9C46A', '#B8A1D9'],
    titles: [W('Sleepy, Dusty, Rainy, Late, Soft, Warm, Faded, Lazy, Cozy, Slow'), W('Coffee, Window, Notebook, Cassette, Sunday, Blanket, Bus Stop, Balcony, Polaroid, Tea')],
    scenes: { lofiroom: 40, flow: 12, ridges: 10, galaxy: 10, runner: 10, walker: 10, blobs: 8 },
    drums: {
      A: { K: 'X......x..X.....', S: '....X.......X...', H: 'x.x.x.x.x.x.x.x.' },
      B: { K: 'X..x......X..x..', S: '....X.......X..o', H: 'x.x.x.x.x.x.x.xx' },
      C: { K: 'X.....x..x......', RIM: '....X.......X...', H: 'x.xxx.x.x.xxx.x.' }
    },
    sec: { verse: 'A', verse2: 'C', chorus: 'B', last: 'B', other: 'A' },
    bassInst: 'sub', bass: { verse: 'R-----..R-..F-..', verse2: 'R-----..R-..F-..', chorus: 'R--.R-....R-A-..' },
    chordInst: 'epiano', chords: { verse: 'X-------X-------', verse2: 'X-------X-------', chorus: 'X-----X---------', other: 'X-------X-------' },
    padInst: 'pad', padLP: 1200, texture: 'crackle',
    lead: { inst: 'pluck', alt: 'bell', density: 0.3, grid: 8, sync: 0.3, range: [67, 86] },
    fill: 'lofiStop'
  };
  C.synthwave = {
    name: 'Synthwave', bpm: [84, 118], modes: ['aeolian', 'dorian', 'ionian'], ir: 'hall', kick: 'punch', duck: 0.4, snare: 'gated', subSquare: true, pad3: true, padLP: 2400,
    mix: MIX([-6, -7, -15, -11, -8, null, -13, -10, -14, null]),
    palette: ['#0D0221', '#2D0B5A', '#FF2A6D', '#05D9E8', '#F9C80E'],
    titles: [W('Neon, Chrome, Midnight, Turbo, Laser, Violet, Retro, Electric, Night, Crystal'), W('Highway, Horizon, Arcade, Runner, Sunset, Mirage, Cassette, Overpass, Skyline, Voyage')],
    scenes: { gridsun: 34, racer: 24, tunnel: 12, ridges: 10, blaster: 8, galaxy: 6, walker: 6 },
    drums: {
      A: { K: 'X...X...X...X...', S: '....X.......X...', H: 'x.x.x.x.x.x.x.x.' },
      B: { K: 'X.......X.x.....', S: '....X.......X...', H: 'xxxxxxxxxxxxxxxx' },
      C: { K: 'X.....X.X.......', S: '....X.......X...', H: '..x...x...x...x.' }
    },
    sec: { verse: 'A', verse2: 'C', chorus: 'B', last: 'B', other: 'A' },
    bassInst: 'saw', bass: { verse: 'R.R.R.R.R.R.R.R.', verse2: 'R.O.R.O.R.O.R.O.', chorus: 'RRRRRRRRRRRRRRRR' },
    padInst: 'pad', arpVerse2: true, arpChorus: true,
    lead: { inst: 'supersaw', density: 0.4, grid: 8, sync: 0.25, range: [67, 88] },
    fill: 'tomRun'
  };
  C.ambient = {
    name: 'Ambient', bpm: [50, 70], modes: ['lydian', 'ionian', 'dorian'], hz: 25, ir: 'hall', duck: 0, revMul: 1.4, quarterDelay: true, kick: 'soft', padLP: 1500,
    mix: MIX([-18, -24, -24, -24, -19, -12, -9, -12, -14, -24]),
    palette: ['#02111B', '#0B3142', '#5BC0BE', '#9EE493', '#E0FBFC'],
    titles: [W('Still, Floating, Endless, Soft, Open, Weightless, Silver, Slow, Distant, Quiet'), W('Horizon, Orbit, Meadow, Drift, Aurora, Tide, Canopy, Glacier, Dawn, Mist')],
    scenes: { aurora: 30, galaxy: 20, flow: 18, blobs: 14, ridges: 10, mandala: 4, wolf: 4 },
    drums: { B: { K: 'o.......o.......' }, C: { SH: '....o.......o...' } },
    bassInst: 'sub', texture: 'wind',
    lead: { inst: 'bell', density: 0.25, grid: 8, range: [67, 88] },
    fill: 'none'
  };
  C.desi = {
    name: 'Desi', bpm: [84, 112], modes: ['bhairav', 'yaman', 'kafi', 'khamaj', 'bhairavi'], s16: 0.22, hz: 8, ir: 'hall', kick: 'soft', duck: 0.2, padLP: 1000,
    mix: MIX([-6, -9, -9, -15, -11, -20, -13, -7, -9, null]),
    palette: ['#1A0514', '#5A0F2E', '#FF9933', '#E4007C', '#FFD700'],
    titles: [W('Kesari, Rangeen, Sunehri, Monsoon, Midnight, Royal, Mast, Desert, Jasmine, Festival'), W('Raga, Baraat, Rang, Dhun, Bazaar, Mela, Safar, Taal, Mehfil, Sawari')],
    scenes: { mandala: 40, kaleido: 16, galaxy: 10, flow: 10, radial: 10, stage: 8, king: 6 },
    drums: {
      A: { DL: 'X.........X.X...', DH: 'X.xoX.xoX.x.X.xo' },
      B: { GE: 'X.x.........X...', NA: 'X...x...x.....x.', KE: '......x...x.....', TIN: '............X...' },
      C: { K: 'X.....X...X.....', DH: 'x.xxx.xxx.xxx.xx', CL: '....X.......X...' },
      D: { NA: 'x.xxx.xxx.xxx.xx', GE: 'X...x..xX...x...' }
    },
    sec: { verse: 'B', verse2: 'D', chorus: 'A', last: 'C', other: 'B' },
    bassInst: 'sub', bass: { chorus: 'R.........R.F...' },
    lead: { inst: 'sitar', density: 0.45, grid: 8, sync: 0.3, range: [62, 84] },
    fill: 'tihai'
  };
  C.trap = {
    name: 'Trap', gain: -1.5, bpm: [130, 160], modes: ['aeolian', 'phrygian', 'harmMinor'], ir: 'hall', kick: 'trap', duck: 0.45, snare: 'trap', layerClap: true, drive808: 0.45, lp808: 2200, hold808: true,
    mix: MIX([-9, -8, -14, -16, -7, -12, -18, -8, null, null]),
    palette: ['#000000', '#12001F', '#B5179E', '#F72585', '#E0E0E0'],
    titles: [W('Cold, Dark, Silent, Frozen, Phantom, Midnight, Heavy, Lone, Black, Venom'), W('Throne, Mirror, Winter, Shadow, Vault, Crown, District, Signal, Alley, Night')],
    scenes: { eyes: 18, walker: 18, rooftop: 14, king: 12, wolf: 8, tunnel: 8, blobs: 8, radial: 8, flow: 6 },
    drums: {
      A: { K: 'X.....x...X.....', S: '........X.......', H: 'x.x.x.x.x.xrx.x.', OH: '..............x.' },
      B: { K: 'X..x......x..x..', S: '........X.......', H: 'x.x.xtx.x.x.x.rr' },
      C: { K: 'X.........X.x...', S: '........X.....o.', H: 'xxx.x.xxx.x.xrx.' },
      D: { K: 'X.x.....x.X.....', S: '........X.......', H: 'x.x.x.x.t.x.x.x.' }
    },
    sec: { verse: 'A', verse2: 'D', chorus: 'B', last: 'C', other: 'A' },
    bassInst: 'b808', bassRange: [28, 43],
    bass: { A: 'R-----R---R---o-', B: 'R--R------F--r--', C: 'R---------R-o---', D: 'R-R-....R-s-----' },
    padInst: 'strings', padLP: 1200,
    lead: { inst: 'bell', alt: 'piano', density: 0.3, grid: 8, sync: 0.3, range: [67, 86] },
    fill: 'trapRoll'
  };
  C.chip = {
    name: 'Chip', bpm: [120, 170], modes: ['ionian', 'aeolian', 'dorian', 'mixolydian'], ir: 'room', duck: 0, revMul: 0, chipDrums: true, leadDly: 0.2,
    mix: MIX([-8, -10, -17, -17, -13, -13, -13, -9, -14, null]),
    palette: ['#0F0F23', '#24245C', '#3FA9F5', '#3DDC84', '#FFE14D'],
    titles: [W('Pixel, Turbo, Bonus, Mega, Tiny, Hyper, Lucky, Secret, Final, Glitch'), W('Quest, Level, Castle, Dash, Kingdom, Cartridge, Dungeon, Sprint, Voyage, Boss')],
    scenes: { runner: 28, blaster: 24, bricks: 20, racer: 14, tunnel: 8, kaleido: 6 },
    drums: {
      A: { K: 'X...X...X...X...', S: '....X.......X...', H: 'x.x.x.x.x.x.x.x.' },
      B: { K: 'X..x..x.X..x..x.', S: '....X.......X.xx', H: 'xxxxxxxxxxxxxxxx' },
      C: { K: 'X.x...x.X.x...x.', S: '....X..x....X...', H: '..x...x...x...x.' }
    },
    sec: { verse: 'A', verse2: 'C', chorus: 'B', last: 'B', other: 'A' },
    bassInst: 'chiptri', bassRange: [36, 52], bass: { verse: 'R.O.R.O.R.O.R.O.', verse2: 'R..R..R.R..R..F.', chorus: 'RRO.RRO.RRO.FFO.' },
    lead: { inst: 'square', density: 0.55, grid: 16, sync: 0, range: [67, 88] },
    fill: 'chipRun'
  };

  IM.CAT_INFO = {};
  IM.CATS.forEach(function (c) { IM.CAT_INFO[c] = { name: C[c].name, palette: C[c].palette, scenes: C[c].scenes }; });

  /* ---------------- compose ---------------- */
  IM.composeTrack = function (cat, seed, opts) {
    opts = opts || {};
    var cfg = C[cat]; if (!cfg) { cat = 'pop'; cfg = C.pop; }
    var id = cat + '-' + seed, R = IM.makeRng(id);
    var rh = R.fork('harmony'), rr = R.fork('rhythm'), rm = R.fork('melody'), ra = R.fork('arrange'), rt = R.fork('title'), rv = R.fork('visual');
    var song = { id: id, cat: cat, seed: seed, sub: null };
    var bpmR = cfg.bpm, modes = cfg.modes, ext = cfg.ext || 0;
    song.s8 = 0; song.s16 = cfg.s16 || 0;
    if (cat === 'band') {
      song.sub = ra() < 0.6 ? 'funk' : 'swing';
      if (song.sub === 'funk') { bpmR = [96, 116]; modes = ['mixolydian', 'dorian']; song.s16 = 0.12; ext = 9; }
      else { bpmR = [126, 168]; modes = ['ionian', 'dorian']; song.s8 = 0.15; ext = 7; }
    }
    song.bpm = rr.int(bpmR[0], bpmR[1]);
    var mode = rh.pick(modes), rootPc = rh.int(0, 11), scale = T.SCALES[mode];
    song.mode = mode; song.scale = scale; song.ext = ext;
    song.key = { rootPc: rootPc, mode: mode, label: T.keyLabel(rootPc, mode, cat === 'desi') };
    // progressions
    var bank;
    if (cat === 'band') bank = song.sub === 'funk' ? T.PROGS.bandFunk : (rh() < 0.5 ? T.PROGS.bandII : T.PROGS.bandBlues);
    else if (cat === 'desi') bank = (mode === 'bhairav' || mode === 'bhairavi') ? T.PROGS.desi.concat(T.PROGS.desiB) : T.PROGS.desi;
    else if (T.MINORISH[mode]) bank = mode === 'phrygian' ? T.PROGS.minor.concat(T.PROGS.phrygian) : T.PROGS.minor;
    else bank = T.PROGS.major;
    var pv = rh.pick(bank), pc = rh() < 0.5 ? rh.pick(bank) : pv;
    song.prog = { verse: pv, chorus: pc };
    song.stepDur = 60 / song.bpm / 4;
    var arr = T.arrange(song.bpm);
    song.sections = arr.sections; song.totalBars = arr.totalBars; song.duration = arr.totalBars * 240 / song.bpm;
    // motifs
    var L = cfg.lead, base = 7;
    var mo = { density: L.density, grid: L.grid, sync: L.sync || 0, centre: base, long: L.long };
    var A = T.motif(rm, mo), B = T.variantB(rm, A, mo);
    var mc = { density: Math.min(0.7, L.density + 0.1), grid: L.grid, sync: L.sync || 0, centre: base + rm.int(3, 5), long: L.long };
    var Cm = T.motif(rm, mc), D = T.variantB(rm, Cm, mc);
    song.motifs = { A: A, B: B, C: Cm, D: D };
    // instrument choices
    song.inst = {
      lead: L.alt && rr() < 0.5 ? L.alt : L.inst,
      keys: cat === 'pop' ? (rr() < 0.5 ? 'piano' : 'epiano') : null,
      gtrChorus: cat === 'rock' ? rr.int(0, 1) : 0,
      bassAlt: rr.int(0, 1),
      arpMode: rr.pick(['up', 'updown', 'random']),
      duty: rr.pick(['p25', 'p25', 'p125', 'p50'])
    };
    song.tablaT = (function () { var f = IM.mtof(rootPc + 60); while (f < 400) f *= 2; while (f > 560) f /= 2; return f; })();
    // title, line, visuals
    song.title = rt.pick(cfg.titles[0]) + ' ' + rt.pick(cfg.titles[1]);
    song.line = rt.pick(IM.LINES);
    song.palette = cfg.palette.slice();
    var sc = rv.weighted(cfg.scenes);
    if (opts.prevScene && sc === opts.prevScene) sc = rv.weighted(cfg.scenes);
    song.sceneId = sc;
    // energy profile
    var per = [];
    for (var b = 0; b < song.totalBars; b++) {
      var s = T.sectionAt(song, b), e = s.energy;
      if (s.name === 'outro') e = 0.5 * (1 - (b - s.startBar) / s.bars) + 0.05;
      per.push(e);
    }
    var prof = [];
    for (var i = 0; i < 22; i++) {
      var a0 = Math.floor(i * per.length / 22), a1 = Math.max(a0 + 1, Math.floor((i + 1) * per.length / 22)), sum = 0;
      for (var j = a0; j < a1; j++) sum += per[j];
      prof.push(IM.clamp(sum / (a1 - a0) * (1 + (ra() * 2 - 1) * 0.15), 0.08, 1));
    }
    song.energyProfile = prof;
    return song;
  };

  /* ---------------- bar events (PURE) ---------------- */
  var LANES = {
    K: ['kick', 'kick'], S: ['snare', 'snare'], CL: ['clap', 'snare'], CH: ['hat', 'hats'], H: ['hat', 'hats'], HAT: ['hat', 'hats'], OH: ['ohat', 'hats'],
    RIDE: ['ride', 'hats'], HATFOOT: ['hatpedal', 'hats'], RIM: ['rim', 'perc'], SH: ['shaker', 'perc'], DL: ['dhollo', 'kick'], DH: ['dholhi', 'snare'],
    GE: ['tabla', 'hats', 'ge'], NA: ['tabla', 'hats', 'na'], KE: ['tabla', 'hats', 'ke'], TIN: ['tabla', 'hats', 'tin']
  };
  var VIS = { kick: 'kick', snare: 'snare', clap: 'snare', dhollo: 'dhollo', dholhi: 'dholhi', tabla: 'tabla', crash: 'crash', chipnoise: null };

  function bassMidi(S, deg) {
    var r = S.cfg.bassRange || (S.cfg.bassInst === 'walk' ? [31, 52] : [33, 44]);
    var m = T.deg2midi(S.scale, 24 + S.song.key.rootPc, deg);
    while (m < r[0]) m += 12; while (m > r[1]) m -= 12;
    return m;
  }
  function chordAt(S, bar) {
    var sec = T.sectionAt(S.song, bar), prog = sec.name === 'chorus' ? S.song.prog.chorus : S.song.prog.verse;
    var bis = bar - sec.startBar; if (S.song.cat === 'ambient') bis = bis >> 1;
    return prog[bis % prog.length];
  }

  IM.barEvents = function (song, b) {
    var cfg = C[song.cat], sec = T.sectionAt(song, b), bis = b - sec.startBar;
    var S = { song: song, cfg: cfg, b: b, sec: sec, bis: bis, scale: song.scale, out: [] };
    S.mask = T.mask(sec, bis);
    if (song.cat === 'sad' && sec.name === 'verse' && sec.verseNo === 0) S.mask.pad = 0;
    S.deg = chordAt(S, b); S.nextDeg = chordAt(S, Math.min(b + 1, song.totalBars - 1));
    var ext = song.ext;
    if (song.cat === 'pop') ext = (S.deg === 5 || S.deg === 1) ? 7 : 0;
    S.chordDegs = T.chordDegs(S.deg, ext, cfg.rockChords);
    S.chord = T.voice(song.scale, song.key.rootPc, S.chordDegs, 62);
    S.chordPcs = S.chord.map(function (m) { return m % 12; });
    S.pre = bis === sec.bars - 1 && sec.next === 'chorus';
    S.last = sec.name === 'chorus' && sec.last;
    S.energy = sec.name === 'outro' ? 0.5 * (1 - bis / sec.bars) + 0.1 : sec.energy;
    var vs = (0.75 + 0.25 * Math.min(1, S.energy)) * (S.last ? 1.12 : 1);
    var out = S.out;
    function ev(s, inst, group, vel, o) {
      o = o || {}; var e = { s: s, inst: inst, g: group, vel: vel * vs, midi: o.midi, notes: o.notes, len: o.len || 1, x: o.x || null, vis: o.vis };
      out.push(e); return e;
    }
    S.ev = ev;
    function m(group) { var v = S.mask[group]; return v === undefined ? 1 : v; }
    S.m = m;

    // section marker + tone automation
    if (bis === 0) {
      ev(0, null, null, 1, { vis: 'section', x: { name: sec.name } });
      if (sec.name === 'intro') ev(0, 'tone', null, 1, { len: sec.bars * 16, x: { from: 1200, to: 18000 } });
      else if (sec.name === 'break') ev(0, 'tone', null, 1, { x: { set: 900, tau: 0.3 } });
      else ev(0, 'tone', null, 1, { x: { set: 18000, tau: 0.08 } });
    }
    if (b === 0) ev(0, 'impact', 'kick', 0.8, {});

    /* ---- drums ---- */
    var dk = drumKey(S);
    var pat = dk && cfg.drums[dk];
    var fillClear = null;
    if (S.pre) fillClear = FILLS[cfg.fill] ? FILLS[cfg.fill](S) : null;
    if (pat) {
      Object.keys(pat).forEach(function (lane) {
        var L = LANES[lane], grp = L[1], mm = m(grp); if (!mm) return;
        var p = pat[lane];
        if (lane === 'SH' && song.cat === 'pop' && sec.name !== 'chorus') return;
        T.hits(p).forEach(function (h) {
          if (fillClear && h.s >= fillClear.from && fillClear.groups.indexOf(grp) >= 0) return;
          if (S.pre && grp === 'kick' && h.s >= 14) return;
          var inst = L[0], x = null;
          if (cfg.chipDrums) { x = { w: grp === 'kick' ? 'k' : grp === 'snare' ? 's' : 'h' }; inst = 'chipnoise'; }
          else if (L[2]) x = { bol: h.vel >= 1 && L[2] === 'ge' ? 'ge' : L[2] };
          if (L[2] === 'na' && h.s === 0 && pat.GE && pat.GE[0] !== '.') x = { bol: 'dha' };
          if (L[2] === 'tin' && pat.GE && pat.GE[h.s] && pat.GE[h.s] !== '.') x = { bol: 'dhin' };
          ev(h.s, inst, grp, h.vel * mm, { x: x, vis: VIS[inst] || (cfg.chipDrums ? (grp === 'kick' ? 'kick' : grp === 'snare' ? 'snare' : null) : null) });
          if (lane === 'S' && cfg.layerClap && h.vel > 0.5) ev(h.s, 'clap', 'snare', h.vel * mm * 0.6, {});
        });
      });
    }
    // chorus crash / impact, last-chorus crash every 4 bars
    if (sec.name === 'chorus' && bis === 0 && b > 0 && song.cat !== 'ambient') {
      if (!cfg.chipDrums) ev(0, 'crash', 'hats', 1, { vis: 'crash' });
      ev(0, 'impact', 'kick', 0.7, {});
    } else if (S.last && bis % 4 === 0 && !cfg.chipDrums) ev(0, 'crash', 'hats', 0.8, { vis: 'crash' });
    if (song.cat === 'rock' && sec.name === 'chorus' && bis === 0) { /* crash already */ }
    // riser before chorus
    if (sec.next === 'chorus' && song.cat !== 'ambient' && song.cat !== 'sad' && song.cat !== 'chip') {
      var rb = sec.name === 'break' ? 2 : 1;
      if (bis === sec.bars - rb) {
        ev(0, 'riser', 'perc', 0.5, { len: rb * 16 });
        if (sec.name === 'break') ev(0, 'tone', null, 1, { len: rb * 16, x: { from: 900, to: 18000 } });
      }
    }
    // manjira (desi chorus beats 1 and 3)
    if (song.cat === 'desi' && sec.name === 'chorus') { ev(0, 'manjira', 'perc', 0.8); ev(8, 'manjira', 'perc', 0.7); }

    /* ---- harmony / bass / lead per category ---- */
    (BUILD[song.cat] || BUILD.generic)(S);

    // texture droplets (rain)
    if (cfg.texture === 'rain') {
      for (var d = 0; d < 16; d += 1) if (H(song.id, b, d, 'drop') < 0.12 * (song.bpm / 60) * 0.25 * 3) ev(d + H(song.id, b, d, 'dt'), 'drop', 'texture', 0.5, { x: { f: 1200 + 1200 * H(song.id, b, d, 'df') } });
    }
    // outro fade over last 2 bars
    if (b === song.totalBars - 2) ev(0, 'fader', null, 1, { len: 32 });
    out.sort(function (a, c) { return a.s - c.s; });
    return out;
  };

  function drumKey(S) {
    var cfg = S.cfg, sec = S.sec, n = sec.name, song = S.song;
    if (song.cat === 'band') {
      if (song.sub === 'funk') return n === 'chorus' ? 'B' : 'A';
      return n === 'chorus' ? 'D' : 'C';
    }
    if (song.cat === 'sad') { if (n !== 'chorus') return null; return sec.last ? 'C' : 'B'; }
    if (song.cat === 'ambient') { if (n === 'chorus') return 'B'; if (n === 'break' || (n === 'verse' && sec.verseNo > 0)) return 'C'; return null; }
    if (song.cat === 'rock' && n === 'chorus') return song.bpm < 130 ? 'D' : 'B';
    var M = cfg.sec;
    if (n === 'verse') return sec.verseNo > 0 ? M.verse2 : M.verse;
    if (n === 'chorus') return sec.last ? M.last : M.chorus;
    if (n === 'break' && M.break) return M.break;
    return M.other;
  }

  /* fills: add events, return {from, groups} of pattern events to clear */
  var FILLS = {
    none: function () { return null; },
    clapRoll: function (S) { for (var i = 8; i < 16; i++) S.ev(i, 'clap', 'snare', 0.35 + (i - 8) * 0.08, { vis: 'snare' }); return { from: 8, groups: ['hats', 'snare'] }; },
    snareBuild: function (S) {
      [8, 10, 12, 13, 14, 15].forEach(function (s, i) { S.ev(s, 'snare', 'snare', 0.5 + i * 0.08, { vis: 'snare' }); });
      S.ev(14, 'tom', 'perc', 0.8, { x: { w: 1 } }); S.ev(15, 'tom', 'perc', 0.9, { x: { w: 2 } });
      return { from: 8, groups: ['snare'] };
    },
    toms: function (S) {
      [[8, 0], [9, 0], [10, 1], [11, 1], [12, 2], [13, 2], [14, 2]].forEach(function (p) { S.ev(p[0], 'tom', 'perc', 0.9, { x: { w: p[1] } }); });
      S.ev(15, 'snare', 'snare', 0.6, { vis: 'snare' }); S.ev(15.3, 'snare', 'snare', 1, { vis: 'snare' });
      return { from: 8, groups: ['snare', 'hats'] };
    },
    tripRoll: function (S) {
      for (var i = 0; i < 12; i++) S.ev(12 + i / 3, 'snare', 'snare', 0.4 + i * 0.05, { vis: i % 3 ? null : 'snare' });
      S.ev(12, 'brass', 'arp', 0.9, { notes: S.chord.slice(0, 3).map(function (m) { return m + 12; }), len: 4, x: { fall: true }, vis: 'stab' });
      return { from: 12, groups: ['snare'] };
    },
    deepFill: function (S) { for (var i = 0; i < 16; i++) S.ev(i, 'ohat', 'hats', 0.4 + i * 0.03); return { from: 0, groups: ['kick', 'hats'] }; },
    lofiStop: function (S) { S.ev(0, 'tone', null, 1, { x: { set: 600, tau: 0.15 } }); return { from: 0, groups: ['kick', 'snare', 'hats', 'perc'] }; },
    tomRun: function (S) {
      for (var i = 8; i < 16; i++) S.ev(i, 'tom', 'perc', 0.85, { x: { w: i < 11 ? 0 : i < 14 ? 1 : 2 } });
      S.ev(15, 'snare', 'snare', 0.6, { vis: 'snare' }); S.ev(15.3, 'snare', 'snare', 1, { vis: 'snare' });
      return { from: 8, groups: ['snare', 'hats'] };
    },
    tihai: function (S) {
      T.hits('xxX..xxX..xxX...').forEach(function (h) { S.ev(h.s, 'dholhi', 'snare', h.vel, { vis: 'dholhi' }); S.ev(h.s, 'tabla', 'hats', h.vel, { x: { bol: 'na' }, vis: 'tabla' }); });
      return { from: 0, groups: ['kick', 'snare', 'hats'] };
    },
    trapRoll: function (S) {
      for (var i = 0; i < 8; i++) S.ev(8 + i, 'hat', 'hats', 0.6);
      for (i = 0; i < 8; i++) S.ev(12 + i / 2, 'hat', 'hats', 0.55);
      S.ev(12, 'snare', 'snare', 0.9, { vis: 'snare' }); S.ev(14, 'snare', 'snare', 1, { vis: 'snare' });
      return { from: 8, groups: ['hats', 'snare'] };
    },
    chipRun: function (S) {
      for (var i = 8; i < 16; i++) S.ev(i, 'chipnoise', 'snare', 0.5 + (i - 8) * 0.06, { x: { w: 's' }, vis: 'snare' });
      for (i = 0; i < 8; i++) S.ev(8 + i, 'square', 'lead', 0.8, { midi: leadMidi(S, 7 + i), len: 1, vis: 'lead' });
      S.noLeadFrom = 8;
      return { from: 8, groups: ['snare', 'hats'] };
    }
  };

  /* ---- helpers ---- */
  function bassLine(S, pat, inst, grp, extra) {
    if (!S.m('bass')) return;
    var song = S.song, root = S.deg, mm = S.m('bass'), prevMidi = null;
    var nextRootMidi = bassMidi(S, S.nextDeg);
    T.holds(pat).forEach(function (h, i) {
      var c = h.ch, up = c.toUpperCase(), d = root, mid;
      if (up === 'F') d = root + 4; else if (up === 'T') d = root + 2; else if (up === 'S') d = root + 6;
      mid = bassMidi(S, root) + (d === root ? 0 : (T.deg2midi(S.scale, 0, d) - T.deg2midi(S.scale, 0, root)));
      if (up === 'O') mid = bassMidi(S, root) + 12;
      if (up === 'A') mid = song.cat === 'band' ? nextRootMidi - 1 : bassMidi(S, S.nextDeg - 1);
      var x = null;
      if (c !== up && prevMidi !== null) x = { glideFrom: prevMidi };
      ev2(S, h.s, inst, grp || 'bass', 0.9 * mm, mid, h.len, x);
      prevMidi = mid;
    });
    if (extra) extra();
  }
  function ev2(S, s, inst, g, vel, midi, len, x, vis) { return S.ev(s, inst, g, vel, { midi: midi, len: len, x: x, vis: vis }); }
  function walking(S) {
    if (!S.m('bass')) return;
    var song = S.song, r = bassMidi(S, S.deg), nx = bassMidi(S, S.nextDeg);
    var b2 = H(song.id, S.b, 'w2') < 0.5 ? r + (T.deg2midi(S.scale, 0, S.deg + 1) - T.deg2midi(S.scale, 0, S.deg)) : r + (T.deg2midi(S.scale, 0, S.deg + 2) - T.deg2midi(S.scale, 0, S.deg));
    var b3 = r + (T.deg2midi(S.scale, 0, S.deg + 4) - T.deg2midi(S.scale, 0, S.deg));
    var b4 = nx + (H(song.id, S.b, 'w4') < 0.5 ? -1 : 1);
    [r, b2, b3, b4].forEach(function (m, i) { ev2(S, i * 4, 'walk', 'bass', 0.9 * S.m('bass'), m, 3.4); });
  }
  function chordHits(S, pat, inst, grp, vel, oct, vis) {
    var mm = S.m(grp); if (!mm) return;
    var notes = S.chord.map(function (m) { return m + (oct || 0); });
    T.holds(pat).forEach(function (h) { S.ev(h.s, inst, grp, (vel || 0.8) * mm, { notes: notes, midi: notes[0], len: h.len, vis: vis === undefined ? 'chord' : vis }); });
  }
  function nearestChordTone(S, midi) {
    var best = midi, bd = 99;
    for (var d = -6; d <= 6; d++) { var pc = ((midi + d) % 12 + 12) % 12; if (S.chordPcs.indexOf(pc) >= 0 && Math.abs(d) < bd) { bd = Math.abs(d); best = midi + d; } }
    return best;
  }
  function leadMidi(S, deg, scale) {
    var sc = scale || S.scale, m = T.deg2midi(sc, 60 + S.song.key.rootPc, deg), r = S.cfg.lead.range;
    return T.inRange(m, r[0], r[1]);
  }
  /* melody: phrase A A' B A'' / C C' D C'' */
  function lead(S, o) {
    o = o || {};
    var song = S.song, sec = S.sec, mm = S.m('lead'); if (!mm) return;
    var M = song.motifs, list, n = sec.name, bis = S.bis;
    if (n === 'chorus') list = [M.C, M.C, M.D, M.C];
    else if (n === 'intro') list = [M.C, M.C, M.C, M.C];
    else list = [M.A, M.A, M.B, M.A];
    var pb = bis % 8, slot = pb >> 1, half = pb & 1, motif = list[slot], variant = ['', "'", '', "''"][slot];
    if (n === 'break' && half === 1) return;
    if (o.halfSpeed) { half = 0; }
    var scale = o.scale || S.scale, rng = song.key.rootPc;
    var notes = motif.filter(function (x) { return o.halfSpeed ? (x.step >= (bis % 4) * 8 && x.step < (bis % 4) * 8 + 8) : (x.step >> 4) === half; });
    notes.forEach(function (x, i) {
      var s = o.halfSpeed ? (x.step - (bis % 4) * 8) * 2 : x.step - half * 16, len = o.halfSpeed ? x.len * 2 : x.len, deg = x.degree;
      if (S.noLeadFrom !== undefined && s >= S.noLeadFrom) return;
      if (S.pre && song.cat === 'sad' && s >= 8) return;
      var midi = leadMidi(S, deg, scale);
      if (s === 0 || s === 8) midi = nearestChordTone(S, midi);
      if (variant === "'" && x.step >= 28) midi = nearestChordTone(S, midi);
      if (variant === "''" && half === 1 && i === notes.length - 1) { midi = T.inRange(60 + rng, S.cfg.lead.range[0], S.cfg.lead.range[1]); len = 16 - s; }
      if (song.cat === 'band' && H(song.id, S.b, s, 'blue') < 0.12) midi -= 1; // blue note
      var inst = o.inst || song.inst.lead, x2 = o.x ? o.x(s, midi, x) : null;
      if (o.instFor) inst = o.instFor(slot);
      len = Math.min(len, 16 - s + (o.allowOver ? 8 : 0));
      S.ev(s, inst, 'lead', (o.vel || 0.85) * mm, { midi: midi, len: len, x: x2, vis: inst === 'bell' ? 'bell' : 'lead' });
      if (S.last && !o.noDouble) S.ev(s, inst, 'lead', (o.vel || 0.85) * mm * 0.4, { midi: midi + 12, len: len, x: x2 });
      if (o.after) o.after(s, midi, len);
    });
  }
  function arp(S, grp, inst, vel, mode, rate) {
    var mm = S.m(grp); if (!mm) return;
    var tones = S.chord.slice(0, 3).map(function (m) { return m + 12; }), seq = tones.concat(tones.map(function (m) { return m + 12; }));
    mode = mode || S.song.inst.arpMode; rate = rate || 1;
    for (var i = 0, k = 0; i < 16; i += rate, k++) {
      var idx;
      if (mode === 'up') idx = k % seq.length;
      else if (mode === 'updown') { var p = k % (seq.length * 2 - 2); idx = p < seq.length ? p : seq.length * 2 - 2 - p; }
      else idx = Math.floor(H(S.song.id, S.b, i, 'arp') * seq.length);
      S.ev(i, inst, grp, (vel || 0.7) * mm, { midi: seq[idx], len: rate });
    }
  }
  function sec2(S) { var n = S.sec.name; return n === 'verse' ? (S.sec.verseNo > 0 ? 'verse2' : 'verse') : n === 'chorus' ? 'chorus' : 'other'; }

  var BUILD = {};
  BUILD.gym = function (S) {
    var k = drumKey(S) || 'B', song = S.song;
    if (S.sec.name === 'outro') k = 'B';
    bassLine(S, S.cfg.bass[k] || S.cfg.bass.B, 'b808');
    if (S.pre) { /* 808 continues */ }
    if (S.m('pad') && S.bis % 1 === 0) S.ev(0, 'pad', 'pad', 0.8 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 16, vis: 'chord' });
    lead(S, { inst: 'cowbell' });
  };
  BUILD.pop = function (S) {
    var sk = sec2(S), cfg = S.cfg, song = S.song;
    var bp = cfg.bass[sk] || cfg.bass.verse;
    if (S.sec.name === 'outro') bp = cfg.bass.verse;
    bassLine(S, bp, 'saw');
    chordHits(S, cfg.chords[sk] || cfg.chords.other, song.inst.keys, 'chords', 0.8);
    if (S.m('pad')) S.ev(0, 'pad', 'pad', 0.8 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 16 });
    var ch = S.sec.name === 'chorus';
    lead(S, { inst: ch ? 'supersaw' : 'pluck' });
    if (S.last) lead(S, { inst: 'bell', noDouble: true, vel: 0.5 });
    if (ch || (S.sec.name === 'break')) arp(S, 'arp', 'arp', 0.6);
  };
  BUILD.rock = function (S) {
    var cfg = S.cfg, song = S.song, n = S.sec.name, g;
    if (n === 'verse') g = cfg.gtr.verse; else if (n === 'chorus') g = cfg.gtr.chorus[song.inst.gtrChorus]; else g = cfg.gtr.other;
    var mm = S.m('chords');
    if (mm) {
      var root = T.inRange(bassMidi(S, S.deg) + 12, 40, 52);
      T.holds(g).forEach(function (h) { S.ev(h.s, 'power', 'chords', 0.9 * mm, { midi: root, len: h.len, x: { mute: h.ch === 'm' }, vis: h.s === 0 ? 'chord' : null, notes: [root, root + 7, root + 12] }); });
    }
    bassLine(S, n === 'chorus' ? cfg.bass.chorus : cfg.bass.verse, 'pick');
    var pent = T.MINORISH[song.mode] ? T.SCALES.minPent : null;
    if (n !== 'verse' || S.sec.verseNo > 0 || S.bis >= 4) lead(S, { inst: 'leadgtr', scale: pent, x: function (s) { return H(song.id, S.b, s, 'bend') < 0.25 ? { bend: true } : null; } });
  };
  BUILD.band = function (S) {
    var song = S.song, n = S.sec.name, funk = song.sub === 'funk';
    if (funk) bassLine(S, song.inst.bassAlt ? 'R.R..R.S..R..F.A' : 'R..R.oR...R.F.A.', 'saw');
    else walking(S);
    chordHits(S, funk ? '..X..X....X..X..' : 'X.....X.........', 'epiano', 'chords', 0.75);
    var stabPats = ['..X.....X..x....', 'X..X......X.....', '......X.X.......'];
    if (n === 'chorus' && S.m('arp')) {
      var sp = stabPats[(S.bis + song.inst.bassAlt) % 3], hi = S.chord.slice(0, 3).map(function (m) { return T.inRange(m + 12, 58, 77); });
      T.hits(sp).forEach(function (h) { S.ev(h.s, 'brass', 'arp', h.vel * 0.9, { notes: hi, midi: hi[0], len: 1.5, vis: 'stab' }); });
    }
    if (n !== 'chorus' || S.bis % 2 === 0 || true) lead(S, { inst: 'brass', x: function () { return { lead: true }; } });
  };
  BUILD.deep = function (S) {
    var cfg = S.cfg, sk = sec2(S);
    bassLine(S, cfg.bass[sk] || cfg.bass.verse, 'sub');
    chordHits(S, cfg.chords[sk] || cfg.chords.other, 'epiano', 'chords', 0.75);
    if (S.m('pad') && S.bis % 2 === 0) S.ev(0, 'pad', 'pad', 0.8 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 32 });
    if (S.sec.name !== 'verse' || S.bis >= 2) lead(S, {});
  };
  BUILD.sad = function (S) {
    var song = S.song, n = S.sec.name, mm = S.m('chords');
    var lh = ['1.5.8.5.3.5.8.5.', '1...5...8...5...', '1.5.8.3.8.5.8.3.'][n === 'chorus' ? 2 : n === 'verse' ? 0 : 1];
    if (mm) {
      var r = T.inRange(T.deg2midi(S.scale, 36 + song.key.rootPc, S.deg), 43, 55), third = r + (T.deg2midi(S.scale, 0, S.deg + 2) - T.deg2midi(S.scale, 0, S.deg)), fifth = r + (T.deg2midi(S.scale, 0, S.deg + 4) - T.deg2midi(S.scale, 0, S.deg));
      var map = { '1': r, '5': fifth, '8': r + 12, '3': third + 12 };
      for (var i = 0; i < 16; i++) {
        var c = lh[i]; if (c === '.') continue;
        if (S.pre && i >= 8) continue;
        S.ev(i, 'piano', 'chords', (i === 0 ? 0.8 : 0.6) * mm, { midi: map[c], len: 6, vis: i === 0 ? 'chord' : null, notes: i === 0 ? S.chord : undefined });
      }
    }
    if (S.m('pad') && S.bis % 2 === 0) S.ev(0, 'strings', 'pad', 0.8 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 32 });
    if (S.pre) S.ev(8, 'strings', 'pad', 0.6, { notes: S.chord.map(function (m) { return m + 12; }), midi: S.chord[0] + 12, len: 8 });
    if (n === 'chorus' && S.m('bass')) S.ev(0, 'sub', 'bass', 0.8, { midi: bassMidi(S, S.deg), len: 15 });
    lead(S, { inst: 'piano', vel: 0.8 });
    if (S.last) lead(S, { inst: 'bell', noDouble: true, vel: 0.5 });
  };
  BUILD.lofi = function (S) {
    var cfg = S.cfg, sk = sec2(S), song = S.song;
    if (!(S.pre)) bassLine(S, song.inst.bassAlt && sk !== 'chorus' ? cfg.bass.chorus : (cfg.bass[sk] || cfg.bass.verse), 'sub');
    chordHits(S, cfg.chords[sk] || cfg.chords.other, 'epiano', 'chords', 0.75);
    if (S.m('pad') && S.bis % 2 === 0 && S.sec.name !== 'verse') S.ev(0, 'pad', 'pad', 0.6 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 32 });
    lead(S, {});
    if (S.pre) S.ev(15, 'tone', null, 1, { x: { set: 7500, tau: 0.08 } });
  };
  BUILD.synthwave = function (S) {
    var cfg = S.cfg, sk = sec2(S);
    bassLine(S, cfg.bass[sk] || cfg.bass.verse, 'saw');
    if (S.m('pad')) S.ev(0, 'pad', 'pad', 0.8 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 16, vis: 'chord' });
    if (S.sec.name === 'chorus' || (S.sec.name === 'verse' && S.sec.verseNo > 0) || S.sec.name === 'break') arp(S, 'arp', 'arp', 0.7);
    lead(S, { inst: 'supersaw' });
    if (S.last) lead(S, { inst: 'bell', noDouble: true, vel: 0.45 });
  };
  BUILD.ambient = function (S) {
    var song = S.song, n = S.sec.name;
    if (S.bis % 2 === 0) {
      S.ev(0, 'pad', 'pad', 0.75, { notes: S.chord, midi: S.chord[0], len: 32, vis: 'chord' });
      S.ev(0, 'pad', 'pad', 0.55, { notes: S.chord.slice(0, 3).map(function (m) { return m - 12; }), midi: S.chord[0] - 12, len: 32 });
      S.ev(0, 'sub', 'bass', 0.6 * (S.m('bass') || 0.5), { midi: bassMidi(S, 0), len: 31 });
      if (n === 'chorus') S.ev(0, 'strings', 'chords', 0.7, { notes: S.chord.map(function (m) { return m + 12; }), midi: S.chord[0] + 12, len: 32 });
    }
    // bells: per beat p .25 (denser in chorus), majPent
    var pent = T.SCALES.majPent;
    for (var beat = 0; beat < 4; beat++) {
      var p = n === 'chorus' ? 0.55 : n === 'intro' || n === 'outro' ? 0.2 : 0.3;
      if (H(song.id, S.b, beat, 'bell') < p) {
        var off = H(song.id, S.b, beat, 'bo') < 0.5 ? 0 : 2, deg = Math.floor(H(song.id, S.b, beat, 'bd') * 9) + 3;
        var midi = leadMidi(S, deg, pent);
        S.ev(beat * 4 + off, 'bell', 'lead', 0.6 + 0.3 * H(song.id, S.b, beat, 'bv'), { midi: midi, len: 4, vis: 'bell' });
      }
    }
    if (n === 'chorus') for (var i = 0; i < 16; i += 2) S.ev(i, 'pluck', 'arp', 0.35, { midi: S.chord[(i >> 1) % S.chord.length] + 12, len: 1 });
  };
  BUILD.desi = function (S) {
    var song = S.song, n = S.sec.name, root = song.key.rootPc;
    // tanpura: Pa, Sa', Sa', Sa every 2 beats
    var tonic = T.inRange(48 + root, 45, 56), strs = [tonic + 7 - 12, tonic, tonic, tonic - 12];
    for (var i = 0; i < 2; i++) S.ev(i * 8, 'tanpura', 'pad', 0.8, { midi: strs[((S.b * 2) + i) % 4], len: 8 });
    if (S.m('chords') && S.bis % 2 === 0 && n !== 'intro') S.ev(0, 'pad', 'chords', 0.7 * S.m('chords'), { notes: S.chord.slice(0, 3), midi: S.chord[0], len: 32, vis: 'chord' });
    if (n === 'chorus') bassLine(S, S.cfg.bass.chorus, 'sub');
    var busy = {};
    var meend = function (s, midi, x) { return H(song.id, S.b, s, 'meend') < 0.35 ? { from: leadMidi(S, x.degree - 1) } : null; };
    if (n === 'intro') lead(S, { halfSpeed: true, inst: 'sitar', x: meend, after: function (s, m, l) { for (var k = s; k < s + l; k++) busy[k] = 1; } });
    else lead(S, {
      x: meend, instFor: function (slot) { return slot === 2 ? 'bansuri' : 'sitar'; },
      after: function (s, m, l) { for (var k = s; k < s + l; k++) busy[k] = 1; }
    });
    if (n === 'chorus') for (var c = 1; c < 16; c += 2) if (!busy[c] && H(song.id, S.b, c, 'chik') < 0.3) S.ev(c, 'pluck', 'arp', 0.35, { midi: tonic + 24, len: 1 });
  };
  BUILD.trap = function (S) {
    var cfg = S.cfg, k = drumKey(S) || 'A', song = S.song;
    if (S.sec.name === 'intro' || S.sec.name === 'break') k = 'C';
    var bp = cfg.bass[k] || cfg.bass.A;
    bassLine(S, bp, 'b808', 'bass', function () {
      if (S.pre) { var last = S.out.filter(function (e) { return e.inst === 'b808'; }).pop(); if (last) last.x = Object.assign({}, last.x || {}, { glideTo: last.midi - 12 }); }
    });
    if (S.m('pad') && S.bis % 2 === 0) S.ev(0, 'strings', 'pad', 0.7 * S.m('pad'), { notes: S.chord, midi: S.chord[0], len: 32, vis: 'chord' });
    // bell/piano arpeggiates chord tones on 8ths at -6 dB
    var ci = song.inst.lead;
    if (S.m('chords')) for (var i = 0; i < 16; i += 2) S.ev(i, ci, 'chords', 0.5 * S.m('chords'), { midi: S.chord[(i >> 1) % S.chord.length] + 12, len: 2 });
    lead(S, {});
  };
  BUILD.chip = function (S) {
    var cfg = S.cfg, sk = sec2(S), song = S.song;
    bassLine(S, cfg.bass[sk] || cfg.bass.verse, 'chiptri');
    var n = S.sec.name;
    if (n === 'chorus') {
      lead(S, { inst: 'square', x: function () { return null; } });
      // pulse 2 harmony: third below
      var lead2 = S.out.filter(function (e) { return e.inst === 'square' && e.g === 'lead'; });
      lead2.forEach(function (e) { S.ev(e.s, 'chiparp', 'chords', 0.7, { midi: T.deg2midi(S.scale, 0, 0) + nearestBelow(S, e.midi), len: e.len }); });
    } else {
      lead(S, { inst: 'square' });
      if (S.m('chords')) {
        var tones = S.chord.slice(0, 3).concat([S.chord[0] + 12]);
        for (var i = 0; i < 32; i++) S.ev(i / 2, 'chiparp', 'chords', 0.7 * S.m('chords'), { midi: tones[i % 4] + 12, len: 0.5 });
      }
    }
  };
  function nearestBelow(S, midi) {
    // a diatonic third below
    var sc = S.scale, root = S.song.key.rootPc;
    for (var d = 3; d <= 4; d++) { var m = midi - d; if (sc.indexOf(((m - root) % 12 + 12) % 12) >= 0) return m; }
    return midi - 3;
  }
  BUILD.generic = BUILD.pop;

  /* determinism hash for QA */
  window.__eventHash = IM.eventHash = function (cat, seed) {
    var song = IM.composeTrack(cat, seed), s = '';
    for (var b = 0; b < song.totalBars; b++) {
      IM.barEvents(song, b).forEach(function (e) { s += b + ':' + e.s.toFixed(3) + e.inst + (e.midi || '') + (e.notes ? e.notes.join('.') : '') + e.vel.toFixed(3) + e.len + '|'; });
    }
    return (IM.hashStr(s) >>> 0).toString(36) + '-' + s.length;
  };
})();
