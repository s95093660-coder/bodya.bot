// Двор разборки крупным планом: машину перекрашивают под новые номера или раскладывают на запчасти.
import * as THREE from 'three';
import { clamp, smooth, TAU } from '../core/math';
import type { LampField } from '../world/fields';
import type { MeshBuilder } from '../world/builder';
import { KIND } from '../world/materials';
import { randomPlate } from '../entities/carvisual';
import type { Game } from './game';
import { ink, prop, PARTS, scrap } from './stage';
import type { Vehicle } from './vehicle';

type RGB = [number, number, number];
const COAT = ['#d8402a', '#2a62c4', '#1f9e93', '#f0b02a', '#f1f1ec', '#1c2126', '#7446c4', '#2f8a4c', '#e87aa0'];
const rgb = (c: string): RGB => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
/** Самый непохожий на прежний цвет. */
const fresh = (old: string) => { const a = rgb(old); let b = COAT[0], bd = -1; for (const c of COAT) { const q = rgb(c), d = Math.hypot(Math.sqrt(q[0]) - Math.sqrt(a[0]), Math.sqrt(q[1]) - Math.sqrt(a[1]), Math.sqrt(q[2]) - Math.sqrt(a[2])) * (0.75 + Math.random() * 0.5); if (d > bd) { bd = d; b = c; } } return b; };
const R = Math.random;

/** Общая постановка: машина на пятачке, герой рядом с Толей, камера плавно обходит двор. Касание пропускает сцену. */
async function show(g: Game, v: Vehicle, T: number, step: (t: number, dt: number) => void, glow: (t: number, L: LampField) => void) {
  const C = g.city.poi.chop, B = g.places.npc('kuvalda'), P = g.player, F = C.yaw + Math.PI, W = v.spec, big = Math.max(1, W.L / 4.4); let t = 0, on = true, done: () => void = () => undefined; const end = new Promise<void>((r) => (done = r));
  const cam = { p: new THREE.Vector3(), t: new THREE.Vector3(), fov: 38 }, lit = (L: LampField) => glow(t, L), tick = (dt: number) => {
    if (!on) return; t += dt; const k = smooth(0, 1, t / T), a = F + 0.62 - k * 1.05, r = (7.6 - 1.7 * Math.sin(k * Math.PI * 0.8)) * (0.6 + 0.4 * big), y = g.city.ground.height(C.x, C.z); cam.p.set(C.x + Math.sin(a) * r, y + 1.15 + k * 0.9, C.z + Math.cos(a) * r); cam.t.set(C.x, y + W.H * 0.42, C.z); cam.fov = innerWidth < innerHeight ? 58 : 38; g.cam.cine = cam; step(t, dt); if (t >= T) { on = false; done(); }
  }, skip = () => { if (t > 0.8) t = Math.max(t, T - 0.05); };
  await g.fade(() => {
    g.forceOut(); v.driver = -9; v.locked = true; v.lights = false; v.siren = false; v.blink = 0; v.body.place(C.x, C.z, F + 0.82, g.city.ground); const s = Math.sin(B.yaw), c = Math.cos(B.yaw); P.place(B.x + c * 0.95 + s * 0.2, B.z - s * 0.95 + c * 0.2, Math.atan2(C.x - B.x, C.z - B.z), g.W); P.busy = 'scene'; P.h.mode = 'talk'; for (const q of g.vehicles) if (q !== v && Math.hypot(q.x - C.x, q.z - C.z) < 6 && q.owned < 0 && q.role === 'parked') q.hidden = true;
    g.ui.tickers.add(tick); g.glows.add(lit); g.ui.root.classList.add('scene'); addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  });
  await end; await g.fade(() => { g.ui.tickers.delete(tick); g.glows.delete(lit); g.ui.root.classList.remove('scene'); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); g.dropVehicle(v); for (const q of [...g.vehicles]) if (q.hidden && q.role === 'parked') g.dropVehicle(q); P.busy = null; P.h.mode = 'free';
    // камера встаёт с той стороны, где за спиной героя свободно
    const y = g.city.ground.height(P.x, P.z) + 1.5; let bf = -9; for (const o of [0, 0.7, -0.7, 1.3, -1.3, 2, -2, 3.1]) { const a = P.yaw + o, f = Math.min(...[-0.25, 0, 0.25].map((e) => g.city.col.ray(P.x, y, P.z, P.x - Math.sin(a + e) * 4.4, y + 0.8, P.z - Math.cos(a + e) * 4.4))) - Math.abs(o) * 0.05; if (f > bf) { bf = f; g.cam.yaw = a; } } g.cam.pitch = 0.2; g.cam.snap(); });
}

