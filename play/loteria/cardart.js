// Canvas art for the deck: card faces, the shared back, proof backs, the tabla, wood and papel picado.
import { fmt, dateEs } from '../shared/common.js';
import { idLine, proofRows, recText } from '../shared/shell.js';

export const CW = 384, CH = 538;
export const SUIT = {
  utxo: { c: '#3DDC84', es: 'UTXO art', en: 'UTXO art' },
  ord: { c: '#F5B83D', es: 'Ordinals', en: 'Ordinals' },
  acme: { c: '#6AA8FF', es: 'ACME', en: 'ACME' },
  cp: { c: '#7B5CFF', es: 'Counterparty', en: 'Counterparty' },
  x: { c: '#FF3D8B', es: 'Ethereum y Base', en: 'Ethereum & Base' },
};
const CREAM = '#F4EEDC', INK = '#1C1816';
const F = { num: '"Anton", "Impact", sans-serif', name: '"Anton", "Impact", sans-serif', mono: '"Geist Mono", ui-monospace, monospace', sans: '"Geist", system-ui, sans-serif' };
export const cardTitle = (card, lang = 'es') => card['t_' + lang] || [card.te || card.k, ''];

let paperNoise = null;
function noiseCanvas(w, h, amt = 14) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), d = x.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * amt * 2; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return c;
}
function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function fitFont(x, text, family, size, maxW, weight = '') {
  let s = size; do { x.font = `${weight} ${s}px ${family}`; if (x.measureText(text).width <= maxW) break; s -= 1; } while (s > 9); return s;
}
function edgeColor(img) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 8; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < 64; i++) { const px = i % 8, py = (i / 8) | 0; if (px && py && px < 7 && py < 7) continue; r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; n++; }
  return `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})`;
}
// Pixel works are first enlarged by whole pixels (kept with the card), then fitted smoothly: they fill the window at any size and stay sharp.
function bigPixels(card, img, iw, ih, s) {
  const m = Math.min(24, Math.ceil(s)); if (m < 2) return img;
  if (card._px && card._pm >= m) return card._px;
  const c = document.createElement('canvas'); c.width = iw * m; c.height = ih * m; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, c.width, c.height);
  card._px = c; card._pm = m; return c;
}
export function drawArt(x, img, card, X, Y, W, H) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (!iw || !ih) return;
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
  x.fillStyle = card._edge || (card._edge = edgeColor(img)); x.fillRect(X, Y, W, H);
  const s = Math.min(W / iw, H / ih), k = x.getTransform().a;   // k: how much this canvas enlarges the drawing
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(card.pix ? bigPixels(card, img, iw, ih, s * k) : img, X + (W - iw * s) / 2, Y + (H - ih * s) / 2, iw * s, ih * s);
  x.restore();
}
export function subline(card, lang = 'es') {
  const id = idLine(card, lang);
  if (card.block && card.kind !== 'x') return `${id} · ${lang === 'es' ? 'bloque' : 'block'} ${fmt(card.block)}`;
  return card.kind === 'x' ? `${id} · ${dateEs(card.date, lang)}` : id;
}

