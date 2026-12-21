'use strict';
/* Popo-Jijo: original score and sound effects, synthesized with Web Audio. */
const AU = { ctx: null, on: true, music: 0.75, sfx: 0.85, paused: false };
(function () { try { const p = JSON.parse(localStorage.getItem('pj-audio') || 'null'); if (p) Object.assign(AU, p); } catch (e) {} AU.on = AU.on !== false; AU.paused = false; })(); // Version 42 (Sean asked): a mute is remembered between visits
function audioSavePrefs() { try { localStorage.setItem('pj-audio', JSON.stringify({ on: AU.on, music: AU.music, sfx: AU.sfx })); } catch (e) {} }

function makeImpulse(c, dur, decay) {
  const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 40 ? i / 40 : 1);
  }
  return b;
}

function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  let c; try { c = new AC(); } catch (e) { return; }
  AU.ctx = c;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.25;
  AU.master = c.createGain(); AU.master.gain.value = AU.on ? 0.95 : 0;
  // speaker-safe master: trim inaudible rumble, glue with the compressor, then a brick-wall limiter so it plays loud without clipping
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 32; hp.Q.value = 0.7;
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
  AU.master.connect(hp); hp.connect(comp); comp.connect(lim); lim.connect(c.destination);
  AU.musicBus = c.createGain(); AU.musicBus.gain.value = AU.music * 0.6;
  // a ducker after the music bus, so the power moves can push all music down without touching the volume setting
  AU.musicDuck = c.createGain(); AU.musicDuck.gain.value = 1; AU.musicBus.connect(AU.musicDuck); AU.musicDuck.connect(AU.master);
  AU.sfxBus = c.createGain(); AU.sfxBus.gain.value = AU.sfx; AU.sfxLp = c.createBiquadFilter(); AU.sfxLp.type = 'lowpass'; AU.sfxLp.frequency.value = 20000; AU.sfxLp.Q.value = 0.5; AU.sfxBus.connect(AU.sfxLp); AU.sfxLp.connect(AU.master); // Version 42: a muffle for being inside the falling water
  // two halls: a big one for the score, a smaller room for effects
  const mv = c.createConvolver(); mv.buffer = makeImpulse(c, 3.4, 2.4);
  AU.musicVerb = c.createGain(); AU.musicVerb.connect(mv);
  const mvo = c.createGain(); mvo.gain.value = 0.7; mv.connect(mvo); mvo.connect(AU.musicBus);
  const sv = c.createConvolver(); sv.buffer = makeImpulse(c, 1.6, 3);
  AU.sfxVerb = c.createGain(); AU.sfxVerb.connect(sv);
  const svo = c.createGain(); svo.gain.value = 0.5; sv.connect(svo); svo.connect(AU.sfxBus); AU.svo = svo;
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = nb;
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.2); }
  AU.curve = curve;
  AU.SFX = { out: AU.sfxBus, send: AU.sfxVerb };
  setTimeout(() => { try { if (typeof tkLoad === 'function') tkLoad(); if (typeof bkLoad === 'function') bkLoad(); } catch (e) {} }, 0); // Version 47.6c: the recorded taiko, for every drum in the game
  scoreDecode();
  setInterval(() => { musicTick(); try { liveTick(); } catch (e) {} }, 30);
  if (MUS.want) { const w = MUS.want; MUS.want = null; playSong(w); }
  if (AMB.want) { const w = AMB.want; AMB.want = null; ambience(w); }
}
/* ---------- waking the sound on phones ----------
   iPhones keep Web Audio silent until a tap, and silent while the ring switch is on unless the page
   is a media player. So each tap: wake the context, ask for the "playback" session where supported,
   and keep a looping silent <audio> element playing, which moves the page onto the media channel. */
let SILENT_EL = null, UNLOCK_CHIMED = false;
function silentWavURI() {
  const sr = 8000, n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b[44 + i] = 128;
  let bin = ''; for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return 'data:audio/wav;base64,' + btoa(bin);
}
function unlockAudio(chime) {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    if (!SILENT_EL && typeof Audio !== 'undefined') {
      const a = new Audio(); a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', ''); a.loop = true; a.preload = 'auto';
      a.src = silentWavURI(); SILENT_EL = a;
    }
    if (SILENT_EL && SILENT_EL.paused && AU.on) { const r = SILENT_EL.play(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) {}
  audioInit();
  const c = AU.ctx; if (!c) return;
  if (c.state !== 'running') { try { const r = c.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  // a tiny buffer started inside the tap also wakes older Safari
  try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
  if (chime && !UNLOCK_CHIMED && AU.on) { UNLOCK_CHIMED = true; const t = c.currentTime + 0.03; bell(t, hz('A5'), 0.16, AU.SFX, 1.6); bell(t + 0.09, hz('E6'), 0.1, AU.SFX, 1.6); }
}
function audioApply() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime;
  // Version 42: the pause menu fades everything out, and Resume brings it back unless the player muted
  AU.master.gain.setTargetAtTime(AU.on && !AU.paused ? 0.95 : 0, t, AU.paused ? 0.12 : 0.05);
  AU.musicBus.gain.setTargetAtTime(AU.music * 0.6, t, 0.05);
  AU.sfxBus.gain.setTargetAtTime(AU.sfx, t, 0.05);
}

/* ---------- building blocks ---------- */
function osc(type, f, t) { const o = AU.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); return o; }
function gn(v) { const g = AU.ctx.createGain(); g.gain.value = v; return g; }
function filt(type, f, q) { const b = AU.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
function noise(t, dur) { const s = AU.ctx.createBufferSource(); s.buffer = AU.noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s; }
function out(node, D, send) { node.connect(D.out); if (send) { const s = gn(send); node.connect(s); s.connect(D.send); } }
function adsr(g, t, a, peak, dec, sus, hold, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + dec);
  g.gain.setValueAtTime(Math.max(0.0001, sus), t + Math.max(a + dec, hold));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + dec, hold) + rel);
  return t + Math.max(a + dec, hold) + rel;
}

