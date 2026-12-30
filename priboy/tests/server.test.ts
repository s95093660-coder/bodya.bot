import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { JOB, PACKS } from '../shared/catalog';
import { apply, type Action, type Save } from '../shared/economy';
import { packPose, PROTO, readSnap, stateHash, type Pose, type ServerMsg } from '../shared/proto';
import { start } from '../server/index';
import { POI, SHELL_AT } from '../server/world';

const KEY = 'test-key-test-key-1234';
let dir = '', S: Awaited<ReturnType<typeof start>>;

beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'priboy-')); S = await start({ PORT: '18099', HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_KEY: KEY, PAY_TEST: '1' }); });
afterAll(async () => { await S.close(); rmSync(dir, { recursive: true, force: true }); });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const admin = async (what: string, o = {}, key = KEY) => { const r = await fetch(`http://127.0.0.1:${S.port}/admin/api`, { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: JSON.stringify({ do: what, ...o }) }); return { code: r.status, ...((await r.json()) as { ok?: any; err?: string }) }; };

/** Настоящий клиент в миниатюре: считает у себя и сверяется с сервером. */
class Bot {
  ws!: WebSocket; all: ServerMsg[] = []; snaps: { id: number; p: Pose }[][] = []; save!: Save; id = 0; token = ''; n = 0; at = { x: 0, z: 0 }; skew = 0; open = false; fresh = false;
  async in(hello: Record<string, unknown> = {}) {
    this.ws = new WebSocket(`ws://127.0.0.1:${S.port}/ws`); this.ws.binaryType = 'arraybuffer'; this.ws.on('close', () => { this.open = false; });
    this.ws.on('message', (d, bin) => { if (bin) { this.snaps.push(readSnap(d as ArrayBuffer)!.list); return; } const m = JSON.parse(Buffer.from(d as ArrayBuffer).toString()) as ServerMsg; this.all.push(m); if (m.t === 'welcome' || m.t === 'save') this.save = m.t === 'welcome' ? m.save : m.s; });
    await new Promise((r) => this.ws.once('open', r)); this.open = true; this.ws.send(JSON.stringify({ t: 'hello', v: PROTO, name: 'Бот', story: 0, ...hello }));
    while (!this.all.some((m) => m.t === 'welcome' || m.t === 'kick')) await wait(3); const w = this.all.some((m) => m.t === 'welcome') ? ((await this.wait('welcome')) as Extract<ServerMsg, { t: 'welcome' }>) : null; if (w) { this.id = w.id; this.token = w.token; this.n = w.n; this.fresh = w.fresh; } return this;
  }
  async wait(t: ServerMsg['t'], ms = 1500): Promise<any> { const T = Date.now() + ms; for (;;) { const i = this.all.findIndex((m) => m.t === t); if (i >= 0) return this.all.splice(i, 1)[0]; if (Date.now() > T) return null; await wait(4); } }
  raw(m: unknown) { this.ws.send(JSON.stringify(m)); }
  async act(a: Action, local = true): Promise<{ ok: boolean; err?: string }> { if (local) apply(this.save, a, Date.now()); const n = ++this.n; this.raw({ t: 'act', n, a, h: stateHash(this.save) }); for (;;) { await wait(3); const i = this.all.findIndex((m) => (m.t === 'ok' || m.t === 'save') && m.n === n); if (i >= 0) { const m = this.all.splice(i, 1)[0] as any; return { ok: m.t === 'ok', err: m.err }; } } }
  pose(x: number, z: number, o: Partial<Pose> = {}) { this.at = { x, z }; this.ws.send(packPose({ x, y: 1, z, yaw: 0, vx: 0, vz: 0, car: 0, mode: 0, steer: 0, flags: 0, ...o })); }
  /** Проезжает путь с разрешённой частотой кадров. */
  async ride(m: number, step = 6) { for (let d = 0; d < m; d += step) { this.pose(this.at.x + step, this.at.z); await wait(56); } }
  out() { this.ws.close(); }
}

