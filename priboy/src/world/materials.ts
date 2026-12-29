// Общие шейдерные блоки: небо, туман, отражения. Все материалы игры делят один набор uniform-ов,
// поэтому смена времени суток и погоды обновляет сразу весь мир.
import * as THREE from 'three';
import { LAYER } from './atlas';

export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uLit: { value: 0.5 },
  uWet: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.6) },
  uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
  uZenith: { value: new THREE.Color(0.2, 0.45, 0.8) },
  uHorizon: { value: new THREE.Color(0.8, 0.85, 0.9) },
  uGlow: { value: new THREE.Color(0.5, 0.3, 0.1) },
  uGroundCol: { value: new THREE.Color(0.2, 0.2, 0.2) },
  uSkyK: { value: 3.0 },
  uFogDen: { value: 0.0012 },
  uCloud: { value: 0.4 },
  uCloudCol: { value: new THREE.Color(1, 1, 1) },
  uStars: { value: 0 },
  uMoonDir: { value: new THREE.Vector3(-0.4, 0.5, -0.6) },
  uAtlas: { value: null as THREE.DataArrayTexture | null },
  uHeight: { value: null as THREE.DataTexture | null },
  /** 1 — предмет стоит в студии: в отражениях видны лампы-полосы вместо неба. */
  uStudio: { value: 0 },
};

/** Виды поверхностей для материала мира (второй байт aData). */
export const KIND = { matte: 0, facade: 1, sign: 2, road: 3, leaf: 4, gloss: 5, lamp: 6, neon: 7, traffic: 8 } as const;

/** Цикл светофора, секунды. Формула одна и та же в шейдере и в логике трафика. */
export const LIGHT_CYCLE = 26;

export const GLSL_COMMON = /* glsl */ `
uniform float uTime, uNight, uLit, uWet, uSkyK, uFogDen;
uniform vec3 uSunDir, uSunCol, uZenith, uHorizon, uGlow, uGroundCol;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 skyCol(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHorizon,uZenith,1.-exp(-h*uSkyK));
  float s=max(dot(d,uSunDir),0.);
  float low=1.-smoothstep(0.,.55,h);
  c+=uGlow*(pow(s,5.)*.45*low+pow(s,36.)*.6);
  return c;
}
/** Условное окружение для отражений: небо, силуэт города на горизонте, земля. */
vec3 envCol(vec3 r){
  vec3 up=skyCol(r);
  float a=atan(r.x,r.z)*9.;
  float sil=.03+.10*h21(vec2(floor(a),3.))+.05*h21(vec2(floor(a*2.7),9.));
  vec3 city=mix(uGroundCol*1.25,uHorizon*.55,.35)+vec3(1.,.7,.35)*uNight*step(.72,h21(floor(vec2(a*6.,r.y*70.))))*.5*step(0.,r.y);
  vec3 c=mix(city,up,smoothstep(sil-.012,sil+.012,r.y));
  return mix(uGroundCol,c,smoothstep(-.12,0.,r.y));
}
vec3 fogged(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float d=length(v);vec3 dir=v/max(d,.001);
  float f=1.-exp(-pow(d*uFogDen,1.35));
  return mix(c,skyCol(normalize(vec3(dir.x,max(dir.y,0.)*.6+.015,dir.z))),f);
}
`;

const SHARED = ['uTime', 'uNight', 'uLit', 'uWet', 'uSunDir', 'uSunCol', 'uZenith', 'uHorizon', 'uGlow', 'uGroundCol', 'uSkyK', 'uFogDen'] as const;
export function sharedUniforms(extra: Record<string, { value: unknown }> = {}) {
  const o: Record<string, { value: unknown }> = {};
  for (const k of SHARED) o[k] = U[k];
  return Object.assign(o, extra);
}

