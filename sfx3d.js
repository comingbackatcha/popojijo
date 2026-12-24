/* extra synth sounds for the 3D game (same as chapter 2 of the 2D game) */
Object.assign(SFX, {
  // a soft two-note bell for hints, whispers and 'ready' moments; p.rate lifts the pitch
  // Version 33: Elder Hoshimi calls across the plaza: two taps of her staff on the stones, then a warm rising 'hoo-oo' and a little bell
  call: (t, D) => { taikoSyn(t, 0.22, D, false); taikoSyn(t + 0.16, 0.18, D, false); tone(t + 0.3, D, 'triangle', 392, 523, 0.32, 0.09, 0.2); tone(t + 0.62, D, 'triangle', 523, 494, 0.42, 0.08, 0.25); tone(t + 0.3, D, 'sine', 196, 262, 0.32, 0.05); bell(t + 0.75, hz('E6'), 0.05, D, 1.4); },
  chime: (t, D, p) => { const r = (p && p.rate) || 1; bell(t, hz('E6') * r, 0.07, D, 1.6); bell(t + 0.08, hz('B6') * r, 0.05, D, 1.8); },
  // a parry: claws meet the blow and it rings off them, a bright steel ring over a short hiss
  parry: (t, D) => { metal(t, D, 2350, 0.13, 0.9); metal(t + 0.004, D, 3520, 0.08, 0.7); metal(t + 0.01, D, 1175, 0.07, 0.5); sweepNoise(t, D, 9000, 3000, 0.09, 0.16, 'highpass', 0.8, 0.08); bell(t + 0.02, hz('E6'), 0.06, D, 1.1); bell(t + 0.05, hz('B6'), 0.04, D, 1.3); },
  // lock-on: a small rising tick when the mark lands on a foe, falling when it lets go
  lockOn: (t, D) => { tone(t, D, 'triangle', 880, 1320, 0.06, 0.07, 0.05); bell(t + 0.04, hz('A6'), 0.035, D, 0.5); },
  // Version 27, flowing combat: a dash strike cutting out of a roll, a foe's balance cracking, the breath before a
  // finishing blow and the blow itself, and a rising shimmer when ten hits in a row bring on FLOW
  dashStrike: (t, D) => { sweepNoise(t, D, 900, 6200, 0.2, 0.42, 'bandpass', 1.3, 0.16); metal(t + 0.05, D, 2100, 0.08, 0.5); tone(t, D, 'sine', 220, 70, 0.18, 0.2, 0.12); },
  guardBreak: (t, D) => { sweepNoise(t, D, 3200, 400, 0.35, 0.5, 'lowpass', 0.8, 0.25); metal(t, D, 620, 0.12, 0.7); metal(t + 0.01, D, 930, 0.08, 0.5); taiko(t + 0.01, 0.45, D, false); bell(t + 0.06, hz('D6'), 0.05, D, 0.9); },
  finDraw: (t, D) => { sweepNoise(t, D, 400, 5200, 0.32, 0.22, 'bandpass', 1.6, 0.3); metal(t + 0.14, D, 2640, 0.07, 1.1); },
  finisher: (t, D) => { taiko(t, 0.8, D, true); tone(t, D, 'sine', 95, 38, 0.9, 0.42, 0.4); sweepNoise(t, D, 6000, 900, 0.6, 0.38, 'bandpass', 0.9, 0.5); metal(t + 0.02, D, 1760, 0.12, 1.6); metal(t + 0.03, D, 2637, 0.08, 1.4); ['D6', 'A6', 'D7'].forEach((n, i) => bell(t + 0.08 + i * 0.05, hz(n), 0.07, D, 1.8)); },
  flowOn: (t, D) => { ['A5', 'C#6', 'E6', 'A6'].forEach((n, i) => bell(t + i * 0.05, hz(n), 0.06, D, 1.2)); sweepNoise(t, D, 3000, 9000, 0.5, 0.06, 'highpass', 1, 0.4); },
  lockOff: (t, D) => { tone(t, D, 'triangle', 1100, 700, 0.07, 0.05, 0.05); },
  // a heavy blade cut through the air: a fast rising whoosh with a ringing edge
  slash: (t, D) => { sweepNoise(t, D, 500, 4200, 0.22, 0.4, 'bandpass', 1.1, 0.22); metal(t + 0.06, D, 1760, 0.07, 0.6); tone(t, D, 'sine', 140, 55, 0.22, 0.22); },
  shuriken: (t, D) => { sweepNoise(t, D, 5200, 1800, 0.16, 0.28, 'bandpass', 2, 0.1); metal(t, D, 2600, 0.05, 0.25); sweepNoise(t + 0.05, D, 3000, 6000, 0.12, 0.08, 'highpass'); },
  crystal: (t, D) => { ['E6', 'B6', 'E7'].forEach((n, i) => bell(t + i * 0.05, hz(n), 0.11, D, 1.4)); },
  shatterSmall: (t, D) => { sweepNoise(t, D, 7000, 2000, 0.4, 0.3, 'highpass', 0.7, 0.3); for (let i = 0; i < 6; i++) metal(t + Math.random() * 0.25, D, 2200 + Math.random() * 3000, 0.04, 0.5); },
  bigSwish: (t, D) => { sweepNoise(t, D, 180, 2600, 0.32, 0.5, 'bandpass', 0.8, 0.3); metal(t + 0.08, D, 1100, 0.07, 0.6); },
  swordDraw: (t, D) => { sweepNoise(t, D, 2000, 7000, 0.5, 0.18, 'highpass', 1, 0.3); metal(t + 0.1, D, 1760, 0.1, 1.4); metal(t + 0.1, D, 2640, 0.06, 1.2); },
  stomp: (t, D) => { taikoSyn(t, 0.5, D, true); tone(t, D, 'sine', 60, 35, 0.3, 0.3, 0.1); },
  // Chapter 2: the Storm Shogun
  windBell: (t, D) => { [['A4', 0.16, 5.5], ['E5', 0.1, 4.5], ['A5', 0.07, 4], ['C#6', 0.05, 3.5], ['E6', 0.04, 3]].forEach(([n, v, d]) => bell(t, hz(n), v, D, d)); bell(t + 1.6, hz('A4'), 0.09, D, 5); bell(t + 1.6, hz('E5'), 0.06, D, 4); },
  zap: (t, D) => { sweepNoise(t, D, 9000, 1500, 0.22, 0.42, 'highpass', 0.8, 0.3); tone(t, D, 'sawtooth', 1400, 120, 0.18, 0.12, 0.2); thunder(t + 0.05, D); },
  shogunRoar: (t, D) => { tone(t, D, 'sawtooth', 92, 58, 1.8, 0.28, 0.5); tone(t, D, 'sawtooth', 139, 86, 1.6, 0.16, 0.5); sweepNoise(t, D, 700, 160, 1.9, 0.5, 'bandpass', 0.9, 0.7); sweepNoise(t + 0.3, D, 3000, 400, 1.4, 0.18, 'lowpass', 0.8, 0.6); taikoSyn(t, 1, D, true); thunder(t + 0.4, D); },
  bolt: (t, D) => { sweepNoise(t, D, 1800, 500, 0.5, 0.25, 'bandpass', 1.4, 0.4); tone(t, D, 'square', 80, 160, 0.5, 0.04, 0.2); },
  // Chapter 3: the Moonless Night
  threadSnap: (t, D) => { tone(t, D, 'triangle', 1900, 820, 0.09, 0.14, 0.3); sweepNoise(t, D, 6000, 2500, 0.12, 0.16, 'highpass', 1, 0.2); bell(t + 0.02, hz('B6'), 0.05, D, 0.9); },
  hotaru: (t, D) => { ['E6', 'G#6', 'B6'].forEach((n, i) => bell(t + i * 0.06, hz(n), 0.06, D, 0.9)); sweepNoise(t, D, 4000, 9000, 0.25, 0.04, 'highpass', 1, 0.4); },
  hotaruThrow: (t, D) => { sweepNoise(t, D, 1200, 7000, 0.3, 0.22, 'bandpass', 1.2, 0.3); ['B5', 'E6', 'B6', 'E7'].forEach((n, i) => bell(t + 0.12 + i * 0.04, hz(n), 0.08, D, 1.4)); },
  splash: (t, D) => { sweepNoise(t, D, 2600, 500, 0.45, 0.32, 'lowpass', 0.7, 0.25); sweepNoise(t + 0.04, D, 5000, 1800, 0.3, 0.12, 'highpass', 0.8, 0.2); tone(t, D, 'sine', 180, 60, 0.25, 0.12, 0.1); },
  boatBump: (t, D) => { tone(t, D, 'sine', 120, 50, 0.3, 0.32, 0.15); sweepNoise(t, D, 900, 200, 0.25, 0.25, 'lowpass', 0.9, 0.15); metal(t + 0.01, D, 340, 0.04, 0.35); },
  memory: (t, D) => { [['A4', 0.08, 3.5], ['E5', 0.06, 3], ['A5', 0.05, 2.6], ['C#6', 0.04, 2.2]].forEach(([n, v, d], i) => bell(t + i * 0.14, hz(n), v, D, d)); sweepNoise(t, D, 300, 2400, 1.4, 0.05, 'bandpass', 0.7, 0.6); },
  oboroLaugh: (t, D) => { for (let i = 0; i < 5; i++) { const s = t + i * 0.13; tone(s, D, 'triangle', 640 - i * 30, 520 - i * 30, 0.11, 0.07, 0.5); sweepNoise(s, D, 2800, 1600, 0.1, 0.04, 'bandpass', 2, 0.5); } tone(t, D, 'sine', 110, 82, 1.1, 0.08, 0.6); },
  weave: (t, D) => { sweepNoise(t, D, 800, 3200, 0.6, 0.12, 'bandpass', 3, 0.5); [0, 0.12, 0.24].forEach(d => tone(t + d, D, 'triangle', 1320 + d * 800, 1500 + d * 800, 0.12, 0.04, 0.4)); },
  eclipse: (t, D) => { tone(t, D, 'sawtooth', 70, 42, 2.4, 0.12, 0.6); sweepNoise(t, D, 1800, 120, 2.4, 0.18, 'lowpass', 0.8, 0.7); bell(t + 0.2, hz('D#4'), 0.06, D, 3); },
  reveal: (t, D) => { metal(t, D, 1480, 0.08, 0.9); sweepNoise(t, D, 7000, 2000, 0.35, 0.18, 'highpass', 0.7, 0.3); ['C#6', 'G#6'].forEach((n, i) => bell(t + i * 0.05, hz(n), 0.07, D, 1.2)); }
});
/* Version 32: a little dog's sniffs, the scent trail lighting up, a wet shake, gusts through the grass and challenge medals */
Object.assign(SFX, {
  // three quick nose-snuffles, short soft noise puffs breathed in
  sniff: (t, D) => { for (let i = 0; i < 4; i++) { const s = t + i * 0.11; sweepNoise(s, D, 1400, 3800, 0.07, 0.11 - i * 0.012, 'bandpass', 2.4, 0.05); } },
  // the trail appearing: a soft rising run of bells over a breath of air
  scent: (t, D) => { ['D6', 'F#6', 'A6', 'D7'].forEach((n, i) => bell(t + i * 0.07, hz(n), 0.05, D, 1.3)); sweepNoise(t, D, 2000, 8000, 0.7, 0.05, 'highpass', 0.8, 0.5); },
  // a full-body dog shake: a fast flutter of fur with a spray of water drops
  shake: (t, D) => { for (let i = 0; i < 9; i++) { const s = t + i * 0.055; sweepNoise(s, D, 900 + (i % 2) * 500, 2600, 0.06, 0.09 * (1 - i / 11), 'bandpass', 1.4, 0.05); } sweepNoise(t + 0.05, D, 7000, 3000, 0.55, 0.08, 'highpass', 0.6, 0.2); for (let i = 0; i < 6; i++) tone(t + 0.08 + Math.random() * 0.4, D, 'sine', 1800 + Math.random() * 1600, 900, 0.04, 0.025, 0.1); },
  // a gust of wind rolling across the grass
  gust: (t, D) => { sweepNoise(t, D, 300, 1400, 0.9, 0.09, 'bandpass', 0.7, 0.6); sweepNoise(t + 0.3, D, 1600, 500, 1.1, 0.06, 'bandpass', 0.8, 0.6); },
  // a medal on the challenge board: bronze one bell, silver two, gold a bright run and a drum
  medal: (t, D, p) => { const k = (p && p.rate) || 1; ['G5', 'D6', 'G6', 'B6', 'D7'].slice(0, k + 2).forEach((n, i) => bell(t + i * 0.09, hz(n), 0.08, D, 1.6 + i * 0.2)); if (k >= 3) { taiko(t, 0.55, D, true); sweepNoise(t + 0.2, D, 3000, 9000, 0.8, 0.05, 'highpass', 1, 0.5); } },
  // the challenge starting: a drum and a gong
  chalGo: (t, D) => { taiko(t, 0.7, D, true); taiko(t + 0.18, 0.5, D, false); metal(t + 0.3, D, 220, 0.12, 2.4); }
});
/* Chapter 5: the ink world, the Lantern Festival and Kage, plus new little dog sounds.
   p may be { rate, v }: rate lifts or drops the pitch, v scales the loudness */
