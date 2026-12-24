import { Heart, MessageCircle, Repeat2, Send, Sparkles, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { textLength, textProblem } from "../../../shared/rules.ts";
import type { Account, Post, State, Written } from "../../../shared/types.ts";
import { api, dropDraft, takeDraft, useAction, usePosts, useStats } from "../api.ts";
import { dayWord, shiftDay, WEEKDAYS, weekday } from "../format.ts";
import { Av, Btn, Head, Hint, nick, Who } from "../ui.tsx";
import { PicturePicker } from "./picture.tsx";
import { Count } from "./post.tsx";

export function NewPostPage({ site }: { site: State }) {
  const live = site.accounts.filter((a) => a.status !== "draft");
  if (!live.length) return <><Head title="Новый пост" /><section className="card center"><p>Сначала подключите аккаунт Threads, в который выйдет пост.</p><Link href="/accounts" className="btn pri">К аккаунтам</Link></section></>;
  return <Form site={site} live={live} />;
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
/** Ближайшие полчаса, рядом с которыми у аккаунта нет других постов. */
function nextTime(a: Account, site: State, posts: Post[]): { day: string; time: string } {
  for (let i = 0; i < 7; i++) {
    const day = shiftDay(site.today, i), busy = posts.filter((p) => p.accountId === a.id && p.day === day && p.status !== "skipped").map((p) => minutes(p.time));
    for (let t = i ? 9 * 60 : Math.max(8 * 60, Math.ceil((minutes(site.time) + 10) / 30) * 30); t <= 22 * 60; t += 30) {
      if (busy.every((b) => Math.abs(b - t) >= 45)) return { day, time: `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}` };
    }
  }
  return { day: shiftDay(site.today, 1), time: "12:15" };
}

function Form({ site, live }: { site: State; live: Account[] }) {
  const [, go] = useLocation(), [start] = useState(takeDraft), stats = useStats(), posts = usePosts(site.today, shiftDay(site.today, 6));
  const [who, setWho] = useState(live.find((a) => a.id === start.accountId)?.id ?? live[0]!.id), a = live.find((x) => x.id === who) ?? live[0]!;
  const [topic, setTopic] = useState(start.topic ?? ""), [text, setText] = useState(start.text ?? ""), [tag, setTag] = useState(start.tag ?? ""), [alt, setAlt] = useState(start.alt ?? "");
  const [image, setImage] = useState(""), [comment, setComment] = useState("");
  const [when, setWhen] = useState<{ day: string; time: string } | null>(start.day && start.time ? { day: start.day, time: start.time } : null);
  useEffect(dropDraft, []);

  const free = nextTime(a, site, posts.data ?? []), { day, time } = when ?? free, best = bestTime(stats.data?.heat ?? [], day);
  const n = textLength(text), problem = textProblem(text, Boolean(image)), past = day < site.today || (day === site.today && time <= site.time);
  const [write, writing] = useAction(async () => {
    const r = await api<Written>("POST", "/ai/write", { accountId: who, topic, image: image || undefined, previous: text || undefined });
    setText(r.text); setTag(r.tag); setAlt(r.alt);
  });
  const body = { accountId: who, text, image, alt: image ? alt : "", tag, comment, topic };
  const [plan, planning] = useAction(async () => { await api("POST", "/posts", { ...body, day, time }); go("/calendar"); }, () => `Пост выйдет: ${dayWord(day, site.today).toLowerCase()} в ${time}`);
  const [now, sending] = useAction(async () => { await api("POST", "/posts", { ...body, now: true }); go("/"); }, "Отправляю в Threads, это займёт около минуты");
  const stuck = Boolean(problem) || planning || sending || writing;

  return (
    <>
      <Head title="Новый пост" sub="Дайте тему, Claude напишет голосом выбранного аккаунта. Или напишите сами" />
      <div className="g">
        <section className="card s7 stack">
          <div role="group" aria-label="Аккаунт" className="faces"><Who accounts={live} value={who} onPick={(id) => { setWho(id); if (!start.day) setWhen(null); }} />{live.length === 1 && <b>{nick(a)}</b>}</div>
          {a.status !== "active" && <Hint kind="warn">Этот аккаунт сейчас отключён. Пост дождётся, пока вы <Link href={`/accounts/${a.id}`} className="txt">подключите его снова</Link>.</Hint>}
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 240px" }}><span className="lab">О чём пост</span><input className="fld" type="text" value={topic} placeholder={a.topic ? "Можно оставить пустым, Claude выберет сам" : "Например: как я снял первый ролик"} onChange={(e) => setTopic(e.target.value)} /></label>
            <Btn className="pri" icon={Sparkles} busy={writing} style={{ minHeight: 48 }} onClick={() => void write()}>{writing ? "Пишу" : text ? "Ещё вариант" : "Написать"}</Btn>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div className="between"><label className="lab" htmlFor="ptext">Текст</label><Count n={n} /></div>
            <textarea className="fld" id="ptext" rows={7} value={text} onChange={(e) => setText(e.target.value)} style={{ flex: "1 0 auto", fontSize: 18 }} />
          </div>
          <PicturePicker value={image} onChange={setImage} />
          <label><span className="lab">Первый комментарий <span className="mut">(сюда обычно ставят ссылку)</span></span><textarea className="fld" rows={2} value={comment} placeholder={a.link || "https://"} onChange={(e) => setComment(e.target.value)} /></label>
          <label><span className="lab">Тема в Threads <span className="mut">(по желанию, одна)</span></span><input className="fld" type="text" maxLength={50} value={tag} placeholder="Например: монтаж" onChange={(e) => setTag(e.target.value)} /></label>
        </section>
        <div className="s5 col">
          <section className="neon" aria-label="Как увидят в ленте">
            <div style={{ display: "flex", gap: 13 }}>
              <Av a={a} size={46} />
              <div style={{ flex: 1 }}>
                <div className="between"><b className="cut" style={{ fontWeight: 600 }}>{a.username}{tag && <span className="mut" style={{ fontWeight: 400 }}> › {tag}</span>}</b><span className="dim sm">сейчас</span></div>
                <p className="pre" style={{ margin: "5px 0 14px", fontSize: 17, textWrap: "pretty", color: text ? undefined : "#8a9acd" }}>{text || "Здесь будет ваш пост"}</p>
                {image && <img className="ph" src={`/media/${image}`} alt="" style={{ maxHeight: 320, marginBottom: 14, borderRadius: 16, objectFit: "cover" }} />}
                <div aria-hidden="true" className="mut" style={{ display: "flex", gap: 20 }}><Heart className="ic" /><MessageCircle className="ic" /><Repeat2 className="ic" /><Send className="ic" /></div>
              </div>
            </div>
          </section>
          <section className="card stack" style={{ gap: 16 }}>
            <div className="two-f">
              <label><span className="lab">День</span><input className="fld" type="date" min={site.today} value={day} onChange={(e) => setWhen({ day: e.target.value, time })} /></label>
              <label><span className="lab">Время</span><input className="fld" type="time" value={time} onChange={(e) => setWhen({ day, time: e.target.value })} /></label>
            </div>
            {best && <button type="button" className={time === best.time ? "opt on" : "opt"} onClick={() => setWhen({ day, time: best.time })} style={{ display: "flex", alignItems: "center", gap: 12 }}><Zap className="ic lit" aria-hidden="true" /><span><b style={{ fontWeight: 600 }}>Лучшее время {best.time}</b><span className="mut sm" style={{ display: "block" }}>{WEEKDAYS[weekday(day)]}: в эти часы ваши посты смотрят больше всего</span></span></button>}
            {text && problem ? <Hint kind="stop">{problem}</Hint> : past && <Hint kind="warn">Это время уже прошло, выберите другое.</Hint>}
            <Btn className="pri" busy={planning} disabled={stuck || past} style={{ minHeight: 50 }} onClick={() => void plan()}>Поставить: {dayWord(day, site.today).toLowerCase()} в {time}</Btn>
            <Btn icon={Send} busy={sending} disabled={stuck} onClick={() => void now()}>Выложить сейчас</Btn>
          </section>
        </div>
      </div>
    </>
  );
}

/** Лучшие часы для этого дня недели. Если данных мало, лучше промолчать, чем советовать наугад. */
export function bestTime(heat: { weekday: number; hour: number; views: number; posts: number }[], day: string): { time: string } | null {
  if (!day || heat.reduce((s, h) => s + h.posts, 0) < 20) return null;
  const top = heat.filter((h) => h.weekday === weekday(day) && h.posts > 0).sort((x, y) => y.views - x.views)[0];
  return top ? { time: `${String(top.hour).padStart(2, "0")}:40` } : null;
}
