import { describe, expect, it, beforeAll } from 'vitest';
import { buildCity, type City } from '../src/world/city';
import { CarBody, collideCars, perf, type World } from '../src/game/carbody';
import { CARS, SPEC } from '../src/entities/carspec';
import { SURF } from '../src/world/ground';
import { edgeAt } from '../src/world/roads';

let city: City, W: World;
beforeAll(() => { city = buildCity(); W = { ground: city.ground, col: city.col, wet: 0 }; }, 60000);
const flat: World = { ground: { height: () => 5, surf: () => 1 }, col: { resolve: () => false } as never, wet: 0 };
const run = (b: CarBody, t: number, i: { thr?: number; brk?: number; steer?: number; hand?: boolean }, w = flat) => { for (let k = 0; k < t * 60; k++) b.step(1 / 60, { thr: 0, brk: 0, steer: 0, hand: false, ...i }, w); };

describe('физика машин', () => {
  it('каждая машина разгоняется, держит максималку и тормозит', () => {
    for (const s of CARS) {
      const b = new CarBody(s); b.place(0, 0, 0, flat.ground);
      let t100 = 0; for (let k = 0; k < 60 * 60; k++) { b.step(1 / 60, { thr: 1, brk: 0, steer: 0, hand: false }, flat); b.x = b.z = 0; if (!t100 && b.vf > 16.7) t100 = k / 60; }
      const top = b.vf; let d = 0, t = 0; while (b.vf > 0.3 && t < 20) { b.step(1 / 60, { thr: 0, brk: 1, steer: 0, hand: false }, flat); d += b.vf / 60; b.x = b.z = 0; t += 1 / 60; }
      console.log(s.id.padEnd(8), 'макс', (top * 3.6).toFixed(0), 'км/ч (в магазине', perf(s).top.toFixed(0) + ', до 60 за ' + perf(s).t60.toFixed(1) + ')', '0–60:', t100.toFixed(1), 'с  тормозной путь с макс.', d.toFixed(0), 'м');
      expect(Math.abs(top * 3.6 - perf(s).top)).toBeLessThan(2); expect(Math.abs(t100 - perf(s).t60)).toBeLessThan(0.25); expect(d).toBeLessThan(260);
    }
  });
  it('трогается и сдаёт назад на любом покрытии и на склоне', () => {
    const bad: string[] = []; for (const s of CARS) for (const [name, surf] of Object.entries(SURF)) for (const k of [0, 0.3, -0.3]) { if (name === 'water') continue; const w: World = { ground: { height: (_x, z) => 50 + z * k, surf: () => surf as number }, col: { resolve: () => false } as never, wet: 0 };
      for (const [dir, i] of [['вперёд', { thr: 1 }], ['назад', { brk: 1 }]] as const) { const b = new CarBody(s); b.place(0, 0, 0, w.ground); run(b, 3, i, w); const d = dir === 'назад' ? -b.z : b.z; if (d < 2) bad.push(`${s.id} ${name} уклон ${k} ${dir}: ${d.toFixed(1)} м`); } }
    expect(bad).toEqual([]);
  });
  it('поворачивает туда, куда крутят руль, и не разворачивается сама', () => {
    for (const s of CARS) for (const v of [6, 12, 22]) {
      const b = new CarBody(s); b.place(0, 0, 0, flat.ground); b.vz = Math.min(v, s.top * 0.8); b.vf = b.vz;
      run(b, 1.2, { thr: 0.4, steer: 1 }); expect(b.yaw).toBeLessThan(-0.1); expect(b.x).toBeLessThan(0);
      const slip = Math.abs(Math.atan2(b.vl, b.vf)); expect(slip, `${s.id} ${v}`).toBeLessThan(0.75);
    }
  });
  it('ручник даёт занос, после отпускания машина выравнивается', () => {
    const b = new CarBody(SPEC.volna); b.place(0, 0, 0, flat.ground); b.vz = 19; run(b, 0.9, { steer: 1, hand: true, thr: 0.6 });
    const a = Math.abs(Math.atan2(b.vl, Math.abs(b.vf))); expect(a).toBeGreaterThan(0.25); run(b, 1.8, { thr: 0.3 }); expect(Math.abs(Math.atan2(b.vl, Math.abs(b.vf)))).toBeLessThan(0.12);
  });
  it('стоит на месте на уклоне, не проваливается и не улетает', () => {
    for (const e of city.roads.edges) for (let s = e.ta + 3; s < e.len - e.tb; s += 40) {
      const p = edgeAt(e, s), b = new CarBody(SPEC.nord); b.place(p.x, p.z, Math.atan2(p.dx, p.dz), city.ground); run(b, 0.7, {}, W);
      expect(Math.hypot(b.x - p.x, b.z - p.z), `${e.name} ${e.a.id}-${e.b.id} ${s | 0}`).toBeLessThan(e.med ? 3 : 0.6); expect(Math.abs(b.y - p.y), `${e.name} ${e.a.id}-${e.b.id} ${s | 0} ${b.y} ${p.y}`).toBeLessThan(0.75);
    }
  });
  it('стена останавливает, проехать насквозь нельзя', () => {
    const b0 = city.col.boxes.filter((b) => b.hx > 8 && b.hz > 6 && b.y1 - b.y0 > 5).slice(0, 60); let hits = 0;
    for (const w of b0) {
      const b = new CarBody(SPEC.katran), a = Math.atan2(-w.s, w.c) + Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a), D = w.hz + 14; b.place(w.x - dx * D, w.z - dz * D, a, city.ground); b.vx = dx * 45; b.vz = dz * 45; b.vf = 45;
      run(b, 1.2, { thr: 1 }, W); if (b.impact > 5) hits++;
      const lx = (b.x - w.x) * w.c - (b.z - w.z) * w.s, lz = (b.x - w.x) * w.s + (b.z - w.z) * w.c; expect(Math.abs(lx) < w.hx - 0.5 && Math.abs(lz) < w.hz - 0.5).toBe(false);
    }
    expect(hits).toBeGreaterThan(30);
  });
  it('в море машина тонет, а не едет по дну', () => { const b = new CarBody(SPEC.val); b.place(-200, 380, 0, city.ground); b.vz = 24; run(b, 9, { thr: 1 }, W); expect(b.sunk).toBe(true); expect(b.speed).toBeLessThan(2); });
  it('столкновение машин сохраняет импульс по порядку и разводит кузова', () => {
    const a = new CarBody(SPEC.nord), b = new CarBody(SPEC.nord); a.place(0, 0, 0, flat.ground); b.place(0, 4.2, 0, flat.ground); a.vz = 15; let hit = 0; for (let i = 0; i < 40; i++) { a.step(1 / 60, { thr: 0, brk: 0, steer: 0, hand: false }, flat); b.step(1 / 60, { thr: 0, brk: 0, steer: 0, hand: false }, flat); hit = Math.max(hit, collideCars(a, b)); }
    expect(hit).toBeGreaterThan(12); expect(b.vz).toBeGreaterThan(5); expect(b.z - a.z).toBeGreaterThan(3.5);
  });
});
