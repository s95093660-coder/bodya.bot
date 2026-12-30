// Генераторы жилой и коммерческой застройки.
import { pick, rand, randInt } from '../core/math';
import { SIGN, type LayerName } from './atlas';
import type { MeshBuilder } from './builder';
import { KIND } from './materials';
import { Frame, Kit } from './kit';
import { SURF } from './ground';

const PANEL = ['#e8d9bd', '#dfe3dc', '#e9c9a4', '#cdd9c4', '#e3bfa4', '#d5dbe0', '#ead9a8'];
const ACCENT = ['#3f9aa0', '#d9674a', '#e0a53c', '#5e87b0', '#7a9a55', '#c25e4a', '#f2efe6'];
const STALIN = ['#f0dcb4', '#eec49a', '#d9e0c2', '#bfd7d4', '#f3e6cd', '#e9b79c', '#e2cfd6'];
const ROOF = ['#a8543a', '#8d4a38', '#5f7f78', '#7a5a4a'];

/** Последовательности одинаковых тайлов объединяются в один квад. */
function runs<T>(n: number, f: (i: number) => T, cb: (v: T, a: number, b: number) => void) {
  let s = 0;
  for (let i = 1; i <= n; i++) if (i === n || f(i) !== f(s)) { cb(f(s), s, i); s = i; }
}
interface WallSpec { x0: number; z0: number; x1: number; z1: number; bays: number }
function facade(k: Kit, b: MeshBuilder, F: Frame, w: WallSpec, y0: number, y1: number, floors: number, color: string, seed: number, f: (i: number) => LayerName, s0 = 1, s1 = s0) {
  runs(w.bays, f, (layer, a, c) => {
    const t0 = a / w.bays, t1 = c / w.bays;
    b.set({ layer, kind: KIND.facade, color, seed: seed + a });
    k.lwall(b, F, w.x0 + (w.x1 - w.x0) * t0, w.z0 + (w.z1 - w.z0) * t0, w.x0 + (w.x1 - w.x0) * t1, w.z0 + (w.z1 - w.z0) * t1, y0, y1, c - a, floors, s0, s1);
  });
}
function flatRoof(k: Kit, F: Frame, w: number, d: number, y: number, color = '#ffffff', parapet = 0.7) {
  const b = k.ch.base(F.x, F.z);
  b.set({ layer: 'roofFelt', kind: KIND.matte, color: '#b9b6ae' });
  b.quad(F.v(-w / 2, y, d / 2), F.v(w / 2, y, d / 2), F.v(w / 2, y, -d / 2), F.v(-w / 2, y, -d / 2), 0, 0, w / 6, d / 6, 0.85);
  b.set({ layer: 'concrete', kind: KIND.matte, color });
  for (const [lx, lz, ww, dd] of [[0, d / 2 - 0.12, w, 0.3], [0, -d / 2 + 0.12, w, 0.3], [w / 2 - 0.12, 0, 0.3, d], [-w / 2 + 0.12, 0, 0.3, d]]) k.lbox(b, F, lx, y - 0.05, lz, ww + 0.1, parapet, dd + 0.02);
}
function rooftop(k: Kit, F: Frame, w: number, d: number, y: number) {
  const r = k.r, b = k.ch.near(F.x, F.z);
  const n = Math.max(1, Math.round(w / 16));
  for (let i = 0; i < n; i++) {
    const lx = (i + 0.5) * (w / n) - w / 2;
    b.set({ layer: 'concrete', kind: KIND.matte, color: '#c9c2b4' });
    k.lbox(b, F, lx, y, rand(r, -1.5, 1.5), 1.5, 1.5, 1.1);
    b.set({ layer: 'white', kind: KIND.matte, color: '#8b9296' });
    const ax = lx + rand(r, 2, 4), az = rand(r, -2, 2);
    b.beam(F.v(ax, y, az), F.v(ax, y + 3.4, az), 0.06); b.beam(F.v(ax - 0.8, y + 3, az), F.v(ax + 0.8, y + 3, az), 0.045); b.beam(F.v(ax - 0.5, y + 2.5, az), F.v(ax + 0.5, y + 2.5, az), 0.045);
  }
}
function acUnits(k: Kit, F: Frame, w: number, z: number, y: number, floors: number, fh: number, n: number) {
  const r = k.r, b = k.ch.near(F.x, F.z);
  for (let i = 0; i < n; i++) { b.set({ layer: 'white', kind: KIND.matte, color: '#eceae3' }); const lx = rand(r, -w / 2 + 1, w / 2 - 1); k.lbox(b, F, lx, y + fh * randInt(r, 1, floors - 1) + 0.35, z + 0.18, 0.8, 0.55, 0.36, { bottom: true }); }
}

