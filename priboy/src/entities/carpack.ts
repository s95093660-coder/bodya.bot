// Файл машин: половины кузовов, детали и диски из мастерской art/cars. Здесь он читается, а собирает машину carmesh.ts.
import * as THREE from 'three';
import binUrl from '../assets/cars/cars.pak?url';
import { loadPak } from '../core/bin';
import { hexLin } from '../core/math';

export interface MeshRec { n: number; i: number; s: number; o: number }
export interface Mesh { n: number; pos: Float32Array; nor: Float32Array; mat: Uint8Array; ao: Uint8Array; idx: Uint16Array; /** сколько индексов непрозрачных граней, дальше стёкла */ solid: number }
export interface CarRec {
  Ra: number; half: (MeshRec | null)[]; full: (MeshRec | null)[]; /** вилка и руль: поворачиваются с передним колесом вокруг наклонной оси */ turn?: (MeshRec | null)[]; rake?: number;
  /** карта деталей: [su,ou,sv,ov], [tv,otv,fv,ofv], [fu,ofu,oru] */
  map?: [number[], number[], number[]];
  seat?: [number, number, number]; /** высота пола под водителем */ floor?: number; exhaust?: [number, number, number][]; lampF?: [number, number, number][]; lampR?: [number, number, number][]; roof?: [number, number, number] | null; /** место под табло маршрута: y, z, полуширина, полувысота, наклон */ board?: [number, number, number, number, number];
  parts?: Record<string, (MeshRec | null)[]>;
  /** общие детали: имя, место, масштаб, наклон, отражать ли */
  kit?: [string, number, number, number, number, number, number, number, number][];
  /** номера: высота, z, наклон, сторона, размер */
  plates?: ([number, number, number, number, number?] | null)[];
}
interface Head { unit: number; mats: [string, number, string][]; cars: Record<string, CarRec>; rims: Record<string, (MeshRec | null)[]>; kit: Record<string, (MeshRec | null)[]> }
let H: Head | null = null, raw: ArrayBuffer, base = 0;
export let MATS: { name: string; kind: number; c: [number, number, number] }[] = [];
export const carsReady = () => H !== null;
export const pack = () => H!;

const MAPS = import.meta.glob('../assets/cars/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const maps = new Map<string, { value: THREE.Texture }>();
const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([204]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; })();
export let mapScale = 1;
/** Карта мелких деталей машины: одна серая картинка, грузится при первом появлении модели. */
export function carMap(id: string): { value: THREE.Texture } {
  const had = maps.get(id); if (had) return had; const u = { value: blank as THREE.Texture }; maps.set(id, u); const url = MAPS[`../assets/cars/${id}.webp`]; if (!url) return u;
  const img = new Image(); img.onload = () => {
    let src: HTMLImageElement | HTMLCanvasElement = img; if (mapScale < 1) { const c = document.createElement('canvas'); c.width = img.width * mapScale; c.height = img.height * mapScale; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); src = c; }
    const t = new THREE.Texture(src as HTMLImageElement); t.format = THREE.RedFormat; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; u.value = t;
  }; img.src = url; return u;
}
/** Загружена ли карта деталей: снимок для карточки ждёт её. */
export const mapReady = (id: string) => !MAPS[`../assets/cars/${id}.webp`] || carMap(id).value !== blank;
export async function loadCars(scale = 1) {
  mapScale = scale; raw = await loadPak(binUrl); const len = new DataView(raw).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as Head; base = 4 + len; MATS = H.mats.map(([name, kind, c]) => ({ name, kind, c: hexLin(c) }));
}
const done = new WeakMap<MeshRec, Mesh>();
export function mesh(r: MeshRec, unit = H!.unit): Mesh {
  const had = done.get(r); if (had) return had; let o = base + r.o; const pad = (k: number) => (k + 3) & ~3, n = r.n, p = new Int16Array(raw, o, n * 3); o += pad(n * 6); const q = new Int16Array(raw, o, n * 2); o += pad(n * 4); const mat = new Uint8Array(raw, o, n); o += pad(n); const ao = new Uint8Array(raw, o, n); o += pad(n); const idx = new Uint16Array(raw, o, r.i), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = p[i] / unit;
  for (let i = 0; i < n; i++) { let x = q[i * 2] / 32767, y = q[i * 2 + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } const l = Math.hypot(x, y, z) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; }
  const m = { n, pos, nor, mat, ao, idx, solid: r.s }; done.set(r, m); return m;
}
