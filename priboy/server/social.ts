// Игра вместе: друзья, команды, поездки в одной машине, личные серверы, гонки с друзьями.
import { JOB, levelOf, RACES } from '../shared/catalog.ts';
import { apply, cleanName, SHARE } from '../shared/economy.ts';
import { FRIENDS_MAX, NET_CARS, OWN_PLACES, OWN_PLACES_VIP, SEATS, TEAM_MAX, type Card, type Friend, type Mate, type OwnRoom, type ServerMsg } from '../shared/proto.ts';
import type { PlayerRow } from './db.ts';
import type { Client, Hub } from './hub.ts';
import { cleanWorld, Room } from './rooms.ts';
import { badName } from './words.ts';

interface Team {
  lead: number;
  l: number[];
  marks: Map<number, { x: number; z: number; name: string }>;
  race: Race | null;
}
interface Race {
  id: string;
  from: number;
  /** Кто согласился ехать. */
  yes: Set<number>;
  until: number;
  at: number;
  /** Кто ещё на трассе. */
  run: Set<number>;
  fin: number[];
}
/** Приглашение в команду живёт полторы минуты. */
const ASK = 90000;
const MINUTE = 60000;
/** Друг помогает, если держится рядом: дальше этого расстояния помощь не считается, м. */
const BESIDE = 130;
/** Награда за приведённого друга, когда он дорастёт до четвёртого уровня. */
const HOST_GIFT = { rub: 15000, pearl: 10 };
const GUEST_GIFT = { rub: 10000, pearl: 5 };
const INVITES = 20;

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '').slice(0, 12);

export class Social {
  private hub: Hub;
  /** Команда каждого игрока. */
  private team = new Map<number, Team>();
  private asks = new Map<string, number>();
  constructor(hub: Hub) {
    this.hub = hub;
  }

