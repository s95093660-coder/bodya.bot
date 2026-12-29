// Картинки для интерфейса: портреты персонажей и машины. Рисуются тем же рендером, что и игра.
import * as THREE from 'three';
import type { Look } from '../../shared/wardrobe';
import { mapReady } from '../entities/carpack';
import { CarVisual, type CarStyle } from '../entities/carvisual';
import { SPEC } from '../entities/carspec';
import { Human } from '../entities/rig';
import type { Game } from '../game/game';
import { U } from '../world/materials';

export class Pics {
  private g: Game;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  private cache = new Map<string, string>();
  constructor(g: Game) {
    this.g = g;
    const sun = new THREE.DirectionalLight('#fff4e2', 3.1); sun.position.set(2.2, 3.4, 3.2);
    this.scene.add(sun, new THREE.HemisphereLight('#dcecff', '#8a8378', 1.7));
  }

  face(l: Look, bg = '#25c2b7'): string {
    return this.get('f' + JSON.stringify(l) + bg, () => {
      const h = new Human(l, 2); h.mode = 'free'; for (let i = 0; i < 12; i++) h.update(0.05, 0, i === 0);
      const y = l.sex === 1 ? 1.57 : 1.665;
      this.cam.fov = 22; this.cam.position.set(0.42, y + 0.05, 1.72); this.cam.lookAt(0, y - 0.03, 0);
      const url = this.shoot(h.root, 168, 168, bg); h.dispose(); return url;
    });
  }
  /** Человек в полный рост: карточка скина. */
  body(l: Look, bg: string): string {
    return this.get('b' + JSON.stringify(l) + bg, () => {
      const h = new Human(l, 2); h.mode = 'free'; for (let i = 0; i < 12; i++) h.update(0.05, 0, i === 0); h.root.rotation.y = 0.32; const H = l.sex === 1 ? 1.72 : 1.82;
      this.cam.fov = 15; this.cam.position.set(0, H * 0.72, 5.2); this.cam.lookAt(0, H * 0.668, 0); const url = this.shoot(h.root, 184, 172, bg); h.dispose(); return url;
    });
  }
  has(l: Look, bg: string) { return this.cache.has('b' + JSON.stringify(l) + bg); }
  /** Карточка машины. Пока карта деталей не загружена, возвращает пустую строку. */
  car(id: string, st: Partial<CarStyle>, bg = '#0b2630'): string {
    if (!mapReady(id)) return ''; const { plate: _p, ...k0 } = st;
    return this.get('c' + id + JSON.stringify(k0) + bg, () => {
      const s = SPEC[id], v = new CarVisual(s, { paint: s.color, plate: 'М017ОР', ...st, look: { rim: s.rim, ...st.look } }), k = Math.max(s.L, s.H * 1.9); v.lod(0); v.mesh.castShadow = false;
      this.cam.fov = 17; const d = k * 2.62; this.cam.position.set(d * 0.62, s.H * 0.5 + d * 0.2, d * 0.78); this.cam.lookAt(0, s.H * 0.47, 0); U.uStudio.value = 1;
      const url = this.shoot(v.mesh, 276, 150, bg); U.uStudio.value = 0; v.dispose(); return url;
    });
  }
  /** Место под снимок машины в разметке окна: сам снимок появится в ближайших кадрах. */
  slot(id: string, st: Partial<CarStyle>, bg = '#0b2630'): string { const k = JSON.stringify([id, st, bg]); return `<span class="pic" data-cp="${k.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></span>`; }
  /** Дорисовывает по одному снимку за раз, чтобы окно открывалось сразу. */
  fill(root: HTMLElement) { const e = [...root.querySelectorAll<HTMLElement>('[data-cp]:empty')].find((x) => { const [id] = JSON.parse(x.dataset.cp!) as [string]; return mapReady(id); }); if (!e) return; const [id, st, bg] = JSON.parse(e.dataset.cp!) as [string, Partial<CarStyle>, string], u = this.car(id, st, bg); if (u) e.innerHTML = `<img src="${u}" alt="">`; else e.innerHTML = '<i></i>'; }

  private get(key: string, make: () => string): string {
    let u = this.cache.get(key); if (u) return u;
    try { u = make(); } catch { u = ''; }
    if (this.cache.size > 160) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(key, u); return u;
  }
  /** Снимает объект в угол основного холста и сразу копирует пиксели: следующий кадр игры их закроет. */
  private shoot(o: THREE.Object3D, w: number, h: number, bg: string): string {
    const r = this.g.gfx.r, dom = r.domElement, pr = r.getPixelRatio(), W = Math.min(w * 2, dom.width), H = Math.min(h * 2, dom.height, Math.round((W * h) / w)), keep = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(keep);
    const save = { n: U.uNight.value, w: U.uWet.value, g: U.uGlow.value.clone(), hz: U.uHorizon.value.clone(), z: U.uZenith.value.clone(), gr: U.uGroundCol.value.clone(), sh: r.shadowMap.autoUpdate };
    U.uNight.value = 0; U.uWet.value = 0; U.uGlow.value.setRGB(0.1, 0.07, 0.03); U.uHorizon.value.setRGB(0.78, 0.85, 0.9); U.uZenith.value.setRGB(0.3, 0.5, 0.75); U.uGroundCol.value.setRGB(0.24, 0.25, 0.26); r.shadowMap.autoUpdate = false;
    this.scene.add(o); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    r.setClearColor(bg, 1); r.setViewport(0, 0, W / pr, H / pr); r.setScissor(0, 0, W / pr, H / pr); r.setScissorTest(true); r.render(this.scene, this.cam);
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(dom, 0, dom.height - H, W, H, 0, 0, c.width, c.height);
    r.setScissorTest(false); const s = r.getSize(new THREE.Vector2()); r.setViewport(0, 0, s.x, s.y); r.setClearColor(keep, a); this.scene.remove(o);
    U.uNight.value = save.n; U.uWet.value = save.w; U.uGlow.value.copy(save.g); U.uHorizon.value.copy(save.hz); U.uZenith.value.copy(save.z); U.uGroundCol.value.copy(save.gr); r.shadowMap.autoUpdate = save.sh;
    return c.toDataURL('image/webp', 0.9);
  }
}
