// Постановка смен: подвижный реквизит в материале города, прохожие с ролью, гостевые машины и крупные планы.
import * as THREE from 'three';
import { clamp, damp, dampAngle, TAU, type V2 } from '../core/math';
import type { Look } from '../../shared/wardrobe';
import { MeshBuilder, type P3 } from '../world/builder';
import { KIND } from '../world/materials';
import { Curve, lanePath, type Pose } from './lanes';
import type { Game } from './game';
import type { Ped } from './peds';
import type { Vehicle } from './vehicle';

const M = KIND.matte, G = KIND.gloss;
/** Предмет из тех же материалов, что и город: свет, тени и дождь ложатся на него так же. */
export function prop(g: Game, fn: (b: MeshBuilder) => void): THREE.Mesh { const b = new MeshBuilder(512); fn(b); const m = new THREE.Mesh(b.build() ?? new THREE.BufferGeometry(), g.gfx.mat); m.castShadow = true; m.receiveShadow = true; return m; }
export function scrap(o: THREE.Object3D | null) { if (!o) return; o.removeFromParent(); o.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); }
/** Кисть: цвет и блеск одной строкой. */
export const ink = (b: MeshBuilder, color: string, kind: number = G) => b.set({ layer: 'white', kind, color, seed: 0, sway: 0 });
/** Кольцо из сегментов в плоскости XY: ремень, пружина, шланг. */
export function ring(b: MeshBuilder, x: number, y: number, z: number, rx: number, ry: number, w: number, n = 16) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = ((i + 1.08) / n) * TAU; b.beam([x + Math.cos(a) * rx, y + Math.sin(a) * ry, z], [x + Math.cos(e) * rx, y + Math.sin(e) * ry, z], w); } }

