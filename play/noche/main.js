import * as THREE from 'three/webgpu';
import { attribute, uniform, uniformArray, vec2, vec3, vec4, float, int, mix, sin, cos, exp, log, atan, dot, cross, normalize, length, clamp, smoothstep, sqrt, time, uv, hash, vertexIndex, instanceIndex, instancedBufferAttribute, positionLocal, positionWorld, pass, screenUV, max as tmax, min as tmin, mx_noise_float, texture, floatBitsToUint, uint, select as choose } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { installDiag, FORCE_WEBGL, startRenderer, qualityGuard, fitPixelRatio, debugPanel, IS_CHROMIUM, COARSE, QP, rng, saveImage, grabFrame, BlockFeed, Sfx, fmt, esc, dateEs } from '../shared/common.js';
import { mountBar, onPause, tips as makeTips, openPanel, closePanel, panelOpen, toast as shellToast, getLang, soundOn, motionOff, toSite, siteLive, idLine, proofRows, factsHtml, dispHtml, noteOf, recText, layerOf, title as wtitle, store } from '../shared/shell.js';

const diag = installDiag();
const $ = (s) => document.querySelector(s);
const FULL = /[?&#]full\b/.test(location.href);
const LITE = /[?&#]lite\b/.test(location.href) || (!FULL && COARSE && Math.min(screen.width, screen.height) < 820);   // phones
const TABLET = !LITE && !FULL && COARSE;
// How much the GPU draws per frame. Huge point counts made Apple GPUs in Safari drop parts of the frame (black tiles), so
// every work is capped (its brightest pixels stay; big works are sampled evenly) and only Chrome/Edge on a computer get the dense sky.
const TIER = LITE ? 0 : TABLET ? 1 : IS_CHROMIUM ? 3 : 2;
const DUST_Q = +QP.get('q') || [4000, 8000, 16000, 64000][TIER];            // most stars any one work gets
const CELLS = [[16, 12, 8, 6], [20, 14, 8, 6], [26, 18, 10, 8], [34, 24, 12, 12]][TIER];   // bright stars per side: UTXO, other, galaxy, echo
const PR_MAX = +QP.get('pr') || [1, 1.5, 1.5, 2][TIER];
const PX_BUDGET = (+QP.get('px') || [1.5, 3, 3.2, 5][TIER]) * 1e6;           // drawing-buffer pixels
let prCap = Infinity;
const prNow = () => Math.min(fitPixelRatio(PR_MAX, PX_BUDGET), prCap);
const PROBE = /[?&#]probe\b/.test(location.href);
const EXHIBIT = QP.has('tour');   // ?tour (or ?tour=all): for a screen in a show; the tour starts by itself and repeats
// 0: everything · 1: without the glow pass · 2: also without the finest stars. The picture check (below) raises it if a graphics card fails.
let SAFE = Math.max(0, Math.min(2, QP.has('safe') ? +QP.get('safe') || 0 : +(store.get('lu-noche-safe') || 0)));
const WEBGL = FORCE_WEBGL;
const DEEP = new URLSearchParams(location.search).get('w');
let STILL = motionOff();
const D2R = Math.PI / 180;
const R = 2500;                                 // sky radius
const QUOTE = '“Es caro… pero es el costo de una eternidad innegable.”';
const S = {
  es: { enter: 'Entrar a la noche', again: 'Volver a la noche', loading: (a, b) => `Encendiendo el cielo… ${a} de ${b}`, skip: 'Saltar', pause: 'Pausa', slow: 'Lento', fast: 'Rápido',
    archive: 'Nodo de archivo', pruned: 'Nodo podado', lines: 'Líneas', names: 'Nombres', atlas: 'Atlas', photo: 'Foto', intro: 'Intro', close: 'Cerrar', more: 'Más', less: 'Menos',
    tour: 'Recorrido', tPick: 'Destacadas', tAll: 'Todas', tPlay: 'Reproducir', tPause: 'Pausar', tPrev: 'Obra anterior', tNext: 'Obra siguiente', tEnd: 'Terminar el recorrido', tTrack: 'Línea del tiempo: sus obras en el orden en que las hizo', tSee: 'Ver la obra', tDone: 'Todo su cielo', tCount: (n, p) => `${n} ${n === 1 ? 'obra' : 'obras'} hasta aquí · ${p} pixeles en el UTXO set`, moreB: 'Más', timeL: 'Tiempo', nodeL: 'Nodo', legend: 'Leyenda',
    find: 'Buscar por título, número o serie', none: 'Ninguna obra coincide.', rising: (x) => `${x} está bajo el horizonte. La noche avanza hasta que sale.`, save: 'Guardar imagen', shareImg: 'Compartir imagen', leave: 'Salir', saved: 'Imagen guardada', photoErr: 'No se pudo guardar la imagen en este navegador.',
    shoot: 'Bloque simulado ✦', bring: 'Bajar la constelación', back: 'Volver al cielo', center: 'Centrar', toWork: 'Ver en Work →', theWork: 'La obra',
    pix: 'pixel', block: 'Bloque', sim: 'simulado', conn: 'Conectando', tx: 'tx', echoShort: 'eco',
    g_utxo: 'UTXO set · nunca se pone', g_witness: 'Testigo · sale y se pone', g_arweave: 'Arweave · nebulosa lejana', g_cp: 'Counterparty · planeta', g_x: 'Ethereum y Base · la galaxia', g_house: 'Una casa del pueblo: una de sus transacciones UTXO',
    echo: (x) => `Eco de ${x}: el mismo archivo, inscrito otra vez.`, restamp: (x) => `Re-stamp de ${x}.`, pointer: 'Estrella puntero: su inscripción en Bitcoin que apunta a Arweave.', nopointer: 'Esta obra no tiene estrella puntero en Bitcoin.',
    starsRow: 'Pixeles', house: (n) => `En el pueblo es una casa con ${fmt(n)} ventanas encendidas, una por salida de datos.`,
    resampled: 'El sitio guarda una copia web de esta obra: sus estrellas se remuestrean al tamaño que tiene en cadena.',
    starry: 'Sus estrellas salen de la cuadrícula de 128 px que esta inscripción amplía 9×.',
    lgUtxo: (p) => `en el UTXO set · nunca se ponen (${p} pixeles; cada estrella es uno de ellos)`, lgWit: 'inscripciones en el testigo · salen y se ponen', lgAr: (n) => `en Arweave · nebulosas lejanas, ${n} con estrella puntero en Bitcoin`,
    lgCp: 'assets de Counterparty · planetas', lgX: 'en Ethereum y Base · la galaxia', lgWin: 'ventanas en el pueblo: una por salida de datos de sus transacciones UTXO',
    lgNodes: (p) => `luces del valle: nodos de Bitcoin alcanzables · <b style="color:var(--utxo)">${p}</b> podados`, lgNote: (d) => `Nodos: instantánea de bitnodes.io, ${d}.`,
    prunedNote: 'Un nodo podado borra los bloques viejos: las inscripciones del testigo se apagan. El UTXO set se queda.', archiveNote: 'Un nodo de archivo guarda todo el cielo.',
    c0: '23 de diciembre de 2021', c0b: 'Ethereum · Mooncat Steals Starry Night, su primer NFT',
    c1: '11 de abril de 2023', c1b: 'bloque 784,869 · MOONLIZARD, su primera inscripción',
    c2: 'Un cielo de 1,152 × 1,152 pixeles', c2b: 'bloque 784,973 · 1,327,104 pixeles, inscrito tres veces',
    c3: 'El mismo cielo, a 42 × 42', c3b: 'bloque 785,109 · stamp #17,584, de sus primeros stamps: 1,764 estrellas',
    c4: 'Y cada nodo lo guarda', c4b: (p, n, rs) => `${n} obras${rs ? (rs === 1 ? ' y un re-stamp' : ` y ${rs} re-stamps`) : ''} en el UTXO set · ${p} pixeles que nunca se ponen`,
    c5b: (o) => `guardados en ${o} salidas de datos: los guarda cada nodo completo`,
    simNote: 'Sin conexión a la red: las estrellas fugaces siguen bloques simulados, marcados como tales.',
    eye: 'Juega · Lu Ambriz',
    lede: 'Toda su obra como un cielo de noche: cada estrella es un pixel, y cada obra brilla donde de verdad vive.',
    how: 'El UTXO set son constelaciones que nunca se ponen; las inscripciones del testigo salen y se ponen. Arweave son nebulosas, Counterparty planetas, Ethereum y Base una galaxia. Cada luz del valle es un nodo de Bitcoin y cada bloque nuevo cruza el cielo.',
    quoteBy: 'Lu Ambriz en BandaWeb3, 2025',
    credit: (d) => `Obras y datos: el catálogo de luambriz.ar.io. Nodos: instantánea de bitnodes.io (${d}).`,
    tips: [['Mira el cielo', COARSE ? 'Arrastra para mirar alrededor y acerca con dos dedos. Toca una estrella para ver de qué obra es. De cerca, sus estrellas forman el cuadro.' : 'Arrastra para mirar alrededor y acerca con la rueda. Haz clic en una estrella para ver de qué obra es. De cerca, sus estrellas forman el cuadro.'],
      ['Cada obra donde vive', 'Verde: el UTXO set, nunca se pone. Ámbar: el testigo, sale y se pone. Azul: Arweave. Los planetas son Counterparty y la galaxia, Ethereum y Base.'],
      ['Recorrido', 'Recorrido enciende sus obras en el orden en que las hizo, desde su primer NFT hasta la más nueva. Arrastra la línea del tiempo para ir a cualquier fecha.'],
      ['Nodo de archivo o podado', 'Un nodo podado borra los bloques viejos: cámbialo y verás qué se queda. Las casas del pueblo son sus transacciones UTXO, con una ventana por salida de datos.']] },
  en: { enter: 'Enter the night', again: 'Back to the night', loading: (a, b) => `Lighting the sky… ${a} of ${b}`, skip: 'Skip', pause: 'Pause', slow: 'Slow', fast: 'Fast',
    archive: 'Archival node', pruned: 'Pruned node', lines: 'Lines', names: 'Names', atlas: 'Atlas', photo: 'Photo', intro: 'Intro', close: 'Close', more: 'More', less: 'Less',
    tour: 'Tour', tPick: 'Highlights', tAll: 'All', tPlay: 'Play', tPause: 'Pause', tPrev: 'Previous work', tNext: 'Next work', tEnd: 'End the tour', tTrack: 'Timeline: her works in the order she made them', tSee: 'See the work', tDone: 'Her whole sky', tCount: (n, p) => `${n} ${n === 1 ? 'work' : 'works'} so far · ${p} pixels in the UTXO set`, moreB: 'More', timeL: 'Time', nodeL: 'Node', legend: 'Legend',
    find: 'Search by title, number or series', none: 'No work matches.', rising: (x) => `${x} is below the horizon. The night moves on until it rises.`, save: 'Save image', shareImg: 'Share image', leave: 'Exit', saved: 'Image saved', photoErr: 'This browser couldn’t save the image.',
    shoot: 'Simulated block ✦', bring: 'Bring it down', back: 'Back to the sky', center: 'Center', toWork: 'View on Work →', theWork: 'The work',
    pix: 'pixel', block: 'Block', sim: 'simulated', conn: 'Connecting', tx: 'tx', echoShort: 'echo',
    g_utxo: 'UTXO set · never sets', g_witness: 'Witness · rises and sets', g_arweave: 'Arweave · a far nebula', g_cp: 'Counterparty · a planet', g_x: 'Ethereum and Base · the galaxy', g_house: 'A house in the village: one of her UTXO transactions',
    echo: (x) => `Echo of ${x}: the same file, inscribed again.`, restamp: (x) => `Re-stamp of ${x}.`, pointer: 'Pointer star: her inscription on Bitcoin that points to Arweave.', nopointer: 'This work has no pointer star on Bitcoin.',
    starsRow: 'Pixels', house: (n) => `In the village it is a house with ${fmt(n)} lit windows, one per data output.`,
    resampled: 'The site keeps a web copy of this work: its stars are resampled to its on-chain size.',
    starry: 'Its stars come from the 128-px grid this inscription enlarges 9×.',
    lgUtxo: (p) => `in the UTXO set · never set (${p} pixels; every star is one of them)`, lgWit: 'inscriptions in the witness · rise and set', lgAr: (n) => `on Arweave · far nebulae, ${n} with a pointer star on Bitcoin`,
    lgCp: 'Counterparty assets · planets', lgX: 'on Ethereum and Base · the galaxy', lgWin: 'windows in the village: one per data output of her UTXO transactions',
    lgNodes: (p) => `valley lights: reachable Bitcoin nodes · <b style="color:var(--utxo)">${p}</b> pruned`, lgNote: (d) => `Nodes: bitnodes.io snapshot, ${d}.`,
    prunedNote: 'A pruned node deletes old blocks: the inscriptions in the witness go dark. The UTXO set stays.', archiveNote: 'An archival node keeps the whole sky.',
    c0: 'December 23, 2021', c0b: 'Ethereum · Mooncat Steals Starry Night, her first NFT',
    c1: 'April 11, 2023', c1b: 'block 784,869 · MOONLIZARD, her first inscription',
    c2: 'A sky of 1,152 × 1,152 pixels', c2b: 'block 784,973 · 1,327,104 pixels, inscribed three times',
    c3: 'The same sky at 42 × 42', c3b: 'block 785,109 · stamp #17,584, among her first stamps: 1,764 stars',
    c4: 'And every node keeps it', c4b: (p, n, rs) => `${n} works${rs ? (rs === 1 ? ' and a re-stamp' : ` and ${rs} re-stamps`) : ''} in the UTXO set · ${p} pixels that never set`,
    c5b: (o) => `locked in ${o} data outputs, kept by every full node`,
    simNote: 'No network connection: shooting stars follow simulated blocks, labeled as such.',
    eye: 'Play · Lu Ambriz',
    lede: 'Her whole body of work as a night sky: every star is a pixel, and every work shines where it actually lives.',
    how: 'The UTXO set is constellations that never set; inscriptions in the witness rise and set. Arweave works are nebulae, Counterparty assets planets, Ethereum and Base a galaxy. Every light in the valley is a Bitcoin node, and every new block crosses the sky.',
    quoteBy: 'Lu Ambriz at BandaWeb3, 2025 · “It’s expensive… but it’s the cost of an undeniable eternity.”',
    credit: (d) => `Works and data: the luambriz.ar.io catalog. Nodes: bitnodes.io snapshot (${d}).`,
    tips: [['Look at the sky', COARSE ? 'Drag to look around and zoom with two fingers. Tap a star to see which work it belongs to. Up close, its stars form the picture.' : 'Drag to look around and zoom with the wheel. Click a star to see which work it belongs to. Up close, its stars form the picture.'],
      ['Every work where it lives', 'Green: the UTXO set, never sets. Amber: the witness, rises and sets. Blue: Arweave. The planets are Counterparty, and the galaxy is Ethereum and Base.'],
      ['Tour', 'Tour lights her works in the order she made them, from her first NFT to her newest. Drag the timeline to go to any date.'],
      ['Archival or pruned node', 'A pruned node deletes old blocks: switch to one and see what stays. The village houses are her UTXO transactions, with one window per data output.']] },
};
const st = { lang: getLang(), speed: 'slow', node: 'archive', lines: true, names: false, sound: soundOn() };
try { const o = JSON.parse(store.get('lu-noche') || '{}'); for (const k of ['speed', 'node', 'lines', 'names']) if (k in o) st[k] = o[k]; } catch (e) { /* ignore */ }
if (STILL) st.speed = 'pause';
const save = () => { const { lang, sound, ...rest } = st; store.set('lu-noche', JSON.stringify(rest)); };
const t = (k) => S[st.lang][k] ?? S.es[k] ?? k;
document.documentElement.lang = st.lang;
let seen = store.get('lu-noche-seen') === '1';

// ------------------------------------------------------------ data + pixels
const sky = await (await fetch('./sky.json')).json();
const META = sky.meta, W = sky.works;
W.forEach((w, i) => { w.i = i; });
applyIntro();
const bar = $('#bar i');
let done = 0;
const imgCache = new Map(), pixCache = new Map();
const loadImg = (src) => {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => { diag('No cargó ' + src); res(null); }; im.src = src; }));
  return imgCache.get(src);
};
await Promise.all(W.map(async (w) => {
  const src = w.px || w.neb || w.tex; w.img = await loadImg(src);
  if (w.px && w.img) {
    if (!pixCache.has(src)) { const c = document.createElement('canvas'); c.width = w.img.width; c.height = w.img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(w.img, 0, 0); pixCache.set(src, x.getImageData(0, 0, c.width, c.height).data); }
    w.data = pixCache.get(src); w.dw = w.img.width; w.dh = w.img.height;
  }
  done++; bar.style.width = (done / W.length) * 100 + '%'; $('#meter').textContent = S[st.lang].loading(done, W.length);
}));
const BY = Object.fromEntries(W.map((w) => [w.k, w]));
const ORIG = (w) => (w.echoOf ? BY[w.echoOf] : w.restampOf ? BY[w.restampOf] : w);