const _pr = p => (p && p.rate) || 1, _pv = p => (p && p.v != null ? p.v : 1);
Object.assign(SFX, {
  // Shadow Swap: Popo sinks into the ink with a wet gulp, rushes along the shadow, and rises with a soft brush bell
  swap: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 2600 * r, 260 * r, 0.22, 0.2 * v, 'lowpass', 1.2, 0.15); tone(t, D, 'sine', 260 * r, 90 * r, 0.2, 0.18 * v, 0.1);
    sweepNoise(t + 0.16, D, 400 * r, 5200 * r, 0.26, 0.14 * v, 'bandpass', 0.9, 0.35); tone(t + 0.3, D, 'sine', 140 * r, 330 * r, 0.16, 0.12 * v, 0.2);
    bell(t + 0.38, hz('A5') * r, 0.05 * v, D, 1.6); bell(t + 0.44, hz('E6') * r, 0.035 * v, D, 1.8); },
  // a firework: a deep thump, a bright bloom, then a long sparkling crackle that drifts down
  firework: (t, D, p) => { const r = _pr(p), v = _pv(p); taikoSyn(t, 0.4 * v, D, true); sweepNoise(t, D, 1400 * r, 120, 0.5, 0.2 * v, 'lowpass', 0.8, 0.6);
    sweepNoise(t + 0.03, D, 7000, 2500, 0.9, 0.05 * v, 'highpass', 0.7, 0.7);
    for (let i = 0; i < 14; i++) { const s = t + 0.15 + Math.random() * 1.3; sweepNoise(s, D, 4000 + Math.random() * 5000, 2200, 0.012 + Math.random() * 0.02, (0.03 + Math.random() * 0.04) * v, 'highpass', 1, 0.5); } },
  // a rocket climbing: a rising whistle over a hiss
  rocket: (t, D, p) => { const r = _pr(p), v = _pv(p); tone(t, D, 'sine', 700 * r, 2600 * r, 1.0, 0.03 * v, 0.4); tone(t, D, 'sine', 1400 * r, 5200 * r, 0.9, 0.008 * v, 0.4); sweepNoise(t, D, 2000, 6000, 1.0, 0.05 * v, 'bandpass', 1.4, 0.3); },
  // a brush stroke of ink cutting the air
  inkSlash: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 4200 * r, 700 * r, 0.2, 0.3 * v, 'bandpass', 1.1, 0.2); sweepNoise(t + 0.06, D, 1200 * r, 240, 0.16, 0.16 * v, 'lowpass', 1, 0.2); tone(t, D, 'sine', 200 * r, 70, 0.16, 0.12 * v); },
  // ink hitting paper: a wet slap and a few drips
  inkSplat: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 1400 * r, 160, 0.2, 0.3 * v, 'lowpass', 1.3, 0.12); tone(t, D, 'sine', 170 * r, 55, 0.14, 0.24 * v, 0.05);
    for (let i = 0; i < 3; i++) { const s = t + 0.12 + i * (0.07 + Math.random() * 0.06), f = (700 + Math.random() * 500) * r; tone(s, D, 'sine', f, f * 1.8, 0.04, 0.025 * v, 0.6); } },
  // an ink double rising from the floor: a bubbling suck upward
  cloneRise: (t, D, p) => { const r = _pr(p), v = _pv(p); tone(t, D, 'sine', 90 * r, 420 * r, 0.55, 0.12 * v, 0.3); sweepNoise(t, D, 300 * r, 2400 * r, 0.6, 0.09 * v, 'bandpass', 1.6, 0.3);
    for (let i = 0; i < 5; i++) { const s = t + i * 0.09, f = (300 + i * 120) * r; tone(s, D, 'sine', f, f * 1.6, 0.05, 0.03 * v, 0.4); } },
  // Kage's roar: a huge low breath of ink and wind, with a ragged growl inside it
  kageRoar: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 700 * r, 110 * r, 1.5, 0.36 * v, 'lowpass', 0.8, 0.5); tone(t, D, 'sawtooth', 86 * r, 52 * r, 1.3, 0.07 * v, 0.4);
    tone(t, D, 'sine', 58 * r, 38 * r, 1.6, 0.32 * v, 0.3); tone(t + 0.05, D, 'triangle', 172 * r, 120 * r, 1.1, 0.05 * v, 0.5);
    for (let i = 0; i < 10; i++) sweepNoise(t + 0.1 + i * 0.1, D, 900 * r, 400 * r, 0.09, 0.05 * v, 'bandpass', 2, 0.4); metal(t + 0.2, D, 96 * r, 0.05 * v, 2.6); },
  // a shadow hand reaching up out of the floor
  kageHand: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 180 * r, 1100 * r, 0.55, 0.2 * v, 'lowpass', 1.2, 0.3); tone(t, D, 'sine', 55 * r, 130 * r, 0.5, 0.2 * v, 0.2); sweepNoise(t + 0.45, D, 2200, 500, 0.12, 0.12 * v, 'bandpass', 1.4, 0.2); },
  // Kage catching its breath: a long tired exhale
  breath: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 1100 * r, 420 * r, 1.0, 0.08 * v, 'bandpass', 0.8, 0.4); sweepNoise(t + 0.1, D, 400 * r, 180 * r, 0.9, 0.06 * v, 'lowpass', 0.9, 0.3); },
  // Popo's little 'boof': a soft, happy, closed-mouth bark
  boof: (t, D, p) => { const r = _pr(p) * (0.95 + Math.random() * 0.1), v = _pv(p); tone(t, D, 'triangle', 360 * r, 230 * r, 0.12, 0.09 * v, 0.08); tone(t, D, 'sine', 180 * r, 110 * r, 0.14, 0.12 * v, 0.06); sweepNoise(t, D, 1200 * r, 600 * r, 0.08, 0.05 * v, 'bandpass', 1.6, 0.05); },
  // a tiny sneeze: a quick sniffly breath in, then 'tchoo'
  sneeze: (t, D, p) => { const r = _pr(p), v = _pv(p); sweepNoise(t, D, 900 * r, 2400 * r, 0.32, 0.04 * v, 'bandpass', 1.6, 0.05); sweepNoise(t + 0.36, D, 3600 * r, 900 * r, 0.12, 0.2 * v, 'bandpass', 1.1, 0.12); tone(t + 0.36, D, 'triangle', 620 * r, 330 * r, 0.08, 0.06 * v, 0.1); sweepNoise(t + 0.4, D, 7000, 3000, 0.2, 0.03 * v, 'highpass', 0.8, 0.2); },
  // paws skidding to a stop
  skid: (t, D, p) => { const v = _pv(p); for (let i = 0; i < 5; i++) sweepNoise(t + i * 0.035, D, 2600 - i * 200, 1300, 0.05, (0.06 - i * 0.008) * v, 'bandpass', 1.4, 0.05); },
  // cloth and fur fluttering in a fast turn or a glide
  flutter: (t, D, p) => { const v = _pv(p); for (let i = 0; i < 6; i++) sweepNoise(t + i * 0.045, D, 1200 + (i % 2) * 600, 700, 0.05, 0.035 * v, 'bandpass', 1.3, 0.1); },
  // a happy yip for zoomies
  yip: (t, D, p) => { const r = _pr(p) * (0.95 + Math.random() * 0.1), v = _pv(p); tone(t, D, 'triangle', 820 * r, 1180 * r, 0.06, 0.06 * v, 0.1); tone(t + 0.06, D, 'triangle', 1100 * r, 760 * r, 0.09, 0.05 * v, 0.1); }
});
// the claw swish gets a little variety so long combos never sound like a loop
if (SFX.claw && !SFX.claw0) { SFX.claw0 = SFX.claw; SFX.claw = (t, D, p) => { const r = 0.9 + Math.random() * 0.22; sweepNoise(t, D, 3800 * r, 700 * r, 0.13, 0.33, 'bandpass', 1.5, 0.15); sweepNoise(t + 0.04 + Math.random() * 0.015, D, 4200 * r, 900 * r, 0.11, 0.23, 'bandpass', 1.5, 0.15); tone(t, D, 'triangle', 1900 * r, 2600 * r, 0.08, 0.045); }; }
/* Version 37: Popo's bark and dig, the moon focus after a perfect dodge, puddles, and Chapter 6's winter sounds */
Object.assign(SFX, {
  // a bright, happy 'ruff!': a quick open-mouth bark with a little rise and a chesty body, then a softer echo
  bark: (t, D, p) => { const r = _pr(p) * (0.96 + Math.random() * 0.08), v = _pv(p);
    tone(t, D, 'sawtooth', 430 * r, 620 * r, 0.05, 0.05 * v, 0.06); tone(t + 0.04, D, 'triangle', 640 * r, 300 * r, 0.13, 0.12 * v, 0.1); tone(t, D, 'sine', 210 * r, 140 * r, 0.16, 0.16 * v, 0.08);
    sweepNoise(t, D, 900 * r, 2800 * r, 0.09, 0.1 * v, 'bandpass', 1.8, 0.08); sweepNoise(t + 0.05, D, 2400 * r, 900 * r, 0.1, 0.06 * v, 'bandpass', 1.2, 0.2);
    tone(t + 0.2, D, 'triangle', 600 * r, 320 * r, 0.1, 0.035 * v, 0.4); },
  // the bark's ring of sound rolling outward
  barkRing: (t, D) => { sweepNoise(t, D, 300, 2200, 0.45, 0.12, 'bandpass', 0.8, 0.4); tone(t, D, 'sine', 120, 70, 0.4, 0.12, 0.2); bell(t + 0.05, hz('A5'), 0.03, D, 0.9); },
  // paws digging: quick scratchy scoops of earth or snow
  dig: (t, D, p) => { const v = _pv(p), sn = p && p.snow; for (let i = 0; i < 7; i++) { const s = t + i * 0.085 + Math.random() * 0.02; sweepNoise(s, D, sn ? 5200 : 2600, sn ? 2400 : 900, 0.07, (0.12 - i * 0.008) * v, 'bandpass', sn ? 1.8 : 1.2, 0.05); } tone(t + 0.6, D, 'sine', 160, 90, 0.12, 0.08 * v, 0.05); },
  // treasure found: a pop of soil, then a sparkling run of bells
  digFind: (t, D) => { tone(t, D, 'sine', 300, 600, 0.1, 0.1, 0.05); ['C6', 'E6', 'G6', 'C7', 'E7'].forEach((n, i) => bell(t + 0.08 + i * 0.06, hz(n), 0.07, D, 1.4 + i * 0.15)); sweepNoise(t + 0.1, D, 4000, 9000, 0.6, 0.05, 'highpass', 0.8, 0.4); },
  // moon focus: the world slides into slow motion with a deep breath of air and a low heartbeat
  focusIn: (t, D) => { sweepNoise(t, D, 3000, 300, 0.7, 0.16, 'lowpass', 0.9, 0.6); tone(t, D, 'sine', 140, 60, 0.6, 0.14, 0.4); bell(t + 0.04, hz('E6'), 0.05, D, 2.4); bell(t + 0.1, hz('B6'), 0.035, D, 2.6); },
  heart: (t, D) => { tone(t, D, 'sine', 62, 40, 0.16, 0.22, 0.05); tone(t + 0.2, D, 'sine', 56, 38, 0.14, 0.16, 0.05); },
  // the moonlit counter: Popo flashes across to the foe and strikes, a silver cut that rings
  moonDash: (t, D) => { sweepNoise(t, D, 600, 8000, 0.18, 0.4, 'bandpass', 1.4, 0.12); metal(t + 0.07, D, 2640, 0.12, 1.2); metal(t + 0.075, D, 3960, 0.07, 1.0); tone(t + 0.06, D, 'sine', 180, 50, 0.3, 0.3, 0.2); bell(t + 0.1, hz('E7'), 0.05, D, 1.6); },
  // running through a puddle
  puddle: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 2200, 700, 0.16, 0.12 * v, 'lowpass', 0.9, 0.08); sweepNoise(t + 0.02, D, 6000, 2600, 0.12, 0.05 * v, 'highpass', 0.8, 0.08); },
  // Chapter 6, The Winter Bell
  icicle: (t, D) => { for (let i = 0; i < 7; i++) metal(t + Math.random() * 0.12, D, 2600 + Math.random() * 3400, 0.05, 0.7); sweepNoise(t, D, 9000, 3000, 0.35, 0.18, 'highpass', 0.7, 0.3); bell(t, hz('F#6'), 0.05, D, 1.2); },
  iceCrack: (t, D) => { sweepNoise(t, D, 4000, 600, 0.25, 0.3, 'bandpass', 1.6, 0.15); metal(t, D, 1400, 0.06, 0.4); tone(t, D, 'square', 220, 90, 0.08, 0.04, 0.1); },
  snowPuff: (t, D) => { sweepNoise(t, D, 1800, 600, 0.35, 0.12, 'lowpass', 0.8, 0.2); },
  avalanche: (t, D) => { sweepNoise(t, D, 260, 90, 4.0, 0.5, 'lowpass', 0.7, 1.4); tone(t, D, 'sine', 48, 32, 4, 0.3, 1.2); for (let i = 0; i < 10; i++) taikoSyn(t + i * 0.33 + Math.random() * 0.1, 0.25, D, false); sweepNoise(t + 0.5, D, 1600, 400, 3, 0.12, 'bandpass', 0.6, 1); },
  sledHiss: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 5200, 3800, 0.5, 0.06 * v, 'bandpass', 1.1, 0.2); },
  sledJump: (t, D) => { sweepNoise(t, D, 800, 4200, 0.25, 0.16, 'bandpass', 1, 0.2); tone(t, D, 'triangle', 420, 900, 0.18, 0.05, 0.1); },
  sledLand: (t, D) => { sweepNoise(t, D, 2000, 500, 0.3, 0.3, 'lowpass', 0.8, 0.2); tone(t, D, 'sine', 90, 45, 0.25, 0.25, 0.1); },
  aurora: (t, D) => { ['B5', 'F#6', 'B6', 'D7', 'F#7'].forEach((n, i) => bell(t + i * 0.18, hz(n), 0.035, D, 3.4)); sweepNoise(t, D, 500, 4200, 2.6, 0.04, 'bandpass', 0.6, 1.4); },
  // the great snow wolf
  howl: (t, D, p) => { const r = _pr(p), v = _pv(p); const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), lfo = AU.ctx.createOscillator(), lg = AU.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(290 * r, t); o.frequency.linearRampToValueAtTime(520 * r, t + 0.7); o.frequency.linearRampToValueAtTime(560 * r, t + 1.6); o.frequency.exponentialRampToValueAtTime(330 * r, t + 2.6);
    lfo.frequency.value = 5.5; lg.gain.value = 9 * r; lfo.connect(lg); lg.connect(o.frequency);
    const f = AU.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 * r; f.Q.value = 1.3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.35); g.gain.setValueAtTime(0.16 * v, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    o.connect(f); f.connect(g); out(g, D, 0.6); o.start(t); lfo.start(t); o.stop(t + 2.9); lfo.stop(t + 2.9);
    sweepNoise(t, D, 1200 * r, 700 * r, 2.6, 0.04 * v, 'bandpass', 1, 1.2); },
  snarl: (t, D, p) => { const r = _pr(p), v = _pv(p); tone(t, D, 'sawtooth', 110 * r, 80 * r, 0.6, 0.12 * v, 0.2); sweepNoise(t, D, 900 * r, 300 * r, 0.6, 0.22 * v, 'bandpass', 1.6, 0.3); for (let i = 0; i < 8; i++) sweepNoise(t + i * 0.07, D, 700 * r, 500 * r, 0.05, 0.06 * v, 'bandpass', 3, 0.1); },
  frostBreath: (t, D) => { sweepNoise(t, D, 7000, 1500, 1.4, 0.26, 'highpass', 0.6, 0.6); sweepNoise(t, D, 1200, 400, 1.2, 0.18, 'lowpass', 0.8, 0.5); for (let i = 0; i < 6; i++) metal(t + 0.2 + i * 0.16, D, 3000 + Math.random() * 2000, 0.025, 0.6); },
  // the Winter Bell itself: a huge temple bell with a long shimmer
  bigBell: (t, D) => { [['B2', 0.3, 8], ['F#3', 0.18, 7], ['B3', 0.14, 6.5], ['D4', 0.08, 5.5], ['F#4', 0.06, 5], ['B4', 0.05, 4.5]].forEach(([n, v, d]) => bell(t, hz(n), v, D, d)); taikoSyn(t, 0.6, D, true); metal(t, D, 247, 0.1, 4); }
});

