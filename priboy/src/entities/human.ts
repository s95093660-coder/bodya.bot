// Персонажи: сетки и атлас сделаны в мастерской art/people, здесь из них собирается один образ — одна сетка на человека.
import * as THREE from 'three';
import binUrl from '../assets/people/people.pak?url';
import colUrl from '../assets/people/people.webp';
import nrmUrl from '../assets/people/people-n.webp';
import { loadPak } from '../core/bin';
import { hexLin } from '../core/math';
import { CLOTH, HAIR_COLORS, SKINS, type Look } from '../../shared/wardrobe';

export type P3 = [number, number, number];
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10, legL: 11, shinL: 12, footL: 13, legR: 14, shinR: 15, footR: 16 } as const;
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
/** Масштаб целых координат сетки: 1 единица = 0,1 мм. */
export const UNIT = 3.2767;

interface Rec { n: number; i: number; o: number; c?: number; a?: 1 }
interface Head { atlas: [number, number]; slot: Record<string, [number, number]>; geo: Record<string, string>; parts: Record<string, Record<string, Rec>>; joints: Record<'m' | 'f', P3[]>; hand: Record<'m' | 'f', Record<'L' | 'R', [P3, P3]>>; eyes: Record<'m' | 'f', { c: P3; r: number; m: [number, number] }>; /** Нижний край верхней одежды у мужчин и женщин, м. */ hem: Record<string, [number, number]>; /** Вещи, под толщину которых подогнаны сумка, рюкзак и цепь. */ alt: string[] }
interface Part { n: number; pos: [Int16Array, Int16Array]; uv: Uint16Array; nrm: [Int8Array, Int8Array]; si: Uint8Array; sw: Uint8Array; ao: Uint8Array; zone: Uint8Array; idx: Uint16Array; c: number; alt?: Int8Array }
let H: Head | null = null, raw: ArrayBuffer, base = 0;
export const people = { color: { value: null as THREE.Texture | null }, normal: { value: null as THREE.Texture | null }, ready: false };

const image = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = url; });
function texture(i: HTMLImageElement, half: boolean, srgb: boolean, aniso: number) {
  let src: HTMLImageElement | HTMLCanvasElement = i;
  if (half) { const c = document.createElement('canvas'); c.width = i.width / 2; c.height = i.height / 2; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); src = c; }
  const t = new THREE.Texture(src as HTMLImageElement); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
/** Загружает сетки и атлас. half — половинный атлас для слабых телефонов. */
export async function loadPeople(half: boolean, aniso: number, bump: boolean) {
  const [b, c, n] = await Promise.all([loadPak(binUrl), image(colUrl), bump ? image(nrmUrl) : null]);
  raw = b; const len = new DataView(b).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len))) as Head; base = 4 + len;
  people.color.value = texture(c, half, true, aniso); if (n) people.normal.value = texture(n, half, false, aniso); people.ready = true;
}
const parts = new Map<string, Part>();
function part(name: string, q: number): Part | null {
  const lods = H!.parts[name]; if (!lods) return null; while (q > 0 && !lods[q]) q--; const key = name + q, had = parts.get(key); if (had) return had;
  const r = lods[q], n = r.n; let o = base + r.o; const pad = (k: number) => (k + 3) & ~3, i16 = (k: number) => { const a = new Int16Array(raw, o, k); o += pad(k * 2); return a; }, i8 = (k: number) => { const a = new Int8Array(raw, o, k); o += pad(k); return a; }, u8 = (k: number) => { const a = new Uint8Array(raw, o, k); o += pad(k); return a; };
  const pm = i16(n * 3), pf = i16(n * 3), uv = new Uint16Array(raw, o, n * 2); o += pad(n * 4); const nm = i8(n * 3), nf = i8(n * 3), si = u8(n * 4), sw = u8(n * 4), ao = u8(n), zone = u8(n), idx = new Uint16Array(raw, o, r.i), p: Part = { n, pos: [pm, pf], uv, nrm: [nm, nf], si, sw, ao, zone, idx, c: r.c ?? 0 }; if (r.a) p.alt = new Int8Array(raw, o + pad(r.i * 2), n * 6 * H!.alt.length); if (SEAT.test(name)) seat(p); parts.set(key, p); return p;
}
/** Между ног сетка смотрит вниз, где света нет: на светлых брюках это выглядело тёмным пятном. Разворачиваем нормали к зрителю. */
const SEAT = /^(jeans|jogger|pants|shorts)$/;
function seat(p: Part) {
  for (const s of [0, 1]) { const P = p.pos[s], N = p.nrm[s]; for (let i = 0; i < p.n * 3; i += 3) {
    const d = -N[i + 1] / 127, y = P[i + 1]; if (d < 0.1 || y < 6800 || y > 9500 || Math.abs(P[i]) > 1000) continue;
    const t = Math.min(1, (d - 0.1) / 0.45), w = t * t * (3 - 2 * t), x = N[i], v = N[i + 1] * (1 - 0.78 * w), z = N[i + 2] + 48 * w * Math.max(-1, Math.min(1, (P[i + 2] - 100) / 300)), l = 127 / (Math.hypot(x, v, z) || 1); N[i] = x * l; N[i + 1] = v * l; N[i + 2] = z * l;
  } }
}

