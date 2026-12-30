// Солнце, луна, небо, погода, дождь и море. Время суток — непрерывная функция часа: высота солнца задаёт
// его цвет, цвет неба и облаков, яркость теней, фонари и окна.
import * as THREE from 'three';
import { GLSL_COMMON, U, sharedUniforms } from './materials';
import { atmoCPU, transmit, type SkyMap, type SkyState, type V3 } from './sky';
import { clamp01, damp, lerp, smooth, TAU } from '../core/math';

export type Weather = 'clear' | 'clouds' | 'rain' | 'fog';
const v3 = new THREE.Vector3();
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Доля светящихся окон по часам. */
const LIT: [number, number][] = [[0, 0.24], [3, 0.1], [5.5, 0.14], [7, 0.34], [8.5, 0.12], [12, 0.05], [17, 0.12], [19.4, 0.4], [21, 0.66], [22.6, 0.5], [24, 0.24]];
const curve = (K: [number, number][], h: number) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= h) i++; return lerp(K[i][1], K[i + 1][1], clamp01((h - K[i][0]) / (K[i + 1][0] - K[i][0]))); };

export interface Light extends Omit<SkyState, 'time'> { /** куда светит главный источник: солнце или луна */ dir: THREE.Vector3; color: V3; power: number; lamps: number; lit: number; el: number }

