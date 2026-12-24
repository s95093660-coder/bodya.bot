/** Помощник создания аккаунта: придумывает профиль и ведёт по шагам регистрации в Threads. */
import { ArrowRight, Smartphone, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import type { Account, Persona, State } from "../../../shared/types.ts";
import { api, useAction } from "../api.ts";
import { Av, Btn, CopyBtn, Head, Hint, Out } from "../ui.tsx";
import { Connect } from "./accounts.tsx";

export function CreatePage({ site }: { site: State }) {
  const [, go] = useLocation(), [topic, setTopic] = useState(""), [list, setList] = useState<Persona[]>([]), [n, setN] = useState(0), p = list[n];
  const [think, thinking] = useAction(async () => { setList(await api<Persona[]>("POST", "/ai/persona", { topic })); setN(0); });
  const [keep, keeping] = useAction(async () => { const a = await api<Account>("POST", "/accounts", { topic, name: p!.name, nick: p!.nick, bio: p!.bio, posts: p!.posts }); go(`/accounts/${a.id}`); }, "Профиль сохранён. Теперь создайте его в Threads");
  const color = site.accounts.length % 8;
  return (
    <>
      <Head title="Новый аккаунт" sub="Claude придумывает профиль, вы регистрируете его в Threads" />
      <div className="g">
        <div className="s7 col">
          <section className="card">
            <form onSubmit={(e) => { e.preventDefault(); void think(); }}>
              <label><span className="lab">О чём будет аккаунт</span><textarea className="fld" rows={2} required value={topic} placeholder="Например: учусь снимать на плёнку и показываю, что получается" onChange={(e) => setTopic(e.target.value)} /></label>
              <Btn type="submit" className={list.length ? "" : "pri"} icon={Sparkles} busy={thinking} disabled={!topic.trim()} style={{ marginTop: 14 }}>{thinking ? "Придумываю" : list.length ? "Другие варианты" : "Придумать профиль"}</Btn>
            </form>
            {list.length > 0 && <div className="trio-f" role="group" aria-label="Варианты профиля">{list.map((x, i) => <button key={x.nick} type="button" className={i === n ? "opt on" : "opt"} aria-pressed={i === n} onClick={() => setN(i)}><b style={{ fontWeight: 600 }}>{x.name}</b><span className="mut sm cut" style={{ display: "block" }}>@{x.nick}</span></button>)}</div>}
          </section>
          <section className="card"><h2 style={{ marginBottom: 12 }}>Как создать аккаунт и добавить его сюда</h2><Steps connect /></section>
        </div>
        <div className="s5 col">
          {p ? (
            <>
              <section className="neon" aria-label="Каким будет профиль">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}><div><div style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.2 }}>{p.name}</div><div className="mut" style={{ marginTop: 3 }}>@{p.nick}</div></div><Av a={{ color, avatar: "", username: p.nick, name: p.name }} size={78} /></div>
                <p style={{ margin: "14px 0", fontSize: 17, textWrap: "pretty" }}>{p.bio}</p>
                <p className="mut sm">На аватар: {p.avatar}</p>
                <div className="row" style={{ marginTop: 16 }}><CopyBtn text={p.name} label="Имя" /><CopyBtn text={p.nick} label="Ник" /><CopyBtn text={p.bio} label="О себе" /></div>
                <Btn className="pri" busy={keeping} style={{ width: "100%", marginTop: 14 }} onClick={() => void keep()}>Взять этот профиль<ArrowRight className="ic" aria-hidden="true" /></Btn>
              </section>
              <section className="card">
                <div className="hd"><h2>Первые три дня</h2></div>
                {p.posts.map((t, i) => <div key={i} className="q" style={{ alignItems: "flex-start", gap: 14 }}><span className="num dot">{i + 1}</span><p className="pre" style={{ flex: 1 }}>{t}</p></div>)}
                <p className="mut sm" style={{ marginTop: 12 }}>Эти посты сами встанут в план, когда вы подключите аккаунт, и подождут одобрения.</p>
              </section>
            </>
          ) : <><Hint>Напишите тему, и здесь появятся имя, ник, описание, идея для аватара и первые три поста.</Hint><Connect site={site} title="Аккаунт уже есть? Подключите" /></>}
        </div>
      </div>
    </>
  );
}

/** Шаги по официальной справке Threads. */
export function Steps({ connect }: { connect: boolean }) {
  const list = [
    { t: "Заведите аккаунт Instagram или Facebook", d: <>Профиль Threads привязан к нему: на один аккаунт Instagram или Facebook приходится один профиль Threads. Для каждого нового профиля нужен свой.</> },
    { t: "Войдите в приложение Threads", d: <ol><li>Скачайте Threads из App Store или Google Play и откройте.</li><li>Нажмите <b>«Продолжить с аккаунтом Instagram»</b>, введите имя и пароль, потом <b>«Войти»</b> и <b>«Подтвердить»</b>.</li><li>Выберите <b>общедоступный</b> профиль. С 22 марта 2027 года Meta разрешит подключать к сайтам только открытые профили людей старше 18 лет.</li><li>Нажмите <b>«Продолжить»</b> и <b>«Присоединиться к Threads»</b>.</li></ol> },
    { t: "Уже есть один профиль? Добавьте второй", d: <>В Threads: <b>«Профиль»</b>, <b>«Меню»</b>, <b>«Переключить профиль»</b>, <b>«Добавить профиль»</b>, затем <b>«Войти с другим аккаунтом Instagram»</b>.</> },
    { t: "Заполните профиль", d: <>Вставьте имя и описание, поставьте аватар. С пустым профилем подписываются неохотно.</> },
    ...(connect ? [{ t: "Подключите его к сайту", d: <>В кабинете Meta добавьте ник в Threads Testers, примите приглашение в настройках Threads, потом нажмите «Войти через Threads» в разделе <Link href="/accounts" className="txt">«Аккаунты»</Link>. Подробно каждый шаг описан в разделе <Link href="/setup" className="txt">«Подключение»</Link>.</> }] : []),
  ];
  return (
    <>
      {list.map((s, i) => <div key={s.t} className="step"><span className="no num">{i + 1}</span><div><h3>{s.t}</h3><div className="mut">{s.d}</div></div></div>)}
      <div className="hint" style={{ marginTop: 4 }}><Smartphone className="ic" aria-hidden="true" /><div>Регистрировать аккаунты сам сайт не может: Meta запрещает создавать их автоматически и блокирует такие профили. Шаги взяты из <Out href="https://help.threads.com/1747515265645443/">справки Threads</Out>.</div></div>
    </>
  );
}
