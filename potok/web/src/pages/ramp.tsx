import { ShieldCheck, UserPlus } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { count, plural, RAMP_DAYS, RAMP_LINK_DAY, RAMP_PLAN, RAMP_TODO } from "../../../shared/rules.ts";
import type { Account, Post, State } from "../../../shared/types.ts";
import { api, client, toast, useAction, usePosts, useRampChecks } from "../api.ts";
import { shiftDay } from "../format.ts";
import { useOpenPost } from "../main.tsx";
import { Av, Btn, Head, look, nick } from "../ui.tsx";

export function RampPage({ site }: { site: State }) {
  const [, go] = useLocation(), id = Number(new URLSearchParams(useSearch()).get("id"));
  const list = site.accounts.filter((a) => a.rampDay && a.status !== "draft"), a = list.find((x) => x.id === id) ?? list[0];
  if (!a) return <Empty site={site} />;
  return (
    <>
      <Head title="Разгон новых аккаунтов" sub="Первые 14 дней постов мало, потом понемногу больше">
        {list.length > 1 && <div className="row" role="group" aria-label="Какой аккаунт">{list.map((x) => <button key={x.id} type="button" className={x.id === a.id ? "pill on key" : "pill key"} aria-pressed={x.id === a.id} style={{ paddingLeft: 7 }} onClick={() => go(`/ramp?id=${x.id}`)}><Av a={x} size={30} glow={false} />{nick(x)}</button>)}</div>}
      </Head>
      <Plan key={a.id} a={a} />
    </>
  );
}

function Empty({ site }: { site: State }) {
  const old = site.accounts.filter((a) => a.status === "active" && !a.rampDay);
  const [start, busy] = useAction((id: number) => api("PATCH", `/accounts/${id}`, { ramp: true }), `Разгон включён на ${RAMP_DAYS} дней`);
  return (
    <>
      <Head title="Разгон новых аккаунтов" sub="Новый профиль лучше начинать спокойно: Threads настороженно относится к тем, кто сразу много пишет" />
      <div className="g">
        <section className="neon s7"><h2 style={{ marginBottom: 14 }}>Как это работает</h2><Bars plan={RAMP_PLAN.map((n) => Array.from({ length: n }, () => "next" as const))} day={null} /><p className="mut" style={{ marginTop: 14 }}>Две недели сайт сам держит темп: от одного поста в день до четырёх. Ссылки появляются с {RAMP_LINK_DAY}-го дня. Вам остаётся короткий список живых дел на каждый день.</p></section>
        <section className="card s5 gap">
          <h2>Сейчас на разгоне никого нет</h2>
          {!old.length && <p className="mut">Разгон включится сам, когда вы создадите аккаунт с помощником и подключите его. У подключённых аккаунтов он включается в карточке.</p>}
          {old.length > 0 && <><p className="mut">Включить для подключённого аккаунта:</p>{old.slice(0, 6).map((a) => <div key={a.id} className="between"><span className="key"><Av a={a} size={36} />{nick(a)}</span><Btn disabled={busy} onClick={() => void start(a.id)}>Включить</Btn></div>)}</>}
          <Link href="/create" className="btn pri" style={{ marginTop: "auto" }}><UserPlus className="ic" aria-hidden="true" />Создать новый аккаунт</Link>
        </section>
      </div>
    </>
  );
}