/** Заказ: волна свежей краски от багажника к капоту, искры, новые номера. */
export async function respray(g: Game, v: Vehicle) {
  const s = v.spec, col = fresh(v.vis.style.paint), c = rgb(col), T = 5.6, y0 = g.city.ground.height(g.city.poi.chop.x, g.city.poi.chop.z); let spray = 0, sp = 0, plate = false, wink = 0; const old = v.vis.style; v.vis.apply({ ...old, wrap: 9, wrapCol: col }); v.vis.u.uFinish.value.w = 9;
  const at = (x: number, z: number): [number, number] => { const a = Math.sin(v.body.yaw), b = Math.cos(v.body.yaw); return [v.x + x * b + z * a, v.z - x * a + z * b]; };
  await show(g, v, T, (t, dt) => {
    const k = clamp((t - 0.7) / 3.1, 0, 1), zl = (-1.05 + 2.1 * k) * (s.L / 2); if (k < 1) v.vis.u.uFinish.value.w = 9 + 0.48 * k;
    if (k > 0 && k < 1) {
      if ((spray -= dt) < 0) { spray = 0.42; g.audio.sfx('spray', 0.8); }
      for (let i = 0; i < 3; i++) { const q = R() < 0.5 ? 1 : -1, h = 0.35 + R() * (s.H - 0.35), side = h > s.H * 0.72 ? (R() - 0.5) * s.W * 0.8 : (s.W / 2 + 0.06) * q, [x, z] = at(side, zl + (R() - 0.5) * 0.3), [ox, oz] = at(side + q * 1, zl + 0.5); g.fx.spawn({ x, y: y0 + h, z, vx: (ox - x) * (0.5 + R()), vy: 0.35 + R() * 0.6, vz: (oz - z) * (0.5 + R()), life: 0.55 + R() * 0.5, r0: 0.1, r1: 0.55 + R() * 0.4, c: [c[0] * 1.5 + 0.06, c[1] * 1.5 + 0.06, c[2] * 1.5 + 0.06], a: 0.3 }); }
      if ((sp -= dt) < 0) { sp = 0.09 + R() * 0.12; const e = R() < 0.5 ? 1 : -1, w = R() < 0.5 ? 1 : -1, [x, z] = at((s.W / 2) * e, (s.wb / 2) * w); g.fx.sparks(x, y0 + 0.34, z, 5); if (R() < 0.35) g.audio.sfx('ratchet', 0.6); }
    }
    if (k >= 1 && !plate) { plate = true; v.vis.apply({ ...old, paint: col, wrap: 0, plate: randomPlate(), finish: 0 }); g.audio.sfx('stamp'); for (const e of [1, -1]) { const [x, z] = at(0, (s.L / 2) * e); g.fx.sparks(x, y0 + 0.5, z, 10); } }
    if (plate && t > 4.2) { const n = Math.floor((t - 4.2) / 0.22); if (n !== wink && n < 4) { wink = n; v.lights = n % 2 === 0; if (n % 2 === 0) g.audio.sfx('beep', 0.7); } }
  }, (t, L) => { const f = t > 0.7 && t < 3.8 ? (Math.sin(t * 61) * Math.sin(t * 37) > 0.1 ? 1 : 0.15) : 0; if (f) { const [x, z] = at(s.W / 2 + 0.5, Math.sin(t * 2.3) * s.wb * 0.5); L.add(x, z, 7, [0.62, 0.82, 1], f * 1.6, 0.7); } L.add(v.x, v.z, 8, [1, 0.86, 0.62], 0.8, 3.4); });
}

