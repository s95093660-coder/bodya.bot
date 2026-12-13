// «Линия Тук-Тук» — реконструкция по референсу. window.frame(t) → dataURL кадра 9:16
import * as THREE from './vendor/three.module.min.js';
import { makeSprite } from './chars2d.js';
import { buildSky, buildCanyon, makeTrack, makeTrestle, makeCrane, makeBunting, makeLoco, makeCar, makeSmoke, buildStation, buildStationExt, buildCarInterior, makeWeatherBox, makeCaliper, makeCoin, makePaper, makeUmbrella, makeArchBridge, puff, buildEnvMap } from './world3d.js';
import { R, canvasTex } from './tex.js';

const GW = 720, GH = 1280;
const glc = document.getElementById('g'), out = document.getElementById('c'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => sm((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const env = t => { const e = TL.env.narr; return e[Math.floor(t * 30)] || 0; };
const lerpC = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);

// ---------- сцена ----------
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x9ab8ea, 350, 3400);
const sky = buildSky(scene); scene.environment = buildEnvMap(renderer); scene.environmentIntensity = 0.6;
const C = buildCanyon(scene);
const TR = makeTrack({ z0: 40, z1: -560, seg: 12, gap: 0.05, bed: 'ballast', pebbles: [14, -24] }); scene.add(TR.g);
const RX = -40; // соперники: эстакада
const A = makeTrestle({ x: RX, z0: 60, z1: -560, lamps: true }); scene.add(A.g);
const B = makeTrestle({ x: RX, z0: -20, z1: -100, lamps: false }); scene.add(B.g);
const Btow = []; for (const [z, h] of [[-118, 1], [-150, 0.7], [-182, 0.45]]) { const t = A.towers[0].clone(); t.position.set(RX, -1.8 - (1 - h) * 40, z); scene.add(t); Btow.push(t); }
const crane = makeCrane(); scene.add(crane.g);
const bunt = [makeBunting(10), makeBunting(10)]; bunt.forEach(b => scene.add(b));
const beam = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.6, metalness: 0.3 }); const b = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 0.4), m); b.castShadow = true; beam.add(b); const f = new THREE.Mesh(new THREE.BoxGeometry(14, 0.06, 0.7), m); f.position.y = 0.2; beam.add(f); f.castShadow = true; const f2 = f.clone(); f2.position.y = -0.2; beam.add(f2); } scene.add(beam);
const ST = buildStation(scene); ST.position.set(0, 0, 3000);
const SX = buildStationExt(scene); SX.position.set(-1100, -3, -300);
const CI = buildCarInterior(scene); CI.position.set(100, 0, 3000);
const WB = makeWeatherBox(); WB.g.position.set(2.7, 0.02, -9.2); WB.g.rotation.y = -0.35; scene.add(WB.g);
const cal = makeCaliper(); scene.add(cal.g);
const coin = makeCoin(); scene.add(coin);
const paper = makePaper(); scene.add(paper);
const arm3 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), new THREE.MeshBasicMaterial({ color: 0x141010 })); scene.add(arm3);
const UMB = makeUmbrella(); UMB.g.position.set(RX + 1.9, 0, -44); UMB.g.rotation.y = 0.5; scene.add(UMB.g);
const ARCH = makeArchBridge(); ARCH.g.position.set(-300, 0, -600); scene.add(ARCH.g);
// окно вагона (для крупного плана пассажира)
const WIN = new THREE.Group(); WIN.position.set(200, 0, 3000); scene.add(WIN);
{ const wt = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#8A4A2A'; x.fillRect(0, 0, w, h); for (let X = 0; X < w; X += 40) { x.fillStyle = `rgba(0,0,0,${0.12 + R(X) * 0.12})`; x.fillRect(X, 0, 4, h); }
    x.fillStyle = '#5a2a14'; x.fillRect(0, 0, w, 90); x.fillStyle = '#2E6A3A'; x.fillRect(0, 0, w, 50); x.fillStyle = '#D9A83A'; x.beginPath(); x.arc(w / 2, 45, 40, 0, 7); x.fill();
    x.fillStyle = '#3a1a0c'; x.beginPath(); x.roundRect(250, 220, 524, 640, [262, 262, 10, 10]); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.roundRect(290, 260, 444, 580, [222, 222, 6, 6]); x.fill(); x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#5a2a14'; x.fillRect(220, 850, 584, 40); }, { srgb: true });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: 0.5, roughness: 0.7 })); wall.position.set(0, 2, 0); WIN.add(wall);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ color: 0x5a1a1a, roughness: 1 })); inside.position.set(0, 2, -2.2); WIN.add(inside);
  const seatB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: 0.9 })); seatB.position.set(0, 1.4, -1.6); WIN.add(seatB);
  const lamp = new THREE.PointLight(0xffd8a0, 6, 6, 1.5); lamp.position.set(0.8, 3, -0.8); WIN.add(lamp); }