/* ---------- V40: sound all around ----------
   The ears sit on Popo-Jijo and turn with the camera. sfxAt plays any effect from a spot in the world:
   panned to its side, quieter and duller with distance, duller again when behind, and wetter far off.
   soundPlace gives each place its own air: a small room, a long cave tail, or an echo off far walls.
   waterSet keeps a waterfall's roar where the water is. */
const S3 = { x: 0, y: 0, z: 0, rx: 1, rz: 0, fx: 0, fz: -1, cd: {}, place: null, phone: false, water: null, waterOff: 0, gr: null };
function sfxListener(x, y, z, rx, rz, fx, fz) {
  S3.x = x; S3.y = y; S3.z = z; const l = Math.hypot(rx, rz) || 1, m = Math.hypot(fx, fz) || 1;
  S3.rx = rx / l; S3.rz = rz / l; S3.fx = fx / m; S3.fz = fz / m;
  if (S3.place && !S3.pb && AU.ctx && AU.sfxVerb && AU.ctx.state === 'running') soundPlace(S3.place);
}
function sfxAt(name, x, z, p, o) {
  const c = AU.ctx; if (!c || c.state !== 'running') return; const S = SFX[name]; if (!S) return;
  o = o || {}; const t = c.currentTime + 0.005;
  if (o.key) { if ((S3.cd[o.key] || 0) > t) return; S3.cd[o.key] = t + (o.cd || 0.3); }
  const y = o.y != null ? o.y : S3.y, dx = x - S3.x, dy = (y - S3.y) * 0.6, dz = z - S3.z, d = Math.hypot(dx, dy, dz);
  if (d > (o.far || 42)) return;
  const near = o.near || 2.5, k = (d <= near ? 1 : 1 / (1 + (d - near) * (o.roll || 0.12))) * (o.v || 1);
  const side = d > 0.05 ? (dx * S3.rx + dz * S3.rz) / d : 0, front = d > 0.05 ? (dx * S3.fx + dz * S3.fz) / d : 1;
  const g = gn(k), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
  lp.frequency.value = Math.max(1100, 17000 / (1 + d * 0.085)) * (front < -0.25 ? 0.6 : 1);
  g.connect(lp); let tail = lp, pn = null;
  // Version 48: true 3D placement with the ear's own filtering (HRTF): in headphones a sound can sit behind, above or beside
  // Popo-Jijo, not only left or right. Loudness and dullness with distance stay as before, so the panner only places it.
  let hr = false;
  if (c.createPanner && !S3.noHrtf && (S3.hr || 0) < (S3.phone ? 6 : 12)) {
    try { pn = c.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'linear'; pn.refDistance = 1; pn.maxDistance = 10000; pn.rolloffFactor = 0;
      const sx = dx * S3.rx + dz * S3.rz, fw = dx * S3.fx + dz * S3.fz, sc = (d < 0.05 ? 0 : 2 / d) * Math.min(1, d / 2.5), near0 = 1 - Math.min(1, d / 2.5);
      const px = sx * sc, py = dy * sc, pz = -fw * sc - near0 * 1.2;
      if (pn.positionX) { pn.positionX.value = px; pn.positionY.value = py; pn.positionZ.value = pz; } else pn.setPosition(px, py, pz);
      lp.connect(pn); tail = pn; hr = true; S3.hr = (S3.hr || 0) + 1; } catch (e) { pn = null; }
  }
  if (!pn && c.createStereoPanner) { pn = c.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, side)) * 0.82 * Math.min(1, d / 2.5); lp.connect(pn); tail = pn; }
  tail.connect(AU.SFX.out);
  const sg = gn(k * (1 + Math.min(1.6, d * 0.05))); sg.connect(AU.SFX.send);
  try { S(t, { out: g, send: sg }, p); } catch (e) {}
  setTimeout(() => { try { g.disconnect(); lp.disconnect(); if (pn) pn.disconnect(); sg.disconnect(); } catch (e) {} if (hr) S3.hr = Math.max(0, (S3.hr || 1) - 1); }, (o.life || 4) * 1000);
}
// the air of each place: [room reverb, cave tail, [echo level, echo delay in seconds, echo feedback]]
const PLACE = {
  village: [1, 0, [0.45, 0.34, 0.12]], mistwood: [1.3, 0.1, [0.3, 0.19, 0.25]], rooftops: [0.8, 0, [0.85, 0.42, 0.18]],
  peak: [0.6, 0, [0.9, 0.62, 0.32]], pass: [0.7, 0, [1, 0.55, 0.3]], cliffs: [0.6, 0, [1.1, 0.72, 0.36]], summit: [0.5, 0, [0.85, 0.8, 0.3]],
  falls: [0.9, 0.3, [0.35, 0.5, 0.2]], mirror: [1.1, 0.35, [0.65, 0.9, 0.3]], moon: [1, 0.7, [0.5, 0.76, 0.35]], fields: [0.55, 0, [0.05, 0.6, 0.1]],
  observatory: [1.3, 0.8, [0.2, 0.15, 0.3], 1.1], skybridge: [0.4, 0, [0.6, 0.92, 0.25]], inkvale: [1, 0.35, [0.4, 0.46, 0.3]],
  echoes: [1.2, 0.9, [1.15, 0.48, 0.45], 1.15], kseal: [1.2, 1, [0.3, 0.3, 0.3]], snowpath: [0.35, 0, [0.15, 0.5, 0.15]],
  frostcave: [1.3, 1.15, [0.5, 0.28, 0.36]], aurora: [0.6, 0.2, [0.7, 0.86, 0.3]], steps: [0.8, 0, [0.6, 0.5, 0.25]],
  sasanami: [0.7, 0, [0.4, 0.38, 0.18]], heronlake: [0.5, 0, [0.55, 0.7, 0.25]],
  teahouse: [0.6, 0, [0.9, 0.8, 0.3]], cloudroof: [0.55, 0, [1.0, 0.85, 0.32]], kitecliffs: [0.45, 0, [1.0, 0.85, 0.3]], galepeak: [0.4, 0, [1.0, 0.9, 0.32]], shiose: [0.5, 0, [0.9, 0.85, 0.35]], seabed: [0.5, 0.12, [0.3, 0.55, 0.22]], bellhall: [0.6, 0.18, [0.32, 0.6, 0.25]], kamibi: [0.6, 0.1, [0.85, 0.6, 0.3]], foxtower: [0.75, 0, [0.9, 0.5, 0.22]],
  saihate: [0.55, 0, [0.95, 0.9, 0.34]], ishigane: [0.5, 0, [1.05, 1.0, 0.36]], tsukikage: [1, 0, [0.45, 0.34, 0.12]], tsukiniwa: [0.6, 0.15, [0.8, 0.7, 0.3], 0.5], hajimari: [0.55, 0.1, [0.95, 0.85, 0.32], 0.5], michi: [0.6, 0.2, [1.1, 1.0, 0.38], 0.6], tsukiura: [0.6, 0.18, [0.9, 0.8, 0.32], 0.55]
};
function caveImpulse(c, dur) {
  // a dark stone tail: early reflections off near walls, then a dense wash with the highs soaked away
  const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const u = i / len, a = 0.18 + 0.5 * u; lp += ((Math.random() * 2 - 1) - lp) * (1 - a); d[i] = lp * Math.pow(1 - u, 1.7) * (i < 200 ? i / 200 : 1); }
    for (let r = 0; r < 7; r++) { const at = Math.floor(c.sampleRate * (0.011 + r * 0.017 + Math.random() * 0.012 + ch * 0.003)); if (at < len) d[at] += (0.75 - r * 0.08) * (Math.random() < 0.5 ? -1 : 1); }
  }
  return b;
}
// Version 42: a temple hall: a bright, ringing tail, with the hum of a big wooden room under it and a shimmer that hangs
function hallImpulse(c, dur) {
  const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, len, c.sampleRate), sr = c.sampleRate;
  const modes = [[523, 0.05], [784, 0.04], [1175, 0.03], [1568, 0.02], [210, 0.05]];
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const u = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.35 * u); let v = lp * Math.pow(1 - u, 1.25);
      for (const [f, a] of modes) v += Math.sin(6.2832 * f * (1 + ch * 0.003) * i / sr) * a * Math.pow(1 - u, 2.2); d[i] = v * (i < 120 ? i / 120 : 1); }
    for (let r = 0; r < 9; r++) { const at = Math.floor(sr * (0.02 + r * 0.031 + Math.random() * 0.01 + ch * 0.004)); if (at < len) d[at] += (0.6 - r * 0.05) * (Math.random() < 0.5 ? -1 : 1); }
  }
  return b;
}
function placeBus() {
  if (S3.pb) return S3.pb; const c = AU.ctx; if (!c) return null;
  const pb = {};
  // the slap echo: a delay that rings back a few times, losing its highs each time round
  pb.eIn = gn(0); pb.dl = c.createDelay(1.5); pb.dl.delayTime.value = 0.4; pb.eLp = filt('lowpass', 2600, 0.4); pb.fb = gn(0.2); pb.eOut = gn(1);
  AU.sfxVerb.connect(pb.eIn); pb.eIn.connect(pb.dl); pb.dl.connect(pb.eLp); pb.eLp.connect(pb.fb); pb.fb.connect(pb.dl); pb.eLp.connect(pb.eOut); pb.eOut.connect(AU.sfxBus);
  // the space: a second, longer tail, a dark stone cave or a ringing temple hall (Version 42: phones get it too, shorter)
  if (c.createConvolver) { pb.cv = c.createConvolver(); pb.kind = 'cave'; pb.cv.buffer = caveImpulse(c, S3.phone ? 2.0 : 3.6); pb.cIn = gn(0); pb.cOut = gn(0.55); AU.sfxVerb.connect(pb.cIn); pb.cIn.connect(pb.cv); pb.cv.connect(pb.cOut); pb.cOut.connect(AU.sfxBus); }
  S3.pb = pb; return pb;
}
function soundPlace(id, phone) {
  if (phone != null) S3.phone = !!phone; S3.place = id;
  const c = AU.ctx; if (!c || !AU.sfxVerb) return; const pb = placeBus(); if (!pb) return;
  const base = String(id || '').replace(/(Night|Dusk|Fest|Clear|Dawn)$/, ''), cfg = PLACE[id] || PLACE[base] || [1, 0, [0, 0.4, 0.1]], t = c.currentTime; S3.cfg = cfg;
  const room = cfg[0] + (S3.phone ? cfg[1] * 0.45 : 0);
  if (AU.svo) AU.svo.gain.setTargetAtTime(0.5 * room, t, 0.4);
  pb.eIn.gain.setTargetAtTime(cfg[2][0] * 1.1, t, 0.4); pb.dl.delayTime.setTargetAtTime(cfg[2][1], t, 0.3); pb.fb.gain.setTargetAtTime(cfg[2][2], t, 0.3);
  // Version 42: a hall swaps the stone tail for a ringing one, while the send is faded right down so the swap is silent
  const hall = cfg[3] || 0, kind = hall > cfg[1] ? 'hall' : 'cave', lvl = Math.max(cfg[1], hall) * (S3.phone ? 0.8 : 1);
  if (pb.cIn) {
    if (kind !== pb.kind) { pb.kind = kind; const want = kind; pb.cIn.gain.cancelScheduledValues(t); pb.cIn.gain.setTargetAtTime(0, t, 0.05);
      setTimeout(() => { if (pb.kind !== want) return; try { pb.cv.buffer = want === 'hall' ? hallImpulse(c, S3.phone ? 2.0 : 3.2) : caveImpulse(c, S3.phone ? 2.0 : 3.6); } catch (e) {} pb.cIn.gain.setTargetAtTime(lvl, c.currentTime, 0.4); }, 400); }
    else pb.cIn.gain.setTargetAtTime(lvl, t, 0.4);
  }
}
// Version 42: muffle (0..1) everything Popo-Jijo hears, as when the river carries the boat up inside the falling water
function soundMuffle(k) {
  const c = AU.ctx; if (!c || !AU.sfxLp) return; k = Math.max(0, Math.min(1, k)); if (Math.abs(k - (S3.muf || 0)) < 0.01) return; S3.muf = k;
  AU.sfxLp.frequency.setTargetAtTime(20000 * Math.pow(650 / 20000, k), c.currentTime, 0.12);
}
// a waterfall's roar from where the water is; k is how loud the fall is (0 lets it fade out)
function waterSet(x, y, z, k) {
  const c = AU.ctx; if (!c || c.state !== 'running') return; let W = S3.water; const t = c.currentTime;
  if (!W) {
    if (!(k > 0)) return;
    const src = c.createBufferSource(); src.buffer = AU.noise; src.loop = true; src.playbackRate.value = 0.83;
    const lo = filt('lowpass', 900, 0.3), loG = gn(0.16), hi = filt('bandpass', 3800, 0.6), hiG = gn(0.05), bus = gn(0), pn = c.createStereoPanner ? c.createStereoPanner() : null;
    const lfo = osc('sine', 0.13, t), lfg = gn(160); lfo.connect(lfg); lfg.connect(lo.frequency);
    src.connect(lo); lo.connect(loG); loG.connect(bus); src.connect(hi); hi.connect(hiG); hiG.connect(bus);
    if (pn) { bus.connect(pn); pn.connect(AU.sfxBus); } else bus.connect(AU.sfxBus);
    const vs = gn(0); bus.connect(vs); vs.connect(AU.sfxVerb);
    src.start(t); lfo.start(t); W = S3.water = { src, lfo, lo, bus, pn, vs };
  }
  if (k > 0) S3.waterOff = 0;
  const dx = x - S3.x, dy = (y - S3.y) * 0.5, dz = z - S3.z, d = Math.hypot(dx, dy, dz), side = d > 0.05 ? (dx * S3.rx + dz * S3.rz) / d : 0;
  const lvl = Math.max(0, k || 0) / (1 + Math.max(0, d - 5) * 0.06) * (1 + (S3.muf || 0) * 0.8); W.lvl = lvl;
  W.bus.gain.setTargetAtTime(lvl, t, 0.25); W.vs.gain.setTargetAtTime(lvl * 0.25, t, 0.25);
  W.lo.frequency.setTargetAtTime(500 + 1500 / (1 + d * 0.04), t, 0.3);
  if (W.pn) W.pn.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)) * 0.7 * Math.min(1, d / 6), t, 0.2);
  if (!(k > 0)) { S3.waterOff += 1; if (S3.waterOff > 120) { try { W.src.stop(t + 0.5); W.lfo.stop(t + 0.5); } catch (e) {} setTimeout(() => { try { W.bus.disconnect(); W.vs.disconnect(); } catch (e) {} }, 900); S3.water = null; } }
}

