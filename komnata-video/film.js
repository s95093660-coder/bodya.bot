// «Комната выдавливания» — 3D-ремейк ролика (60 с) с хуком из финала. window.frame(t) → JPEG dataURL 1080×1920
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, glowSprite, INKC } from './world.js';
import { char3d } from './char3d.js';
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
// ---------- мебель ----------
function chair(col = 0x3A4A6E) { const g = new THREE.Group(), m = toon(col), mt = toon(0x8A92A0); g.add(box(0.36, 0.05, 0.36, m, 0, 0.36, 0, 0.008)); const bk = box(0.34, 0.36, 0.05, m, 0, 0.6, -0.17, 0.008); bk.rotation.x = -0.08; g.add(bk); const p = cyl(0.02, 0.02, 0.3, mt, 8, 0); p.position.y = 0.2; g.add(p); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; const l = box(0.2, 0.02, 0.03, mt, Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1, 0); l.rotation.y = -a; g.add(l); const w = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), toon(0x1A1A22)); w.position.set(Math.cos(a) * 0.19, 0.022, Math.sin(a) * 0.19); g.add(w); } return g; }
function monitor() { const g = new THREE.Group(); g.add(box(0.36, 0.24, 0.03, toon(0x1C1E26), 0, 0.2, 0, 0.006)); const s = plane(0.32, 0.2, BM(0x5AB8F8)); s.position.set(0, 0.2, 0.017); g.add(s); for (let i = 0; i < 3; i++) { const l = plane(0.2 - i * 0.04, 0.02, BM(0xE8F4FF)); l.position.set(-0.04, 0.25 - i * 0.04, 0.018); g.add(l); } g.add(box(0.04, 0.1, 0.04, toon(0x1C1E26), 0, 0.06, -0.02, 0)); g.add(box(0.16, 0.015, 0.1, toon(0x1C1E26), 0, 0.008, 0, 0)); return g; }
const TAPE = canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#DADFE6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 0, w, 20); x.strokeStyle = '#F2C21C'; x.lineWidth = 14; x.strokeRect(150, 40, 210, 110); x.strokeRect(120, 190, 270, 70); x.strokeRect(410, 190, 50, 70); x.fillStyle = 'rgba(80,60,0,0.25)'; x.fillRect(200, 160, 110, 6); });
const DESKT = canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#DADFE6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 0, w, 20); for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(100,110,130,0.08)'; x.fillRect((i * 97) % 512, (i * 61) % 320, 30, 2); } });
const SHOEST = canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#DADFE6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 0, w, 20); for (const cx of [200, 312]) { x.fillStyle = 'rgba(70,50,40,0.55)'; x.beginPath(); x.ellipse(cx, 110, 34, 54, 0, 0, 7); x.fill(); x.fillStyle = '#DADFE6'; x.beginPath(); x.ellipse(cx, 110, 20, 36, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(70,50,40,0.3)'; for (let k = 0; k < 5; k++) x.fillRect(cx - 18, 80 + k * 12, 36, 4); } });
function desk(kind = 'plain', front = 0, H = 0.6) { const S = H / 0.6; // стол 0.8×0.5, высота 0.6; front — цвет передней панели (офис)
  const g = new THREE.Group(), m = toon(0xC8CED8); const top = box(0.8, 0.04, 0.5, [m, m, new THREE.MeshToonMaterial({ map: kind === 'tape' ? TAPE : kind === 'shoes' ? SHOEST : DESKT, gradientMap: m.gradientMap }), m, m, m], 0, H, 0, 0.01); g.add(top); g.top = top; const body = new THREE.Group(); body.scale.y = S; g.add(body);
  body.add(box(0.26, 0.56, 0.46, toon(0xB4BCC8), 0.25, 0.29, 0, 0.008)); for (let i = 0; i < 3; i++) { body.add(box(0.2, 0.004, 0.005, toon(0x4A5060), 0.25, 0.48 - i * 0.16, 0.232, 0)); body.add(box(0.06, 0.02, 0.01, toon(0x6A7080), 0.25, 0.43 - i * 0.16, 0.236, 0)); }
  body.add(box(0.03, 0.58, 0.46, toon(0xB4BCC8), -0.38, 0.29, 0, 0.006)); if (front) g.add(box(0.8, 0.42, 0.03, toon(front), 0, 0.37, 0.24, 0.008)); return g; }
function clockMesh() { const g = new THREE.Group(); const face = canvasTex(256, 256, (x) => { x.fillStyle = '#D8232A'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill(); x.fillStyle = INK; for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; const r0 = i % 5 ? 92 : 82; x.save(); x.translate(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); x.rotate(a); x.fillRect(-(i % 5 ? 1 : 3), -(96 - r0) / 2 - 3, i % 5 ? 2 : 6, 96 - r0 + 6); x.restore(); } x.font = '700 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * PI * 2; x.fillText(i, 128 + Math.sin(a) * 66, 128 - Math.cos(a) * 66); } });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 40), toon(0xB81A20)); d.rotation.x = PI / 2; outline(d, 0.01); g.add(d); const fp = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshToonMaterial({ map: face, gradientMap: toon(0).gradientMap })); fp.position.z = 0.0255; g.add(fp);
  const hand = (len, w, col, z) => { const p = new THREE.Group(); const b = box(w, len, 0.006, toon(col), 0, len / 2 - 0.02, 0, 0); p.add(b); p.position.z = 0.03 + z; g.add(p); return p; };
  g.hh = hand(0.1, 0.018, 0x16110d, 0); g.mh = hand(0.15, 0.012, 0x16110d, 0.004); g.sh = hand(0.16, 0.005, 0xD8232A, 0.008);
  g.setTime = (hr, min, sec) => { g.hh.rotation.z = -(hr % 12 + min / 60) / 12 * PI * 2; g.mh.rotation.z = -(min + sec / 60) / 60 * PI * 2; g.sh.rotation.z = -Math.floor(sec) / 60 * PI * 2; }; return g; }
function calendar() { const g = new THREE.Group(); const C = document.createElement('canvas'); C.width = 200; C.height = 260; const t = new THREE.CanvasTexture(C); t.colorSpace = THREE.SRGBColorSpace;
  const draw = (n) => { const x = C.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 200, 260); x.fillStyle = '#D8232A'; x.fillRect(0, 0, 200, 70); x.fillStyle = '#fff'; x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('APR', 100, 38); x.fillStyle = INK; x.font = '900 40px sans-serif'; x.fillText('MON', 100, 108); x.font = '900 96px sans-serif'; x.fillText(String(n), 100, 190); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(3, 3, 194, 254); t.needsUpdate = true; };
  draw(7); const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.29, 0.01), [toon(0xffffff), toon(0xffffff), toon(0xffffff), toon(0xffffff), new THREE.MeshToonMaterial({ map: t, gradientMap: toon(0).gradientMap }), toon(0xffffff)]); g.add(p); g.add(box(0.2, 0.03, 0.02, toon(0x3A3A44), 0, 0.15, 0.005, 0)); g.draw = draw;
  const page = plane(0.22, 0.29, new THREE.MeshToonMaterial({ map: canvasTex(200, 260, (x) => { x.fillStyle = '#F4F4F0'; x.fillRect(0, 0, 200, 260); x.fillStyle = '#D8232A'; x.fillRect(0, 0, 200, 70); x.fillStyle = INK; x.font = '900 96px sans-serif'; x.textAlign = 'center'; x.fillText('7', 100, 220); }), gradientMap: toon(0).gradientMap, side: THREE.DoubleSide })); page.geometry.translate(0, -0.145, 0); const pg = new THREE.Group(); pg.position.set(0, 0.145, 0.008); pg.add(page); g.add(pg); g.page = pg; pg.visible = false; return g; }
function cardboard(w, h, d) { const m = toon(0xC8924A); const b = box(w, h, d, m, 0, h / 2, 0, 0.01); const g = new THREE.Group(); g.add(b); g.add(box(w * 1.01, 0.02, 0.05, toon(0xD8B880), 0, h, 0, 0)); return g; }
function bookshelf(w = 0.7, h = 1.3) { const g = new THREE.Group(), m = toon(0x6A7488); g.add(box(w, 0.03, 0.3, m, 0, h, 0, 0.008)); for (let i = 0; i < 4; i++) g.add(box(w, 0.025, 0.3, m, 0, 0.05 + i * h / 3.6, 0, 0.006)); for (const s of [-1, 1]) g.add(box(0.03, h, 0.3, m, s * w / 2, h / 2, 0, 0.006)); g.add(box(w, h, 0.02, toon(0x4A5266), 0, h / 2, -0.14, 0));
  const C = [0x2A6AD8, 0xD8302A, 0xF4C21C, 0x22A58C, 0x8B4FD8, 0x4CC04C, 0x6AC8F0]; for (let i = 0; i < 3; i++) { let x0 = -w / 2 + 0.04; let k = i * 3; while (x0 < w / 2 - 0.08) { const bw = 0.04 + ((k * 7) % 3) * 0.012, bh = 0.2 + ((k * 5) % 4) * 0.025; g.add(box(bw, bh, 0.22, toon(C[k % C.length]), x0 + bw / 2, 0.065 + i * h / 3.6 + bh / 2, 0, 0.004)); x0 += bw + 0.006; k++; } } return g; }
