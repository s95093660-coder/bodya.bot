/** Превращает строки базы в то, что показывает страница. */
import { rampDay } from "../shared/rules.ts";
import type { Account, DayPoint, Post, Reply, SetupInfo, State, Stats } from "../shared/types.ts";
import type { Autopilot } from "./autopilot.ts";
import type { Ctx } from "./ctx.ts";
import { LATE } from "./publisher.ts";
import type { AccountRow, PostRow, ReplyRow } from "./store.ts";
import { addDays, dayOf, hourOf, timeOf, toMs, weekdayOf } from "./time.ts";
import { monthSpend } from "./writer.ts";

const DAY = 86_400_000;

export function accountViews(ctx: Ctx, rows: AccountRow[]): Account[] {
  const { store, settings, now } = ctx, today = dayOf(now(), settings.tz), from = addDays(today, -7);
  const days = store.all<{ accountId: number; day: string; views: number | null; clicks: number | null; followers: number | null }>("SELECT * FROM days WHERE day >= ? ORDER BY day", from);
  return rows.map((a) => {
    const mine = days.filter((d) => d.accountId === a.id), week = mine.filter((d) => d.day > from);
    const before = mine.find((d) => d.followers !== null)?.followers ?? null;
    return {
      id: a.id, status: a.status, reason: a.reason, username: a.username, name: a.name, bio: a.bio, avatar: a.avatar, color: a.color,
      topic: a.topic, audience: a.audience, tones: JSON.parse(a.tones), facts: a.facts, avoid: a.avoid, lang: a.lang,
      link: a.link, linkMode: a.linkMode, cta: a.cta, times: JSON.parse(a.times), autopilot: Boolean(a.autopilot), mode: a.mode, paused: Boolean(a.paused),
      rampStart: a.rampStart, rampDay: rampDay(a.rampStart, today), followers: a.followers,
      followersWeek: a.followers !== null && before !== null ? a.followers - before : null,
      viewsWeek: week.reduce((s, d) => s + (d.views ?? 0), 0), clicksWeek: week.reduce((s, d) => s + (d.clicks ?? 0), 0),
      spark: Array.from({ length: 7 }, (_, i) => mine.find((d) => d.day === addDays(today, i - 6))?.views ?? 0),
      tokenExpires: a.tokenExpires, connected: a.connected,
    };
  });
}

export function postView(ctx: Ctx, p: PostRow): Post {
  const { tz } = ctx.settings;
  return {
    id: p.id, accountId: p.accountId, status: p.status, at: p.at, day: dayOf(p.at, tz), time: timeOf(p.at, tz), source: p.source, topic: p.topic,
    text: p.text, image: p.image, alt: p.alt, tag: p.tag, comment: p.comment, commentError: p.commentState === "failed" ? p.commentError : "",
    permalink: p.permalink, error: p.error, published: p.published, views: p.views, likes: p.likes, replies: p.replies, reposts: p.reposts,
  };
}

export function replyView(r: ReplyRow & { postText?: string | null }): Reply {
  return {
    id: r.id, accountId: r.accountId, postId: r.postId, postText: r.postText ?? "", permalink: r.permalink, username: r.username, text: r.text,
    at: r.at, status: r.status, draft: r.draft, sent: r.sent, error: r.error,
  };
}

export function stateView(ctx: Ctx, pilot: Autopilot): State {
  const { store, settings, cfg } = ctx, now = ctx.now(), tz = settings.tz;
  const n = (sql: string, ...args: number[]) => store.get<{ n: number }>(sql, ...args)!.n;
  const next = settings.pilot
    ? store.get<{ at: number }>(`SELECT p.at FROM posts p JOIN accounts a ON a.id = p.accountId WHERE p.hidden = 0 AND p.status = 'scheduled' AND p.at > ?
        AND a.status = 'active' AND a.paused = 0 ORDER BY p.at LIMIT 1`, now) : undefined;
  const month = monthSpend(store, now);
  return {
    demo: cfg.demo, tz, today: dayOf(now, tz), time: timeOf(now, tz), now, pilot: settings.pilot,
    setup: { threads: settings.hasThreads, claude: cfg.demo || Boolean(settings.claudeKey), url: settings.url, urlOpen: settings.urlOpen, noDisk: cfg.noDisk },
    counters: {
      review: n("SELECT count(*) AS n FROM posts WHERE hidden = 0 AND status = 'review' AND at > ?", now - LATE),
      failed: n("SELECT count(*) AS n FROM posts WHERE hidden = 0 AND status = 'failed' AND at > ?", now - 3 * DAY),
      replies: n("SELECT count(*) AS n FROM replies WHERE status IN ('new', 'failed')"),
    },
    next: next ? { day: dayOf(next.at, tz), time: timeOf(next.at, tz) } : null,
    spend: { month, budget: settings.budget, stopped: month >= settings.budget },
    writing: pilot.working, writeError: pilot.error,
    accounts: accountViews(ctx, store.all<AccountRow>("SELECT * FROM accounts ORDER BY status = 'draft', id")),
  };
}