/** Панельный дом. Лицевая сторона (+z) — на улицу, подъезды во дворе. */
export function panelBlock(k: Kit, x: number, z: number, yaw: number, bays: number, floors: number, o: { mosaic?: LayerName; color?: string; accent?: string } = {}) {
  const r = k.r, BW = 3.2, FH = 2.8, w = bays * BW, d = 12.4, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d);
  const b = k.ch.base(x, z), n = k.ch.near(x, z), color = o.color ?? pick(r, PANEL), acc = o.accent ?? pick(r, ACCENT), seed = randInt(r, 0, 200);
  const y = hi + 0.55, top = y + floors * FH, hw = w / 2, hd = d / 2;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#8f8b83' });
  k.lbox(b, F, 0, lo - 0.6, 0, w + 0.24, y - lo + 0.6, d + 0.24, { top: true, s0: 0.62, s1: 0.95 });
  const pat = floors > 6 ? ['panelB', 'L', 'panelA', 'panelA', 'L', 'panelB'] : ['panelA', 'L', 'panelB', 'panelB', 'L', 'panelA'];
  const front: WallSpec = { x0: -hw, z0: hd, x1: hw, z1: hd, bays }, back: WallSpec = { x0: hw, z0: -hd, x1: -hw, z1: -hd, bays };
  const fr = (i: number) => (pat[i % 6] === 'L' ? 'panelB' : pat[i % 6]) as LayerName;
  facade(k, b, F, front, y, y + FH, 1, color, seed, fr, 0.7, 1);
  facade(k, b, F, front, y + FH, top, floors - 1, color, seed, fr);
  for (let i = 0; i < bays; i++) if (pat[i % 6] === 'L') { // колонны лоджий
    const cx = -hw + (i + 0.5) * BW, ww = BW - 0.12, dep = 1.15, y0 = y + FH - 0.12;
    b.set({ layer: 'loggia', kind: KIND.facade, color: acc, seed: seed + i * 3 });
    k.lwall(b, F, cx - ww / 2, hd + dep, cx + ww / 2, hd + dep, y0, top, 1, floors - 1);
    b.set({ layer: 'panelBlank', kind: KIND.matte, color: acc });
    k.lwall(b, F, cx + ww / 2, hd + dep, cx + ww / 2, hd, y0, top, 0.4, floors - 1, 0.85); k.lwall(b, F, cx - ww / 2, hd, cx - ww / 2, hd + dep, y0, top, 0.4, floors - 1, 0.85);
    b.quad(F.v(cx - ww / 2, y0, hd), F.v(cx + ww / 2, y0, hd), F.v(cx + ww / 2, y0, hd + dep), F.v(cx - ww / 2, y0, hd + dep), 0, 0, 1, 0.4, 0.5);
    b.quad(F.v(cx - ww / 2, top, hd + dep), F.v(cx + ww / 2, top, hd + dep), F.v(cx + ww / 2, top, hd), F.v(cx - ww / 2, top, hd), 0, 0, 1, 0.4);
  }
  const bk = (i: number) => (i % 6 === 2 ? 'stair' : i % 3 === 1 ? 'panelA' : 'panelB') as LayerName;
  facade(k, b, F, back, y, y + FH, 1, color, seed + 50, (i) => (i % 6 === 2 ? 'entrance' : bk(i)), 0.7, 1);
  facade(k, b, F, back, y + FH, top, floors - 1, color, seed + 50, bk);
  for (let i = 2; i < bays; i += 6) { // козырёк, крыльцо, лавочка
    const cx = hw - (i + 0.5) * BW;
    n.set({ layer: 'concrete', kind: KIND.matte, color: '#cfc9bb' });
    k.lbox(n, F, cx, y + 2.45, -hd - 0.95, 3, 0.16, 1.9, { bottom: true });
    n.set({ layer: 'white', kind: KIND.matte, color: '#7b8488' }); for (const q of [-1.35, 1.35]) n.beam(F.v(cx + q, lo, -hd - 1.75), F.v(cx + q, y + 2.45, -hd - 1.75), 0.09);
    n.set({ layer: 'concrete', kind: KIND.matte, color: '#b3ada0' }); k.lbox(n, F, cx, lo - 0.3, -hd - 0.95, 2.6, y - lo + 0.32, 1.9);
    const [bx, bz] = F.p(cx + 3, -hd - 2.1); k.bench(bx, bz, yaw + Math.PI);
  }
  const ends = Math.round(d / 3.1);
  for (const s of [1, -1]) {
    const spec: WallSpec = s > 0 ? { x0: hw, z0: hd, x1: hw, z1: -hd, bays: ends } : { x0: -hw, z0: -hd, x1: -hw, z1: hd, bays: ends };
    facade(k, b, F, spec, y, y + FH, 1, color, seed + 90, () => 'panelBlank', 0.7, 1);
    facade(k, b, F, spec, y + FH, top, floors - 1, color, seed + 90, () => 'panelBlank');
  }
  if (o.mosaic) { // мозаика на торце — фирменная черта города
    const m = 10.6, y0 = floors > 6 ? top - m - 2 : y + 1.6, mh = Math.min(m, top - y0 - 0.7);
    for (const s of [1, -1]) {
      b.set({ layer: 'white', kind: KIND.matte, color: '#f3ead6' });
      k.lbox(b, F, s * (hw + 0.05), y0 - 0.25, 0, 0.14, mh + 0.5, m + 0.5);
      b.set({ layer: o.mosaic, kind: KIND.gloss, color: '#ffffff' });
      if (s > 0) k.lwall(b, F, hw + 0.14, m / 2, hw + 0.14, -m / 2, y0, y0 + mh); else k.lwall(b, F, -hw - 0.14, -m / 2, -hw - 0.14, m / 2, y0, y0 + mh);
    }
  }
  flatRoof(k, F, w, d, top + 0.1, color); rooftop(k, F, w, d, top + 0.1);
  acUnits(k, F, w, hd, y, floors, FH, Math.round(bays * 0.5));
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, top); k.footprint(F, w, d);
  return { F, w, d, y, top };
}