// ---------- the face
export function drawFace(card, img, w = CW, h = CH, lang = 'es') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / CW, h / CH);
  const suit = SUIT[card.suit];
  rr(x, 0, 0, CW, CH, 26); x.fillStyle = CREAM; x.fill(); x.save(); x.clip();
  paperNoise = paperNoise || noiseCanvas(192, 192, 10);
  x.globalAlpha = 0.18; x.globalCompositeOperation = 'multiply'; for (let yy = 0; yy < CH; yy += 192) for (let xx = 0; xx < CW; xx += 192) x.drawImage(paperNoise, xx, yy); x.restore();
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.lineWidth = 3; x.strokeStyle = INK; rr(x, 9, 9, CW - 18, CH - 18, 20); x.stroke();
  x.lineWidth = 7; x.strokeStyle = suit.c; rr(x, 17, 17, CW - 34, CH - 34, 15); x.stroke();
  const A = { x: 30, y: 30, w: CW - 60, h: CW - 60 };
  drawArt(x, img, card, A.x, A.y, A.w, A.h);
  x.lineWidth = 2.5; x.strokeStyle = INK; x.strokeRect(A.x, A.y, A.w, A.h);
  // number
  x.font = `34px ${F.num}`; const t = String(card.n); const tw = x.measureText(t).width;
  x.fillStyle = CREAM; x.fillRect(A.x, A.y, tw + 16, 44); x.strokeStyle = INK; x.lineWidth = 2; x.strokeRect(A.x, A.y, tw + 16, 44);
  x.fillStyle = INK; x.textBaseline = 'middle'; x.fillText(t, A.x + 8, A.y + 24);
  // name
  x.textAlign = 'center'; x.fillStyle = INK;
  const [name, sub] = cardTitle(card, lang), NAME = name.toUpperCase();
  const ns = fitFont(x, NAME, F.name, 40, CW - 56);
  x.font = `${ns}px ${F.name}`; x.fillText(NAME, CW / 2, A.y + A.h + (sub ? 38 : 46));
  if (sub) { const ss = fitFont(x, sub, F.sans, 15, CW - 60, '500'); x.font = `500 ${ss}px ${F.sans}`; x.fillStyle = '#5A4F47'; x.fillText(sub, CW / 2, A.y + A.h + 64); }
  const sl = subline(card, lang).toUpperCase(); const ms = fitFont(x, sl, F.mono, 12.5, CW - 56, '600');
  x.font = `600 ${ms}px ${F.mono}`; x.fillStyle = '#5A4F47'; x.fillText(sl, CW / 2, A.y + A.h + (sub ? 90 : 86));
  x.fillStyle = suit.c; for (let i = -3; i <= 3; i++) x.fillRect(CW / 2 + i * 14 - 4, CH - 40, 8, 8);
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  return c;
}

// ---------- the foil mask (same layout on every card)
export function drawFoilMask(w = CW, h = CH) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / CW, h / CH);
  x.fillStyle = '#000'; x.fillRect(0, 0, CW, CH);
  x.lineWidth = 7; x.strokeStyle = '#fff'; rr(x, 17, 17, CW - 34, CH - 34, 15); x.stroke();
  x.fillStyle = '#fff'; for (let i = -3; i <= 3; i++) x.fillRect(CW / 2 + i * 14 - 4, CH - 40, 8, 8);
  return c;
}

// ---------- the shared back
export function drawBack(w = CW, h = CH) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / CW, h / CH);
  rr(x, 0, 0, CW, CH, 26); x.fillStyle = '#0B1020'; x.fill(); x.save(); x.clip();
  const cols = Object.values(SUIT).map((s) => s.c);
  const cell = 16;
  for (let gy = 0; gy < CH / cell; gy++) for (let gx = 0; gx < CW / cell; gx++) {
    const dx = gx - CW / cell / 2 + 0.5, dy = gy - CH / cell / 2 + 0.5; const d = Math.abs(dx) + Math.abs(dy);
    if ((Math.floor(d) % 4) === 0) { x.globalAlpha = 0.55; x.fillStyle = cols[Math.floor(d / 4) % 5]; x.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6); }
  }
  x.globalAlpha = 1; x.restore();
  x.lineWidth = 7; x.strokeStyle = '#FF3D8B'; rr(x, 14, 14, CW - 28, CH - 28, 16); x.stroke();
  x.fillStyle = '#0B1020'; x.beginPath(); x.arc(CW / 2, CH / 2, 112, 0, Math.PI * 2); x.fill();
  x.lineWidth = 3; x.strokeStyle = '#F4EEDC'; x.stroke();
  x.fillStyle = '#F4EEDC'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `52px ${F.num}`; x.fillText('LOTERÍA', CW / 2, CH / 2 - 26);
  x.font = `26px ${F.num}`; x.fillText('DE BLOQUES', CW / 2, CH / 2 + 18);
  for (let i = 0; i < 3; i++) { x.strokeStyle = cols[i]; x.lineWidth = 3; x.strokeRect(CW / 2 - 40 + i * 28, CH / 2 + 48, 18, 18); if (i < 2) { x.beginPath(); x.moveTo(CW / 2 - 22 + i * 28, CH / 2 + 57); x.lineTo(CW / 2 - 12 + i * 28, CH / 2 + 57); x.stroke(); } }
  x.font = `600 13px ${F.mono}`; x.fillStyle = '#9AA4C0'; x.fillText('LU AMBRIZ', CW / 2, CH - 46);
  return c;
}

