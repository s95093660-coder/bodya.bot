// Окна: проём с настоящей глубиной, рамы и комнаты за стеклом. Всё считается в шейдере по лучу взгляда,
// поэтому у каждого из тысяч окон своя комната, а геометрии в них нет.
import { LAYER } from './atlas';
const CURTAIN = LAYER.curtain;

export const WINDOW_HEAD = /* glsl */ `
uniform highp sampler2D uTab;
uniform highp sampler2DArray uRoom;
float gSelf=1.,gLitK=0.,gRoomSun=0.,gCurt=0.,gShop=0.;vec4 gRoomT=vec4(0.);vec3 gTone=vec3(1.);
vec3 frameCol(float i){ return i<.5?vec3(.80,.79,.75):i<1.5?vec3(.16,.085,.05):vec3(.045,.05,.055); }
float box2(vec2 p,vec2 a,vec2 b){ vec2 s=step(a,p)*step(p,b); return s.x*s.y; }
/** Фасад рядом с игроком. Возвращает 1, если точка попала в проём; col — цвет рамы или откоса. */
float window(inout vec3 col,vec3 N,vec3 V,float aniso){
  int li=int(vData.x+.5); vec4 A=texelFetch(uTab,ivec2(li,2),0); if(A.z<=0.) return 0.;
  vec4 B=texelFetch(uTab,ivec2(li,3),0), C=texelFetch(uTab,ivec2(li,4),0); vec2 tu=vTuv*C.xy, cell=floor(tu), f=tu-cell, pm=vPq/vSurf.y;
  float type=mod(C.z,4.), arch=step(3.5,C.z), sd=floor(vData.z+.5), rl=0.; gShop=step(.5,type)*step(type,1.5);
  // сколько проёмов приходится на одну комнату и какой по счёту этот
  vec2 nr=vec2(1.), at=cell; bool hall=false;
  if(gShop>.5){ float sp=floor(sd/64.); hall=sp>2.5; nr.x=sp<.5?2.:sp<1.5?3.:4.; at.x+=mod(floor(sd/8.),8.); rl=hall?18.+mod(sd,2.):10.+mod(sd,8.); }
  else if(type>1.5&&type<2.5) nr=vec2(4.,2.);
  vec2 rc=floor(at/nr), rp=at-rc*nr; if(gShop>.5) rc=vec2(0.);
  vec4 h=vec4(h21(rc+vData.z*7.31),h21(rc*3.1+vData.z*2.17),h21(rc*1.7+vData.z*3.3),h21(rc*2.3+vData.z*5.1)); gLitK=step(h.x,uLit); gTone=h.y<.80?vec3(1.10,.94,.74):h.y<.93?vec3(.72,.90,1.20):vec3(1.15,.66,.58);
  if(type<.5){ rl=floor(fract(h.y*7.13+h.z*3.71)*6.6); if(rl>5.5) rl=7.; } else if(type>2.5){ rl=6.; gLitK=1.; gTone=vec3(.95,1.,.92); } else if(type>1.5) rl=sd>247.5?sd-232.:8.+step(.5,h.w);
  vec2 q=(f-A.xy)/A.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 0.;
  // метров на тайл: из производных, поэтому подходит любой длине стены
  vec2 ux=dFdx(tu),uy=dFdy(tu),mx=dFdx(pm),my=dFdy(pm); vec2 M=vec2(dot(vec2(mx.x,my.x),vec2(ux.x,uy.x))/max(dot(vec2(ux.x,uy.x),vec2(ux.x,uy.x)),1e-9),dot(vec2(mx.y,my.y),vec2(ux.y,uy.y))/max(dot(vec2(ux.y,uy.y),vec2(ux.y,uy.y)),1e-9)); vec2 aM=abs(M), W=A.zw*aM; float px=max(length(mx),length(my))*.6;
  if(arch>.5){ vec2 a=vec2(q.x-.5,(q.y-1.)*W.y/W.x+.5); if(a.y>0.&&length(a)>.5) return 0.; }
  vec3 T=vec3(N.z,0.,-N.x); vec3 v=vec3(dot(V,T)*sign(M.x),V.y*sign(M.y),max(-dot(V,N),.02));
  vec2 o=q*W; vec2 g=o+v.xy/v.z*B.w; vec3 st=vec3(dot(uSunDir,T)*sign(M.x),uSunDir.y*sign(M.y),dot(uSunDir,N));
  bool side=g.x<0.||g.y<0.||g.x>W.x||g.y>W.y; if(arch>.5&&!side){ vec2 a=vec2(g.x/W.x-.5,(g.y-W.y)/W.x+.5); side=a.y>0.&&length(a)>.5; }
  if(side){ // откос: нижний светлый (подоконник), верхний в тени
    float k=g.y<0.?1.05:g.y>W.y?.42:.70; col*=k; gSelf=st.z>0.?(g.y<0.?.8:g.y>W.y?0.:(g.x<0.?step(0.,st.x):step(st.x,0.))*.8):0.; return 1.; }
  { vec2 s=g+st.xy/max(st.z,.05)*B.w; gSelf=st.z>0.&&s.x>0.&&s.y>0.&&s.x<W.x&&s.y<W.y?1.:0.; }
  vec2 p=g/W; float pw=W.x/B.x, ex=min(fract(p.x*B.x),1.-fract(p.x*B.x))*pw, e=min(min(g.x,W.x-g.x)-B.z*.35,min(ex,min(g.y,W.y-g.y)-B.z*.2)); if(B.y>0.) e=min(e,abs(p.y-1.+B.y)*W.y-B.z*.1); if(arch>.5){ vec2 a=vec2(p.x-.5,(g.y-W.y)/W.x+.5); if(a.y>0.) e=min(e,(.5-length(a))*W.x-B.z*.4); }
  float fr=1.-smoothstep(B.z*.55-px,B.z*.55+px,e); vec3 fc=frameCol(C.w)*(.82+.18*smoothstep(0.,B.z*.5,e));
  // дверь магазина: ручки
  if(type>.5&&type<1.5&&B.x>3.5){ float hd=box2(vec2(abs(g.x-W.x*.5),g.y),vec2(.09,.85),vec2(.125,1.35)); fc=mix(fc,vec3(.6),hd); fr=max(fr,hd); }
  gGlass=1.-fr;
  // комната за стеклом
  vec3 S=vec3(nr*aM,0.); S.z=S.y*(type<.5||type>2.5?1.45:type<1.5?1.51:1.93); vec2 o0=(rp+A.xy)*aM; if(gShop>.5&&aM.y<2.2){ S=vec3(5.6,2.75,4.2); o0+=vec2(1.,1.05); } vec3 P=vec3(o0+g,0.), d=mix(v,vec3(1e-3),step(abs(v),vec3(1e-3)));
  vec3 t3=vec3(d.x>0.?(S.x-P.x)/d.x:-P.x/d.x,d.y>0.?(S.y-P.y)/d.y:-P.y/d.y,S.z/d.z), R=P+d*min(t3.x,min(t3.y,t3.z)); gRoomSun=1.;
  // снимок комнаты сделан с расстояния, равного её глубине: место точки на нём — простая перспектива
  { vec3 rn=clamp(R/S,0.,1.); vec2 ru=.5+(rn.xy-.5)/(1.+rn.z); if(gShop<.5&&h.z>.5) ru.x=1.-ru.x; gRoomT=textureLod(uRoom,vec3(clamp(ru,.004,.996),rl),max(log2(max(px*1.3*max(1./S.x,.7/S.y)*float(textureSize(uRoom,0).x),1e-3)),0.)); }
  if(st.z>.03){ vec2 s=R.xy+st.xy*(R.z/st.z)-o0; gCurt=0.; if(s.x>0.&&s.y>0.&&s.x<W.x&&s.y<W.y) gRoomSun=-1.; }
  // шторы, тюль, жалюзи
  if(type<.5){ vec2 c=(g+v.xy/v.z*.1)/W; float cx=abs(c.x-.5)*2., k=0.; vec3 cc=h.w<.25?vec3(.66,.60,.48):h.w<.45?vec3(.50,.20,.14):h.w<.62?vec3(.22,.36,.42):h.w<.8?vec3(.62,.44,.20):vec3(.52,.54,.50);
    if(h.z<.38) k=smoothstep(-.02,.02,cx-(.74-.42*h.w)); else if(h.z<.66){ k=.52+.40*smoothstep(-.02,.02,cx-(.8-.3*h.w)); cc=vec3(.66,.65,.60); } else if(h.z<.80){ k=step(.92-.75*h.w,c.y); cc=vec3(.60,.57,.49)*(.86+.14*step(.25,fract(c.y*W.y*18.))); }
    if(k>0.){ cc*=.80+.20*sin(c.x*W.x*46.+h.x*20.+sin(c.y*5.)*.6); gCurt=k; col=cc; } }
  if(fr>.5||gCurt<=0.) col=mix(col,fc,fr); else col=mix(col,fc,fr); if(gCurt<=0.&&fr<.01) col=vec3(.02);
  return 1.;
}`;