// поезда
function makeTrain(kinds) { const g = new THREE.Group(); const loco = makeLoco(); g.add(loco.g); const cars = kinds.map(k => makeCar(k)); cars.forEach(c => g.add(c.g)); const smoke = makeSmoke(36); scene.add(g, smoke.g); return { g, loco, cars, smoke }; }
const TA = makeTrain(['red', 'red']), TB = makeTrain(['gold', 'gold']), TS = makeTrain(['red', 'red', 'red']);
const steam = makeSmoke(24, 0xffffff); scene.add(steam.g);
// персонажи (плоские)
const S = {}; for (const k of ['ENG', 'BOSS', 'RICH', 'COND', 'PASS', 'READER', 'COWBOY', 'W1', 'W2', 'W3']) { S[k] = makeSprite(k, 1.85); S[k].P = {}; scene.add(S[k].g); }
// свет
const sun = new THREE.DirectionalLight(0xfff0dc, 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xa8c8f8, 0xc87048, 1.1); scene.add(hemi);
const fillL = new THREE.DirectionalLight(0xb8c8ff, 0.8); scene.add(fillL, fillL.target);
const SUN_D = V(-0.45, 0.75, 0.5).normalize();
function light(mode, c, size = 16) {
  const sc = sun.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = 300; sc.updateProjectionMatrix();
  const dir = mode === 'sunset' ? V(-0.2, 0.18, -1).normalize() : SUN_D;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, 120); fillL.target.position.copy(c); fillL.position.copy(c).add(V(5, 3, 8));
  if (mode === 'sunset') { sun.color.set(0xff9a50); sun.intensity = 3.4; hemi.color.set(0xd890c0); hemi.groundColor.set(0x5a2e6a); hemi.intensity = 1.0; fillL.color.set(0x9a80ff); scene.fog.color.set(0xe8a8a0); scene.fog.near = 200; scene.fog.far = 1800; }
  else if (mode === 'in') { sun.intensity = 0.6; hemi.color.set(0xfff0e0); hemi.groundColor.set(0x8a4a3a); hemi.intensity = 1.6; scene.fog.near = 1e5; scene.fog.far = 2e5; fillL.color.set(0xffe8d0); }
  else { sun.color.set(0xfff0dc); sun.intensity = 3.0; hemi.color.set(0xa8c8f8); hemi.groundColor.set(0xc87048); hemi.intensity = 1.1; fillL.color.set(0xb8c8ff); scene.fog.color.set(0x9ab8ea); scene.fog.near = 350; scene.fog.far = 3400; }
}
const cam = new THREE.PerspectiveCamera(45, GW / GH, 0.02, 7000);
let CT = 0;
function setCam(p, l, fov = 45, roll = 0, hk = 1) { const d = p.distanceTo(l), h = 0.004 * Math.min(d, 20) * hk; p = p.clone().add(V(Math.sin(CT * 1.1) * h, Math.sin(CT * 1.7 + 1) * h * 0.7, 0)); l = l.clone().add(V(Math.sin(CT * 0.9 + 2) * h * 0.6, Math.sin(CT * 1.3) * h * 0.5, 0)); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); if (roll) cam.rotateZ(roll); cam.fov = fov; cam.updateProjectionMatrix(); }
const vlerp = (a, b, k) => a.clone().lerp(b, k);
const shakeV = (t, k) => V(Math.sin(t * 61) * k, Math.sin(t * 47 + 1) * k, Math.sin(t * 53 + 2) * k);

// ---------- помощники ----------
function put(k, x, z, P = {}, y = 0, o = {}) { const s = S[k]; s.g.visible = true; s.g.position.set(x, y, z); s.P = P; s.full = !!o.full; s.sh.visible = o.shadow !== false && !P.sit; return s; }
const blink = (t, off = 0) => { const p = (t + off) % 3.1; return p < 0.13; };
function face(t, f, off = 0) { const g = { ...f }; if (blink(t, off) && (g.eyes === undefined || g.eyes === 'dot')) g.eyes = 'closed'; return g; }
function walk(ph, a = 0.42) { const s = Math.sin(ph), c = Math.cos(ph); return { legL: [s * a, Math.max(0, -c) * 0.7], legR: [-s * a, -Math.max(0, c) * 0.7 * 0 + Math.max(0, c) * 0.7], armL: [0.22 - s * 0.45, -0.15], armR: [0.22 + s * 0.45, -0.15], bob: -Math.abs(s) * 10 }; }
const talkM = (t, base = 'line', open = 'open') => env(t) > 0.35 ? (Math.floor(t * 12) % 2 ? open : 'o') : base;
// поезд: голова (перед) в точке zf, едет к +z; latFn(z) — боковой сдвиг пути
const tmp = new THREE.Object3D();
function placeTrain(T, x, y, zf, t, o = {}) {
  T.g.visible = true; T.smoke.g.visible = true; const lat = o.lat || (() => 0), pos = [];
  const items = [[T.loco, 4.9, 3.8], ...T.cars.map(c => [c, 5.9, 5.9])]; let z = zf;
  items.forEach(([it, fr, bk], i) => { const zc = z - fr; const a = Math.atan2(lat(zc + 2) - lat(zc - 2), 4); it.g.position.set(x + lat(zc), y + (o.bump ? o.bump(zc, i) : 0), zc); it.g.rotation.set(0, a, 0); z = zc - bk - 0.45; pos.push(it.g); });
  [T.loco, ...T.cars].forEach(it => it.wheels.forEach(w => w.rotation.x = -(o.speed || 0) * t / 0.6));
  T.g.updateMatrixWorld(true); const src = T.loco.g.localToWorld(T.loco.g.userData.stack.clone());
  T.smoke.update(src, t, V(0, 1, -0.15), V(0.3, 0.1, -(o.speed || 0) * 0.06 - 0.2), o.smoke ?? 1);
  return pos;
}
const RAILC = { cold: [0x7a5a48, 0xb8aca4], violet: 0x8a3ae0, pink: 0xff4ac0, yellow: 0xffe040, orange: 0xff8a30 };
function railHeat(trk, k) { // k: 0 холодный → 1 фиолет → 2 розовый → 3 жёлтый
  let col; if (k <= 1) col = lerpC(0x000000, RAILC.violet, k); else if (k <= 2) col = lerpC(RAILC.violet, RAILC.pink, k - 1); else col = lerpC(RAILC.pink, RAILC.yellow, k - 2);
  trk.heat(k <= 0 ? 0 : 0.25 + Math.min(1, k) * 0.35, col); trk.headM.color.set(k > 0.2 ? lerpC(0xb8aca4, col, Math.min(1, k)) : 0xb8aca4); trk.railM.color.set(k > 0.2 ? lerpC(0x7a5a48, col, 0.5 * Math.min(1, k)) : 0x7a5a48);
}
const SPARKS = []; // [x,y,z,t0]
const JZ = 4, WZ = -8;

