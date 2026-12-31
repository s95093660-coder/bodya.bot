// Эффекты: частицы, следы шин, контактные тени, метки заданий, значки точек.
import * as THREE from 'three';
import { clamp01, TAU } from '../core/math';
import { sharedUniforms, U } from '../world/materials';
import { drawIcon, KIND_COLOR, type IconName } from '../ui/icons';

const MAXP = 420;
interface Pt { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; r0: number; r1: number; c: [number, number, number]; a: number; add: number; g: number }

export class Fx {
  root = new THREE.Group();
  private pts: Pt[] = [];
  private pg = new THREE.BufferGeometry(); private pp = new Float32Array(MAXP * 12); private pc = new Float32Array(MAXP * 16); private pq = new Float32Array(MAXP * 12);
  private pm: THREE.Mesh;
  // следы шин
  private sk = 520; private sp = new Float32Array(520 * 12); private sa = new Float32Array(520 * 4); private si = 0; private sg = new THREE.BufferGeometry(); private last = new Map<number, [number, number, number, number, number, number]>(); private sdirty = false;
  // контактные тени
  private blob: THREE.InstancedMesh; private bn = 0; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private v = new THREE.Vector3(); private sc = new THREE.Vector3();
  // подсветка днища: свет ложится на дорогу вокруг машины
  private neon: THREE.InstancedMesh; private nn = 0; private nc = new THREE.Color();
  density = 1;

