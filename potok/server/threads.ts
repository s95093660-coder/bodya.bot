/** Клиент официального Threads API. Больше никакими путями сайт к Threads не обращается. */

export const SCOPES = [
  "threads_basic", "threads_content_publish", "threads_read_replies", "threads_manage_replies", "threads_manage_insights",
];

/**
 * auth — доступ отозван или истёк, нужно подключить заново;
 * blocked — Threads временно ограничил аккаунт;
 * limit — слишком часто, подождать;
 * temporary — сеть или сбой у Threads, повторить;
 * rejected — сам запрос не понравился, повторять бесполезно.
 */
export type ErrorKind = "auth" | "blocked" | "limit" | "temporary" | "rejected";

export class ThreadsError extends Error {
  readonly kind: ErrorKind;
  readonly code: number;
  constructor(kind: ErrorKind, message: string, code = 0) {
    super(message);
    this.name = "ThreadsError";
    this.kind = kind;
    this.code = code;
  }
}

interface RawError {
  message?: string; code?: number; error_subcode?: number; is_transient?: boolean; error_user_msg?: string; error_user_title?: string;
}

function toError(status: number, raw: RawError): ThreadsError {
  const code = Number(raw.code) || 0;
  const said = raw.error_user_msg || raw.message || `Threads ответил кодом ${status}`;
  if (code === 190 || code === 102 || status === 401) return new ThreadsError("auth", "Threads больше не пускает сайт в этот аккаунт. Подключите его ещё раз", code);
  if (code === 10 || (code >= 200 && code < 300)) return new ThreadsError("auth", `Не хватает разрешения. Подключите аккаунт ещё раз и разрешите всё, что просит Threads. Ответ Threads: ${said}`, code);
  if (code === 368) return new ThreadsError("blocked", `Threads временно ограничил аккаунт: ${said}`, code);
  if (code === 4 || code === 17 || code === 32 || code === 613 || status === 429) return new ThreadsError("limit", "Threads просит подождать: слишком много действий подряд", code);
  if (raw.is_transient || code === 1 || code === 2 || status >= 500) return new ThreadsError("temporary", "Threads сейчас не отвечает", code);
  if (/LINK_LIMIT/.test(said)) return new ThreadsError("rejected", "В посте больше 5 ссылок, Threads такой не принимает", code);
  return new ThreadsError("rejected", `Threads не принял запрос: ${said}`, code);
}

const CONTAINER_ERRORS: Record<string, string> = {
  INVALID_ASPEC_RATIO: "Картинка слишком вытянутая",
  INVALID_ASPECT_RATIO: "Картинка слишком вытянутая",
  UNKNOWN: "Threads не смог обработать пост и не объяснил почему",
};
export const containerProblem = (raw: string) =>
  CONTAINER_ERRORS[raw] ?? (/DOWNLOAD/.test(raw) ? "Threads не смог скачать картинку с сайта" : `Threads не смог обработать пост: ${raw || "причина не названа"}`);

export interface Profile { id: string; username: string; name: string; bio: string; picture: string }
export interface Container { text: string; imageUrl?: string; alt?: string; tag?: string; replyTo?: string; aiLabel?: boolean }
export interface Incoming { id: string; username: string; text: string; at: number; permalink: string; mine: boolean; replied: boolean }
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

type Params = Record<string, string | number | boolean | undefined>;
const encode = (params: Params) => {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") out.set(k, String(v));
  return out;
};

export class Threads {
  readonly #graph: string;
  readonly #authorize: string;
  readonly #fetch: Fetch;

  constructor(graph: string, authorize: string, fetcher: Fetch = (u, i) => fetch(u, i)) {
    this.#graph = graph;
    this.#authorize = authorize;
    this.#fetch = fetcher;
  }

