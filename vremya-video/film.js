// «В тюрьме время остановилось» — 3D-ролик 60 с по визуальному референсу. window.frame(t) → JPEG dataURL 1080×1920
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, glowSprite, INKC, planks } from './world.js';
import { char3d, gearMesh } from './char3d.js';
const GW = 720, GH = 1280, PI = Math.PI;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a)), eo = k => 1 - Math.pow(1 - clamp(k), 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const cam = new THREE.PerspectiveCamera(38, GW / GH, 0.03, 400);
function look(p, tgt, fov = 38, roll = 0) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tgt); }
function sunLight(sc, col, int, pos, tgt = V(0, 0, 0), size = 4) { const s = new THREE.DirectionalLight(col, int); s.position.copy(pos); s.target.position.copy(tgt); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; const c = s.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.3; c.far = 40; sc.add(s, s.target); return s; }
const BM = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const texMat = (w, h, fn, o = {}) => new THREE.MeshToonMaterial({ map: canvasTex(w, h, fn, o), gradientMap: toon(0).gradientMap });
const basicTex = (w, h, fn, o = {}) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, fn, o), toneMapped: false, transparent: !!o.tr });
const INK = '#16110d';
// ---------- текстуры ----------
const greenTiles = rep => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2F8E4A'; x.fillRect(0, 0, w, h); const bw = 128, bh = 48; let r = 0;
  for (let y = 0; y < h; y += bh, r++) for (let i = -1; i < 5; i++) { const X0 = i * bw + (r % 2) * bw / 2; const c = new THREE.Color('#5ACB6E').offsetHSL(0, 0, (Math.sin(i * 7.1 + r * 3.3) * 0.5) * 0.05); x.fillStyle = '#' + c.getHexString(); x.fillRect(X0 + 4, y + 4, bw - 8, bh - 8); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(X0 + 8, y + 7, bw - 26, 5); x.fillStyle = 'rgba(0,40,10,0.18)'; x.fillRect(X0 + 4, y + bh - 10, bw - 8, 6); } }, { rep });
const floorTiles = (a, b, rep, line = 'rgba(30,40,80,0.5)') => canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(i * 64 + 6, j * 64 + 6, 30, 4); } x.fillStyle = line; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 2, 0, 4, h); x.fillRect(0, i * 64 - 2, w, 4); } }, { rep });
const carpet = rep => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2756D6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { x.fillStyle = Math.sin(i * 12.9) > 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,40,0.08)'; x.fillRect((i * 97) % 256, (i * 53) % 256, 2, 2); } x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 2; x.strokeRect(1, 1, 254, 254); }, { rep });
const ceilTex = rep => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#F4F6FA'; x.fillRect(0, 0, w, h); x.fillStyle = '#C8CCD6'; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128 - 3, 0, 6, h); x.fillRect(0, i * 128 - 3, w, 6); } for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(120,130,150,0.12)'; x.fillRect((i * 71) % 256, (i * 37) % 256, 2, 2); } }, { rep });
const woodPanel = rep => canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 6; i++) { const c = new THREE.Color('#A55A2A').offsetHSL(0, 0, Math.sin(i * 3.7) * 0.04); x.fillStyle = '#' + c.getHexString(); x.fillRect(i * w / 6, 0, w / 6, h); for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(60,20,5,0.18)'; x.lineWidth = 1.5; x.beginPath(); const x0 = i * w / 6 + ((k * 37) % 40); x.moveTo(x0, 0); for (let Y = 0; Y <= h; Y += 16) x.lineTo(x0 + Math.sin(Y * 0.05 + k) * 2, Y); x.stroke(); } x.fillStyle = 'rgba(40,12,2,0.6)'; x.fillRect(i * w / 6, 0, 3, h); } }, { rep });
function label(txt, w, h, bg, fg, font, o = {}) { return canvasTex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (o.border) { x.strokeStyle = o.border; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); } x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; const L = txt.split('\n'); L.forEach((s, i) => x.fillText(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * (o.lh || 40))); }); }
// ---------- общие детали ----------
const woodT = (base, rep) => planks(base, rep, 6);
function clockMesh(R0 = 0.2, rim = 0x6A3A1A, faceC = '#FFF6E0') { const g = new THREE.Group(); const face = canvasTex(256, 256, (x) => { x.fillStyle = faceC; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.fillStyle = INK; for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; x.save(); x.translate(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.rotate(a); x.fillRect(i % 5 ? -1 : -3, -6, i % 5 ? 2 : 6, i % 5 ? 8 : 16); x.restore(); } x.font = '700 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * PI * 2; x.fillText(i, 128 + Math.sin(a) * 82, 128 - Math.cos(a) * 82); } });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.12, R0 * 1.12, 0.06, 40), toon(rim)); d.rotation.x = PI / 2; outline(d, 0.01); g.add(d); const fp = new THREE.Mesh(new THREE.CircleGeometry(R0, 40), new THREE.MeshToonMaterial({ map: face, gradientMap: toon(0).gradientMap })); fp.position.z = 0.031; g.add(fp);
  const hand = (len, w, col, z) => { const p = new THREE.Group(); const b = box(w, len, 0.006, toon(col), 0, len / 2 - 0.02 * R0 / 0.2, 0, 0); p.add(b); p.position.z = 0.036 + z; g.add(p); return p; };
  g.hh = hand(R0 * 0.5, R0 * 0.09, 0x16110d, 0); g.mh = hand(R0 * 0.75, R0 * 0.06, 0x16110d, 0.004); g.sh = hand(R0 * 0.82, R0 * 0.025, 0xD8232A, 0.008);
  g.setTime = (hr, min, sec) => { g.hh.rotation.z = -(hr % 12 + min / 60) / 12 * PI * 2; g.mh.rotation.z = -(min + sec / 60) / 60 * PI * 2; g.sh.rotation.z = -Math.floor(sec) / 60 * PI * 2; }; g.setTime(12, 59, 12); return g; }
function alarmClock() { const g = clockMesh(0.07, 0xD8232A); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 8, 0, PI * 2, 0, PI / 2), toon(0xD8232A)); b.position.set(s * 0.055, 0.075, 0); b.rotation.z = -s * 0.5; outline(b, 0.005); g.add(b); const l = cyl(0.006, 0.006, 0.05, toon(0x16110d), 6, 0); l.position.set(s * 0.05, -0.085, 0); l.rotation.z = s * 0.4; g.add(l); } return g; }
function bars(w, h, step = 0.13, col = 0x3A3E46) { const g = new THREE.Group(), m = toon(col); for (let x = 0; x <= w + 1e-6; x += step) { const b = cyl(0.014, 0.014, h, m, 8, 0.004); b.position.set(x, h / 2, 0); g.add(b); } for (const y of [0.05, h * 0.5, h - 0.04]) g.add(box(w + 0.03, 0.04, 0.035, m, w / 2, y, 0, 0.004)); return g; }
function sign(txt, w, h, bg, fg, font, o = {}) { return plane(w, h, new THREE.MeshToonMaterial({ map: label(txt, Math.round(w * 600), Math.round(h * 600), bg, fg, font, o), gradientMap: toon(0).gradientMap })); }
function fly() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), toon(0x16161C)); b.scale.set(1, 0.85, 1.4); g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), toon(0x16161C)); h.position.z = 0.024; g.add(h); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), BM(0xC02020)); e.position.set(s * 0.007, 0.004, 0.03); g.add(e); const w = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: 0xDDEEFF, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false })); w.scale.set(0.6, 1.2, 1); w.position.set(s * 0.02, 0.016, -0.004); w.rotation.set(-PI / 2 + 0.4, 0, s * 0.5); g.add(w); } return g; }
function rollGear(r = 0.09) { const g = new THREE.Group(); const m = gearMesh(r, 10, 0.03); g.add(m); const gl = glowSprite(0xFFB020, r * 5); gl.material.opacity = 0.35; g.add(gl); g.m = m; g.r = r;
  g.at = (pos, head, dist) => { g.position.copy(pos).add(V(0, r * 1.02, 0)); g.rotation.set(0, head, 0); m.rotation.set(0, 0, -dist / r); }; return g; }
