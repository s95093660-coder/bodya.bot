// Сборка машины: половина кузова отражается, добавляются колёса, спойлер, маячки. Получаются три уровня подробности.
import * as THREE from 'three';
import { hexLin, lerp, TAU } from '../core/math';
import { MAX_WHEELS } from '../world/carpaint';
import { MATS, mesh, pack, type CarRec, type Mesh } from './carpack';
import type { CarSpec, Livery } from './carspec';

type P3 = [number, number, number];
export const CK = { paint: 0, paint2: 1, glass: 2, chrome: 3, plastic: 4, head: 5, brake: 6, plate: 7, color: 8, beaconR: 9, beaconB: 10, blinker: 11, interior: 12, gloss: 13, metal: 14, under: 15, decal: 16, lens: 17, sign: 18 } as const;
/** Диски по номеру из каталога мастерской. */
export const RIM_ID = ['steel', 'five', 'gear', 'twin', 'turbine', 'mesh', 'blade', 'retro'];
const RIM_RAYS: [number, number, string][] = [[8, 0.45, '#8f979b'], [5, 0.42, '#c3c8cc'], [6, 0.4, '#2b2f32'], [10, 0.4, '#c3c8cc'], [9, 0.55, '#c3c8cc'], [12, 0.5, '#c79a45'], [5, 0.5, '#c3c8cc'], [24, 0.8, '#dfe4e6']];
const no: [number, number, number] = [1, 1, 1];
const srt = (c: number[]) => c.map((x) => Math.round(Math.sqrt(Math.max(0, Math.min(1, x))) * 255));

