// Небо, солнце, цикл дня, погода, дождь, море.
import * as THREE from 'three';
import { GLSL_COMMON, U, sharedUniforms } from './materials';
import { clamp01, damp, lerp, smooth, TAU } from '../core/math';

interface Key {
  h: number; zenith: string; horizon: string; glow: string; sun: string; sunI: number; amb: string; ground: string; ambI: number; night: number; lit: number; k: number; fog: number;
}
// Ключевые кадры освещения. Между ними — плавная интерполяция.
const KEYS: Key[] = [
  { h: 0, zenith: '#070d20', horizon: '#1b2c4c', glow: '#000000', sun: '#9db8f0', sunI: 1.0, amb: '#6480b8', ground: '#2c3140', ambI: 1.35, night: 1, lit: 0.2, k: 2.6, fog: 0.0016 },
  { h: 4.6, zenith: '#0b1530', horizon: '#2b3f60', glow: '#1a1210', sun: '#9db8f0', sunI: 0.9, amb: '#6480b8', ground: '#2c3140', ambI: 1.35, night: 1, lit: 0.12, k: 2.6, fog: 0.0019 },
  { h: 6.0, zenith: '#34588f', horizon: '#f0a98a', glow: '#ff7a40', sun: '#ffb27a', sunI: 1.5, amb: '#8c9cc8', ground: '#6b5a58', ambI: 1.35, night: 0.45, lit: 0.3, k: 3.2, fog: 0.0024 },
  { h: 7.6, zenith: '#3f82c9', horizon: '#f3dcc0', glow: '#ffb46a', sun: '#ffdcaa', sunI: 2.9, amb: '#b4cbe8', ground: '#8f8272', ambI: 1.45, night: 0.0, lit: 0.1, k: 3.4, fog: 0.0015 },
  { h: 12, zenith: '#2f78c8', horizon: '#cfe6f0', glow: '#fff0cf', sun: '#fff4dc', sunI: 3.7, amb: '#bcd8f2', ground: '#a09480', ambI: 1.5, night: 0, lit: 0.05, k: 3.6, fog: 0.001 },
  { h: 16.4, zenith: '#2f78c6', horizon: '#e3e6df', glow: '#ffcf8a', sun: '#ffe2b0', sunI: 3.5, amb: '#b9cde6', ground: '#a08e78', ambI: 1.45, night: 0, lit: 0.08, k: 3.3, fog: 0.0011 },
  { h: 18.6, zenith: '#4a6fb0', horizon: '#ffbd80', glow: '#ff7a34', sun: '#ffb068', sunI: 3.3, amb: '#a9aed0', ground: '#94705e', ambI: 1.35, night: 0.12, lit: 0.25, k: 3.0, fog: 0.0013 },
  { h: 19.8, zenith: '#33407e', horizon: '#f58a62', glow: '#ff5a28', sun: '#ff8a4c', sunI: 1.9, amb: '#7f83b8', ground: '#6a5058', ambI: 1.25, night: 0.55, lit: 0.55, k: 2.8, fog: 0.0015 },
  { h: 20.9, zenith: '#141d44', horizon: '#59507e', glow: '#6a2a3c', sun: '#98aae6', sunI: 0.9, amb: '#6c7ab4', ground: '#363648', ambI: 1.35, night: 0.95, lit: 0.68, k: 2.6, fog: 0.0016 },
  { h: 22.5, zenith: '#080f26', horizon: '#223458', glow: '#000000', sun: '#9db8f0', sunI: 1.0, amb: '#6480b8', ground: '#2c3140', ambI: 1.35, night: 1, lit: 0.42, k: 2.6, fog: 0.0016 },
  { h: 24, zenith: '#070d20', horizon: '#1b2c4c', glow: '#000000', sun: '#9db8f0', sunI: 1.0, amb: '#6480b8', ground: '#2c3140', ambI: 1.35, night: 1, lit: 0.2, k: 2.6, fog: 0.0016 },
];
const C = KEYS.map((k) => ({
  zenith: new THREE.Color(k.zenith), horizon: new THREE.Color(k.horizon), glow: new THREE.Color(k.glow), sun: new THREE.Color(k.sun), amb: new THREE.Color(k.amb), ground: new THREE.Color(k.ground),
}));

export type Weather = 'clear' | 'clouds' | 'rain' | 'fog';

const tmp = new THREE.Color();
const v3 = new THREE.Vector3();

