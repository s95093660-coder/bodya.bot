import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { z, ZodError } from "zod";
import { apiRoutes, Oops, type Loops } from "./api.ts";
import { DEMO_PASSWORD, MIN_PASSWORD } from "./config.ts";
import type { Ctx } from "./ctx.ts";
import { readMedia } from "./media.ts";
import { oauthRoutes } from "./oauth.ts";
import { page } from "./pages.ts";
import { ThreadsError } from "./threads.ts";
import { isZone } from "./time.ts";
import { WriterError } from "./writer.ts";

const COOKIE = "potok";
const DAY = 86_400_000;
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json",
};
const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/** Собранные файлы страницы держим в памяти: их немного, и так по адресу нельзя выйти за пределы папки. */
function readSite(dir: string): Map<string, { body: Uint8Array<ArrayBuffer>; type: string }> {
  const files = new Map<string, { body: Uint8Array<ArrayBuffer>; type: string }>();
  if (!existsSync(dir)) return files;
  for (const name of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const path = join(dir, name);
    if (statSync(path).isFile()) files.set("/" + relative(dir, path).replaceAll("\\", "/"), { body: new Uint8Array(readFileSync(path)), type: TYPES[extname(path)] ?? "application/octet-stream" });
  }
  return files;
}

/** Считает неудачные входы: десять за 15 минут с одного адреса и двести со всех вместе. */
class Attempts {
  #list: { who: string; at: number }[] = [];
  blocked(who: string, now: number): boolean {
    this.#list = this.#list.filter((x) => x.at > now - 15 * 60_000);
    return this.#list.length >= 200 || this.#list.filter((x) => x.who === who).length >= 10;
  }
  add(who: string, now: number) { this.#list.push({ who, at: now }); }
}

export function createApp(ctx: Ctx, loops: Loops, siteDir: string) {
  const { cfg, vault, settings, store, now } = ctx;
  const app = new Hono();
  const site = readSite(siteDir), attempts = new Attempts();

  const secure = (c: Context) => (c.req.header("x-forwarded-proto") ?? new URL(c.req.url).protocol).startsWith("https");
  const isOwner = (c: Context) => vault.isSession(getCookie(c, COOKIE), now());
  // без подсказки хостинга берём последний адрес в списке: его дописывает ближайший к нам сервер
  const visitor = (c: Context) => (cfg.visitorHeader && c.req.header(cfg.visitorHeader)) || c.req.header("x-forwarded-for")?.split(",").at(-1)?.trim() || (c.env as { incoming?: { socket?: { remoteAddress?: string } } })?.incoming?.socket?.remoteAddress || "?";

  app.get("/healthz", (c) => c.text("ok"));

  app.use(async (c, next) => {
    if (cfg.password.length < MIN_PASSWORD) {
      return c.html(page("Остался один шаг: пароль", `Сайт запущен, но закрыт, пока у него нет пароля.\n\nДобавьте на хостинге переменную APP_PASSWORD, придумайте пароль не короче ${MIN_PASSWORD} знаков и запустите сайт заново.`), 503);
    }
    await next();
    c.header("Content-Security-Policy", CSP);
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "same-origin");
    if (secure(c)) c.header("Strict-Transport-Security", "max-age=15552000");
  });

  // ——— вход ———
  app.get("/api/session", (c) => c.json({ in: isOwner(c), demo: cfg.demo, open: cfg.demo && cfg.password === DEMO_PASSWORD }, 200, { "Cache-Control": "no-store" }));

  app.post("/api/login", bodyLimit({ maxSize: 4096 }), async (c) => {
    if (!c.req.header("x-potok")) return c.json({ error: "Обновите страницу и попробуйте ещё раз" }, 400);
    const who = visitor(c);
    if (attempts.blocked(who, now())) return c.json({ error: "Слишком много попыток. Подождите 15 минут" }, 429);
    const b = z.object({ password: z.string().max(500), tz: z.string().max(60).optional(), origin: z.url({ protocol: /^https?$/ }).optional() }).safeParse(await c.req.json().catch(() => null));
    if (!b.success || !vault.isPassword(b.data.password)) {
      attempts.add(who, now());
      return c.json({ error: "Пароль не подошёл" }, 401);
    }
    // первый вход: запоминаем адрес сайта и часовой пояс хозяина
    const saved = new Set(store.all<{ key: string }>("SELECT key FROM settings").map((r) => r.key));
    if (!saved.has("tz") && b.data.tz && isZone(b.data.tz)) settings.set({ tz: b.data.tz });
    if (!settings.url && b.data.origin) settings.set({ origin: new URL(b.data.origin).origin });
    const expires = now() + 30 * DAY;
    setCookie(c, COOKIE, vault.session(expires), { path: "/", httpOnly: true, sameSite: "Lax", secure: secure(c), maxAge: 30 * 86_400 });
    return c.json({ in: true, demo: cfg.demo });
  });
  app.post("/api/logout", (c) => { deleteCookie(c, COOKIE, { path: "/" }); return c.json({ in: false }); });

  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    if (!isOwner(c)) return c.json({ error: "Войдите ещё раз" }, 401);
    // чужая страница не может добавить свой заголовок, поэтому не сможет и действовать от имени хозяина
    if (c.req.method !== "GET" && !c.req.header("x-potok")) return c.json({ error: "Обновите страницу и попробуйте ещё раз" }, 400);
    await next();
  });
  app.use("/api/*", async (c, next) => (c.req.path === "/api/media" ? next() : bodyLimit({ maxSize: 256 * 1024 })(c, next)));
  app.route("/api", apiRoutes(ctx, loops));
  app.all("/api/*", (c) => c.json({ error: "Такого действия нет" }, 404));

  // ——— то, что открывается без входа ———
  app.route("/", oauthRoutes(ctx, loops.sync, isOwner));

  app.get("/media/:name", async (c) => {
    const file = await readMedia(ctx, c.req.param("name"));
    if (!file) return c.notFound();
    return c.body(new Uint8Array(file.bytes), 200, { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable", "Content-Disposition": "inline" });
  });

  app.get("*", (c) => {
    const file = site.get(c.req.path) ?? site.get("/index.html");
    if (!file) return c.html(page("Сайт ещё не собран", "Выполните команду npm run build и запустите его заново."), 503);
    const lasting = c.req.path.startsWith("/assets/") && site.has(c.req.path);
    if (c.req.path.startsWith("/assets/") && !lasting) return c.notFound();
    return c.body(file.body, 200, { "Content-Type": file.type, "Cache-Control": lasting ? "public, max-age=31536000, immutable" : "no-cache" });
  });

  app.notFound((c) => c.html(page("Страницы нет", "Возможно, ссылка устарела.", { href: "/", label: "На сайт" }), 404));

  app.onError((e, c) => {
    if (e instanceof Oops) return c.json({ error: e.message }, e.status);
    if (e instanceof ZodError) return c.json({ error: /[а-яё]/i.test(e.issues[0]?.message ?? "") ? e.issues[0]!.message : "Проверьте, всё ли заполнено верно" }, 400);
    if (e instanceof WriterError) return c.json({ error: e.message }, e.kind === "temporary" ? 503 : 400);
    if (e instanceof ThreadsError) return c.json({ error: e.message }, e.kind === "temporary" || e.kind === "limit" ? 503 : 400);
    if (e instanceof SyntaxError) return c.json({ error: "Запрос не разобрать" }, 400);
    console.error("Сбой на сервере:", e);
    return c.json({ error: "На сайте сбой. Попробуйте ещё раз" }, 500);
  });

  return app;
}
