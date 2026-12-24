/** Подключение к Meta и Claude, общие настройки и журнал. */
import { Check, ChevronRight, KeyRound, LogOut } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { MODELS, type ModelId } from "../../../shared/rules.ts";
import type { SetupInfo, State } from "../../../shared/types.ts";
import { api, client, useAction, useEvents, useSetup, type Session } from "../api.ts";
import { money } from "../format.ts";
import { Btn, CopyRow, Head, Hint, nick, Out, Switch, Wait } from "../ui.tsx";

const PERMISSIONS = ["threads_content_publish", "threads_manage_replies", "threads_read_replies", "threads_manage_insights"];

export function SetupPage({ site }: { site: State }) {
  const q = useSetup(), s = q.data;
  useEffect(() => { if (s && location.hash) document.querySelector(location.hash)?.scrollIntoView(); }, [Boolean(s)]);
  if (!s) return <><Head title="Подключение" /><Wait q={q} height={420} /></>;
  return (
    <>
      <Head title="Подключение" sub="Один раз познакомьте сайт с Threads и Claude, дальше он работает сам" />
      <div className="g">
        <Meta s={s} site={site} />
        <div className="s5 col">
          <Claude s={s} site={site} />
          <Common s={s} site={site} />
          <Log site={site} />
        </div>
      </div>
    </>
  );
}

function Step({ n, ok, on, fold = false, title, children }: { n: number; ok: boolean; on: boolean; fold?: boolean; title: string; children: ReactNode }) {
  // то, что делают один раз, после выполнения сворачиваем
  if (ok && fold) return <div className="step ok fold"><span className="no num"><Check className="ic" aria-label="Готово" /></span><div><details><summary><h3>{title}</h3><ChevronRight className="ic" aria-hidden="true" /></summary>{children}</details></div></div>;
  return <div className={ok ? "step ok" : on ? "step on" : "step"}><span className="no num">{ok ? <Check className="ic" aria-label="Готово" /> : n}</span><div><h3>{title}</h3>{children}</div></div>;
}

