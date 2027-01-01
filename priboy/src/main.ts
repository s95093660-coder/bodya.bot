// Запуск: шрифты → площадка → сохранение → город → титр → игра.
import '@fontsource/golos-text/cyrillic-500.css';
import '@fontsource/golos-text/cyrillic-600.css';
import '@fontsource/golos-text/cyrillic-700.css';
import '@fontsource/golos-text/latin-500.css';
import '@fontsource/golos-text/latin-600.css';
import '@fontsource/golos-text/latin-700.css';
import '@fontsource/golos-text/latin-ext-500.css';
import '@fontsource/golos-text/latin-ext-600.css';
import '@fontsource/golos-text/latin-ext-700.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/unbounded/cyrillic-800.css';
import '@fontsource/unbounded/latin-700.css';
import '@fontsource/unbounded/latin-800.css';
import '@fontsource/unbounded/latin-ext-700.css';
import '@fontsource/unbounded/latin-ext-800.css';
import './ui/style.css';
import { Driver } from './game/driver';
import { Game } from './game/game';
import { guessQuality, type Quality } from './game/gfx';
import { lanePath } from './game/lanes';
import { Store } from './game/store';
import { dayOf } from '../shared/economy';
import { HOME } from './net/net';
import { platform } from './platform/platform';
import { ONLINE } from './ui/panels';
import { creator, intro, title, type Shot } from './ui/start';

const root = document.getElementById('ui')!, canvas = document.getElementById('view') as HTMLCanvasElement, boot = root.querySelector<HTMLElement>('.boot')!;
const barE = boot.querySelector<HTMLElement>('.bar > i')!, label = boot.querySelector('small')!, tip = boot.querySelector('.tip')!;
const TIPS = ['Машина далеко? Вызови её с телефона: водитель пригонит к обочине.', 'Каждый разряд в работе прибавляет к оплате пять процентов.', 'На рассвете и на закате крупная рыба клюёт чаще.', 'Кофейня зарабатывает, даже когда игра закрыта.', 'В заносе копятся очки дрифта. Удар их сжигает.', 'Сорок ракушек спрятаны по всему городу. Одна из них — на пирсе.', 'Камеры штрафуют, только если превысить на двадцать и больше.', 'Дома можно поспать бесплатно, в гостинице — за деньги.'];
tip.textContent = TIPS[(Math.random() * TIPS.length) | 0];
const step = (k: number, l: string) => { barE.style.width = `${Math.round(k * 100)}%`; label.textContent = l; };

/** Планы титра и вступления. */
const TITLE: Shot[] = [
  { a: [-60, 13, 402], b: [70, 15, 396], ta: [-150, 14, 300], tb: [150, 16, 290], T: 15, fov: 50 },
  { a: [470, 24, 250], b: [420, 30, 180], ta: [560, 14, 330], tb: [600, 14, 200], T: 13, fov: 48 },
  { a: [-250, 9, 330], b: [-120, 10, 336], ta: [-100, 12, 300], tb: [40, 16, 300], T: 14, fov: 52 },
];
const INTRO: Shot = { a: [-60, 13, 402], b: [30, 14, 400], ta: [-150, 14, 300], tb: [60, 16, 290], T: 5.2, fov: 50, text: 'Прибойск пахнет солью, бензином и булочками с корицей.' };

