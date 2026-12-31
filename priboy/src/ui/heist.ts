// Экран ночного визита: шум или внимание охраны, время, сумка, подписи у вещей и значки над людьми.
import { clamp, damp } from '../core/math';
import { LOOT, LOOT_BY } from '../../shared/thief';
import sheetUrl from '../assets/heist/icons.webp';
import { clock, css, el, esc, ic, rub, show, text } from './dom';
import type { UI } from './ui';

/** Порядок картинок на листе: 31 вещь, четыре инструмента и маска. */
const ORDER = [...LOOT.map((x) => x.id), 't_picks', 't_soles', 't_cover', 't_radio', 'g_mask'];
/** Картинка вещи с листа. */
export const lootPic = (id: string, size = 44, cls = '') => { const i = ORDER.indexOf(id), q = Math.max(0, i); return `<i class="lpic ${cls}" style="width:${size}px;height:${size}px;background-image:url(${sheetUrl});background-position:${(q % 6) * 20}% ${Math.floor(q / 6) * 20}%"></i>`; };
const kg = (n: number) => n.toFixed(n < 9.95 ? 1 : 0).replace('.', ',');

/** Что оказалось в чужом кармане: вещь с картинкой или деньги. */
export function lootCard(ui: UI, id: string, sum: number) {
  ui.root.querySelector('.rew')?.remove(); const L = LOOT_BY[id], e = el('div', 'rew lcard', L ? `${lootPic(id, 58)}<div><small>В кармане</small><b>${esc(L.name)}</b><small>${kg(L.w)} кг, неси Шмелю</small></div>` : `<i class="lcoin">${ic('coins', 30)}</i><div><small>В кармане</small><b>${rub(sum)}</b><small>Уже у тебя</small></div>`); ui.root.insertBefore(e, ui.root.querySelector('.fx.black')); setTimeout(() => e.remove(), 2600);
}
export interface HeistView {
  noise: number; seen: number; /** насколько громко прямо сейчас */ loud: number; time: number; alarm: number; kg: number; cap: number; rub: number; state: string; mood: 'calm' | 'warn' | 'bad'; /** 0…1 — герой укрыт от взгляда */ hidden: boolean;
}
export interface HeistMark { key: string; x: number; y: number; kind: 'z' | '?' | '!' | 'eye'; k: number }
export interface HeistTag { id: string; x: number; y: number; k: number; note: string; bad?: boolean; title?: string }

