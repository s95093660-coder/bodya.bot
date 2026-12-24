/** Всё, что страница спрашивает у сервера. Доступно только после входа. */
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { IMAGE_LIMIT, LINK_MODES, MODELS, parseTime, RAMP_TODO, rampDay, textProblem, TIME_RE, type LinkMode, type ModelId } from "../shared/rules.ts";
import type { EventRow } from "../shared/types.ts";
import { cleanTag, recentTexts, type Autopilot } from "./autopilot.ts";
import { note, type Ctx } from "./ctx.ts";
import { readMedia, saveImage } from "./media.ts";
import { attach, connectLink } from "./oauth.ts";
import type { Publisher } from "./publisher.ts";
import type { AccountRow, PostRow, ReplyRow } from "./store.ts";
import type { Sync } from "./sync.ts";
import { ThreadsError } from "./threads.ts";
import { addDays, dayOf, isZone, toMs } from "./time.ts";
import { accountViews, postView, replyView, setupView, statsView, stateView } from "./views.ts";
import { cleanNick, WriterError, type Picture } from "./writer.ts";

/** Ошибка, которую можно показать человеку как есть. */
export class Oops extends Error {
  readonly status: 400 | 404 | 409;
  constructor(message: string, status: 400 | 404 | 409 = 400) { super(message); this.status = status; }
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const link = z.string().trim().max(500).refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Ссылка должна начинаться с https://");
const short = (max: number) => z.string().trim().max(max);

const AccountPatch = z.object({
  topic: short(1000), audience: short(500), tones: z.array(short(30)).max(6), facts: short(6000), avoid: short(1000), lang: short(40),
  link, linkMode: z.enum(Object.keys(LINK_MODES) as [LinkMode, ...LinkMode[]]), cta: short(300),
  times: z.array(z.string().regex(TIME_RE)).min(1).max(12), autopilot: z.boolean(), mode: z.enum(["auto", "review"]), paused: z.boolean(), ramp: z.boolean(),
  username: short(31), name: short(60), bio: short(500),
}).partial();

const PostBody = z.object({
  text: z.string().max(5000), image: short(80), alt: short(1000), tag: short(60), comment: short(500), topic: short(300),
  day, time: z.string(), now: z.boolean(),
}).partial();

export interface Loops { publisher: Publisher; autopilot: Autopilot; sync: Sync }

export function apiRoutes(ctx: Ctx, { publisher, autopilot, sync }: Loops) {
  const api = new Hono();
  const { store, settings, threads, writer, now } = ctx;

  const account = (id: unknown): AccountRow => {
    const a = store.account(Number(id));
    if (!a) throw new Oops("Такого аккаунта уже нет", 404);
    return a;
  };
  const post = (id: unknown): PostRow => {
    const p = store.post(Number(id));
    if (!p) throw new Oops("Такого поста уже нет", 404);
    return p;
  };
  const view = (id: number) => accountViews(ctx, [account(id)])[0]!;
  const background = (work: Promise<unknown>) => void work.catch((e) => { if (!(e instanceof WriterError)) console.error("Фоновая работа:", e); });

  /** Переводит день и время с экрана в момент. */
  const moment = (d: string, t: string): number => {
    const time = parseTime(t), at = time ? toMs(d, time, settings.tz) : Number.NaN;
    if (Number.isNaN(at)) throw new Oops("Время укажите так: 19:40");
    if (at < now() - 60_000) throw new Oops("Это время уже прошло. Выберите другое");
    if (at > now() + 365 * 86_400_000) throw new Oops("Так далеко сайт не планирует. Выберите дату в пределах года");
    return at;
  };
  const checkImage = (name: string | undefined) => {
    if (name && !store.get("SELECT 1 FROM media WHERE name = ?", name)) throw new Oops("Картинка потерялась. Загрузите её ещё раз");
  };
  const checkText = (text: string, image: string, comment: string) => {
    const problem = textProblem(text, Boolean(image)) || (comment && textProblem(comment).replace(/^Текст/, "Комментарий"));
    if (problem) throw new Oops(problem);
  };

  api.get("/state", (c) => c.json(stateView(ctx, autopilot)));
  api.get("/setup", (c) => c.json(setupView(ctx)));
  api.get("/stats", (c) => c.json(statsView(ctx)));
  api.get("/events", (c) => c.json(store.all<EventRow>("SELECT * FROM events ORDER BY id DESC LIMIT 60")));

  // ——— настройки и подключение ———
  api.patch("/settings", async (c) => {
    const b = z.object({
      tz: z.string().refine(isZone, "Такого часового пояса нет"), pilot: z.boolean(), model: z.enum(Object.keys(MODELS) as [ModelId, ...ModelId[]]),
      budget: z.number().min(0).max(10_000), aiLabel: z.boolean(), slash: z.boolean(), origin: z.url({ protocol: /^https?$/ }),
    }).partial().parse(await c.req.json());
    settings.set({ ...b, origin: b.origin && new URL(b.origin).origin });
    if (b.pilot !== undefined) note(ctx, "pilot", b.pilot ? "Автопилот включён" : "Автопилот выключен, посты не выходят");
    autopilot.wake();
    return c.json(setupView(ctx));
  });

  api.put("/setup/threads", async (c) => {
    const b = z.object({ appId: short(40), appSecret: short(100) }).parse(await c.req.json());
    if (!/^\d{8,}$/.test(b.appId)) throw new Oops("Threads App ID состоит только из цифр. Проверьте, что скопировали именно его");
    if (!/^[0-9a-f]{32}$/i.test(b.appSecret)) throw new Oops("Threads App Secret состоит из 32 знаков: цифры и буквы от a до f. Нажмите в Meta «Show», прежде чем копировать");
    try {
      await threads.checkApp(b.appId, b.appSecret);
    } catch (e) {
      if (e instanceof ThreadsError && e.kind === "rejected") throw new Oops("Threads не узнал эту пару. Возьмите именно Threads App ID и Threads App Secret, а не App ID из общих настроек приложения");
      throw e;
    }
    settings.setApp(b.appId, b.appSecret);
    return c.json(setupView(ctx));
  });

  api.put("/setup/claude", async (c) => {
    const { key } = z.object({ key: short(300) }).parse(await c.req.json());
    if (!key) throw new Oops("Вставьте ключ, он начинается с sk-ant-");
    await writer.check(key);
    settings.setClaudeKey(key);
    autopilot.wake();
    background(autopilot.tick());
    return c.json(setupView(ctx));
  });

  // ——— аккаунты ———
  api.post("/connect-link", async (c) => {
    const { accountId } = z.object({ accountId: z.number().optional() }).parse(await c.req.json());
    if (!settings.hasThreads) throw new Oops("Сначала подключите приложение Meta в разделе «Подключение»");
    return c.json(connectLink(ctx, accountId));
  });

  // запасной путь: токен, выданный человеку в кабинете Meta
  api.post("/accounts/token", async (c) => {
    const { token, accountId } = z.object({ token: z.string().trim().min(20, "Вставьте токен целиком").max(1000), accountId: z.number().optional() }).parse(await c.req.json());
    const me = await threads.me(token);
    let access = { token, expiresIn: 60 * 86_400 };
    // короткий токен меняем на длинный, длинный продлеваем; свежий длинный продлить ещё нельзя, это не ошибка
    if (settings.appSecret) access = await threads.longToken(settings.appSecret, token).catch(() => access);
    const a = attach(ctx, me, access.token, access.expiresIn, accountId ?? null);
    background(sync.tick());
    return c.json(view(a.id));
  });

  api.post("/accounts", async (c) => {
    const b = z.object({ topic: short(1000).min(1), name: short(60), nick: short(31), bio: short(500), lang: short(40).optional(), posts: z.array(short(500)).max(3) }).parse(await c.req.json());
    const color = store.get<{ n: number }>("SELECT count(*) AS n FROM accounts")!.n % 8;
    const id = store.insert("accounts", { status: "draft", topic: b.topic, name: b.name, username: cleanNick(b.nick), bio: b.bio, lang: b.lang || "русский", starter: JSON.stringify(b.posts.filter(Boolean)), color, created: now() });
    return c.json(view(id));
  });

  api.patch("/accounts/:id", async (c) => {
    const a = account(c.req.param("id")), b = AccountPatch.parse(await c.req.json());
    const today = dayOf(now(), settings.tz);
    if (b.autopilot && !(b.topic ?? a.topic)) throw new Oops("Сначала напишите, о чём аккаунт: без этого Claude не знает, о чём писать");
    if (b.autopilot && a.status === "draft") throw new Oops("Сначала подключите аккаунт к сайту");
    const { ramp, username, name, bio, tones, times, ...rest } = b;
    const own = a.status === "draft" ? { username: username && cleanNick(username), name, bio } : {};
    const schedule = times && JSON.stringify([...new Set(times)].sort());
    const from = schedule && schedule !== a.times ? now() : null;
    store.tx(() => {
      store.update("accounts", a.id, { ...rest, ...own, tones: tones && JSON.stringify(tones), times: schedule });
      if (ramp !== undefined) store.run("UPDATE accounts SET rampStart = ? WHERE id = ?", ramp ? (rampDay(a.rampStart, today) ? a.rampStart : today) : null, a.id);
      // расписание сменилось: готовые посты автопилота в старых местах больше не к месту
      if (from !== null || (ramp !== undefined && ramp !== Boolean(rampDay(a.rampStart, today)))) clearPlan(a.id);
      if (b.paused !== undefined && b.paused !== Boolean(a.paused)) note(ctx, "pause", b.paused ? "Аккаунт на паузе" : "Аккаунт снова работает", a.id);
    });
    if (b.autopilot || b.topic || b.facts || schedule || ramp !== undefined) { autopilot.wake(); background(autopilot.tick()); }
    return c.json(view(a.id));
  });

  /** Убирает ещё не вышедшие посты автопилота, которых человек не касался: на их место Claude напишет новые. */
  const clearPlan = (id: number) => store.run("DELETE FROM posts WHERE accountId = ? AND source = 'ai' AND status IN ('scheduled', 'review') AND touched = 0 AND at > ? AND slot IS NOT NULL", id, now());

  api.post("/accounts/:id/rewrite", async (c) => {
    const a = account(c.req.param("id"));
    clearPlan(a.id);
    autopilot.wake();
    background(autopilot.fill(a.id));
    return c.json(view(a.id));
  });

  // Threads снял ограничение: пробуем ещё раз
  api.post("/accounts/:id/resume", async (c) => {
    const a = account(c.req.param("id"));
    if (a.status === "blocked") store.update("accounts", a.id, { status: "active", reason: "", synced: null });
    background(sync.tick());
    return c.json(view(a.id));
  });

  api.delete("/accounts/:id", (c) => {
    const a = account(c.req.param("id"));
    store.run("DELETE FROM accounts WHERE id = ?", a.id);
    note(ctx, "deleted", `Аккаунт @${a.username} убран с сайта`);
    return c.json({ ok: true });
  });

  api.get("/accounts/:id/ramp", (c) => {
    const a = account(c.req.param("id")), today = dayOf(now(), settings.tz);
    return c.json({ done: store.all<{ item: string }>("SELECT item FROM checks WHERE accountId = ? AND day = ?", a.id, today).map((r) => r.item) });
  });
  api.put("/accounts/:id/ramp", async (c) => {
    const a = account(c.req.param("id")), today = dayOf(now(), settings.tz);
    const b = z.object({ item: z.enum(RAMP_TODO.map((t) => t.id) as [string, ...string[]]), on: z.boolean() }).parse(await c.req.json());
    if (b.on) store.run("INSERT OR IGNORE INTO checks (accountId, day, item) VALUES (?, ?, ?)", a.id, today, b.item);
    else store.run("DELETE FROM checks WHERE accountId = ? AND day = ? AND item = ?", a.id, today, b.item);
    return c.json({ ok: true });
  });

  // ——— посты ———
  api.get("/posts", (c) => {
    const from = day.parse(c.req.query("from")), to = day.parse(c.req.query("to")), tz = settings.tz;
    const rows = store.all<PostRow>("SELECT * FROM posts WHERE hidden = 0 AND at >= ? AND at < ? ORDER BY at LIMIT 3000", toMs(from, "00:00", tz), toMs(addDays(to, 1), "00:00", tz));
    return c.json(rows.map((p) => postView(ctx, p)));
  });

  // то, что требует внимания хозяина: не вышло или ждёт одобрения
  api.get("/posts/attention", (c) => c.json(store.all<PostRow>(
    `SELECT * FROM posts WHERE hidden = 0 AND ((status = 'failed' AND at > ?) OR (status = 'review' AND at > ?)) ORDER BY status = 'review', at LIMIT 200`,
    now() - 3 * 86_400_000, now() - 3 * 3_600_000).map((p) => postView(ctx, p))));

  api.get("/posts/:id", (c) => c.json(postView(ctx, post(c.req.param("id")))));

  api.post("/posts", async (c) => {
    const b = PostBody.extend({ accountId: z.number(), text: z.string().max(5000), draft: z.boolean().optional() }).parse(await c.req.json());
    const a = account(b.accountId);
    if (a.status === "draft") throw new Oops("Сначала подключите этот аккаунт к сайту");
    checkText(b.text, b.image ?? "", b.comment ?? "");
    checkImage(b.image);
    const at = b.now ? now() : moment(b.day ?? "", b.time ?? "");
    const id = store.insert("posts", {
      accountId: a.id, status: "scheduled", at, source: "me", topic: b.topic ?? "", text: b.text.trim(), image: b.image ?? "", alt: b.alt ?? "",
      tag: cleanTag(b.tag ?? ""), comment: b.comment ?? "", created: now(),
    });
    if (b.now) background(publisher.tick());
    return c.json(postView(ctx, post(id)));
  });

  const editable = (p: PostRow) => {
    if (p.status === "published") throw new Oops("Пост уже вышел. Изменить его можно только в самом Threads", 409);
    if (p.status === "publishing" && store.account(p.accountId)?.status === "active") throw new Oops("Пост как раз уходит в Threads. Подождите минуту", 409);
    return p;
  };

  api.patch("/posts/:id", async (c) => {
    const p = editable(post(c.req.param("id"))), b = PostBody.parse(await c.req.json());
    const text = (b.text ?? p.text).trim(), image = b.image ?? p.image, comment = b.comment ?? p.comment;
    checkText(text, image, comment);
    checkImage(b.image);
    const at = b.day && b.time ? moment(b.day, b.time) : undefined;
    if (p.status !== "review" && p.status !== "scheduled" && at === undefined && b.text === undefined) throw new Oops("Выберите новое время");
    const status = p.status === "review" || at === undefined ? p.status : "scheduled";
    store.update("posts", p.id, { text, image, comment, alt: b.alt, tag: b.tag === undefined ? undefined : cleanTag(b.tag), at, status, attempts: 0, error: at === undefined ? p.error : "" });
    store.run("UPDATE posts SET containerId = NULL, nextTry = NULL, touched = 1 WHERE id = ?", p.id);
    return c.json(postView(ctx, post(p.id)));
  });

  const send = (p: PostRow, at: number) => {
    store.run("UPDATE posts SET status = 'scheduled', at = ?, attempts = 0, nextTry = NULL, error = '', containerId = NULL, touched = 1 WHERE id = ?", at, p.id);
    if (at <= now()) background(publisher.tick());
    return postView(ctx, post(p.id));
  };
  api.post("/posts/:id/approve", (c) => {
    const p = editable(post(c.req.param("id")));
    if (p.status !== "review") throw new Oops("Этот пост уже одобрен", 409);
    return c.json(send(p, Math.max(p.at, now())));
  });
  api.post("/posts/:id/now", (c) => c.json(send(editable(post(c.req.param("id"))), now())));
  api.post("/posts/approve", async (c) => {
    const { ids } = z.object({ ids: z.array(z.number()).max(500) }).parse(await c.req.json());
    let done = 0;
    for (const id of ids) {
      const p = store.post(id);
      if (p?.status === "review") { send(p, Math.max(p.at, now())); done++; }
    }
    return c.json({ done });
  });
  // место в расписании остаётся занятым, чтобы автопилот не написал сюда новый пост
  api.delete("/posts/:id", (c) => {
    const p = editable(post(c.req.param("id")));
    store.run("UPDATE posts SET hidden = 1 WHERE id = ?", p.id);
    return c.json({ ok: true });
  });

  // ——— Claude ———
  const picture = async (name: string | undefined): Promise<Picture | undefined> => {
    const file = name ? await readMedia(ctx, name) : null;
    return file && file.type !== "image/webp" ? { type: file.type as Picture["type"], data: file.bytes.toString("base64") } : undefined;
  };
  api.post("/ai/write", async (c) => {
    const b = z.object({ accountId: z.number(), topic: short(1000), image: short(80).optional(), previous: short(1000).optional() }).parse(await c.req.json());
    const a = account(b.accountId);
    if (!b.topic && !a.topic) throw new Oops("Напишите, о чём пост");
    return c.json(await writer.one(a, b.topic, recentTexts(ctx, a.id), { picture: await picture(b.image), previous: b.previous }));
  });
  api.post("/ai/ideas", async (c) => {
    const a = account(z.object({ accountId: z.number() }).parse(await c.req.json()).accountId);
    if (!a.topic) throw new Oops("Сначала напишите в карточке аккаунта, о чём он");
    return c.json(await writer.ideas(a, recentTexts(ctx, a.id)));
  });
  api.post("/ai/persona", async (c) => {
    const b = z.object({ topic: short(1000).min(1, "Напишите, о чём будет аккаунт"), lang: short(40).optional() }).parse(await c.req.json());
    return c.json(await writer.persona(b.topic, b.lang || "русский"));
  });
  api.post("/autopilot/fill", (c) => {
    if (!settings.pilot) throw new Oops("Автопилот выключен. Сначала включите его");
    const ready = store.all<AccountRow>("SELECT * FROM accounts WHERE status = 'active' AND paused = 0 AND autopilot = 1 AND topic != ''");
    if (!ready.length) throw new Oops("Ни у одного аккаунта автопилот не включён. Включите его в карточке аккаунта");
    const empty = ready.filter((a) => autopilot.slots(a).length);
    autopilot.wake();
    background((async () => { for (const a of empty) await autopilot.fill(a.id); })());
    return c.json({ accounts: empty.length });
  });

  // ——— ответы ———
  const WITH_POST = "SELECT r.*, p.text AS postText FROM replies r LEFT JOIN posts p ON p.id = r.postId";
  api.get("/replies", (c) => c.json(store.all<ReplyRow & { postText: string | null }>(
    `${WITH_POST} WHERE r.status IN ('new', 'failed', 'sending') OR r.at > ? ORDER BY r.status IN ('new', 'failed') DESC, r.at DESC LIMIT 200`, now() - 3 * 86_400_000).map(replyView)));
  const reply = (id: string) => {
    const r = store.get<ReplyRow & { postText: string | null }>(`${WITH_POST} WHERE r.id = ?`, id);
    if (!r) throw new Oops("Этого комментария уже нет", 404);
    return r;
  };
  api.post("/replies/:id/draft", async (c) => {
    const r = reply(c.req.param("id")), { mood } = z.object({ mood: short(30).optional() }).parse(await c.req.json());
    const draft = await writer.reply(account(r.accountId), r.postText ?? "", r, mood);
    store.update("replies", r.id, { draft });
    return c.json(replyView(reply(r.id)));
  });
  api.post("/replies/:id/send", async (c) => {
    const r = reply(c.req.param("id")), { text } = z.object({ text: z.string().trim().min(1, "Напишите ответ").max(2000) }).parse(await c.req.json());
    const problem = textProblem(text);
    if (problem) throw new Oops(problem.replace(/^Текст/, "Ответ"));
    if (r.status === "sending" || r.status === "answered") throw new Oops("Ответ уже отправлен", 409);
    if (store.account(r.accountId)?.status !== "active") throw new Oops("Аккаунт отключён. Подключите его и отправьте ещё раз");
    store.run("UPDATE replies SET status = 'sending', sent = ?, attempts = 0, nextTry = NULL, containerId = NULL, error = '' WHERE id = ?", text, r.id);
    background(publisher.tick());
    return c.json(replyView(reply(r.id)));
  });
  api.post("/replies/:id/skip", (c) => {
    store.run("UPDATE replies SET status = 'skipped' WHERE id = ? AND status IN ('new', 'failed')", c.req.param("id"));
    return c.json(replyView(reply(c.req.param("id"))));
  });
  api.post("/replies/:id/restore", (c) => {
    store.run("UPDATE replies SET status = 'new' WHERE id = ? AND status = 'skipped'", c.req.param("id"));
    return c.json(replyView(reply(c.req.param("id"))));
  });

  // ——— картинки ———
  api.post("/media", bodyLimit({ maxSize: IMAGE_LIMIT + 1024, onError: (c) => c.json({ error: "Картинка больше 8 МБ, Threads её не примет" }, 413) }), async (c) => {
    const saved = await saveImage(ctx, new Uint8Array(await c.req.arrayBuffer()));
    if ("problem" in saved) throw new Oops(saved.problem);
    return c.json(saved);
  });

  return api;
}
