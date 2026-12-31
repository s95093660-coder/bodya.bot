// Уличная часть воровской карьеры: карманы, чужие двери и машины, заказы Толи Кувалды, встреча со Шмелём и отдел полиции.
import { clamp, wrapPi } from '../core/math';
import { CAR_PRICE } from '../../shared/catalog';
import { COOL, NEED, PLACES, thiefRank, thiefTitle, TOOLS } from '../../shared/thief';
import type { Mode } from '../entities/rig';
import { platform } from '../platform/platform';
import { count } from '../ui/dom';
import { lootCard } from '../ui/heist';
import { mugshot } from '../ui/thief';
import { CAST } from './cast';
import { dismantle, respray } from './chop';
import { citizen } from './fleet';
import { PoiSign } from './fx';
import type { Game, Interact } from './game';
import type { Ped } from './peds';
import { sideView } from './stage';
import type { Vehicle } from './vehicle';

export const VIOLET = '#b06cff';
const REST = new Set<Mode>(['bench', 'sit', 'lie', 'dance', 'cheer', 'down']);
const pick = <T,>(a: readonly T[]): T => a[(Math.random() * a.length) | 0];
const CRY = ['Держите вора!', 'Руки! Руки убрал!', 'Ах ты… Полиция!', 'Это мой карман, вообще-то!'];
const LATE: Record<string, string> = { '': 'Стоп… А где мой кошелёк?!', p_phone: 'Эй! Где мой телефон?!', p_buds: 'А наушники где?..', p_watch: 'Часы! Кто взял часы с кукушкой?!', p_chain: 'Цепочка пропала!', p_ring: 'Кольцо! Моё кольцо!', p_fish: 'Кто-то украл мою воблу!', p_bank: 'Зарядка с котиками… Ну кому она понадобилась?!' };

export class Thief {
  readonly g: Game; /** Машина по заказу: стоит где-то в городе и ждёт. */ mark: Vehicle | null = null; busy = false; /** ближайшие двери, куда можно зайти */ doors: { i: number; d: number }[] = [];
  private rank = 0; private t = 0; private scan = 0; private ask = 40; private done = new WeakSet<Ped>(); private later: { p: Ped; t: number; id: string }[] = []; private rings: { v: Vehicle; t: number }[] = []; private signs: PoiSign[]; private den: PoiSign; private yard: PoiSign; private door: Interact; private called = false;
  constructor(g: Game) {
    this.g = g; const P = g.city.poi, L = g.places.list, sign = (icon: 'mask' | 'wrench' | 'home' | 'bag', x: number, y: number, z: number) => { const s = new PoiSign(icon, 'crime', x, y, z); s.spr.visible = false; g.gfx.scene.add(s.spr); return s; };
    this.den = sign('mask', P.shmel.x, P.shmel.y, P.shmel.z); this.yard = sign('wrench', P.chop.x, P.chop.y, P.chop.z); this.signs = [sign('home', 0, 0, 0), sign('bag', 0, 0, 0), sign('home', 0, 0, 0)];
    this.door = { x: 0, z: 0, y: 0, r: 1.9, label: '', icon: 'lock', pr: 0.1, run: () => { const d = this.doors[0]; if (d) void g.heist.enter(d.i); }, on: () => this.on && !!this.doors.length && this.doors[0].d < 1.9 && !g.jobs.active }; L.push(this.door);
    L.push({ x: P.chop.x, z: P.chop.z, y: P.chop.y, r: 7, label: 'Сдать машину', icon: 'wrench', car: true, foot: false, pr: 0.3, on: () => this.fits(g.player.car), run: () => void this.sell() });
    g.places.npc('shmel').talk = () => void this.meet(); g.places.npc('kuvalda').talk = () => this.tolya(); this.rank = thiefRank(g.save.thief); if (g.save.thief.in) g.act({ t: 'out', clean: false }, true);
  }
  get on() { return this.g.save.thief.on; }
  get r() { return thiefRank(this.g.save.thief); }
  /** Знает ли игрок, где искать Шмеля. */
  get known() { return this.on || this.called || this.g.save.story >= 5; }
  has(tool: string) { return this.g.save.thief.tools.includes(tool); }
  /** Преступление на улице: под маской приметы путаются. */
  heat(n: number, why: string) { this.g.police.add(n * (this.g.save.look.hat === 'mask_black' ? 0.6 : 1), why); }
  /** Сколько прохожих вокруг смотрят в нашу сторону. */
  private eyes(x: number, z: number, not: Ped | null, R = 13) { let n = 0; for (const p of this.g.peds.list) if (p !== not && p.st !== 'down' && Math.hypot(p.x - x, p.z - z) < R && Math.abs(wrapPi(Math.atan2(x - p.x, z - p.z) - p.yaw)) < 1.05) n++; return n; }

