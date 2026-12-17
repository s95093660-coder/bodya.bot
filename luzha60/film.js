// «Самая коварная лужа в мире» — 3D-мультфильм 54,1 с (+ баннер 5,9 с = 60 с) по мему: мужчина на замёрзшей луже, провал, всплеск,
// выбирается, второй треск под ногой, уходит другой дорогой, лужа снова замерзает. Голос рассказчика + звук мема, субтитры.
// Всё — функция времени: window.frame(T) → JPEG 1080×1920. Физика идёт во «внутреннем» времени ST(T) (замедление на всплеске).
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, house, pine, skyDome, snow } from './world.js';
import { char3d } from './char3d.js';
const H = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let _sd = 777; const RND = () => { _sd = (_sd * 16807) % 2147483647; return (_sd - 1) / 2147483646; };
const GW = 720, GH = 1280, PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a)), V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const bump = (t, a, b) => (t > a && t < b) ? Math.sin((t - a) / (b - a) * PI) : 0;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xDCE6F1, 24, 95);
const cam = new THREE.PerspectiveCamera(40, GW / GH, 0.03, 900);
function look(p, t, fov = 40) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(t); }
// ---------- время: замедление на всплеске ----------
const TL = window.TIMELINE, DUR = TL.dur, SUBS = TL.subs;
const SM0 = 29.3, SM1 = 30.3, SK = 0.35, ST = T => T < SM0 ? T : T < SM1 ? SM0 + (T - SM0) * SK : T - (SM1 - SM0) * (1 - SK);
// события (реальное время ролика без баннера; физика — в ST)
const TICK = 18.08, SLOWC = [19.0, 23.0], TICK2 = 23.8, SPREAD = [28.75, 29.2], TB = 29.2, S0 = 29.24;
const EMER = [37.6, 39.0], SP = ST(37.6), CH = ST(41.0), SLIDE = ST(42.2), PLOP = ST(42.45);
const PX = 2.95, PZ = 0.15, PCRK = [46.95, 48.0], PCOL = 48.4, FREEZE = [52.6, 54.0]; // второй, маленький лёд у края
// ---------- небо, свет ----------
sc.add(skyDome([[0, '#7EA7DA'], [0.38, '#B9D0EA'], [0.5, '#E8EFF6'], [1, '#E8EFF6']]));
sc.add(new THREE.HemisphereLight(0xD2E2FF, 0xF2F4F8, 1.25));
const sun = new THREE.DirectionalLight(0xFFE2C2, 2.6); sun.position.set(-7, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sc.add(sun, sun.target);
// ---------- текстуры ----------
const asphT = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#5F6269'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16000; i++) { const v = RND(); x.fillStyle = v < 0.5 ? `rgba(20,22,26,${0.1 + RND() * 0.2})` : `rgba(210,212,218,${0.06 + RND() * 0.12})`; const s = 1 + RND() * 3; x.fillRect(RND() * w, RND() * h, s, s); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(28,32,40,${0.08 + RND() * 0.12})`; x.beginPath(); x.ellipse(RND() * w, RND() * h, 40 + RND() * 140, 20 + RND() * 80, RND() * 3, 0, 7); x.fill(); }
  x.lineCap = 'round'; for (let i = 0; i < 46; i++) { let px = RND() * w, py = RND() * h, a = RND() * 7; x.strokeStyle = `rgba(25,25,30,${0.35 + RND() * 0.3})`; x.lineWidth = 1 + RND() * 1.6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 14; k++) { a += (RND() - 0.5) * 1.2; px += Math.cos(a) * 12; py += Math.sin(a) * 12; x.lineTo(px, py); } x.stroke(); }
}); asphT.repeat.set(1 / 7, 1 / 7);
const snowT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#F3F7FD'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(150,170,215,${0.06 + RND() * 0.08})`; x.beginPath(); x.ellipse(RND() * w, RND() * h, 30 + RND() * 80, 10 + RND() * 30, 0, 0, 7); x.fill(); } for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + RND() * 0.6})`; x.fillRect(RND() * w, RND() * h, 1.5, 1.5); } }, { rep: [3, 3] });
const dirtySnowT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#DCE2EA'; x.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(90,85,80,${0.05 + RND() * 0.12})`; x.beginPath(); x.ellipse(RND() * w, RND() * h, 6 + RND() * 30, 4 + RND() * 14, RND() * 3, 0, 7); x.fill(); } }, { rep: [2, 2] });
const puffT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const starT = canvasTex(128, 128, (x) => { x.translate(64, 64); x.fillStyle = '#FFE14A'; x.strokeStyle = '#2A1E10'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 - PI / 2, r = i % 2 ? 22 : 54; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); x.fill(); });
const SM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o });
const snowM = SM(0xffffff, { map: snowT, roughness: 0.95 });
// ---------- земля с ямой-лужей ----------
const RX = 1.9, RZ = 1.4, WY = -0.05;
const gs = new THREE.Shape(); gs.moveTo(-70, -70); gs.lineTo(70, -70); gs.lineTo(70, 70); gs.lineTo(-70, 70); gs.closePath();
const hole = new THREE.Path(); for (let i = 0; i <= 96; i++) { const a = i / 96 * PI * 2; hole[i ? 'lineTo' : 'moveTo'](RX * Math.cos(a), -RZ * Math.sin(a)); } gs.holes.push(hole);
const gg = new THREE.ShapeGeometry(gs, 24); gg.rotateX(-PI / 2); const ground = new THREE.Mesh(gg, SM(0xffffff, { map: asphT, roughness: 0.78 })); ground.receiveShadow = true; sc.add(ground);
const lineM = SM(0xE6BE36, { roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
for (const [x, z, a, l] of [[-3.3, -0.4, 0.55, 9], [-0.2, -3.3, 0.55, 3.2], [-6.8, 0.4, 0.55, 9], [-10.2, 0.4, 0.55, 9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, l), lineM); m.rotation.set(-PI / 2, 0, a); m.position.set(x, 0.004, z); m.receiveShadow = true; sc.add(m); }
// яма: стенки, дно, кромка слякоти
const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 2.3, 72, 1, true), SM(0x3A3530, { side: THREE.BackSide, roughness: 1 })); wall.scale.set(RX, 1, RZ); wall.position.y = -1.15; sc.add(wall);
const bot = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), SM(0x2A2622)); bot.rotation.x = -PI / 2; bot.scale.set(RX, RZ, 1); bot.position.y = -2.3; sc.add(bot);
const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 10, 120), SM(0xffffff, { map: dirtySnowT, roughness: 0.9 })); rim.rotation.x = PI / 2; rim.scale.set(RX, RZ, 0.45); rim.receiveShadow = rim.castShadow = true; sc.add(rim);
{ const sg = new THREE.SphereGeometry(1, 14, 8), m = SM(0xffffff, { map: dirtySnowT }); for (let i = 0; i < 34; i++) { const a = H(i) * PI * 2, k = 1.02 + H(i + 50) * 0.06, s = 0.07 + H(i + 9) * 0.1; const b = new THREE.Mesh(sg, m); b.position.set(Math.cos(a) * RX * k, 0, Math.sin(a) * RZ * k); b.scale.set(s * 1.6, s * 0.45, s); b.rotation.y = -a; b.castShadow = b.receiveShadow = true; sc.add(b); } }
// ---------- окружение: сугробы, дома, деревья ----------
{ const sg = new THREE.SphereGeometry(1, 18, 10);
  const bank = (x0, x1, z, hh, ww, dz = 0) => { const n = Math.ceil(Math.abs(x1 - x0) / 0.75); for (let i = 0; i <= n; i++) { const k = i / n, r = ww * (0.75 + H(i * 3 + x0) * 0.5); const b = new THREE.Mesh(sg, snowM); b.position.set(lerp(x0, x1, k), 0, z + k * dz + (H(i + z) - 0.5) * 0.6); b.scale.set(r * 1.3, hh * (0.7 + H(i * 7 + z) * 0.5), r); b.castShadow = b.receiveShadow = true; sc.add(b); } };
  bank(-34, 34, -6.6, 0.95, 1.2); bank(-8.5, -7.2, -6, 0.8, 1.1, 18); bank(8.2, 7.4, -6, 0.8, 1.1, 18); bank(-4.4, -3.0, 4.6, 0.5, 0.7); bank(3.6, 5.2, 5.4, 0.45, 0.7);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), snowM); lawn.rotation.x = -PI / 2; lawn.position.set(0, 0.02, -46.5); lawn.receiveShadow = true; sc.add(lawn); }
