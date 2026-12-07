import * as THREE from 'three/webgpu';
import { texture, uv, uniform, vec2, vec3, float, mix, cos, sin, dot, normalView, positionView, positionLocal, time, instancedBufferAttribute, mx_noise_float, pass, screenUV, clamp, smoothstep } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { installDiag, FORCE_WEBGL, startRenderer, qualityGuard, fitPixelRatio, debugPanel, QP, hashStr, rng, shuffle, BlockFeed, Sfx, Voice, fmt, esc, dateEs } from '../shared/common.js';
import { mountBar, onPause, tips as makeTips, openPanel, closePanel, panelOpen, toast as shellToast, getLang, soundOn, motionOff, toSite, siteLive, idLine, proofRows, factsHtml, dispHtml, noteOf, recText, labels, layerOf, store } from '../shared/shell.js';
import { CW, CH, SUIT, drawFace, drawFoilMask, drawBack, drawProof, drawBoard, drawWood, drawPicado, proofLines, subline, cardTitle } from './cardart.js';

const diag = installDiag();
const $ = (s) => document.querySelector(s);
const LITE = /[?&#]lite\b/.test(location.href);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------ strings
const S = {
  es: { start: 'Empezar', cantina: 'Cantina', bloque: 'Bloques', slow: 'Lento', normal: 'Normal', fast: 'Rápido', voice: 'Voz del cantor', auto: 'Frijol solo',
    linea: 'Línea', esquinas: 'Esquinas', centro: 'Centro', llena: 'Llena', newt: 'Nueva tabla', opts: 'Opciones', deck: 'La baraja', photo: 'Foto', lot: '¡Lotería!', nextblock: '+1 bloque (simulado)',
    notyet: 'Esa carta no ha salido. Doble clic para ver su prueba.', notyetTouch: 'Esa carta no ha salido. Mantén el dedo encima para ver su prueba.', waitBlock: 'Esperando el siguiente bloque de Bitcoin…', almost: '¡Todavía no!', win: '¡LOTERÍA!', again: 'Otra partida', called: 'cantadas', wonAt: 'Ganada en el bloque ',
    live: 'Bloque', sim: 'simulado', conn: 'Conectando', blockNote: 'Cada bloque nuevo de Bitcoin canta la siguiente carta, en un orden sacado del hash de un bloque: quien juegue ahora ve la misma partida.',
    simNote: 'Sin conexión a la red: los bloques son una simulación, marcada como tal.',
    full: 'Baraja completa (95)', close: 'Cerrar', all: 'Todas', hint: 'Clic en tu tabla para poner frijol · doble clic para ver la prueba · teclado: flechas, Enter y espacio',
    inblock: 'Cantada en el bloque', joined: 'Llegaste a media partida: ya se cantaron', ranout: 'Se acabó la baraja', proofOf: 'La prueba', toWork: 'Ver en Work →',
    lede: 'Todo su catálogo en una baraja: 95 cartas, cada obra una vez, con su prueba on-chain al reverso.',
    how: 'En Cantina, el cantor canta una carta cada pocos segundos. En Bloques, cada bloque nuevo de Bitcoin canta la siguiente. Pon frijoles en tu tabla y grita ¡Lotería! al completar la figura. Sin apuestas.',
    eye: 'Juega · Lu Ambriz', credit: 'Títulos, números y notas: el catálogo de luambriz.ar.io. Los récords se calculan con esos mismos datos. Las cartas de The Pepe Lotería llevan sus propios textos.',
    meter: (a, b) => `Barajando ${a} de ${b} cartas…`, ready: (n) => `${n} cartas listas`, unit: 'salidas', eds: 'ediciones', ed1: 'edición', units: 'unidades', unit1: 'unidad', block: 'bloque',
    dnote: 'Cada imagen aparece una vez: las copias de sus stamps inscritas en Ordinals y las cartas de Base que repiten las de Ethereum no se repiten en la baraja.',
    called1: ', ya cantada', speech: (n, name) => `Número ${n}. ${name}.`,
    tips: [['Tu tabla', 'Tienes 16 obras de Lu. Cuando el cantor cante una que está en tu tabla, haz clic en ella para poner un frijol.'],
      ['Cada carta es real', 'Doble clic en cualquier carta para voltearla: al reverso está su prueba on-chain, con el bloque, los bytes y las salidas, y el enlace a la obra en Work.'],
      ['¡Lotería!', 'Completa la figura elegida (línea, esquinas, centro o llena) y pulsa ¡Lotería! o la barra espaciadora.']] },
  en: { start: 'Start', cantina: 'Cantina', bloque: 'Blocks', slow: 'Slow', normal: 'Normal', fast: 'Fast', voice: "Cantor's voice", auto: 'Auto beans',
    linea: 'Line', esquinas: 'Corners', centro: 'Centre', llena: 'Full', newt: 'New tabla', opts: 'Options', deck: 'The deck', photo: 'Photo', lot: '¡Lotería!', nextblock: '+1 block (simulated)',
    notyet: 'That card hasn’t been called. Double-click to see its proof.', notyetTouch: 'That card hasn’t been called. Press and hold it to see its proof.', waitBlock: 'Waiting for the next Bitcoin block…', almost: 'Not yet!', win: '¡LOTERÍA!', again: 'Play again', called: 'called', wonAt: 'Won in block ',
    live: 'Block', sim: 'simulated', conn: 'Connecting', blockNote: 'Each new Bitcoin block calls the next card, in an order drawn from a block hash: everyone playing now sees the same game.',
    simNote: 'No network connection: blocks are a simulation, labelled as one.',
    full: 'Full deck (95)', close: 'Close', all: 'All', hint: 'Click your tabla to place a bean · double-click to see the proof · keyboard: arrows, Enter and space',
    inblock: 'Called in block', joined: 'You joined mid-game: already called', ranout: 'The deck ran out', proofOf: 'The proof', toWork: 'View on Work →',
    lede: 'Her whole catalogue as one deck: 95 cards, each work once, with its on-chain proof on the back.',
    how: 'In Cantina, the cantor calls a card every few seconds. In Blocks, each new Bitcoin block calls the next one. Place beans on your tabla and shout ¡Lotería! when you complete the pattern. No bets.',
    eye: 'Play · Lu Ambriz', credit: 'Titles, numbers and notes: the luambriz.ar.io catalogue. The records are worked out from the same data. The Pepe Lotería cards carry her own texts.',
    meter: (a, b) => `Shuffling ${a} of ${b} cards…`, ready: (n) => `${n} cards ready`, unit: 'outputs', eds: 'editions', ed1: 'edition', units: 'units', unit1: 'unit', block: 'block',
    dnote: 'Each image appears once: Ordinals copies of her stamps, and Base cards that repeat Ethereum ones, are not repeated in the deck.',
    called1: ', called', speech: (n, name) => `Number ${n}. ${name}.`,
    tips: [['Your tabla', 'You have 16 of Lu’s works. When the cantor calls one that’s on your tabla, click it to place a bean.'],
      ['Every card is real', 'Double-click any card to turn it over: the back shows its on-chain proof (block, bytes, outputs) and a link to the work on Work.'],
      ['¡Lotería!', 'Complete the chosen pattern (line, corners, centre or full) and press ¡Lotería! or the space bar.']] },
};
const st = { lang: getLang(), mode: 'cantina', speed: 'normal', voice: false, sound: soundOn(), auto: false, pattern: 'linea', full: false, help: true };
try { const o = JSON.parse(store.get('lu-loteria') || '{}'); for (const k of ['mode', 'speed', 'voice', 'auto', 'pattern', 'full']) if (k in o) st[k] = o[k]; } catch (e) { /* ignore */ }
const save = () => { const { lang, sound, help, ...rest } = st; store.set('lu-loteria', JSON.stringify(rest)); };
const t = (k) => S[st.lang][k] ?? S.es[k] ?? k;
document.documentElement.lang = st.lang;
let STILL = motionOff();
let started = false, paused = false;

// ------------------------------------------------------------ load deck + art
const DK = await (await fetch('./deck.json')).json();
const deck = DK.cards;
let loaded = 0;
applyIntro();
const fontsReady = Promise.race([
  Promise.all(['34px Anton', '600 12px "Geist Mono"', '16px Geist', '500 15px Geist'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 3500)),
]);
const imgs = new Array(deck.length);
const bar = $('#bar i');
$('#meter').textContent = S[st.lang].meter(0, deck.length);
await Promise.all(deck.map((c, i) => new Promise((res) => {
  const im = new Image(); im.decoding = 'async';
  const tick = () => { loaded++; bar.style.width = (loaded / deck.length) * 100 + '%'; $('#meter').textContent = S[st.lang].meter(loaded, deck.length); res(); };
  im.onload = () => { imgs[i] = im; tick(); };
  im.onerror = () => { diag('No cargó ' + c.art); imgs[i] = null; tick(); };
  im.src = c.art;
})));
await fontsReady;
$('#meter').textContent = S[st.lang].ready(deck.length);
const WEBGL = FORCE_WEBGL;

// ------------------------------------------------------------ renderer + scene
const canvas = $('#scene');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: QP.get('aa') !== '0', forceWebGL: WEBGL });
const PR_MAX = +QP.get('pr') || (LITE ? 1 : 2), PX_BUDGET = (+QP.get('px') || 5) * 1e6;
const prNow = () => Math.min(fitPixelRatio(PR_MAX, PX_BUDGET), quality ? quality.cap : Infinity);
let quality = null;
renderer.setPixelRatio(prNow());
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
await startRenderer(renderer);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060b);
scene.fog = new THREE.Fog(0x04060b, 2.4, 5.2);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 20);
const ANISO = renderer.getMaxAnisotropy ? Math.min(8, renderer.getMaxAnisotropy()) : 4;

