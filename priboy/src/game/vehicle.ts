// Машина в мире: физика + внешний вид + состояние (топливо, износ, свет).
import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import { SPEC, type CarSpec, type Livery } from '../entities/carspec';
import { CarVisual, randomPlate, type CarStyle } from '../entities/carvisual';
import { makeGlowMaterial } from '../world/materials';
import { CarBody, perf } from './carbody';

export type Role = 'player' | 'traffic' | 'police' | 'parked' | 'remote' | 'race' | 'job';
let uid = 1;
let beamGeo: THREE.BufferGeometry | null = null, beamMat: THREE.ShaderMaterial | null = null, sprMat: THREE.ShaderMaterial | null = null;
/** Два луча фар на дороге перед машиной. */
function beams() {
  if (beamGeo) return beamGeo;
  const p: number[] = [], c: number[] = [], q: number[] = [], ix: number[] = [];
  for (const sx of [-0.55, 0.55]) { const N = 6, b = p.length / 3; for (let i = 0; i <= N; i++) for (const u of [-1, 0, 1]) { const t = i / N; p.push(sx + u * (0.5 + t * 3.4), 0.1 + t * 0.1, t * 17); c.push(1.0, 0.92, 0.72); q.push(u, t); } for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); beamGeo.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); beamGeo.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); beamGeo.setIndex(ix); beamGeo.computeBoundingSphere();
  beamMat = makeGlowMaterial('beam'); beamMat.polygonOffset = true; beamMat.polygonOffsetFactor = -3; beamMat.polygonOffsetUnits = -6;
  return beamGeo;
}
/** Ореолы фар и стоп-сигналов. */
function halos(spec: CarSpec): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [], q: number[] = [], s: number[] = [], ix: number[] = [], L = spec.L / 2, x = spec.cls === 'moto' ? 0 : spec.W * 0.36, y = spec.cls === 'moto' ? 0.9 : spec.gc + 0.5 + (spec.H > 2 ? 0.25 : 0);
  const add = (px: number, py: number, pz: number, r: number, k: [number, number, number]) => { const b = p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(px, py, pz); c.push(...k); q.push(u, v); s.push(r); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const e of x ? [-1, 1] : [1]) { add(e * x, y, L + 0.05, 0.85, [1, 0.93, 0.76]); add(e * x, y + 0.1, -L - 0.05, 0.5, [0.75, 0.05, 0.03]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
const haloCache = new Map<string, THREE.BufferGeometry>();

export class Vehicle {
  id = uid++;
  body: CarBody; vis: CarVisual; spec: CarSpec; role: Role;
  group = new THREE.Group();
  fuel = 1; hp = 100; dirt = 0;
  /** Доля урона, которую получает машина: у рабочих меньше. */
  armor = 1; hidden = false;
  lights = false; siren = false; blink = 0; horn = 0;
  /** Кто за рулём: 0 — никого. */
  driver = 0; locked = false; owned = -1;
  /** Максималка с учётом тюнинга, км/ч. */
  get topKmh() { return perf(this.spec, this.body.mAcc, this.body.mTop).top; }
  private beam: THREE.Mesh; private halo: THREE.Mesh;
  constructor(id: string, style: Partial<CarStyle>, role: Role, livery: Livery = 'none') {
    this.spec = SPEC[id]; this.role = role; this.body = new CarBody(this.spec);
    this.vis = new CarVisual(this.spec, { paint: style.paint ?? this.spec.color, plate: style.plate ?? randomPlate(), ...style, look: { livery, ...style.look } });
    this.group.rotation.order = 'YXZ'; this.group.add(this.vis.mesh);
    beams(); this.beam = new THREE.Mesh(beamGeo!, beamMat!); this.beam.position.z = this.spec.L / 2; this.beam.renderOrder = 3; this.beam.visible = false; if (this.spec.cls === 'moto') this.beam.scale.x = 0.5;
    let h = haloCache.get(id); if (!h) { h = halos(this.spec); haloCache.set(id, h); } sprMat ??= makeGlowMaterial('sprite'); this.halo = new THREE.Mesh(h, sprMat); this.halo.renderOrder = 6; this.halo.visible = false;
    this.group.add(this.beam, this.halo);
  }
  get x() { return this.body.x; } get z() { return this.body.z; } get y() { return this.body.y; }
  get kmh() { return Math.abs(this.body.vf) * 3.6; }
  /** Точка у водительской двери. */
  door(side = 1): { x: number; z: number } { const s = Math.sin(this.body.yaw), c = Math.cos(this.body.yaw), d = this.spec.W / 2 + 0.55, f = this.spec.L * (this.spec.cls === 'bus' || this.spec.cls === 'truck' ? 0.38 : 0.02); return { x: this.body.x + c * d * side + s * f, z: this.body.z - s * d * side + c * f }; }

  sync(dt: number, camD: number, night: number, brake: boolean) {
    const b = this.body, g = this.group, u = this.vis.u;
    g.position.set(b.x, b.y, b.z); g.rotation.set(b.bodyPitch, b.yaw, b.bodyRoll);
    this.vis.lod(camD > 42);
    const on = this.lights || (this.driver !== 0 && night > 0.35);
    u.uLights.value.set(on ? 1 : 0, brake ? 1 : 0, this.blink, this.siren ? 1 : 0);
    u.uWheel.value.set(b.steer, b.spin, clamp(b.land * 0.02, 0, 0.08), this.dirt);
    b.land = damp(b.land, 0, 9, dt);
    this.beam.visible = on && night > 0.2 && camD < 90; this.halo.visible = on && night > 0.12 && camD < 260;
    this.vis.mesh.castShadow = camD < 90;
  }
  /** Урон от удара; возвращает потерянную прочность. */
  damage(v: number): number { if (v < 4.5) return 0; const d = Math.min(38, (v - 4) * (this.spec.mass > 5 ? 0.9 : 1.7) * this.armor); this.hp = Math.max(0, this.hp - d); this.refreshPower(); return d; }
  refreshPower() { this.body.power = this.hp <= 0 || this.fuel <= 0 ? 0 : this.hp < 30 ? 0.6 : 1; }
  dispose() { this.vis.dispose(); this.group.removeFromParent(); }
}
