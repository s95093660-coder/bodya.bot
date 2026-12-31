// Материал машин: лак с отражениями, стекло, хром, фары, номера, плёнки. Один шейдер на кузов и второй, прозрачный, на стёкла.
import * as THREE from 'three';
import { patch, U } from './materials';

export const MAX_WHEELS = 6;
export interface CarUniforms {
  uPaint: { value: THREE.Color }; uPaint2: { value: THREE.Color };
  /** фары, стоп, поворотники, мигалка */
  uLights: { value: THREE.Vector4 };
  /** поворот руля, угол вращения, ход подвески, грязь */
  uWheel: { value: THREE.Vector4 };
  /** xyz центра колеса, w: 0 — не поворачивается, 1 + наклон вилки — управляемое */
  uCenters: { value: THREE.Vector4[] };
  /** блеск лака, металлик, перелив, номер плёнки */
  uFinish: { value: THREE.Vector4 };
  uWrapCol: { value: THREE.Color };
  /** подсветка днища, чёрный — выключена */
  uNeon: { value: THREE.Color };
  uPlate: { value: THREE.Texture | null };
  uMap: { value: THREE.Texture };
  uMapA: { value: THREE.Vector4 }; uMapB: { value: THREE.Vector4 }; uMapC: { value: THREE.Vector4 };
  /** затемнение стёкол 0…1, полуширина, полудлина, высота подоконной линии */
  uBody: { value: THREE.Vector4 };
}

