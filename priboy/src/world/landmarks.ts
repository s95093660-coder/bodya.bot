// Узнаваемые места города. Каждая функция возвращает точки, нужные геймплею.
import { shopSeed } from './surfaces';
import { TAU, lerp, noise2, pick, rand, randInt, smooth } from '../core/math';
import { SIGN } from './atlas';
import { MeshBuilder, type P3 } from './builder';
import { KIND } from './materials';
import { dress } from './decor';
import { Frame, Kit } from './kit';
import { SURF } from './ground';
import { LIGHTHOUSE, PIER, QUAY, WHEEL } from './layout';

const M = KIND.matte, G = KIND.gloss;

function columns(k: Kit, b: MeshBuilder, F: Frame, x0: number, x1: number, n: number, z: number, y: number, h: number, r = 0.55) {
  for (let i = 0; i < n; i++) {
    const lx = lerp(x0, x1, n === 1 ? 0.5 : i / (n - 1)), [wx, wz] = F.p(lx, z);
    b.set({ layer: 'plaster', kind: M, color: '#fffaf0' });
    k.lbox(b, F, lx, y, z, r * 2.6, 0.4, r * 2.6); b.cyl(wx, y + 0.4, wz, r, r * 0.86, h - 0.9, 10, { cap: false, s0: 0.86, s1: 1 }); k.lbox(b, F, lx, y + h - 0.5, z, r * 2.7, 0.5, r * 2.7);
    k.col.post(wx, wz, r + 0.1, y + h);
  }
}
function pediment(k: Kit, b: MeshBuilder, F: Frame, w: number, z0: number, z1: number, y: number, h: number, color: string, roof: string) {
  b.set({ layer: 'plaster', kind: M, color }); k.lbox(b, F, 0, y, (z0 + z1) / 2, w, 1.1, z1 - z0, { bottom: true });
  const y1 = y + 1.1; b.triangle(F.v(-w / 2, y1, z1), F.v(w / 2, y1, z1), F.v(0, y1 + h, z1), [0, 0], [4, 0], [2, 1]);
  b.set({ layer: 'roofMetal', kind: G, color: roof }); const e = 0.5;
  b.quad(F.v(w / 2 + e, y1 - 0.1, z1 + e), F.v(w / 2 + e, y1 - 0.1, z0), F.v(0, y1 + h + 0.15, z0), F.v(0, y1 + h + 0.15, z1 + e), 0, 0, 3, 2); b.quad(F.v(-w / 2 - e, y1 - 0.1, z0), F.v(-w / 2 - e, y1 - 0.1, z1 + e), F.v(0, y1 + h + 0.15, z1 + e), F.v(0, y1 + h + 0.15, z0), 0, 0, 3, 2);
  b.set({ layer: 'clock', kind: KIND.sign, color: '#ffffff' }); const s = h * 0.34; b.quad(F.v(-s, y1 + h * 0.12, z1 + 0.06), F.v(s, y1 + h * 0.12, z1 + 0.06), F.v(s, y1 + h * 0.12 + s * 2, z1 + 0.06), F.v(-s, y1 + h * 0.12 + s * 2, z1 + 0.06));
}
function flag(b: MeshBuilder, F: Frame, lx: number, y: number, lz: number, h: number) {
  b.set({ layer: 'white', kind: G, color: '#dfe5e4' }); b.beam(F.v(lx, y, lz), F.v(lx, y + h, lz), 0.12);
  // городской флаг: море, пена, песок
  const cs = ['#ffc44d', '#ffffff', '#157a8c'];
  for (let i = 0; i < 3; i++) for (let q = 0; q < 4; q++) { b.set({ layer: 'white', kind: KIND.leaf, color: cs[i], sway: 0.25 + q * 0.25 }); const y0 = y + h - 2 + i * 0.62, x0 = lx + 0.06 + q * 0.75, x1 = x0 + 0.75; b.quad(F.v(x0, y0, lz), F.v(x1, y0, lz), F.v(x1, y0 + 0.62, lz), F.v(x0, y0 + 0.62, lz)); b.quad(F.v(x1, y0, lz), F.v(x0, y0, lz), F.v(x0, y0 + 0.62, lz), F.v(x1, y0 + 0.62, lz)); }
}
/** Стены с окнами по периметру прямоугольника. */
function walls(k: Kit, b: MeshBuilder, F: Frame, cx: number, cz: number, w: number, d: number, y0: number, y1: number, layer: any, bw: number, floors: number, color: string, seed: number, s0 = 1, s1 = s0) {
  b.set({ layer, kind: KIND.facade, color, seed }); const a = cx - w / 2, c = cx + w / 2, e = cz - d / 2, f = cz + d / 2, nx = Math.max(1, Math.round(w / bw)), nz = Math.max(1, Math.round(d / bw));
  k.lwall(b, F, a, f, c, f, y0, y1, nx, floors, s0, s1); k.lwall(b, F, c, f, c, e, y0, y1, nz, floors, s0, s1); k.lwall(b, F, c, e, a, e, y0, y1, nx, floors, s0, s1); k.lwall(b, F, a, e, a, f, y0, y1, nz, floors, s0, s1);
}

export function station(k: Kit) {
  const F = new Frame(0, -204, 0), b = k.ch.base(0, -204), n = k.ch.near(0, -204), y = k.h(0, -204) + 0.35, cream = '#f7ead0', roof = '#3f7f7c';
  k.pad(F, 0, 19, 104, 22, 'plaza', SURF.walk, { lift: 0.12 });
  b.set({ layer: 'concrete', kind: M, color: '#b7ae9d' }); k.lbox(b, F, 0, y - 1.4, 0, 92, 1.4, 17, { s0: 0.7 });
  // крылья
  for (const s of [-1, 1]) {
    walls(k, b, F, s * 30, 0, 32, 14, y, y + 4.3, 'stalinBase', 3.6, 1, cream, 20, 0.75, 1); walls(k, b, F, s * 30, 0, 32, 14, y + 4.3, y + 8.6, 'stalin2', 3.6, 1, cream, 40);
    b.set({ layer: 'stalinCornice', kind: M, color: cream }); for (const [a, c, d, e] of [[s * 30 - 16, 7, s * 30 + 16, 7], [s * 30 + 16, 7, s * 30 + 16, -7], [s * 30 + 16, -7, s * 30 - 16, -7], [s * 30 - 16, -7, s * 30 - 16, 7]]) k.lwall(b, F, a, c, d, e, y + 8.6, y + 9.8, 5, 1);
    b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); k.lbox(b, F, s * 30, y + 4.15, 0, 32.4, 0.3, 14.4, { bottom: true }); k.lbox(b, F, s * 30, y + 9.8, 0, 33, 0.35, 15, { bottom: true });
    b.set({ layer: 'roofMetal', kind: G, color: roof }); b.quad(F.v(s * 30 - 16.6, y + 10.1, 7.6), F.v(s * 30 + 16.6, y + 10.1, 7.6), F.v(s * 30 + 16.6, y + 12.6, 0), F.v(s * 30 - 16.6, y + 12.6, 0), 0, 0, 10, 2); b.quad(F.v(s * 30 + 16.6, y + 10.1, -7.6), F.v(s * 30 - 16.6, y + 10.1, -7.6), F.v(s * 30 - 16.6, y + 12.6, 0), F.v(s * 30 + 16.6, y + 12.6, 0), 0, 0, 10, 2);
    b.set({ layer: 'plaster', kind: M, color: cream }); b.triangle(F.v(s * 46.6, y + 10.1, s * 7.6), F.v(s * 46.6, y + 10.1, -s * 7.6), F.v(s * 46.6, y + 12.6, 0), [0, 0], [4, 0], [2, 1]);
  }
  // центральный зал
  walls(k, b, F, 0, 0, 28, 17, y, y + 14, 'plaster', 4, 3, cream, 1, 0.8, 1);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 9 });
  for (const sg of [1, -1]) { // большое арочное окно
    const z = sg * 8.56, seg = 12, R = 6.6, cy = y + 6.2; k.lwall(b, F, -R * sg, z, R * sg, z, y + 0.2, cy, 4, 2);
    for (let i = 0; i < seg; i++) { const a0 = (i / seg) * Math.PI, a1 = ((i + 1) / seg) * Math.PI, p = (a: number): P3 => F.v(Math.cos(a) * R, cy + Math.sin(a) * R, z), u = (a: number): [number, number] => [2 + Math.cos(a) * 2, 2 + Math.sin(a) * 2]; if (sg > 0) b.triangle(F.v(0, cy, z), p(a0), p(a1), [2, 2], u(a0), u(a1)); else b.triangle(F.v(0, cy, z), p(a1), p(a0), [2, 2], u(a1), u(a0)); }
  }
  b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI, a1 = ((i + 1) / 12) * Math.PI, R = 6.85; b.beam(F.v(Math.cos(a0) * R, y + 6.2 + Math.sin(a0) * R, 8.7), F.v(Math.cos(a1) * R, y + 6.2 + Math.sin(a1) * R, 8.7), 0.5); }
  columns(k, b, F, -11.5, -8.2, 2, 10.6, y, 11.4, 0.62); columns(k, b, F, 8.2, 11.5, 2, 10.6, y, 11.4, 0.62);
  pediment(k, b, F, 29, -9, 11.8, y + 13.6, 4.6, cream, roof);
  b.set({ layer: 'plaster', kind: M, color: cream }); k.lbox(b, F, 0, y + 11.4, 10.6, 26.5, 2.4, 2.2, { bottom: true });
  k.sign(b, F, 0, y + 11.55, 11.75, 8.4, SIGN['ВОКЗАЛ'], false);
  // часовая башня
  const tx = 18.4; b.set({ layer: 'stalinBase', kind: KIND.facade, color: cream, seed: 60 }); k.lbox(b, F, tx, y, 2, 7, 6, 7, { uv: 3.5, top: false, s0: 0.75, s1: 1 }); b.set({ layer: 'plaster', kind: M, color: cream }); k.lbox(b, F, tx, y + 6, 2, 6.4, 13, 6.4, { uv: 4, top: false });
  b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); k.lbox(b, F, tx, y + 19, 2, 7.4, 0.5, 7.4, { bottom: true }); b.set({ layer: 'plaster', kind: M, color: cream }); k.lbox(b, F, tx, y + 19.5, 2, 5.8, 5, 5.8, { uv: 4, top: false });
  for (let q = 0; q < 4; q++) { const [px, pz] = F.p(tx, 2), T = new Frame(px, pz, (q * Math.PI) / 2); b.set({ layer: 'clock', kind: KIND.sign, color: '#ffffff' }); b.quad(T.v(-2.1, y + 19.9, 2.95), T.v(2.1, y + 19.9, 2.95), T.v(2.1, y + 24.1, 2.95), T.v(-2.1, y + 24.1, 2.95)); }
  const [cx, cz] = F.p(tx, 2); b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); k.lbox(b, F, tx, y + 24.5, 2, 6.8, 0.5, 6.8, { bottom: true }); b.set({ layer: 'roofMetal', kind: G, color: roof }); b.cyl(cx, y + 25, cz, 4.3, 0.5, 5.4, 4, { uv: [5, 1] }); b.cyl(cx, y + 30.3, cz, 0.45, 0.04, 5, 6); b.set({ layer: 'white', kind: G, color: '#ffcf6a' }); b.blob(cx, y + 35.4, cz, 0.42, 0.42, 0.42, 6, 4, { s0: 1, s1: 1.1 });
  // ступени
  b.set({ layer: 'concrete', kind: M, color: '#d2c9b8' }); for (let i = 0; i < 3; i++) k.lbox(b, F, 0, y - 0.5, 12.4 + i * 0.5, 27 - i, 0.5 - i * 0.16, 0.6);
  k.solid(F, 0, 0, 92, 17, y - 3, y + 14); k.footprint(F, 92, 17);
  flag(n, F, -20, y, 14, 9);
  for (const s of [-1, 1]) { k.flowers(F, s * 26, 17, 12, 3); k.flowers(F, s * 42, 17, 9, 3); for (const q of [18, 34]) { const [bx, bz] = F.p(s * q, 19.6); k.bench(bx, bz, 0); } }
  for (const s of [-1, 1]) for (const q of [14, 33, 49]) { const [lx, lz] = F.p(s * q, 24); k.lamp(lx, lz, 0, 'park'); }
  // железная дорога
  railway(k, y);
  return { door: F.p(0, 13.6), spawn: F.p(-3, 16) };
}

