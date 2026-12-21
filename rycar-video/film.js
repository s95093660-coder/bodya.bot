// «Мальчик, который победил непобедимого рыцаря» — window.frame(t) → dataURL кадра 9:16
import * as THREE from './vendor/three.module.min.js';
import { makeTimka, makeKnight, makeFolk, makeHorse, makeHen, makeHelmet, MAT, addOutlines } from './chars3d.js';
import { buildSky, buildArena, buildLights, buildEnv, GATE_X, CART, SUN_DIR } from './world3d.js';
import { R } from './tex.js';

const GW = 720, GH = 1280;
const glc = document.getElementById('g'), out = document.getElementById('c'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => sm((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const env = (who, t) => { const e = TL.env[who]; return e ? e[Math.floor(t * 30)] || 0 : 0; };
const LN = id => TL.lines.find(l => l.id === id);

// ---------- сцена ----------
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xb86a72, 80, 420);
scene.environment = buildEnv(renderer); scene.environmentIntensity = 0.75;
const sky = buildSky(scene);
const A = buildArena(scene);
const L = buildLights(scene);
const cam = new THREE.PerspectiveCamera(45, GW / GH, 0.03, 600);
// персонажи
const T = makeTimka(), K = makeKnight(); scene.add(T.root, K.root);
const helmP = makeHelmet(); scene.add(helmP.g); helmP.g.visible = false;
const horse = makeHorse(); scene.add(horse.g); horse.g.position.set(7.25, 0, 3.0); horse.g.rotation.y = -PI / 2;
const hen = makeHen(); scene.add(hen.g); hen.g.visible = false;
const baker = makeFolk({ cloth: 0xc9b080, s: 1.05, w: 1.35, hat: 'baker', skin: 0xeab08a, hair: 0x6a4020 });
const granny = makeFolk({ cloth: 0x6b5a8a, s: 0.95, w: 1.05, hat: 'scarf', skin: 0xe8a888, hair: 0xd8d0c8, glasses: true });
const kid = makeFolk({ cloth: 0xc0392b, s: 0.8, w: 0.95, hat: 'kettle', skin: 0xf5d0b0, hair: 0x6a4020 });
const herald = makeFolk({ cloth: 0x2f5da8, s: 1.0, w: 0.85, hat: 'kettle', skin: 0xf0c8a8, hair: 0x2a1a12 });
const heroes = [baker, granny, kid];
const HEROPOS = [1.45, 1.57, 1.69].map(a => V(Math.cos(a) * 12.95, 0.55, -Math.sin(a) * 12.95));
heroes.forEach((h, i) => { scene.add(h.root); });
scene.add(herald.root);
const flagG = new THREE.Group(); herald.arms[1].e.add(flagG); flagG.rotation.x = PI / 2;
{ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), MAT.pine); st.position.y = 0.35; flagG.add(st); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshStandardMaterial({ color: 0xf2b632, side: THREE.DoubleSide, roughness: 0.8 })); fl.position.set(0.17, 0.58, 0); flagG.add(fl); }
// брошенные меч и щит
const dropSword = K.sword.clone(), dropShield = K.shieldG.clone(); scene.add(dropSword, dropShield); dropSword.visible = dropShield.visible = false;
[T.root, K.root, helmP.g, horse.g, hen.g, herald.root, ...heroes.map(h => h.root), dropSword, dropShield, A.crowd.grp, A.cart, A.bale, A.post, ...A.barrels].forEach(o => addOutlines(o));
// частицы: солома, песок, пыль
const PN = 160, strawI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), new THREE.MeshStandardMaterial({ color: 0xe8c860, roughness: 0.8 }), PN);
const sandI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshStandardMaterial({ color: 0xd9b57c, roughness: 1 }), PN);
[strawI, sandI].forEach(m => { m.frustumCulled = false; scene.add(m); m.count = 0; });
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler();
function bursts(t, list) {
  const cnt = { straw: 0, sand: 0 };
  for (const b of list) { const dt = t - b.t0; if (dt < 0 || dt > (b.life || 2.5)) continue; const I = b.kind === 'straw' ? strawI : sandI;
    for (let i = 0; i < b.n; i++) { const k = cnt[b.kind]++; if (k >= PN) break; const a = R(i + b.seed) * PI * 2, up = (b.up || 3) * (0.5 + R(i + b.seed + 9)), out = (b.spread || 1.5) * (0.3 + R(i + b.seed + 4));
      const dd = dt * (b.slow || 1);
      let y = b.p.y + up * dd - 4.9 * dd * dd * (b.kind === 'straw' ? 0.35 : 1); if (y < 0.01) y = 0.01;
      const p = V(b.p.x + Math.cos(a) * out * dd, y, b.p.z + Math.sin(a) * out * dd);
      ee.set(R(i) * 6 + dd * 6 * R(i + 1), R(i + 2) * 6, dd * 5 * R(i + 3)); qq.setFromEuler(ee); const s = b.kind === 'straw' ? 1 + R(i + 5) : 0.5 + R(i + 6);
      m4.compose(p, qq, V(s, s, s)); I.setMatrixAt(k, m4); } }
  strawI.count = cnt.straw; sandI.count = cnt.sand; strawI.instanceMatrix.needsUpdate = true; sandI.instanceMatrix.needsUpdate = true;
}

// ---------- помощники анимации ----------
const blink = (t, off = 0) => { const p = (t + off) % 3.3; return p < 0.12 ? 1 - Math.sin(p / 0.12 * PI) : 1; };
function tWalk(ph, a = 0.5) { const s = Math.sin(ph), c = Math.cos(ph); return { legL: [s * a, Math.max(0, -c) * a * 1.3 + 0.08], legR: [-s * a, Math.max(0, c) * a * 1.3 + 0.08], armL: [-s * a * 0.9, 0.15, 0.45], armR: [s * a * 0.9, 0.15, 0.55], bob: Math.abs(c) * 0.025 - 0.015 }; }
function kWalk(ph, a = 0.3) { const s = Math.sin(ph), c = Math.cos(ph); return { legL: [s * a, Math.max(0, -c) * a * 1.2 + 0.05], legR: [-s * a, Math.max(0, c) * a * 1.2 + 0.05], bob: Math.abs(c) * 0.05 - 0.04, side: s * 0.04 }; }
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const talk = (who, t, smile = 0.4) => ({ open: env(who, t) * 0.85, smile });
let DUTCH = 0, CT = 0;
function setCam(p, l, fov = 45, roll = 0) { const d = p.distanceTo(l), hk = 0.006 * d; p = p.clone().add(V(Math.sin(CT * 1.1) * hk, Math.sin(CT * 1.7 + 1) * hk * 0.7, 0)); l = l.clone().add(V(Math.sin(CT * 0.9 + 2) * hk * 0.6, Math.sin(CT * 1.3) * hk * 0.5, 0)); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); roll += DUTCH + Math.sin(CT * 0.8) * 0.012; if (roll) cam.rotateZ(roll); cam.fov = fov; cam.updateProjectionMatrix(); }
const shake = (t, k) => V(Math.sin(t * 61) * k, Math.sin(t * 47 + 1) * k, Math.sin(t * 53 + 2) * k);
const KP = { x: 0, z: -1.5, yaw: 0 }; // базовая точка рыцаря