const SHOPS = ['ПРОДУКТЫ', 'АПТЕКА', 'КОФЕ', 'ЦВЕТЫ', 'ПЕКАРНЯ', 'ОДЕЖДА', 'ШАУРМА', 'РЕСТОРАН «ШТОРМ»'] as const;
/** Лавки, в которые можно попасть со двора. */
const BACK: Partial<Record<string, string>> = { 'ПРОДУКТЫ': 'Продуктовый', 'АПТЕКА': 'Аптека', 'ОДЕЖДА': 'Магазин одежды', 'ЦВЕТЫ': 'Цветочный' };
const AWN: [string, string][] = [['#ff5a3c', '#fff3e0'], ['#1f8f8a', '#f2fff9'], ['#e0a53c', '#fffaf0'], ['#7b2d5b', '#ffe6f1'], ['#2f5f8a', '#f0f7ff']];

/** Сталинка: рустованный низ с лавками, карниз, вальмовая крыша. */
export function stalinka(k: Kit, x: number, z: number, yaw: number, bays: number, floors: number, o: { shops?: boolean; tower?: number; color?: string; signs?: (keyof typeof SIGN)[] } = {}) {
  const r = k.r, BW = 3.5, FH = 3.45, w = bays * BW, d = 14, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d);
  const b = k.ch.base(x, z), n = k.ch.near(x, z), color = o.color ?? pick(r, STALIN), seed = randInt(r, 0, 200);
  const y = hi + 0.25, gh = 4.2, y1 = y + gh, y2 = y1 + (floors - 1) * FH, hw = w / 2, hd = d / 2, eb = 4;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#9a9284' }); k.lbox(b, F, 0, lo - 0.6, 0, w + 0.3, y - lo + 0.6, d + 0.3, { s0: 0.6, s1: 0.95 });
  const sides: [WallSpec, boolean][] = [[{ x0: -hw, z0: hd, x1: hw, z1: hd, bays }, true], [{ x0: hw, z0: hd, x1: hw, z1: -hd, bays: eb }, false], [{ x0: hw, z0: -hd, x1: -hw, z1: -hd, bays }, false], [{ x0: -hw, z0: -hd, x1: -hw, z1: hd, bays: eb }, false]];
  const shops = o.shops ?? true;
  sides.forEach(([s, street], q) => {
    facade(k, b, F, s, y, y1, 1, street && shops ? '#ffffff' : '#efe2cb', seed + q * 20, (i) => (street && shops ? (i % 4 === 1 ? 'shopdoor' : i % 4 === 3 ? 'stalinBase' : 'shopfront') : 'stalinBase'), 0.72, 1);
    facade(k, b, F, s, y1, y2 - FH, Math.max(1, floors - 2), color, seed + q * 20 + 5, () => 'stalin1');
    facade(k, b, F, s, y2 - FH, y2, 1, color, seed + q * 20 + 9, () => 'stalin2');
    b.set({ layer: 'stalinCornice', kind: KIND.matte, color }); k.lwall(b, F, s.x0, s.z0, s.x1, s.z1, y2, y2 + 1.25, s.bays / 2, 1);
  });
  b.set({ layer: 'plaster', kind: KIND.matte, color: '#fff6e4' });
  k.lbox(b, F, 0, y1 - 0.18, 0, w + 0.5, 0.36, d + 0.5, { bottom: true }); k.lbox(b, F, 0, y2 + 1.2, 0, w + 1.3, 0.34, d + 1.3, { bottom: true, s0: 0.85 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.lbox(b, F, sx * (hw - 0.15), y1, sz * (hd - 0.15), 0.75, y2 - y1 + 1.2, 0.75, { top: false });
  // крыша
  const ry = y2 + 1.5, rh = 3.1, ex = hw + 0.6, ez = hd + 0.6, rx = Math.max(hw - 5.5, 1);
  b.set({ layer: 'roofMetal', kind: KIND.matte, color: pick(r, ROOF) });
  const A = F.v(-ex, ry, ez), B = F.v(ex, ry, ez), C = F.v(ex, ry, -ez), D = F.v(-ex, ry, -ez), E = F.v(rx, ry + rh, 0), G = F.v(-rx, ry + rh, 0);
  b.quad(A, B, E, G, 0, 0, w / 3, 2); b.quad(C, D, G, E, 0, 0, w / 3, 2); b.triangle(B, C, E, [0, 0], [d / 3, 0], [d / 6, 2]); b.triangle(D, A, G, [0, 0], [d / 3, 0], [d / 6, 2]);
  n.set({ layer: 'brick', kind: KIND.matte, color: '#d8a88e' }); for (let i = 0; i < Math.max(1, bays / 5); i++) k.lbox(n, F, rand(r, -hw + 3, hw - 3), ry + 0.6, rand(r, -3, 3), 0.9, 2.6, 0.7);
  // балконы
  for (let i = 1; i < bays - 1; i += 3) for (let f = 0; f < floors - 2; f++) {
    const cx = -hw + (i + 0.5) * BW, by = y1 + f * FH + 0.1;
    n.set({ layer: 'plaster', kind: KIND.matte, color: '#fff6e4' }); k.lbox(n, F, cx, by, hd + 0.55, 2.8, 0.2, 1.1, { bottom: true, s0: 0.8 });
    n.set({ layer: 'white', kind: KIND.gloss, color: '#27383c' });
    for (const [a, c] of [[F.v(cx - 1.35, by + 1.05, hd + 1.05), F.v(cx + 1.35, by + 1.05, hd + 1.05)], [F.v(cx - 1.35, by + 1.05, hd), F.v(cx - 1.35, by + 1.05, hd + 1.05)], [F.v(cx + 1.35, by + 1.05, hd), F.v(cx + 1.35, by + 1.05, hd + 1.05)]] as const) n.beam(a as any, c as any, 0.06);
    for (let q = 0; q <= 8; q++) n.beam(F.v(cx - 1.35 + q * 0.3375, by + 0.15, hd + 1.05), F.v(cx - 1.35 + q * 0.3375, by + 1.05, hd + 1.05), 0.035);
  }
  if (shops) {
    const list = o.signs ?? [];
    let si = 0;
    for (let i = 0; i + 2 < bays; i += 4) {
      const cx = -hw + (i + 1.5) * BW, nm = list[si++] ?? pick(r, SHOPS), [c1, c2] = pick(r, AWN);
      k.sign(n, F, cx, y + 3.15, hd + 0.05, 3.7, SIGN[nm]);
      k.awning(n, F, cx - BW * 1.45, cx + BW * 1.45, y + 3.05, hd + 0.02, 1.25, c1, c2);
      const [ex, ez] = F.p(cx, hd + 2.7); k.fronts.push({ name: nm, x: ex, z: ez, yaw });
      { // крыльцо: ступени от тротуара до двери
        const [gx, gz] = F.p(cx, hd + 1.1), rise = y - k.h(gx, gz), N = Math.max(1, Math.round(rise / 0.2)); n.set({ layer: 'concrete', kind: KIND.matte, color: '#d3cab9' }); for (let q = 0; q < N; q++) k.lbox(n, F, cx, y - rise - 0.25, hd + 0.15 + 0.28 * (N - q) * 0.5, 3.1, rise * ((q + 1) / N) + 0.25 - 0.02, 0.28 * (N - q) + 0.02, { s0: 0.8 });
      }
      if (BACK[nm]) { // чёрный ход со двора
        const [qx, qz] = F.p(cx, -hd - 1.3); n.set({ layer: 'white', kind: KIND.matte, color: '#3b464c' }); k.lbox(n, F, cx, y - 0.1, -hd - 0.05, 1.5, 2.5, 0.16); n.set({ layer: 'garageDoor', kind: KIND.matte, color: '#8fa0a6' }); k.lwall(n, F, cx + 0.6, -hd - 0.14, cx - 0.6, -hd - 0.14, y, y + 2.25, 0.35, 0.6, 0.85, 1); n.set({ layer: 'white', kind: KIND.lamp, color: '#ffe0a8' }); k.lbox(n, F, cx, y + 2.6, -hd - 0.22, 0.5, 0.14, 0.24); k.ch.at(qx, qz).pool.pool(qx, qz, k.h, 4.2, [0.5, 0.36, 0.2]); k.targets.push({ x: qx, z: qz, yaw: yaw + Math.PI, k: 1, name: BACK[nm]! });
      }
    }
  }
  if (o.tower) { // угловая башенка
    const tx = o.tower * (hw - 3), ty = y2 + 1.4;
    b.set({ layer: 'stalin2', kind: KIND.facade, color, seed: seed + 77 }); const [px, pz] = F.p(tx, hd - 3.2); b.box(px, ty, pz, 6.2, 4.2, 6.2, yaw, { uv: 3.1, top: false });
    b.set({ layer: 'plaster', kind: KIND.matte, color: '#fff6e4' }); b.box(px, ty + 4.2, pz, 7.2, 0.4, 7.2, yaw, { bottom: true });
    b.set({ layer: 'roofMetal', kind: KIND.gloss, color: '#5f7f78' }); b.cyl(px, ty + 4.6, pz, 4.6, 0.9, 3.4, 8, { uv: [6, 1] }); b.cyl(px, ty + 8, pz, 0.7, 0.05, 4.4, 6, { uv: [1, 1] });
    b.set({ layer: 'white', kind: KIND.gloss, color: '#ffcf6a' }); b.blob(px, ty + 12.4, pz, 0.35, 0.35, 0.35, 6, 4, { s0: 0.9, s1: 1.1 });
  }
  k.solid(F, 0, 0, w + 0.3, d + 0.3, lo - 1, y2 + 1.5); k.footprint(F, w, d);
  return { F, w, d, y, top: y2 };
}

const MOD: [string, string][] = [['#f3f1ec', '#ff7a55'], ['#eef1f0', '#2aa39c'], ['#f4eee2', '#d99a3c'], ['#e6eaec', '#48708f']];
/** Современная башня. */
export function tower(k: Kit, x: number, z: number, yaw: number, bx: number, bz: number, floors: number, o: { lobby?: keyof typeof SIGN; mural?: LayerName } = {}) {
  const r = k.r, BW = 3.4, FH = 3.05, w = bx * BW, d = bz * BW, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d);
  const b = k.ch.base(x, z), n = k.ch.near(x, z), [c1, c2] = pick(r, MOD), seed = randInt(r, 0, 200), hw = w / 2, hd = d / 2;
  const y = hi + 0.2, gh = 4.4, y1 = y + gh, top = y1 + floors * FH;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#7d7a74' }); k.lbox(b, F, 0, lo - 0.6, 0, w + 0.2, y - lo + 0.6, d + 0.2, { s0: 0.6 });
  const sides: WallSpec[] = [{ x0: -hw, z0: hd, x1: hw, z1: hd, bays: bx }, { x0: hw, z0: hd, x1: hw, z1: -hd, bays: bz }, { x0: hw, z0: -hd, x1: -hw, z1: -hd, bays: bx }, { x0: -hw, z0: -hd, x1: -hw, z1: hd, bays: bz }];
  sides.forEach((s, q) => {
    facade(k, b, F, s, y, y1, 1, '#ffffff', seed + q, (i) => (i === (s.bays >> 1) ? 'shopdoor' : 'curtain'), 0.8, 1);
    facade(k, b, F, s, y1, top, floors, c1, seed + q * 30, (i) => (q % 2 === 0 ? (i === 0 || i === s.bays - 1 ? 'modern1' : i % 2 ? 'modern2' : 'modern1') : i % 3 === 1 ? 'modern2' : 'modern1'));
  });
  b.set({ layer: 'white', kind: KIND.matte, color: c2 });
  for (const sx of [-1, 1]) { k.lbox(b, F, sx * (hw + 0.12), y1, 0, 0.34, top - y1 + 2.2, 3.4); k.lbox(b, F, sx * (hw - BW), y1, hd + 0.12, 0.5, top - y1 + 1.1, 0.36); }
  b.set({ layer: 'white', kind: KIND.matte, color: '#f6f4ee' }); k.lbox(b, F, 0, y1 - 0.25, 0, w + 1.6, 0.4, d + 1.6, { bottom: true, s0: 0.8 });
  flatRoof(k, F, w, d, top, c1, 1.1);
  b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: seed + 99 }); k.lbox(b, F, 0, top, 0, w * 0.52, 3.1, d * 0.5, { uv: 3, top: false });
  b.set({ layer: 'white', kind: KIND.matte, color: c2 }); k.lbox(b, F, 0, top + 3.1, 0, w * 0.6, 0.35, d * 0.58, { bottom: true });
  b.set({ layer: 'white', kind: KIND.neon, color: c2, seed: seed }); k.lbox(b, F, 0, top + 1.1, hd + 0.06, w * 0.96, 0.12, 0.08); k.lbox(b, F, 0, top + 1.1, -hd - 0.06, w * 0.96, 0.12, 0.08);
  if (o.lobby) k.sign(n, F, 0, y1 + 0.2, hd + 0.9, 6.4, SIGN[o.lobby]);
  if (o.mural) { b.set({ layer: o.mural, kind: KIND.matte, color: '#ffffff' }); const m = Math.min(d - 0.6, 12); k.lwall(b, F, hw + 0.31, m / 2, hw + 0.31, -m / 2, y1 + 0.4, y1 + 0.4 + m * 1.15); k.lwall(b, F, -hw - 0.31, -m / 2, -hw - 0.31, m / 2, y1 + 0.4, y1 + 0.4 + m * 1.15); }
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, top); k.footprint(F, w, d);
  return { F, w, d, y, top };
}

