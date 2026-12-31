// Физика автомобиля: аркадная модель с честным сцеплением, заносом, подвеской и столкновениями.
// Без зависимостей от графики — используется игроком, трафиком, полицией и тестами.
import { clamp, damp, lerp, smooth } from '../core/math';
import type { CarSpec } from '../entities/carspec';
import type { Colliders } from '../world/colliders';
import { HALF, SURF, WATER_Y } from '../world/ground';

export interface Terrain { height(x: number, z: number): number; surf(x: number, z: number): number }
export interface World { ground: Terrain; col: Colliders; wet: number }
export interface Drive { thr: number; brk: number; steer: number; hand: boolean }
export const IDLE: Drive = { thr: 0, brk: 0, steer: 0, hand: false };

const MU: number[] = [], DRAG: number[] = [];
for (const [k, mu, dr] of [['grass', 0.66, 1.5], ['asphalt', 1, 0], ['walk', 0.96, 0], ['sand', 0.56, 3], ['concrete', 0.96, 0], ['wood', 0.88, 0.1], ['dirt', 0.74, 0.7], ['rock', 0.66, 1.4], ['rail', 0.8, 0.8]] as const) { MU[SURF[k]] = mu; DRAG[SURF[k]] = dr; }

export class CarBody {
  x = 0; y = 0; z = 0; yaw = 0;
  vx = 0; vz = 0; vy = 0; w = 0;
  steer = 0; spin = 0; pitch = 0; roll = 0;
  /** Сколько секунд машина буксует на месте: зажатой понемногу помогаем выбраться. */
  jam = 0;
  /** Скорость вперёд (со знаком) и боковая, м/с. */
  vf = 0; vl = 0;
  grounded = true; airTime = 0; surf = 1; slip = 0; hand = false; braking = false;
  /** Самый сильный удар с прошлого опроса, м/с, и его точка. */
  impact = 0; ix = 0; iz = 0; land = 0;
  sunk = false;
  mAcc = 1; mTop = 1; mGrip = 1; mBrake = 1;
  /** 1 — исправна, 0 — не едет. */
  power = 1;
  spec: CarSpec;
  private aLong = 0; private gy = 0; private kP = 0; private kR = 0; /** насколько мотор тянет, 0…1: по нему звучит чужая машина */ get pull() { return clamp(0.25 - this.kP * 9, 0, 1); }
  private off: number;
  constructor(spec: CarSpec) { this.spec = spec; this.off = spec.cls === 'buggy' ? 0.85 : spec.cls === 'suv' ? 0.6 : spec.cls === 'moto' || spec.cls === 'truck' ? 0.25 : 0; }

