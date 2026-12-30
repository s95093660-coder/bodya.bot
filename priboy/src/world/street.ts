// Уличная обстановка вдоль дорог: фонари, деревья, светофоры, остановки, парапет набережной.
import { pick, rand, randInt, type V2 } from '../core/math';
import { KIND } from './materials';
import { Frame, Kit } from './kit';
import { embZ, JETTIES, PIER, PROM_X, WALL_OFF } from './layout';
import { edgeAt, type REdge, type RNode, type RoadNet } from './roads';
import { SURF } from './ground';
import { kiosk } from './buildings';
import * as L from './landmarks';

export const yawTo = (nx: number, nz: number) => Math.atan2(nx, nz);
export interface Stop { x: number; z: number; yaw: number; name: string; /** точка, где останавливается автобус */ bx: number; bz: number; dx: number; dz: number }

/** Точка сбоку от оси дороги: o > 0 — справа по ходу a→b. */
export function beside(e: REdge, s: number, o: number) {
  const p = edgeAt(e, s);
  return { x: p.x - p.dz * o, z: p.z + p.dx * o, dx: p.dx, dz: p.dz };
}

export function streetProps(k: Kit, roads: RoadNet, stops: Stop[]) {
  const r = k.r;
  const nearStop = (x: number, z: number, d: number) => stops.some((s) => Math.hypot(s.x - x, s.z - z) < d);
  for (const e of roads.edges) {
    if (e.type === 'hill') continue;
    const s0 = e.ta + 9, s1 = e.len - e.tb - 9, hw = e.w / 2, emb = e.name === 'Набережная';
    if (s1 - s0 < 10) continue;
    if (e.type === 'highway') {
      for (let s = s0 + 10; s < s1; s += 46) for (const sg of [1, -1]) if ((Math.round(s / 46) % 2 === 0) === sg > 0) { const p = beside(e, s, sg * (hw + 2.3)); k.lamp(p.x, p.z, yawTo(p.dz * sg, -p.dx * sg)); }
      continue;
    }
    if (e.type === 'avenue') {
      // разделительная: двойные фонари, пальмы и клумбы
      const m0 = e.ta + 19, m1 = e.len - e.tb - 19, n = Math.max(2, Math.round((m1 - m0) / 12.5));
      for (let i = 0; i <= n; i++) {
        const s = m0 + ((m1 - m0) * i) / n, p = edgeAt(e, s), yaw = yawTo(-p.dz, p.dx);
        if (i % 2 === 0) k.lamp(p.x, p.z, yaw, 'avenue');
        else k.palm(p.x, p.z, 1.05);
        for (const q of [-3.6, 3.6]) { const t = edgeAt(e, s + q); if ((i < n || q < 0) && (i > 0 || q > 0)) k.bush(t.x, t.z, 0.95, pick(r, ['box', 'laurel', 'bougain', 'bougain'] as const)); }
      }
      for (const sg of [1, -1]) for (let s = s0 + 2; s < s1; s += 10.5) {
        const p = beside(e, s, sg * (hw + 1.35));
        if (nearStop(p.x, p.z, 5.5)) continue;
        const i = Math.round(s / 10.5);
        if (i % 4 === 3) { const q = beside(e, s, sg * (hw + 4.2)); k.bench(q.x, q.z, yawTo(q.dz * sg, -q.dx * sg)); k.bin(q.x + q.dx * 1.5, q.z + q.dz * 1.5); }
        else { grate(k, p.x, p.z); k.tree(p.x, p.z, 0.95, 'plane'); k.poles.push({ x: p.x, z: p.z, y: k.h(p.x, p.z), yaw: 0, kind: 'plane' }); }
        if (i % 4 === 1) { const q = beside(e, s + 5.2, sg * (hw + 1.2)); if (!nearStop(q.x, q.z, 5)) k.lamp(q.x, q.z, 0, 'park'); }
      }
      continue;
    }
    if (emb) { embankment(k, e, s0, s1, nearStop); continue; }
    const step = e.type === 'port' ? 36 : 29;
    for (let s = s0 + 3, i = 0; s < s1; s += step, i++) {
      const sg = i % 2 ? 1 : -1, sw = sg > 0 ? e.swR : e.swL, p = beside(e, s, sg * (hw + Math.min(0.7, sw * 0.4)));
      if (!nearStop(p.x, p.z, 4)) k.lamp(p.x, p.z, yawTo(p.dz * sg, -p.dx * sg));
    }
    // деревья в палисадниках за тротуаром
    const kind = pick(r, ['linden', 'linden', 'plane', 'oak'] as const);
    if (e.type !== 'port') for (const sg of [1, -1]) for (let s = s0; s < s1; s += rand(r, 9, 14)) {
      const sw = sg > 0 ? e.swR : e.swL, p = beside(e, s, sg * (hw + sw + rand(r, 1.4, 2.2)));
      if (r() < 0.82 && k.col.free(p.x, p.z, 1.5) && !nearStop(p.x, p.z, 5)) k.tree(p.x, p.z, rand(r, 0.8, 1.05), kind);
    }
    for (const sg of [1, -1]) for (let s = s0 + rand(r, 6, 20); s < s1; s += rand(r, 34, 60)) { const p = beside(e, s, sg * (hw + (sg > 0 ? e.swR : e.swL) - 0.4)); if (k.col.free(p.x, p.z, 0.4)) k.bin(p.x, p.z); }
  }
  for (const n of roads.nodes) if (n.light) lights(k, n, roads);
}