/* Popo-Jijo's voice: a little "hup" on a jump, a puff on a dodge, panting after hard running or a fight,
   and a low growl that builds while Moon Cleave charges. p may be { rate, v } as above. */
Object.assign(SFX, {
  hup: (t, D, p) => { const r = _pr(p) * (0.94 + Math.random() * 0.12), v = _pv(p);
    tone(t, D, 'triangle', 520 * r, 760 * r, 0.05, 0.045 * v, 0.06); tone(t + 0.04, D, 'triangle', 760 * r, 560 * r, 0.06, 0.03 * v, 0.06);
    sweepNoise(t, D, 1800 * r, 1100 * r, 0.07, 0.035 * v, 'bandpass', 2.2, 0.05); },
  huff: (t, D, p) => { const r = _pr(p) * (0.95 + Math.random() * 0.1), v = _pv(p);
    sweepNoise(t, D, 1500 * r, 700 * r, 0.12, 0.09 * v, 'bandpass', 1.4, 0.05); tone(t, D, 'sine', 210 * r, 150 * r, 0.09, 0.03 * v, 0.04); },
  // one breath out and in, the dog way: a voiced "hah" then a short dry "hh"
  pant: (t, D, p) => { const r = _pr(p) * (0.97 + Math.random() * 0.06), v = _pv(p), n = (p && p.n) || 3, gap = (p && p.gap) || 0.19;
    for (let i = 0; i < n; i++) { const s = t + i * gap * 2, w = 1 - i * 0.12;
      sweepNoise(s, D, 1450 * r, 1150 * r, 0.11, 0.075 * v * w, 'bandpass', 2.2, 0.04); tone(s, D, 'triangle', 300 * r, 270 * r, 0.09, 0.012 * v * w, 0.02);
      sweepNoise(s + gap, D, 2300 * r, 1900 * r, 0.08, 0.04 * v * w, 'bandpass', 2.6, 0.03); } },
  whine: (t, D, p) => { const r = _pr(p), v = _pv(p), o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), lp = filt('lowpass', 2400, 1);
    o.type = 'triangle'; o.frequency.setValueAtTime(880 * r, t); o.frequency.linearRampToValueAtTime(1240 * r, t + 0.22); o.frequency.linearRampToValueAtTime(760 * r, t + 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * v, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(lp); lp.connect(g); out(g, D, 0.12); o.start(t); o.stop(t + 0.65); }
});
// a held growl that swells with the charge: growlStart(), growlLevel(0..1), growlStop()
function growlStart() {
  const c = AU.ctx; if (!c || c.state !== 'running' || S3.gr) return; const t = c.currentTime + 0.01, D = AU.SFX;
  const o = osc('sawtooth', 92, t), am = osc('sine', 27, t), amg = gn(0.5), body = gn(0.5), lp = filt('lowpass', 520, 2.2), g = gn(0);
  const src = c.createBufferSource(); src.buffer = AU.noise; src.loop = true; const nb = filt('bandpass', 620, 1.8), ng = gn(0.5);
  am.connect(amg); amg.connect(body.gain); o.connect(body); body.connect(lp); src.connect(nb); nb.connect(ng); ng.connect(lp);
  lp.connect(g); out(g, D, 0.12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.25);
  o.start(t); am.start(t); src.start(t); S3.gr = { o, am, src, lp, g, k: 0 };
}
function growlLevel(k) {
  const G = S3.gr; if (!G || !AU.ctx) return; const t = AU.ctx.currentTime; k = Math.max(0, Math.min(1, k)); if (Math.abs(k - G.k) < 0.02) return; G.k = k;
  G.g.gain.setTargetAtTime(0.05 + 0.09 * k, t, 0.12); G.lp.frequency.setTargetAtTime(520 + 900 * k, t, 0.15);
  G.o.frequency.setTargetAtTime(92 + 30 * k, t, 0.2); G.am.frequency.setTargetAtTime(27 + 9 * k, t, 0.2);
}
function growlStop() {
  const G = S3.gr; if (!G) return; S3.gr = null; const c = AU.ctx; if (!c) return; const t = c.currentTime;
  G.g.gain.cancelScheduledValues(t); G.g.gain.setTargetAtTime(0, t, 0.05);
  try { G.o.stop(t + 0.3); G.am.stop(t + 0.3); G.src.stop(t + 0.3); } catch (e) {}
}

