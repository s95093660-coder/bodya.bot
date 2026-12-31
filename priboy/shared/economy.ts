// Экономика: чистая функция «состояние + действие → новое состояние».
// Один и тот же код считает деньги офлайн и на сервере, поэтому клиенту верить не нужно.
import { BIZ, BIZ_MAX, bizRate, bizUpCost, CAR_PRICE, DAILY, FINISHES, FISH, FOOD, FUEL_PRICE, hireBonus, HOMES, JOB, levelOf, NEONS, PACKS, PAINTS, partCost, PART_MAX, PEARL_RUB, PLATE_PEARL, postOf, PROMO, promoBonus, RACES, rankOf, RENAME_COST, repairCost, RIMS, rimCost, SEASON, SEASON_FREE, SEASON_PREM, SEASON_PRICE, SHELLS, spoilerCost, SPOILERS, STARTER, TASKS, type TaskDef, TINTS, UNIFORM_POST, VIP_DAYS, VIP_PRICE, WRAP_COLORS, WRAPS, type JobId, type Part, type Reward } from './catalog.ts';
import { bustFine, capacity, COOL, fencePrice, haul, lawyerCost, LOOT_BY, NEED, newThief, orders, PLACES, pocket, SCRAP_GAP, scrapPay, thiefRank, TOOL, weight, type ThiefSave } from './thief.ts';
import { cleanLook, CLOTH, DEFAULT_LOOK, SKIN_SET, SLOTS, wearSkin, type Look } from './wardrobe.ts';

export interface OwnedCar { id: string; paint: string; plate: string; rim: number; spoiler: number; neon: string; kit: number; /** отделка краски, плёнка и её цвет, тонировка */ fin: number; wrap: number; wrapC: string; tint: number; parts: Record<Part, number>; fuel: number; hp: number; km: number }
export interface Save {
  v: 1; name: string; look: Look; made: boolean; created: number; last: number;
  rub: number; pearl: number; xp: number;
  cars: OwnedCar[]; active: number; homes: string[]; biz: Record<string, { lvl: number; t: number }>; cloth: string[];
  story: number; jobs: Partial<Record<JobId, { xp: number; n: number }>>;
  /** место работы и трудовая книжка: дни приёма и увольнения, сколько сделано */
  work: JobId | ''; book: { j: JobId; a: number; b: number; n: number }[]; jobT: Partial<Record<string, number>>;
  fish: { id: string; w: number }[]; bestFish: Record<string, number>;
  daily: { day: number; streak: number }; tasks: { day: number; list: { id: string; n: number; done: boolean }[] };
  season: { id: string; xp: number; free: number[]; prem: number[]; premium: boolean };
  vip: number; promo: string[]; shells: number[]; races: Record<string, { best: number; wins: number; /** сутки и число призов за них */ day?: number; n?: number }>; sku: Record<string, number>;
  adT: number; adN: number; stat: Record<string, number>; fines: number; day0: number;
  thief: ThiefSave;
}
export type Action =
  | { t: 'job'; job: JobId; dist: number; q: number; /** сколько друзей из команды помогало */ crew?: number } | /** доля помощника, начисляет только сервер */ { t: 'share'; rub: number; xp: number } | { t: 'hire'; job: JobId } | { t: 'quit' } | { t: 'fish'; id: string; w: number } | { t: 'sellFish' }
  | { t: 'buyCar'; id: string; paint: string; plate: string } | { t: 'giveCar'; id: string; paint: string; plate: string } | { t: 'sellCar'; i: number } | { t: 'active'; i: number } | { t: 'carState'; i: number; fuel: number; hp: number; km: number }
  | { t: 'paint'; i: number; c: string } | { t: 'neon'; i: number; c: string } | { t: 'rim'; i: number; n: number } | { t: 'spoiler'; i: number; n: number } | { t: 'finish'; i: number; n: number } | { t: 'wrap'; i: number; n: number; c: string } | { t: 'tint'; i: number; n: number } | { t: 'part'; i: number; p: Part } | { t: 'plate'; i: number; plate: string } | { t: 'fuel'; i: number; l: number } | { t: 'repair'; i: number }
  | { t: 'cloth'; id: string } | { t: 'skin'; id: string } | { t: 'look'; look: Look } | { t: 'name'; name: string; look: Look } | { t: 'rename'; name: string }
  | { t: 'home'; id: string } | { t: 'biz'; id: string } | { t: 'bizUp'; id: string } | { t: 'collect' }
  | { t: 'daily' } | { t: 'task'; id: string } | { t: 'season'; lvl: number; prem: boolean } | { t: 'seasonBuy' } | { t: 'vip' } | { t: 'exchange'; n: number }
  | { t: 'promo'; code: string } | { t: 'fine'; sum: number; why: string } | { t: 'race'; id: string; place: number; time: number } | { t: 'raceFee'; id: string } | { t: 'story'; step: number } | { t: 'shell'; i: number }
  | { t: 'thief' } | { t: 'steal' } | { t: 'burg'; h: number; k: number } | { t: 'loot'; i: number } | { t: 'out'; clean: boolean } | { t: 'fence' } | { t: 'tool'; id: string }
  | { t: 'order'; i: number } | { t: 'orderOff' } | { t: 'chop'; hp: number } | { t: 'scrap'; id: string; hp: number } | { t: 'bust'; st: number } | { t: 'lawyer' }
  | { t: 'food'; id: string } | { t: 'ad'; kind: 'cash' | 'double'; sum?: number } | { t: 'progress'; ev: string; n: number } | { t: 'iap'; sku: string } | { t: 'spend'; sum: number; why: string };
