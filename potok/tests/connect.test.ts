import { createHmac } from "node:crypto";
import { describe, expect, test } from "vitest";
import { loadConfig } from "../server/config.ts";
import { APP_SECRET } from "../server/demo/fake-threads.ts";
import { DAY, makeSite, MIN, PASSWORD } from "./helpers.ts";

describe("вход на сайт", () => {
  test("без пароля на хостинге сайт закрыт для всех", async () => {
    for (const APP_PASSWORD of ["", "короче"]) {
      const s = makeSite({ APP_PASSWORD });
      for (const path of ["/", "/api/state", "/connect/x"]) {
        const res = await s.request(path);
        expect(res.status).toBe(503);
        expect(await res.text()).toContain("APP_PASSWORD");
      }
      expect((await s.login(APP_PASSWORD)).status).toBe(503);
      expect((await s.request("/healthz")).status).toBe(200);
    }
  });

  test("учебный режим открыт по общему паролю, свой пароль на странице входа не показываем", async () => {
    const open = makeSite({ DEMO: "1", APP_PASSWORD: "" });
    expect(await (await open.request("/api/session")).json()).toEqual({ in: false, demo: true, open: true });
    expect((await open.login("demo-potok")).status).toBe(200);
    const own = makeSite({ DEMO: "1" });
    expect(await (await own.request("/api/session")).json()).toMatchObject({ demo: true, open: false });
    expect((await own.login("demo-potok")).status).toBe(401);
  });

  test("Railway без диска: сайт предупреждает, что данные сотрутся", () => {
    expect(loadConfig({ RAILWAY_ENVIRONMENT_ID: "x" }).noDisk).toBe(true);
    expect(loadConfig({ RAILWAY_ENVIRONMENT_ID: "x", RAILWAY_VOLUME_MOUNT_PATH: "/data" })).toMatchObject({ noDisk: false, dataDir: "/data" });
    expect(loadConfig({}).noDisk).toBe(false);
  });

  test("без входа данных не видно, с входом видно", async () => {
    const s = makeSite();
    for (const path of ["/api/state", "/api/setup", "/api/posts?from=2027-01-01&to=2027-01-02", "/api/replies", "/api/events"]) expect((await s.request(path)).status).toBe(401);
    expect((await s.request("/api/connect-link", { method: "POST", json: {} })).status).toBe(401);
    expect((await s.login("не тот пароль")).status).toBe(401);
    const res = await s.login();
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly.*SameSite=Lax/i);
    expect(res.headers.get("set-cookie")).not.toContain(PASSWORD);
    expect((await s.call("GET", "/state")).accounts).toEqual([]);
    s.clock.tick(31 * DAY);
    expect((await s.request("/api/state")).status).toBe(401);
  });

  test("подбор пароля упирается в предел", async () => {
    const s = makeSite();
    for (let i = 0; i < 10; i++) expect((await s.login("мимо" + i)).status).toBe(401);
    expect((await s.login()).status).toBe(429);
    s.clock.tick(16 * MIN);
    expect((await s.login()).status).toBe(200);
  });
  test("чужие попытки подобрать пароль не закрывают вход хозяину", async () => {
    // на Render и Railway все приходят через один и тот же сервер, настоящий адрес лежит в отдельном заголовке
    for (const [env, header] of [[{ RENDER: "true" }, "cf-connecting-ip"], [{ RAILWAY_ENVIRONMENT_ID: "x" }, "x-real-ip"]] as const) {
      const s = makeSite(env), enter = async (who: string, password: string) =>
        (await s.request("/api/login", { method: "POST", json: { password }, headers: { [header]: who, "x-forwarded-for": `${who}, 10.0.0.1` } })).status;
      for (let i = 0; i < 10; i++) expect(await enter("203.0.113.9", "подбор-пароля")).toBe(401);
      expect(await enter("203.0.113.9", PASSWORD)).toBe(429);
      expect(await enter("198.51.100.7", PASSWORD)).toBe(200);
    }
  });

  test("чужая страница не может действовать от имени хозяина", async () => {
    const s = makeSite();
    await s.login();
    expect((await s.request("/api/settings", { method: "PATCH", json: { pilot: false }, headers: { "x-potok": "" } })).status).toBe(400);
    expect(s.ctx.settings.pilot).toBe(true);
  });

  test("страницы закрыты от встраивания, секреты наружу не выходят", async () => {
    const s = makeSite();
    await s.login();
    s.account("bodya");
    const res = await s.request("/api/state");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    const all = await res.text() + JSON.stringify(await s.call("GET", "/setup"));
    expect(all).not.toMatch(/THAA|v1\./);
    expect(all).not.toContain(APP_SECRET);
  });
});

