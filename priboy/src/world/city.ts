// Сборка Прибойска: кварталы, памятные места, окраины. Отсюда геймплей берёт точки интереса.
import type { Detail } from './decor';
import { lerp, lineIntersect, noise2, pick, rand, randInt, rng } from '../core/math';
import { BLOCKS, embZ, JETTIES, LIGHTHOUSE, PIER, PROM_X, QUAY, WALL_OFF, WHEEL, type District } from './layout';
import { Ground, SURF, coastZ } from './ground';
import { edgeAt, RoadNet, type REdge } from './roads';
import { Chunks } from './chunks';
import { Colliders } from './colliders';
import { Frame, Kit, type Foot, type Seat, type Stroll, type Target } from './kit';
import { KIND } from './materials';
import { garageRow, house, kiosk, panelBlock, stalinka, tower, warehouse } from './buildings';
import * as LM from './landmarks';
import { beside, makeStops, seawall, streetProps, yawTo, type Stop } from './street';
import { SIGN } from './atlas';
import { streetLife } from './life';
import { MeshBuilder } from './builder';

export type PoiKind = 'job' | 'shop' | 'service' | 'home' | 'story' | 'fun' | 'business' | 'gov' | 'gas' | 'crime';
export interface Poi { id: string; name: string; kind: PoiKind; icon: string; x: number; z: number; y: number; yaw: number }
export interface Spot { x: number; z: number; yaw: number }

interface Side { ax: number; az: number; dx: number; dz: number; nx: number; nz: number; len: number; e: REdge; yaw: number }
export interface Block { sides: Side[]; kind: District; name: string; poly: [number, number][]; x: number; z: number }

export interface City {
  ground: Ground; roads: RoadNet; chunks: Chunks; col: Colliders; blocks: Block[]; foot: Foot[]; stops: Stop[];
  poi: Record<string, Poi>; parking: Spot[]; fish: [number, number][];
  ferris: ReturnType<typeof LM.ferris>; lighthouse: ReturnType<typeof LM.lighthouse>; fountains: [number, number, number, number][];
  turbines: { x: number; y: number; z: number; yaw: number }[]; blades: MeshBuilder;
  shells: [number, number, number][]; spawn: Spot; benches: Seat[]; strolls: Stroll[]; /** отделка, которую рисует Details */ details: Detail[]; targets: Target[]; wrecks: Spot[];
}

function makeBlock(roads: RoadNet, def: (typeof BLOCKS)[number]): Block {
  const N = def.c.map((id) => roads.byId.get(id)!);
  const lines = N.map((p, i) => {
    const q = N[(i + 1) % 4], e = p.e.find((x) => roads.other(x, p) === q)!;
    const l = Math.hypot(q.x - p.x, q.z - p.z), dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, nx = dz, nz = -dx; // наружу
    let bulge = 0;
    for (const t of e.pts) bulge = Math.max(bulge, -((t.x - p.x) * nx + (t.z - p.z) * nz));
    const sw = e.a === p ? e.swR : e.swL, o = e.w / 2 + sw + bulge + 0.3;
    return { x: p.x - nx * o, z: p.z - nz * o, dx, dz, nx, nz, e };
  });
  const poly = lines.map((l, i) => { const m = lines[(i + 3) % 4], c = lineIntersect(m.x, m.z, m.dx, m.dz, l.x, l.z, l.dx, l.dz)!; return [c.x, c.z] as [number, number]; });
  const sides = lines.map((l, i) => { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % 4]; return { ax, az, dx: l.dx, dz: l.dz, nx: l.nx, nz: l.nz, len: Math.hypot(bx - ax, bz - az), e: l.e, yaw: yawTo(l.nx, l.nz) }; });
  return { sides, kind: def.kind, name: def.name, poly, x: poly.reduce((s, p) => s + p[0], 0) / 4, z: poly.reduce((s, p) => s + p[1], 0) / 4 };
}
/** Точка внутри квартала: s — вдоль стороны, inset — вглубь от красной линии. */
const at = (sd: Side, s: number, inset: number): Spot => ({ x: sd.ax + sd.dx * s - sd.nx * inset, z: sd.az + sd.dz * s - sd.nz * inset, yaw: sd.yaw });
/** Билинейная точка: u — с запада на восток, v — с севера на юг. */
const uv = (b: Block, u: number, v: number): [number, number] => { const [a, c, d, e] = b.poly; return [lerp(lerp(a[0], c[0], u), lerp(e[0], d[0], u), v), lerp(lerp(a[1], c[1], u), lerp(e[1], d[1], u), v)]; };