interface PatchOpts {
  key: string;
  uniforms?: Record<string, { value: unknown }>;
  vertHead?: string;
  /** Правка позиции: доступна переменная transformed. */
  vertBegin?: string;
  vertEnd?: string;
  fragHead?: string;
  /** Правка цвета до освещения: доступна diffuseColor. */
  fragColor?: string;
  /** Правка результата: доступны outgoingLight, V (от камеры), N (мировая нормаль). */
  fragOut?: string;
  replaceColor?: boolean;
  /** Не переворачивать нормаль у задних граней (листва). */
  noFlip?: boolean;
}

/** Встраивает в стандартный Lambert туман в цвет неба и собственные блоки. */
export function patch<T extends THREE.Material>(mat: T, o: PatchOpts): T {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, sharedUniforms(o.uniforms));
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;varying vec3 vWN;uniform float uTime;\n${o.vertHead ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vertBegin ?? ''}`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 wp4=vec4(transformed,1.);
          vec3 on=objectNormal;
          #ifdef USE_INSTANCING
            wp4=instanceMatrix*wp4; on=mat3(instanceMatrix)*on;
          #endif
          vWPos=(modelMatrix*wp4).xyz; vWN=mat3(modelMatrix)*on; }
        ${o.vertEnd ?? ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;varying vec3 vWN;\n${GLSL_COMMON}\n${o.fragHead ?? ''}`)
      .replace('#include <color_fragment>', `${o.replaceColor ? '' : '#include <color_fragment>'}\n${o.fragColor ?? ''}`)
      .replace(
        '#include <opaque_fragment>',
        `{ vec3 V=normalize(vWPos-cameraPosition); vec3 N=normalize(vWN);
          ${o.fragOut ?? ''}
          outgoingLight=fogged(outgoingLight,vWPos); }
        #include <opaque_fragment>`,
      );
    if (o.noFlip) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  mat.customProgramCacheKey = () => 'priboy-' + o.key;
  return mat;
}

/** Тональная кривая: плёночный контраст, лёгкая насыщенность, холодные тени и тёплый свет. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 c=max(color,0.)*toneMappingExposure;
    float l=dot(c,vec3(.2126,.7152,.0722));
    float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
    c=max(mix(vec3(l),c,1.12+.24*(1.-(mx-mn)/max(mx,.001))),0.);
    c*=mix(vec3(.95,1.,1.07),vec3(1.03,1.,.965),smoothstep(.02,.6,l));
    c=(c*(2.35*c+.05))/(c*(2.2*c+.62)+.15);
    return clamp(c,0.,1.);
  }`,
);

/** Листва: та же поверхность мира, но с вырезом по альфе и без переворота нормалей у обратной стороны. */
export function makeLeafMaterial(): THREE.MeshLambertMaterial {
  const m = makeWorldMaterial(true);
  m.side = THREE.DoubleSide;
  return m;
}
/** Глубина для теней от листвы. */
export function makeLeafDepth(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAtlas = U.uAtlas;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aData;attribute vec2 aUv;flat varying float vL;varying vec2 vTuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aData.x;vTuv=aUv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uAtlas;flat varying float vL;varying vec2 vTuv;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(texture(uAtlas,vec3(vTuv,vL)).a<.45) discard;');
  };
  m.customProgramCacheKey = () => 'priboy-leafdepth';
  return m;
}