  get speed() { return Math.hypot(this.vx, this.vz); }
  place(x: number, z: number, yaw: number, g: Terrain) {
    this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = this.vy = this.w = this.vf = this.vl = this.steer = 0; this.grounded = true; this.sunk = false; this.impact = 0; this.airTime = 0;
    const p = this.sample(g); this.y = this.gy = p.y; this.pitch = p.pitch; this.roll = p.roll; this.steep = p.steep;
  }
  private out = { y: 0, pitch: 0, roll: 0, steep: 0 };
  /** Крутизна под колёсами шаг назад: за уступ не пускаем, но отъехать даём всегда. */
  private steep = 0;
  private sample(g: Terrain) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = this.spec.wb / 2, b = Math.max(0.35, this.spec.W * 0.42), x = this.x, z = this.z;
    const fl = g.height(x + s * a + c * b, z + c * a - s * b), fr = g.height(x + s * a - c * b, z + c * a + s * b), rl = g.height(x - s * a + c * b, z - c * a - s * b), rr = g.height(x - s * a - c * b, z - c * a + s * b);
    const o = this.out, front = (fl + fr) / 2, rear = (rl + rr) / 2; o.steep = Math.max(Math.abs(front - rear) / (a * 2), Math.abs(fl + rl - fr - rr) / (b * 5.6)); o.y = (front + rear) / 2; o.pitch = -Math.atan2(front - rear, a * 2); o.roll = Math.atan2((fl + rl - fr - rr) / 2, b * 2); return o;
  }

  /** Кинематическое ведение по траектории: для трафика и чужих игроков. */
  follow(dt: number, x: number, z: number, yaw: number, v: number, steer: number, g: Terrain) {
    const dy = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), a = (v - this.vf) / Math.max(dt, 1e-3);
    this.x = x; this.z = z; this.yaw = yaw; this.w = dy / Math.max(dt, 1e-3); this.vf = v; this.vl = 0; this.vx = Math.sin(yaw) * v; this.vz = Math.cos(yaw) * v; this.steer = damp(this.steer, steer, 9, dt);
    const p = this.sample(g); this.y = damp(this.y, p.y, 24, dt); this.pitch = damp(this.pitch, p.pitch, 13, dt); this.roll = damp(this.roll, p.roll, 13, dt); this.grounded = true; this.vy = 0; this.slip = 0; this.sunk = false;
    this.kP = damp(this.kP, -clamp(a, -9, 6) * 0.0058, 7, dt); this.kR = damp(this.kR, clamp(v * this.w, -8, 8) * (this.spec.cls === 'moto' ? -0.034 : 0.0062), 6, dt); this.braking = a < -1.2;
    this.spin = (this.spin + (v / this.spec.R) * dt) % (Math.PI * 2);
  }
  step(dt: number, inp: Drive, W: World) {
    const n = Math.max(1, Math.ceil(dt * 75)); dt /= n;
    for (let i = 0; i < n; i++) this.sub(dt, inp, W);
  }

  private sub(dt: number, inp: Drive, W: World) {
    const sp = this.spec, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    let vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s;
    const v0 = vf; this.jam = Math.max(inp.thr, inp.brk) > 0.5 && this.speed < 0.8 ? this.jam + dt : Math.max(0, this.jam - dt * 0.6);
    this.surf = W.ground.surf(this.x, this.z);
    const paved = this.surf === SURF.asphalt || this.surf === SURF.walk || this.surf === SURF.concrete || this.surf === SURF.wood;
    const mu = lerp(MU[this.surf] ?? 0.8, 1, this.off * 0.75) * (paved ? 1 - 0.24 * W.wet : 1 - 0.1 * W.wet), drag = (DRAG[this.surf] ?? 0.5) * (1 - this.off * 0.8);
    this.hand = inp.hand; this.braking = false;
    // руль: чем быстрее, тем меньше угол
    const max = lerp(sp.cls === 'moto' ? 0.55 : 0.6, 0.085, smooth(0, 44, Math.abs(vf))), tgt = -clamp(inp.steer, -1, 1) * max;
    this.steer = damp(this.steer, tgt, Math.abs(tgt) < Math.abs(this.steer) ? 14 : 9, dt);

    if (this.grounded && !this.sunk) {
      const top = sp.top * this.mTop * (0.55 + 0.45 * this.power), acc = sp.acc * this.mAcc * this.power;
      // «первая передача»: на малой скорости тяги хватает, чтобы выбраться с травы, песка и подъёма
      const low = (2.6 + drag * 1.15 + Math.max(0, -Math.sin(this.pitch)) * 6.5) * this.power * (1 - smooth(2.5, 7, Math.abs(vf))), back = (3 + drag * 1.15 + Math.max(0, Math.sin(this.pitch)) * 6.5) * this.power;
      let a = 0;
      if (inp.thr > 0) a += vf < -0.6 ? sp.brake * this.mBrake * mu * inp.thr : Math.max(low, acc * (1 - Math.pow(clamp(vf / top, 0, 1.2), 2.2)) * Math.min(1, 0.35 + mu * 0.72)) * inp.thr;
      if (inp.brk > 0) { if (vf > 0.6) { a -= sp.brake * this.mBrake * mu * inp.brk; this.braking = true; } else { const rv = clamp(-vf / 8.5, 0, 1); a -= Math.max(back, acc * 0.62) * (1 - rv * rv) * inp.brk; } }
      if (inp.hand) a -= Math.sign(vf) * Math.min(Math.abs(vf) / dt, sp.brake * 0.42 * mu);
      const res = (0.22 + drag + Math.abs(vf) * 0.028 + (inp.thr === 0 && inp.brk === 0 ? 0.75 : 0)) * Math.sign(vf);
      const slope = Math.sin(this.pitch) * 9.8 * 0.75; // нос вниз — разгоняет
      const drive = a + slope;
      if (Math.abs(vf) < 0.25 && inp.thr === 0 && inp.brk === 0) vf = 0; else { vf += drive * dt; const r = Math.min(Math.abs(vf), Math.abs(res) * dt); vf -= Math.sign(vf) * r; }
      // поворот и боковое сцепление
      const lat = sp.grip * this.mGrip * mu * 9.8 * (1 + Math.min(0.35, vf * vf * 0.00016)), ang = Math.abs(Math.atan2(vl, Math.max(Math.abs(vf), 1))), drifting = ang > 0.2 && Math.abs(vf) > 5;
      const wm = (lat * (inp.hand ? 1.85 : drifting ? 1.45 : 1.02)) / Math.max(Math.abs(vf), 2.5), wT = clamp((vf * Math.tan(this.steer)) / sp.wb, -wm, wm);
      this.w = damp(this.w, wT, inp.hand ? 5.5 : drifting ? 6 : 11, dt);
      if (drifting) this.w += Math.sign(vl) * Math.min(ang, 0.9) * 1.1 * dt * Math.sign(vf); // самовыравнивание
      const dec = lat * (inp.hand ? 0.42 : drifting ? (inp.thr > 0.5 ? 0.66 : 0.95) : 1.4) * dt, cut = Math.sign(vl) * Math.min(Math.abs(vl), dec);
      vl -= cut; if (drifting) vf += Math.sign(vf) * Math.abs(cut) * 0.42;
      this.slip = Math.max(Math.abs(vl) > 1.4 ? Math.min(1, Math.abs(vl) / 7) : 0, inp.hand && Math.abs(vf) > 3 ? 0.5 : 0, this.braking && inp.brk > 0.85 && vf > 9 ? 0.35 : 0, inp.thr > 0.9 && Math.abs(vf) < 5 && sp.acc * this.mAcc > 7.5 ? 0.4 : 0);
    } else { this.slip = 0; if (this.sunk) { vf = damp(vf, 0, 1.6, dt); vl = damp(vl, 0, 1.6, dt); this.w = damp(this.w, 0, 2, dt); } }

    this.vx = s * vf + c * vl; this.vz = c * vf - s * vl;
    this.yaw += this.w * dt;
    const px = this.x, pz = this.z;
    this.x = clamp(this.x + this.vx * dt, -HALF + 8, HALF - 8); this.z = clamp(this.z + this.vz * dt, -HALF + 8, HALF - 8);
    this.collide(W.col);

    // подвеска и рельеф
    let p = this.sample(W.ground);
    if (this.grounded && !this.sunk && p.steep > 0.62 + 0.6 * clamp(this.jam - 0.6, 0, 1) && p.steep > this.steep + 1e-4) { // уступ или обрыв: круче, чем было, не пускаем
      this.x = px; this.z = pz; this.yaw -= this.w * dt; this.w = 0; this.hit(this.speed, 0, 0); this.vx *= -0.25; this.vz *= -0.25; p = this.sample(W.ground);
    }
    this.steep = p.steep;
    if (!this.sunk && p.y < WATER_Y - 0.75 && this.y < WATER_Y - 0.55) this.sunk = true;
    if (this.sunk) { this.y = damp(this.y, Math.max(p.y, WATER_Y - 2.1), 0.7, dt); this.pitch = damp(this.pitch, 0.16, 1, dt); this.roll = damp(this.roll, 0, 1, dt); }
    else if (this.grounded) {
      const v = (p.y - this.y) / dt;
      if (v < this.vy - 13 * dt - 1.15 && this.speed > 6) { this.grounded = false; this.airTime = 0; } else { this.y = damp(this.y, p.y, 38, dt); this.vy = damp(this.vy, clamp(v, -9, 9), 20, dt); this.pitch = damp(this.pitch, p.pitch, 16, dt); this.roll = damp(this.roll, p.roll, 16, dt); }
    }
    if (!this.grounded) {
      this.airTime += dt; this.vy -= 12.5 * dt; this.y += this.vy * dt; this.pitch = damp(this.pitch, clamp(-this.vy * 0.03, -0.35, 0.35), 1.6, dt);
      if (this.y <= p.y) { this.land = Math.max(this.land, -this.vy - 1); if (-this.vy > 9) this.hit(-this.vy * 0.55, 0, 0); this.y = p.y; this.vy = 0; this.grounded = true; this.kP += 0.02 * Math.min(6, this.airTime * 8); }
    }
    const ns = Math.sin(this.yaw), nc = Math.cos(this.yaw);
    this.vf = this.vx * ns + this.vz * nc; this.vl = this.vx * nc - this.vz * ns;
    this.aLong = damp(this.aLong, clamp((this.vf - v0) / dt, -14, 12), 9, dt);
    this.kP = damp(this.kP, this.grounded ? -this.aLong * 0.0058 : 0, 8, dt); this.kR = damp(this.kR, this.grounded ? clamp(this.vf * this.w, -11, 11) * (sp.cls === 'moto' ? -0.034 : 0.0062) : 0, 7, dt);
    this.spin = (this.spin + ((inp.hand && this.grounded ? 0.1 : 1) * this.vf / sp.R) * dt) % (Math.PI * 2);
  }
  /** Наклон кузова с учётом инерции. */
  get bodyPitch() { return this.pitch + this.kP; }
  get bodyRoll() { return this.roll + this.kR; }

  circles(): { r: number; o: number[] } { const r = this.spec.W * 0.5, L = this.spec.L / 2 - r; return { r, o: this.spec.cls === 'moto' ? [0] : this.spec.L > 7 ? [-L, -L / 2, 0, L / 2, L] : [-L, 0, L] }; }

  private pt = { x: 0, z: 0 };
  private collide(col: Colliders) {
    const { r: r0, o } = this.circles(), r = r0 * (1 - 0.14 * clamp(this.jam - 0.6, 0, 1)), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    for (const d of o) {
      this.pt.x = this.x + s * d; this.pt.z = this.z + c * d; const x0 = this.pt.x, z0 = this.pt.z;
      let nx = 0, nz = 0;
      if (!col.resolve(this.pt, r, this.y + 0.35, 0.9, (h) => { nx += h.nx * (h.d + 0.001); nz += h.nz * (h.d + 0.001); })) continue;
      this.x += this.pt.x - x0; this.z += this.pt.z - z0;
      const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l;
      const vn = this.vx * nx + this.vz * nz;
      if (vn < 0) {
        this.vx -= vn * nx * 1.22; this.vz -= vn * nz * 1.22; // отскок
        const tx = -nz, tz = nx, vt = this.vx * tx + this.vz * tz, f = Math.min(Math.abs(vt), -vn * 0.28) * Math.sign(vt); this.vx -= tx * f; this.vz -= tz * f;
        this.w += clamp(((s * d) * nz - (c * d) * nx) * vn * -0.09, -1.6, 1.6);
        this.hit(-vn, this.pt.x - nx * r, this.pt.z - nz * r);
      }
    }
  }
  hit(v: number, x: number, z: number) { if (v > this.impact) { this.impact = v; this.ix = x || this.x; this.iz = z || this.z; } }
  takeImpact() { const v = this.impact; this.impact = 0; return v; }
}

