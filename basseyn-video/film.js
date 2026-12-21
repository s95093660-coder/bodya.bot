// «Бриллианты на дне бассейна» — 3D-ролик 54,1 с (+ баннер 5,9 с = 60 с) в эстетике референса: пригород, бассейн, особняк,
// динамичная камера, переходы через смаз (whip), зум-пролёты и пролёты сверху. window.frame(t) → JPEG 1080×1920.
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, glowSprite, siding, shingles, planks, house, fence, skyDome, grassTex } from './world.js';
import { char3d } from './char3d.js';
let _sd = 12345; const RND = () => { _sd = (_sd * 16807) % 2147483647; return (_sd - 1) / 2147483646; };
const GW = 720, GH = 1280, PI = Math.PI;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE; const LN = {}; TL.lines.forEach(l => LN[l.id] = { s: l.start, e: l.end, w: l.words });
const L = id => LN[id], N = id => LN[id].s;
const W = (id, p) => { const w = LN[id].w.find(x => x[0].toLowerCase().replace(/ё/g, 'е').replace(/[^а-я]/g, '').startsWith(p)); return w ? w[1] : LN[id].s; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a)), eo = k => 1 - Math.pow(1 - clamp(k), 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const cam = new THREE.PerspectiveCamera(40, GW / GH, 0.03, 900);
function look(p, tgt, fov = 40) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(tgt); }
// стандартный (не «мультяшный») материал окружения — как в референсе: мягкий свет, реалистичные тени
const S = (color, map, o = {}) => new THREE.MeshStandardMaterial({ color, map: map || null, roughness: 0.85, metalness: 0, ...o });
const sbox = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const scyl = (r1, r2, h, mat, n = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat); m.castShadow = m.receiveShadow = true; return m; };
const puffT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const puff = (col = 0xffffff, op = 0.9) => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: col, transparent: true, opacity: op, depthWrite: false }));
const starT = canvasTex(128, 128, (x) => { x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.rotate(PI / 4); x.beginPath(); x.moveTo(0, -60 + (i % 2) * 26); x.lineTo(4, 0); x.lineTo(0, 60 - (i % 2) * 26); x.lineTo(-4, 0); x.fill(); } });
const twinkle = (s = 0.3) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); return m; };
// ---------- текстуры ----------
const grassT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#4E9A2E'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const g = 120 + RND() * 70; x.fillStyle = `rgba(${40 + RND() * 50},${g},${20 + RND() * 30},0.55)`; const X0 = RND() * w, Y0 = RND() * h; x.fillRect(X0, Y0, 1.5, 4 + RND() * 5); } for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,255,160,0.05)'; x.fillRect(0, i * 64, w, 32); } }, { rep: [40, 40] });
const tileT = canvasTex(512, 512, (x, w, h) => { const n = 16, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = RND(); x.fillStyle = v < 0.3 ? '#7FD4EE' : v < 0.6 ? '#A8E4F4' : v < 0.85 ? '#C8F0FA' : '#E8FAFF'; x.fillRect(i * s, j * s, s, s); } x.strokeStyle = '#F2FCFF'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); } }, { rep: [2.6, 1.8] });
const causT = canvasTex(512, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineCap = 'round'; for (let k = 0; k < 140; k++) { const cx = RND() * w, cy = RND() * h, r = 14 + RND() * 30; x.lineWidth = 1.5 + RND() * 3; x.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 6 * PI * 2, rr = r * (0.7 + 0.5 * Math.sin(a * 2.3 + k)); x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.stroke(); } }, { rep: [3, 2] });
causT.wrapS = causT.wrapT = THREE.RepeatWrapping;
const waterT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2EB8E0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(220,250,255,0.5)'; x.lineWidth = 2; for (let k = 0; k < 220; k++) { const cx = RND() * w, cy = RND() * h; x.beginPath(); x.ellipse(cx, cy, 10 + RND() * 22, 4 + RND() * 8, RND() * PI, 0, PI * 2); x.stroke(); } }, { rep: [3, 2] });
waterT.wrapS = waterT.wrapT = THREE.RepeatWrapping;
const stuccoT = (base) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${RND() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; x.fillRect(RND() * w, RND() * h, 2, 2); } }, { rep: [3, 2] });
const asphT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#5A5A5E'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${RND() < 0.5 ? '0,0,0' : '255,255,255'},0.07)`; x.fillRect(RND() * w, RND() * h, 2, 2); } x.fillStyle = '#E8C040'; for (let i = 0; i < 4; i++) x.fillRect(i * 128 + 20, h / 2 - 5, 70, 10); }, { rep: [16, 1] });
const steelT = canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#9AA4B0'); g.addColorStop(0.5, '#D8DEE6'); g.addColorStop(1, '#8A949E'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#5A626C'; for (let i = 16; i < w; i += 48) for (let j = 16; j < h; j += 48) { x.beginPath(); x.arc(i, j, 5, 0, 7); x.fill(); } x.strokeStyle = 'rgba(40,46,54,0.6)'; x.lineWidth = 3; for (let i = 0; i < w; i += 96) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } }, { rep: [2, 1] });
// ================= МИР =================
const sc = new THREE.Scene();
const SKY = { day: skyDome([[0, '#3E86D8'], [0.42, '#8CC4F0'], [0.5, '#DCEEF8'], [1, '#DCEEF8']]), night: skyDome([[0, '#04081A'], [0.42, '#142450'], [0.5, '#2A3A6A'], [1, '#2A3A6A']], 260), morn: skyDome([[0, '#5A8AD0'], [0.4, '#F0B888'], [0.5, '#FFE0B8'], [1, '#FFE0B8']]) };
Object.values(SKY).forEach(s => sc.add(s));
sc.fog = new THREE.Fog(0xCFE4F2, 25, 120);
const hemi = new THREE.HemisphereLight(0xCFE8FF, 0x4A6A2A, 1.3); sc.add(hemi);
const sun = new THREE.DirectionalLight(0xFFF1D8, 2.6); sun.position.set(-14, 22, 12); sun.target.position.set(1, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; { const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 80; } sc.add(sun, sun.target);
// бассейн бабушки
const P = { x: -4.4, z: 1.4, w: 4.2, d: 2.6, h: 1.25 }; // центр, ширина (x), длина (z), глубина
{ const sh = new THREE.Shape(); sh.moveTo(-80, -80); sh.lineTo(80, -80); sh.lineTo(80, 80); sh.lineTo(-80, 80); sh.closePath(); const hole = new THREE.Path(); hole.moveTo(P.x - P.w / 2, -(P.z - P.d / 2)); hole.lineTo(P.x - P.w / 2, -(P.z + P.d / 2)); hole.lineTo(P.x + P.w / 2, -(P.z + P.d / 2)); hole.lineTo(P.x + P.w / 2, -(P.z - P.d / 2)); hole.closePath(); sh.holes.push(hole);
  const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 160 + 0.5, uv.getY(i) / 160 + 0.5);
  const gr = new THREE.Mesh(geo, S(0xffffff, grassT)); gr.rotation.x = -PI / 2; gr.receiveShadow = true; sc.add(gr); }
const deckM = S(0xffffff, planks('#B07A48', [3, 1], 8));
for (const [w, d, x, z] of [[P.w + 2, 0.9, P.x, P.z - P.d / 2 - 0.45], [P.w + 2, 0.9, P.x, P.z + P.d / 2 + 0.45], [1, P.d, P.x - P.w / 2 - 0.5, P.z], [1, P.d, P.x + P.w / 2 + 0.5, P.z]]) sc.add(sbox(w, 0.08, d, deckM, x, 0.04, z));
const tileM = S(0xffffff, tileT, { roughness: 0.35 });
{ const fl = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d), tileM); fl.rotation.x = -PI / 2; fl.position.set(P.x, -P.h, P.z); fl.receiveShadow = true; sc.add(fl);
  for (const [w, x, z, ry] of [[P.w, P.x, P.z - P.d / 2, 0], [P.w, P.x, P.z + P.d / 2, PI], [P.d, P.x - P.w / 2, P.z, PI / 2], [P.d, P.x + P.w / 2, P.z, -PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, P.h), S(0xffffff, tileT, { roughness: 0.4 })); m.position.set(x, -P.h / 2, z); m.rotation.y = ry; sc.add(m); } }
