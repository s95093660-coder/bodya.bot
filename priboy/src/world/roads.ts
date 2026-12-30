// Дорожный граф и геометрия: полотно, бордюры, тротуары, перекрёстки со скруглениями, разметка.
import { clamp, lerp, lineIntersect, smooth, type V2 } from '../core/math';
import { EDGES, NODES, ROAD, type RoadType } from './layout';
import { MeshBuilder, type P3 } from './builder';
import { Ground, SURF, natural, streetY } from './ground';
import { KIND } from './materials';

export interface RNode { id: string; i: number; x: number; z: number; y: number; light: boolean; e: REdge[]; r: number; /** насколько узел выше уровня улиц */ dy: number }
export interface Pt { x: number; z: number; y: number }
export interface REdge {
  i: number; a: RNode; b: RNode; type: RoadType; name: string; w: number; lanes: number; med: number; speed: number;
  /** ширина тротуара справа и слева по ходу a→b */
  swR: number; swL: number;
  pts: Pt[]; cum: number[]; len: number;
  /** где полотно выходит из перекрёстка, считая от каждого конца */
  ta: number; tb: number;
  hill: boolean;
}

export const LIFT = 0.04, CURB = 0.15;

export interface PathPoint { x: number; z: number; y: number; dx: number; dz: number }

/** Точка на оси дороги на расстоянии s от узла a. */
export function edgeAt(e: REdge, s: number, out: PathPoint = { x: 0, z: 0, y: 0, dx: 0, dz: 1 }): PathPoint {
  s = clamp(s, 0, e.len);
  let i = 1;
  while (i < e.cum.length - 1 && e.cum[i] < s) i++;
  const p = e.pts[i - 1], q = e.pts[i], l = e.cum[i] - e.cum[i - 1] || 1, t = (s - e.cum[i - 1]) / l;
  out.x = lerp(p.x, q.x, t); out.z = lerp(p.z, q.z, t); out.y = lerp(p.y, q.y, t);
  out.dx = (q.x - p.x) / l; out.dz = (q.z - p.z) / l;
  return out;
}
/** Направление с усреднением на изломах — чтобы боковые линии не ломались. */
function smoothDir(e: REdge, s: number): V2 {
  const a = edgeAt(e, s - 1.5), ax = a.x, az = a.z, b = edgeAt(e, s + 1.5);
  const l = Math.hypot(b.x - ax, b.z - az) || 1;
  return { x: (b.x - ax) / l, z: (b.z - az) / l };
}