export function makeWorldMaterial(cut = false): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  return patch(m, {
    key: cut ? 'leaf' : 'world',
    noFlip: cut,
    uniforms: { uAtlas: U.uAtlas },
    replaceColor: true,
    vertHead: `attribute vec4 aData;attribute vec2 aUv;flat varying vec4 vData;varying vec2 vTuv;`,
    vertBegin: `
      vData=aData; vTuv=aUv;
      if(aData.w>.5){ float s=aData.w/255.; vec3 q=(modelMatrix*vec4(position,1.)).xyz;
        float w=sin(uTime*1.25+q.x*.09+q.z*.07)+.5*sin(uTime*2.7+q.x*.31+q.y*.2);
        transformed.x+=w*s*.3; transformed.z+=w*s*.18; }`,
    fragHead: `uniform highp sampler2DArray uAtlas;flat varying vec4 vData;varying vec2 vTuv;float gGlass;vec4 gTx;`,
    fragColor: `
      gTx=texture(uAtlas,vec3(vTuv,vData.x)); gGlass=0.;
      ${cut ? 'if(gTx.a<.42) discard;' : ''}
      float kind=vData.y;
      if(kind>.5&&kind<1.5) gGlass=1.-gTx.a;
      diffuseColor.rgb*=gTx.rgb*mix(vColor.rgb,vec3(.8),gGlass);
      if(kind>2.5&&kind<3.5){
        float n=texture(uAtlas,vec3(vWPos.xz*.41,${LAYER.noise}.)).r;
        float n2=texture(uAtlas,vec3(vWPos.xz*.043,${LAYER.noise}.)).r;
        diffuseColor.rgb*=(.5+1.02*n)*(.66+.72*n2);
      } else if(kind<.5){
        float n=texture(uAtlas,vec3(vWPos.xz*.31+vWPos.y*.27,${LAYER.noise}.)).r;
        diffuseColor.rgb*=.8+.42*n;
      }`,
    fragOut: `
      float kind=vData.y;
      if(gGlass>.01){
        vec3 Ng=normalize(N+(vec3(h21(floor(vTuv)+vData.z),h21(floor(vTuv)*1.7+vData.z),h21(floor(vTuv)*2.3))-.5)*.05);
        vec3 R=reflect(V,Ng);
        float fr=.26+.74*pow(1.-max(dot(-V,Ng),0.),3.5);
        vec3 day=mix(outgoingLight*.75,envCol(R),fr);
        day+=uSunCol*pow(max(dot(R,uSunDir),0.),220.)*2.2*(1.-uNight);
        float h=h21(floor(vTuv)+vData.z*7.31), h2=h21(floor(vTuv)*3.1+vData.z*2.17);
        float lit=step(h,uLit)*uNight;
        vec3 tone=mix(vec3(1.,.70,.36),mix(vec3(.62,.84,1.),vec3(1.,.5,.42),step(.93,h2)),step(.78,h2));
        float lum=dot(gTx.rgb,vec3(.33));
        vec3 night=tone*(.28+2.3*lum)*(.65+.5*h2);
        outgoingLight=mix(outgoingLight,mix(day,night+day*.25,lit),gGlass);
      }
      if(kind>1.5&&kind<2.5) outgoingLight+=gTx.rgb*vColor.rgb*(1.-gTx.a)*(uNight*1.5+.12);
      else if(kind>2.5&&kind<3.5){
        if(uWet>.01){
          float pud=smoothstep(.42,.62,vnoise(vWPos.xz*.16)*.7+vnoise(vWPos.xz*.7)*.3);
          vec3 Nw=normalize(vec3((vnoise(vWPos.xz*3.+uTime*2.)-.5)*.08*(1.-pud),1.,(vnoise(vWPos.zx*3.-uTime*2.)-.5)*.08*(1.-pud)));
          vec3 R=reflect(V,Nw); float fr=.04+.96*pow(1.-max(dot(-V,Nw),0.),4.);
          outgoingLight=mix(outgoingLight*mix(1.,.5,uWet),envCol(R),clamp(fr*uWet*(.45+.75*pud),0.,.92));
        } else {
          float g=pow(max(dot(reflect(V,vec3(0.,1.,0.)),uSunDir),0.),14.);
          outgoingLight+=uSunCol*g*.10*(1.-uNight);
        }
      }
      else if(kind>3.5&&kind<4.5){
        float b=pow(max(dot(V,uSunDir),0.),4.);
        outgoingLight+=diffuseColor.rgb*uSunCol*b*.35*(1.-uNight);
      }
      else if(kind>4.5&&kind<5.5){
        vec3 R=reflect(V,N); float fr=.07+.6*pow(1.-max(dot(-V,N),0.),4.);
        outgoingLight=mix(outgoingLight,envCol(R),fr);
        outgoingLight+=uSunCol*pow(max(dot(R,uSunDir),0.),60.)*.5*(1.-uNight);
      }
      else if(kind>5.5&&kind<6.5) outgoingLight+=vColor.rgb*(uNight*3.4+.05);
      else if(kind>6.5&&kind<7.5) outgoingLight=mix(outgoingLight,vColor.rgb*2.6,clamp(uNight*1.1+.25,0.,1.)*(.86+.14*sin(uTime*9.+vData.z)));
      else if(kind>7.5){
        float grp=floor(vData.z/3.), col=mod(vData.z,3.);
        float t=mod(uTime+grp*${(LIGHT_CYCLE / 2).toFixed(1)},${LIGHT_CYCLE.toFixed(1)});
        float st=t<10.5?2.:(t<13.?1.:0.);
        float on=step(abs(st-col),.1);
        outgoingLight=vColor.rgb*mix(.07,2.4,on);
      }`,
  });
}

