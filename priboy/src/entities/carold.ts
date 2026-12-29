// Процедурный кузов: сечения вдоль машины, колёсные арки, остекление, светотехника, диски.
import * as THREE from 'three';
import { clamp, hexLin, lerp, smooth, TAU } from '../core/math';
import type { CarSpec, Livery } from './carspec';
import { MAX_WHEELS } from '../world/materials';

type P3 = [number, number, number];
/** Виды поверхностей — те же номера, что в шейдере кузова. */
export const CK = { paint: 0, paint2: 1, glass: 2, chrome: 3, rubber: 4, head: 5, brake: 6, plate: 7, color: 8, beaconR: 9, beaconB: 10, blinker: 11, interior: 12 } as const;

export class Shell {
  pos: number[] = []; nor: number[] = []; colr: number[] = []; car: number[] = []; uv: number[] = []; idx: number[] = [];
  kind = 0; wheel = 255; c: [number, number, number] = [1, 1, 1];
  set(kind: number, color = '#ffffff') { this.kind = kind; this.c = hexLin(color); return this; }
  v(p: P3, n: P3, u = 0, w = 0): number { this.pos.push(...p); this.nor.push(...n); this.colr.push(...this.c); this.car.push(this.kind, this.wheel); this.uv.push(u, w); return this.pos.length / 3 - 1; }
  /** Сетка точек со сглаженными нормалями. hint — куда смотрит наружу. */
  patch(g: P3[][], hint: P3 | ((p: P3) => P3), uv?: [number, number, number, number]) {
    const m = g.length, n = g[0].length, N: P3[] = Array.from({ length: m * n }, () => [0, 0, 0]);
    const F: { a: number; b: number; c: number; d: number; n: P3 }[] = [];
    let s = 0;
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) {
      const A = g[i][j], B = g[i][j + 1], C = g[i + 1][j + 1], D = g[i + 1][j];
      const e1: P3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], e2: P3 = [D[0] - B[0], D[1] - B[1], D[2] - B[2]];
      const q: P3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const h = typeof hint === 'function' ? hint([(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]) : hint;
      s += Math.sign(q[0] * h[0] + q[1] * h[1] + q[2] * h[2]);
      const a = i * n + j, b = a + 1, c = a + n + 1, d = a + n;
      F.push({ a, b, c, d, n: q });
      for (const k of [a, b, c, d]) { N[k][0] += q[0]; N[k][1] += q[1]; N[k][2] += q[2]; }
    }
    const f = s < 0 ? -1 : 1, base = this.pos.length / 3;
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = N[i * n + j], l = Math.hypot(...q) || 1; this.v(g[i][j], [(q[0] / l) * f, (q[1] / l) * f, (q[2] / l) * f], uv ? lerp(uv[0], uv[2], j / (n - 1)) : 0, uv ? lerp(uv[1], uv[3], i / (m - 1)) : 0); }
    for (const t of F) { if (Math.hypot(...t.n) < 1e-9) continue; if (f > 0) this.idx.push(base + t.a, base + t.b, base + t.c, base + t.a, base + t.c, base + t.d); else this.idx.push(base + t.a, base + t.c, base + t.b, base + t.a, base + t.d, base + t.c); }
  }
  box(cx: number, cy: number, cz: number, w: number, h: number, d: number) {
    const x = w / 2, y = h / 2, z = d / 2, p = (a: number, b: number, c: number): P3 => [cx + a * x, cy + b * y, cz + c * z];
    for (const [n, q] of [[[0, 0, 1], [p(-1, -1, 1), p(1, -1, 1), p(-1, 1, 1), p(1, 1, 1)]], [[0, 0, -1], [p(1, -1, -1), p(-1, -1, -1), p(1, 1, -1), p(-1, 1, -1)]], [[1, 0, 0], [p(1, -1, 1), p(1, -1, -1), p(1, 1, 1), p(1, 1, -1)]], [[-1, 0, 0], [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, -1), p(-1, 1, 1)]], [[0, 1, 0], [p(-1, 1, 1), p(1, 1, 1), p(-1, 1, -1), p(1, 1, -1)]], [[0, -1, 0], [p(-1, -1, -1), p(1, -1, -1), p(-1, -1, 1), p(1, -1, 1)]]] as [P3, P3[]][]) this.patch([[q[0], q[1]], [q[2], q[3]]], n, [0, 0, 1, 1]);
  }
  /** Тело вращения вокруг оси X (колесо): профиль [x, r]. */
  lathe(cx: number, cy: number, cz: number, prof: [number, number][], seg: number, out = true) {
    const g: P3[][] = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU; g.push(prof.map(([x, r]) => [cx + x, cy + Math.cos(a) * r, cz + Math.sin(a) * r] as P3)); }
    this.patch(g, (p) => { const k = out ? 1 : -1; return [0, (p[1] - cy) * k, (p[2] - cz) * k]; });
  }
  disc(cx: number, cy: number, cz: number, r: number, seg: number, n: P3) { // плоский диск, перпендикулярный X или Z
    const g: P3[][] = [[], []];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, u = Math.cos(a) * r, w = Math.sin(a) * r; g[0].push([cx, cy, cz]); g[1].push(Math.abs(n[0]) > 0.5 ? [cx, cy + u, cz + w] : [cx + u, cy + w, cz]); }
    const b = this.pos.length / 3;
    for (let i = 0; i <= seg; i++) { this.v(g[0][i], n); this.v(g[1][i], n); }
    const flip = Math.abs(n[0]) > 0.5 ? n[0] < 0 : n[2] < 0;
    for (let i = 0; i < seg; i++) { const a = b + i * 2; if (!flip) this.idx.push(a, a + 1, a + 3); else this.idx.push(a, a + 3, a + 1); }
  }
  tube(a: P3, b: P3, r: number, seg = 6) {
    const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f: P3 = [d[0] / l, d[1] / l, d[2] / l], u: P3 = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let x: P3 = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]; const xl = Math.hypot(...x); x = [x[0] / xl, x[1] / xl, x[2] / xl]; const y: P3 = [f[1] * x[2] - f[2] * x[1], f[2] * x[0] - f[0] * x[2], f[0] * x[1] - f[1] * x[0]];
    const g: P3[][] = [[], []];
    for (let i = 0; i <= seg; i++) { const q = (i / seg) * TAU, c = Math.cos(q) * r, s = Math.sin(q) * r; for (const [k, p] of [[0, a], [1, b]] as const) g[k].push([p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s]); }
    this.patch(g, (p) => { const t = ((p[0] - a[0]) * f[0] + (p[1] - a[1]) * f[1] + (p[2] - a[2]) * f[2]); return [p[0] - a[0] - f[0] * t, p[1] - a[1] - f[1] * t, p[2] - a[2] - f[2] * t]; });
  }
  blob(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, seg = 8, rings = 5) {
    const g: P3[][] = [];
    for (let j = 0; j <= rings; j++) { const la = -Math.PI / 2 + (Math.PI * j) / rings, row: P3[] = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU; row.push([cx + Math.cos(a) * Math.cos(la) * rx, cy + Math.sin(la) * ry, cz + Math.sin(a) * Math.cos(la) * rz]); } g.push(row); }
    this.patch(g, (p) => [p[0] - cx, p[1] - cy, p[2] - cz]);
  }
  /** Ободок фары: кольцо, вытянутое вперёд. */
  bezel(x: number, y: number, z: number, r0: number, r1: number, d: number) { const g: P3[][] = [[], []]; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; g[0].push([x + Math.cos(a) * r0, y + Math.sin(a) * r0, z]); g[1].push([x + Math.cos(a) * r1, y + Math.sin(a) * r1, z + d]); } this.patch(g, [0, 0, 1]); }
  /** Руль. */
  steering(x: number, y: number, z: number, r: number) { const p = (i: number): P3 => { const a = (i / 10) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85, z - Math.sin(a) * r * 0.45]; }; for (let i = 0; i < 10; i++) this.tube(p(i), p(i + 1), 0.018, 5); }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.colr, 3)); g.setAttribute('aCar', new THREE.Float32BufferAttribute(this.car, 2)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(this.idx, 1) : new THREE.Uint32BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); return g;
  }
}

/** Плавная кривая через точки (монотонная кубическая). */
function curve(pts: [number, number][]) {
  const n = pts.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1e-6));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

export interface CarLook { rim?: number; spoiler?: number; livery?: Livery; tint?: number; kit?: number }
export interface CarModel { geo: THREE.BufferGeometry; low: THREE.BufferGeometry; centers: THREE.Vector4[]; wheels: number; seat: P3; exhaust: P3[]; lampF: P3[]; lampR: P3[]; beacon: P3 | null }

