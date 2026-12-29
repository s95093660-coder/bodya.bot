// Игрок пешком: бег, прыжки, плавание, посадка в машину, переноска предметов.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp } from '../core/math';
import { Human } from '../entities/rig';
import { B } from '../entities/human';
import type { Look } from '../../shared/wardrobe';
import { SURF, WATER_Y } from '../world/ground';
import type { World } from './carbody';
import type { Vehicle } from './vehicle';

export class Player {
  h: Human; x = 0; y = 0; z = 0; yaw = 0; vx = 0; vz = 0; vy = 0;
  ground = true; air = 0; swim = false; stamina = 1; hp = 100; surf = 1;
  car: Vehicle | null = null; prop: THREE.Object3D | null = null;
  /** Занятость: пока не null, ходить нельзя (рыбалка, разговор, сцена). */
  busy: string | null = null;
  down = 0; hurtT = 0; fell = 0; landed = 0; walkOnly = false; sprinting = false;
  constructor(look: Look) { this.h = new Human(look, 2); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  place(x: number, z: number, yaw: number, W: World) { this.x = x; this.z = z; this.yaw = yaw; this.y = W.ground.height(x, z); this.vx = this.vz = this.vy = 0; this.ground = true; this.air = 0; this.sync(); }
  hold(o: THREE.Object3D | null) { if (this.prop) this.prop.removeFromParent(); this.prop = o; if (o) { this.h.attach(B.chest, o); o.position.set(0, -0.14, 0.47); this.h.mode = 'carry'; } else if (this.h.mode === 'carry') this.h.mode = 'free'; }

  /** dirX/dirZ — желаемое направление в мире, mag 0..1. */
  update(dt: number, dirX: number, dirZ: number, mag: number, sprint: boolean, jump: boolean, W: World, others: { x: number; z: number; r: number }[]) {
    if (this.down > 0) { this.down -= dt; mag = 0; this.h.mode = 'down'; if (this.down <= 0) { this.h.mode = this.prop ? 'carry' : 'free'; this.down = 0; } }
    if (this.busy) mag = 0;
    this.surf = W.ground.surf(this.x, this.z);
    const gy = W.ground.height(this.x, this.z), deep = gy < WATER_Y - 1.05 && this.y < WATER_Y + 0.4; this.swim = deep;
    if (this.swim) { this.h.mode = 'swim'; if (this.prop) this.hold(null); } else if (this.h.mode === 'swim') this.h.mode = 'free';
    const run = mag > 0.62 && !this.walkOnly, can = sprint && this.stamina > 0.03 && !this.prop && mag > 0.5; this.sprinting = can && !this.swim;
    this.stamina = clamp(this.stamina + (this.sprinting ? -dt * 0.085 : dt * 0.13), 0, 1);
    const slow = this.surf === SURF.sand ? 0.84 : 1, top = this.swim ? (can ? 2.6 : 1.8) : this.prop ? 2.5 * Math.min(1, mag * 1.3) : can ? 6.9 : run ? 4.5 : mag > 0.05 ? lerp(1.1, 2.1, Math.min(1, mag / 0.62)) : 0, v = top * slow * (this.hp < 25 ? 0.75 : 1);
    const k = this.ground || this.swim ? (mag > 0.05 ? 9 : 13) : 1.4;
    this.vx = damp(this.vx, dirX * (mag > 0.05 ? v : 0), k, dt); this.vz = damp(this.vz, dirZ * (mag > 0.05 ? v : 0), k, dt);
    if (mag > 0.05 && this.speed > 0.4) this.yaw = dampAngle(this.yaw, Math.atan2(this.vx, this.vz), 11, dt);
    if (jump && this.ground && !this.busy && !this.prop && this.down <= 0) { this.vy = 4.9; this.ground = false; this.air = 0.05; }

    const p = { x: this.x + this.vx * dt, z: this.z + this.vz * dt };
    for (const o of others) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), r = o.r + 0.3; if (d < r && d > 1e-4) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); } }
    W.col.resolve(p, 0.3, this.y, 1.7);
    // высокие уступы — стена
    const step = this.ground ? 0.62 : 0.35;
    if (W.ground.height(p.x, p.z) - this.y > step) { if (W.ground.height(p.x, this.z) - this.y <= step) p.z = this.z; else if (W.ground.height(this.x, p.z) - this.y <= step) p.x = this.x; else { p.x = this.x; p.z = this.z; } }
    const rx = (p.x - this.x) / dt, rz = (p.z - this.z) / dt; this.x = clamp(p.x, -760, 760); this.z = clamp(p.z, -760, 760);
    const g = W.ground.height(this.x, this.z);
    if (this.swim) { this.y = damp(this.y, WATER_Y - 0.05, 6, dt); this.vy = 0; this.ground = true; this.air = 0; }
    else if (this.ground) { if (g < this.y - 0.7) { this.ground = false; this.air = 0; this.vy = 0; } else { this.y = damp(this.y, g, 24, dt); this.vy = 0; } }
    else { this.vy -= 14 * dt; this.y += this.vy * dt; this.air += dt; if (this.y <= g) { this.y = g; this.ground = true; this.landed = -this.vy; if (this.vy < -10.5) this.fell = -this.vy; this.vy = 0; this.air = 0; } }
    this.h.air = this.air;
    if (this.surf === SURF.sand && gy < WATER_Y - 0.05) { /* по воде у берега */ }
    this.h.update(dt, Math.min(Math.hypot(rx, rz), v + 1));
    this.sync();
  }
  sync() { this.h.root.position.set(this.x, this.y, this.z); this.h.root.rotation.y = this.yaw; }
}