// ------------------------------------------------------------ celestial frame
const PHI = META.poleAlt * D2R;
const qT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI + PHI);
const ZC = new THREE.Vector3(0, 0, 1);
function cel(raDeg, decDeg) { const a = raDeg * D2R, d = decDeg * D2R; return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)); }
const skyQ = (theta) => qT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ZC, theta));
const toWorld = (v, theta) => v.clone().applyQuaternion(skyQ(theta));
const toCel = (v, theta) => v.clone().applyQuaternion(skyQ(theta).invert());
const altOf = (v) => Math.asin(THREE.MathUtils.clamp(v.y, -1, 1));
const dirAltAz = (alt, az) => new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
const EPS = 23.44 * D2R;
function eclToEq(lonDeg) { const l = lonDeg * D2R; return [Math.atan2(Math.sin(l) * Math.cos(EPS), Math.cos(l)) / D2R, Math.asin(Math.sin(EPS) * Math.sin(l)) / D2R]; }
function framePatch(w) {
  const c = cel(w.ra, w.dec);
  let up = ZC.clone().sub(c.clone().multiplyScalar(c.dot(ZC)));
  if (up.lengthSq() < 1e-8) up.set(0, -1, 0); up.normalize();
  const r = new THREE.Vector3().crossVectors(c, up).normalize();
  const sq = w.grp === 'cp', iw = sq ? 1 : (w.w || w.pw || 1), ih = sq ? 1 : (w.h || w.ph || 1), m = Math.max(iw, ih), half = Math.tan((w.ang / 2) * D2R);
  w.c = c; w.up = up; w.r = r; w.hw = half * (iw / m); w.hh = half * (ih / m);
}
for (const w of W) { if (w.grp === 'cp') { w.lon0 = w.lon; [w.ra, w.dec] = eclToEq(w.lon); } framePatch(w); }
function patchPoint(w, u, v, out = new THREE.Vector3()) { // u,v in 0..1, v down
  return out.copy(w.c).addScaledVector(w.r, (u - 0.5) * 2 * w.hw).addScaledVector(w.up, (0.5 - v) * 2 * w.hh).normalize();
}
function patchUV(w, p) { // p celestial unit -> [u,v] or null
  const d = p.dot(w.c); if (d < 0.5) return null;
  const tp = p.clone().divideScalar(d).sub(w.c);
  const u = tp.dot(w.r) / (2 * w.hw) + 0.5, v = 0.5 - tp.dot(w.up) / (2 * w.hh);
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
}

// choose the starting night: the moon about 22° up in the east-north-east
const moon = BY['o-moonlizard'];
let THETA0 = 0, best = 1e9;
for (let th = 0; th < 360; th += 0.5) {
  const v = toWorld(moon.c, th * D2R); const alt = altOf(v) / D2R; const az = Math.atan2(v.x, -v.z) / D2R;
  const score = Math.abs(alt - 20) + Math.abs(az - 72) * 0.5; if (score < best) { best = score; THETA0 = th * D2R; }
}
let THETA_RISE = THETA0;
for (let k = 0; k < 160; k++) { const th = THETA0 - k * 0.5 * D2R; if (altOf(toWorld(moon.c, th)) / D2R < -4) { THETA_RISE = th; break; } }
const GX = (W.find((w) => w.galaxy) || {}).galaxy || [20, 30, 9];
const GAL = { ra: GX[0], dec: GX[1], ang: GX[2] * 2.6, w: 1, h: 1, grp: 'gal' }; framePatch(GAL);
let THETA_G = THETA_RISE;
for (let k = 0; k < 300; k++) { const th = THETA_RISE - k * 0.5 * D2R, a = altOf(toWorld(GAL.c, th)) / D2R; if (a > 34 && a < 54) { THETA_G = th; break; } }

// ------------------------------------------------------------ renderer
const canvas = $('#scene');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: QP.get('aa') === '1', forceWebGL: WEBGL });   // no MSAA: the sky is points, and MSAA made the Safari problem worse
renderer.setPixelRatio(prNow());
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;
await startRenderer(renderer);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.5, 6000);
camera.position.set(0, 1.7, 0);
const post = new THREE.RenderPipeline(renderer);
const sp = pass(scene, camera); const sc = sp.getTextureNode('output');
const vig = clamp(float(1.2).sub(screenUV.sub(0.5).length().mul(1.1)), 0, 1);
// One invalid pixel (NaN or infinite) would spread through the glow as big black blocks. It is tested on its bits: graphics
// compilers are allowed to assume that a number is never NaN, so an ordinary comparison or clamp can let it through.
const badBits = (x) => floatBitsToUint(x).bitAnd(uint(2139095040)).equal(uint(2139095040));
const scRGB = clamp(choose(badBits(sc.r).or(badBits(sc.g)).or(badBits(sc.b)), vec3(0, 0, 0), sc.rgb), 0, 48);
const scSafe = vec4(scRGB, 1);
const glow = bloom(scSafe, 0.62, 0.5, 0.34);
// The room's tone curve deepens dark colours and rounds off bright ones. The work's own picture is prepared so that it comes out in its real colours.
const trueColor = (c) => {
  const P0 = clamp(tmax(c.r, tmax(c.g, c.b)), 0.0001, 0.955), p1 = choose(P0.lessThan(0.76), P0, float(0.0576).div(float(1).sub(P0)).add(0.52));
  const k = c.mul(p1.div(P0)), m = tmax(tmin(k.r, tmin(k.g, k.b)), 0);
  return k.add(choose(m.lessThan(0.04), sqrt(m.div(6.25)).sub(m), float(0.04))).div(tmax(vig, 0.3));
};
const haloK = uniform(SAFE ? 1.7 : 1);   // without the glow pass, the stars' own halos are drawn stronger
function setOutput() { post.outputNode = vec4((SAFE ? scRGB : scRGB.add(glow.rgb)).mul(vig), 1); post.needsUpdate = true; haloK.value = SAFE ? 1.7 : 1; }
setOutput();

// sky dome gradient
const domeMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
{ const y = normalize(positionLocal).y; const h = smoothstep(-0.05, 0.35, y);
  domeMat.colorNode = mix(vec3(0.075, 0.1, 0.22), vec3(0.008, 0.012, 0.035), h).add(vec3(0.06, 0.05, 0.1).mul(exp(y.abs().mul(-14)))); }
const dome = new THREE.Mesh(new THREE.SphereGeometry(5200, 48, 24), domeMat); dome.renderOrder = -10; scene.add(dome);

const skyGroup = new THREE.Group(); scene.add(skyGroup);
let theta = THETA_RISE; skyGroup.quaternion.copy(skyQ(theta));

// per-work uniforms (celestial patch frames)
const N = W.length;
const uC = uniformArray(W.map((w) => w.c.clone()), 'vec3');
const uR = uniformArray(W.map((w) => w.r.clone()), 'vec3');
const uU = uniformArray(W.map((w) => w.up.clone()), 'vec3');
const extV = W.map((w) => new THREE.Vector4(w.hw, w.hh, 1, 0));
const uE = uniformArray(extV, 'vec4');   // x: half w, y: half h, z: gain, w: opacity
// A work's light = its group's level (intro, node type) x its place in time (the tour lights the works in the order she made them).
const opB = new Float32Array(N), era = new Float32Array(N).fill(1), eraT = new Float32Array(N).fill(1);
const setOp = (w, v) => { opB[w.i] = v; };
function applyOps(dt) {
  const k = 1 - Math.exp(-dt * (STILL ? 30 : 4));
  for (let i = 0; i < N; i++) {
    era[i] += (eraT[i] - era[i]) * k; const w = W[i], v = opB[i] * era[i];
    extV[i].w = w.grp === 'arweave' ? era[i] : v;   // a nebula's pointer star reads this one; its picture has its own
    if (w.op) w.op.value = v;
  }
  moonOp.value = opB[moon.i] * era[moon.i];
  for (const h of HOUSES) houseL[h.j].x = era[h.w.i];
}
function patchNode(uvN, wi) {
  const p = uC.element(wi).add(uR.element(wi).mul(uvN.x.sub(0.5).mul(2).mul(uE.element(wi).x))).add(uU.element(wi).mul(float(0.5).sub(uvN.y).mul(2).mul(uE.element(wi).y)));
  return normalize(p).mul(R);
}
const pxPerRad = uniform(800);
const uDpr = uniform(prNow());
const skyDim = uniform(1);

// ------------------------------------------------------------ the stars: every pixel (1 px points)
const dustWorks = W.filter((w) => w.data && w.k !== 'o-moonlizard');
for (const w of dustWorks) { let k = 0; for (let i = 0; i < w.data.length; i += 4) if (Math.max(w.data[i], w.data[i + 1], w.data[i + 2]) >= 6) k++; w.nLit = k; }
const stride = (w) => { const q = w.echoOf ? DUST_Q / 3 : DUST_Q; return w.nLit <= q ? 1 : Math.ceil(Math.sqrt(w.nLit / q)); };
let seedS = 20211223; const rndS = () => (seedS = (seedS * 16807) % 2147483647) / 2147483647;   // the same sky for everyone
let nMax = 0; for (const w of dustWorks) { w.ds = stride(w); nMax += Math.ceil(w.dw / w.ds) * Math.ceil(w.dh / w.ds); }
const dA0 = new Uint16Array(nMax * 2), dC0 = new Uint8Array(nMax * 4);
let nDust = 0;
for (const w of dustWorks) {
  const s = w.ds; w.dust0 = nDust;
  for (let y = 0; y < w.dh; y += s) for (let x = 0; x < w.dw; x += s) {
    // one real pixel out of each s x s group, and the star sits somewhere inside that pixel: a sky, not a grid
    const px = Math.min(w.dw - 1, x + Math.floor(rndS() * s)), py = Math.min(w.dh - 1, y + Math.floor(rndS() * s));
    const i = (py * w.dw + px) * 4, r = w.data[i], g = w.data[i + 1], b = w.data[i + 2];
    if (Math.max(r, g, b) < 6) continue;
    dA0[nDust * 2] = Math.round(((px + 0.18 + rndS() * 0.64) / w.dw) * 65535); dA0[nDust * 2 + 1] = Math.round(((py + 0.18 + rndS() * 0.64) / w.dh) * 65535);
    dC0[nDust * 4] = r; dC0[nDust * 4 + 1] = g; dC0[nDust * 4 + 2] = b; dC0[nDust * 4 + 3] = w.i; nDust++;
  }
  w.dustN = nDust - w.dust0;
  extV[w.i].z = Math.max(w.dw, w.dh) / s;   // drawn stars along the longest side (keeps brightness even when a work is sampled)
}
const dA = dA0.slice(0, nDust * 2), dC = dC0.slice(0, nDust * 4);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dA, 2, true));   // each star's place inside its work (0–1), not a 3D position
dustGeo.setAttribute('c', new THREE.BufferAttribute(dC, 4, true));
dustGeo.setDrawRange(0, nDust);
dustGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.1);   // positions are made in the shader
// the vertex shader turns that place into a point on the sky, using the work's patch
const dustMat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
{
  const a = attribute('position', 'vec2'), c = attribute('c', 'vec4');
  const wi = int(c.w.mul(255).add(0.5));
  dustMat.positionNode = patchNode(a, wi);
  const tw = sin(time.mul(hash(vertexIndex).mul(2).add(0.6)).add(hash(vertexIndex.add(7)).mul(6.28))).mul(0.25).add(0.85);
  const pixAng = tmax(uE.element(wi).x, uE.element(wi).y).mul(2).div(uE.element(wi).z);
  const cellPx = pixAng.mul(pxPerRad).mul(uDpr);
  const dens = clamp(cellPx.mul(cellPx), 0.004, 1);
  dustMat.colorNode = vec4(c.rgb.mul(dens).mul(0.24).mul(uE.element(wi).w).mul(tw).mul(skyDim), 1);
}
const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; dust.visible = SAFE < 2; skyGroup.add(dust);