async function main() {
  step(0.02, 'Открываем порт');
  const F = ['700 20px Unbounded', '800 20px Unbounded', "500 16px 'Golos Text'", "600 16px 'Golos Text'", "700 16px 'Golos Text'"];
  await Promise.race([Promise.all(F.flatMap((f) => [document.fonts.load(f, 'Прибой'), document.fonts.load(f, 'Priboy 125'), document.fonts.load(f, '₽')])), new Promise((r) => setTimeout(r, 5000))]).catch(() => undefined);
  await platform.init(); const store = new Store(); await store.load();
  const q = (['low', 'medium', 'high', 'ultra'].includes(store.set.quality) ? store.set.quality : guessQuality()) as Quality;
  const g = new Game(canvas, root, store, q); if (import.meta.env.DEV || (__DEMO__ && new URLSearchParams(location.search).has('dbg'))) debug(g);
  store.on(() => g.ui.refresh()); await g.init(step); step(1, 'Готово');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.stop(); store.save(true); fail('Телефону не хватило видеопамяти. Перезапусти игру: прогресс сохранён.'); });
  await g.ui.settle(); (window as unknown as { __priboyPaid: () => void }).__priboyPaid = () => void g.ui.settle();
  if (platform.id === 'yandex') setInterval(() => { if (!document.hidden && store.s.made) platform.score(store.s.xp); }, 90000);
  (window as unknown as { __priboyBack: () => boolean }).__priboyBack = () => g.ui.back();
  if (store.s.made) home(g); g.start(); platform.ready(); boot.classList.add('out'); setTimeout(() => boot.remove(), 600);
  // на сервер входим, пока на экране титр: к нажатию «Играть» профиль уже загружен
  const ask = new URLSearchParams(ONLINE ? location.search : ''), join = ask.get('join'); if (join && /^\d{6,7}(-\w{4,12})?$/.test(join)) { g.net.social.join = join; history.replaceState(null, '', location.pathname); }
  const net = !ONLINE ? '' : ask.get('server') || store.set.server || HOME, mine = !!net && g.net.knows(net); let link = net && (store.s.made || mine) ? enter(g, net) : null;
  await title(g, TITLE); await g.ui.fade(1);
  if (link) { if (g.net.busy) await Promise.race([link, wait(5000)]); while (!g.net.online && mine && !(await alone(g))) await (link = enter(g, net)); }
  const back = store.s.made; g.cam.cine = null;
  if (!back) { await wait(120); void g.ui.fade(0); await creator(g); await g.ui.fade(1); if (net) { apart(g); link = g.net.connect(net); } await intro(g, [INTRO, garage(g), arrival(g)]); } else { g.cam.snap(); g.ui.hideHud(false); await wait(80); await g.ui.fade(0); }
  g.started = true; g.ui.mode('foot'); if (net) void Promise.resolve(link).then(() => { if (!g.net.online) g.ui.toast('Сервер не ответил, пока играешь без сети. Войти можно в телефоне', 'info', 'cloud'); }); if (!back) g.ui.teach(); else if (store.s.daily.day !== dayOf(store.now()) && store.s.story > 1) g.ui.toast('Подарок дня ждёт в телефоне', 'info', 'gift');
}
/** Вход на сервер до начала игры: герой сразу встаёт туда, где живёт его онлайн-профиль. */
async function enter(g: Game, net: string) { const ok = await g.net.connect(net); if (ok && !g.started && g.save.made) home(g); return ok; }
/** Сервер молчит, а профиль игрока там. Возвращает true, если игрок согласен побыть один. */
async function alone(g: Game) { void g.ui.fade(0); const y = (await g.ui.box(`<h2>Сервер не отвечает</h2><p class="txt">Твой онлайн-профиль цел и ждёт на сервере. Можно попробовать ещё раз или пока поиграть одному: это отдельная игра со своим прогрессом.</p>`, [{ t: 'Играть одному' }, { t: 'Повторить', c: 'go' }])) === 0; await g.ui.fade(1); return y; }
/** Вернувшийся игрок просыпается дома, у гаража или на вокзале. */
function home(g: Game) { const s = g.save, H = ['homePent', 'homeLoft', 'homeHouse', 'homeFlat', 'homeRoom'], I = ['penthouse', 'loft', 'house', 'flat', 'room'], i = I.findIndex((h) => s.homes.includes(h)), p = g.city.poi[i >= 0 ? H[i] : s.story > 3 ? 'garage' : 'station'], k = 2.4; const x = p.x + Math.sin(p.yaw) * k, z = p.z + Math.cos(p.yaw) * k; g.teleport(g.city.col.free(x, z, 0.4) ? x : p.x, g.city.col.free(x, z, 0.4) ? z : p.z, p.yaw); if (s.cars.length) { const c = g.curb(g.px, g.pz, 4); if (c) g.spawnOwn(c.x, c.z, c.yaw); } }
/** Все новички выходят из одной двери вокзала: расставляем их, чтобы они не стояли друг в друге. */
function apart(g: Game) { const P = g.player, y = P.yaw; for (let i = 0; i < 9; i++) { const r = (Math.random() - 0.5) * 11, f = Math.random() * 3.5, x = P.x + Math.sin(y) * f - Math.cos(y) * r, z = P.z + Math.cos(y) * f + Math.sin(y) * r; if (g.city.col.free(x, z, 0.7)) { g.teleport(x, z, y); return; } } }
/** Второй план вступления: ряд гаражей и та самая дверь. */
function garage(g: Game): Shot { const P = g.city.poi.garage, s = Math.sin(P.yaw), c = Math.cos(P.yaw), at = (f: number, r: number, h: number): [number, number, number] => [P.x + s * f - c * r, h, P.z + c * f + s * r]; return { a: at(15, -9, 4.2), b: at(9, 2, 2.2), ta: at(-2, 0, P.y + 1.9), tb: at(-2, 0.4, P.y + 1.7), T: 5.2, fov: 50, text: 'Дед оставил тебе гараж №17 и то, что в нём стоит.' }; }
/** Последний план вступления: герой выходит с вокзала. На вертикальном экране кадр узкий, поэтому камера держит героя в середине. */
function arrival(g: Game): Shot { const P = g.player, s = Math.sin(P.yaw), c = Math.cos(P.yaw), far = innerWidth > innerHeight ? 6 : 1, at = (f: number, r: number, h: number): [number, number, number] => [P.x + s * f - c * r, h, P.z + c * f + s * r], y = P.y; return { a: at(6.5, 3.4, 1.1), b: at(-4.2, 1.1, 2.2), ta: [P.x, y + 1.2, P.z], tb: [P.x + s * far, y + 1.3, P.z + c * far], T: 5.4, fov: 50, text: 'Поезд, рюкзак и ключ от чужой жизни. Теперь она твоя.' }; }
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function fail(why: string) { const e = document.createElement('div'); e.className = 'boot'; e.innerHTML = `<div class="logo">ПРИБОЙ</div><p class="tip"></p><button class="btn go">Перезапустить</button>`; e.querySelector('.tip')!.textContent = why; e.querySelector('button')!.addEventListener('click', () => location.reload()); boot.remove(); root.append(e); }

