// Игра вместе: серверы, друзья, команда, метки, приглашения. Хранит то, что прислал сервер, и рассказывает об этом игре.
import { RACES, type RaceDef } from '../../shared/catalog';
import { hourAt, OWN_TONE, skyAt, SKY_NAME, type Sky } from '../../shared/climate';
import type { Card, Friend, Mate, OwnRoom, RoomInfo, ServerMsg, World } from '../../shared/proto';
import { damp, dampAngle, dist } from '../core/math';
import type { Game } from '../game/game';
import type { Net } from './net';

/** Где сейчас товарищ по команде: x, z — сглаженные, st: 0 пешком, 1 за рулём, 2 пассажир. */
export interface Spot { x: number; z: number; yaw: number; tx: number; tz: number; ty: number; st: number; t: number }
export interface Mark { x: number; z: number; name: string }
/** Цвета мест в команде: у всех участников одинаковые, поэтому «жёлтый» понятен каждому. */
export const TEAM_COLOR = ['#5cb8ff', '#ffd24a', '#ff86b8', '#b08cff'];
/** Помощь засчитывается, если друг не дальше этого расстояния, м. Так же считает сервер. */
const BESIDE = 130;
const HI = ['Привет!', 'Едем вместе?', 'Жди, сейчас буду', 'За мной!', 'Нужна помощь', 'Спасибо!', 'Отлично сделано', 'Пока!'];
export const PHRASES = HI;

export class Social {
  pid = 0; num = ''; private key = '';
  rooms: RoomInfo[] = []; room: RoomInfo | null = null; own: OwnRoom | null = null; /** общие серверы, которые видны до входа */ seen: { l: RoomInfo[]; own: boolean; at: number } | null = null;
  friends: Friend[] = []; team: Mate[] = []; lead = 0;
  spots = new Map<number, Spot>(); marks = new Map<number, Mark>();
  /** Код из ссылки-приглашения: отдаём серверу один раз. */
  join = '';
  private g: Game; private n: Net; private beside = new Map<number, number>(); private ticks = 0; private sent: Mark | null = null; private markT = 0;
  constructor(g: Game, n: Net) { this.g = g; this.n = n; }

  // ── Кто есть кто ──────────────────────────────────────────────────────────
  get on() { return this.n.online; }
  mate(pid: number): Mate | undefined { return pid === this.pid ? undefined : this.team.find((m) => m.id === pid); }
  /** Товарищи без самого игрока. */
  get mates(): Mate[] { return this.team.filter((m) => m.id !== this.pid); }
  friend(pid: number): Friend | undefined { return this.friends.find((f) => f.id === pid && f.st === 'ok'); }
  get asks(): Friend[] { return this.friends.filter((f) => f.st === 'in'); }
  color(pid: number): string { const i = this.team.findIndex((m) => m.id === pid); return i < 0 ? '#8bd450' : TEAM_COLOR[i % TEAM_COLOR.length]; }
  isLead() { return this.lead === this.pid; }
  /** Ссылка, по которой друг попадает на тот же сервер и сразу в друзья. */
  get link(): string { const s = this.n.site || (typeof location === 'undefined' ? '' : location.origin); return this.num ? `${s}/?join=${this.num}-${this.key}` : ''; }

  // ── Время и погода ────────────────────────────────────────────────────────
  private get tone() { return this.room?.tone ?? 0; }
  hour(now: number): number { const w = this.room?.world; return w && w.hour >= 0 ? w.hour : hourAt(now, this.tone); }
  sky(now: number): Sky { return this.room?.world?.sky || skyAt(now, this.tone); }
  /** Сколько машин на улицах: хозяин личного сервера может убрать поток или удвоить. */
  get cars(): number { return [0, 1, 1.6][this.room?.world?.cars ?? 1]; }
  /** Часы и погода на любом сервере из списка. */
  static look(r: RoomInfo, now: number) { const h = r.world && r.world.hour >= 0 ? r.world.hour : hourAt(now, r.tone), s = r.world?.sky || skyAt(now, r.tone); return { h, s, text: SKY_NAME[s] }; }

