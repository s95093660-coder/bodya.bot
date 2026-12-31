// Живой город: подключения, положение игроков, чат, действия с деньгами.
import { createHash } from 'node:crypto';
import type { WebSocket } from 'ws';
import { FINISHES, JOB, levelOf, PACKS, RIMS, STARTER, WRAPS } from '../shared/catalog.ts';
import { apply, cleanName, newSave, PLATE_RE, STORY, type Action, type Save } from '../shared/economy.ts';
import { getPose, MSG_POSE, MSG_ROAD, NET_CARS, NET_MODES, packSnap, POSE_BYTES, PROTO, ROAD_BYTES, stateHash, type CarSkin, type PeerInfo, type Pose, type RoomInfo, type ServerMsg } from '../shared/proto.ts';
import { cleanLook, type Look } from '../shared/wardrobe.ts';
import type { Config } from './config.ts';
import type { Db, PayRow } from './db.ts';
import { Guard } from './guard.ts';
import type { PlayStore } from './gplay.ts';
import type { Desk } from './pay.ts';
import { Room } from './rooms.ts';
import { Social } from './social.ts';
import { badName, cleanBoard, cleanChat } from './words.ts';

/** Дальше этого расстояния чужих игроков не видно; уходят с экрана чуть дальше, чтобы не мигали на границе. */
const SEE = 230;
const LOSE = 275;
const CROWD = 48;
/** Столько сессия ждёт пропавшего игрока: звонок, лифт, тоннель. */
const LINGER = 180000;

/** Цена товара по каталогу в рублях, 0 — такого товара нет. */
const priceOf = (sku: string) => PACKS.find((p) => p.sku === sku)?.rub ?? (sku === STARTER.sku ? STARTER.rub : 0);

export class Client {
  ws: WebSocket | null;
  ip: string;
  id = 0;
  player = 0;
  name = '';
  save: Save | null = null;
  look: Look | null = null;
  skin: CarSkin | null = null;
  pose: Pose | null = null;
  poseAt = 0;
  guard = new Guard();
  /** Номер последнего принятого действия. */
  n = 0;
  dirty = false;
  mute = 0;
  sees = new Set<number>();
  gone = 0;
  since = 0;
  /** Запас сообщений: пополняется со временем, защищает от засыпания запросами. */
  private tokens = 60;
  private tokensAt = Date.now();
  chatAt = 0;
  chatLast = '';
  strikes = 0;
  /** Адрес, по которому игрок пришёл: сюда вернём его после оплаты. */
  base: string;
  /** Сервер, на котором он сейчас, и личные серверы, куда его пустили. */
  room: Room | null = null;
  pass = new Set<string>();
  roomAt = 0;
  friends = new Set<number>();
  /** Кому отправлены заявки в друзья. */
  asked = new Set<number>();
  /** Кого игрок не хочет видеть и слышать. */
  blocked = new Set<number>();
  /** Едет пассажиром: сетевой номер водителя, место и машина. */
  ride: { id: number; seat: number; car: number } | null = null;
  /** Кого пускать в машину: 0 — всех, 1 — друзей и команду, 2 — никого. */
  door: 0 | 1 | 2 = 0;
  goAt = 0;
  roadAt = 0;
  /** Сколько полусекунд каждый из команды был рядом с начала заказа. */
  beside = new Map<number, number>();
  besideAt = 0;
  /** Кто позвал ссылкой: номер игрока, пока гость не вошёл в город. */
  host = 0;
  constructor(ws: WebSocket, ip: string, base: string) {
    this.ws = ws;
    this.ip = ip;
    this.base = base;
  }
  send(m: ServerMsg) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m));
  }
  bin(b: ArrayBuffer) {
    if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 65536) this.ws.send(b);
  }
  kick(why: string, lost = false) {
    this.send({ t: 'kick', why, ...(lost ? { lost } : {}) });
    const w = this.ws;
    this.ws = null;
    setTimeout(() => w?.close(4000), 150);
  }
  allow(now: number, cost = 1): boolean {
    this.tokens = Math.min(60, this.tokens + ((now - this.tokensAt) / 1000) * 20);
    this.tokensAt = now;
    if (this.tokens < cost) return false;
    this.tokens -= cost;
    return true;
  }
  info(): PeerInfo {
    const s = this.save!;
    return { id: this.id, pid: this.player, name: s.name, lvl: levelOf(s.xp).lvl, vip: s.vip > Date.now(), look: this.look ?? s.look, car: this.skin, ...(this.ride ? { ride: [this.ride.id, this.ride.seat] as [number, number] } : {}) };
  }
}