export function makeTerrainMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  return patch(m, {
    key: 'terrain',
    uniforms: { uAtlas: U.uAtlas },
    // Чем дальше, тем ниже опускаем рельеф под дорогами — иначе буфер глубины «мерцает».
    vertBegin: `{ vec3 q=(modelMatrix*vec4(position,1.)).xyz; float d=distance(q.xz,cameraPosition.xz); transformed.y-=.02+max(d-40.,0.)*.0011; }`,
    fragHead: `uniform highp sampler2DArray uAtlas;`,
    fragColor: `
      { float n=texture(uAtlas,vec3(vWPos.xz*.23,${LAYER.noise}.)).r;
        float n2=texture(uAtlas,vec3(vWPos.xz*.031,${LAYER.noise}.)).r;
        float n3=texture(uAtlas,vec3(vWPos.xz*1.3,${LAYER.noise}.)).r;
        diffuseColor.rgb*=(.55+.5*n+.38*n3)*(.62+.78*n2);
        float steep=1.-smoothstep(.62,.84,normalize(vWN).y);
        vec3 rock=texture(uAtlas,vec3(vec2(vWPos.x+vWPos.z,vWPos.y*1.4)*.07,${LAYER.rock}.)).rgb*vec3(.62,.55,.47);
        diffuseColor.rgb=mix(diffuseColor.rgb,rock,steep); }`,
    fragOut: `if(uWet>.01) outgoingLight*=1.-.28*uWet;`,
  });
}

