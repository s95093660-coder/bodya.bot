/** Карточка поста, которая выезжает поверх страницы: посмотреть, поправить, одобрить, перенести, убрать. */
import { Check, ExternalLink, Eye, Heart, MessageCircle, Repeat2, Send, Sparkles, Trash2, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { TEXT_LIMIT, textLength, textProblem } from "../../../shared/rules.ts";
import type { Post, State, Written } from "../../../shared/types.ts";
import { api, useAction } from "../api.ts";
import { dayWord, num } from "../format.ts";
import { Av, Btn, Hint, nick, PostChip, Wait } from "../ui.tsx";
import { PicturePicker } from "./picture.tsx";

export function PostDrawer({ id, site, onClose }: { id: number; site: State; onClose: () => void }) {
  const q = useQuery({ queryKey: ["posts", "one", id], queryFn: () => api<Post>("GET", `/posts/${id}`), refetchInterval: 5000 });
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); before?.focus(); };
  }, [onClose]);
  return (
    <div className="veil">
      <button type="button" aria-label="Закрыть" tabIndex={-1} onClick={onClose} />
      <section ref={box} className="neon drawer" role="dialog" aria-modal="true" aria-label="Пост" tabIndex={-1}>
        {q.data ? <Body key={q.data.id} post={q.data} site={site} onClose={onClose} /> : <><Btn className="sq" aria-label="Закрыть" onClick={onClose} style={{ alignSelf: "flex-end" }}><X className="ic" aria-hidden="true" /></Btn><Wait q={q} height={360} /></>}
      </section>
    </div>
  );
}