const post = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
const sceneColor = scenePass.getTextureNode('output');
const vig = clamp(float(1.15).sub(screenUV.sub(0.5).length().mul(1.05)), 0, 1);
const sceneSafe = clamp(sceneColor, 0, 48);   // keeps a stray NaN or overflow out of the bloom
post.outputNode = sceneSafe.add(bloom(sceneSafe, 0.24, 0.4, 0.9)).mul(vig);

// lights
const spot = new THREE.SpotLight(0xffd6a0, 13, 6, 0.8, 0.7, 1.3);
spot.position.set(0.12, 2.05, 0.05); spot.target.position.set(0, 0, 0.02);
spot.castShadow = true; spot.shadow.mapSize.set(LITE ? 512 : 2048, LITE ? 512 : 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.01;
scene.add(spot, spot.target);
scene.add(new THREE.HemisphereLight(0x33447a, 0x1a0f08, 0.55));
const rim = new THREE.DirectionalLight(0xff6fa8, 0.55); rim.position.set(-1.5, 1.2, -2.2); scene.add(rim);
const fill = new THREE.PointLight(0x6aa8ff, 0.6, 4, 2); fill.position.set(1.4, 0.8, 1.4); scene.add(fill);

// table
const woodTex = new THREE.CanvasTexture(drawWood(LITE ? 256 : 1024));
woodTex.colorSpace = THREE.SRGBColorSpace; woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(2.2, 1.6); woodTex.anisotropy = ANISO;
const table = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), new THREE.MeshStandardNodeMaterial({ map: woodTex, roughness: 0.58, metalness: 0 }));
table.rotation.x = -Math.PI / 2; table.position.z = -0.2; table.receiveShadow = true; scene.add(table);

// ------------------------------------------------------------ cards
const CARD_W = 0.165, CARD_H = 0.231, CARD_R = 0.012, CARD_T = 0.0014, GAP = 0.012;
function rrShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const shape = rrShape(CARD_W, CARD_H, CARD_R);
const faceGeo = new THREE.ShapeGeometry(shape, 5);
{ const p = faceGeo.attributes.position, u = faceGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CARD_W + 0.5, p.getY(i) / CARD_H + 0.5); }
const edgeGeo = new THREE.ExtrudeGeometry(shape, { depth: CARD_T, bevelEnabled: false, curveSegments: 5 }); edgeGeo.translate(0, 0, -CARD_T / 2);
const hiddenMat = new THREE.MeshBasicNodeMaterial({ visible: false });
const edgeMat = new THREE.MeshStandardNodeMaterial({ color: 0xece3cc, roughness: 0.8 });
const foilTex = new THREE.CanvasTexture(drawFoilMask(CW / 2, CH / 2));
const backTex = new THREE.CanvasTexture(drawBack()); backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = ANISO;
const backMat = new THREE.MeshStandardNodeMaterial({ map: backTex, roughness: 0.5 });

function makeFaceMat(map, hex) {
  const m = new THREE.MeshStandardNodeMaterial();
  const base = texture(map);
  const mask = texture(foilTex).r;
  const suit = uniform(new THREE.Color(hex));
  const glow = uniform(0);
  const vd = positionView.normalize().negate();
  const fres = float(1).sub(clamp(dot(normalView, vd), 0, 1));
  const ph = fres.mul(5.5).add(uv().x.mul(4)).add(uv().y.mul(7)).add(time.mul(0.35));
  const irid = cos(vec3(0, 2.09, 4.19).add(ph)).mul(0.5).add(0.5);
  const foil = mix(suit, irid, 0.55);
  m.colorNode = mix(base.rgb, foil, mask.mul(0.9));
  m.metalnessNode = mask.mul(0.55);
  m.roughnessNode = mix(float(0.6), float(0.24), mask);
  m.emissiveNode = foil.mul(mask).mul(0.16).add(base.rgb.mul(glow.mul(0.32))).add(vec3(1.0, 0.82, 0.5).mul(glow.mul(0.06)));
  m.userData.glow = glow;
  return m;
}

class Card3D {
  constructor(idx) {
    this.idx = idx; this.c = deck[idx];
    this.tex = new THREE.CanvasTexture(drawFace(this.c, imgs[idx] || new Image(), CW, CH, st.lang));
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = ANISO;
    this.faceMat = makeFaceMat(this.tex, SUIT[this.c.suit].c);
    this.g = new THREE.Group();
    this.front = new THREE.Mesh(faceGeo, this.faceMat); this.front.position.z = CARD_T / 2 + 0.00004;
    this.back = new THREE.Mesh(faceGeo, backMat); this.back.rotation.y = Math.PI; this.back.position.z = -CARD_T / 2 - 0.00004;
    this.edge = new THREE.Mesh(edgeGeo, [hiddenMat, edgeMat]);
    for (const m of [this.front, this.back, this.edge]) { m.castShadow = true; m.receiveShadow = true; m.userData.card = this; }
    this.g.add(this.front, this.back, this.edge);
    scene.add(this.g);
  }
  proof(on) {
    if (on) {
      if (!this.proofTex) { this.proofTex = new THREE.CanvasTexture(drawProof(this.c, st.lang)); this.proofTex.colorSpace = THREE.SRGBColorSpace; this.proofTex.anisotropy = ANISO; this.proofMat = new THREE.MeshStandardNodeMaterial({ map: this.proofTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: this.proofTex, emissiveIntensity: 0.8 }); }   // self-lit: the proof stays legible when the card faces away from the lamp
      this.back.material = this.proofMat;
    } else this.back.material = backMat;
  }
  relabel() { this.tex.image = drawFace(this.c, imgs[this.idx] || new Image(), CW, CH, st.lang); this.tex.needsUpdate = true; if (this.proofTex) { this.proofTex.image = drawProof(this.c, st.lang); this.proofTex.needsUpdate = true; } }
  dispose() { scene.remove(this.g); this.tex.dispose(); this.faceMat.dispose(); if (this.proofTex) { this.proofTex.dispose(); this.proofMat.dispose(); } }
}
const Q_UP = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const Q_FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const Q_DOWN = Q_UP.clone().multiply(Q_FLIP);
const yaw = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);

