// Процедурный человек: тело из сечений, одежда, причёски, скелет из 17 костей.
import * as THREE from 'three';
import { clamp, clamp01, hexLin, lerp, smooth, TAU } from '../core/math';
import { CLOTH, HAIR_COLORS, SKINS, type Look } from '../../shared/wardrobe';

type P3 = [number, number, number];
type W = [number, number][];
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10, legL: 11, shinL: 12, footL: 13, legR: 14, shinR: 15, footR: 16 } as const;
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
/** Положение суставов в спокойной стойке. Лицо смотрит в +z, левая сторона — +x. */
export const REST: P3[] = [[0, 0.96, 0], [0, 1.08, -0.005], [0, 1.26, -0.01], [0, 1.5, -0.012], [0, 1.575, 0], [0.188, 1.435, -0.012], [0.214, 1.155, -0.02], [0.226, 0.905, 0.005], [-0.188, 1.435, -0.012], [-0.214, 1.155, -0.02], [-0.226, 0.905, 0.005], [0.092, 0.92, 0], [0.098, 0.5, 0.004], [0.1, 0.085, -0.02], [-0.092, 0.92, 0], [-0.098, 0.5, 0.004], [-0.1, 0.085, -0.02]];

interface Ring { c: P3; rx: number; rf: number; rb: number; w: W | ((a: number) => W); e?: number }
type ColorFn = (i: number, j: number, y: number, a: number) => string;

class Body {
  p: number[] = []; n: number[] = []; c: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = [];
  private vert(p: P3, n: P3, col: string, w: W) {
    this.p.push(...p); this.n.push(...n); this.c.push(...hexLin(col));
    const s = w.reduce((a, x) => a + x[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(w[i]?.[0] ?? 0); this.sw.push((w[i]?.[1] ?? 0) / s); }
    return this.p.length / 3 - 1;
  }
  /** Сетка вершин со сглаженными нормалями; цвет задаётся на ячейку, швы между цветами чёткие. */
  grid(g: { p: P3; w: W }[][], color: (i: number, j: number) => string, wrap: boolean, outX?: P3) {
    const m = g.length, n = g[0].length, N: P3[][] = g.map((r) => r.map(() => [0, 0, 0]));
    const F: [number, number, P3][] = [];
    let vol = 0;
    const mid: P3 = outX ?? [0, 0, 0];
    if (!outX) { let k = 0; for (const r of g) for (const v of r) { mid[0] += v.p[0]; mid[1] += v.p[1]; mid[2] += v.p[2]; k++; } mid[0] /= k; mid[1] /= k; mid[2] /= k; }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) {
      const A = g[i][j].p, Bp = g[i][j + 1].p, C = g[i + 1][j + 1].p, D = g[i + 1][j].p;
      const a: P3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], b: P3 = [D[0] - Bp[0], D[1] - Bp[1], D[2] - Bp[2]];
      const q: P3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      F.push([i, j, q]);
      vol += q[0] * ((A[0] + C[0]) / 2 - mid[0]) + q[1] * ((A[1] + C[1]) / 2 - mid[1]) + q[2] * ((A[2] + C[2]) / 2 - mid[2]);
      for (const [y, x] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) for (let k = 0; k < 3; k++) N[y][x][k] += q[k];
    }
    if (wrap) for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const s = N[i][0][k] + N[i][n - 1][k]; N[i][0][k] = N[i][n - 1][k] = s; }
    const f = vol < 0 ? -1 : 1, cache = new Map<string, number>();
    const V = (i: number, j: number, col: string) => { const key = i + ',' + j + col; let v = cache.get(key); if (v === undefined) { const q = N[i][j], l = Math.hypot(...q) || 1; v = this.vert(g[i][j].p, [(q[0] / l) * f, (q[1] / l) * f, (q[2] / l) * f], col, g[i][j].w); cache.set(key, v); } return v; };
    for (const [i, j, q] of F) { if (Math.hypot(...q) < 1e-9) continue; const col = color(i, j), a = V(i, j, col), b = V(i, j + 1, col), c = V(i + 1, j + 1, col), d = V(i + 1, j, col); if (f > 0) this.idx.push(a, b, c, a, c, d); else this.idx.push(a, c, b, a, d, c); }
  }
  loft(rings: Ring[], seg: number, color: string | ColorFn, axis: 'y' | 'z' = 'y') {
    const g = rings.map((r) => Array.from({ length: seg + 1 }, (_, j) => {
      const a = (j / seg) * TAU, e = 2 / (r.e ?? 2.2), s = Math.sin(a), c = Math.cos(a), x = Math.sign(s) * Math.pow(Math.abs(s), e) * r.rx, z = Math.sign(c) * Math.pow(Math.abs(c), e) * (c > 0 ? r.rf : r.rb);
      return { p: (axis === 'y' ? [r.c[0] + x, r.c[1], r.c[2] + z] : [r.c[0] + x, r.c[1] + z, r.c[2]]) as P3, w: typeof r.w === 'function' ? r.w(a) : r.w };
    }));
    this.grid(g, typeof color === 'string' ? () => color : (i, j) => color(i, j, (rings[i].c[1] + rings[i + 1].c[1]) / 2, ((j + 0.5) / seg) * TAU), true);
  }
  blob(c: P3, r: P3, w: W, color: string, seg = 8, rings = 5) {
    const rs: Ring[] = []; for (let i = 0; i <= rings; i++) { const a = -Math.PI / 2 + (Math.PI * i) / rings, k = Math.max(Math.cos(a), 0.001); rs.push({ c: [c[0], c[1] + Math.sin(a) * r[1], c[2]], rx: r[0] * k, rf: r[2] * k, rb: r[2] * k, w, e: 2 }); }
    this.loft(rs, seg, color);
  }
  /** Лоскут, повёрнутый наружу от точки from. */
  patch(g: P3[][], w: W, color: string, from: P3) { this.grid(g.map((r) => r.map((p) => ({ p, w }))), () => color, false, from); }
  tube(pts: P3[], r: number[], w: W[], color: string, seg = 6) {
    const g = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f: P3 = [d[0] / l, d[1] / l, d[2] / l], u: P3 = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let x: P3 = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]; const xl = Math.hypot(...x); x = [x[0] / xl, x[1] / xl, x[2] / xl]; const y: P3 = [f[1] * x[2] - f[2] * x[1], f[2] * x[0] - f[0] * x[2], f[0] * x[1] - f[1] * x[0]]; return Array.from({ length: seg + 1 }, (_, j) => { const t = (j / seg) * TAU, c = Math.cos(t) * r[i], s = Math.sin(t) * r[i]; return { p: [p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s] as P3, w: w[i] }; }); });
    this.grid(g, () => color, true);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6); return g;
  }
}