[[-17, -21, '#D8CDB8', '#5A4A4A'], [-8, -19, '#E8E4DC', '#4A4E5A'], [2, -22, '#C8D4E0', '#5A4A4A'], [11, -20, '#E4D2B8', '#3E4652'], [20, -22, '#D0C0B0', '#5A4E4A'], [-27, -24, '#E0E0E4', '#4A4E5A'], [29, -25, '#C8C0B8', '#4A4A52']].forEach(([x, z, col, roof], i) => {
  const hs = house({ w: 5 + H(i) * 2, d: 5, h: 2.8 + H(i + 4) * 0.8, col, roof, snow: 1, wins: [[-0.27, 0.55], [0.27, 0.55]], door: 0 }); hs.g.position.set(x, 0, z); hs.g.rotation.y = (H(i + 9) - 0.5) * 0.2; sc.add(hs.g); });
function bareTree(s, seed) { const g = new THREE.Group(), m = SM(0x4C3E36, { roughness: 1 }), cg = new THREE.CylinderGeometry(0.7, 1, 1, 6);
  const br = (p, dir, len, r, dp) => { const c = new THREE.Mesh(cg, m); c.scale.set(r, len, r); c.position.copy(p).addScaledVector(dir, len / 2); c.quaternion.setFromUnitVectors(UP, dir); c.castShadow = true; g.add(c); const e = p.clone().addScaledVector(dir, len);
    if (dp > 0) for (let i = 0; i < (dp > 2 ? 2 : 3); i++) { const d2 = dir.clone().add(V((H(seed++) - 0.5) * 1.3, 0.25 + H(seed++) * 0.45, (H(seed++) - 0.5) * 1.3)).normalize(); br(e, d2, len * 0.7, r * 0.62, dp - 1); } };
  br(V(0, 0, 0), UP, 2.3 * s, 0.13 * s, 4); return g; }