function Meta({ s, site }: { s: SetupInfo; site: State }) {
  const [id, setId] = useState(s.appId), [secret, setSecret] = useState(""), [edit, setEdit] = useState(false), live = site.accounts.filter((a) => a.status !== "draft");
  const [save, saving] = useAction(async (e: FormEvent) => { e.preventDefault(); await api("PUT", "/setup/threads", { appId: id.trim(), appSecret: secret.trim() }); setSecret(""); setEdit(false); }, "Threads узнал приложение. Теперь пригласите аккаунт");
  const [slash] = useAction((on: boolean) => api("PATCH", "/settings", { slash: on }), "Адрес обновлён");
  const [url, setUrl] = useState(s.url), [move, moving] = useAction(() => api("PATCH", "/settings", { origin: url.trim() }), "Адрес сайта обновлён");
  const form = !s.appFixed && (!s.threads || edit);
  return (
    <section className="neon s7">
      <div className="hd"><h2>Threads</h2><span className={`chip ${s.threads ? "o" : "r"}`}>{s.threads ? "Приложение подключено" : "Нужно сделать один раз"}</span></div>
      <p className="mut" style={{ marginBottom: 14 }}>Meta пускает сайты в Threads только через приложение, которое создаёте вы сами. Удобнее с компьютера, но получится и с телефона. Кнопки в кабинете Meta на английском, поэтому названия ниже такие же.</p>
      {!s.urlOpen && <div style={{ marginBottom: 14 }}><Hint kind="warn">Сейчас сайт открыт по адресу {s.url}. Meta принимает только адреса из интернета с https://, поэтому сначала запустите сайт на хостинге.</Hint></div>}

      <Step n={1} fold ok={s.threads} on title="Создайте приложение">
        <ol>
          <li>Откройте <Out href="https://developers.facebook.com/apps/creation/">кабинет Meta для разработчиков</Out> и войдите через Facebook. Если попросят, зарегистрируйтесь как разработчик.</li>
          <li>Придумайте название приложения, укажите свою почту, нажмите <b>Next</b>.</li>
          <li>В списке Use cases выберите <b>Access the Threads API</b>, нажмите <b>Next</b>.</li>
          <li>Выберите <b>I don’t want to connect a business portfolio yet</b>, дальше <b>Next</b> и <b>Go to dashboard</b>.</li>
        </ol>
      </Step>

      <Step n={2} fold ok={s.threads} on={!s.threads} title="Включите разрешения и вставьте адреса">
        <ol>
          <li>Слева нажмите <b>Use cases</b>, у Access the Threads API откройте <b>Customize</b>.</li>
          <li>Нажмите <b>Add</b> напротив этих строк: {PERMISSIONS.map((p, i) => <span key={p}>{i > 0 && ", "}<b style={{ overflowWrap: "anywhere" }}>{p}</b></span>)}.</li>
          <li>Слева откройте <b>Settings</b>, вставьте три адреса и нажмите <b>Save</b>:</li>
        </ol>
        <div className="gap">
          <CopyRow label="Client OAuth Settings (Redirect URI)" text={s.redirect} />
          <CopyRow label="Deauthorize callback URL" text={s.uninstall} />
          <CopyRow label="Data Deletion Requests URL" text={s.remove} />
        </div>
        <label className="ck" style={{ marginTop: 8, paddingBottom: 0, borderTop: 0 }}><input type="checkbox" checked={s.slash} onChange={() => void slash(!s.slash)} /><span>Meta сама добавила «/» в конце первого адреса<span className="mut sm" style={{ display: "block" }}>Отметьте, если это так: адреса должны совпадать до последнего знака</span></span></label>
        {!s.urlFixed && <details className="sm mut more" style={{ marginTop: 10 }}><summary>Адрес сайта изменился</summary><form className="row" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); void move(); }}><label style={{ flex: "1 1 220px" }}><span className="vh">Адрес сайта</span><input className="fld" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} /></label><Btn type="submit" busy={moving}>Сохранить</Btn></form></details>}
      </Step>

      <Step n={3} fold ok={s.threads} on={!s.threads} title="Скопируйте сюда ID и секрет">
        {s.threads && !form && <p>Приложение {s.appId} подключено. {s.appFixed ? "Ключи заданы на хостинге." : <button type="button" className="lnk" style={{ minHeight: 0 }} onClick={() => setEdit(true)}>Заменить</button>}</p>}
        {form && (
          <form className="gap" onSubmit={(e) => void save(e)}>
            <p>Они на той же странице <b style={{ color: "#eef3ff", fontWeight: 600 }}>Settings</b>. Нужны именно Threads app ID и Threads app secret: у приложения есть и другая пара, она не подойдёт.</p>
            <label><span className="lab">Threads app ID</span><input className="fld" type="text" inputMode="numeric" autoComplete="off" required value={id} onChange={(e) => setId(e.target.value)} /></label>
            <label><span className="lab">Threads app secret</span><input className="fld" type="password" autoComplete="off" required value={secret} onChange={(e) => setSecret(e.target.value)} /></label>
            <div className="row"><Btn type="submit" className="pri" busy={saving}>{saving ? "Проверяю" : "Проверить и сохранить"}</Btn>{edit && <Btn onClick={() => setEdit(false)}>Отмена</Btn>}</div>
          </form>
        )}
      </Step>

      <Step n={4} ok={live.length > 0} on={s.threads && !live.length} title="Пригласите свой аккаунт">
        <ol>
          <li>В Settings нажмите <b>Add or Remove Threads Test Users</b>, потом <b>Add People</b> и выберите <b>Threads Testers</b>.</li>
          <li>Впишите ник аккаунта Threads и отправьте приглашение.</li>
          <li>Войдите в этот аккаунт, откройте <Out href="https://www.threads.com/settings/account">настройки Threads</Out>, раздел <b>Website permissions</b>, и примите приглашение.</li>
        </ol>
        <p>Так подключаются до 50 аккаунтов без проверки приложения. Каждому новому аккаунту нужно своё приглашение.</p>
      </Step>

      <Step n={5} ok={live.length > 0} on={s.threads && !live.length} title="Подключите аккаунт">
        {live.length > 0 ? <p>Подключено: {live.length}. <Link href="/accounts" className="txt">Добавить ещё</Link></p> : <><p>Threads покажет, что просит сайт. Нажмите «Разрешить».</p><div className="row" style={{ marginTop: 12 }}>{s.threads ? <a className="btn pri" href="/auth/threads/start">Войти через Threads</a> : <Btn disabled>Войти через Threads</Btn>}<Link href="/create" className="btn">Аккаунта ещё нет</Link></div></>}
        <Token />
      </Step>
    </section>
  );
}

