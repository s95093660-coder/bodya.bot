// Студия: отдельная сцена со своим светом для примерочной, парикмахерской и автосалона.
// Пока она открыта, город не рисуется: на телефоне это дешевле, а вещь видно одинаково хорошо днём и ночью.
import * as THREE from 'three';
import { clamp, damp, dampAngle, smooth, wrapPi } from '../core/math';
import type { CarVisual } from '../entities/carvisual';
import { Human } from '../entities/rig';
import type { Look } from '../../shared/wardrobe';
import { U } from '../world/materials';
import type { Game } from './game';
import type { Post } from './post';

/** Ракурс. Для людей d — расстояние в метрах, для машин — доля от расстояния, с которого видно всю машину. */
export interface View { h: number; d: number; fov?: number; p?: number; /** сдвиг точки взгляда вперёд по машине */ z?: number; /** куда повернуть */ a?: number }
const SCREEN = 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
const HASH = 'float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}';

export class Studio {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(30, 1, 0.08, 90);
  human: Human | null = null; car: CarVisual | null = null;
  private g: Game; private key = new THREE.DirectionalLight('#fff3df', 2.9); private rim = new THREE.DirectionalLight('#9fd8ff', 2.2); private hemi = new THREE.HemisphereLight('#e4f0ff', '#51605f', 1.75);
  private bg: THREE.ShaderMaterial; private floor: THREE.ShaderMaterial; private ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private stage: THREE.Mesh; private mirror = new THREE.Group();
  private a = 0; private va = 0; private p = 0.06; private wantP: number | null = null; private v: View = { h: 0.95, d: 5 }; private cur: View = { h: 0.95, d: 5 }; private zoom = 1; private spin = 0; private turn = 0; private tint = new THREE.Color('#25c2b7'); private want = new THREE.Color('#25c2b7'); private free = 0; private on = false;
  private dark = { value: 0 }; private wantDark = 0; private neon = new THREE.Color(0, 0, 0); private wantNeon = new THREE.Color(0, 0, 0); private go: number | null = null; private rad = 2; /** машина за спиной работника: мигает маячками */ behind: CarVisual | null = null; siren = false;