/** Таблица сечений с линейной интерполяцией: [ключ, …значения]. */
const table = (t: number[][]) => (y: number): number[] => { if (y <= t[0][0]) return t[0]; for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const k = (y - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[i].map((v, j) => lerp(t[i - 1][j], v, k)); } return t[t.length - 1]; };
//                     y     шир   перед  зад
const TORSO_M = table([[0.82, 0.12, 0.085, 0.1], [0.88, 0.162, 0.112, 0.122], [0.96, 0.165, 0.114, 0.116], [1.04, 0.153, 0.11, 0.1], [1.11, 0.15, 0.11, 0.096], [1.18, 0.158, 0.117, 0.102], [1.26, 0.174, 0.127, 0.112], [1.34, 0.187, 0.126, 0.12], [1.4, 0.19, 0.112, 0.118], [1.44, 0.182, 0.092, 0.106], [1.468, 0.142, 0.077, 0.092], [1.492, 0.092, 0.064, 0.078], [1.512, 0.062, 0.057, 0.066]]);
const TORSO_F = table([[0.82, 0.115, 0.085, 0.105], [0.88, 0.17, 0.112, 0.13], [0.96, 0.166, 0.108, 0.118], [1.04, 0.138, 0.098, 0.09], [1.11, 0.128, 0.096, 0.084], [1.18, 0.136, 0.104, 0.09], [1.25, 0.15, 0.134, 0.098], [1.31, 0.158, 0.142, 0.104], [1.38, 0.163, 0.112, 0.104], [1.43, 0.156, 0.086, 0.094], [1.462, 0.12, 0.068, 0.08], [1.49, 0.076, 0.055, 0.066], [1.51, 0.052, 0.049, 0.057]]);
const HEAD = table([[1.545, 0.02, 0.08, 0.008], [1.553, 0.034, 0.092, 0.03], [1.57, 0.054, 0.098, 0.055], [1.595, 0.065, 0.1, 0.074], [1.625, 0.0715, 0.1, 0.088], [1.655, 0.0745, 0.098, 0.097], [1.683, 0.077, 0.0945, 0.102], [1.71, 0.078, 0.099, 0.104], [1.74, 0.0755, 0.093, 0.101], [1.765, 0.066, 0.078, 0.089], [1.785, 0.046, 0.053, 0.062], [1.797, 0.018, 0.02, 0.024], [1.8, 0.001, 0.001, 0.001]]);
const ARM = table([[0, 0.003, 0], [0.012, 0.03, 0], [0.035, 0.046, 0], [0.09, 0.057, 0], [0.16, 0.06, 0], [0.27, 0.057, 0], [0.4, 0.05, 0], [0.53, 0.043, 0], [0.64, 0.044, 0.004], [0.8, 0.036, 0.003], [1, 0.0265, 0]]);
const LEG = table([[0, 0.092, 0], [0.1, 0.09, 0], [0.25, 0.082, 0], [0.4, 0.068, 0], [0.5, 0.057, 0], [0.6, 0.0575, -0.01], [0.72, 0.056, -0.014], [0.86, 0.042, -0.01], [1, 0.034, -0.012]]);

function wTorso(y: number): W { const h = 1 - smooth(0.98, 1.08, y), c = smooth(1.12, 1.24, y), n = smooth(1.46, 1.53, y); return ([[B.hips, h], [B.spine, clamp01(1 - h - c)], [B.chest, c * (1 - n)], [B.neck, n]] as W).filter((x) => x[1] > 0.001); }

const mix = (a: string, b: string, k: number) => { const p = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(lerp(p(a, i), p(b, i), k)).toString(16).padStart(2, '0')).join(''); };

function headAt(a: number, y: number, grow = 0): P3 { const [, rx, f, b] = HEAD(y), s = Math.sin(a), c = Math.cos(a), e = 2 / 2.25; return [Math.sign(s) * Math.pow(Math.abs(s), e) * (rx + grow), y, Math.sign(c) * Math.pow(Math.abs(c), e) * ((c > 0 ? f : b) + grow)]; }

