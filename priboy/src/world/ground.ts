// Рельеф и карта поверхностей. Одна и та же сетка служит и картинке, и физике — расхождений нет.
import * as THREE from 'three';
import { clamp, clamp01, fbm, lerp, noise2, smooth } from '../core/math';
import { embZ, PROM_X, QUAY, WALL_OFF } from './layout';

export const HALF = 768;
export const SIZE = HALF * 2;
export const TG = 6; // шаг сетки рельефа, м
export const TN = SIZE / TG + 1;
export const SURF = { grass: 0, asphalt: 1, walk: 2, sand: 3, concrete: 4, wood: 5, dirt: 6, rock: 7, rail: 8 } as const;
export const WATER_Y = 0;

/** Где проходит кромка воды при данном x. */
export function coastZ(x: number): number {
  const beach = embZ(x) + 86 + 8 * Math.sin(x * 0.021) + 4 * Math.sin(x * 0.057);
  const wall = embZ(x) + WALL_OFF - 1;
  let z = lerp(beach, wall, smooth(150, 176, x)); // марина: вода подходит к стенке
  if (x > QUAY.x0 - 6) z = lerp(z, QUAY.z - 3, smooth(QUAY.x0 - 8, QUAY.x0, x));
  if (x > QUAY.x1) z = lerp(QUAY.z - 3, 372, smooth(QUAY.x1, QUAY.x1 + 60, x));
  return z;
}

/** Уровень городских улиц: плавный подъём от моря. Набережная стоит на стенке, выше пляжа. */
export const streetY = (x: number, z: number): number => 4 + clamp((embZ(x) + 2 - z) * 0.0235, 0, 15.6);

export function natural(x: number, z: number): number {
  const ez = embZ(x);
  let y: number;
  const cz = coastZ(x);
  const d = cz - z; // до воды
  if (z < ez - 1) y = lerp(streetY(x, z), 2.9, smooth(456, 474, x) * smooth(198, 214, z)); // порт стоит на ровной площадке
  else if (x > QUAY.x0 - 4 && x < QUAY.x1 + 4) y = z < cz ? 2.4 : -7;
  else {
    const wz = ez + WALL_OFF;
    if (z < wz + 2 && x > PROM_X[0] - 6) y = x > 160 ? (z < cz - 1 ? 2.2 : -3.5) : 2.1;
    else {
      const L = Math.max(cz - wz, 1);
      y = d > 0 ? 2.1 * Math.pow(clamp01(d / L), 0.85) : -0.075 * -d;
      if (x > 176) y = -3.5 - 0.02 * Math.max(-d, 0);
    }
  }
  if (d < 0) y = Math.max(y, -14);

  // горы на севере
  const mk = smooth(-338, -560, z);
  if (mk > 0) y += mk * (26 + 54 * fbm(x * 0.0052 + 4.2, z * 0.0052, 4)) + smooth(-612, -768, z) * 78;
  if (z < -334) y += smooth(-334, -380, z) * (noise2(x * 0.045, z * 0.045) - 0.4) * 5;
  // холмы по краям карты
  const side = smooth(x > 0 ? lerp(566, 656, smooth(150, 215, z)) : 566, 768, Math.abs(x)) * smooth(x < 0 ? 330 : 440, x < 0 ? 170 : 220, z);
  if (side > 0) y += side * (46 + 40 * fbm(x * 0.008, z * 0.008 + 9, 3));

  // скалистый мыс с маяком
  const cx = (x + 612) / 118, cz2 = (z - 452) / 104;
  const r = Math.sqrt(cx * cx + cz2 * cz2) + (fbm(x * 0.024, z * 0.024, 3) - 0.5) * 0.42;
  if (r < 1.25 && x < -440) {
    const k = 1 - smooth(0.62, 0.98, r);
    const top = 7.5 + 7 * smooth(-520, -640, x) * smooth(400, 500, z) + (noise2(x * 0.06, z * 0.06) - 0.5) * 1.8;
    y = Math.max(y, lerp(-6, top, k));
  }
  return y;
}

export class Ground {
  t = new Float32Array(TN * TN);
  h = new Float32Array(SIZE * SIZE);
  s = new Uint8Array(SIZE * SIZE);
  /** Для вершин рельефа: сила «приглаживания» дорогой. */
  roadK = new Float32Array(TN * TN);

