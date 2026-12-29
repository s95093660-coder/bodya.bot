// Камера-витрина: вращение вокруг машины или персонажа, пока сбоку открыто окно.
import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import type { Game } from '../game/game';

export class Orbit {
  a: number; p: number; d: number; h: number; fov = 40;
  private g: Game; private at: () => { x: number; y: number; z: number }; private idle = 0; private v = new THREE.Vector3(); private t = new THREE.Vector3(); private min: number; private max: number; private spin: number;
  private pos: THREE.Vector3 | null = null;
  constructor(g: Game, at: () => { x: number; y: number; z: number }, o: { a: number; p?: number; d: number; h: number; min?: number; max?: number; spin?: number }) {
    this.g = g; this.at = at; this.a = o.a; this.p = o.p ?? 0.16; this.d = o.d; this.h = o.h; this.min = o.min ?? o.d * 0.6; this.max = o.max ?? o.d * 1.5; this.spin = o.spin ?? 0; g.input.dragX = g.input.dragY = 0;
  }
  update(dt: number) {
    const I = this.g.input, w = innerWidth, h = innerHeight, wide = w > h;
    if (Math.abs(I.dragX) + Math.abs(I.dragY) > 0.2) { this.a -= I.dragX * 0.008; this.p = clamp(this.p + I.dragY * 0.005, 0.02, 0.95); this.idle = 0; } else this.idle += dt;
    I.dragX = I.dragY = 0; if (I.zoom) this.d = clamp(this.d * (1 + I.zoom * 0.09), this.min, this.max); if (this.spin && this.idle > 2.5) this.a += dt * this.spin;
    // окно закрывает часть экрана: сдвигаем кадр так, чтобы предмет стоял по центру свободной части
    const panel = wide ? Math.min(404, w - 16) + 8 : h * 0.5, hh = Math.tan((this.fov * Math.PI) / 360) * this.d, hw = (hh * w) / h, fit = wide ? 1 : 1.25, c = this.at();
    const D = this.d * fit, sx = wide ? (panel / w) * hw : 0, sy = wide ? 0 : -(panel / h) * hh * fit, cp = Math.cos(this.p);
    const dx = Math.sin(this.a) * cp, dz = Math.cos(this.a) * cp, rx = Math.cos(this.a), rz = -Math.sin(this.a);
    this.t.set(c.x + rx * sx, c.y + this.h + sy, c.z + rz * sx); this.v.set(this.t.x + dx * D, Math.max(this.t.y + Math.sin(this.p) * D, c.y + 0.25), this.t.z + dz * D);
    // стены за спиной камеры
    const hit = this.g.city.col.ray(c.x, c.y + this.h, c.z, this.v.x, this.v.y, this.v.z); if (hit < 1) this.v.lerpVectors(new THREE.Vector3(c.x, c.y + this.h, c.z), this.v, Math.max(0.45, hit - 0.06));
    if (!this.pos) this.pos = this.v.clone(); else this.pos.set(damp(this.pos.x, this.v.x, 9, dt), damp(this.pos.y, this.v.y, 9, dt), damp(this.pos.z, this.v.z, 9, dt));
    this.g.cam.cine = { p: this.pos, t: this.t, fov: this.fov };
  }
  end() { this.g.cam.cine = null; this.g.cam.snap(); }
}