const caus = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d), new THREE.MeshBasicMaterial({ map: causT, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); caus.rotation.x = -PI / 2; caus.position.set(P.x, -P.h + 0.01, P.z); sc.add(caus);
const water = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d, 24, 16), new THREE.MeshStandardMaterial({ color: 0x5ED8F4, map: waterT, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1, depthWrite: false })); water.rotation.x = -PI / 2; water.position.set(P.x, -0.1, P.z); water.renderOrder = 2; sc.add(water);
// бриллианты на дне
const DIA = [], diaM = new THREE.MeshStandardMaterial({ color: 0xF4FCFF, roughness: 0.05, metalness: 0.3, emissive: 0x6ABCD8, emissiveIntensity: 0.35, flatShading: true });
for (let i = 0; i < 70; i++) { const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 + (i % 4) * 0.012), diaM); d.scale.y = 0.65; const a = Math.sin(i * 12.9898) * 43758.5, b = Math.sin(i * 78.233) * 43758.5; d.position.set(P.x + ((a - Math.floor(a)) - 0.5) * (P.w - 0.3), -P.h + 0.035, P.z + ((b - Math.floor(b)) - 0.5) * (P.d - 0.3)); d.rotation.y = i; sc.add(d); const tw = twinkle(0.22); tw.position.copy(d.position).add(V(0, 0.05, 0)); tw.renderOrder = 3; sc.add(tw); DIA.push({ d, tw, ph: i * 1.7 }); }
// лестница, шезлонг, круг
{ const cm = S(0xE8ECF0, null, { metalness: 0.9, roughness: 0.2 }); for (const dz of [-0.22, 0.22]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 16, PI), cm); r.position.set(P.x + P.w / 2 - 0.05, 0.1, P.z + 0.8 + dz); r.rotation.y = PI / 2; sc.add(r); const p = scyl(0.025, 0.025, 1.1, cm, 8); p.position.set(P.x + P.w / 2 - 0.33, -0.45, P.z + 0.8 + dz); sc.add(p); } }
function lounger(col) { const g = new THREE.Group(), m = S(col), f = S(0xF2F2F2); g.add(sbox(0.6, 0.06, 1.5, m, 0, 0.32, 0)); const b = sbox(0.6, 0.06, 0.7, m, 0, 0.55, -0.85); b.rotation.x = 0.7; g.add(b); for (const [x, z] of [[-0.27, -0.6], [0.27, -0.6], [-0.27, 0.65], [0.27, 0.65]]) g.add(sbox(0.04, 0.3, 0.04, f, x, 0.15, z)); return g; }
{ const l = lounger(0x2EC4B6); l.position.set(P.x - 1.2, 0, P.z - P.d / 2 - 1.5); l.rotation.y = 0.3; sc.add(l); }
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 14, 28), S(0xF27AB0, null, { roughness: 0.3 })); ring.rotation.x = -PI / 2; sc.add(ring);
// дом бабушки
const hB = house({ w: 5, d: 4, h: 2.8, col: '#F2D27A', roof: '#8A4A3A', wins: [[-0.3, 0.55], [0.3, 0.55]], door: 0, porch: 1 }); hB.g.position.set(-6.2, 0, -5.5); sc.add(hB.g);
// дом соседа — особняк с колоннами
const SOS = new THREE.Group(); sc.add(SOS); SOS.position.set(7, 0, -6.5);
{ const wm = S(0xffffff, stuccoT('#D8684A')); SOS.add(sbox(8, 5, 5.5, wm, 0, 2.5, 0)); SOS.add(sbox(8.6, 0.35, 6.1, S(0xF2EEE6), 0, 5.15, 0)); SOS.add(sbox(3.4, 1.4, 3, wm, 0, 5.9, 0)); SOS.add(sbox(3.8, 0.25, 3.4, S(0xF2EEE6), 0, 6.7, 0));
  SOS.add(sbox(8.4, 0.25, 2.2, S(0xF2EEE6), 0, 2.6, 3.8)); for (const x of [-3.6, -1.2, 1.2, 3.6]) { const c = scyl(0.22, 0.24, 2.5, S(0xF6F2EA), 18); c.position.set(x, 1.25, 4.6); SOS.add(c); }
  const winM = new THREE.MeshStandardMaterial({ color: 0x2A4A6A, roughness: 0.1, metalness: 0.5 }); for (const [x, y] of [[-2.8, 1.4], [2.8, 1.4], [-2.8, 3.8], [0, 3.8], [2.8, 3.8]]) { SOS.add(sbox(1.2, 1.5, 0.06, S(0xF2EEE6), x, y, 2.78)); SOS.add(sbox(1.0, 1.3, 0.07, winM, x, y, 2.8)); }
  SOS.add(sbox(1.4, 2.2, 0.08, S(0x5A3A2A), 0, 1.1, 2.8)); SOS.add(sbox(9, 0.18, 2.4, S(0xE8E2D6), 0, 0.09, 3.9)); }
// фонтан соседа
const FON = new THREE.Group(); sc.add(FON); FON.position.set(3.3, 0, 1.4);
const fonDrops = [];
{ const m = S(0xF2EEE6), wm = new THREE.MeshStandardMaterial({ color: 0x5ED8F4, transparent: true, opacity: 0.7, roughness: 0.1 }); const b = scyl(1.1, 1.2, 0.45, m, 28); b.position.y = 0.22; FON.add(b); const wt = scyl(1.0, 1.0, 0.05, wm, 28); wt.position.y = 0.42; FON.add(wt);
  const c1 = scyl(0.18, 0.25, 1.0, m, 16); c1.position.y = 0.9; FON.add(c1); const b2 = scyl(0.55, 0.3, 0.18, m, 24); b2.position.y = 1.42; FON.add(b2); const c2 = scyl(0.1, 0.12, 0.5, m, 12); c2.position.y = 1.75; FON.add(c2); const top = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), S(0xE8C040, null, { metalness: 0.8, roughness: 0.25 })); top.position.y = 2.05; FON.add(top);
  for (let i = 0; i < 26; i++) { const p = puff(0xBDEFFF, 0.8); p.scale.setScalar(0.12); FON.add(p); fonDrops.push(p); } }
// забор между участками и по периметру
const FEN = []; { const fc = 0xD8B48A; const addF = (len, x, z, ry) => { const f = fence(len, 1.0, fc, 0.18); f.position.set(x, 0, z); f.rotation.y = ry; sc.add(f); FEN.push(f); return f; };
  addF(16, -0.2, -1, PI / 2); addF(10, -5.2, 7, 0); addF(12, 6.2, 7, 0); addF(16, -10.2, -1, PI / 2); addF(16, 12.2, -1, PI / 2); }
