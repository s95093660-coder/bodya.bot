// Генераторы жилой и коммерческой застройки.
import { pick, rand, randInt } from '../core/math';
import { SIGN, type LayerName } from './atlas';
import type { MeshBuilder } from './builder';
import { KIND } from './materials';
import { Frame, Kit } from './kit';
import { SURF } from './ground';
import { shopSeed } from './surfaces';
import { type Decor, dress, inside, storefront, type SignName } from './decor';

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
function facade(k: Kit, b: MeshBuilder, F: Frame, w: WallSpec, y0: number, y1: number, floors: number, color: string, seed: number, f: (i: number) => LayerName, s0 = 1, s1 = s0, sd?: (i: number, layer: LayerName) => number) {
  runs(w.bays, f, (layer, a, c) => {
    const t0 = a / w.bays, t1 = c / w.bays;
    b.set({ layer, kind: KIND.facade, color, seed: sd ? sd(a, layer) : (seed + a) % 240 });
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
/** Панельный дом обжит: сплит-системы, тарелки, самодельное остекление, бельё, жёлтая газовая труба и покрышки-клумбы у подъездов. */
function dressPanel(D: Decor, o: { w: number; d: number; bays: number; floors: number; BW: number; FH: number; y: number; top: number; lo: number; acc: string; pat: string[] }) {
  const { w, d, bays, floors, BW, FH, y, top } = o, hw = w / 2, hd = d / 2, r = D.r, k = D.k, b = D.b, A = D.wall(-hw, hd, hw, hd), B = D.wall(hw, -hd, -hw, -hd), W = (t: string) => (t === 'panelA' ? 1.58 : t === 'panelB' ? 2.2 : 0);
  A.windows({ L: w, bays, y, fh: FH, floors, w: 0, h: 1.18, sill: 0.9, wide: (i) => W(o.pat[i % 6]), trim: '#e6e8e6', style: 'plain', ac: 0.24, dish: 0.07, flowers: 0.05 });
  B.windows({ L: w, bays, y, fh: FH, floors, w: 0, h: 1.18, sill: 0.9, wide: (i) => (i % 6 === 2 ? 0 : W(i % 3 === 1 ? 'panelA' : 'panelB')), trim: '#e6e8e6', style: 'plain', ac: 0.16, dish: 0.09, flowers: 0.05 });
  for (let i = 0; i < bays; i++) if (o.pat[i % 6] === 'L') for (let f = 1; f < floors; f++) {
    const cx = -hw + (i + 0.5) * BW, by = y + f * FH, ww = BW - 0.12, z = 1.15, q = r();
    if (q < 0.42) { b.set({ layer: 'loggia', kind: KIND.facade, color: pick(r, ['#f4f2ec', '#d9d2c2', '#9fb3b8', '#c9a98a', '#e8dcc0', '#7f8f8a', '#b9c7cf']), seed: randInt(r, 0, 230) }); k.lwall(b, D.F, cx - ww / 2, hd + z + 0.04, cx + ww / 2, hd + z + 0.04, by - 0.02, by + FH - 0.06, 1, 1); }
    if (r() < 0.2) { for (const s of [-1.25, 1.25]) A.beam([cx + s, by + 1.32, z], [cx + s, by + 1.36, z + 0.55], 0.03, '#7d8486'); A.laundry(cx - 1.25, cx + 1.25, by + 1.36, z + 0.5, 0.9); } else if (r() < 0.16) A.flowerBox(cx, by + 1.02, z + 0.16, 2.2); else if (r() < 0.12) A.at(0, z).dish(cx + 0.8, by + 1.5);
  }
  // газ по фасаду во дворе и водостоки по углам
  const gy = y + 2.62, yl = '#e2b63c'; let from = -hw + 0.4; for (let i = 2; i <= bays + 6; i += 6) { const cx = i < bays ? -hw + (i + 0.5) * BW : hw + 2, to = Math.min(hw - 0.4, cx - 2); if (to > from) { B.beam([from, gy, 0.12], [to, gy, 0.12], 0.06, yl); for (let x = from + 1.6; x < to; x += BW) B.beam([x, gy, 0.12], [x, gy + 0.55, 0.12], 0.045, yl); } from = cx + 2; }
  for (const s of [-1, 1]) { A.pipe(s * (hw - 0.22), o.lo, top + 0.1, '#aeb3b0'); B.pipe(s * (hw - 0.22), o.lo, top + 0.1, '#aeb3b0'); }
  for (let i = 2; i < bays; i += 6) { // подъезд: фонарь, домофон, доска объявлений, клумбы
    const cx = -hw + (i + 0.5) * BW, X = -cx; B.lamp(cx, y + 2.3, 0.35, 0.1, '#ffe1ad', [1, 0.74, 0.44], 1, 6); B.box(cx + 0.98, y + 1.2, 0.05, 0.16, 0.3, 0.06, '#3a4448'); B.box(cx - 1.25, y + 1.15, 0.05, 0.7, 0.5, 0.05, '#7a5a3c', { layer: 'wood' }); for (let q = 0; q < 5; q++) B.box(cx - 1.48 + (q % 3) * 0.2, y + 1.2 + (q > 2 ? 0.22 : 0), 0.085, 0.15, 0.19, 0.01, pick(r, ['#ffffff', '#fff2b8', '#cfe6f2']));
    const cs = ['#e8486a', '#3f9aa0', '#ffc44d', '#f4f1e8', '#7a9a55']; for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const lx = X + s * (2.7 + q * 1.15), lz = -hd - 1.35; if (D.free(lx, lz, 0.1)) D.tyre(lx, lz, cs[(q + i + (s > 0 ? 2 : 0)) % 5]); }
  }
  // машинное отделение лифта и вентиляция
  if (floors > 6) for (let i = 2; i < bays; i += 6) { const X = -(-hw + (i + 0.5) * BW); D.box(X, top, -1.5, 3.4, 2.7, 4.4, '#d9d3c4', { layer: 'panelBlank', s0: 0.85 }); D.box(X, top + 2.7, -1.5, 3.8, 0.18, 4.8, '#a9a49a', { layer: 'concrete', bottom: true }); D.box(X, top + 0.1, 0.73, 0.9, 2, 0.06, '#5f7f8a'); }
  for (let i = 0; i < bays / 4; i++) D.cyl(rand(r, -hw + 1, hw - 1), top + 0.1, rand(r, -hd + 1.5, hd - 1.5), 0.28, 0.28, 0.9, '#c9c4b8', 8), D.cyl(rand(r, -hw + 1, hw - 1), top + 0.1, rand(r, -hd + 1.5, hd - 1.5), 0.2, 0.2, 1.2, '#b3b8b8', 8);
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
  dress(k, F, w / 2, 105, (D) => dressPanel(D, { w, d, bays, floors, BW, FH, y, top, lo, acc, pat }));
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, top); k.footprint(F, w, d);
  return { F, w, d, y, top };
}

const SHOPS = ['ПРОДУКТЫ', 'АПТЕКА', 'КОФЕ', 'ЦВЕТЫ', 'ПЕКАРНЯ', 'ОДЕЖДА', 'ШАУРМА', 'РЕСТОРАН «ШТОРМ»', 'БАРБЕРШОП', 'СВЯЗЬ', 'ПИЦЦА', 'КАФЕ «ЧАЙКА»', 'СУВЕНИРЫ', 'СТОЛОВАЯ №5'] as const;
/** Лавки, в которые можно попасть со двора. */
const BACK: Partial<Record<string, string>> = { 'ПРОДУКТЫ': 'Продуктовый', 'АПТЕКА': 'Аптека', 'ОДЕЖДА': 'Магазин одежды', 'ЦВЕТЫ': 'Цветочный' };
const AWN: [string, string][] = [['#ff5a3c', '#fff3e0'], ['#1f8f8a', '#f2fff9'], ['#e0a53c', '#fffaf0'], ['#7b2d5b', '#ffe6f1'], ['#2f5f8a', '#f0f7ff']];

/** Лепнина и балконы старого города: наличники, фронтоны, сухарики под карнизом, цветы на перилах, слуховые окна. */
function dressStalin(D: Decor, o: { w: number; d: number; bays: number; eb: number; floors: number; BW: number; FH: number; y: number; y1: number; y2: number; ry: number; rh: number; lo: number; color: string; tower: number }) {
  const { w, d, bays, eb, floors, BW, FH, y, y1, y2, ry, rh } = o, hw = w / 2, hd = d / 2, r = D.r, T = '#fff6e4', mid = Math.max(1, floors - 2), bal = (i: number) => i >= 1 && i < bays - 1 && (i - 1) % 3 === 0;
  const walls = [[D.wall(-hw, hd, hw, hd), w, bays, true], [D.wall(hw, hd, hw, -hd), d, eb, true], [D.wall(-hw, -hd, -hw, hd), d, eb, true], [D.wall(hw, -hd, -hw, -hd), w, bays, false]] as [Decor, number, number, boolean][];
  walls.forEach(([A, L, n, face], q) => {
    A.windows({ L, bays: n, y: y1, fh: FH, floors: mid, w: 1.31, h: 1.97, sill: 0.73, trim: T, style: face ? 'classic' : 'plain', ac: face ? 0.03 : 0.12, dish: face ? 0 : 0.05, flowers: face ? 0.14 : 0.04, skip: q ? undefined : (i) => bal(i) });
    A.windows({ L, bays: n, y: y2 - FH, fh: FH, floors: 1, w: 1.26, h: 2.2, sill: 0.65, trim: T, style: 'plain', flowers: face ? 0.12 : 0 }); if (!face) return;
    A.box(0, y2 - FH - 0.14, 0.09, L + 0.2, 0.2, 0.2, T, { bottom: true, s0: 0.8 }); for (let x = -L / 2 + 0.3; x < L / 2; x += 0.62) A.box(x, y2 + 0.9, 0.2, 0.24, 0.26, 0.36, T, { bottom: true, top: false, s0: 0.8 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let q = 0, yy = y1 + 0.3; yy < y2 - 0.3; q++, yy += 0.52) D.box(sx * (hw - 0.15), yy, sz * (hd - 0.15), q % 2 ? 0.98 : 0.84, 0.44, q % 2 ? 0.84 : 0.98, T, { layer: 'plaster', s0: 0.92 });
  const A = walls[0][0], C = walls[3][0];
  for (let i = 1; i < bays - 1; i += 3) for (let f = 0; f < floors - 2; f++) {
    const cx = -hw + (i + 0.5) * BW, by = y1 + f * FH + 0.1; for (const s of [-0.95, 0.95]) { A.box(cx + s, by - 0.2, 0.42, 0.18, 0.2, 0.84, T, { bottom: true }); A.box(cx + s, by - 0.46, 0.2, 0.18, 0.28, 0.4, T, { bottom: true }); }
    if (r() < 0.62) for (const s of [-1, 1]) if (r() < 0.8) A.flowerBox(cx + s * 0.68, by + 0.86, 1.2, 1.22); if (r() < 0.14) A.laundry(cx - 1.1, cx + 1.1, by + 1.75, 0.9, 0.8); if (r() < 0.4) A.pot(cx + (r() < 0.5 ? -1 : 1) * 1.05, 0.6, by + 0.24, 0.7, 'laurel');
  }
  for (const x of [-hw + 0.72, hw - 0.72]) { A.pipe(x, o.lo, y2 + 1.1, '#cdbfa2'); C.pipe(x, o.lo, y2 + 1.1, '#cdbfa2'); } for (let x = BW * 4; x < w - 4; x += BW * 5) C.pipe(-hw + x, o.lo, y2 + 1.1, '#cdbfa2');
  // слуховые окна и ограждение кровли
  const ez = hd + 0.6, m = Math.max(1, Math.round((w - 10) / 9)), roof = pick(r, ['#8d4a38', '#5f7f78', '#7a5a4a']); for (const s of [0, 1]) { const Q = s ? D.at(0, 0, Math.PI) : D; for (let i = 0; i < m; i++) { const lx = -hw + 5 + ((i + 0.5) / m) * (w - 10); if (o.tower && !s && Math.abs(lx - o.tower * (hw - 3)) < 5) continue; Q.dormer(lx, ez * 0.7, ez * 0.3, ry + rh * 0.3, o.color, roof); } }
}

/** Сталинка: рустованный низ с лавками, карниз, вальмовая крыша. */
export function stalinka(k: Kit, x: number, z: number, yaw: number, bays: number, floors: number, o: { shops?: boolean; tower?: number; color?: string; signs?: (keyof typeof SIGN)[]; /** широкий тротуар перед домом */ wide?: boolean } = {}) {
  const r = k.r, BW = 3.5, FH = 3.45, w = bays * BW, d = 14, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d);
  const b = k.ch.base(x, z), n = k.ch.near(x, z), color = o.color ?? pick(r, STALIN), seed = randInt(r, 0, 200);
  const y = hi + 0.25, gh = 4.2, y1 = y + gh, y2 = y1 + (floors - 1) * FH, hw = w / 2, hd = d / 2, eb = 4;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#9a9284' }); k.lbox(b, F, 0, lo - 0.6, 0, w + 0.3, y - lo + 0.6, d + 0.3, { s0: 0.6, s1: 0.95 });
  const sides: [WallSpec, boolean][] = [[{ x0: -hw, z0: hd, x1: hw, z1: hd, bays }, true], [{ x0: hw, z0: hd, x1: hw, z1: -hd, bays: eb }, false], [{ x0: hw, z0: -hd, x1: -hw, z1: -hd, bays }, false], [{ x0: -hw, z0: -hd, x1: -hw, z1: hd, bays: eb }, false]];
  const shops = o.shops ?? true, names: SignName[] = []; if (shops) for (let i = 0; i + 2 < bays; i += 4) names.push(o.signs?.[names.length] ?? pick(r, SHOPS));
  if (shops) k.pad(F, 0, hd + 1.04, w + 0.6, 2.14, 'sidewalk', SURF.walk, { lift: 0.05, uv: 3.4 });
  sides.forEach(([s, street], q) => {
    facade(k, b, F, s, y, y1, 1, street && shops ? '#ffffff' : '#efe2cb', seed + q * 20, (i) => (street && shops ? (i % 4 === 1 ? 'shopdoor' : i % 4 === 3 ? 'stalinBase' : 'shopfront') : 'stalinBase'), 0.72, 1, street && shops ? (i, l) => (l === 'stalinBase' ? (seed + i) % 240 : shopSeed(inside(names[Math.min(names.length - 1, i >> 2)]), i % 4, 3)) : undefined);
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
    let si = 0;
    for (let i = 0; i + 2 < bays; i += 4) {
      const cx = -hw + (i + 1.5) * BW, nm = names[si++], [c1, c2] = pick(r, AWN);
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
  dress(k, F, w / 2, 115, (D) => dressStalin(D, { w, d, bays, eb, floors, BW, FH, y, y1, y2, ry, rh, lo, color, tower: o.tower ?? 0 }));
  if (names.length) dress(k, F, w / 2, 62, (D) => names.forEach((nm, i) => storefront(D, -hw + (i * 4 + 1.5) * BW, y, hd, BW, nm, o.wide ?? false)), 3);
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
    facade(k, b, F, s, y, y1, 1, '#ffffff', seed + q, (i) => (i === (s.bays >> 1) ? 'shopdoor' : 'curtain'), 0.8, 1, (i, l) => (l === 'curtain' ? 251 : shopSeed(o.lobby && q === 0 ? inside(o.lobby) : 'lobby', i & 3, 4)));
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
  dress(k, F, Math.max(hw, hd), 130, (D) => { // балконы со стеклянными перилами, вход с козырьком и вазонами
    const rail = pick(D.r, ['#9fc7cc', '#b9d3cf', '#a8c0d6']), acc = c2; for (const s of [0, 1]) { const Q = s ? D.at(0, 0, Math.PI) : D; for (let i = 1; i < bx - 1; i += 2) for (let f = 0; f < floors; f++) { const cx = -hw + (i + 0.5) * BW, by = y1 + f * FH; Q.box(cx, by - 0.12, hd + 0.66, 3.1, 0.18, 1.32, '#f4f2ec', { bottom: true, layer: 'concrete' }); Q.box(cx, by + 0.12, hd + 1.29, 3.06, 0.92, 0.05, (f + i) % 5 === 0 ? acc : rail, { kind: KIND.gloss }); for (const e of [-1.5, 1.5]) Q.box(cx + e, by + 0.12, hd + 0.66, 0.05, 0.92, 1.24, rail, { kind: KIND.gloss }); Q.box(cx, by + 1.04, hd + 1.29, 3.12, 0.05, 0.09, '#5a666b', { kind: KIND.gloss }); const q = D.r(); if (q < 0.2) Q.at(0, 0).pot(cx + 1.1, hd + 0.9, by + 0.1, 0.8, 'laurel'); else if (q < 0.3) Q.flowerBox(cx, by + 0.86, hd + 1.42, 2.4, '#f0ece2'); else if (q < 0.36) Q.laundry(cx - 1.2, cx + 1.2, by + 1.7, hd + 0.8, 0.8); } }
    const cx = ((bx >> 1) + 0.5) * BW - hw; D.box(cx, y + 3.1, hd + 1.7, 5.4, 0.24, 3, acc, { bottom: true }); for (const s of [-1, 1]) { D.cyl(cx + s * 2.3, k.h(...F.p(cx + s * 2.3, hd + 2.9)) - 0.1, hd + 2.9, 0.1, 0.1, y + 3.2 - k.h(...F.p(cx + s * 2.3, hd + 2.9)), '#d9dedd', 8, { cap: false, kind: KIND.gloss }); D.lamp(cx + s * 1.2, y + 3.06, hd + 1.8, 0.09, '#fff0d2', [1, 0.82, 0.6], 0.8, 6); for (const q of [2.9, 4.6]) D.pot(cx + s * q, hd + 1.1, D.ground(cx + s * q, hd + 1.1), 1.4, 'box', '#3a4448'); }
    for (let i = 0; i < 3; i++) { const lx = -hw + 2 + i * (w / 3), lz = hd + 0.9; if (Math.abs(lx - cx) > 3.4 && D.free(lx, lz, 0.6)) D.bench(lx, lz); }
  });
  k.solid(F, 0, 0, w + 0.2, d + 0.2, lo - 1, top); k.footprint(F, w, d);
  return { F, w, d, y, top };
}

/** Дачный уют: ставни, цветы под окнами, желоба, грядки, поленница, бельё во дворе. */
function dressHouse(D: Decor, o: { w: number; d: number; y: number; H: number; two: boolean; e: number; rh: number; ry: number; lo: number; color: string; brick: boolean; P: (a: number, c: number) => [number, number]; fw: number; fd: number; gx: number; dx: number; dz: number }) {
  const { w, d, y, H, two, e, ry, rh } = o, hw = w / 2, hd = d / 2, r = D.r, fl = two ? 2 : 1, fh = H / fl, shut = pick(r, ['#3f7f8a', '#5f8f5a', '#a8503a', '#e8e4da', '#3a5f8a', '#d8a03c']), trim = o.brick ? '#efe8da' : pick(r, ['#ffffff', '#fbf3e0', '#e8efe8']);
  const S = [[D.wall(-hw, hd, hw, hd), w, 3, 1], [D.wall(hw, hd, hw, -hd), d, 2, -1], [D.wall(hw, -hd, -hw, -hd), w, 3, -1], [D.wall(-hw, -hd, -hw, hd), d, 2, -1]] as [Decor, number, number, number][];
  S.forEach(([A, L, n, door], q) => { const bw = L / n; for (let i = 0; i < n; i++) for (let f = 0; f < fl; f++) { if (i === door && f === 0) continue; const cx = -L / 2 + (i + 0.5) * bw, W = bw * 0.44, y0 = y + f * fh + fh * 0.297, h = fh * 0.445; A.box(cx, y0 - 0.1, 0.12, W + 0.3, 0.09, 0.26, trim, { bottom: true }); A.box(cx, y0 + h, 0.06, W + 0.34, 0.14, 0.12, trim, { bottom: true }); if (q === 0 || q === 1) for (const s of [-1, 1]) { A.box(cx + s * (W / 2 + 0.27), y0 - 0.02, 0.05, 0.42, h + 0.08, 0.06, shut, { layer: 'wood' }); } else for (const s of [-1, 1]) A.box(cx + s * (W / 2 + 0.08), y0, 0.04, 0.14, h, 0.07, trim); if (q < 2 && r() < 0.4) A.flowerBox(cx, y0 - 0.08, 0.32, W); } });
  // углы, желоба и водостоки
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) D.box(sx * (hw - 0.04), y, sz * (hd - 0.04), 0.2, H, 0.2, trim, { top: false }); for (const s of [-1, 1]) D.beam([-hw - e, ry - 0.3, s * (hd + e + 0.06)], [hw + e, ry - 0.3, s * (hd + e + 0.06)], 0.14, '#e4e2d8', { h: 0.1 }); D.beam([hw + 0.1, ry - 0.34, hd + e], [hw + 0.12, ry - 0.7, hd + 0.12], 0.08, '#e4e2d8'); D.beam([hw + 0.12, ry - 0.7, hd + 0.12], [hw + 0.12, o.lo + 0.1, hd + 0.12], 0.08, '#e4e2d8');
  for (const s of [-1, 1]) { const x = s * (hw + e + 0.03); D.beam([x, ry - 0.3, hd + e], [x, ry + rh + 0.02, 0], 0.07, trim, { h: 0.24 }); D.beam([x, ry - 0.3, -hd - e], [x, ry + rh + 0.02, 0], 0.07, trim, { h: 0.24 }); } D.beam([-hw - e, ry + rh + 0.05, 0], [hw + e, ry + rh + 0.05, 0], 0.26, '#7a4334', { h: 0.12 });
  // крыльцо
  D.lamp(0.95, y + 2.15, hd + 0.16, 0.09, '#ffdf9f', [1, 0.72, 0.4], 0.9, 5); for (const s of [-1, 1]) if (r() < 0.7) D.pot(s * 1.95, hd + 0.55, D.ground(s * 1.95, hd + 0.55), 1, pick(r, ['laurel', 'bougain', 'box'] as const)); D.beam([-1.35, y + 0.9, hd + 1.7], [-1.35, y + 0.9, hd], 0.06, trim); D.beam([1.35, y + 0.9, hd + 1.7], [1.35, y + 0.9, hd], 0.06, trim); if (r() < 0.5) D.dish(-hw + 0.7, y + H - 0.5);
  // двор: занимаем свободные места по очереди
  const Y = D.at(o.dx, o.dz), k = D.k, free = (a: number, c: number, q: number) => D.ask(() => k.col.free(...o.P(a, c), q) && k.g.surf(...o.P(a, c)) === SURF.grass), put = (q: number, f: (a: number, c: number, y: number) => void) => { for (let t = 0; t < 14; t++) { const a = rand(r, -o.fw + q, o.fw - q), c = rand(r, -o.fd + q, o.fd - q); if (free(a, c, q)) { f(a, c, k.h(...o.P(a, c))); return; } } };
  const items = [
    () => put(2.3, (a, c, g) => { for (const s of [-1, 1]) { Y.box(a + s * 0.95, g - 0.1, c, 1.3, 0.32, 3.6, '#a8703f', { layer: 'wood', top: false }); Y.box(a + s * 0.95, g - 0.1, c, 1.2, 0.27, 3.5, '#4a3626', { layer: 'gravel' }); for (let i = 0; i < 6; i++) Y.plant(s > 0 ? 'box' : (`bed${i % 4}` as any), a + s * 0.95 + (i % 2 ? 0.28 : -0.28), g + 0.12, c - 1.35 + i * 0.54, s > 0 ? 0.34 : 0.55, [0.8, 1.25, 0.7]); } Y.solid(a, c, 3.2, 3.6, g - 1, g + 0.35); }),
    () => put(1.8, (a, c, g) => { for (const s of [-1.7, 1.7]) { Y.beam([a + s, g - 0.1, c], [a + s, g + 1.9, c], 0.08, '#8a9296'); Y.beam([a + s, g + 1.86, c - 0.4], [a + s, g + 1.86, c + 0.4], 0.06, '#8a9296'); Y.post(a + s, c, 0.08, 1.9); } Y.laundry(a - 1.65, a + 1.65, g + 1.85, c - 0.3); Y.laundry(a - 1.65, a + 1.65, g + 1.85, c + 0.3); }),
    () => put(1.6, (a, c, g) => { Y.table(a, c, g, 0.55, '#c9905a'); for (let i = 0; i < 3; i++) { const t = i * 2.1 + 0.4; Y.chair(a + Math.sin(t) * 0.95, c + Math.cos(t) * 0.95, g, t + Math.PI, '#f0ece2', i < 2); } if (r() < 0.5) Y.umbrella(a, c, g, 1.45, pick(r, ['#e8794a', '#3f9aa0', '#e0a53c']), '#fbf3e0'); }),
    () => put(1.4, (a, c, g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) Y.disc(a - 1.1 + (i + j * 0.5) * 0.26, g + 0.13 + j * 0.23, c + 0.42, 0.13, i % 3 ? '#d9b07c' : '#c4955e', 7); Y.box(a - 0.05, g, c, 2.3, 0.86, 0.8, '#8a6242', { layer: 'wood' }); Y.solid(a, c, 2.4, 0.9, g - 1, g + 0.9); }),
    () => put(1.2, (a, c, g) => { Y.cyl(a, g, c, 0.62, 0.62, 0.85, '#a59b8d', 10, { layer: 'rock' }); Y.cyl(a, g + 0.86, c, 0.5, 0.5, 0.02, '#1d2a2e', 10); for (const s of [-1, 1]) Y.beam([a + s * 0.6, g, c], [a + s * 0.6, g + 2, c], 0.1, '#8a5a3a'); Y.beam([a - 0.6, g + 1.5, c], [a + 0.6, g + 1.5, c], 0.12, '#6b4226'); Y.gable(a, g + 1.95, c, 1.7, 0.6, 1.5, '#a8543a', { layer: 'roofTile' }); Y.post(a, c, 0.65, 1); }),
    () => put(1, (a, c, g) => { Y.box(a, g, c, 0.8, 0.6, 1, '#c98d5a', { layer: 'wood' }); Y.gable(a, g + 0.6, c, 1.1, 0.4, 1.2, '#7a4334'); Y.disc(a, g + 0.28, c + 0.505, 0.2, '#1a1411', 10); Y.solid(a, c, 0.9, 1.1, g - 1, g + 0.9); }),
    () => { for (let i = 0; i < 7; i++) put(0.5, (a, c, g) => Y.plant(`bed${randInt(r, 0, 3)}` as any, a, g, c, rand(r, 0.8, 1.2), [1, 1, 1], 1.2)); },
  ]; for (let i = 0, a = randInt(r, 0, 6); i < 4; i++) items[(a + i * 2) % 7]();
  // столбы ворот и почтовый ящик
  for (const s of [-1.95, 1.95]) { const g = Y.ground(o.gx + s, o.fd); Y.box(o.gx + s, g - 0.3, o.fd, 0.34, 2.25, 0.34, '#d8a88e', { layer: 'brick' }); Y.box(o.gx + s, g + 1.95, o.fd, 0.46, 0.1, 0.46, '#e8e0d0', { bottom: true }); } { const g = Y.ground(o.gx + 2.5, o.fd); Y.box(o.gx + 2.5, g + 1.05, o.fd + 0.12, 0.34, 0.26, 0.16, pick(r, ['#2f6f9a', '#a83a2a', '#3f7f5a']), { bottom: true }); }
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
  n.set({ layer: 'wood', kind: KIND.matte, color: '#b39a80' }); k.lbox(n, G, 0, lo - 0.1, hd + 0.9, 3, y - lo + 0.1, 1.8); for (const q of [-1.35, 1.35]) n.beam(G.v(q, y, hd + 1.65), G.v(q, y + 2.35, hd + 1.65), 0.12);
  n.set({ layer: 'roofMetal', kind: KIND.matte, color: '#a8543a' }); n.quad(G.v(-1.7, y + 2.3, hd + 1.95), G.v(1.7, y + 2.3, hd + 1.95), G.v(1.7, y + 2.85, hd), G.v(-1.7, y + 2.85, hd)); n.quad(G.v(1.7, y + 2.27, hd + 1.95), G.v(-1.7, y + 2.27, hd + 1.95), G.v(-1.7, y + 2.82, hd), G.v(1.7, y + 2.82, hd), 0, 0, 1, 1, 0.5);
  k.solid(G, 0, 0, w + 0.2, d + 0.2, lo - 1, y + H + rh); k.footprint(G, w, d);
  // забор с проёмом под ворота
  const fw = lotW / 2 - 0.2, fd = lotD / 2 - 0.3, fc = pick(r, ['#c98d5a', '#5f8f6a', '#8a5a44', '#dfe2de', '#4f7f94']), gx = lx > 0 ? -fw * 0.55 : fw * 0.55, P = (a: number, c: number) => F.p(a, c);
  const seg = (a: [number, number], c: [number, number], h = 1.7) => k.fence(a[0], a[1], c[0], c[1], h, 'picket', fc);
  seg(P(-fw, fd), P(gx - 1.9, fd)); seg(P(gx + 1.9, fd), P(fw, fd)); seg(P(fw, fd), P(fw, -fd)); seg(P(-fw, -fd), P(-fw, fd)); seg(P(fw, -fd), P(-fw, -fd));
  k.pad(F, gx, fd - 3.2, 3.4, 6.6, 'gravel', SURF.dirt, { lift: 0.04 });
  for (let i = 0; i < 4; i++) { const tx = rand(r, -fw + 2, fw - 2), tz = rand(r, -fd + 2, lz - hd - 1.5); const [wx, wz] = P(tx, tz); if (k.col.free(wx, wz, 1.2)) k.tree(wx, wz, rand(r, 0.7, 0.95), pick(r, ['olive', 'linden', 'olive', 'oak'] as const)); }
  for (let i = 0; i < 5; i++) { const [wx, wz] = P(rand(r, -fw + 1, fw - 1), fd - rand(r, 0.7, 1.6)); if (k.col.free(wx, wz, 0.5)) k.bush(wx, wz, rand(r, 0.6, 1)); }
  dress(k, G, Math.max(lotW, lotD) / 2, 60, (D) => dressHouse(D, { w, d, y, H, two, e, rh, ry, lo, color, brick, P: (a, c) => P(a, c), fw, fd, gx, dx: -lx, dz: -lz }));
  { const [ex, ez] = G.p(0, hd + 2.5); k.targets.push({ x: ex, z: ez, yaw, k: rich ? 2 : 0, name: rich ? 'Коттедж' : 'Дача' }); }
  return { F, G, w, d };
}

/** Одноэтажный павильон с вывеской. */
export function shop(k: Kit, x: number, z: number, yaw: number, bays: number, name: keyof typeof SIGN, color = '#f2ede2', trim = '#ff5a3c') {
  const w = bays * 3.2, d = 9, F = new Frame(x, z, yaw), { lo, hi } = k.span(F, w, d), b = k.ch.base(x, z), y = hi + 0.12, H = 4, hw = w / 2, hd = d / 2;
  b.set({ layer: 'concrete', kind: KIND.matte, color: '#8a857c' }); k.lbox(b, F, 0, lo - 0.5, 0, w + 0.3, y - lo + 0.5, d + 0.3, { s0: 0.6 });
  facade(k, b, F, { x0: -hw, z0: hd, x1: hw, z1: hd, bays }, y, y + 3, 1, '#ffffff', 11, (i) => (i === bays >> 1 ? 'shopdoor' : 'shopfront'), 0.85, 1, (i) => shopSeed(inside(name), i, bays));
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
  b.set({ layer: 'shopfront', kind: KIND.facade, color: '#ffffff', seed: shopSeed(inside(name), 0, 2) }); k.lwall(b, F, -1.55, 1.22, 1.55, 1.22, y + 0.85, y + 2.2);
  b.set({ layer: 'white', kind: KIND.matte, color: c2 }); k.lbox(b, F, 0, y + 2.6, 0, 4, 0.16, 2.9, { bottom: true });
  b.set({ layer: 'wood', kind: KIND.matte, color: '#d9a066' }); k.lbox(b, F, 0, y + 0.8, 1.42, 3.2, 0.08, 0.5);
  k.awning(k.ch.near(x, z), F, -1.7, 1.7, y + 2.55, 1.2, 1.1, c1, '#fff6e4'); k.sign(b, F, 0, y + 2.75, 1.1, 3.3, SIGN[name]);
  k.solid(F, 0, 0, 3.6, 2.4, y - 1, y + 2.8); k.footprint(F, 3.6, 2.4); k.kiosks.push({ F, name });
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
