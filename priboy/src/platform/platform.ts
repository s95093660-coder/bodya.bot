// Площадки: сайт, Яндекс Игры, Android, демо-файл. Игра знает только этот интерфейс.
import { PACKS, STARTER } from '../../shared/catalog';

export interface Buy { ok: boolean; err?: string; /** номер покупки: по нему сервер проверит оплату */ token?: string; /** сервер уже начислил сам */ credited?: boolean; /** сообщить площадке, что товар выдан; звать только после сохранения */ done?: () => Promise<void> }
/** Оплаченная, но ещё не выданная покупка. */
export interface Paid { sku: string; done: () => Promise<void>; token?: string; /** чей профиль платил: 'local' — одиночная игра, метка — профиль на сервере, пусто — неизвестно */ acct?: string }
export interface Platform {
  id: 'web' | 'yandex' | 'android' | 'single';
  /** Есть ли настоящая реклама и настоящие платежи самой площадки. */
  realAds: boolean; realPay: boolean;
  /** Касса магазина приложений, которая работает и в онлайне. По правилам Google Play другой оплаты в такой сборке быть не должно. */
  store: '' | 'gplay';
  init(): Promise<void>;
  ready(): void; gameplay(on: boolean): void;
  load(): Promise<string | null>; /** flush — записать немедленно; обещание исполняется, когда запись дошла */ save(json: string, flush?: boolean): Promise<void>;
  rewarded(): Promise<boolean>; interstitial(): Promise<void>;
  buy(sku: string, acct?: string): Promise<Buy>;
  prices(): Promise<Record<string, string>>;
  /** Покупки, которые оплачены, но не были зачислены (вкладка закрылась). */
  pending(): Promise<Paid[]>;
  /** Окно с выбором рекламы, если закон страны его требует. */
  adPrivacy(): (() => void) | null;
  score(points: number): void; vibrate(ms: number): void;
  userName(): string | null;
  /** Отправить другу. Возвращает 'share', если открылось системное окно, 'copy', если ссылка скопирована, '' — не вышло. */
  share(text: string, url: string): Promise<'share' | 'copy' | ''>;
  copy(text: string): Promise<boolean>;
}
/** Копирование: сначала современный способ, потом старый — он работает и без https. */
async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* нет доступа */ }
  const e = document.createElement('textarea'); e.value = t; e.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.append(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } e.remove(); return ok;
}
async function shareWeb(text: string, url: string): Promise<'share' | 'copy' | ''> {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) try { await navigator.share({ text, url }); return 'share'; } catch (e) { if ((e as Error).name === 'AbortError') return 'share'; }
  return (await copyText(url)) ? 'copy' : '';
}
const KEY = 'priboy.save.v1';
export const localStore = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return mem.get(k) ?? null; } },
  set(k: string, v: string) { mem.set(k, v); try { localStorage.setItem(k, v); } catch { /* приватный режим: держим в памяти */ } },
  del(k: string) { mem.delete(k); try { localStorage.removeItem(k); } catch { /* нет доступа */ } },
};
const mem = new Map<string, string>();

/** Показ заглушки рекламы и тестовой покупки — для демо, где рекламной сети и кассы нет. */
export type DemoUi = { ad(): Promise<boolean>; pay(sku: string): Promise<boolean> };
export let demo: DemoUi = { ad: async () => true, pay: async () => false };
export const setDemoUi = (d: DemoUi) => { demo = d; };
/** Без настоящей сети и кассы товар выдаёт только демо-сборка. В рабочей игре — честный отказ. */
const demoAd = async () => __DEMO__ && (await demo.ad());
const demoPay = async (sku: string): Promise<Buy> => (!__DEMO__ ? { ok: false, err: 'Покупки доступны в онлайне' } : (await demo.pay(sku)) ? { ok: true } : { ok: false, err: 'Покупка отменена' });

/** Установка на экран телефона из браузера. ask есть, только если браузер готов её предложить. */
export const install = {
  ask: null as (() => Promise<boolean>) | null,
  ios: () => __TARGET__ === 'web' && /iPhone|iPad/.test(navigator.userAgent) && !(navigator as { standalone?: boolean }).standalone,
};
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