function Body({ post: p, site, onClose }: { post: Post; site: State; onClose: () => void }) {
  const a = site.accounts.find((x) => x.id === p.accountId);
  const [text, setText] = useState(p.text), [image, setImage] = useState(p.image), [comment, setComment] = useState(p.comment), [day, setDay] = useState(p.day), [time, setTime] = useState(p.time), [ask, setAsk] = useState(false);
  const late = p.status === "failed" || p.status === "skipped", open = p.status !== "published" && p.status !== "publishing";
  const change = {
    ...(text !== p.text && { text }), ...(image !== p.image && { image }), ...(comment !== p.comment && { comment }),
    ...((day !== p.day || time !== p.time) && { day, time }),
  };
  const dirty = Object.keys(change).length > 0, problem = textProblem(text, Boolean(image));
  const save = () => api("PATCH", `/posts/${p.id}`, change);
  const [keep, keeping] = useAction(save, late && change.day ? "Пост снова в плане" : "Сохранено");
  const [approve, approving] = useAction(async () => { if (dirty) await save(); await api("POST", `/posts/${p.id}/approve`); onClose(); }, "Одобрено, пост выйдет в своё время");
  const [now, sending] = useAction(async () => { if (Object.keys(change).some((k) => k !== "day" && k !== "time")) await api("PATCH", `/posts/${p.id}`, { text, image, comment }); await api("POST", `/posts/${p.id}/now`); }, "Отправляю в Threads");
  const [rewrite, writing] = useAction(async () => setText((await api<Written>("POST", "/ai/write", { accountId: p.accountId, topic: p.topic || p.text.slice(0, 300), previous: text, image })).text));
  const [drop, dropping] = useAction(async () => { await api("DELETE", `/posts/${p.id}`); onClose(); }, "Пост убран");
  const busy = keeping || approving || sending || dropping, n = textLength(text);

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
        <Av a={a} size={50} />
        <div style={{ flex: 1 }}><b className="cut" style={{ display: "block", fontWeight: 600 }}>{nick(a)}</b><span className="mut sm">{dayWord(p.day, site.today)} в {p.time}{p.source === "ai" ? ", написал Claude" : ""}</span></div>
        <button type="button" className="btn sq" aria-label="Закрыть" onClick={onClose}><X className="ic" aria-hidden="true" /></button>
      </div>
      <span style={{ display: "flex" }}><PostChip post={p} /></span>
      {p.error && <Hint kind={p.status === "publishing" ? "warn" : "stop"}>{p.error}{p.status === "publishing" && ". Сайт пробует ещё раз сам"}</Hint>}
      {p.commentError && <Hint kind="warn">Пост вышел, а первый комментарий нет. {p.commentError}</Hint>}
      {p.status === "publishing" && !p.error && <Hint>Пост уже уходит в Threads. Обычно это занимает меньше минуты.</Hint>}

      {open ? (
        <>
          <div>
            <div className="between"><label className="lab" htmlFor="dtext">Текст</label><Count n={n} /></div>
            <textarea className="fld" id="dtext" rows={7} value={text} onChange={(e) => setText(e.target.value)} style={{ fontSize: 18 }} />
            <Btn className="x-sm" icon={Sparkles} busy={writing} onClick={() => void rewrite()}>{writing ? "Переписываю" : "Переписать"}</Btn>
          </div>
          <PicturePicker value={image} onChange={setImage} />
          <label><span className="lab">Первый комментарий <span className="mut">(можно со ссылкой)</span></span><textarea className="fld" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
          <div className="two-f">
            <label><span className="lab">День</span><input className="fld" type="date" min={site.today} value={day} onChange={(e) => setDay(e.target.value)} /></label>
            <label><span className="lab">Время</span><input className="fld" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
          </div>
          {problem && <Hint kind="stop">{problem}</Hint>}
          <div className="row" style={{ marginTop: "auto" }}>
            {p.status === "review" && <Btn className="pri" icon={Check} busy={approving} disabled={busy || Boolean(problem)} onClick={() => void approve()}>{dirty ? "Сохранить и одобрить" : "Одобрить"}</Btn>}
            {(p.status === "scheduled" || late) && (dirty || late) && <Btn className={dirty ? "pri" : ""} busy={keeping} disabled={busy || Boolean(problem) || !dirty} onClick={() => void keep()}>{late ? "Поставить на это время" : "Сохранить"}</Btn>}
            {p.status === "review" && dirty && <Btn busy={keeping} disabled={busy || Boolean(problem)} onClick={() => void keep()}>Только сохранить</Btn>}
            <Btn className={late && !dirty ? "pri" : ""} icon={Send} busy={sending} disabled={busy || Boolean(problem)} onClick={() => void now()}>{late ? "Отправить сейчас" : "Выложить сейчас"}</Btn>
            {ask ? <Btn className="bad" icon={Trash2} busy={dropping} disabled={busy} onClick={() => void drop()}>Точно убрать</Btn> : <Btn className="sq" aria-label="Убрать пост" disabled={busy} onClick={() => setAsk(true)}><Trash2 className="ic" aria-hidden="true" /></Btn>}
          </div>
        </>
      ) : (
        <>
          {p.image && <img className="ph" src={`/media/${p.image}`} alt={p.alt} style={{ borderRadius: 16 }} />}
          <p className="pre" style={{ fontSize: 20, lineHeight: 1.42, textWrap: "pretty" }}>{p.text}</p>
          {p.comment && <div className="hint"><MessageCircle className="ic" aria-hidden="true" /><div className="pre">{p.comment}</div></div>}
          {p.status === "published" && (
            <>
              <ul className="nums">
                {([[Eye, "просмотры", p.views], [Heart, "лайки", p.likes], [MessageCircle, "ответы", p.replies], [Repeat2, "репосты", p.reposts]] as const).map(([Icon, name, v]) => <li key={name}><Icon className="ic" aria-hidden="true" /><b className="num">{v === null ? "…" : num(v)}</b><span className="mut sm">{name}</span></li>)}
              </ul>
              {p.views === null && <p className="mut sm">Цифры появятся в течение часа.</p>}
              {p.permalink && <a className="btn pri" style={{ marginTop: "auto" }} href={p.permalink} target="_blank" rel="noreferrer"><ExternalLink className="ic" aria-hidden="true" />Открыть в Threads</a>}
            </>
          )}
        </>
      )}
    </>
  );
}

export function Count({ n, max = TEXT_LIMIT }: { n: number; max?: number }) {
  return <span className="sm" style={{ color: n > max ? "#ffa6b9" : "#a9b8e2" }}>{n} из {max}</span>;
}
