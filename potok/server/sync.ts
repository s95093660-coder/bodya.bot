/** Забирает из Threads цифры, комментарии и свежие профили, продлевает доступ. */
import { pool, stopIfNeeded, tokenOf, type Ctx } from "./ctx.ts";
import { saveAvatar } from "./media.ts";
import type { AccountRow, PostRow } from "./store.ts";
import { ThreadsError } from "./threads.ts";
import { addDays, dayOf, toMs } from "./time.ts";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const HISTORY = 14;

export class Sync {
  readonly #ctx: Ctx;
  #busy = false;

  constructor(ctx: Ctx) { this.#ctx = ctx; }

  async tick(): Promise<void> {
    if (this.#busy) return;
    this.#busy = true;
    try {
      const now = this.#ctx.now();
      const list = this.#ctx.store.all<AccountRow>("SELECT * FROM accounts WHERE status = 'active'");
      await pool(list, 4, async (a) => {
        if ((a.tokenRefreshed ?? 0) < now - 7 * DAY) await this.#safe(a, () => this.#refresh(a));
        if ((a.synced ?? 0) < now - HOUR) await this.#safe(a, () => this.numbers(a));
        if ((a.repliesSynced ?? 0) < now - 10 * MIN) await this.#safe(a, () => this.comments(a));
      });
      this.#cleanup(now);
    } finally {
      this.#busy = false;
    }
  }

  async #safe(a: AccountRow, work: () => Promise<void>) {
    try {
      await work();
    } catch (e) {
      if (!stopIfNeeded(this.#ctx, a.id, e) && !(e instanceof ThreadsError)) console.error(`Обновление @${a.username}:`, e);
    }
  }

  async #refresh(a: AccountRow) {
    const { store, vault, threads, now } = this.#ctx;
    const { token, expiresIn } = await threads.refresh(tokenOf(this.#ctx, a));
    a.token = vault.seal(token);
    store.update("accounts", a.id, { token: a.token, tokenExpires: now() + expiresIn * 1000, tokenRefreshed: now() });
  }

  async profile(a: AccountRow) {
    const { store, threads } = this.#ctx;
    const me = await threads.me(tokenOf(this.#ctx, a));
    const avatar = me.picture ? await saveAvatar(this.#ctx, me.picture, a.avatar) : a.avatar;
    store.update("accounts", a.id, { username: me.username, name: me.name, bio: me.bio, avatar });
  }

  async numbers(a: AccountRow) {
    const { store, threads, settings, now } = this.#ctx, tz = settings.tz;
    const token = tokenOf(this.#ctx, a), user = a.threadsId!, today = dayOf(now(), tz);
    await this.profile(a);
    const followers = await threads.followers(user, token);
    if (followers !== null) store.update("accounts", a.id, { followers });
    // сегодня и вчера обновляем каждый раз, более старые дни добираем один раз
    const known = new Set(store.all<{ day: string }>("SELECT day FROM days WHERE accountId = ? AND views IS NOT NULL AND day < ?", a.id, addDays(today, -1)).map((r) => r.day));
    for (let i = 0; i < HISTORY; i++) {
      const day = addDays(today, -i);
      if (i > 1 && known.has(day)) continue;
      const since = Math.floor(toMs(day, "00:00", tz) / 1000), until = Math.min(Math.floor(now() / 1000), Math.floor(toMs(addDays(day, 1), "00:00", tz) / 1000));
      const n = await threads.profileNumbers(user, token, since, until);
      store.run(`INSERT INTO days (accountId, day, views, clicks) VALUES (?, ?, ?, ?)
                 ON CONFLICT (accountId, day) DO UPDATE SET views = excluded.views, clicks = excluded.clicks`, a.id, day, n.views, n.clicks);
    }
    if (followers !== null) store.run("UPDATE days SET followers = ? WHERE accountId = ? AND day = ?", followers, a.id, today);
    const posts = store.all<PostRow>(
      `SELECT * FROM posts WHERE accountId = ? AND status = 'published' AND hidden = 0 AND mediaId IS NOT NULL
         AND (published > ? OR (published > ? AND coalesce(synced, 0) < ?)) ORDER BY published DESC LIMIT 60`, a.id, now() - 7 * DAY, now() - 30 * DAY, now() - DAY);
    for (const p of posts) {
      try {
        const n = await threads.postNumbers(p.mediaId!, token);
        store.update("posts", p.id, { views: n.views, likes: n.likes, replies: n.replies, reposts: (n.reposts ?? 0) + (n.quotes ?? 0), synced: now() });
      } catch (e) {
        if (!(e instanceof ThreadsError) || e.kind !== "rejected") throw e; // пост удалили в самом Threads: остальные посчитаем
      }
    }
    store.update("accounts", a.id, { synced: now() });
  }

  async comments(a: AccountRow) {
    const { store, threads, now } = this.#ctx, token = tokenOf(this.#ctx, a);
    const posts = store.all<PostRow>(
      "SELECT * FROM posts WHERE accountId = ? AND status = 'published' AND hidden = 0 AND mediaId IS NOT NULL AND published > ? ORDER BY published DESC LIMIT 30", a.id, now() - 14 * DAY);
    for (const p of posts) {
      let list;
      try {
        list = await threads.replies(p.mediaId!, token);
      } catch (e) {
        if (e instanceof ThreadsError && e.kind === "rejected") continue;
        throw e;
      }
      for (const r of list) {
        if (r.mine || !r.text) continue;
        store.run(`INSERT INTO replies (id, accountId, postId, username, text, at, permalink, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT (id) DO UPDATE SET text = excluded.text`, r.id, a.id, p.id, r.username, r.text, r.at, r.permalink, r.replied ? "answered" : "new");
        // ответили прямо в Threads: здесь отвечать уже не нужно
        if (r.replied) store.run("UPDATE replies SET status = 'answered' WHERE id = ? AND status = 'new'", r.id);
      }
    }
    store.update("accounts", a.id, { repliesSynced: now() });
  }

  #cleanup(now: number) {
    const { store } = this.#ctx;
    store.run("DELETE FROM tickets WHERE expires < ?", now);
    store.run("DELETE FROM events WHERE at < ?", now - 60 * DAY);
  }
}