// кусты и деревья
function tree(s = 1, col = 0x3E8A2E) { const g = new THREE.Group(); const tr = scyl(0.12 * s, 0.18 * s, 2.2 * s, S(0x6A4A2E), 8); tr.position.y = 1.1 * s; g.add(tr); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((1.1 - i * 0.12) * s, 1), S(new THREE.Color(col).offsetHSL(0, 0, (i - 2) * 0.03).getHex(), null, { flatShading: true })); c.position.set(Math.sin(i * 2.1) * 0.5 * s, (2.4 + i * 0.35) * s, Math.cos(i * 2.1) * 0.5 * s); c.castShadow = true; g.add(c); } return g; }
for (const [x, z, s] of [[-12, -9, 1.3], [-8.5, -10, 1.1], [-1.5, -10, 1.2], [13, -11, 1.4], [15, -3, 1.2], [-14, 3, 1.3], [16, 6, 1.1], [-3, 18, 1.2], [6, 19, 1.4], [14, 18, 1.1], [-12, 18, 1.3], [24, -6, 1.6], [-22, -6, 1.5], [0, -22, 1.8], [20, -20, 1.6], [-20, -20, 1.7]]) { const t = tree(s); t.position.set(x, 0, z); t.rotation.y = x; sc.add(t); }
for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), S(0x2E7A2A)); b.scale.set(1.2, 0.8, 1); b.position.set(1.4 + i * 1.15, 0.35, -3.2); b.castShadow = true; sc.add(b); }
// улица: дорога, тротуар, фонари, дома напротив
{ const rd = new THREE.Mesh(new THREE.PlaneGeometry(200, 5), S(0xffffff, asphT)); rd.rotation.x = -PI / 2; rd.position.set(0, 0.01, 11); rd.receiveShadow = true; sc.add(rd); sc.add(sbox(200, 0.12, 1.4, S(0xC8C4BC), 0, 0.06, 8)); sc.add(sbox(200, 0.12, 1.4, S(0xC8C4BC), 0, 0.06, 14.2));
  const cols = ['#E8B060', '#8AB8E0', '#F2F0EA', '#C86A5A', '#A8D890', '#F0D070']; for (let i = 0; i < 9; i++) { const h = house({ w: 5, d: 5, h: 3, col: cols[i % 6], roof: i % 2 ? '#5A4A4A' : '#8A3A2A', wins: [[-0.3, 0.55], [0.3, 0.55]], door: 0 }); h.g.position.set(-28 + i * 8, 0, 20); h.g.rotation.y = PI; sc.add(h.g); }
  for (let i = 0; i < 6; i++) { const h = house({ w: 5, d: 5, h: 3, col: cols[(i + 3) % 6], roof: '#6A3A2A', door: 0 }); h.g.position.set(i < 3 ? -26 + i * 7 : 22 + (i - 3) * 8, 0, -5); sc.add(h.g); } }
const LAMPS = []; for (const x of [-9, 1, 11]) { const g = new THREE.Group(); const p = scyl(0.06, 0.08, 3.6, S(0x2A2A30), 8); p.position.y = 1.8; g.add(p); g.add(sbox(0.6, 0.06, 0.06, S(0x2A2A30), 0.3, 3.55, 0)); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFE6A8, toneMapped: false })); bulb.position.set(0.55, 3.45, 0); g.add(bulb); const gl = glowSprite(0xFFC870, 2.2); gl.position.copy(bulb.position); g.add(gl); const pl = new THREE.PointLight(0xFFC070, 0, 14, 1.4); pl.position.copy(bulb.position); g.add(pl); g.position.set(x, 0, 8.9); sc.add(g); LAMPS.push({ g, gl, pl, bulb }); }
// облака
const CLOUDS = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const p = puff(0xffffff, 0.95); p.scale.setScalar(5 + (k % 3) * 2); p.position.set((k - 2) * 2.6, Math.sin(k * 2) * 0.9, 0); g.add(p); } g.position.set(-60 + i * 15, 34 + (i % 3) * 5, -70 - (i % 2) * 20); sc.add(g); CLOUDS.push(g); }
// сейфы и бронированный гараж
function safe(w, h, d, col) { const g = new THREE.Group(); const m = S(col, null, { metalness: 0.55, roughness: 0.35 }); g.add(sbox(w, h, d, m, 0, h / 2, 0)); const dial = scyl(w * 0.16, w * 0.16, 0.06, S(0xD8D8D8, null, { metalness: 0.9, roughness: 0.2 }), 24); dial.rotation.x = PI / 2; dial.position.set(0, h * 0.55, d / 2 + 0.03); g.add(dial); const hd = sbox(w * 0.08, h * 0.25, 0.08, S(0xC8A040, null, { metalness: 0.9, roughness: 0.2 }), w * 0.32, h * 0.5, d / 2 + 0.05); g.add(hd); for (const x of [-w * 0.42, w * 0.42]) for (const y of [h * 0.15, h * 0.85]) g.add(sbox(0.06, 0.06, 0.04, S(0x8A8A8A, null, { metalness: 0.9 }), x, y, d / 2 + 0.02)); return g; }
const SAFE1 = safe(0.9, 1.9, 0.8, 0x2E5A3A); sc.add(SAFE1); SAFE1.position.set(4.6, 0, -1.6); SAFE1.rotation.y = -0.3;
const SAFE2 = safe(2.2, 1.6, 3.8, 0x3A4A6A); sc.add(SAFE2); SAFE2.position.set(1.8, 0, -1.0); SAFE2.rotation.y = 0.2;
const GAR = new THREE.Group(); sc.add(GAR); GAR.position.set(8.8, 0, 2.2);
const LAS = [];
{ const m = S(0xffffff, steelT, { metalness: 0.75, roughness: 0.3 }); GAR.add(sbox(4.2, 3.0, 4.6, m, 0, 1.5, 0)); GAR.add(sbox(4.5, 0.25, 4.9, S(0x6A727E, null, { metalness: 0.8, roughness: 0.3 }), 0, 3.1, 0));
  const door = scyl(1.15, 1.15, 0.22, S(0xE8EEF4, null, { metalness: 0.95, roughness: 0.12 }), 40); door.rotation.z = PI / 2; door.rotation.y = PI / 2; door.position.set(-2.15, 1.45, 0); GAR.add(door);
  const hub = scyl(0.32, 0.32, 0.3, S(0xC8A040, null, { metalness: 0.9, roughness: 0.2 }), 20); hub.rotation.z = PI / 2; hub.position.set(-2.3, 1.45, 0); GAR.add(hub); for (let i = 0; i < 6; i++) { const sp = sbox(0.06, 0.9, 0.08, S(0xC8A040, null, { metalness: 0.9, roughness: 0.2 }), -2.38, 1.45, 0); sp.rotation.x = i / 6 * PI; GAR.add(sp); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), S(0xB8C0C8, null, { metalness: 0.9, roughness: 0.2 })); b.position.set(-2.28, 1.45 + Math.sin(a) * 1.0, Math.cos(a) * 1.0); GAR.add(b); }
  const lm = new THREE.MeshBasicMaterial({ color: 0xFF2A2A, transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 7, 6), lm); l.rotation.z = PI / 2; l.position.set(-3.0 - (i % 2) * 0.4, 0.3 + i * 0.35, 0); l.rotation.y = (i - 3) * 0.25; GAR.add(l); LAS.push(l); }
  for (const z of [-2.6, 2.6]) { const p = sbox(0.15, 2.6, 0.15, S(0x2A2A30), -3.6, 1.3, z); GAR.add(p); }
  const sg = glowSprite(0xBFE8FF, 5); sg.position.set(-2.4, 1.6, 0); GAR.add(sg); GAR.userData.glow = sg; }
const GSP = []; for (let i = 0; i < 14; i++) { const t = twinkle(0.6); sc.add(t); GSP.push(t); }
// коты на заборе
function cat(col) { const g = new THREE.Group(), m = toon(col); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), m); b.scale.set(1, 1.15, 1.3); b.position.y = 0.16; outline(b, 0.012); g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), m); h.position.set(0, 0.38, 0.08); outline(h, 0.012); g.add(h);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), m); e.position.set(s * 0.07, 0.5, 0.06); g.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xF2FF5A, toneMapped: false })); ey.position.set(s * 0.05, 0.4, 0.19); g.add(ey); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), new THREE.MeshBasicMaterial({ color: 0x000000 })); pu.position.set(s * 0.05, 0.4, 0.222); pu.scale.y = 1.8; g.add(pu); }
  const tl = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 12, PI), m); tl.position.set(0, 0.1, -0.22); tl.rotation.y = PI / 2; g.add(tl); return g; }
