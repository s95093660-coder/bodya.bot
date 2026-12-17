// «Лужа» — 3D-мультфильм по мему: мужчина стоит на замёрзшей луже, лёд трескается, он проваливается, всплеск, ледышка на голове.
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
const ST = T => T < 6.4 ? T : T < 7.4 ? 6.4 + (T - 6.4) * 0.35 : T - 0.65;
const TICK = 4.55, SPREAD = [5.45, 6.2], TB = 6.30, S0 = 6.34, SP = 8.6, CH = 9.9, SLIDE = 12.0, PLOP = 12.25;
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
for (const [x, z, a, l] of [[3.0, 0.6, 0.55, 9], [-3.3, -0.4, 0.55, 9], [6.6, 1.2, 0.55, 9], [-0.2, -3.3, 0.55, 3.2], [-6.8, 0.4, 0.55, 9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, l), lineM); m.rotation.set(-PI / 2, 0, a); m.position.set(x, 0.004, z); m.receiveShadow = true; sc.add(m); }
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
  const P = ts < TICK ? 0 : ts < SPREAD[0] ? 0.33 * io(ts, TICK, TICK + 0.12) : ts < TB ? lerp(0.33, 2.4, Math.pow(clamp((ts - SPREAD[0]) / (SPREAD[1] - SPREAD[0])), 1.6)) : 3; drawIce(P);
  for (const s of SHARDS) { const u = ts - TB - s.d * 0.08; const m = s.m;
    if (u <= 0) { m.position.copy(s.c); m.quaternion.identity(); continue; }
    const bob = 0.012 * Math.sin(1.8 * ts + s.i), wob = 0.05 * Math.sin(1.3 * ts + s.i * 2) * clamp(u);
    if (s.k === 0) { const fly = Math.max(0, 2.7 * u - 4.9 * u * u), dr = lerp(1, 0.85 / Math.max(0.05, s.d), clamp(u * 1.4)); m.position.set(s.c.x * dr, fly - 0.04 * clamp(u * 3) + bob, s.c.z * dr); q1.setFromAxisAngle(s.sp, 7 * Math.min(u, 0.55) + 0.25); q2.setFromAxisAngle(s.ax, wob); m.quaternion.copy(q1).multiply(q2); }
    else { const A = [0, 1.0, 0.5, 0.14][s.k], th = A * Math.exp(-1.1 * u) * (1 - Math.exp(-14 * u)) + [0, 0.14, 0.08, 0.03][s.k] + wob; const dr = 1 + [0, 0.28, 0.1, 0][s.k] * (1 - Math.exp(-u * 1.5)); m.position.set(s.c.x * dr, -0.13 * [0, 1, 0.6, 0.2][s.k] * Math.exp(-1.6 * u) * (1 - Math.exp(-10 * u)) - 0.025 * clamp(u * 2) + bob, s.c.z * dr); m.quaternion.setFromAxisAngle(s.ax, th); } } }
// ---------- брызги ----------
const dropG = new THREE.SphereGeometry(1, 10, 8), dropM = new THREE.MeshPhysicalMaterial({ color: 0xA8C4D6, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.88, envMapIntensity: 1.4 });
const tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), tsv = new THREE.Vector3();
function emitter(N, gen) { const im = new THREE.InstancedMesh(dropG, dropM, N); im.frustumCulled = false; im.castShadow = true; im.renderOrder = 4; sc.add(im); const P = Array.from({ length: N }, (_, i) => gen(i));
  return { im, upd(ts, org) { for (let i = 0; i < N; i++) { const p = P[i], u = ts - p.t0; let vis = u > 0 && u < p.life; if (vis) { const o = org ? org(p.t0) : p.o; tv.set(o.x + p.v.x * u, o.y + p.v.y * u - 4.9 * u * u, o.z + p.v.z * u); if (tv.y < WY - 0.02 && p.v.y - 9.8 * u < 0 && Math.hypot(tv.x / RX, tv.z / RZ) < 1.1) vis = false; if (tv.y < -0.02 && Math.hypot(tv.x / RX, tv.z / RZ) >= 1.1) vis = false; }
      if (!vis) { tmpM.makeScale(0, 0, 0); im.setMatrixAt(i, tmpM); continue; }
      const vy = p.v.y - 9.8 * u; tsv.set(p.v.x, vy, p.v.z); const sp = tsv.length(); tq.setFromUnitVectors(UP, tsv.normalize()); const r = p.r * (u < 0.05 ? u / 0.05 : 1); tmpM.compose(tv, tq, V(r, r * (1 + sp * 0.16), r)); im.setMatrixAt(i, tmpM); } im.instanceMatrix.needsUpdate = true; } }; }
