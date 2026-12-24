/** Правила Threads и разгона. Общие для сервера и страницы. */

/** Больше Threads в один пост не примет. */
export const TEXT_LIMIT = 500;
export const LINKS_LIMIT = 5;
export const TAG_LIMIT = 50;
export const IMAGE_LIMIT = 8 * 1024 * 1024;
/** Столько аккаунтов приложение Meta пускает без проверки. */
export const TESTERS_LIMIT = 50;

/** Сколько постов в день писать в каждый из 14 дней разгона. */
export const RAMP_PLAN = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4];
export const RAMP_DAYS = RAMP_PLAN.length;
/** До этого дня автопилот не ставит ссылок. */
export const RAMP_LINK_DAY = 8;

export const RAMP_TODO = [
  { id: "reply", title: "Ответьте пятерым под их постами", text: "По теме и своими словами. Так вас замечают первые читатели" },
  { id: "own", title: "Поговорите у себя в комментариях", text: "Черновики ответов ждут в разделе «Ответы»" },
  { id: "follow", title: "Подпишитесь на тех, кого правда читаете", text: "Трёх или четырёх аккаунтов по теме на сегодня хватит" },
  { id: "feed", title: "Полистайте ленту", text: "Если пост зацепил, поставьте лайк. Набирать количество не нужно" },
] as const;

export const TONES = ["Просто", "С юмором", "Дерзко", "Тепло", "Экспертно", "Коротко"];

export const LINK_MODES = {
  "comment-daily": "В комментарий, раз в день",
  "comment-4": "В комментарий, раз в 4 поста",
  "post-daily": "В сам пост, раз в день",
  never: "Никогда",
} as const;
export type LinkMode = keyof typeof LINK_MODES;

export const MODELS = {
  "claude-opus-5-6": "Opus 5.6, пишет лучше всех",
  "claude-sonnet-5-6": "Sonnet 5.6, вдвое дешевле",
  "claude-haiku-5-5": "Haiku 5.5, самый дешёвый",
} as const;
export type ModelId = keyof typeof MODELS;

const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|[\u200d\ufe0f\u20e3]/u;

/** Длина поста так, как её считает Threads: эмодзи по байтам UTF-8, остальное по знакам. */
export function textLength(text: string): number {
  let n = 0;
  for (const ch of text) {
    if (!EMOJI.test(ch)) { n += 1; continue; }
    const code = ch.codePointAt(0)!;
    n += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return n;
}

export function linksIn(text: string): string[] {
  return [...new Set(text.match(/(?:https?:\/\/|www\.)[^\s<>"«»]+/gi) ?? [])];
}

/** Что не так с текстом. Пустая строка, если всё хорошо. */
export function textProblem(text: string, hasImage = false): string {
  if (!text.trim() && !hasImage) return "Напишите текст или добавьте картинку";
  const n = textLength(text);
  if (n > TEXT_LIMIT) return `Текст длиннее на ${n - TEXT_LIMIT}: Threads принимает до ${TEXT_LIMIT} знаков`;
  if (linksIn(text).length > LINKS_LIMIT) return `Ссылок больше ${LINKS_LIMIT}, Threads такой пост не примет`;
  return "";
}

const dayNumber = (day: string) => Math.round(Date.parse(day + "T00:00:00Z") / 86_400_000);
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

/** Какой сегодня день разгона: 1–14, иначе null. */
export function rampDay(start: string | null | undefined, day: string): number | null {
  if (!start) return null;
  const n = daysBetween(start, day) + 1;
  return n >= 1 && n <= RAMP_DAYS ? n : null;
}

/** Выбирает из расписания n времён так, чтобы они стояли как можно дальше друг от друга. */
export function pickTimes(times: string[], n: number): string[] {
  const all = [...new Set(times)].sort();
  if (n >= all.length) return all;
  if (n <= 0) return [];
  if (n === 1) return [all[Math.floor(all.length / 2)]!];
  return Array.from({ length: n }, (_, i) => all[Math.round((i * (all.length - 1)) / (n - 1))]!);
}

/** Во сколько автопилот пишет в этот день: полное расписание или его часть, пока идёт разгон. */
export function timesFor(times: string[], rampStart: string | null | undefined, day: string): string[] {
  const ramp = rampDay(rampStart, day);
  return ramp ? pickTimes(times, RAMP_PLAN[ramp - 1]!) : [...new Set(times)].sort();
}

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** «9:5», «9.30», «930» → «09:30». Пустая строка, если это не время. */
export function parseTime(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2})(?:[:.\s-]?(\d{2}))?$/);
  if (!m) return "";
  const t = `${m[1]!.padStart(2, "0")}:${m[2] ?? "00"}`;
  return TIME_RE.test(t) ? t : "";
}

/** «1 пост», «2 поста», «5 постов». */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
}
export const count = (n: number, one: string, few: string, many: string) => `${n} ${plural(n, one, few, many)}`;
