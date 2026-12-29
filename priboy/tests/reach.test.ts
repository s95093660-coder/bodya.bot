import { beforeAll, describe, expect, it } from 'vitest';
import { buildCity, type City } from '../src/world/city';
import { flood, type Flood } from './flood';

let city: City, F: Flood;
beforeAll(() => { city = buildCity(); F = flood(city); if (process.env.MAP) { const [a, b, c, d, s] = process.env.MAP.split(',').map(Number); console.log(F.map(a, b, c, d, s || 1)); } }, 60000);

describe('доступность города пешком', () => {
  it('до каждого места можно дойти', () => { const bad = Object.values(city.poi).filter((p) => !F.near(p.x, p.z, 1.6)).map((p) => `${p.id} (${p.x | 0}, ${p.z | 0})`); expect(bad).toEqual([]); });
  it('до каждой ракушки можно дойти', () => { const bad = city.shells.map((s, i) => [i, s] as const).filter(([, s]) => !F.near(s[0], s[2], 1.6)).map(([i, s]) => `${i} (${s[0] | 0}, ${s[2] | 0})`); expect(bad).toEqual([]); });
  it('до мест рыбалки и остановок можно дойти', () => { expect(city.fish.filter((f) => !F.near(f[0], f[1], 1.6)).map((f) => `${f[0] | 0}, ${f[1] | 0}`)).toEqual([]); expect(city.stops.filter((s) => !F.near(s.x, s.z, 1.6)).map((s) => s.name)).toEqual([]); });
  it('в точках появления свободно', () => { const bad = Object.values(city.poi).filter((p) => p.icon && !city.col.free(p.x, p.z, 0.32)).map((p) => p.id); expect(bad).toEqual([]); });
});
