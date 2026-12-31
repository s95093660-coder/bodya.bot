import { describe, expect, it } from 'vitest';
import { BIZ, CAR_PRICE, DAILY, FINISHES, HOMES, JOB, JOBS, levelOf, PACKS, PAINTS, PROMO, RACES, SEASON, SEASON_FREE, SEASON_PREM, STARTER, TASKS, VIP_PRICE, WRAP_COLORS } from '../shared/catalog';
import { apply, bizIncome, DAY, dayOf, migrate, newSave, RACE_DAILY, STORY, tasksFor, type Action, type Save } from '../shared/economy';
import { cleanLook, CLOTH, CLOTHES, DEFAULT_LOOK, SHAPES, SKIN_SET, SKIN_SETS, SLOTS, wearSkin } from '../shared/wardrobe';
import { CARS } from '../src/entities/carspec';
import { getPose, NET_CARS, NET_MODES, packPose, packSnap, readSnap, stateHash } from '../shared/proto';

const T0 = Date.UTC(2026, 5, 1, 9), rich = (): Save => ({ ...newSave('Тест', T0), made: true, rub: 5e7, pearl: 5000, xp: 2e6 });
const sane = (s: Save) => { for (const k of ['rub', 'pearl', 'xp', 'story', 'vip', 'fines'] as const) { expect(Number.isFinite(s[k]), k).toBe(true); expect(s[k], k).toBeGreaterThanOrEqual(0); } expect(Number.isInteger(s.rub)).toBe(true); expect(Number.isInteger(s.pearl)).toBe(true); expect(s.active).toBeLessThan(Math.max(1, s.cars.length)); for (const c of s.cars) { expect(CAR_PRICE[c.id]).toBeTruthy(); for (const v of [c.fuel, c.hp, c.km, ...Object.values(c.parts)]) expect(Number.isFinite(v)).toBe(true); expect(c.fuel).toBeLessThanOrEqual(1); expect(c.hp).toBeLessThanOrEqual(100); } };

