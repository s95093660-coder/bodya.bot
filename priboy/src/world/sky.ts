// Небо. Цвет воздуха считается по рассеянию света (закаты получаются сами), облака — объёмные, с тенями и светлой кромкой.
// Всё небо лежит в одной карте: верхняя полусфера, развёрнутая в квадрат. Из неё берут цвет фон, туман,
// рассеянный свет и отражения, поэтому тяжёлый расчёт делается по кусочку за кадр и телефон его не замечает.
import * as THREE from 'three';
import { clamp01, rng, smooth } from '../core/math';

export type V3 = [number, number, number];

// ── Воздух: общие константы для расчёта на процессоре и в шейдере ─────────────
const RE = 6360, RA = 6460; // км
const BR: V3 = [5.802e-3, 13.558e-3, 33.1e-3], BM = 11e-3, BA = 1.6e-3, BO: V3 = [0.65e-3, 1.881e-3, 0.085e-3];
export const SUN_E = 21;

function exitT(px: number, py: number, dx: number, dy: number, R: number): number { const b = px * dx + py * dy, c = px * px + py * py - R * R, q = b * b - c; return q < 0 ? -1 : -b + Math.sqrt(q); }
/** Доля солнечного света, дошедшая до земли, если солнце стоит на высоте sinEl. */
export function transmit(sinEl: number): V3 {
  const s = Math.max(sinEl, -0.012), c = Math.sqrt(1 - s * s), T = exitT(0, RE + 0.2, c, s, RA); let r = 0, m = 0, o = 0, t0 = 0;
  for (let i = 0; i < 24; i++) { const t1 = T * ((i + 1) / 24) ** 2, t = (t0 + t1) / 2, h = Math.max(0, Math.hypot(c * t, RE + 0.2 + s * t) - RE), w = t1 - t0; r += Math.exp(-h / 8) * w; m += Math.exp(-h / 1.2) * w; o += Math.max(0, 1 - Math.abs(h - 25) / 15) * w; t0 = t1; }
  const k = clamp01((sinEl + 0.03) / 0.04); return [0, 1, 2].map((i) => Math.exp(-(BR[i] * r + (BM + BA) * m + BO[i] * o)) * k) as V3;
}

/** Свет неба в направлении d при солнце s — та же формула, что в шейдере, для нескольких опорных цветов. */
export function atmoCPU(d: V3, s: V3): V3 {
  let [dx, dy, dz] = d; dy = Math.max(dy, 0.004); const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const oy = RE + 0.2, ex = (px: number, py: number, pz: number, a: V3) => { const b = px * a[0] + py * a[1] + pz * a[2], c = px * px + py * py + pz * pz - RA * RA; return -b + Math.sqrt(Math.max(0, b * b - c)); };
  const T = ex(0, oy, 0, [dx, dy, dz]), c = dx * s[0] + dy * s[1] + dz * s[2], od = [0, 0, 0], R = [0, 0, 0], M = [0, 0, 0], A = [0, 0, 0]; let t0 = 0; const twi = 0.052 * smooth(-0.1, 0.25, s[1]) + 0.007 * smooth(-0.2, -0.02, s[1]);
  const den = (h: number): V3 => { h = Math.max(0, h); return [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)]; };
  for (let i = 0; i < 12; i++) {
    const t1 = T * ((i + 1) / 12) ** 2, dt = t1 - t0, tm = (t0 + t1) / 2, px = dx * tm, py = oy + dy * tm, pz = dz * tm, q = den(Math.hypot(px, py, pz) - RE).map((v) => v * dt), b = px * s[0] + py * s[1] + pz * s[2]; let e = 1; if (b < 0) { const m = Math.sqrt(Math.max(px * px + py * py + pz * pz - b * b, 0)), k = clamp01((m - RE + 7) / 23); e = k * k * (3 - 2 * k); }
    const TL = ex(px, py, pz, s), o = [0, 0, 0]; let u0 = 0; for (let j = 0; j < 6; j++) { const u1 = TL * ((j + 1) / 6) ** 2, um = (u0 + u1) / 2, v = den(Math.hypot(px + s[0] * um, py + s[1] * um, pz + s[2] * um) - RE); for (let k = 0; k < 3; k++) o[k] += v[k] * (u1 - u0); u0 = u1; }
    for (let k = 0; k < 3; k++) { const v = Math.exp(-(BR[k] * (od[0] + q[0] / 2) + (BM + BA) * (od[1] + q[1] / 2) + BO[k] * (od[2] + q[2] / 2))), L = v * Math.exp(-(BR[k] * o[0] + (BM + BA) * o[1] + BO[k] * o[2])) * e; R[k] += L * q[0]; M[k] += L * q[1]; A[k] += v * (BR[k] * q[0] + BM * q[1]) * twi; }
    for (let k = 0; k < 3; k++) od[k] += q[k]; t0 = t1;
  }
  const g = 0.78, pr = 0.0596831 * (1 + c * c), p0 = (0.1193662 * (1 - g * g) * (1 + c * c)) / ((2 + g * g) * (1 + g * g - 2 * g * c) ** 1.5), pm = p0 / (1 + p0 * 0.32), am = [0.5, 0.68, 1];
  const out = [0, 1, 2].map((k) => SUN_E * (R[k] * BR[k] * pr + M[k] * BM * pm) + SUN_E * A[k] * am[k] * 0.42); return out as V3;
}

