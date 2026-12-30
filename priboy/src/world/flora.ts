// Зелень города: деревья, пальмы, кусты, изгороди, клумбы. Каждый вид «выращивается» один раз при загрузке
// в трёх уровнях детализации, а дальше рисуется экземплярами: рядом подробно, вдали — десяток крупных веток.
import * as THREE from 'three';
import { TAU, rng, type Rng } from '../core/math';

/** Клетки листа src/assets/flora: порядок задаёт art/flora/bake.py. */
export const LEAF = { linden: 0, plane: 1, oak: 2, olive: 3, box: 4, laurel: 5, thuja: 6, pine: 7, fir: 8, palm: 9, lawn: 10, wild: 11, flower: 12, bougain: 13, hedge: 14, ivy: 15 } as const;
export const LEAVES = 16;
const BARK = 23, BARK_PALM = 24; // слои фотофактур (surfaces.ts)

type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE: V3 = [1, 1, 1];

/** Накопитель геометрии одного растения. */
class Shape {
  p: number[] = []; n: number[] = []; u: number[] = []; l: number[] = []; c: number[] = []; ix: number[] = [];
  v(p: V3, n: V3, u: number, v: number, layer: number, leaf: 0 | 1, sway: number, rgb: V3, shade: number) {
    this.p.push(...p); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.u.push(u, v); this.l.push(layer, leaf, Math.min(255, sway * 255), 0);
    for (const k of rgb) this.c.push(Math.max(0, Math.min(255, k * shade * 170))); this.c.push(255); return this.p.length / 3 - 1;
  }
  /** Ветка или ствол по точкам: сечения разворачиваются вслед за изгибом. */
  tube(pts: V3[], r: number[], sides: number, o: { layer?: number; rgb?: V3; vPer?: number; sway?: [number, number]; shade?: [number, number]; uRep?: number } = {}) {
    let a: V3 = [1, 0, 0]; const base = this.p.length / 3, n = pts.length, [w0, w1] = o.sway ?? [0, 0], [s0, s1] = o.shade ?? [1, 1]; let len = 0;
    for (let i = 0; i < n; i++) {
      const t = unit(add(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)], -1)); if (!i && Math.abs(t[0]) > 0.9) a = [0, 0, 1];
      a = unit(add(a, t, -dot(a, t))); const b = cross(t, a), k = i / (n - 1); if (i) len += Math.hypot(...add(pts[i], pts[i - 1], -1));
      for (let j = 0; j <= sides; j++) { const q = (j / sides) * TAU, d = add(mul(a, Math.cos(q)), b, Math.sin(q)); this.v(add(pts[i], d, r[i]), d, (j / sides) * (o.uRep ?? 1), len * (o.vPer ?? 0.5), o.layer ?? BARK, 0, w0 + (w1 - w0) * k, o.rgb ?? WHITE, s0 + (s1 - s0) * k); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + sides + 1; this.ix.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  /** Карточка-ветка: растёт из base вдоль up, картинка обращена к face. rows > 1 даёт изгиб под тяжестью. */
  card(base: V3, up: V3, face: V3, w: number, h: number, layer: number, o: { rows?: number; droop?: number; sway?: [number, number]; rgb?: V3; shade?: (p: V3) => number; normal?: (p: V3) => V3; uv?: [number, number, number, number]; fold?: number } = {}) {
    const R = unit(cross(up, face)), F = unit(cross(R, up)), rows = o.rows ?? 1, b = this.p.length / 3, [u0, v0, u1, v1] = o.uv ?? [0, 0, 1, 1], [w0, w1] = o.sway ?? [0.3, 0.8], cols = o.fold ? 2 : 1;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const t = i / rows, x = (j / cols) * 2 - 1; let q = add(add(base, up, h * t), R, (x * w) / 2); q = add(q, [0, -1, 0], (o.droop ?? 0) * h * t * t); if (o.fold) q = add(q, F, -Math.abs(x) * w * o.fold);
      this.v(q, o.normal ? o.normal(q) : F, u0 + (u1 - u0) * (j / cols), v0 + (v1 - v0) * t, layer, 1, w0 + (w1 - w0) * t, o.rgb ?? WHITE, o.shade ? o.shade(q) : 1);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = b + i * (cols + 1) + j, c = a + cols + 1; this.ix.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  /** Плотная сердцевина куста или кипариса: сквозь неё не видно улицу. */
  core(c: V3, rx: number, ry: number, rz: number, nu: number, nv: number, layer: number, r: Rng, shade: number, rgb: V3 = WHITE, sq = 1) {
    const b = this.p.length / 3, sd = r() * 50;
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const a = (j / nu) * TAU, e = (i / nv) * Math.PI, pw = (x: number) => Math.sign(x) * Math.abs(x) ** sq, d: V3 = [pw(Math.sin(e) * Math.cos(a)), -pw(Math.cos(e)), pw(Math.sin(e) * Math.sin(a))], k = 0.9 + 0.2 * Math.sin((j % nu) * 2.4 + i * 1.7 + sd); this.v([c[0] + d[0] * rx * k, c[1] + d[1] * ry, c[2] + d[2] * rz * k], unit(d), (j / nu) * 2, (i / nv) * 2, layer, 1, 0.25, rgb, shade * (0.6 + 0.4 * (i / nv))); }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = b + i * (nu + 1) + j, d = a + nu + 1; this.ix.push(a, d, a + 1, a + 1, d, d + 1); }
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(this.l), 4, false)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setIndex(this.ix); return g;
  }
}