// ================= КОМНАТА «CAREER DEVELOPMENT ROOM» =================
const DOORT = label('CAREER\nDEVELOPMENT\nROOM', 300, 200, '#FFFFFF', '#1E4AA8', '900 44px sans-serif', { border: '#D8232A', lh: 52 });
function doorMesh(col = 0xA8D4F0) { const g = new THREE.Group(); const d = box(0.7, 1.55, 0.05, toon(col), 0.35, 0.775, 0, 0.01); g.add(d); const gl = plane(0.3, 0.42, new THREE.MeshToonMaterial({ color: 0xCFEFFF, transparent: true, opacity: 0.7, gradientMap: toon(0).gradientMap })); gl.position.set(0.35, 1.15, 0.027); g.add(gl); const sg = plane(0.3, 0.2, new THREE.MeshToonMaterial({ map: DOORT, gradientMap: toon(0).gradientMap })); sg.position.set(0.35, 0.82, 0.028); g.add(sg); const sg2 = sg.clone(); sg2.rotation.y = PI; sg2.position.z = -0.028; g.add(sg2);
  const hd = box(0.1, 0.025, 0.04, toon(0xC8CCD4), 0.6, 0.78, 0.04, 0.004); g.add(hd); const hd2 = hd.clone(); hd2.position.z = -0.04; g.add(hd2); return g; }