[[-12, -10, 1.3], [-5.5, -12, 1.1], [6.5, -11, 1.4], [14, -9.5, 1.2], [-20, -13, 1.5], [22, -14, 1.3], [0.5, -15, 1.0]].forEach(([x, z, s], i) => { const t = bareTree(s, i * 100 + 1); t.position.set(x, 0, z); t.rotation.y = i; sc.add(t); });
[[-9.5, -14, 1.8], [9.5, -15, 2.1], [-24, -18, 2.2], [17, -17, 1.9], [26, -18, 2.4]].forEach(([x, z, s]) => { const p = pine(s, 0x24503E, 1); p.position.set(x, 0, z); sc.add(p); });
{ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5, 10), SM(0x3A3E46, { roughness: 0.6, metalness: 0.5 })); pole.position.set(-6.5, 2.5, -3.5); pole.castShadow = true; sc.add(pole); const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), pole.material); arm.position.set(-6.0, 4.95, -3.5); sc.add(arm); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.25), SM(0x2A2E36)); lamp.position.set(-5.5, 4.9, -3.5); sc.add(lamp); }
const SNOW = snow(1400, 9); sc.add(SNOW.pts);
// ---------- герой ----------
const MAN = char3d('MAN', 1.85); sc.add(MAN.g);
// ---------- отражения: кубкарта сцены от лужи ----------
const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }); const cubeCam = new THREE.CubeCamera(0.1, 500, cubeRT); cubeCam.position.set(0, 0.15, 0);
// ---------- вода ----------
const wg = new THREE.RingGeometry(0.0, 1.03, 120, 36); wg.rotateX(-PI / 2); const WB = wg.attributes.position.array.slice();
const waterM = new THREE.MeshPhysicalMaterial({ color: 0x2C434C, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.97, envMapIntensity: 1.25 });
const water = new THREE.Mesh(wg, waterM); water.scale.set(RX, 1, RZ); water.position.y = WY; water.receiveShadow = true; sc.add(water);
const foamT = canvasTex(512, 512, (x) => { for (let i = 0; i < 260; i++) { const a = RND() * PI * 2, r = Math.pow(RND(), 0.7) * 230; x.fillStyle = `rgba(255,255,255,${0.15 + RND() * 0.45})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 4 + RND() * 18, 3 + RND() * 10, a, 0, 7); x.fill(); } const g = x.createRadialGradient(256, 256, 120, 256, 256, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 512, 512); });
const foam = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: foamT, transparent: true, depthWrite: false, roughness: 0.9, opacity: 0 })); m.rotation.x = -PI / 2; m.renderOrder = 3; sc.add(m); return m; });
function waveY(r, ts) {
  let y = 0.003 * Math.sin(r * 7 - ts * 1.4);
  if (ts > S0) { const u = ts - S0, front = 0.35 + 2.0 * u; y += 0.085 * Math.exp(-u * 0.75) * Math.sin(10 * r - 15 * u) * Math.exp(-Math.max(0, r - front) * 9); if (u < 0.6) y -= 0.22 * Math.exp(-r * r * 5) * Math.sin(u / 0.6 * PI); }
  if (ts > SP) { const u = ts - SP; y += 0.045 * Math.exp(-u * 1.1) * Math.sin(12 * r - 14 * u) * Math.exp(-Math.max(0, r - 0.3 - 1.8 * u) * 9); }
  if (ts > SP + 0.5) y += 0.007 * Math.sin(14 * r - 5 * ts) * Math.exp(-r * 1.2);
  return y;
}
function updWater(ts) { const p = wg.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const bx = WB[i], bz = WB[i + 2], r = Math.hypot(bx * RX, bz * RZ); p[i + 1] = waveY(r, ts) * (r > 0.95 * RX ? clamp((RX * 1.03 - r) / 0.12) : 1); } wg.attributes.position.needsUpdate = true; wg.computeVertexNormals(); }
// ---------- лёд: осколки + трещины на одной текстуре ----------
const FR = [0, 0.24, 0.52, 0.8, 1.0], NS = [5, 8, 12, 16];
const J = (b, a) => b === 4 ? 0.99 : b === 0 ? 1 : 1 + 0.07 * Math.sin(3 * a + b * 1.7) + 0.04 * Math.sin(7 * a + b * 2.3);
const EP = (f, Jv, a) => [RX * f * Jv * Math.cos(a), RZ * f * Jv * Math.sin(a)];
const ANG = NS.map((n, k) => Array.from({ length: n }, (_, j) => 2 * PI * j / n + k * 0.37 + (H(k * 31 + j) - 0.5) * 0.5 * (2 * PI / n)));
const RE = (k, j) => { const n = NS[k], a = j < n ? ANG[k][j] : ANG[k][j - n] + 2 * PI, jj = j % n; return [0, 1 / 3, 2 / 3, 1].map(s => { const f = lerp(FR[k], FR[k + 1], s), ja = (s > 0 && s < 1) ? (H(k * 97 + jj * 13 + s * 7) - 0.5) * 0.14 / (f * 1.6 + 0.02) : 0; return EP(f, lerp(J(k, a + ja), J(k + 1, a + ja), s), a + ja); }); };
const ARC = (b, a0, a1) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.09)), o = []; for (let i = 1; i < n; i++) { const a = lerp(a0, a1, i / n); o.push(EP(FR[b], J(b, a), a)); } return o; };
const iceBase = document.createElement('canvas'); iceBase.width = iceBase.height = 2048; { const x = iceBase.getContext('2d'); x.scale(2, 2); const C = (wx, wz) => [(wx + 2) * 256, (wz + 2) * 256];
  x.save(); x.translate(512, 512); x.scale(RX * 256, RZ * 256); const g = x.createRadialGradient(0, 0, 0.2, 0, 0, 1.05); g.addColorStop(0, 'rgba(190,220,245,0.30)'); g.addColorStop(0.75, 'rgba(215,235,250,0.42)'); g.addColorStop(1, 'rgba(245,250,255,0.85)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1.05, 0, 7); x.fill(); x.restore();
  for (let i = 0; i < 70; i++) { const a = RND() * 7, r = Math.sqrt(RND()) * 0.95; let [px, py] = C(Math.cos(a) * r * RX, Math.sin(a) * r * RZ), an = RND() * 7; x.strokeStyle = `rgba(255,255,255,${0.12 + RND() * 0.2})`; x.lineWidth = 2 + RND() * 6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { an += (RND() - 0.5) * 0.8; px += Math.cos(an) * 14; py += Math.sin(an) * 14; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 160; i++) { const a = RND() * 7, r = Math.sqrt(RND()) * 0.9, [px, py] = C(Math.cos(a) * r * RX, Math.sin(a) * r * RZ), s = 2 + Math.pow(RND(), 3) * 10; x.fillStyle = 'rgba(255,255,255,0.22)'; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(px - s * 0.35, py - s * 0.35, s * 0.25, 0, 7); x.fill(); }
  for (let i = 0; i < 3; i++) { const [px, py] = C(-0.9 + i * 0.8, 0.5 - i * 0.4); x.save(); x.translate(px, py); x.rotate(i * 2.1); x.fillStyle = ['rgba(150,80,30,0.7)', 'rgba(170,110,40,0.65)', 'rgba(120,70,30,0.7)'][i]; x.beginPath(); x.ellipse(0, 0, 26, 12, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(80,40,10,0.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-30, 0); x.lineTo(26, 0); x.stroke(); x.restore(); } }
const iceC = document.createElement('canvas'); iceC.width = iceC.height = 2048; const IX = iceC.getContext('2d'); const iceT = new THREE.CanvasTexture(iceC); iceT.colorSpace = THREE.SRGBColorSpace; iceT.repeat.set(0.25, 0.25); iceT.offset.set(0.5, 0.5); iceT.anisotropy = 8;
// трещины: полилинии с «временем прихода» td (м от центра удара)
const CRK = []; { const R2 = ([x, z]) => Math.hypot(x, z);
  NS.forEach((n, k) => { for (let j = 0; j < n; j++) CRK.push(RE(k, j).map(p => ({ x: p[0], z: p[1], td: R2(p) }))); });
  for (let b = 1; b <= 3; b++) { const n = 400, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, [x, z] = EP(FR[b], J(b, a), a); let dmin = 9; for (const k of [b - 1, b]) for (const aa of ANG[k]) { let d = Math.abs(((a - aa) % (2 * PI) + 3 * PI) % (2 * PI) - PI); dmin = Math.min(dmin, d); } pts.push({ x, z, td: Math.hypot(x, z) + dmin * Math.hypot(x, z) * 0.55 }); } CRK.push(pts); }
  for (let i = 0; i < 16; i++) { let a = H(i + 300) * PI * 2, x = 0, z = 0; const pts = [{ x, z, td: 0 }]; const L = 0.4 + H(i + 400) * 1.2; for (let s = 0; s < L; s += 0.05) { a += (H(i * 50 + s * 100) - 0.5) * 0.7; x += Math.cos(a) * 0.05 * RX / 1.6; z += Math.sin(a) * 0.05 * RZ / 1.6; pts.push({ x, z, td: Math.hypot(x, z) * 1.05 }); } CRK.push(pts); } }
let lastP = -1;
function drawIce(P) { if (Math.abs(P - lastP) < 0.004) return; lastP = P; IX.setTransform(1, 0, 0, 1, 0, 0); IX.clearRect(0, 0, 2048, 2048); IX.drawImage(iceBase, 0, 0); IX.setTransform(2, 0, 0, 2, 0, 0); if (P <= 0) { iceT.needsUpdate = true; return; }
  IX.lineCap = IX.lineJoin = 'round';
  for (const pass of [0, 1]) { IX.strokeStyle = pass ? 'rgba(40,70,95,0.55)' : 'rgba(255,255,255,0.95)'; IX.lineWidth = pass ? 1.2 : 4.2; IX.beginPath();
    for (const pl of CRK) { let started = false; for (let i = 0; i < pl.length - 1; i++) { const a = pl[i], b = pl[i + 1]; const ta = Math.min(a.td, b.td); if (ta > P) { started = false; continue; } const tb = Math.max(a.td, b.td), [p, q] = a.td <= b.td ? [a, b] : [b, a]; const k = tb > P ? (P - ta) / Math.max(1e-4, tb - ta) : 1; const ex = p.x + (q.x - p.x) * k, ez = p.z + (q.z - p.z) * k;
        IX.moveTo((p.x + 2) * 256 + pass * 1.2, (p.z + 2) * 256 + pass * 1.2); IX.lineTo((ex + 2) * 256 + pass * 1.2, (ez + 2) * 256 + pass * 1.2); } }
    IX.stroke(); }
  iceT.needsUpdate = true; }
const iceM = new THREE.MeshPhysicalMaterial({ map: iceT, transparent: true, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 });
const SHARDS = []; NS.forEach((n, k) => { for (let j = 0; j < n; j++) {
  const a0 = ANG[k][j], a1 = j + 1 < n ? ANG[k][j + 1] : ANG[k][0] + 2 * PI; let pts = [...RE(k, j), ...ARC(k + 1, a0, a1), ...RE(k, j + 1).reverse()]; if (k > 0) pts.push(...ARC(k, a1, a0)); else pts.pop();
  let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= pts.length; cz /= pts.length;
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(-cx, -0.03, -cz);
  const m = new THREE.Mesh(g, iceM); m.position.set(cx, 0, cz); m.renderOrder = 2; m.castShadow = false; m.receiveShadow = true; sc.add(m);
  const d = Math.hypot(cx, cz); SHARDS.push({ m, k, j, c: V(cx, 0, cz), d, ax: V(-cz, 0, cx).normalize(), sp: V(H(k * 40 + j) - 0.5, H(k * 41 + j + 3), H(k * 43 + j + 7) - 0.5).normalize(), i: SHARDS.length }); } });
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
function updIce(ts) {
  const P = ts < TICK ? 0 : ts < SLOWC[0] ? 0.33 * io(ts, TICK, TICK + 0.12) : ts < TICK2 ? lerp(0.33, 0.9, io(ts, SLOWC[0], SLOWC[1])) : ts < SPREAD[0] ? lerp(0.9, 1.25, io(ts, TICK2, TICK2 + 0.2)) : ts < TB ? lerp(1.25, 2.4, Math.pow(clamp((ts - SPREAD[0]) / (SPREAD[1] - SPREAD[0])), 1.6)) : 3; drawIce(P);
  for (const s of SHARDS) { const u = ts - TB - s.d * 0.08; const m = s.m;
    if (u <= 0) { m.position.copy(s.c); m.quaternion.identity(); continue; }
    const bob = 0.012 * Math.sin(1.8 * ts + s.i), wob = 0.05 * Math.sin(1.3 * ts + s.i * 2) * clamp(u);
    if (s.k === 0) { const fly = Math.max(0, 2.7 * u - 4.9 * u * u), dr = lerp(1, 0.85 / Math.max(0.05, s.d), clamp(u * 1.4)); m.position.set(s.c.x * dr, fly - 0.04 * clamp(u * 3) + bob, s.c.z * dr); q1.setFromAxisAngle(s.sp, 7 * Math.min(u, 0.55) + 0.25); q2.setFromAxisAngle(s.ax, wob); m.quaternion.copy(q1).multiply(q2); }
    else { const A = [0, 1.0, 0.5, 0.14][s.k], th = A * Math.exp(-1.1 * u) * (1 - Math.exp(-14 * u)) + [0, 0.14, 0.08, 0.03][s.k] + wob; const dr = 1 + [0, 0.28, 0.1, 0][s.k] * (1 - Math.exp(-u * 1.5)); m.position.set(s.c.x * dr, -0.13 * [0, 1, 0.6, 0.2][s.k] * Math.exp(-1.6 * u) * (1 - Math.exp(-10 * u)) - 0.025 * clamp(u * 2) + bob, s.c.z * dr); m.quaternion.setFromAxisAngle(s.ax, th); } } }
// ---------- брызги ----------
const dropG = new THREE.SphereGeometry(1, 10, 8), dropM = new THREE.MeshPhysicalMaterial({ color: 0xA8C4D6, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.88, envMapIntensity: 1.4 });
const tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), tsv = new THREE.Vector3();
function emitter(N, gen) { const im = new THREE.InstancedMesh(dropG, dropM, N); im.frustumCulled = false; im.castShadow = true; im.renderOrder = 4; sc.add(im); const P = Array.from({ length: N }, (_, i) => gen(i));
  return { im, upd(ts, org) { for (let i = 0; i < N; i++) { const p = P[i], u = ts - p.t0; let vis = u > 0 && u < p.life; if (vis) { const o = org ? org(p) : p.o; tv.set(o.x + p.v.x * u, o.y + p.v.y * u - 4.9 * u * u, o.z + p.v.z * u); if (tv.y < WY - 0.02 && p.v.y - 9.8 * u < 0 && Math.hypot(tv.x / RX, tv.z / RZ) < 1.1) vis = false; if (tv.y < -0.02 && Math.hypot(tv.x / RX, tv.z / RZ) >= 1.1) vis = false; }
      if (!vis) { tmpM.makeScale(0, 0, 0); im.setMatrixAt(i, tmpM); continue; }
      const vy = p.v.y - 9.8 * u; tsv.set(p.v.x, vy, p.v.z); const sp = tsv.length(); tq.setFromUnitVectors(UP, tsv.normalize()); const r = p.r * (u < 0.05 ? u / 0.05 : 1); tmpM.compose(tv, tq, V(r, r * (1 + sp * 0.16), r)); im.setMatrixAt(i, tmpM); } im.instanceMatrix.needsUpdate = true; } }; }
const BIG = emitter(800, i => { const a = H(i) * PI * 2, rr = 0.3 + H(i + 1000) * 0.8, up = H(i + 2000); return { t0: S0 + 0.02 + Math.pow(H(i + 3000), 1.5) * 0.3, o: V(Math.cos(a) * rr * 1.1, WY, Math.sin(a) * rr * 0.85), v: V(Math.cos(a) * (0.6 + up * 2.6), 2.6 + Math.pow(H(i + 4000), 0.7) * 5.2, Math.sin(a) * (0.6 + up * 2.6)), r: 0.01 + Math.pow(H(i + 5000), 2.5) * 0.035, life: 3 }; });
const POP = emitter(160, i => { const a = H(i + 77) * PI * 2, sp = 0.4 + H(i + 78) * 1.4; return { t0: SP + H(i + 79) * 0.15, o: V(Math.cos(a) * 0.3, WY, Math.sin(a) * 0.25), v: V(Math.cos(a) * sp, 1.5 + H(i + 80) * 2.6, Math.sin(a) * sp), r: 0.01 + Math.pow(H(i + 81), 3) * 0.03, life: 2 }; });
let MOUTH = V(0, 0.4, 0.3); const SPIT = emitter(70, i => ({ t0: 999 + i * 0.005, o: null, v: V((H(i + 90) - 0.5) * 0.25, 1.5 + H(i + 91) * 0.5 - i * 0.008, 2.0 + H(i + 92) * 0.4), r: 0.012 + H(i + 93) * 0.012, life: 1.5 }));
const PLOPE = emitter(50, i => { const a = H(i + 600) * PI * 2, sp = 0.3 + H(i + 601) * 0.8; return { t0: PLOP + H(i + 602) * 0.05, o: V(0.55 + Math.cos(a) * 0.08, WY, 0.25 + Math.sin(a) * 0.08), v: V(Math.cos(a) * sp, 1.2 + H(i + 603) * 1.6, Math.sin(a) * sp), r: 0.008 + H(i + 604) * 0.018, life: 1.2 }; });
// корона всплеска + столб
const crownT = canvasTex(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(235,245,255,0.95)'); g.addColorStop(0.7, 'rgba(240,248,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 64; i++) { const px = i / 64 * w; x.lineTo(px, (i % 2 ? 0.05 : 0.35 + H(i) * 0.3) * h); } x.lineTo(w, h); x.fill(); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(255,255,255,${0.2 + H(i + 9) * 0.5})`; x.lineWidth = 1 + H(i) * 4; const px = H(i + 3) * w; x.beginPath(); x.moveTo(px, h); x.lineTo(px + (H(i + 5) - 0.5) * 10, h * (0.2 + H(i + 7) * 0.5)); x.stroke(); } }, { aniso: 4 });
crownT.wrapS = THREE.RepeatWrapping; crownT.repeat.set(3, 1);
const crownM = new THREE.MeshStandardMaterial({ map: crownT, color: 0xB8D0E0, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.25, envMapIntensity: 0.8 });
const cgeo = new THREE.CylinderGeometry(1.35, 1, 1, 64, 6, true); cgeo.translate(0, 0.5, 0); const crown = new THREE.Mesh(cgeo, crownM); crown.renderOrder = 5; sc.add(crown);
const jet = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0xB4CCDC, transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.3 })); jet.renderOrder = 5; sc.add(jet);
const MIST = Array.from({ length: 26 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xC8DAE6, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 6; sc.add(s); return s; });
function updSplash(ts) { const u = ts - S0;
  if (u > 0 && u < 1.6) { const r = 0.35 + 1.05 * (1 - Math.exp(-u * 4)), h = 1.5 * (u / 0.28) * Math.exp(1 - u / 0.28); crown.visible = true; crown.scale.set(r, Math.max(0.01, h), r * 0.8); crown.position.set(0, WY, 0); crownM.opacity = 0.7 * clamp(1.4 - u * 1.1); } else crown.visible = false;
  const uj = u - 0.42; if (uj > 0 && uj < 1.0) { jet.visible = true; const h = 0.8 * Math.sin(clamp(uj / 0.9) * PI); jet.material.opacity = 0.7 * clamp((1 - uj) * 3); jet.scale.set(1 + uj * 0.6, Math.max(0.02, h), 1 + uj * 0.6); jet.position.set(0, WY + h * 0.5, 0); } else jet.visible = false;
  MIST.forEach((s, i) => { const t0 = S0 + 0.03 + H(i) * 0.25, k = ts - t0; if (k < 0 || k > 2.2) { s.visible = false; return; } s.visible = true; const a = H(i + 1) * PI * 2, rr = 0.6 + k * (0.7 + H(i + 2)); s.position.set(Math.cos(a) * rr, 0.3 + k * (0.5 + H(i + 3) * 0.6), Math.sin(a) * rr * 0.8); const sz = 0.6 + k * 1.1; s.scale.set(sz, sz, 1); s.material.opacity = 0.22 * clamp(k * 8) * clamp(1 - k / 2.2); });
  [[S0, 0.5, 1.7, 3.5], [SP, 0.3, 0.9, 2.5]].forEach(([t0, r0, r1, life], i) => { const k = ts - t0, f = foam[i]; if (k < 0 || k > life) { f.visible = false; return; } f.visible = true; const r = lerp(r0, r1, 1 - Math.exp(-k * 1.5)); f.scale.set(r, r * 0.8, 1); f.position.set(0, WY + waveY(0, ts) + 0.012, 0); f.material.opacity = 0.9 * clamp(k * 10) * clamp(1 - k / life); }); }