// ---------- скелет: сетка стоит с разведёнными руками, анимация считает от рук вдоль тела ----------
export interface Rig { local: P3[]; inv: THREE.Matrix4[]; rest: P3[]; leg: [number, number]; h: number }
const rigs: (Rig | null)[] = [null, null];
export function rigOf(sex: 0 | 1): Rig {
  const had = rigs[sex]; if (had) return had; const k = sex ? 'f' : 'm', J = H!.joints[k].map((p) => new THREE.Vector3(...p)), n = J.length, rest: THREE.Vector3[] = J.map((p) => p.clone()), Q = J.map(() => new THREE.Quaternion());
  const chain = (S: 'L' | 'R') => {
    const s = S === 'L' ? 1 : -1, a = B[`arm${S}`], f = B[`fore${S}`], h = B[`hand${S}`], dir = (x: number, y: number) => J[y].clone().sub(J[x]).normalize();
    const ra = new THREE.Vector3(s * 0.115, -1, -0.02).normalize(), rf = new THREE.Vector3(s * 0.035, -1, 0.12).normalize(), rh = new THREE.Vector3(-s * 0.03, -1, 0.10).normalize();
    Q[a].setFromUnitVectors(dir(a, f), ra); rest[f] = rest[a].clone().addScaledVector(ra, J[f].distanceTo(J[a])); rest[h] = rest[f].clone().addScaledVector(rf, J[h].distanceTo(J[f]));
    // кисть: пальцы вниз, указательный вперёд, ладонь к бедру; предплечье берёт половину поворота
    const [hd, sp] = H!.hand[k][S].map((p) => new THREE.Vector3(...p).normalize()), Z = new THREE.Vector3(-s * 0.42, 0, 1), basis = (d: THREE.Vector3, u: THREE.Vector3) => { const y = d.clone().normalize(), z = u.clone().addScaledVector(y, -u.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z); };
    Q[h].setFromRotationMatrix(basis(rh, Z).multiply(basis(hd, sp).transpose())); const q0 = new THREE.Quaternion().setFromUnitVectors(dir(f, h), rf), sw = sp.clone().applyQuaternion(q0), ang = Math.atan2(new THREE.Vector3().crossVectors(sw, Z.clone().normalize()).dot(rf), sw.dot(Z.clone().normalize())); Q[f].setFromAxisAngle(rf, ang * 0.5).multiply(q0);
    const l = B[`leg${S}`], c = B[`shin${S}`], t = B[`foot${S}`], rl = new THREE.Vector3(s * 0.012, -1, 0.012).normalize(), rs = new THREE.Vector3(s * 0.004, -1, -0.045).normalize(), yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s * (sex ? 0.16 : 0.24));
    Q[l].setFromUnitVectors(dir(l, c), rl); Q[c].setFromUnitVectors(dir(c, t), rs).premultiply(new THREE.Quaternion().slerp(yaw, 0.55)); Q[t].copy(yaw); rest[c] = rest[l].clone().addScaledVector(rl, J[c].distanceTo(J[l])); rest[t] = rest[c].clone().addScaledVector(rs, J[t].distanceTo(J[c]));
  };
  chain('L'); chain('R');
  // ноги выпрямились — таз поднимается так, чтобы ступни остались на земле
  const up = J[B.footL].y - rest[B.footL].y; for (const p of rest) p.y += up;
  const local = rest.map((p, i): P3 => (PARENT[i] < 0 ? [p.x, p.y, p.z] : [p.x - rest[PARENT[i]].x, p.y - rest[PARENT[i]].y, p.z - rest[PARENT[i]].z]));
  const inv = J.map((p, i) => new THREE.Matrix4().makeRotationFromQuaternion(Q[i]).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  return (rigs[sex] = { local, inv: inv.slice(0, n), rest: rest.map((p): P3 => [p.x, p.y, p.z]), leg: [rest[B.legL].y - rest[B.shinL].y, rest[B.shinL].y - rest[B.footL].y], h: sex ? 1.7 : 1.8 });
}