/** Частный дом с двором, забором и садом. */
export function house(k: Kit, x: number, z: number, yaw: number, lotW: number, lotD: number, rich = false) {
  const r = k.r, F = new Frame(x, z, yaw), w = rand(r, 8, 10.4), d = rand(r, 7.4, 9), two = r() < 0.42, H = two ? 5.7 : 3.1;
  const lz = lotD / 2 - 5.5 - d / 2, lx = rand(r, -1, 1) * Math.max(0, lotW / 2 - w / 2 - 3.6), [hx, hz] = F.p(lx, lz), G = new Frame(hx, hz, yaw), { lo, hi } = k.span(G, w, d);
  const b = k.ch.base(x, z), n = k.ch.near(x, z), y = hi + 0.4, brick = r() < 0.3, color = brick ? '#f0d8c8' : pick(r, ['#f4e6c8', '#cfe3dd', '#f1cfae', '#dfe6d0', '#f6f2e6', '#c9dbe6']), seed = randInt(r, 0, 200), hw = w / 2, hd = d / 2;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#97908a' }); k.lbox(b, G, 0, lo - 0.5, 0, w + 0.2, y - lo + 0.5, d + 0.2, { s0: 0.6 });
  const wl: LayerName = brick ? 'brickWin' : 'houseWin', sl: LayerName = brick ? 'brick' : 'siding';
  const specs: WallSpec[] = [{ x0: -hw, z0: hd, x1: hw, z1: hd, bays: 3 }, { x0: hw, z0: hd, x1: hw, z1: -hd, bays: 2 }, { x0: hw, z0: -hd, x1: -hw, z1: -hd, bays: 3 }, { x0: -hw, z0: -hd, x1: -hw, z1: hd, bays: 2 }];
  specs.forEach((s, q) => { facade(k, b, G, s, y, y + H / (two ? 2 : 1), 1, color, seed + q * 9, (i) => (q === 0 && i === 1 ? 'houseDoor' : wl), 0.74, 1); if (two) facade(k, b, G, s, y + H / 2, y + H, 1, color, seed + q * 9 + 4, () => wl); });
  const e = 0.55, rh = rand(r, 2.2, 3), ry = y + H - 0.08;
  b.set({ layer: r() < 0.72 ? 'roofTile' : 'roofMetal', kind: KIND.matte, color: r() < 0.72 ? '#ffffff' : pick(r, ROOF) });
  const A = G.v(-hw - e, ry - 0.25, hd + e), B = G.v(hw + e, ry - 0.25, hd + e), C = G.v(hw + e, ry - 0.25, -hd - e), D = G.v(-hw - e, ry - 0.25, -hd - e), R0 = G.v(-hw - e, ry + rh, 0), R1 = G.v(hw + e, ry + rh, 0);
  b.quad(A, B, R1, R0, 0, 0, w / 2.4, 2); b.quad(C, D, R0, R1, 0, 0, w / 2.4, 2);
  b.set({ layer: 'white', kind: KIND.matte, color: '#8a5a44' }); b.quad(B, A, R0, R1, 0, 0, 1, 1, 0.4); b.quad(D, C, R1, R0, 0, 0, 1, 1, 0.4);
  b.set({ layer: sl, kind: KIND.matte, color }); const gy = ry + rh * (1 - 0) - 0.05;
  b.triangle(G.v(hw, y + H - 0.02, hd), G.v(hw, y + H - 0.02, -hd), G.v(hw, gy, 0), [0, 0], [2, 0], [1, 1]); b.triangle(G.v(-hw, y + H - 0.02, -hd), G.v(-hw, y + H - 0.02, hd), G.v(-hw, gy, 0), [0, 0], [2, 0], [1, 1]);
  n.set({ layer: 'brick', kind: KIND.matte, color: '#d8a88e' }); k.lbox(n, G, hw * 0.5, ry + rh * 0.35, -hd * 0.35, 0.7, rh, 0.6);
  n.set({ layer: 'wood', kind: KIND.matte, color: '#d9a066' }); k.lbox(n, G, 0, lo - 0.1, hd + 0.9, 3, y - lo + 0.1, 1.8); for (const q of [-1.35, 1.35]) n.beam(G.v(q, y, hd + 1.65), G.v(q, y + 2.35, hd + 1.65), 0.12);
  n.set({ layer: 'roofMetal', kind: KIND.matte, color: '#a8543a' }); n.quad(G.v(-1.7, y + 2.3, hd + 1.95), G.v(1.7, y + 2.3, hd + 1.95), G.v(1.7, y + 2.85, hd), G.v(-1.7, y + 2.85, hd)); n.quad(G.v(1.7, y + 2.27, hd + 1.95), G.v(-1.7, y + 2.27, hd + 1.95), G.v(-1.7, y + 2.82, hd), G.v(1.7, y + 2.82, hd), 0, 0, 1, 1, 0.5);
  k.solid(G, 0, 0, w + 0.2, d + 0.2, lo - 1, y + H + rh); k.footprint(G, w, d);
  // забор с проёмом под ворота
  const fw = lotW / 2 - 0.2, fd = lotD / 2 - 0.3, fc = pick(r, ['#c98d5a', '#5f8f6a', '#8a5a44', '#dfe2de', '#4f7f94']), gx = lx > 0 ? -fw * 0.55 : fw * 0.55, P = (a: number, c: number) => F.p(a, c);
  const seg = (a: [number, number], c: [number, number], h = 1.7) => k.fence(a[0], a[1], c[0], c[1], h, 'picket', fc);
  seg(P(-fw, fd), P(gx - 1.9, fd)); seg(P(gx + 1.9, fd), P(fw, fd)); seg(P(fw, fd), P(fw, -fd)); seg(P(-fw, -fd), P(-fw, fd)); seg(P(fw, -fd), P(-fw, -fd));
  k.pad(F, gx, fd - 3.2, 3.4, 6.6, 'gravel', SURF.dirt, { lift: 0.04 });
  for (let i = 0; i < 4; i++) { const tx = rand(r, -fw + 2, fw - 2), tz = rand(r, -fd + 2, lz - hd - 1.5); const [wx, wz] = P(tx, tz); if (k.col.free(wx, wz, 1.2)) k.tree(wx, wz, rand(r, 0.7, 0.95), pick(r, ['olive', 'linden', 'olive', 'oak'] as const)); }
  for (let i = 0; i < 5; i++) { const [wx, wz] = P(rand(r, -fw + 1, fw - 1), fd - rand(r, 0.7, 1.6)); if (k.col.free(wx, wz, 0.5)) k.bush(wx, wz, rand(r, 0.6, 1)); }
  { const [ex, ez] = G.p(0, hd + 2.5); k.targets.push({ x: ex, z: ez, yaw, k: rich ? 2 : 0, name: rich ? 'Коттедж' : 'Дача' }); }
  return { F, G, w, d };
}

