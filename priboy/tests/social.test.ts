// Игра вместе: несколько серверов, личный сервер, друзья, команда, поездки, общая оплата, гонка с друзьями.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JOB, xpNeed } from '../shared/catalog';
import { CREW, SHARE } from '../shared/economy';
import { MSG_ROAD, NET_CARS, SEATS } from '../shared/proto';
import { roomList } from '../server/config';
import { start } from '../server/index';
import { POI } from '../server/world';
import { Bot as Client, wait } from './bot';

let dir = '', S: Awaited<ReturnType<typeof start>>;
const PORT = 18098;
class Bot extends Client { constructor() { super(PORT); } }
const bot = (name: string, o: Record<string, unknown> = {}) => new Bot().in({ name, ...o });
beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'priboy-')); S = await start({ PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_KEY: 'test-key-test-key-1234', SERVERS: 'Бриз:60, Маяк:60, Шторм:2, Коралл:60, Тихий:60, Пустой:60', MAX_PLAYERS: '200' }); });
afterAll(async () => { await S.close(); rmSync(dir, { recursive: true, force: true }); });
const car = (id: string) => NET_CARS.indexOf(id) + 1;
/** Делает двоих друзьями. */
const pals = async (a: Client, b: Client) => { a.raw({ t: 'friend', do: 'add', num: b.num }); await b.wait('friend', (m) => m.ev === 'ask'); b.raw({ t: 'friend', do: 'yes', id: a.pid }); expect((await a.wait('friend', (m) => m.ev === 'new')).f.id).toBe(b.pid); };
/** Ставит второго в команду первого. */
const team = async (a: Client, b: Client) => { a.raw({ t: 'team', do: 'ask', id: b.pid }); expect((await b.wait('invite')).from.id).toBe(a.pid); b.raw({ t: 'team', do: 'yes', id: a.pid }); expect(await b.wait('team', (m) => m.l.some((q: any) => q.id === a.pid))).toBeTruthy(); await a.wait('team', (m) => m.l.some((q: any) => q.id === b.pid)); };

describe.concurrent('серверы', () => {
  it('настройка SERVERS: имена, места, повторы', () => {
    expect(roomList('Бриз:150, Маяк, маяк ,,Шторм', 300)).toEqual([{ name: 'Бриз', max: 150 }, { name: 'Маяк', max: 100 }, { name: 'Шторм', max: 100 }]); expect(roomList('', 200)).toEqual([{ name: 'Бриз', max: 200 }]);
  });
  it('список открыт титру, выбранный сервер и переход между ними', async () => {
    const r = await fetch(`http://127.0.0.1:${PORT}/servers`), j = (await r.json()) as any; expect(r.headers.get('access-control-allow-origin')).toBe('*'); expect(j.l.map((q: any) => q.name)).toEqual(['Бриз', 'Маяк', 'Шторм', 'Коралл', 'Тихий', 'Пустой']);
    const a = await bot('Сосед А', { room: 'маяк' }), b = await bot('Сосед Б', { room: 'коралл' }); expect([a.room.name, b.room.name]).toEqual(['Маяк', 'Коралл']); a.pose(0, 0); b.pose(10, 0); await wait(260); expect(a.snaps.length).toBe(0); expect(a.has('peer')).toBe(false);
    a.raw({ t: 'chat', m: 'меня слышно?' }); await wait(60); expect(b.has('chat')).toBe(false);
    b.raw({ t: 'room', id: 'маяк' }); expect((await b.wait('room')).room.id).toBe('маяк'); expect((await a.wait('peer', (m) => m.name === 'Сосед Б')).pid).toBe(b.pid); b.raw({ t: 'chat', m: 'теперь да' }); expect((await a.wait('chat', (m) => m.m === 'теперь да'))).toBeTruthy();
    await wait(4050); b.raw({ t: 'room', id: 'коралл' }); await b.wait('room'); expect((await a.wait('gone')).id).toBe(b.id); a.out(); b.out();
  }, 9000);
  it('заполненный сервер не пускает, но без города игрок не остаётся; обрыв связи возвращает на свой', async () => {
    const a = await bot('Полный 1', { room: 'шторм' }), b = await bot('Полный 2', { room: 'шторм' }), c = await bot('Полный 3', { room: 'шторм' }); expect(b.room.id).toBe('шторм'); expect(c.room.id).not.toBe('шторм'); expect((await c.wait('tip')).m).toMatch(/нет мест/);
    a.ws.terminate(); await wait(40); const d = await bot('x', { token: a.token }); expect(d.room.id).toBe('шторм'); b.out(); c.out(); d.out();
  });
  it('личный сервер: код, свои настройки, хозяин может попросить уйти', async () => {
    const a = await bot('Хозяин', { room: 'бриз' }), b = await bot('Гость', { room: 'бриз' }), c = await bot('Чужой', { room: 'бриз' }); a.raw({ t: 'own', do: 'make', name: 'Наша бухта', world: { hour: 21, sky: 'rain', cars: 9, лишнее: 1 } }); const own = (await a.wait('own')).own; expect(own.code).toMatch(/^\d{6}$/); expect(own.world).toEqual({ hour: 21, sky: 'rain', cars: 1 });
    a.raw({ t: 'room', own: 1 }); expect((await a.wait('room')).room.host).toBe('Хозяин'); c.raw({ t: 'room', id: `own:${a.pid}` }); expect((await c.wait('tip')).m).toMatch(/по коду/); expect(JSON.stringify(await (await fetch(`http://127.0.0.1:${PORT}/servers`)).json())).not.toContain('бухта');
    b.raw({ t: 'room', code: own.code }); expect((await b.wait('room')).room.world.sky).toBe('rain'); expect((await a.wait('sys', (m) => /Гость/.test(m.m)))).toBeTruthy(); a.raw({ t: 'own', do: 'set', world: { hour: 6, sky: '', cars: 0 } }); expect((await b.wait('world')).world).toEqual({ hour: 6, sky: '', cars: 0 });
    a.raw({ t: 'own', do: 'get' }); await wait(30); a.raw({ t: 'own', do: 'kick', id: b.pid }); expect((await b.wait('room', (m) => !!m.why)).room.host).toBeUndefined(); await wait(4050); b.raw({ t: 'room', code: own.code }); expect((await b.wait('tip')).m).toMatch(/закрыл/);
    a.raw({ t: 'own', do: 'code' }); const again = (await a.wait('own', (m) => m.own.code !== own.code)).own.code; c.raw({ t: 'room', code: own.code }); expect((await c.wait('tip', (m) => /кодом/.test(m.m)))).toBeTruthy(); expect(again).toMatch(/^\d{6}$/);
    a.out(); await wait(40); const d = await bot('По ссылке', { join: again }); expect(d.room.host).toBe('Хозяин'); b.out(); c.out(); d.out();
  }, 9000);
});