export interface Result { ok: boolean; err?: string; rub?: number; pearl?: number; xp?: number; up?: number; reward?: Reward; text?: string; rank?: number; /** новая должность и премия за неё */ post?: number; prize?: number; /** что украдено */ loot?: string }

export const DAY = 86400000;
export const dayOf = (t: number) => Math.floor((t + 3 * 3600000) / DAY); // сутки по московскому времени
export const STORY: { rub: number; xp: number; pearl?: number; car?: string }[] = [
  { rub: 3500, xp: 20 }, { rub: 800, xp: 25 }, { rub: 1200, xp: 40 }, { rub: 0, xp: 40, car: 'volna' }, { rub: 1500, xp: 45 }, { rub: 2500, xp: 60 }, { rub: 3000, xp: 70 }, { rub: 4000, xp: 80, pearl: 10 }, { rub: 6000, xp: 90 }, { rub: 8000, xp: 110 }, { rub: 9000, xp: 120 }, { rub: 14000, xp: 150 }, { rub: 20000, xp: 200, pearl: 20 }, { rub: 60000, xp: 400, pearl: 60 },
];

export function newSave(name = '', now = 0): Save {
  return { v: 1, name, look: { ...DEFAULT_LOOK }, made: false, created: now, last: now, rub: 0, pearl: 0, xp: 0, cars: [], active: -1, homes: [], biz: {}, cloth: ['tee_white', 'jeans_blue', 'sneak_white', 'none_hat', 'none_acc'], story: 0, jobs: {}, work: '', book: [], jobT: {}, fish: [], bestFish: {}, daily: { day: 0, streak: 0 }, tasks: { day: 0, list: [] }, season: { id: SEASON.id, xp: 0, free: [], prem: [], premium: false }, vip: 0, promo: [], shells: [], races: {}, sku: {}, adT: 0, adN: 0, stat: {}, fines: 0, day0: dayOf(now), thief: newThief() };
}
export const slots = (s: Save) => 1 + Math.max(0, ...s.homes.map((h) => (HOMES.find((x) => x.id === h)?.slots ?? 1) - 1));
export const isVip = (s: Save, now: number) => s.vip > now;
export const seasonLevel = (s: Save) => Math.min(SEASON.levels, Math.floor(s.season.xp / SEASON.xpPer));
export const offlineCap = (s: Save, now: number) => (isVip(s, now) ? 16 : 8) * 3600000;
export function bizIncome(s: Save, now: number): number { let sum = 0; for (const b of BIZ) { const o = s.biz[b.id]; if (o) sum += (bizRate(b, o.lvl) * Math.min(Math.max(0, now - o.t), offlineCap(s, now))) / 3600000; } return Math.floor(sum); }
export const seasonXpOf = (s: Save) => ({ lvl: seasonLevel(s), cur: s.season.xp % SEASON.xpPer });

/** Три задания дня: у игроков одного уровня одинаковые, каждый день разные. Кто знаком со Шмелем (rank > 0), получает одно воровское, зато без полицейских. */
export function tasksFor(day: number, lvl: number, rank = 0): string[] {
  const pool = TASKS.filter((t) => !t.rank && lvl >= (t.lvl ?? 1) && !(rank && t.ev === 'police')), dark = TASKS.filter((t) => t.rank && rank >= t.rank), out: string[] = [];
  let h = (day * 2654435761) >>> 0; const next = (P: TaskDef[]) => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 40503) >>> 0; const t = P[h % P.length].id; if (!out.includes(t)) out.push(t); };
  if (dark.length) next(dark); while (out.length < 3) next(pool); return out;
}
/** Воровской ранг для заданий: 0, пока карьера не начата. */
export const darkRank = (s: Save) => (s.thief.on ? thiefRank(s.thief) : 0);