/** Запчасти, которые механик несёт в руках. */
export const PARTS: Record<string, (b: MeshBuilder) => void> = {
  belt: (b) => { ink(b, '#15191b', M); ring(b, 0, 0.02, 0, 0.19, 0.13, 0.035, 20); ring(b, 0, 0.02, 0.04, 0.185, 0.125, 0.03, 20); ink(b, '#ffc44d'); b.beam([-0.05, -0.115, 0.03], [0.05, -0.115, 0.03], 0.045); },
  shock: (b) => { ink(b, '#c9d2d4'); b.cyl(0, -0.3, 0, 0.032, 0.032, 0.3, 12); ink(b, '#20272b'); b.cyl(0, 0, 0, 0.055, 0.055, 0.26, 12, { cap: true }); ink(b, '#e0412c'); const n = 44, P = (i: number): P3 => { const a = (i / 8) * TAU; return [Math.cos(a) * 0.085, -0.26 + (i / n) * 0.46, Math.sin(a) * 0.085]; }; for (let i = 0; i < n; i++) b.beam(P(i), P(i + 1.1), 0.024); ink(b, '#ffc44d'); b.cyl(0, 0.2, 0, 0.1, 0.1, 0.02, 14, { cap: true }); b.cyl(0, -0.29, 0, 0.1, 0.1, 0.02, 14, { cap: true }); },
  pads: (b) => { ink(b, '#b7c2c5'); const w = 0.035; for (let i = 0; i < 26; i++) { const a = (i / 26) * -TAU, e = ((i + 1) / 26) * -TAU, p = (r: number, q: number, z: number): P3 => [Math.cos(q) * r, Math.sin(q) * r, z]; b.quad(p(0.19, a, w), p(0.19, e, w), p(0.07, e, w), p(0.07, a, w), 0, 0, 1, 1, i % 2 ? 1 : 0.86); b.quad(p(0.07, a, -w), p(0.07, e, -w), p(0.19, e, -w), p(0.19, a, -w)); b.quad(p(0.19, e, w), p(0.19, a, w), p(0.19, a, -w), p(0.19, e, -w), 0, 0, 1, 1, 0.8); } ink(b, '#5b676b'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.box(Math.cos(a) * 0.045, Math.sin(a) * 0.045 - 0.008, 0.02, 0.018, 0.018, 0.06); } ink(b, '#e0412c'); b.box(0.15, -0.09, 0, 0.1, 0.18, 0.13); ink(b, '#ffffff'); b.box(0.202, -0.05, 0, 0.004, 0.1, 0.05); },
  battery: (b) => { ink(b, '#1d2529', M); b.box(0, -0.13, 0, 0.36, 0.24, 0.2); ink(b, '#2f6f8f'); b.box(0, 0.11, 0, 0.37, 0.05, 0.21); ink(b, '#ffc44d'); b.box(0, -0.06, 0.102, 0.26, 0.11, 0.006); ink(b, '#1d2529'); b.box(-0.05, -0.02, 0.107, 0.05, 0.03, 0.004); b.box(0.05, -0.02, 0.107, 0.05, 0.03, 0.004); ink(b, '#e0412c'); b.cyl(-0.12, 0.16, 0, 0.026, 0.022, 0.05, 10, { cap: true }); ink(b, '#3f7fd0'); b.cyl(0.12, 0.16, 0, 0.026, 0.022, 0.05, 10, { cap: true }); },
  rings: (b) => { ink(b, '#d5dcdd'); b.cyl(-0.09, -0.02, 0, 0.09, 0.09, 0.17, 18, { cap: true }); ink(b, '#4d595d'); for (const y of [0.05, 0.085, 0.12]) b.cyl(-0.09, y, 0, 0.093, 0.093, 0.013, 18); ink(b, '#8d9a9e'); b.beam([-0.09, 0.03, 0], [-0.09, -0.23, 0], 0.045, 0.03); b.cyl(-0.09, -0.27, 0, 0.055, 0.055, 0.05, 12, { cap: true }); ink(b, '#ffc44d'); b.box(0.12, -0.12, 0, 0.18, 0.12, 0.18); ink(b, '#c8402a'); b.box(0.12, -0.085, 0.092, 0.13, 0.05, 0.005); },
  radiator: (b) => { ink(b, '#20272b', M); b.box(0, -0.2, 0, 0.5, 0.36, 0.07); ink(b, '#aab6ba'); for (let i = 0; i < 11; i++) b.box(-0.215 + i * 0.043, -0.19, 0.037, 0.012, 0.34, 0.004); for (const s of [-1, 1]) b.box(s * 0.275, -0.22, 0, 0.06, 0.4, 0.1); ink(b, '#2f6f8f'); b.cyl(0.275, 0.18, 0, 0.03, 0.03, 0.04, 10, { cap: true }); ink(b, '#15191b', M); b.beam([-0.275, 0.12, 0.05], [-0.275, 0.12, 0.16], 0.05); },
  lamp: (b) => { ink(b, '#20272b'); b.cyl(0, -0.13, 0, 0.1, 0.17, 0.12, 18, { cap: true }); b.set({ layer: 'white', kind: KIND.lamp, color: '#fff1cf' }); b.cyl(0, -0.01, 0, 0.165, 0.15, 0.03, 18, { cap: true }); ink(b, '#dfe5e4'); b.cyl(0, -0.02, 0, 0.18, 0.18, 0.03, 18); ink(b, '#ffc44d'); b.box(0.22, -0.13, 0, 0.12, 0.13, 0.12); },
  exhaust: (b) => { ink(b, '#b7c2c5'); const n = 16, L = 0.24; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = ((i + 1) / n) * TAU, p = (q: number, x: number, k = 1): P3 => [x, Math.sin(q) * 0.085 * k, Math.cos(q) * 0.13 * k]; b.quad(p(e, -L), p(a, -L), p(a, L), p(e, L), 0, 0, 1, 1, i % 4 === 0 ? 0.8 : 1); for (const s of [-1, 1]) { if (s < 0) b.triangle(p(a, -L), p(e, -L), [-L, 0, 0], [0, 0], [1, 0], [1, 1], 0.8); else b.triangle(p(e, L), p(a, L), [L, 0, 0], [0, 0], [1, 0], [1, 1], 0.8); } } ink(b, '#7d8d94'); b.beam([-L, 0, 0], [-0.42, 0.02, 0], 0.05); b.beam([L, 0, 0.03], [0.4, -0.03, 0.06], 0.055); },
};