const PERF = new Map<string, { top: number; t60: number }>();
/** Честные цифры для магазина и спидометра: максималка, км/ч, и разгон до 60, с — по тем же формулам, что в sub(). */
export function perf(s: CarSpec, mAcc = 1, mTop = 1): { top: number; t60: number } {
  const key = `${s.id}|${mAcc.toFixed(2)}|${mTop.toFixed(2)}`, hit = PERF.get(key); if (hit) return hit;
  const acc = s.acc * mAcc, top = s.top * mTop, dt = 0.01; let v = 0, t60 = 0, t = 0;
  for (; t < 90; t += dt) { const a = Math.max(2.6 * (1 - smooth(2.5, 7, v)), acc * (1 - Math.pow(Math.min(v / top, 1.2), 2.2))) - 0.22 - v * 0.028; v += a * dt; if (!t60 && v >= 60 / 3.6) t60 = t; if (a < 0.004) break; }
  const r = { top: v * 3.6, t60 }; PERF.set(key, r); return r;
}

/** Столкновение двух машин. Возвращает силу удара, м/с. */
export function collideCars(a: CarBody, b: CarBody): number {
  const dx = b.x - a.x, dz = b.z - a.z, R = (a.spec.L + b.spec.L) / 2 + 0.3;
  if (dx * dx + dz * dz > R * R || Math.abs(a.y - b.y) > 2.2) return 0;
  const A = a.circles(), B = b.circles(), as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw);
  let best = 0, nx = 0, nz = 0, da = 0, db = 0;
  for (const p of A.o) for (const q of B.o) { const x = b.x + bs * q - a.x - as * p, z = b.z + bc * q - a.z - ac * p, d = Math.hypot(x, z), pen = A.r + B.r - d; if (pen > best && d > 1e-4) { best = pen; nx = x / d; nz = z / d; da = p; db = q; } }
  if (!best) return 0;
  const ma = a.spec.mass, mb = b.spec.mass, ka = mb / (ma + mb), kb = 1 - ka;
  a.x -= nx * best * ka; a.z -= nz * best * ka; b.x += nx * best * kb; b.z += nz * best * kb;
  const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (vn >= 0) return 0;
  const j = -vn * 1.25; a.vx -= nx * j * ka; a.vz -= nz * j * ka; b.vx += nx * j * kb; b.vz += nz * j * kb;
  const spin = (o: CarBody, s: number, c: number, d: number, k: number, sg: number) => { o.w += clamp((s * d * nz - c * d * nx) * j * k * -0.11 * sg, -1.8, 1.8); };
  spin(a, as, ac, da, ka, -1); spin(b, bs, bc, db, kb, 1);
  const px = a.x + as * da + nx * A.r, pz = a.z + ac * da + nz * A.r; a.hit(-vn * ka * 1.4, px, pz); b.hit(-vn * kb * 1.4, px, pz);
  return -vn;
}
