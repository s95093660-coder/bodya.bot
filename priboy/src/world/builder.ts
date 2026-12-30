// Построитель статичной геометрии: всё складывается в большие буферы и рисуется пачками по чанкам.
import * as THREE from 'three';
import { LAYER, type LayerName } from './atlas';
import { KIND } from './materials';
import { hexLin } from '../core/math';

export type P3 = [number, number, number];
type RGB = [number, number, number];

const colorCache = new Map<string, RGB>();
export function col(hex: string): RGB {
  let c = colorCache.get(hex);
  if (!c) colorCache.set(hex, (c = hexLin(hex)));
  return c;
}

export interface Style {
  layer?: LayerName | number;
  kind?: number;
  color?: string | RGB;
  seed?: number;
  sway?: number;
}

export class MeshBuilder {
  pos: Float32Array;
  nor: Int8Array;
  colr: Uint8Array;
  data: Uint8Array;
  uv: Float32Array;
  idx: Uint32Array;
  nv = 0;
  ni = 0;
  private layer = 0;
  private kind = 0;
  private c: RGB = [1, 1, 1];
  private seed = 0;
  private sway = 0;
  /** 16 — округлая поверхность (ствол, колонна): фактура ложится по развёртке, а не по миру. */
  private round = 0;

  constructor(cap = 4096) {
    this.pos = new Float32Array(cap * 3);
    this.nor = new Int8Array(cap * 4);
    this.colr = new Uint8Array(cap * 4);
    this.data = new Uint8Array(cap * 4);
    this.uv = new Float32Array(cap * 2);
    this.idx = new Uint32Array(cap * 2);
  }

  private grow(v: number, i: number) {
    if ((this.nv + v) * 3 > this.pos.length) {
      const n = Math.max(this.pos.length / 3 * 2, this.nv + v);
      const g = <T extends Float32Array | Int8Array | Uint8Array>(a: T, k: number): T => { const b = new (a.constructor as any)(n * k); b.set(a); return b; };
      this.pos = g(this.pos, 3); this.nor = g(this.nor, 4); this.colr = g(this.colr, 4); this.data = g(this.data, 4); this.uv = g(this.uv, 2);
    }
    if (this.ni + i > this.idx.length) { const b = new Uint32Array(Math.max(this.idx.length * 2, this.ni + i)); b.set(this.idx); this.idx = b; }
  }

  set(s: Style): this {
    if (s.layer !== undefined) this.layer = typeof s.layer === 'number' ? s.layer : LAYER[s.layer];
    if (s.kind !== undefined) this.kind = s.kind;
    if (s.color !== undefined) this.c = typeof s.color === 'string' ? col(s.color) : s.color;
    if (s.seed !== undefined) this.seed = s.seed & 255;
    this.sway = s.sway ?? 0;
    return this;
  }

