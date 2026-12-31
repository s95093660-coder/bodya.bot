// Окна про работу: вакансия у начальника, список вакансий, центр занятости, трудовая книжка.
import * as THREE from 'three';
import { hireBonus, JOB, JOBS, levelOf, postOf, promoBonus, rankOf, UNIFORM_POST, type JobId } from '../../shared/catalog';
import { DAY, isVip } from '../../shared/economy';
import { lawyerCost, thiefTitle } from '../../shared/thief';
import type { Look } from '../../shared/wardrobe';
import { SPEC, type Livery } from '../entities/carspec';
import { CarVisual } from '../entities/carvisual';
import { CAST, type Actor } from '../game/cast';
import { dressEngine } from '../game/engine';
import type { View } from '../game/studio';
import type { Game } from '../game/game';
import { ink, prop } from '../game/stage';
import { TAU } from '../core/math';
import type { MeshBuilder, P3 } from '../world/builder';
import { KIND } from '../world/materials';
import { bar, dist, esc, ic, num, rub } from './dom';
import { avgPay, btn, row, tile, type Sheet } from './panels';
import type { UI } from './ui';

/** Рабочая машина за спиной: модель, окраска, краска, где стоит (x, z, поворот). */
const RIDE: Partial<Record<JobId, { id: string; livery: Livery; paint: string; board?: string; at: [number, number, number]; siren?: boolean }>> = {
  courier: { id: 'strizh', livery: 'courier', paint: '#ffc44d', at: [0.95, -0.95, 0.75] },
  taxi: { id: 'nord', livery: 'taxi', paint: '#ffc21f', at: [0.35, -2.7, 0.82] },
  mech: { id: 'volna', livery: 'none', paint: '#5f7f8c', at: [0.35, -2.6, 0.9] },
  bus: { id: 'morzh', livery: 'none', paint: '#25a79c', board: '17', at: [1.2, -5.2, 0.62] },
  medic: { id: 'pelikan', livery: 'ambulance', paint: '#f7faf9', at: [0.5, -3.3, 0.72], siren: true },
  fire: { id: 'kit', livery: 'fire', paint: '#c9291c', at: [1.35, -5.7, -0.66], siren: true },
  trucker: { id: 'kit', livery: 'none', paint: '#2f5f8f', at: [1.35, -5.7, -0.66] },
  police: { id: 'nord', livery: 'police', paint: '#f4f6f6', at: [0.35, -2.7, 0.82], siren: true },
};
/** Уголок рыбака: мостки на сваях, складной стул, подставка с удочками, вёдра и ящик с уловом. */
function pier(b: MeshBuilder) {
  const W = (c: string) => b.set({ layer: 'wood', kind: KIND.matte, color: c, seed: 0, sway: 0 }), Y = 0.34, P = (x: number, z: number, h: number) => { W('#a98a66'); b.cyl(x, 0, z, 0.105, 0.095, h, 12, { cap: true }); ink(b, '#e8e1cf', KIND.matte); b.cyl(x, h - 0.16, z, 0.112, 0.112, 0.07, 12); };
  for (let i = 0; i < 11; i++) { W(['#d8b48a', '#c9a078', '#e0c09a', '#cfab80'][(i * 7) % 4]); b.box(((i * 13) % 5) * 0.012 - 0.024, Y, -0.86 + i * 0.172, 3.3, 0.055, 0.158, 0, { bottom: true, uv: 0.6 }); } W('#9b7a55'); for (const x of [-1.3, 0, 1.3]) b.beam([x, Y - 0.05, -0.92], [x, Y - 0.05, 0.92], 0.1);
  for (const x of [-1.62, 1.62]) { P(x, -0.82, 1.18); P(x, 0.82, 0.62); } P(0, -0.82, 1.18);
  // канат между сваями, спасательный круг
  ink(b, '#d9c9a4', KIND.matte); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = (k: number): P3 => [s * 1.62 * (1 - k / 9), 1.06 - Math.sin((k / 9) * Math.PI) * 0.2, -0.82]; b.beam(q(i), q(i + 1.05), 0.034); } for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, e = ((i + 1.08) / 20) * TAU, r = 0.24; ink(b, Math.floor(i / 2.5) % 2 ? '#ff5a3c' : '#f7fbf8'); b.beam([-1.62 + Math.cos(a) * r, 0.86 + Math.sin(a) * r, -0.69], [-1.62 + Math.cos(e) * r, 0.86 + Math.sin(e) * r, -0.69], 0.1, 0.09); }
  // подставка с удочками
  W('#8a6844'); for (const x of [0.62, 1.3]) b.beam([x, Y, -0.55], [x, Y + 0.74, -0.55], 0.055); for (const y of [0.3, 0.7]) b.beam([0.55, Y + y, -0.55], [1.37, Y + y, -0.55], 0.05, 0.075);
  ['#38444a', '#17586a', '#7a2e22'].forEach((c, i) => { const x = 0.72 + i * 0.24, A: P3 = [x, Y + 0.03, -0.36], T: P3 = [x + 0.1 + i * 0.07, 2.95 - i * 0.12, -0.98], at = (k: number): P3 => [A[0] + (T[0] - A[0]) * k, A[1] + (T[1] - A[1]) * k, A[2] + (T[2] - A[2]) * k]; ink(b, '#c99a63'); b.beam(at(0), at(0.14), 0.042); ink(b, c); b.beam(at(0.14), at(0.55), 0.026); b.beam(at(0.55), at(1), 0.015); ink(b, '#d5dcdd'); const [rx, ry, rz] = at(0.17); b.beam([rx - 0.05, ry, rz + 0.07], [rx + 0.05, ry, rz + 0.07], 0.085); ink(b, '#1d2529'); b.beam([rx - 0.03, ry, rz + 0.07], [rx + 0.03, ry, rz + 0.07], 0.1); ink(b, '#dfe5e4'); for (const k of [0.4, 0.62, 0.8]) { const [gx, gy, gz] = at(k); b.beam([gx, gy, gz], [gx, gy - 0.01, gz + 0.045], 0.014); } b.beam(at(1), [T[0] + 0.02, 1.3 + i * 0.1, T[2] + 0.02], 0.006); ink(b, '#ff5a3c'); b.cyl(T[0] + 0.02, 1.2 + i * 0.1, T[2] + 0.02, 0.026, 0.02, 0.09, 8, { cap: true }); });
  // складной стул
  ink(b, '#dfe5e4'); for (const x of [-0.92, -0.42]) { b.beam([x, Y, 0.18], [x, Y + 0.44, -0.24], 0.032); b.beam([x, Y, -0.24], [x, Y + 0.44, 0.18], 0.032); b.beam([x, Y + 0.42, -0.24], [x, Y + 0.95, -0.36], 0.032); } b.beam([-0.92, Y, 0.18], [-0.42, Y, 0.18], 0.028); b.beam([-0.92, Y, -0.24], [-0.42, Y, -0.24], 0.028); ink(b, '#17897f', KIND.matte); b.box(-0.67, Y + 0.42, -0.03, 0.5, 0.025, 0.46, 0, { bottom: true }); b.quad([-0.92, Y + 0.62, -0.27], [-0.42, Y + 0.62, -0.27], [-0.42, Y + 0.95, -0.345], [-0.92, Y + 0.95, -0.345], 0, 0, 1, 1, 0.9, 1.05); b.quad([-0.42, Y + 0.62, -0.285], [-0.92, Y + 0.62, -0.285], [-0.92, Y + 0.95, -0.36], [-0.42, Y + 0.95, -0.36], 0, 0, 1, 1, 0.7); ink(b, '#ffc44d', KIND.matte); b.quad([-0.92, Y + 0.72, -0.288], [-0.42, Y + 0.72, -0.288], [-0.42, Y + 0.78, -0.302], [-0.92, Y + 0.78, -0.302]);
  // вёдра с уловом
  const fish = (x: number, y: number, z: number, a: number, k: number, c: string) => { ink(b, c); const s = Math.sin(a), n = Math.cos(a); for (let i = 0; i < 6; i++) { const f = i / 5, w = Math.sin((0.12 + f * 0.8) * Math.PI) * 0.055 * k; b.blob(x + s * (f - 0.5) * 0.26 * k, y, z + n * (f - 0.5) * 0.26 * k, w, w * 0.8, w, 7, 4); } const t: P3 = [x - s * 0.16 * k, y, z - n * 0.16 * k]; b.triangle(t, [t[0] - s * 0.09 * k + n * 0.05 * k, y + 0.05 * k, t[2] - n * 0.09 * k - s * 0.05 * k], [t[0] - s * 0.09 * k - n * 0.05 * k, y + 0.02, t[2] - n * 0.09 * k + s * 0.05 * k], [0, 0], [1, 0], [1, 1]); };
  for (const [x, z, c] of [[-0.02, 0.42, '#f3efe4'], [0.42, 0.24, '#2f8f95']] as const) { ink(b, c); b.cyl(x, Y + 0.05, z, 0.135, 0.18, 0.3, 18); ink(b, '#6fb3c4'); b.cyl(x, Y + 0.26, z, 0.165, 0.165, 0.01, 18, { cap: true }); ink(b, '#dfe5e4'); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, e = ((i + 1.05) / 18) * TAU; b.beam([x + Math.cos(a) * 0.182, Y + 0.35, z + Math.sin(a) * 0.182], [x + Math.cos(e) * 0.182, Y + 0.35, z + Math.sin(e) * 0.182], 0.018); } } fish(-0.02, Y + 0.3, 0.42, 0.7, 0.9, '#9fb4bd'); fish(0.42, Y + 0.3, 0.24, 2.4, 0.85, '#d9a441');
  // ящик со льдом и рыбой
  W('#c49a68'); for (const y of [0, 0.12]) { for (const z of [0.06, 0.62]) b.box(1.02, Y + 0.055 + y, z, 0.86, 0.1, 0.025); for (const x of [0.6, 1.44]) b.box(x, Y + 0.055 + y, 0.34, 0.025, 0.1, 0.56); } ink(b, '#e6f4f6'); b.box(1.02, Y + 0.05, 0.34, 0.82, 0.16, 0.54); for (let i = 0; i < 5; i++) fish(0.74 + i * 0.14, Y + 0.245, 0.34 + (i % 2 ? 0.03 : -0.03), i % 2 ? 0.1 : 3.2, 1.25, ['#9fb4bd', '#d98c6a', '#8fa9b4', '#c9d2d4', '#e0a24a'][i]);
}
/** Ящики за спиной грузчика и снасти рыбака: у этих работ машины нет. */
function goods(g: Game, id: JobId): THREE.Object3D | null {
  const G = new THREE.Group(), M = (c: string) => new THREE.MeshLambertMaterial({ color: c }), box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = r; G.add(o); return o; };
  if (id === 'loader') {
    const a = M('#c4894b'), b = M('#9a6433'), c = M('#7a4c26'); const crate = (x: number, y: number, z: number, s: number, r: number) => { const q = new THREE.Group(), w = s, h = s * 0.8; const p = (W: number, H: number, D: number, m: THREE.Material, X: number, Y: number, Z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m); o.position.set(X, Y, Z); q.add(o); }; p(w * 0.96, h * 0.96, w * 0.96, c, 0, h / 2, 0); for (let i = 0; i < 4; i++) { const Y = h * (0.125 + i * 0.25); for (const k of [-1, 1]) { p(w, h * 0.22, 0.03, i % 2 ? a : b, 0, Y, (k * w) / 2); p(0.03, h * 0.22, w, i % 2 ? b : a, (k * w) / 2, Y, 0); } } for (const X of [-1, 1]) for (const Z of [-1, 1]) p(0.08, h, 0.08, a, (X * w) / 2, h / 2, (Z * w) / 2); q.position.set(x, y, z); q.rotation.y = r; G.add(q); };
    crate(0, 0, 0, 0.95, 0.12); crate(1.05, 0, 0.1, 0.95, -0.08); crate(-1.02, 0, -0.1, 0.9, 0.2); crate(0.45, 0.77, 0, 0.8, 0.3); crate(-0.62, 0.74, 0, 0.72, -0.2); crate(0.1, 1.42, 0, 0.62, 0.5); return G;
  }
  if (id === 'fisher') { const m = prop(g, pier); m.castShadow = false; G.add(m); return G; }
  return null;
}
const FULL: View = { h: 0.95, d: 5.1 };
/** Кто принимает на эту работу. */
export const bossOf = (id: JobId): Actor => CAST[JOB[id].boss];
/** Персонаж игрока в рабочей форме; рыбак ходит в своём. */
export const inUniform = (ui: UI, id: JobId): Look => (id === 'fisher' ? ui.g.save.look : { ...ui.g.save.look, ...JOB[id].uni });
const isNear = (ui: UI, id: JobId) => { const c = ui.g.places.npc(JOB[id].boss), p = ui.g.city.poi[JOB[id].poi]; return ui.g.distTo(p.x, p.z) < 13 || ui.g.distTo(c.x, c.z) < 9; };
const day = (d: number) => new Date(d * DAY).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const need = (ok: boolean, t: string) => `<span class="req${ok ? ' ok' : ''}">${ic(ok ? 'check' : 'lock', 15)}${t}</span>`;

