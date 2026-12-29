// Мелкие помощники интерфейса: форматирование, экранирование, экономные обновления DOM.
import { icon, type IconName } from './icons';

export const NB = '\u00a0';
const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
export const num = (n: number) => nf.format(Math.round(n)).replace(/\s/g, NB);
export const rub = (n: number) => `${num(n)}${NB}₽`;
/** 1 заказ, 2 заказа, 5 заказов. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
}
export const count = (n: number, one: string, few: string, many: string) => `${num(n)}${NB}${plural(n, one, few, many)}`;
export const pearls = (n: number) => count(n, 'жемчужина', 'жемчужины', 'жемчужин');
/** Экранирование всего, что пришло от других игроков. */
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const clock = (sec: number) => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const lap = (ms: number) => { const s = ms / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; };
export const hm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
export const dist = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10}${NB}м` : `${(m / 1000).toFixed(1).replace('.', ',')}${NB}км`);
export const ic = (n: string, size = 20, cls = '') => icon((n === 'eye' ? 'camera' : n) as IconName, size, cls);

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e;
}
type Cached = HTMLElement & { _t?: string; _h?: boolean; _s?: Record<string, string> };
/** Меняет текст, только если он другой: лишние перерисовки на телефоне дороги. */
export function text(e: HTMLElement, s: string) { const c = e as Cached; if (c._t !== s) { c._t = s; e.textContent = s; } }
export function show(e: HTMLElement, on: boolean) { const c = e as Cached; if (c._h !== on) { c._h = on; e.hidden = !on; } }
export function css(e: HTMLElement, k: string, v: string) { const c = e as Cached; c._s ??= {}; if (c._s[k] !== v) { c._s[k] = v; e.style.setProperty(k, v); } }

/** Полоска значения 0…1. */
export const bar = (k: number, color = 'var(--aqua)') => `<i class="bar"><i style="width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%;background:${color}"></i></i>`;
export const price = (r: number, p?: number) => (p ? `<span class="pr">${ic('pearl', 15)}${num(p)}</span>` : `<span class="pr">${r ? rub(r) : 'Бесплатно'}</span>`);
