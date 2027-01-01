// Листва: загрузка веток и материалы. Ветер качает кроны, солнце просвечивает листья насквозь.
import * as THREE from 'three';
import aUrl from '../assets/flora/flora-a.webp';
import cUrl from '../assets/flora/flora-c.webp';
import { LEAF, LEAVES } from './flora';
import { GFX, U, patch } from './materials';

const SRC = 512, COLS = 4;
const image = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('flora')); i.src = url; });
/** Раскладывает лист веток по слоям. Уменьшенные копии считаются здесь: доля непрозрачного сохраняется, и кроны вдали не редеют. */
export async function loadLeaves(size: number, anisotropy: number) {
  const [ic, ia] = await Promise.all([image(cUrl), image(aUrl)]), cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high';
  const lv = Math.log2(size) + 1, mips: { data: Uint8Array; width: number; height: number }[] = []; for (let m = 0, s = size; m < lv; m++, s >>= 1) mips.push({ data: new Uint8Array(s * s * 4 * LEAVES), width: s, height: s });
  const read = (im: HTMLImageElement, i: number) => { c.setTransform(1, 0, 0, -1, 0, size); c.clearRect(0, 0, size, size); c.drawImage(im, (i % COLS) * SRC, Math.floor(i / COLS) * SRC, SRC, SRC, 0, 0, size, size); return c.getImageData(0, 0, size, size).data; };
  const CUT = 115;
  for (let i = 0; i < LEAVES; i++) {
    const C = read(ic, i), base = mips[0].data, o0 = i * size * size * 4; for (let q = 0; q < size * size * 4; q++) base[o0 + q] = C[q]; const A = read(ia, i); let cover = 0; for (let q = 0; q < size * size; q++) { const a = A[q * 4 + 1]; base[o0 + q * 4 + 3] = a; if (a > CUT) cover++; } cover /= size * size;
    for (let m = 1, s = size >> 1; m < lv; m++, s >>= 1) {
      const S = mips[m - 1].data, D = mips[m].data, w = s * 2, so = i * w * w * 4, to = i * s * s * 4, hist = new Uint32Array(256);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = so + (y * 2 * w + x * 2) * 4, b = a + w * 4, d = to + (y * s + x) * 4, wa = S[a + 3] + 8, wb = S[a + 7] + 8, wc = S[b + 3] + 8, wd = S[b + 7] + 8, W = wa + wb + wc + wd; for (let k = 0; k < 3; k++) D[d + k] = (S[a + k] * wa + S[a + 4 + k] * wb + S[b + k] * wc + S[b + 4 + k] * wd) / W; const al = Math.round((S[a + 3] + S[a + 7] + S[b + 3] + S[b + 7]) / 4); D[d + 3] = al; hist[al]++; }
      // порог, при котором закрыта та же доля клетки, переводим в CUT
      if (cover < 0.995 && m < lv - 2) { let n = 0, t = 255; while (t > 1 && n < cover * s * s) n += hist[t--]; const k = CUT / Math.max(t, 1); if (k > 1) for (let q = to + 3; q < to + s * s * 4; q += 4) D[q] = Math.min(255, D[q] * k); }
    }
    if (i % 3 === 2) await new Promise((r) => setTimeout(r));
  }
  // CompressedArrayTexture здесь — единственный способ three.js принять готовые уменьшенные копии массива; сами данные обычные RGBA
  const t = new THREE.CompressedArrayTexture(mips as unknown as THREE.CompressedArrayTexture['mipmaps'], size, size, LEAVES, THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat, THREE.UnsignedByteType); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = anisotropy; t.needsUpdate = true; U.uLeaf.value = t;
}

const VERT_HEAD = 'attribute vec4 aL;attribute vec4 aC;flat varying vec2 vL;varying vec2 vTuv;varying vec3 vT;varying vec3 vPet;';
/** Качание: ствол гнётся чуть-чуть, концы веток — сильнее, листья дрожат. */
const SWAY = `{ vec3 iw=vec3(0.);
  #ifdef USE_INSTANCING
  iw=instanceMatrix[3].xyz;
  #endif
  float ph=iw.x*.13+iw.z*.17, s=aL.z/255., g=.55+.45*sin(uTime*.33+iw.x*.011+iw.z*.014);
  transformed.x+=(sin(uTime*1.15+ph)+.5*sin(uTime*2.6+ph*1.7+position.y*.5))*s*.10*g;
  transformed.z+=(cos(uTime*.97+ph*1.3)+.5*sin(uTime*2.1+position.x*.6+ph))*s*.075*g;
  transformed+=normal*sin(uTime*4.3+position.x*5.+position.z*7.+ph)*s*.02*g; }`;

