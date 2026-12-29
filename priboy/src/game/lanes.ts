// Полосы движения и траектории: общая геометрия для трафика, автобусов, гонщиков и полиции.
import { clamp, smooth, type V2 } from '../core/math';
import { edgeAt, type PathPoint, type REdge, type RNode, type RoadNet } from '../world/roads';
import { LIGHT_CYCLE, U } from '../world/materials';

export const LANES: Record<REdge['type'], number[]> = { avenue: [3.75, 7.25], highway: [1.875, 5.625], street: [2.15], lane: [1.7], port: [2.5], hill: [2.0] };
export interface Way { e: REdge; dir: 1 | -1; lane: number }
export interface Pose { x: number; z: number; yaw: number }
const pp: PathPoint = { x: 0, z: 0, y: 0, dx: 0, dz: 1 };

/** Точка на полосе: s — путь от начала движения по ребру. */
export function lanePose(w: Way, s: number, out: Pose, off = LANES[w.e.type][w.lane]): Pose {
  const a = w.dir > 0 ? s : w.e.len - s; edgeAt(w.e, a - 1.2, pp); let dx = pp.x, dz = pp.z; edgeAt(w.e, a + 1.2, pp); dx = (pp.x - dx) * w.dir; dz = (pp.z - dz) * w.dir;
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; edgeAt(w.e, a, pp);
  out.x = pp.x - dz * off; out.z = pp.z + dx * off; out.yaw = Math.atan2(dx, dz); return out;
}
export const endNode = (w: Way): RNode => (w.dir > 0 ? w.e.b : w.e.a);
export const startNode = (w: Way): RNode => (w.dir > 0 ? w.e.a : w.e.b);
/** Отступ от узла в начале и в конце движения по ребру. */
export const trimIn = (w: Way) => (w.dir > 0 ? w.e.ta : w.e.tb);
export const trimOut = (w: Way) => (w.dir > 0 ? w.e.tb : w.e.ta);
export const hasZebra = (n: RNode) => n.e.length >= 3 && !n.e.some((e) => e.hill || e.type === 'port');
/** Где остановиться перед узлом, м от начала ребра. */
export const stopAt = (w: Way) => w.e.len - trimOut(w) - (hasZebra(endNode(w)) ? 7.2 : 1.2);

/** 0 — зелёный, 1 — жёлтый, 2 — красный для подъезжающего к узлу. */
export function lightFor(w: Way, t = U.uTime.value): 0 | 1 | 2 {
  const n = endNode(w); if (!n.light) return 0;
  const p = w.dir > 0 ? [w.e.pts[w.e.pts.length - 2], w.e.pts[w.e.pts.length - 1]] : [w.e.pts[1], w.e.pts[0]], g = Math.abs(p[1].z - p[0].z) >= Math.abs(p[1].x - p[0].x) ? 0 : 1, q = (t + g * 13) % LIGHT_CYCLE;
  return q < 10.5 ? 0 : q < 13 ? 1 : 2;
}
/** Можно ли пешеходу идти через ребро e у узла n (машины по e стоят). */
export function walkLight(n: RNode, e: REdge): boolean {
  if (!n.light) return true;
  const w: Way = { e, dir: e.b === n ? 1 : -1, lane: 0 }, t = U.uTime.value; return lightFor(w, t) === 2 && lightFor(w, t + 5) === 2;
}

export type Turn = 'left' | 'straight' | 'right' | 'back';
export interface Move { to: Way; kind: Turn; ang: number }
export function moves(net: RoadNet, w: Way): Move[] {
  const n = endNode(w), a = lanePose(w, w.e.len - trimOut(w), { x: 0, z: 0, yaw: 0 }).yaw, L = LANES[w.e.type].length, out: Move[] = [];
  for (const e of n.e) {
    if (e === w.e) continue;
    const dir: 1 | -1 = e.a === n ? 1 : -1, d = net.dirFrom(e, n), b = Math.atan2(d.x, d.z), ang = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const kind: Turn = ang > 0.6 ? 'left' : ang < -0.6 ? 'right' : 'straight', M = LANES[e.type].length;
    if (L > 1 && kind === 'left' && w.lane !== 0) continue; if (L > 1 && kind === 'right' && w.lane !== L - 1) continue;
    out.push({ to: { e, dir, lane: M === 1 ? 0 : kind === 'left' ? 0 : kind === 'right' ? M - 1 : Math.min(w.lane, M - 1) }, kind, ang });
  }
  if (!out.length) { if (n.e.length > 1) for (const e of n.e) if (e !== w.e) { const M = LANES[e.type].length; out.push({ to: { e, dir: e.a === n ? 1 : -1, lane: Math.min(w.lane, M - 1) }, kind: 'straight', ang: 0 }); } if (!out.length) out.push({ to: { e: w.e, dir: (-w.dir) as 1 | -1, lane: 0 }, kind: 'back', ang: Math.PI }); }
  return out;
}

/** Кривая проезда узла с таблицей длины дуги. */
export class Curve {
  len = 0; private P: number[]; private lut: number[] = [0];
  constructor(a: Pose, b: Pose) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), t = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))), k = d * (0.34 + 0.2 * smooth(0.3, 1.6, t));
    this.P = [a.x, a.z, a.x + Math.sin(a.yaw) * k, a.z + Math.cos(a.yaw) * k, b.x - Math.sin(b.yaw) * k, b.z - Math.cos(b.yaw) * k, b.x, b.z];
    let px = a.x, pz = a.z; for (let i = 1; i <= 14; i++) { const [x, z] = this.at(i / 14); this.len += Math.hypot(x - px, z - pz); this.lut.push(this.len); px = x; pz = z; }
  }
  private at(t: number): [number, number] { const u = 1 - t, P = this.P, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [P[0] * a + P[2] * b + P[4] * c + P[6] * d, P[1] * a + P[3] * b + P[5] * c + P[7] * d]; }
  pose(s: number, out: Pose): Pose {
    s = clamp(s, 0, this.len); let i = 1; while (i < 14 && this.lut[i] < s) i++; const t = (i - 1 + (s - this.lut[i - 1]) / Math.max(1e-6, this.lut[i] - this.lut[i - 1])) / 14, u = 1 - t, P = this.P;
    [out.x, out.z] = this.at(t); const dx = 3 * u * u * (P[2] - P[0]) + 6 * u * t * (P[4] - P[2]) + 3 * t * t * (P[6] - P[4]), dz = 3 * u * u * (P[3] - P[1]) + 6 * u * t * (P[5] - P[3]) + 3 * t * t * (P[7] - P[5]); out.yaw = Math.atan2(dx, dz); return out;
  }
}

/** Сдвигает осевой маршрут на правую полосу и сглаживает повороты. */
export function lanePath(net: RoadNet, pts: V2[], extra = 0): V2[] {
  if (pts.length < 2) return pts;
  const L: V2[] = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / 7)); for (let k = i === 1 ? 0 : 1; k <= n; k++) L.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }); }
  const cache = new Map<number, number>();
  const O = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, k = Math.floor(i / 4); let off = cache.get(k); if (off === undefined) { off = LANES[net.nearest(p.x, p.z).e.type][0]; cache.set(k, off); } off += extra; return { x: p.x - (dz / l) * off, z: p.z + (dx / l) * off }; });
  for (let k = 0; k < 2; k++) for (let i = 1; i < O.length - 1; i++) { O[i].x = (O[i - 1].x + O[i].x * 2 + O[i + 1].x) / 4; O[i].z = (O[i - 1].z + O[i].z * 2 + O[i + 1].z) / 4; }
  return O;
}