// ---------- шоты ----------
const SHOTS = [
  // 1. Инженер пилит зазор, из глубины идёт поезд
  [0, 2.3, (t, u) => {
    const saw = Math.sin(t * 13);
    put('ENG', -1.0, JZ - 0.2, { crouch: 1, prop: 'saw', sawA: 0.35 + saw * 0.04, armR: [1.0 + saw * 0.25, -0.9 - saw * 0.3], armL: [0.6, -1.2], face: face(t, { eyes: t > 1.2 ? 'smug' : 'dot', mouth: t > 1.3 ? 'smile' : 'line', lookX: t > 1.2 ? 0.3 : -0.4, lookY: 0.2 }) });
    placeTrain(TA, 0, 0.3, -150 + t * 9, t, { speed: 9 });
    setCam(V(-0.1, 0.65, JZ + 3.3 - u * 0.4), V(-1.4, 0.9, JZ - 10), 50);
    return { focus: V(0, 0, JZ), size: 10 };
  }],
  // 2. Инженер у оранжевой стены
  [2.3, 3.3, (t, u) => {
    put('ENG', 4.1, -2.2, { armL: [0.55, -1.7], armR: [0.55, -1.7], face: face(t, { eyes: 'smug', mouth: 'smile', brow: -0.2, lookX: 0.2 }) });
    setCam(V(1.7, 1.0, 0.4 - u * 0.3), V(4.4, 1.0, -2.6), 42);
    return { focus: V(5, 0, -2), size: 8 };
  }],
  // 3. Идёт вдоль пути: стена справа, пропасть слева
  [3.3, 4.2, (t, u) => {
    put('ENG', 1.7, lerp(-16, -14.2, u), { ...walk(t * 9), face: face(t, { eyes: 'dot', mouth: 'line', lookX: 0.3 }) });
    setCam(V(-1.4, 1.5, -8), V(1.2, 1.1, -18), 52);
    return { focus: V(1, 0, -15), size: 12 };
  }],
  // 4. Мимо проносится паровоз №7
  [4.2, 5.0, (t, u) => {
    put('ENG', 2.0, 0.6, { armL: [0.2, -0.1], armR: [0.2, -0.1], face: { eyes: 'wide', mouth: 'o', lookX: -0.8 }, lean: -0.08 });
    placeTrain(TA, 0, 0.3, lerp(-14, 9, u), t, { speed: 26 });
    const whip = seg(t, 4.75, 5.0);
    const p = V(2.6, 1.55, 2.4), l = V(lerp(0, 3.8, whip), 1.8, lerp(-14, 0, whip));
    setCam(p.add(shakeV(t, 0.03)), l, 48);
    return { focus: V(0, 0, 0), size: 12, mblur: whip > 0 ? 3 : 0 };
  }],
  // 5. Пропасть: строятся две эстакады
  [5.0, 8.4, (t, u) => {
    Btow.forEach((tw, i) => { tw.visible = true; tw.position.y = -1.8 - (1 - [1, 0.75, 0.5][i]) * 40 - (1 - seg(t, 5.2 + i * 0.6, 7.6)) * 12; });
    crane.g.visible = true; crane.g.position.set(RX + 1.2, 0, -96); crane.jib.rotation.y = 0.6 + Math.sin(t * 0.6) * 0.3;
    put('W1', RX + 0.6, -92, { ...walk(t * 7), face: { eyes: 'dot', mouth: 'line' } });
    put('W2', RX - 1.4, -88, { armL: [2.4, 0.3], armR: [2.2, 0.2], face: { eyes: 'dot', mouth: 'line' } });
    const k = sm(u);
    setCam(V(lerp(-6, -12, k), lerp(14, 9, k), lerp(-10, -30, k)), V(RX - 2, lerp(-24, -6, k), -120), 55);
    return { focus: V(RX, 0, -90), size: 40, hide: ['A'], show: ['B'] };
  }],
  // 6. Рабочий на балке, вид сверху
  [8.4, 9.5, (t, u) => {
    beam.visible = true; beam.position.set(RX + 4, -0.3, -104); beam.rotation.set(0, 0.7, 0);
    put('W3', RX + 3.2 + u * 0.7, -103.3 - u * 0.5, { ...walk(t * 6, 0.3), face: { eyes: 'dot', mouth: 'line', lookY: 0.6 } }, -0.1, { full: true, shadow: false });
    setCam(V(RX + 6.5, 9 - u * 1.5, -100), V(RX + 3.6, -2, -103.8), 50, 0.4);
    return { focus: V(RX + 3, 0, -104), size: 12, show: ['B'], hide: ['A'] };
  }],
  // 7. Нырок в пропасть
  [9.5, 10.8, (t, u) => {
    const k = sm(u), y = lerp(4, -170, k * k);
    setCam(V(RX + 10, y, -100 + k * 20), V(RX + 6, y - 40 - 60 * k, -150 + k * 40), 60, k * 0.6);
    return { focus: V(RX, 0, -100), size: 30, show: ['B'], hide: ['A'], mblur: 2, speed: 0.6 * k };
  }],
  // 8. Пролёт над пустыней к вокзалу
  [10.8, 11.9, (t, u) => {
    const k = sm(u * 0.9 + 0.1), z = lerp(-60, -270, k);
    setCam(V(-1100 + Math.sin(t) * 3, lerp(25, 6, k), z), V(-1100, 6, -320), 55, Math.sin(u * 3) * 0.04);
    placeTrain(TS, -1113, -2.7, -310 + t * 4, t, { speed: 4, smoke: 0.6 });
    return { focus: V(-1100, -3, -300), size: 60, mblur: 2, speed: 0.4 * (1 - u) };
  }],
  // 9. Вокзал: «FIRST LINE IN GETS IT ALL!», золото, Вандерголд подмигивает
  [11.9, 13.9, (t, u) => {
    put('RICH', 2.6, 3000 - 20.5, { armL: [0.25, -0.1], armR: [0.4, -0.3], prop: 'cane', face: { eyes: t > 12.95 && t < 13.6 ? 'wink' : 'smug', mouth: 'smile', lookX: 0.2 } });
    put('COND', -4.5, 3000 - 14, { face: { eyes: 'dot', mouth: 'line' } });
    const k = sm(u);
    setCam(V(lerp(3.0, 3.1, k), lerp(2.2, 1.6, k), 3000 - lerp(8, 16.6, k)), V(lerp(0.5, 2.5, k), lerp(4.5, 1.35, k), 3000 - lerp(34, 20.5, k)), lerp(55, 40, k));
    return { focus: V(0, 0, 2980), size: 30, light: 'in' };
  }],
  // 10. Бригада сидит на балке над пропастью
  [13.9, 16.2, (t, u) => {
    beam.visible = true; beam.position.set(-2, 7, -60); beam.rotation.set(0, 0, 0.12);
    const by = x => 7 + 0.2 + (x + 2) * 0.12;
    [['W1', -7.4], ['W2', -6.1], ['W3', -4.8], ['ENG', -2.6]].forEach(([k, x], i) => put(k, x, -60, { sit: 1, swing: Math.sin(t * 3 + i) * 0.15, face: face(t, k === 'ENG' ? { eyes: t > 15 ? 'smug' : 'dot', mouth: t > 14.8 ? 'grin' : 'smile', lookX: -0.3 } : { eyes: 'dot', mouth: i === 1 ? 'line' : 'smile', lookX: 0.4 }, i), armL: [0.3, -0.4], armR: [0.3, -0.4] }, by(x) - 0.35, { shadow: false }));
    setCam(V(-12.8 + u * 0.4, 7.6, -52.6), V(-4.9, 7.3, -60), 46);
    return { focus: V(-4, 7, -60), size: 14 };
  }],
  // 11. Начальник идёт по шпалам
  [16.2, 17.1, (t, u) => {
    put('BOSS', 0.05, lerp(-4.2, -2.6, u), { ...walk(t * 8, 0.35), prop: 'cane', face: face(t, { eyes: 'dot', mouth: 'frown', brow: 0.5 }) });
    setCam(V(0.15, 0.7, 0.9), V(0, 1.0, -4), 48);
    return { focus: V(0, 0, -5), size: 10 };
  }],
  // 12. Разглядывает зазор
  [17.1, 18.6, (t, u) => {
    put('BOSS', -0.05, JZ - 0.6, { lean: 0.32, armR: [0.5, -0.4], armL: [0.6, -1.4], face: { eyes: 'dot', mouth: 'frown', brow: 0.7, lookY: 1, lookX: 0.2 } });
    setCam(V(1.3, 0.5, JZ + 2.3 - u * 0.2), V(0.25, 0.7, JZ - 0.4), 46);
    return { focus: V(0.7, 0, JZ), size: 6 };
  }],
  // 13. Выпрямляется, позади инженер
  [18.6, 19.5, (t, u) => {
    put('BOSS', 0.45, JZ - 0.4, { lean: 0.32 * (1 - seg(t, 18.6, 18.95)), armL: [0.3, -0.2], armR: [0.4, -0.3], face: { eyes: 'dot', mouth: 'frown', brow: 0.9 } });
    put('ENG', -1.1, JZ - 2.2, { armL: [0.2, -0.1], armR: [0.2, -0.1], face: face(t, { eyes: 'dot', mouth: 'line', lookX: 0.5 }) });
    setCam(V(0.95, 1.0, JZ + 3.2), V(0, 0.95, JZ - 1.2), 46);
    return { focus: V(0, 0, JZ), size: 8 };
  }],
  // 14. Лицо багровеет, пар
  [19.5, 20.9, (t, u) => {
    const pk = seg(t, 19.65, 20.3);
    put('BOSS', 0.3, JZ - 0.2, { purple: pk, steam: pk > 0.5 ? (Math.sin(t * 9) + 1) / 2 : 0, armL: [0.3 + pk * 0.4, -0.6 * pk], armR: [0.35, -0.2], face: { eyes: 'dot', mouth: pk > 0.5 ? 'teeth' : 'frown', brow: 1 } });
    setCam(V(0.35, 1.05, JZ + 2.5 - u * 0.3), V(0.3, 1.0, JZ - 0.2), 38, 0, 1 + pk * 3);
    return { focus: V(0, 0, JZ), size: 6 };
  }],
  // 15. «Ты портишь мою дорогу!»
  [20.9, 23.0, (t, u) => {
    const sh = t < 22.3 ? 1 : 0;
    put('BOSS', 0.4, JZ + 0.4, { purple: 1, steam: (Math.sin(t * 9) + 1) / 2, lean: -0.06, armL: [1.6, -0.3], armR: [0.4, -0.3], face: { eyes: 'dot', mouth: env(t) > 0.3 ? 'open' : 'teeth', brow: 1, lookX: -0.6 } });
    put('ENG', 0.5, JZ - 0.45, { armL: [0.2, -0.1], armR: [0.2, -0.1], face: face(t, { eyes: 'smug', mouth: 'line', brow: -0.3, lookX: 0.6 }) });
    setCam(V(4.3, 1.05, JZ - 0.02).add(shakeV(t, 0.012 * sh)), V(-0.5, 0.95, JZ - 0.02), 40);
    return { focus: V(0, 0, JZ), size: 8 };
  }],
  // 16. «Но он не закрыл ни одного зазора» — от лица к зазору
  [23.0, 25.3, (t, u) => {
    put('ENG', 1.05, JZ - 0.3, { armL: [0.5, -1.7], armR: [0.5, -1.7], face: face(t, { eyes: 'smug', mouth: 'smile', brow: -0.2 }) });
    const k = seg(t, 23.9, 24.8);
    setCam(V(1.45, lerp(1.1, 1.0, k), JZ + lerp(2.6, 1.6, k)), V(lerp(1.05, 0.72, k), lerp(1.0, 0.2, k), JZ - lerp(0.3, 0.0, k)), lerp(42, 34, k));
    return { focus: V(0.7, 0, JZ), size: 6 };
  }],
  // 17. Соперники строят эстакаду: кран опускает рельс
  [25.3, 27.0, (t, u) => {
    crane.g.visible = true; crane.g.position.set(RX - 1.5, 0, -64); crane.jib.rotation.y = -0.4 + u * 0.3;
    put('W1', RX + 0.8, -50, { ...walk(t * 7, 0.3), armL: [2.6, 0.2], armR: [2.6, 0.2], face: { eyes: 'dot', mouth: 'line' } });
    put('W2', RX - 1.0, -52, { armL: [1.2, 0.6], armR: [1.2, 0.6], lean: 0.2, face: { eyes: 'dot', mouth: 'line', lookY: 0.6 } });
    bunt[0].visible = true; bunt[0].position.set(RX, 4.2, -56); bunt[0].rotation.y = PI / 2;
    setCam(V(RX + 1.6, lerp(2.6, 3.4, u), -40), V(RX - 1, lerp(4, 7, u), -62), 55);
    return { focus: V(RX, 0, -52), size: 16 };
  }],
  // 18. Рельсы встык, без зазора
  [27.0, 28.4, (t, u) => {
    put('COND', RX - 0.3, -50.6, { armL: [0.2, -0.1], armR: [0.9, -1.8], face: { eyes: 'smug', mouth: 'smile', lookX: 0.5 } });
    setCam(V(RX + 1.2, 0.55, -45.8 - u * 0.4), V(RX + 0.35, 0.65, -49.5), 46);
    return { focus: V(RX, 0, -48), size: 6, marker: 1 };
  }],
  // 19. Вандерголд идёт по готовой дороге
  [28.4, 29.6, (t, u) => {
    crane.g.visible = true; crane.g.position.set(RX - 1.5, 0, -64); crane.jib.rotation.y = -0.1;
    bunt.forEach((b, i) => { b.visible = true; b.position.set(RX, 4.2, -48 - i * 8); b.rotation.y = PI / 2; });
    put('RICH', RX + 0.1, lerp(-40, -38.6, u), { ...walk(t * 7, 0.3), prop: 'cane', face: { eyes: 'smug', mouth: 'smile' } });
    setCam(V(RX + 0.6, 1.5, -33), V(RX - 0.2, 2.0, -44), 50);
    return { focus: V(RX, 0, -40), size: 14 };
  }],
  // 20. Вагон VANDERGOLD скользит бесшумно
  [29.6, 30.6, (t, u) => {
    placeTrain(TB, RX, 0.3, lerp(-10, 26, u), t, { speed: 30, smoke: 0.5 });
    setCam(V(RX - 7.5, 2.4, -3), V(RX, 2.3, -6), 46);
    return { focus: V(RX, 0, -4), size: 16 };
  }],
  // 21. Внутри — чай
  [30.6, 31.8, (t, u) => {
    put('RICH', 100, 3000 - 5.25, { sit: 1, velvet: 1, prop: 'cup', armR: [1.9, 1.6], armL: [0.4, -0.6], face: { eyes: 'closed', mouth: 'smile' } }, 0.75 - 0.35, { shadow: false });
    setCam(V(100.3, 1.55, 3000 - 1.6 + u * 0.3), V(100, 1.3, 3000 - 5.4), 50);
    return { focus: V(100, 0, 2995), size: 8, light: 'in' };
  }],
  // 22. Вагон «RED CANYON» на нашей линии — трясёт
  [31.8, 32.6, (t, u) => {
    const zf = lerp(-2, 6, u) + 10, bump = (zc, i) => { const ph = ((zc + 5.5) % 12 + 12) % 12; return 0.06 * Math.exp(-ph * 1.8); };
    placeTrain(TA, 0, 0.3, zf + 8, t, { speed: 10, bump });
    setCam(V(-7, 2.6, 2), V(0, 2.4, -1).add(shakeV(t, 0.06)), 46);
    return { focus: V(0, 0, 0), size: 16, shake: 1 };
  }],
  // 23. Пассажир в окне подпрыгивает на каждом стыке
  [32.6, 34.2, (t, u) => {
    const ph = (t * 2.6) % 1, b = Math.exp(-ph * 6) * Math.abs(Math.sin(ph * 22)) * 0.12;
    put('PASS', 200, 3000 - 0.6, { armL: [0.2, -0.1], armR: [0.2, -0.1], face: { eyes: 'dot', mouth: ph < 0.3 ? 'wavy' : 'line', sweat: 1, brow: -0.4 } }, 1.15 + b, { shadow: false });
    setCam(V(200, 2.0, 3000 + 4.4).add(shakeV(t, b * 0.15)), V(200, 1.95, 3000), 44);
    return { focus: V(200, 0, 3000), size: 6, light: 'in' };
  }],
  // 24. Газета: «THE CLICKETY CLACK LINE!»
  [34.2, 36.6, (t, u) => {
    put('READER', 0.2, 3000 - 14.5, { prop: 'paper', face: face(t, { eyes: 'dot', mouth: 'line' }) });
    put('COWBOY', lerp(-5, 1, u), 3000 - 22, { ...walk(t * 7), face: { eyes: 'dot', mouth: 'line' } });
    put('PASS', lerp(6, 3, u), 3000 - 20, { ...walk(t * 7 + 1), face: { eyes: 'dot', mouth: 'line' } });
    setCam(V(0.5, 0.95, 3000 - 12.0 + u * 0.3), V(0.2, 0.85, 3000 - 14.5), 46);
    return { focus: V(0, 0, 2986), size: 12, light: 'in' };
  }],
  // 25. Все пересаживаются на тихие поезда — вокзал с часами
  [36.6, 38.8, (t, u) => {
    put('READER', -1100 + lerp(3.5, 0.8, u), -300 + 13, { ...walk(t * 7), face: { eyes: 'dot', mouth: 'smile' } }, -3);
    put('COWBOY', -1100 + lerp(-4, -1.8, u), -300 + 9, { ...walk(t * 7 + 2), face: { eyes: 'dot', mouth: 'smile' } }, -3);
    setCam(V(-1100 + 2, -3 + 1.7, -300 + 19), V(-1100, -3 + 8, -300 - 14), 52);
    return { focus: V(-1100, -3, -305), size: 20 };
  }],
  // 26. Лето: инженер у метеобудки
  [38.8, 40.3, (t, u) => {
    WB.setCal('MAY');
    put('ENG', 1.9, -8.4, { armL: [0.3, -0.2], armR: [2.2, 1.9], face: face(t, { eyes: 'dot', mouth: 'wavy', sweat: 1, lookX: 0.4 }) });
    setCam(V(0.5, 0.95, -4.2 - u * 0.4), V(3.0, 0.85, -9.2), 44);
    return { focus: V(2, 0, -9), size: 8, heat: 1 };
  }],
  // 27. Макро: зазор сужается, рельс фиолетовеет, штангенциркуль
  [40.3, 42.6, (t, u) => {
    TR.setGap(lerp(0.05, 0.034, seg(t, 40.6, 42.3))); railHeat(TR, lerp(0.3, 1.4, u));
        setCam(V(1.3, 0.5, WZ + 0.12 - u * 0.05), V(0.72, 0.29, WZ), 40);
    return { focus: V(0.7, 0, WZ), size: 3 };
  }],
  // 28. В мае — монета
  [42.6, 44.5, (t, u) => {
    WB.setCal('MAY'); TR.setGap(0.03); railHeat(TR, 1.5 + u * 0.3);
    coin.visible = true; coin.scale.setScalar(0.6); coin.position.set(0.72, lerp(0.75, 0.29, seg(t, 43.1, 43.7)), WZ); coin.rotation.y = 0;
    setCam(V(1.3, 0.52, WZ + 0.1), V(0.72, 0.34, WZ), 40);
    return { focus: V(0.7, 0, WZ), size: 3 };
  }],
  // 29. К июлю — едва лист бумаги
  [44.5, 46.6, (t, u) => {
    WB.setCal(t > 44.85 ? 'JULY' : 'MAY'); TR.setGap(lerp(0.03, 0.012, seg(t, 44.6, 45.4))); railHeat(TR, 2 + u * 0.6);
    paper.visible = true; const py = lerp(0.85, 0.36, seg(t, 45.3, 46.1)); paper.position.set(0.72, py, WZ); arm3.visible = true; arm3.position.set(0.72 + 0.05, py + 0.62, WZ + 0.18); arm3.rotation.set(0.3, 0, 0.1); arm3.scale.y = 1.4;
    setCam(V(1.3, 0.55, WZ + 0.1), V(0.72, 0.38, WZ), 42);
    return { focus: V(0.7, 0, WZ), size: 3 };
  }],
  // 30. Начальник ликует: «Видишь? Даже твои зазоры знают…»
  [46.6, 51.6, (t, u) => {
    WB.setCal('JULY'); TR.setGap(0.012); railHeat(TR, 2.6);
    const sp = t > 48.6;
    put('BOSS', 2.5, -8.6, { prop: 'cane', lean: -0.04, armL: sp && t < 49.6 ? [2.0, 0.6] : [0.5, -1.6], armR: [0.4, -0.3], face: { eyes: t < 48.5 ? 'smug' : 'dot', mouth: sp ? talkM(t, 'smile', 'open') : 'smile', lookX: -0.5, brow: -0.3 } });
    put('ENG', 1.55, -7.9, { armL: [0.2, -0.1], armR: [0.2, -0.1], face: face(t, { eyes: 'smug', mouth: 'line', brow: -0.25, raise: t > 50 ? 1 : 0, lookX: 0.4 }) });
    const k = seg(t, 46.6, 48.4);
    setCam(V(lerp(0.3, 0.6, k), 1.05, lerp(-3.0, -4.0, k)), V(2.05, 0.95, -8.4), lerp(50, 44, k));
    return { focus: V(2, 0, -8), size: 8, heat: 0.6 };
  }],
  // 31. Идеальная дорога на эстакаде, вдали Вандерголд под зонтом
  [51.6, 54.0, (t, u) => {
    UMB.g.visible = true; railHeat(A.tr, seg(t, 53.2, 54) * 1.6);
    put('RICH', RX + 2.4, -43.6, { sit: 1, face: { eyes: 'closed', mouth: 'smile' }, armL: [0.3, -0.5], armR: [0.3, -0.5] }, 0.0, { shadow: false });
    setCam(V(RX + 0.05, 1.15, 10 - u * 6), V(RX, 0.7, -60), 44);
    return { focus: V(RX, 0, -20), size: 30 };
  }],
  // 32. Рельсы раскаляются и стонут, искры
  [54.0, 56.2, (t, u) => {
    railHeat(A.tr, 1.6 + u * 1.2);
    setCam(V(RX + 1.3, 0.55, -10 - u * 1.5).add(shakeV(t, 0.004)), V(RX + 0.4, 0.15, -17), 46, -0.15);
    return { focus: V(RX, 0, -14), size: 8, sparks: [RX + 0.72, -13, RX - 0.72, -15] };
  }],
  // 33. Шезлонг: Вандерголд обливается потом
  [56.2, 57.5, (t, u) => {
    UMB.g.visible = true; railHeat(A.tr, 2.8);
    put('RICH', RX + 2.4, -43.6, { sit: 1, face: { eyes: 'closed', mouth: 'smile', sweat: 1 }, armL: [0.3, -0.5], armR: [0.3, -0.5] }, 0.0, { shadow: false });
    setCam(V(RX - 0.2, 1.1, -38.4), V(RX + 2.0, 1.45, -43.9), 46);
    return { focus: V(RX + 2, 0, -44), size: 6 };
  }],
  // 34. Шляпа слетает
  [57.5, 58.2, (t, u) => {
    UMB.g.visible = true; railHeat(A.tr, 3);
    const k = seg(t, 57.55, 58.0);
    put('RICH', RX + 2.4, -43.6, { sit: 1, face: { eyes: 'shock', mouth: 'o', sweat: 1 }, armL: [1.2, -0.4], armR: [1.2, -0.4], hatLift: [k * 30, -k * 200], hatTilt: k * 0.9 }, 0.0, { shadow: false });
    setCam(V(RX - 0.2, 1.1, -38.4).add(shakeV(t, 0.01)), V(RX + 2.0, 1.5, -43.9), 46);
    return { focus: V(RX + 2, 0, -44), size: 6 };
  }],
  // 35. Инженер: ухмылка → удивление, от рельса пар
  [58.2, 60.0, (t, u) => {
    TR.setGap(0.008); railHeat(TR, 2.8);
    put('ENG', 1.6, -2.3, { armL: [0.25, -0.1], armR: [0.25, -0.1], face: { eyes: t < 59.4 ? 'smug' : 'wide', mouth: t < 59.4 ? 'grin' : 'grin' } });
    steam.g.visible = true; steam.update(V(0.72, 0.3, -1.2), t, V(0.1, 1, 0), V(0.2, 0.3, 0), 0.8);
    setCam(V(0.9, 1.0, 1.5 - u * 0.4), V(1.55, 0.95, -2.4), 42);
    return { focus: V(1.4, 0, -2), size: 6 };
  }],
  // 36. Зазор закрывается: рельс коснулся рельса
  [60.0, 62.4, (t, u) => {
    TR.setGap(lerp(0.012, 0.0, seg(t, 60.2, 61.75))); railHeat(TR, lerp(2.8, 3, u));
    setCam(V(1.2, 0.46, WZ + 0.08 - u * 0.04), V(0.72, 0.3, WZ), 36);
    return { focus: V(0.7, 0, WZ), size: 3, sparks: t > 61.7 && t < 62.2 ? [0.72, WZ] : null };
  }],
  // 37. Инженер вдали на пути
  [62.4, 63.6, (t, u) => {
    TR.setGap(0); railHeat(TR, 2.6);
    put('ENG', 0.0, -16, { armL: [0.5, -1.7], armR: [0.5, -1.7], face: { eyes: 'smug', mouth: 'smile' } });
    setCam(V(-0.6, 1.6, -4 - u), V(0.4, 1.2, -22), 44);
    return { focus: V(0, 0, -16), size: 12 };
  }],
  // 38. Закат: арочный мост, по нему идёт поезд
  [63.6, 65.6, (t, u) => {
    ARCH.g.visible = true; ARCH.path.off = () => 0; ARCH.update(t);
    placeTrain(TS, -300, 0.24, -600 - 240 + (t - 63.6) * 12, t, { speed: 12 });
    setCam(V(lerp(-246, -252, u), 7, -655), V(-300, -10, -738), 50);
    return { focus: V(-300, 0, -760), size: 80, light: 'sunset' };
  }],
  // 39. Путь виляет, как змея, поезд идёт прямо на камеру
  [65.6, 68.5, (t, u) => {
    ARCH.g.visible = true; const A0 = seg(t, 66.2, 67.4) * 1.5;
    ARCH.path.off = (z, tt) => A0 * Math.sin(z * 0.09 + tt * 2.2) * clamp((-z - 30) / 40) ; ARCH.update(t);
    const zf = -725 + (t - 65.6) * 14;
    placeTrain(TS, -300, 0.24, zf, t, { speed: 14, lat: z => ARCH.lat(z + 600, t) });
    setCam(V(-300 + 0.4, 1.6, -640), V(-300, 2.2, zf - 10), 42);
    return { focus: V(-300, 0, -680), size: 30, light: 'sunset', sparks: A0 > 0.3 ? [-300 + 0.72, zf - 60] : null };
  }],
  // 40. Поезд срывается с моста
  [68.5, 70.6, (t, u) => {
    ARCH.g.visible = true; ARCH.path.off = (z, tt) => 1.7 * Math.sin(z * 0.09 + tt * 2.2) * clamp((-z - 30) / 40); ARCH.update(t);
    const zf = -720 + (t - 68.5) * 12, pos = placeTrain(TS, -300, 0.24, zf, t, { speed: 12, lat: z => ARCH.lat(z + 600, t) });
    const f0 = 69.35; pos.forEach((g, i) => { const tt = t - f0 - i * 0.18; if (tt > 0) { g.position.x -= tt * 6 + tt * tt * 2; g.position.y -= tt * tt * 9.8 * 0.5; g.rotation.z = Math.min(1.6, tt * 1.4); g.rotation.x = -tt * 0.3; } });
    const lp = pos[0].position; setCam(V(-258, 6 - u * 6, -706), V(lp.x, lp.y + 1, lp.z), 50);
    return { focus: V(-300, 0, -720), size: 50, light: 'sunset' };
  }],
  // 41. Взрыв
  [70.6, 73.0, (t, u) => {
    ARCH.g.visible = true; ARCH.update(t);
    setCam(V(-262, 9, -696).add(shakeV(t, 0.4 * (1 - u))), V(-300, -18, -716), 50);
    return { focus: V(-300, 0, -770), size: 50, light: 'sunset', boom: t - 70.6 };
  }],
];

