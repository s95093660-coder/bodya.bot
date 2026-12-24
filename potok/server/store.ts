import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import type { AccountStatus, PostStatus, ReplyStatus } from "../shared/types.ts";
import type { LinkMode } from "../shared/rules.ts";

export interface AccountRow {
  id: number; status: AccountStatus; reason: string; threadsId: string | null;
  username: string; name: string; bio: string; avatar: string; color: number;
  token: string | null; tokenExpires: number | null; tokenRefreshed: number | null;
  topic: string; audience: string; tones: string; facts: string; avoid: string; lang: string;
  link: string; linkMode: LinkMode; cta: string; times: string;
  autopilot: number; mode: "auto" | "review"; paused: number; rampStart: string | null;
  /** Первые посты из помощника: ждут, пока аккаунт подключат. */ starter: string;
  followers: number | null; created: number; connected: number | null; synced: number | null; repliesSynced: number | null;
}

export interface PostRow {
  id: number; accountId: number; status: PostStatus; at: number; slot: string | null; source: "ai" | "me";
  topic: string; text: string; image: string; alt: string; tag: string; comment: string;
  containerId: string | null; containerAt: number | null; mediaId: string | null; permalink: string;
  commentState: "" | "pending" | "done" | "failed"; commentContainer: string | null; commentError: string;
  attempts: number; nextTry: number | null; error: string; created: number; published: number | null;
  views: number | null; likes: number | null; replies: number | null; reposts: number | null; synced: number | null;
  hidden: number; /** Человек правил или одобрил этот пост. */ touched: number;
}

export interface ReplyRow {
  id: string; accountId: number; postId: number | null; username: string; text: string; at: number; permalink: string;
  status: ReplyStatus; draft: string; sent: string; containerId: string | null; attempts: number; nextTry: number | null;
  error: string; answered: number | null;
}

