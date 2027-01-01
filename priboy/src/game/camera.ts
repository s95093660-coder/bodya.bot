// Камера: свободный облёт пешком, упругое следование за машиной, защита от стен.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, smooth, wrapPi } from '../core/math';
import type { Colliders } from '../world/colliders';
import { U } from '../world/materials';
import type { Terrain } from './carbody';

export interface CamTarget { x: number; y: number; z: number; yaw: number; speed: number; car: null | { L: number; H: number; vyaw: number; rev: boolean }; moving: boolean }

export class CamRig {
  cam: THREE.PerspectiveCamera;
  yaw = 0; pitch = 0.2; dist = 4.4; zoom = 1; mode = 0;
  sens = 1; shake = 0; invert = false; autoAlign = true;
  /** Заданный сценой ракурс — перекрывает обычную логику. */
  cine: { p: THREE.Vector3; t: THREE.Vector3; fov: number } | null = null;
  private idle = 9; private cur = 4.4; private ty = 0; private fov = 60; private first = true; private t = 0; private lift = 0;
  private look = new THREE.Vector3();
  constructor(aspect: number) { this.cam = new THREE.PerspectiveCamera(60, aspect, 0.25, 4200); }
  snap() { this.first = true; }
  /** Плавная смена плана: пешком ↔ машина. */
  snapSoft() { this.idle = 9; }