// пузыри на поверхности, пока герой под водой
const bubG = new THREE.SphereGeometry(1, 16, 10, 0, PI * 2, 0, PI / 2), bubM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.02, clearcoat: 1, envMapIntensity: 1.5 });
const BUBS = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(bubG, bubM); m.renderOrder = 4; sc.add(m); return { m, t0: ST(30.8) + H(i + 700) * (SP - ST(30.8) - 0.3), a: H(i + 701) * PI * 2, r: H(i + 702) * 0.35, s: 0.02 + Math.pow(H(i + 703), 2) * 0.07 + (i === 0 ? 0.08 : 0) }; }); BUBS[0].t0 = ST(36.4); BUBS[0].r = 0.05;
// ледышка на голову + звёздочки + пар изо рта
const chunk = (() => { const pts = [[0, 0.16], [0.13, 0.09], [0.15, -0.05], [0.03, -0.14], [-0.12, -0.1], [-0.15, 0.04]].map(([a, b]) => new THREE.Vector2(a * 1.35, b * 1.35)); const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.rotateX(-PI / 2); g.translate(0, 0.0, 0); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x9ED2EE, transparent: true, opacity: 0.97, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.3 })); m.castShadow = true; m.renderOrder = 4; sc.add(m); return m; })();
const STARS = Array.from({ length: 3 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = 7; sc.add(s); return s; });
const BREATH = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 6; sc.add(s); return s; });
const BT = [1.0, 2.8, 4.6, 6.4, 9.0, 11.2, 13.2, 15.2, 17.2, 39.7, 41.6, 44.1, 45.0, 49.0, 50.6, 51.9, 53.2].map(ST);
// ---------- заснеженная обочина справа, маленький лёд у края, повторное замерзание ----------
{ const sh = new THREE.Mesh(new THREE.PlaneGeometry(9, 16), snowM); sh.rotation.x = -PI / 2; sh.position.set(8.1, 0.05, -0.5); sh.receiveShadow = true; sc.add(sh);
  const sg = new THREE.SphereGeometry(1, 16, 9); for (let i = 0; i < 26; i++) { const z = -7 + i * 0.6, r = 0.32 + H(i + 900) * 0.25; const b = new THREE.Mesh(sg, snowM); b.position.set(3.75 + (H(i + 901) - 0.5) * 0.25, 0.02, z); b.scale.set(r * 0.9, 0.16 + H(i + 902) * 0.1, r); b.castShadow = b.receiveShadow = true; sc.add(b); } }
