import { resolve } from "node:path";

export interface Config {
  port: number;
  dataDir: string;
  /** Адрес сайта снаружи. Пусто, если хостинг его не сообщил: тогда берём адрес, по которому зашёл хозяин. */
  publicUrl: string;
  password: string;
  secretKey: string;
  demo: boolean;
  graph: string;
  authorize: string;
  appId: string;
  appSecret: string;
  claudeKey: string;
  /** Railway запустил сайт без диска: всё, что на нём есть, пропадёт при следующем обновлении. */
  noDisk: boolean;
  /** Заголовок, в который хостинг сам пишет адрес посетителя. Из браузера его не подделать. */
  visitorHeader: string;
}

export const MIN_PASSWORD = 8;
export const DEMO_PASSWORD = "demo-potok";

const trim = (v: string | undefined) => (v ?? "").trim();
const bare = (v: string) => v.replace(/\/+$/, "");

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const host = trim(env.RAILWAY_PUBLIC_DOMAIN), demo = trim(env.DEMO) === "1";
  return {
    port: Number(env.PORT) || 8080,
    dataDir: resolve(trim(env.DATA_DIR) || trim(env.RAILWAY_VOLUME_MOUNT_PATH) || "data"),
    publicUrl: bare(trim(env.PUBLIC_URL) || trim(env.RENDER_EXTERNAL_URL) || (host && `https://${host}`)),
    password: trim(env.APP_PASSWORD) || (demo ? DEMO_PASSWORD : ""),
    secretKey: trim(env.SECRET_KEY),
    demo,
    graph: bare(trim(env.THREADS_GRAPH_URL) || "https://graph.threads.com"),
    authorize: trim(env.THREADS_AUTHORIZE_URL) || "https://threads.com/oauth/authorize",
    appId: trim(env.THREADS_APP_ID),
    appSecret: trim(env.THREADS_APP_SECRET),
    claudeKey: trim(env.ANTHROPIC_API_KEY),
    noDisk: Boolean(trim(env.RAILWAY_ENVIRONMENT_ID)) && !trim(env.RAILWAY_VOLUME_MOUNT_PATH) && !trim(env.DATA_DIR),
    visitorHeader: trim(env.RENDER) ? "cf-connecting-ip" : trim(env.RAILWAY_ENVIRONMENT_ID) ? "x-real-ip" : "",
  };
}