// ------------------------------------------------------------ bright stars (sprites) per work
const spr = [];
for (const w of dustWorks) {
  const m = Math.max(w.dw, w.dh), C = w.grp === 'utxo' && !w.restampOf ? CELLS[0] : w.grp === 'x' ? CELLS[2] : w.echoOf ? CELLS[3] : CELLS[1];
  let cs = m / C; cs = cs <= 1.3 ? 1 : cs < 8 ? Math.round(cs) : cs;   // small works: whole pixels a star (all of them where the screen allows)
  const stp = Math.max(1, Math.floor(cs / 9)); w.spr0 = spr.length;
  for (let gy = 0; gy < w.dh / cs; gy++) for (let gx = 0; gx < w.dw / cs; gx++) {
    let r = 0, g = 0, b = 0, n = 0, bs = -1, bx = 0, by = 0, bi = 0;
    const x0 = Math.floor(gx * cs), y0 = Math.floor(gy * cs), x1 = Math.max(x0 + 1, Math.min(w.dw, Math.floor((gx + 1) * cs))), y1 = Math.max(y0 + 1, Math.min(w.dh, Math.floor((gy + 1) * cs)));
    if (x0 >= w.dw || y0 >= w.dh) continue;
    for (let y = y0; y < y1; y += stp) for (let x = x0; x < x1; x += stp) {
      const i = (y * w.dw + x) * 4, R0 = w.data[i], G0 = w.data[i + 1], B0 = w.data[i + 2]; r += R0; g += G0; b += B0; n++;
      const l = 0.2126 * R0 + 0.7152 * G0 + 0.0722 * B0 + rndS() * 30; if (l > bs) { bs = l; bx = x; by = y; bi = i; }   // the star stands on the group's brightest pixel
    }
    r = (r / n) * 0.62 + w.data[bi] * 0.38; g = (g / n) * 0.62 + w.data[bi + 1] * 0.38; b = (b / n) * 0.62 + w.data[bi + 2] * 0.38;
    if (Math.max(r, g, b) < 18) continue;
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, q = rndS(), mag = (0.35 + L * 0.9) * (0.74 + rndS() * 0.5) * (q > 0.985 ? 1.75 : 1);   // a few first-magnitude stars
    spr.push([(bx + 0.2 + rndS() * 0.6) / w.dw, (by + 0.2 + rndS() * 0.6) / w.dh, r / 255, g / 255, b / 255, w.i, mag, cs / m]);
  }
  w.sprN = spr.length - w.spr0;
}
const NS = spr.length;
const sA = new Float32Array(NS * 4), sC = new Float32Array(NS * 4);
spr.forEach((s, i) => { sA.set([s[0], s[1], s[6], s[7]], i * 4); sC.set([s[2], s[3], s[4], s[5]], i * 4); });
const sprA = instancedBufferAttribute(new THREE.InstancedBufferAttribute(sA, 4));
const sprC = instancedBufferAttribute(new THREE.InstancedBufferAttribute(sC, 4));
const starMat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
const hl = uniform(-1); // hovered work index
{
  const wi = int(sprC.w.add(0.5));
  starMat.positionNode = patchNode(sprA.xy, wi);
  const ang = sprA.w.mul(tmax(uE.element(wi).x, uE.element(wi).y)).mul(2);       // angular size of a cell
  const isH = float(1).sub(clamp(float(wi).sub(hl).abs(), 0, 1));
  starMat.sizeNode = clamp(ang.mul(pxPerRad).mul(sprA.z.mul(0.95)), 1.3, 34).mul(float(1).add(isH.mul(0.3)));
  const d = uv().sub(0.5).length();
  const shape = exp(d.mul(d).mul(-90)).add(exp(d.mul(d).mul(-14)).mul(haloK.mul(0.28)));
  const tw = sin(time.mul(hash(instanceIndex).mul(2.2).add(0.8)).add(hash(instanceIndex.add(3)).mul(6.28))).mul(0.22).add(0.88);
  starMat.colorNode = vec4(sprC.rgb.mul(shape).mul(uE.element(wi).w).mul(tw).mul(skyDim).mul(float(1.35).add(isH.mul(0.5))), 1);
}
const stars = new THREE.Sprite(starMat); stars.count = NS; stars.frustumCulled = false; skyGroup.add(stars);

// ------------------------------------------------------------ constellation lines (minimum spanning tree of each work's brightest stars)
const linePos = [], lineW = [];
for (const w of dustWorks.filter((x) => x.grp !== 'x' && !x.echoOf && !x.restampOf)) {
  const cand = spr.slice(w.spr0, w.spr0 + w.sprN).map((s) => ({ u: s[0], v: s[1], L: s[6] })).sort((a, b) => b.L - a.L);
  const pick = [];
  for (const c of cand) { if (pick.every((p) => Math.hypot(p.u - c.u, (p.v - c.v) * (w.h / w.w)) > 0.16)) pick.push(c); if (pick.length >= (w.grp === 'utxo' ? 12 : 9)) break; }
  const inT = [0], edges = [];
  while (inT.length < pick.length) {
    let bi = -1, bj = -1, bd = 1e9;
    for (const i of inT) for (let j = 0; j < pick.length; j++) { if (inT.includes(j)) continue; const dd = Math.hypot(pick[i].u - pick[j].u, (pick[i].v - pick[j].v) * (w.h / w.w)); if (dd < bd) { bd = dd; bi = i; bj = j; } }
    inT.push(bj); edges.push([bi, bj]);
  }
  for (const [i, j] of edges) for (const p of [pick[i], pick[j]]) { const v = patchPoint(w, p.u, p.v).multiplyScalar(R * 0.999); linePos.push(v.x, v.y, v.z); lineW.push(w.i); }
}
const lineGeo = new THREE.BufferGeometry();
lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
lineGeo.setAttribute('wi', new THREE.Float32BufferAttribute(lineW, 1));
const lineOn = uniform(st.lines ? 1 : 0);
const lineMat = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
{ const wi = int(attribute('wi', 'float').add(0.5)); const isH = float(1).sub(clamp(float(wi).sub(hl).abs(), 0, 1));
  lineMat.colorNode = vec4(vec3(0.85, 0.82, 0.62).mul(lineOn.mul(0.16).add(isH.mul(0.55))).mul(uE.element(wi).w).mul(skyDim), 1); }
const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; skyGroup.add(lines);

// ------------------------------------------------------------ the moon (MOONLIZARD) and the Arweave nebulae
function patchMesh(w, tex, nodeFn) {
  const g = new THREE.PlaneGeometry(2 * w.hw * R, 2 * w.hh * R);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  nodeFn(m, tex);
  const mesh = new THREE.Mesh(g, m);
  const basis = new THREE.Matrix4().makeBasis(w.r, w.up, w.c.clone().negate());
  mesh.quaternion.setFromRotationMatrix(basis); mesh.position.copy(w.c).multiplyScalar(R * 0.995);
  mesh.frustumCulled = false; skyGroup.add(mesh); return mesh;
}
const moonTex = new THREE.Texture(moon.img); moonTex.colorSpace = THREE.SRGBColorSpace; moonTex.needsUpdate = true;
const moonOp = uniform(0);
const moonMesh = patchMesh(moon, moonTex, (m, tex) => {
  const d = uv().sub(0.5).mul(vec2(moon.w / Math.max(moon.w, moon.h), moon.h / Math.max(moon.w, moon.h))).length();
  const disc = float(1).sub(smoothstep(0.355, 0.37, d)), halo = exp(d.mul(d).mul(-22)).mul(0.5);
  m.colorNode = vec4(texture(tex).rgb.mul(disc).mul(0.85).add(vec3(0.45, 0.55, 0.9).mul(halo.mul(0.5))).mul(moonOp).mul(skyDim), 1);
});
moonMesh.scale.setScalar(2.0);
const nebs = W.filter((w) => w.grp === 'arweave').map((w) => {
  const tex = new THREE.Texture(w.img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  w.op = uniform(0.0);
  w.mesh = patchMesh(w, tex, (m, tx) => {
    const p = uv().sub(0.5); const d = p.length();
    const wob = mx_noise_float(vec3(uv().mul(3), time.mul(0.05))).mul(0.03);
    const col = texture(tx, uv().add(wob)).rgb;
    const fall = float(1).sub(smoothstep(0.12, 0.5, d));
    m.colorNode = vec4(col.mul(col).mul(1.3).mul(fall).mul(w.op).mul(skyDim), 1);
  });
  return w;
});
// Counterparty: planets on the ecliptic that wander as the sky turns
const planets = W.filter((w) => w.grp === 'cp').map((w, j) => {
  const tex = new THREE.Texture(w.img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  w.op = uniform(0);
  const ax = w.w > w.h ? w.h / w.w : 1, ay = w.h > w.w ? w.w / w.h : 1;
  w.mesh = patchMesh(w, tex, (m, tx) => {
    const p = uv().sub(0.5), d = p.length();
    const disc = float(1).sub(smoothstep(0.405, 0.42, d)), rim = smoothstep(0.28, 0.42, d).mul(disc);
    const col = texture(tx, vec2(p.x.mul(ax).add(0.5), p.y.mul(ay).add(0.5))).rgb;
    const halo = exp(d.mul(d).mul(-16)).mul(float(1).sub(disc));
    m.colorNode = vec4(col.mul(disc).mul(float(1).sub(rim.mul(0.5))).add(vec3(0.62, 0.55, 1).mul(halo.mul(0.3))).mul(w.op).mul(skyDim), 1);
  });
  w.rate = 1 / (10 + j * 4);   // degrees of longitude per degree the sky turns
  return w;
});
const basisM = new THREE.Matrix4();
function movePlanets() {
  for (const w of planets) {
    w.lon = w.lon0 + ((theta - THETA0) / D2R) * w.rate;
    [w.ra, w.dec] = eclToEq(w.lon); framePatch(w);
    w.mesh.quaternion.setFromRotationMatrix(basisM.makeBasis(w.r, w.up, w.c.clone().negate()));
    w.mesh.position.copy(w.c).multiplyScalar(R * 0.995);
  }
}
// ------------------------------------------------------------ close to a work, its stars give way to the picture itself
const texCache = new Map(); let texPin = null;
const sharp = (o) => /\.(png|gif)$/i.test(o.full || '') && Math.max(o.w || 0, o.h || 0) <= 600;
function texOf(w) {   // the work's own picture; the last eight stay in memory
  const o = ORIG(w), src = o.full || o.px || o.neb || o.tex; let p = texCache.get(src);
  if (p) { texCache.delete(src); texCache.set(src, p); return p; }
  p = loadImg(src).then((im) => { if (!im) return null; const tx = new THREE.Texture(im); tx.colorSpace = THREE.SRGBColorSpace; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = sharp(o) ? THREE.NearestFilter : THREE.LinearFilter; tx.anisotropy = 4; tx.needsUpdate = true; tx.userData = { w: im.naturalWidth || 1, h: im.naturalHeight || 1 }; return tx; });
  texCache.set(src, p);
  for (const [k, q] of texCache) { if (texCache.size <= 8) break; if (k === src) continue; texCache.delete(k); q.then((tx) => { if (tx && tx !== focus.tex && tx !== texPin) tx.dispose(); }); }
  return p;
}
const focus = { w: null, tex: null }, focOp = uniform(0);
const focTex = texture(new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)); focTex.value.needsUpdate = true;
const focMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); focMat.colorNode = vec4(trueColor(focTex.rgb).mul(skyDim), focTex.a.mul(focOp));
const focMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), focMat); focMesh.frustumCulled = false; focMesh.visible = false; focMesh.renderOrder = 5; skyGroup.add(focMesh);
function placeFocus(w) {
  const iw = focus.tex.userData.w, ih = focus.tex.userData.h, m = Math.max(iw, ih); let hw = w.hw, hh = w.hh;
  if (w.k === 'o-moonlizard') { hw *= 2; hh *= 2; }                                          // the moon is drawn at twice its patch
  if (w.grp === 'cp') { hw = (w.hw * 1.7 * iw) / m; hh = (w.hw * 1.7 * ih) / m; }              // a planet opens into its whole card
  focMesh.scale.set(2 * hw * R, 2 * hh * R, 1);
  focMesh.quaternion.setFromRotationMatrix(basisM.makeBasis(w.r, w.up, w.c.clone().negate())); focMesh.position.copy(w.c).multiplyScalar(R * 0.985);
}
const near = (w) => opOf(w) > 0.3 && look.fov < Math.max(w.ang * 4.4, 11) && dirAltAz(look.pitch, look.yaw).angleTo(toWorld(w.c, theta)) < Math.max(w.ang * 0.8, 1.6) * D2R;
let focN = 0, focNear = null;
function stepFocus(dt) {
  let c = selected || tour.cur;                                    // chosen, or simply close: zooming in on a work is enough
  if (!c && ++focN % 12 === 0) { const h = look.fov < 46 ? workAtCel(toCel(dirAltAz(look.pitch, look.yaw), theta)) : null; focNear = h && h.w; }
  if (!c) c = focNear;
  if (!ready || assembled || !c || !near(c)) c = null;
  if (c !== focus.w) {
    focOp.value = Math.max(0, focOp.value - dt * 3);
    if (focOp.value <= 0.001) { focus.w = c; focus.tex = null; if (c) texOf(c).then((tx) => { if (tx && focus.w === c) { focTex.value = tx; focus.tex = tx; placeFocus(c); } }); }
  } else if (c && focus.tex) { if (c.grp === 'cp') placeFocus(c); const top = 0.97 * Math.min(1, opOf(c)); focOp.value = focOp.value > top ? top : Math.min(top, focOp.value + dt * (STILL ? 9 : 0.85)); }
  focMesh.visible = focOp.value > 0.002;
  glow.strength.value = 0.62 - 0.56 * Math.max(focOp.value, asmPic.value);   // the picture keeps its own contrast
}
// Ethereum and Base: a faint spiral behind the galaxy's works
const galOp = uniform(0);
patchMesh(GAL, null, (m) => {
  const p = uv().sub(0.5).mul(2), r = p.length(), a = atan(p.y, p.x);
  const arms = clamp(cos(a.mul(2).sub(log(r.add(0.03)).mul(4.0))).mul(0.5).add(0.5), 0, 1);
  const core = exp(r.mul(r).mul(-30)), disk = exp(r.mul(-3.0)).mul(float(1).sub(smoothstep(0.5, 1.0, r)));
  m.colorNode = vec4(vec3(1.0, 0.42, 0.7).mul(core.mul(0.8).add(disk.mul(arms.mul(arms).mul(arms)).mul(0.45))).mul(0.2).mul(galOp).mul(skyDim), 1);
});
// Arweave: each nebula's pointer inscription on Bitcoin, a small amber star tied to it
const ptrs = W.filter((w) => w.grp === 'arweave' && w.pointer);
const ptrOp = uniform(0);
{
  const pA = new Float32Array(Math.max(1, ptrs.length) * 4), tPos = [];
  ptrs.forEach((w, j) => {
    w.pc = cel(w.pra, w.pdec); const v = w.pc.clone().multiplyScalar(R * 0.99); pA.set([v.x, v.y, v.z, w.i], j * 4);
    const b = w.c.clone().multiplyScalar(R * 0.99); tPos.push(v.x, v.y, v.z, b.x, b.y, b.z);
  });
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  const a = instancedBufferAttribute(new THREE.InstancedBufferAttribute(pA, 4));
  m.positionNode = a.xyz;
  const isH = float(1).sub(clamp(a.w.sub(hl).abs(), 0, 1));
  m.sizeNode = float(8).add(isH.mul(6));
  const d = uv().sub(0.5).length(), tw = sin(time.mul(1.3).add(a.w)).mul(0.15).add(0.85);
  m.colorNode = vec4(vec3(0.96, 0.72, 0.24).mul(exp(d.mul(d).mul(-60)).add(exp(d.mul(d).mul(-10)).mul(0.25))).mul(1.7).mul(tw).mul(ptrOp).mul(uE.element(int(a.w.add(0.5))).w).mul(skyDim), 1);
  const o = new THREE.Sprite(m); o.count = ptrs.length; o.frustumCulled = false; skyGroup.add(o);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  const lm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  lm.colorNode = vec4(vec3(0.5, 0.65, 1).mul(0.14).mul(ptrOp).mul(lineOn.mul(0.6).add(0.4)).mul(skyDim), 1);
  const tl = new THREE.LineSegments(g, lm); tl.frustumCulled = false; skyGroup.add(tl);
}

