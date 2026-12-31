// Трафик: машины едут по полосам, соблюдают светофоры, уступают на перекрёстках и пропускают пешеходов.
import * as THREE from 'three';
import { clamp, damp, wrapPi } from '../core/math';
import type { Livery } from '../entities/carspec';
import { Human } from '../entities/rig';
import type { City } from '../world/city';
import type { REdge, RNode } from '../world/roads';
import { IDLE, type World } from './carbody';
import { citizen, pickCar, rider } from './fleet';
import { Curve, endNode, hasZebra, lanePose, LANES, lightFor, moves, startNode, stopAt, trimIn, trimOut, type Move, type Pose, type Way } from './lanes';
import { Vehicle } from './vehicle';

/** Препятствие для водителей: круг на земле. */
export interface Blob { x: number; z: number; r: number; id: number; v: number; vx: number; vz: number; ped?: boolean; /** машина трафика */ tr?: boolean }
type State = 'lane' | 'turn' | 'shoved' | 'rejoin' | 'stopped';
export interface TCar {
  v: Vehicle; w: Way; s: number; sp: number; st: State; mv: Move | null; cv: Curve | null; wait: number; t: number; ghost: number; k: number; honk: number; rider: Human | null; blocked: number;
  /** Пока не 0 — водитель стоит у обочины (авария, остановка полицией). */
  hold: number; side: number;
}
const tmp: Pose = { x: 0, z: 0, yaw: 0 };

export class Traffic {
  cars: TCar[] = []; private pool = new Map<string, Vehicle[]>(); private scene: THREE.Object3D; private city: City; private W: World;
  target = 14; density = 1; private spawnT = 0; private inNode = new Map<RNode, Set<TCar>>();
  /** Столкновение игрока с машиной трафика. */
  onHonk: ((x: number, z: number) => void) | null = null;
  /** Машины с сиреной: им уступают дорогу. */
  sirens: { x: number; z: number; yaw: number; v: number }[] = [];
  constructor(scene: THREE.Object3D, city: City, W: World) { this.scene = scene; this.city = city; this.W = W; }

