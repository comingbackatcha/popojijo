/* BGM.cfg picks the boss set: 'boss' for Emberfang, 'shogun' for Kurogumo (Chapter 2, fetched only when needed).
   Adaptive battle music and punchy combat sounds (recorded, original). Classic script; uses audio.js (AU, MUS, playSong).
   States: explore (the zone's own song), fight (Shadow Step), boss (Emberfang, three phase mixes kept in time).
   The phase mixes are the same 16 bars at three intensities: switching waits for the next bar line and
   crossfades, so it sounds like more of the orchestra joining in, never like a new song. */
const BGM = {
  base: 'score/', cfg: 'boss', want: null, mode: 'explore', phase: 0, bars: {}, t0: 0, cur: null, fightOff: 0, lastFight: -99, lastHit: 0,
  T: {
    boss1: { url: 'boss1.mp3' }, boss2: { url: 'boss2.mp3' }, boss3: { url: 'boss3.mp3' }, fight: { url: 'fight2.mp3' },
    stings: { url: 'stings.mp3' }, sfx: { url: 'sfx.mp3' },
    shogun1: { url: 'shogun1.mp3' }, shogun2: { url: 'shogun2.mp3' }, shogun3: { url: 'shogun3.mp3' },
    // Chapter 3, Oboro: phase 1 loom, phase 2 puppets, phase 3 the eclipse heartbeat, then the full mix for the moonfall
    oboro1: { url: 'oboro1.mp3' }, oboro2: { url: 'oboro2.mp3' }, oboro3: { url: 'oboro3.mp3' }, oboro4: { url: 'oboro4.mp3' },
    // Chapter 4, Sora: three phase mixes of one piece, and Sora's own intro and finisher in a file of their own
    sora1: { url: 'sora1.mp3' }, sora2: { url: 'sora2.mp3' }, sora3: { url: 'sora3.mp3' }, sorast: { url: 'sora_st.mp3' },
    // Chapter 5, Kage: three phase mixes of one piece, and its own intro and finisher
    kage1: { url: 'kage1.mp3' }, kage2: { url: 'kage2.mp3' }, kage3: { url: 'kage3.mp3' }, kagest: { url: 'kage_st.mp3' },
    kaza1: { url: 'kaza1.mp3' }, kaza2: { url: 'kaza2.mp3' }, kaza3: { url: 'kaza3.mp3' }, kazast: { url: 'kaza_st.mp3' }, jijo1: { url: 'jijo1.mp3' }, jijo2: { url: 'jijo2.mp3' }, jijo3: { url: 'jijo3.mp3' }, jijost: { url: 'jijo_st.mp3' }, heron1: { url: 'heron1.mp3' }, heron2: { url: 'heron2.mp3' }, heron3: { url: 'heron3.mp3' }, heronst: { url: 'heron_st.mp3' },
    power: { url: 'power.mp3' }
  },
  LOOP: { boss: { a: 0.25, len: 24.0, bar: 1.5 }, shogun: { a: 0.25, len: 160 / 7, bar: 10 / 7 }, fight: { a: 0.25, len: 25.6, bar: 1.6 }, oboro: { a: 0.25, len: 32.0, bar: 2.0 }, sora: { a: 0.25, len: 1920 / 66, bar: 120 / 66 }, kage: { a: 0.25, len: 30.0, bar: 1.875 }, kaza: { a: 0.25, len: 16 * 4 * 60 / 140, bar: 4 * 60 / 140 }, jijo: { a: 0.25, len: 16 * 4 * 60 / 132, bar: 4 * 60 / 132 }, heron: { a: 0.25, len: 16 * 4 * 60 / 136, bar: 4 * 60 / 136 } },
  ST: { bossIn: [0.0, 6.0, 3.02], bossEnd: [7.0, 7.0], victory: [15.0, 9.0], fightIn: [25.0, 4.0, 1.62], fightEnd: [30.0, 4.0], shogunIn: [35.0, 5.5, 0.02 + 20 / 7], shogunEnd: [41.0, 7.0], oboroIn: [49.0, 5.0, 4.02], oboroEnd: [55.0, 8.0], soraIn: [0.0, 5.0, 0.02 + 240 / 66, 'sorast'], soraEnd: [6.0, 8.0, 0, 'sorast'], kageIn: [0.0, 5.0, 0.02 + 3.75, 'kagest'], kageEnd: [6.0, 8.0, 0, 'kagest'], kazaIn: [0.0, 5.0, 0.02 + 8 * 60 / 140, 'kazast'], kazaEnd: [6.0, 8.0, 0, 'kazast'], jijoIn: [0.0, 5.0, 0.02 + 8 * 60 / 132, 'jijost'], jijoEnd: [6.0, 8.0, 0, 'jijost'], heronIn: [0.0, 5.0, 0.02 + 8 * 60 / 136, 'heronst'], heronEnd: [6.0, 8.0, 0, 'heronst'] },
  // power moves (power.mp3): Moon Cleave charge and release, the critical, Shadow Fang
  PW: { hum: [0.0, 1.4], koto: [1.6, 0.9], ready: [2.7, 2.2], cleave: [5.1, 1.6], cleaveFull: [7.0, 2.6], crit: [9.9, 3.0], fizzle: [13.2, 0.7], fang: [14.2, 1.6] },
  FX: { slash: [0.05, 0.3], hit: [1.55, 0.45], heavy: [3.05, 1.0], clink: [4.55, 0.5], bossHit: [6.05, 1.3], poof: [7.55, 0.75], hurt: [9.05, 0.45], throw: [10.55, 0.3], lunge: [12.05, 0.45], stun: [13.55, 1.2] },
  GAIN: 1.45
};
function bgmLoad(names) {
  (names || Object.keys(BGM.T).filter(k => !/^(shogun|oboro|sora|kage|kaza|jijo|heron)/.test(k))).forEach(k => {
    const T = BGM.T[k]; if (!T || T.state) return; T.state = 'fetching'; // Version 48.4: an unknown name no longer stops the rest loading
    fetch(BGM.base + T.url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { T.bytes = b; T.state = 'fetched'; bgmDecode(); }).catch(() => { T.state = 'failed'; });
  });
}
function bgmDecode() {
  if (!AU.ctx) return;
  for (const k in BGM.T) {
    const T = BGM.T[k]; if (T.state !== 'fetched') continue; T.state = 'decoding';
    const ok = b => { if (T.state === 'ready') return; T.buf = b; T.bytes = null; T.state = 'ready'; if (BGM.want && BGM.want.need.includes(k)) bgmRetry(); };
    const bad = () => { if (T.state !== 'ready') T.state = 'failed'; };
    try { const r = AU.ctx.decodeAudioData(T.bytes, ok, bad); if (r && r.then) r.then(ok, bad); } catch (e) { bad(); }
  }
}
const bgmReady = k => BGM.T[k] && BGM.T[k].state === 'ready';
function bgmBus() {
  const c = AU.ctx; if (!c) return null;
  if (!BGM.bus) {
    // the battle music goes through a ducker, so hits briefly push it down and land clearly on top
    BGM.duck = c.createGain(); BGM.duck.connect(AU.musicBus);
    BGM.bus = c.createGain(); BGM.bus.gain.value = BGM.GAIN; BGM.bus.connect(BGM.duck);
    BGM.fxBus = c.createGain(); BGM.fxBus.gain.value = 1.0; BGM.fxBus.connect(AU.sfxBus);
  }
  return BGM.bus;
}
function bgmVoice(buf, when, offset, loop, fadeIn) {
  const c = AU.ctx, g = c.createGain(), s = c.createBufferSource(); s.buffer = buf;
  if (loop) { s.loop = true; s.loopStart = loop.a; s.loopEnd = loop.a + loop.len; }
  g.gain.setValueAtTime(fadeIn ? 0.0001 : 1, when); if (fadeIn) g.gain.linearRampToValueAtTime(1, when + fadeIn);
  s.connect(g); g.connect(bgmBus()); s.start(Math.max(when, c.currentTime), offset);
  return { s, g };
}
function bgmStop(v, t, fade) {
  if (!v) return; const c = AU.ctx; t = Math.max(t, c.currentTime);
  try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0.0001, t + fade); v.s.stop(t + fade + 0.05); } catch (e) {}
}
function bgmSting(name, when) {
  const st = BGM.ST[name], src = (st && st[3]) || 'stings'; if (!AU.ctx || !st || !bgmReady(src)) return null;
  const c = AU.ctx; when = when || c.currentTime + 0.02;
  const g = c.createGain(), s = c.createBufferSource(); s.buffer = BGM.T[src].buf; s.connect(g); g.connect(bgmBus());
  s.start(when, st[0], st[1]); return { s, g, when };
}
// position in the loop at time t, for starting a phase mix in step with the one playing
function bgmOffset(L, t) { const p = ((t - BGM.t0) % L.len + L.len) % L.len; return L.a + p; }
function bgmNextBar(L, t) { const k = Math.ceil((t - BGM.t0) / L.bar - 0.02); return BGM.t0 + k * L.bar; }

