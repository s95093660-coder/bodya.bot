// Интерфейс: HUD, окна, диалоги, всплывающие сообщения. Игра вызывает методы и ничего не знает о разметке.
import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import { BIZ, CAR_PRICE, HOMES, JOB, JOBS, levelOf, RACES, rankName, type JobDef, type JobId, type RaceDef } from '../../shared/catalog';
import { bizIncome, dayOf, type Action, type Result } from '../../shared/economy';
import { CLOTH, type Look } from '../../shared/wardrobe';
import type { Racer } from '../game/races';
import { SPEC } from '../entities/carspec';
import { CAST, QUIZ } from '../game/cast';
import type { Game } from '../game/game';
import { portrait } from '../game/stage';
import { platform, setDemoUi } from '../platform/platform';
import { clock, count, css, dist, el, esc, hm, ic, lap, num, pearls, rub, show, text } from './dom';
import { CityMap } from './map';
import { ONLINE, panels, type Sheet } from './panels';
import { Pics } from './pics';
import { Touch } from './touch';
import { WORLD_LIMIT } from './limits';
import { bossOf, hired } from './work';
import { ava, PHRASES } from './social';
import { skill, type SkillOpts } from './skill';

export interface Objective { icon: string; title: string; sub?: string; timer?: number; clock?: number; meter?: { k: number; label: string }; stars?: number; big?: string; story?: boolean }
export interface Sms { from: string; text: string; color: string; t: number }
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const SMS_COLOR: Record<string, string> = Object.fromEntries(Object.values(CAST).map((c) => [c.name, c.color]));
/** Какие события сюжета вызывает покупка или действие. */
const STORY_EV: Partial<Record<Action['t'], [string, string?]>> = { food: ['eat'], biz: ['buy', 'biz'], buyCar: ['buy', 'car'], home: ['buy', 'home'], paint: ['tune'], neon: ['tune'], rim: ['tune'], spoiler: ['tune'], finish: ['tune'], wrap: ['tune'], tint: ['tune'], part: ['tune'], repair: ['tune'], collect: ['collect'] };

export class UI {
  g: Game; root: HTMLElement; touch: Touch; map!: CityMap; pics: Pics;
  /** Кнопка «Тяни» на рыбалке. */
  reel = false; adOpen = false;
  /** Большая кнопка смены (вода у пожарного) сейчас зажата. */
  gripped = false; private gripEl: HTMLElement | null = null;
  /** Для автопроверок: мини-игра сама возвращает это число. */
  autoSkill: number | null = null;
  /** Прервать идущую мини-игру: хозяин проснулся, патруль приехал. */
  skillOff: (() => void) | null = null;
  /** Экран, который сейчас полностью перекрывает управление (титр, создание персонажа, ролик). */
  hold = 0;
  log: Sms[] = [];
  /** Сколько сообщений уже прочитано. */
  seen = 0;
  /** Покадровые помощники: камера титра, вступление. */
  tickers = new Set<(dt: number) => void>(); private playing: boolean | null = null;
  rub = rub;
  private hud: HTMLElement; private fx: Record<'hurt' | 'flash' | 'black', HTMLElement>;
  private sh: Sheet | null = null; private shEl: HTMLElement | null = null; private scrim: HTMLElement | null = null;
  private $: Record<string, HTMLElement> = {}; private nPic = 0;
  private ob: Objective | null = null; private obKey = ''; private money = -1; private t = 0; private tMini = 0; private tSlow = 0; private hurtK = 0; private v3 = new THREE.Vector3();
  private mode0: 'foot' | 'car' | 'race' | 'ride' = 'foot'; private chatTeam = false; private cards: Ask[] = []; private cardOn: Ask | null = null; private stale = false; private hot: { e: HTMLElement; until: number }[] = []; private subUntil = 0; private radUntil = 0; private chatEl: HTMLElement | null = null; private feed: { e: HTMLElement; until: number }[] = []; private nicks: HTMLElement[] = []; private banQ: (() => void)[] = []; private banOn = false; private dlg = false; private modals = 0; private fishEl: HTMLElement | null = null; private moved = 0; private hints: HTMLElement[] = [];
  private touchSeen = matchMedia('(pointer: coarse)').matches;

