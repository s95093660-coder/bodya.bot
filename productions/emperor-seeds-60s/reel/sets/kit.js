// kit.js: the toon toy-box every set is built from. Flat cel materials (3 tones), black ink edges in
// world units (fat lines from EdgesGeometry) and inverted hulls for round silhouettes, canvas-texture
// signs with real Chinese type (Noto Serif SC), Chinese roofs with upturned eaves, columns, lanterns,
// balustrades, stairs, trees, bamboo, hills. Everything is built once; sets only move things in update().
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
const { THREE } = G;
export const INKC = 0x151214;
export const CJK = '"Noto Serif SC", "WenQuanYi Zen Hei", serif';

// ---------------------------------------------------------------- materials
let GRAD = null;
function grad() {
  if (GRAD) return GRAD;
  const d = new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  return GRAD;
}
const MATS = new Map();
export function toon(color, o = {}) {
  const key = typeof color === 'number' || typeof color === 'string' ? `${color}|${o.map ? o.map.uuid : ''}|${o.side || 0}|${o.emissive || 0}|${o.transparent || 0}` : null;
  if (key && MATS.has(key) && !o.unique) return MATS.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad(), map: o.map || null, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (key && !o.unique) MATS.set(key, m);
  return m;
}
export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, map: o.map || null, transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true, fog: o.fog ?? true });

const LINEMATS = new Map();
export function lineMat(w = 0.035, color = INKC) {
  const k = `${w}|${color}`;
  if (LINEMATS.has(k)) return LINEMATS.get(k);
  const m = new LineMaterial({ color, linewidth: w, worldUnits: true });
  m.resolution.set(M.W, M.H);
  LINEMATS.set(k, m);
  return m;
}
// ink the hard edges of a mesh (creases > angle degrees)
export function edges(mesh, w = 0.035, angle = 30, color = INKC) {
  const eg = new THREE.EdgesGeometry(mesh.geometry, angle);
  const g = new LineSegmentsGeometry().fromEdgesGeometry(eg);
  const l = new LineSegments2(g, lineMat(w, color));
  l.castShadow = false; l.receiveShadow = false;
  mesh.add(l);
  return mesh;
}
const HULL = new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
// inverted hull: a silhouette line for round things (spheres, cylinders, lanterns)
export function hull(mesh, t = 0.04) {
  const h = new THREE.Mesh(mesh.geometry, HULL);
  mesh.geometry.computeBoundingSphere();
  const r = mesh.geometry.boundingSphere.radius || 1;
  h.scale.setScalar(1 + t / r);
  h.castShadow = false;
  mesh.add(h);
  return mesh;
}
function place(m, o) {
  if (o.at) m.position.set(...o.at);
  if (o.ry) m.rotation.y = o.ry;
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.shadow ?? true; m.receiveShadow = o.receive ?? true;
  if (o.parent) o.parent.add(m);
  return m;
}
// ---------------------------------------------------------------- primitives (feet at y = 0 unless noted)
export function box(w, h, d, color, o = {}) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, o.center ? 0 : h / 2, 0);
  const m = new THREE.Mesh(g, o.mat || toon(color, o));
  if (o.edge !== false) edges(m, o.lw ?? 0.035);
  return place(m, o);
}
export function cyl(rt, rb, h, color, o = {}) {
  const g = new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 20, 1, !!o.open); g.translate(0, o.center ? 0 : h / 2, 0);
  const m = new THREE.Mesh(g, o.mat || toon(color, o));
  if (o.edge !== false) edges(m, o.lw ?? 0.035, 40);
  if (o.hull !== false) hull(m, o.hw ?? 0.03);
  return place(m, o);
}
export function sphere(r, color, o = {}) {
  const g = new THREE.SphereGeometry(r, o.seg ?? 20, Math.max(8, (o.seg ?? 20) * 0.6 | 0));
  const m = new THREE.Mesh(g, o.mat || toon(color, o));
  if (o.sy) m.scale.y = o.sy;
  if (o.hull !== false) hull(m, o.hw ?? 0.035);
  return place(m, o);
}
export function plane(w, h, mat, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  if (o.floor) m.rotation.x = -Math.PI / 2;
  return place(m, { shadow: false, ...o });
}
export const group = (o = {}) => place(new THREE.Group(), { shadow: false, ...o });