  constructor() {
    const ix: number[] = []; for (let i = 0; i < MAXP; i++) { const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage)); this.pg.setAttribute('aCol', new THREE.BufferAttribute(this.pc, 4).setUsage(THREE.DynamicDrawUsage)); this.pg.setAttribute('aQ', new THREE.BufferAttribute(this.pq, 3).setUsage(THREE.DynamicDrawUsage)); this.pg.setIndex(ix); this.pg.setDrawRange(0, 0);
    this.pm = new THREE.Mesh(this.pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: sharedUniforms(),
      vertexShader: 'attribute vec4 aCol;attribute vec3 aQ;varying vec2 vQ;varying vec4 vC;void main(){vQ=aQ.xy;vC=aCol;vec4 mv=viewMatrix*vec4(position,1.);mv.xy+=aQ.xy*aQ.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec2 vQ;varying vec4 vC;uniform vec3 uHorizon,uSunCol;uniform float uNight;void main(){float d=length(vQ);float a=smoothstep(1.,.15,d)*abs(vC.a);vec3 l=uHorizon*.6+uSunCol*.2;l/=max(1.,max(l.r,max(l.g,l.b)));l=mix(vec3(dot(l,vec3(.33))),l,.45);if(vC.a<0.)l=vec3(1.);gl_FragColor=vec4(vC.rgb*l*a,vC.a<0.?0.:a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.pm.frustumCulled = false; this.pm.renderOrder = 8;
    const si: number[] = []; for (let i = 0; i < this.sk; i++) { const b = i * 4; si.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.sg.setAttribute('position', new THREE.BufferAttribute(this.sp, 3).setUsage(THREE.DynamicDrawUsage)); this.sg.setAttribute('aA', new THREE.BufferAttribute(this.sa, 1).setUsage(THREE.DynamicDrawUsage)); this.sg.setIndex(si);
    const sm = new THREE.Mesh(this.sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: 'attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vA;void main(){gl_FragColor=vec4(.012,.012,.014,vA);}' })); sm.frustumCulled = false; sm.renderOrder = 1;
    const bg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.blob = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uK: { value: 0.5 } }, vertexShader: 'varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ;uniform float uK;void main(){vec2 q=abs(vQ);float d=pow(pow(q.x,3.)+pow(q.y,3.),1./3.);gl_FragColor=vec4(0.,0.,0.,smoothstep(1.,.35,d)*uK);}' }), 90);
    this.blob.frustumCulled = false; this.blob.renderOrder = 1; this.blob.count = 0;
    const NM = 14; this.neon = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, blending: THREE.AdditiveBlending, uniforms: { uT: U.uTime },
      vertexShader: 'attribute vec2 aHalf;varying vec2 vP,vH;varying vec3 vC;void main(){vH=aHalf;vP=position.xz*(aHalf+1.5);vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(vec3(vP.x,0.,vP.y),1.);}',
      fragmentShader: 'varying vec2 vP,vH;varying vec3 vC;void main(){vec2 q=abs(vP)-vH*vec2(.86,.92);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float a=d<0.?.55+.45*smoothstep(-.5,0.,d):exp(-d*d*3.2)*.62+exp(-d*3.1)*.38;a*=smoothstep(1.5,.7,d);gl_FragColor=vec4(vC*a*1.15,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), NM);
    this.neon.geometry = bg.clone(); this.neon.geometry.setAttribute('aHalf', new THREE.InstancedBufferAttribute(new Float32Array(NM * 2), 2)); this.neon.setColorAt(0, this.nc); this.neon.frustumCulled = false; this.neon.renderOrder = 2; this.neon.count = 0;
    this.root.add(sm, this.blob, this.neon, this.pm); this.root.matrixAutoUpdate = false;
  }
  spawn(o: Partial<Pt> & { x: number; y: number; z: number }) {
    if (this.pts.length >= MAXP || (this.density < 1 && Math.random() > this.density)) return;
    this.pts.push({ vx: 0, vy: 0, vz: 0, t: 0, life: 1, r0: 0.2, r1: 0.6, c: [1, 1, 1], a: 0.5, add: 0, g: 0, ...o });
  }
  smoke(x: number, y: number, z: number, k: number, dark = false) { const r = Math.random; this.spawn({ x: x + (r() - 0.5) * 0.4, y, z: z + (r() - 0.5) * 0.4, vx: (r() - 0.5) * 0.9, vy: 0.5 + r() * 0.7, vz: (r() - 0.5) * 0.9, life: 0.8 + r() * 0.9, r0: 0.25, r1: 1.3 + r() * 1.1, c: dark ? [0.08, 0.08, 0.09] : [0.56, 0.57, 0.6], a: (dark ? 0.34 : 0.17) * k }); }
  dust(x: number, y: number, z: number, k: number, c: [number, number, number] = [0.72, 0.6, 0.42]) { const r = Math.random; this.spawn({ x: x + (r() - 0.5) * 0.5, y, z: z + (r() - 0.5) * 0.5, vx: (r() - 0.5) * 1.4, vy: 0.4 + r() * 0.8, vz: (r() - 0.5) * 1.4, life: 0.7 + r() * 0.7, r0: 0.25, r1: 1.2 + r() * 0.8, c, a: 0.36 * k }); }
  sparks(x: number, y: number, z: number, n: number) { const r = Math.random; for (let i = 0; i < n; i++) this.spawn({ x, y, z, vx: (r() - 0.5) * 7, vy: 1 + r() * 3.5, vz: (r() - 0.5) * 7, life: 0.25 + r() * 0.35, r0: 0.05, r1: 0.02, c: [3, 1.7, 0.5], a: 1, add: 1, g: 11 }); }
  splash(x: number, y: number, z: number, n: number) { const r = Math.random; for (let i = 0; i < n; i++) this.spawn({ x: x + (r() - 0.5), y, z: z + (r() - 0.5), vx: (r() - 0.5) * 4, vy: 2 + r() * 4, vz: (r() - 0.5) * 4, life: 0.5 + r() * 0.5, r0: 0.12, r1: 0.4, c: [0.9, 0.96, 1], a: 0.5, g: 9 }); }
  confetti(x: number, y: number, z: number, n = 46) { const r = Math.random, C: [number, number, number][] = [[2, 0.5, 0.25], [2, 1.4, 0.3], [0.2, 1.4, 1.3], [1.7, 1.7, 1.7]]; for (let i = 0; i < n; i++) this.spawn({ x, y: y + 1.4, z, vx: (r() - 0.5) * 7, vy: 3 + r() * 5, vz: (r() - 0.5) * 7, life: 1.4 + r(), r0: 0.07, r1: 0.05, c: C[(r() * 4) | 0], a: 1, add: 1, g: 6 }); }
  fountain(x: number, y: number, z: number, R: number) { const r = Math.random, a = r() * TAU, s = 0.5 + r() * R * 0.28; this.spawn({ x, y: y + 1.9, z, vx: Math.cos(a) * s, vy: 4.6 + r() * 1.4, vz: Math.sin(a) * s, life: 1.05, r0: 0.07, r1: 0.22, c: [0.92, 0.97, 1], a: 0.42, g: 9.8 }); }

  /** Сегмент следа для колеса key. */
  skid(key: number, x: number, y: number, z: number, w: number, k: number) {
    const p = this.last.get(key);
    if (!p) { this.last.set(key, [x, y, z, 0, 0, k]); return; }
    const dx = x - p[0], dz = z - p[2], l = Math.hypot(dx, dz); if (l < 0.35) return;
    if (l > 3) { this.last.set(key, [x, y, z, 0, 0, k]); return; }
    const nx = (-dz / l) * w * 0.5, nz = (dx / l) * w * 0.5, px = p[3] || nx, pz = p[4] || nz, i = this.si * 12;
    this.sp.set([p[0] - px, p[1] + 0.03, p[2] - pz, p[0] + px, p[1] + 0.03, p[2] + pz, x + nx, y + 0.03, z + nz, x - nx, y + 0.03, z - nz], i); this.sa.set([p[5], p[5], k, k], this.si * 4);
    this.si = (this.si + 1) % this.sk; this.last.set(key, [x, y, z, nx, nz, k]); this.sdirty = true;
  }
  endSkid(key: number) { this.last.delete(key); }

  beginBlobs() { this.bn = this.nn = 0; }
  /** Цветной свет под машиной; k — яркость: ночью полная, днём едва заметная. */
  under(x: number, y: number, z: number, w: number, l: number, yaw: number, pitch: number, roll: number, color: string, k: number) { if (this.nn >= 14) return; this.e.set(pitch, yaw, roll); this.q.setFromEuler(this.e); this.m4.compose(this.v.set(x, y + 0.055, z), this.q, this.sc.set(1, 1, 1)); this.neon.setMatrixAt(this.nn, this.m4); this.neon.setColorAt(this.nn, this.nc.set(color).multiplyScalar(k)); (this.neon.geometry.getAttribute('aHalf') as THREE.InstancedBufferAttribute).setXY(this.nn++, w / 2, l / 2); }
  shadow(x: number, y: number, z: number, w: number, l: number, yaw = 0, pitch = 0, roll = 0) { if (this.bn >= 90) return; this.e.set(pitch, yaw, roll); this.q.setFromEuler(this.e); this.m4.compose(this.v.set(x, y + 0.045, z), this.q, this.sc.set(w, 1, l)); this.blob.setMatrixAt(this.bn++, this.m4); }
  endBlobs(k: number) { this.neon.count = this.nn; if (this.nn) { this.neon.instanceMatrix.needsUpdate = true; this.neon.instanceColor!.needsUpdate = true; (this.neon.geometry.getAttribute('aHalf') as THREE.InstancedBufferAttribute).needsUpdate = true; } this.blob.count = this.bn; this.blob.instanceMatrix.needsUpdate = true; (this.blob.material as THREE.ShaderMaterial).uniforms.uK.value = k; }

  update(dt: number) {
    let n = 0;
    for (let i = this.pts.length - 1; i >= 0; i--) { const p = this.pts[i]; p.t += dt; if (p.t >= p.life) { this.pts[i] = this.pts[this.pts.length - 1]; this.pts.pop(); } }
    for (const p of this.pts) {
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.g) { const f = Math.exp(-1.2 * dt); p.vx *= f; p.vz *= f; }
      const k = p.t / p.life, r = p.r0 + (p.r1 - p.r0) * Math.sqrt(k), a = p.a * (1 - k) * clamp01(k * 12 + 0.2) * (p.add ? -1 : 1), o = n * 12, c = n * 16;
      for (let j = 0; j < 4; j++) { this.pp[o + j * 3] = p.x; this.pp[o + j * 3 + 1] = p.y; this.pp[o + j * 3 + 2] = p.z; this.pc[c + j * 4] = p.c[0]; this.pc[c + j * 4 + 1] = p.c[1]; this.pc[c + j * 4 + 2] = p.c[2]; this.pc[c + j * 4 + 3] = a; this.pq[o + j * 3] = j === 0 || j === 3 ? -1 : 1; this.pq[o + j * 3 + 1] = j < 2 ? -1 : 1; this.pq[o + j * 3 + 2] = r; }
      n++;
    }
    this.pg.setDrawRange(0, n * 6); this.pm.visible = n > 0;
    if (n) for (const a of ['position', 'aCol', 'aQ']) { const t = this.pg.getAttribute(a) as THREE.BufferAttribute; t.clearUpdateRanges(); t.addUpdateRange(0, n * 4 * t.itemSize); t.needsUpdate = true; }
    if (this.sdirty) { this.sdirty = false; (this.sg.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true; (this.sg.getAttribute('aA') as THREE.BufferAttribute).needsUpdate = true; }
  }
}