  constructor() {
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) this.t[j * TN + i] = natural(i * TG - HALF, j * TG - HALF);
  }

  /** Подгоняет рельеф под горную дорогу: внутри r0 — полотно, дальше плавный откос. */
  carve(pts: { x: number; z: number; y: number }[], r0: number, r1: number, drop: number) {
    const best = new Map<number, { d: number; y: number }>();
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k];
      const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - r1 + HALF) / TG)), i1 = Math.min(TN - 1, Math.ceil((Math.max(a.x, b.x) + r1 + HALF) / TG));
      const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - r1 + HALF) / TG)), j1 = Math.min(TN - 1, Math.ceil((Math.max(a.z, b.z) + r1 + HALF) / TG));
      const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * TG - HALF, z = j * TG - HALF;
        const t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / l2);
        const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        if (d > r1) continue;
        const id = j * TN + i, p = best.get(id);
        if (!p || d < p.d) best.set(id, { d, y: a.y + (b.y - a.y) * t });
      }
    }
    for (const [id, p] of best) {
      const k = 1 - smooth(r0, r1, p.d);
      this.t[id] = lerp(this.t[id], p.y - drop, k);
      this.roadK[id] = Math.max(this.roadK[id], k);
    }
  }

  /** Переносит сетку рельефа в метровую карту высот и определяет тип поверхности. */
  bake() {
    for (let j = 0; j < SIZE; j++) {
      const z = j + 0.5;
      for (let i = 0; i < SIZE; i++) {
        const y = this.raw(i, j), o = j * SIZE + i;
        this.h[o] = y;
        const wx = i - HALF, wz = z - HALF;
        this.s[o] = wz > 330 && wx > -470 && y < 2.4 ? SURF.sand : y < 0.4 ? SURF.sand : SURF.grass;
      }
    }
  }

  /** Выравнивает рельеф под участком: внутри прямоугольника (в осях F) ровно y, к краям плавный откос: edge — в стороны и назад, front — к улице. */
  level(F: { x: number; z: number; c: number; s: number }, lx0: number, lx1: number, lz0: number, lz1: number, y: number, edge: number, front: number) {
    const mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2, R = Math.hypot(lx1 - lx0, lz1 - lz0) / 2 + edge, X = F.x + mx * F.c + mz * F.s, Z = F.z - mx * F.s + mz * F.c;
    for (let j = Math.max(0, Math.floor((Z - R + HALF) / TG)); j <= Math.min(TN - 1, Math.ceil((Z + R + HALF) / TG)); j++) for (let i = Math.max(0, Math.floor((X - R + HALF) / TG)); i <= Math.min(TN - 1, Math.ceil((X + R + HALF) / TG)); i++) {
      const dx = i * TG - HALF - F.x, dz = j * TG - HALF - F.z, lx = dx * F.c - dz * F.s, lz = dx * F.s + dz * F.c, d = Math.hypot(Math.max(lx0 - lx, 0, lx - lx1) / edge, Math.max(lz0 - lz, 0) / edge, Math.max(lz - lz1, 0) / front), id = j * TN + i;
      if (d < 1) this.t[id] = lerp(this.t[id], y, 1 - smooth(0, 1, d));
    }
    for (let j = Math.max(0, Math.floor(Z - R - TG + HALF)); j < Math.min(SIZE, Z + R + TG + HALF); j++) for (let i = Math.max(0, Math.floor(X - R - TG + HALF)); i < Math.min(SIZE, X + R + TG + HALF); i++) if (this.s[j * SIZE + i] === SURF.grass) this.h[j * SIZE + i] = this.raw(i, j);
  }
  /** Высота метровой клетки по сетке рельефа. */
  private raw(i: number, j: number) {
    const gj = (j + 0.5) / TG, j0 = Math.min(TN - 2, Math.floor(gj)), fj = gj - j0, gi = (i + 0.5) / TG, i0 = Math.min(TN - 2, Math.floor(gi)), fi = gi - i0, a = j0 * TN + i0;
    return (this.t[a] * (1 - fi) + this.t[a + 1] * fi) * (1 - fj) + (this.t[a + TN] * (1 - fi) + this.t[a + TN + 1] * fi) * fj;
  }

  /** Растеризует треугольник поверхности (дорога, тротуар, площадь) в карту высот. */
  tri(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, type: number) {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) + HALF)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx, cx) + HALF));
    const z0 = Math.max(0, Math.floor(Math.min(az, bz, cz) + HALF)), z1 = Math.min(SIZE - 1, Math.ceil(Math.max(az, bz, cz) + HALF));
    const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(den) < 1e-9) return;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const x = i + 0.5 - HALF, z = j + 0.5 - HALF;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den, w = 1 - u - v;
      if (u < -0.002 || v < -0.002 || w < -0.002) continue;
      const o = j * SIZE + i;
      this.h[o] = u * ay + v * by + w * cy;
      this.s[o] = type;
    }
  }
  quad(a: number[], b: number[], c: number[], d: number[], type: number) {
    this.tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], type);
    this.tri(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], type);
  }

  height(x: number, z: number): number {
    const fx = clamp(x + HALF - 0.5, 0, SIZE - 1.001), fz = clamp(z + HALF - 0.5, 0, SIZE - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * SIZE + i;
    const h = this.h;
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + SIZE] * (1 - u) + h[o + SIZE + 1] * u) * v;
  }
  /** Насколько ухожен газон в этой точке: 1 — парк, 0 — всё остальное. */
  park: (x: number, z: number) => number = () => 0;
  /** Цвет и состав земли в точке — для травы, которая растёт поверх неё. */
  cover(x: number, z: number): [C3, [number, number, number, number], number] { const p = this.park(x, z), i = clamp(Math.round((x + HALF) / TG), 0, TN - 1), j = clamp(Math.round((z + HALF) / TG), 0, TN - 1), [c, w] = terrainColor(x, z, this.height(x, z), this.roadK[j * TN + i], p); return [c, w, p]; }
  surf(x: number, z: number): number {
    const i = clamp((x + HALF) | 0, 0, SIZE - 1), j = clamp((z + HALF) | 0, 0, SIZE - 1);
    return this.s[j * SIZE + i];
  }
  normal(x: number, z: number, out: THREE.Vector3, e = 1): THREE.Vector3 {
    return out.set(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize();
  }

  /** Меши рельефа тайлами — чтобы отсекать невидимое. */
  meshes(mat: THREE.Material): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    const Q = 32;
    const nrm = new THREE.Vector3();
    const at = (i: number, j: number) => this.t[clamp(j, 0, TN - 1) * TN + clamp(i, 0, TN - 1)];
    for (let cj = 0; cj < TN - 1; cj += Q) for (let ci = 0; ci < TN - 1; ci += Q) {
      const w = Math.min(Q, TN - 1 - ci), hh = Math.min(Q, TN - 1 - cj);
      const nv = (w + 1) * (hh + 1);
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), colr = new Float32Array(nv * 3), wgt = new Uint8Array(nv * 4);
      let k = 0, maxY = -99;
      for (let j = 0; j <= hh; j++) for (let i = 0; i <= w; i++, k++) {
        const gi = ci + i, gj = cj + j, x = gi * TG - HALF, z = gj * TG - HALF, y = at(gi, gj);
        maxY = Math.max(maxY, y);
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
        nrm.set(at(gi - 1, gj) - at(gi + 1, gj), 2 * TG, at(gi, gj - 1) - at(gi, gj + 1)).normalize();
        nor[k * 3] = nrm.x; nor[k * 3 + 1] = nrm.y; nor[k * 3 + 2] = nrm.z;
        const [c, w4] = terrainColor(x, z, y, this.roadK[gj * TN + gi], this.park(x, z)); for (let q = 0; q < 4; q++) wgt[k * 4 + q] = clamp01(w4[q]) * 255;
        colr[k * 3] = c[0]; colr[k * 3 + 1] = c[1]; colr[k * 3 + 2] = c[2];
      }
      if (maxY < -5) continue; // дно под водой не видно
      const idx = new Uint16Array(w * hh * 6);
      let q = 0;
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
        const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1;
        idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
      g.setAttribute('aW', new THREE.BufferAttribute(wgt, 4, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      out.push(m);
    }
    return out;
  }

  /** Текстура высот для шейдера воды (глубина, прибой). */
  heightTexture(): THREE.DataTexture {
    const n = 384, d = new Uint16Array(n * n), st = SIZE / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = THREE.DataUtils.toHalfFloat(clamp(this.h[Math.floor((j + 0.5) * st) * SIZE + Math.floor((i + 0.5) * st)], -14, 30));
    const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  }
}