type Lod = 0 | 1 | 2;
const vary = (r: Rng, k: number): V3 => [1 + (r() - 0.45) * k, 1 + (r() - 0.5) * k * 0.6, 1 + (r() - 0.55) * k];
const perp = (d: V3, r: Rng): V3 => { const q: V3 = [r() - 0.5, r() - 0.5, r() - 0.5]; return unit(add(q, d, -dot(q, d))); };

interface Broad { leaf: number; /** начало кроны */ h0: number; R: number; H: number; n: number; rc: number; trunk: number; bark: V3; size: number; lean?: number; low?: number; dense?: number }
/** Лиственное дерево: крона из нескольких «облаков» веток, к каждому идёт свой сук. */
function broad(s: Shape, o: Broad, lod: Lod, seed: number) {
  const r = rng(seed), a0 = r() * TAU, lean = o.lean ?? 0.35, la = r() * TAU, lx = Math.cos(la) * lean, lz = Math.sin(la) * lean, C: V3 = [lx, o.h0 + o.H * 0.5, lz], low = o.low ?? -0.42;
  const nc = [Math.round(13 * (o.dense ?? 1)), Math.round(5 * (o.dense ?? 1)), 2][lod], size = o.size * [1, 1.42, 2.1][lod], top: V3 = [lx, o.h0 + o.H * 0.55, lz];
  s.tube(lod === 2 ? [[0, -0.2, 0], top] : [[0, -0.2, 0], [0.02, 0.35, 0.01], [lx * 0.22, o.h0 * 0.55, lz * 0.3], [lx * 0.7, o.h0, lz * 0.65], top], lod === 2 ? [o.trunk * 1.1, o.trunk * 0.4] : [o.trunk * 1.75, o.trunk * 1.12, o.trunk * 0.95, o.trunk * 0.8, o.trunk * 0.3], [8, 5, 3][lod], { rgb: o.bark, vPer: 0.55 / (o.trunk * 6), shade: [1, 0.45], sway: [0, 0.12] });
  for (let i = 0; i < o.n; i++) {
    const y = low + (1 - low) * ((i + 0.5) / o.n), q = Math.sqrt(1 - y * y), a = a0 + i * 2.39996 + (r() - 0.5) * 0.7, k = 0.86 + r() * 0.3, d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], rc = o.rc * (0.82 + r() * 0.36);
    const c: V3 = [C[0] + d[0] * (o.R - o.rc * 0.62) * k, C[1] + d[1] * (o.H * 0.5 - o.rc * 0.45) * k, C[2] + d[2] * (o.R - o.rc * 0.62) * k], tint = vary(r, 0.24), sl = r() * 99;
    if (lod < 2) { const b0: V3 = [lx * (0.75 + 0.1 * y), o.h0 + (y + 0.3) * o.H * 0.16, lz * (0.75 + 0.1 * y)], m = mix(b0, c, 0.5); m[1] += rc * 0.22; if (lod === 0) s.tube([b0, m, c], [o.trunk * 0.42, o.trunk * 0.26, o.trunk * 0.1], 5, { rgb: o.bark, vPer: 0.8, shade: [0.62, 0.4], sway: [0.1, 0.4] }); else if (i % 2 === 0) s.tube([b0, c], [o.trunk * 0.4, o.trunk * 0.12], 3, { rgb: o.bark, vPer: 0.8, shade: [0.6, 0.4], sway: [0.1, 0.4] }); }
    const q2 = rng(Math.floor(sl * 1000) + 7);
    for (let j = 0; j < nc; j++) {
      const yy = -0.62 + 1.6 * ((j + 0.5) / nc), qq = Math.sqrt(Math.max(0, 1 - yy * yy)), aa = sl + j * 2.39996 + (q2() - 0.5) * 0.6; let e: V3 = [Math.cos(aa) * qq, yy, Math.sin(aa) * qq]; if (dot(e, d) < -0.45) e = unit(add(e, d, 1.1));
      const t = perp(e, q2), up = unit(add(add(mul(e, 0.62), t, 0.8), [0, 1, 0], 0.18)), face = unit(add(e, up, -dot(e, up))), sz = size * (0.82 + q2() * 0.4), ctr: V3 = [c[0] + e[0] * rc * 0.72, c[1] + e[1] * rc * 0.62, c[2] + e[2] * rc * 0.72];
      const nm = (p: V3): V3 => unit(add(add(add(mul(unit(add(p, c, -1)), 0.55), unit([(p[0] - C[0]) / o.R, (p[1] - C[1]) / (o.H * 0.5) + 0.22, (p[2] - C[2]) / o.R]), 0.62), face, 0.32), [0, 1, 0], 0.12));
      const sh = (p: V3) => { const e1 = Math.hypot((p[0] - C[0]) / o.R, (p[1] - C[1]) / (o.H * 0.5), (p[2] - C[2]) / o.R), e2 = Math.hypot(...add(p, c, -1)) / rc; return (0.34 + 0.66 * Math.min(1, Math.max(0, (e1 - 0.3) / 0.62))) * (0.70 + 0.30 * Math.min(1, e2)) * (0.86 + 0.16 * Math.max(-1, Math.min(1, (p[1] - C[1]) / (o.H * 0.5)))); };
      s.card(add(ctr, up, -sz * 0.52), up, face, sz, sz, o.leaf, { rows: lod === 0 ? 2 : 1, droop: lod === 0 ? 0.12 : 0.05, sway: [0.35, 1], rgb: [tint[0] * (1 + (q2() - 0.5) * 0.16), tint[1], tint[2]], shade: sh, normal: nm });
    }
  }
}

