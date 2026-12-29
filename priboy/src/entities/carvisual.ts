// Внешний вид конкретной машины: меш, краска, номер, свет, колёса.
import * as THREE from 'three';
import { makeCarMaterial, type CarUniforms } from '../world/materials';
import { carModel, type CarLook, type CarModel } from './carmesh';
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

export interface CarStyle { paint: string; paint2?: string; plate: string; look?: CarLook; gloss?: number; neon?: string; board?: string }

export class CarVisual {
  mesh: THREE.Mesh; model: CarModel; u: CarUniforms; spec: CarSpec; style!: CarStyle; private low = false;
  constructor(spec: CarSpec, style: CarStyle) {
    this.spec = spec; this.model = carModel(spec, style.look);
    this.u = { uPaint: { value: new THREE.Color() }, uPaint2: { value: new THREE.Color('#f3f3ee') }, uLights: { value: new THREE.Vector4() }, uWheel: { value: new THREE.Vector4() }, uCenters: { value: this.model.centers }, uGloss: { value: 1 }, uPlate: { value: null }, uNeon: { value: new THREE.Color(0) } };
    this.mesh = new THREE.Mesh(this.model.geo, makeCarMaterial(this.u));
    this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.apply(style);
  }
  apply(st: CarStyle) {
    this.style = st; this.model = carModel(this.spec, st.look); this.mesh.geometry = this.low ? this.model.low : this.model.geo; this.u.uCenters.value = this.model.centers;
    this.u.uPaint.value.set(st.paint); this.u.uPaint2.value.set(st.paint2 ?? '#f3f3ee'); this.u.uGloss.value = st.gloss ?? 1; this.u.uPlate.value = plateTexture(st.plate, st.look?.livery ?? 'none', st.board); this.u.uNeon.value.set(st.neon ?? '#000000');
  }
  lod(low: boolean) { if (low !== this.low) { this.low = low; this.mesh.geometry = low ? this.model.low : this.model.geo; } }
  dispose() { (this.mesh.material as THREE.Material).dispose(); this.mesh.removeFromParent(); }
}
