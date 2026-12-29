// Пешеходы: ходят по тротуарам, переходят по зебрам, болтают, отдыхают и отскакивают от машин.
import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapPi, type V2 } from '../core/math';
import { Human, type Mode } from '../entities/rig';
import { SHAPES, type Look } from '../../shared/wardrobe';
import type { City } from '../world/city';
import { edgeAt, type PathPoint, type REdge, type RNode } from '../world/roads';
import type { World } from './carbody';
import { hasZebra, walkLight } from './lanes';
import type { Blob } from './traffic';

interface WP { x: number; z: number; gate?: { n: RNode; e: REdge } }
export interface Ped {
  h: Human; x: number; y: number; z: number; yaw: number; v: number; path: WP[]; e: REdge | null; dir: 1 | -1; side: 1 | -1; lat: number; pace: number;
  st: 'walk' | 'idle' | 'flee' | 'down' | 'dodge'; t: number; hp: number; kx: number; kz: number; stuck: number; wait: number; crossing: boolean; mode: Mode; say: number; id: number; seen: number;
}
const pp: PathPoint = { x: 0, z: 0, y: 0, dx: 0, dz: 1 };
const pickOf = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
/** Наряды прохожих: вес, верх, низ, обувь, головной убор и деталь с их долей. pair — низ подобран к верху, f — только женский. */
const WEAR: { w: number; t: string; b: string; s: string; h?: [number, string]; a?: [number, string]; pair?: 1; f?: 1 }[] = [
  { w: 4, t: 'tee_white tee_black tee_coral tee_olive tee_wave tee_night telnyashka', b: 'jeans_blue jeans_light jeans_black shorts_denim chino_sand cargo_olive', s: 'sneak_white sneak_black sneak_navy sneak_red', h: [0.18, 'cap_navy cap_white cap_black panama'], a: [0.3, 'shades bag backpack phones glasses'] },
  { w: 2.6, t: 'hoodie_grey hoodie_black hoodie_sun hoodie_tide', b: 'jeans_blue jeans_black jeans_light cargo_black sport_grey sport_black', s: 'sneak_white sneak_black sneak_red', h: [0.25, 'cap_black cap_navy beanie beanie_black'], a: [0.4, 'backpack backpack_black phones bag'] },
  { w: 1.6, t: 'track_red track_navy', b: 'sport_black sport_navy', s: 'sneak_white sneak_black', h: [0.35, 'cap_black cap_white'], a: [0.2, 'bag phones'], pair: 1 },
  { w: 2, t: 'denim denim_black bomber_navy bomber_olive leather leather_tan', b: 'jeans_black jeans_blue cargo_black cargo_olive chino_sand', s: 'boots boots_black sneak_white sneak_black', h: [0.2, 'flatcap beanie_black cap_black'], a: [0.25, 'shades bag glasses'] },
  { w: 1.8, t: 'shirt_blue shirt_white', b: 'chino_sand pants_navy pants_suit jeans_black', s: 'oxford oxford_tan sneak_white', a: [0.4, 'glasses bag backpack_black'] },
  { w: 0.9, t: 'suit_black suit_navy suit_sand', b: 'pants_suit pants_navy pants_sand', s: 'oxford oxford_tan', a: [0.3, 'glasses shades'], pair: 1 },
  { w: 2.6, t: 'shirt_palm shirt_sunset tee_white tee_coral telnyashka', b: 'shorts_aqua shorts_coral shorts_denim', s: 'sneak_white sneak_navy', h: [0.4, 'panama cap_white panama'], a: [0.45, 'shades shades bag'] },
  { w: 3.4, t: 'tee_white tee_black tee_coral shirt_white shirt_blue telnyashka tee_wave', b: 'skirt_coral skirt_black skirt_denim', s: 'sneak_white sneak_red', h: [0.15, 'panama cap_white'], a: [0.35, 'shades bag glasses'], f: 1 },
];
const word = (s: string) => pickOf(s.split(' '));
export function randomLook(): Look {
  const sex: 0 | 1 = Math.random() < 0.5 ? 1 : 0, L = WEAR.filter((x) => sex || !x.f); let r = Math.random() * L.reduce((a, x) => a + x.w, 0), o = L[0]; for (const x of L) { r -= x.w; if (r <= 0) { o = x; break; } }
  const t = o.t.split(' '), i = (Math.random() * t.length) | 0, b = o.b.split(' '), old = Math.random() < 0.14;
  return { sex, skin: Math.random() < 0.8 ? (Math.random() * 3) | 0 : 3 + ((Math.random() * 2) | 0), hair: sex ? pickOf([3, 4, 6, 9, 10, 1, 5, 6, 3]) : pickOf([0, 1, 2, 5, 7, 1, 8, 2, 0]), hairC: old ? 6 : pickOf([0, 0, 1, 1, 2, 3, 4, 5]), face: sex ? 0 : pickOf([0, 0, 0, 1, 1, 2, 3]), shape: (Math.random() * SHAPES.length) | 0, top: t[i], bottom: o.pair ? b[i] : pickOf(b), shoes: word(o.s), hat: o.h && Math.random() < o.h[0] ? word(o.h[1]) : 'none_hat', acc: o.a && Math.random() < o.a[0] ? word(o.a[1]) : 'none_acc' };
}
let pid = 100000;

