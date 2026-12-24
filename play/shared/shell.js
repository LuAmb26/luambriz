// Shared frame for Lotería de bloques and Noche de nodos: settings that follow the site, the top bar,
// first-visit tips, the proof panel (built like the Work drawer) and messages to the site around it.
import { fmt, esc, dateEs } from './common.js';

const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

// ---------- the site around the room (same origin when opened from luambriz.ar.io)
let site = null;
try { if (window.parent !== window && window.parent.LUSITE) site = window.parent.LUSITE; } catch (e) { site = null; }
export const inSite = !!site;
const siteRoot = new URL('../../', location.href).href;
export function toSite(action, data = {}) {
  if (site) { try { site.room(action, data); return; } catch (e) { /* fall through */ } }
  const lang = getLang();
  if (action === 'work') location.href = siteRoot + '#' + (lang === 'es' ? 'es.' : '') + 'w-' + data.k;
  else if (action === 'close') location.href = siteRoot + (document.referrer.startsWith(siteRoot) ? '' : '#' + (lang === 'es' ? 'es' : 'home'));
  else if (action === 'open') location.href = siteRoot + '#' + (lang === 'es' ? 'es.' : '') + data.room;
}
export function siteLive() { try { return site ? site.live() : null; } catch (e) { return null; } }

