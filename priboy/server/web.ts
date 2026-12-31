// Раздаёт игру, панель управления и служебные страницы.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { Admin } from './admin.ts';
import type { Config } from './config.ts';
import type { Hub } from './hub.ts';
import { PROTO } from '../shared/proto.ts';
import { erasing, privacy, rules } from './legal.ts';
import type { Desk } from './pay.ts';

const br = promisify(brotliCompress);
const gz = promisify(gzip);
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.apk': 'application/vnd.android.package-archive',
};
const TEXT = /text|json|javascript|svg|manifest/;
interface Entry {
  mtime: number;
  type: string;
  tag: string;
  raw: Buffer;
  br?: Buffer;
  gz?: Buffer;
}

/** Адрес игрока. За обратным прокси он приходит в заголовке, без прокси заголовку не верим. */
export function clientIp(req: IncomingMessage, cfg: Config): string {
  const f = cfg.proxy ? String(req.headers['x-forwarded-for'] ?? '').split(',').pop()?.trim() : '';
  return f || req.socket.remoteAddress || '';
}
/** Адрес сервера, каким его видит игрок. */
export function baseUrl(req: IncomingMessage, cfg: Config): string {
  if (cfg.url) return cfg.url;
  const host = String(req.headers.host ?? '').replace(/[^\w.:[\]-]/g, '');
  const safe = cfg.proxy ? req.headers['x-forwarded-proto'] !== 'http' : false;
  return `${safe ? 'https' : 'http'}://${host}`;
}

const page = (title: string, body: string) =>
  `<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b2630;color:#f7fbf8;font:500 17px/1.5 system-ui,sans-serif}main{max-width:420px;padding:24px;text-align:center}h1{font-size:26px;margin:0 0 10px}p{color:#a9c4c8;margin:0 0 20px}button,a{display:inline-block;border:0;border-radius:12px;background:#ff5a3c;color:#fff;font:700 16px/1 system-ui,sans-serif;padding:16px 26px;text-decoration:none;cursor:pointer}</style><main>${body}</main></html>`;

export class Web {
  private cfg: Config;
  private hub: Hub;
  private desk: Desk | null;
  private admin: Admin;
  private cache = new Map<string, Entry>();
  private panel: string;
  constructor(cfg: Config, hub: Hub, desk: Desk | null) {
    this.cfg = cfg;
    this.hub = hub;
    this.desk = desk;
    this.admin = new Admin(hub);
    this.panel = readFileSync(fileURLToPath(new URL('./admin.html', import.meta.url)), 'utf8');
  }

