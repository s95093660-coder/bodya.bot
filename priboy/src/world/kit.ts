// Общие инструменты застройки: локальная система координат, контекст, растительность, уличная мебель.
import { TAU, clamp01, fbm, noise2, pick, rand, type Rng } from '../core/math';
import type { Plant } from './flora';
import type { Detail } from './decor';
import { MeshBuilder, col, type P3 } from './builder';
import { signLayer } from './atlas';
import { KIND } from './materials';
import type { Chunks } from './chunks';
import type { Colliders } from './colliders';
import type { Ground } from './ground';

export class Frame {
  x: number; z: number; yaw: number; c: number; s: number;
  constructor(x: number, z: number, yaw: number) { this.x = x; this.z = z; this.yaw = yaw; this.c = Math.cos(yaw); this.s = Math.sin(yaw); }
  /** Локальные координаты (x вправо вдоль фасада, z — наружу) → мировые. */
  p(lx: number, lz: number): [number, number] { return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  v(lx: number, y: number, lz: number): P3 { const [x, z] = this.p(lx, lz); return [x, y, z]; }
}

export interface Foot { poly: [number, number][]; kind: 'b' | 'l' | 'g' }
export interface Lamp { x: number; z: number }
/** Дверь, которую можно вскрыть: 0 — дача, 1 — магазин, 2 — коттедж. */
/** mode — поза, если это не обычная скамья; up — высота сиденья над землёй; eve — только вечером. */
export interface Seat { x: number; z: number; yaw: number; mode?: 'sit' | 'lie' | 'dance' | 'cheer' | 'talk'; up?: number; eve?: boolean }
/** Прогулочная дорожка: ломаная и ширина. */
export interface Stroll { p: [number, number][]; w: number }
export interface Target { x: number; z: number; yaw: number; k: 0 | 1 | 2; name: string }

export class Kit {
  ch: Chunks; col: Colliders; g: Ground; r: Rng;
  foot: Foot[] = []; details: Detail[] = []; targets: Target[] = []; /** входы под вывесками */ fronts: { name: string; x: number; z: number; yaw: number }[] = [];
  /** куда можно привязать гирлянду */ poles: { x: number; z: number; y: number; yaw: number; kind: 'street' | 'avenue' | 'park' | 'palm' | 'plane' }[] = []; /** киоски */ kiosks: { F: Frame; name: string }[] = [];
  constructor(ch: Chunks, col: Colliders, g: Ground, r: Rng) { this.ch = ch; this.col = col; this.g = g; this.r = r; }

  h = (x: number, z: number) => this.g.height(x, z);
  /** Проезды и витрины, перед которыми нельзя ставить деревья, фонари и щиты. */
  private gates: { F: Frame; hw: number; hd: number }[] = [];
  keepClear(F: Frame, lx: number, lz: number, w: number, d: number) { this.gates.push({ F: new Frame(...F.p(lx, lz), F.yaw), hw: w / 2, hd: d / 2 }); }
  private shut(x: number, z: number) { return this.gates.some(({ F, hw, hd }) => { const dx = x - F.x, dz = z - F.z; return Math.abs(dx * F.c - dz * F.s) < hw && Math.abs(dx * F.s + dz * F.c) < hd; }); }

  /** Мин/макс высоты земли под прямоугольником. */
  span(F: Frame, w: number, d: number): { lo: number; hi: number } {
    let lo = Infinity, hi = -Infinity;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, z] = F.p((i * w) / 2, (j * d) / 2); const y = this.h(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return { lo, hi };
  }
  solid(F: Frame, lx: number, lz: number, w: number, d: number, y0: number, y1: number, tag?: string) { const [x, z] = F.p(lx, lz); this.col.box(x, z, w, d, F.yaw, y0, y1, tag); }
  footprint(F: Frame, w: number, d: number, kind: Foot['kind'] = 'b', lx = 0, lz = 0) { this.foot.push({ poly: [F.p(lx - w / 2, lz + d / 2), F.p(lx + w / 2, lz + d / 2), F.p(lx + w / 2, lz - d / 2), F.p(lx - w / 2, lz - d / 2)], kind }); }