const PR = [0.46, 0.36];
const pW = new THREE.Mesh(new THREE.CircleGeometry(1, 40), SM(0x26363C, { roughness: 0.08, metalness: 0.2 })); pW.rotation.x = -PI / 2; pW.scale.set(PR[0] * 1.04, PR[1] * 1.04, 1); pW.position.set(PX, 0.006, PZ); pW.receiveShadow = true; sc.add(pW);
const pC = document.createElement('canvas'); pC.width = pC.height = 512; const PXC = pC.getContext('2d'); const pT = new THREE.CanvasTexture(pC); pT.colorSpace = THREE.SRGBColorSpace;
const pCR = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * PI * 2 + H(i + 950) * 0.6, pts = [[256, 300]]; let x = 256, y = 300, an = a; for (let k = 0; k < 9; k++) { an += (H(i * 20 + k + 960) - 0.5) * 0.6; x += Math.cos(an) * 28; y += Math.sin(an) * 22; pts.push([x, y]); } return pts; });
let pLast = -1; function drawPatch(p) { if (Math.abs(p - pLast) < 0.01) return; pLast = p; PXC.clearRect(0, 0, 512, 512); const g = PXC.createRadialGradient(256, 256, 40, 256, 256, 256); g.addColorStop(0, 'rgba(200,225,245,0.35)'); g.addColorStop(0.8, 'rgba(225,240,252,0.6)'); g.addColorStop(1, 'rgba(250,252,255,0.9)'); PXC.fillStyle = g; PXC.beginPath(); PXC.arc(256, 256, 256, 0, 7); PXC.fill();
  for (let i = 0; i < 40; i++) { PXC.strokeStyle = 'rgba(255,255,255,0.7)'; PXC.lineWidth = 1.5; PXC.beginPath(); PXC.arc(60 + H(i + 970) * 390, 60 + H(i + 971) * 390, 2 + H(i + 972) * 7, 0, 7); PXC.stroke(); }
  if (p > 0) for (const pass of [0, 1]) { PXC.strokeStyle = pass ? 'rgba(40,70,95,0.6)' : 'rgba(255,255,255,0.95)'; PXC.lineWidth = pass ? 1.5 : 5; PXC.lineCap = 'round'; PXC.beginPath(); for (const pl of pCR) { const n = Math.floor(p * (pl.length - 1)); PXC.moveTo(pl[0][0], pl[0][1]); for (let k = 1; k <= n; k++) PXC.lineTo(pl[k][0] + pass, pl[k][1] + pass); } PXC.stroke(); }
  pT.needsUpdate = true; }
const pM = new THREE.MeshPhysicalMaterial({ map: pT, transparent: true, roughness: 0.06, clearcoat: 1, envMapIntensity: 1.1 });
const pIce = new THREE.Mesh(new THREE.CircleGeometry(1, 40), pM); pIce.rotation.x = -PI / 2; pIce.scale.set(PR[0], PR[1], 1); pIce.position.set(PX, 0.014, PZ); pIce.renderOrder = 2; sc.add(pIce);
const pBits = Array.from({ length: 6 }, (_, i) => { const a0 = i / 6 * PI * 2, a1 = (i + 1) / 6 * PI * 2; const g = new THREE.CircleGeometry(1, 8, a0, a1 - a0); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, pM); m.scale.set(PR[0], 1, PR[1]); m.position.set(PX, 0.014, PZ); m.renderOrder = 2; m.visible = false; sc.add(m); return { m, a: (a0 + a1) / 2 }; });
const PSPL = emitter(60, i => { const a = H(i + 980) * PI * 2, sp = 0.3 + H(i + 981) * 0.9; return { t0: ST(PCOL) + H(i + 982) * 0.06, o: V(PX + Math.cos(a) * 0.15, 0.01, PZ + Math.sin(a) * 0.12), v: V(Math.cos(a) * sp, 1.0 + H(i + 983) * 1.5, Math.sin(a) * sp), r: 0.008 + H(i + 984) * 0.016, life: 1.0 }; });
// капли с мокрой одежды
let MANP = V(0, 0, 0); const DRIP = emitter(120, i => ({ t0: ST(39.0) + i * 0.13 + H(i + 990) * 0.1, o: null, off: V((H(i + 991) - 0.5) * 0.5, 0.25 + H(i + 992) * 0.5, (H(i + 993) - 0.5) * 0.3), v: V(0, -0.2, 0), r: 0.008 + H(i + 994) * 0.006, life: 0.45 }));
// лужа снова покрывается льдом: от края к центру
const fzA = document.createElement('canvas'); fzA.width = fzA.height = 256; const FZX = fzA.getContext('2d'); const fzAT = new THREE.CanvasTexture(fzA);
const fzT = new THREE.CanvasTexture(iceBase); fzT.colorSpace = THREE.SRGBColorSpace; fzT.repeat.set(RX / 2, RZ / 2); fzT.offset.set((2 - RX) / 4, (2 - RZ) / 4);
const fzM = new THREE.MeshPhysicalMaterial({ map: fzT, alphaMap: fzAT, transparent: true, roughness: 0.06, clearcoat: 1, envMapIntensity: 1.1, depthWrite: false });
const fz = new THREE.Mesh(new THREE.CircleGeometry(1, 72), fzM); fz.rotation.x = -PI / 2; fz.scale.set(RX * 1.01, RZ * 1.01, 1); fz.position.y = 0.012; fz.renderOrder = 3; sc.add(fz);
let fzLast = -1; function drawFreeze(p) { if (Math.abs(p - fzLast) < 0.01) return; fzLast = p; FZX.fillStyle = '#000'; FZX.fillRect(0, 0, 256, 256); const r0 = 128 * (1 - p); const g = FZX.createRadialGradient(128, 128, Math.max(0, r0 - 14), 128, 128, r0 + 6); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); FZX.fillStyle = g; FZX.beginPath(); FZX.arc(128, 128, 130, 0, 7); FZX.fill();
  FZX.strokeStyle = '#fff'; FZX.lineWidth = 3; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, l = 10 + H(i + 1100) * 22; FZX.beginPath(); FZX.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); FZX.lineTo(128 + Math.cos(a) * (r0 - l * (p < 1 ? 1 : 0)), 128 + Math.sin(a) * (r0 - l * (p < 1 ? 1 : 0))); FZX.stroke(); } fzAT.needsUpdate = true; }