// ---------- сборка образа ----------
type RGB = [number, number, number];
const KIND = { cloth: 0, skin: 128, hair: 255 } as const;
const HAIR_PART = ['buzz', 'short', 'side', 'long', 'tail', 'curly', 'bob', '', 'back', 'bun', 'braids'];
/** Рисунок вещи и длина рукава по стилю. */
const TILE: Record<string, [string, boolean]> = { tee: ['tee', false], stripe: ['stripe', false], print: ['teeprint', false], vest: ['vest', false], shirt: ['shirt', true], palm: ['palm', true], hoodie: ['hoodie', true], hoodieprint: ['hoodieprint', true], jacket: ['bomber', true], track: ['track', true], denim: ['denim', true], leather: ['leather', true], suit: ['suit', true], police: ['police', true], medic: ['medic', true], puffer: ['puffer', true], storm: ['storm', true], overall: ['overall', true], santa: ['santa', true], shadow: ['shadow', true] };
const LOWT: Record<string, string> = { jeans: 'jeans', pants: 'pants', sport: 'jogger', cargo: 'cargo', shorts: 'shorts', shortsj: 'shortsj' };
const EYES = ['#5b3a21', '#4f7f9e', '#6f7d86', '#5f7a4a', '#7a4d22', '#3f6f95'];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const L = (h: string) => hexLin(h) as unknown as RGB;