/** Кипарис: плотная свеча из веток туи. */
function cypress(s: Shape, h: number, R: number, lod: Lod, seed: number) {
  const r = rng(seed), n = [84, 34, 13][lod], size = [1.15, 1.7, 2.7][lod], y0 = 0.35, f = (t: number) => R * Math.sin(Math.PI * Math.min(0.12 + t * 0.9, 1)) ** 0.62 * (1 - t * 0.42);
  s.tube([[0, -0.2, 0], [0, 1.2, 0]], [0.2, 0.15], [6, 4, 3][lod], { rgb: [0.42, 0.33, 0.25], vPer: 0.6, shade: [0.9, 0.5] }); s.core([0, y0 + h * 0.48, 0], R * 0.62, h * 0.47, R * 0.62, [7, 5, 4][lod], [7, 4, 3][lod], LEAF.hedge, r, 0.62, [0.66, 0.75, 0.9]);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.39996 + r() * 0.4, q = f(t), d: V3 = [Math.cos(a), 0, Math.sin(a)], sz = size * (0.8 + r() * 0.35) * (1 - t * 0.35), up = unit([d[0] * 0.34, 1, d[2] * 0.34]), p: V3 = [d[0] * q * 0.72, y0 + t * (h - y0) - sz * 0.45, d[2] * q * 0.72], tw = (r() - 0.5) * 1.1, face = unit([Math.cos(a + tw), 0.15, Math.sin(a + tw)]); s.card(p, up, face, sz * 0.8, sz, LEAF.thuja, { rows: 1, sway: [0.1 + t * 0.4, 0.2 + t * 0.6], rgb: vary(r, 0.2), shade: (v) => 0.62 + 0.42 * Math.min(1, Math.hypot(v[0], v[2]) / R) * (0.75 + 0.25 * t), normal: (v) => unit(add(mul(unit([v[0], (t - 0.45) * 0.8, v[2]]), 1), face, 0.35)) }); }
}

/** Приморская зонтичная сосна: высокий ствол и плоская крона. */
function stone(s: Shape, h: number, R: number, lod: Lod, seed: number) {
  const r = rng(seed), la = r() * TAU, l = 0.5 + r() * 0.7, tx = Math.cos(la) * l, tz = Math.sin(la) * l, N = 11, nc = [13, 5, 2][lod], size = [1.25, 1.85, 2.9][lod], bark: V3 = [0.62, 0.36, 0.24];
  s.tube(lod === 2 ? [[0, -0.2, 0], [tx, h, tz]] : [[0, -0.2, 0], [0, 0.4, 0], [tx * 0.15, h * 0.4, tz * 0.1], [tx * 0.6, h * 0.75, tz * 0.6], [tx, h + 0.4, tz]], lod === 2 ? [0.26, 0.14] : [0.42, 0.29, 0.25, 0.2, 0.08], [8, 5, 3][lod], { rgb: bark, vPer: 0.35, shade: [1, 0.62], sway: [0, 0.15] });
  for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.4) / N) * R * 0.8, a = i * 2.39996 + r() * 0.5, rc = R * 0.36 * (0.85 + r() * 0.3), c: V3 = [tx + Math.cos(a) * q, h + 0.55 - (q / R) ** 2 * 0.75 + (r() - 0.5) * 0.35, tz + Math.sin(a) * q], tint = vary(r, 0.2);
    if (lod < 2) { const b0: V3 = [tx * 0.82, h * (0.82 + 0.06 * (i % 3)), tz * 0.82], m = mix(b0, c, 0.55); m[1] -= 0.1; s.tube(lod ? [b0, c] : [b0, m, c], lod ? [0.1, 0.03] : [0.11, 0.07, 0.03], lod ? 3 : 5, { rgb: bark, vPer: 0.6, shade: [0.7, 0.5], sway: [0.15, 0.4] }); }
    for (let j = 0; j < nc; j++) { const yy = -0.25 + 1.2 * ((j + 0.5) / nc), qq = Math.sqrt(Math.max(0, 1 - yy * yy)), aa = a + j * 2.39996, e: V3 = [Math.cos(aa) * qq, yy, Math.sin(aa) * qq], up = unit(add(mul(e, 0.8), [0, 1, 0], 0.45)), face = perp(up, r), sz = size * (0.8 + r() * 0.4), ctr = add(c, [e[0] * rc, e[1] * rc * 0.5, e[2] * rc]); s.card(add(ctr, up, -sz * 0.55), up, face, sz, sz * 0.9, LEAF.pine, { sway: [0.25, 0.7], rgb: tint, shade: (p) => 0.5 + 0.55 * Math.min(1, Math.max(0, (p[1] - (h - 0.7)) / 1.7)), normal: (p) => unit([(p[0] - c[0]) * 0.7 + (p[0] - tx) * 0.35, 0.55 + (p[1] - c[1]), (p[2] - c[2]) * 0.7 + (p[2] - tz) * 0.35]) }); } }
}

