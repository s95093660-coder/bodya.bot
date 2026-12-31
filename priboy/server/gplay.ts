// Касса Google Play. Деньги берёт магазин на телефоне, а сервер по номеру покупки спрашивает у Google, оплачена ли она.
import { createSign } from 'node:crypto';
import type { Config } from './config.ts';

const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

export interface Bought {
  /** paid: оплачено, wait: ещё платят (наличные в терминале), no: покупки нет или её отменили. */
  state: 'paid' | 'wait' | 'no';
  /** Номер заказа вида GPA.1234-5678-9012-34567. */
  order: string;
  /** Метка профиля, с которого покупали. */
  account: string;
  /** Проверочная покупка из Play Console: денег не было. */
  test: boolean;
}

export class PlayStore {
  private cfg: NonNullable<Config['play']>;
  private access = '';
  private till = 0;
  private asking: Promise<string> | null = null;

  constructor(cfg: NonNullable<Config['play']>) {
    this.cfg = cfg;
  }

  /** Состояние покупки. Ошибка связи — исключение, ответ «такой покупки нет» — state: no. */
  async check(sku: string, token: string): Promise<Bought> {
    const none: Bought = { state: 'no', order: '', account: '', test: false };
    const r = await this.call('GET', this.path(sku, token));
    if (r.status === 400 || r.status === 404 || r.status === 410) return none;
    if (!r.ok) throw new Error(`Google ответил ${r.status}: ${await why(r)}`);
    const p = (await r.json()) as { purchaseState?: number; orderId?: string; obfuscatedExternalAccountId?: string; purchaseType?: number };
    const state = p.purchaseState === 0 ? 'paid' : p.purchaseState === 2 ? 'wait' : 'no';
    return { state, order: String(p.orderId ?? '').slice(0, 60), account: String(p.obfuscatedExternalAccountId ?? ''), test: p.purchaseType === 0 };
  }

  /** Товар выдан. Без этой отметки Google через три дня вернёт деньги, а повторно купить товар не даст. */
  async consume(sku: string, token: string): Promise<void> {
    for (let i = 0; ; i++) {
      try {
        const r = await this.call('POST', this.path(sku, token) + ':consume');
        // 4xx: уже погашена приложением
        if (r.ok || (r.status >= 400 && r.status < 429)) return;
        throw new Error(`${r.status}: ${await why(r)}`);
      } catch (e) {
        if (i >= 3) throw e;
        await new Promise((ok) => setTimeout(ok, 2000 * 4 ** i));
      }
    }
  }

  private path(sku: string, token: string) {
    return `${this.cfg.api}/androidpublisher/v3/applications/${encodeURIComponent(this.cfg.app)}/purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}`;
  }
  private async call(method: string, url: string, again = true): Promise<Response> {
    const r = await fetch(url, { method, headers: { Authorization: `Bearer ${await this.login()}` }, signal: AbortSignal.timeout(15000) });
    if (r.status !== 401 || !again) return r;
    this.till = 0;
    return this.call(method, url, false);
  }
  /** Пропуск к Google живёт час. Берём новый за пять минут до конца, один запрос на всех. */
  private login(): Promise<string> {
    if (Date.now() < this.till) return Promise.resolve(this.access);
    this.asking ??= this.ask().finally(() => {
      this.asking = null;
    });
    return this.asking;
  }
  private async ask(): Promise<string> {
    const { mail, key, token } = this.cfg;
    const now = Math.floor(Date.now() / 1000);
    const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const text = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: mail, scope: SCOPE, aud: token, iat: now, exp: now + 3600 })}`;
    const sign = createSign('RSA-SHA256').update(text).sign(key, 'base64url');
    const r = await fetch(token, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${text}.${sign}` }),
      signal: AbortSignal.timeout(15000),
    });
    const j = (await r.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
    if (!r.ok || !j.access_token) throw new Error(`Google не пустил сервисный аккаунт (${r.status}): ${j.error_description ?? 'проверь ключ и доступ в Play Console'}`);
    this.access = j.access_token;
    this.till = Date.now() + Math.max(60, (j.expires_in ?? 3600) - 300) * 1000;
    return this.access;
  }
}

async function why(r: Response): Promise<string> {
  const j = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
  return j?.error?.message ?? 'без объяснения';
}