const lantern = () => { const g = new THREE.Group(); g.add(box(0.1, 0.16, 0.1, toon(0x2A2A30), 0, 0, 0, 0.004)); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.105), BM(0xFFD070)); g.add(gl); const s = glowSprite(0xFFB040, 0.9); g.add(s); return g; };
// ================= ЗАЛ СУДА =================
function buildCourt() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x2A1608);
  sc.add(box(7, 0.1, 6, toon(0xffffff, woodT('#9A6236', [5, 4])), 0, -0.05, -0.2, 0));
  const upper = toon(0xE6D2A6), wains = toon(0xffffff, woodT('#7A4424', [4, 1]));
  for (const [w, d, x, z, ry] of [[7, 0.1, 0, -2.85, 0], [6, 0.1, -3.05, -0.2, 1], [3.8, 0.1, 3.05, 0.9, 1], [1.1, 0.1, 3.05, -2.65, 1]]) { const W = ry ? d : w, D = ry ? w : d; sc.add(box(W, 3.0, D, upper, x, 1.5, z, 0)); sc.add(box(ry ? 0.04 : W, 1.1, ry ? D : 0.04, wains, x + (ry ? -Math.sign(x) * 0.05 : 0), 0.55, z + (ry ? 0 : 0.05), 0.006)); }
  // кафедра судьи
  const bench = new THREE.Group(); bench.add(box(2.4, 1.15, 0.6, toon(0xffffff, woodT('#6A3818', [2, 1])), 0, 0.575, 0, 0.012)); bench.add(box(2.55, 0.06, 0.72, toon(0x4A2410), 0, 1.17, 0, 0.01)); bench.position.set(0, 0, -1.95); sc.add(bench);
  const np = box(0.62, 0.14, 0.03, toon(0xffffff, label('СУДЬЯ В. ПЕЛЛ', 420, 96, '#D8A830', '#2A1608', '900 44px sans-serif')), 0, 0.98, -1.63, 0.006); sc.add(np);
  const paper = plane(0.22, 0.28, new THREE.MeshToonMaterial({ map: canvasTex(220, 280, (x) => { x.fillStyle = '#FAF6EA'; x.fillRect(0, 0, 220, 280); x.fillStyle = INK; x.font = '900 26px sans-serif'; x.textAlign = 'center'; x.fillText('ПРИГОВОР', 110, 40); x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 4; i++) x.fillRect(24, 64 + i * 22, 172, 6); x.fillStyle = '#D8232A'; x.font = '900 60px sans-serif'; x.fillText('+5 ЛЕТ', 110, 220); }), gradientMap: toon(0).gradientMap }));
  paper.rotation.x = -PI / 2; paper.rotation.z = 0.15; paper.position.set(0.45, 1.205, -1.85); sc.add(paper);
  const chairB = box(0.7, 1.3, 0.12, toon(0x8A1A1A), 0, 1.25, -2.6, 0.012); sc.add(chairB);
  // часы, печать, таблички
  const clock = clockMesh(0.36); clock.position.set(0, 2.32, -2.78); sc.add(clock);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshToonMaterial({ gradientMap: toon(0).gradientMap, map: canvasTex(256, 256, (x) => { x.fillStyle = '#D8A830'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.fillStyle = '#7A4A1A'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill(); x.strokeStyle = '#F4D880'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 70); x.lineTo(128, 170); x.moveTo(78, 92); x.lineTo(178, 92); x.moveTo(98, 190); x.lineTo(158, 190); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 50, 92); x.lineTo(128 + s * 66, 140); x.lineTo(128 + s * 34, 140); x.closePath(); x.stroke(); x.beginPath(); x.arc(128 + s * 50, 140, 18, 0, PI); x.stroke(); } x.fillStyle = '#F4D880'; x.font = '900 24px sans-serif'; x.textAlign = 'center'; x.fillText('ОСН. 1891', 128, 232); }) }));
  seal.position.set(-1.45, 2.2, -2.79); sc.add(seal);
  const noLaugh = sign('НЕ СМЕЯТЬСЯ', 0.9, 0.24, '#F4EEDC', '#16110d', '900 66px sans-serif', { border: '#16110d' }); noLaugh.position.set(1.45, 2.25, -2.79); sc.add(noLaugh);
  const rules = sign('ПРАВИЛА\nСУДА', 0.5, 0.55, '#F4EEDC', '#16110d', '900 70px sans-serif', { border: '#6A3818', lh: 86 }); rules.position.set(-2.99, 1.75, -1.2); rules.rotation.y = PI / 2; sc.add(rules);
  // скамья подсудимого
  const dock = new THREE.Group(); const dm = toon(0xffffff, woodT('#7A4424', [1, 1])); dock.add(box(1.0, 0.5, 0.06, dm, 0, 0.25, 0.42, 0.008)); dock.add(box(0.06, 0.5, 0.9, dm, -0.5, 0.25, 0, 0.008)); dock.add(box(0.06, 0.5, 0.9, dm, 0.5, 0.25, 0, 0.008)); dock.add(box(1.06, 0.04, 0.08, toon(0xD8A830), 0, 0.52, 0.42, 0.004)); dock.position.set(1.35, 0, -0.55); dock.rotation.y = -0.5; sc.add(dock);
  // скамьи для публики
  for (const z of [0.95, 1.7]) { const b = new THREE.Group(); b.add(box(3.2, 0.06, 0.4, toon(0x6A3818), 0, 0.42, 0, 0.01)); b.add(box(3.2, 0.5, 0.06, toon(0x6A3818), 0, 0.72, -0.2, 0.01)); for (const x of [-1.5, 1.5]) b.add(box(0.06, 0.42, 0.36, toon(0x4A2410), x, 0.21, 0, 0.006)); b.position.set(-0.4, 0, z); sc.add(b); }
  // решётчатая дверь камеры ожидания (справа)
  sc.add(box(0.1, 1.0, 1.1, upper, 3.05, 2.5, -1.55, 0));
  const cellBack = box(1.4, 2.0, 1.2, toon(0x2A3038), 3.75, 1.0, -1.55, 0); sc.add(cellBack); sc.add(box(0.12, 2.0, 0.08, toon(0x4A4E58), 3.0, 1.0, -2.1, 0.006)); sc.add(box(0.12, 2.0, 0.08, toon(0x4A4E58), 3.0, 1.0, -1.0, 0.006)); sc.add(box(0.12, 0.1, 1.2, toon(0x4A4E58), 3.0, 2.0, -1.55, 0.006));
  const cdoor = new THREE.Group(); cdoor.position.set(3.0, 0, -2.08); const cb = bars(1.04, 1.95, 0.13); cb.rotation.y = -PI / 2; cdoor.add(cb); sc.add(cdoor);
  const cellLight = new THREE.PointLight(0xFFC040, 0, 2.5, 1.5); cellLight.position.set(2.7, 0.3, -1.55); sc.add(cellLight);
  // механизм часов (вид «изнутри», за стеной)
  const mech = new THREE.Group(); mech.add(box(1.6, 1.6, 0.04, toon(0x6A4A1E), 0, 0, 0, 0.01)); const mg = [[-0.35, 0.3, 0.22, 14], [0.25, 0.32, 0.16, 11], [0.36, -0.12, 0.13, 9], [-0.3, -0.35, 0.18, 12]]; mech.gears = [];
  for (const [x, y, r, n] of mg) { const g = gearMesh(r, n, 0.03, 0x9A7428); g.position.set(x, y, 0.05); mech.add(g); mech.gears.push(g); }
  const slot = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.145, 40), BM(0xFFC040)); slot.position.set(0.02, -0.02, 0.025); mech.add(slot); const axle = cyl(0.02, 0.02, 0.12, toon(0x3A3A40), 10, 0.004); axle.rotation.x = PI / 2; axle.position.set(0.02, -0.02, 0.07); mech.add(axle); mech.slot = slot;
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; const dd = new THREE.Mesh(new THREE.CircleGeometry(0.008, 6), BM(0xFFE080)); dd.position.set(0.02 + Math.cos(a) * 0.17, -0.02 + Math.sin(a) * 0.17, 0.026); mech.add(dd); }
  mech.position.set(0, 2.3, -4.3); sc.add(mech); const mechL = new THREE.PointLight(0xFFD080, 1.6, 3, 1.6); mechL.position.set(0.5, 2.8, -3.3); sc.add(mechL);
  const fl = fly(); sc.add(fl);
  const gear = rollGear(0.085); sc.add(gear);
  const leva = char3d('LEVA'), judge = char3d('JUDGE'), guard = char3d('GUARD'), old = char3d('OLD'), sp1 = char3d('INMATE2'), sp2 = char3d('GUARD2'), sp3 = char3d('INMATE');
  sc.add(leva.g, judge.g, guard.g, old.g, sp1.g, sp2.g, sp3.g);
  const hemi = new THREE.HemisphereLight(0xFFE8C0, 0x5A3418, 1.5); sc.add(hemi); sunLight(sc, 0xFFD89A, 2.0, V(2.5, 4.5, 3), V(0, 0.6, -1), 4); const warm = new THREE.PointLight(0xFFB060, 2.4, 5, 1.4); warm.position.set(-1.5, 2.4, -0.5); sc.add(warm);
  const set = { sc, leva, judge, guard, old, sp: [sp1, sp2, sp3], cdoor, clock, mech, fl, gear, paper, cellLight,
    reset() { for (const c of [leva, judge, guard, old, sp1, sp2, sp3]) { c.g.visible = false; c.g.rotation.set(0, 0, 0); c.g.position.y = 0; c.yaw = undefined; c.noYaw = false; c.set({}); } cdoor.rotation.y = 0; gear.visible = false; fl.visible = false; fl.scale.setScalar(1); clock.setTime(12, 59, 12); cellLight.intensity = 0;
      // массовка на скамьях
      [[sp1, -1.3, 0.95], [sp2, -0.2, 0.95], [sp3, 0.6, 1.7]].forEach(([c, x, z]) => { c.g.visible = true; c.g.position.set(x, 0.02, z); c.g.rotation.y = PI; c.yaw = 0; c.set({ sit: 1, armL: [0.25, 0.35, 0.95], armR: [0.25, 0.35, 0.95] }); }); },
    std(P = {}) { // стандартная расстановка: судья за кафедрой, Лёва на скамье подсудимого, охранник рядом
      judge.g.visible = true; judge.g.position.set(0, 0.82, -2.3); judge.yaw = 0; judge.set({ sit: 1, prop: 'gavel', armR: [0.25, 0.9, 2.8], face: { eyes: 'big', mouth: 'flat', brows: 'angry' }, ...(P.judge || {}) });
      leva.g.visible = true; leva.g.position.set(1.35, 0, -0.55); leva.g.rotation.y = PI - 0.5 + 0.35; leva.yaw = 0; leva.set({ face: { eyes: 'big' }, ...(P.leva || {}) });
      guard.g.visible = true; guard.g.position.set(2.05, 0, -0.75); guard.g.rotation.y = -1.2; guard.yaw = 0; guard.set({ face: { eyes: 'closed', mouth: 'o', brows: 'up' }, armL: [0.2, 2.0, 2.2], tilt: 0.15, nod: -0.12, ...(P.guard || {}) }); } };
  return set;
}
// ================= ТЮРЬМА: коридор, столовая, комната охраны, камера Лёвы =================
function buildPrison() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x182018);
  sc.add(box(24, 0.1, 6, toon(0xffffff, floorTiles('#B8B4A4', '#A8A494', [14, 4], 'rgba(60,60,40,0.4)')), 2, -0.05, -1.0, 0));
  const tile = toon(0xffffff, greenTiles([6, 1])), cream = toon(0xEDE4C8);
  // южная стена (z=1.5) и северная (z=-3.6, за камерами)
  sc.add(box(24, 1.0, 0.1, tile, 2, 0.5, 1.55, 0)); sc.add(box(24, 1.8, 0.1, cream, 2, 1.9, 1.55, 0));
  sc.add(box(24, 1.0, 0.1, tile, 2, 0.5, -3.6, 0)); sc.add(box(24, 1.8, 0.1, cream, 2, 1.9, -3.6, 0));
  sc.add(box(24, 0.08, 6, toon(0xD8D0B8), 2, 2.85, -1.0, 0));
  // камеры x∈[-2,6], решётки по z=-1.5, перегородки
  for (const x of [-2, 0, 2, 4, 6]) { sc.add(box(0.12, 2.8, 2.1, cream, x, 1.4, -2.55, 0)); sc.add(box(0.13, 1.0, 2.1, tile, x, 0.5, -2.55, 0)); }
  for (const x0 of [-2, 2, 4]) { const b = bars(2, 2.3); b.position.set(x0, 0, -1.5); sc.add(b); }
  { const b = bars(1.0, 2.3); b.position.set(1.0, 0, -1.5); sc.add(b); } const levDoor = new THREE.Group(); levDoor.position.set(0, 0, -1.5); const ldb = bars(1.0, 2.3); levDoor.add(ldb); levDoor.rotation.y = 1.2; sc.add(levDoor);
  for (const x0 of [-2, 2, 4]) { const bed = box(0.8, 0.35, 1.6, toon(0x6A7A8A), x0 + 0.5, 0.175, -2.7, 0.01); sc.add(bed); }
  // камера Лёвы x∈[0,2]: кровать, унитаз, отметки, табличка, дыра
  sc.add(box(0.75, 0.35, 1.7, toon(0x7A8A9A), 0.45, 0.175, -2.65, 0.01)); sc.add(box(0.7, 0.08, 0.4, toon(0xF4F4F0), 0.45, 0.39, -3.25, 0.006));
  const toilet = new THREE.Group(); { const w = toon(0xF4F6F8); const bowl = cyl(0.17, 0.12, 0.35, w, 18, 0.008); bowl.position.y = 0.175; toilet.add(bowl); const tank = box(0.36, 0.42, 0.16, w, 0, 0.55, -0.18, 0.008); toilet.add(tank); const seat = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 20), toon(0xDADDE2)); seat.rotation.x = PI / 2; seat.position.y = 0.36; toilet.add(seat); const water = new THREE.Mesh(new THREE.CircleGeometry(0.11, 18), toon(0x8AC8E8)); water.rotation.x = -PI / 2; water.position.y = 0.33; toilet.add(water); }
  toilet.position.set(1.55, 0, -3.25); sc.add(toilet);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), BM(0x050302)); hole.scale.set(1, 0.75, 1); hole.position.set(1.15, 0.2, -3.545); sc.add(hole); const holeRim = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 24), toon(0x6A5A3A)); holeRim.scale.set(1, 0.75, 1); holeRim.position.set(1.15, 0.2, -3.546); sc.add(holeRim);
  const tally = plane(0.7, 0.4, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(280, 160, (x) => { x.clearRect(0, 0, 280, 160); x.strokeStyle = 'rgba(40,30,20,0.85)'; x.lineWidth = 4; x.lineCap = 'round'; for (let g = 0; g < 4; g++) for (let r = 0; r < 2; r++) { const ox = 14 + g * 66, oy = 14 + r * 74; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(ox + i * 12, oy); x.lineTo(ox + i * 12 + 2, oy + 54); x.stroke(); } x.beginPath(); x.moveTo(ox - 6, oy + 40); x.lineTo(ox + 46, oy + 12); x.stroke(); } }) }));
  tally.position.set(0.075, 1.5, -2.6); tally.rotation.y = PI / 2; sc.add(tally);
  const home = sign('ДОМ, МИЛЫЙ ДОМ', 0.8, 0.2, '#F4EEDC', '#2A6A3A', '900 60px sans-serif', { border: '#6A3818' }); home.position.set(1.0, 1.9, -3.54); sc.add(home);
  // часы на южной стене коридора
  const clocks = []; for (const x of [-1.0, 3.0, 7.0, -5.0]) { const c = clockMesh(0.22); c.position.set(x, 2.15, 1.49); c.rotation.y = PI; sc.add(c); clocks.push(c); }
  for (let x = -7; x <= 11; x += 3) { const l = new THREE.Group(); l.add(cyl(0.005, 0.005, 0.35, toon(0x16110d), 4, 0)); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 16, 1, true), toon(0x2A4A2A, null, { side: THREE.DoubleSide })); sh.position.y = -0.2; l.add(sh); const gl = glowSprite(0xFFE6A0, 0.9); gl.position.y = -0.27; l.add(gl); l.position.set(x, 2.62, 0.0); sc.add(l); }
  // столовая x∈[7,11]: стойка, меню, котёл, брызги супа
  sc.add(box(5, 2.8, 0.1, cream, 9, 1.4, -1.5, 0)); sc.add(box(5, 1.0, 0.12, tile, 9, 0.5, -1.48, 0)); sc.add(box(0.1, 2.8, 2.1, cream, 6.0, 1.4, -2.55, 0));
  const menu = box(1.3, 0.85, 0.05, toon(0xffffff, canvasTex(390, 255, (x, w, h) => { x.fillStyle = '#6A3818'; x.fillRect(0, 0, w, h); x.fillStyle = '#2A4A34'; x.fillRect(12, 12, w - 24, h - 24); x.fillStyle = '#F4F0E0'; x.font = '900 30px sans-serif'; x.textAlign = 'center'; x.fillText('МЕНЮ', w / 2, 50); x.font = '700 32px sans-serif'; x.textAlign = 'left'; ['ПН — КАША', 'ВТ — КАША', 'СР — КАША?'].forEach((s, i) => x.fillText(s, 60, 104 + i * 46)); })), 8.6, 1.85, -1.42, 0.01); sc.add(menu);
  sc.add(box(3.2, 0.8, 0.6, toon(0x8A9098), 8.8, 0.4, -0.95, 0.01)); sc.add(box(3.3, 0.05, 0.7, toon(0xC8CED8), 8.8, 0.82, -0.95, 0.008));
  const pot = cyl(0.25, 0.22, 0.35, toon(0x9AA0AA), 20, 0.01); pot.position.set(9.4, 1.02, -1.0); sc.add(pot); const soupTop = new THREE.Mesh(new THREE.CircleGeometry(0.23, 20), toon(0xD8B868)); soupTop.rotation.x = -PI / 2; soupTop.position.set(9.4, 1.18, -1.0); sc.add(soupTop);
  const splash = new THREE.Group(); { const sm = toon(0xD8B868); for (let i = 0; i < 14; i++) { const r = 0.02 + ((i * 7) % 5) * 0.008; const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), sm); const a = i / 14 * PI * 2; b.position.set(Math.cos(a) * (0.05 + (i % 3) * 0.05), 0.05 + Math.sin(i * 2.3) * 0.08 + (i % 4) * 0.03, Math.sin(a) * 0.05); b.scale.y = 1.4; outline(b, 0.004); splash.add(b); } const big = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), sm); big.scale.set(1.3, 0.8, 1); outline(big, 0.005); splash.add(big); }
  splash.position.set(8.7, 1.05, -0.55); sc.add(splash);
  const tray = box(0.35, 0.02, 0.25, toon(0xA8B0B8), 8.55, 0.9, -0.42, 0.005); sc.add(tray); const ladle = new THREE.Group(); { const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, PI * 2, PI / 2, PI / 2), toon(0xC8CED8, null, { side: THREE.DoubleSide })); ladle.add(c); const h = cyl(0.008, 0.008, 0.45, toon(0xC8CED8), 6, 0); h.position.set(0.12, 0.2, 0); h.rotation.z = -0.5; ladle.add(h); } ladle.position.set(8.85, 1.08, -0.7); ladle.rotation.z = 0.9; sc.add(ladle);
  // комната охраны x∈[-8,-3]
  sc.add(box(0.1, 2.8, 5, cream, -2.9, 1.4, -1.0, 0)); sc.children[sc.children.length - 1].visible = false; // (стена-разделитель для дальних планов не нужна)
  const gdesk = new THREE.Group(); gdesk.add(box(1.4, 0.05, 0.7, toon(0x7A5A3A), 0, 0.62, 0, 0.01)); gdesk.add(box(1.3, 0.6, 0.6, toon(0x5A6A58), 0, 0.3, 0, 0.01)); gdesk.position.set(-5.5, 0, -0.9); sc.add(gdesk);
  const alarm = alarmClock(); alarm.position.set(-5.15, 0.74, -0.75); alarm.rotation.y = 0.25; sc.add(alarm);
  const mug = cyl(0.04, 0.035, 0.09, toon(0xD8232A), 12, 0.005); mug.position.set(-5.85, 0.69, -0.75); sc.add(mug); const steam = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.025 + i * 0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); s.position.set(Math.sin(i * 2) * 0.02, 0.08 + i * 0.05, 0); steam.add(s); } steam.position.copy(mug.position); sc.add(steam);
  const filing = box(0.5, 1.1, 0.45, toon(0x5A6A78), -7.0, 0.55, -1.2, 0.01); sc.add(filing);
  const levCellClock = clocks[0];
  const leva = char3d('LEVA'), g1 = char3d('GUARD'), g2 = char3d('GUARD2'), cook = char3d('INMATE2'), eater = char3d('INMATE'), nb = char3d('INMATE');
  sc.add(leva.g, g1.g, g2.g, cook.g, eater.g, nb.g);
  const gear = rollGear(0.085); sc.add(gear);
  sc.add(new THREE.HemisphereLight(0xF4FFE8, 0x3A4A3A, 1.45)); sunLight(sc, 0xFFF0D0, 1.6, V(3, 6, 4), V(2, 0, -1), 9);
  const set = { sc, leva, g1, g2, cook, eater, nb, gear, clocks, alarm, splash, steam, levDoor, hole,
    reset() { for (const c of [leva, g1, g2, cook, eater, nb]) { c.g.visible = false; c.g.rotation.set(0, 0, 0); c.yaw = undefined; c.set({}); } gear.visible = false; clocks.forEach(c => c.setTime(12, 59, 12)); alarm.setTime(12, 59, 12); splash.visible = true; steam.visible = true;
      // застывшие персонажи
      g1.g.visible = true; g1.g.position.set(-6.0, 0, -1.45); g1.yaw = 0; g1.set({ sit: 1, face: { eyes: 'closed', mouth: 'o' }, armL: [0.25, 0.35, 0.95], armR: [0.5, 2.3, 0.9], nod: -0.15, tilt: 0.2 });
      g2.g.visible = true; g2.g.position.set(-4.95, 0, -1.45); g2.yaw = -0.3; g2.set({ sit: 1, face: { eyes: 'big', mouth: 'flat', px: 1 }, armL: [0.25, 0.35, 0.95], armR: [0.25, 0.4, 1.3] });
      cook.g.visible = true; cook.g.position.set(9.2, 0, -1.35); cook.yaw = -0.3; cook.set({ face: { eyes: 'bigwide', mouth: 'o' }, armR: [1.2, 0.6, 1.0], armL: [0.3, 0.3, 0.5] });
      eater.g.visible = true; eater.g.position.set(8.5, 0, -0.1); eater.g.rotation.y = PI; eater.yaw = 0; eater.set({ face: { eyes: 'bigwide', mouth: 'o' }, armL: [0.3, 0.2, 1.3], armR: [0.3, 0.2, 1.3], lean: -0.1 });
      nb.g.visible = true; nb.g.position.set(3.0, 0, -2.6); nb.yaw = 0; nb.set({ sit: 1, face: { eyes: 'closed', mouth: 'flat' } }); } };
  return set;
}
// ================= ТОННЕЛЬ =================
function buildTunnel() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0C0804); sc.fog = new THREE.Fog(0x0C0804, 4, 13);
  const dirt = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#6A4424'; x.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { x.fillStyle = Math.sin(i * 7.7) > 0 ? 'rgba(40,24,10,0.35)' : 'rgba(150,100,60,0.25)'; const r = 2 + (i * 13) % 9; x.beginPath(); x.ellipse((i * 97) % 256, (i * 61) % 256, r, r * 0.7, 0, 0, 7); x.fill(); } }, { rep: [6, 8] });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 16, 24, 1, true), toon(0xffffff, dirt, { side: THREE.BackSide })); tube.rotation.x = PI / 2; tube.position.set(0, 0.6, -6); sc.add(tube);
  sc.add(box(1.5, 0.05, 16, toon(0xffffff, planks('#5A3A1C', [1, 8])), 0, -0.2, -6, 0)); // настил
  for (let z = 1; z > -14; z -= 1.6) { const fm = toon(0x7A5028); sc.add(box(0.1, 1.3, 0.1, fm, -0.62, 0.45, z, 0.008)); sc.add(box(0.1, 1.3, 0.1, fm, 0.62, 0.45, z, 0.008)); sc.add(box(1.34, 0.1, 0.12, fm, 0, 1.12, z, 0.008)); const l = lantern(); l.position.set(0.5, 0.95, z - 0.2); sc.add(l); const pl = new THREE.PointLight(0xFFA040, 1.6, 2.6, 1.6); pl.position.set(0.4, 0.9, z - 0.25); sc.add(pl); }
  const post = new THREE.Group(); post.add(cyl(0.025, 0.025, 0.9, toon(0x5A3A1C), 6, 0.005).translateY(0.25)); const sg = sign('СВОБОДА →', 0.5, 0.16, '#E8D8A8', '#8A1A1A', '900 58px sans-serif', { border: '#5A3A1C' }); sg.position.y = 0.62; sg.position.z = 0.03; post.add(sg); post.position.set(-0.45, -0.2, -3.0); post.rotation.y = 0.5; post.rotation.z = 0.12; sc.add(post);
  const glowEnd = glowSprite(0xFFE080, 2.2); glowEnd.position.set(0, 0.5, -13.5); sc.add(glowEnd);
  const leva = char3d('LEVA'); sc.add(leva.g); const gear = rollGear(0.085); sc.add(gear);
  sc.add(new THREE.HemisphereLight(0xFFC890, 0x201008, 0.6));
  return { sc, leva, gear, reset() { leva.g.visible = false; leva.yaw = undefined; leva.g.rotation.set(0, 0, 0); leva.set({}); gear.visible = false; } };
}
// ================= ХРАНИЛИЩЕ БАНКА =================
function buildVault() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0E1A14);
  const chk = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#1F6A4A' : '#E8E4D4'; x.fillRect(i * 64, j * 64, 64, 64); } }, { rep: [4, 4] });
  sc.add(box(7, 0.1, 7, toon(0xffffff, chk), 0, -0.05, -0.5, 0));
  const wall = toon(0x5A7A6A), wall2 = toon(0x4A6A5A); sc.add(box(7, 3.2, 0.1, wall, 0, 1.6, -3.0, 0)); sc.add(box(0.1, 3.2, 7, wall2, -3.0, 1.6, -0.5, 0)); sc.add(box(0.1, 3.2, 7, wall2, 3.0, 1.6, -0.5, 0));
  for (const x of [-2.3, 2.3]) { const c = cyl(0.2, 0.22, 3.0, toon(0xE8E0C8), 20, 0.01); c.position.set(x, 1.5, -2.6); sc.add(c); sc.add(box(0.55, 0.15, 0.55, toon(0xD8D0B8), x, 0.075, -2.6, 0.008)); sc.add(box(0.55, 0.15, 0.55, toon(0xD8D0B8), x, 2.95, -2.6, 0.008)); }
  // круглая дверь хранилища (открыта, слева)
  const vd = new THREE.Group(); const disk = cyl(1.0, 1.0, 0.3, toon(0xA8AEB8), 40, 0.012); disk.rotation.x = PI / 2; vd.add(disk); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; const b = cyl(0.06, 0.06, 0.34, toon(0x7A808A), 10, 0.005); b.rotation.x = PI / 2; b.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0); vd.add(b); }
  const wheel = new THREE.Group(); const wr = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 28), toon(0xD8B040)); wheel.add(wr); for (let i = 0; i < 3; i++) { const s = box(0.64, 0.04, 0.04, toon(0xD8B040), 0, 0, 0, 0.004); s.rotation.z = i / 3 * PI; wheel.add(s); } wheel.position.z = 0.2; vd.add(wheel); vd.position.set(-2.85, 1.1, -1.4); vd.rotation.y = PI / 2 - 0.25; sc.add(vd);
  // полки с золотом
  const goldM = toon(0xB87A08); const shelves = new THREE.Group();
  const shelf = (x, z, ry) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { g.add(box(1.6, 0.05, 0.5, toon(0x6A4A2A), 0, 0.35 + i * 0.55, 0, 0.008)); for (let k = 0; k < 6; k++) for (let l = 0; l < 2; l++) { const b = box(0.2, 0.08, 0.1, goldM, -0.62 + k * 0.25, 0.42 + i * 0.55 + l * 0.08, -0.08 + (l % 2) * 0.06 + (k % 2) * 0.05, 0.004); b.scale.x = l ? 0.85 : 1; g.add(b); } } for (const s of [-0.8, 0.8]) g.add(box(0.05, 2.2, 0.5, toon(0x4A2A14), s, 1.1, 0, 0.006)); g.position.set(x, 0, z); g.rotation.y = ry; shelves.add(g); return g; };
  shelf(-0.6, -2.65, 0); const midShelf = shelf(1.2, -2.65, 0); shelf(2.7, -0.9, -PI / 2);
  sc.add(shelves);
  const safeSign = sign('НАШЕ ХРАНИЛИЩЕ\n100% НАДЁЖНО', 0.9, 0.4, '#F4EEDC', '#1A3A2A', '900 64px sans-serif', { border: '#D8B040', lh: 86 }); safeSign.position.set(0.35, 2.55, -2.94); sc.add(safeSign);
  const bell = new THREE.Group(); { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12, 0, PI * 2, 0, PI / 2), toon(0xD8232A)); d.rotation.x = PI / 2; outline(d, 0.008); bell.add(d); const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), toon(0x3A3A40)); k.position.z = 0.1; bell.add(k); } bell.position.set(-1.7, 2.3, -2.94); sc.add(bell); const bellGlow = glowSprite(0xFF2020, 1.2); bellGlow.position.set(-1.7, 2.3, -2.7); sc.add(bellGlow);
  const vclock = clockMesh(0.22); vclock.position.set(-0.6, 2.62, -2.94); sc.add(vclock);
  // шестерёнка на средней полке (вращается)
  const gear = gearMesh(0.11, 12, 0.03); gear.position.set(1.2, 0.35 + 0.15, -2.36); sc.add(gear); const gGlow = glowSprite(0xFFB020, 0.7); gGlow.material.opacity = 0.45; gGlow.position.copy(gear.position).add(V(0, 0, 0.05)); sc.add(gGlow);
  const leva = char3d('LEVA'), man = char3d('MANAGER'), bg = char3d('BGUARD'); sc.add(leva.g, man.g, bg.g);
  const hemi = new THREE.HemisphereLight(0xE8FFF0, 0x1A3A2A, 1.4); sc.add(hemi); sunLight(sc, 0xFFF0D0, 1.7, V(1.5, 5, 3), V(0, 0.8, -1.5), 4); const gl = new THREE.PointLight(0xFFC040, 1.2, 2, 1.6); gl.position.set(1.2, 0.9, -2.0); sc.add(gl);
  const set = { sc, leva, man, bg, gear, gGlow, vclock, bellGlow, vd, wheel,
    reset() { for (const c of [leva, man, bg]) { c.g.visible = false; c.g.rotation.set(0, 0, 0); c.yaw = undefined; c.set({}); } vclock.setTime(12, 59, 12); bellGlow.visible = false; gear.visible = true; gGlow.visible = true;
      man.g.visible = true; man.g.position.set(-0.75, 0, -0.9); man.g.rotation.y = 0.5; man.yaw = 0; man.set({ walk: 0.9, face: { eyes: 'big', mouth: 'o', sweat: 1 }, armR: [0.6, 1.4, 1.2], armL: [0.3, 0.2, -0.4] });
      bg.g.visible = true; bg.g.position.set(-1.8, 0, -1.9); bg.g.rotation.y = 0.6; bg.yaw = 0; bg.set({ face: { eyes: 'closed', mouth: 'flat' }, behind: 1, nod: -0.1 }); } };
  return set;
}
const SETS = { court: buildCourt(), prison: buildPrison(), tunnel: buildTunnel(), vault: buildVault(), black: { sc: new THREE.Scene() } };
SETS.black.sc.background = new THREE.Color(0);
const C = SETS.court, P = SETS.prison, TU = SETS.tunnel, VA = SETS.vault;
// ================= ПЛАНЫ =================
const SHOT = []; const sh = (a, b, f) => SHOT.push({ a, b, f });
const TK = T => clamp(Math.abs(Math.sin(T * 15)) * 1.1);
const talkAmt = (T, a, b) => (T > a && T < b) ? TK(T) : 0;
const STOP = 0.45, RESTART = 40.62, STOP2 = 56.3;
const frozen = T => (T >= STOP && T < RESTART) || T >= STOP2;
const secAt = T => T < STOP ? 9 + T * 7 : (T < RESTART ? 12 : 12 + (T - RESTART));
const WALK = (c, T, sp = 7, P2 = {}) => c.set({ walk: T * sp, bob: Math.abs(Math.sin(T * sp)) * 6, ...P2 });
// камера относительно головы персонажа: dist вперёд (по взгляду тела), ang — уход вбок, dy — высота
function front(c, dist, dy = 0, ang = 0, ldy = 0) { if (c.yaw != null) c.m.rotation.y = c.yaw; c.g.updateMatrixWorld(true); const hp = c.headG.getWorldPosition(V(0, 0, 0)); const q = c.m.getWorldQuaternion(new THREE.Quaternion()); const f = V(Math.sin(ang), 0, Math.cos(ang)).applyQuaternion(q); return [hp.clone().add(f.multiplyScalar(dist)).add(V(0, dy, 0)), hp.clone().add(V(0, ldy, 0))]; }
const faceTo = (c, x, z) => { const p = c.g.position; c.g.rotation.y = Math.atan2(x - p.x, z - p.z); c.yaw = 0; };
const wp = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(V(0, 0, 0)); };
// --- 0–1: ХУК — часы в зале суда, секундная стрелка дёргается и застывает ---
sh(0, 0.95, (t, d, T) => { C.reset(); C.std(); const s = T < STOP ? 6 + T / STOP * 6 : 12; C.clock.sh.rotation.z = -Math.floor(s) / 60 * PI * 2 - (T < STOP ? 0 : Math.sin(clamp((T - STOP) / 0.25) * PI * 3) * 0.04 * (1 - clamp((T - STOP) / 0.3))); C.clock.mh.rotation.z = -59 / 60 * PI * 2; C.clock.hh.rotation.z = -(12 + 59 / 60) / 12 * PI * 2;
  const k = eo(t / d); look(V(lerp(0.35, 0.25, k), 1.65, lerp(0.9, 0.5, k)), V(0, 1.85, -2.5), 50, lerp(0.04, 0, k)); return { set: 'court', hook: 1, punch: T > STOP && T < STOP + 0.15 ? 1 : 1 - clamp(t / 0.25), shake: T > STOP && T < STOP + 0.2 ? 0.6 : 0 }; });