export const ATMO = /* glsl */ `
const float RE=6360.,RA=6460.;const vec3 BR=vec3(5.802e-3,13.558e-3,33.1e-3),BO=vec3(.65e-3,1.881e-3,.085e-3);const float BM=11e-3,BA=1.6e-3;
float exitT(vec3 o,vec3 d,float R){ float b=dot(o,d),c=dot(o,o)-R*R,q=b*b-c; return q<0.?-1.:-b+sqrt(q); }
vec3 den(float h){ h=max(h,0.); return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.)); }
vec3 airOD(vec3 p,vec3 s){ float T=exitT(p,s,RA),t0=0.; vec3 o=vec3(0.); for(int i=0;i<7;i++){ float k=float(i+1)/7.,t1=T*k*k; o+=den(length(p+s*(t0+t1)*.5)-RE)*(t1-t0); t0=t1; } return o; }
float earth(vec3 p,vec3 s){ float b=dot(p,s); if(b>0.) return 1.; return smoothstep(RE-7.,RE+16.,sqrt(max(dot(p,p)-b*b,0.))); }
vec3 extinct(vec3 o){ return exp(-(BR*o.x+(BM+BA)*o.y+BO*o.z)); }
/** Свет неба в направлении d при солнце s. */
vec3 atmo(vec3 d,vec3 s){
  d.y=max(d.y,.004); d=normalize(d); vec3 o=vec3(0.,RE+.2,0.); float T=exitT(o,d,RA),t0=0.,c=dot(d,s); vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.),A=vec3(0.);
  for(int i=0;i<18;i++){ float k=float(i+1)/18.,t1=T*k*k,dt=t1-t0; vec3 p=o+d*(t0+t1)*.5; vec3 q=den(length(p)-RE)*dt; vec3 v=extinct(od+q*.5); vec3 L=v*extinct(airOD(p,s))*earth(p,s); R+=L*q.x; M+=L*q.y; A+=v*(BR*q.x+BM*q.y)*(.052*smoothstep(-.10,.25,s.y)+.007*smoothstep(-.20,-.02,s.y)); od+=q; t0=t1; }
  float g=.78,pr=.0596831*(1.+c*c),pm=.1193662*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5)); pm=pm/(1.+pm*.32);
  return ${SUN_E}.*(R*BR*pr+M*BM*pm)+${SUN_E}.*A*vec3(.50,.68,1.)*.42;
}`;

/** Развёртка полусферы в квадрат: без шва и без сгущения у зенита. */
export const HEMI = /* glsl */ `
vec2 hemiUV(vec3 d){ d.y=max(d.y,.0005); vec2 p=d.xz/(abs(d.x)+d.y+abs(d.z)); return vec2(p.x+p.y,p.x-p.y)*.5+.5; }
vec3 hemiDir(vec2 u){ u=u*2.-1.; vec2 p=vec2(u.x+u.y,u.x-u.y)*.5; return normalize(vec3(p.x,1.-abs(p.x)-abs(p.y),p.y)); }`;