/** Всё освещение для часа h. cloud 0…1 — облачность, storm 0…1 — дождевые тучи. */
export function skyAt(h: number, cloud: number, storm = 0): Light {
  const D0 = 5.4, D1 = 20.4, isDay = h > D0 && h < D1, k = isDay ? (h - D0) / (D1 - D0) : ((h + 24 - D1) % 24) / (24 - D1 + D0), s = Math.sin(k * Math.PI);
  // у горизонта солнце задерживается: закат и синие сумерки длятся дольше
  const el = isDay ? 0.8 * s ** 1.3 : -0.6 * s ** 1.2, az = isDay ? lerp(-1.3, 1.08, k) : lerp(1.08, TAU - 1.3, k), ce = Math.sqrt(1 - el * el);
  const sun = new THREE.Vector3(-Math.sin(az) * ce, el, Math.cos(az) * ce);
  const mk = ((h + 24 - 19.6) % 24) / 11, me = 0.2 + 0.5 * Math.sin(clamp01(mk) * Math.PI), ma = lerp(-1.05, 0.95, clamp01(mk)), mc = Math.sqrt(1 - me * me), moon = new THREE.Vector3(-Math.sin(ma) * mc, me, Math.cos(ma) * mc);
  const night = smooth(-0.02, -0.17, el), lamps = smooth(0.055, -0.045, el), grey = clamp01((cloud - 0.45) / 0.55);
  // глаз привыкает к сумеркам: небо тускнеет медленнее, чем на самом деле
  const gain = Math.exp(curve([[-0.6, 2.2], [-0.17, 2.1], [-0.075, 1.45], [-0.02, 0.8], [0.03, 0.3], [0.12, -0.05], [0.3, -0.35], [0.8, -0.45]], el)) * (1 - storm * 0.42);
  const t = transmit(el), up = smooth(-0.03, 0.02, el), sunPow = lerp(6.4, 4.9, smooth(0.05, 0.5, el)) * lerp(1.9, 1, smooth(0, 0.3, el)), moonPow = 0.95 * smooth(-0.045, -0.12, el) * smooth(0, 0.08, mk) * smooth(1, 0.92, mk);
  const shade = (1 - grey * 0.62) * (1 - storm * 0.75), day = el > -0.035;
  const warm: V3 = [t[0], lerp(t[1], t[1] * 0.96, 1), t[2]], color: V3 = day ? warm : [0.56, 0.7, 1], power = day ? sunPow * up * shade : moonPow * shade;
  return { sun, moon, gain, night, cloud, storm, sunLit: t.map((x) => x * sunPow * 0.62 * (0.35 + 0.65 * up)) as V3, moonLit: night * smooth(0, 0.1, mk), dir: day ? sun.clone() : moon.clone(), color, power, lamps: clamp01(lamps + storm * 0.25 * (1 - lamps)), lit: curve(LIT, h), el };
}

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
  cloud = 0.36;
  rainK = 0;
  private fogK = 0;
  private weatherT = 200;
  fogScale = 1;
  sunDir = new THREE.Vector3(0.5, 0.5, 0.5);
  /** Текущий свет: им пользуются карта неба, дальние тени и обработка кадра. */
  now: Light;
  private rainPos: Float32Array;
  private baseT = 0;

  constructor(scene: THREE.Scene, waterY: number, worldHalf: number) {
    this.now = skyAt(this.hour, this.cloud);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    scene.add(this.sun, this.sun.target, this.hemi);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), makeSkyMaterial());
    this.sky.frustumCulled = false;
    // небо рисуется после всей непрозрачной сцены: закрытые домами точки не считаются
    this.sky.renderOrder = 3;
    scene.add(this.sky);

    this.water = new THREE.Mesh(waterGeometry(), makeWaterMaterial(worldHalf));
    this.water.position.y = waterY;
    this.water.frustumCulled = false;
    this.water.renderOrder = 2;
    scene.add(this.water);

    const n = 1100;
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
          void main(){ vec3 p=position; float top=step(.5,fract(float(gl_VertexID)*.5)); float base=position.y-top*.75;
            float y=mod(base-uTime*21.,22.); p.y=y+top*.75; vec3 w=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
            p.x=mod(position.x-w.x+22.,44.)-22.; p.z=mod(position.z-w.z+22.,44.)-22.;
            vec4 mv=viewMatrix*vec4(w+p,1.); vA=smoothstep(26.,8.,length(mv.xyz)); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform float uK;uniform vec3 uCol;varying float vA;void main(){ gl_FragColor=vec4(uCol*1.15+.10,vA*uK*.42); }`,
      }),
    );
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.rain.renderOrder = 6;
    scene.add(this.rain);
    this.apply(true);
  }

  setWeather(w: Weather, instant = false) {
    this.weather = w;
    this.weatherT = 140 + Math.random() * 200;
    if (instant) {
      this.rainK = w === 'rain' ? 1 : 0;
      this.wet = w === 'rain' ? 1 : 0;
      this.cloud = CLOUD[w];
      this.fogK = w === 'fog' ? 1 : 0;
      this.apply(true);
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
    this.cloud = damp(this.cloud, CLOUD[w], 0.12, dt);
    this.fogK = damp(this.fogK, w === 'fog' ? 1 : 0, 0.15, dt);
    this.baseT -= dt;
    this.apply(this.baseT < 0);
    cam.getWorldPosition(v3);
    this.sky.position.copy(v3);
    this.water.position.x = Math.round(v3.x / 20) * 20;
    this.water.position.z = Math.round(v3.z / 20) * 20;
    this.rain.visible = this.rainK > 0.02;
    this.rain.position.set(v3.x, v3.y - 9, v3.z);
    (this.rain.material as THREE.ShaderMaterial).uniforms.uK.value = this.rainK;
  }

  /** Обновляет карту неба: по кусочку за кадр, а при скачке времени — целиком. */
  renderSky(r: THREE.WebGLRenderer, map: SkyMap, dt: number, force = false) { map.update(r, { ...this.now, time: U.uTime.value }, dt, force); }

  /** Пересчитывает свет для текущего часа. base — заодно и опорные цвета неба (их хватает обновлять несколько раз в секунду). */
  apply(base = true) {
    const n = (this.now = skyAt(this.hour, this.cloud, this.rainK));
    if (Math.abs(n.sun.y - this.sunDir.y) > 0.05) base = true;
    this.sunDir.copy(n.dir);
    U.uSunDir.value.copy(n.dir);
    U.uRealSun.value.copy(n.sun);
    U.uMoonDir.value.copy(n.moon);
    this.sun.color.setRGB(...n.color);
    this.sun.intensity = n.power;
    U.uSunCol.value.setRGB(...n.color).multiplyScalar(n.power * 0.3);
    U.uNight.value = n.lamps;
    U.uDark.value = n.night;
    U.uLit.value = n.lit;
    U.uWet.value = this.wet;
    U.uCloud.value = this.cloud;
    U.uStars.value = n.night * (1 - clamp01((this.cloud - 0.5) * 2.4));
    if (base) {
      this.baseT = 0.2;
      const s: V3 = [n.sun.x, n.sun.y, n.sun.z], l = Math.hypot(n.sun.x, n.sun.z) || 1, sx = n.sun.x / l, sz = n.sun.z / l, grey = clamp01((this.cloud - 0.45) / 0.55), k = n.night;
      const at = (d: V3): V3 => { const c = atmoCPU(d, s).map((x) => x * n.gain), q = 1 + (c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722) * 0.62; return c.map((x) => x / q) as V3; };
      const zen = at([-sx * 0.2, 1, -sz * 0.2]), a = at([sx, 0.09, sz]), b = at([-sx, 0.09, -sz]), c = at([sz, 0.09, -sx]);
      let hor = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] * 2) / 4) as V3;
      const gz = (zen[0] + zen[1] + zen[2]) / 3, gh = (hor[0] + hor[1] + hor[2]) / 3; let z = lerp3(zen, [gh * 0.8, gh * 0.84, gh * 0.9], grey * 0.75); hor = lerp3(hor, [gh * 0.92, gh * 0.95, gh], grey * 0.7); void gz;
      z = [z[0] + k * 0.006, z[1] + k * 0.012, z[2] + k * 0.032]; hor = [hor[0] + k * 0.062, hor[1] + k * 0.058, hor[2] + k * 0.082];
      U.uZenith.value.setRGB(...z); U.uHorizon.value.setRGB(...hor);
      U.uGlow.value.setRGB(Math.max(0, a[0] - b[0]), Math.max(0, a[1] - b[1]), Math.max(0, a[2] - b[2])).multiplyScalar(1 - grey * 0.8);
      // свет, отражённый от земли: солнце на асфальте и траве, ночью — фонари
      const g = Math.max(0, n.dir.y) * n.power * 0.066; U.uGroundCol.value.setRGB(n.color[0] * g + hor[0] * 0.16 + n.lamps * 0.012, n.color[1] * g * 0.92 + hor[1] * 0.15 + n.lamps * 0.008, n.color[2] * g * 0.8 + hor[2] * 0.14 + n.lamps * 0.005);
      this.hemi.color.setRGB((z[0] + hor[0]) * 0.5, (z[1] + hor[1]) * 0.5, (z[2] + hor[2]) * 0.5); this.hemi.groundColor.copy(U.uGroundCol.value); this.hemi.intensity = Math.PI;
    }
    U.uFogDen.value = (0.00062 + 0.00042 * smooth(7.5, 5.5, this.hour) * smooth(3.5, 5, this.hour) + 0.00016 * n.night + this.rainK * 0.0011 + this.fogK * 0.0072) * this.fogScale;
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
    const d = shadowDir(this.sunDir);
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
const CLOUD: Record<Weather, number> = { clear: 0.36, clouds: 0.62, rain: 0.94, fog: 0.66 };
/** Направление света для теней: у самого горизонта слегка приподнято, иначе тени уходят в бесконечность. */
export function shadowDir(d: THREE.Vector3): THREE.Vector3 { const y = Math.max(d.y, 0.09), k = Math.sqrt((1 - y * y) / Math.max(1e-6, d.x * d.x + d.z * d.z)); return new THREE.Vector3(d.x * k, y, d.z * k); }

function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: sharedUniforms({ uStars: U.uStars, uMoonDir: U.uMoonDir, uRealSun: U.uRealSun, uDark: U.uDark }),
    vertexShader: `varying vec3 vD;void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*400.,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vD;uniform float uStars,uDark;uniform vec3 uMoonDir,uRealSun;
      ${GLSL_COMMON}
      void main(){
        vec3 d=normalize(vD); vec4 p=texture2D(uPano,hemiUV(d)); vec3 c=panoDec(p.rgb); float T=smoothstep(.15,.95,p.a);
        // звёзды мерцают и не видны сквозь облака
        if(uStars>.01&&d.y>0.){ vec3 a=abs(d); vec2 q=(a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x+7.:d.xy/a.z+13.)*52.; vec2 id=floor(q); float h=h21(id);
          vec2 o=fract(q)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.7; float b=fract(h*57.); float r=length(o);
          float st=step(.80,h)*(smoothstep(.075,.0,r)*(.35+1.6*b*b*b)+smoothstep(.3,.0,r)*.05*b*b)*(.72+.28*sin(uTime*(1.5+3.*b)+h*60.));
          c+=mix(vec3(.75,.86,1.),vec3(1.,.86,.70),step(.7,fract(h*91.)))*st*uStars*T*smoothstep(.02,.30,d.y)*1.5; }
        // солнце: ослепительный диск и ореол
        float s=max(dot(d,uRealSun),0.); vec3 sc=uSunCol/max(max(uSunCol.r,max(uSunCol.g,uSunCol.b)),.001);
        if(uDark<.5){ c+=sc*(smoothstep(.99988,.99994,s)*34.+pow(s,2600.)*3.2+pow(s,260.)*.30)*p.a*p.a*smoothstep(-.035,.0,uRealSun.y)*(1.-uDark*2.); }
        // луна с тенями морей и мягким сиянием
        if(uDark>.02){ float m=dot(d,uMoonDir); if(m>.99){ vec3 ux=normalize(cross(uMoonDir,vec3(0.,1.,0.))), uy=cross(ux,uMoonDir); vec2 q=vec2(dot(d,ux),dot(d,uy))/.0195; float r=length(q); float disk=smoothstep(1.,.93,r); float sea=vnoise(q*1.9+4.)*.6+vnoise(q*4.3+9.)*.4; float ph=smoothstep(-.35,.45,q.x*.75+q.y*.25+.62*sqrt(max(1.-r*r,0.))); c=mix(c,vec3(1.75,1.8,1.9)*(1.05-.55*smoothstep(.42,.66,sea))*(.06+.94*ph)*(1.-.25*r*r),disk*uDark*T); }
          c+=vec3(.55,.68,1.)*(pow(max(m,0.),900.)*.38+pow(max(m,0.),46.)*.050)*uDark*p.a; }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Кольцевая сетка воды: мелкая у камеры, крупная к горизонту. */
function waterGeometry() {
  const rings = [0, 6, 13, 22, 34, 50, 72, 104, 150, 220, 330, 520, 900, 1700, 3400, 9000];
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

/** Рельеф ряби: сумма бегущих волн, повторяется без швов. RG — наклон, B — высота. */
function waveTexture(): THREE.DataTexture {
  const n = 256, H = new Float32Array(n * n), W: [number, number, number, number][] = []; let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i++) { const f = 3 + r() ** 1.6 * 30, a = -0.9 + (r() - 0.5) * 2.6; W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * TAU, 1 / (f + 2) ** 1.05]); }
  const S = new Float32Array(n), C = new Float32Array(n); for (let i = 0; i < n; i++) { S[i] = Math.sin((i / n) * TAU); C[i] = Math.cos((i / n) * TAU); } void C;
  for (const [fx, fy, p, a] of W) { const ph = Math.round((p / TAU) * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const s = S[(((fx * x + fy * y + ph) % n) + n) % n]; H[y * n + x] += a * (1 - Math.abs(s)) ** 1.4; } }
  const d = new Uint8Array(n * n * 4); let mn = 9, mx = -9; for (const h of H) { mn = Math.min(mn, h); mx = Math.max(mx, h); } const k = 1 / (mx - mn), at = (x: number, y: number) => H[((y + n) % n) * n + ((x + n) % n)] * k;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, gx = (at(x + 1, y) - at(x - 1, y)) * 7, gy = (at(x, y + 1) - at(x, y - 1)) * 7; d[o] = Math.max(0, Math.min(255, 128 + gx * 127)); d[o + 1] = Math.max(0, Math.min(255, 128 + gy * 127)); d[o + 2] = (at(x, y) - mn * k) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

function makeWaterMaterial(half: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: sharedUniforms({ uHeight: U.uHeight, uHalf: { value: half }, uWave: { value: waveTexture() }, uDark: U.uDark }),
    vertexShader: `varying vec3 vW;uniform float uTime;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); float d=distance(w.xz,cameraPosition.xz); float a=1.-smoothstep(60.,260.,d);
        w.y+=a*(sin(w.x*.21+uTime*1.1)*.07+sin(w.z*.27-uTime*.9+w.x*.08)*.07); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW;uniform sampler2D uHeight,uWave;uniform float uHalf,uDark;
      ${GLSL_COMMON}
      void main(){
        vec3 V=normalize(vW-cameraPosition); float d=distance(vW,cameraPosition);
        vec2 uv=vW.xz/(2.*uHalf)+.5; float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
        float h=mix(-14.,texture2D(uHeight,uv).r,inside), depth=max(vW.y-h,0.);
        vec2 p=vW.xz; float t=uTime;
        vec3 w1=texture2D(uWave,p*.0135+vec2(t*.0075,-t*.0105)).xyz, w2=texture2D(uWave,vec2(p.y,-p.x)*.047+vec2(-t*.016,-t*.021)).xyz, w3=texture2D(uWave,p*.171+vec2(t*.045,-t*.05)).xyz, w0=texture2D(uWave,p*.0031+vec2(-t*.0012,-t*.0022)).xyz;
        float nr=1.-smoothstep(40.,320.,d), calm=.35+.65*smoothstep(.0,3.2,depth);
        vec2 g=((w1.xy-.5)*.62+(w2.xy-.5)*.50*(.35+.65*nr)+(w3.xy-.5)*.42*nr)*calm+(w0.xy-.5)*.34;
        vec3 N=normalize(vec3(-g.x*.62,1.,-g.y*.62));
        float nv=max(dot(-V,N),0.), fr=.02+.98*pow(1.-nv,5.);
        // цвет толщи: бирюза на мелководье, синева на глубине, на просвет волны светлее
        float sunUp=max(uSunDir.y,0.); vec3 amb=panoL(vec3(0.,1.,0.),6.); vec3 li=amb*.85+uSunCol*(.28+.9*sunUp);
        vec3 deep=vec3(.006,.060,.088), sh=vec3(.055,.42,.40); vec3 body=mix(sh,deep,1.-exp(-depth*.36))*li;
        float crest=smoothstep(.45,.95,w1.z*.6+w2.z*.4); body+=vec3(.02,.20,.17)*crest*li*(.35+.65*pow(max(dot(V,uSunDir),0.),2.))*.5;
        vec3 R=reflect(V,N); R.y=abs(R.y)+.012; R=normalize(R);
        float rough=mix(1.2,4.,smoothstep(20.,900.,d)); vec3 c=mix(body,panoL(R,rough),clamp(fr*1.05,0.,.96));
        // дорожка солнца или луны: тысячи отдельных бликов
        float sp=max(dot(R,uSunDir),0.); vec3 sc=mix(uSunCol,vec3(.30,.36,.46),uDark); c+=sc*(pow(sp,mix(900.,160.,smoothstep(10.,700.,d)))*mix(9.,3.2,smoothstep(10.,600.,d))+pow(sp,28.)*.16);
        // пена у берега и на гребнях
        float n1=texture2D(uWave,p*.09+vec2(t*.01,0.)).z, n2=texture2D(uWave,p*.31-vec2(0.,t*.02)).z;
        float wv=sin(depth*3.1-t*1.05+n1*5.)*.5+.5, lace=smoothstep(.35,.75,n1*.55+n2*.55);
        float foam=smoothstep(1.9,.0,depth)*smoothstep(.45,.95,wv)*lace; foam=max(foam,smoothstep(.30,.0,depth)*(.45+.55*lace)); foam+=smoothstep(.80,.97,w1.z*.55+w2.z*.45)*lace*.32*nr*smoothstep(1.,4.,depth);
        c=mix(c,(amb*.9+uSunCol*(.5+1.1*sunUp))*.92,clamp(foam,0.,1.)*.9);
        c=fogged(c,vW);
        float a=mix(1.,smoothstep(.0,.55,depth)*.30+.70*smoothstep(.1,2.8,depth)+foam*.6,inside);
        gl_FragColor=vec4(c,clamp(max(a,fr),0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