/** Одноэтажный павильон с вывеской. */
export function shop(k: Kit, x: number, z: number, yaw: number, bays: number, name: keyof typeof SIGN, color = '#f2ede2', trim = '#ff5a3c') {
  const w = bays * 3.2, d = 9, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d), b = k.ch.base(x, z), y = hi + 0.12, H = 4, hw = w / 2, hd = d / 2;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#8a857c' }); k.lbox(b, F, 0, lo - 0.5, 0, w + 0.3, y - lo + 0.5, d + 0.3, { s0: 0.6 });
  facade(k, b, F, { x0: -hw, z0: hd, x1: hw, z1: hd, bays }, y, y + 3, 1, '#ffffff', 11, (i) => (i === bays >> 1 ? 'shopdoor' : 'shopfront'), 0.85, 1);
  b.set({ layer: 'plaster', kind: KIND.matte, color }); k.lwall(b, F, -hw, hd, hw, hd, y + 3, y + H, bays, 0.3); k.lwall(b, F, hw, hd, hw, -hd, y, y + H, 3, 1, 0.75, 1); k.lwall(b, F, hw, -hd, -hw, -hd, y, y + H, bays, 1, 0.75, 1); k.lwall(b, F, -hw, -hd, -hw, hd, y, y + H, 3, 1, 0.75, 1);
  b.set({ layer: 'white', kind: KIND.matte, color: trim }); k.lbox(b, F, 0, y + H, 0, w + 0.5, 0.35, d + 0.5, { bottom: true });
  k.sign(b, F, 0, y + 3.02, hd + 0.06, Math.min(w * 0.62, 7.4), SIGN[name]);
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, y + H); k.footprint(F, w, d);
  return { F, w, d, y };
}

