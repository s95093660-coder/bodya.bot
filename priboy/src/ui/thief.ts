// Окна воровской карьеры: стол Шмеля (скупка, дела, инструмент, ранг), заказы Толи Кувалды и снимок из отдела.
import * as THREE from 'three';
import { dayOf } from '../../shared/economy';
import { capacity, fencePrice, hot, lawyerCost, LOOT_BY, NEED, orders, PLACES, scrapPay, thiefTitle, THIEF_TITLES, TOOLS, weight, type LootCat } from '../../shared/thief';
import { CLOTH, type Look } from '../../shared/wardrobe';
import { SPEC } from '../entities/carspec';
import { CarVisual } from '../entities/carvisual';
import { CAST } from '../game/cast';
import { citizen } from '../game/fleet';
import { ink, prop } from '../game/stage';
import type { View } from '../game/studio';
import type { MeshBuilder } from '../world/builder';
import { KIND } from '../world/materials';
import { bar, dist, esc, ic, num, rub } from './dom';
import { lootPic } from './heist';
import { btn, row, tile, type Sheet } from './panels';
import type { UI } from './ui';

const V = '#b06cff', FULL: View = { h: 0.95, d: 5.1 };
const CAT: Record<LootCat, string> = { tech: 'техника', art: 'искусство', gem: 'украшения', shop: 'товар из магазинов', misc: 'мелочи' };
const kg = (n: number) => n.toFixed(n < 9.95 ? 1 : 0).replace('.', ',');