// ---------- анимация героя (реальное время c; падение — во времени ST) ----------
const hv = new THREE.Vector3(); let HEAD = 0;
const WET = MAN.mats.filter((m, i) => i !== 1);
function updMan(c, yaw) {
  const ts = ST(c), P = {}, F = {}; let x = 0, z = 0, Y = 0.005, hd = 0, walk = null;
  const idle = Math.sin(c * 2.2) * 0.5; P.bob = idle * 2; P.armL = [0.16 + idle * 0.02, -0.18]; P.armR = [0.16 - idle * 0.02, -0.18]; F.mouth = 'smile';
  // 1. переходит дорогу и встаёт посреди лужи
  if (c < 3.9) { const k = clamp(c / 3.3); x = lerp(-4.2, 0, 1 - (1 - k) ** 1.6); hd = lerp(PI / 2, 0, io(c, 3.3, 3.9)); if (c < 3.3) { walk = c * 7.2; const sw = Math.sin(walk); P.armL = [0.12, -0.2, sw * 0.45]; P.armR = [0.12, -0.2, -sw * 0.45]; P.bob = -Math.abs(Math.cos(walk)) * 8; } }
  P.turn = -0.6 * bump(c, 4.1, 5.2) + 0.6 * bump(c, 5.4, 6.6);
  // 2. поправляет куртку, переминается, спокоен
  if (c > 8.6 && c < 11.0) { const k = io(c, 8.6, 9.0) * (1 - io(c, 10.6, 11.0)), tug = 0.12 * Math.sin(c * 9) * bump(c, 9.2, 10.4); P.armL = [lerp(0.16, 0.42, k), lerp(-0.18, -2.0, k), lerp(0, 0.75 + tug, k)]; P.armR = [lerp(0.16, 0.42, k), lerp(-0.18, -2.0, k), lerp(0, 0.75 - tug, k)]; P.nod = 0.25 * k; F.py = 1 * k; }
  if (c > 11.0 && c < 12.4) hd = 0.18 * Math.sin((c - 11) * 9) * bump(c, 11.0, 12.4);
  if (c > 12.4 && c < 18.08) { P.behind = 1; F.mouth = c > 13.5 && c < 16.5 ? 'grin' : 'smile'; }
  // 3. треск: замирает, медленно смотрит вниз
  if (c >= 18.08) { P.bob = 0; P.behind = 0; F.eyes = 'bigwide'; F.brows = 'up'; F.mouth = 'flat'; P.armL = [0.12, -0.1]; P.armR = [0.12, -0.1]; P.nod = 0.45 * io(c, 21.5, 23.2); F.py = 1.3 * io(c, 21.5, 23.2); }
  if (c >= 23.8) F.mouth = 'o';
  // 4. мем: «Давай, прыгай!» — оборачивается, пожимает плечами, пружинит; лёд разлетается
  if (c >= 24.7) { P.nod = lerp(0.45, 0, io(c, 24.7, 25.1)); F.py = 0; P.turn = -0.7 * io(c, 24.8, 25.2) * (1 - io(c, 26.4, 26.8)); F.mouth = c < 25.8 ? 'o' : 'grin'; F.brows = c < 25.8 ? 'up' : 'calm'; F.eyes = 'big';
    if (c > 25.8 && c < 26.8) { const k = bump(c, 25.8, 26.8); P.armL = [0.16 + 0.6 * k, -0.18 - 0.5 * k]; P.armR = [0.16 + 0.6 * k, -0.18 - 0.5 * k]; } }
  if (c >= 27.0) { P.nod = 0.3 * io(c, 27.0, 27.4); F.py = 1; P.sit = 0.25 * (bump(c, 27.6, 28.0) + bump(c, 28.05, 28.3)); Y += 0.09 * bump(c, 28.3, 28.62); F.mouth = 'grin'; }
  if (c >= 28.75) { F.eyes = 'bigwide'; F.mouth = 'o'; F.brows = 'up'; F.py = 1.4; P.sit = 0; const k = io(c, 28.8, 28.95); P.armL = [lerp(0.16, 2.0 + 0.5 * Math.sin(c * 23), k), -0.4 + 0.35 * Math.sin(c * 19)]; P.armR = [lerp(0.16, 2.0 + 0.5 * Math.sin(c * 21 + 1), k), -0.4 + 0.35 * Math.sin(c * 17 + 2)]; P.nod = lerp(0.3, -0.15, k); }
  if (c >= 28.95) { F.mouth = 'grille'; F.talk = 0.9; F.py = 0; }
  if (ts > TB) { const u = ts - TB; Y = 0.005 - 0.3 * u - 4.9 * u * u; P.armL = [2.85, 0.05 * Math.sin(ts * 30)]; P.armR = [2.85, 0.05 * Math.sin(ts * 30 + 1)]; P.lean = 0; P.nod = 0; }
  // 5. медленно всплывает и молча смотрит в камеру; ледышка по голове
  if (c >= EMER[0]) { Y = lerp(-1.6, -0.74, io(c, EMER[0], EMER[1])) + 0.018 * Math.sin(c * 2.1); P.armL = [1.3 + 0.08 * Math.sin(c * 3), 0.25]; P.armR = [1.3 + 0.08 * Math.sin(c * 3 + 1), 0.25]; F.eyes = 'bigwide'; F.brows = 'up'; F.mouth = 'flat'; F.py = 0; P.nod = -0.05; }
  if (c >= 39.3) { F.eyes = (c > 40.2 && c < 40.35) ? 'closed' : 'half'; F.brows = 'sad'; }
  if (c >= 41.0 && c < 41.3) { F.eyes = 'closed'; F.brows = 'angry'; P.nod = 0.18 * bump(c, 41.0, 41.3); }
  // 6. выбирается на берег, выдыхает, отряхивается — и снова треск под ногой
  if (c >= 42.6) { const kw = io(c, 42.6, 43.6), kc = io(c, 43.6, 44.4); x = lerp(0, 1.25, kw) + 1.55 * kc; z = lerp(0, PZ, kc); Y = lerp(-0.74 + 0.02 * Math.sin(c * 6), 0.005, kc); hd = lerp(lerp(0, PI / 2, io(c, 42.6, 42.9)), 0, io(c, 44.4, 44.8)); P.lean = 0.35 * bump(c, 43.6, 44.5);
    const pd = Math.sin(c * 7); P.armL = [0.5 + 0.2 * kc, -0.4, 0.9 + 0.4 * pd * (1 - kc)]; P.armR = [0.5 + 0.2 * kc, -0.4, 0.9 - 0.4 * pd * (1 - kc)]; F.eyes = 'half'; F.brows = 'sad'; if (c < 44.4) walk = c * 6; }
  if (c >= 44.8) { F.eyes = c < 45.4 ? 'closed' : 'happy'; F.mouth = 'smile'; F.brows = 'calm'; P.armL = [0.16, -0.18]; P.armR = [0.16, -0.18];
    if (c > 45.4 && c < 46.7) { const b = Math.sin(c * 26), k = bump(c, 45.4, 46.7); P.armL = [0.35, -1.2, 0.6 + 0.5 * b * k]; P.armR = [0.35, -1.2, 0.6 - 0.5 * b * k]; P.tilt = 0.1 * b * k; } }
  if (c >= 46.95) { F.eyes = 'bigwide'; F.brows = 'up'; F.mouth = 'flat'; P.turn = 0.35 * io(c, 47.0, 47.7); P.nod = 0.5 * io(c, 47.0, 47.7); F.py = 1.3; F.px = 0.6; }
  if (c >= 48.15) { const k = io(c, 48.15, 48.6); x = lerp(x, 4.25, k); z = lerp(PZ, 0.45, k); Y = lerp(0.005, 0.06, k) + 0.28 * bump(c, 48.15, 48.6); P.armL = [2.4 * bump(c, 48.1, 48.8), -0.3]; P.armR = [2.4 * bump(c, 48.1, 48.8), -0.3]; P.nod = lerp(0.5, 0, k); P.turn = 0; F.mouth = 'o'; F.py = 0; F.px = 0; }
  if (c >= 48.8) { F.eyes = 'half'; F.brows = 'angry'; F.mouth = 'frown'; }
  // 7. смотрит на лужу, на мокрые кроссовки, разворачивается и уходит
  if (c >= 50.4) { P.turn = -0.75 * io(c, 50.5, 50.9) * (1 - io(c, 51.3, 51.5)); F.look = -1 * io(c, 50.5, 50.9) * (1 - io(c, 51.3, 51.5)); P.nod = 0.55 * io(c, 51.4, 51.7) * (1 - io(c, 52.2, 52.4)); F.py = 1.4 * io(c, 51.4, 51.7) * (1 - io(c, 52.2, 52.4)); }
  if (c >= 52.4) { hd = lerp(0, PI / 2, io(c, 52.4, 52.9)); F.brows = 'angry'; F.mouth = 'flat'; if (c > 52.8) { const d = c - 52.8; x = 4.25 + 1.2 * d; z = 0.45 - 0.1 * d; walk = d * 7.5; const sw = Math.sin(walk); P.armL = [0.12, -0.2, sw * 0.45]; P.armR = [0.12, -0.2, -sw * 0.45]; P.bob = -Math.abs(Math.cos(walk)) * 8; } }
  if (walk != null) P.walk = walk;
  const Lf = Math.max(Y, -1.6); MAN.g.position.set(x, Lf, z); MAN.g.rotation.y = hd; MAN.sh.visible = ts < TB || c > 44.3; MAN.g.visible = Lf > -1.58 || ts < TB;
  const wet = c > EMER[0] ? 1 : 0; WET.forEach(m => m.color.copy(m.userData.base).multiplyScalar(1 - 0.28 * wet));
  MAN.yaw = yaw; MAN.set({ ...P, face: F }); MAN.m.position.x = 0;
  MAN.g.updateMatrixWorld(true); MAN.headG.getWorldPosition(hv); HEAD = hd + (yaw || 0); MANP.set(x, Lf, z); return hv.clone(); }