/** Запасной путь, если вход через Threads не открывается. */
function Token() {
  const [token, setToken] = useState("");
  const [save, busy] = useAction(async (e: FormEvent) => { e.preventDefault(); const a = await api<{ username: string; name: string }>("POST", "/accounts/token", { token }); setToken(""); return a; }, (a) => `${nick(a)} подключён`);
  return <details className="sm mut more" style={{ marginTop: 12 }}><summary>Вход не открывается? Подключите по токену</summary><form className="gap" style={{ marginTop: 8 }} onSubmit={(e) => void save(e)}><p>Если вместо страницы с кнопкой «Разрешить» открылось приложение Threads, проще сделать этот шаг с компьютера. Второй путь: токен доступа Threads. Его можно получить в Graph API Explorer в кабинете Meta. Он даёт доступ к аккаунту, поэтому никому его не показывайте.</p><label><span className="vh">Токен</span><input className="fld" type="password" autoComplete="off" required value={token} placeholder="THAA…" onChange={(e) => setToken(e.target.value)} /></label><span><Btn type="submit" busy={busy}>Подключить по токену</Btn></span></form></details>;
}

function Claude({ s, site }: { s: SetupInfo; site: State }) {
  const [key, setKey] = useState(""), [edit, setEdit] = useState(false), [budget, setBudget] = useState(String(s.budget));
  const [save, saving] = useAction(async (e: FormEvent) => { e.preventDefault(); await api("PUT", "/setup/claude", { key }); setKey(""); setEdit(false); }, "Claude подключён");
  const [set, busy] = useAction((v: object) => api("PATCH", "/settings", v), "Сохранено");
  const limit = Number(budget.replace(",", "."));
  return (
    <section className="card stack" id="claude" style={{ gap: 16, scrollMarginTop: 16 }}>
      <div className="between"><h2>Claude</h2><span className={`chip ${s.claude ? "o" : "r"}`}>{s.claude ? "Подключён" : "Нужен ключ"}</span></div>
      {site.demo ? <p className="mut">В учебном режиме посты пишет заготовка, ключ не нужен.</p> : s.claudeFixed ? <p className="mut">Ключ задан на хостинге.</p> : s.claude && !edit ? <p className="mut">Ключ сохранён в зашифрованном виде. <button type="button" className="lnk" style={{ minHeight: 0 }} onClick={() => setEdit(true)}>Заменить</button></p> : (
        <form className="gap" onSubmit={(e) => void save(e)}>
          <p className="mut">Создайте ключ в <Out href="https://platform.claude.com/settings/keys">Claude Console</Out> и пополните там счёт. Это отдельный счёт, подписка Claude сюда не подходит.</p>
          <label><span className="lab">Ключ</span><input className="fld" type="password" autoComplete="off" required value={key} placeholder="sk-ant-…" onChange={(e) => setKey(e.target.value)} /></label>
          <div className="row"><Btn type="submit" className="pri" icon={KeyRound} busy={saving}>{saving ? "Проверяю" : "Проверить и сохранить"}</Btn>{edit && <Btn onClick={() => setEdit(false)}>Отмена</Btn>}</div>
        </form>
      )}
      <label><span className="lab">Кто пишет</span><select className="fld" value={s.model} disabled={busy} onChange={(e) => void set({ model: e.target.value as ModelId })}>{Object.entries(MODELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <form onSubmit={(e) => { e.preventDefault(); void set({ budget: limit }); }}>
        <label className="lab" htmlFor="budget">Не тратить больше, $ в месяц</label>
        <div style={{ display: "flex", gap: 10 }}><input className="fld" id="budget" type="text" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} />{limit !== s.budget && <Btn type="submit" busy={busy} disabled={!Number.isFinite(limit) || limit < 0 || budget.trim() === ""}>Сохранить</Btn>}</div>
        <div className="bar" style={{ marginTop: 12 }}><i style={{ width: `${s.budget ? Math.min(100, (s.spent / s.budget) * 100) : 100}%` }} /></div>
        <p className="sm mut" style={{ marginTop: 7 }}>В этом месяце потрачено {money(s.spent)} из {money(s.budget)}</p>
      </form>
    </section>
  );
}

function Common({ s, site }: { s: SetupInfo; site: State }) {
  const [set, busy] = useAction((v: object) => api("PATCH", "/settings", v), "Сохранено"), zones = Intl.supportedValuesOf("timeZone");
  const [out, leaving] = useAction(async () => { await api("POST", "/logout"); client.setQueryData<Session>(["session"], (s) => s && { ...s, in: false }); client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" }); });
  return (
    <section className="card">
      <h2 style={{ marginBottom: 6 }}>Общее</h2>
      <div className="set wrap"><label htmlFor="tz"><b style={{ fontWeight: 600 }}>Часовой пояс</b><span className="mut sm" style={{ display: "block" }}>По нему выходят посты, сейчас {site.time}</span></label><select className="fld" id="tz" style={{ maxWidth: 220 }} value={s.tz} disabled={busy} onChange={(e) => void set({ tz: e.target.value })}>{!zones.includes(s.tz) && <option>{s.tz}</option>}{zones.map((z) => <option key={z}>{z}</option>)}</select></div>
      <div className="set"><span><b style={{ fontWeight: 600 }}>Метка «сделано с ИИ»</b><span className="mut sm" style={{ display: "block" }}>Threads покажет её на постах, которые написал Claude</span></span><Switch on={s.aiLabel} busy={busy} label="Метка «сделано с ИИ»" onFlip={() => void set({ aiLabel: !s.aiLabel })} /></div>
      <div className="set"><span className="mut">Закончили работу на чужом устройстве?</span><Btn icon={LogOut} busy={leaving} onClick={() => void out()}>Выйти</Btn></div>
    </section>
  );
}

function Log({ site }: { site: State }) {
  const q = useEvents(), [all, setAll] = useState(false), list = (q.data ?? []).slice(0, all ? 60 : 6);
  const when = new Intl.DateTimeFormat("ru-RU", { timeZone: site.tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="card">
      <h2 style={{ marginBottom: 6 }}>Что происходило</h2>
      {!list.length && <p className="mut">Пока ничего.</p>}
      {list.map((e) => { const a = site.accounts.find((x) => x.id === e.accountId); return <div key={e.id} className="set" style={{ justifyContent: "flex-start", alignItems: "baseline", padding: "10px 0" }}><span className="sm dim" style={{ flex: "none", width: 92 }}>{when.format(e.at)}</span><span>{e.text}{a && !e.text.includes(a.username) && <span className="mut"> · {nick(a)}</span>}</span></div>; })}
      {!all && (q.data?.length ?? 0) > 6 && <Btn style={{ marginTop: 10 }} onClick={() => setAll(true)}>Показать больше</Btn>}
    </section>
  );
}