// ── Метки в мире ────────────────────────────────────────────────────────────
/** Форма метки: стенка (kind 0) и круг на земле (kind 1) из нескольких колец, чтобы ложиться по рельефу. */
const RN = 36, RK = 6;
const markShape = (() => {
  const p: number[] = [], q: number[] = [], ix: number[] = []; for (let i = 0; i <= RN; i++) { const a = (i / RN) * TAU; for (const y of [0, 1]) { p.push(Math.cos(a), y, Math.sin(a)); q.push(i / RN, y, 0); } } for (let i = 0; i < RN; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const b = p.length / 3; for (let k = 0; k <= RK; k++) for (let i = 0; i <= RN; i++) { const a = (i / RN) * TAU, r = k / RK, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x, 0, z); q.push(x, z, 1); } for (let k = 0; k < RK; k++) for (let i = 0; i < RN; i++) { const c = b + k * (RN + 1) + i, d = c + RN + 1; ix.push(c, c + 1, d, c + 1, d + 1, d); }
  return { p: new Float32Array(p), q: new Float32Array(q), ix };
})();
/** Светящийся столб с кольцом на земле. */
export class Marker {
  mesh: THREE.Mesh; private u: { uCol: { value: THREE.Color }; uT: { value: number }; uA: { value: number }; uH: { value: number }; uN: { value: number } }; private off: THREE.BufferAttribute; private key = '';
  x = 0; y = 0; z = 0; r = 1.5;
  /** Высота земли: задаёт игра при запуске, общая для всех меток. */
  static ground: ((x: number, z: number) => number) | null = null;
  constructor(color: string, r = 1.5, h = 1.6) {
    this.u = { uCol: { value: new THREE.Color(color) }, uT: U.uTime, uA: { value: 1 }, uH: { value: h }, uN: U.uNight }; this.r = r; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(markShape.p, 3)); geo.setAttribute('aQ', new THREE.BufferAttribute(markShape.q, 3)); this.off = new THREE.BufferAttribute(new Float32Array(markShape.p.length / 3), 1); geo.setAttribute('aY', this.off); geo.setIndex(markShape.ix);
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      vertexShader: 'attribute vec3 aQ;attribute float aY;uniform float uH;varying vec3 vQ;void main(){vQ=aQ;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y+aY/uH,position.z,1.);}',
      fragmentShader: 'varying vec3 vQ;uniform vec3 uCol;uniform float uT,uA,uN;void main(){float a;if(vQ.z>.5){float d=length(vQ.xy);a=smoothstep(.06,.0,abs(d-.93))*.9+smoothstep(1.,.2,d)*.10+smoothstep(.05,0.,abs(d-fract(uT*.6)))*.3*step(d,.93);}else a=pow(1.-vQ.y,2.2)*.62*(.8+.2*sin(uT*3.+vQ.x*37.7));gl_FragColor=vec4(uCol*(1.5-.75*uN),a*uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.mesh.scale.set(r, h, r); this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  set(x: number, y: number, z: number, r = this.r, h?: number) {
    this.x = x; this.y = y; this.z = z; this.r = r; const H = h ?? this.mesh.scale.y; this.u.uH.value = H; this.mesh.position.set(x, y + 0.04, z); this.mesh.scale.set(r, H, r); this.mesh.visible = true;
    const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)},${r.toFixed(2)}`, G = Marker.ground; if (key === this.key || !G) return; this.key = key; const a = this.off.array as Float32Array, p = markShape.p; for (let i = 0; i < a.length; i++) { const d = G(x + p[i * 3] * r, z + p[i * 3 + 2] * r) - y; a[i] = Math.abs(d) < 0.9 ? d : 0; } this.off.needsUpdate = true;
  }
  color(c: string) { this.u.uCol.value.set(c); }
  hide() { this.mesh.visible = false; }
}

const texs = new Map<string, THREE.CanvasTexture>();
function iconTex(name: IconName, color: string): THREE.CanvasTexture {
  const k = name + color; let t = texs.get(k); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d')!;
  c.fillStyle = 'rgba(10,32,40,.92)'; c.beginPath(); c.roundRect(12, 6, 72, 72, 22); c.fill(); c.beginPath(); c.moveTo(38, 76); c.lineTo(48, 92); c.lineTo(58, 76); c.fill(); c.strokeStyle = color; c.lineWidth = 4; c.beginPath(); c.roundRect(14, 8, 68, 68, 20); c.stroke(); drawIcon(c, name, 48, 42, 42, color, 2.3);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; texs.set(k, t); return t;
}
/** Парящий значок точки интереса. */
export class PoiSign {
  spr: THREE.Sprite; base: number;
  constructor(icon: IconName, kind: string, x: number, y: number, z: number) { this.spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(icon, KIND_COLOR[kind] ?? '#ffffff'), transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.spr.scale.setScalar(0.95); this.spr.position.set(x, y + 2.7, z); this.spr.renderOrder = 9; this.base = y + 2.7; }
  update(t: number, d: number, hide = false) { this.spr.visible = d < 70 && !hide; if (!this.spr.visible) return; this.spr.position.y = this.base + Math.sin(t * 2 + this.spr.position.x) * 0.08; const s = 0.85 + Math.min(1, d / 70) * 1.1; this.spr.scale.setScalar(s); this.spr.material.opacity = d < 2 ? d / 2 : d > 55 ? (70 - d) / 15 : 1; }
}
