// База данных: один файл SQLite, встроенный в Node.js. Отдельная СУБД не нужна.
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { dayOf, migrate, type Save } from '../shared/economy.ts';

export interface PlayerRow {
  id: number;
  token: string;
  name: string;
  save: string;
  xp: number;
  vip: number;
  created: number;
  seen: number;
  ban: number;
  ban_why: string;
  mute: number;
  ip: string;
  flags: number;
  paid: number;
}
export interface PayRow {
  id: string;
  ext: string;
  player: number;
  sku: string;
  rub: number;
  status: string;
  created: number;
  paid: number;
}
export interface PromoRow {
  code: string;
  rub: number;
  pearl: number;
  text: string;
  max: number;
  used: number;
  until: number;
  active: number;
}
export interface ReportRow {
  id: number;
  at: number;
  by_name: string;
  player: number;
  name: string;
  log: string;
  done: number;
}

export interface OwnRow {
  player: number;
  code: string;
  name: string;
  world: string;
  created: number;
}

export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
/** Ники сравниваем без регистра и без похожих букв, чтобы под чужим именем нельзя было писать. */
export const nameKey = (n: string) =>
  n
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s_\-]/g, '')
    .replace(/[aeopcyxkmhtb03]/g, (c) => ({ a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', y: 'у', x: 'х', k: 'к', m: 'м', h: 'н', t: 'т', b: 'в', '0': 'о', '3': 'з' })[c] ?? c);

export class Db {
  private d: DatabaseSync;
  private salt: string;
  constructor(dir: string) {
    this.d = new DatabaseSync(dir === ':memory:' ? dir : join(dir, 'priboy.db'));
    this.d.exec(`
      PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, save TEXT NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0, vip INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL,
        ban INTEGER NOT NULL DEFAULT 0, ban_why TEXT NOT NULL DEFAULT '', mute INTEGER NOT NULL DEFAULT 0,
        ip TEXT NOT NULL DEFAULT '', flags INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS players_xp ON players (xp DESC);
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY, ext TEXT NOT NULL DEFAULT '', player INTEGER NOT NULL, sku TEXT NOT NULL, rub INTEGER NOT NULL,
        status TEXT NOT NULL, created INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS payments_ext ON payments (ext);
      CREATE TABLE IF NOT EXISTS promos (
        code TEXT PRIMARY KEY, rub INTEGER NOT NULL, pearl INTEGER NOT NULL, text TEXT NOT NULL, max INTEGER NOT NULL,
        used INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS promo_used (code TEXT NOT NULL, player INTEGER NOT NULL, PRIMARY KEY (code, player));
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY, at INTEGER NOT NULL, by_id INTEGER NOT NULL, by_name TEXT NOT NULL, player INTEGER NOT NULL, name TEXT NOT NULL, log TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS visits (day INTEGER NOT NULL, player INTEGER NOT NULL, sec INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, player)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, player INTEGER NOT NULL, text TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS links (code TEXT PRIMARY KEY, player INTEGER NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS friends (a INTEGER NOT NULL, b INTEGER NOT NULL, st TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b)) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
      CREATE TABLE IF NOT EXISTS phones (player INTEGER PRIMARY KEY, num TEXT NOT NULL UNIQUE);
      CREATE TABLE IF NOT EXISTS own (player INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, world TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS invited (guest INTEGER PRIMARY KEY, host INTEGER NOT NULL, at INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS invited_host ON invited (host);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
    const s = this.d.prepare("SELECT v FROM meta WHERE k = 'salt'").get() as { v: string } | undefined;
    this.salt = s?.v ?? randomBytes(16).toString('hex');
    if (!s) this.d.prepare("INSERT INTO meta (k, v) VALUES ('salt', ?)").run(this.salt);
  }
  close() {
    this.d.close();
  }
  /** Адрес игрока храним только отпечатком: хватает, чтобы узнать нарушителя, но сам адрес не восстановить. */
  ipHash(ip: string) {
    return hash(this.salt + ip).slice(0, 16);
  }

  // ── Игроки ────────────────────────────────────────────────────────────────
  byToken(token: string) {
    return this.d.prepare('SELECT * FROM players WHERE token = ?').get(hash(token)) as PlayerRow | undefined;
  }
  byId(id: number) {
    return this.d.prepare('SELECT * FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
  }
  nameFree(name: string, except = 0) {
    return !this.d.prepare('SELECT 1 FROM players WHERE name_key = ? AND id <> ?').get(nameKey(name), except);
  }
  /** Свободный вариант имени: «Саша», «Саша 2», «Саша 3»… */
  freeName(name: string) {
    if (this.nameFree(name)) return name;
    for (let i = 2; i < 200; i++) {
      const n = `${name.slice(0, 14).trim()} ${i}`;
      if (this.nameFree(n)) return n;
    }
    return `Гость ${randomBytes(4).readUInt32BE(0)}`.slice(0, 18);
  }
  create(save: Save, ip: string): { id: number; token: string } {
    const token = randomBytes(24).toString('base64url');
    const r = this.d
      .prepare('INSERT INTO players (token, name, name_key, save, xp, vip, created, seen, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(hash(token), save.name, nameKey(save.name), JSON.stringify(save), save.xp, save.vip, save.created, save.last, ip);
    return { id: Number(r.lastInsertRowid), token };
  }
  save(id: number, s: Save, now: number) {
    this.d
      .prepare('UPDATE players SET name = ?, name_key = ?, save = ?, xp = ?, vip = ?, seen = ? WHERE id = ?')
      .run(s.name, nameKey(s.name), JSON.stringify(s), s.xp, s.vip, now, id);
  }
  load(row: PlayerRow, now: number): Save {
    return migrate(JSON.parse(row.save), now);
  }
  touch(id: number, ip: string, now: number) {
    this.d.prepare('UPDATE players SET ip = ?, seen = ? WHERE id = ?').run(ip, now, id);
    this.d.prepare('INSERT OR IGNORE INTO visits (day, player) VALUES (?, ?)').run(dayOf(now), id);
  }
  played(id: number, sec: number, now: number) {
    this.d
      .prepare('INSERT INTO visits (day, player, sec) VALUES (?, ?, ?) ON CONFLICT (day, player) DO UPDATE SET sec = sec + excluded.sec')
      .run(dayOf(now), id, Math.round(sec));
  }
  /** Новый ключ профиля: прежний телефон его теряет. */
  newToken(id: number): string {
    const token = randomBytes(24).toString('base64url');
    this.d.prepare('UPDATE players SET token = ? WHERE id = ?').run(hash(token), id);
    return token;
  }
  ban(id: number, until: number, why: string) {
    this.d.prepare('UPDATE players SET ban = ?, ban_why = ? WHERE id = ?').run(until, why, id);
  }
  mute(id: number, until: number) {
    this.d.prepare('UPDATE players SET mute = ? WHERE id = ?').run(until, id);
  }
  flag(id: number) {
    this.d.prepare('UPDATE players SET flags = flags + 1 WHERE id = ?').run(id);
  }
  remove(id: number) {
    for (const t of ['players WHERE id', 'visits WHERE player', 'promo_used WHERE player', 'links WHERE player', 'journal WHERE player', 'reports WHERE player', 'friends WHERE a', 'friends WHERE b', 'phones WHERE player', 'own WHERE player', 'invited WHERE guest', 'invited WHERE host'])
      this.d.prepare(`DELETE FROM ${t} = ?`).run(id);
  }
  top(n: number) {
    return this.d.prepare('SELECT name, xp, vip FROM players WHERE ban < ? ORDER BY xp DESC LIMIT ?').all(Date.now(), n) as { name: string; xp: number; vip: number }[];
  }
  search(q: string) {
    const like = `%${nameKey(q).replace(/[%_]/g, '')}%`;
    return this.d
      .prepare('SELECT * FROM players WHERE name_key LIKE ? OR id = ? ORDER BY seen DESC LIMIT 50')
      .all(like, Number(q) || -1) as unknown as PlayerRow[];
  }
  flagged() {
    return this.d.prepare('SELECT * FROM players WHERE flags > 0 ORDER BY flags DESC LIMIT 50').all() as unknown as PlayerRow[];
  }
  /** Код для переноса профиля на другой телефон: действует десять минут и один раз. */
  link(id: number, now: number): string {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const code = [...randomBytes(8)].map((b) => abc[b % abc.length]).join('');
    this.d.prepare('DELETE FROM links WHERE player = ? OR until < ?').run(id, now);
    this.d.prepare('INSERT INTO links (code, player, until) VALUES (?, ?, ?)').run(code, id, now + 600000);
    return code;
  }
  useLink(code: string, now: number): PlayerRow | undefined {
    const r = this.d.prepare('SELECT player FROM links WHERE code = ? AND until > ?').get(code, now) as { player: number } | undefined;
    if (!r) return undefined;
    this.d.prepare('DELETE FROM links WHERE code = ?').run(code);
    return this.byId(r.player);
  }

  // ── Друзья ────────────────────────────────────────────────────────────────
  // ok — друзья (строка лежит в обе стороны), ask — a просится к b, no — b отказал, block — a не хочет видеть b
  byName(name: string) {
    return this.d.prepare('SELECT * FROM players WHERE name_key = ?').get(nameKey(name)) as PlayerRow | undefined;
  }
  tie(a: number, b: number) {
    return this.d.prepare('SELECT st, at FROM friends WHERE a = ? AND b = ?').get(a, b) as { st: string; at: number } | undefined;
  }
  tieSet(a: number, b: number, st: 'ok' | 'ask' | 'no' | 'block', now: number) {
    this.d.prepare('INSERT INTO friends (a, b, st, at) VALUES (?, ?, ?, ?) ON CONFLICT (a, b) DO UPDATE SET st = excluded.st, at = excluded.at').run(a, b, st, now);
  }
  tieDel(a: number, b: number) {
    this.d.prepare('DELETE FROM friends WHERE a = ? AND b = ?').run(a, b);
  }
  /** Все связи игрока: свои строки и чужие заявки к нему. */
  ties(id: number) {
    return this.d.prepare("SELECT b AS id, st, at, 1 AS mine FROM friends WHERE a = ? UNION ALL SELECT a AS id, st, at, 0 AS mine FROM friends WHERE b = ? AND st = 'ask'").all(id, id) as unknown as { id: number; st: string; at: number; mine: number }[];
  }

  // ── Номер телефона, личный сервер, приглашения ────────────────────────────
  /** Семь цифр: по ним игрока находят друзья. */
  phone(id: number): string {
    const r = this.d.prepare('SELECT num FROM phones WHERE player = ?').get(id) as { num: string } | undefined;
    if (r) return r.num;
    for (;;) {
      const num = String(2000000 + (randomBytes(4).readUInt32BE(0) % 8000000));
      if (this.d.prepare('INSERT OR IGNORE INTO phones (player, num) VALUES (?, ?)').run(id, num).changes) return num;
    }
  }
  byPhone(num: string): number {
    return (this.d.prepare('SELECT player FROM phones WHERE num = ?').get(num) as { player: number } | undefined)?.player ?? 0;
  }
  /** Подпись ссылки-приглашения: доказывает, что ссылку дал сам владелец номера. */
  sign(num: string) {
    return hash(`${this.salt}|invite|${num}`).slice(0, 6);
  }
  /** Метка профиля для Google Play: сервер узнаёт свою покупку, а номер игрока наружу не уходит. */
  mark(player: number) {
    return hash(`${this.salt}|gplay|${player}`).slice(0, 32);
  }
  own(id: number) {
    return this.d.prepare('SELECT * FROM own WHERE player = ?').get(id) as OwnRow | undefined;
  }
  ownByCode(code: string) {
    return this.d.prepare('SELECT * FROM own WHERE code = ?').get(code) as OwnRow | undefined;
  }
  ownSave(r: { player: number; name: string; world: string }, now: number): OwnRow {
    if (!this.own(r.player)) this.ownCode(r.player, now, r.name, r.world);
    else this.d.prepare('UPDATE own SET name = ?, world = ? WHERE player = ?').run(r.name, r.world, r.player);
    return this.own(r.player)!;
  }
  /** Новый код личного сервера: старый перестаёт работать. */
  ownCode(id: number, now: number, name = '', world = '{}'): string {
    for (;;) {
      const code = String(100000 + (randomBytes(4).readUInt32BE(0) % 900000));
      if (this.ownByCode(code)) continue;
      this.d.prepare('INSERT INTO own (player, code, name, world, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT (player) DO UPDATE SET code = excluded.code').run(id, code, name, world, now);
      return code;
    }
  }
  invite(guest: number, host: number, now: number) {
    this.d.prepare('INSERT OR IGNORE INTO invited (guest, host, at) VALUES (?, ?, ?)').run(guest, host, now);
  }
  /** Кто привёл этого игрока и ждёт ли он награды. */
  inviter(guest: number): number {
    return (this.d.prepare('SELECT host FROM invited WHERE guest = ? AND paid = 0').get(guest) as { host: number } | undefined)?.host ?? 0;
  }
  /** Отмечает награду за приглашение. Возвращает, сколько друзей этот игрок уже привёл. */
  invitePaid(guest: number, host: number): number {
    this.d.prepare('UPDATE invited SET paid = 1 WHERE guest = ?').run(guest);
    return (this.d.prepare('SELECT COUNT(*) AS n FROM invited WHERE host = ? AND paid = 1').get(host) as { n: number }).n;
  }

  // ── Платежи ───────────────────────────────────────────────────────────────
  payNew(p: PayRow) {
    this.d.prepare('INSERT INTO payments (id, ext, player, sku, rub, status, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(p.id, p.ext, p.player, p.sku, p.rub, p.status, p.created);
  }
  payExt(id: string, ext: string) {
    this.d.prepare('UPDATE payments SET ext = ? WHERE id = ?').run(ext, id);
  }
  pay(id: string) {
    return this.d.prepare('SELECT * FROM payments WHERE id = ?').get(id) as PayRow | undefined;
  }
  payByExt(ext: string) {
    return this.d.prepare('SELECT * FROM payments WHERE ext = ?').get(ext) as PayRow | undefined;
  }
  payOpen(since: number) {
    return this.d.prepare("SELECT * FROM payments WHERE status = 'new' AND ext <> '' AND created > ? ORDER BY created DESC LIMIT 200").all(since) as unknown as PayRow[];
  }
  payStatus(id: string, status: string) {
    this.d.prepare("UPDATE payments SET status = ? WHERE id = ? AND status = 'new'").run(status, id);
  }
  /** Отмечает оплату и кладёт товар в профиль одной операцией: дважды начислить нельзя. */
  payDone(p: PayRow, s: Save, now: number): boolean {
    this.d.exec('BEGIN IMMEDIATE');
    try {
      const r = this.d.prepare("UPDATE payments SET status = 'paid', paid = ? WHERE id = ? AND status <> 'paid'").run(now, p.id);
      if (!r.changes) {
        this.d.exec('ROLLBACK');
        return false;
      }
      this.d.prepare('UPDATE players SET save = ?, xp = ?, vip = ?, paid = paid + ? WHERE id = ?').run(JSON.stringify(s), s.xp, s.vip, p.rub, p.player);
      this.d.exec('COMMIT');
      return true;
    } catch (e) {
      this.d.exec('ROLLBACK');
      throw e;
    }
  }
  payments(n: number) {
    return this.d
      .prepare('SELECT p.*, COALESCE(u.name, \'удалён\') AS name FROM payments p LEFT JOIN players u ON u.id = p.player ORDER BY p.created DESC LIMIT ?')
      .all(n) as unknown as (PayRow & { name: string })[];
  }

  // ── Промокоды ─────────────────────────────────────────────────────────────
  promo(code: string) {
    return this.d.prepare('SELECT * FROM promos WHERE code = ?').get(code) as PromoRow | undefined;
  }
  promos() {
    return this.d.prepare('SELECT * FROM promos ORDER BY rowid DESC').all() as unknown as PromoRow[];
  }
  promoSet(p: PromoRow) {
    this.d
      .prepare(
        'INSERT INTO promos (code, rub, pearl, text, max, until, active) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (code) DO UPDATE SET rub = excluded.rub, pearl = excluded.pearl, text = excluded.text, max = excluded.max, until = excluded.until, active = excluded.active',
      )
      .run(p.code, p.rub, p.pearl, p.text, p.max, p.until, p.active);
  }
  promoOff(code: string) {
    this.d.prepare('UPDATE promos SET active = 0 WHERE code = ?').run(code);
  }
  /** Записывает использование. false — этот игрок уже вводил код. */
  promoUse(code: string, player: number): boolean {
    const r = this.d.prepare('INSERT OR IGNORE INTO promo_used (code, player) VALUES (?, ?)').run(code, player);
    if (!r.changes) return false;
    this.d.prepare('UPDATE promos SET used = used + 1 WHERE code = ?').run(code);
    return true;
  }

  // ── Жалобы, журнал, сводка ────────────────────────────────────────────────
  report(at: number, by: { id: number; name: string }, to: { id: number; name: string }, log: string) {
    this.d.prepare('INSERT INTO reports (at, by_id, by_name, player, name, log) VALUES (?, ?, ?, ?, ?, ?)').run(at, by.id, by.name, to.id, to.name, log);
  }
  reports() {
    return this.d.prepare('SELECT * FROM reports WHERE done = 0 ORDER BY id DESC LIMIT 100').all() as unknown as ReportRow[];
  }
  reportDone(id: number) {
    this.d.prepare('UPDATE reports SET done = 1 WHERE id = ?').run(id);
  }
  note(player: number, text: string, at = Date.now()) {
    this.d.prepare('INSERT INTO journal (at, player, text) VALUES (?, ?, ?)').run(at, player, text);
  }
  journal(player = 0) {
    return (player
      ? this.d.prepare('SELECT * FROM journal WHERE player = ? ORDER BY id DESC LIMIT 60').all(player)
      : this.d.prepare('SELECT * FROM journal ORDER BY id DESC LIMIT 60').all()) as unknown as { at: number; player: number; text: string }[];
  }
  stats(now: number) {
    const d = dayOf(now);
    const one = (q: string, ...a: number[]) => Object.values(this.d.prepare(q).get(...a) as Record<string, number | null>)[0] ?? 0;
    const start = (k: number) => (d - k) * 86400000 - 3 * 3600000;
    const days = Array.from({ length: 14 }, (_, k) => ({
      day: start(k),
      players: one('SELECT COUNT(*) FROM visits WHERE day = ?', d - k),
      fresh: one('SELECT COUNT(*) FROM players WHERE created >= ? AND created < ?', start(k), start(k - 1)),
      min: Math.round(one('SELECT AVG(sec) FROM visits WHERE day = ? AND sec > 0', d - k) / 60),
      rub: one("SELECT SUM(rub) FROM payments WHERE status = 'paid' AND paid >= ? AND paid < ?", start(k), start(k - 1)),
    }));
    const keep = (k: number) => {
      const base = one('SELECT COUNT(*) FROM players WHERE created >= ? AND created < ?', start(k), start(k - 1));
      const back = one('SELECT COUNT(*) FROM players p JOIN visits v ON v.player = p.id AND v.day = ? WHERE p.created >= ? AND p.created < ?', d, start(k), start(k - 1));
      return base ? Math.round((back / base) * 100) : null;
    };
    return {
      total: one('SELECT COUNT(*) FROM players'),
      month: one('SELECT COUNT(DISTINCT player) FROM visits WHERE day > ?', d - 30),
      payers: one("SELECT COUNT(DISTINCT player) FROM payments WHERE status = 'paid'"),
      revenue: one("SELECT SUM(rub) FROM payments WHERE status = 'paid'"),
      keep1: keep(1),
      keep7: keep(7),
      days,
    };
  }
  /** Уборка раз в час: старые коды переноса, незавершённые оплаты, журнал старше трёх месяцев. */
  tidy(now: number) {
    this.d.prepare('DELETE FROM links WHERE until < ?').run(now);
    this.d.prepare("DELETE FROM friends WHERE (st = 'ask' AND at < ?) OR (st = 'no' AND at < ?)").run(now - 30 * 86400000, now - 7 * 86400000);
    this.d.prepare("UPDATE payments SET status = 'expired' WHERE status = 'new' AND created < ?").run(now - 2 * 86400000);
    this.d.prepare('DELETE FROM journal WHERE at < ?').run(now - 90 * 86400000);
    this.d.prepare('DELETE FROM reports WHERE at < ?').run(now - 90 * 86400000);
    this.d.prepare('DELETE FROM visits WHERE day < ?').run(dayOf(now) - 400);
  }
}
