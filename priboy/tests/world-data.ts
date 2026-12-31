// Общая часть скрипта scripts/world.ts и теста: город → таблица координат для сервера.
import { RACES } from '../shared/catalog';
import { buildCity } from '../src/world/city';

export function serverWorld(): string {
  const c = buildCity(), r = (v: number) => Math.round(v * 10) / 10, poi = Object.fromEntries(Object.entries(c.poi).map(([k, p]) => [k, [r(p.x), r(p.z)]])), race: Record<string, number> = {};
  for (const R of RACES) { let l = 0; for (let i = 1; i < R.path.length; i++) { const a = c.roads.byId.get(R.path[i - 1])!, b = c.roads.byId.get(R.path[i])!, p = c.roads.route(a.x, a.z, b.x, b.z); for (let k = 1; k < p.length; k++) l += Math.hypot(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z); } race[R.id] = Math.round(l * R.laps); }
  const J = (v: unknown) => JSON.stringify(v).replace(/"([A-Za-z]\w*)":/g, ' $1: ').replace(/"/g, "'").replace(/\],(?=\[)/g, '], ');
  return `// Создано скриптом scripts/world.ts из карты города. Руками не править: npm run world\nexport const POI: Record<string, [number, number]> = ${J(poi)};\nexport const SHELL_AT: [number, number][] = ${J(c.shells.map((s) => [r(s[0]), r(s[2])]))};\nexport const FISH_AT: [number, number][] = ${J(c.fish.map((f) => [r(f[0]), r(f[1])]))};\n/** Длина трассы со всеми кругами, м. */\nexport const RACE_LEN: Record<string, number> = ${J(race)};\n/** Дома и чёрные ходы для ночных визитов: x, z, вид (0 дача, 1 магазин, 2 коттедж). */\nexport const THIEF_AT: [number, number, number][] = ${J(c.targets.map((t) => [r(t.x), r(t.z), t.k]))};\n`;
}
