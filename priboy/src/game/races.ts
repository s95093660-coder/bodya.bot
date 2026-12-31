// Уличные гонки: соперники с настоящей физикой, контрольные точки и дрифт на очки.
import { RACES, type RaceDef } from '../../shared/catalog';
import type { TeamRace } from '../../shared/proto';
import { clamp, dist, type V2 } from '../core/math';
import { SPEC } from '../entities/carspec';
import { collideCars } from './carbody';
import { Driver } from './driver';
import { Marker } from './fx';
import type { Game } from './game';
import { lanePath } from './lanes';
import { Vehicle } from './vehicle';

/** Живой соперник из команды: k — пройденный путь в точках трассы. */
export interface Racer { id: number; name: string; k: number; place: number; ms: number; off: boolean }
interface Rival { v: Vehicle; d: Driver; name: string; lap: number; prev: number; fin: number; off: number }
/** Центры кругов на парковке, м от точки старта. */
const ZONES: V2[] = [{ x: -28, z: -18 }, { x: 20, z: -16 }, { x: 18, z: 25 }, { x: -30, z: 24 }, { x: -4, z: 4 }, { x: -30, z: -2 }, { x: 20, z: 4 }];
/** Очки дрифта за первое, второе и третье место. */
const DRIFT = [14000, 7000, 2500];
const NAMES = ['Рыжий', 'Компот', 'Ника Дрифт', 'Боцман', 'Турбо-Витя', 'Мадам Шторм', 'Кеша 3000', 'Седой'];
export class Races {
  g: Game; def: RaceDef | null = null; rivals: Rival[] = []; st: 'off' | 'grid' | 'run' | 'end' = 'off'; private path: V2[] = []; private t = 0; private cp = 0; private cps: V2[] = []; private lap = 0; private mark = new Marker('#ffc44d', 6, 3.4); private mark2 = new Marker('#25c2b7', 5, 2.2); pts = 0; private last = 4; private place = 1; private off = 0; /** Гонка с друзьями: кто едет, когда старт по часам сервера. */ crew: Racer[] | null = null; private at0 = 0; private tellT = 0; private sent = 0;
  constructor(g: Game) { this.g = g; g.gfx.scene.add(this.mark.mesh, this.mark2.mesh); }
  get active() { return this.st !== 'off'; }
  /** На время гонки трафик расходится. */
  get closed() { return this.st !== 'off' && this.def?.kind === 'race'; }
  best(id: string) { return this.g.save.races[id]?.best ?? 0; }