export class HeistHud {
  private ui: UI; private el: HTMLElement; private $: Record<string, HTMLElement> = {}; private cv: CanvasRenderingContext2D; private bars = new Float32Array(34); private head = 0; private acc = 0; private lv = 0; private money = 0; private marksEl = new Map<string, HTMLElement>(); private tagKey = ''; private ear: boolean; private w = 0; private low = 0; private lowT = 0; private tw = 200;
  constructor(ui: UI, o: { name: string; ear: boolean; coins: number; day: boolean }) {
    this.ui = ui; this.ear = o.ear; this.el = el('div', 'hst', `
      <div class="hs-red" data-r="red"></div>
      <div class="hs-l"><div class="hs-name">${ic(o.day ? 'sun' : 'moon', 17)}<b>${esc(o.name)}</b></div><div class="hs-time"><b data-r="time"></b><i class="bar"><i data-r="tbar"></i></i></div></div>
      <div class="hs-c" data-r="c"><div class="hs-m">${ic(o.ear ? 'ear' : 'look', 20)}<canvas data-r="cv"></canvas><i class="hs-dot" data-r="hid" title="Укрытие">${ic('shield', 16)}</i></div><div class="hs-s" data-r="state"></div><div class="hs-al" data-r="al" hidden><span>Патруль у дверей через</span><b data-r="alT"></b></div></div>
      <div class="hs-r" data-r="bag"><div class="hs-sum"><b data-r="rub"></b><small data-r="kg"></small></div><div class="hs-sack">${ic('bag', 25)}<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19.500"/><circle data-r="ring" class="on" cx="22" cy="22" r="19.500" pathLength="100" stroke-dasharray="0 100"/></svg></div></div>
      <div class="hs-tag" data-r="tag" hidden></div>`);
    ui.root.append(this.el); for (const e of this.el.querySelectorAll<HTMLElement>('[data-r]')) this.$[e.dataset.r!] = e; this.cv = (this.$.cv as unknown as HTMLCanvasElement).getContext('2d')!; ui.root.classList.add('in-heist'); ui.touch.heist(o.coins);
  }
  frame(dt: number, v: HeistView) {
    const $ = this.$, al = v.alarm > 0, L = this.ear ? v.noise : v.seen; this.lv = damp(this.lv, L, 14, dt); this.acc += dt; while (this.acc > 0.05) { this.acc -= 0.05; this.head = (this.head + 1) % this.bars.length; this.bars[this.head] = clamp(v.loud, 0, 1); }
    text($.time, clock(v.time)); css($.tbar, 'width', `${clamp(v.time / 1.1, 0, 100).toFixed(0)}%`); this.el.classList.toggle('late', v.time < 20 && !al); this.el.classList.toggle('alarm', al); show($.al, al); if (al) text($.alT, v.alarm.toFixed(1).replace('.', ',')); css($.red, 'opacity', al ? (0.55 + 0.35 * Math.sin(v.alarm * 7)).toFixed(2) : clamp(v.seen * 0.8, 0, 0.7).toFixed(2));
    text($.state, v.state); $.c.dataset.m = v.mood; show($.hid, v.hidden); this.money = Math.abs(this.money - v.rub) < 1 ? v.rub : damp(this.money, v.rub, 6, dt); text($.rub, rub(this.money)); text($.kg, `${kg(v.kg)} из ${kg(v.cap)} кг`); css($.ring, 'stroke-dasharray', `${(clamp(v.kg / v.cap, 0, 1) * 100).toFixed(0)} 100`); $.bag.classList.toggle('full', v.kg > v.cap * 0.93); this.draw();
  }
  /** Живая волна: сколько шума было и сколько ещё можно. */
  private draw() {
    const c = this.cv, e = c.canvas, r = Math.min(2, devicePixelRatio || 1), w = e.clientWidth, h = e.clientHeight; if (!w) return; if (this.w !== w) { this.w = w; e.width = w * r; e.height = h * r; } c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); const n = this.bars.length, s = w / n, k = this.lv;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, on = t < k, b = this.bars[(this.head - (n - 1 - i) + n * 2) % n], wob = 0.12 + 0.07 * Math.sin(i * 1.7 + performance.now() / 260), a = clamp(wob + b * 1.5 + (on ? 0.22 + 0.4 * Math.sin((t / Math.max(k, 0.05)) * Math.PI) * k : 0), 0.1, 1) * (h - 4); c.fillStyle = on ? (t > 0.72 ? '#ff5a3c' : t > 0.45 ? '#ffc44d' : '#25c2b7') : 'rgba(214,240,240,.26)'; c.beginPath(); c.roundRect(i * s + s * 0.2, (h - a) / 2, s * 0.6, a, s * 0.3); c.fill(); }
    if (this.ear) { c.fillStyle = 'rgba(247,251,248,.75)'; c.fillRect(w * 0.6 - 0.75, 1, 1.5, h - 2); }
  }
  /** Подпись у вещи; шкалу шума и состояние не перекрывает. */
  tag(o: HeistTag | null) {
    const e = this.$.tag; show(e, !!o); if (!o) { this.tagKey = ''; return; } if (--this.lowT < 0) { this.lowT = 20; const c = this.$.c.getBoundingClientRect(); this.low = c.bottom; this.tw = e.offsetWidth; const m = c.width / 2 + this.tw / 2; if (Math.abs(o.x - innerWidth / 2) > m) this.low = 0; } o.x = clamp(o.x, this.tw / 2 + 8, innerWidth - this.tw / 2 - 8); o.y = Math.max(o.y, this.low + 76); const key = o.id + o.note + (o.title ?? ''); if (key !== this.tagKey) { this.tagKey = key; this.lowT = 0; const L = LOOT_BY[o.id]; e.innerHTML = `<div class="hs-pic">${L ? lootPic(o.id, 50) : ic(o.id, 28)}<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26" pathLength="100" stroke-dasharray="0 100"/></svg></div><div><b>${esc(o.title ?? L?.name ?? '')}</b><small>${esc(o.note)}</small></div>`; } e.classList.toggle('no', !!o.bad); css(e, 'transform', `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`); css(e.querySelector('circle') as unknown as HTMLElement, 'stroke-dasharray', `${(o.k * 100).toFixed(0)} 100`);
  }
  marks(list: HeistMark[]) {
    const seen = new Set<string>(); for (const m of list) { seen.add(m.key); let e = this.marksEl.get(m.key); if (!e) { e = el('div', 'hs-mark'); this.el.append(e); this.marksEl.set(m.key, e); } if (e.dataset.k !== m.kind) { e.dataset.k = m.kind; e.innerHTML = m.kind === 'z' ? '<i>z</i><i>z</i><i>z</i>' : m.kind === 'eye' ? ic('look', 22) : `<b>${m.kind}</b>`; } css(e, 'transform', `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) translate(-50%,-100%)`); css(e, '--k', m.k.toFixed(2)); }
    for (const [k, e] of this.marksEl) if (!seen.has(k)) { e.remove(); this.marksEl.delete(k); }
  }
  /** Вещь улетает в сумку. */
  fly(id: string, x: number, y: number) { const e = el('div', 'hs-fly', lootPic(id, 54)), r = this.$.bag.querySelector('.hs-sack')!.getBoundingClientRect(); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; this.el.append(e); void e.offsetWidth; e.style.transform = `translate(${r.left + r.width / 2}px,${r.top + r.height / 2}px) translate(-50%,-50%) scale(.35) rotate(25deg)`; e.style.opacity = '.2'; setTimeout(() => { e.remove(); this.$.bag.classList.remove('hop'); void this.$.bag.offsetWidth; this.$.bag.classList.add('hop'); }, 520); }
  /** Большая короткая надпись по центру. */
  shout(t: string, bad = true) { this.el.querySelector('.hs-shout')?.remove(); const e = el('div', 'hs-shout' + (bad ? ' bad' : ''), esc(t)); this.el.append(e); setTimeout(() => e.remove(), 2300); }
  remove() { this.el.remove(); this.ui.root.classList.remove('in-heist'); this.ui.touch.heist(-1); }
}

/** Итог визита: что вынес, сколько это стоит и как всё прошло. */
export function resultCard(ui: UI, o: { name: string; got: string[]; rub: number; clean: boolean; xp: number; time: number; note: string }): Promise<boolean> {
  const G = o.got.length; return ui.box(`<div class="hs-res ${o.clean ? 'ok' : ''}"><div class="hs-stamp">${o.clean ? 'Чисто' : 'С шумом'}</div><small>${esc(o.name)}, ${clock(o.time)}</small><h2>${G ? (o.clean ? 'Как и не было никого' : 'Добыча есть, но тебя ищут') : 'С пустыми руками'}</h2><div class="hs-got">${o.got.map((id, i) => `<div style="--i:${i}">${lootPic(id, 58)}<b>${esc(LOOT_BY[id].name)}</b></div>`).join('') || '<p>Сумка пустая. Зато нервы закалились.</p>'}</div>${G ? `<div class="hs-tot"><span>Шмель даст около</span><b>${rub(o.rub)}</b></div>` : ''}<p>${esc(o.note)}</p></div>`, [...(G ? [{ t: 'Позже' }] : []), { t: G ? 'К Шмелю' : 'Понятно', c: 'go' }]).then((i) => G > 0 && i === 1);
}