const CATS = [cat(0x2A2A2E), cat(0xE8883A), cat(0xF2F0EA)]; CATS.forEach((c, i) => { c.position.set(-0.2, 1.03, -4 + i * 1.6); c.rotation.y = PI / 2 + 0.6; sc.add(c); });
// эвакуатор с краном
const TRK = new THREE.Group(); sc.add(TRK);
const HOOK = new THREE.Group(); const CHAIN = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), S(0x4A4A50, null, { metalness: 0.8 }));
const ARM = new THREE.Group();
{ const y = S(0xF2B21E, null, { roughness: 0.5 }), dk = S(0x2A2A30), gl = new THREE.MeshStandardMaterial({ color: 0x1E2A3A, roughness: 0.1, metalness: 0.6 });
  TRK.add(sbox(2.2, 1.5, 2.0, y, 0, 1.3, 2.6)); TRK.add(sbox(2.25, 0.7, 1.2, gl, 0, 1.75, 2.5)); TRK.add(sbox(2.2, 0.8, 0.9, y, 0, 0.95, 3.95)); TRK.add(sbox(2.4, 0.25, 6.4, dk, 0, 0.55, -0.6)); TRK.add(sbox(2.4, 0.08, 5.2, S(0x8A8E96, null, { metalness: 0.6, roughness: 0.4 }), 0, 0.72, -1.2));
  for (const [x, z] of [[-1.1, 3.2], [1.1, 3.2], [-1.1, -0.6], [1.1, -0.6], [-1.1, -2.4], [1.1, -2.4]]) { const w = scyl(0.48, 0.48, 0.4, S(0x1A1A1E), 18); w.rotation.z = PI / 2; w.position.set(x, 0.48, z); TRK.add(w); const hb = scyl(0.22, 0.22, 0.42, S(0xC8C8D0, null, { metalness: 0.8 }), 12); hb.rotation.z = PI / 2; hb.position.set(x, 0.48, z); TRK.add(hb); }
  for (const x of [-0.75, 0.75]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), new THREE.MeshBasicMaterial({ color: 0xFFF4C8, toneMapped: false })); hl.position.set(x, 1.05, 4.41); TRK.add(hl); }
  const base = scyl(0.4, 0.5, 0.6, S(0xE8641E), 16); base.position.set(0, 1.0, 0.9); TRK.add(base); ARM.position.set(0, 1.25, 0.9); TRK.add(ARM);
  const a1 = sbox(0.35, 0.35, 5.0, S(0xE8641E, null, { roughness: 0.5 }), 0, 0, -2.5); ARM.add(a1); const tip = sbox(0.45, 0.45, 0.45, S(0x2A2A30), 0, 0, -5.0); ARM.add(tip);
  HOOK.add(CHAIN); const hk = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16, PI * 1.4), S(0xC8C8D0, null, { metalness: 0.9, roughness: 0.2 })); hk.name = 'hk'; HOOK.add(hk); sc.add(HOOK); }
const HL = [0, 1].map(i => { const s = new THREE.SpotLight(0xFFF0C8, 0, 30, 0.45, 0.5, 1.2); s.castShadow = false; TRK.add(s); s.position.set(i ? 0.75 : -0.75, 1.05, 4.5); s.target.position.set(i ? 1 : -1, 0, 18); TRK.add(s.target); const gl = glowSprite(0xFFF0C8, 1.6); gl.position.set(i ? 0.75 : -0.75, 1.05, 4.5); TRK.add(gl); return { s, gl }; });
function armTip() { TRK.updateMatrixWorld(true); return V(0, 0, -5.0).applyMatrix4(ARM.matrixWorld); }
function hang(target) { const tp = armTip(); const len = tp.y - target.y; CHAIN.scale.y = Math.max(0.05, len); CHAIN.position.set(0, len / 2, 0); HOOK.position.copy(target); HOOK.getObjectByName('hk').position.set(0, -0.1, 0); HOOK.position.x = tp.x; HOOK.position.z = tp.z; }
// дым, брызги, частицы
const SMOKE = Array.from({ length: 16 }, () => { const p = puff(0x8A8A8A, 0); sc.add(p); return p; });
const SPL = Array.from({ length: 40 }, () => { const p = puff(0xE8FAFF, 0); sc.add(p); return p; });
const FALL = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), diaM); m.scale.y = 0.65; sc.add(m); const tw = twinkle(0.25); sc.add(tw); return { m, tw }; });
const DROPS = Array.from({ length: 10 }, () => { const p = puff(0x9AE0FF, 0.9); p.scale.setScalar(0.06); sc.add(p); return p; });
const MOON = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: 0xF6F2DA, fog: false, toneMapped: false })); MOON.position.set(-60, 70, -150); sc.add(MOON); const MOONG = glowSprite(0xC8D8FF, 50); MOONG.position.copy(MOON.position); sc.add(MOONG);
const CAPM = new THREE.Group(); { const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, PI * 2, 0, PI * 0.5), toon(0xC8282A, null, { side: THREE.DoubleSide })); CAPM.add(d); const pm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), toon(0xF4F2EE)); pm.position.y = 0.2; CAPM.add(pm); } sc.add(CAPM);
// ---------- персонажи ----------
const BABA = char3d('BABA', 1.4), SOS1 = char3d('SOSED', 1.6), SOSR = char3d('SOSED_R', 1.6), V1 = char3d('VOR1', 1.5), V2 = char3d('VOR2', 1.45), V3 = char3d('VOR3', 1.55);
const CHS = [BABA, SOS1, SOSR, V1, V2, V3]; CHS.forEach(c => sc.add(c.g)); const VORS = [V1, V2, V3];
function faceTo(c, x, z) { const p = c.g.position; c.g.rotation.y = Math.atan2(x - p.x, z - p.z); c.yaw = 0; }
// ---------- режимы освещения и сброс ----------
let MODE = '';
function mode(m) { MODE = m; Object.entries(SKY).forEach(([k, s]) => s.visible = k === m); MOON.visible = MOONG.visible = m === 'night';
  if (m === 'day') { sun.color.set(0xFFF1D8); sun.intensity = 2.6; sun.position.set(-14, 22, 12); hemi.color.set(0xCFE8FF); hemi.groundColor.set(0x4A6A2A); hemi.intensity = 1.3; sc.fog.color.set(0xCFE4F2); sc.fog.near = 25; sc.fog.far = 120; renderer.toneMappingExposure = 1.15; }
  if (m === 'night') { sun.color.set(0x9AB4FF); sun.intensity = 0.7; sun.position.set(-20, 30, -10); hemi.color.set(0x3A4A8A); hemi.groundColor.set(0x18223A); hemi.intensity = 0.95; sc.fog.color.set(0x141E3A); sc.fog.near = 18; sc.fog.far = 90; renderer.toneMappingExposure = 1.25; }
  if (m === 'morn') { sun.color.set(0xFFC890); sun.intensity = 2.0; sun.position.set(-24, 10, 10); hemi.color.set(0xFFE0C0); hemi.groundColor.set(0x5A5A2A); hemi.intensity = 1.1; sc.fog.color.set(0xF6D8B8); sc.fog.near = 20; sc.fog.far = 100; renderer.toneMappingExposure = 1.1; }
  const night = m === 'night'; LAMPS.forEach(l => { l.pl.intensity = night ? 14 : 0; l.gl.visible = night; }); HL.forEach(h => { h.s.intensity = night ? 40 : 0; h.gl.visible = night; });
  GAR.userData.glow.visible = true; }