// ---------- a card's proof, printed on its back
export const proofLines = (card, lang = 'es', tip = null) => proofRows(card, lang, tip).map(([k, v]) => [k, v]);
export function drawProof(card, lang = 'es', w = CW, h = CH) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / CW, h / CH);
  const suit = SUIT[card.suit];
  rr(x, 0, 0, CW, CH, 26); x.fillStyle = '#0B1020'; x.fill();
  x.lineWidth = 6; x.strokeStyle = suit.c; rr(x, 14, 14, CW - 28, CH - 28, 16); x.stroke();
  x.fillStyle = suit.c; x.font = `40px ${F.num}`; x.fillText((lang === 'es' ? 'N.º ' : 'No. ') + card.n, 34, 72);
  const [name, sub] = cardTitle(card, lang), NAME = name.toUpperCase();
  x.fillStyle = '#EAEEF7'; const ns = fitFont(x, NAME, F.name, 30, CW - 68); x.font = `${ns}px ${F.name}`; x.fillText(NAME, 34, 112);
  x.font = `12px ${F.mono}`; x.fillStyle = '#9AA4C0';
  let y0 = wrap(x, [sub, idLine(card, lang)].filter(Boolean).join(' · '), 34, 136, CW - 68, 16, 2);
  if (card.rec && card.rec.length) { x.font = `600 12px ${F.mono}`; x.fillStyle = '#F5B83D'; y0 = wrap(x, recText(card.rec[0], lang), 34, y0 + 4, CW - 68, 16, 2); }
  let y = Math.max(184, y0 + 18);
  for (const [k, v] of proofLines(card, lang).slice(1)) {
    x.font = `600 11px ${F.mono}`; x.fillStyle = suit.c; x.fillText(k.toUpperCase(), 34, y);
    x.font = `13px ${F.mono}`; x.fillStyle = '#EAEEF7'; y = wrap(x, v, 34, y + 17, CW - 68, 16, 2) + 12;
    if (y > CH - 70) break;
  }
  x.font = `600 12px ${F.mono}`; x.fillStyle = '#9AA4C0'; x.fillText('luambriz.ar.io', 34, CH - 38);
  return c;
}
function wrap(x, text, X, Y, maxW, lh, maxLines) {
  const words = String(text).split(/\s+/).flatMap((w) => { if (x.measureText(w).width <= maxW) return [w]; const out = []; let a = ''; for (const ch of w) { if (x.measureText(a + ch).width > maxW) { out.push(a); a = ''; } a += ch; } return [...out, a]; }); let line = '', n = 0;   // a hash is longer than a line
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > maxW && line) { x.fillText(line, X, Y); Y += lh; line = w; if (++n >= maxLines - 1) { /* last line */ } } else line = t;
  }
  if (line) { x.fillText(line, X, Y); Y += lh; }
  return Y;
}

// ---------- the tabla board
export function drawBoard(title, w = 1024, h = 1434) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#FF3D8B'; x.fillRect(0, 0, w, h);
  x.fillStyle = CREAM; x.fillRect(22, 22, w - 44, h - 44);
  const n = noiseCanvas(256, 256, 12); x.globalAlpha = 0.16; x.globalCompositeOperation = 'multiply';
  for (let yy = 0; yy < h; yy += 256) for (let xx = 0; xx < w; xx += 256) x.drawImage(n, xx, yy);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.fillStyle = INK; x.font = `78px ${F.num}`; x.textBaseline = 'middle'; x.fillText('LOTERÍA DE BLOQUES', 52, 92);
  x.font = `600 22px ${F.mono}`; x.textAlign = 'right'; x.fillStyle = '#5A4F47'; x.fillText(title, w - 52, 80); x.fillText('LU AMBRIZ', w - 52, 112);
  x.textAlign = 'left';
  x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(52, 150); x.lineTo(w - 52, 150); x.stroke();
  return c;
}

// ---------- walnut table
export function drawWood(size = 1024) {
  const c = document.createElement('canvas'); c.width = size; c.height = size; const x = c.getContext('2d');
  const d = x.createImageData(size, size);
  const rnd = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let yy = 0; yy < size; yy++) {
    const plank = Math.floor(yy / (size / 6)); const off = rnd(plank) * 50;
    for (let xx = 0; xx < size; xx++) {
      const u = xx / size, v = yy / size;
      const ring = Math.sin((u * 3.0 + off) * 9 + Math.sin(v * 40 + plank) * 0.6 + Math.sin(u * 23 + plank * 3) * 0.35) * 0.5 + 0.5;
      const fine = Math.sin(v * size * 0.9 + Math.sin(u * 30 + plank) * 6) * 0.5 + 0.5;
      const k = 0.55 + ring * 0.3 + fine * 0.08 + (rnd(xx * 0.37 + yy * 13.1) - 0.5) * 0.06;
      const edge = (yy % (size / 6)) < 3 ? 0.45 : 1;
      const i = (yy * size + xx) * 4;
      d.data[i] = 92 * k * edge; d.data[i + 1] = 56 * k * edge; d.data[i + 2] = 34 * k * edge; d.data[i + 3] = 255;
    }
  }
  x.putImageData(d, 0, 0); return c;
}