export class Shell {
  pos: number[] = []; nor: number[] = []; col: number[] = []; car: number[] = []; uv: number[] = []; solid: number[] = []; clear: number[] = [];
  kind = 0; wheel = 255; ao = 1; c: number[] = srt(no); private skin = 0;
  get idx() { return this.kind === CK.glass || this.kind === CK.lens ? this.clear : this.solid; }
  set(kind: number, color = '#ffffff', ao = 1) { this.kind = kind; this.c = srt(hexLin(color)); this.ao = ao; return this; }
  v(p: P3, n: P3, u = 0, w = 0, ao = this.ao): number { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(this.c[0], this.c[1], this.c[2], Math.round(ao * 255)); this.car.push(this.kind, this.wheel, this.skin, 0); this.uv.push(u, w); return this.pos.length / 3 - 1; }
  /** Готовая сетка из файла; k — масштаб и сдвиг, mirror — отразить по x, kind — заменить материал. */
  add(m: Mesh | null, o: { mirror?: boolean; at?: P3; s?: P3; mat?: Record<string, [number, string]>; turn?: number } = {}) {
    if (!m) return; const b = this.pos.length / 3, f = o.mirror ? -1 : 1, [sx, sy, sz] = o.s ?? [1, 1, 1], [ax, ay, az] = o.at ?? [0, 0, 0], ct = Math.cos(o.turn ?? 0), st = Math.sin(o.turn ?? 0), T = MATS.map((t) => { const r = o.mat?.[t.name]; return r ? { kind: r[0], c: srt(hexLin(r[1])) } : { kind: t.kind, c: srt(t.c) }; });
    for (let i = 0; i < m.n; i++) { const t = T[m.mat[i] & 127], x = m.pos[i * 3] * sx, y0 = m.pos[i * 3 + 1] * sy, z0 = m.pos[i * 3 + 2] * sz, nx = m.nor[i * 3] / sx, n1 = m.nor[i * 3 + 1] / sy, n2 = m.nor[i * 3 + 2] / sz, l = Math.hypot(nx, n1, n2) || 1; this.pos.push(f * x + ax, ct * y0 - st * z0 + ay, st * y0 + ct * z0 + az); this.nor.push((f * nx) / l, (ct * n1 - st * n2) / l, (st * n1 + ct * n2) / l); this.col.push(t.c[0], t.c[1], t.c[2], m.ao[i]); this.car.push(t.kind, this.wheel, m.mat[i] > 127 ? 1 : 0, 0); this.uv.push(0, 0); }
    const flip = f * Math.sign(sx * sy * sz) < 0; for (let k = 0; k < m.idx.length; k += 3) { const out = k < m.solid ? this.solid : this.clear; out.push(b + m.idx[k], b + m.idx[k + (flip ? 2 : 1)], b + m.idx[k + (flip ? 1 : 2)]); }
  }
  /** Сетка точек со сглаженными нормалями. hint — куда смотрит наружу. */
  patch(g: P3[][], hint: P3 | ((p: P3) => P3), uv?: [number, number, number, number], ao?: (i: number, j: number) => number) {
    const m = g.length, n = g[0].length, N: P3[] = Array.from({ length: m * n }, () => [0, 0, 0]), F: [number, number, number, number, number][] = []; let s = 0;
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) {
      const A = g[i][j], B = g[i][j + 1], C = g[i + 1][j + 1], D = g[i + 1][j], e1 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], e2 = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], q = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], h = typeof hint === 'function' ? hint([(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]) : hint;
      s += Math.sign(q[0] * h[0] + q[1] * h[1] + q[2] * h[2]); const a = i * n + j; F.push([a, a + 1, a + n + 1, a + n, Math.hypot(q[0], q[1], q[2])]); for (const k of [a, a + 1, a + n + 1, a + n]) { N[k][0] += q[0]; N[k][1] += q[1]; N[k][2] += q[2]; }
    }
    const f = s < 0 ? -1 : 1, base = this.pos.length / 3, X = this.idx;
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = N[i * n + j], l = Math.hypot(...q) || 1; this.v(g[i][j], [(q[0] / l) * f, (q[1] / l) * f, (q[2] / l) * f], uv ? lerp(uv[0], uv[2], j / (n - 1)) : 0, uv ? lerp(uv[1], uv[3], i / (m - 1)) : 0, ao ? ao(i, j) : this.ao); }
    for (const [a, b, c, d, w] of F) { if (w < 1e-9) continue; if (f > 0) X.push(base + a, base + b, base + c, base + a, base + c, base + d); else X.push(base + a, base + c, base + b, base + a, base + d, base + c); }
  }
  box(cx: number, cy: number, cz: number, w: number, h: number, d: number) {
    const x = w / 2, y = h / 2, z = d / 2, p = (a: number, b: number, c: number): P3 => [cx + a * x, cy + b * y, cz + c * z];
    for (const [n, q] of [[[0, 0, 1], [p(-1, -1, 1), p(1, -1, 1), p(-1, 1, 1), p(1, 1, 1)]], [[0, 0, -1], [p(1, -1, -1), p(-1, -1, -1), p(1, 1, -1), p(-1, 1, -1)]], [[1, 0, 0], [p(1, -1, 1), p(1, -1, -1), p(1, 1, 1), p(1, 1, -1)]], [[-1, 0, 0], [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, -1), p(-1, 1, 1)]], [[0, 1, 0], [p(-1, 1, 1), p(1, 1, 1), p(-1, 1, -1), p(1, 1, -1)]], [[0, -1, 0], [p(-1, -1, -1), p(1, -1, -1), p(-1, -1, 1), p(1, -1, 1)]]] as [P3, P3[]][]) this.patch([[q[0], q[1]], [q[2], q[3]]], n);
  }
  /** Тело вращения вокруг оси X: профиль [x, r, затенение]. */
  lathe(cx: number, cy: number, cz: number, prof: [number, number, number?][], seg: number, out = true) {
    const g: P3[][] = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU; g.push(prof.map(([x, r]) => [cx + x, cy + Math.cos(a) * r, cz + Math.sin(a) * r] as P3)); }
    this.patch(g, (p) => { const k = out ? 1 : -1; return [0, (p[1] - cy) * k, (p[2] - cz) * k]; }, undefined, prof[0].length > 2 ? (_, j) => prof[j][2] ?? 1 : undefined);
  }
  /** Плоский круг или кольцо поперёк оси X. */
  ring(cx: number, cy: number, cz: number, r0: number, r1: number, seg: number, s: number, ao0 = 1, ao1 = 1) { const b = this.pos.length / 3, X = this.idx; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, c = Math.cos(a), t = Math.sin(a); this.v([cx, cy + c * r0, cz + t * r0], [s, 0, 0], 0, 0, ao0); this.v([cx, cy + c * r1, cz + t * r1], [s, 0, 0], 0, 0, ao1); } for (let i = 0; i < seg; i++) { const a = b + i * 2; if (s > 0) X.push(a, a + 1, a + 3, a, a + 3, a + 2); else X.push(a, a + 3, a + 1, a, a + 2, a + 3); } }
  tube(a: P3, b: P3, r: number, seg = 6) {
    const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f: P3 = [d[0] / l, d[1] / l, d[2] / l], u: P3 = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let x: P3 = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]; const xl = Math.hypot(...x); x = [x[0] / xl, x[1] / xl, x[2] / xl]; const y: P3 = [f[1] * x[2] - f[2] * x[1], f[2] * x[0] - f[0] * x[2], f[0] * x[1] - f[1] * x[0]], g: P3[][] = [[], []];
    for (let i = 0; i <= seg; i++) { const q = (i / seg) * TAU, c = Math.cos(q) * r, s = Math.sin(q) * r; for (const [k, p] of [[0, a], [1, b]] as const) g[k].push([p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s]); }
    this.patch(g, (p) => { const t = (p[0] - a[0]) * f[0] + (p[1] - a[1]) * f[1] + (p[2] - a[2]) * f[2]; return [p[0] - a[0] - f[0] * t, p[1] - a[1] - f[1] * t, p[2] - a[2] - f[2] * t]; });
  }
  build(split: boolean): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3, all = this.solid.concat(this.clear);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('aCol', new THREE.Uint8BufferAttribute(this.col, 4, true)); g.setAttribute('aCar', new THREE.Uint8BufferAttribute(this.car, 4)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(all, 1) : new THREE.Uint32BufferAttribute(all, 1)); if (split) { g.addGroup(0, this.solid.length, 0); if (this.clear.length) g.addGroup(this.solid.length, this.clear.length, 1); }
    g.computeBoundingSphere(); return g;
  }
}