/** Вакансия: герой примеряет форму, начальник рядом, ниже условия и лестница должностей. */
export function jobSheet(ui: UI, id: string): Sheet | null {
  const g = ui.g, j = JOB[id as JobId]; if (!j) return null; if (g.races.active) return null;
  const c = bossOf(j.id), ST = g.studio, R = RIDE[j.id], car = R ? new CarVisual(SPEC[R.id], { paint: R.paint, board: R.board, plate: 'М017ОР', look: { livery: R.livery, rim: SPEC[R.id].rim } }) : null; if (car && R!.id === 'kit' && R!.livery === 'fire') dressEngine(g, car); const face = ui.pics.face(c.look, c.color);
  const at: [number, number, number] = R?.at ?? (j.id === 'fisher' ? [0.25, -1.75, 0.2] : [0.2, -1.7, 0.25]); ST.crew(inUniform(ui, j.id), FULL, j.color, car ?? goods(g, j.id), at, car ? [SPEC[R!.id].W / 2, SPEC[R!.id].L / 2] : j.id === 'fisher' ? [1.75, 0.95] : [1.4, 0.55]); ST.siren = !!R?.siren;
  return {
    id: 'job', title: j.name, flag: 'K', side: true, back: undefined,
    html() {
      const s = g.save, xp = s.jobs[j.id]?.xp ?? 0, r = rankOf(xp), a = 60 * (r - 1) ** 2, b = 60 * r * r, n = s.jobs[j.id]?.n ?? 0, l = levelOf(s.xp).lvl, on = s.work === j.id, post = postOf(r), fish = j.id === 'fisher', in_ = on || fish;
      const step = (i: number) => { const done = in_ && i < post, cur = in_ && i === post, pr = i ? promoBonus(j, i) : 0; return `<li class="${done ? 'done' : cur ? 'cur' : ''}"><i>${done ? ic('check', 13) : i + 1}</i><b>${j.titles[i]}</b><small>${cur ? 'ты здесь' : done ? '' : i && !fish ? `премия ${rub(pr)}${i === UNIFORM_POST && j.id !== 'police' ? ' и форма' : ''}` : ''}</small></li>`; };
      return `<div class="boss" style="--c:${c.color}"><img alt="" src="${face}"><div><b>${esc(c.name)}</b><small>${esc(c.role)}</small></div></div><p class="txt">${j.about}</p>
        <div class="reqs">${need(l >= j.lvl, `${j.lvl} уровень`)}${j.id === 'police' ? need(!s.thief.rec, 'без судимости') : ''}${fish ? need(true, 'удочку дадут') : need(true, 'форму выдадут')}</div>
        ${row(tile('wallet', 'var(--aqua)'), `Около ${rub(avgPay(j.id, r, isVip(s, g.store.now())))} за ${j.unit}`, fish ? 'Зависит от рыбы: крупную берут дороже' : 'Чем аккуратнее и быстрее, тем больше')}
        ${in_ ? `${row(tile('medal', 'var(--sun)'), `Разряд ${r} из 10`, r < 10 ? `Ещё ${num(b - xp)} очков до следующего, плюс 5% к оплате` : 'Выше уже некуда')}${r < 10 ? bar((xp - a) / (b - a), 'var(--sun)') : ''}` : ''}
        <div class="sec">Лестница</div><ol class="lad" style="--c:${j.color}">${[0, 1, 2, 3, 4].map(step).join('')}</ol>${n ? `<p class="note">Сделано за всё время: ${num(n)}</p>` : ''}`;
    },
    foot() {
      const s = g.save, l = levelOf(s.xp).lvl, on = s.work === j.id || j.id === 'fisher'; if (g.jobs.id === j.id) return btn('stop', 'Закончить смену', 'wide'); if (!isNear(ui, j.id)) return btn('way', `${ic('pin', 18)}Маршрут`, 'aq wide');
      if (l < j.lvl) return btn('hire', `Нужен ${j.lvl} уровень`, 'wide', true); if (on) return `${j.id === 'fisher' ? '' : btn('quit', 'Уволиться')}${btn('start', j.id === 'fisher' ? 'Взять удочку' : 'Выйти на смену', 'go wide')}`;
      return btn('hire', s.jobs[j.id] ? (s.work ? 'Перейти сюда' : 'Вернуться на работу') : `Устроиться и получить ${rub(hireBonus(j))}`, 'go wide', j.id === 'police' && !!s.thief.rec);
    },
    acts: {
      start: () => { ui.close(); g.jobs.start(j.id); }, stop: () => { ui.close(); g.jobs.stop(); }, way: () => ui.goTo(j.poi), hire: () => { ui.close(); void ui.interview(j.id); },
      quit: () => void (async () => { if (await ui.ask('Уволиться?', `Разряд останется за тобой, а ${c.name} возьмёт обратно в любой день.`, 'Уволиться')) { if (g.jobs.id === j.id) g.jobs.stop(); if (g.act({ t: 'quit' }).ok) ui.toast('Запись внесена в трудовую книжку', 'info', 'book'); ui.repaint(); } })(),
    },
    frame: (dt) => ST.update(dt), closed: () => { ST.close(); car?.dispose(); },
  };
}