function railway(k: Kit, y: number) {
  const cross = [[-452, -418], [-303, -268], [270, 303], [428, 460]];
  for (const z of [-229, -236]) {
    for (let x = -624; x < 624; x += 12) {
      const mid = x + 6, inCross = cross.some((c) => mid > c[0] + 6 && mid < c[1] - 6), b = k.ch.base(mid, z), F = new Frame(mid, z, 0);
      if (!inCross) k.pad(F, 0, 0, 12, 4.6, 'gravel', SURF.rail, { lift: 0.1, color: '#a39a8d' });
      const y0 = k.h(x, z), y1 = k.h(x + 12, z), n = k.ch.near(mid, z);
      if (!inCross) { n.set({ layer: 'wood', kind: M, color: '#6f5a48' }); for (let q = 0; q < 10; q++) k.lbox(n, F, -5.4 + q * 1.2, lerp(y0, y1, q / 10) + 0.02, 0, 0.26, 0.12, 2.6); }
      b.set({ layer: 'white', kind: G, color: '#9a8f86' }); for (const s of [-0.76, 0.76]) b.beam([x, y0 + (inCross ? 0.02 : 0.2), z + s], [x + 12, y1 + (inCross ? 0.02 : 0.2), z + s], 0.09, 0.14);
    }
  }
  for (const s of [-1, 1]) tunnel(k, new Frame(s * 612, -232.5, (-s * Math.PI) / 2), k.h(s * 606, -232.5), 13, 4, 15);
  // платформа и навес
  const F = new Frame(0, -221, 0), b = k.ch.base(0, -221), py = y;
  b.set({ layer: 'concrete', kind: M, color: '#c9c2b4' }); k.lbox(b, F, 0, py - 1.6, 0, 150, 1.7, 9, { uv: 6, s0: 0.7 }); k.g.quad(F.v(-75, py + 0.1, 4.5), F.v(75, py + 0.1, 4.5), F.v(75, py + 0.1, -4.5), F.v(-75, py + 0.1, -4.5), SURF.concrete);
  b.set({ layer: 'hatch', kind: M, color: '#ffffff' }); b.quad(F.v(-75, py + 0.115, -3.7), F.v(75, py + 0.115, -3.7), F.v(75, py + 0.115, -4.2), F.v(-75, py + 0.115, -4.2), 0, 0, 150, 0.5);
  for (const s of [-1, 1]) { b.set({ layer: 'roofMetal', kind: G, color: '#3f7f7c' }); const c = s * 44; b.quad(F.v(c - 24, py + 4.4, 3.2), F.v(c + 24, py + 4.4, 3.2), F.v(c + 24, py + 5.2, -3), F.v(c - 24, py + 5.2, -3), 0, 0, 16, 2); b.quad(F.v(c + 24, py + 4.36, 3.2), F.v(c - 24, py + 4.36, 3.2), F.v(c - 24, py + 5.16, -3), F.v(c + 24, py + 5.16, -3), 0, 0, 16, 2, 0.5); for (let i = 0; i < 7; i++) { b.set({ layer: 'white', kind: G, color: '#e9efec' }); const lx = c - 22 + i * 7.3; b.beam(F.v(lx, py, 0), F.v(lx, py + 4.7, 0), 0.24); } }
  // состав: локомотив и вагоны
  const ty = k.h(-40, -229) + 0.35;
  const car = (cx: number, L: number, loco: boolean) => {
    const T = new Frame(cx, -229, 0), q = k.ch.base(cx, -229);
    q.set({ layer: 'white', kind: M, color: '#23282b' }); k.lbox(q, T, 0, ty + 0.2, 0, L - 1, 0.7, 2.4); for (const s of [-1, 1]) for (const e of [-1.1, 1.1]) for (const sz of [-0.8, 0.8]) { const [wx, wz] = T.p(s * (L / 2 - 3.4) + e, sz); q.blob(wx, ty + 0.35, wz, 0.45, 0.45, 0.12, 8, 4, { s0: 0.5, s1: 0.8 }); }
    q.set({ layer: 'white', kind: G, color: '#1f8f8a' }); k.lbox(q, T, 0, ty + 0.9, 0, L, 1.15, 2.9, { bottom: true }); q.set({ layer: 'white', kind: G, color: '#f4f1e8' }); k.lbox(q, T, 0, ty + 2.05, 0, L, 1.35, 2.9); q.set({ layer: 'white', kind: G, color: '#ff5a3c' }); k.lbox(q, T, 0, ty + 1.98, 0, L + 0.02, 0.14, 2.94);
    q.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 5 }); const m = Math.round(L / 2.2); for (const sg of [1, -1]) k.lwall(q, T, (-L / 2 + 1) * sg, 1.47 * sg, (L / 2 - 1) * sg, 1.47 * sg, ty + 2.25, ty + 3.15, m, 0.5); if (loco) for (const s of [-1, 1]) k.lwall(q, T, (L / 2 + 0.02) * s, 1.2 * s, (L / 2 + 0.02) * s, -1.2 * s, ty + 2.2, ty + 3.2, 1, 0.5);
    q.set({ layer: 'white', kind: M, color: '#8f989a' }); k.lbox(q, T, 0, ty + 3.4, 0, L - 0.4, 0.4, 2.5);
    k.solid(T, 0, 0, L, 2.9, ty - 1, ty + 3.8);
  };
  car(-52, 17, true); for (let i = 0; i < 4; i++) car(-32 + i * 21.4, 20.6, false);
}

export function cityHall(k: Kit, F: Frame) {
  const b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), { lo, hi } = k.span(F, 62, 22), y = hi + 1.1, cream = '#fbf0da', roof = '#3f7f7c';
  b.set({ layer: 'concrete', kind: M, color: '#bfb6a5' }); k.lbox(b, F, 0, lo - 0.6, 0, 64, y - lo + 0.6, 24, { s0: 0.65 });
  walls(k, b, F, 0, 0, 62, 20, y, y + 4.2, 'stalinBase', 3.6, 1, '#f2e4c8', 12, 0.75, 1); walls(k, b, F, 0, 0, 62, 20, y + 4.2, y + 14.7, 'stalin1', 3.6, 3, cream, 31); walls(k, b, F, 0, 0, 26, 24, y, y + 18.2, 'stalin1', 3.7, 5, cream, 51);
  b.set({ layer: 'stalinCornice', kind: M, color: cream }); for (const [a, c, d, e] of [[-31, 10, 31, 10], [31, 10, 31, -10], [31, -10, -31, -10], [-31, -10, -31, 10]]) k.lwall(b, F, a, c, d, e, y + 14.7, y + 16, 8, 1);
  b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); k.lbox(b, F, 0, y + 4, 0, 62.5, 0.35, 20.5, { bottom: true }); k.lbox(b, F, 0, y + 16, 0, 63.4, 0.4, 21.4, { bottom: true });
  b.set({ layer: 'roofMetal', kind: G, color: roof }); for (const s of [-1, 1]) { b.quad(F.v(-31.8, y + 16.4, 10.8 * 1), F.v(31.8, y + 16.4, 10.8), F.v(26, y + 19.4, 0), F.v(-26, y + 19.4, 0), 0, 0, 20, 2); b.quad(F.v(31.8, y + 16.4, -10.8), F.v(-31.8, y + 16.4, -10.8), F.v(-26, y + 19.4, 0), F.v(26, y + 19.4, 0), 0, 0, 20, 2); b.triangle(F.v(s * 31.8, y + 16.4, s * 10.8), F.v(s * 31.8, y + 16.4, -s * 10.8), F.v(s * 26, y + 19.4, 0), [0, 0], [6, 0], [3, 2]); }
  columns(k, b, F, -11, 11, 6, 14.6, y, 13.2, 0.78); pediment(k, b, F, 27.4, -12, 16, y + 13.2, 5, cream, roof);
  b.set({ layer: 'plaster', kind: M, color: cream }); const [cx, cz] = F.p(0, -1); k.lbox(b, F, 0, y + 17, -1, 12, 5, 12, { top: false }); b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); k.lbox(b, F, 0, y + 22, -1, 13, 0.5, 13, { bottom: true });
  b.set({ layer: 'stalin2', kind: KIND.facade, color: cream, seed: 70 }); b.cyl(cx, y + 22.5, cz, 4.8, 4.8, 4.4, 12, { uv: [8, 1], cap: false }); b.set({ layer: 'roofMetal', kind: G, color: roof }); b.blob(cx, y + 26.9, cz, 5.2, 4.4, 5.2, 14, 6, { from: 0, s0: 0.8, s1: 1.05, uv: 3 }); b.set({ layer: 'white', kind: G, color: '#ffcf6a' }); b.cyl(cx, y + 31.1, cz, 0.35, 0.04, 5, 6); b.blob(cx, y + 34, cz, 0.6, 0.6, 0.6, 7, 4, { s0: 1, s1: 1.1 });
  b.set({ layer: 'concrete', kind: M, color: '#d8cfbd' }); for (let i = 0; i < 5; i++) k.lbox(b, F, 0, lo - 0.3, 16.3 + i * 0.55, 27 - i * 0.4, y - lo + 0.3 - i * 0.24, 0.6); b.set({ layer: 'plaza', kind: M, color: '#ffffff' }); k.lbox(b, F, 0, lo, 14, 27, y - lo, 4.4);
  k.sign(b, F, 0, y + 13.35, 16.02, 5.2, SIGN['МЭРИЯ'], false);
  k.solid(F, 0, 0, 62, 20, lo - 2, y + 16); k.solid(F, 0, 0, 26, 24, lo - 2, y + 18); k.footprint(F, 62, 20); for (const s of [-1, 1]) flag(n, F, s * 17, y - 1, 15, 10);
  k.g.quad(F.v(-13.5, y, 16), F.v(13.5, y, 16), F.v(13.5, y, 12), F.v(-13.5, y, 12), SURF.concrete); k.g.quad(F.v(-13.5, lo, 19), F.v(13.5, lo, 19), F.v(13.5, y, 16), F.v(-13.5, y, 16), SURF.concrete);
  return { door: F.p(0, 20.5) };
}

/** Модернистское общественное здание: больница, полиция, школа. */
export function civic(k: Kit, F: Frame, w: number, floors: number, name: keyof typeof SIGN, color: string, band: string, plus?: string) {
  const d = 15, FH = 3.5, b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), { lo, hi } = k.span(F, w, d), y = hi + 0.4, top = y + floors * FH;
  b.set({ layer: 'concrete', kind: M, color: '#989389' }); k.lbox(b, F, 0, lo - 0.6, 0, w + 0.4, y - lo + 0.6, d + 0.4, { s0: 0.62 });
  walls(k, b, F, 0, 0, w, d, y, y + FH, 'modern1', 3.4, 1, color, 14, 0.75, 1); walls(k, b, F, 0, 0, w, d, y + FH, top, 'panelB', 3.4, floors - 1, color, 24);
  b.set({ layer: 'white', kind: M, color: band }); for (let i = 1; i <= floors; i++) k.lbox(b, F, 0, y + i * FH - 0.22, 0, w + 0.35, 0.44, d + 0.35, { bottom: true }); for (const s of [-1, 1]) k.lbox(b, F, s * (w / 2 - 0.2), y, d / 2 + 0.05, 1.4, top - y, 0.5);
  b.set({ layer: 'roofFelt', kind: M, color: '#b9b6ae' }); b.quad(F.v(-w / 2, top + 0.24, d / 2), F.v(w / 2, top + 0.24, d / 2), F.v(w / 2, top + 0.24, -d / 2), F.v(-w / 2, top + 0.24, -d / 2), 0, 0, w / 6, 2);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 71 }); k.lbox(b, F, 0, y, d / 2 + 1.6, 9.4, 3.3, 3.2, { uv: 3.2, top: false }); b.set({ layer: 'white', kind: M, color: band }); k.lbox(b, F, 0, y + 3.3, d / 2 + 2.4, 12, 0.35, 5.4, { bottom: true });
  k.sign(b, F, 0, y + 3.72, d / 2 + 4.6, 7.6, SIGN[name]);
  if (plus) { b.set({ layer: 'white', kind: KIND.neon, color: plus, seed: 3 }); k.lbox(b, F, w / 2 - 6, top + 1, d / 2 - 1, 3.6, 1.2, 0.4); k.lbox(b, F, w / 2 - 6, top - 0.2, d / 2 - 1, 1.2, 3.6, 0.42); b.set({ layer: 'white', kind: M, color: '#7d868a' }); }
  for (const s of [-1, 1]) { n.set({ layer: 'white', kind: G, color: '#dfe5e4' }); n.beam(F.v(s * 5.4, lo, d / 2 + 4.6), F.v(s * 5.4, y + 3.3, d / 2 + 4.6), 0.16); k.flowers(F, s * (w / 4 + 2), d / 2 + 2.2, w / 3, 1.6); }
  k.solid(F, 0, 0, w + 0.3, d + 0.3, lo - 2, top); k.solid(F, 0, d / 2 + 1.6, 9.4, 3.2, lo - 2, y + 3.3); k.footprint(F, w, d);
  return { door: F.p(0, d / 2 + 5.4), y };
}

export function hotel(k: Kit, F: Frame) {
  const w = 58, d = 15, fl = 11, FH = 3.1, b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), { lo, hi } = k.span(F, w, d), y = hi + 0.3, y1 = y + 5, top = y1 + fl * FH;
  walls(k, b, F, 0, 1.5, w + 8, d + 6, lo - 0.5, y1, 'curtain', 3.4, 1.6, '#ffffff', 15, 0.8, 1); b.set({ layer: 'white', kind: M, color: '#f7f3ea' }); k.lbox(b, F, 0, y1, 1.5, w + 10, 0.5, d + 8, { bottom: true });
  walls(k, b, F, 0, 0, w, d, y1 + 0.5, top, 'curtain', 3.4, fl, '#ffffff', 33);
  for (let i = 1; i <= fl; i++) { b.set({ layer: 'white', kind: M, color: '#fbf8f0' }); k.lbox(b, F, 0, y1 + i * FH - 0.05, 0.9, w + 1.6, 0.28, d + 2.6, { bottom: true, s0: 0.85 }); b.set({ layer: 'white', kind: G, color: i % 2 ? '#bfe3e0' : '#cfeae6' }); if (i < fl) k.lwall(b, F, -w / 2 - 0.6, d / 2 + 2.05, w / 2 + 0.6, d / 2 + 2.05, y1 + i * FH + 0.23, y1 + i * FH + 1.15); }
  for (let i = 0; i <= 8; i++) { b.set({ layer: 'white', kind: M, color: '#fbf8f0' }); k.lbox(b, F, -w / 2 + (w * i) / 8, y1 + 0.5, d / 2 + 0.9, 0.3, top - y1, 2.2, { top: false }); }
  b.set({ layer: 'white', kind: M, color: '#ff7a55' }); for (const s of [-1, 1]) k.lbox(b, F, s * (w / 2 + 0.9), y1, 0, 1.1, top - y1 + 3, d + 1.4);
  k.sign(b, F, 0, top + 0.6, d / 2 - 1, 17, SIGN['ОТЕЛЬ «БРИЗ»']); n.set({ layer: 'white', kind: M, color: '#8b9296' }); for (const s of [-6, 0, 6]) n.beam(F.v(s, top, d / 2 - 3.5), F.v(s, top + 3.5, d / 2 - 1.3), 0.16);
  b.set({ layer: 'roofFelt', kind: M, color: '#b9b6ae' }); b.quad(F.v(-w / 2, top + 0.24, d / 2), F.v(w / 2, top + 0.24, d / 2), F.v(w / 2, top + 0.24, -d / 2), F.v(-w / 2, top + 0.24, -d / 2), 0, 0, 10, 3);
  k.solid(F, 0, 1.5, w + 8, d + 6, lo - 2, y1); k.solid(F, 0, 0, w, d, lo - 2, top); k.footprint(F, w + 8, d + 6, 'b', 0, 1.5);
  return { door: F.p(0, d / 2 + 7) };
}

