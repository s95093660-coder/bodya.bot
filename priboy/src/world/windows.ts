// Окна: проём с настоящей глубиной, рамы и комнаты за стеклом. Всё считается в шейдере по лучу взгляда,
// поэтому у каждого из тысяч окон своя комната, а геометрии в них нет.
import { LAYER } from './atlas';
const CURTAIN = LAYER.curtain;

export const WINDOW_HEAD = /* glsl */ `
uniform highp sampler2D uTab;
float gSelf=1.,gLitK=0.,gRoomZ=0.,gRoomSun=0.,gCurt=0.,gShop=0.;vec3 gRoomA=vec3(0.),gTone=vec3(1.);
vec3 frameCol(float i){ return i<.5?vec3(.80,.79,.75):i<1.5?vec3(.16,.085,.05):vec3(.045,.05,.055); }
float box2(vec2 p,vec2 a,vec2 b){ vec2 s=step(a,p)*step(p,b); return s.x*s.y; }
/** Цвет точки комнаты. p — метры от левого нижнего угла, S — размеры, wall — какая грань: 0 бок, 1 пол/потолок, 2 дальняя стена. */
vec3 roomCol(vec3 p,vec3 S,float wall,vec4 h,float type){
  if(type<.5){
    vec3 w=h.x<.22?vec3(.60,.46,.28):h.x<.44?vec3(.36,.47,.44):h.x<.62?vec3(.62,.38,.30):h.x<.82?vec3(.60,.57,.47):vec3(.42,.40,.52);
    if(wall>.5&&wall<1.5) return p.y>S.y*.5?vec3(.78,.76,.70):mix(vec3(.30,.17,.09),vec3(.40,.25,.14),step(.5,fract(p.x*3.3+floor(p.z*1.4)*.37)));
    vec3 c=w*(.90+.10*step(.5,fract((wall>1.5?p.x:p.z)*(h.y>.5?5.:2.))));
    if(wall>1.5){ float x=p.x/S.x; float a=.10+.45*h.z;
      // шкаф, дверь, картина или полка с книгами у дальней стены
      c=mix(c,h.w<.4?vec3(.24,.13,.07):vec3(.55,.42,.27),box2(vec2(x,p.y),vec2(a,0.),vec2(a+.30,2.05)));
      c=mix(c,vec3(.12,.07,.04),box2(vec2(x,p.y),vec2(a+.145,.05),vec2(a+.155,2.)));
      float b=fract(a+.52); vec2 q=vec2(x-b,p.y); c=mix(c,vec3(.14,.09,.05),box2(q,vec2(-.012,1.18),vec2(.232,1.92))); c=mix(c,mix(vec3(.20,.44,.52),vec3(.86,.58,.26),smoothstep(1.3,1.8,p.y)),box2(q,vec2(.004,1.24),vec2(.216,1.86))); }
    return c;
  }
  if(type<1.5){
    // магазин: полки с товаром на стенах, светлая плитка на полу
    if(wall>.5&&wall<1.5) return p.y>S.y*.5?vec3(.80):vec3(.50,.49,.46)*(.82+.18*step(.04,fract(p.x*1.6))*step(.04,fract(p.z*1.6)));
    vec2 q=vec2(wall>1.5?p.x:p.z,p.y); float r=q.y/.46, i=floor(r), f=fract(r); if(q.y>2.32) return vec3(.62,.60,.56); if(f<.09) return vec3(.36,.35,.33);
    float k=floor(q.x/.15), a=h21(vec2(k,i)+h.xy*17.), b=h21(vec2(k,i)*1.7+h.zw*9.), top=.45+.45*a; float g=floor(k/5.); float hue=h21(vec2(g,i)+h.x*31.);
    vec3 c=hue<.2?vec3(.72,.12,.08):hue<.4?vec3(.84,.54,.10):hue<.55?vec3(.10,.42,.40):hue<.7?vec3(.76,.72,.62):hue<.85?vec3(.14,.24,.52):vec3(.22,.46,.16); c*=.65+.6*b;
    return f<top?c*(.72+.28*step(.12,fract(q.x/.15))):vec3(.20,.19,.18);
  }
  // офис: потолок со светильниками, серый ковёр, перегородки
  if(wall>.5&&wall<1.5) return p.y>S.y*.5?vec3(.55)+vec3(2.2)*step(.55,fract(p.x*.42))*step(.80,fract(p.z*.55)):vec3(.16,.18,.21);
  return mix(vec3(.46,.48,.50),h.x<.5?vec3(.14,.34,.44):vec3(.56,.40,.24),step(p.y,1.15)*step(.45,h.y));
}
/** Фасад рядом с игроком. Возвращает 1, если точка попала в проём; col — цвет рамы или откоса. */
float window(inout vec3 col,vec3 N,vec3 V,float aniso){
  int li=int(vData.x+.5); vec4 A=texelFetch(uTab,ivec2(li,2),0); if(A.z<=0.) return 0.;
  vec4 B=texelFetch(uTab,ivec2(li,3),0), C=texelFetch(uTab,ivec2(li,4),0); vec2 tu=vTuv*C.xy, cell=floor(tu), f=tu-cell, pm=vPq/vSurf.y;
  vec4 h=vec4(h21(cell+vData.z*7.31),h21(cell*3.1+vData.z*2.17),h21(cell*1.7+vData.z*3.3),h21(cell*2.3+vData.z*5.1)); gLitK=step(h.x,uLit); gTone=mix(vec3(1.,.66,.32),mix(vec3(.60,.80,1.),vec3(1.,.48,.40),step(.93,h.y)),step(.80,h.y));
  float type=mod(C.z,4.), arch=step(3.5,C.z); gShop=step(.5,type)*step(type,1.5);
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
  vec3 S=vec3(aM,type<.5?3.4+1.8*h.y:type<1.5?4.6:6.5), P=vec3(A.xy*aM+g,0.), d=v; d=mix(d,vec3(1e-3),step(abs(d),vec3(1e-3))); if(type>.5&&type<1.5) S.x*=2.;
  if(type>.5&&type<1.5) P.x+=mod(cell.x,2.)*aM.x;
  vec3 t3=vec3(d.x>0.?(S.x-P.x)/d.x:-P.x/d.x,d.y>0.?(S.y-P.y)/d.y:-P.y/d.y,S.z/d.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 R=P+d*t; float face=t==t3.z?2.:t==t3.y?1.:0.;
  gRoomA=roomCol(R,S,face,h,type); gRoomZ=R.z; vec3 L=R-vec3(S.x*.5,S.y*.92,S.z*.5); gRoomSun=1./(1.+dot(L,L)*(type<.5?.16:.05));
  if(st.z>.03){ vec2 s=R.xy+st.xy*(R.z/st.z)-A.xy*aM; if(type>.5&&type<1.5) s.x-=mod(cell.x,2.)*aM.x; gCurt=0.; if(s.x>0.&&s.y>0.&&s.x<W.x&&s.y<W.y) gRoomSun=-gRoomSun-.0001; }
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
    float isShop=gShop, sun=step(gRoomSun,0.), lamp=abs(gRoomSun); vec3 amb=skyCol(normalize(vec3(N.x,.55,N.z)))*(.35+.65*gVis);
    vec3 inside=gRoomA*(amb*(.05+.62*exp(-gRoomZ*.62))*1.7+uSunCol*sun*1.5*gSh*(1.-uNight)+gTone*lamp*(gLitK*uNight*2.6));
    if(isShop>.5) inside=gRoomA*(amb*.35+vec3(1.,.90,.74)*(.40+1.05*uNight)*(.45+.75*lamp));
    vec3 curt=outgoingLight*.75+diffuseColor.rgb*gTone*gLitK*uNight*1.25; inside=mix(inside,curt,gCurt);
    vec3 Ng=normalize(N+(vec3(h21(floor(vTuv)+vData.z),h21(floor(vTuv)*1.7+vData.z),h21(floor(vTuv)*2.3))-.5)*.035), R=reflect(V,Ng); float nv=max(dot(-V,Ng),0.), fr=.045+.90*pow(1.-nv,4.2); if(vData.x>${CURTAIN}.-.5&&vData.x<${CURTAIN}.+.5) fr=.30+.66*pow(1.-nv,3.);
    vec3 gl=mix(inside,envCol(R),fr)+uSunCol*pow(max(dot(R,uSunDir),0.),420.)*7.*gSh*(1.-uNight);
    outgoingLight=mix(outgoingLight,gl,gGlass); }
  } else`;
