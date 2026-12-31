// Проверки против подделанного клиента. Сервер сам считает деньги (shared/economy.ts),
// а здесь сверяет, что игрок правда ехал, дошёл и потратил время.
import { RACES } from '../shared/catalog.ts';
import type { Action, Save } from '../shared/economy.ts';
import { badName } from './words.ts';
import { FISH_AT, POI, RACE_LEN, SHELL_AT, THIEF_AT } from './world.ts';

const near = (x: number, z: number, p: [number, number] | undefined, r: number) => !!p && Math.hypot(p[0] - x, p[1] - z) <= r;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export class Guard {
  x = 0;
  z = 0;
  /** Известно ли положение: до первого кадра проверять нечего. */
  known = false;
  /** Путь с начала сессии и с последней выплаты, м. */
  total = 0;
  trip = 0;
  job: string | null = null;
  jobAt = 0;
  private at = 0;
  private race: { id: string; at: number; from: number } | null = null;
  private storyAt = 0;
  private driftAt = 0;
  private fishAt = 0;
  private kmAt = 0;
  /** Путь на момент заказа угонщику и последней сдачи в разборку. */
  private orderAt = 0;
  private scrapAt = 0;
  private stealAt = 0;
  private stealTrip = -9;
  /** Место в гонке с командой: его присуждает сервер. 0 — обычная гонка с соперниками игры. */
  place = 0;
  private hour: { t: number; rub: number }[] = [];

  move(x: number, z: number, now: number) {
    const d = Math.hypot(x - this.x, z - this.z);
    const dt = Math.max(0.05, (now - this.at) / 1000);
    // рывок длиннее 60 м или быстрее 110 м/с — перенос (больница, старт гонки), в путь он не идёт
    if (this.known && d < 60 && d / dt < 110) {
      this.total += d;
      this.trip += d;
    }
    this.x = x;
    this.z = z;
    this.at = now;
    this.known = true;
  }
  /** Связь пропадала: засчитываем правдоподобный путь за это время. */
  resume(away: number) {
    const gift = Math.min(60, away / 1000) * 24;
    this.total += gift;
    this.trip += gift;
  }
  start(id: string | null, now: number) {
    this.job = id;
    this.jobAt = now;
    this.trip = 0;
  }

  /** null — можно; строка — почему нет. */
  check(a: Action, s: Save, now: number, free: (name: string) => boolean): string | null {
    switch (a.t) {
      case 'iap':
      case 'giveCar':
      case 'share':
        return 'Недоступно';
      case 'promo':
        return 'Введи код в телефоне, в разделе «Промокод»';
      case 'name':
        return s.made ? 'Имя меняют в МФЦ' : badName(String(a.name)) ? 'Такое имя не подойдёт' : null;
      case 'rename':
        return badName(String(a.name)) ? 'Такое имя не подойдёт' : free(String(a.name)) ? null : 'Это имя уже занято';
      case 'job':
        if (this.job !== a.job) return 'Смена не начата';
        if (this.trip < num(a.dist) * 0.55 - 30 || (a.job === 'police' && this.trip < 60)) return 'Сервер не подтвердил поездку';
        return null;
      case 'raceFee':
        this.race = { id: String(a.id), at: now, from: this.total };
        this.place = 0;
        return null;
      case 'race': {
        const place = this.place;
        this.place = 0;
        if (place && a.place !== place) return 'Место присуждает сервер';
        if (this.race?.id === a.id && a.place !== 1 && a.place !== 2 && a.place !== 3) return null;
        return this.raceDone(a.id, now);
      }
      case 'shell':
        return near(this.x, this.z, SHELL_AT[num(a.i)], 14) ? null : 'Ракушка далеко';
      case 'fish':
        if (now - this.fishAt < 6000) return 'Слишком быстро';
        if (!FISH_AT.some((f) => near(this.x, this.z, f, 16))) return 'Здесь не ловится';
        this.fishAt = now;
        return null;
      case 'sellFish':
        return near(this.x, this.z, POI.fishShop, 40) ? null : 'Улов сдают на рыбном складе';
      case 'story':
        if (now - this.storyAt < 5000) return 'Слишком быстро';
        this.storyAt = now;
        return null;
      case 'progress':
        if (now - this.driftAt < 900) return '';
        this.driftAt = now;
        return null;
      case 'carState': {
        // пробег своей машины не может быть больше пройденного пути
        const max = (this.total - this.kmAt) / 1000 + 0.05;
        a.km = Math.min(num(a.km), max);
        if (a.km > 0) this.kmAt = this.total;
        return null;
      }
      // ── Воровская карьера: всё делается на месте ──
      case 'thief':
      case 'fence':
      case 'tool':
        return near(this.x, this.z, POI.shmelNpc, 30) ? null : 'Шмель далеко';
      case 'steal':
        if (now - this.stealAt < 6000 || this.total - this.stealTrip < 1.5) return 'Слишком быстро';
        this.stealAt = now;
        this.stealTrip = this.total;
        return null;
      case 'burg': {
        const T = THIEF_AT[num(a.h)];
        return T && T[2] === a.k && near(this.x, this.z, [T[0], T[1]], 16) ? null : 'Дверь далеко';
      }
      case 'order':
        if (!near(this.x, this.z, POI.chopBoss, 45)) return 'Разборка далеко';
        this.orderAt = this.total;
        return null;
      case 'chop':
        if (!near(this.x, this.z, POI.chop, 45)) return 'Разборка далеко';
        return this.total - this.orderAt < 150 ? 'Сервер не подтвердил поездку' : null;
      case 'scrap':
        if (!near(this.x, this.z, POI.chop, 45)) return 'Разборка далеко';
        if (this.total - this.scrapAt < 60) return 'Сервер не подтвердил поездку';
        this.scrapAt = this.total;
        return null;
      case 'lawyer':
        return near(this.x, this.z, POI.work, 45) ? null : 'Адвокат принимает в центре занятости';
      default:
        return null;
    }
  }
  /** Проехал ли игрок трассу по-настоящему. null — да. */
  raceDone(id: string, now: number): string | null {
    const r = this.race;
    const R = RACES.find((q) => q.id === id);
    if (!r || !R || r.id !== id) return 'Сначала внеси взнос';
    const sec = (now - r.at) / 1000;
    if (R.kind === 'drift') return sec < 80 ? 'Слишком быстро' : null;
    return this.total - r.from < RACE_LEN[R.id] * 0.75 || sec < RACE_LEN[R.id] / 62 ? 'Сервер не подтвердил заезд' : null;
  }
  /** Доход за последний час. Больше миллиона в час честно не заработать: такой профиль попадёт в список на проверку. */
  earned(rub: number, now: number): boolean {
    if (rub <= 0) return false;
    this.hour.push({ t: now, rub });
    while (this.hour.length && now - this.hour[0].t > 3600000) this.hour.shift();
    if (this.hour.reduce((q, h) => q + h.rub, 0) < 1e6) return false;
    this.hour = [];
    return true;
  }
}