function buildRoom() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x1A2A3A); const wm = toon(0xffffff, greenTiles([2, 3])), wm2 = toon(0xffffff, greenTiles([2.2, 3]));
  sc.add(box(3.6, 0.1, 3.6, toon(0xffffff, floorTiles('#7E95C2', '#8FA6D0', [4, 4])), 0, -0.05, 0, 0));
  sc.add(box(3.6, 2.4, 0.1, wm, 0, 1.2, -1.65, 0)); sc.add(box(0.1, 2.4, 3.6, wm2, 1.75, 1.2, 0, 0));
  // левая стена с дверным проёмом z∈[0.0,0.7], h 1.6
  sc.add(box(0.1, 2.4, 1.6, wm2, -1.75, 1.2, -0.85, 0)); sc.add(box(0.1, 2.4, 1.1, wm2, -1.75, 1.2, 1.25, 0)); sc.add(box(0.1, 0.8, 0.7, wm2, -1.75, 2.0, 0.35, 0));
  for (const [w, h, x, y, z] of [[0.12, 1.62, -1.72, 0.81, -0.02], [0.12, 1.62, -1.72, 0.81, 0.72], [0.12, 0.06, -1.72, 1.62, 0.35]]) sc.add(box(w, h, h === 0.06 ? 0.8 : 0.06, toon(0xF4F4F0), x, y, z, 0.006));
  sc.add(box(3.6, 0.12, 0.04, toon(0x2A6A3A), 0, 0.06, -1.59, 0)); sc.add(box(0.04, 0.12, 3.6, toon(0x2A6A3A), 1.69, 0.06, 0, 0));
  const door = doorMesh(); door.rotation.y = PI / 2; door.position.set(-1.72, 0, 0.7); const dpiv = new THREE.Group(); dpiv.position.set(-1.72, 0, 0.7); door.position.set(0, 0, 0); door.rotation.y = 0; const dw = new THREE.Group(); dw.rotation.y = PI / 2; dw.add(door); dpiv.add(dw); sc.add(dpiv);
  // коридор за дверью
  sc.add(box(2.5, 0.1, 3, toon(0xffffff, carpet([3, 3])), -3.1, -0.04, 0.3, 0)); sc.add(box(0.1, 2.4, 3, toon(0xF2F4F8), -4.0, 1.2, 0.3, 0)); { const b = bookshelf(0.8, 1.2); b.rotation.y = PI / 2; b.position.set(-3.85, 0, 0.3); sc.add(b); }
  const clock = clockMesh(); clock.position.set(0.15, 1.78, -1.59); sc.add(clock);
  const cal = calendar(); cal.position.set(-1.69, 1.25, -0.75); cal.rotation.y = PI / 2; sc.add(cal);
  { const b = bookshelf(0.65, 1.25); b.position.set(-1.25, 0, -1.43); sc.add(b); }
  for (const [w, h, d, x, y, z, r] of [[0.4, 0.3, 0.35, 1.4, 0, 0.9, 0.1], [0.36, 0.26, 0.32, 1.38, 0.3, 0.88, -0.15], [0.45, 0.32, 0.38, 1.35, 0, 1.38, -0.05]]) { const c = cardboard(w, h, d); c.position.set(x, y, z); c.rotation.y = r; sc.add(c); }
  const hd = desk('tape', 0, 0.48), kd = desk('plain', 0, 0.48); hd.position.set(-0.5, 0, -0.75); kd.position.set(0.75, 0, -0.75); sc.add(hd, kd);
  const kdShoes = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshToonMaterial({ map: SHOEST, gradientMap: toon(0).gradientMap, polygonOffset: true, polygonOffsetFactor: -2 })); kdShoes.rotation.x = -PI / 2; kdShoes.position.set(0.75, 0.501, -0.75); sc.add(kdShoes);
  const hc = chair(), kc = chair(); hc.position.set(-0.5, 0, -1.15); kc.position.set(0.75, 0, -1.15); sc.add(hc, kc);
  // солнечное пятно на стене за Кентой
  const sun = plane(1.3, 1.1, new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,214,60,0.0)'); g.addColorStop(0.25, 'rgba(255,214,60,0.75)'); g.addColorStop(0.75, 'rgba(255,214,60,0.75)'); g.addColorStop(1, 'rgba(255,214,60,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(40, 0); x.lineTo(256, 0); x.lineTo(216, 256); x.lineTo(0, 256); x.closePath(); x.fill(); }, { srgb: true }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sun.position.set(0.85, 1.15, -1.595); sc.add(sun);
  const hero = char3d('HERO'), kenta = char3d('KENTA'), boss = char3d('BOSS'), purple = char3d('PURPLE'), yellow = char3d('YELLOW');
  sc.add(hero.g, kenta.g, boss.g, purple.g, yellow.g);
  const hemi = new THREE.HemisphereLight(0xF4FFF6, 0x6A80B0, 1.5); sc.add(hemi); const sunL = sunLight(sc, 0xFFF0C8, 2.2, V(2.5, 4, 3), V(0, 0.5, -0.6), 3); const warm = new THREE.PointLight(0xFFD27A, 2.2, 3.5, 1.5); warm.position.set(0.8, 1.6, -0.6); sc.add(warm);
  const set = { sc, door: dpiv, clock, cal, hero, kenta, boss, purple, yellow, hc, kc, hd, kd, kdShoes, sun,
    reset() { for (const c of [hero, kenta, boss, purple, yellow]) { c.g.visible = false; c.g.rotation.set(0, 0, 0); c.yaw = undefined; c.set({}); } dpiv.rotation.y = 0; hc.position.set(-0.5, 0, -1.15); kc.position.set(0.75, 0, -1.15); hc.rotation.y = kc.rotation.y = 0; kdShoes.visible = false; sun.visible = true; set.dim(0); cal.draw(7); cal.page.visible = false; clock.setTime(10, 10, 0); },
    dim(k) { hemi.intensity = lerp(1.5, 0.25, k); sunL.intensity = lerp(2.2, 0.15, k); warm.intensity = lerp(2.2, 0.6, k); warm.color.setHex(k > 0.5 ? 0x6A8AFF : 0xFFD27A); sun.material.opacity = 1 - k; } };
  return set;
}
// ================= ОБЩИЙ ОФИС =================
function buildOffice() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0xDCE8F4); sc.fog = new THREE.Fog(0xDCE8F4, 9, 22);
  sc.add(box(12, 0.1, 14, toon(0xffffff, carpet([8, 9])), 0, -0.05, -2, 0)); const ce = box(12, 0.06, 14, toon(0xffffff, ceilTex([10, 12])), 0, 2.6, -2, 0); sc.add(ce);
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) { const p = box(0.9, 0.02, 0.4, BM(0xFFFFFF), i * 2.2, 2.565, 1.5 - j * 2.2, 0); sc.add(p); }
  // задняя стена — окна с городом
  const city = canvasTex(1024, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6AB4F4'); g.addColorStop(1, '#CFE8FF'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const bw = 30 + (i * 37) % 50, bh = 60 + (i * 53) % 150, bx = (i * 131) % w; x.fillStyle = i % 2 ? '#7FA6D8' : '#93B6E2'; x.fillRect(bx, h - bh, bw, bh); x.fillStyle = 'rgba(255,255,255,0.5)'; for (let yy = h - bh + 8; yy < h - 6; yy += 14) for (let xx = bx + 5; xx < bx + bw - 6; xx += 10) x.fillRect(xx, yy, 5, 7); } }, { srgb: true });
  const win = plane(12, 1.9, new THREE.MeshBasicMaterial({ map: city, toneMapped: false })); win.position.set(0, 1.45, -8.9); sc.add(win); sc.add(box(12, 0.5, 0.1, toon(0xF2F4F8), 0, 0.25, -8.95, 0));
  for (let i = -6; i <= 6; i++) sc.add(box(0.06, 1.95, 0.08, toon(0xE8ECF2), i * 1.0, 1.45, -8.88, 0)); sc.add(box(12, 0.06, 0.08, toon(0xE8ECF2), 0, 1.45, -8.88, 0));
  sc.add(box(0.1, 2.6, 14, toon(0xF2F4F8), -6, 1.3, -2, 0)); sc.add(box(0.1, 2.6, 14, toon(0xF2F4F8), 6, 1.3, -2, 0));
  // пробковая доска и полки
  const cork = box(1.2, 0.8, 0.04, toon(0xffffff, canvasTex(256, 180, (x, w, h) => { x.fillStyle = '#C8904A'; x.fillRect(0, 0, w, h); x.strokeStyle = '#F4C21C'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); const C = ['#fff', '#FFE14A', '#8CC4F2', '#F4A8C4']; for (let i = 0; i < 7; i++) { x.fillStyle = C[i % 4]; x.fillRect(20 + (i * 67) % 200, 20 + (i * 43) % 110, 44, 38); x.fillStyle = '#D8232A'; x.beginPath(); x.arc(42 + (i * 67) % 200, 24 + (i * 43) % 110, 4, 0, 7); x.fill(); } })), -5.93, 1.5, -1.5, 0.01); cork.rotation.y = PI / 2; sc.add(cork);
  for (const z of [-3.5, -5.2]) { const b = bookshelf(1.2, 1.5); b.rotation.y = -PI / 2; b.position.set(5.8, 0, z); sc.add(b); }
  for (const [x, z] of [[-5.5, -8.3], [5.4, -8.3], [-5.5, 2.5]]) { const pot = cyl(0.18, 0.14, 0.35, toon(0xE8E2D8), 14, 0.01); pot.position.set(x, 0.175, z); sc.add(pot); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), toon(0x3AA04A)); l.scale.set(0.6, 1.4, 0.6); l.position.set(x + Math.cos(k) * 0.12, 0.6 + (k % 3) * 0.15, z + Math.sin(k) * 0.12); l.rotation.z = Math.cos(k * 2) * 0.5; outline(l, 0.01); sc.add(l); } }
  // ряды столов: красные передние панели к камере (+z), сотрудники лицом к камере
  const desks = [], pcs = [];
  for (const z of [0.3, -1.7, -3.7, -5.7]) for (const x of [-2.8, -1.4, 1.4, 2.8]) { const d = desk('plain', 0xD8302A); d.position.set(x, 0, z); sc.add(d); const mo = monitor(); mo.position.set(x === -1.4 && z === 0.3 ? x - 0.22 : x - 0.08, 0.62, z + 0.02); mo.rotation.y = PI; sc.add(mo); const ch = chair(0x2A3450); ch.position.set(x, 0, z - 0.45); sc.add(ch); desks.push({ x, z }); }
  // семейное фото на старом столе героя (-1.4, 0.3)
  const photo = new THREE.Group(); { const fr = box(0.16, 0.13, 0.015, toon(0x6A3A1E), 0, 0.065, 0, 0.006); photo.add(fr); const pic = plane(0.13, 0.1, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(130, 100, (x) => { const g = x.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, '#8CD0FF'); g.addColorStop(1, '#BFF0C0'); x.fillStyle = g; x.fillRect(0, 0, 130, 100); x.fillStyle = '#5AC05A'; x.fillRect(0, 70, 130, 30); const P = [[30, 52, 13, '#2A6AD8'], [58, 48, 15, '#D8232A'], [84, 56, 10, '#F4C21C'], [104, 58, 9, '#8B4FD8']]; for (const [px, py, r, c] of P) { x.fillStyle = c; x.fillRect(px - r * 0.7, py, r * 1.4, r * 1.8); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py - r * 0.6, r, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.fillStyle = INK; x.fillRect(px - 4, py - r * 0.7, 2, 3); x.fillRect(px + 2, py - r * 0.7, 2, 3); } }) })); pic.position.set(0, 0.065, 0.009); photo.add(pic); const st = box(0.02, 0.1, 0.06, toon(0x6A3A1E), 0, 0.05, -0.04, 0); st.rotation.x = 0.3; photo.add(st); }
  photo.position.set(-1.2, 0.62, 0.42); photo.rotation.y = 0.35; sc.add(photo);
  const photo2 = photo.clone(); photo2.scale.setScalar(0.8); photo2.position.set(-1.06, 0.62, 0.3); photo2.rotation.y = -0.2; sc.add(photo2);
  // большой телефон для крупного плана «писем нет»
  const inbox = canvasTex(360, 720, (x, w, h) => { x.fillStyle = '#F6F7FA'; x.fillRect(0, 0, w, h); x.fillStyle = INK; x.font = '600 22px sans-serif'; x.fillText('9:41', 24, 40); x.fillText('▮▮▮', 290, 40); x.fillStyle = '#2A7AF0'; x.font = '500 24px sans-serif'; x.fillText('‹ Mailboxes', 18, 92); x.fillText('Edit', 300, 92); x.fillStyle = INK; x.font = '800 46px sans-serif'; x.fillText('Inbox (0)', 22, 160); x.fillStyle = '#E4E6EC'; x.beginPath(); x.roundRect(20, 182, 320, 40, 12); x.fill(); x.fillStyle = '#9AA0AC'; x.font = '400 22px sans-serif'; x.fillText('🔍 Search', 36, 210);
    x.save(); x.translate(180, 400); x.fillStyle = '#2A6AD8'; x.beginPath(); x.roundRect(-70, -60, 140, 90, 40); x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke(); x.fillStyle = '#1A3A8A'; x.beginPath(); x.roundRect(-50, -40, 60, 60, 20); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; for (let r = 8; r < 30; r += 7) { x.beginPath(); x.arc(-20, -10, r, 0, 7); x.stroke(); } x.fillStyle = '#D8232A'; x.fillRect(40, -90, 8, 50); x.fillRect(40, -90, 34, 20); x.fillStyle = '#5A3A1E'; x.fillRect(-8, 30, 16, 110); x.restore();
    x.fillStyle = '#4A505C'; x.font = '700 28px sans-serif'; x.textAlign = 'center'; x.fillText('No new mail', 180, 610); x.fillStyle = '#9AA0AC'; x.font = '400 18px sans-serif'; x.fillText('Checking for Mail…', 180, 690); }, { srgb: true });
  const bigPhone = new THREE.Group(); bigPhone.add(box(0.2, 0.4, 0.02, toon(0x16161C), 0, 0, 0, 0.006)); const scr = plane(0.18, 0.36, new THREE.MeshBasicMaterial({ map: inbox, toneMapped: false })); scr.position.z = 0.011; bigPhone.add(scr); sc.add(bigPhone);
  const hero = char3d('HERO'), boss = char3d('BOSS'), photoGuy = char3d('PHOTO'), purple = char3d('PURPLE'), yellow = char3d('YELLOW'), green = char3d('GREEN');
  const seated = [[purple, -2.8, -1.7], [yellow, 1.4, -1.7], [green, 2.8, 0.3], [char3d('YELLOW'), -2.8, -3.7], [char3d('GREEN'), 1.4, -3.7], [char3d('PURPLE'), 2.8, -5.7], [char3d('PHOTO'), -1.4, -5.7]];
  for (const [c, x, z] of seated) { c.g.position.set(x, 0, z - 0.45); c.set({ sit: 1, armL: [0.25, 0.4, 0.9], armR: [0.25, 0.4, 0.9] }); sc.add(c.g); }
  sc.add(hero.g, boss.g, photoGuy.g);
  sc.add(new THREE.HemisphereLight(0xFFFFFF, 0x7A90C8, 1.6)); sunLight(sc, 0xFFF6E8, 1.8, V(3, 6, 4), V(0, 0, -2), 7);
  return { sc, hero, boss, photoGuy, purple, yellow, green, seated, bigPhone, photo, photo2,
    reset() { for (const c of [hero, boss, photoGuy]) { c.g.visible = false; c.yaw = undefined; c.g.rotation.set(0, 0, 0); c.set({}); } for (const [c] of seated) { c.yaw = undefined; c.set({ sit: 1, armL: [0.25, 0.4, 0.9], armR: [0.25, 0.4, 0.9] }); c.g.rotation.y = 0; } bigPhone.visible = false; photo.visible = photo2.visible = true; } };
}
// ================= КАБИНЕТ БОССА =================
function buildBossOffice() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x2A1408);
  sc.add(box(6, 0.1, 6, toon(0xffffff, floorTiles('#2A4AC8', '#3456D0', [5, 5], 'rgba(10,20,60,0.4)')), 0, -0.05, 0, 0));
  const wm = toon(0xffffff, woodPanel([3, 1])); sc.add(box(6, 2.6, 0.1, wm, 0, 1.3, -1.6, 0)); sc.add(box(0.1, 2.6, 6, wm, -2.2, 1.3, 0, 0)); sc.add(box(0.1, 2.6, 6, wm, 2.2, 1.3, 0, 0));
  // свиток 誠 («честность»)
  const scroll = new THREE.Group(); { const p = box(0.55, 0.95, 0.01, toon(0xffffff, canvasTex(220, 380, (x, w, h) => { x.fillStyle = '#F0E2C0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8A5A2A'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#16110d'; x.font = '160px "WenQuanYi Zen Hei"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('誠', w / 2, h / 2); x.fillStyle = '#C8232A'; x.fillRect(w - 48, h - 66, 26, 26); })), 0, 0, 0, 0.008); scroll.add(p); scroll.add(cyl(0.02, 0.02, 0.62, toon(0x3A2010), 8, 0).rotateZ(PI / 2).translateX(0)); }
  scroll.children[1].position.set(0, 0.49, 0); scroll.position.set(0, 1.55, -1.54); sc.add(scroll);
  // окно-сёдзи справа
  const shoji = box(0.9, 1.1, 0.04, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(200, 240, (x, w, h) => { x.fillStyle = '#FFE8B8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4A2A14'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.lineWidth = 4; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke(); } for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, i * h / 5); x.lineTo(w, i * h / 5); x.stroke(); } }) }), 1.4, 1.5, -1.54, 0); sc.add(shoji);
  // стол с зелёным сукном и кнопкой FIRE EMPLOYEE
  const dk = new THREE.Group(); dk.add(box(1.3, 0.06, 0.7, toon(0x2E6A3A), 0, 0.64, 0, 0.012)); dk.add(box(1.36, 0.06, 0.76, toon(0x6A3A1E), 0, 0.6, 0, 0.012)); dk.add(box(1.3, 0.58, 0.6, toon(0x7A4422), 0, 0.29, 0, 0.012)); dk.position.set(0, 0, -0.2); sc.add(dk);
  const btn = new THREE.Group(); { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 32), new THREE.MeshToonMaterial({ gradientMap: toon(0).gradientMap, map: canvasTex(256, 32, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#16110d' : '#F4C21C'; x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 4, h); x.lineTo(i * 16 - 12, h); x.fill(); } }) })); base.position.y = 0.04; outline(base, 0.008); btn.add(base);
    const top = cyl(0.13, 0.13, 0.02, toon(0x2A2A30), 32, 0); top.position.y = 0.09; btn.add(top); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 14, 0, PI * 2, 0, PI / 2), toon(0xE8202A, null, { emissive: 0x5A0004 })); dome.scale.y = 0.6; dome.position.y = 0.1; outline(dome, 0.008); btn.add(dome); btn.dome = dome;
    const pl = box(0.36, 0.12, 0.05, toon(0xffffff, label('FIRE\nEMPLOYEE', 300, 100, '#C8232A', '#FFFFFF', '900 42px sans-serif', { lh: 42, border: '#F4C21C' })), 0, 0.06, 0.24, 0.008); pl.rotation.x = -0.4; btn.add(pl);
    const gl = glowSprite(0xFF3030, 0.6); gl.position.y = 0.14; btn.add(gl); btn.gl = gl; }
  btn.position.set(0.05, 0.67, -0.05); sc.add(btn);
  const chairB = new THREE.Group(); chairB.add(box(0.5, 0.08, 0.45, toon(0xB82020), 0, 0.42, 0, 0.012)); chairB.add(box(0.5, 0.75, 0.1, toon(0xB82020), 0, 0.85, -0.2, 0.012)); chairB.add(cyl(0.03, 0.03, 0.4, toon(0x3A3A44), 8, 0).translateY(0.2)); chairB.position.set(0, 0, -0.85); sc.add(chairB);
  const boss = char3d('BOSS'); sc.add(boss.g); const hand = new THREE.Group(); { const m = toon(INKC); const fist = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), m); hand.add(fist); const arm = cyl(0.018, 0.018, 0.9, m, 8, 0); arm.position.set(0, 0.45, 0.0); hand.add(arm); const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.08, 4, 8), m); f.position.set(0, -0.07, 0.02); hand.add(f); } sc.add(hand);
  const lamp = new THREE.PointLight(0xFFB060, 3, 5, 1.4); lamp.position.set(-0.8, 1.8, 0.4); sc.add(lamp); sc.add(new THREE.HemisphereLight(0xFFE0C0, 0x40306A, 1.2)); sunLight(sc, 0xFFD8A0, 1.8, V(-2, 4, 3), V(0, 0.6, -0.5), 3);
  const red = new THREE.PointLight(0xFF2020, 0, 2, 1.5); red.position.set(0.05, 0.9, 0.1); sc.add(red);
  return { sc, boss, btn, hand, red, reset() { boss.g.visible = false; boss.yaw = undefined; boss.set({}); hand.visible = false; red.intensity = 0; btn.dome.position.y = 0.1; } };
}
// ================= КОРИДОР: щиток и «пожарная» коробка =================
function buildCorridor() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0A1240);
  sc.add(box(6, 0.1, 5, toon(0xffffff, floorTiles('#2A44C8', '#3050D4', [5, 4], 'rgba(0,10,60,0.5)')), 0, -0.05, 0, 0));
  const wall = toon(0xE8ECF8); sc.add(box(6, 2.6, 0.1, wall, 0, 1.3, -1.2, 0)); sc.add(box(6, 0.1, 0.06, toon(0x3AE0C8), 0, 0.9, -1.14, 0));
  const door = doorMesh(0xB8E0F8); door.position.set(-2.0, 0, -1.13); sc.add(door);
  // щиток
  const panel = new THREE.Group(); panel.add(box(0.9, 0.7, 0.08, toon(0x6A7080), 0, 0, 0, 0.01)); panel.add(box(0.82, 0.62, 0.02, toon(0x2A2E38), 0, 0, 0.045, 0));
  const NAMES = ['LIGHT', 'A/C', 'LUNCH', 'WI-FI', 'WORK', 'FRIENDS'], sw = {};
  NAMES.forEach((n, i) => { const cx = -0.24 + (i % 3) * 0.24, cy = 0.14 - Math.floor(i / 3) * 0.3; const lb = plane(0.2, 0.06, new THREE.MeshBasicMaterial({ toneMapped: false, map: label(n, 200, 60, '#F4F0E0', '#16110d', '900 34px sans-serif') })); lb.position.set(cx, cy + 0.1, 0.057); panel.add(lb); const base = box(0.08, 0.12, 0.02, toon(0x16161C), cx, cy - 0.03, 0.058, 0.004); panel.add(base); const lev = new THREE.Group(); lev.position.set(cx, cy - 0.03, 0.07); const l = box(0.03, 0.08, 0.03, toon(0xE8E8F0), 0, 0.04, 0, 0.004); lev.add(l); lev.rotation.x = -0.5; panel.add(lev); const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), BM(0x40FF60)); led.position.set(cx + 0.07, cy - 0.03, 0.07); panel.add(led); sw[n] = { lev, led }; });
  const pdoor = new THREE.Group(); pdoor.position.set(0.45, 0, 0.05); const pd = box(0.9, 0.7, 0.03, toon(0x7A8090), -0.45, 0, 0, 0.008); pdoor.add(pd); pdoor.rotation.y = 1.9; panel.add(pdoor);
  panel.position.set(0.25, 1.35, -1.1); sc.add(panel);
  // «пожарная» коробка с замком LABOR LAW
  const fire = new THREE.Group(); fire.add(box(0.3, 0.42, 0.1, toon(0xD8232A), 0, 0, 0, 0.01)); const fl = plane(0.24, 0.12, new THREE.MeshBasicMaterial({ toneMapped: false, map: label('FIRE', 200, 100, '#D8232A', '#FFFFFF', '900 70px sans-serif') })); fl.position.set(0, 0.13, 0.052); fire.add(fl);
  const pull = box(0.16, 0.1, 0.04, toon(0xF4F0E0, null), 0, -0.02, 0.07, 0.006); fire.add(pull); const pl2 = plane(0.14, 0.05, new THREE.MeshBasicMaterial({ toneMapped: false, map: label('PULL DOWN', 200, 70, '#F4F0E0', '#C8232A', '900 30px sans-serif') })); pl2.position.set(0, -0.02, 0.091); fire.add(pl2);
  const lock = new THREE.Group(); const shk = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20, PI), toon(0xC8CCD4)); shk.position.y = 0.03; lock.add(shk); lock.add(box(0.09, 0.07, 0.035, toon(0xE0B040), 0, 0, 0, 0.005)); const tag = plane(0.11, 0.14, new THREE.MeshBasicMaterial({ toneMapped: false, map: label('LABOR\nLAW\n労働法', 160, 200, '#F4C21C', '#16110d', '900 36px "WenQuanYi Zen Hei"', { lh: 52, border: '#16110d' }) })); tag.position.set(0.03, -0.12, 0.02); tag.rotation.z = 0.12; lock.add(tag); lock.position.set(0, -0.08, 0.1); fire.add(lock);
  fire.position.set(1.35, 1.25, -1.1); sc.add(fire);
  // бра и манэки-нэко на тумбе
  const sconce = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.16, 16, 1, true), toon(0xF4C88A, null, { emissive: 0x6A4010, side: THREE.DoubleSide })); outline(sh, 0.006); sconce.add(sh); const bulb = glowSprite(0xFFC070, 1.4); bulb.position.y = -0.05; sconce.add(bulb); sconce.position.set(-0.6, 2.05, -1.02); sc.add(sconce);
  const cab = box(0.6, 0.7, 0.4, toon(0x9AA2B8), 2.2, 0.35, -0.9, 0.01); sc.add(cab);
  const cat = new THREE.Group(); { const w = toon(0xFAF8F2); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), w); b.scale.set(1, 1.1, 0.9); b.position.y = 0.12; outline(b, 0.008); cat.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), w); h.position.y = 0.3; outline(h, 0.008); cat.add(h); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), w); e.position.set(s * 0.06, 0.41, 0); outline(e, 0.006); cat.add(e); } const paw = new THREE.Group(); paw.position.set(0.11, 0.22, 0.02); const pw = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.08, 4, 8), w); pw.position.y = 0.06; outline(pw, 0.006); paw.add(pw); cat.add(paw); cat.paw = paw; const coin = cyl(0.05, 0.05, 0.015, toon(0xF4C21C), 16, 0.005); coin.rotation.x = PI / 2; coin.position.set(-0.03, 0.12, 0.11); cat.add(coin); const col = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), toon(0xD8232A)); col.rotation.x = PI / 2; col.position.y = 0.22; cat.add(col);
    const fc = plane(0.12, 0.08, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(120, 80, (x) => { x.clearRect(0, 0, 120, 80); x.strokeStyle = INK; x.lineWidth = 5; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.arc(60 + s * 25, 34, 10, PI * 1.1, PI * 1.9); x.stroke(); } x.beginPath(); x.arc(60, 50, 8, 0.2, PI - 0.2); x.stroke(); }, { srgb: true }) })); fc.position.set(0, 0.3, 0.111); cat.add(fc); }
  cat.position.set(2.05, 0.7, -0.85); cat.rotation.y = -0.4; sc.add(cat);
  const boss = char3d('BOSS'); sc.add(boss.g);
  const hemi = new THREE.HemisphereLight(0x8AA8FF, 0x2A3A9A, 1.8); sc.add(hemi); const warm = new THREE.PointLight(0xFFB060, 4, 3.5, 1.5); warm.position.set(-0.6, 1.85, -0.75); sc.add(warm); sunLight(sc, 0x8AA8FF, 1.0, V(2, 4, 4), V(0, 1, -1), 3);
  return { sc, boss, panel, sw, pdoor, fire, cat, reset() { boss.g.visible = false; boss.yaw = undefined; boss.set({}); for (const n in sw) { sw[n].lev.rotation.x = -0.5; sw[n].led.material.color.setHex(0x40FF60); } } };
}
// ================= НОЧНОЙ ФАСАД =================
function buildNight() {
  const sc = new THREE.Scene(); const sky = canvasTex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0A0A3A'); g.addColorStop(0.55, '#4A2A8A'); g.addColorStop(0.8, '#E0608A'); g.addColorStop(1, '#FFB070'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, { srgb: true });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, toneMapped: false, fog: false })); sc.add(dome);
  const facade = canvasTex(512, 1024, (x, w, h) => { x.fillStyle = '#1A2458'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { const lit = ((r * 7 + c * 13) % 11) === 0; x.fillStyle = lit ? '#3A5AC8' : '#24346E'; x.fillRect(16 + c * 82, 16 + r * 63, 70, 50); x.fillStyle = 'rgba(120,160,255,0.25)'; x.fillRect(16 + c * 82, 16 + r * 63, 70, 6); x.strokeStyle = '#6A80D0'; x.lineWidth = 2; x.strokeRect(16 + c * 82, 16 + r * 63, 70, 50); } }, { srgb: true });
  const bld = box(6, 12, 4, [toon(0x1A2458), toon(0x1A2458), toon(0x1A2458), toon(0x1A2458), new THREE.MeshBasicMaterial({ map: facade, toneMapped: false }), toon(0x1A2458)], 0, 6, 0, 0.02); sc.add(bld);
  const winT = canvasTex(140, 100, (x, w, h) => { x.fillStyle = '#FFC860'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(70, 40, 5, 70, 50, 80); g.addColorStop(0, 'rgba(255,255,220,0.9)'); g.addColorStop(1, 'rgba(255,160,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (const [px, c] of [[48, '#8CC4F2'], [92, '#22A58C']]) { x.fillStyle = c; x.fillRect(px - 12, 58, 24, 30); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, 46, 15, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke(); } x.fillStyle = '#C8CED8'; x.fillRect(20, 80, 100, 8); }, { srgb: true });
  const lw = plane(6 / 512 * 70 * 1.0, 12 / 1024 * 50, new THREE.MeshBasicMaterial({ map: winT, toneMapped: false })); lw.position.set(-3 + (16 + 2 * 82 + 35) / 512 * 6, 12 - (16 + 9 * 63 + 25) / 1024 * 12, 2.011); sc.add(lw); const gl = glowSprite(0xFFB050, 2.2); gl.position.copy(lw.position).add(V(0, 0, 0.1)); sc.add(gl);
  for (let i = 0; i < 9; i++) { const h = 5 + (i * 37) % 9, x = -16 + i * 4.2; if (Math.abs(x) < 4) continue; sc.add(box(3, h, 3, toon(0x141A44), x, h / 2, -4 - (i % 3) * 2, 0)); }
  sc.add(box(60, 0.1, 60, toon(0x10143A), 0, 0, 0, 0)); sc.add(new THREE.HemisphereLight(0x8A7AFF, 0x101030, 1.0));
  return { sc, lw, reset() {} };
}
const SETS = { room: buildRoom(), office: buildOffice(), boss: buildBossOffice(), corr: buildCorridor(), night: buildNight() };
const R = SETS.room, O = SETS.office, BO = SETS.boss, CO = SETS.corr, NI = SETS.night;
// ================= ПЛАНЫ =================
const SHOT = []; const sh = (a, b, f) => SHOT.push({ a, b, f });
const TK = T => clamp(Math.abs(Math.sin(T * 15)) * 1.1);
const talkAmt = (T, a, b) => (T > a && T < b) ? TK(T) : 0;
const SEAT = (c, x, z, P = {}) => { c.g.visible = true; c.g.position.set(x, 0, z); c.set({ sit: 1, armL: [0.25, 0.35, 0.95], armR: [0.25, 0.35, 0.95], ...P }); };
const FEET = (c, x, z, P = {}) => { c.g.visible = true; c.g.position.set(x, 0, z); c.set({ feetUp: 1, lean: -0.5, ...P }); };
const roomClock = T => R.clock.setTime(10, 12 + T / 30, (T * 1) % 60);
// --- 0–3 с: ХУК — понедельник: стол Кенты пуст, стул задвинут, следы ботинок; реакция героя; босс в дверях ---
sh(0, 1.0, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0 + 0.0); R.sun.visible = false; R.dim(0.35); R.cal.draw(28);
  const k = eo(t / d); look(lerpV(V(0.75, 1.05, 0.35), V(0.75, 0.95, -0.18), k), V(0.75, 0.55, -0.85), lerp(48, 40, k), lerp(0.05, 0, k)); return { set: 'room', hook: 1, punch: 1 - clamp(t / 0.25) }; });
sh(1.0, 2.0, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0); R.sun.visible = false; R.dim(0.35);
  R.hero.g.visible = true; R.hero.g.position.set(-0.3, 0, 0.45); R.hero.g.rotation.y = 0.3; R.hero.set({ face: { eyes: 'wide', mouth: 'o', brows: 'up' }, prop: 'mug', armR: [0.2, 1.6, 0.6], nod: -0.05 });
  const k = eo(t / 0.35); look(V(lerp(0.6, 0.0, k), 0.98, lerp(2.2, 1.95, k)), V(-0.3, 1.12, 0.45), 34, lerp(-0.12, 0, k)); return { set: 'room', hook: 1, whip: 1 - clamp(t / 0.18) }; });