const HEADUP = 0.25 * 1.85 / 1.5;
// ---------- шоты (реальное время ролика без баннера) ----------
const MP = () => MAN.g.position;
const SH = [
  { a: 0, b: 2.3, f: (t) => { const k = 1 - (1 - io(t, 0, 2.3)) ** 2; look(V(lerp(7, 1.6, k), lerp(7.5, 1.8, k), lerp(26, 7.2, k)), V(lerp(-1.8, -1.0, k), 0.6, 0), 40); return { yaw: 0, mb: t < 1.6 ? 3 : 0 }; } },
  { a: 2.3, b: 6.1, f: (t) => { const k = io(t, 0, 3.8); look(V(MP().x + lerp(1.6, 1.0, k), lerp(1.5, 1.35, k), lerp(5.4, 4.3, k)), V(MP().x, 0.8, 0), 38); return { yaw: 0 }; } },
  { a: 6.1, b: 8.6, f: (t) => { const k = io(t, 0, 2.5); look(V(lerp(0.95, 0.8, k), lerp(0.75, 0.62, k), lerp(1.25, 1.05, k)), V(0, 0.08, 0.05), 40); return { yaw: 0.1 }; } },
  { a: 8.6, b: 11.9, f: (t) => { const k = io(t, 0, 3.3); look(V(lerp(0.5, 0.3, k), lerp(1.45, 1.35, k), lerp(3.3, 2.8, k)), V(0, 0.92, 0), 36); return { yaw: 0 }; } },
  { a: 11.9, b: 16.8, f: (t) => { const a = lerp(-1.0, 1.35, io(t, 0, 4.9)), r = 4.6; look(V(Math.sin(a) * r, 1.7, Math.cos(a) * r), V(0, 0.45, 0), 40); return { yaw: null }; } },
  { a: 16.8, b: 18.6, f: (t, T) => { look(V(0.3, 1.25, lerp(2.4, 2.2, io(t, 0, 1.8))), V(0, 1.05, 0), 34); return { yaw: 0, punch: 0.7 * bump(T, 18.08, 18.3) }; } },
  { a: 18.6, b: 21.5, f: (t) => { const k = io(t, 0, 2.9); look(V(lerp(0.75, 0.62, k), lerp(0.45, 0.38, k), lerp(1.0, 0.85, k)), V(0, 0.04, 0.1), 40); return { yaw: 0.1 }; } },
  { a: 21.5, b: 24.6, f: (t, T) => { const k = io(t, 0, 3.1); look(V(0.2, lerp(0.32, 0.28, k), lerp(2.0, 1.75, k)), V(0, 0.85, 0), 40); return { yaw: 0, punch: 0.8 * bump(T, 23.8, 24.0), shake: 0.4 * bump(T, 23.8, 24.1) }; } },
  { a: 24.6, b: 27.6, f: (t) => { const k = io(t, 0, 3); look(V(lerp(0.7, 0.5, k), 1.4, lerp(4.5, 4.0, k)), V(0, 0.8, 0), 38); return { yaw: 0 }; } },
  { a: 27.6, b: 29.25, f: (t, T) => { const k = io(t, 0, 1.65); look(V(lerp(2.5, 2.1, k), lerp(0.7, 0.62, k), lerp(2.0, 1.65, k)), V(0, lerp(0.7, 0.45, io(T, 28.9, 29.25)), 0), lerp(38, 34, k)); return { yaw: 0.55, shake: 0.6 * bump(T, 28.75, 29.0) + 1.3 * bump(T, 29.1, 29.25), punch: bump(T, 28.75, 28.92) * 0.6, mb: T > 29.0 ? 3 : 0 }; } },
  { a: 29.25, b: 32.9, f: (t, T) => { const k = io(t, 0, 3.6); look(V(0.35, lerp(1.25, 1.05, k), lerp(4.6, 4.0, k)), V(0, lerp(0.75, 0.3, io(t, 1.2, 3.0)), 0), 40); return { yaw: 0, shake: 1.4 * bump(T, 29.25, 30.0), mb: T < 30.6 ? 3 : 0, flash: 0.12 * bump(T, 29.25, 29.45) }; } },
  { a: 32.9, b: 37.5, f: (t) => { const k = io(t, 0, 4.6); look(V(lerp(0.5, 1.6, k), lerp(1.4, 5.6, k), lerp(4.0, 7.2, k)), V(0, 0, 0), lerp(40, 38, k)); return { yaw: 0 }; } },
  { a: 37.5, b: 40.6, f: (t) => { const k = io(t, 0, 3.1); look(V(0.12, lerp(0.55, 0.5, k), lerp(2.6, 2.2, k)), V(0, 0.42, 0), 36); return { yaw: 0 }; } },
  { a: 40.6, b: 42.6, f: (t, T) => { look(V(0.8, 1.05, lerp(3.7, 3.5, io(t, 0, 2))), V(0.05, 0.35, 0), 32); return { yaw: 0, shake: 0.35 * bump(T, 41.0, 41.2) }; } },
  { a: 42.6, b: 44.8, f: (t) => { const k = io(t, 0, 2.2); look(V(lerp(1.2, 1.8, k), 1.4, 5.2), V(lerp(0.6, 2.4, k), 0.4, 0), 38); return { yaw: null }; } },
  { a: 44.8, b: 46.95, f: (t) => { look(V(lerp(3.2, 3.05, io(t, 0, 2.1)), 1.35, lerp(3.0, 2.7, io(t, 0, 2.1))), V(PX, 0.95, PZ), 36); return { yaw: 0 }; } },
  { a: 46.95, b: 48.15, f: (t) => { look(V(PX + 0.45, lerp(0.6, 0.5, io(t, 0, 1.2)), PZ + 1.0), V(PX, 0.05, PZ), 40); return { yaw: 0 }; } },
  { a: 48.15, b: 50.4, f: (t, T) => { look(V(3.2, 1.3, 4.3), V(4.0, 0.6, 0.35), 38); return { yaw: 0, shake: 0.3 * bump(T, 48.4, 48.6) }; } },
  { a: 50.4, b: 51.4, f: (t) => { look(V(4.45, 1.25, lerp(2.75, 2.55, io(t, 0, 1))), V(4.25, 1.0, 0.45), 34); return { yaw: 0 }; } },
  { a: 51.4, b: 52.4, f: (t) => { look(V(4.55, 0.4, 1.3), V(4.25, 0.12, 0.45), 38); return { yaw: 0 }; } },
  { a: 52.4, b: 54.2, f: (t) => { const k = io(t, 0, 1.7); look(V(lerp(-3.7, -3.3, k), lerp(1.85, 1.7, k), 0.4), V(2.6, 0.2, -0.1), 38); return { yaw: 0 }; } },
];
// ---------- сцена в момент T ----------
function pose(T) { const ts = ST(T); const s = SH.find(s => T >= s.a && T < s.b) || SH[SH.length - 1]; const o = s.f(T - s.a, T) || {};
  const head = updMan(T, o.yaw); MOUTH = head.clone().add(V(Math.sin(HEAD) * 0.24, -0.1, Math.cos(HEAD) * 0.24));
  updIce(ts); updWater(ts); updSplash(ts);
  BIG.upd(ts); POP.upd(ts); PLOPE.upd(ts); SPIT.upd(ts, () => MOUTH); PSPL.upd(ts); DRIP.upd(ts, p => MANP.clone().add(p.off));
  BUBS.forEach(b => { const k = (ts - b.t0) / 0.45; if (k < 0 || k > 1) { b.m.visible = false; return; } b.m.visible = true; const s = b.s * Math.sin(k * PI * 0.5) * (k > 0.9 ? 0.3 : 1); b.m.scale.set(s, s * 0.8, s); b.m.position.set(Math.cos(b.a) * b.r, WY + waveY(b.r, ts), Math.sin(b.a) * b.r); });
  // ледышка
  const top = head.clone().add(V(0, HEADUP + 0.01, 0)); chunk.visible = ts > CH - 0.6;
  if (ts < CH) { chunk.position.set(top.x, top.y + 4.9 * (CH - ts) ** 2, top.z); chunk.rotation.set(0.5, ts * 6, 0.3); }
  else if (ts < SLIDE) { chunk.position.copy(top); chunk.rotation.set(0.08, 0.6, -0.12); chunk.scale.set(1, 1 - 0.3 * bump(ts, CH, CH + 0.15), 1); }
  else { const u = ts - SLIDE, k = clamp(u / 0.25); chunk.scale.set(1, 1, 1); if (ts < PLOP) chunk.position.set(lerp(top.x, 0.55, k), lerp(top.y, WY, k * k), lerp(top.z, 0.25, k)); else chunk.position.set(0.55, WY + 0.01 + 0.01 * Math.sin(ts * 3), 0.25); chunk.rotation.set(0.08 + k * 0.6, 0.6, -0.12 - k * 1.2 * (ts < PLOP ? 1 : 0.1)); }
  STARS.forEach((s, i) => { const k = ts - CH - 0.04; s.visible = k > 0 && k < 1.0; const a = k * 9 + i * 2.1; s.position.set(top.x + Math.cos(a) * 0.32, top.y + 0.05 + Math.sin(a * 2) * 0.03, top.z + Math.sin(a) * 0.22); const sz = 0.11 * clamp(k * 6) * clamp((1 - k) * 4); s.scale.set(sz, sz, 1); });
  BREATH.forEach((s, i) => { let best = -1; for (const b of BT) if (ts >= b && ts - b < 1.3) best = b; const k = best < 0 ? -1 : ts - best - i * 0.06; if (k < 0 || k > 1.2 || (ts > TB - 0.3 && ts < SP + 1.2)) { s.visible = false; return; } s.visible = true; const big = Math.abs(best - ST(45.0)) < 0.01 ? 1.8 : 1; s.position.copy(MOUTH).add(V((i - 2) * 0.04 + Math.sin(HEAD) * 0.2 * k, 0.06 * k, Math.cos(HEAD) * 0.2 * k)); const sz = (0.07 + 0.22 * k) * big; s.scale.set(sz, sz, 1); s.material.opacity = 0.3 * clamp(k * 6) * clamp(1 - k / 1.2); });
  // маленький лёд у края: трещины → провал
  drawPatch(T < PCRK[0] ? 0 : clamp((T - PCRK[0]) / (PCRK[1] - PCRK[0])));
  const pc = T - PCOL; pIce.visible = pc < 0; pBits.forEach(b => { b.m.visible = pc >= 0; if (pc >= 0) { const th = 0.35 * Math.exp(-pc * 2) * (1 - Math.exp(-pc * 18)) + 0.06; b.m.position.set(PX + Math.cos(b.a) * 0.03, 0.006 - 0.012 * clamp(pc * 5), PZ + Math.sin(b.a) * 0.03); b.m.rotation.set(Math.sin(b.a) * th, 0, -Math.cos(b.a) * th); } });
  // повторное замерзание
  const fp = io(T, FREEZE[0], FREEZE[1]); fz.visible = fp > 0; if (fp > 0) drawFreeze(fp);
  SNOW.set(T, cam.position); SPRITES.forEach(c => c.face(cam));
  if (o.shake) { const a = o.shake * 0.02; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  return o; }
// субтитры: белый жирный, толстая чёрная обводка, внизу; реплики из мема — жёлтые
function subs(T) { const s = SUBS.find(s => T >= s.t && T < s.e); if (!s) return; const k = clamp((T - s.t) / 0.12);
  X.save(); X.translate(540, 1500); X.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); let size = 86; X.font = `900 ${size}px Subs`; const w = X.measureText(s.txt).width; if (w > 960) { size = Math.floor(size * 960 / w); X.font = `900 ${size}px Subs`; }
  X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = size * 0.26; X.strokeStyle = '#000'; X.strokeText(s.txt, 0, 0); X.fillStyle = s.meme ? '#FFE14A' : '#fff'; X.fillText(s.txt, 0, 0); X.restore(); }
