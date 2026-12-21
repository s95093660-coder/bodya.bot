// «Сало для барабана» — 3D-вестерн ~60 с по визуальному референсу (салун, пыльная улица, дуэль, разбор механизма).
// window.frame(t) → JPEG dataURL 1080×1920. Планы привязаны к репликам timeline.json (L('N3').s и т. п.).
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, glowSprite, INKC, planks, siding, shingles } from './world.js';
import { char3d, revolver, lardJar } from './char3d.js';
const GW = 720, GH = 1280, PI = Math.PI;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE; const LN = {}; TL.lines.forEach(l => LN[l.id] = { s: l.start, e: l.end, w: l.words });
const L = id => LN[id]; const W = (id, word) => { const w = LN[id].w.find(x => x[0].toLowerCase().replace(/[^а-яё]/g, '').startsWith(word)); return w ? w[1] : LN[id].s; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a)), eo = k => 1 - Math.pow(1 - clamp(k), 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const cam = new THREE.PerspectiveCamera(40, GW / GH, 0.02, 600);
function look(p, tgt, fov = 40, roll = 0) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tgt); }
function sunLight(sc, col, int, pos, tgt = V(0, 0, 0), size = 5) { const s = new THREE.DirectionalLight(col, int); s.position.copy(pos); s.target.position.copy(tgt); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; const c = s.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.3; c.far = 60; sc.add(s, s.target); return s; }
const BM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const INK = '#16110d';
function label(txt, w, h, bg, fg, font, o = {}) { return canvasTex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (o.border) { x.strokeStyle = o.border; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); } x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; const Ls = txt.split('\n'); Ls.forEach((s, i) => x.fillText(s, w / 2, h / 2 + (i - (Ls.length - 1) / 2) * h / (Ls.length + 0.6))); }); }
function sign(txt, w, h, bg, fg, font, o = {}) { const m = box(w, h, 0.05, new THREE.MeshToonMaterial({ map: label(txt, Math.round(w * 500), Math.round(h * 500), bg, fg, font, o), gradientMap: toon(0).gradientMap }), 0, 0, 0, 0.01); return m; }
const woodT = (base, rep, n = 6) => planks(base, rep, n);
// мягкая текстура для дыма/облаков
const puffT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const puff = (col = 0xffffff, op = 0.9) => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: col, transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
function cloud(sc, x, y, z, s) { const g = new THREE.Group(); [[0, 0, 1], [0.8, -0.1, 0.75], [-0.8, -0.12, 0.7], [0.35, 0.35, 0.7], [-0.35, 0.3, 0.65]].forEach(([dx, dy, k]) => { const p = puff(0xffffff, 1); p.scale.setScalar(s * k * 1.4); p.position.set(dx * s, dy * s, 0); g.add(p); }); g.position.set(x, y, z); sc.add(g); return g; }
function skyDome(stops) { const t = canvasTex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); }); const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false })); return m; }
// ---------- реквизит ----------
function bottle(col) { const g = new THREE.Group(); const b = cyl(0.04, 0.045, 0.2, toon(col, null, { emissive: new THREE.Color(col).multiplyScalar(0.25) }), 10, 0.006); b.position.y = 0.1; g.add(b); const n = cyl(0.014, 0.02, 0.08, toon(col), 8, 0.004); n.position.y = 0.24; g.add(n); return g; }
function chair() { const g = new THREE.Group(), w = toon(0x7A4A26); g.add(box(0.4, 0.05, 0.4, w, 0, 0.45, 0, 0.008)); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) g.add(box(0.04, 0.45, 0.04, w, x, 0.225, z, 0.005)); g.add(box(0.4, 0.45, 0.04, w, 0, 0.7, -0.18, 0.008)); return g; }
function table() { const g = new THREE.Group(); const t = cyl(0.5, 0.5, 0.05, toon(0x8A5226), 24, 0.01); t.position.y = 0.72; g.add(t); const l = cyl(0.05, 0.08, 0.7, toon(0x5A3418), 8, 0.006); l.position.y = 0.36; g.add(l); return g; }
function cards(sc, n, cx, cz, r, seed = 1) { const m = new THREE.MeshToonMaterial({ map: canvasTex(64, 90, (x) => { x.fillStyle = '#FBF6EC'; x.fillRect(0, 0, 64, 90); x.fillStyle = '#C8282A'; x.font = '900 30px sans-serif'; x.fillText('♥', 18, 56); }), gradientMap: toon(0).gradientMap }); for (let i = 0; i < n; i++) { const a = Math.sin(i * 12.9 + seed) * 43758.5, r1 = a - Math.floor(a), r2 = (Math.sin(i * 78.2 + seed) * 43758.5) % 1; const p = plane(0.07, 0.1, m); p.rotation.set(-PI / 2, 0, r1 * 6); p.position.set(cx + (r1 - 0.5) * r * 2, 0.004 + i * 0.0003, cz + (Math.abs(r2) - 0.5) * r * 2); sc.add(p); } }
function coffin() { const s = new THREE.Shape(); s.moveTo(-0.16, 0); s.lineTo(0.16, 0); s.lineTo(0.26, 1.35); s.lineTo(0.14, 1.75); s.lineTo(-0.14, 1.75); s.lineTo(-0.26, 1.35); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }); const m = new THREE.Mesh(geo, toon(0xffffff, woodT('#6A4028', [1, 2], 4))); m.castShadow = true; outline(m, 0.012); return m; }
function tumble() { const g = new THREE.Group(); const m = toon(0xA8783A); for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 4, 18), m); t.rotation.set(i * 0.9, i * 1.7, i * 0.4); g.add(t); } return g; }
function tuft(m) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.22, 4), m); c.position.y = 0.1; c.rotation.z = (i - 2) * 0.28; c.rotation.y = i; g.add(c); } return g; }
// ================= САЛУН =================
function buildSaloon() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x2A1208); sc.fog = new THREE.Fog(0x3A1A0A, 9, 18);
  sc.add(box(9, 0.1, 8, toon(0xffffff, woodT('#9A5A2E', [6, 5], 7)), 0, -0.05, -0.5, 0));
  const wall = toon(0xffffff, woodT('#7A3A1E', [5, 2], 8)), dark = toon(0x4A2010);
  sc.add(box(9, 4, 0.1, wall, 0, 2, -3.6, 0)); sc.add(box(0.1, 4, 8, wall, -4.5, 2, -0.5, 0)); sc.add(box(0.1, 4, 8, wall, 4.5, 2, -0.5, 0));
  for (let x = -4; x <= 4; x += 1.6) sc.add(box(0.14, 0.14, 8, dark, x, 3.2, -0.5, 0.01));
  // стойка
  const bar = new THREE.Group(); bar.add(box(5.2, 0.9, 0.6, toon(0xffffff, woodT('#6A2A12', [4, 1], 5)), 0, 0.45, 0, 0.012)); bar.add(box(5.4, 0.07, 0.75, toon(0x3A1608), 0, 0.92, 0, 0.01)); bar.add(box(5.2, 0.06, 0.06, toon(0xD8A840, null, { emissive: 0x2A1800 }), 0, 0.12, 0.32, 0)); bar.position.set(0, 0, -2.3); sc.add(bar);
  // полки с бутылками и подсветкой
  const shelfM = toon(0x5A2410); const glowCols = [0xC8402A, 0x3A8A3A, 0xD8A030, 0x6A3AA0, 0x2A6AC8, 0xE07030];
  for (let r = 0; r < 3; r++) { sc.add(box(4.6, 0.05, 0.3, shelfM, 0, 1.3 + r * 0.55, -3.4, 0.008)); for (let i = 0; i < 16; i++) { const b = bottle(glowCols[(i * 7 + r * 3) % 6]); b.position.set(-2.1 + i * 0.28, 1.33 + r * 0.55, -3.4); b.scale.setScalar(0.8 + ((i * 13 + r) % 5) * 0.06); sc.add(b); } }
  const mirror = plane(4.4, 1.6, BM(0x2A3A6A)); mirror.position.set(0, 1.9, -3.54); sc.add(mirror);
  const bl = new THREE.PointLight(0xFFB060, 6, 6, 1.6); bl.position.set(0, 2.6, -2.9); sc.add(bl);
  for (const x of [-2.2, 0, 2.2]) { const lp = new THREE.Group(); lp.add(cyl(0.005, 0.005, 0.8, toon(0x16110d), 4, 0)); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 16, 1, true), toon(0x2A4A2A, null, { side: THREE.DoubleSide })); sh.position.y = -0.45; lp.add(sh); const gl = glowSprite(0xFFC060, 1.4); gl.position.y = -0.52; lp.add(gl); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), BM(0xFFE0A0)); bulb.position.y = -0.52; lp.add(bulb); lp.position.set(x, 3.4, -1.0); sc.add(lp); const pl = new THREE.PointLight(0xFFB060, 4, 5, 1.5); pl.position.set(x, 2.7, -1.0); sc.add(pl); }
  // окна
  for (const z of [-2, 0.6]) for (const s of [-1, 1]) { const w = plane(1.0, 1.3, BM(0x6A9AD8)); w.position.set(s * 4.44, 1.8, z); w.rotation.y = -s * PI / 2; sc.add(w); for (const d of [-0.5, 0, 0.5]) { const f = box(0.06, 1.36, 0.06, dark, s * 4.42, 1.8, z + d, 0); sc.add(f); } sc.add(box(0.06, 0.06, 1.06, dark, s * 4.42, 1.8, z, 0)); }
  // столы, стулья, карты
  const TB = [[-2.6, 0.4], [2.6, 0.2], [-2.8, -1.2], [2.8, -1.3]]; TB.forEach(([x, z], i) => { const t = table(); t.position.set(x, 0, z); sc.add(t); for (const a of [0.3, 2.2, 4.1]) { const c = chair(); c.position.set(x + Math.sin(a + i) * 0.75, 0, z + Math.cos(a + i) * 0.75); c.rotation.y = a + i + PI; sc.add(c); } });
  cards(sc, 22, 0, 0.3, 2.2, 3);
  sc.add(new THREE.HemisphereLight(0xFFD8A8, 0x5A2A10, 1.6)); sunLight(sc, 0xFFE0B0, 1.3, V(2, 6, 4), V(0, 0, -1), 6);
  // персонажи
  const sher = char3d('SHERIF', 1.55), kid = char3d('KID', 1.5), barman = char3d('BARMAN', 1.45);
  const pat = [char3d('COW1', 1.45), char3d('LADY', 1.35), char3d('COW2', 1.5), char3d('LADY2', 1.35)];
  sc.add(sher.g, kid.g, barman.g, ...pat.map(p => p.g));
  const set = { sc, sher, kid, barman, pat,
    std() { sher.g.position.set(0.55, 0, 0.3); faceTo(sher, -0.55, 0.3); kid.g.position.set(-0.55, 0, 0.3); faceTo(kid, 0.55, 0.3); barman.g.position.set(0.9, 0, -2.85); barman.g.rotation.y = 0;
      [[-2.3, 0.9, 0.8], [-2.0, -0.3, 1.1], [2.3, 0.8, -0.9], [2.2, -0.5, -1.1]].forEach(([x, z, r], i) => { pat[i].g.position.set(x, 0, z); pat[i].g.rotation.y = r; pat[i].g.visible = true; pat[i].yaw = undefined; pat[i].set({}); });
      sher.set({}); kid.set({}); barman.set({}); sher.g.visible = kid.g.visible = barman.g.visible = true; } };
  return set;
}
function faceTo(c, x, z) { const p = c.g.position; c.g.rotation.y = Math.atan2(x - p.x, z - p.z); c.yaw = 0; }
// ================= УЛИЦА =================
const groundTex = (base, crack) => canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const r = 1 + (i * 37 % 7); x.fillStyle = i % 3 ? 'rgba(255,240,180,0.18)' : 'rgba(120,70,20,0.18)'; x.beginPath(); x.arc((i * 97) % w, (i * 61) % h, r, 0, 7); x.fill(); }
  x.strokeStyle = crack; x.lineWidth = 2; for (let i = 0; i < 40; i++) { let px = (i * 131) % w, py = (i * 71) % h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += Math.sin(i + k * 2.1) * 30; py += Math.cos(i * 1.3 + k) * 30; x.lineTo(px, py); } x.stroke(); } }, { rep: [6, 30] });