/** Отражения: в городе — небо и силуэт домов, в студии — мягкие лампы-полосы над машиной. */
const ENV = /* glsl */ `

float strip(vec2 p,vec2 c,vec2 h,float s){ vec2 q=smoothstep(h+s,h-s,abs(p-c)); return q.x*q.y; }
/** Где стоит машина (x, z) и насколько тесно вокруг домами. */
vec3 gStreet=vec3(0.);
vec3 envCar(vec3 r){
  if(uStudio>.4){
    vec3 c=mix(vec3(.10,.13,.15),vec3(.20,.24,.27),smoothstep(-.05,.9,r.y));
    c+=vec3(.55,.60,.64)*smoothstep(-.01,.07,r.y)*(1.-smoothstep(.10,.40,r.y));
    if(r.y>.04){ vec2 p=r.xz/r.y*2.4; float s=.10+.10*(1.-r.y); c+=vec3(2.7,2.65,2.5)*(strip(p,vec2(-1.55,0.),vec2(.50,3.6),s)+strip(p,vec2(1.55,0.),vec2(.50,3.6),s)); c+=vec3(1.1,1.15,1.2)*strip(p,vec2(0.,5.4),vec2(3.4,.5),s*2.)+vec3(1.1,1.15,1.2)*strip(p,vec2(0.,-5.4),vec2(3.4,.5),s*2.); }
    return mix(vec3(.030,.038,.042),c,smoothstep(-.05,.035,r.y))*mix(.10,1.,clamp(uStudio*2.222-1.222,0.,1.));
  }
  vec3 up=skyCol(r); up=mix(vec3(dot(up,vec3(.34,.46,.20))),up,.52); float a=atan(r.x,r.z), built=gStreet.z;
  // дома вокруг: чем теснее улица, тем выше силуэт; при движении он ползёт по кузову
  float g=a*2.1+dot(gStreet.xy,vec2(.023,.019)), b0=h21(vec2(floor(g),3.)), b1=h21(vec2(floor(g)+1.,3.)), sil=.05+.028*sin(a*3.+1.)+built*(.13+.24*mix(b0,b1,smoothstep(.86,1.,fract(g))));
  vec3 wall=mix(uGroundCol*1.05,uHorizon*(.40+.22*b0),.45)*mix(vec3(1.),vec3(1.06,1.,.92),b0);
  #if GL > 0
  if(uNight>.02&&r.y>-.02){
    // витрины у земли, окна выше и фонари над дорогой
    float u=a*13.+dot(gStreet.xy,vec2(.22,.18)), shop=smoothstep(.0,.02,r.y)*smoothstep(.115,.075,r.y)*smoothstep(.0,.1,fract(u))*smoothstep(1.,.8,fract(u)); float sh=h21(vec2(floor(u),7.));
    vec2 wc=vec2(a*24.+dot(gStreet.xy,vec2(.35,.3)),r.y*30.), wf=abs(fract(wc)-.5); float win=step(.64,h21(floor(wc)))*smoothstep(.42,.24,wf.x)*smoothstep(.42,.24,wf.y)*step(.12,r.y);
    wall+=uNight*(mix(vec3(1.25,.92,.55),vec3(.8,.95,1.05),step(.72,sh))*shop*(.35+.75*sh)*(.25+.75*built)+vec3(1.,.70,.36)*win*.75);
    vec2 q=(gStreet.xy+r.xz/max(r.y,.10)*6.4)/vec2(13.,13.), f=(fract(q)-.5)*13.; up+=uNight*vec3(2.6,1.75,.95)*exp(-dot(f,f)*.55)*smoothstep(.16,.42,r.y)*(.3+.7*built);
  }
  #endif
  return mix(uGroundCol*.92,mix(wall,up,smoothstep(sil-.03,sil+.03,r.y)),smoothstep(-.10,.0,r.y));
}`;
const HEAD = `uniform vec3 uPaint,uPaint2,uWrapCol,uNeon;uniform vec4 uLights,uWheel,uFinish,uMapA,uMapB,uMapC,uBody;uniform sampler2D uPlate,uMap;flat varying vec4 vCar;varying vec4 vCol;varying vec2 vTuv;varying vec3 vLocal,vLN;${ENV}
/** Карта мелких деталей: вид сбоку, сверху, спереди и сзади на одной картинке. */
float detail(){
  if(vCar.z<.5) return .8;
  if(vLN.y<-.55) return .5; vec3 a=abs(vLN); vec3 dx=dFdx(vLocal), dy=dFdy(vLocal); float sx=sign(vLocal.x); vec2 u,gx,gy;
  if(a.y>max(a.x,a.z)){ u=vec2(vLocal.z*uMapA.x+uMapA.y,abs(vLocal.x)*uMapB.x+uMapB.y); gx=vec2(dx.z*uMapA.x,dx.x*sx*uMapB.x); gy=vec2(dy.z*uMapA.x,dy.x*sx*uMapB.x); }
  else if(a.x>a.z){ u=vec2(vLocal.z*uMapA.x+uMapA.y,vLocal.y*uMapA.z+uMapA.w); gx=vec2(dx.z*uMapA.x,dx.y*uMapA.z); gy=vec2(dy.z*uMapA.x,dy.y*uMapA.z); }
  else { u=vec2(abs(vLocal.x)*uMapC.x+(vLN.z>0.?uMapC.y:uMapC.z),vLocal.y*uMapB.z+uMapB.w); gx=vec2(dx.x*sx*uMapC.x,dx.y*uMapB.z); gy=vec2(dy.x*sx*uMapC.x,dy.y*uMapB.z); }
  return textureGrad(uMap,u,gx,gy).r;
}`;
const VERT = `
  vCar=aCar; vCol=vec4(aCol.rgb*aCol.rgb,aCol.a); vTuv=aUv; vLN=objectNormal; vLocal=transformed;
  { int wi=int(mod(aCar.y+.5,16.));
    if(wi<${MAX_WHEELS}){ vec4 ct=uCenters[wi];
      vec3 p=transformed-ct.xyz; float a=aCar.y>15.5?0.:uWheel.y; float c=cos(a),s=sin(a);
      p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
      if(ct.w>.5) p=steerTurn(p,uWheel.x,ct.w-1.);
      transformed=p+ct.xyz+vec3(0.,uWheel.z,0.); } }`;
