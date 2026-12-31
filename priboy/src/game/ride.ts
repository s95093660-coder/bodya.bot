// Поездки вместе. Пассажир видит дорогу водителя: сам поток машин считает один телефон, остальные в салоне получают готовое.
import { clamp, lerp, rng, wrapPi } from '../core/math';
import { NET_CARS, packRoad, readRoad, ROAD_MAX, SEATS, type RoadCar } from '../../shared/proto';
import type { Livery } from '../entities/carspec';
import { Human } from '../entities/rig';
import type { Peer } from '../net/net';
import { citizen, rider } from './fleet';
import type { Game, Interact } from './game';
import { seatAt } from './seats';
import type { Vehicle } from './vehicle';

const LIV: Livery[] = ['none', 'taxi', 'police', 'ambulance', 'courier', 'fire'];
/** Машина с дороги водителя. */
interface Ghost { v: Vehicle; h: Human | null; buf: { t: number; c: RoadCar }[]; at: number }

export class Ride {
  g: Game; /** едем пассажиром: сетевой номер водителя и место */ on: { id: number; seat: number } | null = null;
  private ghosts = new Map<number, Ghost>(); private idle: Vehicle[] = []; private sendT = 0; private lost = 0; private askT = 0; private jumpT = 0;
  constructor(g: Game) { this.g = g; }

  get peer(): Peer | undefined { return this.on ? this.g.net.peers.get(this.on.id) : undefined; }
  /** Машина, в которой мы сидим пассажиром. */
  get car(): Vehicle | null { return this.peer?.car ?? null; }
  /** Кто сидит с нами: у водителя — его пассажиры, у пассажира — водитель и соседи. */
  get riders(): Peer[] { const me = this.on?.id ?? this.g.net.me, L = [...this.g.net.peers.values()]; return L.filter((p) => p.ride?.[0] === me || p.id === this.on?.id); }