const FAC = [['САЛУН', '#B8462A'], ['ЛАВКА', '#3A7AB8'], ['ПОЧТА', '#D8A040'], ['ШЕРИФ', '#6A8A3A'], ['ГОСТИНИЦА', '#9A4AA0'], ['БАНК', '#C8743A'], ['КУЗНИЦА', '#5A6A8A'], ['ПАРИКМАХЕР', '#D86A6A']];
function facade(name, col, w, h, side) {
  const g = new THREE.Group(); const sid = toon(0xffffff, siding(col, [w / 1.5, h / 1.5])); g.add(box(w, h, 3, sid, 0, h / 2, 0, 0.014));
  const top = box(w * 0.7, 0.7, 0.12, sid, 0, h + 0.3, 1.45, 0.012); g.add(top); // фальш-фронт
  const s = sign(name, Math.min(w * 0.8, 2.6), 0.45, '#F4E6C8', '#3A1A0A', '900 120px sans-serif', { border: '#3A1A0A' }); s.position.set(0, h - 0.4, 1.53); g.add(s);
  for (const dx of [-w * 0.28, w * 0.28]) { const wn = plane(0.6, 0.8, BM(0x2A3A5A)); wn.position.set(dx, 1.5, 1.51); g.add(wn); g.add(box(0.7, 0.08, 0.08, toon(0xF2EEE4), dx, 1.08, 1.53, 0.004)); g.add(box(0.7, 0.08, 0.08, toon(0xF2EEE4), dx, 1.92, 1.53, 0.004)); }
  const door = plane(0.7, 1.3, BM(0x3A2010)); door.position.set(0, 0.85, 1.51); g.add(door);
  // крыльцо и навес
  g.add(box(w, 0.2, 1.2, toon(0xffffff, woodT('#8A5A32', [3, 1], 5)), 0, 0.1, 2.1, 0.01));
  const roof = box(w, 0.06, 1.3, toon(0xffffff, woodT('#6A3A1E', [3, 1], 5)), 0, 2.35, 2.05, 0.01); roof.rotation.x = 0.12; g.add(roof);
  for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) g.add(box(0.1, 2.2, 0.1, toon(0x6A3A1E), dx, 1.25, 2.6, 0.006));
  g.rotation.y = side < 0 ? PI / 2 : -PI / 2; return g;
}
function buildStreet() {
  const sc = new THREE.Scene(); const sky = skyDome([[0, '#4AA8F0'], [0.5, '#9AD4FA'], [1, '#FFF4D8']]); sc.add(sky);
  sc.fog = new THREE.Fog(0xE8D8B0, 30, 90);
  const gm = toon(0xffffff, groundTex('#E0B25A', 'rgba(140,80,20,0.35)')); const ground = plane(60, 160, gm); ground.rotation.x = -PI / 2; ground.position.z = -40; ground.receiveShadow = true; sc.add(ground);
  for (const s of [-1, 1]) { const rut = plane(0.12, 120, BM(0xB88A3A)); rut.rotation.x = -PI / 2; rut.position.set(s * 0.6, 0.003, -30); sc.add(rut); }
  let z = 6; let i = 0; while (z > -50) { for (const side of [-1, 1]) { const [n, c] = FAC[(i + (side > 0 ? 3 : 0)) % FAC.length]; const w = 3.2 + ((i * 7) % 3) * 0.4, h = 3.2 + ((i * 5 + (side > 0 ? 1 : 0)) % 3) * 0.5; const f = facade(n, c, w, h, side); f.position.set(side * 5.6, 0, z - w / 2); f.userData.name = n; sc.add(f); if (n === 'ШЕРИФ' && side > 0 && !sc.userData.sheriffOffice) sc.userData.sheriffOffice = f; } z -= 3.9; i++; }
  // столбы телеграфа
  for (let k = 0; k < 12; k++) { const p = cyl(0.07, 0.09, 6, toon(0x6A4A2A), 6, 0.008); p.position.set(-3.6, 3, 4 - k * 9); sc.add(p); const cr = box(1.2, 0.08, 0.08, toon(0x6A4A2A), -3.6, 5.6, 4 - k * 9, 0.006); sc.add(cr); }
  { const pts = []; for (let k = 0; k < 12; k++) pts.push(V(-3.6, 5.66, 4 - k * 9)); for (const dx of [-0.45, 0.45]) { const geo = new THREE.BufferGeometry().setFromPoints(pts.map(p => V(p.x + dx, p.y, p.z))); sc.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x16110d }))); } }
  // горы-месы
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(6 + k % 3 * 2, 9 + k % 2 * 3, 6 + (k * 3) % 5, 7), toon(0xC86A3A)); m.position.set(-40 + k * 13, 2.5, -110 - (k % 3) * 10); sc.add(m); }
  const tuftM = toon(0x8A8A2A); for (let k = 0; k < 70; k++) { const t = tuft(tuftM); t.position.set(((k * 37) % 70) / 10 - 3.5, 0, 5 - (k * 53 % 600) / 10); t.scale.setScalar(0.8 + (k % 4) * 0.2); sc.add(t); }
  const tw = tumble(); sc.add(tw);
  const clouds = [[-8, 22, -60, 5], [10, 26, -80, 6], [0, 30, -100, 7], [-18, 18, -40, 4], [16, 20, -45, 4.5]].map(a => cloud(sc, ...a));
  const hemi = new THREE.HemisphereLight(0xCFE8FF, 0xC89A5A, 1.5); sc.add(hemi); const sun = sunLight(sc, 0xFFF0D0, 2.2, V(6, 12, 6), V(0, 0, -2), 9);
  // доска ставок
  const board = new THREE.Group(); { const bt = canvasTex(600, 400, (x) => { x.fillStyle = '#2A3A2E'; x.fillRect(0, 0, 600, 400); x.strokeStyle = '#E8E4D8'; x.lineWidth = 5; x.beginPath(); x.moveTo(300, 20); x.lineTo(300, 380); x.moveTo(20, 110); x.lineTo(580, 110); x.stroke(); x.fillStyle = '#F2EEE4'; x.font = '900 60px sans-serif'; x.textAlign = 'center'; x.fillText('ПАЦАН', 150, 85); x.fillText('ШЕРИФ', 450, 85);
      x.lineWidth = 7; x.lineCap = 'round'; const tally = (cx, cy, n) => { for (let i = 0; i < n; i++) { const g5 = Math.floor(i / 5), k = i % 5; if (k < 4) { x.beginPath(); x.moveTo(cx + g5 * 70 + k * 14, cy); x.lineTo(cx + g5 * 70 + k * 14, cy + 60); x.stroke(); } else { x.beginPath(); x.moveTo(cx + g5 * 70 - 8, cy + 50); x.lineTo(cx + g5 * 70 + 52, cy + 10); x.stroke(); } } };
      tally(40, 140, 15); tally(40, 240, 12); tally(340, 140, 1); });
    board.add(box(1.4, 0.95, 0.05, new THREE.MeshToonMaterial({ map: bt, gradientMap: toon(0).gradientMap }), 0, 1.35, 0, 0.012)); for (const s of [-1, 1]) { const l = box(0.06, 1.9, 0.06, toon(0x6A4A2A), s * 0.55, 0.95, -0.15, 0.005); l.rotation.x = 0.12; board.add(l); } }
  sc.add(board);
  // крыльцо шерифа: стул, банка
  const ch = chair(); sc.add(ch); const jar = lardJar(0.06); sc.add(jar);
  const cof = coffin(); sc.add(cof);
  // персонажи
  const sher = char3d('SHERIF', 1.55), kid = char3d('KID', 1.5), barman = char3d('BARMAN', 1.45), under = char3d('UNDER', 1.6);
  const crowd = [char3d('COW1', 1.45), char3d('LADY', 1.35), char3d('COW2', 1.5), char3d('LADY2', 1.35), char3d('COW1', 1.4), char3d('COW2', 1.45)];
  sc.add(sher.g, kid.g, barman.g, under.g, ...crowd.map(c => c.g));
  // летящий револьвер и дым/вспышки
  const flyGun = revolver(2.2); sc.add(flyGun);
  const smoke = Array.from({ length: 14 }, () => { const p = puff(0xF4F0E8, 0); sc.add(p); return p; });
  const flames = Array.from({ length: 6 }, () => { const f = glowSprite(0xFFA020, 0.5); sc.add(f); return f; });
  const set = { sc, sky, sun, hemi, sher, kid, barman, under, crowd, board, ch, jar, cof, tw, flyGun, smoke, flames, clouds, ground,
    mode(m) { // day | sunset | noon
      const P = { day: [['#4AA8F0', '#9AD4FA', '#FFF4D8'], 0xFFF0D0, 2.2, V(6, 12, 6), 0xCFE8FF, 0xE8D8B0, '#E0B25A'], sunset: [['#3A2A6A', '#E8605A', '#FFB050'], 0xFFA060, 2.0, V(-8, 4, -10), 0xFFB8A0, 0xE08A60, '#D88A4A'], noon: [['#2A90E8', '#8ACCF8', '#FFF8E0'], 0xFFFFF0, 2.6, V(1, 14, 2), 0xE0F0FF, 0xF0E0B8, '#E8BC60'] }[m];
      sky.material.map = canvasTex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P[0][0]); g.addColorStop(0.55, P[0][1]); g.addColorStop(1, P[0][2]); x.fillStyle = g; x.fillRect(0, 0, w, h); }); sky.material.needsUpdate = true;
      sun.color.setHex(P[1]); sun.intensity = P[2]; sun.position.copy(P[3]); hemi.color.setHex(P[4]); sc.fog.color.setHex(P[5]);
      clouds.forEach(c => c.children.forEach(p => p.material.color.setHex(m === 'sunset' ? 0xFFC0A0 : 0xffffff))); },
    std() { set.mode('day'); [sher, kid, barman, under, ...crowd].forEach(c => { c.g.visible = false; c.yaw = undefined; c.set({}); c.g.rotation.set(0, 0, 0); c.m.rotation.set(0, 0, 0); c.g.position.y = 0; });
      if (kid.hat) kid.hat.position.set(0, 0.165, 0);
      board.visible = ch.visible = jar.visible = cof.visible = tw.visible = flyGun.visible = false; smoke.forEach(p => p.material.opacity = 0); flames.forEach(f => f.visible = false); } };
  const ofc = sc.userData.sheriffOffice; set.office = ofc;
  return set;
}
// ================= МЕХАНИЗМ: барабан крупно =================
function buildMech() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x141A3A);
  const bg = plane(30, 30, new THREE.MeshBasicMaterial({ map: canvasTex(256, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1A2458'); g.addColorStop(0.6, '#2A2A6A'); g.addColorStop(1, '#4A2A5A'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), toneMapped: false })); bg.position.z = -6; sc.add(bg);
  const bok = []; for (let i = 0; i < 24; i++) { const b = glowSprite([0xFFC060, 0xFF8040, 0xFFE0A0][i % 3], 0.4 + (i % 4) * 0.25); b.material.opacity = 0.35; b.position.set(Math.sin(i * 3.1) * 4, Math.cos(i * 1.7) * 6, -4 - (i % 3)); sc.add(b); bok.push(b); }
  sc.add(new THREE.HemisphereLight(0xC8D8FF, 0x3A2A5A, 1.6)); sunLight(sc, 0xFFF0E0, 2.2, V(3, 5, 6), V(0, 0, 0), 4);
  const fill = new THREE.PointLight(0xFFB060, 6, 8, 1.5); fill.position.set(-2, 1, 2); sc.add(fill);
  // барабан: ось вдоль x, «передом» (стволом) к −x; гнёзда по кругу, верхнее — под курком
  const rig = new THREE.Group(); sc.add(rig);
  const R = 0.62, LEN = 1.3, CR = 0.2, RC = 0.36;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 48, 1, true), new THREE.MeshToonMaterial({ color: 0x8A94A8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, gradientMap: toon(0).gradientMap })); body.rotation.z = PI / 2; rig.add(body);
  for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.025, 8, 48), toon(0x3A3E4A)); ring.rotation.y = PI / 2; ring.position.x = s * LEN / 2; rig.add(ring); }
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshToonMaterial({ color: 0x5A6070, transparent: true, opacity: 0.45, depthWrite: false, gradientMap: toon(0).gradientMap })); backPlate.rotation.y = PI / 2; backPlate.position.x = LEN / 2; rig.add(backPlate);
  const axle = cyl(0.07, 0.07, LEN + 0.3, toon(0x3A3E4A), 16, 0.01); axle.rotation.z = PI / 2; rig.add(axle);
  const ch = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 2; const y = Math.sin(a) * RC, z = Math.cos(a) * RC; const g = new THREE.Group(); g.position.set(0, y, z); rig.add(g);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, LEN, 24, 1, true), new THREE.MeshToonMaterial({ color: 0xA8B0C0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, gradientMap: toon(0).gradientMap })); tube.rotation.z = PI / 2; g.add(tube);
    const powder = new THREE.Mesh(new THREE.CylinderGeometry(CR * 0.94, CR * 0.94, LEN * 0.55, 20), toon(0x2A2A30, canvasTex(64, 64, (x) => { x.fillStyle = '#2A2A30'; x.fillRect(0, 0, 64, 64); for (let k = 0; k < 160; k++) { x.fillStyle = k % 2 ? '#5A5A64' : '#121216'; x.fillRect((k * 23) % 64, (k * 41) % 64, 3, 3); } }))); powder.rotation.z = PI / 2; powder.position.x = LEN * 0.2; g.add(powder);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(CR * 0.98, 20, 14), toon(0x9AA0AA)); outline(ball, 0.01); ball.position.x = -LEN * 0.18; g.add(ball);
    const nip = cyl(0.06, 0.08, 0.16, toon(0x3A3E4A), 10, 0.006); nip.rotation.z = PI / 2; nip.position.x = LEN / 2 + 0.08; g.add(nip);
    const cap = cyl(0.08, 0.08, 0.08, toon(0xC87A3A), 12, 0.006); cap.rotation.z = PI / 2; cap.position.x = LEN / 2 + 0.17; g.add(cap);
    const grease = new THREE.Mesh(new THREE.CylinderGeometry(CR * 1.12, CR * 1.05, 0.08, 20), toon(0xF4E8B0, null, { emissive: 0x2A2410 })); grease.rotation.z = PI / 2; grease.position.x = -LEN / 2 - 0.02; outline(grease, 0.008); g.add(grease);
    const glow = glowSprite(0xFF9020, 1.4); glow.position.x = -LEN / 2 - 0.1; g.add(glow); const inner = glowSprite(0xFFD060, 0.8); inner.position.x = LEN * 0.2; g.add(inner);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(CR * 1.1, 0.9, 16), BM(0xFFB030, { transparent: true, opacity: 0.85 })); flame.rotation.z = PI / 2; flame.position.x = -LEN / 2 - 0.45; g.add(flame);
    ch.push({ g, powder, ball, grease, glow, inner, flame, cap });
  }
  // ствол (сзади-сверху) и курок
  const barrel = cyl(0.17, 0.17, 2.2, toon(0x5A606E), 20, 0.012); barrel.rotation.z = PI / 2; barrel.position.set(-LEN / 2 - 1.1, RC, 0); rig.add(barrel);
  const hammer = new THREE.Group(); { const h = box(0.12, 0.5, 0.14, toon(0x4A4E5A), 0, 0.25, 0, 0.008); hammer.add(h); const sp = box(0.24, 0.1, 0.12, toon(0x4A4E5A), -0.1, 0.48, 0, 0.006); hammer.add(sp); const pin = cyl(0.03, 0.03, 0.12, toon(0x2A2C34), 8, 0.004); pin.rotation.z = PI / 2; pin.position.set(-0.08, -0.02, 0); hammer.add(pin); } hammer.position.set(LEN / 2 + 0.32, RC + 0.05, 0); rig.add(hammer);
  const sparks = Array.from({ length: 10 }, () => { const s = glowSprite(0xFFE080, 0.35); s.visible = false; sc.add(s); return s; });
  const finger = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), toon(0xF3E4D2)); finger.scale.set(1, 1, 1.8); outline(finger, 0.01); sc.add(finger);
  const set = { sc, rig, ch, hammer, sparks, finger, bok, LEN, RC,
    std() { rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); ch.forEach(c => { c.grease.visible = false; c.glow.visible = false; c.inner.visible = false; c.flame.visible = false; c.ball.position.x = -LEN * 0.18; c.ball.visible = true; c.powder.visible = true; c.cap.visible = true; }); hammer.rotation.z = 0; sparks.forEach(s => s.visible = false); finger.visible = false; },
    mouth(i) { const c = ch[i].g; return V(-LEN / 2 - 0.02, c.position.y, c.position.z).applyMatrix4(rig.matrixWorld); } };
  return set;
}
const SETS = { saloon: buildSaloon(), street: buildStreet(), mech: buildMech(), black: { sc: new THREE.Scene() } };
SETS.black.sc.background = new THREE.Color(0);
const SA = SETS.saloon, ST = SETS.street, MC = SETS.mech;
// ================= ПЛАНЫ =================
const SHOT = []; const sh = (a, b, f) => SHOT.push({ a, b, f });
const TK = T => clamp(Math.abs(Math.sin(T * 15)) * 1.1);
const talk = (T, id) => (T > L(id).s && T < L(id).e) ? TK(T) : 0;
const OFF = () => ST.office.position; // фасад шерифа
// поза «протягивает вперёд правую руку»
const REACH = [0.35, 0.15, 1.25], REACH2 = [0.25, 0.25, 1.4];
const H1s = 0, N = id => L(id).s;
// 1. H1 — салун: шериф протягивает банку пацану
sh(0, N('N1'), (t, d, T) => { SA.std(); const k = io(t, 0.2, 1.0);
  SA.sher.set({ prop: 'jar', armR: [lerp(0.25, REACH[0], k), lerp(-0.1, REACH[1], k), lerp(0, REACH[2], k)], face: { eyes: 'big', lid: 0.35, mouth: 'flat' } });
  SA.kid.set({ armL: [0.5, 0.6, 0.2], armR: [0.35, 0.2, 0.1], face: { eyes: 'big', mouth: t > 1.6 ? 'grin' : 'flat', brows: t > 1.6 ? 'up' : 'angry', px: 0.6 } });
  SA.pat.forEach((p, i) => p.set({ face: { eyes: 'big', mouth: 'o', px: i % 2 ? -0.6 : 0.6 } }));
  const e = ease(t / d); look(lerpV(V(0.1, 1.5, 4.6), V(0.0, 1.45, 3.7), e), V(0, 1.05, 0.2), 42); return { set: 'saloon', bloom: 0.32 }; });