type Block = "out" | "wait" | "next" | "miss";
function Bars({ plan, day }: { plan: Block[][]; day: number | null }) {
  const paint: Record<Block, React.CSSProperties> = {
    out: { border: "1.5px solid transparent", background: "linear-gradient(120deg, #2580ff, #7a4dff)", boxShadow: "0 0 16px rgba(80,110,255,0.7)" },
    wait: { border: "1.5px solid #ffc857", background: "rgba(255,200,87,0.14)", boxShadow: "0 0 16px rgba(255,200,87,0.4)" },
    next: { border: "1.5px dashed #5a70c2", background: "rgba(80,110,220,0.07)" },
    miss: { border: "1.5px solid rgba(130,155,230,.22)", background: "rgba(130,155,230,.08)" },
  };
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: "clamp(3px, .8vw, 9px)", height: 190 }}>
        {plan.map((blocks, i) => {
          const n = i + 1, now = n === day;
          return (
            <div key={n} className="gap" style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", gap: 9, height: "100%" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 5, width: "100%" }}>{blocks.map((b, k) => <i key={k} style={{ display: "block", height: 30, borderRadius: 9, ...paint[b] }} />)}</div>
              <span className="num" aria-label={`День ${n}`} style={{ display: "grid", placeItems: "center", width: "min(32px, 100%)", height: 28, borderRadius: 14, fontSize: 13, background: now ? "linear-gradient(100deg, #2563ff, #7038ff)" : undefined, color: now ? "#fff" : day && n < day ? "#dfe7ff" : "#8a9acd", boxShadow: now ? "0 0 18px rgba(82,92,255,0.9)" : undefined }}>{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Plan({ a }: { a: Account }) {
  const open = useOpenPost(), day = a.rampDay!, from = a.rampStart!, posts = usePosts(from, shiftDay(from, RAMP_DAYS - 1)), checks = useRampChecks(a.id), done = checks.data?.done ?? [];
  const mine = (posts.data ?? []).filter((p) => p.accountId === a.id), on = (n: number) => mine.filter((p) => p.day === shiftDay(from, n - 1));
  const plan = RAMP_PLAN.map((size, i): Block[] => {
    const list = on(i + 1), out = list.filter((p) => p.status === "published").length, wait = list.filter((p) => p.status === "review").length;
    const rest = Math.max(0, size - out - wait);
    // день рисуем снизу вверх: вышедшие внизу
    return [...Array<Block>(rest).fill(i + 1 < day ? "miss" : "next"), ...Array<Block>(wait).fill("wait"), ...Array<Block>(out).fill("out")];
  });
  const today = on(day).sort((x, y) => x.at - y.at), wait = today.filter((p) => p.status === "review").length, tomorrow = RAMP_PLAN[day];
  const [flip] = useAction((item: string, yes: boolean) => api("PUT", `/accounts/${a.id}/ramp`, { item, on: yes }));
  const tick = (item: string, yes: boolean) => {
    client.setQueryData<{ done: string[] }>(["ramp", a.id], { done: yes ? [...done, item] : done.filter((x) => x !== item) });
    void flip(item, yes).then(() => { if (yes && done.length === RAMP_TODO.length - 1) toast("На сегодня всё, отличная работа"); });
  };
  return (
    <div className="g">
      <section className="neon s12">
        <div className="hd"><h2>День {day} из {RAMP_DAYS}</h2><span className="mut">Сегодня {count(RAMP_PLAN[day - 1]!, "пост", "поста", "постов")}{wait ? `, ${count(wait, "ждёт", "ждут", "ждут")} вашей проверки` : ""}</span></div>
        <Bars plan={plan} day={day} />
        <div className="row sm mut" style={{ gap: "8px 22px", marginTop: 10 }}>
          <span className="key"><i style={{ width: 16, height: 16, borderRadius: 5, background: "linear-gradient(120deg, #2580ff, #7a4dff)", boxShadow: "0 0 10px #4d7dff" }} />пост вышел</span>
          <span className="key"><i style={{ width: 16, height: 16, border: "1.5px solid #ffc857", borderRadius: 5 }} />ждёт вас</span>
          <span className="key"><i style={{ width: 16, height: 16, border: "1.5px dashed #6a82d8", borderRadius: 5 }} />впереди</span>
          <span>{day < RAMP_LINK_DAY ? `Ссылки появятся с ${RAMP_LINK_DAY}-го дня` : "Ссылки уже можно"}</span>
        </div>
      </section>
      <section className="card s6">
        <div className="hd"><h2>Сделайте сами сегодня</h2><span className="mut">{done.length} из {RAMP_TODO.length}</span></div>
        {RAMP_TODO.map((t) => { const yes = done.includes(t.id); return <label key={t.id} className="ck"><input type="checkbox" checked={yes} disabled={!checks.data} onChange={() => tick(t.id, !yes)} /><span><b style={{ fontWeight: 600, color: yes ? "#a9b8e2" : "#fff" }}>{t.title}</b><span className="mut" style={{ display: "block", fontSize: 15 }}>{t.text}</span></span></label>; })}
      </section>
      <section className="card s6">
        <div className="hd"><h2>Сайт делает сам</h2></div>
        {!today.length && <p className="mut" style={{ padding: "6px 0 14px" }}>{a.autopilot ? "На сегодня постов больше нет." : <>Автопилот выключен, постов сам сайт не пишет. <Link href={`/accounts/${a.id}`} className="txt">Включить</Link></>}</p>}
        {today.map((p) => <Today key={p.id} p={p} open={() => open(p.id)} />)}
        {tomorrow !== undefined && a.autopilot && <Line when="Завтра" title={`Ещё ${count(tomorrow, "пост", "поста", "постов")}`} text={a.mode === "auto" ? "Выйдут сами по расписанию" : `${plural(tomorrow, "Подождёт", "Подождут", "Подождут")} вашего одобрения`} />}
        <div className="hint good" style={{ marginTop: 6 }}><ShieldCheck className="ic" aria-hidden="true" /><div>Лайки и подписки сайт не накручивает: за это Threads блокирует аккаунты.</div></div>
      </section>
    </div>
  );
}

function Today({ p, open }: { p: Post; open: () => void }) {
  return <button type="button" onClick={open} style={{ display: "block", width: "100%", padding: 0, border: 0, background: "none", textAlign: "left" }}><Line when={p.time} title={look(p).word} text={p.text} /></button>;
}
function Line({ when, title, text }: { when: string; title: string; text: string }) {
  return <span style={{ display: "flex", gap: 14, padding: "14px 0", borderTop: "1px solid rgba(128,160,255,0.14)" }}><span className="num" style={{ flex: "none", width: 66, fontSize: 14, lineHeight: 1.7 }}>{when}</span><span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{title}</b><span className="mut c2" style={{ fontSize: 15 }}>{text}</span></span></span>;
}