// судья с поднятым молотком — застыл
sh(0.95, 2.05, (t, d, T) => { C.reset(); C.std(); const k = ease(t / d); look(lerpV(V(0.9, 1.45, 0.4), V(0.75, 1.45, 0.15), k), V(0.1, 1.45, -2.2), 50); return { set: 'court', hook: 1 }; });
// общий план зала: все застыли, муха висит, Лёва оглядывается
sh(2.05, 3.1, (t, d, T) => { C.reset(); C.std({ leva: { turn: Math.sin(t * 3) * 0.5, face: { eyes: 'bigwide', mouth: 'o', px: Math.sin(t * 3) } } }); const k = ease(t / d); look(lerpV(V(-1.7, 2.5, 2.3), V(-1.5, 2.4, 2.0), k), V(0.8, 0.95, -1.2), 52); return { set: 'court', hook: 1 }; });
// «Для всех, кроме него» — Лёва поворачивается к камере
sh(3.1, 4.5, (t, d, T) => { C.reset(); C.std({ leva: { face: { eyes: 'big', mouth: t > 0.7 ? 'flat' : 'o', brows: 'up' }, turn: lerp(-1.0, 0, io(t, 0.1, 0.5)) } }); look(lerpV(V(-0.7, 1.6, -1.25), V(-0.5, 1.55, -1.2), ease(t / d)), V(1.35, 0.75, -0.55), 52); return { set: 'court', punch: 0.5 * (1 - clamp(t / 0.2)) }; });
// N1: «+5 лет» — приговор на кафедре, затем Лёва в скамье
sh(4.5, 5.6, (t, d, T) => { C.reset(); C.std(); look(lerpV(V(1.0, 1.8, -0.6), V(0.9, 1.75, -0.8), ease(t / d)), V(0.25, 1.3, -2.0), 50); return { set: 'court', bloom: 0.35 }; });
sh(5.6, 7.3, (t, d, T) => { C.reset(); C.std({ leva: { face: { eyes: 'big', mouth: 'frown', brows: 'sad', py: 1 } } }); look(lerpV(V(-0.8, 1.75, -1.1), V(-0.6, 1.7, -1.1), ease(t / d)), V(1.35, 0.7, -0.55), 52); return { set: 'court' }; });
// N2: молоток завис в воздухе
sh(7.3, 9.45, (t, d, T) => { C.reset(); C.std(); const gp = wp(C.judge.props.gavel); const k = ease(t / d); look(lerpV(V(1.3, 1.55, -0.3), V(1.1, 1.55, -0.5), k), V(0.1, 1.5, -2.2), 48); return { set: 'court', bloom: 0.35 }; });
// охранник посреди зевка — Лёва машет рукой перед лицом
sh(9.45, 11.85, (t, d, T) => { C.reset(); C.std(); const G = C.guard; G.g.updateMatrixWorld(true); const lp = G.g.localToWorld(V(0.5, 0, 0.45)); C.leva.g.position.set(lp.x, 0, lp.z); faceTo(C.leva, G.g.position.x, G.g.position.z); C.leva.set({ armR: [0.4, 0.3, 1.5 + Math.sin(T * 9) * 0.3], face: { eyes: 'big', mouth: 'smile' } });
  const [p] = front(G, lerp(3.2, 3.0, ease(t / d)), 0.2, -0.45); look(p, G.g.localToWorld(V(0.3, 0.75, 0.25)), 52); return { set: 'court' }; });
