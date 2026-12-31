// Дом в разрезе для ночных визитов. Свет луны, ночников и люстр посчитан в мастерской (art/rooms) и лежит в карте света,
// а фонарик, огонь, мигалки за окном и тени от мебели живые. Грузится только при первом визите.
import * as THREE from 'three';
import lDacha from '../assets/heist/light-dacha.webp';
import lShop from '../assets/heist/light-shop.webp';
import lCottage from '../assets/heist/light-cottage.webp';
import pakUrl from '../assets/heist/rooms.pak?url';
import tileC from '../assets/heist/tile-c.webp';
import tileN from '../assets/heist/tile-n.webp';
import { loadPak } from '../core/bin';
import { GFX, glDefines, U } from './materials';

export type P3 = [number, number, number];
/** Преграда: середина, половины сторон, поворот, высота, 1 — мягкая (кровать, диван). */
export type Solid = [number, number, number, number, number, number, number];
export type Spot = [number, number, number, number];
export interface Plan { id: string; W: number; D: number; H: number; slots: Record<string, Spot[]>; nodes: Record<string, Spot> & { patrol?: [number, number][] }; wins: P3[][]; creaks: [number, number, number, number][]; beams: number[][]; cams: number[][]; parts: number; range: P3; probe: [number, number][]; solids: Solid[]; rooms: [string, number, number, number, number][]; lights: { s: string; p: P3; c: P3; e: number }[] }
interface Part { id: string; n: number; i: number; u: number; o: number }
interface Head { size: number; plans: Plan[]; parts: Part[] }
const LIGHTS = [lDacha, lShop, lCottage], TILES = 20, S = 384, COLS = 5;
/** Откуда светит луна: так же, как при расчёте карт. */
export const MOON = new THREE.Vector3(-0.6, 0.56, -0.57).normalize();
/** Стороны, в которые смотрят датчики света. */
const DIRS = [[1, 1, 1], [-1, 1, -1], [1, -0.35, -1], [-1, -0.35, 1]].map((v) => new THREE.Vector3(...(v as P3)).normalize());