// ------------------------------------------------------------ ground, hills, village, node lights
const groundMat = new THREE.MeshBasicNodeMaterial();   // a dark field with haze toward the hills, never plain black
{ const d = length(positionWorld.xz); groundMat.colorNode = mix(vec3(0.010, 0.0145, 0.032), vec3(0.03, 0.04, 0.085), smoothstep(40, 1900, d)).mul(float(0.94).add(mx_noise_float(vec3(positionWorld.x.mul(0.03), positionWorld.z.mul(0.03), 0)).mul(0.1))); }
const ground = new THREE.Mesh(new THREE.CircleGeometry(4200, 64), groundMat);
ground.rotation.x = -Math.PI / 2; scene.add(ground);
{
  const seg = 360, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, x = Math.sin(a), z = -Math.cos(a);
    const n = Math.sin(a * 3.1) * 0.5 + Math.sin(a * 7.3 + 1.2) * 0.3 + Math.sin(a * 17.7) * 0.12 + Math.sin(a * 41.3) * 0.05;
    const h = 70 + 55 * n + (Math.abs(Math.sin(a / 2)) < 0.25 ? -30 : 0);
    pos.push(x * 2050, -5, z * 2050, x * 2050, h, z * 2050);
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = mix(vec3(0.012, 0.018, 0.04), vec3(0.03, 0.04, 0.085), smoothstep(-5, 120, positionWorld.y));
  scene.add(new THREE.Mesh(g, m));
}
// the village under the pole: one house per UTXO transaction, one lit window per data output
const winGroup = new THREE.Group(); scene.add(winGroup);
const HOUSES = [], houseL = [];   // houseL: how lit each house is (the tour lights a house when its transaction is written)
let houseMesh = null, WINS = 0;
{
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const order = W.filter((w) => w.grp === 'utxo' && w.outs).sort((a, b) => a.outs - b.outs);   // small houses in front, the heaviest stamps behind
  order.forEach((w, i) => {
    const per = Math.ceil(w.outs / 4), cols = Math.max(2, Math.ceil(Math.sqrt(per) * 0.85)), rows = Math.ceil(per / cols);
    const width = cols * 1.05 + 1.4, height = rows * 1.3 + 1.6, k = i / Math.max(1, order.length - 1);
    let x = 0, z = -200, tries = 0;
    do { const a = (rnd() - 0.5) * (80 - k * 30) * D2R, d = 150 + k * 240 + rnd() * 50; x = Math.sin(a) * d; z = -Math.cos(a) * d; tries++; }
    while (tries < 80 && HOUSES.some((p) => Math.hypot(p.x - x, p.z - z) < (p.width + width) * 0.72 + 3));
    const h = { w, x, z, width, height, cols, rot: (rnd() - 0.5) * 0.6, j: HOUSES.length }; HOUSES.push(h); w.house = h;
  });
  HOUSES.forEach(() => houseL.push(new THREE.Vector2(1, 0)));
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicNodeMaterial({ color: 0x060a16 }), HOUSES.length);
  const roofGeo = new THREE.CylinderGeometry(0.0001, 0.75, 1, 4, 1); roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.InstancedMesh(roofGeo, new THREE.MeshBasicNodeMaterial({ color: 0x050812 }), HOUSES.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), wins = [];
  HOUSES.forEach((h, i) => {
    q.setFromAxisAngle(Y, h.rot);
    m4.compose(new THREE.Vector3(h.x, h.height / 2, h.z), q, new THREE.Vector3(h.width, h.height, h.width)); body.setMatrixAt(i, m4);
    const rh = Math.min(h.width * 0.5, 5);
    m4.compose(new THREE.Vector3(h.x, h.height + rh / 2, h.z), q, new THREE.Vector3(h.width * 1.42, rh, h.width * 1.42)); roof.setMatrixAt(i, m4);
    let left = h.w.outs;
    for (let f = 0; f < 4 && left > 0; f++) {                 // round the four walls, row by row
      const n = Math.ceil(left / (4 - f)), ang = h.rot + (f * Math.PI) / 2;
      for (let j = 0; j < n; j++) {
        const cx = j % h.cols, cy = Math.floor(j / h.cols);
        const off = new THREE.Vector3((cx - (h.cols - 1) / 2) * 1.05, 1.5 + cy * 1.3, h.width / 2 + 0.06).applyAxisAngle(Y, ang);
        wins.push([h.x + off.x, off.y, h.z + off.z, ang, rnd(), i]);
      }
      left -= n;
    }
  });
  scene.add(body, roof); houseMesh = body; WINS = wins.length;
  const wGeo = new THREE.PlaneGeometry(0.62, 0.82);
  const wAttr = new THREE.InstancedBufferAttribute(new Float32Array(wins.length * 2), 2); wins.forEach((w, i) => wAttr.array.set([w[4], w[5]], i * 2));
  const uHL = uniformArray(houseL, 'vec2');
  const wMat = new THREE.MeshBasicNodeMaterial();
  { const wa = instancedBufferAttribute(wAttr), ph = wa.x, lit = uHL.element(int(wa.y.add(0.5))).x; const flick = sin(time.mul(ph.mul(3).add(0.5)).add(ph.mul(40))).mul(0.08).add(0.92);
    wMat.colorNode = vec3(1.0, 0.7, 0.3).mul(flick).mul(ph.mul(0.8).add(0.9)).mul(lit.mul(0.97).add(0.03)); }
  const wMesh = new THREE.InstancedMesh(wGeo, wMat, wins.length);
  wins.forEach((w, i) => { m4.compose(new THREE.Vector3(w[0], w[1], w[2]), new THREE.Quaternion().setFromAxisAngle(Y, w[3]), new THREE.Vector3(1, 1, 1)); wMesh.setMatrixAt(i, m4); });
  winGroup.add(wMesh);
}
// the valley of nodes: one light per reachable node in the snapshot
const NODES = META.nodes, nN = LITE ? 4000 : NODES.total;
const nodeA = new Float32Array(nN * 4);
{
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < nN; i++) {
    const cluster = rnd() < 0.7; const a = cluster ? (rnd() - 0.5) * 2.2 + (rnd() < 0.5 ? 0.6 : -0.9) : rnd() * Math.PI * 2;
    const d = 420 + Math.pow(rnd(), 0.6) * 1450;
    nodeA[i * 4] = Math.sin(a) * d; nodeA[i * 4 + 1] = -Math.cos(a) * d; nodeA[i * 4 + 2] = i < Math.round((nN * NODES.pruned) / NODES.total) ? 1 : 0; nodeA[i * 4 + 3] = rnd();
  }
}
const prunedGlow = uniform(0);
const nodeMat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
{
  const a = instancedBufferAttribute(new THREE.InstancedBufferAttribute(nodeA, 4));
  nodeMat.positionNode = vec3(a.x, float(0.6), a.y);
  const d = length(vec2(a.x, a.y)); nodeMat.sizeNode = clamp(float(2600).div(d), 1.2, 4.5);
  const c = uv().sub(0.5).length(); const shape = exp(c.mul(c).mul(-40));
  const pr = a.z; const tw = sin(time.mul(a.w.mul(3).add(0.5)).add(a.w.mul(50))).mul(0.2).add(0.8);
  const warm = vec3(1.0, 0.72, 0.36), cool = vec3(0.24, 0.86, 0.52);
  nodeMat.colorNode = vec4(mix(warm.mul(float(1).sub(prunedGlow.mul(0.55))), cool.mul(float(0.7).add(prunedGlow.mul(1.6))), pr).mul(shape).mul(tw).mul(0.9), 1);
}
const nodes = new THREE.Sprite(nodeMat); nodes.count = nN; nodes.frustumCulled = false; scene.add(nodes);

// ------------------------------------------------------------ shooting stars (one per block)
const streakMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const streakP = uniform(0);
{ const x = uv().x, y = uv().y.sub(0.5).abs(); const head = smoothstep(streakP.sub(0.45), streakP, x).mul(float(1).sub(smoothstep(streakP, streakP.add(0.02), x)));
  streakMat.colorNode = vec4(vec3(1, 0.95, 0.85).mul(head).mul(float(1).sub(smoothstep(0.0, 0.5, y))).mul(3.2), 1); }