export function mall(k: Kit, F: Frame) {
  const w = 74, d = 40, b = k.ch.base(F.x, F.z), { lo, hi } = k.span(F, w, d), y = hi + 0.2, H = 12.5;
  b.set({ layer: 'corrugated', kind: M, color: '#eef2ef' }); k.lwall(b, F, w / 2, d / 2, w / 2, -d / 2, lo - 0.4, y + H, 9, 2, 0.75, 1); k.lwall(b, F, w / 2, -d / 2, -w / 2, -d / 2, lo - 0.4, y + H, 16, 2, 0.75, 1); k.lwall(b, F, -w / 2, -d / 2, -w / 2, d / 2, lo - 0.4, y + H, 9, 2, 0.75, 1);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 21 }); k.lwall(b, F, -w / 2, d / 2, w / 2, d / 2, lo - 0.4, y + 9, 18, 2, 0.8, 1); b.set({ layer: 'white', kind: M, color: '#1f8f8a' }); k.lbox(b, F, 0, y + 9, d / 2 - 0.4, w + 0.6, 3.9, 1.8, { bottom: true });
  // волнообразный козырёк
  const S = 24; for (let i = 0; i < S; i++) { const f = (t: number) => y + 8.4 + Math.sin(t * TAU * 2) * 1.1, a = i / S, c = (i + 1) / S, x0 = lerp(-w / 2, w / 2, a), x1 = lerp(-w / 2, w / 2, c); b.set({ layer: 'white', kind: G, color: '#f6f8f4' }); b.quad(F.v(x0, f(a), d / 2 + 6), F.v(x1, f(c), d / 2 + 6), F.v(x1, f(c) + 0.3, d / 2), F.v(x0, f(a) + 0.3, d / 2)); b.quad(F.v(x1, f(c) - 0.3, d / 2 + 6), F.v(x0, f(a) - 0.3, d / 2 + 6), F.v(x0, f(a), d / 2), F.v(x1, f(c), d / 2), 0, 0, 1, 1, 0.65); b.quad(F.v(x0, f(a) - 0.3, d / 2 + 6), F.v(x1, f(c) - 0.3, d / 2 + 6), F.v(x1, f(c), d / 2 + 6), F.v(x0, f(a), d / 2 + 6)); }
  for (let i = 0; i < 7; i++) { b.set({ layer: 'white', kind: G, color: '#dfe5e4' }); const lx = -w / 2 + 3 + i * ((w - 6) / 6), [px, pz] = F.p(lx, d / 2 + 5); b.beam([px, k.h(px, pz) - 0.2, pz], F.v(lx, y + 8.2, d / 2 + 5), 0.26); k.col.post(px, pz, 0.2, y + 8); }
  k.sign(b, F, 0, y + 9.4, d / 2 + 0.55, 13, SIGN['ТЦ «ГАВАНЬ»']); for (const [q, s] of [[-26, 'КОФЕ'], [26, 'ОДЕЖДА']] as const) k.sign(b, F, q, y + 9.9, d / 2 + 0.55, 7, SIGN[s]);
  b.set({ layer: 'roofFelt', kind: M, color: '#cfcbc0' }); b.quad(F.v(-w / 2, y + H, d / 2), F.v(w / 2, y + H, d / 2), F.v(w / 2, y + H, -d / 2), F.v(-w / 2, y + H, -d / 2), 0, 0, 12, 7);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 88 }); for (let i = 0; i < 4; i++) k.lbox(b, F, -26 + i * 17, y + H, -2, 9, 1.6, 12, { uv: 3 });
  k.solid(F, 0, 0, w, d, lo - 2, y + H); k.footprint(F, w, d); return { door: F.p(0, d / 2 + 4) };
}

export function gasStation(k: Kit, F: Frame) {
  const b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), y = k.h(F.x, F.z) + 0.08; k.pad(F, 0, 0, 34, 26, 'asphalt', SURF.asphalt, { lift: 0.05 });
  b.set({ layer: 'white', kind: G, color: '#25c2b7' }); k.lbox(b, F, 0, y + 5.1, 3, 19, 0.95, 11, { bottom: true, s0: 0.95 }); b.set({ layer: 'white', kind: G, color: '#fbfaf4' }); k.lbox(b, F, 0, y + 5.3, 3, 19.08, 0.3, 11.08); b.set({ layer: 'white', kind: KIND.lamp, color: '#fff2d6' }); for (const q of [-6, 0, 6]) b.quad(F.v(q - 1.1, y + 5.08, 1.8), F.v(q + 1.1, y + 5.08, 1.8), F.v(q + 1.1, y + 5.08, 4.2), F.v(q - 1.1, y + 5.08, 4.2));
  for (const q of [-5, 5]) { b.set({ layer: 'white', kind: G, color: '#fbfaf4' }); b.beam(F.v(q, y, 3), F.v(q, y + 5.2, 3), 0.42); const [px, pz] = F.p(q, 3); k.col.post(px, pz, 0.3, y + 5); b.set({ layer: 'concrete', kind: M, color: '#d9d5cc' }); k.lbox(b, F, q, y - 0.05, 3, 1.3, 0.2, 5); for (const e of [-1.5, 1.5]) { n.set({ layer: 'white', kind: G, color: '#ff5a3c' }); k.lbox(n, F, q, y + 0.1, 3 + e, 0.62, 1.7, 0.95); n.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 2 }); k.lwall(n, F, q + 0.32, 3 + e + 0.3, q + 0.32, 3 + e - 0.3, y + 1.05, y + 1.55, 0.4, 0.4); k.lwall(n, F, q - 0.32, 3 + e - 0.3, q - 0.32, 3 + e + 0.3, y + 1.05, y + 1.55, 0.4, 0.4); } k.solid(F, q, 3, 0.9, 4.2, y - 1, y + 2); }
  const g: [number, number, number] = [0.6, 0.55, 0.42]; const [gx, gz] = F.p(0, 3); k.ch.at(gx, gz).pool.pool(gx, gz, k.h, 13, g);
  walls(k, b, F, 0, -8, 15, 6, y, y + 3.6, 'shopfront', 3, 1, '#ffffff', shopSeed('grocery', 0, 4), 0.85, 1); b.set({ layer: 'white', kind: M, color: '#25c2b7' }); k.lbox(b, F, 0, y + 3.6, -8, 15.6, 0.5, 6.6, { bottom: true }); k.sign(b, F, 0, y + 3.7, -4.7, 6, SIGN['АЗС «ШТИЛЬ»']); k.solid(F, 0, -8, 15, 6, y - 1, y + 4); k.footprint(F, 15, 6, 'b', 0, -8);
  b.set({ layer: 'white', kind: M, color: '#0d3b4f' }); const [tx, tz] = F.p(-15.5, 11.5); b.box(tx, y, tz, 2.6, 6.6, 0.5, F.yaw); k.sign(b, F, -15.5, y + 5.4, 11.8, 2.5, SIGN['АЗС «ШТИЛЬ»'], false); k.col.box(tx, tz, 2.6, 0.5, F.yaw, y, y + 6.6);
  return { pump: F.p(0, 3), pumps: [F.p(-7.4, 3), F.p(-2.4, 3), F.p(2.4, 3), F.p(7.4, 3)] };
}

export function dealer(k: Kit, F: Frame) {
  const w = 36, d = 18, b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), { lo, hi } = k.span(F, w, d), y = hi + 0.12, H = 6.4;
  b.set({ layer: 'concrete', kind: M, color: '#a7a299' }); k.lbox(b, F, 0, lo - 0.5, 0, w + 1, y - lo + 0.5, d + 1, { s0: 0.7 }); walls(k, b, F, 0, 0, w, d, y, y + H, 'curtain', 4, 1.6, '#ffffff', 7, 0.9, 1);
  b.set({ layer: 'white', kind: M, color: '#14191d' }); k.lbox(b, F, 0, y + H, 0, w + 3, 1.5, d + 4, { bottom: true, s0: 0.9 }); b.set({ layer: 'white', kind: KIND.neon, color: '#ff5a3c', seed: 1 }); k.lbox(b, F, 0, y + H + 0.2, d / 2 + 2.02, w + 2.6, 0.14, 0.08); k.sign(b, F, 0, y + H + 0.38, d / 2 + 1.98, 4.2, SIGN['АВТОСАЛОН'], false);
  k.pad(F, 0, d / 2 + 9.5, w + 6, 16, 'concrete', SURF.concrete, { lift: 0.07 }); k.solid(F, 0, 0, w, d, lo - 2, y + H); k.footprint(F, w, d);
  for (const s of [-1, 1]) flag(n, F, s * (w / 2 + 1), y, d / 2 + 14, 8);
  return { door: F.p(0, d / 2 + 2.4), stands: [F.p(-14, d / 2 + 7), F.p(-7, d / 2 + 7), F.p(7, d / 2 + 7), F.p(14, d / 2 + 7)], delivery: F.p(0, d / 2 + 13) };
}

