import * as THREE from 'three/webgpu';
import { texture, uv, uniform, vec2, vec3, vec4, float, uint, mix, cos, sin, dot, sqrt, max as tmax, min as tmin, select as choose, floatBitsToUint, normalView, positionView, positionLocal, time, instancedBufferAttribute, instanceIndex, mx_noise_float, pass, screenUV, clamp, smoothstep } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { installDiag, FORCE_WEBGL, startRenderer, qualityGuard, fitPixelRatio, debugPanel, COARSE, QP, hashStr, rng, shuffle, saveImage, grabFrame, BlockFeed, Sfx, Voice, fmt, esc, dateEs } from '../shared/common.js';
import { mountBar, onPause, tips as makeTips, openPanel, closePanel, panelOpen, toast as shellToast, getLang, soundOn, motionOff, toSite, siteLive, idLine, proofRows, factsHtml, dispHtml, noteOf, recText, layerOf, store } from '../shared/shell.js';
import { CW, CH, SUIT, drawFace, drawFoilMask, drawBack, drawProof, drawBoard, drawWood, drawPicado, drawMini, drawTablaPicture, cardTitle } from './cardart.js';

const diag = installDiag();
const $ = (s) => document.querySelector(s);
const LITE = /[?&#]lite\b/.test(location.href);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D2R = Math.PI / 180;
const EXHIBIT = QP.has('demo');   // ?demo: for a screen in a show; the game plays by itself, over and over

// ------------------------------------------------------------ strings (N is filled with the real number of cards)
let N = '';
const ORD = { es: (n) => `${n}.${n === 1 || n === 3 ? 'er' : 'º'} lugar`, en: (n) => `${n}${['th', 'st', 'nd', 'rd'][n] || 'th'} place` };
const S = {
  es: { start: 'Empezar', cantina: 'Cantina', bloque: 'Bloques', slow: 'Lento', normal: 'Normal', fast: 'Rápido', voice: 'Voz del cantor', auto: 'Frijol solo',
    linea: 'Línea', esquinas: 'Esquinas', centro: 'Centro', llena: 'Llena', newt: 'Nueva tabla', opts: 'Opciones', deck: 'La baraja', photo: 'Quitar botones', saveScene: 'Guardar foto', lot: '¡Lotería!', nextblock: '+1 bloque (simulado)',
    lMode: 'Quién canta', lPat: 'Figura', lSpeed: 'Velocidad', lRiv: 'Nodos rivales', lMore: 'Ayudas y baraja',
    notyet: 'Esa carta no ha salido. Doble clic para ver su prueba.', notyetTouch: 'Esa carta no ha salido. Mantén el dedo encima para ver su prueba.', almost: '¡Todavía no!', win: '¡LOTERÍA!', again: 'Otra partida', called: 'cantadas',
    live: 'Bloque', sim: 'simulado', conn: 'Conectando',
    blockNote: 'Cada bloque nuevo de Bitcoin canta la siguiente carta, en un orden sacado del hash de un bloque: quien juegue ahora ve la misma partida y los mismos rivales. Tu tabla se guarda en este navegador: puedes volver más tarde.',
    simNote: 'Sin conexión a la red: los bloques son una simulación, marcada como tal.',
    full: () => `Baraja completa (${N})`, close: 'Cerrar', all: 'Todas', mine: 'En tu álbum', missing: 'Te faltan',
    hint: 'Clic en tu tabla para poner un frijol. Doble clic en una carta para ver su prueba. Teclado: flechas, Enter, I para la prueba y espacio para ¡Lotería!', hintTouch: 'Toca tu tabla para poner un frijol. Mantén el dedo sobre una carta para ver su prueba.',
    inblock: 'Cantada en el bloque', joined: (n) => `Llegaste a media partida: ya se cantaron ${n}. Sus frijoles ya están en tu tabla.`, kept: (n) => `Tu tabla de esta partida te esperaba. Van ${n} cartas cantadas.`, newBlockGame: (h) => `Partida nueva desde el bloque ${h}`, ranout: 'Se acabó la baraja', proofOf: 'La prueba', toWork: 'Ver en Work →',
    lede: () => `Todo su catálogo en una baraja: ${N} cartas, cada obra una vez, con su prueba on-chain al reverso.`,
    how: 'En Cantina, el cantor canta una carta cada pocos segundos. En Bloques, cada bloque nuevo de Bitcoin canta la siguiente. Pon frijoles en tu tabla y grita ¡Lotería! antes que los nodos rivales. Sin apuestas.',
    eye: 'Juega · Lu Ambriz', credit: 'Títulos, números, notas y citas: el catálogo de luambriz.ar.io. Los récords se calculan con esos mismos datos. Los nodos rivales los juega la computadora.',
    meter: (a, b) => `Barajando ${a} de ${b} cartas…`, ready: (n) => `${n} cartas listas`, unit: 'salidas', eds: 'ediciones', ed1: 'edición', units: 'unidades', unit1: 'unidad', block: 'bloque',
    dnote: 'Cada imagen aparece una vez: las copias de sus stamps inscritas en Ordinals y las cartas de Base que repiten las de Ethereum no se repiten en la baraja.',
    called1: ', ya cantada', speech: (n, name, q) => `Número ${n}. ${name}. ${q}`,
    node: 'Nodo', togo: () => (L.tall || L.short ? '¡a 1!' : 'falta 1'), calling: () => (L.tall || L.short ? '¡sí!' : 'va a cantar'), placeS: (n) => (L.tall || L.short ? n + '.º' : ORD.es(n)), onCard: (n) => `carta ${n}`, rivalWon: (n) => `El Nodo ${n} cantó ¡Lotería!`, rivalSub: (p, next) => `${ORD.es(p)}. Sigue: el ${ORD.es(next)} todavía es tuyo.`, rivalNear: (n) => `Al Nodo ${n} le falta 1`,
    near: (s) => `Te falta 1: ${s}`, nearN: (n) => `Te falta 1 en ${n} lugares`, ready1: '¡Ya la tienes! Canta ¡Lotería!', have: '¡La tienes! Pon un frijol', haveOn: 'En tu tabla ✓', before: 'Cantadas antes',
    saveT: 'Guardar mi tabla', shareT: 'Compartir mi tabla', saved: 'Imagen guardada', saveErr: 'No se pudo guardar la imagen', place: ORD.es, wonAt: (n) => (n === 1 ? 'con 1 carta cantada' : `con ${n} cartas cantadas`), keepOn: (p) => `Seguir: ${p}`, doneAll: 'Todas las figuras completas', seeTable: 'Ver la mesa',
    score: (w, p) => `${w} de ${p} ganadas`, best: (n) => `récord: ${n} cartas`, record: '¡Récord!', album: 'Álbum', albumNote: 'Cuando pones un frijol en una obra, entra a tu álbum. Se guarda solo en este navegador.', albumFull: '¡Álbum completo! Tienes todas las cartas.', albumEmpty: 'Tu álbum está vacío: pon tu primer frijol.', albumAll: 'No te falta ninguna.',
    lastBlock: (s) => `Último bloque hace ${s}`, nextCall: 'Siguiente carta', waiting: 'Esperando el siguiente bloque…',
    tips: () => [['Tu tabla', `Tienes 16 obras de Lu. Cuando el cantor cante una que está en tu tabla, ${COARSE ? 'tócala' : 'haz clic en ella'} para poner un frijol.`],
      ['Contra la red', 'Juegas contra nodos rivales. Cada uno tiene su tabla y pone sus frijoles solo. Si uno completa la figura primero, canta ¡Lotería!, y tú puedes seguir por el siguiente lugar.'],
      ['Cada carta es real', `${COARSE ? 'Mantén el dedo sobre cualquier carta' : 'Haz doble clic en cualquier carta'} para voltearla: al reverso está su prueba on-chain, con el bloque, los bytes y las salidas, y el enlace a la obra en Work.`],
      ['¡Lotería!', `Completa la figura elegida (línea, esquinas, centro o llena) y ${COARSE ? 'toca' : 'pulsa'} ¡Lotería!${COARSE ? '' : ' o la barra espaciadora'}.`]] },
  en: { start: 'Start', cantina: 'Cantina', bloque: 'Blocks', slow: 'Slow', normal: 'Normal', fast: 'Fast', voice: "Cantor's voice", auto: 'Auto beans',
    linea: 'Line', esquinas: 'Corners', centro: 'Center', llena: 'Full', newt: 'New tabla', opts: 'Options', deck: 'The deck', photo: 'Hide buttons', saveScene: 'Save photo', lot: '¡Lotería!', nextblock: '+1 block (simulated)',
    lMode: 'Who calls', lPat: 'Pattern', lSpeed: 'Speed', lRiv: 'Rival nodes', lMore: 'Help and deck',
    notyet: 'That card hasn’t been called. Double-click to see its proof.', notyetTouch: 'That card hasn’t been called. Press and hold it to see its proof.', almost: 'Not yet!', win: '¡LOTERÍA!', again: 'Play again', called: 'called',
    live: 'Block', sim: 'simulated', conn: 'Connecting',
    blockNote: 'Each new Bitcoin block calls the next card, in an order drawn from a block hash: everyone playing now sees the same game and the same rivals. Your tabla is kept in this browser, so you can come back later.',
    simNote: 'No network connection: blocks are a simulation, labeled as one.',
    full: () => `Full deck (${N})`, close: 'Close', all: 'All', mine: 'In your album', missing: 'Missing',
    hint: 'Click your tabla to place a bean. Double-click a card to see its proof. Keyboard: arrows, Enter, I for the proof and space for ¡Lotería!', hintTouch: 'Tap your tabla to place a bean. Press and hold a card to see its proof.',
    inblock: 'Called in block', joined: (n) => `You joined mid-game: ${n} cards were already called. Their beans are on your tabla.`, kept: (n) => `Your tabla for this game was waiting for you. ${n} cards called so far.`, newBlockGame: (h) => `New game from block ${h}`, ranout: 'The deck ran out', proofOf: 'The proof', toWork: 'View on Work →',
    lede: () => `Her whole catalog as one deck: ${N} cards, each work once, with its on-chain proof on the back.`,
    how: 'In Cantina, the cantor calls a card every few seconds. In Blocks, each new Bitcoin block calls the next one. Place beans on your tabla and shout ¡Lotería! before the rival nodes do. No bets.',
    eye: 'Play · Lu Ambriz', credit: 'Titles, numbers, notes and quotes: the luambriz.ar.io catalog. The records are worked out from the same data. The rival nodes are played by the computer.',
    meter: (a, b) => `Shuffling ${a} of ${b} cards…`, ready: (n) => `${n} cards ready`, unit: 'outputs', eds: 'editions', ed1: 'edition', units: 'units', unit1: 'unit', block: 'block',
    dnote: 'Each image appears once: Ordinals copies of her stamps, and Base cards that repeat Ethereum ones, are not repeated in the deck.',
    called1: ', called', speech: (n, name, q) => `Number ${n}. ${name}. ${q}`,
    node: 'Node', togo: () => (L.tall || L.short ? '1 left' : '1 to go'), calling: () => (L.tall || L.short ? 'yes!' : 'has it!'), placeS: (n) => (L.tall || L.short ? ORD.en(n).split(' ')[0] : ORD.en(n)), onCard: (n) => `card ${n}`, rivalWon: (n) => `Node ${n} called ¡Lotería!`, rivalSub: (p, next) => `${ORD.en(p)}. Keep going: ${ORD.en(next)} is still yours.`, rivalNear: (n) => `Node ${n} has 1 to go`,
    near: (s) => `1 to go: ${s}`, nearN: (n) => `1 to go in ${n} places`, ready1: 'You have it! Call ¡Lotería!', have: 'It’s on your tabla! Place a bean', haveOn: 'On your tabla ✓', before: 'Called before',
    saveT: 'Save my tabla', shareT: 'Share my tabla', saved: 'Image saved', saveErr: 'The image could not be saved', place: ORD.en, wonAt: (n) => (n === 1 ? 'with 1 card called' : `with ${n} cards called`), keepOn: (p) => `Keep going: ${p}`, doneAll: 'Every pattern complete', seeTable: 'See the table',
    score: (w, p) => `${w} of ${p} won`, best: (n) => `best: ${n} cards`, record: 'New best!', album: 'Album', albumNote: 'When you place a bean on a work, it joins your album. Kept only in this browser.', albumFull: 'Album complete! You have every card.', albumEmpty: 'Your album is empty: place your first bean.', albumAll: 'You’re not missing any.',
    lastBlock: (s) => `Last block ${s} ago`, nextCall: 'Next card', waiting: 'Waiting for the next block…',
    tips: () => [['Your tabla', `You have 16 of Lu’s works. When the cantor calls one that’s on your tabla, ${COARSE ? 'tap' : 'click'} it to place a bean.`],
      ['Against the network', 'You play against rival nodes. Each has its own tabla and places its own beans. If one completes the pattern first, it calls ¡Lotería!, and you can keep playing for the next place.'],
      ['Every card is real', `${COARSE ? 'Press and hold any card' : 'Double-click any card'} to turn it over: the back shows its on-chain proof (block, bytes, outputs) and a link to the work on Work.`],
      ['¡Lotería!', `Complete the chosen pattern (line, corners, center or full) and ${COARSE ? 'tap' : 'press'} ¡Lotería!${COARSE ? '' : ' or the space bar'}.`]] },
};
const st = { lang: getLang(), mode: 'cantina', speed: 'normal', voice: false, sound: soundOn(), auto: false, pattern: 'linea', full: false, rivals: 2 };
try { const o = JSON.parse(store.get('lu-loteria') || '{}'); for (const k of ['mode', 'speed', 'voice', 'auto', 'pattern', 'full', 'rivals']) if (k in o) st[k] = o[k]; } catch (e) { /* ignore */ }
if (/[?&]blo(cks|ques)\b/.test(location.search)) st.mode = 'bloque';
if (EXHIBIT) Object.assign(st, { mode: 'cantina', speed: 'normal', auto: true, pattern: 'linea', full: false, rivals: 3 });
const save = () => { if (EXHIBIT) return; const { lang, sound, ...rest } = st; store.set('lu-loteria', JSON.stringify(rest)); };
const t = (k, ...a) => { const v = S[st.lang][k] ?? S.es[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
document.documentElement.lang = st.lang;
let STILL = motionOff();
let started = false, paused = false;

// ------------------------------------------------------------ load deck + art
const DK = await (await fetch('./deck.json')).json();
const deck = DK.cards; N = String(deck.length);
let loaded = 0;
applyIntro();
const fontsReady = Promise.race([
  Promise.all(['34px Anton', '600 12px "Geist Mono"', '16px Geist', '500 15px Geist'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 3500)),
]);
const imgs = new Array(deck.length);
const bar = $('#bar i');
$('#meter').textContent = t('meter', 0, deck.length);
await Promise.all(deck.map((c, i) => new Promise((res) => {
  const im = new Image(); im.decoding = 'async';
  const tick = () => { loaded++; bar.style.width = (loaded / deck.length) * 100 + '%'; $('#meter').textContent = t('meter', loaded, deck.length); res(); };
  im.onload = () => { imgs[i] = im; tick(); };
  im.onerror = () => { diag('No cargó ' + c.art); imgs[i] = null; tick(); };
  im.src = c.art;
})));
await fontsReady;
$('#meter').textContent = t('ready', deck.length);
const no = (n) => (st.lang === 'es' ? 'N.º ' : 'No. ') + n;
const blank = new Image();
const face = (idx, w, h) => drawFace(deck[idx], imgs[idx] || blank, w, h, st.lang);

// ------------------------------------------------------------ renderer + scene
const canvas = $('#scene');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: QP.get('aa') !== '0', forceWebGL: FORCE_WEBGL });
const PR_MAX = +QP.get('pr') || (LITE ? 1 : 2), PX_BUDGET = (+QP.get('px') || 5) * 1e6;
const prNow = () => (+QP.get('pr') || Math.min(fitPixelRatio(PR_MAX, PX_BUDGET), quality ? quality.cap : Infinity));
let quality = null;
renderer.setPixelRatio(prNow());
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the works' own colors
renderer.shadowMap.enabled = true;
await startRenderer(renderer);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060c);
scene.fog = new THREE.Fog(0x05060c, 2.6, 5.4);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 20);
const eye = camera.clone();   // the camera at rest: everything placed "on screen" is measured from here
const ANISO = renderer.getMaxAnisotropy ? Math.min(8, renderer.getMaxAnisotropy()) : 4;