const vacancy = (ui: UI, id: JobId) => { const g = ui.g, j = JOB[id], l = levelOf(g.save.xp).lvl, off = l < j.lvl || (id === 'police' && g.save.thief.rec > 0), r = rankOf(g.save.jobs[id]?.xp ?? 0), p = g.city.poi[j.poi]; return `<button class="row${off ? ' off' : ''}" data-a="open:job|${id}">${tile(j.icon, j.color)}<div style="text-align:left"><b>${j.name}</b><small>${off ? (l < j.lvl ? j.about : 'С судимостью не берут') : `${rub(avgPay(id, r, isVip(g.save, g.store.now())))} за ${j.unit}, ${dist(g.distTo(p.x, p.z))}`}</small></div>${l < j.lvl ? `<span class="lock">${ic('lock', 14)}${j.lvl} ур.</span>` : ic('right', 18)}</button>`; };
const lists = (ui: UI) => { const s = ui.g.save, l = levelOf(s.xp).lvl, A = JOBS.filter((j) => j.id !== s.work), ok = A.filter((j) => j.lvl <= l), no = A.filter((j) => j.lvl > l); return `<div class="sec">Подходят тебе</div>${ok.map((j) => vacancy(ui, j.id)).join('')}${no.length ? `<div class="sec">Откроются позже</div>${no.map((j) => vacancy(ui, j.id)).join('')}` : ''}`; };
/** Где работает сейчас: крупная карточка сверху. */
const place = (ui: UI) => {
  const g = ui.g, s = g.save; if (!s.work) return `<div class="wcard none">${ic('case', 26)}<div><b>Пока без работы</b><small>Выбери вакансию и приходи к начальнику</small></div></div>`;
  const j = JOB[s.work], xp = s.jobs[j.id]?.xp ?? 0, r = rankOf(xp), a = 60 * (r - 1) ** 2, b = 60 * r * r, c = bossOf(j.id), look = inUniform(ui, j.id), bg = '#17414e';
  return `<div class="wcard" style="--c:${j.color}"><img alt="" src="${ui.pics.face(look, bg)}"><div><small>${esc(c.role)}</small><b>${j.titles[postOf(r)]}</b><small>Разряд ${r} из 10</small>${bar(r < 10 ? (xp - a) / (b - a) : 1, 'var(--c)')}</div>${g.jobs.id === j.id ? btn('stop', 'Закончить', 's') : btn('go:' + j.poi, 'Маршрут', 'go s')}</div>`;
};
/** Работа, про которую не пишут в книжке. */
const night = (ui: UI) => { const T = ui.g.thief; return T.known ? `<div class="sec">Ночная смена</div><button class="row" data-a="open:thief">${tile('mask', '#b06cff')}<div style="text-align:left"><b>${T.on ? thiefTitle(T.r) : 'Шмель ищет людей'}</b><small>${T.on ? 'Карманы, дачи, машины по заказу' : 'Работа, про которую не пишут в книжке'}</small></div>${ic('right', 18)}</button>` : ''; };
export const jobsSheet = (ui: UI): Sheet => ({
  id: 'jobs', title: 'Работа', flag: 'K', back: () => ui.open('phone'),
  html: () => `${place(ui)}<div style="display:flex;gap:8px;margin-top:9px">${btn('open:book', `${ic('book', 17)}Трудовая книжка`, 's wide')}</div>${lists(ui)}${night(ui)}`,
  acts: { go: (p) => ui.goTo(p), stop: () => { ui.close(); ui.g.jobs.stop(); } },
});
/** Центр занятости: те же вакансии и юрист для тех, кто оступился. */
export const workSheet = (ui: UI): Sheet => {
  const g = ui.g, c = CAST.nadya;
  return {
    id: 'work', title: 'Центр занятости', flag: 'K',
    html() {
      const rec = g.save.thief.rec; return `<div class="boss" style="--c:${c.color}"><img alt="" src="${ui.pics.face(c.look, c.color)}"><div><b>${c.name}</b><small>${rec ? 'Ошибиться может каждый. Давайте исправлять.' : g.save.work ? 'Работаете? Умница. Но посмотреть вакансии не вредно.' : 'Садитесь. Работа найдётся всем, даже чайкам.'}</small></div></div>
        ${rec ? row(tile('doc', '#b06cff'), 'Снять судимость', `Адвокат возьмётся за дело: ${rub(lawyerCost(rec))}`, btn('lawyer', 'Оплатить', 's', g.save.rub < lawyerCost(rec))) : ''}${place(ui)}${lists(ui)}`;
    },
    acts: { go: (p) => ui.goTo(p), stop: () => { ui.close(); g.jobs.stop(); }, lawyer: () => { if (g.act({ t: 'lawyer' }).ok) ui.toast('Судимость снята. С чистого листа!', 'good', 'doc'); ui.repaint(); } },
  };
};
/** Трудовая книжка: все записи, новые сверху. */
export const bookSheet = (ui: UI): Sheet => ({
  id: 'book', title: 'Трудовая книжка', flag: 'K', back: () => ui.open('jobs'),
  html() {
    const s = ui.g.save, L = [...s.book].reverse(); if (!L.length) return '<p class="txt">Книжка пока пустая. Первую запись сделает твой первый начальник.</p>';
    return `<div class="tbook">${L.map((r, i) => { const j = JOB[r.j], c = bossOf(r.j); return `<div class="rec"><i>${L.length - i}</i><div><b>${j.name}</b><small>${esc(c.role)}</small><p>${day(r.a)}, ${s.look.sex ? 'принята' : 'принят'}${r.b ? `<br>${day(r.b)}, по собственному желанию` : ''}${r.n ? `<br>Сделано: ${num(r.n)}` : ''}</p></div>${r.b ? '' : '<em class="stamp s">РАБОТАЕТ</em>'}</div>`; }).join('')}</div>`;
  },
});
/** Разворот книжки со штампом: показывается сразу после приёма. */
export function hired(ui: UI, id: JobId, sum: number): Promise<boolean> {
  const g = ui.g, j = JOB[id], c = bossOf(id), look = inUniform(ui, id), w = g.save.look.sex; g.audio.sfx('open'); setTimeout(() => { g.audio.sfx('stamp'); navigator.vibrate?.(35); }, 620);
  return ui.box(`<div class="tbook big" style="--c:${j.color}"><div class="tcap">Трудовая книжка</div><img alt="" src="${ui.pics.face(look, '#cfd9d2')}"><div class="tf"><small>Имя</small><b>${esc(g.save.name)}</b><small>Место</small><b>${esc(c.role)}</b><small>Должность</small><b>${j.titles[postOf(rankOf(g.save.jobs[id]?.xp ?? 0))]}</b><small>Дата</small><b>${day(g.save.book[g.save.book.length - 1]?.a ?? 0)}</b></div><em class="stamp">${w ? 'ПРИНЯТА' : 'ПРИНЯТ'}</em></div>${sum ? `<div class="gets"><span>+${rub(sum)}</span></div><p class="note" style="margin:2px 0 0">Подъёмные уже на счёте</p>` : ''}`, [{ t: 'Позже' }, { t: 'На смену!', c: 'go' }]).then((i) => i === 1);
}