describe.concurrent('сервер', () => {
  it('новый профиль: имя свободное, сюжет засчитан честными наградами, ключ открывает его снова', async () => {
    const a = await new Bot().in({ name: 'Саша Бриз', story: 6 }); expect(a.fresh).toBe(true); expect(a.save.name).toBe('Саша Бриз'); expect(a.save.story).toBe(6); expect(a.save.cars.map((c) => c.id)).toEqual(['volna']); expect(a.save.rub).toBeGreaterThan(1000); expect(a.save.rub).toBeLessThan(200000);
    const b = await new Bot().in({ name: 'саша_бриз' }); expect(b.save.name).toBe('саша_бриз 2'); expect((await new Bot().in({ name: 'Админ' })).save.name).toMatch(/^Гость/);
    const rub = a.save.rub; a.out(); await wait(60); const c = await new Bot().in({ token: a.token }); expect(c.fresh).toBe(false); expect(c.save.rub).toBe(rub); c.out(); b.out();
  });
  it('старая версия игры получает понятный отказ', async () => { const a = await new Bot().in({ v: 0 }); expect(a.id).toBe(0); expect((await a.wait('kick'))?.why).toMatch(/Обнови/); });
  it('честная работа оплачивается, выдуманная — нет', async () => {
    const a = await new Bot().in({ name: 'Курьер' }), hired = await a.act({ t: 'hire', job: 'courier' }), m = a.save.rub; expect(hired.ok).toBe(true); expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 1 })).err).toMatch(/Смена/); expect(a.save.rub).toBe(m);
    a.raw({ t: 'job', id: 'courier' }); a.pose(0, 0); await wait(60); expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 1 })).err).toMatch(/не подтвердил/); expect(a.save.rub).toBe(m);
    await a.ride(110); expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 1 })).ok).toBe(true); expect(a.save.rub).toBe(m + Math.round((JOB.courier.base + JOB.courier.per100 * 2) * (1 + JOB.courier.bonus)));
    expect((await a.act({ t: 'job', job: 'courier', dist: 200, q: 1 })).ok).toBe(false); a.out();
  });
  it('подделки не проходят: покупка без оплаты, чужая машина, ракушка издалека, мгновенная гонка', async () => {
    const a = await new Bot().in({ name: 'Хитрец', story: 14 }), before = JSON.stringify([a.save.rub, a.save.pearl, a.save.cars.length]);
    for (const x of [{ t: 'iap', sku: 'pearl_3000' }, { t: 'giveCar', id: 'kosatka' }, { t: 'shell', i: 3 }, { t: 'race', id: 'emb', place: 1, time: 60 }, { t: 'sellFish' }, { t: 'job', job: 'constructor', dist: 1, q: 1 }] as unknown as Action[]) expect((await a.act(x)).ok, x.t).toBe(false);
    expect(JSON.stringify([a.save.rub, a.save.pearl, a.save.cars.length])).toBe(before);
    a.pose(SHELL_AT[3][0], SHELL_AT[3][1]); await wait(60); expect((await a.act({ t: 'shell', i: 3 })).ok).toBe(true); a.pose(POI.fishShop[0], POI.fishShop[1]); a.out();
  });
  it('расхождение счёта исправляется сервером', async () => { const a = await new Bot().in({ name: 'Рассинхрон', story: 3 }), real = a.save.rub; a.save.rub += 1e6; const r = await a.act({ t: 'food', id: 'bun' }); expect(r.ok).toBe(false); expect(a.save.rub).toBe(real - 120); a.out(); });
  it('обрыв связи: повтор действия не даёт второй выплаты', async () => {
    const a = await new Bot().in({ name: 'Поезд', story: 3 }); await a.act({ t: 'food', id: 'bun' }); const m = a.save.rub, n = a.n; a.ws.terminate(); await wait(50);
    const b = await new Bot().in({ token: a.token }); expect(b.n).toBe(n); b.raw({ t: 'act', n, a: { t: 'food', id: 'bun' }, h: 0 }); await b.wait('ok'); b.raw({ t: 'act', n: n + 1, a: { t: 'food', id: 'bun' }, h: 0 }); await b.wait('ok'); b.out(); await wait(40);
    const c = await new Bot().in({ token: a.token }); expect(c.save.rub).toBe(m - 120); c.out();
  });
  it('соседи видят друг друга, дальние — нет; ушедший пропадает', async () => {
    const a = await new Bot().in({ name: 'Рядом 1' }), b = await new Bot().in({ name: 'Рядом 2' }), c = await new Bot().in({ name: 'Далеко' }); a.pose(5000, 0); b.pose(100, -600); a.pose(90, -600); await wait(60); a.pose(90, -600); c.pose(-700, 700);
    b.raw({ t: 'skin', c: { id: 'volna', paint: '#ff0000', plate: 'А001АА', rim: 99, spoiler: -5, neon: 'x', livery: 'взлом', board: '<b>', fin: 77, wrap: -3, wrapC: 'url(x)', tint: 9 }, look: { top: 'нет' } }); await wait(260);
    const p = a.all.filter((m) => m.t === 'peer') as any[]; expect(p.map((q) => q.name)).toContain('Рядом 2'); expect(p.map((q) => q.name)).not.toContain('Далеко'); expect(p.at(-1).car).toEqual({ id: 'volna', paint: '#ff0000', plate: 'А001АА', rim: 7, spoiler: 0, neon: '', livery: 'none', fin: 4, wrap: 0, wrapC: '', tint: 2 }); expect(p.at(-1).look.top).toBe('tee_white');
    const s = a.snaps.at(-1)!; expect(s.map((q) => q.id)).toEqual([b.id]); expect(s[0].p.x).toBeCloseTo(100, 1); expect(c.snaps.length).toBe(0); b.out(); expect((await a.wait('gone'))?.id).toBe(b.id); a.out(); c.out();
  });
  it('чат: доходит до всех, мат закрыт, ссылки и поток сообщений — нет', async () => {
    const a = await new Bot().in({ name: 'Говорун' }), b = await new Bot().in({ name: 'Слушатель' }); await wait(20); a.all.length = b.all.length = 0; a.raw({ t: 'chat', m: 'Привет, <b>город</b>' }); expect((await b.wait('chat')).m).toBe('Привет, <b>город</b>'); a.raw({ t: 'chat', m: 'ещё раз' }); expect((await a.wait('sys')).m).toMatch(/быстро/); await wait(2550); a.raw({ t: 'chat', m: 'заходите на site.ru' }); expect((await a.wait('sys')).m).toMatch(/Ссылки/); a.raw({ t: 'chat', m: 'ну ты и мудак' }); expect((await b.wait('chat')).m).toBe('ну ты и ***'); a.out(); b.out();
  });
  it('касса: товар приходит один раз и только после оплаты', async () => {
    const a = await new Bot().in({ name: 'Покупатель' }), m = a.save.pearl; a.raw({ t: 'pay', id: 'abc123', sku: PACKS[1].sku }); const p = await a.wait('pay'); expect(p.url).toContain('/pay-test?id=abc123'); expect(a.save.pearl).toBe(m); const id = new URL(p.url).searchParams.get('id')!; expect((await fetch(p.url)).status).toBe(200);
    const pay = () => fetch(`http://127.0.0.1:${S.port}/pay-test`, { method: 'POST', body: new URLSearchParams({ id }) }); expect((await pay()).status).toBe(200); expect((await a.wait('paid')).id).toBe('abc123'); expect(a.save.pearl).toBe(m + PACKS[1].pearls * 2 + PACKS[1].bonus); expect((await pay()).status).toBe(404); await wait(30); expect(a.save.pearl).toBe(m + PACKS[1].pearls * 2 + PACKS[1].bonus);
    a.raw({ t: 'pay', id: 'zzz', sku: 'нет' }); expect((await a.wait('pay')).err).toBeTruthy(); const s = await admin('stats'); expect(s.ok.revenue).toBe(PACKS[1].rub); expect(s.ok.payers).toBe(1);
    // ушёл до подтверждения — товар ждёт в профиле
    a.raw({ t: 'pay', id: 'off1', sku: PACKS[0].sku }); const q = await a.wait('pay'), was = a.save.pearl; a.out(); await wait(50); expect((await fetch(`http://127.0.0.1:${S.port}/pay-test`, { method: 'POST', body: new URLSearchParams({ id: new URL(q.url).searchParams.get('id')! }) })).status).toBe(200); const b = await new Bot().in({ token: a.token }); expect(b.save.pearl).toBe(was + PACKS[0].pearls * 2); b.out();
  });
  it('перенос на другой телефон: код работает один раз, старый ключ больше не подходит', async () => {
    const a = await new Bot().in({ name: 'Переезд', story: 4 }); a.raw({ t: 'link' }); const { code } = await a.wait('link'); expect(code).toMatch(/^[A-Z2-9]{8}$/); const b = await new Bot().in({ code: code.toLowerCase() }); expect(b.save.name).toBe('Переезд'); expect(b.token).not.toBe(a.token); expect((await a.wait('kick')).why).toMatch(/другого/); const c = await new Bot().in({ code }); expect((await c.wait('kick')).why).toMatch(/Код/); const d = await new Bot().in({ token: a.token, name: 'Новый' }); expect(d.fresh).toBe(true); b.out(); d.out();
  });
  it('игрок может удалить профиль', async () => { const a = await new Bot().in({ name: 'Прощай' }); a.raw({ t: 'erase', name: 'не то' }); expect((await a.wait('sys')).m).toMatch(/не совпало/); a.raw({ t: 'erase', name: 'Прощай' }); expect((await a.wait('kick')).why).toMatch(/удал/); const b = await new Bot().in({ token: a.token, name: 'Прощай' }); expect(b.fresh).toBe(true); expect(b.save.name).toBe('Прощай'); b.out(); });
  it('мусор вместо сообщений не роняет сервер', async () => { const a = await new Bot().in({ name: 'Шум' }); for (const x of ['', '{', 'null', '[]', '{"t":"act"}', '{"t":"act","n":1,"a":null}', '{"t":"skin","c":5}', '{"t":"__proto__"}', '{"t":"report","id":{}}', '{"t":"job","id":"toString"}', '{"t":"promo","code":{}}', '{"t":"pay"}']) a.ws.send(x); a.ws.send(new Uint8Array(16)); a.ws.send(new Uint8Array(3)); await wait(80); a.raw({ t: 'ping', c: 5 }); expect((await a.wait('pong')).c).toBe(5); a.out(); });
});

