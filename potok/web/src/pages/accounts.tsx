import { ChevronRight, Link as LinkIcon, Plug, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { count, plural, TESTERS_LIMIT } from "../../../shared/rules.ts";
import type { Account, State } from "../../../shared/types.ts";
import { api, useAction } from "../api.ts";
import { short } from "../format.ts";
import { accountLook, Av, Btn, colorOf, CopyRow, curve, Head, Hint, nick, Out, Switch } from "../ui.tsx";

const GROUPS: { name: string; fits: (a: Account) => boolean }[] = [
  { name: "Все", fits: () => true },
  { name: "Нужно внимание", fits: (a) => a.status === "reauth" || a.status === "blocked" },
  { name: "Работают", fits: (a) => a.status === "active" && a.autopilot && !a.paused },
  { name: "На разгоне", fits: (a) => a.status !== "draft" && a.rampDay !== null },
  { name: "Без автопилота", fits: (a) => a.status === "active" && (!a.autopilot || a.paused) },
  { name: "Не подключены", fits: (a) => a.status === "draft" },
];

export function AccountsPage({ site }: { site: State }) {
  const [group, setGroup] = useState(0), [adding, setAdding] = useState(false), live = site.accounts.filter((a) => a.status !== "draft"), left = TESTERS_LIMIT - live.length;
  const groups = GROUPS.map((g, i) => ({ ...g, i, n: site.accounts.filter(g.fits).length })).filter((g) => g.i === 0 || g.n);
  const list = site.accounts.filter((GROUPS[group] ?? GROUPS[0]!).fits);
  return (
    <>
      <Head title={live.length ? `${count(live.length, "аккаунт", "аккаунта", "аккаунтов")} на сайте` : "Подключите первый аккаунт"} sub={live.length ? (left > 0 ? `Можно подключить ещё ${left} без проверки у Meta` : "Это предел без проверки у Meta. Дальше нужна проверка приложения") : "Есть аккаунт в Threads? Подключите. Нет? Сайт поможет его создать"}>
        <div className="row">
          {live.length > 0 && !adding && <Btn className="pri" icon={Plug} onClick={() => setAdding(true)}>Подключить</Btn>}
          <Link href="/create" className="btn"><UserPlus className="ic" aria-hidden="true" />Создать новый</Link>
        </div>
      </Head>
      {groups.length > 2 && <div className="row" role="group" aria-label="Какие аккаунты показать" style={{ marginBottom: 20 }}>{groups.map((g) => <button key={g.i} type="button" className={g.i === group ? "pill on" : "pill"} aria-pressed={g.i === group} onClick={() => setGroup(g.i)}>{g.name} <b style={{ marginLeft: 4 }}>{g.n}</b></button>)}</div>}
      <div className="cards">
        {(adding || !live.length) && <Connect site={site} />}
        {list.map((a) => <Tile key={a.id} a={a} />)}
      </div>
    </>
  );
}

function Tile({ a }: { a: Account }) {
  const [, go] = useLocation(), href = `/accounts/${a.id}`, { word, cls, icon: Icon } = accountLook(a), top = Math.max(1, ...a.spark), light = colorOf(a);
  const [flip, busy] = useAction((paused: boolean) => api("PATCH", `/accounts/${a.id}`, { paused }), a.paused ? "Аккаунт снова работает" : "Аккаунт на паузе, посты ждут");
  const stop = a.status === "reauth" || a.status === "blocked";
  return (
    <article className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button type="button" className="who" aria-label={`Открыть ${nick(a)}`} onClick={() => go(href)}><Av a={a} size={54} /></button>
        <div style={{ flex: 1 }}><b className="cut" style={{ display: "block", fontWeight: 600 }}>{nick(a)}</b><span className="mut sm cut" style={{ display: "block" }}>{a.topic || a.name || "Тема не указана"}</span></div>
        {a.status === "active" && <Switch on={!a.paused} busy={busy} label={`${nick(a)}: публиковать посты`} onFlip={() => void flip(!a.paused)} />}
      </div>
      {a.status === "draft" ? <p className="mut" style={{ flex: 1 }}>{a.bio || "Профиль ещё не заполнен"}</p> : stop ? <div style={{ flex: 1 }}><Hint kind="stop">{a.reason || "Threads больше не пускает сайт в этот аккаунт"}</Hint></div> : (
        <>
          <div className="trio">
            <Figure n={a.followers} words={["подписчик", "подписчика", "подписчиков"]} />
            <Figure n={a.viewsWeek} words={["просмотр", "просмотра", "просмотров"]} />
            <Figure n={a.clicksWeek} words={["переход", "перехода", "переходов"]} />
          </div>
          <div aria-hidden="true" style={{ filter: `drop-shadow(0 0 7px ${light})` }}><svg viewBox="0 0 300 56" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: 56, overflow: "visible" }}><path d={curve(a.spark.map((v, i) => [i * 50, 52 - (v / top) * 48]))} fill="none" stroke={light} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg></div>
        </>
      )}
      <div className="between" style={{ marginTop: "auto" }}><span className={`chip ${cls}`}><Icon className="ic" aria-hidden="true" />{word}</span><Link href={href} className="lnk" aria-label={`${stop ? "Исправить" : "Настроить"} ${nick(a)}`}>{a.status === "draft" ? "Продолжить" : stop ? "Исправить" : "Настроить"}<ChevronRight className="ic" aria-hidden="true" /></Link></div>
    </article>
  );
}