/* Version 42: hits with weight.
   finalCrack: the blow itself, a dry crack and a ring that hangs in the silence.
   finalHit: after the breath, three great drums, a sub boom felt in the chest and the choir crying out on an open fifth.
   heavyThud: a layer under every big hit, a low body thump with a short crack on top, so the hit is felt and not just heard.
   bossStep: a giant's footfall, a deep thud with a little ground rattle.
   thunderFar: rolling thunder for a strike far off (the sound arrives after the flash). */
Object.assign(SFX, {
  finalCrack: (t, D) => { sweepNoise(t, D, 9000, 2400, 0.12, 0.5, 'highpass', 0.7, 0.3); tone(t, D, 'sine', 150, 42, 0.35, 0.5, 0.2); metal(t + 0.01, D, 1760, 0.12, 2.4); metal(t + 0.015, D, 2637, 0.08, 2.0); bell(t + 0.03, hz('A6'), 0.07, D, 2.6); },
  finalHit: (t, D) => { taiko(t, 1, D, true); taiko(t + 0.01, 0.9, D, true); taiko(t + 0.19, 0.8, D, true); taiko(t + 0.38, 0.9, D, true); subBoom(t, D);
    choir(t + 0.02, [hz('D3'), hz('A3'), hz('D4'), hz('A4')], 1.6, 0.16, D, 0.06); },
  heavyThud: (t, D, p) => { const v = _pv(p); tone(t, D, 'sine', 120, 44, 0.32, 0.36 * v, 0.12); tone(t, D, 'triangle', 220, 90, 0.12, 0.16 * v, 0.1); sweepNoise(t, D, 3600, 700, 0.07, 0.22 * v, 'bandpass', 0.9, 0.15); sweepNoise(t + 0.01, D, 600, 120, 0.3, 0.18 * v, 'lowpass', 0.8, 0.3); },
  bossStep: (t, D, p) => { const v = _pv(p); tone(t, D, 'sine', 70, 34, 0.5, 0.42 * v, 0.2); tone(t, D, 'triangle', 140, 60, 0.18, 0.14 * v, 0.15); sweepNoise(t, D, 500, 80, 0.45, 0.2 * v, 'lowpass', 0.9, 0.35); for (let i = 0; i < 4; i++) sweepNoise(t + 0.05 + i * 0.05, D, 2600, 1400, 0.04, 0.025 * v, 'bandpass', 2, 0.1); },
  // a vista: a slow breath of air and strings rising, with a few far bells as the name is brushed on
  // Version 48.6: a hidden treasure found: a soft koto run up the In scale (E F A B E), a warm low pad and one high bell; no flute, no brass, no bends
  secret: (t, D, p) => { const v = _pv(p); pad(t, [hz('E3'), hz('B3'), hz('E4')], 2.2, 0.03 * v, D); [329.63, 349.23, 440.0, 493.88, 659.26].forEach((f, i) => koto(t + i * 0.11, f, 0.1 * v, D, 1.6)); koto(t + 0.62, 523.25, 0.07 * v, D, 1.8); koto(t + 0.62, 659.26, 0.08 * v, D, 2.2); bell(t + 0.75, 1318.5, 0.035 * v, D, 2.6); },
  // a skill scroll learned: two soft koto notes and a bell in D yo
  // Version 49.6: one soft koto note (the Mistwood stone's carvings), and a little flutter of wings
  kotoNote: (t, D, p) => { const v = _pv(p); koto(t, (p && p.f) || 440, 0.1 * v, D, 1.6); },
  flutter: (t, D, p) => { const v = _pv(p); for (let i = 0; i < 7; i++) sweepNoise(t + i * 0.055, D, 900, 2200, 0.045, 0.05 * v * (1 - i * 0.1), 'bandpass', 1.6, 0.03); },
  scrollLearn: (t, D, p) => { const v = _pv(p); [293.66, 440.0, 587.33].forEach((f, i) => koto(t + i * 0.13, f, 0.09 * v, D, 1.4)); bell(t + 0.4, 880.0, 0.04 * v, D, 2.2); },
  vista: (t, D) => { pad(t, [hz('E3'), hz('B3'), hz('F#4'), hz('G#4')], 3.6, 0.035, D); sweepNoise(t, D, 300, 1800, 2.4, 0.04, 'bandpass', 0.6, 0.9); ['E5', 'B5', 'E6', 'F#6', 'B6'].forEach((n, i) => bell(t + 0.5 + i * 0.32, hz(n), 0.035 - i * 0.004, D, 3.2)); },
  // lava: a thick bubble rising and bursting, with a hiss of steam
  lavaBloop: (t, D, p) => { const v = _pv(p); tone(t, D, 'sine', 55, 110, 0.22, 0.22 * v, 0.2); tone(t + 0.18, D, 'sine', 90, 40, 0.3, 0.2 * v, 0.2); sweepNoise(t + 0.2, D, 1400, 300, 0.4, 0.12 * v, 'bandpass', 0.8, 0.3); sweepNoise(t + 0.25, D, 6000, 3000, 0.9, 0.035 * v, 'highpass', 0.5, 0.2); },
  thunderFar: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 900, 70, 3.6, 0.45 * v, 'lowpass', 0.7, 1); sweepNoise(t + 0.35, D, 500, 45, 3.0, 0.3 * v, 'lowpass', 0.7, 1); sweepNoise(t + 0.9, D, 300, 40, 2.4, 0.22 * v, 'lowpass', 0.7, 1); }
});