// муха в полёте перед носом Лёвы
sh(11.85, 13.35, (t, d, T) => { C.reset(); C.std({ leva: { face: { eyes: 'bigwide', mouth: 'o', px: 0.2, py: 0.6 } } }); const [fp] = front(C.leva, 0.42, -0.04, 0); C.fl.visible = true; C.fl.position.copy(fp); C.fl.rotation.y = 0.8; C.fl.scale.setScalar(2.2);
  look(lerpV(V(-0.2, 1.4, -1.35), V(0.0, 1.35, -1.3), ease(t / d)), fp.clone().lerp(C.leva.headG.getWorldPosition(V(0, 0, 0)), 0.5).add(V(0, -0.25, 0)), 48); return { set: 'court', bloom: 0.4 }; });
// N3: открылась камера ожидания — выкатилась золотая шестерёнка
sh(13.35, 15.0, (t, d, T) => { C.reset(); C.std(); C.cdoor.rotation.y = -eo(t / 0.7) * 1.4; C.cellLight.intensity = 3; const dist = Math.max(0, t - 0.4) * 0.9; C.gear.visible = true; C.gear.at(V(2.85 - dist, 0, -1.55), 0, dist);
  look(V(0.5, 2.3, 0.5), V(2.7, 0.5, -1.5), 56); return { set: 'court', punch: t < 0.1 ? 0.4 : 0 }; });
