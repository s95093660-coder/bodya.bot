import { Check, ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { count, timesFor } from "../../../shared/rules.ts";
import type { Account, Post, State } from "../../../shared/types.ts";
import { api, carry, useAction, useAttention, usePosts } from "../api.ts";
import { dayNumber, longDay, monday, shiftDay, span, WEEK, WEEKDAYS } from "../format.ts";
import { useOpenPost } from "../main.tsx";
import { Av, Btn, Head, Hint, look, nick, Wait, Who } from "../ui.tsx";

const SHOWN = 6;

export function CalendarPage({ site }: { site: State }) {
  const [, go] = useLocation(), only = new URLSearchParams(useSearch()).get("look") === "review";
  const [week, setWeek] = useState(monday(site.today)), [who, setWho] = useState<number | null>(null), [wide, setWide] = useState<string[]>([]);
  const posts = usePosts(week, shiftDay(week, 6)), wait = useAttention(), box = useRef<HTMLDivElement>(null);
  const live = site.accounts.filter((a) => a.status !== "draft"), mine = live.find((a) => a.id === who);
  const list = (posts.data ?? []).filter((p) => who === null || p.accountId === who);
  const review = (wait.data ?? []).filter((p) => p.status === "review" && (who === null || p.accountId === who));
  const [fill, filling] = useAction(() => api<{ accounts: number }>("POST", "/autopilot/fill"), (r) => (r.accounts ? "Claude пишет посты, они появятся через минуту" : "Свободных мест на ближайшие три дня нет"));
  const [approve, approving] = useAction(() => api<{ done: number }>("POST", "/posts/approve", { ids: review.map((p) => p.id) }), (r) => `Одобрено: ${count(r.done, "пост", "поста", "постов")}`);

  // на телефоне неделя шире экрана: показываем сразу сегодняшний день
  useEffect(() => {
    const today = box.current?.querySelector<HTMLElement>(".day.now");
    if (box.current && today && box.current.scrollWidth > box.current.clientWidth) box.current.scrollLeft = today.offsetLeft - 16;
  }, [week, Boolean(posts.data)]);

  if (only) return <Review site={site} posts={review} who={who} setWho={setWho} approve={approve} approving={approving} wait={wait} />;
  return (
    <>
      <Head title="Календарь" sub={`${span(week, shiftDay(week, 6))}, ${count(list.length, "пост", "поста", "постов")}`}>
        <div className="row">
          {review.length > 0 && <Btn icon={Check} busy={approving} onClick={() => go("/calendar?look=review")}>Проверить {review.length}</Btn>}
          {live.some((a) => a.autopilot) && <Btn className="pri" icon={Sparkles} busy={filling || site.writing} onClick={() => void fill()}>{site.writing ? "Claude пишет" : "Заполнить пустые места"}</Btn>}
        </div>
      </Head>
      {!live.length && <div style={{ marginBottom: 18 }}><Hint>Подключите аккаунт в разделе <Link href="/accounts" className="txt">«Аккаунты»</Link>, и здесь появится план постов.</Hint></div>}
      <div className="row" style={{ marginBottom: 16 }}>
        <button type="button" className="btn sq" aria-label="Неделя раньше" onClick={() => setWeek(shiftDay(week, -7))}><ChevronLeft className="ic" aria-hidden="true" /></button>
        <button type="button" className="btn" disabled={week === monday(site.today)} onClick={() => setWeek(monday(site.today))}>Эта неделя</button>
        <button type="button" className="btn sq" aria-label="Неделя позже" onClick={() => setWeek(shiftDay(week, 7))}><ChevronRight className="ic" aria-hidden="true" /></button>
      </div>
      {live.length > 1 && <Filter accounts={live} who={who} setWho={setWho} />}
      {!posts.data ? <Wait q={posts} height={420} /> : (
        <div className="week" ref={box}>
          {WEEK.map((name, i) => {
            const day = shiftDay(week, i), all = list.filter((p) => p.day === day), shown = wide.includes(day) ? all : visible(all, day === site.today);
            const free = mine && day >= site.today ? freeTimes(mine, day, all, site) : [];
            const cells = [...shown.map((p) => ({ time: p.time, post: p })), ...free.map((time) => ({ time, post: null }))].sort((x, y) => x.time.localeCompare(y.time));
            return (
              <section key={day} className={day === site.today ? "day now" : "day"} aria-label={`${WEEKDAYS[i]}, ${longDay(day)}`}>
                <div className="between" style={{ alignItems: "baseline", padding: "2px 4px 4px" }}><span className="mut">{name}</span><span className="num" style={{ fontSize: 20 }}>{dayNumber(day)}</span></div>
                {cells.map(({ time, post }) => post
                  ? <Card key={post.id} post={post} a={site.accounts.find((a) => a.id === post.accountId)} />
                  : <button key={time} type="button" className="pc ee" onClick={() => { carry({ accountId: who!, day, time }); go("/new"); }}><Plus className="ic" aria-hidden="true" /><span>Свободно в {time}</span></button>)}
                {all.length > shown.length && <button type="button" className="lnk sm" style={{ justifyContent: "center" }} onClick={() => setWide([...wide, day])}>Ещё {all.length - shown.length}</button>}
                {!cells.length && <span className="sm dim" style={{ padding: "2px 4px" }}>{day < site.today ? "Постов не было" : "Пока пусто"}</span>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

/** Сегодня важнее то, что впереди: утренние посты прячем первыми. */
function visible(all: Post[], today: boolean): Post[] {
  const next = today ? all.findIndex((p) => p.status !== "published" && p.status !== "skipped") : 0;
  const from = Math.max(0, Math.min(next < 0 ? all.length : next - 1, all.length - SHOWN));
  return all.slice(from, from + SHOWN);
}

function freeTimes(a: Account, day: string, posts: Post[], site: State): string[] {
  const taken = new Set(posts.map((p) => p.time));
  return timesFor(a.times, a.rampStart, day).filter((t) => !taken.has(t) && (day > site.today || t > site.time));
}

function Filter({ accounts, who, setWho }: { accounts: Account[]; who: number | null; setWho: (id: number | null) => void }) {
  return (
    <div className="pick" role="group" aria-label="Чьи посты показать">
      <button type="button" className={who === null ? "pill on" : "pill"} aria-pressed={who === null} onClick={() => setWho(null)} style={{ flex: "none" }}>Все аккаунты</button>
      <Who accounts={accounts} value={who} onPick={setWho} size={44} />
      {who !== null && <span style={{ flex: "none", fontWeight: 600 }}>{nick(accounts.find((a) => a.id === who))}</span>}
    </div>
  );
}

function Card({ post: p, a }: { post: Post; a: Account | undefined }) {
  const open = useOpenPost(), { word, cls, icon: Icon } = look(p);
  return (
    <button type="button" className={`pc ${p.status === "review" ? "rr" : p.status === "failed" ? "xx" : ""}`} onClick={() => open(p.id)}>
      <span className="between" style={{ gap: 8 }}><b className="num" style={{ fontSize: 14 }}>{p.time}</b><Av a={a} size={26} glow={false} /></span>
      {p.image && <img className="ph" src={`/media/${p.image}`} alt="" loading="lazy" style={{ objectFit: "cover" }} />}
      <span className="c3">{p.text}</span>
      <span className={`st ${cls}`}><Icon className="ic" aria-hidden="true" />{word}</span>
    </button>
  );
}

/** Все посты, которые ждут одобрения, подряд. */
function Review({ site, posts, who, setWho, approve, approving, wait }: { site: State; posts: Post[]; who: number | null; setWho: (id: number | null) => void; approve: () => Promise<unknown>; approving: boolean; wait: ReturnType<typeof useAttention> }) {
  const [, go] = useLocation(), open = useOpenPost(), ids = new Set((wait.data ?? []).filter((p) => p.status === "review").map((p) => p.accountId));
  const [one, busy] = useAction((id: number) => api("POST", `/posts/${id}/approve`), "Одобрено, пост выйдет в своё время");
  const sure = posts.length > 1;
  return (
    <>
      <button type="button" className="lnk" style={{ marginTop: -8 }} onClick={() => go("/calendar")}><ChevronLeft className="ic" aria-hidden="true" />Весь календарь</button>
      <Head title={posts.length ? `${count(posts.length, "пост ждёт", "поста ждут", "постов ждут")} проверки` : "Всё проверено"} sub="Без одобрения они не выйдут">
        {sure && <Btn className="pri" icon={Check} busy={approving} onClick={() => void approve()}>Одобрить все {posts.length}</Btn>}
      </Head>
      {ids.size > 1 && <Filter accounts={site.accounts.filter((a) => ids.has(a.id))} who={who} setWho={setWho} />}
      {!wait.data && <Wait q={wait} />}
      <div className="cards">
        {posts.map((p) => {
          const a = site.accounts.find((x) => x.id === p.accountId);
          return (
            <article key={p.id} className="card gap">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Av a={a} /><div style={{ flex: 1 }}><b className="cut" style={{ display: "block", fontWeight: 600 }}>{nick(a)}</b><span className="mut sm">{p.day === site.today ? "Сегодня" : longDay(p.day)} в {p.time}</span></div></div>
              {p.image && <img className="ph" src={`/media/${p.image}`} alt="" loading="lazy" style={{ aspectRatio: "16 / 9", objectFit: "cover" }} />}
              <p className="pre" style={{ flex: 1, fontSize: 17 }}>{p.text}</p>
              {p.comment && <p className="mut sm pre">В комментарии: {p.comment}</p>}
              <div className="row"><Btn className="ok" icon={Check} disabled={busy} onClick={() => void one(p.id)}>Одобрить</Btn><button type="button" className="btn" onClick={() => open(p.id)}>Изменить</button></div>
            </article>
          );
        })}
      </div>
    </>
  );
}