/** q: 2 — для крупного плана, 1 — обычный, 0 — издалека. */
function build(l: Look, q: number): THREE.BufferGeometry {
  const b = new Body(), F = l.sex === 1, skin = SKINS[l.skin], hairC = HAIR_COLORS[l.hairC], T = F ? TORSO_F : TORSO_M;
  const top = CLOTH[l.top], bot = CLOTH[l.bottom], sh = CLOTH[l.shoes], hat = CLOTH[l.hat], acc = CLOTH[l.acc];
  const sg = [8, 12, 16][q], lg = [5, 8, 12][q], sp = [1, 0.6, 0.5][q], st = top.style, bs = bot.style;
  const ring = (y: number, g: number): Ring => { const [, rx, f, k] = T(y); return { c: [0, y, 0], rx: rx + g, rf: f + g, rb: k + g, w: wTorso(y), e: 2.45 }; };
  const range = (a: number, z: number, step: number) => { const n = Math.max(1, Math.round((z - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, z, i / n)); };

  // таз
  const tuck = st === 'shirt' || st === 'suit' || st === 'uniform';
  if (bs !== 'skirt') b.loft(range(0.82, 1.05, 0.08 * sp).map((y) => ring(y, 0.006)), sg, tuck && st !== 'suit' ? (_i, _j, y) => (y > 1.005 ? '#1a1b1e' : bot.c1) : bot.c1);
  else { const ys = range(0.56, 1.05, 0.12 * sp); b.loft(ys.map((y) => { const [, rx, f, k] = T(Math.max(y, 0.9)), d = clamp01((0.95 - y) / 0.4), g = 0.004 + d * 0.06; return { c: [0, y, 0], rx: rx + g, rf: f + g, rb: k + g, w: (a: number): W => { const s = clamp01(0.5 + Math.sin(a) * 0.9); return [[B.hips, 1 - d * 0.8], [B.legL, d * 0.8 * s], [B.legR, d * 0.8 * (1 - s)]]; }, e: 2.2 }; }), sg, bot.c1); }

  // торс и одежда
  const hem = bs === 'skirt' && !tuck && st !== 'hoodie' && st !== 'jacket' ? 0.985 : tuck ? (st === 'suit' ? 0.86 : 1.0) : st === 'hoodie' ? 0.9 : st === 'jacket' ? 0.94 : 0.89;
  const grow = st === 'hoodie' ? 0.024 : st === 'jacket' ? 0.022 : st === 'suit' ? 0.02 : st === 'vest' ? 0.02 : 0.011;
  const ys = range(hem, 1.5, 0.07 * (st === 'stripe' ? 0.5 : sp)), front = (a: number, w: number) => Math.min(a, TAU - a) < w;
  const topCol: ColorFn = (i, _j, y, a) => {
    if (st === 'stripe') return i % 2 ? top.c2 : top.c1;
    if (st === 'jacket' && front(a, 0.42)) return y > 0.98 ? top.c2 : '#1a1b1e';
    if (st === 'jacket' && y < hem + 0.045) return mix(top.c1, '#000000', 0.25);
    if (st === 'hoodie' && y < hem + 0.05) return top.c2;
    if (st === 'vest') return (y > 1.08 && y < 1.13) || (y > 1.3 && y < 1.34) || (!front(a, 0.12) && front(a, 0.42) && y > 1.13) ? top.c2 : top.c1;
    if (st === 'uniform') return y > 1.38 && front(a, 0.3) ? top.c2 : y > 1.02 && y < 1.055 ? '#1a1b1e' : top.c1;
    if (st === 'shirt' && front(a, 0.12) && y > 1.05) return top.c2;
    return top.c1;
  };
  b.loft(ys.map((y) => ring(y, grow * (1 - smooth(1.45, 1.5, y) * 0.6))), sg, topCol);
  if (st === 'suit') { // вырез, рубашка, галстук, лацканы
    const at = (x: number, y: number, off: number): P3 => { const r = ring(y, grow * (1 - smooth(1.45, 1.5, y) * 0.6)), k = clamp(Math.abs(x) / r.rx, 0, 0.98), e = 2.45; return [x, y, r.rf * Math.pow(1 - Math.pow(k, e), 1 / e) + off]; }, cw: W = [[B.chest, 0.9], [B.spine, 0.1]], from: P3 = [0, 1.3, -1], n = q ? 6 : 3;
    const strip = (w0: (t: number) => number, w1: (t: number) => number, off: number, color: string) => b.patch(range(1.19, 1.485, 0.295 / n).map((y) => { const t = (y - 1.19) / 0.295; return [w0(t), (w0(t) + w1(t)) / 2, w1(t)].map((x) => at(x, y, off)); }), cw, color, from);
    const V = (t: number) => 0.002 + 0.062 * Math.pow(t, 0.8);
    strip((t) => -V(t), V, 0.004, top.c2); if (q) { strip((t) => -0.012 - 0.006 * (1 - t), (t) => 0.012 + 0.006 * (1 - t), 0.008, '#b0382b'); for (const s of [1, -1]) strip((t) => s * V(t), (t) => s * (V(t) + 0.034 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86) + 0.004), 0.009, mix(top.c1, '#ffffff', 0.1)); }
  }
  if (q) { // воротники и капюшон
    if (st === 'hoodie') { const g: Ring[] = []; for (const [y, r, z] of [[1.455, 0.085, -0.055], [1.49, 0.112, -0.065], [1.53, 0.105, -0.07], [1.545, 0.07, -0.06]] as const) g.push({ c: [0, y, z], rx: r, rf: r * 0.75, rb: r * 0.7, w: [[B.chest, 1]] }); b.loft(g, 12, mix(top.c1, '#000000', 0.12)); }
    if (st === 'shirt' || st === 'suit' || st === 'uniform' || st === 'jacket') b.loft([[1.474, 0.094, 0.078, 0.092], [1.516, 0.073, 0.068, 0.076], [1.523, 0.063, 0.06, 0.067]].map(([y, rx, f, k]) => ({ c: [0, y, -0.004] as P3, rx, rf: f, rb: k, w: [[B.chest, 0.7], [B.neck, 0.3]] as W })), 12, (_i, _j, _y, a) => (st === 'suit' ? '#ffffff' : front(a, 0.3) ? skin : top.c1));
  }
  // шея
  b.loft([[1.44, 0.075, 0.062, 0.07], [1.49, 0.057, 0.054, 0.062], [1.53, 0.05, 0.05, 0.056], [1.6, 0.052, 0.058, 0.06]].map(([y, rx, f, k]) => ({ c: [0, y, -0.006] as P3, rx: rx * (F ? 0.86 : 1), rf: f * (F ? 0.9 : 1), rb: k * (F ? 0.9 : 1), w: y < 1.5 ? ([[B.chest, 0.6], [B.neck, 0.4]] as W) : y < 1.56 ? ([[B.neck, 1]] as W) : ([[B.head, 1]] as W) })), q ? 12 : 7, skin);

  // руки
  for (const s of [1, -1]) {
    const [a, e, h] = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR], A = REST[a], E = REST[e], H = REST[h], sx = F ? 0.87 : 0.965, sr = F ? 0.86 : 1;
    const el = 0.53, P = (t: number): P3 => { const y0 = A[1] + 0.034, k = t < el ? t / el : 1, m = t < el ? 0 : (t - el) / (1 - el); return [lerp(lerp(A[0] * sx, E[0] * sx, k), H[0] * sx, m), t < el ? lerp(y0, E[1], k) : lerp(E[1], H[1], m), lerp(lerp(A[2], E[2], k), H[2], m)]; };
    const w = (t: number): W => { const c = 0.55 * (1 - smooth(0.02, 0.26, t)), f = smooth(el - 0.07, el + 0.07, t), hh = smooth(0.95, 1.02, t); return ([[B.chest, c], [a, (1 - f) * (1 - c)], [e, f * (1 - hh)], [h, hh]] as W).filter((x) => x[1] > 0.001); };
    const seg = (t0: number, t1: number, g: number, color: string | ColorFn, flat = 0) => b.loft(range(t0, t1, 0.15 * (t0 === 0 ? sp * 0.9 : sp * 1.2)).map((t) => { const [, r, dz] = ARM(t), p = P(t), R = (r + g) * sr + (flat && t > 0.9 ? flat * (t - 0.9) * 10 : 0); return { c: [p[0], p[1], p[2] + dz], rx: R, rf: R * 1.06, rb: R * 1.06, w: w(t), e: 2 } as Ring; }), lg, color);
    const sl = st === 'tee' || st === 'stripe' || st === 'vest' ? 0.34 : st === 'shirt' && top.id === 'shirt_palm' ? 0.36 : 0.985, long = sl > 0.5, sg2 = st === 'hoodie' ? 0.02 : long ? 0.014 : 0.01, slc = st === 'vest' ? '#e9e7df' : top.c1;
    seg(0, sl, sg2, st === 'stripe' ? (i) => (i % 2 ? top.c2 : top.c1) : st === 'hoodie' && q ? (_i, _j, y) => (y < 0.945 ? top.c2 : top.c1) : st === 'uniform' && q ? (_i, _j, y) => (y < 1.36 && y > 1.29 ? top.c2 : slc) : slc, long ? 0.004 : 0);
    if (!long) seg(sl - 0.05, 1, 0, skin); else seg(0.93, 1, 0, skin);
    // кисть
    const hx = H[0] * sx, hz = H[2], hw: W = [[h, 1]];
    b.loft([[0.915, 0.02, 0.024, 0.024], [0.885, 0.0175, 0.032, 0.03], [0.85, 0.0175, 0.039, 0.036], [0.822, 0.0165, 0.039, 0.036], [0.785, 0.0135, 0.035, 0.031], [0.755, 0.011, 0.027, 0.024], [0.742, 0.004, 0.012, 0.011]].map(([y, rx, f, k]) => ({ c: [hx - s * 0.004 * (0.9 - y) * 20, y, hz + 0.006] as P3, rx: rx * sr, rf: f * sr, rb: k * sr, w: hw, e: 2.6 })).filter((_, i) => q > 1 || i % 2 === 0), [4, 6, 8][q], skin);
    if (q > 1) b.tube([[hx - s * 0.006, 0.882, hz + 0.022], [hx - s * 0.016, 0.85, hz + 0.044], [hx - s * 0.02, 0.818, hz + 0.05]], [0.013, 0.0115, 0.006], [hw, hw, hw], skin, 6);
  }

  // ноги
  for (const s of [1, -1]) {
    const [t, k, f] = s > 0 ? [B.legL, B.shinL, B.footL] : [B.legR, B.shinR, B.footR], Hp = REST[t], K = REST[k], A = REST[f];
    const P = (u: number): P3 => u < 0.5 ? [lerp(Hp[0], K[0], u * 2), lerp(Hp[1], K[1], u * 2), lerp(0, K[2], u * 2)] : [lerp(K[0], A[0], u * 2 - 1), lerp(K[1], A[1], u * 2 - 1), lerp(K[2], A[2] + 0.012, u * 2 - 1)];
    const w = (u: number): W => { const h = 0.5 * (1 - smooth(0, 0.16, u)), sh2 = smooth(0.43, 0.57, u); return ([[B.hips, h], [t, (1 - sh2) * (1 - h)], [k, sh2]] as W).filter((x) => x[1] > 0.001); };
    const seg = (u0: number, u1: number, g: (u: number) => number, color: string | ColorFn) => b.loft(range(u0, u1, 0.17 * sp).map((u) => { const [, r, dz] = LEG(u), p = P(u), fr = F ? 0.95 : 1, R = r * fr + g(u); return { c: [p[0], p[1], p[2] + dz], rx: Math.min(R, 0.094 + g(u) * 0.3), rf: R * 1.04, rb: R * 1.04, w: w(u), e: 2.1 } as Ring; }), lg, color);
    if (bs === 'shorts') { seg(0, 0.44, (u) => 0.012 + u * 0.04, (_i, _j, _y, a) => (bot.c2 !== bot.c1 && (s > 0 ? a > 1.2 && a < 1.95 : a > 4.33 && a < 5.08) ? bot.c2 : bot.c1)); seg(0.36, 1, () => 0, skin); }
    else if (bs === 'skirt') seg(0, 1, () => 0, skin);
    else { const wide = bs === 'sport' ? 0.014 : bs === 'pants' ? 0.02 : 0.012; seg(0, 0.985, (u) => 0.009 + wide * smooth(0.5, 1, u), bs === 'sport' && q ? (_i, _j, _y, a) => ((s > 0 ? a > 1.2 && a < 1.95 : a > 4.33 && a < 5.08) ? bot.c2 : bot.c1) : bot.c1); }
    // обувь
    const fw: W = [[f, 1]], x = A[0], boot = sh.style === 'boots';
    if (boot || bs === 'shorts' || bs === 'skirt') b.loft([[0.05, 0.043], [0.1, 0.044], [boot ? 0.17 : 0.115, boot ? 0.049 : 0.043]].map(([y, r]) => ({ c: [x, y, -0.02] as P3, rx: r, rf: r * 1.1, rb: r * 1.1, w: y > 0.12 ? ([[k, 1]] as W) : fw })), lg, boot ? sh.c1 : '#f1f1ec');
    const zs: [number, number, number][] = [[-0.096, 0.024, 0.055], [-0.084, 0.038, 0.082], [-0.05, 0.045, 0.104], [0.0, 0.047, 0.108], [0.045, 0.05, 0.09], [0.09, 0.054, 0.07], [0.135, 0.051, 0.06], [0.165, 0.038, 0.05], [0.18, 0.018, 0.036]], fk = F ? 0.9 : 1, shoe = zs.filter((_, i) => q > 1 || i % 2 === 0), cx = (z: number) => x + s * smooth(0, 0.17, z) * 0.012, sole = boot ? 0.022 : 0.028;
    b.loft(shoe.map(([z, rx, h]) => ({ c: [cx(z), sole + 0.01, z] as P3, rx: rx * fk, rf: h - sole - 0.01, rb: 0.012, w: fw, e: 2.4 })), [6, 8, 12][q], (_i, _j, _y, a) => (sh.style === 'sneakers' && q > 1 && (a > 1.1 && a < 1.75 || a > 4.53 && a < 5.18) ? sh.c2 : sh.c1), 'z');
    b.loft(shoe.map(([z, rx]) => ({ c: [cx(z), sole / 2, z] as P3, rx: rx * fk + 0.005, rf: sole / 2 + 0.004, rb: sole / 2, w: fw, e: 5 })), [6, 6, 12][q], sh.style === 'sneakers' ? mix(sh.c2, '#8a9498', sh.c1 === '#eceae3' ? 0.55 : 0.12) : sh.c2, 'z');
    if (q > 1 && sh.style === 'sneakers') for (const [z, h] of [[0.03, 0.099], [0.052, 0.088], [0.074, 0.0785]]) b.tube([[cx(z) - 0.02, h - 0.004, z], [cx(z), h + 0.002, z + 0.004], [cx(z) + 0.02, h - 0.004, z]], [0.003, 0.0035, 0.003], [fw, fw, fw], mix(sh.c2, '#8a9498', 0.35), 4);
  }

  // голова
  const hw: W = [[B.head, 1]], cen: P3 = [0, 1.68, 0];
  b.loft([1.545, 1.553, 1.57, 1.595, 1.625, 1.655, 1.683, 1.71, 1.74, 1.765, 1.785, 1.8].filter((_, i) => q > 1 || i % 2 === 0 || i === 11).map((y) => { const [, rx, f, k] = HEAD(y); return { c: [0, y, 0], rx, rf: f, rb: k, w: hw, e: 2.25 } as Ring; }), [8, 12, 18][q], skin);
  if (q > 1) face(b, l, skin, hairC, hw, q); else if (q) faceLow(b, l, skin, hairC, hw);
  const covered = hat.style === 'helmet' || hat.style === 'beanie';
  if (l.hair !== 7) hair(b, l, hairC, hw, q, covered || !!hat.style);
  if (hat.style) headwear(b, hat.style, hat.c1, hat.c2, hw, q);
  // аксессуары
  if (acc.style === 'shades' || acc.style === 'glasses') { for (const s of [1, -1]) { const g: P3[][] = []; for (let i = 0; i <= 2; i++) g.push([0, 0.33, 0.66, 1].map((t) => { const p = headAt(s * lerp(0.12, 0.78, t), lerp(1.664, 1.702, i / 2), 0.012); return [p[0], p[1] + (acc.style === 'shades' ? 0.002 * i * t : 0), p[2] + 0.004] as P3; })); b.patch(g, hw, acc.style === 'shades' ? acc.c1 : acc.c2, cen); const e = headAt(s * 0.8, 1.694, 0.012), r = headAt(s * 1.6, 1.692, 0.008); b.tube([[e[0], e[1], e[2]], [r[0], r[1], r[2]]], [0.0035, 0.0035], [hw, hw], acc.c1, 5); } b.tube([headAt(-0.13, 1.69, 0.016), headAt(0.13, 1.69, 0.016)], [0.0035, 0.0035], [hw, hw], acc.c1, 5); }
  if (acc.style === 'backpack') { const cw: W = [[B.chest, 0.8], [B.spine, 0.2]]; b.loft([[1.05, 0.11, 0.03, 0.05], [1.08, 0.135, 0.05, 0.09], [1.2, 0.14, 0.05, 0.105], [1.34, 0.13, 0.05, 0.085], [1.42, 0.1, 0.035, 0.045], [1.43, 0.02, 0.01, 0.01]].map(([y, rx, f, k]) => ({ c: [0, y, -0.165] as P3, rx, rf: f, rb: k, w: cw, e: 3 })), 12, (_i, _j, y) => (y > 1.2 && y < 1.27 ? acc.c2 : acc.c1)); if (q) for (const s of [1, -1]) b.tube([[s * 0.1, 1.42, -0.12], [s * 0.115, 1.475, -0.02], [s * 0.115, 1.4, 0.125], [s * 0.125, 1.22, 0.13], [s * 0.15, 1.1, 0.02], [s * 0.12, 1.08, -0.1]], [0.012, 0.012, 0.012, 0.012, 0.01, 0.01], Array(6).fill(cw), acc.c1, 5); }
  if (acc.style === 'chain' && q) { const pts: P3[] = []; for (let i = 0; i <= 12; i++) { const a = lerp(-2.4, 2.4, i / 12), y = 1.5 - Math.max(0, Math.cos(a)) * 0.14, t = T(Math.max(y, 1.36)); pts.push([Math.sin(a) * (t[1] * 0.62), y, Math.cos(a) * (t[2] + grow + 0.012)]); } b.tube(pts, pts.map(() => 0.0065), pts.map(() => [[B.chest, 1]] as W), acc.c1, 5); }
  return b.build();
}