  update(dt: number) {
    const g = this.g, T = g.save.thief, r = this.r; this.t += dt; if (r !== this.rank) { if (r > this.rank && this.rank) this.promoted(r); this.rank = r; }
    if (!T.on && !this.called && g.started && g.save.story >= 3 && !g.jobs.active && !g.ui.modal && (this.ask -= dt) < 0) { this.called = true; g.ui.sms('Неизвестный', 'Видел тебя в городе. Руки быстрые, глаза внимательные. Надоест работать за копейки — загляни в гаражный кооператив «Гараж №17». Спроси Шмеля.'); }
    const cine = !!g.cam.cine, px = g.px, pz = g.pz; for (const s of [this.den, this.yard]) { if (this.known) s.update(this.t, Math.hypot(s.spr.position.x - px, s.spr.position.z - pz), cine); else s.spr.visible = false; }
    // двери рядом: ближайшая работает, остальные подсвечены значками
    if ((this.scan -= dt) < 0) { this.scan = 0.25; this.look(); } const near = this.doors[0]; if (near) near.d = Math.hypot(g.city.targets[near.i].x - px, g.city.targets[near.i].z - pz);
    for (let i = 0; i < 3; i++) { const d = this.doors.find((q) => g.city.targets[q.i].k === i), s = this.signs[i]; if (!d) { s.spr.visible = false; continue; } const q = g.city.targets[d.i]; s.spr.position.x = q.x; s.spr.position.z = q.z; s.base = g.city.ground.height(q.x, q.z) + 2.6; s.update(this.t, Math.max(3, Math.hypot(q.x - px, q.z - pz)), cine); }
    for (let i = this.later.length - 1; i >= 0; i--) { const e = this.later[i]; if ((e.t -= dt) > 0) continue; this.later.splice(i, 1); this.missed(e.p, e.id); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const e = this.rings[i], was = e.t; e.t -= dt; e.v.blink = 2; if (Math.floor(was / 1.5) !== Math.floor(e.t / 1.5)) g.audio.at('alarm', e.v.x, e.v.z, 0.8); if (e.t <= 0) { e.v.blink = 0; this.rings.splice(i, 1); } }
    this.order();
  }
  private look() {
    const g = this.g, T = g.save.thief, now = g.store.now(); this.doors.length = 0; if (!T.on || g.player.car || g.jobs.active) return; const r = this.r;
    g.city.targets.forEach((q, i) => { const d = Math.hypot(q.x - g.px, q.z - g.pz); if (d > 46 || r < PLACES[q.k].rank) return; const c = T.cool['h' + i]; if (c && now - c < COOL) return; this.doors.push({ i, d }); }); this.doors.sort((a, b) => a.d - b.d); const n = this.doors[0]; if (n) { const q = g.city.targets[n.i]; this.door.x = q.x; this.door.z = q.z; this.door.y = g.city.ground.height(q.x, q.z); this.door.label = q.k === 1 ? `Чёрный ход: ${q.name.toLowerCase()}` : `${q.name}: вскрыть дверь`; }
  }
  /** Все места, куда сейчас можно сунуться: для карты. */
  open() { const g = this.g; if (g.time - this.mapT > 2 || !this.mapL.length) { this.mapT = g.time; const T = g.save.thief, now = g.store.now(), r = this.r; this.mapL = g.city.targets.filter((q, i) => r >= PLACES[q.k].rank && !(T.cool['h' + i] && now - T.cool['h' + i] < COOL)); } return this.mapL; }
  private mapL: Game['city']['targets'] = []; private mapT = -9;
  /** Ближайшее место этого вида, где сейчас можно работать. */
  spot(k: number): { i: number; x: number; z: number; d: number } | null { const g = this.g, T = g.save.thief, now = g.store.now(); let b: { i: number; x: number; z: number; d: number } | null = null; g.city.targets.forEach((q, i) => { if (q.k !== k) return; const c = T.cool['h' + i]; if (c && now - c < COOL) return; const d = Math.hypot(q.x - g.px, q.z - g.pz); if (!b || d < b.d) b = { i, x: q.x, z: q.z, d }; }); return b; }
  private promoted(r: number) {
    const g = this.g, open = [r === NEED.house ? 'дачи' : '', r === NEED.order ? 'машины по заказу' : '', r === NEED.shop ? 'магазины' : '', r === NEED.cottage ? 'коттеджи' : '', ...TOOLS.filter((t) => t.rank === r).map((t) => t.name.toLowerCase())].filter(Boolean); g.audio.sfx('level'); g.ui.banner(thiefTitle(r), open.length ? `Воровской ранг ${r}. Открыто: ${open.slice(0, 3).join(', ')}` : `Воровской ранг ${r}. Шмель платит больше`, 'mask');
  }

