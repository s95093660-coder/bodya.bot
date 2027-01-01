// Настройки сервера: только переменные окружения, чтобы секреты не попадали в код.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export interface Config {
  port: number;
  host: string;
  /** Папка с базой данных и ключом администратора. Её нужно хранить и копировать. */
  data: string;
  /** Собранная веб-версия игры. */
  web: string;
  /** Адрес игры для игроков, например https://play.example.ru */
  url: string;
  /** Сервер стоит за nginx, Caddy или хостингом: настоящий адрес игрока берём из заголовка. */
  proxy: boolean;
  /** В каком заголовке лежит этот адрес. */
  ipHeader: string;
  /** Мест на всей машине. */
  max: number;
  /** Общие серверы, которые видят все: имя и число мест. */
  rooms: { name: string; max: number }[];
  /** Сколько личных серверов может быть открыто разом. 0 — выключить. */
  own: number;
  adminKey: string;
  /** Засчитывать ли рекламу в онлайне. Включать, когда рекламная сеть подключена. */
  ads: boolean;
  shop: { id: string; key: string } | null;
  /** Подключены «Чеки от ЮKassa»: перед оплатой игра спросит почту для чека. */
  receipts: boolean;
  /** Код ставки НДС для чека, 1 — без НДС. */
  vat: number;
  /** Покупки в приложении из Google Play: имя пакета и ключ сервисного аккаунта, которым сервер их проверяет. */
  play: { app: string; mail: string; key: string; token: string; api: string } | null;
  /** Тестовая касса: покупка проходит без денег. Только для проверки на своём компьютере. */
  payTest: boolean;
  /** Кто принимает деньги и отвечает игрокам. Показывается в правилах и политике. */
  owner: { name: string; inn: string; mail: string; address: string };
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const root = existsSync(join(here, '../package.json')) ? join(here, '..') : join(here, '../..');
  // Хостинг Railway сам сообщает, где диск и какой у игры адрес: там сервер работает без настройки.
  const railway = !!env.RAILWAY_ENVIRONMENT_ID;
  const site = env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : '';
  const data = env.RAILWAY_VOLUME_MOUNT_PATH || env.DATA_DIR || join(root, 'server/data');
  mkdirSync(data, { recursive: true });
  const max = Number(env.MAX_PLAYERS) || 400;
  return {
    port: Number(env.PORT) || 8080,
    host: env.HOST || '0.0.0.0',
    data,
    web: env.WEB_DIR || join(root, 'dist/web'),
    url: (env.PUBLIC_URL || site).replace(/\/+$/, ''),
    proxy: env.TRUST_PROXY === '1' || railway,
    ipHeader: railway ? 'x-real-ip' : 'x-forwarded-for',
    max,
    rooms: roomList(env.SERVERS || 'Бриз, Маяк, Шторм, Коралл', max),
    own: env.OWN_SERVERS === undefined || env.OWN_SERVERS === '' ? 60 : Math.max(0, Number(env.OWN_SERVERS) || 0),
    adminKey: env.ADMIN_KEY || keyFile(join(data, 'admin-key.txt')),
    ads: env.ADS === '1',
    shop: env.YOOKASSA_SHOP_ID && env.YOOKASSA_KEY ? { id: env.YOOKASSA_SHOP_ID, key: env.YOOKASSA_KEY } : null,
    receipts: env.YOOKASSA_RECEIPTS === '1',
    vat: Number(env.YOOKASSA_VAT) || 1,
    play: playKey(env),
    payTest: env.PAY_TEST === '1',
    owner: { name: env.OWNER_NAME || '', inn: env.OWNER_INN || '', mail: env.OWNER_MAIL || '', address: env.OWNER_ADDRESS || '' },
  };
}

/** «Бриз:150, Маяк» → имена и места. Без числа места делятся поровну. */
export function roomList(raw: string, total: number): { name: string; max: number }[] {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const m = /^(.*?)(?::\s*(\d+))?$/.exec(p)!;
      return { name: m[1].trim().slice(0, 18), max: Number(m[2]) || 0 };
    })
    .filter((p, i, all) => p.name && all.findIndex((q) => q.name.toLowerCase() === p.name.toLowerCase()) === i)
    .slice(0, 12);
  const list = parts.length ? parts : [{ name: 'Бриз', max: 0 }];
  const each = Math.max(10, Math.floor(total / list.length));
  return list.map((p) => ({ name: p.name, max: p.max || each }));
}

/** GPLAY_KEY: путь к файлу ключа сервисного аккаунта или само его содержимое. */
function playKey(env: NodeJS.ProcessEnv): Config['play'] {
  const raw = (env.GPLAY_KEY || '').trim();
  if (!raw) return null;
  try {
    const j = JSON.parse(raw.startsWith('{') ? raw : readFileSync(raw, 'utf8')) as { client_email?: string; private_key?: string; token_uri?: string };
    if (!j.client_email || !j.private_key) throw new Error('в ключе нет client_email или private_key');
    return { app: env.GPLAY_PACKAGE || 'app.priboysk.game', mail: j.client_email, key: j.private_key, token: j.token_uri || 'https://oauth2.googleapis.com/token', api: env.GPLAY_API || 'https://androidpublisher.googleapis.com' };
  } catch (e) {
    console.error('Google Play не подключён, проверь GPLAY_KEY:', e instanceof Error ? e.message.slice(0, 120) : 'файл не читается');
    return null;
  }
}

/** Ключ панели создаётся при первом запуске и лежит рядом с базой. */
function keyFile(path: string): string {
  if (existsSync(path)) {
    const k = readFileSync(path, 'utf8').trim();
    if (k.length >= 16) return k;
  }
  const k = randomBytes(18).toString('base64url');
  writeFileSync(path, k + '\n', { mode: 0o600 });
  return k;
}