// ── Шумы для облаков ─────────────────────────────────────────────────────────
/** Объёмный ячеистый шум: круглые «клубы» нескольких размеров, повторяется без швов. */
function volume(n: number): Uint8Array {
  const out = new Uint8Array(n * n * n), F = [4, 8, 16], W = [0.6, 0.28, 0.12];
  const P = F.map((f, k) => { const r = rng(71 + k * 13), a = new Float32Array(f * f * f * 3); for (let i = 0; i < a.length; i++) a[i] = r(); return a; });
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
    let v = 0;
    for (let k = 0; k < 3; k++) {
      const f = F[k], a = P[k], X = (x / n) * f, Y = (y / n) * f, Z = (z / n) * f, ix = X | 0, iy = Y | 0, iz = Z | 0; let m = 9;
      for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const q = (((iz + c + f) % f) * f * f + ((iy + b + f) % f) * f + ((ix + e + f) % f)) * 3, dx = ix + e + a[q] - X, dy = iy + b + a[q + 1] - Y, dz = iz + c + a[q + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
      v += W[k] * Math.max(0, 1 - Math.sqrt(m) * 0.98);
    }
    out[o] = Math.min(255, v * 300);
  }
  return out;
}
/** Плоский шум: где стоят облака (R) и тонкие перистые полосы (G). */
function cover(n: number): Uint8Array {
  const out = new Uint8Array(n * n * 4), oct = (f: number, seed: number) => { const r = rng(seed), a = new Float32Array(f * f); for (let i = 0; i < a.length; i++) a[i] = r(); return (x: number, y: number) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), g = (p: number, q: number) => a[(((q % f) + f) % f) * f + (((p % f) + f) % f)]; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; }; };
  const A = [3, 6, 12, 24, 48, 96].map((f, i) => oct(f, 900 + i)), B = [4, 9, 20, 44, 90].map((f, i) => oct(f, 700 + i));
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { const x = i / n, y = j / n; let a = 0, w = 0.5, s = 0; for (const f of A) { a += w * f(x, y); s += w; w *= 0.52; } let b = 0; w = 0.5; let q = 0; const wx = x + 0.05 * A[2](x, y); for (const f of B) { b += w * f(wx, y); q += w; w *= 0.62; } out[o] = Math.min(255, Math.max(0, ((a / s - 0.5) * 1.75 + 0.5) * 255)); out[o + 1] = Math.min(255, Math.max(0, ((b / q - 0.5) * 2 + 0.5) * 255)); out[o + 3] = 255; }
  return out;
}

const TRI = 'varying vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export function triangle(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); return g; }

export interface SkyState { sun: THREE.Vector3; moon: THREE.Vector3; gain: number; night: number; cloud: number; sunLit: V3; moonLit: number; storm: number; time: number }