/** Стол Шмеля: раскрытый кейс, лампа, слитки, ваза, сейф, телевизор и картина с закатом. */
function stash(b: MeshBuilder) {
  const M = KIND.matte, W = (c: string) => b.set({ layer: 'wood', kind: M, color: c, seed: 0, sway: 0 });
  const crate = (x: number, z: number, w: number, h: number, a: string, c: string) => { W(c); b.box(x, 0.01, z, w * 0.95, h - 0.02, w * 0.95); for (let i = 0; i < 4; i++) { W(i % 2 ? a : c); const y = h * (0.02 + i * 0.25); for (const s of [-1, 1]) { b.box(x, y, z + (s * w) / 2, w, h * 0.21, 0.03); b.box(x + (s * w) / 2, y, z, 0.03, h * 0.21, w); } } W(a); for (const s of [-1, 1]) for (const e of [-1, 1]) b.box(x + s * w * 0.47, 0, z + e * w * 0.47, 0.07, h, 0.07); };
  crate(-0.86, -0.05, 0.62, 0.74, '#b98f5e', '#8a6844'); crate(0.86, -0.05, 0.62, 0.74, '#b98f5e', '#8a6844'); W('#a97c4d'); b.box(0, 0.74, -0.05, 2.46, 0.05, 0.84, 0, { bottom: true });
  // скатерть со складками
  ink(b, '#5a3391', M); b.box(0, 0.79, -0.04, 1.62, 0.012, 0.88); for (let i = 0; i < 18; i++) { const x = -0.81 + i * 0.09, e = x + 0.09, d = (k: number) => 0.4 + Math.sin(k * 1.9) * 0.012, l = (k: number) => 0.5 - Math.abs(k - 9) * 0.012; b.quad([x, l(i), d(i) + 0.02], [e, l(i + 1), d(i + 1) + 0.02], [e, 0.802, 0.402], [x, 0.802, 0.402], 0, 0, 1, 1, i % 2 ? 0.8 : 1.08, 1); }
  // кейс с деньгами
  ink(b, '#c9d2d6'); b.box(0.02, 0.8, 0.06, 0.66, 0.1, 0.42); ink(b, '#2b1840', M); b.box(0.02, 0.895, 0.06, 0.6, 0.01, 0.36); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -0.195 + i * 0.143, z = -0.02 + j * 0.165, h = 0.07 + ((i + j) % 2) * 0.03; ink(b, i % 2 ? '#3f9b7c' : '#4fae8c', M); b.box(x, 0.9, z, 0.13, h, 0.15); ink(b, '#f3efe4', M); b.box(x, 0.9, z, 0.045, h + 0.004, 0.154); }
  { const h = -0.155, y = 0.9, z2 = -0.3, y2 = 1.29; ink(b, '#5a3391', M); b.quad([-0.28, y + 0.01, h + 0.012], [0.32, y + 0.01, h + 0.012], [0.32, y2 - 0.03, z2 + 0.022], [-0.28, y2 - 0.03, z2 + 0.022], 0, 0, 1, 1, 0.75, 1.1); ink(b, '#c9d2d6'); b.quad([0.35, y, h], [-0.31, y, h], [-0.31, y2, z2], [0.35, y2, z2]); for (const s of [-0.295, 0.335]) b.beam([s, y, h], [s, y2, z2], 0.03); b.beam([-0.31, y2, z2], [0.35, y2, z2], 0.03); }
  // лампа
  ink(b, '#22303a'); b.cyl(-0.86, 0.79, 0.06, 0.12, 0.1, 0.03, 16, { cap: true }); b.beam([-0.86, 0.8, 0.06], [-0.94, 1.18, -0.02], 0.022); b.beam([-0.94, 1.18, -0.02], [-0.7, 1.42, 0.06], 0.022); ink(b, '#ff5a3c'); b.cyl(-0.68, 1.3, 0.07, 0.15, 0.055, 0.15, 18, { cap: true }); b.set({ layer: 'white', kind: KIND.lamp, color: '#ffe2a8' }); b.blob(-0.68, 1.295, 0.07, 0.07, 0.055, 0.07, 10, 6);
  // слитки, шкатулка, ваза
  ink(b, '#f0b63c'); for (const [x, y, z, r] of [[0.52, 0.8, 0.14, 0.1], [0.52, 0.8, 0.27, 0.1], [0.53, 0.858, 0.205, 0.3]]) b.box(x, y, z, 0.24, 0.056, 0.1, r); ink(b, '#7a2f38'); b.box(0.93, 0.79, 0.2, 0.26, 0.12, 0.18, -0.2); ink(b, '#f0b63c'); b.box(0.93, 0.85, 0.2, 0.27, 0.018, 0.19, -0.2); ink(b, '#ffd3dc'); for (let i = 0; i < 9; i++) b.blob(0.84 + i * 0.022, 0.925 + Math.sin(i * 1.3) * 0.012, 0.2 + Math.cos(i * 2.1) * 0.05, 0.016, 0.016, 0.016, 6, 4);
  { const x = 0.94, z = -0.2, P: [number, number][] = [[0.055, 0], [0.095, 0.07], [0.115, 0.15], [0.095, 0.24], [0.05, 0.31], [0.045, 0.36], [0.07, 0.41]]; for (let i = 0; i < P.length - 1; i++) { ink(b, i === 2 ? '#f3efe4' : '#2f8f95'); b.cyl(x, 0.79 + P[i][1], z, P[i][0], P[i + 1][0], P[i + 1][1] - P[i][1], 18, { smooth: true }); } }
  // сейф с приоткрытой дверцей
  ink(b, '#3b4b52'); b.box(1.72, 0.02, 0.02, 0.62, 0.78, 0.56, -0.22); ink(b, '#53666e'); b.box(1.655, 0.07, 0.31, 0.52, 0.68, 0.03, -0.22); ink(b, '#f0b63c'); { const c = Math.cos(-0.22), s = Math.sin(-0.22), at = (lx: number, lz: number): [number, number] => [1.72 + lx * c + lz * s, 0.02 - lx * s + lz * c]; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283, [x, z] = at(0.06, 0.34); b.beam([x, 0.44, z], [x + Math.cos(a) * 0.1 * c, 0.44 + Math.sin(a) * 0.1, z - Math.cos(a) * 0.1 * s], 0.022); } const [x, z] = at(-0.13, 0.335); ink(b, '#dfe5e4'); b.blob(x, 0.44, z, 0.05, 0.05, 0.025, 12, 6); }
  ink(b, '#c49a68', M); b.box(1.7, 0.8, 0, 0.5, 0.34, 0.4, 0.1); ink(b, '#e8d3a8', M); b.box(1.7, 0.802, 0, 0.09, 0.341, 0.404, 0.1);
  // телевизор на коробках
  ink(b, '#c49a68', M); b.box(-1.78, 0, -0.1, 0.92, 0.52, 0.5, 0.24); ink(b, '#e8d3a8', M); b.box(-1.78, 0.001, -0.1, 0.13, 0.522, 0.504, 0.24); ink(b, '#14191c'); b.box(-1.78, 0.6, -0.08, 1.04, 0.6, 0.055, 0.24); b.box(-1.78, 0.52, -0.08, 0.34, 0.09, 0.2, 0.24); { const c = Math.cos(0.24), s = Math.sin(0.24), T = ['#101c48', '#2c2468', '#5c2550', '#8f3a24', '#94651a', '#0c3e4c'], p = (lx: number, y: number): [number, number, number] => [-1.78 + lx * c + 0.03 * s, y, -0.08 - lx * s + 0.03 * c]; T.forEach((q, i) => { b.set({ layer: 'white', kind: KIND.lamp, color: q }); const y0 = 1.17 - i * 0.09, y1 = y0 - 0.09; b.quad(p(-0.49, y1), p(0.49, y1), p(0.49, y0), p(-0.49, y0)); }); }
  // картина «Закат» у стены из коробок
  ink(b, '#b58a5a', M); b.box(0.2, 0, -0.9, 0.8, 0.62, 0.5, 0.05); b.box(-0.62, 0, -0.86, 0.7, 0.5, 0.5, -0.1); b.box(-0.2, 0.62, -0.9, 0.66, 0.5, 0.44, 0.12); { const x = 0.98, w = 0.52, h = 0.74, y0 = 0.96, z0 = -0.55, l = -0.14, q = (u: number, v: number, d = 0): [number, number, number] => [x + u * w, y0 + v * h, z0 + l * v + d]; W('#c9973f'); for (const v of [-0.02, 1.02]) b.beam(q(-1.02, v), q(1.02, v), 0.07); for (const u of [-1.02, 1.02]) b.beam(q(u, -0.04), q(u, 1.04), 0.07); const S = ['#1d4f78', '#2f6f95', '#ffb35a', '#ff8a5a', '#e0607a', '#9a4f9a', '#5a3f8f']; S.forEach((c, i) => { ink(b, c, M); b.quad(q(-1, i / 7), q(1, i / 7), q(1, (i + 1) / 7), q(-1, (i + 1) / 7)); }); ink(b, '#fff0b8', M); const C = q(0.15, 0.34, 0.006); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI, e = ((i + 1) / 14) * Math.PI; b.triangle(C, [C[0] + Math.cos(a) * 0.15, C[1] + Math.sin(a) * 0.15, C[2] + l * 0.18], [C[0] + Math.cos(e) * 0.15, C[1] + Math.sin(e) * 0.15, C[2] + l * 0.18], [0, 0], [1, 0], [1, 1]); } ink(b, '#ffd08a', M); for (let i = 0; i < 4; i++) { const v = 0.24 - i * 0.055, s = 0.16 - i * 0.025; b.quad(q(0.15 - s, v - 0.012, 0.008), q(0.15 + s, v - 0.012, 0.008), q(0.15 + s, v + 0.012, 0.008), q(0.15 - s, v + 0.012, 0.008)); } }
}