/** Днище: его видно, когда машина на подъёмнике. */
export function belly(b: MeshBuilder, L: number, W: number, wb: number, gc: number) {
  const y = gc + 0.02; ink(b, '#23292c', M); b.box(0, y, 0, W * 0.8, 0.1, L * 0.78, 0, { bottom: true }); ink(b, '#4a565b', M); for (const s of [-1, 1]) b.box(s * W * 0.3, y - 0.035, 0, 0.08, 0.05, L * 0.66, 0, { bottom: true }); ink(b, '#7d8d94'); b.box(0.08, y - 0.07, wb * 0.42, 0.42, 0.12, 0.46, 0, { bottom: true }); ink(b, '#39444b'); for (const s of [-1, 1]) b.beam([-W * 0.4, y - 0.02, s * wb / 2], [W * 0.4, y - 0.02, s * wb / 2], 0.09); b.beam([0, y - 0.04, wb * 0.3], [0, y - 0.04, -wb * 0.45], 0.075);
  ink(b, '#a9b5b8'); b.beam([W * 0.2, y - 0.05, wb * 0.3], [W * 0.2, y - 0.05, -L * 0.3], 0.055); b.box(W * 0.2, y - 0.13, -L * 0.36, 0.26, 0.14, 0.5, 0, { bottom: true }); b.beam([W * 0.26, y - 0.06, -L * 0.4], [W * 0.26, y - 0.06, -L * 0.5], 0.05); ink(b, '#c8402a'); for (const s of [-1, 1]) for (const e of [-1, 1]) b.cyl(s * W * 0.36, y - 0.02, e * wb / 2 - 0.12, 0.045, 0.045, 0.2, 8);
}

