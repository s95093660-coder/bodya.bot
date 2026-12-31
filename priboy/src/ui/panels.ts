// Окна игры: телефон с приложениями, магазины, мастерская, гардероб. Каждое окно — функция, которая описывает содержимое.
import { BIZ, BIZ_MAX, bizRate, bizUpCost, CAR_PRICE, DAILY, FINISHES, FISH, FOOD, FUEL_PRICE, HOMES, JOB, levelOf, NEONS, PACKS, PAINTS, PART_MAX, partCost, PARTS, PEARL_RUB, PLATE_PEARL, RACES, rankName, rankOf, RENAME_COST, repairCost, RIMS, rimCost, SEASON, SEASON_FREE, SEASON_PREM, SEASON_PRICE, SHELLS, spoilerCost, SPOILERS, STARTER, TASKS, TINTS, VIP_DAYS, VIP_PRICE, WRAP_COLORS, WRAPS, type JobId, type Part, type Reward } from '../../shared/catalog';
import { bizIncome, darkRank, dayOf, isVip, offlineCap, PLATE_RE, racesLeft, seasonXpOf, slots, tasksFor, type OwnedCar } from '../../shared/economy';
import { CLOTH, CLOTHES, FACES, HAIR_COLORS, HAIRS, RARITY, SHAPES, SKIN_SET, SKIN_SETS, SLOTS, wearSkin, type Look, type Slot } from '../../shared/wardrobe';
import { STATIONS } from '../audio/radio';
import { CARS, SPEC, type CarSpec } from '../entities/carspec';
import { CarVisual, randomPlate, type CarStyle } from '../entities/carvisual';
import type { View } from '../game/studio';
import type { Mode } from '../entities/rig';
import { perf } from '../game/carbody';
import type { Quality } from '../game/gfx';
import { HOME } from '../net/net';
import { install, platform, ONLINE } from '../platform/platform';
import { bar, clock, count, dist, esc, ic, lap, num, pearls, price, rub } from './dom';
import { KIND_COLOR } from './icons';
import { BigMap } from './map';
import type { UI } from './ui';
import { friendsSheet, ownSheet, playerSheet, serversSheet, teamSheet, widgets } from './social';
import { chopSheet, thiefSheet } from './thief';
import { bookSheet, jobSheet, jobsSheet, workSheet } from './work';

export interface Sheet {
  id: string; title: string; flag?: string;
  /** side — сбоку от трёхмерной сцены, big — на весь экран, phone — экран телефона */
  side?: boolean; big?: boolean; phone?: boolean; bal?: boolean;
  /** окно нельзя закрыть, пока шаг не пройден (создание персонажа) */
  locked?: boolean;
  /** false — не перерисовывать при изменении состояния (в окне есть поля ввода) */
  live?: boolean;
  html(): string; foot?(): string;
  acts?: Record<string, (arg: string, el: HTMLElement) => void>;
  input?: Record<string, (v: string, el: HTMLInputElement) => void>;
  opened?(e: HTMLElement): void; drawn?(e: HTMLElement, first: boolean): void; closed?(): void; frame?(dt: number): void; back?(): void;
}
type Make = (ui: UI, arg: string) => Sheet | null;

export const tile = (icon: string, color: string, size = 21) => `<span class="tile" style="--t:${color}">${ic(icon, size)}</span>`;
export const row = (left: string, title: string, sub: string, right = '', off = false) => `<div class="row${off ? ' off' : ''}">${left}<div><b>${title}</b><small>${sub}</small></div>${right}</div>`;
export const btn = (act: string, label: string, cls = '', off = false) => `<button class="btn ${cls}" data-a="${act}"${off ? ' disabled' : ''}>${label}</button>`;
const lock = (lvl: number) => `<span class="lock">${ic('lock', 14)}${lvl} ур.</span>`;
const stat = (n: string, k: number, v: string, c = 'var(--aqua)') => `<div><span>${n}</span>${bar(k, c)}<em>${v}</em></div>`;
const toPhone = (ui: UI) => () => ui.open('phone');

export function rewardText(r: Reward): string {
  return [r.rub ? rub(r.rub) : '', r.pearl ? pearls(r.pearl) : '', r.cloth ? CLOTH[r.cloth].name : '', r.fuel ? 'полный бак' : ''].filter(Boolean).join(' + ');
}
const TYPICAL: Record<JobId, number> = { loader: 80, courier: 550, fisher: 0, taxi: 780, mech: 0, bus: 320, medic: 1300, fire: 800, trucker: 1500, police: 0 };
/** Средняя выплата за одно задание с учётом разряда. */
export function avgPay(id: JobId, rank: number, vip: boolean): number { const j = JOB[id]; if (id === 'fisher') return Math.round(260 * (1 + 0.05 * (rank - 1)) * (vip ? 1.25 : 1)); return Math.round(((j.base + (j.per100 * TYPICAL[id]) / 100) * (1 + j.bonus * 0.7) * (1 + 0.05 * (rank - 1)) * (vip ? 1.25 : 1)) / 10) * 10; }
const carStats = (id: string, p?: Record<Part, number>) => {
  const s = SPEC[id], e = p ?? { engine: 0, gear: 0, grip: 0, brake: 0 }, { top, t60 } = perf(s, 1 + e.engine * 0.07, 1 + e.gear * 0.05), g = s.grip * (1 + e.grip * 0.05), b = s.brake * (1 + e.brake * 0.09);
  return `<div class="st4">${stat('Скорость', top / 310, `${Math.round(top)} км/ч`)}${stat('До 60 км/ч', 1.4 / t60, `${t60.toFixed(1).replace('.', ',')} с`, 'var(--sun)')}${stat('Управление', (g - 0.7) / 0.9, `${Math.round(((g - 0.7) / 0.9) * 100)}`, 'var(--sky)')}${stat('Тормоза', b / 16, `${Math.round((b / 16) * 100)}`, 'var(--coral)')}</div>`;
};
/** Группы машин в автосалоне. */
const CLASSES: [string, string, string[]][] = [['all', 'Все', []], ['city', 'Городские', ['hatch', 'sedan', 'van']], ['fast', 'Быстрые', ['sport', 'muscle', 'hyper', 'cabrio']], ['off', 'Внедорожные', ['suv', 'pickup', 'buggy']], ['moto', 'Мото', ['moto']]];

const APPS: [string, string, string, string][] = [
  ['map', 'Карта', 'map', '#6cb8ff'], ['jobs', 'Работа', 'box', '#ffc44d'], ['garage', 'Гараж', 'car', '#ff5a3c'], ['tasks', 'Задания', 'calendar', '#25c2b7'],
  ['bizs', 'Бизнес', 'coffee', '#8bd450'], ['homes', 'Жильё', 'home', '#b49cff'], ['races', 'Гонки', 'flag', '#ff9a4d'], ['season', 'Сезон', 'trophy', '#ffd3dc'],
  ['store', 'Жемчуг', 'pearl', '#ffd3dc'], ['team', 'Команда', 'users', '#8bd450'], ['radio', 'Радио', 'radio', '#25c2b7'], ['photo', 'Камера', 'camera', '#f7fbf8'],
  ['sms', 'Сообщения', 'chat', '#6cb8ff'], ['promo', 'Промокод', 'gift', '#ff5a3c'], ['profile', 'Профиль', 'user', '#ffc44d'], ['settings', 'Настройки', 'gear', '#a9c4c8'],
];

/** Ракурс студии: чем больше машина, тем дальше камера. */
const viewOf = (s: CarSpec): View => ({ h: s.H * 0.44, d: 1, fov: 26, p: 0.16 });
/** Мастерская показывает то, что меняют: колесо, спойлер, стёкла, подсветку. */
const tuneView = (s: CarSpec, tab: string): View => (tab === 'rim' ? { h: s.R + 0.1, d: 0.44, fov: 26, p: 0.07, z: s.L / 2 - s.fo, a: 1.14 } : tab === 'spoiler' ? { h: s.H * 0.62, d: 0.74, fov: 26, p: 0.24, z: -s.L * 0.2, a: 2.45 } : tab === 'tint' ? { h: s.H * 0.68, d: 0.66, fov: 26, p: 0.1, a: 1.2 } : tab === 'neon' ? { h: s.H * 0.4, d: 0.96, fov: 26, p: 0.09, a: 0.9 } : viewOf(s));
/** Насколько два цвета непохожи. */
const near = (a: string, b: string) => { const f = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = f(a), y = f(b); return x.reduce((q, v, i) => q + (v - y[i]) ** 2, 0); };

/** В архиве для Яндекс Игр и в демо-файле своего сервера нет. */
export { ONLINE };
if (!ONLINE) APPS.splice(APPS.findIndex((a) => a[0] === 'team'), 1);