export function buildCity(onStep?: (t: number) => void): City {
  const r = rng(20417);
  const ground = new Ground(), roads = new RoadNet(ground);
  ground.bake();
  const chunks = new Chunks(), col = new Colliders();
  roads.build(chunks.base);
  const k = new Kit(chunks, col, ground, r);
  const poi: Record<string, Poi> = {}, parking: Spot[] = [], shells: [number, number, number][] = [], fountains: City['fountains'] = [];
  const P = (id: string, name: string, kind: PoiKind, icon: string, p: [number, number], yaw = 0) => { poi[id] = { id, name, kind, icon, x: p[0], z: p[1], y: ground.height(p[0], p[1]), yaw }; };
  const park = (F: Frame, n: number, o: { lx?: number; lz?: number; keep?: number } = {}) => {
    const w = n * 2.9; k.pad(F, o.lx ?? 0, o.lz ?? 0, w, 5.6, 'parking', SURF.asphalt, { lift: 0.06, uv: 2.9 });
    for (let i = 0; i < n; i++) if (r() < (o.keep ?? 0.62)) { const [x, z] = F.p((o.lx ?? 0) - w / 2 + (i + 0.5) * 2.9, (o.lz ?? 0) + rand(r, -0.2, 0.2)); parking.push({ x, z, yaw: F.yaw + (r() < 0.6 ? 0 : Math.PI) }); }
  };
  const refs = {} as { lh: ReturnType<typeof LM.lighthouse>; ferris: ReturnType<typeof LM.ferris>; pier: ReturnType<typeof LM.pier> };
  const turbines: City['turbines'] = [], wrecks: Spot[] = [];
  const blocks = BLOCKS.map((d) => makeBlock(roads, d));
  const B = (i: number) => blocks[i];

  const stops = makeStops(roads, [
    ['a4', 'b4', 0.3, 'Вокзал'], ['b4', 'c4', 0.55, 'Площадь Ветров'], ['c4', 'd4', 0.68, 'Проспект Прибоя'], ['e4', 'e3', 0.55, 'Пирс'], ['e3', 'e2', 0.5, 'Пляж «Волна»'], ['e2', 'd2', 0.5, 'Отель «Бриз»'],
    ['c2', 'b2', 0.7, 'Больница'], ['b2', 'a2', 0.5, 'Матросская слобода'], ['a2', 'a3', 0.6, 'Депо'],
    ['a5', 'a6', 0.45, 'Рынок'], ['b6', 'b5', 0.4, 'ТЦ «Гавань»'], ['d5', 'd6', 0.5, 'Новый берег'],
  ]);

  // ── Памятные места ────────────────────────────────────────────────────────
  const st = LM.station(k);
  P('station', 'Вокзал', 'service', 'train', st.door);
  onStep?.(0.1);

  fillBlocks();
  onStep?.(0.45);
  outskirts();
  onStep?.(0.65);
  streetProps(k, roads, stops);
  for (const s of stops) k.busStop(s.x, s.z, s.yaw);
  onStep?.(0.8);

  // ── Кварталы ──────────────────────────────────────────────────────────────
  function trees(b: Block, n: number, size = 1, u0 = 0.12, u1 = 0.88, v0 = 0.14, v1 = 0.86) { for (let i = 0; i < n; i++) { const [x, z] = uv(b, rand(r, u0, u1), rand(r, v0, v1)); if (k.col.free(x, z, 2) && ground.surf(x, z) === SURF.grass) k.tree(x, z, rand(r, 0.8, 1.15) * size); } }
  function playground(x: number, z: number, yaw: number) {
    const F = new Frame(x, z, yaw), y = k.h(x, z) + 0.05, n = k.ch.near(x, z); k.pad(F, 0, 0, 15, 10, 'gravel', SURF.sand, { lift: 0.05, color: '#f0d9a8' });
    const c = ['#ff5a3c', '#ffc44d', '#25c2b7', '#3f6f9a'];
    n.set({ layer: 'white', kind: KIND.gloss, color: c[0] }); for (const q of [-5.4, -2.6]) { n.beam(F.v(q, y, -1), F.v(q, y + 2.3, 0), 0.09); n.beam(F.v(q, y, 1), F.v(q, y + 2.3, 0), 0.09); } n.beam(F.v(-5.4, y + 2.3, 0), F.v(-2.6, y + 2.3, 0), 0.09);
    n.set({ layer: 'white', kind: KIND.matte, color: c[1] }); for (const q of [-4.6, -3.4]) { n.beam(F.v(q - 0.2, y + 2.3, 0), F.v(q - 0.2, y + 0.55, 0.15), 0.03); n.beam(F.v(q + 0.2, y + 2.3, 0), F.v(q + 0.2, y + 0.55, 0.15), 0.03); k.lbox(n, F, q, y + 0.5, 0.15, 0.55, 0.06, 0.3); }
    n.set({ layer: 'wood', kind: KIND.matte, color: c[2] }); k.lbox(n, F, 2.6, y + 1.5, 0, 1.7, 0.12, 1.7); for (const a of [-0.75, 0.75]) for (const d of [-0.75, 0.75]) n.beam(F.v(2.6 + a, y, d), F.v(2.6 + a, y + 2.9, d), 0.11); n.set({ layer: 'roofMetal', kind: KIND.matte, color: c[0] }); const [cx, cz] = F.p(2.6, 0); n.cyl(cx, y + 2.9, cz, 1.45, 0.05, 1, 4); n.set({ layer: 'white', kind: KIND.gloss, color: c[1] }); n.quad(F.v(5.9, y + 0.2, 0.45), F.v(5.9, y + 0.2, -0.45), F.v(3.4, y + 1.6, -0.45), F.v(3.4, y + 1.6, 0.45));
    n.set({ layer: 'wood', kind: KIND.matte, color: '#d9a066' }); k.lbox(n, F, -1.2, y, 3.2, 3, 0.35, 0.25); k.lbox(n, F, 0.4, y, 1.8, 0.25, 0.35, 3); k.lbox(n, F, -2.8, y, 1.8, 0.25, 0.35, 3);
    k.solid(F, 2.6, 0, 1.9, 1.9, y, y + 3); const [bx, bz] = F.p(0, -4.4); k.bench(bx, bz, yaw);
  }
  function yardLamp(x: number, z: number) { if (k.col.free(x, z, 0.4)) k.lamp(x, z, r() * 6, 'park'); }

  function fillBlocks() {
    const MOS = ['mosaicFish', 'mosaicSun', 'mosaicShip'] as const;
    let mos = 0;
    // Панельные кварталы: дома вдоль улиц, двор внутри
    const panel = (b: Block, floors: number, skip: number[] = []) => {
      const inset = 5.2 + 6.2;
      for (let i = 0; i < 4; i++) {
        if (skip.includes(i)) continue;
        const sd = b.sides[i], long = i % 2 === 0, a0 = long ? 4 : 24, a1 = sd.len - (long ? 4 : 24), L = a1 - a0;
        const n = long ? 2 : 1, gap = 11, bays = Math.floor((L - gap * (n - 1)) / n / 3.2 / 6) * 6 || 6, w = bays * 3.2, total = w * n + gap * (n - 1);
        for (let q = 0; q < n; q++) { const p = at(sd, a0 + (L - total) / 2 + w / 2 + q * (w + gap), inset); panelBlock(k, p.x, p.z, p.yaw, bays, floors, { mosaic: q === (i >> 1) % 2 ? MOS[mos++ % 3] : undefined }); }
      }
      const [px, pz] = uv(b, 0.36, 0.5); playground(px, pz, r() * 0.4 - 0.2);
      const [qx, qz] = uv(b, 0.66, 0.5), F = new Frame(qx, qz, b.sides[2].yaw); k.pad(F, 0, 0, 30, 6.4, 'asphalt', SURF.asphalt, { lift: 0.05 }); park(new Frame(...F.p(0, 6), F.yaw + Math.PI), 9); park(new Frame(...F.p(0, -6), F.yaw), 9);
      for (const [u, v] of [[0.3, 0.32], [0.7, 0.32], [0.3, 0.68], [0.7, 0.68], [0.5, 0.5]]) yardLamp(...uv(b, u, v));
      trees(b, 34, 1, 0.17, 0.83, 0.2, 0.8);
      for (let i = 0; i < 16; i++) { const [x, z] = uv(b, rand(r, 0.16, 0.84), rand(r, 0.2, 0.8)); if (k.col.free(x, z, 0.8) && ground.surf(x, z) === SURF.grass) k.bush(x, z, rand(r, 0.7, 1.3)); }
    };
    // Сталинские кварталы: фасады по красной линии, арки во двор
    const stalin = (b: Block, o: { av?: number; skip?: number[]; signs?: Record<number, string[]> } = {}) => {
      const inset = 1.6 + 7;
      for (let i = 0; i < 4; i++) {
        if (o.skip?.includes(i)) continue; let sg = 0;
        const sd = b.sides[i], long = i % 2 === 0, a0 = long ? 1.2 : 22, a1 = sd.len - (long ? 1.2 : 22), L = a1 - a0, n = L > 70 ? 2 : 1, gap = 9.5, bays = Math.floor((L - gap * (n - 1)) / n / 3.5), w = bays * 3.5, total = w * n + gap * (n - 1);
        for (let q = 0; q < n; q++) {
          const p = at(sd, a0 + (L - total) / 2 + w / 2 + q * (w + gap), inset), main = i === o.av;
          const s4 = o.signs?.[i]?.slice(sg, sg + Math.ceil((bays - 2) / 4)) as any; sg += Math.ceil((bays - 2) / 4);
          stalinka(k, p.x, p.z, p.yaw, bays, main ? 6 : long ? 5 : 4, { shops: true, signs: s4, wide: main, tower: long && ((o.av === 1 && q === n - 1) || (o.av === 3 && q === 0)) ? (i === 0 ? (o.av === 1 ? -1 : 1) : o.av === 1 ? 1 : -1) : undefined });
        }
      }
      const [cx, cz] = uv(b, 0.5, 0.5), F = new Frame(cx, cz, 0); k.pad(F, 0, 0, 34, 7, 'asphalt', SURF.asphalt, { lift: 0.05 }); park(new Frame(...F.p(0, 6.2), Math.PI), 11); const [gx, gz] = uv(b, 0.5, 0.33); playground(gx, gz, 0);
      for (const [u, v] of [[0.28, 0.5], [0.72, 0.5], [0.5, 0.72]]) yardLamp(...uv(b, u, v));
      trees(b, 22, 1, 0.2, 0.8, 0.22, 0.8);
    };
    const priv = (b: Block) => {
      const lotW = 21.5, lotD = 33;
      for (const i of [0, 2]) { const sd = b.sides[i], n = Math.floor((sd.len - 2) / lotW), w = (sd.len - 2) / n; for (let q = 0; q < n; q++) { const p = at(sd, 1 + (q + 0.5) * w, lotD / 2 + 0.4); house(k, p.x, p.z, p.yaw, w, lotD); } }
      for (const i of [1, 3]) { const sd = b.sides[i], L = sd.len - 2 * (lotD + 1.2), n = Math.max(1, Math.floor(L / 19)); if (L < 17) continue; for (let q = 0; q < n; q++) { const p = at(sd, lotD + 1.2 + (q + 0.5) * (L / n), 19); house(k, p.x, p.z, p.yaw, L / n - 0.3, 37); } }
      trees(b, 18, 0.9, 0.33, 0.67, 0.36, 0.64);
    };
    const modern = (b: Block, o: { lobby?: any[] } = {}) => {
      const spots: [number, number, number][] = [[0.2, 0.22, 0], [0.79, 0.2, 0], [0.21, 0.79, 2], [0.8, 0.79, 2]];
      const [cx, cz] = uv(b, 0.5, 0.5), F = new Frame(cx, cz, 0), W = b.sides[0].len * 0.86, D = b.sides[1].len * 0.24; k.pad(F, 0, 0, W, D, 'plaza', SURF.walk, { lift: 0.07 });
      spots.forEach(([u, v, s], i) => { const [x, z] = uv(b, u, v); tower(k, x, z, b.sides[s].yaw, i % 2 ? 6 : 8, 5, randInt(r, 10, 19), { lobby: o.lobby?.[i], mural: i === 1 ? 'muralWhale' : i === 2 ? 'muralLight' : undefined }); });
      for (let i = 0; i < 7; i++) { const [x, z] = F.p(lerp(-W / 2 + 5, W / 2 - 5, i / 6), D * 0.36); if (k.col.free(x, z, 1)) k.palm(x, z, 1, 'tall'); const [a, c] = F.p(lerp(-W / 2 + 8, W / 2 - 8, i / 6), -D * 0.34); if (i % 2) k.bench(a, c, 0); else k.lamp(a, c, 0, 'park'); }
      k.flowers(F, -14, 0, 9, 3); k.flowers(F, 14, 0, 9, 3);
      const [px, pz] = uv(b, 0.5, 0.2); const G = new Frame(px, pz, b.sides[0].yaw); park(G, 8, { keep: 0.8 }); const [qx, qz] = uv(b, 0.5, 0.8); park(new Frame(qx, qz, b.sides[2].yaw), 8, { keep: 0.8 });
      trees(b, 18, 1, 0.05, 0.95, 0.05, 0.95);
    };

    priv(B(0)); priv(B(6)); priv(B(12));
    panel(B(1), 5); panel(B(13), 5);
    // Больница занимает северную сторону девятиэтажного квартала
    panel(B(7), 9, [3]);
    { const s = B(7).sides[3], p = at(s, s.len / 2, 15), F = new Frame(p.x, p.z, p.yaw), h = LM.civic(k, F, 52, 5, 'БОЛЬНИЦА', '#eef4f1', '#2aa39c', '#23d6a8'); k.pad(F, 0, 11.5, 60, 7, 'asphalt', SURF.asphalt, { lift: 0.06 }); P('hospital', 'Больница', 'gov', 'cross', h.door, p.yaw); }
    panel(B(4), 9, [2]);
    { const s = B(4).sides[2], p = at(s, s.len / 2, 16), F = new Frame(p.x, p.z, p.yaw), h = LM.civic(k, F, 58, 3, 'ШКОЛА №7', '#f6e7c4', '#d98c2b'); k.pad(new Frame(...F.p(0, -24), F.yaw), 0, 0, 26, 15, 'court', SURF.asphalt, { lift: 0.06, fit: true }); P('school', 'Автошкола', 'gov', 'book', h.door, p.yaw); }

    stalin(B(2), { av: 1, signs: { 0: ['КОФЕ', 'ПЕКАРНЯ', 'ЦВЕТЫ', 'АПТЕКА', 'ПРОДУКТЫ', 'ШАУРМА'], 1: ['ПРОДУКТЫ', 'КУРЬЕРЫ «СТРИЖ»', 'АПТЕКА', 'КОФЕ'], 2: ['ОДЕЖДА', 'РЕСТОРАН «ШТОРМ»', 'ПРОДУКТЫ', 'ЦВЕТЫ', 'КОФЕ'], 3: ['АПТЕКА', 'КОФЕ', 'ОДЕЖДА'] } });
    stalin(B(3), { av: 3, signs: { 0: ['КОФЕ', 'АПТЕКА', 'ПРОДУКТЫ', 'ОДЕЖДА', 'РЕСТОРАН «ШТОРМ»', 'ЦВЕТЫ'], 1: ['ПРОДУКТЫ', 'КОФЕ', 'ШАУРМА'], 2: ['АПТЕКА', 'ЦВЕТЫ', 'КОФЕ', 'ПРОДУКТЫ', 'ПЕКАРНЯ'], 3: ['БАНК «ЯКОРЬ»', 'КОФЕ', 'ЦЕНТР ЗАНЯТОСТИ', 'МОИ ДОКУМЕНТЫ'] } });
    stalin(B(14), { av: 1, signs: { 1: ['КОФЕ', 'ОДЕЖДА', 'ПРОДУКТЫ', 'АПТЕКА'] } });
    stalin(B(15), { av: 3, skip: [0] });
    { const s = B(15).sides[0], p = at(s, s.len / 2, 12), F = new Frame(p.x, p.z, p.yaw), h = LM.civic(k, F, 54, 4, 'ПОЛИЦИЯ', '#dfe6ee', '#1f4f8f'); k.pad(F, 0, 10.2, 64, 5, 'asphalt', SURF.asphalt, { lift: 0.06 }); P('police', 'Полиция', 'gov', 'badge', h.door, p.yaw); }
    stalin(B(20), { av: 1, skip: [2] }); stalin(B(21), { av: 3, signs: { 2: ['ПЕКАРНЯ', 'КОФЕ', 'ЦВЕТЫ', 'РЕСТОРАН «ШТОРМ»'] } });
    modern(B(16), { lobby: [undefined, 'СПОРТЗАЛ', 'БАНК «ЯКОРЬ»', undefined] }); modern(B(19), { lobby: [undefined, undefined, 'РЕСТОРАН «ШТОРМ»', 'КОФЕ'] }); modern(B(22), { lobby: ['КОФЕ', undefined, undefined, 'РЕСТОРАН «ШТОРМ»'] });

    parkBlock(B(8)); plaza(B(9)); mallBlock(B(10)); resort(B(18)); cinemaSide(B(20));
    industryA(B(5)); industryB(B(11)); garages(B(17)); portStores(B(23));
    for (const [id, nm, kind, icon, b, sign] of [['bakery', 'Пекарня тёти Зины', 'story', 'bread', 2, 'ПЕКАРНЯ'], ['courier', 'Курьеры «Стриж»', 'job', 'box', 2, 'КУРЬЕРЫ «СТРИЖ»'], ['bank', 'Банк «Якорь»', 'service', 'bank', 3, 'БАНК «ЯКОРЬ»'], ['work', 'Центр занятости', 'gov', 'case', 3, 'ЦЕНТР ЗАНЯТОСТИ'], ['mfc', 'Мои документы', 'gov', 'doc', 3, 'МОИ ДОКУМЕНТЫ'], ['clothes', 'Одежда', 'shop', 'shirt', 14, 'ОДЕЖДА']] as const) atSign(id, nm, kind, icon, b, sign);
    { const q = B(16), [x, z] = uv(q, 0.8, 0), s = q.sides[0]; P('gym', 'Спортзал', 'service', 'gym', [x + s.nx * 1.6, z + s.nz * 1.6], s.yaw); }
  }

  function parkBlock(b: Block) {
    const [cx, cz] = uv(b, 0.52, 0.5), W = b.sides[0].len, D = b.sides[1].len, F = new Frame(cx, cz, 0);
    k.pad(F, 0, 0, 26, 26, 'plaza', SURF.walk, { lift: 0.06 }); const f = LM.fountain(k, cx, cz, 6.4); fountains.push([f[0], f[1], f[2], 6.4]);
    for (const [ax, az, w, d] of [[-W / 4 - 5, 0, W / 2 - 14, 4], [W / 4 + 4, 0, W / 2 - 16, 5], [0, -D / 4 - 5, 4, D / 2 - 14], [0, D / 4 + 5, 4, D / 2 - 14]]) k.pad(F, ax, az, w, d, 'sidewalk', SURF.walk, { lift: 0.05, uv: 3.4 });
    for (const [u, v, a] of [[0.22, 0.24, 0.7], [0.8, 0.24, -0.7], [0.22, 0.77, -0.7], [0.8, 0.77, 0.7]]) { const [x, z] = uv(b, u, v); k.pad(new Frame(x, z, a), 0, 0, 3, 44, 'gravel', SURF.dirt, { lift: 0.05, color: '#e6d3ac' }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = cx + Math.cos(a) * 11, z = cz + Math.sin(a) * 11; if (i % 3) k.bench(x, z, Math.atan2(-Math.cos(a), -Math.sin(a))); else k.lamp(x, z, 0, 'park'); }
    for (const s of [-1, 1]) for (const q of [18, 32, 46]) { for (const e of [-3.4, 3.4]) { const [x, z] = F.p(s * q, e); if (q % 4) k.lamp(x, z, 0, 'park'); else k.bench(x, z, e > 0 ? Math.PI : 0); } }
    for (const s of [-1, 1]) for (const q of [-1, 1]) k.flowers(F, s * 17, q * 9, 5, 5);
    // эстрада-ракушка
    const [sx, sz] = uv(b, 0.24, 0.5), S = new Frame(sx, sz, Math.PI / 2), y = k.h(sx, sz), n = k.ch.base(sx, sz); k.pad(S, 0, 0, 14, 9, 'wood', SURF.wood, { y: y + 0.8, uv: 3 }); n.set({ layer: 'wood', kind: KIND.matte, color: '#b98455' }); k.lbox(n, S, 0, y - 0.4, 0, 14, 1.19, 9, { top: false, s0: 0.6 });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const pt = (a: number, q: number): [number, number, number] => { const t = (a / 10) * Math.PI, g = (q / 4) * 1.25, R = 7; return S.v(-Math.cos(t) * R * Math.cos(g * 0.35), y + 0.8 + Math.sin(t) * R * Math.cos(g * 0.8) * 0.95, -4.2 + 5.5 * (1 - q / 4)); }; n.set({ layer: 'plaster', kind: KIND.matte, color: i % 2 ? '#fbf3e0' : '#ff8a66' }); const A = pt(i, j), B2 = pt(i + 1, j), C = pt(i + 1, j + 1), E = pt(i, j + 1); n.quad(A, B2, C, E, 0, 0, 1, 1, 0.85); n.quad(B2, A, E, C, 0, 0, 1, 1, 1); }
    k.solid(S, 0, -4.6, 14, 0.6, y, y + 7); P('stage', 'Эстрада «Ракушка»', 'fun', 'music', S.p(0, 8), S.yaw);
    trees(b, 95, 1.05, 0.02, 0.98, 0.03, 0.97);
    for (let i = 0; i < 40; i++) { const [x, z] = uv(b, rand(r, 0.03, 0.97), rand(r, 0.03, 0.97)); if (k.col.free(x, z, 0.8) && ground.surf(x, z) === SURF.grass) k.bush(x, z, rand(r, 0.7, 1.4)); }
    P('park', 'Парк Моряков', 'fun', 'tree', [cx, cz + 9]);
  }
  function plaza(b: Block) {
    const W = b.sides[0].len, D = b.sides[1].len, [cx, cz] = uv(b, 0.36, 0.5), F = new Frame(cx, cz, 0); k.pad(F, 0, 0, W * 0.7, D - 4, 'plaza', SURF.walk, { lift: 0.06 });
    const [hx, hz] = uv(b, 0.84, 0.5), h = LM.cityHall(k, new Frame(hx, hz, -Math.PI / 2)); P('hall', 'Мэрия', 'gov', 'star', h.door, -Math.PI / 2);
    LM.anchor(k, cx - 4, cz, Math.PI / 2);
    for (const s of [-1, 1]) { const x = cx - 2, z = cz + s * D * 0.29; const f = LM.fountain(k, x, z, 5); fountains.push([f[0], f[1], f[2], 5]); for (const q of [-1, 1]) { k.flowers(new Frame(x + q * 13, z, 0), 0, 0, 7, 3); k.bench(x + q * 9, z + 6.5, Math.PI); k.bench(x + q * 9, z - 6.5, 0); } }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const [x, z] = F.p(-W * 0.3 + i * W * 0.115, s * (D / 2 - 5)); if (i % 2) k.lamp(x, z, 0, 'park'); else k.cypress(x, z, 0.8); }
    for (let i = 0; i < 9; i++) { const [x, z] = uv(b, 0.012, (i + 0.5) / 9); k.bollard(x, z); }
    P('square', 'Площадь Ветров', 'fun', 'star', [cx - 14, cz], Math.PI / 2);
    trees(b, 26, 1, 0.72, 0.98, 0.03, 0.97);
  }
  function mallBlock(b: Block) {
    const s = b.sides[3], p = at(s, s.len / 2, 27), F = new Frame(p.x + 58, p.z, -Math.PI / 2), m = LM.mall(k, F); P('mall', 'ТЦ «Гавань»', 'shop', 'bag', m.door, F.yaw);
    const L = new Frame(p.x + 7, p.z, -Math.PI / 2); k.pad(L, 0, 0, b.sides[1].len - 8, 44, 'asphalt', SURF.asphalt, { lift: 0.05 });
    for (const q of [-15, -1.5, 12]) for (const h of [-22, 22]) { const [x, z] = L.p(h, q); park(new Frame(x, z, L.yaw + (q > 0 ? Math.PI : 0)), 12, { keep: 0.5 }); }
    for (const q of [-8, 6]) for (const h of [-36, 0, 36]) { const [x, z] = L.p(h, q); k.lamp(x, z, L.yaw, 'avenue'); }
    trees(b, 24, 1, 0.02, 0.98, 0.02, 0.98); P('mallpark', 'Парковка «Гавань»', 'fun', 'flag', L.p(0, 5), L.yaw);
  }
  function resort(b: Block) {
    const s = b.sides[2], p = at(s, s.len * 0.42, 27), F = new Frame(p.x, p.z, p.yaw), h = LM.hotel(k, F); P('hotel', 'Отель «Бриз»', 'home', 'bed', h.door, p.yaw);
    k.pad(F, 0, 18, 60, 12, 'plaza', SURF.walk, { lift: 0.06 });
    // бассейн
    const [px, pz] = F.p(6, -34), G = new Frame(px, pz, F.yaw), y = k.h(px, pz), n = k.ch.base(px, pz); k.pad(G, 0, 0, 40, 22, 'plaza', SURF.walk, { y: y + 0.25 }); n.set({ layer: 'white', kind: KIND.gloss, color: '#38b6c4' }); n.quad(G.v(-13, y + 0.3, 6), G.v(13, y + 0.3, 6), G.v(13, y + 0.3, -6), G.v(-13, y + 0.3, -6)); n.set({ layer: 'plaster', kind: KIND.matte, color: '#ffffff' }); for (const q of [-6.2, 6.2]) k.lbox(n, G, 0, y + 0.2, q, 27, 0.25, 0.5); for (const q of [-13.2, 13.2]) k.lbox(n, G, q, y + 0.2, 0, 0.5, 0.25, 12); k.solid(G, 0, 0, 26.6, 12.6, y - 1, y + 1.1, 'pool');
    for (const q of [-15, -9, -3, 3, 9, 15]) { const [x, z] = G.p(q, 9); LM.beach(k, x, z, ['#ff6a45', '#fff4e2']); }
    for (let i = 0; i < 16; i++) { const [x, z] = uv(b, rand(r, 0.05, 0.95), rand(r, 0.05, 0.95)); if (k.col.free(x, z, 1.6) && ground.surf(x, z) === SURF.grass) k.palm(x, z, rand(r, 0.85, 1.15), i % 2 ? 'tall' : 'date'); }
    const q = b.sides[0]; for (let i = 0; i < 4; i++) { const t = at(q, 18 + i * 28, 12); if (k.col.free(t.x, t.z, 9)) house(k, t.x, t.z, t.yaw, 23, 22, true); }
    trees(b, 26, 0.95, 0.03, 0.97, 0.05, 0.95); park(new Frame(...F.p(-44, 6), F.yaw + Math.PI / 2), 8, { keep: 0.8 });
  }
  function cinemaSide(b: Block) {
    const s = b.sides[2], p = at(s, s.len * 0.62, 14), F = new Frame(p.x, p.z, p.yaw), w = 46, d = 24, { lo, hi } = k.span(F, w, d), y = hi + 0.2, n = k.ch.base(p.x, p.z), H = 11;
    n.set({ layer: 'plaster', kind: KIND.matte, color: '#f2e6cf' }); k.lbox(n, F, 0, lo - 0.6, 0, w, y - lo + H + 0.6, d, { uv: 4, s0: 0.8, s1: 1 });
    n.set({ layer: 'curtain', kind: KIND.facade, color: '#ffffff', seed: 12 }); k.lwall(n, F, -w / 2 + 3, d / 2 + 0.06, w / 2 - 3, d / 2 + 0.06, y, y + 6.6, 12, 2, 0.9, 1);
    for (let i = 0; i <= 10; i++) { n.set({ layer: 'plaster', kind: KIND.matte, color: '#fffaf0' }); k.lbox(n, F, -w / 2 + 3 + (i * (w - 6)) / 10, y, d / 2 + 0.6, 0.5, H + 1.2, 1.1); }
    n.set({ layer: 'white', kind: KIND.matte, color: '#5a2a78' }); k.lbox(n, F, 0, y + H, 0, w + 1.6, 1.6, d + 2.4, { bottom: true }); n.set({ layer: 'white', kind: KIND.neon, color: '#ff6ad0', seed: 2 }); k.lbox(n, F, 0, y + 6.8, d / 2 + 3.62, w - 6, 0.14, 0.08); k.lbox(n, F, 0, y + H + 0.2, d / 2 + 1.24, w + 1.4, 0.16, 0.08); n.set({ layer: 'white', kind: KIND.neon, color: '#40e0ff', seed: 7 }); k.lbox(n, F, 0, y + H + 1.2, d / 2 + 1.24, w + 1.4, 0.16, 0.08);
    n.set({ layer: 'white', kind: KIND.matte, color: '#f7f0ff' }); k.lbox(n, F, 0, y + 6.6, d / 2 + 1.8, w - 5, 0.5, 3.6, { bottom: true }); k.sign(n, F, 0, y + H + 1.9, d / 2 - 1, 19, SIGN['КИНОТЕАТР «МАЯК»']);
    // торцы: мозаики в рамах, как на южных кинотеатрах
    for (const q of [1, -1]) for (let i = 0; i < 3; i++) { const u = (i - 1) * 7.5, h = 3.35, x = q * (w / 2 + 0.2); n.set({ layer: 'plaster', kind: KIND.matte, color: '#fffaf0' }); k.lbox(n, F, q * (w / 2 + 0.06), y + 1.75, u, 0.24, h * 2 + 0.6, h * 2 + 0.6); n.set({ layer: (['mosaicSun', 'mosaicShip', 'mosaicFish'] as const)[i], kind: KIND.matte, color: '#ffffff' }); k.lwall(n, F, x, q * h + u, x, -q * h + u, y + 2.05, y + 2.05 + h * 2); }
    k.solid(F, 0, 0, w, d + 1.4, lo - 2, y + H); k.footprint(F, w, d); P('cinema', 'Кинотеатр «Маяк»', 'fun', 'film', F.p(0, d / 2 + 5), p.yaw);
    const e = at(s, s.len * 0.2, 9.5); stalinka(k, e.x, e.z, e.yaw, Math.floor((s.len * 0.62 - 25 - 4) / 3.5), 4, { signs: ['РЕСТОРАН «ШТОРМ»', 'КОФЕ'] }); P('restaurant', 'Ресторан «Шторм»', 'business', 'fork', [e.x, e.z + 10.6], 0);
  }

  function industryA(b: Block) {
    const w = b.sides[3], p = at(w, w.len * 0.36, 27), F = new Frame(p.x, p.z, p.yaw), D = LM.dealer(k, F); P('dealer', 'Автосалон «Катран»', 'shop', 'car', D.door, p.yaw); P('delivery', 'Выдача авто', 'service', 'car', D.delivery, p.yaw + Math.PI / 2); D.stands.forEach((s, i) => { poi['stand' + i] = { id: 'stand' + i, name: '', kind: 'shop', icon: '', x: s[0], z: s[1], y: ground.height(...s), yaw: p.yaw + 0.5 }; });
    const q = at(b.sides[2], b.sides[2].len * 0.68, 22); warehouse(k, q.x, q.z, q.yaw, 44, 24, '#b9c7c6', { h: 8, sign: 'КУРЬЕРЫ «СТРИЖ»' }); k.pad(new Frame(q.x, q.z, q.yaw), 0, 16, 46, 9, 'concrete', SURF.concrete);
    const e = at(b.sides[0], b.sides[0].len * 0.66, 16); warehouse(k, e.x, e.z, e.yaw, 36, 18, '#d8b48a', { h: 6.5 }); k.pad(new Frame(e.x, e.z, e.yaw), 0, 12.5, 40, 6.6, 'asphalt', SURF.asphalt);
    const c = at(b.sides[1], b.sides[1].len * 0.5, 12.2), C = LM.chopShop(k, new Frame(c.x, c.z, c.yaw), 37, 22); P('chop', 'Разборка', 'crime', 'wrench', C.drop, c.yaw + Math.PI); P('chopBoss', '', 'crime', '', C.boss, c.yaw); wrecks.push(...C.wreck.map((w, i) => ({ x: w[0], z: w[1], yaw: c.yaw + (i ? 1.9 : 1.3) })));
    trees(b, 16, 1, 0.03, 0.97, 0.05, 0.95);
  }
  function industryB(b: Block) {
    // таксопарк с запада, автобусный парк с юга
    const w = at(b.sides[3], b.sides[3].len * 0.42, 30), F = new Frame(w.x, w.z, w.yaw); warehouse(k, w.x, w.z, w.yaw, 34, 16, '#f0c53a', { h: 6, sign: 'ТАКСОПАРК', doors: 3 }); k.pad(F, 0, 18.5, 46, 21, 'asphalt', SURF.asphalt, { lift: 0.06 }); P('taxi', 'Таксопарк', 'job', 'taxi', F.p(-10, 12), w.yaw); P('taxiSpawn', 'Выезд такси', 'job', '', F.p(6, 15), w.yaw); for (const q of [-18, -12, 18]) { const [x, z] = F.p(q, 14); parking.push({ x, z, yaw: w.yaw }); }
    const s = at(b.sides[2], b.sides[2].len * 0.62, 32), G = new Frame(s.x, s.z, s.yaw); warehouse(k, s.x, s.z, s.yaw, 52, 18, '#9fc4c0', { h: 7.4, doors: 5 }); k.pad(G, 0, 20, 66, 22, 'asphalt', SURF.asphalt, { lift: 0.06 }); P('bus', 'Автобусный парк', 'job', 'bus', G.p(-20, 13), s.yaw); P('busSpawn', 'Выезд автобусов', 'job', '', G.p(4, 18), s.yaw);
    { const p = at(b.sides[0], b.sides[0].len * 0.67, 17.6), F = new Frame(p.x, p.z, p.yaw), S = LM.fireStation(k, F); P('fire', 'Пожарная часть', 'job', 'flame', S.door, p.yaw); P('fireSpawn', '', 'job', '', S.spawn, p.yaw); P('fireBoss', '', 'job', '', S.boss, p.yaw); }
    const c = uv(b, 0.86, 0.45); chimney(c[0], c[1]); trees(b, 18, 1, 0.03, 0.97, 0.03, 0.97);
  }
  function chimney(x: number, z: number) { const y = k.h(x, z) - 0.5, n = k.ch.base(x, z); for (let i = 0; i < 7; i++) { n.set({ layer: i > 4 ? 'plaster' : 'brick', kind: KIND.matte, color: i === 5 ? '#ff5a3c' : i === 6 ? '#fbf6ea' : '#d8a88e' }); n.cyl(x, y + i * 6, z, 2.4 - i * 0.16, 2.24 - i * 0.16, 6, 10, { cap: false, uv: [5, 2], s0: i ? 1 : 0.7, s1: 1 }); } k.col.post(x, z, 2.5, y + 40); k.ch.at(x, z).spr.sprite(x, y + 42.4, z, 3, [1, 0.12, 0.08]); }
  function garages(b: Block) {
    const F0 = b.sides[2].yaw; let g17: ReturnType<typeof garageRow> | null = null;
    const rows = [[0.3, 0.13, Math.PI, 11, -1], [0.3, 0.36, 0, 11, -1], [0.3, 0.6, Math.PI, 11, 7], [0.3, 0.84, 0, 11, -1]] as const;
    rows.forEach(([u, v, a, n, sp]) => { const [x, z] = uv(b, u, v), g = garageRow(k, x, z, F0 + a, n, sp); if (sp >= 0) g17 = g; });
    for (const v of [0.245, 0.72]) { const [x, z] = uv(b, 0.3, v); k.pad(new Frame(x, z, F0), 0, 0, 46, 14, 'gravel', SURF.dirt, { lift: 0.05 }); }
    { const [x, z] = uv(b, 0.3, 0.48); k.pad(new Frame(x, z, F0), 0, 0, 46, 10, 'gravel', SURF.dirt, { lift: 0.05 }); const [mx, mz] = uv(b, 0.56, 0.48); k.pad(new Frame(mx, mz, F0), 0, 0, 7, b.sides[1].len - 3, 'asphalt', SURF.asphalt, { lift: 0.06 }); }
    const q = g17! as ReturnType<typeof garageRow>; P('garage', 'Гараж №17', 'story', 'garage', q.slot(7, 3.2), q.F.yaw); P('garageCar', '', 'story', '', q.slot(7, 6.4), q.F.yaw);
    const e = at(b.sides[1], b.sides[1].len * 0.46, 18), F = new Frame(e.x, e.z, e.yaw), t = LM.tuning(k, F); P('tuning', 'СТО «Винт»', 'shop', 'wrench', t.door, e.yaw); P('mechCar', '', 'job', '', t.car, e.yaw); P('mechShelf', '', 'job', '', t.shelf, e.yaw + Math.PI); P('mechBoss', '', 'job', '', t.boss, e.yaw);
    { const [x, z] = uv(b, 0.3, 0.13), G = new Frame(x, z, F0 + Math.PI), D = LM.den(k, new Frame(...G.p(3, -5.2), F0)); P('shmel', 'Шмель', 'crime', 'mask', D.spot, F0 + Math.PI); P('shmelNpc', '', 'crime', '', D.npc, F0); }
    const s = at(b.sides[3], b.sides[3].len * 0.12, 8); k.billboard(s.x, s.z, s.yaw + 0.3, 2);
    trees(b, 14, 0.95, 0.03, 0.97, 0.03, 0.97);
  }
  function portStores(b: Block) {
    for (const [u, v, w, c, s] of [[0.3, 0.24, 46, '#c9b08a', 0], [0.76, 0.24, 40, '#9fb7bf', 0], [0.3, 0.74, 46, '#d9917a', 2], [0.74, 0.74, 42, '#a9c0ae', 2]] as const) { const [x, z] = uv(b, u, v), yaw = b.sides[s].yaw; warehouse(k, x, z, yaw, w, 22, c, { h: 7.5, sign: u < 0.5 && s === 2 ? 'СВЕЖАЯ РЫБА' : undefined }); k.pad(new Frame(x, z, yaw), 0, 14.5, w, 7, 'concrete', SURF.concrete); }
    const [cx, cz] = uv(b, 0.5, 0.5); k.pad(new Frame(cx, cz, 0), 0, 0, b.sides[0].len - 12, 11, 'asphalt', SURF.asphalt); trees(b, 10, 0.9, 0.02, 0.98, 0.02, 0.98);
  }

  // ── Окраины ───────────────────────────────────────────────────────────────
  function outskirts() {
    const stairs = [-410, -330, -236, -96, -40, 60, 120];
    seawall(k, stairs);
    LM.port(k); P('port', 'Порт', 'job', 'crane', [474, 236], Math.PI / 2); P('truck', 'Терминал грузовиков', 'job', 'truck', [548, 212], 0); P('truckSpawn', '', 'job', '', [560, 208], Math.PI / 2);
    refs.lh = LM.lighthouse(k); P('lighthouse', 'Маяк', 'story', 'light', refs.lh.door, 0.5);
    refs.ferris = LM.ferris(k); P('ferris', 'Колесо обозрения', 'fun', 'wheel', [WHEEL.x, WHEEL.z - 9], Math.PI);
    refs.pier = LM.pier(k); P('pier', 'Пирс', 'job', 'fish', [PIER.x, PIER.z1 + 6], 0);
    // марина
    for (const x of JETTIES) {
      const z0 = embZ(x) + WALL_OFF, F = new Frame(x, z0 + 30, 0), y = 1.1; k.pad(F, 0, 0, 3.2, 58, 'wood', SURF.wood, { y, uv: 3 }); const n = k.ch.base(x, z0 + 30); n.set({ layer: 'wood', kind: KIND.matte, color: '#b98455' }); k.lbox(n, F, 0, 0.5, 0, 3.2, 0.58, 58, { top: false, s0: 0.6 });
      n.set({ layer: 'white', kind: KIND.matte, color: '#8d7358' }); for (let q = -26; q <= 26; q += 13) for (const s of [-1, 1]) n.cyl(x + s * 1.7, -3, z0 + 30 + q, 0.16, 0.16, 5.2, 6);
      for (let q = 0; q < 5; q++) for (const s of [-1, 1]) if (r() < 0.86) LM.boat(k, x + s * (6.8 + rand(r, 0, 0.6)), z0 + 9 + q * 10.6, (s * Math.PI) / 2, rand(r, 7.5, 12), pick(r, ['#fbfaf4', '#f4f1e8', '#1f8f8a', '#ff7a55', '#274b5c']), r() < 0.5);
      const w = 3.6, R = 8; k.g.quad([x - w / 2, 4.19, z0], [x - w / 2, y, z0 + R], [x + w / 2, y, z0 + R], [x + w / 2, 4.19, z0], SURF.wood); n.set({ layer: 'wood', kind: KIND.matte, color: '#c98d5a' }); n.quad([x - w / 2, y, z0 + R], [x + w / 2, y, z0 + R], [x + w / 2, 4.19, z0], [x - w / 2, 4.19, z0], 0, 0, 1, 2.4); for (const s of [-1, 1]) { n.set({ layer: 'wood', kind: KIND.matte, color: '#b07a48' }); n.beam([x + s * w / 2, 4.1, z0], [x + s * w / 2, y - 0.05, z0 + R], 0.24, 0.2); n.set({ layer: 'white', kind: KIND.matte, color: '#f4f1e8' }); n.beam([x + s * w / 2, 5.15, z0], [x + s * w / 2, y + 1, z0 + R], 0.08); for (let q = 0; q <= 4; q++) { const t = q / 4, yy = 4.19 + (y - 4.19) * t; n.beam([x + s * w / 2, yy - 0.1, z0 + R * t], [x + s * w / 2, yy + 0.98, z0 + R * t], 0.08); } k.col.box(x + s * (w / 2 + 0.05), z0 + R / 2, 0.16, R, 0, y - 1, 5.2, 'rail'); } for (const q of [12, 34, 52]) k.lamp(x + 1.3, z0 + q, 0, 'park');
    }
    P('marina', 'Марина', 'business', 'boat', [240, embZ(240) + WALL_OFF - 4], 0);
    // пляж
    const cs: [string, string][] = [['#ff6a45', '#fff4e2'], ['#25a79c', '#f2fff9'], ['#ffc44d', '#fffaf0'], ['#3f7fae', '#f0f7ff']];
    for (let x = PROM_X[0] + 14; x < 148; x += rand(r, 7, 13)) for (let q = 0; q < 3; q++) { if (r() < 0.45) continue; const z = embZ(x) + 27 + q * 13 + rand(r, -2, 2); if (Math.abs(x - PIER.x) < 9 || Math.abs(x - WHEEL.x) < 20) continue; if (stairs.some((s) => Math.abs(s - x) < 5) && q === 0) continue; if (k.h(x, z) > 0.7) LM.beach(k, x, z, pick(r, cs)); }
    for (const x of [-372, -180, 90]) { const z = embZ(x) + 62, y = k.h(x, z), n = k.ch.base(x, z), F = new Frame(x, z, 0); n.set({ layer: 'wood', kind: KIND.matte, color: '#e6b07a' }); for (const a of [-1.3, 1.3]) for (const c of [-1.3, 1.3]) n.beam([x + a, y - 0.3, z + c], [x + a * 0.8, y + 3, z + c * 0.8], 0.16); k.lbox(n, F, 0, y + 2.9, 0, 3, 0.16, 3); n.set({ layer: 'white', kind: KIND.matte, color: '#ff5a3c' }); k.lbox(n, F, 0, y + 3.05, -0.4, 2.1, 1.9, 1.7); n.set({ layer: 'roofMetal', kind: KIND.matte, color: '#fbf6ea' }); n.cyl(x, y + 4.95, z - 0.4, 1.9, 0.1, 0.9, 4); k.col.box(x, z, 2.8, 2.8, 0, y - 1, y + 5); }
    { const x = -270, z = embZ(-270) + 52, F = new Frame(x, z, 0.1), y = k.h(x, z), n = k.ch.near(x, z); n.set({ layer: 'white', kind: KIND.matte, color: '#f4f1e8' }); for (const s of [-4.6, 4.6]) { n.beam(F.v(s, y, 0), F.v(s, y + 2.5, 0), 0.1); k.col.post(...F.p(s, 0), 0.15, y + 2.4); } n.set({ layer: 'fencePicket', kind: KIND.matte, color: '#dfe8e6' }); n.quad(F.v(-4.6, y + 1.5, 0), F.v(4.6, y + 1.5, 0), F.v(4.6, y + 2.4, 0), F.v(-4.6, y + 2.4, 0), 0, 0, 8, 1); n.quad(F.v(4.6, y + 1.5, 0), F.v(-4.6, y + 1.5, 0), F.v(-4.6, y + 2.4, 0), F.v(4.6, y + 2.4, 0), 0, 0, 8, 1); }
    // полоса между Вокзальной и путями: рынок, склады, зелень
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const nm = pick(r, ['ПРОДУКТЫ', 'ЦВЕТЫ', 'СВЕЖАЯ РЫБА', 'ШАУРМА', 'ОДЕЖДА', 'КОФЕ'] as const), [c1, c2] = pick(r, [['#ff7a45', '#fff3d6'], ['#25a79c', '#f2fff9'], ['#e0a53c', '#5a3218'], ['#7b2d5b', '#ffd6ea'], ['#3f7fae', '#ffffff']]); const x = 158 + i * 9.6, z = j ? -181 : -195; kiosk(k, x, z, j ? 0 : 0, nm, c1, c2); }
    k.pad(new Frame(196, -187, 0), 0, 0, 90, 26, 'plaza', SURF.walk, { lift: 0.04 }); P('market', 'Рынок', 'shop', 'bag', [196, -176], 0);
    { const g = LM.gasStation(k, new Frame(372, -190, 0)); P('gas1', 'АЗС «Штиль»', 'gas', 'fuel', g.pump, 0); parkRow([-372, -196], 9); }
    for (const [x, z, w, c] of [[-232, -196, 44, '#c9b08a'], [-178, -196, 38, '#a9c0ae'], [-104, -198, 34, '#d9b48f']] as const) { warehouse(k, x, z, 0, w, 20, c, { h: 6.5 }); k.pad(new Frame(x, z, 0), 0, 14.4, w + 2, 9, 'asphalt', SURF.asphalt); }
    { const g = garageRow(k, -350, -192, 0, 13); k.pad(g.F, 0, 8, 50, 10, 'gravel', SURF.dirt); }
    // запад: заправка у Дачной и лесополоса
    { const F = new Frame(-492, 150, Math.PI / 2), g = LM.gasStation(k, F); P('gas2', 'АЗС «Штиль»', 'gas', 'fuel', g.pump, F.yaw); k.pad(F, 0, 16, 34, 10, 'asphalt', SURF.asphalt); }
    for (const z of [-60, -8, 48, 100]) { const x = -480 + rand(r, -3, 3); house(k, x - 6, z, Math.PI / 2, 24, 30); }
    // восток: нефтебаза и склады
    for (const [x, z, R, H] of [[520, -130, 11, 11], [548, -122, 11, 11], [524, -100, 9, 9], [552, -94, 9, 9], [576, -108, 9, 10]] as const) { const y = k.h(x, z) - 1, n = k.ch.base(x, z); n.set({ layer: 'corrugated', kind: KIND.gloss, color: '#eef1ec' }); n.cyl(x, y, z, R, R, H, 20, { cap: false, uv: [16, 2], s0: 0.75, s1: 1 }); n.set({ layer: 'white', kind: KIND.gloss, color: '#1f8f8a' }); n.cyl(x, y + H * 0.62, z, R + 0.06, R + 0.06, 1.1, 20, { cap: false }); n.set({ layer: 'roofMetal', kind: KIND.gloss, color: '#dfe5e2' }); n.cyl(x, y + H, z, R + 0.2, 0.6, 1.6, 20, { uv: [12, 1] }); k.col.post(x, z, R + 0.2, y + H); k.foot.push({ poly: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [x + Math.cos(i * 0.785) * R, z + Math.sin(i * 0.785) * R] as [number, number]), kind: 'b' }); }
    for (const [x, z, yaw, w, d, c] of [[486, -100, -Math.PI / 2, 40, 20, '#a9b7bb'], [486, -10, -Math.PI / 2, 46, 22, '#d9b48f'], [486, 46, -Math.PI / 2, 36, 20, '#9fc4c0'], [488, 116, -Math.PI / 2, 44, 22, '#c9a690'], [540, 20, 0, 50, 24, '#b9c7c6'], [546, 100, 0, 44, 22, '#d8c7a4']] as const) { const f = new Frame(x, z, yaw); if (col.free(x, z, 9)) { warehouse(k, x, z, yaw, w, d, c, { h: rand(r, 6.5, 9) }); k.pad(f, 0, d / 2 + 5, w, 8, 'concrete', SURF.concrete); } }
    k.fence(462, -138, 462, -70, 2.2, 'wave'); k.fence(464, 74, 464, 90, 2.2, 'wave'); k.fence(464, 140, 464, 176, 2.2, 'wave');
    k.sign(k.ch.base(478, 214), new Frame(478, 214, -Math.PI / 2 + 0.2), 0, k.h(478, 214) + 3.2, 0, 9, SIGN['ПОРТ ПРИБОЙСК']); { const y = k.h(478, 214), n = k.ch.base(478, 214), f = new Frame(478, 214, -Math.PI / 2 + 0.2); n.set({ layer: 'white', kind: KIND.matte, color: '#4a555a' }); for (const s of [-3.6, 3.6]) n.beam(f.v(s, y - 0.3, -0.2), f.v(s, y + 3.4, -0.2), 0.26); k.solid(f, 0, -0.2, 8, 0.4, y, y + 5); }
    // порталы тоннелей на краях объездной
    for (const [id, to] of [['h0', 'h1'], ['h6', 'h5']]) { const n = roads.byId.get(id)!, e = n.e[0], a = e.a === n, p = edgeAt(e, a ? 13 : e.len - 13), g = a ? 1 : -1; void to; LM.tunnel(k, new Frame(p.x, p.z, Math.atan2(p.dx * g, p.dz * g)), p.y); }
    // адреса жилья и бизнесов — на тротуаре у домов
    const door = (id: string, name: string, kind: PoiKind, icon: string, bi: number, side: number, t: number) => { const sd = blocks[bi].sides[side]; let p = at(sd, sd.len * t, -1.2); for (let q = 1; q < 24 && !col.free(p.x, p.z, 0.8); q++) p = at(sd, sd.len * t + (q % 2 ? -1 : 1) * q * 0.8, -1.2); P(id, name, kind, icon, [p.x, p.z], sd.yaw); };
    door('homeRoom', 'Гостинка', 'home', 'home', 1, 2, 0.36); door('homeFlat', 'Двушка в «Парусном»', 'home', 'home', 4, 2, 0.6); door('homeHouse', 'Дом в Дачном', 'home', 'home', 12, 0, 0.44); door('homeLoft', 'Лофт в Старом городе', 'home', 'home', 20, 2, 0.3); door('homePent', 'Пентхаус «Девятый вал»', 'home', 'home', 22, 2, 0.5);
    atSign('bizCoffee', 'Кофейня «Пенка»', 'business', 'coffee', 21, 'КОФЕ'); atSign('bizShawarma', 'Шаурма у Михалыча', 'business', 'fork', 2, 'ШАУРМА'); P('bizGas', 'Офис АЗС «Штиль»', 'business', 'fuel', free(372, -206, 1), 0); P('bizPort', 'Портовый терминал', 'business', 'crane', free(588, 300, 1), 0);
    // телебашня и смотровая
    LM.tvTower(k, -60, -640); { const n = roads.byId.get('m2')!, x = n.x + 4, z = n.z + 18, F = new Frame(x, z, 0), y = n.y + 0.1; k.pad(F, 0, 0, 34, 15, 'plaza', SURF.walk, { y }); const b = k.ch.base(x, z); b.set({ layer: 'rock', kind: KIND.matte, color: '#cfc4b2' }); k.lbox(b, F, 0, y - 16, 0, 34, 15.98, 15, { uv: 4, top: false, s0: 0.5, s1: 0.95 }); for (const [a, c, d, e] of [[-17, 7.4, 17, 7.4], [-17, -5, -17, 7.4], [17, 7.4, 17, -5]]) { const p = F.p(a, c), q = F.p(d, e); k.fence(p[0], p[1], q[0], q[1], 1.05, 'rail', '#f4f1e8'); } for (const q of [-9, 0, 9]) k.bench(...F.p(q, 4.6), 0); for (const q of [-14, 14]) k.lamp(...F.p(q, 5), 0, 'park'); P('view', 'Смотровая «Ласточка»', 'fun', 'eye', F.p(0, 2), 0); }
    P('drift', 'Серпантин', 'fun', 'flag', [roads.byId.get('m3')!.x, roads.byId.get('m3')!.z], 0);
    // ветряки на восточных холмах
    for (const [x, z] of [[668, -60], [700, 30], [656, 96], [708, -150]]) { const y = k.h(x, z) - 1, n = k.ch.base(x, z); n.set({ layer: 'white', kind: KIND.gloss, color: '#f4f6f3' }); n.cyl(x, y, z, 1.5, 0.75, 46, 10, { cap: false }); const F = new Frame(x, z, -0.7); k.lbox(n, F, 0, y + 45.4, 0, 2, 2, 5.6, { bottom: true }); turbines.push({ x: x + Math.sin(-0.7) * 3.1, y: y + 46.4, z: z + Math.cos(-0.7) * 3.1, yaw: -0.7 }); k.col.post(x, z, 1.6, y + 46); k.ch.at(x, z).spr.sprite(x, y + 48, z, 3, [1, 0.1, 0.06]); }
    // билборды вдоль трасс
    let bi = 0; for (const e of roads.edges) if (e.type === 'highway' || (e.type === 'port' && e.name === 'Портовый тракт')) for (let s = 46; s < e.len - 30; s += 118) { const p = beside(e, s, (bi % 2 ? 1 : -1) * (e.w / 2 + 8.5)); if (col.free(p.x, p.z, 3) && Math.abs(p.z + 232.5) > 11) k.billboard(p.x, p.z, yawTo(-p.dx, -p.dz) + 0.25, (bi % 4) as 0); bi++; }
    // дорожные ограждения на серпантине
    for (const e of roads.edges) if (e.type === 'hill') for (let s = e.ta + 4; s < e.len - e.tb - 6; s += 6) for (const sg of [-1, 1]) { const a = beside(e, s, sg * (e.w / 2 + 1.1)), c = beside(e, s + 6, sg * (e.w / 2 + 1.1)), o = beside(e, s + 3, sg * (e.w / 2 + 12)), y = edgeAt(e, s + 3).y; if (y - k.h(o.x, o.z) < 1.6) continue; const ya = edgeAt(e, s).y, yc = edgeAt(e, s + 6).y, n = k.ch.base(a.x, a.z); n.set({ layer: 'white', kind: KIND.gloss, color: '#d9dedb' }); n.beam([a.x, ya + 0.62, a.z], [c.x, yc + 0.62, c.z], 0.07, 0.3); n.set({ layer: 'white', kind: KIND.matte, color: Math.round(s / 6) % 2 ? '#ff5a3c' : '#f7f3ea' }); n.beam([a.x, ya - 0.3, a.z], [a.x, ya + 0.85, a.z], 0.16); k.col.box((a.x + c.x) / 2, (a.z + c.z) / 2, Math.hypot(c.x - a.x, c.z - a.z) + 0.1, 0.35, Math.atan2(-(c.z - a.z), c.x - a.x), Math.min(ya, yc) - 2, Math.max(ya, yc) + 1, 'rail'); }
    // леса и рощи
    const away = (x: number, z: number, d: number) => (Math.abs(z + 232.5) > 11 || Math.abs(x) > 640) && roads.nearest(x, z).d > d;
    k.forest(-740, -740, 740, -345, 15, (x, z, y) => y > 6 && y < 112 && away(x, z, 13) && col.free(x, z, 2));
    k.forest(-740, -330, -520, 320, 14, (x, z, y) => y > 4 && away(x, z, 14) && col.free(x, z, 3));
    k.forest(600, -260, 752, 420, 13, (x, z, y) => y > 5 && away(x, z, 14) && col.free(x, z, 4));
    k.forest(-744, 330, -480, 560, 11, (x, z, y) => y > 4.5 && away(x, z, 9) && col.free(x, z, 5));
    for (let i = 0; i < 330; i++) { const x = rand(r, -700, 700), z = rand(r, -312, -246); if (away(x, z, 14) && col.free(x, z, 2.4) && ground.surf(x, z) === SURF.grass) k.tree(x, z, rand(r, 0.8, 1.25)); }
    for (let i = 0; i < 90; i++) { const x = rand(r, -440, 440), z = rand(r, -222, -176); if (away(x, z, 8) && col.free(x, z, 2.6) && ground.surf(x, z) === SURF.grass) k.tree(x, z, rand(r, 0.8, 1.15)); }
    // скалы мыса
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, q = rand(r, 0.82, 1.08), x = -612 + Math.cos(a) * 118 * q, z = 452 + Math.sin(a) * 104 * q; if (x < -470 && away(x, z, 8) && k.h(x, z) > -3) k.rock(x, z, rand(r, 0.8, 3.4)); }
    for (let i = 0; i < 46; i++) { const x = rand(r, -470, 160), z = coastZ(x) + rand(r, -2, 5); if (Math.abs(x) > 14 && Math.abs(x - WHEEL.x) > 16 && noise2(x * 0.05, 3) > 0.62) k.rock(x, z, rand(r, 0.4, 1.5)); }
    // ракушки-коллекционки: спрятаны по всему городу
    for (const [x, z] of [[PIER.x + 11, PIER.z1 + 19], [-630, 512], [-612, 486], [24, -572], [-420, -604], [396, -548], [-440, 398], [-300, 420], [138, 414], [196, 396], [640, 396], [330, 398], [500, 306], [-8, -232], [-470, -270], [470, -262], [68, -22], [-72, 28], [-124, 74], [120, 100], [-262, -100], [-206, 150], [210, -104], [240, 60], [376, 146], [430, 20], [-366, -100], [-380, 26], [-372, 160], [-360, 290], [-214, 282], [-70, 282], [70, 282], [214, 270], [370, 270], [596, 340], [283.6, 401], [-520, 318], [690, -210], [-690, -214]] as [number, number][]) { let px = x, pz = z; for (let t = 0; t < 24 && !col.free(px, pz, 1.1); t++) { px = x + rand(r, -1, 1) * (2 + t); pz = z + rand(r, -1, 1) * (2 + t); } shells.push([px, ground.height(px, pz), pz]); }
    P('fishShop', 'Рыбный склад', 'service', 'fish', [352, embZ(352) - 9], 0); P('raceStart', 'Старт гонок', 'fun', 'flag', [-250, -302], 0);
  }
  /** Точка у двери под нужной вывеской в квартале b. */
  function atSign(id: string, nm: string, kind: PoiKind, icon: string, b: number, sign: string) { const q = B(b), f = k.fronts.filter((t) => t.name === sign).sort((m, n) => Math.hypot(m.x - q.x, m.z - q.z) - Math.hypot(n.x - q.x, n.z - q.z))[0]; if (!f || Math.hypot(f.x - q.x, f.z - q.z) > 90) throw new Error('нет вывески ' + sign); P(id, nm, kind, icon, [f.x, f.z], f.yaw); }
  /** Ближайшее свободное место вокруг точки. */
  function free(x: number, z: number, r: number): [number, number] { for (let i = 0; i < 90; i++) { const a = i * 2.4, q = Math.sqrt(i) * 0.9, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (col.free(px, pz, r)) return [px, pz]; } return [x, z]; }
  function parkRow(p: [number, number], n: number) { park(new Frame(p[0], p[1] + 2, 0), n); }

  const [sx, sz] = st.spawn; const life = streetLife(k, roads, stops, blocks, { ...poi, spawn: { id: 'spawn', name: '', kind: 'fun', icon: '', x: sx, z: sz, y: 0, yaw: 0 } }, [...shells, ...refs.pier.fish.map((f) => [f[0], 0, f[1]] as [number, number, number]), ...parking.map((p) => [p.x, 0, p.z] as [number, number, number])]);
  parking.push(...life.lots);
  return { ground, roads, chunks, col, blocks, foot: k.foot, stops, poi, parking, fish: refs.pier.fish, ferris: refs.ferris, lighthouse: refs.lh, fountains, turbines, blades: turbineBlades(), shells, spawn: { x: sx, z: sz, yaw: 0 }, benches: k.benches, strolls: life.strolls, details: k.details, targets: k.targets, wrecks };
}

/** Ротор ветряка — крутится отдельно от башни. */
function turbineBlades(): MeshBuilder {
  const m = new MeshBuilder(256);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = (l: number, w: number, z: number): [number, number, number] => [c * l - s * w, s * l + c * w, z];
    m.set({ layer: 'white', kind: KIND.gloss, color: '#fbfcfa' });
    m.quad(p(1, -0.7, 0.1), p(21, -0.1, 0), p(21, 0.25, 0), p(1, 0.7, 0.1)); m.quad(p(21, -0.1, -0.05), p(1, -0.7, -0.1), p(1, 0.7, -0.1), p(21, 0.25, -0.05));
  }
  m.cyl(0, -0.8, 0, 0.9, 0.9, 1.6, 8);
  return m;
}