/** Общие для всего дома величины: их видят и стены, и вещи, и люди. */
export const HU = {
  uMoonC: { value: new THREE.Color(0.2, 0.3, 0.55) }, /** Ровный дневной свет из окон; ночью его нет. */ uDay: { value: new THREE.Color(0, 0, 0) }, /** Во что тают края двора. */ uHaze: { value: new THREE.Color(0.0075, 0.0125, 0.03) }, uSmall: { value: 1 }, uLamp: { value: 0 }, uFlick: { value: 1 }, uFire: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Фонарик: место и сила, направление и косинус края, цвет. */
  uTorch: { value: new THREE.Vector4(0, 1, 0, 0) }, uTorchD: { value: new THREE.Vector4(0, 0, 1, 0.9) }, uTorchC: { value: new THREE.Color(1, 0.93, 0.8) }, uTorchM: { value: new THREE.Matrix4() }, uTorchSh: { value: null as THREE.Texture | null }, uTorchPx: { value: 1 / 1024 },
  uGuard: { value: new THREE.Vector4(0, 1, 0, 0) }, uGuardD: { value: new THREE.Vector4(0, 0, 1, 0.9) }, uGuardC: { value: new THREE.Color(1, 0.8, 0.5) },
  /** Герой: вокруг него чуть светлее, чтобы он не терялся в темноте. */
  uHero: { value: new THREE.Vector4(0, 0, 0, 1) },
};
/** Свет фонариков: свой — с тенями, чужой — без. */
export const TORCH = /* glsl */ `
uniform vec4 uTorch,uTorchD,uGuard,uGuardD;uniform vec3 uTorchC,uGuardC;uniform mat4 uTorchM;uniform float uTorchPx;
#ifdef TSH
uniform highp sampler2DShadow uTorchSh;
#endif
float torchSh(vec3 p,vec3 n){
  #ifdef TSH
  vec4 q=uTorchM*vec4(p+n*.02,1.); vec3 c=q.xyz/q.w; if(q.w<=0.||c.z>1.) return 1.; float r=uTorchPx*1.3; c.z-=.0012;
  return .25*(texture(uTorchSh,c+vec3(r,r*.4,0.))+texture(uTorchSh,c+vec3(-r*.4,r,0.))+texture(uTorchSh,c+vec3(-r,-r*.4,0.))+texture(uTorchSh,c+vec3(r*.4,-r,0.)));
  #else
  return 1.;
  #endif
}
/** df — свет на матовую поверхность, sp — блик. gl — блеск 0…1. */
void torch(vec4 P,vec4 D,vec3 C,vec3 p,vec3 n,vec3 V,float gl,bool own,inout vec3 df,inout vec3 sp){
  if(P.w<=0.) return; vec3 L=P.xyz-p; float d=length(L); L/=max(d,.001); float c=dot(-L,D.xyz); if(c<=D.w) return;
  float a=(c-D.w)/(1.-D.w), k=smoothstep(0.,.22,a)*(.52+.30*smoothstep(.30,.42,a)+.55*smoothstep(.45,1.,a)); k*=P.w/(1.+.16*d*d); if(own) k*=torchSh(p,n);
  float nl=max(dot(n,L),0.); df+=C*k*(nl*.88+.12*step(0.,nl)); vec3 h=normalize(L-V); sp+=C*k*pow(max(dot(n,h),0.),mix(8.,220.,gl*gl))*gl*gl*(.35+2.2*gl)*step(.001,nl);
}`;
/** Свет для людей в доме: датчики вокруг, фонарики, слабый контур. */
export const HOUSE_CHAR = /* glsl */ `
uniform vec3 uAmb[4],uDay;uniform vec4 uHero;${TORCH}
vec3 hAmb(vec3 n){ return uDay*(.78+.22*n.y)+max(uAmb[0]+uAmb[1]*n.x+uAmb[2]*n.y+uAmb[3]*n.z,uAmb[0]*.28)+uHero.w*(vec3(.105,.122,.160)+vec3(.060,.070,.092)*n.y); }
vec3 hSky(vec3 d){ return hAmb(d)*1.6; }
void houseLight(vec3 p,vec3 n,vec3 V,float gl,vec3 al,inout vec3 c){ vec3 df=vec3(0.),sp=vec3(0.); torch(uTorch,uTorchD,uTorchC,p+n*.03,n,V,gl,true,df,sp); torch(uGuard,uGuardD,uGuardC,p,n,V,gl,false,df,sp); c+=al*df+sp*.35; float nv=max(dot(-V,n),0.), r=pow(1.-nv,1.5)*smoothstep(0.,.22,nv+.06); c+=uHero.w*(al*.5+.5)*(vec3(.030,.044,.072)+vec3(.040,.058,.095)*r)*smoothstep(-.5,.8,n.y+.25); }`;
const VS = /* glsl */ `
attribute float aE;attribute vec3 aN;attribute float aT;attribute vec4 aC;attribute vec2 aU;attribute vec2 aL;
varying vec3 vN,vW,vC;varying vec2 vU,vL;flat varying vec4 vM;flat varying float vG;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*aN/length(modelMatrix[0].xyz); vC=pow(aC.rgb,vec3(2.2)); vU=aU/1024.; vL=aL;
  float k=floor(aE/4096.); float g=floor(aC.a*255.+.5), m=step(128.,g); vM=vec4(aT,k,(aE-k*4096.)*.01,m); vG=(g-128.*m)/127.; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = (item: boolean) => /* glsl */ `
