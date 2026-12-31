// Мини-игра на ловкость: огонёк бежит по кругу, нажать нужно в зелёной зоне. Болты, замки, карманы и сейф отличаются рисунком, звуком и темпом.
import { clamp } from '../core/math';
import { platform } from '../platform/platform';
import { el, esc, ic } from './dom';
import type { UI } from './ui';

export type SkillKind = 'bolt' | 'lock' | 'pocket' | 'safe';
export interface SkillOpts {
  kind: SkillKind; title: string; sub?: string; color?: string;
  /** Сколько раз надо попасть и сколько промахов прощается. */
  rounds?: number; miss?: number;
  /** Ширина зоны, градусы; скорость огонька, градусов в секунду. */
  zone?: number; speed?: number;
  /** Каждое попадание или промах: сцена может ответить искрами, шумом, вздрогнувшим прохожим. */
  hit?(good: boolean, i: number, best: boolean): void;
}
const D = Math.PI / 180, R0 = 98, R1 = 117;
const P = (r: number, a: number) => `${(Math.sin(a * D) * r).toFixed(1)} ${(-Math.cos(a * D) * r).toFixed(1)}`;
const sector = (r0: number, r1: number, a: number, b: number) => { const L = b - a > 180 ? 1 : 0; return `M${P(r1, a)}A${r1} ${r1} 0 ${L} 1 ${P(r1, b)}L${P(r0, b)}A${r0} ${r0} 0 ${L} 0 ${P(r0, a)}Z`; };
const hex = (r: number, o = 0) => Array.from({ length: 6 }, (_, i) => P(r, i * 60 + o)).join('L');
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
const DEFS = `<defs>
  <radialGradient id="skPl" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#4a5d66"/><stop offset=".55" stop-color="#26363e"/><stop offset="1" stop-color="#0d1b22"/></radialGradient>
  <linearGradient id="skSt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6fbfc"/><stop offset=".35" stop-color="#b3c1c6"/><stop offset=".62" stop-color="#7d8d94"/><stop offset="1" stop-color="#d5dfe2"/></linearGradient>
  <linearGradient id="skDk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9ea5"/><stop offset="1" stop-color="#3f4e55"/></linearGradient>
  <linearGradient id="skBr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".4" stop-color="#e0a93c"/><stop offset=".75" stop-color="#a26d17"/><stop offset="1" stop-color="#e7bb5a"/></linearGradient>
  <linearGradient id="skJe" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#4b86bd"/><stop offset="1" stop-color="#22507f"/></linearGradient>
  <linearGradient id="skLe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4622b"/><stop offset="1" stop-color="#6d3413"/></linearGradient>
  <pattern id="skTw" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="5" height="2" fill="#fff" opacity=".07"/></pattern></defs>`;