const TABS: [string, string][] = [['bag', 'Добыча'], ['jobs', 'Дела'], ['tools', 'Инструмент'], ['rank', 'Ранг']];
let last = 'bag';
/** Окно Шмеля. Из телефона открывается где угодно, но сдать добычу и купить инструмент можно только рядом с ним. */
export function thiefSheet(ui: UI, arg: string): Sheet | null {
  const g = ui.g, c = CAST.shmel, ST = g.studio, T = () => g.save.thief; let tab = TABS.some((t) => t[0] === arg) ? arg : last; const near = () => { const n = g.places.npc('shmel'); return g.distTo(n.x, n.z) < 9; }, back = near() ? undefined : () => ui.open('phone'), desk = prop(g, stash);
  ST.crew(c.look, FULL, V, desk, [0.2, -1.72, 0.22], [1.9, 0.6]); ST.night(true); const day = () => dayOf(g.store.now()), sum = () => T().bag.reduce((q, id) => q + fencePrice(id, g.thief.r, day()), 0);
  const say = () => { const t = T(), h = CAT[hot(day())]; if (!t.on) return 'Мы ещё не знакомы. Приходи к гаражам без компании.'; if (t.bag.length) return near() ? 'Показывай, что принёс. Плачу сразу.' : 'Вижу, сумка не пустая. Жду у гаражей.'; return `Сегодня в цене ${h}. Плачу в полтора раза больше.`; };
  const lock = (r: number) => `<span class="lock">${ic('lock', 14)}ранг ${r}</span>`;
  const V1: Record<string, () => string> = {
    bag: () => {
      const t = T(), r = g.thief.r, cap = capacity(g.save.look.acc), w = weight(t.bag), H = hot(day()), a = g.save.look.acc, on = a.startsWith('backpack') ? 'Рюкзак' : a === 'bag' ? 'Сумка' : 'Карманы';
      return `<div class="lcap"><span>${ic('bag', 17)}${on}</span>${bar(w / cap, w > cap * 0.9 ? 'var(--coral)' : V)}<em>${kg(w)} из ${kg(cap)} кг</em></div>
        ${t.bag.length ? `<div class="loot">${t.bag.map((id) => `<div class="${LOOT_BY[id].cat === H ? 'hot' : ''}">${lootPic(id, 62)}<b>${esc(LOOT_BY[id].name)}</b><small>${rub(fencePrice(id, r, day()))}</small></div>`).join('')}</div>` : `<div class="lnone">${ic('moon', 30)}<b>Сумка пустая</b><small>Начни с карманов: подойди к прохожему со спины</small></div>`}
        <p class="note">Сегодня в цене ${CAT[H]}: такие вещи отмечены звёздочкой.${cap < 13 ? ' В карманы влезает семь килограммов, с сумкой или рюкзаком унесёшь больше.' : ''}</p>`;
    },
    jobs: () => {
      const r = g.thief.r, spot = (k: number) => g.thief.spot(k), P = (k: number, icon: string, color: string) => { const p = PLACES[k], q = spot(k), ok = r >= p.rank; return row(tile(icon, color), p.name, ok ? `${p.about}${q ? ` Ближайшее место: ${dist(q.d)}` : ''}` : p.about, ok ? (q ? btn('spot:' + k, 'Маршрут', 's') : '') : lock(p.rank), !ok); };
      return `${row(tile('hand', '#ffc44d'), 'Карманы', 'Прохожий стоит к тебе спиной? Подойди вплотную и лови момент', '')}${P(0, 'home', '#8bd450')}${row(tile('car', '#ff5a3c'), 'Машины', r >= NEED.order ? 'Толя Кувалда даёт заказы, а чужую машину берёт и на запчасти' : 'Толя Кувалда ищет надёжных людей', r >= NEED.order ? btn('go:chop', 'К Толе', 's') : lock(NEED.order), r < NEED.order)}${P(1, 'bag', '#25c2b7')}${P(2, 'safe', '#b06cff')}<p class="note">Ночью проще: хозяева спят, а на улицах меньше глаз. В одно место можно вернуться через пятнадцать минут.</p>`;
    },
    tools: () => {
      const t = T(), r = g.thief.r, L = g.save.look, wear = (id: string, pic: string, about: string) => { const q = CLOTH[id], own = g.save.cloth.includes(id), on = L[q.slot] === id; return row(pic, q.name, about, on ? '<span class="onn">Надето</span>' : own ? btn('wear:' + id, 'Надеть', 's') : btn('go:clothes', rub(q.price), 's')); };
      return `${TOOLS.map((q) => { const own = t.tools.includes(q.id), ok = r >= q.rank; return row(lootPic('t_' + q.id, 52), q.name, q.about, own ? '<span class="onn">Твоё</span>' : !ok ? lock(q.rank) : near() ? btn('tool:' + q.id, rub(q.price), 's', g.save.rub < q.price) : `<span class="pr">${rub(q.price)}</span>`, !ok && !own); }).join('')}<div class="sec">Одежда для дела</div>
        ${wear('mask_black', lootPic('g_mask', 52), 'Свидетели хуже запоминают: розыск растёт почти вдвое медленнее')}${wear('gloves', tile('hand', '#8fa9b4'), 'Рука в чужом кармане не дрожит')}${wear('bag', tile('bag', '#ffc44d'), 'Тринадцать килограммов вместо семи')}${wear('backpack_black', tile('bag', '#ff8a5a'), 'Двадцать килограммов, хватит на телевизор')}`;
    },
    rank: () => {
      const t = T(), r = g.thief.r, a = 60 * (r - 1) ** 2, b = 60 * r * r, OPEN: Record<number, string> = { [NEED.house]: 'дачи', [NEED.order]: 'заказы Толи', [NEED.shop]: 'магазины', 5: 'дорогие машины', [NEED.cottage]: 'коттеджи', 7: 'спорткары', 9: 'гиперкары' };
      return `<div class="wcard" style="--c:${V}"><img alt="" src="${ui.pics.face(g.save.look, '#33285c')}"><div><small>Ранг ${r} из 10</small><b>${thiefTitle(r)}</b>${bar(r < 10 ? (t.xp - a) / (b - a) : 1, V)}<small>${r < 10 ? `Ещё ${num(b - t.xp)} очков` : 'Выше только маяк'}</small></div></div>
        ${t.rec ? row(tile('doc', '#ff8a5a'), `Судимость: ${num(t.rec)}`, `В полицию не возьмут. Адвокат снимет за ${rub(lawyerCost(t.rec))}`, btn('go:work', 'Адвокат', 's')) : ''}
        <ol class="lad" style="--c:${V}">${THIEF_TITLES.map((n, i) => `<li class="${i + 1 < r ? 'done' : i + 1 === r ? 'cur' : ''}"><i>${i + 1 < r ? ic('check', 13) : i + 1}</i><b>${n}</b><small>${i + 1 === r ? 'ты здесь' : (OPEN[i + 1] ?? '')}</small></li>`).join('')}</ol><p class="note">Чем выше ранг, тем больше платит Шмель. Чистый визит без тревоги приносит вдвое больше очков.</p>`;
    },
  };
  return {
    id: 'thief', title: 'Шмель', flag: 'V', side: true, back,
    html() {
      const on = T().on; return `<div class="boss" style="--c:${V}"><img alt="" src="${ui.pics.face(c.look, V)}"><div><b>${c.name}</b><small>${say()}</small></div></div>${on ? `<div class="tabs">${TABS.map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-a="tab:${k}">${n}${k === 'bag' && T().bag.length ? ` ${T().bag.length}` : ''}</button>`).join('')}</div>${V1[tab]()}` : '<p class="txt">Говорят, этот человек знает цену любой вещи и не спрашивает, откуда она. Он сидит за гаражами, под навесом у бочки с огнём.</p>'}`;
    },
    foot() { const s = sum(); if (tab !== 'bag' && T().on && near()) return ''; if (!near()) return btn('go:shmel', `${ic('pin', 18)}Маршрут к Шмелю`, 'aq wide'); return s ? btn('fence', `Сдать всё за ${rub(s)}`, 'go wide') : ''; },
    acts: {
      tab: (k) => { tab = last = k; ui.repaint(); }, go: (p) => ui.goTo(p), spot: (k) => { const q = g.thief.spot(+k); if (!q) return; ui.close(); g.waypoint(q.x, q.z, PLACES[+k].name, 'mask'); ui.toast(`Маршрут: ${PLACES[+k].name.toLowerCase()}`, 'info', 'pin'); },
      fence: () => { const n = T().bag.length, r = g.act({ t: 'fence' }, true); if (!r.ok) { ui.toast(r.err || 'Не вышло', 'bad', 'mask'); return; } g.audio.sfx('cash'); ui.reward(n > 3 ? 'Вот это улов' : 'Добыча сдана', r, 'Шмель пересчитал дважды'); ui.repaint(); },
      tool: (id) => { if (g.act({ t: 'tool', id }).ok) { g.audio.sfx('pin'); ui.repaint(); } }, wear: (id) => { const l: Look = { ...g.save.look, [CLOTH[id].slot]: id }; if (g.act({ t: 'look', look: l }, true).ok) { g.setLook(g.save.look); g.audio.sfx('rustle'); ui.repaint(); } },
    },
    frame: (dt) => ST.update(dt), closed: () => { ST.close(); desk.geometry.dispose(); },
  };
}

/** Окно Толи: три заказа, выбранная машина стоит у него за спиной. */
export function chopSheet(ui: UI): Sheet | null {
  const g = ui.g, c = CAST.kuvalda, ST = g.studio, T = () => g.save.thief, L = () => orders(T().ords, g.save.created | 0, g.thief.r); let pick = 0, car: CarVisual | null = null; const near = () => { const n = g.places.npc('kuvalda'); return g.distTo(n.x, n.z) < 14; };
  const styles = new Map<string, ReturnType<typeof citizen>>(), style = (id: string) => { let s = styles.get(id); if (!s) styles.set(id, (s = citizen(id))); return s; };
  const scene = () => { const o = T().ord ?? L()[pick]; const was = car; car = o ? new CarVisual(SPEC[o.id], { ...style(o.id), ...(T().ord && g.thief.mark ? g.thief.mark.vis.style : {}) }) : null; ST.crew(c.look, FULL, c.color, car, [0.35, -2.7, 0.82], o ? [SPEC[o.id].W / 2, SPEC[o.id].L / 2] : [1, 1]); was?.dispose(); }; scene();
  return {
    id: 'chop', title: 'Разборка', flag: 'V', side: true,
    html() {
      const o = T().ord, r = g.thief.r, A = L(), m = g.thief.mark, bt = o ? ui.pics.slot(o.id, style(o.id)) : '', ex = SPEC.nord.id;
      return `<div class="boss" style="--c:${c.color}"><img alt="" src="${ui.pics.face(c.look, c.color)}"><div><b>${c.name}</b><small>${o ? 'Машина сама себя не пригонит. Вези аккуратно, вмятины вычту.' : 'Три заявки. Выбирай, какая по зубам.'}</small></div></div>
        ${o ? `<div class="sec">Твой заказ</div><div class="row">${bt}<div><b>${SPEC[o.id].name}</b><small>${m ? `${esc(m.vis.style.plate ?? '')}, ${dist(g.distTo(m.x, m.z))} отсюда` : 'Ищем, где стоит'}</small></div><span class="pr">${rub(o.rub)}</span></div>` : `<div class="sec">Заказы</div>${A.map((q, i) => `<button class="row ordr${i === pick ? ' on' : ''}" data-a="pick:${i}">${ui.pics.slot(q.id, style(q.id))}<div style="text-align:left"><b>${SPEC[q.id].name}</b><small>${SPEC[q.id].top > 62 ? 'Быстрая: угонят глаза, ловить будут всерьёз' : 'Стоит где-то в городе'}</small></div><span class="pr">${rub(q.rub)}</span></button>`).join('')}`}
        <div class="sec">Без заказа</div>${row(tile('wrench', '#8fa9b4'), 'На запчасти', `Любую чужую машину загони во двор. За целую «${SPEC[ex].name}» дам ${rub(scrapPay(ex, r, 100))}`)}<p class="note">С погоней на хвосте Толя ворота не откроет. Сначала оторвись.</p>`;
    },
    foot: () => (T().ord ? btn('off', 'Отказаться от заказа', 'wide') : near() ? btn('take', `Взять заказ: ${rub(L()[pick]?.rub ?? 0)}`, 'go wide', !L().length) : btn('go', `${ic('pin', 18)}Маршрут`, 'aq wide')),
    acts: {
      go: () => ui.goTo('chop'), pick: (i) => { if (+i === pick) return; pick = +i; scene(); ui.repaint(); }, take: () => { if (g.act({ t: 'order', i: pick }, true).ok) { g.audio.sfx('ok'); ui.close(); ui.say(c.name, 'Метка на карте. Сигнализация старая, но громкая.', c.color); } },
      off: () => void (async () => { if (await ui.ask('Отказаться от заказа?', 'Толя найдёт другого, а тебе предложит новые заявки.', 'Отказаться')) { if (g.act({ t: 'orderOff' }, true).ok) { g.goal = null; ui.objective(null); pick = 0; scene(); } ui.repaint(); } })(),
    },
    frame: (dt) => ST.update(dt), closed: () => { ST.close(); car?.dispose(); },
  };
}

/** Снимок из отдела: ростомер за спиной, табличка, штраф и что отобрали. Возвращает 1, если выбран адвокат. */
export function mugshot(ui: UI, o: { look: Look; why: string; fine: number; had: string[]; ord: boolean; rec: number }): Promise<number> {
  const g = ui.g, d = new Date(g.store.now()), n = `${String((Math.abs(g.save.created | 0) % 89) + 10)}-${String(1000 + (g.save.stat.bust ?? 1) * 37).slice(-4)}`; g.audio.sfx('shutter'); setTimeout(() => g.audio.sfx('stamp'), 760);
  return ui.box(`<div class="mug"><div class="mg-ph"><img alt="" src="${ui.pics.mug(o.look)}"><div class="mg-pl"><b>ОВД ПРИБОЙСК</b><span>${esc(g.save.name)}</span><small>${n}, ${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })}</small></div></div>
    <div class="mg-i"><h2>Задержание</h2><p>${esc(o.why)}</p>${row(tile('wallet', 'var(--coral)', 19), rub(o.fine), 'Штраф')}${o.had.length ? `<div class="row">${tile('bag', V, 19)}<div><b class="mg-got">${o.had.slice(0, 7).map((id) => lootPic(id, 30)).join('')}${o.had.length > 7 ? `<em>+${o.had.length - 7}</em>` : ''}</b><small>Изъято из сумки</small></div></div>` : ''}${o.ord ? row(tile('car', '#8fa9b4', 19), 'Заказ сорван', 'Толя найдёт другого') : ''}${o.rec ? row(tile('doc', '#ffc44d', 19), `Судимостей: ${num(o.rec)}`, 'В полицию с такой не берут') : ''}</div></div>`, [...(o.rec ? [{ t: 'К адвокату', c: '' }] : []), { t: 'Понятно', c: 'go' }]).then((i) => (o.rec && i === 0 ? 1 : 0));
}