varying vec3 vN,vW,vC;varying vec2 vU,vL;flat varying vec4 vM;flat varying float vG;
uniform highp sampler2DArray uTile;
#if GL >= 1
uniform highp sampler2DArray uSlope;
#endif
uniform vec3 uMoonC,uDay,uHaze;uniform float uSmall,uLamp,uFlick,uTime;uniform vec4 uFire,uHero;
${item ? 'uniform vec3 uAmb[4];uniform vec2 uHi;' : 'uniform sampler2D uMap;uniform vec3 uRange;uniform vec4 uRect;'}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
${TORCH}
vec3 cube(vec3 t){ return t*t*t; }
void main(){
  if(vM.y>4.5){ gl_FragColor=vec4(mix(vec3(.010,.017,.026),vec3(.05,.045,.04),uLamp)+uMoonC*.035+uDay*.35,1.); }
  else {
    vec3 V=normalize(vW-cameraPosition); float nl=dot(vN,vN); vec3 n=nl>.01?vN*inversesqrt(nl):-V; vec3 al=vC*texture(uTile,vec3(vU,vM.x)).rgb*3.3333; float gl=vG,up=n.y,nv=max(dot(-V,n),0.);
    #if GL >= 1
    { vec2 s=(texture(uSlope,vec3(vU,vM.x)).rg-.50196)*2.2; if(dot(s,s)>1e-5){ vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 a=dFdx(vU),b=dFdy(vU); float t=a.x*b.y-b.x*a.y; vec3 T=(q0*b.y-q1*a.y)*sign(t),B=(q1*a.x-q0*b.x)*sign(t); float k=max(dot(T,T),dot(B,B)); if(k>0.){ k=inversesqrt(k); n=normalize(n+T*k*s.x+B*k*s.y); } } }
    #endif
    float fl=mix(1.,uFlick,smoothstep(uFire.w,uFire.w*.25,distance(vW,uFire.xyz)));
    ${item ? 'vec3 lt=max(uAmb[0]+uAmb[1]*n.x+uAmb[2]*n.y+uAmb[3]*n.z,uAmb[0]*.25);' : `
    vec2 o2=max(abs(vW.xz)-uRect.xy,0.); float o=length(o2), yard=smoothstep(0.,.25,o);
    vec3 m=texture2D(uMap,vec2(vL.x/3.,vL.y)).rgb, s=texture2D(uMap,vec2((vL.x+1.)/3.,vL.y)).rgb, l=texture2D(uMap,vec2((vL.x+2.)/3.,vL.y)).rgb;
    vec3 sm=cube(s)*uRange.y*uSmall*fl; vec3 lt=cube(m)*uRange.x*uMoonC*mix(1.,.46,yard)+sm+cube(l)*uRange.z*uLamp;`}
    // собственная подсветка героя и почти невидимый запас, чтобы тьма не была чёрной
    { vec3 q=vW-uHero.xyz; float d=dot(q,q); lt+=uHero.w*(vec3(.026,.036,.058)*exp(-d*.13)+vec3(.0140,.0200,.0330)*(.75+.25*n.y))+uDay*(.74+.26*n.y); }
    vec3 df=vec3(0.),sp=vec3(0.); torch(uTorch,uTorchD,uTorchC,vW,n,V,gl,true,df,sp); torch(uGuard,uGuardD,uGuardC,vW,n,V,gl,false,df,sp);
    float fr=pow(1.-nv,4.); vec3 R=reflect(V,n); vec3 col;
    if(vM.w>.5) col=al*(lt*(.42+1.15*smoothstep(-.25,.95,R.y))+df*.42)+al*sp*1.6;
    else col=al*(lt+df)+lt*gl*gl*(.05+.55*fr)+sp*.55;
    if(vM.y>.5){ float e=vM.z;
      if(vM.y<1.5) col+=al*e*.62;
      else if(vM.y<2.5) col+=al*e*uLamp*.8;
      else if(vM.y<3.5){ float x=(vW.x+vW.z)*7., f=vnoise(vec2(x,vW.y*6.-uTime*2.7))*.6+vnoise(vec2(x*2.3,vW.y*13.-uTime*5.1))*.4; col=al*(.10+2.3*smoothstep(.30,.78,f))*e*uFlick*.62+vec3(1.,.55,.18)*pow(f,5.)*e*.8; }
      else col+=al*e*.50*(.93+.07*sin(uTime*9.+vW.x*30.));
    }
    ${item ? 'float sw=fract((vW.x-vW.z)*.22+vW.y*.45-uTime*.42+uHi.y*.16); col+=vec3(1.,.72,.28)*uHi.x*(pow(1.-nv,1.8)*.34+.050+.42*smoothstep(.10,.0,abs(sw-.5)))*(.72+.28*sin(uTime*3.4+uHi.y));' : 'col=mix(col,uHaze,smoothstep(1.6,5.2,o));'}
    gl_FragColor=vec4(col,${item ? '1.' : '1.-step(.985,up)*step(vW.y,.32)*smoothstep(.25,.85,gl)*.55*(1.-yard)'});
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const image = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('heist')); i.src = url; });
let raw: ArrayBuffer | null = null, head: Head, base = 0;
async function open() { if (raw) return; const b = await loadPak(pakUrl), len = new DataView(b).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len))) as Head; base = 4 + len; raw = b; }
function geometry(id: string): [THREE.BufferGeometry, number] {
  const p = head.parts.find((x) => x.id === id)!, n = p.n, g = new THREE.BufferGeometry(); let o = base + p.o; const at = (k: number) => { const a = o; o += k; return a; };
  const P = new THREE.InterleavedBuffer(new Int16Array(raw!, at(n * 8), n * 4), 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(P, 3, 0, false)); g.setAttribute('aE', new THREE.InterleavedBufferAttribute(P, 1, 3, false));
  g.setAttribute('aU', new THREE.BufferAttribute(new Int16Array(raw!, at(n * 4), n * 2), 2, false)); g.setAttribute('aL', new THREE.BufferAttribute(new Uint16Array(raw!, at(n * 4), n * 2), 2, true));
  const N = new THREE.InterleavedBuffer(new Int8Array(raw!, at(n * 4), n * 4), 4); g.setAttribute('aN', new THREE.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aT', new THREE.InterleavedBufferAttribute(N, 1, 3, false));
  g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(raw!, at(n * 4), n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw!, o, p.i), 1)); g.computeBoundingSphere(); return [g, 1 / p.u];
}
/** Фактуры комнат по слоям: цвет и наклон. На слабых телефонах — вдвое мельче и без рельефа. */
async function tiles(half: boolean, bump: boolean, aniso: number): Promise<[THREE.DataArrayTexture, THREE.DataArrayTexture | null]> {
  const z = half ? S / 2 : S, q = z * z, cv = document.createElement('canvas'); cv.width = cv.height = z; const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high'; const col = new Uint8Array(q * 4 * TILES), nrm = bump ? new Uint8Array(q * 2 * TILES) : null;
  const im = await image(tileC); for (let i = 0; i < TILES; i++) { c.drawImage(im, (i % COLS) * S, Math.floor(i / COLS) * S, S, S, 0, 0, z, z); col.set(c.getImageData(0, 0, z, z).data, i * q * 4); if (i % 6 === 5) await new Promise((r) => setTimeout(r)); }
  if (nrm) { const nm = await image(tileN); for (let i = 0; i < TILES * 2; i++) { const t = i % TILES, w = nm.width / 2 / COLS; c.drawImage(nm, (i >= TILES ? nm.width / 2 : 0) + (t % COLS) * w, Math.floor(t / COLS) * w, w, w, 0, 0, z, z); const d = c.getImageData(0, 0, z, z).data, k = i >= TILES ? 1 : 0; for (let j = 0; j < q; j++) nrm[(t * q + j) * 2 + k] = d[j * 4 + 1]; if (i % 6 === 5) await new Promise((r) => setTimeout(r)); } }
  const mk = (d: Uint8Array<ArrayBuffer>, f: THREE.PixelFormat, srgb: boolean) => { const t = new THREE.DataArrayTexture(d, z, z, TILES); t.format = f; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.unpackAlignment = f === THREE.RGFormat ? 2 : 4; t.needsUpdate = true; return t; };
  return [mk(col, THREE.RGBAFormat, true), nrm ? mk(nrm, THREE.RGFormat, false) : null];
}