type C3 = [number, number, number];
const GRASS: C3 = [0.112, 0.148, 0.044], DRY: C3 = [0.215, 0.195, 0.085], LAWN: C3 = [0.094, 0.142, 0.038], SAND: C3 = [0.62, 0.47, 0.29], WETSAND: C3 = [0.30, 0.215, 0.135], FOREST: C3 = [0.080, 0.105, 0.034], DIRT: C3 = [0.25, 0.175, 0.105];
const mix3 = (a: number[], b: number[], t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Цвет земли и веса покрытий: трава, сухая трава, песок, почва. */
function terrainColor(x: number, z: number, y: number, road: number, park: number): [C3, [number, number, number, number]] {
  const n = noise2(x * 0.021 + 3, z * 0.021), dry = smooth(0.42, 0.8, n) * 0.8 * (1 - park * 0.85);
  let c = mix3(GRASS, DRY, dry); if (park > 0) c = mix3(c, LAWN, park);
  const forest = smooth(-345, -400, z) * (0.6 + 0.4 * n); c = mix3(c, FOREST, forest);
  let w: [number, number, number, number] = [1 - dry, dry, 0, forest * 0.55];
  const beach = z > 330 && x > -474 && x < 330 ? 1 - smooth(2.2, 3.2, y) : 1 - smooth(0.5, 2, y);
  if (beach > 0) { c = mix3(c, mix3(WETSAND, SAND, smooth(0.05, 0.75, y)), beach); w = [w[0] * (1 - beach), w[1] * (1 - beach), beach, w[3] * (1 - beach)]; }
  const d = smooth(0.6, 1, road) * 0.8; if (d > 0) { c = mix3(c, DIRT, d); w = [w[0] * (1 - d), w[1] * (1 - d), w[2] * (1 - d), Math.max(w[3], d)]; }
  return [c, w];
}