  /** Вершина; shade умножает цвет (запечённое затенение). */
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, shade = 1, sway = this.sway): number {
    this.grow(1, 0);
    const i = this.nv++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.nor[i * 4] = nx * 127; this.nor[i * 4 + 1] = ny * 127; this.nor[i * 4 + 2] = nz * 127;
    const c = this.c;
    this.colr[i * 4] = Math.min(255, c[0] * shade * 255); this.colr[i * 4 + 1] = Math.min(255, c[1] * shade * 255); this.colr[i * 4 + 2] = Math.min(255, c[2] * shade * 255); this.colr[i * 4 + 3] = 255;
    this.data[i * 4] = this.layer; this.data[i * 4 + 1] = this.kind + this.round; this.data[i * 4 + 2] = this.seed; this.data[i * 4 + 3] = sway * 255;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    return i;
  }
  tri(a: number, b: number, c: number) {
    this.grow(0, 3);
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }

  /** Четырёхугольник против часовой стрелки: a(лев.низ) b(прав.низ) c(прав.верх) d(лев.верх). */
  quad(a: P3, b: P3, c: P3, d: P3, u0 = 0, v0 = 0, u1 = 1, v1 = 1, s0 = 1, s1 = s0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) {
      const ex = c[0] - b[0], ey = c[1] - b[1], ez = c[2] - b[2];
      nx = uy * ez - uz * ey; ny = uz * ex - ux * ez; nz = ux * ey - uy * ex;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const i0 = this.vert(a[0], a[1], a[2], nx, ny, nz, u0, v0, s0);
    const i1 = this.vert(b[0], b[1], b[2], nx, ny, nz, u1, v0, s0);
    const i2 = this.vert(c[0], c[1], c[2], nx, ny, nz, u1, v1, s1);
    const i3 = this.vert(d[0], d[1], d[2], nx, ny, nz, u0, v1, s1);
    this.tri(i0, i1, i2);
    this.tri(i0, i2, i3);
  }

  triangle(a: P3, b: P3, c: P3, ua: [number, number], ub: [number, number], uc: [number, number], shade = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    this.tri(this.vert(...a, nx, ny, nz, ...ua, shade), this.vert(...b, nx, ny, nz, ...ub, shade), this.vert(...c, nx, ny, nz, ...uc, shade));
  }

  /** Вертикальная стена от (x0,z0) к (x1,z1); лицевая сторона справа по ходу. nu/nv — число повторов тайла. */
  wall(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, nu = 1, nv = 1, s0 = 1, s1 = s0, v0 = 0) {
    this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], 0, v0, nu, v0 + nv, s0, s1);
  }

  /** Коробка с поворотом вокруг вертикали. uv — метры на тайл. */
  box(cx: number, y0: number, cz: number, w: number, h: number, d: number, yaw = 0, o: { uv?: number; top?: boolean; bottom?: boolean; sides?: boolean; s0?: number; s1?: number; fit?: boolean } = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hw = w / 2, hd = d / 2, y1 = y0 + h;
    const p = (x: number, z: number): [number, number] => [cx + x * c + z * s, cz - x * s + z * c];
    const A = p(-hw, hd), B = p(hw, hd), C = p(hw, -hd), D = p(-hw, -hd);
    const uv = o.uv ?? 2, s0 = o.s0 ?? 1, s1 = o.s1 ?? s0;
    const f = (len: number) => (o.fit ? 1 : len / uv);
    if (o.sides !== false) {
      this.wall(A[0], A[1], B[0], B[1], y0, y1, f(w), f(h), s0, s1);
      this.wall(B[0], B[1], C[0], C[1], y0, y1, f(d), f(h), s0, s1);
      this.wall(C[0], C[1], D[0], D[1], y0, y1, f(w), f(h), s0, s1);
      this.wall(D[0], D[1], A[0], A[1], y0, y1, f(d), f(h), s0, s1);
    }
    if (o.top !== false) this.quad([A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], 0, 0, f(w), f(d), s1);
    if (o.bottom) this.quad([D[0], y0, D[1]], [C[0], y0, C[1]], [B[0], y0, B[1]], [A[0], y0, A[1]], 0, 0, f(w), f(d), s0 * 0.7);
  }

  /** Усечённый конус/цилиндр. */
  cyl(cx: number, y0: number, cz: number, r0: number, r1: number, h: number, seg = 8, o: { cap?: boolean; s0?: number; s1?: number; uv?: [number, number]; dx?: number; dz?: number; smooth?: boolean } = {}) {
    const y1 = y0 + h, dx = o.dx ?? 0, dz = o.dz ?? 0;
    const ny = (r0 - r1) / Math.max(h, 0.001), nl = Math.hypot(1, ny);
    const [uu, vv] = o.uv ?? [1, 1];
    const base = this.nv; this.round = 16;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      this.vert(cx + ca * r0, y0, cz + sa * r0, ca / nl, ny / nl, sa / nl, (i / seg) * uu, 0, o.s0 ?? 1);
      this.vert(cx + dx + ca * r1, y1, cz + dz + sa * r1, ca / nl, ny / nl, sa / nl, (i / seg) * uu, vv, o.s1 ?? o.s0 ?? 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2;
      this.tri(a, a + 1, a + 3);
      this.tri(a, a + 3, a + 2);
    }
    this.round = 0;
    if (o.cap !== false && r1 > 0.001) {
      const c = this.vert(cx + dx, y1, cz + dz, 0, 1, 0, 0.5, 0.5, o.s1 ?? 1);
      const st = this.nv;
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; this.vert(cx + dx + Math.cos(a) * r1, y1, cz + dz + Math.sin(a) * r1, 0, 1, 0, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5, o.s1 ?? 1); }
      for (let i = 0; i < seg; i++) this.tri(c, st + i + 1, st + i);
    }
  }

  /** Брус между двумя точками. */
  beam(a: P3, b: P3, w: number, h = w) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const L = Math.hypot(dx, dy, dz) || 1;
    const f: P3 = [dx / L, dy / L, dz / L];
    let r: P3 = Math.abs(f[1]) > 0.98 ? [1, 0, 0] : [-f[2], 0, f[0]];
    const rl = Math.hypot(...r); r = [r[0] / rl, r[1] / rl, r[2] / rl];
    const u: P3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const c = (p: P3, i: number, j: number): P3 => [p[0] + (r[0] * i * w + u[0] * j * h) / 2, p[1] + (r[1] * i * w + u[1] * j * h) / 2, p[2] + (r[2] * i * w + u[2] * j * h) / 2];
    const k: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [i0, j0] = k[i], [i1, j1] = k[(i + 1) % 4];
      // порядок вершин подобран так, чтобы нормаль смотрела наружу
      const p0 = c(a, i0, j0), p1 = c(a, i1, j1), p2 = c(b, i1, j1), p3 = c(b, i0, j0);
      const mx = (i0 + i1) / 2, my = (j0 + j1) / 2;
      const n: P3 = [r[0] * mx + u[0] * my, r[1] * mx + u[1] * my, r[2] * mx + u[2] * my];
      const e1: P3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2: P3 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
      const cr: P3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) this.quad(p0, p1, p2, p3, 0, 0, w, L);
      else this.quad(p1, p0, p3, p2, 0, 0, w, L);
    }
  }

  /** Приплюснутая гранёная сфера: кроны, валуны, купола. */
  blob(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, seg = 7, rings = 4, o: { jitter?: (i: number, j: number) => number; s0?: number; s1?: number; from?: number; uv?: number } = {}) {
    const base = this.nv; this.round = 16;
    const from = o.from ?? -1; // нижняя граница по sin(широты)
    const uvk = o.uv ?? 1;
    const la0 = Math.asin(from);
    for (let j = 0; j <= rings; j++) {
      const la = la0 + ((Math.PI / 2 - la0) * j) / rings, cy1 = Math.sin(la), cr = Math.cos(la);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const k = o.jitter ? o.jitter(i % seg, j) : 1;
        const nx = Math.cos(a) * cr, nz = Math.sin(a) * cr;
        const sh = (o.s0 ?? 0.62) + ((o.s1 ?? 1.06) - (o.s0 ?? 0.62)) * (cy1 * 0.5 + 0.5);
        const nl = Math.hypot(nx / rx, cy1 / ry, nz / rz) || 1;
        this.vert(cx + nx * rx * k, cy + cy1 * ry * k, cz + nz * rz * k, nx / rx / nl, cy1 / ry / nl, nz / rz / nl, (i / seg) * 2 * uvk, (j / rings) * uvk, sh);
      }
    }
    const w = seg + 1; this.round = 0;
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * w + i;
      this.tri(a, a + w, a + w + 1);
      this.tri(a, a + w + 1, a + 1);
    }
  }

  /** Крона из карточек: нормали расходятся от центра, поэтому свет ложится мягким объёмом. */
  foliage(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, n: number, size: number, r: () => number, o: { low?: number; s0?: number; s1?: number; droop?: number } = {}) {
    const low = o.low ?? -0.55, s0 = o.s0 ?? 0.42, s1 = o.s1 ?? 1.18, ga = 2.39996, a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const y = low + (1 - low) * ((i + 0.5) / n), q = Math.sqrt(Math.max(0, 1 - y * y)), a = a0 + i * ga + (r() - 0.5) * 0.5, dx = Math.cos(a) * q, dz = Math.sin(a) * q;
      const k = 0.72 + r() * 0.24, px = cx + dx * rx * k, py = cy + y * ry * k, pz = cz + dz * rz * k, sz = size * (0.8 + r() * 0.45);
      // плоскость карточки смотрит наружу с разбросом
      let nx = dx + (r() - 0.5) * 0.9, ny = y * 0.8 + (r() - 0.5) * 0.7 - (o.droop ?? 0), nz = dz + (r() - 0.5) * 0.9; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let ux = -nz, uz = nx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; if (ul < 0.01) { ux = 1; uz = 0; }
      const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux, roll = r() * 6.28, cr = Math.cos(roll) * sz, sr = Math.sin(roll) * sz;
      const X: P3 = [ux * cr + vx * sr, vy * sr, uz * cr + vz * sr], Y: P3 = [-ux * sr + vx * cr, vy * cr, -uz * sr + vz * cr];
      const at = (su: number, sv: number, u: number, v: number) => {
        const x = px + X[0] * su + Y[0] * sv, yy = py + X[1] * su + Y[1] * sv, z = pz + X[2] * su + Y[2] * sv;
        const mx = (x - cx) / rx, my = (yy - cy) / ry + 0.25, mz = (z - cz) / rz, ml = Math.hypot(mx, my, mz) || 1;
        const sh = s0 + (s1 - s0) * Math.min(1, Math.max(0, ((yy - cy) / ry) * 0.5 + 0.5)) * (0.72 + 0.28 * Math.min(1, ml));
        return this.vert(x, yy, z, mx / ml, my / ml, mz / ml, u, v, sh);
      };
      const A = at(-1, -1, 0, 0), B = at(1, -1, 1, 0), C = at(1, 1, 1, 1), D = at(-1, 1, 0, 1);
      this.tri(A, B, C); this.tri(A, C, D);
    }
  }

  build(): THREE.BufferGeometry | null {
    if (!this.ni) return null;
    const g = new THREE.BufferGeometry();
    const n = this.nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.colr.slice(0, n * 4), 4, true));
    g.setAttribute('aData', new THREE.BufferAttribute(this.data.slice(0, n * 4), 4, false));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    g.computeBoundingSphere();
    return g;
  }
}
export { KIND };