export function setupView(ctx: Ctx): SetupInfo {
  const { settings, cfg, store } = ctx;
  return {
    url: settings.url, urlFixed: Boolean(cfg.publicUrl), urlOpen: settings.urlOpen, redirect: settings.redirect,
    uninstall: `${settings.url}/auth/threads/uninstall`, remove: `${settings.url}/auth/threads/delete`, slash: settings.slash,
    appId: settings.appId, appFixed: Boolean(cfg.appId && cfg.appSecret), threads: settings.hasThreads,
    claude: cfg.demo || Boolean(settings.claudeKey), claudeFixed: Boolean(cfg.claudeKey), tz: settings.tz, model: settings.model, budget: settings.budget,
    aiLabel: settings.aiLabel, spent: monthSpend(store, ctx.now()),
  };
}

function points(ctx: Ctx, from: string, length: number): DayPoint[] {
  const rows = ctx.store.all<{ day: string; views: number | null; clicks: number | null }>(
    "SELECT day, sum(views) AS views, sum(clicks) AS clicks FROM days WHERE day >= ? AND day < ? GROUP BY day", from, addDays(from, length));
  const follows = ctx.store.all<{ accountId: number; day: string; followers: number }>(
    "SELECT accountId, day, followers FROM days WHERE followers IS NOT NULL AND day < ? ORDER BY day", addDays(from, length));
  return Array.from({ length }, (_, i) => {
    const day = addDays(from, i), row = rows.find((r) => r.day === day);
    // прирост считаем только по аккаунтам, у которых есть с чем сравнить: иначе новый аккаунт дал бы ложный скачок
    let gain = 0;
    for (const f of follows) {
      if (f.day !== day) continue;
      const prev = follows.filter((x) => x.accountId === f.accountId && x.day < day).at(-1);
      if (prev) gain += f.followers - prev.followers;
    }
    return { day, views: row?.views ?? 0, clicks: row?.clicks ?? 0, followers: gain };
  });
}

export function statsView(ctx: Ctx): Stats {
  const { store, settings, now } = ctx, tz = settings.tz, today = dayOf(now(), tz), from = addDays(today, -6), prev = addDays(today, -13);
  const heat = new Map<string, { views: number; posts: number }>();
  const measured = store.all<PostRow>("SELECT * FROM posts WHERE hidden = 0 AND status = 'published' AND views IS NOT NULL AND published > ?", now() - 60 * DAY);
  for (const p of measured) {
    const key = `${weekdayOf(dayOf(p.published!, tz))}:${Math.floor(hourOf(p.published!, tz) / 2) * 2}`, cell = heat.get(key) ?? { views: 0, posts: 0 };
    heat.set(key, { views: cell.views + p.views!, posts: cell.posts + 1 });
  }
  return {
    from, to: today, days: points(ctx, from, 7), prev: points(ctx, prev, 7),
    clicks: store.all("SELECT accountId, sum(clicks) AS clicks FROM days WHERE day >= ? GROUP BY accountId ORDER BY clicks DESC", from),
    best: store.all<PostRow>("SELECT * FROM posts WHERE hidden = 0 AND status = 'published' AND views > 0 AND published >= ? ORDER BY views DESC LIMIT 4", toMs(from, "00:00", tz)).map((p) => postView(ctx, p)),
    heat: [...heat].map(([key, v]) => { const [weekday, hour] = key.split(":").map(Number); return { weekday: weekday!, hour: hour!, views: Math.round(v.views / v.posts), posts: v.posts }; }),
    posts: measured.length,
  };
}
