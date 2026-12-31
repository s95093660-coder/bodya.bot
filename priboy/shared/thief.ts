// Воровская карьера: добыча, места для ночных визитов, заказы на машины, инструменты.
// Случайности нет: что лежит в кармане или в доме, решает счётчик в сохранении, поэтому клиент и сервер видят одно и то же.
import { CAR_PRICE, rankOf } from './catalog.ts';

export type LootCat = 'tech' | 'art' | 'gem' | 'shop' | 'misc';
/** price — цена в магазине, w — вес в килограммах. */
export interface LootDef { id: string; name: string; price: number; w: number; cat: LootCat; safe?: boolean }
const l = (id: string, name: string, price: number, w: number, cat: LootCat, safe = false): LootDef => ({ id, name, price, w, cat, ...(safe ? { safe } : {}) });
export const LOOT: LootDef[] = [
  // из карманов
  l('p_phone', 'Старый телефон', 1900, 0.3, 'tech'), l('p_watch', 'Часы с кукушкой', 2600, 0.1, 'gem'), l('p_ring', 'Колечко', 4200, 0.05, 'gem'), l('p_chain', 'Цепочка', 3100, 0.1, 'gem'), l('p_buds', 'Беспроводные наушники', 2300, 0.1, 'tech'), l('p_bank', 'Зарядка с котиками', 1100, 0.3, 'tech'), l('p_fish', 'Вяленая рыба', 260, 0.4, 'misc'), l('p_ticket', 'Билет в кино', 120, 0.01, 'misc'), l('p_keys', 'Ключи неизвестно от чего', 300, 0.1, 'misc'),
  // техника
  l('tv', 'Телевизор', 21000, 8, 'tech'), l('laptop', 'Ноутбук', 18000, 2, 'tech'), l('tablet', 'Планшет', 10500, 0.6, 'tech'), l('console', 'Игровая приставка', 13500, 3, 'tech'), l('camera', 'Фотоаппарат', 15500, 1, 'tech'), l('speaker', 'Колонка', 7800, 3.5, 'tech'), l('coffee', 'Кофемашина', 12500, 6, 'tech'),
  // искусство и уют
  l('painting', 'Картина «Закат»', 17500, 3, 'art'), l('vase', 'Ваза с дельфинами', 9600, 3, 'art'), l('clock', 'Старинные часы', 14800, 4, 'art'), l('whale', 'Бронзовый кит', 19500, 7, 'art'), l('guitar', 'Гитара', 11000, 4, 'art'),
  // драгоценности и деньги
  l('jewel', 'Шкатулка с украшениями', 24000, 0.8, 'gem'), l('watch', 'Золотые часы', 20500, 0.2, 'gem'), l('coins', 'Альбом с монетами', 16500, 1.2, 'gem'), l('silver', 'Столовое серебро', 12800, 2.5, 'gem'),
  // магазинное
  l('till', 'Кассовый ящик', 15000, 0.8, 'shop'), l('perfume', 'Коробка духов', 8200, 1, 'shop'), l('shoes', 'Кроссовки в коробке', 7400, 1.5, 'shop'), l('phones', 'Телефоны с витрины', 16800, 1.4, 'shop'),
  // из сейфа
  l('cash', 'Меченые пачки купюр', 34000, 1, 'gem', true), l('gold', 'Слиток «Якорь»', 46000, 3, 'gem', true),
];
export const LOOT_BY: Record<string, LootDef> = Object.fromEntries(LOOT.map((x) => [x.id, x]));

export const THIEF_TITLES = ['Новичок', 'Щипач', 'Форточник', 'Домушник', 'Угонщик', 'Виртуоз', 'Медвежатник', 'Тень', 'Король ночи', 'Легенда Прибойска'];
export const thiefTitle = (rank: number) => THIEF_TITLES[Math.min(9, rank - 1)];

/** Виды мест: сколько вещей видно, с какого ранга, сколько секунд до возвращения хозяев. */
export interface PlaceDef { name: string; rank: number; n: number; time: number; pool: string[]; safe: boolean; about: string }
export const PLACES: PlaceDef[] = [
  { name: 'Дача', rank: 2, n: 7, time: 110, safe: false, about: 'Ночью хозяин спит, днём чутко дремлет. Главное — не шуметь.', pool: ['tv', 'laptop', 'tablet', 'speaker', 'coffee', 'painting', 'vase', 'clock', 'guitar', 'silver', 'camera', 'console'] },
  { name: 'Магазин', rank: 4, n: 8, time: 90, safe: true, about: 'Ночью тут только сигнализация. Касса и сейф ждут.', pool: ['till', 'perfume', 'shoes', 'phones', 'tablet', 'speaker', 'perfume', 'shoes', 'camera', 'console'] },
  { name: 'Коттедж', rank: 6, n: 10, time: 130, safe: true, about: 'Богатый дом у моря: сейф, картины, охранник на обходе и чуткий сон хозяина.', pool: ['tv', 'laptop', 'tablet', 'camera', 'painting', 'vase', 'clock', 'whale', 'guitar', 'jewel', 'watch', 'coins', 'silver', 'coffee', 'console'] },
];
/** С какого ранга что открывается. */
export const NEED = { pocket: 1, house: PLACES[0].rank, order: 3, shop: PLACES[1].rank, cottage: PLACES[2].rank };
/** В одно и то же место второй раз — не раньше, чем через пятнадцать минут. */
export const COOL = 15 * 60000;

