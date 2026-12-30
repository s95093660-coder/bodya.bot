// Трава и полевые цветы вокруг камеры. Пучки стоят на сетке, привязанной к миру: когда игрок идёт,
// пересчитываются только клетки, которые появились впереди, а остальные остаются на своих местах.
import * as THREE from 'three';
import { hash2, noise2 } from '../core/math';
import { LEAF } from './flora';
import { SURF, type Ground } from './ground';
import { GFX, U, patch } from './materials';

const AVG = [0.1, 0.165, 0.038]; // средний цвет клетки lawn: делим на него, чтобы пучок совпал с землёй под ним

function tuft(cards: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), p: number[] = [], u: number[] = [], ix: number[] = [], c: number[] = [];
  for (let i = 0; i < cards; i++) { const a = (i / cards) * Math.PI + 0.3, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5, ox = Math.cos(a + 1.57) * (i - (cards - 1) / 2) * 0.22, oz = Math.sin(a + 1.57) * (i - (cards - 1) / 2) * 0.22, b = p.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(ox + x * s, t, oz + z * s); u.push(s * 0.5 + 0.5, t); c.push(i); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(c, 1)); g.setIndex(ix); return g;
}

function material(R: { value: number }): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), cover = GFX.level > 0; m.alphaToCoverage = cover;
  return patch(m, {
    key: 'grass', noFlip: true, replaceColor: true, uniforms: { uLeaf: U.uLeaf, uGR: R },
    vertHead: 'attribute vec4 iA,iB;attribute float aK;varying vec3 vTuv;varying vec3 vT;varying float vHt;uniform float uGR;',
    vertBegin: `{ float s=iB.w, cs=cos(iA.w), sn=sin(iA.w), d=distance(iA.xz,cameraPosition.xz); s*=1.-smoothstep(uGR*.66,uGR,d+3.*fract(iA.w*7.3));
      float kind=floor(iA.w/6.2831853), cell=mod(floor(fract(iA.w*13.7)*4.)+aK,4.); vec3 q=transformed; q.xz=vec2(q.x*cs+q.z*sn,-q.x*sn+q.z*cs);
      float hgt=kind<.5?.36:kind<1.5?.82:.58, wid=kind<.5?.76:.72; q=vec3(q.x*wid*(.7+.3*s),q.y*hgt*s,q.z*wid*(.7+.3*s))*step(.01,s);
      float w=(sin(uTime*1.6+iA.x*.5+iA.z*.37)+.5*sin(uTime*3.7+iA.x*1.3+iA.z*.9))*.045*q.y; q.x+=w*(1.+q.y); q.z+=w*.6; transformed=q+iA.xyz;
      vTuv=vec3((uv.x*.98+.01)*.5+mod(cell,2.)*.5,(uv.y*.98+.01)*.5+(cell<1.5?.5:0.),kind<.5?${LEAF.lawn}.:kind<1.5?${LEAF.wild}.:${LEAF.flower}.); vT=kind<1.5?iB.rgb:vec3(1.); vHt=uv.y; }`,
    fragHead: 'uniform highp sampler2DArray uLeaf;varying vec3 vTuv;varying vec3 vT;varying float vHt;float gCov=1.;',
    fragColor: `{ vec4 t=texture(uLeaf,vec3(vTuv.xy,floor(vTuv.z+.5))); ${cover ? 'float a=clamp((t.a-.42)/max(fwidth(t.a),.05)+.5,0.,1.); if(a<.06) discard; gCov=a;' : 'if(t.a<.42) discard;'}
      float n2=vnoise(vWPos.xz*.045)*.6+vnoise(vWPos.xz*.19)*.4; diffuseColor.rgb*=t.rgb*vT*(.72+.56*n2)*(.84+.80*vHt); }`,
    fragOut: 'outgoingLight+=diffuseColor.rgb*vec3(1.3,1.2,.5)*uSunCol*(pow(max(dot(V,uSunDir),0.),3.)*.7+.08)*vHt*gSh*(1.-uNight); if(uWet>.01) outgoingLight*=1.-.2*uWet;',
    fragEnd: cover ? 'gl_FragColor.a=gCov;' : undefined,
  });
}

export class Grass {
  readonly mesh: THREE.Mesh; private n: number; private step: number; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private cx = 1e9; private cz = 1e9; private free: (x: number, z: number) => boolean; private g: Ground;
  constructor(g: Ground, free: (x: number, z: number) => boolean, R: number, step: number, cards: number) {
    this.g = g; this.free = free; this.step = step; this.n = Math.ceil((R * 2) / step); const geo = tuft(cards), N = this.n * this.n; geo.instanceCount = N;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iA', this.a); geo.setAttribute('iB', this.b);
    this.mesh = new THREE.Mesh(geo, material({ value: R })); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false;
  }
  /** Пучок клетки (i, j): положение, вид и цвет зависят только от неё самой. */
  private put(i: number, j: number) {
    const n = this.n, o = ((((j % n) + n) % n) * n + (((i % n) + n) % n)) * 4, A = this.a.array as Float32Array, B = this.b.array as Float32Array, g = this.g, x = (i + 0.1 + 0.8 * hash2(i, j)) * this.step, z = (j + 0.1 + 0.8 * hash2(j + 71, i)) * this.step; A[o] = x; A[o + 2] = z; B[o + 3] = 0;
    const ok = (dx: number, dz: number) => g.surf(x + dx, z + dz) === SURF.grass; if (!ok(0, 0) || !ok(0.7, 0) || !ok(-0.7, 0) || !ok(0, 0.7) || !ok(0, -0.7) || !this.free(x, z)) return;
    const [c, w, park] = g.cover(x, z), green = w[0] + w[1]; if (green < 0.35) return; const h = hash2(i + 13, j + 5), wild = (1 - park) * (w[1] * 0.9 + (noise2(x * 0.09, z * 0.09 + 40) > 0.62 ? 0.5 : 0) + (z < -245 || Math.abs(x) > 560 ? 0.45 : 0)), bloom = noise2(x * 0.13 + 77, z * 0.13);
    const kind = bloom > 0.72 && h < 0.22 ? 2 : h < wild * 0.55 ? 1 : 0; A[o + 1] = g.height(x, z) - 0.03; A[o + 3] = kind * Math.PI * 2 + hash2(i + 3, j + 29) * 6.28; for (let k = 0; k < 3; k++) B[o + k] = Math.min(2.6, (c[k] / AVG[k]) * (0.86 + 0.3 * h)); B[o + 3] = green * (kind === 1 ? 0.6 + 0.6 * h : 0.6 + 0.4 * h + (1 - park) * 0.35);
  }
  update(x: number, z: number) {
    const cx = Math.floor(x / this.step), cz = Math.floor(z / this.step), n = this.n, h = n >> 1; if (cx === this.cx && cz === this.cz) return;
    const dx = cx - this.cx, dz = cz - this.cz, i0 = cx - h, j0 = cz - h; if (Math.abs(dx) >= n || Math.abs(dz) >= n) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.put(i0 + i, j0 + j); }
    else { const a0 = dx > 0 ? n - dx : 0, a1 = dx > 0 ? n : -dx, b0 = dz > 0 ? n - dz : 0, b1 = dz > 0 ? n : -dz; for (let i = a0; i < a1; i++) for (let j = 0; j < n; j++) this.put(i0 + i, j0 + j); for (let j = b0; j < b1; j++) for (let i = 0; i < n; i++) this.put(i0 + i, j0 + j); }
    this.cx = cx; this.cz = cz; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