function reset(T) {
  mode('day'); CHS.forEach(c => { c.g.visible = false; c.g.position.set(0, 0, 0); c.g.rotation.set(0, 0, 0); c.yaw = undefined; c.set({}); });
  BABA.g.visible = true; BABA.g.position.set(P.x - 0.4, 0.08, P.z + P.d / 2 + 0.5); faceTo(BABA, P.x, P.z);
  SOS1.g.visible = true; SOS1.g.position.set(0.5, 0, 0.6); faceTo(SOS1, -2, 1);
  ring.visible = false; TRK.visible = false; HOOK.visible = false; GAR.visible = T >= N('N6'); GAR.scale.setScalar(1); GAR.position.set(8.8, 0, 2.2); GAR.rotation.set(0, 0, 0); SAFE1.visible = T >= N('N4'); SAFE2.visible = T >= N('N5'); SAFE1.position.set(4.6, 0, -1.6); SAFE2.position.set(1.8, 0, -1.0); SAFE1.scale.setScalar(1); SAFE2.scale.setScalar(1); FON.visible = true; FON.position.set(3.3, 0, 1.4); FON.rotation.set(0, 0, 0); FON.scale.setScalar(1); CAPM.visible = false;
  CATS.forEach(c => c.visible = false); SMOKE.forEach(p => p.material.opacity = 0); SPL.forEach(p => p.material.opacity = 0); FALL.forEach(f => { f.m.visible = f.tw.visible = false; }); DROPS.forEach(p => p.visible = false);
  // анимации мира
  causT.offset.set(Math.sin(T * 0.5) * 0.08, T * 0.03); waterT.offset.set(T * 0.02, Math.sin(T * 0.4) * 0.05);
  const pa = water.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, Math.sin(x * 4 + T * 2.2) * 0.012 + Math.cos(y * 5 + T * 1.7) * 0.01); } pa.needsUpdate = true;
  DIA.forEach((o, i) => { const k = Math.max(0, Math.sin(T * 2.3 + o.ph)); o.tw.material.opacity = Math.pow(k, 6); o.tw.scale.setScalar(0.08 + 0.3 * Math.pow(k, 4)); });
  fonDrops.forEach((p, i) => { const ph = (T * 0.9 + i / fonDrops.length) % 1, a = i * 2.4; p.position.set(Math.cos(a) * ph * 0.7, 2.1 + ph * 0.5 - ph * ph * 1.9, Math.sin(a) * ph * 0.7); p.material.opacity = 0.8 * (1 - ph); });
  LAS.forEach((l, i) => { l.rotation.y = (i - 3) * 0.25 + Math.sin(T * 1.5 + i) * 0.15; l.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(T * 7 + i)); });
  GAR.updateMatrixWorld(true); GSP.forEach((s, i) => { const a = i / GSP.length * PI * 2; const p = V(-2.32, 1.45 + Math.sin(a) * 1.0, Math.cos(a) * 1.0).applyMatrix4(GAR.matrixWorld); s.position.copy(p); const k = Math.max(0, Math.sin(T * 3 + i * 1.3)); s.material.opacity = Math.pow(k, 4); s.scale.setScalar(0.3 + 0.9 * Math.pow(k, 3)); s.visible = GAR.visible; });
  CLOUDS.forEach((c, i) => c.position.x = -60 + i * 15 + T * 0.4);
}
// ---------- планы ----------
const SHOT = []; const sh = (a, b, f, tr = {}) => SHOT.push({ a, b, f, ...tr });
const TK = T => clamp(Math.abs(Math.sin(T * 15)) * 1.1); const talk = (T, id) => (T > L(id).s && T < L(id).e) ? TK(T) : 0;
const hand = (T, a = 0.02) => V(Math.sin(T * 1.7) * a, Math.sin(T * 2.3 + 1) * a, 0);
const BP = () => BABA.g.position, SP = () => SOS1.g.position;
const BAN = TL.banner;
// 1. H1 — пролёт над улицей вниз к бассейну бабушки
const H1b = W('H1', 'на');
sh(0, H1b, (t, d, T) => { reset(T); BABA.set({ prop: 'tub', armR: [0.4, 0.5, 1.0], armL: [0.3, 0.6, 0.9], face: { eyes: 'big', mouth: 'smile', py: 0.5 } });
  const k = eo(t / d); look(lerpV(V(4, 22, 26), V(-2.2, 3.2, 7.2), k), lerpV(V(-3, 0, 0), V(P.x, 0.4, P.z + 0.5), k), 42); return { blur: (1 - k) * 0.6 }; }, { tout: 'zoom' });
// 2. H1b — бабушка высыпает бриллианты
sh(H1b, N('N1'), (t, d, T) => { reset(T); const k = io(t, 0.1, 0.6); BABA.set({ prop: 'tub', armR: [0.4, lerp(0.5, 1.6, k), 1.4], armL: [0.3, 1.2, 1.2], face: { eyes: 'happy', mouth: 'smile' }, lean: 0.12 });
  BABA.g.updateMatrixWorld(true); const hp = BABA.props.tub.getWorldPosition(V(0, 0, 0));
  FALL.forEach((f, i) => { const ph = (t * 1.6 + i / FALL.length) % 1; const on = t > 0.3; f.m.visible = f.tw.visible = on; f.m.position.copy(hp).add(V(Math.sin(i * 3) * 0.15 * ph, -ph * 1.4, -ph * 0.35 + Math.cos(i * 2) * 0.1)); f.m.rotation.set(T * 6 + i, T * 4, 0); f.tw.position.copy(f.m.position); f.tw.material.opacity = 0.5 + 0.5 * Math.sin(T * 20 + i); });
  look(lerpV(V(-1.4, 2.0, 6.4), V(-2.0, 1.75, 5.6), ease(t / d)).add(hand(T)), V(P.x - 0.3, 0.55, P.z + 0.9), 44); return { bloom: 0.4 }; }, { tin: 'zoom', tout: 'tilt' });
// 3. N1 — дно сверху: бриллианты как плитка
sh(N('N1'), N('N2'), (t, d, T) => { reset(T); BABA.g.visible = false; const k = ease(t / d); const a = 0.3 + t * 0.12;
  look(V(P.x + Math.sin(a) * 0.4, lerp(4.2, 1.6, k), P.z + Math.cos(a) * 0.4), V(P.x, -P.h, P.z), 44); cam.up.set(Math.sin(a), 0, -Math.cos(a)); cam.lookAt(V(P.x, -P.h, P.z));
  return { bloom: 0.45, punch: io(t, d - 0.5, d) * 0.6 }; }, { tin: 'tilt', tout: 'whip' });
// 4. N2a — сосед хохочет через забор
const N2b = W('N2', 'через');
sh(N('N2'), N2b, (t, d, T) => { reset(T); SOS1.g.position.set(0.45, 0, 0.8); faceTo(SOS1, -2, 1.2); SOS1.set({ armL: [0.9, 1.4, 0.5], armR: [0.3, 0.5, 0.4], face: { eyes: 'laugh', mouth: 'D', ph: T }, lean: -0.15 + Math.sin(T * 12) * 0.05, tilt: Math.sin(T * 8) * 0.08 });
  look(lerpV(V(-2.4, 1.5, 2.7), V(-2.0, 1.48, 2.3), ease(t / d)).add(hand(T, 0.03)), V(0.45, 1.3, 0.8), 42); return {}; }, { tin: 'whip', tout: 'whip' });
// 5. N2b — общий: два участка через забор, сосед смеётся над бабушкой в бассейне
sh(N2b, N('N3'), (t, d, T) => { reset(T); SOS1.g.position.set(0.45, 0, 0.8); faceTo(SOS1, P.x, P.z); SOS1.set({ armL: [0.4, 0.6, 1.3], face: { eyes: 'laugh', mouth: 'D', ph: T }, lean: -0.1 + Math.sin(T * 12) * 0.04 });
  BABA.g.position.set(P.x - 1.2, 0.08, P.z - P.d / 2 - 0.45); faceTo(BABA, 0.4, 0.8); BABA.set({ face: { eyes: 'big', mouth: 'flat', brows: 'calm' } });
  const a = lerp(-0.5, 0.15, ease(t / d)); look(V(-2 + Math.sin(a) * 9, 5.2, 1 + Math.cos(a) * 9), V(-1.5, 0.6, 0.5), 46); return {}; }, { tin: 'whip', tout: 'zoom' });
// 6. N3 — крупно: «Бриллиантам нужен сейф, бабуля!»
sh(N('N3'), N('N4'), (t, d, T) => { reset(T); SOS1.g.position.set(0.45, 0, 0.8); faceTo(SOS1, -2, 1.5); SOS1.set({ talk: talk(T, 'N3'), armR: [0.5, 0.9, 1.1], armL: [0.3, 0.3, 0.2], face: { eyes: 'big', mouth: 'grin', brows: 'up' }, tilt: 0.08 });
  look(lerpV(V(-0.7, 1.55, 2.4), V(-0.5, 1.5, 2.0), ease(t / d)).add(hand(T)), V(0.45, 1.35, 0.8), 38); return { punch: io(t, 0, 0.12) * (1 - io(t, 0.15, 0.4)) }; }, { tin: 'zoom', tout: 'whip' });