function face(b: Body, l: Look, skin: string, hairC: string, w: W, q: number) {
  const F = l.sex === 1, lip = mix(skin, F ? '#c23b46' : '#a2493f', F ? 0.55 : 0.34), from: P3 = [0, 1.66, 0], dark = '#17120f';
  const on = (x: number, y: number, off: number): P3 => { let a = 0; for (let i = 0; i < 6; i++) { const p = headAt(a, y); a += (x - p[0]) * 9; } const p = headAt(clamp(a, -1.5, 1.5), y); return [x, y, p[2] + off]; };
  for (const s of [1, -1]) {
    const ex = s * 0.0325, ey = 1.6825, ell = (rx: number, ry: number, off: number, cx = ex, cy = ey, n = 10): P3[][] => { const c = on(cx, cy, off + 0.0015), row: P3[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; row.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, on(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, off)[2]]); } return [row.map(() => c), row]; };
    const h = F ? 0.0098 : 0.0084;
    b.patch(ell(0.0172, h + 0.0022, 0.0012), w, mix(skin, '#5b2f22', 0.3), from); b.patch(ell(0.0155, h, 0.0024), w, '#f6f4ef', from); b.patch(ell(0.0074, 0.0076, 0.0042, ex - s * 0.0008), w, ['#5a3a20', '#3f6d4f', '#3a6791'][(l.skin + l.hairC) % 3], from); b.patch(ell(0.0037, 0.0038, 0.0056, ex - s * 0.0008), w, dark, from); b.patch(ell(0.0014, 0.0014, 0.007, ex + 0.002, ey + 0.0026, 6), w, '#ffffff', from);
    const arc = (y0: number, bow: number, x0: number, x1: number, th: number, off: number, col: string) => b.patch([0, 1].map((k) => [0, 0.25, 0.5, 0.75, 1].map((t) => { const x = s * lerp(x0, x1, t), y = y0 + bow * Math.sin(t * Math.PI) + (k - 0.5) * th * (1 - 0.55 * t); return on(x, y, off); })), w, col, from);
    arc(ey + 0.0048, h - 0.0028, 0.0155, 0.05, 0.0046, 0.0058, F ? dark : mix(skin, dark, 0.7)); arc(1.7035, 0.0042, 0.0135, 0.053, F ? 0.0052 : 0.0092, 0.004, mix(hairC, dark, 0.35));
    b.loft([[1.642, 0.002, 0.008], [1.65, 0.007, 0.013], [1.675, 0.0095, 0.019], [1.698, 0.009, 0.02], [1.708, 0.002, 0.008]].map(([y, rx, rz]) => ({ c: [s * 0.0795, y, -0.008] as P3, rx, rf: rz, rb: rz, w })), 7, mix(skin, '#c0604a', 0.12));
  }
  // нос
  const nose: P3[][] = [[1.704, 0.0075, 0.003], [1.685, 0.0085, 0.009], [1.665, 0.011, 0.017], [1.653, 0.0145, 0.022], [1.645, 0.0145, 0.016], [1.641, 0.011, 0.002]].map(([y, hw, z]) => [-1.25, -0.8, 0, 0.8, 1.25].map((u) => { const p = on(u * hw, y, 0); return [p[0], p[1], p[2] + (Math.abs(u) > 1 ? -0.002 : z * (1 - 0.45 * Math.abs(u)))] as P3; }));
  b.patch(nose, w, mix(skin, '#c0604a', 0.07), from);
  // губы
  const mw = F ? 0.0225 : 0.026; for (const [y0, y1, k] of [[1.6185, 1.6125, 0.8], [1.6125, 1.6045, 1]] as const) b.patch([0, 0.5, 1].map((t) => [-1, -0.5, 0, 0.5, 1].map((u) => { const c = 1 - u * u, y = lerp(y0 === 1.6185 ? 1.6125 + (y0 - 1.6125) * Math.sqrt(c) : 1.6125, y0 === 1.6185 ? 1.6125 : 1.6125 - (1.6125 - y1) * Math.sqrt(c), t); return on(u * mw, y, 0.0022 + Math.sin(t * Math.PI) * 0.0035 * c * k); })), w, k < 1 ? mix(lip, dark, 0.16) : lip, from);
  if (!F && l.face) { const col = l.face === 1 ? mix(skin, hairC, 0.42) : hairC, g = l.face === 1 ? 0.0022 : 0.011, n = q > 1 ? 14 : 10;
    if (l.face !== 3) b.patch(Array.from({ length: 6 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const a = lerp(-1.5, 1.5, j / n), topY = lerp(1.6, 1.668, smooth(0.25, 1.35, Math.abs(a))), y = lerp(1.549, topY, i / 5), e = Math.min(i, 5 - i) === 0 ? 0.3 : 1; return headAt(a, y, g * e * (l.face === 2 ? 1 + 0.5 * (1 - i / 5) : 1)); })), w, col, from);
    if (l.face !== 1) b.patch([0, 1, 2].map((i) => Array.from({ length: 9 }, (_, j) => { const u = lerp(-1, 1, j / 8), y = 1.6215 + (i - 1) * 0.0075 * (1 - 0.6 * u * u) + 0.004 - Math.abs(u) * 0.008; return on(u * 0.033, y, i === 1 ? 0.0095 : 0.002); })), w, col, from); }
}