  // ── Команды серверу ───────────────────────────────────────────────────────
  send(m: Record<string, unknown> & { t: string }) { this.n.send(m); }
  go(r: { id?: string; code?: string; to?: number; own?: 1 }) { this.send({ t: 'room', ...r }); }
  add(w: { num?: string; name?: string; net?: number; id?: number }) { this.send({ t: 'friend', do: 'add', ...w }); }
  tie(what: 'yes' | 'no' | 'del' | 'block' | 'free', id: number) { this.send({ t: 'friend', do: what, id }); }
  call(w: { id?: number; net?: number }) { this.send({ t: 'team', do: 'ask', ...w }); }
  crew(what: 'yes' | 'no' | 'leave' | 'out' | 'lead', id = 0) { this.send({ t: 'team', do: what, id }); }
  host(w: { do: 'get' | 'make' | 'set' | 'code' | 'kick'; name?: string; world?: World; id?: number }) { this.send({ t: 'own', ...w }); }
  /** Зовёт команду на гонку. */
  race(R: RaceDef) { const g = this.g, no = g.races.why(R); if (no) { g.ui.toast(no, 'info', 'flag'); return; } if (!this.mates.some((m) => m.on && m.room === this.room?.id)) { g.ui.toast('Команда сейчас не на этом сервере', 'info', 'users'); return; } this.send({ t: 'trace', do: 'go', id: R.id }); g.ui.closeAll(); g.ui.toast('Ждём ответа команды', 'info', 'flag'); }
  list() { this.send({ t: 'rooms' }); this.send({ t: 'friend', do: 'list' }); }
  door(v: 0 | 1 | 2) { this.g.store.set.door = v; this.g.store.saveSettings(); this.send({ t: 'door', v }); }
  /** Список серверов до входа: его отдаёт сайт. */
  async peek(site: string): Promise<void> {
    if (!site) return; try { const r = await fetch(`${site}/servers`, { cache: 'no-store' }); if (!r.ok) return; const j = (await r.json()) as { l: RoomInfo[]; own: boolean }; if (Array.isArray(j.l)) this.seen = { l: j.l, own: !!j.own, at: Date.now() }; } catch { /* нет связи: список появится после входа */ }
  }
  /** Что показывать в списке: живой, если мы в сети, иначе последний увиденный. */
  get all(): RoomInfo[] { const l = this.on ? this.rooms : (this.seen?.l ?? []); return this.room && !this.room.host ? l.map((r) => (r.id === this.room!.id ? { ...r, n: this.n.count || r.n } : r)) : l; }

  // ── События сервера ───────────────────────────────────────────────────────
  welcome(m: Extract<ServerMsg, { t: 'welcome' }>, back: boolean) {
    this.pid = m.pid; this.num = m.num; this.key = m.key; this.rooms = m.rooms; const was = this.room?.id; this.room = m.room; this.join = ''; this.keep(); if (!back) { this.reset(); this.own = null; }
    this.send({ t: 'friend', do: 'list' }); const d = this.g.store.set.door; if (d) this.send({ t: 'door', v: d }); if (back) { this.sent = null; if (was && was !== m.room.id) this.arrive('Прежний сервер заполнился'); }
    if (m.asks) this.g.ui.toast(m.asks === 1 ? 'Есть заявка в друзья' : `Заявок в друзья: ${m.asks}`, 'info', 'users');
  }
  private reset() { this.calls = []; this.friends = []; this.team = []; this.lead = 0; this.spots.clear(); this.marks.clear(); this.beside.clear(); this.ticks = 0; this.sent = null; }
  /** Вышли из сети: дальше город живёт по своим часам. */
  left() { this.reset(); this.room = null; this.own = null; this.num = ''; }
  private keep() { const S = this.g.store.set, id = this.room?.id ?? ''; if (S.room !== id) { S.room = id; this.g.store.saveSettings(); } }
  /** Переезд на другой сервер: короткое затемнение, новые часы и погода. */
  private arrive(why = '') {
    const g = this.g, r = this.room!; this.spots.clear(); const show = () => { g.climate(true); };
    void (g.fading || !g.started ? Promise.resolve(show()) : g.fade(() => { g.ui.closeAll(); show(); g.settle(g.cam.yaw); })).then(() => { if (g.started) { g.audio.sfx('ok'); g.ui.banner(r.name, why || (r.host ? `Личный сервер, хозяин ${r.host}` : r.n > 1 ? `В городе ${r.n} игроков` : 'Ты здесь первый, зови друзей'), r.host ? 'key' : 'users'); } });
  }