  // ── Примитивы в локальной системе ──────────────────────────────────────────
  lbox(b: MeshBuilder, F: Frame, lx: number, y: number, lz: number, w: number, h: number, d: number, o: Parameters<MeshBuilder['box']>[7] = {}) { const [x, z] = F.p(lx, lz); b.box(x, y, z, w, h, d, F.yaw, o); }
  lwall(b: MeshBuilder, F: Frame, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, nu = 1, nv = 1, s0 = 1, s1 = s0) { const a = F.p(x0, z0), c = F.p(x1, z1); b.wall(a[0], a[1], c[0], c[1], y0, y1, nu, nv, s0, s1); }

  sign(b: MeshBuilder, F: Frame, lx: number, y: number, lz: number, w: number, idx: number, back = true) {
    const s = signLayer(idx), h = w / 4;
    if (back) { b.set({ layer: 'white', kind: KIND.matte, color: '#2b3238' }); this.lbox(b, F, lx, y - 0.06, lz - 0.02, w + 0.16, h + 0.12, 0.16); }
    b.set({ layer: s.layer, kind: KIND.sign, color: '#ffffff' });
    b.quad(F.v(lx - w / 2, y, lz + 0.08), F.v(lx + w / 2, y, lz + 0.08), F.v(lx + w / 2, y + h, lz + 0.08), F.v(lx - w / 2, y + h, lz + 0.08), 0.005, s.v0 + 0.004, 0.995, s.v1 - 0.004);
  }
  awning(b: MeshBuilder, F: Frame, x0: number, x1: number, y: number, lz: number, depth: number, c1: string, c2: string) {
    const n = Math.max(2, Math.round((x1 - x0) / 0.8));
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n;
      b.set({ layer: 'white', kind: KIND.matte, color: i % 2 ? c1 : c2 });
      b.quad(F.v(a, y - 0.5, lz + depth), F.v(c, y - 0.5, lz + depth), F.v(c, y, lz), F.v(a, y, lz));
      b.quad(F.v(c, y - 0.52, lz + depth), F.v(a, y - 0.52, lz + depth), F.v(a, y - 0.02, lz), F.v(c, y - 0.02, lz), 0, 0, 1, 1, 0.6);
      b.quad(F.v(a, y - 0.74, lz + depth), F.v(c, y - 0.74, lz + depth), F.v(c, y - 0.5, lz + depth), F.v(a, y - 0.5, lz + depth));
    }
  }