/** Лицо для прохожих: глаза, брови, нос и рот парой десятков треугольников. */
function faceLow(b: Body, l: Look, skin: string, hairC: string, w: W) {
  const from: P3 = [0, 1.66, 0], quad = (x0: number, x1: number, y0: number, y1: number, off: number, c: string) => b.patch([y0, y1].map((y) => [x0, x1].map((x) => { const [, rx, f] = HEAD(y); return [x, y, f * Math.sqrt(Math.max(0, 1 - Math.pow(x / rx, 2))) + off] as P3; })), w, c, from);
  for (const s of [1, -1]) { quad(s * 0.018, s * 0.048, 1.674, 1.691, 0.006, '#f3f1ec'); quad(s * 0.026, s * 0.039, 1.674, 1.692, 0.008, '#241a15'); quad(s * 0.014, s * 0.052, 1.7, 1.708, 0.008, mix(hairC, '#17120f', 0.35)); b.blob([s * 0.079, 1.675, -0.008], [0.009, 0.028, 0.018], w, mix(skin, '#c0604a', 0.12), 4, 3); }
  b.patch([[-0.014, 0, 0.014].map((x) => [x, 1.645, 0.1 + (x ? -0.003 : 0.021)] as P3), [-0.008, 0, 0.008].map((x) => [x, 1.703, 0.096 + (x ? 0 : 0.005)] as P3)], w, mix(skin, '#c0604a', 0.08), from);
  quad(-0.022, 0.022, 1.606, 1.616, 0.005, mix(skin, l.sex ? '#c23b46' : '#a2493f', 0.5));
  if (!l.sex && l.face) b.patch([1.551, 1.575, 1.6].map((y) => [-1.35, -0.7, 0, 0.7, 1.35].map((a) => headAt(a, y + Math.abs(a) * 0.045, l.face === 1 ? 0.002 : 0.011))), w, l.face === 1 ? mix(skin, hairC, 0.42) : hairC, from);
}