// 7. N4 — сейф размером с холодильник
sh(N('N4'), N('N5'), (t, d, T) => { reset(T); SAFE2.visible = false; const pop = eo(t / 0.35); SAFE1.scale.set(1, lerp(0.01, 1, pop) * (1 + Math.sin(clamp(t / 0.5) * PI) * 0.08), 1);
  SOS1.g.position.set(3.8, 0, -0.9); faceTo(SOS1, 4.6, -1.6); SOS1.set({ armR: [0.4, 0.3, 1.2 + Math.sin(T * 8) * 0.1], face: { eyes: 'big', mouth: 'grin', brows: 'up' } });
  const k = ease(t / d); look(lerpV(V(2.2, 1.5, 1.8), V(1.6, 1.9, 3.2), k), V(4.3, 1.0, -1.3), 46); return { shake: t < 0.4 ? 0.6 : 0 }; }, { tin: 'whip', tout: 'whip' });
// 8. N5 — сейф размером с машину падает
sh(N('N5'), N('N6'), (t, d, T) => { reset(T); const k = clamp(t / 0.45); SAFE2.position.y = (1 - k * k) * 7; const land = t > 0.45;
  SOS1.g.position.set(3.6, 0, 0.6); faceTo(SOS1, 1.8, -1); SOS1.set({ armL: [0.9, 1.4, 0.4], armR: [0.9, 1.4, 0.4], face: { eyes: land ? 'happy' : 'bigwide', mouth: land ? 'D' : 'o', ph: T } });
  SMOKE.forEach((p, i) => { const q = clamp((t - 0.45) / 1.2); const a = i / SMOKE.length * PI * 2; p.position.set(1.8 + Math.cos(a) * (1.2 + q * 1.6), 0.25 + q * 0.4, -1 + Math.sin(a) * (1.8 + q * 1.4)); p.scale.setScalar(0.6 + q * 1.2); p.material.color.set(0xD8C8A8); p.material.opacity = land ? 0.7 * (1 - q) : 0; });
  look(V(0.6, 1.4, 4.8).add(hand(T)), V(2.2, 1.2, -1.0), 50); return { shake: land ? 1.2 * (1 - io(t, 0.45, 1.0)) : 0 }; }, { tin: 'whip', tout: 'fly' });
// 9. N6a — бронированный гараж с лазерами: пролёт вверх
const N6b = W('N6', 'он');
sh(N('N6'), N6b, (t, d, T) => { reset(T); SOS1.g.position.set(5.6, 0, 3.6); faceTo(SOS1, 8.8, 2.2); SOS1.set({ armL: [0.5, 0.4, 1.4], armR: [0.5, 0.4, 1.4], face: { eyes: 'big', mouth: 'grin' } });
  const k = ease(t / d); look(lerpV(V(2.6, 0.8, 9.0), V(3.2, 4.8, 11.2), k), lerpV(V(7.6, 1.5, 2.2), V(8.0, 1.4, 2.0), k), 44); return { bloom: 0.5 }; }, { tin: 'fly', tout: 'whip' });
// 10. N6b — ночь: коты на заборе не спят от сияния
sh(N6b, N('N7'), (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; CATS.forEach((c, i) => { c.visible = true; c.position.set(-0.2, 1.03, -1.2 + i * 0.75); c.rotation.y = PI / 2 + 0.2 + Math.sin(T * 2 + i) * 0.05; c.scale.setScalar(1 + (i === 1 ? Math.sin(T * 9) * 0.02 : 0)); });
  SAFE1.visible = SAFE2.visible = FON.visible = false; GAR.userData.glow.scale.setScalar(9); const k = ease(t / d); look(lerpV(V(2.7, 1.4, 0.1), V(2.3, 1.36, -0.1), k).add(hand(T, 0.015)), V(-0.2, 1.3, -0.45), 40); return { bloom: 0.55, flicker: 0.08 }; }, { tin: 'whip', tout: 'zoom' });
// 11. N7 — бабушка плавает на круге над миллионами (сверху)
sh(N('N7'), N('N8'), (t, d, T) => { reset(T); SOS1.g.visible = false; ring.visible = true; const bx = P.x - 0.6 + t * 0.25, bz = P.z + Math.sin(t * 0.8) * 0.2; ring.position.set(bx, -0.1, bz);
  BABA.g.position.set(bx, -0.72, bz); BABA.g.rotation.y = t * 0.2; BABA.yaw = 0; BABA.set({ armL: [1.2, 0.2, 0], armR: [1.2, 0.2, 0], face: { eyes: 'happy', mouth: 'smile' }, sit: 0.3 });
  const a = t * 0.15; const k = ease(t / d); const c = V(bx, 0, bz); look(V(bx + 1.4 + Math.sin(a) * 0.6, lerp(2.0, 2.8, k), bz + 2.2 + Math.cos(a) * 0.4), V(bx, -0.2, bz), 42); return { bloom: 0.42 }; }, { tin: 'zoom', tout: 'fade' });
// 12. N8a — ночь: въезжает эвакуатор
const N8b = W('N8', 'трое');
sh(N('N8'), N8b, (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; const x = lerp(-26, -5, eo(t / d)); TRK.position.set(x, 0, 11); TRK.rotation.y = PI / 2;
  look(V(x + 8 - t * 0.8, 2.0, 16.8), V(x + 1, 1.2, 11), 44); return { bloom: 0.5 }; }, { tin: 'fade', tout: 'whip' });
// 13. N8b — трое воров на платформе (стоп-кадр под баннер в конце)
sh(N8b, BAN + 0.035, (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; TRK.position.set(-1.5, 0, 11); TRK.rotation.y = PI / 2;
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(-1.5 - 1.6 + i * 0.85, 0.76, 11 + (i - 1) * 0.55); faceTo(v, -1.5, 3); v.set({ face: { eyes: 'big', mouth: i === 0 ? 'grin' : 'flat', brows: 'angry', px: (i - 1) * -0.6 }, armL: [0.3, 0.3, 0.4], armR: [0.3, 0.3, 0.4] }); });
  const k = ease(t / d); look(lerpV(V(-2.2, 2.3, 4.4), V(-2.3, 2.15, 5.4), k), V(-2.4, 1.6, 11), 40); return { bloom: 0.45 }; }, { tin: 'whip' });
// 14. N9a — воры смотрят на тихий бассейн
const N9b = W('N9', 'потом');
sh(BAN + 0.035, N9b, (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; TRK.position.set(-1.5, 0, 11); TRK.rotation.y = PI / 2;
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(-3.5 + i * 0.7, 0, 7.6); faceTo(v, P.x, P.z); v.set({ face: { eyes: 'big', mouth: 'flat', brows: 'calm' } }); });
  const k = ease(t / d); look(lerpV(V(-1.2, 3.6, 10.8), V(-1.6, 3.3, 10.2), k), V(P.x + 0.4, -0.2, P.z + 1.4), 46); return {}; }, { tout: 'whip' });
// 15. N9b — потом на сверкающий гараж: «Нам туда!»
sh(N9b, N('N10'), (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; GAR.userData.glow.scale.setScalar(9);
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(4.6 + i * 0.75, 0, 5.4 + (i % 2) * 0.3); faceTo(v, 8.8, 2.2); v.set({ face: { eyes: 'bigwide', mouth: i === 0 ? (T > W('N9', 'нам') ? 'talk' : 'o') : 'o', brows: 'up' }, talk: i === 0 ? talk(T, 'N9') * (T > W('N9', 'нам') ? 1 : 0) : 0, armR: i === 0 && T > W('N9', 'нам') ? [0.4, 0.2, 1.5] : [0.3, 0.3, 0.3] }); });
  const k = ease(t / d); look(lerpV(V(3.4, 1.7, 10.8), V(3.7, 1.75, 10.0), k), V(7.4, 1.6, 3.0), 46); return { bloom: 0.6 }; }, { tin: 'whip', tout: 'whip' });