/** СТО «Винт»: открытый бокс с инструментом, навес с подъёмником и огромный болт на крыше. */
export function tuning(k: Kit, F: Frame) {
  const w = 26, d = 14, hd = d / 2, b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), y0 = k.h(...F.p(0, hd + 1)), y = y0 + 0.08, H = 6.4, W = (c: string, kind: number = M) => b.set({ layer: 'white', kind, color: c }), W2 = (c: string, kind: number = M) => n.set({ layer: 'white', kind, color: c });
  const bx = -8, bw = 5.8, bh = 4.3, bd = 5.4, bz = hd - bd, X0 = bx - bw / 2, X1 = bx + bw / 2;
  // участок ровный, к улице плавный съезд
  const road: ((x: number, z: number) => number) = k.h; k.g.level(F, -w / 2 - 1.5, w / 2 + 1.5, -hd, hd + 6, y0 - 0.12, 9, 5); const { lo } = k.span(F, w, d);
  b.set({ layer: 'concrete', kind: M, color: '#8f8a82' }); k.lbox(b, F, 0, lo - 0.5, 0, w + 0.3, y - lo + 0.5, d + 0.3, { s0: 0.65 });
  // стены: кирпичный низ, графитовый профлист сверху; слева в фасаде настоящий проём
  const up = 3.1; for (const [layer, c, y0, y1, uw, uh] of [['brick', '#c98f74', y, y + up, 2.4, 2.4], ['corrugated', '#46525a', y + up, y + H, 3, 3.3]] as const) {
    b.set({ layer, kind: M, color: c }); const q = (x0: number, z0: number, x1: number, z1: number, a = y0, e = y1) => k.lwall(b, F, x0, z0, x1, z1, a, e, Math.max(0.2, Math.hypot(x1 - x0, z1 - z0) / uw), (e - a) / uh, a === y ? 0.74 : 0.95, 1);
    q(w / 2, hd, w / 2, -hd); q(w / 2, -hd, -w / 2, -hd); q(-w / 2, -hd, -w / 2, hd); q(-w / 2, hd, X0, hd); q(X1, hd, w / 2, hd); if (y0 > y) q(X0, hd, X1, hd, y + bh);
  }
  W('#ffc44d', G); { const sy = y + up - 0.12, e = 0.07, S = (x0: number, z0: number, x1: number, z1: number) => k.lwall(b, F, x0, z0, x1, z1, sy, sy + 0.26); S(w / 2 + e, hd + e, w / 2 + e, -hd - e); S(w / 2 + e, -hd - e, -w / 2 - e, -hd - e); S(-w / 2 - e, -hd - e, -w / 2 - e, hd + e); for (const [p, q] of [[-w / 2 - e, X0 - 0.26], [X1 + 0.26, -2.88], [2.88, 4.94], [11.06, w / 2 + e]] as const) S(p, hd + e, q, hd + e); } W('#161b1f'); k.lbox(b, F, 0, y + H, 0, w + 0.7, 0.62, d + 0.7, { bottom: true }); b.set({ layer: 'roofFelt', kind: M, color: '#8d8a84' }); b.quad(F.v(-w / 2, y + H + 0.63, hd), F.v(w / 2, y + H + 0.63, hd), F.v(w / 2, y + H + 0.63, -hd), F.v(-w / 2, y + H + 0.63, -hd), 0, 0, 6, 3);
  // нутро бокса: светлые стены с жёлтой полосой, крашеный пол, лампы
  const inside = (x0: number, z0: number, x1: number, z1: number) => { b.set({ layer: 'plaster', kind: M, color: '#dfe3dc' }); k.lwall(b, F, x0, z0, x1, z1, y, y + bh, 2, 1.4, 0.85, 0.9); W('#ff8a2a'); const nx = -(z1 - z0), nz = x1 - x0, l = Math.hypot(nx, nz); k.lwall(b, F, x0 + (nx / l) * -0.02, z0 + (nz / l) * 0.02, x1 + (nx / l) * -0.02, z1 + (nz / l) * 0.02, y + 1.25, y + 1.42); };
  inside(X0, bz, X1, bz); inside(X0, hd, X0, bz); inside(X1, bz, X1, hd); W('#c9cdc6'); b.quad(F.v(X0, y + bh, bz), F.v(X1, y + bh, bz), F.v(X1, y + bh, hd), F.v(X0, y + bh, hd), 0, 0, 1, 1, 0.7);
  W('#fff6e2', KIND.lamp); for (const q of [-1.5, 1.5]) k.lbox(b, F, bx + q, y + bh - 0.12, hd - bd / 2, 0.22, 0.1, 3.4, { bottom: true });
  // рамы ворот и свёрнутая рольставня
  const frame = (cx: number, ww: number, hh: number) => { W('#1d2428', G); for (const s of [-1, 1]) k.lbox(b, F, cx + s * (ww / 2 + 0.13), y - 0.05, hd + 0.06, 0.28, hh + 0.2, 0.26); k.lbox(b, F, cx, y + hh, hd + 0.06, ww + 0.54, 0.3, 0.3, { bottom: true }); }; frame(bx, bw, bh); frame(0, 5.2, bh); frame(8, 5.6, bh);
  { b.set({ layer: 'corrugated', kind: G, color: '#ffc44d' }); const a = F.v(X0, y + bh - 0.16, hd - 0.3), c = F.v(X1, y + bh - 0.16, hd - 0.3); b.beam(a, c, 0.46); }
  // средние ворота: жёлтая рольставня с шевронами, правые — панорамные, со светом внутри
  b.set({ layer: 'corrugated', kind: M, color: '#ffc44d' }); k.lwall(b, F, -2.6, hd + 0.04, 2.6, hd + 0.04, y - 0.05, y + bh, 1.4, 2.4, 0.85, 1); W('#20272b'); for (let i = 0; i < 4; i++) { const q = y + 0.55 + i * 0.95; for (const s of [-1, 1]) b.quad(F.v(s > 0 ? 0 : -2.6, q + (s > 0 ? 0.62 : 0), hd + 0.055), F.v(s > 0 ? 2.6 : 0, q + (s > 0 ? 0 : 0.62), hd + 0.055), F.v(s > 0 ? 2.6 : 0, q + (s > 0 ? 0.3 : 0.92), hd + 0.055), F.v(s > 0 ? 0 : -2.6, q + (s > 0 ? 0.92 : 0.3), hd + 0.055)); }
  b.set({ layer: 'shopfront', kind: KIND.facade, color: '#ffffff', seed: shopSeed('gadgets', 0, 1) }); k.lwall(b, F, 5.2, hd + 0.04, 10.8, hd + 0.04, y - 0.05, y + bh, 2, 1, 0.9, 1); W('#d9dfdc', G); for (let i = 1; i < 4; i++) k.lbox(b, F, 8, y + i * 1.07 - 0.04, hd + 0.06, 5.6, 0.08, 0.07, { bottom: true });
  // неон и вывески
  W('#ffb02e', KIND.neon); b.set({ seed: 4 }); k.lbox(b, F, 0, y + H - 0.16, hd + 0.42, w + 0.3, 0.12, 0.09, { bottom: true }); W('#29e0d2', KIND.neon); b.set({ seed: 9 }); for (const s of [-1, 1]) k.lbox(b, F, s * (w / 2 - 0.22), y + 0.4, hd + 0.12, 0.12, H - 0.9, 0.1); k.sign(b, F, 0, y + 4.78, hd + 0.1, 5.2, SIGN['ТЮНИНГ']); k.sign(b, F, 8, y + 4.78, hd + 0.1, 5.4, SIGN['АВТОЗАПЧАСТИ']); k.sign(b, F, 3.4, y + H + 0.95, hd - 0.4, 9.4, SIGN['СТО «ВИНТ»']);
  W('#3a464c'); for (const s of [-0.6, 3.4, 7.4]) b.beam(F.v(s, y + H + 0.6, hd - 2), F.v(s, y + H + 2.7, hd - 0.55), 0.14);
  // болт на крыше: шестигранная шляпка, блестящий стержень с резьбой
  { const cx = -8.2, cz = 0.4, y0 = y + H + 0.6, tilt = 0.36, P = (r: number, a: number, h: number): P3 => { const u = Math.cos(a) * r, v = Math.sin(a) * r; return F.v(cx + u * Math.cos(tilt) + h * Math.sin(tilt), y0 + 0.75 + h * Math.cos(tilt) - u * Math.sin(tilt), cz + v); };
    const ring = (r0: number, r1: number, h0: number, h1: number, m: number, c: string, o = 0, s0 = 0.9, s1 = 1) => { W(c, G); for (let i = 0; i < m; i++) { const a = ((i + o) / m) * -TAU, e = ((i + 1 + o) / m) * -TAU; b.quad(P(r0, a, h0), P(r0, e, h0), P(r1, e, h1), P(r1, a, h1), 0, 0, 1, 1, s0, s1); } }, cap = (r: number, h: number, m: number, c: string, o = 0) => { W(c, G); for (let i = 1; i < m - 1; i++) b.triangle(P(r, (o / m) * -TAU, h), P(r, ((i + o) / m) * -TAU, h), P(r, ((i + 1 + o) / m) * -TAU, h), [0, 0], [1, 0], [1, 1]); };
    ring(0.86, 0.86, -0.6, 3.1, 14, '#c9d2d4', 0, 0.75, 1); for (let i = 0; i < 9; i++) { ring(0.86, 1.04, 0.05 + i * 0.3, 0.16 + i * 0.3, 14, '#e6ecec', 0, 0.6, 1); ring(1.04, 0.86, 0.16 + i * 0.3, 0.28 + i * 0.3, 14, '#aab6ba', 0, 1, 0.8); } ring(1.5, 1.72, 3.1, 3.3, 6, '#ffb52e'); ring(1.72, 1.72, 3.3, 4.35, 6, '#ffc44d', 0, 0.9, 1); ring(1.72, 1.4, 4.35, 4.62, 6, '#ffd677'); cap(1.4, 4.62, 6, '#ffe09a'); W('#d8982a'); ring(0.86, 1.5, 3.1, 3.1, 6, '#c98a22', 0, 0.6, 0.6);
    W('#20272b'); k.lbox(b, F, cx, y0 - 0.05, cz, 3, 0.5, 3); const [lx, lz] = F.p(cx + 1.8, cz); k.ch.at(lx, lz).spr.sprite(lx, y0 + 5.4, lz, 1.5, [0.8, 0.45, 0.12]); }
  k.pad(F, 0, hd + 7.3, w + 4, 13.6, 'asphalt', SURF.asphalt, { lift: 0.06, cell: 3.3, at: (x, z, q) => lerp(y0, road(x, z), smooth(hd + 6, hd + 13.2, q)) }); k.pad(F, bx, hd - bd / 2 + 0.3, bw, bd + 0.6, 'concrete', SURF.concrete, { y: y + 0.01, color: '#b9c0be', uv: 3 });
  // навес на двух стойках
  const cw = 8.8, cz = hd + 4.5, ch = 4.75, cd = 9; W('#ffc44d', G); k.lbox(b, F, bx, y + ch, cz, cw, 0.5, cd, { s0: 0.95 }); W('#1d2428'); k.lbox(b, F, bx, y + ch + 0.08, cz, cw + 0.06, 0.12, cd + 0.06, { top: false }); b.set({ layer: 'corrugated', kind: M, color: '#dfe3dd' }); b.quad(F.v(bx - cw / 2, y + ch, cz - cd / 2), F.v(bx + cw / 2, y + ch, cz - cd / 2), F.v(bx + cw / 2, y + ch, cz + cd / 2), F.v(bx - cw / 2, y + ch, cz + cd / 2), 0, 0, 3, 3, 0.75);
  W('#fff6e2', KIND.lamp); for (const s of [-2.6, 2.6]) k.lbox(b, F, bx + s, y + ch - 0.09, cz, 0.26, 0.1, 6.6, { bottom: true }); for (const s of [-1, 1]) { const px = bx + s * (cw / 2 - 0.35), pz = cz + cd / 2 - 0.4, [wx, wz] = F.p(px, pz), g = k.h(wx, wz); W('#27323a', G); b.beam(F.v(px, g - 0.1, pz), F.v(px, y + ch, pz), 0.24); W('#ffc44d'); k.lbox(b, F, px, g, pz, 0.44, 0.9, 0.44); W('#1d2428'); for (const q of [0.12, 0.5]) k.lbox(b, F, px, g + q, pz, 0.46, 0.18, 0.46); k.col.post(wx, wz, 0.24, y + ch); }
  { const [gx, gz] = F.p(bx, cz); k.ch.at(gx, gz).pool.pool(gx, gz, k.h, 9, [0.72, 0.62, 0.44]); k.ch.at(gx, gz).pool.light(...F.p(bx, hd - 2.4), y, 5, [1.1, 0.95, 0.7], 3.6); }
  // подъёмник: две стойки, маслостанция, лючок с кабелями
  const lz = hd + 4.6, [cx0, cz0] = F.p(bx, lz), gy = k.h(cx0, cz0) + 0.02; for (const s of [-1, 1]) { const px = bx + s * 1.72; W('#1f6f9e', G); k.lbox(b, F, px, gy, lz, 0.32, 3.5, 0.42, { s0: 0.85 }); W('#174f72', G); k.lbox(b, F, px - s * 0.17, gy + 0.1, lz, 0.05, 3.3, 0.2); W('#2a3338'); k.lbox(b, F, px + s * 0.1, gy - 0.02, lz, 0.75, 0.05, 0.9); W('#ffc44d'); k.lbox(b, F, px, gy + 0.05, lz, 0.35, 0.5, 0.45); W('#1d2428'); for (const q of [0.12, 0.34]) k.lbox(b, F, px, gy + q, lz, 0.36, 0.1, 0.46); k.solid(F, px + s * 0.1, lz, 0.5, 0.5, gy - 1, gy + 3.5); }
  W('#1f6f9e', G); k.lbox(b, F, bx, gy + 3.5, lz, 3.76, 0.22, 0.34, { bottom: true }); W2('#c8402a', G); k.lbox(n, F, bx - 1.98, gy + 1.05, lz, 0.2, 0.62, 0.36); W2('#1d2428'); k.lbox(n, F, bx - 2.09, gy + 1.36, lz, 0.03, 0.14, 0.2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { W2(i % 2 ? '#1d2428' : '#ffc44d'); n.quad(F.v(bx - 1.5 + i * 0.5, gy + 0.035, lz + s * 0.12 + 0.05), F.v(bx - 1 + i * 0.5, gy + 0.035, lz + s * 0.12 + 0.05), F.v(bx - 1 + i * 0.5, gy + 0.035, lz + s * 0.12 - 0.05), F.v(bx - 1.5 + i * 0.5, gy + 0.035, lz + s * 0.12 - 0.05)); }
  // разметка мест и стрелка заезда
  const line = (x0: number, z0: number, x1: number, z1: number, c: string, q = 0.12) => { W2(c); const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * q / 2, nz = ((x1 - x0) / l) * q / 2, m = Math.max(1, Math.round(l / 1.5)), v = (lx: number, z: number): P3 => { const [a, e] = F.p(lx, z); return [a, k.h(a, e) + 0.035, e]; }; for (let i = 0; i < m; i++) { const a = i / m, e = (i + 1) / m, ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a, ex = x0 + (x1 - x0) * e, ez = z0 + (z1 - z0) * e; n.quad(v(ax - nx, az - nz), v(ax + nx, az + nz), v(ex + nx, ez + nz), v(ex - nx, ez - nz)); n.quad(v(ax + nx, az + nz), v(ax - nx, az - nz), v(ex - nx, ez - nz), v(ex + nx, ez + nz)); } };
  for (const q of [2.6, 5.6, 8.6, 11.6]) line(q, hd + 1, q, hd + 6, '#f4f1e8'); line(2.6, hd + 1, 11.6, hd + 1, '#f4f1e8'); for (const s of [-1, 1]) line(bx + s * 1.35, hd + 9.6, bx + s * 1.35, hd + 12.8, '#ffc44d', 0.16); line(bx, hd + 12.6, bx, hd + 10.8, '#ffc44d', 0.2); line(bx - 0.5, hd + 11.3, bx, hd + 10.6, '#ffc44d', 0.2); line(bx + 0.5, hd + 11.3, bx, hd + 10.6, '#ffc44d', 0.2);
  // стены твёрдые, а в бокс можно войти
  k.solid(F, (-w / 2 + X0) / 2, 0, X0 + w / 2, d, lo - 2, y + H); k.solid(F, bx, (-hd + bz) / 2, bw, bz + hd, lo - 2, y + H); k.solid(F, (X1 + w / 2) / 2, 0, w / 2 - X1, d, lo - 2, y + H); k.solid(F, bx, (hd + bz) / 2, bw, bd, y + bh, y + H); k.solid(F, bx, cz, cw, cd, y + ch, y + ch + 0.5); k.footprint(F, w, d); k.keepClear(F, 0, hd + 11, w + 2, 22);
  rack(k, new Frame(...F.p(X0 + 0.44, hd - 2.9), F.yaw + Math.PI / 2), 0, 0, y); garage(k, F, { bx, X0, X1, bz, hd, y }); return { door: F.p(0, hd + 5), car: F.p(bx, lz), shelf: F.p(X0 + 1.65, hd - 2.9), boss: F.p(3.6, hd + 1.7) };
}
/** Что стоит в боксе и у ворот: верстак, щит с инструментом, красный шкаф, двигатель на стенде, автомат с лимонадом. */
function garage(k: Kit, F: Frame, o: { bx: number; X0: number; X1: number; bz: number; hd: number; y: number }) {
  const { bx, X1, bz, hd, y } = o; k.solid(F, X1 - 0.42, hd - 3.1, 0.8, 2.9, y - 1, y + 1); k.solid(F, bx - 0.9, bz + 0.36, 1.7, 0.7, y - 1, y + 1.3); k.solid(F, bx + 1.2, bz + 0.7, 1, 0.9, y - 1, y + 1.4);
  dress(k, F, 14, 75, (D) => {
    // верстак с тисками у правой стены, над ним щит
    const B = D.at(X1 - 0.42, hd - 3.1, -Math.PI / 2); B.box(0, y + 0.86, 0, 2.9, 0.09, 0.78, '#c98f55', { layer: 'wood', bottom: true }); for (const s of [-1.3, 1.3]) B.box(s, y, 0, 0.12, 0.86, 0.66, '#2f3a40'); B.box(0.4, y + 0.2, -0.05, 1.5, 0.5, 0.6, '#c8402a', { kind: G }); for (const s of [0.05, 0.75]) B.box(s, y + 0.42, 0.26, 0.3, 0.04, 0.03, '#e9efec'); B.box(-0.95, y + 0.95, 0.12, 0.2, 0.14, 0.3, '#2f6f8f', { kind: G }); B.box(-0.95, y + 1.09, 0.02, 0.24, 0.12, 0.08, '#8d9796', { kind: G }); B.box(-0.95, y + 1.09, 0.2, 0.24, 0.12, 0.08, '#8d9796', { kind: G }); B.beam([-0.95, y + 1.1, 0.28], [-0.95, y + 1.1, 0.5], 0.03, '#c9d2d4');
    B.box(0, y + 1.5, -0.38, 2.7, 1.3, 0.05, '#e9e4d4'); const T = ['#c8402a', '#2b3338', '#9aa6a8', '#ffc44d']; for (let i = 0; i < 9; i++) { const x = -1.15 + i * 0.29, h = 0.28 + (i % 3) * 0.13; B.box(x, y + 1.78, -0.34, 0.05, h, 0.03, T[i % 4], { kind: G }); B.box(x, y + 1.78 + h, -0.34, 0.12, 0.1, 0.03, '#b9c4c6', { kind: G }); B.box(x, y + 1.7, -0.34, 0.09, 0.08, 0.03, '#b9c4c6', { kind: G }); } B.box(0, y + 2.46, -0.34, 0.9, 0.2, 0.02, '#1f6f9e');
    // шкаф на колёсах у задней стены, на нём ящик и кружка
    const S = D.at(bx - 0.9, bz + 0.36); S.box(0, y + 0.12, 0, 1.6, 1.02, 0.62, '#d23a24', { kind: G }); for (let i = 0; i < 4; i++) { S.box(0, y + 0.2 + i * 0.24, 0.315, 1.46, 0.2, 0.02, '#e85a40', { kind: G }); S.box(0, y + 0.33 + i * 0.24, 0.335, 1.1, 0.025, 0.02, '#e9efec', { kind: G }); } for (const s of [-0.65, 0.65]) S.cyl(s, y, 0.2, 0.07, 0.07, 0.12, '#1d2428', 8); S.box(-0.4, y + 1.14, 0, 0.6, 0.26, 0.3, '#ffc44d', { kind: G }); S.beam([-0.62, y + 1.46, 0], [-0.18, y + 1.46, 0], 0.035, '#1d2428'); S.cyl(0.35, y + 1.14, 0.1, 0.05, 0.05, 0.11, '#f6f3ea', 8); S.box(0.62, y + 1.14, -0.05, 0.22, 0.34, 0.16, '#25a79c'); S.disc(0.62, y + 1.36, 0.035, 0.07, '#1d2428', 8);
    // двигатель на стенде
    const E = D.at(bx + 1.2, bz + 0.72, 0.5); E.box(0, y, 0, 0.9, 0.08, 0.7, '#2b3338'); E.box(0, y + 0.06, -0.28, 0.12, 0.8, 0.12, '#2b3338'); E.box(0, y + 0.55, 0.05, 0.62, 0.42, 0.5, '#9aa6a8', { kind: G, bottom: true }); E.box(0, y + 0.97, 0.05, 0.54, 0.16, 0.44, '#c8402a', { kind: G }); for (const s of [-0.18, 0, 0.18]) { E.cyl(s, y + 1.13, 0.05, 0.05, 0.05, 0.09, '#1d2428', 8); E.cyl(s, y + 0.68, 0.36, 0.05, 0.06, 0.14, '#6d7779', 8); } E.disc(0.12, y + 0.7, 0.31, 0.13, '#dfe5e4', 10, { kind: G });
    // плакат, часы, огнетушитель, бочки
    D.box(bx + 1.3, y + 2.2, bz + 0.03, 1.5, 1.1, 0.03, '#143c46'); for (let i = 0; i < 5; i++) D.box(bx + 0.72 + i * 0.29, y + 2.3, bz + 0.05, 0.16, 0.18 + [0.3, 0.52, 0.38, 0.66, 0.8][i] * 0.8, 0.01, ['#ff6a45', '#ffc44d', '#25a79c', '#ffc44d', '#ff6a45'][i]); D.disc(bx - 1.6, y + 3, bz + 0.05, 0.3, '#f6f3ea', 16); D.box(bx - 1.6, y + 3, bz + 0.07, 0.02, 0.2, 0.01, '#1d2428'); D.box(bx - 1.55, y + 2.99, bz + 0.07, 0.14, 0.02, 0.01, '#1d2428');
    D.cyl(X1 - 0.3, y + 0.05, hd - 0.9, 0.1, 0.1, 0.5, '#e02f1c', 10, { kind: G }); D.cyl(X1 - 0.3, y + 0.55, hd - 0.9, 0.05, 0.03, 0.12, '#1d2428', 8);
    const g = (x: number, z: number) => D.ground(x, z) + 0.03; for (const [x, z, c] of [[-4.55, hd + 0.75, '#1f6f9e'], [-3.85, hd + 0.62, '#c8402a'], [-4.3, hd + 1.4, '#ffc44d']] as const) { const h = g(x, z); D.cyl(x, h, z, 0.3, 0.3, 0.88, c, 14, { kind: G, s0: 0.75 }); for (const q of [0.28, 0.58]) D.cyl(x, h + q, z, 0.315, 0.315, 0.035, c, 14, { kind: G }); D.post(x, z, 0.32, 0.9); }
    // автомат с лимонадом: ночью светится
    { const x = 11.9, z = hd + 0.5, h = g(x, z); D.box(x, h, z, 1, 2, 0.8, '#d23a24', { kind: G }); D.box(x - 0.14, h + 0.62, z + 0.405, 0.56, 1.1, 0.02, '#ffe9c4', { kind: KIND.lamp }); const C = ['#ff6a45', '#25a79c', '#7a2a4a', '#3f7fae']; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) D.box(x - 0.34 + j * 0.135, h + 0.7 + i * 0.34, z + 0.43, 0.08, 0.2, 0.02, C[(i + j) % 4], { kind: G }); D.box(x + 0.33, h + 1.1, z + 0.41, 0.14, 0.3, 0.03, '#1d2428'); D.box(x, h + 1.74, z + 0.41, 0.86, 0.2, 0.02, '#fff3d8', { kind: KIND.lamp }); D.solid(x, z, 1, 0.8, h - 1, h + 2); if (D.first) k.ch.at(...D.F.p(x, z)).pool.light(...D.F.p(x, z + 0.8), h, 2.6, [0.8, 0.55, 0.3], 1.2); }
    // паруса-флаги у въезда, кадки, покрышки-клумбы
    for (const [x, c] of [[12.4, ['#ffc44d', '#1d2428']], [-2.6, ['#ff6a45', '#fff6e4']]] as const) { const z = hd + 12.6, h = g(x, z); D.cyl(x, h - 0.05, z, 0.28, 0.24, 0.1, '#2b3338', 8); D.beam([x, h, z], [x, h + 3.9, z], 0.045, '#dfe5e4'); for (let i = 0; i < 6; i++) D.cloth([x + 0.03, h + 3.8 - i * 0.48, z], [x + 0.75 - i * 0.05, h + 3.7 - i * 0.48, z], 0.48, c[i % 2 ? 1 : 0], 0.25); D.post(x, z, 0.15, 3); }
    for (const x of [12.6, -2.6, 1.6]) { const z = hd + 0.6, h = g(x, z); D.tyre(x, z, '#23282b'); D.tyre(x, z, '#23282b'); D.plant('box', x, h + 0.2, z, 0.5); D.post(x, z, 0.42, 0.8); }
  }, 17);
  tyres(k, F, -12.4, hd + 0.7, 5); tyres(k, F, -12.45, hd + 1.5, 3); tyres(k, F, 2.2, hd + 0.62, 2);
}
/** Стеллаж с запчастями и покрышками. */
function rack(k: Kit, F: Frame, lx: number, lz: number, base?: number) {
  const [x, z] = F.p(lx, lz), n = k.ch.near(x, z), y = base ?? k.h(x, z) + 0.06; n.set({ layer: 'white', kind: M, color: '#39444b' }); for (const a of [-1.3, 1.3]) for (const c of [-0.32, 0.32]) k.lbox(n, F, lx + a, y, lz + c, 0.07, 2.5, 0.07); for (let i = 0; i < 4; i++) k.lbox(n, F, lx, y + 0.12 + i * 0.68, lz, 2.66, 0.05, 0.7, { bottom: true });
  const C = ['#c8402a', '#ffc44d', '#3f7fae', '#e9efec', '#25a79c', '#8a5a2b']; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const h = 0.22 + ((i * 7 + j * 5) % 4) * 0.07, w = 0.3 + ((i + j) % 3) * 0.06; n.set({ layer: 'white', kind: M, color: C[(i * 2 + j) % 6] }); k.lbox(n, F, lx - 1.05 + j * 0.52, y + 0.17 + i * 0.68, lz, w, h, 0.42); n.set({ layer: 'white', kind: M, color: (i + j) % 2 ? '#fff6e4' : '#1d2428' }); k.lbox(n, F, lx - 1.05 + j * 0.52, y + 0.2 + i * 0.68, lz + 0.212, w * 0.6, h * 0.5, 0.01); }
  k.solid(F, lx, lz, 2.8, 0.8, y - 1, y + 2.6);
}
/** Стопка покрышек. */
export function tyres(k: Kit, F: Frame, lx: number, lz: number, n: number) {
  const [x, z] = F.p(lx, lz), b = k.ch.near(x, z), y = k.h(x, z) + 0.04; for (let i = 0; i < n; i++) { const o = (i % 2) * 0.05; b.set({ layer: 'white', kind: M, color: i % 2 ? '#1c2023' : '#23282b' }); b.cyl(x + o, y + i * 0.23, z, 0.33, 0.33, 0.22, 14, { s0: 0.7, s1: 1 }); b.set({ layer: 'white', kind: M, color: '#0c0f11' }); b.cyl(x + o, y + i * 0.23 + 0.221, z, 0.19, 0.19, 0.004, 12); } k.col.post(x, z, 0.36, y + n * 0.23);
}