function hair(b: Body, l: Look, col: string, w: W, q: number, hat: boolean) {
  const st = l.hair, n = [8, 12, 20][q], rows = [3, 4, 7][q], cen: P3 = [0, 1.68, 0];
  const low = st === 6 ? 1.585 : st === 3 ? 1.6 : 1.605;
  const line = (a: number) => { const k = Math.abs(a); const fr = st === 2 ? 1.752 : st === 5 ? 1.738 : st === 6 || st === 3 ? 1.75 : 1.746; let y = lerp(fr, 1.712, smooth(0.55, 0.95, k)); y = lerp(y, st >= 3 && st !== 5 ? 1.64 : 1.668, smooth(1.0, 1.25, k)); y = lerp(y, 1.7, smooth(1.32, 1.42, k) * (1 - smooth(1.7, 1.85, k)) * (st === 6 || st === 3 ? 0 : 1)); return lerp(y, low, smooth(1.75, 2.35, k)); };
  const thick = (a: number, t: number) => { const f = Math.max(0, Math.cos(a)), s = Math.abs(Math.sin(a)); switch (st) { case 0: return 0.0045; case 1: return 0.007 + 0.013 * smooth(0.2, 0.9, t); case 2: return 0.007 + smooth(0.15, 0.85, t) * (0.014 + 0.026 * f + 0.008 * Math.sin(a)); case 5: return 0.014 + 0.026 * smooth(0, 0.5, t) + 0.008 * Math.sin(a * 9 + t * 14) * Math.sin(t * 9 + a * 4); case 6: return 0.012 + 0.012 * smooth(0, 0.7, t) + 0.012 * s * (1 - t); default: return 0.009 + 0.009 * smooth(0, 0.8, t); } };
  const g: P3[][] = []; const cap = hat ? 0.72 : 1;
  for (let i = 0; i <= rows; i++) { const t = i / rows, row: P3[] = []; for (let j = 0; j <= n; j++) { const a = lerp(-Math.PI, Math.PI, j / n), y0 = line(a), y = lerp(y0, 1.8, Math.pow(t, 0.8)), th = (i === 0 ? 0.002 : thick(a, t)) * (hat ? 0.5 : 1), p = headAt(a, Math.min(y, 1.7985), th); row.push([p[0], Math.min(p[1], 1.8) + th * smooth(0.45, 1, t) * cap, p[2]]); } g.push(row); }
  b.patch(g, w, col, cen);
  if (!q && st < 3) return;
  const cw: W = [[B.chest, 1]], mw: W = [[B.head, 0.5], [B.neck, 0.5]];
  if (st === 3) { const rowsL: { y: number; r: number; z: number; w: W }[] = [{ y: 1.7, r: 0.088, z: 0, w }, { y: 1.62, r: 0.092, z: -0.006, w }, { y: 1.54, r: 0.096, z: -0.016, w: mw }, { y: 1.45, r: 0.112, z: -0.036, w: [[B.neck, 0.4], [B.chest, 0.6]] }, { y: 1.36, r: 0.112, z: -0.048, w: cw }, { y: 1.29, r: 0.085, z: -0.056, w: cw }]; for (const off of [0.02, 0]) b.grid(rowsL.map((R) => Array.from({ length: 11 }, (_, j) => { const a = lerp(-1, 1, j / 10) * 1.75 + Math.PI; return { p: [Math.sin(a) * (R.r + off), R.y, Math.cos(a) * (R.r * (R.y < 1.5 ? 1.02 : 1.16) + off) + R.z] as P3, w: R.w }; })), () => (off ? col : mix(col, '#000000', 0.3)), false, off ? [0, 1.5, 0.02] : [0, 1.5, -0.6]); }
  if (st === 4) { b.blob([0, 1.735, -0.108], [0.026, 0.026, 0.024], w, col, 8, 5); b.tube([[0, 1.735, -0.12], [0, 1.72, -0.165], [0, 1.65, -0.175], [0, 1.56, -0.155], [0, 1.47, -0.14]], [0.018, 0.031, 0.034, 0.027, 0.006], [w, w, w, [[B.head, 0.6], [B.chest, 0.4]], cw], col, q ? 8 : 5); if (q) b.tube([[0, 1.733, -0.128], [0, 1.728, -0.14]], [0.024, 0.024], [w, w], '#ff5a3c', 8); }
  if (st === 5 && q > 1 && !hat) for (let i = 0; i < 26; i++) { const a = i * 2.4, t = 0.12 + (i / 26) * 0.86, y = lerp(line(((a + Math.PI) % TAU) - Math.PI), 1.795, t), p = headAt(((a + Math.PI) % TAU) - Math.PI, Math.min(y, 1.79), 0.03); b.blob([p[0], p[1] + 0.012 * t, p[2]], [0.022, 0.02, 0.022], w, i % 3 ? col : mix(col, '#ffffff', 0.08), 6, 4); }
  if (st === 6 && q) for (const s of [1, -1]) { const e: P3[][] = [1.735, 1.68, 1.62, 1.585].map((y, i) => [0.8, 1.15, 1.6, 2.05].map((a) => { const p = headAt(s * a, y, 0.02 + (i === 3 ? 0.006 : 0.004 * i)); return p; })); b.patch(e, w, col, cen); }
}

