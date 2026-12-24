import { Check, ChevronRight, Eye, MessageCircle, Pencil, Sparkles, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { count, plural, RAMP_DAYS } from "../../../shared/rules.ts";
import type { Post, State, Written } from "../../../shared/types.ts";
import { api, carry, useAction, usePosts, useStats } from "../api.ts";
import { WeekChart } from "../chart.tsx";
import { dayWord, shiftDay } from "../format.ts";
import { useOpenPost } from "../main.tsx";
import { Av, Btn, Hint, Head, nick, PostChip, Wait, Who } from "../ui.tsx";

const LIVE = new Set<Post["status"]>(["scheduled", "publishing", "review", "failed"]);

export function HomePage({ site }: { site: State }) {
  const live = site.accounts.filter((a) => a.status !== "draft");
  return live.length ? <Board site={site} /> : <><Head title="Запустим первый аккаунт" sub="Четыре шага, и сайт начнёт писать и публиковать сам" /><Start site={site} /></>;
}

/** Что осталось сделать, чтобы всё заработало. */
function Start({ site }: { site: State }) {
  const live = site.accounts.filter((a) => a.status !== "draft"), first = live.find((a) => !a.autopilot) ?? live[0];
  const steps = [
    { ok: site.setup.threads, title: "Познакомьте сайт с Threads", text: "Один раз создайте приложение в кабинете Meta. На странице есть все адреса и пошаговая подсказка", href: "/setup", go: "Открыть подсказку" },
    { ok: live.length > 0, title: "Подключите аккаунт Threads", text: "Нажмите «Разрешить» на странице Threads. Пароль сайт не видит", href: "/accounts", go: "Подключить" },
    { ok: site.setup.claude, title: "Дайте сайту ключ Claude", text: "С ним сайт пишет посты и ответы", href: "/setup#claude", go: "Вставить ключ" },
    { ok: live.some((a) => a.autopilot), title: "Расскажите, о чём аккаунт, и включите автопилот", text: "Пары предложений достаточно", href: first ? `/accounts/${first.id}` : "/accounts", go: "Рассказать" },
  ];
  const now = steps.findIndex((s) => !s.ok);
  if (now < 0) return null;
  return (
    <section className="neon" style={{ marginBottom: 18 }}>
      <div className="hd"><h2>Что осталось сделать</h2><span className="mut">{steps.filter((s) => s.ok).length} из {steps.length}</span></div>
      {steps.map((s, i) => (
        <div key={s.title} className={s.ok ? "step ok" : i === now ? "step on" : "step"}>
          <span className="no num">{s.ok ? <Check className="ic" aria-label="Готово" /> : i + 1}</span>
          <div><h3>{s.title}</h3>{!s.ok && <p>{s.text}</p>}
            {i === now && <div className="row" style={{ marginTop: 14 }}><Link href={s.href} className="btn pri">{s.go}</Link>{i === 1 && <Link href="/create" className="btn">Аккаунта ещё нет, создать</Link>}</div>}
          </div>
        </div>
      ))}
    </section>
  );
}

function Board({ site }: { site: State }) {
  const open = useOpenPost(), stats = useStats(), posts = usePosts(site.today, shiftDay(site.today, 2));
  const today = (posts.data ?? []).filter((p) => p.day === site.today && p.status !== "skipped");
  const { review, failed, replies } = site.counters;
  const ready = site.setup.threads && site.setup.claude && site.accounts.some((a) => a.autopilot);
  const ramp = site.accounts.filter((a) => a.rampDay && a.status !== "draft");
  // сначала то, что требует внимания, потом ближайшие, потом уже вышедшие
  const coming = (posts.data ?? []).filter((p) => LIVE.has(p.status)), out = today.filter((p) => p.status === "published").reverse();
  const queue = [...coming.filter((p) => p.status === "failed"), ...coming.filter((p) => p.status !== "failed"), ...out].slice(0, 6);
  const first = (s: Post["status"]) => coming.find((p) => p.status === s);

  return (
    <>
      <Head title={today.length ? `Сегодня ${plural(today.length, "выйдет", "выйдут", "выйдет")} ${count(today.length, "пост", "поста", "постов")}` : "Сегодня постов нет"} sub={`Claude пишет, сайт публикует по расписанию. ${count(site.accounts.filter((a) => a.status === "active").length, "аккаунт", "аккаунта", "аккаунтов")} на связи`}>
        <div className="row">
          {failed > 0 && (first("failed") ? <button type="button" className="chip x" onClick={() => open(first("failed")!.id)}><TriangleAlert className="ic" aria-hidden="true" />{failed} не {plural(failed, "вышел", "вышли", "вышли")}</button> : <Link href="/calendar" className="chip x tall"><TriangleAlert className="ic" aria-hidden="true" />{failed} не {plural(failed, "вышел", "вышли", "вышли")}</Link>)}
          {review > 0 && <Link href="/calendar?look=review" className="chip r tall"><Eye className="ic" aria-hidden="true" />{count(review, "пост ждёт", "поста ждут", "постов ждут")} вас</Link>}
          {replies > 0 && <Link href="/replies" className="chip p tall"><MessageCircle className="ic" aria-hidden="true" />{count(replies, "новый комментарий", "новых комментария", "новых комментариев")}</Link>}
        </div>
      </Head>
      {!ready && <Start site={site} />}
      {site.spend.stopped && <div style={{ marginBottom: 18 }}><Hint kind="warn">Месячный предел на Claude исчерпан, новые посты не пишутся. <Link href="/setup#claude" className="txt">Поднять предел</Link></Hint></div>}
      <div className="g">
        {stats.data ? <WeekChart stats={stats.data} more className="s8" /> : <div className="s8"><Wait q={stats} height={420} /></div>}
        <Ring posts={today} />
        <section className="card s7">
          <div className="hd"><h2>Ближайшие посты</h2><Link href="/calendar" className="lnk">Весь календарь<ChevronRight className="ic" aria-hidden="true" /></Link></div>
          {!posts.data && <Wait q={posts} />}
          {posts.data && !queue.length && <div className="center"><p>На ближайшие дни ничего не запланировано. Включите автопилот в карточке аккаунта или напишите пост сами.</p><Link href="/new" className="btn">Написать пост</Link></div>}
          {queue.map((p) => <Row key={p.id} post={p} site={site} />)}
        </section>
        <div className="s5 col two">
          <Quick site={site} />
          {ramp.length > 0 && (
            <section className="card">
              <div className="hd"><h2>Разгон новых</h2><Link href="/ramp" className="lnk">Подробнее<ChevronRight className="ic" aria-hidden="true" /></Link></div>
              {ramp.map((a) => (
                <Link key={a.id} href={`/ramp?id=${a.id}`} className="q" style={{ gap: 14, textDecoration: "none" }}>
                  <Av a={a} />
                  <span style={{ flex: 1 }}><span className="between" style={{ marginBottom: 8 }}><b className="cut" style={{ fontWeight: 600 }}>{nick(a)}</b><span className="mut" style={{ whiteSpace: "nowrap" }}>день {a.rampDay} из {RAMP_DAYS}</span></span><span className="bar" style={{ display: "block" }}><i style={{ width: `${(a.rampDay! / RAMP_DAYS) * 100}%` }} /></span></span>
                </Link>
              ))}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ post: p, site }: { post: Post; site: State }) {
  const open = useOpenPost(), a = site.accounts.find((x) => x.id === p.accountId);
  const [ok, busy] = useAction(() => api("POST", `/posts/${p.id}/approve`), "Одобрено, пост выйдет в своё время");
  return (
    <div className="q">
      <span className="num" style={{ flex: "none", width: 56, fontSize: 15, lineHeight: 1.3 }}>{p.time}{p.day !== site.today && <span className="dim" style={{ display: "block", font: "400 12px 'Onest Variable'" }}>{dayWord(p.day, site.today).toLowerCase()}</span>}</span>
      <button type="button" className="q-b" onClick={() => open(p.id)}>
        <Av a={a} />
        <span style={{ flex: 1 }}><span className="cut" style={{ display: "block", fontWeight: 500 }}>{p.text || "Картинка без текста"}</span><span className="cut sm dim" style={{ display: "block" }}>{nick(a)}</span></span>
      </button>
      {p.status === "review" ? (
        <span className="q-a"><Btn className="sq ok" aria-label="Одобрить" busy={busy} onClick={() => void ok()}>{!busy && <Check className="ic" aria-hidden="true" />}</Btn><button type="button" className="btn sq" aria-label="Изменить" onClick={() => open(p.id)}><Pencil className="ic" aria-hidden="true" /></button></span>
      ) : p.status === "failed" ? <button type="button" className="btn bad q-a" onClick={() => open(p.id)}>Исправить</button> : <PostChip post={p} className="q-a" />}
    </div>
  );
}

/** Кольцо дня: сколько вышло, ждёт и сорвалось. */
function Ring({ posts }: { posts: Post[] }) {
  const n = (...s: Post["status"][]) => posts.filter((p) => s.includes(p.status)).length;
  const done = n("published"), plan = n("scheduled", "publishing"), wait = n("review"), bad = n("failed"), total = posts.length;
  const arcs = (from: number, len: number) => Array.from({ length: len }, (_, i) => arc(from + i, total)).join("");
  const layer = (d: string, stroke: string, light: string) => d && <div aria-hidden="true" className="fill" style={{ filter: `drop-shadow(0 0 9px ${light})` }}><svg viewBox="6 6 248 248" className="fill"><path d={d} fill="none" stroke={stroke} strokeWidth="18" /></svg></div>;
  const rows: [string, number, React.CSSProperties][] = [
    ["Вышли", done, { borderRadius: "50%", background: "#4d8dff", boxShadow: "0 0 10px #4d8dff" }],
    ["По плану", plan, { borderRadius: "50%", border: "3px solid #5d76d6" }],
    ["Проверить", wait, { transform: "rotate(45deg) scale(.92)", background: "#ffc857", boxShadow: "0 0 10px #ffc857" }],
    ["Не вышли", bad, { borderRadius: 3, background: "#ff5c82", boxShadow: "0 0 10px #ff5c82" }],
  ];
  return (
    <section className="card s4 ring" aria-label="Посты за сегодня">
      <div style={{ position: "relative", width: "100%", maxWidth: 292 }}>
        <svg viewBox="6 6 248 248" aria-hidden="true" style={{ display: "block", width: "100%", overflow: "visible" }}>
          <circle cx="130" cy="130" r="90" fill="#0a1238" stroke="rgba(120,160,255,0.16)" />
          {total ? <path d={arcs(done, plan)} fill="none" stroke="#3a4f9c" strokeWidth="18" /> : <circle cx="130" cy="130" r="112" fill="none" stroke="rgba(120,150,255,.16)" strokeWidth="18" />}
        </svg>
        {layer(arcs(0, done), "url(#gr)", "rgba(70,140,255,0.95)")}
        {layer(arcs(done + plan, wait), "#ffc857", "rgba(255,200,87,0.85)")}
        {layer(arcs(done + plan + wait, bad), "#ff5c82", "rgba(255,80,120,0.95)")}
        <div className="fill mid"><span className="num" style={{ fontSize: 58, lineHeight: 1, textShadow: "0 0 26px rgba(90,160,255,0.9)" }}>{done}</span><span className="mut" style={{ marginTop: 6 }}>из {total} {plural(done, "вышел", "вышли", "вышли")}</span></div>
      </div>
      <ul className="legend">{rows.map(([name, v, dot]) => <li key={name}><span style={{ width: 12, height: 12, ...dot }} /><span className="mut">{name}</span><b>{v}</b></li>)}</ul>
    </section>
  );
}
function arc(i: number, n: number, r = 112): string {
  if (n === 1) return `M130 ${130 - r}A${r} ${r} 0 1 1 129.99 ${130 - r}`;
  const gap = Math.min(0.034, 1 / n), a = (i / n) * 2 * Math.PI - Math.PI / 2 + gap, b = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2 - gap;
  const at = (t: number) => `${(130 + r * Math.cos(t)).toFixed(2)} ${(130 + r * Math.sin(t)).toFixed(2)}`;
  return `M${at(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${at(b)}`;
}

/** Быстрый пост: тема, один клик, готовый текст. */
function Quick({ site }: { site: State }) {
  const [, go] = useLocation(), live = site.accounts.filter((a) => a.status !== "draft");
  const [who, setWho] = useState(live[0]!.id), [topic, setTopic] = useState(""), [ideas, setIdeas] = useState<string[]>([]), [text, setText] = useState<Written | null>(null);
  const [write, writing] = useAction(async () => setText(await api<Written>("POST", "/ai/write", { accountId: who, topic, previous: text?.text })));
  const [think, thinking] = useAction(async () => setIdeas(await api<string[]>("POST", "/ai/ideas", { accountId: who })));
  const pick = (id: number) => { setWho(id); setIdeas([]); setText(null); };
  return (
    <section className="neon">
      <div className="hd"><h2 className="key"><Sparkles className="ic lit" aria-hidden="true" />О чём написать?</h2></div>
      {live.length > 1 && <div className="line" role="group" aria-label="Для какого аккаунта"><Who accounts={live} value={who} onPick={pick} size={38} /></div>}
      <label><span className="vh">Тема поста</span><textarea className="fld" rows={2} value={topic} placeholder="Например: три ошибки в первом ролике" onChange={(e) => setTopic(e.target.value)} /></label>
      <div className="row" style={{ margin: "12px 0" }}>
        {ideas.map((i) => <button key={i} type="button" className={i === topic ? "pill on" : "pill"} style={{ fontSize: 15, textAlign: "left" }} onClick={() => setTopic(i)}>{i}</button>)}
        {!ideas.length && <Btn className="bare" busy={thinking} onClick={() => void think()}>Подсказать темы</Btn>}
      </div>
      {text && <p className="said pre">{text.text}</p>}
      <div className="row f">
        <Btn className="pri" icon={Sparkles} busy={writing} onClick={() => void write()}>{writing ? "Пишу" : text ? "Ещё вариант" : "Написать"}</Btn>
        {text && <button type="button" className="btn" onClick={() => { carry({ accountId: who, topic, ...text }); go("/new"); }}>Взять этот</button>}
      </div>
    </section>
  );
}
