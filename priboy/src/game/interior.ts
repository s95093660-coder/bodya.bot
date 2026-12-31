// Дом ночью изнутри: своя сцена, камера сверху-сбоку и своя обработка кадра. Город в это время не рисуется.
import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/math';
import { people } from '../entities/human';
import { Human } from '../entities/rig';
import type { Look } from '../../shared/wardrobe';
import { type House, HOUSE_CHAR, HU } from '../world/house';
import { GFX, makeCharMaterial, U } from '../world/materials';
import type { Stage } from './gfx';
import type { Own, Post } from './post';

const PITCH = (54 * Math.PI) / 180;
/** Откуда смотрит камера: юго-восток, сверху. Стены в мастерской срезаны под этот угол. */
export const CAM_YAW = (-135 * Math.PI) / 180;
const TO = new THREE.Vector3(Math.SQRT1_2 * Math.cos(PITCH), Math.sin(PITCH), Math.SQRT1_2 * Math.cos(PITCH));
const OWN: Own = { grade: { exp: 1.42, sat: 1.12, con: 1.05, vig: 0.34, bloom: 0.085, lift: [-0.003, 0.001, 0.008], gain: [0.995, 1, 1.02] }, ao: 0.85, gloss: 1 };
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Прибавляет свет, не трогая прозрачность: в ней лежит блеск пола. */
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
const FLAT = 'varying vec2 vP;varying vec3 vW;void main(){vP=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';

/** Человек в доме: своя копия материала, потому что свет вокруг у каждого свой. */
export class Actor {
  readonly h: Human; readonly amb = [0, 1, 2, 3].map(() => new THREE.Vector3()); x = 0; y = 0; z = 0; yaw = 0; /** насколько он виден: 0 — в тени */ lit = 0;
  private I: Interior; private mat: THREE.Material;
  constructor(I: Interior, look: Look, q = 2) { this.I = I; this.h = new Human(look, q); this.mat = this.h.mesh.material = makeCharMaterial(people, !!people.normal.value, { code: I.code, uniforms: { ...HU, uAmb: { value: this.amb } } }); I.scene.add(this.h.root); }
  place(x: number, z: number, yaw: number, y = 0) { this.x = x; this.z = z; this.yaw = yaw; this.y = y; this.sync(); }
  sync() { const r = this.h.root; r.position.set(this.x, this.y, this.z); r.rotation.y = this.yaw; this.lit = this.I.house.light(this.x, this.z, this.amb); }
  dispose() { this.h.root.removeFromParent(); this.h.dispose(); this.mat.dispose(); }
}

/** Луч фонарика в пыльном воздухе. */
export class Beam {
  readonly mesh: THREE.Mesh; private u = { uK: { value: 0 }, uL: { value: 4.5 }, uR: { value: 0.5 } }; private static geo: THREE.BufferGeometry | null = null;
  constructor(I: Interior, color: { value: THREE.Color }) {
    const n = 28; if (!Beam.geo) { const p: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; p.push(Math.cos(a), Math.sin(a), 0, Math.cos(a), Math.sin(a), 1); if (i < n) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } Beam.geo = new THREE.BufferGeometry(); Beam.geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); Beam.geo.setIndex(ix); }
    this.mesh = new THREE.Mesh(Beam.geo, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { ...this.u, uTime: U.uTime, uC: color }, vertexShader: 'uniform float uL,uR;varying float vT;varying vec3 vN,vW;void main(){ vT=position.z; float r=.03+uR*vT; vec3 q=vec3(position.xy*r,vT*uL); vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(position.xy,-uR/uL)); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying float vT;varying vec3 vN,vW;uniform vec3 uC;uniform float uK,uTime;void main(){ float f=abs(dot(normalize(vN),normalize(vW-cameraPosition))); float d=.85+.15*sin(vW.x*5.+uTime*.7)*sin(vW.z*4.3-uTime*.5); gl_FragColor=vec4(uC*uK*pow(f,1.7)*pow(1.-vT,1.6)*.075*d*smoothstep(0.,.03,vT),1.);${END}}` })); this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; this.mesh.visible = false; I.scene.add(this.mesh);
  }
  set(x: number, y: number, z: number, dx: number, dy: number, dz: number, k: number, len: number, half: number) { const L = Math.max(0.6, len), n = Math.hypot(dx, dy, dz); this.mesh.visible = k > 0.02; this.mesh.position.set(x, y, z); this.mesh.lookAt(x + dx / n, y + dy / n, z + dz / n); this.u.uK.value = k; this.u.uL.value = L; this.u.uR.value = L * Math.tan(half * 0.62); }
}