/** Поднятый капот: крышка на упоре и мотор под ней. Ложится поверх кузова, нос — в сторону +z. */
export function bonnet(b: MeshBuilder, v: Vehicle) {
  const s = v.spec, z1 = s.L / 2 - s.L * s.g[0] + 0.1, z0 = Math.min(s.L / 2 - 0.3, z1 + 1.15), hw = s.W * 0.35, y = (z: number) => s.nose + (s.hood - s.nose) * clamp((s.L / 2 - z) / (s.L * s.g[0]), 0, 1), up = 0.05, y1 = y(z1) + up, y0 = y(z0) + up; ink(b, '#14191c', M); b.quad([-hw, y1, z1], [-hw, y0, z0], [hw, y0, z0], [hw, y1, z1]); b.quad([-hw, y0, z0], [-hw, y0 - 0.09, z0 + 0.02], [hw, y0 - 0.09, z0 + 0.02], [hw, y0, z0]);
  const at = (x: number, z: number, w: number, h: number, d: number, c: string, k: number = G) => { ink(b, c, k); b.box(x, y(z) + up - 0.02, z, w, h, d); }, zm = (z0 + z1) / 2, l = z0 - z1; at(0, zm, hw * 0.8, 0.1, l * 0.5, '#8d9a9e'); at(0, zm, hw * 0.62, 0.15, l * 0.36, '#c8402a'); at(-hw * 0.7, zm + l * 0.24, hw * 0.36, 0.11, l * 0.26, '#1d2529', M); at(hw * 0.7, zm - l * 0.2, hw * 0.34, 0.12, l * 0.22, '#e9efec'); at(hw * 0.66, zm + l * 0.27, hw * 0.3, 0.09, l * 0.2, '#2f6f8f'); at(0, z0 - 0.07, hw * 1.7, 0.08, 0.09, '#39444b', M); ink(b, '#2b3338', M); b.beam([-hw * 0.3, y(zm) + 0.17, zm + l * 0.2], [-hw * 0.75, y(zm) + 0.14, zm + l * 0.05], 0.05); b.beam([hw * 0.3, y(zm) + 0.17, zm - l * 0.1], [hw * 0.7, y(zm) + 0.15, zm + l * 0.2], 0.04);
  const a = 0.98, L = l * 1.02, c = Math.cos(a), n = Math.sin(a), P = (x: number, t: number, q: number): P3 => [x, y1 + t * n + q * c, z1 + t * c - q * n], w = hw + 0.05, face = (q: number, flip: boolean, col: string, k: number) => { ink(b, col, k); const m = 5; for (let i = 0; i < m; i++) { const u = -1 + (2 * i) / m, e = -1 + (2 * (i + 1)) / m, B = (x: number) => (1 - x * x) * 0.03 + q, A1 = P(u * w, 0.02, B(u)), A2 = P(e * w, 0.02, B(e)), A3 = P(e * w * 0.94, L, B(e)), A4 = P(u * w * 0.94, L, B(u)); if (flip) b.quad(A1, A4, A3, A2, 0, 0, 1, 1, 0.8); else b.quad(A1, A2, A3, A4, 0, 0, 1, 1, 1); } }; face(0.02, false, v.vis.style.paint, G); face(-0.012, true, '#30383c', M); ink(b, v.vis.style.paint); b.beam(P(-w * 0.94, L, 0.005), P(w * 0.94, L, 0.005), 0.035); for (const q of [-1, 1]) b.beam(P(q * w, 0.02, 0.005), P(q * w * 0.94, L, 0.005), 0.03); ink(b, '#dfe5e4'); b.beam([hw * 0.9, y0, z0 - 0.12], P(hw * 0.86, L * 0.72, -0.02), 0.022);
}
/** Прохожий идёт к точке своим ходом; true — дошёл. */
export function walkTo(g: Game, p: Ped, x: number, z: number, dt: number, sp = 1.5): boolean {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.12) { p.v = 0; return true; } const v = Math.min(sp, 0.5 + d * 2.2), m = Math.min(d, v * dt); p.mode = p.h.mode = 'free'; p.yaw = dampAngle(p.yaw, Math.atan2(dx, dz), 8, dt); p.x += (dx / d) * m; p.z += (dz / d) * m; p.y = damp(p.y, g.city.ground.height(p.x, p.z), 18, dt); p.v = v / Math.max(0.1, 1 - 10 * dt * 0.9); return false;
}
/** Камера у лица: из нескольких ракурсов берём тот, где между камерой и собеседником пусто. a — куда он смотрит, y — уровень глаз. */
export function portrait(g: Game, x: number, y: number, z: number, a: number, D = 1.85): { p: THREE.Vector3; t: THREE.Vector3; fov: number } {
  let best = 0.44, bs = -1; const col = g.city.col; for (const o of [0.44, -0.44, 0.2, -0.2, 0.75, -0.75, 1.1, -1.1]) { const b = a + o, cx = x + Math.sin(b) * D, cz = z + Math.cos(b) * D; let s = 0; for (const w of [-0.75, -0.4, 0, 0.4, 0.75]) s += Math.min(1, col.ray(x + Math.cos(b) * w * 0.9, y, z - Math.sin(b) * w * 0.9, cx + Math.cos(b) * w * 0.35, y + 0.08, cz - Math.sin(b) * w * 0.35)); if (g.city.ground.height(cx, cz) > y - 0.3) s -= 3; if (s > bs + 0.02) { bs = s; best = o; } }
  const b = a + best; return { p: new THREE.Vector3(x + Math.sin(b) * D, y + 0.07, z + Math.cos(b) * D), t: new THREE.Vector3(x, y - 0.17, z), fov: 40 };
}
/** Камера сбоку, на уровне рук. Выбираем сторону, где между ней и людьми пусто; side — если сторона важна. */
export function sideView(g: Game, x: number, y: number, z: number, yaw: number, D: number, side = 0): { p: THREE.Vector3; t: THREE.Vector3; fov: number } {
  let best = 1.25, bs = -99; const col = g.city.col; for (const o of [1.25, -1.25, 1.65, -1.65, 2.2, -2.2, 0.85, -0.85]) { if (side && Math.sign(o) !== side) continue; const b = yaw + o, cx = x + Math.sin(b) * D, cz = z + Math.cos(b) * D; let s = col.ray(x, y + 1, z, cx, y + 1.25, cz) * 3 + (col.free(cx, cz, 0.25) ? 0.6 : 0) - Math.abs(Math.abs(o) - 1.25) * 0.25; if (g.city.ground.height(cx, cz) > y + 0.9) s -= 2; if (s > bs) { bs = s; best = o; } }
  const b = yaw + best, tall = innerHeight > innerWidth; return { p: new THREE.Vector3(x + Math.sin(b) * D, y + 1.34, z + Math.cos(b) * D), t: new THREE.Vector3(x, y + (tall ? 0.72 : 0.96), z), fov: tall ? 52 : 40 };
}
/** Разговор с прохожим крупным планом. */
export async function closeup(g: Game, p: Ped, name: string, role: string, color: string, look: Look, run: Parameters<Game['ui']['talk']>[4]) {
  const P = g.player, a = Math.atan2(P.x - p.x, P.z - p.z), y = p.y + (look.sex ? 1.5 : 1.58); p.yaw = a; P.yaw = a + Math.PI; p.mode = p.h.mode = 'talk';
  g.cam.cine = portrait(g, p.x, y, p.z, a);
  try { await g.ui.talk(name, role, color, look, run); } finally { g.cam.cine = null; g.cam.snap(); p.mode = p.h.mode = 'free'; }
}