  constructor(g: Game) {
    this.g = g; const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.bg = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uT: { value: this.tint }, uD: this.dark, uC: { value: new THREE.Vector3(0, 0, 1) } }, vertexShader: SCREEN, fragmentShader: `uniform vec3 uT,uC;uniform float uD;varying vec2 vP;${HASH}
      void main(){ vec2 q=(vP-uC.xy)*vec2(uC.z,1.); float r=length(q*vec2(.8,1.)); vec3 t=sqrt(max(uT,vec3(0.)));
        float l=dot(t,vec3(.3,.59,.11)); vec3 w=mix(vec3(l),t,.62)*(.44/max(l,.2)); vec3 c=mix(w,mix(vec3(.030,.085,.115),w,.10),smoothstep(0.,1.25,r));
        float ray=pow(max(0.,1.-abs(q.x*.9+(q.y-1.)*.22)),5.)*smoothstep(-.7,1.,q.y)*.05; c+=t*ray; c*=mix(1.,.17,uD); gl_FragColor=vec4(c+(h2(gl_FragCoord.xy)-.5)/200.,1.); }` });
    const b = new THREE.Mesh(quad, this.bg); b.frustumCulled = false; b.renderOrder = -20; this.scene.add(b);
    this.floor = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: { value: this.tint }, uR: { value: 0.9 }, uK: { value: new THREE.Vector2(0.4, 0.4) }, uA: { value: 0 }, uB: { value: new THREE.Vector4(0, 0, 0, 0) }, uBK: { value: new THREE.Vector2(1, 1) }, uD: this.dark, uN: { value: this.neon } }, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform vec3 uT,uN;uniform vec4 uB;uniform float uR,uA,uD;uniform vec2 uK,uBK;varying vec3 vW;${HASH}
      void main(){ float s=sin(uA),c=cos(uA); vec2 w=vec2(c*vW.x-s*vW.z,s*vW.x+c*vW.z); float r=length(vW.xz)/uR; vec3 t=sqrt(max(uT,vec3(0.)));
        vec2 q=max(abs(w)-uK*vec2(.72,.80),0.)/(uK*.62+.02); float sh=exp(-dot(q,q)*2.4);
        if(uB.w>0.){ float s2=sin(uB.z),c2=cos(uB.z); vec2 v=vW.xz-uB.xy,b=vec2(c2*v.x-s2*v.y,s2*v.x+c2*v.y); q=max(abs(b)-uBK*vec2(.72,.80),0.)/(uBK*.62+.02); sh=max(sh,exp(-dot(q,q)*2.4)); }
        float l=dot(t,vec3(.3,.59,.11)); vec3 lit=mix(vec3(l),t,.55)*(.40/max(l,.2)); float glow=exp(-r*r*.38); vec3 col=mix(mix(vec3(.04,.10,.13),lit,.12),lit,glow); col*=(1.-.78*sh)*mix(1.,.17,uD);
        vec2 e=abs(w)-uK*vec2(.88,.93); float nd=length(max(e,0.))+min(max(e.x,e.y),0.); float na=nd<0.?.55+.45*smoothstep(-.6,0.,nd):exp(-nd*nd*2.6)*.62+exp(-nd*2.3)*.38; vec3 ne=uN*na*mix(.16,1.,uD); col+=ne;
        gl_FragColor=vec4(col+(h2(gl_FragCoord.xy)-.5)/200.,mix(1.,.0,smoothstep(1.4,3.6,r))*max(mix(mix(.80,.90,uD),.97,sh),min(1.,max(ne.r,max(ne.g,ne.b))))); }` });
    const f = new THREE.Mesh(new THREE.CircleGeometry(1, 64), this.floor); f.rotation.x = -Math.PI / 2; f.renderOrder = -5; this.stage = f; this.scene.add(f);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 120), new THREE.MeshBasicMaterial({ color: this.tint, toneMapped: false })); this.ring.rotation.x = -Math.PI / 2; this.scene.add(this.ring);
    this.key.position.set(2.6, 4.2, 4.4); this.rim.position.set(-3.4, 3.2, -4.2); this.scene.add(this.key, this.rim, this.hemi, this.mirror);
  }
  get open() { return this.on; }

  /** Показывает человека. ring — цвет подсветки. */
  person(l: Look, view: View, ring = '#25c2b7') {
    this.drop(); this.start(view); if (!this.human) { this.human = new Human(l, 2); this.human.mode = 'free'; this.scene.add(this.human.root); } else this.human.setLook(l);
    for (let i = 0; i < 12; i++) this.human.update(0.05, 0, i === 0); this.a = 0.34; this.glow(ring); this.size(0.62, 0.26, 0.24); this.tint.copy(this.want);
  }
  look(l: Look, turn = true) { if (!this.human) return; this.human.setLook(l); if (turn) { this.a = 0.34; this.va = 0; this.turn = 1; } }
  /** Работник на фоне своей машины или груза. at — где стоит то, что за спиной: x, z, поворот. */
  crew(l: Look, view: View, ring: string, back: CarVisual | THREE.Object3D | null, at: [number, number, number], half: [number, number]) {
    this.person(l, view, ring); if (!back) return; const o = 'mesh' in back ? (back as CarVisual).mesh : back; if ('mesh' in back) { const c = back as CarVisual; c.lod(0); c.u.uLights.value.set(0.55, 0, 0, 0); this.behind = c; }
    o.castShadow = false; o.position.set(at[0], 0, at[1]); o.rotation.y = at[2]; this.mirror.add(o); const F = this.floor.uniforms; F.uB.value.set(at[0], at[1], at[2], 1); F.uBK.value.set(half[0], half[1]); this.size(1.7, 0.26, 0.24, 0.62);
    if ('mesh' in back) { const m = new THREE.Mesh((o as THREE.Mesh).geometry, (o as THREE.Mesh).material); m.scale.y = -1; m.position.copy(o.position); m.rotation.y = at[2]; this.mirror.add(m); }
  }
  /** Показывает машину: снимок отражения строится той же сеткой, перевёрнутой под полом. */
  auto(v: CarVisual, view: View, ring = '#25c2b7') {
    const same = !!this.car; if (same) { this.v = { ...view }; } else { this.start(view); this.a = 0.72; } this.drop(); this.car = v; v.lod(0); v.mesh.castShadow = false; this.scene.add(v.mesh); const m = new THREE.Mesh(v.mesh.geometry, v.mesh.material); m.scale.y = -1; this.mirror.add(m); this.spin = view.z || view.a !== undefined ? 0 : 0.16; if (!same) this.rad = this.reach(v); this.glow(ring); this.size(v.spec.L * 0.62, v.spec.W * 0.5, v.spec.L * 0.5); if (!same) this.tint.copy(this.want);
  }
  /** Половина длины машины по диагонали: столько места нужно, чтобы она крутилась и не упиралась в края. */
  private reach(v: CarVisual) { return Math.hypot(v.spec.L, v.spec.W) / 2; }
  /** Ночь в студии: гаснет верхний свет, горят фары и подсветка днища. */
  night(on: boolean) { this.wantDark = on ? 1 : 0; }
  /** Цвет подсветки днища; пустая строка — выключить. */
  under(c: string) { this.wantNeon.set(c || '#000000'); }
  private drop() { if (this.car) { this.car.mesh.removeFromParent(); this.car = null; } this.behind = null; this.siren = false; this.mirror.clear(); this.floor.uniforms.uB.value.w = 0; }
  private size(r: number, w: number, l: number, ring = r) { this.stage.scale.setScalar(r * 3.6); this.ring.scale.setScalar(ring * 1.25); this.floor.uniforms.uR.value = r; this.floor.uniforms.uK.value.set(w, l); }
  private start(view: View) { this.on = true; this.g.gfx.studio = this; this.v = { ...view }; this.cur = { ...view }; this.zoom = 1; this.p = view.p ?? 0.06; this.va = 0; this.spin = 0; this.free = 0; this.go = view.a ?? null; this.dark.value = this.wantDark = 0; this.neon.set(0, 0, 0); this.wantNeon.set(0, 0, 0); this.g.input.dragX = this.g.input.dragY = 0; }
  glow(c: string) { this.want.set(c); }
  /** Плавно переводит взгляд: лицо, обувь, весь рост. */
  view(v: View) { this.v = { ...v }; this.zoom = 1; if (v.p !== undefined) this.wantP = v.p; if (this.car) this.spin = v.z || v.a !== undefined ? 0 : 0.16; this.go = v.a ?? null; this.va = 0; this.free = 0; }
  /** Поворачивает лицом к зрителю. */
  face(a = 0.34) { this.a = a; this.va = 0; this.go = null; }
  close() { this.on = false; if (this.g.gfx.studio === this) this.g.gfx.studio = null; this.drop(); if (this.human) { this.human.dispose(); this.human = null; } }

  update(dt: number) {
    const I = this.g.input; if (Math.abs(I.dragX) > 0.1) { this.go = null; this.a += I.dragX * 0.0095; this.va = clamp((I.dragX * 0.0095) / Math.max(dt, 0.008), -9, 9) * 0.55; this.free = 0; } else { this.free += dt; this.a += this.va * dt; this.va = damp(this.va, 0, 3.2, dt); if (this.free > 2.5) this.a += this.spin * dt; if (this.go !== null) { this.a = dampAngle(this.a, this.go, 5, dt); if (Math.abs(wrapPi(this.a - this.go)) < 0.004) this.go = null; } }
    if (Math.abs(I.dragY) > 0.1) { this.wantP = null; this.p = clamp(this.p + I.dragY * 0.0045, -0.02, 0.62); } else if (this.wantP !== null) { this.p = damp(this.p, this.wantP, 5, dt); if (Math.abs(this.p - this.wantP) < 0.002) this.wantP = null; } I.dragX = I.dragY = 0; if (I.zoom) this.zoom = clamp(this.zoom * (1 + I.zoom * 0.09), 0.55, 1.35);
    this.cur.h = damp(this.cur.h, this.v.h, 7, dt); this.cur.d = damp(this.cur.d, this.v.d * this.zoom, 7, dt); this.cur.z = damp(this.cur.z ?? 0, this.v.z ?? 0, 7, dt); this.dark.value = damp(this.dark.value, this.wantDark, 5, dt); this.neon.lerp(this.wantNeon, 1 - Math.exp(-7 * dt)); if (this.car) { this.rad = damp(this.rad, this.reach(this.car), 7, dt); this.car.u.uLights.value.set(clamp(this.dark.value * 2 - 0.6, 0, 1), 0, 0, 0); } this.tint.lerp(this.want, 1 - Math.exp(-6 * dt)); this.ring.material.color.copy(this.tint);
    if (this.behind) { this.behind.u.uLights.value.set(0.55, 0, 0, this.siren ? 1 : 0); this.behind.gear?.on(this.siren, U.uTime.value); }
    this.turn = Math.max(0, this.turn - dt * 1.35); const a = this.a - this.turn * this.turn * (3 - 2 * this.turn) * Math.PI * 2;
    if (this.human) { this.human.root.rotation.y = a; this.human.update(dt, 0); this.floor.uniforms.uA.value = a; } if (this.car) { const c = this.car.mesh; c.rotation.y = this.a; for (const m of this.mirror.children as THREE.Mesh[]) { m.rotation.y = this.a; m.geometry = c.geometry; m.material = c.material; } this.floor.uniforms.uA.value = this.a; }
  }
  render(r: THREE.WebGLRenderer, post: Post | null = null) {
    const w = innerWidth, h = innerHeight, wide = w > h, C = this.cam, fov = this.v.fov ?? 26, tall = wide ? 1 : 1.18 + 0.8 * smooth(2, 4.4, this.cur.d); // стоя открыта только верхняя половина экрана: в полный рост отъезжаем дальше
    C.fov = fov; C.aspect = w / h;
    // окно закрывает часть экрана: предмет стоит по центру свободной части
    const px = wide ? (Math.min(404, w - 16) + 8) / 2 : 0, py = wide ? 0 : h * 0.25; C.setViewOffset(w, h, px, py, w, h);
    // машина занимает почти всю свободную ширину в любом положении экрана
    const t = Math.tan((fov * Math.PI) / 360), c = this.car, z = this.cur.z ?? 0, tx = c ? Math.sin(this.a) * z : 0, tz = c ? Math.cos(this.a) * z : 0;
    const D = c ? this.cur.d * (Math.max(this.rad / (t * (wide ? (w - px * 2) / h : w / h) * 0.93), (c.spec.H * 0.62) / (t * (wide ? 0.72 : 0.36))) + c.spec.W / 2) : this.cur.d * tall;
    C.position.set(tx, this.cur.h + Math.sin(this.p) * D, tz + Math.cos(this.p) * D); C.lookAt(tx, this.cur.h, tz); C.updateMatrixWorld();
    this.bg.uniforms.uC.value.set(wide ? -(px * 2) / w : 0, wide ? 0.05 : 0.5, C.aspect);
    const S = { n: U.uNight.value, w: U.uWet.value, sd: U.uSunDir.value.clone(), sc: U.uSunCol.value.clone(), g: U.uGlow.value.clone(), hz: U.uHorizon.value.clone(), z: U.uZenith.value.clone(), gr: U.uGroundCol.value.clone(), st: U.uStudio.value };
    const N = this.dark.value, dim = 1 - N * 0.86; this.key.intensity = 2.9 * dim; this.rim.intensity = 2.2 * (1 - N * 0.72); this.hemi.intensity = 1.75 * dim;
    U.uNight.value = N; U.uWet.value = 0; U.uSunDir.value.copy(this.key.position).normalize(); U.uSunCol.value.setRGB(1, 0.94, 0.84).multiplyScalar(dim); U.uGlow.value.setRGB(0.05, 0.05, 0.05); U.uHorizon.value.setRGB(0.55, 0.68, 0.74); U.uZenith.value.setRGB(0.30, 0.42, 0.52); U.uGroundCol.value.setRGB(0.10, 0.14, 0.15); U.uStudio.value = 1 - N * 0.45;
    const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; if (post) post.render(this.scene, C, null); else { r.setRenderTarget(null); r.render(this.scene, C); } r.shadowMap.autoUpdate = sh;
    U.uNight.value = S.n; U.uWet.value = S.w; U.uSunDir.value.copy(S.sd); U.uSunCol.value.copy(S.sc); U.uGlow.value.copy(S.g); U.uHorizon.value.copy(S.hz); U.uZenith.value.copy(S.z); U.uGroundCol.value.copy(S.gr); U.uStudio.value = S.st;
  }
}