// ------------------------------------------------------------ tweens
const tweens = [];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function tween(dur, fn, delay = 0) {
  return new Promise((res) => tweens.push({ t0: performance.now() + delay, dur: dur * (STILL ? 0.6 : 1), fn, res }));
}
function moveCard(cd, to, dur = 0.7, { lift = 0.18, delay = 0, q, s = 1 } = {}) {
  const tok = (cd.anim = (cd.anim || 0) + 1);   // a newer move of the same card wins; this one stops
  const p0 = cd.g.position.clone(), q0 = cd.g.quaternion.clone(), s0 = cd.g.scale.x;
  const p1 = to.clone(), q1 = q ? q.clone() : q0.clone();
  cd.target = { p: p1.clone(), q: q1.clone(), s };
  const mid = p0.clone().lerp(p1, 0.5); mid.y = Math.max(p0.y, p1.y) + lift;
  return tween(dur, (k) => {
    if (cd.anim !== tok) return;
    const e = ease(k), a = p0.clone().lerp(mid, e), b = mid.clone().lerp(p1, e);
    cd.g.position.copy(a.lerp(b, e)); cd.g.quaternion.slerpQuaternions(q0, q1, e); cd.g.scale.setScalar(s0 + (s - s0) * e);
  }, delay * 1000).then(() => cd.anim === tok);
}
function cardTween(cd, dur, fn) { const tok = (cd.anim = (cd.anim || 0) + 1); return tween(dur, (k) => { if (cd.anim === tok) fn(k); }).then(() => cd.anim === tok); }

// ------------------------------------------------------------ layout (wide vs tall screens)
const L = {};
function layout() {
  const a = innerWidth / innerHeight, tall = a < 1.05;
  L.tall = tall;
  L.board = new THREE.Vector3(0, 0, 0.06);
  L.deck = tall ? new THREE.Vector3(-0.26, 0, -0.80) : new THREE.Vector3(-0.60, 0, -0.30);
  L.pile = tall ? new THREE.Vector3(0.26, 0, -0.80) : new THREE.Vector3(0.60, 0, -0.30);
  L.bowl = tall ? new THREE.Vector3(0.30, 0, 0.78) : new THREE.Vector3(0.60, 0, 0.16);
  camera.aspect = a;
  camera.fov = tall ? 46 : 38;
  const pitch = THREE.MathUtils.degToRad(tall ? 60 : 52);
  const halfW = tall ? 0.46 : 0.74, halfD = tall ? 0.98 : 0.64;
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * a);
  const dist = Math.max(halfW / Math.tan(hf), (halfD * Math.sin(pitch)) / (Math.tan(vf) * 0.66)) * 1.02;
  L.target = new THREE.Vector3(0, 0, tall ? -0.02 : 0.02);
  L.camPos = L.target.clone().add(new THREE.Vector3(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist));
  camera.position.copy(L.camPos); camera.lookAt(L.target);
  camera.setViewOffset(innerWidth, innerHeight, 0, -innerHeight * (tall ? 0.06 : 0.085), innerWidth, innerHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  placeStatic();
  fitControls();
}
// where the tabla sits on screen (its four corners), so the controls can keep clear of it
function boardOnScreen() {
  camera.updateMatrixWorld(); board.updateMatrixWorld();
  const pts = [];
  for (const sx of [-0.4, 0.4]) for (const sz of [-0.56, 0.56]) { const v = board.localToWorld(new THREE.Vector3(sx, 0.012, sz)).project(camera); pts.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); }
  return pts;
}
// computers and tablets: the controls wrap beside the tabla; where there is no room, they fold into Opciones
function fitControls() {
  const bl = $('#bl'); if (!bl) return;
  if (innerWidth <= 760 || innerHeight <= 520) { bl.classList.remove('compact'); bl.style.maxWidth = ''; return; }   // phones: the CSS folds them
  const left = parseFloat(getComputedStyle(bl).left) || 14;
  const room = Math.min(...boardOnScreen().map((p) => p[0])) - left - 18;
  const compact = room < 362;   // 362 px: mode and speed still fit on one line
  bl.classList.toggle('compact', compact);
  if (!compact && bl.classList.contains('open')) setOpts(false);
  bl.style.maxWidth = compact ? '' : Math.min(560, Math.floor(room)) + 'px';
}
function showPose() {
  camera.updateMatrixWorld();
  const D = 0.7, vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(L.tall ? 0 : -0.62, L.tall ? 0.46 : 0.30), camera);
  const p = r.ray.origin.clone().addScaledVector(r.ray.direction, D);
  const scale = (2 * Math.tan(vf) * D * (L.tall ? 0.26 : 0.31)) / CARD_H;
  return { p, q: camera.quaternion.clone(), s: scale };
}

// ------------------------------------------------------------ board, deck stack, bowl, beans, papel picado
const boardCanvas = drawBoard('TABLA N.º 0001');
const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = ANISO;
const boardSide = new THREE.MeshStandardNodeMaterial({ color: 0xff3d8b, roughness: 0.6 });
const board = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.012, 1.12), [boardSide, boardSide, new THREE.MeshStandardNodeMaterial({ map: boardTex, roughness: 0.7 }), boardSide, boardSide, boardSide]);
board.castShadow = board.receiveShadow = true; scene.add(board);
function slotPos(i) {
  const r = Math.floor(i / 4), c = i % 4;
  return new THREE.Vector3(L.board.x + (c - 1.5) * (CARD_W + GAP), 0.012 + CARD_T / 2 + 0.0004, L.board.z + 0.05 + (r - 1.5) * (CARD_H + GAP));
}

const stackGeo = new THREE.BoxGeometry(CARD_W, 1, CARD_H);
const edgeStripe = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 64; i += 2) { x.fillStyle = i % 4 ? '#ece3cc' : '#cfc4aa'; x.fillRect(0, i, 64, 2); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
const stackSide = new THREE.MeshStandardNodeMaterial({ map: edgeStripe, roughness: 0.85 });
const stack = new THREE.Mesh(stackGeo, [stackSide, stackSide, backMat, stackSide, stackSide, stackSide]);
stack.castShadow = stack.receiveShadow = true; scene.add(stack);
function setStack(n) {
  const h = Math.max(0.0004, n * 0.00085);
  stack.scale.y = h; stack.position.set(L.deck.x, h / 2, L.deck.z); stack.rotation.y = 0.05; stack.visible = n > 0;
  stack.userData.top = h;
}

// bowl
const bowlPts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; bowlPts.push(new THREE.Vector2(0.05 + 0.075 * Math.sin(k * Math.PI * 0.55) + (k > 0.9 ? (k - 0.9) * 0.08 : 0), k * 0.06)); }
const bowlGeo = new THREE.LatheGeometry(bowlPts, 48);
const bowlMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, side: THREE.DoubleSide });
bowlMat.colorNode = mix(vec3(0.43, 0.17, 0.08), vec3(0.75, 0.36, 0.17), smoothstep(0.0, 0.06, positionLocal.y)).mul(float(0.85).add(mx_noise_float(positionLocal.mul(80)).mul(0.12)));
const bowl = new THREE.Mesh(bowlGeo, bowlMat); bowl.castShadow = bowl.receiveShadow = true; scene.add(bowl);

// beans
const BEANS = 60;
const beanGeo = new THREE.SphereGeometry(1, 18, 12);
{ const p = beanGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 0.021, (y + 0.22 * x * x) * 0.0124, z * 0.0146); } beanGeo.computeVertexNormals(); }
const beanMat = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4 });
{ const n = mx_noise_float(positionLocal.mul(vec3(380, 520, 520))); beanMat.colorNode = mix(vec3(0.62, 0.42, 0.31), vec3(0.2, 0.09, 0.05), smoothstep(0.0, 0.3, n)); }
const beans = new THREE.InstancedMesh(beanGeo, beanMat, BEANS); beans.instanceMatrix.setUsage(THREE.DynamicDrawUsage); beans.castShadow = true; beans.receiveShadow = true; beans.frustumCulled = false; scene.add(beans);
const beanState = Array.from({ length: BEANS }, () => ({ home: new THREE.Vector3(), q: new THREE.Quaternion(), pos: new THREE.Vector3(), slot: -1 }));
const _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
function setBean(i) { const b = beanState[i]; _m.compose(b.pos, b.q, _one); beans.setMatrixAt(i, _m); beans.instanceMatrix.needsUpdate = true; }
function homeBeans() {
  const r = rng(77);
  for (let i = 0; i < BEANS; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.068, layer = Math.floor(i / 30);
    const b = beanState[i];
    b.home.set(L.bowl.x + Math.cos(a) * d, 0.018 + layer * 0.014 + (0.07 - d) * 0.1, L.bowl.z + Math.sin(a) * d);
    b.pos.copy(b.home); b.q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); b.slot = -1; setBean(i);
  }
}