// a foe noticing Popo-Jijo, so the ears find it before the eyes do
Object.assign(SFX, {
  spot: (t, D, p) => { const k = (p && p.kind) || '', v = _pv(p);
    if (k === 'wisp') { tone(t, D, 'sine', 520, 1040, 0.35, 0.05 * v, 0.5); tone(t + 0.05, D, 'sine', 780, 1560, 0.3, 0.025 * v, 0.5); sweepNoise(t, D, 1800, 4200, 0.4, 0.035 * v, 'bandpass', 3, 0.5); }
    else if (k === 'lantern') { sweepNoise(t, D, 300, 1600, 0.28, 0.14 * v, 'bandpass', 0.9, 0.2); for (let i = 0; i < 5; i++) sweepNoise(t + 0.05 + i * 0.045, D, 2600, 1800, 0.02, 0.04 * v, 'bandpass', 2, 0.05); }
    else if (k === 'moth') { for (let i = 0; i < 6; i++) sweepNoise(t + i * 0.05, D, 900, 600, 0.04, 0.05 * v, 'bandpass', 1.5, 0.1); }
    else if (k === 'fox') { tone(t, D, 'triangle', 1350, 1900, 0.06, 0.05 * v, 0.1); tone(t + 0.07, D, 'triangle', 1900, 1200, 0.1, 0.04 * v, 0.2); }
    else if (k === 'samurai') { metal(t, D, 1400, 0.05 * v, 0.4); metal(t + 0.08, D, 1900, 0.035 * v, 0.35); tone(t + 0.02, D, 'sawtooth', 120, 95, 0.3, 0.035 * v, 0.1); }
    else if (k === 'straw') { for (let i = 0; i < 5; i++) sweepNoise(t + i * 0.035, D, 4200, 2600, 0.05, 0.04 * v, 'highpass', 0.8, 0.05); }
    else { sweepNoise(t, D, 600, 1500, 0.2, 0.07 * v, 'bandpass', 1.4, 0.2); } }
});
/* Version 47.5 (Chapters 15 and 16). All soft and in tune: the drum notes sit on the D yo notes of Narushima's song, the garden
   sounds on the F yo notes of Harusono's. No slides on any tuned note; only the drum skins drop in pitch the way a real drum does. */
