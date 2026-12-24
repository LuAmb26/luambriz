// Shared by Lotería de bloques and Noche de nodos (Lu Ambriz) on luambriz.ar.io. No outside libraries.

// ---------- in-page error panel (helps when a GPU or browser refuses something)
export function installDiag() {
  const box = document.createElement('div');
  box.id = 'diag';
  box.setAttribute('role', 'status');
  document.body.appendChild(box);
  const DEBUG = /[?&]debug\b/.test(location.search);
  const show = (msg) => {
    console.error(msg); window.__luErrors = (window.__luErrors || 0) + 1; window.__luLastError = String(msg).slice(0, 300);
    if (window.__luLeaving || !DEBUG) return;   // the box only with ?debug; visitors see the console only
    box.textContent = String(msg).slice(0, 400);
    box.classList.add('on');
    clearTimeout(box._t);
    box._t = setTimeout(() => box.classList.remove('on'), 9000);
  };
  addEventListener('error', (e) => show(e.message || e.error));
  addEventListener('unhandledrejection', (e) => show(e.reason && (e.reason.message || e.reason)));
  return show;
}

// ---------- WebGPU first; WebGL 2 when asked (?webgl) or after the GPU device was lost once in this visit
const UA = navigator.userAgent;
const CHROMIUM = /Chrome\/|Chromium\//.test(UA) && !/Firefox\/|FxiOS|CriOS|EdgiOS/.test(UA);   // WebGPU here is mature; Safari, iOS browsers and Firefox get WebGL 2
export const IS_CHROMIUM = CHROMIUM;
export const COARSE = matchMedia('(pointer: coarse)').matches;
export const QP = new URLSearchParams(location.search);   // test switches: ?debug ?webgl ?webgpu ?q= ?pr= ?aa=
export const FORCE_WEBGL = /[?&]webgl\b/.test(location.search) || (!CHROMIUM && !/[?&]webgpu\b/.test(location.search)) || (() => { try { return sessionStorage.getItem('lu-webgl') === '1'; } catch (e) { return false; } })();
function toWebGL() {
  try { sessionStorage.setItem('lu-webgl', '1'); } catch (e) { /* ignore */ }
  window.__luLeaving = true;
  location.replace(location.pathname + (location.search ? location.search + '&webgl' : '?webgl') + location.hash);
}
export async function startRenderer(renderer) {
  renderer.onDeviceLost = (info) => { console.warn('GPU device lost', info && info.message); if (!FORCE_WEBGL) toWebGL(); };
  try { await renderer.init(); } catch (e) { if (FORCE_WEBGL) throw e; toWebGL(); await new Promise(() => {}); }
}

// ---------- frame rate guard: on a slow GPU, draw at a lower pixel ratio (measured after a warm-up, at most twice)
// Big monitors at 2x would draw 10 to 15 million pixels a frame: keep the drawing buffer inside a budget.
export function fitPixelRatio(maxPr, budget) {
  const css = Math.max(1, innerWidth * innerHeight);
  return Math.max(1, Math.min(devicePixelRatio || 1, maxPr, Math.sqrt(budget / css)));
}

export function qualityGuard(renderer, onChange) {
  let t0 = 0, n = 0, steps = 0, done = false, warm = 0;
  const guard = (now) => {
    if (done || document.hidden) { t0 = 0; return; }
    if (!warm) { warm = now; return; }
    if (now - warm < 1500) return;
    if (!t0) { t0 = now; n = 0; return; }
    n++;
    if (now - t0 < 2500) return;
    const fps = (n * 1000) / (now - t0), pr = renderer.getPixelRatio();
    if (fps < 30 && pr > 1) { const next = pr > 1.5 ? 1.5 : 1; guard.cap = next; renderer.setPixelRatio(next); if (onChange) onChange(next); steps++; t0 = 0; warm = now; if (next <= 1 || steps >= 2) done = true; }
    else done = true;
  };
  guard.cap = Infinity;   // the lowest pixel ratio it has stepped down to; resizes keep under it
  return guard;
}

