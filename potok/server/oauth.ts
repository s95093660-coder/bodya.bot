/** Подключение аккаунтов через официальный вход Threads. Пароль от аккаунта сайт не видит. */
import { Hono, type Context } from "hono";
import { note, type Ctx } from "./ctx.ts";
import { page } from "./pages.ts";
import { RAMP_DAYS, timesFor } from "../shared/rules.ts";
import type { AccountRow } from "./store.ts";
import type { Sync } from "./sync.ts";
import { ThreadsError, type Profile } from "./threads.ts";
import { addDays, dayOf, toMs } from "./time.ts";
import { randomId, readSignedRequest } from "./vault.ts";

const MIN = 60_000;
export const LINK_LIFE = 15 * MIN;
const STATE_LIFE = 20 * MIN;

const erased = (code: string) => `Данные аккаунта удалены по запросу из Threads, номер ${code}`;

interface Ticket { id: string; kind: "link" | "state"; accountId: number | null; guest: number; expires: number }

export function connectLink(ctx: Ctx, accountId?: number): { url: string; expires: number } {
  const id = randomId(), expires = ctx.now() + LINK_LIFE;
  ctx.store.insert("tickets", { id, kind: "link", accountId, guest: true, expires });
  return { url: `${ctx.settings.url}/connect/${id}`, expires };
}

function authorize(ctx: Ctx, accountId: number | null, guest: boolean): string {
  const id = randomId();
  ctx.store.insert("tickets", { id, kind: "state", accountId, guest, expires: ctx.now() + STATE_LIFE });
  return ctx.threads.authorizeUrl(ctx.settings.appId, ctx.settings.redirect, id);
}

/** Сохраняет доступ: обновляет известный аккаунт, дополняет заготовку или заводит новый. */
export function attach(ctx: Ctx, me: Profile, token: string, expiresIn: number, wanted: number | null): AccountRow {
  const { store, vault, now } = ctx;
  return store.tx(() => {
    const known = store.get<AccountRow>("SELECT * FROM accounts WHERE threadsId = ?", me.id);
    const draft = wanted === null ? undefined : store.get<AccountRow>("SELECT * FROM accounts WHERE id = ? AND threadsId IS NULL", wanted);
    const access = { status: "active", reason: "", threadsId: me.id, username: me.username, name: me.name, bio: me.bio, token: vault.seal(token), tokenExpires: now() + expiresIn * 1000, tokenRefreshed: now(), synced: null, repliesSynced: null };
    let id = known?.id ?? draft?.id;
    if (id === undefined) {
      const color = store.get<{ n: number }>("SELECT count(*) AS n FROM accounts")!.n % 8;
      id = store.insert("accounts", { ...access, color, created: now(), connected: now() });
    } else store.update("accounts", id, { ...access, connected: store.account(id)!.connected ?? now() });
    note(ctx, "connected", `Подключён @${me.username}`, id);
    if (!known && draft) begin(ctx, id);
    return store.account(id)!;
  });
}

/** Аккаунт только что создан с помощником: включаем разгон и ставим его первые посты по одному в день. Они ждут одобрения. */
function begin(ctx: Ctx, id: number): void {
  const { store, settings, now } = ctx, today = dayOf(now(), settings.tz);
  store.update("accounts", id, { rampStart: today });
  const a = store.account(id)!, posts = JSON.parse(a.starter) as string[];
  for (let i = 0; i < RAMP_DAYS && posts.length; i++) {
    const day = addDays(today, i), time = timesFor(JSON.parse(a.times), today, day).find((t) => toMs(day, t, settings.tz) > now() + 20 * MIN);
    if (time) store.insert("posts", { accountId: id, status: "review", at: toMs(day, time, settings.tz), slot: `${day} ${time}`, source: "ai", text: posts.shift()!, created: now(), touched: true });
  }
}