class Web implements Platform {
  id: Platform['id'] = __TARGET__ === 'single' ? 'single' : 'web';
  realAds = false; realPay = false; store = '' as const; private last = ''; private kept: string | null = null;
  async init() {
    if (this.id !== 'web') {
      // демо-страница: когда выходит новая версия, она перезагружается сама; прогресс передаём из старой в новую
      const hot = (window as { claude?: { hot?: { snapshot?(f: () => unknown): void; ready?(f: (d?: { s?: string }) => void): void; data?: { s?: string } } } }).claude?.hot; if (!hot) return;
      try { hot.snapshot?.(() => ({ s: this.last })); await Promise.race([new Promise<void>((r) => { if (hot.ready) hot.ready((d) => { this.kept = d?.s || null; r(); }); else { this.kept = hot.data?.s || null; r(); } }), new Promise((r) => setTimeout(r, 900))]); } catch { /* страница открыта сама по себе */ }
      return;
    }
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); const ev = e as InstallEvent; install.ask = async () => { install.ask = null; await ev.prompt(); return (await ev.userChoice).outcome === 'accepted'; }; });
    if ('serviceWorker' in navigator && isSecureContext && !__DEMO__) navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  }
  ready() { /* не требуется */ } gameplay() { /* не требуется */ }
  async load() { return localStore.get(KEY) ?? this.kept; }
  async save(j: string) { this.last = j; localStore.set(KEY, j); }
  rewarded() { return demoAd(); }
  async interstitial() { /* на своём сайте полноэкранной рекламы нет */ }
  buy(sku: string) { return demoPay(sku); }
  async prices() { return {}; } async pending() { return []; } adPrivacy() { return null; }
  score() { /* таблица рекордов — на сервере */ }
  vibrate(ms: number) { try { navigator.vibrate?.(ms); } catch { /* не поддерживается */ } }
  userName() { return null; }
  share(text: string, url: string) { return shareWeb(text, url); }
  copy(t: string) { return copyText(t); }
}

