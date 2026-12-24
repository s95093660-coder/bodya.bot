import { describe, expect, test } from "vitest";
import { attach } from "../server/oauth.ts";
import { Publisher } from "../server/publisher.ts";
import { DAY, HOUR, makeSite, MIN } from "./helpers.ts";

test("пост выходит в своё время вместе с первым комментарием", async () => {
  const s = makeSite(), { row, user } = s.account();
  const id = s.plan(row.id, { at: s.clock.t + 10 * MIN, text: "Первый пост", comment: "Ссылка\nhttps://a.ru", tag: "кофе" });
  await s.run(2);
  expect(s.own()).toHaveLength(0);
  s.clock.tick(10 * MIN);
  await s.run(2);
  const [post] = s.own();
  expect(post).toMatchObject({ text: "Первый пост", user: user.id, tag: "кофе", ai: false });
  expect(s.post(id)).toMatchObject({ status: "published", mediaId: post!.id, commentState: "done", error: "" });
  expect(s.post(id).permalink).toContain("threads.com/@bodya");
  expect([...s.fake.posts.values()].filter((p) => p.replyTo === post!.id).map((p) => p.text)).toEqual(["Ссылка\nhttps://a.ru"]);
  await s.run(5);
  expect(s.fake.posts.size).toBe(2);
});

test("картинка: ждём, пока Threads её обработает", async () => {
  const s = makeSite(), { row } = s.account();
  s.fake.slow = 2;
  s.plan(row.id, { image: "abc.jpg", alt: "Чашка" });
  await s.run(1);
  expect(s.own()).toHaveLength(0);
  await s.run(8);
  expect(s.own()[0]).toMatchObject({ image: "https://potok.example/media/abc.jpg" });
});

test("картинка на сайте, которого не видно из интернета, не уходит и причина понятна", async () => {
  const s = makeSite({ PUBLIC_URL: "http://localhost:8080" }), { row } = s.account();
  const id = s.plan(row.id, { image: "abc.jpg" });
  await s.run(1);
  expect(s.post(id)).toMatchObject({ status: "failed" });
  expect(s.post(id).error).toContain("не виден из интернета");
});

test("ответ Threads потерялся: второй раз пост не выходит", async () => {
  const s = makeSite(), { row } = s.account();
  s.fake.fail(/threads_publish/, "network", 1, true);
  const id = s.plan(row.id);
  await s.run(1);
  expect(s.post(id)).toMatchObject({ status: "publishing", attempts: 1 });
  await s.run(8);
  expect(s.post(id).status).toBe("published");
  expect(s.own()).toHaveLength(1);
});

test("сайт перезапустили посреди публикации: пост один", async () => {
  const s = makeSite(), { row } = s.account();
  const id = s.plan(row.id);
  s.fake.fail(/threads_publish/, "network", 1, true);
  await s.run(1);
  s.clock.tick(20 * MIN);
  await new Publisher(s.ctx).tick();
  expect(s.post(id).status).toBe("published");
  expect(s.own()).toHaveLength(1);
});

