/** Кирпичики, из которых собраны страницы. */
import { Check, CircleAlert, Clock, Copy as CopyIcon, Eye, Info, LoaderCircle, Send, ShieldCheck, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Account, Post, PostStatus } from "../../shared/types.ts";
import { hush, toast, useToast } from "./api.ts";

const COLORS = [
  ["#ff9a5c", "#ff2f8b", "#ff6f8f"], ["#22d8ff", "#1c5bff", "#2ec4ff"], ["#2ff0b0", "#0a8fff", "#2fe8c0"], ["#ffc94d", "#ff6a2b", "#ffb04a"],
  ["#ff66cc", "#8a3dff", "#e06bff"], ["#6f9bff", "#6b2fff", "#7f8dff"], ["#8fa8ff", "#3a4fc4", "#9db2ff"], ["#ffb37a", "#b03a78", "#ff9f86"],
] as const;
export const colorOf = (a: { color: number }) => COLORS[a.color % COLORS.length]![2];
export const nick = (a: Pick<Account, "username" | "name"> | undefined) => (a?.username ? "@" + a.username : a?.name || "без имени");

type Face = Pick<Account, "color" | "avatar" | "username" | "name">;
export function Av({ a, size = 42, glow = true, style }: { a: Face | undefined; size?: number; glow?: boolean; style?: CSSProperties }) {
  const [from, to, light] = COLORS[(a?.color ?? 6) % COLORS.length]!;
  return (
    <span className="av" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: `linear-gradient(135deg, ${from}, ${to})`, boxShadow: glow ? `0 0 0 2px #0b1338, 0 0 0 3.5px ${light}, 0 0 18px ${light}` : undefined, ...style }}>
      {a?.avatar ? <img src={`/media/${a.avatar}`} alt="" /> : (a?.username || a?.name || "?")[0]!.toUpperCase()}
    </span>
  );
}

/** Ряд аккаунтов, из которого выбирают один. */
export function Who({ accounts, value, onPick, size = 46 }: { accounts: Account[]; value: number | null; onPick: (id: number) => void; size?: number }) {
  // когда аккаунтов много, кружки уже не различить: показываем список имён
  if (accounts.length > 12) {
    return <select className="fld" aria-label="Аккаунт" style={{ maxWidth: 320 }} value={value ?? ""} onChange={(e) => onPick(Number(e.target.value))}>{value === null && <option value="" disabled>Выберите аккаунт</option>}{accounts.map((a) => <option key={a.id} value={a.id}>{nick(a)}</option>)}</select>;
  }
  return accounts.map((a) => {
    const on = a.id === value;
    return (
      <button key={a.id} type="button" className="who" aria-pressed={on} aria-label={nick(a)} title={nick(a)} onClick={() => onPick(a.id)} style={{ opacity: on || value === null ? 1 : 0.5 }}>
        <Av a={a} size={size} glow={on} />
      </button>
    );
  });
}

export function Switch({ on, label, busy, onFlip }: { on: boolean; label: string; busy?: boolean; onFlip: () => void }) {
  return <button type="button" className={on ? "sw on" : "sw"} role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={onFlip}><i /></button>;
}

const LOOKS: Record<PostStatus, { word: string; cls: string; icon: LucideIcon }> = {
  published: { word: "Вышел", cls: "o", icon: Check },
  scheduled: { word: "По плану", cls: "p", icon: Clock },
  publishing: { word: "Выходит", cls: "p", icon: Send },
  review: { word: "Проверить", cls: "r", icon: Eye },
  failed: { word: "Не вышел", cls: "x", icon: TriangleAlert },
  skipped: { word: "Пропущен", cls: "w", icon: X },
};
export const look = (p: Pick<Post, "status">) => LOOKS[p.status];
export function PostChip({ post, className = "" }: { post: Pick<Post, "status">; className?: string }) {
  const { word, cls, icon: Icon } = look(post);
  return <span className={`chip ${cls} ${className}`}><Icon className="ic" aria-hidden="true" />{word}</span>;
}

/** Состояние аккаунта одним словом. */
export function accountLook(a: Account): { word: string; cls: string; icon: LucideIcon } {
  if (a.status === "draft") return { word: "Не подключён", cls: "w", icon: Clock };
  if (a.status === "reauth") return { word: "Подключить снова", cls: "x", icon: CircleAlert };
  if (a.status === "blocked") return { word: "Ограничен", cls: "x", icon: TriangleAlert };
  if (a.paused) return { word: "На паузе", cls: "r", icon: Clock };
  if (a.rampDay) return { word: `Разгон, день ${a.rampDay}`, cls: "w", icon: Clock };
  return a.autopilot ? { word: "Работает", cls: "o", icon: Check } : { word: "Без автопилота", cls: "p", icon: Clock };
}