// papel picado
const picTex = new THREE.CanvasTexture(drawPicado(LITE ? 512 : 1024)); picTex.colorSpace = THREE.SRGBColorSpace;
const FLAGS = [];
const flagCols = ['#3DDC84', '#F5B83D', '#6AA8FF', '#7B5CFF', '#FF3D8B'];
const strings = [{ z: -1.12, y: 0.96, sag: 0.10, x0: -1.9, x1: 1.9, n: 15 }, { z: -0.78, y: 0.78, sag: 0.12, x0: -1.6, x1: 1.6, n: 12 }];
for (const s of strings) for (let i = 0; i < s.n; i++) { const k = (i + 0.5) / s.n; FLAGS.push({ x: s.x0 + (s.x1 - s.x0) * k, y: s.y - s.sag * 4 * k * (1 - k), z: s.z, ci: (i + Math.round(s.z * 10)) % 5, tile: i % 4 }); }
const flagGeo = new THREE.PlaneGeometry(0.2, 0.25, 6, 8); flagGeo.translate(0, -0.125, 0);
const aCol = new THREE.InstancedBufferAttribute(new Float32Array(FLAGS.length * 4), 4);
FLAGS.forEach((f, i) => { const c = new THREE.Color(flagCols[f.ci]); aCol.setXYZW(i, c.r, c.g, c.b, f.tile); });
const flagInst = instancedBufferAttribute(aCol);
const flagMat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.5 });
{
  const tile = flagInst.w, tx = tile.mod(2), ty = tile.div(2).floor();
  const auv = vec2(uv().x.add(tx).mul(0.5), uv().y.mul(0.5).add(float(1).sub(ty).mul(0.5)));
  const tex = texture(picTex, auv);
  const ph = flagInst.x.mul(13.1).add(flagInst.y.mul(7.3)).add(tile.mul(1.7));
  const sway = float(1).sub(uv().y);
  const wind = sin(time.mul(1.6).add(ph).add(positionLocal.x.mul(9))).mul(0.018).add(sin(time.mul(0.7).add(ph.mul(2))).mul(0.012));
  flagMat.positionNode = positionLocal.add(vec3(sin(time.mul(0.9).add(ph)).mul(0.006).mul(sway), 0, wind.mul(sway).mul(REDUCED ? 0.2 : 1)));
  flagMat.colorNode = flagInst.xyz.mul(tex.r);
  flagMat.opacityNode = tex.a;
  flagMat.emissiveNode = flagInst.xyz.mul(0.22);
}
const flags = new THREE.InstancedMesh(flagGeo, flagMat, FLAGS.length);
FLAGS.forEach((f, i) => { _m.compose(new THREE.Vector3(f.x, f.y, f.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (Math.random() - 0.5) * 0.25, 0)), _one); flags.setMatrixAt(i, _m); });
flags.castShadow = false; scene.add(flags);
for (const s of strings) {
  const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(s.x0 + (s.x1 - s.x0) * k, s.y - s.sag * 4 * k * (1 - k), s.z)); }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0016, 5), new THREE.MeshStandardNodeMaterial({ color: 0xe8dcc0, roughness: 0.9 })));
}

function placeStatic() {
  board.position.set(L.board.x, 0.006, L.board.z);
  bowl.position.set(L.bowl.x, 0, L.bowl.z);
  setStack(game ? game.order.length - game.pos : 54);
  homeBeansKeep();
}
function homeBeansKeep() {
  if (!game) return homeBeans();
  homeBeans();
  game.marks.forEach((slot) => { const i = beanState.findIndex((b) => b.slot === -1 && !b.used); if (i >= 0) landBean(i, slot, true); });
}

// ------------------------------------------------------------ game
let game = null;
const PATTERNS = {
  linea: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [3, 6, 9, 12]],
  esquinas: [[0, 3, 12, 15]], centro: [[5, 6, 9, 10]], llena: [[...Array(16).keys()]],
};
let tabla3d = [], pile3d = [], shown = null, callTimer = null, busy = false, partidaNo = 1;

function seedOrder(seedStr) {
  const r = rng(hashStr(seedStr));
  const all = shuffle([...deck.keys()], r);
  return st.full && st.mode === 'cantina' ? all : all.slice(0, 54);
}
let partidaSeq = 0;
async function newPartida({ seed = null, already = 0, blockH = null } = {}) {
  const my = ++partidaSeq;
  if (inspected || panelOpen()) { inspected = null; inspectRestore = null; if (panelOpen()) closePanel(); }
  clearTimeout(callTimer); busy = false; blockQ.length = 0; rollover = null;
  for (const c of [...tabla3d, ...pile3d]) c && c.dispose();
  if (shown) { shown.dispose(); shown = null; }
  tabla3d = []; pile3d = [];
  const seedStr = seed || 'cantina-' + Date.now() + '-' + Math.random();
  const order = seedOrder(seedStr);
  const r = rng(hashStr('tabla-' + Math.random()));
  const tabla = shuffle(order, r).slice(0, 16);
  game = { order, pos: 0, tabla, marks: new Set(), called: new Set(), won: false, seed: seedStr, history: [] };
  partidaNo = (hashStr(seedStr) % 9000) + 1000;
  const bc = drawBoard(`TABLA N.º ${String(partidaNo).padStart(4, '0')}`); boardTex.image = bc; boardTex.needsUpdate = true;
  homeBeans(); beanState.forEach((b) => (b.used = false));
  setStack(order.length);
  updateHud(); hideWin(); setCaller(null);
  sfx.shuffle();
  // deal
  for (let i = 0; i < 16; i++) {
    const cd = new Card3D(tabla[i]);
    cd.g.position.set(L.deck.x, stack.userData.top + 0.002, L.deck.z); cd.g.quaternion.copy(Q_DOWN);
    tabla3d.push(cd); cd.slot = i;
    const to = slotPos(i);
    moveCard(cd, to, 0.55, { lift: 0.12, delay: i * 0.05, q: Q_DOWN }).then((ok) => ok && cardTween(cd, 0.42, (k) => { cd.g.quaternion.slerpQuaternions(Q_DOWN, Q_UP, ease(k)); cd.g.position.y = to.y + Math.sin(k * Math.PI) * 0.05; }).then((done) => { if (done) { cd.g.position.copy(to); cd.g.quaternion.copy(Q_UP); sfx.flip(0.4); } }));
  }
  await new Promise((res) => setTimeout(res, 16 * 50 + 1100));
  if (my !== partidaSeq) return;
  // block mode: catch up the cards that were already called before you arrived
  if (already > 0) {
    for (let i = 0; i < already && game.pos < game.order.length; i++) {
      const idx = game.order[game.pos++]; game.called.add(idx); game.history.push({ idx, block: blockH != null ? blockH - already + 1 + i : null });
      const slot = game.tabla.indexOf(idx);
      if (slot >= 0) { game.marks.add(slot); const b = beanState.findIndex((x) => !x.used); if (b >= 0) landBean(b, slot, true); }
    }
    for (const h of game.history.slice(-8)) addToPile(h.idx, true);
    setStack(game.order.length - game.pos); updateHud();
    toast(`${t('joined')} ${already}`);
    checkReady();
  }
  if (st.mode === 'cantina') scheduleNext(1200);
}
function interval() { return { slow: 9000, normal: 6200, fast: 3600 }[st.speed] || 6200; }
let away = false;   // the site has hidden this room
function scheduleNext(ms) { clearTimeout(callTimer); if (st.mode === 'cantina' && started && !game.won && !paused && !away) callTimer = setTimeout(() => callNext(), ms); }
onPause((on) => { away = on; if (on) { clearTimeout(callTimer); sfx.on = false; voice.on = false; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } renderer.setAnimationLoop(null); } else { sfx.on = st.sound; voice.on = st.voice; last = performance.now(); renderer.setAnimationLoop(frame); scheduleNext(1500); drainCalls(); } });