sh(2.0, 2.83, (t, d, T) => { R.reset(); roomClock(T); R.dim(0.3); R.sun.visible = false; R.door.rotation.y = lerp(0.2, 1.05, eo(t / 0.4));
  R.boss.g.visible = true; R.boss.g.position.set(-2.0, 0, 0.3); R.boss.yaw = PI / 2 - 0.2; R.boss.set({ face: { eyes: 'happy', mouth: 'grille' }, lean: 0.12, tilt: -0.25 });
  look(V(-0.6, 1.0, 0.9), V(-1.75, 0.95, 0.3), lerp(40, 34, ease(t / d))); return { set: 'room', hook: 1, punch: 0.6 * (1 - clamp(t / 0.2)) }; });
// --- N1: «В Японии почти невозможно уволить…» — кнопка FIRE EMPLOYEE не работает ---
sh(2.83, 5.45, (t, d, T) => { BO.reset(); BO.hand.visible = true; const hits = [0.35, 1.0, 1.45, 1.85, 2.2]; let p = 0; for (const h of hits) { const u = t - h; if (u > -0.12 && u < 0.18) p = Math.max(p, u < 0 ? 1 + u / 0.12 : 1 - u / 0.18); }
  BO.hand.position.set(0.05, 0.86 - p * 0.08 + (1 - p) * 0.06, -0.02); BO.hand.rotation.x = -0.75; BO.btn.dome.position.y = 0.1 - p * 0.03; BO.red.intensity = p * 2;
  BO.boss.g.visible = true; BO.boss.g.position.set(0, 0, -0.85); BO.boss.set({ sit: 1, face: { eyes: t > 1.6 ? 'squint' : 'dot', mouth: t > 1.6 ? 'frown' : 'flat', brows: t > 1.6 ? 'angry' : 'calm', sweat: t > 1.9 } });
  look(lerpV(V(0.35, 1.05, 0.75), V(0.25, 0.98, 0.55), ease(t / d)), V(0.05, 0.72, -0.1), 40); return { set: 'boss', shake: p * 0.4 }; });