// ---------- papel picado: four cut patterns in a 2x2 atlas (white paper, transparent cuts)
export function drawPicado(size = 1024) {
  const c = document.createElement('canvas'); c.width = size; c.height = size; const x = c.getContext('2d');
  const s = size / 2;
  for (let k = 0; k < 4; k++) {
    const X = (k % 2) * s, Y = Math.floor(k / 2) * s;
    x.save(); x.translate(X, Y);
    x.fillStyle = '#fff'; x.fillRect(0, 0, s, s * 0.9);
    for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(s * (i + 0.5) / 9, s * 0.9, s / 18, 0, Math.PI); x.fill(); }
    x.globalCompositeOperation = 'destination-out';
    x.fillRect(s * 0.06, s * 0.05, s * 0.88, s * 0.012);
    const cx = s / 2, cy = s * 0.46;
    if (k === 0) { // blocks and chain
      for (let gy = -3; gy <= 3; gy++) for (let gx = -3; gx <= 3; gx++) { if (Math.abs(gx) + Math.abs(gy) > 3) continue; x.fillRect(cx + gx * 46 - 15, cy + gy * 46 - 15, 30, 30); }
      for (let i = 0; i < 6; i++) x.fillRect(s * 0.1 + i * s * 0.14, s * 0.8, s * 0.07, s * 0.03);
    } else if (k === 1) { // moon and stars
      x.beginPath(); x.arc(cx - 20, cy, 92, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 22, cy - 18, 84, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'destination-out';
      for (const [sx, sy, r] of [[0.18, 0.2, 26], [0.82, 0.22, 22], [0.78, 0.7, 26], [0.2, 0.72, 20], [0.5, 0.12, 14]]) star(x, s * sx, s * sy, r);
    } else if (k === 2) { // flower
      for (let i = 0; i < 12; i++) { x.save(); x.translate(cx, cy); x.rotate(i * Math.PI / 6); x.beginPath(); x.ellipse(0, -78, 22, 52, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, cy, 14, 0, Math.PI * 2); x.fill();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; x.beginPath(); x.arc(cx + Math.cos(a) * 170, cy + Math.sin(a) * 160, 9, 0, Math.PI * 2); x.fill(); }
    } else { // word
      x.font = `bold ${s * 0.2}px "Anton", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LOTERÍA', cx, cy - 10);
      for (let i = 0; i < 7; i++) { x.save(); x.translate(s * 0.14 + i * s * 0.12, s * 0.72); x.rotate(Math.PI / 4); x.fillRect(-12, -12, 24, 24); x.restore(); }
      for (let i = 0; i < 7; i++) { x.save(); x.translate(s * 0.14 + i * s * 0.12, s * 0.2); x.rotate(Math.PI / 4); x.fillRect(-9, -9, 18, 18); x.restore(); }
    }
    x.restore();
  }
  return c;
}
function star(x, cx, cy, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr_ = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr_, cy + Math.sin(a) * rr_); }
  x.closePath(); x.fill();
}

// ---------- flat pictures of a tabla: the rivals' small ones and the one you can save
export function drawBean(x, cx, cy, r, turn = 0, corn = false) {   // seen from above; the rivals play with corn, as people do
  x.save(); x.translate(cx, cy); x.rotate(turn);
  x.shadowColor = '#0009'; x.shadowBlur = r * 0.5; x.shadowOffsetY = r * 0.22;
  const g = x.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r * 1.05);
  g.addColorStop(0, corn ? '#fff0b0' : '#b98566'); g.addColorStop(0.45, corn ? '#f7c948' : '#7c4731'); g.addColorStop(1, corn ? '#c98512' : '#2f140c');
  x.fillStyle = g; x.beginPath();
  if (corn) { x.moveTo(0, -r * 0.95); x.bezierCurveTo(r * 0.95, -r * 0.55, r * 0.9, r * 0.75, 0, r * 0.8); x.bezierCurveTo(-r * 0.9, r * 0.75, -r * 0.95, -r * 0.55, 0, -r * 0.95); } else x.ellipse(0, 0, r, r * 0.68, 0, 0, Math.PI * 2);
  x.fill(); x.shadowColor = 'transparent';
  if (!corn) { x.fillStyle = '#e2bf9a88'; for (let i = 0; i < 9; i++) { const a = i * 2.399 + turn, d = r * 0.2 + ((i * 37) % 11) / 11 * r * 0.5; x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.62, r * 0.07, r * 0.05, a, 0, Math.PI * 2); x.fill(); } }
  x.restore();
}
export function drawMini(c, w, h, { tabla, marks, line, deck, imgs }) {   // c: the canvas to draw on, w × h in screen pixels
  const k = Math.min(3, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = CREAM; x.fillRect(0, 0, w, h);
  const g = Math.max(1, w * 0.022), cw = (w - g * 5) / 4, ch = (h - g * 5) / 4;
  tabla.forEach((idx, i) => {
    const X = g + (i % 4) * (cw + g), Y = g + ((i / 4) | 0) * (ch + g), on = marks.has(i);
    if (imgs[idx]) drawArt(x, imgs[idx], deck[idx], X, Y, cw, ch); else { x.fillStyle = '#8f99b5'; x.fillRect(X, Y, cw, ch); }
    if (!on) { x.fillStyle = '#f4eedc9e'; x.fillRect(X, Y, cw, ch); } else drawBean(x, X + cw / 2, Y + ch / 2, Math.min(cw, ch) * 0.36, i * 1.3, true);
    if (line && line.includes(i)) { x.strokeStyle = '#FF3D8B'; x.lineWidth = Math.max(1.5, w * 0.022); x.strokeRect(X, Y, cw, ch); }
  });
}
export function drawTablaPicture({ tabla, marks, line, deck, imgs, lang, board, head, foot, site }) {   // 1080 × 1350, the size of a tall post
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#070A13'; x.fillRect(0, 0, W, H);
  const cols = Object.values(SUIT).map((s) => s.c), cell = 30;
  for (let gy = 0; gy <= H / cell; gy++) for (let gx = 0; gx <= W / cell; gx++) { const d = Math.abs(gx - W / cell / 2) + Math.abs(gy - H / cell / 2); if (Math.floor(d) % 4) continue; x.globalAlpha = 0.34; x.fillStyle = cols[Math.floor(d / 4) % 5]; x.fillRect(gx * cell - 6, gy * cell - 6, 12, 12); }
  x.globalAlpha = 1;
  const k = 0.84, bw = 1024 * k, bh = 1434 * k, bx = (W - bw) / 2, by = 24;
  x.shadowColor = '#000c'; x.shadowBlur = 50; x.shadowOffsetY = 14; x.drawImage(drawBoard(board), bx, by, bw, bh); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0;
  tabla.forEach((idx, i) => {
    const cw = 211.2 * k, ch = 295.7 * k, X = bx + (512 + ((i % 4) - 1.5) * 226.6) * k - cw / 2, Y = by + (781 + (((i / 4) | 0) - 1.5) * 311) * k - ch / 2, win = line && line.includes(i);
    x.shadowColor = '#0007'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.drawImage(drawFace(deck[idx], imgs[idx] || new Image(), Math.round(cw * 1.5), Math.round(ch * 1.5), lang), X, Y, cw, ch); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0;
    if (win) { x.strokeStyle = '#FF3D8B'; x.lineWidth = 8; rr(x, X - 3, Y - 3, cw + 6, ch + 6, 15); x.stroke(); }
    if (marks.has(i)) drawBean(x, X + cw * (0.72 + ((i * 7) % 5) * 0.03), Y + ch * 0.9, 21, i * 1.7);
  });
  const y0 = by + bh; x.fillStyle = '#070A13'; x.fillRect(0, y0 + 14, W, H - y0 - 14); x.textBaseline = 'middle'; const ym = (y0 + 14 + H) / 2 - 2;
  x.fillStyle = '#FF3D8B'; x.font = `72px ${F.num}`; x.fillText(head, 48, ym + 3); const hw = x.measureText(head).width;
  x.textAlign = 'right'; x.fillStyle = '#EAEEF7'; const fs = fitFont(x, foot, F.mono, 23, W - 48 * 2 - hw - 40, '600'); x.font = `600 ${fs}px ${F.mono}`; x.fillText(foot, W - 48, ym - 18); x.fillStyle = '#F5B83D'; x.font = `600 23px ${F.mono}`; x.fillText(site, W - 48, ym + 20);
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; return c;
}