/** Ель: мутовки лап, нижние шире и ниже провисают. */
function fir(s: Shape, h: number, R: number, lod: Lod, seed: number) {
  const r = rng(seed), W = [19, 10, 5][lod], per = [7, 6, 4][lod], n = [7, 5, 4][lod];
  s.tube([[0, -0.2, 0], [0, h * 0.5, 0], [0, h * 0.97, 0]], [0.24, 0.14, 0.02], [6, 4, 3][lod], { rgb: [0.36, 0.27, 0.2], vPer: 0.4, shade: [0.8, 0.5], sway: [0, 0.4] });
  // тёмная середина, чтобы между лапами не просвечивало небо
  const q = s.p.length / 3; for (let i = 0; i <= 2; i++) for (let k = 0; k <= n; k++) { const a = (k / n) * TAU, t = i / 2, d: V3 = [Math.cos(a), 0.35, Math.sin(a)]; s.v([d[0] * R * 0.5 * (1 - t), h * (0.12 + 0.76 * t), d[2] * R * 0.5 * (1 - t)], unit(d), (k / n) * 2, t * 3, LEAF.hedge, 1, t * 0.35, [0.6, 0.8, 1], 0.42); } for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) { const a = q + i * (n + 1) + k, c = a + n + 1; s.ix.push(a, c, a + 1, a + 1, c, c + 1); }
  for (let i = 0; i < W; i++) { const t = i / W, y = h * (0.09 + 0.84 * t), L = (R * (1 - t) ** 0.8 + 0.32) * (0.86 + r() * 0.28) * [1, 1.06, 1.18][lod], a0 = r() * TAU, tint = vary(r, 0.18); for (let j = 0; j < per; j++) { const a = a0 + (j / per) * TAU + (r() - 0.5) * 0.4, d: V3 = [Math.cos(a), 0, Math.sin(a)], up = unit([d[0], 0.12 - 0.38 * (1 - t) + (r() - 0.5) * 0.2, d[2]]), face = unit([d[0] * 0.35 + (r() - 0.5) * 0.7, 1, d[2] * 0.35 + (r() - 0.5) * 0.7]); s.card([d[0] * 0.05, y, d[2] * 0.05], up, face, L * [0.95, 1.1, 1.5][lod], L, LEAF.fir, { rows: lod ? 1 : 2, droop: 0.14 * (1 - t), sway: [0.05 + t * 0.25, 0.25 + t * 0.5], rgb: tint, shade: (p) => 0.42 + 0.66 * Math.min(1, Math.hypot(p[0], p[2]) / Math.max(L, 0.1)), normal: (p) => unit([p[0] * 0.9, 0.5 * L + 0.2, p[2] * 0.9]) }); } }
  const y = h * 0.88; for (let j = 0; j < (lod === 2 ? 1 : 2); j++) s.card([0, y, 0], [0, 1, 0], j ? [1, 0, 0] : [0, 0, 1], h * 0.09, h * 0.12, LEAF.fir, { sway: [0.5, 0.7], normal: () => [0, 1, 0] });
}