const post = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
const sc = scenePass.getTextureNode('output');
const vig = clamp(float(1.18).sub(screenUV.sub(0.5).length().mul(0.86)), 0, 1);
// One invalid pixel (NaN or infinite) would spread through the glow as black blocks: it is tested on its bits and left out.
const badBits = (x) => floatBitsToUint(x).bitAnd(uint(2139095040)).equal(uint(2139095040));
const okRGB = clamp(choose(badBits(sc.r).or(badBits(sc.g)).or(badBits(sc.b)), vec3(0, 0, 0), sc.rgb), 0, 48);
const sceneSafe = vec4(okRGB, 1);
post.outputNode = vec4(okRGB.add(bloom(sceneSafe, 0.26, 0.45, 2.4).rgb).mul(vig), 1);
// The room's tone curve deepens dark colors and rounds off bright ones. A work shown up close is prepared so that it comes out in its real colors.
const trueColor = (c) => {
  const P0 = clamp(tmax(c.r, tmax(c.g, c.b)), 0.0001, 0.93), p1 = choose(P0.lessThan(0.76), P0, float(0.0576).div(float(1).sub(P0)).add(0.52));
  const k = c.mul(p1.div(P0)), m = tmax(tmin(k.r, tmin(k.g, k.b)), 0);
  return k.add(choose(m.lessThan(0.04), sqrt(m.div(6.25)).sub(m), float(0.04))).div(tmax(vig, 0.4));
};

// lights
const KEY = 9.5, FILL = 0.95;
const spot = new THREE.SpotLight(0xffe0b8, KEY, 6, 0.86, 0.75, 1.3);
spot.position.set(0.14, 2.1, 0.25); spot.target.position.set(0, 0, 0.05);
spot.castShadow = true; spot.shadow.mapSize.set(LITE ? 512 : 2048, LITE ? 512 : 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.01; spot.shadow.radius = 3;
scene.add(spot, spot.target);
const hemi = new THREE.HemisphereLight(0x7f93d8, 0x2a1a12, FILL); scene.add(hemi);
const rim = new THREE.DirectionalLight(0xff8fb8, 0.26); rim.position.set(-1.5, 1.2, -2.2); scene.add(rim);
const fill = new THREE.PointLight(0x6aa8ff, 0.8, 4, 2); fill.position.set(1.4, 0.8, 1.2); scene.add(fill);
let dimNow = 0;   // 0: the table lit as usual · 1: only the winning cards stand out
function setDim(v) { dimNow = v; rim.intensity = 0.26 * (1 - v * 0.9); fill.intensity = 0.8 * (1 - v * 0.9); hemi.intensity = FILL * (1 - v * 0.93); uTable.value = 0.34 * (1 - v * 0.95); bulbDim.value = 1 - v * 0.5; }
const uTable = uniform(0.34);    // how much the cards on the table are lit by themselves, so the works stay readable
const bulbDim = uniform(1);

// table
const woodTex = new THREE.CanvasTexture(drawWood(LITE ? 256 : 1024));
woodTex.colorSpace = THREE.SRGBColorSpace; woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(2.2, 1.6); woodTex.anisotropy = ANISO;
const table = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.4), new THREE.MeshStandardNodeMaterial({ map: woodTex, roughness: 0.62, metalness: 0 }));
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
  const base = texture(map).rgb;
  const mask = texture(foilTex).r;
  const suit = uniform(new THREE.Color(hex));
  const glow = uniform(0), near = uniform(0);   // near 0: lying on the table · 1: held up, in the work's real colors
  const vd = positionView.normalize().negate();
  const fres = float(1).sub(clamp(dot(normalView, vd), 0, 1));
  const ph = fres.mul(5.5).add(uv().x.mul(4)).add(uv().y.mul(7)).add(time.mul(0.35));
  const irid = cos(vec3(0, 2.09, 4.19).add(ph)).mul(0.5).add(0.5);
  const foil = mix(suit, irid, 0.55);
  const self = mix(uTable, float(1), near);
  m.colorNode = mix(base, foil, mask.mul(0.9)).mul(float(1).sub(near.mul(0.94)));
  m.metalnessNode = mask.mul(0.55);
  m.roughnessNode = mix(float(0.6), float(0.24), mask);
  m.emissiveNode = mix(trueColor(base).mul(self), foil.mul(float(0.2).add(near.mul(0.75))), mask).add(base.mul(glow.mul(0.32))).add(vec3(1.0, 0.82, 0.5).mul(glow.mul(0.06)));
  m.userData.glow = glow; m.userData.near = near;
  return m;
}