/** Карта неба и её обновление по частям. */
export class SkyMap {
  readonly pano: THREE.WebGLRenderTarget; private air: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh; private mAir: THREE.ShaderMaterial; private mCloud: THREE.ShaderMaterial;
  private tile = 0; private N: number; private G: number; private sig = [9, 9, 9, 9]; private airT = 0; cov: THREE.DataTexture; private first = true;
  constructor(size: number, float: boolean) {
    this.N = size; this.G = size >= 1024 ? 8 : size >= 512 ? 6 : 4; const type = float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rt = (n: number, mip: boolean) => new THREE.WebGLRenderTarget(n, n, { type, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.pano = rt(size, true); this.air = rt(96, false);
    const V = 64, vol = new THREE.Data3DTexture(volume(V), V, V, V); vol.format = THREE.RedFormat; vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.wrapS = vol.wrapT = vol.wrapR = THREE.RepeatWrapping; vol.unpackAlignment = 1; vol.needsUpdate = true;
    const C = 256; this.cov = new THREE.DataTexture(cover(C), C, C); this.cov.wrapS = this.cov.wrapT = THREE.RepeatWrapping; this.cov.minFilter = THREE.LinearMipmapLinearFilter; this.cov.magFilter = THREE.LinearFilter; this.cov.generateMipmaps = true; this.cov.needsUpdate = true;
    const base = { depthTest: false, depthWrite: false, toneMapped: false, vertexShader: TRI } as const;
    this.mAir = new THREE.ShaderMaterial({ ...base, uniforms: { uS: { value: new THREE.Vector3() }, uGain: { value: 1 }, uNt: { value: 0 }, uMoon: { value: 0 } }, fragmentShader: `varying vec2 vP;uniform vec3 uS;uniform float uGain,uNt,uMoon;${HEMI}${ATMO}
      void main(){ vec3 d=hemiDir(vP); vec3 c=atmo(d,uS)*uGain; c/=1.+dot(c,vec3(.2126,.7152,.0722))*.62; float h=max(d.y,0.);
        // закат сочнее, чем в формуле: глаз видит его именно таким
        float low=1.-smoothstep(.02,.34,abs(uS.y)); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.+.42*low),0.);
        // ночь: синева, засветка города у горизонта
        c+=uNt*(mix(vec3(.020,.034,.070),vec3(.0045,.0095,.026),1.-exp(-h*3.4))*(.75+.6*uMoon)+vec3(.115,.062,.030)*exp(-h*8.5));
        gl_FragColor=vec4(${float ? 'c' : 'sqrt(c*.25)'},1.); }` });
    this.mCloud = new THREE.ShaderMaterial({ ...base, uniforms: { uAir: { value: this.air.texture }, uVol: { value: vol }, uCov: { value: this.cov }, uS: this.mAir.uniforms.uS, uM: { value: new THREE.Vector3() }, uT: { value: 0 }, uC: { value: 0.4 }, uSunL: { value: new THREE.Vector3() }, uMoonL: { value: 0 }, uNt: this.mAir.uniforms.uNt, uStorm: { value: 0 } }, fragmentShader: `varying vec2 vP;uniform sampler2D uAir,uCov;uniform highp sampler3D uVol;uniform vec3 uS,uM,uSunL;uniform float uT,uC,uMoonL,uNt,uStorm;${HEMI}
      const float B0=1.30,B1=2.70;
      vec3 air(vec3 d){ vec3 c=texture2D(uAir,hemiUV(d)).rgb; return ${float ? 'c' : 'c*c*4.'}; }
      float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0795775; }
      ${CLOUD_COVER}
      float dens(vec3 p,float fine){
        float h=(p.y-B0)/(B1-B0); if(h<0.||h>1.) return 0.;
        float c=cover(p.xz,uT,uC); if(c<=0.) return 0.;
        float top=.16+.84*c*c; float d=c*smoothstep(0.,.07,h)*(1.-smoothstep(top*.40,top,h));
        if(d<.02) return 0.;
        vec3 q=vec3(p.x+uT*.02,p.y*1.15-uT*.004,p.z); float n=texture(uVol,q*.47).r; if(fine>.5) n=n*.70+texture(uVol,q*1.87+.3).r*.30;
        float k=(1.-n)*.74; d=(d-k)/(1.-k); return max(d,0.)*mix(1.1,1.7,h); }
      void main(){
        vec3 d=hemiDir(vP); vec3 bg=air(d); vec3 L=uNt>.5?uM:uS; vec3 lc=uNt>.5?vec3(.62,.74,1.)*uMoonL:uSunL; float cs=dot(d,L);
        // перистые облака
        { vec2 q=d.xz/(d.y+.16); float n=texture2D(uCov,q*vec2(.052,.021)+uT*.0006).g, k=texture2D(uCov,q*.013+.31).r; float a=smoothstep(.50,.92,n*.62+k*.5)*smoothstep(.02,.22,d.y)*(.30+.35*uC); bg=mix(bg,air(normalize(d+vec3(0.,.12,0.)))*.9+lc*(.045+.30*hg(cs,.62)),a*.62); }
        // у горизонта луч идёт сквозь слой очень далеко: ограничиваем путь, дальше остаётся дымка
        float y=max(d.y,.012), R=6360., t0=(sqrt(R*R*y*y+2.*R*B0+B0*B0)-R*y), t1=(sqrt(R*R*y*y+2.*R*B1+B1*B1)-R*y);
        float K=${size >= 512 ? '1.' : '1.6'}, T=1., dt=K*(.03+.0175*t0), t=t0+dt*.25*rnd(gl_FragCoord.xy), in0=0.; vec3 S=vec3(0.); float far=0.,wsum=0.;
        vec3 up=air(vec3(0.,1.,0.)), side=air(normalize(vec3(d.x,.10,d.z))); float ph=mix(hg(cs,.72),hg(cs,-.18),.42)+.030;
        for(int i=0;i<${size >= 512 ? '84' : '52'};i++){ if(t>t1) break; dt=K*(.03+.0175*t);
          vec3 p=d*t; p.y=sqrt(R*R+t*t+2.*R*t*y)-R; float q=dens(p,1.);
          // пусто — идём широким шагом; задели край облака — отступаем и дальше мелкими шагами
          if(q>.003&&in0<.5){ in0=4.; t=max(t-dt*.8,t0); continue; }
          if(in0>.5){ dt*=.24; in0=q>.003?4.:in0-1.; }
          if(q>.003){ float o=0.,sl=.10; vec3 lp=p; for(int j=0;j<4;j++){ lp+=L*sl; o+=dens(lp,0.)*sl; sl*=1.75; }
            float od=o*11., h=(p.y-B0)/(B1-B0); float beer=exp(-od)*.72+exp(-od*.20)*.28; float pow2=1.-exp(-q*3.2-od*1.4);
            vec3 lit=lc*beer*pow2*ph*6.6*(1.-uStorm*.55); vec3 amb=mix(side*.42,up*.95+side*.25,smoothstep(0.,.9,h))*(.62+.38*h)*(1.-uStorm*.35)+uNt*vec3(.034,.024,.020)*(1.-h)*.8;
            float a=1.-exp(-q*dt*5.4); S+=T*a*(lit+amb); wsum+=T*a; far+=T*a*t; T*=1.-a; if(T<.02) break; }
          t+=dt; }
        // воздух между зрителем и облаком
        far=wsum>0.?far/wsum:0.; float hz=1.-exp(-far*.030); S=mix(S,bg*(1.-T),hz*.85); T=mix(T,1.,smoothstep(.055,.0,d.y)); S*=smoothstep(.0,.055,d.y);
        vec3 c=bg*T+S; gl_FragColor=vec4(${float ? 'c' : 'sqrt(c*.25)'},T); }` });
    this.quad = new THREE.Mesh(triangle(), this.mAir); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  /** force — пересчитать всё сразу: после сна, телепорта во времени и при запуске. */
  update(r: THREE.WebGLRenderer, s: SkyState, dt: number, force = false) {
    const u = this.mCloud.uniforms, a = this.mAir.uniforms; a.uS.value.copy(s.sun); a.uGain.value = s.gain; a.uNt.value = s.night; a.uMoon.value = s.moonLit;
    u.uM.value.copy(s.moon); u.uC.value = s.cloud; (u.uSunL.value as THREE.Vector3).set(...s.sunLit); u.uMoonL.value = s.moonLit * 0.16; u.uStorm.value = s.storm;
    const g = this.sig, jump = Math.abs(s.sun.y - g[0]) > 0.03 || Math.abs(s.sun.x - g[3]) > 0.06 || Math.abs(s.cloud - g[1]) > 0.12 || Math.abs(s.night - g[2]) > 0.2; if (jump) force = true;
    if (force || this.first) { this.sig = [s.sun.y, s.cloud, s.night, s.sun.x]; }
    const rt0 = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
    this.airT -= dt; if (this.airT < 0 || force || this.first) { this.airT = 0.25; this.quad.material = this.mAir; r.setRenderTarget(this.air); r.render(this.scene, this.cam); }
    this.quad.material = this.mCloud; const G = this.G, n = this.N / G, T = this.pano;
    if (force || this.first) { u.uT.value = s.time; T.scissorTest = false; T.texture.generateMipmaps = true; r.setRenderTarget(T); r.render(this.scene, this.cam); this.tile = 0; this.first = false; }
    else {
      if (this.tile === 0) { u.uT.value = s.time; this.sig = [s.sun.y, s.cloud, s.night, s.sun.x]; }
      // соседние кусочки обновляются вразнобой, чтобы глаз не ловил границу
      const k = (this.tile * 7) % (G * G); T.scissorTest = true; T.scissor.set((k % G) * n, Math.floor(k / G) * n, Math.ceil(n), Math.ceil(n)); this.tile = (this.tile + 1) % (G * G); T.texture.generateMipmaps = this.tile === 0; r.setRenderTarget(T); r.render(this.scene, this.cam); T.scissorTest = false; T.texture.generateMipmaps = true;
    }
    r.setRenderTarget(rt0); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
}

/** Где над городом стоят облака: та же формула в небе и в тенях на земле. p — километры. */
export const CLOUD_COVER = /* glsl */ `
float cover(vec2 p,float t,float k){ vec2 w=p+vec2(t*.011,t*.004); float a=textureLod(uCov,w*.083,0.).r*.62+textureLod(uCov,w*.0215+.37,0.).r*.38; float e=mix(.66,.18,k); return smoothstep(e,e+.20,a); }`;
