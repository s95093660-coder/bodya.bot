// 3D-декорации «Колокольчика»: тун-шейдинг + тёмный контур, как в оригинале. Единица — метр (персонаж ≈ 1 м).
import * as THREE from './vendor/three.module.min.js';
import { R, canvasTex } from './tex.js';
import { person } from './chars.js';
const PI = Math.PI; let sd = 500; const rnd = () => R(sd++);
export const INKC = 0x1A1418;
// ---------- материалы ----------
const GRAD = (() => { const d = new Uint8Array([125, 125, 125, 255, 180, 180, 180, 255, 228, 228, 228, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, map, o = {}) => new THREE.MeshToonMaterial({ color, map: map || null, gradientMap: GRAD, ...o });
const INKM = new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
export function outline(m, w = 0.012) { // обратная «оболочка» чуть больше объекта
  m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, s = new THREE.Vector3(), c = new THREE.Vector3(); b.getSize(s); b.getCenter(c);
  const o = new THREE.Mesh(m.geometry, INKM); o.scale.set((s.x + 2 * w) / Math.max(s.x, 1e-4), (s.y + 2 * w) / Math.max(s.y, 1e-4), (s.z + 2 * w) / Math.max(s.z, 1e-4));
  o.position.copy(c).multiply(new THREE.Vector3(1 - o.scale.x, 1 - o.scale.y, 1 - o.scale.z)); m.add(o); return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, ow = 0.012) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (ow) outline(m, ow); return m; }
export function cyl(r1, r2, h, mat, n = 16, ow = 0.01) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat); m.castShadow = m.receiveShadow = true; if (ow) outline(m, ow); return m; }
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
// ---------- текстуры ----------
const hexA = (c, a) => { const n = new THREE.Color(c); return `rgba(${n.r * 255 | 0},${n.g * 255 | 0},${n.b * 255 | 0},${a})`; };
export const siding = (base, rep = [1, 1]) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y + 13, w, 3); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(0, y, w, 3); } for (let i = 0; i < 400; i++) { x.fillStyle = hexA(rnd() < 0.5 ? '#000' : '#fff', 0.04); x.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 40, 1); } }, { rep });
export const shingles = (base, rep = [1, 1]) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) { const v = (rnd() - 0.5) * 0.25; x.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`; x.fillRect(c * 30 + (r % 2) * 15, r * 16, 28, 14); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(c * 30 + (r % 2) * 15, r * 16 + 13, 30, 3); x.fillRect(c * 30 + (r % 2) * 15, r * 16, 2, 16); } }, { rep });
export const planks = (base, rep = [1, 1], n = 8) => canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < n; i++) { const c = new THREE.Color(base).offsetHSL(0, 0, (rnd() - 0.5) * 0.07); x.fillStyle = '#' + c.getHexString(); x.fillRect(i * w / n, 0, w / n, h); for (let k = 0; k < 8; k++) { x.strokeStyle = 'rgba(40,15,8,0.18)'; x.lineWidth = 1; x.beginPath(); const x0 = i * w / n + rnd() * w / n; x.moveTo(x0, 0); for (let Y = 0; Y <= h; Y += 16) x.lineTo(x0 + Math.sin(Y * 0.05 + k) * 1.5, Y); x.stroke(); } x.fillStyle = 'rgba(20,8,4,0.6)'; x.fillRect(i * w / n, 0, 2, h); x.fillRect(i * w / n, rnd() * h, w / n, 2); } }, { rep });
export const wallpaper = (base, flower, rep = [1, 1]) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = i * 64 + (j % 2) * 32 + 16, py = j * 64 + 20; x.strokeStyle = 'rgba(110,170,120,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py + 4); x.lineTo(px, py + 22); x.stroke(); x.fillStyle = 'rgba(110,170,120,0.8)'; x.beginPath(); x.ellipse(px + 5, py + 15, 5, 2.5, -0.5, 0, 7); x.fill(); x.fillStyle = flower; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(px - 2, py - 2, 2.5, 0, 7); x.fill(); }
  for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(i * 64 + 60, 0, 3, h); } }, { rep });
export const grassTex = (base, tip, rep = [1, 1]) => canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = hexA(rnd() < 0.5 ? '#000' : tip, 0.08); x.beginPath(); x.arc(rnd() * w, rnd() * h, 20 + rnd() * 60, 0, 7); x.fill(); }
  for (let i = 0; i < 2600; i++) { const X = rnd() * w, Y = rnd() * h, l = 5 + rnd() * 9; x.strokeStyle = rnd() < 0.35 ? hexA('#000', 0.3) : hexA(tip, 0.55 + rnd() * 0.4); x.lineWidth = 1.4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (rnd() - 0.5) * 5, Y - l); x.stroke(); } }, { rep });
export const snowTex = (rep = [1, 1], tint = '#E8EEFF') => canvasTex(512, 512, (x, w, h) => { x.fillStyle = tint; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.fillStyle = hexA(rnd() < 0.6 ? '#8A9AD8' : '#ffffff', 0.12); x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 70, 12 + rnd() * 30, 0, 0, 7); x.fill(); }
  for (let i = 0; i < 220; i++) { x.strokeStyle = hexA('#7A8AC8', 0.25); x.lineWidth = 1.5; const X = rnd() * w, Y = rnd() * h; x.beginPath(); x.ellipse(X, Y, 5, 3, 0, 0, 7); x.stroke(); } for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } }, { rep });
export const soilTex = (rep = [1, 1]) => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8A4412'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { const r = 3 + rnd() * 12, X = rnd() * w, Y = rnd() * h; x.fillStyle = 'rgba(40,15,5,0.5)'; x.beginPath(); x.ellipse(X + 2, Y + 3, r, r * 0.7, 0, 0, 7); x.fill(); x.fillStyle = rnd() < 0.5 ? '#A85A22' : '#7A3A10'; x.beginPath(); x.ellipse(X, Y, r, r * 0.7, rnd() * 3, 0, 7); x.fill(); } }, { rep });
export const clayTex = (rep = [1, 1]) => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#B85A22'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { const r = 2 + rnd() * 7; x.fillStyle = rnd() < 0.5 ? '#D9803A' : '#7A2E0E'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r, r * 0.8, 0, 0, 7); x.fill(); } for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(60,20,5,0.3)'; x.lineWidth = 2; x.beginPath(); const X = rnd() * w; x.moveTo(X, 0); x.lineTo(X + (rnd() - 0.5) * 40, h); x.stroke(); } }, { rep });
export const quiltTex = () => canvasTex(512, 512, (x, w, h) => { const C = ['#E07A2A', '#C8302A', '#4FA040', '#3A6AC0', '#8A4AA0', '#E8C040', '#E890A8']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = C[(i * 3 + j * 5) % 7]; x.fillRect(i * 64, j * 64, 64, 64); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.setLineDash([4, 4]); x.strokeRect(i * 64 + 4, j * 64 + 4, 56, 56); x.setLineDash([]); } });
export const ringsTex = (cols) => canvasTex(512, 512, (x, w, h) => { x.clearRect(0, 0, w, h); cols.forEach((c, i) => { const k = 1 - i / cols.length; x.fillStyle = c; x.beginPath(); x.arc(256, 256, 250 * k, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.2)'; x.lineWidth = 3; x.stroke(); }); }, { srgb: true });
export function textTex(fn, w = 512, h = 640) { return canvasTex(w, h, fn); }
const glowT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export function glowSprite(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.set(size, size, 1); return s; }
// небо-градиент
export function skyDome(stops, stars = 0) {
  const t = canvasTex(512, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < stars; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`; x.fillRect(rnd() * w, rnd() * h * 0.45, 1.5, 1.5); } }, { aniso: 1 });
  t.wrapS = THREE.ClampToEdgeWrapping; const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); m.renderOrder = -10; return m;
}
// ---------- объекты ----------
const WOOD = toon(0x8A5A3A, planks('#8A5A3A', [1, 1], 3)), WOODD = toon(0x5A3626);
export function bellPost(o = {}) { // столбик ~2.3 м, колокол на кронштейне справа (+x)
  const g = new THREE.Group();
  const p = box(0.16, 2.3, 0.16, WOOD, 0, 1.15, 0, 0.012); g.add(p);
  g.add(box(0.75, 0.12, 0.12, WOOD, 0.3, 2.0, 0, 0.01)); g.add(box(0.1, 0.3, 0.08, WOODD, 0.14, 1.82, 0, 0.008));
  const roofM = toon(0x7A4E3A, shingles('#7A4E3A', [1, 1]));
  for (const s of [-1, 1]) { const r = box(1.0, 0.04, 0.42, roofM, 0.28, 2.42, s * 0.17, 0.01); r.rotation.x = s * 0.55; g.add(r); }
  if (o.snow) { const sm = toon(0xF2F6FF); for (const s of [-1, 1]) { const r = box(1.04, 0.06, 0.4, sm, 0.28, 2.48, s * 0.16, 0.008); r.rotation.x = s * 0.55; g.add(r); } }
  // колокол (тело вращения)
  const prof = []; for (let i = 0; i <= 12; i++) { const k = i / 12; prof.push(new THREE.Vector2(0.03 + 0.11 * Math.pow(k, 1.6) + (k > 0.85 ? (k - 0.85) * 0.5 : 0), -k * 0.26)); }
  const bellM = toon(0xF0B440, null, { emissive: 0x4A2C00 });
  prof.reverse(); const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), bellM); bell.castShadow = true; const bo = new THREE.Mesh(bell.geometry, INKM); bo.scale.setScalar(1.06); bell.add(bo);
  const pivot = new THREE.Group(); pivot.position.set(0.55, 1.94, 0); pivot.add(bell); g.add(pivot);
  const clap = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), toon(0x4a3010)); clap.position.y = -0.27; bell.add(clap);
  // верёвка в красно-белую спираль
  const ropeT = canvasTex(32, 128, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#F4EDE8' : '#D8333A'; x.beginPath(); x.moveTo(0, i * 16); x.lineTo(w, i * 16 + 8); x.lineTo(w, i * 16 + 24); x.lineTo(0, i * 16 + 16); x.fill(); } }, { rep: [1, 20] });
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.55, 1.7, 0), new THREE.Vector3(0.35, 1.0, 0.02), new THREE.Vector3(0.12, 0.3, 0.04), new THREE.Vector3(0.08, -0.4, 0.05)]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.012, 6), toon(0xffffff, ropeT)); g.add(rope);
  if (o.plaque !== false) { const pt = textTex((x, w, h) => { x.fillStyle = '#E8D6B0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a4030'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#1A1418'; x.textAlign = 'center'; x.font = 'bold 70px Georgia'; x.fillText('S. HOLT', w / 2, h * 0.48); x.font = '44px Georgia'; x.fillText('1849 – 1894', w / 2, h * 0.8); }, 512, 256);
    const pl = box(0.3, 0.15, 0.01, toon(0xffffff, pt), 0, 1.25, 0.09, 0.006); g.add(pl); }
  return { g, pivot, bell, set(swing) { pivot.rotation.z = swing; } };
}
export function house(o = {}) { // w ширина (x), d глубина, h высота стен; фасад к +z
  const { w = 4, d = 4, h = 3, col = '#4C93D6', roof = '#5A4A6A', lit = [], snow = 0, trim = 0xF2EEE6, wins = [[-0.25, 0.55], [0.25, 0.55]], door = 0, porch = 0 } = o;
  const g = new THREE.Group(); const wm = toon(0xffffff, siding(col, [w / 1.2, h / 1.2]));
  g.add(box(w, h, d, wm, 0, h / 2, 0, 0.02));
  const rh = w * 0.42, sl = Math.hypot(w / 2, rh), ang = Math.atan2(rh, w / 2), rm = toon(0xffffff, shingles(roof, [3, 2]));
  for (const s of [-1, 1]) { const r = box(sl + 0.25, 0.1, d + 0.3, rm, s * w / 4, h + rh / 2, 0, 0.02); r.rotation.z = -s * ang; g.add(r); if (snow) { const sn = box(sl + 0.26, 0.08, d + 0.32, toon(0xF2F6FF), s * w / 4 + s * 0.02, h + rh / 2 + 0.08, 0, 0.012); sn.rotation.z = -s * ang; g.add(sn); } }
  const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, rh); gab.closePath();
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), wm); gm.position.set(0, h, s * d / 2); if (s < 0) gm.rotation.y = PI; g.add(gm); }
  const lights = [];
  wins.forEach(([u, v], i) => { const ww = w * 0.16, wh = h * 0.3, on = lit[i];
    const fr = box(ww + 0.12, wh + 0.12, 0.06, toon(trim), u * w, v * h, d / 2 + 0.02, 0.01); g.add(fr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), on ? new THREE.MeshBasicMaterial({ color: 0xFFC870, toneMapped: false }) : toon(0x1E2A5A)); gl.position.set(u * w, v * h, d / 2 + 0.056); g.add(gl);
    g.add(box(0.03, wh, 0.02, toon(trim), u * w, v * h, d / 2 + 0.06, 0)); g.add(box(ww, 0.03, 0.02, toon(trim), u * w, v * h, d / 2 + 0.06, 0));
    if (on) { const s = glowSprite(0xFFB060, ww * 4); s.position.set(u * w, v * h, d / 2 + 0.2); g.add(s); lights.push(s); } });
  if (door !== false && door !== null) { g.add(box(w * 0.17, h * 0.5, 0.05, toon(0x3A2A30), door * w, h * 0.25, d / 2 + 0.02, 0.01)); }
  if (porch) { const pd = 1.4; g.add(box(w, 0.18, pd, toon(0xffffff, planks('#8A5A3A', [4, 1])), 0, 0.09, d / 2 + pd / 2, 0.012));
    g.add(box(w + 0.2, 0.1, pd + 0.2, toon(trim), 0, h * 0.72, d / 2 + pd / 2, 0.012)); for (const px of [-w / 2 + 0.1, w / 2 - 0.1, -w * 0.15, w * 0.15]) g.add(box(0.1, h * 0.72, 0.1, toon(trim), px, h * 0.36, d / 2 + pd - 0.05, 0.008)); }
  return { g, lights };
}
export function fence(len, h = 0.8, col = 0xF2EEE6, step = 0.16) {
  const g = new THREE.Group(), m = toon(col); const n = Math.floor(len / step);
  const pg = new THREE.BoxGeometry(0.08, h, 0.03); const im = new THREE.InstancedMesh(pg, m, n); const io = new THREE.InstancedMesh(pg, INKM, n); const M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { M.makeTranslation(-len / 2 + i * step, h / 2, 0); im.setMatrixAt(i, M); M.multiply(new THREE.Matrix4().makeScale(1.3, 1.04, 1.6)); io.setMatrixAt(i, M); }
  im.castShadow = true; g.add(im, io); g.add(box(len, 0.06, 0.03, m, 0, h * 0.72, -0.03, 0.008), box(len, 0.06, 0.03, m, 0, h * 0.28, -0.03, 0.008)); return g;
}
export function pine(s = 1, col = 0x1F4A3A, snow = 0) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s * (1 - i * 0.22), 0.9 * s, 8), toon(col)); c.position.y = s * (0.6 + i * 0.45); c.castShadow = true; outline(c, 0.02 * s); g.add(c); if (snow) { const sc = new THREE.Mesh(new THREE.ConeGeometry(0.3 * s * (1 - i * 0.22), 0.4 * s, 8), toon(0xF2F6FF)); sc.position.y = s * (0.85 + i * 0.45); g.add(sc); } } g.add(cyl(0.06 * s, 0.08 * s, 0.4 * s, toon(0x4A2E22), 6, 0)); return g; }
export function coffin(o = {}) { // вдоль z, длина 2; открытый
  const g = new THREE.Group(), m = toon(0xE8C88A, planks('#E8C88A', [2, 1], 4)), lin = toon(0xB9A6D8, canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#C9B8E8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,70,140,0.35)'; x.lineWidth = 3; for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 24, 0); x.lineTo(i * 24 + h, h); x.moveTo(i * 24 + h, 0); x.lineTo(i * 24, h); x.stroke(); } for (let i = 0; i < 40; i++) { x.fillStyle = '#fff'; x.beginPath(); x.arc((i % 8) * 34 + 10, (i / 8 | 0) * 52 + 20, 3, 0, 7); x.fill(); } }, { rep: [2, 4] }));
  const L = o.len || 2.0, W = 0.75, H = 0.4;
  g.add(box(W, 0.05, L, m, 0, 0.025, 0, 0.012)); const bot = plane(W - 0.08, L - 0.08, lin); bot.rotation.x = -PI / 2; bot.position.y = 0.055; g.add(bot);
  for (const s of [-1, 1]) { g.add(box(0.05, H, L, m, s * W / 2, H / 2, 0, 0.012)); g.add(box(W, H, 0.05, m, 0, H / 2, s * L / 2, 0.012)); const li = plane(L - 0.1, H - 0.06, lin); li.rotation.y = s * PI / 2; li.position.set(-s * (W / 2 - 0.03), H / 2, 0); g.add(li); }
  return g;
}
export function rockingChair() { const g = new THREE.Group(), m = toon(0x4A2A1E); g.add(box(0.5, 0.05, 0.5, m, 0, 0.45, 0, 0.01)); g.add(box(0.5, 0.75, 0.05, m, 0, 0.85, -0.23, 0.01)); for (const s of [-1, 1]) { for (const z of [-0.2, 0.2]) g.add(box(0.04, 0.42, 0.04, m, s * 0.22, 0.24, z, 0.006)); const rk = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.025, 6, 30, 0.6), m); rk.rotation.set(0, PI / 2, -PI / 2 - 0.3); rk.position.set(s * 0.22, 1.21, 0); outline(rk, 0.01); g.add(rk); g.add(box(0.04, 0.04, 0.45, m, s * 0.24, 0.68, 0, 0.006)); } return g; }
export function lantern(c = 0xFFB060) { const g = new THREE.Group(); g.add(box(0.12, 0.18, 0.12, new THREE.MeshBasicMaterial({ color: 0xFFD490, toneMapped: false }), 0, 0.09, 0, 0.01)); g.add(box(0.15, 0.03, 0.15, toon(0x3a2a20), 0, 0.2, 0, 0.006)); const s = glowSprite(c, 0.9); s.position.y = 0.1; g.add(s); const L = new THREE.PointLight(c, 1.6, 3.5, 1.6); L.position.y = 0.2; g.add(L); return g; }
// ---------- персонаж-спрайт (рисуется chars.js) ----------
export const SPRITES = [];
export function sprite(id, h = 1.15) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 1024; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(h * 0.75, h); geo.translate(0, h / 2 - h * 24 / 1024, 0);
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; const g = new THREE.Group(); g.add(m);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(h * 0.16, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.7, 1); g.add(sh);
  let key = '', lie = 0;
  const o = { g, m, sh, mat, face(cam) { if (lie || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); m.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y, 0); }, set(P = {}, cam, tint = 0xffffff) { const k = JSON.stringify(P, (kk, v) => typeof v === 'function' ? String(v) : v); if (k !== key) { key = k; x.clearRect(0, 0, 768, 1024); person(x, id, 384, 1000, 2.9, { ...P, noShadow: 1 }); t.needsUpdate = true; } mat.color.set(tint); lie = P.lie ? 1 : 0; } };
  SPRITES.push(o); return o;
}
// снегопад вокруг камеры
export function snow(n = 1500, r = 12) {
  const pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) base.push([(rnd() - 0.5) * 2 * r, rnd() * 8, (rnd() - 0.5) * 2 * r, 0.3 + rnd() * 0.7, rnd() * 6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, map: glowT, transparent: true, depthWrite: false, toneMapped: false })); pts.frustumCulled = false;
  return { pts, set(t, c) { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = c.x + b[0] + Math.sin(t * 0.8 + b[4]) * 0.3; pos[i * 3 + 1] = ((b[1] - t * b[3] * 0.9) % 8 + 8) % 8 - 1; pos[i * 3 + 2] = c.z + b[2]; } geo.attributes.position.needsUpdate = true; } };
}
