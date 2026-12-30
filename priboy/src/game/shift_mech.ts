// Смена механика: клиент приезжает сам, рассказывает о поломке, дальше диагноз, запчасть со стеллажа, подъёмник и ключ на семнадцать.
import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import { rankOf } from '../../shared/catalog';
import type { Look } from '../../shared/wardrobe';
import { Frame } from '../world/kit';
import { KIND } from '../world/materials';
import { citizen } from './fleet';
import type { Jobs, Run } from './jobs';
import type { Ped } from './peds';
import { belly, bonnet, closeup, Guest, ink, PARTS, prop, scrap, walkTo } from './stage';

type Spot = 'hood' | 'wheel' | 'rear';
interface Fault { id: keyof typeof PARTS & string; fix: string; part: string; at: Spot; lift: number; rank: number; n: number; say: string[]; ok: string; vis?: 'steam' | 'smoke' | 'sparks' }
const FAULTS: Fault[] = [
  { id: 'belt', fix: 'Ремень генератора', part: 'ремень генератора', at: 'hood', lift: 0, rank: 1, n: 3, say: ['Свистит так, что чайки за мной летят. Думают, я их главный.', 'Утром завожу, а он визжит на весь двор. Соседи уже здороваются сквозь зубы.'], ok: 'Точно, ремень! Весь растрескался.' },
  { id: 'battery', fix: 'Аккумулятор', part: 'аккумулятор', at: 'hood', lift: 0, rank: 1, n: 3, say: ['Поворачиваю ключ, а она щёлкает и молчит. Обиделась, что ли?', 'Вчера забыл фары выключить. Сегодня толкали всем двором.'], ok: 'Банки высохли. Меняем аккумулятор.' },
  { id: 'lamp', fix: 'Лампа фары', part: 'фару', at: 'hood', lift: 0, rank: 1, n: 2, say: ['Одна фара не горит. Меня вчера приняли за мотоцикл.', 'Еду ночью, а светит один глаз. Пират, а не машина!'], ok: 'Перегорела. Ставим новую.' },
  { id: 'pads', fix: 'Тормозные колодки', part: 'тормозной диск с колодками', at: 'wheel', lift: 0.75, rank: 1, n: 4, vis: 'sparks', say: ['Торможу, а она скрежещет, как якорь по камням.', 'Педаль проваливается, и скрипит так, что пешеходы сами разбегаются.'], ok: 'Колодки до железа стёрлись!' },
  { id: 'shock', fix: 'Амортизатор', part: 'амортизатор', at: 'wheel', lift: 0.75, rank: 2, n: 4, say: ['На каждой кочке стучит спереди. Пассажиры думают, кто-то просится выйти.', 'Скачет, как лодка в шторм. Чай в подстаканнике не живёт.'], ok: 'Течёт амортизатор. Под замену.' },
  { id: 'exhaust', fix: 'Глушитель', part: 'глушитель', at: 'rear', lift: 1.2, rank: 2, n: 4, vis: 'smoke', say: ['Рычит, как трактор, хотя я просто паркуюсь.', 'Мэрия звонила. Говорят, меня слышно на маяке.'], ok: 'Глушитель прогорел насквозь.' },
  { id: 'radiator', fix: 'Радиатор', part: 'радиатор', at: 'hood', lift: 0, rank: 3, n: 4, vis: 'steam', say: ['Из-под капота пар, как из самовара! Можно чай заваривать.', 'Закипела прямо на набережной. Туристы фотографировались на фоне.'], ok: 'Радиатор дырявый. Меняем.' },
  { id: 'rings', fix: 'Поршневые кольца', part: 'поршень с кольцами', at: 'hood', lift: 0, rank: 4, n: 5, vis: 'smoke', say: ['Дымит сизым, и масло пьёт, как дед квас.', 'Сзади за мной облако. Навигатор пишет «туман».'], ok: 'Кольца залегли. Работа тонкая!' },
];
const MEN = ['Дачник Валера', 'Геннадий', 'Виталик', 'Профессор Мурин', 'Капитан Чиж', 'Сосед Боря', 'Диджей Прилив', 'Аркаша'], WOMEN = ['Тётя Люда', 'Марина', 'Света из банка', 'Бабушка Нюра', 'Алиса', 'Директор школы', 'Кира', 'Инструктор Вера'];
const BYE = ['Как новая! Спасибо, мастер!', 'Вот это руки! Всем расскажу.', 'Едет и не звучит. Волшебник!', 'Держи, заслужил. И на чай тоже.'], MEH = ['Ну… едет, и ладно.', 'Долго, конечно. Но спасибо.'];
const CARS = ['nerpa', 'volna', 'nord', 'iskra', 'val', 'bars', 'utes', 'baklan', 'laguna', 'burevestnik'];
const any = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