function grate(k: Kit, x: number, z: number) {
  const b = k.ch.near(x, z), y = k.h(x, z) + 0.02, h = 0.7;
  b.set({ layer: 'gravel', kind: KIND.matte, color: '#6b5a48' });
  b.quad([x - h, y, z + h], [x + h, y, z + h], [x + h, y, z - h], [x - h, y, z - h]);
}

/** Светофоры стоят у стоп-линии справа и смотрят навстречу водителю. */
function lights(k: Kit, n: RNode, roads: RoadNet) {
  for (const e of n.e) {
    const d = roads.dirFrom(e, n), t = (e.a === n ? e.ta : e.tb) + 5.6, group = Math.abs(d.x) > Math.abs(d.z) ? 1 : 0;
    const rx = d.z, rz = -d.x, o = e.w / 2 + 0.55; // правая сторона для едущего к узлу
    k.trafficLight(n.x + d.x * t + rx * o, n.z + d.z * t + rz * o, yawTo(d.x, d.z), group);
  }
}

const KIOSKS = [['КОФЕ', '#3a2418', '#ffd9a0'], ['ШАУРМА', '#ff5a3c', '#fff3d6'], ['ЦВЕТЫ', '#7b2d5b', '#ffd6ea'], ['ПЕКАРНЯ', '#a65a2e', '#fff0d2'], ['СВЕЖАЯ РЫБА', '#0f6f86', '#f2fff9']] as const;
let kioskI = 0;
function embankment(k: Kit, e: REdge, s0: number, s1: number, nearStop: (x: number, z: number, d: number) => boolean) {
  const r = k.r, hw = e.w / 2;
  for (let s = s0 + 3, i = 0; s < s1; s += 12.5, i++) {
    const a = beside(e, s, hw + 1.5); // south side = справа (дорога идёт с запада на восток)
    if (!nearStop(a.x, a.z, 5)) { grate(k, a.x, a.z); k.palm(a.x, a.z, rand(r, 0.95, 1.2)); }
    if (i % 2 === 0) { const l = beside(e, s + 6, hw + 4.4); k.lamp(l.x, l.z, 0, 'park'); }
    if (i % 2 === 1) { const b = beside(e, s + 2, hw + 6.4); if (Math.abs(b.x - PIER.x) > 8) { k.bench(b.x, b.z, yawTo(-b.dz, b.dx)); k.bin(b.x + 1.6, b.z); } }
    if (i % 5 === 3) { const q = beside(e, s + 4, hw + 5.2); if (Math.abs(q.x - PIER.x) > 12) { const [nm, c1, c2] = KIOSKS[kioskI++ % KIOSKS.length]; kiosk(k, q.x, q.z, yawTo(q.dz, -q.dx), nm, c1, c2); } }
    if (i % 5 === 0) { const q = beside(e, s + 9, hw + 4.2); if (k.col.free(q.x, q.z, 2.6)) { const F = new Frame(q.x, q.z, yawTo(-q.dz, q.dx)); k.flowers(F, 0, 0, 5, 1.3); } }
  }
  for (let s = s0 + 3, i = 0; s < s1; s += 29, i++) { const p = beside(e, s, -(hw + 0.7)); if (!nearStop(p.x, p.z, 4)) k.lamp(p.x, p.z, yawTo(-p.dz, p.dx)); }
}