export function oauthRoutes(ctx: Ctx, sync: Sync, isOwner: (c: Context) => boolean) {
  const app = new Hono();
  const { store, settings, threads, now } = ctx;
  const ticket = (id: string, kind: Ticket["kind"]) => store.get<Ticket>("SELECT * FROM tickets WHERE id = ? AND kind = ? AND expires > ?", id, kind, now());

  app.get("/auth/threads/start", (c) => {
    if (!isOwner(c)) return c.redirect("/");
    if (!settings.hasThreads) return c.redirect("/setup");
    return c.redirect(authorize(ctx, Number(c.req.query("account")) || null, false));
  });

  // эту ссылку можно открыть в любом браузере, где выполнен вход в нужный аккаунт Threads
  app.get("/connect/:id", (c) => {
    const t = ticket(c.req.param("id"), "link");
    if (!t || !settings.hasThreads) return c.html(page("Ссылка устарела", "Она работает 15 минут. Создайте новую на сайте в разделе «Аккаунты»."), 410);
    return c.redirect(authorize(ctx, t.accountId, true));
  });

  app.on("GET", ["/auth/threads/callback", "/auth/threads/callback/"], async (c) => {
    const t = ticket(c.req.query("state") ?? "", "state");
    if (!t) return c.html(page("Попробуйте ещё раз", "Эта страница входа уже использована или устарела. Начните подключение заново.", { href: "/", label: "На сайт" }), 400);
    store.run("DELETE FROM tickets WHERE id = ?", t.id);
    const back = t.guest ? undefined : { href: "/accounts", label: "К аккаунтам" };
    const code = (c.req.query("code") ?? "").replace(/#_$/, "");
    if (!code) {
      const denied = c.req.query("error_reason") === "user_denied" || c.req.query("error") === "access_denied";
      return c.html(page(denied ? "Доступ не выдан" : "Threads не подключил аккаунт", denied ? "Вы нажали «Отмена». Ничего не изменилось, можно подключить позже." : c.req.query("error_description") ?? "Причина не названа. Попробуйте ещё раз.", back), 400);
    }
    try {
      const short = await threads.codeToToken(settings.appId, settings.appSecret, code, settings.redirect);
      const long = await threads.longToken(settings.appSecret, short);
      const me = await threads.me(long.token);
      // человек хотел добавить другой аккаунт, а в браузере выполнен вход в уже подключённый
      const twin = store.get<{ id: number }>("SELECT id FROM accounts WHERE threadsId = ? AND status = 'active'", me.id), again = Boolean(twin) && twin!.id !== t.accountId;
      const account = attach(ctx, me, long.token, long.expiresIn, t.accountId);
      void sync.tick().catch((e) => console.error("Первое обновление:", e));
      if (!t.guest) return c.redirect(`/accounts/${account.id}?${again ? "again" : "connected"}=1`);
      if (again) return c.html(page(`Это снова @${me.username}`, "Этот аккаунт уже есть на сайте. Чтобы добавить другой, выйдите из этого на threads.com, войдите в нужный и откройте ссылку ещё раз."));
      return c.html(page("Готово", `Аккаунт @${me.username} подключён. Эту страницу можно закрыть и вернуться на сайт.`));
    } catch (e) {
      const why = e instanceof ThreadsError ? e.message : "На сайте произошёл сбой.";
      if (!(e instanceof ThreadsError)) console.error("Подключение:", e);
      return c.html(page("Не получилось подключить", `${why}\n\nЧаще всего помогает одно из двух: проверьте, что адрес возврата в приложении Meta совпадает с адресом в разделе «Подключение» буква в букву, и что аккаунт принял приглашение тестировщика.`, back), 502);
    }
  });

  const signed = async (body: Record<string, unknown>) => {
    const raw = body.signed_request;
    return typeof raw === "string" ? readSignedRequest(raw, settings.appSecret) : null;
  };

  // человек отключил сайт в настройках Threads
  app.post("/auth/threads/uninstall", async (c) => {
    const data = await signed(await c.req.parseBody());
    if (!data?.user_id) return c.json({ error: "bad signature" }, 400);
    const a = store.get<AccountRow>("SELECT * FROM accounts WHERE threadsId = ?", data.user_id);
    if (a) {
      const reason = "Доступ отключён в настройках Threads. Подключите аккаунт ещё раз";
      store.update("accounts", a.id, { status: "reauth", token: null, reason });
      note(ctx, "reauth", reason, a.id);
    }
    return c.json({ ok: true });
  });

  // человек попросил Meta удалить его данные
  app.post("/auth/threads/delete", async (c) => {
    const data = await signed(await c.req.parseBody());
    if (!data?.user_id) return c.json({ error: "bad signature" }, 400);
    store.run("DELETE FROM accounts WHERE threadsId = ?", data.user_id);
    const code = randomId(9);
    note(ctx, "deleted", erased(code));
    return c.json({ url: `${settings.url}/auth/threads/deleted?code=${code}`, confirmation_code: code });
  });
  app.get("/auth/threads/deleted", (c) => {
    const code = c.req.query("code") ?? "";
    const found = store.get("SELECT 1 FROM events WHERE kind = 'deleted' AND text = ?", erased(code));
    return c.html(found ? page("Данные удалены", `Доступ, посты и статистика этого аккаунта стёрты. Номер запроса: ${code}`) : page("Запрос не найден", "Проверьте номер в ссылке."), found ? 200 : 404);
  });

  return app;
}
