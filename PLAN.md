# INFINITY MUSIC — build spec

Phone-only vertical infinite-scroll feed of live-generated instrumental music. Every card is a new seeded track (Web Audio, procedural) with a live 2D canvas scene as its "album art", inside a cream/yellow/brown music-player chrome copied from the Dribbble reference in `ref/ref1.png`–`ref4.png` (look at them before building any UI).

Rules that override everything else:
- Deliverable is ONE `index.html` (inline CSS + JS + base64 font). Opens from `file://` on Android Chrome. Zero network requests, no CDN, no ES-module imports.
- Phones only: portrait, touch, 360–430 CSS px wide, 600–932 px visible height. There is NO desktop layout, no keyboard shortcuts, no wheel handling, no hover states. Desktop viewing happens only through `preview.html` (section 8.1), which shows `index.html` inside a phone mockup.
- Instrumental only: no vocals, no vocal-like formant synths, no speech.
- Original art and audio only: no copyrighted melodies, characters, logos, real people. Do not use the reference's brand name "MIO" or the Nixtio logo. Our name is INFINITY, our mark is the ∞ glyph.
- This document makes one choice per decision. Do not re-open them; build.

---

## 1. Source layout and size budget

Develop as plain-script fragments, concatenated by a dependency-free Node script into the single file. All fragments share one IIFE and one namespace object `IM` (no modules).

```
infinity-music/
  PLAN.md
  ref/ref1..4.png            reference shots (not shipped)
  src/shell.html             head, meta, CSS slot, DOM skeleton, script slot
  src/style.css
  src/fonts/rubik-400.woff2, rubik-700.woff2   (from npm @fontsource/rubik: files/rubik-latin-400-normal.woff2, rubik-latin-700-normal.woff2)
  src/js/00-util.js … 11-boot.js
  build.mjs                  inlines css, js, base64 fonts -> index.html
  index.html                 THE deliverable (the only file that goes in the zip for the phone)
  preview.html               desktop preview: phone mockup + iframe of index.html (hand-written, self-contained, not built)
  serve.sh                   static server on port 5184 for index.html and preview.html
  qa/                        playwright scripts, screenshots, render reports
```

| # | Fragment | Contents | Lines |
|---|---|---|---|
| 00 | util | xmur3 + mulberry32 RNG with `fork(name)`, math, easing, storage wrapper (try/catch, memory fallback), value-noise 2D | 150 |
| 01 | engine | context, master chain, IRs, noise buffers, track bus, voice helpers | 350 |
| 02 | instruments | every recipe in section 3 | 900 |
| 03 | theory | scales, progression banks, voicing, motifs, arrangement | 700 |
| 04 | categories | 12 category configs (section 5) | 550 |
| 05 | player | scheduler, crossfade, seek, offline render, WAV encode | 350 |
| 06 | viscore | analyser bands, event queue, particle pool, sprite cache, grain, pixel font, overlay layer | 400 |
| 07 | scenes-abstract | 7 scenes | 750 |
| 08 | scenes-game / scenes-sigma / scenes-genre | 4 + 5 + 6 scenes | 1,700 |
| 09 | ui | welcome, bubbles, tabs, wave player, nav, sheets, toasts, icons | 750 |
| 10 | feed | cards, observer, modes, hash, preview-mode mouse drag | 350 |
| 11 | boot + debug | init order, URL params, QA hooks | 200 |
| css | style.css | | 650 |

Budget: about 7,800 lines, 380 KB of code + about 45 KB base64 font. Hard cap 600 KB. No minification (the user may read it).

Head: `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">`, `<meta name="theme-color" content="#FFF8E1">`, inline SVG data-URI favicon (∞ on yellow), and
`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src blob:">` — this is the proof of "no network". Remove it only if it breaks the WAV download on the real phone.

---

## 2. Audio engine

### 2.1 Context and master chain
`new AudioContext({latencyHint:'interactive'})`, created on the welcome tap. Every engine function takes `ctx` so the same code runs in `OfflineAudioContext`.

```
trackFader ─┐
revReturn ──┴→ masterIn → HP 28 Hz → Compressor A → makeup +3 dB → Compressor B (limiter) → tanh WaveShaper → masterVol (0.9) → Analyser → destination
```
- Compressor A: threshold −16 dB, knee 10, ratio 3.5, attack 0.006, release 0.20.
- Compressor B: threshold −3 dB, knee 0, ratio 20, attack 0.001, release 0.08.
- WaveShaper: 2048-point `0.97*tanh(1.4x)/tanh(1.4)`, oversample `'none'`. Output can never exceed 0.97 (−0.26 dBFS).
- Analyser: fftSize 1024, smoothingTimeConstant 0.78. Also read `getByteTimeDomainData` (256 points used).

### 2.2 Shared reverb (two generated IRs, built once at boot in plain JS, fixed seed 1337)
| IR | Length | Build |
|---|---|---|
| `room` | 0.7 s | stereo white noise × exp(−6.9·t/T), 6 ms pre-delay, one-pole LP whose coefficient falls from 0.9 to 0.35 over the tail |
| `hall` | 2.8 s | same, 14 ms pre-delay, LP coefficient 0.8 → 0.15, plus 6 early taps (7–43 ms, alternating L/R, gain 0.5→0.2) |

Normalise each IR to RMS 0.05. Two global ConvolverNodes; `revReturn` gain 0.9. A category picks one IR.

### 2.3 Per-track bus (one per playing track; two exist only during a crossfade)
```
voices → track.dry ───────────────┐
voices → track.duck (sidechain) ──┤
voices → track.dly → Delay(0.75 beat) ─→ (feedback 0.38 through LP 2.8 kHz + HP 300 Hz) ─┤
                                          └→ track.tone (LP, default 18 kHz) → track.fader → masterIn
voices → track.rev → track.revFader → convolver(room|hall) → revReturn
```
- Dotted-8th delay: `delayTime = 0.75 * 60/bpm` (Sad/Ambient/Lo-fi use `1.0 * 60/bpm` quarter delay).
- `track.fader` and `track.revFader` are always automated together.
- Sidechain: each kick schedules `track.duck.gain` → `1−depth` at the hit (τ 0.004), back to 1 (τ 0.09). Bass, pad, chords route through `duck`.
- Extra per-track shared buses built only if the category needs them: `drive808` (WaveShaper), `gtrL`/`gtrR`/`gtrLead` (distortion + cabinet), `chipBus`.
- `track.tone` cutoff automates per section (intro 1.2 kHz → open over the intro; break 900 Hz → open with the riser; Lo-fi is capped at 7.5 kHz always).

### 2.4 Scheduler
- One global `setInterval(tick, 25)`. `lookahead = 0.15 s`; when `document.hidden`, `lookahead = 1.5 s` (timers are throttled to 1 Hz) and all drawing stops.
- Grid is 16 steps per 4/4 bar. `stepDur = 60/bpm/4`. Track start `t0 = ctx.currentTime + 0.06`.
- `stepTime(bar, step)`: `beat = step>>2`, `p = (step&3)/4`. Apply 8th swing `s8` (0–0.17 beat): `p' = p<0.5 ? p*(0.5+s8)/0.5 : 0.5+s8+(p−0.5)*(0.5−s8)/0.5`. Then apply 16th swing `s16` (0–0.25): odd steps add `s16*stepDur*0.5`. Time = `t0 + (bar*4 + beat + p')*60/bpm (+ s16 offset)`.
- Humanise (seeded by `(seed, bar, step, lane)`): timing ±`hz` ms and velocity ±`hv` per category.
- `barEvents(song, barIndex)` is a PURE function returning all note events of one bar. The live scheduler, seek, offline render and the event hash all call it. Never keep generator state between bars.
- Every scheduled kick, snare, lead-note, chord and section change is also pushed to `IM.visQueue` as `{t, type, vel, midi}`; the render loop pops events when `ctx.currentTime − outputLatency ≥ t`.
- Voices are created at schedule time and self-stop (`osc.stop(tEnd)`, disconnect in `onended`). Budget: at most 32 sounding voices, chords at most 4 notes, pads 2 oscillators per note. One shared 2 s white-noise buffer and one pink-noise buffer serve all noise voices (random start offset).
- Envelope helper: `gain 0 → linearRamp(peak, t+A) → setTargetAtTime(S·peak, t+A, D/3)`; release `setTargetAtTime(0, tOff, R/3)`, stop at `tOff + R·2`. Never ramp exponentially to 0.

### 2.5 Crossfade, pause, seek
- New active card: old track `fader → 0` with `setTargetAtTime(τ 0.18)`, scheduler detached at once, bus disconnected after 0.9 s. New track starts at bar 0, fader 0 → 1 over 0.30 s.
- Pause: `ctx.suspend()` / `resume()`.
- Seek (tap on waveform): 80 ms fade out, set `t0` so the chosen bar starts in 0.1 s, fade in. Works because `barEvents` is pure.
- Song end: autoplay ON → feed scrolls to next card; Loop-one → restart at the first verse.

---

## 3. Instrument recipes

Notation: A/D/S/R in seconds (S is a level 0–1). `f` = note frequency. "τ" = setTargetAtTime time constant. Sends are `rev` / `dly` gains. Bass instruments always carry an upper-harmonic layer so the line is audible on phone speakers.

### 3.1 Drums
| Instrument | Sources | Pitch / filter | Amp | Notes |
|---|---|---|---|---|
| Kick | sine + click (1 ms white noise, HP 2 kHz) | sweep `f0→f1` over `tp` (table below) | decay `dec` | optional tanh drive |
| Snare | body: triangle 220→170 Hz in 0.03; noise: white → HP 1.2 kHz → BP 3.5 kHz Q 0.6 | — | body D 0.11 gain 0.5; noise D 0.16 gain 0.8 | rev 0.15; ghost `o` = vel 0.3 |
| Snare rock | body 190 Hz, D 0.14; noise D 0.22 | — | — | rev 0.25 (room) |
| Snare gated (Synthwave) | noise D 0.28, hard gate to 0 at 0.22 s | — | — | rev 0.6, reverb send also gated at 0.25 s |
| Snare lofi | body 180 Hz; noise D 0.12, LP 4.5 kHz | — | — | 12 ms late |
| Snare trap | body 240 Hz; noise HP 2 kHz, D 0.13 | — | — | bright |
| Clap | white → BP 1.4 kHz Q 1.1 → HP 600 | — | 4 bursts at 0/10/21/33 ms (8 ms each) then tail D 0.14 | rev 0.3 |
| Closed hat | white → HP 7.5 kHz Q 0.8 | — | A 0.001 D 0.035 | Lo-fi adds LP 8 kHz |
| Open hat | white → HP 6.5 kHz → BP 9 kHz Q 0.7 | — | D 0.28 | choked (τ 0.01) by next closed hat |
| Rim | sine 1.7 kHz + triangle 480 Hz + noise BP 2.5 kHz Q 4 | — | D 0.02 (noise 0.012) | |
| Tom (hi/mid/lo) | sine 160/120/90 Hz → ×0.6 in 0.12 s + noise LP 1 kHz 30 ms | — | D 0.25 | rev 0.2 |
| Crash | white → HP 4 kHz → BP 7 kHz Q 0.5 | — | D 1.4, gain 0.35 | rev 0.4 |
| Ride | white → BP 6.5 kHz Q 2 + square 5.3 kHz at −20 dB | — | D 0.35 | |
| Shaker | white → BP 6 kHz Q 1.2 | — | A 0.012 D 0.045 | |
| Riser | white → BP Q 1.5 sweeping 400 → 6000 Hz over 1 or 2 bars | — | gain ramps 0 → 1 | rev 0.3 |
| Impact | soft kick + white LP 1.2 kHz D 1.2 | — | — | rev 0.6; plays on first beat of every track and every chorus |