export function Hint({ kind = "", children }: { kind?: "" | "good" | "warn" | "stop"; children: ReactNode }) {
  const Icon = kind === "good" ? ShieldCheck : kind === "stop" ? TriangleAlert : kind === "warn" ? CircleAlert : Info;
  return <div className={`hint ${kind}`} role={kind === "stop" ? "alert" : undefined}><Icon className="ic" aria-hidden="true" /><div>{children}</div></div>;
}

export function Head({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <header className="top"><div><h1>{title}</h1>{sub && <p className="mut x-sm">{sub}</p>}</div>{children}</header>;
}

export const Spin = () => <LoaderCircle className="ic spin" aria-hidden="true" />;
/** Кнопка, которая сама показывает, что работа идёт. */
export function Btn({ busy, icon: Icon, children, className = "", ...rest }: { busy?: boolean; icon?: LucideIcon; children: ReactNode; className?: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  return <button type="button" {...rest} className={`btn ${className}`} disabled={busy || rest.disabled} aria-busy={busy || undefined}>{busy ? <Spin /> : Icon && <Icon className="ic" aria-hidden="true" />}{children}</button>;
}

/** Пока данные едут, держим место; если не приехали, говорим об этом. */
export function Wait({ q, height = 220 }: { q: UseQueryResult<unknown>; height?: number }) {
  if (!q.isError) return <div className="sk" style={{ height }} role="status"><span className="vh">Загружаю</span></div>;
  return <div className="card center"><p>{q.error.message}</p><Btn onClick={() => void q.refetch()}>Попробовать ещё раз</Btn></div>;
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* старый браузер или сайт без https */ }
  const box = document.createElement("textarea");
  box.value = text;
  box.style.cssText = "position:fixed;top:0;opacity:0";
  document.body.append(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  return ok;
}

export function CopyBtn({ text, label = "Скопировать", className = "", bare = false }: { text: string; label?: string; className?: string; bare?: boolean }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    if (!(await copyText(text))) return toast("Браузер не дал скопировать. Выделите текст и скопируйте сами", true);
    setDone(true);
    window.setTimeout(() => setDone(false), 2000);
  };
  const Icon = done ? Check : CopyIcon;
  return <button type="button" className={`btn ${bare ? "sq" : ""} ${className}`} aria-label={bare ? (done ? "Скопировано" : label) : undefined} onClick={() => void copy()}><Icon className="ic" aria-hidden="true" />{!bare && <span aria-live="polite">{done ? "Скопировано" : label}</span>}</button>;
}

export function CopyRow({ label, text }: { label: string; text: string }) {
  return <div><span className="sm mut">{label}</span><div className="copy"><span><code>{text}</code></span><CopyBtn text={text} label={`Скопировать: ${label}`} bare /></div></div>;
}

export function Out({ href, children }: { href: string; children: ReactNode }) {
  return <a className="txt" href={href} target="_blank" rel="noreferrer">{children}</a>;
}

export function Toaster() {
  const t = useToast();
  return (
    <div aria-live="polite">
      {t && <div key={t.id} className={t.bad ? "toast bad" : "toast"}>{t.bad ? <TriangleAlert className="ic" aria-hidden="true" /> : <Check className="ic" aria-hidden="true" />}<span>{t.text}</span><button type="button" className="hush" aria-label="Закрыть сообщение" onClick={hush}><X className="ic" aria-hidden="true" /></button></div>}
    </div>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="url(#k5)" /><path d="M7 14.5c4-5 7-5 11 0s7 5 11 0M7 22.5c4-5 7-5 11 0s7 5 11 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Градиенты для рисунков. Лежат на странице один раз. */
export function Defs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs>
      <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2ee6ff" /><stop offset=".5" stopColor="#4d7dff" /><stop offset="1" stopColor="#c05cff" /></linearGradient>
      <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4d8dff" stopOpacity=".55" /><stop offset="1" stopColor="#4d7dff" stopOpacity="0" /></linearGradient>
      <linearGradient id="gr" gradientUnits="userSpaceOnUse" x1="30" y1="30" x2="230" y2="230"><stop offset="0" stopColor="#b86bff" /><stop offset=".5" stopColor="#4d8dff" /><stop offset="1" stopColor="#2ee6ff" /></linearGradient>
      <linearGradient id="k5" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1836b8" /><stop offset="1" stopColor="#7a35ff" /></linearGradient>
    </defs></svg>
  );
}

/** Плавная линия через точки. */
export function curve(points: (readonly [number, number])[]): string {
  return points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1]!, m = (px + x) / 2;
    return `C${m} ${py} ${m} ${y} ${x} ${y}`;
  }).join("");
}