/** Пожарная часть: красный кирпич, трое ворот и башня для сушки рукавов. */
export function fireStation(k: Kit, F: Frame) {
  const w = 34, d = 16, b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), { lo, hi } = k.span(F, w, d), y = hi + 0.12, H1 = 5.4, H = 8.8, hd = d / 2, red = '#e0988a', white = '#fbf6ea';
  b.set({ layer: 'concrete', kind: M, color: '#8f8a82' }); k.lbox(b, F, 0, lo - 0.5, 0, w + 0.4, y - lo + 0.5, d + 0.4, { s0: 0.65 });
  walls(k, b, F, 0, 0, w, d, y, y + H1, 'brick', 2.4, 2, red, 5, 0.74, 1); walls(k, b, F, 0, 0, w, d, y + H1, y + H, 'brickWin', 3.2, 1, red, 41);
  b.set({ layer: 'plaster', kind: M, color: white }); for (const q of [H1 - 0.2, H]) k.lbox(b, F, 0, y + q, 0, w + 0.5, 0.42, d + 0.5, { bottom: true }); for (const s of [-1, 1]) for (const c of [-1, 1]) k.lbox(b, F, s * (w / 2 - 0.35), y, c * (hd - 0.35), 0.95, H, 0.95, { top: false });
  b.set({ layer: 'roofFelt', kind: M, color: '#a9a49a' }); b.quad(F.v(-w / 2, y + H + 0.44, hd), F.v(w / 2, y + H + 0.44, hd), F.v(w / 2, y + H + 0.44, -hd), F.v(-w / 2, y + H + 0.44, -hd), 0, 0, 8, 4);
  // ворота: белая рама, красное полотно, номер над каждыми
  for (let i = 0; i < 3; i++) { const cx = -11.4 + i * 7.4; b.set({ layer: 'plaster', kind: M, color: white }); for (const s of [-1, 1]) k.lbox(b, F, cx + s * 2.95, y - 0.05, hd + 0.12, 0.5, 4.75, 0.34); k.lbox(b, F, cx, y + 4.4, hd + 0.12, 6.4, 0.42, 0.34, { bottom: true }); b.set({ layer: 'garageDoor', kind: M, color: '#e8402a' }); k.lwall(b, F, cx - 2.7, hd + 0.07, cx + 2.7, hd + 0.07, y - 0.05, y + 4.4, 1, 1, 0.85, 1); b.set({ layer: 'hatch', kind: M, color: '#ffffff' }); k.lbox(b, F, cx, y - 0.1, hd + 0.35, 5.4, 0.1, 0.5, { uv: 1.1 }); n.set({ layer: 'white', kind: KIND.lamp, color: '#ffe6bd' }); k.lbox(n, F, cx, y + 5.35, hd + 0.4, 0.7, 0.16, 0.5); const [gx, gz] = F.p(cx, hd + 2.6); k.ch.at(gx, gz).pool.pool(gx, gz, k.h, 6.5, [0.55, 0.42, 0.26]); }
  // дверь караулки и вывеска
  b.set({ layer: 'white', kind: M, color: '#6e1d14' }); k.lbox(b, F, 11.4, y - 0.05, hd + 0.06, 2.3, 2.7, 0.2); b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 9 }); k.lwall(b, F, 10.5, hd + 0.18, 12.3, hd + 0.18, y, y + 2.4, 0.6, 0.7); b.set({ layer: 'white', kind: M, color: '#c22a1c' }); k.lbox(b, F, 11.4, y + 2.75, hd + 0.75, 3.4, 0.16, 1.5, { bottom: true });
  k.sign(b, F, -4, y + H + 0.62, hd - 0.3, 12.5, SIGN['ПОЖАРНАЯ ЧАСТЬ']); n.set({ layer: 'white', kind: M, color: '#6b7377' }); for (const s of [-9, -4, 1]) n.beam(F.v(s, y + H + 0.4, hd - 2), F.v(s, y + H + 2.4, hd - 0.5), 0.12);
  // башня
  const tx = w / 2 - 2.9, tz = -hd + 2.9, T = 17, [px, pz] = F.p(tx, tz); b.set({ layer: 'brick', kind: M, color: red }); b.box(px, y + H, pz, 5, T - H, 5, F.yaw, { uv: 2.4, top: false, s0: 0.95 }); b.set({ layer: 'plaster', kind: M, color: white }); for (const q of [12.2, T]) b.box(px, y + q, pz, 5.6, 0.42, 5.6, F.yaw, { bottom: true });
  for (let q = 0; q < 4; q++) { const G2 = new Frame(px, pz, F.yaw + (q * Math.PI) / 2); b.set({ layer: 'white', kind: M, color: '#2c3438' }); for (const a of [-1.1, 1.1]) k.lbox(b, G2, a, y + T - 3.4, 2.52, 1.1, 2.4, 0.08); }
  b.set({ layer: 'roofMetal', kind: G, color: '#8f3a2e' }); { const e = 2.95, A = [F.v(tx - e, y + T + 0.4, tz + e), F.v(tx + e, y + T + 0.4, tz + e), F.v(tx + e, y + T + 0.4, tz - e), F.v(tx - e, y + T + 0.4, tz - e)] as P3[], top: P3 = [px, y + T + 3.5, pz]; for (let i = 0; i < 4; i++) b.triangle(A[i], A[(i + 1) % 4], top, [0, 0], [2, 0], [1, 1.2]); } b.set({ layer: 'white', kind: KIND.lamp, color: '#ff4030' }); b.box(px, y + T + 3.4, pz, 0.4, 0.5, 0.4, 0); k.ch.at(px, pz).spr.sprite(px, y + T + 3.8, pz, 2.2, [1, 0.16, 0.1]);
  // площадка, гидрант, скамейка для караула
  k.pad(F, 0, hd + 5.2, w + 4, 9.6, 'concrete', SURF.concrete, { lift: 0.06 }); { const [hx, hz] = F.p(15.4, hd + 1.4), hy = k.h(hx, hz) + 0.05; n.set({ layer: 'white', kind: G, color: '#e8402a' }); n.cyl(hx, hy, hz, 0.2, 0.17, 0.75, 10); n.blob(hx, hy + 0.78, hz, 0.19, 0.16, 0.19, 10, 5); k.lbox(n, F, 15.4, hy + 0.42, hd + 1.4, 0.62, 0.16, 0.16); n.set({ layer: 'white', kind: G, color: '#ffcf4d' }); k.lbox(n, F, 15.4, hy + 0.66, hd + 1.4, 0.42, 0.06, 0.42); k.col.post(hx, hz, 0.26, hy + 1); }
  flag(n, F, -w / 2 - 1.2, lo, hd + 1.5, 9); k.bench(...F.p(14, hd + 1), F.yaw); k.keepClear(F, -2, hd + 9, w - 2, 18);
  k.solid(F, 0, 0, w + 0.3, d + 0.3, lo - 2, y + H); k.solid(F, tx, tz, 5, 5, y + H, y + T); k.footprint(F, w, d);
  return { door: F.p(11.4, hd + 2.6), spawn: F.p(-4, hd + 7), boss: F.p(9, hd + 1.6) };
}