Kick variants:
| Variant | f0 | f1 | tp | dec | click | drive | Used by |
|---|---|---|---|---|---|---|---|
| punch | 160 | 50 | 0.05 | 0.22 | 0.25 | 0 | Pop, Synthwave |
| house | 120 | 45 | 0.07 | 0.38 | 0.12 | 0.1 | Deep |
| hard | 200 | 52 | 0.04 | 0.26 | 0.40 | 0.6 | Gym |
| trap | 150 | 48 | 0.03 | 0.16 | 0.35 | 0.2 | Trap |
| acoustic | 130 | 58 | 0.035 | 0.18 | 0.5 + noise LP 900 Hz 25 ms | 0 | Rock, Band |
| dusty | 110 | 46 | 0.06 | 0.24 | 0.08, LP 2.5 kHz | 0.15 | Lo-fi |
| soft | 90 | 44 | 0.08 | 0.30 | 0 | 0 | Sad, Ambient, Desi fusion |

### 3.2 Phonk, bass
| Instrument | Sources | Pitch / FM | Filter | Amp (A/D/S/R) | Extras |
|---|---|---|---|---|---|
| Cowbell (phonk lead) | square `f` + square `f×1.481` | — | BP at clamp(`f×2.4`, 900, 3200) Q 3 | 0.001 / fast drop to 0.35 in 0.02 then D 0.28 / 0 / 0.05 | tanh drive k 2.5; range MIDI 71–86; rev 0.18, dly 0.12 |
| 808 | ONE persistent sine per track (mono legato) + triangle `2f` at 0.12 | pitch punch `f×2.2 → f` in 0.035; glide notes `frequency.setTargetAtTime(f, t, 0.03)` | → `drive808` WaveShaper `tanh(kx)`, k = 1 + drive×7 (Gym 0.75, Trap 0.45) → LP 4.5 kHz (Gym) / 2.2 kHz (Trap) | 0.004 / 0.9–1.6 / 0 / 0.06; Trap holds until next note | range MIDI 28–43 |
| Sub bass | sine `f` + triangle `2f` at 0.15 | — | LP 500 | 0.01 / 0.2 / 0.8 / 0.08 | via `duck` |
| Saw bass | 2 saws ±7 c (+ square −12 st at 0.3 for Synthwave) | — | 2 cascaded LP, cutoff 180 → 1400 → 300 Hz (τ 0.05), Q 4 | 0.004 / 0.18 / 0.55 / 0.06 | funk mode: Q 6, note length 0.4 step |
| Pick bass (Rock) | saw + square 0.5 | — | LP 1.6 kHz, drive 0.3 | 0.003 / 0.25 / 0.6 / 0.05 | |
| Walking upright | triangle `f` + sine `f` 0.6 + sine `2f` 0.2 + thump (noise LP 400, 12 ms, 0.25) | scoop `f×0.97 → f` in 0.03 | LP 900 → 350 Hz in 0.15 | 0.008 / 0.35 / 0.35 / 0.09; length 0.85 beat | range MIDI 31–52 |

### 3.3 Keys, pads, leads
| Instrument | Sources | Pitch / FM | Filter | Amp (A/D/S/R) | Extras |
|---|---|---|---|---|---|
| E-piano (FM) | carrier sine `f`; mod A ratio 1, index 1.6 → 0.3 (τ 0.35); mod B "tine" ratio 14, index 0.5 → 0 (τ 0.02) into a second carrier at gain 0.25 | velocity scales index | LP 5 kHz (Lo-fi 2.8 kHz) | 0.003 / 1.2 / 0.25 / 0.25 | auto-pan LFO 4.8 Hz depth 0.25; Lo-fi wow LFO 0.45 Hz ±9 c; rev 0.25 |
| Piano | triangle `f` + sine `2f` 0.35 (decays 0.6× as long) + saw `f` +3 c 0.18 + hammer (noise BP 2.5 kHz, 8 ms, 0.08) | — | LP (1800 + vel×3500) → 700 Hz, τ 0.25 | 0.003 / D 2.8 s at MIDI 48 falling linearly to 1.0 s at MIDI 84 / 0 / 0.18 | pan = (midi−66)/40; rev 0.28 (Sad 0.45) |
| Pad | 2 saws ±11 c per note (Pop/Synthwave: 3 saws −14/0/+14 c) | — | LP 900–2400 Hz by category, LFO 0.12 Hz ±300 Hz | 0.6 / 0.8 / 0.8 / 1.4 | max 4 notes; rev 0.5; via `duck` |
| Strings | 2 saws ±8 c + saw +12 st at 0.2 | vibrato 5.2 Hz ±6 c, onset 0.4 s | LP 2200 + HP 180 | 0.35 (Sad 0.7) / 0.5 / 0.85 / 0.9 | rev 0.45 |
| Pluck | saw + square 0.5 | — | LP 5000 → 500 Hz τ 0.05, Q 2 | 0.002 / 0.22 / 0 / 0.1 | dly 0.3, rev 0.2 |
| Bell | carrier sine `f`; mod ratio 3.5, index 2.2 → 0.2 τ 0.4; partial sine `f×2.76` at 0.2 | — | — | 0.002 / 1.8 / 0 / 0.5 | rev 0.5, dly 0.25 |
| Brass stab | 2 saws ±5 c per note, 3-note section (MIDI 58–77), summed → drive 0.2 | scoop −35 c → 0 in 0.05; optional fall −3 st over last 0.12 s | LP 400 → (2800 + vel×1500) in 0.04 → 1500; Q 1.2 | 0.02 / 0.12 / 0.75 / 0.09 | vibrato only on notes > 0.4 s; rev 0.2 |
| Brass lead | brass voice, mono | vibrato 5.5 Hz ±10 c after 0.25 s | cutoff peak 2400 | A 0.03 | dly 0.15 |
| Power-chord guitar | saws at root (MIDI 40–52), +7, +12; strum offset 6 ms; double-tracked into `gtrL` (pan −0.7) and `gtrR` (pan +0.7, +6 c, 11 ms late) | — | bus: HP 110 → WaveShaper asymmetric tanh k 22, oversample `'2x'` → LP 4200 Q 0.7 → peaking 850 Hz +3 dB | open `P`: 0.004 / 0.3 / 0.8 / 0.05. Palm mute `m`: pre-shaper LP 700 Hz, D 0.08, S 0 | rev 0.12 |
| Lead guitar | saw + square 0.4, mono → `gtrLead` (k 14, LP 3200, centre) | vibrato 5.8 Hz ±14 c after 0.18 s; 25 % of notes bend in from −2 st over 0.09 s | — | 0.005 / 0.2 / 0.8 / 0.08 | dly 0.25 |
| Square / chip lead | PeriodicWave pulse, duty 25 % (seed may pick 12.5 % or 50 %) | vibrato 6 Hz ±12 c after 0.15 s | none | 0.001 / 0.05 / 0.7 / 0.02 | no reverb |
| Chip arp | pulse 12.5 %, cycles chord tones (root-3rd-5th-octave) every half step (32nds) | — | none | gate | gain 0.5 |
| Chip triangle bass | triangle | — | none | gate, R 0.02 | |
| Chip noise drums | shared noise buffer at playbackRate: kick = triangle 180 → 40 Hz 0.06 s + noise rate 0.3 D 0.04; snare rate 1.0 D 0.09; hat rate 2.0 D 0.02 | — | none | — | |
| Synth arp | saw | pattern up / up-down / random over chord tones, 2 octaves, 16ths | LP 3500 → 600 τ 0.06 | 0.002 / 0.15 / 0 / 0.08 | dly 0.35 |
| Supersaw lead | 3 saws −12/0/+12 c | vibrato 5.5 Hz ±8 c after 0.2 s | LP 4500 | 0.01 / 0.2 / 0.7 / 0.15 | dly 0.3, rev 0.25 |

### 3.4 Desi
| Instrument | Sources | Pitch | Filter | Amp | Extras |
|---|---|---|---|---|---|
| Sitar pluck | PeriodicWave `sitarWave`: harmonics n = 1..28, amplitude `n^−0.55 × (1 + 0.6·sin(1.3n))` | meend: 35 % of notes start one scale step below and glide (`setTargetAtTime`, start +0.03, τ 0.05); notes ≥ 1 beat get andolan LFO 4.2 Hz ±20 c | 50 % dry + 50 % BP Q 2.5 sweeping 900 → 3200 Hz in 0.08 s then → 1400 (τ 0.5) | 0.002 / 1.4 / 0 / 0.2 | chikari: tonic +24 st, vel 0.35, D 0.25, on off-16ths while the melody rests (p 0.5); rev 0.4 |
| Tanpura drone | PeriodicWave `tanpuraWave` (n = 1..20, `n^−0.8`), one string every 2 beats in the order Pa, Sa', Sa', Sa (MIDI tonic+7−12, tonic, tonic, tonic−12) | — | BP Q 3 "bloom" 600 → 2400 → 800 Hz over 1.2 s | 0.05 / 2.5 / 0 / 0.5 | rev 0.5; ragas without Pa (none chosen here) would use Ma |
| Bansuri (B-melody) | sine `f` + sine `2f` 0.18 + breath (noise BP `2f` Q 6, 0.06) | grace slide from −1 scale step, 60 ms; vibrato 5 Hz ±12 c after 0.3 s | — | 0.09 / 0.2 / 0.85 / 0.2 | rev 0.45 |
| Dhol low (dagga) | sine 95 → 55 Hz in 0.09 + triangle `2×` 0.3 + noise LP 300, 15 ms | — | — | D 0.32 | triggers sidechain |
| Dhol high (tilli) | triangle 420 → 380 Hz + noise BP 1800 Hz Q 3 | — | — | D 0.07 | |
| Tabla `na` | sines at T, 2.0T, 3.01T (T = tonic in 400–560 Hz) + click | — | — | D 0.12 | |
| Tabla `tin` | same, open | — | — | D 0.35 | |
| Tabla `ge` (bayan) | sine 110 → 70 Hz, then bend 70 → 120 Hz over 0.15 on accents | — | — | D 0.30 | |
| Tabla `ke` | noise BP 900 Hz Q 2 | — | — | D 0.03 | |
| Manjira | sines 2.9 kHz + 4.3 kHz | — | — | D 0.5, gain 0.2 | on beats 1 and 3 in chorus |