export class Peds {
  list: Ped[] = []; target = 14; /** Гонка: дорогу не переходят. */ stay = false; private pool: Human[] = []; private looks: Look[] = []; private scene: THREE.Object3D; private city: City; private W: World; private spawnT = 0; private frame = 0;
  constructor(scene: THREE.Object3D, city: City, W: World) { this.scene = scene; this.city = city; this.W = W; for (let i = 0; i < 18; i++) this.looks.push(randomLook()); }

  private point(e: REdge, s: number, side: number, lat: number): WP { edgeAt(e, s, pp); const sw = side > 0 ? e.swR : e.swL, o = side * (e.w / 2 + Math.min(sw, 6) * (0.5 + lat)); return { x: pp.x - pp.dz * o, z: pp.z + pp.dx * o }; }
  /** Дополняет путь: вдоль квартала, затем за угол или через дорогу. side — относительно направления ребра a→b. */
  private extend(p: Ped) {
    const e = p.e!, n = p.dir > 0 ? e.b : e.a, end = p.dir > 0 ? e.len - e.tb - 1.5 : e.ta + 1.5, s0 = p.path.length ? this.city.roads.nearest(p.path[p.path.length - 1].x, p.path[p.path.length - 1].z, (x) => x === e).s : this.city.roads.nearest(p.x, p.z, (x) => x === e).s;
    for (let s = s0 + p.dir * 9; p.dir > 0 ? s < end : s > end; s += p.dir * 9) p.path.push(this.point(e, s, p.side, p.lat));
    // правая сторона ребра, если смотреть из узла наружу
    const rightOut = (e.a === n) === p.side > 0, cs = this.city.roads.corners.filter((c) => c.n === n), k = cs.find((c) => (rightOut ? c.ei === e : c.ej === e));
    if (!k || n.e.length < 2) { p.dir = (-p.dir) as 1 | -1; return; }
    const mid = k.outer.length ? k.outer[k.outer.length >> 1] : null, inn = k.inner.length ? k.inner[k.inner.length >> 1] : null; const cx = mid && inn ? inn[0] * (0.5 - p.lat * 0.6) + mid[0] * (0.5 + p.lat * 0.6) : n.x, cz = mid && inn ? inn[2] * (0.5 - p.lat * 0.6) + mid[2] * (0.5 + p.lat * 0.6) : n.z;
    if (mid && inn) p.path.push({ x: cx, z: cz });
    if (hasZebra(n) && Math.random() < 0.45) { // переходим своё или соседнее ребро
      const x = Math.random() < 0.5 ? k.ei : k.ej, right = x === k.ei, sd = (x.a === n) === right ? 1 : -1, zs = x.a === n ? x.ta + 2.8 : x.len - x.tb - 2.8, off = x.w / 2 + 0.75;
      edgeAt(x, zs, pp); const A = { x: pp.x - pp.dz * off * sd, z: pp.z + pp.dx * off * sd }, B = { x: pp.x + pp.dz * off * sd, z: pp.z - pp.dx * off * sd }; p.path.push(A, { ...B, gate: { n, e: x } }); p.e = x; p.side = (-sd) as 1 | -1; p.dir = x.a === n ? 1 : -1; if (Math.random() < 0.5) { /* за переходом — вдоль этой же улицы */ } return;
    }
    const o = rightOut ? k.ej : k.ei; p.side = ((o.a === n) === !rightOut ? 1 : -1) as 1 | -1; p.e = o; p.dir = o.a === n ? 1 : -1;
  }
  private human(look: Look): Human { const h = this.pool.pop(); if (h) { h.setLook(look); h.mode = 'free'; this.scene.add(h.root); return h; } const n = new Human(look, 1, 0.96 + Math.random() * 0.08); this.scene.add(n.root); return n; }
  add(x: number, z: number, o: Partial<Ped> & { look?: Look } = {}): Ped {
    if (Math.random() < 0.3) this.looks[(Math.random() * this.looks.length) | 0] = randomLook();
    const h = this.human(o.look ?? pickOf(this.looks)), p: Ped = { h, x, z, y: this.W.ground.height(x, z), yaw: Math.random() * 6.28, v: 0, path: [], e: null, dir: 1, side: 1, lat: (Math.random() - 0.5) * 0.62, pace: 1.15 + Math.random() * 0.55, st: 'walk', t: 0, hp: 3, kx: 0, kz: 0, stuck: 0, wait: 0, crossing: false, mode: 'free', say: 0, id: pid++, seen: 0, ...o };
    this.list.push(p); return p;
  }
  remove(p: Ped) { const i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); p.h.root.removeFromParent(); if (this.pool.length < 8) this.pool.push(p.h); else p.h.dispose(); }
  clear() { while (this.list.length) this.remove(this.list[0]); }

  private trySpawn(px: number, pz: number, camX: number, camZ: number, camYaw: number, first: boolean) {
    const vis = (x: number, z: number) => { const dx = x - camX, dz = z - camZ, d = Math.hypot(dx, dz); return !first && (d < 22 || (d < 70 && (dx * Math.sin(camYaw) + dz * Math.cos(camYaw)) / d > 0.45)); };
    if (Math.random() < 0.16) { const B = this.city.benches.filter((b) => { const d = Math.hypot(b.x - px, b.z - pz); return d > 14 && d < 95 && !vis(b.x, b.z) && !this.list.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < 1.5); }); if (B.length) { const b = pickOf(B), p = this.add(b.x + Math.sin(b.yaw) * 0.02, b.z + Math.cos(b.yaw) * 0.02, { yaw: b.yaw, st: 'idle', mode: 'bench', t: 40 + Math.random() * 60 }); p.h.mode = 'bench'; return; } }
    const a = Math.random() * 6.283, r = (first ? 6 : 24) + Math.random() * 78, x0 = px + Math.sin(a) * r, z0 = pz + Math.cos(a) * r, near = this.city.roads.nearest(x0, z0, (e) => e.swR > 1 && e.type !== 'port'); if (near.d > 26) return;
    const e = near.e, side = Math.random() < 0.5 ? 1 : -1, s = clamp(near.s, e.ta + 3, e.len - e.tb - 3), lat = (Math.random() - 0.5) * 0.62, q = this.point(e, s, side, lat); if (vis(q.x, q.z) || !this.W.col.free(q.x, q.z, 0.45)) return;
    const R = Math.random();
    if (R < 0.12) { const p = this.add(q.x, q.z, { st: 'idle', mode: 'phone', t: 14 + Math.random() * 20 }); p.h.mode = 'phone'; p.e = e; p.side = side; p.lat = lat; return; }
    if (R < 0.22) { const yaw = Math.random() * 6.28, sx = Math.sin(yaw) * 0.55, sz = Math.cos(yaw) * 0.55; if (!this.W.col.free(q.x + sx, q.z + sz, 0.5) || !this.W.col.free(q.x - sx, q.z - sz, 0.5)) return; for (const g of [1, -1]) { const p = this.add(q.x + sx * g, q.z + sz * g, { yaw: g > 0 ? yaw + Math.PI : yaw, st: 'idle', mode: g > 0 ? 'talk' : 'free', t: 22 + Math.random() * 26 }); p.h.mode = p.mode; p.e = e; p.side = side; } return; }
    const jog = R > 0.92, p = this.add(q.x, q.z, { lat, pace: jog ? 3.1 : 1.1 + Math.random() * 0.6 }); p.e = e; p.dir = Math.random() < 0.5 ? 1 : -1; p.side = side; this.extend(p); if (p.path[0]) p.yaw = Math.atan2(p.path[0].x - p.x, p.path[0].z - p.z);
  }

  fill(px: number, pz: number) { for (let i = 0; i < 200 && this.list.length < this.target; i++) this.trySpawn(px, pz, px, pz, 0, true); }

  update(dt: number, px: number, pz: number, camX: number, camZ: number, camYaw: number, cars: Blob[], hour: number, wet: number) {
    this.frame++; this.spawnT -= dt; const want = Math.round(this.target * (hour < 5.5 || hour > 23.3 ? 0.35 : hour > 21.5 ? 0.7 : 1) * (1 - wet * 0.35));
    if (this.list.length < want && this.spawnT <= 0) { this.spawnT = 0.15; this.trySpawn(px, pz, camX, camZ, camYaw, false); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], cd = Math.hypot(p.x - camX, p.z - camZ), front = (p.x - camX) * Math.sin(camYaw) + (p.z - camZ) * Math.cos(camYaw) > 0;
      if (cd > 125 || (cd > 62 && !front) || (this.list.length > want + 3 && cd > 40 && !front)) { this.remove(p); continue; }
      const skip = cd > 70 ? 4 : cd > 38 ? 2 : 1; if ((this.frame + i) % skip) continue; this.step(p, dt * skip, cars, cd);
    }
  }

  private step(p: Ped, dt: number, cars: Blob[], cd: number) {
    p.t -= dt; p.say = Math.max(0, p.say - dt); let tx = 0, tz = 0, sp = 0;
    if (p.st === 'down') { p.kx = damp(p.kx, 0, 2.6, dt); p.kz = damp(p.kz, 0, 2.6, dt); this.move(p, p.kx * dt, p.kz * dt); p.h.mode = 'down'; if (p.t <= 0) { p.st = 'flee'; p.t = 5; p.h.mode = 'free'; p.path = []; } this.sync(p, dt, 0, cd); return; }
    if (p.st !== 'dodge' && p.st !== 'flee') { // машина летит на нас
      for (const c of cars) { if (c.v < 4) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > 5 + c.v * 0.75) continue; const { vx, vz } = c, l = Math.hypot(vx, vz) || 1, al = (dx * vx + dz * vz) / l, la = (dx * -vz + dz * vx) / l; if (al > 0 && al < c.v * 1.1 + 3 && Math.abs(la) < 1.9) { p.st = 'dodge'; p.t = 0.75; const s = Math.sign(la) || 1; p.kx = (-vz / l) * s; p.kz = (vx / l) * s; p.h.mode = 'free'; break; } }
    }
    if (p.st === 'dodge') { tx = p.kx; tz = p.kz; sp = 5.2; if (p.t <= 0) { p.st = 'walk'; p.t = 0; } }
    else if (p.st === 'flee') { if (!p.path.length && p.e) { p.dir = (-p.dir) as 1 | -1; this.extend(p); } sp = 4.8; if (p.t <= 0) p.st = 'walk'; }
    else if (p.st === 'idle') { if (p.t <= 0 && p.mode !== 'bench') { p.st = 'walk'; p.mode = p.h.mode = 'free'; if (!p.e) { const n = this.city.roads.nearest(p.x, p.z, (e) => e.swR > 1); p.e = n.e; } p.path = []; } }
    else sp = p.pace;
    if (sp > 0 && p.st !== 'dodge') {
      if (p.path.length < 2 && p.e) this.extend(p);
      const w = p.path[0]; if (w) {
        const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1; tx = dx / d; tz = dz / d;
        if (w.gate && !p.crossing) { // ждём у зебры
          let ok = !this.stay && walkLight(w.gate.n, w.gate.e); if (ok) for (const c of cars) { if (c.v < 1.5) continue; const { vx, vz } = c, mx = (p.x + w.x) / 2 - c.x, mz = (p.z + w.z) / 2 - c.z, D = Math.hypot(mx, mz); if (D < 6 + c.v * 1.8 && (mx * vx + mz * vz) / (D * Math.hypot(vx, vz) || 1) > 0.75) { ok = false; break; } }
          p.wait += dt; if (ok || (p.wait > 9 && !w.gate.n.light && !this.stay)) { p.crossing = true; p.wait = 0; } else { sp = 0; p.yaw = dampAngle(p.yaw, Math.atan2(tx, tz), 5, dt); }
        } else if (w.gate) sp = Math.max(sp, 1.7);
        if (d < 0.55 + sp * 0.06) { p.path.shift(); p.crossing = false; }
      }
    }
    p.v = damp(p.v, sp, sp > p.v ? 6 : 10, dt); if (p.v > 0.05 && (tx || tz)) { p.yaw = dampAngle(p.yaw, Math.atan2(tx, tz), p.st === 'dodge' ? 20 : 7, dt); const mx = Math.sin(p.yaw) * p.v * dt, mz = Math.cos(p.yaw) * p.v * dt, x0 = p.x, z0 = p.z; this.move(p, mx, mz); const g = Math.hypot(p.x - x0, p.z - z0); if (sp > 0.5 && g < p.v * dt * 0.35) { p.stuck += dt; if (p.stuck > 1) { p.path.shift(); p.stuck = 0; if (Math.random() < 0.4) p.path = []; } } else p.stuck = Math.max(0, p.stuck - dt); }
    this.sync(p, dt, p.v, cd);
  }
  private pt = { x: 0, z: 0 };
  private move(p: Ped, dx: number, dz: number) { this.pt.x = p.x + dx; this.pt.z = p.z + dz; if (p.mode !== 'bench') this.W.col.resolve(this.pt, 0.27, p.y, 1.6); const h = this.W.ground.height(this.pt.x, this.pt.z); if (Math.abs(h - p.y) > 1.1) return; p.x = this.pt.x; p.z = this.pt.z; p.y = damp(p.y, h, 16, 0.033); }
  private sync(p: Ped, dt: number, v: number, cd: number) { p.h.lod(cd < 26 ? 1 : 0); p.h.mesh.castShadow = cd < 40; p.h.update(dt, v); p.h.root.position.set(p.x, p.y, p.z); p.h.root.rotation.y = p.yaw; }

  /** Машина сбила: падает, но встаёт. */
  knock(p: Ped, vx: number, vz: number) { if (p.st === 'down') return; p.st = 'down'; p.t = 3 + Math.random() * 1.6; p.kx = vx * 0.85; p.kz = vz * 0.85; p.yaw = Math.atan2(-vx, -vz); p.mode = 'free'; p.h.mode = 'down'; }
  /** Удар рукой. */
  punch(p: Ped, fx: number, fz: number): 'hit' | 'down' { p.hp--; p.h.flinch = 1; if (p.hp <= 0) { this.knock(p, fx * 2.4, fz * 2.4); p.hp = 3; return 'down'; } p.st = 'flee'; p.t = 6; p.mode = p.h.mode = 'free'; p.path = []; return 'hit'; }
  scare(x: number, z: number, r: number) { for (const p of this.list) if (p.st !== 'down' && Math.hypot(p.x - x, p.z - z) < r) { p.st = 'flee'; p.t = 4 + Math.random() * 3; p.mode = p.h.mode = 'free'; p.path = []; } }
  nearest(x: number, z: number, r: number, yaw?: number): Ped | null { let b: Ped | null = null, bd = r; for (const p of this.list) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd && (yaw === undefined || Math.abs(wrapPi(Math.atan2(p.x - x, p.z - z) - yaw)) < 1.1)) { bd = d; b = p; } } return b; }
}
export type { V2 };