const VERTN = `
  { int wi=int(mod(aCar.y+.5,16.));
    if(wi<${MAX_WHEELS}){ float a=aCar.y>15.5?0.:uWheel.y; float c=cos(a),s=sin(a);
      objectNormal=vec3(objectNormal.x,c*objectNormal.y-s*objectNormal.z,s*objectNormal.y+c*objectNormal.z);
      if(uCenters[wi].w>.5) objectNormal=steerTurn(objectNormal,uWheel.x,uCenters[wi].w-1.); } }`;

/** Плёнки поверх краски: рисунок считается по координатам кузова, поэтому ложится на любую машину. */
const WRAP = `
  /** Граница свежей краски: меньше нуля — уже покрашено. */
  float gEdge(vec3 p){ return p.z/uBody.z-((uFinish.w-9.)/.48*2.4-1.2)+.045*sin(p.y*11.+p.x*4.)+.02*sin(p.y*27.-p.x*9.); }
  float gWrap(vec3 p,vec3 n){ int w=int(uFinish.w+.5); if(w==0) return 0.; float t=p.z/uBody.z, y=(p.y-uBody.w)/.5, x=abs(p.x)/uBody.y, a=0.;
    if(w==1){ a=step(abs(x-.24),.10)*step(.35,n.y+.55*step(.9,abs(n.z))); }
    else if(w==2){ float d=p.y-uBody.w-.10*p.z/uBody.z; a=smoothstep(.055,.045,abs(d+.20))+smoothstep(.018,.010,abs(d+.29)); a*=step(.74,x)*step(.25,abs(n.x)+abs(n.z)); }
    else if(w==3){ float d=p.y-uBody.w+.10*sin(p.z*3.2+.6)+.05*sin(p.z*7.1)-.12*t; a=smoothstep(.012,-.012,d+.16); }
    else if(w==4){ vec2 c=vec2(p.z,p.y+p.x*.6)*5.5; vec2 i=floor(c),f=fract(c); float h=h21(i+floor(f.x+f.y)*17.); a=step(.52,h)*smoothstep(-.9,.55,-t+.35*h21(i*1.7)); }
    else if(w==5){ float d=t*1.25+(p.y-uBody.w)*.9; a=smoothstep(-.03,.03,d-.12)*step(d,.62)+smoothstep(-.03,.03,d-.70)*step(d,.78); a*=step(.3,abs(n.x)+n.y); }
    else if(w==6){ float k=.5+.5*sin(p.z*9.+sin(p.y*7.+p.z*2.)*2.4+p.x*4.); a=smoothstep(.62,.68,k); }
    else if(w==7){ vec2 c=vec2(p.z,p.y)*6.; a=mod(floor(c.x)+floor(c.y),2.)*smoothstep(.15,-.75,t+.25*h21(floor(c))); a*=step(.3,abs(n.x)+n.y); }
    else if(w==8){ a=smoothstep(.75,-.55,t); }
    else if(w==9){ a=smoothstep(.02,-.02,gEdge(p)); }
    return clamp(a,0.,1.); }`;