sh(15.0, 16.95, (t, d, T) => { C.reset(); C.std(); const dist = 1.3 + t * 0.6; C.gear.visible = true; C.gear.at(V(2.85 - dist, 0, -1.55 + t * 0.15), -0.15, dist); const gp = C.gear.position;
  look(V(gp.x - 1.1, 0.9, gp.z + 1.5), V(gp.x + 0.1, 0.45, gp.z - 0.3), 54); return { set: 'court', bloom: 0.45 }; });
// N4: коридор тюрьмы — Лёва идёт за шестерёнкой
sh(16.95, 18.6, (t, d, T) => { P.reset(); const x = lerp(5.0, 2.6, t / d); P.leva.g.visible = true; P.leva.g.position.set(x + 0.9, 0, -0.2); P.leva.g.rotation.y = -PI / 2; P.leva.yaw = 0; WALK(P.leva, T, 7, { face: { eyes: 'big', mouth: 'smile', py: 1 } }); P.gear.visible = true; P.gear.at(V(x, 0, -0.1), PI, (5 - x));
  look(V(x - 1.6, 1.2, 1.1), V(x + 0.4, 0.6, -0.3), 48); return { set: 'prison', bloom: 0.35 }; });
sh(18.6, 20.45, (t, d, T) => { P.reset(); P.leva.g.visible = true; P.leva.g.position.set(2.45, 0, 0.75); P.leva.g.rotation.y = 0.2; P.leva.yaw = 0; P.leva.set({ face: { eyes: 'big', mouth: 'o', py: -1 }, nod: -0.25 }); look(lerpV(V(4.6, 1.25, -1.0), V(4.4, 1.25, -0.8), eo(t / d)), V(3.0, 1.45, 1.0), 56); return { set: 'prison', punch: 0.4 * (1 - clamp(t / 0.2)) }; });
// N5: столовая — суп застыл в воздухе; меню «каша»
sh(20.45, 23.2, (t, d, T) => { P.reset(); P.leva.g.visible = true; P.leva.g.position.set(7.75, 0, -0.05); faceTo(P.leva, 8.7, -0.55); P.leva.set({ face: { eyes: 'big', mouth: 'D' }, armR: [0.5, 0.4, 1.3] });
  const k = ease(t / d); look(lerpV(V(10.4, 1.85, 1.3), V(10.2, 1.8, 1.1), k), V(8.5, 0.9, -0.6), 60); return { set: 'prison' }; });