/** Посадка: tuck — выше этой высоты вещь утоплена под верхнюю, grow — раздуть на столько десятых мм, over — надето поверх вещи. */
interface Fit { tuck?: number; grow?: number; over?: string; /** Черты лица. */ shape?: number; /** Волосы прижаты убором. */ hat?: boolean; /** Уши спрятаны под маской. */ ears?: boolean; /** Доля затенения в складках: 1 — как снято в мастерской. */ shade?: number }
/** Черты лица: сдвиги в мм вокруг опорных точек мужской головы. Порядок: челюсть, подбородок вниз и вперёд, крылья носа, спинка носа, губы, скулы, брови. */
const FACE: number[][] = [[0, 0, 0, 0, 0, 0, 0, 0], [-2.5, 1, 1.5, -0.6, 1.2, 0.8, 3.2, 1.6], [5, 1.5, 1, 1.6, -1, 0, 1.5, 1], [-4, 3, 2, -1.2, 2.4, -0.4, 1, 0.6], [1.5, -2.2, -1.5, 1.2, -2.6, 1.2, 1.6, -0.8], [3.2, 3.4, 2.4, 2, 2.6, 1.4, 0.8, 2.4]];
const bump = (a: number, b: number, c = 0) => Math.exp(-a * a - b * b - c * c);
function morph(F: number[], x: number, y: number, z: number, out: number[]) {
  const s = x < 0 ? -1 : 1, X = Math.abs(x); out[0] = out[1] = out[2] = 0; if (y < 1.53 || y > 1.74 || z < 0.02) return;
  let w = bump((X - 0.055) / 0.024, (y - 1.585) / 0.03); out[0] += s * F[0] * w; w = bump(x / 0.024, (y - 1.565) / 0.017, (z - 0.16) / 0.05); out[1] -= F[1] * w; out[2] += F[2] * w;
  w = bump((X - 0.013) / 0.009, (y - 1.639) / 0.012, (z - 0.16) / 0.03); out[0] += s * F[3] * w; w = bump(x / 0.010, (y - 1.656) / 0.022, (z - 0.17) / 0.03); out[2] += F[4] * w;
  w = bump(x / 0.026, (y - 1.605) / 0.011, (z - 0.15) / 0.04); out[2] += F[5] * w; w = bump((X - 0.054) / 0.016, (y - 1.65) / 0.017); out[0] += s * F[6] * 0.7 * w; out[2] += F[6] * 0.6 * w; w = bump((X - 0.03) / 0.024, (y - 1.708) / 0.012, (z - 0.13) / 0.05); out[2] += F[7] * w;
}
const MV = [0, 0, 0];
class Build {
  p: Int16Array; n: Int8Array; uv: Uint16Array; si: Uint8Array; sw: Uint8Array; a: Uint8Array; b: Uint8Array; idx: Uint16Array | Uint32Array; v = 0; k = 0; sex: 0 | 1;
  constructor(nv: number, ni: number, sex: 0 | 1) { this.sex = sex; this.p = new Int16Array(nv * 4); this.n = new Int8Array(nv * 4); this.uv = new Uint16Array(nv * 2); this.si = new Uint8Array(nv * 4); this.sw = new Uint8Array(nv * 4); this.a = new Uint8Array(nv * 4); this.b = new Uint8Array(nv * 4); this.idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); }
  put(x: Part, slot: [number, number], kind: number, c1: (z: number) => RGB, c2: (z: number) => RGB, count = x.idx.length, o3: Fit = {}) {
    const M = x.pos[0], F = o3.shape ? FACE[o3.shape] : null, [AW, AH] = H!.atlas, alt = o3.over ? H!.alt.indexOf(o3.over) + 1 : 0, P = x.pos[this.sex], N = x.nrm[this.sex], o = this.v, enc = (u: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, u)))), memo = new Map<number, [RGB, RGB]>();
    for (let i = 0; i < x.n; i++) {
      const j = (o + i) * 4, t = (o3.tuck ? Math.min(1, Math.max(0, (P[i * 3 + 1] / 1e4 - o3.tuck) / 0.03)) * 0.85 : 0) - (o3.grow ?? 0) / 127, g = alt && x.alt ? (this.sex * H!.alt.length + alt - 1) * x.n * 3 + i * 3 : -1; if (F) { morph(F, M[i * 3] / 1e4, M[i * 3 + 1] / 1e4, M[i * 3 + 2] / 1e4, MV); for (let k = 0; k < 3; k++) MV[k] *= 10; }
      for (let k = 0; k < 3; k++) { this.p[j + k] = P[i * 3 + k] - N[i * 3 + k] * t + (g < 0 ? 0 : x.alt![g + k] * 5) + (F ? MV[k] : 0); this.n[j + k] = N[i * 3 + k]; }
      if (o3.ears && M[i * 3 + 1] > 16200 && M[i * 3 + 1] < 17000) this.p[j] = Math.max(-770, Math.min(770, this.p[j]));
      if (o3.hat) { const X = M[i * 3] / 1e4, Y = M[i * 3 + 1] / 1e4, Z = M[i * 3 + 2] / 1e4 - 0.056, h = Math.hypot(X, Z) || 1, b = 1.7185 + (0.0185 * Z) / h, r = Math.hypot(X / 0.0945, Z / 0.1095), a = Y > b ? 0.97 : 1 + ((b - Y) / 0.05) * 0.4; if (r > a) { const c = this.sex ? 543 : 560, q = a / r; this.p[j] *= q; this.p[j + 2] = c + (this.p[j + 2] - c) * q; } }
      this.uv[(o + i) * 2] = Math.round(((slot[0] + x.uv[i * 2] / 8) / AW) * 65535); this.uv[(o + i) * 2 + 1] = Math.round(((slot[1] + x.uv[i * 2 + 1] / 8) / AH) * 65535);
      for (let k = 0; k < 4; k++) { this.si[j + k] = x.si[i * 4 + k]; this.sw[j + k] = x.sw[i * 4 + k]; }
      const z = x.zone[i]; let q = memo.get(z); if (!q) { const u = c1(z / 255), w = c2(z / 255); q = [[enc(u[0]), enc(u[1]), enc(u[2])], [enc(w[0]), enc(w[1]), enc(w[2])]]; memo.set(z, q); }
      this.a[j] = q[0][0]; this.a[j + 1] = q[0][1]; this.a[j + 2] = q[0][2]; this.a[j + 3] = kind; this.b[j] = q[1][0]; this.b[j + 1] = q[1][1]; this.b[j + 2] = q[1][2]; this.b[j + 3] = 255 - (255 - x.ao[i]) * (o3.shade ?? 1);
    }
    for (let i = 0; i < count; i++) this.idx[this.k + i] = x.idx[i] + o;
    this.v += x.n; this.k += count;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), A = (n: string, a: THREE.TypedArray, s: number, norm: boolean) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm));
    A('position', this.p, 4, true); A('normal', this.n, 4, true); A('uv', this.uv, 2, true); A('skinIndex', this.si, 4, false); A('skinWeight', this.sw, 4, true); A('aC1', this.a, 4, true); A('aC2', this.b, 4, true); g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k) as Uint16Array, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95 / UNIT, 0), 1.7); return g;
  }
}
/** Глаз: чашечка с нарисованной радужкой. */
function eyePart(sex: 0 | 1, side: number, q: number): Part {
  const key = `eye${sex}${side}${q}`, had = parts.get(key); if (had) return had; const E = H!.eyes[sex ? 'f' : 'm'], m = [6, 4, 2][q], k = [12, 8, 5][q], plug = side > 0 && q < 2 ? 6 : 0, n = 1 + m * k + plug, p = new Int16Array(n * 3), N = new Int8Array(n * 3), uv = new Uint16Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ix: number[] = [];
  const put = (i: number, x: number, y: number, z: number) => { p[i * 3] = Math.round((E.c[0] * side + x * E.r) * 1e4); p[i * 3 + 1] = Math.round((E.c[1] + y * E.r) * 1e4); p[i * 3 + 2] = Math.round((E.c[2] + z * E.r) * 1e4); N[i * 3] = x * 127; N[i * 3 + 1] = y * 127; N[i * 3 + 2] = z * 127; uv[i * 2] = (64 + (x - side * 0.05) * 62) * 8; uv[i * 2 + 1] = (64 - (y - 0.02) * 62) * 8; si[i * 4] = B.head; sw[i * 4] = 255; };
  put(0, 0, 0, 1); for (let i = 1; i <= m; i++) for (let j = 0; j < k; j++) { const a = (i / m) * 1.12, b = (j / k) * Math.PI * 2; put(1 + (i - 1) * k + j, Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); }
  for (let j = 0; j < k; j++) { const e = (j + 1) % k; ix.push(0, 1 + j, 1 + e); for (let i = 1; i < m; i++) { const a = 1 + (i - 1) * k, b = a + k; ix.push(a + j, b + j, b + e, a + j, b + e, a + e); } }
  if (plug) { // тёмная заслонка за губами
    const o = n - 6, [z, y] = E.m; for (let i = 0; i < 6; i++) { const j = o + i, c = (i >> 1) - 1; p[j * 3] = c * 190; p[j * 3 + 1] = Math.round((z + (i & 1 ? 0.003 : -0.003)) * 1e4); p[j * 3 + 2] = Math.round((y - 0.0115 - Math.abs(c) * 0.008) * 1e4); N[j * 3 + 2] = 127; uv[j * 2] = 64 * 8; uv[j * 2 + 1] = 64 * 8; si[j * 4] = B.head; sw[j * 4] = 255; } for (const c of [0, 2]) ix.push(o + c, o + c + 2, o + c + 3, o + c, o + c + 3, o + c + 1);
  }
  const r: Part = { n, pos: [p, p], nrm: [N, N], uv, si, sw, ao: new Uint8Array(n).fill(255), zone: new Uint8Array(n), idx: new Uint16Array(ix), c: 0 }; parts.set(key, r); return r;
}
const cache = new Map<string, THREE.BufferGeometry>();
export const lookKey = (l: Look, q: number) => `${l.sex}${l.skin}.${l.hair}.${l.hairC}.${l.face}${l.shape}.${l.top}.${l.bottom}.${l.shoes}.${l.hat}.${l.acc}.${q}`;
/** Готовая сетка образа. q: 2 — вблизи, 1 — обычная, 0 — издали. */
export function humanGeometry(l: Look, q: number): THREE.BufferGeometry {
  const key = lookKey(l, q), had = cache.get(key); if (had) { cache.delete(key); cache.set(key, had); return had; }
  const lod = 2 - q, sex = l.sex, skin = L(SKINS[l.skin]), hairC = L(HAIR_COLORS[l.hairC]), top = CLOTH[l.top], bot = CLOTH[l.bottom], sh = CLOTH[l.shoes], hat = CLOTH[l.hat], acc = CLOTH[l.acc]; type Q = [Part, [number, number], number, (z: number) => RGB, (z: number) => RGB, number?, Fit?]; const list: Q[] = [], k = (c: RGB) => () => c, S = H!.slot;
  const add = (name: string, slot: string, kind: number, c1: RGB, c2: RGB, count?: (p: Part) => number, fit?: Fit) => { const p = part(name, lod); if (p && S[slot]) list.push([p, S[slot], kind, k(c1), k(c2), count?.(p), fit]); };
  const style = HAIR_PART[l.hair] ?? 'short', bald = !style, covered = !!hat.style && hat.style !== 'crown', closed = hat.style === 'helmet' || hat.style === 'mask';
  const head = part('head', lod)!, beardK = sex ? 0 : [0.05, 0.6, 0.8, 0.12][l.face] ?? 0, tint: RGB = [hairC[0] * 0.80, hairC[1] * 0.66, hairC[2] * 0.52], dark = mix(hairC, [0.012, 0.008, 0.006], 0.45);
  list.push([head, S[sex ? 'headf' : 'headm'], KIND.skin, k(skin), (z) => (z > 0.75 ? (bald ? skin : mix(skin, tint, 0.9)) : z > 0.25 ? mix(dark, skin, 0.05) : mix(skin, tint, beardK)), undefined, { over: H!.geo[(TILE[top.style] ?? TILE.tee)[0]], shape: l.shape, ears: closed }]);
  if (lod === 0) add('lash', 'hair', KIND.hair, mix(dark, [0, 0, 0], 0.5), dark);
  const eye = L(l.skin > 2 ? EYES[0] : EYES[(l.hairC * 3 + l.skin * 5 + l.hair) % EYES.length]); for (const s of [1, -1]) list.push([eyePart(sex, s, lod), S.eye, KIND.cloth, k(mix(eye, [1, 1, 1], 0.12)), k(eye)]);
  if (style && !closed) add('h_' + style, 'hair', KIND.hair, hairC, hairC, covered ? (p) => p.c : undefined, { hat: covered });
  if (!sex && !closed) { if (l.face === 2) add('h_beard', 'hair', KIND.hair, mix(hairC, tint, 0.8), hairC, undefined, { shape: l.shape }); if (l.face === 3) add('h_must', 'hair', KIND.hair, mix(hairC, tint, 0.6), hairC, undefined, { shape: l.shape }); }
  const [tile, long] = TILE[top.style] ?? TILE.tee; add(H!.geo[tile], tile, KIND.cloth, L(top.c1), L(top.c2)); const glove = acc.style === 'gloves';
  if (!long || !glove) add(long ? 'hand' : 'arm', 'skin', KIND.skin, skin, skin); if (glove) { const g = L(acc.c1); add('hand', 'skin', KIND.skin, g, g, undefined, { grow: 14 }); }
  const lt = LOWT[bot.style] ?? 'jeans', bare = bot.style.startsWith('shorts') || bot.style === 'skirt'; add(bot.style === 'skirt' ? 'skirt' : H!.geo[lt], bot.style === 'skirt' ? 'skirt' : lt, KIND.cloth, L(bot.c1), L(bot.c2), undefined, { tuck: H!.hem[H!.geo[tile]][sex] - 0.008, shade: 0.5 }); if (bare) add('leg', 'skin', KIND.skin, skin, skin);
  add('s_' + sh.style, 's_' + sh.style, KIND.cloth, L(sh.c1), L(sh.c2)); if (hat.style) add('x_' + hat.style, 'x_' + hat.style, KIND.cloth, L(hat.c1), L(hat.c2), undefined, { over: H!.geo[tile] }); if (acc.style && !glove) add('x_' + acc.style, 'x_' + acc.style, KIND.cloth, L(acc.c1), L(acc.c2), undefined, { over: H!.geo[tile] });
  const b = new Build(list.reduce((a, x) => a + x[0].n, 0), list.reduce((a, x) => a + (x[5] ?? x[0].idx.length), 0), sex); for (const x of list) b.put(...x);
  const g = b.geometry(); cache.set(key, g); if (cache.size > 200) { const [o, old] = cache.entries().next().value!; cache.delete(o); old.dispose(); } return g;
}