/** Подпорная стенка, балюстрада и лестницы к пляжу. */
export function seawall(k: Kit, stairs: number[]) {
  const Y = 4.19, x0 = PROM_X[0], x1 = PROM_X[1], step = 6, gap = 3.2;
  const zAt = (x: number) => embZ(x) + WALL_OFF;
  const open = (x: number) => stairs.some((s) => Math.abs(s - x) < gap) || Math.abs(x - PIER.x) < PIER.w / 2 + 0.6 || JETTIES.some((s) => Math.abs(s - x) < 2.4);
  for (let x = x0; x < x1; x += step) {
    const a = x, c = Math.min(x + step, x1), za = zAt(a), zc = zAt(c), b = k.ch.base((a + c) / 2, za), n = k.ch.near((a + c) / 2, za);
    // плиты от края тротуара до стенки
    b.set({ layer: 'plaza', kind: KIND.road, color: '#e8e2d6' });
    b.quad([a, Y, za + 0.1], [c, Y, zc + 0.1], [c, Y, zc - 1.1], [a, Y, za - 1.1], a / 3.4, 0, c / 3.4, 0.35); k.g.quad([a, Y, za + 0.1], [c, Y, zc + 0.1], [c, Y, zc - 1.1], [a, Y, za - 1.1], SURF.walk);
    b.set({ layer: 'sidewalk', kind: KIND.matte, color: '#f0e2c6' });
    const bot = a > 150 ? -4 : 1.2;
    b.wall(a, za + 0.1, c, zc + 0.1, bot, Y - 0.25, step / 3.4, a > 150 ? 2.4 : 0.9, 0.55, 1);
    b.set({ layer: 'plaster', kind: KIND.matte, color: '#f3e8d2' }); b.wall(a, za + 0.2, c, zc + 0.2, Y - 0.3, Y + 0.02, step / 2, 0.15); b.quad([a, Y + 0.02, za + 0.2], [c, Y + 0.02, zc + 0.2], [c, Y + 0.02, zc - 0.2], [a, Y + 0.02, za - 0.2]);
    // балюстрада по два метра, с проёмами для лестниц
    for (let q = 0; q < 3; q++) {
      const p0 = a + ((c - a) * q) / 3, p1 = a + ((c - a) * (q + 1)) / 3, m = (p0 + p1) / 2;
      if (open(m)) continue;
      const z0 = zAt(p0) - 0.05, z1 = zAt(p1) - 0.05;
      b.set({ layer: 'plaster', kind: KIND.matte, color: '#fbf3e0' }); b.beam([p0, Y + 0.95, z0], [p1, Y + 0.95, z1], 0.34, 0.16); b.beam([p0, Y + 0.09, z0], [p1, Y + 0.09, z1], 0.3, 0.16);
      n.set({ layer: 'plaster', kind: KIND.matte, color: '#f1e6cf' }); for (let j = 0; j < 4; j++) { const t = (j + 0.5) / 4, px = p0 + (p1 - p0) * t, pz = z0 + (z1 - z0) * t; n.cyl(px, Y + 0.15, pz, 0.1, 0.07, 0.36, 5, { cap: false, s0: 0.75, s1: 1 }); n.cyl(px, Y + 0.51, pz, 0.07, 0.1, 0.36, 5, { cap: false, s0: 1, s1: 0.8 }); }
      if (q === 0) { b.set({ layer: 'plaster', kind: KIND.matte, color: '#fff6e4' }); b.box(p0, Y, z0, 0.4, 1.12, 0.4); b.box(p0, Y + 1.12, z0, 0.52, 0.1, 0.52); }
      k.col.box(m, (z0 + z1) / 2, p1 - p0 + 0.05, 0.34, Math.atan2(-(z1 - z0), p1 - p0), Y - 4, Y + 1.05, 'rail');
    }
  }
  for (const x of stairs) {
    const z0 = zAt(x), N = 10, D = 4.2, W = gap * 2 - 0.2, b = k.ch.base(x, z0 + 2), low = k.h(x, z0 + D + 1.5);
    const y = (i: number) => Y + ((low - Y) * i) / N;
    for (let i = 0; i < N; i++) { b.set({ layer: 'concrete', kind: KIND.matte, color: '#d9cfbc' }); b.box(x, low - 1, z0 + 0.2 + ((i + 0.5) * D) / N, W, y(i + 0.6) - low + 1, D / N + 0.01, 0, { s0: 0.8 }); }
    k.g.quad([x - W / 2, Y, z0], [x - W / 2, low, z0 + D + 0.4], [x + W / 2, low, z0 + D + 0.4], [x + W / 2, Y, z0], SURF.concrete);
    for (const s of [-1, 1]) { b.set({ layer: 'plaster', kind: KIND.matte, color: '#f3e8d2' }); b.box(x + s * (W / 2 + 0.15), low - 1, z0 + D / 2 + 0.2, 0.36, Y - low + 1.3, D + 0.3, 0, { s0: 0.75 }); k.col.box(x + s * (W / 2 + 0.15), z0 + D / 2 + 0.2, 0.4, D + 0.3, 0, low - 1, Y + 0.6); }
  }
}

/** Остановки на маршруте №17. */
export function makeStops(roads: RoadNet, defs: [string, string, number, string][]): Stop[] {
  const out: Stop[] = [];
  for (const [a, b, t, name] of defs) {
    const e = roads.edges.find((q) => (q.a.id === a && q.b.id === b) || (q.a.id === b && q.b.id === a));
    if (!e) throw new Error(`нет улицы ${a}-${b}`);
    const fw = e.a.id === a, s = fw ? e.len * t : e.len * (1 - t), sg = fw ? 1 : -1, sw = fw ? e.swR : e.swL;
    const p = beside(e, s, sg * (e.w / 2 + Math.min(sw, 5) - 1.05)), q = beside(e, s, sg * (e.w / 2 - 1.75));
    out.push({ x: p.x, z: p.z, yaw: yawTo(p.dz * sg, -p.dx * sg), name, bx: q.x, bz: q.z, dx: p.dx * sg, dz: p.dz * sg });
  }
  return out;
}
export { L };
export type { V2 };
