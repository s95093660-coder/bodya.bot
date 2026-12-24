/** Разговор страницы с сервером. */
import { QueryClient, useQuery } from "@tanstack/react-query";
import { useRef, useState, useSyncExternalStore } from "react";
import type { EventRow, Post, Reply, SetupInfo, State, Stats } from "../../shared/types.ts";

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

/** open: учебный сайт с общим паролем, его можно показать прямо на странице входа. */
export interface Session { in: boolean; demo: boolean; open: boolean }

export const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 5000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
});

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const file = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch("/api" + path, {
      method, headers: { "x-potok": "1", ...(body === undefined || file ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: file ? body : JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError("Нет связи с сайтом. Проверьте интернет и попробуйте ещё раз", 0);
  }
  const data = await res.json().catch(() => null) as (T & { error?: string }) | null;
  if (res.ok && data !== null) return data;
  if (res.status === 401 && path !== "/login") client.setQueryData<Session>(["session"], (s) => s && { ...s, in: false });
  throw new ApiError(data?.error ?? "Сайт ответил ошибкой. Попробуйте ещё раз через минуту", res.status);
}

const get = <T>(path: string) => () => api<T>("GET", path);
export const useSession = () => useQuery({ queryKey: ["session"], queryFn: get<Session>("/session"), staleTime: Infinity });
export const useSite = () => useQuery({ queryKey: ["state"], queryFn: get<State>("/state"), refetchInterval: (q) => (q.state.data?.writing ? 3000 : 20_000) });
export const useSetup = () => useQuery({ queryKey: ["setup"], queryFn: get<SetupInfo>("/setup") });
export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: get<Stats>("/stats"), staleTime: 60_000 });
export const useEvents = () => useQuery({ queryKey: ["events"], queryFn: get<EventRow[]>("/events") });
export const useReplies = () => useQuery({ queryKey: ["replies"], queryFn: get<Reply[]>("/replies"), refetchInterval: 30_000 });
export const useAttention = () => useQuery({ queryKey: ["posts", "attention"], queryFn: get<Post[]>("/posts/attention"), refetchInterval: 20_000 });
export const usePosts = (from: string, to: string) =>
  useQuery({ queryKey: ["posts", from, to], queryFn: get<Post[]>(`/posts?from=${from}&to=${to}`), enabled: Boolean(from), refetchInterval: 20_000, placeholderData: (old) => old });
export const useRampChecks = (id: number) => useQuery({ queryKey: ["ramp", id], queryFn: get<{ done: string[] }>(`/accounts/${id}/ramp`), enabled: id > 0 });

// ——— короткие сообщения внизу экрана ———
interface Note { id: number; text: string; bad: boolean }
let shown: Note | null = null, timer = 0;
const watchers = new Set<() => void>();
export function toast(text: string, bad = false): void {
  shown = { id: (shown?.id ?? 0) + 1, text, bad };
  window.clearTimeout(timer);
  timer = window.setTimeout(hush, bad ? 9000 : 4500);
  watchers.forEach((w) => w());
}
export function hush(): void { shown = null; watchers.forEach((w) => w()); }
export const useToast = () => useSyncExternalStore((w) => { watchers.add(w); return () => watchers.delete(w); }, () => shown);

/** Выполняет действие один раз, показывает итог словами и обновляет данные на экране. */
export function useAction<A extends unknown[], T>(work: (...args: A) => Promise<T>, done?: string | ((r: T) => string)) {
  const [busy, setBusy] = useState(false), lock = useRef(false);
  const run = async (...args: A): Promise<T | undefined> => {
    if (lock.current) return undefined;
    lock.current = true;
    setBusy(true);
    try {
      const r = await work(...args);
      await client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "session" });
      const text = typeof done === "function" ? done(r) : done;
      if (text) toast(text);
      return r;
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Что-то пошло не так. Обновите страницу и попробуйте ещё раз", true);
      if (!(e instanceof ApiError)) console.error(e);
      return undefined;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return [run, busy] as const;
}

/** Уменьшает картинку до размера, который Threads и так показывает, и сохраняет как JPEG. */
export async function upload(file: File): Promise<string> {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new ApiError("Этот файл не открывается как картинка. Возьмите JPEG или PNG", 0);
  const k = Math.min(1, 1440 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * k));
  canvas.height = Math.max(1, Math.round(picture.height * k));
  const paint = canvas.getContext("2d")!;
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
  if (!jpeg) throw new ApiError("Не получилось подготовить картинку. Попробуйте другую", 0);
  return (await api<{ name: string }>("POST", "/media", jpeg)).name;
}

/** Черновик, который переносят с одной страницы на другую. */
export interface Draft { accountId?: number; topic?: string; text?: string; tag?: string; alt?: string; day?: string; time?: string }
let carried: Draft | null = null;
export const carry = (d: Draft) => { carried = d; };
export function takeDraft(): Draft { const d = carried ?? {}; return d; }
export const dropDraft = () => { carried = null; };
