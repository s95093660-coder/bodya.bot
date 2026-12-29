// Держит игру в памяти телефона: открывается сразу и без интернета (одиночный режим).
const CACHE = 'priboy-1';
const SHELL = ['./', './manifest.webmanifest', './icon-192.png'];

/** Кладёт страницу и всё, на что она ссылается, и убирает файлы прошлой версии. */
async function keep(page) {
  const cache = await caches.open(CACHE);
  const html = await page.clone().text();
  const files = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], self.registration.scope).href);
  for (const url of files) {
    if (await cache.match(url)) continue;
    const r = await fetch(url);
    if (!r.ok) return; // новая версия скачалась не целиком: остаёмся на прошлой
    await cache.put(url, r);
  }
  await cache.put('./', page.clone());
  for (const q of await cache.keys()) if (q.url.includes('/assets/') && !files.includes(q.url)) await cache.delete(q);
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL.slice(1));
      const page = await fetch('./', { cache: 'no-cache' });
      if (page.ok) await keep(page);
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (rel === '' || rel === 'index.html') {
    // страница: сначала сеть, чтобы сразу приходили обновления; нет связи — берём сохранённую
    e.respondWith(
      (async () => {
        try {
          const r = await fetch(e.request);
          if (r.ok) e.waitUntil(keep(r.clone()).catch(() => undefined));
          return r;
        } catch {
          return (await caches.match('./')) ?? Response.error();
        }
      })(),
    );
  } else if (rel.startsWith('assets/')) {
    e.respondWith((async () => (await caches.match(e.request)) ?? fetch(e.request))());
  } else if (/^(icon-|manifest)/.test(rel)) {
    e.respondWith((async () => { try { return await fetch(e.request); } catch { return (await caches.match(e.request)) ?? Response.error(); } })());
  }
  // панель, оплата, правила и всё остальное идут мимо памяти
});