export interface ToolDef { id: string; name: string; about: string; price: number; rank: number; icon: string }
export const TOOLS: ToolDef[] = [
  { id: 'picks', name: 'Отмычки «Виртуоз»', about: 'Зелёная зона в замке становится шире', price: 14000, rank: 2, icon: 'key' },
  { id: 'soles', name: 'Войлочные подошвы', about: 'В доме шумишь на треть меньше', price: 11000, rank: 2, icon: 'shoe' },
  { id: 'cover', name: 'Фальшивые номера', about: 'Угнанная машина привлекает меньше внимания', price: 24000, rank: 3, icon: 'car' },
  { id: 'radio', name: 'Рация на волне патруля', about: 'Экипажи видны на карте, а погоня быстрее теряет след', price: 38000, rank: 4, icon: 'radio' },
];
export const TOOL: Record<string, ToolDef> = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

export interface ThiefSave {
  on: boolean; xp: number; /** сколько всего дел: от этого числа зависит следующая добыча */ n: number; bag: string[]; tools: string[]; /** судимость */ rec: number;
  ord: { id: string; rub: number; t: number } | null; /** выполнено заказов на машины */ ords: number;
  in: { h: number; k: number; seed: number; t: number; got: number[] } | null; cool: Record<string, number>;
}
export const newThief = (): ThiefSave => ({ on: false, xp: 0, n: 0, bag: [], tools: [], rec: 0, ord: null, ords: 0, in: null, cool: {} });

export const mix = (a: number, b: number) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x7f4a7c15, 1597334677); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return (h ^ (h >>> 16)) >>> 0; };

/** Что окажется в кармане: деньги или вещь. */
const POCKET: [string, number][] = [['', 46], ['p_phone', 9], ['p_buds', 8], ['p_bank', 8], ['p_watch', 6], ['p_chain', 5], ['p_ring', 3], ['p_fish', 5], ['p_ticket', 5], ['p_keys', 5]];
export function pocket(n: number, seed: number, rank: number): { id: string; rub: number } {
  const h = mix(n * 7 + 1, seed); let q = h % 100; for (const [id, w] of POCKET) { if ((q -= w) < 0) return id ? { id, rub: 0 } : { id: '', rub: 180 + (mix(n, seed ^ 91) % 420) + rank * 45 }; } return { id: '', rub: 200 };
}
/** Список вещей в доме или магазине; порядок определяет, где что лежит. */
export function haul(k: number, seed: number): string[] {
  const P = PLACES[k], pool = [...P.pool], out: string[] = []; for (let i = 0; i < P.n && pool.length; i++) out.push(pool.splice(mix(seed, i * 13 + 5) % pool.length, 1)[0]);
  if (P.safe) out.push(mix(seed, 999) % 5 === 0 ? 'gold' : 'cash'); return out;
}
/** Сколько килограммов можно унести: карманы, сумка или рюкзак — смотря что надето. */
export const capacity = (acc: string) => (acc.startsWith('backpack') ? 20 : acc === 'bag' ? 13 : 7);
export const weight = (bag: string[]) => bag.reduce((q, id) => q + (LOOT_BY[id]?.w ?? 0), 0);

const CATS: LootCat[] = ['tech', 'art', 'gem', 'shop'];
/** Что сегодня в цене у скупщика. */
export const hot = (day: number) => CATS[mix(day, 77) % 4];
/** Сколько скупщик даёт за вещь: с рангом доверие растёт. */
export const fencePrice = (id: string, rank: number, day: number) => { const x = LOOT_BY[id]; return x ? Math.round(x.price * (0.15 + 0.01 * (rank - 1)) * (x.cat === hot(day) ? 1.4 : 1)) : 0; };

/** Заказы на машины: чем выше ранг, тем дороже. */
const TIERS: [number, string[]][] = [[3, ['nerpa', 'volna', 'nord', 'iskra', 'pelikan']], [5, ['krab', 'val', 'utes', 'bars', 'laguna']], [7, ['baklan', 'burevestnik', 'shtorm']], [9, ['katran', 'kosatka']]];
export const orderPay = (id: string, rank: number) => Math.round(((1200 + Math.sqrt(CAR_PRICE[id].price) * 6) * (1 + 0.05 * (rank - 1))) / 50) * 50;
export function orders(ords: number, seed: number, rank: number): { id: string; rub: number }[] {
  const pool = TIERS.filter(([r]) => rank >= r).flatMap(([, ids]) => ids), out: { id: string; rub: number }[] = []; if (rank < 3) return out;
  for (let i = 0; i < 3; i++) { const id = pool.splice(mix(ords * 3 + i, seed ^ 0x51) % pool.length, 1)[0]; out.push({ id, rub: orderPay(id, rank) }); } return out;
}
/** Любую чужую машину можно сдать на разбор: дешевле, чем по заказу. */
export const SCRAP_GAP = 60;
export const scrapPay = (id: string, rank: number, hp: number) => Math.round((orderPay(id, rank) * 0.35 * (0.5 + 0.5 * Math.max(0, Math.min(100, hp)) / 100)) / 10) * 10;
/** Штраф при задержании и цена чистой биографии. */
export const bustFine = (stars: number) => Math.round(900 * Math.pow(Math.max(1, Math.min(5, stars)), 1.55));
export const lawyerCost = (rec: number) => 12000 * rec;
export const thiefRank = (t: ThiefSave) => rankOf(t.xp);