/** Рисунок в центре циферблата. */
function art(kind: SkillKind, n: number): string {
  if (kind === 'bolt') return `<circle r="88" fill="url(#skPl)"/>${[45, 135, 225, 315].map((a) => `<g transform="translate(${P(66, a)})"><circle r="8" fill="#101d23"/><circle r="6.500" fill="url(#skDk)"/><path d="M-4 0H4" stroke="#1a272d" stroke-width="2"/></g>`).join('')}
    <circle r="52" fill="#0c171c" opacity=".55"/><g class="turn"><path d="M-15 30-10 84Q-10 92 0 92 10 92 10 84L15 30Z" fill="url(#skSt)" stroke="#3a484e" stroke-width="1.500"/><path d="M-4 52-3 82H3L4 52Z" fill="#6b7a81" opacity=".6"/><circle r="45" fill="url(#skSt)" stroke="#3a484e" stroke-width="1.500"/><path d="M${hex(37)}Z" fill="#17232a"/><path d="M${hex(34)}Z" fill="url(#skBr)" stroke="#5f4110" stroke-width="2"/><circle r="24" fill="none" stroke="#fff3c9" stroke-width="2" opacity=".7"/><text y="4.500" text-anchor="middle" font-size="12" font-weight="800" fill="#5f4110">10.9</text></g>`;
  if (kind === 'lock') {
    const x = (i: number) => (n > 1 ? -52 + (i * 104) / (n - 1) : 0), zig = (h: number) => Array.from({ length: 7 }, (_, i) => `${i % 2 ? 4 : -4} ${(-42 + (i * h) / 6).toFixed(1)}`).join('L');
    return `<circle r="88" fill="url(#skPl)"/><rect x="-74" y="-50" width="148" height="100" rx="13" fill="url(#skBr)" stroke="#5f4110" stroke-width="2"/><path d="M-66-43H66" stroke="#fff3c9" stroke-width="2" opacity=".6"/><rect x="-74" y="18" width="148" height="20" fill="#24180a"/>
      ${Array.from({ length: n }, (_, i) => `<g class="pin" data-i="${i}" transform="translate(${x(i)} 0)"><rect x="-8" y="-43" width="16" height="66" rx="3" fill="#2d1f0c"/><path class="spr" d="M${zig(24)}" fill="none" stroke="#cfd8db" stroke-width="2"/><rect class="drv" x="-6.500" y="-18" width="13" height="22" rx="2" fill="url(#skSt)"/><path class="key" d="M-6.500 5H6.500V${17 + ((i * 5) % 3) * 2}L0 ${23 + ((i * 5) % 3) * 2}-6.500 ${17 + ((i * 5) % 3) * 2}Z" fill="#ffd36b"/></g>`).join('')}
      <path d="M-74 0H74" stroke="#7dff9a" stroke-width="1.500" stroke-dasharray="5 4" opacity=".8"/><g class="pick" data-x="${Array.from({ length: n }, (_, i) => x(i)).join(',')}"><path d="M0 24 Q3 33 14 33H112" fill="none" stroke="#1b262b" stroke-width="7" stroke-linecap="round"/><path d="M0 24 Q3 33 14 33H112" fill="none" stroke="#e9f0f2" stroke-width="3.500" stroke-linecap="round"/></g>`;
  }
  if (kind === 'pocket') return `<circle r="88" fill="url(#skJe)"/><circle r="88" fill="url(#skTw)"/><path d="M-84-28H84" stroke="#173a5e" stroke-width="3"/><path d="M-85-23H85" stroke="#ff9d3c" stroke-width="2" stroke-dasharray="6 4"/>
      <g class="wal"><rect x="-37" y="-25" width="74" height="78" rx="7" fill="url(#skLe)" stroke="#43200b" stroke-width="2"/><path d="M-37-6H37" stroke="#43200b" stroke-width="1.500" opacity=".6"/><path d="M-30-25V-34H-2V-25Z" fill="#8bd07a"/><path d="M-6-25V-31H24V-25Z" fill="#ffb7c4"/><rect x="-31" y="-19" width="62" height="66" rx="4" fill="none" stroke="#e0a066" stroke-width="1.500" stroke-dasharray="4 3"/><circle cx="24" cy="-6" r="5" fill="#ffd36b" stroke="#7a4f10"/></g>
      <path d="M-52-6H52V44L0 78-52 44Z" fill="url(#skJe)" stroke="#173a5e" stroke-width="2"/><path d="M-52-6H52V44L0 78-52 44Z" fill="url(#skTw)"/><path d="M-46 0H46V41L0 70-46 41ZM-46 7H46" fill="none" stroke="#ff9d3c" stroke-width="2" stroke-dasharray="6 4"/><path d="M-34 26Q-14 10 0 28 14 10 34 26" fill="none" stroke="#ff9d3c" stroke-width="2" stroke-dasharray="6 4"/><circle cx="-46" cy="0" r="5" fill="#d98a3c" stroke="#6d3413"/><circle cx="46" cy="0" r="5" fill="#d98a3c" stroke="#6d3413"/>`;
  return `<circle r="88" fill="url(#skDk)"/><g class="turn"><circle r="80" fill="#101b20"/>${Array.from({ length: 50 }, (_, i) => `<path d="M${P(i % 5 ? 72 : 66, i * 7.2)}L${P(78, i * 7.2)}" stroke="#f3f7f7" stroke-width="${i % 5 ? 1.2 : 2.4}"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<text transform="translate(${P(55, i * 36)}) rotate(${i * 36})" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#f3f7f7">${i * 10}</text>`).join('')}
    <circle r="42" fill="url(#skDk)"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${P(33, i * 15)}L${P(42, i * 15)}" stroke="#1b272c" stroke-width="3"/>`).join('')}<circle r="33" fill="url(#skSt)"/><circle r="9" fill="#26363e"/><path d="M0-30V-14" stroke="#d63a2f" stroke-width="4" stroke-linecap="round"/></g><path d="M0-91-7-103H7Z" fill="#ff5a3c"/>`;
}
const SOUND: Record<SkillKind, [string, string, string]> = { bolt: ['ratchet', 'slip', 'wrench'], lock: ['pin', 'locked', 'snap'], pocket: ['rustle', 'swing', 'pick'], safe: ['pin', 'locked', 'snap'] };
const FAIL: Record<SkillKind, string> = { bolt: 'Сорвалось!', lock: 'Отмычка соскочила!', pocket: 'Заметили!', safe: 'Сбился!' };