// комната охраны
sh(23.2, 24.6, (t, d, T) => { P.reset(); const k = ease(t / d); look(lerpV(V(-5.4, 1.65, 1.4), V(-5.4, 1.6, 1.25), k), V(-5.5, 0.8, -1.2), 60); return { set: 'prison' }; });
// «Даже будильник!»
sh(24.6, 25.95, (t, d, T) => { P.reset(); look(lerpV(V(-4.4, 1.25, 0.6), V(-4.5, 1.2, 0.45), ease(t / d)), V(-5.3, 0.8, -0.9), 50); return { set: 'prison', punch: 0.6 * (1 - clamp(t / 0.18)) }; });
// N6: камера Лёвы — шестерёнка ныряет в дыру за унитазом
sh(25.95, 28.35, (t, d, T) => { P.reset(); const k = clamp(t / 1.6); const p0 = V(0.6, 0, -1.8), p1 = V(1.15, 0, -3.45); const pos = lerpV(p0, p1, k); P.gear.visible = t < 1.75; P.gear.at(pos, Math.atan2(-(p1.z - p0.z), p1.x - p0.x), k * 2.0); P.gear.scale.setScalar(k >= 1 ? Math.max(0.01, 1 - (t - 1.6) / 0.15) : 1);
  P.leva.g.visible = true; P.leva.g.position.set(0.55, 0, -1.75); faceTo(P.leva, 1.15, -3.45); P.leva.set({ face: { eyes: t > 1.7 ? 'bigwide' : 'big', mouth: t > 1.7 ? 'o' : 'flat', py: 1 }, nod: 0.15 });
  look(V(0.5, 1.75, -0.5), V(1.0, 0.4, -2.8), 62); return { set: 'prison' }; });