Object.assign(SFX, {
  // a tuned island drum: a short taiko thump with a clean note on top, f in Hz
  drumHit: (t, D, p) => { const v = _pv(p), f = (p && p.f) || 293.66; taiko(t, 0.55 * v, D, false); tone(t, D, 'sine', f / 2, f / 2, 0.42, 0.22 * v, 0.2); tone(t, D, 'triangle', f, f, 0.16, 0.06 * v, 0.2); },
  // the great drum: two big taiko hits close together, with a felt low body
  drumBig: (t, D, p) => { const v = _pv(p); taiko(t, 0.9 * v, D, true); taiko(t + 0.01, 0.6 * v, D, true); tone(t, D, 'sine', 73.42, 73.42, 1.1, 0.3 * v, 0.3); sweepNoise(t, D, 700, 160, 0.6, 0.16 * v, 'lowpass', 0.9, 0.4); },
  // a drum wakes: three quick taiko, then a soft rising koto arpeggio in D yo (D E G A D)
  drumWake: (t, D, p) => { const v = _pv(p); [0, 0.12, 0.24].forEach((d, i) => taiko(t + d, (0.5 + i * 0.15) * v, D, i === 2)); [293.66, 329.63, 392.0, 440.0, 587.33].forEach((f, i) => koto(t + 0.34 + i * 0.09, f, 0.09 * v, D, 1.6)); bell(t + 0.8, 587.33, 0.05 * v, D, 2.2); },
  // Thunder Drum: a deep drum strike, a ground rumble and a bright bell on top (D and A, a clean fifth)
  thunderFin: (t, D, p) => { const v = _pv(p); taiko(t, 1 * v, D, true); taiko(t + 0.015, 0.8 * v, D, true); tone(t, D, 'sine', 73.42, 73.42, 1.3, 0.4 * v, 0.3); sweepNoise(t, D, 1200, 90, 0.9, 0.3 * v, 'lowpass', 0.8, 0.5); bell(t + 0.02, 587.33, 0.08 * v, D, 1.8); bell(t + 0.05, 880.0, 0.05 * v, D, 1.6); },
  // Petal Storm: a soft airy whoosh and a quick falling-then-rising koto run in F yo
  petalFin: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 900, 3200, 0.5, 0.14 * v, 'bandpass', 0.7, 0.4); [698.46, 587.33, 523.25, 698.46, 932.33].forEach((f, i) => koto(t + i * 0.07, f, 0.08 * v, D, 1.2)); bell(t + 0.4, 1046.5, 0.04 * v, D, 2); },
  // a cherry flowers: a warm swell of soft bells on an F yo chord (F A# C), no pitch movement
  bloom: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 500, 2400, 1.0, 0.08 * v, 'bandpass', 0.6, 0.6); [349.23, 466.16, 523.25, 698.46].forEach((f, i) => bell(t + 0.05 + i * 0.11, f, 0.06 * v, D, 2.6)); tone(t, D, 'sine', 174.61, 174.61, 1.6, 0.08 * v, 0.5); },
  // a grey shock ring rolling out across the floor: a low soft whoosh
  shockRing: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 260, 700, 0.5, 0.18 * v, 'bandpass', 0.8, 0.3); tone(t, D, 'sine', 98, 98, 0.4, 0.12 * v, 0.2); },
  // a whirl of dry leaves
  leafWhirl: (t, D, p) => { const v = _pv(p); sweepNoise(t, D, 600, 2200, 0.9, 0.12 * v, 'bandpass', 0.9, 0.4); for (let i = 0; i < 6; i++) sweepNoise(t + 0.08 + i * 0.09, D, 3800, 2200, 0.05, 0.03 * v, 'highpass', 0.8, 0.1); }
});
/* Version 47.6 test: real recorded taiko for Narushima's drums and the Thunder Drum (FluidR3 GM SoundFont by Frank Wen,
   CC BY 3.0): a deep boom (pitched down a little, with a light room), a centre hit and a rim "ka", trimmed into one small
   file. Until it has loaded, the made drum plays instead, so a hit is never silent. */