const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), streakMat); streak.visible = false; scene.add(streak);
function shootingStar(label) {
  const yaw0 = look.yaw + (Math.random() - 0.5) * 0.5, pit = Math.min(1.2, Math.max(0.25, look.pitch + 0.15 + Math.random() * 0.2));
  const a = dirAltAz(pit, yaw0).multiplyScalar(1800), b = dirAltAz(pit - 0.16 - Math.random() * 0.1, yaw0 + 0.35 + Math.random() * 0.2).multiplyScalar(1800);
  const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
  streak.position.copy(mid); streak.lookAt(0, 1.7, 0);
  const dirScr = b.clone().sub(a).normalize(); const right = new THREE.Vector3(1, 0, 0).applyQuaternion(streak.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(streak.quaternion);
  streak.rotateZ(Math.atan2(dirScr.dot(up), dirScr.dot(right)));
  streak.scale.set(len * 1.6, 16, 1); streak.visible = true; streakP.value = 0;
  sfx.shimmer(0.28);
  tween(2.0, (k) => { streakP.value = k * 1.4; if (k >= 1) streak.visible = false; });
  if (label) { const el = $('#bolt'); el.textContent = label; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
}

// ------------------------------------------------------------ the first night (intro): 1,327,104 stars that condense into 1,764
const sN = BY['o-starry'], s42 = BY['s17584'];
const IN = { cel: null, r: null, up: null, half: Math.tan(28 * D2R) };
const introP = { pin: uniform(0), pc: uniform(0), fade: uniform(0), sz: uniform(0), fly: uniform(0) };
const uIn = { c: uniform(new THREE.Vector3()), r: uniform(new THREE.Vector3()), u: uniform(new THREE.Vector3()) };
let introDust = null, introStars = null;
function buildIntro() {
  const wv = dirAltAz(30 * D2R, 0);
  const c = toCel(wv, THETA0).normalize();
  let up = ZC.clone().sub(c.clone().multiplyScalar(c.dot(ZC))).normalize();
  const r = new THREE.Vector3().crossVectors(c, up).normalize();
  IN.cel = c; IN.r = r; IN.up = up; uIn.c.value.copy(c); uIn.r.value.copy(r); uIn.u.value.copy(up);
  const side = LITE ? 288 : 1152, sub = 1152 / side, n = side * side;
  const A = new Uint16Array(n * 2), C = new Uint8Array(n * 4), src = sN.data, sw = sN.dw;
  let k = 0;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const sx = Math.floor((x * sub) / 9), sy = Math.floor((y * sub) / 9), i = (sy * sw + sx) * 4;
    A[k * 2] = Math.round(((x + 0.5) / side) * 65535); A[k * 2 + 1] = Math.round(((y + 0.5) / side) * 65535);
    C[k * 4] = src[i]; C[k * 4 + 1] = src[i + 1]; C[k * 4 + 2] = src[i + 2]; C[k * 4 + 3] = (k * 2654435761) >>> 24; k++;
  }
  const g = new THREE.BufferGeometry();
  g.setDrawRange(0, n);
  g.setAttribute('position', new THREE.BufferAttribute(A, 2, true)); g.setAttribute('c', new THREE.BufferAttribute(C, 4, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.1);
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const a = attribute('position', 'vec2'), col = attribute('c', 'vec4');
  const h = col.w, h2 = hash(vertexIndex);
  const tgt = (uvn) => uIn.c.add(uIn.r.mul(uvn.x.sub(0.5).mul(2 * IN.half))).add(uIn.u.mul(float(0.5).sub(uvn.y).mul(2 * IN.half)));
  const cell = a.mul(42).floor().add(0.5).div(42);
  const fin = normalize(mix(tgt(a), tgt(cell), introP.pc.mul(introP.pc)));
  const start = normalize(uIn.c.add(uIn.r.mul(cos(h.mul(6.283)).mul(1.4))).add(uIn.u.mul(sin(h.mul(6.283)).mul(0.6).sub(1.9))));
  const e = clamp(introP.pin.mul(1.8).sub(h2.mul(0.8)), 0, 1); const ee = e.mul(e).mul(float(3).sub(e.mul(2)));
  const swa = float(1).sub(ee).mul(2.6).mul(h2.add(0.4));
  const p0 = normalize(mix(start, fin, ee));
  const off = p0.sub(uIn.c); const rot = normalize(uIn.c.add(off.mul(cos(swa))).add(cross(uIn.c, off).mul(sin(swa))));
  m.positionNode = rot.mul(R * 0.99);
  m.colorNode = vec4(col.rgb.mul(0.62).mul(float(1).sub(introP.fade)).mul(ee.mul(0.85).add(0.15)), 1);
  introDust = new THREE.Points(g, m); introDust.frustumCulled = false; skyGroup.add(introDust);
  // the 1,764 bright stars of the 42-px stamp, born at the cell centres, then flying to the pole
  const n2 = 42 * 42, a2 = new Float32Array(n2 * 4), c2 = new Float32Array(n2 * 4);
  for (let y = 0; y < 42; y++) for (let x = 0; x < 42; x++) { const i = y * 42 + x, j = i * 4; a2.set([(x + 0.5) / 42, (y + 0.5) / 42, 0, 0], j); c2.set([s42.data[j] / 255, s42.data[j + 1] / 255, s42.data[j + 2] / 255, 0], j); }
  const A2 = instancedBufferAttribute(new THREE.InstancedBufferAttribute(a2, 4)), C2 = instancedBufferAttribute(new THREE.InstancedBufferAttribute(c2, 4));
  const m2 = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  const wi = int(s42.i);
  const pole = patchNode(A2.xy, wi);
  const here = normalize(tgt(A2.xy)).mul(R * 0.985);
  const f = introP.fly.mul(introP.fly).mul(float(3).sub(introP.fly.mul(2)));
  m2.positionNode = mix(here, pole, f);
  const L = dot(C2.rgb, vec3(0.2126, 0.7152, 0.0722));
  m2.sizeNode = clamp(mix(float(2 * IN.half / 42), float(s42.ang * D2R / 42), f).mul(pxPerRad).mul(L.mul(0.6).add(0.25)).mul(introP.sz), 0.0, 40);
  const d = uv().sub(0.5).length();
  m2.colorNode = vec4(C2.rgb.mul(exp(d.mul(d).mul(-80)).add(exp(d.mul(d).mul(-12)).mul(0.3))).mul(1.0), 1);
  introStars = new THREE.Sprite(m2); introStars.count = n2; introStars.frustumCulled = false; skyGroup.add(introStars);
}
function disposeIntro() { for (const o of [introDust, introStars]) if (o) { skyGroup.remove(o); o.geometry.dispose(); o.material.dispose(); } introDust = introStars = null; }

// ------------------------------------------------------------ camera look (yaw/pitch/fov), with fly-to
const look = { yaw: 0, pitch: 30 * D2R, fov: 70, roll: 0, ty: 0, tp: 30 * D2R, tf: 70 };
const FOV_MIN = 3.5, FOV_MAX = 85;
let follow = null;                       // the work the camera stays with while the sky turns (until you drag)
// the part of the screen that no panel covers; the camera centres things in it
function freeArea() {
  const el = panelOpen() ? document.querySelector('.ppanel') : null, wide = innerWidth > 760, pl = $('#player');
  const right = el && wide ? el.offsetWidth : 0, bottom = Math.max(el && !wide ? el.offsetHeight : 0, tour.on && !pl.hidden && !document.body.classList.contains('photo') ? pl.offsetHeight : 0);
  const at = $('#atlas'), left = wide && at.classList.contains('on') ? at.offsetWidth : 0;
  const top = wide ? 0 : 52; return { left, right, bottom, top, w: Math.max(80, innerWidth - right - left), h: Math.max(80, innerHeight - bottom - top) };
}
const vo = { x: 0, y: 0 }, _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(); let voKey = '';
function applyLook(dt) {
  if (follow && !drag) { const v = toWorld(follow.c, theta); if (altOf(v) > 3 * D2R) { look.ty = Math.atan2(v.x, -v.z); look.tp = Math.min(1.566, altOf(v)); } else follow = null; }
  const k = 1 - Math.exp(-dt * 3.2);
  let dy = look.ty - look.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  look.yaw += dy * k; look.pitch += (look.tp - look.pitch) * k; look.fov += (look.tf - look.fov) * k;
  const d = dirAltAz(look.pitch, look.yaw);
  camera.up.set(0, 1, 0); camera.lookAt(camera.position.clone().add(d)); camera.fov = look.fov;
  if (!assembled) {
    let tr = 0;
    if (follow) { const u = follow.up.clone().applyQuaternion(skyGroup.quaternion), rt = _v1.set(1, 0, 0).applyQuaternion(camera.quaternion), up = _v2.set(0, 1, 0).applyQuaternion(camera.quaternion); tr = Math.atan2(-u.dot(rt), u.dot(up)); }
    let dr = tr - look.roll; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); look.roll += dr * (1 - Math.exp(-dt * (follow ? 2.4 : 3.6))); look.roll = Math.atan2(Math.sin(look.roll), Math.cos(look.roll));
  }
  camera.rotateZ(look.roll);
  const fa = freeArea(), key = `${fa.left},${fa.right},${fa.bottom}`; if (key !== voKey) { voKey = key; document.body.style.setProperty('--pr', fa.right + 'px'); document.body.style.setProperty('--pl', fa.left + 'px'); document.body.style.setProperty('--cx', fa.left + fa.w / 2 + 'px'); }   // captions and controls stay in the free part too
  vo.x += ((fa.right - fa.left) / 2 - vo.x) * k; vo.y += ((fa.bottom - fa.top) / 2 - vo.y) * k;
  camera.setViewOffset(innerWidth, innerHeight, vo.x, vo.y, innerWidth, innerHeight);   // also updates the projection
  pxPerRad.value = (innerHeight / (look.fov * D2R));
}
function aimAt(worldDir, fov) { follow = null; look.ty = Math.atan2(worldDir.x, -worldDir.z); look.tp = THREE.MathUtils.clamp(Math.asin(worldDir.y), -0.05, 1.566); if (fov) look.tf = fov; }
let drag = null;
canvas.addEventListener('pointerdown', (e) => { stir(); drag = { x: e.clientX, y: e.clientY, yaw: look.ty, pitch: look.tp, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (drag) { const s = (look.fov * D2R) / innerHeight; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy)); if (drag.moved >= 6) { follow = null; goTok++; tourPause(); }
    const cr = Math.cos(look.roll), sr = Math.sin(look.roll), rx = dx * cr - dy * sr, ry = dx * sr + dy * cr; look.ty = drag.yaw - (rx * s) / Math.max(0.35, Math.cos(look.pitch)); look.tp = THREE.MathUtils.clamp(drag.pitch + ry * s, -0.05, 1.5); }
  hoverAt(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (d && d.moved < 6 && ready && !pinch) clickAt(e.clientX, e.clientY); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); stir(); tourPause(); look.tf = THREE.MathUtils.clamp(look.tf * Math.exp(e.deltaY * 0.0012), FOV_MIN, FOV_MAX); }, { passive: false });
let pinch = null;
canvas.addEventListener('touchmove', (e) => { if (e.touches.length === 2) { drag = null; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); tourPause(); if (pinch) look.tf = THREE.MathUtils.clamp(look.tf * (pinch / d), FOV_MIN, FOV_MAX); pinch = d; } }, { passive: true });
canvas.addEventListener('pointerleave', () => { $('#htip').classList.remove('on'); hovered = null; hl.value = litIndex(); });
const litIndex = () => (selected ? selected.i : tour.cur ? tour.cur.i : -1);   // the work whose lines stay lit
canvas.addEventListener('touchend', () => { pinch = null; });

// ------------------------------------------------------------ picking: which work, which pixel
const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
function celAt(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  return ray.ray.direction.clone().applyQuaternion(skyGroup.quaternion.clone().invert());
}
function workAt(cx, cy) { const p = celAt(cx, cy); return ray.ray.direction.y < -0.01 ? null : workAtCel(p); }
function workAtCel(p) {
  let best = null, bd = 1e9;
  for (const w of W) {
    if (w.k === 'o-moonlizard') { if (moonOp.value > 0.2 && p.angleTo(w.c) < w.hh * 1.6 * 0.72) return { w, uv: null }; continue; }
    if (w.grp === 'cp') { const d = p.angleTo(w.c); if (w.op.value > 0.2 && d < w.hw * 0.84 && d < bd) { bd = d; best = { w, uv: null }; } continue; }
    if (w.grp === 'arweave') {
      if (w.pc && ptrOp.value > 0.2 && era[w.i] > 0.3 && p.angleTo(w.pc) < 0.7 * D2R) return { w, uv: null, ptr: true };
      if (!w.op || w.op.value < 0.1) continue;
      const uvp = patchUV(w, p); if (uvp && !best) best = { w, uv: uvp };
      continue;
    }
    if (extV[w.i].w < 0.3) continue;
    const uvp = patchUV(w, p); if (uvp) return { w, uv: uvp };
  }
  return best;
}
function houseAt(cx, cy) {
  if (!houseMesh || !winGroup.visible) return null;
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(houseMesh, false)[0];
  return hit && hit.instanceId != null ? HOUSES[hit.instanceId].w : null;
}
let hovered = null;
function hoverAt(cx, cy) {
  if (!ready || drag || COARSE) return;
  const hw = houseAt(cx, cy), house = !!hw; const tip = $('#htip');
  const h = hw ? { w: hw, uv: null } : workAt(cx, cy);
  hovered = h ? h.w : null; hl.value = h ? h.w.i : litIndex();
  if (!h) { tip.classList.remove('on'); canvas.style.cursor = 'grab'; return; }
  canvas.style.cursor = 'pointer';
  const w = h.w; let px = '';
  if (h.uv && w.data) {
    const iw = w.w || w.dw, ih = w.h || w.dh;
    const x = Math.min(iw - 1, Math.floor(h.uv[0] * iw)), y = Math.min(ih - 1, Math.floor(h.uv[1] * ih));
    const dx = Math.min(w.dw - 1, Math.floor(h.uv[0] * w.dw)), dy = Math.min(w.dh - 1, Math.floor(h.uv[1] * w.dh)), i = (dy * w.dw + dx) * 4;
    const hex = '#' + [0, 1, 2].map((k) => w.data[i + k].toString(16).padStart(2, '0')).join('');
    px = `${t('pix')} (${fmt(x)}, ${fmt(y)}) <i style="background:${hex}"></i> ${hex}`;
  }
  $('#htT').textContent = title(w) + (w.echoOf ? ' · ' + t('echoShort') : '');
  $('#htP').innerHTML = house ? esc(S[st.lang].house(w.outs)) : h.ptr ? esc(t('pointer')) : px;
  $('#htL').textContent = house ? t('g_house') : t('g_' + w.grp) + (w.num ? ' · ' + idLine(w, st.lang) : '');
  tip.style.left = Math.min(innerWidth - 290, cx + 16) + 'px'; tip.style.top = Math.min(innerHeight - 100, cy + 14) + 'px';
  tip.classList.add('on');
  if (h.w !== lastChime) { lastChime = h.w; chime(h.w); }
}
let lastChime = null;
const title = (w) => wtitle(ORIG(w), st.lang);
function chime(w) {
  if (!w.data) return sfx.note(330, 0, 1.4, 0.12);
  const i = Math.floor(w.data.length / 8) * 4; const r = w.data[i], g = w.data[i + 1], b = w.data[i + 2];
  const hue = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b); const scale = [0, 2, 4, 7, 9, 12, 14];
  sfx.note(261.63 * Math.pow(2, scale[Math.floor(((hue + Math.PI) / (2 * Math.PI)) * 7) % 7] / 12), 0, 1.6, 0.1, 'bell');
}

// ------------------------------------------------------------ select, the proof panel, bring down (assemble)
let selected = null, lastBlockH = null;
function clickAt(cx, cy) { tourPause(); const hw = houseAt(cx, cy); if (hw) { select(hw, true); return; } const h = workAt(cx, cy); if (h) select(h.w, true); }   // a house stands in front of the sky
function select(w, aim) {
  if (assembled && assembled.w !== w) unbring();
  if (aim && tour.on) tourStop(false);
  selected = w; hl.value = w.i; texOf(w);
  const o = ORIG(w), name = title(w), live = siteLive();
  const tip = (live && live.tip) || (feed.status === 'live' ? lastBlockH : null);
  const rows = proofRows(w, st.lang, tip);
  const fullPx = w.data && (w.grp === 'utxo' || (w.w && w.dw === w.w && w.dh === w.h));
  if (fullPx) rows.unshift([t('starsRow'), `${fmt(w.w * w.h)} (${fmt(w.w)} × ${fmt(w.h)})`]);
  const notes = [];
  if (w.echoOf) notes.push(S[st.lang].echo(title(o)));
  if (w.restampOf) notes.push(S[st.lang].restamp(idLine(o, st.lang)));
  const nt = noteOf(w, st.lang); if (nt) notes.push(nt);
  if (o.k === 'o-starry') notes.push(t('starry'));
  if (w.grp === 'utxo' && w.px && w.px.startsWith('px/')) notes.push(t('resampled'));
  if (w.grp === 'utxo' && w.outs) notes.push(S[st.lang].house(w.outs));
  if (w.grp === 'arweave') notes.push(w.pointer ? t('pointer') : t('nopointer'));
  const pixel = /\.(png|gif)$/i.test(w.full || '') && Math.max(w.w || 0, w.h || 0) <= 600;
  const recs = (w.rec || []).map((r) => esc(recText(r, st.lang))).join(' · ');
  const html = `<div class="dmedia"><img src="${esc(w.full || w.th)}" alt="${esc(name)}"${pixel ? ' style="image-rendering:pixelated;width:min(100%,280px);height:auto"' : ''}></div>`
    + `<p class="kick">${esc(idLine(w, st.lang))}</p><h2>${esc(name)}</h2>${o.ser ? `<p class="sub">${esc(o.ser)}</p>` : ''}`
    + `<div class="tags"><span class="tag l-${layerOf(w)}">${esc(t('g_' + w.grp))}</span>${w.echoOf ? `<span class="tag">${esc(t('echoShort'))}</span>` : ''}${w.restampOf ? '<span class="tag">re-stamp</span>' : ''}</div>`
    + `<div class="acts top">${w.data && w.k !== 'o-moonlizard' ? `<button class="pbtn primary" id="nBring">${esc(assembled ? t('back') : t('bring'))}</button>` : ''}<button class="pbtn" id="nCenter">${esc(t('center'))}</button><button class="pbtn" id="nWork">${esc(t('toWork'))}</button></div>`
    + (recs ? `<p class="rec"><b>★</b> ${recs}</p>` : '') + (w.echoOf ? '' : dispHtml(o, st.lang, live && live.disp)) + factsHtml(rows)
    + notes.map((n) => `<p class="note">${esc(n)}</p>`).join('');
  const el = openPanel(html, { onClose: () => { selected = null; hl.value = hovered ? hovered.i : litIndex(); if (assembled) unbring(); else stepBack(); }, kind: t('theWork'), lang: st.lang, peek: true });
  const b = el.querySelector('#nBring'); if (b) b.onclick = () => { if (assembled) unbring(); else { if (innerWidth <= 760) closePanel(); bring(w); } };   // on a phone the sheet leaves the sky free
  el.querySelector('#nCenter').onclick = () => aimTo(w);
  el.querySelector('#nWork').onclick = () => toSite('work', { k: o.k });
  $('#say').textContent = `${name}. ${t('g_' + w.grp)}.`;
  if (aim) aimTo(w);
}
// the zoom at which a work fills most of the free part of the screen
function fovFor(w, fill = 0.74) { const f = freeArea(); return THREE.MathUtils.clamp((w.ang * (w.k === 'o-moonlizard' ? 1.5 : 1) * innerHeight) / (fill * Math.min(f.w, f.h)), FOV_MIN, 64); }
// if the work is below the horizon (the witness band rises and sets), the angle of the sky at which it is well up; else null
function thetaFor(w) {
  if (altOf(toWorld(w.c, theta)) > 14 * D2R) return null;
  let top = -9, at = null;
  for (let k = 1; k <= 360; k++) { const th = theta + k * D2R, a = altOf(toWorld(w.c, th)); if (a > 30 * D2R) return th; if (a > top) { top = a; at = th; } }
  return at;
}
let goTok = 0;
async function goTo(w) {
  const tok = ++goTok, th1 = thetaFor(w), th0 = theta;
  if (th1 != null) await tween(THREE.MathUtils.clamp((th1 - th0) / (55 * D2R), 1.3, 4), (k) => {   // the night runs ahead until it rises
    if (tok !== goTok) return; const e = k * k * (3 - 2 * k); theta = th0 + (th1 - th0) * e; const v = toWorld(w.c, theta); aimAt(v, Math.max(46, fovFor(w))); });
  if (tok !== goTok) return false;
  aimAt(toWorld(w.c, theta), fovFor(w)); follow = w;
  for (let i = 0; i < 40 && tok === goTok; i++) { if (Math.abs(look.fov - look.tf) < look.tf * 0.12 && Math.abs(look.pitch - look.tp) < 0.03) break; await sleep(100); }
  return tok === goTok;
}
function aimTo(w) { goTo(w); }
function stepBack() { goTok++; follow = null; look.tf = Math.max(look.tf, 62); look.tp = THREE.MathUtils.clamp(look.tp, 24 * D2R, 1.2); }