// N7: тоннель — Лёва идёт на нас, шестерёнка катится впереди
sh(28.35, 30.8, (t, d, T) => { TU.reset(); const z = lerp(0.2, -2.6, t / d); TU.leva.g.visible = true; TU.leva.g.position.set(0, -0.18, z); TU.leva.g.rotation.y = PI; TU.leva.yaw = 0; WALK(TU.leva, T, 8, { lean: 0.25, face: { eyes: 'big', mouth: 'smile', py: 1 } }); TU.gear.visible = true; TU.gear.at(V(0.12, -0.18, z - 0.7), PI / 2, -z * 1.0);
  look(V(-0.15, 0.85, z - 2.7), V(0.05, 0.5, z), 60); return { set: 'tunnel', bloom: 0.5, warm: 0.15 }; });
// хранилище городского банка — раскрытие
sh(30.8, 32.15, (t, d, T) => { VA.reset(); VA.leva.g.visible = true; VA.leva.g.position.set(0.3, 0, 1.4); VA.leva.g.rotation.y = PI; VA.leva.yaw = 0; VA.leva.set({ face: { eyes: 'bigwide', mouth: 'o' } }); const k = eo(t / d); look(lerpV(V(0.35, 1.05, 2.4), V(0.3, 1.5, 3.4), k), V(0.2, 1.2, -2.0), lerp(42, 58, k)); return { set: 'vault', bloom: 0.45 }; });
// N8: застыли охрана, управляющий, сигнализация
sh(32.15, 34.0, (t, d, T) => { VA.reset(); const k = ease(t / d); look(lerpV(V(0.6, 1.5, 1.3), V(0.45, 1.45, 1.1), k), V(-0.9, 0.8, -1.3), 56); return { set: 'vault' }; });
sh(34.0, 35.45, (t, d, T) => { VA.reset(); const k = ease(t / d); look(lerpV(V(1.0, 1.75, 0.7), V(0.85, 1.75, 0.45), k), V(-1.4, 1.9, -2.8), 55); return { set: 'vault' }; });
// единственное, что двигается — шестерёнка на полке с золотом
sh(35.45, 38.4, (t, d, T) => { VA.reset(); VA.gear.rotation.z = T * 1.6; const k = ease(t / d); look(lerpV(V(2.1, 1.15, -0.4), V(1.9, 1.05, -0.7), k), V(1.2, 0.6, -2.4), 50); return { set: 'vault', bloom: 0.5 }; });
// N9: Лёва тянет руку
const REACH = (t, T) => { VA.gear.rotation.z = T * 1.6; VA.leva.g.visible = true; VA.leva.g.position.set(1.15, 0, -2.0); VA.leva.g.rotation.y = PI + 0.35; VA.leva.yaw = 0; };
sh(38.4, 40.62, (t, d, T) => { VA.reset(); REACH(t, T); const r = io(t, 0.2, 2.1); VA.leva.set({ face: { eyes: 'big', mouth: 'o', brows: 'up', py: -1 }, armR: [0.1, lerp(0.2, 0.1, r), lerp(0.3, 1.25, r)], nod: 0.25 * r });
  look(lerpV(V(-0.7, 1.25, -0.9), V(-0.55, 1.2, -1.05), ease(t / d)), V(1.0, 0.6, -2.3), 56); return { set: 'vault', bloom: 0.5 }; });
// касание — вспышка, часы пошли
sh(40.62, 41.2, (t, d, T) => { VA.reset(); REACH(t, T); VA.gear.visible = false; VA.gGlow.visible = false; VA.bellGlow.visible = Math.sin(T * 30) > 0; VA.leva.set({ prop: 'gear', gearSpin: T * 3, face: { eyes: 'bigwide', mouth: 'o', brows: 'up' }, armR: [0.1, 0.4, 1.6], nod: 0.2 });
  look(V(-0.55, 1.2, -1.05), V(1.0, 0.6, -2.3), 56); return { set: 'vault', flash: 1 - clamp(t / 0.35), shake: 0.6 }; });
sh(41.2, 41.85, (t, d, T) => { VA.reset(); VA.vclock.setTime(12, 59, 12 + (T - 40.62) * 2); VA.bellGlow.visible = Math.sin(T * 30) > 0; VA.gear.visible = false; VA.gGlow.visible = false; look(V(0.4, 1.7, -0.2), V(-0.5, 2.1, -2.9), 52); return { set: 'vault', red: 0.1 * (Math.sin(T * 30) > 0 ? 1 : 0), punch: 0.4 * (1 - clamp(t / 0.15)) }; });
// N10: управляющий моргнул
sh(41.85, 43.55, (t, d, T) => { VA.reset(); VA.gear.visible = false; VA.gGlow.visible = false; VA.bellGlow.visible = Math.sin(T * 30) > 0; const bl = t > 0.45 && t < 0.62 ? 1 : 0; VA.man.set({ walk: 0.9, face: { eyes: bl ? 'closed' : 'big', mouth: 'o', sweat: 1, px: t > 0.7 ? 1 : 0 }, armR: [0.6, 1.4, 1.2], armL: [0.3, 0.2, -0.4] });
  const [p, g] = front(VA.man, lerp(2.3, 2.0, ease(t / d)), 0.1, 0.3, -0.3); look(p, g, 48); return { set: 'vault', red: 0.12 * (Math.sin(T * 30) > 0 ? 1 : 0) }; });
// Лёва несётся назад по тоннелю
sh(43.55, 45.0, (t, d, T) => { TU.reset(); const z = lerp(-5.5, -1.0, t / d); TU.leva.g.visible = true; TU.leva.g.position.set(0, -0.18, z); TU.leva.g.rotation.y = 0; TU.leva.yaw = 0; WALK(TU.leva, T, 14, { lean: 0.4, prop: 'gear', armR: [0.3, 0.6, 1.2], face: { eyes: 'bigwide', mouth: 'D' } });
  look(V(0.2, 0.75, z + 2.7), V(0, 0.45, z), 60); return { set: 'tunnel', whip: 1 - clamp(t / 0.2), bloom: 0.5 }; });
// влетает в зал суда раньше, чем падает молоток
sh(45.0, 46.4, (t, d, T) => { C.reset(); C.std(); const k = eo(t / 0.7); C.cdoor.rotation.y = -1.4; C.leva.g.position.set(lerp(3.4, 1.35, k), 0, lerp(-1.55, -0.55, k)); C.leva.g.rotation.y = t < 0.7 ? -PI / 2 - 0.4 : PI - 0.15; C.leva.yaw = 0; C.leva.set(t < 0.7 ? { walk: T * 14, lean: 0.35, face: { eyes: 'bigwide', mouth: 'D' } } : { face: { eyes: 'big', mouth: 'smile' }, lean: -0.1 });
  look(V(-0.6, 2.3, 1.6), V(1.9, 0.8, -1.0), 50); return { set: 'court', whip: 1 - clamp(t / 0.2) }; });
sh(46.4, 47.05, (t, d, T) => { C.reset(); const hit = eo(clamp((t - 0.04) / 0.12)); C.std({ judge: { armR: [0.25, lerp(0.9, 0.3, hit), lerp(2.8, 1.25, hit)], face: { eyes: 'squint', mouth: 'flat', brows: 'angry' } } }); look(V(1.1, 1.55, -0.2), V(0.05, 1.35, -2.2), 50); return { set: 'court', shake: t > 0.16 && t < 0.4 ? 1 : 0, punch: t > 0.16 && t < 0.3 ? 1 : 0 }; });
// N11: судья молча показывает часы — стрелки идут назад
sh(47.05, 49.95, (t, d, T) => { C.reset(); C.std({ judge: { prop: 'watch', watchAng: -T * 2.2, armR: [0.2, 0.5, lerp(0.3, 1.45, io(t, 0.3, 0.9))], face: { eyes: 'big', mouth: 'flat', brows: 'calm', px: 0 } } });
  const [p, g] = front(C.judge, lerp(2.7, 2.4, ease(t / d)), 0.0, 0.3, -0.35); look(p, g.add(V(0.1, 0, 0)), 50); return { set: 'court' }; });