// 16. N10a — гараж цепляют целиком
const N10b = W('N10', 'пока');
sh(N('N10'), N10b, (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; TRK.position.set(8.8, 0, 9.6); TRK.rotation.y = 0; ARM.rotation.x = -0.55; HOOK.visible = true;
  GAR.position.y = lerp(0, 0.6, io(t, d * 0.55, d)); GAR.rotation.z = Math.sin(T * 6) * 0.01 * io(t, d * 0.55, d); hang(V(8.8, GAR.position.y + 3.25, 2.2));
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(6.4 + i * 0.4, 0, 5.2 + i * 0.5); faceTo(v, 8.8, 2.2); v.set({ armL: [0.9, 1.3, 0.5], armR: [0.9, 1.3, 0.5], face: { eyes: 'big', mouth: 'grin', brows: 'angry' } }); });
  const k = ease(t / d); look(lerpV(V(2.8, 2.4, 7.8), V(3.2, 2.9, 8.6), k), V(8.4, 2.4, 3.6), 50); return { bloom: 0.5 }; }, { tin: 'whip', tout: 'whip' });
// 17. N10b — тянут лебёдкой, мотор дымится
sh(N10b, N('N11'), (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; TRK.position.set(8.8, 0, 9.6); TRK.rotation.y = 0; TRK.position.x += Math.sin(T * 40) * 0.02; ARM.rotation.x = -0.55 - io(t, 0, d) * 0.1; HOOK.visible = true;
  GAR.position.y = lerp(0.6, 1.4, io(t, 0, d)); GAR.rotation.z = Math.sin(T * 5) * 0.03; hang(V(8.8, GAR.position.y + 3.25, 2.2));
  SMOKE.forEach((p, i) => { const ph = (t * 0.7 + i / SMOKE.length) % 1; p.position.set(8.8 + Math.sin(i * 3) * 0.3 * ph, 2.2 + ph * 3, 13.6 - ph * 0.6); p.scale.setScalar(0.5 + ph * 2.2); p.material.color.set(0x6A6A70); p.material.opacity = 0.75 * (1 - ph) * clamp(t / 0.4); });
  look(V(14.2, 2.6, 15.6).add(hand(T, 0.04)), V(9.2, 2.4, 8), 48); return { shake: 0.5, bloom: 0.5 }; }, { tin: 'whip', tout: 'zoom' });
// 18. N11a — воры взмокли
const N11b = W('N11', 'прямо');
sh(N('N11'), N11b, (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false;
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(P.x + 2.4 + i * 0.7, 0.08, P.z + P.d / 2 + 0.6 + (i % 2) * 0.2); faceTo(v, P.x, P.z); v.set({ face: { eyes: 'half', mouth: 'o', brows: 'sad', sweat: 1 }, armR: [0.6, 1.6, 0.5 + Math.sin(T * 10 + i) * 0.4], lean: 0.08, tilt: Math.sin(T * 3 + i) * 0.08 }); });
  look(lerpV(V(P.x + 0.4, 1.5, P.z + 0.6), V(P.x + 0.8, 1.45, P.z + 0.9), ease(t / d)), V(P.x + 3.1, 1.1, P.z + 1.9), 44); return { warm: 0.08 }; }, { tin: 'zoom', tout: 'whip' });
// 19. N11b — прыгают в бабушкин бассейн: всплеск
sh(N11b, N('N12'), (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; const tj = 0.25;
  VORS.forEach((v, i) => { v.g.visible = true; const k = clamp((t - tj - i * 0.12) / 0.6); const sx = P.x + 2.4 + i * 0.7, ex = P.x - 0.8 + i * 0.9; v.g.position.set(lerp(sx, ex, k), lerp(0.08, -0.7, k) + Math.sin(k * PI) * 1.4, lerp(P.z + 1.9, P.z + 0.2 * (i - 1), k)); faceTo(v, P.x - 3, P.z); v.g.rotation.x = k * 0.6; v.set({ face: { eyes: 'happy', mouth: 'D', ph: T + i }, armL: [2.4, 0.2, 0], armR: [2.4, 0.2, 0], sit: k > 0.2 ? 0.6 : 0 }); });
  SPL.forEach((p, i) => { const j = i % 3, t0 = tj + j * 0.12 + 0.55, q = clamp((t - t0) / 0.9); const a = i * 2.39; p.position.set(P.x - 0.8 + j * 0.9 + Math.cos(a) * q * 0.9, -0.05 + Math.sin(q * PI) * 1.6 * (0.5 + (i % 5) / 6), P.z + 0.2 * (j - 1) + Math.sin(a) * q * 0.7); p.scale.setScalar(0.25 + q * 0.3); p.material.opacity = t > t0 ? 0.9 * (1 - q) : 0; });
  const k = ease(t / d); look(lerpV(V(P.x + 3.8, 2.4, P.z + 4.8), V(P.x + 1.2, 2.8, P.z + 4.6), k), V(P.x + 0.3, 0.2, P.z), 46); return { shake: t > 0.85 && t < 1.5 ? 0.7 : 0 }; }, { tin: 'whip', tout: 'tilt' });
// 20. N12 — плавают по бриллиантам и ругают жару (сверху)
sh(N('N12'), N('N13'), (t, d, T) => { reset(T); mode('night'); BABA.g.visible = SOS1.g.visible = false; LAMPS.forEach(l => l.pl.intensity = 22);
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(P.x - 1.2 + i * 1.1 + Math.sin(T * 0.8 + i) * 0.15, -0.78, P.z + (i - 1) * 0.5); v.g.rotation.y = 0; v.yaw = undefined; v.set({ talk: i === 1 ? talk(T, 'N12') : 0, face: { eyes: i === 2 ? 'closed' : 'half', mouth: i === 1 ? 'talk' : 'frown', brows: 'sad', sweat: 1 }, armL: [1.3, 0.3, 0.2 + Math.sin(T * 4 + i) * 0.3], armR: [1.3, 0.3, 0.2 + Math.sin(T * 4 + i + 1) * 0.3] }); });
  const a = 0.4 + t * 0.12; look(V(P.x + Math.sin(a) * 2.4, lerp(2.6, 2.2, ease(t / d)), P.z + Math.cos(a) * 2.4), V(P.x, -0.5, P.z), 46);
  return { bloom: 0.5 }; }, { tin: 'tilt', tout: 'fly' });
// 21. N13 — уезжают с гаражом, сейфами и фонтаном (пролёт сверху)
sh(N('N13'), N('N14'), (t, d, T) => { reset(T); mode('night'); SOS1.g.visible = BABA.g.visible = false; TRK.visible = true; const x = lerp(4, 30, ease(t / d) * 0.9 + t / d * 0.1); TRK.position.set(x, 0, 11); TRK.rotation.y = PI / 2; ARM.rotation.x = 0;
  GAR.position.set(x - 1.6, 0.76, 11); GAR.rotation.set(0, PI / 2, 0); GAR.scale.setScalar(0.62); SAFE1.position.set(x - 3.0, 2.6, 11.5); SAFE2.position.set(x - 3.1, 2.6, 10.6); SAFE2.scale.setScalar(0.45); FON.position.set(x - 0.3, 2.62, 11); FON.scale.setScalar(0.45);
  VORS.forEach((v, i) => { v.g.visible = true; v.g.position.set(x - 2.2 + i * 0.7, 2.62, 11.9); faceTo(v, x - 10, 16); v.set({ face: { eyes: 'happy', mouth: 'D', ph: T + i }, armL: [1.4, 0.3, 0.4], armR: [0.9, 1.4, 0.6] }); });
  const k = ease(t / d); look(lerpV(V(x - 8, 6, 22), V(x - 14, 14, 26), k), V(x - 2, 1.5, 11), 44); return { bloom: 0.5 }; }, { tin: 'fly', tout: 'whip' });
// 22. N14 — утро: сосед в халате на пустом газоне
sh(N('N14'), N('N15'), (t, d, T) => { reset(T); mode('morn'); GAR.visible = SAFE1.visible = SAFE2.visible = FON.visible = false; GAR.scale.setScalar(1); SAFE2.scale.setScalar(1); FON.scale.setScalar(1);
  SOS1.g.visible = false; SOSR.g.visible = true; SOSR.g.position.set(5.2, 0, 2.0); faceTo(SOSR, 4.0, 8); SOSR.set({ armL: [0.25, -0.1, 0.1], armR: [0.25, -0.1, 0.1], face: { eyes: 'bigwide', mouth: 'o', brows: 'sad', sweat: 1 }, tilt: Math.sin(T * 1.2) * 0.04 });
  BABA.g.visible = false; const k = ease(t / d); look(lerpV(V(5.0, 1.5, 4.2), V(3.0, 5.5, 12.5), k), lerpV(V(5.2, 1.3, 2.0), V(6.2, 0.8, 0.6), k), 42); return { warm: 0.1 }; }, { tin: 'whip', tout: 'whip' });