// ---------- субтитры (по одному слову, цветные) ----------
const COLS = ['#3FE6FF', '#FFE14A', '#5BFF4A', '#FFFFFF'];
const WORDS = [];
TL.lines.forEach(l => l.words.forEach((w, i) => { const nx = l.words[i + 1]; let s = w[0].replace(/[—…:,?!.«»]/g, '').trim().toUpperCase(); if (!s) return; WORDS.push({ w: s, t0: w[1], t1: nx ? nx[1] : l.end + 0.15, c: COLS[WORDS.length % 4] }); }));
function subtitle(t) {
  const w = WORDS.find(x => t >= x.t0 - 0.03 && t < x.t1); if (!w) return;
  const age = t - w.t0 + 0.03, s = 1 + 0.18 * (1 - sm(age / 0.1));
  octx.save(); octx.translate(GW / 2, GH * 0.68); octx.scale(s, s);
  let fs = 60; octx.font = `900 ${fs}px Subs`; const mw = octx.measureText(w.w).width; if (mw > GW * 0.86) { fs = fs * GW * 0.86 / mw; octx.font = `900 ${fs}px Subs`; }
  octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
  octx.lineWidth = 14; octx.strokeStyle = '#0a0a1a'; octx.strokeText(w.w, 0, 3); octx.lineWidth = 10; octx.strokeText(w.w, 0, 0);
  octx.fillStyle = w.c; octx.fillText(w.w, 0, 0); octx.restore();
}

