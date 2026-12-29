// Места города: что можно сделать в каждой точке и кто там стоит.
import * as THREE from 'three';
import { BIZ, HOMES, JOBS, SHELLS } from '../../shared/catalog';
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import { Human, type Mode } from '../entities/rig';
import { CARS, SPEC } from '../entities/carspec';
import type { CarStyle } from '../entities/carvisual';
import { KIND_COLOR, type IconName } from '../ui/icons';
import { dampAngle, wrapPi } from '../core/math';
import { Marker, PoiSign } from './fx';
import type { Game, Interact } from './game';
import type { Vehicle } from './vehicle';

export interface Npc { id: string; name: string; h: Human; x: number; z: number; y: number; yaw: number; home: number; mode: Mode; talk: () => void }
const L = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
/** Постоянные жители — у каждого своё место, внешность и имя. */
export const CAST: Record<string, { name: string; role: string; look: Look; poi: string; dx: number; dz: number; yaw: number; mode?: Mode; color: string }> = {
  zina: { name: 'Тётя Зина', role: 'пекарня', look: L({ sex: 1, hair: 6, hairC: 5, top: 'tee_coral', bottom: 'skirt_black', shoes: 'sneak_white', skin: 0 }), poi: 'bakery', dx: 1.8, dz: 0.2, yaw: 0, color: '#ff8fb3' },
  matvey: { name: 'Дед Матвей', role: 'сосед по гаражу', look: L({ hair: 1, hairC: 6, face: 2, top: 'telnyashka', bottom: 'chino_sand', shoes: 'boots', hat: 'captain' }), poi: 'garage', dx: 3.4, dz: 0.6, yaw: 0, color: '#ffc44d' },
  mihalych: { name: 'Михалыч', role: 'шаурма', look: L({ hair: 0, face: 3, top: 'tee_white', bottom: 'jeans_black', skin: 2 }), poi: 'bizShawarma', dx: 1.6, dz: 0, yaw: 0, color: '#ff9a4d' },
  gosha: { name: 'Гоша Компрессор', role: 'СТО «Винт»', look: L({ hair: 5, hairC: 0, face: 1, top: 'vest_port', bottom: 'pants_work', shoes: 'boots', skin: 1 }), poi: 'tuning', dx: 3.2, dz: 0, yaw: 0, mode: 'work', color: '#57b0ff' },
  rudakov: { name: 'Капитан Рудаков', role: 'маяк', look: L({ hair: 1, hairC: 6, face: 2, top: 'suit_black', bottom: 'pants_suit', shoes: 'oxford', hat: 'captain', skin: 1 }), poi: 'lighthouse', dx: 1.8, dz: 1, yaw: 0, color: '#9fb4c2' },
  lera: { name: 'Лера Штиль', role: 'радио «Прибой FM»', look: L({ sex: 1, hair: 4, hairC: 7, top: 'hoodie_sun', bottom: 'jeans_black', shoes: 'sneak_red', acc: 'backpack' }), poi: 'raceStart', dx: 2.4, dz: 0.5, yaw: 0, mode: 'phone', color: '#a98bff' },
  inga: { name: 'Инга Вольская', role: 'мэрия', look: L({ sex: 1, hair: 3, hairC: 3, top: 'suit_black', bottom: 'skirt_black', shoes: 'oxford', skin: 0 }), poi: 'hall', dx: 2, dz: 0.4, yaw: 0, color: '#25c2b7' },
};
export const LINES: Record<string, string[]> = {
  zina: ['Булочки ещё тёплые. Бери, пока чайки не прознали!', 'Дедушка твой у меня каждое утро с корицей брал.', 'Устал? Поешь. Голодный курьер — медленный курьер.'],
  matvey: ['Волна — она ж как море: сердитая, но своя.', 'Масло проверь. И вообще всё проверь.', 'Эх, молодёжь… А поехали на пирс?'],
  mihalych: ['Тебе с острым или с очень острым?', 'Мэр у меня тут в очереди стоял. Сам, без охраны!', 'Соус не спрашивай. Семейная тайна.'],
  gosha: ['Пш-ш-ш… Слышишь? Компрессор мой поёт.', 'Можем сделать быстро, можем красиво. Можем и так и так — дороже.', 'Кто тебе это крутил? А, ты сам? Ну… смело.'],
  rudakov: ['Маяк светит всем. Даже тем, кто паркуется на зебре.', 'Шторм обещают. Но у нас его каждый вторник обещают.'],
  lera: ['Эфир через минуту! Скажи что-нибудь городу!', 'На кольце сегодня жарко. Приедешь — расскажу всем.'],
  inga: ['Город растёт. Вопрос — вместе с кем.', 'Приём по личным вопросам — после заката, с видом на море.'],
};

