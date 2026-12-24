import { ArrowLeft, Check, ExternalLink, RotateCcw, Send, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { count, textProblem } from "../../../shared/rules.ts";
import type { Reply, State } from "../../../shared/types.ts";
import { api, client, useAction, useReplies } from "../api.ts";
import { ago } from "../format.ts";
import { Av, Btn, Head, Hint, nick, Wait } from "../ui.tsx";

const hue = (name: string) => [...name].reduce((n, c) => n + c.codePointAt(0)!, 0) % 8;
const face = (username: string) => ({ color: hue(username), avatar: "", username, name: "" });
const STATE: Record<Reply["status"], [string, string]> = { new: ["Ждёт ответа", "#ffc857"], failed: ["Ответ не ушёл", "#ff8fa8"], sending: ["Отправляется", "#7db4ff"], answered: ["Отвечено", "#3df5b4"], skipped: ["Без ответа", "#8a9acd"] };

export function RepliesPage({ site }: { site: State }) {
  const q = useReplies(), list = q.data ?? [], wait = list.filter((r) => r.status === "new" || r.status === "failed");
  const [id, setId] = useState<string | null>(null), [deep, setDeep] = useState(false), r = list.find((x) => x.id === id) ?? list[0];
  if (!q.data) return <><Head title="Ответы" /><Wait q={q} height={420} /></>;
  if (!r) return <><Head title="Комментариев пока нет" sub="Когда под вашими постами напишут, вопросы появятся здесь, а Claude подготовит ответы" /><section className="card center"><p>Сайт проверяет комментарии каждые десять минут.</p><Link href="/" className="btn">На главную</Link></section></>;
  const next = () => { const rest = wait.filter((x) => x.id !== r.id); setId(rest[0]?.id ?? null); };
  return (
    <>
      <Head title={wait.length ? `${count(wait.length, "человек ждёт", "человека ждут", "человек ждут")} ответа` : "Все получили ответ"} sub="Claude поможет с ответом, отправляете вы" />
      <div className={deep ? "g deep" : "g"}>
        <section className="card s5 list" aria-label="Комментарии" style={{ padding: 10 }}>
          {list.map((c) => {
            const on = c.id === r.id, [word, color] = STATE[c.status];
            return (
              <button key={c.id} type="button" className={on ? "opt on" : "opt flat"} aria-pressed={on} onClick={() => { setId(c.id); setDeep(true); }} style={{ display: "flex", gap: 13, marginBottom: 6 }}>
                <Av a={face(c.username)} size={44} glow={false} />
                <span style={{ flex: 1 }}><span className="between"><b className="cut" style={{ fontWeight: 600 }}>{c.username}</b><span className="dim sm key" style={{ whiteSpace: "nowrap", gap: 8 }}>{ago(c.at, site.now)}<i role="img" aria-label={word} title={word} style={{ width: 10, height: 10, borderRadius: "50%", background: color, boxShadow: `0 0 8px ${color}` }} /></span></span><span className="c2" style={{ marginTop: 2 }}>{c.text}</span></span>
              </button>
            );
          })}
        </section>
        <Answer key={r.id} r={r} site={site} next={next} back={() => setDeep(false)} />
      </div>
    </>
  );
}

function Answer({ r, site, next, back }: { r: Reply; site: State; next: () => void; back: () => void }) {
  const a = site.accounts.find((x) => x.id === r.accountId), open = r.status === "new" || r.status === "failed";
  const [text, setText] = useState(r.status === "failed" ? r.sent : r.draft), problem = textProblem(text);
  useEffect(() => { if (r.draft && !text) setText(r.draft); }, [r.draft]);
  const [draft, drafting] = useAction(async (mood?: string) => {
    const got = await api<Reply>("POST", `/replies/${r.id}/draft`, { mood });
    client.setQueryData<Reply[]>(["replies"], (list) => list?.map((x) => (x.id === r.id ? got : x)));
    setText(got.draft);
  });
  const [send, sending] = useAction(async () => { await api("POST", `/replies/${r.id}/send`, { text }); next(); }, "Ответ отправляется");
  const [skip, skipping] = useAction(async () => { await api("POST", `/replies/${r.id}/skip`); next(); });
  const [restore, restoring] = useAction(() => api("POST", `/replies/${r.id}/restore`));
  return (
    <section className="neon s7 stack answer" aria-label="Ответ">
      <button type="button" className="lnk only-m" onClick={back} style={{ margin: "-10px 0 -12px" }}><ArrowLeft className="ic" aria-hidden="true" />Все комментарии</button>
      <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "13px 15px", borderRadius: 16, background: "rgba(6,12,38,0.5)" }}>
        <Av a={a} /><span style={{ flex: 1 }}><span className="mut sm">Под постом {nick(a)}</span><span className="c2">{r.postText || "Пост сделан не через сайт"}</span></span>
        {r.permalink && <a className="btn sq bare" href={r.permalink} target="_blank" rel="noreferrer" aria-label="Открыть комментарий в Threads"><ExternalLink className="ic" aria-hidden="true" /></a>}
      </div>
      <div style={{ display: "flex", gap: 13 }}><Av a={face(r.username)} size={46} glow={false} /><div style={{ flex: 1, padding: "14px 17px", borderRadius: "6px 20px 20px 20px", background: "rgba(92,126,255,0.18)" }}><b style={{ fontWeight: 600 }}>{r.username}</b><p className="pre" style={{ marginTop: 3, fontSize: 19, lineHeight: 1.4 }}>{r.text}</p></div></div>
      {r.status === "failed" && <Hint kind="stop">{r.error || "Ответ не ушёл"}</Hint>}
      {open ? (
        <div className="gap" style={{ gap: 14 }}>
          <label><span className="lab key"><Sparkles className="ic lit" aria-hidden="true" />{r.draft ? "Claude предлагает ответить" : "Ваш ответ"}</span><textarea className="fld" rows={4} value={text} placeholder="Напишите сами или попросите Claude" onChange={(e) => setText(e.target.value)} style={{ fontSize: 18 }} /></label>
          {r.draft && <div className="row">{["Короче", "Теплее", "С вопросом"].map((m) => <button key={m} type="button" className="pill" style={{ fontSize: 15 }} disabled={drafting} onClick={() => void draft(m)}>{m}</button>)}</div>}
          {text && problem && <Hint kind="stop">{problem}</Hint>}
          <div className="row">
            <Btn className={text ? "pri" : ""} icon={Send} busy={sending} disabled={Boolean(problem) || drafting} onClick={() => void send()}>Отправить</Btn>
            <Btn className={text ? "" : "pri"} icon={r.draft ? RotateCcw : Sparkles} busy={drafting} onClick={() => void draft()}>{drafting ? "Пишу" : r.draft ? "Другой ответ" : "Пусть ответит Claude"}</Btn>
            <Btn className="bare" busy={skipping} onClick={() => void skip()}>Не отвечать</Btn>
          </div>
        </div>
      ) : (
        <div style={{ padding: "16px 18px", borderRadius: "20px 6px 20px 20px", background: r.status === "skipped" ? "rgba(130,155,230,.12)" : "rgba(61,245,180,0.12)" }}>
          <span className={`chip ${r.status === "answered" ? "o" : r.status === "sending" ? "p" : "w"}`}><Check className="ic" aria-hidden="true" />{STATE[r.status][0]}</span>
          {r.sent && <p className="pre" style={{ marginTop: 10, fontSize: 18 }}>{r.sent}</p>}
          {r.status === "answered" && !r.sent && <p className="mut x-sm">Вы ответили в самом Threads</p>}
          {r.status === "skipped" && <div><Btn style={{ marginTop: 12 }} busy={restoring} onClick={() => void restore()}>Вернуть</Btn></div>}
        </div>
      )}
    </section>
  );
}
