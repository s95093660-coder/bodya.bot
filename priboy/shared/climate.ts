// Время и погода города. Считаются от общих часов, поэтому у всех на сервере одни и те же, а у разных серверов — разные.
export type Sky = 'clear' | 'clouds' | 'rain' | 'fog';
/** Игровые сутки — 26 минут, погода держится пять. */
export const DAY_MS = 1560000, SKY_MS = 300000;
/** Нрав города по номеру значка: Бриз, Маяк, Шторм, Коралл. До какого числа из ста ясно, облачно, дождь; остальное — туман. */
const MOOD = [[56, 84, 95], [42, 70, 80], [24, 56, 94], [76, 95, 100]];
/** Значок личного сервера: часы и погода там как в «Бризе», пока хозяин не настроит своё. */
export const OWN_TONE = 99;
const kind = (tone: number) => (tone >= OWN_TONE ? 0 : tone % 4);
/** Утро в «Бризе» — день в «Маяке», вечер в «Шторме» и ночь в «Коралле»: всегда есть город, где сейчас то, что нужно. */
export const hourAt = (now: number, tone = 0) => ((now / DAY_MS) * 24 + kind(tone) * 6) % 24;
export function skyAt(now: number, tone = 0): Sky {
  const n = Math.floor(now / SKY_MS); let h = Math.imul(n ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(tone + 1, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  const r = (h >>> 0) % 100, M = MOOD[kind(tone)]; return r < M[0] ? 'clear' : r < M[1] ? 'clouds' : r < M[2] ? 'rain' : 'fog';
}
export const SKY_NAME: Record<Sky, string> = { clear: 'ясно', clouds: 'облачно', rain: 'дождь', fog: 'туман' };
export const partOfDay = (h: number) => (h < 5 || h >= 22 ? 'ночь' : h < 10 ? 'утро' : h < 18 ? 'день' : 'вечер');
