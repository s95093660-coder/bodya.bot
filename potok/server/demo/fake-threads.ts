/** Поддельный Threads: отвечает как настоящий API, но живёт в памяти. Нужен тестам и учебному режиму. */
import { createHash } from "node:crypto";
import { Hono, type Context } from "hono";

export interface FakeUser { id: string; username: string; name: string; bio: string; followers: number }
interface Box { id: string; user: string; text: string; image: string; tag: string; replyTo: string; ai: boolean; created: number; polls: number; media: string }
export interface FakePost { id: string; user: string; text: string; image: string; tag: string; replyTo: string; ai: boolean; at: number; by: string }
interface Failure { match: RegExp; times: number; status: number; body: unknown; after: boolean }

export const APP_ID = "1000000000000001";
export const APP_SECRET = "0123456789abcdef0123456789abcdef";
const code = (c: Context, status: number, body: unknown) => c.json(body as object, status as 400);

export class FakeThreads {
  readonly users = new Map<string, FakeUser>();
  readonly posts = new Map<string, FakePost>();
  readonly boxes = new Map<string, Box>();
  readonly tokens = new Map<string, { user: string; long: boolean; dead: boolean }>();
  readonly calls: string[] = [];
  /** Сколько раз заготовка с картинкой ответит «ещё готовлю». */
  slow = 0;
  boxError = "";
  /** Кого показывать на странице входа. */
  login: string[] = [];
  now: () => number;
  views: (p: FakePost, now: number) => number = () => 100;
  #failures: Failure[] = [];
  #codes = new Map<string, { user: string; redirect: string }>();
  #n = 17_900_000_000_000_000n;
  readonly app: Hono;

  constructor(now: () => number = Date.now) {
    this.now = now;
    this.app = this.#routes();
  }

  #id() { return String(++this.#n); }