sh(5.45, 7.86, (t, d, T) => { BO.reset(); BO.boss.g.visible = true; BO.boss.g.position.set(0, 0, -0.85); BO.boss.set({ sit: 1, face: { eyes: 'happy', mouth: 'grille', brows: 'calm' }, prop: 'keys', armR: [0.4, 1.9, 1.2], armL: [0.25, 0.4, 0.95], tilt: Math.sin(T * 3) * 0.05 });
  const k = ease(t / d); look(lerpV(V(0.15, 1.15, 0.9), V(0.08, 1.1, 0.35), k), V(0.02, 0.98, -0.85), 40); return { set: 'boss', bloom: 0.42 }; });
// --- N2: босс ведёт мимо вашего стола → дверь → пустой стол с контуром из скотча ---
sh(7.86, 10.45, (t, d, T) => { O.reset(); const z = lerp(-2.6, 0.9, t / d); O.boss.g.visible = true; O.boss.g.position.set(-0.3, 0, z + 0.45); O.boss.g.rotation.y = 0; O.boss.yaw = 0; O.boss.set({ walk: T * 7, bob: Math.abs(Math.sin(T * 7)) * 6, face: { eyes: 'happy', mouth: 'grille' }, prop: 'keys', armR: [0.3, 0.3, 0.3] });
  O.hero.g.visible = true; O.hero.g.position.set(0.3, 0, z); O.hero.g.rotation.y = 0; O.hero.yaw = 0; O.hero.set({ walk: T * 7 + 1, bob: Math.abs(Math.sin(T * 7 + 1)) * 6, turn: z > -0.4 && z < 0.9 ? -1.0 : 0, face: { eyes: 'wide', mouth: 'flat', brows: 'sad' } });
  O.photo.visible = O.photo2.visible = false;
  look(V(0.35, 1.2, z + 2.5), V(-0.1, 0.75, z), 44); return { set: 'office' }; });
