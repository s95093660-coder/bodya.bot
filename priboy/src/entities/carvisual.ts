// Внешний вид конкретной машины: меш, краска, номер, свет, колёса.
import * as THREE from 'three';
import { makeCarGlass, makeCarMaterial, type CarUniforms } from '../world/carpaint';
import { carModel, type CarLook, type CarModel } from './carmesh';
import { carMap } from './carpack';
import type { CarSpec, Livery } from './carspec';

const FONT = 'Unbounded, "Golos Text", Arial, sans-serif';
/** Рисует строку по центру, подгоняя кегль под ширину. */
function line(c: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, size: number) { do c.font = `800 ${size--}px ${FONT}`; while (c.measureText(t).width > w && size > 9); c.fillText(t, x, y); }
/** Надписи служб: прозрачный фон — сквозь него видна краска кузова. */
const LIVERY: Record<Livery, (c: CanvasRenderingContext2D) => void> = {
  none: () => {},
  taxi: (c) => { c.fillStyle = '#15181a'; line(c, 'ТАКСИ', 128, 33, 150, 40); for (const x0 of [2, 214]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) c.fillRect(x0 + i * 8, 15 + j * 8, 8, 8); },
  police: (c) => { c.fillStyle = '#1f4fa0'; c.beginPath(); c.moveTo(16, 4); c.lineTo(254, 4); c.lineTo(240, 58); c.lineTo(2, 58); c.fill(); c.fillStyle = '#ffffff'; line(c, 'ПОЛИЦИЯ', 128, 33, 200, 40); },
  ambulance: (c) => { c.fillStyle = c.strokeStyle = '#d2342a'; line(c, 'СКОРАЯ', 150, 30, 190, 38); c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(2, 32); c.lineTo(16, 32); c.lineTo(24, 12); c.lineTo(34, 50); c.lineTo(42, 32); c.lineTo(52, 32); c.stroke(); c.fillRect(56, 52, 196, 4); },
  courier: (c) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, 256, 62); c.fillStyle = '#20180a'; line(c, 'СТРИЖ', 128, 34, 238, 46); },
  fire: (c) => { c.fillStyle = '#f7f5ee'; line(c, 'ПОЖАРНАЯ', 128, 28, 244, 40); c.fillRect(4, 50, 248, 6); },
};

const plates = new Map<string, THREE.CanvasTexture>();
/** Текстура: сверху надпись на борту или табло маршрута, снизу номерной знак вымышленного региона «ПРБ 17». */
export function plateTexture(num: string, livery: Livery = 'none', board = ''): THREE.CanvasTexture {
  const key = num + '|' + livery + board, old = plates.get(key); if (old) return old;
  const K = board || livery !== 'none' ? 2 : 1, cv = document.createElement('canvas'); cv.width = 256 * K; cv.height = 128 * K;
  const c = cv.getContext('2d')!; c.scale(K, K); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (board) { // светодиодное табло: янтарные точки на чёрном
    c.fillStyle = '#0b0d0e'; c.fillRect(0, 0, 256, 62); c.fillStyle = '#ffab2b'; line(c, board, 128, 32, 246, 32); c.fillStyle = 'rgba(8,9,10,.5)'; for (let i = 0; i < 256; i += 2) c.fillRect(i, 0, 0.6, 62); for (let i = 0; i < 62; i += 2) c.fillRect(0, i, 256, 0.6);
  } else LIVERY[livery](c);
  c.fillStyle = '#f6f6f2'; c.fillRect(0, 62, 256, 66); c.strokeStyle = '#1b1f22'; c.lineWidth = 3; c.strokeRect(3, 69, 250, 56); c.beginPath(); c.moveTo(196, 69); c.lineTo(196, 125); c.stroke();
  c.fillStyle = '#15181a'; c.font = '600 42px "Golos Text", Arial, sans-serif'; c.fillText(num, 99, 99); c.font = '600 26px "Golos Text", Arial, sans-serif'; c.fillText('17', 225, 89); c.font = '700 13px "Golos Text", Arial, sans-serif'; c.fillText('ПРБ', 218, 113);
  c.strokeStyle = '#1f9d98'; c.lineWidth = 3; c.beginPath(); c.moveTo(236, 114); c.quadraticCurveTo(239, 107, 242, 113); c.quadraticCurveTo(245, 119, 248, 112); c.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (plates.size > 120) { const k = plates.keys().next().value!; plates.get(k)!.dispose(); plates.delete(k); }
  plates.set(key, tex);
  return tex;
}
const LET = 'АВЕКМНОРСТУХ';
export function randomPlate(r = Math.random): string { const l = () => LET[Math.floor(r() * LET.length)], d = () => Math.floor(r() * 10); let n = `${d()}${d()}${d()}`; if (n === '000') n = '017'; return `${l()}${n}${l()}${l()}`; }