`dha` = ge + na, `dhin` = ge + tin.

### 3.5 Texture loops
| Loop | Build | Play |
|---|---|---|
| Vinyl crackle | 4 s mono buffer written in JS at boot: pink noise at −38 dB + Poisson impulses (14 per s, 1–3 samples, random amplitude 0.05–0.4) | looped → BP 3 kHz Q 0.5 → track.dry |
| Rain | shared white-noise buffer, looped | → HP 500 → BP 2400 Q 0.4, gain LFO 0.2 Hz ±15 %; plus random droplet pings (sine 1.2–2.4 kHz, D 0.03, 3 per s) |
| Wind (Ambient) | pink-noise loop | → BP 500 Hz Q 1.2, centre LFO 0.07 Hz ±250 Hz |

---

## 4. Music generation

### 4.1 Seed and song object
Track id = `<cat>-<seed>` where seed is 6 base-36 chars, e.g. `gym-k3f9x2`. `rng = mulberry32(xmur3(id))`, forked into independent streams `harmony`, `rhythm`, `melody`, `arrange`, `title`, `visual`, `human` so tuning one area never reshuffles another.

`composeTrack(cat, seed) → Song` runs in < 15 ms and is called when a card is created (the card needs title, bpm, key):
```
Song { id, cat, seed, title, bpm, key:{rootPc, mode, label}, stepDur, s8, s16,
       sections:[{name, startBar, bars, mask, energy, prog, drumVar, fill}], totalBars, duration,
       prog:{verse, chorus}, motifs:{A,B,C,D}, inst:{…}, mix:{…}, palette, sceneId, line, energyProfile[22] }
```

### 4.2 Scales (semitone sets)
`ionian 0 2 4 5 7 9 11` · `aeolian 0 2 3 5 7 8 10` · `dorian 0 2 3 5 7 9 10` · `mixolydian 0 2 4 5 7 9 10` · `phrygian 0 1 3 5 7 8 10` · `lydian 0 2 4 6 7 9 11` · `harmMinor 0 2 3 5 7 8 11` · `minPent 0 3 5 7 10` · `majPent 0 2 4 7 9` · `blues 0 3 5 6 7 10`
Desi: `bhairav 0 1 4 5 7 8 11` · `yaman` = lydian · `kafi` = dorian · `khamaj` = mixolydian · `bhairavi` = phrygian.
Root pitch class: uniform random, then the octave is chosen so the bass root lands in the bass range.

### 4.3 Progression banks (0-based scale degrees, one chord per bar, 4-bar loops unless marked 8)
- Major: `[0,4,5,3]` `[0,5,3,4]` `[3,0,4,5]` `[5,3,0,4]` `[0,3,5,4]` `[0,2,3,4]` `[1,4,0,5]` `[0,5,1,4]` `[3,4,2,5]` `[0,0,3,4]`
- Minor: `[0,5,2,6]` `[0,6,5,6]` `[0,3,5,4]` `[5,6,0,0]` `[0,2,6,5]` `[0,5,3,4]` `[0,0,5,6]` `[0,3,6,2]` `[0,0,5,4]` `[0,1,0,6]` (last one phrygian only). In harmMinor, degree 4 is a major chord.
- Band (8): `[1,4,0,5,1,4,0,0]` (ii–V–I, 7ths) · `[0,0,3,0,4,3,0,4]` (minor/dominant blues, dom7) · `[0,0,3,0]` (funk vamp, dom9)
- Desi (drone-led): `[0,0,0,0]` `[0,0,3,0]` `[0,6,5,0]` `[0,1,0,0]` (bhairav/bhairavi) `[0,3,0,4]`
- Chorus uses a different entry from the same bank with p 0.5, else the verse progression.

### 4.4 Chords and ranges
- Build by stacking scale thirds: triad; +7th when `ext:7`; +9th when `ext:9` (drop the 5th). Rock uses root+5th+octave only.
- Chord voicing range MIDI 52–72; choose the inversion with the smallest total movement from the previous chord. Max 4 notes.
- Bass root MIDI 33–44 (808: 28–43; walking: 31–52). Melody MIDI 67–88 (cowbell 71–86; sitar 62–84; Sad piano lead 72–91).