/** Стекло в готовой точке: свет комнаты плюс отражение улицы. */
export const WINDOW_OUT = /* glsl */ `
  if(gNearW>.5){ if(gGlass>.01){
    float sun=step(gRoomSun,0.); vec3 amb=skyCol(normalize(vec3(N.x,.55,N.z)))*(.35+.65*gVis);
    // дневной свет и лампы сняты раздельно: каждую часть освещаем своим источником
    vec3 lampC=gShop>.5?vec3(1.,.95,.86)*(.95+.95*uNight):gTone*(gLitK*uNight*1.9);
    vec3 inside=gRoomT.rgb*((1.-gRoomT.a)*(amb*2.6+uSunCol*.10*gVis*(1.-uNight))+gRoomT.a*(lampC+amb*.22)+uSunCol*sun*1.1*gSh*(1.-uNight));
    vec3 curt=outgoingLight*.75+diffuseColor.rgb*gTone*gLitK*uNight*1.25; inside=mix(inside,curt,gCurt);
    vec3 Ng=normalize(N+(vec3(h21(floor(vTuv)+vData.z),h21(floor(vTuv)*1.7+vData.z),h21(floor(vTuv)*2.3))-.5)*.035), R=reflect(V,Ng); float nv=max(dot(-V,Ng),0.), fr=.045+.90*pow(1.-nv,4.2); if(vData.x>${CURTAIN}.-.5&&vData.x<${CURTAIN}.+.5) fr=.30+.66*pow(1.-nv,3.);
    vec3 gl=mix(inside,envCol(R),fr)+uSunCol*pow(max(dot(R,uSunDir),0.),420.)*7.*gSh*(1.-uNight);
    outgoingLight=mix(outgoingLight,gl,gGlass); }
  } else`;