const HEX = /^#[0-9a-f]{6}$/i;
const LIVERY = ['none', 'taxi', 'police', 'ambulance', 'courier', 'fire'];
const upTo = (v: unknown, max: number) => Math.min(max, Math.max(0, Number(v) | 0));
/** Вид машины приходит от игрока, поэтому пропускаем только известные значения. */
function cleanSkin(c: unknown): CarSkin | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  const id = String(o.id);
  if (!NET_CARS.includes(id)) return null;
  const board = cleanBoard(o.board);
  const plate = String(o.plate).toUpperCase();
  return {
    id,
    paint: HEX.test(String(o.paint)) ? String(o.paint) : '#f4f6f6',
    plate: PLATE_RE.test(plate) ? plate : 'М017ОР',
    rim: upTo(o.rim, RIMS.length - 1),
    spoiler: upTo(o.spoiler, 3),
    fin: upTo(o.fin, FINISHES.length - 1),
    wrap: upTo(o.wrap, WRAPS.length - 1),
    wrapC: HEX.test(String(o.wrapC)) ? String(o.wrapC) : '',
    tint: upTo(o.tint, 2),
    neon: HEX.test(String(o.neon)) ? String(o.neon) : '',
    livery: LIVERY.includes(String(o.livery)) ? String(o.livery) : 'none',
    ...(board ? { board } : {}),
  };
}

export class Hub {
  cfg: Config;
  db: Db;
  desk: Desk | null = null;
  play: PlayStore | null = null;
  /** Все вошедшие по номеру игрока, включая тех, кто потерял связь меньше минуты назад. */
  players = new Map<number, Client>();
  /** Подключённые по сетевому номеру, со всех серверов. */
  live = new Map<number, Client>();
  /** Серверы: общие из настроек и открытые сейчас личные. */
  rooms = new Map<string, Room>();
  social = new Social(this);
  log: { at: number; player: number; name: string; m: string; room: string; team?: boolean }[] = [];
  peak = 0;
  started = Date.now();
  private nextId = 1;
  private timers: NodeJS.Timeout[] = [];
  private topCache: { t: number; l: { name: string; xp: number; vip?: boolean }[] } = { t: 0, l: [] };

  constructor(cfg: Config, db: Db) {
    this.cfg = cfg;
    this.db = db;
    cfg.rooms.forEach((r, i) => {
      const id = r.name.toLowerCase();
      this.rooms.set(id, new Room(id, r.name, r.max, i));
    });
  }
  run() {
    this.timers.push(setInterval(() => this.tick(Date.now()), 100));
    this.timers.push(setInterval(() => this.social.tick(Date.now()), 500));
    this.timers.push(setInterval(() => this.slow(Date.now()), 5000));
    this.timers.push(setInterval(() => this.db.tidy(Date.now()), 3600000));
  }
  stop() {
    for (const t of this.timers) clearInterval(t);
    for (const c of this.players.values()) {
      this.store(c, true);
      c.kick('Сервер перезапускается. Зайди через минуту');
    }
    this.players.clear();
    this.live.clear();
    for (const r of this.rooms.values()) r.live.clear();
  }

