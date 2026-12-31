// Розыск: «мигалки», погоня, задержание, камеры скорости.
import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../core/math';
import { Human } from '../entities/rig';
import { DEFAULT_LOOK } from '../../shared/wardrobe';
import { edgeAt } from '../world/roads';
import { collideCars } from './carbody';
import { Driver } from './driver';
import type { Game } from './game';
import { lanePath } from './lanes';
import { COP } from './crew';
import { Vehicle } from './vehicle';

interface Unit { v: Vehicle; d: Driver; re: number; off: Human | null; ox: number; oz: number; oy: number; oyaw: number; ov: number; far: number; hit: number }
export interface SpeedCam { x: number; z: number; y: number; yaw: number; limit: number; cool: number }

export class Police {
  heat = 0; units: Unit[] = []; cams: SpeedCam[] = []; unseen = 0; arrest = 0; private spawnT = 0; private lx = 0; private lz = 0; private g: Game; private shown = 0; max = 5; flash = 0;
  constructor(g: Game) {
    this.g = g;
    for (const [a, b, k, limit] of [['b4', 'c4', 0.5, 60], ['a2', 'a3', 0.5, 60], ['e2', 'e3', 0.55, 60], ['h2', 'h3', 0.3, 110], ['h2', 'h3', 0.75, 110], ['c5', 'c6', 0.5, 60], ['b7', 'c7', 0.5, 60], ['d1', 'd2', 0.5, 60]] as const) {
      const e = g.city.roads.edges.find((x) => (x.a.id === a && x.b.id === b) || (x.a.id === b && x.b.id === a)); if (!e) continue; const p = edgeAt(e, e.len * k), o = e.w / 2 + (e.type === 'highway' ? 2.4 : 0.6); this.cams.push({ x: p.x - p.dz * o, z: p.z + p.dx * o, y: g.city.ground.height(p.x - p.dz * o, p.z + p.dx * o), yaw: Math.atan2(p.dx, p.dz), limit, cool: 0 });
    }
    const parts = [[0, 1.6, 0, 0.12, 3.2, 0.12, 0.35, 0.4, 0.42], [0, 3.3, 0, 0.5, 0.42, 0.62, 0.98, 0.72, 0.12], [0, 3.32, -0.32, 0.26, 0.24, 0.04, 0.03, 0.04, 0.05], [0, 0.8, -0.08, 0.4, 0.5, 0.05, 0.12, 0.32, 0.6]] as const, pos: number[] = [], col: number[] = [], nor: number[] = []; for (const [x, y, z, w, h, d, r, gg, b] of parts) { const q = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = q.getAttribute('position'), N = q.getAttribute('normal'); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(r, gg, b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), this.cams.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); this.cams.forEach((c, i) => { im.setMatrixAt(i, m.compose(new THREE.Vector3(c.x, c.y, c.z), q.setFromEuler(new THREE.Euler(0, c.yaw, 0)), one)); g.city.col.post(c.x, c.z, 0.16, c.y + 3); }); im.frustumCulled = false; g.gfx.scene.add(im);
  }
  get stars() { return this.heat < 0.9 ? 0 : Math.min(5, Math.floor(this.heat + 0.1)); }
  add(n: number, why: string) { if (this.g.immune || this.g.inRace) return; const s0 = this.stars; this.heat = Math.min(5, this.heat + n); if (this.stars > s0) { this.g.ui.toast(why, 'bad', 'siren'); this.g.audio.sfx('wanted'); this.unseen = 0; this.lx = this.g.px; this.lz = this.g.pz; } }
  /** silent: розыск закончился задержанием, а не побегом. */
  clear(silent = false) { if (silent && this.shown) { this.shown = 0; this.g.ui.wanted(0); } this.heat = 0; this.arrest = 0; while (this.units.length) this.drop(this.units[0]); }
  private drop(u: Unit) { u.off?.dispose(); u.v.dispose(); const i = this.units.indexOf(u); if (i >= 0) this.units.splice(i, 1); }

