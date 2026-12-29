// Сжатые сетки: распаковка своя и браузерная дают одно и то же, индексы не выходят за вершины.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { inflate, unpak } from '../src/core/bin';
import { CARS } from '../src/entities/carspec';
import { CAR_PRICE } from '../shared/catalog';

const read = (f: string) => { const b = readFileSync(new URL(f, import.meta.url)), size = b.readUInt32LE(0), z = new Uint8Array(b.buffer, b.byteOffset + 4, b.length - 4); return { size, z, raw: new Uint8Array(inflateRawSync(z)) }; };
const files = { cars: '../src/assets/cars/cars.pak', people: '../src/assets/people/people.pak' };
const head = (a: ArrayBuffer) => { const n = new DataView(a).getUint32(0, true); return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))), base: 4 + n }; };
const pad = (k: number) => (k + 3) & ~3;

describe('сжатые сетки', () => {
  for (const [k, f] of Object.entries(files)) it(`${k}: своя распаковка совпадает с zlib`, () => { const { size, z, raw } = read(f); expect(raw.length).toBe(size); expect(Buffer.compare(Buffer.from(inflate(z, size)), Buffer.from(raw))).toBe(0); });
  it('машины: есть кузов для каждой модели, индексы в пределах', () => {
    const a = unpak(read(files.cars).raw), { h, base } = head(a); for (const c of CARS) expect(h.cars[c.id], c.id).toBeTruthy(); for (const id of Object.keys(CAR_PRICE)) expect(h.cars[id], id).toBeTruthy();
    type R = { n: number; i: number; o: number; s: number } | null; const all: R[] = Object.values(h.cars as Record<string, { half: R[]; full: R[]; turn?: R[]; parts: Record<string, R[]> }>).flatMap((c) => [...c.half, ...c.full, ...(c.turn ?? []), ...Object.values(c.parts).flat()]); all.push(...(Object.values(h.rims).flat() as R[]), ...(Object.values(h.kit).flat() as R[]));
    let n = 0; for (const r of all) { if (!r) continue; const o = base + r.o + pad(r.n * 6) + pad(r.n * 4) + pad(r.n) * 2, idx = new Uint16Array(a, o, r.i); let m = 0; for (const x of idx) m = Math.max(m, x); expect(m).toBe(r.n - 1); expect(r.s).toBeLessThanOrEqual(r.i); n++; } expect(n).toBeGreaterThan(100);
  });
  it('люди: индексы в пределах, веса костей складываются в единицу', () => {
    const a = unpak(read(files.people).raw), { h, base } = head(a); for (const q of Object.values(h.parts) as Record<string, { n: number; i: number; o: number }>[]) for (const r of Object.values(q)) { const n = r.n; let o = base + r.o + pad(n * 6) * 2 + pad(n * 4) + pad(n * 3) * 2; const si = new Uint8Array(a, o, n * 4); o += pad(n * 4); const sw = new Uint8Array(a, o, n * 4); o += pad(n * 4) + pad(n) * 2; const idx = new Uint16Array(a, o, r.i); let m = 0; for (const x of idx) m = Math.max(m, x); expect(m).toBeLessThan(n); for (let i = 0; i < n; i += 7) { const w = sw[i * 4] + sw[i * 4 + 1] + sw[i * 4 + 2] + sw[i * 4 + 3]; expect(Math.abs(w - 255)).toBeLessThan(4); expect(Math.max(si[i * 4], si[i * 4 + 1], si[i * 4 + 2], si[i * 4 + 3])).toBeLessThan(17); } }
  });
});