/** Задворки гаражей: навес, диван на поддонах, бочка с огнём и стеллаж с «находками». */
export function den(k: Kit, F: Frame) {
  const n = k.ch.near(F.x, F.z), y = k.h(F.x, F.z) + 0.07, W = (c: string, kind: number = M) => n.set({ layer: 'white', kind: kind as any, color: c });
  k.pad(F, 0, 0.6, 9.5, 5.4, 'concrete', SURF.concrete, { lift: 0.07, color: '#b9b2a6' });
  // навес из брезента
  W('#3b474d'); for (const s of [-4, 4]) for (const [q, h] of [[-1.7, 3.1], [2.4, 2.5]] as const) { k.lbox(n, F, s, y - 0.1, q, 0.1, h, 0.1); const [x, z] = F.p(s, q); k.col.post(x, z, 0.1, y + h); }
  for (let i = 0; i < 8; i++) { const a = -4.3 + i * 1.075, c = a + 1.075; n.set({ layer: 'fenceWave', kind: M, color: i % 2 ? '#2f5f5c' : '#366b66' }); n.quad(F.v(a, y + 2.42, 2.7), F.v(c, y + 2.42, 2.7), F.v(c, y + 3.12, -1.9), F.v(a, y + 3.12, -1.9), 0, 0, 0.4, 1.4); n.quad(F.v(c, y + 2.39, 2.7), F.v(a, y + 2.39, 2.7), F.v(a, y + 3.09, -1.9), F.v(c, y + 3.09, -1.9), 0, 0, 0.4, 1.4, 0.5); }
  // диван
  n.set({ layer: 'wood', kind: M, color: '#c9a271' }); for (const s of [-1, 0]) k.lbox(n, F, -1.4 + s * 1.15, y, -0.75, 1.1, 0.14, 0.95, { uv: 1 }); W('#7a2f38'); k.lbox(n, F, -1.95, y + 0.14, -0.72, 2.2, 0.3, 0.9, { s0: 0.7 }); W('#8d3943'); k.lbox(n, F, -1.95, y + 0.44, -1.06, 2.2, 0.52, 0.24); for (const s of [-1, 1]) k.lbox(n, F, -1.95 + s * 1.1, y + 0.14, -0.72, 0.2, 0.52, 0.92); W('#a24a52'); for (const s of [-0.5, 0.5]) k.lbox(n, F, -1.95 + s, y + 0.44, -0.62, 0.94, 0.09, 0.66); k.solid(F, -1.95, -0.75, 2.4, 1, y - 1, y + 0.95);
  // столик из катушки, приёмник, кружка
  { const [x, z] = F.p(-1.8, 0.75); n.set({ layer: 'wood', kind: M, color: '#b98f5e' }); n.cyl(x, y, z, 0.16, 0.16, 0.42, 8); n.cyl(x, y + 0.42, z, 0.46, 0.46, 0.06, 14, { uv: [2, 1] }); W('#d9b13c'); k.lbox(n, F, -1.92, y + 0.48, 0.72, 0.34, 0.2, 0.12); W('#20262a'); k.lbox(n, F, -1.92, y + 0.52, 0.785, 0.26, 0.1, 0.01); W('#e9efec'); const [a, c] = F.p(-1.56, 0.85); n.cyl(a, y + 0.48, c, 0.045, 0.045, 0.09, 8); k.col.post(x, z, 0.44, y + 0.5); }
  // стеллаж с добром
  W('#4a5359'); for (const a of [1.1, 3.7]) for (const c of [-1.55, -1.05]) k.lbox(n, F, a, y, c, 0.06, 2.1, 0.06); for (let i = 0; i < 4; i++) k.lbox(n, F, 2.4, y + 0.14 + i * 0.6, -1.3, 2.66, 0.05, 0.56, { bottom: true });
  const G = ['#2c3338', '#8a5a2b', '#d8dcd8', '#25799c', '#b0482f', '#caa24a']; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const h = 0.18 + ((i * 5 + j * 3) % 4) * 0.08; W(G[(i * 3 + j) % 6]); k.lbox(n, F, 1.36 + j * 0.52, y + 0.19 + i * 0.6, -1.3, 0.26 + ((i * 2 + j) % 3) * 0.08, h, 0.36); } k.solid(F, 2.4, -1.3, 2.8, 0.65, y - 1, y + 2.1);
  // бочка с огнём
  { const [x, z] = F.p(1.5, 2.9); W('#7d4a33'); n.cyl(x, y, z, 0.29, 0.29, 0.85, 14, { s0: 0.6, s1: 1 }); W('#5e3322'); for (const q of [0.28, 0.56]) n.cyl(x, y + q, z, 0.305, 0.305, 0.03, 14); W('#ff7a2a', KIND.lamp); n.cyl(x, y + 0.8, z, 0.25, 0.25, 0.06, 12); k.col.post(x, z, 0.33, y + 1); k.ch.at(x, z).pool.pool(x, z, k.h, 6.5, [0.75, 0.36, 0.12]); }
  tyres(k, F, -4.4, 3, 4); tyres(k, F, -3.7, 3.3, 2);
  // гирлянда под навесом
  W('#1f2529'); n.beam(F.v(-4, y + 2.5, 2.4), F.v(0, y + 2.3, 2.5), 0.02); n.beam(F.v(0, y + 2.3, 2.5), F.v(4, y + 2.5, 2.4), 0.02); for (let i = 0; i < 9; i++) { const t = i / 8, lx = -4 + t * 8, dy = 2.42 - Math.sin(t * Math.PI) * 0.2; W(['#ffd08a', '#ff8a5a', '#8fe6da'][i % 3], KIND.lamp); k.lbox(n, F, lx, y + dy, 2.47, 0.07, 0.09, 0.07, { bottom: true }); }
  return { spot: F.p(0.2, 1.6), npc: F.p(0.35, -0.55), fire: F.p(1.5, 2.9) };
}

/** Разборка: забор из профлиста, контейнеры, покрышки и бокс, где машины «теряются». */
export function chopShop(k: Kit, F: Frame, L: number, D: number) {
  const b = k.ch.base(F.x, F.z), n = k.ch.near(F.x, F.z), hl = L / 2, hd = D / 2; k.pad(F, 0, 0, L, D, 'gravel', SURF.dirt, { lift: 0.05, color: '#d8cdbb' });
  const seg = (a: number, c: number, e: number, f: number, col: string) => { const p = F.p(a, c), q = F.p(e, f); k.fence(p[0], p[1], q[0], q[1], 2.5, 'wave', col); };
  seg(-hl, hd, -7.5, hd, '#5a6b72'); seg(7.5, hd, hl, hd, '#6d5a4c'); seg(-hl, -hd, -hl, hd, '#6d5a4c'); seg(hl, hd, hl, -hd, '#5a6b72');
  for (const s of [-7.5, 7.5]) { const [x, z] = F.p(s, hd), y = k.h(x, z); n.set({ layer: 'white', kind: M, color: '#2c3438' }); n.box(x, y - 0.2, z, 0.3, 4.6, 0.3, F.yaw); k.col.post(x, z, 0.25, y + 4); }
  { const y = k.h(F.x, F.z); n.set({ layer: 'white', kind: M, color: '#2c3438' }); n.beam(F.v(-7.5, y + 4.4, hd), F.v(7.5, y + 4.4, hd), 0.24); k.sign(n, F, 0, y + 4.6, hd, 8, SIGN['РАЗБОРКА']); n.set({ layer: 'white', kind: KIND.lamp, color: '#ffd08a' }); for (const s of [-5, 5]) k.lbox(n, F, s, y + 4.1, hd - 0.2, 0.7, 0.16, 0.3); const [gx, gz] = F.p(0, hd - 3); k.ch.at(gx, gz).pool.pool(gx, gz, k.h, 9, [0.6, 0.42, 0.22]); }
  k.keepClear(F, 0, hd + 5, 19, 14);
  // бокс в глубине двора
  const w = 11, bd = 6, bz = -hd + bd / 2 + 0.4, bx = hl - w / 2 - 0.6, G2 = new Frame(...F.p(bx, bz), F.yaw), { lo, hi } = k.span(G2, w, bd), y = hi + 0.05, H = 4.6; b.set({ layer: 'corrugated', kind: M, color: '#8f7a66' }); k.lwall(b, G2, -w / 2, bd / 2, w / 2, bd / 2, lo - 0.3, y + H, 3, 1, 0.7, 1); k.lwall(b, G2, w / 2, bd / 2, w / 2, -bd / 2, lo - 0.3, y + H, 2, 1, 0.7, 1); k.lwall(b, G2, w / 2, -bd / 2, -w / 2, -bd / 2, lo - 0.3, y + H, 3, 1, 0.7, 1); k.lwall(b, G2, -w / 2, -bd / 2, -w / 2, bd / 2, lo - 0.3, y + H, 2, 1, 0.7, 1);
  b.set({ layer: 'roofMetal', kind: M, color: '#7d6a5a' }); b.quad(G2.v(-w / 2 - 0.4, y + H - 0.1, bd / 2 + 0.7), G2.v(w / 2 + 0.4, y + H - 0.1, bd / 2 + 0.7), G2.v(w / 2 + 0.4, y + H + 0.9, -bd / 2 - 0.3), G2.v(-w / 2 - 0.4, y + H + 0.9, -bd / 2 - 0.3), 0, 0, 4, 2); b.set({ layer: 'white', kind: M, color: '#14191c' }); k.lbox(b, G2, -1.6, y - 0.05, bd / 2 - 0.05, 5.4, 3.7, 0.2); b.set({ layer: 'white', kind: KIND.neon, color: '#ffb13d', seed: 6 }); k.lbox(b, G2, -1.6, y + 3.7, bd / 2 + 0.1, 5.4, 0.09, 0.07); k.solid(G2, 0, 0, w, bd, lo - 1, y + H); k.footprint(G2, w, bd);
  // контейнеры в два яруса и горы резины
  const cz = -hd + 1.7, C = ['#8a5a44', '#4f6f7f', '#7d8488', '#a8643a']; for (let i = 0; i < 4; i++) { const lx = -hl + 3.6 + i * 6.35, [x, z] = F.p(lx, cz), cy = k.h(x, z) + 0.05; container(k, x, z, F.yaw, cy, C[i]); k.col.box(x, z, 6.1, 2.44, F.yaw, -5, cy + 2.65); if (i % 2 === 0) container(k, x, z, F.yaw + 0.04, cy + 2.6, C[(i + 3) % 4], true); }
  for (const [lx, lz, q] of [[-hl + 1.3, 1.5, 5], [-hl + 2.1, 2.2, 3], [-hl + 1.2, 2.9, 6], [hl - 1.2, 2.4, 5], [hl - 2, 3, 3], [-9.2, hd - 1, 4], [9, hd - 1.1, 5], [9.8, hd - 1.4, 2]] as const) tyres(k, F, lx, lz, q);
  // пресс из бочек: просто железный хлам, но живописный
  for (const [lx, lz, c] of [[-hl + 6, -hd + 4, '#2f6f73'], [-hl + 6.8, -hd + 4.2, '#a04a38'], [-hl + 6.3, -hd + 4.8, '#3d474d']] as const) { const [x, z] = F.p(lx, lz), by = k.h(x, z) + 0.05; n.set({ layer: 'white', kind: M, color: c }); n.cyl(x, by, z, 0.3, 0.3, 0.88, 12, { s0: 0.75, s1: 1 }); k.col.post(x, z, 0.32, by + 0.9); }
  return { drop: F.p(0, 1.2), boss: F.p(bx - 5.2, bz + 3.8), wreck: [F.p(-hl + 7, 1.4), F.p(-hl + 12.6, 0.6)] as [number, number][] };
}