/* public ------------------------------------------------------------------------------------- */
// music(state): 'explore' gives the zone song back; 'fight' and 'boss' start their recorded tracks
function bgmFight(on) {
  if (!AU.ctx) return;
  const c = AU.ctx, t = c.currentTime;
  if (on && BGM.mode === 'explore') {
    if (!bgmReady('fight') || !bgmReady('stings')) { BGM.want = { do: () => bgmFight(true), need: ['fight', 'stings'] }; return; }
    BGM.want = null; BGM.mode = 'fight'; BGM.exploreSong = MUS.name; playSong(null);
    const quick = t - BGM.lastFight < 6, L = BGM.LOOP.fight;
    let start = t + 0.05;
    if (!quick) { const s = bgmSting('fightIn', t + 0.03); start = t + 0.03 + BGM.ST.fightIn[2]; }
    BGM.t0 = start; BGM.cur = bgmVoice(BGM.T.fight.buf, start, L.a, L, quick ? 0.6 : 0);
  } else if (!on && BGM.mode === 'fight') {
    BGM.mode = 'explore'; BGM.lastFight = t; const L = BGM.LOOP.fight;
    const at = bgmNextBar(L, t); bgmStop(BGM.cur, at, 0.35); BGM.cur = null; bgmSting('fightEnd', at);
    const back = BGM.exploreSong; setTimeout(() => { if (BGM.mode === 'explore' && back && !MUS.name) playSong(back); }, Math.max(0, (at - t) * 1000) + 1800);
  }
}
function bgmBoss(phase) {
  try { if (typeof cueFetch === 'function') cueFetch('home'); } catch (e) {}
  if (!AU.ctx) { BGM.want = { do: () => bgmBoss(phase), need: [] }; return; }
  const c = AU.ctx, t = c.currentTime, K = BGM.cfg, L = BGM.LOOP[K], key = K + phase;
  const stf = (BGM.ST[K + 'In'] && BGM.ST[K + 'In'][3]) || 'stings';
  if (!bgmReady(key) || !bgmReady('stings') || !bgmReady(stf)) { BGM.want = { do: () => bgmBoss(phase), need: [key, 'stings', stf] }; try { bgmLoad([key, 'stings', stf].filter(k => BGM.T[k] && !BGM.T[k].state)); bgmDecode(); } catch (e) {} return; } // Version 48.4: a boss track that was never asked for is fetched here, so the boss music always starts
  BGM.want = null;
  if (BGM.mode !== 'boss') {
    if (BGM.mode === 'fight') bgmStop(BGM.cur, t, 0.3);
    BGM.mode = 'boss'; BGM.phase = phase; playSong(null);
    bgmSting(K + 'In', t + 0.03); BGM.t0 = t + 0.03 + BGM.ST[K + 'In'][2];
    BGM.cur = bgmVoice(BGM.T[key].buf, BGM.t0, L.a, L, 0); return;
  }
  if (phase === BGM.phase) return;
  // next bar line: the new mix starts in step and the old one fades under it
  const at = bgmNextBar(L, t + 0.08), old = BGM.cur;
  BGM.cur = bgmVoice(BGM.T[key].buf, at, bgmOffset(L, at), L, 0.9);
  bgmStop(old, at, 1.2); BGM.phase = phase;
  // a hit and a choir cry mark the change
  const tag = bgmSting('fightIn', at); if (tag) { tag.g.gain.value = 0.6; tag.s.stop(at + 0.9); }
}
function bgmBossEnd() {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  bgmStop(BGM.cur, t, 0.12); BGM.cur = null; BGM.mode = 'over'; bgmSting(BGM.cfg + 'End', t + 0.02);
}
// Version 42: the final blow. The battle music stops dead for a breath of silence, then the end sting lands with a
// full drum and choir hit. Returns false if there is no sound yet, so the caller can do the old ending instead.
function bgmFinalBlow(gap) {
  const c = AU.ctx; if (!c || c.state !== 'running') return false; const t = c.currentTime; gap = gap || 0.5;
  bgmStop(BGM.cur, t, 0.04); BGM.cur = null; BGM.mode = 'over'; BGM.want = null;
  if (AU.musicDuck) { const d = AU.musicDuck.gain; d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(0.0001, t + 0.04); d.setValueAtTime(0.0001, t + gap - 0.01); d.linearRampToValueAtTime(1, t + gap + 0.01); }
  bgmSting(BGM.cfg + 'End', t + gap);
  try { SFX.finalHit(t + gap, AU.SFX); } catch (e) {}
  return true;
}
function bgmVictory() { bgmSting('victory'); }
function bgmReset() { if (AU.ctx) bgmStop(BGM.cur, AU.ctx.currentTime, 0.6); BGM.cur = null; BGM.mode = 'explore'; BGM.want = null; }
function bgmRetry() { if (BGM.want) { const w = BGM.want; BGM.want = null; w.do(); } }
// a recorded combat sound; returns false if it isn't ready, so the caller can fall back to the synth one
function hitfx(name, vol, rate) {
  const c = AU.ctx; if (!c || c.state !== 'running' || !bgmReady('sfx')) return false;
  const f = BGM.FX[name]; if (!f) return false; bgmBus();
  const t = c.currentTime + 0.004, g = c.createGain(), s = c.createBufferSource(); s.buffer = BGM.T.sfx.buf;
  s.playbackRate.value = (rate || 1) * (0.96 + Math.random() * 0.08); g.gain.value = vol == null ? 1 : vol;
  s.connect(g); g.connect(BGM.fxBus); s.start(t, f[0], f[1] / s.playbackRate.value);
  // duck the battle music by about 4 dB for a moment so the hit lands
  if (name !== 'slash' && name !== 'throw' && name !== 'lunge' && BGM.duck) {
    const d = BGM.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(0.63, t + 0.012); d.setTargetAtTime(1, t + 0.09, 0.12);
  }
  return true;
}