function make(cu: CarUniforms, glass: boolean): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }); m.shadowSide = THREE.FrontSide; if (glass) { m.transparent = true; m.depthWrite = false; }
  patch(m, {
    key: glass ? 'carglass' : 'car', uniforms: { ...cu, uStudio: U.uStudio } as never, replaceColor: true,
    vertHead: `attribute vec4 aCar,aCol;attribute vec2 aUv;uniform vec4 uWheel;uniform vec4 uCenters[${MAX_WHEELS}];flat varying vec4 vCar;varying vec4 vCol;varying vec2 vTuv;varying vec3 vLocal,vLN;
/** Поворот вокруг стойки: у машин она вертикальна, у мотоциклов наклонена назад на k. */
vec3 steerTurn(vec3 p,float a,float k){ vec3 u=normalize(vec3(0.,1.,-k)); float c=cos(a),s=sin(a); return p*c+cross(u,p)*s+u*dot(u,p)*(1.-c); }`,
    vertBegin: VERT, fragHead: HEAD + (glass ? '' : WRAP),
    // виды: 0 краска, 1 вторая краска, 2 стекло, 3 хром, 4 пластик и резина, 5 фара, 6 стоп, 7 номер и надписи, 8 цвет, 9 и 10 мигалки, 11 поворотник, 12 салон, 13 чёрный глянец, 14 металл, 15 днище, 16 надпись на борту, 17 стекло фары, 18 светящийся короб
    fragColor: glass ? `float gK=vCar.x, gD=detail(); diffuseColor.rgb=vec3(.012,.018,.020);` : `
      float gK=vCar.x, gD=detail(), gS=min(gD*1.25,1.), gC=smoothstep(.87,.97,gD); vec3 col=vCol.rgb; float gW=0.;
      if(gK<.5||gK>.9&&gK<1.5){ vec3 b=gK<.5?uPaint:uPaint2; gW=gWrap(vLocal,normalize(vLN)); col=mix(b,uWrapCol,gW)*vCol.rgb*mix(gS,1.,gC); }
      else if(gK>6.5&&gK<7.5||gK>15.5&&gK<16.5) { vec4 t=texture2D(uPlate,vTuv); col=t.rgb; if(t.a<.5) discard; }
      else col*=gS;
      float dirt=uWheel.w*smoothstep(1.1,.15,vLocal.y)*(.5+.5*vnoise(vLocal.xz*6.+vLocal.y*5.));
      col=mix(col,vec3(.30,.24,.17),dirt*(gK<2.5||gK>12.5?.8:.3)); if(gC>.01) col=mix(col,vec3(.62),gC);
      diffuseColor.rgb*=col*vCol.a;`,
    fragOut: glass ? `
      gStreet=vec3(vWPos.xz,clamp(1.15-gVis*1.2,0.,1.));
      vec3 R=reflect(V,N); float nv=abs(dot(V,N)), day=1.-uNight, sp=max(dot(R,uSunDir),0.), fr=.07+.85*pow(1.-nv,4.); vec3 ec=envCar(R);
      if(gK<2.5){ float tint=mix(.30,.93,uBody.x); outgoingLight=mix(vec3(.010,.016,.018)*(.4+.6*day),ec,fr)+uSunCol*pow(sp,260.)*3.5*day; diffuseColor.a=clamp(max(tint,fr*1.05)+pow(sp,260.)*day,0.,1.); }
      else { outgoingLight=ec*fr+uSunCol*pow(sp,200.)*3.*day+vec3(1.,.96,.88)*uLights.x*1.6; diffuseColor.a=clamp(.10+fr+uLights.x*.55+pow(sp,200.)*day,0.,1.); }` : `
      gStreet=vec3(vWPos.xz,clamp(1.15-gVis*1.2,0.,1.)); vec3 R=reflect(V,N); float nv=max(dot(-V,N),0.), day=1.-uNight, sp=max(dot(R,uSunDir),0.), rx=smoothstep(.45,.95,gS)*vCol.a*(1.-dirt*.8);
      if(gK<1.5){
        outgoingLight*=mix(1.,.50+.62*smoothstep(-.55,.95,N.y),uNight*step(uStudio,.0));
        float gl=uFinish.x, fr=(.045+.80*pow(1.-nv,4.4))*mix(.22,1.,gl)*rx; vec3 ec=envCar(mix(N,R,mix(.35,1.,gl)));
        float fl=uFinish.y; outgoingLight*=mix(1.,.62+.62*nv*nv,fl); outgoingLight+=diffuseColor.rgb*ec*fl*.55*rx*gl;
        if(uFinish.z>.001){ vec3 h=.5+.5*cos(6.283*(vec3(.0,.33,.67)+nv*1.1+vLocal.y*.12)); outgoingLight=mix(outgoingLight,outgoingLight*(.35+1.3*h)+h*.05,uFinish.z*(1.-gC)); }
        outgoingLight=mix(outgoingLight,ec,clamp(fr+gC*.7,0.,.95));
        outgoingLight+=uSunCol*(pow(sp,240.)*3.2+pow(sp,26.)*(.10+.16*fl))*gl*day*rx;
        if(uFinish.w>8.5){ float e=gEdge(vLocal); outgoingLight+=(uWrapCol*1.6+.35)*exp(-e*e*900.)*1.5+uWrapCol*exp(-max(-e,0.)*9.)*step(e,0.)*.55; }
      } else if(gK<2.5){
        float fr=.16+.74*pow(1.-nv,3.2); vec3 ec=envCar(R); ec=mix(vec3(dot(ec,vec3(.33))),ec,.7); outgoingLight=mix(outgoingLight*.6,ec,fr*rx)+uSunCol*pow(sp,240.)*3.*day;
      } else if(gK<3.5){ outgoingLight=mix(outgoingLight*.35,envCar(R)*vCol.rgb,.86*rx)+uSunCol*pow(sp,60.)*1.2*day*rx; }
      else if(gK<4.5){ outgoingLight+=envCar(R)*(.012+.10*pow(1.-nv,4.))*rx; }
      else if(gK<5.5){ float p=gS; outgoingLight=mix(outgoingLight*(.25+.9*p),envCar(R),(.10+.6*pow(1.-nv,3.))+.25*p)+vec3(1.,.95,.84)*uLights.x*(.25+3.4*p*p)*(.45+.55*nv); }
      else if(gK<6.5){ float p=gS; outgoingLight=mix(outgoingLight*(.55+.8*p),envCar(R),.05+.55*pow(1.-nv,3.5))+vec3(1.,.045,.025)*(uLights.y*(.6+2.6*p)+uLights.x*(.12+.75*p)); }
      else if(gK>17.5){ outgoingLight+=diffuseColor.rgb*(.10+1.25*uNight); }
      else if(gK<7.5){ outgoingLight+=diffuseColor.rgb*mix(uNight*.35,.45+.75*uNight,step(.505,vTuv.y)); }
      else if(gK>15.5){ outgoingLight+=diffuseColor.rgb*uNight*.12; }
      else if(gK>8.5&&gK<9.5) outgoingLight+=vec3(1.,.06,.04)*uLights.w*4.*step(.5,fract(uTime*2.2))+envCar(R)*.08;
      else if(gK>9.5&&gK<10.5) outgoingLight+=vec3(.08,.25,1.)*uLights.w*5.*step(.5,fract(uTime*2.2+.5))+envCar(R)*.08;
      else if(gK>10.5&&gK<11.5) outgoingLight+=envCar(R)*(.05+.4*pow(1.-nv,3.5))+vec3(1.,.5,.05)*(abs(uLights.z)>1.5?1.:step(.5,uLights.z*sign(vLocal.x)))*2.6*step(.5,fract(uTime*1.6));
      else if(gK>12.5&&gK<13.5) outgoingLight=mix(outgoingLight,envCar(R),(.05+.7*pow(1.-nv,4.))*rx)+uSunCol*pow(sp,160.)*1.6*day*rx;
      else if(gK>13.5&&gK<14.5){ vec3 ec=envCar(normalize(mix(R,N,.25))); outgoingLight=mix(outgoingLight*.55,ec*(vCol.rgb*.85+.10),.62*rx)+uSunCol*vCol.rgb*pow(sp,34.)*.9*day*rx; }
      outgoingLight+=uNeon*(diffuseColor.rgb*1.1+.10)*smoothstep(uBody.w*.95,.06,vLocal.y)*(.75-.45*normalize(vLN).y)*(.06+1.5*uNight);`,
  });
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${VERTN}`).replace('vLN=objectNormal;', 'vLN=normal;'); };
  return m;
}
export const makeCarMaterial = (u: CarUniforms) => make(u, false);
export const makeCarGlass = (u: CarUniforms) => make(u, true);
