import { describe, expect, test } from "vitest";
import type { PostRow } from "../server/store.ts";
import { WriterError } from "../server/writer.ts";
import { DAY, HOUR, makeSite, MIN } from "./helpers.ts";

const TIMES = JSON.stringify(["09:30", "13:00", "17:30", "20:30"]);
const setup = (patch = {}) => {
  const s = makeSite(), { row } = s.account("bodya", { topic: "кофе", autopilot: 1, mode: "auto", times: TIMES, ...patch });
  const posts = () => s.ctx.store.all<PostRow>("SELECT * FROM posts WHERE accountId = ? AND hidden = 0 ORDER BY at", row.id);
  return { s, id: row.id, posts, slots: () => posts().map((p) => p.slot) };
};

test("пишет на три дня вперёд и не занимает место дважды", async () => {
  const { s, slots, posts } = setup();
  await s.loops.autopilot.tick();
  // сейчас среда, 10:00: утреннее место уже прошло
  expect(slots()).toEqual([
    "2027-01-13 13:00", "2027-01-13 17:30", "2027-01-13 20:30",
    "2027-01-14 09:30", "2027-01-14 13:00", "2027-01-14 17:30", "2027-01-14 20:30",
    "2027-01-15 09:30", "2027-01-15 13:00", "2027-01-15 17:30", "2027-01-15 20:30",
  ]);
  expect(posts().every((p) => p.status === "scheduled" && p.source === "ai")).toBe(true);
  await s.loops.autopilot.tick();
  await Promise.all([s.loops.autopilot.fill(1), s.loops.autopilot.fill(1)]);
  expect(slots()).toHaveLength(11);
  expect(s.writer.calls).toHaveLength(1);
  // завтра дописывает только новый день и видит прошлые тексты
  s.clock.tick(2 * DAY);
  await s.loops.autopilot.tick();
  expect(slots()).toHaveLength(11 + 8);
  expect(s.writer.calls[1]!.recent).toContain("Пост номер 1");
});

test("режим «показывать мне»: посты ждут одобрения и после него выходят", async () => {
  const { s, posts } = setup({ mode: "review" });
  await s.login();
  await s.loops.autopilot.tick();
  expect(new Set(posts().map((p) => p.status))).toEqual(new Set(["review"]));
  const first = posts()[0]!;
  await s.call("POST", `/posts/${first.id}/approve`);
  await expect(s.call("POST", `/posts/${first.id}/approve`)).rejects.toThrow("уже одобрен");
  s.clock.tick(3 * HOUR + MIN);
  await s.run(2);
  expect(s.own().map((p) => p.text)).toEqual([first.text]);
});

describe("ссылка", () => {
  const link = "https://t.me/primer";
  const withLink = (list: PostRow[]) => list.filter((p) => p.comment || p.text.includes(link)).map((p) => p.slot);

  test("раз в день в первом комментарии", async () => {
    const { s, posts } = setup({ link });
    await s.loops.autopilot.tick();
    expect(withLink(posts())).toEqual(["2027-01-13 20:30", "2027-01-14 20:30", "2027-01-15 20:30"]);
    expect(posts().find((p) => p.comment)!.comment).toBe(`Загляните\n${link}`);
  });
  test("раз в четыре поста", async () => {
    const { s, posts } = setup({ link, linkMode: "comment-4" });
    await s.loops.autopilot.tick();
    expect(withLink(posts())).toEqual(["2027-01-13 13:00", "2027-01-14 13:00", "2027-01-15 13:00"]);
  });
  test("в самом посте", async () => {
    const { s, posts } = setup({ link, linkMode: "post-daily" });
    await s.loops.autopilot.tick();
    expect(posts().filter((p) => p.text.endsWith(link))).toHaveLength(3);
    expect(posts().every((p) => !p.comment)).toBe(true);
  });
  test("никогда", async () => {
    const { s, posts } = setup({ link, linkMode: "never" });
    await s.loops.autopilot.tick();
    expect(withLink(posts())).toEqual([]);
  });
});

