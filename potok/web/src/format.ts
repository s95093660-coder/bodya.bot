/** Даты и числа для человека. */
import { daysBetween } from "../../shared/rules.ts";

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const WEEKDAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

const utc = (day: string) => new Date(day + "T00:00:00Z");
export const weekday = (day: string) => (utc(day).getUTCDay() + 6) % 7;
export const dayNumber = (day: string) => utc(day).getUTCDate();
export const shiftDay = (day: string, n: number) => new Date(utc(day).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const monday = (day: string) => shiftDay(day, -weekday(day));
export const longDay = (day: string) => `${dayNumber(day)} ${MONTHS[utc(day).getUTCMonth()]}`;
/** «21–27 декабря», «28 декабря – 3 января». */
export const span = (from: string, to: string) => (from.slice(0, 7) === to.slice(0, 7) ? `${dayNumber(from)}–${longDay(to)}` : `${longDay(from)} – ${longDay(to)}`);

export function dayWord(day: string, today: string): string {
  const n = daysBetween(today, day);
  return n === 0 ? "Сегодня" : n === 1 ? "Завтра" : n === -1 ? "Вчера" : longDay(day);
}

export const num = (n: number) => Math.round(n).toLocaleString("ru-RU");
/** 940, 9 400, «94,1 тыс.», «1,2 млн». */
export function short(n: number): string {
  const a = Math.abs(n);
  if (a < 10_000) return num(n);
  const [v, word] = a < 999_500 ? [n / 1000, "тыс."] : [n / 1_000_000, "млн"];
  return `${v.toLocaleString("ru-RU", { maximumFractionDigits: Math.abs(v) < 100 ? 1 : 0 })} ${word}`;
}
export const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + num(Math.abs(n));
export const money = (n: number) => `${n.toLocaleString("ru-RU", { minimumFractionDigits: n > 0 && n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 })} $`;

export function ago(at: number, now: number): string {
  const min = Math.max(0, Math.round((now - at) / 60_000));
  if (min < 1) return "сейчас";
  if (min < 60) return `${min} мин`;
  return min < 1440 ? `${Math.round(min / 60)} ч` : `${Math.round(min / 1440)} дн.`;
}
