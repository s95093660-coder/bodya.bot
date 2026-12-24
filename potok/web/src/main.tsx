import "@fontsource-variable/onest";
import "@fontsource-variable/unbounded";
import "./style.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { CalendarDays, ChartNoAxesColumn, Flame, House, MessageCircle, Plus, Settings, Users, type LucideIcon } from "lucide-react";
import { createContext, StrictMode, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Link, Route, Switch as Pages, useLocation } from "wouter";
import { TESTERS_LIMIT } from "../../shared/rules.ts";
import type { State } from "../../shared/types.ts";
import { api, client, useAction, useSession, useSite, type Session } from "./api.ts";
import { dayWord } from "./format.ts";
import { AccountPage } from "./pages/account.tsx";
import { AccountsPage } from "./pages/accounts.tsx";
import { CalendarPage } from "./pages/calendar.tsx";
import { CreatePage } from "./pages/create.tsx";
import { HomePage } from "./pages/home.tsx";
import { NewPostPage } from "./pages/new-post.tsx";
import { PostDrawer } from "./pages/post.tsx";
import { RampPage } from "./pages/ramp.tsx";
import { RepliesPage } from "./pages/replies.tsx";
import { SetupPage } from "./pages/setup.tsx";
import { StatsPage } from "./pages/stats.tsx";
import { Btn, Defs, Hint, Logo, Switch, Toaster, Wait } from "./ui.tsx";

/** Открывает карточку поста поверх любой страницы. */
const OpenPost = createContext<(id: number | null) => void>(() => undefined);
export const useOpenPost = () => useContext(OpenPost);

const MENU: { href: string; name: string; icon: LucideIcon; badge?: (s: State) => number }[] = [
  { href: "/", name: "Пульт", icon: House },
  { href: "/calendar", name: "Календарь", icon: CalendarDays, badge: (s) => s.counters.review },
  { href: "/accounts", name: "Аккаунты", icon: Users, badge: (s) => s.accounts.filter((a) => a.status === "reauth" || a.status === "blocked").length },
  { href: "/ramp", name: "Разгон", icon: Flame },
  { href: "/replies", name: "Ответы", icon: MessageCircle, badge: (s) => s.counters.replies },
  { href: "/stats", name: "Статистика", icon: ChartNoAxesColumn },
  { href: "/setup", name: "Подключение", icon: Settings },
];
const here = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

