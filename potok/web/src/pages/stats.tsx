import { Eye, Heart } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import type { State, Stats } from "../../../shared/types.ts";
import { useStats } from "../api.ts";
import { WeekChart } from "../chart.tsx";
import { num, short, span, WEEK, WEEKDAYS } from "../format.ts";
import { useOpenPost } from "../main.tsx";
import { Av, Head, nick, Wait } from "../ui.tsx";

const RAMP = [[20, 32, 88], [30, 62, 178], [58, 118, 255], [176, 216, 255]] as const;
function shade(k: number): string {
  const x = Math.min(0.999, Math.max(0, k)) * (RAMP.length - 1), i = Math.floor(x), t = x - i, a = RAMP[i]!, b = RAMP[i + 1]!;
  return `rgb(${a.map((v, c) => Math.round(v + (b[c]! - v) * t)).join(",")})`;
}
const hours = (h: number) => `${h}:00–${h + 2}:00`;

export function StatsPage({ site }: { site: State }) {
  const q = useStats(), s = q.data;
  if (!s) return <><Head title="Статистика" /><Wait q={q} height={420} /></>;
  const views = s.days.reduce((n, d) => n + d.views, 0), before = s.prev.reduce((n, d) => n + d.views, 0);
  const title = !views && !before ? "Цифр пока нет" : before && views > before * 1.03 ? "Эта неделя лучше прошлой" : before && views < before * 0.97 ? "Эта неделя тише прошлой" : "Неделя идёт ровно";
  return (
    <>
      <Head title={title} sub={`${span(s.from, s.to)}, все аккаунты вместе. Цифры приходят из Threads раз в час`} />
      <div className="g">
        <WeekChart stats={s} className="s12" />
        <Heat s={s} />
        <Clicks s={s} site={site} />
        {s.best.length > 0 && <Best s={s} site={site} />}
      </div>
    </>
  );
}

function Heat({ s }: { s: Stats }) {
  const [at, setAt] = useState<[number, number] | null>(null), cell = (d: number, h: number) => s.heat.find((x) => x.weekday === d && x.hour === h);
  const top = Math.max(1, ...s.heat.map((x) => x.views)), best = [...s.heat].sort((x, y) => y.views - x.views)[0], now = at && cell(...at);
  const hint = at ? `${WEEKDAYS[at[0]]}, ${hours(at[1])}: ${now ? `${num(now.views)} на пост` : "постов не было"}` : best && s.posts >= 20 ? `Лучше всего: ${WEEKDAYS[best.weekday]!.toLowerCase()}, ${hours(best.hour)}` : "Чем больше постов, тем точнее";
  return (
    <section className="card s7">
      <div className="hd"><h2>Когда вас смотрят</h2><span className="mut" aria-live="polite">{hint}</span></div>
      <div style={{ display: "grid", gridTemplateColumns: "30px repeat(12, minmax(0, 1fr))", gap: 5, alignItems: "center" }} onMouseLeave={() => setAt(null)}>
        {WEEK.map((name, d) => [<span key={name} className="sm mut">{name}</span>, ...Array.from({ length: 12 }, (_, i) => {
          const h = i * 2, c = cell(d, h), k = c ? c.views / top : 0, on = at?.[0] === d && at[1] === h;
          return <button key={h} type="button" aria-label={`${WEEKDAYS[d]}, ${hours(h)}: ${c ? `${num(c.views)} просмотров на пост` : "постов не было"}`} onMouseEnter={() => setAt([d, h])} onFocus={() => setAt([d, h])} onClick={() => setAt([d, h])} style={{ width: "100%", height: 34, padding: 0, border: `1px solid ${on ? "#fff" : "rgba(130,165,255,0.12)"}`, borderRadius: 9, background: c ? shade(0.12 + k * 0.88) : "rgba(20,32,88,.45)", boxShadow: k > 0.74 ? "0 0 16px rgba(70,150,255,0.8)" : "none" }} />;
        })])}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "30px repeat(6, minmax(0, 1fr))", gap: 5, marginTop: 7 }}><span />{[0, 4, 8, 12, 16, 20].map((h) => <span key={h} className="sm dim">{h}:00</span>)}</div>
      <p className="sm mut key" style={{ marginTop: 16 }}>меньше<i style={{ width: 120, height: 10, borderRadius: 5, background: "linear-gradient(90deg, #142058, #1e3eb2, #3a76ff, #b0d8ff)" }} />больше просмотров на пост</p>
    </section>
  );
}

function Clicks({ s, site }: { s: Stats; site: State }) {
  const all = s.clicks.reduce((n, c) => n + c.clicks, 0), top = Math.max(1, ...s.clicks.map((c) => c.clicks));
  return (
    <section className="card s5">
      <div className="hd"><h2>Переходы по ссылкам</h2><span className="num" style={{ fontSize: 20 }}>{short(all)}</span></div>
      {!all && <p className="mut">За неделю по ссылкам никто не переходил. Ссылку можно указать в карточке аккаунта.</p>}
      {s.clicks.filter((c) => c.clicks > 0).slice(0, 8).map((c) => {
        const a = site.accounts.find((x) => x.id === c.accountId);
        return a && <Link key={c.accountId} href={`/accounts/${a.id}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", textDecoration: "none" }}><Av a={a} size={34} glow={false} /><span style={{ flex: 1 }}><span className="between" style={{ marginBottom: 6 }}><span className="cut">{nick(a)}</span><b style={{ fontWeight: 600 }}>{num(c.clicks)}</b></span><span className="bar" style={{ display: "block" }}><i style={{ width: `${(c.clicks / top) * 100}%`, background: "linear-gradient(90deg, #2563ff, #5fb2ff)" }} /></span></span></Link>;
      })}
    </section>
  );
}

function Best({ s, site }: { s: Stats; site: State }) {
  const open = useOpenPost();
  return (
    <section className="s12">
      <h2 style={{ margin: "10px 0 14px" }}>Лучшие посты недели</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(250px, 100%), 1fr))", gap: 18 }}>
        {s.best.map((p) => {
          const a = site.accounts.find((x) => x.id === p.accountId);
          return (
            <button key={p.id} type="button" className="card gap" onClick={() => open(p.id)} style={{ gap: 13, padding: 14, textAlign: "left" }}>
              {p.image && <img className="ph" src={`/media/${p.image}`} alt="" loading="lazy" style={{ aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 14 }} />}
              <span className="key" style={{ gap: 10 }}><Av a={a} size={30} glow={false} /><span className="cut mut sm">{nick(a)}</span></span>
              <span className={p.image ? "c3" : "c3 tall"} style={{ flex: 1 }}>{p.text}</span>
              <span className="key" style={{ gap: 18 }}><span className="num key" style={{ gap: 7 }}><Eye className="ic" aria-label="Просмотры" style={{ color: "#7db4ff" }} />{short(p.views ?? 0)}</span><span className="num key" style={{ gap: 7 }}><Heart className="ic" aria-label="Лайки" style={{ color: "#ff7fb0" }} />{short(p.likes ?? 0)}</span></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