  async handle(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const url = new URL(req.url ?? '/', 'http://x');
    const path = url.pathname;
    if (req.method === 'POST') {
      if (path === '/admin/api') return this.api(req, res);
      if (path === '/api/pay/hook') {
        if (this.desk) await this.desk.hook(JSON.parse((await body(req, 65536)) || 'null'));
        return this.send(res, 200, 'text/plain', 'ok');
      }
      if (path === '/pay-test') {
        const ok = !!this.desk?.test(new URLSearchParams(await body(req, 2048)).get('id') ?? '');
        return this.send(res, ok ? 200 : 404, MIME['.html'], page('Тестовая касса', ok ? '<h1>Оплачено</h1><p>Деньги не списаны, это проверка. Вернись в игру: товар уже там.</p>' : '<h1>Счёт не найден</h1><p>Он уже оплачен или тестовая касса выключена.</p>'));
      }
      return this.send(res, 404, 'text/plain', 'not found');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return this.send(res, 405, 'text/plain', 'method not allowed');
    if (path === '/health') return this.send(res, 200, MIME['.json'], JSON.stringify({ ok: true, online: this.hub.live.size, max: this.cfg.max, up: Math.round((Date.now() - this.hub.started) / 1000) }));
    if (path === '/servers') {
      // список серверов спрашивает титр: приложение Android открыто с другого адреса, поэтому ответ доступен всем
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store');
      return this.send(res, 200, MIME['.json'], JSON.stringify({ v: PROTO, own: this.cfg.own > 0, l: this.hub.list(), best: this.hub.best().id }));
    }
    if (path === '/paid') return this.send(res, 200, MIME['.html'], page('Оплата', '<h1>Спасибо!</h1><p>Как только банк подтвердит платёж, товар появится в игре. Обычно это несколько секунд.</p><a href="/">Вернуться в игру</a>'));
    if (path === '/pay-test' && this.cfg.payTest && !this.cfg.shop) {
      const id = (url.searchParams.get('id') ?? '').replace(/[^\w.-]/g, '');
      return this.send(res, 200, MIME['.html'], page('Тестовая касса', `<h1>Тестовая касса</h1><p>Здесь будет страница ЮKassa. Сейчас деньги не списываются.</p><form method="post"><input type="hidden" name="id" value="${id}"><button>Оплатить понарошку</button></form>`));
    }
    if (path === '/privacy') return this.send(res, 200, MIME['.html'], privacy(this.cfg));
    if (path === '/rules') return this.send(res, 200, MIME['.html'], rules(this.cfg));
    if (path === '/delete') return this.send(res, 200, MIME['.html'], erasing(this.cfg));
    if (path === '/admin' || path === '/admin/') {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'");
      res.setHeader('Cache-Control', 'no-store');
      return this.send(res, 200, MIME['.html'], this.panel);
    }
    return this.file(req, res, path);
  }

  private async api(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('Cache-Control', 'no-store');
    const json = (code: number, v: unknown) => this.send(res, code, MIME['.json'], JSON.stringify(v));
    const who = this.admin.enter(clientIp(req, this.cfg), req.headers.authorization);
    if (who !== 'ok') return json(who === 'wait' ? 429 : 401, { err: who === 'wait' ? 'Слишком много попыток. Подожди пятнадцать минут' : 'Ключ не подошёл' });
    try {
      const m = JSON.parse(await body(req, 16384));
      return json(200, { ok: this.admin.run(m) });
    } catch (e) {
      return json(400, { err: e instanceof Error ? e.message : 'Ошибка' });
    }
  }

  private async file(req: IncomingMessage, res: ServerResponse, path: string) {
    let rel: string;
    try {
      rel = normalize(decodeURIComponent(path));
    } catch {
      return this.send(res, 400, 'text/plain', 'bad request');
    }
    if (rel.includes('\0') || rel.split(/[\\/]/).some((p) => p === '..' || (p.startsWith('.') && p.length > 1 && p !== '.well-known'))) return this.send(res, 404, 'text/plain', 'not found');
    let full = join(this.cfg.web, rel);
    if (!full.startsWith(normalize(this.cfg.web + sep)) && full !== normalize(this.cfg.web)) return this.send(res, 404, 'text/plain', 'not found');
    if (rel.endsWith('/') || rel === sep || rel === '.') full = join(full, 'index.html');
    if (!existsSync(full) || !statSync(full).isFile()) {
      if (rel === '/' || rel === '.') return this.send(res, 503, MIME['.html'], page('ПРИБОЙ', '<h1>Сервер работает</h1><p>Но сама игра ещё не собрана. Выполни на сервере команду npm run build.</p>'));
      return this.send(res, 404, 'text/plain; charset=utf-8', 'Такой страницы нет');
    }
    const mtime = statSync(full).mtimeMs;
    let e = this.cache.get(full);
    if (!e || e.mtime !== mtime) {
      let raw = readFileSync(full);
      // своей странице говорим, что игровой сервер здесь же, а ссылке в мессенджерах — полный адрес обложки
      if (full === join(this.cfg.web, 'index.html')) raw = Buffer.from(raw.toString('utf8').replace('name="priboy-server" content=""', 'name="priboy-server" content="1"').replace('content="./cover.jpg"', `content="${this.cfg.url}/cover.jpg"`));
      e = { mtime, raw, type: MIME[extname(full).toLowerCase()] ?? 'application/octet-stream', tag: `"${createHash('sha1').update(raw).digest('base64url').slice(0, 16)}"` };
      if (raw.length < 8e6) this.cache.set(full, e);
    }
    res.setHeader('ETag', e.tag);
    // файлы с отпечатком в имени не меняются никогда, остальные проверяются при каждом заходе
    res.setHeader('Cache-Control', /[\\/]assets[\\/]/.test(rel) ? 'public, max-age=31536000, immutable' : 'no-cache');
    if (req.headers['if-none-match'] === e.tag) return this.send(res, 304, e.type, '');
    let out = e.raw;
    if (TEXT.test(e.type) && e.raw.length > 1200) {
      const acc = String(req.headers['accept-encoding'] ?? '');
      res.setHeader('Vary', 'Accept-Encoding');
      if (/\bbr\b/.test(acc)) {
        out = e.br ??= await br(e.raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
        res.setHeader('Content-Encoding', 'br');
      } else if (/\bgzip\b/.test(acc)) {
        out = e.gz ??= await gz(e.raw, { level: 8 });
        res.setHeader('Content-Encoding', 'gzip');
      }
    }
    return this.send(res, 200, e.type, out, req.method === 'HEAD');
  }

  private send(res: ServerResponse, code: number, type: string, data: string | Buffer, head = false) {
    res.statusCode = code;
    if (code !== 304) {
      res.setHeader('Content-Type', type);
      res.setHeader('Content-Length', Buffer.byteLength(data));
    }
    res.end(head || code === 304 ? undefined : data);
  }
}

function body(req: IncomingMessage, max: number): Promise<string> {
  return new Promise((ok, no) => {
    const parts: Buffer[] = [];
    let n = 0;
    req.on('data', (d: Buffer) => {
      n += d.length;
      if (n > max) {
        no(new Error('Слишком большой запрос'));
        req.destroy();
      } else parts.push(d);
    });
    req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
    req.on('error', no);
  });
}
