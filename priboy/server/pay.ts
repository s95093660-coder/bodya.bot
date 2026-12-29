// Касса. Деньги принимает ЮKassa на своей странице, сервер только создаёт счёт и ждёт подтверждения.
import { randomUUID } from 'node:crypto';
import type { Config } from './config.ts';
import type { Db, PayRow } from './db.ts';

export interface Order {
  player: number;
  /** Номер, который придумала игра: по нему она узнает свой заказ. */
  tag: string;
  sku: string;
  rub: number;
  title: string;
  /** Почта для чека. Нужна только магазинам с «Чеками от ЮKassa», в базу не пишется. */
  mail: string;
  /** Адрес сервера, каким его видит игрок. */
  base: string;
}

const API = 'https://api.yookassa.ru/v3/payments';
/** Счёт в ЮKassa живёт час; проверяем с запасом. */
const LIFE = 2 * 3600000;

export class Desk {
  /** Спрашивать ли почту перед оплатой. */
  readonly mail: boolean;
  private cfg: Config;
  private db: Db;
  private done: (row: PayRow) => void;
  private timer: NodeJS.Timeout | null = null;
  private busy = false;

  constructor(cfg: Config, db: Db, done: (row: PayRow) => void) {
    this.cfg = cfg;
    this.db = db;
    this.done = done;
    this.mail = !!cfg.shop && cfg.receipts;
  }
  /** Есть ли куда платить. */
  static ready(cfg: Config) {
    return !!cfg.shop || cfg.payTest;
  }
  run() {
    if (this.cfg.shop) this.timer = setInterval(() => void this.poll(), 15000);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
  }

  async create(o: Order): Promise<string> {
    const id = `${o.tag}.${randomUUID()}`;
    this.db.payNew({ id, ext: '', player: o.player, sku: o.sku, rub: o.rub, status: 'new', created: Date.now(), paid: 0 });
    if (!this.cfg.shop) return `${o.base}/pay-test?id=${encodeURIComponent(id)}`;
    const value = o.rub.toFixed(2);
    const p = await this.call('', id, {
      amount: { value, currency: 'RUB' },
      capture: true,
      confirmation: { type: 'redirect', return_url: `${o.base}/paid` },
      description: `ПРИБОЙ: ${o.title}`.slice(0, 128),
      metadata: { order: id },
      ...(this.mail
        ? {
            receipt: {
              customer: { email: o.mail },
              items: [{ description: o.title.slice(0, 128), quantity: 1, amount: { value, currency: 'RUB' }, vat_code: this.cfg.vat, payment_mode: 'full_payment', payment_subject: 'service', measure: 'piece' }],
            },
          }
        : {}),
    });
    const url = p.confirmation?.confirmation_url;
    if (!p.id || !url) throw new Error('ЮKassa не вернула ссылку на оплату');
    this.db.payExt(id, p.id);
    return url;
  }

  /** Сигнал от ЮKassa. Самому сообщению не верим: переспрашиваем состояние платежа по секретному ключу. */
  async hook(body: unknown) {
    const ext = (body as { object?: { id?: unknown } } | null)?.object?.id;
    if (typeof ext !== 'string' || !/^[\w-]{10,64}$/.test(ext)) return;
    const row = this.db.payByExt(ext);
    if (row?.status === 'new') await this.check(row);
  }
  /** Подтверждение тестовой оплаты кнопкой на странице /pay-test. */
  test(id: string): boolean {
    const row = this.cfg.payTest && !this.cfg.shop ? this.db.pay(id) : undefined;
    if (row?.status !== 'new') return false;
    this.done(row);
    return true;
  }

  private async check(row: PayRow) {
    const p = await this.call('/' + row.ext);
    if (p.status === 'succeeded' && p.paid && Number(p.amount?.value) === row.rub && p.amount?.currency === 'RUB') this.done(row);
    else if (p.status === 'canceled') this.db.payStatus(row.id, 'canceled');
  }
  /** Подстраховка: если сигнал не дошёл, раз в 15 секунд спрашиваем о неоплаченных счетах сами. */
  private async poll() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (const row of this.db.payOpen(Date.now() - LIFE).slice(0, 25)) await this.check(row);
    } catch (e) {
      console.error('Касса:', e instanceof Error ? e.message : e);
    } finally {
      this.busy = false;
    }
  }
  private async call(path: string, key?: string, body?: unknown): Promise<YooPayment> {
    const { id, key: secret } = this.cfg.shop!;
    const r = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
        ...(body ? { 'Content-Type': 'application/json', 'Idempotence-Key': key! } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    const j = (await r.json().catch(() => ({}))) as YooPayment & { description?: string };
    if (!r.ok) throw new Error(`ЮKassa ответила ${r.status}: ${j.description ?? 'без объяснения'}`);
    return j;
  }
}

interface YooPayment {
  id?: string;
  status?: string;
  paid?: boolean;
  amount?: { value: string; currency: string };
  confirmation?: { confirmation_url?: string };
}