// 2. N1 — шериф крупно: «Намажь барабан, малец»
sh(N('N1'), N('N2'), (t, d, T) => { SA.std(); SA.sher.set({ prop: 'jar', armR: REACH, talk: talk(T, 'N1'), face: { eyes: 'big', lid: 0.35, mouth: 'flat', brows: 'calm' }, tilt: 0.06 });
  const p = SA.sher.g.position; look(lerpV(V(-0.95, 1.5, 3.0), V(-0.85, 1.47, 2.6), ease(t / d)), V(p.x, 1.2, p.z), 40); return { set: 'saloon' }; });
// 3. N2 — пацан смеётся: «Я стреляю, а не блины жарю!»
sh(N('N2'), N('N3'), (t, d, T) => { SA.std(); SA.sher.set({ prop: 'jar', armR: REACH });
  SA.kid.set({ armL: [0.9, 1.2, 0.3], armR: [0.4, 0.3, 0.2], talk: talk(T, 'N2'), face: { eyes: 'laugh', mouth: 'talk', brows: 'up' }, lean: -0.08 + Math.sin(T * 9) * 0.03, tilt: Math.sin(T * 6) * 0.08 });
  const p = SA.kid.g.position; look(lerpV(V(0.95, 1.5, 3.0), V(0.85, 1.47, 2.6), ease(t / d)), V(p.x, 1.2, p.z), 40); return { set: 'saloon', punch: io(t, 0, 0.15) * (1 - io(t, 0.2, 0.5)) }; });