describe('панель управления', () => {
  it('без ключа не пускает и ловит подбор', async () => { expect((await admin('stats', {}, 'wrong')).code).toBe(401); expect((await admin('stats')).code).toBe(200); });
  it('выдача, молчание, блокировка, промокод, объявление, переименование', async () => {
    const a = await new Bot().in({ name: 'Подопечный' }), id = (await admin('find', { q: 'подопеч' })).ok[0].id, m = a.save.rub; expect((await admin('gift', { id, rub: '5000', pearl: 3, why: 'за баг' })).ok).toBe(true); await wait(20); expect(a.save.rub).toBe(m + 5000); expect(a.save.pearl).toBe(3);
    await admin('mute', { id, hours: 1 }); a.raw({ t: 'chat', m: 'тест' }); expect((await a.wait('sys')).m).toMatch(/закрыт/); expect((await admin('promo', { code: 'лето 26', rub: 700, max: 1, text: 'Лето' })).ok).toBe(true); a.raw({ t: 'promo', code: 'Лето26' }); expect((await a.wait('promo')).ok).toBe(true); a.raw({ t: 'promo', code: 'ЛЕТО26' }); expect((await a.wait('promo')).ok).toBe(false); await wait(20); expect(a.save.rub).toBe(m + 5700);
    const b = await new Bot().in({ name: 'Второй' }); b.raw({ t: 'promo', code: 'ЛЕТО26' }); expect((await b.wait('promo')).err).toMatch(/разобрали/); b.raw({ t: 'promo', code: 'прибой' }); expect((await b.wait('promo')).ok).toBe(true); expect((await admin('say', { text: 'Гонка в 20:00', big: true })).ok).toBeGreaterThan(0); expect((await b.wait('sys')).big).toBe(true); expect((await admin('name', { id, name: 'Второй' })).code).toBe(400); expect((await admin('name', { id, name: 'Тихоня' })).ok).toBe(true); await wait(20); expect(a.save.name).toBe('Тихоня');
    b.raw({ t: 'report', id: a.id }); await wait(30); expect((await admin('reports')).ok[0].name).toBe('Тихоня'); await admin('ban', { id, hours: 24, why: 'проверка' }); expect((await a.wait('kick')).why).toMatch(/проверка/); const c = await new Bot().in({ token: a.token }); expect((await c.wait('kick')).why).toMatch(/заблокирован/); await admin('ban', { id, hours: 0 }); const d = await new Bot().in({ token: a.token }); expect(d.save.name).toBe('Тихоня'); d.out(); b.out();
    for (const q of ['online', 'flagged', 'promos', 'chat', 'payments', 'journal']) expect(Array.isArray((await admin(q)).ok), q).toBe(true); expect((await admin('player', { id })).ok.name).toBe('Тихоня'); expect((await admin('нет')).code).toBe(400);
  });
  it('страницы: проверка здоровья, панель, запрет чужих файлов', async () => { const u = `http://127.0.0.1:${S.port}`; expect((await (await fetch(u + '/health')).json()).ok).toBe(true); const p = await fetch(u + '/admin'); expect(p.headers.get('x-frame-options')).toBe('DENY'); expect(await p.text()).toContain('Управление'); const law = async (q: string) => (await fetch(u + q)).text(); expect(await law('/rules')).toContain('Правила игры'); expect(await law('/privacy')).toContain('ещё не указал свои реквизиты'); for (const x of ['/../package.json', '/%2e%2e/package.json', '/.env', '/..%2f..%2fserver/db.ts', '/%00', '/%E0%A4%A']) expect([400, 404], x).toContain((await fetch(u + x)).status); });
  it('подбор ключа останавливается', async () => { for (let i = 0; i < 5; i++) await admin('stats', {}, 'wrong' + i); expect((await admin('stats')).code).toBe(429); });
});