describe("подключение аккаунта", () => {
  const open = async (s: ReturnType<typeof makeSite>, path: string) => {
    const res = await s.request(path), to = new URL(res.headers.get("location") ?? "http://нет");
    return { res, to, state: to.searchParams.get("state") ?? "" };
  };
  const back = (s: ReturnType<typeof makeSite>, query: Record<string, string>) => s.request(`/auth/threads/callback?${new URLSearchParams(query)}`);

  test("кнопка на сайте: разрешил и вернулся в карточку", async () => {
    const s = makeSite(), user = s.fake.addUser("bodya", { name: "Бодя", bio: "О себе" });
    await s.login();
    const { to, state } = await open(s, "/auth/threads/start");
    expect(to.origin + to.pathname).toBe("https://threads.com/oauth/authorize");
    expect(Object.fromEntries(to.searchParams)).toMatchObject({ redirect_uri: "https://potok.example/auth/threads/callback", response_type: "code", client_id: "1000000000000001" });
    expect(to.searchParams.get("scope")).toContain("threads_content_publish");
    const res = await back(s, { code: s.fake.codeFor(user, "https://potok.example/auth/threads/callback") + "#_", state });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(/^\/accounts\/\d+\?connected=1$/);
    const [a] = (await s.call("GET", "/state")).accounts;
    expect(a).toMatchObject({ username: "bodya", name: "Бодя", status: "active", autopilot: false });
    const row = s.ctx.store.account(a.id)!;
    expect(row.threadsId).toBe(user.id);
    expect(row.token).toMatch(/^v1\./);
    expect(row.tokenExpires! - s.clock.t).toBeGreaterThan(59 * DAY);
    // второй раз тем же входом воспользоваться нельзя
    expect((await back(s, { code: "x", state })).status).toBe(400);
  });

  test("ссылка для другого браузера: работает без входа, доступа к сайту не даёт, живёт 15 минут", async () => {
    const s = makeSite(), user = s.fake.addUser("second");
    await s.login();
    const { url } = await s.call("POST", "/connect-link", {});
    expect(url).toMatch(/^https:\/\/potok\.example\/connect\/.{30,}/);
    const guest = makeGuest(s);
    const first = await guest(new URL(url).pathname);
    const state = new URL(first.headers.get("location")!).searchParams.get("state")!;
    const done = await guest(`/auth/threads/callback?${new URLSearchParams({ code: s.fake.codeFor(user, s.ctx.settings.redirect), state })}`);
    expect(done.status).toBe(200);
    expect(await done.text()).toContain("@second подключён");
    expect(done.headers.get("set-cookie")).toBeNull();
    expect((await guest("/api/state")).status).toBe(401);
    s.clock.tick(16 * MIN);
    expect((await guest(new URL(url).pathname)).status).toBe(410);
    expect((await guest("/connect/выдумка")).status).toBe(410);
  });

  test("повторное подключение обновляет аккаунт, а не создаёт второй", async () => {
    const s = makeSite(), { row, user } = s.account("bodya", { topic: "кофе" });
    s.ctx.store.update("accounts", row.id, { status: "reauth", reason: "x" });
    await s.login();
    const { state } = await open(s, `/auth/threads/start?account=${row.id}`);
    await back(s, { code: s.fake.codeFor(user, s.ctx.settings.redirect), state });
    expect(s.ctx.store.all("SELECT id FROM accounts")).toHaveLength(1);
    expect(s.ctx.store.account(row.id)).toMatchObject({ status: "active", reason: "", topic: "кофе" });
  });

  test("в браузере выполнен вход в уже подключённый аккаунт: сайт говорит об этом прямо", async () => {
    const s = makeSite(), { row, user } = s.account("bodya", { topic: "кофе" });
    await s.login();
    const draft = await s.call("POST", "/accounts", { topic: "плёнка", name: "Плёнка", nick: "plenka", bio: "", posts: [] });
    for (const path of ["/auth/threads/start", `/auth/threads/start?account=${draft.id}`]) {
      const { state } = await open(s, path);
      const res = await back(s, { code: s.fake.codeFor(user, s.ctx.settings.redirect), state });
      expect(res.headers.get("location")).toBe(`/accounts/${row.id}?again=1`);
    }
    // заготовка никуда не делась и ждёт свой аккаунт
    expect(s.ctx.store.account(draft.id)).toMatchObject({ status: "draft", threadsId: null });
    const { url } = await s.call("POST", "/connect-link", { accountId: draft.id }), guest = makeGuest(s);
    const state = new URL((await guest(new URL(url).pathname)).headers.get("location")!).searchParams.get("state")!;
    const done = await guest(`/auth/threads/callback?${new URLSearchParams({ code: s.fake.codeFor(user, s.ctx.settings.redirect), state })}`);
    expect(await done.text()).toContain("Это снова @bodya");
  });

  test("заготовка нового аккаунта превращается в подключённый", async () => {
    const s = makeSite(), user = s.fake.addUser("novyi");
    await s.login();
    const draft = await s.call("POST", "/accounts", { topic: "плёнка", name: "Плёнка", nick: "@Plenka S Nulya!", bio: "О плёнке", posts: ["Первый", "Второй", "Третий"] });
    expect(draft).toMatchObject({ status: "draft", username: "plenka.s.nulya" });
    const { state } = await open(s, `/auth/threads/start?account=${draft.id}`);
    await back(s, { code: s.fake.codeFor(user, s.ctx.settings.redirect), state });
    const { accounts } = await s.call("GET", "/state");
    expect(accounts).toHaveLength(1);
    expect(accounts[0]).toMatchObject({ id: draft.id, status: "active", username: "novyi", topic: "плёнка", rampDay: 1 });
    // первые посты встали по одному в день и ждут одобрения
    expect((await s.call("GET", "/posts?from=2027-01-13&to=2027-01-20")).map((p: { day: string; text: string; status: string }) => [p.day, p.text, p.status]))
      .toEqual([["2027-01-13", "Первый", "review"], ["2027-01-14", "Второй", "review"], ["2027-01-15", "Третий", "review"]]);
  });

  test("отмена и ошибки объясняются словами", async () => {
    const s = makeSite(), user = s.fake.addUser("bodya");
    await s.login();
    let state = (await open(s, "/auth/threads/start")).state;
    let res = await back(s, { error: "access_denied", error_reason: "user_denied", state });
    expect(await res.text()).toContain("Доступ не выдан");
    state = (await open(s, "/auth/threads/start")).state;
    res = await back(s, { code: s.fake.codeFor(user, "https://potok.example/другой"), state });
    expect(res.status).toBe(502);
    expect(await res.text()).toContain("буква в букву");
    expect((await back(s, { code: "x", state: "подделка" })).status).toBe(400);
    expect(s.ctx.store.all("SELECT id FROM accounts")).toHaveLength(0);
  });

  test("Meta добавила «/» в конце адреса возврата", async () => {
    const s = makeSite(), user = s.fake.addUser("bodya");
    await s.login();
    await s.call("PATCH", "/settings", { slash: true });
    const { to, state } = await open(s, "/auth/threads/start"), redirect = "https://potok.example/auth/threads/callback/";
    expect(to.searchParams.get("redirect_uri")).toBe(redirect);
    const res = await s.request(`/auth/threads/callback/?${new URLSearchParams({ code: s.fake.codeFor(user, redirect), state })}`);
    expect(res.status).toBe(302);
  });

  test("запасной путь: токен из кабинета Meta", async () => {
    const s = makeSite(), user = s.fake.addUser("bodya");
    await s.login();
    expect(await s.call("POST", "/accounts/token", { token: s.fake.tokenFor(user) })).toMatchObject({ username: "bodya", status: "active" });
    await expect(s.call("POST", "/accounts/token", { token: "THAAчужой-токен-чужой" })).rejects.toThrow("400");
  });

  test("ключи приложения проверяются до сохранения", async () => {
    const s = makeSite({ THREADS_APP_ID: "", THREADS_APP_SECRET: "" });
    await s.login();
    expect((await s.call("GET", "/state")).setup.threads).toBe(false);
    await expect(s.call("POST", "/connect-link", {})).rejects.toThrow("Подключение");
    await expect(s.call("PUT", "/setup/threads", { appId: "abc", appSecret: APP_SECRET })).rejects.toThrow("только из цифр");
    await expect(s.call("PUT", "/setup/threads", { appId: "1000000000000001", appSecret: "f".repeat(32) })).rejects.toThrow("не узнал");
    expect(await s.call("PUT", "/setup/threads", { appId: "1000000000000001", appSecret: APP_SECRET })).toMatchObject({ threads: true, appId: "1000000000000001" });
    expect(s.ctx.store.get<{ value: string }>("SELECT value FROM settings WHERE key = 'appSecret'")!.value).not.toContain(APP_SECRET);
    expect(s.ctx.settings.appSecret).toBe(APP_SECRET);
  });
});

