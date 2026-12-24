import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble, type Parts } from "../server/boot.ts";
import { loadConfig } from "../server/config.ts";
import { APP_ID, APP_SECRET, FakeThreads, type FakeUser } from "../server/demo/fake-threads.ts";
import type { AccountRow, PostRow } from "../server/store.ts";
import { attach } from "../server/oauth.ts";
import type { BatchPost, SlotTask, Writer } from "../server/writer.ts";

export const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Среда, 10:00 по Москве. */
export const START = Date.parse("2027-01-13T07:00:00Z");
export const PASSWORD = "очень-длинный-пароль";

export class StubWriter implements Writer {
  calls: { slots: SlotTask[]; recent: string[] }[] = [];
  n = 0;
  problem: Error | null = null;
  change: (p: BatchPost) => BatchPost = (p) => p;
  async batch(_: AccountRow, slots: SlotTask[], recent: string[]) {
    this.calls.push({ slots, recent });
    if (this.problem) throw this.problem;
    return slots.map((s) => this.change({ n: s.n, text: `Пост номер ${++this.n}`, tag: "тема", alt: "", invite: s.invite ? "Загляните" : "" }));
  }
  async one() { return { text: `Один пост ${++this.n}`, tag: "", alt: "" }; }
  async reply() { return "Спасибо!"; }
  async persona() { return []; }
  async ideas() { return ["раз", "два", "три"]; }
  async check() {}
}

export function makeSite(env: Record<string, string> = {}, parts: Parts = {}) {
  const clock = { t: START, tick(ms: number) { this.t += ms; } };
  const fake = new FakeThreads(() => clock.t);
  const writer = new StubWriter();
  const cfg = loadConfig({
    APP_PASSWORD: PASSWORD, PUBLIC_URL: "https://potok.example", DATA_DIR: mkdtempSync(join(tmpdir(), "potok-")),
    THREADS_APP_ID: APP_ID, THREADS_APP_SECRET: APP_SECRET, THREADS_GRAPH_URL: "http://threads.test", ...env,
  });
  const site = assemble(cfg, { now: () => clock.t, threadsFetch: fake.fetch, writer, database: ":memory:", site: "/нет", ...parts });
  const { store } = site.ctx;
  let cookie = "";

  const request = (path: string, init: RequestInit & { json?: unknown } = {}) => {
    const { json, ...rest } = init, headers = new Headers(rest.headers);
    if (cookie) headers.set("cookie", cookie);
    if (!headers.has("x-potok") && rest.method && rest.method !== "GET") headers.set("x-potok", "1");
    if (json !== undefined) headers.set("content-type", "application/json");
    return Promise.resolve(site.app.request(path, { ...rest, headers, ...(json === undefined ? {} : { body: JSON.stringify(json) }) }));
  };
  const call = async <T = any>(method: string, path: string, json?: unknown): Promise<T> => {
    const res = await request("/api" + path, { method, ...(json === undefined ? {} : { json }) });
    const body = await res.json() as T & { error?: string };
    if (!res.ok) throw new Error(`${res.status}: ${body.error}`);
    return body;
  };

  return {
    ...site, cfg, clock, fake, writer, request, call,
    async login(password = PASSWORD) {
      const res = await request("/api/login", { method: "POST", json: { password, tz: "Europe/Moscow" } });
      cookie = res.headers.get("set-cookie")?.split(";")[0] ?? "";
      return res;
    },
    /** Подключённый аккаунт без похода на страницу входа. */
    account(nick = "bodya", patch: Partial<AccountRow> = {}): { row: AccountRow; user: FakeUser } {
      const user = fake.addUser(nick);
      const row = attach(site.ctx, { id: user.id, username: nick, name: nick, bio: "", picture: "" }, fake.tokenFor(user), 60 * 86_400, null);
      // цифры и комментарии в этих проверках сами не подтягиваются
      store.update("accounts", row.id, { synced: clock.t, repliesSynced: clock.t, ...patch });
      return { row: store.account(row.id)!, user };
    },
    plan(accountId: number, patch: Partial<PostRow> = {}): number {
      return store.insert("posts", { accountId, status: "scheduled", at: clock.t, source: "me", text: "Привет", created: clock.t, ...patch });
    },
    post: (id: number) => store.get<PostRow>("SELECT * FROM posts WHERE id = ?", id)!,
    own: () => [...fake.posts.values()].filter((p) => p.user && !p.replyTo),
    async run(times = 1, step = 15_000) { for (let i = 0; i < times; i++) { await site.loops.publisher.tick(); clock.tick(step); } },
  };
}