  /** Сообщение сервера. false — оно не про компанию, пусть разбирается сеть. */
  take(m: ServerMsg): boolean {
    const g = this.g, U = g.ui;
    switch (m.t) {
      case 'room': this.room = m.room; this.n.count = m.room.n; this.keep(); this.arrive(m.why); U.refresh(); return true;
      case 'rooms': this.rooms = m.l; U.refresh(); return true;
      case 'world': if (this.room) { this.room = { ...this.room, world: m.world }; g.climate(false); } U.refresh(); return true;
      case 'own': this.own = m.own; U.refresh(); return true;
      case 'tip': U.toast(m.m, m.k ?? 'info', m.i ?? 'users'); if (m.k === 'bad') g.audio.sfx('deny'); return true;
      case 'friends': this.friends = m.l; U.refresh(); return true;
      case 'friend': this.person(m.f, m.ev); return true;
      case 'team': this.crewNow(m.l, m.lead); return true;
      case 'invite': this.invited(m.from, m.room); return true;
      case 'mates': this.where(m.l); return true;
      case 'mark': if (m.x === undefined || m.z === undefined) this.marks.delete(m.id); else this.marks.set(m.id, { x: m.x, z: m.z, name: m.name ?? '' }); return true;
      case 'go': void this.jump(m.x, m.z, m.yaw, m.name); return true;
      case 'ride': g.ride.set(m.id, m.seat, m.why); return true;
      case 'share': g.audio.sfx('cash'); U.reward(`Помощь: ${m.name}`, { ok: true, rub: m.rub, xp: m.xp }, 'Доля за работу вместе'); return true;
      case 'trace':
        if (m.do === 'ask') this.dare(m.id, m.name); else if (m.do === 'start') void g.races.team(m.id, m.at, m.l); else g.races.mate(m); return true;
      default: return false;
    }
  }
  private person(f: Friend, ev: 'ask' | 'new' | 'on' | 'off' | 'move' | 'gone') {
    const U = this.g.ui, i = this.friends.findIndex((q) => q.id === f.id), was = this.friends[i]; if (ev === 'gone') { if (i >= 0) this.friends.splice(i, 1); } else if (i >= 0) this.friends[i] = { ...was, ...f }; else this.friends.push(f);
    if (ev === 'ask') { void U.card({ key: 'fr' + f.id, look: f.look, color: '#8bd450', title: f.name, text: `Хочет дружить. ${f.lvl} уровень`, yes: 'Дружить', no: 'Нет', ttl: 14 }).then((y) => { if (y !== null) this.tie(y ? 'yes' : 'no', f.id); }); }
    else if (ev === 'new') { this.g.audio.sfx('ok'); U.toast(`${f.name} теперь у тебя в друзьях`, 'good', 'heart'); } else if (ev === 'on' && !was?.on) U.toast(`${f.name} в игре${f.room ? `: ${f.room.name}` : ''}`, 'good', 'users');
    U.refresh();
  }
  private crewNow(l: Mate[], lead: number) {
    const was = new Set(this.team.map((m) => m.id)), g = this.g; this.team = l; this.lead = lead; for (const m of l) if (!was.has(m.id) && was.size) g.audio.sfx('ok');
    const ids = new Set(l.map((m) => m.id)); for (const k of [...this.spots.keys()]) if (!ids.has(k) || !l.find((m) => m.id === k)?.on) this.spots.delete(k); for (const k of [...this.marks.keys()]) if (!ids.has(k)) this.marks.delete(k);
    if (!l.length) { this.beside.clear(); this.ticks = 0; this.sent = null; } else if (!was.size) { g.audio.sfx('level'); this.beside.clear(); this.ticks = 0; } g.ui.refresh();
  }
  /** Приглашения, на которые ещё не ответили: их видно в окне команды. */
  calls: { from: Card; room: string; until: number }[] = [];
  private invited(from: Card, room: string) { this.g.audio.sfx('sms'); this.calls = this.calls.filter((c) => c.from.id !== from.id && c.until > this.g.time); this.calls.push({ from, room, until: this.g.time + 85 }); this.g.ui.refresh(); void this.g.ui.card({ key: 'tm' + from.id, look: from.look, color: '#5cb8ff', title: from.name, text: room ? `Зовёт в команду на сервер «${room}»` : 'Зовёт в команду', yes: 'Идём', no: 'Нет', ttl: 20 }).then((y) => { if (y !== null) this.answer(from.id, y); }); }
  answer(id: number, y: boolean) { this.calls = this.calls.filter((c) => c.from.id !== id); this.crew(y ? 'yes' : 'no', id); this.g.ui.refresh(); }
  private dare(id: string, name: string) {
    const R = RACES.find((r) => r.id === id), g = this.g; if (!R) return; const m = this.team.find((q) => q.name === name), no = g.races.why(R);
    if (no) { g.ui.toast(`${name} зовёт на гонку. ${no}`, 'info', 'flag'); this.send({ t: 'trace', do: 'no' }); return; }
    g.audio.sfx('sms'); void g.ui.card({ key: 'rc', look: m?.look, icon: 'flag', color: '#ff9a4d', title: `Гонка: ${R.name}`, text: `${name} зовёт. Взнос ${g.ui.rub(R.fee)}`, yes: 'Еду', no: 'Нет', ttl: 18 }).then((y) => this.send({ t: 'trace', do: y ? 'yes' : 'no' }));
  }
  /** Перенос к другу: ищем рядом с ним свободное место не на проезжей части. */
  private async jump(x: number, z: number, yaw: number, name: string) {
    const g = this.g, C = g.city; if (g.fading || g.races.active) return; let b = { x, z }, bs = 1e9;
    for (let r = 2.5; r < 26; r += 1.6) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, s = r + (C.ground.surf(X, Z) === 1 ? 30 : 0) + Math.abs(C.ground.height(X, Z) - C.ground.height(x, z)) * 6; if (s < bs && C.ground.height(X, Z) > 0.25 && C.col.free(X, Z, 0.5)) { bs = s; b = { x: X, z: Z }; } }
    g.jobs.stop('Смена окончена: поездка к другу'); g.ui.closeAll(); await g.fade(() => g.teleport(b.x, b.z, Math.atan2(x - b.x, z - b.z) || yaw)); g.ui.toast(`Ты рядом: ${name}`, 'good', 'users');
  }
  /** Дважды в секунду: где товарищи. По этим же отметкам считаем, кто помогает с заказом. */
  private where(l: [number, number, number, number, number][]) {
    const g = this.g, now = g.time; this.ticks++; const ids = new Set<number>();
    for (const [id, x, z, yaw, st] of l) {
      ids.add(id); const s = this.spots.get(id); if (s) { s.tx = x; s.tz = z; s.ty = yaw; s.st = st; s.t = now; if (dist(s.x, s.z, x, z) > 90) { s.x = x; s.z = z; } } else this.spots.set(id, { x, z, yaw, tx: x, tz: z, ty: yaw, st, t: now });
      if (dist(x, z, g.px, g.pz) <= BESIDE) this.beside.set(id, (this.beside.get(id) ?? 0) + 1);
    }
    for (const k of [...this.spots.keys()]) if (!ids.has(k)) this.spots.delete(k);
  }
  /** Сколько друзей помогает с текущим заказом. */
  get helpers(): number { const t = Math.max(8, this.ticks); let n = 0; for (const v of this.beside.values()) if (v >= t * 0.4) n++; return n; }
  /** Новый заказ: помощь считаем заново. */
  order() { this.beside.clear(); this.ticks = 0; }

  update(dt: number) {
    const g = this.g; for (const [id, s] of this.spots) { const p = this.peer(id); if (p) { s.x = p.x; s.z = p.z; s.yaw = p.yaw; } else { s.x = damp(s.x, s.tx, 3, dt); s.z = damp(s.z, s.tz, 3, dt); s.yaw = dampAngle(s.yaw, s.ty, 4, dt); } }
    // команда видит, куда мы едем
    if (!this.on || !this.team.length || (this.markT -= dt) > 0) return; this.markT = 1.6; const T = g.races.active || g.ride.on ? null : (g.way ?? (g.goal && !g.goal.far ? g.goal : null)), s = this.sent; if (!T) { if (s) { this.sent = null; this.send({ t: 'mark' }); } return; }
    if (s && dist(s.x, s.z, T.x, T.z) < 9 && s.name === T.label) return; this.sent = { x: T.x, z: T.z, name: T.label }; this.send({ t: 'mark', x: T.x, z: T.z, name: T.label.slice(0, 40) });
  }
  /** Живая фигура игрока по постоянному номеру, если он в поле зрения. */
  peer(pid: number) { for (const p of this.n.peers.values()) if (p.pid === pid && p.buf.length) return p; return undefined; }
}
export { OWN_TONE };