interface Palm { h: number; r0: number; r1: number; n: number; L: number; W: number; skirt: number; bend: number; lift: number }
/** Пальма: изогнутый ствол и фонтан перистых листьев; снизу сухая «юбка». */
function palm(s: Shape, o: Palm, lod: Lod, seed: number) {
  const r = rng(seed), a0 = r() * TAU, bx = Math.cos(a0) * o.bend, bz = Math.sin(a0) * o.bend, K = [7, 4, 2][lod], pts: V3[] = [], rad: number[] = [];
  for (let i = 0; i <= K; i++) { const t = i / K; pts.push([bx * t * t, -0.2 + (o.h + 0.2) * t, bz * t * t]); rad.push(i ? o.r0 + (o.r1 - o.r0) * t : o.r0 * 1.35); }
  s.tube(pts, rad, [10, 6, 4][lod], { layer: BARK_PALM, rgb: [0.50, 0.38, 0.25], vPer: 0.42, uRep: Math.max(1, Math.round(o.r0 * 6)), shade: [1, 0.72], sway: [0, 0.3] });
  const T: V3 = [bx, o.h, bz]; if (lod < 2) s.core([T[0], T[1] - 0.05, T[2]], o.r1 * 1.5, 0.45, o.r1 * 1.5, [7, 5, 4][lod], 4, LEAF.palm, r, 0.5, [0.95, 0.7, 0.5]);
  const n = [o.n, Math.round(o.n * 0.6), Math.round(o.n * 0.32)][lod], seg = [6, 3, 2][lod], wide = [1, 1.3, 1.9][lod];
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, a = i * 2.39996 + r() * 0.35, up0 = 1.35 - f * (1.35 + o.lift), L = o.L * (0.86 + r() * 0.24) * (0.82 + 0.3 * Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.1))), d: V3 = [Math.cos(a), 0, Math.sin(a)], sd: V3 = [-d[2], 0, d[0]], dead = f > 1 - o.skirt ? 1 : 0, W = o.W * wide * (dead ? 0.7 : 1), tint: V3 = dead ? [1.75, 1.05, 0.7] : vary(r, 0.2), g = 0.95 + r() * 0.35, roll = (r() - 0.5) * 0.5;
    const at = (t: number): V3 => { const e = up0 - g * 1.15 * t * (dead ? 0.5 : 1); void e; const x = L * (Math.cos(up0) * t + 0.18 * t * t * Math.cos(up0)), y = L * (Math.sin(up0) * t - g * 0.62 * t * t); return [T[0] + d[0] * (o.r1 * 0.5 + x), T[1] + 0.12 + y, T[2] + d[2] * (o.r1 * 0.5 + x)]; };
    const b = s.p.length / 3, cols = lod === 2 ? 1 : 2;
    for (let k = 0; k <= seg; k++) { const t = k / seg, p = at(t), t1 = at(Math.min(1, t + 0.02)), t0 = at(Math.max(0, t - 0.02)), tan = unit(add(t1, t0, -1)), side = unit(add(sd, cross(tan, sd), roll)), nr = unit(cross(side, tan)), N = nr[1] < 0 ? mul(nr, -1) : nr, w = (W * 0.5) * Math.min(1, 0.55 + t * 2) * (t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3) ** 1.6 * 0.82);
      for (let j = 0; j <= cols; j++) { const x = (j / cols) * 2 - 1, q = add(add(p, side, x * w), N, -Math.abs(x) * w * (0.42 + 0.5 * t)), nn = unit(add(add(N, side, x * 0.5), d, 0.25)); s.v(q, nn, j / cols, t, LEAF.palm, 1, 0.25 + 0.75 * t * t, tint, (0.46 + 0.6 * Math.min(1, t * 1.7)) * (dead ? 0.8 : 1 - 0.16 * f)); } }
    for (let k = 0; k < seg; k++) for (let j = 0; j < cols; j++) { const a1 = b + k * (cols + 1) + j, c = a1 + cols + 1; s.ix.push(a1, a1 + 1, c, a1 + 1, c + 1, c); }
  }
}

/** Куст на земле: тёмная сердцевина и ветки наружу. */
function bush(s: Shape, leaf: number, R: number, H: number, n: number, size: number, lod: Lod, seed: number, coreTint: V3 = [0.8, 0.85, 0.9]) {
  const r = rng(seed), k = [n, Math.round(n * 0.42), Math.round(n * 0.2)][lod], sz0 = size * [1, 1.45, 2][lod]; if (lod < 2) s.core([0, H * 0.42, 0], R * 0.62, H * 0.5, R * 0.62, [7, 5, 4][lod], [5, 3, 3][lod], LEAF.hedge, r, 0.95, coreTint);
  for (let i = 0; i < k; i++) { const y = -0.3 + 1.28 * ((i + 0.5) / k), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + r() * 0.5, e: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], up = unit(add(add(mul(e, 0.8), perp(e, r), 0.4), [0, 1, 0], 0.35)), face = unit(add(e, up, -dot(e, up))), sz = sz0 * (0.8 + r() * 0.45), c: V3 = [e[0] * R * 0.72, H * 0.3 + e[1] * H * 0.5, e[2] * R * 0.72]; s.card(add(c, up, -sz * 0.5), up, unit(add(face, perp(up, r), 0.5)), sz, sz, leaf, { rows: lod ? 1 : 2, droop: lod ? 0 : 0.1, sway: [0.06, 0.32], rgb: vary(r, 0.22), shade: (p) => 0.42 + 0.62 * Math.min(1, Math.max(0, p[1] / H)) * (0.6 + 0.4 * Math.min(1, Math.hypot(p[0], p[2]) / R)), normal: (p) => unit([p[0] / R, (p[1] - H * 0.25) / H + 0.25, p[2] / R]) }); }
}