/* ---------- instruments ---------- */
// breathy bamboo flute: sine + soft triangle overtone, scooped attack, delayed vibrato, breath noise
function flute(t, f, dur, v, D) {
  const c = AU.ctx, g = c.createGain();
  const end = adsr(g, t, 0.06, v, 0.12, v * 0.82, dur, 0.22);
  const lp = filt('lowpass', Math.min(6000, f * 4.5), 0.5);
  const o1 = osc('sine', f, t), o2 = osc('triangle', f * 2, t), g2 = gn(0.1);
  [o1, o2].forEach(o => { o.detune.setValueAtTime(-45, t); o.detune.linearRampToValueAtTime(0, t + 0.1); });
  const lfo = osc('sine', 5.2, t), lg = c.createGain();
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
  lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.6, dur * 0.8));
  lfo.connect(lg); lg.connect(o1.frequency);
  const br = noise(t, end - t), bp = filt('bandpass', f * 1.2, 2.2), bg = c.createGain();
  adsr(bg, t, 0.03, v * 0.5, 0.15, v * 0.12, dur, 0.15);
  br.connect(bp); bp.connect(bg); bg.connect(g);
  o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
  out(g, D, 0.45);
  [o1, o2, lfo].forEach(o => { o.start(t); o.stop(end + 0.05); });
}
// plucked zither
function koto(t, f, v, D, dur) {
  dur = dur || 1.4;
  const c = AU.ctx, g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
  g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = filt('lowpass', 5200, 3); lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.35);
  const o1 = osc('sawtooth', f, t), o2 = osc('triangle', f, t), o3 = osc('sine', f * 3, t), g3 = gn(0.12), g1 = gn(0.45);
  [o1, o2].forEach(o => { o.detune.setValueAtTime(28, t); o.detune.exponentialRampToValueAtTime(1, t + 0.05); });
  o1.connect(g1); g1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g);
  out(g, D, 0.3);
  [o1, o2, o3].forEach(o => { o.start(t); o.stop(t + dur + 0.05); });
}
// string pad: detuned saws, slow swell
function pad(t, freqs, dur, v, D) {
  const c = AU.ctx, g = c.createGain();
  const end = adsr(g, t, Math.min(0.7, dur * 0.4), v, 0.3, v * 0.8, dur, 0.9);
  const lp = filt('lowpass', 1100, 0.7);
  const lfo = osc('sine', 0.18, t), lg = gn(350); lfo.connect(lg); lg.connect(lp.frequency);
  freqs.forEach((f, i) => {
    [-9, 9].forEach(dt => { const o = osc('sawtooth', f, t); o.detune.value = dt + (i % 2 ? 3 : -3); const og = gn(1 / freqs.length / 2); o.connect(og); og.connect(lp); o.start(t); o.stop(end + 0.05); });
  });
  lp.connect(g); out(g, D, 0.6);
  lfo.start(t); lfo.stop(end + 0.05);
}
// warm horn section for heroic swells and boss stabs
function horn(t, freqs, dur, v, D, bright) {
  const c = AU.ctx, g = c.createGain();
  const end = adsr(g, t, 0.04, v, 0.25, v * 0.6, dur, 0.3);
  const lp = filt('lowpass', 400, 1.2);
  lp.frequency.setValueAtTime(350, t); lp.frequency.linearRampToValueAtTime(bright || 2200, t + 0.07); lp.frequency.exponentialRampToValueAtTime((bright || 2200) * 0.4, t + 0.5);
  freqs.forEach(f => {
    ['sawtooth', 'square'].forEach((ty, k) => { const o = osc(ty, f, t); o.detune.value = k ? 6 : -6; const og = gn(k ? 0.18 / freqs.length : 0.4 / freqs.length); o.connect(og); og.connect(lp); o.start(t); o.stop(end + 0.05); });
  });
  lp.connect(g); out(g, D, 0.4);
}
function bass(t, f, dur, v, D) {
  const c = AU.ctx, g = c.createGain();
  const end = adsr(g, t, 0.008, v, 0.18, v * 0.55, dur, 0.12);
  const lp = filt('lowpass', 520, 1.5);
  const o1 = osc('triangle', f, t), o2 = osc('sine', f / 2, t), g2 = gn(0.7), o3 = osc('sawtooth', f, t), g3 = gn(0.12);
  o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); out(g, D, 0.05);
  [o1, o2, o3].forEach(o => { o.start(t); o.stop(end + 0.05); });
}
// Version 47.6c: every taiko, shime and rim "ka" in the game plays the recorded drum once it has loaded (sfx3d.js keeps it);
// the made drum below stands in until then. lift: how much louder than the made drum (sound effects 1.55, music 1.25)
function taiko(t, v, D, big, lift) {
  if (typeof tkPlay === 'function' && tkPlay(t, D, big ? 0 : 1, v * (big ? TK.mBig : TK.mHit), big ? 1 : 1.05, big ? 0.5 : 0.3, { lift })) return;
  taikoSyn(t, v, D, big);
}
// big festival drum (made)
function taikoSyn(t, v, D, big) {
  const c = AU.ctx, f0 = big ? 58 : 82;
  const o = osc('sine', f0 * 1.9, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + (big ? 0.5 : 0.3));
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 1.3 : 0.6));
  const o2 = osc('triangle', f0 * 2.7, t); o2.frequency.exponentialRampToValueAtTime(f0 * 1.2, t + 0.2); const g2 = c.createGain();
  g2.gain.setValueAtTime(v * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); // body that small speakers can play
  const n = noise(t, 0.2), bp = filt('bandpass', big ? 500 : 800, 0.9), ng = c.createGain();
  ng.gain.setValueAtTime(v * 0.7, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g); o2.connect(g2); g2.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g);
  out(g, D, big ? 0.5 : 0.3);
  o.start(t); o.stop(t + 1.4); o2.start(t); o2.stop(t + 0.36);
}
function shime(t, v, D, lift) {
  if (typeof tkPlay === 'function' && tkPlay(t, D, 1, v * TK.mShime, 1.9, 0.2, { lift, cut: 0.14 })) return;
  const c = AU.ctx, o = osc('sine', 560, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.07);
  const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  const n = noise(t, 0.05), hp = filt('highpass', 2500), ng = c.createGain(); ng.gain.setValueAtTime(v * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  o.connect(g); n.connect(hp); hp.connect(ng); ng.connect(g); out(g, D, 0.2); o.start(t); o.stop(t + 0.2);
}
function ka(t, v, D, lift) {
  if (typeof tkPlay === 'function' && tkPlay(t, D, 2, v * TK.mKa, 1, 0.1, { lift })) return;
  const n = noise(t, 0.05), bp = filt('bandpass', 3200, 1.4), g = AU.ctx.createGain();
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  n.connect(bp); bp.connect(g); out(g, D, 0.15);
}
function bell(t, f, v, D, dur) {
  dur = dur || 2;
  [[1, 1], [2.76, 0.45], [5.4, 0.2], [8.9, 0.08]].forEach(([r, a]) => {
    const o = osc('sine', f * r, t), g = AU.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / r ** 0.4);
    o.connect(g); out(g, D, 0.5); o.start(t); o.stop(t + dur + 0.1);
  });
}
function swell(t, dur, v, D) {
  const n = noise(t, dur), hp = filt('highpass', 2000), g = AU.ctx.createGain();
  hp.frequency.setValueAtTime(800, t); hp.frequency.exponentialRampToValueAtTime(6000, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
  n.connect(hp); hp.connect(g); out(g, D, 0.5);
}

/* ---------- notation ---------- */
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function hz(n) { const m = n.match(/^([A-G][#b]?)(-?\d)$/); const midi = 12 * (+m[2] + 1) + NOTE[m[1]]; return 440 * Math.pow(2, (midi - 69) / 12); }
const CHORD = {
  D: ['D3', 'F#3', 'A3', 'D4'], Bm: ['B2', 'D3', 'F#3', 'B3'], G: ['G2', 'B2', 'D3', 'G3'], A: ['A2', 'C#3', 'E3', 'A3'],
  Em: ['E3', 'G3', 'B3', 'E4'], 'F#m': ['F#2', 'A2', 'C#3', 'F#3'],
  Dm: ['D3', 'F3', 'A3', 'D4'], Bb: ['Bb2', 'D3', 'F3', 'Bb3'], Gm: ['G2', 'Bb2', 'D3', 'G3'], Eb: ['Eb3', 'G3', 'Bb3', 'Eb4'],
  Asus: ['A2', 'D3', 'E3', 'A3'], Dsus: ['D3', 'G3', 'A3', 'D4'], C: ['C3', 'E3', 'G3', 'C4'], F: ['F2', 'A2', 'C3', 'F3'], Am: ['A2', 'C3', 'E3', 'A3']
};
const CHZ = {}; for (const k in CHORD) CHZ[k] = CHORD[k].map(hz);
function parseMel(s) {
  let step = 0; const ev = {};
  for (const tok of s.trim().split(/\s+/)) {
    const [n, d] = tok.split(':'); const dur = (+d || 1) * 2;
    if (n !== '-') (ev[step] = ev[step] || []).push({ d: dur, f: hz(n) });
    step += dur;
  }
  return { ev, len: step };
}

/* ---------- the score (all original) ---------- */
const SONGS = {
  // Opening theme: "Dawn Must Rise" - taiko build, soaring flute and horns, D minor lifting to D major
  title: {
    bpm: 88, full: true, hornAll: true, swellBars: [3, 11],
    chords: ['Dm', 'Bb', 'Gm', 'Asus', 'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'Asus', 'Bb', 'C', 'D', 'Asus A'],
    mel: '-:8 -:8 -:8 -:4 A4:2 D5:2 ' +
      'F5:4 E5:2 D5:2 F5:3 G5:1 A5:4 C6:4 A5:2 F5:2 G5:6 E5:1 G5:1 ' +
      'A5:4 F5:2 D5:2 D6:4 C6:2 Bb5:2 A5:3 G5:1 F5:2 G5:2 A5:6 A4:1 D5:1 ' +
      'F5:2 G5:2 A5:2 Bb5:2 C6:2 Bb5:2 A5:2 G5:2 F#5:2 A5:2 D6:4 E6:4 C#6:2 A5:2',
    lead: 'flute', leadV: 0.21, harm: 0.75, arp: '0.2.3.2.1.2.3.2.', arpV: 0.055, bass: 'R.......r...5...', bassV: 0.27,
    pad: 0.065, horn: [], hornV: 0.075, hornBright: 2600,
    drums: ['O...............', 'O.......o.......', 'O.......O...o...', 'O...o...O.o.o.oo',
      'O.....o.o...O.s.', 'o..o..o.s.k.o...', 'O.....o.o...O.s.', 'o..o..o.s.k.o.ss',
      'O.....o.o...O.s.', 'o..o..o.s.k.o...', 'O.....o.o...O.s.', 'O.o.O.o.O.o.osss',
      'O.....o.O.....o.', 'O.o.O.o.O.o.osss', 'O.....s.o.k.o...', 'O.o.o.o.ossososs']
  },
  // Main theme: "Razorwatch" - heroic, D major pentatonic
  hero: {
    bpm: 100, chords: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G A', 'D'],
    mel: 'A4:2 D5:2 E5:2 F#5:2 A5:4 F#5:2 E5:2 D5:2 E5:2 G5:3 F#5:1 E5:6 -:2 A4:2 D5:2 E5:2 A5:2 B5:4 A5:2 F#5:2 G5:2 F#5:2 E5:3 F#5:1 D5:6 -:2',
    lead: 'flute', leadV: 0.2, harm: 0.75, arp: '0.2.3.2.1.2.3.2.', arpV: 0.07, bass: 'R...r.5.R...r.o.', bassV: 0.26,
    pad: 0.05, horn: [0, 4], hornV: 0.06,
    drums: ['O.....s.o.k.o...', 'o...s.s.o.k.o.s.', 'O.....s.o.k.o...', 'o.s.o.s.o.ssosss']
  },
  // Moonlit village: gentle, D in-scale
  village: {
    bpm: 84, chords: ['Dm', 'Bb', 'Gm', 'Asus', 'Dm', 'Bb', 'Gm', 'Dm'],
    mel: 'D5:1 A4:1 Bb4:1 A4:1 G4:2 A4:2 Bb4:2 D5:2 Eb5:3 D5:1 G4:2 A4:1 Bb4:1 D5:2 Bb4:2 A4:6 -:2 D5:2 Eb5:2 G5:2 Eb5:1 D5:1 D5:2 Bb4:2 A4:2 G4:2 A4:2 Bb4:1 A4:1 G4:2 Eb4:2 D4:6 -:2',
    lead: 'koto', leadV: 0.2, harm: 0, arp: '0...2...1...3...', arpV: 0.06, bass: 'R.......5.......', bassV: 0.2,
    pad: 0.045, flute2: 'A5:8 G5:8 D5:8 E5:8 A5:8 Bb5:8 G5:8 A5:8', flute2V: 0.07,
    drums: ['o.......k.......', '........k...k...']
  },
  // Mistwood: mysterious, sparse, long flute lines over a drone
  forest: {
    bpm: 70, chords: ['Dsus', 'Dm', 'Bb', 'Gm', 'Dsus', 'Dm', 'Eb', 'Dsus'],
    mel: 'D5:6 Eb5:2 D5:8 A4:4 Bb4:2 A4:2 G4:8 Bb4:4 A4:2 G4:2 A4:8 Eb5:4 D5:2 A4:2 D5:8',
    lead: 'flute', leadV: 0.17, harm: 0, arp: '0.......2.....3.', arpV: 0.05, bass: 'R...............', bassV: 0.16,
    pad: 0.06, drums: ['O...............', '................', '........o.......', '................']
  },
  // Crumbling bridge: tense, driving ostinato
  dungeon: {
    bpm: 122, chords: ['Dm', 'Dm', 'Eb', 'Dm', 'Gm', 'Bb', 'Gm', 'Asus'],
    mel: 'D5:1 D5:1 Eb5:2 D5:1 A4:1 Bb4:2 A4:4 G4:2 A4:2 D5:1 D5:1 Eb5:2 G5:2 Eb5:2 D5:6 -:2 Bb4:2 A4:2 G4:2 Eb4:2 D4:4 Eb4:2 G4:2 A4:2 Bb4:2 A4:2 G4:2 A4:6 -:2',
    lead: 'koto', leadV: 0.2, harm: 0.75, arp: '0000202000002020', arpV: 0.045, bass: 'rrrrrrbrrrrrrrbr', bassV: 0.24,
    pad: 0.04, horn: [0], hornV: 0.05,
    drums: ['o..o..o.s.k.o.k.', 'o..o..o.s.k.oss.', 'o..o..o.s.k.o.k.', 'O..o..o.s.ssosss']
  },
  // Boss: Ashen Warden - fast, heavy, screaming flute
  boss: {
    bpm: 146, chords: ['Dm', 'Gm', 'Dm', 'Eb', 'Gm', 'Eb', 'Bb', 'Asus'],
    mel: 'D6:2 A5:2 Bb5:2 A5:2 G5:2 A5:2 Eb5:4 D6:2 A5:2 Bb5:2 D6:2 Eb6:6 D6:2 Bb5:2 A5:2 G5:2 A5:2 Bb5:2 A5:2 G5:2 Eb5:2 D5:2 Eb5:2 G5:2 A5:2 D6:8',
    lead: 'flute', leadV: 0.15, harm: 0.75, arp: '0202020202020202', arpV: 0.04, bass: 'rrrbrrrbrrrbrrro', bassV: 0.27,
    pad: 0.035, horn: [0, 6, 10], hornV: 0.09, hornBright: 3200,
    drums: ['O.o.o.s.O.o.k.ss', 'O.o.o.s.O.o.k.oo', 'O.o.o.s.O.o.k.ss', 'O.ososssO.oossss']
  },
  // Dragon: Emberfang - fastest, heaviest, horns on every other bar, screaming high flute
  dragon: {
    bpm: 160, full: true, swellBars: [7, 15],
    chords: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Eb', 'Bb', 'Asus', 'Gm', 'Bb', 'Dm', 'Eb', 'Gm', 'Bb', 'Asus', 'A'],
    mel: 'D5:2 F5:2 A5:4 G5:1 F5:1 E5:2 D5:4 F5:2 Bb5:2 A5:2 G5:2 E5:2 G5:2 C6:4 D6:3 C6:1 A5:2 F5:2 G5:2 Bb5:2 Eb6:4 D6:2 C6:2 Bb5:2 F5:2 A5:6 -:2 G5:2 Bb5:2 D6:4 F6:2 D6:2 Bb5:4 A5:2 D6:2 F6:2 E6:2 Eb6:4 D6:2 Bb5:2 G5:2 A5:2 Bb5:2 D6:2 F6:3 Eb6:1 D6:2 Bb5:2 A5:2 D6:2 E6:4 C#6:4 A5:4',
    lead: 'flute', leadV: 0.15, harm: 0.75, arp: '0202030202020302', arpV: 0.04, bass: 'rrorrrorrrorrbro', bassV: 0.29,
    pad: 0.04, horn: [0, 2, 4, 6], hornV: 0.095, hornBright: 3400,
    drums: ['O.o.O.o.s.O.oss.', 'O.o.O.o.s.O.osss', 'O.o.O.o.s.O.oss.', 'O.oOo.oOO.ososss']
  },
  // Victory fanfare (plays once, then the main theme)
  fanfare: {
    bpm: 92, once: true, then: 'hero', chords: ['D', 'G', 'D', 'A D'],
    mel: 'A4:1 D5:1 F#5:1 A5:5 B5:2 A5:2 G5:2 E5:2 F#5:2 G5:2 A5:2 E5:2 D5:8',
    lead: 'flute', leadV: 0.24, harm: 0.75, arp: '0123', arpV: 0.06, bass: 'R.......R.......', bassV: 0.26,
    pad: 0.06, horn: [0, 8], hornV: 0.09,
    drums: ['O.......o.o.....', 'O.......o.o.....', 'O.......o.o.....', 'O...o...O.......']
  }
};
SONGS.frost = SONGS.forest; SONGS.cliffs = SONGS.hero; // synth stand-ins while the Chapter 2 recordings load
SONGS.moonless = SONGS.forest; SONGS.falls = SONGS.dungeon; // and for Chapter 3
SONGS.starfall = SONGS.dungeon; // a stand-in for Chapter 4 until its recording loads
SONGS.peak = SONGS.dungeon; // and for Ember Peak
SONGS.ch9 = SONGS.village; SONGS.ch10 = SONGS.hero; SONGS.ch11 = SONGS.forest; SONGS.ch12 = SONGS.village; SONGS.ch13 = SONGS.forest; SONGS.ch14 = SONGS.village; SONGS.ch15 = SONGS.hero; SONGS.ch16 = SONGS.forest; // stand-ins while Chapters 9 to 14 load
SONGS.inkvale = SONGS.forest; SONGS.festival = SONGS.village; SONGS.echo = SONGS.dungeon; SONGS.finale = SONGS.hero; // and for Chapter 5
for (const k in SONGS) {
  const s = SONGS[k]; const m = parseMel(s.mel); s.ev = m.ev; s.len = s.chords.length * 16;
  if (s.flute2) s.ev2 = parseMel(s.flute2).ev;
}

/* ---------- sequencer with crossfades ---------- */
const MUS = { name: null, cur: null, D: null, step: 0, next: 0, loop: 0, want: null, wait: 0, pre: null };
function playSong(name, noWait) {
  if (!AU.ctx) { MUS.want = name; return; }
  if (MUS.name === name) return;
  const c = AU.ctx, t = c.currentTime;
  if (MUS.D) { const old = MUS.D; old.bus.gain.setTargetAtTime(0, t, 0.4); old.sendG.gain.setTargetAtTime(0, t, 0.4); setTimeout(() => { try { if (old.src) old.src.stop(); old.bus.disconnect(); old.sendG.disconnect(); } catch (e) {} }, 4000); }
  clearTimeout(MUS.wait);
  MUS.name = name; MUS.cur = name ? SONGS[name] : null;
  // Version 47.9: a recorded song with no synth stand-in (Chapters 6, 17 and 18, the Steps, the sled run, Sasanami) used to stay silent here
  if (!MUS.cur && !(name && REC[name])) { MUS.D = null; return; }
  // the title theme is a real recorded orchestral track; the synth version only covers for it if it can't load
  const R = name === 'title' ? { T: THEME, loop: THEME_LOOP, gain: THEME_GAIN, fade: 0.5 } : REC[name];
  if (R && R.T.state === 'idle') trackFetch(R.T);
  if (R && R.T.state === 'fetched') trackDecode(R.T);
  if (MUS.pre === name) MUS.pre = null;
  songEvict();
  if (R && R.T.buf) {
    MUS.cur = null;
    const bus = c.createGain(), sendG = c.createGain(), src = c.createBufferSource();
    src.buffer = R.T.buf; src.loop = true; src.loopStart = R.loop[0]; src.loopEnd = R.loop[1];
    bus.gain.setValueAtTime(0.0001, t); bus.gain.linearRampToValueAtTime(R.gain, t + (R.fade || 1.5));
    src.connect(bus); bus.connect(AU.musicBus); src.start(t + 0.03);
    MUS.D = { out: bus, send: sendG, bus, sendG, src, t0: t + 0.03 + R.loop[0], name };
    return;
  }
  if (R && !noWait && trackPending(R.T)) {
    // give the recorded track a moment to arrive before falling back to the synth
    MUS.cur = null; MUS.D = null;
    MUS.wait = setTimeout(() => { if (MUS.name === name && !MUS.D) { MUS.name = null; playSong(name, true); } }, 2500);
    return;
  }
  if (!MUS.cur) { MUS.D = null; return; } // no synth stand-in: stay quiet until the recording arrives (its onReady starts it)
  const bus = c.createGain(), sendG = c.createGain();
  bus.gain.setValueAtTime(0.0001, t); bus.gain.linearRampToValueAtTime(1, t + 1.2);
  sendG.gain.setValueAtTime(0.0001, t); sendG.gain.linearRampToValueAtTime(1, t + 1.2);
  bus.connect(AU.musicBus); sendG.connect(AU.musicVerb);
  MUS.D = { out: bus, send: sendG, bus, sendG };
  MUS.step = 0; MUS.loop = 0; MUS.next = t + 0.12;
}
function chordAt(s, bar, st) { const parts = s.chords[bar].split(' '); return parts.length > 1 && st >= 8 ? parts[1] : parts[0]; }
function schedStep(s, step, t, D) {
  const bar = Math.floor(step / 16), st = step % 16, spb = 60 / s.bpm / 4;
  const chName = chordAt(s, bar, st), ch = CHZ[chName];
  const changed = st === 0 || (st === 8 && s.chords[bar].includes(' '));
  const hum = () => 0.9 + Math.random() * 0.2;
  if (changed) {
    const len = s.chords[bar].includes(' ') ? 8 : 16;
    if (s.pad) pad(t, ch.slice(0, 3).map(f => f * 2), spb * len, s.pad, D);
    if (s.horn && (s.hornAll || s.horn.includes(bar % 8)) && (MUS.loop % 2 === 1 || s.once || s.full)) horn(t, ch.slice(0, 3).map(f => f * 2), spb * Math.min(len, 6), s.hornV, D, s.hornBright);
  }
  // melody: first pass plain, second pass with a parallel fourth below and a soaring horn
  const evs = s.ev[step];
  if (evs) for (const e of evs) {
    const lead = s.lead === 'flute' ? flute : null;
    if (lead) flute(t, e.f, e.d * spb, s.leadV * hum(), D); else koto(t, e.f, s.leadV * hum(), D, Math.max(0.8, e.d * spb * 1.6));
    if (s.harm && (MUS.loop % 2 === 1 || s.once || s.full)) { if (s.lead === 'flute') flute(t, e.f * s.harm, e.d * spb, s.leadV * 0.45, D); else koto(t, e.f * s.harm, s.leadV * 0.5, D, 1); }
  }
  if (s.ev2 && MUS.loop % 2 === 1) { const e2 = s.ev2[step]; if (e2) for (const e of e2) flute(t, e.f, e.d * spb, s.flute2V, D); }
  // arpeggio on the chord tones, an octave up
  const a = s.arp[st % s.arp.length];
  if (a && a !== '.') koto(t, ch[+a] * 4, s.arpV * hum(), D, 0.9);
  const b = s.bass[st];
  if (b && b !== '.') {
    const root = ch[0] / (ch[0] > 120 ? 2 : 1);
    const f = b === '5' ? root * 1.5 : b === 'o' ? root * 2 : b === 'b' ? root * 1.0595 ** 3 : root;
    bass(t, f, b === 'R' ? spb * 6 : spb * 0.9, s.bassV * hum(), D);
  }
  const dp = s.drums[bar % s.drums.length], dc = dp[st];
  if (dc === 'O') taiko(t, 0.62 * hum(), D, true, 1.25);
  else if (dc === 'o') taiko(t, 0.42 * hum(), D, false, 1.25);
  else if (dc === 's') shime(t, 0.16 * hum(), D, 1.25);
  else if (dc === 'k') ka(t, 0.12 * hum(), D, 1.25);
  if (bar === s.chords.length - 1 && st === 12 && !s.once) swell(t, spb * 4, 0.05, D);
  if (s.swellBars && s.swellBars.includes(bar) && st === 0) swell(t, spb * 16, 0.06, D);
}
function musicTick() {
  const c = AU.ctx; if (!c || !MUS.cur || c.state !== 'running') return;
  if (MUS.next < c.currentTime - 0.25) MUS.next = c.currentTime + 0.05;
  while (MUS.next < c.currentTime + 0.14) {
    schedStep(MUS.cur, MUS.step, MUS.next, MUS.D);
    MUS.next += 60 / MUS.cur.bpm / 4; MUS.step++;
    if (MUS.step >= MUS.cur.len) {
      MUS.step = 0; MUS.loop++;
      if (MUS.cur.once) { const nx = MUS.cur.then; MUS.name = null; const keepNext = MUS.next; playSong(nx); MUS.next = keepNext; return; }
    }
  }
}


/* ---------- V40: music that plays with you ----------
   Every recorded song keeps a steady beat grid from its first bar, so live parts can join in time and in key:
   taiko and shime drums when foes sense Popo-Jijo, a shakuhachi-like flute over a glide, and a parry that rings
   as a bell chord in the song's own key. [tempo, key root (0 = C), mode] */
const SONGK = { village: [84, 2, 1], forest: [70, 4, 0], hero: [126, 9, 0], peak: [92, 2, 0], frost: [72, 11, 0], cliffs: [112, 2, 1], starfall: [76, 2, 1], moonless: [66, 4, 0], falls: [144, 4, 0],
  inkvale: [68, 9, 0], festival: [100, 7, 1], echo: [120, 4, 0], finale: [80, 2, 1], winter: [76, 11, 0], steps: [80, 2, 1], sled: [146, 4, 0], sasanami: [88, 5, 1],
  // [tempo, root, major, the song's own scale for the glide flute, beats in a bar]
  ch9: [96, 7, 1, [0, 2, 5, 7, 9, 12, 14, 17], 3], ch10: [132, 9, 1, [0, 2, 5, 7, 9, 12, 14, 17]], ch11: [66, 2, 0, [0, 1, 5, 7, 10, 12, 13, 17]], ch12: [112, 4, 0, [0, 2, 3, 7, 8, 12, 14, 15]], ch13: [84, 5, 1, [0, 2, 5, 7, 9, 12, 14, 17]], ch14: [76, 3, 1, [0, 2, 5, 7, 9, 12, 14, 17]], ch15: [96, 2, 1, [0, 2, 5, 7, 9, 12, 14, 17]], ch16: [70, 5, 1, [0, 2, 5, 7, 9, 12, 14, 17]], ch17: [66, 2, 0, [0, 3, 5, 7, 10, 12, 15, 17], 3], ch18: [66, 3, 1, [0, 2, 5, 7, 9, 12, 14, 17], 3], ch19: [72, 10, 1, [0, 2, 5, 7, 9, 12, 14, 17], 4], ch20: [92, 4, 1, [0, 2, 5, 7, 9, 12, 14, 17], 4], ch21: [76, 7, 1, [0, 2, 5, 7, 9, 12, 14, 17], 4], ch22: [104, 2, 1, [0, 2, 5, 7, 9, 12, 14, 17], 4] };
const FIGHTK = { fight: 9, boss: 2, shogun: 4, oboro: 9, kage: 2, sora: 11, kaza: 7, jijo: 2, heron: 4 };
const LIVE = { alert: 0, alertTo: 0, glide: 0, glideTo: 0, e: -1, D: null, src: null, ph: null, phAt: 0, last: 0 };
function liveBus() {
  if (LIVE.D) return LIVE.D; const c = AU.ctx, g = c.createGain(); g.gain.value = 1.15; g.connect(AU.musicBus);
  LIVE.D = { out: g, send: AU.musicVerb }; return LIVE.D;
}
// from outside: how strongly foes sense Popo-Jijo (0 to 1), and whether Popo-Jijo is gliding
function musicAlert(k) { LIVE.alertTo = Math.max(0, Math.min(1, k || 0)); }
function musicGlide(on) { LIVE.glideTo = on ? 1 : 0; }
function keyNow() {
  if (typeof BGM !== 'undefined' && BGM.mode !== 'explore') { const k = BGM.mode === 'fight' ? 'fight' : (BGM.cfg || 'boss'); return [FIGHTK[k] != null ? FIGHTK[k] : 9, 0]; }
  const s = MUS.D && MUS.D.name && SONGK[MUS.D.name]; if (s) return [s[1], s[2]];
  return MUS.name === 'title' ? [2, 0] : [2, 1];
}
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
function musicParry() {
  const c = AU.ctx; if (!c || !AU.on) return; const [r] = keyNow(), t = c.currentTime + 0.01, D = AU.SFX;
  // root, fifth and octave: in tune with whatever plays, major or minor
  const base = 72 + r - (r > 6 ? 12 : 0); [0, 7, 12, 19].forEach((iv, i) => bell(t + i * 0.012, midiHz(base + iv), [0.16, 0.11, 0.09, 0.05][i], D, 2.6));
}
function liveTick() {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  const d = MUS.D, s = d && d.t0 && SONGK[d.name];
  const now = c.currentTime, dt = Math.min(0.1, now - (LIVE.last || now)); LIVE.last = now;
  LIVE.alert += (LIVE.alertTo - LIVE.alert) * Math.min(1, dt * (LIVE.alertTo > LIVE.alert ? 1.6 : 0.35));
  LIVE.glide += (LIVE.glideTo - LIVE.glide) * Math.min(1, dt * (LIVE.glideTo > LIVE.glide ? 3 : 0.8));
  if (!s || !AU.on || d !== LIVE.src) { LIVE.src = d; LIVE.e = -1; LIVE.ph = null; if (!s) return; }
  const eighth = 30 / s[0], D = liveBus();
  let e = Math.ceil((now + 0.02 - d.t0) / eighth); if (LIVE.e >= e) e = LIVE.e + 1;
  while (d.t0 + e * eighth < now + 0.16) {
    const w3 = s[4] === 3, cyc = w3 ? 12 : 16, t = d.t0 + e * eighth, b = ((e % cyc) + cyc) % cyc, a = LIVE.alert;
    // drums: a heartbeat when foes stir, the full pattern once they have seen Popo-Jijo (a waltz gets its own)
    if (a > 0.04 && w3) {
      const v = 0.9 * a;
      if (b === 0 || b === 6) taiko(t, v * 0.7, D, true, 1.25);
      if (a > 0.45 && (b === 4 || b === 10)) taiko(t, v * 0.35, D, false, 1.25);
      if (a > 0.7 && (b & 1) === 0 && b !== 0 && b !== 6) shime(t, v * 0.08, D, 1.25);
    } else if (a > 0.04) {
      const v = 0.9 * a;
      if (b === 0 || b === 8) taiko(t, v * 0.7, D, true, 1.25);
      if (a > 0.45) { if (b === 3 || b === 11) taiko(t, v * 0.35, D, false, 1.25); if (b === 6 || b === 14) taiko(t, v * 0.45, D, false, 1.25); if (b === 15) taiko(t, v * 0.3, D, false, 1.25); }
      if (a > 0.7 && (b & 1) === 0 && b !== 0 && b !== 8) shime(t, v * 0.08, D, 1.25);
      if (a > 0.7 && (b === 7 || b === 13)) ka(t, v * 0.12, D, 1.25);
    }
    // the glide flute: a short phrase starts on a bar line and floats over the song
    if (LIVE.glide > 0.5 && b === 0 && (!LIVE.ph || t > LIVE.phAt)) {
      const [r, maj] = [s[1], s[2]], sc = s[3] ? s[3] : maj ? [0, 2, 4, 7, 9, 12, 14, 16] : [0, 3, 5, 7, 10, 12, 15, 17], base = 69 + r - (r > 5 ? 12 : 0);
      let i = 3 + Math.floor(Math.random() * 3), tt = t; const beat = eighth * 2, notes = [];
      for (let k = 0; k < 4; k++) { i = Math.max(0, Math.min(sc.length - 1, i + [-2, -1, 1, 2, 0][Math.floor(Math.random() * 5)])); const dur = beat * [1, 1, 2, 1.5][k] * (k === 3 ? 2 : 1); notes.push([tt, sc[i], dur]); tt += k === 3 ? dur : dur; }
      for (const [nt, iv, du] of notes) flute(nt, midiHz(base + iv), du * 0.95, 0.075, D);
      LIVE.ph = 1; LIVE.phAt = tt + beat * 2;
    }
    LIVE.e = e; e++;
  }
}

/* ---------- ambience beds ---------- */
const AMB = { want: null, nodes: null, name: null };
function ambience(name) {
  if (!AU.ctx) { AMB.want = name; return; }
  if (AMB.name === name) return;
  const c = AU.ctx, t = c.currentTime;
  if (AMB.nodes) { const o = AMB.nodes; o.g.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => { try { o.src.stop(); o.lfo.stop(); } catch (e) {} }, 3000); }
  AMB.name = name; AMB.nodes = null; if (!name) return;
  const cfg = { forest: [500, 0.6, 0.05], village: [700, 0.5, 0.025], roofs: [900, 0.7, 0.04], bridge: [260, 0.8, 0.08], chamber: [140, 1, 0.07], snow: [1500, 0.45, 0.035], storm: [200, 0.6, 0.09] }[name] || [600, 0.5, 0.03];
  const src = c.createBufferSource(); src.buffer = AU.noise; src.loop = true;
  const bp = filt('bandpass', cfg[0], cfg[1]), g = c.createGain(), lfo = osc('sine', 0.09, t), lg = gn(cfg[0] * 0.5);
  lfo.connect(lg); lg.connect(bp.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg[2], t + 2);
  src.connect(bp); bp.connect(g); g.connect(AU.sfxBus);
  src.start(t); lfo.start(t);
  AMB.nodes = { src, lfo, g };
}

/* ---------- Version 47.4: a talking cue ----------
   Sean, Dec 16: the 47.3 murmur sounded like an old computer talking, so it is gone. Like many story games, a line now starts with
   one short, soft sound and the rest of the line is silent: a plucked string (a koto-like pluck, made the way a real string rings,
   so it sounds wooden and warm, not electronic) in the speaker's own register. Two notes of the yo scale, steady pitch, no bends.
   A question steps up, a line that ends with "!" is a touch brighter, anything else settles down. Lines after the first are one note,
   so tapping through a long talk stays calm. Shrines, boards and finds get a soft wood knock instead. */
const VOICE = { g: null, pl: {} };
const VOICE_WHO = [ // name start -> pitch Hz of that speaker's pluck
  ['Elder Hoshimi', 262], ['Master Jijo', 220], ['Tora-Sen', 196], ['Ume', 330], ['Gonta', 247], ['Tetsu', 233], ['Kamo', 262],
  ['Isa', 294], ['Nagi', 349], ['Kiri', 392], ['Kiku', 370], ['Fumi', 392], ['Fuyu', 330], ['Kazane', 311], ['Hotaru', 440],
  ['Tobi', 466], ['Mochi', 494], ['Kon', 440]];
const VOICE_THING = /shrine|board|you found|lantern boat|sign|scroll|stone|plaque|map|note|letter/i;
function voicePluck(f) { // a plucked string, rung once into a buffer and kept (Karplus-Strong with a fractional delay, so it is in tune)
  const c = AU.ctx, k = Math.round(f * 10); if (VOICE.pl[k]) return VOICE.pl[k];
  const sr = c.sampleRate, len = Math.floor(sr * 1.6), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
  const P = sr / f - 0.5, N = Math.floor(P), fr = P - N; let seed = 12345 + k;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
  let lp = 0; for (let n = 0; n <= N + 1 && n < len; n++) { lp = lp * 0.55 + rnd() * 0.45; d[n] = lp; } // a soft, slightly muted pick
  const decay = 0.9965 - Math.min(0.004, f / 200000);
  for (let n = N + 2; n < len; n++) { const a = 0.5 * (d[n - N] + d[n - N - 1]), b2 = 0.5 * (d[n - N - 1] + d[n - N - 2]); d[n] = decay * ((1 - fr) * a + fr * b2); }
  let pk = 0; for (let n = 0; n < len; n++) pk = Math.max(pk, Math.abs(d[n])); if (pk > 0) for (let n = 0; n < len; n++) d[n] /= pk;
  for (let n = 0; n < 64; n++) d[n] *= n / 64; // no click at the start
  return (VOICE.pl[k] = b);
}
function voiceNote(f, at, v, out) {
  const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), lp = filt('lowpass', Math.min(4200, f * 7), 0.6), body = filt('peaking', 900, 1.2); body.gain.value = 3;
  s.buffer = voicePluck(f); g.gain.setValueAtTime(v, at); g.gain.setTargetAtTime(0, at + 0.9, 0.18);
  s.connect(lp); lp.connect(body); body.connect(g); g.connect(out); s.start(at); s.stop(at + 1.6);
}
function voiceStop() { const c = AU.ctx; if (!c || !VOICE.g) return; const g = VOICE.g; VOICE.g = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.05); } catch (e) {} setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 600); }
function voiceLine(name, text, first) {
  const c = AU.ctx; if (!c || c.state !== 'running') return; voiceStop();
  name = String(name || ''); text = String(text || '');
  const t0 = c.currentTime + 0.015, D = AU.SFX, line = gn(1); line.connect(D.out); const snd = gn(0.22); line.connect(snd); snd.connect(D.send); VOICE.g = line;
  let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const who = VOICE_WHO.find(w => name.startsWith(w[0]));
  if (!who && VOICE_THING.test(name)) { // a soft wood knock, twice
    [[0, 0.075], [0.11, 0.05]].forEach(([dt, v]) => { const o = osc('sine', 740, t0 + dt), o2 = osc('sine', 1180, t0 + dt), g = c.createGain(); g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.linearRampToValueAtTime(v, t0 + dt + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.12); o.connect(g); o2.connect(g); g.connect(line); o.start(t0 + dt); o2.start(t0 + dt); o.stop(t0 + dt + 0.15); o2.stop(t0 + dt + 0.15); });
    return;
  }
  let base = who ? who[1] : 0; if (!base) { let k = 0; for (let i = 0; i < name.length; i++) k = (k * 31 + name.charCodeAt(i)) >>> 0; base = [247, 262, 294, 330, 349][k % 5]; }
  const YO = [0, 2, 5, 7, 9, 12], up = r => base * Math.pow(2, YO[r] / 12);
  const ask = /\?\s*$/.test(text), glad = /!\s*$/.test(text), v = 0.21 * Math.sqrt(Math.min(1, 300 / base));
  if (first) { // two notes: the speaker "speaks up"
    const a = ask ? [0, 2] : glad ? [2, 4] : [h % 2 ? 3 : 2, 0];
    voiceNote(up(a[0]), t0, v, line); voiceNote(up(a[1]), t0 + 0.12, v * 0.85, line);
  } else voiceNote(up(ask ? 2 : glad ? 3 : [0, 2, 3][h % 3]), t0, v * 0.8, line);
}

/* ---------- sound effects ---------- */
function sfx(name, p) {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.005, D = AU.SFX; p = p || 0;
  const S = SFX[name]; if (S) S(t, D, p);
}
function sweepNoise(t, D, f0, f1, dur, v, type, q, send) {
  const n = noise(t, dur), f = filt(type || 'bandpass', f0, q || 1.2), g = AU.ctx.createGain();
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f); f.connect(g); out(g, D, send || 0.15);
}
function tone(t, D, type, f0, f1, dur, v, send) {
  const o = osc(type, f0, t), g = AU.ctx.createGain();
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, D, send || 0.1); o.start(t); o.stop(t + dur + 0.05);
}
function metal(t, D, f, v, dur) { [1, 1.51, 2.27, 3.13].forEach((r, i) => tone(t, D, 'sine', f * r, f * r * 0.995, dur / (1 + i * 0.4), v / (1 + i), 0.35)); }
const SFX = {
  // Chapter 13: an in-tune bell note for the Echo Doors (p.f is its pitch; pure partials, no bend), a soft wooden thud for a wrong note,
  // the Grey Bell's deep slam, and the hush of a silence ring
  bnote: (t, D, p) => { const f = (p && p.f) || 440, v = (p && p.v) || 1; [[1, 0.13, 2.4], [2, 0.045, 1.4], [3, 0.018, 0.9], [4.0, 0.006, 0.5]].forEach(([r, a, d]) => { const o = osc('sine', f * r, t), g = AU.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); out(g, D, 0.45); o.start(t); o.stop(t + d + 0.05); });
    sweepNoise(t, D, 5200, 3400, 0.03, 0.025 * v, 'bandpass', 2, 0.1); },
  bthud: (t, D) => { tone(t, D, 'sine', 150, 150, 0.22, 0.12, 0.05); sweepNoise(t, D, 700, 300, 0.12, 0.1, 'lowpass', 1, 0.05); },
  gslam: (t, D) => { tone(t, D, 'sine', 62, 62, 1.6, 0.55, 0.3); bell(t + 0.01, 98, 0.16, D, 3.4); sweepNoise(t, D, 1200, 120, 0.9, 0.4, 'lowpass', 1, 0.4); },
  // Chapter 14: the grey gust, a flame catching and going out, and the lamp crank's ratchet
  gust: (t, D) => { sweepNoise(t, D, 300, 1400, 0.5, 0.22, 'bandpass', 1.2, 0.3); sweepNoise(t + 0.4, D, 1400, 260, 0.9, 0.3, 'bandpass', 0.9, 0.35); },
  flameOn: (t, D) => { sweepNoise(t, D, 200, 900, 0.35, 0.3, 'lowpass', 1, 0.3); tone(t, D, 'sine', 90, 140, 0.3, 0.18); for (let i = 0; i < 5; i++) sweepNoise(t + 0.2 + i * 0.07, D, 4000, 2500, 0.03, 0.05, 'bandpass', 5); },
  flameOut: (t, D) => { sweepNoise(t, D, 1600, 200, 0.45, 0.28, 'lowpass', 1.5, 0.3); tone(t, D, 'sine', 160, 60, 0.3, 0.12); },
  crank: (t, D) => { for (let i = 0; i < 6; i++) { sweepNoise(t + i * 0.06, D, 2400, 1200, 0.03, 0.12, 'bandpass', 6); tone(t + i * 0.06, D, 'square', 180 - i * 6, 120, 0.03, 0.04); } tone(t + 0.36, D, 'sine', 110, 70, 0.4, 0.4, 0.2); },
  ghush: (t, D) => { sweepNoise(t, D, 400, 900, 0.7, 0.12, 'bandpass', 0.8, 0.3); },
  // Version 40 Moon Twin: a rising shimmer when the moon starts watching, a bright bell and breath of wind as the twin appears, a ringing double hit, and a stone plate settling
  twinrec: (t, D) => { for (let i = 0; i < 4; i++) tone(t + i * 0.06, D, 'sine', 660 * Math.pow(1.26, i), 660 * Math.pow(1.26, i) * 1.01, 0.35, 0.035, 0.3); sweepNoise(t, D, 1800, 5200, 0.4, 0.05, 'bandpass', 3, 0.3); },
  twin: (t, D) => { tone(t, D, 'sine', 1320, 1310, 0.9, 0.06, 0.8); tone(t + 0.02, D, 'sine', 1980, 1970, 0.7, 0.03, 0.6); tone(t, D, 'triangle', 440, 660, 0.25, 0.03, 0.2); sweepNoise(t, D, 600, 3000, 0.5, 0.1, 'bandpass', 1.4, 0.4); },
  twinstrike: (t, D) => { tone(t, D, 'sine', 990, 980, 0.6, 0.08, 0.5); tone(t + 0.05, D, 'sine', 1485, 1470, 0.5, 0.06, 0.45); tone(t, D, 'sine', 120, 60, 0.3, 0.3, 0.12); sweepNoise(t, D, 5000, 1200, 0.18, 0.2, 'bandpass', 1.5, 0.12); },
  plate: (t, D) => { tone(t, D, 'sine', 140, 90, 0.18, 0.18, 0.1); sweepNoise(t, D, 900, 300, 0.14, 0.12, 'lowpass', 1, 0.08); tone(t + 0.05, D, 'sine', 880, 875, 0.4, 0.02, 0.35); },
  // Version 40 moves: a light spring for the jump, a whip of air for the dash, a deep paw thump for the Paw Quake, quick taps on a wall and the snap of the sash
  jump: (t, D) => { sweepNoise(t, D, 500, 2400, 0.16, 0.16, 'bandpass', 1.2, 0.1); tone(t, D, 'sine', 330, 620, 0.12, 0.05, 0.05); },
  airdash: (t, D) => { sweepNoise(t, D, 4200, 600, 0.2, 0.3, 'bandpass', 1.1, 0.2); tone(t, D, 'triangle', 880, 1320, 0.08, 0.03); },
  quake: (t, D) => { taikoSyn(t, 1, D, true); tone(t, D, 'sine', 90, 34, 0.55, 0.7, 0.3); sweepNoise(t, D, 900, 80, 0.7, 0.5, 'lowpass', 1, 0.4); sweepNoise(t + 0.03, D, 3000, 600, 0.25, 0.12, 'bandpass', 2, 0.2); },
  wallrun: (t, D) => { for (let i = 0; i < 5; i++) sweepNoise(t + i * 0.07, D, 1400, 700, 0.05, 0.08, 'lowpass', 1, 0.05); },
  sash: (t, D) => { sweepNoise(t, D, 900, 5200, 0.22, 0.22, 'bandpass', 2.2, 0.2); sweepNoise(t + 0.2, D, 2600, 900, 0.12, 0.14, 'bandpass', 3, 0.2); },
  step: (t, D, p) => { const f = [900, 1600, 600, 450][p] || 900; sweepNoise(t, D, f, f * 0.6, 0.06, 0.07, 'lowpass', 0.8, 0.02); },
  claw: (t, D) => { sweepNoise(t, D, 3800, 700, 0.13, 0.35, 'bandpass', 1.5, 0.15); sweepNoise(t + 0.045, D, 4200, 900, 0.11, 0.25, 'bandpass', 1.5, 0.15); tone(t, D, 'triangle', 1900, 2600, 0.08, 0.05); },
  lunge: (t, D) => { sweepNoise(t, D, 300, 3400, 0.28, 0.42, 'bandpass', 0.9, 0.25); metal(t + 0.05, D, 1480, 0.09, 0.7); tone(t, D, 'sine', 120, 60, 0.2, 0.25); },
  hit: (t, D) => { tone(t, D, 'sine', 160, 45, 0.18, 0.6, 0.05); sweepNoise(t, D, 1800, 400, 0.09, 0.35, 'lowpass', 1, 0.08); },
  clink: (t, D) => { metal(t, D, 2100, 0.12, 0.35); sweepNoise(t, D, 5000, 3000, 0.05, 0.12, 'highpass'); },
  kill: (t, D) => { tone(t, D, 'square', 520, 90, 0.25, 0.1); sweepNoise(t, D, 1200, 200, 0.35, 0.3, 'lowpass', 1, 0.3); [0, 0.06, 0.12].forEach((d, i) => bell(t + 0.08 + d, 1320 * (1 + i * 0.25), 0.04, D, 0.6)); },
  smoke: (t, D) => { sweepNoise(t, D, 1400, 180, 0.6, 0.45, 'lowpass', 2.5, 0.4); tone(t, D, 'sine', 220, 70, 0.4, 0.25); sweepNoise(t + 0.05, D, 6000, 2000, 0.3, 0.06, 'highpass'); },
  coin: (t, D) => { bell(t, 1976, 0.12, D, 0.5); bell(t + 0.07, 2637, 0.12, D, 0.8); },
  ramenGet: (t, D) => { [587, 740, 880, 1175].forEach((f, i) => koto(t + i * 0.06, f, 0.14, D, 0.8)); },
  slurp: (t, D) => {
    const n = noise(t, 0.7), bp = filt('bandpass', 700, 4), g = AU.ctx.createGain(), lfo = osc('square', 14, t), lg = gn(0.08);
    bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.05); g.gain.setValueAtTime(0.16, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    lfo.connect(lg); lg.connect(g.gain); n.connect(bp); bp.connect(g); out(g, D, 0.1); lfo.start(t); lfo.stop(t + 0.7);
    [880, 1109, 1319, 1760].forEach((f, i) => bell(t + 0.7 + i * 0.07, f, 0.06, D, 0.9));
  },
  levelup: (t, D) => { taiko(t, 0.5, D, true); ['D5', 'F#5', 'A5', 'D6', 'E6', 'F#6'].forEach((n, i) => flute(t + i * 0.09, hz(n), 0.16 + (i === 5 ? 0.6 : 0), 0.13, D)); horn(t + 0.45, CHZ.D.slice(0, 3).map(f => f * 2), 0.8, 0.12, D); },
  chest: (t, D) => {
    const o = osc('sawtooth', 70, t), bp = filt('bandpass', 400, 6), g = AU.ctx.createGain();
    o.frequency.linearRampToValueAtTime(130, t + 0.45); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(bp); bp.connect(g); out(g, D, 0.2); o.start(t); o.stop(t + 0.55);
    ['A4', 'D5', 'E5', 'A5', 'B5', 'D6'].forEach((n, i) => koto(t + 0.5 + i * 0.07, hz(n), 0.16, D, 1.4));
    bell(t + 0.95, hz('D5'), 0.12, D, 3); taiko(t + 0.5, 0.45, D, true);
  },
  item: (t, D) => { ['D5', 'A5', 'D6'].forEach((n, i) => flute(t + i * 0.18, hz(n), 0.2 + (i === 2 ? 0.9 : 0), 0.16, D)); horn(t + 0.36, CHZ.D.slice(0, 3).map(f => f * 2), 1.1, 0.12, D); taiko(t + 0.36, 0.55, D, true); },
  gate: (t, D) => { sweepNoise(t, D, 260, 90, 1.3, 0.4, 'lowpass', 1, 0.3); tone(t, D, 'sawtooth', 55, 40, 1.2, 0.08); tone(t + 1.1, D, 'sine', 110, 40, 0.4, 0.5); },
  hurt: (t, D) => { tone(t, D, 'triangle', 700, 1250, 0.07, 0.25); tone(t + 0.07, D, 'triangle', 1250, 600, 0.14, 0.22); tone(t, D, 'sine', 140, 60, 0.15, 0.35); },
  blip: (t, D) => tone(t, D, 'square', 1320, 1320, 0.04, 0.05, 0.02),
  shutter: (t, D) => { sweepNoise(t, D, 6000, 2500, 0.03, 0.22, 'highpass'); sweepNoise(t + 0.07, D, 4500, 2000, 0.04, 0.16, 'highpass'); tone(t + 0.07, D, 'square', 900, 700, 0.02, 0.03, 0.01); },
  confirm: (t, D) => { tone(t, D, 'triangle', 880, 880, 0.08, 0.12); tone(t + 0.07, D, 'triangle', 1318, 1318, 0.14, 0.12); },
  talk: (t, D, p) => tone(t, D, 'triangle', p || 520, (p || 520) * 1.05, 0.045, 0.06, 0.02),
  orb: (t, D) => tone(t, D, 'sawtooth', 900, 220, 0.25, 0.06, 0.2),
  // the hollow samurai: armour creaks as the blade goes up, then a heavy whoosh
  samWind: (t, D) => { sweepNoise(t, D, 400, 900, 0.6, 0.1, 'bandpass', 3); tone(t, D, 'sawtooth', 90, 70, 0.5, 0.05, 0.1); bell(t + 0.55, hz('E6'), 0.04, D, 0.6); },
  samSwing: (t, D) => { sweepNoise(t, D, 2400, 300, 0.28, 0.3, 'bandpass', 1.5); tone(t + 0.05, D, 'sine', 120, 50, 0.25, 0.3); },
  // the Coin Shrine: a bell on its rope, and coins rattling into the box
  shrineBell: (t, D) => { bell(t, hz('A5'), 0.1, D, 2.2); bell(t + 0.12, hz('E6'), 0.06, D, 1.8); },
  shrineBuy: (t, D) => { for (let i = 0; i < 5; i++) tone(t + i * 0.05, D, 'square', 2400 + i * 180, 2000, 0.03, 0.05, 0.05); bell(t + 0.3, hz('D6'), 0.1, D, 2.5); bell(t + 0.42, hz('A6'), 0.07, D, 2); },
  // the snow fox: a soft icy shimmer as it vanishes or appears, a yip as it leaps
  foxBlink: (t, D) => { sweepNoise(t, D, 5000, 9000, 0.22, 0.1, 'highpass'); [1760, 2349, 2637].forEach((f, i) => bell(t + i * 0.03, f, 0.035, D, 0.5)); },
  foxPounce: (t, D) => { tone(t, D, 'triangle', 900, 1500, 0.08, 0.12); tone(t + 0.08, D, 'triangle', 1400, 800, 0.1, 0.1); sweepNoise(t, D, 1200, 500, 0.25, 0.12, 'bandpass', 2); },
  // moths bursting apart in Hotaru's light: a papery flutter and a bright chime
  mothBurst: (t, D) => { for (let i = 0; i < 6; i++) sweepNoise(t + i * 0.035, D, 3000 - i * 200, 1200, 0.06, 0.09, 'bandpass', 4); [1319, 1760, 2093, 2637].forEach((f, i) => bell(t + 0.05 + i * 0.05, f, 0.05, D, 0.9)); },
  fall: (t, D) => { tone(t, D, 'sine', 1100, 180, 0.7, 0.18); sweepNoise(t + 0.6, D, 400, 100, 0.3, 0.2, 'lowpass'); },
  push: (t, D) => sweepNoise(t, D, 300, 200, 0.35, 0.22, 'lowpass', 3),
  crumble: (t, D) => { for (let i = 0; i < 5; i++) sweepNoise(t + i * 0.04, D, 1500 - i * 200, 300, 0.08, 0.12, 'bandpass', 2); },
  wrong: (t, D) => { tone(t, D, 'square', 110, 105, 0.16, 0.09); tone(t + 0.2, D, 'square', 98, 92, 0.25, 0.09); },
  drum1: (t, D) => taiko(t, 0.8, D, true),
  drum2: (t, D) => taiko(t, 0.7, D, false),
  drum3: (t, D) => { shime(t, 0.5, D); tone(t, D, 'sine', 330, 250, 0.2, 0.3); },
  save: (t, D) => { bell(t, hz('A5'), 0.12, D, 2.5); bell(t + 0.25, hz('D6'), 0.1, D, 3); },
  thunder: (t, D) => thunder(t, D),
  slam: (t, D) => { taikoSyn(t, 1, D, true); sweepNoise(t, D, 300, 60, 1.2, 0.6, 'lowpass', 1, 0.5); tone(t, D, 'sine', 70, 30, 0.8, 0.6); },
  roar: (t, D) => {
    const o = osc('sawtooth', 95, t), o2 = osc('sawtooth', 71, t), ws = AU.ctx.createWaveShaper(); ws.curve = AU.curve;
    const lp = filt('lowpass', 900, 3), g = AU.ctx.createGain(), lfo = osc('sine', 23, t), lg = gn(0.25);
    o.frequency.linearRampToValueAtTime(60, t + 1.4); o2.frequency.linearRampToValueAtTime(45, t + 1.4);
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1400, t + 0.3); lp.frequency.exponentialRampToValueAtTime(250, t + 1.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(ws); o2.connect(ws); ws.connect(lp); lp.connect(g); out(g, D, 0.5);
    [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + 1.7); });
    sweepNoise(t, D, 800, 200, 1.4, 0.3, 'bandpass', 0.7, 0.4);
  },
  wing: (t, D) => { sweepNoise(t, D, 160, 700, 0.3, 0.32, 'lowpass', 1.4, 0.25); sweepNoise(t + 0.16, D, 700, 140, 0.34, 0.22, 'lowpass', 1, 0.2); tone(t + 0.05, D, 'sine', 62, 38, 0.3, 0.22, 0.1); },
  breath: (t, D) => {
    sweepNoise(t, D, 350, 2600, 1.6, 0.34, 'bandpass', 0.6, 0.35); sweepNoise(t, D, 110, 320, 1.7, 0.32, 'lowpass', 1, 0.2);
    tone(t, D, 'sawtooth', 70, 48, 1.4, 0.06, 0.2);
    for (let i = 0; i < 22; i++) { const u = t + Math.random() * 1.5; sweepNoise(u, D, 2500 + Math.random() * 3000, 1200, 0.035, 0.09, 'highpass', 1, 0.1); }
  },
  dragonRoar: (t, D) => {
    const c = AU.ctx, ws = c.createWaveShaper(); ws.curve = AU.curve;
    const o = osc('sawtooth', 128, t), o2 = osc('sawtooth', 87, t), o3 = osc('square', 61, t);
    o.frequency.linearRampToValueAtTime(150, t + 0.35); o.frequency.exponentialRampToValueAtTime(52, t + 2.1);
    o2.frequency.linearRampToValueAtTime(98, t + 0.35); o2.frequency.exponentialRampToValueAtTime(37, t + 2.1);
    o3.frequency.exponentialRampToValueAtTime(30, t + 2.1);
    const lp = filt('lowpass', 500, 4), g = c.createGain(), lfo = osc('sine', 31, t), lg = gn(0.3);
    lp.frequency.setValueAtTime(350, t); lp.frequency.linearRampToValueAtTime(1800, t + 0.3); lp.frequency.exponentialRampToValueAtTime(260, t + 2.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.18); g.gain.setValueAtTime(0.42, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
    lfo.connect(lg); lg.connect(g.gain);
    const g3 = gn(0.5); o3.connect(g3);
    o.connect(ws); o2.connect(ws); g3.connect(ws); ws.connect(lp); lp.connect(g); out(g, D, 0.55);
    [o, o2, o3, lfo].forEach(x => { x.start(t); x.stop(t + 2.4); });
    sweepNoise(t, D, 1400, 220, 2.1, 0.32, 'bandpass', 0.6, 0.45);
    taikoSyn(t, 0.8, D, true);
  },
  shatter: (t, D) => {
    sweepNoise(t, D, 8000, 1500, 0.8, 0.5, 'highpass', 0.7, 0.5);
    for (let i = 0; i < 14; i++) metal(t + Math.random() * 0.5, D, 1800 + Math.random() * 3500, 0.05, 0.8);
    taikoSyn(t, 1, D, true); bell(t + 0.1, hz('D4'), 0.25, D, 5); bell(t + 0.1, hz('A4'), 0.15, D, 5);
  },
  heartbeat: (t, D) => { tone(t, D, 'sine', 70, 45, 0.12, 0.3, 0); tone(t + 0.16, D, 'sine', 60, 40, 0.12, 0.22, 0); },
  open: (t, D) => { tone(t, D, 'triangle', 660, 990, 0.12, 0.12); sweepNoise(t, D, 2000, 4000, 0.15, 0.05, 'highpass'); },
  close: (t, D) => { tone(t, D, 'triangle', 990, 660, 0.12, 0.1); },
  bush: (t, D) => { sweepNoise(t, D, 2500, 600, 0.25, 0.3, 'bandpass', 0.8, 0.1); },
  crow: (t, D) => { tone(t, D, 'sawtooth', 850, 520, 0.18, 0.06, 0.2); }
};

