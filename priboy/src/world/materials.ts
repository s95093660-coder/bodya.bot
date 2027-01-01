// Общие шейдерные блоки: небо, туман, отражения, тени, свет фонарей. Все материалы игры делят один набор
// uniform-ов, поэтому смена времени суток и погоды обновляет сразу весь мир.
import * as THREE from 'three';
import { LAYER } from './atlas';
import { CLOUD_COVER, HEMI } from './sky';
import { SURF_FRAG_HEAD, SURF_VERT, SURF_VERT_HEAD, surfaceTable } from './surfaces';
import { WINDOW_HEAD, WINDOW_OUT } from './windows';

export const U = {
  uTime: { value: 0 },
  /** 0…1 — насколько горят фонари, вывески и окна. */
  uNight: { value: 0 },
  /** 0…1 — настоящая темнота на небе: звёзды и луна. */
  uDark: { value: 0 },
  uLit: { value: 0.5 },
  uWet: { value: 0 },
  /** Главный источник света: солнце днём, луна ночью. */
  uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.6) },
  uRealSun: { value: new THREE.Vector3(0.4, 0.5, 0.6) },
  uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
  uZenith: { value: new THREE.Color(0.2, 0.45, 0.8) },
  uHorizon: { value: new THREE.Color(0.8, 0.85, 0.9) },
  uGlow: { value: new THREE.Color(0.5, 0.3, 0.1) },
  uGroundCol: { value: new THREE.Color(0.2, 0.2, 0.2) },
  uFogDen: { value: 0.0008 },
  uCloud: { value: 0.4 },
  uStars: { value: 0 },
  uMoonDir: { value: new THREE.Vector3(-0.4, 0.5, -0.6) },
  uAtlas: { value: null as THREE.DataArrayTexture | null },
  /** Фактуры поверхностей: цвет с высотой в альфе и наклон. */
  uPhoto: { value: null as THREE.DataArrayTexture | null },
  uRoom: { value: null as THREE.DataArrayTexture | null },
  uPhotoN: { value: null as THREE.DataArrayTexture | null },
  /** Ветки, трава и цветы. */
  uLeaf: { value: null as THREE.Texture | null },
  /** Таблица слоёв: какая фактура и какое окно у каждого тайла. */
  uTab: { value: null as THREE.DataTexture | null },
  uHeight: { value: null as THREE.DataTexture | null },
  /** Карта неба: полусфера, развёрнутая в квадрат. */
  uPano: { value: null as THREE.Texture | null },
  uPanoL: { value: 9 },
  uCov: { value: null as THREE.Texture | null },
  /** Открытость неба над каждой точкой города (R у земли, G на высоте 12 м), B — высота земли. */
  uVis: { value: null as THREE.Texture | null },
  /** Свет фонарей, витрин и фар на земле вокруг игрока. xy — центр окна, z — половина стороны. */
  uLampT: { value: null as THREE.Texture | null },
  uLampR: { value: new THREE.Vector4(0, 0, 1, 0) },
  uNearSh: { value: null as THREE.Texture | null },
  uNearPx: { value: 1 / 2048 },
  uFarSh: { value: null as THREE.Texture | null },
  uFarM: { value: new THREE.Matrix4() },
  /** 1 — предмет стоит в студии: в отражениях видны лампы-полосы вместо неба, свет только студийный. */
  uStudio: { value: 0 },
  /** Куда смотрит камера (xyz): ветки между ней и героем тают. w — включено. */
  uFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** Уровень картинки: 0 низкий … 3 максимальный. Читается при создании материалов. */
export const GFX = { level: 2, float: true, near: true };

/** Виды поверхностей для материала мира (второй байт aData). */
export const KIND = { matte: 0, facade: 1, sign: 2, road: 3, leaf: 4, gloss: 5, lamp: 6, neon: 7, traffic: 8 } as const;

/** Цикл светофора, секунды. Формула одна и та же в шейдере и в логике трафика. */
export const LIGHT_CYCLE = 26;

export const GLSL_COMMON = /* glsl */ `
uniform float uTime, uNight, uLit, uWet, uFogDen, uPanoL, uCloud, uStudio;
uniform vec3 uSunDir, uSunCol, uZenith, uHorizon, uGlow, uGroundCol;
uniform sampler2D uPano;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
${HEMI}
#ifdef PANO8
vec3 panoDec(vec3 c){ return c*c*4.; }
#else
vec3 panoDec(vec3 c){ return c; }
#endif
/** Небо в направлении d, размытое на l уровней (0 — резко, 7 — почти ровный свет). */
vec3 panoL(vec3 d,float l){ return panoDec(textureLod(uPano,hemiUV(d),max(l+uPanoL-9.,0.)).rgb); }
vec3 skyCol(vec3 d){ return panoL(d,2.); }
/** Окружение для отражений: небо, силуэт города на горизонте, земля. */
vec3 envCol(vec3 r){
  vec3 up=panoL(r,1.4);
  float a=atan(r.x,r.z)*9.;
  float sil=.03+.10*h21(vec2(floor(a),3.))+.05*h21(vec2(floor(a*2.7),9.));
  vec3 city=mix(uGroundCol*1.25,uHorizon*.42,.35)+vec3(1.,.7,.35)*uNight*step(.72,h21(floor(vec2(a*6.,r.y*70.))))*.5*step(0.,r.y);
  vec3 c=mix(city,up,smoothstep(sil-.012,sil+.012,r.y));
  return mix(uGroundCol,c,smoothstep(-.12,0.,r.y));
}
vec3 fogged(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float d=length(v);vec3 dir=v/max(d,.001);
  float f=1.-exp(-pow(d*uFogDen,1.22)*mix(1.,.5,clamp(wp.y/110.,0.,1.)));
  return mix(c,panoL(normalize(vec3(dir.x,.045+max(dir.y,0.)*.55,dir.z)),4.),f);
}
`;

