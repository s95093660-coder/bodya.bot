// Уличная жизнь: террасы, гирлянды, рынок, тележки, флаги, пляжный бар. Всё это не сдвигает ни дома, ни дороги.
import { pick, rand, randInt } from '../core/math';
import { dress, type Decor, type SignName } from './decor';
import { SURF } from './ground';
import { beach as umbrella } from './landmarks';
import { KIND } from './materials';
import { Frame, type Kit, type Stroll } from './kit';
import { embZ, PIER, PROM_X, WALL_OFF, WHEEL } from './layout';
import type { RoadNet } from './roads';
import { beside, yawTo, type Stop } from './street';
import type { Block, Poi } from './city';

/** Пустой список полос — флаг города. */
const TOWN: string[] = [], GUEST = ['#ff6a45', '#ffc44d', '#fff6e4', '#25a79c'];
const LIGHTS = ['#ffd98f', '#ffe9b8'], FEST = ['#ffd98f', '#ff8a6a', '#7fe0d0', '#ffe9b8', '#f2a0d8'];
const FOOD = ['КОФЕ', 'ШАУРМА', 'ПЕКАРНЯ', 'МОРОЖЕНОЕ'];

export function streetLife(k: Kit, roads: RoadNet, stops: Stop[], blocks: Block[], poi: Record<string, Poi>, shells: [number, number, number][]) {
  const busy: [number, number][] = [...Object.values(poi).map((p) => [p.x, p.z] as [number, number]), ...stops.map((p) => [p.x, p.z] as [number, number]), ...shells.map((p) => [p[0], p[2]] as [number, number])];
  /** Место свободно и не перекрывает подход к чему-нибудь важному. */
  const open = (x: number, z: number, r: number) => k.col.free(x, z, r) && !busy.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + 1.8);
  const inside = (x: number, z: number) => k.foot.some((f) => { if (f.kind !== 'b') return false; let c = false; const P = f.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
  /** Ставит предмет в первое свободное место из списка. */
  const put = (list: [number, number, number][], r: number, far: number, fn: (D: Decor) => void, seen = r) => { for (const [x, z, yaw] of list) if (open(x, z, r)) { dress(k, new Frame(x, z, yaw), seen, far, fn, 11); return true; } return false; };

  const strolls: Stroll[] = [], lots: { x: number; z: number; yaw: number }[] = [];
  pockets(); promenade(); pier(); beach(); sands(); park(); square(); market(); station(); avenue(); oldTown(); signs(); lanes(); yards(); kerbs(); walks();
  return { strolls, lots };

  /** Карманы для машин между платанами на проспекте. */
  function pockets() {
    for (const e of roads.edges) if (e.type === 'avenue') for (const sg of [1, -1]) for (let s = e.ta + 7.2, i = 0; s < e.len - e.tb - 8; s += 5.25, i++) {
      const p = beside(e, s, sg * (e.w / 2 + 1.32)), q = beside(e, s - 2, sg * (e.w / 2 + 1.32)), t = beside(e, s + 2, sg * (e.w / 2 + 1.32)); if (![p, q, t].every((a) => open(a.x, a.z, 1.15)) || lots.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 7)) continue;
      const yaw = yawTo(p.dz * sg, -p.dx * sg); k.pad(new Frame(p.x, p.z, yaw), 0, 0, 6, 2.3, 'parking', SURF.walk, { lift: 0.03, uv: 6 }); lots.push({ x: p.x, z: p.z, yaw: Math.atan2(p.dx, p.dz) + (sg > 0 ? 0 : Math.PI) }); busy.push([p.x, p.z], [q.x, q.z], [t.x, t.z]);
    }
  }
  /** Где гуляют без машин: пирс, кромка пляжа, аллеи парка, площадь, рынок. */
  function walks() {
    const { x, z0, z1 } = PIER; strolls.push({ w: 2.2, p: [[x - 1.5, z0 + 9], [x - 1.5, z0 + 60], [x - 1.5, z1], [x - 7.5, z1 + 6], [x - 8.5, z1 + 12], [x, z1 + 18], [x + 8.5, z1 + 12], [x + 7.5, z1 + 6], [x + 1.5, z1], [x + 1.5, z0 + 60], [x + 1.5, z0 + 9]] });
    const sand: [number, number][] = []; for (let a = PROM_X[0] + 24; a < 142; a += 16) { let d = 30; while (d < 74 && k.h(a, embZ(a) + d + 1) > 1) d += 1; if (d > 34) sand.push([a, embZ(a) + d - 1.5]); } if (sand.length > 1) strolls.push({ w: 4, p: sand });
    const ring = (cx: number, cz: number, R: number, a0: number, a1: number): [number, number][] => Array.from({ length: 7 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 6; return [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; });
    for (const [b, R] of [[blocks[8], 9.2], [blocks[9], 11]] as [Block, number][]) { const f = b === blocks[8] ? poi.park : null, cx = f ? f.x : b.x, cz = f ? f.z - 9 : b.z, W = b.sides[0].len / 2 - 5, D = b.sides[1].len / 2 - 5, P = Math.PI; strolls.push({ w: 2.4, p: [[cx - W * 0.9, cz], ...ring(cx, cz, R, P, 0), [cx + W * 0.9, cz]] }, { w: 2.2, p: [[cx, cz - D * 0.9], ...ring(cx, cz, R, -P / 2, P / 2), [cx, cz + D * 0.9]] }, { w: 2, p: [...ring(cx, cz, R + 0.6, 0, 5.4), [cx + R + 0.6, cz]] }); }
    const m = poi.market; if (m) for (const o of [-6, 6]) strolls.push({ w: 3, p: [[m.x - 26, m.z + o], [m.x, m.z + o], [m.x + 26, m.z + o]] });
  }

  /** Набережная: огни над аллеей, террасы у киосков, тележки, прокат и буквы для фотографий. */
  function promenade() {
    const lamps = k.poles.filter((p) => p.kind === 'park' && Math.abs(p.z - embZ(p.x) - 8.7) < 2.5 && p.x > PROM_X[0] - 20 && p.x < PROM_X[1] + 20).sort((a, b) => a.x - b.x);
    for (let i = 0; i + 1 < lamps.length; i++) { const a = lamps[i], c = lamps[i + 1], mx = (a.x + c.x) / 2, L = c.x - a.x; if (L > 34) continue; const my = k.h(mx, embZ(mx) + 5.8) + 4.3, mz = embZ(mx) + 5.8; dress(k, new Frame(mx, a.z, 0), L / 2, 95, (D) => { const W = D.on(0, 0); W.garland([a.x, a.y + 3.55, a.z], [c.x, c.y + 3.55, c.z], 0.62, { step: 0.62, colors: LIGHTS, glow: 0.36, light: 5 }); if (i % 2) { W.garland([a.x, a.y + 3.55, a.z], [mx, my, mz], 0.35, { step: 0.62, colors: LIGHTS, glow: 0.34 }); W.garland([mx, my, mz], [c.x, c.y + 3.55, c.z], 0.35, { step: 0.62, colors: LIGHTS, glow: 0.34 }); } }, 21); }
    // терраса рядом с каждым киоском, где подают еду
    for (const q of k.kiosks) if (FOOD.includes(q.name) && Math.abs(q.F.z - embZ(q.F.x)) < 14) dress(k, q.F, 7, 75, (D) => { const c = pick(D.r, [['#c8402e', '#fff3e0'], ['#1f8f8a', '#f2fff9'], ['#e0a53c', '#fffaf0']]), wood = pick(D.r, ['#d9b48a', '#f0ece2']); for (const lx of [-3.6, -6, 3.6, 6]) if (D.ask(() => open(...D.F.p(lx, -0.2), 0.95))) { const y = D.ground(lx, -0.2); D.table(lx, -0.2, y, 0.4, wood); D.chair(lx - 0.64, -0.2, y, Math.PI / 2, c[0]); D.chair(lx + 0.64, -0.2, y, -Math.PI / 2, c[0]); if (Math.abs(lx) < 5) D.umbrella(lx * 1.33, -0.2, y, 1.75, c[0], c[1]); } D.aframe(0.9, 2.5, D.ground(0.9, 2.5), q.name as SignName); }, 5);
    const spot = (x: number, off: number, yaw: number): [number, number, number][] => Array.from({ length: 14 }, (_, i) => { const q = x + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.7; return [q, embZ(q) + off, yaw]; });
    // буквы города — лицом к дороге, море за спиной
    put(spot(-26, 11.4, Math.PI), 1, 130, (D) => { const y = D.ground(0, 0); D.box(0, y - 0.1, 0, 13.4, 0.34, 1.1, '#f0e6d2', { layer: 'plaster' }); D.letters('ПРИБОЙСК', 0, y + 0.24, 0, 1.7, (i) => ['#ff6a45', '#fff6e4', '#1f8f8a', '#fff6e4'][i % 4]); D.solid(0, 0, 13, 0.8, y - 1, y + 2); for (const s of [-5.4, -1.8, 1.8, 5.4]) D.lamp(s, y + 0.34, 0.72, 0.07, '#fff0d2', [1, 0.86, 0.66], 0.7, 4.5); }, 7);
    let n = 0; for (let x = PROM_X[0] + 22; x < PROM_X[1] - 14; x += 25) {
      const i = n++ % 8, up = Math.PI; if (Math.abs(x - PIER.x) < 13) continue;
      if (i === 0) put(spot(x, 11, up), 1.3, 80, (D) => D.iceCart(0, 0, 0)); else if (i === 1) put(spot(x, 11, up), 1.7, 80, (D) => D.stall(0, 0, 0, 'beach', 'СУВЕНИРЫ')); else if (i === 2) put(spot(x, 11.2, up), 1.4, 80, (D) => D.kvass(0, 0, 0)); else if (i === 3) put(spot(x, 11, up), 1.2, 60, (D) => { for (let q = 0; q < 6; q++) D.scooter(-1.6 + q * 0.62, 0, D.ground(0, 0), 1.45 + D.r() * 0.2, q % 3 ? '#19b8a6' : '#ffc02e'); });
      else if (i === 4) put(spot(x, 11, up), 1.7, 80, (D) => D.stall(0, 0, 0, 'souvenir', 'СУВЕНИРЫ')); else if (i === 5) put(spot(x, 11.2, up), 1, 70, (D) => D.balloonCart(0, 0, 0)); else if (i === 6) put(spot(x, 11, up), 1.5, 70, (D) => { for (let q = 0; q < 5; q++) D.bike(-1.7 + q * 0.85, 0, D.ground(0, 0), 1.35 + D.r() * 0.16, pick(D.r, ['#ff6a45', '#25a79c', '#ffc44d', '#3f7fae', '#f4f1e8'])); D.solid(0, 0, 4.2, 1.2, D.ground(0, 0) - 1, D.ground(0, 0) + 0.9); }); else put(spot(x, 11, up), 1.7, 80, (D) => D.melons(0, 0, 0), 2.4);
      put(spot(x + 12, 13, 0), 0.4, 45, (D) => D.telescope(0, 0, 0)); if (n % 2) put(spot(x + 6, 8, 0), 1.6, 34, (D) => D.flock(0, 0, randInt(D.r, 5, 9), 1.7), 2);
    }
    for (let x = PROM_X[0] + 40; x < PROM_X[1]; x += 50) { const f: [number, number] = [x, embZ(x) + WALL_OFF - 0.75]; if (Math.abs(x - PIER.x) > 9 && open(f[0], f[1], 0.25)) dress(k, new Frame(f[0], f[1], 0), 2, 130, (D) => D.flag(0, 0, 7.2, TOWN, 2)); }
  }

  /** Пирс: зигзаг огней, круги на перилах, флаги у ротонды. */
  function pier() {
    const { x, z0, z1, w, y } = PIER, h = y + 3.62, P = k.poles.filter((p) => p.kind === 'park' && Math.abs(p.x - x) < w / 2 && p.z > z0 && p.z < z1 + 2).sort((a, b) => a.z - b.z);
    for (let i = 0; i + 2 < P.length; i += 2) { const q = P.slice(i, i + 3); dress(k, new Frame(x, q[1].z, 0), 11, 110, (D) => { const W = D.on(0, 0); for (let j = 0; j < 2; j++) W.garland([q[j].x, h, q[j].z], [q[j + 1].x, h, q[j + 1].z], 0.42, { step: 0.5, colors: LIGHTS, glow: 0.36, light: 4.5 }); for (const s of [-1, 1]) for (let j = 0; j < 2; j++) W.on(x + s * (w / 2 - 0.08), q[j].z + 5.5, (-s * Math.PI) / 2).lifeRing(0, y + 0.66, 0); }, 31); }
    const c = z1 + 9; dress(k, new Frame(x, c, 0), 13, 120, (D) => { for (const [a, b] of [[-12, -9.6], [12, -9.6], [-12, 11.6], [12, 11.6]]) { D.cyl(a, y, b, 0.07, 0.05, 3.6, '#2b3238', 6); D.post(a, b, 0.09, 3.4); D.garland([a, y + 3.55, b], [Math.sign(a) * 4, y + 4.3, Math.sign(b) * 4], 0.4, { step: 0.5, colors: FEST, glow: 0.36, light: 5 }); } for (const s of [-1, 1]) { D.garland([s * 12, y + 3.55, -9.6], [s * 12, y + 3.55, 11.6], 0.7, { step: 0.6, colors: FEST, glow: 0.36 }); D.on(x + s * 9.4, c - 6.6, 0).table(0, 0, y, 0.42, '#f0ece2'); for (const e of [-1, 1]) D.chair(s * 9.4 + e * 0.66, -6.6, y, (-e * Math.PI) / 2, '#ff6a45'); D.umbrella(s * 9.4 + 0.5, -7.1, y, 1.5, '#1f8f8a', '#f2fff9'); } D.garland([-12, y + 3.55, 11.6], [12, y + 3.55, 11.6], 0.8, { step: 0.6, colors: FEST, glow: 0.36 }); }, 32);
    for (const s of [-1, 1]) dress(k, new Frame(x + s * (w / 2 + 1.7), z0 - 1.2, 0), 2, 140, (D) => D.flag(0, 0, 8.2, TOWN, 2.2));
  }

  /** Пляж: бар под соломенной крышей, доски, лебеди-катамараны, круги и мячи. */
  function beach() {
    const at = (x: number, d: number): [number, number, number] => [x, embZ(x) + d, 0], dry = (x: number, z: number, r: number) => k.h(x, z) > 0.9 && open(x, z, r);
    for (const [x, nm] of [[-212, 'КАФЕ «ЧАЙКА»'], [-376, 'КВАС'], [98, 'МОРОЖЕНОЕ']] as [number, SignName][]) for (let i = 0; i < 26; i++) { const p = at(x + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2.2, 30 + (i % 3) * 3); if (!dry(p[0], p[1], 5.4)) continue; dress(k, new Frame(...p), 6, 150, (D) => D.bar(0, 0, nm), 41); for (const s of [-1, 1]) if (dry(p[0] + s * 7.4, p[1], 1.6)) dress(k, new Frame(p[0] + s * 7.4, p[1], s * -0.25), 2, 90, (D) => D.boards(0, 0, 0), 42); break; }
    let n = 0; for (let x = PROM_X[0] + 30; x < 140; x += 17) { const r = rand; void r; for (let d = 40; d < 74; d += 2) { const z = embZ(x) + d, h = k.h(x, z); if (h > 0.55) continue; if (Math.abs(x - PIER.x) < 12 || !k.col.free(x, z - 3, 1.7)) break; const i = n++ % 4; if (i === 0) dress(k, new Frame(x, z - 3, 0.25), 3, 110, (D) => { D.swan(0, 0, 0); if (D.free(3.2, 0.4, 1.4)) D.swan(3.2, 0.4, 0.2); }, 43); else if (i === 2) dress(k, new Frame(x, z - 6, 0), 5, 60, (D) => { const q = D.r; for (let j = 0; j < 6; j++) { const a = rand(q, -5, 5), c = rand(q, -4, 2), y = D.ground(a, c); if (y < 0.6) continue; if (j % 3 === 0) D.ball(a, y + 0.2, c, 0.21, pick(q, ['#ff5a3c', '#ffc44d', '#25a79c']), { seg: 9 }); else if (j % 3 === 1) { D.cyl(a, y, c, 0.32, 0.26, 0.22, '#e6cf98', 8); D.cyl(a, y + 0.22, c, 0.16, 0.02, 0.3, '#e6cf98', 6); D.beam([a, y + 0.5, c], [a, y + 0.75, c], 0.015, '#8a5a34'); D.cloth([a, y + 0.75, c], [a + 0.22, y + 0.75, c], 0.12, '#ff5a3c', 0.05); } else D.box(a, y + 0.02, c, 0.8, 0.02, 1.7, pick(q, ['#e8486a', '#3f8fae', '#ffc44d', '#7a5ad0', '#f4f1e8'])); } }, 44); break; } }
  }

  /** Парк Моряков: огни вокруг фонтана и вдоль аллей, пледы на траве, мороженое. */
  /** Второй ряд зонтов, буйки у купальни и игроки у сетки. */
  function sands() {
    const cs: [string, string][] = [['#ff6a45', '#fff4e2'], ['#25a79c', '#f2fff9'], ['#ffc44d', '#fffaf0'], ['#e8486a', '#fff0f2'], ['#3f7fae', '#f0f7ff']]; let n = 0;
    for (let x = PROM_X[0] + 18; x < 146; x += 7.4) for (let q = 0; q < 4; q++) { const h = Math.abs(Math.sin(x * 12.9898 + q * 78.233) * 43758.5453) % 1; if (h < 0.34) continue; const px = x + (h - 0.6) * 5, z = embZ(px) + 25 + q * 10.5 + (h - 0.6) * 6; if (k.h(px, z) < 1.05 || !open(px, z, 2.7) || Math.abs(px - WHEEL.x) < 21) continue; umbrella(k, px, z, cs[n++ % cs.length]); }
    for (let x = PROM_X[0] + 40; x < 150; x += 24) if (Math.abs(x + 12 - PIER.x) > 16) dress(k, new Frame(x + 12, embZ(x + 12) + 92, 0), 13, 160, (D) => { for (let i = 0; i < 12; i++) { const X = -12 + i * 2; D.ball(X, 0.02 + 0.06 * Math.sin(i * 1.7), 0.4 * Math.sin(i * 0.5), 0.17, i % 3 ? '#ff5a3c' : '#ffffff', { seg: 6 }); D.beam([X, 0.02, 0.4 * Math.sin(i * 0.5)], [X + 2, 0.02, 0.4 * Math.sin((i + 1) * 0.5)], 0.02, '#e8e4da'); } }, 44);
    for (const [dx, dz, m] of [[-3, 3.2, 'cheer'], [2.4, 4.4, 'dance'], [-1.2, -3.4, 'cheer'], [3.2, -4.2, 'dance'], [6.4, 1, 'talk']] as const) { const x = -270 + dx, z = embZ(-270) + 52 + dz; k.benches.push({ x, z, yaw: dz > 0 ? Math.PI : 0, mode: m }); }
  }
  function park() {
    const b = blocks[8], [cx, cz] = [b.x, b.z], L = k.poles.filter((p) => p.kind === 'park' && Math.abs(p.x - cx) < 62 && Math.abs(p.z - cz) < 58), used = new Set<string>();
    L.forEach((a, i) => { const near = L.map((c, j) => ({ c, j, d: Math.hypot(c.x - a.x, c.z - a.z) })).filter((q) => q.j !== i && q.d > 5 && q.d < 29).sort((p, q) => p.d - q.d).slice(0, 3); for (const { c, j, d } of near) { const id = Math.min(i, j) + '-' + Math.max(i, j); if (used.has(id)) continue; used.add(id); dress(k, new Frame((a.x + c.x) / 2, (a.z + c.z) / 2, 0), d / 2, 90, (D) => D.on(0, 0).garland([a.x, a.y + 3.55, a.z], [c.x, c.y + 3.55, c.z], d * 0.028, { step: 0.62, colors: FEST, glow: 0.34, light: 4.5 }), 51); } });
    const r = Math.PI, ring = (R: number, a0: number, face: number): [number, number, number][] => Array.from({ length: 10 }, (_, i) => { const a = a0 + i * 0.13; return [cx + Math.cos(a) * R, cz + Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a)) + face]; });
    put(ring(14.2, 0.55, 0), 1.3, 80, (D) => D.iceCart(0, 0, 0)); put(ring(14.4, 2.3, 0), 1.6, 80, (D) => D.kvass(0, 0, 0)); put(ring(14.2, 3.7, 0), 1, 80, (D) => D.balloonCart(0, 0, 0)); put(ring(14.4, 5.3, 0), 1.7, 80, (D) => D.stall(0, 0, 0, 'souvenir', 'МОРОЖЕНОЕ')); put(ring(8.4, 1.1, 0), 1.2, 34, (D) => D.flock(0, 0, 10, 1.6), 2); put(ring(9, 4.2, r), 1.2, 34, (D) => D.flock(0, 0, 8, 1.5), 2);
    let n = 0; for (let i = 0; i < 90 && n < 11; i++) { const a = i * 2.4, q = 18 + i * 0.44, x = cx + Math.cos(a) * q * 1.12, z = cz + Math.sin(a) * q; if (k.g.surf(x, z) !== SURF.grass || !open(x, z, 1.5) || inside(x, z)) continue; n++; dress(k, new Frame(x, z, a), 2, 60, (D) => { D.picnic(0, 0, 0); if (D.first) for (const s of [-1, 1]) k.benches.push({ x: D.F.p(s * 0.62, 0.35)[0], z: D.F.p(s * 0.62, 0.35)[1], yaw: D.F.yaw - s * 1.2, mode: 'sit' }); }, 52); }
  }

  /** Площадь Ветров: мачты с флагами, растяжки между фонарями, голуби. */
  /** Мозаика в мощении: треугольники дробятся, чтобы лечь на рельеф. */
  function inlay(P: [number, number][], color: string, lift = 0.03) {
    const go = (a: [number, number], b: [number, number], c: [number, number], n: number) => {
      const d = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]); if (n < 4 && Math.max(d(a, b), d(b, c), d(c, a)) > 3.6) { const m = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], x = m(a, b), y = m(b, c), z = m(c, a); go(a, x, z, n + 1); go(x, b, y, n + 1); go(z, y, c, n + 1); go(x, y, z, n + 1); return; }
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0, v = (p: [number, number]): [number, number, number] => [p[0], k.h(p[0], p[1]) + lift, p[1]], B = k.ch.base(a[0], a[1]), [q, w] = up ? [b, c] : [c, b]; B.set({ layer: 'plaza', kind: KIND.road, color }); B.triangle(v(a), v(q), v(w), [a[0] / 4, a[1] / 4], [q[0] / 4, q[1] / 4], [w[0] / 4, w[1] / 4]);
    };
    for (let i = 1; i + 1 < P.length; i++) go(P[0], P[i], P[i + 1], 0);
  }
  /** Площадь Ветров: роза ветров вокруг якоря, мачты с вымпелами, деревья в кадках и летнее кафе. */
  function winds() {
    const cx = poi.square.x + 14, cz = poi.square.z, ax = cx - 4, at = (a: number, R: number): [number, number] => [ax + Math.cos(a) * R, cz + Math.sin(a) * R], P = Math.PI;
    const ring = (R0: number, R1: number, c: string, n = 40, gap = 0, up = 0.03) => { for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const a = (i / n) * P * 2, b = ((i + 1) / n) * P * 2; inlay([at(a, R0), at(a, R1), at(b, R1), at(b, R0)], c, up); } };
    ring(15.6, 17.4, '#6d7a80'); ring(17.4, 18, '#c9764f'); ring(9.2, 9.8, '#c9764f', 32, 0, 0.03); ring(18.9, 20.2, '#8fb0ae', 48, 2);
    for (const [R, r0, a0, c0, c1, up] of [[13.4, 4.6, P / 4, '#c9764f', '#e8c9a4', 0.05], [15.3, 5.2, 0, '#3f5c66', '#9fb9bb', 0.07]] as const) for (let i = 0; i < 4; i++) { const a = a0 + (i * P) / 2; inlay([at(a, 2.4), at(a, R), at(a - P / 4, r0)], c0, up); inlay([at(a, 2.4), at(a, R), at(a + P / 4, r0)], c1, up); }
    // дорожки к мэрии и к проспекту
    for (const [x0, x1] of [[ax + 18.6, cx + 44], [cx - 44, ax - 18.6]]) for (const o of [-4.4, 3.9]) for (let x = x0; x < x1 - 0.1; x += 6) inlay([[x, cz + o], [Math.min(x + 6, x1), cz + o], [Math.min(x + 6, x1), cz + o + 0.5], [x, cz + o + 0.5]], '#6d7a80');
    const tips: [number, number, number][] = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (P / 4), [x, z] = at(a, 21.6); if (!open(x, z, 0.3)) continue; dress(k, new Frame(x, z, 0), 2, 150, (D) => { D.flag(0, 0, 9.4, i % 2 ? TOWN : i % 4 ? GUEST : ['#25a79c', '#fff6e4', '#e8486a', '#ffc44d'], 2.6); D.lamp(0, D.ground(0, 0) + 9.5, 0, 0.1, '#ffe2a8', [0.7, 0.5, 0.28], 0.8, 7); }, 63); tips.push([x, k.h(x, z) + 7.1, z]); }
    tips.forEach((a, i) => { const b = tips[(i + 1) % tips.length]; if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 26) dress(k, new Frame((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0), 9, 120, (D) => { const W = D.on(0, 0); W.garland(a, b, 0.7, { step: 0.6, colors: FEST, glow: 0.36, light: 5.5 }); W.bunting([a[0], a[1] - 0.5, a[2]], [b[0], b[1] - 0.5, b[2]], 0.8); }, 64); });
    for (const x of [-37, -26, 12, 24, 36]) for (const s of [-1, 1]) { const p: [number, number] = [cx + x, cz + s * 13.5]; if (!open(p[0], p[1], 1.5)) continue; k.tree(p[0], p[1], 0.62, 'olive'); dress(k, new Frame(p[0], p[1], 0), 2, 90, (D) => { const y = D.ground(0, 0); D.cyl(0, y - 0.1, 0, 1.25, 1.15, 0.62, '#e4ddd0', 16, { layer: 'concrete' }); D.cyl(0, y + 0.42, 0, 1.52, 1.52, 0.09, '#c98f5c', 16, { layer: 'wood' }); D.post(0, 0, 1.2, 0.6); for (let i = 0; i < 7; i++) D.plant(i % 2 ? 'bed1' : 'bed3', Math.cos(i * 0.9) * 0.7, y + 0.5, Math.sin(i * 0.9) * 0.7, 0.55, [1, 1, 1], 1.2); D.lamp(0, y + 0.36, 1.32, 0.05, '#ffe2a8', [0.5, 0.36, 0.2], 0.5, 3.2); }, 65); for (const a of [0.6, 2.7, 4.8]) k.benches.push({ x: p[0] + Math.sin(a) * 1.34, z: p[1] + Math.cos(a) * 1.34, yaw: a }); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = cx + 21 + i * 5.4, z = cz + s * 7.6; if (open(x, z, 1.9)) dress(k, new Frame(x, z, 0.4 * s), 3, 75, (D) => { const y = D.ground(0, 0), c = pick(D.r, ['#ff6a45', '#157a8c', '#ffc44d']); D.table(0, 0, y, 0.45); D.umbrella(0.1, -0.1, y, 1.75, c, '#fff6e4'); for (const a of [0.2, 2.2, 4.3]) D.chair(Math.sin(a) * 0.86, Math.cos(a) * 0.86, y, a + P, c); }, 66); }
  }
  function square() {
    winds();
    const b = blocks[9], L = k.poles.filter((p) => p.kind === 'park' && Math.abs(p.x - b.x) < 62 && Math.abs(p.z - b.z) < 60).sort((p, q) => p.z - q.z || p.x - q.x); for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], d = Math.hypot(a.x - c.x, a.z - c.z); if (d > 34 || Math.abs(a.z - c.z) > 4) continue; dress(k, new Frame((a.x + c.x) / 2, a.z, 0), d / 2, 95, (D) => { const W = D.on(0, 0); W.garland([a.x, a.y + 3.55, a.z], [c.x, c.y + 3.55, c.z], 0.7, { step: 0.62, colors: FEST, glow: 0.34, light: 5 }); W.bunting([a.x, a.y + 3.3, a.z], [c.x, c.y + 3.3, c.z], 0.8); }, 61); }
    const h = poi.hall; for (let i = -3; i <= 3; i++) { if (!i) continue; const x = h.x - 6, z = h.z + i * 3.4; if (open(x, z, 0.3)) dress(k, new Frame(x, z, 0), 2, 150, (D) => D.flag(0, 0, 8.6, i % 2 ? TOWN : GUEST, 2.2), 62); }
    for (const [dx, dz] of [[-19, 6], [-10, -9], [4, 10], [-26, -12]]) put([[b.x + dx, b.z + dz, 0], [b.x + dx + 3, b.z + dz + 2, 0]], 1.4, 36, (D) => D.flock(0, 0, randInt(D.r, 7, 12), 2.1), 3); put([[b.x - 30, b.z + 21, 0], [b.x - 24, b.z + 22, 0], [b.x - 33, b.z + 17, 0]], 1.6, 80, (D) => D.kvass(0, 0, 0)); put([[b.x - 30, b.z - 21, 0], [b.x - 24, b.z - 22, 0], [b.x - 33, b.z - 17, 0]], 1.3, 80, (D) => D.iceCart(0, 0, 0)); put([[b.x - 8, b.z + 20, 0], [b.x - 5, b.z + 24, 0], [b.x - 3, b.z + 17, 0]], 1, 80, (D) => D.balloonCart(0, 0, 0));
  }

  /** Рынок: два ряда прилавков, горы арбузов, флажки и лампочки между киосками. */
  function market() {
    const K = k.kiosks.filter((q) => Math.abs(q.F.x - 196) < 50 && q.F.z < -175 && q.F.z > -200), up = K.filter((q) => q.F.z < -188).sort((a, b) => a.F.x - b.F.x), dn = K.filter((q) => q.F.z > -188).sort((a, b) => a.F.x - b.F.x);
    up.forEach((a, i) => { const c = dn[i]; if (!c) return; dress(k, new Frame(a.F.x, -188, 0), 7, 95, (D) => { const W = D.on(0, 0), y = a.F.x, h0 = k.h(a.F.x, a.F.z) + 3.55, h1 = k.h(c.F.x, c.F.z) + 3.55, n = up[i + 1]; void y; if (i % 2) W.bunting([a.F.x, h0, a.F.z + 1.2], [c.F.x, h1, c.F.z - 1.2], 0.55); else W.garland([a.F.x, h0, a.F.z + 1.2], [c.F.x, h1, c.F.z - 1.2], 0.5, { step: 0.5, colors: FEST, glow: 0.36, light: 5 }); if (n) W.garland([a.F.x, h0, a.F.z + 1.2], [n.F.x, h0, n.F.z + 1.2], 0.35, { step: 0.55, colors: LIGHTS, glow: 0.3 }); }, 71); });
    const what = ['fruit', 'fish', 'fruit', 'souvenir', 'fruit', 'beach'] as const, nm: SignName[] = ['ФРУКТЫ', 'СВЕЖАЯ РЫБА', 'РЫНОК', 'СУВЕНИРЫ', 'ФРУКТЫ', 'СУВЕНИРЫ']; for (let i = 0; i < 14; i++) { const x = 158 + i * 5.6; put([[x, -184.4, Math.PI], [x + 1, -184.6, Math.PI]], 1.75, 80, (D) => (i % 5 === 2 ? D.melons(0, 0, 0) : D.stall(0, 0, 0, what[i % 6], i % 2 ? undefined : nm[i % 6])), 2.4); } for (let i = 0; i < 8; i++) put([[164 + i * 9.4, -175.6, 0], [166 + i * 9.4, -175.2, 0]], 1.75, 80, (D) => (i % 3 === 1 ? D.melons(0, 0, 0) : D.stall(0, 0, 0, i % 2 ? 'fruit' : 'souvenir', nm[(i + 2) % 6])), 2.4); put([[182, -189.6, 0], [202, -189.6, 0]], 1.4, 34, (D) => D.flock(0, 0, 9, 1.8), 2);
  }

  /** Привокзальная площадь — первое, что видит новый игрок. */
  function station() {
    const L = k.poles.filter((p) => Math.abs(p.x) < 60 && p.z > -200 && p.z < -168).sort((a, b) => a.x - b.x); void L; for (const s of [-1, 1]) { for (const q of [12, 20, 28, 36]) { const x = s * q, z = -176.2; if (open(x, z, 0.35)) dress(k, new Frame(x, z, 0), 2, 150, (D) => D.flag(0, 0, 7.6, q % 8 ? TOWN : GUEST, 2), 81); } }
    put([[-23, -183, 0], [-26, -184, 0], [-19, -184, 0]], 1.7, 90, (D) => D.kvass(0, 0, 0)); put([[24, -183, 0], [27, -184, 0], [20, -184, 0]], 1.4, 90, (D) => D.iceCart(0, 0, 0)); put([[34, -184, 0], [37, -184, 0], [31, -183, 0]], 1.8, 90, (D) => D.stall(0, 0, 0, 'souvenir', 'СУВЕНИРЫ')); put([[-35, -184, 0], [-38, -184, 0], [-32, -183, 0]], 1.8, 90, (D) => D.stall(0, 0, 0, 'fruit', 'ФРУКТЫ')); put([[15, -186, 0], [13, -184, 0]], 1, 90, (D) => D.balloonCart(0, 0, 0));
    for (const [x, z] of [[-9, -183], [10, -179], [-16, -178]]) put([[x, z, 0], [x + 2, z - 2, 0]], 1.4, 40, (D) => D.flock(0, 0, 9, 1.9), 3); for (const s of [-1, 1]) dress(k, new Frame(s * 27, -190, 0), 16, 100, (D) => { const y = D.ground(0, 0), a = -13, c = 13; for (const x of [a, 0, c]) if (D.ask(() => open(...D.F.p(x, 8), 0.4))) { D.cyl(x, y - 0.1, 8, 0.07, 0.05, 4.5, '#2b3238', 6); D.post(x, 8, 0.1, 4.2); } for (const [p, q] of [[a, 0], [0, c]]) { D.garland([p, y + 4.3, 8], [q, y + 4.3, 8], 0.5, { step: 0.55, colors: FEST, glow: 0.36, light: 5 }); D.bunting([p, y + 4, 8], [q, y + 4, 8], 0.6); } }, 82);
  }

  /** Проспект: полотнища на фонарях и платаны в огоньках. */
  function avenue() {
    const cs: [string, string][] = [['#1f8f8a', '#ff6a45'], ['#ff6a45', '#fff6e4'], ['#e0a53c', '#1f8f8a']]; k.poles.filter((p) => p.kind === 'avenue' && Math.abs(p.x) < 14).forEach((p, i) => dress(k, new Frame(p.x, p.z, 0), 2, 130, (D) => D.banners(p.y + 6.1, cs[i % 3]), 91));
    k.poles.filter((p) => p.kind === 'plane').forEach((p, i) => dress(k, new Frame(p.x, p.z, 0), 3, 70, (D) => D.fairy(p.x, p.z, 0.36, i % 5 === 4 ? ['#8fe8ff', '#ffffff'] : LIGHTS), 92));
  }

  /** Старый город: гирлянды и флажки от дома к дому поперёк улиц. */
  function oldTown() {
    for (const e of roads.edges) { if (e.type !== 'street' || e.name === 'Набережная') continue; const o = e.w / 2 + e.swR + 1.95; for (let s = e.ta + 12, i = 0; s < e.len - e.tb - 10; s += 13, i++) { const a = beside(e, s, o), c = beside(e, s, -o), a1 = beside(e, s, o + 1.2), c1 = beside(e, s, -o - 1.2); if (!inside(a1.x, a1.z) || !inside(c1.x, c1.z)) continue; const y = Math.max(k.h(a.x, a.z), k.h(c.x, c.z)) + 7.9; dress(k, new Frame((a.x + c.x) / 2, (a.z + c.z) / 2, 0), o, 95, (D) => { const W = D.on(0, 0); if (i % 3 === 1) W.bunting([a.x, y + 0.6, a.z], [c.x, y + 0.6, c.z], 0.9); else W.garland([a.x, y, a.z], [c.x, y, c.z], 1.1, { step: 0.62, colors: i % 3 ? FEST : LIGHTS, glow: 0.42, light: 6 }); }, 95); } }
  }

  /** Знаки у переходов и на въездах с второстепенных улиц. */
  function signs() {
    for (const e of roads.edges) { if (e.type === 'highway' || e.type === 'hill') continue; for (const end of [0, 1]) { const n = end ? e.b : e.a; if (n.e.length < 3) continue; const t = (end ? e.tb : e.ta) + 8.4, s = end ? e.len - t : t; if (t > e.len / 2) continue; const sg = end ? 1 : -1, p = beside(e, s, sg * (e.w / 2 + 0.45)), yaw = yawTo(-p.dx * sg, -p.dz * sg), main = e.type === 'avenue' || e.name === 'Набережная' || e.name === 'ул. Вокзальная'; if (!open(p.x, p.z, 0.2)) continue; dress(k, new Frame(p.x, p.z, yaw), 1, 75, (D) => D.roadSign(0, 0, main ? 'main' : n.light ? 'cross' : 'yield'), 97); const q = beside(e, s + (end ? -9 : 9), -sg * (e.w / 2 + 0.45)); if (e.len > 70 && open(q.x, q.z, 0.2)) dress(k, new Frame(q.x, q.z, yaw + Math.PI), 1, 65, (D) => D.roadSign(0, 0, n.light ? 'nostop' : 'cross'), 98); } }
  }

  /** Провода вдоль переулков частного сектора. */
  function lanes() {
    for (const e of roads.edges) { if (e.type !== 'lane') continue; const L = k.poles.filter((p) => p.kind === 'street' && roads.nearest(p.x, p.z, (q) => q === e).d < e.w / 2 + 2.6).map((p) => ({ p, s: roads.nearest(p.x, p.z, (q) => q === e).s })).sort((a, b) => a.s - b.s); for (let i = 0; i + 1 < L.length; i++) { const a = L[i].p, c = L[i + 1].p, d = Math.hypot(a.x - c.x, a.z - c.z); if (d > 48) continue; dress(k, new Frame((a.x + c.x) / 2, (a.z + c.z) / 2, 0), d / 2, 80, (D) => { const W = D.on(0, 0); for (const q of [0, 0.32, 0.64]) W.wire([a.x, a.y + 6.4 + q, a.z], [c.x, c.y + 6.4 + q, c.z], 0.7 + q * 0.4); }, 99); } }
  }

  /** Дворы панельных домов: ковры, домино, бельё, «ракушки» и мусорная площадка. */
  function yards() {
    blocks.forEach((b, bi) => { if (b.kind !== 'panel5' && b.kind !== 'panel9') return; const items: [number, number, (D: Decor) => void][] = [[1.9, 60, (D) => D.rug(0, 0, 0)], [2.2, 70, (D) => D.domino(0, 0, 0)], [2.4, 60, (D) => { const y = D.ground(0, 0); for (const s of [-2.2, 2.2]) { D.beam([s, y - 0.1, 0], [s, y + 1.95, 0], 0.08, '#5f7f8a'); D.beam([s, y + 1.9, -0.45], [s, y + 1.9, 0.45], 0.06, '#5f7f8a'); D.post(s, 0, 0.08, 1.9); } for (const q of [-0.35, 0.35]) D.laundry(-2.15, 2.15, y + 1.9, q); }], [3.2, 75, (D) => { const c = ['#8fa3ad', '#a9b3a4', '#b3a08c']; for (let i = 0; i < 2; i++) D.shell(-1.6 + i * 3.2, 0, 0, pick(D.r, c)); }], [2.9, 60, (D) => D.dumpsters(0, 0, 0)], [2.2, 70, (D) => D.domino(0, 0, 0)], [1.9, 60, (D) => D.rug(0, 0, 0)], [3.2, 75, (D) => { for (let i = 0; i < 2; i++) D.shell(-1.6 + i * 3.2, 0, 0, pick(D.r, ['#8fa3ad', '#7f8f9a'])); }]];
      items.forEach(([r, far, fn], i) => { for (let t = 0; t < 40; t++) { const a = (i * 0.79 + t * 2.4) % 6.283, q = 13 + ((t * 7.3 + i * 5.1) % 30), x = b.x + Math.cos(a) * q * 1.25, z = b.z + Math.sin(a) * q * 0.72; if (k.g.surf(x, z) !== SURF.grass || !open(x, z, r) || inside(x, z)) continue; dress(k, new Frame(x, z, b.sides[0].yaw + (i % 2 ? 0 : Math.PI / 2)), r, far, fn, 101 + bi); break; } }); });
  }

  /** Мелочь у бордюров: самокаты, велосипеды, афишные тумбы, вазоны. */
  function kerbs() {
    let n = 0; for (const e of roads.edges) { if (e.type !== 'street' && e.type !== 'avenue') continue; if (e.name === 'Набережная') continue; for (const sg of [1, -1]) for (let s = e.ta + 17 + (sg > 0 ? 0 : 11); s < e.len - e.tb - 14; s += 31) {
      const sw = sg > 0 ? e.swR : e.swL, i = n++ % 6, p = beside(e, s, sg * (e.w / 2 + 0.42)), q = beside(e, s, sg * (e.w / 2 + sw + 1.15)), yaw = yawTo(p.dz * sg, -p.dx * sg);
      if (i === 0 || i === 3) { if (open(p.x, p.z, 0.3)) dress(k, new Frame(p.x, p.z, yaw), 2, 48, (D) => { for (let j = 0; j < 3; j++) D.scooter(-1 + j * 1, 0, D.ground(-1 + j, 0), 0.12, j === 1 ? '#ffc02e' : '#19b8a6'); }, 111); }
      else if (i === 1) { if (e.type === 'avenue' ? open(p.x, p.z, 0.9) && false : k.g.surf(q.x, q.z) === SURF.grass && open(q.x, q.z, 0.9)) dress(k, new Frame(q.x, q.z, yaw), 1, 90, (D) => D.pillar(0, 0), 112); }
      else if (i === 4) { if (k.g.surf(q.x, q.z) === SURF.grass && open(q.x, q.z, 1.1)) dress(k, new Frame(q.x, q.z, yaw), 2, 50, (D) => { for (let j = 0; j < 3; j++) D.bike(-0.7 + j * 0.7, 0, D.ground(0, 0), 1.45, pick(D.r, ['#ff6a45', '#25a79c', '#3f7fae', '#f4f1e8', '#e0a53c'])); }, 113); }
      else if (i === 5 && open(p.x, p.z, 0.45)) dress(k, new Frame(p.x, p.z, yaw), 1, 55, (D) => D.pot(0, 0, D.ground(0, 0), 1.1), 114);
    } }
    void WHEEL;
  }
}