// кубкарта: один раз, без героя
MAN.g.visible = false; SPRITES.forEach(c => c.g.visible = false); [crown, jet, chunk, ...MIST, ...STARS, ...BREATH, ...foam, SNOW.pts].forEach(m => m.visible = false); SHARDS.forEach(s => s.m.visible = false); water.visible = false; BIG.im.visible = POP.im.visible = SPIT.im.visible = PLOPE.im.visible = PSPL.im.visible = DRIP.im.visible = false; fz.visible = false;
cubeCam.update(renderer, sc);
MAN.g.visible = true; SHARDS.forEach(s => s.m.visible = true); water.visible = true; SNOW.pts.visible = true; BIG.im.visible = POP.im.visible = SPIT.im.visible = PLOPE.im.visible = PSPL.im.visible = DRIP.im.visible = true;
[waterM, iceM, dropM, crownM, jet.material, bubM, chunk.material, pM, fzM].forEach(m => { m.envMap = cubeRT.texture; m.needsUpdate = true; });
// ---------- пост-обработка ----------
const SMC = document.createElement('canvas'); SMC.width = 180; SMC.height = 320; const SMX = SMC.getContext('2d');
const ACC = document.createElement('canvas'); ACC.width = 1080; ACC.height = 1920; const AX = ACC.getContext('2d');
window.frame = (T, q = 0.92) => {
  let o = pose(T); const n = o.mb || 1;
  if (n > 1) { for (let i = 0; i < n; i++) { if (i) o = pose(T + (i - (n - 1) / 2) / 90); else pose(T - (n - 1) / 2 / 90); renderer.render(sc, cam); AX.globalAlpha = 1 / (i + 1); AX.drawImage(glc, 0, 0, 1080, 1920); } AX.globalAlpha = 1; o = pose(T); }
  else { renderer.render(sc, cam); AX.globalAlpha = 1; AX.drawImage(glc, 0, 0, 1080, 1920); }
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.punch > 0) { const z = 1 + o.punch * 0.08; X.drawImage(ACC, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(ACC, 0, 0);
  X.save(); X.filter = 'saturate(1.12) contrast(1.05)'; X.drawImage(out, 0, 0); X.restore();
  SMX.filter = 'blur(6px) brightness(1.08)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = 0.22; X.drawImage(SMC, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = 0.18; const cg = X.createLinearGradient(0, 0, 0, 1920); cg.addColorStop(0, '#8AB4FF'); cg.addColorStop(1, '#FFD8A8'); X.fillStyle = cg; X.fillRect(0, 0, 1080, 1920); X.restore();
  if (o.flash) { X.fillStyle = `rgba(255,255,255,${o.flash})`; X.fillRect(0, 0, 1080, 1920); }
  const v = X.createRadialGradient(540, 900, 640, 540, 960, 1400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,14,24,0.34)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SH.map(s => [s.a, s.b]); window.ST = ST; window.ready = true;
