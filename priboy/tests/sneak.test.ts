// Ночные визиты: всё ли достижимо и честная ли сложность. Дом проходит вор-автомат по тем же правилам, что и человек.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { inflate, unpak } from '../src/core/bin';
import { Nav, Sneak, type Layout, type Thing } from '../src/game/sneak';
import { capacity, haul, LOOT_BY, PLACES } from '../shared/thief';
import { Burglar } from './burglar';

const f = readFileSync('src/assets/heist/rooms.pak'), z = new Uint8Array(f.buffer, f.byteOffset, f.length), size = new DataView(z.buffer, z.byteOffset).getUint32(0, true), b = unpak(inflate(z.subarray(4), size)), n = new DataView(b).getUint32(0, true);
const PLANS = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))).plans as Layout[];

/** Один визит. Возвращает итог, сколько унёс и за сколько секунд. */
function visit(k: number, seed: number, care: boolean, day = false, soles = false) {
  const cap = capacity('backpack'), ids = haul(k, seed), s: Sneak = new Sneak(PLANS[k], { k, time: PLACES[k].time, soles, day, seed, weight: (): number => bot.kg, lit: () => 0.12 }, ids.map((id) => ({ id, w: LOOT_BY[id].w, safe: !!LOOT_BY[id].safe }))), bot: Burglar = new Burglar(s, care, cap), dt = 1 / 30;
  let hold = 0, what: Thing | null = null, alarm = false, why = '', got = 0; const mark = () => { for (const e of s.notes) if (e.t === 'alarm') { alarm = true; why = e.s ?? ''; } s.notes.length = 0; };
  while (!s.over && s.t < 200) {
    if (hold > 0) { hold -= dt; s.step(dt, 0, 0, 0, false); const q = what as Thing | null; if (hold <= 0 && q) { q.got = true; got++; bot.got(q); s.hear(0.035 + q.w * 0.011, s.me.x, s.me.z); what = null; } mark(); continue; }
    const m = bot.next(dt); if (m.leave) { s.leave(); break; } if (m.take) { what = m.take; hold = what.safe ? 5 : 0.5 + what.w * 0.055; } s.step(dt, m.dx, m.dz, m.mag, m.run); mark();
  }
  return { over: s.over, alarm, why, got, n: ids.length, t: s.t };
}
const many = (k: number, care: boolean, N = 24, day = false) => { const R = Array.from({ length: N }, (_, i) => visit(k, (i + 1) * 7919, care, day)), out = R.filter((r) => r.over === 'out').length, why: Record<string, number> = {}; for (const r of R) if (r.alarm) why[r.why] = (why[r.why] ?? 0) + 1; return { out: out / N, alarm: R.filter((r) => r.alarm).length / N, got: R.reduce((a, r) => a + (r.over === 'out' ? r.got : 0), 0) / Math.max(1, out), t: R.reduce((a, r) => a + r.t, 0) / N, why }; };

describe('ночные визиты', () => {
  test.each([0, 1, 2])('дом %i: до каждой вещи и точки можно дойти', (k) => {
    const L = PLANS[k], N = new Nav(L), d = L.nodes.door, go = (x: number, zz: number, r: number, id: string) => { const P = N.path(d[0], d[2], x, zz), e = P[P.length - 1]; expect(e && Math.hypot(e[0] - x, e[1] - zz), id).toBeLessThan(r); };
    for (const [id, S] of Object.entries(L.slots)) for (const s of S) go(s[0], s[2], 1.25, id); (L.nodes.patrol ?? []).forEach((p, i) => go(p[0], p[1], 0.35, 'пост ' + i)); if (L.nodes.safe) go(L.nodes.safe[0], L.nodes.safe[2], 0.5, 'сейф'); if (L.nodes.bedside) go(L.nodes.bedside[0], L.nodes.bedside[2], 0.6, 'у кровати');
  });
  test('в каждом доме хватает мест под добычу', () => { for (const k of [0, 1, 2]) for (let i = 1; i < 60; i++) for (const id of haul(k, i * 7919)) expect(PLANS[k].slots[LOOT_BY[id].safe ? 'safe' : id], `${k} ${id}`).toBeTruthy(); });
  test('аккуратный вор уходит чисто, торопливый рискует', () => {
    const T = [0, 1, 2].map((k) => ({ care: many(k, true), rush: many(k, false) })); if (process.env.SHOW) for (const [k, q] of T.entries()) console.log(k, 'аккуратно', JSON.stringify(q.care), '\n  наспех', JSON.stringify(q.rush), '\n  днём', JSON.stringify(many(k, true, 24, true)));
    for (const [k, q] of T.entries()) { expect(q.care.out, `дом ${k}: уходит`).toBeGreaterThan(0.9); expect(q.care.alarm, `дом ${k}: чисто`).toBeLessThan(0.25); expect(q.care.got, `дом ${k}: добыча`).toBeGreaterThan(3.5); expect(q.rush.alarm, `дом ${k}: наспех шумно`).toBeGreaterThan(q.care.alarm + 0.1); }
  }, 60000);
});
