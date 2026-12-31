// Начало игры: титр над живым городом, создание персонажа, короткое вступление.
import * as THREE from 'three';
import { cleanName } from '../../shared/economy';
import { CLOTHES, DEFAULT_LOOK, FACES, HAIR_COLORS, SHAPES, SKINS, type Look, type Slot } from '../../shared/wardrobe';
import { lerp, smooth } from '../core/math';
import type { Game } from '../game/game';
import type { View } from '../game/studio';
import { install, platform } from '../platform/platform';
import { count, el, esc, ic, show, text } from './dom';
import { faceActs, hairHtml, ONLINE, traitHtml } from './panels';
import { plate } from './social';

export const WAVE = '<svg viewBox="0 0 300 16" aria-hidden="true"><path d="M2 9c12.500 0 12.500-7 25-7s12.500 7 25 7 12.500-7 25-7 12.500 7 25 7 12.500-7 25-7 12.500 7 25 7 12.500-7 25-7 12.500 7 25 7 12.500-7 25-7 12.500 7 25 7 12.500-7 25-7 12.500 7 23 7" fill="none" stroke="#ff5a3c" stroke-width="4.500" stroke-linecap="round"/></svg>';
type V = [number, number, number];
/** Ракурс: камера плавно едет из a в b и смотрит из ta в tb. */
export interface Shot { a: V; b: V; ta: V; tb: V; T: number; fov?: number; text?: string }

function fly(g: Game, s: Shot, k: number, p: THREE.Vector3, t: THREE.Vector3) {
  const q = smooth(0, 1, k) * 0.5 + k * 0.5, y = (x: number, z: number, h: number) => Math.max(g.city.ground.height(x, z), 0) + h;
  p.set(lerp(s.a[0], s.b[0], q), 0, lerp(s.a[2], s.b[2], q)); p.y = lerp(y(s.a[0], s.a[2], s.a[1]), y(s.b[0], s.b[2], s.b[1]), q); t.set(lerp(s.ta[0], s.tb[0], q), lerp(s.ta[1], s.tb[1], q), lerp(s.ta[2], s.tb[2], q));
  g.cam.cine = { p, t, fov: s.fov ?? 52 };
}

/** Титр. Возвращается, когда игрок нажал «Играть». Профиль может прийти с сервера, пока титр на экране. */
export function title(g: Game, shots: Shot[]): Promise<void> {
  const ui = g.ui; ui.hold++; ui.hideHud(true); let i = 0, t = 0; const p = new THREE.Vector3(), q = new THREE.Vector3(), cam = (dt: number) => { t += dt; const s = shots[i]; if (t > s.T) { t = 0; i = (i + 1) % shots.length; veil(); } fly(g, shots[i], t / shots[i].T, p, q); };
  const fog = el('div', 'fx black'); fog.style.transition = 'opacity .5s'; ui.root.insertBefore(fog, ui.root.lastElementChild); const veil = () => { fog.style.transition = 'none'; fog.style.opacity = '.55'; requestAnimationFrame(() => { fog.style.transition = 'opacity 1.1s'; fog.style.opacity = '0'; }); };
  ui.tickers.add(cam); cam(0); const e = el('div', 'title', `<h1 class="logo">ПРИБОЙ${WAVE}</h1><p></p><div class="tsv" hidden></div><div class="acts"><button class="btn go" data-k="go"></button><button class="btn" data-k="set">Настройки</button><button class="btn" data-k="put" hidden>Установить</button></div><small class="law" hidden></small><span class="ver"></span>`), [hi, ver, btnGo, put, srv, law] = ['p', '.ver', '.go', '[data-k=put]', '.tsv', '.law'].map((q) => e.querySelector<HTMLElement>(q)!);
  const words = () => { const on = g.save.made, N = g.net; text(hi, on ? `С возвращением, ${g.save.name}. Город заждался.` : N.social.join ? 'Тебя зовут играть вместе. Создай героя, и окажешься в одном городе с другом.' : 'Открытый город у моря: работай, гоняй, строй своё дело и живи как хочешь.'); text(btnGo, on ? 'Продолжить' : 'Играть'); put.hidden = !install.ask; text(ver, `Версия ${__VERSION__}${N.online ? `. В городе ${count(N.count, 'игрок', 'игрока', 'игроков')}` : N.busy ? '. Подключаемся к серверу' : ''}`); const h = ONLINE ? plate(ui) : ''; if (srv.dataset.h !== h) { srv.dataset.h = h; srv.innerHTML = h; show(srv, !!h); } const u = ONLINE && h ? N.site : ''; if (law.dataset.u !== u + on) { law.dataset.u = u + on; law.innerHTML = `Нажимая «${on ? 'Продолжить' : 'Играть'}», ты принимаешь <a href="${esc(u)}/rules" target="_blank" rel="noopener">правила</a> и <a href="${esc(u)}/privacy" target="_blank" rel="noopener">политику</a> игры по сети`; show(law, !!u); } }; words(); ui.tickers.add(words); if (ONLINE) void g.net.social.peek(g.net.site);
  ui.root.insertBefore(e, ui.root.lastElementChild);
  return new Promise((done) => {
    const go = () => { removeEventListener('keydown', key); g.audio.unlock(); g.audio.sfx('start'); fullscreen(); ui.tickers.delete(cam); ui.tickers.delete(words); e.remove(); fog.remove(); ui.hold--; done(); };
    const key = (ev: KeyboardEvent) => { if (ev.code === 'Enter' && !ui.sheet) { ev.preventDefault(); go(); } }; addEventListener('keydown', key);
    e.addEventListener('click', (ev) => { const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k; if (k === 'go') go(); else if (k === 'put') void install.ask?.(); else if (k === 'set') { g.audio.unlock(); ui.reopen('settings'); } else if (k === 'srv') { g.audio.unlock(); ui.reopen('servers'); } });
  });
}
/** Полный экран на телефоне: браузер разрешает его только по касанию и может отказать. */
function fullscreen() { if (__TARGET__ !== 'web' || !matchMedia('(pointer: coarse)').matches || !document.fullscreenEnabled || document.fullscreenElement) return; void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined); }