  constructor(root: HTMLElement, g: Game) {
    this.g = g; this.root = root; root.classList.add('m-foot'); if (!this.touchSeen) root.classList.add('no-touch');
    this.hud = el('div', 'hud', `
      <div class="tl"><button class="mini" data-h="map" aria-label="Карта города"><canvas></canvas></button>
        <div class="vit"><i title="Здоровье"><b data-r="hp"></b></i><i class="sta" title="Силы"><b data-r="sta"></b></i></div>
        <div class="plate" data-r="plate"><span data-r="street"></span><em class="lim" data-r="lim"></em></div></div>
      <div class="tc"><div class="obj" data-r="obj" hidden><div class="o1" data-r="obI"></div><div class="o2"><b data-r="obT"></b><small data-r="obS"></small><div class="mt" data-r="obM"><span data-r="obL"></span><i class="bar"><i data-r="obB"></i></i></div></div><div class="o3"><span class="big" data-r="obG"></span><span class="far" data-r="obD"></span></div></div>
        <button class="giveup" data-h="giveup" data-r="give" hidden>Сдаться</button><div class="toasts" data-r="toasts"></div></div>
      <div class="tr sh"><div class="cash" data-r="cash"></div><div class="sub2"><span class="p" data-r="pearl"></span><span data-r="clk"></span><div class="lvl" data-r="lvl"><b data-r="lvlN"></b></div></div>
        <div class="want" data-r="want" hidden><i></i><i></i><i></i><i></i><i></i></div>
        <div class="hb"><button class="hbt" data-h="cam" aria-label="Сменить камеру">${ic('camera')}</button><button class="hbt" data-h="radio" data-r="bRadio" aria-label="Радио">${ic('radio')}</button>${ONLINE ? `<button class="hbt" data-h="chat" data-r="bChat" aria-label="Чат">${ic('chat')}</button>` : ''}<button class="hbt" data-h="emotes" data-r="bEmo" aria-label="Жесты">${ic('hand')}</button><button class="hbt" data-h="phone" aria-label="Телефон">${ic('phone')}<span class="dot" data-r="badge" hidden></span></button></div></div>
      <div class="speed sh" data-r="speed" hidden><svg viewBox="0 0 132 92" aria-hidden="true"><path d="M18 82A52 52 0 1 1 114 82" fill="none" stroke="rgba(8,34,43,.72)" stroke-width="11" stroke-linecap="round"/><path data-r="arc" d="M18 82A52 52 0 1 1 114 82" fill="none" stroke="#25c2b7" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/></svg><div class="v" data-r="spV">0</div><div class="u">км/ч</div><div class="fh"><span data-r="fuel"></span><span data-r="chp"></span></div></div>
      <div class="drift sh" data-r="drift" hidden></div>
      <div class="gpin sh" data-r="pin" hidden><i data-r="pinI"></i><span data-r="pinD"></span></div>
      <div class="subt sh" data-r="sub" hidden></div>
      <div class="prog" data-r="prog" hidden><span data-r="prL"></span><i class="bar"><i data-r="prB"></i></i></div>
      <div class="prog arr" data-r="arr" hidden><span>Тебя задерживают</span><i class="bar"><i data-r="arB"></i></i></div>
      <button class="crew" data-h="team" data-r="crew" aria-label="Команда" hidden></button><div class="rad" data-r="rad" hidden></div><div class="feed sh" data-r="feed"></div>
      <div class="keys sh"><span><kbd>WASD</kbd>идти</span><span><kbd>Shift</kbd>бежать</span><span><kbd>F</kbd>сесть в машину</span><span><kbd>M</kbd>карта</span><span><kbd>P</kbd>телефон</span></div>
      <div class="kuse" data-r="kuse" hidden></div>`);
    const fx = (c: string) => { const e = el('div', 'fx ' + c); return e; }; this.fx = { hurt: fx('hurt'), flash: fx('flash'), black: fx('black') };
    root.append(this.fx.hurt, this.hud); this.touch = new Touch(g, root); root.append(this.fx.flash, this.fx.black);
    for (const e of this.hud.querySelectorAll<HTMLElement>('[data-r]')) this.$[e.dataset.r!] = e;
    this.hud.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-h]')?.dataset.h; if (!a) return; g.audio.unlock(); if (a === 'cam') g.input.tap('camera'); else if (a === 'radio') g.audio.nextStation(); else if (a === 'chat') this.openChat(); else if (a === 'giveup') void this.ask('Сойти с дистанции?', 'Взнос не вернётся.', 'Сдаться', 'Продолжить').then((y) => { if (y) g.races.abort(); }); else this.open(a); });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touchSeen) { this.touchSeen = true; root.classList.remove('no-touch'); } }, true);
    this.pics = new Pics(g); setDemoUi({ ad: () => this.demoAd(), pay: (sku) => this.demoPay(sku) });
    addEventListener('keydown', (e) => { if (!this.cardOn || (e.code !== 'KeyY' && e.code !== 'KeyN') || document.activeElement instanceof HTMLInputElement) return; e.preventDefault(); this.cardEnd(e.code === 'KeyY'); });
    addEventListener('resize', () => { this.obKey = ''; this.busyT = -1; this.fit(); });
  }
  /** Размер кнопок: настройка игрока, поправленная на экран — на маленьком телефоне чуть мельче, на планшете крупнее. */
  private fit() { const w = innerWidth, h = innerHeight, k = w > h ? Math.min(w / 780, h / 368) : Math.min(w / 388, h / 700); this.root.style.setProperty('--k', (this.g.store.set.hudScale * clamp(k, 0.8, 1.2)).toFixed(3)); }

  // ── Состояние ─────────────────────────────────────────────────────────
  get modal() { return !!this.sh || this.dlg || this.hold > 0 || this.modals > 0 || !!this.chatEl || this.adOpen; }
  get sheet() { return this.sh; }
  applySettings() {
    const s = this.g.store.set; this.fit(); this.root.classList.toggle('left', s.left); this.touch.scheme(s.steer); if (!this.map && this.g.city) this.map = new CityMap(this.g);
  }
  mode(m: 'car' | 'foot' | 'race' | 'ride') { this.mode0 = m; for (const k of ['car', 'foot', 'race', 'ride']) this.root.classList.toggle('m-' + k, k === m || (k === 'car' && m === 'race')); show(this.$.give, m === 'race' || this.g.races?.active); show(this.$.speed, m !== 'foot'); show(this.$.bRadio, m !== 'foot'); show(this.$.bEmo, m === 'foot'); }
  hideHud(on: boolean) { this.root.classList.toggle('hide-hud', on); }

  // ── Кадр ──────────────────────────────────────────────────────────────
  frame(dt: number) {
    const g = this.g, P = g.player, s = g.save, $ = this.$; this.t += dt; if (!this.map) return;
    // деньги «докручиваются» до нового значения
    if (this.money < 0) this.money = s.rub; this.money = Math.abs(s.rub - this.money) < 1 ? s.rub : damp(this.money, s.rub, 7, dt); text($.cash, rub(this.money));
    if ((this.tSlow += dt) > 0.12) { this.slow(this.tSlow); this.tSlow = 0; }
    this.map.gps(dt); if ((this.tMini += dt) > (g.gfx.quality === 'low' ? 0.1 : 0.05) && !this.root.classList.contains('hide-hud')) { this.tMini = 0; this.mini(); }
    this.drawObjective(); this.pin(); this.names(); this.touch.frame();
    const car = P.car ?? g.ride.car; if (car) { const v = car, k = Math.round(v.kmh); text($.spV, String(k)); const q = clamp(v.kmh / (v.topKmh * 1.02), 0, 1); css($.arc, 'stroke-dasharray', `${(q * 100).toFixed(1)} 200`); css($.arc, 'stroke', q > 0.8 ? '#ff5a3c' : q > 0.55 ? '#ffc44d' : '#25c2b7'); const dp = Math.round(g.driftPts); show($.drift, dp > 40); if (dp > 40) text($.drift, `Дрифт ${num(dp)}`); } else show($.drift, false);
    this.hurtK = Math.max(0, this.hurtK - dt * 1.6); const low = P.hp < 25 ? 0.35 + 0.2 * Math.sin(this.t * 5) : 0; css(this.fx.hurt, 'opacity', Math.max(this.hurtK, low).toFixed(2)); css(this.fx.flash, 'opacity', (g.police.flash * 0.75).toFixed(2));
    const p = g.prompt ?? (g.ride.on ? GET_OFF : null); if (!this.touchSeen) { show($.kuse, !!p && !this.modal); if (p) text2($.kuse, `<kbd>E</kbd>${esc(p.label)}`); }
    if (this.subUntil && this.t > this.subUntil) { this.subUntil = 0; show($.sub, false); } if (this.radUntil && this.t > this.radUntil) { this.radUntil = 0; show($.rad, false); }
    for (let i = this.hot.length - 1; i >= 0; i--) { const h = this.hot[i]; if (this.t > h.until) { this.hot.splice(i, 1); h.e.classList.add('out'); setTimeout(() => h.e.remove(), 260); } } for (let i = this.feed.length - 1; i >= 0; i--) if (this.t > this.feed[i].until) { this.feed[i].e.remove(); this.feed.splice(i, 1); }
    if (this.hints.length && ((this.moved += P.speed * dt) > 7 || P.car)) { for (const h of this.hints) h.remove(); this.hints = []; }
    this.sh?.frame?.(dt); if (++this.nPic % 2 === 0) { if (this.sh && this.shEl) this.pics.fill(this.shEl); else if (this.nPic % 8 === 0 && !$.crew.hidden) this.pics.fill($.crew); } this.ask1(dt); for (const f of this.tickers) f(dt);
    if (this.playing !== (this.g.started && !this.modal)) { this.playing = this.g.started && !this.modal; platform.gameplay(this.playing); }
  }
  private slow(dt: number) {
    const g = this.g, P = g.player, s = g.save, $ = this.$, L = levelOf(s.xp); void dt; css($.hp, 'transform', `scaleX(${clamp(P.hp / 100, 0, 1).toFixed(3)})`); css($.sta, 'transform', `scaleX(${P.stamina.toFixed(3)})`);
    text2($.pearl, `${ic('pearl', 15)}${num(s.pearl)}`); text2($.clk, `${ic(g.gfx.env.weather === 'rain' ? 'cloud' : 'clock', 14)}${hm(g.gfx.env.hour)}`); text($.lvlN, String(L.lvl)); css($.lvl, '--xp', `${Math.round((L.cur / L.need) * 100)}%`);
    const n = g.city.roads.nearest(g.px, g.pz), near = n.d < 26, lim = WORLD_LIMIT[n.e.type]; text($.street, near ? n.e.name : this.district()); const car = P.car ?? g.ride.car; show($.lim, near && !!car); if (near && car) { text($.lim, String(lim)); $.lim.classList.toggle('over', car.kmh > lim + 19); } this.crewbar();
    if (P.car) { const v = P.car; text2($.fuel, `${ic('fuel', 14)}${Math.round(v.fuel * 100)}%`); $.fuel.classList.toggle('warn', v.fuel < 0.12); text2($.chp, `${ic('wrench', 14)}${Math.round(v.hp)}%`); $.chp.classList.toggle('warn', v.hp < 30); }
    if ($.bChat) show($.bChat, g.net.online); const b = this.badges(); show($.badge, b > 0); if (b) text($.badge, String(b));
  }
  /** Сколько дел ждёт в телефоне: подарок, готовые задания, полная касса. */
  badges(): number { const asks = this.g.net.social.asks.length; return asks + this.badges0(); }
  private badges0(): number { const s = this.g.save, now = this.g.store.now(); return (s.daily.day !== dayOf(now) && s.story > 1 ? 1 : 0) + s.tasks.list.filter((t) => !t.done && t.n >= (TASK_N[t.id] ?? 1e9)).length + (bizIncome(s, now) > 5000 ? 1 : 0); }
  district(): string { const g = this.g; let b = 'Прибойск', bd = 130; for (const q of g.city.blocks) { const d = Math.hypot(q.x - g.px, q.z - g.pz); if (d < bd) { bd = d; b = q.name; } } return g.pz > 372 ? 'Пляж' : g.px > 400 && b === 'Прибойск' ? 'Порт' : b; }

  private mini() {
    const c = this.hud.querySelector<HTMLCanvasElement>('.mini canvas')!, px = c.clientWidth, k = Math.min(2, devicePixelRatio || 1), w = Math.round(px * k); if (!px) return; if (c.width !== w) c.width = c.height = w; const x = c.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0); const g = this.g, v = g.player.car ?? g.ride.car, sp = v ? v.body.speed : 0, sc = v ? clamp(0.62 - sp * 0.008, 0.36, 0.62) : 0.78; this.zoomK = damp(this.zoomK, sc, 3, 0.05); this.map.draw(x, px, px, g.px, g.pz, this.zoomK, g.cam.yaw + Math.PI, { icons: true, mini: true });
  }
  private zoomK = 0.78;

  private busy: DOMRect[] = []; private busyT = -1; private pinX = 0; private pinY = 0;
  /** Метка у края экрана не ложится на кнопки и таблички: выталкиваем её к центру. */
  private clear(x: number, y: number): [number, number] {
    if (this.t > this.busyT) { this.busyT = this.t + 0.4; this.busy = [...this.root.querySelectorAll<HTMLElement>('.tl,.obj:not([hidden]),.drift:not([hidden]),.toast,.cash,.sub2,.want:not([hidden]),.hbt,.speed:not([hidden]),.tb:not([hidden]),.jbase,.wh')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 4); }
    const w = innerWidth, h = innerHeight, free = (X: number, Y: number) => X > 28 && X < w - 28 && Y > 22 && Y < h - 28 && !this.busy.some((q) => X > q.left - 25 && X < q.right + 25 && Y > q.top - 21 && Y < q.bottom + 27);
    if (free(x, y)) return [x, y];
    for (let r = 14; r < 330; r += 14) for (let i = 0; i < 16; i++) { const a = i * 0.3927, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (free(X, Y)) return [X, Y]; }
    return [x, y];
  }
  /** Метка цели поверх мира: видна сквозь дома, у края экрана показывает направление. */
  private pin() {
    const g = this.g, T = g.goal ?? g.way, $ = this.$; if (!T || this.modal || g.cam.cine) { show($.pin, false); return; } const d = Math.hypot(T.x - g.px, T.z - g.pz); if (d < (T.r ?? 2) + 1.5) { show($.pin, false); return; }
    const cam = g.cam.cam, v = this.v3.set(T.x, g.city.ground.height(T.x, T.z) + 2.4 + Math.min(6, d * 0.02), T.z).project(cam), w = innerWidth, h = innerHeight, back = v.z > 1; let x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h; if (back) { x = w - x; y = h; } const mx = 30; let x1 = clamp(x, mx + 6, w - mx - 6), y1 = clamp(y, 40, h - 40); const edge = back || x1 !== x || y1 !== y, side = back || y1 !== y ? 'down' : x1 > x ? 'left' : 'right', [ox, oy] = this.clear(x1, y1); x1 += this.pinX = damp(this.pinX, ox - x1, 9, 0.02); y1 += this.pinY = damp(this.pinY, oy - y1, 9, 0.02);
    show($.pin, true); css($.pin, 'transform', `translate(${x1.toFixed(0)}px,${y1.toFixed(0)}px) translate(-50%,-50%)`); css($.pin, '--c', g.goal ? 'var(--coral)' : 'var(--aqua)'); text2($.pinI, ic(edge ? side : (T.icon ?? 'pin'), 16)); text($.pinD, dist(d));
  }
  /** Ники живых игроков: команда и друзья своим цветом, команда видна и издалека. */
  private names() {
    const g = this.g, cam = g.cam.cam, S = g.net.social, v = this.v3; let i = 0;
    const put = (x: number, y: number, z: number, cls: string, col: string, html: string) => { v.set(x, y, z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) return; const e = (this.nicks[i] ??= this.hud.insertBefore(el('div', 'nick'), this.hud.firstChild)); i++; show(e, true); const c = 'nick ' + cls; if (e.className !== c) e.className = c; css(e, '--c', col); text2(e, html); css(e, 'transform', `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(0)}px) translate(-50%,-100%)`); };
    if (!this.modal && !g.cam.cine && g.net.online) {
      const seen = new Set<number>(); for (const p of g.net.peers.values()) {
        if (!p.buf.length) continue; const d = Math.hypot(p.x - g.px, p.z - g.pz), m = S.mate(p.pid), f = !m && S.friend(p.pid); if (d > (m ? 300 : f ? 90 : 45) || i > 15) continue; seen.add(p.pid); const ours = p.ride?.[0] === g.net.me || (g.ride.on && (p.id === g.ride.on.id || p.ride?.[0] === g.ride.on.id)); if (ours && d < 3 && !(p.say && p.sayT > g.time)) continue;
        const say = p.say && p.sayT > g.time ? `<span class="bub">${esc(p.say)}</span>` : '', far = d > 45 ? `<u>${dist(d)}</u>` : ''; put(p.x, p.y + (p.car ? 2.3 : 2.05) + (p.ride ? 0.34 * p.ride[1] + 0.25 : 0) + Math.min(3, d * 0.012), p.z, m ? 'tm' : f ? 'fr' : '', m ? S.color(p.pid) : '#8bd450', `<em>${p.lvl}</em>${esc(p.name)}${far}${say}`);
      }
      for (const [id, s] of S.spots) { if (seen.has(id)) continue; const m = S.mate(id); if (!m) continue; put(s.x, g.city.ground.height(s.x, s.z) + 5, s.z, 'tm far', S.color(id), `${esc(m.name)}<u>${dist(Math.hypot(s.x - g.px, s.z - g.pz))}</u>`); }
    }
    for (; i < this.nicks.length; i++) show(this.nicks[i], false);
  }
  /** Команда рядом с миникартой: лица, расстояние, кто на другом сервере. */
  private crewbar() {
    const g = this.g, S = g.net.social, $ = this.$, L = S.mates; show($.crew, L.length > 0); this.root.classList.toggle('has-crew', L.length > 0); if (!L.length) return;
    text2($.crew, L.map((m) => { const p = S.peer(m.id), q = p ?? S.spots.get(m.id), inCar = p && (p.ride?.[0] === g.net.me || p.id === g.ride.on?.id || (g.ride.on && p.ride?.[0] === g.ride.on.id)); return `<span class="${m.on ? '' : 'off'}">${ava(this, m.look, S.color(m.id), 'z2')}<small>${!m.on ? 'нет связи' : m.room !== S.room?.id ? esc(m.roomName) : inCar ? 'рядом' : q ? dist(g.distTo(q.x, q.z)) : ''}</small></span>`; }).join(''));
  }

  // ── Цель ──────────────────────────────────────────────────────────────
  objective(o: Objective | null) { this.ob = o; }
  private drawObjective() {
    const o = this.ob, $ = this.$, g = this.g; show($.obj, !!o); if (!o) { this.obKey = ''; return; }
    const key = o.icon + (o.story ? 1 : 0); if (key !== this.obKey) { this.obKey = key; $.obI.innerHTML = ic(o.icon, 21); $.obj.classList.toggle('story', !!o.story); } text($.obT, o.title); text($.obS, o.sub ?? ''); show($.obS, !!o.sub); show($.obM, !!o.meter); if (o.meter) { text($.obL, o.meter.label); css($.obB, 'width', `${Math.round(clamp(o.meter.k, 0, 1) * 100)}%`); css($.obB, 'background', o.meter.k > 0.5 ? 'var(--aqua)' : o.meter.k > 0.25 ? 'var(--sun)' : 'var(--coral)'); }
    const big = o.big ?? (o.timer !== undefined ? clock(o.timer) : o.clock !== undefined ? lap(o.clock * 1000) : o.stars !== undefined ? `★ ${o.stars.toFixed(1).replace('.', ',')}` : ''); text($.obG, big); show($.obG, !!big); $.obG.classList.toggle('low', o.timer !== undefined && o.timer < 10); const d = g.goal && !g.races.active ? dist(this.map.routeLen > 5 ? this.map.routeLen : g.distTo(g.goal.x, g.goal.z)) : o.big && o.clock !== undefined ? lap(o.clock * 1000) : o.big && o.timer !== undefined ? clock(o.timer) : ''; text($.obD, d); show($.obD, !!d);
  }

  // ── Сообщения ─────────────────────────────────────────────────────────
  toast(t: string, kind: 'good' | 'bad' | 'info' = 'info', icon = 'info') {
    if (!t) return; const box = this.$.toasts; for (const h of this.hot) if (h.e.dataset.k === t) { h.until = this.t + 3; return; } const e = el('div', 'toast ' + kind, `${ic(icon, 18)}<span>${esc(t)}</span>`); e.dataset.k = t; e.setAttribute('role', 'status'); box.append(e); this.hot.push({ e, until: this.t + 2.4 + t.length * 0.035 }); while (box.children.length > 3) { const o = box.firstElementChild!; this.hot = this.hot.filter((h) => h.e !== o); o.remove(); }
  }
  pop(t: string, icon?: string) { const e = el('div', 'pop sh', `${icon ? ic(icon, 20) : ''}${esc(t)}`); this.hud.append(e); setTimeout(() => e.remove(), 1500); }
  banner(title: string, sub: string, icon = 'star', bad = false) {
    const run = () => { this.banOn = true; const e = el('div', 'ban sh' + (bad ? ' bad' : ''), `${ic(icon, 42)}<h2>${esc(title)}</h2><p>${esc(sub)}</p>`); this.root.insertBefore(e, this.fx.black); setTimeout(() => { e.style.transition = 'opacity .3s'; e.style.opacity = '0'; }, 2500); setTimeout(() => { e.remove(); this.banOn = false; this.banQ.shift()?.(); }, 2850); };
    if (this.banOn) { if (this.banQ.length < 3) this.banQ.push(run); } else run();
  }
  count(t: string) { const e = el('div', 'cnt sh', esc(t)); this.hud.append(e); setTimeout(() => e.remove(), 850); }
  private gets(r: Result) { return [r.rub ? `<span>${r.rub > 0 ? '+' : '−'}${rub(Math.abs(r.rub))}</span>` : '', r.pearl ? `<span>${ic('pearl', 17)}${r.pearl > 0 ? '+' : '−'}${num(Math.abs(r.pearl))}</span>` : '', r.xp ? `<span>+${num(r.xp)} XP</span>` : ''].join(''); }
  reward(title: string, r: Result, note = '') { this.root.querySelector('.rew')?.remove(); const e = el('div', 'rew', `<b>${esc(title)}</b><div class="gets">${this.gets(r)}</div>${note ? `<small>${esc(note)}</small>` : ''}`); this.hud.append(e); setTimeout(() => e.remove(), 2700); }
  /** Отклик на любое удачное действие экономики. */
  result(a: Action, r: Result, silent: boolean) {
    const ev = STORY_EV[a.t]; if (ev) this.g.story.on(ev[0] as never, ev[1]); if (r.up) this.levelUp(r.up);
    if (!silent) { if (r.text) this.toast(r.text, 'good', 'gift'); const gain = (r.rub ?? 0) > 0 || (r.pearl ?? 0) > 0; if (gain) { this.g.audio.sfx('cash'); this.reward(a.t === 'collect' ? 'Касса собрана' : a.t === 'iap' ? 'Спасибо за поддержку!' : a.t === 'sellFish' ? 'Улов сдан' : 'Получено', r); } else this.g.audio.sfx('ok'); }
    this.refresh();
  }
  private levelUp(l: number) {
    const g = this.g, open = [...JOBS.filter((j) => j.lvl === l).map((j) => 'работа «' + j.short + '»'), ...Object.entries(CAR_PRICE).filter(([, c]) => c.lvl === l).map(([id]) => SPEC[id].name), ...BIZ.filter((b) => b.lvl === l).map((b) => b.name), ...RACES.filter((r) => r.lvl === l).map((r) => 'гонка «' + r.name + '»')]; g.audio.sfx('level'); this.banner(`Уровень ${l}`, open.length ? 'Открыто: ' + open.slice(0, 3).join(', ') : rankName(l), 'star'); platform.score(g.save.xp);
  }
  hurt() { this.hurtK = 1; }
  wanted(n: number) { const w = this.$.want; show(w, n > 0); [...w.children].forEach((c, i) => c.classList.toggle('on', i < n)); }
  arrest(k: number) { show(this.$.arr, k > 0.02); css(this.$.arB, 'width', `${Math.round(k * 100)}%`); }
  progress(k: number, label: string) { show(this.$.prog, k > 0); if (k > 0) { text(this.$.prL, label); css(this.$.prB, 'width', `${Math.round(k * 100)}%`); } }
  say(name: string, t: string, color: string) { text2(this.$.sub, `<b style="color:${color}">${esc(name)}</b>${esc(t)}`); show(this.$.sub, true); this.subUntil = this.t + 2.2 + t.length * 0.055; }
  radio(name: string, title: string) { text2(this.$.rad, `${ic(title ? 'music' : 'mute', 22)}<span><b>${esc(name)}</b>${esc(title)}</span>`); show(this.$.rad, true); this.radUntil = this.t + 3.6; }
  sms(from: string, t: string) {
    const color = SMS_COLOR[from] ?? '#25c2b7'; this.log.unshift({ from, text: t, color, t: Date.now() }); this.log.length = Math.min(this.log.length, 24); this.g.audio.sfx('sms'); this.root.querySelector('.sms')?.remove(); const e = el('button', 'sms', `<span class="tile" style="--t:${color}">${ic('chat', 21)}</span><span><b>${esc(from)}</b>${esc(t)}</span>`); const off = () => e.remove(); e.addEventListener('click', off); this.root.insertBefore(e, this.fx.black); setTimeout(off, 5200 + t.length * 45);
  }
  fade(k: number): Promise<void> { this.fx.black.style.opacity = String(k); this.fx.black.classList.toggle('on', k > 0); return wait(270); }

  // ── Диалоги и вопросы ─────────────────────────────────────────────────
  async dialog(name: string, role: string, lines: string[], color: string, look: Look) { await this.talk(name, role, color, look, async (say) => { for (const l of lines) await say(l); }); }
  /** Разговор в одном окне: реплики и ответы на выбор. Камера всё время у собеседника, если он рядом. */
  async talk(name: string, role: string, color: string, look: Look, run: (say: (t: string) => Promise<void>, ask: (q: string, a: string[]) => Promise<number>) => Promise<void>) {
    this.dlg = true; this.close(); const g = this.g, e = el('div', 'dlg', `<img alt="" src="${this.pics.face(look, color)}"><b>${esc(name)}<small>${esc(role)}</small></b><p></p><i>Дальше</i>`); e.style.setProperty('--c', color); this.root.insertBefore(e, this.fx.black); this.root.classList.add('talk'); const p = e.querySelector('p')!, npc = g.places.npcs.find((n) => n.name === name), near = npc && Math.hypot(npc.x - g.px, npc.z - g.pz) < 9 && !g.player.car;
    if (near) { const a = Math.atan2(g.px - npc!.x, g.pz - npc!.z); g.cam.cine = portrait(g, npc!.x, npc!.y + (look.sex ? 1.5 : 1.58), npc!.z, a, 1.75); g.player.yaw = a + Math.PI; }
    try { await run((t) => this.line(p, e, t), (q, a) => this.choose(p, e, q, a)); } finally { e.remove(); this.root.classList.remove('talk'); this.dlg = false; if (near) { g.cam.cine = null; g.cam.snap(); } }
  }
  /** Вопрос собеседника с ответами на выбор; возвращает номер ответа. */
  private choose(p: HTMLElement, box: HTMLElement, q: string, a: string[]) {
    return new Promise<number>((done) => {
      const A = el('div', 'ans', a.map((t, i) => `<button class="btn" data-i="${i}">${esc(t)}</button>`).join('')); box.classList.add('q'); box.append(A); p.textContent = q; this.g.audio.sfx('talk');
      const end = (i: number) => { removeEventListener('keydown', key, true); A.remove(); box.classList.remove('q'); this.g.audio.sfx('click'); done(i); }, key = (ev: KeyboardEvent) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(ev.code); if (i >= 0 && i < a.length) { ev.preventDefault(); ev.stopPropagation(); end(i); } };
      A.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) { ev.stopPropagation(); end(Number(b.dataset.i)); } }); addEventListener('keydown', key, true);
    });
  }
  /** Приём на работу: собеседование, запись в трудовую книжку и сразу смена. */
  async interview(id: JobId) {
    const g = this.g, c = bossOf(id), Q = QUIZ[id], back = !!g.save.jobs[id], n = g.places.npc(JOB[id].boss); n.said = 1e9;
    try {
      await this.talk(c.name, c.role, c.color, c.look, async (say, ask) => {
        if (back || !Q) { await say('С возвращением! Форма на месте, разряд мы помним.'); return; } await say(Q.hi); const left = Q.a.map((_, i) => i);
        for (;;) { const i = left[await ask(Q.q, left.map((k) => Q.a[k][0]))]; await say(Q.a[i][1]); if (i === Q.ok) return; left.splice(left.indexOf(i), 1); }
      });
    } finally { n.said = 0; }
    const r = g.act({ t: 'hire', job: id }, true); if (!r.ok) { this.toast(r.err ?? 'Не получилось', 'bad', 'alert'); return; } if (await hired(this, id, r.rub ?? 0)) g.jobs.start(id);
  }
  private line(p: HTMLElement, box: HTMLElement, s: string) {
    return new Promise<void>((done) => { let i = 0, over = false; this.g.audio.sfx('talk'); const T = setInterval(() => { i += 2; p.textContent = s.slice(0, i); if (i % 26 === 0) this.g.audio.sfx('talk', 0.7); if (i >= s.length) { clearInterval(T); over = true; } }, 28); const next = (ev: Event) => { if (ev instanceof KeyboardEvent && !['Space', 'Enter', 'KeyE'].includes(ev.code)) return; ev.preventDefault(); ev.stopPropagation(); if (!over) { clearInterval(T); p.textContent = s; over = true; return; } box.removeEventListener('click', next); removeEventListener('keydown', next, true); this.g.audio.sfx('click'); done(); }; box.addEventListener('click', next); addEventListener('keydown', next, true); });
  }
  /** Окно посреди экрана; возвращает номер нажатой кнопки. */
  box(html: string, buttons: { t: string; c?: string; off?: boolean }[]): Promise<number> {
    this.modals++; return new Promise((res) => { const s = el('div', 'scrim'), e = el('div', 'modal', `${html}<div class="act">${buttons.map((b, i) => `<button class="btn ${b.c ?? ''}" data-i="${i}"${b.off ? ' disabled' : ''}>${b.t}</button>`).join('')}</div>`); s.append(e); this.root.insertBefore(s, this.fx.black); s.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (!b) return; this.g.audio.sfx('click'); s.remove(); this.modals--; res(Number(b.dataset.i)); }); e.querySelector<HTMLElement>('.btn:last-child')?.focus({ preventScroll: true }); });
  }
  async ask(title: string, body: string, yes: string, no = 'Отмена'): Promise<boolean> { return (await this.box(`<h2>${esc(title)}</h2>${body ? `<p class="txt">${esc(body)}</p>` : ''}`, [{ t: esc(no) }, { t: esc(yes), c: 'go' }])) === 1; }
  shift(j: JobDef, n: number, sum: number) {
    const g = this.g, names: Record<string, [string, string, string]> = { loader: ['ящик', 'ящика', 'ящиков'], courier: ['заказ', 'заказа', 'заказов'], fisher: ['рыба', 'рыбы', 'рыб'], taxi: ['поездка', 'поездки', 'поездок'], mech: ['ремонт', 'ремонта', 'ремонтов'], fire: ['пожар', 'пожара', 'пожаров'], bus: ['остановка', 'остановки', 'остановок'], medic: ['вызов', 'вызова', 'вызовов'], trucker: ['рейс', 'рейса', 'рейсов'], police: ['протокол', 'протокола', 'протоколов'] }, w = names[j.id]; const what = `${count(n, w[0], w[1], w[2])}${sum ? `, ${rub(sum)}` : ''}`; if (this.modal || g.fading || g.player.busy || g.police.stars || !sum) { this.toast(`Смена окончена: ${what}`, 'good', j.icon); return; }
    const cap = Math.min(sum, 3000 + levelOf(g.save.xp).lvl * 700); void this.box(`<h2>Смена окончена</h2><p class="txt">${esc(j.name)}: ${count(n, w[0], w[1], w[2])}</p><div class="gets"><span>${rub(sum)}</span></div>`, this.canAds ? [{ t: 'Готово' }, { t: `${ic('ad', 18)}Ещё ${rub(cap)} за ролик`, c: 'sun' }] : [{ t: 'Готово', c: 'go' }]).then((i) => { if (i === 1) void this.watch('double', cap); });
  }
  /** Таблица гонки с друзьями: кто уже на финише, кто ещё едет. */
  private rcs: { l: Racer[]; me: Racer } | null = null;
  raceMates() { const e = this.root.querySelector('.rtab'); if (e && this.rcs) e.innerHTML = this.rtab(); }
  private rtab() { const S = this.g.net.social, q = this.rcs!, L = [q.me, ...q.l].sort((a, b) => (a.off ? 1e9 : a.place || 1e6 - a.k) - (b.off ? 1e9 : b.place || 1e6 - b.k)); return L.map((x) => `<div style="--c:${S.color(x.id)}"><i>${x.off ? '—' : x.place || '…'}</i><b>${esc(x.name)}</b><span>${x.off ? 'сход с дистанции' : x.place ? lap(x.ms) : 'ещё едет'}</span></div>`).join(''); }
  async raceEnd(R: RaceDef, place: number, tm: number, rec: boolean, r: Result | null, crew: Racer[] | null = null): Promise<boolean> {
    this.rcs = crew ? { l: crew, me: { id: this.g.net.social.pid, name: this.g.save.name, k: 0, place, ms: tm, off: !place } } : null;
    const T = place === 0 ? 'Сход с дистанции' : place === 1 ? 'Победа!' : `${place}-е место`, i = await this.box(`<h2>${T}</h2><p class="txt">${esc(R.name)}. ${place ? (R.kind === 'drift' ? `${num(tm)} очков` : `Время ${lap(tm)}`) : 'Ничего страшного, трасса никуда не денется.'}${rec ? ' <b>Личный рекорд!</b>' : ''}</p>${r ? `<div class="gets">${this.gets(r)}</div>` : ''}${crew ? `<div class="rtab">${this.rtab()}</div>` : ''}`, [{ t: `Ещё раз за ${rub(R.fee)}` }, { t: 'Готово', c: 'go' }]); return i === 0;
  }

  // ── Реклама и покупки ─────────────────────────────────────────────────
  /** Есть ли что предложить: ролики и касса зависят от площадки, а в онлайне ещё и от сервера. */
  get canAds() { return (platform.realAds || __DEMO__) && (!this.g.net.online || this.g.net.can.ads); }
  get canBuy() { const n = this.g.net; return platform.store ? platform.realPay && (!n.online || !!n.can.play) : n.online ? n.can.shop : platform.realPay || __DEMO__; }
  /** Почта для чека: её требует закон, на сервере она не хранится. */
  async askMail(was: string): Promise<string> {
    let v = was; const p = this.box(`<h2>Почта для чека</h2><p class="txt">На неё придёт чек об оплате. В игре адрес не сохраняется.</p><input type="email" value="${esc(v)}" placeholder="name@mail.ru" autocomplete="email" style="margin-top:12px">`, [{ t: 'Отмена' }, { t: 'Дальше', c: 'go' }]), i = this.root.querySelector<HTMLInputElement>('.modal input[type=email]')!; i.addEventListener('input', () => { v = i.value.trim(); }); return (await p) === 1 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : '';
  }
  async watch(kind: 'cash' | 'double', sum?: number): Promise<boolean> {
    const g = this.g; if (this.adOpen) return false; this.adOpen = true; g.audio.suspend(true); let ok = false; try { ok = await platform.rewarded(); } catch { ok = false; } finally { this.adOpen = false; g.audio.suspend(document.hidden); }
    if (!ok) { this.toast('Ролик не досмотрен или сейчас недоступен', 'info', 'ad'); return false; } return g.act({ t: 'ad', kind, sum }).ok;
  }
  /** Окно оплаты ЮKassa: открываем новой вкладкой по нажатию, иначе браузер её заблокирует. */
  private payBox: HTMLElement | null = null;
  async pay(url: string) { this.closePay(); if (!/^https:\/\//.test(url) && !(/^http:\/\//.test(url) && location.protocol === 'http:')) return; this.modals++; const s = (this.payBox = el('div', 'scrim', `<div class="modal"><h2>Оплата</h2><p class="txt">Откроется защищённая страница ЮKassa. Вернись сюда после оплаты: жемчуг придёт сам.</p><div class="act"><button class="btn" data-x>Отмена</button><a class="btn go" href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="pointer-events:auto;text-decoration:none">Перейти к оплате</a></div></div>`)); this.root.insertBefore(s, this.fx.black); s.querySelector('[data-x]')!.addEventListener('click', () => { this.closePay(); this.g.net.cancelPay(); }); }
  closePay() { if (!this.payBox) return; this.payBox.remove(); this.payBox = null; this.modals--; }
  private buying = false;
  async buy(sku: string): Promise<boolean> {
    const g = this.g, N = g.net, on = N.online, shop = platform.store; if (this.buying) return false; this.buying = true;
    try {
      const r = on && !shop ? await N.pay(sku) : await platform.buy(sku, on ? N.can.play : 'local'); if (!r.ok) { if (r.err) this.toast(r.err, 'info', 'wallet'); return false; } if (r.credited) return true;
      // в сборке для магазина деньги уже взял магазин, а в онлайне товар выдаёт сервер, когда проверит оплату
      if (on && shop) { if (!N.online) { this.toast('Оплата принята. Жемчуг придёт, когда вернётся связь', 'info', 'pearl'); return true; } const q = await N.claim(sku, r.token!); if (!q.ok) { this.toast(q.err ?? 'Оплата проверяется', 'info', 'wallet'); return false; } await r.done?.(); return true; }
      const ok = g.act({ t: 'iap', sku }).ok; await g.store.save(true); if (ok) await r.done?.(); return ok;
    } finally { this.buying = false; }
  }
  /** Выдать оплаченное, но не полученное: связь или игра могли закрыться между оплатой и выдачей. Чужую покупку не трогаем. */
  private settling = false;
  async settle() {
    const g = this.g, N = g.net; if (this.settling || this.buying) return; this.settling = true;
    try {
      for (const p of await platform.pending()) {
        const on = N.online; if (platform.store && p.acct && p.acct !== (on ? N.can.play : 'local')) continue;
        if (on) { if (platform.store && p.token && N.can.play && (await N.claim(p.sku, p.token)).ok) await p.done(); } else if (g.act({ t: 'iap', sku: p.sku }).ok) { await g.store.save(true); await p.done(); }
      }
    } finally { this.settling = false; }
  }
  private async demoAd(): Promise<boolean> { let n = 3; this.modals++; const s = el('div', 'scrim'), e = el('div', 'modal', `<h2>Рекламная пауза</h2><p class="txt">Это демо: вместо ролика рекламной сети — короткое ожидание.</p><div class="gets"><span class="disp">${n}</span></div>`); s.append(e); this.root.insertBefore(s, this.fx.black); while (n > 0) { e.querySelector('.disp')!.textContent = String(n--); await wait(800); } s.remove(); this.modals--; return true; }
  private async demoPay(sku: string): Promise<boolean> { void sku; return (await this.box('<h2>Тестовая покупка</h2><p class="txt">Это демо-версия: деньги не списываются, товар начислится сразу. В опубликованной игре здесь откроется касса магазина.</p>', [{ t: 'Отмена' }, { t: 'Получить', c: 'go' }])) === 1; }

  // ── Рыбалка, поездка, подсказки ───────────────────────────────────────
  fishing(o: { st: string; ten: number; pr: number; name: string } | null) {
    if (!o) { this.fishEl?.remove(); this.fishEl = null; this.reel = false; this.root.classList.remove('fishing'); return; } const g = this.g;
    if (!this.fishEl) { const e = (this.fishEl = el('div', 'fish', `<div class="fpr sh"><span></span><i class="bar"><i></i></i></div><div class="ftu"><i></i></div><button class="fbtn">${ic('fish', 30)}<span></span></button>`)); const b = e.querySelector<HTMLElement>('.fbtn')!; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* уже отпущен */ } b.classList.add('on'); this.reel = true; g.jobs.use(); }); const up = () => { b.classList.remove('on'); this.reel = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', (ev) => ev.preventDefault()); this.root.insertBefore(e, this.fx.black); this.root.classList.add('fishing'); }
    const e = this.fishEl, f = o.st === 'fight', [pr, tu, b] = [e.children[0] as HTMLElement, e.children[1] as HTMLElement, e.children[2] as HTMLElement]; show(pr, f); show(tu, f); b.classList.toggle('now', o.st === 'bite'); b.classList.toggle('calm', o.st === 'wait' || o.st === 'cast'); text(b.lastElementChild as HTMLElement, f ? 'Тяни' : o.st === 'bite' ? 'Подсекай!' : 'Смотать'); if (f) { css(tu.firstElementChild as HTMLElement, 'bottom', `${Math.round(clamp(o.ten, 0, 1) * 100)}%`); text(pr.firstElementChild as HTMLElement, 'Леска'); css(pr.querySelector<HTMLElement>('.bar > i')!, 'width', `${Math.round(clamp(o.pr, 0, 1) * 100)}%`); }
  }
  /** Большая кнопка справа внизу, которую держат: вода у пожарного. */
  grip(o: { icon: string; label: string; k?: number; color?: string } | null) {
    if (!o) { if (this.gripEl) { this.gripEl.remove(); this.gripEl = null; this.gripped = false; this.root.classList.remove('fishing'); } return; }
    if (!this.gripEl) { const e = (this.gripEl = el('div', 'fish', `<button class="fbtn grip"><i></i>${ic(o.icon, 32)}<span></span></button>`)), b = e.querySelector<HTMLElement>('.fbtn')!, set = (on: boolean) => { b.classList.toggle('on', on); this.gripped = on; }; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); this.g.audio.unlock(); try { b.setPointerCapture(ev.pointerId); } catch { /* уже отпущен */ } set(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false)); b.addEventListener('contextmenu', (ev) => ev.preventDefault()); this.root.insertBefore(e, this.fx.black); this.root.classList.add('fishing'); }
    const b = this.gripEl.firstElementChild as HTMLElement; text(b.lastElementChild as HTMLElement, o.label); css(b, '--q', `${Math.round(clamp(o.k ?? 1, 0, 1) * 100)}%`); if (o.color) css(b, '--c', o.color);
  }
  /** Мини-игра на ловкость: 0 — не вышло, иначе чистота работы до 1. */
  skill(o: SkillOpts) { return skill(this, o); }
  /** Пока открыт полноэкранный помощник, управление и кнопки мира отключены. */
  block(on: boolean) { this.modals += on ? 1 : -1; }
  ride(on: boolean) { this.hideHud(on); this.root.querySelector('.skip')?.remove(); if (on) { const b = el('button', 'skip sh', 'Сойти с колеса'); b.addEventListener('click', () => this.g.places.endRide()); this.root.insertBefore(b, this.fx.black); } }
  /** Первые секунды игры: показываем, где ходьба, а где камера. */
  teach() { if (!this.touchSeen || this.hints.length) return; this.moved = 0; for (const [c, t] of [['l', 'Идти'], ['r', 'Осмотреться']]) { const e = el('div', 'hint sh ' + c, `<i></i><span>${t}</span>`); this.root.insertBefore(e, this.fx.black); this.hints.push(e); } }

  // ── Чат ───────────────────────────────────────────────────────────────
  openChat(team = this.chatTeam) {
    const g = this.g; if (!g.net.online) { if (ONLINE) this.open('servers'); return; } if (this.chatEl) { this.closeChat(); return; } this.chatTeam = team && g.net.social.team.length > 0; const e = (this.chatEl = el('div', 'chat', `<div class="ctabs"></div><div class="clog"></div><div class="cph">${PHRASES.map((p) => `<button class="chip">${p}</button>`).join('')}</div><form class="cin"><input type="text" maxlength="120" placeholder="Сообщение" autocomplete="off" enterkeyhint="send"><button class="btn go s" aria-label="Отправить">${ic('send', 18)}</button><button type="button" class="btn s" data-x aria-label="Закрыть">${ic('x', 18)}</button></form>`)); this.root.insertBefore(e, this.fx.black); this.drawChat();
    const inp = e.querySelector('input')!, say = (t: string) => { if (t) g.net.chat(t, this.chatTeam && g.net.social.team.length > 0); if (!this.touchSeen) this.closeChat(); }; e.querySelector('form')!.addEventListener('submit', (ev) => { ev.preventDefault(); const t = inp.value.trim(); inp.value = ''; say(t); }); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') this.closeChat(); });
    e.querySelector('.cph')!.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest('button'); if (b) say(b.textContent ?? ''); }); e.querySelector('.ctabs')!.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (!b) return; if (b.dataset.c === 'none') { this.closeChat(); this.open('team'); return; } this.chatTeam = b.dataset.c === '1'; g.audio.sfx('click'); this.drawChat(); });
    e.querySelector('[data-x]')!.addEventListener('click', () => this.closeChat()); if (!this.touchSeen) setTimeout(() => inp.focus(), 30);
  }
  private closeChat() { this.chatEl?.remove(); this.chatEl = null; }
  private drawChat() {
    const e = this.chatEl, l = e?.querySelector('.clog'); if (!e || !l) return; const g = this.g, S = g.net.social, T = S.team.length > 0, on = this.chatTeam && T; e.querySelector('.ctabs')!.innerHTML = `<button class="${on ? '' : 'on'}" data-c="0">${ic('chat', 16)}${esc(S.room?.name ?? 'Сервер')}</button><button class="${on ? 'on' : ''}" data-c="${T ? 1 : 'none'}">${ic('users', 16)}${T ? 'Команда' : 'Собрать команду'}</button>`; e.classList.toggle('tmc', on);
    l.innerHTML = g.net.log.filter((m) => (on ? m.team : !m.team)).map((m) => (m.sys ? `<p class="sys">${esc(m.text)}</p>` : `<p><b style="color:${m.color}">${esc(m.name)}</b> ${esc(m.text)}</p>`)).join('') || `<p class="sys">${on ? 'Это сообщения только для команды.' : 'Напиши первым — город услышит.'}</p>`; l.scrollTop = 1e6;
  }
  chatLine(m: { name: string; text: string; sys?: boolean; color: string; team?: boolean }) { this.drawChat(); if (this.chatEl) return; const e = el('p', m.team ? 'tmc' : '', m.sys ? `<b style="color:var(--sun)">${esc(m.text)}</b>` : `${m.team ? ic('users', 13) : ''}<b style="color:${m.color}">${esc(m.name)}</b> ${esc(m.text)}`); this.$.feed.append(e); this.feed.push({ e, until: this.t + (m.team ? 11 : 7) }); while (this.feed.length > 4) this.feed.shift()!.e.remove(); }

  // ── Приглашения ───────────────────────────────────────────────────────
  /** Карточка с вопросом поверх игры: игра идёт дальше. true и false — ответ, null — время вышло. */
  card(o: CardOpts): Promise<boolean | null> { return new Promise((done) => { const i = this.cards.findIndex((c) => c.key === o.key); if (i >= 0) this.cards.splice(i, 1)[0].done(null); if (this.cardOn?.key === o.key) this.cardEnd(null); this.cards.push({ ...o, done, left: o.ttl, e: null }); }); }
  private cardEnd(v: boolean | null) { const c = this.cardOn; if (!c) return; this.cardOn = null; const e = c.e!; e.classList.add('out'); setTimeout(() => e.remove(), 220); if (v !== null) this.g.audio.sfx(v ? 'ok' : 'click'); c.done(v); }
  private ask1(dt: number) {
    const g = this.g; for (let i = this.cards.length - 1; i >= 0; i--) if ((this.cards[i].left -= dt) <= 0) this.cards.splice(i, 1)[0].done(null);
    const c = this.cardOn; if (c) { c.left -= dt; css(c.e!.querySelector<HTMLElement>('.cd')!, 'transform', `scaleX(${clamp(c.left / c.ttl, 0, 1).toFixed(3)})`); if (c.left <= 0) this.cardEnd(null); return; }
    if (!this.cards.length || !g.started || this.hold || this.dlg || this.modals || g.fading || g.heist.on || g.races.active) return; const n = (this.cardOn = this.cards.shift()!), k = this.touchSeen ? ['', ''] : ['<kbd>Y</kbd>', '<kbd>N</kbd>'];
    const e = (n.e = el('div', 'askc', `${n.look ? `<img src="${this.pics.face(n.look, n.color)}" alt="">` : `<span class="tile" style="--t:${n.color}">${ic(n.icon ?? 'users', 28)}</span>`}<div><b>${esc(n.title)}</b><small>${esc(n.text)}</small></div><span class="acs"><button class="btn s" data-v="0">${k[1]}${esc(n.no)}</button><button class="btn s go" data-v="1">${k[0]}${esc(n.yes)}</button></span><i class="cd"></i>`)); e.style.setProperty('--c', n.color); e.setAttribute('role', 'alertdialog'); e.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-v]'); if (b && this.cardOn === n) this.cardEnd(b.dataset.v === '1'); }); this.root.insertBefore(e, this.fx.black); g.audio.sfx('sms');
  }

  // ── Окна ──────────────────────────────────────────────────────────────
  open(id: string, arg = '') {
    const g = this.g; if (this.dlg || this.hold || g.fading || this.modals) return; if (g.races.active && id !== 'settings' && id !== 'phone') { this.toast('Сначала закончи гонку', 'info', 'flag'); return; } const make = panels[id]; if (!make) return; const s = make(this, arg); if (s) this.present(s);
  }
  /** Открывает окно поверх заставки, где обычные окна запрещены. */
  reopen(id: string) { const h = this.hold; this.hold = 0; this.open(id); this.hold = h; }
  openJob(id: JobId) { this.open('job', id); } openFuel() { this.open('fuel'); } openFood(t: string) { this.open('food', t); } openFish() { this.open('fish'); } openHome(id: string) { this.open('homes', id); } openBiz(id: string) { this.open('bizs', id); }
  present(s: Sheet) {
    this.close(true); this.sh = s; const g = this.g, sc = (this.scrim = el('div', 'scrim' + (s.side ? ' clear' : ''))), e = (this.shEl = el('div', `sheet${s.big ? ' big' : ''}${s.side ? ' side' : ''}`)); e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', s.title); sc.append(e); this.root.insertBefore(sc, this.fx.black); this.hideHud(!!s.side || !!s.big || !g.started); g.audio.sfx('open'); g.audio.unlock();
    sc.addEventListener('click', (ev) => { if (ev.target === sc && !s.side) this.close(); });
    e.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b || (b as HTMLButtonElement).disabled) return; const [a, ...r] = b.dataset.a!.split(':'), arg = r.join(':'); if (a === 'close') { this.close(); return; } if (a === 'back') { g.audio.sfx('close'); if (s.back) s.back(); else this.close(); return; } if (a === 'open') { const [p, q] = arg.split('|'); if (g.started) this.open(p, q ?? ''); else this.reopen(p); return; } g.audio.sfx('click', 0.8); s.acts?.[a]?.(arg, b); });
    e.addEventListener('input', (ev) => { const i = ev.target as HTMLInputElement, a = i.dataset.i; if (a) s.input?.[a]?.(i.value, i); }); e.addEventListener('focusout', () => setTimeout(() => { if (this.stale && this.sh === s) this.refresh(); }, 400));
    this.paint(true); s.opened?.(e);
  }
  /** Перерисовка открытого окна с сохранением прокрутки. Пока игрок печатает, окно не трогаем. */
  refresh() { if (!this.sh || this.sh.live === false) return; if (this.shEl?.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement) { this.stale = true; return; } this.stale = false; this.paint(false); }
  repaint() { this.paint(false); }
  private paint(first: boolean) {
    const s = this.sh, e = this.shEl; if (!s || !e) return; const b0 = e.querySelector('.body'), top = b0?.scrollTop ?? 0, side = ['.track', '.tabs', '.cars'].map((k) => [k, e.querySelector(k)?.scrollLeft ?? 0] as const), S = this.g.save, foot = s.foot?.();
    if (s.big && !first) return; e.innerHTML = `${s.phone ? `<div class="pst"><span>${hm(this.g.gfx.env.hour)}</span><span>${this.g.net.online ? `${esc(this.g.net.social.room?.name ?? '')} ${ic('users', 15)}${num(this.g.net.count)}` : `${ic('cloud', 15)}офлайн`}</span></div>` : ''}<header>${s.back ? `<button class="ib" data-a="back" aria-label="Назад">${ic('left', 22)}</button>` : `<i class="flag" style="background:${FLAG[s.flag ?? 'K'] ?? FLAG.K}"></i>`}<h2>${esc(s.title)}</h2>${s.bal === false ? '' : `<div class="bal"><span>${rub(S.rub)}</span><span class="p">${ic('pearl', 14)}${num(S.pearl)}</span></div>`}${s.locked ? '' : `<button class="ib" data-a="close" aria-label="Закрыть">${ic('x', 21)}</button>`}</header>${s.big ? s.html() : `<div class="body">${s.html()}</div>`}${foot ? `<footer>${foot}</footer>` : ''}`;
    if (!first) { const b = e.querySelector('.body'); if (b) b.scrollTop = top; for (const [k, x] of side) { const t = e.querySelector(k); if (t) t.scrollLeft = x; } } for (const c of e.querySelectorAll<HTMLElement>('.tabs .chip.on')) { const T = c.parentElement!, a = T.getBoundingClientRect(), b = c.getBoundingClientRect(); if (b.left < a.left || b.right > a.right) T.scrollLeft += b.left - a.left - (a.width - b.width) / 2; } s.drawn?.(e, first);
  }
  close(swap = false) { const s = this.sh; if (!s) return; this.sh = null; this.scrim?.remove(); this.scrim = this.shEl = null; this.hideHud(!this.g.started); s.closed?.(); if (!swap) this.g.audio.sfx('close'); }
  closeAll() { this.close(true); this.closeChat(); this.root.querySelector('.emo')?.remove(); }
  /** Кнопка «Назад» телефона и Escape. Возвращает true, если было что закрыть. */
  back(): boolean { if (this.chatEl) { this.closeChat(); return true; } if (this.sh?.locked) return true; if (this.sh) { if (this.sh.back) this.sh.back(); else this.close(); return true; } if (this.dlg || this.modals || this.hold) return true; if (this.g.places?.riding) { this.g.places.endRide(); return true; } if (this.g.started) this.open('phone'); return false; }
  /** Прокладывает маршрут и закрывает окно. */
  goTo(poi: string) { const p = this.g.city.poi[poi]; if (!p) return; this.close(); this.g.waypoint(p.x, p.z, p.name, p.icon === 'eye' ? 'camera' : p.icon); this.toast(`Маршрут: ${p.name}`, 'info', 'pin'); }
  get coarse() { return this.touchSeen; }
}
type Cached = HTMLElement & { _t?: string };
/** Вопрос поверх игры: заявка в друзья, приглашение в команду или на гонку. */
export interface CardOpts { key: string; look?: Look; icon?: string; color: string; title: string; text: string; yes: string; no: string; /** сколько секунд ждём ответа */ ttl: number }
interface Ask extends CardOpts { done: (v: boolean | null) => void; left: number; e: HTMLElement | null }
const GET_OFF = { label: 'Выйти из машины' };
const text2 = (e: HTMLElement, html: string) => { const c = e as Cached; if (c._t !== html) { c._t = html; e.innerHTML = html; } };
import { TASKS } from '../../shared/catalog';
const TASK_N: Record<string, number> = Object.fromEntries(TASKS.map((t) => [t.id, t.n]));
/** Морские сигнальные флаги — значок каждого раздела. */
export const FLAG: Record<string, string> = {
  K: 'repeating-linear-gradient(45deg,#d63a2f 0 4px,#ffd23f 4px 8px)', C: 'repeating-linear-gradient(#25a79c 0 25%,#fff 25% 50%)', D: 'conic-gradient(from 45deg,#1d5a9e 25%,#d63a2f 25% 50%,#14181c 50% 75%,#ffd23f 75%)', E: 'linear-gradient(#ff5a3c 50%,#0f3a45 50%)', G: 'repeating-conic-gradient(#1d5a9e 0 25%,#fff 0 50%) 0 0/50% 50%', H: 'linear-gradient(90deg,#fff 50%,#25a79c 50%)', I: 'radial-gradient(circle,#14181c 0 5px,#ffd23f 5.5px)', J: 'linear-gradient(to bottom right,#25a79c 50%,#f4f1e8 50%)', L: 'conic-gradient(#14181c 25%,#ffd23f 25% 50%,#14181c 50% 75%,#ffd23f 75%)', O: 'linear-gradient(to top right,#ffd23f 50%,#d63a2f 50%)', P: 'linear-gradient(#fff,#fff) center/42% 42% no-repeat,#1d5a9e', R: 'linear-gradient(#ffd23f,#ffd23f) center/26% 100% no-repeat,linear-gradient(#ffd23f,#ffd23f) center/100% 26% no-repeat,#d63a2f', S: 'linear-gradient(#1d5a9e,#1d5a9e) center/46% 46% no-repeat,#fff', T: 'linear-gradient(45deg,transparent 44%,#d63a2f 44% 56%,transparent 56%),linear-gradient(-45deg,transparent 44%,#d63a2f 44% 56%,transparent 56%),#fff', U: 'conic-gradient(#fff 25%,#d63a2f 25% 50%,#fff 50% 75%,#d63a2f 75%)', W: 'linear-gradient(#d63a2f,#d63a2f) center/34% 34% no-repeat,linear-gradient(#fff,#fff) center/68% 68% no-repeat,#1d5a9e', X: 'conic-gradient(#25a79c 25%,#fff 25% 50%,#25a79c 50% 75%,#fff 75%)', F: 'linear-gradient(45deg,#fff 25%,#0000 25% 75%,#fff 75%),linear-gradient(-45deg,#fff 25%,#d63a2f 25% 75%,#fff 75%)',
};
void CLOTH; void HOMES; void pearls;