// ---------------------------------------------------------------- canvas textures
export function tex(w, h, fn, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); fn(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.userData.canvas = c; t.userData.ctx = x;
  return t;
}
// a signboard: framed plank with big CJK characters (+ optional small Latin subtitle)
export function signTex(txt, { sub = '', bg = '#1F3F8F', fg = '#F2C14E', frame = '#F2C14E', w = 1024, h = 320, vertical = false, size = 0.62, subSize = 0.12, font = CJK, border = 0.06 } = {}) {
  return tex(w, h, (c) => {
    c.fillStyle = frame; c.fillRect(0, 0, w, h);
    const b = Math.min(w, h) * border;
    c.fillStyle = '#151214'; c.fillRect(b * 0.6, b * 0.6, w - b * 1.2, h - b * 1.2);
    c.fillStyle = bg; c.fillRect(b, b, w - 2 * b, h - 2 * b);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (vertical) {
      const n = [...txt].length, fs = Math.min(w * size, ((h - 2 * b) / n) * 0.88);
      c.font = `900 ${fs}px ${font}`;
      [...txt].forEach((ch, i) => c.fillText(ch, w / 2, b + ((i + 0.5) * (h - 2 * b)) / n));
    } else {
      const n = [...txt].length;
      const fs = Math.min(h * size * (sub ? 0.9 : 1), ((w - 2 * b) / n) * 0.9);
      c.font = `900 ${fs}px ${font}`;
      c.fillText(txt, w / 2, sub ? h * 0.43 : h / 2 + fs * 0.04);
      if (sub) { c.font = `800 ${h * subSize}px Display, sans-serif`; c.fillText(sub, w / 2, h * 0.8); }
    }
  });
}
export function sign(txt, wm, hm, o = {}) {
  const t = signTex(txt, { w: o.px ?? 1024, h: Math.round((o.px ?? 1024) * hm / wm), ...o });
  const g = group(o);
  const back = box(wm + 0.06, hm + 0.06, o.depth ?? 0.08, o.frameCol ?? 0x6b3a1a, { center: true, parent: g, lw: 0.025 });
  back.position.z = -(o.depth ?? 0.08) / 2 - 0.002;
  const face = plane(wm, hm, flat(0xffffff, { map: t }), { parent: g });
  face.position.z = 0.002;
  g.userData.tex = t;
  return g;
}

