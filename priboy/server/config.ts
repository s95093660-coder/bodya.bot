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
  max: number;
  adminKey: string;
  /** Засчитывать ли рекламу в онлайне. Включать, когда рекламная сеть подключена. */
  ads: boolean;
  shop: { id: string; key: string } | null;
  /** Подключены «Чеки от ЮKassa»: перед оплатой игра спросит почту для чека. */
  receipts: boolean;
  /** Код ставки НДС для чека, 1 — без НДС. */
  vat: number;
  /** Тестовая касса: покупка проходит без денег. Только для проверки на своём компьютере. */
  payTest: boolean;
  /** Кто принимает деньги и отвечает игрокам. Показывается в правилах и политике. */
  owner: { name: string; inn: string; mail: string; address: string };
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const root = existsSync(join(here, '../package.json')) ? join(here, '..') : join(here, '../..');
  const data = env.DATA_DIR || join(root, 'server/data');
  mkdirSync(data, { recursive: true });
  return {
    port: Number(env.PORT) || 8080,
    host: env.HOST || '0.0.0.0',
    data,
    web: env.WEB_DIR || join(root, 'dist/web'),
    url: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
    proxy: env.TRUST_PROXY === '1',
    max: Number(env.MAX_PLAYERS) || 300,
    adminKey: env.ADMIN_KEY || keyFile(join(data, 'admin-key.txt')),
    ads: env.ADS === '1',
    shop: env.YOOKASSA_SHOP_ID && env.YOOKASSA_KEY ? { id: env.YOOKASSA_SHOP_ID, key: env.YOOKASSA_KEY } : null,
    receipts: env.YOOKASSA_RECEIPTS === '1',
    vat: Number(env.YOOKASSA_VAT) || 1,
    payTest: env.PAY_TEST === '1',
    owner: { name: env.OWNER_NAME || '', inn: env.OWNER_INN || '', mail: env.OWNER_MAIL || '', address: env.OWNER_ADDRESS || '' },
  };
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
