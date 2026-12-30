// Фактуры материалов: асфальт, плитка, кирпич, штукатурка, трава. Сами фотографии поверхностей — ambientCG, лицензия CC0
// (см. art/LICENSES.md), собирает их art/materials/bake.py. Цвет стены или дороги задаёт город, фактура добавляет зерно и рельеф.
import * as THREE from 'three';
import { LAYERS, type LayerName } from './atlas';

export const PHOTOS = ['asphalt', 'asphaltOld', 'paveGrey', 'pavePink', 'cobble', 'plaza', 'concrete', 'concreteOld', 'plaster', 'plasterOld', 'brick', 'brickOld', 'stone', 'roofTile', 'slate', 'planks', 'siding', 'grass', 'dry', 'gravel', 'sand', 'soil', 'rock', 'bark', 'barkPalm', 'metal', 'tiles', 'lawn'] as const;
export type PhotoName = (typeof PHOTOS)[number];
export const PHOTO: Record<PhotoName, number> = Object.fromEntries(PHOTOS.map((n, i) => [n, i])) as Record<PhotoName, number>;

/** Как наложить: flat — по миру сверху, wall — по миру вдоль стены, uv — по развёртке слоя, turn — по развёртке с поворотом. */
type Mode = 'flat' | 'wall' | 'uv' | 'turn';
const MODE: Record<Mode, number> = { flat: 1, wall: 2, uv: 3, turn: 4 };
/** Фактура, метров в одном повторе (для uv — повторов на тайл слоя), наложение, сила цвета, рельеф, блеск, рёбер на тайл. */
type Surf = [PhotoName, number, Mode, number, number, number, number?];
const A: Surf = ['asphalt', 3.1, 'flat', 1, 1.5, 0.34], WALL: Surf = ['concreteOld', 3.4, 'wall', 0.85, 2.2, 0.06], PL: Surf = ['plaster', 2.4, 'wall', 0.9, 1.3, 0.04];
const TABLE: Partial<Record<LayerName, Surf>> = {
  white: ['concreteOld', 2.2, 'wall', 0.22, 0.5, 0.12], asphalt: A, road2: A, roadhalf: A, zebra: A, stopline: A, parking: A, court: ['asphalt', 2.6, 'flat', 0.7, 0.8, 0.1],
  sidewalk: ['paveGrey', 1.45, 'uv', 1, 2.2, 0.3], plaza: ['pavePink', 1.55, 'uv', 1, 1.8, 0.28], concrete: ['concrete', 2.8, 'wall', 0.95, 1.2, 0.12], gravel: ['gravel', 1.9, 'flat', 1, 1, 0.05],
  panelA: WALL, panelB: WALL, panelBlank: WALL, loggia: WALL, stair: WALL, entrance: WALL, stalin1: PL, stalin2: PL, stalinCornice: PL, plaster: PL, stalinBase: ['concrete', 2.6, 'wall', 0.8, 1.4, 0.06],
  modern1: ['concrete', 3, 'wall', 0.45, 0.5, 0.16], modern2: ['concrete', 3, 'wall', 0.45, 0.5, 0.16], brick: ['brick', 1.9, 'wall', 1, 2.4, 0.06], brickWin: ['brick', 1.9, 'wall', 1, 2.4, 0.06],
  siding: ['siding', 1.7, 'wall', 0.9, 2, 0.1], houseWin: ['siding', 1.7, 'wall', 0.9, 2, 0.1], houseDoor: ['siding', 1.7, 'wall', 0.9, 2, 0.1],
  corrugated: ['metal', 4, 'wall', 0.7, 0.2, 0.4, 16], container: ['metal', 3.4, 'wall', 0.75, 0.2, 0.34, 12], roofMetal: ['metal', 5, 'wall', 0.6, 0.2, 0.45], garageDoor: ['planks', 1.8, 'turn', 0.55, 0.7, 0.1],
  roofTile: ['roofTile', 2.6, 'wall', 1, 1.5, 0.16], roofFelt: ['asphaltOld', 3.6, 'flat', 1, 1.4, 0.12], wood: ['planks', 1, 'uv', 0.95, 1.5, 0.18], fencePicket: ['planks', 1, 'turn', 0.8, 1.4, 0.08], fenceWave: ['concrete', 2.6, 'wall', 0.9, 1.4, 0.05],
  mosaicFish: ['tiles', 3, 'uv', 0.35, 1.4, 0.4], mosaicSun: ['tiles', 3, 'uv', 0.35, 1.4, 0.4], mosaicShip: ['tiles', 3, 'uv', 0.35, 1.4, 0.4], muralWhale: ['concreteOld', 3.4, 'wall', 0.7, 2, 0.05], muralLight: ['concreteOld', 3.4, 'wall', 0.7, 2, 0.05],
  bark: ['bark', 1, 'uv', 1, 2.6, 0.03], lawn: ['lawn', 2.3, 'flat', 1, 1.5, 0.03], curtain: ['metal', 4, 'wall', 0, 0, 0.3], shopfront: ['metal', 4, 'wall', 0, 0, 0.2], shopdoor: ['metal', 4, 'wall', 0, 0, 0.2], rock: ['rock', 5, 'wall', 1, 1.5, 0.1], hatch: ['concrete', 2.8, 'wall', 0.6, 0.8, 0.1],
};
/** Окно на тайле фасада: прямоугольник в пикселях рисунка (256, y вниз), створки, фрамуга, ширина рамы и глубина проёма в метрах, повторы на тайл, что внутри и цвет рамы. */
interface Win { r: [number, number, number, number]; panes: number; transom?: number; frame?: number; deep?: number; rep?: [number, number]; type?: 0 | 1 | 2 | 3; col?: 0 | 1 | 2; arch?: boolean }
const WIN: Partial<Record<LayerName, Win>> = {
  panelA: { r: [66, 66, 124, 108], panes: 2 }, panelB: { r: [42, 66, 172, 108], panes: 3 }, loggia: { r: [8, 16, 240, 122], panes: 4, deep: 0.1 }, stair: { r: [88, 24, 80, 80], panes: 2, rep: [1, 2], type: 3 },
  stalin1: { r: [80, 56, 96, 146], panes: 2, transom: 0.3, deep: 0.2 }, stalin2: { r: [82, 44, 92, 164], panes: 2, transom: 0.3, deep: 0.2, arch: true }, stalinBase: { r: [74, 62, 108, 140], panes: 2, transom: 0.28, deep: 0.22, col: 1 },
  modern1: { r: [22, 26, 142, 206], panes: 2, col: 2, frame: 0.05, deep: 0.1 }, modern2: { r: [12, 20, 232, 126], panes: 3, col: 2, frame: 0.05, deep: 0.1 }, curtain: { r: [5, 6, 118, 118], panes: 1, rep: [2, 2], type: 2, col: 2, frame: 0.03, deep: 0.05 },
  brickWin: { r: [70, 60, 116, 126], panes: 2, transom: 0.28, deep: 0.2 }, shopfront: { r: [8, 14, 240, 190], panes: 2, type: 1, col: 2, frame: 0.045, deep: 0.08 }, shopdoor: { r: [8, 14, 240, 236], panes: 4, transom: 0.16, type: 1, col: 2, frame: 0.05, deep: 0.08 }, houseWin: { r: [72, 66, 112, 114], panes: 2, transom: 0.3, deep: 0.1 },
};
/** Таблица слоёв одной текстурой: в шейдере хватает одной выборки вместо сотен uniform-ов. Строки: 0–1 фактура, 2–4 окно. */
export function surfaceTable(): THREE.DataTexture {
  const n = LAYERS.length, d = new Float32Array(n * 5 * 4);
  LAYERS.forEach((name, i) => {
    const put = (row: number, v: number[]) => d.set(v, (row * n + i) * 4), t = TABLE[name], w = WIN[name];
    if (t) { const planar = t[2] === 'flat' || t[2] === 'wall'; put(0, [PHOTO[t[0]], planar ? 1 / t[1] : t[1], MODE[t[2]], t[3]]); put(1, [t[4], t[5], t[6] ?? 0, 0]); } else { put(0, [0, 1, MODE.wall, 0]); put(1, [0, 0.1, 0, 0]); }
    if (w) { const [ax, ay] = w.rep ?? [1, 1], W = 256 / ax, H = 256 / ay; put(2, [w.r[0] / W, 1 - (w.r[1] + w.r[3]) / H, w.r[2] / W, w.r[3] / H]); put(3, [w.panes, w.transom ?? 0, w.frame ?? 0.06, w.deep ?? 0.14]); put(4, [ax, ay, (w.type ?? 0) + (w.arch ? 4 : 0), w.col ?? 0]); }
  });
  const t = new THREE.DataTexture(d, n, 5, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

/** Вершинная часть: выбирает фактуру по слою и считает координаты в метрах. Привязка берётся до анимации, поэтому рисунок не «плывёт». */
export const SURF_VERT_HEAD = 'uniform highp sampler2D uTab;flat varying vec4 vSurf,vSurfB;varying vec2 vPq;';
export const SURF_VERT = `{ int li=int(aData.x+.5); vSurf=texelFetch(uTab,ivec2(li,0),0); vSurfB=texelFetch(uTab,ivec2(li,1),0); float kd=vData.y, own=vSurf.z; if(kd>1.5&&kd<2.5||kd>3.5&&kd<4.5||kd>5.5) vSurf.w=0.;
  vec3 n=normalize(normal), p=position; if(rnd>.5&&vSurf.z<2.5) vSurf.z=3.; float m=vSurf.z;
  if(m>2.5) vPq=(m>3.5?aUv.yx:aUv)*(own<2.5?1.:vSurf.y);
  else { if(m<1.5||abs(n.y)>.985) vPq=p.xz; else { vec3 b=normalize(vec3(0.,1.,0.)-n*n.y),t=cross(b,n); vPq=vec2(dot(p,t),dot(p,b)); } vPq*=vSurf.y; } }`;
/** Общие функции фрагментной части. PH — множитель, возвращающий среднюю яркость фактуры к единице. */
export const SURF_FRAG_HEAD = `uniform highp sampler2DArray uPhoto,uPhotoN;const float PH=3.333;
/** Наклон поверхности из карты рельефа: на полу x и z мира, на стене — вдоль стены и вверх. */
vec3 bumped(vec3 n,vec2 g){ if(abs(n.y)>.985) return normalize(n+vec3(g.x,0.,g.y)); vec3 b=normalize(vec3(0.,1.,0.)-n*n.y); return normalize(n+cross(b,n)*g.x+b*g.y); }
vec2 slope(vec4 t){ return (t.xy-.5)*2.; }`;

/** Интерьеры за витринами по порядку слоёв uRoom, начиная с десятого (art/rooms/bake.py). */
export const SHOP_ROOM = { grocery: 0, clothes: 1, cafe: 2, bakery: 3, pharmacy: 4, gadgets: 5, flowers: 6, barber: 7 } as const;
/** Число, по которому шейдер узнаёт, что за витриной: какая комната, какой это по счёту проём и на сколько проёмов она тянется. */
export const shopSeed = (room: keyof typeof SHOP_ROOM | 'hall' | 'lobby', bay = 0, span = 3) => (room === 'hall' || room === 'lobby' ? 192 + (room === 'lobby' ? 1 : 0) : (span <= 2 ? 0 : span === 3 ? 64 : 128) + SHOP_ROOM[room]) + (bay % 8) * 8;