describe("разгон", () => {
  test("в первые дни один пост в день и ни одной ссылки", async () => {
    const { s, posts, slots } = setup({ rampStart: "2027-01-13", link: "https://t.me/primer" });
    await s.loops.autopilot.tick();
    expect(slots()).toEqual(["2027-01-13 17:30", "2027-01-14 17:30", "2027-01-15 17:30"]);
    expect(posts().every((p) => !p.comment)).toBe(true);
  });
  test("с восьмого дня появляются ссылки и третий пост", async () => {
    const { s, posts } = setup({ rampStart: "2027-01-06", link: "https://t.me/primer" });
    await s.loops.autopilot.tick();
    const next = posts().filter((p) => p.slot!.startsWith("2027-01-14"));
    expect(next).toHaveLength(3);
    expect(next.filter((p) => p.comment)).toHaveLength(1);
  });
  test("свой пост хозяина входит в дневную норму", async () => {
    const { s, id, slots } = setup({ rampStart: "2027-01-13" });
    s.plan(id, { at: s.clock.t + 5 * HOUR });
    await s.loops.autopilot.tick();
    expect(slots().filter(Boolean)).toEqual(["2027-01-14 17:30", "2027-01-15 17:30"]);
  });
});

test("правки человека не теряются, когда меняется расписание", async () => {
  const { s, id, posts } = setup();
  await s.login();
  await s.loops.autopilot.tick();
  const [mine, gone] = posts();
  await s.call("PATCH", `/posts/${mine!.id}`, { text: "Мой вариант" });
  await s.call("DELETE", `/posts/${gone!.id}`);
  await s.loops.autopilot.tick();
  expect(posts().some((p) => p.slot === gone!.slot)).toBe(false);
  await s.call("PATCH", `/accounts/${id}`, { times: ["21:00", "10:00", "10:00"] });
  await new Promise((r) => setTimeout(r, 20));
  expect(posts().map((p) => p.slot)).toEqual([mine!.slot, "2027-01-13 21:00", "2027-01-14 10:00", "2027-01-14 21:00", "2027-01-15 10:00", "2027-01-15 21:00"]);
  expect(posts()[0]!.text).toBe("Мой вариант");
});

test("не пишет тем, у кого нет темы, автопилот выключен или стоит пауза", async () => {
  const s = makeSite();
  s.account("a", { autopilot: 1 }); s.account("b", { topic: "кофе" }); s.account("c", { topic: "кофе", autopilot: 1, paused: 1 });
  await s.loops.autopilot.tick();
  expect(s.writer.calls).toHaveLength(0);
  await s.login();
  await expect(s.call("PATCH", "/accounts/1", { autopilot: true, topic: "" })).rejects.toThrow("о чём аккаунт");
  await expect(s.call("POST", "/autopilot/fill")).rejects.toThrow("не включён");
});

test("негодные тексты не попадают в план", async () => {
  const { s, posts } = setup();
  s.writer.change = (p) => ({ ...p, text: p.n === 1 ? "Заходите https://spam.ru" : p.n === 2 ? "я".repeat(600) : p.n === 3 ? "Одно и то же" : p.n === 4 ? "одно и то же!" : p.text });
  await s.loops.autopilot.tick();
  expect(posts().map((p) => p.text).slice(0, 2)).toEqual(["Одно и то же", "Пост номер 5"]);
  expect(posts()).toHaveLength(8);
});

test("если Claude недоступен, автопилот ждёт и показывает причину", async () => {
  const { s, posts } = setup();
  s.writer.problem = new WriterError("temporary", "Claude сейчас не отвечает");
  await s.loops.autopilot.tick();
  await s.loops.autopilot.tick();
  expect(s.writer.calls).toHaveLength(1);
  await s.login();
  expect((await s.call("GET", "/state")).writeError).toBe("Claude сейчас не отвечает");
  s.writer.problem = null;
  s.clock.tick(11 * MIN);
  await s.loops.autopilot.tick();
  expect(posts()).toHaveLength(11);
  expect((await s.call("GET", "/state")).writeError).toBe("");
});

test("пустой ответ Claude виден хозяину, через полчаса сайт пробует снова", async () => {
  const { s, posts } = setup();
  s.writer.change = (p) => ({ ...p, text: "" });
  await s.loops.autopilot.tick();
  await s.loops.autopilot.tick();
  expect(s.writer.calls).toHaveLength(1);
  await s.login();
  expect((await s.call("GET", "/state")).writeError).toContain("не прислал подходящих постов");
  s.writer.change = (p) => p;
  s.clock.tick(31 * MIN);
  await s.loops.autopilot.tick();
  expect(posts().length).toBeGreaterThan(0);
  expect((await s.call("GET", "/state")).writeError).toBe("");
});