class Card3D {
  constructor(idx) {
    this.idx = idx; this.c = deck[idx];
    this.tex = new THREE.CanvasTexture(face(idx, CW, CH));
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = ANISO;
    this.faceMat = makeFaceMat(this.tex, SUIT[this.c.suit].c); this.u = this.faceMat.userData;
    this.g = new THREE.Group();
    this.front = new THREE.Mesh(faceGeo, this.faceMat); this.front.position.z = CARD_T / 2 + 0.00004;
    this.back = new THREE.Mesh(faceGeo, backMat); this.back.rotation.y = Math.PI; this.back.position.z = -CARD_T / 2 - 0.00004;
    this.edge = new THREE.Mesh(edgeGeo, [hiddenMat, edgeMat]);
    for (const m of [this.front, this.back, this.edge]) { m.castShadow = true; m.receiveShadow = true; m.userData.card = this; }
    this.g.add(this.front, this.back, this.edge);
    scene.add(this.g);
  }
  held(on) { for (const m of [this.front, this.back, this.edge]) m.castShadow = !on; }   // a card held up to you doesn't darken the table
  proof(on) {
    if (on) {
      if (!this.proofTex) { this.proofTex = new THREE.CanvasTexture(drawProof(this.c, st.lang)); this.proofTex.colorSpace = THREE.SRGBColorSpace; this.proofTex.anisotropy = ANISO; const p = texture(this.proofTex).rgb; this.proofMat = new THREE.MeshBasicNodeMaterial(); this.proofMat.colorNode = trueColor(p); }   // not lit by the lamp: the proof stays legible
      this.back.material = this.proofMat;
    } else this.back.material = backMat;
  }
  relabel() { this.tex.image = face(this.idx, CW, CH); this.tex.needsUpdate = true; if (this.proofTex) { this.proofTex.image = drawProof(this.c, st.lang); this.proofTex.needsUpdate = true; } }
  dispose() { scene.remove(this.g); this.anim = (this.anim || 0) + 1; this.tex.dispose(); this.faceMat.dispose(); if (this.proofTex) { this.proofTex.dispose(); this.proofMat.dispose(); } }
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
function moveCard(cd, to, dur = 0.7, { lift = 0.18, delay = 0, q, s = 1, near = null } = {}) {
  const tok = (cd.anim = (cd.anim || 0) + 1);   // a newer move of the same card wins; this one stops
  const p0 = cd.g.position.clone(), q0 = cd.g.quaternion.clone(), s0 = cd.g.scale.x, n0 = cd.u.near.value;
  const p1 = to.clone(), q1 = q ? q.clone() : q0.clone();
  cd.target = { p: p1.clone(), q: q1.clone(), s };
  const mid = p0.clone().lerp(p1, 0.5); mid.y = Math.max(p0.y, p1.y) + lift;
  return tween(dur, (k) => {
    if (cd.anim !== tok) return;
    const e = ease(k), a = p0.clone().lerp(mid, e), b = mid.clone().lerp(p1, e);
    cd.g.position.copy(a.lerp(b, e)); cd.g.quaternion.slerpQuaternions(q0, q1, e); cd.g.scale.setScalar(s0 + (s - s0) * e); if (near != null) cd.u.near.value = n0 + (near - n0) * e;
  }, delay * 1000).then(() => cd.anim === tok);
}
function cardTween(cd, dur, fn) { const tok = (cd.anim = (cd.anim || 0) + 1); return tween(dur, (k) => { if (cd.anim === tok) fn(k); }).then(() => cd.anim === tok); }

// ------------------------------------------------------------ layout: the tabla fills the free part of the screen; the held card and the texts share the rest
const L = { board: new THREE.Vector3(0, 0, 0.06), deck: new THREE.Vector3(), pile: new THREE.Vector3(), bowl: new THREE.Vector3() };
const BW = 0.80, BD = 1.12;
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * BW / 2, 0.012, z * BD / 2));
const css = (k, v) => document.documentElement.style.setProperty(k, v);
const safeTop = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
const inView = (v, cam = eye) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
const ray0 = new THREE.Raycaster();
const rayAt = (px, py) => { ray0.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), eye); return ray0.ray; };
// the point of the table under a point of the screen
function onTable(px, py) { const r = rayAt(px, py), k = -r.origin.y / r.direction.y; const v = r.origin.clone().addScaledVector(r.direction, k); v.y = 0; return v; }
// a card held up to the viewer: centered on (px, py), h pixels tall
function poseAt(px, py, h, D = 0.7) {
  const r = rayAt(px, py), f = new THREE.Vector3(0, 0, -1).applyQuaternion(eye.quaternion);
  const p = r.origin.clone().addScaledVector(r.direction, D / r.direction.dot(f)), unit = innerHeight / (2 * Math.tan(eye.fov * D2R / 2) * D);
  return { p, q: eye.quaternion.clone(), s: h / (unit * CARD_H) };
}
function layout() {
  const W = innerWidth, H = innerHeight, tall = W / H < 1.05, short = !tall && H <= 520, top = safeTop();
  Object.assign(L, { W, H, tall, short, tab: tall && W >= 600 }); placeHud();
  for (const k of ['tall', 'short', 'tab']) document.body.classList.toggle(k, L[k]); document.body.classList.toggle('small', tall && (W < 380 || H < 690));
  const pad = tall ? 12 : Math.max(14, W * 0.02), col = THREE.MathUtils.clamp(W * 0.252, 200, 430);
  css('--pad', pad + 'px'); css('--col', Math.round(col) + 'px'); const ctlTop = $('#bl').getBoundingClientRect().top || H;
  const cardH = Math.round(tall ? THREE.MathUtils.clamp(H - 176 - top - W * 1.18, H * (W < 600 ? 0.2 : 0.235), H * 0.265) : short ? H - 54 - 92 : Math.min(H * 0.46, col * 0.86 * 1.4, ctlTop - 84 - 22)), cardW = Math.round(cardH / 1.4);
  const y0 = (tall ? 66 : short ? 54 : 84) + top;
  L.col = col; L.pad = pad; L.show = { x: tall ? pad + cardW / 2 : pad + Math.min(col / 2, cardW / 2 + 40), y: y0 + cardH / 2, h: cardH, w: cardW };
  const R = tall ? { x0: 8, x1: W - 8, y0: y0 + cardH + 16, y1: H - 86 } : { x0: pad + col + 4, x1: W - pad - col - 4, y0: short ? 54 : 92, y1: H - 14 };
  // the camera looks at the tabla from above and steps back until it fits
  const pitch = D2R * (tall ? 67 : 64), dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
  eye.fov = tall ? 44 : 38; eye.aspect = W / H; eye.clearViewOffset(); eye.updateProjectionMatrix();
  const box = (d) => { eye.position.copy(L.board).addScaledVector(dir, d); eye.lookAt(L.board); eye.updateMatrixWorld(); const q = corners.map((c) => inView(c.clone().add(L.board))), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
  let lo = 0.8, hi = 9; for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2, b = box(d); if (b[1] - b[0] > R.x1 - R.x0 || b[3] - b[2] > R.y1 - R.y0) lo = d; else hi = d; }
  const b = box(hi), ox = (b[0] + b[1]) / 2 - (R.x0 + R.x1) / 2, oy = (b[2] + b[3]) / 2 - (tall ? Math.min((R.y0 + R.y1) / 2, R.y0 + (b[3] - b[2]) / 2 + 8) : R.y1 - (b[3] - b[2]) / 2);
  L.dist = hi; L.camPos = eye.position.clone(); L.target = L.board.clone();
  eye.setViewOffset(W, H, ox, oy, W, H); eye.updateProjectionMatrix(); eye.updateMatrixWorld();
  camera.fov = eye.fov; camera.aspect = eye.aspect; camera.setViewOffset(W, H, ox, oy, W, H); camera.position.copy(L.camPos); camera.lookAt(L.target); camera.updateProjectionMatrix();
  L.boardPx = [b[0] - ox, b[1] - ox, b[2] - oy, b[3] - oy];
  // deck and pile: under the held card where there is room, else out of sight behind it; the bowl beside the tabla
  const yd = (y0 + cardH + ctlTop) / 2, room = !tall && !short && ctlTop - y0 - cardH > 128;
  L.deck.copy(tall ? onTable(W * 0.2, -90) : room ? onTable(pad + col * 0.24, yd) : onTable(L.show.x, L.show.y + 10)); L.pile.copy(tall ? onTable(W * 0.8, -110) : room ? onTable(pad + col * 0.66, yd) : onTable(L.show.x + 6, L.show.y + 14));
  L.bowl.copy(tall ? onTable(W - 74, H - 34) : onTable(Math.min(L.boardPx[1] + 88, W - 60), H - (short ? 40 : 84)));
  css('--cy', y0 + (tall || short ? 0 : 12) + 'px'); css('--cw', cardW + 'px'); css('--ch', cardH + 'px'); css('--bx1', Math.round(L.boardPx[1]) + 'px');
  renderer.setSize(W, H);
  placeStatic(); hangFlags(); drawRivals(); updateStrip(); if (winOn()) placeWin(0); fitCaller();
}
const showPose = () => poseAt(L.show.x, L.show.y, L.show.h);

// ------------------------------------------------------------ board, deck stack, bowl, beans
const boardTex = new THREE.CanvasTexture(drawBoard('')); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = ANISO;
const boardSide = new THREE.MeshStandardNodeMaterial({ color: 0xff3d8b, roughness: 0.6 });
const boardMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 });
{ const b = texture(boardTex).rgb; boardMat.colorNode = b.mul(0.92); boardMat.emissiveNode = b.mul(uTable.mul(0.55)); }
const board = new THREE.Mesh(new THREE.BoxGeometry(BW, 0.012, BD), [boardSide, boardSide, boardMat, boardSide, boardSide, boardSide]);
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

const bowlPts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; bowlPts.push(new THREE.Vector2(0.05 + 0.075 * Math.sin(k * Math.PI * 0.55) + (k > 0.9 ? (k - 0.9) * 0.08 : 0), k * 0.06)); }
const bowlGeo = new THREE.LatheGeometry(bowlPts, 48);
const bowlMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, side: THREE.DoubleSide });
bowlMat.colorNode = mix(vec3(0.43, 0.17, 0.08), vec3(0.75, 0.36, 0.17), smoothstep(0.0, 0.06, positionLocal.y)).mul(float(0.85).add(mx_noise_float(positionLocal.mul(80)).mul(0.12)));
const bowl = new THREE.Mesh(bowlGeo, bowlMat); bowl.castShadow = bowl.receiveShadow = true; scene.add(bowl);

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
    b.pos.copy(b.home); b.q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); b.slot = -1; b.used = false; setBean(i);
  }
}

// ------------------------------------------------------------ papel picado and bulbs, hung across the top of the view
const picTex = new THREE.CanvasTexture(drawPicado(LITE ? 512 : 1024)); picTex.colorSpace = THREE.SRGBColorSpace;
const flagCols = ['#3DDC84', '#F5B83D', '#6AA8FF', '#7B5CFF', '#FF3D8B'];
const FLAGS = 30, BULBS = 34;
const flagGeo = new THREE.PlaneGeometry(0.2, 0.25, 6, 8); flagGeo.translate(0, -0.125, 0);
const aCol = new THREE.InstancedBufferAttribute(new Float32Array(FLAGS * 4), 4);
for (let i = 0; i < FLAGS; i++) { const c = new THREE.Color(flagCols[i % 5]); aCol.setXYZW(i, c.r, c.g, c.b, i % 4); }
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
  flagMat.colorNode = flagInst.xyz.mul(tex.r).mul(0.6);
  flagMat.opacityNode = tex.a;
  flagMat.emissiveNode = flagInst.xyz.mul(bulbDim).mul(0.36);
}
const flags = new THREE.InstancedMesh(flagGeo, flagMat, FLAGS); flags.castShadow = false; flags.frustumCulled = false; scene.add(flags);
const bulbMat = new THREE.MeshBasicNodeMaterial();
bulbMat.colorNode = vec3(1.0, 0.72, 0.36).mul(float(3.4).add(sin(time.mul(REDUCED ? 0 : 1.1).add(float(instanceIndex).mul(2.399))).mul(0.8))).mul(bulbDim);
const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), bulbMat, BULBS); bulbs.frustumCulled = false; scene.add(bulbs);
const cordMat = new THREE.MeshBasicNodeMaterial({ color: 0x4a4238 }); let cords = [];
function hangFlags() {
  const { W, H, tall } = L, D = 0.98, unit = H / (2 * Math.tan(eye.fov * D2R / 2) * D), fh = tall ? THREE.MathUtils.clamp(H * 0.054, 36, 74) : L.short ? 40 : THREE.MathUtils.clamp(H * 0.088, 54, 92), fw = fh * 0.8;
  const rows = [{ y: -fh * 0.62, sag: fh * 0.34, d: D + 0.12, k: 0.86, off: 0.5 }, { y: -fh * 0.3, sag: fh * 0.5, d: D, k: 1, off: 0 }], q0 = eye.quaternion.clone(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0));
  for (const c of cords) { scene.remove(c); c.geometry.dispose(); } cords = [];
  let f = 0, b = 0; const at = (row, x) => row.y + row.sag * 4 * (x / W) * (1 - x / W), P = (x, y, d) => { const r = rayAt(x, y), fw_ = new THREE.Vector3(0, 0, -1).applyQuaternion(eye.quaternion); return r.origin.clone().addScaledVector(r.direction, d / r.direction.dot(fw_)); };
  for (const [ri, row] of rows.entries()) {
    const n = Math.min(FLAGS / 2, Math.max(4, Math.round(W / (fw * 1.22)))), step = W / n;
    for (let i = 0; i < FLAGS / 2; i++) {
      const x = step * (i + 0.5 + row.off * 0.5), on = i < n, s = (Math.min(fw, step * 0.82) / unit / 0.2) * row.k;
      _m.compose(on ? P(x, at(row, x) + 1, row.d) : new THREE.Vector3(0, -9, 0), q0.clone().multiply(tilt).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(i * 7.1 + ri) * 0.16, 0))), new THREE.Vector3(s, s, s)); flags.setMatrixAt(f, _m);
      const c = new THREE.Color(flagCols[(i + ri * 2) % 5]); aCol.setXYZW(f, c.r, c.g, c.b, (i + ri) % 4); f++;
    }
    const nb = Math.min(BULBS / 2, n);
    for (let i = 0; i < BULBS / 2; i++) { const x = step * (i + row.off * 0.5), r = (tall ? 2.6 : 3.4) / unit; _m.compose(i < nb ? P(x, at(row, x) + 2, row.d - 0.01) : new THREE.Vector3(0, -9, 0), q0, new THREE.Vector3(r, r * 1.25, r)); bulbs.setMatrixAt(b++, _m); }
    const pts = []; for (let i = 0; i <= 20; i++) { const x = -20 + (W + 40) * i / 20; pts.push(P(x, at(row, THREE.MathUtils.clamp(x, 0, W)), row.d)); }
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.7 / unit, 5), cordMat); scene.add(cord); cords.push(cord);
  }
  flags.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = aCol.needsUpdate = true;
}

function placeStatic() {
  board.position.set(L.board.x, 0.006, L.board.z);
  bowl.position.set(L.bowl.x, 0, L.bowl.z);
  setStack(game ? game.order.length - game.pos : 54);
  homeBeans();
  if (game) game.marks.forEach((slot) => { const i = beanState.findIndex((b) => !b.used); if (i >= 0) landBean(i, slot, true); });
}