  // ── Карманы ───────────────────────────────────────────────────────────────
  /** Кого можно обчистить: прохожий прямо перед нами и смотрит в другую сторону. */
  pocket(): Interact | null {
    const g = this.g, P = g.player; if (!this.on || this.busy || P.prop || g.jobs.active || g.police.stars) return null; let b: Ped | null = null, bd = 1.6;
    for (const p of g.peds.list) { if (this.done.has(p) || (p.st !== 'walk' && p.st !== 'idle') || REST.has(p.mode) || Math.abs(p.y - P.y) > 1) continue; const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d < bd && Math.abs(wrapPi(a - P.yaw)) < 1.2 && Math.abs(wrapPi(p.yaw - a)) < (p.mode === 'phone' ? 2.1 : 1.3)) { bd = d; b = p; } }
    const q = b; return q ? { x: q.x, z: q.z, y: q.y, r: 2, label: 'Обчистить карман', icon: 'hand', run: () => void this.pick(q) } : null;
  }
  private async pick(p: Ped) {
    const g = this.g, P = g.player, r = this.r, was = { st: p.st, mode: p.mode, t: p.t }; if (this.busy || P.busy) return; this.busy = true; this.done.add(p); p.st = 'idle'; p.t = 90; p.v = 0; if (p.mode === 'free') p.mode = p.h.mode = 'phone';
    const a = p.yaw, s = Math.sin(a), c = Math.cos(a); let x = p.x - s * 0.56 + c * 0.2, z = p.z - c * 0.56 - s * 0.2; if (!g.city.col.free(x, z, 0.24)) { x = P.x; z = P.z; } P.place(x, z, Math.atan2(p.x - x, p.z - z), g.W); P.busy = 'steal'; P.h.mode = 'work'; g.cam.cine = sideView(g, (p.x + x) / 2, p.y, (p.z + z) / 2, a, 2.15);
    const eyes = this.eyes(p.x, p.z, p), gl = g.save.look.acc === 'gloves', k = await g.ui.skill({ kind: 'pocket', title: 'Чужой карман', sub: eyes ? `Рядом смотрят: ${count(eyes, 'человек', 'человека', 'человек')}` : gl ? 'Перчатки помогают: рука не дрожит' : 'Никто не смотрит', color: VIOLET, rounds: r > 4 ? 3 : 2, miss: gl ? 3 : 2, zone: clamp(46 + (gl ? 9 : 0) - eyes * 2.5, 30, 60), speed: 160 + r * 7 });
    g.cam.cine = null; g.cam.snap(); this.busy = false; if (P.busy === 'steal') P.busy = null; if (P.h.mode === 'work') P.h.mode = 'free'; if (!g.peds.list.includes(p) || (p.st as string) === 'down') return;
    const q = k ? g.act({ t: 'steal' }, true) : null; if (q && !q.ok) { g.ui.toast(q.err || 'Не вышло', 'bad', 'hand'); p.st = was.st; p.mode = p.h.mode = was.mode; p.t = was.t; return; }
    if (q) { g.audio.sfx('grab'); platform.vibrate(20); lootCard(g.ui, q.loot ?? '', q.rub ?? 0); p.st = was.st; p.mode = p.h.mode = was.mode; p.t = Math.max(3, was.t); if (Math.random() < (gl ? 0.25 : 0.6)) this.later.push({ p, t: 4 + Math.random() * 5, id: q.loot ?? '' }); return; }
    p.mode = p.h.mode = 'free'; p.st = 'flee'; p.t = 7; p.path = []; p.yaw = a + Math.PI; g.audio.at('scream', p.x, p.z); g.ui.say('Прохожий', pick(CRY), '#ffb27a'); g.peds.scare(p.x, p.z, 9); platform.vibrate(60); this.heat(eyes ? 1 : 0.7, 'Прохожий зовёт полицию: держи вора!');
  }
  /** Хватился пропажи. Если вор ещё рядом, будет шум. */
  private missed(p: Ped, id: string) { const g = this.g; if (!g.peds.list.includes(p) || p.st === 'down' || p.st === 'flee') return; const d = Math.hypot(p.x - g.px, p.z - g.pz); if (d > 30) return; p.st = 'idle'; p.mode = p.h.mode = 'talk'; p.t = 5; p.path = []; p.yaw = Math.atan2(g.px - p.x, g.pz - p.z); g.ui.say('Прохожий', LATE[id] ?? LATE[''], '#ffb27a'); g.audio.at('huh', p.x, p.z); if (d < 15 && !g.player.car) this.heat(0.6, 'Потерпевший описал тебя патрулю'); }

  // ── Машины ────────────────────────────────────────────────────────────────
  /** Чужая машина на стоянке: замок, сигнализация, свидетели. */
  async hotwire(v: Vehicle) {
    const g = this.g, P = g.player; if (this.busy || P.busy) return; const price = CAR_PRICE[v.spec.id]?.price ?? 120000, hard = clamp(Math.log10(price / 38000) / 2.7, 0, 1), picks = this.has('picks'); this.busy = true; P.busy = 'steal'; P.h.mode = 'work'; const d = v.door(1); if (g.city.col.free(d.x, d.z, 0.28)) P.place(d.x, d.z, v.body.yaw - Math.PI / 2, g.W); g.cam.cine = sideView(g, d.x, P.y, d.z, v.body.yaw, 3.1, 1);
    const k = await g.ui.skill({ kind: 'lock', title: `${v.spec.name}: замок`, sub: picks ? 'Отмычки «Виртуоз» расширяют зелёную зону' : hard > 0.5 ? 'Дорогая машина: замок капризный' : 'Поймай язычок в зелёной зоне', color: VIOLET, rounds: 2 + Math.round(hard * 2), miss: 3, zone: (picks ? 58 : 47) - hard * 9, speed: 150 + hard * 75 });
    g.cam.cine = null; g.cam.snap(); this.busy = false; if (P.busy === 'steal') P.busy = null; if (P.h.mode === 'work') P.h.mode = 'free'; if (!g.vehicles.includes(v) || P.car || P.down > 0) return; const w = this.eyes(v.x, v.z, null, 24), cover = this.has('cover') ? 0.5 : 1;
    if (!k) { this.ring(v, 7); g.ui.toast('Сработала сигнализация', 'bad', 'siren'); this.heat((w ? 1 : 0.6) * cover, 'Кто-то ломает машину'); return; }
    if (w || v === this.mark || Math.random() < 0.35) { this.ring(v, v === this.mark ? 6 : 4); this.heat((v === this.mark ? (hard > 0.6 ? 2 : 1) : w ? 1 : 0.5) * cover, v === this.mark ? 'Хозяин хватился машины: патруль в пути' : 'Кто-то заметил угон'); } v.hot = true; g.enter(v);
  }
  private ring(v: Vehicle, t: number) { if (!this.rings.some((e) => e.v === v)) this.rings.push({ v, t }); this.g.audio.at('alarm', v.x, v.z); }
  /** Заказ Толи: ставим машину где-нибудь в городе, ведём к ней, потом на разборку. */
  private order() {
    const g = this.g, o = g.save.thief.ord, P = g.player, v = this.mark; if (!o) { if (v) { v.keep = false; if (P.car !== v && !v.hot) g.dropVehicle(v); this.mark = null; } return; }
    if (v && (v.hp <= 0 || !g.vehicles.includes(v))) { this.mark = null; if (g.act({ t: 'orderOff' }, true).ok) { g.ui.banner('Заказ сорван', 'Машина разбита. Толя найдёт другую работу', 'car', true); g.ui.objective(null); } return; }
    if (!v) { if (g.started && !g.fading) this.put(o.id); return; } if (g.jobs.active || g.races.active || g.places.trial || this.busy) return;
    const C = g.city.poi.chop, st = g.police.stars; if (P.car === v) { g.goal = { x: C.x, z: C.z, label: 'Разборка', icon: 'wrench', r: 6, color: VIOLET }; g.ui.objective({ icon: st ? 'siren' : 'car', title: st ? 'Сбрось хвост' : `${v.spec.name}: на разборку`, sub: st ? 'С мигалками Толя не откроет' : `Плата ${g.ui.rub(o.rub)}, за вмятины вычтут`, meter: { k: v.hp / 100, label: 'Кузов' } }); }
    else { g.goal = { x: v.x, z: v.z, label: v.spec.name, icon: 'car', r: 5, color: VIOLET }; g.ui.objective({ icon: 'mask', title: `Заказ: ${v.spec.name}`, sub: v.hot ? 'Вернись за руль' : `${g.city.roads.nearest(v.x, v.z).e.name}, номер ${v.vis.style.plate}` }); }
  }
  private put(id: string) {
    const g = this.g, C = g.city.poi.chop, L = g.city.parking; for (let k = 0; k < 400; k++) { const s = L[(Math.random() * L.length) | 0], d = Math.hypot(s.x - g.px, s.z - g.pz), wide = k > 250; if (d < (wide ? 60 : 240) || d > (wide ? 1400 : 820) || Math.hypot(s.x - C.x, s.z - C.z) < 190 || g.vehiclesNear(s.x, s.z, 4)) continue; const v = g.addVehicle(id, citizen(id), 'parked', s.x, s.z, s.yaw); v.keep = true; v.fuel = 0.7; this.mark = v; return; }
  }
  /** Берёт ли Толя машину, в которой мы сидим. */
  private fits(v: Vehicle | null) { return !!v && this.on && !this.busy && (v === this.mark || (this.r >= NEED.order && v.owned < 0 && v.role === 'parked' && !!CAR_PRICE[v.spec.id])); }
  private async sell() {
    const g = this.g, v = g.player.car; if (!v || !this.fits(v)) return; if (g.police.stars) { g.ui.say('Толя Кувалда', 'С хвостом? Проезжай, проезжай! Вернёшься, когда отстанут.', CAST.kuvalda.color); g.audio.sfx('deny'); return; }
    const job = v === this.mark, hp = Math.round(clamp(v.hp, 0, 100)), r = g.act(job ? { t: 'chop', hp } : { t: 'scrap', id: v.spec.id, hp }, true); if (!r.ok) { g.ui.toast(r.err || 'Не сейчас', 'bad', 'wrench'); return; }
    this.busy = true; if (job) { this.mark = null; v.keep = true; g.goal = null; g.ui.objective(null); } try { await (job ? respray(g, v) : dismantle(g, v)); } finally { this.busy = false; }
    g.audio.sfx('cash'); g.ui.reward(job ? 'Заказ сдан' : 'На запчасти', r, job ? (hp > 95 ? 'Ни царапины: заплатили полностью' : `Кузов ${hp}%: за вмятины вычли`) : `${v.spec.name} уехала по частям`); g.ui.say('Толя Кувалда', pick(job ? ['Красота. Родной хозяин не узнает.', 'Чисто сработал. Заходи ещё.', 'Вот это я понимаю — бережный угон.'] : ['На запчасти. Память останется, номер — нет.', 'Разберём, смажем, разложим по полочкам.', 'Хорошая была машина. Недолго.']), CAST.kuvalda.color);
  }

  // ── Люди ──────────────────────────────────────────────────────────────────
  private async meet() {
    const g = this.g, c = CAST.shmel, s = g.save; if (s.thief.on) { g.ui.open('thief'); return; } if (s.story < 3) { g.places.chat(g.places.npc('shmel')); return; } if (s.work === 'police') { g.ui.say(c.name, 'Погоны сначала сними. Потом поговорим.', c.color); g.audio.sfx('talk'); return; }
    let yes = false; await g.ui.talk(c.name, c.role, c.color, c.look, async (say, ask) => {
      await say('Тихо. Не оборачивайся. Да шучу, тут никого.'); await say('Я Шмель. Знаю, кому в этом городе нужны чужие вещи. И кто умеет их добывать.');
      for (;;) { const i = await ask('Хочешь ремесло, про которое не пишут в трудовой книжке?', ['Научи', 'А если поймают?', 'Не моё это']); if (i === 0) { yes = true; break; } if (i === 2) { await say('Уважаю. Дорогу сюда ты знаешь, а меня тут не было.'); break; } await say('Отберут всё, что в сумке, выпишут штраф и повесят судимость. В полицию с ней не возьмут, зато адвокат в центре занятости её снимет.'); }
      if (yes) { await say('Начни с карманов. Подойди к прохожему со спины и лови момент. Лица закрывай, свидетелей считай.'); await say('Добычу неси мне. Поднимешься в ранге — покажу дачи, магазины и познакомлю с Толей: он любит чужие машины.'); }
    });
    if (yes && g.act({ t: 'thief' }, true).ok) { g.audio.sfx('level'); g.ui.banner('Воровское дело', 'Первый ранг: новичок. Подойди к прохожему со спины', 'mask'); }
  }
  private tolya() { const g = this.g, n = g.places.npc('kuvalda'); if (!this.on || this.r < NEED.order) { g.places.chat(n); if (this.on) g.ui.toast(`Толя берёт с ранга ${NEED.order}: ${thiefTitle(NEED.order).toLowerCase()}`, 'info', 'wrench'); return; } g.ui.open('chop'); }

  /** Задержали с поличным: штраф, конфискация, судимость и снимок на память. */
  async busted(st: number, why: string, inFade?: () => void) {
    const g = this.g, P = g.player, T = g.save.thief, had = [...T.bag], ord = !!T.ord, look = g.save.look; g.jobs.stop(); let r = { rub: 0 } as { rub?: number };
    await g.fade(() => { inFade?.(); const v = P.car; g.forceOut(); if (v && v !== g.own) { if (v === this.mark) this.mark = null; g.dropVehicle(v); } g.police.clear(true); r = g.act({ t: 'bust', st }, true); const p = g.city.poi.police; g.teleport(p.x, p.z, p.yaw); P.busy = null; P.h.mode = 'free'; });
    if (this.mark && ord) { this.mark.keep = false; if (!this.mark.hot) g.dropVehicle(this.mark); this.mark = null; } g.goal = null; g.ui.objective(null); const i = await mugshot(g.ui, { look, why, fine: -(r.rub ?? 0), had, ord, rec: g.save.thief.rec }); if (i === 1) { const p = g.city.poi.work; g.waypoint(p.x, p.z, 'Адвокат в центре занятости', 'doc'); } void g.ad();
  }
  /** Есть ли с чем взять: сумка с добычей, заказ или чужая машина под нами. */
  get guilty() { const T = this.g.save.thief; return T.bag.length > 0 || !!T.ord || !!this.g.player.car?.hot; }
}