/** Материал персонажей: вершинные цвета, мягкий контровой свет. */
/** Материал людей: ткань красится двумя цветами вещи, кожа — тоном, волосы — картой прядей. bump — рельеф складок. */
export function makeCharMaterial(tex: { color: { value: THREE.Texture | null }; normal: { value: THREE.Texture | null } }, bump: boolean): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.shadowSide = THREE.FrontSide;
  patch(m, {
    key: bump ? 'char-n' : 'char',
    uniforms: { uPeople: tex.color, uPeopleN: tex.normal },
    replaceColor: true,
    vertHead: 'attribute vec4 aC1,aC2;varying vec4 vC1,vC2;varying vec2 vTuv;',
    vertBegin: 'vC1=vec4(aC1.rgb*aC1.rgb,aC1.a); vC2=vec4(aC2.rgb*aC2.rgb,aC2.a); vTuv=uv;',
    fragHead: `uniform sampler2D uPeople,uPeopleN;varying vec4 vC1,vC2;varying vec2 vTuv;float gGloss;`,
    // vC1.a: 0 ткань, 0.5 кожа, 1 волосы
    fragColor: `
      vec4 tx=texture2D(uPeople,vTuv); float ta=clamp(tx.a*2.-1.,0.,1.); vec3 col; gGloss=0.;
      if(vC1.a<.25){ col=tx.r*vC1.rgb+tx.g*vC2.rgb+vec3(tx.b); gGloss=ta; }
      else if(vC1.a<.75){ col=tx.rgb*1.656*mix(vC1.rgb,vC2.rgb,ta); }
      else { if(ta<.42) discard; col=vC1.rgb*(.62+.62*tx.r)+vec3(tx.b)*.3; if(!gl_FrontFacing) col*=.55; }
      { float lc=dot(col,vec3(.2126,.7152,.0722)), k=smoothstep(0.,.35,lc); col=mix(vec3(lc),col,vC1.a<.25?mix(.60,.82,k):vC1.a<.75?mix(.70,.90,k):mix(.58,.80,k)); } col*=.25+.75*vC2.a; if(!gl_FrontFacing&&vC1.a<.25) col*=.38;
      diffuseColor.rgb*=col;`,
    fragOut: `
      N=inverseTransformDirection(normal,viewMatrix); float nv=clamp(dot(-V,N),0.,1.), day=(1.-uNight)*gSh, nl=dot(N,uSunDir); vec3 hv=normalize(uSunDir-V); float nh=max(dot(N,hv),0.);
      float rim=pow(1.-nv,3.4); outgoingLight+=diffuseColor.rgb*mix(skyCol(vec3(0.,1.,0.)),uSunCol,.35*gSh)*rim*(vC1.a>.25&&vC1.a<.75?.2:.42)*smoothstep(-.35,.5,N.y);
      if(vC1.a<.25){ vec3 R=reflect(V,N); float f=gGloss*(.10+.55*pow(1.-nv,4.)); outgoingLight=mix(outgoingLight,envCol(R),f*.55)+uSunCol*(pow(nh,mix(12.,90.,gGloss))*gGloss*gGloss*.9)*day; }
      else if(vC1.a<.75){ float w=smoothstep(-.42,.10,nl)*(1.-smoothstep(.02,.55,nl)); outgoingLight+=diffuseColor.rgb*vec3(.50,.13,.07)*w*uSunCol*.20*day; outgoingLight+=uSunCol*pow(nh,26.)*.055*day+skyCol(reflect(V,N))*pow(1.-nv,4.)*.05; }
      else { vec3 T=normalize(vec3(0.,1.,0.)-N*N.y+vec3(.0001)); float th=dot(T,hv), an=pow(max(1.-th*th,0.),42.); outgoingLight+=uSunCol*(diffuseColor.rgb*1.3+.02)*an*max(nl*.7+.3,0.)*day*.85; }`,
  });
  // Тень домов и деревьев: проверяем не саму кожу, а точку за пределами тела в сторону солнца — человек не затеняет сам себя рваными пятнами.
  { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;').replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 )', 'worldPosition + vec4( uSunDir * min( 2.2, .62 / max( .1, length( uSunDir.xz ) ) ), 0 )'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat gSh=1.;').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ],', 'gSh = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ],').replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0; directLight.color *= gSh;'));
  }; }
  if (bump) {
    const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
      prev.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 mp=texture2D(uPeopleN,vTuv).xyz*2.-1.; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vTuv),s1=dFdy(vTuv); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x,Bt=q1p*s0.y+q0p*s1.y; float d=max(dot(T,T),dot(Bt,Bt)); float k=d==0.?0.:inversesqrt(d)*faceDirection; normal=normalize(T*(mp.x*k)-Bt*(mp.y*k)+normal*mp.z); }`);
    };
  }
  return m;
}

export const MAX_WHEELS = 6;
export interface CarUniforms {
  uPaint: { value: THREE.Color };
  uPaint2: { value: THREE.Color };
  uLights: { value: THREE.Vector4 }; // фары, стоп, поворотники, мигалка
  uWheel: { value: THREE.Vector4 }; // поворот руля, угол вращения, ход подвески, грязь
  uCenters: { value: THREE.Vector4[] }; // xyz центра колеса, w: 1 — управляемое
  uGloss: { value: number };
  uPlate: { value: THREE.Texture | null };
  uNeon: { value: THREE.Color };
}
/** Материал автомобиля. aCar: x — вид поверхности, y — номер колеса (255 — кузов). */
export function makeCarMaterial(cu: CarUniforms): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const vert = `
    { int wi=int(aCar.y+.5);
      if(wi<${MAX_WHEELS}){ vec4 ct=uCenters[wi];
        vec3 p=transformed-ct.xyz; float a=uWheel.y; float c=cos(a),s=sin(a);
        p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
        if(ct.w>.5){ float b=uWheel.x; float cb=cos(b),sb=sin(b); p=vec3(cb*p.x+sb*p.z,p.y,-sb*p.x+cb*p.z); }
        transformed=p+ct.xyz+vec3(0.,uWheel.z,0.); } }`;
  const vertN = `
    { int wi=int(aCar.y+.5);
      if(wi<${MAX_WHEELS}){ float a=uWheel.y; float c=cos(a),s=sin(a);
        objectNormal=vec3(objectNormal.x,c*objectNormal.y-s*objectNormal.z,s*objectNormal.y+c*objectNormal.z);
        if(uCenters[wi].w>.5){ float b=uWheel.x; float cb=cos(b),sb=sin(b); objectNormal=vec3(cb*objectNormal.x+sb*objectNormal.z,objectNormal.y,-sb*objectNormal.x+cb*objectNormal.z); } } }`;
  patch(m, {
    key: 'car',
    uniforms: cu as any,
    replaceColor: true,
    vertHead: `attribute vec2 aCar;attribute vec2 aUv;uniform vec4 uWheel;uniform vec4 uCenters[${MAX_WHEELS}];flat varying float vKind;varying vec2 vTuv;varying vec3 vLocal;`,
    vertBegin: `vKind=aCar.x; vTuv=aUv; ${vert} vLocal=transformed;`,
    fragHead: `uniform vec3 uPaint,uPaint2,uNeon;uniform vec4 uLights,uWheel;uniform float uGloss;uniform sampler2D uPlate;flat varying float vKind;varying vec2 vTuv;varying vec3 vLocal;`,
    // виды: 0 краска, 1 вторая краска, 2 стекло, 3 хром, 4 резина/чёрный пластик, 5 фара, 6 стоп, 7 номер, 8 цвет вершины, 9 мигалка красная, 10 мигалка синяя, 11 поворотник, 12 салон
    fragColor: `
      vec3 col=vColor.rgb;
      if(vKind<.5) col=uPaint*vColor.rgb; else if(vKind<1.5) col=uPaint2*vColor.rgb;
      else if(vKind>6.5&&vKind<7.5) col=texture2D(uPlate,vTuv).rgb;
      float dirt=uWheel.w*smoothstep(1.1,.15,vLocal.y)*(.5+.5*vnoise(vLocal.xz*6.+vLocal.y*5.));
      col=mix(col,vec3(.30,.24,.17),dirt*(vKind<2.5||vKind>7.5?.8:.3));
      diffuseColor.rgb*=col;`,
    fragOut: `
      vec3 R=reflect(V,N); float nv=max(dot(-V,N),0.);
      float sp=max(dot(R,uSunDir),0.);
      float day=1.-uNight;
      if(vKind<1.5){
        float fr=(.05+.75*pow(1.-nv,4.2))*uGloss;
        outgoingLight=mix(outgoingLight,envCol(R),clamp(fr*1.15,0.,.9));
        outgoingLight+=uSunCol*(pow(sp,170.)*2.6+pow(sp,18.)*.16)*uGloss*day;
      } else if(vKind<2.5){
        float fr=.2+.7*pow(1.-nv,3.);
        vec3 ec=envCol(R); ec=mix(vec3(dot(ec,vec3(.33))),ec,.62);
        outgoingLight=mix(outgoingLight*(.7+.5*smoothstep(.7,1.5,vLocal.y)),ec,fr)+uSunCol*pow(sp,240.)*3.*day;
      } else if(vKind<3.5){
        outgoingLight=mix(outgoingLight,envCol(R),.72)+uSunCol*pow(sp,60.)*1.2*day;
      } else if(vKind<4.5){
        outgoingLight+=envCol(R)*(.015+.12*pow(1.-nv,4.));
      } else if(vKind<5.5){
        float bulb=vnoise(vLocal.xy*46.);
        outgoingLight=mix(outgoingLight*(.55+.6*bulb),envCol(R),.42)+vec3(1.,.95,.82)*uLights.x*3.2;
      } else if(vKind<6.5){
        outgoingLight+=vec3(1.,.05,.03)*(uLights.y*2.8+uLights.x*.55);
      } else if(vKind>8.5&&vKind<9.5){
        outgoingLight+=vec3(1.,.06,.04)*uLights.w*4.*step(.5,fract(uTime*2.2));
      } else if(vKind>9.5&&vKind<10.5){
        outgoingLight+=vec3(.08,.25,1.)*uLights.w*5.*step(.5,fract(uTime*2.2+.5));
      } else if(vKind>10.5&&vKind<11.5){
        outgoingLight+=vec3(1.,.5,.05)*(abs(uLights.z)>1.5?1.:step(.5,uLights.z*sign(vLocal.x)))*2.6*step(.5,fract(uTime*1.6));
      }`,
  });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vertN}`);
  };
  return m;
}

