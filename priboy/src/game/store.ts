// Состояние игрока: локально или под управлением сервера. Интерфейс подписывается на изменения.
import { apply, migrate, newSave, type Action, type Result, type Save } from '../../shared/economy';
import { localStore, platform } from '../platform/platform';

export interface Settings { quality: string; auto: boolean; music: number; sfx: number; sens: number; invert: boolean; steer: 'buttons' | 'wheel' | 'tilt'; fps30: boolean; vibro: boolean; left: boolean; autoAlign: boolean; labels: boolean; hudScale: number; server: string; /** последний выбранный сервер города */ room: string; /** кого сажаем в машину: 0 — всех, 1 — друзей и команду, 2 — никого */ door: 0 | 1 | 2; station: number; /** ключи профилей: адрес сервера → ключ */ keys?: Record<string, string> }
const DEF: Settings = { quality: '', auto: true, music: 0.55, sfx: 0.8, sens: 1, invert: false, steer: 'buttons', fps30: false, vibro: true, left: false, autoAlign: true, labels: true, hudScale: 1, server: '', room: '', door: 0, station: 0 };

export class Store {
  s: Save = newSave('', Date.now()); set: Settings = { ...DEF };
  /** Когда игра онлайн, действие дополнительно уходит на сервер, и его ответ главнее. */
  remote: ((a: Action) => void) | null = null;
  private subs = new Set<() => void>(); private t: ReturnType<typeof setTimeout> | null = null;
  onResult: ((a: Action, r: Result) => void) | null = null;
  /** Поправка времени сервера, мс. */
  skew = 0;
  now() { return Date.now() + this.skew; }

  async load() {
    try { this.set = { ...DEF, ...JSON.parse(localStore.get('priboy.set.v1') ?? '{}') }; } catch { this.set = { ...DEF }; }
    let raw: unknown = null; try { const j = await platform.load(); raw = j ? JSON.parse(j) : null; } catch { raw = null; }
    this.s = migrate(raw, Date.now());
  }
  act(a: Action): Result {
    const r = apply(this.s, a, this.now());
    if (r.ok) { this.remote?.(a); this.save(); this.emit(); }
    this.onResult?.(a, r);
    return r;
  }
  /** Принимает состояние с сервера. */
  adopt(s: Save) { this.s = migrate(s, this.now()); this.emit(); }
  on(f: () => void) { this.subs.add(f); return () => this.subs.delete(f); }
  emit() { for (const f of this.subs) f(); }
  /** Обещание исполняется, когда запись дошла до хранилища (для flush). */
  async save(flush = false): Promise<void> {
    if (this.remote) return; // онлайн-прогресс хранит сервер
    if (this.t) clearTimeout(this.t);
    const w = async () => { this.t = null; try { await platform.save(JSON.stringify(this.s), flush); } catch { /* переполнено хранилище */ } };
    if (flush) await w(); else this.t = setTimeout(w, 600);
  }
  /** Стирает одиночную игру: дальше страница перезагружается и начинается с титра. */
  reset() { if (this.t) clearTimeout(this.t); this.s = newSave('', Date.now()); const j = JSON.stringify(this.s); this.save = async () => undefined; void platform.save(j, true); }
  saveSettings() { localStore.set('priboy.set.v1', JSON.stringify(this.set)); }
}