// 4. N3 — салун гогочет
sh(N('N3'), N('N4'), (t, d, T) => { SA.std(); SA.sher.set({ prop: 'jar', armR: [0.25, -0.1, 0], face: { eyes: 'big', lid: 0.35, mouth: 'flat' } }); SA.kid.set({ face: { eyes: 'laugh', mouth: 'D', ph: T }, lean: -0.1 });
  SA.pat.forEach((p, i) => { p.yaw = undefined; p.set({ face: { eyes: 'laugh', mouth: 'D', ph: T + i }, lean: -0.12 + Math.sin(T * 10 + i) * 0.05, armL: [0.9, 1.4, 0.4], armR: [0.2, 0.1, 0] }); });
  SA.barman.set({ face: { eyes: 'laugh', mouth: 'D', ph: T }, lean: -0.1 });
  look(lerpV(V(-2.4, 1.6, 3.2), V(-1.6, 1.5, 2.8), ease(t / d)), V(0.3, 0.95, -0.7), 50); return { set: 'saloon', shake: 0.6, whip: (1 - io(t, 0, 0.25)) * 0.8 }; });
// 5. N4a — стойка: пацан заряжает за 10 секунд (крупно руки)
const N4mid = W('N4', 'на');
sh(N('N4'), N4mid, (t, d, T) => { SA.std(); const k = SA.kid; k.g.position.set(-0.2, 0, -1.6); k.g.rotation.y = PI / 2; SA.barman.g.position.set(1.9, 0, -2.9); k.yaw = undefined; k.set({ prop: 'gun', armR: [0.4, 0.9, 1.0], armL: [0.45, 1.1, 0.9], cyl: T * 9, gunRot: [0, 0, PI / 2], face: { eyes: 'big', mouth: 'grin', brows: 'angry', py: 0.4 } });
  SA.sher.g.position.set(2.2, 0, 1.0); look(V(1.7, 1.4 + Math.sin(T * 2) * 0.03, -1.85), V(-0.25, 1.05, -1.7), 40); return { set: 'saloon', bloom: 0.35 }; });
