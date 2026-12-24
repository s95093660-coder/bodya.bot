/** Наполняет учебный сайт: восемь аккаунтов, неделя постов вокруг сегодняшнего дня, комментарии. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { rampDay, timesFor } from "../../shared/rules.ts";
import type { Ctx } from "../ctx.ts";
import { saveImage } from "../media.ts";
import { addDays, dayOf, toMs } from "../time.ts";
import { ACCOUNTS, COMMENTS, POSTS, STRANGERS } from "./data.ts";
import type { FakeThreads } from "./fake-threads.ts";

const HOUR = 3_600_000;

export async function seed(ctx: Ctx, fake: FakeThreads): Promise<void> {
  const { store, vault, settings, now } = ctx, tz = settings.tz, today = dayOf(now(), tz);
  const pics = new Map<string, string>();
  for (const name of ["sunset", "clips", "chart", "road", "plate", "talk", "ui", "cup"]) {
    const saved = await saveImage(ctx, await readFile(join(import.meta.dirname, "pics", `${name}.jpg`)));
    if ("name" in saved) pics.set(name, saved.name);
  }
  const views = new Map<string, number>();
  fake.views = (p, t) => views.get(p.id) ?? Math.round((fake.users.get(p.user)?.followers ?? 10) * 0.5 * Math.min(1, (t - p.at) / (12 * HOUR)));

  const ids = ACCOUNTS.map((a, i) => {
    const user = fake.addUser(a.nick, { name: a.title, bio: a.about, followers: a.followers });
    const rampStart = a.ramp ? addDays(today, 1 - a.ramp) : null;
    const id = store.insert("accounts", {
      status: "active", threadsId: user.id, username: a.nick, name: a.title, bio: a.about, color: i, token: vault.seal(fake.tokenFor(user)),
      tokenExpires: now() + 55 * 24 * HOUR, tokenRefreshed: now(), topic: a.about, audience: a.who, tones: JSON.stringify(a.tones), facts: a.facts,
      link: a.link, times: JSON.stringify(a.times), autopilot: true, mode: a.mode, rampStart, created: now(), connected: now(),
    });
    for (let d = 14; d >= 1; d--) {
      if (a.ramp && d >= a.ramp) continue;
      store.insert("days", { accountId: id, day: addDays(today, -d), followers: Math.max(0, Math.round(a.followers - (a.plus / 7) * d * (d > 7 ? 0.93 : 1))) });
    }
    return { id, user, rampStart };
  });
  STRANGERS.forEach(([nick, name, followers]) => fake.login.push(fake.addUser(nick, { name, followers }).id));

  // раскладываем готовые тексты по расписанию каждого аккаунта: неделя назад и три дня вперёд
  ACCOUNTS.forEach((a, i) => {
    const { id, user, rampStart } = ids[i]!, texts = POSTS.filter((p) => p[0] === i);
    let n = 0;
    for (let d = -6; d <= 2; d++) {
      const day = addDays(today, d);
      if (rampStart && day < rampStart) continue;
      for (const time of timesFor(a.times, rampStart, day)) {
        const at = toMs(day, time, tz), t = texts[n % texts.length]!, again = n >= texts.length;
        if (again && d > 0) continue;
        n++;
        const out = at <= now(), image = pics.get(t[3]) ?? "";
        const row = { accountId: id, at, slot: `${day} ${time}`, source: "ai", text: t[2], image, tag: a.title.toLowerCase(), created: at - 30 * HOUR };
        if (!out) { store.insert("posts", { ...row, status: a.mode === "auto" ? "scheduled" : "review" }); continue; }
        const mediaId = String(18_000_000_000_000_000n + BigInt(id * 100_000 + n)), seen = Math.round((t[4] || a.followers * 0.35) * (0.6 + ((n * 37) % 60) / 100) * (again ? 0.35 : 1));
        fake.posts.set(mediaId, { id: mediaId, user: user.id, text: t[2], image, tag: "", replyTo: "", ai: false, at, by: a.nick });
        views.set(mediaId, seen);
        store.insert("posts", { ...row, status: "published", published: at, mediaId, permalink: `https://www.threads.com/@${a.nick}`, views: seen, likes: Math.round(seen * 0.06), replies: Math.round(seen * 0.008), reposts: Math.round(seen * 0.004) });
      }
    }
  });

  // один пост не вышел: так видно, как сайт объясняет причину
  const broken = store.get<{ id: number }>("SELECT id FROM posts WHERE accountId = ? AND status = 'scheduled' ORDER BY at LIMIT 1", ids[3]!.id);
  if (broken) store.update("posts", broken.id, { status: "failed", at: now() - 0.7 * HOUR, error: "Threads не смог скачать картинку с сайта" });

  COMMENTS.forEach(([i, by, text], n) => {
    const last = store.get<{ mediaId: string }>("SELECT mediaId FROM posts WHERE accountId = ? AND mediaId IS NOT NULL ORDER BY at DESC", ids[i]!.id);
    if (last) fake.addReply(last.mediaId, by, text, now() - (6 + n * n * 9) * 60_000);
  });
  for (const { id, rampStart } of ids) if (rampDay(rampStart, today)) for (const item of ["reply", "own"]) store.insert("checks", { accountId: id, day: today, item });
}