// ------------------------------------------------------------ the game
let game = null, away = false, busy = false, shown = null, tabla3d = [], pile3d = [], partidaSeq = 0;
const PATTERNS = {
  linea: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [3, 6, 9, 12]],
  esquinas: [[0, 3, 12, 15]], centro: [[5, 6, 9, 10]], llena: [[...Array(16).keys()]],
};
const PAT_KEYS = Object.keys(PATTERNS);
const GRACE = { slow: 5600, normal: 4000, fast: 2500 };   // how long a rival waits before it claims: time for you to shout first
const winOn = () => $('#win').classList.contains('on');

// The game clock stops while you read a proof, the tips or the result, and while the room is hidden.
const clock = { t: 0, jobs: [], nextAt: 0, nextDur: 1 };
const running = () => started && !paused && !away && !winOn() && !tipsBox.isOpen();
const later = (ms, fn) => clock.jobs.push({ at: clock.t + ms, fn, g: game });
function tick(dt) {
  if (!running() || !game) return;
  clock.t += dt * 1000;
  const due = clock.jobs.filter((j) => clock.t >= j.at); if (due.length) { clock.jobs = clock.jobs.filter((j) => clock.t < j.at); for (const j of due.sort((a, b) => a.at - b.at)) if (j.g === game) j.fn(); }
  if (clock.nextAt && clock.t >= clock.nextAt && !busy) { clock.nextAt = 0; callNext(); }
}
function scheduleNext(ms) { if (st.mode === 'cantina' && game && !game.over) { clock.nextAt = clock.t + ms; clock.nextDur = ms; } }
const interval = () => ({ slow: 9000, normal: 6200, fast: 3600 }[st.speed] || 6200);

function seedOrder(seedStr) {
  const all = shuffle([...deck.keys()], rng(hashStr(seedStr)));
  return st.full && st.mode === 'cantina' ? all : all.slice(0, 54);
}
const newTabla = (order, r) => shuffle(order, r).slice(0, 16);
// the line a tabla has completed with these marks, if any; how many cards it still needs; and the call that completed it
const lineOf = (marks, pat = st.pattern) => PATTERNS[pat].find((ln) => ln.every((s) => marks.has(s))) || null;
const linesOf = (marks, pat = st.pattern) => PATTERNS[pat].filter((ln) => ln.every((s) => marks.has(s)));
const toGo = (marks, pat = st.pattern) => Math.min(...PATTERNS[pat].map((ln) => ln.filter((s) => !marks.has(s)).length));
function doneAt(tabla, pat = st.pattern) { const pos = tabla.map((i) => game.order.indexOf(i) + 1); let best = { at: 1e9, line: null }; for (const ln of PATTERNS[pat]) { const at = Math.max(...ln.map((s) => pos[s])); if (at < best.at) best = { at, line: ln }; } return best; }
const active = () => (game ? game.rivals.slice(0, st.rivals) : []);

async function newPartida({ seed = null, already = 0, blockH = null, tabla = null, mine = null, P = null, note = null } = {}) {
  const my = ++partidaSeq;
  if (game && game.P == null && !game.over && game.claims.length) { stats.p++; stats.s = 0; saveStats(); }   // a rival had won and you left the game
  if (inspected || panelOpen()) { inspected = null; inspectRestore = null; if (panelOpen()) closePanel(); }
  hideWin(true); hideRival();
  busy = false; blockQ.length = 0; rollover = null; clock.jobs = []; clock.nextAt = 0;
  for (const c of [...tabla3d, ...pile3d]) c && c.dispose();
  if (shown) { shown.dispose(); shown = null; }
  tabla3d = []; pile3d = []; kb = -1;
  const seedStr = seed || 'cantina-' + Date.now() + '-' + Math.random();
  const order = seedOrder(seedStr);
  const mineT = tabla || newTabla(order, rng(hashStr('tabla-' + Math.random())));
  const rivals = [1, 2, 3].map((n) => { const r = rng(hashStr(`nodo-${n}-${seedStr}`)); return { n, r, tabla: newTabla(order, r), marks: new Set(), place: 0, line: null }; });
  game = { order, pos: 0, tabla: mineT, marks: new Set(), called: new Set(), over: false, seed: seedStr, history: [], rivals, claims: [], mine: mine || {}, P };
  boardTex.image = drawBoard(`TABLA N.º ${String((hashStr(seedStr) % 9000) + 1000)}`); boardTex.needsUpdate = true;
  homeBeans(); setStack(order.length);
  updateHud(); setCaller(null); updateStrip(); drawRivals(true); updateNear();
  sfx.shuffle();
  for (let i = 0; i < 16; i++) {   // deal
    const cd = new Card3D(mineT[i]); cd.gl = { h: 0, f: 0, p: 0, n: 0 };
    cd.g.position.set(L.deck.x, stack.userData.top + 0.002, L.deck.z); cd.g.quaternion.copy(Q_DOWN);
    tabla3d.push(cd); cd.slot = i;
    const to = slotPos(i);
    moveCard(cd, to, 0.55, { lift: 0.12, delay: i * 0.05, q: Q_DOWN }).then((ok) => ok && cardTween(cd, 0.42, (k) => { cd.g.quaternion.slerpQuaternions(Q_DOWN, Q_UP, ease(k)); cd.g.position.y = to.y + Math.sin(k * Math.PI) * 0.05; }).then((done) => { if (done) { cd.g.position.copy(to); cd.g.quaternion.copy(Q_UP); sfx.flip(0.4); } }));
  }
  await new Promise((res) => setTimeout(res, 16 * 50 + 1100));
  if (my !== partidaSeq) return;
  // Blocks: the cards called before you arrived are placed at once; the newest one is then called out loud
  if (already > 0) {
    const before = Math.min(already, order.length) - 1;
    for (let i = 0; i < before; i++) hear(game.order[game.pos++], blockH - already + 1 + i);
    for (const h of game.history.slice(-8)) addToPile(h.idx);
    setStack(game.order.length - game.pos); updateHud(); updateStrip();
    if (note) toast(note); else if (before > 0) toast(tabla ? t('kept', before + 1) : t('joined', before + 1));
    settle(); callNext(blockH);
  } else if (st.mode === 'cantina') scheduleNext(900);
}
// one card heard by everyone at once (used to catch up with the blocks)
function hear(idx, block) {
  game.called.add(idx); game.history.push({ idx, block });
  const slot = game.tabla.indexOf(idx); if (slot >= 0) { game.marks.add(slot); collect(idx); const b = beanState.findIndex((x) => !x.used); if (b >= 0) landBean(b, slot, true); }
  for (const r of game.rivals) { const s = r.tabla.indexOf(idx); if (s >= 0) r.marks.add(s); }
}
// recount places and hints after a jump: a change of pattern, of rivals, or a catch-up
function settle() {
  game.claims = []; for (const r of game.rivals) { r.place = 0; r.line = null; }
  if (st.mode === 'bloque') { const done = active().map((r) => ({ r, ...doneAt(r.tabla) })).filter((x) => x.at <= game.pos).sort((a, b) => a.at - b.at); for (const x of done) { x.r.line = x.line; x.r.at = x.at; x.r.place = placeAt(x.at, x.r); game.claims.push(x.r); } } else active().forEach((r) => rivalLooks(r));
  drawRivals(); checkReady();
}
// Blocks: a place depends on the card that completed the pattern, not on who was looking at that moment
function placeAt(at, me) { const m = game.mine[st.pattern], my = m ? m.at : lineOf(game.marks) ? doneAt(game.tabla).at : 1e9; return 1 + active().filter((o) => o !== me && lineOf(o.marks) && doneAt(o.tabla).at < at).length + (me && my <= at ? 1 : 0); }

async function callNext(blockH = null) {
  if (!game || busy || game.over) return;
  if (game.pos >= game.order.length) { if (st.mode === 'cantina') toast(t('ranout')); return; }
  busy = true;
  const g = game, idx = game.order[game.pos++], c = deck[idx];
  game.called.add(idx); game.history.push({ idx, block: blockH });
  setStack(game.order.length - game.pos);
  if (shown) { const old = shown; shown = null; sendToPile(old); }
  const cd = new Card3D(idx);
  cd.g.position.set(L.deck.x, stack.userData.top + 0.004, L.deck.z); cd.g.quaternion.copy(Q_DOWN);
  shown = cd; cd.held(true);
  const pose = showPose(), qBack = pose.q.clone().multiply(Q_FLIP);
  sfx.flip();
  await moveCard(cd, pose.p, 0.62, { lift: 0.25, q: qBack, s: pose.s * 0.92 });
  if (game !== g) return;
  sfx.flip(0.8);
  await cardTween(cd, 0.46, (k) => { const e = ease(k); cd.g.quaternion.slerpQuaternions(qBack, pose.q, e); cd.g.scale.setScalar(pose.s * (0.92 + 0.08 * e + Math.sin(k * Math.PI) * 0.05)); cd.u.near.value = e; cd.u.glow.value = Math.sin(k * Math.PI) * 0.8; });
  if (game !== g) return;
  cd.pose = pose; cd.idle = shown === cd; cd.u.near.value = 1; cd.u.glow.value = 0;
  const slot = game.tabla.indexOf(idx), notes = CHORD[c.suit] || CHORD.utxo;
  sfx.chord(slot >= 0 ? [...notes, notes[0] * 2] : notes);
  setCaller(c, blockH, slot); updateStrip();
  for (const s of missed()) pulse(tabla3d[s]);
  if (slot >= 0 && st.auto) later(900, () => markSlot(slot));
  for (const r of st.mode === 'bloque' ? game.rivals : active()) { const s = r.tabla.indexOf(idx); if (s >= 0) { if (st.mode === 'bloque') r.marks.add(s); else later(700 + r.r() * 1500, () => { r.marks.add(s); drawRival(r); rivalLooks(r); }); } }
  if (st.mode === 'bloque') { const was = new Set(game.claims.map((r) => r.n)); settle(); const fresh = game.claims.filter((r) => !was.has(r.n)); if (fresh.length) showRival(fresh[0]); }
  busy = false;
  const said = voice.say(t('speech', c.n, cardTitle(c, st.lang)[0], quoteOf(c)), st.lang);
  if (st.mode === 'cantina') {
    const t0 = clock.t;
    await Promise.race([said, new Promise((r) => setTimeout(r, 15000))]);
    if (game !== g || game.over) return;
    scheduleNext(Math.max(900, interval() - (clock.t - t0)));
  }
}
const CHORD = { utxo: [523.25, 659.25], ord: [587.33, 739.99], acme: [659.25, 830.61], cp: [493.88, 622.25], x: [554.37, 698.46] };   // every layer has its own two notes
const missed = () => [...Array(16).keys()].filter((s) => game.called.has(game.tabla[s]) && !game.marks.has(s));
function pulse(cd) { if (cd) tween(2.4, (k) => { cd.gl.p = (Math.sin(k * Math.PI * 6) * 0.5 + 0.5) * (1 - k) * 0.95; }); }
async function sendToPile(cd) {
  cd.idle = false; cd.pose = null; cd.held(false);
  const n = pile3d.length;
  const to = new THREE.Vector3(L.pile.x + (Math.random() - 0.5) * 0.03, 0.0012 + Math.min(n, 30) * 0.0016, L.pile.z + (Math.random() - 0.5) * 0.03);
  pile3d.push(cd);
  await moveCard(cd, to, 0.55, { lift: 0.08, q: Q_UP.clone().premultiply(yaw((Math.random() - 0.5) * 0.5)), s: 1, near: 0 });
  sfx.flip(0.35);
  while (pile3d.length > 12) pile3d.shift().dispose();
}
function addToPile(idx) {
  const cd = new Card3D(idx), n = pile3d.length;
  cd.g.position.set(L.pile.x + (Math.random() - 0.5) * 0.03, 0.0012 + n * 0.0016, L.pile.z + (Math.random() - 0.5) * 0.03);
  cd.g.quaternion.copy(Q_UP.clone().premultiply(yaw((Math.random() - 0.5) * 0.5)));
  pile3d.push(cd); while (pile3d.length > 12) pile3d.shift().dispose();
}