// 6. N4b — «на спор, прямо на барной стойке»: шире, патроны и зрители
sh(N4mid, N('N5'), (t, d, T) => { SA.std(); const k = SA.kid; k.g.position.set(-0.2, 0, -1.6); k.g.rotation.y = -PI / 2; SA.barman.g.position.set(1.9, 0, -2.9); k.yaw = undefined; k.set({ prop: 'gun', armR: [0.4, 0.9, 1.0], armL: [0.45, 1.1, 0.9], cyl: T * 9, gunRot: [0, 0, PI / 2], face: { eyes: 'big', mouth: 'grin' } });
  SA.sher.g.position.set(2.4, 0, -0.6); faceTo(SA.sher, -0.2, -1.8); [[-1.05, -0.45], [-0.45, -0.1], [0.4, -0.15], [1.0, -0.5]].forEach(([x, z], i) => { const p = SA.pat[i]; p.g.position.set(x, 0, z); faceTo(p, -0.2, -1.6); p.set({ face: { eyes: 'bigwide', mouth: 'o' } }); });
  look(lerpV(V(-2.5, 1.65, -1.95), V(-2.15, 1.6, -1.9), ease(t / d)), V(-0.1, 1.0, -1.3), 48); return { set: 'saloon' }; });
// 7. N5a — закат, доска ставок
const N5mid = W('N5', 'а');
sh(N('N5'), N5mid, (t, d, T) => { ST.std(); ST.mode('sunset'); ST.board.visible = true; ST.board.position.set(-0.9, 0, -4); ST.board.rotation.y = 0.25;
  ST.crowd.forEach((c, i) => { c.g.visible = true; c.g.position.set(-2.2 + i * 0.75, 0, -2.8 + (i % 2) * 0.5); faceTo(c, -0.9, -4); c.set({ face: { eyes: 'big', mouth: i % 2 ? 'grin' : 'smile' }, armR: i % 3 === 0 ? [0.4, 0.6, 1.3] : [0.25, -0.1, 0], prop: i === 2 ? 'bag' : undefined }); });
  look(lerpV(V(0.9, 2.0, 1.4), V(0.7, 1.9, 0.8), ease(t / d)), V(-0.9, 1.3, -4), 44); return { set: 'street', warm: 0.12 }; });