/** Отладка и автопроверки: window.dbg. Есть только в режиме разработки и в демо-сборке с ?dbg. */
function debug(g: Game) {
  (window as unknown as { dbg: unknown }).dbg = {
    g, Driver, lanePath, step(n: number, dt = 1 / 30) { for (let i = 0; i < n; i++) g.tick(dt); }, render() { g.render(1 / 60); },
    shot(x: number, y: number, z: number, tx: number, ty: number, tz: number, hour: number, fov = 60, abs = 0) { const G = g.city.ground, a = abs ? 0 : G.height(x, z), b = abs ? 0 : G.height(tx, tz), V = g.cam.cam.position.constructor as new (x: number, y: number, z: number) => typeof g.cam.cam.position; g.gfx.env.hour = hour; g.cam.cine = { p: new V(x, y + a, z), t: new V(tx, ty + b, tz), fov }; g.cam.snap(); g.tick(0.001); g.gfx.env.update(0, g.cam.cam, true); g.render(1 / 60); g.cam.cine = null; return { calls: g.gfx.r.info.render.calls, tris: g.gfx.r.info.render.triangles }; },
  };
}
main().catch((e) => { console.error(e); fail(/webgl/i.test(String(e)) ? 'Браузер не поддерживает WebGL 2. Обнови его или открой игру в Chrome.' : 'Город не загрузился. Проверь связь и попробуй ещё раз.'); });