let assembled = null;
const asmP = uniform(0), asmPic = uniform(0);
let bringTok = 0;
async function bring(w) {
  if (assembled) await unbring();
  follow = null; goTok++; look.ty = look.yaw; look.tp = look.pitch; look.tf = look.fov;   // the camera holds still while they come down
  const picP = texOf(w), my = ++bringTok;
  const max = LITE ? 30000 : 170000; const s = Math.max(1, Math.ceil(Math.sqrt((w.dw * w.dh) / max)));
  const nx = Math.ceil(w.dw / s), ny = Math.ceil(w.dh / s), n = nx * ny;
  const st0 = new Float32Array(n * 4), en = new Float32Array(n * 4), co = new Float32Array(n * 4);
  camera.updateMatrixWorld();
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), upv = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const fa = freeArea(), padT = innerWidth <= 760 ? 14 : 74, padB = 156, visH = Math.max(120, fa.h - padT - padB), aspectV = fa.w / visH;
  const Dd = 60, Hv = 2 * Math.tan((camera.fov * D2R) / 2) * Dd * (visH / innerHeight), Ht = Hv * 0.98;
  const sp = Math.min(Ht / w.dh, (Hv * aspectV * 0.9) / w.dw);
  const ctr = camera.position.clone().addScaledVector(fwd, Dd).addScaledVector(upv, (((padB - padT) / 2) * 2 * Math.tan((camera.fov * D2R) / 2) * Dd) / innerHeight);   // the middle of the free part of the screen
  const q = skyGroup.quaternion; const tmp = new THREE.Vector3();
  let k = 0;
  for (let y = 0; y < w.dh; y += s) for (let x = 0; x < w.dw; x += s) {
    const i = (y * w.dw + x) * 4;
    patchPoint(w, (x + 0.5) / w.dw, (y + 0.5) / w.dh, tmp).applyQuaternion(q).multiplyScalar(R * 0.98);
    st0.set([tmp.x, tmp.y, tmp.z, Math.random()], k * 4);
    const e = ctr.clone().addScaledVector(rt, (x + s / 2 - w.dw / 2) * sp).addScaledVector(upv, (w.dh / 2 - y - s / 2) * sp).addScaledVector(fwd, (Math.random() - 0.5) * Ht * 0.05);
    en.set([e.x, e.y, e.z, 0], k * 4); co.set([w.data[i] / 255, w.data[i + 1] / 255, w.data[i + 2] / 255, 0], k * 4); k++;
  }
  const A = instancedBufferAttribute(new THREE.InstancedBufferAttribute(st0, 4)), B = instancedBufferAttribute(new THREE.InstancedBufferAttribute(en, 4)), C = instancedBufferAttribute(new THREE.InstancedBufferAttribute(co, 4));
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  const e = clamp(asmP.mul(1.6).sub(A.w.mul(0.6)), 0, 1); const ee = e.mul(e).mul(float(3).sub(e.mul(2)));
  const arc = vec3(0, sin(ee.mul(Math.PI)).mul(Ht * 0.25), 0);
  m.positionNode = mix(A.xyz, B.xyz, ee).add(arc.mul(A.w.sub(0.5)));
  const pxs = (sp * s) / Dd * (innerHeight / (camera.fov * D2R));
  m.sizeNode = mix(float(2), float(Math.max(1.4, pxs * 1.25)), ee);
  const d = uv().sub(0.5).length();
  m.colorNode = vec4(C.rgb.mul(exp(d.mul(d).mul(-30)).add(exp(d.mul(d).mul(-6)).mul(0.25))).mul(1.25).mul(float(1).sub(asmPic.mul(0.92))), 1);
  const o = new THREE.Sprite(m); o.count = n; o.frustumCulled = false; scene.add(o);
  asmPic.value = 0; const a = assembled = { o, w, pic: null };
  syncBring(); sfx.shimmer(0.3); caption(title(w), idLine(ORIG(w), st.lang));
  await tween(3.2, (k2) => { asmP.value = k2; skyDim.value = 1 - k2 * 0.7; });
  const tx = await picP; if (assembled !== a || my !== bringTok || !tx) return;
  const pm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); pm.colorNode = vec4(trueColor(texture(tx).rgb), asmPic);   // then the stars give way to the picture itself
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w.dw * sp, w.dh * sp), pm); pic.position.copy(ctr); pic.quaternion.copy(camera.quaternion); pic.renderOrder = 6; pic.frustumCulled = false; scene.add(pic); a.pic = pic; texPin = tx;
  await tween(1.1, (k3) => { if (assembled === a) asmPic.value = k3 * k3 * (3 - 2 * k3); });
}
async function unbring() {
  const a = assembled; if (!a) return; assembled = null; bringTok++; syncBring(); caption('');
  if (asmPic.value > 0.01) { const p0 = asmPic.value; await tween(0.4, (k) => { asmPic.value = p0 * (1 - k); }); }
  if (a.pic) { scene.remove(a.pic); a.pic.geometry.dispose(); a.pic.material.dispose(); texPin = null; }
  const p1 = asmP.value, d1 = skyDim.value;
  await tween(2.0, (k) => { if (!assembled) { asmP.value = p1 * (1 - k); skyDim.value = d1 + k * (1 - d1); } });
  scene.remove(a.o); a.o.material.dispose();
  if (!selected && !tour.on && !assembled) stepBack();
}
function syncBring() { const b = document.getElementById('nBring'); if (b) b.textContent = assembled ? t('back') : t('bring'); $('#unb').hidden = !assembled; document.body.classList.toggle('brought', !!assembled); }
$('#unb').onclick = () => unbring();

// ------------------------------------------------------------ atlas
const GROUPS = ['utxo', 'witness', 'arweave', 'cp', 'x'];
const plain = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function buildAtlas() {
  const q = plain($('#afind').value).split(/\s+/).filter(Boolean);
  const hit = (w) => { if (!q.length) return true; const hay = plain([w.te, w.ts, w.ser, w.num, w.num ? fmt(w.num) : '', w.asset, w.date, idLine(w, st.lang)].join(' ')); return q.every((x) => hay.includes(x)); };
  $('#alist').innerHTML = GROUPS.map((g) => {
    const list = W.filter((w) => w.grp === g && !w.echoOf && hit(w)); if (!list.length) return '';
    return `<h4 data-g="${g}">${esc(t('g_' + g))} <span>${list.length}</span></h4><div class="ag">` + list.map((w) => `<button data-k="${esc(w.k)}" title="${esc(title(w))}"><img loading="lazy" src="${esc(w.th)}" alt=""${/\.(png|gif)$/i.test(w.th) ? ' class="px"' : ''}><span>${esc(w.restampOf ? 'Re-stamp · ' + title(w) : title(w))}</span></button>`).join('') + '</div>';
  }).join('') || `<p class="anone">${esc(t('none'))}</p>`;
}
$('#afind').addEventListener('input', buildAtlas);
function closeAtlas() { $('#atlas').classList.remove('on'); $('#atlasbtn').setAttribute('aria-pressed', 'false'); }
$('#alist').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; select(BY[b.dataset.k], true); if (innerWidth < 760) $('#atlas').classList.remove('on'); });
$('#atlasbtn').onclick = () => { const on = !$('#atlas').classList.contains('on'); setMore(false); if (on) buildAtlas(); $('#atlas').classList.toggle('on', on); $('#atlasbtn').setAttribute('aria-pressed', String(on)); if (on && !COARSE) setTimeout(() => $('#afind').focus(), 60); };
$('#aclose').onclick = () => { closeAtlas(); $('#atlasbtn').focus(); };

// ------------------------------------------------------------ the tour: her works light up in the order she made them, along a timeline you can drag
const tsOf = (w) => { const d = String(w.date || ORIG(w).date || ''); return Date.parse((d.length === 4 ? d + '-06-30' : d.length === 7 ? d + '-15' : d) + 'T12:00:00Z') || 0; };
const ORDER = W.filter((w) => !w.echoOf && !w.restampOf).sort((a, b) => tsOf(a) - tsOf(b) || (a.block || 0) - (b.block || 0) || a.i - b.i);
ORDER.forEach((w, i) => { w.rank = i; });
for (const w of W) if (w.rank == null) { if (w.echoOf) w.rank = BY[w.echoOf].rank; else { const x = tsOf(w); let k = ORDER.length - 1; while (k > 0 && tsOf(ORDER[k]) > x) k--; w.rank = k; } }   // a re-stamp lights up on its own date
const PICKS = (META.picks || []).map((k) => BY[k]).filter(Boolean).map((w) => w.rank).sort((a, b) => a - b);
const pxTo = (i) => W.reduce((n, w) => n + (w.grp === 'utxo' && w.rank <= i ? w.w * w.h : 0), 0);
const LCOL = { utxo: '#3DDC84', witness: '#F5B83D', arweave: '#6AA8FF', cp: '#a996ff', x: '#FF3D8B' };
const tour = { on: false, playing: false, loop: false, all: store.get('lu-noche-tour') === 'all', i: -1, tok: 0, timer: 0, cur: null, drag: false };
const stops = () => (tour.all || PICKS.length < 3 ? ORDER.map((_, i) => i) : PICKS);
function setEra(i) { for (const w of W) eraT[w.i] = i == null || w.rank <= i ? 1 : 0; }
function tourStart(loop = false) {
  if (!ready || tour.on) return;
  closePanel(); closeAtlas(); setMore(false); if (assembled) unbring();
  if (st.node === 'pruned') { st.node = 'archive'; syncUI(); applyNode(true, false); }   // a pruned node would leave half the tour dark
  tour.on = tour.playing = true; tour.loop = loop; $('#player').hidden = false; document.body.classList.add('touring'); awake(true);
  tourGo(stops()[0]);
}
async function tourGo(i) {
  const tok = ++tour.tok; clearTimeout(tour.timer);
  tour.i = i; const w = tour.cur = ORDER[i]; setEra(i); hl.value = w.i; syncPlayer(); texOf(w);
  $('#say').textContent = title(w);
  await goTo(w); if (tok !== tour.tok || !tour.on) return;
  chime(w);
  if (tour.playing) tour.timer = setTimeout(() => tourStep(1), EXHIBIT ? 7500 : 5200);
}
function tourStep(d) {
  const L = stops(), j = d > 0 ? L.find((x) => x > tour.i) : L.filter((x) => x < tour.i).pop();
  if (j != null) tourGo(j); else if (d > 0) { if (tour.loop) tourGo(L[0]); else tourFinish(); }
}
function tourPause() { if (!tour.playing) return; tour.playing = false; ++tour.tok; clearTimeout(tour.timer); awake(false); syncPlayer(); }
function tourPlay() { if (!tour.on) return tourStart(); tour.playing = true; awake(true); const L = stops(); if (!tour.cur || tour.i >= L[L.length - 1]) tourGo(L[0]); else tourGo(tour.i); }
function tourFinish() {   // the whole sky at once
  tour.playing = false; ++tour.tok; clearTimeout(tour.timer); tour.cur = null; setEra(null); hl.value = -1; awake(false); syncPlayer();
  sfx.chord([261.63, 329.63, 392, 523.25], 0.12, 0.16); aimAt(dirAltAz(31 * D2R, 0), 72);
}
function tourStop(home = true) {
  if (!tour.on) return; ++tour.tok; clearTimeout(tour.timer); tour.on = tour.playing = tour.loop = false; tour.cur = null; tour.i = -1; setEra(null); hl.value = litIndex(); awake(false);
  $('#player').hidden = true; document.body.classList.remove('touring'); if (home) aimAt(dirAltAz(31 * D2R, 0), 72);
}
const ICO = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>' };
function syncPlayer() {
  if (!tour.on) return; const L = S[st.lang], w = tour.cur || null, last = ORDER.length - 1, i = w ? tour.i : last;
  $('#trT').textContent = w ? title(w) : L.tDone;
  $('#trS').textContent = w ? [dateEs(w.date, st.lang), w.block && w.grp !== 'x' ? `${L.block.toLowerCase()} ${fmt(w.block)}` : '', idLine(w, st.lang)].filter(Boolean).join(' · ') : '';
  $('#trC').textContent = L.tCount(i + 1, fmt(pxTo(i))); $('#trN').textContent = `${i + 1} / ${ORDER.length}`;
  const p = $('#trPlay'); p.innerHTML = tour.playing ? ICO.pause : ICO.play; p.setAttribute('aria-label', tour.playing ? L.tPause : L.tPlay); p.title = p.getAttribute('aria-label');
  for (const [id, k] of [['#trPrev', 'tPrev'], ['#trNext', 'tNext'], ['#trEnd', 'tEnd']]) { $(id).setAttribute('aria-label', L[k]); $(id).title = L[k]; }
  $('#trSee').hidden = !w; $('#trPick').setAttribute('aria-pressed', String(!tour.all)); $('#trAll').setAttribute('aria-pressed', String(tour.all));
  const tr = $('#track'); tr.setAttribute('aria-label', L.tTrack); tr.setAttribute('aria-valuemax', String(ORDER.length)); tr.setAttribute('aria-valuenow', String(i + 1)); tr.setAttribute('aria-valuetext', w ? `${title(w)}, ${dateEs(w.date, st.lang)}` : L.tDone);
  drawTrack(i);
}
function drawTrack(i) {   // one tick a work, in its layer's colour; the year where each one begins
  const c = $('#track canvas'), cw = c.clientWidth, dpr = Math.min(2, devicePixelRatio || 1); if (!cw) return;
  if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(44 * dpr); }
  const x = c.getContext('2d'), n = ORDER.length, X = (k) => 8 + ((cw - 16) * (k + 0.5)) / n, picks = new Set(PICKS); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cw, 44);
  x.font = '11px "Geist Mono", ui-monospace, monospace'; x.textBaseline = 'alphabetic'; x.fillStyle = '#8F99B5';
  const yrs = {}, put = []; ORDER.forEach((w, k) => { const y = String(w.date).slice(0, 4); (yrs[y] = yrs[y] || { y, k, n: 0 }).n++; });
  for (const q of Object.values(yrs).sort((a, b) => b.n - a.n)) { const px = Math.min(X(q.k) - 1, cw - 30); if (put.every((o) => Math.abs(o - px) > 34)) { put.push(px); x.fillText(q.y, px, 11); } }   // the fuller years first, where there is room
  ORDER.forEach((w, k) => { const on = k <= i, big = picks.has(k) || tour.all; x.globalAlpha = on ? 1 : 0.3; x.fillStyle = LCOL[w.grp]; const h = big ? 13 : 7; x.fillRect(X(k) - 1.1, 29 - h / 2, 2.2, h); });
  x.globalAlpha = 1; x.fillStyle = '#EAEEF7'; x.beginPath(); x.arc(X(i), 29, 6.5, 0, 6.2832); x.fill(); x.fillStyle = '#070A13'; x.beginPath(); x.arc(X(i), 29, 2.6, 0, 6.2832); x.fill();
}
{ const tr = $('#track'), at = (e) => { const b = tr.getBoundingClientRect(); return THREE.MathUtils.clamp(Math.floor(((e.clientX - b.left - 8) / (b.width - 16)) * ORDER.length), 0, ORDER.length - 1); };
  const scrub = (i) => { if (i === tour.i && tour.cur) return; ++tour.tok; clearTimeout(tour.timer); goTok++; tour.i = i; tour.cur = ORDER[i]; setEra(i); hl.value = ORDER[i].i; syncPlayer(); };
  tr.addEventListener('pointerdown', (e) => { tour.drag = true; tr.setPointerCapture(e.pointerId); if (tour.playing) tourPause(); follow = null; look.tf = Math.max(look.tf, 60); look.tp = Math.max(look.tp, 0.45); scrub(at(e)); });
  tr.addEventListener('pointermove', (e) => { if (tour.drag) scrub(at(e)); });
  for (const ev of ['pointerup', 'pointercancel']) tr.addEventListener(ev, () => { if (!tour.drag) return; tour.drag = false; tourGo(tour.i); });
  tr.addEventListener('keydown', (e) => { const n = ORDER.length, to = { ArrowRight: tour.i + 1, ArrowUp: tour.i + 1, ArrowLeft: tour.i - 1, ArrowDown: tour.i - 1, PageUp: tour.i + 10, PageDown: tour.i - 10, Home: 0, End: n - 1 }[e.key]; if (to == null) return; e.preventDefault(); e.stopPropagation(); tourPause(); tourGo(THREE.MathUtils.clamp(to, 0, n - 1)); }); }