/** Уличный киоск. */
export function kiosk(k: Kit, x: number, z: number, yaw: number, name: keyof typeof SIGN, c1: string, c2: string) {
  const F = new Frame(x, z, yaw), y = k.h(x, z), b = k.ch.base(x, z);
  b.set({ layer: 'corrugated', kind: KIND.matte, color: c1 }); k.lbox(b, F, 0, y - 0.1, 0, 3.6, 2.7, 2.4, { s0: 0.8, s1: 1 });
  b.set({ layer: 'shopfront', kind: KIND.facade, color: '#ffffff', seed: 8 }); k.lwall(b, F, -1.55, 1.22, 1.55, 1.22, y + 0.85, y + 2.2);
  b.set({ layer: 'white', kind: KIND.matte, color: c2 }); k.lbox(b, F, 0, y + 2.6, 0, 4, 0.16, 2.9, { bottom: true });
  b.set({ layer: 'wood', kind: KIND.matte, color: '#d9a066' }); k.lbox(b, F, 0, y + 0.8, 1.42, 3.2, 0.08, 0.5);
  k.awning(k.ch.near(x, z), F, -1.7, 1.7, y + 2.55, 1.2, 1.1, c1, '#fff6e4'); k.sign(b, F, 0, y + 2.75, 1.1, 3.3, SIGN[name]);
  k.solid(F, 0, 0, 3.6, 2.4, y - 1, y + 2.8); k.footprint(F, 3.6, 2.4);
  return F;
}

