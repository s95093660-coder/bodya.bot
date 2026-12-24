/** Собирает сайт из частей. Одинаково работает в жизни, в учебном режиме и в тестах. */
import { join } from "node:path";
import { createApp } from "./app.ts";
import { Autopilot } from "./autopilot.ts";
import type { Config } from "./config.ts";
import type { Ctx } from "./ctx.ts";
import { Publisher } from "./publisher.ts";
import { Settings } from "./settings.ts";
import { Store } from "./store.ts";
import { Sync } from "./sync.ts";
import { Threads, type Fetch } from "./threads.ts";
import { Vault } from "./vault.ts";
import { ClaudeWriter, type Writer } from "./writer.ts";

export interface Parts { now?: () => number; threadsFetch?: Fetch; writer?: Writer; database?: string; site?: string }

export function assemble(cfg: Config, parts: Parts = {}) {
  const now = parts.now ?? Date.now;
  const store = new Store(parts.database ?? join(cfg.dataDir, "potok.db"));
  const vault = Vault.open(cfg.dataDir, cfg.secretKey, cfg.password);
  const settings = new Settings(store, vault, cfg);
  const threads = new Threads(cfg.graph, cfg.authorize, parts.threadsFetch);
  const ctx: Ctx = { cfg, store, vault, settings, threads, now, writer: parts.writer ?? new ClaudeWriter(settings, store, now) };
  const loops = { publisher: new Publisher(ctx), autopilot: new Autopilot(ctx), sync: new Sync(ctx) };
  const app = createApp(ctx, loops, parts.site ?? join(import.meta.dirname, "..", "dist"));
  return { ctx, loops, app };
}
