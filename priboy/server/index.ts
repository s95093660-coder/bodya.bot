// ПРИБОЙ, онлайн-сервер. Запуск: npm run server
// Один процесс отдаёт игру, держит игроков, считает деньги и хранит всё в одном файле базы.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { readConfig } from './config.ts';
import { Db } from './db.ts';
import { Hub } from './hub.ts';
import { PlayStore } from './gplay.ts';
import { Desk } from './pay.ts';
import { baseUrl, clientIp, Web } from './web.ts';

/** Соединений с одного адреса: хватает общежитию, но не засыпает сервер. */
const PER_IP = 24;

export async function start(env: NodeJS.ProcessEnv = process.env) {
  const cfg = readConfig(env);
  const db = new Db(cfg.data);
  const hub = new Hub(cfg, db);
  const desk = Desk.ready(cfg) ? new Desk(cfg, db, (row) => hub.paid(row)) : null;
  hub.desk = desk;
  hub.play = cfg.play ? new PlayStore(cfg.play) : null;
  const web = new Web(cfg, hub, desk);

  const http = createServer((req, res) => {
    web.handle(req, res).catch((e) => {
      console.error('Ошибка запроса:', e instanceof Error ? e.message : e);
      if (!res.headersSent) res.statusCode = 400;
      res.end();
    });
  });
  http.requestTimeout = 20000;
  http.headersTimeout = 10000;

  const wss = new WebSocketServer({ noServer: true, maxPayload: 8192, perMessageDeflate: false });
  const ips = new Map<string, number>();
  const alive = new WeakMap<WebSocket, boolean>();
  http.on('upgrade', (req, socket, head) => {
    const ip = clientIp(req, cfg);
    if (new URL(req.url ?? '/', 'http://x').pathname !== '/ws' || (ips.get(ip) ?? 0) >= PER_IP) {
      socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      ips.set(ip, (ips.get(ip) ?? 0) + 1);
      alive.set(ws, true);
      ws.on('pong', () => alive.set(ws, true));
      ws.on('close', () => {
        const n = (ips.get(ip) ?? 1) - 1;
        if (n > 0) ips.set(ip, n);
        else ips.delete(ip);
      });
      hub.join(ws, db.ipHash(ip), baseUrl(req, cfg));
    });
  });
  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.get(ws)) ws.terminate();
      else {
        alive.set(ws, false);
        ws.ping();
      }
    }
  }, 25000);

  hub.run();
  desk?.run();
  await new Promise<void>((ok, no) => {
    http.once('error', no);
    http.listen(cfg.port, cfg.host, ok);
  });
  const port = (http.address() as AddressInfo).port;
  return {
    port,
    cfg,
    hub,
    db,
    async close() {
      clearInterval(beat);
      desk?.stop();
      hub.stop();
      await new Promise((ok) => setTimeout(ok, 200));
      for (const ws of wss.clients) ws.terminate();
      await new Promise((ok) => http.close(ok));
      db.close();
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await start();
  console.log(`ПРИБОЙ запущен: http://localhost:${s.port}`);
  console.log(`Панель управления: http://localhost:${s.port}/admin`);
  console.log(process.env.ADMIN_KEY ? 'Ключ панели взят из ADMIN_KEY' : `Ключ панели лежит в файле ${s.cfg.data}/admin-key.txt`);
  console.log(`Касса: ${s.cfg.shop ? 'ЮKassa' : s.cfg.payTest ? 'тестовая, без денег' : 'не подключена'}. Google Play: ${s.cfg.play ? `подключён, ${s.cfg.play.app}` : 'не подключён'}. Реклама: ${s.cfg.ads ? 'засчитывается' : 'выключена'}.`);
  if (process.env.RAILWAY_ENVIRONMENT_ID && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
    console.warn('Диск не подключён: после каждого обновления прогресс игроков пропадёт. Добавь Volume, путь /data');
  }
  let off = false;
  const stop = () => {
    if (off) return;
    off = true;
    console.log('Сохраняем игроков и выключаемся');
    void s.close().then(() => process.exit(0));
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('uncaughtException', (e) => console.error('Непредвиденная ошибка:', e));
  process.on('unhandledRejection', (e) => console.error('Непредвиденная ошибка:', e));
}