/** Склад с воротами. */
export function warehouse(k: Kit, x: number, z: number, yaw: number, w: number, d: number, color: string, o: { h?: number; doors?: number; sign?: keyof typeof SIGN } = {}) {
  const F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d), b = k.ch.base(x, z), y = hi + 0.1, H = o.h ?? 7, hw = w / 2, hd = d / 2;
  b.set({ layer: 'corrugated', kind: KIND.matte, color });
  k.lwall(b, F, -hw, hd, hw, hd, lo - 0.4, y + H, w / 4, 1, 0.68, 1); k.lwall(b, F, hw, hd, hw, -hd, lo - 0.4, y + H, d / 4, 1, 0.68, 1); k.lwall(b, F, hw, -hd, -hw, -hd, lo - 0.4, y + H, w / 4, 1, 0.68, 1); k.lwall(b, F, -hw, -hd, -hw, hd, lo - 0.4, y + H, d / 4, 1, 0.68, 1);
  const rh = d * 0.13; b.triangle(F.v(hw, y + H, hd), F.v(hw, y + H, -hd), F.v(hw, y + H + rh, 0), [0, 0], [4, 0], [2, 1]); b.triangle(F.v(-hw, y + H, -hd), F.v(-hw, y + H, hd), F.v(-hw, y + H + rh, 0), [0, 0], [4, 0], [2, 1]);
  b.set({ layer: 'roofMetal', kind: KIND.gloss, color: '#9aa7a8' }); b.quad(F.v(-hw - 0.4, y + H - 0.1, hd + 0.5), F.v(hw + 0.4, y + H - 0.1, hd + 0.5), F.v(hw + 0.4, y + H + rh, 0), F.v(-hw - 0.4, y + H + rh, 0), 0, 0, w / 4, 2); b.quad(F.v(hw + 0.4, y + H - 0.1, -hd - 0.5), F.v(-hw - 0.4, y + H - 0.1, -hd - 0.5), F.v(-hw - 0.4, y + H + rh, 0), F.v(hw + 0.4, y + H + rh, 0), 0, 0, w / 4, 2);
  const n = o.doors ?? Math.max(1, Math.round(w / 12));
  for (let i = 0; i < n; i++) { const cx = (i + 0.5) * (w / n) - hw; b.set({ layer: 'garageDoor', kind: KIND.matte, color: '#cfd6d4' }); k.lwall(b, F, cx - 2.4, hd + 0.06, cx + 2.4, hd + 0.06, y - 0.05, y + 4.6, 1, 1, 0.85, 1); b.set({ layer: 'hatch', kind: KIND.matte, color: '#ffffff' }); k.lbox(b, F, cx, y + 4.6, hd + 0.2, 5.2, 0.3, 0.4, { bottom: true, uv: 1.2 }); }
  if (o.sign) k.sign(b, F, 0, y + H - 1.9, hd + 0.1, 8, SIGN[o.sign]);
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, y + H); k.footprint(F, w, d);
  return { F, w, d, y };
}