const BIG = emitter(800, i => { const a = H(i) * PI * 2, rr = 0.3 + H(i + 1000) * 0.8, up = H(i + 2000); return { t0: S0 + 0.02 + Math.pow(H(i + 3000), 1.5) * 0.3, o: V(Math.cos(a) * rr * 1.1, WY, Math.sin(a) * rr * 0.85), v: V(Math.cos(a) * (0.6 + up * 2.6), 2.6 + Math.pow(H(i + 4000), 0.7) * 5.2, Math.sin(a) * (0.6 + up * 2.6)), r: 0.01 + Math.pow(H(i + 5000), 2.5) * 0.035, life: 3 }; });
const POP = emitter(160, i => { const a = H(i + 77) * PI * 2, sp = 0.4 + H(i + 78) * 1.4; return { t0: SP + H(i + 79) * 0.15, o: V(Math.cos(a) * 0.3, WY, Math.sin(a) * 0.25), v: V(Math.cos(a) * sp, 1.5 + H(i + 80) * 2.6, Math.sin(a) * sp), r: 0.01 + Math.pow(H(i + 81), 3) * 0.03, life: 2 }; });
let MOUTH = V(0, 0.4, 0.3); const SPIT = emitter(70, i => ({ t0: 8.95 + i * 0.005, o: null, v: V((H(i + 90) - 0.5) * 0.25, 1.5 + H(i + 91) * 0.5 - i * 0.008, 2.0 + H(i + 92) * 0.4), r: 0.012 + H(i + 93) * 0.012, life: 1.5 }));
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
const BUBS = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Mesh(bubG, bubM); m.renderOrder = 4; sc.add(m); return { m, t0: 6.95 + H(i + 700) * 1.5, a: H(i + 701) * PI * 2, r: H(i + 702) * 0.35, s: 0.02 + Math.pow(H(i + 703), 2) * 0.07 + (i === 0 ? 0.08 : 0) }; }); BUBS[0].t0 = 8.1; BUBS[0].r = 0.05;
// ледышка на голову + звёздочки + пар изо рта
const chunk = (() => { const pts = [[0, 0.16], [0.13, 0.09], [0.15, -0.05], [0.03, -0.14], [-0.12, -0.1], [-0.15, 0.04]].map(([a, b]) => new THREE.Vector2(a * 1.35, b * 1.35)); const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.rotateX(-PI / 2); g.translate(0, 0.0, 0); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x9ED2EE, transparent: true, opacity: 0.97, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.3 })); m.castShadow = true; m.renderOrder = 4; sc.add(m); return m; })();
const STARS = Array.from({ length: 3 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = 7; sc.add(s); return s; });
const BREATH = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 6; sc.add(s); return s; });
const BT = [0.4, 2.0, 3.6, 9.5, 10.3, 11.0, 11.7, 12.4];
// ---------- анимация героя ----------
const hv = new THREE.Vector3();
function updMan(ts, yaw) {
  let Y = 0.005 + 0.07 * bump(ts, 4.28, 4.48) - 0.025 * bump(ts, 4.48, 4.62); const P = {}, F = {};
  const idle = Math.sin(ts * 2.2) * 0.5; P.bob = idle * 2; P.armL = [0.16 + idle * 0.02, -0.18]; P.armR = [0.16 - idle * 0.02, -0.18]; P.turn = 0.25 * io(ts, 0.9, 1.3) - 0.25 * io(ts, 2.4, 2.8); P.nod = 0; F.mouth = ts > 1.3 && ts < 2.8 ? 'grin' : 'smile';
  if (ts > 4.6) { P.nod = 0.35 * io(ts, 4.6, 4.85); F.py = 1.2; F.brows = 'up'; F.mouth = 'flat'; }
  if (ts > 5.5) { F.eyes = 'bigwide'; F.mouth = 'o'; F.py = 1.4; P.lean = -0.05 * Math.sin(ts * 9); }
  if (ts > 5.75) { const k = io(ts, 5.75, 5.9); P.armL = [lerp(0.16, 2.0 + 0.5 * Math.sin(ts * 23), k), -0.4 + 0.35 * Math.sin(ts * 19)]; P.armR = [lerp(0.16, 2.0 + 0.5 * Math.sin(ts * 21 + 1), k), -0.4 + 0.35 * Math.sin(ts * 17 + 2)]; P.nod = lerp(0.35, -0.15, k); }
  if (ts > 6.0) { F.mouth = 'grille'; F.talk = 0.9; F.brows = 'up'; F.py = 0; }
  if (ts > TB) { const u = ts - TB; Y = 0.005 - 0.3 * u - 4.9 * u * u; P.armL = [2.85, 0.05 * Math.sin(ts * 30)]; P.armR = [2.85, 0.05 * Math.sin(ts * 30 + 1)]; P.lean = 0; }
  if (ts > SP) { const v = ts - SP; Y = -0.74 - 0.88 * Math.exp(-6 * v) * Math.cos(8 * v) + 0.018 * Math.sin(ts * 2.1); P.armL = [1.35 + 0.1 * Math.sin(ts * 3), 0.25]; P.armR = [1.35 + 0.1 * Math.sin(ts * 3 + 1), 0.25]; F.eyes = 'bigwide'; F.brows = 'up'; F.mouth = v < 0.95 && v > 0.3 ? 'o' : 'flat'; P.nod = -0.1; }
  if (ts > SP + 0.85) { F.eyes = 'half'; F.brows = 'sad'; F.mouth = 'flat'; P.nod = 0; }
  if (ts > CH - 0.02 && ts < CH + 0.3) { F.eyes = 'closed'; F.brows = 'angry'; P.nod = 0.18 * bump(ts, CH, CH + 0.3); }
  if (ts > 10.5 && ts < 11.9) { F.mouth = 'grille'; F.talk = 0.4 + 0.3 * Math.sin(ts * 40); }
  if (ts > 12.3) { F.look = 0; F.px = 0; }
  const Lf = Math.max(Y, -1.6); MAN.g.position.set(0, Lf, 0); MAN.sh.visible = ts < TB; MAN.g.visible = Lf > -1.58 || ts < TB;
  MAN.yaw = yaw; MAN.set({ ...P, face: F }); MAN.m.position.x = (ts > 10.4 && ts < 11.9) ? 0.006 * Math.sin(ts * 70) : 0;
  MAN.g.updateMatrixWorld(true); MAN.headG.getWorldPosition(hv); return hv.clone(); }