// ---------- ?debug: what this browser actually uses (graphics backend, GPU, frame rate, load), for screenshots
export function debugPanel(renderer, stats) {
  if (!QP.has('debug')) return () => {};
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;margin:0;padding:8px 10px;max-height:40vh;overflow:auto;font:11px/1.45 ui-monospace,Menlo,monospace;color:#d8ffe8;background:#000d;border:1px solid #fff4;border-radius:8px;white-space:pre-wrap;word-break:break-word;pointer-events:none';
  document.body.appendChild(el);
  let gpu = '…';
  (async () => {
    try {
      const b = renderer.backend;
      if (b && b.isWebGPUBackend) { const a = await navigator.gpu.requestAdapter(); const i = a && a.info; gpu = 'WebGPU · ' + (i ? [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ') : 'adapter info hidden'); }
      else { const gl = b && b.gl; const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); gpu = 'WebGL 2 · ' + (gl ? (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : '?'); }
    } catch (e) { gpu = 'GPU info error: ' + e.message; }
  })();
  let n = 0, t0 = performance.now(), worst = 0, prev = t0;
  return () => {
    const now = performance.now(); n++; worst = Math.max(worst, now - prev); prev = now;
    if (now - t0 < 1000) return;
    const fps = (n * 1000) / (now - t0), s = stats ? stats() : {};
    el.textContent = [gpu, navigator.userAgent,
      `screen ${innerWidth}×${innerHeight} · dpr ${devicePixelRatio} · pixel ratio ${renderer.getPixelRatio()} · canvas ${renderer.domElement.width}×${renderer.domElement.height}`,
      `${fps.toFixed(0)} fps · slowest frame ${worst.toFixed(0)} ms`,
      ...Object.entries(s).map(([k, v]) => `${k}: ${v}`),
      `errors: ${window.__luErrors || 0}${window.__luLastError ? ' · last: ' + window.__luLastError : ''}`].join('\n');
    n = 0; t0 = now; worst = 0;
  };
}

// ---------- deterministic randomness
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- blocks: live from mempool.space, with blockstream.info as backup (as her site does);
// offline (a local file, no network) it falls back to a simulation that is always labelled as one.
export class BlockFeed {
  constructor({ anchor, simEvery = 40000, onBlock, onStatus }) {
    this.anchor = anchor; this.simEvery = simEvery; this.onBlock = onBlock; this.onStatus = onStatus || (() => {});
    this.status = 'connecting'; this.height = null; this.hash = null; this.timer = null; this.running = false;
  }
  async _get(url, ms = 4500) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(url, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return (await r.text()).trim(); }
    finally { clearTimeout(t); }
  }
  async _tip() {
    for (const base of ['https://mempool.space/api', 'https://blockstream.info/api']) {
      try {
        const h = parseInt(await this._get(base + '/blocks/tip/height'), 10);
        const hash = await this._get(base + '/blocks/tip/hash');
        if (h > 0 && /^[0-9a-f]{64}$/.test(hash)) return { h, hash, base };
      } catch (e) { /* try the next one */ }
    }
    return null;
  }
  async _json(url, ms = 6000) { return JSON.parse(await this._get(url, ms)); }
  // pool, transaction count and time of a block (mempool.space only; null elsewhere)
  async details(hash) {
    if (this.status !== 'live' || !hash) return null;
    try {
      const b = await this._json('https://mempool.space/api/v1/block/' + hash);
      return { height: b.height, txs: b.tx_count, time: b.timestamp, size: b.size, pool: b.extras && b.extras.pool ? b.extras.pool.name : null };
    } catch (e) { return null; }
  }
  async hashAt(height) {
    if (this.status !== 'live' || !this.base) return null;
    try { const x = await this._get(this.base + '/block-height/' + height); return /^[0-9a-f]{64}$/.test(x) ? x : null; } catch (e) { return null; }
  }
  estimated() {
    const t0 = Date.parse(this.anchor.iso);
    return this.anchor.height + Math.max(0, Math.floor((Date.now() - t0) / 600000));
  }
  fakeHash(h) {
    const r = rng(hashStr('lu-block-' + h));
    let s = '0000000000000000000';
    while (s.length < 64) s += Math.floor(r() * 16).toString(16);
    return s;
  }
  async start() {
    if (this.running) return; this.running = true;
    this.onStatus('connecting');
    const tip = await this._tip();
    if (!this.running) return;
    if (tip) {
      this.status = 'live'; this.base = tip.base; this.height = tip.h; this.hash = tip.hash;
      this.onStatus('live'); this.onBlock({ height: tip.h, hash: tip.hash, first: true, live: true });
      this.timer = setInterval(async () => {
        const t = await this._tip();
        if (t && t.h > this.height) {
          for (let h = Math.max(this.height + 1, t.h - 5); h <= t.h; h++) this.onBlock({ height: h, hash: h === t.h ? t.hash : null, live: true });
          this.height = t.h; this.hash = t.hash;
        }
      }, 30000);
    } else {
      this.status = 'sim'; this.height = this.estimated(); this.hash = this.fakeHash(this.height);
      this.onStatus('sim'); this.onBlock({ height: this.height, hash: this.hash, first: true, live: false });
      const tick = () => {
        this.height += 1; this.hash = this.fakeHash(this.height);
        this.onBlock({ height: this.height, hash: this.hash, live: false });
        this.timer = setTimeout(tick, this.simEvery * (0.6 + Math.random() * 0.8));
      };
      this.timer = setTimeout(tick, this.simEvery * (0.6 + Math.random() * 0.8));
    }
  }
  stop() { this.running = false; clearInterval(this.timer); clearTimeout(this.timer); }
  next() { if (this.status === 'sim' && this.running) { clearTimeout(this.timer); this.height += 1; this.hash = this.fakeHash(this.height); this.onBlock({ height: this.height, hash: this.hash, live: false }); this.timer = setTimeout(() => this.next(), this.simEvery); } }
}

// ---------- tiny synth (WebAudio), started from a click
export class Sfx {
  constructor() { this.on = false; this.ctx = null; }
  unlock() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
        this.ctx = new C();
        this.out = this.ctx.createGain(); this.out.gain.value = 0.7;
        const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        this.out.connect(comp); comp.connect(this.ctx.destination);
        this.rev = this.ctx.createConvolver(); this.rev.buffer = this._impulse(1.6, 2.4);
        this.wet = this.ctx.createGain(); this.wet.gain.value = 0.22; this.rev.connect(this.wet); this.wet.connect(this.out);
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
      return true;
    } catch (e) { return false; }
  }
  _impulse(sec, decay) {
    const n = Math.floor(this.ctx.sampleRate * sec), b = this.ctx.createBuffer(2, n, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  _noise(dur) {
    const n = Math.floor(this.ctx.sampleRate * dur), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource(); s.buffer = b; return s;
  }
  _env(node, t, a, peak, dec) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); node.connect(g); g.connect(this.out); g.connect(this.rev); return g; }
  ok() { return this.on && this.ctx && this.ctx.state === 'running'; }
  flip(v = 1) {
    if (!this.ok()) return; const t = this.ctx.currentTime; const s = this._noise(0.12);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.1); f.Q.value = 0.8;
    s.connect(f); this._env(f, t, 0.004, 0.32 * v, 0.1); s.start(t); s.stop(t + 0.13);
  }
  tok(v = 1) {
    if (!this.ok()) return; const t = this.ctx.currentTime; const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.05);
    this._env(o, t, 0.002, 0.5 * v, 0.09); o.start(t); o.stop(t + 0.12);
    const s = this._noise(0.03); const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000; s.connect(f); this._env(f, t, 0.001, 0.12 * v, 0.02); s.start(t); s.stop(t + 0.03);
  }
  note(freq, t0 = 0, dur = 0.9, v = 0.35, type = 'marimba') {
    if (!this.ok()) return; const t = this.ctx.currentTime + t0;
    const parts = type === 'marimba' ? [[1, 1], [3.9, 0.28], [9.2, 0.08]] : [[1, 1], [2, 0.3], [3, 0.12]];
    for (const [m, a] of parts) { const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m; this._env(o, t, 0.004, v * a, dur / m ** 0.5); o.start(t); o.stop(t + dur + 0.1); }
  }
  chord(freqs, gap = 0.07, v = 0.28) { freqs.forEach((f, i) => this.note(f, i * gap, 1.1, v)); }
  shimmer(v = 0.25) {
    if (!this.ok()) return; const t = this.ctx.currentTime;
    for (let i = 0; i < 7; i++) { const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1800 + i * 330, t + i * 0.05); o.frequency.exponentialRampToValueAtTime(700 + i * 90, t + i * 0.05 + 0.9); this._env(o, t + i * 0.05, 0.02, v * 0.12, 0.9); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 1.0); }
  }
  shuffle() { if (!this.ok()) return; for (let i = 0; i < 9; i++) setTimeout(() => this.flip(0.5 + Math.random() * 0.4), i * 55 + Math.random() * 30); }
}