async function callNext(blockH = null) {
  if (!game || busy || game.won) return;
  if (blockH == null && st.mode === 'cantina' && tipsBox.isOpen()) { scheduleNext(900); return; }   // wait while the tips are open
  if (game.pos >= game.order.length) { if (st.mode === 'cantina') { toast(t('ranout')); } return; }
  busy = true;
  const g = game;
  const idx = game.order[game.pos++];
  game.called.add(idx); game.history.push({ idx, block: blockH });
  setStack(game.order.length - game.pos);
  if (shown) { const old = shown; shown = null; sendToPile(old); }
  const cd = new Card3D(idx);
  cd.g.position.set(L.deck.x, stack.userData.top + 0.004, L.deck.z); cd.g.quaternion.copy(Q_DOWN);
  shown = cd;
  const pose = showPose();
  const qBack = pose.q.clone().multiply(Q_FLIP);
  sfx.flip();
  await moveCard(cd, pose.p, 0.62, { lift: 0.25, q: qBack, s: pose.s * 0.92 });
  if (game !== g) return;
  sfx.flip(0.8);
  await cardTween(cd, 0.46, (k) => { const e = ease(k); cd.g.quaternion.slerpQuaternions(qBack, pose.q, e); cd.g.scale.setScalar(pose.s * (0.92 + 0.08 * e + Math.sin(k * Math.PI) * 0.05)); });
  if (game !== g) return;
  cd.faceMat.userData.glow.value = 0.9;
  sfx.chord([523.25, 659.25]);
  const c = deck[idx];
  setCaller(c, blockH);
  const slot = game.tabla.indexOf(idx);
  if (slot >= 0) { const tc = tabla3d[slot]; if (tc) pulse(tc); if (st.auto) setTimeout(() => { if (game === g) markSlot(slot); }, 900); }
  busy = false;
  const said = voice.say(S[st.lang].speech(c.n, cardTitle(c, st.lang)[0]), st.lang);
  if (st.mode === 'cantina') {
    const t0 = performance.now();
    await Promise.race([said, new Promise((r) => setTimeout(r, 15000))]);
    if (game !== g) return;
    const el = performance.now() - t0;
    scheduleNext(Math.max(900, interval() - el));
  }
}
function pulse(cd) { let n = 0; const u = cd.faceMat.userData.glow; tween(2.4, (k) => { u.value = (Math.sin(k * Math.PI * 6) * 0.5 + 0.5) * (1 - k) * 0.9; }); }
async function sendToPile(cd) {
  cd.faceMat.userData.glow.value = 0;
  const n = pile3d.length;
  const to = new THREE.Vector3(L.pile.x + (Math.random() - 0.5) * 0.03, 0.0012 + Math.min(n, 30) * 0.0016, L.pile.z + (Math.random() - 0.5) * 0.03);
  pile3d.push(cd);
  await moveCard(cd, to, 0.55, { lift: 0.08, q: Q_UP.clone().premultiply(yaw((Math.random() - 0.5) * 0.5)), s: 1 });
  sfx.flip(0.35);
  while (pile3d.length > 12) pile3d.shift().dispose();
}
function addToPile(idx, instant) {
  const cd = new Card3D(idx); const n = pile3d.length;
  cd.g.position.set(L.pile.x + (Math.random() - 0.5) * 0.03, 0.0012 + n * 0.0016, L.pile.z + (Math.random() - 0.5) * 0.03);
  cd.g.quaternion.copy(Q_UP.clone().premultiply(yaw((Math.random() - 0.5) * 0.5)));
  pile3d.push(cd); while (pile3d.length > 12) pile3d.shift().dispose();
}

function landBean(i, slot, instant) {
  const b = beanState[i]; b.used = true; b.slot = slot;
  const to = slotPos(slot).add(new THREE.Vector3((Math.random() - 0.5) * 0.04, CARD_T + 0.011, -0.012 + (Math.random() - 0.5) * 0.04));
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6.28, 0));
  if (instant) { b.pos.copy(to); b.q.copy(q1); setBean(i); return Promise.resolve(); }
  const p0 = b.pos.clone(), q0 = b.q.clone();
  return tween(0.62, (k) => {
    const e = k; b.pos.lerpVectors(p0, to, e); b.pos.y += Math.sin(e * Math.PI) * 0.22 + (k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.01 : 0);
    b.q.slerpQuaternions(q0, q1, Math.min(1, k * 1.4)); setBean(i);
  }).then(() => sfx.tok());
}
function markSlot(slot) {
  if (!game || game.marks.has(slot)) return;
  const idx = game.tabla[slot];
  if (!game.called.has(idx)) { const cd = tabla3d[slot]; if (cd !== inspected) shake(cd); toast(t(TOUCH ? 'notyetTouch' : 'notyet')); return; }
  game.marks.add(slot);
  const i = beanState.findIndex((b) => !b.used);
  if (i >= 0) landBean(i, slot).then(checkReady);
}
function shake(cd) { if (!cd || cd.shaking) return; cd.shaking = true; const p = cd.g.position.clone(); tween(0.35, (k) => { cd.g.position.x = p.x + Math.sin(k * Math.PI * 6) * 0.006 * (1 - k); }).then(() => { cd.shaking = false; }); }
function winningLines() { return PATTERNS[st.pattern].filter((ln) => ln.every((s) => game.marks.has(s))); }
function checkReady() { const ok = game && !game.won && winningLines().length > 0; $('#lot').classList.toggle('ready', ok && st.help); return ok; }
async function claim() {
  if (!game || game.won) return;
  const lines = winningLines();
  if (!lines.length) { $('#lot').classList.add('no'); setTimeout(() => $('#lot').classList.remove('no'), 600); toast(t('almost')); return; }
  game.won = true; clearTimeout(callTimer); $('#lot').classList.remove('ready');
  const slots = [...new Set(lines.flat())];
  sfx.chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.09, 0.32); setTimeout(() => sfx.chord([587.33, 739.99, 880, 1174.66], 0.08, 0.26), 700);
  for (const [n, s] of slots.entries()) {
    const cd = tabla3d[s]; const p = cd.g.position.clone(); const q0 = cd.g.quaternion.clone();
    tween(1.6, (k) => { const e = Math.sin(k * Math.PI); cd.g.position.y = p.y + e * 0.08; cd.g.quaternion.copy(q0).multiply(yaw(0)); cd.faceMat.userData.glow.value = e * 0.9; }, n * 90);
  }
  confetti();
  voice.say('¡Lotería!', 'es');
  showWin();
}

// pixel confetti in the five layer colours
const CONF = 420;
const confGeo = new THREE.PlaneGeometry(0.012, 0.012);
const confMat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.6, emissive: 0x222222 });
const conf = new THREE.InstancedMesh(confGeo, confMat, CONF); conf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
{ const c = new THREE.Color(); for (let i = 0; i < CONF; i++) { c.set(flagCols[i % 5]); conf.setColorAt(i, c); } }
const confS = Array.from({ length: CONF }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
let confT = -1;
function confetti() {
  conf.visible = true; confT = 0;
  for (const s of confS) { s.p.set((Math.random() - 0.5) * 1.6, 1.0 + Math.random() * 0.4, L.board.z - 0.3 + (Math.random() - 0.5) * 1.2); s.v.set((Math.random() - 0.5) * 0.3, -Math.random() * 0.2, (Math.random() - 0.5) * 0.2); s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.w.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); }
}
function stepConfetti(dt) {
  if (confT < 0) return; confT += dt;
  const q = new THREE.Quaternion();
  for (let i = 0; i < CONF; i++) {
    const s = confS[i];
    if (s.p.y > 0.003) { s.v.y -= 0.9 * dt; s.v.multiplyScalar(0.985); s.p.addScaledVector(s.v, dt); s.p.x += Math.sin(confT * 3 + i) * 0.002; s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt; }
    else { s.p.y = 0.003; s.r.x = -Math.PI / 2; s.r.y = 0; }
    q.setFromEuler(s.r); _m.compose(s.p, q, _one); conf.setMatrixAt(i, _m);
  }
  conf.instanceMatrix.needsUpdate = true;
  if (confT > 9) { conf.visible = false; confT = -1; }
}

