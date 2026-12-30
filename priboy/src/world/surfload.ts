// Загрузка фактур: листы webp раскладываются по слоям двух текстурных массивов.
import * as THREE from 'three';
import cUrl from '../assets/mat/mat-c.webp';
import hUrl from '../assets/mat/mat-h.webp';
import xUrl from '../assets/mat/mat-x.webp';
import yUrl from '../assets/mat/mat-y.webp';
import roomC from '../assets/rooms/rooms-c.webp';
import roomA from '../assets/rooms/rooms-a.webp';
import { GFX, U } from './materials';
import { PHOTOS } from './surfaces';

const SRC = 512, COLS = 4;
const image = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('mat')); i.src = url; });
/** Загружает листы фактур и раскладывает по слоям двух массивов: цвет с высотой и наклон. */
export async function loadSurfaces(size: number, anisotropy: number, onStep?: (k: number) => void) {
  const n = PHOTOS.length, bump = GFX.level > 0, cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high';
  const col = new Uint8Array(size * size * 4 * n), nrm = bump ? new Uint8Array(size * size * 2 * n) : null;
  // картинки разбираются по одной: в памяти телефона не лежат сразу все четыре листа
  const each = async (url: string, put: (d: Uint8ClampedArray, o: number) => void) => { const im = await image(url); for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, -1, 0, size); c.drawImage(im, (i % COLS) * SRC, Math.floor(i / COLS) * SRC, SRC, SRC, 0, 0, size, size); put(c.getImageData(0, 0, size, size).data, i * size * size); if (i % 7 === 6) await new Promise((r) => setTimeout(r)); } };
  const q = size * size;
  await each(cUrl, (d, o) => { for (let i = 0; i < q; i++) { const a = (o + i) * 4; col[a] = d[i * 4]; col[a + 1] = d[i * 4 + 1]; col[a + 2] = d[i * 4 + 2]; col[a + 3] = 255; } }); onStep?.(0.4);
  if (nrm) { await each(hUrl, (d, o) => { for (let i = 0; i < q; i++) col[(o + i) * 4 + 3] = d[i * 4 + 1]; }); onStep?.(0.6); await each(xUrl, (d, o) => { for (let i = 0; i < q; i++) nrm[(o + i) * 2] = d[i * 4 + 1]; }); onStep?.(0.8); await each(yUrl, (d, o) => { for (let i = 0; i < q; i++) nrm[(o + i) * 2 + 1] = d[i * 4 + 1]; }); }
  const mk = (data: Uint8Array<ArrayBuffer>, format: THREE.PixelFormat, srgb: boolean) => { const t = new THREE.DataArrayTexture(data, size, size, n); t.format = format; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.unpackAlignment = format === THREE.RGFormat ? 2 : 4; t.needsUpdate = true; return t; };
  U.uPhoto.value = mk(col, THREE.RGBAFormat, true); if (nrm) U.uPhotoN.value = mk(nrm, THREE.RGFormat, false); onStep?.(1);
}

/** Интерьеры за окнами: цвет при полном свете и доля ламп в прозрачности. */
export async function loadRooms(size: number, anisotropy: number) {
  const n = 20, q = size * size, data = new Uint8Array(q * 4 * n), cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high';
  for (const [url, a] of [[roomC, false], [roomA, true]] as const) {
    const im = await image(url), S = im.width / 4;
    for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, -1, 0, size); c.drawImage(im, (i % 4) * S, Math.floor(i / 4) * S, S, S, 0, 0, size, size); const d = c.getImageData(0, 0, size, size).data, o = i * q * 4; for (let k = 0; k < q * 4; k += 4) if (a) data[o + k + 3] = d[k + 1]; else { data[o + k] = d[k]; data[o + k + 1] = d[k + 1]; data[o + k + 2] = d[k + 2]; } if (i % 7 === 6) await new Promise((r) => setTimeout(r)); }
  }
  const t = new THREE.DataArrayTexture(data, size, size, n); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true; U.uRoom.value = t;
}