const SCHEMA = [
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  CREATE TABLE accounts (
    id INTEGER PRIMARY KEY, status TEXT NOT NULL DEFAULT 'draft', reason TEXT NOT NULL DEFAULT '', threadsId TEXT UNIQUE,
    username TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '',
    avatar TEXT NOT NULL DEFAULT '', color INTEGER NOT NULL DEFAULT 0,
    token TEXT, tokenExpires INTEGER, tokenRefreshed INTEGER,
    topic TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL DEFAULT '', tones TEXT NOT NULL DEFAULT '["Просто"]',
    facts TEXT NOT NULL DEFAULT '', avoid TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'русский',
    link TEXT NOT NULL DEFAULT '', linkMode TEXT NOT NULL DEFAULT 'comment-daily', cta TEXT NOT NULL DEFAULT '',
    times TEXT NOT NULL DEFAULT '["09:30","13:00","17:30","20:30"]',
    autopilot INTEGER NOT NULL DEFAULT 0, mode TEXT NOT NULL DEFAULT 'review', paused INTEGER NOT NULL DEFAULT 0,
    rampStart TEXT, starter TEXT NOT NULL DEFAULT '[]', followers INTEGER, created INTEGER NOT NULL, connected INTEGER, synced INTEGER, repliesSynced INTEGER
  ) STRICT;
  CREATE TABLE posts (
    id INTEGER PRIMARY KEY, accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    status TEXT NOT NULL, at INTEGER NOT NULL, slot TEXT, source TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, image TEXT NOT NULL DEFAULT '', alt TEXT NOT NULL DEFAULT '',
    tag TEXT NOT NULL DEFAULT '', comment TEXT NOT NULL DEFAULT '',
    containerId TEXT, containerAt INTEGER, mediaId TEXT, permalink TEXT NOT NULL DEFAULT '',
    commentState TEXT NOT NULL DEFAULT '', commentContainer TEXT, commentError TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0, nextTry INTEGER, error TEXT NOT NULL DEFAULT '',
    created INTEGER NOT NULL, published INTEGER,
    views INTEGER, likes INTEGER, replies INTEGER, reposts INTEGER, synced INTEGER,
    hidden INTEGER NOT NULL DEFAULT 0, touched INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE UNIQUE INDEX posts_slot ON posts(accountId, slot) WHERE slot IS NOT NULL;
  CREATE INDEX posts_at ON posts(at);
  CREATE INDEX posts_status ON posts(status, at);
  CREATE TABLE replies (
    id TEXT PRIMARY KEY, accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    postId INTEGER REFERENCES posts(id) ON DELETE SET NULL,
    username TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, permalink TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new', draft TEXT NOT NULL DEFAULT '', sent TEXT NOT NULL DEFAULT '',
    containerId TEXT, attempts INTEGER NOT NULL DEFAULT 0, nextTry INTEGER, error TEXT NOT NULL DEFAULT '', answered INTEGER
  ) STRICT;
  CREATE INDEX replies_at ON replies(status, at);
  CREATE TABLE days (
    accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day TEXT NOT NULL,
    views INTEGER, clicks INTEGER, followers INTEGER, PRIMARY KEY (accountId, day)
  ) STRICT;
  CREATE TABLE checks (
    accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day TEXT NOT NULL, item TEXT NOT NULL,
    PRIMARY KEY (accountId, day, item)
  ) STRICT;
  CREATE TABLE events (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, accountId INTEGER, text TEXT NOT NULL) STRICT;
  CREATE TABLE usage (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, model TEXT NOT NULL,
    input INTEGER NOT NULL, output INTEGER NOT NULL, cost REAL NOT NULL) STRICT;
  CREATE TABLE tickets (id TEXT PRIMARY KEY, kind TEXT NOT NULL, accountId INTEGER, guest INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL) STRICT;
  CREATE TABLE media (name TEXT PRIMARY KEY, type TEXT NOT NULL, created INTEGER NOT NULL) STRICT;
  `,
];

type Value = SQLInputValue | boolean | undefined;
const plain = (v: Value): SQLInputValue => (v === undefined ? null : typeof v === "boolean" ? Number(v) : v);

/** Тонкая обёртка над встроенной базой Node. */
export class Store {
  readonly db: DatabaseSync;
  readonly #cache = new Map<string, StatementSync>();

  constructor(file: string) {
    if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    const version = this.get<{ user_version: number }>("PRAGMA user_version")!.user_version;
    for (let v = version; v < SCHEMA.length; v++) this.tx(() => { this.db.exec(SCHEMA[v]!); this.db.exec(`PRAGMA user_version = ${v + 1}`); });
  }

  #prepare(sql: string): StatementSync {
    let st = this.#cache.get(sql);
    if (!st) this.#cache.set(sql, (st = this.db.prepare(sql)));
    return st;
  }

  get<T>(sql: string, ...args: Value[]): T | undefined {
    const row = this.#prepare(sql).get(...args.map(plain));
    return row && ({ ...row } as T);
  }

  all<T>(sql: string, ...args: Value[]): T[] {
    return this.#prepare(sql).all(...args.map(plain)).map((row) => ({ ...row }) as T);
  }

  /** Сколько строк изменилось. */
  run(sql: string, ...args: Value[]): number {
    return Number(this.#prepare(sql).run(...args.map(plain)).changes);
  }

  insert(table: string, row: Record<string, Value>): number {
    const keys = Object.keys(row);
    const sql = `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
    return Number(this.#prepare(sql).run(...keys.map((k) => plain(row[k]))).lastInsertRowid);
  }

  /** Имена столбцов приходят только из кода, никогда из запроса. */
  update(table: string, id: number | string, row: Record<string, Value>): number {
    const keys = Object.keys(row).filter((k) => row[k] !== undefined);
    if (!keys.length) return 0;
    return this.run(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`, ...keys.map((k) => row[k]), id);
  }

  tx<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const out = fn();
      this.db.exec("COMMIT");
      return out;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  account(id: number) { return this.get<AccountRow>("SELECT * FROM accounts WHERE id = ?", id); }
  post(id: number) { return this.get<PostRow>("SELECT * FROM posts WHERE id = ? AND hidden = 0", id); }
  reply(id: string) { return this.get<ReplyRow>("SELECT * FROM replies WHERE id = ?", id); }

  close() { this.db.close(); }
}