const cache = new Map<string, CarModel>();
export function carModel(s: CarSpec, look: CarLook = {}): CarModel {
  const key = `${s.id}|${look.rim ?? s.rim}|${look.spoiler ?? 0}|${look.livery ?? 'none'}|${look.kit ?? 0}`;
  let m = cache.get(key);
  if (!m) { m = make(s, look); cache.set(key, m); }
  return m;
}

function make(s: CarSpec, look: CarLook): CarModel {
  const zf = s.L / 2 - s.fo, zr = zf - s.wb, tx = s.W / 2 - s.tw / 2 - 0.02;
  const centers: THREE.Vector4[] = [];
  const moto = s.cls === 'moto';
  if (moto) centers.push(new THREE.Vector4(0, s.R, zf, 1), new THREE.Vector4(0, s.R, zr, 0));
  else for (const [z, st] of [[zf, 1], [zr, 0]] as const) for (const x of [-tx, tx]) centers.push(new THREE.Vector4(x, s.R, z, st));
  if (s.cls === 'truck') for (const x of [-tx, tx]) centers.push(new THREE.Vector4(x, s.R, zr + 1.12, 0));
  const wheels = centers.length;
  while (centers.length < MAX_WHEELS) centers.push(new THREE.Vector4(0, 0, 0, 0));
  const hi = new Shell(), lo = new Shell();
  for (const [b, q] of [[hi, 2], [lo, 0]] as const) {
    if (moto) mopedBody(b, s, q); else if (s.cls === 'buggy') buggyBody(b, s, q); else body(b, s, look, q);
    for (let i = 0; i < wheels; i++) { b.wheel = i; const c = centers[i]; wheel(b, c.x, c.y, c.z, s.R, s.tw, moto ? 0 : Math.sign(c.x), look.rim ?? s.rim, q); }
    b.wheel = 255;
  }
  const lx = s.W * 0.36, ly = (s.nose + s.gc) * 0.55 + 0.08;
  const beacon: P3 | null = look.livery === 'police' || look.livery === 'ambulance' ? [0, s.H + 0.1, (0.5 - (s.g[1] + s.g[2]) / 2) * s.L] : null;
  return { geo: hi.build(), low: lo.build(), centers, wheels, seat: moto ? [0, 0.78, -0.22] : s.cls === 'buggy' ? [-0.36, 0.52, -0.1] : [-s.W * 0.22, s.belt * 0.6, 0.1], exhaust: [[-s.W * 0.3, s.gc + 0.08, -s.L / 2]], lampF: moto ? [[0, 0.86, s.L / 2 - 0.2]] : [[-lx, ly, s.L / 2], [lx, ly, s.L / 2]], lampR: moto ? [[0, 0.7, -s.L / 2]] : [[-lx, ly + 0.08, -s.L / 2], [lx, ly + 0.08, -s.L / 2]], beacon };
}