/** Ряд кирпичных гаражей. Возвращает рамку, чтобы повесить номер на нужный бокс. */
export function garageRow(k: Kit, x: number, z: number, yaw: number, n: number, special = -1) {
  const r = k.r, BW = 3.7, w = n * BW, d = 6.2, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d), b = k.ch.base(x, z), y = hi + 0.05, H = 2.9, hw = w / 2, hd = d / 2, cs = ['#5f7f94', '#8a5a44', '#5f8f6a', '#b0793f', '#7d8488', '#a04a38'];
  for (let i = 0; i < n; i++) { b.set({ layer: 'garageDoor', kind: KIND.matte, color: i === special ? '#ff7a45' : pick(r, cs) }); k.lwall(b, F, -hw + i * BW, hd, -hw + (i + 1) * BW, hd, lo - 0.1, y + H, 1, 1, 0.75, 1); }
  b.set({ layer: 'brick', kind: KIND.matte, color: '#d9b09a' }); k.lwall(b, F, hw, hd, hw, -hd, lo - 0.3, y + H, 2, 1, 0.68, 1); k.lwall(b, F, hw, -hd, -hw, -hd, lo - 0.3, y + H, w / 3.2, 1, 0.68, 1); k.lwall(b, F, -hw, -hd, -hw, hd, lo - 0.3, y + H, 2, 1, 0.68, 1);
  b.set({ layer: 'roofFelt', kind: KIND.matte, color: '#a9a49a' }); k.lbox(b, F, 0, y + H, 0, w + 0.5, 0.22, d + 0.6, { bottom: true, uv: 5 });
  if (special >= 0) k.sign(b, F, -hw + (special + 0.5) * BW, y + 2.35, hd + 0.02, 2.6, SIGN['ГАРАЖ №17']);
  k.solid(F, 0, 0, w, d, lo - 1, y + H); k.footprint(F, w, d);
  return { F, w, d, y, slot: (i: number, off = 4) => F.p(-hw + (i + 0.5) * BW, hd + off) };
}