export class Places {
  list: Interact[] = []; signs: PoiSign[] = []; npcs: Npc[] = []; private g: Game; private shells!: THREE.InstancedMesh; private stands: Vehicle[] = []; private zones: Marker[] = []; private t = 0; private ride: { t: number; i: number } | null = null; private lineI = new Map<string, number>();
  constructor(g: Game) {
    this.g = g; const P = g.city.poi, add = (id: string, label: string, run: () => void, o: Partial<Interact> = {}) => { const p = P[id]; if (!p) throw new Error('нет места ' + id); this.list.push({ x: p.x, z: p.z, y: p.y, r: 2.6, label, icon: p.icon || 'pin', run, ...o }); if (p.icon && p.icon !== 'eye') this.signs.push(new PoiSign(p.icon as IconName, p.kind, p.x, p.y, p.z)); else if (p.icon) this.signs.push(new PoiSign('camera', p.kind, p.x, p.y, p.z)); };
    const ui = g.ui; for (const j of JOBS) add(j.poi, j.short, () => ui.openJob(j.id), { r: j.id === 'fisher' ? 7 : 3, car: j.id !== 'loader' && j.id !== 'fisher' });
    add('dealer', 'Автосалон', () => ui.open('dealer')); add('tuning', 'Мастерская', () => ui.open('tuning'), { r: 7, car: true, foot: false }); this.list.push({ x: P.tuning.x, z: P.tuning.z, y: P.tuning.y, r: 3, label: 'СТО «Винт»', icon: 'wrench', run: () => ui.toast('Заезжай на своей машине — подкрутим', 'info', 'wrench'), car: false });
    for (const k of ['gas1', 'gas2']) { add(k, 'Заправить', () => ui.openFuel(), { r: 8, car: true, foot: false }); }
    add('clothes', 'Магазин одежды', () => ui.open('clothes')); add('bakery', 'Пекарня', () => ui.openFood('Пекарня тёти Зины')); add('market', 'Рынок', () => ui.openFood('Рынок')); add('bank', 'Банк', () => ui.open('bank')); add('mfc', 'МФЦ', () => ui.open('mfc')); add('hotel', 'Поспать до утра', () => void this.sleepAt(900)); add('fishShop', 'Сдать улов', () => ui.openFish()); add('raceStart', 'Гонки', () => ui.open('races'), { r: 9, car: true });
    add('ferris', 'Прокатиться', () => void this.ferris()); add('cinema', 'Кинотеатр', () => ui.open('cinema')); add('view', 'Фоторежим', () => ui.open('photo')); add('hall', 'Мэрия', () => ui.open('top')); add('gym', 'Размяться', () => void g.busyFor('Тренировка', 4, 'dance').then((ok) => { if (ok) { g.player.stamina = 1; g.player.hp = 100; ui.toast('Силы полны', 'good', 'dumbbell'); } })); add('stage', 'Станцевать', () => void g.busyFor('Летняя сцена', 5, 'dance').then((ok) => ok && ui.toast('Зрители в восторге', 'good', 'music')));
    for (const h of HOMES) add(h.poi, h.name, () => ui.openHome(h.id)); for (const b of BIZ) { const p = P[b.poi]; if (p) { this.list.push({ x: p.x, z: p.z, y: p.y, r: 2.6, label: b.name, icon: b.icon, run: () => ui.openBiz(b.id) }); this.signs.push(new PoiSign(b.icon as IconName, 'business', p.x, p.y, p.z)); } }
    for (const s of this.signs) g.gfx.scene.add(s.spr);
    for (const [id, r] of [['tuning', 4], ['gas1', 4.5], ['gas2', 4.5], ['raceStart', 4.5]] as const) { const m = new Marker(KIND_COLOR[P[id].kind], r, 0.55); m.set(P[id].x, P[id].y, P[id].z, r, 0.55); this.zones.push(m); g.gfx.scene.add(m.mesh); }
    for (const [id, c] of Object.entries(CAST)) { const p = P[c.poi], s = Math.sin(p.yaw), k = Math.cos(p.yaw), q = { x: p.x + k * c.dx + s * c.dz, z: p.z - s * c.dx + k * c.dz }; g.city.col.resolve(q, 0.35, p.y, 1.7); const h = new Human(c.look, 1), y = g.city.ground.height(q.x, q.z), yaw = p.yaw + c.yaw; h.mode = c.mode ?? 'free'; h.root.position.set(q.x, y, q.z); h.root.rotation.y = yaw; g.gfx.scene.add(h.root); const n: Npc = { id, name: c.name, h, x: q.x, z: q.z, y, yaw, home: yaw, mode: c.mode ?? 'free', talk: () => this.chat(n) }; this.npcs.push(n); this.list.push({ x: q.x, z: q.z, y, r: 2.3, label: c.name, icon: 'chat', run: () => n.talk(), pr: 0.05 }); }
    // ракушки
    const pos: number[] = [], nor: number[] = [], col: number[] = [], N = 9, R = 0.3; for (let i = 0; i < N; i++) for (const back of [0, 1]) { const a = (i / N) * Math.PI, b = ((i + 1) / N) * Math.PI, rr = (q: number) => R * (0.92 + 0.08 * Math.cos(q * N * 2)); const V = [[0, 0.02, 0], [Math.cos(a) * rr(a), Math.sin(a) * rr(a), 0.07], [Math.cos(b) * rr(b), Math.sin(b) * rr(b), 0.07]]; if (back) V.reverse(); for (const v of V) { pos.push(v[0], v[1], v[2] * (back ? 0.3 : 1)); nor.push(0, 0.3, back ? -1 : 1); const t = i % 2 ? 1 : 0.82; col.push(1.0 * t, 0.62 * t, 0.5 * t); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); this.shells = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#5a2a1c' }), SHELLS); this.shells.frustumCulled = false; g.gfx.scene.add(this.shells);
  }
  npc(id: string) { return this.npcs.find((n) => n.id === id)!; }
  chat(n: Npc) { const A = LINES[n.id] ?? ['Привет!'], i = (this.lineI.get(n.id) ?? 0) % A.length; this.lineI.set(n.id, i + 1); this.g.ui.say(n.name, A[i], CAST[n.id].color); n.h.mode = 'talk'; setTimeout(() => { n.h.mode = n.mode; }, 3200); this.g.audio.sfx('talk'); }

  update(dt: number) {
    const g = this.g, px = g.px, pz = g.pz, cam = g.cam.cam.position; this.t += dt;
    for (const s of this.signs) s.update(this.t, Math.hypot(s.spr.position.x - px, s.spr.position.z - pz));
    for (const z of this.zones) z.mesh.visible = Math.hypot(z.x - px, z.z - pz) < 90;
    for (const n of this.npcs) { const d = Math.hypot(n.x - cam.x, n.z - cam.z); n.h.root.visible = d < 95 && g.visible(n.x, n.z, 2); if (!n.h.root.visible) continue; const near = Math.hypot(n.x - px, n.z - pz) < 5, a = near ? Math.atan2(px - n.x, pz - n.z) : n.home; n.yaw = dampAngle(n.yaw, near && Math.abs(wrapPi(a - n.home)) > 2.2 ? n.home : a, 4, dt); n.h.root.rotation.y = n.yaw; n.h.lod(d < 24 ? 1 : 0); n.h.update(dt, 0); g.fx.shadow(n.x, n.y, n.z, 0.42, 0.42); }
    // ракушки: крутятся и собираются касанием
    const m = M4, S = g.save.shells; let vis = false; for (let i = 0; i < SHELLS; i++) { const [x, y, z] = g.city.shells[i], d = Math.hypot(x - px, z - pz), got = S.includes(i); if (got || d > 120) m.makeScale(0, 0, 0); else { vis = true; m.makeRotationY(this.t * 1.4 + i).setPosition(x, y + 0.45 + Math.sin(this.t * 2 + i) * 0.07, z); if (d < 1.7 && Math.abs(y - g.py) < 3) { const r = g.act({ t: 'shell', i }, true); if (r.ok) { g.audio.sfx('shell'); g.fx.confetti(x, y, z, 18); g.ui.pop(`Ракушка ${S.length} из ${SHELLS}`, 'shell'); } } } this.shells.setMatrixAt(i, m); } this.shells.visible = vis; this.shells.instanceMatrix.needsUpdate = true;
    this.showroom(); if (this.trial) this.trialStep(dt); if (this.ride) this.rideStep(dt);
  }
  /** Машины на подиумах автосалона появляются, когда игрок рядом. */
  private showroom() {
    const g = this.g, P = g.city.poi, near = Math.hypot(P.dealer.x - g.px, P.dealer.z - g.pz) < 110;
    if (near && !this.stands.length) for (let i = 0; i < 4; i++) this.stands.push(this.stand(i));
    else if (!near && this.stands.length) { for (const v of this.stands) g.dropVehicle(v); this.stands = []; this.shown = null; }
  }
  private stand(i: number): Vehicle {
    const s = this.g.city.poi['stand' + i], id = ['katran', 'val', 'baklan', 'krab'][i];
    return this.exhibit(id, { paint: ['#ff4a26', '#f4f6f6', '#14181c', '#ffb52e'][i], plate: 'П000РБ', look: { rim: CARS.find((c) => c.id === id)!.rim, spoiler: id === 'katran' ? 1 : 0 } }, s);
  }
  private exhibit(id: string, style: Partial<CarStyle>, s: { x: number; z: number; yaw: number }): Vehicle { const v = this.g.addVehicle(id, style, 'job', s.x, s.z, s.yaw); v.locked = true; v.driver = 0; return v; }
  /** Показ выбранной машины на первом подиуме; null возвращает выставочную. */
  private shown: string | null = null;
  demo(id: string | null, style: Partial<CarStyle> = {}): Vehicle {
    const g = this.g; if (!this.stands.length) this.showroom(); if (!this.stands.length) for (let i = 0; i < 4; i++) this.stands.push(this.stand(i));
    for (let i = 1; i < 4; i++) this.stands[i].hidden = !!id;
    const v = this.stands[0]; if (id && this.shown === id) { v.vis.apply({ ...v.vis.style, ...style } as CarStyle); return v; } if (!id && !this.shown) return v;
    g.dropVehicle(v); this.shown = id; return (this.stands[0] = id ? this.exhibit(id, style, g.city.poi.stand0) : this.stand(0));
  }
  /** Тест-драйв: минута за рулём любой машины, потом возврат к салону. */
  trial: { v: Vehicle; t: number } | null = null;
  async testDrive(id: string, paint: string) {
    const g = this.g; if (g.jobs.active || g.races.active || g.police.stars || this.trial) { g.ui.toast('Сначала закончи дела', 'info', 'car'); return; } const D = g.city.poi.dealer, p = g.curb(D.x, D.z, 4) ?? D;
    await g.fade(() => { const v = g.addVehicle(id, { paint, plate: 'П000РБ', look: { rim: SPEC[id].rim, spoiler: id === 'katran' ? 1 : id === 'kosatka' ? 2 : 0 } }, 'job', p.x, p.z, p.yaw); v.fuel = 1; g.enter(v); g.cam.yaw = p.yaw; this.trial = { v, t: 60 }; }); g.ui.toast('Минута за рулём твоя', 'good', 'car');
  }
  private endTrial() { const g = this.g, T = this.trial; if (!T) return; this.trial = null; g.ui.objective(null); void g.fade(() => { if (g.player.car === T.v) g.forceOut(); g.dropVehicle(T.v); const D = g.city.poi.dealer; g.teleport(D.x, D.z, D.yaw + Math.PI); }).then(() => g.ui.open('dealer')); }
  private trialStep(dt: number) { const g = this.g, T = this.trial!; T.t -= dt; g.goal = null; g.ui.objective({ icon: 'car', title: `Тест-драйв: ${T.v.spec.name}`, sub: 'Вернёмся в салон сами', timer: T.t }); if (T.t <= 0 || g.player.car !== T.v || T.v.hp <= 0) this.endTrial(); }
  /** Сон до утра: в гостинице за деньги, дома — бесплатно. */
  async sleepAt(cost: number) {
    const g = this.g; if (g.police.stars) { g.ui.toast('Сначала оторвись от полиции', 'bad', 'siren'); return; } if (cost && !g.act({ t: 'spend', sum: cost, why: 'hotel' }).ok) return;
    await g.fade(() => { g.hour0 = (7.2 - g.clockHour() + 24) % 24; g.gfx.env.hour = 7.2; g.player.hp = 100; g.player.stamina = 1; }); g.ui.toast('Доброе утро! Силы восстановлены', 'good', 'bed');
  }
  private async ferris() { const g = this.g; if (!g.act({ t: 'spend', sum: 250, why: 'ferris' }).ok) return; await g.fade(() => { let bi = 0, by = 1e9; for (let i = 0; i < g.city.ferris.N; i++) { g.gfx.cabin(i, V3); if (V3.y < by) { by = V3.y; bi = i; } } this.ride = { t: 0, i: bi }; g.player.busy = 'ferris'; g.player.h.root.visible = false; }); g.ui.ride(true); }
  endRide() { if (!this.ride) return; const g = this.g; this.ride = null; g.ui.ride(false); void g.fade(() => { g.cam.cine = null; g.player.busy = null; g.player.h.root.visible = true; const p = g.city.poi.ferris; g.player.place(p.x, p.z, p.yaw, g.W); }); }
  private rideA = 0; private rideB = 0.1;
  private rideStep(dt: number) { const g = this.g, r = this.ride!; r.t += dt; g.gfx.cabin(r.i, V3); const I = g.input; this.rideA -= I.lookX * 0.005; this.rideB = Math.max(-0.6, Math.min(0.7, this.rideB + I.lookY * 0.004)); const a = this.rideA, p = V3.clone().add(new THREE.Vector3(0, -1.1, 0)); g.cam.cine = { p, t: p.clone().add(new THREE.Vector3(Math.sin(a) * Math.cos(this.rideB), -Math.sin(this.rideB), Math.cos(a) * Math.cos(this.rideB))), fov: 68 }; if (r.t > 74) this.endRide(); }
  get riding() { return !!this.ride; }
}
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