function headwear(b: Body, st: string, c1: string, c2: string, w: W, q: number) {
  const seg = [8, 12, 18][q], cen: P3 = [0, 1.68, 0];
  const dome = (y0: number, y1: number, g: number, color: string | ColorFn, puff = 0) => b.loft([0, 0.25, 0.5, 0.72, 0.88, 0.97, 1].map((t) => { const a = t * Math.PI / 2, k = Math.max(Math.cos(a), 0.004), [, rx, f, r] = HEAD(1.728); return { c: [0, lerp(y0, y1, Math.sin(a)), 0], rx: (rx + g) * Math.pow(k, 0.8), rf: (f + g) * Math.pow(k, 0.8), rb: (r + g + puff) * Math.pow(k, 0.8), w, e: 2.15 } as Ring; }), seg, color);
  const visor = (y: number, len: number, wd: number, color: string, tilt: number) => { for (const [o, s] of [[0.004, 1], [-0.004, -1]] as const) b.patch([0, 0.5, 1].map((t) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => { const a = u * wd, p = headAt(a, 1.728, 0.014), k = t * len * Math.sqrt(Math.max(0, 1 - u * u * 0.75)); return [p[0] * (1 + t * 0.05), y - tilt * t * t + o - Math.abs(u) * 0.006 * t, p[2] + k] as P3; })), w, color, [0, y - s * 0.3, 0.1]); };
  if (st === 'cap') { dome(1.722, 1.822, 0.014, c1); visor(1.727, 0.075, 0.95, c1, 0.012); if (q) { b.blob([0, 1.822, 0], [0.009, 0.005, 0.009], w, c2, 6, 3); const p = headAt(0, 1.745, 0.0165); b.patch([[[-0.018, 1.738, p[2] + 0.001], [0.018, 1.738, p[2] + 0.001]], [[-0.018, 1.764, p[2] - 0.006], [0.018, 1.764, p[2] - 0.006]]], w, c2, cen); } }
  else if (st === 'beanie') { dome(1.716, 1.832, 0.014, c1); b.loft([1.708, 1.716, 1.748, 1.754].map((y, i) => { const [, rx, f, r] = HEAD(1.728), g = i === 0 || i === 3 ? 0.014 : 0.024; return { c: [0, y, 0], rx: rx + g, rf: f + g, rb: r + g, w } as Ring; }), seg, mix(c1, '#ffffff', 0.12)); }
  else if (st === 'panama') { dome(1.718, 1.81, 0.015, c1); b.loft([[1.722, 0.012], [1.712, 0.05], [1.704, 0.064], [1.7, 0.062], [1.714, 0.012]].map(([y, g]) => { const [, rx, f, r] = HEAD(1.728); return { c: [0, y, 0], rx: rx + g, rf: f + g, rb: r + g, w } as Ring; }), seg, c1); b.loft([1.722, 1.742].map((y) => { const [, rx, f, r] = HEAD(1.728); return { c: [0, y, 0], rx: rx + 0.0165, rf: f + 0.0165, rb: r + 0.0165, w } as Ring; }), seg, c2); }
  else if (st === 'captain') { const [, rx, f, r] = HEAD(1.728), R = (y: number, g: number): Ring => ({ c: [0, y + 0, 0], rx: rx + g, rf: f + g, rb: r + g, w }); b.loft([R(1.722, 0.012), R(1.758, 0.013)], seg, c2); b.loft([R(1.758, 0.013), R(1.79, 0.045), R(1.8, 0.043), R(1.806, 0.02), R(1.807, -0.06)], seg, c1); visor(1.727, 0.055, 0.85, '#14161a', 0.022); if (q) { b.blob([0, 1.768, f + 0.03], [0.013, 0.013, 0.004], w, '#ffc44d', 8, 4); b.tube([headAt(-0.7, 1.732, 0.02), headAt(-0.35, 1.732, 0.0225), headAt(0, 1.732, 0.023), headAt(0.35, 1.732, 0.0225), headAt(0.7, 1.732, 0.02)], [0.0035, 0.0035, 0.0035, 0.0035, 0.0035], Array(5).fill(w), '#ffc44d', 5); } }
  else if (st === 'hardhat') { dome(1.722, 1.842, 0.026, c1); visor(1.727, 0.045, 1.1, c1, 0.008); b.loft([1.718, 1.73].map((y) => { const [, rx, f, r] = HEAD(1.728); return { c: [0, y, 0], rx: rx + 0.032, rf: f + 0.032, rb: r + 0.032, w } as Ring; }), seg, c1); }
  else if (st === 'helmet') { dome(1.7, 1.838, 0.034, c1); b.loft([[1.565, 0.012], [1.6, 0.034], [1.7, 0.038]].map(([y, g]) => { const [, rx, f, r] = HEAD(Math.max(y, 1.66)); return { c: [0, y, 0], rx: rx + g, rf: f + g, rb: r + g, w } as Ring; }), seg, (_i, _j, y, a) => (Math.min(a, TAU - a) < 0.95 && y > 1.62 ? c2 : c1)); }
  else if (st === 'crown') { const [, rx, f, r] = HEAD(1.728), n = q ? 20 : 10, rows: P3[][] = [[], []]; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, g = 0.014; for (const k of [0, 1]) rows[k].push([Math.sin(a) * (rx + g + k * 0.008), k ? (i % 2 ? 1.812 : 1.775) : 1.735, Math.cos(a) * ((Math.cos(a) > 0 ? f : r) + g + k * 0.008)]); } b.patch(rows, w, c1, cen); b.patch(rows.map((x) => x.map((p) => [p[0] * 0.985, p[1], p[2] * 0.985] as P3)), w, c1, [0, 1.76, 5]); if (q) for (let i = 1; i < n; i += 4) { const p = rows[1][i]; b.blob([p[0], p[1] + 0.006, p[2]], [0.007, 0.007, 0.007], w, c2, 6, 4); } }
}

const cache = new Map<string, THREE.BufferGeometry>();
export function humanGeometry(l: Look, q: number): THREE.BufferGeometry {
  const key = q + '|' + Object.values(l).join('|');
  let g = cache.get(key);
  if (!g) { g = build(l, q); cache.set(key, g); if (cache.size > 220) { const k = cache.keys().next().value!; cache.delete(k); } }
  return g;
}