/** Показывает мини-игру. Возвращает 0, если не вышло, иначе чистоту работы от 0,35 до 1. */
export function skill(ui: UI, o: SkillOpts): Promise<number> {
  const g = ui.g, n = o.rounds ?? 3, max = o.miss ?? 3, zone = o.zone ?? 44, perf = Math.max(7, zone * 0.24), [good, bad, done] = SOUND[o.kind];
  if (ui.autoSkill !== null) return new Promise((r) => setTimeout(() => { for (let i = 0; i < n; i++) o.hit?.(true, i, false); r(ui.autoSkill ?? 0); }, 350));
  return new Promise((res) => {
    const e = el('div', 'skill k-' + o.kind, `<div class="sk-h"><b>${esc(o.title)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div>
      <div class="sk-d"><svg viewBox="-130 -130 260 260">${DEFS}<circle r="122" fill="#0a1c24"/><circle r="122" fill="none" stroke="#f7fbf8" stroke-width="2.500" opacity=".9"/>${Array.from({ length: 72 }, (_, i) => `<path d="M${P(i % 6 ? 112 : 108, i * 5)}L${P(116, i * 5)}" stroke="#a9c4c8" stroke-width="${i % 6 ? 1 : 2}" opacity=".55"/>`).join('')}<path class="zn"/><path class="pf"/>${art(o.kind, n)}</svg><i class="run"><b></b></i></div>
      <div class="sk-p">${'<i></i>'.repeat(n)}<span></span></div><p class="sk-t"><span class="t1">Жми в любом месте, когда огонёк в зелёной зоне</span><span class="t2"><kbd>E</kbd> или <kbd>Пробел</kbd>, когда огонёк в зелёной зоне</span></p><button class="btn sk-x">${ic('x', 16)}Бросить</button>`);
    if (o.color) e.style.setProperty('--c', o.color);
    const $ = <T extends Element = HTMLElement>(q: string) => e.querySelector(q) as T, run = $('.run'), zn = $<SVGPathElement>('.zn'), pf = $<SVGPathElement>('.pf'), dial = $('.sk-d'), pips = [...e.querySelectorAll<HTMLElement>('.sk-p i')], turn = e.querySelector<SVGGElement>('.turn'), pick = e.querySelector<SVGGElement>('.pick'), px = pick?.dataset.x?.split(',').map(Number) ?? [], wal = e.querySelector<SVGGElement>('.wal');
    let i = 0, miss = 0, sum = 0, a = Math.random() * 360, dir = Math.random() < 0.5 ? -1 : 1, sp = o.speed ?? 180, zc = 0, hold = 0.45, t = 0, over = false, spun = 0;
    const place = () => { zc = a + dir * (105 + Math.random() * 150); zn.setAttribute('d', sector(R0, R1, zc - zone / 2, zc + zone / 2)); pf.setAttribute('d', sector(R0, R1, zc - perf / 2, zc + perf / 2)); run.classList.toggle('back', dir < 0); };
    const move = () => { if (turn) { spun += o.kind === 'safe' ? dir * (70 + Math.random() * 120) : 60; turn.style.transform = `rotate(${spun}deg)`; } if (pick && px.length) pick.style.transform = `translate(${px[Math.min(i, px.length - 1)]}px,0)`; if (wal) wal.style.transform = `translate(0,${-i * (46 / n)}px) rotate(${i % 2 ? 2.5 : -2}deg)`; e.querySelectorAll('.pin').forEach((q, j) => q.classList.toggle('set', j < i)); };
    const word = (s: string, c: string) => { dial.querySelector('.sk-w')?.remove(); dial.append(el('b', 'sk-w ' + c, esc(s))); }, buzz = (c: string) => { dial.classList.remove('ok', 'no'); void dial.offsetWidth; dial.classList.add(c); };
    const end = (v: number, wait: number) => { over = true; ui.skillOff = null; setTimeout(() => { e.classList.add('off'); setTimeout(() => e.remove(), 200); ui.tickers.delete(tick); ui.block(false); ui.root.classList.remove('skilling'); res(v); }, wait); };
    const tap = () => {
      if (over || t < 0.3 || hold > 0) return; const d = wrap(a - zc);
      if (Math.abs(d) <= zone / 2 + 2) {
        const best = Math.abs(d) <= perf / 2 + 1.5; sum += best ? 1 : 0.8; i++; pips[i - 1].className = best ? 'on best' : 'on'; word(best ? 'Отлично!' : 'Точно!', best ? 'g2' : 'g1'); buzz('ok'); g.audio.sfx(good); platform.vibrate(best ? 24 : 12); o.hit?.(true, i - 1, best); dir = -dir; sp *= 1.08; hold = 0.3; move();
        if (i >= n) { zn.setAttribute('d', sector(R0, R1, 0, 359.9)); pf.setAttribute('d', ''); run.style.opacity = '0'; g.audio.sfx(done); end(clamp(sum / n - miss * 0.1, 0.35, 1), 560); return; } place();
      } else {
        miss++; const late = Math.sign(d) === dir && Math.abs(d) < 120; word(miss >= max ? FAIL[o.kind] : late ? 'Поздно' : 'Рано', 'bad'); buzz('no'); g.audio.sfx(bad); platform.vibrate(45); $('.sk-p span').textContent = `Промахи: ${miss} из ${max}`; o.hit?.(false, i, false); hold = 0.32; if (miss >= max) end(0, 760);
      }
    };
    const tick = (dt: number) => { t += dt; if (g.input.raw('use') || g.input.raw('jump') || g.input.raw('hit')) tap(); if (over) return; if (hold > 0) { hold -= dt; if (t > 0.45) return; } a += dir * sp * Math.min(dt, 0.05) * (t < 0.45 ? 0 : 1); run.style.transform = `rotate(${a.toFixed(1)}deg)`; };
    e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); g.audio.unlock(); if ((ev.target as Element).closest('.sk-x')) return; tap(); }); $('.sk-x').addEventListener('click', () => { if (!over) { g.audio.sfx('close'); end(0, 0); } });
    ui.skillOff = () => { if (!over) end(0, 0); }; ui.block(true); ui.root.classList.add('skilling'); ui.root.insertBefore(e, ui.root.querySelector('.fx.black')); place(); move(); run.style.transform = `rotate(${a}deg)`; g.audio.sfx('open'); ui.tickers.add(tick);
  });
}
