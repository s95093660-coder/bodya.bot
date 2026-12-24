import { MODELS, type ModelId } from "../shared/rules.ts";
import type { Config } from "./config.ts";
import type { Store } from "./store.ts";
import type { Vault } from "./vault.ts";

export interface SettingsData {
  tz: string;
  pilot: boolean;
  model: ModelId;
  budget: number;
  aiLabel: boolean;
  /** Meta добавила «/» в конце адреса возврата. */
  slash: boolean;
  /** Адрес, по которому хозяин впервые открыл сайт. */
  origin: string;
  appId: string;
  appSecret: string;
  claudeKey: string;
}

const DEFAULTS: SettingsData = {
  tz: "Europe/Moscow", pilot: true, model: "claude-opus-5-6", budget: 20, aiLabel: false, slash: false,
  origin: "", appId: "", appSecret: "", claudeKey: "",
};

export class Settings {
  readonly #store: Store;
  readonly #vault: Vault;
  readonly #cfg: Config;
  #data: SettingsData;

  constructor(store: Store, vault: Vault, cfg: Config) {
    this.#store = store;
    this.#vault = vault;
    this.#cfg = cfg;
    const saved = Object.fromEntries(store.all<{ key: string; value: string }>("SELECT key, value FROM settings").map((r) => [r.key, JSON.parse(r.value)]));
    this.#data = { ...DEFAULTS, ...saved };
    if (!(this.#data.model in MODELS)) this.#data.model = DEFAULTS.model;
  }

  get tz() { return this.#data.tz; }
  get pilot() { return this.#data.pilot; }
  get model() { return this.#data.model; }
  get budget() { return this.#data.budget; }
  get aiLabel() { return this.#data.aiLabel; }
  get slash() { return this.#data.slash; }

  /** Адрес сайта снаружи: по нему Threads возвращает людей после входа и забирает картинки. */
  get url() { return this.#cfg.publicUrl || this.#data.origin; }
  /** Threads сможет открыть сайт из интернета. */
  get urlOpen() { return this.#cfg.demo || /^https:\/\//.test(this.url) && !/^https:\/\/(localhost|127\.|10\.|192\.168\.|\[)/.test(this.url); }
  get redirect() { return `${this.url}/auth/threads/callback${this.slash ? "/" : ""}`; }

  get appId() { return this.#cfg.appId || this.#data.appId; }
  get appSecret() { return this.#cfg.appSecret || this.#vault.unseal(this.#data.appSecret) || ""; }
  get claudeKey() { return this.#cfg.claudeKey || this.#vault.unseal(this.#data.claudeKey) || ""; }
  get hasThreads() { return Boolean(this.appId && this.appSecret); }

  set(patch: Partial<SettingsData>) {
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      this.#store.run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, JSON.stringify(value));
      this.#data = { ...this.#data, [key]: value };
    }
  }

  setApp(appId: string, secret: string) { this.set({ appId, appSecret: this.#vault.seal(secret) }); }
  setClaudeKey(key: string) { this.set({ claudeKey: key && this.#vault.seal(key) }); }
}