/** Отрезок живой изгороди 1,6 м вдоль x. */
function hedge(s: Shape, lod: Lod, seed: number) {
  const r = rng(seed), w = 1.66, d = 0.62, h = 1, b = s.p.length / 3, P: [number, number][] = [[-d / 2, 0], [-d / 2 - 0.03, h * 0.75], [-d / 2 + 0.1, h], [d / 2 - 0.1, h], [d / 2 + 0.03, h * 0.75], [d / 2, 0]]; let v = 0;
  P.forEach(([z, y], i) => { if (i) v += Math.hypot(z - P[i - 1][0], y - P[i - 1][1]); const n = unit([0, i === 2 || i === 3 ? 0.9 : 0.12, i < 3 ? -0.8 : 0.8]); for (const x of [-1, 1]) s.v([(x * w) / 2, y, z], n, (x * w) / 2 / 1.1 + 0.5, v / 1.1, LEAF.hedge, 1, 0.05 + y * 0.08, WHITE, 0.62 + 0.62 * Math.min(1, y / h)); });
  for (let i = 0; i < P.length - 1; i++) { const a = b + i * 2; s.ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  for (const x of [-1, 1]) { const q = s.p.length / 3; for (const [z, y] of P) s.v([(x * w) / 2, y, z], [x, 0.1, 0], z / 1.1, y / 1.1, LEAF.hedge, 1, 0.05 + y * 0.08, WHITE, 0.62 + 0.62 * Math.min(1, y / h)); for (let i = 1; i < P.length - 1; i++) s.ix.push(q, q + i, q + i + 1); }
  if (lod === 2) return; const n = lod ? 7 : 22;
  for (let i = 0; i < n; i++) { const t = r(), side = r() < 0.5 ? -1 : 1, top = r() < 0.62, x = (r() - 0.5) * w * 0.94, sz = (lod ? 0.52 : 0.4) * (0.8 + r() * 0.5), p: V3 = top ? [x, h - 0.12, (r() - 0.5) * d * 0.8] : [x, 0.15 + t * 0.75, side * d * 0.42], up = unit(top ? [(r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9] : [(r() - 0.5) * 0.7, 0.8, side * 0.8]); s.card(add(p, up, -sz * 0.35), up, perp(up, r), sz, sz, LEAF.box, { sway: [0.05, 0.2], rgb: vary(r, 0.2), shade: (q) => 0.66 + 0.5 * Math.min(1, q[1]), normal: () => unit(top ? [0, 1, side * 0.2] : [0, 0.4, side]) }); }
}

/** Метр клумбы: пучки цветов одного цвета (клетка 0–3) и зелень между ними. */
function bed(s: Shape, cell: number, lod: Lod, seed: number) {
  const r = rng(seed), n = [17, 8, 4][lod], sz = [0.42, 0.55, 0.8][lod];
  for (let i = 0; i < n; i++) { const g = Math.ceil(Math.sqrt(n)), x = ((i % g) + 0.5 + (r() - 0.5) * 0.7) / g - 0.5, z = (Math.floor(i / g) + 0.5 + (r() - 0.5) * 0.7) / g - 0.5, a = r() * TAU, k = r() < 0.2 ? Math.floor(r() * 4) : cell, u = (k % 2) * 0.5, v = k < 2 ? 0.5 : 0, w = sz * (0.8 + r() * 0.4); s.card([x, -0.02, z], unit([(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3]), [Math.cos(a), 0, Math.sin(a)], w, w, LEAF.flower, { sway: [0, 0.35], shade: (p) => 0.55 + 0.75 * Math.min(1, p[1] / 0.3), normal: () => [0, 1, 0], uv: [u + 0.004, v + 0.004, u + 0.496, v + 0.496], rgb: vary(r, 0.12) }); }
}

type Grow = (s: Shape, lod: Lod) => void;
interface Def { grow: Grow; /** радиус и высота для отсечения и дальней тени */ R: number; H: number; shade?: [number, number, number, number, number]; /** множитель дальности подробных уровней */ far?: number }
const b = (o: Broad, seed: number): Def => ({ grow: (s, l) => broad(s, o, l, seed), R: o.R + 0.8, H: o.h0 + o.H + 0.6, shade: [0, o.h0 + o.H * 0.5, 0, o.R * 0.86, o.H * 0.43] });
const LINDEN: Broad = { leaf: LEAF.linden, h0: 2.75, R: 2.75, H: 5.2, n: 12, rc: 1.32, trunk: 0.17, bark: [0.50, 0.38, 0.26], size: 1.42 }, PLANE: Broad = { leaf: LEAF.plane, h0: 3.1, R: 3.5, H: 5.9, n: 13, rc: 1.55, trunk: 0.22, bark: [0.64, 0.54, 0.37], size: 1.65, low: -0.3, lean: 0.5 }, OAK: Broad = { leaf: LEAF.oak, h0: 2.5, R: 3.3, H: 5.0, n: 13, rc: 1.5, trunk: 0.27, bark: [0.44, 0.33, 0.23], size: 1.5, low: -0.28, lean: 0.55 };
const OLIVE: Broad = { leaf: LEAF.olive, h0: 1.35, R: 1.95, H: 3.0, n: 9, rc: 1.05, trunk: 0.15, bark: [0.50, 0.46, 0.38], size: 1.15, low: -0.35, lean: 0.45, dense: 1.1 };
const DATE: Palm = { h: 5.4, r0: 0.33, r1: 0.29, n: 46, L: 3.7, W: 1.5, skirt: 0.12, bend: 0.25, lift: 0.55 }, TALL: Palm = { h: 9.2, r0: 0.21, r1: 0.15, n: 34, L: 2.7, W: 1.15, skirt: 0.22, bend: 0.9, lift: 0.8 };
const pl = (o: Palm, seed: number): Def => ({ grow: (s, l) => palm(s, o, l, seed), R: o.L + 1, H: o.h + 2.2, shade: [0, o.h + 0.2, 0, o.L * 0.62, 0.8], far: 1.15 });

/** Виды растений и их варианты: одинаковых деревьев рядом почти не бывает. */
const DEFS = {
  linden: [b(LINDEN, 11), b({ ...LINDEN, R: 2.5, H: 5.9, n: 13 }, 23), b({ ...LINDEN, R: 3.0, H: 4.7 }, 37)],
  plane: [b(PLANE, 5), b({ ...PLANE, R: 3.2, H: 6.6, n: 14 }, 18)],
  oak: [b(OAK, 3), b({ ...OAK, R: 3.0, H: 5.5 }, 44)],
  olive: [b(OLIVE, 8), b({ ...OLIVE, R: 1.7, H: 3.3 }, 29)],
  cypress: [8.2, 9.6].map((h, i): Def => ({ grow: (s, l) => cypress(s, h, 1.02 + i * 0.1, l, 60 + i), R: 1.8, H: h + 0.8, shade: [0, h * 0.5 + 0.3, 0, 0.9, h * 0.47] })),
  stone: [6.4, 7.6].map((h, i): Def => ({ grow: (s, l) => stone(s, h, 3.2 + i * 0.4, l, 70 + i), R: 4.6, H: h + 2, shade: [0, h + 0.5, 0, 2.9 + i * 0.3, 0.9] })),
  fir: [9, 11.5].map((h, i): Def => ({ grow: (s, l) => fir(s, h, 2.3 + i * 0.35, l, 80 + i), R: 3.2, H: h + 0.6, shade: [0, h * 0.42, 0, 1.6 + i * 0.3, h * 0.42], far: 0.8 })),
  date: [pl(DATE, 91), pl({ ...DATE, h: 6.6, n: 43, bend: 0.5 }, 95)],
  tall: [pl(TALL, 97), pl({ ...TALL, h: 7.8, bend: 1.3 }, 99)],
  box: [0, 1].map((i): Def => ({ grow: (s, l) => bush(s, LEAF.box, 0.78, 0.98 + i * 0.12, 44, 0.62, l, 110 + i), R: 1.2, H: 1.4, far: 0.62 })),
  laurel: [0, 1].map((i): Def => ({ grow: (s, l) => bush(s, LEAF.laurel, 0.95, 1.45 + i * 0.2, 42, 0.86, l, 120 + i), R: 1.5, H: 2, far: 0.7 })),
  bougain: [0, 1].map((i): Def => ({ grow: (s, l) => bush(s, LEAF.bougain, 0.98, 1.35 + i * 0.25, 40, 0.85, l, 130 + i, [0.8, 0.85, 0.8]), R: 1.5, H: 2, far: 0.75 })),
  hedge: [0, 1].map((i): Def => ({ grow: (s, l) => hedge(s, l, 140 + i), R: 1.1, H: 1.2, far: 0.55 })),
  bed0: [{ grow: (s, l) => bed(s, 0, l, 150), R: 0.9, H: 0.5, far: 0.55 }], bed1: [{ grow: (s, l) => bed(s, 1, l, 151), R: 0.9, H: 0.5, far: 0.55 }], bed2: [{ grow: (s, l) => bed(s, 2, l, 152), R: 0.9, H: 0.5, far: 0.55 }], bed3: [{ grow: (s, l) => bed(s, 3, l, 153), R: 0.9, H: 0.5, far: 0.55 }],
} satisfies Record<string, Def[]>;
export type Plant = keyof typeof DEFS;

interface Kind { def: Def; at: number[]; n: number; M: Float32Array; C: Float32Array; mesh: THREE.InstancedMesh[]; cnt: [number, number, number] }
const CELL = 48;
interface Cell { x: number; z: number; y0: number; y1: number; r: number; k: number[]; i: number[] }
export interface FloraView { near: number; mid: number; far: number; shadowR: number; fx: number; fz: number }

export class Flora {
  private kinds: Kind[] = []; private index = new Map<Plant, number[]>(); private cells: Cell[] = []; private lp = new THREE.Vector3(1e9, 0, 0); private ld = new THREE.Vector3(); private dir = new THREE.Vector3(); private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private last = '';
  constructor() { for (const k of Object.keys(DEFS) as Plant[]) this.index.set(k, (DEFS[k] as Def[]).map((def) => { this.kinds.push({ def, at: [], n: 0, M: null!, C: null!, mesh: [], cnt: [0, 0, 0] }); return this.kinds.length - 1; })); }
  /** Сажает растение. Вариант вида выбирается по месту, случайные числа города не тратятся. */
  add(p: Plant, x: number, y: number, z: number, yaw: number, size = 1, tint: V3 = WHITE, tall = 1) { const v = this.index.get(p)!, k = this.kinds[v[Math.abs(Math.floor(x * 7.3 + z * 3.1)) % v.length]]; k.at.push(x, y, z, yaw, size, size * tall, ...tint); k.n++; }
  get count() { return this.kinds.reduce((a, k) => a + k.n, 0); }

  /** Простые тела для дальней карты теней: по одной сетке на чанк. */
  shades(ch: number, half: number): Map<number, THREE.BufferGeometry> {
    const nc = Math.round((half * 2) / ch), out = new Map<number, { p: number[]; i: number[] }>(), U = 6, W = 4;
    for (const k of this.kinds) { const sh = k.def.shade; if (!sh) continue; for (let q = 0; q < k.n; q++) { const [x, y, z, , s, sy] = k.at.slice(q * 9, q * 9 + 6), id = Math.min(nc - 1, Math.max(0, Math.floor((z + half) / ch))) * nc + Math.min(nc - 1, Math.max(0, Math.floor((x + half) / ch))); let o = out.get(id); if (!o) out.set(id, (o = { p: [], i: [] })); const v0 = o.p.length / 3; for (let i = 0; i <= W; i++) for (let j = 0; j < U; j++) { const e = (i / W) * Math.PI, a = (j / U) * TAU, m = Math.sin(e); o.p.push(x + (sh[0] + Math.cos(a) * m * sh[3]) * s, y + (sh[1] - Math.cos(e) * sh[4]) * sy, z + (sh[2] + Math.sin(a) * m * sh[3]) * s); } for (let i = 0; i < W; i++) for (let j = 0; j < U; j++) { const a = v0 + i * U + j, c = v0 + i * U + ((j + 1) % U); o.i.push(a, a + U, c, c, a + U, c + U); } } }
    const g = new Map<number, THREE.BufferGeometry>(); for (const [id, o] of out) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); b.setIndex(o.i); g.set(id, b); } return g;
  }

  finish(mat: THREE.Material, depth: THREE.Material | null, root: THREE.Object3D) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), cells = new Map<number, Cell>(); let tris = 0;
    this.kinds.forEach((k, ki) => {
      if (!k.n) return; k.M = new Float32Array(k.n * 16); k.C = new Float32Array(k.n * 3);
      for (let i = 0; i < k.n; i++) { const [x, y, z, yaw, sc, sy, r, g, bl] = k.at.slice(i * 9, i * 9 + 9); m.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), s.set(sc, sy, sc)).toArray(k.M, i * 16); k.C.set([r, g, bl], i * 3); const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), id = (cx + 500) * 1000 + cz; let c = cells.get(id); if (!c) cells.set(id, (c = { x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, y0: y, y1: y, r: 0, k: [], i: [] })); c.k.push(ki); c.i.push(i); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y + k.def.H * sy); }
      for (const lod of [0, 1, 2] as Lod[]) { const sh = new Shape(); k.def.grow(sh, lod); tris += sh.ix.length / 3; const g = sh.build(), im = new THREE.InstancedMesh(g, mat, k.n); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k.n * 3), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.castShadow = lod < 2; im.receiveShadow = true; im.matrixAutoUpdate = false; if (depth) im.customDepthMaterial = depth; k.mesh.push(im); root.add(im); }
      k.at = [];
    });
    for (const c of cells.values()) { c.r = Math.hypot(CELL * 0.71 + 4, (c.y1 - c.y0) / 2); this.cells.push(c); } return tris;
  }

  /** Раскладывает экземпляры по уровням. Вызывается каждый кадр, но пересчитывает, только когда камера сдвинулась или повернулась. */
  update(cam: THREE.PerspectiveCamera, o: FloraView, force = false) {
    const p = cam.position; cam.getWorldDirection(this.dir); const key = o.near + '|' + o.far + '|' + cam.fov.toFixed(0) + '|' + cam.aspect.toFixed(2); if (!force && key === this.last && p.distanceToSquared(this.lp) < 0.7 && this.dir.dot(this.ld) > 0.9988) return;
    this.last = key; this.lp.copy(p); this.ld.copy(this.dir); this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const pl = this.fr.planes, K = this.kinds; for (const k of K) k.cnt[0] = k.cnt[1] = k.cnt[2] = 0;
    for (const c of this.cells) {
      const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d - c.r > o.far) continue; const cy = (c.y0 + c.y1) / 2, keep = Math.hypot(c.x - o.fx, c.z - o.fz) - c.r < o.shadowR; let seen = true; const mg = c.r + 2.5 + d * 0.055; for (let q = 0; q < 6 && seen; q++) { const n = pl[q].normal; if (n.x * c.x + n.y * cy + n.z * c.z + pl[q].constant < -mg) seen = false; } if (!seen && !keep) continue;
      for (let e = 0; e < c.k.length; e++) {
        const k = K[c.k[e]], i = c.i[e], M = k.M, a = i * 16, x = M[a + 12], y = M[a + 13], z = M[a + 14], ex = x - p.x, ey = y + k.def.H * 0.5 - p.y, ez = z - p.z, dd = Math.sqrt(ex * ex + ey * ey + ez * ez); if (dd > o.far) continue; const R = Math.max(k.def.R, k.def.H * 0.6) * 1.3; let vis = true; for (let q = 0; q < 6 && vis; q++) { const n = pl[q].normal; if (n.x * x + n.y * (y + k.def.H * 0.5) + n.z * z + pl[q].constant < -(R + 1 + dd * 0.055)) vis = false; }
        if (!vis && Math.hypot(x - o.fx, z - o.fz) > o.shadowR + 6) continue; const f = k.def.far ?? 1, lod = dd < o.near * f ? 0 : dd < o.mid * f ? 1 : 2; if (lod === 2 && f < 0.7 && dd > o.far * 0.3) continue;
        const im = k.mesh[lod], t = k.cnt[lod]++, D = im.instanceMatrix.array as Float32Array, b16 = t * 16; for (let q = 0; q < 16; q++) D[b16 + q] = M[a + q]; const Cd = im.instanceColor!.array as Float32Array; Cd[t * 3] = k.C[i * 3]; Cd[t * 3 + 1] = k.C[i * 3 + 1]; Cd[t * 3 + 2] = k.C[i * 3 + 2];
      }
    }
    for (const k of K) k.mesh.forEach((im, l) => { const n = k.cnt[l]; im.count = n; im.visible = n > 0; if (!n) return; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true; im.instanceColor!.clearUpdateRanges(); im.instanceColor!.addUpdateRange(0, n * 3); im.instanceColor!.needsUpdate = true; });
  }
}