  // ── Серверы ───────────────────────────────────────────────────────────────
  /** Общие серверы для списка. */
  list(): RoomInfo[] {
    return [...this.rooms.values()].filter((r) => !r.owner).map((r) => r.info());
  }
  /** Куда поставить того, кто не выбирал: туда, где уже есть люди, но ещё свободно. */
  best(): Room {
    const open = [...this.rooms.values()].filter((r) => !r.owner);
    const calm = open.filter((r) => r.live.size < r.max * 0.8).sort((a, b) => b.live.size - a.live.size);
    return calm[0] ?? open.sort((a, b) => a.live.size / a.max - b.live.size / b.max)[0];
  }
  private enter(c: Client, r: Room) {
    c.room = r;
    r.live.set(c.id, c);
  }
  /** Убирает игрока с сервера: соседи забывают его, пассажиры выходят. */
  private exit(c: Client) {
    const r = c.room;
    if (!r || r.live.get(c.id) !== c) return;
    this.social.getOff(c);
    for (const o of this.social.riders(c)) this.social.getOff(o, 'Водитель уехал на другой сервер');
    r.live.delete(c.id);
    if (!r.live.size) r.empty = Date.now();
    for (const o of r.live.values()) if (o.sees.delete(c.id)) o.send({ t: 'gone', id: c.id });
    for (const id of c.sees) c.send({ t: 'gone', id });
    c.sees.clear();
  }
  /** Переводит игрока на другой сервер без нового подключения. */
  move(c: Client, r: Room, why = '') {
    this.exit(c);
    this.enter(c, r);
    c.send({ t: 'room', room: r.info(), ...(why ? { why } : {}) });
    if (r.owner) for (const o of r.live.values()) if (o !== c) o.send({ t: 'sys', m: `${c.save!.name} теперь на сервере` });
    this.social.moved(c);
  }

  // ── Подключение ───────────────────────────────────────────────────────────
  join(ws: WebSocket, ip: string, base = '') {
    const c = new Client(ws, ip, base);
    const wait = setTimeout(() => !c.save && ws.close(4001), 10000);
    ws.on('message', (data: Buffer, binary: boolean) => {
      const now = Date.now();
      if (binary) {
        if (c.save) this.pose(c, data, now);
        return;
      }
      if (!c.allow(now)) {
        if (++c.strikes > 40) c.kick('Слишком много запросов');
        return;
      }
      let m: Record<string, unknown>;
      try {
        m = JSON.parse(data.toString('utf8'));
      } catch {
        return;
      }
      if (!m || typeof m !== 'object') return;
      try {
        if (!c.save) {
          if (m.t === 'hello') this.hello(c, m, now);
        } else this.message(c, m, now);
      } catch (e) {
        console.error('Ошибка при обработке сообщения:', e);
      }
    });
    ws.on('close', () => {
      clearTimeout(wait);
      this.left(c, Date.now());
    });
    ws.on('error', () => ws.close());
  }
  private hello(c: Client, m: Record<string, unknown>, now: number) {
    if (m.v !== PROTO) return c.kick('Игра устарела. Обнови её и заходи снова');
    let row = typeof m.code === 'string' && m.code ? this.db.useLink(m.code.trim().toUpperCase(), now) : undefined;
    if (m.code && !row) return c.kick('Код переноса не подошёл или устарел');
    let token = '';
    if (row) token = this.db.newToken(row.id);
    else if (typeof m.token === 'string' && m.token.length > 20) {
      row = this.db.byToken(m.token);
      if (row) token = m.token;
    }
    if (!row && this.live.size >= this.cfg.max) return c.kick('Все серверы переполнены. Попробуй через пару минут');
    if (row && row.ban > now) return c.kick(`Профиль заблокирован до ${new Date(row.ban).toLocaleDateString('ru-RU')}. ${row.ban_why}`.trim());

    const old = row && this.players.get(row.id);
    let fresh = false;
    let save: Save;
    if (old) {
      // тот же профиль: продолжаем прерванную сессию или переезжаем с другого устройства
      if (old.ws) old.kick('Вход с другого устройства');
      this.exit(old);
      this.live.delete(old.id);
      save = old.save!;
      c.n = old.n;
      c.pass = old.pass;
      c.door = old.door;
      c.goAt = old.goAt;
      c.beside = old.beside;
      c.besideAt = old.besideAt;
      c.guard = old.guard;
      c.since = old.since;
      c.dirty = old.dirty;
      c.guard.resume(old.gone ? now - old.gone : 0);
    } else if (row) save = this.db.load(row, now);
    else {
      fresh = true;
      save = this.fresh(m, now);
      const made = this.db.create(save, c.ip);
      token = made.token;
      row = this.db.byId(made.id)!;
    }
    c.player = row!.id;
    c.mute = row!.mute;
    c.save = save;
    c.look = save.look;
    c.id = this.netId();
    c.since ||= now;
    this.players.set(c.player, c);
    this.live.set(c.id, c);
    this.peak = Math.max(this.peak, this.live.size);
    this.db.touch(c.player, c.ip, now);
    this.social.hello(c, false);
    // сначала ссылка-приглашение, потом выбранный сервер, потом тот, где веселее
    const join = typeof m.join === 'string' ? m.join.trim().toLowerCase().slice(0, 20) : '';
    const host = join ? this.social.invited(c, join, fresh, now) : undefined;
    const want = host ?? (typeof m.room === 'string' ? (this.rooms.get(m.room) ?? (m.room === `own:${c.player}` ? this.social.openOwn(c.player) : undefined)) : (old?.room ?? undefined));
    const no = want ? this.social.closed(c, want, now) : '';
    const room = want && !no && this.rooms.get(want.id) === want ? want : this.best();
    this.enter(c, room);
    const num = this.db.phone(c.player);
    c.send({ t: 'welcome', id: c.id, pid: c.player, token, save, now, n: c.n, count: room.live.size, fresh, can: { shop: !!this.desk, ads: this.cfg.ads, ...(this.play ? { play: this.db.mark(c.player) } : {}) }, room: room.info(), rooms: this.list(), num, key: this.db.sign(num), asks: this.social.waiting(c.player) });
    if (no) c.send({ t: 'tip', m: no, k: 'info', i: 'lock' });
    if (c.host) this.social.meet(c, now);
    this.social.hello(c, true);
  }
  /** Новый профиль: имя и внешность из игры, пройденный сюжет засчитывается честными наградами. */
  private fresh(m: Record<string, unknown>, now: number): Save {
    let name = cleanName(m.name);
    if (name.length < 2 || badName(name)) name = 'Гость';
    const s = newSave('', now);
    apply(s, { t: 'name', name: this.db.freeName(name), look: cleanLook(m.look as Look) }, now);
    const steps = Number.isInteger(m.story) ? Math.min(STORY.length, Math.max(0, m.story as number)) : 0;
    for (let i = 0; i < steps; i++) apply(s, { t: 'story', step: i }, now);
    return s;
  }
  private netId(): number {
    do this.nextId = (this.nextId % 65000) + 1;
    while (this.live.has(this.nextId));
    return this.nextId;
  }
  private left(c: Client, now: number) {
    if (this.live.get(c.id) === c) this.live.delete(c.id);
    if (!c.save || this.players.get(c.player) !== c) return;
    c.ws = null;
    c.gone = now;
    this.store(c, true);
    this.exit(c);
    this.social.left(c);
  }
  /** Запись профиля в базу. */
  store(c: Client, force = false) {
    if (!c.save || (!c.dirty && !force)) return;
    c.dirty = false;
    this.db.save(c.player, c.save, Date.now());
  }