const NAMES: string[][] = [['Артём', 'Максим', 'Кирилл', 'Денис', 'Миша', 'Рома', 'Глеб', 'Тимур', 'Егор', 'Саша'], ['Аня', 'Лена', 'Даша', 'Катя', 'Вика', 'Полина', 'Ника', 'Юля', 'Соня', 'Рита']], LAST = ['Бриз', 'Мороз', 'Коваль', 'Чайка', 'Ветер', 'Якорь', 'Маяк', 'Залив', 'Сокол', 'Причал', 'Гром', 'Ромашка'];
const any = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
/** Вещи, с которых можно начать. */
const starter = (s: Slot) => CLOTHES.filter((c) => c.slot === s && !c.work && !c.season && !c.pearl && !c.set && c.price <= 5500);

type Tab = 'who' | 'hair' | 'wear';
/** Создание персонажа: слева герой в студии, справа выбор. Камера сама подъезжает к тому, что меняют. */
export function creator(g: Game): Promise<void> {
  const ui = g.ui, P = g.player, ST = g.studio; let l: Look = { ...DEFAULT_LOOK }, tab: Tab = 'who', name = cleanName(platform.userName() ?? ''), own = name.length > 1; const suggest = (sex: number) => `${any(NAMES[sex])} ${any(LAST)}`; if (!own) name = suggest(l.sex);
  const FULL = { h: 0.93, d: 4.6, p: 0.06 }, near = () => ({ h: l.sex ? 1.53 : 1.62, d: 1.9, p: 0.03 }), at = (s: string) => (s === 'shoes' ? { h: 0.24, d: 1.9, p: 0.22 } : s === 'hat' ? near() : s === 'top' || s === 'acc' ? { h: 1.24, d: 3, p: 0.05 } : s === 'bottom' ? { h: 0.62, d: 3.1, p: 0.05 } : FULL), S: [Slot, string][] = [['top', 'Верх'], ['bottom', 'Низ'], ['shoes', 'Обувь'], ['hat', 'Голова'], ['acc', 'Детали']], TABS: [Tab, string][] = [['who', 'Внешность'], ['hair', 'Причёска'], ['wear', 'Одежда']];
  let wave = 0; const hi = () => { wave = 1.7; if (ST.human) ST.human.mode = 'wave'; };
  const put = (n: Look, view: View | null = null, turn = false) => { l = n; ST.look(l, turn); if (view) ST.view(view); ui.repaint(); };
  const dice = () => { const sex: 0 | 1 = Math.random() < 0.5 ? 0 : 1, hair = sex ? any([1, 3, 4, 5, 6, 9, 10]) : any([0, 1, 2, 5, 8]); if (!own) name = suggest(sex); put({ ...l, sex, skin: (Math.random() * SKINS.length) | 0, hair, hairC: (Math.random() * HAIR_COLORS.length) | 0, face: sex ? 0 : (Math.random() * FACES.length) | 0, shape: (Math.random() * SHAPES.length) | 0, top: any(starter('top')).id, bottom: any(starter('bottom')).id, shoes: any(starter('shoes')).id, hat: Math.random() < 0.65 ? 'none_hat' : any(starter('hat')).id, acc: Math.random() < 0.7 ? 'none_acc' : any(starter('acc')).id }, FULL, true); };
  return new Promise((done) => {
    const ready = () => { const n = cleanName(name); if (n.length < 2) { ui.toast('Придумай имя: хотя бы две буквы', 'info', 'user'); ui.root.querySelector<HTMLInputElement>('[data-i=name]')?.focus(); return; } if (!g.act({ t: 'name', name: n, look: l }, false).ok) return; g.setLook(l); ui.close(true); done(); };
    const F = faceActs(() => l, (n) => put(n, near())); ST.person(l, FULL); hi();
    ui.present({
      id: 'creator', title: 'Кто приехал?', side: true, locked: true, bal: false, live: false, flag: 'P',
      html: () => `<div class="nm"><input type="text" maxlength="18" data-i="name" value="${esc(name)}" placeholder="Имя, например Артём Бриз" aria-label="Имя" autocomplete="off" enterkeyhint="done"><button class="btn" data-a="dice" aria-label="Случайный персонаж">${ic('refresh', 20)}</button></div>
        <div class="tabs">${TABS.map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-a="tab:${k}">${n}</button>`).join('')}</div>${tab === 'who' ? `<div class="sec">Кто ты</div><div class="seg"><button class="chip${l.sex ? '' : ' on'}" data-a="sex:0">Парень</button><button class="chip${l.sex ? ' on' : ''}" data-a="sex:1">Девушка</button></div>
        <div class="sec">Кожа</div><div class="sw">${SKINS.map((c, i) => `<button class="swt${l.skin === i ? ' on' : ''}" style="--c:${c}" data-a="skin:${i}" aria-label="Тон кожи ${i + 1}"></button>`).join('')}</div>${traitHtml(ui, l)}` : tab === 'hair' ? hairHtml(ui, l)
        : `${S.map(([s, n]) => `<div class="sec">${n}<small>${CLOTHES.find((c) => c.id === l[s])?.name ?? ''}</small></div><div class="sw">${starter(s).map((c) => `<button class="swt two${l[s] === c.id ? ' on' : ''}" style="--c:${c.style ? c.c1 : 'transparent'};--d:${c.style ? c.c2 : 'transparent'}" data-a="wear:${s}|${c.id}" aria-label="${esc(c.name)}">${c.style ? '' : ic('x', 17)}</button>`).join('')}</div>`).join('')}<p class="note">Всё это потом можно сменить в магазине «Бриз».</p>`}`,
      foot: () => `<button class="btn go wide" data-a="ready">В город</button>`, input: { name: (v) => { name = v; own = v.trim().length > 0; } },
      acts: { dice, ready, tab: (k) => { tab = k as Tab; ST.view(tab === 'hair' ? near() : FULL); ST.face(); ui.repaint(); const b = ui.root.querySelector('.sheet .body'); if (b) b.scrollTop = 0; }, sex: (v) => { const x = v === '1' ? 1 : 0; if (x === l.sex) return; if (!own) name = suggest(x); put({ ...l, sex: x, hair: x ? 3 : 1, face: 0 }, FULL, true); hi(); }, skin: (v) => put({ ...l, skin: +v }), wear: (a) => { const [s, id] = a.split('|'); put({ ...l, [s]: id }, at(s)); }, ...F },
      opened: (e) => e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.target as HTMLElement).tagName === 'INPUT') { (ev.target as HTMLInputElement).blur(); } }), frame: (dt) => { if (wave > 0 && (wave -= dt) <= 0 && ST.human) ST.human.mode = 'free'; ST.update(dt); }, closed: () => { ST.close(); P.h.lod(1); },
    });
  });
}

/** Вступление: несколько планов с подписями, можно пропустить. */
export async function intro(g: Game, shots: Shot[]): Promise<void> {
  const ui = g.ui; ui.hold++; ui.hideHud(true); let skip = false, next: (() => void) | null = null; const p = new THREE.Vector3(), q = new THREE.Vector3(), before = ui.root.lastElementChild, top = el('i', 'lb t'), bot = el('i', 'lb b'), b = el('button', 'skip sh', 'Пропустить'); b.addEventListener('click', () => { skip = true; next?.(); }); ui.root.insertBefore(top, before); ui.root.insertBefore(bot, before); ui.root.insertBefore(b, before);
  for (const s of shots) {
    if (skip) break; let t = 0; const cap = el('div', 'cap sh', esc(s.text ?? '')); const step = (dt: number) => { t += dt; fly(g, s, Math.min(1, t / s.T), p, q); if (t > s.T) next?.(); }; step(0); ui.root.insertBefore(cap, before); ui.tickers.add(step);
    await ui.fade(0); await new Promise<void>((r) => { next = r; }); ui.tickers.delete(step); await ui.fade(1); cap.remove();
  }
  top.remove(); bot.remove(); b.remove(); g.cam.cine = null; g.cam.snap(); ui.hideHud(false); ui.hold--; await ui.fade(0);
}
