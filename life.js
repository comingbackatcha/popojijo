'use strict';
/* Popo-Jijo: paw footsteps that change with the ground, and a living soundscape for every area.
   Everything here is synthesized live with Web Audio, so nothing extra downloads and nothing loops audibly:
   each area has a bed (wind, water, fire, room tone) that drifts on its own, plus small sounds (birds, crickets,
   chimes, drips, crackles) placed around the listener at random moments. */

/* ---------- paws ---------- */
// p: { s: surface, v: 0..1 loudness, land: true for the thump after a dash or a jump }
function pawStep(t, D, p) {
  p = p || {}; const s = p.s || 'stone', land = !!p.land, v = (p.v == null ? 0.8 : p.v) * (land ? 1.45 : 1.3) * (s === 'shadow' ? 2.2 : 1), r = 0.9 + Math.random() * 0.22;
  const low = (f, a, d) => tone(t, D, 'sine', f * r, f * r * 0.55, d, a * v, 0.02);
  if (land) { tone(t, D, 'sine', 120 * r, 48, 0.2, 0.11 * v, 0.06); sweepNoise(t, D, 700, 160, 0.16, 0.05 * v, 'lowpass', 0.8, 0.05); }
  switch (s) {
    case 'grass': // a soft brush of blades and a padded thud
      sweepNoise(t, D, 3400 * r, 1500 * r, 0.1, 0.04 * v, 'bandpass', 0.7, 0.02); low(150, 0.035, 0.06); break;
    case 'leaf': // the forest floor: a brush plus a few dry crackles
      sweepNoise(t, D, 3000 * r, 1300 * r, 0.1, 0.035 * v, 'bandpass', 0.7, 0.02); low(140, 0.03, 0.06);
      for (let i = 0; i < 3; i++) sweepNoise(t + 0.008 + Math.random() * 0.06, D, 5200, 3200, 0.018, 0.028 * v, 'highpass', 1, 0.02); break;
    case 'dirt': // packed earth: a dull pat with a little grit
      sweepNoise(t, D, 1300 * r, 600 * r, 0.06, 0.045 * v, 'bandpass', 1, 0.02); sweepNoise(t + 0.005, D, 4200, 2600, 0.03, 0.016 * v, 'highpass', 1, 0.01); low(130, 0.04, 0.07); break;
    case 'wood': // hollow planks
      tone(t, D, 'triangle', 380 * r, 280 * r, 0.08, 0.045 * v, 0.06); sweepNoise(t, D, 1100 * r, 700, 0.045, 0.035 * v, 'bandpass', 2, 0.04); low(150, 0.045, 0.09); break;
    case 'tile': // roof tiles: a clink and a click
      tone(t, D, 'triangle', 940 * r, 800 * r, 0.05, 0.025 * v, 0.05); sweepNoise(t, D, 3200 * r, 2200, 0.03, 0.04 * v, 'bandpass', 2.4, 0.03); low(180, 0.03, 0.05); break;
    case 'glass': // dark glass islands: a cool, ringing tap
      tone(t, D, 'sine', 1500 * r, 1460 * r, 0.12, 0.016 * v, 0.3); sweepNoise(t, D, 3600 * r, 2600, 0.025, 0.03 * v, 'bandpass', 2.4, 0.05); low(170, 0.03, 0.05); break;
    case 'snow': // a squeaky crunch in four little grains
      for (let i = 0; i < 4; i++) sweepNoise(t + i * 0.02 + Math.random() * 0.008, D, 2000 * r, 900, 0.03, 0.04 * v, 'lowpass', 0.9, 0.01);
      sweepNoise(t + 0.01, D, 4800, 3000, 0.06, 0.012 * v, 'bandpass', 3, 0.01); low(120, 0.03, 0.06); break;
    case 'wet': // wet stone: a click and a tiny splash
      sweepNoise(t, D, 2400 * r, 1600 * r, 0.035, 0.04 * v, 'bandpass', 1.8, 0.05); sweepNoise(t + 0.012, D, 6200, 2600, 0.08, 0.026 * v, 'highpass', 0.8, 0.05); low(190, 0.035, 0.05); break;
    case 'paper': // the ink world: a dry papery pat with a whisper of brush
      sweepNoise(t, D, 2200 * r, 900 * r, 0.06, 0.05 * v, 'bandpass', 1.1, 0.04); sweepNoise(t + 0.01, D, 5200, 3400, 0.04, 0.014 * v, 'highpass', 1, 0.03); low(150, 0.035, 0.06); break;
    case 'shadow': // a shadow bridge: a hush and a faint glint
      sweepNoise(t, D, 1300 * r, 500, 0.08, 0.03 * v, 'lowpass', 0.8, 0.1); tone(t, D, 'sine', 2600 * r, 2500 * r, 0.1, 0.006 * v, 0.4); break;
    default: // stone
      sweepNoise(t, D, 2500 * r, 1600 * r, 0.035, 0.05 * v, 'bandpass', 1.8, 0.05); low(210, 0.045, 0.06);
  }
}
Object.assign(SFX, { paw: pawStep });