/** Вещь в доме: берёт свет с датчиков вокруг. */
export class Item {
  readonly mesh: THREE.Mesh; readonly amb = [0, 1, 2, 3].map(() => new THREE.Vector3()); /** подсветка и сдвиг мерцания */ readonly hi = new THREE.Vector2(0, Math.random() * 6);
  constructor(house: House, id: string) {
    const [g, k] = geometry(id), m = house.itemMat; this.mesh = new THREE.Mesh(g, m); this.mesh.scale.setScalar(k); this.mesh.castShadow = true;
    this.mesh.onBeforeRender = () => { m.uniforms.uAmb.value = this.amb; m.uniforms.uHi.value = this.hi; m.uniformsNeedUpdate = true; };
  }
}

export class House {
  readonly group = new THREE.Group(); readonly plan: Plan; readonly itemMat: THREE.ShaderMaterial; readonly mat: THREE.ShaderMaterial; readonly spot = new THREE.SpotLight('#ffffff', 0.0001, 14, 0.5, 0, 0);
  private tex: THREE.Texture[] = []; private grid: Float32Array; private nx: number; private nz: number; private yard: number; private geos: THREE.BufferGeometry[] = []; private inv = new THREE.Matrix4();
  private shafts: THREE.ShaderMaterial | null = null; private shaftK = { value: 1 }; private constructor(plan: Plan, map: HTMLImageElement, tile: THREE.DataArrayTexture, slope: THREE.DataArrayTexture | null, shadow: number) {
    this.plan = plan; const t = new THREE.Texture(map); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; this.tex.push(t, tile); if (slope) this.tex.push(slope);
    const defs = glDefines() + (shadow ? '#define TSH\n' : ''), f = plan.nodes.fire; HU.uFire.value.set(f ? f[0] : 0, f ? f[1] : 0, f ? f[2] : 0, f ? 5.5 : 0.0001);
    const mk = (item: boolean, u: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({ uniforms: { ...HU, uTime: U.uTime, uTile: { value: tile }, uSlope: { value: slope }, ...u } as never, vertexShader: VS, fragmentShader: defs + FS(item), shadowSide: THREE.DoubleSide });
    this.mat = mk(false, { uMap: { value: t }, uRange: { value: new THREE.Vector3(...plan.range) }, uRect: { value: new THREE.Vector4(plan.W / 2 + 0.12, plan.D / 2 + 0.12, 0, 0) } }); this.itemMat = mk(true, { uAmb: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uHi: { value: new THREE.Vector2() } });
    for (let i = 0; i < plan.parts; i++) { const [g, k] = geometry(plan.id + i), m = new THREE.Mesh(g, this.mat); m.scale.setScalar(k); m.castShadow = true; m.frustumCulled = false; this.group.add(m); this.geos.push(g); }
    // стены на экране срезаны, но свет фонарика они держат во всю высоту
    if (shadow) { const w = plan.solids.filter((s) => s[5] > 2.6), b = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, shadowSide: THREE.DoubleSide }), w.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(); w.forEach((s, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s[4]); b.setMatrixAt(i, m.compose(new THREE.Vector3(s[0], 1.5, s[1]), q, new THREE.Vector3(s[2] * 2, 3, s[3] * 2))); }); b.castShadow = true; b.frustumCulled = false; b.renderOrder = -9; this.group.add(b); this.geos.push(b.geometry); }
    const sp = this.spot; sp.castShadow = shadow > 0; this.group.add(sp, sp.target);
    if (shadow) { const s = sp.shadow; s.needsUpdate = true; s.mapSize.set(shadow, shadow); s.camera.near = 0.12; s.camera.far = 14; const rt = new THREE.WebGLRenderTarget(shadow, shadow, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), d = new THREE.DepthTexture(shadow, shadow, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d; s.map = rt; HU.uTorchSh.value = d; HU.uTorchPx.value = 1 / shadow; }
    // датчики света читаются из той же картинки
    const [w, h] = plan.probe[4] as [number, number]; this.nx = w; this.nz = h; this.yard = plan.probe[5] as unknown as number; this.grid = new Float32Array(w * h * 4 * 3 * 3); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true })!, size = map.width / 3;
    for (let st = 0; st < 3; st++) for (let k = 0; k < 4; k++) { c.clearRect(0, 0, w, h); c.drawImage(map, st * size + plan.probe[k][0], plan.probe[k][1], w, h, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) for (let q = 0; q < 3; q++) this.grid[(st * 4 + k) * w * h * 3 + i * 3 + q] = (d[i * 4 + q] / 255) ** 3 * plan.range[st]; }
    this.fill(); this.beams();
    // обратная таблица: из четырёх сторон — ровный свет и три наклона
    this.inv.set(1, DIRS[0].x, DIRS[0].y, DIRS[0].z, 1, DIRS[1].x, DIRS[1].y, DIRS[1].z, 1, DIRS[2].x, DIRS[2].y, DIRS[2].z, 1, DIRS[3].x, DIRS[3].y, DIRS[3].z).invert();
  }
  static async load(k: number, o: { half: boolean; shadow: number; aniso: number }): Promise<House> { await open(); const [m, [c, n]] = await Promise.all([image(LIGHTS[k]), tiles(o.half, GFX.level > 0, o.aniso)]); return new House(head.plans[k], m, c, n, o.shadow); }

  /** Датчики внутри шкафов и стен темны: берём для них свет соседей. */
  private fill() {
    const { nx, nz, grid, plan: p } = this, W = p.W + this.yard * 2, D = p.D + this.yard * 2, bad = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx - 0.5) * W, z = ((j + 0.5) / nz - 0.5) * D; for (const s of p.solids) if (s[5] > 0.95) { const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = x - s[0], dz = z - s[1]; if (Math.abs(dx * c - dz * q) < s[2] + 0.06 && Math.abs(dx * q + dz * c) < s[3] + 0.06) { bad[j * nx + i] = 1; break; } } }
    for (let pass = 0; pass < 6; pass++) { const was = bad.slice(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (!was[o]) continue; const nb: number[] = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < nx && z < nz && !was[z * nx + x]) nb.push(z * nx + x); } if (!nb.length) continue; bad[o] = 0; for (let k = 0; k < 12; k++) for (let q = 0; q < 3; q++) { let v = 0; for (const n of nb) v += grid[(k * nx * nz + n) * 3 + q]; grid[(k * nx * nz + o) * 3 + q] = v / nb.length; } } }
  }
  private a4 = [0, 1, 2, 3].map(() => new THREE.Vector3());
  /** Свет вокруг точки: ровная часть и наклоны по осям. Возвращает яркость. */
  light(x: number, z: number, out: THREE.Vector3[]): number {
    const { nx, nz, grid, plan: p, a4 } = this, W = p.W + this.yard * 2, D = p.D + this.yard * 2, fx = THREE.MathUtils.clamp((x / W + 0.5) * nx - 0.5, 0, nx - 1.001), fz = THREE.MathUtils.clamp((z / D + 0.5) * nz - 0.5, 0, nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, M = HU.uMoonC.value, N = nx * nz;
    const out0 = Math.hypot(Math.max(0, Math.abs(x) - p.W / 2), Math.max(0, Math.abs(z) - p.D / 2)), mk = out0 > 0 ? THREE.MathUtils.lerp(1, 0.42, Math.min(1, out0 * 3)) : 1, F = HU.uFire.value, d = Math.hypot(x - F.x, z - F.z), fl = d < F.w ? THREE.MathUtils.lerp(HU.uFlick.value, 1, d / F.w) : 1, kS = HU.uSmall.value * fl, kL = HU.uLamp.value, tint = [M.r * mk, M.g * mk, M.b * mk];
    for (let k = 0; k < 4; k++) { const c = [0, 0, 0]; for (let q = 0; q < 3; q++) { const s = (st: number) => { const o = ((st * 4 + k) * N + j * nx + i) * 3 + q; return (grid[o] * (1 - u) + grid[o + 3] * u) * (1 - v) + (grid[o + nx * 3] * (1 - u) + grid[o + nx * 3 + 3] * u) * v; }; c[q] = s(0) * tint[q] + s(1) * kS + (kL > 0.001 ? s(2) * kL : 0); } a4[k].set(c[0], c[1], c[2]); }
    const e = this.inv.elements; for (let r = 0; r < 4; r++) { out[r].set(0, 0, 0); for (let k = 0; k < 4; k++) out[r].addScaledVector(a4[k], e[k * 4 + r]); }
    out[0].addScalar(0.006); out[0].z += 0.006; return out[0].x * 0.3 + out[0].y * 0.55 + out[0].z * 0.15;
  }
  /** Лучи луны из окон: тонкие листы света вдоль направления луны. */
  private beams() {
    const p: number[] = [], q: number[] = [], ix: number[] = [], d = MOON.clone().multiplyScalar(-1), n = GFX.level > 0 ? 7 : 4;
    for (const w of this.plan.wins) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = w[0][1] + (w[2][1] - w[0][1]) * t, L = (y - 0.02) / -d.y, b = p.length / 3; for (const [s, c] of [[0, w[0]], [1, w[1]]] as const) for (const k of [0, 1]) { p.push(c[0] + d.x * L * k, y + d.y * L * k, c[2] + d.z * L * k); q.push(s, k, Math.min(t, 1 - t) * 2, y); } ix.push(b, b + 2, b + 3, b, b + 3, b + 1); }
    if (!ix.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix);
    this.shafts = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uMoonC: HU.uMoonC, uTime: U.uTime, uK: this.shaftK }, vertexShader: 'attribute vec4 aQ;varying vec4 vQ;varying vec3 vW;void main(){vQ=aQ;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec4 vQ;varying vec3 vW;uniform vec3 uMoonC;uniform float uTime,uK;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float e=smoothstep(0.,.10,vQ.x)*smoothstep(1.,.90,vQ.x)*(1.-.86*vQ.y)*(.45+.55*vQ.z); float d=.62+.62*vn(vec2(vW.x*1.7+vW.z*1.1+uTime*.10,vW.y*2.1-uTime*.05)); gl_FragColor=vec4(uMoonC*e*d*uK*${(0.62 / n).toFixed(3)},1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const m = new THREE.Mesh(g, this.shafts); m.renderOrder = 6; m.frustumCulled = false; this.group.add(m); this.geos.push(g);
  }
  shaft(k: number) { this.shaftK.value = k; }
  /** Ставит луч фонарика: откуда, куда, угол конуса и сила. */
  torch(x: number, y: number, z: number, dx: number, dy: number, dz: number, half: number, k: number) {
    const s = this.spot, L = Math.hypot(dx, dy, dz); s.position.set(x, y, z); s.target.position.set(x + dx / L, y + dy / L, z + dz / L); s.angle = half; s.shadow.autoUpdate = k > 0.01; HU.uTorch.value.set(x, y, z, k); HU.uTorchD.value.set(dx / L, dy / L, dz / L, Math.cos(half)); HU.uTorchM.value = s.shadow.matrix;
  }
  item(id: string) { const i = new Item(this, id); this.geos.push(i.mesh.geometry); return i; }
  dispose() { for (const t of this.tex) t.dispose(); for (const g of this.geos) g.dispose(); this.mat.dispose(); this.itemMat.dispose(); this.shafts?.dispose(); this.spot.shadow.map?.depthTexture?.dispose(); this.spot.shadow.map?.dispose(); this.spot.shadow.map = null; HU.uTorchSh.value = null; this.group.removeFromParent(); }
}