sh(10.45, 12.0, (t, d, T) => { R.reset(); roomClock(T); R.door.rotation.y = eo(t / 0.6) * 1.35; R.kenta.g.visible = false;
  look(lerpV(V(-2.9, 1.05, 0.35), V(-2.35, 1.0, 0.35), ease(t / d)), V(0.0, 0.8, -0.6), 52); return { set: 'room' }; });
sh(12.0, 14.2, (t, d, T) => { R.reset(); roomClock(T); const a = lerp(-0.25, 0.25, t / d); look(V(-0.5 + Math.sin(a) * 0.2, lerp(1.75, 1.6, t / d), -0.75 + 0.12), V(-0.5, 0.6, -0.76), 44, a); return { set: 'room', punch: 0.4 * (1 - clamp((t - 0.0) / 0.2)) * (t > 1.3 ? 0 : 1) }; });
// --- N3: часы, парень в углу ноги на столе, телефон ---
sh(14.2, 15.3, (t, d, T) => { R.reset(); R.clock.setTime(10, 13, 14.2 + t * 1.0); look(V(0.15, 1.78, -0.75 - t * 0.1), V(0.15, 1.78, -1.6), 38); return { set: 'room', bloom: 0.4 }; });
sh(15.3, 17.4, (t, d, T) => { R.reset(); roomClock(T); R.kc.position.set(0.75, 0, -1.34); R.kc.rotation.x = 0; FEET(R.kenta, 0.75, -1.16, { prop: 'phone', face: { eyes: 'happy', mouth: 'smile' } });
  const k = ease(t / d); look(lerpV(V(1.6, 1.05, 0.5), V(1.5, 1.0, 0.15), k), V(0.45, 0.72, -1.05), 46); return { set: 'room' }; });
sh(17.4, 19.34, (t, d, T) => { R.reset(); roomClock(T); R.kc.position.set(0.75, 0, -1.34); FEET(R.kenta, 0.75, -1.16, { prop: 'phone', face: { eyes: 'happy', mouth: 'D' }, nod: Math.sin(T * 2) * 0.03 });
  const k = ease(t / d); look(lerpV(V(1.35, 0.95, -0.2), V(1.25, 0.95, -0.4), k), V(0.7, 0.82, -1.1), 40); return { set: 'room' }; });
// --- B1: «Ваша новая работа — ничего» — красная коробка-подарок, внутри пусто ---
sh(19.34, 21.0, (t, d, T) => { R.reset(); roomClock(T); R.door.rotation.y = 1.35; R.boss.g.visible = true; R.boss.g.position.set(-1.1, 0, 0.35); R.boss.yaw = 0.5; R.boss.set({ prop: 'gift', open: io(t, 0.9, 1.4), talk: talkAmt(T, 19.34, 21.0), face: { eyes: 'happy', mouth: 'grille' } });
  R.hero.g.visible = true; R.hero.g.position.set(-0.1, 0, 0.6); R.hero.yaw = -1.3;
  look(lerpV(V(-0.2, 1.05, 1.8), V(-0.35, 1.0, 1.5), ease(t / d)), V(-1.0, 0.75, 0.35), 40); return { set: 'room' }; });
sh(21.0, 22.3, (t, d, T) => { R.reset(); roomClock(T); R.boss.g.visible = true; R.boss.g.position.set(-1.1, 0, 0.35); R.boss.yaw = 0.5; R.boss.set({ prop: 'gift', open: 1, face: { eyes: 'happy', mouth: 'grille' } });
  R.boss.face(cam); R.boss.g.updateMatrixWorld(true); const G = R.boss.props.gift; look(G.localToWorld(V(0.0, 0.78 - t * 0.08, 0.16)), G.localToWorld(V(0, 0.12, 0.0)), 44); return { set: 'room', bloom: 0.3 }; });