// ------------------------------------------------------------ block mode
const feed = new BlockFeed({
  anchor: DK.anchor, simEvery: 26000,
  onStatus: (s) => { blockStatus = s; updateChip(); setModeNote(); $('#nextblock').hidden = !(s === 'sim' && st.mode === 'bloque' && started); },
  onBlock: async (b) => {
    lastBlock = b; updateChip(); flashChip();
    if (b.live && b.hash) feed.details(b.hash).then((d) => { if (d) { lastDetails = d; updateChip(); } });
    if (st.mode !== 'bloque' || !started) return;
    if (b.first || !game || game.blockP == null) return setupBlockPartida(b);
    const P = Math.floor(b.height / 54);
    if (P !== game.blockP || rollover) { if (paused) { rollover = b; return; } rollover = null; return setupBlockPartida(b); }
    blockQ.push(b.height); drainCalls();
  },
});
let blockStatus = 'off', lastBlock = null, lastDetails = null, rollover = null;   // rollover: a block that starts the next partida, held while you look at a proof
const blockQ = []; let draining = false;
async function drainCalls() {
  if (draining) return; draining = true;
  try { while (blockQ.length && st.mode === 'bloque' && game && !game.won && !paused && !away && started) { await callNext(blockQ.shift()); } } finally { draining = false; }
}
async function setupBlockPartida(b) {
  const P = Math.floor(b.height / 54), H0 = P * 54;
  const h0hash = (await feed.hashAt(H0)) || feed.fakeHash(H0);
  const already = b.height - H0 + 1;
  await newPartida({ seed: 'bloque-' + H0 + '-' + h0hash, already: Math.min(already, 53), blockH: b.height });
  game.blockP = P;
}
function updateChip() {
  const chip = $('#chip'); if (!chip) return;
  const lab = chip.querySelector('b'), sm = chip.querySelector('small');
  chip.dataset.s = blockStatus; chip.hidden = !lastBlock && blockStatus !== 'connecting';
  if (!lastBlock) { lab.textContent = blockStatus === 'connecting' ? t('conn') : '—'; sm.textContent = ''; return; }
  chipLabel(lab, t('live'), fmt(lastBlock.height));
  sm.textContent = blockStatus === 'sim' ? t('sim') : '';
  chip.title = lastDetails && lastDetails.height === lastBlock.height ? [lastDetails.pool, lastDetails.txs ? fmt(lastDetails.txs) + ' tx' : ''].filter(Boolean).join(' · ') : '';
}
function chipLabel(el, word, num) { const s = document.createElement('span'); s.className = 'cw'; s.textContent = word; el.replaceChildren(s, ' ' + num); }
function flashChip() { const c = $('#chip'); if (!c) return; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
function setModeNote() { const n = $('#modeNote'); if (n) n.textContent = st.mode === 'bloque' ? (blockStatus === 'sim' ? t('simNote') : t('blockNote')) : ''; }

// ------------------------------------------------------------ UI
const sfx = new Sfx(), voice = new Voice();
function callFacts(c) {
  const b = [];
  if (c.kind === 'x') b.push(c.chain);
  if (c.block) b.push(t('block') + ' ' + fmt(c.block));
  if (c.date) b.push(dateEs(c.date, st.lang));
  if (c.w && c.h) b.push(`${fmt(c.w)} × ${fmt(c.h)} px`);
  if (c.outs) b.push(`${fmt(c.outs)} ${t('unit')}`); else if (c.bytes) b.push(`${fmt(c.bytes)} bytes`);
  const eds = c.sup || c.edMax || c.eds; if (eds) b.push(`${fmt(eds)} ${c.kind === 'cp' ? t(eds === 1 ? 'unit1' : 'units') : t(eds === 1 ? 'ed1' : 'eds')}`);
  return b.join(' · ');
}
function setCaller(c, blockH) {
  const box = $('#caller');
  if (!c) { box.classList.remove('on'); return; }
  const [name, sub] = cardTitle(c, st.lang);
  $('#cnum').textContent = `N.º ${c.n} · ${idLine(c, st.lang)}`;
  $('#cname').textContent = name; $('#csub').textContent = sub;
  $('#cfacts').textContent = callFacts(c);
  $('#crec').textContent = c.rec && c.rec.length ? '★ ' + recText(c.rec[0], st.lang) : '';
  const pool = lastDetails && lastDetails.height === blockH && lastDetails.pool ? ' · ' + lastDetails.pool : '';
  $('#cblock').textContent = blockH != null ? `${t('inblock')} ${fmt(blockH)}${blockStatus === 'sim' ? ' · ' + t('sim') : pool}` : '';
  $('#say').textContent = `N.º ${c.n}. ${name}. ${callFacts(c)}`;
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
  updateHud();
}
function updateHud() { if (!game) return; $('#count').textContent = `${game.called.size} / ${game.order.length} ${t('called')}`; }
function toast(msg) { shellToast(msg); }
function showWin() { $('#win').classList.add('on'); $('#win h2').textContent = t('win'); $('#again').textContent = t('again'); $('#winblock').textContent = lastBlock ? t('wonAt') + fmt(lastBlock.height) + (blockStatus === 'sim' ? ' · ' + t('sim') : '') : ''; setTimeout(() => $('#again').focus(), 400); }
function hideWin() { $('#win').classList.remove('on'); }
function applyLang() {
  document.documentElement.lang = st.lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('#hint').textContent = t('hint'); $('#dnote').textContent = t('dnote');
  setModeNote(); updateChip(); updateHud(); applyIntro();
  if (deckBuilt) buildDeckView();
}
function syncControls() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode));
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(b.dataset.speed === st.speed));
  for (const b of document.querySelectorAll('[data-pat]')) b.setAttribute('aria-pressed', String(b.dataset.pat === st.pattern));
  $('#voice').setAttribute('aria-pressed', String(st.voice)); $('#auto').setAttribute('aria-pressed', String(st.auto));
  $('#full').setAttribute('aria-pressed', String(st.full && st.mode === 'cantina')); $('#full').disabled = st.mode === 'bloque';
  $('#speedbox').hidden = st.mode !== 'cantina';
  $('#voice').hidden = !voice.available();
  applyLang();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode && b.dataset.mode !== st.mode) { st.mode = b.dataset.mode; save(); syncControls(); switchMode(); }
  if (b.dataset.speed) { st.speed = b.dataset.speed; save(); syncControls(); scheduleNext(800); }
  if (b.dataset.pat) { st.pattern = b.dataset.pat; save(); syncControls(); checkReady(); }
});
function setOpts(on) { $('#bl').classList.toggle('open', on); $('#optT').setAttribute('aria-expanded', String(on)); }
$('#optT').onclick = () => setOpts(!$('#bl').classList.contains('open'));
let swallowT = -1e9;   // a tap on the table while Opciones is open only closes Opciones
canvas.addEventListener('pointerdown', () => { if ($('#bl').classList.contains('open')) { setOpts(false); swallowT = performance.now(); } }, true);
const swallowed = () => performance.now() - swallowT < 700;
$('#voice').onclick = () => { st.voice = !st.voice; voice.on = st.voice; if (!st.voice) voice.stop(); save(); syncControls(); };
$('#auto').onclick = () => { st.auto = !st.auto; save(); syncControls(); };
$('#full').onclick = () => { st.full = !st.full; save(); syncControls(); if (st.mode === 'cantina') newPartida(); };
$('#lot').onclick = () => claim();
$('#newt').onclick = () => { if (st.mode === 'bloque' && lastBlock) setupBlockPartida(lastBlock); else newPartida(); };
$('#again').onclick = () => { hideWin(); if (st.mode === 'bloque' && lastBlock) setupBlockPartida(lastBlock); else newPartida(); };
$('#photo').onclick = () => document.body.classList.toggle('photo');
$('#deckbtn').onclick = () => openDeck();
$('#nextblock').onclick = () => feed.next();
async function switchMode() {
  clearTimeout(callTimer);
  if (st.mode === 'bloque') { $('#nextblock').hidden = blockStatus !== 'sim'; if (lastBlock) setupBlockPartida(lastBlock); }
  else { $('#nextblock').hidden = true; newPartida(); }
  applyLang();
}
$('#go').onclick = async () => {
  sfx.on = st.sound; if (st.sound) sfx.unlock(); voice.on = st.voice;
  $('#intro').classList.add('gone'); started = true;
  if (st.mode === 'bloque') { $('#nextblock').hidden = blockStatus !== 'sim'; if (lastBlock) await setupBlockPartida(lastBlock); } else await newPartida();
  setTimeout(() => tipsBox.maybe(), 400);
};
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ' && started) { e.preventDefault(); claim(); }
  else if (e.key === 'u' || e.key === 'U') document.body.classList.toggle('photo');
  else if (e.key === 'Escape') {
    if (tipsBox.isOpen()) tipsBox.close(); else if ($('#bl').classList.contains('open')) setOpts(false); else if (panelOpen()) closePanel(); else if ($('#deckview').classList.contains('on')) closeDeck();
    else if (document.body.classList.contains('photo')) document.body.classList.remove('photo'); else toSite('close');
  }
  else if (e.key.startsWith('Arrow') && started && game) { e.preventDefault(); kbMove({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]); }
  else if (e.key === 'Enter' && started && kb >= 0) markSlot(kb);
  else if ((e.key === 'i' || e.key === 'I') && started && kb >= 0 && tabla3d[kb]) inspect(tabla3d[kb]);
  else if ((e.key === 'n' || e.key === 'N') && started) $('#newt').click();
  else if ((e.key === 'b' || e.key === 'B') && started) openDeck();
});

