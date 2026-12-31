// Обработка кадра: город рисуется в карту с запасом яркости, потом добавляются мягкие тени в углах,
// отражения на мокром асфальте, свечение, лучи солнца, плёночная кривая и цветокоррекция по времени суток.
import * as THREE from 'three';
import { FILM, U } from '../world/materials';
import { triangle } from '../world/sky';
import type { Light } from '../world/environment';
import { clamp01, lerp, smooth } from '../core/math';

const VS = 'varying vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D uD;uniform vec2 uNF,uTan;float lin(vec2 u){ float z=texture2D(uD,u).r; return uNF.x*uNF.y/(uNF.y-(uNF.y-uNF.x)*z); }vec3 pos(vec2 u,float z){ return vec3((u*2.-1.)*uTan*z,-z); }`;

/** Своя обработка для закрытых сцен: цвет, тени в углах и блеск пола. */
export interface Own { grade: Partial<Omit<Grade, 'lift' | 'gain'>> & { lift: [number, number, number]; gain: [number, number, number] }; ao: number; gloss: number }
export interface Grade { exp: number; sat: number; con: number; lift: THREE.Vector3; gain: THREE.Vector3; vig: number; bloom: number }
/** Цвет кадра по высоте солнца: днём чисто и сочно, на закате тепло со сливовыми тенями, ночью глубокая синева и янтарь. */
export function gradeAt(l: Light, g: Grade): Grade {
  const gold = smooth(0.42, 0.14, l.el) * smooth(-0.06, 0.02, l.el), dusk = smooth(0.03, -0.05, l.el) * (1 - smooth(-0.1, -0.2, l.el)), n = smooth(-0.06, -0.16, l.el), grey = clamp01((l.cloud - 0.5) * 2);
  g.exp = lerp(1.14, 1.2, gold) + dusk * 0.16 + n * 0.26 + grey * 0.12; g.sat = 1.08 + gold * 0.08 + dusk * 0.06 - grey * 0.1 * (1 - n); g.con = 1.0 + n * 0.02; g.vig = 0.16 + n * 0.12; g.bloom = 0.055 + gold * 0.02 + dusk * 0.03 + n * 0.055;
  g.lift.set(-0.004 + gold * 0.004 - n * 0.004, 0.0 - gold * 0.002, 0.006 + gold * 0.01 + dusk * 0.012 + n * 0.008); g.gain.set(1.012 + gold * 0.045 - n * 0.01, 1.0 + gold * 0.004, 0.985 - gold * 0.06 + n * 0.03 + dusk * 0.02); return g;
}