export interface CarStyle { paint: string; paint2?: string; plate: string; look?: CarLook; gloss?: number; neon?: string; board?: string; /** плёнка и её цвет */ wrap?: number; wrapCol?: string; /** отделка: номер из FINISH */ finish?: number }
/** Отделка краски: блеск, металлик, перелив. */
export const FINISH: [number, number, number][] = [[1, 0, 0], [1, 1, 0], [0.12, 0, 0], [0.5, 0.45, 0], [1, 0.6, 1]];

export class CarVisual {
  mesh: THREE.Mesh; model: CarModel; u: CarUniforms; spec: CarSpec; style!: CarStyle; private q = -1; private solid: THREE.Material; private glass: THREE.Material;
  /** Навесное оборудование: мигает вместе с сиреной и убирается с машиной. */
  gear: { on(siren: boolean, t: number): void; free(): void } | null = null;
  constructor(spec: CarSpec, style: CarStyle) {
    this.spec = spec; this.model = carModel(spec, style.look); const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), M = this.model.rec.map;
    this.u = { uPaint: { value: new THREE.Color() }, uPaint2: { value: new THREE.Color('#f3f3ee') }, uLights: v4(), uWheel: v4(), uCenters: { value: this.model.centers }, uFinish: v4(1, 0, 0, 0), uWrapCol: { value: new THREE.Color('#14181a') }, uNeon: { value: new THREE.Color(0, 0, 0) }, uPlate: { value: null }, uMap: carMap(spec.id), uMapA: v4(...(M?.[0] ?? [])), uMapB: v4(...(M?.[1] ?? [])), uMapC: v4(...(M?.[2] ?? [])), uBody: v4(0.35, spec.W / 2, spec.L / 2, spec.belt) };
    this.solid = makeCarMaterial(this.u); this.glass = makeCarGlass(this.u); this.mesh = new THREE.Mesh(this.model.lods[1], [this.solid, this.glass]); this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.apply(style); this.lod(1);
  }
  apply(st: CarStyle) {
    this.style = st; this.model = carModel(this.spec, { ...st.look, text: !!st.board }); this.u.uCenters.value = this.model.centers; const q = Math.max(0, this.q); this.q = -1; this.lod(q); const F = FINISH[st.finish ?? 0] ?? FINISH[0];
    this.u.uPaint.value.set(st.paint); this.u.uPaint2.value.set(st.paint2 ?? '#f3f3ee'); this.u.uFinish.value.set(F[0] * (st.gloss ?? 1), F[1], F[2], st.wrap ?? 0); this.u.uWrapCol.value.set(st.wrapCol ?? '#14181a'); this.u.uNeon.value.set(st.neon || '#000000'); this.u.uBody.value.x = 0.35 + 0.6 * (st.look?.tint ?? 0); this.u.uPlate.value = plateTexture(st.plate, st.look?.livery ?? 'none', st.board);
  }
  /** Подробность: 0 — вплотную, 1 — рядом, 2 — вдали (стёкла непрозрачны, один вызов отрисовки). */
  lod(q: number) { if (q === this.q) return; this.q = q; this.mesh.geometry = this.model.lods[q]; this.mesh.material = q < 2 ? [this.solid, this.glass] : this.solid; }
  get level() { return this.q; }
  dispose() { this.gear?.free(); this.solid.dispose(); this.glass.dispose(); this.mesh.removeFromParent(); }
}