function wheel(b: Shell, x: number, y: number, z: number, R: number, w: number, side: number, rim: number, q: number) {
  const seg = q ? 22 : 10, h = w / 2, r = R * (rim === 0 ? 0.64 : 0.72);
  b.set(CK.rubber, '#17191b');
  if (q) b.lathe(x, y, z, [[-h * 0.8, r], [-h, r + 0.02], [-h, R * 0.93], [-h * 0.72, R], [h * 0.72, R], [h, R * 0.93], [h, r + 0.02], [h * 0.8, r]], seg);
  else b.lathe(x, y, z, [[-h, r], [-h, R], [h, R], [h, r]], seg);
  const faces = side === 0 ? [1, -1] : [side];
  for (const s of faces) {
    const fx = x + s * h * 0.55, n: P3 = [s, 0, 0];
    b.set(CK.rubber, '#0d0f10'); b.disc(x + s * h * 0.2, y, z, r, q ? 16 : 8, n);
    if (!q) { b.set(CK.chrome, rim === 0 ? '#aab0b2' : '#c9ced0'); b.disc(fx, y, z, r * 0.94, 8, n); continue; }
    b.set(CK.chrome, '#c3c9cc'); b.lathe(x, y, z, [[s * h * 0.35, r * 0.9], [s * h * 0.86, r * 0.985]], seg, false); b.lathe(x, y, z, [[s * h * 0.84, r * 0.93], [s * h * 0.86, r * 1.0]], seg);
    const sp = (a: number, w0: number, w1: number, r0: number, r1: number, kind: number = CK.chrome, color = '#d5dadc') => { // спица
      const c = Math.cos(a), t = Math.sin(a), P = (rr: number, ww: number, d: number): P3 => [fx + s * d, y + c * rr - t * ww, z + t * rr + c * ww];
      b.set(kind, color); b.patch([[P(r0, -w0, 0.012), P(r0, w0, 0.012)], [P(r1, -w1, 0.02), P(r1, w1, 0.02)]], n); b.patch([[P(r0, -w0, 0.012), P(r1, -w1, 0.02)], [P(r0, -w0, -0.03), P(r1, -w1, -0.02)]], [0, t, -c]); b.patch([[P(r0, w0, 0.012), P(r1, w1, 0.02)], [P(r0, w0, -0.03), P(r1, w1, -0.02)]], [0, -t, c]);
    };
    if (rim === 0) { b.set(CK.chrome, '#b9bfc1'); b.disc(fx, y, z, r * 0.92, 18, n); b.set(CK.rubber, '#33383a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.disc(fx + s * 0.006, y + Math.cos(a) * r * 0.66, z + Math.sin(a) * r * 0.66, r * 0.11, 6, n); } b.set(CK.chrome, '#e3e7e8'); b.lathe(fx, y, z, [[0, r * 0.36], [s * 0.035, r * 0.28], [s * 0.045, 0.001]], 12); }
    else if (rim === 1) { for (let i = 0; i < 5; i++) sp((i / 5) * TAU, r * 0.17, r * 0.13, r * 0.1, r * 0.95); }
    else if (rim === 2) { for (let i = 0; i < 6; i++) sp((i / 6) * TAU, r * 0.1, r * 0.2, r * 0.1, r * 0.95); }
    else if (rim === 3) { for (let i = 0; i < 5; i++) for (const d of [-0.16, 0.16]) sp((i / 5) * TAU + d, r * 0.05, r * 0.07, r * 0.14, r * 0.95, CK.rubber, '#2b3033'); }
    else for (let i = 0; i < 10; i++) sp((i / 10) * TAU, r * 0.05, r * 0.05, r * 0.14, r * 0.95);
    if (rim) { b.set(CK.chrome, '#aeb4b7'); b.lathe(fx, y, z, [[0, r * 0.2], [s * 0.028, r * 0.17], [s * 0.03, 0.001]], 10); b.set(CK.color, '#ff5a3c'); b.disc(x + s * h * 0.28, y, z, r * 0.6, 14, n); b.set(CK.chrome, '#8d9497'); b.disc(x + s * h * 0.32, y, z, r * 0.52, 14, n); }
  }
}

function body(b: Shell, s: CarSpec, look: CarLook, q: number) {
  const L = s.L, hw = s.W / 2, zF = L / 2, zR = -L / 2, box = s.cls === 'bus' || s.cls === 'truck' || s.cls === 'van';
  const zf = zF - s.fo, zr = zf - s.wb, Ra = s.R + (box ? 0.09 : 0.065);
  const gz = s.g.map((t) => zF - t * L), [zA, zB, zC, zD] = gz;
  const bus = s.cls === 'bus', truck = s.cls === 'truck', van = s.cls === 'van', cabL = truck ? 2.15 : 0;
  const rd = s.round, sill = s.gc;
  // линия верха: нос → капот → подоконник → багажник
  const yTop = bus ? curve([[zR, s.H * 0.93], [zR + 0.3, s.H * 0.985], [zF - 0.4, s.H * 0.985], [zF, s.H * 0.93]])
    : truck ? curve([[zF - cabL, s.H * 0.82], [zF - 0.5, s.H * 0.82], [zF, s.H * 0.76]])
    : van ? curve([[zR, s.H * 0.95], [zR + 0.25, s.H * 0.985], [zB - 0.2, s.H * 0.985], [zB + 0.12, s.H * 0.965], [zA - 0.02, s.hood + 0.05], [zA + 0.1, s.hood], [zF - 0.2, s.nose], [zF, s.nose - 0.1]])
    : curve([[zR, s.deck - 0.06 - 0.05 * rd], [zR + 0.12 + 0.12 * rd, s.deck], [Math.max(zD, zR + 0.3), lerp(s.deck, s.belt, 0.6)], [(zA + zD) / 2, s.belt], [zA, s.hood], [zF - 0.26 - 0.2 * rd, s.nose], [zF, s.nose - 0.05 - 0.1 * rd]]);
  const zBack = truck ? zF - cabL : zR;
  const wF = curve([[zBack, hw * (box ? 0.965 : 0.9 - 0.05 * rd)], [zBack + 0.16 + 0.2 * rd, hw * 0.975], [zBack + L * 0.24, hw], [zF - L * 0.26, hw], [zF - 0.24 - 0.22 * rd, hw * (0.985 - 0.03 * rd)], [zF, hw * (box ? 0.95 : 0.93 - 0.11 * rd)]]);
  const width = (z: number) => wF(z) + s.flare * (Math.exp(-Math.pow((z - zf) / 0.42, 2)) + 1.15 * Math.exp(-Math.pow((z - zr) / 0.46, 2))) - s.flare * 0.5;
  const yBot = curve([[zR, sill + 0.13], [zR + 0.34, sill + 0.05], [zr, sill], [zf, sill], [zF - 0.34, sill + 0.03], [zF, sill + 0.09]]);
  const arch = (z: number) => { let y = 0; for (const c of truck ? [zf] : [zf, zr]) { const d = Math.abs(z - c); if (d < Ra) y = Math.max(y, s.R + Math.sqrt(Ra * Ra - d * d)); } return y; };
  const bulgeF = box ? 0.1 : 0.12 + 0.1 * rd, bulgeR = box ? 0.05 : 0.07 + 0.08 * rd;
  const rakeF = (y: number) => bus ? smooth(1.2, s.H, y) * 0.22 : truck ? smooth(1.3, s.H * 0.82, y) * 0.3 : (box ? 0 : 0.05 * rd * smooth(sill + 0.3, s.nose, y)) + 0.05 * rd * (1 - smooth(sill, sill + 0.24, y));
  const rakeR = (y: number) => (box ? 0 : 0.07 * rd * smooth(sill + 0.35, s.deck, y) + 0.08 * (1 - smooth(sill, sill + 0.3, y)));
  const endF = 0.55, endR = 0.45;
  /** Сечение: доли ширины и высоты снизу вверх; ниже arch тело вырезано. */
  const T: [number, number][] = q ? [[0.9, 0], [0.975, 0.07], [1, 0.3], [0.998, 0.62], [0.985 - 0.02 * rd, 0.86], [0.955 - 0.05 * rd, 0.955], [0.9 - 0.08 * rd, 1]] : [[0.93, 0], [1, 0.25], [0.99, 0.75], [0.9 - 0.06 * rd, 1]];
  const top = T.length - 1;
  const pt = (z: number, i: number, sg: number, xk = 1): P3 => {
    const w = width(z), yb = Math.max(yBot(z), arch(z)), yt = yTop(z), y = lerp(yb, yt, T[i][1]), x = w * T[i][0] * xk;
    const u = x / (w * T[Math.min(i, top)][0] || 1), kf = smooth(zF - endF, zF, z), kr = 1 - smooth(zBack, zBack + endR, z);
    return [sg * x, y, z + kf * (bulgeF * (1 - u * u) - rakeF(y)) - kr * (bulgeR * (1 - u * u) - rakeR(y))];
  };
  /** Точка на борту по доле высоты t (0 — порог, 1 — плечо). */
  const side = (z: number, t: number, sg: number, off = 0.006): P3 => {
    let i = 0; while (i < top - 1 && T[i + 1][1] < t) i++;
    const k = clamp((t - T[i][1]) / (T[i + 1][1] - T[i][1]), 0, 1), a = pt(z, i, sg), c = pt(z, i + 1, sg);
    return [lerp(a[0], c[0], k) + sg * off, lerp(a[1], c[1], k), lerp(a[2], c[2], k)];
  };
  const sideAtY = (z: number, y: number, sg: number, off = 0.006) => { const yb = Math.max(yBot(z), arch(z)); return side(z, clamp((y - yb) / (yTop(z) - yb), 0, 1), sg, off); };
  // станции: чаще у арок и торцов
  const st = new Set<number>();
  const add = (z: number) => { if (z >= zBack && z <= zF) st.add(Math.round(z * 1000) / 1000); };
  add(zBack); add(zF); for (const d of q ? [0.05, 0.13, 0.26, 0.42] : [0.15]) { add(zBack + d); add(zF - d); }
  for (const c of truck ? [zf] : [zf, zr]) { const N = q ? 12 : 6; for (let i = 0; i <= N; i++) add(c + Math.cos((i / N) * Math.PI) * Ra * 0.9995); add(c - Ra - 0.012); add(c + Ra + 0.012); }
  for (let z = zBack; z < zF; z += q ? 0.3 : 0.9) add(z);
  if (!box) for (const z of [zA, zD]) { add(z); add(z + 0.06); add(z - 0.06); }
  if (van) { add(zA); add(zB); add(zA + 0.1); add((zA + zB) / 2); }
  const Z = [...st].sort((a, c) => a - c).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.008);
  b.set(CK.paint);
  for (const sg of [1, -1]) b.patch(Z.map((z) => T.map((_, i) => pt(z, i, sg))), [sg, 0.2, 0]);
  // верх: капот, багажник; под крышей не нужен
  const topRow = (z: number): P3[] => [-1, -0.62, -0.25, 0.25, 0.62, 1].map((u) => { const p = pt(z, top, 1, Math.abs(u)); return [u < 0 ? -p[0] : p[0], p[1] + 0.03 * (1 - u * u) * (z > zF - 0.1 || z < zBack + 0.05 ? 0.2 : 1) * (truck || bus ? 1.6 : 1), p[2]]; });
  const strips = box ? [Z] : [Z.filter((z) => z >= zA - 0.07), Z.filter((z) => z <= zD + 0.07)];
  for (const zs of strips) if (zs.length > 1) b.patch(zs.map(topRow), [0, 1, 0]);
  // торцы
  const cap = (front: boolean) => { const z = front ? zF : zBack; return (u: number, v: number, off = 0): P3 => { let i = 0; while (i < top - 1 && T[i + 1][1] < v) i++; const k = clamp((v - T[i][1]) / (T[i + 1][1] - T[i][1]), 0, 1), w = width(z) * lerp(T[i][0], T[i + 1][0], k), y = lerp(yBot(z), yTop(z), v); return [u * w, y, front ? z + bulgeF * (1 - u * u) - rakeF(y) + off : z - bulgeR * (1 - u * u) + rakeR(y) - off]; }; };
  const cf = cap(true), cr = cap(false), Hf = yTop(zF) - yBot(zF), Hr = yTop(zBack) - yBot(zBack);
  const vF = (y: number) => clamp((y - yBot(zF)) / Hf, 0, 1), vR = (y: number) => clamp((y - yBot(zBack)) / Hr, 0, 1);
  const us = q ? [-1, -0.88, -0.75, -0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1] : [-1, -0.4, 0.4, 1];
  const vs = q ? [0, 0.07, 0.15, 0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.955, 1] : T.map((t) => t[1]);
  b.patch(vs.map((v) => us.map((u) => cf(u, v))), [0, 0, 1]); b.patch(vs.map((v) => us.map((u) => cr(u, v))), [0, 0, -1]);
  const rect = (c: typeof cf, u0: number, u1: number, v0: number, v1: number, off: number, n = 3, uv?: [number, number, number, number]) => { const g: P3[][] = [], m = Math.max(2, Math.ceil((v1 - v0) * 12)); for (let i = 0; i <= m; i++) { const r: P3[] = []; for (let j = 0; j <= n; j++) r.push(c(lerp(u0, u1, j / n), lerp(v0, v1, i / m), off)); g.push(r); } b.patch(g, c === cf ? [0, 0, 1] : [0, 0, -1], uv); };
  // днище и колёсные ниши
  b.set(CK.rubber, '#0b0c0d'); b.patch([[[-hw * 0.88, sill + 0.03, zBack + 0.1], [hw * 0.88, sill + 0.03, zBack + 0.1]], [[-hw * 0.88, sill + 0.03, zF - 0.12], [hw * 0.88, sill + 0.03, zF - 0.12]]], [0, -1, 0]);
  for (const c of truck ? [zf] : [zf, zr]) for (const sg of [1, -1]) {
    const N = q ? 12 : 6, g: P3[][] = [[], []], w = width(c) * 0.985, wi = hw - s.tw - 0.16;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, z = c + Math.cos(a) * Ra, y = s.R + Math.sin(a) * Ra; g[0].push([sg * w, y, z]); g[1].push([sg * wi, y, z]); }
    b.patch(g, (p) => [0, s.R - p[1], c - p[2]]);
    const f: P3[][] = [g[1], g[1].map((p) => [p[0], sill + 0.02, p[2]])]; b.patch(f, [sg, 0, 0]);
    if (q) { b.set(s.flare > 0.04 || s.cls === 'suv' ? CK.rubber : CK.paint, s.flare > 0.04 && s.cls !== 'suv' ? '#ffffff' : '#1a1d1f'); if (s.cls === 'suv') { const e: P3[][] = [[], []]; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, z0 = c + Math.cos(a) * Ra, z1 = c + Math.cos(a) * (Ra + 0.07); e[0].push([sg * (width(z0) + 0.012), s.R + Math.sin(a) * Ra, z0]); e[1].push([sg * (width(z1) + 0.008), s.R + Math.sin(a) * (Ra + 0.07), z1]); } b.patch(e, [sg, 0.2, 0]); } b.set(CK.rubber, '#0b0c0d'); }
  }

  const liv = look.livery ?? 'none';
  // остекление и крыша легковых
  if (!box) {
    const wb = (z: number) => width(z) * T[top][0] - 0.012, wr = hw * s.roofK, yr = s.H - 0.05, yB = (z: number) => yTop(z) + 0.012;
    const zfr = (t: number) => lerp(zA, zB, t), zrr = (t: number) => lerp(zD, zC, t);
    const S = (u: number, t: number, sg: number, off = 0): P3 => { const z = lerp(zfr(t), zrr(t), u), y = lerp(yB(z), yr, t) - 0.035 * t * Math.pow(Math.abs(u - 0.42) * 1.9, 2.2), k = Math.pow(t, 1.25), x = lerp(wb(clamp(z, zD, zA)), wr * (1 - 0.1 * Math.pow(Math.abs(u - 0.45) * 2, 2)), k); return [sg * (x + off), y + off * 0.3, z]; };
    const us2 = q ? [0, 0.12, 0.28, 0.45, 0.62, 0.8, 0.92, 1] : [0, 0.33, 0.66, 1], ts = q ? [0, 0.3, 0.62, 0.86, 1] : [0, 1];
    b.set(CK.paint); for (const sg of [1, -1]) b.patch(ts.map((t) => us2.map((u) => S(u, t, sg))), [sg, 0.3, 0]);
    // крыша
    const xs = q ? [-1, -0.8, -0.4, 0, 0.4, 0.8, 1] : [-1, 0, 1]; b.patch(us2.map((u) => xs.map((x) => { const p = S(u, 1, 1); return [p[0] * x, p[1] + 0.045 * (1 - x * x), p[2]] as P3; })), [0, 1, 0]);
    // лобовое и заднее стекло
    const scr = (u: number, sgz: 1 | -1, off = 0) => (x: number, t: number): P3 => { const p = S(u, t, 1); return [p[0] * x, p[1] + 0.045 * (1 - x * x) * t + off * 0.6, p[2] + sgz * ((0.09 * (1 - x * x)) * (1 - 0.6 * t) + off)]; };
    const tt = q ? [0, 0.35, 0.7, 1] : [0, 1], xx = q ? [-1, -0.7, -0.3, 0.3, 0.7, 1] : [-1, 0, 1];
    for (const [u, z] of [[0, 1], [1, -1]] as const) { const f = scr(u, z); b.set(CK.paint); b.patch(tt.map((t) => xx.map((x) => f(x, t))), [0, 0.5, z]); const h = scr(u, z, 0.009); b.set(CK.glass, '#1b2428'); b.patch(tt.map((t) => xx.map((x) => h(x * 0.93, lerp(0.05, 0.93, t)))), [0, 0.5, z]); }
    // боковые стёкла
    const win: [number, number][] = s.doors === 4 ? (s.g[2] > 0.8 ? [[0.13, 0.42], [0.46, 0.72], [0.76, 0.93]] : [[0.15, 0.47], [0.51, 0.84]]) : s.cls === 'hyper' ? [[0.2, 0.68]] : [[0.17, 0.58], [0.63, 0.86]];
    b.set(CK.glass, '#1b2428'); for (const sg of [1, -1]) for (const [u0, u1] of win) b.patch((q ? [0.1, 0.4, 0.7, 0.9] : [0.1, 0.9]).map((t) => (q ? [0, 0.33, 0.66, 1] : [0, 1]).map((k) => S(lerp(u0, u1, k) + (u0 < 0.25 && k === 0 ? 0.05 * t : 0), t, sg, 0.008))), [sg, 0.3, 0]);
    if (q) { // молдинг, зеркала, ручки, швы
      b.set(s.grille === 'chrome' || s.cls === 'sedan' ? CK.chrome : CK.rubber, s.grille === 'chrome' ? '#e4e8e9' : '#1a1d1f'); for (const sg of [1, -1]) b.patch([[0.05, 0.3, 0.6, 0.93].map((u) => S(u, 0.035, sg, 0.012)), [0.05, 0.3, 0.6, 0.93].map((u) => S(u, 0.075, sg, 0.012))], [sg, 0.2, 0]);
      for (const sg of [1, -1]) { const p = S(0.11, 0.1, sg, 0.02), mx = p[0] + sg * 0.11, my = p[1] + 0.07, mz = p[2] - 0.02; b.set(CK.rubber, '#1a1d1f'); b.tube(p, [mx, my - 0.02, mz], 0.018, 5); b.set(CK.paint); b.blob(mx, my, mz, 0.095, 0.062, 0.06, 8, 5); b.set(CK.glass, '#9fb0b6'); b.patch([[[mx - 0.07, my - 0.04, mz - 0.062], [mx + 0.07, my - 0.04, mz - 0.062]], [[mx - 0.07, my + 0.04, mz - 0.062], [mx + 0.07, my + 0.04, mz - 0.062]]], [0, 0, -1]); }
      const seamZ = (u: number) => S(u, 0, 1)[2], seams = s.doors === 4 ? [seamZ(0.06), seamZ(win[0][1] + 0.02), Math.max(seamZ(win[1][1] + 0.02), zr + Ra + 0.06)] : [seamZ(0.08), seamZ(win[0][1] + 0.04)];
      b.set(CK.rubber, '#0c0e0f'); for (const sg of [1, -1]) { for (const z of seams) { const ts3 = [0.08, 0.3, 0.55, 0.8, 0.97]; b.patch(ts3.map((t) => [side(z - 0.006, t, sg, 0.004), side(z + 0.006, t, sg, 0.004)]), [sg, 0, 0]); } const zl = [seams[seams.length - 1], (seams[0] + seams[seams.length - 1]) / 2, seams[0]]; b.patch([zl.map((z) => side(z, 0.075, sg, 0.004)), zl.map((z) => side(z, 0.095, sg, 0.004))], [sg, 0, 0]); }
      b.set(s.grille === 'chrome' ? CK.chrome : CK.paint, '#ffffff'); for (const sg of [1, -1]) for (let i = 1; i < seams.length; i++) { const p = side(seams[i] + 0.2, 0.86, sg, 0.02); b.box(p[0], p[1], p[2], 0.028, 0.026, 0.17); }
      if (s.cls === 'suv') { b.set(CK.chrome, '#c9ced0'); for (const sg of [1, -1]) { const a = S(0.2, 1, sg), c = S(0.86, 1, sg); b.tube([a[0] * 0.93, a[1] + 0.07, a[2]], [c[0] * 0.93, c[1] + 0.07, c[2]], 0.022, 6); for (const u of [0.24, 0.5, 0.8]) { const p = S(u, 1, sg); b.tube([p[0] * 0.93, p[1], p[2]], [p[0] * 0.93, p[1] + 0.07, p[2]], 0.02, 5); } } }
    }
    const roofZ = lerp(zB, zC, 0.32), ry = s.H + 0.01;
    if (liv === 'taxi') { b.set(CK.color, '#ffd23f'); b.box(0, ry + 0.1, roofZ, 0.5, 0.17, 0.2); b.set(CK.plate, '#ffffff'); for (const z of [1, -1]) b.patch([[[-0.24 * z, ry + 0.03, roofZ + 0.103 * z], [0.24 * z, ry + 0.03, roofZ + 0.103 * z]], [[-0.24 * z, ry + 0.17, roofZ + 0.103 * z], [0.24 * z, ry + 0.17, roofZ + 0.103 * z]]], [0, 0, z], [0, 0.52, 1, 1]); }
    if (liv === 'police') { b.set(CK.rubber, '#15181a'); b.box(0, ry + 0.03, roofZ, 1.15, 0.05, 0.26); b.set(CK.beaconR, '#ff4a3a'); b.box(-0.36, ry + 0.1, roofZ, 0.4, 0.1, 0.22); b.set(CK.beaconB, '#3f7dff'); b.box(0.36, ry + 0.1, roofZ, 0.4, 0.1, 0.22); b.set(CK.chrome, '#d5dadc'); b.box(0, ry + 0.09, roofZ, 0.3, 0.08, 0.2); }
  }

  if (van) { // фургон: лобовое — часть кузова
    b.set(CK.glass, '#1b2428'); const zs = q ? [0.06, 0.35, 0.65, 0.94] : [0.06, 0.94]; b.patch(zs.map((t) => { const z = lerp(zA, zB, t), r = topRow(z); return [-0.9, -0.5, 0, 0.5, 0.9].map((u) => { const w = r[5][0], p = pt(z, top, 1, 0); return [u * w, lerp(r[2][1], r[0][1], u * u) + 0.012, p[2] + 0.012] as P3; }); }), [0, 0.6, 1]);
    for (const sg of [1, -1]) { b.set(CK.glass, '#1b2428'); const z0 = zA - 0.26, z1 = zB - 0.62; b.patch((q ? [0, 0.5, 1] : [0, 1]).map((t) => [0, 0.5, 1].map((k) => sideAtY(lerp(lerp(zA - 0.06, z0 - 0.1, t), z1, k), lerp(s.belt, s.H * 0.84, t), sg, 0.01))), [sg, 0.1, 0]); if (q) { b.set(CK.rubber, '#0c0e0f'); for (const z of [zA + 0.02, z1 - 0.06, z1 - 1.25]) b.patch([0.08, 0.3, 0.5, 0.75, 0.93].map((t) => [side(z - 0.006, t, sg, 0.004), side(z + 0.006, t, sg, 0.004)]), [sg, 0, 0]); const p = sideAtY(zA - 0.12, s.belt + 0.1, sg, 0.02); b.set(CK.rubber, '#15181a'); b.box(p[0] + sg * 0.14, p[1] + 0.16, p[2] + 0.05, 0.12, 0.34, 0.1); b.tube(p, [p[0] + sg * 0.12, p[1] + 0.06, p[2] + 0.04], 0.02, 5); } }
    if (q) { b.set(CK.rubber, '#0c0e0f'); rect(cr, -0.006, 0.006, 0.08, 0.95, 0.006, 1); } b.set(CK.glass, '#1b2428'); for (const e of [-1, 1]) rect(cr, e * 0.12, e * 0.72, 0.56, 0.84, 0.01, 2);
  }
  if (bus) {
    b.set(CK.glass, '#1b2428'); rect(cf, -0.94, 0.94, 0.34, 0.86, 0.012, 6); rect(cr, -0.8, 0.8, 0.5, 0.84, 0.012, 4);
    b.set(CK.plate, '#ffffff'); rect(cf, -0.42, 0.42, 0.88, 0.975, 0.02, 2, [0, 0.52, 1, 1]);
    for (const sg of [1, -1]) {
      const win = (a: number, c: number, door: boolean) => { b.set(CK.glass, door ? '#26343a' : '#1b2428'); b.patch([door ? 0.05 : 0.4, 0.3, 0.62, 0.84].filter((t) => door || t >= 0.4).map((t) => [side(a, t, sg, 0.012), side((a + c) / 2, t, sg, 0.012), side(c, t, sg, 0.012)]), [sg, 0, 0]); if (door && q) { b.set(CK.rubber, '#15181a'); for (const m of [a, (a + c) / 2, c]) b.patch([0.05, 0.4, 0.84].map((t) => [side(m - 0.03, t, sg, 0.02), side(m + 0.03, t, sg, 0.02)]), [sg, 0, 0]); } };
      const cuts = [0.3, 1.36, 2.7, 4.05, 5.4, 6.75, 8.1, s.L - 0.45];
      for (let i = 0; i < cuts.length - 1; i++) win(zF - cuts[i] - 0.05, zF - cuts[i + 1] + 0.05, sg < 0 && (i === 0 || i === 3));
      b.set(CK.color, '#fbf6ea'); b.patch([0.27, 0.33].map((t) => [zF - 0.2, 1.4, 0, -1.4, zR + 0.2].map((z) => side(clamp(z, zR + 0.05, zF - 0.05), t, sg, 0.01))), [sg, 0, 0]);
      if (q) { b.set(CK.rubber, '#15181a'); b.box(sg * (hw + 0.2), 2.2, zF - 0.05, 0.16, 0.42, 0.12); b.tube([sg * hw * 0.93, 2.5, zF - 0.2], [sg * (hw + 0.18), 2.42, zF - 0.04], 0.022, 5); } }
    b.set(CK.color, '#e9ecea'); b.box(0, s.H + 0.04, -1.4, 1.5, 0.24, 2.2);
  }
  if (truck) { // кабина + фургон на раме
    b.set(CK.glass, '#1b2428'); rect(cf, -0.93, 0.93, 0.47, 0.86, 0.012, 6); for (const sg of [1, -1]) { b.patch([0.5, 0.68, 0.86].map((t) => [side(zF - 0.42, t, sg, 0.012), side(zF - 0.85, t, sg, 0.012), side(zF - 1.35, t, sg, 0.012)]), [sg, 0, 0]); if (q) { b.set(CK.rubber, '#15181a'); b.box(sg * (hw + 0.2), 2.15, zF - 0.32, 0.14, 0.5, 0.2); b.tube([sg * hw * 0.95, 2.35, zF - 0.4], [sg * (hw + 0.18), 2.3, zF - 0.32], 0.022, 5); b.box(sg * hw * 0.93, 0.62, zF - 1.02 - 0.75, 0.26, 0.08, 0.5); b.set(CK.glass, '#1b2428'); } }
    b.set(CK.rubber, '#1d2123'); b.box(0, s.gc + 0.42, -0.7, 0.9, 0.24, L - 1.9); const z1 = zF - cabL - 0.12, z0 = zR + 0.02; b.set(CK.paint2, '#ffffff'); b.box(0, 1.12 + (s.H - 1.12) / 2, (z0 + z1) / 2, s.W, s.H - 1.12, z1 - z0); b.set(CK.chrome, '#aab1b4'); for (const sg of [1, -1]) { b.box(sg * (hw + 0.005), 1.18, (z0 + z1) / 2, 0.02, 0.1, z1 - z0); b.box(sg * (hw + 0.005), s.H - 0.05, (z0 + z1) / 2, 0.02, 0.1, z1 - z0); b.box(sg * 0.02, 1.95, z0 - 0.006, 0.02, 1.6, 0.02); }
    b.set(CK.color, '#ffb36b'); for (const sg of [1, -1]) b.box(sg * (hw + 0.008), 2.2, (z0 + z1) / 2, 0.012, 0.5, (z1 - z0) * 0.8); b.set(CK.chrome, '#c9ced0'); b.tube([0.98, 0.75, z1 - 1.5], [0.98, 0.75, z1 - 0.4], 0.27, 12); b.set(CK.rubber, '#15181a'); b.box(0, 0.62, zR + 0.12, s.W * 0.9, 0.16, 0.1); for (const sg of [1, -1]) { b.box(sg * tx(s), s.R * 2 + 0.12, zr + 0.56, s.tw + 0.08, 0.05, 2.1); }
    b.set(CK.brake, '#c8281c'); for (const e of [-1, 1]) b.box(e * 0.95, 0.8, zR + 0.06, 0.36, 0.16, 0.05); b.set(CK.plate, '#ffffff'); plate(b, [0, 0.62, zR + 0.06], -1);
  }

  // светотехника, решётка, бамперы, номера
  /** Наклонная накладка на торец: сетка достаточно частая, чтобы повторять изгиб кузова. */
  const band = (c: typeof cf, e: number, u0: number, u1: number, lo: (k: number) => number, hi: (k: number) => number, off: number, n = 7, m = 3) => { const g: P3[][] = []; for (let i = 0; i <= m; i++) { const r: P3[] = []; for (let j = 0; j <= n; j++) { const k = j / n; r.push(c(e * lerp(u0, u1, k), lerp(lo(k), hi(k), i / m), off)); } g.push(r); } b.patch(g, c === cf ? [0, 0, 1] : [0, 0, -1]); };
  /** Заход фары на крыло: столбцы стоят на тех же сечениях, что и кузов. */
  const wing = (e: number, front: boolean, t0: number, t1: number) => { const z0 = front ? zF : zR, d = front ? -1 : 1, g: P3[][] = []; for (let i = 0; i <= 4; i++) g.push([0.02, 0.05, 0.13, 0.2, 0.26].map((q0, j) => { const k = Math.max(0, (j - 1) / 3); return side(z0 + d * q0, lerp(lerp(t0, t1, 0.55 * k), t1, i / 4), e, 0.014); })); b.patch(g, [e, 0, front ? 0.3 : -0.3]); };
  const yN = box ? (bus ? 0.72 : truck ? 0.95 : s.nose - 0.12) : lerp(yBot(zF), yTop(zF), 0.68), vh = 0.075 / Hf;
  if (s.lights === 'round') { for (const e of [-1, 1]) { const p = cf(e * 0.72, vF(yN), 0.012), r = s.cls === 'hatch' ? 0.105 : 0.095; b.set(CK.chrome, '#dfe4e5'); b.bezel(p[0], p[1], p[2], r * 1.22, r, 0.02); b.set(CK.head, '#f4f6ee'); b.disc(p[0], p[1], p[2] + 0.022, r, q ? 14 : 8, [0, 0, 1]); b.set(CK.blinker, '#ff9a2e'); const c = cf(e * 0.72, vF(yN - 0.17), 0.014); b.box(c[0], c[1], c[2], 0.14, 0.045, 0.02); } }
  else if (s.lights === 'rect') { b.set(CK.head, '#f4f6ee'); const v = vF(yN); for (const e of [-1, 1]) { rect(cf, e * 0.56, e * 0.985, v - vh * 1.05, v + vh * 1.15, 0.014, q ? 6 : 3); if (q && !box) wing(e, true, v - vh, v + vh * 1.1); b.set(CK.blinker, '#ff9a2e'); rect(cf, e * 0.88, e * 0.99, v - vh * 1.05, v + vh * 1.15, 0.021, 2); b.set(CK.head, '#f4f6ee'); } }
  else if (s.lights === 'slim') { const v = vF(yN + 0.03); for (const e of [-1, 1]) { 
    // хищный прищур: тёмный корпус, сверху полоса света, под ней две линзы
    b.set(CK.rubber, '#101213'); band(cf, e, 0.5, 0.97, (k) => v + vh * lerp(-0.95, -0.5, k), (k) => v + vh * lerp(0.5, 1.15, k), 0.013); b.set(CK.head, '#f4f8ff');
    band(cf, e, 0.53, 0.95, (k) => v + vh * lerp(0.1, 0.72, k), (k) => v + vh * lerp(0.4, 1.02, k), 0.026);
    for (const [a, c] of [[0.6, 0.7], [0.75, 0.85]]) band(cf, e, a, c, () => v + vh * lerp(-0.72, -0.36, a), () => v + vh * lerp(-0.12, 0.3, a), 0.026, 2, 2); } }
  else { b.set(CK.head, '#eaf6ff'); const v = vF(yN + 0.06); rect(cf, -0.96, 0.96, v - vh * 0.18, v + vh * 0.18, 0.016, 8); for (const e of [-1, 1]) band(cf, e, 0.68, 0.95, (k) => v - vh * lerp(0.95, 1.35, k), () => v - vh * 0.45, 0.018, 5, 2); }
  // решётка
  const vg = vF(yN);
  if (s.grille === 'chrome') { b.set(CK.rubber, '#15181a'); rect(cf, -0.56, 0.56, vg - vh * 1.3, vg + vh * 1.3, 0.008, 4); b.set(CK.chrome, '#e4e8e9'); if (q) for (let i = 0; i < 9; i++) { const u = -0.5 + i * 0.125; rect(cf, u - 0.012, u + 0.012, vg - vh * 1.2, vg + vh * 1.2, 0.02, 1); } rect(cf, -0.57, 0.57, vg + vh * 1.2, vg + vh * 1.5, 0.022, 4); rect(cf, -0.57, 0.57, vg - vh * 1.5, vg - vh * 1.2, 0.022, 4); }
  if (s.grille === 'black') { b.set(CK.rubber, '#15181a'); rect(cf, -0.5, 0.5, vg - vh * 0.7, vg + vh * 0.9, 0.012, 4); b.set(CK.chrome, '#cfd4d6'); rect(cf, -0.5, 0.5, vg + vh * 0.05, vg + vh * 0.25, 0.018, 4); }
  if (s.grille === 'wide') { const k = truck ? 2.4 : 1.7; b.set(CK.rubber, '#101213'); rect(cf, -0.44, 0.44, vg - vh * k, vg + vh * 1.0, 0.012, 4); b.set(CK.chrome, '#c3c9cc'); if (q) for (let i = 0; i < 5; i++) { const v = lerp(vg - vh * k, vg + vh, (i + 0.5) / 5); rect(cf, -0.42, 0.42, v - vh * 0.07, v + vh * 0.07, 0.02, 4); } rect(cf, -0.46, 0.46, vg + vh * 0.95, vg + vh * 1.12, 0.022, 4); }
  { b.set(CK.chrome, '#e9edee'); const p = cf(0, vF(yTop(zF) - (box ? 0.2 : 0.07)), 0.024); if (!bus) b.blob(p[0], p[1], p[2], 0.055, 0.032, 0.012, 8, 4); }
  const chromeB = s.grille === 'chrome';
  if (chromeB) { for (const [c, n] of [[cf, 1], [cr, -1]] as const) { b.set(CK.chrome, '#e4e8e9'); const v = c === cf ? vF(s.gc + 0.27) : vR(s.gc + 0.3), g: P3[][] = [[], [], []]; for (let j = 0; j <= 6; j++) { const u = lerp(-1.02, 1.02, j / 6); g[0].push(c(u, v - 0.09, 0.05)); g[1].push(c(u, v, 0.085)); g[2].push(c(u, v + 0.09, 0.05)); } b.patch(g, [0, 0, n]); b.set(CK.rubber, '#15181a'); for (const e of [-0.5, 0.5]) { const p = c(e, v, 0.1); b.box(p[0], p[1], p[2], 0.06, 0.15, 0.04); } } }
  else if (!truck) { b.set(CK.rubber, '#15181a'); const v = vF(yBot(zF) + 0.13); rect(cf, -0.72, 0.72, v - 0.07 / Hf, v + 0.075 / Hf, 0.01, 6); if (s.cls === 'sport' || s.cls === 'hyper') { const roof = vF(yN) - vh * 1.55; for (const e of [-1, 1]) if (roof > v) band(cf, e, 0.76, 0.96, () => v - 0.05 / Hf, (k) => Math.min(roof, v + 0.1 / Hf) - vh * 0.5 * (1 - k), 0.013, 4, 2); b.set(CK.rubber, '#1c1f21'); const g: P3[][] = [[], []]; for (let j = 0; j <= 6; j++) { const u = lerp(-1, 1, j / 6), p = cf(u, 0, 0); g[0].push([p[0], p[1] - 0.012, p[2] + 0.07]); g[1].push([p[0], p[1] - 0.012, p[2] - 0.2]); } b.patch(g, [0, 1, 0]); } const w = vR(yBot(zR) + 0.12); b.set(CK.rubber, '#15181a'); rect(cr, -0.86, 0.86, 0.01, w, 0.01, 6); }
  // задние фонари
  const yT = box ? (bus ? 0.95 : 1.15) : lerp(yBot(zR), yTop(zR), 0.72), vt = vR(yT), h2 = 0.07 / Hr;
  if (!truck) {
    b.set(CK.brake, '#b3180f');
    if (van || bus) for (const e of [-1, 1]) rect(cr, e * 0.86, e * 0.985, vt - h2 * 2, vt + h2 * 2, 0.014, 1);
    else if (s.lights === 'round') for (const e of [-1, 1]) { rect(cr, e * 0.6, e * 0.95, vt - h2 * 0.8, vt + h2 * 0.8, 0.014, 2); b.set(CK.blinker, '#ff9a2e'); rect(cr, e * 0.82, e * 0.95, vt - h2 * 0.8, vt + h2 * 0.8, 0.018, 1); b.set(CK.brake, '#b3180f'); }
    else if (s.lights === 'strip' || s.cls === 'sport') { rect(cr, -0.95, 0.95, vt - h2 * 0.25, vt + h2 * 0.35, 0.016, 8); for (const e of [-1, 1]) rect(cr, e * 0.72, e * 0.95, vt - h2 * 1.1, vt - h2 * 0.25, 0.014, 2); }
    else for (const e of [-1, 1]) { rect(cr, e * 0.56, e * 0.985, vt - h2 * 0.9, vt + h2 * 1.0, 0.014, q ? 6 : 3); if (q) wing(e, false, vt - h2 * 0.9, vt + h2); b.set(CK.chrome, '#e9edee'); rect(cr, e * 0.62, e * 0.74, vt - h2 * 0.3, vt + h2 * 0.35, 0.018, 1); b.set(CK.brake, '#b3180f'); }
    b.set(CK.plate, '#ffffff'); const p = cr(0, box ? vR(0.62) : vR(Math.max(yT - 0.2, s.gc + 0.3)), 0.02 + (chromeB ? 0.09 : 0)); plate(b, p, -1);
  }
  { b.set(CK.plate, '#ffffff'); const p = cf(0, vF(s.gc + (truck ? 0.2 : box ? 0.3 : 0.16)), 0.024 + (chromeB ? 0.09 : 0)); plate(b, p, 1); }
  if (q && !box && s.cls !== 'hyper') { b.set(CK.chrome, '#b5bbbe'); for (const e of s.cls === 'sport' ? [-0.6, 0.6] : [-0.55]) { const p = cr(e, 0.03, 0); b.tube([p[0], p[1] + 0.02, p[2] + 0.2], [p[0], p[1] + 0.02, p[2] - 0.05], 0.04, 8); } }
  // спойлеры и обвес
  const sp = look.spoiler ?? (s.cls === 'sport' ? 1 : s.cls === 'hyper' ? 2 : 0);
  if (sp && !box) { const y = s.deck, w = hw * 0.86, h = sp === 1 ? 0.09 : sp === 2 ? 0.2 : 0.32, z = zR + 0.16; b.set(sp === 3 ? CK.rubber : CK.paint, sp === 3 ? '#1c1f21' : '#ffffff'); b.patch([[-w, 0, w].map((x) => [x, y + h + 0.03, z - 0.18] as P3), [-w, 0, w].map((x) => [x, y + h, z + 0.12] as P3)], [0, 1, 0]); b.patch([[-w, 0, w].map((x) => [x, y + h + 0.005, z - 0.18] as P3), [-w, 0, w].map((x) => [x, y + h - 0.03, z + 0.12] as P3)], [0, -1, 0]); b.patch([[-w, 0, w].map((x) => [x, y + h + 0.03, z - 0.18] as P3), [-w, 0, w].map((x) => [x, y + h + 0.005, z - 0.18] as P3)], [0, 0, -1]); b.patch([[-w, 0, w].map((x) => [x, y + h, z + 0.12] as P3), [-w, 0, w].map((x) => [x, y + h - 0.03, z + 0.12] as P3)], [0, 0, 1]); b.set(CK.rubber, '#1c1f21'); for (const e of [-1, 1]) { b.box(e * w * 0.7, y + h / 2 - 0.02, z, 0.03, h + 0.04, 0.14); if (sp > 1) b.box(e * w, y + h, z - 0.03, 0.02, 0.14, 0.34); } }
  if ((look.kit ?? 0) > 0 && !box) { b.set(CK.rubber, '#1c1f21'); for (const sg of [1, -1]) { const zs = [zr + Ra + 0.05, 0, zf - Ra - 0.05]; b.patch([zs.map((z) => { const p = side(z, 0.02, sg, 0.05); return p; }), zs.map((z) => side(z, 0.16, sg, 0.03))], [sg, 0.2, 0]); b.patch([zs.map((z) => side(z, 0.02, sg, 0.05)), zs.map((z) => side(z, 0.0, sg, -0.02))], [0, -1, 0]); } }
  // ливреи: полосы идут по постоянной высоте
  const yAt = (t: number) => lerp(sill, box ? s.H * 0.985 : s.belt, t), lv = (z: number, t: number, sg: number, off?: number) => sideAtY(z, yAt(t), sg, off);
  if (liv === 'police') { for (const sg of [1, -1]) { stripe(b, lv, zf - Ra - 0.06, zr + Ra + 0.06, 0.42, 0.62, sg, CK.color, '#1f4fa0'); b.set(CK.plate, '#ffffff'); const m = (zf + zr) / 2; b.patch([0.4, 0.64].map((t) => [0, 0.5, 1].map((k) => lv(lerp(m + 0.7 * sg, m - 0.7 * sg, k), t, sg, 0.012))), [sg, 0, 0], [0, 0.52, 1, 1]); } }
  if (liv === 'taxi') for (const sg of [1, -1]) { const n = 14, z0 = zf - Ra - 0.06, z1 = zr + Ra + 0.06; for (let i = 0; i < n; i++) for (const r of [0, 1]) if ((i + r) % 2) stripe(b, lv, lerp(z0, z1, i / n), lerp(z0, z1, (i + 1) / n), 0.5 + r * 0.09, 0.59 + r * 0.09, sg, CK.color, '#14171a'); }
  if (liv === 'ambulance') { for (const sg of [1, -1]) { stripe(b, lv, zF - 0.5, zR + 0.2, 0.36, 0.42, sg, CK.color, '#19a08f'); b.set(CK.plate, '#ffffff'); b.patch([0.5, 0.64].map((t) => [0, 0.5, 1].map((k) => lv(lerp(0.2 + 1.1 * sg, 0.2 - 1.1 * sg, k) - 0.7, t, sg, 0.012))), [sg, 0, 0], [0, 0.52, 1, 1]); } b.set(CK.beaconB, '#3f7dff'); for (const e of [-0.6, 0.6]) b.box(e, s.H + 0.07, zB - 0.25, 0.34, 0.13, 0.22); }
  if (liv === 'courier') for (const sg of [1, -1]) { stripe(b, lv, zB - 0.9, zR + 0.1, 0.3, 0.92, sg, CK.color, '#ffd23f'); b.set(CK.plate, '#ffffff'); b.patch([0.5, 0.74].map((t) => [0, 0.5, 1].map((k) => lv(lerp(1.25 * sg, -1.25 * sg, k) - 0.9, t, sg, 0.014))), [sg, 0, 0], [0, 0.52, 1, 1]); }
}
const tx = (s: CarSpec) => s.W / 2 - s.tw / 2 - 0.02;
function stripe(b: Shell, side: (z: number, t: number, sg: number, off?: number) => P3, z0: number, z1: number, t0: number, t1: number, sg: number, kind: number, color: string) { b.set(kind, color); const n = 5; b.patch([t0, (t0 + t1) / 2, t1].map((t) => Array.from({ length: n + 1 }, (_, i) => side(lerp(z0, z1, i / n), t, sg, 0.007))), [sg, 0, 0]); }
function plate(b: Shell, p: P3, n: 1 | -1) { const w = 0.26, h = 0.058; b.patch([[[p[0] - w * n, p[1] - h, p[2]], [p[0] + w * n, p[1] - h, p[2]]], [[p[0] - w * n, p[1] + h, p[2]], [p[0] + w * n, p[1] + h, p[2]]]], [0, 0, n], [0, 0, 1, 0.48]); }