  private make(id: string, lv: Livery): Vehicle {
    const p = this.pool.get(id + lv)?.pop(), st = citizen(id, lv), v = p ?? new Vehicle(id, st, 'traffic', lv);
    if (p) { v.vis.apply(st); v.hp = 100; v.refreshPower(); }
    v.driver = -1; v.dirt = Math.random() * 0.45; this.scene.add(v.group); return v;
  }
  /** Ставит машину на полосу; возвращает null, если место занято. */
  spawn(w: Way, s: number, blobs: Blob[], id?: string, lv: Livery = 'none'): TCar | null {
    lanePose(w, s, tmp); for (const b of blobs) if (Math.hypot(b.x - tmp.x, b.z - tmp.z) < 10 + b.r) return null; for (const c of this.cars) if (Math.hypot(c.v.x - tmp.x, c.v.z - tmp.z) < 13) return null;
    const [i, l] = id ? [id, lv] : pickCar(w.e), v = this.make(i, l), sp = w.e.speed * (0.8 + Math.random() * 0.3); v.body.place(tmp.x, tmp.z, tmp.yaw, this.W.ground); v.lights = false; v.siren = false; v.blink = 0;
    const c: TCar = { v, w, s, sp: sp * 0.7, st: 'lane', mv: null, cv: null, wait: 0, t: 0, ghost: 0, k: 0.86 + Math.random() * 0.26, honk: 0, rider: null, blocked: 0, hold: 0, side: 0 };
    if (v.spec.cls === 'moto') { const h = new Human(rider(i), 1); h.sit(v.group, v.vis.model, 'moto'); h.update(0.05, 0, true); c.rider = h; }
    this.cars.push(c); return c;
  }
  remove(c: TCar) { this.leave(c); const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); if (c.rider) { c.rider.dispose(); c.rider = null; } c.v.group.removeFromParent(); const k = c.v.spec.id + (c.v.vis.style.look?.livery ?? 'none'), l = this.pool.get(k) ?? []; if (l.length < 4) { l.push(c.v); this.pool.set(k, l); } else c.v.dispose(); }
  /** Берёт в поток уже стоящую на улице машину: после поездки с другом его дорога не пропадает, а едет дальше сама. */
  adopt(v: Vehicle, sp: number): boolean {
    const near = this.city.roads.nearest(v.x, v.z), e = near.e, M = LANES[e.type].length; let best: { w: Way; s: number } | null = null, bd = 3.2; if (near.d > 16) return false;
    for (const dir of [1, -1] as const) for (let lane = 0; lane < M; lane++) { const w: Way = { e, dir, lane }, s = dir > 0 ? near.s : e.len - near.s; if (s < trimIn(w) + 2 || s > stopAt(w) - 2) continue; lanePose(w, s, tmp); const d = Math.hypot(tmp.x - v.x, tmp.z - v.z); if (d < bd && Math.cos(tmp.yaw - v.body.yaw) > 0.75) { bd = d; best = { w, s }; } }
    if (!best) return false; for (const c of this.cars) if (Math.hypot(c.v.x - v.x, c.v.z - v.z) < 6) return false;
    v.role = 'traffic'; v.driver = -1; v.locked = false; const c: TCar = { v, w: best.w, s: best.s, sp: Math.max(0, sp), st: 'lane', mv: null, cv: null, wait: 0, t: 0, ghost: 1, k: 0.86 + Math.random() * 0.26, honk: 0, rider: null, blocked: 0, hold: 0, side: 0 };
    if (v.spec.cls === 'moto') { const h = new Human(rider(v.spec.id), 1); h.sit(v.group, v.vis.model, 'moto'); h.update(0.05, 0, true); c.rider = h; } this.cars.push(c); return true;
  }
  /** Забирает машину из трафика (игрок пересел за руль). */
  release(c: TCar): Vehicle { this.leave(c); const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); if (c.rider) { c.rider.dispose(); c.rider = null; } c.v.driver = 0; c.v.blink = 0; return c.v; }
  clear() { while (this.cars.length) this.remove(this.cars[0]); }
  private leave(c: TCar) { for (const s of this.inNode.values()) s.delete(c); }

  private occupy(c: TCar, n: RNode): boolean {
    const m = c.mv!, set = this.inNode.get(n) ?? new Set<TCar>(); this.inNode.set(n, set); if (n.e.length < 3) return true;
    for (const o of set) {
      if (o === c || !o.mv) continue; if (o.w.e === c.w.e && o.w.dir === c.w.dir) continue;
      if (o.mv.to.e === m.to.e && o.mv.to.lane === m.to.lane) return false; if (o.mv.kind === 'right' && m.kind === 'right') continue;
      const opp = Math.abs(wrapPi(o.v.body.yaw - c.v.body.yaw)) > 2.4 && o.st === 'lane'; if (opp && o.mv.kind !== 'left' && m.kind !== 'left') continue; if (n.light && o.mv.kind === 'straight' && m.kind === 'straight' && this.parallel(o, c)) continue;
      return false;
    }
    // налево — только если встречные далеко
    if (n.light && m.kind === 'left') for (const o of this.cars) if (o !== c && o.st === 'lane' && endNode(o.w) === n && o.w.e !== c.w.e && o.mv?.kind !== 'left' && lightFor(o.w) === 0) { const d = stopAt(o.w) - o.s; if (d > -2 && d < 8 + o.sp * 2.2) return false; }
    set.add(c); return true;
  }
  private parallel(a: TCar, b: TCar) { const d = (c: TCar) => { const p = c.w.dir > 0 ? c.w.e.pts : [...c.w.e.pts].reverse(), q = p[p.length - 1], r = p[p.length - 2]; return Math.abs(q.z - r.z) > Math.abs(q.x - r.x); }; return d(a) === d(b); }

  update(dt: number, px: number, pz: number, camX: number, camZ: number, camYaw: number, blobs: Blob[], hour: number) {
    const want = this.want(hour);
    this.spawnT -= dt;
    if (this.cars.length < want && this.spawnT <= 0) { this.spawnT = 0.12; this.trySpawn(px, pz, camX, camZ, camYaw, blobs); }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i], d = Math.hypot(c.v.x - px, c.v.z - pz), front = (c.v.x - camX) * Math.sin(camYaw) + (c.v.z - camZ) * Math.cos(camYaw) > -6;
      if (d > 300 || (d > 150 && !front) || (c.t > 14 && c.st !== 'lane' && c.st !== 'turn' && d > 40 && !front) || this.cars.length > want + 4 && d > 120 && !front) { this.remove(c); continue; }
      this.step(c, dt, blobs);
    }
  }
  private want(hour: number) { return Math.round(this.target * this.density * (hour < 6 || hour > 22 ? 0.55 : hour > 7.5 && hour < 9.5 ? 1.15 : 1)); }
  /** Заново расставляет поток вокруг точки: после переезда улица не должна быть пустой. */
  fill(x: number, z: number, hour: number) { this.clear(); const n = this.want(hour); for (let i = 0; i < 160 && this.cars.length < n; i++) this.trySpawn(x, z, x, z, 0, [{ x, z, r: 9, id: 0, v: 0, vx: 0, vz: 0 }], true); }
  private trySpawn(px: number, pz: number, camX: number, camZ: number, camYaw: number, blobs: Blob[], first = false) {
    const a = Math.random() * Math.PI * 2, r = (first ? 12 : 70) + Math.random() * 150, near = this.city.roads.nearest(px + Math.sin(a) * r, pz + Math.cos(a) * r), e = near.e; if (near.d > 60) return;
    const M = LANES[e.type].length, w: Way = { e, dir: Math.random() < 0.5 ? 1 : -1, lane: (Math.random() * M) | 0 }, s = w.dir > 0 ? near.s : e.len - near.s; if (s < trimIn(w) + 3 || s > stopAt(w) - 4) return;
    lanePose(w, s, tmp); const dx = tmp.x - camX, dz = tmp.z - camZ, d = Math.hypot(dx, dz), f = (dx * Math.sin(camYaw) + dz * Math.cos(camYaw)) / (d || 1); if (first ? d < 14 : d < 45 || (f > 0.55 && d < 150)) return; this.spawn(w, s, blobs);
  }

  /** Свободный путь впереди по траектории: расстояние до помехи и её скорость. */
  private ahead(c: TCar, reach: number, blobs: Blob[]): { d: number; v: number; ped: boolean } {
    const half = c.v.spec.L / 2, W = c.v.spec.W / 2 + 0.3; let best = 1e9, bv = 0, ped = false;
    for (let q = half + 0.4; q < reach + half; q += 2.2) {
      this.future(c, q, tmp);
      for (const b of blobs) { if (b.id === c.v.id) continue; if (c.ghost > 0 && b.tr) continue; const dx = b.x - tmp.x, dz = b.z - tmp.z, R = b.r + W; if (dx * dx + dz * dz < R * R && q - half < best) { best = Math.max(0, q - half - b.r * 0.5); bv = Math.max(0, b.vx * Math.sin(tmp.yaw) + b.vz * Math.cos(tmp.yaw)); ped = !!b.ped; } }
      if (best < 1e8) break;
    }
    return { d: best, v: bv, ped };
  }
  /** Поза через q метров пути. */
  private future(c: TCar, q: number, out: Pose): Pose {
    if (c.st === 'turn' && c.cv) { const r = c.cv.len - c.s; if (q <= r) return c.cv.pose(c.s + q, out); return lanePose(c.mv!.to, trimIn(c.mv!.to) + q - r, out); }
    const end = c.w.e.len - trimOut(c.w); if (c.s + q <= end || !c.mv) return lanePose(c.w, Math.min(c.s + q, c.w.e.len), out, this.off(c));
    const m = c.mv, cv = (c.cv ??= new Curve(lanePose(c.w, end, { x: 0, z: 0, yaw: 0 }), lanePose(m.to, trimIn(m.to), { x: 0, z: 0, yaw: 0 }))), o = c.s + q - end; return o <= cv.len ? cv.pose(o, out) : lanePose(m.to, trimIn(m.to) + o - cv.len, out);
  }
  /** Прижимается ли водитель вправо: сирена близко сзади или навстречу. */
  private giveWay(c: TCar): boolean {
    for (const S of this.sirens) { const dx = c.v.x - S.x, dz = c.v.z - S.z; if (dx * dx + dz * dz > 3600) continue; const s = Math.sin(S.yaw), k = Math.cos(S.yaw), f = dx * s + dz * k, l = Math.abs(dx * k - dz * s); if (f < -3 || l > 9 || (S.v < 1 && f > 25)) continue; const same = Math.cos(c.v.body.yaw - S.yaw); if (same > 0.6 ? c.w.lane === LANES[c.w.e.type].length - 1 : same < -0.6 && f < 40) return true; }
    return false;
  }
  /** Не выезжает на перекрёсток, к которому подлетает сирена. */
  private sirenAt(c: TCar, n: RNode): boolean { for (const S of this.sirens) { const dx = n.x - S.x, dz = n.z - S.z, d = Math.hypot(dx, dz); if (d < 12 + S.v * 3 && d < 60 && dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw) > d * 0.6 && Math.abs(Math.cos(c.v.body.yaw - S.yaw)) < 0.6) return true; } return false; }
  private off(c: TCar) { return LANES[c.w.e.type][c.w.lane] + c.side; }

  private step(c: TCar, dt: number, blobs: Blob[]) {
    const v = c.v, b = v.body; c.t += dt; c.ghost = Math.max(0, c.ghost - dt); c.honk = Math.max(0, c.honk - dt);
    if (c.st === 'shoved') { b.step(dt, { ...IDLE, brk: b.speed > 0.6 ? 0.55 : 0, hand: b.speed < 1.5 }, this.W); c.wait -= dt; v.blink = 2; if (c.wait <= 0 && b.speed < 1.2) { if (v.hp < 45 || b.sunk) { c.st = 'stopped'; c.t = 0; } else { c.st = 'rejoin'; c.t = 0; } } return; }
    if (c.st === 'stopped') { v.blink = 2; c.sp = 0; return; }
    if (c.st === 'rejoin') { this.rejoin(c, dt, blobs); return; }
    if (!c.mv) { const M = moves(this.city.roads, c.w), g = M.filter((m) => !(v.spec.L > 7 && (m.to.e.type === 'lane' || m.to.e.type === 'hill'))); const L = g.length ? g : M; c.mv = L[(Math.random() * L.length) | 0]; }
    let v0 = c.w.e.speed * c.k * (this.W.wet > 0.4 ? 0.85 : 1), gap = 1e9, lead = 0;
    const a = this.ahead(c, 7 + c.sp * 2.3, blobs); if (a.d < 1e8) { gap = a.d; lead = a.v; }
    v.blink = c.mv.kind === 'left' && (c.st === 'turn' || c.w.e.len - c.s < 34) ? 1 : c.mv.kind === 'right' && (c.st === 'turn' || c.w.e.len - c.s < 34) ? -1 : 0;
    if (c.st === 'lane') {
      const n = endNode(c.w), stop = stopAt(c.w), d = stop - c.s; if (this.sirens.length && this.giveWay(c)) c.hold = Math.max(c.hold, 0.8); if (c.hold > 0) { c.hold -= dt; v0 = 0; c.side = damp(c.side, 1.1, 1.2, dt); v.blink = 2; } else c.side = damp(c.side, 0, 1.2, dt);
      const tv = c.mv.kind === 'straight' ? v0 : c.mv.kind === 'back' ? 3 : c.w.e.type === 'highway' ? 8 : 5.4; if (d < 40) v0 = Math.min(v0, Math.sqrt(tv * tv + 2 * 2.2 * Math.max(0, d)));
      const held = this.inNode.get(n)?.has(c);
      if (!held && d < 30 && d > -1.6) { const L = lightFor(c.w), red = L === 2 || (L === 1 && d > c.sp * 0.9); let ok = !red && !(this.sirens.length && this.sirenAt(c, n)); if (ok && d < 3 + c.sp * 1.1) ok = this.occupy(c, n); if (!ok && d < 3 + c.sp * 2.4 + (red ? 30 : 0)) { if (d < gap) { gap = Math.max(0.05, d); lead = 0; } } }
      else if (!held && d <= -1.6) this.occupy(c, n);
    } else v0 = Math.min(v0, c.mv.kind === 'straight' ? 1e9 : c.mv.kind === 'back' ? 3 : 5.6);
    // интеллектуальная модель следования (IDM)
    const A = v.spec.L > 7 ? 1.3 : 2.1, B = 2.8, s0 = 1.9, sst = s0 + Math.max(0, c.sp * 1.05 + (c.sp * (c.sp - lead)) / (2 * Math.sqrt(A * B)));
    let acc = v0 < 0.1 ? -3.4 : A * (1 - Math.pow(c.sp / v0, 4)); if (gap < 1e8) acc -= A * Math.pow(sst / Math.max(gap, 0.12), 2); acc = clamp(acc, -9, A); c.sp = Math.max(0, c.sp + acc * dt); if (gap < 0.5) c.sp = 0;
    // разбираем заторы: кто простоял дольше — проезжает
    if (c.sp < 0.25 && a.d < 5 && !a.ped && c.hold <= 0) { c.blocked += dt; if (c.blocked > 5.5 + (v.id % 5)) { c.ghost = 2.6; c.blocked = 0; } if (c.blocked > 2.2 && c.honk <= 0 && Math.random() < dt * 0.5) { c.honk = 5; this.onHonk?.(v.x, v.z); } } else c.blocked = Math.max(0, c.blocked - dt);

    c.s += c.sp * dt;
    if (c.st === 'lane' && c.s >= c.w.e.len - trimOut(c.w)) { const end = c.w.e.len - trimOut(c.w); c.cv ??= new Curve(lanePose(c.w, end, { x: 0, z: 0, yaw: 0 }), lanePose(c.mv.to, trimIn(c.mv.to), { x: 0, z: 0, yaw: 0 })); c.s -= end; c.st = 'turn'; }
    if (c.st === 'turn' && c.s >= c.cv!.len) { const n = startNode(c.mv.to); c.s = c.s - c.cv!.len + trimIn(c.mv.to); c.w = c.mv.to; c.mv = null; c.cv = null; c.st = 'lane'; this.inNode.get(n)?.delete(c); }
    if (c.st === 'turn') c.cv!.pose(c.s, tmp); else lanePose(c.w, c.s, tmp, this.off(c));
    const st = clamp(wrapPi(tmp.yaw - b.yaw) / Math.max(0.02, dt) * 0.3 * (c.sp > 1 ? v.spec.wb / c.sp : 0), -0.55, 0.55); b.follow(dt, tmp.x, tmp.z, tmp.yaw, c.sp, st, this.W.ground);
  }
  /** Возврат на полосу после удара — своим ходом. */
  private rejoin(c: TCar, dt: number, blobs: Blob[]) {
    const b = c.v.body, near = this.city.roads.nearest(b.x, b.z), e = near.e; c.v.blink = 0;
    let dir: 1 | -1 = c.w.e === e ? c.w.dir : 1; if (c.w.e !== e) { lanePose({ e, dir: 1, lane: 0 }, near.s, tmp); dir = Math.abs(wrapPi(tmp.yaw - b.yaw)) < Math.PI / 2 ? 1 : -1; }
    const w: Way = { e, dir, lane: Math.min(c.w.lane, LANES[e.type].length - 1) }, s = w.dir > 0 ? near.s : e.len - near.s; lanePose(w, Math.min(e.len, s + 7), tmp);
    const dx = tmp.x - b.x, dz = tmp.z - b.z, al = wrapPi(Math.atan2(dx, dz) - b.yaw); let stop = false; for (const q of blobs) if (q.id !== c.v.id && Math.hypot(q.x - b.x - Math.sin(b.yaw) * 4, q.z - b.z - Math.cos(b.yaw) * 4) < 1.6 + q.r) stop = true;
    const back = Math.abs(al) > 2 || (c.blocked > 1.6); if (b.speed < 0.4) c.blocked += dt; else c.blocked = Math.max(0, c.blocked - dt * 0.7);
    b.step(dt, back ? { thr: 0, brk: stop ? 0 : 0.7, steer: clamp(al * 1.4, -1, 1), hand: false } : { thr: stop || b.vf > 5 ? 0 : 0.55, brk: stop && b.vf > 0.5 ? 0.8 : 0, steer: clamp(-al * 1.6, -1, 1), hand: false }, this.W);
    lanePose(w, s, tmp); const lat = Math.hypot(tmp.x - b.x, tmp.z - b.z);
    if ((lat < 0.55 && Math.abs(wrapPi(tmp.yaw - b.yaw)) < 0.24) || c.t > 11) { if (s > trimIn(w) && s < w.e.len - trimOut(w)) { this.leave(c); c.w = w; c.s = s; c.sp = Math.max(0, b.vf); c.st = 'lane'; c.mv = null; c.cv = null; c.t = 0; c.blocked = 0; } else if (c.t > 11) { c.st = 'stopped'; c.t = 0; } }
  }
  /** Удар: машина на время становится обычным физическим телом. */
  shove(c: TCar, force: number) { if (c.st !== 'shoved') { c.v.body.vx ||= 0; } c.st = 'shoved'; c.wait = 0.7 + force * 0.12; c.t = 0; c.blocked = 0; }
}
export { hasZebra };
