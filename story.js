/* Popo-Jijo story film: about 63 seconds before the title, built from Popo's artwork.
   Slow camera moves with parallax light, mist, embers and petals, subtitles, and the score 'The Smallest Ninja'.
   Every cut sits on the score's bar grid and the picture runs on the audio clock, so cuts land on the music.
   Shared by the 2D and 3D games: StoryFilm.load() early, then StoryFilm.play({ ctx, out, gain, onEnd }). */
(function () {
  'use strict';
  const BPM = 76, BEAT = 60 / BPM, BAR = 4 * BEAT, OFF = 0.1;
  const B = (bar, beat) => OFF + ((bar - 1) * 4 + (beat || 0)) * BEAT;
  const END = B(19) + 5.6, FADE = 1.1;
  // img, first bar, bars, zoom from/to, focus from/to, particles, glow colour, cut ('hard' cuts flash on a hit)
  const SHOTS = [
    { img: 's01-shrine', bar: 1, n: 2, z: [1.0, 1.14], f: [[0.5, 0.36], [0.5, 0.3]], fx: 'petal', glow: '255,190,120', cap: 'Tsukikage was a quiet valley, watched over by the Moon Shrine.' },
    { img: 's02-mist', bar: 3, n: 2, z: [1.16, 1.0], f: [[0.5, 0.34], [0.5, 0.4]], fx: 'mist', glow: '170,200,255', cap: 'Its smallest guardian was a fluffy puppy named Popo-Jijo.' },
    { img: 's03-face', bar: 5, n: 1, z: [1.0, 1.1], f: [[0.5, 0.36], [0.5, 0.32]], fx: 'mote', glow: '255,210,140', cap: 'Too small to be a ninja, they said.' },
    { img: 's04-dojo', bar: 6, n: 2, z: [1.22, 1.0], f: [[0.5, 0.42], [0.5, 0.5]], fx: 'mote', glow: '200,215,255', cap: 'So Popo trained, every dawn, until the katana felt light.' },
    { img: 's05-leap', bar: 8, n: 1, z: [1.0, 1.16], f: [[0.5, 0.4], [0.5, 0.34]], fx: 'petal', glow: '255,230,170', cap: 'To leap, to vanish, to strike.' },
    { img: 's06-orb', bar: 9, n: 2, z: [1.12, 1.34], f: [[0.5, 0.5], [0.5, 0.56]], fx: 'ember', glow: '120,170,255', cut: 'hard', cap: 'Then the dragon Emberfang woke, and buried the sky in ash.' },
    { img: 's07-lava', bar: 11, n: 1, z: [1.0, 1.16], f: [[0.5, 0.5], [0.46, 0.56]], fx: 'ember', glow: '255,120,40', cap: 'And the dawn stopped coming.' },
    { img: 's08-forest', bar: 12, n: 2, z: [1.0, 1.16], f: [[0.5, 0.5], [0.5, 0.6]], fx: 'mist', glow: '150,180,230', cap: 'While the valley hid in the dark, one small ninja ran toward it.' },
    { img: 's09-eyes', bar: 14, n: 1, z: [1.16, 1.05], f: [[0.5, 0.3], [0.5, 0.33]], fx: 'spark', glow: '255,140,60', cut: 'hard', cap: 'Not for glory.' },
    { img: 's10-heart', bar: 15, n: 1, z: [1.0, 1.1], f: [[0.5, 0.36], [0.5, 0.32]], fx: 'mote', glow: '255,200,140', cap: 'For everyone Popo loves.' },
    { img: 's11-fist', bar: 16, n: 1, z: [1.06, 1.24], f: [[0.5, 0.5], [0.58, 0.46]], fx: 'spark', glow: '120,190,255', cap: "Strength isn't size. It's heart." },
    { img: 's12-summit', bar: 17, n: 2, z: [1.3, 1.0], f: [[0.5, 0.6], [0.5, 0.46]], fx: 'mote', glow: '255,190,120', cut: 'hard', cap: 'Now the dawn needs Popo.' },
    { img: 's14-close2', bar: 19, n: 3, z: [1.08, 1.2], f: [[0.5, 0.36], [0.5, 0.33]], fx: 'mote', glow: '255,200,120', cut: 'hard', dim: 0.62, title: true }
  ];
  const XF = 0.55; // soft crossfade
  const FL = { ctx: null, url: 'score/story.mp3', base: 'img/story/', bytes: null, buf: null, state: 'idle', imgs: {}, on: false };

  function load(o) {
    Object.assign(FL, o || {});
    if (FL.state === 'idle') {
      FL.state = 'fetching';
      fetch(FL.url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { FL.bytes = b; FL.state = 'fetched'; if (FL.ctx) decode(FL.ctx); }).catch(() => { FL.state = 'failed'; });
    }
    for (const s of SHOTS) if (!FL.imgs[s.img]) { const im = new Image(); im.decoding = 'async'; im.src = FL.base + s.img + '.jpg'; FL.imgs[s.img] = im; }
  }
  function decode(ctx) {
    FL.ctx = ctx; if (!ctx || FL.state !== 'fetched') return;
    FL.state = 'decoding';
    const ok = b => { if (FL.state === 'ready') return; FL.buf = b; FL.bytes = null; FL.state = 'ready'; };
    const bad = () => { if (FL.state !== 'ready') FL.state = 'failed'; };
    try { const r = ctx.decodeAudioData(FL.bytes, ok, bad); if (r && r.then) r.then(ok, bad); } catch (e) { bad(); }
  }
  const pending = () => FL.state === 'fetching' || FL.state === 'fetched' || FL.state === 'decoding';

  // ---------- page parts ----------
  let ov, cv, g, capEl, titleEl, skipEl, W = 1, H = 1, dpr = 1;
  function css() {
    if (document.getElementById('sfCss')) return;
    const st = document.createElement('style'); st.id = 'sfCss';
    st.textContent = `#sfilm{position:fixed;inset:0;z-index:90;background:#000;overflow:hidden;transition:opacity ${FADE}s ease;touch-action:none;-webkit-user-select:none;user-select:none}
#sfilm.out{opacity:0;pointer-events:none}#sfilm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#sfilm .cap{position:absolute;left:0;right:0;bottom:calc(11vh + env(safe-area-inset-bottom,0px));padding:0 22px;text-align:center;font-family:"Cinzel","Trajan Pro",Georgia,serif;font-weight:600;
 font-size:clamp(17px,4.6vw,30px);line-height:1.35;letter-spacing:.03em;color:#fff6e4;text-shadow:0 2px 3px #000,0 0 22px rgba(0,0,0,.9);opacity:0;transform:translateY(8px);filter:blur(3px);
 transition:opacity .7s ease,transform 1.2s cubic-bezier(.2,.7,.2,1),filter .8s ease;max-width:900px;margin:0 auto}
#sfilm .cap.on{opacity:1;transform:none;filter:none}
#sfilm .ttl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;opacity:0;transform:scale(1.12);transition:opacity .25s ease,transform 4s cubic-bezier(.15,.7,.2,1)}
#sfilm .ttl.on{opacity:1;transform:scale(1)}
#sfilm .ttl b{font-family:"Cinzel","Trajan Pro",Georgia,serif;font-weight:900;font-size:clamp(46px,14vw,110px);line-height:.95;letter-spacing:.05em;background:linear-gradient(180deg,#fff3d1 0%,#f0c46e 45%,#b8742d 100%);
 -webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #3a1d08) drop-shadow(0 10px 30px rgba(0,0,0,.9))}
#sfilm .ttl i{font-style:normal;margin-top:14px;font-family:"Cinzel","Trajan Pro",Georgia,serif;letter-spacing:.42em;font-size:clamp(12px,3.4vw,18px);color:#f3c98a;text-shadow:0 2px 8px #000;opacity:0;transition:opacity 1.4s 1s ease}
#sfilm .ttl.on i{opacity:1}
#sfilm .skip{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:14px;font:700 14px/1 system-ui,sans-serif;letter-spacing:.08em;color:#fff4dc;background:rgba(10,8,20,.55);
 border:1px solid rgba(243,201,138,.55);border-radius:999px;padding:10px 16px;opacity:0;transition:opacity .6s ease;cursor:pointer;z-index:2}
#sfilm .skip.on{opacity:.9}`;
    document.head.appendChild(st);
  }
  function build() {
    css();
    ov = document.createElement('div'); ov.id = 'sfilm'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Story');
    cv = document.createElement('canvas'); g = cv.getContext('2d');
    capEl = document.createElement('div'); capEl.className = 'cap'; capEl.setAttribute('aria-live', 'polite');
    titleEl = document.createElement('div'); titleEl.className = 'ttl'; titleEl.innerHTML = '<b>Popo-Jijo</b><i>The Smallest Ninja</i>';
    skipEl = document.createElement('button'); skipEl.className = 'skip'; skipEl.type = 'button'; skipEl.textContent = 'Skip \u203A';
    skipEl.addEventListener('pointerdown', e => { e.stopPropagation(); }); skipEl.addEventListener('click', e => { e.stopPropagation(); finish(true); });
    ov.append(cv, capEl, titleEl, skipEl); document.body.appendChild(ov);
  }
  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1); W = Math.max(1, innerWidth); H = Math.max(1, innerHeight);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }

  // ---------- picture helpers ----------
  const blurC = {};
  function blurOf(im) { // a tiny copy drawn large is a cheap soft blur for the backdrop
    if (blurC[im.src]) return blurC[im.src];
    const c = document.createElement('canvas'); c.width = 36; c.height = Math.max(8, Math.round(36 * im.naturalHeight / im.naturalWidth));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return (blurC[im.src] = c);
  }
  let grain = null;
  function grainPat() {
    if (grain) return grain;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grain = g.createPattern(c, 'repeat'); return grain;
  }
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- particles, in three depths for parallax ----------
  let P = [];
  function seedParticles() {
    P = []; for (let i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), z: 0.35 + Math.random() * 1.3, r: Math.random(), a: Math.random() * 6.28, s: 0.5 + Math.random() });
  }
  function drawParticles(kind, t, camx, camy, alpha, glow) {
    if (alpha <= 0.01) return;
    g.save();
    for (const p of P) {
      const depth = p.z, par = depth * 0.9;
      let x, y, r, col, a = alpha;
      if (kind === 'ember' || kind === 'spark') {
        y = ((p.y - t * (0.05 + 0.08 * p.s) * depth) % 1 + 1) % 1; x = p.x + Math.sin(t * 1.3 * p.s + p.a) * 0.02;
        r = (kind === 'spark' ? 1.2 : 1.6) * depth * (0.6 + p.r); col = kind === 'spark' ? `rgba(150,210,255,${0.85 * a})` : `rgba(255,${110 + 70 * p.r | 0},40,${0.9 * a})`;
        a *= 0.5 + 0.5 * Math.sin(t * 6 * p.s + p.a);
      } else if (kind === 'petal') {
        y = ((p.y + t * (0.025 + 0.03 * p.s) * depth) % 1 + 1) % 1; x = ((p.x + t * 0.02 * depth + Math.sin(t * p.s + p.a) * 0.03) % 1 + 1) % 1;
        r = 2.4 * depth * (0.6 + p.r); col = `rgba(255,${190 + 30 * p.r | 0},${205 + 30 * p.r | 0},${0.8 * a})`;
      } else if (kind === 'mist') {
        if (p.r > 0.25) continue;
        y = 0.45 + p.y * 0.6; x = ((p.x + t * 0.012 * depth * (p.a > 3 ? 1 : -1)) % 1 + 1) % 1; r = (0.25 + p.s * 0.25) * Math.max(W, H) * 0.6;
        const gx = (x - 0.5 - camx * par) * W + W / 2, gy = (y - 0.5 - camy * par) * H + H / 2;
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, `rgba(200,212,235,${0.085 * a})`); gr.addColorStop(1, 'rgba(200,212,235,0)');
        g.fillStyle = gr; g.fillRect(gx - r, gy - r, r * 2, r * 2); continue;
      } else { // floating light motes
        y = ((p.y - t * 0.012 * depth) % 1 + 1) % 1; x = p.x + Math.sin(t * 0.4 * p.s + p.a) * 0.02;
        r = 1.6 * depth * (0.5 + p.r); col = `rgba(${glow},${0.55 * a * (0.5 + 0.5 * Math.sin(t * 2 * p.s + p.a))})`;
      }
      const sx = (x - 0.5 - camx * par) * W + W / 2, sy = (y - 0.5 - camy * par) * H + H / 2;
      g.globalCompositeOperation = 'lighter';
      if (depth > 1.2 && kind !== 'petal') { g.fillStyle = col.replace(/,([\d.]+)\)$/, (m, v) => ',' + (v * 0.18).toFixed(3) + ')'); g.beginPath(); g.arc(sx, sy, r * 2.6, 0, 7); g.fill(); }
      g.globalCompositeOperation = kind === 'petal' ? 'source-over' : 'lighter';
      g.fillStyle = col; g.beginPath();
      if (kind === 'petal') g.ellipse(sx, sy, r * 1.3, r * 0.7, t * p.s + p.a, 0, 7); else g.arc(sx, sy, r, 0, 7);
      g.fill();
    }
    g.restore();
  }

  // ---------- one shot ----------
  function drawShot(s, t, alpha, shake) {
    const im = FL.imgs[s.img]; if (!im || !im.complete || !im.naturalWidth) return;
    const t0 = B(s.bar), t1 = B(s.bar + s.n) + (s.title ? 3 : 0), k = ease((t - t0) / (t1 - t0)) * 0.85 + ((t - t0) / (t1 - t0)) * 0.15;
    const z = lerp(s.z[0], s.z[1], k), fx = lerp(s.f[0][0], s.f[1][0], k), fy = lerp(s.f[0][1], s.f[1][1], k);
    const iw = im.naturalWidth, ih = im.naturalHeight, cover = Math.max(W / iw, H / ih), contain = Math.min(W / iw, H / ih);
    const land = W / H > iw / ih * 1.25; // a tall picture on a wide screen: show more of it, over a soft backdrop
    const sc = (land ? contain + (cover - contain) * 0.3 : cover) * z;
    const dw = iw * sc, dh = ih * sc;
    let x = W / 2 - fx * dw, y = H / 2 - fy * dh;
    x = Math.min(land ? x : 0, Math.max(x, W - dw)); y = Math.min(0, Math.max(y, H - dh));
    if (land) x = W / 2 - dw / 2 + (0.5 - fx) * dw * 0.15;
    g.save(); g.globalAlpha = alpha; g.translate(shake[0], shake[1]);
    if (land) { // the backdrop moves less than the picture: depth
      const bb = blurOf(im), bs = Math.max(W / bb.width, H / bb.height) * 1.25 * (1 + (z - 1) * 0.4);
      g.imageSmoothingQuality = 'high'; g.drawImage(bb, W / 2 - bb.width * bs / 2 - (fx - 0.5) * W * 0.1, H / 2 - bb.height * bs / 2 - (fy - 0.5) * H * 0.1, bb.width * bs, bb.height * bs);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, H);
    }
    g.drawImage(im, x, y, dw, dh);
    if (land) { // feather the picture's sides into the backdrop
      const e = dw * 0.14;
      let gr = g.createLinearGradient(x, 0, x + e, 0); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 1, 0, e + 1, H);
      gr = g.createLinearGradient(x + dw, 0, x + dw - e, 0); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dw - e, 0, e + 1, H);
    }
    if (s.dim) { g.fillStyle = `rgba(0,0,0,${s.dim * ease((t - t0) / 1.5)})`; g.fillRect(0, 0, W, H); }
    // a soft light from above in the shot's colour
    g.globalCompositeOperation = 'screen';
    const lx = W * (0.5 + (fx - 0.5) * 0.6) + Math.sin(t * 0.3) * W * 0.05, gr2 = g.createRadialGradient(lx, -H * 0.1, 0, lx, -H * 0.1, H * 0.9);
    gr2.addColorStop(0, `rgba(${s.glow},.22)`); gr2.addColorStop(1, `rgba(${s.glow},0)`); g.fillStyle = gr2; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    drawParticles(s.fx, t, (fx - 0.5) * 0.25 + (z - 1) * 0.1, (fy - 0.5) * 0.25, alpha, s.glow);
    g.restore();
  }

  // ---------- running ----------
  let T0 = null, p0 = 0, src = null, bus = null, raf = 0, opts = {}, ending = false, capIdx = -1, lastT = 0, skipShown = false;
  function now() {
    const c = FL.ctx;
    if (T0 != null && c && c.state === 'running') return c.currentTime - T0;
    return (performance.now() - p0) / 1000;
  }
  function startAudio(at) {
    const c = FL.ctx; if (!c || !FL.buf || c.state !== 'running' || src) return false;
    bus = c.createGain(); bus.gain.value = opts.gain == null ? 0.78 : opts.gain; bus.connect(opts.out || c.destination);
    src = c.createBufferSource(); src.buffer = FL.buf; src.connect(bus);
    const when = c.currentTime + 0.08; src.start(when, Math.max(0, at)); T0 = when - Math.max(0, at); return true;
  }
  function stopAudio(fade) {
    if (!bus || !FL.ctx) return; const c = FL.ctx, b = bus, s = src; bus = null; src = null;
    try { b.gain.cancelScheduledValues(c.currentTime); b.gain.setTargetAtTime(0.0001, c.currentTime, Math.max(0.02, fade / 3)); } catch (e) {}
    setTimeout(() => { try { s.stop(); } catch (e) {} try { b.disconnect(); } catch (e) {} }, fade * 1000 + 200);
  }
  function frame() {
    if (!FL.on) return;
    raf = requestAnimationFrame(frame);
    let t = now();
    if (T0 == null && FL.state === 'ready' && FL.ctx && FL.ctx.state === 'running' && t < END - 3) { if (startAudio(t)) t = now(); }
    if (T0 == null && FL.ctx && FL.state === 'fetched') decode(FL.ctx);
    lastT = t;
    if (t > 1 && !skipShown) { skipShown = true; skipEl.classList.add('on'); }
    if (t >= END && !ending) finish(false);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    // which shot, and the one fading out under it
    let i = SHOTS.length - 1; while (i > 0 && t < B(SHOTS[i].bar)) i--;
    const s = SHOTS[i], ts = B(s.bar);
    // shake and flash on the hits
    let shake = [0, 0], flash = 0;
    for (const hb of [9, 14, 17, 19]) { const d = t - B(hb); if (d >= 0 && d < 0.6) { const a = (1 - d / 0.6) * (hb === 19 ? 9 : 6); shake = [Math.sin(d * 70) * a, Math.cos(d * 55) * a * 0.7]; flash = Math.max(flash, (1 - d / 0.35) * (hb === 9 || hb === 19 ? 0.85 : 0.5)); } }
    if (opts.reduceMotion) shake = [0, 0];
    const intro = ease(t / 1.6);
    if (s.cut !== 'hard' && i > 0 && t - ts < XF) { drawShot(SHOTS[i - 1], t, intro, shake); drawShot(s, t, ease((t - ts) / XF), shake); }
    else drawShot(s, t, i === 0 ? intro : 1, shake);
    // letterbox, vignette and grain
    const bar = Math.round(H * (W > H ? 0.085 : 0.06));
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = 0.05; g.globalCompositeOperation = 'overlay'; g.fillStyle = grainPat(); g.translate((Math.random() * 128) | 0, (Math.random() * 128) | 0); g.fillRect(-128, -128, W + 256, H + 256); g.restore();
    g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    if (flash > 0) { g.fillStyle = `rgba(255,244,225,${Math.min(1, flash)})`; g.fillRect(0, 0, W, H); }
    // subtitles
    const ci = (s.cap && t > ts + 0.45 && t < B(s.bar + s.n) - 0.35) ? i : -1;
    if (ci !== capIdx) { capIdx = ci; if (ci < 0) capEl.classList.remove('on'); else { capEl.textContent = s.cap; capEl.classList.remove('on'); void capEl.offsetWidth; capEl.classList.add('on'); } }
    titleEl.classList.toggle('on', t >= B(19) + 0.02);
  }
  function onKey(e) {
    if (!FL.on) return;
    if (['Escape', 'Enter', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); finish(true); }
    else e.stopPropagation();
  }
  function onVis() { if (document.hidden && FL.on) finish(true, true); }
  function finish(skipped, quiet) {
    if (!FL.on || ending) return; ending = true;
    stopAudio(skipped ? 0.4 : FADE);
    capEl.classList.remove('on'); ov.classList.add('out'); skipEl.classList.remove('on');
    window.removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', resize);
    const cb = opts.onEnd; opts.onEnd = null;
    try { if (cb) cb(!!skipped); } catch (e) { console.error(e); }
    setTimeout(() => { FL.on = false; cancelAnimationFrame(raf); if (ov) { ov.remove(); ov = null; } }, FADE * 1000 + 50);
  }
  function play(o) {
    if (FL.on) return;
    opts = Object.assign({}, o || {}); ending = false; capIdx = -1; skipShown = false; T0 = null; src = null; bus = null;
    try { opts.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (opts.ctx) { FL.ctx = opts.ctx; if (FL.state === 'fetched') decode(opts.ctx); }
    build(); resize(); seedParticles();
    window.addEventListener('resize', resize); window.addEventListener('keydown', onKey, true); document.addEventListener('visibilitychange', onVis);
    FL.on = true; p0 = performance.now();
    startAudio(0);
    raf = requestAnimationFrame(frame);
  }
  window.StoryFilm = { load, decode, play, pending, get on() { return FL.on; }, get time() { return lastT; }, get audio() { return T0 != null; }, END, skip: () => finish(true) };
})();
