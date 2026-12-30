// Карты «сверху»: дальние тени всего квартала, открытость неба между домами и свет фонарей с фарами.
// Каждая стоит одной выборки в шейдере, поэтому сотни фонарей и длинные тени тянет даже телефон.
import * as THREE from 'three';
import type { Chunks } from './chunks';
import { shadowDir } from './environment';
import { HALF, SIZE } from './ground';
import { U } from './materials';
import { triangle } from './sky';

const quadScene = (m: THREE.Material) => { const s = new THREE.Scene(), q = new THREE.Mesh(triangle(), m); q.frustumCulled = false; s.add(q); return s; };
const CAM = new THREE.Camera();

/** Тени домов и деревьев на сотни метров вокруг: карта глубины со стороны солнца, обновляется по несколько кварталов за кадр. */
export class FarShadow {
  private rt: THREE.WebGLRenderTarget[]; private cam = new THREE.OrthographicCamera(); private scene = new THREE.Scene(); private meshes: { x: number; z: number; m: THREE.Mesh[] }[] = []; private queue: { x: number; z: number; m: THREE.Mesh[] }[] = []; private back = 1; private wait = 0; private sun = new THREE.Vector3(9, 9, 9); private c = new THREE.Vector3(1e9, 0, 0); private m = new THREE.Matrix4(); private live = false; readonly R: number;
  constructor(ch: Chunks, size: number, R: number) {
    this.R = R; this.rt = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }); const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; });
    const mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 });
    for (const c of ch.list) { const m = [c.mBase, c.mFar ?? c.mNear, c.mShade].filter((x): x is THREE.Mesh => !!x).map((x) => { const p = new THREE.Mesh(x.geometry, mat); p.matrixAutoUpdate = false; p.frustumCulled = false; return p; }); if (m.length) this.meshes.push({ x: c.x, z: c.z, m }); }
    this.scene.matrixAutoUpdate = false;
  }
  update(r: THREE.WebGLRenderer, x: number, y: number, z: number, sun: THREE.Vector3, power: number, force = false) {
    if (power < 0.02) return; this.wait--;
    if (!this.queue.length && (force || !this.live || this.wait < 0) && (force || !this.live || this.sun.distanceToSquared(sun) > 1.2e-5 || Math.hypot(x - this.c.x, z - this.c.z) > this.R * 0.12)) {
      const d = shadowDir(sun), C = this.cam, step = (this.R * 2) / this.rt[0].width, right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right); this.sun.copy(sun); this.c.set(x, y, z);
      const p = new THREE.Vector3(x, y, z), a = Math.round(p.dot(right) / step) * step, b = Math.round(p.dot(up) / step) * step; p.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(d, this.c.dot(d));
      C.left = C.bottom = -this.R; C.right = C.top = this.R; C.near = 1; C.far = 1500; C.position.copy(p).addScaledVector(d, 750); C.up.copy(up); C.lookAt(p); C.updateMatrixWorld(); C.updateProjectionMatrix(); this.m.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
      const ext = this.R + 110; this.queue = this.meshes.filter((q) => { const dx = q.x - x, dz = q.z - z; return Math.abs(dx * right.x + dz * right.z) < ext && Math.abs(dx * up.x + dz * up.z) < ext + 30; }); this.back = this.live ? this.back : 1;
      const T = r.getRenderTarget(); r.setRenderTarget(this.rt[this.back]); r.clear(true, true, false); r.setRenderTarget(T);
    }
    if (!this.queue.length) return; const n = force || !this.live ? this.queue.length : 7, part = this.queue.splice(0, n), T = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate; this.scene.children.length = 0; for (const q of part) for (const m of q.m) this.scene.children.push(m);
    r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt[this.back]); r.render(this.scene, this.cam); r.setRenderTarget(T); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
    if (!this.queue.length) { U.uFarSh.value = this.rt[this.back].depthTexture; U.uFarM.value.copy(this.m); this.back ^= 1; this.live = true; this.wait = 10; }
  }
}