describe.concurrent('друзья', () => {
  it('заявка по номеру, согласие, кто в игре, удаление', async () => {
    const a = await bot('Друг А', { room: 'бриз' }), b = await bot('Друг Б', { room: 'маяк' }); expect(a.num).toMatch(/^\d{7}$/); a.raw({ t: 'friend', do: 'add', num: b.num }); const q = await b.wait('friend'); expect([q.ev, q.f.name, q.f.st, q.f.room]).toEqual(['ask', 'Друг А', 'in', undefined]);
    b.raw({ t: 'friend', do: 'yes', id: a.pid }); expect((await a.wait('friend')).f.room.name).toBe('Маяк'); a.raw({ t: 'friend', do: 'list' }); expect((await a.wait('friends', (m) => m.l[0]?.st === 'ok')).l[0]).toMatchObject({ id: b.pid, on: true, room: { id: 'маяк' }, doing: 'Гуляет' });
    b.out(); expect((await a.wait('friend', (m) => m.ev === 'off')).f.on).toBe(false); const c = await bot('x', { token: b.token }); expect((await a.wait('friend', (m) => m.ev === 'on'))).toBeTruthy(); c.raw({ t: 'friend', do: 'del', id: a.pid }); expect((await a.wait('friends', (m) => m.l.length === 0))).toBeTruthy(); a.out(); c.out();
  });
  it('отказ молчит, закрытый игрок не пишет и не зовёт', async () => {
    const a = await bot('Назойливый', { room: 'тихий' }), b = await bot('Спокойный', { room: 'тихий' }); a.raw({ t: 'friend', do: 'add', name: 'спокойный' }); await b.wait('friend'); b.raw({ t: 'friend', do: 'no', id: a.pid }); await wait(40); a.raw({ t: 'friend', do: 'add', num: b.num }); expect((await a.wait('tip', (m) => /отправлена/.test(m.m)))).toBeTruthy(); await wait(40); expect(b.has('friend')).toBe(false);
    b.raw({ t: 'friend', do: 'block', id: a.pid }); await wait(40); a.raw({ t: 'chat', m: 'привет соседям' }); a.raw({ t: 'team', do: 'ask', id: b.pid }); expect(await a.wait('chat')).toBeTruthy(); await wait(60); expect([b.has('chat'), b.has('invite')]).toEqual([false, false]);
    b.raw({ t: 'friend', do: 'free', id: a.pid }); await wait(30); a.raw({ t: 'team', do: 'ask', id: b.pid }); await wait(60); a.out(); b.out();
  });
  it('ссылка-приглашение: друзья, один сервер, команда и подарок обоим', async () => {
    const a = await bot('Зовущий', { room: 'коралл' }), bad = await bot('Подбор', { join: `${a.num}-000000`, room: 'тихий' }); await wait(30); expect(a.has('friend')).toBe(false);
    const b = await bot('Приведённый', { join: `${a.num}-${a.key}`, room: 'бриз' }); expect(b.room.id).toBe('коралл'); expect((await b.wait('team', (m) => m.l.length === 2)).lead).toBe(a.pid); expect((await a.wait('friend', (m) => m.ev === 'new')).f.id).toBe(b.pid);
    const c = S.hub.players.get(b.pid)!, h = S.hub.players.get(a.pid)!, was = h.save!.rub; c.save!.xp = xpNeed(1) + xpNeed(2) + xpNeed(3) - 1; b.save.xp = c.save!.xp; b.pose(POI.shmelNpc[0], POI.shmelNpc[1]); await wait(30); expect(await b.act({ t: 'thief' })).toEqual({ ok: true }); expect((await a.wait('tip', (m) => /освоился/.test(m.m)))).toBeTruthy(); expect(h.save!.rub).toBe(was + 15000); expect(S.db.inviter(b.pid)).toBe(0); a.out(); b.out(); bad.out();
  });
});