  update(dt: number) {
    const g = this.g, px = g.px, pz = g.pz, st = this.stars; this.flash = Math.max(0, this.flash - dt * 4); this.speedCams(dt);
    if (st !== this.shown) { this.shown = st; g.ui.wanted(st); if (!st) { g.ui.toast('Хвост сброшен, розыск снят', 'good', 'check'); g.audio.sfx('ok'); } }
    let seen = false;
    for (let i = this.units.length - 1; i >= 0; i--) { const u = this.units[i]; if (this.unit(u, dt, st, px, pz)) seen = true; const d = Math.hypot(u.v.x - px, u.v.z - pz); if ((d > 260 || (st === 0 && (d > 70 || (u.far += dt) > 14))) && !g.visible(u.v.x, u.v.z, 2)) this.drop(u); else if (u.v.hp <= 0 && d > 60) this.drop(u); }
    if (seen) { this.unseen = 0; this.lx = px; this.lz = pz; } else this.unseen += dt;
    if (st === 0) this.heat = Math.max(0, this.heat - dt * 0.03); else { const T = g.thief, k = (T.has('radio') ? 1.35 : 1) * (g.player.car?.hot && T.has('cover') ? 1.5 : 1); if (this.unseen > (9 + st * 1.5) / (T.has('radio') ? 1.33 : 1)) this.heat = Math.max(0, this.heat - dt * 0.13 * k); }
    const want = Math.min(this.max, st); if (this.units.length < want && (this.spawnT -= dt) <= 0) { this.spawnT = 2.2; this.spawn(px, pz); }
    // задержание
    let hold = 0; if (st > 0 && !g.player.busy) { const pv = g.player.car ? g.player.car.body.speed : g.player.speed; for (const u of this.units) { const d = Math.hypot(u.v.x - px, u.v.z - pz); if (u.off && Math.hypot(u.ox - px, u.oz - pz) < 1.9 && !g.player.car) hold = Math.max(hold, 1.7); else if (d < 8.5 && pv < 1.4 && u.v.body.speed < 5) hold = Math.max(hold, 0.85); } if (g.player.down > 0 && this.units.some((u) => Math.hypot(u.v.x - px, u.v.z - pz) < 14)) hold = Math.max(hold, 1); }
    this.arrest = hold ? this.arrest + dt * hold : Math.max(0, this.arrest - dt * 1.4); g.ui.arrest(clamp(this.arrest / 2.4, 0, 1)); if (this.arrest >= 2.4) { this.arrest = 0; g.arrested(st); }
  }
  private spawn(px: number, pz: number) {
    const g = this.g; for (let k = 0; k < 30; k++) {
      const a = Math.random() * 6.283, r = 80 + Math.random() * 70, n = g.city.roads.nearest(px + Math.sin(a) * r, pz + Math.cos(a) * r); if (n.d > 30) continue; const p = edgeAt(n.e, n.s); const x = p.x, z = p.z; if (Math.hypot(x - px, z - pz) < 60 || (g.visible(x, z, 3) && Math.hypot(x - px, z - pz) < 130)) continue; if (g.vehiclesNear(x, z, 7)) continue;
      const v = new Vehicle('nord', { paint: '#f4f6f6', look: { livery: 'police', rim: 1 } }, 'police', 'police'), pts = lanePath(g.city.roads, g.city.roads.route(x, z, px, pz)), q = pts[1] ?? { x: px, z: pz }; v.body.place(x, z, Math.atan2(q.x - x, q.z - z), g.city.ground); v.body.mAcc = 1.45 + this.heat * 0.12; v.body.mTop = 1.12; v.body.mGrip = 1.18; v.siren = true; v.driver = -2; v.lights = true; g.gfx.scene.add(v.group);
      const d = new Driver(); d.skill = 0.72 + this.heat * 0.05; d.setPath(pts); this.units.push({ v, d, re: 1, off: null, ox: 0, oz: 0, oy: 0, oyaw: 0, ov: 0, far: 0, hit: 0 }); return;
    }
  }
  /** Возвращает true, если экипаж видит игрока. */
  private unit(u: Unit, dt: number, st: number, px: number, pz: number): boolean {
    const g = this.g, b = u.v.body, d = Math.hypot(b.x - px, b.z - pz), T = st > 0 && this.unseen < 3 ? { x: px, z: pz } : { x: this.lx, z: this.lz }, W = g.W, foot = !g.player.car;
    const los = d < (foot ? 48 : 85) && g.city.col.ray(b.x, b.y + 1.3, b.z, px, g.py + 1.2, pz) > 0.97; u.hit = Math.max(0, u.hit - dt);
    let drv = u.d.out; const tv = g.player.car ? g.player.car.body.speed : g.player.speed;
    if (st === 0) { u.v.siren = false; if ((u.re -= dt) <= 0) { u.re = 9; const n = g.city.roads.nodes[(Math.random() * g.city.roads.nodes.length) | 0]; u.d.setPath(lanePath(g.city.roads, g.city.roads.route(b.x, b.z, n.x, n.z))); } u.d.max = 12; drv = u.d.drive(b, dt); }
    else {
      u.v.siren = true; const td = Math.hypot(T.x - b.x, T.z - b.z);
      if (los && d < 46) { const c = g.player.car?.body, lead = clamp(d / 24, 0.1, 0.9), tx = px + (c ? c.vx : 0) * lead, tz = pz + (c ? c.vz : 0) * lead, v = foot ? (d < 13 ? 0 : 5 + d * 0.5) : tv < 2.5 && d < 9 ? 0 : st >= 3 ? tv + 7 + d * 0.3 : tv + clamp((d - 6.5) * 0.7, -3, 14); drv = u.d.chase(b, dt, tx, tz, v); u.re = Math.min(u.re, 0.2); }
      else { if ((u.re -= dt) <= 0 || u.d.done) { u.re = 1.6; u.d.setPath(lanePath(g.city.roads, g.city.roads.route(b.x, b.z, T.x, T.z))); } u.d.max = td < 26 ? 12 : 21 + st * 3.2; drv = u.d.drive(b, dt); }
    }
    if (u.off && st > 0) { drv.thr = 0; drv.brk = b.vf > 0.5 ? 1 : 0; drv.hand = true; }
    b.step(dt, drv, W); const imp = b.takeImpact(); if (imp > 6) u.v.damage(imp * 0.5);
    for (const o of this.units) if (o !== u) collideCars(b, o.v.body);
    // полицейский выходит из машины
    if (!u.off && st > 0 && foot && d < 17 && b.speed < 2.4) { const p = u.v.door(1); u.off = new Human(COP, 1); u.ox = p.x; u.oz = p.z; u.oy = b.y; u.oyaw = b.yaw; u.ov = 0; g.gfx.scene.add(u.off.root); }
    if (u.off) {
      const back = !foot || st === 0 || d > 60, p = back ? u.v.door(1) : { x: px, z: pz }, dx = p.x - u.ox, dz = p.z - u.oz, l = Math.hypot(dx, dz) || 1, sp = l < 1 ? 0 : back ? 4 : 5.5 + st * 0.12; u.ov = damp(u.ov, sp, 7, dt); u.oyaw = dampAngle(u.oyaw, Math.atan2(dx, dz), 9, dt); const q = { x: u.ox + (dx / l) * u.ov * dt, z: u.oz + (dz / l) * u.ov * dt }; W.col.resolve(q, 0.3, u.oy, 1.7); u.ox = q.x; u.oz = q.z; u.oy = damp(u.oy, W.ground.height(q.x, q.z), 16, dt); u.off.update(dt, u.ov); u.off.root.position.set(u.ox, u.oy, u.oz); u.off.root.rotation.y = u.oyaw;
      if (back && (l < 1.2 || (l > 12 && !g.visible(u.ox, u.oz, 1)))) { u.off.dispose(); u.off = null; }
    }
    return st > 0 && (los || (!!u.off && Math.hypot(u.ox - px, u.oz - pz) < 30));
  }
  private speedCams(dt: number) {
    const g = this.g, c = g.player.car; for (const k of this.cams) { if (k.cool > 0) { k.cool -= dt; continue; } if (!c || g.immune || c.kmh < k.limit + 20) continue; if (Math.hypot(c.x - k.x, c.z - k.z) > 13) continue; k.cool = 25; const v = c.kmh, over = v - k.limit, sum = over < 40 ? 500 : over < 60 ? 1500 : over < 80 ? 3000 : 5000; this.flash = 1; g.audio.sfx('shutter'); if (g.inRace) return; g.act({ t: 'fine', sum, why: 'speed' }, true); g.ui.toast(`Камера: ${Math.round(v)} км/ч при лимите ${k.limit}. Штраф ${g.ui.rub(sum)}`, 'bad', 'camera'); }
  }
}