// ---------- планы: [начало, конец, fn(t,u) → опции] ----------
const SHOTS = [
  // 1.1 Хук: Тимка крупно, тень рыцаря наползает
  [0, 2.5, (t, u) => {
    T.pose({ x: 0, z: 0, yaw: 0.1, hp: -0.32 + 0.1 * (1 - seg(t, 0, 1.2)), hy: 0.05, armR: [0.55, 0.25, 1.35], armL: [0.15, 0.15, 0.3], wrist: -0.25, face: { open: blink(t), brow: -0.1, browAng: 0.35 * seg(t, 0.6, 1.4), lookY: 0.6, mouth: { smile: lerp(0.05, 0.45, seg(t, 1.0, 1.8)) } } }, t);
    K.pose({ x: 0.35, z: lerp(-2.6, -1.7, seg(t, 0, 2.3)), yaw: -0.05, ...kWalk(t * 4, 0.12), armR: [0.25, 0.15, 0.5] }, t);
    setCam(V(0.05, 0.6, lerp(1.45, 1.05, sm(u))), V(0, 0.95, -0.3), 38);
    return { dof: [T.root], focus: V(0, 0, 0), fsize: 5, mood: 0 };
  }],
  // 1.2 Нижний ракурс: рыцарь во весь рост, Тимка у колена — «дзинь»
  [2.5, 4.15, (t, u) => {
    K.pose({ x: 0, z: -1, yaw: 0.05, armR: [0.3, 0.2, 0.5], armL: [0.35, 0.15, 0.9], hp: 0.08 }, t);
    const pk = seg(t, 2.9, 3.25) - seg(t, 3.45, 3.8) * 0.6;
    T.pose({ x: -0.7, z: -0.25, yaw: PI - 0.55, armR: [lerp(0.4, 1.25, pk), 0.25, lerp(1.0, 0.3, pk)], wrist: lerp(0.8, 1.6, pk), hp: -0.55, face: { open: blink(t), browAng: 0.4, lookY: 0.9, mouth: { smile: 0.2 } } }, t);
    setCam(V(0.25, 0.14, 2.3), V(0, lerp(0.5, 2.0, sm(u)), -1), 72);
    return { focus: V(0, 0, -1), fsize: 6, mood: 0 };
  }],
  // 2.1 Пролёт над замком к арене
  [4.15, 6.75, (t, u) => {
    const k = sm(u); T.root.visible = false;
    K.pose({ x: 0, z: lerp(-3, -1.5, u), yaw: 0, ...kWalk(t * 4), armR: [2.2 * seg(t, 5.6, 6.2), 0.2, 0.5] }, t);
    const lk = seg(u, 0.05, 0.55); setCam(V(lerp(14, 2.5, k), lerp(82, 8.5, k), lerp(-140, 15, k)), V(lerp(-6, 0, lk), lerp(18, 0, lk), lerp(-78, -2, lk)), 50);
    return { focus: V(0, 0, 0), fsize: 20, mood: 1 };
  }],
  // 2.2 Макро доспехов
  [6.75, 8.75, (t, u) => {
    T.root.visible = false; const z = lerp(-1.5, -0.6, u);
    K.pose({ x: 0, z, yaw: 0, ...kWalk(t * 3.4, 0.25), armR: [0.25, 0.2, 0.4] }, t);
    setCam(V(lerp(-1.6, -0.9, u), 1.0, z + 3.4), V(-0.25, lerp(1.8, 2.15, u), z), 36);
    return { dof: [K.root], focus: V(0, 0, z), fsize: 4, mood: 1 };
  }],
  // 2.3 Поклон… лошади
  [8.75, 10.6, (t, u) => {
    T.root.visible = false; horse.g.visible = true;
    const bow = seg(t, 9.55, 10.0);
    K.pose({ x: 4.85, z: 3.0, yaw: PI / 2, lean: bow * 0.55, armR: [lerp(2.6, 1.3, bow), 0.35, 0.2], wrist: lerp(1.23, 2.0, bow), armL: [0.35, 0.3 + bow * 0.3, 1.0], hp: bow * 0.3 }, t);
    horse.jaw.rotation.x = Math.sin(t * 9) * 0.1; horse.head.rotation.x = 1.6 + Math.sin(t * 9) * 0.03; horse.tail.rotation.z = Math.sin(t * 2.5) * 0.25;
    setCam(V(lerp(5.4, 5.9, u), 1.15, 9.6), V(5.75, 1.35, 3.0), 42);
    return { focus: V(5, 0, 3), fsize: 6, mood: 1 };
  }],
  // 2.4 Удар шлемом о балку ворот
  [10.6, 13.5, (t, u) => {
    T.root.visible = false;
    const TB = 12.62; let x = t < TB ? lerp(15.6, 12.83, lin(t, 10.6, TB)) : t < TB + 0.25 ? 12.83 + seg(t, TB, TB + 0.25) * 0.12 : 12.95 - (t - TB - 0.25) * 1.25;
    const duck = seg(t, TB + 0.35, TB + 0.6);
    const hit = t > TB && t < TB + 0.5 ? Math.exp(-(t - TB) * 8) : 0;
    K.pose({ x, z: 0, yaw: -PI / 2, ...kWalk(t * 4.2, 0.28), dy: -0.28 * duck, lean: -hit * 0.15, armR: [0.3, 0.2, 0.5], plumeSquash: hit, plumeKick: -hit * 0.8 }, t);
    const sh = t > TB && t < TB + 0.35 ? shake(t, 0.03 * (1 - lin(t, TB, TB + 0.35))) : V(0, 0, 0);
    setCam(V(6.2, 1.55, 1.6).add(sh), V(12.2, 2.0, 0), 44);
    return { focus: V(12, 0, 0), fsize: 7, mood: 1, bursts: [{ kind: 'sand', t0: TB, p: V(12.5, 2.4, 0), n: 40, up: 0.2, spread: 0.6, seed: 3 }] };
  }],
  // 3.1 Сверху с трибун: Тимка выходит на арену
  [13.5, 15.85, (t, u) => {
    const tp = V(lerp(1.6, 0.6, sm(u)), 0, lerp(9.0, 4.0, sm(u)));
    T.pose({ x: tp.x, z: tp.z, yaw: PI - 0.15, ...tWalk(t * 9, 0.55), face: { open: blink(t), browAng: 0.3 } }, t);
    K.pose({ x: 0, z: -2.5, yaw: 0.1, armR: [0.3, 0.2, 0.5] }, t);
    setCam(V(1.5, 6.0, lerp(18.6, 17.0, u)), V(0.3, 0.6, lerp(1.5, 1.0, u)), 42);
    return { focus: V(0.5, 0, 2), fsize: 12, mood: 3 };
  }],
  // 3.2 Вызов
  [15.85, 18.4, (t, u) => {
    const up = seg(t, 15.95, 16.35);
    T.pose({ x: 0.6, z: 4.0, yaw: PI + 0.15, armR: [lerp(0.4, 2.95, up), 0.3, lerp(1, 0.15, up)], wrist: lerp(0, 1.5, up), armL: [0.2, 0.35, 0.6], lean: -0.06 * up, hp: -0.12,
      face: { open: blink(t), browAng: 0.55, brow: -0.2, wide: 0.2, mouth: { smile: 0.3, open: 0.3 + env('timka', t) * 0.7 } } }, t);
    K.pose({ x: 0, z: -2.5, yaw: 0.1 }, t);
    setCam(V(0.45, 0.72, lerp(2.55, 2.75, sm(seg(t, 15.95, 16.4)))), V(0.6, 0.92, 4.0), 40);
    return { dof: [T.root], focus: V(0.6, 0, 4), fsize: 5, mood: 3 };
  }],
  // 3.3 Толпа хохочет — три быстрых крупных
  [18.4, 19.75, (t, u) => {
    T.root.visible = K.root.visible = false; heroes.forEach(h => h.root.visible = true);
    const i = Math.min(2, Math.floor(u * 3)), h = heroes[i], hp = HEROPOS[i], lu = (u * 3) % 1;
    const laugh = Math.sin(t * 24) * 0.04;
    baker.pose({ x: HEROPOS[0].x, y: 0.55, z: HEROPOS[0].z, yaw: 0, lean: -0.15 + laugh, armL: [0.9, 0.2, 1.6], armR: [0.9, 0.2, 1.6], face: { open: 0.15, squint: 1, brow: 0.4, mouth: { open: 0.75 + laugh * 3, smile: 0.9 } } }, t);
    granny.pose({ x: HEROPOS[1].x, y: 0.55, z: HEROPOS[1].z, yaw: 0, side: laugh, armR: [1.9, 0.1, 2.3], face: { open: 0.1, squint: 1, brow: 0.6, mouth: { open: 0.55 + laugh * 3, smile: 0.9 } } }, t);
    kid.pose({ x: HEROPOS[2].x, y: 0.55, z: HEROPOS[2].z, yaw: -0.3, lean: laugh, armL: [1.5, 0.3, 0.05], face: { open: 0.3, squint: 0.8, mouth: { open: 0.65, smile: 0.9 } } }, t);
    const hd = hp.clone().add(V(0, 0.82 * (i === 2 ? 0.8 : 1), 0));
    const pan = (1 - sm(lu / 0.25)) * (i ? -1.2 : 0);
    setCam(hd.clone().add(V(0.35 + pan, 0.05, 1.55)), hd.clone().add(V(pan * 0.5, -0.05, 0)), 34);
    return { dof: heroes.map(h => h.root), focus: hp, fsize: 5, mood: 2, mblur: lu < 0.25 && i ? 2 : 0 };
  }],
  // 3.4а Рыцарь склоняется к Тимке и хохочет
  [19.75, 21.7, (t, u) => {
    const lean = seg(t, 19.8, 20.5), lg = Math.sin(t * 20) * 0.04 * seg(t, 20.6, 20.8);
    K.pose({ x: 0.35, z: 2.85, yaw: 0, lean: lean * 0.5 + lg, hp: lean * 0.35, side: lg * 0.5, armR: [0.4, 0.3, 0.6], plumeKick: lg * 3, heye: t > 20.6 ? { laugh: 1 } : { angry: 0.1, lookY: -0.6 } }, t);
    K.helm.setEyes(lean > 0.5 && lg !== 0 ? { laugh: 1 } : { angry: 0.1, lookY: -0.6, lookX: 0.1 });
    T.pose({ x: 0.6, z: 4.1, yaw: PI + 0.1 }, t); T.root.visible = false;
    setCam(V(0.62, 0.95, 4.1), V(0.4, 2.55, 3.1), 58);
    return { focus: V(0.4, 0, 3), fsize: 5, mood: 2 };
  }],
  // 3.4б Хохочет во всё горло, Тимка невозмутим
  [21.7, 23.85, (t, u) => {
    const lg = Math.sin(t * 18) * 0.05;
    K.helm.glint.forEach((g, i) => g.position.y = 0.34);
    K.pose({ x: 0.35, z: 2.7, yaw: 0.25, lean: -0.2 + lg, side: lg * 0.4, armL: [0.6, 0.3, 1.9], armR: [0.45, 0.55, 1.7], hp: -0.25 + lg, plumeKick: lg * 2, heye: { laugh: 1 } }, t);
    T.pose({ x: 0.75, z: 4.15, yaw: PI + 0.25, armL: [0.9, 0.45, 2.1], armR: [0.9, 0.45, 2.1], wrist: 0.3, hp: -0.35, face: { open: 0.8 * blink(t), browAng: 0.6, lookY: 0.4, lookX: -0.2, mouth: { smile: -0.25 } } }, t);
    setCam(V(5.6, 1.4, 6.2), V(0.6, 1.25, 3.4), 40);
    return { focus: V(0.5, 0, 3.4), fsize: 6, mood: 2 };
  }],
  // 4.1 Старт: глашатай машет флажком
  [23.85, 25.3, (t, u) => {
    const drop = seg(t, 24.3, 24.5), run = lin(t, 24.5, 25.3);
    T.pose({ x: 0, z: 1.35, yaw: PI, dy: -0.06, legL: [0.35, 0.5], legR: [-0.15, 0.3], lean: 0.2, armR: [0.9, 0.2, 0.6], face: { open: blink(t), browAng: 0.5, mouth: { smile: 0.1 } } }, t);
    K.pose({ x: 0, z: -1.35, yaw: 0, armR: [lerp(0.4, 1.7, seg(t, 24.4, 24.9)), 0.3, 0.6], wrist: -0.6 * seg(t, 24.4, 24.9) }, t);
    herald.root.visible = true; herald.pose({ x: lerp(0, -3.2, run), y: Math.max(0, Math.sin(run * PI * 2)) * 0.4 * (run > 0 ? 1 : 0), z: 0, yaw: run > 0 ? -PI / 2 : PI / 2, armR: [lerp(2.9, 0.6, drop), 0.3, 0.1], face: { open: 1, wide: 0.6, mouth: { o: 0.5 } } }, t);
    flagG.position.copy(new THREE.Vector3()); herald.root.updateMatrixWorld(); const hw = new THREE.Vector3(); herald.root.children[0];
    setCam(V(11, 1.5, 0), V(0, 1.15, 0), lerp(38, 31, seg(t, 24.4, 24.7)));
    return { focus: V(0, 0, 0), fsize: 7, mood: 1, flag: true };
  }],
  // 4.2 Удар сверху — мимо!
  [25.3, 26.4, (t, u) => {
    const raise = seg(t, 25.3, 25.52), chop = seg(t, 25.52, 25.7), TI = 25.7;
    const dodge = seg(t, 25.45, 25.75);
    K.pose({ x: 0, z: 0.1, yaw: 0, lean: chop * 0.35, armR: [lerp(0.6, 3.0, raise) - chop * 2.35, 0.2, 0.25], wrist: lerp(0.2, 0.85, raise) + chop * 0.65, armL: [0.35, 0.25, 0.9] }, t);
    T.pose({ x: lerp(0.0, 1.0, dodge), y: Math.sin(dodge * PI) * 0.28, z: 2.0, yaw: PI - 0.3, lean: -0.1, legL: [0.5 * Math.sin(dodge * PI), 0.8 * Math.sin(dodge * PI)], legR: [0.3, 0.6 * Math.sin(dodge * PI)], armL: [0.8, 0.9, 0.5], armR: [0.6, 0.4, 0.6], face: { open: 1, wide: 0.7, mouth: { o: 0.6 } }, wind: 1 }, t);
    const sh = t > TI && t < TI + 0.3 ? shake(t, 0.04 * (1 - lin(t, TI, TI + 0.3))) : V(0, 0, 0);
    setCam(V(3.0, 0.65, 5.6).add(sh), V(0.35, lerp(1.3, 0.9, chop), 1.1), 48);
    return { focus: V(0, 0, 1), fsize: 6, mood: 1, mblur: t > 25.48 && t < 25.75 ? 2 : 0, bursts: [{ kind: 'sand', t0: TI, p: V(0.05, 0.05, 1.75), n: 70, up: 2.6, spread: 1.6, seed: 11 }] };
  }],
  // 4.3 Горизонтальный взмах над пригнувшимся Тимкой
  [26.4, 27.85, (t, u) => {
    const duck = seg(t, 26.6, 26.8) * (1 - seg(t, 27.3, 27.6)), sw = seg(t, 26.75, 27.05);
    K.pose({ x: 0.0, z: 0.25, yaw: 0.15, twist: lerp(1.0, -1.0, sw), armR: [1.55, lerp(1.2, -0.3, sw), 0.15], wrist: 1.7, armL: [0.3, 0.25, 0.9] }, t);
    T.pose({ x: 0.75, z: 1.85, yaw: PI - 0.25, dy: -0.22 * duck, legL: [1.1 * duck, 1.9 * duck], legR: [1.1 * duck, 1.9 * duck], lean: 0.5 * duck, hp: -0.2 * duck, armL: [0.6, 0.3, 0.8], armR: [0.6, 0.3, 0.8], wind: 0.4 + sw * (1 - sw) * 4,
      face: { open: duck > 0.5 ? 1 : blink(t), squintL: duck * (1 - sw) * 0 + duck, mouth: { smile: 0.55 * duck, open: 0.0 } } }, t);
    setCam(V(3.5, 0.45, 1.1), V(0.45, 1.0, 1.0), 54);
    return { focus: V(0.5, 0, 1.5), fsize: 6, mood: 1, mblur: sw > 0.02 && sw < 0.98 ? 2 : 0 };
  }],
  // 4.4 Деревянный меч о наколенник — «тинь»
  [27.85, 30.4, (t, u) => {
    K.pose({ x: 0, z: 0, yaw: 0, armR: [0.3, 0.2, 0.5], hp: -0.05 }, t);
    const pk = Math.max(seg(t, 28.25, 28.4) * (1 - seg(t, 28.45, 28.6)), seg(t, 28.75, 28.9) * (1 - seg(t, 28.95, 29.1)));
    const brow = seg(t, 29.4, 29.8);
    T.pose({ x: -0.32, z: 0.95, yaw: PI - 0.1, armR: [lerp(0.75, 1.0, pk), 0.15, lerp(0.75, 0.45, pk)], wrist: 1.6, hp: lerp(-0.3, -0.7, brow), face: { open: blink(t), browL: brow * 0.9, browR: -0.2, lookY: 0.7, mouth: { smile: 0.15 * brow } } }, t);
    setCam(V(-2.9, 0.62, lerp(0.45, 0.6, u)), V(-0.3, 0.64, 0.5), 50);
    return { focus: V(0, 0, 0.4), fsize: 4, mood: 0 };
  }],
  // 5.1 Глаза Тимки — прищур
  [30.4, 32.9, (t, u) => {
    K.root.visible = false;
    const sq = seg(t, 31.0, 32.0);
    T.pose({ x: 0, z: 0, yaw: 0, hp: -0.12, face: { open: blink(t + 1.3), squint: sq * 0.6, browAng: sq * 0.5, lookY: 0.3, mouth: { smile: 0.1 } } }, t);
    setCam(V(0, 0.88, lerp(0.9, 0.78, sm(u))), V(0, 0.875, 0.1), 31);
    return { dof: [T.root], focus: V(0, 0, 0), fsize: 3, mood: 0 };
  }],
  // 5.2 Взгляд изнутри шлема
  [32.9, 35.95, (t, u) => {
    K.root.visible = false;
    T.pose({ x: 0.25, z: 0.55, yaw: PI + 0.4, face: { open: blink(t), mouth: { smile: 0.4 } } }, t);
    const yw = Math.sin((t - 32.9) * 1.25) * 0.7, dip = Math.exp(-Math.pow((t - 34.7) / 0.18, 2)) * 0.32;
    const eye = V(0, 2.4, 0), dir = V(Math.sin(yw), -0.03 - dip, Math.cos(yw));
    setCam(eye, eye.clone().add(dir), 70);
    return { focus: V(0, 0, 3), fsize: 10, mood: 0, pov: 0.5 };
  }],
  // 5.3 Рыцарь рубит тюк сена
  [35.95, 37.65, (t, u) => {
    const TC = 37.02, raise = seg(t, 36.55, 36.85), chop = seg(t, 36.88, TC);
    A.bale.position.set(3.2, 0, -3.5);
    A.baleParts.forEach((h, i) => { const k = seg(t, TC, TC + 0.4); h.position.set((i ? 1 : -1) * k * 0.25, 0, 0); h.rotation.z = (i ? -1 : 1) * k * 0.35; });
    K.pose({ x: 1.75, z: -3.5, yaw: PI / 2, lean: chop * 0.3, armR: [lerp(0.4, 3.0, raise) - chop * 2.2, 0.2, 0.2], wrist: lerp(0.2, 0.85, raise) + chop * 0.65, armL: [0.35, 0.25, 0.9], hp: 0.15 }, t);
    T.pose({ x: 0.95, z: -4.25, yaw: PI / 2 - 0.2, armL: [1.55, 0.2, 1.9], armR: [0.3, 0.2, 0.5], ht: 0.1 * Math.sin(t * 20) * seg(t, 37.1, 37.3), face: { open: 0.5, squint: 0.8, brow: 0.5, mouth: { smile: 0.8 } } }, t);
    const pan = seg(t, 36.85, 37.0) * 0.4;
    setCam(V(2.2, 1.25, 1.2), V(1.9 + pan, 1.0, -3.4), 46);
    return { focus: V(2, 0, -3.4), fsize: 6, mood: 2, mblur: t > 36.85 && t < 37.05 ? 2 : 0, bursts: [{ kind: 'straw', t0: TC, p: V(3.2, 0.7, -3.5), n: 120, up: 3.2, spread: 2.2, seed: 21, life: 3 }] };
  }],
  // 6.1 Длинный плащ → телега с сеном
  [37.65, 40.45, (t, u) => {
    K.pose({ x: -1.0, z: -0.6, yaw: 0.2, armR: [0.3, 0.2, 0.5] }, t);
    const lk = seg(t, 38.7, 39.5);
    T.pose({ x: -0.55, z: -3.25, yaw: 0.9, hy: lerp(-0.9, -1.6, lk), hp: lerp(0.35, 0.1, lk), face: { open: blink(t), squintL: 0.7 * seg(t, 39.5, 40), lookX: lerp(-0.6, -0.8, lk), lookY: -0.2, browAng: 0.25, browL: 0.5 * seg(t, 39.5, 40), mouth: { smile: lerp(0.2, 0.85, seg(t, 39.6, 40.1)) } } }, t);
    setCam(V(lerp(1.5, 1.3, u), 0.42, lerp(-1.2, -1.5, u)), V(lerp(-1.2, -4.6, lk), lerp(0.45, 0.95, lk), lerp(-1.7, -5.6, lk)), 40);
    return { focus: V(-2, 0, -3), fsize: 6, mood: 0 };
  }],
  // 6.2 «Я здесь!» — стук по спине и бег
  [40.45, 43.2, (t, u) => {
    const tap = seg(t, 40.5, 40.65) * (1 - seg(t, 40.75, 40.9));
    const run = lin(t, 41.0, 43.2), ang = -PI / 2 + run * 4.6;
    const tp = run > 0 ? V(Math.cos(ang) * 1.5, 0, Math.sin(ang) * 1.5) : V(0.55, 0, -1.3);
    const ty = run > 0 ? ang + PI : -0.35;
    T.pose({ x: tp.x, z: tp.z, yaw: ty, ...(run > 0 ? tWalk(t * 15, 0.85) : {}), lean: run > 0 ? 0.25 : 0, ...(run > 0 ? {} : { armR: [lerp(1.4, 2.1, tap), 0.2, 0.4], wrist: lerp(1.5, 2.2, tap), armL: [0.3, 0.3, 0.5] }), wind: 1, face: { open: blink(t), mouth: { ...talk('timka', t, 0.7), open: Math.max(0.1, env('timka', t)) }, brow: 0.4 } }, t);
    const kyaw = t < 40.9 ? 0 : lerp(0, PI * 1.2, seg(t, 40.9, 43.2));
    K.pose({ x: 0, z: 0, yaw: kyaw, armR: [0.3, 0.2, 0.5], wrap: 0.18 * seg(t, 41.5, 43.2), legL: [Math.sin(t * 6) * 0.2, 0.1], legR: [-Math.sin(t * 6) * 0.2, 0.1] }, t);
    const ca = lerp(-0.65, 0.35, sm(u));
    setCam(V(Math.cos(ca) * 5.6, 1.4, Math.sin(ca) * 5.6), V(0, 1.1, 0), 46);
    return { focus: V(0, 0, 0), fsize: 6, mood: 1 };
  }],
  // 7.1 Сверху: круги, плащ наматывается
  [43.2, 44.95, (t, u) => {
    const ang = -PI / 2 + 4.6 + (t - 43.2) * 4.8;
    T.pose({ x: Math.cos(ang) * 1.35, z: Math.sin(ang) * 1.35, yaw: ang + PI, ...tWalk(t * 16, 0.9), lean: 0.3, side: -0.15, wind: 1 }, t);
    K.pose({ x: 0, z: 0, yaw: -(ang) + PI * 0.5 + 0.3, armR: [0.3, 0.35, 0.4], armL: [0.3, 0.35, 0.6], wrap: lerp(0.2, 0.95, u) }, t);
    setCam(V(0, lerp(8.0, 7.0, u), 0.01), V(0, 0, 0), 46, (t - 43.2) * 1.6);
    return { focus: V(0, 0, 0), fsize: 6, mood: 1 };
  }],
  // 7.2 Рулет подпрыгивает
  [44.95, 47.3, (t, u) => {
    const kp = V(-3.95, 0, -4.15), ky = 0.73, hop = Math.abs(Math.sin(t * 5.5)) * 0.13, d = V(Math.sin(ky), 0, Math.cos(ky));
    K.pose({ x: kp.x, y: hop, z: kp.z, yaw: ky, roll: Math.sin(t * 5.5) * 0.1, armL: [0.05, -0.12, 0], armR: [0.05, -0.12, 0], wrap: 1, sword: false, shield: false, plumeKick: Math.sin(t * 11) * 0.3 }, t);
    dropSword.visible = dropShield.visible = true; dropSword.position.set(-2.6, 0.05, -2.8); dropSword.rotation.set(PI / 2, 0, 0.7); dropShield.position.set(-3.0, 0.06, -2.4); dropShield.rotation.set(-PI / 2, 0, 0.4);
    const sd = V(Math.cos(ky), 0, -Math.sin(ky)), tp2 = kp.clone().add(sd.clone().multiplyScalar(1.5)).add(d.clone().multiplyScalar(0.6));
    T.pose({ x: tp2.x, z: tp2.z, yaw: ky - 1.2, armL: [0.25, 0.6, 1.9], armR: [0.25, 0.6, 1.9], face: { open: blink(t), mouth: { smile: 0.7 }, browL: 0.4 } }, t);
    setCam(kp.clone().add(d.clone().multiplyScalar(7.0)).add(V(0.9, 1.3, -0.6)), kp.clone().add(V(0.35, 1.3, 0)), 44);
    return { focus: kp, fsize: 6, mood: 2 };
  }],
  // 7.3 «Тык.»
  [47.3, 48.35, (t, u) => {
    const kp = V(-3.95, 0, -4.15), ky = 0.73;
    K.pose({ x: kp.x, z: kp.z, yaw: ky, armL: [0.05, -0.12, 0], armR: [0.05, -0.12, 0], wrap: 1, sword: false, shield: false }, t);
    const pk = seg(t, 47.6, 47.72) * (1 - seg(t, 47.85, 48.0));
    const side = V(Math.cos(ky), 0, -Math.sin(ky)); const tp = kp.clone().add(V(Math.sin(ky), 0, Math.cos(ky)).multiplyScalar(1.55)).add(side.clone().multiplyScalar(0.2));
    T.pose({ x: tp.x, z: tp.z, y: 0.04, yaw: ky + PI + 0.25, armR: [lerp(1.0, 1.35, pk), 0.15, lerp(0.6, 0.15, pk)], wrist: 1.55, legL: [0, 0], legR: [0, 0], face: { open: blink(t), brow: 0.6, lookY: 0.5, mouth: { o: 0.25 } } }, t);
    const sideCam = kp.clone().add(side.clone().multiplyScalar(-5.4)).add(V(Math.sin(ky), 0, Math.cos(ky)).multiplyScalar(0.8));
    setCam(sideCam.setY(1.2), kp.clone().add(V(Math.sin(ky), 0, Math.cos(ky)).multiplyScalar(0.8)).setY(1.2), 40);
    return { focus: kp, fsize: 5, mood: 3 };
  }],
  // 7.4 Медленное падение в телегу
  [48.35, 50.0, (t, u) => {
    const kp = V(-3.95, 0, -4.15), ky = 0.73, back = V(-Math.sin(ky), 0, -Math.cos(ky));
    const f1 = Math.pow(lin(t, 48.35, 49.25), 2.2), f2 = seg(t, 49.2, 49.45);
    const pitch = -1.15 * f1 - 0.35 * f2;
    const p = kp.clone().add(back.clone().multiplyScalar(f2 * 0.9)).setY(f2 * 0.95);
    K.pose({ x: p.x, y: p.y, z: p.z, yaw: ky, pitch, armL: [0.05, -0.12, 0], armR: [0.05, -0.12, 0], wrap: 1, sword: false, shield: false, plumeKick: f2 * 0.6, legL: [f2 * 0.4, 0], legR: [f2 * 0.6, 0] }, t);
    hen.g.visible = t > 49.3; const hk = lin(t, 49.3, 50.0); hen.g.position.set(CART.x + 0.6 + hk * 1.4, 1.3 + hk * 1.6 - hk * hk * 1.2, CART.z + 0.4 + hk * 0.9); hen.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (0.4 + Math.sin(t * 40) * 0.9)); hen.g.rotation.y = 0.8;
    T.pose({ x: -2.5, z: -3.0, yaw: -2.2, armL: [0.5, 0.4, 0.6], armR: [0.6, 0.4, 0.6], face: { open: 1, wide: 0.6, mouth: { o: 0.5 } } }, t);
    const side = V(Math.cos(ky), 0, -Math.sin(ky));
    setCam(kp.clone().add(side.clone().multiplyScalar(-5.6)).add(back.clone().multiplyScalar(0.4)).setY(0.75), kp.clone().add(back.clone().multiplyScalar(0.9)).setY(lerp(1.4, 1.0, u)), 44);
    return { focus: kp, fsize: 6, mood: 3, mblur: f2 > 0.02 && f2 < 0.98 ? 2 : 0, bursts: [{ kind: 'straw', t0: 49.32, p: V(CART.x + 0.4, 1.7, CART.z + 0.3), n: 150, up: 3.6, spread: 2.4, seed: 41, life: 3 }] };
  }],
  // 7.5 Тишина → трибуны взрываются
  [50.0, 52.6, (t, u) => {
    T.root.visible = K.root.visible = false;
    setCam(V(0.5, 1.6, -3.5).add(V(0, 0, -seg(t, 50.9, 52.6) * 1.2)), V(-0.5, 3.6, -16), 55);
    return { focus: V(0, 0, -12), fsize: 10, mood: t < 50.85 ? 3 : 1 };
  }],
  // 8.1 Рыцарь в сене снимает шлем и протягивает
  [52.6, 55.5, (t, u) => {
    const kp = V(CART.x + 0.25, 1.05, CART.z + 0.35), off = seg(t, 52.95, 53.55), give = seg(t, 54.1, 54.8);
    K.pose({ x: kp.x, y: 0.72, z: kp.z, yaw: 0.73, dy: -0.35, legL: [1.4, 1.2], legR: [1.3, 1.3], lean: lerp(-0.25, 0.05, give), straw: true, noHelm: off > 0.35, wrap: 0.35, sword: false, shield: false,
      armL: [lerp(0.4, 2.7, off) - give * 2.3, 0.3, lerp(0.6, 1.2, off) - give * 0.6], armR: [lerp(0.4, 2.7, off) - give * 1.3, 0.3 + give * 0.5, lerp(0.6, 1.2, off) - give * 1.0],
      face: { open: 0.35, squint: 0.6, brow: 0.3, mouth: { ...talk('knight', t, 0.7) } } }, t);
    K.helm.g.visible = false; helmP.g.visible = true;
    // шлем между ладонями
    K.root.updateMatrixWorld(true); const hL = K.arms[0].e.getWorldPosition(V(0, 0, 0)), hR = K.arms[1].e.getWorldPosition(V(0, 0, 0));
    const mid = hL.lerp(hR, 0.5 + give * 0.5); const onHead = K.neck.getWorldPosition(V(0, 0, 0));
    const hp = off < 0.35 ? onHead : mid.add(V(0, -0.25, 0));
    helmP.g.position.copy(hp); helmP.g.rotation.set(0, 0.73 + (off > 0.35 ? 0.3 : 0), 0); helmP.glint.forEach(g => g.visible = false);
    T.pose({ x: kp.x + Math.sin(0.73) * 2.3 + Math.cos(0.73) * 0.35, z: kp.z + Math.cos(0.73) * 2.3 - Math.sin(0.73) * 0.35, yaw: 0.73 + PI, hp: -0.35, armL: [lerp(0.2, 1.3, seg(t, 54.6, 55.2)), 0.25, 0.3], armR: [lerp(0.2, 1.3, seg(t, 54.6, 55.2)), 0.25, 0.3], sword: false,
      face: { open: blink(t), wide: 0.4 * (1 - give), lookY: 0.6, brow: 0.5, mouth: { smile: lerp(0.0, 0.9, seg(t, 54.3, 55.0)), o: 0.35 * (1 - seg(t, 54.2, 54.5)) } } }, t);
    { const d = V(Math.sin(0.73), 0, Math.cos(0.73)), s = V(Math.cos(0.73), 0, -Math.sin(0.73)); const mid = kp.clone().add(d.clone().multiplyScalar(1.0)).setY(1.55);
      setCam(kp.clone().add(d.clone().multiplyScalar(lerp(5.6, 5.1, sm(u)))).add(s.clone().multiplyScalar(-1.2)).setY(1.7), kp.clone().add(d.clone().multiplyScalar(0.6)).setY(2.0), 44); }
    return { focus: CART, fsize: 6, mood: 1, hay: true };
  }],
  // 8.2 Тимка надевает огромный шлем
  [55.5, 57.3, (t, u) => {
    K.root.visible = false;
    const lift = seg(t, 55.6, 56.1), down = seg(t, 56.2, 56.6);
    const tp = V(-2.4, 0, -3.9);
    T.pose({ x: tp.x, z: tp.z, yaw: 0.1, helmet: down > 0.85, armL: [lerp(1.3, 3.0, lift) - down * 0.9, 0.35, 0.2 + down * 0.6], armR: [lerp(1.3, 3.0, lift) - down * 0.9, 0.35, 0.2 + down * 0.6], sword: false, lean: -0.05 * down,
      face: { open: blink(t), brow: 0.5, lookY: 0.8 * (1 - down), mouth: { smile: 0.8 } } }, t);
    helmP.g.visible = true; helmP.g.rotation.set(0, 0.1, 0); if (down > 0.85) helmP.setEyes({ angry: 0, lookY: 0.4 });
    T.root.updateMatrixWorld(true); const nk = T.neck.getWorldPosition(V(0, 0, 0));
    helmP.g.position.copy(nk).add(V(0, lerp(lerp(0.45, 1.05, lift), -0.12, down), 0.02));
    helmP.plume.scale.set(1, 1, 1); helmP.plume.rotation.set(Math.sin(t * 3) * 0.06 - 0.08, 0, 0);
    setCam(V(-2.3, lerp(0.4, 0.6, u), -1.5), V(-2.4, lerp(1.0, 1.1, u), -3.9), 44);
    return { dof: [T.root, helmP.g], focus: tp, fsize: 5, mood: 3 };
  }],
  // 8.3 Изнутри шлема: только небо
  [57.3, 59.0, (t, u) => {
    T.root.visible = K.root.visible = false;
    const sw = Math.sin(t * 3) * 0.04;
    setCam(V(-2.4, 1.0, -3.9), V(-2.4 + sw, 3.0, -3.9 + 1.2), 60);
    return { focus: V(0, 0, 0), fsize: 10, mood: 1, pov: 0.22, bird: lin(t, 57.6, 58.8) };
  }],
  // 8.4 «БОНГ» о бочку
  [59.0, 60.4, (t, u) => {
    K.root.visible = false;
    const TB = 59.58, bar = A.barrels[3]; bar.position.set(-1.25, 0, -4.0); bar.rotation.z = t > TB ? Math.sin((t - TB) * 22) * 0.08 * Math.exp(-(t - TB) * 4) : 0;
    const sit = seg(t, TB + 0.15, TB + 0.45);
    const x = t < TB ? lerp(-3.6, -1.95, lin(t, 59.0, TB)) : -1.95 - sit * 0.25;
    T.pose({ x, z: -4.0, yaw: PI / 2, helmet: true, sword: false, ...(t < TB ? tWalk(t * 9, 0.45) : {}), dy: -0.2 * sit, legL: t < TB ? undefined : [1.4 * sit, 0.2], legR: t < TB ? undefined : [1.3 * sit, 0.3], armL: [0.6 + sit * 0.3, 0.5, 0.4], armR: [0.6 + sit * 0.3, 0.5, 0.4], lean: -0.15 * sit }, t);
    if (t >= TB) T.pose({ x, z: -4.0, yaw: PI / 2, helmet: true, sword: false, dy: -0.26 * sit, legL: [1.5 * sit, 0.1], legR: [1.4 * sit, 0.2], armL: [0.5 + sit * 0.5, 0.6, 0.3], armR: [0.5 + sit * 0.5, 0.6, 0.3], lean: -0.2 * sit }, t);
    T.root.updateMatrixWorld(true); const nk = T.neck.getWorldPosition(V(0, 0, 0));
    const vib = t > TB ? Math.sin((t - TB) * 70) * 0.015 * Math.exp(-(t - TB) * 3) : 0;
    helmP.setEyes(t > TB ? { shock: 1, angry: 0, open: 1 } : { angry: 0 }); helmP.g.visible = true; helmP.g.position.copy(nk).add(V(vib, -0.12, 0)); helmP.g.rotation.set(0, PI / 2, vib * 3);
    const hit = t > TB ? Math.exp(-(t - TB) * 7) : 0; helmP.plume.scale.set(1, 1 - hit * 0.6, 1); helmP.plume.rotation.set(-0.08 - hit * 0.8, 0, 0);
    const sh = t > TB && t < TB + 0.3 ? shake(t, 0.03) : V(0, 0, 0);
    setCam(V(-2.1, 0.95, 0.4).add(sh), V(-2.1, 0.75, -4.0), 42);
    return { focus: V(-2, 0, -4), fsize: 5, mood: 1 };
  }],
  // 8.5 Финальный кран над ареной
  [60.4, 70, (t, u) => {
    const bar = A.barrels[3]; bar.position.set(-1.25, 0, -4.0); bar.rotation.z = 0;
    const wv = Math.sin(t * 8) * 0.4;
    T.pose({ x: -2.2, z: -4.0, yaw: PI / 2 - 0.4, helmet: true, sword: false, dy: -0.26, legL: [1.5, 0.1], legR: [1.4, 0.2], armL: [0.6, 0.6, 0.3], armR: [2.4, 0.5 + wv * 0.4, 0.3], lean: -0.2 }, t);
    T.root.updateMatrixWorld(true); const nk = T.neck.getWorldPosition(V(0, 0, 0)); helmP.setEyes({ angry: 0, laugh: 1 }); helmP.g.visible = true; helmP.g.position.copy(nk).add(V(0, -0.12, 0)); helmP.g.rotation.set(0, PI / 2 - 0.4, 0); helmP.plume.scale.set(1, 1, 1);
    const kp = V(CART.x + 0.25, 1.05, CART.z + 0.35), lg = Math.sin(t * 16) * 0.05;
    K.pose({ x: kp.x, y: 0.72, z: kp.z, yaw: 0.9, dy: -0.35, legL: [1.4, 1.2], legR: [1.3, 1.3], lean: -0.3 + lg, straw: true, noHelm: true, wrap: 0.35, sword: false, shield: false, armL: [0.7, 0.4, 1.8], armR: [2.6, 0.4, 0.4], face: { open: 0.2, squint: 1, brow: 0.5, mouth: { open: 0.6 + lg * 3, smile: 0.9 } } }, t);
    const k = sm(lin(t, 60.5, 63.8));
    setCam(V(lerp(0.2, 10, k), lerp(1.3, 24, k), lerp(0.2, 22, k)), V(lerp(-2.6, -3, k), lerp(0.8, 3, k), lerp(-4.2, -24, k)), lerp(44, 50, k));
    return { focus: V(-3, 0, -5), fsize: lerp(6, 20, k), mood: 1 };
  }],
];