function mopedBody(b: Shell, s: CarSpec, q: number) {
  const zf = s.L / 2 - s.fo, zr = zf - s.wb, seg = q ? 8 : 5;
  b.set(CK.paint); b.blob(0, 0.6, -0.36, 0.17, 0.2, 0.42, q ? 12 : 6, q ? 8 : 4); b.blob(0, 0.36, 0, 0.15, 0.07, 0.42, q ? 10 : 6, 5);
  const leg: P3[][] = []; for (const [y, z, w] of [[0.36, 0.3, 0.17], [0.55, 0.4, 0.2], [0.78, 0.36, 0.17], [0.92, 0.3, 0.1]] as const) leg.push([-1, -0.5, 0, 0.5, 1].map((u) => [u * w, y, z + 0.06 * (1 - u * u)] as P3)); b.patch(leg, [0, 0, 1]); b.set(CK.rubber, '#1a1d1f'); b.patch(leg.map((r) => r.map((p) => [p[0], p[1], p[2] - 0.02] as P3)), [0, 0, -1]);
  b.set(CK.paint); { const g: P3[][] = []; for (let i = 0; i <= 6; i++) { const a = lerp(0.35, 2.6, i / 6); g.push([-1, 0, 1].map((u) => [u * 0.085, s.R + Math.sin(a) * (s.R + 0.05) + (1 - u * u) * 0.02, zf + Math.cos(a) * (s.R + 0.05)] as P3)); } b.patch(g, (p) => [0, p[1] - s.R, p[2] - zf]); }
  b.set(CK.rubber, '#23272a'); b.blob(0, 0.8, -0.3, 0.14, 0.07, 0.36, q ? 12 : 6, 6);
  b.set(CK.chrome, '#c9ced0'); b.tube([0, 0.36, zf - 0.02], [0, 0.98, 0.26], 0.03, seg); for (const e of [-1, 1]) b.tube([e * 0.07, s.R, zf], [e * 0.05, 0.55, zf - 0.12], 0.02, seg); b.tube([-0.3, 1.02, 0.2], [0.3, 1.02, 0.2], 0.016, seg); b.set(CK.rubber, '#15181a'); for (const e of [-1, 1]) b.tube([e * 0.3, 1.02, 0.2], [e * 0.2, 1.02, 0.2], 0.026, seg);
  b.set(CK.paint); b.blob(0, 0.96, 0.27, 0.13, 0.1, 0.1, 10, 6); b.set(CK.head, '#f4f6ee'); b.disc(0, 0.96, 0.372, 0.07, 12, [0, 0, 1]); b.set(CK.brake, '#b3180f'); b.box(0, 0.68, -0.77, 0.14, 0.06, 0.04); b.set(CK.chrome, '#b5bbbe'); b.tube([0.16, 0.27, -0.1], [0.17, 0.33, -0.75], 0.045, 8); b.set(CK.rubber, '#2a2f32'); b.box(0, 0.3, -0.3, 0.2, 0.2, 0.3); b.tube([0, 0.3, -0.3], [0, s.R, zr], 0.04, 6);
  if (q) for (const e of [-1, 1]) { b.set(CK.chrome, '#c9ced0'); b.tube([e * 0.2, 1.02, 0.2], [e * 0.26, 1.2, 0.18], 0.008, 5); b.blob(e * 0.27, 1.23, 0.18, 0.055, 0.035, 0.012, 8, 4); }
  b.set(CK.color, '#ffd23f'); b.box(0, 0.98, -0.66, 0.42, 0.36, 0.4); b.set(CK.rubber, '#15181a'); b.box(0, 1.17, -0.66, 0.44, 0.03, 0.42); b.set(CK.plate, '#ffffff'); plateSmall(b, [0, 0.56, -0.79]);
}
function plateSmall(b: Shell, p: P3) { const w = 0.12, h = 0.05; b.patch([[[p[0] + w, p[1] - h, p[2]], [p[0] - w, p[1] - h, p[2]]], [[p[0] + w, p[1] + h, p[2]], [p[0] - w, p[1] + h, p[2]]]], [0, 0, -1], [0, 0, 1, 0.48]); }