sh(22.3, 23.62, (t, d, T) => { R.reset(); roomClock(T); R.clock.setTime(17, 59, 50 + t); R.boss.g.visible = true; R.boss.g.position.set(-1.1, 0, 0.35); R.boss.yaw = 0.5; R.boss.set({ talk: talkAmt(T, 22.3, 23.45), face: { eyes: 'happy', mouth: 'grille' }, armR: [1.2, 0.8, 0.3] });
  look(lerpV(V(-0.3, 1.1, 1.65), V(-0.42, 1.08, 1.4), ease(t / d)), V(-1.05, 0.92, 0.35), 38); return { set: 'room' }; });
// --- N4: «мне за это платят?» ---
sh(23.62, 25.87, (t, d, T) => { R.reset(); roomClock(T); SEAT(R.hero, -0.5, -1.15, { face: { eyes: t > 1.3 ? 'happy' : 'half', mouth: t > 1.3 ? 'D' : 'flat', brows: t > 1.3 ? 'up' : 'focus' }, armL: [0.25, 0.4, 0.8], armR: [0.6, 2.2, 1.0], tilt: t > 1.3 ? 0.1 : 0 });
  const k = eo(t / d); look(lerpV(V(-0.5, 1.05, 0.45), V(-0.5, 1.0, 0.05), k), V(-0.5, 0.88, -1.15), 40); return { set: 'room', punch: t > 1.4 && t < 1.6 ? 0.5 : 0 }; });
// --- N5: «Сначала это рай» — оба в тёмных очках, ноги на столах (сверху) ---
sh(25.87, 27.02, (t, d, T) => { R.reset(); roomClock(T); R.kc.position.set(0.75, 0, -1.34); R.hc.position.set(-0.5, 0, -1.34); FEET(R.kenta, 0.75, -1.16, { shades: 1, prop: 'phone', face: { mouth: 'smile' } }); FEET(R.hero, -0.5, -1.16, { shades: 1, face: { mouth: 'D' }, armL: [1.2, 1.9, 0.4], armR: [1.2, 1.9, 0.4] });
  const k = eo(t / d); look(lerpV(V(0.12, 1.2, 1.55), V(0.12, 1.1, 1.15), k), V(0.12, 0.72, -1.1), 62, lerp(0.06, 0, k)); return { set: 'room', bloom: 0.5, warm: 0.2 }; });
// --- N6: коллеги пялятся; писем нет ---
sh(27.02, 29.6, (t, d, T) => { O.reset(); const z = lerp(-3.2, 0.2, t / d); O.hero.g.visible = true; O.hero.g.position.set(0, 0, z); O.hero.g.rotation.y = 0; O.hero.yaw = 0; O.hero.set({ walk: T * 6.5, bob: Math.abs(Math.sin(T * 6.5)) * 6, face: { eyes: 'dot', mouth: 'frown', brows: 'sad' }, nod: 0.15 });
  for (const [c] of O.seated) { const p = c.g.position; c.yaw = clamp(Math.atan2(0 - p.x, z - p.z) * 0.9, -1.1, 1.1); c.set({ sit: 1, face: { eyes: 'half', mouth: 'flat', brows: 'angry' }, armL: [0.25, 0.4, 0.9], armR: [0.25, 0.4, 0.9] }); }
  look(V(0.1, 1.45, z + 2.4), V(0, 0.75, z - 0.6), 50); return { set: 'office' }; });
sh(29.6, 31.69, (t, d, T) => { O.reset(); O.bigPhone.visible = true; O.bigPhone.position.set(0, 1.1, 0.6); O.bigPhone.rotation.set(-0.05, 0, Math.sin(T * 1.3) * 0.03); 
  const k = ease(t / d); look(lerpV(V(0.05, 1.12, 1.35), V(0.0, 1.1, 1.05), k), V(0, 1.08, 0.6), 36); return { set: 'office' }; });
// --- N7: на старом столе — чужие семейные фото ---
sh(31.69, 34.45, (t, d, T) => { O.reset(); SEAT(O.photoGuy, -1.4, -0.15, { face: { eyes: 'happy', mouth: 'smile' }, armR: [0.3, 0.6, 1.2] }); O.photoGuy.yaw = 0.15;
  O.hero.g.visible = true; O.hero.g.position.set(-0.45, 0, 1.0); O.hero.g.rotation.y = PI - 0.9; O.hero.yaw = 0.0; O.hero.set({ face: { eyes: 'wide', mouth: 'o', brows: 'sad' }, armL: [0.2, 0, 0], armR: [0.2, 0, 0] });
  const k = ease(t / d); look(lerpV(V(-0.95, 1.05, 1.25), V(-1.05, 0.95, 0.95), k), V(-1.2, 0.72, 0.3), lerp(44, 34, k)); return { set: 'office' }; });
// --- N8 + B2: каждую пятницу босс заглядывает: «Как вам новая должность?» ---
sh(34.45, 36.52, (t, d, T) => { R.reset(); roomClock(T); R.cal.draw(7); R.door.rotation.y = eo((t - 0.4) / 0.4) * 0.9; R.boss.g.visible = true; R.boss.g.position.set(-2.0, 0, 0.3); R.boss.yaw = PI / 2 - 0.1; R.boss.set({ face: { eyes: 'happy', mouth: 'grille' }, lean: 0.15, tilt: -0.3 * eo((t - 0.6) / 0.4) });
  SEAT(R.hero, -0.5, -1.15, { face: { eyes: 'half', mouth: 'flat' } }); R.hero.yaw = -0.9;
  look(lerpV(V(0.8, 1.25, 0.9), V(0.6, 1.2, 0.8), ease(t / d)), V(-1.7, 0.9, 0.2), 44); return { set: 'room' }; });
sh(36.52, 37.84, (t, d, T) => { R.reset(); roomClock(T); R.door.rotation.y = 0.9; R.boss.g.visible = true; R.boss.g.position.set(-2.0, 0, 0.3); R.boss.yaw = PI / 2 - 0.25; R.boss.set({ talk: talkAmt(T, 36.52, 37.62), face: { eyes: 'happy', mouth: 'grille' }, lean: 0.15, tilt: -0.3 });
  look(lerpV(V(-1.15, 1.1, 0.65), V(-1.25, 1.08, 0.55), ease(t / d)), V(-1.95, 1.0, 0.3), 38); return { set: 'room', punch: 0.4 * (1 - clamp(t / 0.2)) }; });
// --- N9: парень в углу три года счастлив → фасад ночью ---
sh(37.84, 39.7, (t, d, T) => { R.reset(); roomClock(T); R.kc.position.set(0.75, 0, -1.34); FEET(R.kenta, 0.75, -1.16, { prop: 'phone', face: { eyes: 'happy', mouth: 'D' }, nod: Math.sin(T * 2.2) * 0.04 });
  const k = ease(t / d); look(lerpV(V(0.2, 1.0, 0.0), V(0.4, 0.98, -0.2), k), V(0.75, 0.92, -1.25), 38); return { set: 'room', bloom: 0.45, warm: 0.25 }; });
sh(39.7, 41.44, (t, d, T) => { const k = ease(t / d); look(lerpV(V(-1.0, 6.4, 10), V(0.5, 4.5, 22), k), V(-0.75, 6.6, 2), lerp(30, 46, k)); return { set: 'night', bloom: 0.55 }; });
// --- N10: вы закидываете ноги рядом с ним ---
sh(41.44, 43.2, (t, d, T) => { R.reset(); roomClock(T); R.kc.position.set(0.75, 0, -1.34); R.hc.position.set(-0.5, 0, -1.34); FEET(R.kenta, 0.75, -1.16, { prop: 'phone', face: { eyes: 'happy', mouth: 'smile' } });
  const up = eo((t - 0.2) / 0.6); R.hero.g.visible = true; R.hero.g.position.set(-0.5, 0, -1.05); R.hero.set({ sit: 1 - up, feetUp: up, lean: -0.5 * up, face: { eyes: 'happy', mouth: 'smile' }, armL: [1.2 * up + 0.25, 1.9 * up, 0.4 * up], armR: [1.2 * up + 0.25, 1.9 * up, 0.4 * up] });
  look(lerpV(V(1.55, 0.95, 0.4), V(1.45, 0.92, 0.2), ease(t / d)), V(-0.05, 0.7, -1.0), 50); return { set: 'room' }; });