  /** Высокие машины вокруг пешехода, сквозь которые камера не проходит. */
  tall: Tall[] = [];
  update(dt: number, T: CamTarget, lookX: number, lookY: number, zoom: number, col: Colliders, g: Terrain) {
    this.t += dt; this.shake = damp(this.shake, 0, 5, dt); U.uFocus.value.w = 0;
    if (this.cine) { this.cam.position.copy(this.cine.p); this.cam.lookAt(this.cine.t); this.setFov(this.cine.fov); this.first = true; return; }
    this.zoom = clamp(this.zoom + zoom * 0.12, 0.62, 1.9);
    const k = 0.0052 * this.sens, tall = 1 - smooth(0.5, 1.1, this.cam.aspect); // телефон держат вертикально: отъезжаем и берём угол шире
    if (Math.abs(lookX) + Math.abs(lookY) > 0.5) { this.idle = 0; this.yaw = wrapPi(this.yaw - lookX * k); this.pitch = clamp(this.pitch + (this.invert ? -1 : 1) * lookY * k * 0.8, -0.42, 1.25); } else this.idle += dt;
    let dist: number, h: number, fov: number;
    if (T.car) {
      const v = Math.abs(T.speed), far = this.mode === 1 ? 1.45 : this.mode === 2 ? 0.02 : 1;
      dist = (T.car.L * 1.08 + 2.9 + smooth(4, 50, v) * 1.5) * this.zoom * far * (1 + tall * 0.34); h = T.car.H * 0.62 + 0.62 + tall * 0.5; fov = 60 + smooth(8, 60, v) * 17 + tall * 9;
      if (this.idle > 1.1 && this.autoAlign) { const tgt = T.car.rev && v > 2.5 ? T.yaw + Math.PI : lerpAngle(T.yaw, T.car.vyaw, 0.35 * smooth(5, 14, v)), l = lerp(0.35, 4.4, smooth(0.6, 9, v)) * smooth(1.1, 2.2, this.idle); this.yaw = dampAngle(this.yaw, tgt, l, dt); this.pitch = damp(this.pitch, 0.215, l * 0.6, dt); }
    } else {
      dist = 3.9 * this.zoom * (this.mode === 1 ? 1.5 : 1) * (1 + tall * 0.22); h = 1.52; fov = 60 + smooth(4, 7, T.speed) * 5 + tall * 9;
      if (T.moving && this.idle > 1.6 && this.autoAlign) { const d = wrapPi(T.yaw - this.yaw); if (Math.abs(d) < 2.3) this.yaw = wrapPi(this.yaw + clamp(d, -1.2, 1.2) * Math.min(1, dt * 0.75)); }
    }
    this.ty = this.first ? T.y : damp(this.ty, T.y, T.car ? 14 : 11, dt); if (Math.abs(this.ty - T.y) > 3) this.ty = T.y;
    const cp = Math.cos(this.pitch), sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), rx = -cz, rz = sx; let side = T.car ? 0 : 0.34; if (side) for (const o of this.tall) side = Math.min(side, 0.34 * Math.max(0, slab(o, T.x, this.ty + h, T.z, T.x + rx * 0.62, this.ty + h, T.z + rz * 0.62) * 1.82 - 0.82));
    const ax = T.x + rx * side, ay = this.ty + h, az = T.z + rz * side;
    if (T.car && this.mode === 2) { // вид с капота
      const f = T.car.L * 0.16; this.cam.position.set(T.x + Math.sin(T.yaw) * f, this.ty + T.car.H * 0.98, T.z + Math.cos(T.yaw) * f); const vy = this.idle > 1.1 ? T.yaw : this.yaw; this.look.set(this.cam.position.x + Math.sin(vy) * 10, this.cam.position.y - 0.9, this.cam.position.z + Math.cos(vy) * 10); this.cam.lookAt(this.look); this.setFov(fov + 6); this.first = false; return;
    }
    let bx = ax - sx * cp * dist, by = ay + Math.sin(this.pitch) * dist, bz = az - cz * cp * dist;
    // забор по грудь закрывает героя: приподнимаем камеру, чтобы смотреть поверх
    let up = 0; if (!T.car) { const hip = this.ty + 0.9, over = (k: number) => col.ray(ax, ay, az, bx, by + k, bz) >= 1, full = (k: number) => over(k) && col.ray(T.x, hip, T.z, bx, by + k, bz) >= 1; if (!full(0)) { const L = [0.4, 0.8, 1.2, 1.6, 2]; up = L.find(full) ?? (over(0) ? 0 : L.find(over) ?? 0); } }
    this.lift = this.first ? up : damp(this.lift, up, up > this.lift ? 7 : 2.4, dt); if (this.lift > 0.01) { by += this.lift; const n = dist / Math.hypot(bx - ax, by - ay, bz - az); bx = ax + (bx - ax) * n; by = ay + (by - ay) * n; bz = az + (bz - az) * n; }
    let f = 1;
    let hit = col.ray(ax, ay, az, bx, by, bz); for (const o of this.tall) hit = Math.min(hit, slab(o, ax, ay, az, bx, by, bz)); if (hit < 1) f = Math.max(0.12, hit - 0.35 / dist);
    for (let i = 1; i <= 6; i++) { const t = (i / 6) * f, x = lerp(ax, bx, t), z = lerp(az, bz, t), y = lerp(ay, by, t), gy = g.height(x, z) + 0.28; if (gy > y && gy - y > 1.2) { f = Math.max(0.12, t - 1 / 6); break; } }
    const want = dist * f; this.cur = this.first ? want : want < this.cur ? damp(this.cur, want, 26, dt) : damp(this.cur, want, 4.5, dt);
    const q = this.cur / dist; let px = lerp(ax, bx, q), py = lerp(ay, by, q), pz = lerp(az, bz, q); py = Math.max(py, g.height(px, pz) + 0.3, 0.35);
    if (this.shake > 0.004) { const s = this.shake * 0.24; px += Math.sin(this.t * 61) * s; py += Math.sin(this.t * 73 + 1) * s; pz += Math.cos(this.t * 67) * s; }
    this.cam.position.set(px, py, pz); this.look.set(ax, ay, az); this.cam.lookAt(this.look); U.uFocus.value.set(ax, ay, az, 1);
    this.setFov(fov); this.first = false;
  }
  private setFov(f: number) { this.fov = this.first ? f : lerp(this.fov, f, 0.07); if (Math.abs(this.cam.fov - this.fov) > 0.02) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }
}
/** Высокая машина рядом с пешеходом: фургон, автобус, пожарная. Камера не заходит внутрь. */
export interface Tall { x: number; y: number; z: number; yaw: number; W: number; L: number; H: number }
function slab(o: Tall, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw), X = ax - o.x, Z = az - o.z, DX = bx - ax, DZ = bz - az, P = [X * c - Z * s, ay - o.y, X * s + Z * c], D = [DX * c - DZ * s, by - ay, DX * s + DZ * c], m = Math.max(0, Math.min(0.34, Math.max(Math.abs(P[0]) - o.W / 2, Math.abs(P[2]) - o.L / 2) - 0.02)), lo = [-o.W / 2 - m, 0, -o.L / 2 - m], hi = [o.W / 2 + m, o.H, o.L / 2 + m]; let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (P[i] < lo[i] || P[i] > hi[i]) return 1; continue; } let a = (lo[i] - P[i]) / D[i], b = (hi[i] - P[i]) / D[i]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return 1; } return t0 > 1e-3 ? t0 : 1;
}
const lerpAngle = (a: number, b: number, k: number) => a + wrapPi(b - a) * k;