const SHARED = ['uTime', 'uNight', 'uLit', 'uWet', 'uSunDir', 'uSunCol', 'uZenith', 'uHorizon', 'uGlow', 'uGroundCol', 'uFogDen', 'uPano', 'uPanoL', 'uCloud', 'uStudio'] as const;
export function sharedUniforms(extra: Record<string, { value: unknown }> = {}) {
  const o: Record<string, { value: unknown }> = {};
  for (const k of SHARED) o[k] = U[k];
  return Object.assign(o, extra);
}

/** Свет в точке мира: рассеянный от неба с учётом домов вокруг, фонари, тени — ближняя подробная и дальняя на весь квартал. */
const LIGHT_HEAD = () => /* glsl */ `
uniform sampler2D uVis,uCov;float gSh=1.,gVis=1.,gY=0.;vec3 gLamp=vec3(0.);
${CLOUD_COVER}
#ifdef LAMPS
uniform sampler2D uLampT;uniform vec4 uLampR;
/** Фонари вокруг: карта света сверху. Стены и люди берут его со стороны, куда обращены. */
vec3 lampAt(vec3 p,vec3 n,float y){ vec2 q=(p.xz+n.xz*1.9-uLampR.xy)/uLampR.z; float e=max(abs(q.x),abs(q.y)); if(e>1.) return vec3(0.);
  vec4 t=texture2D(uLampT,q*.5+.5); float top=max(t.a/max(max(t.r,max(t.g,t.b)),.001),.5); return t.rgb*(1.-smoothstep(top*.72,top*1.35,y))*(.62+.38*n.y)*smoothstep(1.,.86,e); }
#endif
#ifdef FARSH
uniform highp sampler2DShadow uFarSh;uniform mat4 uFarM;
#endif
#ifdef NEARSH
uniform highp sampler2DShadow uNearSh;uniform float uNearPx;
#endif
float farShade(vec3 n){
  #ifdef FARSH
  vec3 q=(uFarM*vec4(vWPos+n*.55+uSunDir*.25,1.)).xyz*.5+.5; vec2 e=abs(q.xy-.5)*2.; float w=max(e.x,e.y); if(w>1.||q.z>1.) return 1.;
  #if GL >= 2
  float s=.25*(texture(uFarSh,q+vec3(.00028,.00012,0.))+texture(uFarSh,q+vec3(-.00012,.00028,0.))+texture(uFarSh,q+vec3(-.00028,-.00012,0.))+texture(uFarSh,q+vec3(.00012,-.00028,0.)));
  #else
  float s=texture(uFarSh,q);
  #endif
  return mix(s,1.,smoothstep(.88,1.,w));
  #else
  return 1.;
  #endif
}
/** Доля солнца в точке. sc — координата в ближней карте теней. */
float sunShade(vec4 sc,vec3 wn){
  float cl=1.-.34*cover(vWPos.xz*.001+uSunDir.xz/max(uSunDir.y,.22)*1.7,uTime,min(uCloud,.7))*(1.-uNight);
  #ifdef NEARSH
  vec3 q=sc.xyz/sc.w; vec2 e=abs(q.xy-.5)*2.; float w=max(e.x,e.y); if(w>=1.||q.z>1.) return farShade(wn)*cl;
  float r=uNearPx; float s;
  #if GL >= 2
  { float a=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 x=vec2(cos(a),sin(a))*r*1.5,y=vec2(-x.y,x.x);
    s=.2*(texture(uNearSh,q)+texture(uNearSh,vec3(q.xy+x*1.25,q.z))+texture(uNearSh,vec3(q.xy-x*.62,q.z))+texture(uNearSh,vec3(q.xy+y*.95,q.z))+texture(uNearSh,vec3(q.xy-y*1.4,q.z))); }
  #else
  s=.5*(texture(uNearSh,vec3(q.xy+vec2(.35,.75)*r,q.z))+texture(uNearSh,vec3(q.xy-vec2(.35,.75)*r,q.z)));
  #endif
  float k=smoothstep(.80,.98,w); if(k>0.) s=mix(s,farShade(wn),k); return s*cl;
  #else
  return farShade(wn)*cl;
  #endif
}
vec3 worldAmbient(vec3 n){
  vec3 w=inverseTransformDirection(n,viewMatrix);
  #ifdef HOUSE
  return hAmb(w)*PI;
  #endif
  if(uStudio>0.) return mix(uGroundCol,uHorizon,.5*w.y+.5)*PI;
  vec4 f=texture2D(uVis,(vWPos.xz+w.xz*1.7)/1536.+.5); gY=vWPos.y-f.b;
  float v=mix(mix(f.r,f.g,clamp(gY/12.,0.,1.)),1.,clamp((gY-12.)/30.,0.,1.)); gVis=v;
  // к небу обращена верхняя половина нормали: стороны света красят стены по-разному
  vec3 s=panoL(normalize(vec3(w.x,max(w.y,0.)*1.2+.42,w.z)),5.6); float k=smoothstep(-1.,.8,w.y);
  vec3 a=mix(uGroundCol,s,k)*(.30+.70*v)*(1.72+uNight*.55)+uSunCol*(1.-uNight)*.075*(1.-k*.5)*(.4+.6*v);
  #ifdef LAMPS
  gLamp=lampAt(vWPos,w,gY); { float m=max(gLamp.r,max(gLamp.g,gLamp.b)); if(m>.7) gLamp*=(.7+(m-.7)/(1.+(m-.7)*.95))/m; } a+=gLamp*1.9;
  #endif
  return a*PI*1.06;
}
`;
const LIGHTS_PARS = () => LIGHT_HEAD() + THREE.ShaderChunk.lights_pars_begin.replace(/vec3 getHemisphereLightIrradiance\([^{]*\{[\s\S]*?return irradiance;\s*\}/, 'vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ){ return worldAmbient(normal); }');
const LIGHTS_FRAG = (self: boolean) => THREE.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_SPOT_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, '').replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
		if(uStudio<=0.){ vec4 sc=vec4(9.,9.,9.,1.);
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		sc=vDirectionalShadowCoord[ i ];
		#endif
		gSh=sunShade(sc,normalize(vWN))*SELF; directLight.color*=gSh; }`).replace(/#if defined\( USE_SHADOWMAP \) && \( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS \)\s*directionalLightShadow = [\s\S]*?#endif/, '').replace(/#if defined\( USE_SHADOWMAP \) && NUM_DIR_LIGHT_SHADOWS > 0\s*DirectionalLightShadow directionalLightShadow;\s*#endif/, '').replace('*SELF;', self ? '*gSelf;' : ';');
/** Общие для всех освещаемых материалов uniform-ы света. */
const lightUniforms = () => ({ uVis: U.uVis, uCov: U.uCov, uLampT: U.uLampT, uLampR: U.uLampR, uNearSh: U.uNearSh, uNearPx: U.uNearPx, uFarSh: U.uFarSh, uFarM: U.uFarM });
/** Включённые возможности — строками #define: зависят от уровня картинки. */
export function glDefines(): string { const L = GFX.level; return `#define GL ${L}\n${GFX.float ? '' : '#define PANO8\n'}${L > 0 ? '#define LAMPS\n' : ''}#define FARSH\n${GFX.near ? '#ifdef USE_SHADOWMAP\n#define NEARSH\n#endif\n' : ''}`; }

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
  /** Правка нормали: доступны normal (в координатах камеры) и vWN. */
  fragNormal?: string;
  /** Правка результата: доступны outgoingLight, V (от камеры), N (мировая нормаль), gSh — солнце, gVis — открытость, gLamp — свет фонарей. */
  fragOut?: string;
  /** Последнее слово: gl_FragColor уже записан (альфа — мокрый блеск для отражений). */
  fragEnd?: string;
  replaceColor?: boolean;
  /** Блок цвета сам считает собственную тень gSelf (откосы окон). */
  selfShade?: boolean;
  /** Не переворачивать нормаль у задних граней (листва). */
  noFlip?: boolean;
  /** Код света внутри дома: вместо неба и солнца. Даёт hAmb(нормаль) и houseLight(). */
  house?: string;
}

