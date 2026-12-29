// Водитель для машин с настоящей физикой: полиция, соперники в гонках, беглецы.
import { clamp, lerp, wrapPi, type V2 } from '../core/math';
import type { CarBody, Drive } from './carbody';

export class Driver {
  path: V2[] = []; i = 0; loop = false; done = false;
  /** Мастерство 0..1: скорость в поворотах и точность. */
  skill = 0.7; max = 40; stuck = 0; private rev = 0; private revDir = 1;
  out: Drive = { thr: 0, brk: 0, steer: 0, hand: false };
  setPath(p: V2[], loop = false) { this.path = p; this.i = 0; this.loop = loop; this.done = false; this.stuck = 0; }
  /** Доля пройденного пути (для мест в гонке). */
  get progress() { return this.i; }

  /** Едет по пути; avoid — боковой сдвиг цели, м (вправо +). */
  drive(b: CarBody, dt: number, avoid = 0): Drive {
    const P = this.path, o = this.out, n = P.length; o.hand = false;
    if (n < 2 || this.done) { o.thr = 0; o.brk = Math.abs(b.vf) > 1 ? 0.7 : 0; o.steer = 0; return o; }
    // продвигаемся к ближайшей точке впереди
    const at = (k: number) => P[this.loop ? ((k % n) + n) % n : Math.min(n - 1, k)];
    for (let q = 0; q < 6; q++) { const a = at(this.i), c = at(this.i + 1), d0 = Math.hypot(a.x - b.x, a.z - b.z), d1 = Math.hypot(c.x - b.x, c.z - b.z); if (d1 < d0 || d0 < 2.5) this.i++; else break; }
    if (!this.loop && this.i >= n - 1) { this.i = n - 1; this.done = Math.hypot(P[n - 1].x - b.x, P[n - 1].z - b.z) < 9; }
    const v = Math.max(0, b.vf), look = 4.5 + v * 0.42; let k = this.i, l = 0, t = at(k); while (l < look && (this.loop || k < n - 1)) { const q = at(k + 1); l += Math.hypot(q.x - t.x, q.z - t.z); t = q; k++; }
    const nx = at(k + 1), dx = nx.x - t.x, dz = nx.z - t.z, dl = Math.hypot(dx, dz) || 1; const tx = t.x - (dz / dl) * avoid, tz = t.z + (dx / dl) * avoid;
    this.aim(b, tx, tz);
    // скорость по кривизне впереди
    let lim = this.max; { let d = 0, a = at(this.i), c = at(this.i + 1), h = Math.atan2(c.x - a.x, c.z - a.z); const G = b.spec.grip * b.mGrip * 9.8 * lerp(0.42, 0.88, this.skill), B = b.spec.brake * lerp(0.4, 0.75, this.skill); for (let q = 1; q < 26 && d < 12 + v * 3.2; q++) { const e = at(this.i + q + 1), f = at(this.i + q); if (e === f) break; const s = Math.hypot(e.x - f.x, e.z - f.z), h2 = Math.atan2(e.x - f.x, e.z - f.z), cu = Math.abs(wrapPi(h2 - h)) / Math.max(s, 1); d += s; h = h2; if (cu > 0.004) lim = Math.min(lim, Math.sqrt((G / cu) + 2 * B * Math.max(0, d - s * 1.5))); } void a; void c; }
    if (!this.loop) { const r = Math.hypot(P[n - 1].x - b.x, P[n - 1].z - b.z); if (this.i > n - 6) lim = Math.min(lim, 3 + r * 0.7); }
    this.speed(b, lim); this.unstick(b, dt); return o;
  }
  /** Прямо на точку (погоня). */
  chase(b: CarBody, dt: number, x: number, z: number, v: number): Drive { this.aim(b, x, z); this.speed(b, v); this.unstick(b, dt); return this.out; }
  private aim(b: CarBody, x: number, z: number) {
    const dx = x - b.x, dz = z - b.z, d = Math.max(2, Math.hypot(dx, dz)), al = wrapPi(Math.atan2(dx, dz) - b.yaw), max = lerp(0.6, 0.085, clamp(Math.abs(b.vf) / 44, 0, 1));
    const st = Math.atan2(2 * b.spec.wb * Math.sin(al), d); this.out.steer = clamp(-(st / max) * 1.15 - (Math.abs(al) > 1.4 ? Math.sign(al) * 0.6 : 0), -1, 1);
    // гасим занос контррулём
    if (Math.abs(b.vl) > 2 && b.vf > 6) this.out.steer = clamp(this.out.steer - b.vl * 0.035, -1, 1);
  }
  private speed(b: CarBody, v: number) { const e = v - b.vf, o = this.out; if (e > 0.5) { o.thr = clamp(e * 0.4, 0.3, 1); o.brk = 0; } else if (e < -1.5) { o.thr = 0; o.brk = clamp(-e * 0.16, 0.12, 1); } else { o.thr = 0.18; o.brk = 0; } }
  private unstick(b: CarBody, dt: number) {
    const o = this.out;
    if (this.rev > 0) { this.rev -= dt; o.thr = 0; o.brk = 1; o.steer = this.revDir; if (this.rev <= 0) this.stuck = -1; return; }
    if (o.thr > 0.2 && Math.abs(b.vf) < 1.1) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 1.1) { this.rev = 1.25; this.revDir = -Math.sign(o.steer || 1); }
  }
}