// 8. N5b — шериф принимает каждую ставку, даже от бармена (крыльцо)
sh(N5mid, N('N6'), (t, d, T) => { ST.std(); ST.mode('sunset'); const o = OFF(); const px = o.x - 3.0, pz = o.z + 0.2;
  ST.sher.g.visible = true; ST.sher.g.position.set(px, 0.2, pz); faceTo(ST.sher, px - 1, pz); const k = io(t, 0.6, 1.2);
  ST.sher.set({ prop: t > W('N5', 'даже') - N5mid ? 'bag' : undefined, armR: [0.3, 0.2, lerp(0.2, 1.1, k)], face: { eyes: 'big', lid: 0.35, mouth: 'smile' } });
  ST.barman.g.visible = true; ST.barman.g.position.set(px - 0.9, 0, pz + 0.1); faceTo(ST.barman, px, pz); ST.barman.set({ prop: t < W('N5', 'даже') - N5mid ? 'bag' : undefined, armR: [0.3, 0.2, 1.2], face: { eyes: 'big', mouth: 'grin' } });
  ST.crowd.slice(0, 3).forEach((c, i) => { c.g.visible = true; c.g.position.set(px - 1.4 - i * 0.6, 0, pz - 1.2 - i * 0.3); faceTo(c, px, pz); c.set({ prop: 'bag', armR: [0.3, 0.2, 1.0] }); });
  look(lerpV(V(px - 0.6, 1.6, pz + 3.8), V(px - 0.7, 1.55, pz + 3.3), ease(t / d)), V(px - 0.6, 1.0, pz), 44); return { set: 'street', warm: 0.12 }; });
// 9. N6 — гробовщик снимает мерку, «а старик…»
sh(N('N6'), N('N7'), (t, d, T) => { ST.std(); ST.mode('sunset'); const o = OFF(); const px = o.x - 3.0, pz = o.z + 0.2;
  ST.sher.g.visible = true; ST.sher.g.position.set(px, 0.2, pz); faceTo(ST.sher, px - 2, pz + 0.5); ST.sher.set({ face: { eyes: 'big', lid: 0.35, mouth: 'flat' } });
  ST.under.g.visible = true; ST.under.g.position.set(px - 0.75, 0, pz + 0.35); faceTo(ST.under, px, pz); ST.under.set({ armR: [0.3, 0.4, 1.2 + Math.sin(T * 3) * 0.2], armL: [0.3, 0.2, 0.9], face: { eyes: 'half', mouth: 'smile' } });
  ST.cof.visible = true; ST.cof.position.set(px + 0.9, 0.2, pz - 0.5); ST.cof.rotation.set(-0.15, -0.6, 0);
  look(lerpV(V(px - 0.5, 1.6, pz + 3.6), V(px - 0.4, 1.55, pz + 3.1), ease(t / d)), V(px - 0.1, 1.05, pz), 44); return { set: 'street', warm: 0.12, dark: 0.05 }; });
// 10. N7 — шериф на крыльце мажет барабан жиром (крупно)
sh(N('N7'), N('N8'), (t, d, T) => { ST.std(); ST.mode('sunset'); const o = OFF(); const px = o.x - 3.0, pz = o.z + 0.2;
  ST.ch.visible = true; ST.ch.position.set(px, 0.2, pz); ST.ch.rotation.y = -PI / 2 + 0.6; ST.jar.visible = true; ST.jar.position.set(px + 0.05, 0.27, pz + 0.45);
  ST.sher.g.visible = true; ST.sher.g.position.set(px, 0.2, pz); ST.sher.g.rotation.y = -PI / 2 + 0.6; ST.sher.yaw = 0;
  ST.sher.set({ sit: 1, prop: 'gun', armR: [0.3, 0.9, 0.9], armL: [0.3, 0.8 + Math.sin(T * 7) * 0.15, 0.9], gunRot: [PI / 2, 0, 0], cyl: Math.floor((t / d) * 6) * PI / 3, face: { eyes: 'big', lid: 0.45, mouth: 'flat', py: 0.7 }, nod: 0.2 });
  ST.sher.g.position.y = 0.2 - 0.12;
  const wide = t < d * 0.45; const p = V(px, 0.9, pz);
  if (wide) look(lerpV(V(px - 2.3, 1.2, pz + 1.6), V(px - 2.0, 1.15, pz + 1.3), ease(t / d)), V(px, 0.75, pz), 42); else look(V(px - 2.2, 1.05, pz + 1.2), V(px - 0.2, 0.75, pz + 0.05), 30);
  return { set: 'street', warm: 0.15, dark: 0.06 }; });
// 11. N8a — полдень, улица замерла (общий)
const N8mid = W('N8', 'пацан');
sh(N('N8'), N8mid, (t, d, T) => { ST.std(); ST.mode('noon'); ST.sher.g.visible = ST.kid.g.visible = true; ST.sher.g.position.set(0.2, 0, -1); faceTo(ST.sher, 0.2, -9); ST.kid.g.position.set(-0.2, 0, -9); faceTo(ST.kid, 0.2, -1);
  ST.sher.set({ face: { eyes: 'big', lid: 0.4, mouth: 'flat' } }); ST.kid.set({ face: { eyes: 'big', mouth: 'grin', brows: 'angry' } }); ST.tw.visible = true; ST.tw.position.set(-3 + t * 1.4, 0.16, -4); ST.tw.rotation.z = -t * 6;
  ST.crowd.forEach((c, i) => { c.g.visible = true; c.g.position.set((i % 2 ? 3.3 : -3.3), 0.2, -2 - i * 1.2); faceTo(c, 0, -5); c.set({ face: { eyes: 'bigwide', mouth: 'o' } }); });
  look(lerpV(V(1.3, 0.55, 2.4), V(1.1, 0.6, 2.0), ease(t / d)), V(0, 1.0, -6), 46); return { set: 'street' }; });