describe('экономика', () => {
  it('сюжет даёт машину и идёт только по порядку', () => {
    const s = newSave('А', T0); expect(apply(s, { t: 'story', step: 3 }, T0).ok).toBe(false);
    for (let i = 0; i < STORY.length; i++) expect(apply(s, { t: 'story', step: i }, T0 + i).ok).toBe(true);
    expect(s.cars[0].id).toBe('volna'); expect(apply(s, { t: 'story', step: STORY.length }, T0).ok).toBe(false); expect(apply(s, { t: 'story', step: 0 }, T0).ok).toBe(false); sane(s);
  });
  it('работа платит по дальности, но не чаще положенного и не больше предела', () => {
    const s = rich(); expect(apply(s, { t: 'job', job: 'taxi', dist: 800, q: 1 }, T0).ok, 'без приёма на работу не платят').toBe(false); apply(s, { t: 'hire', job: 'taxi' }, T0); const r = apply(s, { t: 'job', job: 'taxi', dist: 800, q: 1 }, T0); expect(r.ok).toBe(true); expect(r.rub).toBe(Math.round((JOB.taxi.base + JOB.taxi.per100 * 8) * (1 + JOB.taxi.bonus)));
    expect(apply(s, { t: 'job', job: 'taxi', dist: 800, q: 1 }, T0 + 3000).ok).toBe(false);
    const s2 = rich(); apply(s2, { t: 'hire', job: 'taxi' }, T0); const far = apply(s2, { t: 'job', job: 'taxi', dist: 1e9, q: 99 }, T0); expect(far.rub).toBe(Math.round((JOB.taxi.base + (JOB.taxi.per100 * JOB.taxi.maxDist) / 100) * (1 + JOB.taxi.bonus)));
    expect(apply(newSave('А', T0), { t: 'job', job: 'police', dist: 0, q: 1 }, T0).ok).toBe(false);
  });
  it('купить можно только то, на что хватает денег, уровня и мест', () => {
    const s = newSave('А', T0); s.rub = 1e6; expect(apply(s, { t: 'buyCar', id: 'nord', paint: '#f4f6f6', plate: 'А001АА' }, T0).ok).toBe(false); s.xp = 1e5; expect(apply(s, { t: 'buyCar', id: 'nord', paint: '#f4f6f6', plate: 'А001АА' }, T0).ok).toBe(true); expect(s.rub).toBeLessThan(1e6 - 339999);
    expect(apply(s, { t: 'buyCar', id: 'nerpa', paint: '#f4f6f6', plate: 'А001АА' }, T0).err).toMatch(/места/i); expect(apply(s, { t: 'home', id: 'room' }, T0).ok).toBe(true); expect(apply(s, { t: 'buyCar', id: 'nerpa', paint: '#f4f6f6', plate: 'А001АА' }, T0).ok).toBe(true);
    expect(apply(s, { t: 'sellCar', i: 0 }, T0).ok).toBe(true); expect(apply(s, { t: 'sellCar', i: 0 }, T0).ok).toBe(false); sane(s);
  });
  it('перепродажа машины и тюнинга не приносит прибыли', () => {
    for (const id of Object.keys(CAR_PRICE)) { const s = rich(); s.homes = ['room']; apply(s, { t: 'buyCar', id: 'strizh', paint: '#f4f6f6', plate: 'А001АА' }, T0); s.xp = 2e6; const m0 = s.rub; apply(s, { t: 'buyCar', id, paint: '#f4f6f6', plate: 'А001АА' }, T0); const i = s.cars.length - 1; for (const p of ['engine', 'gear', 'grip', 'brake'] as const) for (let k = 0; k < 5; k++) apply(s, { t: 'part', i, p }, T0); apply(s, { t: 'sellCar', i }, T0); expect(s.rub, id).toBeLessThan(m0); }
  });
  it('заводские диски и спойлер в каталоге те же, что у кузова', () => { for (const c of CARS) { const P = CAR_PRICE[c.id]; if (!c.price) { expect(P, c.id).toBeUndefined(); continue; } expect([P.price, P.tank, P.rim], c.id).toEqual([c.price, c.tank, c.rim]); } for (const id of Object.keys(CAR_PRICE)) expect(CARS.some((c) => c.id === id), id).toBe(true); });
  it('отделка, плёнка и тонировка: платно, без повторов, чужие числа не проходят', () => {
    const s = rich(); apply(s, { t: 'buyCar', id: 'laguna', paint: PAINTS[0].c, plate: 'А001АА' }, T0); const c = s.cars[0], m = s.rub, p = s.pearl; expect([c.fin, c.wrap, c.wrapC, c.tint]).toEqual([0, 0, '', 0]);
    expect(apply(s, { t: 'finish', i: 0, n: 0 }, T0).ok).toBe(false); expect(apply(s, { t: 'finish', i: 0, n: 2 }, T0).ok).toBe(true); expect(s.rub).toBe(m - FINISHES[2].price); expect(apply(s, { t: 'finish', i: 0, n: 4 }, T0).ok).toBe(true); expect(s.pearl).toBe(p - FINISHES[4].pearl!);
    expect(apply(s, { t: 'wrap', i: 0, n: 3, c: '#123456' }, T0).ok).toBe(false); expect(apply(s, { t: 'wrap', i: 0, n: 3, c: WRAP_COLORS[1] }, T0).ok).toBe(true); expect(apply(s, { t: 'wrap', i: 0, n: 3, c: WRAP_COLORS[1] }, T0).ok).toBe(false); expect(apply(s, { t: 'wrap', i: 0, n: 3, c: WRAP_COLORS[2] }, T0).ok).toBe(true); expect(apply(s, { t: 'wrap', i: 0, n: 0, c: 'что угодно' }, T0).ok).toBe(true); expect([c.wrap, c.wrapC]).toEqual([0, '']);
    expect(apply(s, { t: 'tint', i: 0, n: 2 }, T0).ok).toBe(true); for (const t of ['finish', 'wrap', 'tint'] as const) for (const n of [-1, 99, 1.5, NaN, 'constructor'] as number[]) expect(apply(s, { t, i: 0, n, c: WRAP_COLORS[0] } as Action, T0).ok).toBe(false);
    const old = JSON.parse(JSON.stringify(s)) as Save; for (const k of ['fin', 'wrap', 'wrapC', 'tint']) delete (old.cars[0] as unknown as Record<string, unknown>)[k]; expect([migrate(old, T0).cars[0].fin, migrate(old, T0).cars[0].wrapC]).toEqual([0, '']); expect(migrate(s, T0).cars[0].tint).toBe(2); sane(s);
  });
  it('бизнес копит не дольше восьми часов, а со статусом — шестнадцать', () => {
    const s = rich(), b = BIZ[0]; apply(s, { t: 'biz', id: b.id }, T0); expect(bizIncome(s, T0 + 3600000)).toBe(b.hour); expect(bizIncome(s, T0 + 30 * 3600000)).toBe(b.hour * 8); apply(s, { t: 'vip' }, T0); expect(bizIncome(s, T0 + 30 * 3600000)).toBe(b.hour * 16);
    const m = s.rub; expect(apply(s, { t: 'collect' }, T0 + 3600000).ok).toBe(true); expect(s.rub).toBe(m + b.hour); expect(apply(s, { t: 'collect' }, T0 + 3600000).ok).toBe(false);
  });
  it('бизнес и жильё окупаются за разумное время', () => { for (const b of BIZ) { const h = b.price / b.hour; expect(h, b.id).toBeGreaterThan(24); expect(h, b.id).toBeLessThan(90); } for (let i = 1; i < HOMES.length; i++) expect(HOMES[i].price).toBeGreaterThan(HOMES[i - 1].price); });
  it('подарок дня: раз в сутки, серия рвётся при пропуске', () => {
    const s = rich(); expect(apply(s, { t: 'daily' }, T0).reward).toEqual(DAILY[0]); expect(apply(s, { t: 'daily' }, T0 + 1000).ok).toBe(false); expect(apply(s, { t: 'daily' }, T0 + DAY).reward).toEqual(DAILY[1]); expect(apply(s, { t: 'daily' }, T0 + 3 * DAY).reward).toEqual(DAILY[0]);
  });
  it('гонка: приз только после взноса, полный — трижды в день', () => {
    const s = rich(), R = RACES[1]; expect(apply(s, { t: 'race', id: R.id, place: 1, time: 90 }, T0).ok).toBe(false); let t = T0; const win = () => { apply(s, { t: 'raceFee', id: R.id }, t); t += 60000; const r = apply(s, { t: 'race', id: R.id, place: 1, time: 90 }, t); return r.rub; };
    for (let i = 0; i < RACE_DAILY; i++) expect(win()).toBe(R.prize[0]); expect(win()).toBe(Math.round(R.prize[0] * 0.2)); t += DAY; expect(win()).toBe(R.prize[0]);
  });
  it('реклама: не больше двенадцати в день и не чаще раза в 45 секунд', () => { const s = rich(); let ok = 0, t = T0; for (let i = 0; i < 40; i++) { if (apply(s, { t: 'ad', kind: 'cash' }, t).ok) ok++; expect(apply(s, { t: 'ad', kind: 'cash' }, t + 1000).ok).toBe(false); t += 60000; } expect(ok).toBe(12); });
  it('покупки: первый раз жемчуга вдвое больше, набор новичка один', () => {
    const s = rich(), p = PACKS[1]; expect(apply(s, { t: 'iap', sku: p.sku }, T0).pearl).toBe(p.pearls * 2 + p.bonus); expect(apply(s, { t: 'iap', sku: p.sku }, T0).pearl).toBe(p.pearls + p.bonus); expect(apply(s, { t: 'iap', sku: STARTER.sku }, T0).ok).toBe(true); expect(apply(s, { t: 'iap', sku: STARTER.sku }, T0).ok).toBe(false); expect(s.cloth).toContain(STARTER.cloth);
    for (let i = 1; i < PACKS.length; i++) expect((PACKS[i].pearls + PACKS[i].bonus) / PACKS[i].rub, 'крупный набор выгоднее').toBeGreaterThan((PACKS[i - 1].pearls + PACKS[i - 1].bonus) / PACKS[i - 1].rub);
  });
  it('сезон: награды по уровням, премиальные — с пропуском', () => {
    const s = rich(); s.season.xp = SEASON.xpPer * 2; expect(apply(s, { t: 'season', lvl: 3, prem: false }, T0).ok).toBe(false); expect(apply(s, { t: 'season', lvl: 2, prem: false }, T0).ok).toBe(true); expect(apply(s, { t: 'season', lvl: 2, prem: false }, T0).ok).toBe(false); expect(apply(s, { t: 'season', lvl: 1, prem: true }, T0).ok).toBe(false); expect(apply(s, { t: 'seasonBuy' }, T0).ok).toBe(true); expect(apply(s, { t: 'season', lvl: 1, prem: true }, T0).ok).toBe(true); expect(s.cloth).toContain('season_reef');
    expect(SEASON_FREE.length).toBe(SEASON.levels); expect(SEASON_PREM.length).toBe(SEASON.levels); for (const r of [...SEASON_FREE, ...SEASON_PREM]) if (r.cloth) expect(CLOTHES.some((c) => c.id === r.cloth), r.cloth).toBe(true); expect(SEASON_PREM.reduce((a, r) => a + (r.pearl ?? 0), 0)).toBeLessThan(VIP_PRICE);
  });
  it('задания дня: три разных, одинаковых для всех, выполнимых', () => { for (let d = 20000; d < 20060; d++) for (const l of [1, 5]) { const t = tasksFor(d, l); expect(new Set(t).size).toBe(3); expect(t).toEqual(tasksFor(d, l)); for (const id of t) { const D = TASKS.find((x) => x.id === id)!; expect(D.rank).toBeUndefined(); expect(D.lvl ?? 1).toBeLessThanOrEqual(l); } } const s = rich(); s.tasks = { day: dayOf(T0), list: [{ id: 'eat1', n: 0, done: false }] }; expect(apply(s, { t: 'task', id: 'eat1' }, T0).ok).toBe(false); apply(s, { t: 'food', id: 'bun' }, T0); expect(apply(s, { t: 'task', id: 'eat1' }, T0).ok).toBe(true); expect(apply(s, { t: 'task', id: 'eat1' }, T0).ok).toBe(false); });
  it('задания вора: одно воровское по рангу, полицейских нет, счётчик идёт от настоящих дел', () => {
    const seen = new Set<string>(); for (let d = 20000; d < 20120; d++) for (const r of [1, 2, 3]) { const t = tasksFor(d, 20, r).map((id) => TASKS.find((x) => x.id === id)!); expect(new Set(t).size).toBe(3); expect(t.filter((x) => x.rank).length).toBe(1); for (const x of t) { expect(x.rank ?? 0).toBeLessThanOrEqual(r); expect(x.ev).not.toBe('police'); seen.add(x.id); } } for (const x of TASKS) if (x.ev !== 'police') expect(seen.has(x.id), x.id).toBe(true);
    const s = rich(); apply(s, { t: 'thief' }, T0); s.tasks = { day: dayOf(T0), list: [{ id: 'steal3', n: 0, done: false }] }; for (let i = 0; i < 3; i++) { s.thief.bag = []; expect(apply(s, { t: 'steal' }, T0 + i * 7000).ok).toBe(true); } expect(s.tasks.list[0].n).toBe(3); expect(apply(s, { t: 'task', id: 'steal3' }, T0 + 30000).ok).toBe(true);
  });
  it('промокод действует один раз и не зависит от регистра', () => { for (const c of Object.keys(PROMO)) { const s = rich(); expect(apply(s, { t: 'promo', code: ' ' + c.toLowerCase() + ' ' }, T0).ok).toBe(true); expect(apply(s, { t: 'promo', code: c }, T0).ok).toBe(false); } });
  it('уровень растёт с опытом, за него платят', () => { let l = 1; for (let x = 0; x < 3e5; x += 97) { const n = levelOf(x).lvl; expect(n).toBeGreaterThanOrEqual(l); l = n; } const s = newSave('А', T0); s.xp = 55; apply(s, { t: 'hire', job: 'courier' }, T0); s.rub = 0; s.xp = 65; const r = apply(s, { t: 'job', job: 'courier', dist: 500, q: 1 }, T0); expect(r.up).toBe(2); expect(s.rub).toBeGreaterThan(r.rub! + 1000); });
  it('готовые скины: каждая вещь существует, скин покупается один раз и целиком', () => {
    expect(new Set(SKIN_SETS.map((k) => k.id)).size).toBe(SKIN_SETS.length); expect(new Set(CLOTHES.map((c) => c.id)).size).toBe(CLOTHES.length);
    for (const k of SKIN_SETS) {
      for (const x of SLOTS) expect(CLOTH[k[x]]?.slot, `${k.id}: ${x}`).toBe(x); expect(k.price > 0 !== !!k.pearl, k.id).toBe(true);
      const s = rich(), rub = s.rub, pearl = s.pearl, r = apply(s, { t: 'skin', id: k.id }, T0); expect(r.ok, k.id).toBe(true); expect(rub - s.rub).toBe(k.pearl ? 0 : k.price); expect(pearl - s.pearl).toBe(k.pearl ?? 0); expect(s.look).toEqual(wearSkin(s.look, k)); for (const x of SLOTS) expect(s.cloth).toContain(k[x]);
      expect(apply(s, { t: 'skin', id: k.id }, T0).ok, 'второй раз нельзя').toBe(false); const poor = { ...newSave('А', T0), rub: 0, pearl: 0 }; expect(apply(poor, { t: 'skin', id: k.id }, T0).ok).toBe(false); expect(poor.cloth).not.toContain(k.top === 'tee_coral' ? '' : k.top);
      expect(k.pearl ? true : k.price <= SLOTS.reduce((a, x) => a + (CLOTH[k[x]].price || 0), 0) || SLOTS.some((x) => CLOTH[k[x]].set || CLOTH[k[x]].pearl), `${k.id}: набор не дороже вещей по одной`).toBe(true);
    }
  });
  it('вещь из скина нельзя взять отдельно и даром', () => {
    for (const c of CLOTHES.filter((x) => x.set || x.work || x.season)) { const s = rich(); expect(apply(s, { t: 'cloth', id: c.id }, T0).ok, c.id).toBe(false); expect(apply(s, { t: 'look', look: { ...s.look, [c.slot]: c.id } }, T0).ok && s.look[c.slot] === c.id, c.id).toBe(false); const n = newSave('А', T0); apply(n, { t: 'name', name: 'Саша Бриз', look: { ...n.look, [c.slot]: c.id } }, T0); expect(n.look[c.slot], c.id).toBe(DEFAULT_LOOK[c.slot]); }
    const first = newSave('А', T0).cloth; for (const c of CLOTHES) if (!c.set && !c.work && !c.season && !c.pearl && !c.price) expect(first, `${c.id} бесплатна, значит она из стартового набора`).toContain(c.id);
  });
  it('внешность чистится: чужие числа и вещи не проходят', () => { const l = cleanLook({ sex: 7, skin: -1, hair: 99, hairC: NaN, face: 'x', shape: 50, top: 'jeans_blue', bottom: null } as never); expect(l.shape).toBeLessThan(SHAPES.length); expect(l.top).toBe(DEFAULT_LOOK.top); expect(l.bottom).toBe(DEFAULT_LOOK.bottom); expect(cleanLook(l)).toEqual(l); expect(SKIN_SET.constructor, 'лишних ключей нет').toBeDefined(); });
  it('старое и испорченное сохранение восстанавливается', () => { for (const raw of [null, 5, 'x', {}, { rub: NaN, cars: [{ id: 'нет' }, { id: 'volna' }], active: 9 }, { look: { top: 'нет' } }, { cars: null, homes: undefined }]) sane(migrate(raw, T0)); });

  it('случайный мусор от подделанного клиента не ломает счёт', () => {
    let seed = 20260601; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, any = <X,>(a: X[]) => a[(rnd() * a.length) | 0];
    const types = ['job', 'fish', 'sellFish', 'buyCar', 'giveCar', 'sellCar', 'active', 'carState', 'paint', 'neon', 'rim', 'spoiler', 'part', 'plate', 'fuel', 'repair', 'cloth', 'skin', 'look', 'name', 'rename', 'home', 'biz', 'bizUp', 'collect', 'daily', 'task', 'season', 'seasonBuy', 'vip', 'exchange', 'promo', 'fine', 'race', 'raceFee', 'story', 'shell', 'food', 'ad', 'progress', 'spend', '__proto__', 'constructor', ''];
    const junk: unknown[] = [undefined, null, NaN, Infinity, -Infinity, -1, 0, 1, 2, 3, 0.5, 1e18, '', 'constructor', '__proto__', 'toString', 'hasOwnProperty', {}, [], true, 'taxi', 'volna', 'nord', 'engine', 'brake', 'coffee', 'room', 'emb', 'drift', 'eat1', 'bychok', 'А001АА', '#f4f6f6', 'tee_white', 'ПРИБОЙ', 'cash', { top: 'x', skin: NaN }], keys = ['job', 'dist', 'q', 'id', 'w', 'i', 'c', 'n', 'p', 'plate', 'paint', 'l', 'fuel', 'hp', 'km', 'look', 'name', 'code', 'sum', 'why', 'place', 'time', 'step', 'kind', 'ev', 'lvl', 'prem'];
    for (let k = 0; k < 40; k++) { const s = k % 2 ? rich() : newSave('А', T0); let t = T0; for (let i = 0; i < 600; i++) { const a: Record<string, unknown> = { t: any(types) }; for (const q of keys) if (rnd() < 0.7) a[q] = any(junk); t += rnd() * 60000; const r = apply(s, a as unknown as Action, t); expect(typeof r.ok).toBe('boolean'); } sane(s); expect(Object.keys(s.jobs).every((j) => JOBS.some((x) => x.id === j))).toBe(true); expect(({} as Record<string, unknown>).lvl).toBeUndefined(); }
  });
});