describe("запросы от Meta", () => {
  const sign = (user: string, secret = APP_SECRET) => {
    const body = Buffer.from(`{"user_id":"${user}"}`).toString("base64url");
    return `${createHmac("sha256", secret).update(body).digest("base64url")}.${body}`;
  };
  const post = (s: ReturnType<typeof makeSite>, path: string, signed: string) =>
    s.request(path, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ signed_request: signed }).toString() });

  test("отключение и удаление данных работают только с подписью", async () => {
    const s = makeSite(), { row, user } = s.account();
    s.plan(row.id);
    for (const path of ["/auth/threads/uninstall", "/auth/threads/delete"]) {
      expect((await post(s, path, sign(user.id, "чужой"))).status).toBe(400);
      expect((await post(s, path, "")).status).toBe(400);
    }
    expect(s.ctx.store.account(row.id)!.status).toBe("active");
    await post(s, "/auth/threads/uninstall", sign(user.id));
    expect(s.ctx.store.account(row.id)).toMatchObject({ status: "reauth", token: null });
    const res = await post(s, "/auth/threads/delete", sign(user.id)), { url, confirmation_code } = await res.json() as { url: string; confirmation_code: string };
    expect(s.ctx.store.all("SELECT id FROM accounts")).toHaveLength(0);
    expect(s.ctx.store.all("SELECT id FROM posts")).toHaveLength(0);
    const page = await s.request(url.replace("https://potok.example", ""));
    expect(await page.text()).toContain(confirmation_code);
    expect((await s.request("/auth/threads/deleted?code=%25")).status).toBe(404);
  });
});

/** Запросы из другого браузера, где на сайт не входили. */
function makeGuest(s: ReturnType<typeof makeSite>) {
  return (path: string) => Promise.resolve(s.app.request(path));
}