const wheel = (r: number, w: number) => (b: MeshBuilder) => { ink(b, '#15191b', KIND.matte); b.cyl(0, -w / 2, 0, r, r, w, 18, { cap: true }); ink(b, '#c2cbce'); b.cyl(0, -w / 2 - 0.006, 0, r * 0.62, r * 0.62, w + 0.012, 14, { cap: true }); ink(b, '#2a3236'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.cyl(Math.cos(a) * r * 0.36, -w / 2 - 0.012, Math.sin(a) * r * 0.36, 0.05, 0.05, w + 0.024, 6, { cap: true }); } };
const DOOR = (paint: string) => (b: MeshBuilder) => { ink(b, paint); b.box(0, -0.3, 0, 0.06, 0.62, 1); ink(b, '#20292e'); b.box(0.034, -0.2, 0, 0.004, 0.4, 0.82); ink(b, '#17323b'); b.box(0, 0.34, -0.06, 0.03, 0.36, 0.8); ink(b, '#dfe5e4'); b.box(-0.036, 0.06, -0.36, 0.02, 0.04, 0.16); };
const SEAT = (b: MeshBuilder) => { ink(b, '#39444b', KIND.matte); b.box(0, -0.2, 0, 0.5, 0.18, 0.5); b.box(0, -0.05, -0.22, 0.48, 0.66, 0.14); ink(b, '#c8402a', KIND.matte); b.box(0, -0.015, 0.02, 0.26, 0.02, 0.4); b.box(0, 0.05, -0.145, 0.26, 0.5, 0.02); };
/** На запчасти: детали вылетают одна за другой, а в конце от машины остаются пыль и горка железа. */
export async function dismantle(g: Game, v: Vehicle) {
  const s = v.spec, y0 = g.city.ground.height(g.city.poi.chop.x, g.city.poi.chop.z), paint = v.vis.style.paint, r = s.R, list: ((b: MeshBuilder) => void)[] = [wheel(r, 0.22), DOOR(paint), PARTS.battery, wheel(r, 0.22), SEAT, PARTS.radiator, DOOR(paint), wheel(r, 0.22), PARTS.exhaust, SEAT, PARTS.shock, wheel(r, 0.22), PARTS.belt, PARTS.lamp];
  interface Bit { m: THREE.Mesh; vx: number; vy: number; vz: number; wx: number; wz: number; h: number; rest: boolean } const bits: Bit[] = []; let n = 0, boom = false, sp = 0; const x0 = g.city.poi.chop.x, z0 = g.city.poi.chop.z, F = g.city.poi.chop.yaw + Math.PI;
  try {
    await show(g, v, 5.4, (t, dt) => {
      const k = clamp((t - 0.5) / 3.3, 0, 1); if (!boom) { v.body.x = x0 + Math.sin(t * 53) * 0.014 * (k > 0 ? 1 : 0); v.body.z = z0 + Math.cos(t * 47) * 0.012 * (k > 0 ? 1 : 0); v.body.y = y0 - 0.2 * k * k; v.dirt = Math.max(v.dirt, k); }
      if (!boom && t > 0.5 && (sp -= dt) < 0) { sp = 0.12 + R() * 0.1; const a = R() * TAU; g.fx.sparks(x0 + Math.sin(a) * s.W * 0.5, y0 + 0.3 + R() * 0.6, z0 + Math.cos(a) * s.L * 0.4, 4); if (R() < 0.5) g.audio.sfx(R() < 0.5 ? 'ratchet' : 'wrench', 0.7); }
      while (n < list.length && t > 0.55 + n * 0.235) { // деталь летит дугой в стороны, но не в камеру
        const m = prop(g, list[n]), a = F + Math.PI + (n % 2 ? 1 : -1) * (0.45 + R() * 1.15), d = 2.5 + R() * 1.7, T = 0.85 + R() * 0.2; m.position.set(x0 + Math.sin(a) * 0.7, y0 + s.H * 0.7, z0 + Math.cos(a) * 0.7); m.rotation.set(R() * 3, R() * 6, R() * 3); g.gfx.scene.add(m); bits.push({ m, vx: (Math.sin(a) * d) / T, vz: (Math.cos(a) * d) / T, vy: 4.4 + R() * 1.2, wx: (R() - 0.5) * 14, wz: (R() - 0.5) * 14, h: 0.16 + (n % 3) * 0.05, rest: false }); g.fx.smoke(m.position.x, m.position.y, m.position.z, 0.7); g.audio.sfx('swing', 0.5); n++;
      }
      for (const b of bits) { if (b.rest) continue; const p = b.m.position; b.vy -= 11 * dt; p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt; b.m.rotation.x += b.wx * dt; b.m.rotation.z += b.wz * dt; const gy = g.city.ground.height(p.x, p.z) + b.h; if (p.y < gy && b.vy < 0) { p.y = gy; if (b.vy < -2.4) { g.audio.sfx('bonk', 0.5); g.fx.dust(p.x, gy, p.z, 0.8); } b.vy *= -0.28; b.vx *= 0.35; b.vz *= 0.35; b.wx *= 0.3; b.wz *= 0.3; if (Math.abs(b.vy) < 0.7) { b.rest = true; b.m.rotation.x = Math.round(b.m.rotation.x / Math.PI) * Math.PI; b.m.rotation.z = Math.round(b.m.rotation.z / Math.PI) * Math.PI; } } }
      if (!boom && t > 4.05) { boom = true; v.hidden = true; g.audio.sfx('crash', 0.8); g.cam.shake = 0.5; for (let i = 0; i < 30; i++) { const a = R() * TAU, d = R() * s.L * 0.45; g.fx.dust(x0 + Math.sin(a) * d, y0 + 0.2 + R() * 1.1, z0 + Math.cos(a) * d, 1.5, [0.66, 0.6, 0.52]); } g.fx.sparks(x0, y0 + 0.6, z0, 26); }
    }, (t, L) => { const f = t > 0.5 && t < 4 ? (Math.sin(t * 59) * Math.sin(t * 41) > 0 ? 1 : 0.2) : 0; if (f) L.add(x0 + Math.sin(t * 3) * 1.4, z0 + Math.cos(t * 2.1) * 1.4, 7, [1, 0.72, 0.36], f * 1.5, 0.8); L.add(x0, z0, 8, [1, 0.86, 0.62], 0.8, 3.4); });
  } finally { for (const b of bits) scrap(b.m); }
}