export function mech(J: Jobs): Run {
  const g = J.g, P = g.player, L0 = g.city.poi.mechCar, SH = g.city.poi.mechShelf, F = new Frame(L0.x, L0.z, L0.yaw), gy = g.city.ground.height(L0.x, L0.z);
  let st: 'wait' | 'come' | 'ask' | 'part' | 'back' | 'fix' | 'bye' = 'wait', t = 1.2, car: Guest | null = null, ped: Ped | null = null, look: Look | null = null, name = '', f: Fault = FAULTS[0], left: Fault[] = [], pat = 1, diag = 1, work = 0, lift = 0, want = 0, dead = false, talk = false, part: THREE.Mesh | null = null, under: THREE.Mesh | null = null, hood: THREE.Mesh | null = null, puff = 0, idle = 0, last: Fault | null = null, seat = false, leaving: Guest | null = null;
  // лапы подъёмника подводятся под пороги и едут вверх вместе с машиной
  const arms = prop(g, (b) => { ink(b, '#c8402a'); for (const s of [-1, 1]) { b.box(s * 1.5, 0.02, 0, 0.36, 0.2, 0.46); for (const e of [-1, 1]) { b.beam([s * 1.45, 0.1, e * 0.12], [s * 0.72, 0.1, e * 0.82], 0.11); b.cyl(s * 0.7, 0.1, e * 0.84, 0.09, 0.09, 0.09, 10, { cap: true }); } } ink(b, '#1d2428', KIND.matte); for (const s of [-1, 1]) for (const e of [-1, 1]) b.cyl(s * 0.7, 0.19, e * 0.84, 0.1, 0.1, 0.03, 10, { cap: true }); }); arms.position.set(L0.x, gy, L0.z); arms.rotation.y = L0.yaw; arms.visible = false; g.gfx.scene.add(arms);
  const glow = (L: Parameters<Parameters<typeof g.glows.add>[0]>[0]) => { if (g.distTo(L0.x, L0.z) < 70) { const [x, z] = F.p(0, -7); L.add(x, z, 6.5, [1, 0.93, 0.8], 0.9, 3.6); } }; g.glows.add(glow);
  // площадка под подъёмником должна быть свободна
  for (const v of [...g.vehicles]) if (v.role !== 'remote' && Math.hypot(v.x - L0.x, v.z - L0.z) < 5.5) { if (v === g.own) { g.syncCar(); g.ui.toast('Твою машину отогнали на стоянку: вызови её с телефона', 'info', 'car'); } g.dropVehicle(v); }
  setTimeout(() => { if (!dead) g.ui.say('Гоша Компрессор', 'Первый клиент уже сворачивает к нам. Встречай!', '#ff9d3c'); }, 1500);
  const clear = () => { if (car) { g.dropVehicle(car.v); car = null; } if (dead && leaving) { g.dropVehicle(leaving.v); leaving = null; } if (ped) { if (g.peds.list.includes(ped)) g.peds.remove(ped); ped = null; } scrap(part); if (P.prop === part) P.hold(null); part = null; scrap(under); scrap(hood); under = hood = null; lift = want = 0; };
  const W = (lx: number, lz: number): [number, number] => F.p(lx, lz), spec = () => car!.v.spec;
  /** Где стоит механик и куда смотрит. */
  const spot = (): { x: number; z: number; yaw: number; tx: number; ty: number; tz: number } => { const s = spec(), [lx, lz, ax, ay, az] = f.at === 'hood' ? [0.12, -s.L / 2 - 0.42, 0, 0.72, -s.L / 2 + 0.3] : f.at === 'wheel' ? [s.W / 2 + 0.5, -s.wb / 2, s.W / 2 - 0.1, s.R, -s.wb / 2] : [-s.W * 0.2, s.L / 2 + 0.36, -s.W * 0.2, 0.3, s.L / 2 - 0.4], [x, z] = W(lx, lz), [tx, tz] = W(ax, az); return { x, z, yaw: Math.atan2(tx - x, tz - z), tx, ty: gy + lift + ay, tz }; };
  const shot = () => { const s = spec(), [cx, cy, cz, tx, tz] = f.at === 'hood' ? [2.35, 1.72, -s.L / 2 - 1.55, -0.5, -s.L / 2 + 0.1] : f.at === 'wheel' ? [2.95, 1.7, -s.wb / 2 - 2.15, 0.55, -s.wb / 2 + 0.55] : [2.15, 1.5, s.L / 2 + 2.05, -0.75, s.L / 2 - 0.1], [x, z] = W(cx, cz), [X, Z] = W(tx, tz); g.cam.cine = { p: new THREE.Vector3(x, gy + cy, z), t: new THREE.Vector3(X, gy + 0.95 + lift * 0.35, Z), fov: 50 }; };
  const spawn = () => {
    const R = g.city.roads, r = rankOf(g.save.jobs.mech?.xp ?? 0), all = FAULTS.filter((q) => q.rank <= r && q !== last); f = last = FAULTS.find((q) => q.id === J.force) ?? any(all); let from: { x: number; z: number } | null = null, bq = 420; for (let i = 0; i < 40; i++) { const a = J.far(70, 220, L0.x, L0.z); if (g.visible(a.rx, a.rz, 6) && g.distTo(a.rx, a.rz) < 150) continue; if (g.vehiclesNear(a.rx, a.rz, 9)) continue; const q = R.length(a.rx, a.rz, L0.x, L0.z); if (q > 75 && q < bq) { bq = q; from = { x: a.rx, z: a.rz }; } } if (!from) { t = 1; return; }
    const id = any(CARS), v = g.addVehicle(id, citizen(id), 'job', from.x, from.z, 0); v.dirt = 0.55 + Math.random() * 0.4; car = new Guest(g, v, { x: L0.x, z: L0.z, yaw: L0.yaw + Math.PI }, from); under = prop(g, (b) => belly(b, v.spec.L, v.spec.W, v.spec.wb, v.spec.gc)); under.visible = false; v.group.add(under); st = 'come'; pat = 1; diag = 1; work = 0; left = [];
  };
  const out = () => { // клиент выходит
    const v = car!.v; look = g.crew.out(v); v.driver = 0; const d = v.door(1); ped = g.peds.add(d.x, d.z, { st: 'idle', t: 1e9, yaw: v.body.yaw, look }); ped.h.mode = 'free'; name = any(look.sex ? WOMEN : MEN); g.audio.at('door', v.x, v.z); st = 'ask'; seat = false;
  };
  const ask = async () => {
    if (talk || !ped || !look) return; talk = true; const r = rankOf(g.save.jobs.mech?.xp ?? 0), pool = FAULTS.filter((q) => q !== f && q.rank <= Math.max(3, r)).sort(() => Math.random() - 0.5).slice(0, 2); left = [f, ...pool].sort(() => Math.random() - 0.5);
    try { await closeup(g, ped, name, spec().name.replace(/«|»/g, ''), '#ffc44d', look, async (say, q) => { await say(any(f.say)); for (;;) { const i = await q('Ну что, мастер, лечится?', left.map((x) => x.fix)); if (left[i] === f) { await say(f.ok); return; } diag -= 0.5; await say(['Это я уже менял. Не помогло.', 'Да нет, тут что-то другое…'][diag > 0.4 ? 0 : 1]); left.splice(i, 1); } }); } catch { /* разговор прерван концом смены */ }
    talk = false; if (dead || !car) return; st = 'part'; want = f.lift; if (f.at === 'hood') { const v = car.v; hood = prop(g, (b) => bonnet(b, v)); v.group.add(hood); g.audio.at('hood', v.x, v.z); } if (want) g.audio.at('lift', L0.x, L0.z); ped.mode = ped.h.mode = 'phone';
  };
  const take = async () => { if (st !== 'part') return; g.audio.sfx('open'); if (!(await g.busyFor(`Ищешь: ${f.part}`, 1.1)) || dead || st !== 'part') return; part = prop(g, PARTS[f.id]); P.hold(part); g.audio.sfx('pick'); st = 'back'; };
  const fix = async () => {
    if (st !== 'back' || talk) return; talk = true; st = 'fix'; const s = spot(); P.hold(null); P.place(s.x, s.z, s.yaw, g.W); P.busy = 'fix'; P.h.mode = 'work'; if (part) { part.position.set(s.tx, s.ty, s.tz); part.rotation.set(0, s.yaw, 0); g.gfx.scene.add(part); } shot(); const r = rankOf(g.save.jobs.mech?.xp ?? 0);
    const v = await g.ui.skill({ kind: 'bolt', title: f.fix, sub: `${spec().name}, ${f.at === 'wheel' ? 'переднее колесо' : f.at === 'rear' ? 'снизу, у багажника' : 'под капотом'}`, rounds: f.n, zone: 50 - Math.min(12, r * 1.5), speed: 150 + r * 7, hit: (good, i) => { const q = spot(); if (good) { g.fx.sparks(q.tx, q.ty + 0.05, q.tz, 5); if (car) car.v.body.land = 4; } else { pat = Math.max(0, pat - 0.06); g.fx.smoke(q.tx, q.ty, q.tz, 1.4, true); } void i; } });
    P.busy = null; P.h.mode = 'free'; g.cam.cine = null; g.cam.snap(); talk = false; if (dead || !car) return;
    if (!v) { pat = Math.max(0, pat - 0.15); st = 'back'; if (part) P.hold(part); g.ui.toast('Сорвалось. Соберись и попробуй ещё раз', 'bad', 'wrench'); return; }
    work = v; scrap(part); scrap(hood); part = hood = null; if (f.at === 'hood') g.audio.at('hood', L0.x, L0.z); want = 0; if (f.lift) g.audio.at('lift', L0.x, L0.z); g.audio.sfx('check'); car.v.dirt = 0.04; st = 'bye'; t = f.lift ? 1.5 : 0.6; idle = 0; if (ped) { ped.mode = ped.h.mode = 'cheer'; }
    const q = clamp(0.5 * work + 0.2 * clamp(diag, 0, 1) + 0.3 * pat, 0, 1); g.ui.say(name, q > 0.62 ? any(BYE) : any(MEH), '#ffc44d'); for (let i = 0; i < 14; i++) { const [x, z] = W((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 4.4); g.fx.spawn({ x, y: gy + lift + 0.7 + Math.random() * 0.8, z, vy: 0.5, life: 0.7 + Math.random() * 0.5, r0: 0.05, r1: 0.01, c: [1.7, 2, 2], a: 1, add: 1 }); }
    J.pay(q, 0, q > 0.85 ? 'Ювелирная работа' : 'Машина готова', `${f.fix}, ${spec().name}`);
  };
  /** Пар, дым и искры: поломку видно и слышно издалека. */
  const signs = (dt: number) => { if (!car || !f.vis || st === 'bye' || (puff -= dt) > 0) return; const v = car.v, s = Math.sin(v.body.yaw), c = Math.cos(v.body.yaw), h = v.spec.L / 2; puff = f.vis === 'sparks' ? 0.09 : 0.11; if (f.vis === 'steam') g.fx.spawn({ x: v.x + s * (h - 0.5) + (Math.random() - 0.5) * 0.7, y: v.body.y + v.spec.hood, z: v.z + c * (h - 0.5) + (Math.random() - 0.5) * 0.7, vy: 1.3 + Math.random() * 0.7, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4, life: 1.5, r0: 0.16, r1: 1.1, c: [0.92, 0.95, 0.98], a: 0.3 }); else if (f.vis === 'smoke') { if (car.st !== 'stay') g.fx.spawn({ x: v.x - s * (h + 0.1), y: v.body.y + 0.3, z: v.z - c * (h + 0.1), vx: -s, vz: -c, vy: 0.5, life: 1.8, r0: 0.18, r1: 1.4, c: f.id === 'rings' ? [0.4, 0.48, 0.62] : [0.16, 0.16, 0.17], a: 0.32 }); } else if (v.body.braking && v.body.speed > 1.5) g.fx.sparks(v.x + s * v.spec.wb * 0.5 + c * v.spec.W * 0.45, v.body.y + 0.2, v.z + c * v.spec.wb * 0.5 - s * v.spec.W * 0.45, 2); };
  return {
    stop: () => { dead = true; g.glows.delete(glow); clear(); scrap(arms); if (P.busy === 'fix') { P.busy = null; P.h.mode = 'free'; } },
    update: (dt) => {
      g.extra = g.extra.filter((x) => x.pr !== 99); const far = g.distTo(L0.x, L0.z); if (far > 90) { if ((idle += dt) > 20) { J.stop('Ты ушёл с СТО. Смена окончена'); return; } } else idle = 0; car?.update(dt); signs(dt);
      if (car) { const v = car.v; lift += clamp(want - lift, -0.62 * dt, 0.55 * dt); if (lift > 0.002 || car.st === 'stay') v.body.y = gy + lift; if (under) under.visible = lift > 0.12; arms.visible = car.st === 'stay'; arms.position.y = gy + Math.max(0, lift + v.spec.gc - 0.24); }
      else arms.visible = false;
      if (st === 'ask' || st === 'part' || st === 'back' || st === 'fix') pat = Math.max(0, pat - dt / (st === 'fix' ? 220 : 105)); const meter = { k: pat, label: 'Терпение клиента' }, at = (x: number, z: number, label: string, icon: string, run: () => void, r = 1.9) => { g.goal = { x, z, label, icon, r: 0.9, color: '#ffc44d' }; g.extra.push({ x, z, y: gy, r, label, icon, run, pr: 99 }); };
      if (st === 'wait') { g.goal = null; g.ui.objective({ icon: 'wrench', title: 'Жди клиента', sub: 'Бокс свободен, инструмент на щите' }); if ((t -= dt) <= 0) spawn(); }
      else if (st === 'come') { g.goal = null; g.ui.objective({ icon: 'car', title: `Подъезжает ${spec().name}`, sub: 'Не стой на пути, пусть заедет на подъёмник' }); if (car!.st === 'stay') out(); }
      else if (st === 'ask') { const [x, z] = W(2.75, -1.1); if (ped && !talk && walkTo(g, ped, x, z, dt)) { ped.yaw = damp(ped.yaw, ped.yaw + Math.atan2(Math.sin(Math.atan2(P.x - ped.x, P.z - ped.z) - ped.yaw), Math.cos(Math.atan2(P.x - ped.x, P.z - ped.z) - ped.yaw)), 5, dt); } g.ui.objective({ icon: 'chat', title: 'Прими машину', sub: `${name}, ${spec().name}`, meter }); if (ped) at(ped.x, ped.z, 'Что случилось?', 'chat', () => void ask(), 2.4); if (talk) g.goal = null; }
      else if (st === 'part') { g.ui.objective({ icon: 'box', title: `Возьми ${f.part}`, sub: 'Стеллаж в боксе, у левой стены', meter }); at(SH.x, SH.z, 'Взять запчасть', 'box', () => void take()); }
      else if (st === 'back') { const s = spot(), ready = Math.abs(lift - want) < 0.03; if (!P.prop && part && !P.busy) P.hold(part); g.ui.objective({ icon: 'wrench', title: ready ? 'Поставь запчасть' : 'Подъёмник идёт вверх', sub: f.at === 'wheel' ? 'Переднее колесо, со стороны ворот' : f.at === 'rear' ? 'Зайди сзади' : 'Подойди к капоту', meter }); at(s.x, s.z, 'Чинить', 'wrench', () => { if (ready) void fix(); }, 1.5); }
      else if (st === 'fix') g.goal = null; else if (st === 'bye' && car) { g.goal = null; g.ui.objective({ icon: 'check', title: 'Готово!', sub: 'Клиент забирает машину' }); t -= dt; if (ped && t <= 0 && lift < 0.02) { const d = car.v.door(1); if (walkTo(g, ped, d.x, d.z, dt, 2)) { g.peds.remove(ped); ped = null; seat = true; g.audio.at('door', car.v.x, car.v.z); car.v.driver = -9; t = 0.7; } } else if (!ped && seat && t <= 0 && car.st === 'stay') { car.leave(); g.audio.at('honk', car.v.x, car.v.z, 0.6); } if (car.st === 'go' && Math.hypot(car.v.x - L0.x, car.v.z - L0.z) > 26 && !leaving) { leaving = car; car = null; under = null; st = 'wait'; t = 2 + Math.random() * 3; } else if (car.st === 'gone') { clear(); st = 'wait'; t = 2; } }
      if (leaving) { leaving.update(dt); if (leaving.st === 'gone') { g.dropVehicle(leaving.v); leaving = null; } }
    },
  };
}
