import { ArrowLeft, ExternalLink, Pause, Play, Plus, RotateCcw, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { count, LINK_MODES, parseTime, plural, RAMP_DAYS, TONES, type LinkMode } from "../../../shared/rules.ts";
import type { Account, State, Written } from "../../../shared/types.ts";
import { api, toast, useAction } from "../api.ts";
import { signed, short } from "../format.ts";
import { Av, Btn, CopyBtn, Head, Hint, nick, Switch } from "../ui.tsx";
import { Connect } from "./accounts.tsx";
import { Steps } from "./create.tsx";

const FIELDS = ["topic", "audience", "tones", "facts", "avoid", "lang", "link", "linkMode", "cta", "times", "mode"] as const;
type Form = Pick<Account, (typeof FIELDS)[number]>;
const formOf = (a: Account): Form => Object.fromEntries(FIELDS.map((k) => [k, a[k]])) as unknown as Form;

export function AccountPage({ site, id }: { site: State; id: number }) {
  const a = site.accounts.find((x) => x.id === id);
  if (!a) return <section className="card center"><h2>Такого аккаунта на сайте нет</h2><Link href="/accounts" className="btn">Все аккаунты</Link></section>;
  return a.status === "draft" ? <Draft site={site} a={a} /> : <Card site={site} a={a} />;
}

const Back = () => <Link href="/accounts" className="lnk" style={{ marginTop: -8 }}><ArrowLeft className="ic" aria-hidden="true" />Все аккаунты</Link>;

/** Профиль придуман, но в Threads его ещё нет или он не подключён. */
function Draft({ site, a }: { site: State; a: Account }) {
  const [, go] = useLocation(), [name, setName] = useState(a.name), [username, setUsername] = useState(a.username), [bio, setBio] = useState(a.bio);
  const dirty = name !== a.name || username !== a.username || bio !== a.bio;
  const [save, saving] = useAction(() => api("PATCH", `/accounts/${a.id}`, { name, username, bio }), "Сохранено");
  const [drop, dropping] = useAction(async () => { await api("DELETE", `/accounts/${a.id}`); go("/accounts"); }, "Заготовка удалена");
  const field = (label: string, value: string, set: (v: string) => void, max: number, rows = 0) => (
    <label><span className="lab">{label}</span><span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>{rows ? <textarea className="fld" rows={rows} maxLength={max} value={value} onChange={(e) => set(e.target.value)} /> : <input className="fld" type="text" maxLength={max} value={value} onChange={(e) => set(e.target.value)} />}<CopyBtn text={value} label={`Скопировать: ${label}`} bare /></span></label>
  );
  return (
    <>
      <Back />
      <Head title={a.name || nick(a)} sub="Создайте этот профиль в Threads и подключите его к сайту"><Btn icon={Trash2} busy={dropping} onClick={() => void drop()}>Удалить заготовку</Btn></Head>
      <div className="g">
        <section className="card s7"><h2 style={{ marginBottom: 12 }}>Как создать аккаунт в Threads</h2><Steps connect={false} /></section>
        <div className="s5 col">
          <section className="card stack">
            <h2>Что вписать в профиль</h2>
            {field("Имя", name, setName, 60)}{field("Ник", username, setUsername, 30)}{field("О себе", bio, setBio, 150, 4)}
            {dirty && <Btn className="pri" busy={saving} onClick={() => void save()}>Сохранить</Btn>}
          </section>
          <Connect site={site} accountId={a.id} title="Профиль готов? Подключите" />
        </div>
      </div>
    </>
  );
}

function Card({ site, a }: { site: State; a: Account }) {
  const [, go] = useLocation(), asked = new URLSearchParams(useSearch()), fresh = asked.has("connected"), twin = asked.has("again");
  const [form, setForm] = useState(() => formOf(a)), [sample, setSample] = useState<Written | null>(null), [ask, setAsk] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const saved = JSON.stringify(formOf(a)), dirty = JSON.stringify(form) !== saved, runs = a.autopilot && !a.paused;
  // сервер мог поправить значения (например, порядок времени): подхватываем их, если человек ничего не менял
  const [base, setBase] = useState(saved);
  useEffect(() => { if (saved !== base) { if (JSON.stringify(form) === base) setForm(formOf(a)); setBase(saved); } }, [saved, base]);

  const patch = async (more: object = {}) => {
    const change = Object.fromEntries(FIELDS.filter((k) => JSON.stringify(form[k]) !== JSON.stringify(a[k])).map((k) => [k, form[k]]));
    const next = await api<Account>("PATCH", `/accounts/${a.id}`, { ...change, ...more });
    setForm(formOf(next));
    setBase(JSON.stringify(formOf(next)));
  };
  const [save, saving] = useAction(() => patch(), "Сохранено");
  const [pilot, piloting] = useAction((on: boolean) => patch({ autopilot: on }), a.autopilot ? "Автопилот этого аккаунта выключен" : "Готово! Claude уже пишет первые посты");
  const [ramp, ramping] = useAction((on: boolean) => patch({ ramp: on }), a.rampDay ? "Разгон выключен" : `Разгон включён на ${RAMP_DAYS} дней`);
  const [pause, pausing] = useAction((paused: boolean) => api("PATCH", `/accounts/${a.id}`, { paused }), a.paused ? "Аккаунт снова работает" : "Аккаунт на паузе, посты ждут");
  const [show, showing] = useAction(async () => { if (dirty) await patch(); setSample(await api<Written>("POST", "/ai/write", { accountId: a.id, topic: "", previous: sample?.text })); });
  const [again, rewriting] = useAction(() => api("POST", `/accounts/${a.id}/rewrite`), "Claude пишет план заново. Посты, которые вы правили, остались");
  const [resume, resuming] = useAction(() => api("POST", `/accounts/${a.id}/resume`), "Пробую снова");
  const [drop, dropping] = useAction(async () => { await api("DELETE", `/accounts/${a.id}`); go("/accounts"); }, "Аккаунт убран с сайта. В Threads он остался");

  return (
    <>
      <Back />
      <header className="top" style={{ marginTop: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}><Av a={a} size={68} /><div><h1 style={{ overflowWrap: "anywhere" }}>{nick(a)}</h1><p className="mut x-sm">{a.followers === null ? "Цифры появятся через минуту" : `${short(a.followers)} ${plural(a.followers >= 10_000 ? 5 : a.followers, "подписчик", "подписчика", "подписчиков")}${a.followersWeek ? `, за неделю ${signed(a.followersWeek)}` : ""}`}</p></div></div>
        <div className="row">
          <a className="btn sq" href={`https://www.threads.com/@${a.username}`} target="_blank" rel="noreferrer" aria-label="Открыть профиль в Threads"><ExternalLink className="ic" aria-hidden="true" /></a>
          {a.status === "active" && <Btn icon={a.paused ? Play : Pause} busy={pausing} onClick={() => void pause(!a.paused)}>{a.paused ? "Снять с паузы" : "Пауза"}</Btn>}
          <Btn className={dirty ? "pri" : ""} busy={saving} disabled={!dirty} onClick={() => void save()}>{dirty ? "Сохранить" : "Сохранено"}</Btn>
        </div>
      </header>
      <div className="stack">
        {fresh && a.status === "active" && <Hint kind="good"><b>{nick(a)} подключён.</b> {a.topic ? "Проверьте настройки и включите автопилот." : "Осталось рассказать, о чём он, и включить автопилот. Если аккаунт новый, включите и разгон."}</Hint>}
        {twin && <Hint kind="warn"><b>Это снова {nick(a)}, он уже был на сайте.</b> В этом браузере вы вошли в Threads именно под ним. Чтобы добавить другой аккаунт, откройте <Link href="/accounts" className="txt">«Аккаунты»</Link>, нажмите «Подключить» и возьмите ссылку для другого браузера.</Hint>}
        {a.status === "reauth" && <div className="stack"><Hint kind="stop">{a.reason || "Доступ к аккаунту закончился"}. Посты ждут и выйдут после подключения.</Hint><Connect site={site} accountId={a.id} title="Подключить снова" /></div>}
        {a.status === "blocked" && <><Hint kind="stop">{a.reason || "Threads временно ограничил аккаунт"}. Откройте Threads и посмотрите, что он просит. Пока ограничение не снято, сайт ничего не публикует.</Hint><span><Btn busy={resuming} onClick={() => void resume()}>Ограничение снято, продолжить</Btn></span></>}
        {a.paused && <Hint kind="warn">Аккаунт на паузе: посты остаются в плане, но не выходят.</Hint>}
        <div className="g">
          <section className="card s7 stack" style={{ gap: 20 }}>
            <h2>О чём писать</h2>
            <label><span className="lab">О чём аккаунт</span><textarea className="fld" rows={3} value={form.topic} placeholder="Например: учу снимать короткие ролики на телефон, показываю свои удачи и ошибки" onChange={(e) => set("topic", e.target.value)} /></label>
            <label><span className="lab">Кто его читает</span><input className="fld" type="text" value={form.audience} placeholder="Например: новички, которые хотят вести блог" onChange={(e) => set("audience", e.target.value)} /></label>
            <div role="group" aria-label="Как говорит"><div className="lab">Как говорит</div><div className="row">{TONES.map((t) => { const on = form.tones.includes(t); return <button key={t} type="button" className={on ? "pill on" : "pill"} aria-pressed={on} onClick={() => set("tones", on ? form.tones.filter((x) => x !== t) : [...form.tones, t])}>{t}</button>; })}</div></div>
            <label style={{ flex: 1, display: "flex", flexDirection: "column" }}><span className="lab">Факты, на которые можно опираться</span><textarea className="fld" rows={5} value={form.facts} placeholder="Ваши настоящие цифры, истории, цены, опыт. По одному в строке" onChange={(e) => set("facts", e.target.value)} style={{ flex: "1 0 auto" }} /><span className="sm mut" style={{ display: "flex", gap: 8, marginTop: 9 }}><ShieldCheck className="ic" aria-hidden="true" style={{ color: "#3df5b4" }} />Доходы, истории и отзывы, которых здесь нет, Claude не придумывает</span></label>
            <label><span className="lab">Чего не писать <span className="mut">(по желанию)</span></span><input className="fld" type="text" value={form.avoid} placeholder="Например: политика, чужие имена" onChange={(e) => set("avoid", e.target.value)} /></label>
            <div className="duo wide">
              <label><span className="lab">Куда ведём людей</span><input className="fld" type="url" inputMode="url" value={form.link} placeholder="https://t.me/…" onChange={(e) => set("link", e.target.value)} /></label>
              <label><span className="lab">Ссылку ставить</span><select className="fld" value={form.linkMode} onChange={(e) => set("linkMode", e.target.value as LinkMode)}>{Object.entries(LINK_MODES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
              <label><span className="lab">Куда зовём <span className="mut">(по желанию)</span></span><input className="fld" type="text" value={form.cta} placeholder="Например: в бесплатный урок" onChange={(e) => set("cta", e.target.value)} /></label>
              <label><span className="lab">Язык постов</span><input className="fld" type="text" value={form.lang} onChange={(e) => set("lang", e.target.value)} /></label>
            </div>
          </section>
          <div className="s5 col">
            <section className="neon gap">
              <div className="between"><h2>Автопилот</h2><Switch on={a.autopilot} busy={piloting} label="Автопилот этого аккаунта" onFlip={() => void pilot(!a.autopilot)} /></div>
              <p className="mut">{runs ? `Claude держит посты готовыми на три дня вперёд. ${form.mode === "auto" ? "Они выходят сами." : "Каждый ждёт вашего одобрения."}` : "Включите, и Claude начнёт сам писать посты по расписанию ниже."}</p>
              {!form.topic.trim() && <Hint kind="warn">Сначала напишите, о чём аккаунт.</Hint>}
              <div role="group" aria-label="Когда пост готов" className="duo" style={{ gap: 10 }}>
                {([["review", "Показывать мне", "Без одобрения не выйдет"], ["auto", "Публиковать сразу", "Посты выходят сами"]] as const).map(([key, name, text]) => <button key={key} type="button" className={form.mode === key ? "opt on" : "opt"} aria-pressed={form.mode === key} onClick={() => set("mode", key)}><b style={{ fontWeight: 600 }}>{name}</b><span className="mut sm" style={{ display: "block" }}>{text}</span></button>)}
              </div>
              <div className="set" style={{ paddingBottom: 0 }}><span><b style={{ fontWeight: 600 }}>Разгон нового аккаунта</b><span className="mut sm" style={{ display: "block" }}>{a.rampDay ? <>День {a.rampDay} из {RAMP_DAYS}. <Link href={`/ramp?id=${a.id}`} className="txt">Подробнее</Link></> : "14 дней: сначала пост в день, потом больше"}</span></span><Switch on={a.rampDay !== null} busy={ramping} label="Разгон нового аккаунта" onFlip={() => void ramp(!a.rampDay)} /></div>
            </section>
            <Times value={form.times} onChange={(t) => set("times", t)} ramp={a.rampDay !== null} />
            <section className="card">
              <div className="hd"><h2 className="key"><Sparkles className="ic lit" aria-hidden="true" />Claude напишет так</h2></div>
              {sample ? <p className="pre" style={{ fontSize: 19, lineHeight: 1.42, textWrap: "pretty" }}>{sample.text}</p> : <p className="mut">Посмотрите пример, прежде чем включать автопилот. В план он не попадёт.</p>}
              <div className="row" style={{ marginTop: 16 }}><Btn icon={sample ? RotateCcw : Sparkles} busy={showing} onClick={() => void show()}>{showing ? "Пишу" : sample ? "Ещё вариант" : dirty ? "Сохранить и показать" : "Показать пример"}</Btn>{a.autopilot && <Btn busy={rewriting || site.writing} onClick={() => void again()}>Написать план заново</Btn>}</div>
            </section>
          </div>
          <section className="card s12 between" style={{ flexWrap: "wrap" }}>
            <p className="mut" style={{ flex: "1 1 300px" }}>Убрать аккаунт с сайта. Его посты и статистика здесь сотрутся, в самом Threads ничего не изменится.</p>
            {ask ? <span className="row"><Btn className="bad" icon={Trash2} busy={dropping} onClick={() => void drop()}>Да, убрать {nick(a)}</Btn><Btn onClick={() => setAsk(false)}>Оставить</Btn></span> : <Btn icon={Trash2} onClick={() => setAsk(true)}>Убрать с сайта</Btn>}
          </section>
        </div>
      </div>
    </>
  );
}

function Times({ value, onChange, ramp }: { value: string[]; onChange: (t: string[]) => void; ramp: boolean }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = parseTime(draft);
    if (!t) return toast("Время укажите так: 19:40", true);
    if (value.length >= 12) return toast("Больше 12 постов в день не ставим", true);
    onChange([...new Set([...value, t])].sort());
    setDraft("");
  };
  const x = (t: string) => `${((Number(t.slice(0, 2)) * 60 + Number(t.slice(3))) / 1440) * 100}%`;
  return (
    <section className="card">
      <div className="hd"><h2>Когда выходить</h2><span className="mut">{count(value.length, "пост", "поста", "постов")} в день</span></div>
      <div aria-hidden="true" style={{ position: "relative", height: 58, margin: "4px 10px 6px" }}>
        <span style={{ position: "absolute", left: 0, right: 0, top: 14, height: 4, borderRadius: 2, background: "linear-gradient(90deg, #2ee6ff, #4d7dff, #b14dff)", boxShadow: "0 0 16px rgba(80,140,255,0.85)" }} />
        {value.map((t) => <span key={t} style={{ position: "absolute", left: x(t), top: 6, width: 20, height: 20, marginLeft: -10, border: "4px solid #fff", borderRadius: "50%", background: "#3f7bff", boxShadow: "0 0 16px 3px rgba(80,160,255,0.95)" }} />)}
        {["6:00", "12:00", "18:00"].map((t, i) => <span key={t} className="sm dim" style={{ position: "absolute", left: `${(i + 1) * 25}%`, top: 36, transform: "translateX(-50%)" }}>{t}</span>)}
      </div>
      <div className="row">
        {value.map((t) => <span key={t} className="tm"><span className="num" style={{ fontSize: 14 }}>{t}</span><button type="button" aria-label={`Убрать ${t}`} disabled={value.length === 1} onClick={() => onChange(value.filter((x2) => x2 !== t))}><X className="ic" aria-hidden="true" /></button></span>)}
      </div>
      <form className="row" style={{ marginTop: 14 }} onSubmit={(e) => { e.preventDefault(); add(); }}><label><span className="vh">Добавить время</span><input className="fld" type="time" required value={draft} onChange={(e) => setDraft(e.target.value)} style={{ width: 130 }} /></label><button type="submit" className="btn"><Plus className="ic" aria-hidden="true" />Добавить</button></form>
      {ramp && <p className="mut sm" style={{ marginTop: 12 }}>Пока идёт разгон, занята только часть этих времён.</p>}
    </section>
  );
}