/* ---------- cinematic cold open: 3D spatial sound ----------
   Every source sits in a 3D room around the listener (HRTF panning, best on headphones):
   wind circles the head, drums land left, right and behind, the dragon passes overhead from
   behind to the front, and a long hall reverb holds it all together. */
const COLD = { on: false };
function setP(p, t, x, y, z, ramp) {
  if (p.positionX) { const m = ramp ? 'linearRampToValueAtTime' : 'setValueAtTime'; p.positionX[m](x, t); p.positionY[m](y, t); p.positionZ[m](z, t); }
  else if (!ramp && p.setPosition) p.setPosition(x, y, z);
}
function choir(t, notes, dur, v, D, att) {
  const c = AU.ctx, g = c.createGain(), end = adsr(g, t, att || 1.4, v, 0.6, v * 0.85, dur, 1.8), sum = gn(1);
  [[730, 1, 7], [1090, 0.55, 8], [2440, 0.22, 10]].forEach(([f, a, q]) => { const bp = filt('bandpass', f, q), fg = gn(a * 4.5); sum.connect(bp); bp.connect(fg); fg.connect(g); });
  const lp = filt('lowpass', 900, 0.5); sum.connect(lp); const lg0 = gn(0.35); lp.connect(lg0); lg0.connect(g);
  notes.forEach((f, i) => [-8, 8].forEach(dt => {
    const o = osc('sawtooth', f, t); o.detune.value = dt + (i % 2 ? 4 : -4);
    const lfo = osc('sine', 4.4 + i * 0.37, t), lg = gn(f * 0.007); lfo.connect(lg); lg.connect(o.frequency);
    const og = gn(1 / notes.length / 2); o.connect(og); og.connect(sum);
    o.start(t); o.stop(end + 0.05); lfo.start(t); lfo.stop(end + 0.05);
  }));
  out(g, D, 0.9);
}
function thunder(t, D) {
  sweepNoise(t, D, 5000, 900, 0.3, 0.55, 'highpass', 0.7, 0.6);
  sweepNoise(t + 0.04, D, 700, 60, 3.2, 0.6, 'lowpass', 0.7, 0.9);
  sweepNoise(t + 0.5, D, 400, 50, 2.6, 0.35, 'lowpass', 0.7, 0.9);
}
function subBoom(t, D) {
  tone(t, D, 'sine', 60, 24, 3.4, 1, 0.2); tone(t, D, 'triangle', 120, 38, 0.7, 0.4, 0.3);
  // upper-bass punch so the hit is felt on small speakers that can't reach the sub
  tone(t, D, 'triangle', 190, 88, 0.9, 0.55, 0.3); tone(t, D, 'sine', 110, 70, 1.3, 0.6, 0.2); sweepNoise(t, D, 900, 180, 0.5, 0.4, 'lowpass', 1.2, 0.4);
  sweepNoise(t, D, 1200, 45, 2.8, 0.75, 'lowpass', 0.8, 0.8); taikoSyn(t, 1, D, true); taikoSyn(t + 0.012, 0.9, D, true);
}
/* the cold open's trailer score: rendered offline as a real mixed and mastered track, fetched while the
   splash shows and decoded the moment sound wakes. If it isn't ready, the live synth score plays instead. */