/** Кто показывает рекламу в этой сборке. */
const adsBy = () => (platform.store === 'gplay' ? 'Google AdMob' : __TARGET__ === 'android' ? 'Рекламная сеть Яндекса' : __TARGET__ === 'yandex' ? 'площадка Яндекс Игр' : '');
export const panels: Record<string, Make> = {
  // ── Телефон ──────────────────────────────────────────────────────────────
  phone: (ui) => {
    const g = ui.g;
    return {
      id: 'phone', title: g.save.name || 'Телефон', phone: true, flag: 'P',
      html() {
        const s = g.save, now = g.store.now(), L = levelOf(s.xp), inc = bizIncome(s, now), ready = s.tasks.list.filter((t) => !t.done && t.n >= (TASKS.find((x) => x.id === t.id)?.n ?? 1e9)).length, gift = s.daily.day !== dayOf(now) && s.story > 1;
        return `<div style="display:flex;align-items:center;gap:9px;margin-top:9px;font-size:12.5px;font-weight:600"><span>${L.lvl} уровень, ${rankName(L.lvl).toLowerCase()}</span>${bar(L.cur / L.need, 'var(--sun)')}<span style="color:var(--dim)">${num(L.cur)}/${num(L.need)}</span></div>
          ${widgets(ui)}${gift ? `<button class="call" data-a="open:tasks">${ic('gift')}<span>Подарок дня готов</span><em>Забрать</em></button>` : ''}${ready ? `<button class="call" data-a="open:tasks">${ic('check')}<span>Выполнено: ${count(ready, 'задание', 'задания', 'заданий')}</span><em>Награда</em></button>` : ''}${inc > 5000 ? `<button class="call" data-a="collect">${ic('coins')}<span>Касса бизнеса</span><em>${rub(inc)}</em></button>` : ''}
          <div class="apps">${(g.thief.known ? [...APPS.slice(0, 2), ['thief', 'Шмель', 'mask', '#b06cff'], ...APPS.slice(2)] : APPS).map(([id, n, i, c]) => `<button class="app" data-a="open:${id}">${tile(i, c, 25)}${n}${id === 'sms' && ui.log.length && !seenSms(ui) ? '<span class="dot">1</span>' : ''}</button>`).join('')}</div>`;
      },
      foot: () => btn('call', `${ic('car', 18)}Вызвать машину`, 'wide') + btn('mech', `${ic('wrench', 18)}Механик`, 'wide'),
      acts: {
        collect: () => { g.act({ t: 'collect' }); },
        call: () => { const e = g.callCar(); if (e) ui.toast(e, 'info', 'car'); else { ui.close(); ui.toast('Машина ждёт у дороги', 'good', 'car'); } },
        mech: () => { const e = g.mechanic(); if (e) ui.toast(e, 'info', 'wrench'); else ui.toast('Машина снова на ходу', 'good', 'wrench'); },
      },
    };
  },

  map: (ui) => {
    const g = ui.g, bm = new BigMap(ui.map), F: [string, string][] = [['job', 'Работа'], ['service', 'Сервис'], ['shop', 'Магазины'], ['gas', 'Заправки'], ['home', 'Жильё'], ['business', 'Бизнес'], ['fun', 'Отдых']]; if (g.thief.known) F.push(['crime', 'Тёмные дела']); let S: HTMLElement | null = null;
    const info = () => { const w = g.way, e = S?.querySelector('.winfo'); if (e) e.innerHTML = w ? `<button class="btn go s" data-a="close">${ic('arrow', 15)}${esc(w.label)}, ${dist(ui.map.routeLen || g.distTo(w.x, w.z))}</button><button class="btn s" data-a="clear" aria-label="Убрать метку">${ic('x', 17)}</button>` : ''; };
    return {
      id: 'map', title: 'Прибойск', big: true, flag: 'X', live: false, back: toPhone(ui),
      html: () => `<div class="mapui"><div class="seg">${F.map(([k, n]) => `<button class="chip on" data-a="f:${k}"><i style="width:9px;height:9px;border-radius:50%;background:${KIND_COLOR[k]}"></i>${n}</button>`).join('')}</div><div class="seg winfo" style="margin-left:auto"></div></div>`,
      acts: { f: (k, e) => { if (bm.filter.has(k)) bm.filter.delete(k); else bm.filter.add(k); e.classList.toggle('on', bm.filter.has(k)); bm.refresh(); }, clear: () => { g.way = null; ui.map.gps(9); info(); bm.refresh(); } },
      opened(e) { S = e; e.insertBefore(bm.el, e.querySelector('.mapui')); bm.onPick = (x, z, n) => { g.waypoint(x, z, n); ui.map.gps(9); info(); }; info(); },
      frame: () => bm.frame(),
    };
  },

  // ── Работа ───────────────────────────────────────────────────────────────
  ...(ONLINE ? { servers: serversSheet, friends: friendsSheet, team: teamSheet, player: playerSheet, own: ownSheet } : {}), jobs: jobsSheet, job: jobSheet, work: workSheet, book: bookSheet, thief: thiefSheet, chop: chopSheet,

  // ── Гараж ────────────────────────────────────────────────────────────────
  garage: (ui) => {
    const g = ui.g;
    return {
      id: 'garage', title: 'Гараж', flag: 'E', back: toPhone(ui),
      html() {
        const s = g.save; if (!s.cars.length) return `<p class="txt">Своей машины пока нет. По сюжету скоро достанется дедова «Волна-5», а в автосалоне можно выбрать любую.</p>${btn('go', 'Маршрут к автосалону', 'aq wide')}`;
        return s.cars.map((c, i) => `<div class="row">${ui.pics.slot(c.id, g.styleOf(c))}<div><b>${SPEC[c.id].name}</b><small>${esc(c.plate)} 17, ${num(c.km)} км<br>бак ${Math.round(c.fuel * 100)}%, кузов ${Math.round(c.hp)}%</small></div>${i === s.active ? '<span style="color:var(--aqua);font-weight:700;font-size:13px">Выбрана</span>' : btn('sel:' + i, 'Выбрать', 's')}</div>${s.cars.length > 1 ? `<div style="display:flex;justify-content:flex-end;margin:-4px 0 8px">${btn('sell:' + i, `Продать за ${rub(sellPrice(c))}`, 's')}</div>` : ''}`).join('') + `<p class="note">Места: ${s.cars.length} из ${slots(s)}. Больше мест даёт жильё.</p>`;
      },
      foot: () => btn('call', 'Вызвать', 'go wide', !g.save.cars.length) + btn('mech', 'Механик', 'wide', !g.save.cars.length),
      acts: {
        go: () => ui.goTo('dealer'),
        sel: (i) => { if (g.jobs.active || g.races.active) { ui.toast('Сначала закончи смену', 'info', 'car'); return; } g.syncCar(); if (g.act({ t: 'active', i: +i }).ok && g.own) { const o = g.own; if (g.player.car === o) g.forceOut(); g.dropVehicle(o); } },
        sell: (i) => void (async () => { const c = g.save.cars[+i]; if (await ui.ask(`Продать ${SPEC[c.id].name}?`, `Получишь ${rub(sellPrice(c))}. Вернуть машину будет нельзя.`, 'Продать')) { if (g.own?.owned === +i) { if (g.player.car === g.own) g.forceOut(); g.dropVehicle(g.own); } if (g.act({ t: 'sellCar', i: +i }).ok && g.own && g.own.owned > +i) g.own.owned--; } })(),
        call: () => { const e = g.callCar(); if (e) ui.toast(e, 'info', 'car'); else { ui.close(); ui.toast('Машина ждёт у дороги', 'good', 'car'); } },
        mech: () => { const e = g.mechanic(); if (e) ui.toast(e, 'info', 'wrench'); else ui.toast('Машина снова на ходу', 'good', 'wrench'); },
      },
    };
  },

  dealer: (ui) => {
    const g = ui.g, ST = g.studio, ALL = CARS.filter((c) => c.price > 0).sort((a, b) => a.price - b.price), FREE = PAINTS.filter((p) => !p.pearl), lvl = () => levelOf(g.save.xp).lvl;
    let cls = 'all', id = [...ALL].reverse().find((c) => CAR_PRICE[c.id].lvl <= lvl() && CAR_PRICE[c.id].price <= g.save.rub)?.id ?? ALL[0].id, plate = randomPlate(), V: CarVisual | null = null; const cols = new Map<string, string>();
    const list = () => { const f = CLASSES.find((k) => k[0] === cls)![2]; return f.length ? ALL.filter((c) => f.includes(c.cls)) : ALL; }, col = (k: string) => { if (!cols.has(k)) cols.set(k, FREE.reduce((a, p) => (near(p.c, SPEC[k].color) < near(a.c, SPEC[k].color) ? p : a)).c); return cols.get(k)!; };
    const style = (k: string): CarStyle => ({ paint: col(k), plate, finish: 1, look: { rim: CAR_PRICE[k].rim, spoiler: CAR_PRICE[k].sp ?? 0 } }), put = () => { const old = V, s = SPEC[id]; V = new CarVisual(s, style(id)); ST.auto(V, viewOf(s), col(id)); old?.dispose(); };
    return {
      id: 'dealer', title: 'Автосалон', side: true, flag: 'E',
      html() {
        const c = SPEC[id], P = CAR_PRICE[id], full = g.save.cars.length >= slots(g.save);
        return `<div class="tabs">${CLASSES.map(([k, n]) => `<button class="chip${k === cls ? ' on' : ''}" data-a="cls:${k}">${n}</button>`).join('')}</div>
          <div class="cars">${list().map((q) => `<button class="card cr${q.id === id ? ' on' : ''}${CAR_PRICE[q.id].lvl > lvl() ? ' lo' : ''}" data-a="car:${q.id}">${ui.pics.slot(q.id, { paint: col(q.id), finish: 1, look: { rim: CAR_PRICE[q.id].rim, spoiler: CAR_PRICE[q.id].sp ?? 0 } }, '#123440')}<b>${q.name}</b><small>${CAR_PRICE[q.id].lvl > lvl() ? `${ic('lock', 12)} ${CAR_PRICE[q.id].lvl} уровень` : rub(CAR_PRICE[q.id].price)}</small></button>`).join('')}</div>
          <p class="txt">${c.about}</p>${carStats(id)}<div class="sec">Цвет</div><div class="sw">${FREE.map((p) => `<button class="swt${p.c === col(id) ? ' on' : ''}" style="--c:${p.c}" data-a="col:${p.c}" aria-label="${p.name}"></button>`).join('')}</div>
          <div style="display:flex;align-items:center;gap:10px;margin-top:12px"><span style="flex:1;font-weight:600;font-size:13px">Номер ${esc(plate)} 17</span>${btn('plate', `${ic('refresh', 15)}Другой`, 's')}</div>${full ? `<p class="note">В гараже нет места (${g.save.cars.length} из ${slots(g.save)}). Купи жильё или продай машину.</p>` : ''}${lvl() < P.lvl ? `<p class="note">Продаётся с ${P.lvl} уровня. Прокатиться можно уже сейчас.</p>` : ''}`;
      },
      foot: () => { const P = CAR_PRICE[id]; return btn('test', 'Тест-драйв', 'nw', false) + btn('buy', lvl() < P.lvl ? `${ic('lock', 16)}${P.lvl} уровень` : `Купить за ${rub(P.price)}`, 'go wide', lvl() < P.lvl); },
      acts: {
        cls: (k) => { cls = k; if (!list().some((c) => c.id === id)) { id = list()[0].id; put(); } ui.refresh(); }, car: (k) => { if (k === id) return; id = k; put(); g.audio.sfx('door', 0.5); ui.refresh(); }, col: (c) => { cols.set(id, c); V?.apply(style(id)); ST.glow(c); ui.refresh(); }, plate: () => { plate = randomPlate(); V?.apply(style(id)); ui.refresh(); },
        test: () => { ui.close(); void g.places.testDrive(id, col(id)); },
        buy: () => void (async () => { const c = SPEC[id]; if (!(await ui.ask(`Купить ${c.name}?`, `Цена ${rub(CAR_PRICE[c.id].price)}. Номер ${plate} 17.`, 'Купить'))) return; g.syncCar(); if (!g.act({ t: 'buyCar', id: c.id, paint: col(id), plate }).ok) return; ui.close(); const p = g.curb(g.px, g.pz, 5); if (p) { g.spawnOwn(p.x, p.z, p.yaw); g.way = { x: p.x, z: p.z, label: 'Новая машина', icon: 'car', r: 5 }; } g.fx.confetti(g.px, g.py, g.pz, 40); g.audio.sfx('win'); ui.banner(c.name, 'Ждёт тебя у дороги', 'car'); })(),
      },
      opened: (e) => { put(); requestAnimationFrame(() => e.querySelector('.cr.on')?.scrollIntoView({ inline: 'center', block: 'nearest' })); }, frame: (dt) => ST.update(dt), closed: () => { ST.close(); V?.dispose(); V = null; },
    };
  },

  // ── Мастерская ───────────────────────────────────────────────────────────
  tuning: (ui) => {
    const g = ui.g, v = g.player.car; if (!v || v !== g.own) { ui.toast('Чужую машину не тюнингуем — приезжай на своей', 'info', 'wrench'); return null; }
    type T = 'paint' | 'finish' | 'wrap' | 'rim' | 'spoiler' | 'tint' | 'neon'; interface Pick { t: T; v: string | number; cost: number; pearl?: number }
    g.syncCar(); let tab = 'parts', pick: Pick | null = null, wc = g.save.cars[v.owned].wrapC || WRAP_COLORS[1]; const i = v.owned, c = () => g.save.cars[i], P = CAR_PRICE[v.spec.id].price, moto = v.spec.cls === 'moto', ST = g.studio, V = new CarVisual(v.spec, g.styleOf(c()) as CarStyle);
    const TABS: [string, string][] = [['parts', 'Детали'], ['paint', 'Краска'], ['finish', 'Отделка'], ['wrap', 'Плёнка'], ['rim', 'Диски'], ['spoiler', 'Спойлер'], ['tint', 'Стёкла'], ['neon', 'Подсветка']], noMoto = ['spoiler', 'rim', 'tint'];
    const show = () => { const o = { ...c() }; if (pick) { if (pick.t === 'paint') o.paint = pick.v as string; else if (pick.t === 'neon') o.neon = pick.v as string; else if (pick.t === 'finish') o.fin = pick.v as number; else if (pick.t === 'wrap') { o.wrap = pick.v as number; o.wrapC = pick.v ? wc : ''; } else o[pick.t] = pick.v as number; } V.apply({ ...g.styleOf(o), neon: o.neon } as CarStyle); ST.under(o.neon); ST.glow(tab === 'neon' && o.neon ? o.neon : '#25c2b7'); };
    const cur = (t: T): string | number => (t === 'finish' ? c().fin : c()[t]), on = (t: T, x: string | number) => (pick?.t === t ? pick.v : cur(t)) === x, set = (t: T, x: string | number, p: { price: number; pearl?: number }) => { pick = x === cur(t) && !(t === 'wrap' && x && wc !== c().wrapC) ? null : { t, v: x, cost: p.price, pearl: p.pearl }; show(); ui.refresh(); };
    const card = (t: T, x: string | number, name: string, p: { price: number; pearl?: number }, dot = '') => `<button class="card${on(t, x) ? ' on' : ''}" data-a="pick:${t}|${x}"><span style="display:flex;gap:8px;align-items:center">${dot ? `<i style="width:24px;height:24px;flex:none;border-radius:50%;background:${dot};box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3)"></i>` : ''}${name}</span>${cur(t) === x ? '<small>Стоит сейчас</small>' : p.price || p.pearl ? price(p.price, p.pearl) : '<small>Бесплатно</small>'}</button>`;
    const buy = () => { if (!pick) return; const p = pick, r = p.t === 'paint' || p.t === 'neon' ? g.act({ t: p.t, i, c: String(p.v) }) : p.t === 'wrap' ? g.act({ t: 'wrap', i, n: Number(p.v), c: wc }) : g.act({ t: p.t, i, n: Number(p.v) }); if (r.ok) { pick = null; g.audio.sfx(p.t === 'paint' || p.t === 'finish' || p.t === 'wrap' ? 'spray' : 'wrench'); g.refreshOwn(); show(); ui.refresh(); } };
    const costOf = (t: T, x: string | number): { price: number; pearl?: number } => (t === 'paint' ? PAINTS.find((p) => p.c === x)! : t === 'neon' ? NEONS.find((p) => p.c === x)! : t === 'finish' ? FINISHES[+x] : t === 'wrap' ? WRAPS[+x] : t === 'tint' ? TINTS[+x] : { price: t === 'rim' ? rimCost(P) : spoilerCost(P, +x) });
    return {
      id: 'tuning', title: 'СТО «Винт»', side: true, flag: 'W',
      html() {
        const o = c(), rc = repairCost(P, o.hp); let h = `<div class="tabs">${TABS.filter(([k]) => !moto || !noMoto.includes(k)).map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-a="tab:${k}">${n}</button>`).join('')}</div>`;
        if (tab === 'parts') { h += `${o.hp < 99.5 ? row(tile('heart', 'var(--coral)'), 'Кузов', `Целость ${Math.round(o.hp)}%`, btn('fix', `Починить за ${rub(rc)}`, 'go s')) : ''}${PARTS.map((p) => { const l = o.parts[p.id]; return row(tile(p.icon, 'var(--sky)'), p.name, `${p.about}<br>Ступень ${l} из ${PART_MAX}`, l >= PART_MAX ? '<span class="lock">Максимум</span>' : btn('part:' + p.id, rub(partCost(P, l + 1)), 'aq s')); }).join('')}${carStats(o.id, o.parts)}`; return h; }
        const L = tab === 'paint' ? PAINTS.map((p) => card('paint', p.c, p.name, p, p.c)) : tab === 'neon' ? NEONS.map((p) => card('neon', p.c, p.name, p, p.c || 'none')) : tab === 'finish' ? FINISHES.map((p, k) => card('finish', k, p.name, p)) : tab === 'wrap' ? WRAPS.map((p, k) => card('wrap', k, p.name, p)) : tab === 'tint' ? TINTS.map((p, k) => card('tint', k, p.name, p)) : tab === 'rim' ? RIMS.map((n, k) => card('rim', k, n, costOf('rim', k))) : SPOILERS.map((n, k) => card('spoiler', k, n, costOf('spoiler', k)));
        if (tab === 'wrap') h += `<div class="sec">Цвет плёнки</div><div class="sw">${WRAP_COLORS.map((x) => `<button class="swt${x === wc ? ' on' : ''}" style="--c:${x}" data-a="wc:${x}" aria-label="Цвет плёнки"></button>`).join('')}</div>`;
        return `${h}<div class="grid2">${L.join('')}</div>`;
      },
      foot: () => (pick ? btn('undo', 'Отменить') + btn('apply', pick.pearl ? `Поставить за ${pearls(pick.pearl)}` : pick.cost ? `Поставить за ${rub(pick.cost)}` : 'Снять', 'go wide') : `<span class="note" style="margin:0">Крути машину пальцем, выбирай и смотри сразу.</span>`),
      acts: {
        tab: (t) => { tab = t; pick = null; show(); ST.view(tuneView(v.spec, t)); ST.night(t === 'neon'); ui.refresh(); }, undo: () => { pick = null; show(); ui.refresh(); }, apply: buy, wc: (x) => { wc = x; const k = pick?.t === 'wrap' ? +pick.v : c().wrap || 1; set('wrap', k, WRAPS[k]); },
        fix: () => { if (g.act({ t: 'repair', i }).ok) { g.refreshOwn(); g.audio.sfx('wrench'); } }, part: (p) => { if (g.act({ t: 'part', i, p: p as Part }).ok) { g.refreshOwn(); g.audio.sfx('wrench'); } },
        pick: (a) => { const [t, x] = a.split('|') as [T, string], k = t === 'paint' || t === 'neon' ? x : +x; set(t, k, costOf(t, k)); },
      },
      opened: () => { ST.auto(V, viewOf(v.spec)); show(); }, frame: (dt) => ST.update(dt), closed: () => { ST.close(); V.dispose(); g.refreshOwn(); },
    };
  },

  // ── Одежда ───────────────────────────────────────────────────────────────
  clothes: (ui) => wardrobe(ui, true),
  closet: (ui) => wardrobe(ui, false),

  // ── Деньги ───────────────────────────────────────────────────────────────
  bank: (ui) => {
    const g = ui.g; let n = Math.min(10, g.save.pearl) || 10;
    return {
      id: 'bank', title: 'Банк «Гавань»', flag: 'S', live: true,
      html() { const s = g.save, inc = bizIncome(s, g.store.now()); return `${row(tile('wallet', 'var(--aqua)'), rub(s.rub), 'На счету')}${row(tile('coins', 'var(--sun)'), rub(inc), 'Касса твоих бизнесов', btn('collect', 'Забрать', 'aq s', inc < 1))}<div class="sec">Обмен жемчуга</div><p class="note">Одна жемчужина — ${rub(PEARL_RUB)}. Обратно рубли на жемчуг не меняются.</p><div class="seg">${[10, 50, 100, 500].map((k) => `<button class="chip${k === n ? ' on' : ''}" data-a="n:${k}">${ic('pearl', 14)}${k}</button>`).join('')}</div><div style="margin-top:10px">${btn('ex', `Обменять ${pearls(n)} на ${rub(n * PEARL_RUB)}`, 'go wide', s.pearl < n)}</div>${s.fines ? `<p class="note">Штрафов оплачено за всё время: ${rub(s.fines)}.</p>` : ''}`; },
      acts: { collect: () => { g.act({ t: 'collect' }); }, n: (k) => { n = +k; ui.refresh(); }, ex: () => { g.act({ t: 'exchange', n }); } },
    };
  },
  mfc: (ui) => {
    const g = ui.g; let nm = g.save.name, pl = g.save.cars[g.save.active]?.plate ?? '';
    return {
      id: 'mfc', title: 'МФЦ', flag: 'S', live: false,
      html: () => `<div class="sec">Сменить имя</div><p class="note">От 2 до 18 символов: буквы, цифры, пробел, дефис.</p><input type="text" maxlength="18" data-i="nm" value="${esc(nm)}" autocomplete="off"><div style="margin-top:9px">${btn('name', `Сменить за ${rub(RENAME_COST)}`, 'aq wide')}</div><div class="sec">Красивый номер</div>${g.save.cars.length ? `<p class="note">Для машины ${SPEC[g.save.cars[g.save.active].id].name}. Формат: буква, три цифры, две буквы. Буквы: А В Е К М Н О Р С Т У Х.</p><input type="text" maxlength="6" data-i="pl" value="${esc(pl)}" autocomplete="off" autocapitalize="characters"><div style="margin-top:9px">${btn('plate', `Оформить за ${pearls(PLATE_PEARL)}`, 'aq wide')}</div>` : '<p class="note">Номер оформляют на машину, а её пока нет.</p>'}<div class="sec">Внешность</div><p class="note">Причёска, борода и цвет волос.</p>${btn('open:barber', 'Сменить причёску', 'wide')}`,
      input: { nm: (v) => { nm = v; }, pl: (v) => { pl = v.toUpperCase().replace(/\s/g, ''); } },
      acts: { name: () => { if (g.act({ t: 'rename', name: nm }).ok) { ui.toast('Имя изменено', 'good', 'user'); ui.open('mfc'); } }, plate: () => { if (!PLATE_RE.test(pl)) { ui.toast('Так нельзя. Пример: М017ОР', 'bad', 'alert'); return; } if (g.act({ t: 'plate', i: g.save.active, plate: pl }).ok) { g.refreshOwn(); ui.toast('Номер оформлен', 'good', 'car'); ui.open('mfc'); } } },
    };
  },
  barber: (ui) => { const g = ui.g, ST = g.studio; let l: Look = { ...g.save.look }; ST.person(l, { h: l.sex ? 1.53 : 1.62, d: 1.75 }, '#ffc44d'); return { id: 'barber', title: 'Причёска', side: true, flag: 'H', html: () => hairHtml(ui, l) + traitHtml(ui, l), foot: () => btn('ok', 'Готово', 'go wide'), acts: { ...faceActs(() => l, (x) => { l = x; ST.look(l, false); ui.refresh(); }), ok: () => { if (g.act({ t: 'look', look: l }, false).ok) ui.close(); } }, frame: (dt) => ST.update(dt), closed: () => { ST.close(); g.setLook(g.save.look); } }; },

  fuel: (ui) => {
    const g = ui.g, v = g.player.car; if (!v) return null; const T = v.spec.tank, own = v === g.own; if (own) g.syncCar(); const need = () => T * (1 - v.fuel), done = () => { g.audio.sfx('fuel'); v.refreshPower(); ui.close(); };
    const pay = (l: number) => { if (own) { if (g.act({ t: 'fuel', i: v.owned, l }).ok) { g.refreshOwn(); done(); } } else if (g.act({ t: 'spend', sum: Math.ceil(Math.min(l, need()) * FUEL_PRICE), why: 'fuel' }).ok) { v.fuel = Math.min(1, v.fuel + l / T); done(); } };
    return { id: 'fuel', title: 'АЗС «Штиль»', flag: 'D', html: () => `${row(tile('fuel', '#ff9a4d'), v.spec.name, `В баке ${Math.round(v.fuel * T)} из ${T} л. Литр — ${rub(FUEL_PRICE)}`)}${bar(v.fuel, '#ff9a4d')}`, foot: () => { const n = need(); return btn('l:10', `10 л за ${rub(FUEL_PRICE * 10)}`, 'wide', n < 10) + btn('l:' + n, n < 0.5 ? 'Бак полон' : `Полный бак за ${rub(Math.ceil(n * FUEL_PRICE))}`, 'go wide', n < 0.5); }, acts: { l: (x) => pay(+x) } };
  },
  food: (ui, title) => {
    const g = ui.g; return { id: 'food', title: title || 'Кафе', flag: 'O', html: () => FOOD.map((f) => row(tile(f.icon, 'var(--coral)'), f.name, `Здоровье +${f.hp}`, btn('eat:' + f.id, rub(f.price), 'go s', g.save.rub < f.price))).join('') + (g.save.rub < 120 ? `<p class="note">Нет денег? Перенеси пару ящиков в порту или посмотри ролик в кинотеатре.</p>` : ''), acts: { eat: (id) => { const f = FOOD.find((x) => x.id === id)!; if (!g.act({ t: 'food', id }).ok) return; g.player.hp = Math.min(100, g.player.hp + f.hp); ui.close(); ui.pop(`Здоровье +${f.hp}`, 'heart'); } } };
  },
  fish: (ui) => {
    const g = ui.g; return { id: 'fish', title: 'Рыбный склад', flag: 'J', html() { const L = g.save.fish; if (!L.length) return `<p class="txt">Садок пуст. Рыбу ловят с пирса и с причала: сядь на работу «Рыбак».</p>${btn('go', 'Маршрут к пирсу', 'aq wide')}<div class="sec">Рекорды</div>${records(g.save.bestFish)}`; const by = new Map<string, { n: number; w: number }>(); for (const f of L) { const o = by.get(f.id) ?? { n: 0, w: 0 }; o.n++; o.w += f.w; by.set(f.id, o); } return [...by].map(([id, o]) => { const F = FISH.find((f) => f.id === id)!; return row(tile('fish', 'var(--aqua)'), F.name, `${o.n} шт., ${o.w.toFixed(2).replace('.', ',')} кг по ${rub(F.price)}`, `<b>${rub(o.w * F.price)}</b>`); }).join('') + `<div class="sec">Рекорды</div>${records(g.save.bestFish)}`; }, foot: () => { const sum = g.save.fish.reduce((a, f) => a + (FISH.find((x) => x.id === f.id)?.price ?? 0) * f.w, 0) * (1 + 0.05 * (rankOf(g.save.jobs.fisher?.xp ?? 0) - 1)) * (isVip(g.save, g.store.now()) ? 1.25 : 1); return btn('sell', sum ? `Сдать всё за ${rub(sum)}` : 'Сдавать нечего', 'go wide', !sum); }, acts: { sell: () => { g.act({ t: 'sellFish' }); }, go: () => ui.goTo('pier') } };
  },
  cinema: (ui) => {
    const g = ui.g; return { id: 'cinema', title: 'Кинотеатр «Парус»', flag: 'L', html() { const s = g.save, n = dayOf(s.adT) === dayOf(g.store.now()) ? s.adN : 0; if (!ui.canAds) return '<p class="txt">Афиша пустая: рекламодатели разъехались на зиму. Зато на Набережной всегда есть кого подвезти.</p>'; return `<p class="txt">Перед сеансом крутят рекламу, а зрителям за неё платят. Один ролик — один гонорар.</p>${row(tile('ad', 'var(--sun)'), rub(1800 + levelOf(s.xp).lvl * 450), `Сегодня посмотрено ${n} из 12`)}`; }, foot: () => !ui.canAds ? '' : btn('see', 'Смотреть ролик', 'sun wide', (dayOf(g.save.adT) === dayOf(g.store.now()) ? g.save.adN : 0) >= 12), acts: { see: () => void ui.watch('cash').then(() => ui.refresh()) } };
  },

  // ── Бизнес и жильё ───────────────────────────────────────────────────────
  bizs: (ui, id) => {
    const g = ui.g, one = id && id !== 'phone' ? BIZ.filter((b) => b.id === id) : null; const here = (p: string) => g.distTo(g.city.poi[p].x, g.city.poi[p].z) < 12;
    return {
      id: 'bizs', title: one ? one[0].name : 'Бизнес', flag: 'G', back: one ? undefined : toPhone(ui),
      html() {
        const s = g.save, now = g.store.now(), l = levelOf(s.xp).lvl, inc = bizIncome(s, now);
        return `${Object.keys(s.biz).length ? row(tile('coins', 'var(--sun)'), rub(inc), `Копится до ${offlineCap(s, now) / 3600000} часов, даже когда игра закрыта`, btn('collect', 'Забрать', 'aq s', inc < 1)) : one ? '' : '<p class="txt">Бизнес зарабатывает сам, даже когда игра закрыта. Начать проще всего с кофейни.</p>'}${(one ?? BIZ).map((b) => { const o = s.biz[b.id], h = here(b.poi); return row(tile(b.icon, o ? 'var(--green)' : 'var(--dim)'), b.name, o ? `Уровень ${o.lvl} из ${BIZ_MAX}: ${rub(bizRate(b, o.lvl))} в час` : `${b.about}<br>${rub(b.hour)} в час`, o ? (o.lvl >= BIZ_MAX ? '<span class="lock">Максимум</span>' : btn('up:' + b.id, `Улучшить<br>${rub(bizUpCost(b, o.lvl))}`, 's')) : l < b.lvl ? lock(b.lvl) : h ? btn('buy:' + b.id, rub(b.price), 'go s') : btn('go:' + b.poi, rub(b.price), 's'), l < b.lvl && !o); }).join('')}${one ? '' : '<p class="note">Купить дело можно на месте: нажми на цену, проложим маршрут.</p>'}`;
      },
      acts: { collect: () => { g.act({ t: 'collect' }); }, up: (b) => { g.act({ t: 'bizUp', id: b }); }, go: (p) => ui.goTo(p), buy: (b) => void (async () => { const B = BIZ.find((x) => x.id === b)!; if (await ui.ask(`Купить: ${B.name}?`, `${rub(B.price)}. Доход ${rub(B.hour)} в час.`, 'Купить')) if (g.act({ t: 'biz', id: b }).ok) { ui.close(); g.fx.confetti(g.px, g.py, g.pz, 40); g.audio.sfx('win'); ui.banner(B.name, 'Теперь твоё дело', B.icon); } })() },
    };
  },
  homes: (ui, id) => {
    const g = ui.g, one = id && id !== 'phone' ? HOMES.filter((h) => h.id === id) : null;
    return {
      id: 'homes', title: one ? one[0].name : 'Жильё', flag: 'T', back: one ? undefined : toPhone(ui),
      html: () => (one ?? HOMES).map((h) => { const p = g.city.poi[h.poi], own = g.save.homes.includes(h.id), near = g.distTo(p.x, p.z) < 12; return row(tile('home', own ? 'var(--violet)' : 'var(--dim)'), h.name, `${h.about}`, own ? (near ? btn('sleep', 'Поспать', 'aq s') : btn('go:' + h.poi, 'Домой', 's')) : near ? btn('buy:' + h.id, rub(h.price), 'go s', g.save.rub < h.price) : btn('go:' + h.poi, rub(h.price), 's')); }).join('') + (one && g.save.homes.includes(one[0].id) ? `<div class="sec">Гардероб</div><p class="note">Переоденься в то, что уже куплено.</p>${btn('open:closet', 'Открыть шкаф', 'wide')}` : one ? '' : `<p class="note">Дом даёт места для машин и точку, где начинается игра. Сейчас мест: ${slots(g.save)}.</p>`),
      acts: { go: (p) => ui.goTo(p), sleep: () => { ui.close(); void g.places.sleepAt(0); }, buy: (h) => void (async () => { const H = HOMES.find((x) => x.id === h)!; if (await ui.ask(`Купить: ${H.name}?`, rub(H.price), 'Купить')) if (g.act({ t: 'home', id: h }).ok) { ui.close(); g.fx.confetti(g.px, g.py, g.pz, 40); g.audio.sfx('win'); ui.banner(H.name, 'Добро пожаловать домой', 'home'); } })() },
    };
  },

  // ── Гонки ────────────────────────────────────────────────────────────────
  races: (ui) => {
    const g = ui.g, p = g.city.poi.raceStart, near = () => g.distTo(p.x, p.z) < 16;
    return { id: 'races', title: 'Гонки', flag: 'F', back: toPhone(ui), html: () => `${near() ? '' : `<p class="txt">Записывает Лера Штиль у старта на Объездной.</p>${btn('go', `Маршрут, ${dist(g.distTo(p.x, p.z))}`, 'aq wide')}`}${RACES.map((r) => { const b = g.save.races[r.id], l = levelOf(g.save.xp).lvl; return row(tile(r.kind === 'drift' ? 'wheel' : 'flag', '#ff9a4d'), r.name, `${r.about}<br>Приз ${rub(r.prize[0])}, взнос ${rub(r.fee)}<br>${racesLeft(g.save, r.id, g.store.now()) ? `Полный приз сегодня ещё ${count(racesLeft(g.save, r.id, g.store.now()), 'раз', 'раза', 'раз')}` : 'Полные призы на сегодня кончились, дальше платят пятую часть'}${b?.best ? `<br>Рекорд ${r.kind === 'drift' ? num(b.best) : lap(b.best)}, побед: ${b.wins}` : ''}`, l < r.lvl ? lock(r.lvl) : near() ? btn('run:' + r.id, 'На старт', 'go s') : '', l < r.lvl); }).join('')}`, acts: { go: () => ui.goTo('raceStart'), run: (id) => { ui.close(); void g.races.start(id); } } };
  },

  // ── Задания, сезон, магазин ──────────────────────────────────────────────
  tasks: (ui) => {
    const g = ui.g;
    return {
      id: 'tasks', title: 'Задания дня', flag: 'C', back: toPhone(ui),
      html() {
        const s = g.save, now = g.store.now(), d = dayOf(now), got = s.daily.day === d, st = got ? s.daily.streak : s.daily.day === d - 1 ? (s.daily.streak % 7) + 1 : 1, list = s.tasks.day === d ? s.tasks.list : tasksFor(d, levelOf(s.xp).lvl, darkRank(s)).map((id) => ({ id, n: 0, done: false }));
        const left = 86400 - ((now / 1000 + 10800) % 86400);
        return `<div class="sec">Подарок за вход <small>день ${st} из 7</small></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:7px 0 10px">${DAILY.map((r, i) => `<div style="padding:6px 2px;border-radius:8px;text-align:center;font-size:10.5px;font-weight:700;line-height:1.2;background:${i + 1 < st || (got && i + 1 === st) ? 'var(--ink3)' : i + 1 === st ? 'var(--sun)' : 'var(--ink2)'};color:${i + 1 === st && !got ? 'var(--ink)' : 'inherit'}">${r.pearl ? `${r.pearl} жем.` : `${num((r.rub ?? 0) / 1000)} тыс.`}</div>`).join('')}</div>${btn('daily', got ? 'Приходи завтра' : `Забрать ${rewardText(DAILY[st - 1])}`, got ? 'wide' : 'go wide', got)}
          <div class="sec">Сегодня <small>обновятся через ${Math.floor(left / 3600)} ч ${Math.floor((left % 3600) / 60)} мин</small></div>${list.map((t) => { const D = TASKS.find((x) => x.id === t.id)!; return row(tile(t.done ? 'check' : 'target', t.done ? 'var(--green)' : 'var(--aqua)'), D.text, `${rub(D.rub)}, ${pearls(D.pearl)}, сезон +${D.sxp}`, t.done ? '<span class="lock" style="color:var(--green)">Готово</span>' : t.n >= D.n ? btn('take:' + t.id, 'Забрать', 'go s') : `<b>${num(Math.floor(t.n))}/${num(D.n)}</b>`); }).join('')}
          <div class="sec">Ракушки <small>${s.shells.length} из ${SHELLS}</small></div>${bar(s.shells.length / SHELLS, 'var(--coral)')}<p class="note">Спрятаны по всему городу: на пляже, крышах гаражей, пирсе и в горах. За все — ${rub(150000)} и ${pearls(100)}.</p>`;
      },
      acts: { daily: () => { g.act({ t: 'daily' }); }, take: (id) => { g.act({ t: 'task', id }); } },
    };
  },
  season: (ui) => {
    const g = ui.g; const cell = (r: Reward, l: number, prem: boolean) => { const s = g.save.season, got = (prem ? s.prem : s.free).includes(l), open = seasonXpOf(g.save).lvl >= l, can = open && !got && (!prem || s.premium), c = r.cloth ? CLOTH[r.cloth] : null; return `<button class="rw${prem ? ' pm' : ''}${got ? ' got' : ''}${can ? ' can' : ''}" data-a="get:${l}|${prem ? 1 : 0}"${can ? '' : ' disabled'} title="${esc(rewardText(r))}">${got ? ic('check', 20) : c ? `<i class="swc" style="--c:${c.c1};--d:${c.c2}"></i>${c.name}` : r.pearl ? `${ic('pearl', 21)}${r.pearl}` : `${ic('wallet', 20)}${num((r.rub ?? 0) / 1000)} тыс.`}</button>`; };
    return {
      id: 'season', title: SEASON.name, flag: 'R', back: toPhone(ui),
      html() { const s = g.save.season, x = seasonXpOf(g.save); return `<div style="display:flex;align-items:center;gap:9px;margin-top:11px;font-weight:600;font-size:13px"><span>Уровень ${x.lvl}</span>${bar(x.lvl >= SEASON.levels ? 1 : x.cur / SEASON.xpPer, 'var(--sun)')}<span style="color:var(--dim)">${x.lvl >= SEASON.levels ? 'пройден' : `${num(x.cur)}/${SEASON.xpPer}`}</span></div><div class="track">${SEASON_FREE.map((r, i) => `<div class="lv${x.lvl > i ? ' done' : ''}"><em>${i + 1}</em>${cell(r, i + 1, false)}${cell(SEASON_PREM[i], i + 1, true)}</div>`).join('')}</div><p class="note">Верхний ряд бесплатный. Нижний открывает пропуск: одежда сезона, ${num(SEASON_PREM.reduce((a, r) => a + (r.pearl ?? 0), 0))} жемчужин и ${rub(SEASON_PREM.reduce((a, r) => a + (r.rub ?? 0), 0))}. Опыт сезона дают любая работа и задания дня.</p>${s.premium ? '' : btn('buy', `${ic('pearl', 17)}Открыть пропуск за ${num(SEASON_PRICE)}`, 'go wide')}`; },
      drawn(e, first) { if (first) { const t = e.querySelector('.track'); if (t) t.scrollLeft = Math.max(0, seasonXpOf(g.save).lvl - 1) * 88; } },
      acts: { get: (a) => { const [l, p] = a.split('|'); g.act({ t: 'season', lvl: +l, prem: p === '1' }); }, buy: () => { if (g.save.pearl < SEASON_PRICE) { ui.toast('Не хватает жемчуга', 'info', 'pearl'); ui.open('store'); return; } g.act({ t: 'seasonBuy' }); } },
    };
  },
  store: (ui) => {
    const g = ui.g; let P: Record<string, string> = {}; void platform.prices().then((p) => { P = p; ui.refresh(); }); const cost = (sku: string, r: number) => P[sku] ?? (platform.store ? 'Цена…' : rub(r));
    return {
      id: 'store', title: 'Жемчуг', flag: 'I', back: toPhone(ui),
      html() {
        const s = g.save, now = g.store.now(), vip = isVip(s, now), n = dayOf(s.adT) === dayOf(now) ? s.adN : 0;
        const sell = ui.canBuy; return `${sell ? (__DEMO__ && !platform.realPay && !g.net.online ? '<p class="note">Демо-режим: деньги не списываются.</p>' : '') : `<p class="txt">${ONLINE && !g.net.online ? 'Жемчуг за деньги продаётся в онлайне: там покупки хранит сервер и они не потеряются.' : 'Касса сейчас закрыта. Жемчуг можно заработать заданиями и в сезоне.'}</p>${ONLINE && !g.net.online ? btn('open:online', 'Перейти в онлайн', 'go wide') : ''}`}${s.sku.starter || !sell ? '' : `<button class="call" data-a="buy:${STARTER.sku}" style="background:#5a2a24">${ic('gift', 26)}<span><b>${STARTER.name}</b><br><small style="font-weight:500">${pearls(STARTER.pearls)}, ${rub(STARTER.cash)} и ${CLOTH[STARTER.cloth].name.toLowerCase()}. Один раз.</small></span><em>${cost(STARTER.sku, STARTER.rub)}</em></button>`}
          ${!sell ? '' : `<div class="grid2">${PACKS.map((p) => { const first = !s.sku[p.sku]; return `<button class="card pack" data-a="buy:${p.sku}"><span style="display:flex;align-items:center;gap:6px;font:700 18px/1.2 var(--disp)">${ic('pearl', 20)}${num(p.pearls + p.bonus)}</span><small>${p.name}${p.bonus ? `, +${p.bonus} в подарок` : ''}</small>${first ? `<small style="color:var(--sun)">Первый раз ещё +${num(p.pearls)}</small>` : ''}${p.tag ? `<span class="tag">${p.tag}</span>` : ''}<b style="margin-top:auto;font-size:15px">${cost(p.sku, p.rub)}</b></button>`; }).join('')}</div>`}
          <div class="sec">Статус «Капитан»</div>${row(tile('crown', 'var(--sun)'), vip ? `Активен до ${new Date(s.vip).toLocaleDateString('ru-RU')}` : `${VIP_DAYS} дней`, 'Оплата и опыт +25%, касса бизнеса копится 16 часов вместо 8, золотой ник в онлайне', btn('vip', `${ic('pearl', 14)}${VIP_PRICE}`, 'sun s'))}
          <div class="sec">Без оплаты</div>${!ui.canAds ? '' : row(tile('ad', 'var(--aqua)'), `Ролик за ${rub(1800 + levelOf(s.xp).lvl * 450)}`, `Сегодня ${n} из 12`, btn('ad', 'Смотреть', 's', n >= 12))}${row(tile('calendar', 'var(--aqua)'), 'Задания дня', 'Жемчуг за дела в городе', btn('open:tasks', 'Открыть', 's'))}<p class="note">Жемчуг ускоряет и украшает, но сильнее всех за деньги не станешь: детали и машины покупают за рубли, которые можно заработать. Случайных сундуков в игре нет.</p>`;
      },
      acts: { buy: (sku) => void ui.buy(sku), vip: () => { if (g.save.pearl < VIP_PRICE) { ui.toast('Не хватает жемчуга', 'info', 'pearl'); return; } if (g.act({ t: 'vip' }).ok) ui.banner('Капитан', 'Статус активен 30 дней', 'crown'); }, ad: () => void ui.watch('cash').then(() => ui.refresh()) },
    };
  },
  promo: (ui) => {
    const g = ui.g; let code = ''; const go = () => { if (g.net.online) { g.net.promo(code); return; } const r = g.act({ t: 'promo', code }); if (r.ok) ui.open('phone'); };
    return { id: 'promo', title: 'Промокод', flag: 'U', live: false, back: toPhone(ui), html: () => `<p class="txt">Коды раздают в группе игры, на стримах и по праздникам. Попробуй «ПРИБОЙ».</p><input type="text" maxlength="24" data-i="code" placeholder="Введи код" autocomplete="off" autocapitalize="characters">`, foot: () => btn('go', 'Активировать', 'go wide'), input: { code: (v) => { code = v; } }, acts: { go }, opened: (e) => e.querySelector('input')!.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); }) };
  },

  // ── Люди и профиль ───────────────────────────────────────────────────────
  online: (ui) => {
    const g = ui.g, S = g.store.set; let url = S.server || HOME, code = '', give = '', other = !HOME || !!S.server;
    return {
      id: 'online', title: 'Аккаунт', flag: 'H', live: false, back: () => (g.started ? ui.open('servers') : ui.reopen('servers')),
      html() {
        const N = g.net; if (!N.online) return `<p class="txt">${esc(N.status) || 'Сейчас это одиночная игра. В онлайне по тем же улицам ездят живые игроки: видно их машины и ники, работает общий чат.'}</p>${other ? `<div class="sec">Адрес сервера</div><input type="text" data-i="url" value="${esc(url)}" placeholder="play.example.ru" autocomplete="off" inputmode="url">` : ''}<div class="sec">Профиль с другого телефона</div><input type="text" data-i="code" value="${esc(code)}" maxlength="8" placeholder="Код переноса, если есть" autocomplete="off" autocapitalize="characters"><p class="note">Прогресс онлайна хранится на сервере отдельно от одиночной игры: деньги там считает сервер, поэтому накрутить их нельзя.</p>${other ? '' : btn('other', 'Указать другой сервер', 'wide')}`;
        const L = [...N.peers.values()].sort((p, q) => g.distTo(p.x, p.z) - g.distTo(q.x, q.z)).slice(0, 30);
        return `${row(tile('users', 'var(--green)'), `В городе ${count(N.count, 'игрок', 'игрока', 'игроков')}`, `Задержка ${N.ping} мс`)}<div class="sec">Рядом</div>${L.map((p) => row(tile('user', p.vip ? 'var(--sun)' : 'var(--sky)'), esc(p.name), `${p.lvl} уровень, ${dist(g.distTo(p.x, p.z))}`, btn('rep:' + p.id, 'Жалоба', 's'))).join('') || '<p class="note">Поблизости никого.</p>'}<div class="sec">Перенести профиль</div>${give ? `<p class="disp" style="font-size:26px;letter-spacing:.12em;margin:8px 0 2px">${esc(give)}</p><p class="note">Введи этот код на новом телефоне: Серверы, Аккаунт, поле «Код переноса». Действует десять минут, на этом телефоне профиль закроется.</p>` : row(tile('phone', 'var(--aqua)'), 'На другой телефон', 'Машины, деньги и покупки переедут с тобой', btn('link', 'Дать код', 's'))}<div class="sec">Удаление</div>${row(tile('x', 'var(--coral)'), 'Стереть профиль', 'Прогресс и имя на этом сервере исчезнут навсегда', btn('erase', 'Стереть', 's'))}`;
      },
      foot: () => (g.net.online ? btn('top', 'Рейтинг', 'wide') + btn('off', 'Отключиться', 'wide') : btn('on', g.net.busy ? 'Подключаемся…' : 'Подключиться', 'go wide', g.net.busy)),
      input: { url: (v) => { url = v.trim(); }, code: (v) => { code = v; } },
      acts: {
        on: () => { S.server = url === HOME ? '' : url; g.store.saveSettings(); g.net.code = code.trim().toUpperCase(); const p = g.net.connect(url); ui.repaint(); void p.then(() => { if (ui.sheet?.id === 'online') ui.open('online'); }); }, off: () => { g.net.disconnect(); ui.open('online'); }, top: () => ui.open('top'), other: () => { other = true; ui.repaint(); },
        link: () => void g.net.link().then((c) => { if (c) give = c; else ui.toast('Сервер не ответил, попробуй ещё раз', 'bad', 'cloud'); ui.repaint(); }),
        erase: () => void ui.ask('Стереть профиль?', `«${g.save.name}» исчезнет с сервера вместе с машинами, деньгами и покупками. Вернуть его не сможет даже администратор.`, 'Стереть навсегда').then((y) => { if (y) g.net.erase(); }),
        rep: (id) => { g.net.report(+id); ui.toast('Жалоба отправлена администрации', 'good', 'shield'); },
      },
    };
  },
  top: (ui) => {
    const g = ui.g; let list: { name: string; xp: number; vip?: boolean }[] | null = null; if (g.net.online) void g.net.top().then((l) => { list = l; ui.refresh(); });
    return { id: 'top', title: 'Почётные жители', flag: 'R', html: () => { const s = g.save; if (g.net.online) return list ? list.map((p, i) => row(`<span class="tile disp" style="--t:${i < 3 ? 'var(--sun)' : 'var(--dim)'};font-size:14px">${i + 1}</span>`, esc(p.name), `${levelOf(p.xp).lvl} уровень, ${rankName(levelOf(p.xp).lvl).toLowerCase()}`, `<b>${num(p.xp)}</b>`)).join('') : '<p class="note">Загружаем список…</p>'; return `<p class="txt">На доске почёта в мэрии пока одно имя — твоё. Общий рейтинг появляется в онлайне.</p>${row(`<span class="tile disp" style="--t:var(--sun);font-size:14px">1</span>`, esc(s.name), `${levelOf(s.xp).lvl} уровень, ${rankName(levelOf(s.xp).lvl).toLowerCase()}`, `<b>${num(s.xp)}</b>`)}`; } };
  },
  profile: (ui) => {
    const g = ui.g; return { id: 'profile', title: 'Профиль', flag: 'S', back: toPhone(ui), html() { const s = g.save, L = levelOf(s.xp), J = Object.values(s.jobs).reduce((a, j) => a + (j?.n ?? 0), 0), W = Object.values(s.races).reduce((a, r) => a + r.wins, 0), km = s.cars.reduce((a, c) => a + c.km, 0); return `<div class="row"><img alt="" src="${ui.pics.face(s.look, '#ffc44d')}" style="width:76px;height:76px;border-radius:14px"><div><b style="font-size:17px">${esc(s.name)}</b><small>${rankName(L.lvl)}, ${L.lvl} уровень</small></div></div>${bar(L.cur / L.need, 'var(--sun)')}<p class="note">До ${L.lvl + 1} уровня: ${num(L.need - L.cur)} опыта</p>${[['wallet', 'Заработано за всё время', rub(s.stat.earned ?? 0)], ['box', 'Рабочих заданий', num(J)], ['flag', 'Побед в гонках', num(W)], ['car', 'Пройдено на своих машинах', `${num(km)} км`], ['shell', 'Ракушек найдено', `${s.shells.length} из ${SHELLS}`], ['book', 'Глав сюжета', `${s.story} из ${g.story.total}`]].map(([i, n, v]) => row(tile(i, 'var(--ink3)').replace('class="tile"', 'class="tile" data-l'), n, '', `<b>${v}</b>`)).join('')}`; }, foot: () => btn('open:closet', 'Гардероб', 'wide') + btn('open:barber', 'Причёска', 'wide') };
  },
  sms: (ui) => { ui.seen = ui.log.length; return { id: 'sms', title: 'Сообщения', flag: 'X', back: toPhone(ui), html: () => ui.log.map((m) => row(tile('chat', m.color), esc(m.from), esc(m.text))).join('') || '<p class="note">Пока никто не написал.</p>' }; },
  radio: (ui) => { const g = ui.g; return { id: 'radio', title: 'Радио', flag: 'G', back: toPhone(ui), html: () => `${STATIONS.map((s, i) => row(tile('music', i === g.store.set.station ? 'var(--aqua)' : 'var(--dim)'), s.name, i === g.store.set.station && g.audio.radio?.playing ? `Играет «${g.audio.radio.title}»` : s.motto, i === g.store.set.station ? '<span class="lock" style="color:var(--aqua)">Включено</span>' : btn('st:' + i, 'Включить', 's'))).join('')}<p class="note">Музыка пишется прямо во время игры и не повторяется, поэтому её можно спокойно показывать на стримах.</p>`, foot: () => btn('off', g.store.set.station < 0 ? 'Радио выключено' : 'Выключить', 'wide', g.store.set.station < 0), acts: { st: (i) => { g.store.set.station = +i; g.store.saveSettings(); g.audio.radioOn(true); ui.refresh(); }, off: () => { g.store.set.station = -1; g.store.saveSettings(); g.audio.radioOn(false); ui.refresh(); } } }; },

  settings: (ui) => {
    const g = ui.g, S = g.store.set, save = () => { g.store.saveSettings(); g.applySettings(); }; const seg = (k: string, cur: string, L: [string, string][]) => `<div class="seg">${L.map(([v, n]) => `<button class="chip${v === cur ? ' on' : ''}" data-a="${k}:${v}">${n}</button>`).join('')}</div>`, tg = (k: string, n: string, on: boolean, sub = '') => `<button class="row${on ? ' on' : ''}" data-a="tg:${k}" role="switch" aria-checked="${on}"><span></span><div><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div><i class="sw2"></i></button>`, rg = (k: string, n: string, v: number, a: number, b: number) => `<div class="row"><span></span><div><b>${n}</b><input type="range" min="${a}" max="${b}" step="0.05" value="${v}" data-i="${k}" aria-label="${n}"></div><span></span></div>`;
    return {
      id: 'settings', title: 'Настройки', flag: 'C', live: false, ...(g.started ? { back: toPhone(ui) } : {}), bal: false,
      html: () => `<div class="sec">Управление машиной</div>${seg('steer', S.steer, [['buttons', 'Кнопки'], ['wheel', 'Руль'], ['tilt', 'Наклон']])}${rg('sens', 'Чувствительность камеры', S.sens, 0.4, 2)}${rg('hud', 'Размер кнопок', S.hudScale, 0.8, 1.3)}${tg('left', 'Зеркальная раскладка', S.left, 'Джойстик справа, кнопки слева')}${tg('invert', 'Инверсия камеры', S.invert)}${tg('autoAlign', 'Камера сама следит за машиной', S.autoAlign)}${tg('vibro', 'Вибрация', S.vibro)}
        <div class="sec">Звук</div>${rg('music', 'Музыка', S.music, 0, 1)}${rg('sfx', 'Эффекты', S.sfx, 0, 1)}
        <div class="sec">Графика</div>${seg('q', g.gfx.quality, [['low', 'Лёгкая'], ['medium', 'Средняя'], ['high', 'Высокая'], ['ultra', 'Максимум']])}${tg('auto', 'Подстраивать под телефон', S.auto, 'Снижает качество, если игра тормозит')}${tg('fps30', 'Экономия батареи', S.fps30, '30 кадров в секунду')}${document.fullscreenEnabled && __TARGET__ !== 'yandex' && __TARGET__ !== 'android' ? `<div style="margin-top:10px">${btn('full', 'На весь экран', 'wide')}</div>` : ''}
        <div class="sec">Игра</div>${install.ask ? btn('install', 'Установить на телефон', 'wide') + '<div style="height:8px"></div>' : install.ios() ? '<p class="note">Чтобы играть на весь экран, нажми в Safari «Поделиться», затем «На экран «Домой».</p>' : ''}${btn('open:help', 'Как играть', 'wide')}<div style="height:8px"></div>${btn('open:legal', 'Конфиденциальность', 'wide')}<div style="height:8px"></div>${platform.adPrivacy() ? btn('adset', 'Настройки рекламы', 'wide') + '<div style="height:8px"></div>' : ''}${g.net.online ? '' : btn('reset', 'Начать заново', 'wide')}<p class="note">ПРИБОЙ ${__VERSION__}. Кадров в секунду: ${Math.round(g.gfx.fps)}.</p>`,
      input: { sens: (v) => { S.sens = +v; save(); }, hud: (v) => { S.hudScale = +v; save(); }, music: (v) => { S.music = +v; save(); }, sfx: (v) => { S.sfx = +v; save(); } },
      acts: {
        steer: (v) => { S.steer = v as typeof S.steer; save(); ui.repaint(); }, q: (v) => { S.auto = false; g.setQuality(v as Quality); ui.repaint(); }, tg: (k) => { const o = S as unknown as Record<string, boolean>; o[k] = !o[k]; save(); ui.repaint(); },
        full: () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => ui.toast('Браузер не разрешил полный экран', 'info', 'info')); },
        adset: () => platform.adPrivacy()?.(),
        install: () => void install.ask?.().then(() => ui.repaint()),
        reset: () => void (async () => { if (await ui.ask('Начать заново?', 'Деньги, машины и сюжет этой игры сотрутся без возможности вернуть.', 'Стереть всё')) { g.store.reset(); location.reload(); } })(),
      },
    };
  },
  help: (ui) => ({ id: 'help', title: 'Как играть', flag: 'K', bal: false, back: () => ui.reopen('settings'), html: () => `${row(tile('star', 'var(--coral)'), 'Иди за коралловой меткой', 'Это сюжет. Он знакомит с городом и дарит первую машину.')}${row(tile('box', 'var(--sun)'), 'Нужны деньги — работай', 'Приходи к начальнику, отвечай на вопрос и получай форму. Десять профессий, в каждой пять должностей.')}${row(tile('car', 'var(--sky)'), 'Машина далеко?', 'Вызови её в телефоне. Сломалась — там же есть механик.')}${row(tile('coffee', 'var(--green)'), 'Вложись в дело', 'Кофейня приносит деньги, даже когда игра закрыта.')}${row(tile('siren', 'var(--coral)'), 'Мигалки', 'За аварии, драки и угон ищет полиция. Скройся из виду или остановись и заплати штраф.')}${row(tile('camera', 'var(--dim)'), 'Камеры', 'Стоят на шоссе и проспектах. Штраф начинается с превышения на 20 км/ч.')}${ui.coarse ? '' : `<div class="sec">Клавиши</div><p class="txt">WASD — ходить и ехать, Shift — бег, Пробел — прыжок и ручник, E — действие, F — сесть и выйти, Q или мышь — удар, C — вид, H — гудок, R — радио, L — фары, G — сирена, M — карта, P — телефон, B — жесты.</p>`}` }),
  legal: (ui) => ({ id: 'legal', title: 'Конфиденциальность', flag: 'S', bal: false, back: () => ui.reopen('settings'), html: () => `<p class="txt"><b>Одиночная игра.</b> Прогресс и настройки хранятся только на твоём устройстве${__TARGET__ === 'yandex' ? ' и в облаке Яндекс Игр' : ''}. Игра не спрашивает настоящее имя, телефон или почту.</p><p class="txt"><b>Онлайн.</b> Сервер хранит придуманное имя персонажа, внешность, прогресс, сообщения чата за сутки и отпечаток адреса подключения для защиты от нарушителей. Стереть профиль можно в телефоне, в разделе «Онлайн».</p><p class="txt"><b>Покупки.</b> Платёжные данные обрабатывает магазин приложений или платёжный сервис. К игре они не попадают.</p>${adsBy() ? `<p class="txt"><b>Реклама.</b> Ролики показывает ${adsBy()}. Для показа и подсчёта туда уходят технические данные: адрес подключения, рекламный номер и модель устройства. Имя персонажа, прогресс и переписка не передаются.</p>` : ''}<p class="txt"><b>Удаление.</b> «Начать заново» в настройках стирает данные одиночной игры.</p>${ONLINE && ui.g.net.site ? `<div style="display:flex;gap:8px;margin-top:12px"><a class="btn wide" href="${ui.g.net.site}/rules" target="_blank" rel="noopener">Правила</a><a class="btn wide" href="${ui.g.net.site}/privacy" target="_blank" rel="noopener">Политика целиком</a></div>` : ''}` }),
  ...{ emotes: ((ui: UI): Sheet | null => { emotes(ui); return null; }) as Make, photo: ((ui: UI): Sheet | null => { photo(ui); return null; }) as Make },
};

const records = (b: Record<string, number>) => Object.keys(b).length ? FISH.filter((f) => b[f.id]).map((f) => `<p class="note" style="display:flex;justify-content:space-between;margin:5px 0"><span>${f.name}</span><b>${b[f.id].toFixed(2).replace('.', ',')} кг</b></p>`).join('') : '<p class="note">Ещё ничего не поймано.</p>';
const seenSms = (ui: UI) => ui.seen >= ui.log.length;
export const sellPrice = (c: OwnedCar) => { const P = CAR_PRICE[c.id].price, up = Object.values(c.parts).reduce((x, l) => x + (partCost(P, 1) * l * (l + 1)) / 2, 0); return Math.round((P * 0.55 + up * 0.35) * (0.6 + 0.4 * (c.hp / 100))); };

/** Гардероб и магазин одежды: примерка сразу на персонаже. */
function wardrobe(ui: UI, shop: boolean): Sheet | null {
  const g = ui.g; if (g.player.car) { ui.toast('Сначала выйди из машины', 'info', 'shirt'); return null; } if (g.jobs.active) { ui.toast('На смене нужна форма', 'info', 'shirt'); return null; }
  type Tab = Slot | 'sets'; const has = (id: string) => SLOTS.every((k) => g.save.cloth.includes(SKIN_SET[id][k])); let slot: Tab = shop || SKIN_SETS.some((k) => has(k.id)) ? 'sets' : 'top', sel: string | null = null, n = 0;
  const S: [Tab, string][] = [['sets', 'Скины'], ['top', 'Верх'], ['bottom', 'Низ'], ['shoes', 'Обувь'], ['hat', 'Голова'], ['acc', 'Детали']], ST = g.studio, FULL = { h: 0.93, d: 4.75 }, tint = () => (slot === 'sets' && sel ? RARITY[SKIN_SET[sel].rar].c : '#25c2b7'); ST.person(g.save.look, FULL);
  const show = (turn = true) => { const k = sel && slot === 'sets' ? SKIN_SET[sel] : null; ST.look(k ? wearSkin(g.save.look, k) : sel ? { ...g.save.look, [slot]: sel } : g.save.look, turn && !!sel); ST.glow(tint()); }, worn = (id: string) => SLOTS.every((k) => g.save.look[k] === SKIN_SET[id][k]);
  const wear = () => {
    if (!sel) return; if (slot === 'sets') { const k = SKIN_SET[sel]; if (!has(sel)) { if (!g.act({ t: 'skin', id: sel }).ok) return; g.audio.sfx('win'); ui.banner(k.name, RARITY[k.rar].name + ' скин', 'shirt'); } else if (!g.act({ t: 'look', look: wearSkin(g.save.look, k) }).ok) return; }
    else { const c = CLOTH[sel]; if (!g.save.cloth.includes(c.id)) { if (!g.act({ t: 'cloth', id: c.id }).ok) return; } else if (!g.act({ t: 'look', look: { ...g.save.look, [c.slot]: c.id } }).ok) return; }
    sel = null; show(); ui.refresh();
  };
  const face = () => ({ ...g.save.look }), bg = (id: string) => ['#33454c', '#28486b', '#46366f', '#6d4a14'][SKIN_SET[id].rar], card = (id: string) => { const k = SKIN_SET[id], l = wearSkin(face(), k), ok = ui.pics.has(l, bg(id)); return `<button class="card skn${sel === id ? ' on' : ''}" style="--r:${RARITY[k.rar].c}" data-a="try:${id}"><span class="pic" data-sk="${id}">${ok ? `<img src="${ui.pics.body(l, bg(id))}" alt="">` : ''}</span><em>${RARITY[k.rar].name}</em><b>${k.name}</b>${worn(id) ? '<small>Надето</small>' : has(id) ? '<small>Куплено</small>' : price(k.price, k.pearl)}</button>`; };
  return {
    id: shop ? 'clothes' : 'closet', title: shop ? 'Магазин «Бриз»' : 'Гардероб', side: true, flag: 'H', back: shop ? undefined : () => ui.open('phone'),
    html() {
      const have = g.save.cloth, tabs = `<div class="tabs">${S.map(([k, n]) => `<button class="chip${k === slot ? ' on' : ''}" data-a="slot:${k}">${n}</button>`).join('')}</div>`;
      if (slot === 'sets') { const L = SKIN_SETS.filter((k) => shop || has(k.id)); return tabs + (L.length ? `<div class="skins">${L.map((k) => card(k.id)).join('')}</div>` : '<p class="txt">Готовых образов пока нет. Их продают в магазине «Бриз».</p>'); }
      const L = CLOTHES.filter((c) => c.slot === slot && (shop ? !c.work && !c.season && !c.set : have.includes(c.id)));
      return `${tabs}<div class="grid2">${L.map((c) => `<button class="card${(sel ?? g.save.look[c.slot]) === c.id ? ' on' : ''}" data-a="try:${c.id}"><span style="display:flex;gap:9px;align-items:center">${c.style ? `<i style="flex:none;width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,${c.c1} 52%,${c.c2} 52%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.25)"></i>` : ''}${c.name}</span>${g.save.look[c.slot] === c.id ? '<small>Надето</small>' : have.includes(c.id) ? '<small>Есть в гардеробе</small>' : price(c.price, c.pearl)}</button>`).join('')}</div>`;
    },
    foot() {
      if (!sel) return `<span class="note" style="margin:0">${slot === 'sets' ? 'Нажми на скин, чтобы примерить.' : 'Нажми на вещь, чтобы примерить.'}</span>`;
      if (slot === 'sets') { const k = SKIN_SET[sel]; return worn(sel) ? `<span class="note" style="margin:0">${k.about}</span>` : `<div style="flex:1"><p class="note" style="margin:0 0 7px">${k.about}</p>${btn('wear', has(sel) ? 'Надеть' : k.pearl ? `Купить за ${pearls(k.pearl)}` : `Купить за ${rub(k.price)}`, 'go wide')}</div>`; }
      const c = CLOTH[sel]; return sel === g.save.look[c.slot] ? '<span class="note" style="margin:0">Уже на тебе.</span>' : btn('wear', g.save.cloth.includes(c.id) ? 'Надеть' : c.pearl ? `Купить за ${pearls(c.pearl)}` : `Купить за ${rub(c.price)}`, 'go wide');
    },
    acts: { slot: (k) => { slot = k as Tab; sel = null; show(); const f = g.save.look.sex; ST.view(k === 'shoes' ? { h: 0.24, d: 1.75, p: 0.22 } : k === 'hat' ? { h: f ? 1.55 : 1.64, d: 1.75 } : k === 'acc' ? { h: 1.36, d: 2.6 } : k === 'top' ? { h: 1.24, d: 3 } : k === 'bottom' ? { h: 0.62, d: 3.1 } : FULL); ui.refresh(); }, try: (id) => { sel = id; show(); ui.refresh(); }, wear },
    // снимки скинов рисуются по одному, чтобы панель открывалась сразу
    frame: (dt) => { ST.update(dt); if (slot !== 'sets' || n++ % 2) return; const e = ui.root.querySelector<HTMLElement>('[data-sk]:empty'); if (!e) return; const id = e.dataset.sk!; e.innerHTML = `<img src="${ui.pics.body(wearSkin(face(), SKIN_SET[id]), bg(id))}" alt="">`; },
    closed: () => { ST.close(); g.setLook(g.save.look); },
  };
}

// ── Внешность (создание персонажа и парикмахерская) ─────────────────────────
/** Плитка с живым портретом: так будет выглядеть этот вариант. Снимки дорисовываются по одному. */
const facePic = (ui: UI, l: Look, act: string, on: boolean, name: string) => { const bg = '#3a7f8a', x: Look = { ...l, hat: 'none_hat', acc: 'none_acc' }, u = ui.pics.ready(x, bg), old = ui.pics.last.get(act); if (u) ui.pics.last.set(act, u); return `<button class="card fc${on ? ' on' : ''}" data-a="${act}"><span class="pic"${old && !u ? ` style="background-image:url(${old})"` : ''} data-k="${act}" data-fc="${esc(JSON.stringify([x, bg]))}">${u ? `<img src="${u}" alt="">` : ''}</span><b>${name}</b></button>`; };
/** Причёски и цвет волос с портретами. */
export const hairHtml = (ui: UI, l: Look) => `<div class="sec">Цвет волос</div><div class="sw">${HAIR_COLORS.map((c, i) => `<button class="swt${l.hairC === i ? ' on' : ''}" style="--c:${c}" data-a="hairC:${i}" aria-label="Цвет волос ${i + 1}"></button>`).join('')}</div><div class="fcs">${HAIRS.map((n, i) => facePic(ui, { ...l, hair: i }, `hair:${i}`, l.hair === i, n)).join('')}</div>`;
/** Черты лица и борода с портретами. */
export const traitHtml = (ui: UI, l: Look) => `<div class="sec">Черты лица</div><div class="fcs">${SHAPES.map((n, i) => facePic(ui, { ...l, shape: i }, `shape:${i}`, l.shape === i, n)).join('')}</div>${l.sex ? '' : `<div class="sec">Борода и усы</div><div class="fcs">${FACES.map((n, i) => facePic(ui, { ...l, face: i }, `face:${i}`, l.face === i, n)).join('')}</div>`}`;
export const faceActs = (get: () => Look, set: (l: Look) => void) => ({ hair: (i: string) => set({ ...get(), hair: +i }), hairC: (i: string) => set({ ...get(), hairC: +i }), face: (i: string) => set({ ...get(), face: +i }), shape: (i: string) => set({ ...get(), shape: +i }) });

/** Жесты: маленькая панель у правого края. */
function emotes(ui: UI) {
  const g = ui.g, old = ui.root.querySelector('.emo'); if (old) { old.remove(); return; } if (g.player.car || g.player.busy || g.player.swim || g.player.prop) return; const E: [Mode, string, string][] = [['wave', 'Привет', 'hand'], ['dance', 'Танец', 'music'], ['cheer', 'Ура', 'star'], ['talk', 'Болтать', 'chat'], ['phone', 'Звонок', 'phone'], ['bench', 'Присесть', 'down'], ['handsup', 'Сдаюсь', 'alert'], ['free', 'Стоп', 'x']];
  const e = document.createElement('div'); e.className = 'emo'; e.innerHTML = E.map(([m, n, i]) => `<button data-m="${m}">${ic(i, 22)}${n}</button>`).join(''); ui.root.append(e); const off = () => { e.remove(); removeEventListener('pointerdown', out, true); }, out = (ev: Event) => { if (!e.contains(ev.target as Node)) off(); }; setTimeout(() => addEventListener('pointerdown', out, true), 0);
  e.addEventListener('click', (ev) => { const m = (ev.target as HTMLElement).closest<HTMLElement>('[data-m]')?.dataset.m as Mode | undefined; if (!m) return; g.player.h.mode = m; g.net.emote(m); g.audio.sfx('click'); off(); });
}
/** Фоторежим: свободная камера вокруг героя и снимок с рамкой. */
function photo(ui: UI) {
  const g = ui.g; if (g.jobs.active && g.player.car && g.player.car.body.speed > 2) { ui.toast('Сначала остановись', 'info', 'camera'); return; } ui.hideHud(true); ui.hold++; const T = () => ({ x: g.px, y: g.py, z: g.pz }), yaw = g.player.car ? g.player.car.body.yaw : g.player.yaw; let a = yaw + 0.6, p = 0.14, d = g.player.car ? 7 : 3.4; const h = g.player.car ? 0.8 : 1.2; const e = document.createElement('div'); e.className = 'ph'; e.innerHTML = `${btn('x', 'Выйти')}${btn('snap', `${ic('camera', 19)}Снимок`, 'go')}`; ui.root.append(e); let on = true, busy = false; const V = g.cam.cam.position.clone(), L = V.clone();
  const loop = () => { if (!on) return; requestAnimationFrame(loop); const I = g.input; a -= I.dragX * 0.007; p = Math.max(-0.05, Math.min(1.2, p + I.dragY * 0.005)); if (I.zoom) d = Math.max(1.4, Math.min(26, d * (1 + I.zoom * 0.09))); I.dragX = I.dragY = 0; const t = T(), y = t.y + h, c = Math.cos(p); V.set(t.x + Math.sin(a) * c * d, y + Math.sin(p) * d, t.z + Math.cos(a) * c * d); V.y = Math.max(V.y, g.city.ground.height(V.x, V.z) + 0.25); g.cam.cine = { p: V, t: L.set(t.x, y, t.z), fov: 48 }; }; requestAnimationFrame(loop);
  const end = () => { on = false; e.remove(); ui.hideHud(false); ui.hold--; g.cam.cine = null; g.cam.snap(); };
  e.addEventListener('click', (ev) => { const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a; if (k === 'x') end(); else if (k === 'snap' && !busy) { busy = true; g.audio.sfx('shutter'); const url = g.snapshot(); void ui.box(`<h2>Привет из Прибойска</h2><img class="shot" alt="Снимок города" src="${url}"><p class="note">Нажми на снимок и держи, чтобы сохранить или отправить другу.</p>`, [{ t: 'Ещё кадр' }, { t: 'Готово', c: 'go' }]).then((i) => { busy = false; if (i === 1) end(); }); } });
}
void clock;