// --- N11: понедельник: календарь → дверь ---
sh(43.2, 44.3, (t, d, T) => { R.reset(); roomClock(T); const f = eo(t / 0.45); R.cal.draw(28); R.cal.page.visible = f < 1; R.cal.page.rotation.x = f * 2.6; look(V(-1.2, 1.25, -0.75), V(-1.69, 1.25, -0.75), 30); return { set: 'room', punch: 0.4 * (1 - clamp((t - 0.45) / 0.2)) * (t > 0.45 ? 1 : 0) }; });
sh(44.3, 45.38, (t, d, T) => { R.reset(); roomClock(T); R.cal.draw(28); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0); R.sun.visible = false; R.dim(0.3); R.door.rotation.y = 1.35; R.hero.g.visible = true; R.hero.g.position.set(-1.35 + eo(t / 0.5) * 0.25, 0, 0.35); R.hero.yaw = 0.9; R.hero.set({ walk: t < 0.5 ? T * 7 : null, face: { eyes: t > 0.5 ? 'wide' : 'dot', mouth: t > 0.5 ? 'o' : 'smile', brows: t > 0.5 ? 'up' : 'calm' }, prop: 'mug', armR: [0.2, 1.6, 0.6] });
  look(V(0.9, 1.1, 0.9), V(-1.1, 0.9, 0.35), 42); return { set: 'room' }; });
// --- N12: стул задвинут, стол пуст; никто не говорит ---
sh(45.38, 46.84, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.sun.visible = false; R.dim(0.3); const k = io(t, 0.05, 0.5); R.kc.position.set(0.75, 0, lerp(-1.35, -1.0, k)); R.kc.rotation.y = lerp(0.6, 0, k);
  look(V(1.55, 0.95, -0.15), V(0.7, 0.4, -1.1), 44); return { set: 'room', shake: k > 0.95 && t < 0.62 ? 0.3 : 0 }; });
sh(46.84, 48.36, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0); R.sun.visible = false; R.dim(0.3); const k = ease(t / d); look(V(0.75, lerp(1.35, 1.15, k), lerp(-0.45, -0.55, k)), V(0.75, 0.6, -0.78), 40, lerp(0.15, 0, k)); return { set: 'room' }; });
sh(48.36, 50.32, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0); R.sun.visible = false; R.dim(0.35); R.door.rotation.y = 1.35;
  R.hero.g.visible = true; R.hero.g.position.set(-0.25, 0, -0.1); R.hero.yaw = -1.2 + Math.sin(T * 2) * 0.4; R.hero.set({ face: { eyes: 'wide', mouth: 'frown', brows: 'sad' }, prop: 'mug', armR: [0.2, 1.6, 0.6] });
  R.purple.g.visible = R.yellow.g.visible = true; R.purple.g.position.set(-2.3, 0, 0.15); R.yellow.g.position.set(-2.5, 0, 0.6); const aw = io(t, 0.5, 1.0); R.purple.yaw = lerp(-1.5, 1.5, aw) + PI * 0; R.yellow.yaw = lerp(-1.3, 1.6, aw); R.purple.noYaw = R.yellow.noYaw = false; R.purple.set({ face: { eyes: 'half', mouth: 'flat' } }); R.yellow.set({ face: { eyes: 'half', mouth: 'flat' } });
  R.purple.m.rotation.y = R.purple.yaw; R.yellow.m.rotation.y = R.yellow.yaw; R.purple.noYaw = R.yellow.noYaw = true;
  look(lerpV(V(1.2, 1.15, 1.65), V(1.05, 1.1, 1.45), ease(t / d)), V(-1.0, 0.85, 0.1), 50); return { set: 'room' }; });
// --- N13: закон не позволяет уволить… но не запрещает сделать несчастным ---
sh(50.32, 52.62, (t, d, T) => { CO.reset(); const k = ease(t / d); look(lerpV(V(1.55, 1.25, -0.35), V(1.4, 1.2, -0.65), k), V(1.35, 1.17, -1.1), 36); return { set: 'corr', bloom: 0.45 }; });
sh(52.62, 54.71, (t, d, T) => { CO.reset(); CO.boss.g.visible = true; CO.boss.g.position.set(-0.2, 0, -0.6); CO.boss.yaw = 0.35; CO.boss.set({ face: { eyes: 'happy', mouth: 'grille' }, armR: [1.0, 1.6, 0.9], armL: [0.25, -0.1, 0] }); CO.cat.paw.rotation.z = Math.sin(T * 5) * 0.5;
  const k = ease(t / d); look(lerpV(V(0.6, 1.15, 1.9), V(0.45, 1.12, 1.5), k), V(0.08, 1.1, -0.9), 46); return { set: 'corr', bloom: 0.45 }; });
// --- N14: выключает WORK и FRIENDS → ждёт ---
sh(54.71, 56.56, (t, d, T) => { CO.reset(); for (const [n, at] of [['WORK', 0.6], ['FRIENDS', 1.15]]) { const k = io(t, at, at + 0.12); CO.sw[n].lev.rotation.x = lerp(-0.5, 0.5, k); if (k > 0.5) CO.sw[n].led.material.color.setHex(0x601010); }
  look(V(0.3, 1.35, -0.2), V(0.25, 1.33, -1.05), 42); return { set: 'corr', bloom: 0.45, punch: (t > 0.6 && t < 0.75) || (t > 1.15 && t < 1.3) ? 0.35 : 0 }; });
sh(56.56, 57.4, (t, d, T) => { CO.reset(); for (const n of ['WORK', 'FRIENDS']) { CO.sw[n].lev.rotation.x = 0.5; CO.sw[n].led.material.color.setHex(0x601010); } CO.boss.g.visible = true; CO.boss.g.position.set(-0.45, 0, -0.55); CO.boss.yaw = 0.2; CO.boss.set({ face: { eyes: 'happy', mouth: 'grille' }, behind: 1 }); CO.cat.paw.rotation.z = Math.sin(T * 5) * 0.5;
  look(lerpV(V(-0.1, 1.15, 0.6), V(-0.2, 1.12, 0.4), ease(t / d)), V(-0.45, 1.0, -0.55), 36); return { set: 'corr' }; });
// --- N15 + финал: герой один, свет гаснет, стул пустой у соседнего стола; дверь закрывается ---
sh(57.4, 60.0, (t, d, T) => { R.reset(); roomClock(T); R.kdShoes.visible = true; R.kc.position.set(0.75, 0, -1.0); R.sun.visible = false; const dk = io(t, 0.2, 1.6); R.dim(0.35 + dk * 0.55);
  SEAT(R.hero, -0.5, -1.15, { face: { eyes: 'wide', mouth: 'flat', brows: 'sad' }, armL: [0.25, 0.4, 0.8], armR: [0.25, 0.4, 0.8] }); R.door.rotation.y = lerp(1.0, 0.0, io(t, 1.75, 2.15));
  const k = ease(t / 1.8); look(lerpV(V(-0.4, 1.0, 0.0), V(-2.9, 1.15, 0.35), k), lerpV(V(-0.5, 0.85, -1.15), V(0.0, 0.8, -0.7), k), lerp(36, 50, k)); return { set: 'room', dark: io(t, 2.1, 2.4) * 0.85, punch: t > 2.12 && t < 2.3 ? 0.6 : 0 }; });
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
function hookText(T) { // 0–3 с: текст-хук сверху (не закрывает лица)
  const a1 = T < 2.9 ? 1 : 1 - (T - 2.9) / 0.2;
  plate('ОН СИДЕЛ ТУТ', 270, 96, '#FFFFFF', '#D8232A', -0.03, a1, lerp(1.4, 1, eo(T / 0.16)));
  if (T > 0.6) plate('3 ГОДА…', 395, 110, '#FFE14A', '#17120e', 0.02, a1, lerp(1.5, 1, eo((T - 0.6) / 0.16)));
  if (T > 1.55) plate('…А ПОТОМ ИСЧЕЗ', 525, 92, '#FFFFFF', '#17120e', -0.02, a1, lerp(1.5, 1, eo((T - 1.55) / 0.16))); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
const resolve = v => typeof v === 'function' ? v() : v;
window.frame = (T, q = 0.92) => {
  let i = SHOT.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = SHOT.length - 1; const s = SHOT[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  const o = s.f(t, d, T);
  if (o.shake) { const a = o.shake * 0.02; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  SPRITES.forEach(c => c.face(cam)); renderer.render(SETS[o.set].sc, cam);
  if (o.punch > 0) { const z = 1 + o.punch * 0.06; X.drawImage(glc, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(glc, 0, 0, 1080, 1920);
  if (o.whip > 0) { TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0); X.globalAlpha = 0.18; for (let k = 1; k <= 6; k++) X.drawImage(TMP, k * 40 * o.whip, 0); X.globalAlpha = 1; }
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.3; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.warm) { X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = o.warm; X.fillStyle = '#FFB040'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.dark) { X.fillStyle = `rgba(4,6,20,${o.dark})`; X.fillRect(0, 0, 1080, 1920); }
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.06; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 560, 540, 960, 1350); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,30,0.42)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  if (i > 0 && t < 0.06) { X.fillStyle = `rgba(255,255,255,${0.22 * (1 - t / 0.06)})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.hook && !window.NOSUB) hookText(T);
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = SETS; window.CAM = cam;
window.ready = true;