function landBean(i, slot, instant) {
  const b = beanState[i]; b.used = true; b.slot = slot;
  const to = slotPos(slot).add(new THREE.Vector3((Math.random() - 0.5) * 0.07, CARD_T + 0.011, 0.084 + (Math.random() - 0.5) * 0.012));   // below the title, so the work stays in view
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6.28, 0));
  if (instant) { b.pos.copy(to); b.q.copy(q1); setBean(i); return Promise.resolve(); }
  const p0 = b.pos.clone(), q0 = b.q.clone();
  return tween(0.62, (k) => {
    b.pos.lerpVectors(p0, to, k); b.pos.y += Math.sin(k * Math.PI) * 0.22 + (k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.01 : 0);
    b.q.slerpQuaternions(q0, q1, Math.min(1, k * 1.4)); setBean(i);
  }).then(() => sfx.tok());
}
function markSlot(slot) {
  if (!game || game.marks.has(slot) || winOn()) return;
  const idx = game.tabla[slot], g = game;
  if (!game.called.has(idx)) { const cd = tabla3d[slot]; if (cd !== inspected) shake(cd); toast(t(TOUCH ? 'notyetTouch' : 'notyet')); return; }
  game.marks.add(slot); collect(idx); syncHave();
  const i = beanState.findIndex((b) => !b.used);
  (i >= 0 ? landBean(i, slot) : Promise.resolve()).then(() => { if (game === g) checkReady(); });
}
function shake(cd) { if (!cd || cd.shaking) return; cd.shaking = true; const p = cd.g.position.clone(); tween(0.35, (k) => { cd.g.position.x = p.x + Math.sin(k * Math.PI * 6) * 0.006 * (1 - k); }).then(() => { cd.shaking = false; }); }
function checkReady() {
  const ok = !!game && !game.over && !game.mine[st.pattern] && !!lineOf(game.marks), was = $('#lot').classList.contains('ready');
  $('#lot').classList.toggle('ready', ok); updateNear();
  if (ok && !was && EXHIBIT) later(1500, claim);
  return ok;
}

// ------------------------------------------------------------ the rivals: each has a tabla drawn from the same seed as the deck
const rivalEls = new Map();
function rivalLooks(r) {   // Cantina: a completed pattern is claimed after a moment, so you can shout first
  if (r.place || !game || game.over || r.line) return;
  const line = lineOf(r.marks); if (!line) return;
  r.line = line; drawRival(r);
  later(GRACE[st.speed] || 4000, () => { if (r.place || game.over || !active().includes(r) || !lineOf(r.marks)) { r.line = null; return; } r.at = doneAt(r.tabla).at; game.claims.push(r); r.place = game.claims.length; drawRival(r); showRival(r); });
}
function drawRivals(fresh) {
  const box = $('#rivals'), list = active(); box.hidden = !list.length;
  if (fresh || box.childElementCount !== list.length || box.dataset.lang !== st.lang) {
    rivalEls.clear(); box.replaceChildren(); box.dataset.lang = st.lang; box.setAttribute('aria-label', t('lRiv'));
    for (const r of list) { const el = document.createElement('div'); el.className = 'rv'; el.setAttribute('role', 'img'); el.innerHTML = '<canvas></canvas><b></b><span></span>'; el.querySelector('b').textContent = `${t('node')} ${r.n}`; box.appendChild(el); rivalEls.set(r, el); }
  }
  list.forEach(drawRival);
}
function drawRival(r) {
  const el = rivalEls.get(r); if (!el) return; const n = toGo(r.marks), cv = el.querySelector('canvas'), w = cv.clientWidth || (L.tall || L.short ? 40 : 82);
  drawMini(cv, w, Math.round(w * 1.22), { tabla: r.tabla, marks: r.marks, line: r.line, deck, imgs });
  const txt = r.place ? t('placeS', r.place) : n < 1 ? t('calling') : n === 1 ? t('togo') : `${r.marks.size}/16`; el.querySelector('span').textContent = txt; el.classList.toggle('near', !r.place && n <= 1); el.classList.toggle('won', !!r.place);
  el.setAttribute('aria-label', `${t('node')} ${r.n}: ${txt}`);
}
let rivalT = 0;
function showRival(r) {
  const el = $('#rwin'); clearTimeout(rivalT);
  el.querySelector('b').textContent = t('rivalWon', r.n); el.querySelector('span').textContent = game.mine[st.pattern] ? t('place', r.place) : t('rivalSub', r.place, r.place + 1);
  const cv = el.querySelector('canvas'); el.classList.add('on'); drawMini(cv, 74, 90, { tabla: r.tabla, marks: r.marks, line: r.line, deck, imgs });
  sfx.chord([392, 466.16, 587.33], 0.11, 0.24); if (st.mode === 'cantina') scheduleNext(Math.max(4200, clock.nextAt - clock.t));
  rivalT = setTimeout(hideRival, 6500);
}
function hideRival() { clearTimeout(rivalT); $('#rwin').classList.remove('on'); }

// ------------------------------------------------------------ calling ¡Lotería!
let winCards = null;
function claim() {
  if (!game || !started || winOn() || game.over || panelOpen()) return;
  const line = game.mine[st.pattern] ? null : lineOf(game.marks);
  if (!line) { $('#lot').classList.add('no'); setTimeout(() => $('#lot').classList.remove('no'), 600); toast(t('almost')); return; }
  const cantina = st.mode === 'cantina', at = cantina ? game.pos : doneAt(game.tabla).at, place = cantina ? game.claims.length + 1 : placeAt(at, null);
  let record = false; game.mine[st.pattern] = { place, at };
  if (cantina) {
    game.over = true; clock.nextAt = 0; clock.jobs = [];
    stats.p++; if (place === 1) { stats.w++; stats.s++; } else stats.s = 0;
    const b = stats.best[st.pattern]; record = !b || at < b; if (record) stats.best[st.pattern] = at; record = record && !!b; saveStats();
  } else saveBlockGame();
  hideRival(); setOpts(false); checkReady(); syncPatterns();
  sfx.chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.09, 0.32); setTimeout(() => sfx.chord([587.33, 739.99, 880, 1174.66], 0.08, 0.26), 700);
  voice.say('¡Lotería!', 'es');
  showWin(line, place, at, record);
}
function showWin(line, place, at, record) {
  const box = $('#win'), next = st.mode === 'bloque' ? PAT_KEYS.find((p) => !game.mine[p]) : null;
  box.querySelector('h2').textContent = t('win');
  $('#winplace').textContent = active().length ? t('place', place) : ''; $('#winplace').dataset.p = place;
  $('#wininfo').textContent = [t(st.pattern), t('wonAt', at), record ? t('record') : '', lastBlock ? `${t('block')} ${fmt(lastBlock.height)}${blockStatus === 'sim' ? ' (' + t('sim') + ')' : ''}` : ''].filter(Boolean).join(' · ');
  $('#winsave').textContent = t(canShare() ? 'shareT' : 'saveT'); $('#again').textContent = st.mode === 'cantina' ? t('again') : next ? t('keepOn', t(next)) : t('seeTable'); $('#again').dataset.next = next || '';
  $('#wintable').hidden = st.mode === 'bloque'; $('#wintable').textContent = t('seeTable');
  box.classList.add('on'); document.body.classList.add('winning'); if (shown) shown.idle = false;
  winCards = { slots: line, cards: line.map((s) => tabla3d[s]), pic: { line, at, place } };
  for (const s of line) { const b = beanState.find((x) => x.slot === s); if (b) { b.y = b.pos.y; b.pos.y = -2; setBean(beanState.indexOf(b)); } }
  placeWin(0.85); tween(0.7, (k) => { setDim(ease(k)); if (shown) shown.u.near.value = 1 - ease(k); });
  if (!STILL) confetti(place === 1 ? 420 : 160);
  setTimeout(() => { if (winOn() && !EXHIBIT) $('#winsave').focus({ preventScroll: true }); }, 500);
  if (EXHIBIT) setTimeout(() => { if (winOn()) $('#again').click(); }, 15000);
}
// the winning cards rise and line up in the free part of the result screen
function placeWin(dur) {
  if (!winCards) return; const m0 = $('#winmid').getBoundingClientRect(), trim = L.tall ? 0.09 : 0.02, m = { left: m0.left + m0.width * trim / 2, width: m0.width * (1 - trim), top: m0.top, height: m0.height }, n = winCards.cards.length, cols = n > 4 ? 4 : m.width / m.height > 1.5 ? 4 : 2, rows = Math.ceil(n / cols), gap = n > 4 ? 8 : 14;
  const h = Math.min((m.height - gap * (rows - 1)) / rows, ((m.width - gap * (cols - 1)) / cols) * 1.4), w = h / 1.4, x0 = m.left + m.width / 2 - (cols * w + (cols - 1) * gap) / 2 + w / 2, y0 = m.top + m.height / 2 - (rows * h + (rows - 1) * gap) / 2 + h / 2;
  winCards.cards.forEach((cd, i) => {
    const ps = poseAt(x0 + (i % cols) * (w + gap), y0 + ((i / cols) | 0) * (h + gap), h, 0.6); cd.held(true); cd.idle = false; cd.pose = ps;
    if (!dur) { cd.anim = (cd.anim || 0) + 1; cd.g.position.copy(ps.p); cd.g.quaternion.copy(ps.q); cd.g.scale.setScalar(ps.s); cd.u.near.value = 1; cd.idle = true; return; }
    moveCard(cd, ps.p, dur, { lift: 0.12, delay: i * (n > 4 ? 0.04 : 0.11), q: ps.q, s: ps.s, near: 1 }).then((ok) => { if (ok && winCards) cd.idle = true; });
  });
}
function hideWin(fast) {
  if (!winOn()) return; $('#win').classList.remove('on'); document.body.classList.remove('winning');
  const w = winCards; winCards = null; if (shown) shown.idle = true;
  if (fast) { setDim(0); return; }
  tween(0.5, (k) => { setDim(1 - ease(k)); if (shown) shown.u.near.value = ease(k); });
  if (w) for (const cd of w.cards) { cd.idle = false; cd.pose = null; cd.held(false); moveCard(cd, slotPos(cd.slot), 0.6, { lift: 0.05, q: Q_UP, s: 1, near: 0 }).then(() => { const i = beanState.findIndex((x) => x.slot === cd.slot && x.pos.y < -1); if (i >= 0) { beanState[i].pos.y = beanState[i].y; setBean(i); } }); }
}
const canShare = () => { try { return COARSE && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (e) { return false; } };
async function saveTabla() {
  if (!game) return; const p = (winCards && winCards.pic) || {}, foot = [t(st.pattern), p.at ? t('wonAt', p.at) : `${game.called.size} ${t('called')}`, lastBlock && blockStatus === 'live' ? `${t('block')} ${fmt(lastBlock.height)}` : ''].filter(Boolean).join(' · ');
  const c = drawTablaPicture({ tabla: game.tabla, marks: game.marks, line: p.line, deck, imgs, lang: st.lang, board: `TABLA N.º ${String((hashStr(game.seed) % 9000) + 1000)}`, head: p.line ? '¡LOTERÍA!' : 'MI TABLA', foot, site: 'luambriz.ar.io' });
  const ok = await saveImage(c, 'loteria-de-bloques.png', 'Lotería de bloques · Lu Ambriz'); if (ok !== null) toast(t(ok ? 'saved' : 'saveErr'));
}

// ------------------------------------------------------------ kept in this browser: your score, your album, your tabla of the current block game
const read = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch (e) { return d; } };
const stats = Object.assign({ p: 0, w: 0, s: 0, best: {} }, read('lu-loteria-score', {}));
const saveStats = () => { if (!EXHIBIT) store.set('lu-loteria-score', JSON.stringify(stats)); updateHud(); };
const album = new Set(read('lu-loteria-album', []).filter((k) => deck.some((c) => c.k === k)));
function collect(idx) {
  const k = deck[idx].k; if (EXHIBIT || album.has(k)) return;
  album.add(k); store.set('lu-loteria-album', JSON.stringify([...album])); syncAlbum();
  if (album.size === deck.length) { toast(t('albumFull')); if (!STILL) confetti(420); }
}
const saveBlockGame = () => { if (game && game.P != null) store.set('lu-loteria-bloque', JSON.stringify({ seed: game.seed, tabla: game.tabla.map((i) => deck[i].k), mine: game.mine })); };