/** Гостевая машина: приезжает по дороге к точке, ждёт, задним ходом выезжает и уезжает. Ведём кинематически, но в потоке. */
export class Guest {
  v: Vehicle; st: 'come' | 'stay' | 'back' | 'go' | 'gone' = 'come'; private g: Game; private path: V2[]; private cum: number[] = [0]; private s = 0; private sp = 8; private curve!: Curve; private cut = 0; private wait = 0; private to: Pose; private pose: Pose = { x: 0, z: 0, yaw: 0 };
  constructor(g: Game, v: Vehicle, to: Pose, from: V2) {
    this.g = g; this.v = v; this.to = to; v.driver = -9; v.locked = true; const R = g.city.roads; this.path = lanePath(R, R.route(from.x, from.z, to.x, to.z)); this.measure(); // подъезд: за полтора корпуса до съезда машина уходит с полосы плавной дугой
    const end = this.cum[this.cum.length - 1]; let best = Math.max(0, end - 13), bs = -1e9; for (let s = Math.max(0, end - 26); s <= end - 1; s += 1) { const p = this.at(s, { x: 0, z: 0, yaw: 0 }), d = Math.hypot(p.x - to.x, p.z - to.z), t = Math.abs(Math.atan2(Math.sin(to.yaw - p.yaw), Math.cos(to.yaw - p.yaw))), q = -Math.abs(d - 17) - t * 2; if (q > bs) { bs = q; best = s; } }
    this.cut = best; this.curve = new Curve(this.at(best, { x: 0, z: 0, yaw: 0 }), to); this.put(0);
  }
  private measure() { this.cum = [0]; for (let i = 1; i < this.path.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z)); }
  private at(s: number, o: Pose): Pose { const P = this.path, C = this.cum; let i = 1; while (i < P.length - 1 && C[i] < s) i++; const a = P[i - 1], b = P[i], t = clamp((s - C[i - 1]) / Math.max(1e-4, C[i] - C[i - 1]), 0, 1), n = P[Math.min(P.length - 1, i + 1)], y0 = Math.atan2(b.x - a.x, b.z - a.z), y1 = Math.atan2(n.x - a.x, n.z - a.z); o.x = a.x + (b.x - a.x) * t; o.z = a.z + (b.z - a.z) * t; o.yaw = y0 + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * t; return o; }
  private put(dt: number, back = false) { const p = this.pose, b = this.v.body; if (this.st === 'go') this.at(this.s, p); else if (this.s < this.cut) this.at(this.s, p); else this.curve.pose(this.s - this.cut, p); if (!dt) { b.place(p.x, p.z, p.yaw, this.g.city.ground); return; } const w = Math.atan2(Math.sin(p.yaw - b.yaw), Math.cos(p.yaw - b.yaw)); b.follow(dt, p.x, p.z, p.yaw, back ? -this.sp : this.sp, this.sp > 0.2 ? clamp(-(w / Math.max(0.02, this.sp * dt)) * this.v.spec.wb, -0.6, 0.6) * (back ? -1 : 1) : 0, this.g.city.ground); }
  /** Кто-то впереди: ждём, но не вечно. */
  private blocked(back: boolean): boolean { const b = this.v.body, s = Math.sin(b.yaw) * (back ? -1 : 1), c = Math.cos(b.yaw) * (back ? -1 : 1), h = this.v.spec.L / 2, g = this.g; for (const o of g.blobs) { if (o.id === this.v.id) continue; const dx = o.x - b.x, dz = o.z - b.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > h * 0.6 && f < h + 2.2 + this.sp * 1.1 + (back ? 3 : 0) && l < this.v.spec.W / 2 + o.r + 0.25 + (back ? 0.6 : 0)) return true; } if (!g.player.car) { const dx = g.px - b.x, dz = g.pz - b.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > 0 && f < h + 2 + this.sp && l < this.v.spec.W / 2 + 0.6) return true; } return false; }
  get left() { return this.cut + this.curve.len - this.s; }
  update(dt: number) {
    if (this.st === 'stay' || this.st === 'gone') return; const back = this.st === 'back', stop = this.blocked(back) && this.wait < 7; if (stop) { this.wait += dt; if (this.wait > 1.4 && this.wait - dt <= 1.4) this.g.audio.at('honk', this.v.x, this.v.z, 0.7); } else if (this.sp > 2) this.wait = Math.max(0, this.wait - dt * 0.6);
    const end = this.st === 'go' ? this.cum[this.cum.length - 1] - this.s : back ? this.s - this.cut : this.left, near = !back && this.st === 'come' && this.s > this.cut - 14, top = back ? 2.8 : near ? 5 : 12, want = stop ? 0 : Math.min(top, Math.sqrt(2 * 2.1 * Math.max(0, end)) + 0.3); this.sp += clamp(want - this.sp, -7 * dt, (back ? 2 : 3) * dt); this.sp = Math.max(0, this.sp); this.s += this.sp * dt * (back ? -1 : 1);
    this.v.blink = this.st === 'come' && this.s > this.cut - 30 && this.s < this.cut + 6 ? 1 : 0; this.put(dt, back);
    if (this.st === 'come' && this.left < 0.12) { this.st = 'stay'; this.sp = 0; this.v.blink = 0; this.v.body.place(this.to.x, this.to.z, this.to.yaw, this.g.city.ground); }
    else if (back && this.s <= this.cut + 0.1) this.away(); else if (this.st === 'go' && (end < 3 || (Math.hypot(this.v.x - this.g.px, this.v.z - this.g.pz) > 90 && !this.g.visible(this.v.x, this.v.z, 5)))) this.st = 'gone';
  }
  leave() { if (this.st === 'stay') { this.st = 'back'; this.sp = 0; this.wait = 0; this.v.driver = -9; } }
  private away() { const g = this.g, b = this.v.body, a = g.jobs.far(220, 700, b.x, b.z), R = g.city.roads; this.path = lanePath(R, R.route(b.x, b.z, a.rx, a.rz, { yaw: b.yaw })); if (this.path.length > 2) { const p = this.path[Math.min(3, this.path.length - 1)], c = new Curve({ x: b.x, z: b.z, yaw: b.yaw }, { x: p.x, z: p.z, yaw: Math.atan2(p.x - b.x, p.z - b.z) }), H: V2[] = []; for (let i = 0; i <= 5; i++) { const q = c.pose((c.len * i) / 5, { x: 0, z: 0, yaw: 0 }); H.push({ x: q.x, z: q.z }); } this.path = [...H, ...this.path.slice(4)]; } this.measure(); this.st = 'go'; this.s = 0; this.sp = 0.5; this.wait = 0; }
}