describe("ошибки Threads", () => {
  test("временный сбой: повторяем с растущей паузой", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id);
    s.fake.fail(/POST .*\/threads$/, { code: 2, is_transient: true }, 3);
    await s.run(1, 30_000);
    expect(s.post(id)).toMatchObject({ status: "publishing", attempts: 1, error: "Threads сейчас не отвечает" });
    await s.run(1);
    expect(s.post(id).attempts).toBe(1);
    await s.run(20, MIN);
    expect(s.post(id)).toMatchObject({ status: "published", error: "" });
  });

  test("если не помогли шесть попыток, пост останавливается с объяснением", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id);
    s.fake.fail(/POST .*\/threads$/, "network", 99);
    await s.run(60, MIN);
    expect(s.post(id).status).toBe("failed");
    expect(s.post(id).error).toContain("6-й попытки");
    expect(s.fake.calls.filter((c) => c.endsWith("/threads"))).toHaveLength(6);
  });

  test("Threads не принял пост: больше не пробуем", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id);
    s.fake.fail(/POST .*\/threads$/, { code: 100, message: "THREADS_API__LINK_LIMIT_EXCEEDED" });
    await s.run(3);
    expect(s.post(id)).toMatchObject({ status: "failed", error: "В посте больше 5 ссылок, Threads такой не принимает" });
    expect(s.own()).toHaveLength(0);
  });

  test("Threads не смог обработать картинку", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id, { image: "abc.jpg" });
    s.fake.boxError = "INVALID_ASPEC_RATIO";
    await s.run(3);
    expect(s.post(id)).toMatchObject({ status: "failed", error: "Картинка слишком вытянутая" });
  });

  test("доступ отозван: аккаунт просит переподключения, пост ждёт и выходит после него", async () => {
    const s = makeSite(), { row, user } = s.account(), id = s.plan(row.id);
    for (const t of s.fake.tokens.values()) t.dead = true;
    await s.run(2);
    expect(s.ctx.store.account(row.id)).toMatchObject({ status: "reauth" });
    expect(s.post(id).status).toBe("scheduled");
    attach(s.ctx, { id: user.id, username: "bodya", name: "", bio: "", picture: "" }, s.fake.tokenFor(user), 5_000_000, null);
    await s.run(1);
    expect(s.post(id).status).toBe("published");
    expect(s.ctx.store.all("SELECT id FROM accounts")).toHaveLength(1);
  });

  test("доступ отозван после отправки: после переподключения пост не дублируется", async () => {
    const s = makeSite(), { row, user } = s.account(), id = s.plan(row.id);
    s.fake.fail(/threads_publish/, "network", 1, true);
    await s.run(1);
    for (const t of s.fake.tokens.values()) t.dead = true;
    s.clock.tick(2 * MIN);
    await s.run(1);
    expect(s.ctx.store.account(row.id)!.status).toBe("reauth");
    attach(s.ctx, { id: user.id, username: "bodya", name: "", bio: "", picture: "" }, s.fake.tokenFor(user), 5_000_000, null);
    s.clock.tick(5 * HOUR);
    await s.run(1);
    expect(s.post(id).status).toBe("published");
    expect(s.own()).toHaveLength(1);
  });

  test("Threads ограничил аккаунт: останавливаем только его", async () => {
    const s = makeSite(), one = s.account("first"), two = s.account("second");
    s.plan(one.row.id); s.plan(two.row.id);
    s.fake.fail(new RegExp(`${one.user.id}/threads$`), { code: 368, message: "temporarily blocked" });
    await s.run(3);
    expect(s.ctx.store.account(one.row.id)).toMatchObject({ status: "blocked" });
    expect(s.ctx.store.account(one.row.id)!.reason).toContain("temporarily blocked");
    expect(s.own().map((p) => p.by)).toEqual(["second"]);
  });
});

describe("когда посты не выходят", () => {
  test("автопилот выключен или аккаунт на паузе", async () => {
    const s = makeSite(), one = s.account("one"), two = s.account("two", { paused: 1 });
    s.ctx.settings.set({ pilot: false });
    const a = s.plan(one.row.id), b = s.plan(two.row.id);
    await s.run(2);
    s.ctx.settings.set({ pilot: true });
    await s.run(1);
    expect([s.post(a).status, s.post(b).status]).toEqual(["published", "scheduled"]);
    s.clock.tick(4 * HOUR);
    await s.run(1);
    expect(s.post(b)).toMatchObject({ status: "skipped", error: "Аккаунт был на паузе" });
  });

  test("сайт долго не работал: старые посты не выходят невпопад", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id);
    s.clock.tick(4 * HOUR);
    await s.run(2);
    expect(s.post(id)).toMatchObject({ status: "failed", error: "Сайт не работал, когда пришло время поста" });
    expect(s.own()).toHaveLength(0);
  });

  test("после короткого простоя посты выходят по одному, а не пачкой", async () => {
    const s = makeSite(), { row } = s.account();
    for (let i = 0; i < 3; i++) s.plan(row.id, { at: s.clock.t - (30 - i) * MIN, text: `Пост ${i}` });
    await s.run(4);
    expect(s.own()).toHaveLength(1);
    s.clock.tick(10 * MIN);
    await s.run(4);
    expect(s.own().map((p) => p.text)).toEqual(["Пост 0", "Пост 1"]);
  });

  test("неодобренный пост не выходит и потом отмечается пропущенным", async () => {
    const s = makeSite(), { row } = s.account(), id = s.plan(row.id, { status: "review" });
    await s.run(3);
    expect(s.post(id).status).toBe("review");
    s.clock.tick(4 * HOUR);
    await s.run(1);
    expect(s.post(id)).toMatchObject({ status: "skipped", error: "Вы не успели его одобрить" });
  });
});

test("пятьдесят аккаунтов в одну минуту: каждый пост выходит один раз", async () => {
  const s = makeSite();
  for (let i = 0; i < 50; i++) s.plan(s.account(`acc${i}`).row.id, { text: `Пост ${i}` });
  await s.run(2);
  expect(s.own()).toHaveLength(50);
  expect(new Set(s.own().map((p) => p.user)).size).toBe(50);
  s.clock.tick(DAY);
  await s.run(2);
  expect(s.own()).toHaveLength(50);
});

test("метка «сделано с ИИ» ставится только постам Claude и только если включена", async () => {
  const s = makeSite(), { row } = s.account(), { row: other } = s.account("other");
  s.ctx.settings.set({ aiLabel: true });
  s.plan(row.id, { source: "ai", text: "от Claude" }); s.plan(other.id, { source: "me", text: "от меня" });
  await s.run(2);
  expect(Object.fromEntries(s.own().map((p) => [p.text, p.ai]))).toEqual({ "от Claude": true, "от меня": false });
});