function buggyBody(b: Shell, s: CarSpec, q: number) {
  const zf = s.L / 2 - s.fo, zr = zf - s.wb, seg = q ? 8 : 5;
  b.set(CK.paint); const nose: P3[][] = []; for (const [z, w, y0, y1] of [[s.L / 2 - 0.05, 0.34, 0.5, 0.66], [1.1, 0.46, 0.42, 0.82], [0.62, 0.62, 0.38, 0.96], [0.3, 0.68, 0.36, 1.0]] as const) nose.push([[-w, y0, z], [-w, y1 - 0.1, z], [-w * 0.8, y1, z], [0, y1 + 0.03, z], [w * 0.8, y1, z], [w, y1 - 0.1, z], [w, y0, z]] as P3[]); b.patch(nose, [0, 1, 0]);
  { const n = nose[0]; b.patch([[n[0], n[3], n[6]].map((p) => [p[0], 0.5, p[2]] as P3), [n[1], n[3], n[5]]], [0, 0, 1]); }
  for (const e of [-1, 1]) b.patch([[[e * 0.68, 0.36, 0.3], [e * 0.72, 0.36, -0.75]], [[e * 0.7, 0.72, 0.3], [e * 0.74, 0.78, -0.75]]], [e, 0, 0]); for (const e of [-1, 1]) b.patch([[[e * 0.66, 0.36, 0.3], [e * 0.7, 0.36, -0.75]], [[e * 0.68, 0.72, 0.3], [e * 0.72, 0.78, -0.75]]], [-e, 0, 0]);
  b.set(CK.rubber, '#1a1d1f'); b.box(0, 0.36, -0.2, 1.4, 0.06, 1.9); b.box(0, 0.62, -1.15, 0.9, 0.42, 0.6); b.set(CK.chrome, '#aab1b4'); b.tube([-0.3, 0.9, -1.1], [-0.3, 0.95, -1.55], 0.05, 8); b.tube([0.3, 0.9, -1.1], [0.3, 0.95, -1.55], 0.05, 8);
  for (const e of [-0.36, 0.36]) { b.set(CK.color, '#20272b'); b.box(e, 0.5, -0.18, 0.46, 0.12, 0.5); b.box(e, 0.84, -0.46, 0.46, 0.62, 0.12); } b.set(CK.rubber, '#15181a'); b.steering(-0.36, 0.92, 0.3, 0.17);
  b.set(CK.color, '#f2efe6'); const cage: [P3, P3][] = []; for (const e of [-1, 1]) { const A: P3 = [e * 0.62, 0.95, 0.42], B: P3 = [e * 0.52, 1.6, 0.02], C: P3 = [e * 0.52, 1.6, -0.66], D: P3 = [e * 0.62, 0.72, -1.4]; cage.push([A, B], [B, C], [C, D], [C, [e * 0.7, 0.72, -0.72]], [[e * 0.68, 0.4, 0.4], [e * 0.4, 0.5, 1.55]], [[e * 0.7, 0.42, -0.7], [e * 0.5, 0.5, -1.5]]); } cage.push([[-0.52, 1.6, 0.02], [0.52, 1.6, 0.02]], [[-0.52, 1.6, -0.66], [0.52, 1.6, -0.66]], [[-0.5, 0.5, -1.5], [0.5, 0.5, -1.5]], [[-0.4, 0.5, 1.55], [0.4, 0.5, 1.55]]); for (const [a, c] of cage) b.tube(a, c, 0.032, seg);
  b.set(CK.chrome, '#8d9497'); for (const [z, x0] of [[zf, 0.4], [zr, 0.5]] as const) for (const e of [-1, 1]) { b.tube([e * x0, 0.46, z], [e * (s.W / 2 - s.tw), s.R, z], 0.035, 6); b.tube([e * x0, 0.8, z - 0.1], [e * (s.W / 2 - s.tw), s.R + 0.05, z], 0.045, 6); }
  b.set(CK.paint); for (const z of [zf, zr]) for (const e of [-1, 1]) { const a: P3[][] = []; for (let i = 0; i <= 6; i++) { const t = lerp(0.3, 2.84, i / 6); a.push([0, 1].map((u) => [e * (s.W / 2 - s.tw - 0.02 + u * (s.tw + 0.08)), s.R + Math.sin(t) * (s.R + 0.09), z + Math.cos(t) * (s.R + 0.09)] as P3)); } b.patch(a, (p) => [0, p[1] - s.R, p[2] - z]); b.patch(a.map((r) => r.map((p) => [p[0], p[1] - 0.015, p[2]] as P3)), (p) => [0, s.R - p[1], z - p[2]]); }
  for (const e of [-0.3, 0.3]) { b.set(CK.chrome, '#dfe4e5'); b.blob(e, 0.86, 1.2, 0.1, 0.1, 0.08, 10, 6); b.set(CK.head, '#f4f6ee'); b.disc(e, 0.86, 1.285, 0.085, 12, [0, 0, 1]); b.set(CK.brake, '#b3180f'); b.box(e * 1.6, 0.72, -1.48, 0.14, 0.08, 0.05); } b.set(CK.head, '#f4f6ee'); for (const e of [-0.36, -0.12, 0.12, 0.36]) b.box(e, 1.68, 0.03, 0.16, 0.1, 0.06);
  b.set(CK.plate, '#ffffff'); plate(b, [0, 0.55, -1.56], -1); plate(b, [0, 0.44, s.L / 2 - 0.02], 1);
}