// pointer: hover glow, click = bean, double click = inspect
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let hover = null;
function pick(ev) {
  const r = canvas.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const objs = [...tabla3d, ...pile3d.slice(-1), shown].filter(Boolean).flatMap((c) => [c.front, c.back]);
  const hit = ray.intersectObjects(objs, false)[0];
  return hit ? hit.object.userData.card : null;
}
canvas.addEventListener('pointermove', (e) => { if (!started) return; const c = pick(e); if (c !== hover) { if (hover && hover.slot != null && hover !== inspected) hover.faceMat.userData.glow.value = 0; hover = c; if (c && c.slot != null && !game.marks.has(c.slot)) c.faceMat.userData.glow.value = 0.25; canvas.style.cursor = c ? 'pointer' : 'default'; } });
let clickT = null;
const TOUCH = matchMedia('(pointer: coarse)').matches;
let pressT = null, pressed = false, pressAt = null;
canvas.addEventListener('pointerdown', (e) => {   // touch: press and hold a card to see its proof
  if (!started || e.pointerType !== 'touch' || swallowed()) return;
  pressed = false; pressAt = [e.clientX, e.clientY]; clearTimeout(pressT);
  pressT = setTimeout(() => { const c = pick(e); if (c && c !== inspected) { pressed = true; clearTimeout(clickT); inspect(c); } }, 480);
});
canvas.addEventListener('pointermove', (e) => { if (pressAt && Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) > 12) { clearTimeout(pressT); pressAt = null; } });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { clearTimeout(pressT); pressAt = null; });
canvas.addEventListener('contextmenu', (e) => { if (started && TOUCH) e.preventDefault(); });
canvas.addEventListener('click', (e) => {
  if (!started || swallowed()) return;
  if (pressed) { pressed = false; return; }   // the long press already opened the proof
  const c = pick(e);
  clearTimeout(clickT);
  if (inspected && (!c || c === inspected)) { clickT = setTimeout(() => closeInspect(), 230); return; }   // a click on the open card or the table closes it
  if (!c) return;
  clickT = setTimeout(() => { if (c.slot != null) markSlot(c.slot); else inspect(c); }, 230);
});
canvas.addEventListener('dblclick', (e) => { if (!started || swallowed()) return; clearTimeout(clickT); const c = pick(e); if (c && c !== inspected) inspect(c); });

// inspect: the card lifts and turns over to show its proof
let inspected = null, inspectRestore = null;
function homeOf(cd) {
  if (cd.slot != null && tabla3d[cd.slot] === cd) return { p: slotPos(cd.slot), q: Q_UP.clone(), s: 1 };
  if (cd === shown) { const ps = showPose(); return { p: ps.p, q: ps.q, s: ps.s }; }
  return cd.target ? { p: cd.target.p.clone(), q: cd.target.q.clone(), s: cd.target.s } : { p: cd.g.position.clone(), q: cd.g.quaternion.clone(), s: cd.g.scale.x };
}
function inspectPose() {   // in front of the camera, centred in the part of the screen the proof panel leaves free
  camera.updateMatrixWorld();
  const D = 0.62, vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const side = innerWidth > 760 ? Math.min(520, innerWidth) : 0, sheet = innerWidth > 760 ? 0 : Math.min(innerHeight * 0.78, 720);
  const visW = innerWidth - side, visH = innerHeight - sheet - 60;
  const hp = Math.max(120, Math.min(0.8 * visH, 0.8 * visW * (CARD_H / CARD_W), 0.62 * innerHeight));
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(visW / innerWidth - 1, 1 - (60 + visH / 2) / innerHeight * 2), camera);
  return { p: r.ray.origin.clone().addScaledVector(r.ray.direction, D), q: camera.quaternion.clone().multiply(Q_FLIP), s: (2 * Math.tan(vf) * D * (hp / innerHeight)) / CARD_H };
}
function sendHome() {   // the open card goes back to its place, then shows its back again
  const cd = inspected, r = inspectRestore; inspected = null; inspectRestore = null;
  if (!cd || !r) return;
  moveCard(cd, r.p, 0.45, { lift: 0.08, q: r.q, s: r.s }).then((ok) => { if (ok && inspected !== cd) cd.proof(false); });
}
async function inspect(cd) {
  if (!cd || !cd.g || !cd.g.parent || inspected === cd) return;
  if (inspected) sendHome();
  const c = cd.c || deck[cd.idx];
  inspected = cd; inspectRestore = homeOf(cd);
  fillPanel(c);
  if (cd.g) {
    cd.proof(true);
    paused = true; clearTimeout(callTimer);
    const ip = inspectPose();
    if (cd.slot != null) cd.faceMat.userData.glow.value = 0;
    await moveCard(cd, ip.p, 0.5, { lift: 0.1, q: ip.q, s: ip.s });
  }
}
function closeInspect() { if (panelOpen()) closePanel(); else afterPanelClose(); }
let panelCard = null;
function afterPanelClose() {
  panelCard = null;
  sendHome();
  if (paused && !$('#deckview').classList.contains('on')) resume();
}
function fillPanel(c) {
  const live = siteLive(), tip = (live && live.tip) || (lastBlock && blockStatus === 'live' ? lastBlock.height : null);
  const [name, sub] = cardTitle(c, st.lang), suit = SUIT[c.suit];
  const tags = `<span class="tag l-${layerOf(c)}">${esc(st.lang === 'es' ? suit.es : suit.en)}</span>` + (c.ser ? `<span class="tag">${esc(c.ser)}</span>` : '');
  const recs = (c.rec || []).map((r) => esc(recText(r, st.lang))).join(' · ');
  const note = noteOf(c, st.lang);
  const html = `<div class="dmedia" id="pface"></div><p class="kick">N.º ${c.n} · ${esc(idLine(c, st.lang))}</p><h2>${esc(name)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="tags">${tags}</div>`
    + (recs ? `<p class="rec"><b>★</b> ${recs}</p>` : '') + dispHtml(c, st.lang, live && live.disp) + factsHtml(proofRows(c, st.lang, tip))
    + (note ? `<p class="note">${esc(note)}</p>` : '') + `<div class="acts"><button class="pbtn primary" id="pWork">${esc(t('toWork'))}</button></div>`;
  const el = openPanel(html, { onClose: afterPanelClose, kind: t('proofOf'), lang: st.lang });
  const face = drawFace(c, imgs[c.n - 1] || new Image(), 300, 420, st.lang); face.style.width = '210px'; face.style.height = 'auto';
  el.querySelector('#pface').appendChild(face);
  el.querySelector('#pWork').onclick = () => toSite('work', { k: c.k });
  panelCard = c;
}
function relabelAll() {
  for (const cd of [...tabla3d, ...pile3d, shown]) if (cd) cd.relabel();
  if (shown && $('#caller').classList.contains('on')) { const h = game && game.history.length ? game.history[game.history.length - 1].block : null; setCaller(shown.c, h); }
  if (panelCard) fillPanel(panelCard);
}
let kb = -1;
function kbMove(d) {
  if (!game || !d) return;
  if (kb < 0) kb = 0; else { const x = kb % 4, y = (kb / 4) | 0; kb = Math.max(0, Math.min(3, y + d[1])) * 4 + Math.max(0, Math.min(3, x + d[0])); }
  tabla3d.forEach((cd, i) => { if (cd && !game.marks.has(i)) cd.faceMat.userData.glow.value = i === kb ? 0.45 : 0; });
  const idx = game.tabla[kb]; if (idx == null) return;
  $('#say').textContent = `${kb + 1}: ${cardTitle(deck[idx], st.lang)[0]}${game.called.has(idx) ? t('called1') : ''}`;
}
function applyIntro() {
  $('#iEye').textContent = t('eye'); $('#iLede').textContent = t('lede'); $('#iHow').textContent = t('how'); $('#iCredit').textContent = t('credit');
  const q = DK && DK.lotNote && DK.lotNote[st.lang], bq = $('#iQuote');
  if (q) { const m = q.match(/^(“[^”]+”)\s*(.*)$/); bq.hidden = false; bq.querySelector('p').textContent = m ? m[1] : q; bq.querySelector('footer').textContent = (m && m[2]) || 'Lu Ambriz'; }
  if (!started && typeof deck !== 'undefined' && loaded >= deck.length && $('#go').disabled === false) $('#go').textContent = t('start');
}