sh(49.95, 51.4, (t, d, T) => { C.reset(); C.std({ judge: { prop: 'watch', watchAng: -T * 2.2, armR: [0.2, 0.5, 1.45] } }); C.judge.m.rotation.y = 0; C.judge.g.updateMatrixWorld(true); const W = C.judge.props.watch; const p0 = wp(W); const n = V(0, 0, 1).applyQuaternion(W.getWorldQuaternion(new THREE.Quaternion()));
  look(p0.clone().add(n.multiplyScalar(lerp(0.8, 0.65, ease(t / d)))).add(V(0, 0.15, 0)), p0.clone().add(V(0, 0.15, 0)), 44); return { set: 'court', bloom: 0.4 }; });
// N12: Лёва смотрит на шестерёнку — это деталь от часов; пустое гнездо в механизме
sh(51.4, 53.5, (t, d, T) => { C.reset(); C.std({ leva: { prop: 'gear', armR: [0.2, 1.5, 1.9], gearSpin: 0.3, face: { eyes: 'big', mouth: 'flat', brows: 'focus', py: 1 }, nod: 0.1 } });
  const k = ease(t / d); look(lerpV(V(-0.6, 1.55, -1.3), V(-0.4, 1.5, -1.25), k), V(1.35, 0.8, -0.55), 52); return { set: 'court' }; });
sh(53.5, 56.3, (t, d, T) => { C.reset(); C.std(); C.mech.gears.forEach((g, i) => g.rotation.z = T * (i % 2 ? -0.8 : 0.6)); C.mech.slot.material.color.setHex(Math.sin(T * 8) > 0 ? 0xFFC040 : 0x8A6A28);
  const k = ease(t / d); look(lerpV(V(0.3, 2.45, -2.95), V(0.1, 2.35, -3.0), k), V(0.02, 2.3, -4.3), 62); return { set: 'court', bloom: 0.35 }; });
// O1: время снова стоит. Лёва оборачивается — за ним он сам, только старый
sh(56.3, 57.25, (t, d, T) => { C.reset(); C.std({ leva: { prop: 'gear', armR: [0.25, 0.9, 1.45], gearSpin: 0.3, face: { eyes: 'bigwide', mouth: 'o', brows: 'up', px: lerp(0, 1, io(t, 0.1, 0.4)) }, turn: lerp(0, 0.6, io(t, 0.15, 0.6)) } });
  faceTo(C.leva, 0.3, -1.55); C.leva.set({ prop: 'gear', armR: [0.25, 0.9, 1.45], gearSpin: 0.3, face: { eyes: 'bigwide', mouth: 'o', brows: 'up', px: lerp(0, 1, io(t, 0.1, 0.4)) }, turn: lerp(0, 1.1, io(t, 0.15, 0.6)) }); look(V(0.75, 1.45, -1.9), V(1.8, 0.85, -0.35), 56); return { set: 'court', punch: 0.3 * (1 - clamp(t / 0.2)) }; });
sh(57.25, 59.35, (t, d, T) => { C.reset(); C.std(); C.guard.g.visible = false; C.old.g.visible = true; C.old.g.position.set(2.3, 0, -0.1); faceTo(C.old, 0.3, -1.55); C.old.set({ prop: 'gear', gearSpin: 0.3, armR: [0.25, 0.9, 1.4], talk: talkAmt(T, 56.72, 59.24), face: { eyes: 'big', lid: 0.3, mouth: 'flat', brows: 'calm' } });
  faceTo(C.leva, 2.3, -0.1); C.leva.set({ prop: 'gear', armR: [0.25, 0.9, 1.45], face: { eyes: 'bigwide', mouth: 'o', brows: 'up' } });
  const k = ease(t / d); look(lerpV(V(0.75, 1.45, -1.9), V(0.85, 1.4, -1.75), k), V(1.85, 0.85, -0.3), lerp(56, 50, k)); return { set: 'court', dark: 0.12 }; });
sh(59.35, 60.0, () => { look(V(0, 0, 1), V(0, 0, 0)); return { set: 'black', nopost: 1 }; });
// ================= субтитры, хук-плашки и пост =================
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] }))); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.8, w.t + 0.9); });
const SC = ['#FFFFFF', '#FFE14A', '#3FE6FF', '#7CFF5A'];
const SUBY = 1420;
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const k = ease((T - w.t) / 0.09), s = lerp(1.25, 1, k); X.save(); X.translate(540, SUBY + (1 - k) * 18); X.scale(s, s); let fs = 92; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 920 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 20; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = SC[i % 4]; X.fillText(txt, 0, 0); X.restore(); }
function plate(txt, y, size, fill, bg, rot, a, sc = 1) { if (a <= 0) return; X.save(); X.globalAlpha = clamp(a); X.translate(540, y); X.rotate(rot); X.scale(sc, sc); X.font = `900 ${size}px Subs`; { const mw = X.measureText(txt).width; if (mw > 860) { size = Math.floor(size * 860 / mw); X.font = `900 ${size}px Subs`; } } X.textAlign = 'center'; X.textBaseline = 'middle'; const w = Math.min(1000, X.measureText(txt).width + size * 0.8), h = size * 1.35;
  if (bg) { X.fillStyle = 'rgba(0,0,0,0.35)'; X.beginPath(); X.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 18); X.fill(); X.fillStyle = bg; X.beginPath(); X.roundRect(-w / 2, -h / 2, w, h, 18); X.fill(); }
  X.lineJoin = 'round'; X.lineWidth = size * 0.22; X.strokeStyle = '#17120e'; X.strokeText(txt, 0, 2); X.fillStyle = fill; X.fillText(txt, 0, 2); X.restore(); }
function hookText(T) { // 0–3 с: текст-хук сверху
  const a1 = T < 2.85 ? 1 : 1 - (T - 2.85) / 0.2;
  plate('В ЭТОЙ ТЮРЬМЕ', 300, 100, '#FFFFFF', '#17120e', -0.03, a1, lerp(1.5, 1, eo(T / 0.14)));
  if (T > 0.45) plate('ВРЕМЯ НЕ ИДЁТ…', 440, 116, '#FFE14A', '#C8232A', 0.02, a1, lerp(1.6, 1, eo((T - 0.45) / 0.16))); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
// карта времени: новый таймлайн (голос ElevenLabs) -> исходные тайминги планов
const MAPK = TL.map || [[0, 0], [TL.dur, TL.dur]];
const MAPT = T => { for (let k = 1; k < MAPK.length; k++) { const [o0, n0] = MAPK[k - 1], [o1, n1] = MAPK[k]; if (T <= n1) return o0 + (o1 - o0) * clamp((T - n0) / (n1 - n0)); } return MAPK[MAPK.length - 1][0]; };
const resolve = v => typeof v === 'function' ? v() : v;
window.frame = (TN, q = 0.92) => { const T = MAPT(TN);
  let i = SHOT.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = SHOT.length - 1; const s = SHOT[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  const o = s.f(t, d, T);
  if (o.nopost) { X.fillStyle = '#000'; X.fillRect(0, 0, 1080, 1920); return out.toDataURL('image/jpeg', q); }
  if (o.shake) { const a = o.shake * 0.02; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  SPRITES.forEach(c => c.face(cam)); renderer.render(SETS[o.set].sc, cam);
  if (o.punch > 0) { const z = 1 + o.punch * 0.06; X.drawImage(glc, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(glc, 0, 0, 1080, 1920);
  if (frozen(T) && o.set !== 'black') { X.save(); X.filter = 'saturate(0.8) contrast(1.05)'; X.drawImage(out, 0, 0); X.restore(); X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = 0.22; X.fillStyle = '#3A7AFF'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.whip > 0) { TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0); X.globalAlpha = 0.18; for (let k = 1; k <= 6; k++) X.drawImage(TMP, k * 40 * o.whip, 0); X.globalAlpha = 1; }
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.3; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.warm) { X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = o.warm; X.fillStyle = '#FFB040'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.red) { X.fillStyle = `rgba(255,20,20,${o.red})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.flash) { X.fillStyle = `rgba(255,236,170,${o.flash})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.dark) { X.fillStyle = `rgba(4,6,20,${o.dark})`; X.fillRect(0, 0, 1080, 1920); }
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.06; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 560, 540, 960, 1350); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,30,0.42)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  if (i > 0 && t < 0.06) { X.fillStyle = `rgba(255,255,255,${0.22 * (1 - t / 0.06)})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.hook && !window.NOSUB) hookText(T);
  if (!window.NOSUB) subs(TN);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = SETS; window.CAM = cam;
window.ready = true;