// ── Порт ─────────────────────────────────────────────────────────────────────
const CONT = ['#d9573f', '#1f8f8a', '#e0a53c', '#3f6f9a', '#8a8f92', '#c9643a', '#4f8f5a', '#e8e4d8'];
export function container(k: Kit, x: number, z: number, yaw: number, y: number, color: string, near = false) {
  const b = near ? k.ch.near(x, z) : k.ch.base(x, z), F = new Frame(x, z, yaw); b.set({ layer: 'container', kind: M, color });
  k.lwall(b, F, -3.05, 1.22, 3.05, 1.22, y, y + 2.6, 2, 1, 0.85, 1); k.lwall(b, F, 3.05, 1.22, 3.05, -1.22, y, y + 2.6, 0.8, 1, 0.85, 1); k.lwall(b, F, 3.05, -1.22, -3.05, -1.22, y, y + 2.6, 2, 1, 0.85, 1); k.lwall(b, F, -3.05, -1.22, -3.05, 1.22, y, y + 2.6, 0.8, 1, 0.85, 1); b.quad(F.v(-3.05, y + 2.6, 1.22), F.v(3.05, y + 2.6, 1.22), F.v(3.05, y + 2.6, -1.22), F.v(-3.05, y + 2.6, -1.22), 0, 0, 2, 0.8);
}
function crane(k: Kit, x: number, z: number, color: string) {
  const b = k.ch.base(x, z), y = QUAY.y, F = new Frame(x, z, 0), bm = (a: P3, c: P3, w: number) => b.beam(F.v(...a), F.v(...c), w);
  b.set({ layer: 'white', kind: G, color }); const H = 24;
  for (const sx of [-6, 6]) for (const sz of [-7, 7]) { bm([sx, y, sz], [sx * 0.8, y + H, sz], 1.0); const [px, pz] = F.p(sx, sz); k.col.post(px, pz, 0.8, y + 10); b.set({ layer: 'white', kind: M, color: '#2b3236' }); k.lbox(b, F, sx, y, sz, 1.5, 1, 2.4); b.set({ layer: 'white', kind: G, color }); }
  for (const sz of [-7, 7]) { bm([-4.8, y + H, sz], [4.8, y + H, sz], 0.9); bm([-5.6, y + 9, sz], [5.6, y + 9, sz], 0.7); bm([-5.6, y + 9, sz], [4.8, y + H, sz], 0.35); } for (const sx of [-4.8, 4.8]) { bm([sx, y + H, -7], [sx, y + H, 7], 0.9); bm([sx * 1.16, y + 9, -7], [sx * 1.16, y + 9, 7], 0.6); }
  for (const s of [-1.6, 1.6]) { bm([s, y + H + 1.2, -20], [s, y + H + 1.2, 30], 0.8); } for (let q = -20; q <= 30; q += 5) bm([-1.6, y + H + 1.2, q], [1.6, y + H + 1.2, q], 0.35); bm([0, y + H, 0], [0, y + H + 13, 0], 0.8); bm([0, y + H + 12.6, 0], [0, y + H + 1.4, 28], 0.28); bm([0, y + H + 12.6, 0], [0, y + H + 1.4, -19], 0.28);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 4 }); k.lbox(b, F, 0, y + H - 1.9, 11, 2.6, 2.4, 2.6, { uv: 2.6 }); b.set({ layer: 'white', kind: M, color: '#e9efec' }); k.lbox(b, F, 0, y + H + 1.7, -13, 5, 3.4, 8);
  b.set({ layer: 'white', kind: M, color: '#30383c' }); for (const s of [-1, 1]) bm([s, y + H + 1, 18], [s * 0.8, y + 13, 18], 0.08); container(k, x, z + 18, 0, y + 10.4, pick(k.r, CONT)); b.set({ layer: 'white', kind: KIND.lamp, color: '#ff4030' }); k.lbox(b, F, 0, y + H + 13, 0, 0.5, 0.5, 0.5); k.ch.at(x, z).spr.sprite(x, y + H + 13.3, z, 2, [1, 0.15, 0.1]);
}
export function port(k: Kit) {
  const y = QUAY.y, Q = k.ch.base;
  // бетонные плиты причала
  const slab = (x0: number, x1: number, z0: number, z1: number) => { const F = new Frame((x0 + x1) / 2, (z0 + z1) / 2, 0); k.pad(F, 0, 0, x1 - x0, z1 - z0, 'concrete', SURF.concrete, { y, uv: 7 }); };
  slab(464, QUAY.x1, 226, 312); slab(QUAY.x0, QUAY.x1, 337, QUAY.z); slab(484, 590, 206, 226); slab(612, QUAY.x1, 312, 337); slab(484, 588, 312, 316);
  for (let x = QUAY.x0; x < QUAY.x1; x += 16) { const b = Q(x + 8, QUAY.z); b.set({ layer: 'concrete', kind: M, color: '#a09a8e' }); b.wall(x, QUAY.z, x + 16, QUAY.z, -8, y, 3, 2, 0.45, 1); b.set({ layer: 'hatch', kind: M, color: '#ffffff' }); b.quad([x, y + 0.03, QUAY.z], [x + 16, y + 0.03, QUAY.z], [x + 16, y + 0.03, QUAY.z - 0.8], [x, y + 0.03, QUAY.z - 0.8], 0, 0, 16, 0.8); b.set({ layer: 'white', kind: M, color: '#23282b' }); b.cyl(x + 8, y, QUAY.z - 1.4, 0.3, 0.42, 0.6, 8); b.set({ layer: 'white', kind: M, color: '#1b1f21' }); for (const q of [4, 12]) b.box(x + q, y - 2.6, QUAY.z + 0.3, 0.9, 2.2, 0.6); }
  for (const x of [QUAY.x0, QUAY.x1]) { const b = Q(x, 380); b.set({ layer: 'concrete', kind: M, color: '#a09a8e' }); if (x === QUAY.x0) b.wall(x, 337, x, QUAY.z, -8, y, 10, 2, 0.45, 1); else b.wall(x, QUAY.z, x, 226, -8, y, 20, 2, 0.45, 1); }
  k.col.box((QUAY.x0 + QUAY.x1) / 2, QUAY.z + 0.2, QUAY.x1 - QUAY.x0, 0.5, 0, y - 5, y + 0.55, 'quay');
  crane(k, 420, 386, '#ff6a45'); crane(k, 512, 386, '#f2efe6'); crane(k, 590, 386, '#ff6a45');
  // штабеля контейнеров
  const stack = (x0: number, z0: number, nx: number, nz: number, mh: number) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const h = randInt(k.r, 0, mh), x = x0 + i * 6.5, z = z0 + j * 2.75; for (let q = 0; q < h; q++) container(k, x, z, 0, y + 0.05 + q * 2.62, pick(k.r, CONT)); if (h) { k.col.box(x, z, 6.1, 2.44, 0, y - 1, y + h * 2.62); k.foot.push({ poly: [[x - 3, z - 1.2], [x + 3, z - 1.2], [x + 3, z + 1.2], [x - 3, z + 1.2]], kind: 'l' }); } } };
  stack(488, 238, 5, 4, 4); stack(488, 262, 5, 4, 3); stack(488, 288, 5, 4, 4); stack(540, 238, 6, 4, 3); stack(540, 262, 5, 4, 4); stack(542, 290, 5, 3, 2); stack(530, 348, 7, 3, 3); stack(352, 346, 5, 2, 2); stack(620, 250, 3, 6, 4); stack(622, 290, 3, 5, 3);
  // сухогруз
  const S = new Frame(500, QUAY.z + 12.5, 0), b = Q(500, 416), L = 104, W = 17, sy = -2.2, dk = 6.4;
  const hull = (t: number) => { const e = Math.abs(t); return (W / 2) * (t > 0 ? 1 - Math.pow(Math.max(0, (e - 0.6) / 0.4), 2.2) : 1 - Math.pow(Math.max(0, (e - 0.86) / 0.14), 2) * 0.35); };
  const N = 18; for (let i = 0; i < N; i++) { const t0 = (i / N) * 2 - 1, t1 = ((i + 1) / N) * 2 - 1, x0 = (t0 * L) / 2, x1 = (t1 * L) / 2, w0 = hull(t0), w1 = hull(t1), up = (t: number) => dk + (t > 0.72 ? (t - 0.72) * 8 : 0); for (const s of [1, -1]) { const q = (a: number, c: number, e: number, f: number, g2: string, k0: number, k1: number) => { b.set({ layer: 'corrugated', kind: G, color: g2 }); const A = F(x0, a, w0 * k0 * s), B = F(x1, c, w1 * k0 * s), C = F(x1, f, w1 * k1 * s), D = F(x0, e, w0 * k1 * s); s > 0 ? b.quad(A, B, C, D, 0, 0, 1, 1) : b.quad(B, A, D, C, 0, 0, 1, 1); }; const F = (lx: number, yy: number, lz: number) => S.v(lx, yy, lz); q(sy, sy, 1.2, 1.2, '#a8392a', 0.86, 0.95); q(1.2, 1.2, up(t0), up(t1), '#1d4a5c', 0.95, 1); q(up(t0), up(t1), up(t0) + 0.9, up(t1) + 0.9, '#f2efe6', 1, 1); } b.set({ layer: 'corrugated', kind: M, color: '#b5563f' }); b.quad(S.v(x0, up(t0), w0), S.v(x1, up(t1), w1), S.v(x1, up(t1), -w1), S.v(x0, up(t0), -w0), 0, 0, 1, 3); }
  b.set({ layer: 'white', kind: G, color: '#1d4a5c' }); b.quad(S.v(-L / 2, sy, -W * 0.32), S.v(-L / 2, sy, W * 0.32), S.v(-L / 2, dk + 0.9, W * 0.33), S.v(-L / 2, dk + 0.9, -W * 0.33));
  for (let f = 0; f < 5; f++) { const w = 15 - f * 0.9, d = 14 - f * 0.6; b.set({ layer: f === 4 ? 'curtain' : 'modern1', kind: KIND.facade, color: '#fbfaf4', seed: 50 + f }); k.lbox(b, S, -40, dk + f * 2.9, 0, w, 2.9, d, { uv: 3 }); b.set({ layer: 'white', kind: M, color: '#fbfaf4' }); k.lbox(b, S, -40, dk + (f + 1) * 2.9 - 0.1, 0, w + 1, 0.2, d + 1, { bottom: true }); }
  b.set({ layer: 'white', kind: M, color: '#ff5a3c' }); const [fx, fz] = S.p(-46, 0); b.cyl(fx, dk + 13, fz, 1.9, 1.6, 7, 10); b.set({ layer: 'white', kind: M, color: '#fbfaf4' }); b.cyl(fx, dk + 16, fz, 1.82, 1.74, 1.4, 10, { cap: false });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const h = randInt(k.r, 1, 4); for (let q = 0; q < h; q++) container(k, 500 - 26 + i * 6.5, QUAY.z + 12.5 - 5.5 + j * 2.75, 0, dk + 0.1 + q * 2.62, pick(k.r, CONT)); }
  // прожекторные мачты
  for (const [x, z] of [[480, 250], [534, 280], [610, 300], [460, 344], [340, 356]]) { const n = Q(x, z); n.set({ layer: 'white', kind: G, color: '#6b767a' }); n.cyl(x, y, z, 0.3, 0.16, 17, 7, { cap: false }); n.set({ layer: 'white', kind: KIND.lamp, color: '#fff0d0' }); n.box(x, y + 17, z, 2.4, 0.7, 0.8); k.ch.at(x, z).spr.sprite(x, y + 17.2, z, 4.2, [0.9, 0.82, 0.62]); k.ch.at(x, z).pool.pool(x, z, k.h, 24, [0.36, 0.33, 0.25]); k.col.post(x, z, 0.35, y + 17); }
}

export function lighthouse(k: Kit) {
  const { x, z } = LIGHTHOUSE, y = k.h(x, z) - 0.3, b = k.ch.base(x, z), F = new Frame(x, z, 0.5); const H = 25, seg = 16;
  b.set({ layer: 'rock', kind: M, color: '#cfc7b8' }); b.cyl(x, y - 1.2, z, 6.4, 5.4, 2.4, seg, { uv: [8, 1] });
  const n = 7, R = (t: number) => lerp(4.1, 2.45, Math.pow(t, 0.8)); for (let i = 0; i < n; i++) { b.set({ layer: 'plaster', kind: M, color: i % 2 ? '#fbf6ea' : '#ff5a3c' }); b.cyl(x, y + 1.2 + (H * i) / n, z, R(i / n), R((i + 1) / n), H / n, seg, { cap: false, uv: [6, 1] }); }
  const t = y + 1.2 + H; b.set({ layer: 'white', kind: G, color: '#2a3a40' }); b.cyl(x, t - 0.5, z, 2.6, 3.9, 0.5, seg, { cap: false, s0: 0.7 }); b.cyl(x, t, z, 3.9, 3.9, 0.25, seg); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, a1 = ((i + 1) / 16) * TAU; b.beam([x + Math.cos(a) * 3.7, t + 0.2, z + Math.sin(a) * 3.7], [x + Math.cos(a) * 3.7, t + 1.3, z + Math.sin(a) * 3.7], 0.07); b.beam([x + Math.cos(a) * 3.7, t + 1.3, z + Math.sin(a) * 3.7], [x + Math.cos(a1) * 3.7, t + 1.3, z + Math.sin(a1) * 3.7], 0.07); }
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 1 }); b.cyl(x, t + 0.25, z, 2, 2, 3, 12, { cap: false, uv: [8, 1] }); b.set({ layer: 'white', kind: KIND.lamp, color: '#ffe9b0' }); b.blob(x, t + 1.8, z, 0.9, 1.1, 0.9, 8, 5, { s0: 1, s1: 1 }); b.set({ layer: 'roofMetal', kind: G, color: '#ff5a3c' }); b.cyl(x, t + 3.25, z, 2.6, 0.3, 2.3, 12, { uv: [6, 1] }); b.set({ layer: 'white', kind: G, color: '#ffcf6a' }); b.blob(x, t + 5.8, z, 0.4, 0.4, 0.4, 7, 4); b.beam([x, t + 5.8, z], [x, t + 8, z], 0.08);
  k.ch.at(x, z).spr.sprite(x, t + 1.8, z, 9, [1, 0.86, 0.55]); k.col.post(x, z, 4.6, y + H); k.foot.push({ poly: [0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos(i * 1.047) * 5, z + Math.sin(i * 1.047) * 5]) as any, kind: 'l' });
  b.set({ layer: 'houseDoor', kind: KIND.facade, color: '#ffffff', seed: 2 }); k.lwall(b, F, -1.3, 4.3, 1.3, 4.3, y + 1.1, y + 3.8);
  return { top: [x, t + 1.8, z] as P3, door: F.p(0, 7.5) };
}

/** Колесо обозрения: опоры статичны, обод вращается (возвращается отдельным построителем). */
export function ferris(k: Kit) {
  const { x, z } = WHEEL, y = k.h(x, z), b = k.ch.base(x, z), F = new Frame(x, z, 0), R = 19, hy = y + R + 4.2;
  k.pad(F, 0, 0, 24, 15, 'wood', SURF.wood, { y: y + 0.6, uv: 3 }); b.set({ layer: 'wood', kind: M, color: '#c98d5a' }); k.lbox(b, F, 0, y - 2, 0, 24, 2.58, 15, { top: false, s0: 0.5 });
  b.set({ layer: 'white', kind: G, color: '#fbf8f0' }); for (const s of [-1, 1]) { for (const q of [-9, 9]) { b.beam(F.v(q, y, s * 3.4), F.v(0, hy, s * 2), 0.6); const [px, pz] = F.p(q, s * 3.4); k.col.post(px, pz, 0.4, y + 6); } b.beam(F.v(-4.6, y + R * 0.6, s * 2.8), F.v(4.6, y + R * 0.6, s * 2.8), 0.3); } b.beam(F.v(0, hy, -2.4), F.v(0, hy, 2.4), 0.9);
  const w = new MeshBuilder(4096), N = 16; for (const s of [-1.3, 1.3]) for (let i = 0; i < N * 2; i++) { const a = (i / (N * 2)) * TAU, a1 = ((i + 1) / (N * 2)) * TAU, p = (r: number, q: number): P3 => [Math.cos(q) * r, Math.sin(q) * r, s]; w.set({ layer: 'white', kind: KIND.neon, color: i % 4 < 2 ? '#ff6a45' : '#29d0c4', seed: i * 9 }); w.beam(p(R, a), p(R, a1), 0.24); w.set({ layer: 'white', kind: G, color: '#fbf8f0' }); w.beam(p(R * 0.62, a), p(R * 0.62, a1), 0.14); if (i % 2 === 0) w.beam([0, 0, s], p(R, a), 0.14); }
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU; w.set({ layer: 'white', kind: G, color: '#fbf8f0' }); w.beam([Math.cos(a) * R, Math.sin(a) * R, -1.4], [Math.cos(a) * R, Math.sin(a) * R, 1.4], 0.16); }
  const cab = new MeshBuilder(512); cab.set({ layer: 'white', kind: G, color: '#ffffff' }); cab.cyl(0, -2.9, 0, 0.75, 1.15, 0.9, 8, { s0: 0.7 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; cab.beam([Math.cos(a) * 0.95, -2.1, Math.sin(a) * 0.95], [Math.cos(a) * 0.95, -0.75, Math.sin(a) * 0.95], 0.07); } cab.cyl(0, -0.8, 0, 1.3, 0.1, 0.75, 8);
  return { rim: w, cab, hub: [x, hy, z] as P3, R, N, ticket: F.p(0, -9.5) };
}

export function pier(k: Kit) {
  const { x, z0, z1, w, y } = PIER;
  const deck = (cx: number, cz: number, ww: number, dd: number) => { const F = new Frame(cx, cz, 0); k.pad(F, 0, 0, ww, dd, 'wood', SURF.wood, { y, uv: 3 }); const b = k.ch.base(cx, cz); b.set({ layer: 'wood', kind: M, color: '#b98455' }); k.lbox(b, F, 0, y - 0.45, 0, ww, 0.44, dd, { top: false, s0: 0.6 }); };
  { const n = Math.ceil((z1 - z0) / 24), l = (z1 - z0) / n; for (let i = 0; i < n; i++) deck(x, z0 + l * (i + 0.5), w, l + 0.01); }
  const pz = z1 + 11, PW = 26, PD = 22; deck(x, pz, PW, PD);
  for (let z = z0 + 6; z < z1; z += 8) for (const s of [-1, 1]) { const b = k.ch.base(x, z); b.set({ layer: 'bark', kind: M, color: '#8d7358' }); b.cyl(x + s * (w / 2 - 0.4), -7, z, 0.24, 0.24, 7 + y - 0.3, 6, { cap: false, s0: 0.4, s1: 0.8 }); }
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const b = k.ch.base(x, pz); b.set({ layer: 'bark', kind: M, color: '#8d7358' }); b.cyl(x + i * (PW / 2 - 1), -9, pz + j * (PD / 2 - 1), 0.3, 0.3, 9 + y - 0.3, 6, { cap: false, s0: 0.4, s1: 0.8 }); }
  const rail = (ax: number, az: number, bx: number, bz: number) => k.fence(ax, az, bx, bz, 1.05, 'rail', '#f4f1e8');
  rail(x - w / 2 + 0.15, z0 + 0.6, x - w / 2 + 0.15, z1); rail(x + w / 2 - 0.15, z0 + 0.6, x + w / 2 - 0.15, z1); const L = x - PW / 2 + 0.15, Rr = x + PW / 2 - 0.15, T = z1 + 0.15, B = z1 + PD - 0.15; rail(L, T, L, B); rail(Rr, T, Rr, B); rail(L, B, Rr, B); rail(L, T, x - w / 2, T); rail(x + w / 2, T, Rr, T);
  for (let z = z0 + 12; z < z1; z += 22) { k.lamp(x - w / 2 + 0.5, z, 0, 'park'); k.lamp(x + w / 2 - 0.5, z + 11, 0, 'park'); }
  // павильон-ротонда
  const b = k.ch.base(x, pz); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; const px = x + Math.cos(a) * 5, zz = pz - 2 + Math.sin(a) * 5; b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); b.cyl(px, y, zz, 0.26, 0.22, 3.7, 8, { cap: false }); k.col.post(px, zz, 0.28, y + 4); }
  b.set({ layer: 'plaster', kind: M, color: '#fffaf0' }); b.cyl(x, y + 3.7, pz - 2, 5.7, 5.7, 0.5, 16); b.set({ layer: 'roofMetal', kind: G, color: '#ff6a45' }); b.cyl(x, y + 4.2, pz - 2, 6, 0.4, 2.6, 16, { uv: [12, 1] }); b.set({ layer: 'white', kind: G, color: '#ffcf6a' }); b.blob(x, y + 7, pz - 2, 0.35, 0.5, 0.35, 7, 4); k.ch.at(x, pz).spr.sprite(x, y + 3.3, pz - 2, 3, [0.9, 0.62, 0.32]); k.ch.at(x, pz).pool.pool(x, pz - 2, () => y, 9, [0.5, 0.34, 0.17]);
  return { end: [x + 8, pz + 7] as [number, number], fish: [[L + 1.2, pz - 4], [L + 1.2, pz + 3], [Rr - 1.2, pz - 4], [Rr - 1.2, pz + 3], [x - 6, B - 1.2], [x + 6, B - 1.2]] as [number, number][] };
}