/* ---------- the living soundscape ---------- */
const LIFE = { bus: null, beds: [], ev: [], name: null, tick: 0, pink: null, brown: null };
function lifeBuffers() {
  const c = AU.ctx; if (LIFE.pink) return;
  const n = c.sampleRate * 4;
  // pink noise (wind, water) and brown noise (rumble), each a few seconds that loop with soft ends
  const pk = c.createBuffer(1, n, c.sampleRate), pd = pk.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
  const br = c.createBuffer(1, n, c.sampleRate), bd = br.getChannelData(0); let last = 0;
  for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
  for (const d of [pd, bd]) { const f = 2000; for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[n - 1 - i] *= k; } }
  LIFE.pink = pk; LIFE.brown = br;
}
const rr = (a, b) => a + Math.random() * (b - a);
// a place to put one small sound: a random spot left or right, a little reverb
function lifeSpot(pan, wet) {
  const c = AU.ctx, g = gn(1); let p = null;
  if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan == null ? rr(-0.85, 0.85) : pan; g.connect(p); p.connect(LIFE.bus); } else g.connect(LIFE.bus);
  const D = { out: g, send: AU.sfxVerb };
  setTimeout(() => { try { g.disconnect(); if (p) p.disconnect(); } catch (e) {} }, 9000);
  return D;
}
/* a bed: looping noise through a filter, its loudness and colour drifting like weather. o: { buf, type, f, q, v, drift, fd, pan } */
function lifeBed(o) {
  const c = AU.ctx, t = c.currentTime, src = c.createBufferSource(); src.buffer = o.buf === 'brown' ? LIFE.brown : o.buf === 'white' ? AU.noise : LIFE.pink; src.loop = true;
  const f = filt(o.type || 'lowpass', o.f, o.q || 0.7), g = gn(0.0001); let tail = g;
  if (o.f2) { const f2 = filt(o.type2 || 'highpass', o.f2, o.q2 || 0.7); src.connect(f); f.connect(f2); f2.connect(g); } else { src.connect(f); f.connect(g); }
  if (c.createStereoPanner && o.pan) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); tail = p; }
  tail.connect(LIFE.bus); g.gain.linearRampToValueAtTime(o.v, t + 2.5);
  src.start(t, Math.random() * 3);
  const B = { src, f, g, o, next: t + rr(1, 3) };
  LIFE.beds.push(B); return B;
}
function bedDrift(B, now) {
  const o = B.o; if (!o.drift || now < B.next) return;
  // a gust: up, then down, at its own pace
  const k = 1 - o.drift + Math.random() * o.drift * 2, len = rr(o.slow ? 2.5 : 1.2, o.slow ? 6 : 3.5);
  B.g.gain.setTargetAtTime(Math.max(0.0001, o.v * k), now, len * 0.4);
  if (o.fd) B.f.frequency.setTargetAtTime(o.f * (1 - o.fd + Math.random() * o.fd * 2), now, len * 0.45);
  B.next = now + len;
}
/* ---- little living sounds ---- */
const CRIT = {
  // a songbird: a few quick gliding notes
  bird(t) {
    const D = lifeSpot(null, 0.3), base = rr(2600, 4200), n = 2 + Math.floor(Math.random() * 4), kind = Math.floor(Math.random() * 3);
    let s = t;
    for (let i = 0; i < n; i++) {
      const d = rr(0.05, 0.11), f0 = base * (kind === 0 ? 1 + i * 0.06 : kind === 1 ? (i % 2 ? 1.18 : 0.94) : 1.15 - i * 0.07), f1 = f0 * (kind === 2 ? 0.82 : rr(1.05, 1.35));
      tone(s, D, 'sine', f0, f1, d, rr(0.012, 0.022), 0.25); s += d + rr(0.02, 0.07);
    }
  },
  // a two-note call from further off, like a dove in the trees
  dove(t) { const D = lifeSpot(null), f = rr(520, 600); tone(t, D, 'sine', f, f * 0.96, 0.28, 0.018, 0.5); tone(t + 0.36, D, 'sine', f * 0.84, f * 0.8, 0.42, 0.016, 0.5); },
  // tap-tap-tap on a far trunk
  woodpecker(t) { const D = lifeSpot(null), n = 8 + Math.floor(Math.random() * 7), f = rr(900, 1300); for (let i = 0; i < n; i++) { const s = t + i * 0.055; sweepNoise(s, D, f * 1.6, f, 0.014, 0.025 * (1 - i / n * 0.5), 'bandpass', 3, 0.35); } },
  // one cricket: a burst of three to five pulses
  cricket(t, o) { const c = AU.ctx, D = o.D, f = o.f, n = o.n, g = c.createGain(), os = osc('sine', f, t); g.gain.setValueAtTime(0, t);
    for (let i = 0; i < n; i++) { const s = t + i * 0.034; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(o.v, s + 0.006); g.gain.linearRampToValueAtTime(0, s + 0.022); }
    os.connect(g); out(g, D, 0.15); os.start(t); os.stop(t + n * 0.034 + 0.05); },
  owl(t) { const D = lifeSpot(null), f = rr(330, 380); [0, 0.5, 0.78].forEach((d, i) => { tone(t + d, D, 'sine', f * (i ? 0.94 : 1), f * 0.9, i === 0 ? 0.45 : 0.3, 0.02, 0.6); sweepNoise(t + d, D, 500, 380, 0.3, 0.006, 'bandpass', 2, 0.5); }); },
  // a wind chime somewhere nearby
  chimes(t) { const D = lifeSpot(null), sc = ['D6', 'E6', 'G6', 'A6', 'B6', 'D7'], n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) bell(t + i * rr(0.18, 0.5), hz(sc[Math.floor(Math.random() * sc.length)]), rr(0.008, 0.016), D, 2.4); },
  // a distant temple bell, low and long
  temple(t) { const D = lifeSpot(rr(-0.4, 0.4)); bell(t, hz('D3'), 0.03, D, 7); bell(t, hz('A3'), 0.012, D, 5); },
  // a drip into still water, echoing
  drip(t) { const D = lifeSpot(null), f = rr(900, 1500); tone(t, D, 'sine', f, f * 1.9, 0.05, 0.022, 0.9); },
  // water burbling over stones
  burble(t) { const D = lifeSpot(rr(-0.6, 0.6)), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const f = rr(500, 1200), s = t + i * rr(0.04, 0.12); tone(s, D, 'sine', f, f * rr(1.4, 2), 0.04, 0.008, 0.2); } },
  // embers: a cluster of tiny crackles and the odd pop
  crackle(t) { const D = lifeSpot(null), n = 3 + Math.floor(Math.random() * 6); for (let i = 0; i < n; i++) sweepNoise(t + Math.random() * 0.35, D, rr(2500, 6000), 1500, rr(0.006, 0.018), rr(0.02, 0.05), 'highpass', 1, 0.2);
    if (Math.random() < 0.3) { sweepNoise(t, D, 1800, 500, 0.05, 0.07, 'bandpass', 1, 0.3); } },
  // lava bubbling up and bursting
  glug(t) { const D = lifeSpot(null), f = rr(70, 110); tone(t, D, 'sine', f, f * 1.8, 0.22, 0.05, 0.3); sweepNoise(t + 0.18, D, 900, 200, 0.18, 0.03, 'lowpass', 1, 0.3); },
  // a pine creaking in the cold
  creak(t) { const D = lifeSpot(null), f = rr(160, 240); tone(t, D, 'sawtooth', f, f * rr(0.8, 1.2), rr(0.4, 0.8), 0.006, 0.5); sweepNoise(t, D, 900, 700, 0.5, 0.008, 'bandpass', 6, 0.5); },
  // a hawk's high cry far below the cliffs
  hawk(t) { const D = lifeSpot(null), f = rr(2600, 3200); tone(t, D, 'triangle', f, f * 0.72, 0.9, 0.012, 0.8); tone(t, D, 'sine', f * 1.5, f * 1.08, 0.7, 0.004, 0.8); },
  // a distant roll of thunder
  thunder(t) { const D = lifeSpot(rr(-0.5, 0.5)); sweepNoise(t, D, 600, 50, 3.5, 0.12, 'lowpass', 0.7, 0.9); sweepNoise(t + 0.6, D, 300, 40, 2.8, 0.08, 'lowpass', 0.7, 0.9); },
  // a cold shimmer, high in the dark
  shimmer(t) { const D = lifeSpot(null), sc = ['E6', 'B6', 'F#7', 'E7'], f = hz(sc[Math.floor(Math.random() * sc.length)]); tone(t, D, 'sine', f, f * 1.01, 2.2, 0.006, 0.9); tone(t + 0.1, D, 'sine', f * 1.5, f * 1.51, 1.8, 0.003, 0.9); },
  // the observatory's old mechanism, ticking somewhere above
  tick(t) { const D = lifeSpot(rr(-0.3, 0.3)); for (let i = 0; i < 4; i++) { const s = t + i * 0.5; sweepNoise(s, D, i % 2 ? 2600 : 3200, 2000, 0.012, 0.018, 'bandpass', 4, 0.6); } },
  // a falling star whispering past, far away
  starfall(t) { const D = lifeSpot(null); sweepNoise(t, D, 7000, 2500, 1.4, 0.012, 'bandpass', 3, 0.6); bell(t + 1.2, hz('B6'), 0.006, D, 1.6); },
  // a frog by the canal
  frog(t) { const D = lifeSpot(null), n = 2 + Math.floor(Math.random() * 2), f = rr(180, 240); for (let i = 0; i < n; i++) { const s = t + i * 0.16; tone(s, D, 'square', f, f * 0.85, 0.08, 0.006, 0.2); } },
  // a brush stroke somewhere on the great scroll, as if an unseen painter were still at work
  brush(t) { const D = lifeSpot(null, 0.4); sweepNoise(t, D, 1800, 3600, 0.5, 0.012, 'bandpass', 1.5, 0.5); sweepNoise(t + 0.45, D, 3600, 1400, 0.3, 0.008, 'bandpass', 1.5, 0.5); },
  // a page of the scroll turning in a draught
  page(t) { const D = lifeSpot(null, 0.4); for (let i = 0; i < 4; i++) sweepNoise(t + i * rr(0.04, 0.08), D, rr(2400, 4200), 1500, 0.06, 0.012, 'bandpass', 1.2, 0.4); },
  // a single drop of ink falling into a pool, echoing
  inkdrip(t) { const D = lifeSpot(null, 0.8), f = rr(500, 800); tone(t, D, 'sine', f, f * 2.1, 0.07, 0.02, 0.9); tone(t + 0.02, D, 'sine', f * 0.5, f * 0.45, 0.2, 0.01, 0.9); },
  // the festival crowd: a ripple of happy voices and a laugh
  crowd(t) { const D = lifeSpot(rr(-0.7, 0.7), 0.3), n = 4 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const s = t + Math.random() * 0.9, f = rr(260, 520); tone(s, D, 'triangle', f, f * rr(0.85, 1.2), rr(0.1, 0.22), 0.006, 0.3); sweepNoise(s, D, f * 3, f * 2, 0.12, 0.004, 'bandpass', 3, 0.3); } },
  // festival drums from across the plaza
  taikoFar(t) { const D = lifeSpot(rr(-0.5, 0.5), 0.6); const pat = [0, 0.32, 0.48, 0.8, 1.12]; pat.forEach((d, i) => taiko(t + d, i === 0 ? 0.14 : 0.08, D, i === 0)); },
  // a far rocket bursting over the rooftops
  fwFar(t) { const D = lifeSpot(null, 0.6); taikoSyn(t, 0.06, D, true); for (let i = 0; i < 8; i++) sweepNoise(t + 0.1 + Math.random() * 0.9, D, rr(4000, 8000), 2500, 0.015, 0.008, 'highpass', 1, 0.5); },
  // the wind snapping a banner
  flap(t) { const D = lifeSpot(null); for (let i = 0; i < 3; i++) sweepNoise(t + i * rr(0.07, 0.13), D, 900, 400, 0.07, 0.03, 'bandpass', 1.2, 0.3); }
};
/* each area: its beds, and which little sounds turn up how often (average seconds between them) */
const LIFE_SCAPES = {
  village: { beds: [{ f: 900, v: 0.05, drift: 0.5, fd: 0.3 }, { buf: 'pink', type: 'bandpass', f: 2200, q: 0.6, v: 0.012, pan: -0.5, drift: 0.2 }], ev: { bird: 2.8, dove: 14, chimes: 18, temple: 55, frog: 22 } },
  night: { beds: [{ f: 600, v: 0.04, drift: 0.5, fd: 0.3, slow: true }, { type: 'bandpass', f: 2000, q: 0.6, v: 0.01, pan: 0.5, drift: 0.2 }], crickets: 4, ev: { owl: 16, chimes: 24, frog: 14 } },
  forest: { beds: [{ type: 'bandpass', f: 1400, q: 0.5, v: 0.06, drift: 0.6, fd: 0.35 }, { type: 'bandpass', f: 3400, q: 0.8, v: 0.014, drift: 0.7 }], ev: { bird: 2.2, dove: 9, woodpecker: 20, drip: 5 } },
  roofs: { beds: [{ f: 700, v: 0.06, drift: 0.6, fd: 0.4 }, { type: 'bandpass', f: 1800, q: 1.2, v: 0.012, drift: 0.8, fd: 0.3 }], crickets: 2, ev: { chimes: 10, flap: 9, owl: 30 } },
  fire: { beds: [{ buf: 'brown', f: 160, v: 0.09, drift: 0.3, slow: true }, { f: 500, v: 0.025, drift: 0.4 }], ev: { crackle: 0.9, glug: 6 } },
  snow: { beds: [{ type: 'bandpass', f: 600, q: 1.6, v: 0.07, drift: 0.7, fd: 0.5 }, { type: 'bandpass', f: 1500, q: 2.5, v: 0.02, drift: 0.8, fd: 0.4 }, { f: 300, v: 0.03, drift: 0.3 }], ev: { creak: 8, chimes: 40 } },
  heights: { beds: [{ type: 'bandpass', f: 500, q: 1.2, v: 0.08, drift: 0.7, fd: 0.45 }, { f: 2500, type: 'highpass', v: 0.008, drift: 0.6 }], ev: { hawk: 18, flap: 12, chimes: 30 } },
  storm: { beds: [{ type: 'bandpass', f: 450, q: 1.2, v: 0.09, drift: 0.7, fd: 0.5 }, { buf: 'white', type: 'highpass', f: 2500, v: 0.02, drift: 0.3 }], ev: { thunder: 11, flap: 7 } },
  water: { beds: [{ f: 800, v: 0.085, drift: 0.15, slow: true }, { buf: 'white', type: 'highpass', f: 3000, v: 0.025, drift: 0.2 }], crickets: 2, ev: { burble: 1.5, owl: 30 } },
  mirror: { beds: [{ buf: 'brown', f: 220, v: 0.05, drift: 0.3, slow: true }, { type: 'bandpass', f: 1600, q: 1, v: 0.008, drift: 0.6 }], crickets: 1, ev: { drip: 6, shimmer: 9, chimes: 26 } },
  void: { beds: [{ buf: 'brown', f: 140, v: 0.07, drift: 0.3, slow: true }, { type: 'bandpass', f: 900, q: 3, v: 0.006, drift: 0.7, fd: 0.4 }], ev: { shimmer: 6 } },
  meadow: { beds: [{ f: 900, v: 0.045, drift: 0.5, fd: 0.3, slow: true }, { type: 'bandpass', f: 2600, q: 0.6, v: 0.01, drift: 0.3 }], crickets: 3, ev: { starfall: 9, owl: 26 } },
  hall: { beds: [{ buf: 'brown', f: 180, v: 0.05, drift: 0.2, slow: true }, { type: 'bandpass', f: 700, q: 2, v: 0.006, drift: 0.5 }], ev: { tick: 7, drip: 9, shimmer: 18 } },
  sky: { beds: [{ type: 'bandpass', f: 550, q: 1, v: 0.12, drift: 0.7, fd: 0.45, slow: true }, { f: 2500, type: 'highpass', v: 0.007, drift: 0.6 }], ev: { shimmer: 5, starfall: 12 } },
  // Chapter 5: the quiet of a painted world (a soft paper room tone) and the Lantern Festival
  ink: { beds: [{ buf: 'brown', f: 260, v: 0.035, drift: 0.25, slow: true }, { type: 'bandpass', f: 1800, q: 0.7, v: 0.008, drift: 0.5, fd: 0.3 }], ev: { brush: 7, page: 13, inkdrip: 9, chimes: 24 } },
  festival: { beds: [{ f: 700, v: 0.04, drift: 0.5, fd: 0.3, slow: true }, { type: 'bandpass', f: 1400, q: 0.5, v: 0.02, drift: 0.6, fd: 0.4 }], crickets: 3, ev: { crowd: 4, taikoFar: 11, fwFar: 9, chimes: 15, frog: 20 } },
  // Chapter 8: a slow river under stilt houses at dusk, frogs in the reeds
  river: { beds: [{ f: 760, v: 0.06, drift: 0.2, slow: true }, { buf: 'pink', type: 'bandpass', f: 2400, q: 0.5, v: 0.011, drift: 0.3 }], crickets: 2, ev: { burble: 2.2, frog: 9, chimes: 20, dove: 26 } }
};
// the old ambience names still work: they map onto the new scenes
const LIFE_ALIAS = { forest: 'forest', village: 'village', roofs: 'roofs', bridge: 'water', chamber: 'hall', snow: 'snow', storm: 'storm' };
function lifeStop(fade) {
  const c = AU.ctx, t = c.currentTime;
  for (const B of LIFE.beds) { B.g.gain.cancelScheduledValues(t); B.g.gain.setTargetAtTime(0.0001, t, fade || 0.5); const s = B.src; setTimeout(() => { try { s.stop(); s.disconnect(); } catch (e) {} }, 4000); }
  LIFE.beds = []; LIFE.ev = []; LIFE.crick = [];
}
// replaces the old single-noise ambience: same name, same calls
function ambience(name) {
  if (!AU.ctx) { AMB.want = name; return; }
  const key = LIFE_SCAPES[name] ? name : LIFE_ALIAS[name];
  if (LIFE.name === key) return;
  const c = AU.ctx;
  if (!LIFE.bus) { LIFE.bus = gn(1); LIFE.bus.connect(AU.sfxBus); lifeBuffers(); setInterval(lifeTick, 90); }
  lifeStop(0.6); LIFE.name = key || null; AMB.name = name;
  const S = key && LIFE_SCAPES[key]; if (!S) return;
  for (const b of S.beds) lifeBed(b);
  const t = c.currentTime;
  for (const k in S.ev) LIFE.ev.push({ k, gap: S.ev[k], next: t + rr(0.6, Math.min(8, S.ev[k] * 1.2)) });
  // a few crickets, each with its own pitch, place and rhythm
  for (let i = 0; i < (S.crickets || 0); i++) LIFE.crick.push({ f: rr(4000, 5200), n: 3 + (i % 3), v: rr(0.005, 0.01), pan: rr(-0.9, 0.9), per: rr(0.45, 0.9), next: t + rr(0.5, 2), rest: 0 });
}
/* the weather's own sound, under whatever the place sounds like: rain hissing and pattering, wind gusting */
const WXS = { beds: null, rain: 0, wind: 0, next: 0 };
function weatherSound(rain, wind, night) {
  const c = AU.ctx; if (!c || c.state !== 'running' || !LIFE.bus) return;
  const now = c.currentTime; if (now < WXS.next) return; WXS.next = now + 0.4;
  if (!WXS.beds) {
    lifeBuffers();
    const mk = (o) => { const src = c.createBufferSource(); src.buffer = o.buf === 'white' ? AU.noise : o.buf === 'brown' ? LIFE.brown : LIFE.pink; src.loop = true;
      const f = filt(o.type, o.f, o.q || 0.7), g = gn(0.0001); src.connect(f); f.connect(g); g.connect(LIFE.bus); src.start(now, Math.random() * 3); return { src, f, g, o }; };
    WXS.beds = { hiss: mk({ buf: 'white', type: 'highpass', f: 2600 }), body: mk({ buf: 'pink', type: 'lowpass', f: 1100 }), roof: mk({ buf: 'pink', type: 'bandpass', f: 380, q: 0.8 }), gust: mk({ buf: 'pink', type: 'bandpass', f: 420, q: 1.1 }) };
  }
  const B = WXS.beds, wk = Math.max(0, wind - 1.05), gs = 0.75 + 0.5 * Math.sin(now * 0.37) * Math.sin(now * 0.13 + 1);
  B.hiss.g.gain.setTargetAtTime(Math.max(0.0001, rain * 0.045), now, 1.2);
  B.body.g.gain.setTargetAtTime(Math.max(0.0001, rain * 0.06), now, 1.2);
  B.roof.g.gain.setTargetAtTime(Math.max(0.0001, rain * 0.035), now, 1.4);
  B.gust.g.gain.setTargetAtTime(Math.max(0.0001, wk * 0.07 * gs), now, 0.9); B.gust.f.frequency.setTargetAtTime(380 + 260 * gs * Math.min(1, wk), now, 0.9);
  // big drops off the eaves, now and then
  if (rain > 0.2 && Math.random() < rain * 0.55) try { CRIT.drip(now + Math.random() * 0.35); } catch (e) {}
}
function lifeTick() {
  const c = AU.ctx; if (!c || c.state !== 'running' || !LIFE.name) return;
  const now = c.currentTime, ahead = now + 0.2;
  for (const B of LIFE.beds) bedDrift(B, now);
  for (const e of LIFE.ev) if (e.next < ahead) {
    if (e.next > now - 0.5) try { CRIT[e.k](Math.max(now + 0.01, e.next)); } catch (er) {}
    // gaps vary a lot, like real birds and drips: sometimes two close together, sometimes a long quiet
    e.next = Math.max(now, e.next) + e.gap * (Math.random() < 0.25 ? rr(0.15, 0.4) : rr(0.6, 1.9));
  }
  for (const k of LIFE.crick || []) if (k.next < ahead) {
    if (!k.D) k.D = { out: (() => { const g = gn(1); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = k.pan; g.connect(p); p.connect(LIFE.bus); } else g.connect(LIFE.bus); return g; })(), send: AU.sfxVerb };
    // a cricket sings for a while, then rests
    if (k.rest > 0) { k.rest--; k.next = Math.max(now, k.next) + k.per; continue; }
    if (k.next > now - 0.3) CRIT.cricket(Math.max(now + 0.01, k.next), k);
    k.next = Math.max(now, k.next) + k.per * rr(0.92, 1.08);
    if (Math.random() < 0.06) k.rest = 3 + Math.floor(Math.random() * 8);
  }
}