const HEADUP = 0.25 * 1.85 / 1.5;
// ---------- шоты (реальное время T) ----------
const SH = [
  { a: 0, b: 3.0, f: (t) => { const k = io(t, 0, 3); look(V(lerp(0.6, 0.15, k), lerp(1.9, 1.35, k), lerp(9.2, 4.6, k)), V(0, lerp(0.75, 0.7, k), 0), 38); return { yaw: 0.0 }; } },
  { a: 3.0, b: 5.2, f: (t) => { const k = io(t, 0, 2.2); look(V(lerp(0.95, 0.8, k), lerp(0.75, 0.62, k), lerp(1.25, 1.05, k)), V(0, 0.08, 0.05), 40); return { yaw: 0.15 }; } },
  { a: 5.2, b: 6.55, f: (t, T) => { const k = io(t, 0, 1.35); look(V(lerp(2.5, 2.1, k), lerp(0.7, 0.62, k), lerp(2.0, 1.65, k)), V(0, lerp(0.7, 0.45, io(T, 6.2, 6.55)), 0), lerp(38, 34, k)); return { yaw: 0.55, shake: 0.6 * bump(T, 5.45, 5.75) + 1.3 * bump(T, 6.25, 6.55), punch: bump(T, 5.45, 5.62) * 0.6, mb: T > 6.2 ? 3 : 0 }; } },
  { a: 6.55, b: 9.15, f: (t, T) => { const k = io(t, 0, 2.6); look(V(0.35, lerp(1.25, 1.05, k), lerp(4.6, 4.0, k)), V(0, lerp(0.75, 0.3, io(t, 1.2, 2.6)), 0), 40); return { yaw: 0.0, shake: 1.4 * bump(T, 6.55, 7.3), mb: T < 7.6 ? 3 : 0, flash: 0.12 * bump(T, 6.55, 6.75) }; } },
  { a: 9.15, b: 9.9, f: (t, T) => { const k = io(t, 0, 0.75); look(V(0.18, lerp(0.5, 0.46, k), lerp(1.95, 1.75, k)), V(0, 0.38, 0), 36); return { yaw: 0.0, shake: 0.6 * bump(T, 9.15, 9.45) }; } },
  { a: 9.9, b: 13.51, f: (t, T) => { const k = io(t, 0, 3.6); look(V(lerp(0.95, 0.8, k), lerp(1.15, 1.05, k), lerp(4.3, 3.9, k)), V(0.05, 0.3, 0), 32); return { yaw: 0.0, shake: 0.35 * bump(T, 10.55, 10.75) }; } },
];
// ---------- сцена в момент T ----------
function pose(T) { const ts = ST(T); const s = SH.find(s => T >= s.a && T < s.b) || SH[SH.length - 1]; const o = s.f(T - s.a, T) || {};
  const head = updMan(ts, o.yaw ?? 0); MOUTH = head.clone().add(V(0, -0.1, 0.24));
  updIce(ts); updWater(ts); updSplash(ts);
  BIG.upd(ts); POP.upd(ts); SPIT.upd(ts, () => MOUTH); PLOPE.upd(ts);
  BUBS.forEach(b => { const k = (ts - b.t0) / 0.45; if (k < 0 || k > 1) { b.m.visible = false; return; } b.m.visible = true; const s = b.s * Math.sin(k * PI * 0.5) * (k > 0.9 ? 0.3 : 1); b.m.scale.set(s, s * 0.8, s); b.m.position.set(Math.cos(b.a) * b.r, WY + waveY(b.r, ts), Math.sin(b.a) * b.r); });
  // ледышка
  const top = head.clone().add(V(0, HEADUP + 0.01, 0)); chunk.visible = ts > CH - 0.6;
  if (ts < CH) { chunk.position.set(top.x, top.y + 4.9 * (CH - ts) ** 2, top.z); chunk.rotation.set(0.5, ts * 6, 0.3); }
  else if (ts < SLIDE) { chunk.position.copy(top); chunk.rotation.set(0.08, 0.6, -0.12); chunk.scale.set(1, 1 - 0.3 * bump(ts, CH, CH + 0.15), 1); }
  else { const u = ts - SLIDE, k = clamp(u / 0.25); chunk.scale.set(1, 1, 1); if (ts < PLOP) chunk.position.set(lerp(top.x, 0.55, k), lerp(top.y, WY, k * k), lerp(top.z, 0.25, k)); else chunk.position.set(0.55, WY + 0.01 + 0.01 * Math.sin(ts * 3), 0.25); chunk.rotation.set(0.08 + k * 0.6, 0.6, -0.12 - k * 1.2 * (ts < PLOP ? 1 : 0.1)); }
  STARS.forEach((s, i) => { const k = ts - CH - 0.04; s.visible = k > 0 && k < 1.0; const a = k * 9 + i * 2.1; s.position.set(top.x + Math.cos(a) * 0.32, top.y + 0.05 + Math.sin(a * 2) * 0.03, top.z + Math.sin(a) * 0.22); const sz = 0.11 * clamp(k * 6) * clamp((1 - k) * 4); s.scale.set(sz, sz, 1); });
  BREATH.forEach((s, i) => { let best = -1; for (const b of BT) if (ts >= b && ts - b < 1.3 && (b * 7 | 0) % 5 === i % 5) best = b; for (const b of BT) if (ts >= b && ts - b < 1.3) best = best < 0 ? b : best; const k = best < 0 ? -1 : ts - best - i * 0.06; if (k < 0 || k > 1.2 || i > 2 || (ts > TB - 0.3 && ts < SP + 0.8)) { s.visible = false; return; } s.visible = true; s.position.copy(MOUTH).add(V((i - 1) * 0.04, 0.06 * k, 0.2 * k + 0.05)); const sz = 0.07 + 0.22 * k; s.scale.set(sz, sz, 1); s.material.opacity = 0.3 * clamp(k * 6) * clamp(1 - k / 1.2); });
  SNOW.set(T, cam.position); SPRITES.forEach(c => c.face(cam));
  if (o.shake) { const a = o.shake * 0.02; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  return o; }
// кубкарта: один раз, без героя
MAN.g.visible = false; SPRITES.forEach(c => c.g.visible = false); [crown, jet, chunk, ...MIST, ...STARS, ...BREATH, ...foam, SNOW.pts].forEach(m => m.visible = false); SHARDS.forEach(s => s.m.visible = false); water.visible = false; BIG.im.visible = POP.im.visible = SPIT.im.visible = PLOPE.im.visible = false;
cubeCam.update(renderer, sc);
MAN.g.visible = true; SHARDS.forEach(s => s.m.visible = true); water.visible = true; SNOW.pts.visible = true; BIG.im.visible = POP.im.visible = SPIT.im.visible = PLOPE.im.visible = true;
[waterM, iceM, dropM, crownM, jet.material, bubM, chunk.material].forEach(m => { m.envMap = cubeRT.texture; m.needsUpdate = true; });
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
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SH.map(s => [s.a, s.b]); window.ST = ST; window.ready = true;