// pixel confetti in the five layer colors
const CONF = 420;
const confMat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.6 });
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.012, 0.012), confMat, CONF); conf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
{ const c = new THREE.Color(); for (let i = 0; i < CONF; i++) { c.set(flagCols[i % 5]); conf.setColorAt(i, c); } confMat.emissiveNode = vec3(0.16, 0.16, 0.16); }
const confS = Array.from({ length: CONF }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
let confT = -1;
function confetti(n = CONF) {
  conf.count = n; conf.visible = true; confT = 0;
  for (const s of confS) { s.p.set((Math.random() - 0.5) * 1.7, 1.0 + Math.random() * 0.5, L.board.z - 0.2 + (Math.random() - 0.5) * 1.3); s.v.set((Math.random() - 0.5) * 0.3, -Math.random() * 0.2, (Math.random() - 0.5) * 0.2); s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.w.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); }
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

// ------------------------------------------------------------ Blocks: every new Bitcoin block calls the next card
let blockStatus = 'off', lastBlock = null, lastDetails = null, rollover = null, setupSeq = 0;   // rollover: a block that starts the next game, held while you look at a proof
const blockQ = []; let draining = false;
const feed = new BlockFeed({
  anchor: DK.anchor, simEvery: 26000,
  onStatus: (s) => { blockStatus = s; updateChip(); setModeNote(); $('#nextblock').hidden = !(s === 'sim' && st.mode === 'bloque' && started); },
  onBlock: async (b) => {
    lastBlock = b; b.seen = b.first && b.live ? null : Date.now(); updateChip(); flashChip();
    if (b.live && b.hash) feed.details(b.hash).then((d) => { if (d) { lastDetails = d; if (d.time) b.seen = d.time * 1000; updateChip(); } });
    if (st.mode !== 'bloque' || !started) return;
    if (b.first || !game || game.P == null) return setupBlockPartida(b);
    if (Math.floor(b.height / 54) !== game.P || rollover) { if (paused || winOn()) { rollover = b; return; } rollover = null; return setupBlockPartida(b, { rolled: true }); }
    blockQ.push(b.height); drainCalls();
  },
});
async function drainCalls() {
  if (draining) return; draining = true;
  try { while (blockQ.length && st.mode === 'bloque' && game && !paused && !away && started && !winOn()) { if (busy) await new Promise((r) => setTimeout(r, 200)); else await callNext(blockQ.shift()); } } finally { draining = false; }
}
async function setupBlockPartida(b, { fresh = false, rolled = false } = {}) {
  const my = ++setupSeq, P = Math.floor(b.height / 54), H0 = P * 54; let hash = null;
  for (let i = 0; i < 3 && !hash && b.live; i++) { if (i) await new Promise((r) => setTimeout(r, 900)); hash = await feed.hashAt(H0); }
  if (my !== setupSeq || st.mode !== 'bloque') return;
  const seed = 'bloque-' + H0 + '-' + (hash || feed.fakeHash(H0)), kept = read('lu-loteria-bloque', null), order = seedOrder(seed);
  let tabla = null, mine = null;
  if (!fresh && kept && kept.seed === seed) { const T = (kept.tabla || []).map((k) => deck.findIndex((c) => c.k === k)); if (T.length === 16 && T.every((i) => order.includes(i))) { tabla = T; mine = kept.mine || {}; } }
  const p = newPartida({ seed, already: b.height - H0 + 1, blockH: b.height, tabla, mine, P, note: rolled ? t('newBlockGame', fmt(H0)) : null });
  saveBlockGame(); syncPatterns(); await p;
}

// ------------------------------------------------------------ what the screen says
const sfx = new Sfx(), voice = new Voice();
const TOUCH = COARSE;
const quoteOf = (c) => { const m = noteOf(c, st.lang).match(/^“([^”]{8,170})”/); return m && !/Lu Ambriz$/.test(noteOf(c, st.lang)) ? m[1] : ''; };   // the cantor's verse: only words from the work's own description
function updateChip() {
  const chip = $('#chip'); if (!chip) return;
  const lab = chip.querySelector('b'), sm = chip.querySelector('small');
  chip.dataset.s = blockStatus; chip.hidden = !lastBlock && blockStatus !== 'connecting';
  if (!lastBlock) { lab.textContent = blockStatus === 'connecting' ? t('conn') : '—'; sm.textContent = ''; return; }
  const s = document.createElement('span'); s.className = 'cw'; s.textContent = t('live'); lab.replaceChildren(s, ' ' + fmt(lastBlock.height));
  sm.textContent = blockStatus === 'sim' ? t('sim') : '';
  chip.title = lastDetails && lastDetails.height === lastBlock.height ? [lastDetails.pool, lastDetails.txs ? fmt(lastDetails.txs) + ' tx' : ''].filter(Boolean).join(' · ') : '';
}
function flashChip() { const c = $('#chip'); if (!c) return; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
function setModeNote() { $('#modeNote').textContent = st.mode === 'bloque' ? (blockStatus === 'sim' ? t('simNote') : t('blockNote')) : ''; }
function callFacts(c) {
  const b = [];
  if (c.kind === 'x') b.push(c.chain);
  if (c.block) b.push(t('block') + ' ' + fmt(c.block));
  if (c.date) b.push(dateEs(c.date, st.lang));
  if (c.w && c.h) b.push(`${fmt(c.w)} × ${fmt(c.h)} px`);
  if (c.outs) b.push(`${fmt(c.outs)} ${t('unit')}`); else if (c.bytes) b.push(`${fmt(c.bytes)} bytes`);
  const eds = c.sup || c.edMax || c.eds; if (eds) b.push(`${fmt(eds)} ${c.kind === 'cp' ? t(eds === 1 ? 'unit1' : 'units') : t(eds === 1 ? 'ed1' : 'eds')}`);
  return b.map((s) => s.replace(/ /g, '\u00a0')).join(' · ');
}
let callerSlot = -1;
function setCaller(c, blockH, slot = -1) {
  const box = $('#caller'); callerSlot = c ? slot : -1;
  if (!c) { box.classList.remove('on'); return; }
  const [name, sub] = cardTitle(c, st.lang), q = quoteOf(c);
  $('#cnum').textContent = `${no(c.n)} · ${idLine(c, st.lang)}`;
  $('#cname').textContent = name; $('#cname').classList.toggle('long', name.length > 22); $('#csub').textContent = sub;
  $('#cfacts').textContent = callFacts(c); $('#cnote').textContent = q ? `“${q}”` : '';
  $('#crec').textContent = c.rec && c.rec.length ? '★ ' + recText(c.rec[0], st.lang) : '';
  const pool = lastDetails && lastDetails.height === blockH && lastDetails.pool ? ' · ' + lastDetails.pool : '';
  $('#cblock').textContent = blockH != null ? `${t('inblock')} ${fmt(blockH)}${blockStatus === 'sim' ? ' · ' + t('sim') : pool}` : '';
  $('#say').textContent = `${no(c.n)}. ${name}. ${slot >= 0 ? t('have') + '. ' : ''}${q || callFacts(c)}`;
  syncHave();
  fitCaller(); box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
  updateHud();
}
// the call keeps to its own space: when a card has a lot to say, the least important lines give way first
function fitCaller() {
  const box = $('#caller'); box.style.bottom = '';
  if (!L.tall) { const top = Math.min(...['#rivals', '#near', '#lot'].map((s) => { const r = $(s).getBoundingClientRect(); return r.height ? r.top : 1e9; })); box.style.bottom = Math.max(0, innerHeight - top + 10) + 'px'; }
  for (let i = 0; i <= 5; i++) { for (let k = 1; k <= 5; k++) box.classList.toggle('f' + k, k <= i); if (box.scrollHeight <= box.clientHeight + 1) break; }
}
function syncHave() { const b = $('#chave'), on = callerSlot >= 0 && !!game, done = on && game.marks.has(callerSlot); b.hidden = !on; b.textContent = t(done ? 'haveOn' : 'have'); b.classList.toggle('done', done); b.disabled = done; }
function updateStrip() {   // the last cards called, before the one being held up
  const B = $('#stripB'), n = L.short ? 4 : L.tall ? 4 : 5, list = game ? game.history.slice(0, -1).slice(-n).reverse() : []; $('#strip').hidden = !list.length; $('#stripT').textContent = t('before'); B.replaceChildren();
  for (const h of list) { const c = deck[h.idx], b = document.createElement('button'); b.className = 'mini'; b.setAttribute('aria-label', `${no(c.n)} ${cardTitle(c, st.lang)[0]}`); b.title = cardTitle(c, st.lang)[0]; b.appendChild(face(h.idx, 116, 162)); if (game.tabla.includes(h.idx)) b.classList.add('mine'); b.onclick = () => { const cd = pile3d.find((x) => x.idx === h.idx && x !== inspected); if (cd) inspect(cd); else openCard(c); }; B.appendChild(b); }
  fitCaller();
}
function updateHud() {
  const n = $('#count'); n.textContent = game ? `${game.called.size} / ${game.order.length} ` : ''; if (game) { const i = document.createElement('span'); i.textContent = t('called'); n.appendChild(i); }
  $('#score').textContent = stats.p && st.mode === 'cantina' ? [t('score', stats.w, stats.p), stats.best[st.pattern] ? t('best', stats.best[st.pattern]) : ''].filter(Boolean).join(' · ') : '';
}
function updateNear() {
  const el = $('#near'); if (!game) { el.textContent = ''; return; }
  tabla3d.forEach((cd) => { if (cd) cd.gl.n = 0; });
  let txt = '', go = false;
  if (!game.over && !game.mine[st.pattern]) {
    if (lineOf(game.marks)) { txt = t('ready1'); go = true; } else {
      const one = new Set(); for (const ln of PATTERNS[st.pattern]) { const m = ln.filter((s) => !game.marks.has(s)); if (m.length === 1) one.add(m[0]); }
      for (const s of one) if (tabla3d[s]) tabla3d[s].gl.n = 1;
      if (one.size === 1 || one.size === 2) txt = t('near', [...one].map((s) => cardTitle(deck[game.tabla[s]], st.lang)[0]).join(st.lang === 'es' ? ' o ' : ' or ')); else if (one.size) txt = t('nearN', one.size);
    }
  }
  el.textContent = txt; el.classList.toggle('go', go);
  const lot = $('#lot'), over = !!game.over; lot.textContent = t(over ? 'again' : 'lot'); lot.classList.toggle('over', over); fitCaller();
}
const clockText = (ms) => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${z}` : `${m}:${z}`; };
let paceT = 0;
function updatePace(now) {   // Cantina: time left to the next card · Blocks: time since the last block
  if (now - paceT < 200) return; paceT = now; const i = $('#pace i'), tx = $('#paceT');
  if (st.mode === 'bloque') { const ms = lastBlock && lastBlock.seen ? Date.now() - lastBlock.seen : null; i.style.transform = `scaleX(${ms == null ? 0 : Math.min(1, ms / 600000)})`; tx.textContent = ms == null ? (lastBlock ? t('waiting') : '') : t('lastBlock', clockText(ms)); }
  else { const left = clock.nextAt ? clock.nextAt - clock.t : 0; i.style.transform = `scaleX(${clock.nextAt ? Math.max(0, Math.min(1, 1 - left / clock.nextDur)) : 0})`; tx.textContent = ''; }
}
function toast(msg) { shellToast(msg); }
function syncAlbum() { $('#albumN').textContent = `${album.size}/${deck.length}`; $('#deckbtn').title = `${t('album')}: ${album.size}/${deck.length}`; }
function syncPatterns() { for (const b of document.querySelectorAll('[data-pat]')) { b.setAttribute('aria-pressed', String(b.dataset.pat === st.pattern)); b.classList.toggle('done', !!(game && game.P != null && game.mine[b.dataset.pat])); } }
function applyLang() {
  document.documentElement.lang = st.lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-tl]')) el.setAttribute('aria-label', t(el.dataset.tl));
  $('#hint').textContent = t(TOUCH ? 'hintTouch' : 'hint'); $('#dnote').textContent = t('dnote'); $('#albumNote').textContent = t('albumNote');
  $('#shSave').textContent = t('saveScene'); $('#optX').setAttribute('aria-label', t('close'));
  setModeNote(); updateChip(); updateHud(); applyIntro(); syncAlbum(); updateNear(); updateStrip(); drawRivals(); syncHave();
  if ($('#deckview').classList.contains('on')) buildDeckView();
}
function syncControls() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode));
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(b.dataset.speed === st.speed));
  for (const b of document.querySelectorAll('[data-riv]')) b.setAttribute('aria-pressed', String(+b.dataset.riv === st.rivals));
  $('#voice').setAttribute('aria-pressed', String(st.voice)); $('#auto').setAttribute('aria-pressed', String(st.auto));
  $('#full').setAttribute('aria-pressed', String(st.full && st.mode === 'cantina')); $('#full').disabled = st.mode === 'bloque';
  $('#speedbox').hidden = st.mode !== 'cantina';
  $('#voice').hidden = !voice.available();
  syncPatterns(); applyLang();
}
// phones and other small screens: the controls move into the options sheet, so the tabla keeps the screen
function placeHud() {
  const small = L.tall || L.short, main = $('#mainctl'), to = small ? $('#optMain') : $('#blMain');
  if (main.parentElement !== to) { to.appendChild(main); const btns = $('#blBtns'), dst = small ? $('#optBtns') : btns; dst.prepend($('#newt'), $('#deckbtn')); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode && b.dataset.mode !== st.mode) { st.mode = b.dataset.mode; save(); syncControls(); switchMode(); }
  if (b.dataset.speed) { st.speed = b.dataset.speed; save(); syncControls(); if (clock.nextAt) scheduleNext(800); }
  if (b.dataset.riv) { st.rivals = +b.dataset.riv; save(); syncControls(); if (game) { if (st.mode === 'cantina') { for (const r of active()) for (const i of game.called) { const s = r.tabla.indexOf(i); if (s >= 0) r.marks.add(s); } game.claims = game.claims.filter((r) => active().includes(r)); drawRivals(true); active().forEach(rivalLooks); } else { settle(); drawRivals(true); } } }
  if (b.dataset.pat && b.dataset.pat !== st.pattern) setPattern(b.dataset.pat);
});
function setPattern(p) { st.pattern = p; save(); syncControls(); if (game && !game.over) settle(); else updateNear(); }
function setOpts(on) { const o = $('#opts'); if (o.hidden === !on) return; o.hidden = !on; $('#optT').setAttribute('aria-expanded', String(on)); if (on) o.querySelector('button:not([hidden])').focus({ preventScroll: true }); else if (o.contains(document.activeElement) || document.activeElement === document.body) $('#optT').focus({ preventScroll: true }); }
$('#optT').onclick = () => setOpts($('#opts').hidden);
$('#optX').onclick = () => setOpts(false);
let swallowT = -1e9;   // a tap on the table while the options are open only closes them
canvas.addEventListener('pointerdown', () => { if (!$('#opts').hidden) { setOpts(false); swallowT = performance.now(); } }, true);
const swallowed = () => performance.now() - swallowT < 700;
$('#voice').onclick = () => { st.voice = !st.voice; voice.on = st.voice; if (!st.voice) voice.stop(); save(); syncControls(); };
$('#auto').onclick = () => { st.auto = !st.auto; save(); syncControls(); if (st.auto && game) for (const s of missed()) markSlot(s); };
$('#full').onclick = () => { st.full = !st.full; save(); syncControls(); if (st.mode === 'cantina') { setOpts(false); newPartida(); } };
const again = () => { if (st.mode === 'bloque' && lastBlock) setupBlockPartida(lastBlock, { fresh: true }); else newPartida(); };
$('#lot').onclick = () => (game && game.over ? again() : claim());
$('#newt').onclick = () => { setOpts(false); again(); };
$('#again').onclick = () => {
  if (st.mode === 'cantina') { newPartida(); return; }
  const next = $('#again').dataset.next; hideWin(); if (next) { st.pattern = next; save(); syncControls(); settle(); }
  if (rollover) { const b = rollover; rollover = null; setupBlockPartida(b, { rolled: true }); } else drainCalls();
};
$('#wintable').onclick = () => { hideWin(); updateNear(); $('#lot').focus({ preventScroll: true }); };
$('#winsave').onclick = () => saveTabla();
$('#chave').onclick = () => { if (callerSlot >= 0) markSlot(callerSlot); };
$('#rwinX').onclick = hideRival;
$('#deckbtn').onclick = () => { setOpts(false); openDeck(); };
$('#nextblock').onclick = () => feed.next();
// photo: the table without buttons, saved as an image
function setPhoto(on) { document.body.classList.toggle('photo', on); $('#shot').hidden = !on; setOpts(false); if (on) $('#shSave').focus(); }
$('#photo').onclick = () => setPhoto(true);
$('#shOut').onclick = () => setPhoto(false);
$('#shSave').onclick = async () => {
  const c = await grabFrame(THREE, renderer, post), x = c.getContext('2d'), u = Math.max(0.8, Math.min(c.width, c.height) / 900), pad = 30 * u;
  const g = x.createLinearGradient(0, c.height - 120 * u, 0, c.height); g.addColorStop(0, '#05060c00'); g.addColorStop(1, '#05060ce0'); x.fillStyle = g; x.fillRect(0, c.height - 120 * u, c.width, 120 * u);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#EAEEF7'; x.font = `${34 * u}px Anton, Impact, sans-serif`; x.fillText('LOTERÍA DE BLOQUES', pad, c.height - pad); x.font = `600 ${15 * u}px "Geist Mono", monospace`; x.fillStyle = '#F5B83D'; x.textAlign = 'right'; x.fillText('Lu Ambriz · luambriz.ar.io', c.width - pad, c.height - pad);
  const ok = await saveImage(c, 'loteria-de-bloques-mesa.png', 'Lotería de bloques · Lu Ambriz'); if (ok !== null) toast(t(ok ? 'saved' : 'saveErr'));
};
async function switchMode() {
  setupSeq++; clock.nextAt = 0; setOpts(false); if (!started) return;
  if (st.mode === 'bloque') { $('#nextblock').hidden = blockStatus !== 'sim'; if (lastBlock) setupBlockPartida(lastBlock); }
  else { $('#nextblock').hidden = true; newPartida(); }
}
$('#go').onclick = async () => {
  sfx.on = st.sound; if (st.sound) sfx.unlock(); voice.on = st.voice;
  $('#intro').classList.add('gone'); started = true; if (EXHIBIT) awake();
  if (!EXHIBIT) setTimeout(() => tipsBox.maybe(), 1500);
  if (st.mode === 'bloque') { $('#nextblock').hidden = blockStatus !== 'sim'; if (lastBlock) await setupBlockPartida(lastBlock); } else await newPartida();
};
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ' && started) { e.preventDefault(); if (!winOn()) $('#lot').click(); }
  else if (e.key === 'u' || e.key === 'U') setPhoto(!document.body.classList.contains('photo'));
  else if (e.key === 'Escape') {
    if (tipsBox.isOpen()) tipsBox.close(); else if (document.body.classList.contains('photo')) setPhoto(false); else if (!$('#opts').hidden) setOpts(false); else if (panelOpen()) closePanel(); else if ($('#deckview').classList.contains('on')) closeDeck();
    else if (winOn()) (st.mode === 'bloque' ? $('#again') : $('#wintable')).click(); else toSite('close');
  }
  else if (panelOpen() || winOn() || $('#deckview').classList.contains('on') || !$('#opts').hidden) return;
  else if (e.key.startsWith('Arrow') && started && game) { e.preventDefault(); kbMove({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]); }
  else if (e.key === 'Enter' && started && kb >= 0) markSlot(kb);
  else if ((e.key === 'i' || e.key === 'I') && started && kb >= 0 && tabla3d[kb]) inspect(tabla3d[kb]);
  else if ((e.key === 'n' || e.key === 'N') && started) $('#newt').click();
  else if ((e.key === 'b' || e.key === 'B') && started) openDeck();
});

// pointer: hover glow, click = bean, double click = the proof
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let hover = null;
function pick(ev) {
  const r = canvas.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const objs = [...tabla3d, ...pile3d.slice(-1), shown].filter(Boolean).flatMap((c) => [c.front, c.back]);
  const hit = ray.intersectObjects(objs, false)[0];
  return hit ? hit.object.userData.card : null;
}
canvas.addEventListener('pointermove', (e) => { if (!started || e.pointerType === 'touch') return; const c = pick(e); if (c !== hover) { if (hover && hover.gl) hover.gl.h = 0; hover = c; if (c && c.gl && !game.marks.has(c.slot)) c.gl.h = 1; canvas.style.cursor = c ? 'pointer' : 'default'; } });
let clickT = null, pressT = null, pressed = false, pressAt = null;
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
  const act = () => { if (winCards) { inspect(c); return; } if (c.slot != null) markSlot(c.slot); else inspect(c); };
  if (c.slot != null && game.called.has(c.idx) && !game.marks.has(c.slot) && !winCards) { act(); return; }   // a card that was called: the bean lands at once
  clickT = setTimeout(act, 230);
});
canvas.addEventListener('dblclick', (e) => { if (!started || swallowed()) return; clearTimeout(clickT); const c = pick(e); if (c && c !== inspected) inspect(c); });

// inspect: the card lifts and turns over to show its proof
let inspected = null, inspectRestore = null;
function homeOf(cd) {
  if (winCards && winCards.cards.includes(cd)) return { p: cd.pose.p.clone(), q: cd.pose.q.clone(), s: cd.pose.s, near: 1 };
  if (cd.slot != null && tabla3d[cd.slot] === cd) return { p: slotPos(cd.slot), q: Q_UP.clone(), s: 1, near: 0 };
  if (cd === shown) { const ps = showPose(); return { p: ps.p, q: ps.q, s: ps.s, near: 1 }; }
  return cd.target ? { p: cd.target.p.clone(), q: cd.target.q.clone(), s: cd.target.s, near: 0 } : { p: cd.g.position.clone(), q: cd.g.quaternion.clone(), s: cd.g.scale.x, near: 0 };
}
function inspectPose() {   // in front of the viewer, centered in the part of the screen the proof panel leaves free
  const wide = innerWidth > 760, side = wide ? Math.min(520, innerWidth) : 0, sheet = wide ? 0 : Math.min(innerHeight * 0.44, 390), visW = innerWidth - side, visH = innerHeight - sheet - 60;
  const hp = Math.max(120, Math.min(0.84 * visH, 0.84 * visW * (CARD_H / CARD_W), 0.66 * innerHeight)), ps = poseAt(visW / 2, 60 + visH / 2, hp, 0.55);
  return { p: ps.p, q: ps.q.multiply(Q_FLIP), s: ps.s };
}
function sendHome() {   // the open card goes back to its place, then shows its back again
  const cd = inspected, r = inspectRestore; inspected = null; inspectRestore = null;
  if (!cd || !r) return; const up = !!r.near; cd.held(up);
  moveCard(cd, r.p, 0.45, { lift: 0.08, q: r.q, s: r.s, near: r.near }).then((ok) => { if (ok && inspected !== cd) { cd.proof(false); cd.idle = up; } });
}
async function inspect(cd) {
  if (!cd || !cd.g || !cd.g.parent || inspected === cd) return;
  if (inspected) sendHome();
  inspected = cd; inspectRestore = homeOf(cd); cd.idle = false; cd.held(true);
  fillPanel(cd.c); cd.proof(true); paused = true;
  const ip = inspectPose();
  await moveCard(cd, ip.p, 0.5, { lift: 0.1, q: ip.q, s: ip.s });
}
function openCard(c) { if (inspected) sendHome(); fillPanel(c); paused = true; }
function closeInspect() { if (panelOpen()) closePanel(); else afterPanelClose(); }
let panelCard = null;
function afterPanelClose() {
  panelCard = null; document.body.classList.remove('reading');
  sendHome();
  if (paused && !$('#deckview').classList.contains('on')) resume();
}
function fillPanel(c) {
  const live = siteLive(), tip = (live && live.tip) || (lastBlock && blockStatus === 'live' ? lastBlock.height : null);
  const [name, sub] = cardTitle(c, st.lang), suit = SUIT[c.suit];
  const tags = `<span class="tag l-${layerOf(c)}">${esc(st.lang === 'es' ? suit.es : suit.en)}</span>` + (c.ser ? `<span class="tag">${esc(c.ser)}</span>` : '') + (album.has(c.k) ? `<span class="tag got">${esc(t('mine'))}</span>` : '');
  const recs = (c.rec || []).map((r) => esc(recText(r, st.lang))).join(' · ');
  const note = noteOf(c, st.lang), gif = /\.gif$/i.test(c.art);
  const html = `<div class="dmedia" id="pface">${gif ? `<img class="px" src="${esc(c.art)}" width="${c.aw}" height="${c.ah}" alt="${esc(name)}">` : ''}</div><p class="kick">${no(c.n)} · ${esc(idLine(c, st.lang))}</p><h2>${esc(name)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="tags">${tags}</div>`
    + (recs ? `<p class="rec"><b>★</b> ${recs}</p>` : '') + dispHtml(c, st.lang, live && live.disp) + factsHtml(proofRows(c, st.lang, tip))
    + (note ? `<p class="note">${esc(note)}</p>` : '') + `<div class="acts"><button class="pbtn primary" id="pWork">${esc(t('toWork'))}</button></div>`;
  const el = openPanel(html, { onClose: afterPanelClose, kind: t('proofOf'), lang: st.lang, peek: !!inspected && innerWidth <= 760 }); document.body.classList.add('reading');
  if (!gif) { const f = face(c.n - 1, 300, 420); f.style.width = '210px'; f.style.height = 'auto'; el.querySelector('#pface').appendChild(f); }
  el.querySelector('#pWork').onclick = () => toSite('work', { k: c.k });
  panelCard = c;
}
function relabelAll() {
  for (const cd of [...tabla3d, ...pile3d, shown]) if (cd) cd.relabel();
  if (shown && $('#caller').classList.contains('on')) { const h = game && game.history.length ? game.history[game.history.length - 1].block : null; setCaller(shown.c, h, callerSlot); }
  if (winOn() && winCards) { const p = winCards.pic; $('#win h2').textContent = t('win'); $('#winplace').textContent = active().length ? t('place', p.place) : ''; $('#wininfo').textContent = [t(st.pattern), t('wonAt', p.at)].join(' · '); $('#winsave').textContent = t(canShare() ? 'shareT' : 'saveT'); $('#wintable').textContent = t('seeTable'); const n = $('#again').dataset.next; $('#again').textContent = st.mode === 'cantina' ? t('again') : n ? t('keepOn', t(n)) : t('seeTable'); }
  if (panelCard) fillPanel(panelCard);
}
let kb = -1;
function kbMove(d) {
  if (!game || !d) return;
  if (kb < 0) kb = 0; else { const x = kb % 4, y = (kb / 4) | 0; kb = Math.max(0, Math.min(3, y + d[1])) * 4 + Math.max(0, Math.min(3, x + d[0])); }
  tabla3d.forEach((cd, i) => { if (cd) cd.gl.f = i === kb ? 1 : 0; });
  const idx = game.tabla[kb]; if (idx == null) return;
  $('#say').textContent = `${kb + 1}: ${cardTitle(deck[idx], st.lang)[0]}${game.marks.has(kb) ? ' ✓' : game.called.has(idx) ? t('called1') : ''}`;
}
function applyIntro() {
  $('#iEye').textContent = t('eye'); $('#iLede').textContent = t('lede'); $('#iHow').textContent = t('how'); $('#iCredit').textContent = t('credit');
  const q = DK && DK.lotNote && DK.lotNote[st.lang], bq = $('#iQuote');
  if (q) { const m = q.match(/^(“[^”]+”)\s*(.*)$/); bq.hidden = false; bq.querySelector('p').textContent = m ? m[1] : q; bq.querySelector('footer').textContent = (m && m[2]) || 'Lu Ambriz'; }
  if (!started && typeof deck !== 'undefined' && loaded >= deck.length && $('#go').disabled === false) $('#go').textContent = t('start');
}

// ------------------------------------------------------------ the deck, and your album in it
let deckFilter = 'all';
function buildDeckView() {
  const has = (c) => album.has(c.k), chips = [['all', t('all'), deck.length], ['mine', t('mine'), album.size], ['missing', t('missing'), deck.length - album.size], ...Object.entries(SUIT).map(([k, s]) => [k, st.lang === 'es' ? s.es : s.en, deck.filter((c) => c.suit === k).length])];
  $('#dfilters').innerHTML = chips.map(([k, l, n]) => `<button data-f="${k}" aria-pressed="${k === deckFilter}" style="--suit:${SUIT[k] ? SUIT[k].c : '#EAEEF7'}">${esc(l)} <span>${n}</span></button>`).join('');
  const grid = $('#dgrid'); grid.replaceChildren(); let shownN = 0;
  for (const c of deck) {
    if (deckFilter === 'mine' ? !has(c) : deckFilter === 'missing' ? has(c) : deckFilter !== 'all' && c.suit !== deckFilter) continue; shownN++;
    const b = document.createElement('button'), on = !!(game && game.called.has(c.n - 1)); b.className = 'dcard'; b.setAttribute('aria-label', `${no(c.n)} ${cardTitle(c, st.lang)[0]}${on ? t('called1') : ''}${has(c) ? '. ' + t('mine') : ''}`);
    b.appendChild(face(c.n - 1, 192, 269)); b.classList.toggle('called', on); if (has(c)) { const i = document.createElement('i'); i.className = 'bean'; b.appendChild(i); }
    b.onclick = () => openCard(c);
    grid.appendChild(b);
  }
  $('#dempty').textContent = shownN ? '' : t(deckFilter === 'mine' ? 'albumEmpty' : 'albumAll');
}
$('#dfilters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; deckFilter = b.dataset.f; buildDeckView(); $(`#dfilters [data-f=${deckFilter}]`).focus(); });
function openDeck() { buildDeckView(); $('#deckview').classList.add('on'); paused = true; $('#dclose').focus(); }
function closeDeck() { if (!$('#deckview').classList.contains('on')) return; $('#deckview').classList.remove('on'); $('#dgrid').replaceChildren(); if (!inspected && !panelOpen()) resume(); }
function resume() {
  paused = false;
  if (rollover && st.mode === 'bloque' && started && !winOn()) { const b = rollover; rollover = null; setupBlockPartida(b, { rolled: true }); return; }
  if (clock.nextAt) scheduleNext(Math.max(1200, clock.nextAt - clock.t)); drainCalls();
}
$('#dclose').onclick = closeDeck;
onPause((on) => { away = on; if (on) { sfx.on = false; voice.on = false; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } renderer.setAnimationLoop(null); } else { sfx.on = st.sound; voice.on = st.voice; last = performance.now(); renderer.setAnimationLoop(frame); drainCalls(); } });
async function awake() { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed here */ } }
let stirT = 0;   // exhibition mode: the buttons show while someone moves the pointer or touches the screen
if (EXHIBIT) { const stir = () => { document.body.classList.add('stir'); clearTimeout(stirT); stirT = setTimeout(() => document.body.classList.remove('stir'), 4000); }; document.body.classList.add('exhibit'); addEventListener('pointermove', stir); addEventListener('pointerdown', stir); addEventListener('keydown', stir); document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); }); }

