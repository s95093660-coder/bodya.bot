import { beforeAll, describe, expect, it } from 'vitest';
import { ICONS } from '../src/ui/icons';
import { buildCity, type City } from '../src/world/city';

let c: City; beforeAll(() => { c = buildCity(); }, 60000);
describe('остановки и маршруты', () => {
  it('павильон не загораживает вход', () => { const bad: string[] = []; for (const s of c.stops) for (const p of Object.values(c.poi)) if (p.icon) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 9) bad.push(`${s.name} — ${p.id}: ${d.toFixed(1)} м`); } expect(bad).toEqual([]); });
  it('значки мест нарисованы', () => { expect(Object.values(c.poi).filter((p) => p.icon && p.icon !== 'eye' && !(p.icon in ICONS)).map((p) => `${p.id}: ${p.icon}`)).toEqual([]); });
  it('к остановке приводят по ходу движения', () => { for (let i = 0; i < c.stops.length; i++) { const a = c.stops[i], b = c.stops[(i + 1) % c.stops.length], r = c.roads.route(a.bx, a.bz, b.bx, b.bz, { yaw: Math.atan2(a.dx, a.dz), dir: [b.dx, b.dz] }), p = r[r.length - 2], q = r[r.length - 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; expect(((q.x - p.x) * b.dx + (q.z - p.z) * b.dz) / l, `${a.name} → ${b.name}`).toBeGreaterThan(0.7); } });
  it('маршрут не длиннее прямого больше чем в несколько раз', () => { for (const p of Object.values(c.poi)) { const L = c.roads.length(c.spawn.x, c.spawn.z, p.x, p.z), d = Math.hypot(p.x - c.spawn.x, p.z - c.spawn.z); expect(L, p.id).toBeLessThan(d * 2.6 + 500); } });
});