  // ── Сообщения ─────────────────────────────────────────────────────────────
  private message(c: Client, m: Record<string, unknown>, now: number) {
    switch (m.t) {
      case 'act':
        return this.act(c, m, now);
      case 'ping':
        return c.send({ t: 'pong', c: Number(m.c) || 0, now });
      case 'chat':
        return this.chat(c, m.m, now, m.team === true);
      case 'skin':
        c.skin = cleanSkin(m.c);
        c.look = cleanLook(m.look as Look);
        return this.show(c);
      case 'job':
        this.social.order(c, now);
        return c.guard.start(typeof m.id === 'string' && Object.hasOwn(JOB, m.id) ? m.id : null, now);
      case 'top':
        return c.send({ t: 'top', l: this.top(now) });
      case 'promo':
        return this.promo(c, m.code, now);
      case 'link':
        return c.allow(now, 15) ? c.send({ t: 'link', code: this.db.link(c.player, now) }) : undefined;
      case 'report':
        return this.report(c, Number(m.id), now);
      case 'pay':
        return void this.pay(c, String(m.id ?? '').replace(/[^\w-]/g, '').slice(0, 24), String(m.sku ?? ''), String(m.mail ?? '').trim().slice(0, 100));
      case 'gplay':
        return void this.google(c, String(m.id ?? '').replace(/[^\w-]/g, '').slice(0, 24), String(m.sku ?? ''), String(m.token ?? ''));
      case 'erase':
        return this.erase(c, m.name);
      default:
        return this.social.message(c, m, now);
    }
  }
  private act(c: Client, m: Record<string, unknown>, now: number) {
    const n = Number(m.n);
    const s = c.save!;
    const a = m.a as Action;
    if (!Number.isInteger(n) || !a || typeof a !== 'object') return;
    if (n <= c.n) return c.send({ t: 'ok', n: c.n }); // повтор после обрыва связи
    c.n = n;
    const no = c.guard.check(a, s, now, (name) => this.db.nameFree(cleanName(name), c.player));
    if (no !== null) {
      if (no) this.suspect(c, `${a.t}: ${no}`);
      return c.send({ t: 'save', n, s, ...(no ? { err: no } : {}) });
    }
    if (a.t === 'ad' && !this.cfg.ads) return c.send({ t: 'save', n, s, err: 'Реклама на этом сервере выключена' });
    const lvl = levelOf(s.xp).lvl;
    const vip = s.vip;
    // помощников считает сервер: клиент может только ошибиться в меньшую сторону
    const help = a.t === 'job' ? this.social.helpers(c, now) : [];
    if (a.t === 'job') a.crew = help.length;
    const r = apply(s, a, now);
    if (!r.ok) return c.send({ t: 'save', n, s, ...(r.err ? { err: r.err } : {}) });
    if (a.t === 'job') {
      c.guard.trip = 0;
      if (help.length) this.social.share(c, help, (r.rub ?? 0) - (r.prize ?? 0), r.xp ?? 0, a.job, now);
      this.social.order(c, now);
    }
    c.dirty = true;
    if (['job', 'race', 'sellFish', 'shell', 'ad', 'fence', 'chop', 'scrap', 'steal'].includes(a.t) && c.guard.earned(r.rub ?? 0, now)) this.suspect(c, 'Больше миллиона за час');
    if (a.t === 'look' || a.t === 'name' || a.t === 'cloth' || a.t === 'skin') c.look = s.look;
    if (a.t === 'look' || a.t === 'name' || a.t === 'cloth' || a.t === 'skin' || a.t === 'rename' || s.vip !== vip || levelOf(s.xp).lvl !== lvl) {
      this.show(c);
      this.social.changed(c);
    }
    if (m.h && m.h !== stateHash(s)) c.send({ t: 'save', n, s });
    else c.send({ t: 'ok', n });
    // подарок за приглашение меняет счёт, поэтому он идёт после сверки
    if (levelOf(s.xp).lvl > lvl) this.social.grown(c);
  }
  /** Копим отказы. Когда их много, профиль попадает к администратору на проверку. */
  private suspect(c: Client, why: string) {
    if (++c.strikes % 25) return;
    this.db.flag(c.player);
    this.db.note(c.player, `Подозрительные действия, последнее — ${why}`);
  }
  /** Рассказывает соседям, как игрок теперь выглядит. */
  show(c: Client) {
    const m = { t: 'peer', ...c.info() } as const;
    for (const o of c.room?.live.values() ?? []) if (o.sees.has(c.id)) o.send(m);
  }
  private chat(c: Client, raw: unknown, now: number, team = false) {
    const no = (m: string) => c.send({ t: 'sys', m });
    if (c.mute > now) return no(`Чат для тебя закрыт до ${new Date(c.mute).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' })} по Москве`);
    if (now - c.chatAt < (team ? 900 : 2500)) return no('Не так быстро');
    const r = cleanChat(raw);
    if (r.err) return no(r.err);
    if (!team && r.text === c.chatLast && now - c.chatAt < 60000) return no('Это уже было');
    c.chatAt = now;
    c.chatLast = r.text;
    this.log.push({ at: now, player: c.player, name: c.save!.name, m: r.text, room: c.room?.name ?? '', ...(team ? { team } : {}) });
    while (this.log.length > 2000 || (this.log[0] && now - this.log[0].at > 86400000)) this.log.shift();
    const vip = c.save!.vip > now;
    const color = vip ? '#ffc44d' : ['#6cb8ff', '#8bd450', '#25c2b7', '#b49cff', '#ffd3dc'][c.player % 5];
    const to = team ? this.social.crew(c.player, true) : c.room?.live.values() ?? [];
    for (const o of to) if (!o.blocked.has(c.player)) o.send({ t: 'chat', id: c.id, pid: c.player, name: c.save!.name, m: r.text, c: color, ...(team ? { team } : {}) });
  }
  /** Объявление всем или одному серверу. */
  say(m: string, big = false, room = '') {
    for (const o of this.live.values()) if (!room || o.room?.id === room) o.send({ t: 'sys', m, big });
  }
  private report(c: Client, id: number, now: number) {
    const o = this.live.get(id);
    if (!o?.save || o === c || !c.allow(now, 20)) return;
    const said = this.log.filter((l) => l.player === o.player).slice(-10);
    this.db.report(now, { id: c.player, name: c.save!.name }, { id: o.player, name: o.save.name }, said.map((l) => l.m).join('\n'));
  }
  private promo(c: Client, raw: unknown, now: number) {
    const s = c.save!;
    const code = String(raw ?? '').trim().toUpperCase().replace(/\s/g, '').slice(0, 24);
    if (!c.allow(now, 8)) return c.send({ t: 'promo', ok: false, err: 'Подожди немного и попробуй снова' });
    const p = this.db.promo(code);
    if (!p) {
      const r = apply(s, { t: 'promo', code }, now); // встроенные коды игры
      if (!r.ok) return c.send({ t: 'promo', ok: false, err: r.err });
      c.dirty = true;
      c.send({ t: 'save', n: c.n, s });
      return c.send({ t: 'promo', ok: true, text: r.text });
    }
    if (!p.active || (p.until && p.until < now)) return c.send({ t: 'promo', ok: false, err: 'Срок промокода вышел' });
    if (p.max && p.used >= p.max) return c.send({ t: 'promo', ok: false, err: 'Промокод уже разобрали' });
    if (!this.db.promoUse(code, c.player)) return c.send({ t: 'promo', ok: false, err: 'Промокод уже использован' });
    this.gift(c.player, p.rub, p.pearl, `промокод ${code}`);
    c.send({ t: 'promo', ok: true, text: p.text || 'Промокод принят' });
  }
  /** Выдать или забрать деньги. Работает и для тех, кто не в игре. */
  gift(player: number, rub: number, pearl: number, why: string): boolean {
    return this.change(player, why, (s) => {
      s.rub = Math.max(0, s.rub + Math.round(rub));
      s.pearl = Math.max(0, s.pearl + Math.round(pearl));
    });
  }
  /** Любая правка профиля сервером: в памяти, если игрок онлайн, иначе в базе. */
  change(player: number, why: string, f: (s: Save) => void): boolean {
    const now = Date.now();
    const c = this.players.get(player);
    if (c?.save) {
      f(c.save);
      this.store(c, true);
      c.send({ t: 'save', n: c.n, s: c.save });
    } else {
      const row = this.db.byId(player);
      if (!row) return false;
      const s = this.db.load(row, now);
      f(s);
      this.db.save(player, s, row.seen);
    }
    this.db.note(player, why, now);
    return true;
  }
  private async pay(c: Client, id: string, sku: string, mail: string) {
    const p = PACKS.find((x) => x.sku === sku);
    const rub = priceOf(sku);
    if (!rub || !id) return c.send({ t: 'pay', id, err: 'Нет такого товара' });
    if (sku === STARTER.sku && c.save!.sku[STARTER.sku]) return c.send({ t: 'pay', id, err: 'Набор уже куплен' });
    if (!this.desk) return c.send({ t: 'pay', id, err: 'Касса на этом сервере не подключена' });
    if (this.desk.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return c.send({ t: 'pay', id, mail: true });
    if (!c.allow(Date.now(), 10)) return c.send({ t: 'pay', id, err: 'Подожди немного' });
    try {
      const url = await this.desk.create({ player: c.player, tag: id, sku, rub, title: p ? `Жемчуг, ${p.pearls + p.bonus} шт.` : STARTER.name, mail, base: this.cfg.url || c.base });
      c.send({ t: 'pay', id, url });
    } catch (e) {
      console.error('Касса:', e instanceof Error ? e.message : e);
      c.send({ t: 'pay', id, err: 'Касса не отвечает. Попробуй позже' });
    }
  }
  /** Покупка в приложении из Google Play. Оплату подтверждает сам Google, один номер покупки выдаётся один раз. */
  private async google(c: Client, id: string, sku: string, token: string) {
    const no = (err: string) => c.send({ t: 'pay', id, err });
    if (!this.play) return no('Этот сервер пока не принимает покупки из Google Play');
    if (!id || !priceOf(sku) || !/^[\w.:-]{16,1500}$/.test(token)) return no('Нет такого товара');
    if (!c.allow(Date.now(), 6)) return no('Подожди немного');
    const player = c.player;
    const key = 'gp.' + createHash('sha256').update(token).digest('hex').slice(0, 40);
    const given = () => {
      const was = this.db.pay(key);
      if (!was) return false;
      if (was.player === player) c.send({ t: 'paid', id, sku: was.sku });
      else no('Эта покупка уже выдана другому профилю');
      return true;
    };
    if (given()) return;
    try {
      const r = await this.play.check(sku, token);
      if (r.state === 'wait') return no('Платёж обрабатывается. Жемчуг придёт сам, как только он пройдёт');
      if (r.state === 'no') return no('Google Play не подтвердил покупку');
      if (r.account && r.account !== this.db.mark(player)) return no('Покупка сделана с другого профиля. Войди в него, и жемчуг придёт');
      // пока Google отвечал, тот же номер мог прийти ещё раз
      if (given()) return;
      this.db.payNew({ id: key, ext: (r.test ? 'проверка ' : '') + r.order, player, sku, rub: 0, status: 'new', created: Date.now(), paid: 0 });
      this.paid(this.db.pay(key)!, id);
      this.play.consume(sku, token).catch((e) => console.error('Google Play, отметка о выдаче:', e instanceof Error ? e.message : e));
    } catch (e) {
      console.error('Google Play:', e instanceof Error ? e.message : e);
      no('Google Play не отвечает. Покупка не пропала: жемчуг придёт при следующем входе');
    }
  }
  /** Оплата подтверждена: товар и отметка о платеже попадают в базу вместе. */
  paid(row: PayRow, tag = row.id.split('.')[0]) {
    const now = Date.now();
    const c = this.players.get(row.player);
    const player = this.db.byId(row.player);
    if (!player) return void this.db.payStatus(row.id, 'lost');
    const s = structuredClone(c?.save ?? this.db.load(player, now));
    // набор новичка оплатили дважды — отдаём жемчуг на ту же сумму
    if (!apply(s, { t: 'iap', sku: row.sku }, now).ok) s.pearl += priceOf(row.sku);
    if (!this.db.payDone(row, s, now)) return;
    this.db.note(row.player, row.rub ? `Оплата ${row.rub} ₽, ${row.sku}` : `Google Play, ${row.sku}, ${row.ext}`, now);
    if (!c?.save) return;
    c.save = s;
    c.send({ t: 'save', n: c.n, s });
    c.send({ t: 'paid', id: tag, sku: row.sku });
    this.show(c);
  }
  /** Отключить игрока, если он в сети. */
  kick(player: number, why: string) {
    const c = this.players.get(player);
    if (!c?.ws) return;
    c.kick(why);
    this.left(c, Date.now());
  }
  /** Сменить имя по решению администратора. */
  rename(player: number, raw: string): boolean {
    const name = cleanName(raw);
    if (name.length < 2 || !this.db.nameFree(name, player)) return false;
    const ok = this.change(player, `Новое имя: ${name}`, (s) => {
      s.name = name;
    });
    const c = this.players.get(player);
    if (ok && c) this.show(c);
    return ok;
  }
  /** Игрок удаляет свой профиль. Имя просим ввести заново, чтобы не стереть случайно. */
  private erase(c: Client, name: unknown) {
    if (cleanName(name) !== c.save!.name) return c.send({ t: 'sys', m: 'Имя не совпало, профиль остался на месте' });
    this.remove(c.player, 'Профиль удалён');
  }
  /** Стирает профиль и всё, что с ним связано. */
  remove(player: number, why: string) {
    const c = this.players.get(player);
    if (c) {
      this.exit(c);
      this.players.delete(player);
      this.live.delete(c.id);
      c.save = null;
      c.kick(why, true);
    }
    this.social.erased(player);
    this.db.remove(player);
  }
  top(now: number) {
    if (now - this.topCache.t > 20000) {
      for (const c of this.players.values()) this.store(c);
      this.topCache = { t: now, l: this.db.top(30).map((p) => ({ name: p.name, xp: p.xp, ...(p.vip > now ? { vip: true } : {}) })) };
    }
    return this.topCache.l;
  }

  // ── Движение ──────────────────────────────────────────────────────────────
  private pose(c: Client, data: Buffer, now: number) {
    // дорога водителя: передаём пассажирам, чтобы все в машине видели одно и то же
    if (data[0] === MSG_ROAD) {
      if (data.length > ROAD_BYTES || now - c.roadAt < 70) return;
      c.roadAt = now;
      const b = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
      for (const o of this.social.riders(c)) o.bin(b);
      return;
    }
    if (data.length !== POSE_BYTES + 1 || data[0] !== MSG_POSE || now - c.poseAt < 45) return;
    const p = getPose(new DataView(data.buffer, data.byteOffset, data.byteLength), 1);
    if (p.car > NET_CARS.length || p.mode >= NET_MODES.length) return;
    c.pose = p;
    c.poseAt = now;
    c.guard.move(p.x, p.z, now);
  }
  /** Десять раз в секунду: кто кого видит и где он. */
  tick(now: number) {
    for (const r of this.rooms.values()) if (r.live.size) this.look(r, now);
  }
  private look(room: Room, now: number) {
    this.social.checkRides(room);
    const all = [...room.live.values()].filter((c) => c.pose);
    const G = 256;
    const grid = new Map<number, Client[]>();
    const key = (x: number, z: number) => (Math.floor(x / G) + 512) * 4096 + Math.floor(z / G) + 512;
    for (const c of all) {
      const k = key(c.pose!.x, c.pose!.z);
      const a = grid.get(k);
      if (a) a.push(c);
      else grid.set(k, [c]);
    }
    for (const c of all) {
      const { x, z } = c.pose!;
      const near: { o: Client; d: number }[] = [];
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++)
          for (const o of grid.get(key(x + i * G, z + j * G)) ?? []) {
            if (o === c) continue;
            const d = Math.hypot(o.pose!.x - x, o.pose!.z - z);
            if (d < (c.sees.has(o.id) ? LOSE : SEE)) near.push({ o, d });
          }
      // в толпе показываем ближайших, но свою команду и друзей — всегда
      if (near.length > CROWD) {
        for (const q of near) if (c.friends.has(q.o.player) || this.social.mates(c, q.o)) q.d -= LOSE;
        near.sort((a, b) => a.d - b.d).length = CROWD;
      }
      const ids = new Set(near.map((q) => q.o.id));
      for (const id of c.sees)
        if (!ids.has(id)) {
          c.sees.delete(id);
          c.send({ t: 'gone', id });
        }
      for (const { o } of near)
        if (!c.sees.has(o.id)) {
          c.sees.add(o.id);
          c.send({ t: 'peer', ...o.info() });
        }
      if (near.length) c.bin(packSnap(now, near.map(({ o }) => ({ id: o.id, p: o.pose! }))));
    }
  }
  /** Раз в пять секунд: сохранения, счётчик, забытые соединения. */
  private slow(now: number) {
    for (const c of this.players.values()) {
      this.store(c);
      if (c.ws) {
        this.db.played(c.player, 5, now);
        if (now - Math.max(c.poseAt, c.since) > 90000) c.ws.close(4002); // игру свернули: место освобождаем, вернётся — подключится сама
      } else if (now - c.gone > LINGER) {
        this.social.forget(c.player);
        this.players.delete(c.player);
      }
    }
    for (const r of this.rooms.values()) {
      if (r.live.size === r.sent) continue;
      r.sent = r.live.size;
      for (const c of r.live.values()) c.send({ t: 'count', n: r.sent });
    }
    this.social.tidy(now);
  }
}