function Shell({ site }: { site: State }) {
  const [path] = useLocation(), [post, setPost] = useState<number | null>(null);
  const [flip, flipping] = useAction((pilot: boolean) => api("PATCH", "/settings", { pilot }), "Готово");
  const pilot = <Switch on={site.pilot} busy={flipping} label="Автопилот" onFlip={() => void flip(!site.pilot)} />;
  const live = site.accounts.filter((a) => a.status !== "draft").length;

  useEffect(() => { window.scrollTo(0, 0); setPost(null); }, [path]);
  useEffect(() => { document.documentElement.style.overflow = post === null ? "" : "hidden"; }, [post]);

  const tab = ({ href, name, icon: Icon, badge }: (typeof MENU)[number]) => {
    const on = here(href, path), n = badge?.(site) ?? 0;
    return <Link key={href} href={href} className={on ? "tb on" : "tb"} aria-current={on ? "page" : undefined}><Icon className="ic l" aria-hidden="true" />{name}{n > 0 && <span className="bdg up">{n}</span>}</Link>;
  };

  return (
    <OpenPost value={setPost}>
      <div style={{ display: "contents" }} inert={post !== null}>
        <aside className="side">
          <Link href="/" className="logo"><Logo />Поток</Link>
          <Link href="/new" className="btn pri"><Plus className="ic" aria-hidden="true" />Новый пост</Link>
          <nav className="nav" aria-label="Разделы">
            {MENU.map(({ href, name, icon: Icon, badge }) => {
              const on = here(href, path), n = badge?.(site) ?? 0;
              return <Link key={href} href={href} className={on ? "nv on" : "nv"} aria-current={on ? "page" : undefined}><Icon className="ic" aria-hidden="true" />{name}{n > 0 && <span className="bdg">{n}</span>}</Link>;
            })}
          </nav>
          <div className="pilot">
            <div className="between"><b>Автопилот</b>{pilot}</div>
            <p className="sm mut">{pilotText(site)}</p>
            {live > 0 && <div><div className="sm between" style={{ marginBottom: 7 }}><span className="mut">Подключено</span><span>{live} из {TESTERS_LIMIT}</span></div><div className="bar"><i style={{ width: `${Math.min(100, (live / TESTERS_LIMIT) * 100)}%` }} /></div></div>}
          </div>
        </aside>
        <div className="mob">
          <Link href="/" className="logo" style={{ padding: 0 }}><Logo size={34} />Поток</Link>
          <span className="row" style={{ flexWrap: "nowrap" }}><span className="sm mut">Автопилот</span>{pilot}<Link href="/setup" className="btn sq bare" aria-label="Подключение и настройки"><Settings className="ic" aria-hidden="true" /></Link></span>
        </div>
        <main className="main">
          {site.setup.noDisk && <div style={{ marginBottom: 18 }}><Hint kind="stop"><b>К сайту не подключён диск.</b> При следующем обновлении аккаунты и посты сотрутся. В Railway нажмите правой кнопкой на пустое место проекта, выберите Volume, подключите его к сайту и укажите путь /data.</Hint></div>}
          {!site.pilot && path !== "/setup" && <div style={{ marginBottom: 18 }}><Hint kind="warn">Автопилот выключен: ни один пост сейчас не выходит. Включите его переключателем «Автопилот».</Hint></div>}
          <Pages>
            <Route path="/"><HomePage site={site} /></Route>
            <Route path="/calendar"><CalendarPage site={site} /></Route>
            <Route path="/new"><NewPostPage site={site} /></Route>
            <Route path="/accounts"><AccountsPage site={site} /></Route>
            <Route path="/accounts/:id">{({ id }) => <AccountPage key={id} site={site} id={Number(id)} />}</Route>
            <Route path="/create"><CreatePage site={site} /></Route>
            <Route path="/ramp"><RampPage site={site} /></Route>
            <Route path="/replies"><RepliesPage site={site} /></Route>
            <Route path="/stats"><StatsPage site={site} /></Route>
            <Route path="/setup"><SetupPage site={site} /></Route>
            <Route><section className="card center"><h2>Такой страницы нет</h2><Link href="/" className="btn">На главную</Link></section></Route>
          </Pages>
          {site.demo && <p className="sm dim note">Это учебный режим: аккаунты и цифры придуманы, вместо Claude отвечают заготовки, в настоящий Threads ничего не уходит.</p>}
        </main>
        <nav className="tabs" aria-label="Разделы">
          {MENU.slice(0, 2).map(tab)}
          <Link href="/new" className="btn pri plus" aria-label="Новый пост"><Plus className="ic l" aria-hidden="true" /></Link>
          {[MENU[2]!, MENU[4]!].map(tab)}
        </nav>
      </div>
      {post !== null && <PostDrawer key={post} id={post} site={site} onClose={() => setPost(null)} />}
    </OpenPost>
  );
}

function pilotText(s: State): string {
  if (!s.pilot) return "Выключен, посты не выходят";
  if (s.writing) return "Claude сейчас пишет посты";
  if (s.writeError) return s.writeError;
  return s.next ? `Следующий пост: ${dayWord(s.next.day, s.today).toLowerCase()} в ${s.next.time}` : "Готовых постов пока нет";
}

function Login({ open }: { open: boolean }) {
  const [password, setPassword] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const enter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("POST", "/login", { password, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, origin: location.origin });
      client.setQueryData<Session>(["session"], (s) => s && { ...s, in: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не получилось войти");
      setBusy(false);
    }
  };
  return (
    <main className="door">
      <form className="neon stack" style={{ width: "min(400px, 100%)", padding: 28 }} onSubmit={(e) => void enter(e)}>
        <h1 className="logo" style={{ padding: 0 }}><Logo />Поток</h1>
        <label><span className="lab">Пароль от сайта</span><input className="fld" type="password" name="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="why" /></label>
        <p id="why" className={error ? "" : "mut sm"} role={error ? "alert" : undefined} style={error ? { color: "#ffa6b9" } : undefined}>{error || (open ? "Это учебный режим. Пароль: demo-potok" : "Тот, что вы задали на хостинге в переменной APP_PASSWORD")}</p>
        <Btn type="submit" className="pri" busy={busy}>Войти</Btn>
      </form>
    </main>
  );
}

function Gate(): ReactNode {
  const session = useSession();
  if (!session.data) return <main className="door"><div style={{ width: "min(400px, 100%)" }}><Wait q={session} height={300} /></div></main>;
  return session.data.in ? <Inside /> : <Login open={session.data.open} />;
}

function Inside() {
  const site = useSite();
  if (!site.data) return <main className="main"><Wait q={site} height={420} /></main>;
  return <Shell site={site.data} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode><QueryClientProvider client={client}><div className="app"><Defs /><Gate /><Toaster /></div></QueryClientProvider></StrictMode>,
);