export interface CarLook { rim?: number; spoiler?: number; livery?: Livery; tint?: number; kit?: number; /** нужна накладка для надписи на борту */ text?: boolean }
export interface CarModel { lods: THREE.BufferGeometry[]; centers: THREE.Vector4[]; wheels: number; seat: P3; /** пол под ногами водителя; у спортбайка — наклон вперёд */ floor: number; tuck: number; exhaust: P3[]; lampF: P3[]; lampR: P3[]; beacon: P3 | null; rec: CarRec }

const cache = new Map<string, CarModel>();
export function carModel(s: CarSpec, look: CarLook = {}): CarModel {
  const key = `${s.id}|${look.rim ?? s.rim}|${look.spoiler ?? 0}|${look.livery ?? 'none'}|${look.kit ?? 0}|${look.text ? 1 : 0}`; let m = cache.get(key);
  if (!m) { m = make(s, look); cache.set(key, m); }
  return m;
}
/** Номерной знак в рамке: y, z, наклон, сторона. */
function plate(b: Shell, y: number, z: number, a: number, e: number, q: number, k = 1) {
  const c = Math.cos(a), t = Math.sin(a), at = (u: number, v: number, d: number): P3 => [u * k * e, y + v * k * c - d * t * e, z + v * k * t + d * c * e]; if (q === 0) { b.set(CK.plastic, '#16181a'); const w = 0.272, h = 0.066; b.patch([[at(-w, -h, 0.004), at(w, -h, 0.004)], [at(-w, h, 0.004), at(w, h, 0.004)]], [0, 0, e]); b.patch([[at(-w, -h, -0.03), at(-w, h, -0.03), at(w, h, -0.03), at(w, -h, -0.03), at(-w, -h, -0.03)], [at(-w, -h, 0.004), at(-w, h, 0.004), at(w, h, 0.004), at(w, -h, 0.004), at(-w, -h, 0.004)]], (p) => [p[0], p[1] - y, 0]); }
  b.set(CK.plate); b.patch([[at(-0.26, -0.056, 0.007), at(0.26, -0.056, 0.007)], [at(-0.26, 0.056, 0.007), at(0.26, 0.056, 0.007)]], [0, 0, e], [0, 0, 1, 0.48]);
}
/** Надпись на борту: рисунок читается слева направо с обеих сторон. */
function text(b: Shell, m: Mesh, e: number) {
  let z0 = 9, z1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < m.n; i++) { z0 = Math.min(z0, m.pos[i * 3 + 2]); z1 = Math.max(z1, m.pos[i * 3 + 2]); y0 = Math.min(y0, m.pos[i * 3 + 1]); y1 = Math.max(y1, m.pos[i * 3 + 1]); }
  const o = b.pos.length / 3; b.set(CK.decal); for (let i = 0; i < m.n; i++) { const z = m.pos[i * 3 + 2], u = (z - z0) / (z1 - z0); b.v([m.pos[i * 3] * e, m.pos[i * 3 + 1], z], [m.nor[i * 3] * e, m.nor[i * 3 + 1], m.nor[i * 3 + 2]], e > 0 ? 1 - u : u, 0.53 + (0.45 * (m.pos[i * 3 + 1] - y0)) / (y1 - y0)); }
  for (let k = 0; k < m.idx.length; k += 3) b.solid.push(o + m.idx[k], o + m.idx[k + (e > 0 ? 1 : 2)], o + m.idx[k + (e > 0 ? 2 : 1)]);
}
/** Шина и диск одного колеса. side: 1 — правое, −1 — левое, 0 — мотоцикл. */
function wheel(b: Shell, c: THREE.Vector4, i: number, s: CarSpec, side: number, rim: number, q: number) {
  const R = s.R, h = s.tw / 2, seg = [48, 22, 12][q], k = s.cls === 'moto' ? 0.72 : ['sport', 'hyper'].includes(s.cls) ? 0.755 : ['suv', 'buggy', 'pickup'].includes(s.cls) ? 0.63 : s.cls === 'bus' || s.cls === 'truck' ? 0.62 : rim === 0 || rim === 7 ? 0.635 : 0.70, r = R * k, x = c.x, y = c.y, z = c.z, pk = pack(); b.wheel = i;
  const prof: [number, number, number][] = q === 0 ? [[-h * 0.86, r * 0.985, 0.5], [-h * 0.98, r + 0.012, 0.8], [-h * 1.03, lerp(r, R, 0.45), 0.95], [-h * 0.99, lerp(r, R, 0.8), 1], [-h * 0.86, R * 0.985, 0.95], [-h * 0.7, R, 0.85], [-h * 0.34, R * 1.003, 0.8], [-h * 0.31, R * 0.982, 0.3], [-h * 0.24, R * 0.982, 0.3], [-h * 0.21, R * 1.004, 0.8], [h * 0.21, R * 1.004, 0.8], [h * 0.24, R * 0.982, 0.3], [h * 0.31, R * 0.982, 0.3], [h * 0.34, R * 1.003, 0.8], [h * 0.7, R, 0.85], [h * 0.86, R * 0.985, 0.95], [h * 0.99, lerp(r, R, 0.8), 1], [h * 1.03, lerp(r, R, 0.45), 0.95], [h * 0.98, r + 0.012, 0.8], [h * 0.86, r * 0.985, 0.5]] : q === 1 ? [[-h * 0.95, r, 0.6], [-h * 1.02, lerp(r, R, 0.55), 1], [-h * 0.8, R, 0.85], [h * 0.8, R, 0.85], [h * 1.02, lerp(r, R, 0.55), 1], [h * 0.95, r, 0.6]] : [[-h, r, 0.8], [-h * 0.9, R, 0.9], [h * 0.9, R, 0.9], [h, r, 0.8]];
  b.set(CK.plastic, '#1c1e20'); b.lathe(x, y, z, prof, seg);
  for (const e of side ? [side] : [1, -1]) {
    const [n, dark, col] = RIM_RAYS[rim] ?? RIM_RAYS[0], fx = x + e * h * 0.93;
    if (q === 2) { b.set(CK.plastic, '#0d0f10'); b.ring(x + e * h * 0.6, y, z, 0, r, seg, e); b.set(rim === 7 ? CK.chrome : CK.metal, col); const w = b.pos.length / 3, X = b.solid, K = Math.min(n, 12); for (let j = 0; j < K; j++) { const a = (j / K) * TAU, d = (Math.PI / K) * (1 - dark) * 1.25; for (const [aa, rr] of [[a - d * 1.6, r * 0.18], [a + d * 1.6, r * 0.18], [a + d, r * 0.99], [a - d, r * 0.99]]) b.v([fx - e * 0.01, y + Math.cos(aa) * rr, z + Math.sin(aa) * rr], [e, 0, 0]); const o = w + j * 4; if (e > 0) X.push(o, o + 1, o + 2, o, o + 2, o + 3); else X.push(o, o + 2, o + 1, o, o + 3, o + 2); } continue; }
    const rr = pk.rims[RIM_ID[rim] ?? 'steel'][q]; b.add(rr && mesh(rr, 16000), { mirror: e < 0, at: [fx, y, z], s: [r * 0.94, r * 1.012, r * 1.012] });
    const bx = x + e * (h * 0.93 - r * 0.52); if (!side) { if (rim) { b.set(CK.metal, '#a9b0b4'); b.ring(x + e * h * 1.02, y, z, r * 0.44, r * 0.68, q ? 14 : 32, e, 0.75, 1); b.ring(x + e * (h * 1.02 - 0.006), y, z, r * 0.44, r * 0.68, q ? 14 : 32, -e, 0.5, 0.6); } continue; } b.set(CK.under, '#101213'); b.ring(bx - e * 0.05, y, z, 0, r * 0.97, q ? 14 : 24, e);
    b.set(CK.metal, '#8d9498'); b.ring(bx + e * 0.012, y, z, r * 0.30, r * 0.80, q ? 14 : 36, e, 0.7, 0.95); if (q === 0) b.lathe(bx, y, z, [[-0.012, r * 0.80, 0.6], [0.012, r * 0.80, 0.6]], 36);
    if (q === 0) { b.wheel = 16 + i; const M = pk.kit.caliper; if (M?.[0]) b.add(mesh(M[0]), { mirror: e < 0, at: [bx, y, z], s: [1, r / 0.24, r / 0.24], mat: ['sport', 'hyper', 'muscle'].includes(s.cls) ? undefined : { caliper: [CK.metal, '#6d7478'] } }); b.wheel = i; }
  }
  b.wheel = 255;
}
function make(s: CarSpec, look: CarLook): CarModel {
  const rec = pack().cars[s.id], zf = s.L / 2 - s.fo, zr = zf - s.wb, moto = s.cls === 'moto', tx = s.W / 2 - s.tw / 2 - 0.035, centers: THREE.Vector4[] = [];
  if (moto) centers.push(new THREE.Vector4(0, s.R, zf, 1 + (rec.rake ?? 0)), new THREE.Vector4(0, s.R, zr, 0)); else for (const [z, st] of [[zf, 1], [zr, 0]] as const) for (const x of [-tx, tx]) centers.push(new THREE.Vector4(x, s.R, z, st));
  if (s.cls === 'truck') for (const x of [-tx, tx]) centers.push(new THREE.Vector4(x, s.R, zr + 1.12, 0));
  const wheels = centers.length; while (centers.length < MAX_WHEELS) centers.push(new THREE.Vector4(0, 0, 0, 0));
  const liv = look.livery ?? 'none', lods = [0, 1, 2].map((q) => {
    const b = new Shell(), get = (l?: (Parameters<typeof mesh>[0] | null)[]) => { const r = l?.[Math.min(q, l.length - 1)]; return r ? mesh(r) : null; };
    const half = get(rec.half), P = rec.parts ?? {}, K = pack().kit, sp = look.spoiler ?? 0, both = (m: Mesh | null) => { b.add(m); b.add(m, { mirror: true }); }; both(half); b.add(get(rec.full)); const T = get(rec.turn); if (T) { b.wheel = 16; both(T); b.wheel = 255; } if (P.box && (liv === 'courier' || look.text)) both(get(P.box)); if (sp && P['spoiler' + sp]) both(get(P['spoiler' + sp]));
    for (const [n, x, y, z, sx, sy, sz, turn, mir] of rec.kit ?? []) { if (q === 2 && !n.startsWith('mirror')) continue; if (q === 1 && n === 'binnacle') continue; const m = get(K[n]); b.add(m, { at: [x, y, z], s: [sx, sy, sz], turn }); if (mir) b.add(m, { mirror: true, at: [-x, y, z], s: [sx, sy, sz], turn }); }
    for (const p of rec.plates ?? []) if (p) plate(b, p[0], p[1], p[2], p[3], q, p[4]);
    if ((liv !== 'none' || look.text && !rec.board) && P.decal) for (const e of [1, -1]) text(b, get(P.decal)!, e);
    if (look.text && rec.board) { const [y, z, w, h, t] = rec.board, c = Math.cos(t), k = Math.sin(t), at = (u: number, v: number): P3 => [u * w, y + v * h * c, z + v * h * k + 0.004]; b.set(CK.plate); b.patch([[at(-1, -1), at(1, -1)], [at(-1, 1), at(1, 1)]], [0, 0, 1], [0.01, 0.594, 0.99, 0.905]); }
    if (rec.roof && liv === 'taxi') { const [, y, z] = rec.roof; b.add(get(K.taxi), { at: [0, y - 0.012, z], mat: { paint2: [CK.sign, '#ffc928'] } }); if (q < 2) for (const e of [1, -1]) { b.set(CK.plate); b.patch([[[-0.2 * e, y + 0.03, z + e * 0.089], [0.2 * e, y + 0.03, z + e * 0.089]], [[-0.2 * e, y + 0.128, z + e * 0.068], [0.2 * e, y + 0.128, z + e * 0.068]]], [0, 0.2, e], [0.04, 0.53, 0.96, 0.99]); } }
    if (rec.roof && (liv === 'police' || liv === 'ambulance' || liv === 'fire')) b.add(get(K.lightbar), { at: [0, rec.roof[1] - 0.012, rec.roof[2]], s: [Math.min(1, s.W / 1.8), 1.1, 1], mat: liv !== 'police' ? { beaconR: [CK.beaconB, '#1f45c8'] } : undefined });
    for (let i = 0; i < wheels; i++) wheel(b, centers[i], i, s, moto ? 0 : Math.sign(centers[i].x), look.rim ?? s.rim, q);
    return b.build(q < 2);
  });
  return { lods, centers, wheels, seat: rec.seat ?? [s.W * 0.22, 0.3, 0.1], floor: rec.floor ?? s.gc + 0.1, tuck: s.id === 'shtorm' ? 1 : 0, exhaust: rec.exhaust ?? [], lampF: rec.lampF ?? [], lampR: rec.lampR ?? [], beacon: liv === 'police' || liv === 'ambulance' || liv === 'fire' ? rec.roof ?? [0, s.H + 0.1, 0] : null, rec };
}