describe.concurrent('команда', () => {
  it('зовёт к себе на сервер, видит своих, общается отдельно, распадается', async () => {
    const a = await bot('Командир', { room: 'бриз' }), b = await bot('Боец', { room: 'маяк' }), x = await bot('Лишний', { room: 'бриз' }); await team(a, b); expect(b.room.id).toBe('бриз'); a.pose(100, 100); b.pose(130, 100); expect((await a.wait('mates', () => true, 2500)).l[0].slice(0, 3)).toEqual([b.pid, 130, 100]);
    b.raw({ t: 'chat', m: 'секрет', team: true }); expect((await a.wait('chat', (m) => m.team)).m).toBe('секрет'); await wait(40); expect(x.has('chat', (m) => m.m === 'секрет')).toBe(false); a.raw({ t: 'mark', x: 5.4, z: -9, name: '<b>Порт' }); expect(await b.wait('mark')).toMatchObject({ id: a.pid, x: 5, z: -9, name: 'bПорт' });
    b.raw({ t: 'go', id: a.pid }); expect(await b.wait('go')).toMatchObject({ x: 100, z: 100, name: 'Командир' }); b.raw({ t: 'go', id: a.pid }); expect((await b.wait('tip', (m) => /через/.test(m.m)))).toBeTruthy();
    a.raw({ t: 'team', do: 'leave' }); expect((await b.wait('team', (m) => m.l.length === 0))).toBeTruthy(); a.out(); b.out(); x.out();
  });
  it('не больше четырёх, командир убирает и передаёт', async () => {
    const L = await Promise.all([1, 2, 3, 4, 5].map((i) => bot('Пятеро ' + i, { room: 'коралл' }))), [a, b, c, d, e] = L; await team(a, b); await team(a, c); await team(a, d); a.raw({ t: 'team', do: 'ask', id: e.pid }); expect((await a.wait('tip', (m) => /не больше/.test(m.m)))).toBeTruthy();
    b.raw({ t: 'team', do: 'out', id: c.pid }); await wait(40); expect(S.hub.social.size(a.pid)).toBe(4); a.raw({ t: 'team', do: 'lead', id: b.pid }); await b.wait('team', (m) => m.lead === b.pid); b.raw({ t: 'team', do: 'out', id: c.pid }); await wait(40); expect(S.hub.social.size(a.pid)).toBe(3); for (const q of L) q.out();
  });
  it('в машину друга: место, закрытые двери, дорога водителя, выход', async () => {
    const a = await bot('Водитель', { room: 'пустой' }), b = await bot('Пассажир', { room: 'пустой' }), c = await bot('Прохожий', { room: 'пустой' }), k = car('katran'); a.pose(0, 0, { car: k }); b.pose(4, 0); c.pose(0, 5); await wait(150); b.raw({ t: 'ride', id: a.id }); expect(await b.wait('ride')).toMatchObject({ id: a.id, seat: 1 }); expect((await a.wait('peer', (m) => m.pid === b.pid && m.ride)).ride).toEqual([a.id, 1]);
    expect(SEATS.katran).toBe(1); c.raw({ t: 'ride', id: a.id }); expect((await c.wait('ride')).why).toMatch(/мест нет/); const road = new Uint8Array(42).fill(7); road[0] = MSG_ROAD; a.ws.send(road); await wait(40); expect(b.roads[0]?.length).toBe(42); expect(c.roads.length).toBe(0);
    a.pose(0, 1, { car: 0 }); expect((await b.wait('ride', (m) => !m.id)).why).toBe('Приехали'); await wait(60); a.raw({ t: 'door', v: 1 }); a.pose(0, 2, { car: car('nord') }); await wait(30); b.raw({ t: 'ride', id: a.id }); expect((await b.wait('ride')).why).toMatch(/закрыты/); await team(a, b); b.raw({ t: 'ride', id: a.id }); expect((await b.wait('ride')).id).toBe(a.id);
    a.raw({ t: 'drop', id: b.id }); expect((await b.wait('ride', (m) => !m.id)).why).toMatch(/выйти/); a.pose(3, 2, { car: car('nord'), vx: 20 }); await wait(30); c.raw({ t: 'ride', id: a.id }); expect((await c.wait('ride')).why).toBeTruthy(); a.out(); b.out(); c.out();
  });
  it('работа вместе: прибавка водителю, доля другу, подделка не проходит', async () => {
    const a = await bot('Работник', { room: 'тихий' }), b = await bot('Помощник', { room: 'тихий' }); await team(a, b); expect((await a.act({ t: 'hire', job: 'courier' })).ok).toBe(true); const m = a.save.rub, k = b.save.rub; a.raw({ t: 'job', id: 'courier' }); a.pose(0, 40); b.pose(10, 40);
    for (let i = 0; i < 9; i++) { await a.ride(18); b.pose(a.at.x, 50); } await wait(700); expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 1, crew: 1 })).ok).toBe(true); const J = JOB.courier, pay = (J.base + J.per100 * 2) * (1 + J.bonus); expect(a.save.rub - m).toBe(Math.round(pay * (1 + CREW)));
    const got = await b.wait('share'); expect(got).toMatchObject({ name: 'Работник', job: 'courier' }); expect(got.rub).toBe(Math.round((Math.round(pay * (1 + CREW)) * SHARE) / 10) * 10); expect(b.save.rub - k).toBe(got.rub); expect((await b.act({ t: 'share', rub: 9999, xp: 99 })).ok).toBe(false);
    a.raw({ t: 'job', id: 'courier' }); b.pose(900, 900); const w = a.save.rub; for (let i = 0; i < 5; i++) await a.ride(18); await wait(200); expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 0, crew: 3 })).ok).toBe(false); await wait(20); expect(a.save.rub - w).toBeLessThan((J.base + J.per100 * 2) * 1.1); a.out(); b.out();
  }, 12000);
  it('гонка с командой: общий старт, место присуждает сервер', async () => {
    const a = await bot('Гонщик 1', { room: 'бриз', story: 6 }), b = await bot('Гонщик 2', { room: 'бриз', story: 6 }); await team(a, b); a.raw({ t: 'trace', do: 'go', id: 'emb' }); expect(await b.wait('trace')).toMatchObject({ do: 'ask', id: 'emb', name: 'Гонщик 1' }); b.raw({ t: 'trace', do: 'yes' }); const s = await a.wait('trace', (m) => m.do === 'start'); expect(s.l.map((q: any) => q.id)).toEqual([a.pid, b.pid]); expect(s.at).toBeGreaterThan(Date.now() + 4000);
    for (const q of [a, b]) { const c = S.hub.players.get(q.pid)!; c.save!.rub = q.save.rub = 90000; expect((await q.act({ t: 'raceFee', id: 'emb' })).ok).toBe(true); const g = c.guard as any; g.race.at -= 300000; g.race.from -= 90000; const old = Date.now() - 300000; c.save!.jobT.race_emb = q.save.jobT.race_emb = old; }
    b.raw({ t: 'trace', do: 'at', k: 3.26 }); expect(await a.wait('trace')).toMatchObject({ do: 'at', id: b.pid, k: 3.3 }); b.raw({ t: 'trace', do: 'fin' }); expect((await a.wait('trace', (m) => m.do === 'fin')).place).toBe(1); a.raw({ t: 'trace', do: 'fin' }); expect((await b.wait('trace', (m) => m.do === 'fin' && m.id === a.pid)).place).toBe(2);
    expect((await a.act({ t: 'race', id: 'emb', place: 1, time: 90000 }, false)).err).toMatch(/присуждает/); expect((await b.act({ t: 'race', id: 'emb', place: 1, time: 90000 })).ok).toBe(true); a.out(); b.out();
  });
});