/** Покупку гасим после выдачи. Если связь пропала ровно между ними, номер остаётся в списке выданных, и второй раз товар не начислится. */
class Given {
  private k = 'priboy.given.v1'; private off: (token: string) => Promise<void>; private s: Set<string> | null = null;
  constructor(off: (token: string) => Promise<void>) { this.off = off; }
  private get set() { if (!this.s) try { this.s = new Set(JSON.parse(localStore.get(this.k) ?? '[]') as string[]); } catch { this.s = new Set(); } return this.s; }
  private keep() { localStore.set(this.k, JSON.stringify([...this.set])); }
  has(t: string) { return this.set.has(t); }
  async used(t: string) { this.set.add(t); this.keep(); try { await this.off(t); this.set.delete(t); this.keep(); } catch { /* погасим при следующем входе */ } }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
class Yandex implements Platform {
  id = 'yandex' as const; realAds = true; realPay = false; store = '' as const; adPrivacy() { return null; }
  private sdk: any = null; private player: any = null; private payments: any = null; private lastAd = 0;
  async init() {
    const Y = (window as any).YaGames; if (!Y) return;
    try { this.sdk = await Y.init(); } catch { return; }
    try { this.player = await this.sdk.getPlayer({ scopes: false }); } catch { this.player = null; }
    try { this.payments = await this.sdk.getPayments({ signed: false }); this.realPay = true; } catch { this.payments = null; }
  }
  ready() { this.sdk?.features?.LoadingAPI?.ready?.(); }
  gameplay(on: boolean) { const g = this.sdk?.features?.GameplayAPI; if (on) g?.start?.(); else g?.stop?.(); }
  async load() {
    const loc = localStore.get(KEY);
    try { const d = await this.player?.getData?.(['save']); const c = typeof d?.save === 'string' ? (d.save as string) : null; if (c && loc) return JSON.parse(c).last >= JSON.parse(loc).last ? c : loc; return c ?? loc; } catch { return loc; }
  }
  private t = 0; private next: string | null = null;
  async save(j: string, flush = false) {
    localStore.set(KEY, j); this.next = j; const now = Date.now();
    // облако Яндекса ограничивает частоту записи, поэтому пишем не чаще раза в 20 секунд
    if (flush || now - this.t > 20000) { this.t = now; this.next = null; try { await this.player?.setData?.({ save: j }, flush); } catch { /* нет связи: останется копия на телефоне */ } }
  }
  rewarded() { return new Promise<boolean>((res) => { if (!this.sdk) return res(false); let ok = false; this.sdk.adv.showRewardedVideo({ callbacks: { onRewarded: () => { ok = true; }, onClose: () => res(ok), onError: () => res(false) } }); }); }
  interstitial() { return new Promise<void>((res) => { if (!this.sdk || Date.now() - this.lastAd < 90000) return res(); this.lastAd = Date.now(); this.sdk.adv.showFullscreenAdv({ callbacks: { onClose: () => res(), onError: () => res(), onOffline: () => res() } }); }); }
  async buy(sku: string): Promise<Buy> { if (!this.payments) return { ok: false, err: 'Покупки сейчас недоступны' }; try { const p = await this.payments.purchase({ id: sku }); return { ok: true, done: () => this.used(p.purchaseToken) }; } catch { return { ok: false, err: 'Покупка не завершена' }; } }
  async prices() { try { const c = await this.payments?.getCatalog(); return Object.fromEntries((c ?? []).map((x: any) => [x.id, x.price])); } catch { return {}; } }
  private given = new Given(async (t) => { await this.payments.consumePurchase(t); }); private used(token: string) { return this.given.used(token); }
  async pending() {
    try { const out: Paid[] = []; for (const p of (await this.payments?.getPurchases()) ?? []) { if (this.given.has(p.purchaseToken)) await this.used(p.purchaseToken); else out.push({ sku: p.productID, done: () => this.used(p.purchaseToken) }); } return out; } catch { return []; }
  }
  /** Таблица «respect» создаётся в кабинете. Без неё или без входа в аккаунт вызов просто не сработает. */
  score(n: number) { void (async () => { const L = this.sdk?.leaderboards ?? (await this.sdk?.getLeaderboards?.()); await (L?.setScore ?? L?.setLeaderboardScore)?.call(L, 'respect', Math.floor(n)); })().catch(() => undefined); }
  vibrate(ms: number) { try { navigator.vibrate?.(ms); } catch { /* не поддерживается */ } }
  userName() { try { return this.player?.getName?.() || null; } catch { return null; } }
  share(text: string, url: string) { return shareWeb(text, url); }
  copy(t: string) { return copyText(t); }
}

/** Мост к приложению Android: методы объявлены в MainActivity. */
class Android implements Platform {
  id = 'android' as const; realAds = false; realPay = false; store: '' | 'gplay' = '';
  private b = (window as any).PriboyAndroid as Record<string, (...a: any[]) => any> | undefined; private wait = new Map<string, (v: any) => void>(); private n = 0;
  async init() { (window as any).__priboyNative = (id: string, ok: boolean, data?: string) => { const f = this.wait.get(id); this.wait.delete(id); f?.({ ok, data }); }; this.realAds = !!this.b?.hasAds?.(); this.realPay = !!this.b?.hasBilling?.(); this.store = this.b?.store?.() === 'gplay' ? 'gplay' : ''; }
  private call(m: string, ...a: unknown[]): Promise<{ ok: boolean; data?: string }> { return new Promise((res) => { if (!this.b?.[m]) return res({ ok: false }); const id = 'c' + ++this.n; this.wait.set(id, res); try { this.b[m](id, ...a); } catch { this.wait.delete(id); res({ ok: false }); } setTimeout(() => { if (this.wait.delete(id)) res({ ok: false }); }, m === 'purchase' ? 900000 : m === 'prices' || m === 'pending' ? 20000 : 180000); }); }
  ready() { try { this.b?.ready?.(); } catch { /* старая оболочка */ } } gameplay() { /* не требуется */ }
  async load() { return localStore.get(KEY); }
  async save(j: string) { localStore.set(KEY, j); }
  async rewarded() { return this.realAds ? (await this.call('showRewarded')).ok : demoAd(); }
  async interstitial() { if (this.realAds) await this.call('showInterstitial'); }
  private given = new Given(async (t) => { if (!(await this.call('consume', t)).ok) throw new Error('не погашена'); });
  async buy(sku: string, acct = 'local'): Promise<Buy> { if (!this.realPay) return demoPay(sku); const r = await this.call('purchase', sku, acct), token = r.data ?? ''; return r.ok && token ? { ok: true, token, done: () => this.given.used(token) } : { ok: false, err: r.data || 'Покупка не завершена' }; }
  async prices() { if (!this.realPay) return {}; try { return JSON.parse((await this.call('prices', [STARTER, ...PACKS].map((p) => p.sku).join(','))).data || '{}'); } catch { return {}; } }
  async pending() {
    if (!this.realPay) return [];
    try { const out: Paid[] = []; for (const p of JSON.parse((await this.call('pending')).data || '[]') as { sku: string; token: string; acct: string }[]) { if (this.given.has(p.token)) await this.given.used(p.token); else out.push({ ...p, done: () => this.given.used(p.token) }); } return out; } catch { return []; }
  }
  adPrivacy() { return this.b?.hasAdPrivacy?.() ? () => { try { this.b!.adPrivacy(); } catch { /* старая оболочка */ } } : null; }
  score() { /* таблица рекордов — на сервере */ }
  vibrate(ms: number) { try { this.b?.vibrate ? this.b.vibrate(ms) : navigator.vibrate?.(ms); } catch { /* не поддерживается */ } }
  userName() { return null; }
  async share(text: string, url: string): Promise<'share' | 'copy' | ''> { return this.b?.share && (await this.call('share', `${text}: ${url}`)).ok ? 'share' : (await copyText(url)) ? 'copy' : ''; }
  copy(t: string) { return copyText(t); }
}
/** Есть ли в этой сборке игра по сети. В Яндекс Играх и на демо-странице её нет. */
export const ONLINE = __TARGET__ === 'web' || __TARGET__ === 'android';
export const platform: Platform = __TARGET__ === 'yandex' ? new Yandex() : __TARGET__ === 'android' ? new Android() : new Web();
export type { Web };
