import { beforeAll, describe, expect, it } from 'vitest';
import { buildCity, type City } from '../src/world/city';
import { CarBody } from '../src/game/carbody';
import { SPEC } from '../src/entities/carspec';

let c: City; beforeAll(() => { c = buildCity(); }, 60000);
/** Наезжаем на препятствие полным газом, потом выбираемся: назад, а если сзади тоже что-то стоит, то враскачку вперёд и назад. */
describe('машина не застревает', () => {
  it('после удара о стену или столб можно выбраться', () => {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, W = { ground: c.ground, col: c.col, wet: 0 }, bad: string[] = []; let n = 0, rock = 0;
    const obs = [...c.col.boxes.map((b) => ({ x: b.x, z: b.z, r: Math.hypot(b.hx, b.hz) })), ...c.col.posts.filter((p) => !p.soft).map((p) => ({ x: p.x, z: p.z, r: p.r }))];
    for (let t = 0; t < 6000 && n < 900; t++) {
      const o = obs[(rnd() * obs.length) | 0], a = rnd() * 6.283, d = o.r + 3 + rnd() * 5, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, id = ['nord', 'volna', 'strizh', 'pelikan', 'krab', 'kit'][(rnd() * 6) | 0], b = new CarBody(SPEC[id]);
      if (Math.abs(x) > 700 || Math.abs(z) > 700 || c.ground.height(x, z) < 0.3 || !c.col.free(x, z, SPEC[id].L / 2 + 0.3)) continue;
      const yaw = a + Math.PI + (rnd() - 0.5) * 1.1, st = (rnd() - 0.5) * 1.2; b.place(x, z, yaw, c.ground); for (let i = 0; i < 90; i++) b.step(1 / 30, { thr: 1, brk: 0, steer: st, hand: false }, W); if (b.sunk) continue; n++;
      const x1 = b.x, z1 = b.z; let far = 0; for (const s of [0, st, -st]) { for (let i = 0; i < 60; i++) { b.step(1 / 30, { thr: 0, brk: 1, steer: s, hand: false }, W); far = Math.max(far, Math.hypot(b.x - x1, b.z - z1)); } if (far > 1.2) break; }
      const back = far; for (const s of [-1, 1]) { if (far > 1.2) break; for (let i = 0; i < 150; i++) { const f = Math.floor(i / 25) % 2 === 0; b.step(1 / 30, { thr: f ? 1 : 0, brk: f ? 0 : 1, steer: f ? s : -s, hand: false }, W); far = Math.max(far, Math.hypot(b.x - x1, b.z - z1)); } } if (back < 1.2) rock++;
      if (far < 1.2) bad.push(`${id} ${x1.toFixed(0)},${z1.toFixed(0)} курс ${((b.yaw * 57.3) % 360).toFixed(0)} сдвиг ${far.toFixed(2)} y${b.y.toFixed(1)}/${c.ground.height(b.x, b.z).toFixed(1)}`);
    }
    console.log(`наездов ${n}, задним ходом не вышло ${rock}, застряло ${bad.length}\n` + bad.slice(0, 40).join('\n')); expect(bad.length / n).toBeLessThan(0.005); expect(rock / n).toBeLessThan(0.015);
  }, 60000);
});