### 4.5 Motif generator
- A motif is 2 bars = 32 steps of `{step, len, degree}` (absolute scale degrees).
- Rhythm: per category `density` (0.25–0.6), `grid` (8ths or 16ths), `sync` (probability of an off-grid 16th). Always a note on step 0; never more than 6 consecutive rests.
- Pitch: start on a chord tone; random walk in scale steps with weights −2:1, −1:4, 0:2, +1:4, +2:1, leap ±3/±4:1; clamp to ±7 degrees from the centre.
- Strong steps (0, 8, 16, 24) snap to the nearest chord tone of the chord sounding at that bar — re-snapped every time the motif is replayed over a new chord.
- Four motifs: A, B (B keeps A's rhythm with p 0.5 and inverts or shifts contour by +2 degrees; else new rhythm), C and D for the chorus (density +0.1, centre +3 to +5 degrees).
- 8-bar phrase = `A A' B A''` (verse) / `C C' D C''` (chorus). `'` = last 4 steps altered to land on a chord tone; `''` = ends on the tonic as a long note.

### 4.6 Arrangement
Sections are multiples of 8 bars. Pick the template whose length is closest to 150 s (`dur = bars × 240 / bpm`), result 120–190 s.

| Template | Sections (bars) |
|---|---|
| T40 | intro 4 · verse 8 · chorus 8 · break 4 · chorus 8 · outro 8 |
| T56 | intro 4 · verse 8 · chorus 8 · verse 8 · chorus 8 · break 8 · chorus 8 · outro 4 |
| T72 | intro 8 · verse 8 · chorus 8 · verse 8 · chorus 8 · break 8 · verse 8 · chorus 8 · outro 8 |
| T96 | intro 8 · verse 16 · chorus 16 · verse 8 · chorus 16 · break 8 · chorus 16 · outro 8 |

Layer masks (1 on, f filtered/soft at −6 dB, 0 off):
| Section | kick | snare | hats | perc | bass | chords | pad | lead | arp | texture | energy |
|---|---|---|---|---|---|---|---|---|---|---|---|
| intro | 0 | 0 | f | 0 | 0 | 1 | 1 | f (hook C) | 0 | 1 | 0.35 |
| verse | 1 | 1 | 1 | 0 | 1 | 1 | f | 1 (A/B) | 0 | 1 | 0.6 |
| verse 2+ | 1 | 1 | 1 | 1 | 1 | 1 | f | 1 | f | 1 | 0.7 |
| chorus | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 (C/D) | 1 | 1 | 1.0 |
| last chorus | same as chorus, lead doubled +12 st at −8 dB, crash every 4 bars, +1 dB | | | | | | | | | | 1.0 |
| break | 0 | 0 | f | 0 | 0 | f | 1 | f (A fragment) | 1 | 1 | 0.3 |
| outro | first half | first half | 1 | 0 | 1 | 1 | 1 | f | 0 | 1 | 0.5 → 0 |

- The intro already plays the chorus hook (filtered), and bar 0 beat 1 always has an Impact + chord, so a swiped-to track is musical within one second.
- Bar before every chorus: category drum fill, kick dropped on the last 2 steps, Riser across the bar (2 bars after a break), Crash + Impact on the chorus downbeat.
- Outro: master track fader ramps to 0 over the last 2 bars.
- `energy` scales velocities (×0.75–1.0) and `track.tone`.
- `energyProfile[22]`: per-bar energy averaged into 22 buckets with ±15 % seeded jitter — drives the waveform bars in the player.

---

## 5. Categories

Pattern notation, 16 chars = 16 steps: `X` accent (1.0), `x` hit (0.8), `o` ghost (0.4), `.` rest, `r` two 32nds, `t` 16th-triplet roll.
Bass notation: `R` root, `F` fifth, `O` octave up, `T` third, `S` seventh, `A` approach note (scale step below next bar's root; chromatic for Band), lowercase = same pitch reached by a 90 ms glide, `-` tie, `.` rest, `W` = walking algorithm (beat 1 root, 2 scale/chord tone, 3 fifth or third, 4 approach).
Chord rhythm: `X` strike, `-` hold, `.` silence. Guitar: `P` open power chord, `m` palm mute.

### 5.1 GYM (phonk)
- bpm 125–150 · modes phrygian, aeolian, harmMinor · swing 0 · humanise 0 · reverb room · kick hard · duck 0.5
- Instruments: kick, clap, closed/open hat, cowbell lead (motif density 0.55, 8th grid, sync 0.35), 808 (drive 0.75), dark pad (LP 900), riser. Chords: pad only, whole bar.
- Drums A (chorus): K `X...X...X...X...` CL `....X.......X...` CH `xoxoxoxoxoxoxoxo` OH `..X...X...X...X.`
- Drums B (verse): K `X..x..X...x.X...` CL `....X.......X...` CH `xxxxxxxxxxxxxxrx` OH `..........X.....`
- Drums C (verse 2): K `X.....X.X.....X.` CL `....X.......X.x.` CH `x.xxx.xxx.xxx.xx` OH `......X.......X.`
- 808: A `R-.R-.R-..R-o-..` · B `R-----R---R-o---` · C `R--R--R-..F-r---`
- Fill: clap 16ths crescendo on steps 8–15, hats out. Intro: cowbell hook alone, LP 1.2 kHz.
- Titles: adj `Iron, Savage, Midnight, Relentless, Brutal, Cold, Feral, Heavy, Ruthless, Blackout` × noun `Protocol, Rep, Drift, Engine, Pressure, Grind, Vein, Furnace, Hunter, Overdrive`
- Palette: `#050505 #1A0000 #FF1A1A #FFFFFF #FF6A00`

### 5.2 POP
- bpm 96–124 · ionian (70 %), aeolian · swing 0 · humanise 4 ms · hall · kick punch · duck 0.35 · ext 7 on vi/ii only
- Instruments: kick, snare + clap layered, hats, shaker (chorus), saw bass, piano or e-piano chords (seed), pad, pluck lead (density 0.45), supersaw lead in chorus, bell double, synth arp in chorus.
- A: K `X...X...X...X...` S `....X.......X...` CH `x.x.x.x.x.x.x.x.` OH `..............x.`
- B: K `X.....X.X..x....` S `....X.......X...` CH `x.x.x.x.x.x.x.xx`
- C: K `X...X...X...X...` RIM `...x..x....x..x.` CL `....X.......X...` CH `..x...x...x...x.`
- D (break exit, half-time): K `X.........x.....` S `........X.......` CH `x...x...x...x...`
- Verse B, verse 2 C, chorus A.
- Bass: A `R-..R-.R..R-R-..` · B `R.R.R.R.R.R.R.O.` · C `R--R--R-R--R--F-`
- Chords: verse `X..X..X...X.X...` · chorus `X---------------` + arp · alt `X.....X...X.....`
- Fill: snare 8ths → 16ths, tom on last 2 steps.
- Titles: `Golden, Sugar, Electric, Neon, Summer, Velvet, Bright, Wild, Sweet, Glitter` × `Heartbeat, Daydream, Weekend, Skyline, Bubble, Echo, Postcard, Confetti, Sunrise, Crush`
- Palette: `#1B0B3A #3A0CA3 #FF4D9D #FFD23F #4CC9F0`

### 5.3 ROCK
- bpm 110–165 · aeolian, dorian, mixolydian (lead adds minPent) · swing 0 · humanise 8 ms / vel ±12 % · room · kick acoustic · duck 0
- Instruments: acoustic kick, rock snare, hats (verse) / ride or open hats (chorus), toms, crash, pick bass, power-chord guitars L+R, lead guitar (density 0.4, long notes, bends). No pad.
- A: K `X.....x.X.x.....` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- B: K `X.x...x.X.x...x.` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- C (half-time): K `X.........x.X...` S `........X.......` RIDE `x...x...x...x...`
- D (fast): K `X.X...X.X.X...X.` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- Verse A, chorus B (D if bpm < 130), break C.
- Guitar: verse `P.m.m.m.P.m.m.m.` · chorus `P--P--P-P--P--P-` or `P-------P---P---` · break `P---------------`
- Bass: verse `R.R.R.R.R.R.R.R.` · chorus `R-R-R-R-R-R-F-A-`
- Fill: toms hi-hi-mid-mid-lo-lo-lo + snare flam on the last 8 steps, crash.
- Titles: `Broken, Burning, Electric, Rusted, Loud, Midnight, Reckless, Hollow, Wired, Thunder` × `Highway, Riot, Anthem, Wire, Avalanche, Engine, Bones, Static, Horizon, Machine`
- Palette: `#0B0B0D #2A0A0A #FF3B1F #F5E6C8 #FFB000`

### 5.4 BAND (funk / swing jazz)
Sub-style by seed: `funk` (60 %) bpm 96–116, s16 0.12, mixolydian or dorian, ext 9 · `swing` (40 %) bpm 126–168, s8 0.15 (triplet feel), ionian or dorian, ext 7. Melody adds blues notes. Humanise 10 ms. Room. Kick acoustic at −3 dB. Duck 0.
- Instruments: jazz kit, saw bass in funk mode (funk) or walking upright (swing), e-piano comp, brass stabs (3 voices), brass lead (density 0.4).
- Funk A: K `X..x..x...x.X...` S `....X..o.o..X..o` H `x.xxx.xxx.xxx.xx`
- Funk B: K `X..x......X..x..` S `....X.o...o.X...` H `xxxxxxxxxxxxxx.x` OH `..............x.`
- Swing C: RIDE `x...x.x.x...x.x.` HATFOOT `....x.......x...` K `o...o...o...o...` S `......o......o..`
- Swing D: RIDE `x...x.x.x...x.x.` HATFOOT `....x.......x...` K `X.........x.....` S `..........o...o.`
- Bass: funk `R..R.oR...R.F.A.` or `R.R..R.S..R..F.A` · swing `W...W...W...W...`
- Brass stabs (chorus, answering the lead): `..X.....X..x....` · `X..X......X.....` · `......X.X.......`
- E-piano comp: funk `..X..X....X..X..` · swing `X.....X.........`
- Fill: snare triplet roll + brass fall on the last beat.
- Titles: `Brass, Golden, Smoky, Midnight, Velvet, Swingin', Uptown, Lucky, Honey, Late` × `Parade, Avenue, Strut, Session, Boulevard, Shuffle, Lounge, Stomp, Encore, Groove`
- Palette: `#140A04 #3B1D0A #F2B544 #E4572E #FFF1D0`

### 5.5 DEEP (deep house)
- bpm 118–124 · dorian, aeolian · s16 0.10 · humanise 3 ms · hall · kick house · duck 0.6 · ext 9
- Instruments: kick, clap, open hat off-beat, closed hat, shaker, rim, sub bass (plucky: D 0.18, S 0.3), e-piano stabs (dly 0.4), pad (LP 1400), bell/pluck lead (density 0.25).
- A: K `X...X...X...X...` CL `....X.......X...` OH `..X...X...X...X.` SH `oxoxoxoxoxoxoxox`
- B: K `X...X...X...X...` CL `....X.......X.o.` OH `..X...X...X...X.` RIM `..x..x....x..x..` CH `x.x.x.xxx.x.x.xx`
- C: K `X...X...X...X.x.` CL `....X.......X...` OH `..X...X...X...X.` SH `oxoxoxoxoxoxoxox`
- Verse A, chorus B, last chorus C.
- Bass: A `..R...R...R..R..` · B `R..R..R...R.F...` · C `R-.R-.R-.O..R-..`
- Chords: `..X..X....X..X..` · `X.....X...X.....` · break `X---------------`
- Fill: kick out for the whole bar, open-hat 16ths, riser.
- Titles: `Deep, Blue, Liquid, Slow, Hidden, Late, Warm, Under, Quiet, Distant` × `Current, Harbor, Motion, Tide, Room, Pulse, Signal, Lagoon, Afterhour, Depth`
- Palette: `#020B14 #06283D #1FB6FF #7AE7C7 #C0FDFF`

### 5.6 SAD
- bpm 56–76 · aeolian, harmMinor, dorian · swing 0 · humanise 15 ms / vel ±15 % · hall · kick soft · duck 0 · quarter delay
- Instruments: piano left hand (broken chords) + piano lead (density 0.28, long notes), strings pad (enters verse 2), sub bass whole notes (chorus), bell double (last chorus), rain loop, very light drums in chorus only.
- Drums A: none. B (chorus): K `X.........x.....` RIM `........x.......` C (last chorus): K `X.......x.......` HAT `..o...o...o...o.`
- Piano left hand (digits = chord tone: 1 root, 5 fifth, 8 octave, 3 tenth): `1.5.8.5.3.5.8.5.` · `1...5...8...5...` · `1.5.8.3.8.5.8.3.`
- Fill: none; ritardando feel = last 2 beats before the chorus are left empty except strings swell.
- Titles: `Empty, Fading, Last, Quiet, Hollow, Winter, Paper, Lost, Pale, Unsent` × `Letter, Room, Goodbye, Station, Window, Promise, Rain, Photograph, Winter, Echo`
- Palette: `#070A12 #16213E #5C7AEA #A9B8D9 #E8ECF5`

### 5.7 LO-FI
- bpm 68–88 · dorian, aeolian, ionian · s16 0.20 · humanise 10 ms, snare 12 ms late · room · kick dusty · duck 0.25 · ext 9 · `track.tone` 7.5 kHz · quarter delay
- Instruments: dusty kick, lofi snare or rim, hats, e-piano (wow), sub bass, soft pluck or bell lead (density 0.3), vinyl crackle.
- A: K `X......x..X.....` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- B: K `X..x......X..x..` S `....X.......X..o` H `x.x.x.x.x.x.x.xx`
- C: K `X.....x..x......` RIM `....X.......X...` H `x.xxx.x.x.xxx.x.`
- Bass: `R-----..R-..F-..` · `R--.R-....R-A-..`
- Chords: `X-------X-------` · `X-----X---------`
- Fill: drums drop out for the bar, tape-stop feel = `track.tone` to 600 Hz and back.
- Titles: `Sleepy, Dusty, Rainy, Late, Soft, Warm, Faded, Lazy, Cozy, Slow` × `Coffee, Window, Notebook, Cassette, Sunday, Blanket, Bus Stop, Balcony, Polaroid, Tea`
- Palette: `#1A1423 #3D314A #F4A261 #E9C46A #B8A1D9`

### 5.8 SYNTHWAVE
- bpm 84–118 · aeolian, dorian, ionian · swing 0 · humanise 0 · hall · kick punch · duck 0.4
- Instruments: kick, gated snare, hats, toms, saw bass (+ sub-octave square), 3-saw pad (LP 2400), synth arp, supersaw lead (density 0.4), bell.
- A: K `X...X...X...X...` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- B: K `X.......X.x.....` S `....X.......X...` H `xxxxxxxxxxxxxxxx`
- C: K `X.....X.X.......` S `....X.......X...` H `..x...x...x...x.`
- Bass: `RRRRRRRRRRRRRRRR` · `R.R.R.R.R.R.R.R.` · `R.O.R.O.R.O.R.O.`
- Chords: pad `X---------------`; arp 16ths from verse 2.
- Fill: tom run hi → lo in 16ths on the last 8 steps, gated snare flam.
- Titles: `Neon, Chrome, Midnight, Turbo, Laser, Violet, Retro, Electric, Night, Crystal` × `Highway, Horizon, Arcade, Runner, Sunset, Mirage, Cassette, Overpass, Skyline, Voyage`
- Palette: `#0D0221 #2D0B5A #FF2A6D #05D9E8 #F9C80E`

### 5.9 AMBIENT
- bpm 50–70 (nominal) · lydian, ionian, dorian; melody majPent · no swing · humanise 25 ms · hall (rev sends +0.2) · duck 0 · quarter delay
- Instruments: two pad layers (one −12 st), strings swell, bell lead (per beat p 0.25, never two in one beat), sub drone on the root, wind loop, optional pulse. Each chord lasts 2 bars.
- Drums A: none. B (chorus): K `o.......o.......` C: SH `....o.......o...`
- No fills, no impacts after bar 0. Chorus = denser bells + strings + pulse.
- Titles: `Still, Floating, Endless, Soft, Open, Weightless, Silver, Slow, Distant, Quiet` × `Horizon, Orbit, Meadow, Drift, Aurora, Tide, Canopy, Glacier, Dawn, Mist`
- Palette: `#02111B #0B3142 #5BC0BE #9EE493 #E0FBFC`

### 5.10 DESI
- bpm 84–112 · bhairav, yaman, kafi, khamaj, bhairavi · s16 0.22 · humanise 8 ms · hall · kick soft (fusion only) · duck 0.2
- Instruments: dhol low/high, tabla, tanpura drone (always on), sitar lead (density 0.45, meend), bansuri as the B/D motif voice, manjira, clap, sub bass following dhol low in chorus, soft pad (LP 1000).
- A (bhangra chaal, chorus): DL `X.........X.X...` DH `X.xoX.xoX.x.X.xo`
- B (keherwa, verse): GE `X.x.........X...` NA `X...x...x.....x.` KE `......x...x.....` TIN `............X...`
- C (fusion, last chorus): K `X.....X...X.....` DH `x.xxx.xxx.xxx.xx` CL `....X.......X...`
- D (fast tabla, verse 2): NA `x.xxx.xxx.xxx.xx` GE `X...x..xX...x...`
- Bass (chorus): `R.........R.F...`
- Fill = tihai on dhol high + tabla na: `xxX..xxX..xxX...` landing on the chorus downbeat.
- Intro: tanpura + free sitar alap phrase (motif C at half speed).
- Titles: `Kesari, Rangeen, Sunehri, Monsoon, Midnight, Royal, Mast, Desert, Jasmine, Festival` × `Raga, Baraat, Rang, Dhun, Bazaar, Mela, Safar, Taal, Mehfil, Sawari`
- Palette: `#1A0514 #5A0F2E #FF9933 #E4007C #FFD700`
- Key label shown as e.g. `Sa = D · Bhairav`.

### 5.11 TRAP
- bpm 130–160 (half-time feel) · aeolian, phrygian, harmMinor · swing 0 · humanise 0 · hall · kick trap · duck 0.45
- Instruments: trap kick, trap snare + clap, hats with rolls, open hat, rim, 808 (drive 0.45, long), bell or piano dark melody (density 0.3), dark pad/strings.
- A: K `X.....x...X.....` S `........X.......` H `x.x.x.x.x.xrx.x.` OH `..............x.`
- B: K `X..x......x..x..` S `........X.......` H `x.x.xtx.x.x.x.rr`
- C: K `X.........X.x...` S `........X.....o.` H `xxx.x.xxx.x.xrx.`
- D: K `X.x.....x.X.....` S `........X.......` H `x.x.x.x.t.x.x.x.`
- 808: A `R-----R---R---o-` · B `R--R------F--r--` · C `R---------R-o---` · D `R-R-....R-s-----`
- Chords: `X---------------` (bell/piano arpeggiates the chord tones on 8ths at −6 dB).
- Fill: hat roll accelerating 16ths → 32nds, snare on steps 12 and 14, 808 glide down an octave.
- Titles: `Cold, Dark, Silent, Frozen, Phantom, Midnight, Heavy, Lone, Black, Venom` × `Throne, Mirror, Winter, Shadow, Vault, Crown, District, Signal, Alley, Night`
- Palette: `#000000 #12001F #B5179E #F72585 #E0E0E0`

### 5.12 CHIP (chiptune / game)
- bpm 120–170 · ionian, aeolian, dorian, mixolydian · swing 0 · humanise 0 · no reverb, dly 0.2 on lead only · duck 0
- Strict 4 channels: pulse 1 (lead, density 0.55, 16th grid), pulse 2 (harmony a third below in chorus, else chip arp), triangle bass, noise drums.
- A: K `X...X...X...X...` S `....X.......X...` H `x.x.x.x.x.x.x.x.`
- B: K `X..x..x.X..x..x.` S `....X.......X.xx` H `xxxxxxxxxxxxxxxx`
- C: K `X.x...x.X.x...x.` S `....X..x....X...` H `..x...x...x...x.`
- Bass: `R.O.R.O.R.O.R.O.` · `R..R..R.R..R..F.` · `RRO.RRO.RRO.FFO.`
- Fill: noise snare 16ths + pulse 1 rising scale run over the last 8 steps.
- Titles: `Pixel, Turbo, Bonus, Mega, Tiny, Hyper, Lucky, Secret, Final, Glitch` × `Quest, Level, Castle, Dash, Kingdom, Cartridge, Dungeon, Sprint, Voyage, Boss`
- Palette: `#0F0F23 #24245C #3FA9F5 #3DDC84 #FFE14D`

### 5.13 Mix levels (dB into the track bus)
| Cat | kick | snare/clap | hats | perc | bass | chords | pad | lead | arp | texture |
|---|---|---|---|---|---|---|---|---|---|---|
| Gym | −5 | −8 | −15 | −14 | −5 (808) | — | −20 | −7 | — | −16 |
| Pop | −6 | −9 | −16 | −16 | −9 | −12 | −17 | −10 | −15 | — |
| Rock | −6 | −7 | −14 | −13 | −9 | −9 per side (gtr) | — | −9 | — | — |
| Band | −9 | −10 | −13 | −15 | −8 | −12 | — | −8 stabs / −9 lead | — | — |
| Deep | −5 | −10 | −15 | −17 | −8 | −12 | −18 | −13 | — | — |
| Sad | −14 | −18 | −22 | — | −13 | −7 (piano LH) | −13 (strings) | −8 | −15 (bell) | −24 |
| Lo-fi | −8 | −11 | −17 | — | −9 | −10 | −19 | −12 | — | −26 |
| Synthwave | −6 | −7 | −15 | −11 | −8 | — | −13 | −10 | −14 | — |
| Ambient | −18 | — | −24 | — | −14 | — | −9 | −12 | — | −24 |
| Desi | −6 (dhol lo) | −9 (dhol hi) | −9 (tabla) | −15 | −11 | — | −13 tanpura / −20 pad | −7 | — | — |
| Trap | −7 | −8 | −14 | −16 | −4 (808) | −14 | −18 | −10 | — | — |
| Chip | −8 | −10 | −17 | — | −8 | −13 | — | −9 | −14 | — |

Tune these with `__renderTest` until the section 9 loudness targets pass; the table is the starting point, the targets are the contract.

### 5.14 Category → scenes (weights, sum 100)
Sigma share: Gym 72 %, Trap 70 %, Deep 45 %, Sad 45 %.
| Cat | Scenes |
|---|---|
| Gym | wolf 18, rooftop 16, eyes 16, king 12, walker 10, tunnel 10, radial 8, racer 6, galaxy 4 |
| Trap | eyes 18, walker 18, rooftop 14, king 12, wolf 8, tunnel 8, blobs 8, radial 8, flow 6 |
| Deep | walker 16, rooftop 12, king 9, eyes 8, blobs 15, flow 12, tunnel 10, galaxy 10, ridges 8 |
| Sad | rainpiano 25, rooftop 16, walker 14, wolf 8, king 7, flow 10, galaxy 8, aurora 6, ridges 6 |
| Pop | blobs 18, kaleido 16, galaxy 14, radial 14, flow 10, bricks 10, runner 8, stage 6, king 4 |
| Rock | stage 28, radial 14, tunnel 12, racer 12, blaster 10, wolf 10, ridges 8, rooftop 6 |
| Band | stage 40, kaleido 14, radial 12, blobs 12, bricks 8, galaxy 8, king 6 |
| Lo-fi | lofiroom 40, flow 12, ridges 10, galaxy 10, runner 10, walker 10, blobs 8 |
| Synthwave | gridsun 34, racer 24, tunnel 12, ridges 10, blaster 8, galaxy 6, walker 6 |
| Ambient | aurora 30, galaxy 20, flow 18, blobs 14, ridges 10, mandala 4, wolf 4 |
| Desi | mandala 40, kaleido 16, galaxy 10, flow 10, radial 10, stage 8, king 6 |
| Chip | runner 28, blaster 24, bricks 20, racer 14, tunnel 8, kaleido 6 |

Pick with the `visual` RNG stream; re-pick once if it equals the previous card's scene.

---

## 6. Visuals

The scene canvas is the track's "album art": a rounded-square panel in the player (section 7). It can be expanded to a full-card immersive view. Scenes therefore must lay out for any aspect from 1:1 to 9:19.

### 6.1 Scene contract
```
Scene = { id, init(w, h, rng, pal, song) → state, draw(ctx, state, f), resize?(state, w, h) }
f = { t, dt, w, h, u:min(w,h), bass, mid, high, level,        // 0..1 smoothed
      kick, snare,                                            // 0..1 envelopes, set to 1 on the event, decay τ 0.12
      beat, beatPhase, bar, section, energy, spectrum:Uint8Array(64), wave:Uint8Array(256),
      events:[{type, vel, midi}], playing, lowTier }
```
- Bands from the analyser (bin ≈ 43–47 Hz): bass = bins 1–5, mid = 6–46, high = 47–255; each normalised by a running max (decay 0.995/frame), then smoothed attack 0.5 / release 0.12.
- Kick/snare/note events come from `IM.visQueue` (exact scheduled times), not from audio analysis.
- Before audio starts and for neighbour-card posters, `f` is synthesised (sine pulses at 100 bpm) so nothing is ever blank.
- Canvas rules: no `shadowBlur`, no `ctx.filter`, no per-frame `getImageData`. Glows are pre-rendered radial sprites (`IM.sprite(color, radius)` cache). Gradients are created in `init`/`resize` only. `'lighter'` compositing only where listed.
- DPR cap 2.0 in the art panel, 1.5 in immersive view. Target 60 fps; if the 30-frame average exceeds 22 ms, set `lowTier` (particle counts × 0.6, draw every other frame).
- Only the active card animates. Previous and next cards hold one static poster frame. Cards further away have their canvas removed (`width = 0`, node dropped, state freed).
- Sigma scenes ignore the category palette and use `#000000 #0E0E0E #E10600 #FFFFFF #8A0000`.
- Every scene ends with: shared overlay particles → film grain (4 pre-rendered 128 px noise tiles, cycled per frame, alpha 0.07; sigma 0.12) → vignette sprite.

### 6.2 Abstract and particle scenes
| id | Draws | Reacts | Counts |
|---|---|---|---|
| `galaxy` | 3-arm log-spiral star field rotating round a glowing core, depth by size/alpha | bass → core radius + arm twist; mid → rotation speed; high → 8 % of stars flash white; kick → shock ring + 20 stars thrown outward | 900 stars |
| `flow` | particles advected through a value-noise vector field, trails by translucent fill (alpha 0.06), colour by heading | bass → speed ×(1+2b); mid → field scale drift; high → line width; kick → field phase jump; section change → reseed field | 1,400 |
| `kaleido` | one wedge of 24 shapes (petals, arcs, triangles) drawn to an offscreen canvas, stamped 10–14 times with mirroring | bass → scale pulse; mid → inner rotation; high → sparkle dots; kick → new shape + ring; each beat → eased rotation step | 24 shapes, 60 sparkles |
| `blobs` | 9 large soft gradient sprites on Lissajous paths, `'lighter'`, plus 3 dark counter-blobs — lava-lamp look | bass → radius ×(1+0.35b); mid → drift speed; high → rising bubbles; kick → squash-stretch + ripple ring | 12 blobs, 40 bubbles |
| `radial` | 64 spectrum bars round a circle (32 bins mirrored), inner ring = live waveform line, centre disc with a pulsing ∞ path | bass → disc radius; kick → expanding ring (max 6) + bars flash accent; high → sparks leaving bar tips | 64 bars, 60 sparks |
| `tunnel` | 26 concentric polygons (3–8 sides by seed) flying toward the viewer with per-ring twist, star streaks | bass → zoom speed; mid → twist; high → stroke shimmer; kick → nearest ring fills (alpha 0.25) + speed spike; chorus → per-ring colour cycling | 26 rings, 80 streaks |
| `ridges` | 28 stacked ridge lines from a spectrum history buffer (one row per 16th), each filled to hide the ones behind, scrolling up | bass → amplitude; kick → newest line in accent; high → jitter | 28 lines × 64 pts, 50 motes |

### 6.3 Game scenes (original art; no existing game's characters, sprites or layouts)
Pixel scenes render to a low-res buffer (short side 120 px) and upscale with `imageSmoothingEnabled = false`. Sprites are string arrays in the source. HUD text uses a hand-defined 3×5 pixel digit/letter font.
| id | Draws | Reacts | Counts |
|---|---|---|---|
| `runner` | Side-scroller: 4 parallax layers (sky + pixel sun, far mountains, tree hills, tiled ground), original hero "Bit" (10×12 px robot kid with a scarf, 4-frame run + jump), spinning coins, crates and spikes, floating platforms, 8×6 slime enemies, `SCORE` HUD | hero jumps on kicks when an obstacle is near (every kick in chorus); bass → scroll speed; high → coin sparkle; snare → stars twinkle; chorus → sunset palette + speed lines | 60 pixel particles |
| `blaster` | Vertical arcade shooter: 3-layer starfield, original delta-wing ship auto-strafing and firing on every 8th, enemy drones in 3 geometric types (diamond, tripod, ring) flying seeded curves, pixel explosions, score/lives HUD | kick → one enemy explodes + flash; bass → star speed; high → twin shot; chorus → boss (hex core with rotating shield segments, HP bar drains to section end) | 120 stars, ≤ 40 bullets, ≤ 14 enemies, ≤ 150 particles |
| `racer` | Pseudo-3D neon road (60 projected segments, seeded curves), rumble strips, skyline + sun/moon at the horizon, roadside neon pylons, light arches and abstract billboards, original wedge car from behind with tail-lights, box traffic to overtake, `KM/H` HUD | bass → speed; mid → curve strength; kick → tail-light flare + arch flash; high → speed lines; chorus → nitro flames + wider FOV | 60 segments, 70 streaks |
| `bricks` | Self-playing brick breaker: 8×10 rounded bricks coloured by palette row, paddle AI with slight lag, ball with trail, shard bursts | ball speed from bpm; kick → all bricks pop to 1.08×; bass → brick glow; high → trail length; chorus → 3 balls; cleared → new seeded layout (checker, diamond, ∞) | ≤ 24 trail dots, ≤ 160 shards |

### 6.4 Sigma scenes (black / red / white, heavy grain, one-liner text)
| id | Draws | Reacts | Counts |
|---|---|---|---|
| `rooftop` | 3 layers of skyline silhouettes with sparse lit windows, foreground ledge with antenna and water tank, hooded figure at the edge (back three-quarter view, long coat flapping), slanted rain, ledge splashes, red beacons, fog banks | bass → coat flap + window glow; kick → rain gust; high → rain brightness; mid → fog drift; chorus downbeats → lightning (sky flash 0.22 + bolt, max 1 per 2 s) | 220 rain, 30 splashes, 3 fog sprites |
| `wolf` | Huge red moon (radius 0.34u) with crater blotches and halo, cliff with a howling wolf silhouette (bezier path, head raised), pine line, cloud bands crossing the moon, rising embers, stars | bass → moon scale + halo; kick → halo ring; mid → cloud speed; high → ember sparkle; chorus → breath mist puff; last chorus → second distant wolf | 70 embers, 40 stars |
| `king` | Checkerboard floor in perspective, giant chess king silhouette (mirrored lathe profile, cross on top) with red rim light, 3–5 toppled pawns, spotlight cone with dust, low smoke; slow push-in over the track | kick → rim-light pulse + brightness ripple across the squares; bass → spotlight intensity; high → dust sparkle; chorus → crown glow + red light sweep; break → rim light only | 80 dust, 6 smoke sprites |
| `walker` | One-point-perspective wet street, buildings with abstract neon bars (no text, no logos), lamp posts scrolling past, hooded figure walking away (procedural walk cycle, one step per beat), long shadow and reflection, rain and ground ripples, occasional car-light streak | kick → neon flicker + footstep ripple; bass → reflection strength; mid → fog; high → rain sparkle | 160 rain, 40 ripples |
| `eyes` | Close-up hooded head-and-shoulders silhouette, void face, two almond glowing eyes with glow sprites, breath vapour, smoke wisps, red radial backdrop with vertical light slats, falling ash | eye brightness = 0.5 + 0.5·bass; kick → flare cross; blink (120 ms) at a bar line every 2–5 bars; break → eyes narrow; chorus → slats pulse (≤ 3 Hz) + 3 px red/white edge split | 60 ash, 10 wisps |

One-liner rules: the song stores one line (`title` RNG stream). In sigma scenes it fades in word by word 6 s after the track starts and at every chorus start, holds 5 s, fades out. Rubik 700, uppercase, size 0.085·w, letter-spacing 0.02em, white with the last word in red, upper third, max 3 lines, 1 px red offset copy on kicks. Non-sigma scenes in Gym/Trap/Deep/Sad show the line with p 0.35.

The 24 original lines:
1. Silence is the loudest flex.
2. Built in the dark. Seen in the light.
3. Nobody is coming. Good.
4. Discipline is a debt you pay to your future.
5. A wolf doesn't check the weather before the hunt.
6. Work until your excuses go quiet.
7. Alone is not the same as lonely.
8. The grind doesn't clap. Do it anyway.
9. Lose sleep, not focus.
10. Move in silence. Arrive in thunder.
11. Your comfort zone is a slow cage.
12. Be the storm they forecast wrong.
13. Kings are made in empty rooms.
14. Pain is the rent for power.
15. Don't explain. Outgrow.
16. Scars are receipts. Keep them.
17. One more rep. One less doubt.
18. The moon doesn't argue with the dark.
19. Hungry stays dangerous.
20. Small circle. Big vision.
21. They sleep. You sharpen.
22. Cold mind. Steady hands.
23. Results talk. Everything else whispers.
24. Earn the quiet.

### 6.5 Genre scenes
| id | Draws | Reacts | Counts |
|---|---|---|---|
| `lofiroom` | Night room: big window (skyline, moon, rain on glass), desk lamp with warm cone, plant, bookshelf, original cat silhouette on the sill with swaying tail, mug steam, record player with spinning vinyl (speed from bpm), fairy lights | bass → lamp glow; kick → desk speaker cone + lights blink; high → rain intensity; beat → tail sway | 60 streaks, 12 sliding drops, 12 steam puffs, 40 motes, 10 bulbs |
| `gridsun` | Striped retro sun with scrolling gaps, perspective grid floor scrolling at bpm, two wireframe mountain layers, stars, horizon glow | bass → sun scale + grid brightness; kick → pulse wave down the grid + horizon flash; mid → mountain ridge heights follow the spectrum; high → twinkle + shooting stars; chorus → 8 laser beams fanning from the horizon | 100 stars |
| `mandala` | Rangoli mandala: 6 counter-rotating rings × 16-fold symmetry (petals, dots, teardrops, seeded), centre lotus, 8 diya flames along the bottom arc, jali arch silhouette on top, falling marigold petals | bass → lotus opens; dhol low → outer ring pops; dhol high / tabla → inner rings pop; high → flame flicker; chorus kicks → gulal colour puffs | 60 petals, 30 puff particles |
| `rainpiano` | Dark hall, grand piano silhouette (lid up) under one cold spotlight, tall window with rain, floor reflection, 88-key strip along the bottom | every lead/chord note-on lights its key and sends a light ring up from the piano; strings level → fog; kick → puddle ripple | 180 rain, 50 motes |
| `stage` | Concert stage: 6 additive spotlight cones sweeping on the beat, truss, haze, band silhouettes — drum riser + amp stacks (Rock) or 3 horn players (Band) — crowd heads and raised hands, phone lights | kick → 4 blinders flash + crowd jump; snare → cone colour change; bass → haze glow; brass-stab events → horn bells flash; chorus → confetti/sparks | 40 heads, 8 phone lights, 80 confetti |
| `aurora` | 4 aurora curtains (90 vertical gradient strips each on sine-warped ribbons, `'lighter'`), slowly rotating star sky, two mountain layers, rippled lake reflection in the lower 30 % | bass → curtain height/brightness; mid → wave speed; high → twinkle; bell notes → shooting star; no flash, no shake | 200 stars, 30 fireflies |

Total: 22 scenes (7 abstract, 4 game, 5 sigma, 6 genre).

### 6.6 Shared overlay particles (one pooled layer, drawn on top of every scene)
| Cat | Particle | Idle count | Chorus kick burst |
|---|---|---|---|
| Gym | red embers rising | 50 | 16 |
| Trap | ash + magenta embers | 45 | 12 |
| Pop | confetti rectangles | 40 | 24 |
| Rock | orange sparks, gravity | 30 | 24 |
| Band | gold music-note shapes (paths, not font glyphs) | 30 | 12 |
| Deep | slow blue bokeh discs | 40 | 0 |
| Sad | fine dust drifting down | 40 | 0 |
| Lo-fi | warm dust motes | 40 | 0 |
| Synthwave | cyan/pink streaks | 40 | 14 |
| Ambient | fireflies | 30 | 0 |
| Desi | marigold petals + gulal dust | 45 | 20 |
| Chip | pixel squares | 40 | 16 |
Pool cap 160 per card (lowTier 96).

### 6.7 Flash and shake (inside the art canvas only — the chrome never shakes)
- Kick flash: accent overlay alpha 0.06 + 0.08·energy, decay 120 ms.
- Shake: Gym, Trap, Rock only — translate ±(2–6 px)·energy, decay 90 ms.
- Chorus entry: flash 0.30 + zoom punch 1.04 → 1.00 over 300 ms.
- Safety: at most 3 flashes per second, never above alpha 0.30; all flash/shake disabled when `prefers-reduced-motion` or the Settings toggle is on.

---

## 7. UI — Dribbble "Music Player App Design" look (ref/ref1.png)

Match the two phone screens in the reference as closely as possible: yellow splash panel, white player surface, dark olive-brown ink, layered wavy bottom, rotated labels, outlined round buttons. Only the name (INFINITY) and mark (∞) differ. The cream page around the phones in the shot exists only in `preview.html`.

### 7.1 Tokens
| Token | Value | Use |
|---|---|---|
| `--cream` | `#FFF8E1` | sheet backdrop tint, nav icons, toast text, `preview.html` page |
| `--yellow` | `#FFE695` | welcome panel, upper wave, markers, vinyl label default |
| `--ink` | `#342E1B` | text, vinyl, lower wave, nav bar, outlines |
| `--white` | `#FFFFFF` | player surface, buttons, unplayed bars |
| `--grey` | `#9E9A8C` | secondary text, idle icons, inactive tabs |
| `--orange` | `#E8734A` | tiny labels on the art only |
- Font: Rubik 400 and 700, embedded as base64 woff2 in two `@font-face` rules (`font-display: block`). Stack `Rubik, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Canvas text (sigma lines) waits for `document.fonts.ready`. Rubik is SIL OFL 1.1 — credit it in the About sheet and an HTML comment.
- Type: title 700 30px/1.15 (clamp 26–34 px); welcome headline 700 `clamp(40px, 12.5vw, 60px)`/1.08; meta 400 15px; rotated tabs 700 11px, letter-spacing 0.12em, uppercase; orange tags 700 10px, letter-spacing 0.04em.
- Outlines: 2.5 px `--ink` on round white buttons; 1.5 px on small line icons. Radii: art 28 px, sheets 32 px top, pills 999.
- Grain: at boot draw a 128 px speckle tile on a canvas (white and ink specks, 6 % density, alpha 0.25) → `toDataURL` → `--grain`; layered as a second background on yellow areas and as an SVG `<pattern>` fill over the yellow wave.
- Icons: inline SVG, stroke 1.75, round caps: shuffle, repeat, ∞, heart, download, expand, prev `|◁`, next `▷|`, play, pause, home, music note, search, people, plus 13 genre glyphs.
- One emoji used as a system glyph (as in the reference): 👊 on the welcome headline, font stack `"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji"`.

### 7.2 Frame and sizing (phones only)
- The surface always fills the viewport: `width:100vw; height:100dvh` (fallback `100vh`), no outer radius, no page background visible, `touch-action: pan-y`, `-webkit-tap-highlight-color: transparent`, text selection off.
- Design range: width 360–430 px, visible height 600–932 px (a 360 × 780 phone shows about 660 px once Chrome's bars are in). Every size is `clamp()` on `vw`/`dvh`; nothing may overlap or clip anywhere in that range. No media queries for wider screens.
- Safe areas: top/bottom padding = `max(env(safe-area-inset-top), var(--sat, 0px))` and the same for bottom with `--sab`. `--sat`/`--sab` are set from the `sat`/`sab` URL params (used by the preview mockup, where `env()` is 0).
- Touch targets ≥ 44 px. Portrait only: if `innerWidth > innerHeight`, show a yellow "Rotate your phone" panel with the vinyl and pause audio.

### 7.3 Welcome screen (= "Tap to start")
Copy of the reference splash, full surface, `--yellow` with grain:
- Dark vinyl: circle diameter 1.25 × surface width, centre at x = 1.05 × width, y = 0.33 × height, so it runs off the right edge. Fill `--ink` with a darker inner disc (55 % radius), faint groove rings, yellow label dot (7 % radius) at the centre. A soft sheen wedge (conic gradient, 6 % white) rotates at 8 s per turn so the record visibly spins.
- White liquid ring: 22 px white band hugging the record's left side, widening at the lower left into a white splash/drip blob that flows to the left edge (one SVG path with 3 drips), plus 4 small white dots near it.
- Rotated label upper-left: note icon + "Music app", Rubik 400 15px, rotated −90°.
- Headline bottom-left, three lines: `Hi, 👊` / `Welcome` / `to INFINITY`.
- Bottom-right: "Just tap **Play**" (400 + 700, 15px) and a 72 px round white button, 2.5 px ink outline, play triangle, overlapping the lower-right edge like the reference. The button breathes (scale 1 → 1.05, 1.6 s).
- Small print under the headline, `--ink` at 60 %: "Endless instrumental music, made live on your phone. Works offline."
- The whole screen is the tap target. On tap: create/resume the AudioContext, build IRs and noise buffers, start track 1; the record spins up and the panel slides off to the left (500 ms, ease-out) revealing the player.

### 7.4 Player layout
The feed (`#feed`) is a vertical scroll-snap list of full-surface cards. Persistent chrome (bubbles, tab rail, wave player, nav bar) is rendered ONCE in a fixed layer above the feed, so every snapped card composes into the full now-playing screen while controls stay put during a swipe. The chrome layer is `pointer-events: none`; only its buttons, the bubble row and the waveform take pointer events, so a swipe that starts on a wave still scrolls the feed.

Metrics below are for a 390 × 844 viewport; scale with `vw`/`dvh`. Vertical rules for the whole 600–932 px range: bubble row height `clamp(72px, 11dvh, 100px)`; wave player + nav block height `clamp(170px, 24dvh, 204px)`; art side = `min(100vw − 112px, 34dvh)`; the art + title group is vertically centred in the band between the bubble row and the top of the yellow wave; title 26 px below 700 px height, 30 px above; bubble labels hide below 640 px height.

| Zone | Position | Content |
|---|---|---|
| Genre bubbles (fixed) | y 20–100, x from 68 to the right edge, horizontal scroll, last bubble cut off by the edge | 13 bubbles (For You + 12 genres), 52 px discs filled with a soft tint of the genre's primary colour, thin 1.5 px ink-20 % outline, ink line glyph inside (∞, dumbbell, star, bolt, trumpet, wave, rain cloud, mug, striped sun, moon, diya, diamond, gamepad). Active: 2.5 px ink ring with a 3 px white gap. 10 px label beneath (grey; active = ink 700). White fade under the row so cards scroll beneath it. |
| Tab rail (fixed) | x 0–56, y 110–560 | Three labels rotated −90°, bottom to top: `FOR YOU`, `BY GENRE`, `LIKED`. Inactive grey, active ink. A 4 × 88 px yellow marker bar on the surface's left edge slides to the active tab (300 ms). |
| Art panel (in card) | x 64 → width − 48, square (278 px here), top y 112 | Radius 28 px, overflow hidden, holds the live scene canvas. Orange tags: top-right `LIVE · <SECTION>` (updates per section), bottom-left catalogue code `INF <SEED>` (e.g. `INF K3F9X2`; tap = copy track code). Small expand icon bottom-right. Before the canvas exists: yellow panel with two white diagonal stripes at the lower right, as in the reference. |
| Vinyl (in card, behind the art) | diameter 0.86 × art, centre at art right edge − 0.10 × art, vertically centred | `--ink` disc, groove rings, label in the genre primary colour with a tiny ∞, two faint sheen wedges and an off-centre label mark so rotation is visible. Spins at 1.8 s per turn while playing (`animation-play-state` follows play/pause); slides out from behind the art over 400 ms when the card becomes active. Clipped by the surface edge like the reference. |
| Badges (in card) | straddling the art's bottom edge, right-aligned 12 px in | Two 44 px white discs with 2.5 px ink outline: heart (Like; filled ink when liked) and download arrow (free WAV). |
| Title block (in card) | y 430–600 | Left column x 64: shuffle icon (Remix) above repeat icon (Autoplay ∞ / Loop-one), grey, active = ink. Title at x 112: 2 lines max, ink. Meta line below in grey: `Gym · 142 BPM · F♯ minor`. Next track's title peeks at the right edge at 18 % ink opacity, clipped by the surface (tap = next). |
| Wave player (fixed) | yellow wave top ≈ y 640, runs to the bottom | Two stacked SVG waves: `--yellow` (with grain) over `--ink`. On the yellow: rotated elapsed time `01:33` (grey-ink, 12 px, tap toggles remaining), waveform of 22 rounded vertical bars (3 px wide, 4 px gap), `|◁` prev, a 64 px round white pause/play button with 2.5 px ink outline, `▷|` next. |
| Nav bar (fixed) | on the ink wave, y ≈ 790–830 | Five thin line icons, cream at 70 %: home, music, search, people, and the ∞ mark in a small white disc. Active icon is full cream with a dot beneath. |

Behaviour:
- Waves: each is a tileable irregular path at 200 % width, drifting with a CSS `translateX` loop (yellow 22 s, ink 14 s, opposite directions). On kicks the wave wrapper gets a 1.03 `scaleY` bump (transform-origin bottom, 120 ms).
- Waveform: bar heights from `song.energyProfile`; bars left of the playhead are ink, the rest white; the 2 bars at the playhead scale with the live level. Tap/drag on it seeks to that bar.
- Play button: outline thickens 2.5 → 4 px on each kick (decays 120 ms). Tap = pause/play.
- Tap on the art = pause/play with a large glyph flash (600 ms) on the art. Double-tap on the art = Like with a heart burst. Single-tap waits 220 ms for a possible second tap.
- Expand icon = immersive view: the art panel grows (FLIP, 350 ms) to fill the card, chrome fades to a minimal overlay (title, play, close). Tap the close icon or swipe to the next card to leave.
- Prev/Next = smooth-scroll one card.
- Shuffle = Remix: replace the next card with a new seed of the same category and scroll to it. Repeat icon toggles Autoplay ∞ (default: advance at song end) and Loop-one.
- Tabs: `FOR YOU` = mixed feed; `BY GENRE` = opens the genre sheet (and is the active tab whenever a genre bubble is selected); `LIKED` = feed made of the liked tracks in shuffled order, looping (toast "Like a track first" if empty).
- Nav: home = back to the For You feed (dot here while browsing); music = Liked sheet; search = genre sheet with a "Track code" field (paste `gym-k3f9x2` to jump to it); people = share (Web Share if available, else copy the code); ∞ = Settings/About sheet (autoplay, reduce motion, visual quality Auto/Low, clear likes, credits + font licence).
- Sheets: bottom sheets on the white surface, radius 32 px top, grab handle, cream backdrop at 60 %. Liked rows: 48 px rounded palette swatch with the genre glyph, title 700, grey meta, play and remove icons. Genre sheet: 13 large bubbles in a 4-column grid with labels.
- Toasts: ink pill, cream text 13 px, just above the yellow wave, 1.8 s. Strings: "Liked", "Removed", "Remix queued", "Autoplay on", "Loop on", "Track code copied", "Rendering… n %", "Saved WAV", "Could not render on this device".
- Swipe hint: 2.5 s after the first start, an ink pill under the art "Swipe up for a new track" with a bouncing chevron, and the card nudges up 40 px twice. Shown once (stored).
- Chrome text and bubbles update to the active card with a 150 ms cross-fade; the active genre bubble scrolls into view.
- Accessibility: every control is a `<button>` with `aria-label`; focus rings in ink; `prefers-reduced-motion` stops waves, vinyl sheen and float decor.

### 7.5 Download (free)
The download badge renders the current track to a 16-bit 44.1 kHz stereo WAV with `OfflineAudioContext`, scheduling 2 bars at a time via `offlineCtx.suspend()` so memory stays flat, shows progress in a toast, then saves `Infinity - <Title> (<id>).wav` through a blob `<a download>`. On failure: toast, and the track code is copied instead.

### 7.6 Storage
`localStorage["infinityMusic.v1"] = { likes:[{id, cat, seed, title, bpm, key, ts}] (max 200), autoplay, loopOne, hintSeen, reduceMotion, quality, catWeights }`. All access through the try/catch wrapper.

---

## 8. Feed logic

- `#feed`: `height:100dvh; overflow-y:scroll; scroll-snap-type:y mandatory; overscroll-behavior:contain; scrollbar-width:none`. `.card`: `height:100dvh; scroll-snap-align:start; scroll-snap-stop:always; contain:strict`.
- Active card: `IntersectionObserver` threshold 0.6, debounced 120 ms → crossfade audio, start its scene, update chrome, write the hash.
- Always keep ≥ 3 cards after the active one; append on every activation.
- Modes: `foryou` | `genre:<cat>` | `liked`.
  - For You: weighted random category (base weight 1, + 0.25 per like in that category, cap 3), never the same category twice in a row.
  - Picking a genre bubble: mode becomes `genre:<cat>`, all cards after the active one are discarded, 3 new cards of that category are appended, smooth-scroll to the next card. Picking "For You" does the same with the mix.
- Remix: new random seed, same category, inserted as the next card.
- Song end: Autoplay → smooth-scroll to the next card; Loop-one → restart.
- Hash: on activation `history.replaceState(null, '', '#' + id)` inside try/catch (fallback `location.hash`, ignoring the self-triggered `hashchange`). On load, a valid `#cat-seed` becomes the first card. External `hashchange` inserts that track next and scrolls to it.
- Input: touch only — native scroll-snap swipe, taps, horizontal swipe on the bubble row, drag on the waveform. No key or wheel handlers. The Android back button closes an open sheet or immersive view (push a history state when one opens, close on `popstate`).
- Preview mode (`?preview=1` only): mouse drag emulates touch. `pointerdown` with `pointerType === 'mouse'` on the feed starts a drag: snap is switched off, `scrollTop` follows the pointer; on release, go to the next/previous card if the drag passed 18 % of the height or the release velocity exceeds 0.5 px/ms, else return (smooth scroll, then snap back on). A drag under 6 px counts as a tap. The same handler gives horizontal drag on the bubble row and sheet lists. Cursor `grab`/`grabbing`. None of this code runs without the param.
- DOM cap: at 200 cards, remove the oldest 100 while idle (snap disabled for one frame, `scrollTop` compensated).
- `visibilitychange`: hidden → stop drawing, widen lookahead; visible → resume. Try `navigator.wakeLock.request('screen')` while playing (feature-detected, errors ignored).

### 8.1 Desktop preview harness (`preview.html` + `serve.sh`)
Separate from the app; never shipped to the phone. Hand-written, self-contained (inline CSS/JS, system fonts, no external requests).
- Page: `#FFF8E1` background, everything centred. Nothing else decorative.
- Phone mockup: dark `#1E1B12` bezel 12 px thick, outer radius 56 px, screen radius 44 px, two volume buttons on the left edge and one power button on the right (small rounded bars), soft shadow `0 50px 100px rgba(52,46,27,.25)`. The screen holds one `<iframe>` whose CSS size is exactly the chosen device's viewport, `allow="autoplay; clipboard-write; web-share"`, no border.
- Camera cut-out drawn over the iframe: a 120 × 34 px pill (dynamic island) 11 px from the top for the iPhone, a 12 px punch-hole circle for the two Android devices.
- Device picker (three pill buttons above the phone, Rubik-like system bold, ink on white, active = ink fill):
  | Device | Viewport | Cut-out | `sat` / `sab` |
  |---|---|---|---|
  | iPhone 15 (default) | 393 × 852 | island | 54 / 24 |
  | Pixel 7 | 412 × 915 | punch-hole | 32 / 16 |
  | Small Android | 360 × 780 | punch-hole | 28 / 12 |
- iframe URL: `index.html?preview=1&sat=<n>&sab=<n>` plus the current track hash if one is known. Changing device resizes the mockup and reloads the iframe.
- Reload button (round, white, 2.5 px ink outline, same style as the app's buttons) reloads the iframe. A small line under the phone: "Drag with the mouse to swipe · Click to tap".
- Fit: the whole mockup is scaled with `transform: scale(min(1, (innerHeight − 120) / mockupHeight))` so the iframe keeps true device CSS pixels at any window size.
- `serve.sh`: `cd "$(dirname "$0")" && exec python3 -m http.server 5184 --bind 0.0.0.0`. Before starting it prints `http://localhost:5184/preview.html` and the LAN URL `http://<ip>:5184/index.html` (for opening straight on the phone over Wi-Fi), and exits with a clear message if port 5184 is busy. Ports 5180–5183 belong to other projects; do not use them.
- `preview.html` must also work when opened as a file next to `index.html`.

---

## 9. QA plan for the builder

Debug hooks (always present, harmless): URL params `?scene=<id>&cat=<cat>&seed=<seed>&debug=1&autostart=1` (query strings work on `file://`); `autostart` skips the welcome screen for automation (use Chromium flag `--autoplay-policy=no-user-gesture-required`).

| Hook | Returns |
|---|---|
| `__renderTest(cat, seed, {seconds:20, section:'chorus'})` | `{peakDb, rmsDb, crest, dc, silentRatio, midShare, nan, bpm, key, bars, voices}` from an OfflineAudioContext render through the full master chain |
| `__renderAll()` | the above for 12 categories × 3 seeds × {verse, chorus}, as a table |
| `__eventHash(cat, seed)` | hash of every `barEvents` output for the whole song |
| `__scene(id, cat)` | forces a scene on the active card |
| `__perf()` | average and p95 frame ms for the current scene |
| `__stats()` | live voices, cards, canvases, particles, AudioNodes created/ended |

Audio pass criteria:
1. Peak ≤ −0.2 dBFS and no NaN in every render.
2. Chorus RMS −20 to −11 dBFS (Sad −26 to −14, Ambient −30 to −16). Verse within 8 dB below its chorus.
3. `silentRatio` (500 ms windows under −50 dBFS) < 5 % in a chorus; DC offset < 0.01.
4. `midShare` (energy 150 Hz–4 kHz) ≥ 35 % — the track must survive a phone speaker.
5. Determinism: `__eventHash` identical across two runs and across a reload for the same id; different for two seeds.
6. Every category's 20 s chorus render sounds like its genre: listen to all 12 WAVs once; also confirm no instrument reads as a voice.
7. Full-song offline render (the Download path) completes for one track per category.

Visual pass criteria (Playwright, Chromium, touch-enabled mobile emulation at 360 × 660 DPR 2, 393 × 852 DPR 3 and 430 × 932 DPR 3, loaded from the `file://` path):
1. Zero console errors and zero network requests (CSP in place; assert the request log is empty apart from the document).
2. `document.fonts.check('700 20px Rubik')` is true.
3. Screenshot the welcome screen and the player; place each beside `ref/ref1.png` and check the list: yellow grain panel, off-edge vinyl with yellow label, white liquid splash, rotated "Music app", three-line headline with 👊, "Just tap Play" + outlined button, bubble row with ringed active bubble, rotated tabs with yellow marker, rounded art + peeking vinyl, orange tags, shuffle/repeat left of a two-line bold title, faded next title, yellow-over-brown waves, rotated time, bar waveform, outlined prev/pause/next, brown nav with dot.
4. All 22 scenes × 2 timestamps (t = 2 s and t = 12 s, in a chorus) in the art panel, plus each scene once in immersive view: non-blank (pixel variance), nothing clipped at 1:1, sigma line legible. At all three viewports the player has no overlapping or clipped chrome (check bounding boxes of bubbles, art, title, wave controls, nav).
5. Vinyl rotates while playing and stops on pause (compare two frames).
6. `__perf()` with 4× CPU throttle: average < 24 ms for every scene.
7. Soak: auto-advance through 40 cards — `__stats()` shows ≤ 3 canvases, voices return to 0 between tracks, node count does not grow.
8. Interaction script (touch events): tap start → swipe ×5 → pick Gym bubble (next card is Gym) → like → open Liked sheet → back closes it → Remix → Loop toggle → seek on waveform → immersive in/out → reload with hash (same title, bpm, key) → rotate to landscape shows the rotate panel.
9. Preview harness: `./serve.sh`, open `http://localhost:5184/preview.html` at 1440 × 900 — mockup centred and fully visible, each of the 3 devices gives the iframe its exact viewport, reload works, mouse drag moves to the next/previous card and a click taps, audio starts after a click inside the phone, no console errors in the page or the iframe. Confirm `index.html` opened WITHOUT `?preview=1` attaches no mouse-drag handlers.
10. Final check in a real headed Chrome through `preview.html`, then on the Android phone: zip `index.html` only, open it from storage via `file://`, confirm audio starts on tap, swipe works, download saves a WAV.

Build order: (1) shell + UI chrome + feed with stub tracks and one stub scene, matched to the reference; (2) engine + instruments + `__renderTest`; (3) theory + 12 categories until audio criteria pass; (4) viscore + 22 scenes (abstract / game / sigma / genre fragments can be written in parallel against the section 6.1 contract); (5) download, sheets, settings, polish; (6) `preview.html` + `serve.sh` (can be done alongside step 1 so the user can watch progress on port 5184); (7) full QA and zip.
