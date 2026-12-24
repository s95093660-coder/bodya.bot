/** Выкладывает посты, первые комментарии и ответы. Переживает перезапуск на любом шаге и не публикует дважды. */
import { note, pool, stopIfNeeded, tokenOf, type Ctx } from "./ctx.ts";
import type { PostRow, ReplyRow } from "./store.ts";
import { ThreadsError } from "./threads.ts";

const SEC = 1000, MIN = 60 * SEC;
const RETRY = [1, 2, 5, 10, 20].map((m) => m * MIN);
/** Позже этого пост сам не выйдет: лучше перенести, чем выложить невпопад. */
export const LATE = 3 * 60 * MIN;
/** Пауза между просроченными постами одного аккаунта, чтобы после простоя они не вышли пачкой. */
const GAP = 10 * MIN;
const PATIENCE = 5 * MIN;

type Work = { attempts: number; nextTry: number | null };

export class Publisher {
  readonly #ctx: Ctx;
  #busy = false;

  constructor(ctx: Ctx) { this.#ctx = ctx; }

  async tick(): Promise<void> {
    if (this.#busy) return;
    this.#busy = true;
    try {
      const { store, settings } = this.#ctx;
      this.#expire();
      const now = this.#ctx.now();
      if (settings.pilot) {
        const due = store.all<PostRow>(
          `SELECT p.* FROM posts p JOIN accounts a ON a.id = p.accountId
           WHERE p.hidden = 0 AND p.status IN ('scheduled', 'publishing') AND p.at <= ? AND (p.nextTry IS NULL OR p.nextTry <= ?)
             AND a.status = 'active' AND a.paused = 0
           ORDER BY p.status = 'publishing' DESC, p.at`, now, now);
        const first = new Map<number, PostRow>();
        for (const p of due) if (!first.has(p.accountId) && !this.#tooSoon(p, now)) first.set(p.accountId, p);
        await pool([...first.values()], 6, (p) => this.#post(p));
        await pool(store.all<PostRow>(
          `SELECT p.* FROM posts p JOIN accounts a ON a.id = p.accountId
           WHERE p.hidden = 0 AND p.status = 'published' AND p.commentState = 'pending' AND (p.nextTry IS NULL OR p.nextTry <= ?)
             AND a.status = 'active' AND a.paused = 0`, now), 6, (p) => this.#comment(p));
      }
      // ответы человек отправляет сам, поэтому выключатель автопилота их не держит
      await pool(store.all<ReplyRow>(
        `SELECT r.* FROM replies r JOIN accounts a ON a.id = r.accountId
         WHERE r.status = 'sending' AND (r.nextTry IS NULL OR r.nextTry <= ?) AND a.status = 'active'`, now), 4, (r) => this.#reply(r));
    } finally {
      this.#busy = false;
    }
  }

  #tooSoon(p: PostRow, now: number): boolean {
    if (p.status === "publishing" || now - p.at < 5 * MIN) return false;
    const last = this.#ctx.store.get<{ t: number | null }>("SELECT max(published) AS t FROM posts WHERE accountId = ?", p.accountId)?.t;
    return Boolean(last && now - last < GAP);
  }

  /** Посты, время которых давно прошло, больше не ждут. */
  #expire() {
    const { store, settings } = this.#ctx, now = this.#ctx.now();
    const old = store.all<PostRow & { accStatus: string; paused: number }>(
      `SELECT p.*, a.status AS accStatus, a.paused AS paused FROM posts p JOIN accounts a ON a.id = p.accountId
       WHERE p.hidden = 0 AND p.at < ? AND (p.status IN ('scheduled', 'review') OR (p.status = 'publishing' AND p.containerId IS NULL))`, now - LATE);
    for (const p of old) {
      const own = p.status === "review" ? "Вы не успели его одобрить" : !settings.pilot ? "Автопилот был выключен" : p.paused ? "Аккаунт был на паузе" : "";
      const error = own || (p.accStatus === "active" ? p.error || "Сайт не работал, когда пришло время поста" : "Аккаунт был отключён, когда пришло время поста");
      store.update("posts", p.id, { status: own ? "skipped" : "failed", error, nextTry: null });
      note(this.#ctx, own ? "skipped" : "failed", error, p.accountId);
    }
  }

  async #post(p: PostRow) {
    const { store, threads, settings, now } = this.#ctx;
    const save = (row: Partial<PostRow>) => { store.update("posts", p.id, row); Object.assign(p, row); };
    const fail = (error: string) => { save({ status: "failed", error, nextTry: null, containerId: null }); note(this.#ctx, "failed", error, p.accountId); };
    try {
      const account = store.account(p.accountId)!;
      const token = tokenOf(this.#ctx, account), user = account.threadsId!;
      const late = now() - p.at > LATE;
      save({ status: "publishing" });

      if (!p.containerId) {
        if (late) return fail("Сайт не работал, когда пришло время поста");
        if (p.image && !settings.urlOpen) return fail("Threads не сможет забрать картинку: сайт не виден из интернета. Уберите картинку или запустите сайт на хостинге");
        const containerId = await threads.prepare(user, token, {
          text: p.text, imageUrl: p.image ? `${settings.url}/media/${p.image}` : undefined, alt: p.alt, tag: p.tag,
          aiLabel: settings.aiLabel && p.source === "ai",
        });
        save({ containerId, containerAt: now() });
        if (p.image) return save({ nextTry: now() + 10 * SEC });
      }

      const { status, problem } = await threads.progress(p.containerId!, token);
      if (status === "ERROR") return fail(problem);
      if (status === "EXPIRED") return late ? fail("Сайт не работал, когда пришло время поста") : save({ containerId: null, nextTry: null });
      if (status === "IN_PROGRESS") {
        if (now() - (p.containerAt ?? 0) < PATIENCE) return save({ nextTry: now() + 20 * SEC });
        save({ containerId: null });
        throw new ThreadsError("temporary", "Threads слишком долго готовит пост");
      }
      if (late && status !== "PUBLISHED") return fail("Сайт не работал, когда пришло время поста");

      const mediaId = await threads.publish(user, token, p.containerId!);
      save({ status: "published", mediaId, published: now(), error: "", attempts: 0, nextTry: null, commentState: p.comment ? "pending" : "" });
      note(this.#ctx, "published", p.text.slice(0, 120), p.accountId);
      save({ permalink: await threads.permalink(mediaId, token).catch(() => "") });
    } catch (e) {
      const again = this.#again(p, e, p.accountId);
      // если заготовка уже есть, пост мог успеть выйти: после переподключения сначала спросим об этом Threads
      if (again === "stopped") save({ status: p.containerId ? "publishing" : "scheduled", nextTry: null });
      else if (typeof again === "string") fail(again);
      else save(again);
    }
  }

  async #comment(p: PostRow) {
    const { store, threads } = this.#ctx;
    try {
      const account = store.account(p.accountId)!, token = tokenOf(this.#ctx, account);
      let box = p.commentContainer;
      if (!box) {
        box = await threads.prepare(account.threadsId!, token, { text: p.comment, replyTo: p.mediaId! });
        store.update("posts", p.id, { commentContainer: box });
      }
      await threads.publish(account.threadsId!, token, box);
      store.update("posts", p.id, { commentState: "done", commentError: "", attempts: 0, nextTry: null });
    } catch (e) {
      const again = this.#again(p, e, p.accountId);
      if (again === "stopped") return;
      if (typeof again === "string") {
        store.update("posts", p.id, { commentState: "failed", commentError: again, nextTry: null });
        note(this.#ctx, "failed", `Комментарий со ссылкой не вышел: ${again}`, p.accountId);
      } else store.update("posts", p.id, { attempts: again.attempts, nextTry: again.nextTry, commentError: again.error });
    }
  }

  async #reply(r: ReplyRow) {
    const { store, threads, now } = this.#ctx;
    try {
      const account = store.account(r.accountId)!, token = tokenOf(this.#ctx, account);
      let box = r.containerId;
      if (!box) {
        box = await threads.prepare(account.threadsId!, token, { text: r.sent, replyTo: r.id });
        store.update("replies", r.id, { containerId: box });
      }
      await threads.publish(account.threadsId!, token, box);
      store.update("replies", r.id, { status: "answered", answered: now(), error: "", nextTry: null });
    } catch (e) {
      const again = this.#again(r, e, r.accountId);
      if (again === "stopped") return;
      if (typeof again === "string") store.update("replies", r.id, { status: "failed", error: again, nextTry: null, containerId: null });
      else store.update("replies", r.id, again);
    }
  }

  /** Решает, что делать после ошибки: ждать следующей попытки, сдаться с объяснением или остановить аккаунт. */
  #again(work: Work, e: unknown, accountId: number): (Work & { error: string }) | string {
    if (stopIfNeeded(this.#ctx, accountId, e)) return "stopped";
    const now = this.#ctx.now();
    if (!(e instanceof ThreadsError)) {
      console.error("Сбой при публикации:", e);
      e = new ThreadsError("temporary", "Сбой на сайте");
    }
    const { kind, message } = e as ThreadsError;
    if (kind === "rejected") return message;
    if (kind === "limit") return { attempts: work.attempts, nextTry: now + 15 * MIN, error: message };
    const wait = RETRY[work.attempts];
    return wait === undefined ? `${message}. Не вышло и с ${RETRY.length + 1}-й попытки` : { attempts: work.attempts + 1, nextTry: now + wait, error: message };
  }
}