function catmull(p: [number, number][], step: number): [number, number][] {
  if (p.length === 2) {
    const L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), n = Math.max(1, Math.round(L / 12));
    return Array.from({ length: n + 1 }, (_, i) => [lerp(p[0][0], p[1][0], i / n), lerp(p[0][1], p[1][1], i / n)]);
  }
  const out: [number, number][] = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const p1 = p[i], p2 = p[i + 1];
    const p0 = p[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = p[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

export interface Corner { n: RNode; ei: REdge; ej: REdge; inner: P3[]; outer: P3[]; walk: boolean }

export class RoadNet {
  nodes: RNode[] = [];
  edges: REdge[] = [];
  byId = new Map<string, RNode>();
  corners: Corner[] = [];
  ground: Ground;

  constructor(ground: Ground) {
    this.ground = ground;
    for (const d of NODES) { const r: RNode = { id: d.id, i: this.nodes.length, x: d.x, z: d.z, y: 0, light: !!d.light, e: [], r: 6, dy: 0 }; this.nodes.push(r); this.byId.set(d.id, r); }
    for (const d of EDGES) {
      const a = this.byId.get(d.a)!, b = this.byId.get(d.b)!, k = ROAD[d.type];
      const hill = d.type === 'hill' || d.type === 'highway';
      const raw = catmull([[a.x, a.z], ...(d.via ?? []), [b.x, b.z]], d.type === 'hill' ? 5 : 9);
      const e: REdge = { i: this.edges.length, a, b, type: d.type, name: d.name, w: k.w, lanes: k.lanes, med: k.med, speed: k.speed, swR: d.swR ?? k.sw, swL: d.swL ?? k.sw, pts: raw.map(([x, z]) => ({ x, z, y: 0 })), cum: [0], len: 0, ta: 0, tb: 0, hill };
      for (let i = 1; i < raw.length; i++) e.cum.push(e.cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
      e.len = e.cum[e.cum.length - 1];
      this.edges.push(e); a.e.push(e); b.e.push(e);
    }
    this.profile();
    this.trim();
  }

  other(e: REdge, n: RNode) { return e.a === n ? e.b : e.a; }
  /** Единичное направление ребра наружу из узла. */
  dirFrom(e: REdge, n: RNode): V2 {
    const [p, q] = e.a === n ? [e.pts[0], e.pts[1]] : [e.pts[e.pts.length - 1], e.pts[e.pts.length - 2]];
    const l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    return { x: (q.x - p.x) / l, z: (q.z - p.z) / l };
  }

  private profile() {
    for (const n of this.nodes) { let s = 0, k = 0; for (let dx = -12; dx <= 12; dx += 6) for (let dz = -12; dz <= 12; dz += 6) { s += natural(n.x + dx, n.z + dz); k++; } n.y = n.id[0] === 'm' || n.id[0] === 'l' || n.id[0] === 'h' ? s / k : streetY(n.x, n.z); if (n.id[0] === 'p' || n.id === 'd7' || n.id === 'c7') n.y = n.id === 'c7' ? n.y : 3.4 + (n.id === 'd7' ? 1.2 : 0); }
    for (const id of ['h0', 'h6']) this.byId.get(id)!.y = 27; // шоссе уходит в тоннели, а не лезет на холм
    for (const n of this.nodes) n.dy = n.y - streetY(n.x, n.z);
    for (const e of this.edges) {
      const m = e.pts.length;
      if (!e.hill && e.type !== 'port') { for (let i = 0; i < m; i++) e.pts[i].y = streetY(e.pts[i].x, e.pts[i].z) + this.blend(e, e.cum[i]); continue; }
      const ys = e.pts.map((p) => natural(p.x, p.z));
      ys[0] = e.a.y; ys[m - 1] = e.b.y;
      if (e.type === 'port') { for (let i = 0; i < m; i++) ys[i] = lerp(e.a.y, e.b.y, e.a.id === 'd7' ? smooth(10, 50, e.cum[i]) : e.cum[i] / e.len); }
      else {
        const it = e.type === 'hill' ? 90 : 60, G = Math.max(0.115, (Math.abs(e.a.y - e.b.y) / e.len) * 1.06);
        for (let k = 0; k < it; k++) for (let i = 1; i < m - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4;
        // ограничение уклона: проходы вперёд и назад, затем мягкое сглаживание изломов
        for (let k = 0; k < 6; k++) {
          for (let i = 1; i < m - 1; i++) { const mx = (e.cum[i] - e.cum[i - 1]) * G; ys[i] = clamp(ys[i], ys[i - 1] - mx, ys[i - 1] + mx); }
          for (let i = m - 2; i > 0; i--) { const mx = (e.cum[i + 1] - e.cum[i]) * G; ys[i] = clamp(ys[i], ys[i + 1] - mx, ys[i + 1] + mx); }
          for (let i = 1; i < m - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 4 + ys[i + 1]) / 6;
        }
      }
      for (let i = 0; i < m; i++) e.pts[i].y = ys[i];
    }
    for (const g of [-1, 1]) { const y = streetY(g * 560, -232); this.ground.carve([{ x: g * 556, z: -232.5, y }, { x: g * 640, z: -232.5, y }], 9, 19, 0); } // выемка под железнодорожный тоннель
    for (const e of this.edges) if (!e.hill && e.type !== 'port' && Math.max(Math.abs(e.a.dy), Math.abs(e.b.dy)) > 0.5) this.ground.carve(e.pts, e.w / 2 + Math.max(e.swL, e.swR) + 0.6, e.w / 2 + Math.max(e.swL, e.swR) + 16, 0.2);
    for (const e of this.edges) if (e.hill || e.type === 'port') this.ground.carve(e.pts, e.w / 2 + (e.type === 'hill' ? 7.5 : 8.5), e.w / 2 + (e.type === 'hill' ? 26 : 24), 0.2);
  }

  /** Насколько каждое ребро отступает от центра перекрёстка. */
  private trim() {
    for (const n of this.nodes) {
      const es = n.e.map((e) => ({ e, d: this.dirFrom(e, n) })).sort((p, q) => Math.atan2(p.d.z, p.d.x) - Math.atan2(q.d.z, q.d.x));
      n.e = es.map((x) => x.e);
      const t = new Map<REdge, number>();
      if (es.length === 1) t.set(es[0].e, 0);
      else for (let i = 0; i < es.length; i++) {
        const p = es[i], q = es[(i + 1) % es.length];
        const K = this.cornerPoint(n, p.e, p.d, q.e, q.d, 0);
        const ang = Math.acos(clamp(p.d.x * q.d.x + p.d.z * q.d.z, -1, 1));
        const rc = ang > 2.85 ? 0.5 : p.e.type === 'hill' || q.e.type === 'hill' ? 7 : 5.5;
        const ti = (K.x - n.x) * p.d.x + (K.z - n.z) * p.d.z + rc, tj = (K.x - n.x) * q.d.x + (K.z - n.z) * q.d.z + rc;
        t.set(p.e, Math.max(t.get(p.e) ?? 0, ti, 0.5)); t.set(q.e, Math.max(t.get(q.e) ?? 0, tj, 0.5));
      }
      let r = 0;
      for (const [e, v] of t) { if (e.a === n) e.ta = v; else e.tb = v; r = Math.max(r, v); }
      n.r = r;
    }
  }

  /** Ширина тротуара ребра со стороны +90° от направления «из узла». */
  private swSide(e: REdge, n: RNode, plus: boolean) { return e.a === n ? (plus ? e.swR : e.swL) : plus ? e.swL : e.swR; }

  private cornerPoint(n: RNode, ei: REdge, di: V2, ej: REdge, dj: V2, out: 0 | 1): V2 {
    const oi = ei.w / 2 + out * this.swSide(ei, n, true), oj = ej.w / 2 + out * this.swSide(ej, n, false);
    const ax = n.x - di.z * oi, az = n.z + di.x * oi, bx = n.x + dj.z * oj, bz = n.z - dj.x * oj;
    const cr = di.x * dj.z - di.z * dj.x;
    if (Math.abs(cr) < 0.12) return { x: (ax + bx) / 2, z: (az + bz) / 2 };
    return lineIntersect(ax, az, di.x, di.z, bx, bz, dj.x, dj.z) ?? { x: (ax + bx) / 2, z: (az + bz) / 2 };
  }

  /** Плавный переход к узлу, который стоит не на уровне городских улиц (порт). */
  private blend(e: REdge, s: number) { return e.a.dy * (1 - smooth(14, 100, s)) + e.b.dy * (1 - smooth(14, 100, e.len - s)); }
  /** Высота поверхности дороги в точке ребра. */
  private yAt(e: REdge, x: number, z: number, s: number): number {
    if (e.hill || e.type === 'port') return edgeAt(e, s).y + LIFT;
    return streetY(x, z) + this.blend(e, s) + LIFT;
  }

  build(get: (x: number, z: number) => MeshBuilder) {
    const g = this.ground;
    const V = (p: V2, y: number): P3 => [p.x, y, p.z];
    for (const e of this.edges) {
      const s0 = e.ta, s1 = e.len - e.tb;
      if (s1 <= s0) continue;
      const lit = (n: RNode) => n.light || (n.e.length > 2 && !e.hill && e.type !== 'port');
      const zA = lit(e.a) && s1 - s0 > 30, zB = lit(e.b) && s1 - s0 > 30;
      // нарезка по длине: зебры, стоп-линии, обычное полотно
      const cuts: { s0: number; s1: number; k: 'road' | 'zebra' | 'stop' | 'plain' }[] = [];
      let a = s0, b = s1;
      if (zA) { cuts.push({ s0: a, s1: a + 0.8, k: 'plain' }, { s0: a + 0.8, s1: a + 4.8, k: 'zebra' }, { s0: a + 4.8, s1: a + 6.2, k: 'plain' }, { s0: a + 6.2, s1: a + 6.7, k: 'stop' }); a += 6.7; }
      if (zB) b -= 6.7;
      const n = Math.max(1, Math.round((b - a) / (e.type === 'hill' ? 5 : 10)));
      for (let i = 0; i < n; i++) cuts.push({ s0: lerp(a, b, i / n), s1: lerp(a, b, (i + 1) / n), k: 'road' });
      if (zB) cuts.push({ s0: b, s1: b + 0.5, k: 'stop' }, { s0: b + 0.5, s1: b + 1.9, k: 'plain' }, { s0: b + 1.9, s1: b + 5.9, k: 'zebra' }, { s0: b + 5.9, s1: b + 6.7, k: 'plain' });
      const hw = e.w / 2, hm = e.med / 2;
      const side = (s: number, o: number): P3 => {
        const p = edgeAt(e, s), px = p.x, pz = p.z;
        // на концах направление должно совпасть с направлением в узле
        const d = s < s0 + 1.6 ? this.dirFrom(e, e.a) : s > s1 - 1.6 ? { x: -this.dirFrom(e, e.b).x, z: -this.dirFrom(e, e.b).z } : smoothDir(e, s);
        const x = px - d.z * o, z = pz + d.x * o;
        return [x, this.yAt(e, x, z, s), z];
      };
      for (const c of cuts) {
        const mid = edgeAt(e, (c.s0 + c.s1) / 2);
        const mb = get(mid.x, mid.z);
        const strip = (o0: number, o1: number, layer: any, u0: number, u1: number, v0: number, v1: number, color = '#ffffff') => {
          const L0 = side(c.s0, o0), R0 = side(c.s0, o1), R1 = side(c.s1, o1), L1 = side(c.s1, o0);
          mb.set({ layer, kind: KIND.road, color, seed: 0 });
          mb.quad(L0, R0, R1, L1, u0, v0, u1, v1);
          g.quad(L0, R0, R1, L1, SURF.asphalt);
        };
        const v0 = c.s0 / 8, v1 = c.s1 / 8, len = c.s1 - c.s0;
        const medHere = e.med > 0 && c.k === 'road' && c.s0 > s0 + 9 && c.s1 < s1 - 9;
        if (c.k === 'zebra') strip(-hw, hw, 'zebra', 0, Math.round(e.w) / 8, 0, 1);
        else if (c.k === 'plain') strip(-hw, hw, 'asphalt', 0, e.w / 8, v0, v1);
        else if (c.k === 'stop') { const inc = c.s0 < e.len / 2 ? -1 : 1; if (inc > 0) { strip(-hw, 0, 'asphalt', 0, hw / 8, v0, v1); strip(0, hw, 'stopline', 0, 1, 0, 0.1); } else { strip(-hw, 0, 'stopline', 0, 1, 0, 0.1); strip(0, hw, 'asphalt', 0, hw / 8, v0, v1); } }
        else if (e.lanes === 2) {
          const m = medHere ? hm : 0;
          strip(m, hw, 'roadhalf', 0, 1, v0, v1);
          { // левая половина зеркально
            const L0 = side(c.s0, -hw), R0 = side(c.s0, -m), R1 = side(c.s1, -m), L1 = side(c.s1, -hw);
            mb.quad(L0, R0, R1, L1, 1, v0, 0, v1); g.quad(L0, R0, R1, L1, SURF.asphalt);
          }
          if (medHere) this.median(e, c.s0, c.s1, hm, side, mb);
        } else strip(-hw, hw, e.type === 'lane' ? 'asphalt' : 'road2', 0, 1, v0, v1);
        // тротуары
        for (const sg of [1, -1]) {
          const sw = sg > 0 ? e.swR : e.swL;
          if (sw <= 0) {
            if (e.type === 'highway' || e.type === 'hill') this.shoulder(c.s0, c.s1, sg, hw, side, mb, len);
            continue;
          }
          const up = (p: P3): P3 => [p[0], p[1] + CURB, p[2]];
          const i0 = side(c.s0, sg * hw), i1 = side(c.s1, sg * hw), o0 = side(c.s0, sg * (hw + sw)), o1 = side(c.s1, sg * (hw + sw)), k0 = side(c.s0, sg * (hw + 0.22)), k1 = side(c.s1, sg * (hw + 0.22));
          mb.set({ layer: 'concrete', kind: KIND.matte, color: '#d9d5cc' });
          if (sg > 0) { mb.quad(i1, i0, up(i0), up(i1), 0, 0, len / 6, 0.02, 0.75, 1); mb.quad(up(i0), up(k0), up(k1), up(i1), 0, 0, 0.04, len / 6); }
          else { mb.quad(i0, i1, up(i1), up(i0), 0, 0, len / 6, 0.02, 0.75, 1); mb.quad(up(k0), up(i0), up(i1), up(k1), 0, 0, 0.04, len / 6); }
          mb.set({ layer: sw > 6 ? 'plaza' : 'sidewalk', kind: KIND.road, color: '#e8e2d6' });
          if (sg > 0) mb.quad(up(k0), up(o0), up(o1), up(k1), 0, c.s0 / 3.4, sw / 3.4, c.s1 / 3.4); else mb.quad(up(o0), up(k0), up(k1), up(o1), 0, c.s0 / 3.4, sw / 3.4, c.s1 / 3.4);
          const dn = (p: P3): P3 => [p[0], p[1] - 0.45, p[2]];
          mb.set({ layer: 'concrete', kind: KIND.matte, color: '#a8a397' });
          if (sg > 0) mb.quad(dn(o0), dn(o1), up(o1), up(o0), 0, 0, len / 6, 0.1); else mb.quad(dn(o1), dn(o0), up(o0), up(o1), 0, 0, len / 6, 0.1);
          if (sg > 0) g.quad(up(i0), up(o0), up(o1), up(i1), SURF.walk); else g.quad(up(o0), up(i0), up(i1), up(o1), SURF.walk);
        }
      }
    }
    for (const n of this.nodes) this.node(n, get, V);
  }

  private median(e: REdge, s0: number, s1: number, hm: number, side: (s: number, o: number) => P3, mb: MeshBuilder) {
    const up = (p: P3, h = CURB): P3 => [p[0], p[1] + h, p[2]];
    const L0 = side(s0, -hm), L1 = side(s1, -hm), R0 = side(s0, hm), R1 = side(s1, hm), li0 = side(s0, -hm + 0.25), li1 = side(s1, -hm + 0.25), ri0 = side(s0, hm - 0.25), ri1 = side(s1, hm - 0.25);
    const len = s1 - s0;
    mb.set({ layer: 'concrete', kind: KIND.matte, color: '#d9d5cc' });
    mb.quad(L1, L0, up(L0), up(L1), 0, 0, len / 6, 0.02); mb.quad(R0, R1, up(R1), up(R0), 0, 0, len / 6, 0.02);
    mb.quad(up(L0), up(li0), up(li1), up(L1), 0, 0, 0.04, len / 6); mb.quad(up(ri0), up(R0), up(R1), up(ri1), 0, 0, 0.04, len / 6);
    // торцы
    mb.quad(L0, R0, up(R0), up(L0), 0, 0, 1, 0.02); mb.quad(R1, L1, up(L1), up(R1), 0, 0, 1, 0.02);
    mb.set({ layer: 'lawn', kind: KIND.matte, color: '#5f8a3a' });
    mb.quad(up(li0, 0.2), up(ri0, 0.2), up(ri1, 0.2), up(li1, 0.2), 0, s0 / 4, 1, s1 / 4);
    this.ground.quad(up(L0), up(R0), up(R1), up(L1), SURF.grass);
  }

  private shoulder(s0: number, s1: number, sg: number, hw: number, side: (s: number, o: number) => P3, mb: MeshBuilder, len: number) {
    const i0 = side(s0, sg * hw), i1 = side(s1, sg * hw), o0 = side(s0, sg * (hw + 1.8)), o1 = side(s1, sg * (hw + 1.8)), f0 = side(s0, sg * (hw + 3.6)), f1 = side(s1, sg * (hw + 3.6));
    const dn = (p: P3, d: number): P3 => [p[0], p[1] - d, p[2]];
    mb.set({ layer: 'gravel', kind: KIND.matte, color: '#b9a88c' });
    if (sg > 0) { mb.quad(i0, dn(o0, 0.05), dn(o1, 0.05), i1, 0, 0, 0.4, len / 5); mb.quad(dn(o0, 0.05), dn(f0, 0.7), dn(f1, 0.7), dn(o1, 0.05), 0, 0, 0.4, len / 5); this.ground.quad(i0, dn(o0, 0.05), dn(o1, 0.05), i1, SURF.dirt); }
    else { mb.quad(dn(o0, 0.05), i0, i1, dn(o1, 0.05), 0, 0, 0.4, len / 5); mb.quad(dn(f0, 0.7), dn(o0, 0.05), dn(o1, 0.05), dn(f1, 0.7), 0, 0, 0.4, len / 5); this.ground.quad(dn(o0, 0.05), i0, i1, dn(o1, 0.05), SURF.dirt); }
  }

  private node(n: RNode, get: (x: number, z: number) => MeshBuilder, V: (p: V2, y: number) => P3) {
    const g = this.ground, mb = get(n.x, n.z);
    const es = n.e.map((e) => ({ e, d: this.dirFrom(e, n), t: e.a === n ? e.ta : e.tb }));
    if (es.length === 1) return;
    const flat = es.some((x) => x.e.hill || x.e.type === 'port');
    const yOf = (x: number, z: number, e: REdge, t: number) => (e.hill || e.type === 'port' ? edgeAt(e, e.a === n ? t : e.len - t).y + LIFT : streetY(x, z) + n.dy + LIFT);
    const cy = n.y + LIFT;
    const ring: P3[] = [];
    const SEG = 6;
    for (let i = 0; i < es.length; i++) {
      const p = es[i], q = es[(i + 1) % es.length];
      const hi = p.e.w / 2, hj = q.e.w / 2, si = this.swSide(p.e, n, true), sj = this.swSide(q.e, n, false);
      const Pi = { x: n.x + p.d.x * p.t - p.d.z * hi, z: n.z + p.d.z * p.t + p.d.x * hi }, Pj = { x: n.x + q.d.x * q.t + q.d.z * hj, z: n.z + q.d.z * q.t - q.d.x * hj };
      const Qi = { x: Pi.x - p.d.z * si, z: Pi.z + p.d.x * si }, Qj = { x: Pj.x + q.d.z * sj, z: Pj.z - q.d.x * sj };
      const K = this.cornerPoint(n, p.e, p.d, q.e, q.d, 0), Ko = this.cornerPoint(n, p.e, p.d, q.e, q.d, 1);
      const yi = yOf(Pi.x, Pi.z, p.e, p.t), yj = yOf(Pj.x, Pj.z, q.e, q.t);
      // правый край ребра p (со стороны −n) уже добавлен предыдущим углом
      const inner: P3[] = [], outer: P3[] = [];
      for (let k = 0; k <= SEG; k++) {
        const t = k / SEG, u = 1 - t;
        const f = (a: V2, c: V2, b: V2): V2 => ({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.z + 2 * u * t * c.z + t * t * b.z });
        const ip = f(Pi, K, Pj), op = f(Qi, Ko, Qj);
        const y = flat ? lerp(yi, yj, smooth(0, 1, t)) : streetY(ip.x, ip.z) + n.dy + LIFT;
        inner.push(V(ip, y)); outer.push(V(op, flat ? y : streetY(op.x, op.z) + n.dy + LIFT));
      }
      ring.push(...inner);
      const walk = si > 0.1 && sj > 0.1;
      this.corners.push({ n, ei: p.e, ej: q.e, inner, outer, walk });
      const up = (a: P3): P3 => [a[0], a[1] + CURB, a[2]], dn = (a: P3): P3 => [a[0], a[1] - 0.45, a[2]];
      if (si > 0.1 || sj > 0.1) {
        for (let k = 0; k < SEG; k++) {
          const a = inner[k], b = inner[k + 1], c = outer[k + 1], d = outer[k];
          mb.set({ layer: 'concrete', kind: KIND.matte, color: '#d9d5cc' });
          mb.quad(a, b, up(b), up(a), 0, 0, 0.3, 0.02, 0.75, 1);
          mb.set({ layer: Math.max(si, sj) > 6 ? 'plaza' : 'sidewalk', kind: KIND.road, color: '#e8e2d6' });
          const uvq = (P: P3): [number, number] => [P[0] / 3.4, P[2] / 3.4];
          mb.triangle(up(a), up(b), up(c), uvq(a), uvq(b), uvq(c)); mb.triangle(up(a), up(c), up(d), uvq(a), uvq(c), uvq(d));
          mb.set({ layer: 'concrete', kind: KIND.matte, color: '#a8a397' });
          mb.quad(dn(c), dn(d), up(d), up(c), 0, 0, 0.3, 0.1);
          g.quad(up(a), up(b), up(c), up(d), SURF.walk);
        }
      } else if (p.e.hill && q.e.hill) {
        mb.set({ layer: 'gravel', kind: KIND.matte, color: '#b9a88c' });
        for (let k = 0; k < SEG; k++) {
          const a = inner[k], b = inner[k + 1];
          const o = (P: P3): P3 => { const l = Math.hypot(P[0] - n.x, P[2] - n.z) || 1; return [P[0] + ((P[0] - n.x) / l) * 3.4, P[1] - 0.5, P[2] + ((P[2] - n.z) / l) * 3.4]; };
          mb.quad(a, b, o(b), o(a), 0, 0, 0.5, 0.6);
        }
      }
    }
    // полотно перекрёстка веером
    mb.set({ layer: 'asphalt', kind: KIND.road, color: '#ffffff' });
    const c: P3 = [n.x, cy, n.z], uv = (p: P3): [number, number] => [p[0] / 8, p[2] / 8];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.01) continue;
      const cr = (a[0] - c[0]) * (b[2] - c[2]) - (a[2] - c[2]) * (b[0] - c[0]);
      if (cr > 0) mb.triangle(c, b, a, uv(c), uv(b), uv(a)); else mb.triangle(c, a, b, uv(c), uv(a), uv(b));
      g.tri(...c, ...a, ...b, SURF.asphalt);
    }
  }

  /** Ближайшая точка на дорожной сети. */
  nearest(x: number, z: number, filter?: (e: REdge) => boolean): { e: REdge; s: number; d: number } {
    let best = { e: this.edges[0], s: 0, d: Infinity };
    for (const e of this.edges) {
      if (filter && !filter(e)) continue;
      for (let i = 1; i < e.pts.length; i++) {
        const a = e.pts[i - 1], b = e.pts[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1);
        const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        if (d < best.d) best = { e, s: e.cum[i - 1] + t * Math.sqrt(l2), d };
      }
    }
    return best;
  }

  /** Кратчайший маршрут по дорогам; возвращает точки оси. o.yaw — куда смотрит машина (разворот на месте стоит дороже), o.dir — в какую сторону нужно ехать мимо цели. */
  route(x0: number, z0: number, x1: number, z1: number, o: { yaw?: number; dir?: [number, number] } = {}): V2[] {
    const A = this.nearest(x0, z0), B = this.nearest(x1, z1);
    const pa = edgeAt(A.e, A.s), look = o.yaw === undefined ? 0 : pa.dx * Math.sin(o.yaw) + pa.dz * Math.cos(o.yaw), turn = (d: 1 | -1) => (look * d < -0.35 ? 70 : 0);
    const pb = edgeAt(B.e, B.s), along = o.dir ? pb.dx * o.dir[0] + pb.dz * o.dir[1] : 0, want = Math.abs(along) < 0.3 ? 0 : Math.sign(along);
    const pt = (e: REdge, s: number): V2 => { const p = edgeAt(e, s); return { x: p.x, z: p.z }; };
    const seg = (e: REdge, s: number, t: number): V2[] => { const r: V2[] = [pt(e, s)]; const st = s < t ? 1 : -1; for (const [i, c] of (st > 0 ? e.cum.map((c, i) => [i, c]) : e.cum.map((c, i) => [i, c]).reverse())) if (st > 0 ? c > s && c < t : c < s && c > t) r.push({ x: e.pts[i].x, z: e.pts[i].z }); r.push(pt(e, t)); return r; };
    const N = this.nodes.length, D = new Float64Array(N).fill(Infinity), prev: (REdge | null)[] = new Array(N).fill(null), done = new Uint8Array(N);
    D[A.e.a.i] = A.s + turn(-1); D[A.e.b.i] = A.e.len - A.s + turn(1);
    const goal = (n: RNode) => (n === B.e.a && want >= 0 ? B.s : n === B.e.b && want <= 0 ? B.e.len - B.s : Infinity), sd = B.s >= A.s ? 1 : -1;
    let best = A.e === B.e && (!want || want === sd) ? Math.abs(B.s - A.s) + turn(sd) : Infinity, bn: RNode | null = null; const direct = best < Infinity;
    for (;;) {
      let u = -1, m = Infinity;
      for (let i = 0; i < N; i++) if (!done[i] && D[i] < m) { m = D[i]; u = i; }
      if (u < 0 || m >= best) break;
      done[u] = 1;
      const nu = this.nodes[u];
      const gg = m + goal(nu);
      if (gg < best) { best = gg; bn = nu; }
      for (const e of nu.e) { if (want && e === B.e) continue; const v = this.other(e, nu); const w = m + e.len * (e.type === 'hill' ? 1.25 : e.type === 'lane' ? 1.2 : 1); if (w < D[v.i]) { D[v.i] = w; prev[v.i] = e; } }
    }
    if (!bn) return direct ? seg(A.e, A.s, B.s) : want ? this.route(x0, z0, x1, z1, { yaw: o.yaw }) : [{ x: x0, z: z0 }, { x: x1, z: z1 }];
    const path: V2[] = [];
    let cur = bn;
    const chain: { e: REdge; from: RNode }[] = [];
    while (prev[cur.i]) { const e = prev[cur.i]!, f = this.other(e, cur); chain.unshift({ e, from: f }); cur = f; }
    path.push(...seg(A.e, A.s, cur === A.e.a ? 0 : A.e.len));
    for (const c of chain) path.push(...(c.from === c.e.a ? seg(c.e, 0, c.e.len) : seg(c.e, c.e.len, 0)));
    path.push(...seg(B.e, bn === B.e.a ? 0 : B.e.len, B.s));
    const out: V2[] = [];
    for (const p of path) { const l = out[out.length - 1]; if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 0.5) out.push(p); }
    return out;
  }
  /** Длина маршрута по дорогам, м. */
  length(x0: number, z0: number, x1: number, z1: number, o: { yaw?: number; dir?: [number, number] } = {}): number { const r = this.route(x0, z0, x1, z1, o); let L = Math.hypot(r[0].x - x0, r[0].z - z0) + Math.hypot(r[r.length - 1].x - x1, r[r.length - 1].z - z1); for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); return L; }
}
