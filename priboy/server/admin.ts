// Команды панели управления /admin. Все требуют ключа администратора.
import { timingSafeEqual } from 'node:crypto';
import { CAR_PRICE, levelOf } from '../shared/catalog.ts';
import { hash } from './db.ts';
import type { PlayerRow } from './db.ts';
import type { Client, Hub } from './hub.ts';
import { missing } from './legal.ts';

const HOUR = 3600000;
const str = (v: unknown, n = 200) => String(v ?? '').trim().slice(0, n);
const int = (v: unknown, lim = 1e9) => (Number.isFinite(Number(v)) ? Math.max(-lim, Math.min(lim, Math.round(Number(v)))) : 0);

export class Admin {
  private hub: Hub;
  private key: Buffer;
  private tries = new Map<string, { n: number; t: number }>();
  constructor(hub: Hub) {
    this.hub = hub;
    this.key = Buffer.from(hash(hub.cfg.adminKey));
  }
  /** Пять ошибок с одного адреса — пауза пятнадцать минут. */
  enter(ip: string, header: string | undefined, now = Date.now()): 'ok' | 'no' | 'wait' {
    const t = this.tries.get(ip);
    if (t && now - t.t > 15 * 60000) this.tries.delete(ip);
    else if (t && t.n >= 5) return 'wait';
    const got = Buffer.from(hash(String(header ?? '').replace(/^Bearer\s+/i, '')));
    if (timingSafeEqual(got, this.key)) return 'ok';
    this.tries.set(ip, { n: (this.tries.get(ip)?.n ?? 0) + 1, t: now });
    if (this.tries.size > 5000) this.tries.clear();
    return 'no';
  }

  private row(p: PlayerRow) {
    const c = this.hub.players.get(p.id);
    const s = c?.save;
    const now = Date.now();
    return {
      id: p.id,
      name: s?.name ?? p.name,
      lvl: levelOf(s?.xp ?? p.xp).lvl,
      online: !!c?.ws,
      seen: p.seen,
      vip: (s?.vip ?? p.vip) > now,
      ban: p.ban > now ? p.ban : 0,
      mute: p.mute > now ? p.mute : 0,
      flags: p.flags,
      paid: p.paid,
    };
  }
  private near(c: Client) {
    return { id: c.player, name: c.save!.name, room: c.room?.name ?? '', lvl: levelOf(c.save!.xp).lvl, x: Math.round(c.pose?.x ?? 0), z: Math.round(c.pose?.z ?? 0), car: c.skin?.id ?? '', job: c.guard.job ?? '', min: Math.round((Date.now() - c.since) / 60000) };
  }

  /** Возвращает данные для панели или бросает ошибку с понятным текстом. */
  run(m: Record<string, unknown>): unknown {
    const { hub } = this;
    const { db } = hub;
    const now = Date.now();
    const id = int(m.id);
    switch (m.do) {
      case 'stats':
        return { ...db.stats(now), rooms: [...hub.rooms.values()].map((r) => ({ id: r.id, name: r.name, n: r.live.size, max: r.max, own: r.owner, host: r.host })), online: hub.live.size, peak: hub.peak, up: now - hub.started, max: hub.cfg.max, desk: hub.cfg.shop ? 'yoo' : hub.cfg.payTest ? 'test' : '', play: !!hub.cfg.play, ads: hub.cfg.ads, need: missing(hub.cfg), reports: db.reports().length, mem: Math.round(process.memoryUsage().rss / 1048576) };
      case 'online':
        return [...hub.live.values()].map((c) => this.near(c)).sort((a, b) => b.lvl - a.lvl);
      case 'find':
        return (str(m.q) ? db.search(str(m.q, 24)) : db.search('')).map((p) => this.row(p));
      case 'flagged':
        return db.flagged().map((p) => this.row(p));
      case 'player': {
        const p = db.byId(id);
        if (!p) throw new Error('Игрок не найден');
        const s = hub.players.get(id)?.save ?? db.load(p, now);
        return { ...this.row(p), created: p.created, banWhy: p.ban_why, rub: s.rub, pearl: s.pearl, xp: s.xp, story: s.story, homes: s.homes, biz: s.biz, cars: s.cars.map((c) => ({ id: c.id, plate: c.plate, km: Math.round(c.km), price: CAR_PRICE[c.id]?.price ?? 0 })), jobs: s.jobs, earned: s.stat.earned ?? 0, chat: hub.log.filter((l) => l.player === id).slice(-20), log: db.journal(id) };
      }
      case 'gift': {
        const rub = int(m.rub);
        const pearl = int(m.pearl, 1e6);
        if (!rub && !pearl) throw new Error('Укажи сумму');
        const f = (v: number) => (v > 0 ? '+' : '') + v;
        if (!hub.gift(id, rub, pearl, `Администратор: ${[rub && f(rub) + ' ₽', pearl && f(pearl) + ' жемчуга'].filter(Boolean).join(', ')}. ${str(m.why, 80)}`)) throw new Error('Игрок не найден');
        return true;
      }
      case 'ban': {
        const h = int(m.hours, 24 * 3650);
        db.ban(id, h > 0 ? now + h * HOUR : 0, h > 0 ? str(m.why, 80) : '');
        db.note(id, h > 0 ? `Блокировка на ${h} ч. ${str(m.why, 80)}` : 'Блокировка снята', now);
        if (h > 0) hub.kick(id, `Профиль заблокирован. ${str(m.why, 80)}`);
        return true;
      }
      case 'mute': {
        const h = int(m.hours, 24 * 365);
        const until = h > 0 ? now + h * HOUR : 0;
        db.mute(id, until);
        db.note(id, h > 0 ? `Молчание на ${h} ч.` : 'Молчание снято', now);
        const c = hub.players.get(id);
        if (c) c.mute = until;
        return true;
      }
      case 'kick':
        hub.kick(id, str(m.why, 80) || 'Администратор завершил твою сессию');
        return true;
      case 'name': {
        if (!hub.rename(id, str(m.name, 18))) throw new Error('Имя занято или не подходит');
        return true;
      }
      case 'delete':
        hub.remove(id, 'Профиль удалён');
        return true;
      case 'say':
        if (!str(m.text)) throw new Error('Пустое объявление');
        hub.say(str(m.text, 160), !!m.big, str(m.room, 40));
        return str(m.room, 40) ? (hub.rooms.get(str(m.room, 40))?.live.size ?? 0) : hub.live.size;
      case 'promos':
        return db.promos();
      case 'promo': {
        const code = str(m.code, 24).toUpperCase().replace(/\s/g, '');
        if (!/^[A-ZА-ЯЁ0-9_-]{3,24}$/.test(code)) throw new Error('Код: от 3 до 24 букв и цифр без пробелов');
        const rub = Math.max(0, int(m.rub, 1e7));
        const pearl = Math.max(0, int(m.pearl, 1e5));
        if (!rub && !pearl) throw new Error('Промокод ничего не даёт: укажи рубли или жемчуг');
        db.promoSet({ code, rub, pearl, text: str(m.text, 80), max: Math.max(0, int(m.max, 1e7)), used: 0, until: int(m.days, 3650) > 0 ? now + int(m.days, 3650) * 24 * HOUR : 0, active: 1 });
        return true;
      }
      case 'promoOff':
        db.promoOff(str(m.code, 24));
        return true;
      case 'reports':
        return db.reports();
      case 'reportDone':
        db.reportDone(id);
        return true;
      case 'chat':
        return hub.log.slice(-150);
      case 'payments':
        return db.payments(100);
      case 'journal':
        return db.journal();
      default:
        throw new Error('Неизвестная команда');
    }
  }
}
