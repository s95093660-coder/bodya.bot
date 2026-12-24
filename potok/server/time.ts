import { DateTime, IANAZone } from "luxon";

const at = (ms: number, tz: string) => DateTime.fromMillis(ms, { zone: tz });

export const dayOf = (ms: number, tz: string) => at(ms, tz).toFormat("yyyy-MM-dd");
export const timeOf = (ms: number, tz: string) => at(ms, tz).toFormat("HH:mm");
export const hourOf = (ms: number, tz: string) => at(ms, tz).hour;
/** 0 — понедельник, 6 — воскресенье. */
export const weekdayOf = (day: string) => DateTime.fromISO(day, { zone: "utc" }).weekday - 1;
export const addDays = (day: string, n: number) => DateTime.fromISO(day, { zone: "utc" }).plus({ days: n }).toFormat("yyyy-MM-dd");
export const isZone = (tz: string) => IANAZone.isValidZone(tz);

/** Местные день и время в миллисекунды. NaN, если такой даты нет. */
export function toMs(day: string, time: string, tz: string): number {
  const d = DateTime.fromISO(`${day}T${time}`, { zone: tz });
  return d.isValid ? d.toMillis() : Number.NaN;
}

export const humanDay = (day: string) => DateTime.fromISO(day, { zone: "utc" }).setLocale("ru").toFormat("cccc, d MMMM");