// 23. N15a — бабушка вылавливает воровскую шапку
const N15b = W('N15', 'под');

sh(N('N15'), N15b, (t, d, T) => { reset(T); mode('morn'); GAR.visible = SAFE1.visible = SAFE2.visible = FON.visible = false; SOS1.g.visible = false; CAPM.visible = true;
  BABA.g.position.set(P.x + 0.6, 0.08, P.z + P.d / 2 + 0.5); faceTo(BABA, P.x + 0.6, P.z); const k = io(t, 0.3, 1.3); BABA.set({ prop: 'net', armR: [0.4, 0.2, lerp(0.6, 1.3, k)], armL: [0.3, 0.6, 0.8], face: { eyes: 'big', mouth: 'smile', brows: 'up', py: 0.6 } });
  BABA.g.updateMatrixWorld(true); const np = BABA.props.net.children[1].getWorldPosition(V(0, 0, 0)); CAPM.position.copy(np).add(V(0, 0.08, 0)); CAPM.rotation.set(0.3, T, 0.2);
  DROPS.forEach((p, i) => { p.visible = k > 0.5; const ph = (t * 1.5 + i / DROPS.length) % 1; p.position.copy(np).add(V(Math.sin(i) * 0.1, -ph * 0.9, Math.cos(i) * 0.1)); });
  look(lerpV(V(P.x + 1.2, 1.5, P.z - 2.4), V(P.x + 1.0, 1.4, P.z - 1.9), ease(t / d)).add(hand(T)), V(P.x + 0.6, 0.75, P.z + 1.4), 44); return { warm: 0.1 }; }, { tin: 'whip', tout: 'zoom' });
// 24. N15b — «Под ней всё блестит»: камера ныряет к дну
sh(N15b, N('N16'), (t, d, T) => { reset(T); mode('morn'); GAR.visible = SAFE1.visible = SAFE2.visible = FON.visible = false; SOS1.g.visible = BABA.g.visible = false; DIA.forEach(o => { o.tw.material.opacity = Math.min(1, o.tw.material.opacity * 1.6 + 0.2); o.tw.scale.multiplyScalar(1.4); });
  const k = eo(t / d); look(lerpV(V(P.x + 1.2, 1.6, P.z + 1.8), V(P.x + 0.3, -0.75, P.z + 0.45), k), V(P.x - 0.3, -P.h, P.z - 0.2), lerp(44, 52, k)); return { bloom: 0.65, under: k > 0.55 ? 1 : 0 }; }, { tin: 'zoom', tout: 'fly' });
// 25. N16 — финал: пролёт вверх над двумя участками
sh(N('N16'), TL.dur + 1, (t, d, T) => { reset(T); mode('morn'); GAR.visible = SAFE1.visible = SAFE2.visible = FON.visible = false; SOS1.g.visible = false; SOSR.g.visible = true; SOSR.g.position.set(5.2, 0, 2.0); faceTo(SOSR, P.x, P.z); SOSR.set({ face: { eyes: 'bigwide', mouth: 'frown', brows: 'sad' } });
  ring.visible = true; ring.position.set(P.x + 0.3, -0.1, P.z); BABA.g.position.set(P.x + 0.3, -0.72, P.z); BABA.g.rotation.y = 0.4; BABA.yaw = undefined; BABA.set({ armR: [2.6, 0.3, 0.3 + Math.sin(T * 6) * 0.3], armL: [1.2, 0.2, 0], face: { eyes: 'happy', mouth: 'smile' }, sit: 0.3 });
  const k = ease(t / 5.5); look(lerpV(V(P.x + 1.5, 2.2, P.z + 4.0), V(1.0, 17, 17), k), lerpV(V(P.x + 0.3, 0.2, P.z), V(1.0, 0, 0), k), lerp(42, 46, k)); return { bloom: 0.5 }; }, { tin: 'fly' });
// ================= субтитры и пост =================
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] }))); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.7, w.t + 0.8); });
const SUBY = 1330;
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const k = ease((T - w.t) / 0.08), s = lerp(1.18, 1, k); X.save(); X.translate(540, SUBY); X.scale(s, s); let fs = 84; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 900 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 18; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = '#FFFFFF'; X.fillText(txt, 0, 0); X.restore(); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 80; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
const TR = 0.24; // длительность половины перехода
const RAX = V(1, 0, 0), UAX = V(0, 1, 0);
function camTrans(type, k, sgn) { // k: 0..1 сила; sgn: +1 уход, −1 приход
  if (!type || k <= 0) return; const q = k * k;
  if (type === 'whip') cam.rotateOnWorldAxis(UAX, -sgn * q * 0.9);
  else if (type === 'tilt' || type === 'fly') { const ax = RAX.clone().applyQuaternion(cam.quaternion); cam.rotateOnWorldAxis(ax, (type === 'fly' ? 1 : -1) * sgn * q * 0.8); if (type === 'fly') cam.position.add(V(0, 1, 0).multiplyScalar(sgn * q * 1.5)); }
  else if (type === 'zoom') { cam.fov = cam.fov * (sgn > 0 ? 1 - 0.55 * q : 1 - 0.4 * q); cam.updateProjectionMatrix(); }
}
function post2D(type, k, sgn) {
  if (!type || k <= 0.02) return; TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0);
  if (type === 'whip' || type === 'tilt' || type === 'fly') { const hor = type === 'whip'; const n = 7, amp = k * 170; X.globalAlpha = 0.2; for (let i = 1; i <= n; i++) { const o = (i / n - 0.5) * amp * 2; X.drawImage(TMP, hor ? o : 0, hor ? 0 : o); } X.globalAlpha = 1; }
  else if (type === 'zoom') { const n = 6; X.globalAlpha = 0.22; for (let i = 1; i <= n; i++) { const z = 1 + i * 0.035 * k * 2; X.drawImage(TMP, 540 - 540 * z, 960 - 960 * z, 1080 * z, 1920 * z); } X.globalAlpha = 1; }
  else if (type === 'fade') { X.fillStyle = `rgba(0,0,0,${k * 0.9})`; X.fillRect(0, 0, 1080, 1920); }
}
window.frame = (T, q = 0.92) => {
  let i = SHOT.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = SHOT.length - 1; const s = SHOT[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  const o = s.f(t, d, T) || {};
  const kin = s.tin ? clamp(1 - t / TR) : 0, kout = s.tout ? clamp((t - (d - TR)) / TR) : 0;
  if (kout > 0) camTrans(s.tout, kout, 1); if (kin > 0) camTrans(s.tin, kin, -1);
  if (o.shake) { const a = o.shake * 0.03; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  SPRITES.forEach(c => c.face(cam)); renderer.render(sc, cam);
  if (o.punch > 0) { const z = 1 + o.punch * 0.08; X.drawImage(glc, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(glc, 0, 0, 1080, 1920);
  X.save(); X.filter = 'saturate(1.22) contrast(1.05)'; X.drawImage(out, 0, 0); X.restore();
  if (o.under) { X.fillStyle = 'rgba(40,170,220,0.28)'; X.fillRect(0, 0, 1080, 1920); }
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.3; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.blur) { X.save(); X.globalAlpha = o.blur; X.drawImage(SM, 0, 0, 1080, 1920); X.restore(); }
  if (o.warm) { X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = o.warm; X.fillStyle = '#FFB040'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.flicker) { X.fillStyle = `rgba(200,230,255,${o.flicker * Math.abs(Math.sin(T * 13))})`; X.fillRect(0, 0, 1080, 1920); }
  if (kout > 0) post2D(s.tout, kout, 1); if (kin > 0) post2D(s.tin, kin, -1);
  // лёгкая дымка у горизонта и виньетка, как в референсе
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.05; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 640, 540, 960, 1400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,10,20,0.32)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = { sc }; window.CAM = cam;
window.ready = true;