/** Светящийся веер на полу: обзор камеры или охранника. Края упираются в стены. */
export class Fan {
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; readonly k = { value: 0 }; readonly color = { value: new THREE.Color(1, 0.16, 0.12) }; private n: number;
  constructor(I: Interior, n = 26) {
    this.n = n; const g = new THREE.BufferGeometry(), p = new Float32Array((n + 2) * 3), q = new Float32Array((n + 2) * 2), ix: number[] = []; for (let i = 0; i <= n; i++) { q[(i + 1) * 2] = 1; q[(i + 1) * 2 + 1] = (i / n) * 2 - 1; if (i < n) ix.push(0, i + 2, i + 1); }
    this.pos = new THREE.BufferAttribute(p, 3); g.setAttribute('position', this.pos); g.setAttribute('aQ', new THREE.BufferAttribute(q, 2)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uK: this.k, uC: this.color, uTime: U.uTime, uO: { value: new THREE.Vector3() }, uR: { value: 5 } }, vertexShader: 'attribute vec2 aQ;varying vec2 vQ;varying vec3 vW;void main(){vQ=aQ;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vQ;varying vec3 vW;uniform vec3 uC,uO;uniform float uK,uTime,uR;void main(){ float d=length(vW.xz-uO.xz), a=vQ.x>.001?vQ.y/vQ.x:0.; float e=smoothstep(1.,.86,abs(a)), l=smoothstep(.055,.0,abs(abs(a)-.965)); float w=.55+.45*smoothstep(.75,1.,fract(d*.55-uTime*.8)); gl_FragColor=vec4(uC*uK*(e*(.030+.030*w)+l*.10)*smoothstep(uR,uR*.55,d),1.);${END}}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; I.scene.add(this.mesh);
  }
  set(x: number, z: number, yaw: number, half: number, R: number, ray: (x: number, z: number, dx: number, dz: number, R: number) => number) {
    const p = this.pos.array as Float32Array; p[0] = x; p[1] = 0.03; p[2] = z; for (let i = 0; i <= this.n; i++) { const a = yaw + ((i / this.n) * 2 - 1) * half, dx = Math.sin(a), dz = Math.cos(a), r = ray(x, z, dx, dz, R); p[(i + 1) * 3] = x + dx * r; p[(i + 1) * 3 + 1] = 0.03; p[(i + 1) * 3 + 2] = z + dz * r; } this.pos.needsUpdate = true; const u = (this.mesh.material as THREE.ShaderMaterial).uniforms; u.uO.value.set(x, 0, z); u.uR.value = R;
  }
}