/** Сколько неба видно из каждой точки города: в узких дворах темнее, на площадях светло. Считается один раз при загрузке. */
export function visibility(r: THREE.WebGLRenderer, ch: Chunks, ground: THREE.DataTexture, float: boolean): THREE.Texture {
  const N = 1024, M = 512, type = float ? THREE.HalfFloatType : THREE.UnsignedByteType, opt = { type, format: THREE.RGBAFormat, generateMipmaps: false } as const, H = new THREE.WebGLRenderTarget(N, N, { ...opt, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), out = new THREE.WebGLRenderTarget(M, M, { ...opt, depthBuffer: false }), tmp = new THREE.WebGLRenderTarget(M, M, { ...opt, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 500); cam.position.set(0, 300, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vY;void main(){gl_FragColor=vec4(vY,1.,0.,1.);}' }), sc = new THREE.Scene();
  for (const c of ch.list) if (c.mBase) { const m = new THREE.Mesh(c.mBase.geometry, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; sc.children.push(m); }
  const T = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); r.setClearColor(0x000000, 0); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
  if (float) { r.setRenderTarget(H); r.clear(); r.render(sc, cam); }
  const V = 'varying vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const calc = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uH: { value: H.texture }, uG: { value: ground } }, vertexShader: V, fragmentShader: `varying vec2 vP;uniform sampler2D uH,uG;
    float gr(vec2 u){ return texture2D(uG,u).r; }
    float top(vec2 u){ vec4 h=texture2D(uH,vec2(u.x,1.-u.y)); return h.g>.5?max(h.r,gr(u)):gr(u); }
    void main(){ float g=gr(vP); vec2 v=vec2(0.); for(int i=0;i<14;i++){ float a=float(i)*.4487990; vec2 d=vec2(cos(a),sin(a))/${SIZE}.; vec2 m=vec2(0.); float t=1.6; for(int k=0;k<9;k++){ float h=top(vP+d*t)-g; m=max(m,vec2(max(h-1.,0.),max(h-12.,0.))/t); t*=1.62; } v+=1.-m/sqrt(1.+m*m); } v/=14.; gl_FragColor=vec4(v,g,1.); }` });
  // дома занимают свою клетку целиком: растягиваем значения улицы под стены, чтобы края не темнели
  const soft = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uT: { value: tmp.texture } }, vertexShader: V, fragmentShader: `varying vec2 vP;uniform sampler2D uT;void main(){ vec4 c=texture2D(uT,vP); vec3 s=vec3(0.); float w=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(i,j)/${M}.; float k=i==0&&j==0?2.:1.; s.xy+=texture2D(uT,vP+o).xy*k; w+=k; } gl_FragColor=vec4(s.xy/w,c.b,1.); }` });
  if (float) { r.setRenderTarget(tmp); r.render(quadScene(calc), CAM); r.setRenderTarget(out); r.render(quadScene(soft), CAM); } else { r.setRenderTarget(out); r.setClearColor(0xffffff, 1); r.clear(); }
  r.setRenderTarget(T); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sh; H.dispose(); tmp.dispose(); mat.dispose(); return out.texture;
}

export interface Lamp { x: number; y: number; z: number; r: number; c: [number, number, number]; /** высота светильника над землёй */ h: number }
const DYN = 72;

/** Свет фонарей, витрин, фар и мигалок вокруг игрока: рисуется сверху в небольшую карту каждый кадр. */
export class LampField {
  readonly rt: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(); private stat: THREE.Mesh; private dyn: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private g: THREE.InstancedBufferGeometry; private n = 0; readonly R: number;
  constructor(list: Lamp[], size: number, R: number, float: boolean) {
    this.R = R; this.rt = new THREE.WebGLRenderTarget(size, size, { type: float ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const base = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const mat = (glow: boolean) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uN: glow ? U.uNight : { value: 1 }, uTime: U.uTime },
      vertexShader: `attribute vec4 aP;attribute vec4 aC;varying vec2 vQ;varying vec4 vC;varying float vK;uniform float uTime;void main(){ vK=0.; vec2 q=position.xy; vec2 o;
        if(aP.w<0.){ float L=-aP.w,a=aP.z; vec2 f=vec2(sin(a),cos(a)),s=vec2(f.y,-f.x); vK=1.; o=f*(q.y*.5+.5)*L+s*q.x*L*.42; vQ=vec2(q.x,q.y*.5+.5); } else { o=q*aP.w; vQ=q; }
        vC=aC; vec3 w=vec3(aP.x+o.x,0.,aP.y+o.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec2 vQ;varying vec4 vC;varying float vK;uniform float uN;void main(){ float a; if(vK>.5){ float y=vQ.y, x=abs(vQ.x)/(.13+.87*y); a=smoothstep(1.,.12,x)*smoothstep(0.,.3,y+.03)*pow(1.-y,1.5)*(1.1+.5*smoothstep(.7,.0,x)); } else { float d=dot(vQ,vQ); a=max(1.-d,0.); a=a*a/(1.+d*5.); } vec3 c=vC.rgb*a*uN; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*vC.a); }` });
    const s = base(), n = list.length, P = new Float32Array(n * 4), C = new Float32Array(n * 4); list.forEach((l, i) => { P.set([l.x, l.z, 0, l.r], i * 4); C.set([...l.c, l.h], i * 4); }); s.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); s.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); s.instanceCount = n;
    this.stat = new THREE.Mesh(s, mat(true)); this.stat.frustumCulled = false;
    this.g = base(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(DYN * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(DYN * 4), 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('aP', this.a); this.g.setAttribute('aC', this.b); this.g.instanceCount = 0; this.dyn = new THREE.Mesh(this.g, mat(false)); this.dyn.frustumCulled = false;
    this.scene.add(this.stat, this.dyn); this.cam.left = this.cam.bottom = -R; this.cam.right = this.cam.top = R; this.cam.near = 0; this.cam.far = 50; this.cam.up.set(0, 0, 1); U.uLampT.value = this.rt.texture;
  }
  /** Начинает кадр: прежние подвижные огни гаснут. */
  begin() { this.n = 0; }
  /** Круглое пятно света на кадр: h — высота источника над землёй. */
  add(x: number, z: number, r: number, c: [number, number, number], k = 1, h = 2) { if (this.n >= DYN || k < 0.01) return; const i = this.n++ * 4; this.a.array.set([x, z, 0, r], i); this.b.array.set([c[0] * k, c[1] * k, c[2] * k, h], i); }
  /** Конус фар: из точки в сторону yaw на length метров. */
  cone(x: number, z: number, yaw: number, length: number, c: [number, number, number], k = 1, h = 1.7) { if (this.n >= DYN || k < 0.01) return; const i = this.n++ * 4; this.a.array.set([x, z, yaw, -length], i); this.b.array.set([c[0] * k, c[1] * k, c[2] * k, h], i); }
  update(r: THREE.WebGLRenderer, x: number, z: number) {
    const st = (this.R * 2) / this.rt.width, cx = Math.round(x / st) * st, cz = Math.round(z / st) * st, C = this.cam; C.position.set(cx, 25, cz); C.lookAt(cx, 0, cz); C.updateMatrixWorld(); C.updateProjectionMatrix();
    // камера смотрит вниз: ось x карты зеркальна, поэтому берём отражённые границы
    C.projectionMatrix.elements[0] *= -1; C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
    U.uLampR.value.set(cx, cz, this.R, 0); this.g.instanceCount = this.n; this.dyn.visible = this.n > 0; this.stat.visible = U.uNight.value > 0.01; for (const q of [this.a, this.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; }
    const T = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(cc); r.setClearColor(0, 0); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(true, false, false); r.render(this.scene, C); r.setRenderTarget(T); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sh;
  }
}