export class Environment {
  hour = 18.4;
  /** Сколько игровых часов проходит за реальную секунду. */
  rate = 24 / (26 * 60);
  weather: Weather = 'clear';
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  sky: THREE.Mesh;
  water: THREE.Mesh;
  rain: THREE.LineSegments;
  wet = 0;
  cloud = 0.35;
  rainK = 0;
  private fogK = 0;
  private weatherT = 200;
  fogScale = 1;
  sunDir = new THREE.Vector3(0.5, 0.5, 0.5);
  private rainPos: Float32Array;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, waterY: number, worldHalf: number) {
    this.scene = scene;
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2);
    scene.add(this.sun, this.sun.target, this.hemi);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), makeSkyMaterial());
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    this.water = new THREE.Mesh(waterGeometry(), makeWaterMaterial(worldHalf));
    this.water.position.y = waterY;
    this.water.frustumCulled = false;
    this.water.renderOrder = 2;
    scene.add(this.water);

    const n = 900;
    this.rainPos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 44, y = Math.random() * 22, z = (Math.random() - 0.5) * 44;
      this.rainPos.set([x, y, z, x + 0.06, y + 0.75, z + 0.04], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uTime: U.uTime, uK: { value: 0 }, uCol: U.uHorizon },
        vertexShader: `uniform float uTime;varying float vA;
          void main(){ vec3 p=position; float top=step(.5,fract(position.y*.0+float(gl_VertexID)*.5)); float base=position.y-top*.75;
            float y=mod(base-uTime*21.-0.0,22.); p.y=y+top*.75; vec3 w=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
            p.x=mod(position.x-w.x+22.,44.)-22.; p.z=mod(position.z-w.z+22.,44.)-22.;
            vec4 mv=viewMatrix*vec4(w+p,1.); vA=smoothstep(26.,8.,length(mv.xyz)); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform float uK;uniform vec3 uCol;varying float vA;void main(){ gl_FragColor=vec4(uCol*1.15+.12,vA*uK*.42); }`,
      }),
    );
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.rain.renderOrder = 6;
    scene.add(this.rain);
    this.apply();
  }

  setWeather(w: Weather, instant = false) {
    this.weather = w;
    this.weatherT = 140 + Math.random() * 200;
    if (instant) {
      this.rainK = w === 'rain' ? 1 : 0;
      this.wet = w === 'rain' ? 1 : 0;
      this.cloud = w === 'clear' ? 0.32 : w === 'fog' ? 0.6 : w === 'clouds' ? 0.62 : 0.92;
      this.fogK = w === 'fog' ? 1 : 0;
      this.apply();
    }
  }

  update(dt: number, cam: THREE.Camera, freeze = false) {
    U.uTime.value += dt;
    if (!freeze) this.hour = (this.hour + dt * this.rate) % 24;
    this.weatherT -= dt;
    if (this.weatherT < 0) {
      const r = Math.random();
      this.setWeather(r < 0.52 ? 'clear' : r < 0.78 ? 'clouds' : r < 0.93 ? 'rain' : 'fog');
    }
    const w = this.weather;
    this.rainK = damp(this.rainK, w === 'rain' ? 1 : 0, 0.35, dt);
    this.wet = damp(this.wet, w === 'rain' ? 1 : 0, w === 'rain' ? 0.12 : 0.03, dt);
    this.cloud = damp(this.cloud, w === 'clear' ? 0.32 : w === 'fog' ? 0.6 : w === 'clouds' ? 0.62 : 0.92, 0.12, dt);
    this.fogK = damp(this.fogK, w === 'fog' ? 1 : 0, 0.15, dt);
    this.apply();
    cam.getWorldPosition(v3);
    this.sky.position.copy(v3);
    this.water.position.x = Math.round(v3.x / 20) * 20;
    this.water.position.z = Math.round(v3.z / 20) * 20;
    this.rain.visible = this.rainK > 0.02;
    this.rain.position.set(v3.x, v3.y - 9, v3.z);
    (this.rain.material as THREE.ShaderMaterial).uniforms.uK.value = this.rainK;
  }

  /** Пересчитывает все цвета для текущего часа. */
  apply() {
    const h = this.hour;
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (h - a.h) / (b.h - a.h));
    const ca = C[i], cb = C[i + 1];
    const grey = clamp01((this.cloud - 0.4) / 0.6);
    const nightK = lerp(a.night, b.night, t);
    const mixc = (out: THREE.Color, k: 'zenith' | 'horizon' | 'glow' | 'sun' | 'amb' | 'ground') => out.copy(ca[k]).lerp(cb[k], t);
    mixc(U.uZenith.value, 'zenith');
    mixc(U.uHorizon.value, 'horizon');
    mixc(U.uGlow.value, 'glow').multiplyScalar(1 - grey * 0.85);
    // облачность гасит насыщенность неба
    tmp.set(nightK > 0.6 ? '#1a2130' : '#8f9aa6');
    U.uZenith.value.lerp(tmp, grey * 0.72);
    tmp.set(nightK > 0.6 ? '#2a3342' : '#b7c0c6');
    U.uHorizon.value.lerp(tmp, grey * 0.72);

    // путь солнца: восход на востоке (+x), полдень на юге (+z), закат на западе
    const day = (h - 5.4) / (20.4 - 5.4);
    const isDay = day > 0 && day < 1;
    const ang = isDay ? day * Math.PI : (((h + 24 - 20.4) % 24) / 9) * Math.PI;
    const el = Math.sin(ang);
    this.sunDir.set(Math.cos(ang) * 0.92, Math.max(el * 0.82, 0.075), 0.32 + el * 0.32).normalize();
    // на границе дня и ночи источник тухнет, чтобы смена солнца на луну не «прыгала»
    const edge = smooth(0, 0.07, isDay ? Math.min(day, 1 - day) : Math.min(ang, Math.PI - ang) / Math.PI);
    U.uSunDir.value.copy(this.sunDir);
    mixc(this.sun.color, 'sun');
    this.sun.intensity = lerp(a.sunI, b.sunI, t) * (1 - grey * 0.8) * (0.15 + 0.85 * edge);
    U.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.32);
    mixc(this.hemi.color, 'amb');
    mixc(this.hemi.groundColor, 'ground');
    this.hemi.intensity = lerp(a.ambI, b.ambI, t) * (1 + grey * 0.35);
    U.uGroundCol.value.copy(this.hemi.groundColor).multiplyScalar(0.32 + 0.2 * (1 - nightK));
    U.uNight.value = clamp01(nightK + grey * 0.12);
    U.uLit.value = lerp(a.lit, b.lit, t);
    U.uSkyK.value = lerp(a.k, b.k, t);
    U.uFogDen.value = (lerp(a.fog, b.fog, t) * 0.62 * (1 + this.rainK * 1.3) + this.fogK * 0.0065) * this.fogScale;
    U.uWet.value = this.wet;
    U.uCloud.value = this.cloud;
    U.uStars.value = smooth(0.6, 1, nightK) * (1 - grey);
    U.uCloudCol.value.copy(this.sun.color).lerp(U.uHorizon.value, 0.45).multiplyScalar(isDay ? 1.05 : 0.42);
  }

  /** Держит карту теней вокруг точки и привязывает её к текселям, чтобы тени не дрожали. */
  followShadow(x: number, y: number, z: number, radius: number) {
    const s = this.sun.shadow.camera;
    const size = this.sun.shadow.mapSize.x;
    if (s.right !== radius) {
      s.left = s.bottom = -radius;
      s.right = s.top = radius;
      s.near = 1;
      s.far = 420;
      s.updateProjectionMatrix();
    }
    const texel = (radius * 2) / size;
    const d = this.sunDir;
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize();
    const up = d.clone().cross(right);
    const c = new THREE.Vector3(x, y, z);
    const r = Math.round(c.dot(right) / texel) * texel, u = Math.round(c.dot(up) / texel) * texel, f = c.dot(d);
    c.set(0, 0, 0).addScaledVector(right, r).addScaledVector(up, u).addScaledVector(d, f);
    this.sun.target.position.copy(c);
    this.sun.position.copy(c).addScaledVector(d, 200);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  get isNight() { return U.uNight.value > 0.5; }
  get clock() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m - (m % 5)).padStart(2, '0')}`;
  }
}

function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: sharedUniforms({ uCloud: U.uCloud, uCloudCol: U.uCloudCol, uStars: U.uStars }),
    vertexShader: `varying vec3 vD;void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*400.,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vD;uniform float uCloud,uStars;uniform vec3 uCloudCol;
      ${GLSL_COMMON}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.07+vec2(13.1,7.7);a*=.5;}return s;}
      void main(){
        vec3 d=normalize(vD);
        vec3 c=skyCol(d);
        // звёзды
        if(uStars>.01&&d.y>0.){ vec2 q=d.xz/(d.y+.35)*46.; vec2 id=floor(q); float h=h21(id);
          vec2 o=fract(q)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;
          float st=step(.86,h)*smoothstep(.09,.0,length(o))*(.5+.5*sin(uTime*2.+h*60.)); c+=vec3(.9,.95,1.)*st*uStars*smoothstep(0.,.3,d.y)*1.4; }
        // диск солнца или луны
        float s=max(dot(d,uSunDir),0.);
        c+=mix(uSunCol*vec3(5.,4.2,3.2)*smoothstep(.99925,.9996,s),vec3(.95,.97,1.)*1.5*smoothstep(.99955,.9997,s),uNight)*(1.-smoothstep(.6,.95,uCloud));
        // облака
        if(d.y>.005){ vec2 uv=d.xz/(d.y+.13)*.72; float t=uTime*.0042;
          float n=fbm(uv+vec2(t,t*.4)); float n2=fbm(uv*2.6+vec2(-t*1.7,t)+n);
          float dens=smoothstep(1.-uCloud-.10,1.-uCloud+.34,n*.72+n2*.34);
          float lit=fbm(uv+uSunDir.xz*.10+vec2(t,t*.4));
          vec3 cc=mix(uCloudCol*1.12,mix(uHorizon,uZenith,.5)*.72,smoothstep(.3,.75,lit)*.75);
          cc+=uGlow*pow(s,4.)*.7;
          c=mix(c,cc,dens*smoothstep(.0,.16,d.y)*.88); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Кольцевая сетка воды: мелкая у камеры, крупная к горизонту. */
function waterGeometry() {
  const rings = [0, 6, 13, 22, 34, 50, 72, 104, 150, 220, 330, 520, 900, 1700, 3400];
  const seg = 48;
  const pos: number[] = [], idx: number[] = [];
  for (const r of rings) for (let i = 0; i < seg; i++) pos.push(Math.cos((i / seg) * TAU) * r, 0, Math.sin((i / seg) * TAU) * r);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) {
    const a = k * seg + i, b = k * seg + ((i + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function makeWaterMaterial(half: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: sharedUniforms({ uHeight: U.uHeight, uHalf: { value: half } }),
    vertexShader: `varying vec3 vW;uniform float uTime;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); float d=distance(w.xz,cameraPosition.xz); float a=1.-smoothstep(60.,260.,d);
        w.y+=a*(sin(w.x*.21+uTime*1.1)*.07+sin(w.z*.27-uTime*.9+w.x*.08)*.07); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW;uniform sampler2D uHeight;uniform float uHalf;
      ${GLSL_COMMON}
      vec2 grad(vec2 p,float t){ float e=.35; float a=vnoise(p+t),b=vnoise(p+vec2(e,0.)+t),c=vnoise(p+vec2(0.,e)+t); return vec2(b-a,c-a)/e; }
      void main(){
        vec3 V=normalize(vW-cameraPosition); float d=distance(vW,cameraPosition);
        vec2 uv=vW.xz/(2.*uHalf)+.5; float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
        float h=mix(-14.,texture2D(uHeight,uv).r,inside);
        float depth=max(vW.y-h,0.);
        float far=smoothstep(60.,700.,d);
        float nr=1.-smoothstep(20.,150.,d);
        vec2 g=grad(vW.xz*.42,uTime*.5)*.10+grad(vW.zx*1.35,-uTime*.8)*.075*(1.-far)+grad(vW.xz*3.7,uTime*1.4)*.055*nr+grad(vW.xz*.09,uTime*.12)*.16;
        vec3 N=normalize(vec3(-g.x,1.,-g.y)); N=normalize(mix(N,vec3(0.,1.,0.),far*.55));
        float nv=max(dot(-V,N),0.); float fr=.03+.97*pow(1.-nv,4.6);
        vec3 deep=mix(vec3(.010,.105,.150),vec3(.004,.018,.036),uNight), sh=mix(vec3(.10,.52,.50),vec3(.012,.055,.075),uNight);
        vec3 body=mix(sh,deep,1.-exp(-depth*.34))*(.55+.9*max(uSunDir.y,0.)+.25*uNight);
        vec3 R=reflect(V,N); R.y=abs(R.y);
        vec3 c=mix(body,skyCol(R),min(fr,.86));
        c+=uSunCol*pow(max(dot(R,uSunDir),0.),mix(190.,60.,far))*mix(3.2,1.5,far);
        // пена у берега
        float w=sin(depth*3.4-uTime*1.15+vnoise(vW.xz*.23)*5.)*.5+.5;
        float foam=smoothstep(1.7,.0,depth)*smoothstep(.55,.95,w*.75+vnoise(vW.xz*2.1+uTime*.3)*.5);
        foam=max(foam,smoothstep(.34,.0,depth)*(.55+.45*vnoise(vW.xz*3.+uTime*.6)));
        c=mix(c,mix(vec3(.95,.98,.97),vec3(.22,.28,.38),uNight)*(.55+.45*max(uSunDir.y*1.6,0.)+.1),foam*.85);
        c=fogged(c,vW);
        float a=mix(1.,smoothstep(.0,.55,depth)*.35+.65*smoothstep(.1,3.2,depth)+foam*.5,inside);
        gl_FragColor=vec4(c,clamp(a,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