/** Аддитивные пятна света от фонарей и фар: дешёвая замена десяткам настоящих источников. */
export function makeGlowMaterial(kind: 'pool' | 'sprite' | 'beam'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: kind === 'pool',
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    uniforms: sharedUniforms({ uGain: { value: 1 } }),
    vertexShader:
      kind === 'sprite'
        ? `attribute vec3 aCol;attribute float aSize;attribute vec2 aQ;varying vec2 vQ;varying vec3 vC;varying float vF;
           uniform float uNight,uGain,uFogDen;
           void main(){ vQ=aQ; vec4 mv=viewMatrix*modelMatrix*vec4(position,1.); float d=length(mv.xyz);
             mv.xy+=aQ*aSize*(1.+d*.004)*(.35+.65*uNight); mv.z+=.35; vC=aCol*uNight*uGain; vF=exp(-pow(d*uFogDen,1.35)*1.2); gl_Position=projectionMatrix*mv; }`
        : `attribute vec3 aCol;attribute vec2 aQ;varying vec2 vQ;varying vec3 vC;varying float vF;uniform float uNight,uGain,uFogDen;
           void main(){ vQ=aQ; vec4 mv=viewMatrix*modelMatrix*vec4(position,1.); vC=aCol*uNight*uGain; vF=exp(-pow(length(mv.xyz)*uFogDen,1.35)*1.2); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:
      kind === 'beam'
        ? `varying vec2 vQ;varying vec3 vC;varying float vF;
           void main(){ float y=vQ.y; float w=.12+y*.88; float x=abs(vQ.x)/w; float a=smoothstep(1.,.0,x)*(1.-smoothstep(.35,1.,y))*smoothstep(0.,.08,y); gl_FragColor=vec4(vC*a*vF,1.); }`
        : `varying vec2 vQ;varying vec3 vC;varying float vF;
           void main(){ float d=length(vQ); float a=pow(max(1.-d,0.),${kind === 'pool' ? '1.7' : '2.6'}); gl_FragColor=vec4(vC*a*vF,1.); }`,
  });
}
