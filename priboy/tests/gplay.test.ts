import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PACKS, STARTER } from '../shared/catalog';
import { start } from '../server/index';
import { Bot, wait } from './bot';
import { fakeGoogle, type FakeGoogle } from './google.mjs';

let dir = '', S: Awaited<ReturnType<typeof start>>, G: FakeGoogle;
const P = PACKS[1], T = (s: string) => `${s}.AO-J1Ox_test-token-0123456789`;
beforeAll(async () => { G = await fakeGoogle(); dir = mkdtempSync(join(tmpdir(), 'priboy-gp-')); S = await start({ PORT: '18121', HOST: '127.0.0.1', DATA_DIR: dir, SERVERS: 'Бриз', TRUST_PROXY: '1', ...G.env }); });
afterAll(async () => { await S.close(); await G.close(); rmSync(dir, { recursive: true, force: true }); });
/** Входит в игру и возвращает метку своего профиля. */
const enter = async (name: string, o = {}) => { const b = new Bot(18121); b.ip = `10.8.0.${1 + Math.floor(Math.random() * 250)}`; await b.in({ name, ...o }); return b; };
const mark = (b: Bot) => S.db.mark(b.pid);

describe('покупки Google Play', () => {
  it('оплаченная покупка выдаётся один раз и гасится', async () => {
    const a = await enter('Покупатель'), was = a.save.pearl, tok = T('good'); G.bought.set(tok, { sku: P.sku, acct: mark(a) });
    a.raw({ t: 'gplay', id: 'r1', sku: P.sku, token: tok }); expect((await a.wait('paid')).id).toBe('r1'); expect(a.save.pearl).toBe(was + P.pearls * 2 + P.bonus);
    // приложение не получило ответ и прислало тот же номер ещё раз
    a.raw({ t: 'gplay', id: 'r2', sku: P.sku, token: tok }); expect((await a.wait('paid')).id).toBe('r2'); expect(a.save.pearl).toBe(was + P.pearls * 2 + P.bonus);
    await wait(80); expect(G.used).toContain(tok); expect(G.logins).toBe(1); const row = S.db.payments(5)[0]; expect(row).toMatchObject({ rub: 0, status: 'paid', ext: 'GPA.1111-2222-3333-44444' }); a.out();
  });
  it('два одинаковых запроса сразу не удваивают товар', async () => {
    const a = await enter('Спешка'), was = a.save.pearl, tok = T('twice'); G.bought.set(tok, { sku: P.sku, acct: mark(a) });
    a.raw({ t: 'gplay', id: 'x1', sku: P.sku, token: tok }); a.raw({ t: 'gplay', id: 'x2', sku: P.sku, token: tok }); await a.wait('paid'); await a.wait('paid'); expect(a.save.pearl).toBe(was + P.pearls * 2 + P.bonus); a.out();
  });
  it('чужая, выдуманная, неоплаченная и подменённая покупка не проходят', async () => {
    const a = await enter('Хитрец'), b = await enter('Хозяин'), was = a.save.pearl;
    const no = async (sku: string, token: string, re: RegExp) => { a.raw({ t: 'gplay', id: 'n', sku, token }); expect((await a.wait('pay')).err).toMatch(re); await wait(30); };
    G.bought.set(T('alien'), { sku: P.sku, acct: mark(b) }); await no(P.sku, T('alien'), /другого профиля/);
    await no(P.sku, T('invented'), /не подтвердил/); await no('pearl_3000', T('alien'), /не подтвердил/); await no('нет', T('alien'), /Нет такого товара/); await no(P.sku, '../../x', /Нет такого товара/);
    G.bought.set(T('cash'), { sku: P.sku, acct: mark(a), state: 2 }); await no(P.sku, T('cash'), /обрабатывается/); G.bought.set(T('off'), { sku: P.sku, acct: mark(a), state: 1 }); await no(P.sku, T('off'), /не подтвердил/); expect(a.save.pearl).toBe(was);
    // хозяин свою покупку получает, и после этого она никому больше не подходит
    b.raw({ t: 'gplay', id: 'm', sku: P.sku, token: T('alien') }); await b.wait('paid'); await no(P.sku, T('alien'), /уже выдана/); a.out(); b.out();
  });
  it('Google недоступен: ошибка понятная, покупка ждёт и потом выдаётся', async () => {
    const a = await enter('Терпение'), was = a.save.pearl, tok = T('later'); G.bought.set(tok, { sku: P.sku, acct: mark(a) }); G.down = true;
    a.raw({ t: 'gplay', id: 'd1', sku: P.sku, token: tok }); expect((await a.wait('pay')).err).toMatch(/не пропала/); G.down = false; expect(a.save.pearl).toBe(was);
    a.raw({ t: 'gplay', id: 'd2', sku: P.sku, token: tok }); await a.wait('paid'); expect(a.save.pearl).toBeGreaterThan(was); a.out();
  });
  it('пропуск к Google протух: сервер берёт новый сам', async () => {
    const a = await enter('Пропуск'), tok = T('pass'), n = G.logins; G.bought.set(tok, { sku: P.sku, acct: mark(a) }); G.pass = 'pass-2'; a.raw({ t: 'gplay', id: 'p1', sku: P.sku, token: tok }); await a.wait('paid'); expect(G.logins).toBe(n + 1); a.out();
  });
  it('игрок ушёл, пока Google отвечал: товар ждёт в профиле', async () => {
    const a = await enter('Беглец'), was = a.save.pearl, tok = T('gone'); G.bought.set(tok, { sku: P.sku, acct: mark(a) }); a.raw({ t: 'gplay', id: 'g1', sku: P.sku, token: tok }); await wait(6); a.ws.terminate(); await wait(160);
    const b = await enter('Беглец', { token: a.token }); expect(b.save.pearl).toBe(was + P.pearls * 2 + P.bonus); b.out();
  });
  it('набор новичка дважды превращается в жемчуг, проверочная покупка помечена', async () => {
    const a = await enter('Новичок'); for (const [i, n] of ['s1', 's2'].entries()) { G.bought.set(T(n), { sku: STARTER.sku, acct: mark(a), test: true }); const was = a.save.pearl; a.raw({ t: 'gplay', id: n, sku: STARTER.sku, token: T(n) }); await a.wait('paid'); expect(a.save.pearl).toBe(was + (i ? STARTER.rub : STARTER.pearls)); }
    expect(S.db.payments(1)[0].ext).toMatch(/^проверка GPA/); a.out();
  });
  it('сервер без ключа честно отказывает', async () => {
    const d = mkdtempSync(join(tmpdir(), 'priboy-gp2-')), Z = await start({ PORT: '18122', HOST: '127.0.0.1', DATA_DIR: d, SERVERS: 'Бриз' }), b = new Bot(18122); await b.in({ name: 'Без кассы' }); b.raw({ t: 'gplay', id: 'q', sku: P.sku, token: T('x') }); expect((await b.wait('pay')).err).toMatch(/не принимает/); b.out(); await Z.close(); rmSync(d, { recursive: true, force: true });
  });
});