// ---------- рендер ----------
const small = document.createElement('canvas'); small.width = 180; small.height = 320; const sctx = small.getContext('2d');
const blurC = document.createElement('canvas'); blurC.width = GW; blurC.height = GH; const bctx = blurC.getContext('2d');
const SETS = { A: A.g, B: B.g };
const HIDE = [beam, crane.g, ...bunt, WB.g, cal.g, coin, paper, arm3, UMB.g, ARCH.g, TA.g, TB.g, TS.g, TA.smoke.g, TB.smoke.g, TS.smoke.g, steam.g, ...Btow];
function resetVis() {
  Object.values(S).forEach(s => { s.g.visible = false; }); HIDE.forEach(o => o.visible = false); WB.g.visible = true; A.g.visible = true; B.g.visible = false;
  TR.setGap(0.05); railHeat(TR, 0); railHeat(A.tr, 0); crane.g.position.set(0, -500, 0);
}
let MARK = null;
function prep(sh, t) {
  resetVis();
  const [a, b, fn] = sh; CT = t; const o = fn(t, clamp((t - a) / (b - a))) || {};
  (o.hide || []).forEach(k => SETS[k].visible = false); (o.show || []).forEach(k => SETS[k].visible = true);
  light(o.light || 'day', o.focus || V(0, 0, 0), o.size || 16); sky.set(o.light === 'sunset', cam);
  Object.values(S).forEach(s => { if (s.g.visible) s.set(s.P, cam, s.full); });
  scene.updateMatrixWorld(true);
  return o;
}
function star(x, y, s, a, col = '255,240,200') {
  if (a <= 0.01) return; octx.save(); octx.globalCompositeOperation = 'lighter'; octx.translate(x, y);
  const g = octx.createRadialGradient(0, 0, 0, 0, 0, s * 0.8); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); octx.fillStyle = g; octx.fillRect(-s, -s, 2 * s, 2 * s);
  octx.fillStyle = `rgba(255,255,250,${a})`; for (const [w, l] of [[s * 0.07, s], [s * 0.04, s * 0.55]]) { octx.rotate(l === s ? 0 : PI / 4); octx.beginPath(); octx.moveTo(0, -l); octx.lineTo(w, 0); octx.lineTo(0, l); octx.lineTo(-w, 0); octx.closePath(); octx.fill(); octx.beginPath(); octx.moveTo(-l, 0); octx.lineTo(0, w); octx.lineTo(l, 0); octx.lineTo(0, -w); octx.closePath(); octx.fill(); }
  octx.restore();
}
const pv = new THREE.Vector3();
function proj(p) { pv.copy(p).project(cam); return pv.z < 1 ? [(pv.x + 1) / 2 * GW, (1 - pv.y) / 2 * GH] : null; }
function sparks(t, list) { // искры от рельсов: точки разлетаются
  for (let j = 0; j < list.length; j += 2) for (let i = 0; i < 26; i++) { const life = 0.5, ph = ((t + R(i * 7 + j) * life) % life) / life, sd = Math.floor((t + R(i * 7 + j) * life) / life);
    const p0 = V(list[j], 0.32, list[j + 1] + (R(sd * 13 + i) - 0.5) * 4), p = p0.clone().add(V((R(sd + i * 3) - 0.5) * 1.4 * ph, ph * (1 - ph) * 2.2, (R(sd * 5 + i) - 0.5) * 1.4 * ph)); const s = proj(p); if (!s) continue;
    const sz = clamp(30 / cam.position.distanceTo(p), 6, 40); star(s[0], s[1], sz, (1 - ph) * 0.95, '255,200,90'); }
}
function explosion(k) {
  if (k < 0) return; const cx = GW * 0.48, cy = GH * 0.52;
  octx.save(); octx.globalCompositeOperation = 'source-over';
  octx.filter = 'blur(3px)';
  for (let i = 0; i < 170; i++) { const a = R(i * 3) * PI * 2, d = Math.pow(R(i * 5), 0.7) * GH * 0.62 * Math.min(1, k * 1.6 + 0.25) * (0.6 + R(i) * 0.6), r = (40 + R(i * 7) * 130) * Math.min(1.5, 0.45 + k * 1.2);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9 - k * 120 * R(i * 11);
    const g = octx.createRadialGradient(x, y, 0, x, y, r); const hot = Math.max(0, 1 - k * 0.5 - R(i) * 0.4);
    g.addColorStop(0, `rgba(255,${200 + hot * 55 | 0},${80 + hot * 150 | 0},0.95)`); g.addColorStop(0.5, `rgba(255,${120 + hot * 60 | 0},20,0.8)`); g.addColorStop(1, 'rgba(180,40,0,0)'); octx.fillStyle = g; octx.beginPath(); octx.arc(x, y, r, 0, 7); octx.fill(); }
  octx.filter = 'none'; octx.globalCompositeOperation = 'lighter'; const cg = octx.createRadialGradient(cx, cy, 0, cx, cy, GH * 0.4); cg.addColorStop(0, `rgba(255,240,180,${0.7 * Math.max(0, 1 - k * 0.6)})`); cg.addColorStop(1, 'rgba(255,120,20,0)'); octx.fillStyle = cg; octx.fillRect(0, 0, GW, GH); octx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 40; i++) { const a = R(i * 13) * PI * 2, d = GH * (0.1 + k * 0.6) * (0.5 + R(i * 17)), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d - k * 80; octx.fillStyle = `rgba(40,20,10,${0.5 * Math.min(1, k * 1.5)})`; octx.beginPath(); octx.arc(x, y, 6 + R(i) * 10, 0, 7); octx.fill(); }
  if (k < 0.25) { octx.fillStyle = `rgba(255,250,230,${1 - k / 0.25})`; octx.fillRect(0, 0, GW, GH); }
  octx.restore();
}
function speedLines(k, t, cx = GW / 2, cy = GH * 0.45) {
  if (k <= 0) return; const fr = Math.floor(t * 15); octx.save();
  for (let i = 0; i < 80; i++) { const a = (i + R(i * 3 + fr) * 0.8) / 80 * PI * 2, r0 = GH * (0.3 + R(i + fr * 7) * 0.2), w = 0.004 + R(i * 5 + fr) * 0.008;
    octx.fillStyle = `rgba(255,255,255,${k * (0.25 + R(i + fr * 3) * 0.45)})`; octx.beginPath();
    octx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); octx.lineTo(cx + Math.cos(a - w) * GH * 1.2, cy + Math.sin(a - w) * GH * 1.2); octx.lineTo(cx + Math.cos(a + w) * GH * 1.2, cy + Math.sin(a + w) * GH * 1.2); octx.fill(); }
  octx.restore();
}
function heatHaze(k, t) { // дрожание воздуха: смещение полос
  if (k <= 0) return; bctx.drawImage(out, 0, 0);
  for (let y = 0; y < GH * 0.6; y += 8) { const dx = Math.sin(y * 0.05 + t * 9) * 2.2 * k; octx.drawImage(blurC, 0, y, GW, 8, dx, y, GW, 8); }
}
window.frame = function (t, q = 0.92) {
  let i = SHOTS.findIndex(s => t >= s[0] && t < s[1]); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i];
  renderer.setClearColor(0x000000, 1);
  let o = prep(sh, t); renderer.render(scene, cam); octx.globalAlpha = 1; octx.drawImage(glc, 0, 0);
  if (o.mblur) { for (let k = 1; k <= o.mblur; k++) { prep(sh, t - k / 90); renderer.render(scene, cam); octx.globalAlpha = 1 / (k + 1); octx.drawImage(glc, 0, 0); } octx.globalAlpha = 1; o = prep(sh, t); }
  if (o.heat) heatHaze(o.heat, t);
  if (o.sparks) sparks(t, o.sparks);
  // свечение + грейд
  sctx.filter = 'blur(7px) brightness(1.08)'; sctx.drawImage(out, 0, 0, 180, 320); sctx.filter = 'none';
  octx.globalCompositeOperation = 'screen'; octx.globalAlpha = o.light === 'sunset' ? 0.4 : 0.22; octx.drawImage(small, 0, 0, GW, GH); octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  bctx.filter = 'contrast(1.08) saturate(1.22)'; bctx.drawImage(out, 0, 0); bctx.filter = 'none'; octx.drawImage(blurC, 0, 0);
  const vg = octx.createRadialGradient(GW / 2, GH * 0.45, GH * 0.32, GW / 2, GH * 0.5, GH * 0.8); vg.addColorStop(0, 'rgba(10,10,30,0)'); vg.addColorStop(1, 'rgba(10,10,30,0.35)'); octx.fillStyle = vg; octx.fillRect(0, 0, GW, GH);
  speedLines(o.speed || 0, t);
  if (o.boom !== undefined) explosion(o.boom / 1.6);
  // склейка: короткий «удар»
  const cutAge = t - sh[0]; if (i > 0 && cutAge < 0.08) { octx.globalAlpha = 0.45 * (1 - cutAge / 0.08); const z = 1.05; octx.drawImage(out, -GW * (z - 1) / 2, -GH * (z - 1) / 2, GW * z, GH * z); octx.globalAlpha = 1; }
  const fade = Math.max(1 - lin(t, 0, 0.2), lin(t, TL.dur - 0.6, TL.dur)); if (fade > 0) { octx.fillStyle = `rgba(0,0,0,${fade})`; octx.fillRect(0, 0, GW, GH); }
  if (!window.NOSUB) subtitle(t);
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SHOTS;
window.ready = true;
