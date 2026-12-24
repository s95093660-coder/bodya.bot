import { expect, test } from "vitest";
import { linksIn, parseTime, pickTimes, plural, rampDay, textLength, textProblem, timesFor } from "../shared/rules.ts";
import { randomId, readSignedRequest, Vault } from "../server/vault.ts";
import { createHmac, randomBytes } from "node:crypto";
import { toMs, dayOf, weekdayOf, addDays } from "../server/time.ts";

test("длина поста считается как в Threads: эмодзи по байтам", () => {
  expect(textLength("Привет")).toBe(6);
  expect(textLength("🔥")).toBe(4);
  expect(textLength("❤️")).toBe(6);
  expect(textLength("a👨‍👩‍👧b")).toBe(2 + 4 * 3 + 3 * 2);
  expect(textLength("1️⃣ шаг")).toBe(1 + 3 + 3 + 4);
});

test("слишком длинный текст и лишние ссылки не проходят", () => {
  expect(textProblem("я".repeat(500))).toBe("");
  expect(textProblem("я".repeat(503))).toContain("длиннее на 3");
  expect(textProblem("  ")).toContain("Напишите");
  expect(textProblem("", true)).toBe("");
  const six = [1, 2, 3, 4, 5, 6].map((n) => `https://a.ru/${n}`).join(" ");
  expect(linksIn(six)).toHaveLength(6);
  expect(textProblem(six)).toContain("Ссылок больше 5");
  expect(textProblem("https://a.ru https://a.ru")).toBe("");
});

test("время понимается в любой записи", () => {
  expect(["9", "9:05", "09.30", "930", "1940", "19 40"].map(parseTime)).toEqual(["09:00", "09:05", "09:30", "09:30", "19:40", "19:40"]);
  expect(["25:00", "12:60", "вечером", "", "9:5"].map(parseTime)).toEqual(["", "", "", "", ""]);
});

test("разгон: сначала один пост в день, к концу четыре", () => {
  const times = ["09:00", "12:00", "15:00", "18:00", "21:00"];
  expect(pickTimes(times, 1)).toEqual(["15:00"]);
  expect(pickTimes(times, 2)).toEqual(["09:00", "21:00"]);
  expect(pickTimes(times, 0)).toEqual([]);
  expect(pickTimes(times, 9)).toEqual(times);
  expect(rampDay("2027-01-01", "2027-01-01")).toBe(1);
  expect(rampDay("2027-01-01", "2027-01-14")).toBe(14);
  expect(rampDay("2027-01-01", "2027-01-15")).toBeNull();
  expect(rampDay(null, "2027-01-15")).toBeNull();
  expect(timesFor(times, "2027-01-01", "2027-01-02")).toHaveLength(1);
  expect(timesFor(times, "2027-01-01", "2027-01-08")).toHaveLength(3);
  expect(timesFor(times, "2027-01-01", "2027-02-01")).toEqual(times);
});

test("слова согласуются с числом", () => {
  expect([1, 2, 5, 11, 21, 104, 112].map((n) => plural(n, "пост", "поста", "постов"))).toEqual(["пост", "поста", "постов", "постов", "пост", "поста", "постов"]);
});

test("местное время переводится с учётом пояса", () => {
  expect(new Date(toMs("2027-01-13", "10:00", "Europe/Moscow")).toISOString()).toBe("2027-01-13T07:00:00.000Z");
  expect(dayOf(Date.parse("2027-01-13T22:30:00Z"), "Europe/Moscow")).toBe("2027-01-14");
  expect(weekdayOf("2027-01-13")).toBe(2);
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(toMs("2027-02-30", "10:00", "Europe/Moscow")).toBeNaN();
});

test("токены шифруются, подделка не читается", () => {
  const key = randomBytes(32), vault = new Vault(key, "пароль-один");
  const sealed = vault.seal("THAAсекрет");
  expect(sealed).not.toContain("секрет");
  expect(vault.unseal(sealed)).toBe("THAAсекрет");
  expect(vault.seal("a")).not.toBe(vault.seal("a"));
  expect(vault.unseal(sealed.slice(0, -2) + "AA")).toBeNull();
  expect(new Vault(randomBytes(32), "").unseal(sealed)).toBeNull();
  expect(vault.unseal("просто текст")).toBeNull();
  expect(new Vault(key, "").isPassword("")).toBe(false);
});

test("пропуск на сайт нельзя подделать и он живёт до смены пароля", () => {
  const key = randomBytes(32), vault = new Vault(key, "пароль-один"), pass = vault.session(1000);
  expect(vault.isSession(pass, 999)).toBe(true);
  expect(vault.isSession(pass, 1001)).toBe(false);
  expect(vault.isSession(pass.replace("1000", "9999"), 999)).toBe(false);
  expect(new Vault(key, "пароль-два").isSession(pass, 999)).toBe(false);
  for (const bad of [undefined, "", ".", "1000", "1000.", "x.y"]) expect(vault.isSession(bad, 0)).toBe(false);
  expect(randomId()).not.toBe(randomId());
});

test("запрос от Meta принимается только с верной подписью, длинный id не теряет цифр", () => {
  const body = Buffer.from('{"user_id":17841400000000123,"algorithm":"HMAC-SHA256"}').toString("base64url");
  const sign = createHmac("sha256", "секрет").update(body).digest("base64url");
  expect(readSignedRequest(`${sign}.${body}`, "секрет")).toMatchObject({ user_id: "17841400000000123" });
  expect(readSignedRequest(`${sign}.${body}`, "другой")).toBeNull();
  expect(readSignedRequest(`${sign}.${body}`, "")).toBeNull();
  expect(readSignedRequest("мусор", "секрет")).toBeNull();
});