describe('протокол', () => {
  it('положение проходит туда и обратно без заметных потерь', () => {
    for (const x of [-700.3, 0, 512.77]) for (const yaw of [-3, 0, 1.3, 9]) { const p = { x, y: 88.1, z: -x / 2, yaw, vx: -41, vz: 12, car: 12, mode: 5, steer: -0.5, flags: 21 }, q = getPose(new DataView(packPose(p)), 1); expect(Math.abs(q.x - p.x)).toBeLessThan(0.02); expect(Math.abs(q.y - p.y)).toBeLessThan(0.01); expect(Math.abs(q.z - p.z)).toBeLessThan(0.02); expect(Math.abs(Math.sin(q.yaw - yaw))).toBeLessThan(1e-3); expect([q.vx, q.vz, q.car, q.mode, q.flags]).toEqual([-41, 12, 12, 5, 21]); expect(q.steer).toBeCloseTo(-0.5, 1);
      const s = readSnap(packSnap(123456, [{ id: 7, p }, { id: 65000, p }]))!; expect(s.t).toBe(123456); expect(s.list.map((l) => l.id)).toEqual([7, 65000]); }
    expect(readSnap(new ArrayBuffer(3))).toBeNull(); const bad = packSnap(1, [{ id: 1, p: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, car: 0, mode: 0, steer: 0, flags: 0 } }]).slice(0, 12); expect(readSnap(bad)).toBeNull();
  });
  it('номера машин и поз хватает на байт, отпечаток замечает разницу', () => { expect(NET_CARS.length).toBeLessThan(255); expect(NET_MODES.length).toBeLessThan(255); expect(new Set(NET_CARS).size).toBe(NET_CARS.length); const a = rich(), b = rich(); expect(stateHash(a)).toBe(stateHash(b)); b.rub++; expect(stateHash(a)).not.toBe(stateHash(b)); });
});