// 12. N8b — пацан вразвалку крутит револьвер на пальце
sh(N8mid, N('N9'), (t, d, T) => { ST.std(); ST.mode('noon'); ST.kid.g.visible = true; const z = -9 + t * 0.55; ST.kid.g.position.set(-0.2, 0, z); faceTo(ST.kid, 0.2, -1);
  ST.kid.set({ walk: T * 6, bob: Math.abs(Math.sin(T * 6)) * 5, prop: 'gun', armR: [0.5, 0.6, 0.8], gunRot: [T * 14, 0, 0], armL: [0.3, 0.2, 0], face: { eyes: 'big', mouth: 'grin', brows: 'angry' }, tilt: Math.sin(T * 3) * 0.12 });
  ST.crowd.forEach((c, i) => { c.g.visible = true; c.g.position.set((i % 2 ? 3.3 : -3.3), 0.2, -5 - i * 1.0); faceTo(c, 0, z); c.set({ face: { eyes: 'bigwide', mouth: 'o' } }); });
  look(V(0.6, 1.1, z + 2.6), V(-0.2, 0.95, z), 42); return { set: 'street' }; });
// 13. N9 — выхватил первым, курок (крупно)
sh(N('N9'), N('N10'), (t, d, T) => { ST.std(); ST.mode('noon'); ST.kid.g.visible = true; ST.kid.g.position.set(-0.2, 0, -6); faceTo(ST.kid, 0.2, -1); const k = io(t, 0.15, 0.5);
  ST.kid.set({ prop: k > 0.3 ? 'gun' : undefined, armR: [lerp(0.25, 0.3, k), lerp(-0.1, 0.0, k), lerp(0, PI / 2, k)], armL: [0.3, 0.2, 0], face: { eyes: 'big', mouth: 'flat', brows: 'angry' } });
  const p = ST.kid.g.position; look(lerpV(V(p.x + 1.3, 1.2, p.z + 2.1), V(p.x + 1.0, 1.15, p.z + 1.7), ease(t / d)), V(p.x, 1.0, p.z + 0.2), 40); return { set: 'street', punch: io(t, d - 0.3, d) }; });
// 14. N10 — БАХ: все шесть гнёзд вспыхнули разом
sh(N('N10'), N('N11'), (t, d, T) => { ST.std(); ST.mode('noon'); ST.kid.g.visible = true; ST.kid.g.position.set(-0.2, 0, -6); faceTo(ST.kid, 0.2, -1);
  ST.kid.set({ prop: 'gun', armR: [0.3, 0.0, PI / 2], armL: [0.3, 0.2, 0], face: { eyes: 'bigwide', mouth: 'o', brows: 'up' } });
  ST.kid.g.updateMatrixWorld(true); const gp = ST.kid.props.gun.cyl.getWorldPosition(V(0, 0, 0)); const boom = t > 0.12;
  ST.flames.forEach((f, i) => { const a = i / 6 * PI * 2; f.visible = boom && t < 1.4; f.position.copy(gp).add(V(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.05 + i * 0.01)); f.scale.setScalar((0.35 + 0.25 * Math.sin(T * 40 + i)) * (1 - io(t, 0.5, 1.4))); });
  ST.smoke.forEach((p, i) => { const k = clamp((t - 0.12) / 2.2); const a = i * 2.4; p.position.copy(gp).add(V(Math.cos(a) * k * 0.5, Math.sin(a) * k * 0.4 + k * 0.3, Math.sin(a * 1.3) * k * 0.3)); p.scale.setScalar(0.15 + k * 0.6); p.material.opacity = boom ? 0.85 * (1 - k) : 0; });
  const p = ST.kid.g.position; look(V(p.x + 1.45, 1.3, p.z + 2.0), V(p.x + 0.2, 1.0, p.z + 0.4), 42);
  return { set: 'street', flash: boom ? Math.max(0, 1 - (t - 0.12) * 3) * 0.9 : 0, shake: boom ? 1.4 * (1 - io(t, 0.12, 1.0)) : 0, bloom: 0.45 }; });
// 15. N11a — револьвер вырвало из руки
const N11mid = W('N11', 'а');
sh(N('N11'), N11mid, (t, d, T) => { ST.std(); ST.mode('noon'); ST.kid.g.visible = true; ST.kid.g.position.set(-0.2, 0, -6); faceTo(ST.kid, 0.2, -1);
  ST.kid.set({ armR: [0.9, 1.4, 0.6 + Math.sin(T * 20) * 0.2], armL: [0.6, 1.0, 0.4], face: { eyes: 'bigwide', mouth: 'o', brows: 'up', sweat: 1 }, lean: -0.12 });
  ST.flyGun.visible = true; const k = clamp(t / d); ST.flyGun.position.set(-0.2 + k * 1.4, 1.2 + Math.sin(k * PI) * 1.5 - k * 0.8, -5.8 + k * 0.6); ST.flyGun.rotation.set(T * 9, T * 5, T * 7);
  ST.smoke.forEach((p, i) => { const a = i * 2.4; p.position.set(-0.1 + Math.cos(a) * 0.5, 1.1 + Math.sin(a) * 0.3 + t * 0.2, -5.6 + Math.sin(a * 1.3) * 0.3); p.scale.setScalar(0.6 + t * 0.2); p.material.opacity = 0.5 * (1 - k); });
  look(lerpV(V(1.4, 1.3, -3.2), V(1.6, 1.4, -3.4), ease(t / d)), V(0.1, 1.2, -5.8), 50); return { set: 'street' }; });
// 16. N11b — шериф даже не коснулся оружия
sh(N11mid, N('N12'), (t, d, T) => { ST.std(); ST.mode('noon'); ST.sher.g.visible = true; ST.sher.g.position.set(0.2, 0, -1); faceTo(ST.sher, -0.2, -6);
  ST.sher.set({ armL: [0.3, 0.2, 0], armR: [0.3, 0.2, 0], face: { eyes: 'big', lid: 0.4, mouth: 'smile' }, tilt: 0.05 });
  const p = ST.sher.g.position; look(lerpV(V(p.x - 0.4, 1.2, p.z - 1.6), V(p.x - 0.3, 1.0, p.z - 1.2), ease(t / d)), V(p.x, 0.75, p.z), 44); return { set: 'street' }; });
// ---- разбор механизма ----
function mechView(t, d, T, rotY = 0.75) { MC.rig.rotation.set(0.25, rotY + t * 0.04, 0); MC.rig.updateMatrixWorld(true); MC.bok.forEach((b, i) => b.position.y += Math.sin(T + i) * 0.0005); look(V(0, 0.6, 5.0), V(0, 0.0, 0), 40); }
// 17. N12 — гнёзда: порох + пуля, пулю вдавливают сверху
sh(N('N12'), N('N13'), (t, d, T) => { MC.std(); const k = io(t, d * 0.45, d * 0.8);
  MC.ch.forEach((c, i) => { if (i === 1) { c.ball.position.x = lerp(-MC.LEN / 2 - 0.5, -MC.LEN * 0.18, k); } c.inner.visible = t < d * 0.4 && Math.floor(T * 3) % 6 === i; });
  mechView(t, d, T, lerp(1.25, 0.75, ease(t / d))); return { set: 'mech', bloom: 0.4 }; });
