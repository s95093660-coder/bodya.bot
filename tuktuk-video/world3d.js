// Мир «Линии Тук-Тук»: каньон, пути с зазорами, эстакады, вокзал, поезда, закатный арочный мост.
import * as THREE from './vendor/three.module.min.js';
import { R, canvasTex, wood } from './tex.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
let sd = 100; const rnd = () => R(sd++);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const cyl = (r1, r2, h, m, n = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.castShadow = c.receiveShadow = true; return c; };

// ---------- текстуры ----------
// слоистый песчаник: волнистые полосы
export function strata(pal, w = 1024, h = 1024, rep = [1, 1], streak = 0.5) {
  return canvasTex(w, h, (x) => {
    let y = 0, k = 0; while (y < h) { const bh = 4 + rnd() * 26; x.fillStyle = pal[(k++ * 7 + (rnd() * 3 | 0)) % pal.length]; x.beginPath(); x.moveTo(0, y);
      const ph = rnd() * 6, a = 3 + rnd() * 8; for (let X = 0; X <= w; X += 16) x.lineTo(X, y + Math.sin(X / w * PI * 2 * 2 + ph) * a);
      for (let X = w; X >= 0; X -= 16) x.lineTo(X, y + bh + Math.sin(X / w * PI * 2 * 2 + ph + 0.4) * a); x.fill(); y += bh * 0.85; }
    for (let i = 0; i < 2600 * streak; i++) { const yy = rnd() * h, xx = rnd() * w, l = 20 + rnd() * 160; x.strokeStyle = rnd() < 0.5 ? `rgba(255,230,190,${0.06 + rnd() * 0.14})` : `rgba(40,10,30,${0.06 + rnd() * 0.16})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + l / 2, yy + (rnd() - 0.5) * 6, xx + l, yy + (rnd() - 0.5) * 4); x.stroke(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(30,5,10,${0.05 + rnd() * 0.12})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 90, 4 + rnd() * 14, (rnd() - 0.5) * 0.2, 0, 7); x.fill(); }
  }, { rep });
}
export const RED = ['#E8742A', '#C9471C', '#8C2A1A', '#F09A4A', '#D85A24', '#B23A1C', '#F4B060', '#A8301A'];
const BLUE = ['#2B3FC0', '#3A4FD8', '#24309A', '#4A3AB0', '#5A2E9A', '#3050C8', '#6A4AC0', '#1E2A88'];
const pebbleTex = (rep) => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#8a5a44'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { const r = 4 + rnd() * 11, c = ['#b07a5c', '#9a6a52', '#c89a78', '#7a5444', '#a89890', '#d0b090', '#6a4a40'][rnd() * 7 | 0]; const X = rnd() * w, Y = rnd() * h;
    x.fillStyle = 'rgba(30,15,10,0.45)'; x.beginPath(); x.ellipse(X + 2, Y + 3, r, r * 0.75, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, r, r * 0.75, rnd() * 3, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,240,220,0.25)'; x.beginPath(); x.ellipse(X - r * 0.3, Y - r * 0.3, r * 0.4, r * 0.25, 0, 0, 7); x.fill(); }
}, { rep });
const sandTex = (rep, base = '#E0884A') => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(150,60,20,0.10)' : 'rgba(255,200,140,0.12)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 20 + rnd() * 80, 0, 7); x.fill(); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(110,40,15,0.25)' : 'rgba(255,220,170,0.25)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
}, { rep });
const planks = (rep, base = '#B8683A', dark = '#5a2a14') => canvasTex(512, 512, (x, w, h) => {
  const n = 8; for (let i = 0; i < n; i++) { const c = new THREE.Color(base).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); x.fillStyle = '#' + c.getHexString(); x.fillRect(0, i * h / n, w, h / n);
    for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(60,20,8,${0.08 + rnd() * 0.15})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const y0 = i * h / n + rnd() * h / n; x.moveTo(0, y0); for (let X = 0; X <= w; X += 32) x.lineTo(X, y0 + Math.sin(X * 0.02 + k) * 2); x.stroke(); }
    x.fillStyle = dark; x.fillRect(0, i * h / n, w, 3); const cut = rnd() * w; x.fillRect(cut, i * h / n, 3, h / n); }
}, { rep });
const brick = (rep) => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#d8c0a8'; x.fillRect(0, 0, w, h); const bh = 16, bw = 46;
  for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) { const v = (rnd() - 0.5) * 40; x.fillStyle = `rgb(${178 + v},${78 + v * 0.5},${58 + v * 0.4})`; x.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4); }
}, { rep });
function textTex(lines, { w = 1024, h = 256, bg = '#F2E6D0', fg = '#B8241C', font = 'bold 110px Georgia, serif', border = '#1E2E6A' } = {}) {
  return canvasTex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (border) { x.strokeStyle = border; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => { x.fillStyle = l.c || fg; x.font = l.f || font; x.fillText(l.t, w / 2, h * (i + 0.5) / lines.length + (l.dy || 0)); }); });
}
const glow = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export const puff = canvasTex(128, 128, (x) => { for (let i = 0; i < 9; i++) { const X = 30 + rnd() * 68, Y = 30 + rnd() * 68, r = 18 + rnd() * 18; const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });

// ---------- небо ----------
function skyTex(sunset) {
  return canvasTex(2048, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h * 0.5);
    if (!sunset) { g.addColorStop(0, '#2A62D0'); g.addColorStop(0.55, '#4F97EC'); g.addColorStop(0.9, '#78A8EE'); g.addColorStop(1, '#9ABCEE'); }
    else { g.addColorStop(0, '#5A4AA8'); g.addColorStop(0.45, '#C878A8'); g.addColorStop(0.8, '#F4A070'); g.addColorStop(1, '#FFE0A0'); }
    x.fillStyle = g; x.fillRect(0, 0, w, h * 0.5); x.fillStyle = sunset ? '#FFE0A0' : '#9ABCEE'; x.fillRect(0, h * 0.5, w, h * 0.5);
    for (let i = 0; i < 90; i++) { const cx = rnd() * w, cy = h * (0.18 + rnd() * 0.28), s = 30 + rnd() * 70 * (1 - (cy / h - 0.18) * 1.6);
      for (let k = 0; k < 7; k++) { const X = cx + (rnd() - 0.5) * s * 3.2, Y = cy + (rnd() - 0.5) * s * 0.6, r = s * (0.5 + rnd() * 0.6);
        const gg = x.createRadialGradient(X, Y - r * 0.2, 0, X, Y, r); if (sunset) { gg.addColorStop(0, 'rgba(255,210,190,0.9)'); gg.addColorStop(0.7, 'rgba(230,140,150,0.6)'); gg.addColorStop(1, 'rgba(200,120,160,0)'); }
        else { gg.addColorStop(0, 'rgba(255,255,255,0.95)'); gg.addColorStop(0.6, 'rgba(240,244,252,0.8)'); gg.addColorStop(1, 'rgba(200,215,240,0)'); } x.fillStyle = gg; x.beginPath(); x.ellipse(X, Y, r * 1.3, r * 0.75, 0, 0, 7); x.fill(); } }
    if (sunset) { const sg = x.createRadialGradient(w * 0.5, h * 0.49, 0, w * 0.5, h * 0.49, 260); sg.addColorStop(0, 'rgba(255,250,220,1)'); sg.addColorStop(0.15, 'rgba(255,230,160,0.9)'); sg.addColorStop(1, 'rgba(255,180,120,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h); }
  }, { aniso: 4 });
}
export function buildSky(scene) {
  const day = skyTex(false), dusk = skyTex(true); day.wrapS = dusk.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshBasicMaterial({ map: day, side: THREE.BackSide, fog: false, depthWrite: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), m); s.renderOrder = -10; scene.add(s);
  return { s, set(sunset, cam) { m.map = sunset ? dusk : day; s.position.copy(cam.position); s.rotation.y = sunset ? 0.25 : 0; } };
}

// ---------- путь ----------
const RAIL_GAUGE = 0.72;
function railGeo() { // профиль рельса, длина 1 вдоль z, низ на y=0
  const g = [new THREE.BoxGeometry(0.15, 0.025, 1).translate(0, 0.0125, 0), new THREE.BoxGeometry(0.035, 0.09, 1).translate(0, 0.07, 0), new THREE.BoxGeometry(0.075, 0.045, 1).translate(0, 0.135, 0)];
  return mergeGeos(g);
}
function mergeGeos(gs) {
  let pos = [], nor = [], uv = [], idx = [], off = 0;
  for (const g of gs) { const ng = g.index ? g : g; const p = ng.attributes.position.array, n = ng.attributes.normal.array, u = ng.attributes.uv.array; pos.push(...p); nor.push(...n); uv.push(...u); for (const i of ng.index.array) idx.push(i + off); off += p.length / 3; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx); return out;
}
export const RAILGEO = railGeo();
// opts: z0, z1, seg (длина звена), gap, bed: 'ballast'|'deck', pebbles: [za, zb]
export function makeTrack(o) {
  const g = new THREE.Group(), L = o.z0 - o.z1;
  const railM = std(0x7a5a48, { roughness: 0.45, metalness: 0.5, emissive: 0x000000 });
  const headM = std(0xb8aca4, { roughness: 0.3, metalness: 0.7, emissive: 0x000000 });
  // звенья рельсов
  const nSeg = Math.ceil(L / o.seg), rails = new THREE.InstancedMesh(RAILGEO, railM, nSeg * 2); rails.castShadow = rails.receiveShadow = true; g.add(rails);
  const m = new THREE.Matrix4();
  const tr = { g, railM, headM, rails, nSeg, gap: o.gap || 0, setGap(gw) { this.gap = gw; for (let i = 0; i < nSeg; i++) for (const s of [-1, 1]) { const zc = o.z0 - (i + 0.5) * o.seg; m.compose(V(s * RAIL_GAUGE, 0.16, zc), new THREE.Quaternion(), V(1, 1, o.seg - gw)); rails.setMatrixAt(i * 2 + (s > 0), m); } rails.instanceMatrix.needsUpdate = true; },
    heat(k, col) { railM.emissive.set(col); railM.emissiveIntensity = k; headM.emissive.set(col); headM.emissiveIntensity = k * 1.2; } };
  tr.setGap(o.gap || 0);
  // шпалы
  const sp = 0.62, nS = Math.floor(L / sp), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.14, 0.24), std(0xffffff, { map: wood('#6a4530', '#2a1810', [1, 0.3]), roughness: 0.9 }), nS);
  sl.castShadow = sl.receiveShadow = true; for (let i = 0; i < nS; i++) { m.compose(V((rnd() - 0.5) * 0.04, 0.09, o.z0 - i * sp), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (rnd() - 0.5) * 0.03, 0)), V(1, 1, 1)); sl.setMatrixAt(i, m); sl.setColorAt(i, new THREE.Color().setHSL(0.06, 0.3, 0.5 + rnd() * 0.25)); } g.add(sl);
  // накладки на стыках
  const fp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.07, 0.5), std(0x4a3a34, { roughness: 0.6, metalness: 0.4 }), nSeg * 4);
  for (let i = 0; i < nSeg; i++) for (const s of [-1, 1]) for (const q of [-1, 1]) { m.makeTranslation(s * RAIL_GAUGE + q * 0.03, 0.23, o.z0 - i * o.seg); fp.setMatrixAt(i * 4 + (s > 0) * 2 + (q > 0), m); } g.add(fp);
  if (o.bed === 'ballast') {
    const bedG = new THREE.BoxGeometry(3.4, 0.25, L); const bed = new THREE.Mesh(bedG, std(0xffffff, { map: pebbleTex([1.5, L / 3]), roughness: 1 })); bed.position.set(0, -0.06, o.z0 - L / 2); bed.receiveShadow = true; g.add(bed);
    if (o.pebbles) { const [za, zb] = o.pebbles, n = Math.floor((za - zb) * 160); const pg = new THREE.DodecahedronGeometry(0.05, 0); const pm = new THREE.InstancedMesh(pg, std(0xffffff, { roughness: 0.95, flatShading: true }), n); pm.castShadow = pm.receiveShadow = true;
      const cols = [0xb07a5c, 0x9a6a52, 0xc89a78, 0x7a5444, 0xa89890, 0xd0b090, 0x8a4a3a];
      for (let i = 0; i < n; i++) { const xx = (rnd() - 0.5) * 3.3; if (Math.abs(Math.abs(xx) - RAIL_GAUGE) < 0.1) { i--; continue; } const s = 0.5 + rnd() * 1.1; m.compose(V(xx, 0.07 + rnd() * 0.05 - Math.max(0, Math.abs(xx) - 1.2) * 0.15, za - rnd() * (za - zb)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)), V(s, s * 0.7, s * (0.8 + rnd() * 0.4))); pm.setMatrixAt(i, m); pm.setColorAt(i, new THREE.Color(cols[rnd() * cols.length | 0])); }
      g.add(pm); tr.peb = pm; }
  }
  return tr;
}

// ---------- решётчатая опора ----------
function lattice(h, w, m, step = 4) {
  const g = new THREE.Group(), n = Math.ceil(h / step), bars = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = box(0.25, h, 0.25, m, sx * w / 2, -h / 2, sz * w / 2); g.add(b); }
  const brace = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1, 0.1), m, n * 8); let k = 0; const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const y = -i * step; for (let f = 0; f < 4; f++) { const a = f * PI / 2; const d = Math.hypot(w, step);
      q.setFromEuler(new THREE.Euler(0, a, (i % 2 ? 1 : -1) * Math.atan2(w, step))); M.compose(V(Math.sin(a) * w / 2, y - step / 2, Math.cos(a) * w / 2), q, V(1, d, 1)); brace.setMatrixAt(k++, M);
      q.setFromEuler(new THREE.Euler(0, a, PI / 2)); M.compose(V(Math.sin(a) * w / 2, y, Math.cos(a) * w / 2), q, V(1, w, 1)); brace.setMatrixAt(k++, M); } }
  brace.castShadow = true; g.add(brace); return g;
}

// ---------- каньон ----------
export function buildCanyon(scene) {
  const g = new THREE.Group(); scene.add(g);
  const redT = strata(RED, 1024, 1024, [16, 2]); const wallM = std(0xffffff, { map: redT, roughness: 0.95 });
  // стена справа от пути: x=6, рельеф
  const wg = new THREE.PlaneGeometry(900, 120, 260, 40); const p = wg.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); p.setZ(i, Math.sin(u * 0.05) * 2.5 + Math.sin(u * 0.17 + v * 0.1) * 1.2 + (R(Math.floor(u * 0.6) + Math.floor(v * 0.6) * 977) - 0.5) * 0.5 + Math.max(0, -v - 55) * 0.4); }
  wg.computeVertexNormals(); const wall = new THREE.Mesh(wg, wallM); wall.rotation.y = -PI / 2; wall.position.set(9.5, 58, -300); wall.receiveShadow = true; g.add(wall);
  // уступ, по которому идёт путь
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 900), std(0xffffff, { map: sandTex([4, 300]), roughness: 1 })); ledge.position.set(7.5, -2.15, -300); ledge.receiveShadow = true; g.add(ledge);
  // обрыв под уступом — синий
  const blueT = strata(BLUE, 1024, 1024, [3, 2], 1.2);
  const ab = new THREE.PlaneGeometry(900, 300, 200, 30); const ap = ab.attributes.position; for (let i = 0; i < ap.count; i++) { const u = ap.getX(i), v = ap.getY(i); ap.setZ(i, Math.sin(u * 0.07) * 2 + Math.sin(u * 0.2 + v * 0.13) * 1.1 - Math.max(0, 150 - v) * 0.02); }
  ab.computeVertexNormals(); const abyss = new THREE.Mesh(ab, std(0xffffff, { map: blueT, roughness: 1 })); abyss.rotation.y = PI / 2; abyss.position.set(-3.6, -150, -300); g.add(abyss);
  // дальняя стена каньона и дно
  const far = new THREE.Mesh(new THREE.PlaneGeometry(2400, 300), std(0xffffff, { map: strata(BLUE, 1024, 512, [6, 1], 1.4), roughness: 1 })); far.rotation.y = PI / 2; far.position.set(-700, -153, -300); g.add(far);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), std(0x1c2470)); floor.rotation.x = -PI / 2; floor.position.set(-300, -300, -300); g.add(floor);
  // «плоскость» пропасти у горизонта — синяя толща со штрихами
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 2400), std(0xffffff, { map: strata(BLUE, 512, 1024, [2, 6], 2), roughness: 1, emissive: 0x101860, emissiveIntensity: 0.4 })); sea.rotation.x = -PI / 2; sea.position.set(-353, -60, -300); g.add(sea);
  // пустыня за каньоном
  const des = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), std(0xffffff, { map: sandTex([60, 60], '#E89A50'), roughness: 1 })); des.rotation.x = -PI / 2; des.position.set(-2200, -3, -300); des.receiveShadow = true; g.add(des);
  // столовые горы
  const mesaM = std(0xffffff, { map: strata(RED, 512, 512, [2, 1], 0.3), roughness: 1 });
  for (let i = 0; i < 60; i++) { const a = rnd() * PI * 2, d = 900 + rnd() * 900, w = 60 + rnd() * 160, h = 30 + rnd() * 60; if (-300 + Math.cos(a) * d > -850) continue; const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w * 0.8, h * 0.6); sh.lineTo(-w * 0.62, h); sh.lineTo(w * 0.6, h); sh.lineTo(w * 0.75, h * 0.55); sh.lineTo(w, 0);
    const mm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w * 0.8, bevelEnabled: false }), mesaM); mm.position.set(-300 + Math.cos(a) * d, -4, -300 + Math.sin(a) * d); mm.rotation.y = rnd() * 3; g.add(mm); }
  // телеграфные столбы и кактусы вдоль пути
  const poleM = std(0x5a3a26, { roughness: 0.9 });
  for (let i = 0; i < 30; i++) { const z = 10 - i * 26; const pole = new THREE.Group(); const c = cyl(0.09, 0.11, 7, poleM, 8); c.position.y = 3.5; pole.add(c); const cr = box(1.6, 0.12, 0.12, poleM, 0, 6.5, 0); pole.add(cr); for (const s of [-0.6, 0.6]) { const ins = cyl(0.05, 0.05, 0.14, std(0x8ab8c8, { roughness: 0.2 }), 6); ins.position.set(s, 6.63, 0); pole.add(ins); } pole.position.set(4.6, 0, z); g.add(pole); }
  const cactM = std(0x4a8a3a, { roughness: 0.8 });
  for (let i = 0; i < 18; i++) { const c = new THREE.Group(); const t = cyl(0.22, 0.26, 2.2, cactM, 10); t.position.y = 1.1; c.add(t); for (const s of [-1, 1]) { const a = cyl(0.12, 0.12, 0.7, cactM, 8); a.position.set(s * 0.4, 1.3 + s * 0.2, 0); c.add(a); const b = cyl(0.12, 0.12, 0.25, cactM, 8); b.rotation.z = PI / 2; b.position.set(s * 0.25, 1.0 + s * 0.2, 0); c.add(b); } c.position.set(5.4 + rnd() * 1.0, 0, 8 - i * 37 - rnd() * 10); c.scale.setScalar(0.7 + rnd() * 0.5); g.add(c); }
  return { g, wall, ledge, abyss, sea, des };
}

// ---------- эстакада (деревянный настил на решётчатых опорах) ----------
export function makeTrestle(o) { // o: x, z0, z1, wood:true, lamps, bunting
  const g = new THREE.Group(); g.position.x = o.x;
  const L = o.z0 - o.z1, steel = std(0x6a3a2a, { roughness: 0.6, metalness: 0.4 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, L), std(0xffffff, { map: planks([3, L / 6]), roughness: 0.8 })); deck.position.set(0, -0.2, o.z0 - L / 2); deck.receiveShadow = deck.castShadow = true; g.add(deck);
  const under = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, L), steel); under.position.set(0, -1.1, o.z0 - L / 2); g.add(under);
  const towers = []; for (let z = o.z0 - 15; z > o.z1; z -= 36) { const t = lattice(220, 4.5, steel, 5); t.position.set(0, -1.8, z); g.add(t); towers.push(t); }
  const tr = makeTrack({ z0: o.z0, z1: o.z1, seg: 12, gap: 0, bed: 'deck' }); g.add(tr.g);
  // перила и фонари
  const railM = std(0x3a2a24, { roughness: 0.6, metalness: 0.3 });
  for (const s of [-1, 1]) { const hr = box(0.08, 0.08, L, railM, s * 2.9, 1.0, o.z0 - L / 2); g.add(hr); const hr2 = box(0.05, 0.05, L, railM, s * 2.9, 0.55, o.z0 - L / 2); g.add(hr2); }
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), railM, Math.ceil(L / 2) * 2); const M = new THREE.Matrix4(); let k = 0;
  for (let z = o.z0; z > o.z1 && k < posts.count - 1; z -= 2) for (const s of [-1, 1]) { M.makeTranslation(s * 2.9, 0.5, z); posts.setMatrixAt(k++, M); } posts.count = k; g.add(posts);
  const lamps = [];
  if (o.lamps) for (let z = o.z0 - 6; z > o.z1; z -= 18) for (const s of [-1, 1]) { const lp = new THREE.Group(); const p = cyl(0.06, 0.08, 3.6, railM, 8); p.position.y = 1.8; lp.add(p); const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); h.position.y = 3.75; lp.add(h); const cap = cyl(0.05, 0.28, 0.18, railM, 8); cap.position.y = 4.0; lp.add(cap); lp.position.set(s * 2.75, 0, z); g.add(lp); lamps.push(lp); }
  return { g, deck, tr, towers, lamps, L };
}

// ---------- кран и флажки ----------
export function makeCrane() {
  const g = new THREE.Group(), y = std(0xF2B629, { roughness: 0.5, metalness: 0.2 });
  const mast = lattice(16, 1.4, y, 2); mast.position.y = 16; g.add(mast);
  const jib = new THREE.Group(); jib.position.y = 16; g.add(jib);
  const j = lattice(14, 0.8, y, 2); j.rotation.z = PI / 2; j.position.set(-1, 0.4, 0); jib.add(j);
  const cab = box(1.6, 1.4, 1.6, std(0xE0A020), 0, 16.8, 0); g.add(cab);
  const cw = box(1.5, 1.2, 1.2, std(0x5a5a60), 4, 0.2, 0); jib.add(cw);
  const cable = box(0.03, 8, 0.03, std(0x222222), -12, -4, 0); jib.add(cable); const hook = box(0.3, 0.4, 0.15, std(0x333333), -12, -8.2, 0); jib.add(hook);
  return { g, jib, cable, hook };
}
export function makeBunting(len, n = 18) {
  const g = new THREE.Group(); const cols = [0xd44632, 0xf2c94c, 0x3bbbc2, 0xffffff, 0x4d6ba0];
  const tri = new THREE.BufferGeometry().setFromPoints([V(-0.25, 0, 0), V(0.25, 0, 0), V(0, -0.55, 0)]); tri.computeVertexNormals();
  for (let i = 0; i < n; i++) { const u = i / (n - 1), f = new THREE.Mesh(tri, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(-len / 2 + u * len, -Math.sin(u * PI) * len * 0.12, 0); g.add(f); }
  const c = box(len, 0.02, 0.02, std(0x222222)); g.add(c); return g;
}

// ---------- поезд ----------
function wheel(r, m) { const w = cyl(r, r, 0.12, m, 20); w.rotation.z = PI / 2; return w; }
export function makeLoco() {
  const g = new THREE.Group(); const blk = std(0x1c1c22, { roughness: 0.45, metalness: 0.5 }), red = std(0xB8281E, { roughness: 0.5 }), grn = std(0x2E6A3A, { roughness: 0.5 }), gold = std(0xD9A83A, { roughness: 0.3, metalness: 0.8 });
  const boil = cyl(0.8, 0.8, 5.2, grn, 24); boil.rotation.x = PI / 2; boil.position.set(0, 2.0, 0.6); g.add(boil);
  for (let i = 0; i < 4; i++) { const b = cyl(0.83, 0.83, 0.1, gold, 24); b.rotation.x = PI / 2; b.position.set(0, 2.0, -1.4 + i * 1.3); g.add(b); }
  const sm = cyl(0.84, 0.84, 1.2, blk, 24); sm.rotation.x = PI / 2; sm.position.set(0, 2.0, 3.7); g.add(sm);
  const face = cyl(0.78, 0.78, 0.08, blk, 24); face.rotation.x = PI / 2; face.position.set(0, 2.0, 4.32); g.add(face);
  const num = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshStandardMaterial({ map: textTex([{ t: '7', f: 'bold 200px Georgia' }], { w: 256, h: 256, bg: '#D9A83A', fg: '#1c1c22', border: null }), roughness: 0.4 })); num.position.set(0, 1.85, 4.37); g.add(num);
  const lampB = box(0.7, 0.6, 0.6, blk, 0, 3.15, 3.9); g.add(lampB); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: 0xfff4c0 })); lens.position.set(0, 3.15, 4.21); g.add(lens);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(3.2); halo.position.set(0, 3.15, 4.35); g.add(halo);
  const stack = cyl(0.45, 0.22, 1.4, blk, 16); stack.position.set(0, 3.4, 3.2); g.add(stack); const rim = cyl(0.5, 0.5, 0.15, blk, 16); rim.position.set(0, 4.1, 3.2); g.add(rim);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10, 0, PI * 2, 0, PI / 2), gold); dome.position.set(0, 2.75, 1.2); g.add(dome);
  const cab = box(2.3, 2.3, 2.2, red, 0, 2.6, -2.6); g.add(cab); const roof = box(2.6, 0.18, 2.6, blk, 0, 3.85, -2.6); g.add(roof);
  for (const s of [-1, 1]) { const w = box(0.05, 0.7, 0.9, std(0x2a3040, { roughness: 0.2 }), s * 1.16, 3.0, -2.5); g.add(w); }
  const frame = box(1.9, 0.4, 8, blk, 0, 0.9, 0.3); g.add(frame);
  const cc = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.3, 4), red); cc.rotation.set(-PI / 2 + 0.6, PI / 4, 0); cc.scale.set(1, 1, 0.6); cc.position.set(0, 0.75, 4.6); g.add(cc);
  const wheels = []; const wm = std(0xB8281E, { roughness: 0.5 });
  for (const z of [2.8, 1.0, -0.6, -2.2]) for (const s of [-1, 1]) { const w = wheel(z > 2 ? 0.45 : 0.62, wm); w.position.set(s * 0.82, z > 2 ? 0.6 : 0.78, z); g.add(w); wheels.push(w); }
  const rod = box(0.06, 0.1, 3.2, gold, 0.95, 0.75, 0.2); g.add(rod); const rod2 = rod.clone(); rod2.position.x = -0.95; g.add(rod2);
  g.userData.stack = V(0, 4.2, 3.2); return { g, wheels, lens, halo, len: 9.5 };
}
export function makeCar(kind) { // kind: 'red' | 'gold'
  const g = new THREE.Group(); const gold = kind === 'gold';
  const bodyC = gold ? '#22305E' : '#8A4A2A';
  const side = canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = bodyC; x.fillRect(0, 0, w, h);
    if (!gold) for (let X = 0; X < w; X += 12) { x.fillStyle = `rgba(0,0,0,${0.12 + R(X) * 0.1})`; x.fillRect(X, 0, 2, h); }
    x.fillStyle = gold ? '#D9A83A' : '#5a2a14'; x.fillRect(0, 0, w, 34); x.fillRect(0, h - 30, w, 30);
    x.fillStyle = gold ? '#22305E' : '#F2E6D0'; x.font = 'bold 26px Georgia'; x.textAlign = 'center'; x.fillText(gold ? 'V A N D E R G O L D' : 'R E D   C A N Y O N   S H O R T   L I N E', w / 2, 26);
    for (let i = 0; i < 8; i++) { const X = 70 + i * 120; x.fillStyle = gold ? '#D9A83A' : '#3a1a0c'; x.beginPath(); x.roundRect(X - 6, 50, 72, 122, [36, 36, 4, 4]); x.fill(); x.fillStyle = gold ? '#7a1420' : '#2a2a38'; x.beginPath(); x.roundRect(X, 56, 60, 110, [30, 30, 2, 2]); x.fill(); x.fillStyle = 'rgba(180,210,255,0.25)'; x.fillRect(X + 8, 64, 14, 80); }
    if (gold) { x.strokeStyle = '#D9A83A'; x.lineWidth = 4; x.strokeRect(10, 40, w - 20, h - 76); }
  }, { aniso: 8 });
  const bm = std(0xffffff, { map: side, roughness: 0.6 }), dm = std(gold ? 0x22305E : 0x6a3a20, { roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 11), [dm, dm, dm, dm, dm, dm]);
  // боковые грани с текстурой: отдельные плоскости
  body.position.y = 2.2; body.castShadow = true; g.add(body);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.4), bm); p.rotation.y = s * PI / 2; p.position.set(s * 1.305, 2.2, 0); g.add(p); }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 11.4, 24, 1, false, -0.9, 1.8), std(gold ? 0x1a1a22 : 0x3a5a3a, { roughness: 0.6 })); roof.rotation.set(PI / 2, 0, 0); roof.rotation.order = 'YXZ'; roof.rotation.set(PI / 2, 0, 0); roof.position.y = 2.25; g.add(roof);
  const fr = box(2.2, 0.35, 11.2, std(0x1c1c22, { metalness: 0.5, roughness: 0.5 }), 0, 0.85, 0); g.add(fr);
  const wheels = []; for (const z of [-4, -3, 3, 4]) for (const s of [-1, 1]) { const w = wheel(0.45, std(0x2a2a2a, { metalness: 0.5, roughness: 0.5 })); w.position.set(s * 0.82, 0.55, z); g.add(w); wheels.push(w); }
  return { g, wheels, len: 11.8 };
}
export function makeSmoke(n = 40, col = 0x4a3a30) {
  const mats = [], g = new THREE.Group(), ps = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: puff, color: col, transparent: true, depthWrite: false, opacity: 0.9 }); const s = new THREE.Sprite(m); g.add(s); ps.push(s); }
  return { g, update(src, t, dir = V(0, 1, 0.3), wind = V(0.2, 0, 0.6), k = 1) { // src — мировая точка трубы
      ps.forEach((s, i) => { const life = 2.2, a = ((t * 1.0 + i / n * life) % life) / life; const r = R(i * 7);
        s.position.copy(src).addScaledVector(dir, a * 9 * (0.8 + r * 0.4)).addScaledVector(wind, a * a * 14); s.position.x += (R(i * 3) - 0.5) * a * 3; s.scale.setScalar((0.9 + a * 5) * (0.7 + r * 0.6)); s.material.opacity = (1 - a) * 0.95 * k; s.material.rotation = r * 6 + a; s.visible = k > 0; }); } };
}

// ---------- вокзал ----------
export function buildStation(scene) {
  const g = new THREE.Group(); scene.add(g);
  // интерьер: стеклянный свод, аркады, баннер, золото
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 120), std(0xffffff, { map: planks([8, 16], '#A0683E'), roughness: 0.8 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  const chk = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2E5AA8' : '#E8EEF8'; x.fillRect(i * 32, j * 32, 32, 32); } }, { rep: [10, 3] });
  const chkF = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), std(0xffffff, { map: chk, roughness: 0.4 })); chkF.rotation.x = -PI / 2; chkF.position.set(0, 0.01, -14); chkF.receiveShadow = true; g.add(chkF);
  // аркада (фасады) по бокам и сзади
  const arc = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#E8D6B8'; x.fillRect(0, 0, w, h); x.fillStyle = '#B8402A'; x.fillRect(0, 0, w, 60); x.fillRect(0, h - 70, w, 70);
    for (let i = 0; i < 8; i++) { const X = 20 + i * 128; x.fillStyle = '#B8402A'; x.beginPath(); x.roundRect(X, 90, 92, 340, [46, 46, 0, 0]); x.fill(); x.fillStyle = '#3a2a2a'; x.beginPath(); x.roundRect(X + 10, 100, 72, 330, [36, 36, 0, 0]); x.fill(); x.fillStyle = 'rgba(255,220,150,0.6)'; x.fillRect(X + 18, 200, 56, 140); }
    x.fillStyle = '#F2E6D0'; for (let i = 0; i < 40; i++) x.fillRect(i * 26, 64, 14, 14); }, { rep: [3, 1] });
  const arcM = std(0xffffff, { map: arc, roughness: 0.8 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), arcM); back.position.set(0, 8, -40); g.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(90, 16), arcM); sw.rotation.y = -s * PI / 2; sw.position.set(s * 18, 8, -5); g.add(sw); }
  // стеклянный свод: рёбра
  const ribM = std(0x3a3a44, { metalness: 0.6, roughness: 0.4 });
  for (let z = 30; z > -42; z -= 6) { const rib = new THREE.Mesh(new THREE.TorusGeometry(18, 0.18, 6, 40, PI), ribM); rib.position.set(0, 16, z); g.add(rib); }
  for (let i = 1; i < 12; i++) { const a = i / 12 * PI; const l = box(0.12, 0.12, 72, ribM, Math.cos(a) * 18, 16 + Math.sin(a) * 18, -6); g.add(l); }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 72, 40, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.18, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); glass.rotation.x = PI / 2; glass.rotation.y = 0; glass.position.set(0, 16, -6); glass.rotation.set(PI / 2, 0, 0); g.add(glass);
  // баннер
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshStandardMaterial({ map: textTex([{ t: 'FIRST LINE IN', c: '#1E2E6A', dy: 14 }, { t: 'GETS IT ALL!', c: '#B8241C', dy: -6 }], { w: 1024, h: 256, font: 'bold 100px Georgia, serif' }), roughness: 0.8 })); ban.position.set(0, 10.5, -36); g.add(ban);
  for (const s of [-1, 1]) { const c = box(0.06, 6, 0.06, ribM, s * 7.8, 15.5, -36); g.add(c); }
  // красная дорожка и пирамида золотых слитков
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(9, 40), std(0xB8141E, { roughness: 0.9 })); carpet.rotation.x = -PI / 2; carpet.position.set(0, 0.02, -18); g.add(carpet);
  const goldM = std(0xF2C230, { metalness: 0.85, roughness: 0.25, emissive: 0x3a2400, emissiveIntensity: 0.4 });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.4, 0.45), goldM, 400); const M = new THREE.Matrix4(); let k = 0;
  for (let l = 0; l < 7; l++) { const n = 8 - l; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (k >= 400) break; M.makeTranslation((i - (n - 1) / 2) * 0.95, 0.2 + l * 0.42, -26 + (j - (n - 1) / 2) * 0.5); bars.setMatrixAt(k++, M); } }
  bars.count = k; bars.castShadow = true; g.add(bars);
  // мешки с деньгами (без символов) по краям пирамиды
  const bagM = std(0xB08A58, { roughness: 0.9 });
  for (const [x, z] of [[-4.8, -24], [4.8, -24], [-4.2, -28], [4.4, -28.5]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), bagM); b.scale.set(1, 1.1, 1); b.position.set(x, 0.85, z); b.castShadow = true; g.add(b); const t = cyl(0.25, 0.4, 0.4, bagM, 10); t.position.set(x, 1.9, z); g.add(t); }
  // фонари и пальмы в кадках
  const lampM = std(0x2a2a30, { metalness: 0.5, roughness: 0.4 });
  for (const s of [-1, 1]) for (const z of [0, -12, -24]) { const p = cyl(0.08, 0.1, 4.2, lampM, 8); p.position.set(s * 7, 2.1, z); g.add(p); for (const q of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); b.position.set(s * 7 + q * 0.4, 4.3, z); g.add(b); } }
  const palmM = std(0x3a8a3a, { roughness: 0.8 }), potM = std(0x8a4a2a, { roughness: 0.8 });
  for (const s of [-1, 1]) for (const z of [-6, -18]) { const pot = cyl(0.5, 0.4, 0.8, potM, 12); pot.position.set(s * 10, 0.4, z); g.add(pot); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.8, 4), palmM); const a = i / 7 * PI * 2; l.position.set(s * 10 + Math.cos(a) * 0.6, 1.6, z + Math.sin(a) * 0.6); l.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(l); } }
  // поезд у платформы (силуэт)
  const tc = makeCar('red'); tc.g.position.set(-13, 0, -10); g.add(tc.g);
  const sunI = new THREE.PointLight(0xfff0d0, 60, 60, 1.6); sunI.position.set(0, 14, -10); g.add(sunI);
  return g;
}
export function buildStationExt(scene) { // кирпичный вокзал с часами + городок
  const g = new THREE.Group(); scene.add(g); const bm = std(0xffffff, { map: brick([4, 3]), roughness: 0.9 }), trim = std(0xE8D6B8, { roughness: 0.8 });
  const b = box(30, 12, 12, bm, 0, 6, -20); g.add(b); const t = box(6, 26, 6, bm, 0, 13, -16); g.add(t);
  const cl = new THREE.Mesh(new THREE.CircleGeometry(2, 32), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x) => { x.fillStyle = '#F4EEDC'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#2a2a2a'; x.lineWidth = 8; x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.fillStyle = '#2a2a2a'; x.fillRect(128 + Math.cos(a) * 100 - 4, 128 + Math.sin(a) * 100 - 4, 8, 8); } x.lineWidth = 10; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 50); x.moveTo(128, 128); x.lineTo(180, 140); x.stroke(); }), roughness: 0.6 })); cl.position.set(0, 22, -12.95); g.add(cl);
  const roofT = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4, 4), std(0x3a4a5a)); roofT.rotation.y = PI / 4; roofT.position.set(0, 28, -16); g.add(roofT);
  for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.4), std(0x2a3040, { roughness: 0.2, metalness: 0.3 })); w.position.set(i * 4, 7, -13.95); g.add(w); const a = box(2.2, 0.3, 0.3, trim, i * 4, 8.8, -13.9); g.add(a); }
  const door = box(3.5, 4.5, 0.4, std(0x5a2a14), 0, 2.25, -13.9); g.add(door);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std(0xffffff, { map: sandTex([30, 30], '#D8A070'), roughness: 1 })); plaza.rotation.x = -PI / 2; plaza.receiveShadow = true; g.add(plaza);
  // городок: домики
  const cols = [0xC86A3A, 0xE8C090, 0x8A5A3A, 0xD89A5A, 0xA8B8C8];
  for (let i = 0; i < 40; i++) { const a = rnd() * PI * 2, d = 30 + rnd() * 70; const h = 3 + rnd() * 6; const hb = box(4 + rnd() * 5, h, 4 + rnd() * 5, std(cols[i % 5], { roughness: 0.9 }), Math.cos(a) * d, h / 2, -20 + Math.sin(a) * d); if (Math.abs(hb.position.x) < 20 && hb.position.z > -30) continue; g.add(hb); }
  // купол-свод вокзала позади
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 50, 32, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: 0x5a7aa8, metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide })); vault.rotation.set(0, 0, PI / 2); vault.rotation.set(PI / 2, 0, 0); vault.position.set(0, 4, -50); g.add(vault);
  return g;
}

// ---------- интерьер вагона ----------
export function buildCarInterior(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wallM = std(0xffffff, { map: planks([2, 1], '#B8241C', '#6a0a10'), roughness: 0.8 }), wd = std(0xffffff, { map: wood('#8a4a24', '#3a1a0a', [2, 2]), roughness: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 14), std(0x1E2A6A, { roughness: 0.9 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  for (const s of [-1, 1]) { const w = box(0.2, 3, 14, wallM, s * 2, 1.5, 0); g.add(w); }
  const end = box(4, 3, 0.2, wallM, 0, 1.5, -7); g.add(end);
  const ceil = box(4.4, 0.2, 14, std(0xE08A3A, { roughness: 0.6 }), 0, 3.1, 0); g.add(ceil);
  for (const s of [-1, 1]) for (const z of [-4.5, -1.5, 1.5, 4.5]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), new THREE.MeshBasicMaterial({ color: 0x8ab8f0 })); win.rotation.y = -s * PI / 2; win.position.set(s * 1.88, 1.7, z); g.add(win); const fr = box(0.1, 1.5, 1.4, wd, s * 1.9, 1.7, z); fr.scale.set(1, 1, 1); }
  // кресло из красного бархата
  const vel = std(0xC0141E, { roughness: 0.95 }), gold = std(0xD9A83A, { metalness: 0.8, roughness: 0.3 });
  const chair = new THREE.Group(); const seat = box(1.1, 0.35, 0.9, vel, 0, 0.55, 0); chair.add(seat); const bk = box(1.1, 1.6, 0.3, vel, 0, 1.3, -0.45); chair.add(bk);
  for (const s of [-1, 1]) { const arm = box(0.2, 0.5, 0.9, vel, s * 0.6, 0.85, 0); chair.add(arm); } const trimG = box(1.15, 0.06, 0.32, gold, 0, 2.1, -0.45); chair.add(trimG);
  chair.position.set(0, 0, -5.4); g.add(chair);
  const tbl = new THREE.Group(); const top = cyl(0.4, 0.4, 0.05, wd, 20); top.position.y = 0.9; tbl.add(top); const leg = cyl(0.04, 0.04, 0.9, gold, 8); leg.position.y = 0.45; tbl.add(leg); tbl.position.set(-1.1, 0, -4.8); g.add(tbl);
  for (const z of [-3, 1, 4]) { const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); lmp.position.set(-1.7, 2.4, z); g.add(lmp); const l2 = lmp.clone(); l2.position.x = 1.7; g.add(l2); }
  const pl = new THREE.PointLight(0xffd8a0, 18, 14, 1.5); pl.position.set(0, 2.6, -3); g.add(pl);
  for (const z of [-1, 2.5]) { const c2 = chair.clone(); c2.position.set(0.9, 0, z); c2.rotation.y = PI; g.add(c2); }
  return g;
}

// ---------- погодная будка ----------
export function makeWeatherBox() {
  const g = new THREE.Group(); const gm = std(0x2E8A4A, { roughness: 0.7 }), wm = std(0xF4EEDC, { roughness: 0.6 });
  const b = box(1.3, 1.1, 0.6, gm, 0, 0.55, 0); g.add(b);
  for (let i = 0; i < 6; i++) { const s = box(1.32, 0.04, 0.62, std(0x1E6A36), 0, 0.12 + i * 0.17, 0); g.add(s); }
  const calC = document.createElement('canvas'); calC.width = 256; calC.height = 256; const calT = new THREE.CanvasTexture(calC); calT.colorSpace = THREE.SRGBColorSpace;
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: calT, roughness: 0.8 })); cal.position.set(0.3, 0.75, 0.31); g.add(cal);
  const th = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(64, 256, (x) => { x.fillStyle = '#F4EEDC'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#ddd'; x.fillRect(26, 10, 12, 210); x.fillStyle = '#D02020'; x.fillRect(27, 60, 10, 160); x.beginPath(); x.arc(32, 226, 16, 0, 7); x.fill(); x.fillStyle = '#333'; for (let i = 0; i < 10; i++) x.fillRect(40, 20 + i * 20, 12, 2); }), roughness: 0.6 })); th.position.set(-0.3, 0.75, 0.31); g.add(th);
  const pole = cyl(0.025, 0.025, 2.2, std(0x5a4a3a), 6); pole.position.set(0.55, 1.6, 0); g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4, 6, 1), new THREE.MeshStandardMaterial({ color: 0x1E3AE0, side: THREE.DoubleSide, roughness: 0.8 })); flag.position.set(0.86, 2.48, 0); g.add(flag);
  let last = '';
  function setCal(month, heat = 0) { if (month === last) return; last = month; const x = calC.getContext('2d'); x.fillStyle = '#F4EEDC'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#C82020'; x.fillRect(0, 0, 256, 70); x.fillStyle = '#fff'; x.font = 'bold 56px Georgia'; x.textAlign = 'center'; x.fillText(month, 128, 56);
    x.fillStyle = '#333'; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) x.fillRect(22 + j * 31, 92 + i * 32, 18, 16); calT.needsUpdate = true; }
  setCal('MAY');
  return { g, setCal, flag };
}

// ---------- штангенциркуль, монета, лист ----------
export function makeCaliper() {
  const g = new THREE.Group(), m = std(0xc8ccd4, { metalness: 0.8, roughness: 0.3 });
  const bar = box(0.6, 0.05, 0.012, m, 0.2, 0.25, 0); g.add(bar); const j1 = box(0.035, 0.22, 0.012, m, -0.08, 0.13, 0); g.add(j1);
  const jaw2 = box(0.035, 0.22, 0.012, m, 0, 0.13, 0); const slider = new THREE.Group(); slider.add(jaw2); const sb = box(0.12, 0.08, 0.02, m, 0.04, 0.25, 0); slider.add(sb); g.add(slider);
  return { g, slider };
}
export const makeCoin = () => { const c = cyl(0.06, 0.06, 0.008, std(0xE2B33E, { metalness: 0.9, roughness: 0.25 }), 24); c.rotation.x = PI / 2; const g = new THREE.Group(); g.add(c); return g; };
export const makePaper = () => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.002), std(0xF4F4F0, { roughness: 0.9 })); const g = new THREE.Group(); g.add(p); return g; };

// ---------- зонт и шезлонг ----------
export function makeUmbrella() {
  const g = new THREE.Group(); const cols = [0xE8742A, 0x1E1C24];
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(2, 0.7, 2, 1, true, i / 8 * PI * 2, PI / 4), new THREE.MeshStandardMaterial({ color: cols[i % 2], side: THREE.DoubleSide, roughness: 0.7 })); s.position.y = 2.7; s.castShadow = true; g.add(s); }
  const p = cyl(0.03, 0.03, 2.8, std(0xdddddd, { metalness: 0.5 }), 6); p.position.y = 1.4; g.add(p);
  const chair = new THREE.Group(); const fm = std(0x8a5a2a), cl = std(0xF2C94C); const back = box(0.7, 1.0, 0.04, cl, 0, 0.75, -0.25); back.rotation.x = -0.35; chair.add(back); const seat = box(0.7, 0.04, 0.6, cl, 0, 0.35, 0.05); chair.add(seat);
  for (const s of [-1, 1]) { const l = box(0.04, 0.8, 0.04, fm, s * 0.36, 0.35, 0); l.rotation.x = 0.4; chair.add(l); } chair.position.set(0.6, 0, 0.3); g.add(chair);
  const tbl = cyl(0.3, 0.3, 0.04, std(0x8a5a2a), 16); tbl.position.set(-0.6, 0.7, 0.4); g.add(tbl); const tl = cyl(0.03, 0.03, 0.7, fm, 6); tl.position.set(-0.6, 0.35, 0.4); g.add(tl);
  const glass = cyl(0.05, 0.04, 0.14, new THREE.MeshStandardMaterial({ color: 0xF2B629, transparent: true, opacity: 0.85, roughness: 0.1 }), 10); glass.position.set(-0.55, 0.79, 0.4); g.add(glass);
  return { g, chair };
}

// ---------- закатный арочный мост с «змеёй» ----------
export function makeArchBridge() {
  const g = new THREE.Group(); const st = std(0x7a4a3a, { metalness: 0.5, roughness: 0.5 }), L = 260;
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(V(s * 3.2, -60 + Math.sin(u * PI) * 54, -u * L)); }
    const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.9, 8), st); arch.castShadow = true; g.add(arch);
    for (let i = 1; i < 26; i++) { const u = i / 26, y = -60 + Math.sin(u * PI) * 54; const h = -0.5 - y; const hg = box(0.25, h, 0.25, st, s * 3.2, y + h / 2, -u * L); g.add(hg); } }
  const deck = box(8, 0.8, L, st, 0, -0.6, -L / 2); g.add(deck); const dk = new THREE.Mesh(new THREE.PlaneGeometry(7.6, L), std(0xffffff, { map: planks([2, 40], '#8a6a5a'), roughness: 0.8 })); dk.rotation.x = -PI / 2; dk.position.set(0, -0.19, -L / 2); g.add(dk);
  for (const s of [-1, 1]) { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, L), st); tr.position.set(s * 3.9, 0.6, -L / 2); g.add(tr); }
  const lampM = std(0x2a2a30); for (let z = -5; z > -L; z -= 16) for (const s of [-1, 1]) { const p = cyl(0.05, 0.06, 3, lampM, 6); p.position.set(s * 3.6, 1.5, z); g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890 })); b.position.set(s * 3.6, 3.1, z); g.add(b); }
  // «змеящийся» путь: короткие звенья, пересчитываются в update
  const N = 320, step = L / N, railM = std(0x9a7a68, { metalness: 0.6, roughness: 0.35, emissive: 0xff8a30, emissiveIntensity: 0.25 });
  const rails = new THREE.InstancedMesh(RAILGEO, railM, N * 2), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.14, 0.24), std(0x4a3020, { roughness: 0.9 }), N);
  rails.castShadow = sl.castShadow = true; g.add(rails, sl);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const path = { off: () => 0 };
  function lat(z, t) { return path.off(z, t); }
  function update(t) { for (let i = 0; i < N; i++) { const z = -i * step, x = lat(z, t), x2 = lat(z - step, t); const a = Math.atan2(x2 - x, step); q.setFromEuler(new THREE.Euler(0, a, 0));
      M.compose(V(x, 0.0, z - step / 2), q, V(1, 1, 1)); sl.setMatrixAt(i, M);
      for (const s of [-1, 1]) { M.compose(V(x + s * RAIL_GAUGE * Math.cos(a), 0.07, z - step / 2 - s * RAIL_GAUGE * Math.sin(a) * 0), q, V(1, 1, step * 1.02)); rails.setMatrixAt(i * 2 + (s > 0), M); } }
    rails.instanceMatrix.needsUpdate = sl.instanceMatrix.needsUpdate = true; }
  update(0);
  return { g, update, path, lat, L, railM };
}

export function buildEnvMap(renderer) {
  const es = new THREE.Scene(); const sk = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(false), side: THREE.BackSide })); es.add(sk);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(90, 32), new THREE.MeshBasicMaterial({ color: 0xc86a3a })); gnd.rotation.x = -PI / 2; gnd.position.y = -2; es.add(gnd);
  const pm = new THREE.PMREMGenerator(renderer); return pm.fromScene(es, 0.02, 0.1, 500).texture;
}