  async #call<T>(method: "GET" | "POST" | "DELETE", path: string, params: Params): Promise<T> {
    const body = encode(params);
    const url = `${this.#graph}${path}${method === "POST" ? "" : `?${body}`}`;
    let res: Response;
    let data: unknown;
    try {
      res = await this.#fetch(url, { method, signal: AbortSignal.timeout(30_000), ...(method === "POST" ? { body } : {}) });
      const raw = await res.text();
      data = raw ? JSON.parse(raw) : {};
    } catch {
      // текст сетевой ошибки может содержать адрес с токеном, наружу его не выпускаем
      throw new ThreadsError("temporary", "Нет связи с Threads");
    }
    // у входа через Threads ошибки другой формы, чем у остального API
    const { error, error_type, error_message, code } = data as { error?: RawError; error_type?: string; error_message?: string; code?: number };
    if (error) throw toError(res.status, error);
    if (error_type) throw new ThreadsError("rejected", error_message || error_type, code);
    if (!res.ok) throw toError(res.status, {});
    return data as T;
  }

  authorizeUrl(appId: string, redirect: string, state: string): string {
    return `${this.#authorize}?${encode({ client_id: appId, redirect_uri: redirect, scope: SCOPES.join(","), response_type: "code", state })}`;
  }

  /** Проверяет пару ID и секрета, ничего не меняя. */
  async checkApp(appId: string, secret: string): Promise<void> {
    try {
      await this.#call("GET", "/oauth/access_token", { client_id: appId, client_secret: secret, grant_type: "client_credentials" });
    } catch (e) {
      // неверный секрет Threads помечает тем же кодом, что и временные сбои
      if (e instanceof ThreadsError && e.code && e.kind !== "limit") throw new ThreadsError("rejected", "Threads не узнал ID или секрет приложения", e.code);
      throw e;
    }
  }

  async codeToToken(appId: string, secret: string, code: string, redirect: string): Promise<string> {
    const r = await this.#call<{ access_token: string }>("POST", "/oauth/access_token", {
      client_id: appId, client_secret: secret, code, grant_type: "authorization_code", redirect_uri: redirect,
    });
    return r.access_token;
  }

  /** Меняет часовой токен на шестидесятидневный. */
  longToken(secret: string, token: string) {
    return this.#token("/access_token", { grant_type: "th_exchange_token", client_secret: secret, access_token: token });
  }

  refresh(token: string) {
    return this.#token("/refresh_access_token", { grant_type: "th_refresh_token", access_token: token });
  }

  async #token(path: string, params: Params): Promise<{ token: string; expiresIn: number }> {
    const r = await this.#call<{ access_token: string; expires_in?: number }>("GET", path, params);
    return { token: r.access_token, expiresIn: Number(r.expires_in) || 60 * 86_400 };
  }

  async me(token: string): Promise<Profile> {
    const r = await this.#call<Record<string, string | undefined>>("GET", "/v1.0/me", {
      fields: "id,username,name,threads_profile_picture_url,threads_biography", access_token: token,
    });
    return { id: String(r.id), username: r.username ?? "", name: r.name ?? "", bio: r.threads_biography ?? "", picture: r.threads_profile_picture_url ?? "" };
  }

  /** Первый шаг публикации: Threads готовит пост и возвращает номер заготовки. */
  async prepare(userId: string, token: string, c: Container): Promise<string> {
    const r = await this.#call<{ id: string }>("POST", `/v1.0/${userId}/threads`, {
      media_type: c.imageUrl ? "IMAGE" : "TEXT", text: c.text, image_url: c.imageUrl, alt_text: c.imageUrl ? c.alt?.slice(0, 1000) : undefined,
      topic_tag: c.tag, reply_to_id: c.replyTo, is_made_with_ai: c.aiLabel || undefined, access_token: token,
    });
    return String(r.id);
  }

  /** Готова ли заготовка: IN_PROGRESS, FINISHED, PUBLISHED, ERROR или EXPIRED. */
  async progress(containerId: string, token: string): Promise<{ status: string; problem: string }> {
    const r = await this.#call<{ status?: string; error_message?: string }>("GET", `/v1.0/${containerId}`, { fields: "status,error_message", access_token: token });
    const status = r.status ?? "FINISHED";
    return { status, problem: status === "ERROR" ? containerProblem(r.error_message ?? "") : "" };
  }

  /** Второй шаг. Повтор с той же заготовкой второй пост не создаёт, а возвращает номер уже вышедшего. */
  async publish(userId: string, token: string, containerId: string): Promise<string> {
    const r = await this.#call<{ id: string }>("POST", `/v1.0/${userId}/threads_publish`, { creation_id: containerId, access_token: token });
    return String(r.id);
  }

  async permalink(mediaId: string, token: string): Promise<string> {
    const r = await this.#call<{ permalink?: string }>("GET", `/v1.0/${mediaId}`, { fields: "id,permalink", access_token: token });
    return r.permalink ?? "";
  }

  async postNumbers(mediaId: string, token: string): Promise<Record<string, number>> {
    const r = await this.#call<{ data?: { name: string; values?: { value: number }[]; total_value?: { value: number } }[] }>(
      "GET", `/v1.0/${mediaId}/insights`, { metric: "views,likes,replies,reposts,quotes", access_token: token });
    return Object.fromEntries((r.data ?? []).map((m) => [m.name, Number(m.values?.[0]?.value ?? m.total_value?.value ?? 0)]));
  }

  async followers(userId: string, token: string): Promise<number | null> {
    const r = await this.#call<{ data?: { total_value?: { value: number } }[] }>("GET", `/v1.0/${userId}/threads_insights`, { metric: "followers_count", access_token: token });
    const n = r.data?.[0]?.total_value?.value;
    return n === undefined ? null : Number(n);
  }

  /** Просмотры и переходы за отрезок времени (в секундах Unix). */
  async profileNumbers(userId: string, token: string, since: number, until: number): Promise<{ views: number; clicks: number }> {
    const r = await this.#call<{ data?: { name: string; values?: { value: number }[]; total_value?: { value: number }; link_total_values?: { value: number }[] }[] }>(
      "GET", `/v1.0/${userId}/threads_insights`, { metric: "views,clicks", since, until, access_token: token });
    const sum = (list?: { value: number }[]) => (list ?? []).reduce((s, v) => s + (Number(v.value) || 0), 0);
    const by = (name: string) => r.data?.find((m) => m.name === name);
    const views = by("views"), clicks = by("clicks");
    return {
      views: views?.total_value ? Number(views.total_value.value) : sum(views?.values),
      clicks: clicks?.link_total_values ? sum(clicks.link_total_values) : clicks?.total_value ? Number(clicks.total_value.value) : sum(clicks?.values),
    };
  }

  async replies(mediaId: string, token: string): Promise<Incoming[]> {
    type Raw = { id: string; text?: string; username?: string; timestamp?: string; permalink?: string; is_reply_owned_by_me?: boolean; replied_to?: { id: string }; hide_status?: string };
    const out: Incoming[] = [];
    let after: string | undefined;
    for (let page = 0; page < 5; page++) {
      const r = await this.#call<{ data?: Raw[]; paging?: { cursors?: { after?: string }; next?: string } }>("GET", `/v1.0/${mediaId}/conversation`, {
        fields: "id,text,username,timestamp,permalink,is_reply_owned_by_me,replied_to,hide_status", reverse: false, after, access_token: token,
      });
      const list = r.data ?? [];
      for (const x of list) {
        out.push({
          id: String(x.id), username: x.username ?? "", text: x.text ?? "", at: Date.parse(x.timestamp ?? "") || Date.now(),
          permalink: x.permalink ?? "", mine: Boolean(x.is_reply_owned_by_me), replied: false,
        });
        if (x.is_reply_owned_by_me && x.replied_to) {
          const to = out.find((o) => o.id === String(x.replied_to!.id));
          if (to) to.replied = true;
        }
      }
      after = r.paging?.next || list.length >= 25 ? r.paging?.cursors?.after : undefined;
      if (!after) break;
    }
    return out;
  }
}