const fin = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const int = (v: unknown) => (Number.isInteger(v) ? (v as number) : -1);
/** Поиск по таблице только среди собственных ключей: иначе «constructor» от подделанного клиента портит счёт. */
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k); // Object.hasOwn нет в старых WebView
const own = <T>(o: Record<string, T>, k: unknown): T | undefined => (typeof k === 'string' && has(o, k) ? o[k] : undefined);
/** Работа вместе: прибавка водителю за каждого друга рядом, доля самого друга и предел такой помощи за сутки. */
export const CREW = 0.15, SHARE = 0.6, SHARE_DAY = 50000;
/** Полных призов в день на каждой трассе; дальше платят пятую часть. */
export const RACE_DAILY = 3;
export const racesLeft = (s: Save, id: string, now: number) => { const o = s.races[id]; return RACE_DAILY - (o && o.day === dayOf(now) ? Math.min(RACE_DAILY, o.n ?? 0) : 0); };
export const PLATE_RE = /^[АВЕКМНОРСТУХ]\d{3}[АВЕКМНОРСТУХ]{2}$/;
export const cleanName = (n: unknown) => String(n ?? '').replace(/[^A-Za-zА-Яа-яЁё0-9_\- ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);

/** Меняет состояние на месте. Возвращает ok:false и текст ошибки, если действие невозможно; состояние при этом не меняется. */
export function apply(s: Save, a: Action, now: number): Result {
  const no = (err: string): Result => ({ ok: false, err }), lvl0 = levelOf(s.xp).lvl, vip = isVip(s, now);
  const out: Result = { ok: true };
  const add = (rub: number) => { rub = Math.round(rub); s.rub += rub; out.rub = (out.rub ?? 0) + rub; if (rub > 0) s.stat.earned = (s.stat.earned ?? 0) + rub; };
  const pay = (rub: number) => { if (s.rub < rub) return false; s.rub -= rub; out.rub = (out.rub ?? 0) - rub; s.stat.spent = (s.stat.spent ?? 0) + rub; return true; };
  const payP = (p: number) => { if (s.pearl < p) return false; s.pearl -= p; out.pearl = (out.pearl ?? 0) - p; return true; };
  const xp = (n: number) => { n = Math.round(n * (vip ? 1.25 : 1)); s.xp += n; out.xp = (out.xp ?? 0) + n; s.season.xp += n; };
  const give = (r: Reward) => { if (r.rub) add(r.rub); if (r.pearl) { s.pearl += r.pearl; out.pearl = (out.pearl ?? 0) + r.pearl; } if (r.xp) xp(r.xp); if (r.cloth && !s.cloth.includes(r.cloth)) s.cloth.push(r.cloth); if (r.fuel) for (const c of s.cars) c.fuel = 1; out.reward = r; };
  const roll = () => { const d = dayOf(now); if (s.tasks.day !== d) s.tasks = { day: d, list: tasksFor(d, lvl0, darkRank(s)).map((id) => ({ id, n: 0, done: false })) }; };
  const prog = (ev: string, n: number) => { roll(); for (const t of s.tasks.list) { const D = TASKS.find((x) => x.id === t.id); if (D && !t.done && D.ev === ev) t.n = Math.min(D.n, t.n + n); } s.stat[ev] = (s.stat[ev] ?? 0) + n; };
  /** Опыт за воровское дело: растёт и общий уровень, и ранг. */
  const crime = (n: number, r0: number) => { s.thief.xp += n; xp(Math.round(n * 0.8)); const r1 = thiefRank(s.thief); if (r1 > r0) out.rank = r1; };
  const car = (i: unknown): OwnedCar | null => s.cars[int(i)] ?? null;
  const gap = (k: string, sec: number) => { const l = s.jobT[k] ?? 0; if (now - l < sec * 1000) return false; s.jobT[k] = now; return true; };
  const newCar = (id: string, paint: string, plate: string): OwnedCar => ({ id, paint: PAINTS.some((p) => p.c === paint) ? paint : PAINTS[0].c, plate: PLATE_RE.test(plate) ? plate : 'М017ОР', rim: CAR_PRICE[id].rim, spoiler: CAR_PRICE[id].sp ?? 0, neon: '', kit: 0, fin: 0, wrap: 0, wrapC: '', tint: 0, parts: { engine: 0, gear: 0, grip: 0, brake: 0 }, fuel: 0.75, hp: 100, km: 0 });

  switch (a.t) {
    case 'name': { const n = cleanName(a.name); if (n.length < 2) return no('Имя короче двух букв'); s.name = n; s.look = cleanLook(a.look); for (const k of ['top', 'bottom', 'shoes', 'hat', 'acc'] as const) { const c = CLOTH[s.look[k]]; if (c.price > 5500 || c.pearl || c.season || c.work || c.set) s.look[k] = DEFAULT_LOOK[k]; if (!s.cloth.includes(s.look[k])) s.cloth.push(s.look[k]); } s.made = true; break; }
    case 'rename': { const n = cleanName(a.name); if (n.length < 2) return no('Имя короче двух букв'); if (n === s.name) return no('Это имя и так твоё'); if (!pay(RENAME_COST)) return no('Не хватает денег'); s.name = n; break; }
    case 'job': {
      const j = own(JOB, a.job); if (!j || a.job === 'fisher') return no('Нет такой работы'); if (s.work !== a.job) return no('Сначала устройся на эту работу'); if (lvl0 < j.lvl) return no(`Нужен ${j.lvl} уровень`); if (!gap('job', j.gap)) return no('Слишком быстро');
      const o = (s.jobs[a.job] ??= { xp: 0, n: 0 }), r0 = rankOf(o.xp), d = fin(a.dist, 0, j.maxDist), q = fin(a.q, 0, 1);
      add((j.base + (j.per100 * d) / 100) * (1 + j.bonus * q) * (1 + 0.05 * (r0 - 1)) * (vip ? 1.25 : 1) * (1 + CREW * Math.trunc(fin(a.crew, 0, 3)))); xp(j.xp * (0.7 + 0.5 * q)); o.xp += Math.round(j.xp * (0.6 + 0.6 * q)); o.n++; const r1 = rankOf(o.xp), rec = s.book[s.book.length - 1]; if (rec) rec.n++;
      if (r1 > r0) { out.rank = r1; const p1 = postOf(r1); if (p1 > postOf(r0)) { out.post = p1; out.prize = promoBonus(j, p1); add(out.prize); if (p1 === UNIFORM_POST && a.job !== 'police') for (const id of Object.values(j.uni)) if (CLOTH[id]?.work && !s.cloth.includes(id)) s.cloth.push(id); } } prog(a.job, 1); prog('job', 1); break;
    }
    case 'share': {
      const day = dayOf(now); if (s.stat.helpDay !== day) { s.stat.helpDay = day; s.stat.helpSum = 0; } const left = Math.max(0, SHARE_DAY - (s.stat.helpSum ?? 0)), rub = Math.min(left, fin(a.rub, 0, 20000)); if (rub < 1) return no('Дневной лимит помощи');
      s.stat.helpSum = (s.stat.helpSum ?? 0) + rub; add(rub); xp(fin(a.xp, 0, 200)); prog('help', 1); break;
    }
    case 'hire': {
      const j = own(JOB, a.job); if (!j || a.job === 'fisher') return no('Нет такой вакансии'); if (s.work === a.job) return no('Ты здесь уже работаешь'); if (lvl0 < j.lvl) return no(`Нужен ${j.lvl} уровень`); if (a.job === 'police' && s.thief.rec) return no('С судимостью в полицию не берут');
      const d = dayOf(now), old = s.book[s.book.length - 1]; if (old && !old.b) old.b = d; if (!s.jobs[a.job]) { s.jobs[a.job] = { xp: 0, n: 0 }; add(hireBonus(j)); xp(10); } s.work = a.job; s.book.push({ j: a.job, a: d, b: 0, n: 0 }); if (s.book.length > 40) s.book.shift(); prog('hire', 1); break;
    }
    case 'quit': { if (!s.work) return no('Ты нигде не работаешь'); const rec = s.book[s.book.length - 1]; if (rec) rec.b = dayOf(now); s.work = ''; break; }
    case 'fish': { const f = FISH.find((x) => x.id === a.id); if (!f || f.lvl > rankOf(s.jobs.fisher?.xp ?? 0)) return no('Нет такой рыбы'); if (!gap('fish', 5)) return no('Слишком быстро'); if (s.fish.length >= 30) return no('Садок полон — сдай улов'); const w = Math.round(fin(a.w, f.min, f.max) * 100) / 100; s.fish.push({ id: f.id, w }); if (w > (s.bestFish[f.id] ?? 0)) s.bestFish[f.id] = w; const o = (s.jobs.fisher ??= { xp: 0, n: 0 }), r0 = rankOf(o.xp); o.xp += 6 + Math.round(f.fight * 10); o.n++; if (rankOf(o.xp) > r0) out.rank = rankOf(o.xp); xp(5 + f.fight * 9); prog('fish', 1); break; }
    case 'sellFish': { if (!s.fish.length) return no('Садок пуст'); const r = rankOf(s.jobs.fisher?.xp ?? 0); let sum = 0; for (const f of s.fish) sum += (FISH.find((x) => x.id === f.id)?.price ?? 0) * f.w; add(sum * (1 + 0.05 * (r - 1)) * (vip ? 1.25 : 1)); s.fish = []; break; }
    case 'buyCar': { const c = own(CAR_PRICE, a.id); if (!c) return no('Нет такой машины'); if (lvl0 < c.lvl) return no(`Нужен ${c.lvl} уровень`); if (s.cars.length >= slots(s)) return no('Нет места: купи жильё побольше'); if (!pay(c.price)) return no('Не хватает денег'); s.cars.push(newCar(a.id, a.paint, a.plate)); s.active = s.cars.length - 1; prog('car', 1); break; }
    case 'giveCar': return no('Недоступно');
    case 'sellCar': { const c = car(a.i); if (!c) return no('Нет такой машины'); if (s.cars.length === 1) return no('Последнюю машину продавать нельзя'); const P = CAR_PRICE[c.id].price, up = Object.values(c.parts).reduce((x, l) => x + (partCost(P, 1) * l * (l + 1)) / 2, 0); add((P * 0.55 + up * 0.35) * (0.6 + 0.4 * (c.hp / 100))); s.cars.splice(a.i, 1); s.active = Math.min(s.active, s.cars.length - 1); break; }
    case 'active': if (!car(a.i)) return no('Нет такой машины'); s.active = a.i; break;
    case 'carState': { const c = car(a.i); if (!c) return no(''); c.fuel = Math.min(c.fuel, fin(a.fuel, 0, 1)); c.hp = Math.min(c.hp, fin(a.hp, 0, 100)); const d = fin(a.km, 0, 5); c.km += d; if (d > 0) prog('km', d); break; }
    case 'paint': { const c = car(a.i), p = PAINTS.find((x) => x.c === a.c); if (!c || !p) return no('Нет такого цвета'); if (c.paint === p.c) return no('Уже этот цвет'); if (p.pearl ? !payP(p.pearl) : !pay(p.price)) return no(p.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); c.paint = p.c; prog('tune', 1); break; }
    case 'neon': { const c = car(a.i), p = NEONS.find((x) => x.c === a.c); if (!c || !p) return no('Нет такой подсветки'); if (c.neon === p.c) return no('Уже стоит'); if (p.pearl ? !payP(p.pearl) : !pay(p.price)) return no(p.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); c.neon = p.c; prog('tune', 1); break; }
    case 'rim': { const c = car(a.i); if (!c || !RIMS[int(a.n)]) return no('Нет таких дисков'); if (c.rim === a.n) return no('Уже стоят'); if (!pay(rimCost(CAR_PRICE[c.id].price))) return no('Не хватает денег'); c.rim = a.n; prog('tune', 1); break; }
    case 'spoiler': { const c = car(a.i); if (!c || !SPOILERS[int(a.n)]) return no('Нет такого спойлера'); if (c.spoiler === a.n) return no('Уже стоит'); if (!pay(spoilerCost(CAR_PRICE[c.id].price, a.n))) return no('Не хватает денег'); c.spoiler = a.n; prog('tune', 1); break; }
    case 'finish': { const c = car(a.i), p = FINISHES[int(a.n)]; if (!c || !p) return no('Нет такой отделки'); if (c.fin === a.n) return no('Уже так'); if (p.pearl ? !payP(p.pearl) : !pay(p.price)) return no(p.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); c.fin = a.n; prog('tune', 1); break; }
    case 'wrap': { const c = car(a.i), p = WRAPS[int(a.n)]; if (!c || !p || (a.n > 0 && !WRAP_COLORS.includes(a.c))) return no('Нет такой плёнки'); const col = a.n ? a.c : ''; if (c.wrap === a.n && c.wrapC === col) return no('Уже наклеена'); if (p.pearl ? !payP(p.pearl) : !pay(p.price)) return no(p.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); c.wrap = a.n; c.wrapC = col; prog('tune', 1); break; }
    case 'tint': { const c = car(a.i), p = TINTS[int(a.n)]; if (!c || !p) return no('Нет такой тонировки'); if (c.tint === a.n) return no('Уже стоит'); if (!pay(p.price)) return no('Не хватает денег'); c.tint = a.n; prog('tune', 1); break; }
    case 'part': { const c = car(a.i); if (!c || typeof a.p !== 'string' || !has(c.parts, a.p)) return no('Нет такой детали'); if (c.parts[a.p] >= PART_MAX) return no('Уже максимум'); if (!pay(partCost(CAR_PRICE[c.id].price, c.parts[a.p] + 1))) return no('Не хватает денег'); c.parts[a.p]++; prog('tune', 1); xp(12); break; }
    case 'plate': { const c = car(a.i); if (!c) return no('Нет такой машины'); if (!PLATE_RE.test(a.plate)) return no('Формат: буква, три цифры, две буквы'); if (!payP(PLATE_PEARL)) return no('Не хватает жемчуга'); c.plate = a.plate; break; }
    case 'fuel': { const c = car(a.i); if (!c) return no('Нет такой машины'); const T = CAR_PRICE[c.id].tank, l = Math.min(fin(a.l, 0, T), T * (1 - c.fuel)); if (l < 0.5) return no('Бак полон'); const cost = Math.ceil(l * FUEL_PRICE); if (!pay(cost)) return no('Не хватает денег'); c.fuel = Math.min(1, c.fuel + l / T); break; }
    case 'repair': { const c = car(a.i); if (!c) return no('Нет такой машины'); if (c.hp >= 100) return no('Машина целая'); if (!pay(repairCost(CAR_PRICE[c.id].price, c.hp))) return no('Не хватает денег'); c.hp = 100; break; }
    case 'cloth': { const c = own(CLOTH, a.id); if (!c || c.work || c.season || c.set) return no('Не продаётся'); if (s.cloth.includes(c.id)) return no('Уже куплено'); if (c.pearl ? !payP(c.pearl) : !pay(c.price)) return no(c.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); s.cloth.push(c.id); s.look = { ...s.look, [c.slot]: c.id }; prog('cloth', 1); break; }
    case 'skin': { const k = own(SKIN_SET, a.id); if (!k) return no('Нет такого скина'); if (SLOTS.every((x) => s.cloth.includes(k[x]))) return no('Уже куплено'); if (k.pearl ? !payP(k.pearl) : !pay(k.price)) return no(k.pearl ? 'Не хватает жемчуга' : 'Не хватает денег'); for (const x of SLOTS) if (!s.cloth.includes(k[x])) s.cloth.push(k[x]); s.look = wearSkin(s.look, k); prog('cloth', 1); break; }
    case 'look': { const l = cleanLook(a.look); for (const k of ['top', 'bottom', 'shoes', 'hat', 'acc'] as const) if (!s.cloth.includes(l[k])) return no('Этой вещи нет в гардеробе'); s.look = l; break; }
    case 'home': { const h = HOMES.find((x) => x.id === a.id); if (!h) return no('Нет такого жилья'); if (s.homes.includes(h.id)) return no('Уже твоё'); if (!pay(h.price)) return no('Не хватает денег'); s.homes.push(h.id); xp(60); break; }
    case 'biz': { const b = BIZ.find((x) => x.id === a.id); if (!b) return no('Нет такого бизнеса'); if (s.biz[b.id]) return no('Уже твой'); if (lvl0 < b.lvl) return no(`Нужен ${b.lvl} уровень`); if (!pay(b.price)) return no('Не хватает денег'); s.biz[b.id] = { lvl: 1, t: now }; xp(90); break; }
    case 'bizUp': { const b = BIZ.find((x) => x.id === a.id), o = b && s.biz[b.id]; if (!b || !o) return no('Это не твой бизнес'); if (o.lvl >= BIZ_MAX) return no('Уже максимум'); const inc = (bizRate(b, o.lvl) * Math.min(now - o.t, offlineCap(s, now))) / 3600000; if (!pay(bizUpCost(b, o.lvl))) return no('Не хватает денег'); add(inc); o.t = now; o.lvl++; xp(50); break; }
    case 'collect': { const sum = bizIncome(s, now); if (sum < 1) return no('Касса пока пуста'); add(sum); for (const k in s.biz) s.biz[k].t = now; break; }
    case 'daily': { const d = dayOf(now); if (s.daily.day === d) return no('Сегодня уже забрано'); s.daily.streak = s.daily.day === d - 1 ? (s.daily.streak % DAILY.length) + 1 : 1; s.daily.day = d; give(DAILY[s.daily.streak - 1]); break; }
    case 'task': { roll(); const t = s.tasks.list.find((x) => x.id === a.id), D = TASKS.find((x) => x.id === a.id); if (!t || !D) return no('Нет такого задания'); if (t.done) return no('Уже забрано'); if (t.n < D.n) return no('Ещё не выполнено'); t.done = true; give({ rub: D.rub, pearl: D.pearl }); s.season.xp += D.sxp; break; }
    case 'season': { const l = int(a.lvl), T = a.prem ? s.season.prem : s.season.free; if (l < 1 || l > SEASON.levels || l > seasonLevel(s)) return no('Уровень ещё не открыт'); if (a.prem && !s.season.premium) return no('Нужен сезонный пропуск'); if (T.includes(l)) return no('Уже забрано'); T.push(l); give((a.prem ? SEASON_PREM : SEASON_FREE)[l - 1]); break; }
    case 'seasonBuy': if (s.season.premium) return no('Пропуск уже есть'); if (!payP(SEASON_PRICE)) return no('Не хватает жемчуга'); s.season.premium = true; break;
    case 'vip': if (!payP(VIP_PRICE)) return no('Не хватает жемчуга'); s.vip = Math.max(now, s.vip) + VIP_DAYS * DAY; break;
    case 'exchange': { const n = int(a.n); if (n < 1 || n > 5000) return no('Неверное количество'); if (!payP(n)) return no('Не хватает жемчуга'); add(n * PEARL_RUB); break; }
    case 'promo': { const code = String(a.code).trim().toUpperCase().replace(/\s/g, ''), p = own(PROMO, code); if (!p) return no('Такого промокода нет'); if (s.promo.includes(code)) return no('Промокод уже использован'); s.promo.push(code); give({ rub: p.rub, pearl: p.pearl, fuel: p.fuel }); out.text = p.text; break; }
    case 'fine': { const sum = Math.min(Math.round(fin(a.sum, 0, 60000)), s.rub); s.rub -= sum; out.rub = -sum; s.fines += sum; s.stat.fines = (s.stat.fines ?? 0) + 1; break; }
    case 'spend': { const sum = Math.round(fin(a.sum, 0, 1e7)); if (!pay(sum)) return no('Не хватает денег'); break; }
    case 'raceFee': { const r = RACES.find((x) => x.id === a.id); if (!r) return no('Нет такой гонки'); if (lvl0 < r.lvl) return no(`Нужен ${r.lvl} уровень`); if (!pay(r.fee)) return no('Не хватает денег на взнос'); s.jobT['race_' + r.id] = now; break; }
    case 'race': { const r = RACES.find((x) => x.id === a.id), t0 = s.jobT['race_' + a.id]; if (!r || !t0) return no('Сначала внеси взнос'); if (now - t0 < 20000) return no('Слишком быстро'); delete s.jobT['race_' + a.id]; const p = int(a.place), o = (s.races[r.id] ??= { best: 0, wins: 0 }), full = racesLeft(s, r.id, now) > 0; if (p >= 1 && p <= 3) { add(r.prize[p - 1] * (vip ? 1.25 : 1) * (full ? 1 : 0.2)); const d = dayOf(now); o.n = o.day === d ? (o.n ?? 0) + 1 : 1; o.day = d; } if (p === 1) o.wins++; const tm = fin(a.time, 0, 3600000); if (r.kind === 'drift' ? tm > o.best : tm > 0 && (o.best === 0 || tm < o.best)) o.best = tm; xp(p === 1 ? 60 : p <= 3 ? 40 : 20); prog('race', 1); break; }
    case 'story': { const st = STORY[int(a.step)]; if (!st || a.step !== s.story) return no('Другой шаг сюжета'); s.story++; if (st.rub) add(st.rub); if (st.pearl) { s.pearl += st.pearl; out.pearl = st.pearl; } xp(st.xp); if (st.car) { s.cars.push({ ...newCar(st.car, '#d8c79a', 'М017ОР'), hp: 70, fuel: 0.5 }); s.active = s.cars.length - 1; } break; }
    case 'shell': { const i = int(a.i); if (i < 0 || i >= SHELLS) return no('Нет такой ракушки'); if (s.shells.includes(i)) return no('Уже найдена'); s.shells.push(i); const all = s.shells.length === SHELLS; give({ rub: all ? 150000 : 700 + s.shells.length * 60, pearl: all ? 100 : s.shells.length % 5 === 0 ? 5 : 0, xp: 15 }); prog('shell', 1); break; }
    // ── Воровская карьера ──
    case 'thief': { if (s.thief.on) return no('Вы уже знакомы'); s.thief.on = true; xp(15); break; }
    case 'steal': {
      const T = s.thief, r = thiefRank(T); if (!T.on) return no('Сначала найди Шмеля'); if (T.in) return no(''); if (!gap('steal', 6)) return no('Слишком быстро'); const p = pocket(T.n, s.created | 0, r);
      if (p.id && weight(T.bag) + LOOT_BY[p.id].w > capacity(s.look.acc)) return no('Карманы полны: сдай добычу'); T.n++; if (p.id) { T.bag.push(p.id); out.loot = p.id; } else add(p.rub); crime(8, r); prog('steal', 1); break;
    }
    case 'burg': {
      const T = s.thief, r = thiefRank(T), k = int(a.k), h = int(a.h), P = PLACES[k]; if (!T.on || !P || h < 0 || h > 999) return no('Сюда не попасть'); if (r < P.rank) return no(`Нужен ранг «${P.rank}»`); if (T.in && now - T.in.t < 6 * 60000) return no('Ты уже внутри');
      for (const q in T.cool) if (now - T.cool[q] > COOL) delete T.cool[q]; if (has(T.cool, 'h' + h)) return no('Здесь недавно были. Дай хозяевам успокоиться'); T.cool['h' + h] = now; T.n++; T.in = { h, k, seed: (T.n * 7919 + h * 31 + (s.created % 100000)) | 0, t: now, got: [] }; break;
    }
    case 'loot': {
      const T = s.thief, I = T.in, i = int(a.i); if (!I || now - I.t > 6 * 60000) return no('Поздно'); const id = haul(I.k, I.seed)[i]; if (!id) return no('Тут пусто'); if (I.got.includes(i)) return no('Уже взято'); if (LOOT_BY[id].safe && now - I.t < 7000) return no('Слишком быстро'); if (weight(T.bag) + LOOT_BY[id].w > capacity(s.look.acc)) return no('Не унести: слишком тяжело'); if (!gap('loot', 0.7)) return no('Слишком быстро');
      I.got.push(i); T.bag.push(id); out.loot = id; crime(9, thiefRank(T)); break;
    }
    case 'out': { const T = s.thief, I = T.in; if (!I) return no(''); T.in = null; if (I.got.length && a.clean === true) crime(25, thiefRank(T)); if (I.got.length) prog('burg', 1); break; }
    case 'fence': { const T = s.thief, r = thiefRank(T), d = dayOf(now); if (!T.bag.length) return no('Сдавать нечего'); add(T.bag.reduce((q, id) => q + fencePrice(id, r, d), 0) * (vip ? 1.1 : 1)); T.bag = []; break; }
    case 'tool': { const T = s.thief, t = own(TOOL, a.id); if (!T.on || !t) return no('Такого у Шмеля нет'); if (T.tools.includes(t.id)) return no('Уже есть'); if (thiefRank(T) < t.rank) return no(`Нужен ранг ${t.rank}`); if (!pay(t.price)) return no('Не хватает денег'); T.tools.push(t.id); break; }
    case 'order': { const T = s.thief, r = thiefRank(T), o = orders(T.ords, s.created | 0, r)[int(a.i)]; if (!T.on || r < NEED.order) return no(`Нужен ранг ${NEED.order}`); if (!o) return no('Такого заказа нет'); if (T.ord) return no('Сначала закончи прошлый заказ'); T.ord = { ...o, t: now }; break; }
    case 'orderOff': { const T = s.thief; if (!T.ord) return no('Заказа нет'); T.ord = null; T.ords++; break; }
    case 'chop': { const T = s.thief, o = T.ord; if (!o) return no('Заказа нет'); if (now - o.t < 30000) return no('Слишком быстро'); add(o.rub * (0.55 + 0.45 * (fin(a.hp, 0, 100) / 100))); T.ord = null; T.ords++; T.n++; crime(45, thiefRank(T)); prog('chop', 1); break; }
    case 'scrap': { const T = s.thief, r = thiefRank(T); if (!T.on || r < NEED.order) return no(`Нужен ранг ${NEED.order}`); if (!own(CAR_PRICE, a.id)) return no('Такую машину не берут'); if (!gap('scrap', SCRAP_GAP)) return no('Мастер ещё занят прошлой машиной'); add(scrapPay(a.id, r, fin(a.hp, 0, 100))); T.n++; crime(14, r); prog('chop', 1); break; }
    case 'bust': { const T = s.thief, sum = Math.min(bustFine(fin(a.st, 1, 5)), s.rub), guilty = T.bag.length > 0 || !!T.ord || !!T.in; s.rub -= sum; out.rub = -sum; s.fines += sum; s.stat.fines = (s.stat.fines ?? 0) + 1; if (guilty) T.rec = Math.min(9, T.rec + 1); T.bag = []; T.in = null; if (T.ord) { T.ord = null; T.ords++; } if (guilty && s.work === 'police') { const rec = s.book[s.book.length - 1]; if (rec) rec.b = dayOf(now); s.work = ''; } s.stat.bust = (s.stat.bust ?? 0) + 1; break; }
    case 'lawyer': { const T = s.thief; if (!T.rec) return no('Биография и так чистая'); if (!pay(lawyerCost(T.rec))) return no('Не хватает денег'); T.rec = 0; break; }
    case 'food': { const f = FOOD.find((x) => x.id === a.id); if (!f) return no('Нет в меню'); if (!pay(f.price)) return no('Не хватает денег'); prog('eat', 1); break; }
    case 'ad': { const d = dayOf(now); if (dayOf(s.adT) !== d) s.adN = 0; if (s.adN >= 12) return no('На сегодня реклама закончилась'); if (now - s.adT < 45000) return no('Подожди минутку'); s.adT = now; s.adN++; if (a.kind === 'cash') add(1800 + lvl0 * 450); else add(Math.min(fin(a.sum, 0, 30000), 3000 + lvl0 * 700)); break; }
    case 'progress': { if (a.ev !== 'drift') return no(''); prog('drift', fin(a.n, 0, 3000)); break; }
    case 'iap': { const p = PACKS.find((x) => x.sku === a.sku); if (p) { const first = !s.sku[p.sku]; give({ pearl: p.pearls + p.bonus + (first ? p.pearls : 0) }); s.sku[p.sku] = (s.sku[p.sku] ?? 0) + 1; } else if (a.sku === STARTER.sku) { if (s.sku.starter) return no('Набор уже куплен'); s.sku.starter = 1; give({ pearl: STARTER.pearls, rub: STARTER.cash, cloth: STARTER.cloth }); } else return no('Нет такого товара'); break; }
    default: return no('Неизвестное действие');
  }
  s.last = now;
  const l1 = levelOf(s.xp).lvl;
  if (l1 > lvl0) { out.up = l1; let rub = 0, p = 0; for (let l = lvl0 + 1; l <= l1; l++) { rub += 600 * l; if (l % 5 === 0) p += 15; } s.rub += rub; s.pearl += p; }
  return out;
}
/** Восстанавливает сохранение любой свежести: недостающие и испорченные поля берутся из шаблона. */
export function migrate(raw: unknown, now: number): Save {
  const b = newSave('', now); if (!raw || typeof raw !== 'object') return b;
  const o = raw as Record<string, unknown>, s = { ...b, ...o } as Save, S = s as unknown as Record<string, unknown>, B = b as unknown as Record<string, unknown>, obj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  for (const k in B) { const d = B[k], v = S[k]; if (typeof d === 'number' ? !Number.isFinite(v) : Array.isArray(d) ? !Array.isArray(v) : obj(d) ? !obj(v) : typeof v !== typeof d) S[k] = d; }
  s.look = cleanLook(s.look); s.season = s.season.id === SEASON.id ? { ...b.season, ...s.season } : { ...b.season }; s.tasks = { ...b.tasks, ...s.tasks }; s.daily = { ...b.daily, ...s.daily }; for (const k of b.cloth) if (!s.cloth.includes(k)) s.cloth.push(k);
  const num = (v: unknown, d: number) => (Number.isFinite(v) ? (v as number) : d);
  s.cars = s.cars.filter((c) => c && own(CAR_PRICE, c.id)).map((c) => ({ id: c.id, paint: c.paint ?? PAINTS[0].c, plate: c.plate ?? 'М017ОР', rim: num(c.rim, 0), spoiler: num(c.spoiler, 0), neon: c.neon ?? '', kit: num(c.kit, 0), fin: num(c.fin, 0), wrap: num(c.wrap, 0), wrapC: typeof c.wrapC === 'string' ? c.wrapC : '', tint: num(c.tint, 0), parts: Object.assign({ engine: 0, gear: 0, grip: 0, brake: 0 }, c.parts), fuel: num(c.fuel, 0.75), hp: num(c.hp, 100), km: num(c.km, 0) }));
  s.active = Math.min(Math.max(s.cars.length ? 0 : -1, Math.trunc(s.active)), s.cars.length - 1);
  if (s.work && (!own(JOB, s.work) || s.work === 'fisher')) s.work = ''; s.book = s.book.filter((r) => r && own(JOB, r.j)).map((r) => ({ j: r.j, a: num(r.a, 0), b: num(r.b, 0), n: num(r.n, 0) })).slice(-40);
  const T = { ...newThief(), ...s.thief }, t0 = newThief(); T.xp = Math.max(0, num(T.xp, 0)); T.n = Math.max(0, Math.trunc(num(T.n, 0))); T.rec = Math.min(9, Math.max(0, Math.trunc(num(T.rec, 0)))); T.ords = Math.max(0, Math.trunc(num(T.ords, 0))); T.on = T.on === true; T.bag = Array.isArray(T.bag) ? T.bag.filter((id) => !!own(LOOT_BY, id)) : []; T.tools = Array.isArray(T.tools) ? T.tools.filter((id) => !!own(TOOL, id)) : []; T.cool = obj(T.cool) ? T.cool : t0.cool; T.in = null; if (!obj(T.ord) || !own(CAR_PRICE, T.ord!.id) || !Number.isFinite(T.ord!.rub) || !Number.isFinite(T.ord!.t)) T.ord = null; s.thief = T; return s;
}