/** Встраивает в стандартный Lambert свет неба и фонарей, дальние тени, туман в цвет неба и собственные блоки. */
export function patch<T extends THREE.Material>(mat: T, o: PatchOpts): T {
  const defs = glDefines() + (o.house ? '#define HOUSE\n' : '');
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, sharedUniforms(), lightUniforms(), o.uniforms);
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
      .replace('#include <common>', `#include <common>\n${defs}varying vec3 vWPos;varying vec3 vWN;vec3 gN=vec3(0.);\n${GLSL_COMMON}\n${o.fragHead ?? ''}`)
      .replace('#include <color_fragment>', `${o.replaceColor ? '' : '#include <color_fragment>'}\n${o.fragColor ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fragNormal ?? ''}`)
      .replace('#include <lights_pars_begin>', (o.house ?? '') + LIGHTS_PARS())
      .replace('#include <lights_fragment_begin>', LIGHTS_FRAG(!!o.selfShade))
      .replace('#include <shadowmap_pars_fragment>', '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\nvarying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n#endif')
      .replace(
        '#include <opaque_fragment>',
        `{ vec3 V=normalize(vWPos-cameraPosition); vec3 N=dot(gN,gN)>.5?gN:normalize(vWN);
          ${o.fragOut ?? ''}
          outgoingLight=fogged(outgoingLight,vWPos); }
        #include <opaque_fragment>`,
      )
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${o.fragEnd ?? ''}`);
    if (o.noFlip) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  mat.customProgramCacheKey = () => 'priboy-' + o.key + '-' + defs.length + GFX.level;
  return mat;
}

/** Плёночная кривая: глубокие тени, мягкие света, насыщенные средние тона. */
export const FILM = /* glsl */ `
vec3 film(vec3 v){
  v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;
  vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);
}`;
/** Без обработки кадра (низкое качество, миниатюры, снимки) кривая применяется прямо в материалах. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `${FILM}
  vec3 CustomToneMapping( vec3 color ) {
    vec3 c=max(color,0.)*toneMappingExposure; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.10),0.);
    return film(c*1.28);
  }`,
);

/** Мелочи асфальта в метрах мира: заплаты, трещины, люки. */
const ROAD_DETAIL = /* glsl */ `
void roadDetail(inout vec3 c,vec2 p,float d){
  vec2 q=p/vec2(12.,17.), id=floor(q), f=(q-id)*vec2(12.,17.); float h=h21(id+3.7);
  if(h<.34){ vec2 s=vec2(1.1+2.6*h21(id+1.1),1.3+4.2*h21(id+2.3)), o=s+.3+(vec2(12.,17.)-2.*s-.6)*vec2(h21(id+5.),h21(id+6.)), e=abs(f-o)-s; float k=max(e.x,e.y)+(vnoise(p*2.3)-.5)*.12; c*=mix(1.,.70+.55*h,1.-smoothstep(-.02,.03,k)); c*=1.-.45*(1.-smoothstep(.02,.055,abs(k))); }
  #if GL >= 2
  if(d<70.){ float r=abs(vnoise(p*.42+7.)-.5), r2=abs(vnoise(p*1.1+31.)-.5), m=smoothstep(.52,.72,vnoise(p*.07+19.)); c*=1.-m*.42*(1.-smoothstep(.004,.016,r+r2*.05))*(1.-smoothstep(40.,70.,d)); }
  #endif
  if(d<60.){ q=p/vec2(31.,23.); id=floor(q); if(h21(id+41.)<.42){ f=(q-id-.2-.6*vec2(h21(id+8.),h21(id+9.)))*vec2(31.,23.); float r=length(f); if(r<.42){ float pat=step(.5,fract(f.x*9.))*step(.5,fract(f.y*9.)); c=mix(vec3(.055,.052,.050)*(1.+.9*pat),vec3(.13,.125,.12),smoothstep(.29,.31,r)); c=mix(c,vec3(.035),smoothstep(.36,.42,r)*.6); } } }
}`;

export function makeWorldMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (!U.uTab.value) U.uTab.value = surfaceTable();
  const isAsphalt = 'vSurf.x<.5';
  return patch(m, {
    key: 'world',
    selfShade: true,
    uniforms: { uAtlas: U.uAtlas, uPhoto: U.uPhoto, uPhotoN: U.uPhotoN, uTab: U.uTab, uRoom: U.uRoom },
    replaceColor: true,
    vertHead: `attribute vec4 aData;attribute vec2 aUv;flat varying vec4 vData;varying vec2 vTuv;${SURF_VERT_HEAD}`,
    vertBegin: `
      vData=aData; vTuv=aUv; float rnd=step(15.5,aData.y); vData.y-=16.*rnd;
      ${SURF_VERT}
      if(aData.w>.5){ float s=aData.w/255.; vec3 q=(modelMatrix*vec4(position,1.)).xyz;
        float w=sin(uTime*1.25+q.x*.09+q.z*.07)+.5*sin(uTime*2.7+q.x*.31+q.y*.2);
        transformed.x+=w*s*.3; transformed.z+=w*s*.18; }`,
    fragHead: `uniform highp sampler2DArray uAtlas;flat varying vec4 vData;varying vec2 vTuv;float gGlass=0.,gNearW=0.,gH=.5,gRefl=0.;vec4 gTx;
      flat varying vec4 vSurf,vSurfB;varying vec2 vPq;${SURF_FRAG_HEAD}${WINDOW_HEAD}${ROAD_DETAIL}`,
    fragColor: `
      gTx=texture(uAtlas,vec3(vTuv,vData.x)); float kind=vData.y, wallK=1., dist=distance(vWPos,cameraPosition); vec3 an=normalize(vWN), base=gTx.rgb*vColor.rgb; vec2 sl=vec2(0.);
      if(kind>.5&&kind<1.5){
        gGlass=1.-gTx.a; wallK=1.-gGlass; base=gTx.rgb*mix(vColor.rgb,vec3(.8),gGlass);
        #if GL >= 1
        if(dist+(h21(gl_FragCoord.xy)-.5)*18.<(GL>=2?95.:52.)&&abs(an.y)<.1){ gGlass=0.; wallK=1.; vec3 wc=vColor.rgb*.82; if(window(wc,an,normalize(vWPos-cameraPosition),0.)>.5){ gNearW=1.; wallK=0.; base=wc; } }
        #endif
      }
      float pk=vSurf.w*wallK;
      if(pk>.01){
        vec4 ph=texture(uPhoto,vec3(vPq,vSurf.x)); gH=ph.a;
        #if GL >= 1
        sl=slope(texture(uPhotoN,vec3(vPq,vSurf.x)))*vSurfB.x*wallK; if(vSurf.z>3.5) sl=sl.yx;
        #if GL >= 2
        // второй узор под другим углом разбивает повторы на больших площадях
        if(vSurf.z<1.5&&vSurf.x>.0-.5){ float mx=smoothstep(.38,.62,vnoise(vWPos.xz*.115+vSurf.x)); if(mx>.01){ vec2 q2=vec2(-vPq.y,vPq.x)*.83+.37; ph=mix(ph,texture(uPhoto,vec3(q2,vSurf.x)),mx); vec2 s2=slope(texture(uPhotoN,vec3(q2,vSurf.x)))*vSurfB.x; sl=mix(sl,vec2(s2.y,-s2.x),mx); } gH=ph.a; }
        #endif
        #endif
        base*=mix(vec3(1.),ph.rgb*PH,pk);
      }
      if(vSurfB.z>.5){ float rb=vTuv.x*vSurfB.z, fw=fwidth(rb); sl.x+=cos(rb*6.2831853)*.95*(1.-smoothstep(.22,.55,fw)); }
      if(kind>2.5&&kind<3.5){
        float n2=vnoise(vWPos.xz*.083)*.6+vnoise(vWPos.xz*.31)*.4; base*=.80+.40*n2;
        if(${isAsphalt}){ if(vData.x>${LAYER.asphalt}.5&&vData.x<${LAYER.roadhalf}.5){ vec4 t=abs(vec4(vTuv.x)-vec4(.155,.345,.655,.845)); float k=smoothstep(.055,.0,min(min(t.x,t.y),min(t.z,t.w))); base*=1.-.13*k; gH=mix(gH,.75,k*.4); } roadDetail(base,vWPos.xz,dist); }
      } else if(kind<1.5&&wallK>.5){
        float n2=vnoise(vWPos.xz*.21+vWPos.y*.17); base*=.90+.20*n2;
        #if GL >= 1
        // у земли стены темнее: брызги, пыль и мох
        if(abs(an.y)<.4){ float gy=vWPos.y-texture2D(uVis,(vWPos.xz+an.xz*1.7)/1536.+.5).b; float k=smoothstep(1.15,.05,gy+(vnoise(vec2(dot(vWPos.xz,vec2(1.3,1.1)),vWPos.y*.6)*1.4)-.3)*.9); base*=mix(vec3(1.),vec3(.66,.65,.60),k*.75); }
        #endif
      }
      #if GL >= 1
      sl*=1.-smoothstep(60.,130.,dist);
      if(vSurf.z>2.5&&dot(sl,sl)>1e-6){ vec3 q0=dFdx(vWPos),q1=dFdy(vWPos); vec2 s0=dFdx(vPq),s1=dFdy(vPq); if(vSurf.z>3.5){ s0=s0.yx; s1=s1.yx; } float dt=s0.x*s1.y-s1.x*s0.y; vec3 T=(q0*s1.y-q1*s0.y)*sign(dt),Bt=(q1*s0.x-q0*s1.x)*sign(dt); float k=max(dot(T,T),dot(Bt,Bt)); if(k>0.){ k=inversesqrt(k); gN=normalize(an+T*k*sl.x+Bt*k*sl.y); } }
      else gN=bumped(an,sl);
      #endif
      diffuseColor.rgb*=base;`,
    fragNormal: `if(dot(gN,gN)>.5) normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`,
    fragOut: `
      float kind=vData.y;
      #if GL >= 1
      ${WINDOW_OUT}
      #endif
      if(gGlass>.01){
        vec3 Ng=normalize(N+(vec3(h21(floor(vTuv)+vData.z),h21(floor(vTuv)*1.7+vData.z),h21(floor(vTuv)*2.3))-.5)*.05);
        vec3 R=reflect(V,Ng);
        float fr=.18+.80*pow(1.-max(dot(-V,Ng),0.),3.5);
        vec3 day=mix(outgoingLight*.62,envCol(R),fr);
        day+=uSunCol*pow(max(dot(R,uSunDir),0.),220.)*2.6*gSh*(1.-uNight);
        vec2 rc=abs(vData.x-${LAYER.curtain}.)<.5?floor(vTuv*vec2(.5,1.)):floor(vTuv); float h=h21(rc+vData.z*7.31), h2=h21(rc*3.1+vData.z*2.17);
        if(abs(vData.x-${LAYER.stair}.)<.5||abs(vData.x-${LAYER.shopfront}.)<.5||abs(vData.x-${LAYER.shopdoor}.)<.5) h=0.;
        float lit=step(h,uLit)*uNight;
        vec3 tone=mix(vec3(1.,.66,.32),mix(vec3(.60,.80,1.),vec3(1.,.48,.40),step(.93,h2)),step(.80,h2));
        float lum=dot(gTx.rgb,vec3(.33));
        vec3 night=tone*(.28+2.3*lum)*(.65+.5*h2);
        outgoingLight=mix(outgoingLight,mix(day,night+day*.25,lit),gGlass);
      }
      if(kind>1.5&&kind<2.5) outgoingLight+=gTx.rgb*vColor.rgb*(1.-gTx.a)*(uNight*2.1+.12);
      else if(kind>2.5&&kind<3.5&&uWet>.01){
        float low=1.-gH, pud=smoothstep(.42,.62,vnoise(vWPos.xz*.16)*.62+vnoise(vWPos.xz*.7)*.26+low*.16);
        vec3 Nw=normalize(mix(N,vec3((vnoise(vWPos.xz*3.+uTime*2.)-.5)*.05,1.,(vnoise(vWPos.zx*3.-uTime*2.)-.5)*.05),clamp(pud+.35,0.,1.)));
        vec3 R=reflect(V,Nw); float fr=.04+.96*pow(1.-max(dot(-V,Nw),0.),4.), k=clamp(fr*uWet*(.42+.80*pud),0.,.92);
        outgoingLight=mix(outgoingLight*mix(1.,.52,uWet),envCol(R),k); gRefl=k*(.35+.65*pud);
      }
      else if(kind<3.5&&gNearW<.5){
        // блеск на солнце и отсвет неба под острым углом
        float gl=vSurfB.y*(1.-gGlass), nv=max(dot(-V,N),0.); vec3 H=normalize(uSunDir-V);
        outgoingLight+=uSunCol*(pow(max(dot(N,H),0.),mix(14.,64.,gl))*gl*(.35+1.3*gH)*max(dot(N,uSunDir),0.)*2.4*gSh*(1.-uNight));
        outgoingLight+=skyCol(reflect(V,N))*pow(1.-nv,5.)*gl*.75*gVis;
      }
      else if(kind>3.5&&kind<4.5){
        float b=pow(max(dot(V,uSunDir),0.),4.);
        outgoingLight+=diffuseColor.rgb*uSunCol*b*.55*gSh*(1.-uNight);
      }
      else if(kind>4.5&&kind<5.5){
        vec3 R=reflect(V,N); float fr=.07+.6*pow(1.-max(dot(-V,N),0.),4.);
        outgoingLight=mix(outgoingLight,envCol(R),fr);
        outgoingLight+=uSunCol*pow(max(dot(R,uSunDir),0.),60.)*.8*gSh*(1.-uNight);
      }
      else if(kind>5.5&&kind<6.5) outgoingLight+=vColor.rgb*(uNight*5.5+.05);
      else if(kind>6.5&&kind<7.5) outgoingLight=mix(outgoingLight,vColor.rgb*vColor.rgb*3.4+vColor.rgb*.5,clamp(uNight*1.1+.25,0.,1.)*(.9+.1*sin(uTime*9.+vData.z)));
      else if(kind>7.5){
        float grp=floor(vData.z/3.), col=mod(vData.z,3.);
        float t=mod(uTime+grp*${(LIGHT_CYCLE / 2).toFixed(1)},${LIGHT_CYCLE.toFixed(1)});
        float st=t<10.5?2.:(t<13.?1.:0.);
        float on=step(abs(st-col),.1);
        outgoingLight=vColor.rgb*mix(.07,3.4,on);
      }`,
    fragEnd: 'if(gRefl>0.) gl_FragColor.a=1.-gRefl;',
  });
}

/** Земля: трава, сухая трава, песок и почва смешиваются по высоте зерна, на склонах проступает камень. */
export function makeTerrainMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  return patch(m, {
    key: 'terrain',
    uniforms: { uAtlas: U.uAtlas, uPhoto: U.uPhoto, uPhotoN: U.uPhotoN },
    vertHead: 'attribute vec4 aW;varying vec4 vW;',
    // Чем дальше, тем ниже опускаем рельеф под дорогами — иначе буфер глубины «мерцает».
    vertBegin: `vW=aW; { vec3 q=(modelMatrix*vec4(position,1.)).xyz; float d=distance(q.xz,cameraPosition.xz); transformed.y-=.02+max(d-40.,0.)*.0011; }`,
    fragHead: `varying vec4 vW;float gH=.5,gGl=0.;${SURF_FRAG_HEAD}
      const vec4 TL=vec4(${[17, 18, 20, 21].map((x) => x + '.').join()});`,
    fragColor: `
      { vec3 an=normalize(vWN); vec2 p=vWPos.xz; float n2=vnoise(p*.045)*.6+vnoise(p*.19)*.4, dist=distance(vWPos,cameraPosition);
        vec4 w=vW; w.y+=smoothstep(.55,.80,n2)*.55*w.x; w+=(vec4(vnoise(p*.9),vnoise(p*.9+17.),vnoise(p*.9+31.),vnoise(p*.9+47.))-.5)*.30*step(.001,vW);
        // берём два самых заметных покрытия
        vec4 r=w; int a=0,b=1; float wa=-1.,wb=-1.; for(int i=0;i<4;i++){ if(r[i]>wa){ wb=wa; b=a; wa=r[i]; a=i; } else if(r[i]>wb){ wb=r[i]; b=i; } }
        vec2 q=p*.37; vec4 A=texture(uPhoto,vec3(q,TL[a])); vec2 g=vec2(0.);
        #if GL >= 1
        g=slope(texture(uPhotoN,vec3(q,TL[a])));
        if(wb>.02){ vec4 B=texture(uPhoto,vec3(q,TL[b])); float k=clamp((wb+B.a*.35)-(wa+A.a*.35)+.12,0.,.24)/.24; if(k>0.){ A=mix(A,B,k); g=mix(g,slope(texture(uPhotoN,vec3(q,TL[b]))),k); } }
        #endif
        #if GL >= 2
        { float mx=smoothstep(.36,.64,vnoise(p*.13+5.)); if(mx>.01){ vec2 q2=vec2(-q.y,q.x)*.81+.41; A=mix(A,texture(uPhoto,vec3(q2,TL[a])),mx); vec2 s2=slope(texture(uPhotoN,vec3(q2,TL[a]))); g=mix(g,vec2(s2.y,-s2.x),mx); } }
        #endif
        vec3 c=A.rgb*PH; gH=A.a; float steep=1.-smoothstep(.62,.84,an.y); vec3 base=diffuseColor.rgb*c*(.72+.56*n2);
        if(steep>.01){ /* две неподвижные плоскости: от поворота нормали рисунок не ползёт */ vec2 bw=an.xz*an.xz; bw*=bw; bw/=max(bw.x+bw.y,1e-5); vec2 rx=vWPos.zy*.16,rz=vWPos.xy*.16; vec3 rock=(texture(uPhoto,vec3(rx,22.)).rgb*bw.x+texture(uPhoto,vec3(rz,22.)).rgb*bw.y)*PH*vec3(.27,.235,.195); base=mix(base,rock,steep);
          #if GL >= 1
          g=mix(g,(slope(texture(uPhotoN,vec3(rx,22.)))*bw.x+slope(texture(uPhotoN,vec3(rz,22.)))*bw.y)*1.3,steep);
          #endif
        }
        diffuseColor.rgb=base; gGl=vW.z*.14;
        #if GL >= 1
        gN=bumped(an,g*1.5*(1.-smoothstep(50.,110.,dist)));
        #endif
      }`,
    fragNormal: 'if(dot(gN,gN)>.5) normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',
    fragOut: `if(uWet>.01) outgoingLight*=1.-.28*uWet;
      { float nv=max(dot(-V,N),0.); vec3 H=normalize(uSunDir-V); outgoingLight+=uSunCol*(pow(max(dot(N,H),0.),22.)*gGl*gH*max(dot(N,uSunDir),0.)*2.*gSh*(1.-uNight));
        // просвет травы против солнца
        outgoingLight+=diffuseColor.rgb*uSunCol*(vW.x+vW.y)*pow(max(dot(V,uSunDir),0.),3.)*gH*.55*gSh*(1.-uNight); }`,
  });
}

/** Материал персонажей: вершинные цвета, мягкий контровой свет. */
/** Материал людей: ткань красится двумя цветами вещи, кожа — тоном, волосы — картой прядей. bump — рельеф складок. */
export function makeCharMaterial(tex: { color: { value: THREE.Texture | null }; normal: { value: THREE.Texture | null } }, bump: boolean, house?: { code: string; uniforms: Record<string, { value: unknown }> }): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.shadowSide = THREE.FrontSide;
  patch(m, {
    key: (bump ? 'char-n' : 'char') + (house ? '-house' : ''), house: house?.code,
    uniforms: { uPeople: tex.color, uPeopleN: tex.normal, ...house?.uniforms },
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
    fragOut: (house ? (s: string) => s.replaceAll('skyCol(', 'hSky(').replaceAll('envCol(', 'hSky(') + 'houseLight(vWPos,N,V,vC1.a<.25?gGloss:.25,diffuseColor.rgb,outgoingLight);' : (s: string) => s)(`
      N=inverseTransformDirection(normal,viewMatrix); float nv=clamp(dot(-V,N),0.,1.), day=(1.-uNight)*gSh, nl=dot(N,uSunDir); vec3 hv=normalize(uSunDir-V); float nh=max(dot(N,hv),0.);
      // в тени небо красит всё в синий; коже и ткани возвращаем их собственный тон, иначе лица сиреневые
      { const vec3 W=vec3(.2126,.7152,.0722); vec3 own=diffuseColor.rgb*(dot(outgoingLight,W)/max(dot(diffuseColor.rgb,W),.002)); bool sk=vC1.a>.25&&vC1.a<.75; outgoingLight=mix(outgoingLight,own*(sk?vec3(1.07,.995,.90):vec3(1.)),(sk?.78:.42)*(1.-uNight)*(1.-.75*day*smoothstep(0.,.45,nl))); }
      float rim=pow(1.-nv,3.4); outgoingLight+=diffuseColor.rgb*mix(skyCol(vec3(0.,1.,0.)),uSunCol,.35*gSh)*rim*(vC1.a>.25&&vC1.a<.75?.2:.42)*smoothstep(-.35,.5,N.y);
      if(vC1.a<.25){ vec3 R=reflect(V,N); float f=gGloss*(.10+.55*pow(1.-nv,4.)); outgoingLight=mix(outgoingLight,envCol(R),f*.55)+uSunCol*(pow(nh,mix(12.,90.,gGloss))*gGloss*gGloss*.9)*day; }
      else if(vC1.a<.75){ float w=smoothstep(-.42,.10,nl)*(1.-smoothstep(.02,.55,nl)); outgoingLight+=diffuseColor.rgb*vec3(.50,.13,.07)*w*uSunCol*.20*day; outgoingLight+=uSunCol*pow(nh,26.)*.055*day+skyCol(reflect(V,N))*pow(1.-nv,4.)*.05; }
      else { vec3 T=normalize(vec3(0.,1.,0.)-N*N.y+vec3(.0001)); float th=dot(T,hv), an=pow(max(1.-th*th,0.),42.); outgoingLight+=uSunCol*(diffuseColor.rgb*1.3+.02)*an*max(nl*.7+.3,0.)*day*.85; }`),
  });
  // Тень домов и деревьев: проверяем не саму кожу, а точку за пределами тела в сторону солнца — человек не затеняет сам себя рваными пятнами.
  { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;').replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 )', 'worldPosition + vec4( uSunDir * min( 2.2, .62 / max( .1, length( uSunDir.xz ) ) ), 0 )'));
  }; }
  if (bump) {
    const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
      prev.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 mp=texture2D(uPeopleN,vTuv).xyz*2.-1.; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vTuv),s1=dFdy(vTuv); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x,Bt=q1p*s0.y+q0p*s1.y; float d=max(dot(T,T),dot(Bt,Bt)); float k=d==0.?0.:inversesqrt(d)*faceDirection; normal=normalize(T*(mp.x*k)-Bt*(mp.y*k)+normal*mp.z); }`);
    };
  }
  return m;
}