export class Post {
  private r: THREE.WebGLRenderer; private lv: number; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh; main!: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget[] = []; private mips: THREE.WebGLRenderTarget[] = []; private rays: THREE.WebGLRenderTarget[] = []; private w = 0; private h = 0; private half: boolean;
  private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial; private mOut: THREE.ShaderMaterial; private mAo: THREE.ShaderMaterial; private mBlur: THREE.ShaderMaterial; private mMask: THREE.ShaderMaterial; private mRay: THREE.ShaderMaterial; private v = new THREE.Vector3(); private samples: number;
  readonly grade: Grade = { exp: 1, sat: 1, con: 1, lift: new THREE.Vector3(), gain: new THREE.Vector3(1, 1, 1), vig: 0.2, bloom: 0.06 };
  /** Скорость: лёгкое размытие краёв кадра при езде и нитро. */
  rush = 0;
  constructor(r: THREE.WebGLRenderer, level: number, samples: number) {
    this.r = r; this.lv = level; this.samples = samples; this.half = true; const lv = level;
    const m = (uniforms: Record<string, { value: unknown }>, frag: string, extra: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VS, fragmentShader: frag, ...extra });
    // первое уменьшение отбирает яркое и гасит одиночные «искры»
    this.mDown = m({ uC: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, `varying vec2 vP;uniform sampler2D uC;uniform vec2 uPx;uniform float uFirst;
      vec3 g(vec2 o){ return min(texture2D(uC,vP+o*uPx).rgb,vec3(48.)); } float k(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))*uFirst); }
      void main(){ vec3 a=g(vec2(0.)),b=g(vec2(-1.,-1.)),c=g(vec2(1.,-1.)),d=g(vec2(-1.,1.)),e=g(vec2(1.,1.)); float ka=k(a)*4.,kb=k(b),kc=k(c),kd=k(d),ke=k(e); vec3 s=(a*ka+b*kb+c*kc+d*kd+e*ke)/(ka+kb+kc+kd+ke);
        if(uFirst>.5){ float l=max(s.r,max(s.g,s.b)); float x=clamp(l-.82,0.,1.4); s*=max(x*x*.36,l-1.52)/max(l,.0001); } gl_FragColor=vec4(s,1.); }`);
    this.mUp = m({ uC: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 } }, `varying vec2 vP;uniform sampler2D uC;uniform vec2 uPx;uniform float uK;void main(){ vec3 s=texture2D(uC,vP).rgb*4.; s+=(texture2D(uC,vP+vec2(uPx.x,0.)).rgb+texture2D(uC,vP-vec2(uPx.x,0.)).rgb+texture2D(uC,vP+vec2(0.,uPx.y)).rgb+texture2D(uC,vP-vec2(0.,uPx.y)).rgb)*2.; s+=texture2D(uC,vP+uPx).rgb+texture2D(uC,vP-uPx).rgb+texture2D(uC,vP+vec2(uPx.x,-uPx.y)).rgb+texture2D(uC,vP+vec2(-uPx.x,uPx.y)).rgb; gl_FragColor=vec4(s*uK/16.,1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    const dep = { uD: { value: null as THREE.Texture | null }, uNF: { value: new THREE.Vector2(0.1, 1000) }, uTan: { value: new THREE.Vector2(1, 1) } };
    this.mAo = m({ ...dep, uPx: { value: new THREE.Vector2() } }, `varying vec2 vP;uniform vec2 uPx;${DEPTH}
      void main(){ float z=lin(vP); if(z>110.){ gl_FragColor=vec4(1.); return; } vec3 p=pos(vP,z);
        vec2 ex=vec2(uPx.x,0.),ey=vec2(0.,uPx.y); float l=lin(vP-ex),r=lin(vP+ex),b=lin(vP-ey),t=lin(vP+ey);
        vec3 dx=abs(r-z)<abs(z-l)?pos(vP+ex,r)-p:p-pos(vP-ex,l), dy=abs(t-z)<abs(z-b)?pos(vP+ey,t)-p:p-pos(vP-ey,b); vec3 n=normalize(cross(dx,dy));
        vec2 f=mod(gl_FragCoord.xy-.5,4.); float j=(f.x*4.+f.y+.5)/16.; float R=1.35, o=0.; vec2 sc=vec2(1.)/(uTan*z)*.5*R; sc=min(sc,vec2(.16,.16*uTan.x/uTan.y));
        for(int i=0;i<9;i++){ float k=(float(i)+fract(j*7.+.37))/9., a=(float(i)*2.399963+j*6.2831853); vec2 u=vP+vec2(cos(a),sin(a))*sc*(k*.94+.06); vec3 v=pos(u,lin(u))-p; float d=dot(v,v); o+=max(dot(v,n)-.022-z*.0014,0.)/(d+.03)*smoothstep(R*R*1.6,R*R*.3,d)*sqrt(d); }
        float ao=1.-o*.235; gl_FragColor=vec4(vec3(mix(clamp(ao,0.,1.),1.,smoothstep(60.,110.,z))),1.); }`);
    this.mBlur = m({ ...dep, uC: { value: null }, uPx: { value: new THREE.Vector2() } }, `varying vec2 vP;uniform sampler2D uC;uniform vec2 uPx;${DEPTH}
      void main(){ float z=lin(vP),s=0.,w=0.; for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec2 u=vP+(vec2(i,j)-1.5)*uPx; float k=1./(.02+abs(lin(u)-z)/z*12.); s+=texture2D(uC,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`);
    this.mMask = m({ ...dep, uC: { value: null }, uSun: { value: new THREE.Vector2() }, uAsp: { value: 1 } }, `varying vec2 vP;uniform sampler2D uC;uniform vec2 uSun;uniform float uAsp;${DEPTH}
      void main(){ float s=step(.99999,texture2D(uD,vP).r); vec3 c=min(texture2D(uC,vP).rgb,vec3(6.)); float d=length((vP-uSun)*vec2(uAsp,1.)); gl_FragColor=vec4(c*s*exp(-d*d*5.5),1.); }`);
    this.mRay = m({ uC: { value: null }, uSun: { value: new THREE.Vector2() }, uLen: { value: 1 } }, `varying vec2 vP;uniform sampler2D uC;uniform vec2 uSun;uniform float uLen;
      void main(){ vec2 d=(uSun-vP)*uLen/8.; vec2 u=vP+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 s=vec3(0.); for(int i=0;i<8;i++){ s+=texture2D(uC,clamp(u,0.,1.)).rgb; u+=d; } gl_FragColor=vec4(s/8.,1.); }`);
    this.mOut = m({ ...dep, uC: { value: null }, uB: { value: null }, uA: { value: null }, uR: { value: null }, uBloom: { value: 0.06 }, uRayK: { value: new THREE.Vector3() }, uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uLift: { value: this.grade.lift }, uGain: { value: this.grade.gain }, uVig: { value: 0.2 }, uTime: U.uTime, uUp: { value: new THREE.Vector3(0, 1, 0) }, uAoK: { value: 1 }, uWet: { value: 0 }, uSs: { value: new THREE.Vector2(0.5, 0.06) }, uRush: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } }, `varying vec2 vP;uniform sampler2D uC,uB,uA,uR;uniform float uBloom,uExp,uSat,uCon,uVig,uTime,uAoK,uWet,uRush;uniform vec2 uSs;uniform vec3 uRayK,uLift,uGain,uUp;uniform vec2 uRes;${DEPTH}${FILM}
      float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec4 t=texture2D(uC,vP); vec3 c=t.rgb; vec2 e=vP-.5;
        if(uRush>.01){ vec2 d=-e*uRush*.055*smoothstep(.10,.75,length(e)); for(int i=1;i<5;i++) c+=texture2D(uC,vP+d*float(i)).rgb; c*=.2; }
        ${lv >= 2 ? `
        // отражения домов, неона и фар в мокром асфальте
        if(uWet>.02&&t.a<.985){ float z=lin(vP); vec3 p=pos(vP,z); vec2 px=1.5/vec2(textureSize(uD,0)); vec3 nx=pos(vP+vec2(px.x,0.),lin(vP+vec2(px.x,0.)))-p, ny=pos(vP+vec2(0.,px.y),lin(vP+vec2(0.,px.y)))-p; float rf=1.-t.a; vec3 R=reflect(normalize(p),uUp); float s=uSs.x+uSs.y*z, l=0.; vec3 hit=vec3(0.); float ok=0.; float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), th=step(.3,uSs.x); s*=mix(.94+.12*jt,.75+.5*jt,th);
          for(int i=0;i<20;i++){ l+=s; vec3 q=p+R*l; if(q.z>-.2) break; vec2 u=q.xy/(-q.z*uTan)*.5+.5; if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) break; float d=lin(u), k=-q.z-d; if(k>0.&&k<mix(s*1.5+.10,s*2.2+.4,th)){ float a=l-s,b=l; for(int j=0;j<4;j++){ float h=(a+b)*.5; vec3 w=p+R*h; vec2 g=w.xy/(-w.z*uTan)*.5+.5; if(-w.z>lin(g)) b=h; else a=h; } vec3 w=p+R*b; u=w.xy/(-w.z*uTan)*.5+.5; float k2=-w.z-lin(u); vec2 bl=vec2(.0012,.0045)*min(b,14.)*.35; hit=(texture2D(uC,u).rgb*2.+texture2D(uC,u+bl).rgb+texture2D(uC,u-bl).rgb+texture2D(uC,u+vec2(-bl.x,bl.y)*1.7).rgb+texture2D(uC,u-vec2(-bl.x,bl.y)*1.7).rgb)/6.; ok=smoothstep(0.,.08,1.-u.y)*smoothstep(0.,.06,min(u.x,1.-u.x))*(1.-smoothstep(.05+s*.12,.12+s*.30,k2)); break; } s*=1.24; }
          c=mix(c,min(hit,vec3(9.)),ok*clamp(rf*1.15,0.,.9)*smoothstep(.55,.85,dot(normalize(cross(nx,ny)),uUp))); }
        float ao=mix(1.,texture2D(uA,vP).r,uAoK); float lum=dot(c,vec3(.25,.6,.15)); c*=mix(vec3(ao),vec3(1.),smoothstep(.5,2.4,lum)*.75);
        c+=texture2D(uR,vP).rgb*uRayK;` : ''}
        c+=texture2D(uB,vP).rgb*uBloom;
        c*=uExp*(1.-uVig*smoothstep(.25,.95,length(e*vec2(1.08,1.)))*1.0);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uSat),0.);
        c=film(c*1.28);
        c=pow(c,vec3(1./2.2)); c=clamp((c-.5)*uCon+.5,0.,1.); c=c*uGain+uLift*(1.-c)*(1.-c)*4.;
        c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/210.; gl_FragColor=vec4(clamp(c,0.,1.),1.); }`);
    this.quad = new THREE.Mesh(triangle(), this.mOut); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  private rt(w: number, h: number, o: Partial<THREE.RenderTargetOptions> = {}) { return new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); }
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.dispose();
    this.main = this.rt(w, h, { depthBuffer: true, samples: this.samples }); if (this.lv >= 2) { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.main.depthTexture = d; }
    let a = w / 2, b = h / 2; const n = this.lv >= 2 ? 6 : 5; for (let i = 0; i < n && Math.min(a, b) > 3; i++) { this.mips.push(this.rt(a, b)); a /= 2; b /= 2; }
    if (this.lv >= 2) { this.ao = [0, 1].map(() => this.rt(w / 2, h / 2, { type: THREE.UnsignedByteType, format: THREE.RedFormat })); this.rays = [0, 1].map(() => this.rt(w / 4, h / 4)); }
  }
  private dispose() { this.main?.depthTexture?.dispose(); this.main?.dispose(); for (const t of [...this.mips, ...this.ao, ...this.rays]) t.dispose(); this.mips = []; this.ao = []; this.rays = []; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }

  /** Рисует сцену с обработкой. city=false — студия: без затенения углов и лучей. */
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, light: Light | null, own: Own | null = null) {
    const r = this.r, b = r.getDrawingBufferSize(new THREE.Vector2()), city = !!light; this.size(b.x, b.y);
    r.setRenderTarget(this.main); r.render(scene, cam);
    const sh = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.autoClear = false;
    const o = this.mOut.uniforms, g = this.grade; if (light) gradeAt(light, g); else if (own) { const { lift, gain, ...k } = own.grade; Object.assign(g, k); g.lift.set(...lift); g.gain.set(...gain); } else { g.exp = 1.05; g.sat = 1.06; g.con = 1.02; g.vig = 0.12; g.bloom = 0.05; g.lift.set(0, 0, 0.004); g.gain.set(1.01, 1, 0.99); }
    const t = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom;
    for (const m of [this.mAo, this.mBlur, this.mMask, this.mOut]) { m.uniforms.uD.value = this.main.depthTexture ?? null; m.uniforms.uNF.value.set(cam.near, cam.far); m.uniforms.uTan.value.set(t * cam.aspect, t); }
    o.uAoK.value = 0; (o.uRayK.value as THREE.Vector3).set(0, 0, 0);
    if (this.lv >= 2 && (city || own?.ao)) {
      this.mAo.uniforms.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.mAo, this.ao[0]); this.mBlur.uniforms.uC.value = this.ao[0].texture; this.mBlur.uniforms.uPx.value.set(2 / this.w, 2 / this.h); this.pass(this.mBlur, this.ao[1]); o.uAoK.value = own ? own.ao : 1;
      // лучи: только если солнце перед камерой
      if (light) { const s = this.v.copy(light!.sun).multiplyScalar(900).add(cam.position).project(cam), front = light!.sun.dot(cam.getWorldDirection(new THREE.Vector3())), k = smooth(0.35, 0.8, front) * smooth(-0.04, 0.03, light!.el) * (1 - clamp01((light!.cloud - 0.6) * 2.5)) * (1 - light!.storm);
      if (k > 0.02) { const x = s.x * 0.5 + 0.5, y = s.y * 0.5 + 0.5; this.mMask.uniforms.uC.value = this.main.texture; this.mMask.uniforms.uSun.value.set(x, y); this.mMask.uniforms.uAsp.value = this.w / this.h; this.pass(this.mMask, this.rays[0]); this.mRay.uniforms.uSun.value.set(x, y); this.mRay.uniforms.uC.value = this.rays[0].texture; this.mRay.uniforms.uLen.value = 0.82; this.pass(this.mRay, this.rays[1]); this.mRay.uniforms.uC.value = this.rays[1].texture; this.mRay.uniforms.uLen.value = 0.14; this.pass(this.mRay, this.rays[0]); const q = k * lerp(0.3, 0.12, smooth(0.1, 0.5, light!.el)); (o.uRayK.value as THREE.Vector3).set(q, q, q); } }
    }
    let src: THREE.Texture = this.main.texture, sw = this.w, shh = this.h; this.mips.forEach((m, i) => { const u = this.mDown.uniforms; u.uC.value = src; u.uPx.value.set(1 / sw, 1 / shh); u.uFirst.value = i ? 0 : 1; this.pass(this.mDown, m); src = m.texture; sw = m.width; shh = m.height; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.mUp.uniforms, m = this.mips[i]; u.uC.value = m.texture; u.uPx.value.set(1 / m.width, 1 / m.height); u.uK.value = 0.95; this.pass(this.mUp, this.mips[i - 1]); }
    o.uC.value = this.main.texture; o.uB.value = this.mips[0].texture; o.uA.value = this.ao[1]?.texture ?? null; o.uR.value = this.rays[0]?.texture ?? null; o.uBloom.value = g.bloom; o.uExp.value = g.exp; o.uSat.value = g.sat; o.uCon.value = g.con; o.uVig.value = g.vig; o.uWet.value = city ? U.uWet.value : own?.gloss ?? 0; if (own) o.uSs.value.set(0.07, 0); else o.uSs.value.set(0.5, 0.06); o.uRush.value = city ? this.rush : 0; o.uUp.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); o.uRes.value.set(this.w, this.h);
    this.pass(this.mOut, null); r.shadowMap.autoUpdate = sh; r.autoClear = ac;
  }
}