  addUser(username: string, more: Partial<FakeUser> = {}): FakeUser {
    const user = { id: this.#id(), username, name: username, bio: "", followers: 10, ...more };
    this.users.set(user.id, user);
    return user;
  }

  /** Готовый длинный токен, будто человек уже прошёл вход. */
  tokenFor(user: FakeUser, long = true): string {
    const t = `THAA${createHash("sha1").update(user.id + this.tokens.size).digest("hex")}`;
    this.tokens.set(t, { user: user.id, long, dead: false });
    return t;
  }

  codeFor(user: FakeUser, redirect: string): string {
    const c = `code${this.#id()}`;
    this.#codes.set(c, { user: user.id, redirect });
    return c;
  }

  /** Следующие times запросов, подходящих под match, закончатся ошибкой. after: Threads всё выполнит, но ответ потеряется. */
  fail(match: RegExp, error: { code?: number; message?: string; is_transient?: boolean } | "network", times = 1, after = false) {
    this.#failures.push({ match, times, after, status: error === "network" ? 0 : 400, body: { error: { type: "OAuthException", message: "fail", ...(error === "network" ? {} : error) } } });
  }

  addReply(post: string, by: string, text: string, at = this.now()): string {
    const id = this.#id();
    this.posts.set(id, { id, user: "", text, image: "", tag: "", replyTo: post, ai: false, at, by });
    return id;
  }

  /** Вместо fetch: сюда приходят запросы сайта. */
  readonly fetch = async (url: string, init?: RequestInit): Promise<Response> => {
    const u = new URL(url), line = `${init?.method ?? "GET"} ${u.pathname}`;
    this.calls.push(line);
    const f = this.#failures.find((x) => x.times > 0 && x.match.test(line));
    if (f) f.times--;
    if (f && !f.after) {
      if (!f.status) throw new TypeError("fetch failed");
      return Response.json(f.body, { status: f.status });
    }
    const res = await this.app.fetch(new Request(url, init));
    if (f?.after) throw new TypeError("fetch failed");
    return res;
  };

  #routes(): Hono {
    const app = new Hono();
    const wrong = (c: Context, message: string, n = 100) => code(c, 400, { error: { message, type: "OAuthException", code: n, fbtrace_id: "x" } });
    const who = (token: string | undefined): FakeUser | null => {
      const t = this.tokens.get(token ?? "");
      return t && !t.dead ? this.users.get(t.user) ?? null : null;
    };
    const denied = (c: Context) => code(c, 401, { error: { message: "Error validating access token", type: "OAuthException", code: 190 } });

    // страница «Разрешить», которую в жизни показывает Threads
    app.get("/oauth/authorize", (c) => {
      const q = c.req.query();
      const free = (this.login.length ? this.login : [...this.users.keys()]).map((id) => this.users.get(id)!).filter(Boolean);
      const back = (params: Record<string, string>) => `${q.redirect_uri}?${new URLSearchParams({ ...params, state: q.state ?? "" })}`.replace(/&/g, "&amp;");
      return c.html(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Учебный вход</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d14;color:#fff;font:17px/1.5 system-ui"><main style="max-width:400px;padding:24px">
<h1 style="font-size:24px">Учебный вход вместо Threads</h1><p style="color:#aab">В жизни здесь откроется сам Threads и спросит, пустить ли сайт в аккаунт. Выберите, кого подключить:</p>
${free.map((u) => `<p><a style="display:block;padding:14px 18px;border-radius:14px;background:#fff;color:#111;font-weight:600;text-decoration:none" href="${back({ code: this.codeFor(u, q.redirect_uri ?? "") })}#_">Разрешить для @${u.username}</a></p>`).join("")}
<p><a style="color:#9cf" href="${back({ error: "access_denied", error_reason: "user_denied" })}">Отмена</a></p></main></body>`);
    });

    app.get("/oauth/access_token", (c) => {
      const q = c.req.query();
      return q.client_id === APP_ID && q.client_secret === APP_SECRET
        ? c.json({ access_token: `TH|${APP_ID}|x`, token_type: "bearer" }) : wrong(c, "Error validating client secret.", 1);
    });
    app.post("/oauth/access_token", async (c) => {
      const b = await c.req.parseBody() as Record<string, string>, saved = this.#codes.get(b.code ?? "");
      const bad = (error_message: string) => code(c, 400, { error_type: "OAuthException", code: 400, error_message });
      if (b.client_id !== APP_ID || b.client_secret !== APP_SECRET) return bad("Invalid client");
      if (!saved) return bad("This authorization code has been used");
      if (saved.redirect !== b.redirect_uri) return bad("Error validating verification code. Please make sure your redirect_uri is identical to the one you used");
      this.#codes.delete(b.code!);
      const user = this.users.get(saved.user)!;
      return c.body(`{"access_token":"${this.tokenFor(user, false)}","user_id":${user.id}}`, 200, { "Content-Type": "application/json" });
    });
    app.get("/access_token", (c) => {
      const q = c.req.query(), user = who(q.access_token);
      if (q.client_secret !== APP_SECRET || !user) return wrong(c, "Invalid token", 190);
      if (this.tokens.get(q.access_token!)!.long) return wrong(c, "Session key invalid. This could be because the session key has an incorrect format", 452);
      return c.json({ access_token: this.tokenFor(user), token_type: "bearer", expires_in: 5_183_944 });
    });
    app.get("/refresh_access_token", (c) => {
      const user = who(c.req.query("access_token"));
      return user ? c.json({ access_token: this.tokenFor(user), token_type: "bearer", expires_in: 5_184_000 }) : denied(c);
    });

    app.get("/v1.0/me", (c) => {
      const u = who(c.req.query("access_token"));
      return u ? c.json({ id: u.id, username: u.username, name: u.name, threads_biography: u.bio }) : denied(c);
    });
    app.post("/v1.0/:id/threads", async (c) => {
      const b = await c.req.parseBody() as Record<string, string>, u = who(b.access_token);
      if (!u || u.id !== c.req.param("id")) return denied(c);
      if ([...(b.text ?? "")].length > 500) return wrong(c, "Param text must be at most 500 characters long.");
      if (b.media_type === "IMAGE" && !/^https?:\/\//.test(b.image_url ?? "")) return wrong(c, "Param image_url is not a valid URI.");
      if (b.media_type === "TEXT" && !b.text) return wrong(c, "The parameter text is required.");
      const id = this.#id();
      this.boxes.set(id, { id, user: u.id, text: b.text ?? "", image: b.image_url ?? "", tag: b.topic_tag ?? "", replyTo: b.reply_to_id ?? "", ai: b.is_made_with_ai === "true", created: this.now(), polls: 0, media: "" });
      return c.json({ id });
    });
    app.post("/v1.0/:id/threads_publish", async (c) => {
      const b = await c.req.parseBody() as Record<string, string>, u = who(b.access_token), box = this.boxes.get(b.creation_id ?? "");
      if (!u) return denied(c);
      if (!box) return wrong(c, "The requested resource does not exist");
      if (!box.media) {
        box.media = this.#id();
        this.posts.set(box.media, { id: box.media, user: u.id, text: box.text, image: box.image, tag: box.tag, replyTo: box.replyTo, ai: box.ai, at: this.now(), by: u.username });
      }
      return c.json({ id: box.media });
    });
    app.get("/v1.0/:id/insights", (c) => {
      const u = who(c.req.query("access_token")), p = this.posts.get(c.req.param("id"));
      if (!u) return denied(c);
      if (!p) return wrong(c, "Unsupported get request.");
      const views = this.views(p, this.now());
      const numbers: Record<string, number> = { views, likes: Math.round(views * 0.06), replies: Math.round(views * 0.008), reposts: Math.round(views * 0.005), quotes: 0 };
      return c.json({ data: (c.req.query("metric") ?? "").split(",").map((name) => ({ name, period: "lifetime", values: [{ value: numbers[name] ?? 0 }] })) });
    });
    app.get("/v1.0/:id/threads_insights", (c) => {
      const u = who(c.req.query("access_token")), q = c.req.query();
      if (!u || u.id !== c.req.param("id")) return denied(c);
      if (q.metric === "followers_count") return c.json({ data: [{ name: "followers_count", period: "day", total_value: { value: u.followers } }] });
      const from = Number(q.since) * 1000, seed = Number(u.id.slice(-4)) + Math.floor(from / 86_400_000);
      const views = Math.round(u.followers * (0.35 + ((seed * 7919) % 100) / 200)), clicks = Math.round(views * 0.024);
      return c.json({ data: [
        { name: "views", period: "day", values: [{ value: views, end_time: new Date(Number(q.until) * 1000).toISOString() }] },
        { name: "clicks", period: "day", link_total_values: clicks ? [{ value: clicks, link_url: "https://example.com" }] : [] },
      ] });
    });
    app.get("/v1.0/:id/conversation", (c) => {
      const u = who(c.req.query("access_token")), root = c.req.param("id");
      if (!u) return denied(c);
      const inside = new Set([root]), list: FakePost[] = [];
      for (const p of [...this.posts.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))) if (inside.has(p.replyTo)) { inside.add(p.id); list.push(p); }
      return c.json({ data: list.map((p) => ({ id: p.id, text: p.text, username: p.by, timestamp: new Date(p.at).toISOString(), permalink: `https://www.threads.com/@${p.by}/post/${p.id}`, is_reply_owned_by_me: p.user === u.id, replied_to: { id: p.replyTo } })) });
    });
    app.get("/v1.0/:id", (c) => {
      const u = who(c.req.query("access_token")), id = c.req.param("id"), box = this.boxes.get(id), p = this.posts.get(id);
      if (!u) return denied(c);
      if (box) {
        if (this.boxError) return c.json({ id, status: "ERROR", error_message: this.boxError });
        if (box.media) return c.json({ id, status: "PUBLISHED" });
        if (this.now() - box.created > 86_400_000) return c.json({ id, status: "EXPIRED" });
        return c.json({ id, status: box.image && box.polls++ < this.slow ? "IN_PROGRESS" : "FINISHED" });
      }
      return p ? c.json({ id, permalink: `https://www.threads.com/@${this.users.get(p.user)?.username}/post/${id}` }) : wrong(c, "Unsupported get request.");
    });
    app.notFound((c) => wrong(c, `Unknown path ${c.req.path}`));
    return app;
  }
}