/** Аддитивные пятна света от фонарей и фар: дешёвая замена десяткам настоящих источников. */
export function makeGlowMaterial(kind: 'pool' | 'sprite' | 'beam' | 'lamp'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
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
             mv.xy+=aQ*aSize*(1.+d*.004)*(.35+.65*uNight); mv.z+=.35; vC=aCol*uNight*uGain; vF=exp(-pow(d*uFogDen,1.22)*1.2); gl_Position=projectionMatrix*mv; }`
        : kind === 'lamp' // фары и стоп-сигналы: светят вперёд, сбоку ореол слабее, вблизи почти не виден
        ? `attribute vec3 aCol;attribute float aSize;attribute vec2 aQ;varying vec2 vQ;varying vec3 vC;varying float vF;
           uniform float uNight,uGain,uFogDen;
           void main(){ vQ=aQ; vec4 wp=modelMatrix*vec4(position,1.),mv=viewMatrix*wp; float d=length(mv.xyz),f=smoothstep(-.1,.9,dot(normalize(mat3(modelMatrix)*vec3(0.,0.,sign(position.z))),normalize(cameraPosition-wp.xyz))),n=smoothstep(4.,24.,d);
             mv.xy+=aQ*aSize*(1.+d*.004)*(.35+.65*uNight)*(.5+.5*n)*(.55+.45*f); mv.z+=.2+.15*n; vC=aCol*uNight*uGain*(.16+.84*f)*(.6+.4*n); vF=exp(-pow(d*uFogDen,1.22)*1.2); gl_Position=projectionMatrix*mv; }`
        : `attribute vec3 aCol;attribute vec2 aQ;varying vec2 vQ;varying vec3 vC;varying float vF;uniform float uNight,uGain,uFogDen;
           void main(){ vQ=aQ; vec4 mv=viewMatrix*modelMatrix*vec4(position,1.); float d=length(mv.xyz); vC=aCol*uNight*uGain${kind === 'pool' && GFX.level > 0 ? '*smoothstep(70.,105.,d)*.55' : ''}; vF=exp(-pow(d*uFogDen,1.22)*1.2); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:
      kind === 'beam'
        ? `varying vec2 vQ;varying vec3 vC;varying float vF;
           void main(){ float y=vQ.y; float w=.12+y*.88; float x=abs(vQ.x)/w; float a=smoothstep(1.,.0,x)*(1.-smoothstep(.35,1.,y))*smoothstep(0.,.08,y); gl_FragColor=vec4(vC*a*vF,1.); }`
        : `varying vec2 vQ;varying vec3 vC;varying float vF;
           void main(){ float d=length(vQ); float a=pow(max(1.-d,0.),${kind === 'pool' ? '1.7' : '2.6'}); gl_FragColor=vec4(vC*a*vF,1.); }`,
  });
}