/** Лодка у причала. */
export function boat(k: Kit, x: number, z: number, yaw: number, L: number, color: string, sail: boolean) {
  const F = new Frame(x, z, yaw), b = k.ch.base(x, z), W = L * 0.3, N = 8, dk = L * 0.09 + 0.35; const hw = (t: number) => (W / 2) * (t < 0 ? 1 - 0.15 * t * t : 1 - Math.pow(t, 2.4));
  for (let i = 0; i < N; i++) { const t0 = (i / N) * 2 - 1, t1 = ((i + 1) / N) * 2 - 1, a = (t0 * L) / 2, c = (t1 * L) / 2, w0 = hw(t0), w1 = hw(t1), y0 = dk + Math.max(0, t0) * 0.35, y1 = dk + Math.max(0, t1) * 0.35; for (const s of [1, -1]) { b.set({ layer: 'white', kind: G, color }); const A = F.v(w0 * 0.7 * s, -0.4, a), B = F.v(w1 * 0.7 * s, -0.4, c), C = F.v(w1 * s, y1, c), D = F.v(w0 * s, y0, a); s < 0 ? b.quad(A, B, C, D) : b.quad(B, A, D, C); } b.set({ layer: 'wood', kind: M, color: '#e0b27c' }); b.quad(F.v(-w0, y0, a), F.v(w0, y0, a), F.v(w1, y1, c), F.v(-w1, y1, c), 0, 0, 1, 1); b.quad(F.v(w0, y0, a), F.v(-w0, y0, a), F.v(-w1, y1, c), F.v(w1, y1, c), 0, 0, 1, 1); }
  b.set({ layer: 'white', kind: G, color }); b.quad(F.v(hw(-1) * 1, dk, -L / 2), F.v(-hw(-1), dk, -L / 2), F.v(-hw(-1) * 0.7, -0.4, -L / 2), F.v(hw(-1) * 0.7, -0.4, -L / 2)); b.quad(F.v(-hw(-1), dk, -L / 2), F.v(hw(-1), dk, -L / 2), F.v(hw(-1) * 0.7, -0.4, -L / 2), F.v(-hw(-1) * 0.7, -0.4, -L / 2));
  b.set({ layer: 'white', kind: G, color: '#fbfaf4' }); k.lbox(b, F, 0, dk, L * 0.02, W * 0.62, L * 0.09, L * 0.36); b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 3 }); k.lbox(b, F, 0, dk + L * 0.03, L * 0.02, W * 0.64, L * 0.04, L * 0.3, { uv: 2, top: false });
  if (sail) { b.set({ layer: 'white', kind: G, color: '#e9efec' }); b.beam(F.v(0, dk, L * 0.08), F.v(0, dk + L * 1.15, L * 0.08), 0.12); b.beam(F.v(0, dk + 1.3, L * 0.08), F.v(0, dk + 1.2, -L * 0.4), 0.1); b.set({ layer: 'white', kind: M, color: '#f7f3ea' }); b.beam(F.v(0, dk + 1.45, L * 0.05), F.v(0, dk + 1.35, -L * 0.38), 0.26); b.set({ layer: 'white', kind: M, color: '#3a4448' }); b.beam(F.v(0, dk + L * 1.1, L * 0.08), F.v(0, dk + 0.4, L * 0.49), 0.03); b.beam(F.v(0, dk + L * 1.1, L * 0.08), F.v(0, dk + 0.4, -L * 0.48), 0.03); }
  else { b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 7 }); k.lbox(b, F, 0, dk + L * 0.09, 0, W * 0.5, L * 0.07, L * 0.2, { uv: 2 }); }
}

export function fountain(k: Kit, x: number, z: number, R: number) {
  const y = k.h(x, z) + 0.05, b = k.ch.base(x, z); b.set({ layer: 'plaster', kind: M, color: '#efe4cf' }); b.cyl(x, y - 0.4, z, R, R, 1.0, 24, { cap: false, uv: [12, 0.5], s0: 0.7 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, a1 = ((i + 1) / 24) * TAU, p = (r: number, q: number, yy: number): P3 => [x + Math.cos(q) * r, yy, z + Math.sin(q) * r]; b.set({ layer: 'plaster', kind: M, color: '#fff6e4' }); b.quad(p(R, a1, y + 0.6), p(R, a, y + 0.6), p(R - 0.5, a, y + 0.6), p(R - 0.5, a1, y + 0.6)); b.quad(p(R - 0.5, a, y), p(R - 0.5, a1, y), p(R - 0.5, a1, y + 0.6), p(R - 0.5, a, y + 0.6), 0, 0, 1, 1, 0.6); b.set({ layer: 'white', kind: G, color: '#2f9aa0' }); b.triangle([x, y + 0.42, z], p(R - 0.5, a1, y + 0.42), p(R - 0.5, a, y + 0.42), [0, 0], [1, 0], [1, 1]); }
  b.set({ layer: 'plaster', kind: M, color: '#fff6e4' }); b.cyl(x, y, z, 0.7, 0.5, 1.7, 10, { cap: false }); b.cyl(x, y + 1.7, z, 0.6, 1.9, 0.5, 14); b.set({ layer: 'white', kind: G, color: '#2f9aa0' }); b.cyl(x, y + 2.18, z, 1.7, 1.7, 0.04, 14);
  k.col.post(x, z, R, y + 1.2); return [x, y + 0.42, z] as P3;
}

/** Памятник: большой якорь на постаменте. */
export function anchor(k: Kit, x: number, z: number, yaw: number) {
  const y = k.h(x, z), b = k.ch.base(x, z), F = new Frame(x, z, yaw); b.set({ layer: 'plaza', kind: M, color: '#d9b8a4' }); k.lbox(b, F, 0, y - 0.3, 0, 5, 0.8, 5, { s0: 0.8 }); b.set({ layer: 'concrete', kind: M, color: '#8f8a80' }); k.lbox(b, F, 0, y + 0.5, 0, 3, 1.5, 3);
  b.set({ layer: 'white', kind: G, color: '#2c3f49' }); const o = y + 2; b.beam(F.v(0, o + 0.4, 0), F.v(0, o + 6.4, 0), 0.62); b.beam(F.v(-1.8, o + 5, 0), F.v(1.8, o + 5, 0), 0.4); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = ((i + 1) / 12) * TAU; b.beam(F.v(Math.cos(a) * 0.7, o + 7 + Math.sin(a) * 0.7, 0), F.v(Math.cos(c) * 0.7, o + 7 + Math.sin(c) * 0.7, 0), 0.26); }
  for (let i = 0; i < 10; i++) { const a = Math.PI + 0.35 + (i / 10) * (Math.PI - 0.7), c = Math.PI + 0.35 + ((i + 1) / 10) * (Math.PI - 0.7); b.beam(F.v(Math.cos(a) * 3, o + 3.4 + Math.sin(a) * 3, 0), F.v(Math.cos(c) * 3, o + 3.4 + Math.sin(c) * 3, 0), 0.52); } for (const s of [-1, 1]) { const q = 0.35; b.beam(F.v(s * Math.cos(q) * 3, o + 3.4 - Math.sin(q) * 3, 0), F.v(s * 3.3, o + 3.7, 0), 0.9, 0.4); }
  k.solid(F, 0, 0, 5, 5, y - 1, y + 2);
}

export function tvTower(k: Kit, x: number, z: number) {
  const y = k.h(x, z) - 0.5, b = k.ch.base(x, z); const H = 74; b.set({ layer: 'concrete', kind: M, color: '#e6e1d6' }); b.cyl(x, y, z, 5.5, 2.6, 14, 14, { cap: false, uv: [8, 3], s0: 0.7 }); b.cyl(x, y + 14, z, 2.6, 1.7, 26, 14, { cap: false, uv: [6, 5] });
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 8 }); b.cyl(x, y + 40, z, 3.4, 5.6, 2.2, 16, { cap: false, uv: [14, 1] }); b.cyl(x, y + 42.2, z, 5.6, 5.2, 2.6, 16, { uv: [14, 1] }); b.set({ layer: 'white', kind: M, color: '#ff5a3c' }); b.cyl(x, y + 44.8, z, 5.3, 2.2, 1.4, 16); for (let i = 0; i < 5; i++) { b.set({ layer: 'white', kind: G, color: i % 2 ? '#fbf8f0' : '#ff5a3c' }); b.cyl(x, y + 46.2 + i * 5.6, z, 1.1 - i * 0.18, 0.92 - i * 0.18, 5.6, 8, { cap: false }); }
  k.ch.at(x, z).spr.sprite(x, y + H + 0.4, z, 5, [1, 0.12, 0.08]); k.ch.at(x, z).spr.sprite(x, y + 46, z, 6, [0.9, 0.3, 0.2]); k.col.post(x, z, 5.2, y + 40);
}

/** Зонтики и лежаки. */
export function beach(k: Kit, x: number, z: number, cs: [string, string]) {
  const y = k.h(x, z), b = k.ch.near(x, z); b.set({ layer: 'white', kind: M, color: '#f4f1e8' }); b.beam([x, y - 0.2, z], [x, y + 2.3, z], 0.07);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, a1 = ((i + 1) / 8) * TAU, p = (q: number): P3 => [x + Math.cos(q) * 1.55, y + 1.95, z + Math.sin(q) * 1.55]; b.set({ layer: 'white', kind: M, color: cs[i % 2] }); b.triangle([x, y + 2.45, z], p(a1), p(a), [0, 0], [1, 0], [1, 1]); b.triangle([x, y + 2.42, z], p(a), p(a1), [0, 0], [1, 0], [1, 1], 0.6); }
  for (const s of [-1.3, 1.3]) { const yaw = rand(k.r, -0.2, 0.2), F = new Frame(x + s, z + 0.5, yaw), yy = k.h(x + s, z + 0.5); b.set({ layer: 'white', kind: M, color: '#fbf8f0' }); k.lbox(b, F, 0, yy + 0.26, 0.2, 0.66, 0.08, 1.4); b.quad(F.v(-0.33, yy + 0.34, -0.5), F.v(0.33, yy + 0.34, -0.5), F.v(0.33, yy + 0.8, -1.05), F.v(-0.33, yy + 0.8, -1.05)); b.set({ layer: 'white', kind: M, color: cs[0] }); k.lbox(b, F, 0, yy + 0.33, 0.3, 0.52, 0.03, 1.1); for (const q of [-0.4, 0.8]) k.lbox(b, F, 0, yy, q, 0.6, 0.27, 0.06); const [bx, bz] = F.p(0, -0.34); k.benches.push({ x: bx, z: bz, yaw, mode: 'lie', up: 0.36 }); }
}
export { CONT };

/** Портал автомобильного тоннеля: шоссе уходит в гору на краю карты. Лицом (+z) к городу. */
export function tunnel(k: Kit, F: Frame, y: number, W = 19, S = 12, D = 26) {
  const b = k.ch.base(F.x, F.z), H = 6.6;
  b.set({ layer: 'concrete', kind: M, color: '#d6cfc0' });
  for (const s of [-1, 1]) { k.lbox(b, F, s * (W / 2 + S / 2), y - 3, 0, S, 17, 3, { uv: 4, s0: 0.75, s1: 1 }); k.lbox(b, F, s * (W / 2 + 1.1), y - 1, 1.9, 1.6, H + 2.6, 1.2, { uv: 3 }); k.solid(F, s * (W / 2 + S / 2), 0, S, 3, y - 4, y + 14); k.solid(F, s * (W / 2 + 0.4), -D / 2, 0.8, D, y - 2, y + H); }
  k.lbox(b, F, 0, y + H, 0, W, 14 - H, 3, { uv: 4, bottom: true });
  b.set({ layer: 'white', kind: M, color: '#ff5a3c' }); k.lbox(b, F, 0, y + H + 1.5, 1.55, W + 5, 0.7, 0.3, { bottom: true });
  b.set({ layer: 'white', kind: M, color: '#fbf6ea' }); k.lbox(b, F, 0, y + H + 2.2, 1.55, W + 5, 0.24, 0.24);
  b.set({ layer: 'white', kind: M, color: '#20262a' });
  const A = (x: number, h: number, z: number) => F.v(x, y + h, z);
  b.quad(A(-W / 2, -0.2, -1.4), A(-W / 2, -0.2, -D), A(-W / 2, H, -D), A(-W / 2, H, -1.4)); b.quad(A(W / 2, -0.2, -D), A(W / 2, -0.2, -1.4), A(W / 2, H, -1.4), A(W / 2, H, -D)); b.quad(A(-W / 2, H, -D), A(W / 2, H, -D), A(W / 2, H, -1.4), A(-W / 2, H, -1.4));
  b.set({ layer: 'white', kind: M, color: '#05080a' }); b.quad(A(-W / 2, -0.3, -D), A(W / 2, -0.3, -D), A(W / 2, H, -D), A(-W / 2, H, -D));
  b.set({ layer: 'white', kind: KIND.neon, color: '#ffd9a0', seed: 0 }); for (let i = 0; i * 4.8 + 5 < D; i++) for (const s of [-1, 1]) k.lbox(b, F, s * W * 0.28, y + H - 0.12, -3 - i * 4.8, 0.5, 0.1, 2, { bottom: true });
  k.solid(F, 0, -D + 4, W, 1, y - 2, y + H);
}