  // ── Растительность ─────────────────────────────────────────────────────────
  private tint(k = 0.16): [number, number, number] { const r = this.r; return [1 + (r() - 0.42) * k, 1 + (r() - 0.5) * k * 0.6, 1 + (r() - 0.55) * k]; }
  /** Лиственное дерево. Без указания вида рощи складываются сами: рядом растут одинаковые. */
  tree(x: number, z: number, size = 1, kind?: 'linden' | 'plane' | 'oak' | 'olive') {
    if (this.shut(x, z)) return;
    const r = this.r, y = this.h(x, z) - 0.05, n = noise2(x * 0.017 + 9, z * 0.017 + 4) + (r() - 0.5) * 0.35, k = kind ?? (n < 0.42 ? 'linden' : n < 0.66 ? 'plane' : 'oak'), t = this.tint(0.3); if (r() < 0.09 && k !== 'olive') { t[0] *= 1.45; t[1] *= 1.12; }
    this.ch.flora.add(k, x, y, z, r() * TAU, size, t, rand(r, 0.92, 1.12)); this.col.post(x, z, (k === 'olive' ? 0.2 : 0.3) * size, y + 3 * size, false);
  }
  cypress(x: number, z: number, size = 1) { const r = this.r, y = this.h(x, z) - 0.05; this.ch.flora.add('cypress', x, y, z, r() * TAU, size, this.tint(), rand(r, 0.85, 1.15)); this.col.post(x, z, 0.4, y + 3); }
  /** Хвойные: зонтичные сосны у моря, выше в горах — ели. */
  pine(x: number, z: number, size = 1) {
    const r = this.r, y = this.h(x, z) - 0.2, k = r() < clamp01(0.62 + z / 700) ? 'stone' : 'fir'; this.ch.flora.add(k, x, y, z, r() * TAU, size * (k === 'fir' ? 0.95 : 1), this.tint(0.22), rand(r, 0.85, 1.2)); this.col.post(x, z, 0.3 * size, y + 5);
  }
  /** Финиковая пальма с пышной кроной или стройная высокая. */
  palm(x: number, z: number, size = 1, kind: 'date' | 'tall' = 'date') {
    if (this.shut(x, z)) return;
    const r = this.r, y = this.h(x, z) - 0.05; this.ch.flora.add(kind, x, y, z, r() * TAU, size, this.tint(0.2), rand(r, 0.85, 1.2)); this.col.post(x, z, kind === 'date' ? 0.4 : 0.3, y + 6);
  }
  bush(x: number, z: number, s = 1, kind?: 'box' | 'laurel' | 'bougain') {
    if (this.shut(x, z)) return;
    const r = this.r, q = r(), k = kind ?? (q < 0.5 ? 'laurel' : q < 0.86 ? 'box' : 'bougain'), t = this.tint(0.26), c = r();
    // бугенвиллея бывает малиновой, розовой, абрикосовой и белой
    if (k === 'bougain') t.splice(0, 3, ...(c < 0.42 ? [1, 0.06, 0.4] : c < 0.64 ? [1.1, 0.3, 0.5] : c < 0.84 ? [1.15, 0.36, 0.07] : [1.1, 1, 0.86]));
    this.ch.flora.add(k, x, this.h(x, z) - 0.04, z, r() * TAU, s, t, rand(r, 0.85, 1.2));
  }
  /** Стриженая живая изгородь по прямой. */
  hedge(x0: number, z0: number, x1: number, z1: number, h = 0.95, solid = true) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)), yaw = Math.atan2(-(z1 - z0), x1 - x0), t = this.tint(0.14); if (L < 0.8) return;
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; if (this.shut(x, z)) continue; this.ch.flora.add('hedge', x, this.h(x, z) - 0.06, z, yaw + (i % 2 ? Math.PI : 0), L / n / 1.6, t, h / (L / n / 1.6)); if (solid) this.col.box(x, z, L / n, 0.6, yaw, this.h(x, z) - 0.5, this.h(x, z) + h, 'fence'); }
  }
  flowers(F: Frame, lx: number, lz: number, w: number, d: number) {
    const r = this.r, [cx, cz] = F.p(lx, lz), b = this.ch.near(cx, cz), y = this.h(cx, cz), y1 = y + 0.24;
    b.set({ layer: 'concrete', kind: KIND.matte, color: '#d8d0c0' }); for (const s of [-1, 1]) { this.lbox(b, F, lx, y - 0.2, lz + s * (d / 2 - 0.09), w, 0.52, 0.18); this.lbox(b, F, lx + s * (w / 2 - 0.09), y - 0.2, lz, 0.18, 0.52, d - 0.36); }
    b.set({ layer: 'gravel', kind: KIND.matte, color: '#5a4433' }); b.quad(F.v(lx - w / 2 + 0.1, y1, lz + d / 2 - 0.1), F.v(lx + w / 2 - 0.1, y1, lz + d / 2 - 0.1), F.v(lx + w / 2 - 0.1, y1, lz - d / 2 + 0.1), F.v(lx - w / 2 + 0.1, y1, lz - d / 2 + 0.1));
    const nx = Math.max(1, Math.round((w - 0.3) / 0.9)), nz = Math.max(1, Math.round((d - 0.3) / 0.9)), a = Math.floor(r() * 4), c = (a + 1 + Math.floor(r() * 3)) % 4;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = F.p(lx - (w - 0.3) / 2 + ((i + 0.5) / nx) * (w - 0.3), lz - (d - 0.3) / 2 + ((j + 0.5) / nz) * (d - 0.3)), edge = nz > 2 ? j === 0 || j === nz - 1 || i === 0 || i === nx - 1 : i % 3 === 1; this.ch.flora.add(`bed${edge ? a : c}` as Plant, x, y1, z, Math.floor(r() * 4) * 1.5708 + F.yaw, Math.min((w - 0.3) / nx, (d - 0.3) / nz) * 1.05, [1, 1, 1], 1); }
  }
  rock(x: number, z: number, s: number) {
    const r = this.r, b = this.ch.base(x, z), sd = r() * 99, y = this.h(x, z);
    b.set({ layer: 'rock', kind: KIND.matte, color: pick(r, ['#a59b8d', '#8f877c', '#b5a996']) });
    b.blob(x, y + s * 0.15, z, s, s * 0.7, s * rand(r, 0.7, 1.2), 6, 3, { jitter: (i, j) => 0.66 + 0.68 * noise2(i * 1.3 + sd, j * 1.7), s0: 0.55, s1: 1.05 });
    if (s > 0.9) this.col.post(x, z, s * 0.8, y + s);
  }

  // ── Уличная мебель ─────────────────────────────────────────────────────────
  lamp(x: number, z: number, yaw: number, kind: 'street' | 'avenue' | 'park' = 'street') {
    if (this.shut(x, z)) return;
    const b = this.ch.at(x, z), n = b.near, y = this.h(x, z), F = new Frame(x, z, yaw);
    const warm: [number, number, number] = [1.0, 0.68, 0.34];
    const metal = kind === 'park' ? '#22383d' : '#5b666b';
    n.set({ layer: 'white', kind: KIND.gloss, color: metal });
    const H = kind === 'park' ? 3.6 : kind === 'avenue' ? 8.6 : 7.4; this.poles.push({ x, z, y, yaw, kind });
    n.cyl(x, y, z, 0.12, 0.06, H, 6, { cap: false, s0: 0.8 });
    n.cyl(x, y, z, 0.2, 0.15, 0.7, 6, { cap: false, s0: 0.7 });
    const head = (lx: number, lz: number, hy: number) => {
      n.set({ layer: 'white', kind: KIND.gloss, color: metal });
      n.beam(F.v(0, y + H - 0.05, 0), F.v(lx, hy + 0.1, lz), 0.07);
      this.lbox(n, F, lx, hy, lz, 0.34, 0.12, 0.86);
      n.set({ layer: 'white', kind: KIND.lamp, color: '#ffc27a' });
      n.quad(F.v(lx - 0.13, hy - 0.01, lz - 0.36), F.v(lx + 0.13, hy - 0.01, lz - 0.36), F.v(lx + 0.13, hy - 0.01, lz + 0.36), F.v(lx - 0.13, hy - 0.01, lz + 0.36));
      const [wx, wz] = F.p(lx, lz);
      b.spr.sprite(wx, hy - 0.1, wz, 1.5, [warm[0] * 0.95, warm[1] * 0.95, warm[2] * 0.95]);
      b.pool.pool(wx, wz, this.h, kind === 'avenue' ? 14.5 : 13, [warm[0] * 0.62, warm[1] * 0.62, warm[2] * 0.62]);
    };
    if (kind === 'park') {
      n.set({ layer: 'white', kind: KIND.lamp, color: '#ffd49a' });
      n.blob(x, y + H + 0.16, z, 0.24, 0.24, 0.24, 7, 4, { s0: 1, s1: 1 });
      b.spr.sprite(x, y + H + 0.16, z, 1.2, [warm[0] * 0.8, warm[1] * 0.8, warm[2] * 0.8]);
      b.pool.pool(x, z, this.h, 7.5, [warm[0] * 0.44, warm[1] * 0.44, warm[2] * 0.44]);
    } else if (kind === 'avenue') { head(0, 1.9, y + H + 0.25); head(0, -1.9, y + H + 0.25); }
    else head(0, 1.7, y + H + 0.2);
    this.col.post(x, z, 0.14, y + H, true);
  }
  /** Места для горожан: скамейки, стулья, шезлонги, танцпол. */
  benches: Seat[] = [];
  bench(x: number, z: number, yaw: number) {
    this.benches.push({ x, z, yaw });
    const b = this.ch.near(x, z), F = new Frame(x, z, yaw), y = this.h(x, z);
    b.set({ layer: 'wood', kind: KIND.matte, color: '#d99a5c' });
    this.lbox(b, F, 0, y + 0.42, 0, 1.8, 0.07, 0.46); this.lbox(b, F, 0, y + 0.62, -0.24, 1.8, 0.34, 0.06);
    b.set({ layer: 'white', kind: KIND.matte, color: '#26383d' });
    for (const k of [-0.75, 0.75]) this.lbox(b, F, k, y, 0, 0.08, 0.44, 0.42);
    this.col.box(x, z, 1.8, 0.5, yaw, y, y + 0.9);
  }
  bin(x: number, z: number) { if (this.shut(x, z)) return; const b = this.ch.near(x, z), y = this.h(x, z); b.set({ layer: 'white', kind: KIND.matte, color: '#2f6f73' }); b.cyl(x, y, z, 0.2, 0.26, 0.72, 7, { s0: 0.7 }); this.col.post(x, z, 0.25, y + 0.8, true); }
  bollard(x: number, z: number) { const b = this.ch.near(x, z), y = this.h(x, z); b.set({ layer: 'white', kind: KIND.matte, color: '#d9d2c3' }); b.cyl(x, y, z, 0.16, 0.12, 0.75, 7, { s0: 0.7 }); }
  fence(x0: number, z0: number, x1: number, z1: number, h: number, style: 'wave' | 'picket' | 'rail', color = '#ffffff', solid = true) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 0.3) return;
    const n = Math.max(1, Math.round(L / 12));
    for (let i = 0; i < n; i++) {
      const ax = x0 + ((x1 - x0) * i) / n, az = z0 + ((z1 - z0) * i) / n, bx = x0 + ((x1 - x0) * (i + 1)) / n, bz = z0 + ((z1 - z0) * (i + 1)) / n;
      const ya = this.h(ax, az), yb = this.h(bx, bz), b = this.ch[style === 'rail' ? 'near' : 'base']((ax + bx) / 2, (az + bz) / 2), l = L / n;
      if (style === 'rail') {
        b.set({ layer: 'white', kind: KIND.gloss, color });
        b.beam([ax, ya + h, az], [bx, yb + h, bz], 0.07); b.beam([ax, ya + h * 0.5, az], [bx, yb + h * 0.5, bz], 0.045);
        const m = Math.max(1, Math.round(l / 2));
        for (let k = 0; k < m; k++) { const t = k / m, px = ax + (bx - ax) * t, pz = az + (bz - az) * t; b.beam([px, this.h(px, pz) - 0.05, pz], [px, this.h(px, pz) + h, pz], 0.06); }
      } else {
        b.set({ layer: style === 'wave' ? 'fenceWave' : 'fencePicket', kind: KIND.matte, color });
        const nu = l / (style === 'wave' ? 3 : 1.6);
        b.quad([ax, ya - 0.3, az], [bx, yb - 0.3, bz], [bx, yb + h, bz], [ax, ya + h, az], 0, 0, nu, 1, 0.7, 1);
        b.quad([bx, yb - 0.3, bz], [ax, ya - 0.3, az], [ax, ya + h, az], [bx, yb + h, bz], 0, 0, nu, 1, 0.7, 1);
      }
    }
    if (solid) { const y = Math.max(this.h(x0, z0), this.h(x1, z1)); this.col.box((x0 + x1) / 2, (z0 + z1) / 2, L, 0.25, Math.atan2(-(z1 - z0), x1 - x0), Math.min(this.h(x0, z0), this.h(x1, z1)) - 0.5, y + h, 'fence'); }
  }
  /** Асфальтовая/плиточная площадка поверх земли; повторяет её уклон. */
  pad(F: Frame, lx: number, lz: number, w: number, d: number, layer: 'asphalt' | 'plaza' | 'concrete' | 'gravel' | 'parking' | 'court' | 'sidewalk' | 'wood' | 'hatch', surf: number, o: { lift?: number; uv?: number; color?: string; fit?: boolean; y?: number; /** своя высота по локальной координате z */ at?: (x: number, z: number, lz: number) => number; cell?: number } = {}) {
    const lift = o.lift ?? 0.05, uv = o.uv ?? (layer === 'asphalt' ? 8 : layer === 'plaza' ? 4 : layer === 'concrete' ? 6 : 4);
    const cell = o.cell ?? 12, nx = Math.max(1, Math.ceil(w / cell)), nz = Math.max(1, Math.ceil(d / cell));
    const hs: number[][] = [];
    for (let j = 0; j <= nz; j++) { hs.push([]); for (let i = 0; i <= nx; i++) { const q = lz + d / 2 - (d * j) / nz, [x, z] = F.p(lx - w / 2 + (w * i) / nx, q); hs[j].push(o.y ?? (o.at ? o.at(x, z, q) : this.h(x, z)) + lift); } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x0 = lx - w / 2 + (w * i) / nx, x1 = lx - w / 2 + (w * (i + 1)) / nx, z0 = lz + d / 2 - (d * j) / nz, z1 = lz + d / 2 - (d * (j + 1)) / nz;
      const A = F.v(x0, hs[j][i], z0), B = F.v(x1, hs[j][i + 1], z0), C = F.v(x1, hs[j + 1][i + 1], z1), D = F.v(x0, hs[j + 1][i], z1);
      const b = this.ch.base((A[0] + C[0]) / 2, (A[2] + C[2]) / 2);
      b.set({ layer, kind: KIND.road, color: o.color ?? '#ffffff' });
      if (o.fit) b.quad(A, B, C, D, i / nx, j / nz, (i + 1) / nx, (j + 1) / nz);
      else b.quad(A, B, C, D, (x0 - lx + w / 2) / uv, (d * j) / nz / uv, (x1 - lx + w / 2) / uv, (d * (j + 1)) / nz / uv);
      this.g.quad(A, B, C, D, surf);
    }
  }
  /** Навес автобусной остановки. */
  busStop(x: number, z: number, yaw: number) {
    const b = this.ch.near(x, z), F = new Frame(x, z, yaw), y = this.h(x, z);
    b.set({ layer: 'white', kind: KIND.gloss, color: '#ff5a3c' });
    this.lbox(b, F, 0, y + 2.45, 0, 4.4, 0.14, 1.9, { bottom: true });
    b.set({ layer: 'white', kind: KIND.gloss, color: '#e9efec' });
    for (const k of [-2, 2]) { b.beam(F.v(k, y, -0.75), F.v(k, y + 2.45, -0.75), 0.09); b.beam(F.v(k, y, 0.65), F.v(k, y + 2.45, 0.65), 0.07); }
    b.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 3 });
    this.lwall(b, F, -2, -0.72, 2, -0.72, y + 0.35, y + 2.2, 2, 1); this.lwall(b, F, 2, -0.76, -2, -0.76, y + 0.35, y + 2.2, 2, 1);
    b.set({ layer: 'wood', kind: KIND.matte, color: '#d99a5c' }); this.lbox(b, F, 0, y + 0.45, -0.45, 3.2, 0.07, 0.42);
    this.solid(F, 0, -0.72, 4.2, 0.2, y, y + 2.5);
    b.set({ layer: 'white', kind: KIND.lamp, color: '#cfeaff' }); b.quad(F.v(-1.8, y + 2.44, -0.2), F.v(1.8, y + 2.44, -0.2), F.v(1.8, y + 2.44, 0), F.v(-1.8, y + 2.44, 0));
  }
  billboard(x: number, z: number, yaw: number, which: 0 | 1 | 2 | 3) {
    if (this.shut(x, z)) return;
    const c = this.ch.at(x, z), b = c.base, F = new Frame(x, z, yaw), y = this.h(x, z);
    b.set({ layer: 'white', kind: KIND.matte, color: '#4a555a' });
    b.cyl(x, y - 0.3, z, 0.28, 0.22, 5.3, 7, { cap: false, s0: 0.7 });
    this.lbox(b, F, 0, y + 4.9, 0, 6.4, 3.3, 0.35);
    for (const sg of [1, -1]) { const G = sg > 0 ? F : new Frame(x, z, yaw + Math.PI); b.set({ layer: (['bill1', 'bill2', 'bill3', 'bill4'] as const)[(which + (sg > 0 ? 0 : 1)) % 4], kind: KIND.sign, color: '#ffffff' }); b.quad(G.v(-3.05, y + 5.05, 0.19), G.v(3.05, y + 5.05, 0.19), G.v(3.05, y + 8.05, 0.19), G.v(-3.05, y + 8.05, 0.19)); }
    this.col.post(x, z, 0.35, y + 6);
  }
  trafficLight(x: number, z: number, yaw: number, group: 0 | 1) {
    const b = this.ch.near(x, z), F = new Frame(x, z, yaw), y = this.h(x, z);
    b.set({ layer: 'white', kind: KIND.gloss, color: '#4d585c' });
    b.cyl(x, y, z, 0.1, 0.08, 5.4, 6, { cap: false }); b.beam(F.v(0, y + 5.3, 0), F.v(-3.6, y + 5.5, 0), 0.1);
    const box = (lx: number, ly: number) => {
      b.set({ layer: 'white', kind: KIND.matte, color: '#15191b' }); this.lbox(b, F, lx, ly, 0.02, 0.36, 1.02, 0.26);
      const cs = ['#ff3020', '#ffb020', '#30ff70'];
      for (let i = 0; i < 3; i++) { b.set({ layer: 'white', kind: KIND.traffic, color: cs[i], seed: group * 3 + i }); const yy = ly + 0.7 - i * 0.31; b.quad(F.v(lx - 0.11, yy, 0.16), F.v(lx + 0.11, yy, 0.16), F.v(lx + 0.11, yy + 0.22, 0.16), F.v(lx - 0.11, yy + 0.22, 0.16)); }
    };
    box(-3.4, y + 4.5); box(-0.02, y + 2.5);
    this.col.post(x, z, 0.13, y + 5, true);
  }
  /** Лес на склонах: сосны по шуму плотности. */
  forest(x0: number, z0: number, x1: number, z1: number, step: number, ok: (x: number, z: number, y: number) => boolean) {
    const r = this.r;
    for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
      const px = x + rand(r, -step, step) * 0.5, pz = z + rand(r, -step, step) * 0.5;
      if (fbm(px * 0.013, pz * 0.013, 3) < 0.45 + r() * 0.12) continue;
      const y = this.h(px, pz);
      if (!ok(px, pz, y)) continue;
      this.pine(px, pz, rand(r, 0.85, 1.35));
    }
  }
}
export { col };
