// Заливка пешеходной сетки: куда можно дойти ногами от вокзала.
import type { City } from '../src/world/city';

export interface Flood { near(x: number, z: number, r: number): boolean; map(x0: number, z0: number, x1: number, z1: number, st?: number): string }
export function flood(city: City): Flood {
  const N = 1536, H = 768, seen = new Uint8Array(N * N), yy = new Float32Array(N * N).fill(NaN), Q = new Int32Array(N * N); let a = 0, b = 0;
  const ok = (x: number, z: number) => city.ground.height(x, z) > -0.55 && city.col.free(x, z, 0.34, city.ground.height(x, z));
  const y = (i: number, j: number) => { const k = j * N + i; if (Number.isNaN(yy[k])) yy[k] = ok(i - H, j - H) ? city.ground.height(i - H, j - H) : -99; return yy[k]; };
  const si = Math.round(city.spawn.x) + H, sj = Math.round(city.spawn.z) + H, s = sj * N + si; seen[s] = 1; Q[b++] = s; y(si, sj);
  while (a < b) { const k = Q[a++], i = k % N, j = (k / N) | 0, h = yy[k] === -99 ? city.ground.height(i - H, j - H) : yy[k]; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + p, v = j + q; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const m = v * N + u; if (seen[m]) continue; const g = y(u, v); if (g === -99 || Math.abs(g - h) > 0.58) continue; seen[m] = 1; Q[b++] = m; } }
  return {
    near(x, z, r) { for (let i = Math.floor(x - r); i <= x + r; i++) for (let j = Math.floor(z - r); j <= z + r; j++) if (Math.hypot(i - x, j - z) <= r && seen[(j + H) * N + i + H]) return true; return false; },
    /** Карта: точка — дойти можно, буква — высота недоступного места, ~ — глубина, # — препятствие. */
    map(x0, z0, x1, z1, st = 1) { let s = `x ${x0}..${x1}\n`; for (let z = z0; z <= z1; z += st) { let l = String(z).padStart(4) + ' '; for (let x = x0; x <= x1; x += st) { const h = city.ground.height(x, z); l += seen[(z + H) * N + x + H] ? '.' : !city.col.free(x, z, 0.34, city.ground.height(x, z)) ? '#' : h < -0.55 ? '~' : Math.min(9, Math.max(0, Math.round(h))).toString(); } s += l + '\n'; } return s; },
  };
}