  // ── Общие помощники ───────────────────────────────────────────────────────
  private tip(c: Client | undefined, m: string, k: 'good' | 'bad' | 'info' = 'info', i = 'users') {
    c?.send({ t: 'tip', m, k, i });
  }
  /** Игрок, который сейчас на связи. */
  private on(player: number): Client | undefined {
    const c = this.hub.players.get(player);
    return c?.ws && c.save ? c : undefined;
  }
  private card(c: Client): Card {
    const s = c.save!;
    return { id: c.player, name: s.name, lvl: levelOf(s.xp).lvl, vip: s.vip > Date.now(), look: c.look ?? s.look };
  }
  private rowCard(p: PlayerRow): Card {
    const c = this.hub.players.get(p.id);
    if (c?.save) return this.card(c);
    return { id: p.id, name: p.name, lvl: levelOf(p.xp).lvl, vip: p.vip > Date.now(), look: this.hub.db.load(p, Date.now()).look };
  }
  /** Кого имеет в виду игрок: соседа по сетевому номеру или знакомого по номеру профиля. */
  private who(c: Client, m: Record<string, unknown>): number {
    if (m.net !== undefined) return c.room?.live.get(num(m.net))?.player ?? 0;
    return Math.trunc(num(m.id));
  }
  near(a: Client, b: Client, r: number) {
    return !!a.pose && !!b.pose && a.room === b.room && Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z) <= r;
  }

  message(c: Client, m: Record<string, unknown>, now: number) {
    switch (m.t) {
      case 'rooms':
        return c.allow(now, 2) ? c.send({ t: 'rooms', l: this.hub.list() }) : undefined;
      case 'room':
        return this.goRoom(c, m, now);
      case 'own':
        return this.own(c, m, now);
      case 'friend':
        return this.friend(c, m, now);
      case 'team':
        return this.teamMsg(c, m, now);
      case 'mark':
        return this.mark(c, m);
      case 'go':
        return this.go(c, Math.trunc(num(m.id)), now);
      case 'ride':
        return m.id ? this.board(c, num(m.id), now) : this.getOff(c);
      case 'door':
        c.door = m.v === 1 || m.v === 2 ? m.v : 0;
        if (c.door === 2) for (const o of this.riders(c)) this.getOff(o, 'Водитель попросил выйти');
        return;
      case 'drop': {
        const o = c.room?.live.get(num(m.id));
        return o?.ride?.id === c.id ? this.getOff(o, 'Водитель попросил выйти') : undefined;
      }
      case 'trace':
        return this.race(c, m, now);
    }
  }
  /** Игрок вошёл: сначала читаем его связи, а когда он на месте — рассказываем друзьям и возвращаем его в команду. */
  hello(c: Client, ready: boolean) {
    if (!ready) {
      for (const t of this.hub.db.ties(c.player)) if (t.mine) (t.st === 'ok' ? c.friends : t.st === 'block' ? c.blocked : c.asked).add(t.id);
      return;
    }
    this.presence(c, 'on');
    const t = this.team.get(c.player);
    if (t) this.sendTeam(t);
  }
  /** Игрок отключился. Место в команде остаётся за ним, пока сервер его ждёт. */
  left(c: Client) {
    this.getOff(c);
    for (const o of this.riders(c)) this.getOff(o, 'Водитель пропал со связи');
    this.presence(c, 'off');
    const t = this.team.get(c.player);
    if (!t) return;
    this.raceOut(t, c.player, 'потерял связь');
    this.sendTeam(t);
  }
  /** Сервер перестал ждать игрока. */
  forget(player: number) {
    this.quit(player);
  }
  moved(c: Client) {
    this.presence(c, 'move');
    const t = this.team.get(c.player);
    if (t) this.sendTeam(t);
  }
  /** Внешность, имя или уровень изменились. */
  changed(c: Client) {
    const t = this.team.get(c.player);
    if (t) this.sendTeam(t);
  }
  /** Профиль удалён. */
  erased(player: number) {
    this.quit(player);
    this.hub.rooms.delete(`own:${player}`);
    for (const o of this.hub.players.values()) {
      if (o.friends.delete(player)) this.sendFriends(o);
      o.asked.delete(player);
      o.blocked.delete(player);
    }
  }

  // ── Серверы ───────────────────────────────────────────────────────────────
  private goRoom(c: Client, m: Record<string, unknown>, now: number) {
    if (now - c.roomAt < 4000 || !c.allow(now, 8)) return this.tip(c, 'Не так быстро: подожди пару секунд', 'info', 'clock');
    let to: Room | undefined;
    if (m.own) {
      to = this.openOwn(c.player);
      if (!to) return this.tip(c, 'Сначала создай свой сервер', 'info', 'key');
    } else if (m.code !== undefined) {
      const row = this.hub.db.ownByCode(digits(m.code));
      if (!row) return this.tip(c, 'Сервера с таким кодом нет', 'bad', 'key');
      to = this.openOwn(row.player);
      if (to) c.pass.add(to.id);
    } else if (m.to !== undefined) {
      const o = this.on(Math.trunc(num(m.to)));
      if (!o?.room || !(c.friends.has(o.player) || this.mates(c, o))) return this.tip(c, 'Друг сейчас не в игре', 'info', 'users');
      to = o.room;
      c.pass.add(to.id);
    } else to = this.hub.rooms.get(String(m.id ?? ''));
    if (!to) return this.tip(c, 'Этот сервер закрыт', 'bad', 'cloud');
    if (to === c.room) return this.tip(c, 'Ты уже здесь', 'info', 'users');
    const no = this.closed(c, to, now);
    if (no) return this.tip(c, no, 'bad', 'lock');
    c.roomAt = now;
    this.hub.move(c, to);
  }
  /** Почему игроку сюда нельзя. Пустая строка — можно. */
  closed(c: Client, to: Room, now: number): string {
    if (to.owner && to.owner !== c.player) {
      if ((to.out.get(c.player) ?? 0) > now) return 'Хозяин закрыл тебе вход';
      if (!c.pass.has(to.id) && !c.friends.has(to.owner)) return 'Сюда пускают по коду';
    }
    return to.full ? `На сервере «${to.name}» нет мест` : '';
  }
  /** Поднимает личный сервер игрока из базы, если он ещё не открыт. */
  openOwn(owner: number): Room | undefined {
    const { hub } = this;
    const id = `own:${owner}`;
    const live = hub.rooms.get(id);
    if (live) return live;
    const row = hub.db.own(owner);
    const p = hub.db.byId(owner);
    if (!row || !p || !hub.cfg.own || [...hub.rooms.values()].filter((r) => r.owner).length >= hub.cfg.own) return undefined;
    const r = new Room(id, row.name, (hub.players.get(owner)?.save?.vip ?? p.vip) > Date.now() ? OWN_PLACES_VIP : OWN_PLACES, 99);
    r.owner = owner;
    r.host = p.name;
    r.code = row.code;
    r.world = cleanWorld(JSON.parse(row.world));
    hub.rooms.set(id, r);
    return r;
  }
  private own(c: Client, m: Record<string, unknown>, now: number) {
    const { hub } = this;
    if (!hub.cfg.own) return this.tip(c, 'Личные серверы здесь выключены', 'info', 'key');
    if (!c.allow(now, 4)) return;
    const id = `own:${c.player}`;
    if (m.do === 'make' || m.do === 'set') {
      const was = hub.db.own(c.player);
      const raw = m.name === undefined ? '' : cleanName(m.name);
      if (m.name !== undefined && (raw.length < 2 || badName(raw))) return this.tip(c, 'Такое имя не подойдёт', 'bad', 'alert');
      const name = raw || was?.name || `Гавань ${c.save!.name}`.slice(0, 18).trim();
      const world = cleanWorld(m.world ?? (was ? JSON.parse(was.world) : {}));
      hub.db.ownSave({ player: c.player, name, world: JSON.stringify(world) }, now);
      const r = hub.rooms.get(id);
      if (r) {
        r.name = name;
        r.world = world;
        for (const o of r.live.values()) o.send({ t: 'world', world });
      }
    } else if (m.do === 'code') {
      if (!hub.db.own(c.player)) return;
      const code = hub.db.ownCode(c.player, now);
      const r = hub.rooms.get(id);
      if (r) r.code = code;
    } else if (m.do === 'kick') {
      const r = hub.rooms.get(id);
      const o = r && [...r.live.values()].find((q) => q.player === Math.trunc(num(m.id)));
      if (r && o && o !== c) {
        r.out.set(o.player, now + 60 * MINUTE);
        o.pass.delete(id);
        hub.move(o, hub.best(), 'Хозяин попросил тебя уйти с его сервера');
      }
    }
    c.send({ t: 'own', own: this.ownInfo(c.player) });
  }
  private ownInfo(player: number): OwnRoom | null {
    const row = this.hub.db.own(player);
    if (!row) return null;
    const r = this.hub.rooms.get(`own:${player}`);
    const vip = (this.hub.players.get(player)?.save?.vip ?? 0) > Date.now();
    return {
      code: row.code,
      name: row.name,
      world: cleanWorld(JSON.parse(row.world)),
      n: r?.live.size ?? 0,
      max: r?.max ?? (vip ? OWN_PLACES_VIP : OWN_PLACES),
      l: r ? [...r.live.values()].map((o) => ({ id: o.player, name: o.save!.name, lvl: levelOf(o.save!.xp).lvl })) : [],
    };
  }
  /** Пустые личные серверы закрываются через десять минут; код при этом не меняется. */
  tidy(now: number) {
    for (const r of this.hub.rooms.values()) if (r.owner && !r.live.size && now - r.empty > 10 * MINUTE) this.hub.rooms.delete(r.id);
    for (const [k, t] of this.asks) if (now - t > ASK) this.asks.delete(k);
  }

  // ── Друзья ────────────────────────────────────────────────────────────────
  private friendInfo(id: number, st: Friend['st']): Friend | null {
    const o = this.on(id);
    if (o) {
      const show = st === 'ok';
      return { ...this.card(o), st, on: show, seen: Date.now(), ...(show && o.room ? { room: { id: o.room.id, name: o.room.name }, doing: this.doing(o) } : {}) };
    }
    const p = this.hub.db.byId(id);
    return p ? { ...this.rowCard(p), st, on: false, seen: p.seen } : null;
  }
  private doing(o: Client): string {
    if (o.guard.job && Object.hasOwn(JOB, o.guard.job)) return JOB[o.guard.job as keyof typeof JOB].name;
    return o.ride ? 'Едет с другом' : o.pose?.car ? 'За рулём' : 'Гуляет';
  }
  sendFriends(c: Client) {
    const l: Friend[] = [];
    for (const t of this.hub.db.ties(c.player)) {
      if (t.st !== 'ok' && t.st !== 'ask') continue;
      const f = this.friendInfo(t.id, t.st === 'ok' ? 'ok' : t.mine ? 'out' : 'in');
      if (f) l.push(f);
    }
    c.send({ t: 'friends', l });
  }
  /** Заявок, на которые игрок ещё не ответил. */
  waiting(player: number) {
    return this.hub.db.ties(player).filter((t) => !t.mine).length;
  }
  private presence(c: Client, ev: 'on' | 'off' | 'move') {
    for (const id of c.friends) {
      const o = this.on(id);
      if (!o) continue;
      const f = { ...this.card(c), st: 'ok' as const, on: ev !== 'off', seen: Date.now(), ...(ev !== 'off' && c.room ? { room: { id: c.room.id, name: c.room.name } } : {}) };
      o.send({ t: 'friend', f, ev });
    }
  }
  private friend(c: Client, m: Record<string, unknown>, now: number) {
    const { db } = this.hub;
    if (m.do === 'list') return c.allow(now, 6) ? this.sendFriends(c) : undefined;
    if (!c.allow(now, 4)) return this.tip(c, 'Не так быстро', 'info', 'clock');
    if (m.do === 'add') {
      let id = m.net !== undefined || m.id !== undefined ? this.who(c, m) : 0;
      if (m.id !== undefined && !this.seen(c, id)) id = 0;
      if (m.num !== undefined) id = db.byPhone(digits(m.num));
      else if (typeof m.name === 'string') id = db.byName(cleanName(m.name))?.id ?? 0;
      return this.ask(c, id, now);
    }
    const id = Math.trunc(num(m.id));
    if (!id || id === c.player) return;
    const o = this.on(id);
    if (m.do === 'yes') {
      if (db.tie(id, c.player)?.st !== 'ask') return this.sendFriends(c);
      if (c.friends.size >= FRIENDS_MAX) return this.tip(c, `Друзей может быть не больше ${FRIENDS_MAX}`, 'bad');
      this.bind(c.player, id, now);
    } else if (m.do === 'no') {
      if (db.tie(id, c.player)?.st === 'ask') db.tieSet(id, c.player, 'no', now);
    } else if (m.do === 'del') {
      if (db.tie(c.player, id)?.st === 'ok') db.tieDel(id, c.player);
      if (db.tie(c.player, id)?.st !== 'block') db.tieDel(c.player, id);
      c.friends.delete(id);
      c.asked.delete(id);
      if (o?.friends.delete(c.player)) this.sendFriends(o);
    } else if (m.do === 'block') {
      if (db.tie(id, c.player)?.st !== 'block') db.tieDel(id, c.player);
      db.tieSet(c.player, id, 'block', now);
      c.friends.delete(id);
      c.asked.delete(id);
      c.blocked.add(id);
      if (o?.friends.delete(c.player)) this.sendFriends(o);
      if (this.mates(c, id)) this.quit(c.player);
      this.tip(c, 'Больше ты этого игрока не услышишь', 'good', 'shield');
    } else if (m.do === 'free') {
      if (db.tie(c.player, id)?.st === 'block') db.tieDel(c.player, id);
      c.blocked.delete(id);
    }
    this.sendFriends(c);
  }
  /** Видел ли игрок этого человека: рядом на сервере, в команде или в своих связях. */
  private seen(c: Client, id: number) {
    return this.mates(c, id) || [...(c.room?.live.values() ?? [])].some((o) => o.player === id) || !!this.hub.db.tie(id, c.player);
  }
  private ask(c: Client, id: number, now: number) {
    const { db } = this.hub;
    const p = id ? db.byId(id) : undefined;
    if (!p) return this.tip(c, 'Такого игрока нет', 'bad', 'user');
    if (id === c.player) return this.tip(c, 'Это ты сам', 'info', 'user');
    if (c.friends.has(id)) return this.tip(c, `${p.name} уже в друзьях`);
    if (c.friends.size + c.asked.size >= FRIENDS_MAX) return this.tip(c, `Друзей и заявок может быть не больше ${FRIENDS_MAX}`, 'bad');
    const his = db.tie(id, c.player);
    if (his?.st === 'ask') return this.bind(c.player, id, now);
    const mine = db.tie(c.player, id);
    c.blocked.delete(id);
    // отказал или закрылся от нас — заявка молча ждёт, чтобы не было ссор и назойливости
    const quiet = his?.st === 'block' || mine?.st === 'no' || mine?.st === 'ask';
    if (mine?.st !== 'no') db.tieSet(c.player, id, 'ask', now);
    c.asked.add(id);
    this.tip(c, `Заявка отправлена: ${p.name}`, 'good');
    const o = this.on(id);
    if (o && !quiet) o.send({ t: 'friend', f: { ...this.card(c), st: 'in', on: true, seen: now }, ev: 'ask' });
    this.sendFriends(c);
  }
  /** Делает игроков друзьями и сообщает обоим. */
  bind(a: number, b: number, now: number) {
    const { db } = this.hub;
    db.tieSet(a, b, 'ok', now);
    db.tieSet(b, a, 'ok', now);
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const c = this.on(x);
      if (!c) continue;
      c.asked.delete(y);
      c.blocked.delete(y);
      c.friends.add(y);
      const f = this.friendInfo(y, 'ok');
      if (f) c.send({ t: 'friend', f, ev: 'new' });
    }
  }
  /** Вход по ссылке «Играем вместе»: сразу друзья, один сервер и одна команда. */
  invited(c: Client, code: string, fresh: boolean, now: number): Room | undefined {
    const { db } = this.hub;
    const m = /^(\d{7})-([0-9a-f]{6})$/.exec(code);
    if (/^\d{6}$/.test(code)) {
      const row = db.ownByCode(code);
      const r = row && this.openOwn(row.player);
      if (r) c.pass.add(r.id);
      return r;
    }
    const host = m && db.sign(m[1]) === m[2] ? db.byPhone(m[1]) : 0;
    if (!host || host === c.player || db.tie(host, c.player)?.st === 'block') return undefined;
    if (fresh) db.invite(c.player, host, now);
    const mine = db.ties(host).filter((t) => t.st === 'ok').length;
    if (db.tie(c.player, host)?.st !== 'ok' && mine < FRIENDS_MAX) this.bind(c.player, host, now);
    c.host = host;
    const o = this.on(host);
    if (o?.room) c.pass.add(o.room.id);
    return o?.room ?? undefined;
  }
  /** Гость вошёл в город: ставим его в команду того, кто позвал. */
  meet(c: Client, now: number) {
    const o = this.on(c.host);
    c.host = 0;
    if (!o) return;
    this.tip(o, `${c.save!.name} пришёл по твоей ссылке`, 'good', 'gift');
    if (o.room === c.room && this.size(o.player) < TEAM_MAX && !this.team.has(c.player)) this.enlist(o.player, c, now);
  }
  /** Приведённый друг освоился — награда обоим. */
  grown(c: Client) {
    const { hub } = this;
    if (levelOf(c.save!.xp).lvl < 4) return;
    const host = hub.db.inviter(c.player);
    if (!host) return;
    const n = hub.db.invitePaid(c.player, host);
    const name = c.save!.name;
    const row = hub.db.byId(host);
    hub.gift(c.player, GUEST_GIFT.rub, GUEST_GIFT.pearl, 'Пришёл по приглашению друга');
    this.tip(c, `Подарок за приход по приглашению: ${GUEST_GIFT.rub} ₽ и ${GUEST_GIFT.pearl} жемчужин`, 'good', 'gift');
    if (!row || n > INVITES) return;
    hub.gift(host, HOST_GIFT.rub, HOST_GIFT.pearl, `Привёл друга: ${name}`);
    this.tip(this.on(host), `${name} освоился в городе. Тебе ${HOST_GIFT.rub} ₽ и ${HOST_GIFT.pearl} жемчужин`, 'good', 'gift');
  }

  // ── Команда ───────────────────────────────────────────────────────────────
  size(player: number) {
    return this.team.get(player)?.l.length ?? 1;
  }
  mates(c: Client, o: Client | number): boolean {
    const t = this.team.get(c.player);
    return !!t && t === this.team.get(typeof o === 'number' ? o : o.player);
  }
  /** Все, кто в команде с игроком и сейчас на связи. */
  crew(player: number, self = false): Client[] {
    return (this.team.get(player)?.l ?? []).filter((id) => self || id !== player).map((id) => this.on(id)).filter((c) => !!c);
  }
  private sendTeam(t: Team) {
    const l: Mate[] = [];
    for (const id of t.l) {
      const c = this.hub.players.get(id);
      if (c?.save) l.push({ ...this.card(c), net: c.ws ? c.id : 0, on: !!c.ws, room: c.room?.id ?? '', roomName: c.room?.name ?? '' });
    }
    for (const id of t.l) this.on(id)?.send({ t: 'team', lead: t.lead, l });
  }
  private teamMsg(c: Client, m: Record<string, unknown>, now: number) {
    if (!c.allow(now, 3)) return;
    const id = this.who(c, m);
    const t = this.team.get(c.player);
    if (m.do === 'leave') return this.quit(c.player);
    if (m.do === 'ask') {
      const o = this.on(id);
      if (!o || o === c) return this.tip(c, 'Этот игрок сейчас не в игре', 'info');
      if (this.mates(c, o)) return this.tip(c, 'Вы уже в одной команде');
      if ((t?.l.length ?? 1) >= TEAM_MAX) return this.tip(c, `В команде не больше ${TEAM_MAX} человек`, 'bad');
      const key = `${c.player}>${id}`;
      if (now - (this.asks.get(key) ?? 0) < 15000) return this.tip(c, 'Приглашение уже отправлено');
      this.tip(c, `Зовём в команду: ${o.save!.name}`, 'good');
      if (o.blocked.has(c.player)) return;
      this.asks.set(key, now);
      return o.send({ t: 'invite', from: this.card(c), room: o.room === c.room ? '' : (c.room?.name ?? '') });
    }
    if (m.do === 'yes' || m.do === 'no') {
      const key = `${id}>${c.player}`;
      const at = this.asks.get(key);
      this.asks.delete(key);
      const o = this.on(id);
      if (!at || now - at > ASK || !o) return m.do === 'yes' ? this.tip(c, 'Приглашение устарело', 'info') : undefined;
      if (m.do === 'no') return this.tip(o, `${c.save!.name} сейчас не может`, 'info');
      if (this.size(id) >= TEAM_MAX) return this.tip(c, 'В этой команде уже нет мест', 'bad');
      this.quit(c.player);
      this.enlist(id, c, now);
      if (o.room && o.room !== c.room) {
        c.pass.add(o.room.id);
        const no = this.closed(c, o.room, now);
        if (no) this.tip(c, no, 'bad', 'lock');
        else this.hub.move(c, o.room);
      }
      return;
    }
    if (!t || t.lead !== c.player || !t.l.includes(id) || id === c.player) return;
    if (m.do === 'out') {
      this.tip(this.on(id), 'Командир убрал тебя из команды', 'info');
      this.quit(id);
    } else if (m.do === 'lead') {
      t.lead = id;
      this.sendTeam(t);
    }
  }
  private enlist(host: number, c: Client, now: number) {
    let t = this.team.get(host);
    if (!t) {
      t = { lead: host, l: [host], marks: new Map(), race: null };
      this.team.set(host, t);
    }
    t.l.push(c.player);
    this.team.set(c.player, t);
    for (const o of this.crew(host, true)) {
      o.beside.clear();
      o.besideAt = now;
      this.tip(o, o === c ? 'Ты в команде' : `${c.save!.name} в команде`, 'good');
    }
    this.sendTeam(t);
    for (const [id, k] of t.marks) c.send({ t: 'mark', id, ...k });
  }
  private quit(player: number) {
    const t = this.team.get(player);
    if (!t) return;
    this.raceOut(t, player, 'вышел из команды');
    t.l = t.l.filter((id) => id !== player);
    this.team.delete(player);
    this.on(player)?.send({ t: 'team', lead: 0, l: [] });
    const name = this.hub.players.get(player)?.save?.name;
    if (t.marks.delete(player)) for (const id of t.l) this.on(id)?.send({ t: 'mark', id: player });
    if (t.l.length < 2) {
      for (const id of t.l) {
        this.team.delete(id);
        this.on(id)?.send({ t: 'team', lead: 0, l: [] });
        this.tip(this.on(id), 'Команда распалась', 'info');
      }
      return;
    }
    if (t.lead === player) t.lead = t.l.find((id) => this.on(id)) ?? t.l[0];
    for (const id of t.l) if (name) this.tip(this.on(id), `${name} вышел из команды`, 'info');
    this.sendTeam(t);
  }
  /** Метка на карте, которую видит вся команда. */
  private mark(c: Client, m: Record<string, unknown>) {
    const t = this.team.get(c.player);
    if (!t) return;
    const off = m.x === undefined;
    const k = { x: Math.round(num(m.x)), z: Math.round(num(m.z)), name: String(m.name ?? '').replace(/[<>&"']/g, '').slice(0, 40) };
    if (off) t.marks.delete(c.player);
    else t.marks.set(c.player, k);
    for (const o of this.crew(c.player)) o.send({ t: 'mark', id: c.player, ...(off ? {} : k) });
  }
  /** Перенестись к другу: не чаще раза в минуту. */
  private go(c: Client, id: number, now: number) {
    const o = this.on(id);
    if (!o?.pose || o.room !== c.room || !(c.friends.has(id) || this.mates(c, id))) return this.tip(c, 'Друг не на этом сервере', 'info');
    if (now - c.goAt < MINUTE) return this.tip(c, `Следующий перенос через ${Math.ceil((MINUTE - now + c.goAt) / 1000)} с`, 'info', 'clock');
    if (c.ride) this.getOff(c);
    c.goAt = now;
    c.send({ t: 'go', x: o.pose.x, z: o.pose.z, yaw: o.pose.yaw, name: o.save!.name });
  }
  /** Дважды в секунду: где друзья по команде и сколько времени они рядом. */
  tick(now: number) {
    const seen = new Set<Team>();
    for (const t of this.team.values()) {
      if (seen.has(t)) continue;
      seen.add(t);
      const all = t.l.map((id) => this.on(id)).filter((c) => !!c?.pose) as Client[];
      for (const c of all) {
        const l = all.filter((o) => o !== c && o.room === c.room).map((o) => [o.player, Math.round(o.pose!.x), Math.round(o.pose!.z), Math.round(o.pose!.yaw * 100) / 100, o.ride ? 2 : o.pose!.car ? 1 : 0] as [number, number, number, number, number]);
        if (l.length) c.send({ t: 'mates', l });
        for (const o of all) if (o !== c && (o.ride?.id === c.id || this.near(c, o, BESIDE))) c.beside.set(o.player, (c.beside.get(o.player) ?? 0) + 1);
      }
      const r = t.race;
      if (r && !r.at && now > r.until) this.raceGo(t, now);
      if (r?.at && now > r.at + 8 * MINUTE) t.race = null;
    }
  }

  // ── Общая оплата ──────────────────────────────────────────────────────────
  /** Кто помогал с заказом: был рядом хотя бы сорок процентов времени. */
  helpers(c: Client, now: number): Client[] {
    const ticks = Math.max(8, (now - c.besideAt) / 500);
    return this.crew(c.player).filter((o) => (c.beside.get(o.player) ?? 0) >= ticks * 0.4);
  }
  /** Новый заказ: считаем помощь заново. */
  order(c: Client, now: number) {
    c.beside.clear();
    c.besideAt = now;
  }
  share(c: Client, help: Client[], rub: number, xp: number, job: string, now: number) {
    for (const o of help) {
      const r = apply(o.save!, { t: 'share', rub: Math.round((rub * SHARE) / 10) * 10, xp: Math.round(xp * SHARE) }, now);
      if (!r.ok) continue;
      o.dirty = true;
      o.send({ t: 'save', n: o.n, s: o.save! });
      o.send({ t: 'share', rub: r.rub ?? 0, xp: r.xp ?? 0, name: c.save!.name, job });
    }
  }

  // ── Поездки в одной машине ────────────────────────────────────────────────
  riders(d: Client): Client[] {
    const out: Client[] = [];
    if (d.room) for (const o of d.room.live.values()) if (o.ride?.id === d.id) out.push(o);
    return out;
  }
  private board(c: Client, id: number, now: number) {
    const no = (why: string) => c.send({ t: 'ride', id: 0, seat: 0, why });
    const d = c.room?.live.get(id);
    const p = d?.pose;
    if (!d || d === c || !p?.car || d.ride || !c.allow(now, 2)) return no('Машина уехала');
    if (c.pose?.car) return no('Сначала выйди из своей машины');
    if (!this.near(c, d, 14)) return no('Подойди ближе');
    if (Math.hypot(p.vx, p.vz) > 7) return no('Слишком быстро едет');
    if (d.door === 2 || (d.door === 1 && !d.friends.has(c.player) && !this.mates(c, d)) || d.blocked.has(c.player)) return no('Двери закрыты');
    const taken = new Set(this.riders(d).filter((o) => o !== c).map((o) => o.ride!.seat));
    const seats = SEATS[NET_CARS[p.car - 1]] ?? 0;
    let seat = 1;
    while (taken.has(seat)) seat++;
    if (seat > seats) return no('Свободных мест нет');
    c.ride = { id, seat, car: p.car };
    this.hub.show(c);
    c.send({ t: 'ride', id, seat });
  }
  getOff(c: Client, why = '') {
    if (!c.ride) return;
    c.ride = null;
    this.hub.show(c);
    c.send({ t: 'ride', id: 0, seat: 0, ...(why ? { why } : {}) });
  }
  /** Каждый кадр: водитель вышел, пересел или пропал — пассажиры выходят. */
  checkRides(room: Room) {
    for (const c of room.live.values()) {
      if (!c.ride) continue;
      const d = room.live.get(c.ride.id);
      if (!d) this.getOff(c, 'Водитель пропал');
      else if (d.pose && d.pose.car !== c.ride.car) this.getOff(c, 'Приехали');
    }
  }

  // ── Гонка с командой ──────────────────────────────────────────────────────
  private race(c: Client, m: Record<string, unknown>, now: number) {
    const t = this.team.get(c.player);
    if (!t || !c.allow(now, 1)) return;
    const r = t.race;
    const all = (x: ServerMsg) => {
      for (const o of this.crew(c.player, true)) o.send(x);
    };
    if (m.do === 'go') {
      const R = RACES.find((q) => q.id === m.id);
      if (!R || R.kind === 'drift') return;
      if (r) return this.tip(c, 'Гонка уже собрана', 'info', 'flag');
      const l = this.crew(c.player).filter((o) => o.room === c.room);
      if (!l.length) return this.tip(c, 'Команда на другом сервере', 'info', 'flag');
      t.race = { id: R.id, from: c.player, yes: new Set([c.player]), until: now + 20000, at: 0, run: new Set(), fin: [] };
      for (const o of l) o.send({ t: 'trace', do: 'ask', id: R.id, name: c.save!.name, from: c.player });
      return;
    }
    if (!r) return;
    if (m.do === 'yes' && !r.at) {
      if (c.room !== this.on(r.from)?.room) return;
      r.yes.add(c.player);
      if (r.yes.size === this.crew(c.player, true).filter((o) => o.room === c.room).length) this.raceGo(t, now);
    } else if (m.do === 'no' && !r.at) {
      this.tip(this.on(r.from), `${c.save!.name} не поедет`, 'info', 'flag');
    } else if (m.do === 'at' && r.run.has(c.player)) {
      for (const id of r.run) if (id !== c.player) this.on(id)?.send({ t: 'trace', do: 'at', id: c.player, k: Math.round(num(m.k) * 10) / 10 });
    } else if (m.do === 'fin' && r.run.delete(c.player)) {
      const R = RACES.find((q) => q.id === r.id)!;
      if (c.guard.raceDone(R.id, now)) return all({ t: 'trace', do: 'off', id: c.player, why: 'не прошёл трассу' });
      r.fin.push(c.player);
      c.guard.place = r.fin.length;
      all({ t: 'trace', do: 'fin', id: c.player, place: r.fin.length, ms: Math.max(0, now - r.at) });
      if (!r.run.size) t.race = null;
    } else if (m.do === 'off') this.raceOut(t, c.player, 'сошёл с дистанции');
  }
  private raceGo(t: Team, now: number) {
    const r = t.race!;
    const l = [...r.yes].map((id) => this.on(id)).filter((c) => !!c) as Client[];
    if (l.length < 2) {
      t.race = null;
      return this.tip(this.on(r.from), 'Никто не ответил: гонка отменена', 'info', 'flag');
    }
    r.at = now + 6500;
    r.run = new Set(l.map((c) => c.player));
    const list = l.map((c) => ({ net: c.id, id: c.player, name: c.save!.name }));
    for (const c of l) {
      c.guard.place = 0;
      c.send({ t: 'trace', do: 'start', id: r.id, at: r.at, l: list });
    }
  }
  private raceOut(t: Team, player: number, why: string) {
    const r = t.race;
    if (!r) return;
    r.yes.delete(player);
    if (!r.run.delete(player)) return;
    for (const id of t.l) if (id !== player) this.on(id)?.send({ t: 'trace', do: 'off', id: player, why });
    if (!r.run.size) t.race = null;
  }
}
