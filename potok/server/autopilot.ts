/** Следит, чтобы у каждого аккаунта были готовые посты на несколько дней вперёд. */
import { LINK_MODES, RAMP_LINK_DAY, rampDay, RAMP_PLAN, pickTimes, TAG_LIMIT, textProblem, linksIn, type LinkMode } from "../shared/rules.ts";
import { note, type Ctx } from "./ctx.ts";
import type { AccountRow } from "./store.ts";
import { addDays, dayOf, humanDay, toMs } from "./time.ts";
import { WriterError, type SlotTask } from "./writer.ts";

const MIN = 60_000, HOUR = 60 * MIN;
const DAYS_AHEAD = 3;
/** Дописываем, когда пустое место ближе этого срока. Так один запрос к Claude закрывает сразу несколько дней. */
const REFILL = 36 * HOUR;
/** Ближе этого места не занимаем: посту нужно время, чтобы написаться и попасться на глаза. */
const LEAD = 20 * MIN;
const BATCH = 12;

interface Slot { key: string; day: string; time: string; at: number; link: boolean }

export class Autopilot {
  readonly #ctx: Ctx;
  readonly #waits = new Map<number, number>();
  #working = 0;
  #stopUntil = 0;
  error = "";

  constructor(ctx: Ctx) { this.#ctx = ctx; }

  get working() { return this.#working > 0; }

  /** Ключ или предел изменились: можно пробовать сразу. */
  wake() { this.#stopUntil = 0; this.#waits.clear(); this.error = ""; }

  /** Свободные места в расписании аккаунта на ближайшие дни. */
  slots(a: AccountRow): Slot[] {
    const { store, settings, now } = this.#ctx;
    const today = dayOf(now(), settings.tz), times = JSON.parse(a.times) as string[], out: Slot[] = [];
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const day = addDays(today, i), ramp = rampDay(a.rampStart, day);
      let list = [...new Set(times)].sort();
      if (ramp) {
        // в разгон свои посты хозяина тоже считаются: важен общий темп
        const own = store.get<{ n: number }>("SELECT count(*) AS n FROM posts WHERE accountId = ? AND hidden = 0 AND source = 'me' AND status != 'skipped' AND at >= ? AND at < ?",
          a.id, toMs(day, "00:00", settings.tz), toMs(addDays(day, 1), "00:00", settings.tz))!.n;
        list = pickTimes(list, RAMP_PLAN[ramp - 1]! - own);
      }
      list.forEach((time, n) => {
        const at = toMs(day, time, settings.tz);
        if (Number.isNaN(at) || at < now() + LEAD) return;
        const linkOk = Boolean(a.link) && a.linkMode !== "never" && !(ramp && ramp < RAMP_LINK_DAY);
        out.push({ key: `${day} ${time}`, day, time, at, link: linkOk && a.linkMode !== "comment-4" && n === list.length - 1 });
      });
    }
    const taken = new Set(store.all<{ slot: string }>("SELECT slot FROM posts WHERE accountId = ? AND slot >= ?", a.id, today).map((r) => r.slot));
    const free = out.filter((s) => !taken.has(s.key));
    if (a.linkMode === "comment-4" && a.link) {
      let since = store.all<{ comment: string }>("SELECT comment FROM posts WHERE accountId = ? AND source = 'ai' AND hidden = 0 ORDER BY at DESC LIMIT 3", a.id).findIndex((p) => p.comment);
      if (since < 0) since = 3;
      for (const s of free) {
        const ramp = rampDay(a.rampStart, s.day);
        if (since >= 3 && !(ramp && ramp < RAMP_LINK_DAY)) { s.link = true; since = 0; } else since++;
      }
    }
    return free;
  }

  async tick(): Promise<void> {
    if (this.#working || this.#ctx.now() < this.#stopUntil || !this.#ctx.settings.pilot) return;
    const ready = this.#ctx.store.all<AccountRow>("SELECT * FROM accounts WHERE status = 'active' AND paused = 0 AND autopilot = 1 AND topic != ''");
    for (const a of ready) {
      const now = this.#ctx.now();
      if (now < (this.#waits.get(a.id) ?? 0) || now < this.#stopUntil) continue;
      const free = this.slots(a);
      if (free.some((s) => s.at < now + REFILL)) await this.fill(a.id).catch(() => undefined);
    }
  }

  /** Пишет посты на все свободные места одного аккаунта. Возвращает, сколько написал. */
  async fill(accountId: number): Promise<number> {
    const { store, writer, now, settings } = this.#ctx;
    const a = store.account(accountId);
    if (!a) return 0;
    const free = this.slots(a).slice(0, BATCH);
    if (!free.length) return 0;
    this.#working++;
    try {
      const recent = recentTexts(this.#ctx, a.id);
      const tasks: SlotTask[] = free.map((s, i) => ({ n: i + 1, day: humanDay(s.day), time: s.time, invite: s.link && a.linkMode !== "post-daily" }));
      const written = await writer.batch(a, tasks, recent);
      const seen = new Set(recent.map(squash));
      let done = 0;
      for (const p of written) {
        const slot = free[p.n - 1];
        let text = p.text.trim();
        if (!slot || linksIn(text).length || seen.has(squash(text))) continue;
        if (slot.link && a.linkMode === "post-daily") text += `\n\n${a.link}`;
        if (textProblem(text)) continue;
        seen.add(squash(p.text));
        const invite = p.invite.trim() || "Подробнее по ссылке";
        const row = {
          accountId: a.id, status: a.mode === "auto" ? "scheduled" : "review", at: slot.at, slot: slot.key, source: "ai", text, tag: cleanTag(p.tag),
          comment: slot.link && a.linkMode !== "post-daily" ? `${invite}\n${a.link}` : "", created: now(),
        };
        // пока Claude писал, место мог занять другой проход
        if (store.run(`INSERT OR IGNORE INTO posts (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row))) done++;
      }
      this.error = "";
      if (done) note(this.#ctx, "written", `Claude написал постов: ${done}`, a.id);
      else {
        // ответ пришёл, но годных постов в нём нет: говорим об этом и пробуем позже
        this.error = "Claude не прислал подходящих постов. Сайт попробует ещё раз через полчаса";
        this.#waits.set(a.id, now() + 30 * MIN);
        note(this.#ctx, "ai", this.error, a.id);
      }
      return done;
    } catch (e) {
      const known = e instanceof WriterError ? e : new WriterError("temporary", "Не получилось написать посты");
      if (!(e instanceof WriterError)) console.error("Автопилот:", e);
      this.error = known.message;
      if (known.kind === "refused") this.#waits.set(a.id, now() + 12 * HOUR);
      else this.#stopUntil = now() + (known.kind === "temporary" ? 10 * MIN : settings.claudeKey ? HOUR : 5 * MIN);
      note(this.#ctx, "ai", known.message, a.id);
      throw known;
    } finally {
      this.#working--;
    }
  }
}

const squash = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const cleanTag = (t: string) => t.replace(/[.&#]/g, " ").replace(/\s+/g, " ").trim().slice(0, TAG_LIMIT);
export const isLinkMode = (v: string): v is LinkMode => v in LINK_MODES;

export function recentTexts(ctx: Ctx, accountId: number): string[] {
  return ctx.store.all<{ text: string }>("SELECT text FROM posts WHERE accountId = ? AND hidden = 0 ORDER BY at DESC LIMIT 40", accountId).map((r) => r.text);
}
