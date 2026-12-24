/** График недели: эта линия против прошлой. */
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import type { Stats } from "../../shared/types.ts";
import { dayWord, num, short, signed, WEEK, weekday } from "./format.ts";
import { curve } from "./ui.tsx";

const TABS = [["views", "Просмотры"], ["clicks", "Переходы"], ["followers", "Подписчики"]] as const;
const sum = (list: number[]) => list.reduce((s, n) => s + n, 0);

export function WeekChart({ stats, more = false, className }: { stats: Stats; more?: boolean; className: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("views"), [at, setAt] = useState(6);
  const now = stats.days.map((d) => d[tab]), before = stats.prev.map((d) => d[tab]);
  const top = Math.max(1, ...now, ...before), low = Math.min(0, ...now, ...before);
  const x = (i: number) => 50 + i * 100, y = (v: number) => 216 - ((v - low) / (top - low)) * 196;
  const line = curve(now.map((v, i) => [x(i), y(v)])), day = stats.days[at]!, spot = y(now[at]!);
  const show = (v: number) => (tab === "followers" ? signed(v) : num(v));

  return (
    <section className={`card ${className}`} aria-label="График за неделю">
      <div role="group" aria-label="Что показать" className="tab3">
        {TABS.map(([key, name]) => {
          const a = sum(stats.days.map((d) => d[key])), b = sum(stats.prev.map((d) => d[key])), up = b > 0 ? Math.round(((a - b) / b) * 100) : 0;
          return (
            <button key={key} type="button" className={tab === key ? "tab on" : "tab"} aria-pressed={tab === key} onClick={() => setTab(key)}>
              <span className="mut cut" style={{ display: "block" }}>{name}</span>
              <span className="row" style={{ alignItems: "baseline", gap: "2px 10px" }}>
                <span className="num big">{key === "followers" ? signed(a) : short(a)}</span>
                {up !== 0 && Math.abs(up) < 1000 && <span style={{ color: up > 0 ? "#78f9cd" : "#a9b8e2", fontSize: 15, fontWeight: 600 }}>{signed(up)}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div style={{ position: "relative", height: 232 }} onMouseLeave={() => setAt(6)}>
        <svg viewBox="0 0 700 232" preserveAspectRatio="none" aria-hidden="true" className="fill">
          <path d="M0 58H700M0 116H700M0 174H700M0 231H700" stroke="rgba(130,165,255,0.13)" vectorEffect="non-scaling-stroke" />
          <path d={`${line}L650 232L50 232Z`} fill="url(#ga)" />
          <path d={curve(before.map((v, i) => [x(i), y(v)]))} fill="none" stroke="#7288cf" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div aria-hidden="true" className="fill" style={{ filter: "drop-shadow(0 0 9px rgba(70,150,255,0.95)) drop-shadow(0 4px 22px rgba(120,80,255,0.8))" }}>
          <svg viewBox="0 0 700 232" preserveAspectRatio="none" className="fill"><path d={line} fill="none" stroke="url(#gl)" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        </div>
        <span aria-hidden="true" style={{ position: "absolute", left: `${x(at) / 7}%`, top: 0, bottom: 0, width: 1, background: "linear-gradient(180deg, rgba(110,200,255,0), rgba(110,200,255,0.55))" }} />
        <span aria-hidden="true" className="live" style={{ position: "absolute", left: `${x(at) / 7}%`, top: spot, width: 16, height: 16, margin: "-8px 0 0 -8px", border: "3px solid #fff", borderRadius: "50%", background: "#3f7bff" }} />
        <div aria-live="polite" className="tip" style={{ left: `${x(at) / 7}%`, top: spot > 96 ? spot - 78 : spot + 18, transform: `translateX(${at === 0 ? -22 : at === 6 ? -78 : -50}%)` }}>
          <b>{show(now[at]!)}</b><span className="mut sm" style={{ display: "block" }}>{dayWord(day.day, stats.to)}, было {show(before[at]!)}</span>
        </div>
        <div style={{ position: "absolute", inset: 0, display: "flex" }}>
          {stats.days.map((d, i) => <button key={d.day} type="button" aria-label={`${dayWord(d.day, stats.to)}: ${show(now[i]!)}, неделей раньше ${show(before[i]!)}`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)} style={{ flex: 1, padding: 0, border: 0, background: "none" }} />)}
        </div>
      </div>
      <div aria-hidden="true" style={{ display: "flex", marginTop: 10 }}>{stats.days.map((d, i) => <span key={d.day} className="sm" style={{ flex: 1, textAlign: "center", color: i === at ? "#fff" : "#8a9acd" }}>{WEEK[weekday(d.day)]}</span>)}</div>
      <div className="row sm mut" style={{ gap: "2px 20px", minHeight: 44, margin: "8px 0 -8px" }}>
        <span className="key"><span style={{ width: 24, height: 4, borderRadius: 2, background: "linear-gradient(90deg, #2ee6ff, #8a5cff)", boxShadow: "0 0 9px #4d8dff" }} />эта неделя</span>
        <span className="key"><span style={{ width: 24, borderTop: "2px dashed #7288cf" }} />прошлая</span>
        {more && <Link href="/stats" className="lnk" style={{ marginLeft: "auto", fontSize: 16 }}>Вся статистика<ChevronRight className="ic" aria-hidden="true" /></Link>}
      </div>
    </section>
  );
}