// ------------------------------------------------------------ frame loop
let last = performance.now();
quality = qualityGuard(renderer);
const dbg = debugPanel(renderer, () => ({ cards: deck.length, mode: st.mode, called: game ? game.called.size + ' / ' + game.order.length : '-', backend: FORCE_WEBGL ? 'WebGL 2 (forced)' : 'WebGPU first' }));
const mouse = new THREE.Vector2(), lean = new THREE.Vector2(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function frame(now) {
  const real = Math.min(0.25, (now - last) / 1000), dt = Math.min(0.05, real); last = now;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; if (now < tw.t0) continue;
    const k = Math.min(1, (now - tw.t0) / (tw.dur * 1000)); tw.fn(k);
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  tick(real); stepConfetti(dt); updatePace(now);
  const s = now / 1000; lean.x += (mouse.x - lean.x) * Math.min(1, dt * 6); lean.y += (mouse.y - lean.y) * Math.min(1, dt * 6);
  if (!STILL && L.camPos) {
    camera.position.set(L.camPos.x + Math.sin(s * 0.23) * 0.012 + lean.x * 0.04, L.camPos.y + Math.sin(s * 0.31) * 0.008, L.camPos.z + lean.y * 0.024);
    camera.lookAt(L.target);
  }
  // held cards lean with the pointer, so the foil catches the light
  for (const cd of winCards ? winCards.cards : [shown]) if (cd && cd.idle && cd !== inspected) { const o = cd.slot || 0, ps = cd.pose; if (ps) { if (STILL) _e.set(0, 0, 0); else _e.set((L.tall ? 0 : -lean.y * 0.42) + Math.sin(s * 0.9 + o) * 0.045, (L.tall ? 0 : lean.x * 0.62) + Math.sin(s * 0.63 + o * 0.7) * 0.085, 0); cd.g.quaternion.copy(ps.q).multiply(_q.setFromEuler(_e)); } }
  for (const cd of tabla3d) if (cd && cd.gl && !cd.pose) { const g = cd.gl, v = cd === inspected ? 0 : Math.max(g.h * 0.28, g.f * 0.5, g.p, g.n * (STILL ? 0.2 : 0.16 + 0.12 * Math.sin(s * 3.2))); cd.u.glow.value += (v - cd.u.glow.value) * Math.min(1, dt * 14); }
  spot.intensity = KEY * (1 - dimNow * 0.88) * (1 + (STILL ? 0 : Math.sin(s * 7.3) * 0.012 + Math.sin(s * 2.1) * 0.016));
  if (started && !QP.get('pr')) quality(now);
  post.render();
  dbg();
}
addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); });
addEventListener('resize', () => {
  renderer.setPixelRatio(prNow()); layout();
  if (!game) return;
  const snap = (cd, p, q, s) => { cd.anim = (cd.anim || 0) + 1; cd.g.position.copy(p); cd.g.quaternion.copy(q); cd.g.scale.setScalar(s); cd.target = { p: p.clone(), q: q.clone(), s }; if (cd.pose) cd.pose = cd.target; };
  tabla3d.forEach((cd, i) => { if (cd && cd !== inspected && !(winCards && winCards.cards.includes(cd))) snap(cd, slotPos(i), Q_UP, 1); });
  pile3d.forEach((cd, i) => { if (cd !== inspected) snap(cd, new THREE.Vector3(L.pile.x + Math.sin(i * 7) * 0.015, 0.0012 + i * 0.0016, L.pile.z + Math.cos(i * 5) * 0.015), Q_UP.clone().premultiply(yaw(Math.sin(i * 3) * 0.25)), 1); });
  if (shown && shown !== inspected) { const ps = showPose(); snap(shown, ps.p, ps.q, ps.s); if (!busy) { shown.idle = true; shown.u.near.value = winOn() ? 0 : 1; } }
  if (winCards) for (const s of winCards.slots) { const i = beanState.findIndex((x) => x.slot === s); if (i >= 0) { beanState[i].y = beanState[i].pos.y; beanState[i].pos.y = -2; setBean(i); } }
  if (inspected) { const ip = inspectPose(); snap(inspected, ip.p, ip.q, ip.s); inspectRestore = homeOf(inspected); }
});

const tipsBox = makeTips('loteria', () => t('tips'), () => st.lang);
layout();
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
if (EXHIBIT) $('#go').click();
window.__lu = { fitCaller, setCaller, updateStrip, updateNear, lang: () => st.lang, st, deck, L, clock, stats, album, imgs, beans: () => beanState, beanMesh: beans, game: () => game, active, callNext, claim, newPartida, markSlot, inspect, closeInspect, tabla: () => tabla3d, pile: () => pile3d, shownCard: () => shown, winCards: () => winCards, slotPos, onTable, inView, toGo, lineOf, doneAt, rivalLooks, drawTablaPicture, quoteOf, setDim, snapshot: () => grabFrame(THREE, renderer, post), state: () => ({ inspected: inspected ? inspected.idx : null, paused, busy, away, blockQ: blockQ.length, rollover: rollover ? rollover.height : null, panel: panelOpen(), mode: st.mode, started, win: winOn(), running: running() }), proofOn: (cd) => cd.back.material !== backMat, feed: () => feed, lastBlock: () => lastBlock, stop: () => renderer.setAnimationLoop(null), frame: () => frame(performance.now()) };