// ---------- субтитры (по одному слову) ----------
const KEY = /НЕПОБЕДИМ|ДЕРЕВЯНН|ТЫК|ВЫРОСТ|ХО-ХО/;
const WORDS = [];
TL.lines.forEach(l => l.words.forEach((w, i) => { const nx = l.words[i + 1]; let s = w[0].replace(/[—…:,?!.«»]/g, '').trim().toUpperCase(); if (!s) return; s += w[0].includes('?') ? '?' : w[0].includes('!') ? '!' : ''; WORDS.push({ w: s, t0: w[1], t1: nx ? nx[1] : l.end + 0.12 }); }));
function subtitle(t) {
  const w = WORDS.find(x => t >= x.t0 - 0.03 && t < x.t1); if (!w) return;
  const age = t - w.t0 + 0.03, s = 1 + 0.16 * (1 - sm(age / 0.12));
  octx.save(); octx.translate(GW / 2, GH * 0.69); octx.scale(s, s);
  octx.font = '900 58px Subs'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
  octx.lineWidth = 13; octx.strokeStyle = '#140d08'; octx.strokeText(w.w, 0, 0);
  octx.fillStyle = KEY.test(w.w) ? '#FFC845' : '#ffffff'; octx.fillText(w.w, 0, 0); octx.restore();
}