  // ── Посадка и высадка ─────────────────────────────────────────────────────
  /** Чужая машина рядом, в которую можно попроситься. */
  near(): Interact | null {
    const g = this.g, P = g.player; if (g.police.stars || P.prop) return null; let best: Peer | null = null, bd = 2.6;
    for (const p of g.net.peers.values()) { const v = p.car; if (!v || p.ride || Math.abs(v.x - P.x) > 9 || Math.abs(v.z - P.z) > 9 || Math.abs(v.y - P.y) > 2.5 || v.body.speed > 3.5) continue; const s = Math.sin(v.body.yaw), c = Math.cos(v.body.yaw), dx = P.x - v.x, dz = P.z - v.z, d = Math.max(Math.abs(dx * c - dz * s) - v.spec.W / 2, Math.abs(dx * s + dz * c) - v.spec.L / 2, 0); if (d < bd && this.free(p) > 0) { bd = d; best = p; } }
    if (!best) return null; const p = best, v = p.car!; return { x: v.x, z: v.z, y: v.y, r: 3, label: p.car!.spec.cls === 'moto' ? 'Сесть сзади' : 'Сесть рядом', icon: 'car', run: () => this.ask(p) };
  }
  /** Другой игрок рядом: можно открыть его карточку. */
  meet(): Interact | null {
    const g = this.g, P = g.player; let best: Peer | null = null, bd = 2.3; for (const p of g.net.peers.values()) { if (p.car || p.ride || !p.buf.length || Math.abs(p.y - P.y) > 2) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = p; } }
    if (!best) return null; const p = best; return { x: p.x, z: p.z, y: p.y, r: 3, label: p.name, icon: 'user', run: () => g.ui.open('player', String(p.pid)) };
  }
  /** Свободных мест в машине игрока. */
  free(p: Peer): number { const v = p.car; if (!v) return 0; let n = SEATS[v.spec.id] ?? 0; for (const q of this.g.net.peers.values()) if (q.ride?.[0] === p.id) n--; return n; }
  ask(p: Peer) { const g = this.g; if (this.askT > g.time || this.on || g.player.busy || g.player.car) return; this.askT = g.time + 1.2; g.audio.sfx('door'); g.net.social.send({ t: 'ride', id: p.id }); }
  /** Ответ сервера: место наше или пора выходить. */
  set(id: number, seat: number, why = '') {
    const g = this.g, P = g.player; if (!id) { if (this.on) this.out(why); else if (why) { g.ui.toast(why, 'info', 'car'); g.audio.sfx('locked'); } return; }
    if (P.car) { g.net.social.send({ t: 'ride', id: 0 }); return; } this.on = { id, seat }; this.lost = 0; g.cancel(); P.hold(null); P.busy = null; P.vx = P.vz = 0; P.down = 0; g.ui.closeAll(); const p = g.net.peers.get(id); if (p?.car) this.seat(p.car);
    void g.fade(() => { if (!this.on) return; g.traffic.clear(); g.police.clear(true); g.ui.mode('ride'); g.audio.radioOn(true); if (p) g.cam.yaw = p.yaw; }).then(() => { if (this.on && p) g.ui.toast(`Ты в машине: ${p.name}`, 'good', 'car'); });
  }
  private seat(v: Vehicle) { const h = this.g.player.h, s = seatAt(v.spec, v.vis.model, this.on!.seat); h.sit(v.group, s, s.mode); h.update(0.05, 0, true); }
  /** Просьба выйти. На ходу — со второго нажатия, и приземление будет жёстким. */
  leave(force = false) {
    const g = this.g, v = this.car; if (!this.on) return; const sp = v?.body.speed ?? 0; if (!force && sp > 6 && g.time > this.jumpT) { this.jumpT = g.time + 2.5; g.ui.toast('Машина едет. Нажми ещё раз, чтобы прыгнуть', 'info', 'door'); return; }
    g.net.social.send({ t: 'ride', id: 0 }); const vx = v?.body.vx ?? 0, vz = v?.body.vz ?? 0; this.out(''); if (!force && sp > 6) { const P = g.player; P.down = 1.6; P.vx = vx * 0.5; P.vz = vz * 0.5; g.hurt(sp * 1.2, 'Прыжок на ходу'); }
  }
  private out(why: string) {
    const g = this.g, P = g.player, v = this.car, on = this.on!; this.on = null; P.h.root.removeFromParent(); g.gfx.scene.add(P.h.root); P.h.root.visible = true; P.h.root.rotation.set(0, 0, 0); P.h.mode = 'free'; let p = { x: P.x, z: P.z }, yaw = P.yaw;
    if (v) { yaw = v.body.yaw; const C = g.city.col, s = Math.sin(yaw), c = Math.cos(yaw), left = on.seat === 3 || v.spec.cls === 'moto'; for (const k of left ? [1, -1] : [-1, 1]) { const d = v.door(k), b = on.seat > 1 && v.spec.cls !== 'bus' ? 1 : 0, x = d.x - s * b, z = d.z - c * b; if (C.free(x, z, 0.32) && Math.abs(g.city.ground.height(x, z) - v.y) < 1) { p = { x, z }; break; } p = { x: v.x - s * (v.spec.L / 2 + 0.7), z: v.z - c * (v.spec.L / 2 + 0.7) }; } }
    P.place(p.x, p.z, yaw, g.W); P.vx = P.vz = 0; g.cam.snapSoft(); g.ui.mode('foot'); g.audio.sfx('door'); g.audio.radioOn(false); this.keep(); if (why) g.ui.toast(why, 'info', 'car');
  }

  // ── Кадр ──────────────────────────────────────────────────────────────────
  update(dt: number) {
    const g = this.g, P = g.player; if (!this.on) { this.share(dt); return; } const v = this.car; if (!v) { this.lost += dt; if (this.lost > 4) this.leave(true); else P.h.root.visible = false; return; } this.lost = 0;
    if (P.h.root.parent !== v.group) this.seat(v); const b = v.body; P.x = b.x; P.y = b.y; P.z = b.z; P.yaw = b.yaw; P.vx = b.vx; P.vz = b.vz; P.stamina = clamp(P.stamina + dt * 0.13, 0, 1); if (P.hp < 60) P.hp = Math.min(60, P.hp + dt * 1.1); P.h.lean = v.spec.cls === 'moto' ? -b.bodyRoll * 0.3 : 0; P.h.root.visible = g.cam.mode !== 2 || !!g.cam.cine; P.h.update(dt, 0); this.flow(dt);
  }
  /** Водитель рассказывает пассажирам, что происходит на дороге. */
  private share(dt: number) {
    const g = this.g, P = g.player; if (!P.car || (this.sendT -= dt) > 0) return; this.sendT = 0.12; if (!this.riders.length) return; const L: { d: number; c: RoadCar }[] = [], push = (v: Vehicle, brake: boolean) => { const car = NET_CARS.indexOf(v.spec.id) + 1, d = Math.hypot(v.x - P.x, v.z - P.z); if (car && d < 260) L.push({ d, c: { id: v.id, car, livery: Math.max(0, LIV.indexOf(v.vis.style.look?.livery ?? 'none')), paint: parseInt(v.vis.style.paint.slice(1), 16) || 0, flags: (v.lights ? 1 : 0) | (v.siren ? 2 : 0) | (brake ? 4 : 0) | (v.blink ? 8 : 0), x: v.x, z: v.z, yaw: v.body.yaw, v: v.body.vf } }); };
    for (const c of g.traffic.cars) push(c.v, c.v.body.braking || c.sp < 0.3); for (const u of g.police.units) push(u.v, u.v.body.braking); for (const r of g.races.rivals) push(r.v, r.v.body.braking);
    L.sort((a, b) => a.d - b.d).length = Math.min(L.length, ROAD_MAX); g.net.bin(packRoad(g.net.clock(), L.map((q) => q.c)));
  }
  /** Пришла дорога водителя. */
  road(b: ArrayBuffer) {
    if (!this.on) return; const r = readRoad(b), now = this.g.time; if (!r) return;
    for (const c of r.l) { const id = NET_CARS[c.car - 1]; if (!id) continue; let q = this.ghosts.get(c.id); if (q && q.v.spec.id !== id) { this.drop(c.id, q); q = undefined; } if (!q) { q = this.make(id, c); this.ghosts.set(c.id, q); } if (q.buf.length && ((r.t - q.buf[q.buf.length - 1].t) | 0) <= 0) continue; q.buf.push({ t: r.t, c }); if (q.buf.length > 8) q.buf.shift(); q.at = now; }
  }
  private make(id: string, c: RoadCar): Ghost {
    const g = this.g, lv = LIV[c.livery] ?? 'none', st = { ...citizen(id, lv, rng(c.id)), paint: '#' + c.paint.toString(16).padStart(6, '0') }, i = this.idle.findIndex((v) => v.spec.id === id && (v.vis.style.look?.livery ?? 'none') === lv); let v: Vehicle;
    if (i >= 0) { v = this.idle.splice(i, 1)[0]; v.vis.apply(st); v.body.place(c.x, c.z, c.yaw, g.city.ground); g.vehicles.push(v); g.gfx.scene.add(v.group); } else v = g.addVehicle(id, st, 'remote', c.x, c.z, c.yaw, lv);
    v.role = 'remote'; v.driver = -9; v.locked = true; v.manned = v.spec.cls !== 'moto'; v.dirt = 0.2; let h: Human | null = null; if (!v.manned) { h = new Human(rider(id, rng(c.id)), 1); h.sit(v.group, v.vis.model, 'moto'); h.update(0.05, 0, true); } return { v, h, buf: [], at: g.time };
  }
  private flow(dt: number) {
    const g = this.g, T = g.net.clock() - g.net.delay;
    for (const [id, q] of this.ghosts) {
      if (g.time - q.at > 0.7) { this.drop(id, q); continue; } const L = q.buf; while (L.length > 2 && ((L[1].t - T) | 0) <= 0) L.shift(); const a = L[0], b = L[1], A = a.c, e = (T - a.t) | 0; let x = A.x, z = A.z, yaw = A.yaw, c = A;
      if (b && e >= 0) { const k = clamp(e / Math.max(1, (b.t - a.t) | 0), 0, 1), B = b.c; x = lerp(A.x, B.x, k); z = lerp(A.z, B.z, k); yaw = A.yaw + wrapPi(B.yaw - A.yaw) * k; if (k > 0.5) c = B; } else if (!b && e > 0) { const s = Math.min(0.35, e / 1000) * A.v; x += Math.sin(A.yaw) * s; z += Math.cos(A.yaw) * s; }
      const v = q.v; v.body.follow(dt, x, z, yaw, c.v, 0, g.city.ground); v.lights = !!(c.flags & 1); v.siren = !!(c.flags & 2); v.body.braking = !!(c.flags & 4); v.blink = c.flags & 8 ? 2 : 0; if (q.h) { q.h.lean = -v.body.bodyRoll; q.h.update(dt, 0); }
    }
  }
  private take(q: Ghost) { const g = this.g, i = g.vehicles.indexOf(q.v); if (i >= 0) g.vehicles.splice(i, 1); g.crew.out(q.v); q.h?.dispose(); q.h = null; q.v.manned = false; q.v.siren = false; q.v.blink = 0; }
  private drop(id: number, q: Ghost) { this.ghosts.delete(id); this.take(q); q.v.group.removeFromParent(); if (this.idle.length < 14) this.idle.push(q.v); else q.v.dispose(); }
  /** Вышли из машины: поток вокруг едет дальше уже сам по себе. */
  private keep() { const g = this.g; for (const [id, q] of [...this.ghosts]) { const lv = q.v.vis.style.look?.livery ?? 'none'; if (lv !== 'police' && lv !== 'fire' && lv !== 'ambulance' && q.buf.length && g.traffic.cars.length < 30) { this.ghosts.delete(id); this.take(q); if (g.traffic.adopt(q.v, q.v.body.speed)) continue; q.v.group.removeFromParent(); q.v.dispose(); } else this.drop(id, q); } for (const v of this.idle.splice(0)) v.dispose(); }
}