$('#tourbtn').onclick = () => tourStart();
$('#trPlay').onclick = () => (tour.playing ? tourPause() : tourPlay());
$('#trPrev').onclick = () => { tourStep(-1); }; $('#trNext').onclick = () => { tourStep(1); };
$('#trEnd').onclick = () => { tourStop(); $('#tourbtn').focus(); };
$('#trSee').onclick = () => { const w = tour.cur; if (w) { tourStop(false); select(w, true); } };
$('#trPick').onclick = () => { tour.all = false; store.set('lu-noche-tour', 'picks'); syncPlayer(); }; $('#trAll').onclick = () => { tour.all = true; store.set('lu-noche-tour', 'all'); syncPlayer(); };
let lock = null;   // the screen stays on while the tour plays
async function awake(on) { try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && tour.playing) { lock = null; awake(true); } });
let stirT = 0;   // exhibition mode: the buttons show while someone moves the pointer or touches the screen
function stir() { if (!EXHIBIT) return; document.body.classList.add('stir'); clearTimeout(stirT); stirT = setTimeout(() => document.body.classList.remove('stir'), 4000); }
if (EXHIBIT) { document.body.classList.add('exhibit'); addEventListener('pointermove', stir); addEventListener('keydown', stir); }

// ------------------------------------------------------------ names on the sky
const labelEls = W.map((w) => { if (w.echoOf || w.restampOf) return null; const el = document.createElement('div'); el.className = 'lab'; el.textContent = title(w); $('#labels').appendChild(el); return el; });
const opOf = (w) => (w.grp === 'arweave' || w.grp === 'cp' ? (w.op ? w.op.value : 0) : w.k === 'o-moonlizard' ? moonOp.value : extV[w.i].w);
function updateLabels() {
  const show = st.names && ready;
  $('#labels').hidden = !show; if (!show) return;
  const v = new THREE.Vector3();
  W.forEach((w, i) => {
    const el = labelEls[i]; if (!el) return;
    if (w.grp === 'x' && look.fov > 34) { el.style.display = 'none'; return; }
    v.copy(w.c).multiplyScalar(R).applyQuaternion(skyGroup.quaternion);
    if (v.y < 0 || opOf(w) < 0.2) { el.style.display = 'none'; return; }
    v.project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { el.style.display = 'none'; return; }
    el.style.display = 'block'; el.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, 14px)`;
  });
}

// ------------------------------------------------------------ blocks: a shooting star for each new one
let chipA = '—', chipB = '';
function setChip(a, b) { chipA = a; chipB = b; const c = $('#chip'); if (!c) return; c.hidden = false; c.dataset.s = feed.status; const lab = c.querySelector('b'), m = /^(.*\D)\s([\d.,]+)$/.exec(a || ''); if (m) { const s = document.createElement('span'); s.className = 'cw'; s.textContent = m[1]; lab.replaceChildren(s, ' ' + m[2]); } else lab.textContent = a || ''; c.querySelector('small').textContent = b; c.title = feed.status === 'sim' ? t('simNote') : ''; }
const feed = new BlockFeed({ anchor: META.anchor, simEvery: 55000,
  onStatus: (s) => { if (s === 'connecting') setChip(t('conn'), ''); else setChip(chipA, chipB); $('#shoot').hidden = s !== 'sim'; },
  onBlock: async (b) => {
    lastBlockH = b.height; setChip(`${t('block')} ${fmt(b.height)}`, b.live ? '' : t('sim'));
    if (b.first || !ready) return;
    let label = `${t('block')} ${fmt(b.height)}`;
    if (b.live && b.hash) { const d = await feed.details(b.hash).catch(() => null); if (d) label += (d.pool ? ' · ' + d.pool : '') + (d.txs ? ` · ${fmt(d.txs)} ${t('tx')}` : ''); }
    else if (!b.live) label += ' · ' + t('sim');
    shootingStar(label); $('#say').textContent = label;
  } });

// ------------------------------------------------------------ tweens, captions, intro choreography
const tweens = [], sleeps = new Set();
function tween(dur, fn) { if (skipping && introRunning) { fn(1); return Promise.resolve(); } return new Promise((res) => tweens.push({ t0: performance.now(), dur: dur * 1000 * (STILL ? 0.4 : 1), fn, res })); }
const sleep = (ms) => (skipping ? Promise.resolve() : new Promise((r) => { const done = () => { sleeps.delete(done); clearTimeout(id); r(); }; const id = setTimeout(done, STILL ? ms * 0.4 : ms); sleeps.add(done); }));
function toastN(msg) { shellToast(msg); }
function caption(a, b, big) { const c = $('#cap'); $('#capA').textContent = a || ''; $('#capB').textContent = b || ''; $('#capA').classList.toggle('big', !!big); c.classList.remove('on'); if (a) { void c.offsetWidth; c.classList.add('on'); } }
let ready = false, skipping = false, introRunning = false;
const sfx = new Sfx();
function setWorksOpacity(group, v) { for (const w of W) if (w.grp === group && w !== moon) setOp(w, v * (w.echoOf ? 0.7 : 1)); }
function hideAll() {
  for (const g of ['utxo', 'witness', 'x']) setWorksOpacity(g, 0);
  nebs.forEach((w) => setOp(w, 0)); planets.forEach((w) => setOp(w, 0)); setOp(moon, 0); ptrOp.value = 0; galOp.value = 0;
  winGroup.visible = false; nodes.visible = false; lines.visible = false;
}
async function runIntro() {
  tourStop(false); setMore(false); introRunning = true; skipping = false; ready = false; document.body.classList.add('intro');
  closePanel(); $('#atlas').classList.remove('on'); if (assembled) await unbring();
  hideAll(); disposeIntro(); buildIntro();
  introP.pin.value = 0; introP.pc.value = 0; introP.fade.value = 0; introP.sz.value = 0; introP.fly.value = 0;
  theta = THETA_G; skyGroup.quaternion.copy(skyQ(theta)); movePlanets();
  const g0 = toWorld(GAL.c, theta); look.yaw = look.ty = Math.atan2(g0.x, -g0.z); look.pitch = look.tp = Math.asin(g0.y) - 0.04; look.fov = look.tf = 64;
  const mw = toWorld(moon.c, THETA0);
  const steps = [
    async () => { caption(t('c0'), t('c0b')); aimAt(g0, 15); await tween(3.4, (k) => { galOp.value = k; setWorksOpacity('x', k); }); await sleep(2600); },
    async () => { caption(t('c1'), t('c1b')); aimAt(mw, 46); const th0 = theta;
      await tween(6.5, (k) => { theta = th0 + (THETA0 - th0) * (k * k * (3 - 2 * k)); setOp(moon, Math.min(1, k * 1.5)); galOp.value = 1 - k; setWorksOpacity('x', 1 - k); }); await sleep(1100); },
    async () => { caption(t('c2'), t('c2b')); aimAt(dirAltAz(30 * D2R, 0), 74); sfx.shimmer(0.22); await tween(7, (k) => { introP.pin.value = k; }); await sleep(1200); },
    async () => { caption(t('c3'), t('c3b')); await tween(4.5, (k) => { introP.pc.value = k; introP.sz.value = Math.min(1, k * 1.6); introP.fade.value = Math.max(0, (k - 0.35) / 0.65); }); await sleep(1500); },
    async () => { caption(t('c4'), S[st.lang].c4b(fmt(META.utxoPixelsAll || META.totalUtxoPixels), fmt(W.filter((w) => w.grp === 'utxo' && !w.restampOf).length), W.filter((w) => w.restampOf).length)); aimAt(toWorld(s42.c, THETA0), 58); sfx.chord([261.63, 329.63, 392, 523.25], 0.12, 0.16);
      await tween(4.2, (k) => { introP.fly.value = k; }); setOp(s42, 1); await reveal(); },
    async () => { caption(`${META.sats} sats`, S[st.lang].c5b(fmt(META.windows)), true); aimAt(dirAltAz(31 * D2R, 0), 72); await sleep(5200); },
  ];
  for (const s of steps) { if (skipping) break; await s(); }
  if (skipping) { await reveal(true); }
  finishIntro();
}
function finishIntro() {
  disposeIntro(); caption(''); introRunning = false; skipping = false; ready = true; document.body.classList.remove('intro');
  aimAt(dirAltAz(31 * D2R, 0), 72);
  if (!seen) { seen = true; store.set('lu-noche-seen', '1'); }
  setTimeout(() => { if (EXHIBIT) { tour.all = QP.get('tour') === 'all'; tourStart(true); return; } tipsBox.maybe(); if (DEEP && BY[DEEP]) select(BY[DEEP], true); }, 500);
}
async function reveal(fast) {
  winGroup.visible = true; nodes.visible = true; lines.visible = true; theta = THETA0; movePlanets();
  const pr = st.node === 'pruned', m0 = opB[moon.i];
  await tween(fast ? 0.8 : 3.5, (k) => {
    setWorksOpacity('utxo', k); setWorksOpacity('witness', pr ? 0 : k); setWorksOpacity('x', k);
    nebs.forEach((w) => setOp(w, k * 0.85)); planets.forEach((w) => setOp(w, k)); galOp.value = k; ptrOp.value = pr ? 0 : k;
    setOp(moon, pr ? m0 * (1 - k) : Math.max(m0, k)); if (introStars) introStars.visible = k < 0.5;
  });
}
async function straightToSky() {   // returning visitors and deep links skip the intro
  introRunning = true; ready = false; hideAll(); theta = THETA0; skyGroup.quaternion.copy(skyQ(theta));
  const a = dirAltAz(31 * D2R, 0); look.yaw = look.ty = Math.atan2(a.x, -a.z); look.pitch = look.tp = Math.asin(a.y); look.fov = look.tf = 72;
  await reveal(false); finishIntro();
}
$('#skip').onclick = () => { skipping = true; tweens.forEach((tw) => (tw.t0 = -1e9)); [...sleeps].forEach((f) => f()); };
$('#replay').onclick = () => { if (!introRunning) runIntro(); };

// ------------------------------------------------------------ controls
function applyNode(animate = true, say = true) {
  const pr = st.node === 'pruned';
  if (animate && say) toastN(pr ? t('prunedNote') : t('archiveNote'));
  if (!ready && !animate) return;
  const wit = W.filter((w) => w.grp === 'witness'), from = wit.map((w) => opB[w.i]), g0 = prunedGlow.value, p0 = ptrOp.value;
  tween(animate ? 2.2 : 0.01, (k) => {
    wit.forEach((w, j) => setOp(w, from[j] + ((pr ? 0 : w.echoOf ? 0.7 : 1) - from[j]) * k));   // the moon is one of them
    prunedGlow.value = g0 + ((pr ? 1 : 0) - g0) * k; ptrOp.value = p0 + ((pr ? 0 : 1) - p0) * k;
  });
}
function fillLegend() {
  const L = S[st.lang], n = (g) => W.filter((w) => w.grp === g && !w.echoOf).length;
  $('#lgUtxo').textContent = fmt(n('utxo')); $('#lgUtxoT').textContent = L.lgUtxo(fmt(META.utxoPixelsAll || META.totalUtxoPixels));
  $('#lgWit').textContent = fmt(W.filter((w) => w.grp === 'witness').length); $('#lgWitT').textContent = L.lgWit;
  $('#lgAr').textContent = fmt(n('arweave')); $('#lgArT').textContent = L.lgAr(fmt(ptrs.length));
  $('#lgCp').textContent = fmt(n('cp')); $('#lgCpT').textContent = L.lgCp;
  $('#lgX').textContent = fmt(n('x')); $('#lgXT').textContent = L.lgX;
  $('#lgWin').textContent = fmt(WINS); $('#lgWinT').textContent = L.lgWin;
  $('#lgNodes').textContent = fmt(NODES.total); $('#lgNodesT').innerHTML = L.lgNodes(fmt(NODES.pruned));
  $('#lgNote').textContent = L.lgNote(dateEs(NODES.asOf, st.lang));
}
function applyIntro() {
  $('#iEye').textContent = t('eye'); $('#iLede').textContent = t('lede'); $('#iHow').textContent = t('how');
  const bq = $('#iQuote'); bq.querySelector('p').textContent = QUOTE; bq.querySelector('footer').textContent = t('quoteBy');
  if (typeof META !== 'undefined') $('#iCredit').textContent = S[st.lang].credit(dateEs(META.nodes.asOf, st.lang));
  const go = $('#go'); if (!go.disabled) go.textContent = t(seen ? 'again' : 'enter');
}
function syncUI() {
  document.documentElement.lang = st.lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(b.dataset.speed === st.speed));
  for (const b of document.querySelectorAll('[data-node]')) b.setAttribute('aria-pressed', String(b.dataset.node === st.node));
  $('#lines').setAttribute('aria-pressed', String(st.lines)); $('#names').setAttribute('aria-pressed', String(st.names));
  $('#legT').textContent = $('#legend').classList.contains('open') ? t('less') : innerWidth <= 760 || innerHeight <= 520 ? t('legend') : t('more');
  $('#afind').placeholder = t('find'); $('#afind').setAttribute('aria-label', t('find')); $('#shSave').textContent = t(COARSE && navigator.canShare ? 'shareImg' : 'save'); syncPlayer();
  $('#scene').setAttribute('aria-label', t('lede'));
  fillLegend(); applyIntro();
  labelEls.forEach((el, i) => { if (el) el.textContent = title(W[i]); });
  if (selected && panelOpen()) select(selected, false);
  if ($('#atlas').classList.contains('on')) buildAtlas();
  setChip(chipA, chipB);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.speed) { st.speed = b.dataset.speed; save(); syncUI(); }
  if (b.dataset.node && b.dataset.node !== st.node) { st.node = b.dataset.node; save(); syncUI(); applyNode(); if (innerWidth <= 760) setMore(false); }
});
$('#lines').onclick = () => { st.lines = !st.lines; lineOn.value = st.lines ? 1 : 0; save(); syncUI(); };
$('#names').onclick = () => { st.names = !st.names; save(); syncUI(); };
$('#legT').onclick = () => { $('#legend').classList.toggle('open'); syncUI(); };
// photo: the sky without buttons, saved as an image signed with the work, the block and the site
const snapshot = () => grabFrame(THREE, renderer, post);
function setPhoto(on) { document.body.classList.toggle('photo', on); $('#shot').hidden = !on; setMore(false); if (on) $('#shSave').focus(); }
$('#photo').onclick = () => setPhoto(true);
$('#shOut').onclick = () => setPhoto(false);
$('#shSave').onclick = async () => {
  const c = await snapshot(), x = c.getContext('2d'), u = Math.max(0.8, Math.min(c.width, c.height) / 900), w = (assembled && assembled.w) || selected || tour.cur || focus.w, pad = 34 * u;
  const g = x.createLinearGradient(0, c.height - 190 * u, 0, c.height); g.addColorStop(0, '#02030a00'); g.addColorStop(1, '#02030ae0'); x.fillStyle = g; x.fillRect(0, c.height - 190 * u, c.width, 190 * u);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#EAEEF7'; const big = (w ? title(w) : 'Noche de nodos').toUpperCase(); let fs = 44 * u; do { x.font = `${fs}px Anton, Impact, sans-serif`; fs -= 1; } while (x.measureText(big).width > c.width - pad * 2 && fs > 14); x.fillText(big, pad, c.height - pad - 26 * u);
  x.font = `600 ${14 * u}px "Geist Mono", monospace`; x.fillStyle = '#F5B83D'; const l1 = [w ? idLine(ORIG(w), st.lang) : '', 'Lu Ambriz'].filter(Boolean).join(' · '); x.fillText(l1, pad, c.height - pad);
  const l2 = 'luambriz.ar.io' + (lastBlockH && feed.status === 'live' ? ` · ${t('block').toLowerCase()} ${fmt(lastBlockH)}` : ''); x.fillStyle = '#B4BCD3'; const lw = x.measureText(l2).width; if (x.measureText(l1).width + lw + pad * 3 < c.width) x.fillText(l2, c.width - pad - lw, c.height - pad);
  const ok = await saveImage(c, 'noche-de-nodos' + (w ? '-' + w.k : '') + '.png', `${w ? title(w) + ' · ' : ''}Noche de nodos · Lu Ambriz`); if (ok !== null) toastN(t(ok ? 'saved' : 'photoErr'));
};
const setMore = (on) => { $('#more').hidden = !on; $('#morebtn').setAttribute('aria-expanded', String(on)); };
$('#morebtn').onclick = () => setMore($('#more').hidden);
canvas.addEventListener('pointerdown', () => setMore(false));
// phones: the node switch moves into the menu, so the controls take one row
const placeNode = () => { const small = innerWidth <= 760, box = $('#nodebox'); if (small !== (box.parentElement.id === 'nodeSlot')) (small ? $('#nodeSlot') : $('#ctl')).insertBefore(box, small ? null : $('#morebtn')); };
placeNode(); addEventListener('resize', () => { placeNode(); if (tour.on) syncPlayer(); });

// ------------------------------------------------------------ the picture check: some graphics cards dropped parts of the frame (black blocks).
// The room looks at its own sky a few times; if parts of it are pure black, which the sky never is, it switches to a lighter way of drawing.
const chk = { c: null, last: 0, n: 0, bad: 0, note: 'waiting' };
function readSky() {   // share of the sky's cells that are pure black; null when it can't tell
  if (!chk.c) { chk.c = document.createElement('canvas'); chk.c.width = 48; chk.c.height = 30; }
  const x = chk.c.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 48, 30); x.drawImage(canvas, 0, 0, 48, 30);
  const d = x.getImageData(0, 0, 48, 30).data; let sky = 0, dark = 0; if (!d.some((v, i) => i % 4 === 3 && v)) throw new Error('canvas not copied');
  for (let y = 0; y < 30; y++) {
    const alt = look.pitch - (((y + 0.5) / 30 - 0.5) * innerHeight + vo.y) / innerHeight * look.fov * D2R; if (alt < 7 * D2R) continue;
    for (let i = y * 48 * 4, e = i + 48 * 4; i < e; i += 4) { sky++; if (d[i] + d[i + 1] + d[i + 2] <= 2) dark++; }
  }
  return sky > 100 ? dark / sky : null;
}
function checkPicture(now) {
  if (!ready || introRunning || assembled || focOp.value > 0.02 || document.hidden || chk.n >= 14 || now - chk.last < (chk.n < 5 ? 1400 : 8000)) return;
  chk.last = now; let v = null; try { v = readSky(); } catch (e) { chk.n = 99; chk.note = 'not readable'; return; }
  if (v == null) return; chk.n++; chk.bad = v > 0.02 ? chk.bad + 1 : 0; chk.note = `${Math.round(v * 100)}% black · check ${chk.n}`;
  if (chk.bad >= 2 && SAFE < 2) { SAFE++; chk.bad = chk.n = 0; store.set('lu-noche-safe', String(SAFE)); setOutput(); dust.visible = SAFE < 2; console.warn('Noche: black areas found, drawing level ' + SAFE); }
}
$('#shoot').onclick = () => { if (feed.status === 'sim') feed.next(); };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (e.key === 'u' || e.key === 'U') setPhoto(!document.body.classList.contains('photo'));
  else if (e.key === 'Escape') {
    if (tipsBox.isOpen()) tipsBox.close(); else if (document.body.classList.contains('photo')) setPhoto(false); else if (!$('#more').hidden) setMore(false); else if (panelOpen()) closePanel(); else if ($('#atlas').classList.contains('on')) $('#aclose').click();
    else if (assembled) unbring(); else if (introRunning) $('#skip').click(); else if (tour.on) tourStop(); else toSite('close');
  }
  else if (!ready || (e.target.closest && e.target.closest('.ppanel,#atlas'))) return;
  else if (e.key === 'r' || e.key === 'R') tourStart();
  else if (e.key === ' ' && tour.on && !e.target.closest('button')) { e.preventDefault(); $('#trPlay').click(); }
  else if (tour.on && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); tourStep(e.key === 'ArrowRight' ? 1 : -1); }
  else if (e.key === 'a' || e.key === 'A') $('#atlasbtn').click();
  else if (e.key.startsWith('Arrow')) { e.preventDefault(); follow = null; goTok++; if (e.key === 'ArrowLeft') look.ty -= 0.12; if (e.key === 'ArrowRight') look.ty += 0.12; if (e.key === 'ArrowUp') look.tp = Math.min(1.5, look.tp + 0.06); if (e.key === 'ArrowDown') look.tp = Math.max(-0.05, look.tp - 0.06); }
  else if (e.key === '+' || e.key === '=') look.tf = Math.max(FOV_MIN, look.tf / 1.25);
  else if (e.key === '-' || e.key === '_') look.tf = Math.min(FOV_MAX, look.tf * 1.25);
});

// night ambience: crickets and air, very quiet
const night = {
  timer: null,
  start() { if (this.timer || !sfx.ok()) return; const chirp = () => { if (!sfx.ok()) return; const t0 = sfx.ctx.currentTime; for (let i = 0; i < 3; i++) { const o = sfx.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 4300 + Math.random() * 300; sfx._env(o, t0 + i * 0.07, 0.004, 0.018, 0.04); o.start(t0 + i * 0.07); o.stop(t0 + i * 0.07 + 0.06); } this.timer = setTimeout(chirp, 700 + Math.random() * 2200); }; chirp(); },
  stop() { clearTimeout(this.timer); this.timer = null; },
};

// ------------------------------------------------------------ the shared top bar
const tipsBox = makeTips('noche', () => S[st.lang].tips, () => st.lang);
const topbar = mountBar({
  title: 'Noche de nodos', lang: st.lang,
  extra: '<span class="pchip live" id="chip" role="status" aria-live="polite" hidden><i></i><b>—</b><small></small></span>',
  onLang: (l) => { st.lang = l; syncUI(); },
  onSound: (on) => { st.sound = on; sfx.on = on; if (on && sfx.unlock()) night.start(); else night.stop(); },
  onMotion: (still) => { STILL = still; st.speed = still ? 'pause' : st.speed === 'pause' ? 'slow' : st.speed; save(); syncUI(); },
  onHelp: () => tipsBox.open(),
});
topbar.el.addEventListener('render', () => setChip(chipA, chipB));

// ------------------------------------------------------------ frame loop
let last = performance.now();
const quality = qualityGuard(renderer, (pr) => { prCap = pr; uDpr.value = pr; });
const dbg = debugPanel(renderer, () => ({ tier: ['phone', 'tablet', 'other browser', 'Chrome/Edge'][TIER] + (LITE ? ' (lite)' : ''), stars: fmt(nDust) + ' (cap ' + fmt(DUST_Q) + ' a work)', 'bright stars': fmt(NS), windows: fmt(WINS), antialias: QP.get('aa') === '1' ? 'on' : 'off', 'drawing level': SAFE + ['', ' (no glow pass)', ' (no glow pass, no fine stars)'][SAFE], 'picture check': chk.note, backend: FORCE_WEBGL ? 'WebGL 2 (forced)' : 'WebGPU first' }));
const SPEED = { pause: 0, slow: (2 * Math.PI) / 1800, fast: (2 * Math.PI) / 60 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; const k = Math.min(1, Math.max(0, (now - tw.t0) / tw.dur)); tw.fn(k); if (k >= 1) { tweens.splice(i, 1); tw.res(); } }
  if (ready && !assembled) theta += (SPEED[st.speed] || 0) * dt;
  skyGroup.quaternion.copy(skyQ(theta)); movePlanets(); applyOps(dt);
  applyLook(dt); stepFocus(dt);
  updateLabels();
  if (ready) quality(now);
  if (!PROBE) post.render();
  checkPicture(now);
  dbg();
}
addEventListener('resize', () => { renderer.setPixelRatio(prNow()); uDpr.value = renderer.getPixelRatio(); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
onPause((on) => { if (on) { tourPause(); night.stop(); renderer.setAnimationLoop(null); } else { if (st.sound && sfx.ok()) night.start(); last = performance.now(); renderer.setAnimationLoop(frame); } });

camera.aspect = innerWidth / innerHeight;
syncUI(); lineOn.value = st.lines ? 1 : 0;
hideAll();
renderer.setAnimationLoop(frame);
document.body.classList.add('ready');
feed.start();
$('#go').disabled = false; $('#meter').textContent = ''; applyIntro();
$('#go').onclick = async () => {
  sfx.on = st.sound; if (st.sound && sfx.unlock()) night.start();
  $('#landing').classList.add('gone');
  if (seen || EXHIBIT || (DEEP && BY[DEEP])) await straightToSky(); else await runIntro();
};
if (EXHIBIT) $('#go').click();
window.__lu = { snapshot, tour, tourStart, tourStep, tourGo, tourStop, tourPause, focus, focOp, era, eraT, ORDER, PICKS, chk, readSky, safe: () => SAFE, setRead: (f) => { readSky = f; }, thetaFor, goTo, freeArea, vo, setPhoto, glow, setTheta: (v) => { theta = v; }, clickAt, houseAt, proj: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, opacity: (k) => opOf(BY[k]), panelTitle: () => { const h = document.querySelector('.ppanel.on h2'); return h ? h.textContent : null; }, assembled: () => !!assembled, selected: () => selected && selected.k, scr: (w) => { const v = toWorld(w.c, theta).multiplyScalar(R).add(camera.position).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, W, BY, HOUSES, select, bring, unbring, runIntro, straightToSky, skip: () => $('#skip').click(), stop: () => renderer.setAnimationLoop(null), frame: () => frame(performance.now()), look, aimAt, aimTo, toWorld: (w) => toWorld(w.c, theta), shootingStar, houseAt, workAt, lang: () => st.lang, state: () => ({ ready, theta, nDust, NS, WINS, intro: introRunning, LITE }) };