/** Охранный луч: три красные нити от стены до стены и след на полу. */
export class Laser {
  readonly mesh: THREE.Mesh; readonly k = { value: 1 };
  constructor(I: Interior, x0: number, z0: number, x1: number, z1: number) {
    const p: number[] = [], q: number[] = [], ix: number[] = [], side = new THREE.Vector3(x1 - x0, 0, z1 - z0).cross(TO).normalize(), L = Math.hypot(x1 - x0, z1 - z0);
    const strip = (y: number, w: number, n: THREE.Vector3, kind: number) => { const b = p.length / 3; for (const [x, z, t] of [[x0, z0, 0], [x1, z1, L]]) for (const s of [-1, 1]) { p.push(x + n.x * s * w, y + n.y * s * w, z + n.z * s * w); q.push(s, t, kind); } ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
    for (const y of [0.32, 0.72, 1.12]) strip(y, 0.05, side, 0); const nx = -(z1 - z0) / L, nz = (x1 - x0) / L; strip(0.025, 0.42, new THREE.Vector3(nx, 0, nz), 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uK: this.k, uTime: U.uTime }, vertexShader: 'attribute vec3 aQ;varying vec3 vQ;void main(){vQ=aQ;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vQ;uniform float uK,uTime;void main(){ float d=abs(vQ.x); vec3 c=vQ.z<.5?vec3(1.,.07,.05)*exp(-d*d*26.)*5.+vec3(1.,.75,.6)*exp(-d*d*190.)*3.+vec3(1.,.04,.02)*pow(1.-d,3.)*.35:vec3(1.,.05,.03)*pow(1.-d,2.4)*.10; gl_FragColor=vec4(c*uK*(.9+.1*sin(uTime*31.+vQ.y*4.)),1.);${END}}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; I.scene.add(this.mesh);
  }
}

export class Interior implements Stage {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(28, 1, 1.5, 70); readonly house: House; readonly code: string;
  /** За кем следит камера и насколько смотрит вперёд. */
  readonly look = new THREE.Vector3(); private at = new THREE.Vector3(); private shake = 0; zoom = 1; private zoomK = 1; private flash = 0;
  private rings: { m: THREE.Mesh; t: number; r: number; u: Record<string, THREE.IUniform> }[] = []; private exit!: THREE.Mesh; exitK = { value: 0.5 };
  private mine!: Beam; private his: Beam | null = null; private dust!: THREE.Points; private t = 0; private base = new THREE.Color(0.3, 0.44, 0.74);
  constructor(house: House, day = false) {
    if (day) this.base.setRGB(3.1, 2.55, 1.85); HU.uDay.value.setRGB(day ? 0.2 : 0, day ? 0.205 : 0, day ? 0.215 : 0); HU.uSmall.value = day ? 0.45 : 1; HU.uHaze.value.setRGB(day ? 0.16 : 0.0075, day ? 0.215 : 0.0125, day ? 0.23 : 0.03);
    this.house = house; this.code = (house.spot.castShadow ? '#define TSH\n' : '') + HOUSE_CHAR; this.scene.background = HU.uHaze.value; this.scene.add(house.group, new THREE.HemisphereLight('#ffffff', '#ffffff', 0.0001)); this.effects(); this.lamps(0);
  }
  /** Верхний свет: 0 — темно, 1 — хозяин щёлкнул выключателем. */
  lamps(k: number) { HU.uLamp.value = k; }
  private effects() {
    const quad = new THREE.PlaneGeometry(2, 2); quad.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) { const u = { uK: { value: 0 }, uC: { value: new THREE.Color() } }, m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...ADD, uniforms: u, vertexShader: FLAT, fragmentShader: `varying vec2 vP;uniform float uK;uniform vec3 uC;void main(){ float r=length(vP); float a=smoothstep(.70,.97,r)*smoothstep(1.,.975,r)+.10*smoothstep(.2,.95,r)*step(r,1.); gl_FragColor=vec4(uC*a*uK,1.);${END}}` })); m.position.y = 0.035; m.visible = false; m.renderOrder = 4; this.scene.add(m); this.rings.push({ m, t: 9, r: 1, u }); }
    const d = this.house.plan.nodes.door; this.exit = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...ADD, uniforms: { uK: this.exitK, uTime: U.uTime }, vertexShader: FLAT, fragmentShader: `varying vec2 vP;uniform float uK,uTime;void main(){ float r=length(vP); float g=exp(-r*r*5.)*.55; float y=vP.y+.12, x=abs(vP.x); float ar=0.; for(int i=0;i<2;i++){ float o=float(i)*.36+fract(uTime*.55)*.36-.30; float e=abs(y-o+x*.75); ar+=smoothstep(.075,.03,e)*step(x,.30)*smoothstep(-.5,-.2,y)*smoothstep(.62,.25,y); } gl_FragColor=vec4(vec3(.10,.85,.62)*(g*.5+ar*.75)*uK,1.);${END}}` })); this.exit.position.set(d[0], 0.03, d[2] + 0.12); this.exit.scale.setScalar(0.78); this.exit.renderOrder = 4; this.scene.add(this.exit);
    this.mine = new Beam(this, HU.uTorchC);
    // пылинки: видны только в луче фонарика и в лунном свете
    if (GFX.level > 0) {
      const N = GFX.level > 1 ? 260 : 130, s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = Math.random(); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); q.setAttribute('aS', new THREE.BufferAttribute(s, 4));
      this.dust = new THREE.Points(q, new THREE.ShaderMaterial({ ...ADD, uniforms: { ...HU, uTime: U.uTime, uPx: { value: 1 } }, vertexShader: 'attribute vec4 aS;uniform float uTime,uPx;uniform vec4 uHero,uTorch,uTorchD;uniform vec3 uTorchC;varying vec3 vC;void main(){ vec3 b=vec3(7.,2.3,7.),q=aS.xyz*b+vec3(sin(uTime*.21+aS.w*40.),sin(uTime*.33+aS.w*70.)*.4,cos(uTime*.17+aS.w*55.))*.35; q=mod(q-uHero.xyz+b*.5,b)-b*.5+uHero.xyz; q.y=mod(aS.y*2.3+uTime*.03*(aS.w-.5),2.3)+.05; vec3 L=q-uTorch.xyz; float d=length(L), c=dot(L/max(d,.01),uTorchD.xyz), k=uTorch.w*smoothstep(uTorchD.w,mix(uTorchD.w,1.,.5),c)/(1.+.35*d*d); vC=uTorchC*k*(.5+.5*sin(uTime*1.7+aS.w*90.)); vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*(.7+1.3*aS.w); }', fragmentShader: `varying vec3 vC;void main(){ vec2 p=gl_PointCoord*2.-1.; float a=max(1.-dot(p,p),0.); gl_FragColor=vec4(vC*a*a*.95,1.);${END}}` })); this.dust.frustumCulled = false; this.dust.renderOrder = 7; this.scene.add(this.dust);
    }
  }
  /** Круг шума на полу. k — громкость 0…1. */
  ring(x: number, z: number, k: number, color = '#cfe6ff') { const r = this.rings.reduce((a, b) => (b.t > a.t ? b : a)); r.t = 0; r.r = 0.6 + k * 4.2; r.m.position.x = x; r.m.position.z = z; (r.u.uC.value as THREE.Color).set(color); r.u.uK.value = 0; r.m.visible = true; r.m.userData.k = 0.25 + k * 0.7; }
  jolt(k: number) { this.shake = Math.max(this.shake, k); }
  /** Синие и красные сполохи в окнах. */
  sirens(k: number) { this.flash = k; }
  /** Луч из руки героя: откуда, куда, видимая длина. */
  beam(x: number, y: number, z: number, yaw: number, down: number, k: number, len: number, half = 0.46) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw); this.house.torch(x, y, z, dx, -down, dz, half, k); this.mine.set(x, y, z, dx, -down, dz, k, len, half);
  }
  /** Фонарь охранника: без теней, зато тёплый. */
  guard(x: number, y: number, z: number, yaw: number, down: number, k: number, len: number, half = 0.5) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw), n = Math.hypot(1, down); HU.uGuard.value.set(x, y, z, k); HU.uGuardD.value.set(dx / n, -down / n, dz / n, Math.cos(half)); (this.his ??= new Beam(this, HU.uGuardC)).set(x, y, z, dx, -down, dz, k, len, half);
  }
  update(dt: number, x: number, z: number, vx: number, vz: number) {
    this.t += dt; this.look.set(x + vx * 0.55, 0.45, z + vz * 0.55); this.at.x = damp(this.at.x, this.look.x, 3.2, dt); this.at.y = this.look.y; this.at.z = damp(this.at.z, this.look.z, 3.2, dt); this.shake = Math.max(0, this.shake - dt * 1.8); this.zoomK = damp(this.zoomK, this.zoom, 2.5, dt); HU.uHero.value.set(x, 0.6, z, 1);
    const f = HU.uFlick; f.value = clamp(0.98 + 0.1 * Math.sin(this.t * 9.3) + 0.08 * Math.sin(this.t * 14.1 + 1) + 0.07 * Math.sin(this.t * 23.7), 0.7, 1.25);
    const a = this.t * 7.2, r = Math.max(0, Math.sin(a)) ** 3, b = Math.max(0, -Math.sin(a)) ** 3, c = HU.uMoonC.value, F = this.flash; c.setRGB(this.base.r * (1 - F * 0.4) + F * (r * 1.5 + b * 0.1), this.base.g * (1 - F * 0.4) + F * (r * 0.08 + b * 0.3), this.base.b * (1 - F * 0.4) + F * (r * 0.1 + b * 1.7)); this.house.shaft(1 + F * 0.8);
    for (const q of this.rings) if (q.m.visible) { q.t += dt; const k = q.t / 0.75; if (k >= 1) { q.m.visible = false; continue; } q.m.scale.setScalar(q.r * (1 - (1 - k) ** 3) + 0.05); q.u.uK.value = (1 - k) ** 1.6 * (q.m.userData.k as number); }
  }
  snap(x: number, z: number) { this.at.set(x, 0.45, z); this.look.copy(this.at); this.zoomK = this.zoom; }
  /** Место в мире → доля экрана, для значков над головами. */
  project(x: number, y: number, z: number, out: THREE.Vector3) { return out.set(x, y, z).project(this.cam); }
  render(r: THREE.WebGLRenderer, post: Post | null) {
    const C = this.cam, w = innerWidth, h = innerHeight, asp = w / h, p = this.house.plan, D = (asp > 1 ? lerp(19, 14.6, clamp((asp - 1.2) / 0.8, 0, 1)) : lerp(24, 20, clamp((asp - 0.45) / 0.5, 0, 1))) * this.zoomK;
    C.aspect = asp; C.fov = 28; const s = this.shake * this.shake * 0.22, up = asp > 1 ? 1.05 : 0.55, x = clamp(this.at.x, -p.W * 0.42, p.W * 0.42) + Math.sin(CAM_YAW) * up + Math.sin(this.t * 57) * s, z = clamp(this.at.z, -p.D * 0.42, p.D * 0.46) + Math.cos(CAM_YAW) * up + Math.cos(this.t * 49) * s; C.position.set(x + TO.x * D, this.at.y + TO.y * D, z + TO.z * D); C.lookAt(x, this.at.y, z); C.updateProjectionMatrix(); C.updateMatrixWorld();
    if (this.dust) (this.dust.material as THREE.ShaderMaterial).uniforms.uPx.value = r.getPixelRatio() * Math.max(1.4, h / 330);
    const S = { n: U.uNight.value, w: U.uWet.value, sc: U.uSunCol.value.clone(), g: U.uGlow.value.clone(), st: U.uStudio.value, f: U.uFogDen.value, e: r.toneMappingExposure }; U.uNight.value = 1; U.uWet.value = 0; U.uSunCol.value.setRGB(0, 0, 0); U.uGlow.value.setRGB(0, 0, 0); U.uStudio.value = 1; U.uFogDen.value = 0; r.toneMappingExposure = 1.7;
    const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = this.house.spot.castShadow; if (post) post.render(this.scene, C, null, OWN); else { r.setRenderTarget(null); r.render(this.scene, C); } r.shadowMap.autoUpdate = sh;
    U.uNight.value = S.n; U.uWet.value = S.w; U.uSunCol.value.copy(S.sc); U.uGlow.value.copy(S.g); U.uStudio.value = S.st; U.uFogDen.value = S.f; r.toneMappingExposure = S.e;
  }
  dispose() { this.house.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints) { const t = m.material as THREE.Material; if ((t as THREE.ShaderMaterial).isShaderMaterial) t.dispose(); } }); this.scene.clear(); HU.uTorch.value.w = HU.uGuard.value.w = 0; }
}