export function makeFloraMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), cover = GFX.level > 0; m.alphaToCoverage = cover;
  return patch(m, {
    key: 'flora' + (cover ? 'c' : ''), noFlip: true, replaceColor: true, uniforms: { uLeaf: U.uLeaf, uPhoto: U.uPhoto, uFocus: U.uFocus },
    vertHead: VERT_HEAD,
    vertBegin: `vL=aL.xy; vTuv=uv; vT=aC.rgb*(aL.y>.5?1.85:1.35); vPet=vec3(1.);
      #ifdef USE_INSTANCING_COLOR
      if(aL.y>.5){ if(abs(aL.x-${LEAF.bougain}.)<.5) vPet=instanceColor; else vT*=instanceColor; }
      #endif
      ${SWAY}`,
    fragHead: 'uniform highp sampler2DArray uLeaf,uPhoto;flat varying vec2 vL;varying vec2 vTuv;varying vec3 vT;varying vec3 vPet;float gCov=1.;uniform vec4 uFocus;'
      // крона между камерой и героем не закрывает дорогу: тают только ветки выше головы и рядом с лучом взгляда
      + 'float veil(){ if(uFocus.w<.5) return 1.; vec3 f=uFocus.xyz-cameraPosition,r=vWPos-cameraPosition; float L=length(f),k=dot(r,f)/L; return 1.-.9*(1.-smoothstep(.55,1.,k/L))*(1.-smoothstep(.45,.85,length(r-f/L*k)/max(k,.05)))*smoothstep(.2,1.2,vWPos.y-uFocus.y); }',
    fragColor: `{ vec2 gx=dFdx(vTuv),gy=dFdy(vTuv); vec3 c;
        if(vL.y<.5) c=textureGrad(uPhoto,vec3(vTuv,vL.x),gx,gy).rgb*3.333;
        else { vec4 t=textureGrad(uLeaf,vec3(vTuv,vL.x),gx,gy); ${cover ? 'float a=clamp((t.a-.45)/max(fwidth(t.a),.04)+.5,0.,1.)*veil(); if(a<.06) discard; gCov=a;' : 'if(t.a<.45||fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>veil()) discard;'} c=t.rgb;
          // цвет прицветников бугенвиллеи у каждого куста свой
          if(abs(vL.x-${LEAF.bougain}.)<.5) c=mix(c,t.r*vPet*1.1,smoothstep(.05,.18,t.r-t.g*1.5)); }
        diffuseColor.rgb*=c*vT; }`,
    fragOut: `if(vL.y>.5){ float sd=dot(N,uSunDir), back=pow(max(dot(V,uSunDir),0.),3.), day=1.-uNight; vec3 thr=diffuseColor.rgb*vec3(1.35,1.22,.55);
        // лист просвечивает: свет сзади и на теневой стороне кроны
        outgoingLight+=thr*uSunCol*(back*.60+max(-sd,0.)*.24+.05)*gSh*day; vec3 H=normalize(uSunDir-V); outgoingLight+=uSunCol*pow(max(dot(N,H),0.),18.)*.035*gSh*day; }`,
    fragEnd: cover ? 'gl_FragColor.a=gCov;' : undefined,
  });
}
/** Глубина для теней: дырявая, поэтому под деревом светлые пятна. */
export function makeFloraDepth(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLeaf = U.uLeaf; s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${VERT_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=aL.xy;vTuv=uv;${SWAY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uLeaf;flat varying vec2 vL;varying vec2 vTuv;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vL.y>.5&&texture(uLeaf,vec3(vTuv,vL.x)).a<.45) discard;');
  };
  m.customProgramCacheKey = () => 'priboy-floradepth'; return m;
}