// a power-move sound from power.mp3. Returns a handle with stop(fade), or null if it isn't ready yet.
// The music (zone songs and battle music alike) dips under it so the move is the loudest thing on screen.
function pwfx(name, opt) {
  opt = opt || {}; const c = AU.ctx; if (!c || c.state !== 'running' || !bgmReady('power')) return null;
  const f = BGM.PW[name]; if (!f) return null; bgmBus();
  const t = c.currentTime + 0.004 + (opt.delay || 0), g = c.createGain(), s = c.createBufferSource(); s.buffer = BGM.T.power.buf;
  s.playbackRate.value = opt.rate || 1; g.gain.value = opt.vol == null ? 1 : opt.vol;
  const from = Math.min(f[1] - 0.02, opt.from || 0), len = Math.min(f[1] - from, opt.len || 99);
  s.connect(g); g.connect(BGM.fxBus); s.start(t, f[0] + from, len / s.playbackRate.value);
  const dk = opt.duck == null ? 0.5 : opt.duck;
  if (dk < 1 && AU.musicDuck) { const d = AU.musicDuck.gain; d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(dk, t + 0.03); d.setTargetAtTime(1, t + (opt.hold || len * 0.6), 0.25); }
  return { stop(fade) { const n = c.currentTime; try { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0.0001, n + (fade || 0.08)); s.stop(n + (fade || 0.08) + 0.03); } catch (e) {} } };
}
// a moment of silence before the critical: the music drops out, then comes back with the choir
function pwHush(sec) {
  const c = AU.ctx; if (!c || !AU.musicDuck) return; const d = AU.musicDuck.gain, t = c.currentTime;
  d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(0.05, t + 0.06); d.setValueAtTime(0.05, t + sec); d.linearRampToValueAtTime(0.55, t + sec + 0.05); d.setTargetAtTime(1, t + sec + 1.4, 0.4);
}
