// Скелет и процедурная анимация: шаг, бег, работа руками, езда, рыбалка, падение.
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, TAU } from '../core/math';
import { makeCharMaterial } from '../world/materials';
import type { Look } from '../../shared/wardrobe';
import { B, humanGeometry, PARENT, people, rigOf, UNIT, type Rig } from './human';

export type Mode = 'free' | 'moto' | 'seat' | 'carry' | 'fish' | 'swim' | 'down' | 'talk' | 'phone' | 'wave' | 'dance' | 'cheer' | 'bench' | 'work' | 'handsup' | 'sit' | 'lie' | 'sleep' | 'crack' | 'ride';

const N = PARENT.length;
/** Сетка хранится в целых числах; масштаб возвращает метры до расчёта костей. */
const BIND = new THREE.Matrix4().makeScale(UNIT, UNIT, UNIT);
const E = new THREE.Euler();
let shared: THREE.MeshLambertMaterial | null = null;
const material = () => (shared ??= makeCharMaterial(people, !!people.normal.value));

export class Human {
  root = new THREE.Group();
  mesh: THREE.SkinnedMesh;
  bones: THREE.Bone[] = [];
  look: Look;
  mode: Mode = 'free';
  phase = Math.random() * TAU;
  /** Таймер удара (1 → 0) и отдача от попадания. */
  punch = 0; flinch = 0;
  air = 0; lean = 0; headYaw = 0; headPitch = 0;
  steps = 0;
  /** Крадётся (0…1) и держит фонарик в правой руке. */
  crouch = 0; torch = false; private cr = 0;
  private cur = new Float32Array(N * 3);
  private tgt = new Float32Array(N * 3);
  private off = new Float32Array(5); // смещение таза x,y,z и наклон всего тела x,z
  private offT = new Float32Array(5);
  private t = Math.random() * 50;
  private q = 1;
  private spd = 0;
  private lastStep = 0;
  private rig!: Rig;
  private size = 1;