// ---------- рендер ----------
const small = document.createElement('canvas'); small.width = 180; small.height = 320; const sctx = small.getContext('2d');
const blurC = document.createElement('canvas'); blurC.width = GW; blurC.height = GH; const bctx = blurC.getContext('2d');
const grain = document.createElement('canvas'); grain.width = 256; grain.height = 256; { const g = grain.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
const CHARS = [T.root, K.root, helmP.g, horse.g, hen.g, herald.root, dropSword, dropShield, ...heroes.map(h => h.root)];
function resetVis() {
  CHARS.forEach(c => c.visible = true); heroes.forEach(h => h.root.visible = false); horse.g.visible = false; hen.g.visible = false; herald.root.visible = false; helmP.g.visible = false; dropSword.visible = dropShield.visible = false;
  K.helm.g.visible = true; helmP.setEyes({ empty: 1 });
  A.bale.position.set(3.2, 0, -3.5); A.baleParts.forEach((h, i) => { h.position.set(0, 0, 0); h.rotation.z = 0; });
  A.barrels[3].position.set(2.4, 0, -9.0); A.barrels[3].rotation.z = 0;
}
function prep(sh, t) {
  resetVis();
  const [a, b, fn] = sh; const o = fn(t, clamp((t - a) / (b - a))) || {};
  L.focus(o.focus || V(0, 0, 0), o.fsize || 14);
  A.update(t, o.mood ?? 0);
  bursts(t, o.bursts || []);
  scene.updateMatrixWorld(true);
  return o;
}
function draw(o) {
  if (!o.dof) { renderer.render(scene, cam); octx.drawImage(glc, 0, 0); return; }
  // глубина резкости: фон без героев → размытие; герои поверх резко
  const keep = new Set(o.dof), vis = CHARS.map(c => c.visible);
  CHARS.forEach(c => { if (keep.has(c)) c.visible = false; });
  renderer.render(scene, cam); bctx.filter = 'blur(7px)'; bctx.drawImage(glc, 0, 0); bctx.filter = 'none'; octx.drawImage(blurC, 0, 0);
  CHARS.forEach((c, i) => c.visible = keep.has(c) ? vis[i] : false);
  const others = scene.children.filter(c => !CHARS.includes(c) && !c.isLight && c !== L.sun.target && c !== L.fill.target && c !== L.kick.target);
  const ov = others.map(c => c.visible); others.forEach(c => c.visible = false);
  const fog = scene.fog; scene.fog = null; renderer.setClearColor(0x000000, 0); renderer.render(scene, cam); octx.drawImage(glc, 0, 0);
  others.forEach((c, i) => c.visible = ov[i]); CHARS.forEach((c, i) => c.visible = vis[i]); scene.fog = fog;
}
function helmetPOV(y0) {
  const h = GH * 0.06, y = GH * y0;
  octx.save();
  const g = octx.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, '#120e0b'); g.addColorStop(y0, '#2a241f'); g.addColorStop(1, '#0d0a08');
  octx.fillStyle = g; octx.beginPath(); octx.rect(0, 0, GW, GH); octx.roundRect(GW * 0.06, y - h / 2, GW * 0.88, h, h / 2); octx.fill('evenodd');
  // блики изнанки и заклёпки
  octx.fillStyle = 'rgba(255,220,170,0.06)'; octx.beginPath(); octx.ellipse(GW / 2, y - h * 2.2, GW * 0.45, h * 0.7, 0, 0, 7); octx.fill();
  octx.fillStyle = 'rgba(200,160,90,0.35)'; for (let k = 0; k < 7; k++) { octx.beginPath(); octx.arc(GW * (0.12 + k * 0.127), y + h * 3.2, 7, 0, 7); octx.fill(); octx.beginPath(); octx.arc(GW * (0.12 + k * 0.127), y - h * 3.6, 7, 0, 7); octx.fill(); }
  const sg = octx.createLinearGradient(0, y - h / 2, 0, y + h / 2); sg.addColorStop(0, 'rgba(0,0,0,0.6)'); sg.addColorStop(0.3, 'rgba(0,0,0,0)'); sg.addColorStop(0.7, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.6)');
  octx.fillStyle = sg; octx.fillRect(GW * 0.06, y - h / 2, GW * 0.88, h);
  octx.restore();
}
function bird(k) { // голубь в щели
  const x = lerp(-40, GW + 40, k), y = GH * 0.22 + Math.sin(k * 9) * 6, f = Math.sin(k * 60) * 10;
  octx.save(); octx.fillStyle = '#f4f0ea'; octx.strokeStyle = '#8a8a8a'; octx.lineWidth = 2; octx.beginPath(); octx.ellipse(x, y, 16, 8, 0, 0, 7); octx.fill(); octx.stroke();
  octx.beginPath(); octx.moveTo(x - 4, y); octx.quadraticCurveTo(x - 10, y - 20 - f, x - 24, y - 14 - f); octx.quadraticCurveTo(x - 6, y - 4, x - 4, y); octx.fill(); octx.restore();
}