const SCORE = { url: 'score/intro.mp3', bytes: null, buf: null, state: 'idle' };
/* the main theme "Dawn Must Rise" (Moon Choir version: a lone voice opens it, and after the climax the full choir sings the theme): recorded orchestra (VSCO 2 Community Edition samples, CC0) with choir, trumpets,
   harp and taiko from FluidR3 GM (MIT). It plays an intro once, then loops seamlessly between these two points. */
const THEME = { url: 'score/theme.mp3', bytes: null, buf: null, state: 'idle', keep: true, onReady: () => {
  // if the synth stand-in is already playing under the title, hand over to the real recording
  if (MUS.name === 'title' && !(MUS.D && MUS.D.src)) { MUS.name = null; playSong('title'); }
} };
const THEME_LOOP = [12.034545, 104.761818], THEME_GAIN = 1.55;
/* the zone songs, recorded the same way: two-minute pieces with a bridge and a full return, built on the theme's opening
   notes. Each one is kept compressed once fetched and only the song that is playing (and the next one) is decoded, so a
   phone never holds more than two of them in memory at once. */
const recTrack = (url, name) => ({ url, bytes: null, buf: null, state: 'idle', keep: true, onReady: () => { if (MUS.name === name && !(MUS.D && MUS.D.src)) { MUS.name = null; playSong(name); } } });
const REC = {
  village: { T: recTrack('score/z_village.mp3', 'village'), loop: [0.25, 114.535714], gain: 1.6 },
  forest: { T: recTrack('score/z_mistwood.mp3', 'forest'), loop: [0.25, 137.392857], gain: 1.75, lazy: true },
  hero: { T: recTrack('score/z_rooftops.mp3', 'hero'), loop: [0.25, 122.154762], gain: 1.5, lazy: true },
  peak: { T: recTrack('score/z_peak.mp3', 'peak'), loop: [0.25, 125.467391], gain: 1.55, lazy: true },
  frost: { T: recTrack('score/z_frostpine.mp3', 'frost'), loop: [0.25, 133.583333], gain: 1.7, lazy: true },
  cliffs: { T: recTrack('score/z_cliffs.mp3', 'cliffs'), loop: [0.25, 120.25], gain: 1.5, lazy: true },
  starfall: { T: recTrack('score/z_starfall.mp3', 'starfall'), loop: [0.25, 126.565789], gain: 1.6, lazy: true },
  moonless: { T: recTrack('score/z_moonless.mp3', 'moonless'), loop: [0.25, 116.613636], gain: 1.7, lazy: true },
  falls: { T: recTrack('score/z_falls.mp3', 'falls'), loop: [0.25, 106.916667], gain: 1.5, lazy: true },
  // Chapter 5: the ink world, the Lantern Festival, the Hall of Echoes and the last homecoming
  inkvale: { T: recTrack('score/z_inkvale.mp3', 'inkvale'), loop: [0.25, 141.426471], gain: 1.7, lazy: true },
  festival: { T: recTrack('score/z_festival.mp3', 'festival'), loop: [0.25, 96.25], gain: 1.55, lazy: true },
  echo: { T: recTrack('score/z_echo.mp3', 'echo'), loop: [0.25, 96.25], gain: 1.5, lazy: true },
  finale: { T: recTrack('score/z_finale.mp3', 'finale'), loop: [0.25, 120.25], gain: 1.6, lazy: true },
  // Chapter 6: the first night of winter, and the sled run down Wolfsnow Slope
  winter: { T: recTrack('score/z_winter.mp3', 'winter'), loop: [0.25, 126.565789], gain: 1.65, lazy: true },
  // Chapter 7: spring on the Hundred Steps, the stair up to the Moon Shrine
  steps: { T: recTrack('score/z_steps.mp3', 'steps'), loop: [0.25, 120.25], gain: 1.65, lazy: true },
  sled: { T: recTrack('score/z_sled.mp3', 'sled'), loop: [0.25, 79.15411], gain: 1.5, lazy: true },
  // Chapter 8: Sasanami, the river town beyond the pass
  sasanami: { T: recTrack('score/z_sasanami.mp3', 'sasanami'), loop: [0.25, 109.3409], gain: 1.65, lazy: true },
  // Chapters 9 to 12, each with its own song in a Japanese scale: the tea house waltz, the kite clan drums, the sunken
  // shrine and the paper fox market
  ch9: { T: recTrack('score/z_ch9.mp3', 'ch9'), loop: [0.25, 67.75], gain: 1.7, lazy: true },
  ch10: { T: recTrack('score/z_ch10.mp3', 'ch10'), loop: [0.25, 58.431818], gain: 1.7, lazy: true },
  ch11: { T: recTrack('score/z_ch11.mp3', 'ch11'), loop: [0.25, 72.977273], gain: 1.8, lazy: true },
  ch12: { T: recTrack('score/z_ch12.mp3', 'ch12'), loop: [0.25, 68.821429], gain: 1.7, lazy: true },
  // Chapter 13: the Archive of Bells, celesta and koto over strings in F yo
  ch13: { T: recTrack('score/z_ch13.mp3', 'ch13'), loop: [0.25, 91.678571], gain: 1.7, lazy: true },
  // Chapter 14: the Lighthouse Without a Light, harp rocking like a boat and a turning vibes figure, in Eb yo
  ch14: { T: recTrack('score/z_ch14.mp3', 'ch14'), loop: [0.25, 101.30263], gain: 1.7, lazy: true },
  ch15: { T: recTrack('score/z_ch15.mp3', 'ch15'), loop: [0.25, 80.25], gain: 1.7, lazy: true },
  ch16: { T: recTrack('score/z_ch16.mp3', 'ch16'), loop: [0.25, 109.964286], gain: 1.7, lazy: true },
  ch17: { T: recTrack('score/z_ch17b.mp3', 'ch17'), loop: [0.25, 87.522727], gain: 1.7, lazy: true },
  ch18: { T: recTrack('score/z_ch18b.mp3', 'ch18'), loop: [0.25, 87.522727], gain: 1.7, lazy: true },
  ch19: { T: recTrack('score/z_ch19.mp3', 'ch19'), loop: [0.25, 106.916667], gain: 1.7, lazy: true }, // Version 48.0: the Last Isle, tubular bells and choir climbing to a temple bell
  ch20: { T: recTrack('score/z_ch20.mp3', 'ch20'), loop: [0.25, 83.728261], gain: 1.7, lazy: true },
  ch21: { T: recTrack('score/z_ch21.mp3', 'ch21'), loop: [0.25, 101.302632], gain: 1.7, lazy: true }, // Version 48.2: the First Dojo, hammered dulcimer and nylon guitar
  ch22: { T: recTrack('score/z_ch22.mp3', 'ch22'), loop: [0.25, 101.788462], gain: 1.7, lazy: true } // Version 48.2: the Stair of Every Road, taiko and each act's voice // Version 48.0: homecoming, marimba, kalimba and celesta // Version 47.9d: new songs (Ch17 6/8 ghost ship in the rain, Ch18 3/4 piano mirror lake)
};
/* which recorded song each area plays, so the next one can be fetched and warmed up before the player arrives */
function zoneSongOf(id) {
  const G = typeof window !== 'undefined' && window.__g, F = (G && G.S && G.S.flags) || {};
  return ({ village: F.ch6 && !F.ch7 ? 'winter' : F.ch5 && !F.fest0 ? 'festival' : F.ch3 && !F.ch3boss ? 'moonless' : 'village', inkvale: 'inkvale', echoes: 'inkvale', kseal: 'inkvale', mistwood: 'forest', rooftops: 'hero', peak: 'peak', pass: 'frost', cliffs: 'cliffs', summit: 'cliffs',
    falls: 'falls', mirror: 'moonless', moon: 'moonless', fields: 'starfall', observatory: 'starfall', skybridge: 'starfall', snowpath: 'sled', frostcave: 'winter', aurora: 'winter', steps: 'steps', sasanami: 'sasanami', heronlake: 'sasanami', teahouse: 'ch9', cloudroof: 'ch9', shiose: 'ch11', seabed: 'ch11', bellhall: 'ch11', kamibi: 'ch12', foxtower: 'ch12', archive: 'ch13', bellstair: 'ch13', tomoshi: 'ch14', lamproom: 'ch14', narushima: 'ch15', raijinden: 'ch15', harusono: 'ch16', ichiboku: 'ch16', kitecliffs: 'ch10', galepeak: 'ch10', chochinmaru: 'ch17', tomo: 'ch17', kagamijima: 'ch18', kagaminoma: 'ch18', saihate: 'ch19', ishigane: 'ch19', tsukikage: 'ch20', tsukiniwa: 'ch20', hajimari: 'ch21', michi: 'ch22', tsukiura: 'ch22' })[id] || null;
}
function trackFetch(T) {
  if (T.state !== 'idle' || typeof fetch === 'undefined') return;
  T.state = 'fetching';
  fetch(T.url).then(r => { if (!r.ok) throw new Error('score ' + r.status); return r.arrayBuffer(); })
    .then(b => { T.bytes = b; T.state = 'fetched'; trackDecode(T); })
    .catch(() => { T.state = 'failed'; });
}
function trackDecode(T) {
  if (T.state !== 'fetched' || !AU.ctx) return;
  T.state = 'decoding';
  // a kept track decodes from a copy, because decoding hands the bytes over to the browser
  const ok = b => { if (T.state !== 'decoding') return; T.buf = b; T.state = 'ready'; if (!T.keep) T.bytes = null; if (T.onReady) T.onReady(); };
  const bad = () => { if (T.state === 'decoding') T.state = 'failed'; };
  try { const r = AU.ctx.decodeAudioData(T.keep ? T.bytes.slice(0) : T.bytes, ok, bad); if (r && r.then) r.then(ok, bad); } catch (e) { bad(); }
}
/* drop the decoded sound of every recorded song that isn't playing or about to play; the compressed copy stays */
function songEvict() {
  const keep = new Set([MUS.name, MUS.pre]);
  const drop = T => { if (T.keep && T.bytes && (T.state === 'ready' || T.state === 'decoding')) { T.buf = null; T.state = 'fetched'; } };
  for (const k in REC) if (!keep.has(k)) drop(REC[k].T);
  if (!keep.has('title')) drop(THEME);
}
const trackPending = T => T.state === 'fetching' || T.state === 'fetched' || T.state === 'decoding';
function scoreFetch() { trackFetch(THEME); trackFetch(SCORE); }
function scoreDecode() { trackDecode(THEME); trackDecode(SCORE); const w = MUS.want || MUS.name; if (REC[w]) trackDecode(REC[w].T); if (MUS.pre && REC[MUS.pre]) trackDecode(REC[MUS.pre].T); trackDecode(CUE.home); }
function scorePending() { return trackPending(SCORE); }
function themePending() { return trackPending(THEME); }
const COLD_LEN = 26;
function coldOpenAudio() {
  const c = AU.ctx; if (!c) return null;
  coldStopAudio(0);
  if (!AU.hall) { AU.hall = c.createConvolver(); AU.hall.buffer = makeImpulse(c, 5.2, 2.1); }
  const T0 = c.currentTime + 0.12, A = t => T0 + t;
  const bus = c.createGain(); bus.gain.setValueAtTime(0.0001, c.currentTime); bus.gain.linearRampToValueAtTime(0.8, T0 + 0.05);
  const sc = SCORE.buf;
  if (sc) { bus.gain.setValueAtTime(0.8, A(25.6)); bus.gain.linearRampToValueAtTime(0.0001, A(27.6)); }
  else { bus.gain.setValueAtTime(0.8, A(24.4)); bus.gain.linearRampToValueAtTime(0.0001, A(COLD_LEN + 1)); }
  bus.connect(AU.master);
  const verbIn = gn(1), verbOut = gn(0.8); verbIn.connect(AU.hall); AU.hall.connect(verbOut); verbOut.connect(bus);
  const pads = gn(1); pads.connect(bus);
  // the cut to silence before the title, then the sidechain-style duck under the boom
  pads.gain.setValueAtTime(1, A(21.35)); pads.gain.linearRampToValueAtTime(0.0001, A(21.5));
  pads.gain.setValueAtTime(0.15, A(22.0)); pads.gain.linearRampToValueAtTime(1, A(22.9));
  Object.assign(COLD, { on: true, T0, bus, pads, verbIn, verbOut, src: null });
  if (sc) { const s = c.createBufferSource(), g = gn(0.95); s.buffer = sc; s.connect(g); g.connect(bus); s.start(T0); COLD.src = s; }
  const Dp = { out: pads, send: verbIn };
  // every 3D source also gets a dry centred copy underneath, so it stays full on a phone speaker (mono) as well as in headphones
  const place = (t, x, y, z, toPads) => { const dst = toPads ? pads : bus, inp = gn(1), p = c.createPanner(), wet = gn(0.85), dry = gn(0.38); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.maxDistance = 60; p.rolloffFactor = 0.7; setP(p, A(t), x, y, z); inp.connect(p); p.connect(wet); wet.connect(dst); inp.connect(dry); dry.connect(dst); return { out: inp, send: verbIn, p }; };
  // low drone that slowly opens up
  [hz('D1'), hz('A1'), hz('D2')].forEach((f, i) => {
    const o = osc('sawtooth', f, T0), g = c.createGain(), lp = filt('lowpass', 160, 1);
    lp.frequency.setValueAtTime(160, T0); lp.frequency.linearRampToValueAtTime(700, A(21));
    g.gain.setValueAtTime(0.0001, T0); g.gain.linearRampToValueAtTime(0.13 / (i + 1), A(3)); g.gain.setValueAtTime(0.13 / (i + 1), A(21.3)); g.gain.linearRampToValueAtTime(0.0001, A(21.5));
    o.connect(lp); lp.connect(g); out(g, Dp, 0.3); o.start(T0); o.stop(A(21.6));
  });
  // two wind streams circling the listener in opposite directions
  for (let k = 0; k < 2; k++) {
    const sp = place(0, 3, 0, 0, true), n = noise(T0, COLD_LEN), bp = filt('bandpass', 500, 0.8), g = c.createGain();
    const wv = sc ? 0.55 : 1; // quieter under the full score
    g.gain.setValueAtTime(0.0001, T0); g.gain.linearRampToValueAtTime(0.3 * wv, A(2.5)); g.gain.setValueAtTime(0.3 * wv, A(20.4)); g.gain.linearRampToValueAtTime(0.5 * wv, A(21.4));
    g.gain.linearRampToValueAtTime(0.0001, A(21.5)); g.gain.linearRampToValueAtTime(0.16 * wv, A(23)); g.gain.linearRampToValueAtTime(0.0001, A(COLD_LEN));
    bp.frequency.setValueAtTime(400, T0); for (let s = 1.3; s < COLD_LEN; s += 1.3) bp.frequency.linearRampToValueAtTime(300 + Math.random() * 1000, A(s));
    for (let s = 0.25; s <= COLD_LEN; s += 0.25) { const a = (k ? Math.PI : 0) + s * (k ? -0.62 : 0.55); setP(sp.p, A(s), Math.cos(a) * 3.2, Math.sin(s * 0.7 + k) * 1.2, Math.sin(a) * 3.2, true); }
    n.connect(bp); bp.connect(g); out(g, sp, 0.4);
  }
  // the dragon passes overhead, from behind to the front (3D, on top of either score)
  const dr = place(6.9, 0, 2, 7);
  setP(dr.p, A(8.3), 0, 4, 0, true); setP(dr.p, A(9.9), 0, 1, -7, true);
  SFX.dragonRoar(A(7.1), dr); [6.9, 7.5, 8.1, 8.7, 9.3].forEach(t => SFX.wing(A(t), dr));
  if (sc) return T0;
  // choir
  const CH = (t, ns, d, v, att) => choir(A(t), ns.map(hz), d, v, Dp, att);
  CH(0.6, ['D3', 'F3', 'A3', 'D4'], 4.6, 0.11, 2.2); CH(5.6, ['Bb2', 'D3', 'F3', 'Bb3'], 4.0, 0.12); CH(10, ['G2', 'Bb2', 'D3', 'G3'], 3.2, 0.12);
  CH(13.5, ['F3', 'A3', 'C4', 'F4'], 2.7, 0.14, 0.8); CH(16.5, ['A2', 'D3', 'E3', 'A3'], 2.3, 0.15, 0.6); CH(19, ['A2', 'C#3', 'E3', 'A3'], 2.6, 0.17, 0.3);
  CH(22, ['D3', 'A3', 'D4', 'F4', 'A4'], 3.2, 0.2, 0.05);
  // lone flute over the forest, slightly left and in front
  const fl = place(10.1, -1.5, 0.4, -2.2);
  [['A4', 10.2, 0.7], ['D5', 10.9, 0.7], ['E5', 11.6, 0.45], ['F5', 12.05, 0.9], ['E5', 12.95, 0.4], ['D5', 13.35, 1.8]].forEach(([n, t, d]) => flute(A(t), hz(n), d, 0.16, fl));
  // drums placed around the room: [time, x, z, big, velocity]
  const hits = [[2.5, -4, -1, 1, 0.9], [4.0, 4, -1, 1, 0.9], [6.0, 0, 3, 1, 1], [8.25, -3, 2, 0, 0.7], [8.5, -3, 2, 0, 0.6], [10.0, -2.5, 3, 1, 0.85], [10.75, 2.5, 3, 1, 0.85], [11.5, 0, 4, 1, 0.9],
    [12.6, -3, -1, 0, 0.6], [12.85, 3, -1, 0, 0.6], [13.5, 0, -2, 1, 1], [18.0, -3.5, -1, 1, 1], [18.6, 3.5, -1, 1, 1], [19.0, 0, -2, 1, 1],
    [20.0, 0, 3, 1, 0.8], [20.4, -2, 2, 0, 0.7], [20.6, 2, 2, 0, 0.7], [20.8, 0, 2, 1, 0.9], [21.0, -1, -2, 0, 0.8], [21.15, 1, -2, 0, 0.8], [21.3, 0, -2, 1, 1]];
  // an accelerating roll that travels all the way around the listener
  for (let t = 15, gap = 0.32, i = 0; t < 17.45; t += gap, gap = Math.max(0.075, gap * 0.9), i++) hits.push([t, Math.cos(i * 0.8) * 3.5, Math.sin(i * 0.8) * 3.5, 0, 0.45 + (t - 15) * 0.2]);
  for (const [t, x, z, big, v] of hits) taiko(A(t), v, place(t, x, 0, z), !!big, 1.25);
  for (let t = 21.0; t < 21.45; t += 0.075) shime(A(t), 0.2, place(t, 0, 0.5, -1.5), 1.25);
  // thunder with the lightning
  thunder(A(6.0), place(6, 1, 3, -3)); thunder(A(18.0), place(18, -4, 3, -1)); thunder(A(18.6), place(18.6, 4, 3, -1));
  // brass
  horn(A(13.5), ['F3', 'A3', 'C4', 'F4'].map(hz), 2.8, 0.1, Dp, 2600); horn(A(16.5), ['A2', 'D3', 'E3', 'A3'].map(hz), 2.4, 0.11, Dp, 2800);
  horn(A(19.0), ['A2', 'C#3', 'E3', 'A3'].map(hz), 2.3, 0.14, Dp, 3400);
  // riser into the silence
  swell(A(19.6), 1.85, 0.12, Dp); tone(A(19.6), Dp, 'sawtooth', 90, 360, 1.85, 0.05, 0.3);
  // title slam: sub boom, brass, bell shimmer
  const mid = { out: bus, send: verbIn };
  subBoom(A(22.0), mid); sweepNoise(A(22.0), mid, 6000, 1200, 0.5, 0.35, 'highpass', 0.7, 0.8);
  horn(A(22.0), ['D3', 'A3', 'D4', 'F4', 'A4'].map(hz), 3.4, 0.2, mid, 4200); horn(A(22.0), ['D2', 'A2'].map(hz), 3.4, 0.16, mid, 1800);
  bell(A(22.15), hz('D6'), 0.09, mid, 4.5); bell(A(22.4), hz('A5'), 0.07, mid, 4.5);
  return T0;
}
function coldStopAudio(fade) {
  if (!COLD.on || !AU.ctx) return;
  const o = { bus: COLD.bus, verbIn: COLD.verbIn, verbOut: COLD.verbOut, src: COLD.src }, t = AU.ctx.currentTime;
  if (o.src) setTimeout(() => { try { o.src.stop(); } catch (e) {} }, (fade || 0) * 1000 * 6 + 50);
  COLD.on = false;
  try { o.bus.gain.cancelScheduledValues(t); o.bus.gain.setTargetAtTime(0.0001, t, Math.max(0.01, fade || 0.01)); } catch (e) {}
  setTimeout(() => { try { o.bus.disconnect(); o.verbIn.disconnect(); o.verbOut.disconnect(); } catch (e) {} }, (fade || 0) * 1000 * 6 + 60);
}
trackFetch(THEME); // the 3D game needs the main theme and the zone songs
for (const k in REC) if (!REC[k].lazy) trackFetch(REC[k].T);
function prefetchSong(n) { const R = REC[n]; if (R) { trackFetch(R.T); trackDecode(R.T); } }
/* fetch (compressed only) the songs of every area this one leads to */
function prefetchNear(Z) { try { for (const e of Z.exits || []) { const n = zoneSongOf(e.to); if (REC[n]) trackFetch(REC[n].T); } } catch (e) {} }
/* warm up the next area's song while the screen fades, so it is decoded by the time the area appears */
function warmSong(n) { if (!REC[n] || n === MUS.name) return; MUS.pre = n; songEvict(); prefetchSong(n); }
/* story scene music: short pieces that play once over a cutscene, then fade away */
const CUE = { home: { url: 'score/home.mp3', bytes: null, buf: null, state: 'idle' }, tease2: { url: 'score/shogun1.mp3', bytes: null, buf: null, state: 'idle' }, D: null };
function cueFetch(n) { if (CUE[n]) trackFetch(CUE[n]); }
function cuePlay(n, delay, gain) {
  const T = CUE[n], c = AU.ctx; if (!T || !c) return;
  cueStop(0.2);
  const at = c.currentTime + (delay || 0); CUE.want = { n, at, gain };
  if (!T.buf) {
    // not decoded yet: start it the moment it is, in step with the scene, unless that's more than a few seconds late
    trackFetch(T); trackDecode(T);
    T.onReady = () => { T.onReady = null; const w = CUE.want; if (w && w.n === n && c.currentTime - w.at < 4) cueStart(T, w.at, w.gain); };
    return;
  }
  cueStart(T, at, gain);
}
function cueStart(T, at, gain) {
  const c = AU.ctx, now = c.currentTime, late = Math.max(0, now + 0.02 - at), t = Math.max(at, now + 0.02);
  const g = c.createGain(), s = c.createBufferSource(); s.buffer = T.buf;
  g.gain.setValueAtTime(gain || 1.5, t); s.connect(g); g.connect(AU.musicBus); s.start(t, late);
  CUE.want = null; CUE.D = { g, s }; s.onended = () => { if (CUE.D && CUE.D.s === s) CUE.D = null; try { g.disconnect(); } catch (e) {} };
}
function cueStop(fade) {
  CUE.want = null; const D = CUE.D, c = AU.ctx; if (!D || !c) return; CUE.D = null;
  const t = c.currentTime; try { D.g.gain.cancelScheduledValues(t); D.g.gain.setTargetAtTime(0.0001, t, Math.max(0.02, fade || 0.6) / 3); D.s.stop(t + Math.max(0.1, fade || 0.6) + 0.2); } catch (e) {}
}