  async start(id: string) {
    const g = this.g, R = RACES.find((r) => r.id === id)!; if (this.active) return; if (!g.save.cars.length) { g.ui.toast('Для гонок нужна своя машина', 'info', 'car'); return; } if (g.police.stars) { g.ui.toast('Сначала оторвись от полиции', 'bad', 'siren'); return; }
    if (g.save.cars[g.save.active]?.id === 'strizh' && R.kind === 'race') { g.ui.toast('На мопеде не пустят — нужна машина', 'info', 'car'); return; } g.jobs.stop(); g.syncCar(); if ((g.save.cars[g.save.active]?.hp ?? 0) < 25) { g.ui.toast('Машина разбита, сначала почини', 'bad', 'wrench'); return; } if (!g.act({ t: 'raceFee', id }).ok) return;
    g.ui.closeAll(); this.crew = null; this.at0 = 0; await g.fade(() => {
      this.def = R; this.st = 'grid'; this.t = 3.8; this.last = 4; this.lap = 0; this.cp = 0; this.pts = 0; this.off = 0; g.inRace = true; g.traffic.clear(); g.peds.clear(); g.forceOut();
      if (R.kind === 'drift') { const p = g.city.poi.mallpark, v = g.spawnOwn(p.x, p.z, p.yaw)!; if (v.fuel < 0.3) v.fuel = 0.3; g.enter(v); g.cam.yaw = p.yaw; g.cam.snap(); return; }
      const { at, loop } = this.track(R);
      const m = at(3, 0), v = g.spawnOwn(m.x, m.z, m.yaw)!; if (v.fuel < 0.35) { v.fuel = 0.35; v.refreshPower(); } g.enter(v); g.cam.yaw = m.yaw; g.cam.snap();
      R.rivals.forEach((id, i) => { const p = at(i % 2 ? 1 : 2 - i, i % 2 ? 1 : i ? 1 : 0.9), c = new Vehicle(id, { paint: ['#ff4a26', '#1f5fa8', '#ffb52e', '#7a4fd0'][i % 4], look: { rim: SPEC[id].rim, spoiler: 1 } }, 'race'); const q = i === 0 ? at(0, 0) : i === 1 ? at(1, 1) : at(2, 0); void p; c.body.place(q.x, q.z, q.yaw, g.city.ground); c.driver = -3; g.gfx.scene.add(c.group); const d = new Driver(); d.skill = 0.66 + i * 0.07 + Math.min(0.12, (g.save.races[R.id]?.wins ?? 0) * 0.02); d.max = SPEC[id].top * 0.92; d.setPath(this.path, loop); this.rivals.push({ v: c, d, name: NAMES[(i * 3 + R.fee) % NAMES.length], lap: 0, prev: 0, fin: 0, off: (i - 1) * 1.1 }); });
      for (let k = 0; k < 40; k++) for (let a = 0; a < this.rivals.length; a++) { collideCars(this.rivals[a].v.body, v.body); for (let b = a + 1; b < this.rivals.length; b++) collideCars(this.rivals[a].v.body, this.rivals[b].v.body); } for (const c of [v.body, ...this.rivals.map((r) => r.v.body)]) { c.vx = c.vz = c.w = 0; }
    }); this.aim(); g.ui.mode('race');
  }
  /** Трасса гонки: точки пути, отметки и места на старте. */
  private track(R: RaceDef) {
    const g = this.g, raw: V2[] = []; for (let i = 1; i < R.path.length; i++) { const a = g.city.roads.byId.get(R.path[i - 1])!, b = g.city.roads.byId.get(R.path[i])!, r = g.city.roads.route(a.x, a.z, b.x, b.z); raw.push(...(i === 1 ? r : r.slice(1))); }
    this.path = lanePath(g.city.roads, raw); const n = this.path.length, loop = R.path[0] === R.path[R.path.length - 1]; const step = Math.max(8, Math.round(75 / 7)); this.cps = []; for (let i = 8 + step; i < n - 3; i += step) this.cps.push(this.path[i]); this.cps.push(this.path[loop ? 6 : n - 2]); this.hint = 0;
    const at = (row: number, side: number) => { const i = Math.max(1, 6 - row * 1), p = this.path[i], q = this.path[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; return { x: p.x + (dz / l) * side * 2.2, z: p.z - (dx / l) * side * 2.2, yaw: Math.atan2(dx, dz) }; }; return { at, loop };
  }
  /** Почему сейчас нельзя ехать с командой. Пустая строка — можно. */
  why(R: RaceDef): string { const g = this.g, c = g.save.cars[g.save.active]; return !c ? 'Для гонки нужна своя машина' : c.id === 'strizh' ? 'На мопеде не пустят — нужна машина' : (g.own?.hp ?? c.hp) < 25 ? 'Машина разбита, сначала почини' : this.active || g.fading ? 'Сейчас не до гонки' : g.police.stars ? 'Сначала оторвись от полиции' : g.save.rub < R.fee ? 'Не хватает на взнос' : ''; }
  /** Гонка с командой: соперники живые, старт общий по часам сервера, места присуждает он же. */
  async team(id: string, at0: number, l: { net: number; id: number; name: string }[]) {
    const g = this.g, R = RACES.find((r) => r.id === id), S = g.net.social, no = R ? this.why(R) : 'Нет такой гонки'; if (no || !R) { g.ui.toast(no, 'bad', 'flag'); S.send({ t: 'trace', do: 'off' }); return; } g.jobs.stop(); g.syncCar(); if (!g.act({ t: 'raceFee', id }).ok) { S.send({ t: 'trace', do: 'off' }); return; }
    const me = Math.max(0, l.findIndex((q) => q.id === S.pid)); g.ui.closeAll(); this.crew = l.filter((q) => q.id !== S.pid).map((q) => ({ id: q.id, name: q.name, k: 0, place: 0, ms: 0, off: false })); this.at0 = at0; this.sent = 0;
    await g.fade(() => {
      this.def = R; this.st = 'grid'; this.t = 9; this.last = 4; this.lap = 0; this.cp = 0; this.pts = 0; this.off = 0; g.inRace = true; g.traffic.clear(); g.peds.clear(); g.forceOut(); const p = this.track(R).at(me >> 1, me % 2 ? 1 : -1), v = g.spawnOwn(p.x, p.z, p.yaw)!; if (v.fuel < 0.35) { v.fuel = 0.35; v.refreshPower(); } g.enter(v); g.cam.yaw = p.yaw; g.cam.snap();
    }); if (this.st === 'grid') { this.aim(); g.ui.mode('race'); }
  }
  /** Новости о соперниках: ход, финиш, сход. */
  mate(m: Extract<TeamRace, { do: 'at' | 'fin' | 'off' }>) {
    const g = this.g, L = this.crew; if (!L) return; const q = L.find((x) => x.id === m.id); if (m.do === 'at') { if (q) q.k = m.k; return; }
    if (m.do === 'fin') { if (!q) { if (this.st === 'run' || this.st === 'grid') this.finish(m.place, m.ms); return; } q.place = m.place; q.ms = m.ms; g.ui.toast(`${q.name}: ${m.place}-е место`, 'info', 'flag'); g.ui.raceMates?.(); return; }
    if (q) { q.off = true; if (this.active) g.ui.toast(`${q.name}: ${m.why ?? 'сход с дистанции'}`, 'info', 'flag'); g.ui.raceMates?.(); } else if (this.active && this.st !== 'end') { g.ui.toast('Сервер не подтвердил заезд', 'bad', 'flag'); this.finish(0); }
  }
  private aim() { const g = this.g; if (!this.def || this.def.kind === 'drift') return; const p = this.cps[this.cp], q = this.cps[(this.cp + 1) % this.cps.length], fin = this.isLast(); this.mark.set(p.x, g.city.ground.height(p.x, p.z), p.z, 6.5, 3.6); this.mark.color(fin ? '#ff5a3c' : '#ffc44d'); if (!fin) this.mark2.set(q.x, g.city.ground.height(q.x, q.z), q.z, 5, 2); else this.mark2.hide(); g.goal = { x: p.x, z: p.z, label: fin ? 'Финиш' : '', icon: 'flag', far: true }; }
  private isLast() { return this.cp === this.cps.length - 1 && this.lap >= (this.def?.laps ?? 1) - 1; }
  /** Во сколько раз дороже занос в этой точке: в круге втрое, мимо — почти даром. */
  mult(x: number, z: number) { return this.st === 'run' && this.def?.kind === 'drift' ? (dist(x, z, this.mark.x, this.mark.z) < this.mark.r + 1.5 ? 1.5 : 0.2) : 1; }
  private zone = 0;
  private zones(t: number) { const n = Math.floor(t / 15); if (n === this.zone && this.mark.mesh.visible) return; const p = this.g.city.poi.mallpark, q = ZONES[(n * 3) % ZONES.length], x = p.x + q.x, z = p.z + q.z; this.zone = n; this.mark.set(x, this.g.city.ground.height(x, z), z, 11, 2.2); this.mark.color('#ffc44d'); if (n) { this.g.ui.count('Новый круг'); this.g.audio.sfx('check'); } }
  /** Очки из заноса. */
  drifted(n: number) { if (this.st === 'run' && this.def?.kind === 'drift') { this.pts += n; this.g.audio.sfx('ok'); } }

  update(dt: number) {
    if (this.st === 'off') return; const g = this.g, R = this.def!, me = g.player.car;
    if (this.st === 'grid') { if (this.at0) this.t = (this.at0 - g.store.now()) / 1000 + 0.6; else this.t -= dt; const n = Math.max(0, Math.ceil(this.t - 0.6)); /* кадр мог задержаться: опоздавший стартует сразу */ if (n < this.last && n >= 0 && !g.fading) { this.last = n; if (n > 0 && n <= 3) { g.ui.count(String(n)); g.audio.sfx('beep'); } else if (n === 0) { g.ui.count('Вперёд!'); g.audio.sfx('go'); this.st = 'run'; this.t = 0; g.player.busy = null; } } if (this.st === 'grid') g.player.busy = 'grid'; for (const r of this.rivals) r.v.sync(0, 10, 0, true); if (this.st === 'grid') return; }
    if (this.at0) this.t = (g.store.now() - this.at0) / 1000; else this.t += dt; for (const r of this.rivals) this.rival(r, dt);
    if (this.st === 'end') return; if (!me) { this.finish(0); return; }
    if (R.kind === 'drift') { const left = 90 - this.t; this.zones(this.t); g.goal = { x: this.mark.x, z: this.mark.z, label: 'Очки ×3', icon: 'target', far: true }; g.ui.objective({ icon: 'flag', title: 'Дрифт', sub: `Круг втрое дороже. Золото от ${DRIFT[0].toLocaleString('ru-RU')}`, timer: left, big: String(Math.round(this.pts + g.driftPts)) }); if (dist(me.x, me.z, g.city.poi.mallpark.x, g.city.poi.mallpark.z) > 150) { g.ui.toast('Ты уехал с площадки', 'bad', 'flag'); this.finish(0); return; } if (left <= 0) { this.pts += Math.round(g.driftPts); this.finish(1 + DRIFT.filter((n) => this.pts < n).length); } return; }
    const p = this.cps[this.cp]; if (dist(p.x, p.z, me.x, me.z) < 9.5) { g.audio.sfx('check'); if (this.isLast()) { if (!this.crew) { this.finish(1 + this.rivals.filter((r) => r.fin).length); return; } if (!this.sent) { this.sent = this.t; g.net.social.send({ t: 'trace', do: 'fin' }); } else if (this.t - this.sent > 5) this.finish(0); return; } this.cp++; if (this.cp >= this.cps.length) { this.cp = 0; this.lap++; g.ui.count(`Круг ${this.lap + 1}`); } this.aim(); }
    // место: сравниваем пройденный путь
    const n = this.path.length, my = this.gone(me); this.place = 1 + this.rivals.filter((r) => r.fin || r.lap * n + r.d.i % n > my).length + (this.crew ?? []).filter((q) => !q.off && (q.place || q.k > my)).length; if (this.crew && (this.tellT -= dt) <= 0) { this.tellT = 0.5; g.net.social.send({ t: 'trace', do: 'at', k: my }); } g.ui.objective({ icon: 'flag', title: R.name, sub: R.laps > 1 ? `Круг ${this.lap + 1} из ${R.laps}` : `Отметка ${this.cp + 1} из ${this.cps.length}`, clock: this.t, big: `${this.place}/${this.rivals.length + 1 + (this.crew ?? []).filter((q) => !q.off).length}` });
    const d = this.path.reduce((m, q) => Math.min(m, dist(q.x, q.z, me.x, me.z)), 1e9); this.off = d > 45 ? this.off + dt : 0; if (this.off > 12 || this.t > 420) { g.ui.toast('Ты сошёл с трассы', 'bad', 'flag'); this.finish(0); }
  }
  private hint = 0;
  /** Пройденный путь в точках трассы. У черты круг ещё не засчитан, а точки уже пошли сначала: добавляем целый круг. */
  private gone(me: { x: number; z: number }) { const n = this.path.length, i = this.near(me.x, me.z); return this.lap * n + i + (i < 14 && this.cp === this.cps.length - 1 && this.cps.length > 2 ? n : 0); }
  private near(x: number, z: number) { const n = this.path.length; let b = this.hint, bd = 1e9; for (let k = -6; k < 26; k++) { const i = (this.hint + k + n) % n, d = dist(this.path[i].x, this.path[i].z, x, z); if (d < bd) { bd = d; b = i; } } if (bd > 40) { for (let i = 0; i < n; i++) { const d = dist(this.path[i].x, this.path[i].z, x, z); if (d < bd) { bd = d; b = i; } } } this.hint = b; return b; }
  private rival(r: Rival, dt: number) {
    const g = this.g, b = r.v.body, me = g.player.car, n = this.path.length; if (r.fin) { b.step(dt, { thr: 0, brk: b.vf > 1 ? 0.6 : 0, steer: 0, hand: b.speed < 1 }, g.W); return; }
    // лёгкая резинка: отставшие чуть прибавляют, лидеры чуть ждут
    if (me && this.st === 'run') { const my = this.gone(me), his = r.lap * n + (r.d.i % n), k = clamp((his - my) / 40, -1, 1); b.mAcc = 1.15 - k * 0.2; r.d.max = r.v.spec.top * (0.92 - k * 0.12); }
    let av = r.off; for (const o of [...this.rivals.map((x) => x.v), ...(me ? [me] : [])]) { if (o === r.v) continue; const dx = o.x - b.x, dz = o.z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw), f = dx * s + dz * c, l = dx * c - dz * s; if (f > 0 && f < 9 && Math.abs(l) < 2.2 && o.body.speed < b.speed + 1) av += l > 0 ? 2.4 : -2.4; }
    b.step(dt, r.d.drive(b, dt, clamp(av, -3, 3)), g.W); b.takeImpact(); for (const o of this.rivals) if (o !== r) collideCars(b, o.v.body); const i = r.d.i % n; if (r.d.loop) { if (i < r.prev - n / 2) r.lap++; r.prev = i; if (r.lap >= this.def!.laps && i >= 5) r.fin = this.t; } else if (r.d.done || r.d.i >= n - 4) r.fin = this.t;
  }
  private finish(place: number, ms = 0) {
    const g = this.g, R = this.def!, C = this.crew; if (C && !place) g.net.social.send({ t: 'trace', do: 'off' }); this.st = 'end'; this.mark.hide(); this.mark2.hide(); g.goal = null; g.ui.objective(null); const tm = R.kind === 'drift' ? Math.round(this.pts) : ms || Math.round(this.t * 1000), b0 = this.best(R.id), r = place ? g.act({ t: 'race', id: R.id, place, time: tm }, true) : null; if (place) { g.story.on('race', R.id); if (place === 1) { g.audio.sfx('win'); g.fx.confetti(g.px, g.py, g.pz, 60); g.story.on('win', R.id); } else g.audio.sfx('ok'); }
    const rec = place > 0 && (R.kind === 'drift' ? tm > b0 : b0 === 0 || tm < b0); void g.ui.raceEnd(R, place, tm, rec, r, C).then((again: boolean) => { this.end(); if (again) { if (C) g.net.social.race(R); else void this.start(R.id); } else void g.ad(); });
  }
  private end() { const g = this.g; for (const r of this.rivals) r.v.dispose(); this.rivals = []; this.crew = null; this.at0 = 0; this.st = 'off'; this.def = null; g.inRace = false; g.player.busy = null; g.ui.objective(null); g.ui.mode(g.player.car ? 'car' : 'foot'); g.goal = null; this.mark.hide(); this.mark2.hide(); g.syncCar(); g.peds.fill(g.px, g.pz, g.cam.yaw, g.gfx.env.hour, g.gfx.env.wet); }
  abort() { if (!this.active || this.st === 'end') return; if (this.crew) this.g.net.social.send({ t: 'trace', do: 'off' }); this.end(); }
}
