// Рендер: загрузка города, настройки качества, динамическое разрешение, живые детали (колесо, ветряки, маяк).
import * as THREE from 'three';
import { clamp, damp, TAU } from '../core/math';
import { buildAtlas } from '../world/atlas';
import { loadRooms, loadSurfaces } from '../world/surfload';
import { buildCity, type City } from '../world/city';
import { Environment } from '../world/environment';
import { HALF, SURF, WATER_Y } from '../world/ground';
import { FarShadow, LampField, visibility } from '../world/fields';
import { Grass } from '../world/grass';
import { Details } from '../world/details';
import { loadLeaves, makeFloraDepth, makeFloraMaterial } from '../world/leaves';
import { GFX, makeCharMaterial, makeGlowMaterial, makeTerrainMaterial, makeWorldMaterial, U } from '../world/materials';
import { SkyMap } from '../world/sky';
import { Post } from './post';
import { loadCars } from '../entities/carpack';
import { loadPeople } from '../entities/human';
import type { Fx } from './fx';

/** Сцена, которая рисуется вместо города: примерочная, салон, дом ночью. */
export interface Stage { render(r: THREE.WebGLRenderer, post: Post | null): void }
export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface QSet { lv: number; pr: number; shadow: number; shadowR: number; far2: number; far2R: number; near: number; far: number; atlas: number; photo: number; /** интерьеры за окнами, 0 — без них */ room: number; /** листва: размер клетки, метры до упрощения и до самых простых крон */ leaf: number; tree: [number, number]; /** дальность мелкой отделки домов */ dress: number; /** трава вокруг камеры: радиус, шаг, карточек в пучке */ grass: [number, number, number] | null; sky: number; lamps: number; peds: number; cars: number; msaa: number; post: boolean; fx: number; soft: boolean }
export const QUALITY: Record<Quality, QSet> = {
  low: { lv: 0, pr: 0.85, shadow: 0, shadowR: 30, far2: 1024, far2R: 200, near: 60, far: 460, atlas: 128, photo: 256, room: 0, leaf: 128, tree: [10, 34], grass: null, dress: 0.45, sky: 256, lamps: 0, peds: 11, cars: 9, msaa: 0, post: false, fx: 0.45, soft: false },
  medium: { lv: 1, pr: 1.15, shadow: 1024, shadowR: 40, far2: 1536, far2R: 320, near: 95, far: 800, atlas: 256, photo: 256, room: 256, leaf: 256, tree: [20, 58], grass: [13, 0.6, 2], dress: 0.7, sky: 512, lamps: 256, peds: 22, cars: 16, msaa: 2, post: true, fx: 0.8, soft: false },
  high: { lv: 2, pr: 1.6, shadow: 2048, shadowR: 58, far2: 2048, far2R: 430, near: 140, far: 1200, atlas: 384, photo: 512, room: 512, leaf: 512, tree: [34, 92], grass: [21, 0.52, 3], dress: 1, sky: 768, lamps: 384, peds: 34, cars: 23, msaa: 4, post: true, fx: 1, soft: true },
  ultra: { lv: 3, pr: 2, shadow: 2048, shadowR: 72, far2: 2048, far2R: 480, near: 190, far: 1600, atlas: 512, photo: 512, room: 512, leaf: 512, tree: [52, 135], grass: [32, 0.5, 3], dress: 1.4, sky: 1024, lamps: 512, peds: 46, cars: 30, msaa: 4, post: true, fx: 1, soft: true },
};
/** Предварительный выбор по железу; дальше подстраивается по кадрам. */
export function guessQuality(): Quality {
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4, cores = navigator.hardwareConcurrency ?? 4, mobile = matchMedia('(pointer: coarse)').matches;
  let gpu = ''; try { const c = document.createElement('canvas').getContext('webgl'); const e = c?.getExtension('WEBGL_debug_renderer_info'); gpu = e ? String(c!.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* нет сведений о видеочипе */ }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (/Mali-(4|T|G3|G5[0-2])|Adreno.{0,8}(3\d\d|4\d\d|50\d|51\d|610)|PowerVR.*(GE|Rogue)/i.test(gpu)) return 'low';
  if (!mobile) return mem >= 8 && cores >= 8 ? 'high' : 'medium';
  if (/Adreno.{0,8}(7[3-9]\d|8\d\d)|Mali-G(7[1-9]\d|6\d\d|9)|Immortalis|Apple GPU/i.test(gpu)) return 'high';
  return mem >= 6 && cores >= 8 ? 'medium' : mem <= 3 ? 'low' : 'medium';
}

export class Gfx {
  r!: THREE.WebGLRenderer; scene = new THREE.Scene(); env!: Environment; city!: City; q: QSet; quality: Quality;
  private canvas: HTMLCanvasElement; private scale = 1; private wheelA = 0; private rim!: THREE.Mesh; private cabs!: THREE.InstancedMesh; private blades!: THREE.InstancedMesh; private beam!: THREE.Mesh; private m = new THREE.Matrix4(); private qt = new THREE.Quaternion(); private eu = new THREE.Euler(); private v = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1);
  post: Post | null = null; skyMap!: SkyMap; lamps: LampField | null = null; private farSh!: FarShadow; private grass: Grass | null = null; details!: Details; private skyForce = true;
  dynamicRes = true; fps = 60; private acc = 0; private frames = 0; private slowT = 0;
  onSlow: (() => void) | null = null;
  /** Открытая студия рисуется вместо города. */
  studio: Stage | null = null;
  /** Общий материал города: им же красим переносные и подвижные предметы. */
  mat!: THREE.Material;
  constructor(canvas: HTMLCanvasElement, quality: Quality) { this.canvas = canvas; this.quality = quality; this.q = { ...QUALITY[quality] }; }

  async init(step: (k: number, label: string) => void) {
    const wait = () => new Promise<void>((r) => setTimeout(r, 0)), q = this.q;
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!(window as { __shot?: boolean }).__shot });
    this.r.toneMapping = THREE.CustomToneMapping; this.r.shadowMap.enabled = q.shadow > 0; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = true;
    const float = !!this.r.extensions.get('EXT_color_buffer_float') || !!this.r.extensions.get('EXT_color_buffer_half_float'); GFX.float = float; GFX.level = q.post && float ? q.lv : 0; GFX.near = q.shadow > 0; if (q.post && float) this.post = new Post(this.r, q.lv, q.msaa);
    this.skyMap = new SkyMap(q.sky, float); U.uPano.value = this.skyMap.pano.texture; U.uPanoL.value = Math.log2(q.sky); U.uCov.value = this.skyMap.cov;
    const folk = Promise.all([loadPeople(q.lv < 2, q.soft ? 8 : 2, q.shadow > 0), loadCars(q.lv >= 2 ? 1 : 0.5)]); folk.catch(() => 0);
    step(0.04, 'Рисуем фасады'); await wait();
    await loadSurfaces(q.photo, q.lv >= 2 ? 8 : q.lv ? 4 : 1, (k) => step(0.04 + k * 0.12, 'Укладываем асфальт')); const at = await buildAtlas(q.atlas, (k) => step(0.16 + k * 0.28, 'Рисуем фасады')); at.tex.anisotropy = q.soft ? 8 : 2; U.uAtlas.value = at.tex;
    step(0.46, 'Строим Прибойск'); await wait();
    const city = (this.city = buildCity()); step(0.78, 'Сажаем деревья'); await wait();
    // парк ухожен лучше всего, городские газоны — похуже, а за городом трава выгорает
    const poly = city.blocks[8].poly; city.ground.park = (x, z) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) if (poly[i][1] > z !== poly[j][1] > z && x < ((poly[j][0] - poly[i][0]) * (z - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c ? 1 : z > -242 && z < 336 && Math.abs(x) < 545 ? 0.62 : 0; };
    for (const m of city.ground.meshes(makeTerrainMaterial())) this.scene.add(m);
    const mat = (this.mat = makeWorldMaterial()); await loadLeaves(q.leaf, q.lv >= 2 ? 4 : 1); if (q.room) await loadRooms(q.room, q.lv >= 2 ? 4 : 1); city.chunks.finish(mat, makeFloraMaterial(), q.shadow ? makeFloraDepth() : null, makeGlowMaterial('pool'), makeGlowMaterial('sprite')); this.scene.add(city.chunks.root); this.details = new Details(city.details, mat, this.scene); if (q.grass) { this.grass = new Grass(city.ground, (x, z) => city.col.free(x, z, 0.12), ...q.grass); this.scene.add(this.grass.mesh); }
    step(0.9, 'Запускаем прибой'); await wait();
    U.uHeight.value = city.ground.heightTexture(); this.env = new Environment(this.scene, WATER_Y, HALF); this.env.sun.castShadow = q.shadow > 0; this.env.sun.shadow.mapSize.set(q.shadow || 512, q.shadow || 512); this.env.sun.shadow.bias = -0.0006; this.env.sun.shadow.normalBias = 0.05; this.nearMap(q.shadow);
    U.uVis.value = visibility(this.r, city.chunks, city.ground.heightTexture(), float); this.farSh = new FarShadow(city.chunks, q.far2, q.far2R); if (GFX.level > 0) this.lamps = new LampField(city.chunks.lamps, q.lamps, 112, float);
    this.props(mat); this.resize(); step(0.97, 'Собираем горожан'); await folk; await wait();
  }

  /** Ближняя карта теней с аппаратным сглаживанием: глубину сравнивает видеочип, а не шейдер. */
  private nearMap(n: number) {
    const s = this.env.sun.shadow; s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = null; if (!n) return; s.mapSize.set(n, n);
    const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; s.map = t; U.uNearSh.value = d; U.uNearPx.value = 1 / n; s.camera.updateProjectionMatrix();
  }

  private props(mat: THREE.Material) {
    const c = this.city, f = c.ferris; this.rim = new THREE.Mesh(f.rim.build()!, mat); this.rim.position.set(...f.hub); this.rim.castShadow = true; this.scene.add(this.rim);
    this.cabs = new THREE.InstancedMesh(f.cab.build()!, mat, f.N); this.cabs.frustumCulled = false; const C = ['#ff5a3c', '#ffc44d', '#25c2b7', '#f7fbf8'].map((x) => new THREE.Color(x)); void C; this.scene.add(this.cabs);
    this.blades = new THREE.InstancedMesh(c.blades.build()!, mat, c.turbines.length); this.blades.frustumCulled = false; this.scene.add(this.blades);
    const g = new THREE.BufferGeometry(), p: number[] = [], col: number[] = [], q: number[] = [], ix: number[] = []; for (const s of [1, -1]) for (const v of [0, 1]) { const b = p.length / 3; for (let i = 0; i <= 5; i++) for (const u of [-1, 1]) { const t = i / 5, w = u * (0.7 + t * 11); p.push(v ? 0 : w, v ? w * 0.5 : 0, s * (2.2 + t * 190)); col.push(0.42, 0.37, 0.25); q.push(u, t); } for (let i = 0; i < 5; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix);
    this.beam = new THREE.Mesh(g, makeGlowMaterial('beam')); this.beam.position.set(...c.lighthouse.top); this.beam.frustumCulled = false; this.beam.renderOrder = 7; this.scene.add(this.beam);
  }
  /** Угол колеса обозрения — нужен и для поездки игрока. */
  get wheelAngle() { return this.wheelA; }
  cabin(i: number, out: THREE.Vector3) { const f = this.city.ferris, a = this.wheelA + (i / f.N) * TAU; return out.set(f.hub[0] + Math.cos(a) * f.R, f.hub[1] + Math.sin(a) * f.R, f.hub[2]); }

  animate(dt: number, t: number, fx: Fx, cx: number, cz: number) {
    const f = this.city.ferris; this.wheelA = (this.wheelA + dt * 0.085) % TAU; this.rim.rotation.z = this.wheelA;
    const near = Math.hypot(cx - f.hub[0], cz - f.hub[2]) < this.q.far; this.cabs.visible = this.rim.visible = near;
    if (near) { for (let i = 0; i < f.N; i++) { this.cabin(i, this.v); this.eu.set(0, 0, Math.sin(t * 1.3 + i) * 0.03); this.m.compose(this.v, this.qt.setFromEuler(this.eu), this.one); this.cabs.setMatrixAt(i, this.m); } this.cabs.instanceMatrix.needsUpdate = true; }
    this.city.turbines.forEach((w, i) => { this.eu.set(0, w.yaw, t * 0.9 + i * 1.7, 'YXZ'); this.m.compose(this.v.set(w.x, w.y, w.z), this.qt.setFromEuler(this.eu), this.one); this.blades.setMatrixAt(i, this.m); }); this.eu.order = 'XYZ'; this.blades.instanceMatrix.needsUpdate = true;
    this.beam.visible = U.uNight.value > 0.25; this.beam.rotation.y = t * 0.55;
    for (const [x, y, z, R] of this.city.fountains) if (Math.hypot(x - cx, z - cz) < 60) for (let i = 0; i < 2; i++) fx.fountain(x, y, z, R);
  }

  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, this.q.pr) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false);
  }
  render(cam: THREE.PerspectiveCamera, dt: number, fx: number, fy: number, fz: number) {
    const a = innerWidth / innerHeight; if (Math.abs(cam.aspect - a) > 0.001) { cam.aspect = a; cam.updateProjectionMatrix(); this.resize(); }
    if (this.studio) { this.studio.render(this.r, this.post); this.adapt(dt); return; }
    cam.updateMatrixWorld(); const p = cam.position;
    if (this.q.shadow) this.env.followShadow(fx, fy, fz, this.q.shadowR);
    this.city.chunks.cull(p.x, p.z, this.q.near, this.q.far, U.uNight.value); this.city.chunks.flora.update(cam, { near: this.q.tree[0], mid: this.q.tree[1], far: this.q.far, shadowR: this.q.shadow ? this.q.shadowR : 0, fx, fz }); this.grass?.update(p.x, p.z); this.details.update(p.x, p.z, this.q.dress, this.skyForce);
    this.env.renderSky(this.r, this.skyMap, dt, this.skyForce); this.farSh.update(this.r, p.x, 10, p.z, this.env.now.dir, this.env.now.power, this.skyForce); this.skyForce = false; this.lamps?.update(this.r, fx, fz);
    if (this.post) this.post.render(this.scene, cam, this.env.now); else { this.r.setRenderTarget(null); this.r.render(this.scene, cam); }
    this.adapt(dt);
  }
  private adapt(dt: number) {
    this.acc += dt; this.frames++; if (this.acc < 0.5) return;
    this.fps = damp(this.fps, this.frames / this.acc, 3, this.acc); const inst = this.frames / this.acc; this.acc = 0; this.frames = 0;
    if (!this.dynamicRes) return;
    const s = clamp(inst < 27 ? this.scale - 0.08 : inst > 50 ? this.scale + 0.03 : this.scale, 0.6, 1); if (Math.abs(s - this.scale) > 0.001) { this.scale = s; this.resize(); }
    if (inst < 23 && s <= 0.61) { this.slowT += 0.5; if (this.slowT > 6) { this.slowT = -20; this.onSlow?.(); } } else this.slowT = Math.max(0, this.slowT - 0.25);
  }
  /** Меняет качество на ходу (сглаживание и атлас — после перезапуска). */
  setQuality(q: Quality) {
    const o = this.q; this.quality = q; this.q = { ...QUALITY[q], lv: o.lv, post: o.post, msaa: o.msaa, sky: o.sky, lamps: o.lamps, far2: o.far2, far2R: o.far2R, atlas: o.atlas, photo: o.photo, leaf: o.leaf, room: o.room, grass: o.grass, soft: o.soft };
    const had = o.shadow > 0, has = this.q.shadow > 0; if (o.shadow !== this.q.shadow) this.nearMap(this.q.shadow);
    this.env.sun.castShadow = has; this.r.shadowMap.enabled = has; if (had !== has) this.scene.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
    this.scale = 1; this.resize();
  }
}
export { SURF, makeCharMaterial };
