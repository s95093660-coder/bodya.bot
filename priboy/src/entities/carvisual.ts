// Внешний вид конкретной машины: меш, краска, номер, свет, колёса.
import * as THREE from 'three';
import { makeCarGlass, makeCarMaterial, type CarUniforms } from '../world/carpaint';
import { carModel, type CarLook, type CarModel } from './carmesh';
import { carMap } from './carpack';
import type { CarSpec, Livery } from './carspec';

const LIVERY_TEXT: Record<Livery, [string, string, string]> = { none: ['', '#000', '#fff'], taxi: ['ТАКСИ', '#ffd23f', '#14171a'], police: ['ПОЛИЦИЯ', '#1f4fa0', '#ffffff'], ambulance: ['СКОРАЯ', '#f3f3ee', '#d63a2f'], courier: ['СТРИЖ', '#ffd23f', '#20180a'] };

const plates = new Map<string, THREE.CanvasTexture>();
/** Текстура: сверху надпись на борту, снизу номерной знак вымышленного региона «ПРБ 17». */
export function plateTexture(num: string, livery: Livery = 'none', board = ''): THREE.CanvasTexture {
  const key = num + '|' + livery + board;
  const old = plates.get(key);
  if (old) return old;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d')!;
  const [t0, bg, ink] = LIVERY_TEXT[livery], t = board || t0;
  c.fillStyle = board ? '#101415' : bg; c.fillRect(0, 0, 256, 62);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (t) { c.fillStyle = board ? '#ffb02e' : ink; let s = 46; do c.font = `800 ${s--}px Unbounded, "Golos Text", Arial, sans-serif`; while (c.measureText(t).width > 238 && s > 12); c.fillText(t, 128, 34); }
  c.fillStyle = '#f6f6f2'; c.fillRect(0, 62, 256, 66); c.strokeStyle = '#1b1f22'; c.lineWidth = 3; c.strokeRect(3, 69, 250, 56); c.beginPath(); c.moveTo(196, 69); c.lineTo(196, 125); c.stroke();
  c.fillStyle = '#15181a'; c.font = '600 42px "Golos Text", Arial, sans-serif'; c.fillText(num, 99, 99); c.font = '600 26px "Golos Text", Arial, sans-serif'; c.fillText('17', 225, 89); c.font = '700 13px "Golos Text", Arial, sans-serif'; c.fillText('ПРБ', 218, 113);
  c.strokeStyle = '#1f9d98'; c.lineWidth = 3; c.beginPath(); c.moveTo(236, 114); c.quadraticCurveTo(239, 107, 242, 113); c.quadraticCurveTo(245, 119, 248, 112); c.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (plates.size > 160) { const k = plates.keys().next().value!; plates.get(k)!.dispose(); plates.delete(k); }
  plates.set(key, tex);
  return tex;
}
const LET = 'АВЕКМНОРСТУХ';
export function randomPlate(r = Math.random): string { const l = () => LET[Math.floor(r() * LET.length)], d = () => Math.floor(r() * 10); let n = `${d()}${d()}${d()}`; if (n === '000') n = '017'; return `${l()}${n}${l()}${l()}`; }

export interface CarStyle { paint: string; paint2?: string; plate: string; look?: CarLook; gloss?: number; neon?: string; board?: string; /** плёнка и её цвет */ wrap?: number; wrapCol?: string; /** отделка: номер из FINISH */ finish?: number }
/** Отделка краски: блеск, металлик, перелив. */
export const FINISH: [number, number, number][] = [[1, 0, 0], [1, 1, 0], [0.12, 0, 0], [1, 0.6, 1], [1, 1, 0]];

export class CarVisual {
  mesh: THREE.Mesh; model: CarModel; u: CarUniforms; spec: CarSpec; style!: CarStyle; private q = -1; private solid: THREE.Material; private glass: THREE.Material;
  constructor(spec: CarSpec, style: CarStyle) {
    this.spec = spec; this.model = carModel(spec, style.look); const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), M = this.model.rec.map;
    this.u = { uPaint: { value: new THREE.Color() }, uPaint2: { value: new THREE.Color('#f3f3ee') }, uLights: v4(), uWheel: v4(), uCenters: { value: this.model.centers }, uFinish: v4(1, 0, 0, 0), uWrapCol: { value: new THREE.Color('#14181a') }, uPlate: { value: null }, uMap: carMap(spec.id), uMapA: v4(...(M?.[0] ?? [])), uMapB: v4(...(M?.[1] ?? [])), uMapC: v4(...(M?.[2] ?? [])), uBody: v4(0.35, spec.W / 2, spec.L / 2, spec.belt) };
    this.solid = makeCarMaterial(this.u); this.glass = makeCarGlass(this.u); this.mesh = new THREE.Mesh(this.model.lods[1], [this.solid, this.glass]); this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.apply(style); this.lod(1);
  }
  apply(st: CarStyle) {
    this.style = st; this.model = carModel(this.spec, { ...st.look, text: !!st.board }); this.u.uCenters.value = this.model.centers; const q = Math.max(0, this.q); this.q = -1; this.lod(q); const F = FINISH[st.finish ?? 0] ?? FINISH[0];
    this.u.uPaint.value.set(st.paint); this.u.uPaint2.value.set(st.paint2 ?? '#f3f3ee'); this.u.uFinish.value.set(F[0] * (st.gloss ?? 1), F[1], F[2], st.wrap ?? 0); this.u.uWrapCol.value.set(st.wrapCol ?? '#14181a'); this.u.uBody.value.x = 0.35 + 0.6 * (st.look?.tint ?? 0); this.u.uPlate.value = plateTexture(st.plate, st.look?.livery ?? 'none', st.board);
  }
  /** Подробность: 0 — вплотную, 1 — рядом, 2 — вдали (стёкла непрозрачны, один вызов отрисовки). */
  lod(q: number) { if (q === this.q) return; this.q = q; this.mesh.geometry = this.model.lods[q]; this.mesh.material = q < 2 ? [this.solid, this.glass] : this.solid; }
  get level() { return this.q; }
  dispose() { this.solid.dispose(); this.glass.dispose(); this.mesh.removeFromParent(); }
}