function Figure({ n, words }: { n: number | null; words: [string, string, string] }) {
  return <div><div className="num" style={{ fontSize: 18 }}>{n === null ? "…" : short(n)}</div><div className="dim sm">{plural(n === null || n >= 10_000 ? 5 : n, ...words)}</div></div>;
}

/** Подключение аккаунта: сразу здесь или по ссылке в другом браузере. */
export function Connect({ site, accountId, title = "Подключить аккаунт" }: { site: State; accountId?: number; title?: string }) {
  const [link, setLink] = useState(""), start = `/auth/threads/start${accountId ? `?account=${accountId}` : ""}`;
  const [make, busy] = useAction(async () => setLink((await api<{ url: string }>("POST", "/connect-link", { accountId })).url));
  if (!site.setup.threads) {
    return (
      <section className="neon gap" style={{ gap: 14 }}>
        <h2 className="key"><Plug className="ic lit" aria-hidden="true" />{title}</h2>
        <p className="mut">Сначала познакомьте сайт с Threads: один раз создайте приложение в кабинете Meta. Подсказка проведёт по шагам.</p>
        <Link href="/setup" className="btn pri" style={{ marginTop: "auto" }}>Открыть подсказку</Link>
      </section>
    );
  }
  return (
    <section className="neon gap" style={{ gap: 14 }}>
      <h2 className="key"><Plug className="ic lit" aria-hidden="true" />{title}</h2>
      <p className="mut" style={{ textWrap: "pretty" }}>Подключится тот аккаунт, в который вы сейчас вошли на threads.com в этом браузере. Нажмите «Разрешить», пароль сайт не видит.</p>
      <a className="btn pri" href={start}>Войти через Threads</a>
      {link ? <CopyRow label="Работает 15 минут. Откройте в браузере, где выполнен вход в нужный аккаунт" text={link} /> : <Btn icon={LinkIcon} busy={busy} onClick={() => void make()}>Ссылка для другого браузера</Btn>}
      <details className="sm mut more"><summary>Как подключить второй и следующие</summary><ol><li>В кабинете Meta добавьте аккаунт в Threads Testers и примите приглашение: <Out href="https://www.threads.com/settings/account">настройки Threads</Out>, раздел «Website permissions».</li><li>Возьмите ссылку для другого браузера и откройте её в приватной вкладке.</li><li>Войдите там в нужный аккаунт и нажмите «Разрешить».</li></ol></details>
    </section>
  );
}