// ---------------------------------------------------------------- architecture
// Chinese roof: a curved two-slope roof whose eaves turn up at the four corners. Built as a grid so
// the corner lift is smooth; tiles are a stripe texture; a ridge beam with upturned ends on top.
const TILE = {};
function tileTex(col) {
  if (TILE[col]) return TILE[col];
  return (TILE[col] = tex(256, 256, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    const k = new THREE.Color(col); const dark = `rgb(${k.r * 160 | 0},${k.g * 160 | 0},${k.b * 160 | 0})`, lite = `rgb(${Math.min(255, k.r * 300) | 0},${Math.min(255, k.g * 300) | 0},${Math.min(255, k.b * 300) | 0})`;
    for (let i = 0; i < 8; i++) { c.fillStyle = dark; c.fillRect(i * 32 + 26, 0, 6, h); c.fillStyle = lite; c.fillRect(i * 32 + 4, 0, 5, h); }
    for (let j = 0; j < 4; j++) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, j * 64 + 60, w, 4); }
  }, { repeat: [1, 1] }));
}
export function roof(w, d, color = '#4F454D', o = {}) {
  const g = group(o);
  const lift = o.lift ?? 0.45, rise = o.rise ?? d * 0.42, over = o.over ?? 0.5, nx = 16, nz = 8;
  const W2 = w / 2 + over, D2 = d / 2 + over;
  const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  // two slopes: s = -1 (front) / +1 (back); z from eave (|z| = D2) to ridge (z = 0)
  for (const s of [-1, 1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz;                    // v: 0 eave -> 1 ridge
      const x = -W2 + u * 2 * W2, z = s * D2 * (1 - v);
      const curve = rise * (1 - (1 - v) ** 1.8);       // concave slope
      const corner = lift * (Math.abs(u - 0.5) * 2) ** 3 * (1 - v) ** 2;
      pos.push(x, curve + corner, z); uv.push(u * w / 1.2, v * d / 1.6);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1;
      if (s < 0) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const t = tileTex(color).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(geo, toon(0xffffff, { map: t, side: THREE.DoubleSide, unique: true }));
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  // eave outline + ridge
  const pts = [];
  const eave = (s) => { const a = []; for (let i = 0; i <= nx; i++) { const u = i / nx; a.push(new THREE.Vector3(-W2 + u * 2 * W2, lift * (Math.abs(u - 0.5) * 2) ** 3, s * D2)); } return a; };
  for (const s of [-1, 1]) { const e = eave(s); for (let i = 0; i < nx; i++) pts.push(e[i], e[i + 1]); }
  for (const s of [-1, 1]) for (const sx of [-1, 1]) for (let j = 0; j < nz; j++) {
    const f = (v) => new THREE.Vector3(sx * W2, rise * (1 - (1 - v) ** 1.8) + lift * (1 - v) ** 2, s * D2 * (1 - v));
    pts.push(f(j / nz), f((j + 1) / nz));
  }
  const lg = new LineSegmentsGeometry().setPositions(pts.flatMap((p) => [p.x, p.y, p.z]));
  g.add(new LineSegments2(lg, lineMat(o.lw ?? 0.05)));
  const ridge = box(w * 0.92, 0.22, 0.24, o.ridge ?? color, { at: [0, rise - 0.02, 0], parent: g });
  for (const s of [-1, 1]) { const end = box(0.3, 0.42, 0.26, o.ridge ?? color, { at: [s * w * 0.46, rise + 0.05, 0], parent: g }); end.rotation.z = -s * 0.35; }
  if (o.gold) { box(w * 0.9, 0.05, 0.26, o.gold, { at: [0, rise + 0.2, 0], parent: g, edge: false }); }
  return g;
}
// a hall: walls, a colonnade of red columns, a roof (or two) on top. Returns the group and its door.
export function column(r, h, color = '#C41E1E', o = {}) {
  const g = group(o);
  cyl(r * 1.25, r * 1.35, 0.2, o.base ?? '#E8E1D2', { parent: g });
  const c = cyl(r, r, h - 0.4, color, { at: [0, 0.2, 0], parent: g, map: o.map });
  if (o.map) c.material = toon(0xffffff, { map: o.map });
  cyl(r * 1.3, r * 1.1, 0.2, o.cap ?? '#F2C14E', { at: [0, h - 0.2, 0], parent: g });
  return g;
}
export function lantern(r = 0.35, o = {}) {
  const g = group(o);
  const body = sphere(r, o.color ?? '#D8262A', { parent: g, sy: 0.82, emissive: o.glow ?? '#5a0a00', ei: o.ei ?? 0.7 });
  body.position.y = -r;
  for (const s of [-1, 1]) cyl(r * 0.5, r * 0.5, r * 0.18, '#F2C14E', { at: [0, -r + s * r * 0.82 - (s > 0 ? 0 : r * 0.18), 0], parent: g, hw: 0.015 });
  cyl(0.01, 0.01, 0.6, INKC, { at: [0, 0, 0], parent: g, edge: false, hull: false });
  const tas = cyl(r * 0.12, r * 0.25, r * 0.8, '#F2C14E', { at: [0, -r * 2.75, 0], parent: g, hw: 0.012 });
  return g;
}
export function stairs(w, n, rise, run, color = '#E8E1D2', o = {}) {
  const g = group(o);
  for (let i = 0; i < n; i++) box(w, rise * (i + 1), run, color, { at: [0, 0, -i * run - run / 2], parent: g, lw: 0.03 });
  return g;
}
export function balustrade(len, o = {}) {
  const g = group(o), h = o.h ?? 1.0, col = o.color ?? '#F4F1EA', n = Math.max(2, Math.round(len / (o.step ?? 1.4)));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + (i * len) / n;
    box(0.18, h, 0.18, col, { at: [x, 0, 0], parent: g, lw: 0.025 });
    sphere(0.12, col, { at: [x, h + 0.08, 0], parent: g, seg: 10, hw: 0.02 });
  }
  box(len, 0.12, 0.14, col, { at: [0, h - 0.18, 0], parent: g, lw: 0.025 });
  box(len, 0.1, 0.14, col, { at: [0, 0.18, 0], parent: g, lw: 0.025 });
  if (o.panels !== false) for (let i = 0; i < n; i++) box(len / n - 0.24, h - 0.5, 0.06, o.panel ?? '#EAE4D6', { at: [-len / 2 + ((i + 0.5) * len) / n, 0.28, 0], parent: g, lw: 0.02 });
  return g;
}
// a wall with a little tiled cap roof on top (courtyard / palace walls)
export function capWall(len, h, color = '#D98A3A', o = {}) {
  const g = group(o), t = o.t ?? 0.5;
  box(len, h, t, color, { parent: g, lw: 0.04, map: o.map });
  box(len, 0.25, t + 0.16, o.base ?? '#9b8f80', { parent: g, lw: 0.03 });
  roof(len - 0.4, t + 0.1, o.roof ?? '#4F454D', { at: [0, h, 0], parent: g, rise: 0.28, over: 0.28, lift: 0.18, lw: 0.035 });
  return g;
}

// ---------------------------------------------------------------- nature
export function tree(o = {}) {   // lollipop tree / blossom tree
  const g = group(o), h = o.h ?? 3, r = o.r ?? 1.3;
  cyl(0.12 * h / 3, 0.18 * h / 3, h * 0.6, o.trunk ?? '#7A4E2D', { parent: g, hw: 0.025 });
  const col = o.color ?? '#3FA34D';
  const n = o.puffs ?? 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = i === 0 ? 0 : r * 0.55;
    sphere(r * (i === 0 ? 1 : 0.68), col, { at: [Math.cos(a) * rr, h * 0.62 + r * 0.55 + (i === 0 ? 0.25 : 0), Math.sin(a) * rr], parent: g, seg: 14, hw: 0.04 });
  }
  return g;
}
export function bamboo(o = {}) {
  const g = group(o), n = o.n ?? 7;
  for (let i = 0; i < n; i++) {
    const x = (M.hash01(i, 41) - 0.5) * (o.w ?? 1.2), z = (M.hash01(i, 42) - 0.5) * 0.6, h = (o.h ?? 4) * (0.7 + M.hash01(i, 43) * 0.4);
    const s = cyl(0.05, 0.06, h, '#6DB33F', { at: [x, 0, z], parent: g, seg: 8, hw: 0.018, lw: 0.02 });
    s.rotation.z = (M.hash01(i, 44) - 0.5) * 0.15;
    for (let k = 1; k < 5; k++) { const lf = box(0.5, 0.02, 0.14, '#4E9A2F', { at: [x + 0.2, h * (0.5 + k * 0.1), z], parent: g, lw: 0.015 }); lf.rotation.y = M.hash01(i * 7 + k, 45) * 6; lf.rotation.z = -0.4; }
  }
  return g;
}
// rolling hills: one displaced plane (toon green), returns the mesh; height(x, z) for placing things
export function hills(size, o = {}) {
  const seg = o.seg ?? 120, amp = o.amp ?? 6, sc = o.scale ?? 0.025;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const height = (x, z) => { const d = Math.hypot(x - (o.flatAt?.[0] ?? 0), z - (o.flatAt?.[1] ?? 0)); const flat = M.clamp((d - (o.flatR ?? 20)) / 30); return amp * flat * (0.6 * Math.sin(x * sc + 1.3) * Math.cos(z * sc * 0.8) + 0.35 * Math.sin(x * sc * 2.3 + z * sc * 1.7) + 0.5); };
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, toon(o.color ?? '#74BD2A', { map: o.map }));
  m.receiveShadow = true;
  m.userData.height = height;
  return m;
}
// sky: a big inverted sphere with a vertical gradient (+ cartoon clouds painted in)
export function skyDome(top = '#5BC8F2', bottom = '#CFF2FF', o = {}) {
  const t = tex(64, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.55, bottom); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.r ?? 300, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10;
  return m;
}
export function cloud(o = {}) {
  const g = group(o), s = o.s ?? 1;
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad(), emissive: 0x9fb6c8, emissiveIntensity: 0.6 });
  [[0, 0, 0, 1.6], [1.6, -0.3, 0.2, 1.2], [-1.6, -0.4, 0, 1.1], [0.7, 0.7, -0.2, 1.1], [-0.6, 0.5, 0.3, 1.0]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 16, 10), mat); m.position.set(x * s, y * s, z * s); m.scale.y = 0.8; hull(m, 0.06 * s); g.add(m);
  });
  return g;
}
// ---------------------------------------------------------------- lights
export function lights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? 0xdff4ff, o.ground ?? 0xc9b48a, o.amb ?? 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.color ?? 0xfff1dc, o.key ?? 2.2);
  sun.position.set(...(o.dir ?? [-30, 50, 25]));
  sun.castShadow = o.shadow ?? true;
  const s = o.shadowSize ?? 40;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 200 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  return { hemi, sun };
}
// aim the sun's shadow box at a point (keep it tight around the shot)
export function sunAt(L, [x, y, z], dir = [-30, 50, 25], size) {
  L.sun.target.position.set(x, y, z);
  L.sun.position.set(x + dir[0], y + dir[1], z + dir[2]);
  if (size) { const c = L.sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); }
}