const TK = { url: 'score/taiko.mp3', bytes: null, buf: null, state: 'idle', at: [0.15, 2.55, 4.05], len: [2.2, 1.3, 0.16], on: null, gain: 1.55, boost: 1.7, harm: 0.9, subF: 180, subCut: -14, phBoost: 1.6, phone: (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })(), mBig: 1, mHit: 0.77, mShime: 0.49, mKa: 0.32 }; // m*: match the made drums' loudness (Version 47.6c) // Version 47.6b: Sean asked for the drums a little louder
function tkLoad() {
  if (TK.state === 'idle' && typeof fetch !== 'undefined') {
    TK.state = 'fetching';
    fetch(TK.url).then(r => { if (!r.ok) throw new Error('taiko ' + r.status); return r.arrayBuffer(); })
      .then(b => { TK.bytes = b; TK.state = 'fetched'; tkLoad(); }).catch(() => { TK.state = 'failed'; });
  }
  if (TK.state === 'fetched' && AU.ctx) {
    TK.state = 'decoding';
    const ok = b => { if (TK.state !== 'decoding') return; TK.buf = b; TK.bytes = null; TK.on = tkOnsets(b); TK.state = 'ready'; };
    const bad = () => { if (TK.state === 'decoding') TK.state = 'failed'; };
    try { const r = AU.ctx.decodeAudioData(TK.bytes, ok, bad); if (r && r.then) r.then(ok, bad); } catch (e) { bad(); }
  }
}
// decoders can add a few milliseconds of silence at the start, so find where each hit really begins
function tkOnsets(b) {
  const d = b.getChannelData(0), sr = b.sampleRate;
  return TK.at.map(a => {
    const i0 = Math.max(0, Math.floor((a - 0.1) * sr)), i1 = Math.min(d.length, Math.floor((a + 0.15) * sr));
    for (let i = i0; i < i1; i++) if (Math.abs(d[i]) > 0.02) return Math.max(0, i / sr - 0.002);
    return a;
  });
}
// k: 0 boom, 1 centre hit, 2 rim "ka"; rate: a bigger (below 1) or smaller drum; v: loudness
// o: { lift: louder than the made drum (default TK.gain), cut: stop ringing after this many seconds (a short shime) }
function tkPlay(t, D, k, v, rate, send, o) {
  if (TK.state !== 'ready') { tkLoad(); return false; }
  const c = AU.ctx, s = c.createBufferSource(), g = c.createGain();
  s.buffer = TK.buf; s.playbackRate.value = rate || 1; const lift = (o && o.lift != null ? o.lift : TK.gain) * (TK.boost || 1) * (TK.phone ? (o && o.lift != null ? 1.25 : TK.phBoost) : 1); g.gain.setValueAtTime(v * lift, t); // Version 47.6e: Sean asked for the taiko louder again (+3 dB everywhere)
  if (o && o.cut) g.gain.setTargetAtTime(0, t + o.cut, o.cut * 0.35);
  // a little lift where phone speakers can play the drum's body (they can't reach its lowest boom) and on the stick's crack
  const body = filt('peaking', 210, 1); body.gain.value = 2; const crack = filt('peaking', 2200, 0.9); crack.gain.value = 6; const pres = filt('peaking', 950, 1.1); pres.gain.value = 4; // phone speakers: more skin and slap, a little less sub that they can't play
  // Version 47.6e: on a phone the deep boom only pushes the mix down (its speaker can't play it), so trim it there and let the skin and crack through
  const sub = filt('lowshelf', TK.subF, 0.7); sub.gain.value = TK.phone ? TK.subCut : 0;
  s.connect(sub); sub.connect(body); body.connect(pres); pres.connect(crack); crack.connect(g); out(g, D, send == null ? 0.25 : send);
  // Version 47.6e: phone speakers can't play the drum's low boom, so its overtones are rebuilt above it (the ear hears the boom from them)
  if (!TK.curve) { const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(3.2 * x) / Math.tanh(3.2); } TK.curve = cv; }
  const lo = filt('lowpass', 220, 0.7), sh = c.createWaveShaper(), hi = filt('highpass', 380, 0.7), hg = c.createGain();
  sh.curve = TK.curve; sh.oversample = '2x'; hg.gain.value = TK.harm; s.connect(lo); lo.connect(sh); sh.connect(hi); hi.connect(hg); hg.connect(g);
  if (!(o && o.lift != null) && k !== 2) tkDuck(t, k === 0 ? 0.55 : 0.72, k === 0 ? 0.5 : 0.28);
  s.start(t, TK.on[k], TK.len[k]);
  return true;
}
// each island drum keeps its own size: the note it plays only nudges the pitch (a third of the way), so it still sounds like a drum
// Version 47.6e: the music dips for a moment under a struck taiko, so the drum stands out (own gain stage, after the music's own sting duck)
function tkDuck(t, depth, hold) {
  try {
    if (!AU.musicDuck || AU.musicDuck.context !== AU.ctx) return;
    if (!AU.tkDuck || AU.tkDuck.context !== AU.ctx) { const g = AU.ctx.createGain(); g.gain.value = 1; AU.musicDuck.connect(g); g.connect(AU.master); AU.musicDuck.disconnect(AU.master); AU.tkDuck = g; }
    const d = AU.tkDuck.gain, now = Math.max(t, AU.ctx.currentTime);
    d.cancelScheduledValues(now); d.setValueAtTime(Math.min(d.value, 1), now); d.linearRampToValueAtTime(depth, now + 0.015); d.setTargetAtTime(1, now + hold, 0.18);
  } catch (e) {}
}
const tkRate = f => Math.max(0.7, Math.min(1.35, Math.pow((f || 392) / 392, 1 / 3)));
const TK_SYN = { drumHit: SFX.drumHit, drumBig: SFX.drumBig, drumWake: SFX.drumWake, thunderFin: SFX.thunderFin };
Object.assign(SFX, {
  drumHit: (t, D, p) => {
    const v = _pv(p), f = (p && p.f) || 293.66;
    if (f < 200) { // a miss or a muffled drum: a dry rim "ka" and a dull small thump
      if (tkPlay(t, D, 2, 0.75 * v, 0.95, 0.12)) { tkPlay(t, D, 1, 0.35 * v, 0.8, 0.15); return; }
    } else if (tkPlay(t, D, 1, 0.72 * v, tkRate(f), 0.25)) return;
    TK_SYN.drumHit(t, D, p);
  },
  drumBig: (t, D, p) => {
    const v = _pv(p);
    if (tkPlay(t, D, 0, 0.95 * v, 1, 0.45)) { tkPlay(t + 0.004, D, 1, 0.3 * v, 0.85, 0.2); return; }
    TK_SYN.drumBig(t, D, p);
  },
  drumWake: (t, D, p) => {
    const v = _pv(p);
    if (TK.state === 'ready') {
      [0, 0.12, 0.24].forEach((d, i) => tkPlay(t + d, D, i === 2 ? 0 : 1, (0.5 + i * 0.15) * v, i === 2 ? 1 : 1.08 - i * 0.04, 0.25));
      [293.66, 329.63, 392.0, 440.0, 587.33].forEach((f, i) => koto(t + 0.34 + i * 0.09, f, 0.09 * v, D, 1.6)); bell(t + 0.8, 587.33, 0.05 * v, D, 2.2);
      return;
    }
    TK_SYN.drumWake(t, D, p);
  },
  thunderFin: (t, D, p) => {
    const v = _pv(p);
    if (tkPlay(t, D, 0, 1 * v, 1, 0.5)) {
      tkPlay(t + 0.03, D, 0, 0.55 * v, 0.9, 0.4); tkPlay(t, D, 1, 0.35 * v, 0.95, 0.2);
      sweepNoise(t, D, 1200, 90, 0.9, 0.2 * v, 'lowpass', 0.8, 0.5); bell(t + 0.02, 587.33, 0.08 * v, D, 1.8); bell(t + 0.05, 880.0, 0.05 * v, D, 1.6);
      return;
    }
    TK_SYN.thunderFin(t, D, p);
  }
});
/* Version 47.6g: Popo-Jijo's own bark, recorded by Sean. One real bark for each press of Bark, and three barks in a row
   for a big moment. Until the file has loaded, the made bark plays instead, so a bark is never silent. */
const BK = { url: 'score/bark.mp3', bytes: null, buf: null, state: 'idle', at: [0.1, 0.92], len: [0.44, 1.84], on: null, gain: 0.9 };
function bkLoad() {
  if (BK.state === 'idle' && typeof fetch !== 'undefined') {
    BK.state = 'fetching';
    fetch(BK.url).then(r => { if (!r.ok) throw new Error('bark ' + r.status); return r.arrayBuffer(); })
      .then(b => { BK.bytes = b; BK.state = 'fetched'; bkLoad(); }).catch(() => { BK.state = 'failed'; });
  }
  if (BK.state === 'fetched' && AU.ctx) {
    BK.state = 'decoding';
    const ok = b => { if (BK.state !== 'decoding') return; BK.buf = b; BK.bytes = null; const d = b.getChannelData(0), sr = b.sampleRate;
      BK.on = BK.at.map(a => { const i0 = Math.max(0, Math.floor((a - 0.08) * sr)), i1 = Math.min(d.length, Math.floor((a + 0.2) * sr)); for (let i = i0; i < i1; i++) if (Math.abs(d[i]) > 0.02) return Math.max(0, i / sr - 0.004); return a; });
      BK.state = 'ready'; };
    const bad = () => { if (BK.state === 'decoding') BK.state = 'failed'; };
    try { const r = AU.ctx.decodeAudioData(BK.bytes, ok, bad); if (r && r.then) r.then(ok, bad); } catch (e) { bad(); }
  }
}
// k: 0 one bark, 1 three barks; a phone speaker can't play the lowest part, so there the bark keeps its bright middle instead
function bkPlay(t, D, k, v, rate, send) {
  if (BK.state !== 'ready') { bkLoad(); return false; }
  const c = AU.ctx, s = c.createBufferSource(), g = c.createGain();
  s.buffer = BK.buf; s.playbackRate.value = rate || 1; g.gain.value = v * BK.gain * (TK.phone ? 1.25 : 1);
  const hp = filt('highpass', TK.phone ? 220 : 90, 0.7), pres = filt('peaking', 1800, 1); pres.gain.value = TK.phone ? 4 : 2;
  s.connect(hp); hp.connect(pres); pres.connect(g); out(g, D, send == null ? 0.16 : send);
  tkDuck(t, 0.72, k ? 1.7 : 0.3); // the music steps back a little so the bark is heard
  s.start(t, BK.on[k], BK.len[k] + 0.02);
  return true;
}
const BK_SYN = SFX.bark;
Object.assign(SFX, {
  // each press sounds a little different (a touch higher or lower, louder or softer), so repeats never sound copied
  bark: (t, D, p) => { const r = _pr(p) * (0.97 + Math.random() * 0.06), v = _pv(p) * (0.88 + Math.random() * 0.12); if (bkPlay(t, D, 0, v, r)) return; BK_SYN(t, D, p); },
  // Version 48.7 Thunder Bark: the charge is two soft koto notes in D yo (one per level, no bends); the release layers a deep taiko, a low rolling rumble and a bright bell under the real bark
  tbCharge: (t, D, p) => { const lv = (p && p.lv) || 1; koto(t, lv > 1 ? 440.0 : 293.66, 0.08, D, 1.0); if (lv > 1) bell(t + 0.05, 880.0, 0.03, D, 1.4); },
  thunderBark: (t, D, p) => { const lv = (p && p.lv) || 1; taiko(t + 0.04, 0.6 + lv * 0.15, D, true); sweepNoise(t + 0.02, D, 180, 60, 0.9, 0.1 + lv * 0.04, 'lowpass', 0.8, 0.3); sweepNoise(t + 0.05, D, 1200, 3600, 0.5, 0.05, 'bandpass', 0.7, 0.4); bell(t + 0.12, 587.33, 0.04, D, 1.8); if (lv > 1) bell(t + 0.2, 880.0, 0.035, D, 2.2); },
  barkBig: (t, D, p) => { const v = _pv(p); if (bkPlay(t, D, 1, v, _pr(p))) return; BK_SYN(t, D, p); BK_SYN(t + 0.62, D, { rate: 1.04 }); BK_SYN(t + 1.36, D, p); }
});