// the deck view
let deckBuilt = false, deckFilter = 'all';
function buildDeckView() {
  deckBuilt = true;
  const chips = [['all', t('all'), deck.length], ...Object.entries(SUIT).map(([k, s]) => [k, st.lang === 'es' ? s.es : s.en, deck.filter((c) => c.suit === k).length])];
  $('#dfilters').innerHTML = chips.map(([k, l, n]) => `<button data-f="${k}" aria-pressed="${k === deckFilter}" style="--suit:${k === 'all' ? '#EAEEF7' : SUIT[k].c}">${esc(l)} <span>${n}</span></button>`).join('');
  const grid = $('#dgrid'); grid.replaceChildren();
  for (const c of deck) {
    if (deckFilter !== 'all' && c.suit !== deckFilter) continue;
    const b = document.createElement('button'); b.className = 'dcard'; b.setAttribute('aria-label', `N.º ${c.n} ${cardTitle(c, st.lang)[0]}`);
    b.appendChild(drawFace(c, imgs[c.n - 1] || new Image(), 192, 269, st.lang));
    if (game && game.called.has(c.n - 1)) b.classList.add('called');
    b.onclick = () => { if (inspected) sendHome(); fillPanel(c); };
    grid.appendChild(b);
  }
}
$('#dfilters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; deckFilter = b.dataset.f; buildDeckView(); });
function openDeck() { buildDeckView(); $('#deckview').classList.add('on'); paused = true; clearTimeout(callTimer); }
function closeDeck() { if (!$('#deckview').classList.contains('on')) return; $('#deckview').classList.remove('on'); if (!inspected && !panelOpen()) resume(); }
function resume() {
  paused = false;
  if (rollover && st.mode === 'bloque' && started) { const b = rollover; rollover = null; setupBlockPartida(b); return; }
  scheduleNext(1500); drainCalls();
}
$('#dclose').onclick = closeDeck;

// ------------------------------------------------------------ frame loop
let last = performance.now();
quality = qualityGuard(renderer);
const dbg = debugPanel(renderer, () => ({ cards: deck.length, mode: st.mode, called: game ? game.called.size + ' / ' + game.order.length : '-', backend: FORCE_WEBGL ? 'WebGL 2 (forced)' : 'WebGPU first' }));
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; if (now < tw.t0) continue;
    const k = Math.min(1, (now - tw.t0) / (tw.dur * 1000)); tw.fn(k);
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  stepConfetti(dt);
  if (!STILL && L.camPos) {
    const s = now / 1000;
    camera.position.set(L.camPos.x + Math.sin(s * 0.23) * 0.02 + mouse.x * 0.05, L.camPos.y + Math.sin(s * 0.31) * 0.012, L.camPos.z + mouse.y * 0.03);
    camera.lookAt(L.target);
  }
  spot.intensity = 13 + Math.sin(now / 1000 * 7.3) * 0.18 + Math.sin(now / 1000 * 2.1) * 0.25;
  if (started) quality(now);
  post.render();
  dbg();
}
const mouse = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); });
addEventListener('resize', () => {
  renderer.setPixelRatio(prNow());
  const pile0 = L.pile ? L.pile.clone() : null;
  layout();
  if (!game) return;
  const snap = (cd, p, q, s) => { cd.anim = (cd.anim || 0) + 1; cd.g.position.copy(p); cd.g.quaternion.copy(q); cd.g.scale.setScalar(s); cd.target = { p: p.clone(), q: q.clone(), s }; };
  tabla3d.forEach((cd, i) => { if (cd && cd !== inspected) snap(cd, slotPos(i), Q_UP, 1); });
  if (pile0) { const d = L.pile.clone().sub(pile0); pile3d.forEach((cd) => { if (cd !== inspected) { cd.g.position.add(d); if (cd.target) cd.target.p.add(d); } }); }
  if (shown && shown !== inspected) { const ps = showPose(); snap(shown, ps.p, ps.q, ps.s); }
  if (inspected) { const ip = inspectPose(); snap(inspected, ip.p, ip.q, ip.s); inspectRestore = homeOf(inspected); }
});

layout();
homeBeans();
setStack(54);
const tipsBox = makeTips('loteria', () => S[st.lang].tips, () => st.lang);
const topbar = mountBar({
  title: 'Lotería de bloques', lang: st.lang,
  extra: '<span class="pchip live" id="chip" role="status" aria-live="polite" hidden><i></i><b>—</b><small></small></span>',
  onLang: (l) => { st.lang = l; document.documentElement.lang = l; syncControls(); relabelAll(); },
  onSound: (on) => { st.sound = on; sfx.on = on; if (on) sfx.unlock(); },
  onMotion: (still) => { STILL = still; },
  onHelp: () => tipsBox.open(),
});
topbar.el.addEventListener('render', updateChip);
syncControls();
feed.start();
renderer.setAnimationLoop(frame);
document.body.classList.add('ready');
$('#go').disabled = false; $('#go').textContent = t('start');
window.__lu = { lang: () => st.lang, deck, project: (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, beans: () => beanState, beanMesh: beans, game: () => game, callNext, claim, newPartida, markSlot, inspect, closeInspect, tabla: () => tabla3d, pile: () => pile3d, shownCard: () => shown, slotPos, Q_UP, state: () => ({ inspected: inspected ? inspected.idx : null, paused, busy, away, blockQ: blockQ.length, rollover: rollover ? rollover.height : null, panel: panelOpen(), mode: st.mode, started }), proofOn: (cd) => cd.back.material !== backMat, boardOnScreen, feed: () => feed, stop: () => renderer.setAnimationLoop(null), frame: () => frame(performance.now()) };