// ---------- the cantor's voice: Claude's tts capability if the page has it, else the browser's own
export class Voice {
  constructor() { this.on = false; this.tts = null; this._ready = this._init(); this.speaking = false; }
  async _init() {
    try { if (window.claude && typeof window.claude.use === 'function') this.tts = await window.claude.use('tts'); } catch (e) { this.tts = null; }
  }
  _browserVoice(lang = 'es') {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    if (lang === 'en') return vs.find((v) => /^en[-_]US/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
    return vs.find((v) => /es[-_]MX/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang)) || null;
  }
  available() { return !!(this.tts || window.speechSynthesis); }
  async say(text, lang = 'es') {
    if (!this.on) return;
    this.speaking = true;
    try {
      if (this.tts) {
        try { await this.tts.speak(text, { language: lang, rate: 0.95 }); return; } catch (e) { if (e && e.code === 'not_granted') this.tts = null; }
      }
      if (window.speechSynthesis) {
        await new Promise((res) => {
          const u = new SpeechSynthesisUtterance(text); const v = this._browserVoice(lang); if (v) u.voice = v; u.lang = v ? v.lang : (lang === 'es' ? 'es-MX' : 'en-US'); u.rate = 0.95; u.pitch = 1.02;
          u.onend = res; u.onerror = res; speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(res, 12000);
        });
      }
    } finally { this.speaking = false; }
  }
  stop() { try { this.tts && this.tts.stop(); } catch (e) { /* ignore */ } try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
}

export const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function dateEs(d, lang = 'es') {
  if (!d) return '—'; if (/^\d{4}$/.test(d)) return d; if (/^\d{4}-\d{2}$/.test(d)) { const [y, m] = d.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { month: 'short', year: 'numeric' }); }
  const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- the current frame as a picture. The canvas is copied; where a browser won't copy a WebGPU canvas, the frame is drawn once more into a texture and read back.
export async function grabFrame(THREE, renderer, post) {
  const cv = renderer.domElement, w = cv.width, h = cv.height, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h;
  post.render(); x.drawImage(cv, 0, 0);
  const s = x.getImageData(0, h >> 1, w, 1).data; for (let i = 3; i < s.length; i += 4) if (s[i]) return c;
  const rt = new THREE.RenderTarget(w, h); renderer.setRenderTarget(rt); post.render(); renderer.setRenderTarget(null);
  const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h); rt.dispose();
  const gpu = renderer.backend.isWebGPUBackend, row = w * 4, im = x.createImageData(w, h);   // WebGPU starts at the top row, WebGL at the bottom one
  for (let y = 0; y < h; y++) { const o = (gpu ? y : h - 1 - y) * row; im.data.set(px.subarray(o, o + row), y * row); }
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
  x.putImageData(im, 0, 0); return c;
}

// ---------- save a canvas as an image: the share sheet on phones and tablets, a download elsewhere. true = saved or shared, null = cancelled
export async function saveImage(c, name, title) {
  let blob = null; try { blob = await new Promise((r) => c.toBlob(r, 'image/png')); } catch (e) { return false; }
  if (!blob) return false;
  if (COARSE && navigator.canShare) {
    try { const f = new File([blob], name, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return true; } }
    catch (e) { if (e && e.name === 'AbortError') return null; }   // not allowed here: download instead
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); return true;
}