// ---------- стилизация как в референсе: спидлайны, звёздочки-блики, вспышки ----------
const HITS = [12.62, 25.7, 28.5, 37.02, 47.6, 49.3, 59.58];
const SPEED = [[2.5, 3.4, 0.7], [15.95, 16.6, 0.8], [19.8, 20.6, 0.6], [23.85, 24.4, 0.5], [25.3, 26.0, 0.9], [26.4, 27.3, 0.8], [36.5, 37.4, 0.9], [40.5, 41.3, 0.7], [44.95, 46.0, 0.6], [50.0, 51.0, 0.8], [55.5, 56.1, 0.5]];
function speedLines(k, t, cx = GW / 2, cy = GH * 0.45) {
  if (k <= 0) return; const fr = Math.floor(t * 15); octx.save(); octx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 90; i++) { const a = (i + R(i * 3 + fr) * 0.8) / 90 * PI * 2, r0 = GH * (0.26 + R(i + fr * 7) * 0.22), w = 0.004 + R(i * 5 + fr) * 0.01;
    const al = k * (0.35 + R(i + fr * 3) * 0.55); octx.fillStyle = `rgba(255,250,240,${al})`; octx.beginPath();
    octx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); octx.lineTo(cx + Math.cos(a - w) * GH * 1.2, cy + Math.sin(a - w) * GH * 1.2); octx.lineTo(cx + Math.cos(a + w) * GH * 1.2, cy + Math.sin(a + w) * GH * 1.2); octx.fill(); }
  octx.restore();
}
function star(x, y, s, a) {
  if (a <= 0.01) return; octx.save(); octx.globalCompositeOperation = 'lighter'; octx.translate(x, y);
  const g = octx.createRadialGradient(0, 0, 0, 0, 0, s * 0.8); g.addColorStop(0, `rgba(255,255,240,${a})`); g.addColorStop(1, 'rgba(255,220,160,0)'); octx.fillStyle = g; octx.fillRect(-s, -s, 2 * s, 2 * s);
  octx.fillStyle = `rgba(255,255,250,${a})`; for (const [w, l] of [[s * 0.07, s], [s * 0.04, s * 0.55]]) { octx.rotate(l === s ? 0 : PI / 4); octx.beginPath(); octx.moveTo(0, -l); octx.lineTo(w, 0); octx.lineTo(0, l); octx.lineTo(-w, 0); octx.closePath(); octx.fill(); octx.beginPath(); octx.moveTo(-l, 0); octx.lineTo(0, w); octx.lineTo(l, 0); octx.lineTo(0, -w); octx.closePath(); octx.fill(); }
  octx.restore();
}
const pv = new THREE.Vector3();
function sparkles(t) { // блики на доспехах: проецируем точки шлема/наплечников
  const pts = []; if (K.root.visible) { const ks = [K.helm.g, K.root]; K.root.updateMatrixWorld(true); pts.push(K.helm.g.getWorldPosition(V(0, 0, 0)).add(V(0.12, 0.25, 0.1)), K.root.localToWorld(V(-0.35, 1.75, 0.2)), K.root.localToWorld(V(0.3, 1.2, 0.3))); }
  if (helmP.g.visible) pts.push(helmP.g.getWorldPosition(V(0, 0, 0)).add(V(0.1, 0.25, 0.1)));
  pts.forEach((p, i) => { pv.copy(p).project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1 || Math.abs(pv.y) > 1) return; const per = 1.6 + i * 0.37, ph = ((t + i * 0.55) % per) / per; const a = Math.max(0, 1 - Math.abs(ph - 0.15) / 0.12);
    const d = cam.position.distanceTo(p); star((pv.x + 1) / 2 * GW, (1 - pv.y) / 2 * GH, clamp(260 / d, 40, 160), a); });
}
function grade(t) {
  // контраст + «закатный» сплит: тёплый верх-свет, фиолетовые тени
  octx.globalCompositeOperation = 'soft-light'; const gg = octx.createLinearGradient(0, 0, 0, GH); gg.addColorStop(0, 'rgba(255,150,90,0.35)'); gg.addColorStop(0.55, 'rgba(255,170,110,0.12)'); gg.addColorStop(1, 'rgba(70,40,130,0.5)'); octx.fillStyle = gg; octx.fillRect(0, 0, GW, GH);
  octx.globalCompositeOperation = 'source-over'; bctx.filter = 'contrast(1.16) saturate(1.18)'; bctx.drawImage(out, 0, 0); bctx.filter = 'none'; octx.drawImage(blurC, 0, 0);
}
window.frame = function (t, q = 0.92) {
  let i = SHOTS.findIndex(s => t >= s[0] && t < s[1]); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i]; CT = t; DUTCH = [0, -0.06, 0, 0.05, -0.04, 0.03, 0, 0.06, -0.05, 0.04, -0.06, 0.05, -0.04, 0.05, 0.03, -0.05, 0, 0, 0.04, -0.05, 0.03, 0.05, -0.04, 0.06, 0.03, -0.05, 0.04, 0, -0.04, 0][i] || 0;
  renderer.setClearColor(0x000000, 1);
  let o = prep(sh, t); octx.globalAlpha = 1; draw(o);
  if (o.mblur) { for (let k = 1; k <= o.mblur; k++) { const o2 = prep(sh, t - k / 80); octx.globalAlpha = 1 / (k + 1); renderer.render(scene, cam); octx.drawImage(glc, 0, 0); } octx.globalAlpha = 1; o = prep(sh, t); }
  if (o.bird !== undefined) bird(o.bird);
  if (o.pov) helmetPOV(o.pov);
  sparkles(t);
  // свечение (bloom) + грейд
  sctx.filter = 'blur(8px) brightness(1.1)'; sctx.drawImage(out, 0, 0, 180, 320); sctx.filter = 'none';
  octx.globalCompositeOperation = 'screen'; octx.globalAlpha = 0.32; octx.drawImage(small, 0, 0, GW, GH); octx.globalAlpha = 1;
  grade(t);
  const vg = octx.createRadialGradient(GW / 2, GH * 0.45, GH * 0.25, GW / 2, GH * 0.5, GH * 0.75); vg.addColorStop(0, 'rgba(20,8,24,0)'); vg.addColorStop(1, 'rgba(20,8,24,0.62)'); octx.fillStyle = vg; octx.fillRect(0, 0, GW, GH);
  // спидлайны и вспышки на ударах
  let sp = 0; SPEED.forEach(([a, b, k]) => { if (t >= a && t < b) sp = Math.max(sp, k * (1 - lin(t, a + (b - a) * 0.6, b))); });
  let fl = 0; HITS.forEach(h => { if (t >= h && t < h + 0.5) { sp = Math.max(sp, 1 - (t - h) / 0.5); fl = Math.max(fl, 1 - (t - h) / 0.12); } });
  speedLines(sp, t);
  if (fl > 0) { octx.globalCompositeOperation = 'screen'; octx.fillStyle = `rgba(255,240,215,${fl * 0.45})`; octx.fillRect(0, 0, GW, GH); octx.globalCompositeOperation = 'source-over'; }
  // «удар» по кадру на склейке
  const cutAge = t - sh[0]; if (i > 0 && cutAge < 0.1) { octx.globalAlpha = 0.5 * (1 - cutAge / 0.1); const z = 1.06; octx.drawImage(out, -GW * (z - 1) / 2, -GH * (z - 1) / 2, GW * z, GH * z); octx.globalAlpha = 1; }
  octx.globalAlpha = 0.04; octx.globalCompositeOperation = 'overlay'; const gx = Math.floor(R(Math.floor(t * 30)) * 256), gy = Math.floor(R(Math.floor(t * 30) + 7) * 256);
  for (let x = -gx; x < GW; x += 256) for (let y = -gy; y < GH; y += 256) octx.drawImage(grain, x, y);
  octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  // затемнение в начале и в конце
  const fade = Math.max(1 - lin(t, 0, 0.25), lin(t, TL.dur - 0.5, TL.dur)); if (fade > 0) { octx.fillStyle = `rgba(0,0,0,${fade})`; octx.fillRect(0, 0, GW, GH); }
  if (!window.NOSUB) subtitle(t);
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SHOTS;
window.ready = true;