// ---------- settings shared with the site: language, motion; sound is the rooms' own and starts off
export function getLang() {
  const q = new URLSearchParams(location.search).get('lang') || (location.hash.match(/^#(es|en)\b/) || [])[1];
  if (q === 'es' || q === 'en') return q;
  const s = LS.get('lu-lang'); if (s === 'es' || s === 'en') return s;
  return /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
}
export function setLang(l) { LS.set('lu-lang', l); document.documentElement.lang = l; if (site) try { site.room('lang', { lang: l }); } catch (e) { /* ignore */ } }
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function motionOff() { const m = LS.get('lu-motion'); return m === 'off' || (m !== 'on' && REDUCE); }
export function setMotion(off) { LS.set('lu-motion', off ? 'off' : 'on'); document.body.classList.toggle('still', off); if (site) try { site.room('motion', { off }); } catch (e) { /* ignore */ } }
export function soundOn() { return LS.get('lu-play-sound') === 'on'; }
export function setSound(on) { LS.set('lu-play-sound', on ? 'on' : 'off'); }
export const store = LS;

// ---------- words the frame needs in both languages
const W = {
  es: { back: 'Lu Ambriz', backFull: 'Volver a luambriz.ar.io', lang: 'EN', langL: 'English', soundOn: 'Sonido activado', soundOff: 'Sonido apagado', motionOn: 'Pausar movimiento', motionOff: 'Reanudar movimiento', help: 'Cómo se juega', close: 'Cerrar', next: 'Siguiente', done: 'Entendido', skip: 'Saltar', toWork: 'Ver en Work →', live: 'En vivo', snapshot: 'Instantánea', expand: 'Ver más', shrink: 'Ver menos' },
  en: { back: 'Lu Ambriz', backFull: 'Back to luambriz.ar.io', lang: 'ES', langL: 'Español', soundOn: 'Sound on', soundOff: 'Sound off', motionOn: 'Pause motion', motionOff: 'Resume motion', help: 'How to play', close: 'Close', next: 'Next', done: 'Got it', skip: 'Skip', toWork: 'View on Work →', live: 'Live', snapshot: 'Snapshot', expand: 'Show more', shrink: 'Show less' },
};
const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
  off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .6-1.5 1.2-1.5 2.3M12 17h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

// ---------- top bar
export function mountBar({ title, lang, onLang, onSound, onMotion, onHelp, extra = '' }) {
  const bar = document.createElement('header');
  bar.className = 'pbar';
  document.body.prepend(bar);
  const st = { lang, sound: soundOn(), still: motionOff() };
  document.body.classList.toggle('still', st.still);
  const render = () => {
    const w = W[st.lang];
    bar.innerHTML = `<button class="pback" id="pBack" aria-label="${w.back}: ${w.backFull}">${ICON.back}<span>${w.back}</span></button>
      <div class="ptitle" id="pTitle">${esc(typeof title === 'function' ? title(st.lang) : title)}</div>
      <div class="ptools">${extra}
        <button class="pchip" id="pLang" aria-label="${w.lang}, ${w.langL}" title="${w.langL}">${w.lang}</button>
        <button class="pchip" id="pSound" aria-pressed="${st.sound}" aria-label="${st.sound ? w.soundOn : w.soundOff}" title="${st.sound ? w.soundOn : w.soundOff}">${st.sound ? ICON.on : ICON.off}</button>
        <button class="pchip opt" id="pMotion" aria-pressed="${!st.still}" aria-label="${st.still ? w.motionOff : w.motionOn}" title="${st.still ? w.motionOff : w.motionOn}">${st.still ? ICON.play : ICON.pause}</button>
        <button class="pchip" id="pHelp" aria-label="${w.help}" title="${w.help}">${ICON.help}</button>
        <button class="pchip" id="pClose" aria-label="${w.close}" title="${w.close}">${ICON.x}</button></div>`;
    bar.querySelector('#pBack').onclick = () => toSite('close');
    bar.querySelector('#pClose').onclick = () => toSite('close');
    bar.querySelector('#pLang').onclick = () => { st.lang = st.lang === 'es' ? 'en' : 'es'; setLang(st.lang); render(); onLang && onLang(st.lang); };
    bar.querySelector('#pSound').onclick = () => { st.sound = !st.sound; setSound(st.sound); render(); onSound && onSound(st.sound); };
    bar.querySelector('#pMotion').onclick = () => { st.still = !st.still; setMotion(st.still); render(); onMotion && onMotion(st.still); };
    bar.querySelector('#pHelp').onclick = () => onHelp && onHelp();
    bar.dispatchEvent(new Event('render'));
  };
  render();
  return { el: bar, st, render, setLang(l) { st.lang = l; render(); } };
}

// ---------- first-visit tips (shown once; the help button brings them back)
export function tips(key, getSteps, getLangNow) {
  let box = null, i = 0, restore = null;
  const close = () => { if (!box) return; box.remove(); box = null; LS.set('lu-tips-' + key, '1'); restore && restore.focus && restore.focus(); };
  const draw = () => {
    const steps = getSteps(), w = W[getLangNow()], s = steps[i];
    box.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="tipT"><div class="dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <h2 id="tipT">${esc(s[0])}</h2><p>${esc(s[1])}</p><div class="row"><button class="pbtn sm" id="tipSkip">${w.skip}</button>
      <button class="pbtn sm primary" id="tipNext">${i < steps.length - 1 ? w.next : w.done}</button></div></div>`;
    box.querySelector('#tipSkip').onclick = close;
    box.querySelector('#tipNext').onclick = () => { if (i < steps.length - 1) { i++; draw(); } else close(); };
    box.querySelector('#tipNext').focus();
  };
  const open = () => { if (box) return; restore = document.activeElement; i = 0; box = document.createElement('div'); box.className = 'ptips'; document.body.appendChild(box); draw(); };
  return { open, close, isOpen: () => !!box, maybe() { if (!LS.get('lu-tips-' + key)) open(); } };
}

// ---------- the proof panel
let panelEl = null, panelRestore = null, panelOnClose = null;
// peek: on a phone the sheet opens half way (the handle or a swipe opens the rest), so the room stays in view
export function openPanel(html, { onClose, kind = '', lang = 'es', peek = false } = {}) {
  if (!panelEl) {
    panelEl = document.createElement('div'); panelEl.className = 'ppanel'; panelEl.setAttribute('role', 'dialog'); panelEl.setAttribute('aria-modal', 'false');
    document.body.appendChild(panelEl);
  }
  const was = panelEl.classList.contains('on'); panelRestore = panelRestore || document.activeElement; panelOnClose = onClose;
  if (!was || !peek) panelEl.classList.toggle('peek', peek); panelEl.classList.toggle('can', peek);
  panelEl.setAttribute('aria-label', kind || W[lang].expand);
  panelEl.innerHTML = `<div class="dhead"><button class="dgrab" aria-expanded="${!panelEl.classList.contains('peek')}"><i></i><span class="sr">${W[lang].expand}</span></button><span class="mono">${esc(kind)}</span><button class="dclose" aria-label="${W[lang].close}">×</button></div><div class="dbody">${html}</div>`;
  panelEl.querySelector('.dclose').onclick = closePanel;
  const grab = panelEl.querySelector('.dgrab'), head = panelEl.querySelector('.dhead'), size = (full) => { panelEl.classList.toggle('peek', !full); grab.setAttribute('aria-expanded', String(full)); grab.querySelector('span').textContent = full ? W[lang].shrink : W[lang].expand; };
  grab.onclick = () => size(panelEl.classList.contains('peek'));
  let y0 = null; head.onpointerdown = (e) => { y0 = e.target.closest('.dclose') ? null : e.clientY; };
  head.onpointerup = (e) => { if (y0 == null || !panelEl.classList.contains('can')) return; const d = e.clientY - y0; y0 = null; if (d < -24) size(true); else if (d > 24) { if (panelEl.classList.contains('peek')) closePanel(); else size(false); } };
  requestAnimationFrame(() => panelEl.classList.add('on'));
  setTimeout(() => panelEl.querySelector('.dclose').focus(), 60);
  return panelEl;
}
export function closePanel() {
  if (!panelEl || !panelEl.classList.contains('on')) return false;
  panelEl.classList.remove('on');
  const r = panelRestore; panelRestore = null; if (r && r.focus) r.focus();
  if (panelEl.contains(document.activeElement)) document.activeElement.blur();   // a closed panel keeps no focus
  const f = panelOnClose; panelOnClose = null; f && f();
  return true;
}
export const panelOpen = () => !!(panelEl && panelEl.classList.contains('on'));

export function toast(msg) {
  let el = document.querySelector('.ptoast');
  if (!el) { el = document.createElement('div'); el.className = 'ptoast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}

// ---------- a work's proof, with the site's own labels
const L = {
  es: { layer: 'Guardada en', block: 'Bloque', date: 'Fecha', tx: 'Transacción', file: 'Archivo', size: 'Tamaño', outs: 'Salidas con datos', supply: 'Ediciones', asset: 'Asset de Counterparty', enc: 'Codificación', insc: 'Inscripción', iid: 'ID de inscripción', sat: 'Sat', ar: 'Archivo en Arweave', series: 'Serie', chain: 'Cadena', std: 'Estándar', num: 'Número', rarity: 'Rareza', price: 'Precio', copies: 'También en Ordinals', twins: 'Inscrita también como', restamp: 'Re-stamp de', units: 'unidades', bytes: 'bytes', kb: 'llaves quemadas', confs: 'confirmaciones', disp: 'Dispensador abierto', left: 'quedan', live: 'en vivo', snap: 'instantánea del sitio', check: 'Revisa el dispensador en xcp.io antes de pagar. Es tu responsabilidad.',
    l_utxo: 'UTXO set · Bitcoin Stamps', l_witness: 'Witness del bloque · Ordinals', l_arweave: 'Arweave + Bitcoin', l_cp: 'Counterparty · imagen fuera de la cadena', l_x: 'Otra cadena',
    k_stamp: 'Arte UTXO', k_ordinal: 'Inscripción Ordinal', k_acme: 'Asset ACME', k_cp: 'Asset de Counterparty', k_x: 'Obra digital', enc_C: 'Clásico: multifirma 1 de 3', enc_O: 'OLGA: salidas P2WSH', copy: 'copia byte por byte del Stamp', alt: 'archivo alterno del Stamp', pointer: 'Huella SHA-256 y puntero en Bitcoin', nopointer: 'El puntero en Bitcoin no había confirmado en la última revisión del sitio', echo: 'Repetición de la inscripción' },
  en: { layer: 'Stored in', block: 'Block', date: 'Date', tx: 'Transaction', file: 'File', size: 'Size', outs: 'Data outputs', supply: 'Editions', asset: 'Counterparty asset', enc: 'Encoding', insc: 'Inscription', iid: 'Inscription ID', sat: 'Sat', ar: 'Arweave file', series: 'Series', chain: 'Chain', std: 'Standard', num: 'Number', rarity: 'Rarity', price: 'Price', copies: 'Also on Ordinals', twins: 'Also inscribed as', restamp: 'Re-stamp of', units: 'units', bytes: 'bytes', kb: 'keys burned', confs: 'confirmations', disp: 'Open dispenser', left: 'left', live: 'live', snap: "site's snapshot", check: 'Double-check the dispenser on xcp.io before you pay. It is your responsibility.',
    l_utxo: 'UTXO set · Bitcoin Stamps', l_witness: 'Block witness · Ordinals', l_arweave: 'Arweave + Bitcoin', l_cp: 'Counterparty · image kept off-chain', l_x: 'Another chain',
    k_stamp: 'UTXO art', k_ordinal: 'Ordinal inscription', k_acme: 'ACME asset', k_cp: 'Counterparty asset', k_x: 'Digital work', enc_C: 'Classic: bare 1-of-3 multisig', enc_O: 'OLGA: P2WSH outputs', copy: 'byte-for-byte copy of Stamp', alt: 'alternate file of Stamp', pointer: 'SHA-256 fingerprint and pointer on Bitcoin', nopointer: "The pointer on Bitcoin had not confirmed when the site last checked", echo: 'Repeat of inscription' },
};
export const labels = L;
export function idLine(w, lang) {
  if (w.kind === 'stamp') return 'Stamp #' + fmt(w.num);
  if (w.kind === 'ordinal') return (lang === 'es' ? 'Inscripción #' : 'Inscription #') + fmt(w.num);
  if (w.kind === 'acme') return 'ACME #' + fmt(w.num);
  if (w.kind === 'cp') return 'Counterparty · ' + (w.asset || w.te);
  const bits = [w.chain];
  if (w.std === 'MoonCat accessory') bits.push((lang === 'es' ? 'accesorio MoonCat #' : 'MoonCat accessory #') + w.num);
  else if (w.token) bits.push('token ' + w.token);
  else if (w.no) bits.push((lang === 'es' ? 'carta N.º ' : 'card No. ') + w.no);
  return bits.filter(Boolean).join(' · ');
}
export function layerOf(w) { return w.layer === 'utxo' ? 'utxo' : w.layer === 'witness' ? 'witness' : w.layer === 'arweave' ? 'arweave' : w.layer === 'cp' ? 'cp' : 'x'; }
export function title(w, lang) { return (lang === 'es' ? w.ts : w.te) || w.te || w.k; }
export function confirmations(w, tip) { return tip && w.block ? tip - w.block + 1 : null; }

const REC = {
  es: { firstBtc: 'Su primera obra en Bitcoin', firstNft: 'Su primer NFT (2021)', firstStampBlock: (v) => `De su primer bloque de stamps (${fmt(v)})`, newestStamp: 'Su stamp más reciente', lightest: (v) => `La más ligera de sus obras en el UTXO set: ${fmt(v)} bytes`, heaviest: (v) => `La más pesada de sus obras en el UTXO set: ${fmt(v)} bytes`, mostOuts: (v) => `La de más salidas: ${fmt(v)}`, mostEds: (v) => `La de más ediciones: ${fmt(v)}`, oneOfOne: 'Una sola edición: 1 de 1', satRarity: (v) => `Inscrita en un sat ${v === 'uncommon' ? 'poco común' : v}`, biggestOrd: (v) => `Su inscripción más grande: ${fmt(v[0])} × ${fmt(v[1])} px`, firstAcme: 'Su primera obra en ACME' },
  en: { firstBtc: 'Her first work on Bitcoin', firstNft: 'Her first NFT (2021)', firstStampBlock: (v) => `From her first block of stamps (${fmt(v)})`, newestStamp: 'Her newest stamp', lightest: (v) => `The lightest of her UTXO works: ${fmt(v)} bytes`, heaviest: (v) => `The heaviest of her UTXO works: ${fmt(v)} bytes`, mostOuts: (v) => `The most outputs: ${fmt(v)}`, mostEds: (v) => `The most editions: ${fmt(v)}`, oneOfOne: 'A single edition: 1 of 1', satRarity: (v) => `Inscribed on an ${v} sat`, biggestOrd: (v) => `Her largest inscription: ${fmt(v[0])} × ${fmt(v[1])} px`, firstAcme: 'Her first ACME work' },
};
export function recText(r, lang) { const f = REC[lang][r[0]]; return typeof f === 'function' ? f(r[1]) : f || ''; }

function mimeOf(w) { if (w.mime) return w.mime.replace('image/', '').toUpperCase(); const m = (w.art || w.full || w.px || '').match(/\.(png|gif|jpe?g|webp)/i); return m ? m[1].toUpperCase().replace('JPEG', 'JPG') : ''; }
export function proofRows(w, lang, tip) {
  const l = L[lang], rows = [];
  const lay = layerOf(w);
  rows.push([l.layer, l['l_' + lay]]);
  if (w.enc) rows.push([l.enc, l['enc_' + w.enc] + (w.kb ? ' · ' + l.kb : '')]);
  if (w.block) rows.push([l.block, fmt(w.block)]);
  if (w.date) rows.push([l.date, dateEs(w.date, lang)]);
  if (w.w && w.h) rows.push([l.file, (mimeOf(w) ? mimeOf(w) + ' · ' : '') + fmt(w.w) + ' × ' + fmt(w.h) + ' px']);
  if (w.bytes) rows.push([l.size, fmt(w.bytes) + ' ' + l.bytes]);
  if (w.outs) rows.push([l.outs, fmt(w.outs) + (w.spo ? ' × ' + fmt(w.spo) + ' sats' : '')]);
  const eds = w.sup || w.edMax || w.eds;
  if (eds && w.kind !== 'cp') rows.push([l.supply, fmt(eds) + (w.edSupply != null && w.edMax ? ' · ' + fmt(w.edSupply) + (lang === 'es' ? ' acuñadas' : ' minted') : '') + (w.left != null ? ' · ' + fmt(w.left) + ' ' + l.left : '')]);
  if (w.sat) rows.push([l.sat, lang === 'es' && w.sat === 'uncommon' ? 'poco común' : w.sat]);
  if (w.asset && w.kind !== 'cp') rows.push([l.asset, w.asset]);
  if (w.kind === 'cp' && w.sup) rows.push([l.supply, fmt(w.sup) + ' ' + l.units]);
  if (w.chain && w.kind === 'x') rows.push([l.chain, w.chain + (w.std ? ' · ' + w.std : '')]);
  if (w.base && w.base.no) rows.push(['Base', (lang === 'es' ? 'carta N.º ' : 'card No. ') + w.base.no + (w.base.rar ? ' · ' + w.base.rar : '')]);
  if (w.rar) rows.push([l.rarity, w.rar]);
  if (w.price) rows.push([l.price, w.price]);
  if (w.id) rows.push([l.iid, w.id, 'wide']);
  if (w.tx) rows.push([l.tx, w.tx, 'wide']);
  if (w.ar) rows.push([l.ar, w.ar, 'wide']);
  if (w.copies && w.copies.length) rows.push([l.copies, w.copies.map((n) => '#' + fmt(n)).join(' · '), 'wide']);
  if (w.twins && w.twins.length) rows.push([l.twins, w.twins.map((n) => '#' + fmt(n)).join(' · '), 'wide']);
  const c = confirmations(w, tip);
  if (c && lay !== 'x' && lay !== 'cp') rows.push([l.confs, fmt(c), 'wide']);
  return rows;
}
export function factsHtml(rows) { return '<dl class="facts">' + rows.map(([a, b, c]) => `<div class="${c || ''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('') + '</dl>'; }
export function dispHtml(w, lang, live) {
  const d = (live && live[w.k]) || w.disp;
  if (!d || !d.length) return '';
  const l = L[lang], best = d.slice().sort((a, b) => a[0] - b[0])[0];
  return `<p class="live"><i></i>${l.disp}: ${fmt(best[0])} sats · ${fmt(best[1])} ${l.left} <span style="color:var(--mute)">(${live && live[w.k] ? l.live : l.snap})</span></p><p class="check">${l.check}</p>`;
}
export function noteOf(w, lang) { return (lang === 'es' ? w.note_es : w.note_en) || w.note_en || ''; }
export const words = W;

// ---------- a button pressed with the mouse or a finger gives the focus back, so the space bar, Enter and the arrows go to the room again; keyboard users keep theirs
document.addEventListener('click', (e) => { const b = e.detail > 0 && e.target.closest && e.target.closest('button'); if (b && document.activeElement === b && !b.closest('.ppanel,.ptips,[role=dialog]')) b.blur(); });

// ---------- the site hides a room (Back to a work, or closing) and may show it again: rooms stop sound and motion meanwhile
const pauseFns = [];
export function onPause(fn) { pauseFns.push(fn); }
window.__luRoom = { pause(on) { pauseFns.forEach((f) => { try { f(on); } catch (e) { /* ignore */ } }); } };