  constructor(look: Look, q = 1, scale = 1) {
    this.look = look; this.q = q; this.size = scale; this.rig = rigOf(look.sex);
    for (let i = 0; i < N; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.bones.push(b); if (PARENT[i] >= 0) this.bones[PARENT[i]].add(b); }
    this.mesh = new THREE.SkinnedMesh(humanGeometry(look, q), material());
    this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones, this.rig.inv.map((m) => m.clone())), BIND);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
    this.mesh.scale.setScalar(scale);
    this.root.add(this.mesh);
    this.pose(0);
  }
  setLook(l: Look) {
    if (l.sex !== this.look.sex) { this.rig = rigOf(l.sex); this.rig.inv.forEach((m, i) => this.mesh.skeleton.boneInverses[i].copy(m)); }
    this.look = l; this.mesh.geometry = humanGeometry(l, this.q); this.mesh.scale.setScalar(this.size); this.pose(this.off[1]);
  }
  lod(q: number) { if (q !== this.q) { this.q = q; this.mesh.geometry = humanGeometry(this.look, q); } }
  private s(b: number, x: number, y = 0, z = 0) { const i = b * 3; this.tgt[i] = x; this.tgt[i + 1] = y; this.tgt[i + 2] = z; }

  /** Высота таза над полом машины и наклон к рулю мотоцикла: от них зависит посадка. */
  private seatH = 0.25; private tuck = 0;
  /** Сажает в машину: seat — точка таза в осях кузова, floor — высота пола. */
  sit(car: THREE.Object3D, m: { seat: [number, number, number]; floor: number; tuck: number }, mode: Mode = 'seat') { const seat = m.seat; this.seatH = seat[1] - m.floor; this.tuck = m.tuck; this.root.removeFromParent(); this.root.position.set(seat[0], seat[1] - this.rig.local[0][1] * this.size, seat[2]); this.root.rotation.set(0, 0, 0); this.root.visible = true; this.mode = mode; this.lean = 0; car.add(this.root); }
  /** speed — скорость по земле, м/с. */
  update(dt: number, speed: number, snap = false) {
    this.t += dt;
    this.spd = snap ? speed : damp(this.spd, speed, 12, dt); this.cr = snap ? this.crouch : damp(this.cr, this.crouch, 9, dt);
    this.punch = Math.max(0, this.punch - dt * 2.6); this.flinch = Math.max(0, this.flinch - dt * 3);
    this.tgt.fill(0); this.offT.fill(0);
    this[this.mode === 'free' || this.mode === 'carry' || this.mode === 'phone' || this.mode === 'talk' || this.mode === 'handsup' ? 'locomotion' : 'gesture'](dt);
    const k = snap ? 1 : 1 - Math.exp(-(this.mode === 'free' ? 22 : 12) * dt);
    for (let i = 0; i < N * 3; i++) this.cur[i] += (this.tgt[i] - this.cur[i]) * k;
    for (let i = 0; i < 5; i++) this.off[i] += (this.offT[i] - this.off[i]) * k;
    this.pose(this.off[1]);
  }

  private locomotion(dt: number) {
    const [L1, L2] = this.rig.leg, v = this.spd, m = clamp01(v / 1.1), run = smooth(2.5, 4.8, v), sprint = smooth(5.2, 7, v), t = this.t;
    const A = lerp(clamp(0.16 + 0.17 * v, 0, 0.47), 0.82 + 0.14 * sprint, run) * m;
    const cyc = 4 * (L1 + L2) * Math.sin(Math.max(A, 0.12)) * lerp(1.06, 1.42, run);
    this.phase = (this.phase + (TAU * v * dt) / cyc) % TAU;
    const p = this.phase, idle = 1 - m, br = Math.sin(t * 1.9) * 0.5 + 0.5;
    const st = Math.floor((p + 0.3) / Math.PI); if (st !== this.lastStep) { this.lastStep = st; if (v > 0.6) this.steps++; }
    const C = this.cr * (1 - 0.6 * run); let reach = 0;
    for (const s of [1, -1]) {
      const a = s > 0 ? p : p + Math.PI, [lg, sn, ft] = s > 0 ? [B.legL, B.shinL, B.footL] : [B.legR, B.shinR, B.footR];
      const sw = Math.max(0, Math.cos(a + 0.42)), K = lerp(1.0, 1.85, run) * m;
      const thigh = -A * Math.sin(a) * (1 - 0.12 * C) - 0.1 * run * m - 0.06 * m * sw - 0.62 * C, knee = 0.03 + K * Math.pow(sw, 1.35) * (1 - 0.3 * C) + 0.16 * m * Math.max(0, Math.sin(a - 0.5)) * (1 - 0.3 * run) + run * 0.18 + 1.02 * C;
      const back = Math.exp(-Math.pow((((a + Math.PI / 2 + 0.25) % TAU + TAU + Math.PI) % TAU - Math.PI) / 0.62, 2)), toe = back * lerp(0.5, 0.85, run) * m, strike = Math.max(0, Math.sin(a)) * sw * 0.35 * m;
      this.s(lg, thigh, 0.05 * s, s * (0.035 + 0.02 * idle + 0.07 * C)); this.s(sn, knee); this.s(ft, clamp(-(thigh + knee), -0.45, 0.45) * lerp(1, 0.35, sw) + toe - strike);
      reach = Math.max(reach, L1 * Math.cos(thigh) + L2 * Math.cos(thigh + knee) + Math.sin(clamp(toe, 0, 0.9)) * 0.1);
    }
    const sn = Math.sin(p), hop = run * m * Math.max(0, Math.cos(2 * p + 0.7)) * 0.055;
    this.offT[1] = reach - (L1 + L2) + hop; this.offT[0] = Math.sin(p + 0.3) * -0.018 * m * (1 - run);
    this.s(B.hips, 0.03 * m + 0.05 * run, -0.1 * sn * m, 0.035 * Math.cos(p) * m); this.s(B.spine, 0.04 * m + 0.1 * run + 0.06 * sprint, 0.06 * sn * m, -0.03 * Math.cos(p) * m + this.lean); this.s(B.chest, -0.015 * br * idle + 0.03 * run, 0.13 * sn * m * lerp(0.8, 1.4, run), 0);
    this.s(B.neck, -0.03 * run + this.headPitch * 0.4, this.headYaw * 0.4); this.s(B.head, -0.08 * run + this.headPitch * 0.6 + Math.sin(t * 0.7) * 0.02 * idle, this.headYaw * 0.6 - 0.08 * sn * m + Math.sin(t * 0.43) * 0.1 * idle);
    for (const s of [1, -1]) {
      const [ar, fr, hd] = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR], w = Math.sin(p) * s, X = lerp(0.42, 0.78, run) * m;
      this.s(ar, X * w + 0.04 * idle - 0.02 * m, -0.12 * s * run, s * (0.07 + 0.03 * idle + 0.05 * run)); this.s(fr, -(0.16 + 0.12 * idle * br * 0.4 + lerp(0.22 * m, 1.42, run) + Math.max(0, -w) * 0.3 * m), 0, -0.1 * s * run); this.s(hd, 0, 0.15 * s, 0);
    }
    if (C > 0.01) { // крадётся: корпус вперёд, взгляд вперёд, руки полусогнуты
      this.tgt[B.spine * 3] += 0.34 * C; this.tgt[B.chest * 3] += 0.1 * C; this.tgt[B.neck * 3] -= 0.16 * C; this.tgt[B.head * 3] -= 0.22 * C;
      for (const s of [1, -1]) { this.tgt[(s > 0 ? B.armL : B.armR) * 3] -= 0.34 * C; this.tgt[(s > 0 ? B.armL : B.armR) * 3 + 2] += s * 0.1 * C; this.tgt[(s > 0 ? B.foreL : B.foreR) * 3] -= 0.62 * C; }
    }
    if (this.torch) { this.s(B.armR, -0.72 - 0.1 * C + Math.sin(p * 2) * 0.03 * m, 0.1, -0.1); this.s(B.foreR, -0.78 + 0.1 * C, 0.12, 0); this.s(B.handR, 0, 0, 0); }
    if (this.air > 0.12) { const k = clamp01((this.air - 0.12) * 5); this.s(B.legL, -0.75 * k); this.s(B.shinL, 0.95 * k); this.s(B.legR, 0.1 * k); this.s(B.shinR, 0.65 * k); this.s(B.footL, 0.35 * k); this.s(B.footR, 0.45 * k); this.s(B.armL, -0.5 * k, 0, 0.75 * k); this.s(B.armR, 0.25 * k, 0, -0.75 * k); this.offT[1] = 0; }
    if (this.mode === 'carry') { for (const s of [1, -1]) { this.s(s > 0 ? B.armL : B.armR, -0.62, 0, s * 0.12); this.s(s > 0 ? B.foreL : B.foreR, -0.92, -0.12 * s, 0); } this.tgt[B.spine * 3] -= 0.1; }
    if (this.mode === 'phone') { this.s(B.armR, -0.5, 0.25, 0.1); this.s(B.foreR, -1.55, 0.35, 0); this.s(B.neck, 0.22, -0.08); this.s(B.head, 0.2, -0.08); }
    if (this.mode === 'talk') { const g = Math.sin(t * 2.7) * 0.5 + 0.5, g2 = Math.sin(t * 1.9 + 1) * 0.5 + 0.5; this.s(B.armR, -0.25 - 0.4 * g, 0, -0.14); this.s(B.foreR, -0.9 - 0.5 * g, 0.5, 0); this.s(B.armL, -0.1 - 0.2 * g2, 0, 0.12); this.s(B.foreL, -0.5 - 0.6 * g2, -0.4, 0); this.tgt[B.head * 3] += Math.sin(t * 2.7) * 0.06; }
    if (this.mode === 'handsup') for (const s of [1, -1]) { this.s(s > 0 ? B.armL : B.armR, -0.2, 0, s * 2.35); this.s(s > 0 ? B.foreL : B.foreR, -0.35, 0, s * 0.75); }
    if (this.punch > 0) { const k = Math.sin(clamp01((1 - this.punch) * 1.5) * Math.PI); this.s(B.armR, lerp(-0.5, -1.55, k), 0.12, -0.12); this.s(B.foreR, lerp(-1.9, -0.12, k)); this.s(B.armL, -0.7, 0, 0.18); this.s(B.foreL, -1.9); this.tgt[B.chest * 3 + 1] = lerp(-0.25, 0.55, k); this.tgt[B.hips * 3 + 1] = 0.2 * k; }
    if (this.flinch > 0) { this.tgt[B.spine * 3] -= 0.35 * this.flinch; this.tgt[B.head * 3] -= 0.4 * this.flinch; }
  }

  private gesture(dt: number) {
    const t = this.t, both = (f: (s: 1 | -1, ar: number, fr: number, lg: number, sn: number, ft: number, hd: number) => void) => { f(1, B.armL, B.foreL, B.legL, B.shinL, B.footL, B.handL); f(-1, B.armR, B.foreR, B.legR, B.shinR, B.footR, B.handR); };
    void dt;
    switch (this.mode) {
      case 'moto': { const u = this.tuck; both((s, a, f, l, k, o) => { this.s(a, lerp(-0.92, -1.5, u), 0, s * lerp(0.2, 0.24, u)); this.s(f, lerp(-0.42, -0.16, u), 0, 0); this.s(l, lerp(-1.32, -1.5, u), 0, s * lerp(0.16, 0.2, u)); this.s(k, lerp(1.28, 1.95, u)); this.s(o, lerp(0.04, -0.4, u)); }); this.s(B.hips, 0.36 * u); this.s(B.spine, lerp(0.12, 0.3, u), 0, this.lean); this.s(B.chest, 0.12 * u); this.s(B.neck, -0.3 * u); this.s(B.head, lerp(-0.12, -0.28, u), 0, -this.lean * 0.6); break; }
      case 'seat': { // чем ниже сидит, тем прямее вперёд ноги
        const [L1, L2] = this.rig.leg, h = this.seatH - 0.09, up = lerp(0.3, 0.02, smooth(0.16, 0.42, h)), dn = Math.asin(clamp((L1 * Math.sin(up) + h) / L2, 0.05, 0.96));
        both((s, a, f, l, k, o) => { this.s(a, -0.92, 0, s * 0.02); this.s(f, -0.62, -0.12 * s, 0); this.s(l, 0.3 - Math.PI / 2 - up, 0, s * 0.09); this.s(k, up + dn); this.s(o, Math.PI / 2 - dn - 0.45); }); this.s(B.hips, -0.3); this.s(B.spine, 0.02, 0, this.lean); this.s(B.neck, 0.14, this.headYaw * 0.4); this.s(B.head, 0.12, this.headYaw * 0.6); break; }
      case 'ride': { // пассажир: руки на коленях, смотрит по сторонам
        const [L1, L2] = this.rig.leg, h = this.seatH - 0.09, up = lerp(0.3, 0.02, smooth(0.16, 0.42, h)), dn = Math.asin(clamp((L1 * Math.sin(up) + h) / L2, 0.05, 0.96)), w = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.83) * 0.22;
        both((s, a, f, l, k, o) => { this.s(a, -0.42, 0, s * 0.1); this.s(f, -0.86, -0.34 * s, 0); this.s(l, 0.3 - Math.PI / 2 - up, 0, s * 0.07); this.s(k, up + dn); this.s(o, Math.PI / 2 - dn - 0.45); }); this.s(B.hips, -0.3); this.s(B.spine, 0, 0, this.lean); this.s(B.neck, 0.13, w * 0.4 + this.headYaw * 0.4); this.s(B.head, 0.11, w * 0.6 + this.headYaw * 0.6); break; }
      case 'bench': both((s, a, f, l, k) => { this.s(a, -0.35, 0, s * 0.1); this.s(f, -0.75, 0, 0); this.s(l, -1.5, 0, s * 0.08); this.s(k, 1.45); }); this.s(B.head, Math.sin(t * 0.6) * 0.08, Math.sin(t * 0.37) * 0.4); this.offT[1] = 0.035 - this.rig.leg[0]; break;
      case 'sit': both((s, a, f, l, k, o) => { this.s(a, 0.62, 0, s * 0.3); this.s(f, -0.12); this.s(l, -1.9 - (s > 0 ? 0.35 : 0), 0, s * 0.16); this.s(k, 0.82 + (s > 0 ? 0.62 : 0)); this.s(o, 0.1); }); this.s(B.spine, -0.16); this.s(B.head, 0.14 + Math.sin(t * 0.5) * 0.06, Math.sin(t * 0.33) * 0.45); this.offT[1] = 0.105 - this.rig.local[0][1]; break;
      case 'lie': both((s, a, f, l, k) => { this.s(a, 0.1, 0, s * 0.22); this.s(f, -1.15, -0.75 * s, 0); this.s(l, -0.72 - (s > 0 ? 0.62 : 0), 0, s * 0.05); this.s(k, s > 0 ? 1.18 : 0.04); }); this.s(B.hips, -0.86); this.s(B.neck, 0.2); this.s(B.head, 0.12, Math.sin(t * 0.21) * 0.3); this.offT[1] = 0.11 - this.rig.local[0][1]; break;
      // спит на спине под одеялом: одна рука на животе, вторая вдоль тела
      case 'sleep': { const b = Math.sin(t * 1.25) * 0.5 + 0.5; both((s, a, f, l, k) => { this.s(a, s > 0 ? -0.18 : 0.02, 0, s * 0.2); this.s(f, s > 0 ? -1.05 : -0.12, s > 0 ? -0.7 : 0, 0); this.s(l, 0.02, 0, s * 0.07); this.s(k, 0.05); }); this.s(B.chest, -0.035 * b); this.s(B.neck, 0.12, 0.16); this.s(B.head, 0.1 + 0.02 * b, 0.3); break; }
      // присел перед дверью или сейфом: обе руки у замка
      case 'crack': { const w = Math.sin(t * 5.2) * 0.5, [L1, L2] = this.rig.leg; this.s(B.legL, -1.62, 0, 0.16); this.s(B.shinL, 1.86); this.s(B.footL, -0.2); this.s(B.legR, -0.1, 0, -0.1); this.s(B.shinR, 1.62); this.s(B.footR, 0.75); this.offT[1] = L2 * Math.cos(0.24) + L1 * Math.cos(1.62) - (L1 + L2) + 0.02; this.s(B.spine, 0.2); this.s(B.neck, 0.1); this.s(B.head, 0.1, 0.05 * w); this.s(B.armL, -1.05, 0, 0.08); this.s(B.foreL, -0.72, -0.32, 0.1 * w); this.s(B.armR, -1.12, 0, -0.08); this.s(B.foreR, -0.66 - 0.08 * w, 0.32 + 0.1 * w, 0); break; }
      case 'fish': both((s, _a, _f, l, k, o) => { this.s(l, -0.1 * s, 0, s * 0.1); this.s(k, 0.14); this.s(o, -0.05); }); this.s(B.armR, -0.75 + Math.sin(t * 1.3) * 0.03, 0.1, -0.1); this.s(B.foreR, -0.8); this.s(B.armL, -0.55, 0, 0.12); this.s(B.foreL, -1.15, -0.4, 0); this.s(B.spine, 0.06); this.offT[1] = -0.012; break;
      case 'work': { const w = Math.sin(t * 6.5); both((s, a, f, l, k, o) => { this.s(a, -0.95 + w * 0.22 * s, 0, s * 0.1); this.s(f, -0.75 - w * 0.2 * s); this.s(l, -0.35 * (s > 0 ? 1 : 0.4), 0, s * 0.08); this.s(k, 0.4 * (s > 0 ? 1 : 0.7)); this.s(o, -0.1); }); this.s(B.spine, 0.42); this.s(B.chest, 0.12); this.offT[1] = -0.035; break; }
      case 'swim': { const c = t * 3.4; both((s, a, f, l, k) => { const u = c + (s > 0 ? 0 : Math.PI); this.s(a, -1.6 + Math.sin(u) * 1.5, 0, s * 0.35); this.s(f, -0.5 - 0.5 * Math.cos(u)); this.s(l, Math.sin(u * 2) * 0.35); this.s(k, 0.25 + 0.25 * Math.cos(u * 2)); }); this.s(B.head, -0.75); this.offT[3] = 1.25; this.offT[1] = -0.62; this.offT[2] = -0.4; break; }
      case 'down': both((s, a, f, l, k) => { this.s(a, -0.3 * s, 0, s * 1.15); this.s(f, -0.5); this.s(l, s > 0 ? -0.35 : 0.05, 0, s * 0.2); this.s(k, s > 0 ? 0.7 : 0.15); }); this.s(B.head, 0.1, 0.5); this.offT[3] = -1.5; this.offT[1] = -0.84; this.offT[2] = 0.2; break;
      case 'wave': both((s, a, f, l) => { this.s(a, 0.04, 0, s * 0.1); this.s(f, -0.2); this.s(l, 0, 0, s * 0.05); }); this.s(B.armR, -0.3, 0, -2.45); this.s(B.foreR, -0.2, 0, -0.35 + Math.sin(t * 9) * 0.4); this.s(B.head, -0.05, 0, 0.05); break;
      case 'cheer': { const j = Math.abs(Math.sin(t * 5)); both((s, a, f, l, k) => { this.s(a, -0.4, 0, s * (2.2 + 0.25 * Math.sin(t * 10))); this.s(f, -0.3, 0, s * 0.3); this.s(l, -0.18 * (1 - j)); this.s(k, 0.36 * (1 - j)); }); this.offT[1] = j * 0.12 - 0.03; break; }
      case 'dance': { const b = t * 5.2, w = Math.sin(b), w2 = Math.sin(b * 2); both((s, a, f, l, k) => { this.s(a, -0.9 + 0.35 * w * s, 0, s * (0.35 + 0.15 * w2)); this.s(f, -1.35 + 0.3 * w * s); this.s(l, -0.18 - 0.16 * w * s, 0.1 * s, s * 0.12); this.s(k, 0.34 + 0.24 * w * s); }); this.s(B.hips, 0, 0.22 * w, 0.1 * w); this.s(B.spine, 0.05, -0.12 * w, -0.08 * w); this.s(B.head, 0.12 * w2, 0.2 * w); this.offT[1] = -0.03 + 0.02 * w2; this.offT[0] = 0.04 * w; break; }
      default: break;
    }
  }

  private pose(dy: number) {
    const o = this.off, LOCAL = this.rig.local;
    for (let i = 0; i < N; i++) {
      const b = this.bones[i], j = i * 3;
      E.set(this.cur[j] + (i === 0 ? o[3] : 0), this.cur[j + 1], this.cur[j + 2] + (i === 0 ? o[4] : 0));
      b.matrix.makeRotationFromEuler(E);
      b.matrix.setPosition(LOCAL[i][0] + (i === 0 ? o[0] : 0), LOCAL[i][1] + (i === 0 ? dy : 0), LOCAL[i][2] + (i === 0 ? o[2] : 0));
      b.matrixWorldNeedsUpdate = true;
    }
  }
  attach(bone: number, obj: THREE.Object3D) { this.bones[bone].add(obj); }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); }
}
