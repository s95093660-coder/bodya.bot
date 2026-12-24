import type { Config } from "./config.ts";
import type { Settings } from "./settings.ts";
import type { AccountRow, Store } from "./store.ts";
import { ThreadsError, type Threads } from "./threads.ts";
import type { Vault } from "./vault.ts";
import type { Writer } from "./writer.ts";

export interface Ctx {
  cfg: Config;
  store: Store;
  vault: Vault;
  settings: Settings;
  threads: Threads;
  writer: Writer;
  now: () => number;
}

export function note(ctx: Ctx, kind: string, text: string, accountId?: number) {
  ctx.store.insert("events", { at: ctx.now(), kind, accountId, text });
}

/** Токен аккаунта. Бросает ошибку доступа, если его нет или он зашифрован другим ключом. */
export function tokenOf(ctx: Ctx, account: AccountRow): string {
  const token = ctx.vault.unseal(account.token);
  if (!token || !account.threadsId) throw new ThreadsError("auth", "Аккаунт ещё не подключён или ключ шифрования сменился. Подключите его ещё раз");
  return token;
}

/** Если Threads закрыл доступ или ограничил аккаунт, останавливаем его и записываем причину. true — остановили. */
export function stopIfNeeded(ctx: Ctx, accountId: number, e: unknown): boolean {
  if (!(e instanceof ThreadsError) || (e.kind !== "auth" && e.kind !== "blocked")) return false;
  const status = e.kind === "auth" ? "reauth" : "blocked";
  const changed = ctx.store.run("UPDATE accounts SET status = ?, reason = ? WHERE id = ? AND status = 'active'", status, e.message, accountId);
  if (changed) note(ctx, status, e.message, accountId);
  return true;
}

/** Запускает работу над списком, но не больше limit задач сразу. */
export async function pool<T>(items: T[], limit: number, work: (item: T) => Promise<unknown>): Promise<void> {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}
