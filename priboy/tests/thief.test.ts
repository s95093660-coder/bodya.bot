import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Save } from '../shared/economy';
import { start } from '../server/index';
import { POI, THIEF_AT } from '../server/world';
import { Bot, wait } from './bot';

let dir = '', S: Awaited<ReturnType<typeof start>>, n = 0;
beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'priboy-th-')); S = await start({ PORT: '18141', HOST: '127.0.0.1', DATA_DIR: dir, SERVERS: 'Бриз', TRUST_PROXY: '1' }); });
afterAll(async () => { await S.close(); rmSync(dir, { recursive: true, force: true }); });
const enter = async (name: string) => { const b = new Bot(18141); b.ip = `10.9.0.${++n}`; await b.in({ name, story: 14 }); return b; };
/** Встаёт рядом с местом. Каждый раз чуть в стороне: иначе сервер решит, что игрок не двигался. */
const go = async (b: Bot, p: readonly number[], d = 2) => { b.pose(p[0] + d, p[1]); await wait(70); };
/** Правка профиля администратором: ранг, время прошлых дел. */
const set = async (b: Bot, f: (s: Save) => void) => { S.hub.change(b.pid, 'проверка', f); await wait(30); };
const at = (k: number) => { const h = THIEF_AT.findIndex((t) => t[2] === k); return [h, THIEF_AT[h]] as const; };

describe.concurrent('воровская карьера на сервере', () => {
  it('знакомство, скупщик и инструмент — только рядом со Шмелем', async () => {
    const a = await enter('Новичок'); await go(a, [0, 0]); expect((await a.act({ t: 'thief' })).err).toMatch(/далеко/); expect(a.save.thief.on).toBe(false); await go(a, POI.shmelNpc); expect((await a.act({ t: 'thief' })).ok).toBe(true);
    await set(a, (s) => { s.thief.bag = ['p_ring', 'p_watch']; s.thief.xp = 5000; s.rub = 50000; }); await go(a, [0, 0]); expect((await a.act({ t: 'fence' })).err).toMatch(/далеко/); expect(a.save.thief.bag.length).toBe(2); expect((await a.act({ t: 'tool', id: 'picks' })).err).toMatch(/далеко/);
    await go(a, POI.shmelNpc); const was = a.save.rub; expect((await a.act({ t: 'fence' })).ok).toBe(true); expect(a.save.rub).toBeGreaterThan(was); expect(a.save.thief.bag).toEqual([]); expect((await a.act({ t: 'tool', id: 'picks' })).ok).toBe(true); a.out();
  });
  it('карман: не чаще раза в шесть секунд и не стоя на месте', async () => {
    const a = await enter('Карманник'); await go(a, POI.shmelNpc); await a.act({ t: 'thief' }); expect((await a.act({ t: 'steal' })).ok).toBe(true); expect((await a.act({ t: 'steal' })).err).toMatch(/быстро/);
    // время прошло, но игрок не сдвинулся: значит, это программа, а не человек
    const c = [...S.hub.live.values()].find((x) => x.player === a.pid)! as unknown as { guard: { stealAt: number } }; c.guard.stealAt -= 7000; await set(a, (s) => { s.jobT.steal = 0; }); expect((await a.act({ t: 'steal' })).err).toMatch(/быстро/); await a.ride(6, 2); expect((await a.act({ t: 'steal' })).ok).toBe(true); a.out();
  });
  it('дом: дверь та самая, ранг настоящий, взять можно только то, что там лежит', async () => {
    const a = await enter('Домушник'), [h, T] = at(0), [m] = at(1); await set(a, (s) => { s.thief.on = true; }); await go(a, [T[0], T[1]]); expect((await a.act({ t: 'burg', h, k: 0 })).err).toMatch(/ранг/); await set(a, (s) => { s.thief.xp = 60 * 60; });
    await go(a, [0, 0]); expect((await a.act({ t: 'burg', h, k: 0 })).err).toMatch(/далеко/); await go(a, [T[0], T[1]]); expect((await a.act({ t: 'burg', h, k: 1 })).err).toMatch(/далеко/); expect((await a.act({ t: 'burg', h: m, k: 1 })).err).toMatch(/далеко/);
    expect((await a.act({ t: 'burg', h, k: 0 })).ok).toBe(true); expect((await a.act({ t: 'loot', i: 99 })).err).toMatch(/пусто/); expect((await a.act({ t: 'loot', i: 0 })).ok).toBe(true); expect((await a.act({ t: 'loot', i: 0 })).err).toMatch(/взято/); expect((await a.act({ t: 'out', clean: true })).ok).toBe(true); expect(a.save.thief.bag.length).toBe(1);
    expect((await a.act({ t: 'burg', h, k: 0 })).err).toMatch(/недавно/); a.out();
  });
  it('угон под заказ: взять у Толи, проехать, сдать на разборке', async () => {
    const a = await enter('Угонщик'); await set(a, (s) => { s.thief.on = true; s.thief.xp = 5000; }); await go(a, [0, 0]); expect((await a.act({ t: 'order', i: 0 })).err).toMatch(/далеко/); await go(a, POI.chopBoss); expect((await a.act({ t: 'order', i: 0 })).ok).toBe(true); await set(a, (s) => { s.thief.ord!.t -= 60000; });
    expect((await a.act({ t: 'chop', hp: 100 })).err).toMatch(/поездку/); await a.ride(180); await go(a, [0, 0]); expect((await a.act({ t: 'chop', hp: 100 })).err).toMatch(/далеко/); await go(a, POI.chop); const was = a.save.rub; expect((await a.act({ t: 'chop', hp: 100 })).ok).toBe(true); expect(a.save.rub).toBeGreaterThan(was + 1000); expect(a.save.thief.ord).toBe(null); a.out();
  });
  it('разборка любой машины: на месте и после настоящей поездки, адвокат — в центре занятости', async () => {
    const a = await enter('Разборщик'); await set(a, (s) => { s.thief.on = true; s.thief.xp = 5000; s.thief.rec = 1; s.rub = 90000; }); await go(a, [0, 0]); expect((await a.act({ t: 'scrap', id: 'volna', hp: 100 })).err).toMatch(/далеко/); await a.ride(78); await go(a, POI.chop); expect((await a.act({ t: 'scrap', id: 'volna', hp: 100 })).ok).toBe(true);
    await set(a, (s) => { s.jobT.scrap = 0; }); expect((await a.act({ t: 'scrap', id: 'volna', hp: 100 })).err).toMatch(/поездку/); expect((await a.act({ t: 'lawyer' })).err).toMatch(/центре занятости/); await go(a, POI.work); expect((await a.act({ t: 'lawyer' })).ok).toBe(true); expect(a.save.thief.rec).toBe(0); a.out();
  });
});
