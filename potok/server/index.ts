import { serve } from "@hono/node-server";
import { assemble } from "./boot.ts";
import { loadConfig, MIN_PASSWORD, type Config } from "./config.ts";
import { dayOf, toMs } from "./time.ts";

async function build(cfg: Config) {
  if (!cfg.demo) return assemble(cfg);
  const { FakeThreads, APP_ID, APP_SECRET } = await import("./demo/fake-threads.ts");
  const { DemoWriter } = await import("./demo/writer.ts");
  const { seed } = await import("./demo/seed.ts");
  // в учебном режиме на часах всегда середина дня: видно и вышедшие посты, и запланированные
  const start = Date.now(), noon = toMs(dayOf(start, "Europe/Moscow"), "14:20", "Europe/Moscow") - start;
  const now = () => Date.now() + noon;
  const fake = new FakeThreads(now);
  const site = assemble(
    { ...cfg, graph: "http://threads.demo", authorize: "/_threads/oauth/authorize", appId: APP_ID, appSecret: APP_SECRET },
    { now, threadsFetch: fake.fetch, database: ":memory:", ...(cfg.claudeKey ? {} : { writer: new DemoWriter() }) },
  );
  await seed(site.ctx, fake);
  await site.loops.sync.tick();
  const app = new (await import("hono")).Hono();
  app.route("/_threads", fake.app);
  app.route("/", site.app);
  return { ...site, app };
}

const cfg = loadConfig();
const { app, loops, ctx } = await build(cfg);

/** Повторяет работу по кругу. Сбой одного круга не останавливает следующие. */
const timers = ([[15, () => loops.publisher.tick()], [60, () => loops.autopilot.tick()], [60, () => loops.sync.tick()]] as const).map(([seconds, work]) => {
  const run = () => void work().catch((e) => console.error("Сбой в фоне:", e));
  setTimeout(run, 2000);
  return setInterval(run, seconds * 1000);
});

const server = serve({ fetch: app.fetch, port: cfg.port, hostname: "0.0.0.0" }, ({ port }) => {
  console.log(`Поток запущен: http://localhost:${port}${cfg.demo ? " (учебный режим, аккаунты придуманы)" : ""}`);
  if (cfg.password.length < MIN_PASSWORD) console.log(`Сайт закрыт: задайте переменную APP_PASSWORD, не короче ${MIN_PASSWORD} знаков`);
});

let leaving = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    if (leaving) return;
    leaving = true;
    timers.forEach(clearInterval);
    // даём начатой публикации несколько секунд, чтобы записать ответ Threads
    server.close(() => { ctx.store.close(); process.exit(0); });
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