// 18. N13 — искра перескакивает в соседние гнёзда, все рвут разом
sh(N('N13'), N('N14'), (t, d, T) => { MC.std(); mechView(t, d, T); const t0 = 0.35; MC.hammer.rotation.z = t < t0 ? lerp(0.5, 0, io(t, 0, t0)) : 0;
  const fire0 = t > t0; MC.ch[0].glow.visible = fire0; MC.ch[0].flame.visible = fire0 && t < t0 + 0.6; MC.ch[0].ball.visible = !fire0; MC.ch[0].inner.visible = fire0;
  const m0 = MC.mouth(0); const tj = W('N13', 'перескочить') - N('N13'); const tb = W('N13', 'и') - N('N13');
  MC.sparks.forEach((s, j) => { const tgt = 1 + (j % 5); const k = clamp((t - tj - j * 0.05) / 0.7); s.visible = t > tj && k < 1; const m1 = MC.mouth(tgt); s.position.copy(m0.clone().lerp(m1, k)).add(V(0, Math.sin(k * PI) * 0.35, 0.2)); s.scale.setScalar(0.35 + 0.15 * Math.sin(T * 50 + j)); });
  for (let i = 1; i < 6; i++) { const on = t > tb + i * 0.04; MC.ch[i].glow.visible = on; MC.ch[i].inner.visible = on; MC.ch[i].flame.visible = on && t < tb + 0.9; MC.ch[i].ball.visible = !on; }
  const big = t > tb ? Math.max(0, 1 - (t - tb) * 2.5) : 0;
  return { set: 'mech', bloom: 0.45, flash: fire0 ? Math.max(0, 1 - (t - t0) * 4) * 0.5 + big * 0.6 : 0, shake: t > tb ? 1.2 * (1 - io(t, tb, tb + 0.8)) : 0, red: big * 0.15 }; });
// 19. N14 — жир на каждом гнезде, искра гаснет
sh(N('N14'), N('N15'), (t, d, T) => { MC.std(); mechView(t, d, T, 0.95); const tz = W('N14', 'жир') - N('N14') + 0.4;
  const n = Math.floor(clamp(t / (tz * 0.9)) * 6.99); MC.ch.forEach((c, i) => { c.grease.visible = i < n || t > tz; });
  MC.finger.visible = t < tz; if (t < tz) { const i = Math.min(5, n); MC.finger.position.copy(MC.mouth(i)).add(V(-0.25, 0.05 + Math.sin(T * 12) * 0.05, 0.1)); MC.finger.rotation.set(0, 0, 0.5); }
  if (t > tz) { MC.ch[0].glow.visible = true; MC.ch[0].flame.visible = t < tz + 0.5; MC.ch[0].grease.visible = false; MC.ch[0].ball.visible = false; const m0 = MC.mouth(0);
    MC.sparks.forEach((s, j) => { const k = clamp((t - tz - 0.15 - j * 0.04) / 0.5); s.visible = k > 0 && k < 1; const m1 = MC.mouth(1 + (j % 5)); s.position.copy(m0.clone().lerp(m1, k * 0.7)).add(V(-0.1, Math.sin(k * PI) * 0.4, 0.25)); s.scale.setScalar(0.3 * (1 - k)); }); }
  return { set: 'mech', bloom: 0.38 }; });
// 20. N15 — финал: шериф с банкой сала, пацан сидит в пыли
sh(N('N15'), TL.dur + 1, (t, d, T) => { ST.std(); ST.mode('noon'); ST.sher.g.visible = ST.kid.g.visible = true; ST.kid.g.position.set(-0.35, 0, -2.6); faceTo(ST.kid, 0.4, -1.6); ST.sher.g.position.set(0.45, 0, -1.6); faceTo(ST.sher, -0.35, -2.6);
  ST.kid.set({ sit: 1, face: { eyes: 'bigwide', mouth: 'frown', brows: 'sad', sweat: 1 } }); ST.kid.g.position.y = -0.2; ST.kid.hat.position.set(0.3, -0.35 - 0.6, 0.2);
  const k = io(t, 0.4, 1.2); ST.sher.set({ prop: 'jar', armR: [lerp(0.25, REACH[0], k), lerp(-0.1, REACH[1], k), lerp(0, REACH[2], k)], face: { eyes: 'big', lid: 0.4, mouth: t > 2 ? 'grin' : 'smile' }, tilt: 0.06 });
  look(lerpV(V(-2.7, 1.7, 0.5), V(-2.3, 1.6, 0.1), ease(t / Math.min(d, 4.5))), V(0.05, 0.85, -2.1), 46); return { set: 'street' }; });
// ================= субтитры и пост =================
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] }))); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.7, w.t + 0.8); });
const SUBY = 1370;
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const k = ease((T - w.t) / 0.08), s = lerp(1.18, 1, k); X.save(); X.translate(540, SUBY); X.scale(s, s); let fs = 84; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 900 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 18; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = '#FFFFFF'; X.fillText(txt, 0, 0); X.restore(); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 80; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
window.frame = (T, q = 0.92) => {
  let i = SHOT.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = SHOT.length - 1; const s = SHOT[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  const o = s.f(t, d, T);
  if (o.nopost) { X.fillStyle = '#000'; X.fillRect(0, 0, 1080, 1920); return out.toDataURL('image/jpeg', q); }
  if (o.shake) { const a = o.shake * 0.02; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  SPRITES.forEach(c => c.face(cam)); renderer.render(SETS[o.set].sc, cam);
  if (o.punch > 0) { const z = 1 + o.punch * 0.06; X.drawImage(glc, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(glc, 0, 0, 1080, 1920);
  X.save(); X.filter = 'saturate(1.15) contrast(1.04)'; X.drawImage(out, 0, 0); X.restore();
  if (o.whip > 0) { TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0); X.globalAlpha = 0.18; for (let k = 1; k <= 6; k++) X.drawImage(TMP, k * 40 * o.whip, 0); X.globalAlpha = 1; }
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.28; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.warm) { X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = o.warm; X.fillStyle = '#FFB040'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.red) { X.fillStyle = `rgba(255,120,20,${o.red})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.flash) { X.fillStyle = `rgba(255,240,200,${o.flash})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.dark) { X.fillStyle = `rgba(20,8,4,${o.dark})`; X.fillRect(0, 0, 1080, 1920); }
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.05; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 620, 540, 960, 1400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,8,4,0.38)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  if (i > 0 && t < 0.06) { X.fillStyle = `rgba(255,255,255,${0.2 * (1 - t / 0.06)})`; X.fillRect(0, 0, 1080, 1920); }
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = SETS; window.CAM = cam;
window.ready = true;
