// Окна «Вместе»: серверы, друзья, команда, карточка игрока, свой сервер. Данные держит src/net/social.ts.
import { levelOf, RACES } from '../../shared/catalog';
import { partOfDay } from '../../shared/climate';
import { TEAM_MAX, WORLD, type Friend, type RoomInfo, type World } from '../../shared/proto';
import type { Look } from '../../shared/wardrobe';
import { PHRASES, Social, TEAM_COLOR } from '../net/social';
import { HOME } from '../net/net';
import { ONLINE, platform } from '../platform/platform';
import briz from '../assets/net/briz.webp';
import mayak from '../assets/net/mayak.webp';
import shtorm from '../assets/net/shtorm.webp';
import korall from '../assets/net/korall.webp';
import dvor from '../assets/net/own.webp';
import { bar, count, dist, esc, hm, ic, num, rub } from './dom';
import { btn, row, tile, type Sheet } from './panels';
import type { UI } from './ui';

/** Лицо сервера: картинка города, значок, цвет. Пятый сервер снова берёт первую. */
const TONES = !ONLINE ? [] : [{ pic: briz, icon: 'boat', color: '#25c2b7' }, { pic: mayak, icon: 'light', color: '#ffc44d' }, { pic: shtorm, icon: 'bolt', color: '#7d9bff' }, { pic: korall, icon: 'shell', color: '#ff7a5c' }], OWN = { pic: ONLINE ? dvor : '', icon: 'key', color: '#8bd450' };
export const toneOf = (r: { tone: number; host?: string } | null) => (!r || r.host ? OWN : TONES[r.tone % TONES.length] ?? OWN);
const back = (ui: UI, id = 'phone') => (ui.g.started ? () => ui.open(id) : undefined);

/** Портрет в кружке. Лицо рисуется в ближайших кадрах, чтобы окно открывалось сразу. */
export function ava(ui: UI, look: Look, color: string, cls = '', inner = ''): string {
  const u = ui.pics.ready(look, color); return `<span class="ava ${cls}" style="--c:${color}"><i${u ? '' : ` data-fc="${esc(JSON.stringify([look, color]))}"`}>${u ? `<img src="${u}" alt="">` : ''}</i>${inner}</span>`;
}
export function ago(t: number, now: number): string {
  const m = Math.floor((now - t) / 60000); return m < 2 ? 'только что' : m < 60 ? `${count(m, 'минуту', 'минуты', 'минут')} назад` : m < 1440 ? `${count(Math.floor(m / 60), 'час', 'часа', 'часов')} назад` : m < 1440 * 60 ? `${count(Math.floor(m / 1440), 'день', 'дня', 'дней')} назад` : 'давно';
}
/** Номер телефона героя: 123-45-67. */
const phone = (n: string) => n.replace(/^(\d{3})(\d{2})(\d{2})$/, '$1-$2-$3');
const code6 = (c: string) => c.replace(/^(\d{3})(\d{3})$/, '$1 $2');
/** Где человек сейчас: одной строкой. */
function where(ui: UI, f: Friend): string {
  const S = ui.g.net.social; if (!f.on) return `В сети ${ago(f.seen, ui.g.store.now())}`; const p = S.peer(f.id), s = S.spots.get(f.id), same = f.room?.id === S.room?.id; return [same ? 'На твоём сервере' : f.room ? `«${esc(f.room.name)}»` : 'В игре', p || s ? dist(ui.g.distTo((p ?? s)!.x, (p ?? s)!.z)) : f.doing ? esc(f.doing[0].toLowerCase() + f.doing.slice(1)) : ''].filter(Boolean).join(', ');
}
/** Приглашение: друг по ссылке попадает на тот же сервер, в друзья и в команду. */
export async function invite(ui: UI) {
  const S = ui.g.net.social, u = S.link; if (!u) { ui.toast('Сначала войди на сервер', 'info', 'cloud'); return; } const how = await platform.share('Играем вместе в «Прибой». Открой ссылку, и попадёшь ко мне на сервер', u); if (how === 'copy') ui.toast('Ссылка скопирована. Отправь её другу', 'good', 'copy'); else if (!how) await ui.box(`<h2>Ссылка для друга</h2><input type="text" readonly value="${esc(u)}" style="margin-top:12px">`, [{ t: 'Готово', c: 'go' }]);
}

// ── Серверы ─────────────────────────────────────────────────────────────────
const cloudy: Record<string, string> = { clear: 'sun', clouds: 'cloud', rain: 'drop', fog: 'cloud' };
function card(ui: UI, r: RoomInfo): string {
  const S = ui.g.net.social, now = ui.g.store.now(), L = Social.look(r, now), T = toneOf(r), k = r.n / Math.max(1, r.max), full = r.n >= r.max, here = S.on && S.room?.id === r.id, want = !S.on && ui.g.store.set.room === r.id, fr = S.friends.filter((f) => f.st === 'ok' && f.on && f.room?.id === r.id);
  return `<button class="srv${here || want ? ' on' : ''}" data-a="go:${esc(r.id)}" style="--c:${T.color};--p:url(${T.pic})"><span class="s1">${ic(T.icon, 17)}</span>${here ? '<em>Ты здесь</em>' : want ? '<em>Выбран</em>' : full ? '<em class="no">Мест нет</em>' : ''}${fr.length ? `<span class="fs">${fr.slice(0, 3).map((f) => ava(ui, f.look, '#8bd450', 'z1')).join('')}${fr.length > 3 ? `<u>+${fr.length - 3}</u>` : ''}</span>` : ''}
    <span class="s2"><b>${esc(r.name)}</b><small>${ic(L.s === 'clear' && (L.h < 5.5 || L.h > 20.5) ? 'moon' : cloudy[L.s], 13)}${hm(L.h)}, ${L.text}</small>${bar(Math.max(k, r.n ? 0.03 : 0), k > 0.85 ? 'var(--coral)' : 'var(--c)')}<small>${ic('users', 13)}${num(r.n)} из ${num(r.max)}</small></span></button>`;
}
export function serversSheet(ui: UI): Sheet {
  const g = ui.g, N = g.net, S = N.social; let code = '', t = 0, asked = false; const site = () => N.site;
  const enter = () => { const v = code.replace(/\D/g, ''); if (v.length === 6) { S.go({ code: v }); code = ''; } else if (v.length === 7) { S.add({ num: v }); code = ''; } else ui.toast('Код сервера — шесть цифр, номер друга — семь', 'info', 'key'); };
  return {
    id: 'servers', title: 'Серверы', flag: 'H', bal: false, back: back(ui),
    html() {
      const l = S.all, own = S.own, away = [...new Map(S.friends.filter((f) => f.st === 'ok' && f.on && f.room?.id.startsWith('own:') && f.room.id !== S.room?.id).map((f) => [f.room!.id, f])).values()];
      if (!l.length && !S.room) return `<div class="lnone">${ic(N.busy || (site() && !asked) ? 'refresh' : 'cloud', 34)}<b>${N.busy ? 'Подключаемся…' : site() ? (asked ? 'Сервер не отвечает' : 'Ищем серверы') : 'Сервер не указан'}</b><small>${site() ? esc(N.status) || 'Проверь связь. Пока можно играть одному.' : 'В этой сборке нет адреса сервера. Его можно вписать вручную.'}</small></div>`;
      return `<div class="srvs">${l.map((r) => card(ui, r)).join('')}</div>
        ${S.room?.host ? `<button class="srv wide on" data-a="mine" style="--c:${OWN.color};--p:url(${OWN.pic})"><span class="s1">${ic('key', 17)}</span><em>Ты здесь</em><span class="s2"><b>${esc(S.room.name)}</b><small>Личный сервер, хозяин ${esc(S.room.host)}</small></span></button>` : ''}
        ${S.on ? `<div class="sec">Только для своих</div>${row(tile('key', OWN.color), own ? `«${esc(own.name)}»` : 'Свой сервер', own ? `Код ${code6(own.code)}, ${count(own.n, 'игрок', 'игрока', 'игроков')} из ${own.max}` : 'Пускаешь по коду, погоду и время выбираешь по вкусу', btn('mine', own ? 'Открыть' : 'Создать', 's aq'))}
        ${away.map((f) => row(ava(ui, f.look, '#8bd450', 'z3'), `«${esc(f.room!.name)}»`, `Там играет ${esc(f.name)}`, btn('to:' + f.id, 'Войти', 's go'))).join('')}
        <div class="inl"><input type="text" data-i="code" value="${esc(code)}" inputmode="numeric" maxlength="9" placeholder="Код сервера друга" autocomplete="off" enterkeyhint="go">${btn('code', 'Войти', 'go')}</div>` : ''}
        <p class="note">Персонаж, деньги и машины одни на всех серверах: переходи свободно.</p>`;
    },
    foot: () => (S.on ? btn('open:friends', `${ic('users', 18)}Друзья`, 'wide') : btn('on', N.busy ? 'Подключаемся…' : 'Войти в город', 'go wide', N.busy || !site())) + btn('acc', `${ic('user', 18)}Аккаунт`, 'wide'),
    input: { code: (v) => { code = v; } },
    acts: {
      go: (id) => { if (S.on) { if (id === S.room?.id) ui.toast('Ты уже здесь', 'info', 'users'); else S.go({ id }); return; } g.store.set.room = id; g.store.saveSettings(); if (!g.started && !g.save.made) { ui.toast('Сервер выбран', 'good', 'users'); ui.repaint(); return; } link(ui); },
      on: () => link(ui), to: (id) => S.go({ to: +id }), mine: () => ui.open('own'), code: enter, acc: () => (g.started ? ui.open('online') : ui.reopen('online')),
    },
    opened: (e) => { if (S.on) { S.list(); S.host({ do: 'get' }); } else void S.peek(site()).then(() => { asked = true; ui.refresh(); }); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.target as HTMLElement).dataset.i === 'code') { (ev.target as HTMLElement).blur(); enter(); } }); },
    frame: (dt) => { if ((t += dt) > 5) { t = 0; if (S.on) S.send({ t: 'rooms' }); else void S.peek(site()).then(() => ui.refresh()); } },
  };
}
/** Вход на выбранный сервер из одиночной игры. */
function link(ui: UI) { const g = ui.g, u = g.store.set.server || HOME; if (!u) { ui.open('online'); return; } const p = g.net.connect(u); ui.refresh(); void p.then((ok) => { if (!ok && g.net.status) ui.toast(g.net.status, 'bad', 'cloud'); if (ok) { if (g.started) ui.close(); g.net.social.list(); } ui.refresh(); }); }

// ── Свой сервер ─────────────────────────────────────────────────────────────
const HOURS: [number, string][] = [[-1, 'Как у всех'], [8, 'Утро'], [13, 'День'], [19.4, 'Закат'], [23.5, 'Ночь']], SKIES: [World['sky'], string][] = [['', 'Как у всех'], ['clear', 'Ясно'], ['clouds', 'Облачно'], ['rain', 'Дождь'], ['fog', 'Туман']], FLOW: [World['cars'], string][] = [[0, 'Пусто'], [1, 'Как обычно'], [2, 'Час пик']];
export function ownSheet(ui: UI): Sheet {
  const S = ui.g.net.social; let name = '';
  const chips = <T,>(a: string, L: [T, string][], v: T) => `<div class="seg">${L.map(([k, n]) => `<button class="chip${k === v ? ' on' : ''}" data-a="${a}:${k}">${n}</button>`).join('')}</div>`, put = (w: Partial<World>) => S.host({ do: 'set', world: { ...(S.own?.world ?? WORLD), ...w } });
  return {
    id: 'own', title: 'Свой сервер', flag: 'O', bal: false, back: back(ui, 'servers'),
    html() {
      const o = S.own, here = S.room?.id === `own:${S.pid}`; if (!S.on) return '<p class="txt">Свой сервер открывается в онлайне.</p>';
      if (!o) return `<div class="ownpic" style="--p:url(${OWN.pic})"><b>Город только для своих</b></div><p class="txt">Пускаешь по коду, выбираешь погоду, время суток и поток машин. Друзья заходят без кода. Мест двенадцать, с VIP двадцать четыре.</p><div class="sec">Название</div><input type="text" data-i="name" value="${esc(name)}" maxlength="18" placeholder="Например, Наша гавань" autocomplete="off" enterkeyhint="done">`;
      return `<div class="ownpic" style="--p:url(${OWN.pic})"><small>Код для входа</small><b class="cd">${code6(o.code)}</b><span>${btn('copy', `${ic('copy', 16)}Скопировать`, 's')}${btn('new', `${ic('refresh', 16)}Новый код`, 's')}</span></div>
        <div class="sec">Название</div><div class="inl"><input type="text" data-i="name" value="${esc(name || o.name)}" maxlength="18" autocomplete="off" enterkeyhint="done">${btn('save', 'Сохранить')}</div>
        <div class="sec">Время суток</div>${chips('hour', HOURS, HOURS.reduce((a, [h]) => (Math.abs(h - o.world.hour) < Math.abs(a - o.world.hour) ? h : a), -1))}<div class="sec">Погода</div>${chips('sky', SKIES, o.world.sky)}<div class="sec">Машины на улицах</div>${chips('cars', FLOW, o.world.cars)}
        <div class="sec">Сейчас здесь<small>${o.n} из ${o.max}</small></div>${o.l.map((p) => `<div class="prs">${tile('user', p.id === S.pid ? 'var(--sun)' : 'var(--sky)')}<div><b>${esc(p.name)}</b><small>${p.lvl} уровень${p.id === S.pid ? ', хозяин' : ''}</small></div>${p.id === S.pid ? '' : btn('kick:' + p.id, 'Убрать', 's')}</div>`).join('') || '<p class="note">Пока никого. Пустой сервер засыпает через десять минут, код при этом не меняется.</p>'}${here ? '' : ''}`;
    },
    foot: () => { const o = S.own, here = S.room?.id === `own:${S.pid}`; return !o ? btn('make', 'Создать сервер', 'go wide', !S.on) : `${here ? btn('invite', `${ic('send', 17)}Позвать друзей`, 'go wide') : btn('in', 'Войти', 'go wide')}`; },
    input: { name: (v) => { name = v; } },
    acts: {
      make: () => S.host({ do: 'make', name: name.trim() || undefined }), save: () => { if (name.trim()) S.host({ do: 'set', name: name.trim() }); name = ''; (document.activeElement as HTMLElement | null)?.blur(); ui.toast('Название сохранено', 'good', 'check'); }, in: () => S.go({ own: 1 }), invite: () => void invite(ui),
      copy: () => void platform.copy(S.own?.code ?? '').then((y) => ui.toast(y ? 'Код скопирован' : `Код: ${S.own?.code}`, 'good', 'copy')), new: () => void ui.ask('Сменить код?', 'По старому коду больше никто не войдёт. Друзья и дальше заходят без кода.', 'Сменить').then((y) => { if (y) S.host({ do: 'code' }); }),
      hour: (v) => put({ hour: +v }), sky: (v) => put({ sky: v as World['sky'] }), cars: (v) => put({ cars: +v as World['cars'] }), kick: (id) => S.host({ do: 'kick', id: +id }),
    },
    opened: () => { if (S.on) S.host({ do: 'get' }); },
  };
}

// ── Друзья ──────────────────────────────────────────────────────────────────
export function friendsSheet(ui: UI): Sheet {
  const g = ui.g, S = g.net.social; let q = '';
  const add = () => { const v = q.trim(), d = v.replace(/\D/g, ''); if (!v) { ui.toast('Впиши номер или имя друга', 'info', 'user'); return; } S.add(d.length === 7 && !/[а-яёa-z]/i.test(v) ? { num: d } : { name: v }); q = ''; };
  const line = (f: Friend, right: string) => `<div class="prs${f.on ? '' : ' off'}" data-a="who:${f.id}" role="button" tabindex="0">${ava(ui, f.look, f.on ? '#8bd450' : '#5d7f88', 'z3', f.on ? '<s></s>' : '')}<div><b>${esc(f.name)}</b><small>${f.st === 'ok' ? where(ui, f) : `${f.lvl} уровень`}</small></div>${right}</div>`;
  return {
    id: 'friends', title: 'Друзья', flag: 'L', bal: false, back: back(ui),
    html() {
      if (!S.on) return `<div class="lnone">${ic('users', 34)}<b>Друзья ждут в онлайне</b><small>Войди на сервер: там можно играть командой, ездить в одной машине и вместе зарабатывать.</small></div>${btn('open:servers', 'Выбрать сервер', 'go wide')}`;
      const L = S.friends, ok = L.filter((f) => f.st === 'ok'), on = ok.filter((f) => f.on), off = ok.filter((f) => !f.on).sort((a, b) => b.seen - a.seen), out = L.filter((f) => f.st === 'out'), s = g.save;
      return `<div class="mycard">${ava(ui, s.look, '#ffc44d', 'z4')}<div><small>Твой номер</small><b>${phone(S.num)}</b><small>Продиктуй его другу</small></div>${btn('copy', ic('copy', 18), 's')}</div>
        <div class="inl"><input type="text" data-i="q" value="${esc(q)}" maxlength="18" placeholder="Номер или имя друга" autocomplete="off" enterkeyhint="send">${btn('add', `${ic('plus', 17)}Добавить`, 'aq')}</div>
        ${S.asks.length ? `<div class="sec">Просятся в друзья</div>${S.asks.map((f) => line(f, `${btn('yes:' + f.id, 'Дружить', 's go')}<button class="ib" data-a="no:${f.id}" aria-label="Отказать">${ic('x', 18)}</button>`)).join('')}` : ''}
        ${on.length ? `<div class="sec">В игре<small>${on.length}</small></div>${on.map((f) => line(f, S.mate(f.id) ? '<span class="onn">В команде</span>' : `<button class="btn s aq" data-a="call:${f.id}">${ic('plus', 15)}В команду</button>`)).join('')}` : ''}
        ${off.length ? `<div class="sec">Не в игре<small>${off.length}</small></div>${off.map((f) => line(f, '')).join('')}` : ''}${out.length ? `<div class="sec">Ждём ответа</div>${out.map((f) => line(f, btn('del:' + f.id, 'Отозвать', 's'))).join('')}` : ''}
        ${ok.length ? '' : '<p class="txt">Отправь другу ссылку: по ней он сразу окажется на твоём сервере, в друзьях и в команде. Когда друг дорастёт до четвёртого уровня, вы оба получите подарок.</p>'}`;
    },
    foot: () => (S.on ? btn('invite', `${ic('send', 18)}Позвать по ссылке`, 'go wide') : ''),
    input: { q: (v) => { q = v; } },
    acts: {
      add, invite: () => void invite(ui), copy: () => void platform.copy(phone(S.num)).then((y) => ui.toast(y ? 'Номер скопирован' : `Твой номер ${phone(S.num)}`, 'good', 'copy')), who: (id) => ui.open('player', id), yes: (id) => S.tie('yes', +id), no: (id) => S.tie('no', +id), del: (id) => S.tie('del', +id), call: (id) => S.call({ id: +id }),
    },
    opened: (e) => { if (S.on) S.list(); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.target as HTMLElement).dataset.i === 'q') { (ev.target as HTMLElement).blur(); add(); ui.refresh(); } }); },
  };
}

// ── Команда ─────────────────────────────────────────────────────────────────
const DOORS: [0 | 1 | 2, string][] = [[0, 'Всех'], [1, 'Своих'], [2, 'Никого']];
export function teamSheet(ui: UI): Sheet {
  const g = ui.g, S = g.net.social; let t = 0;
  return {
    id: 'team', title: 'Команда', flag: 'T', bal: false, back: back(ui),
    html() {
      if (!S.on) return `<div class="lnone">${ic('users', 34)}<b>Команда собирается в онлайне</b><small>Войди на сервер и позови до трёх друзей.</small></div>${btn('open:servers', 'Выбрать сервер', 'go wide')}`;
      const s = g.save, T = S.team.length ? S.team : [{ id: S.pid, name: s.name, look: s.look, lvl: levelOf(s.xp).lvl, on: true, room: S.room?.id ?? '', roomName: '', net: 0, vip: false }], free = TEAM_MAX - T.length, calls = S.calls.filter((q) => q.until > g.time), near = [...g.net.peers.values()].filter((p) => p.buf.length && !S.mate(p.pid)).sort((a, b) => g.distTo(a.x, a.z) - g.distTo(b.x, b.z)).slice(0, 5), fr = S.friends.filter((f) => f.st === 'ok' && f.on && !S.mate(f.id) && !near.some((p) => p.pid === f.id)).slice(0, 6), here = S.mates.some((m) => m.on && m.room === S.room?.id);
      return `<div class="slots">${T.map((m, i) => { const p = S.peer(m.id), q = S.spots.get(m.id), c = TEAM_COLOR[i % 4]; return `<button class="slt${m.on ? '' : ' off'}" data-a="who:${m.id}">${ava(ui, m.look, c, 'z5', m.id === S.lead ? `<em>${ic('crown', 15)}</em>` : '')}<b>${esc(m.name)}</b><small>${m.id === S.pid ? 'Это ты' : !m.on ? 'Нет связи' : m.room !== S.room?.id ? `«${esc(m.roomName)}»` : p || q ? dist(g.distTo((p ?? q)!.x, (p ?? q)!.z)) : 'В городе'}</small></button>`; }).join('')}${Array.from({ length: free }, () => `<button class="slt add" data-a="open:friends"><span class="ava z5"><i>${ic('plus', 26)}</i></span><b>Позвать</b><small>Место свободно</small></button>`).join('')}</div>
        ${calls.length ? `<div class="sec">Тебя зовут</div>${calls.map((q) => `<div class="prs">${ava(ui, q.from.look, '#5cb8ff', 'z3')}<div><b>${esc(q.from.name)}</b><small>${q.room ? `На сервер «${esc(q.room)}»` : 'На этом сервере'}</small></div>${btn('join:' + q.from.id, 'Идём', 's go')}</div>`).join('')}` : ''}${near.length && free ? `<div class="sec">Рядом с тобой</div>${near.map((p) => `<div class="prs">${ava(ui, p.look, '#8bd450', 'z3')}<div><b>${esc(p.name)}</b><small>${p.lvl} уровень, ${dist(g.distTo(p.x, p.z))}</small></div>${btn('net:' + p.id, 'Позвать', 's aq')}</div>`).join('')}` : ''}${fr.length && free ? `<div class="sec">Друзья в игре</div>${fr.map((f) => `<div class="prs">${ava(ui, f.look, '#8bd450', 'z3', '<s></s>')}<div><b>${esc(f.name)}</b><small>${where(ui, f)}</small></div>${btn('call:' + f.id, 'Позвать', 's aq')}</div>`).join('')}` : ''}
        ${S.team.length ? `<div class="sec">Гонка с командой</div><div class="rcs">${RACES.filter((r) => r.kind === 'race').map((r) => { const l = levelOf(s.xp).lvl < r.lvl; return `<button class="card" data-a="race:${r.id}"${here && !l ? '' : ' disabled'}><b>${ic('flag', 16)}${r.name}</b><small>${l ? `С ${r.lvl} уровня` : `Взнос ${rub(r.fee)}`}</small></button>`; }).join('')}</div>` : ''}
        <div class="sec">Кого берёшь в машину</div><div class="seg">${DOORS.map(([v, n]) => `<button class="chip${g.store.set.door === v ? ' on' : ''}" data-a="door:${v}">${n}</button>`).join('')}</div>
        <p class="note">Подойди к машине друга и нажми «Сесть рядом». Кто работает вместе, зарабатывает больше: за каждого помощника рядом заказ дороже на 15%, а сам помощник получает 60% оплаты.</p>`;
    },
    foot: () => (S.team.length ? btn('chat', `${ic('chat', 18)}Чат команды`, 'wide') + btn('leave', 'Выйти', 'wide') : S.on ? btn('invite', `${ic('send', 18)}Позвать по ссылке`, 'go wide') : ''),
    acts: {
      join: (id) => S.answer(+id, true), who: (id) => { if (+id === S.pid) ui.open('friends'); else ui.open('player', id); }, call: (id) => S.call({ id: +id }), net: (id) => S.call({ net: +id }), race: (id) => S.race(RACES.find((r) => r.id === id)!), door: (v) => { S.door(+v as 0 | 1 | 2); ui.repaint(); }, invite: () => void invite(ui),
      chat: () => { ui.close(); ui.openChat(true); }, leave: () => void ui.ask('Выйти из команды?', 'Вернуться можно по новому приглашению.', 'Выйти').then((y) => { if (y) S.crew('leave'); }),
    },
    frame: (dt) => { if ((t += dt) > 1.5) { t = 0; ui.refresh(); } },
  };
}

// ── Карточка игрока ─────────────────────────────────────────────────────────
export function playerSheet(ui: UI, arg: string): Sheet | null {
  const g = ui.g, S = g.net.social, id = +arg; let t = 0; const get = () => { const p = [...g.net.peers.values()].find((q) => q.pid === id), f = S.friends.find((q) => q.id === id), m = S.mate(id), c = m ?? f ?? p; return c ? { p, f, m, name: c.name, look: c.look, lvl: c.lvl, vip: c.vip } : null; }; if (!get()) return null; let last = get()!;
  return {
    id: 'player', title: 'Игрок', flag: 'P', bal: false, back: back(ui, S.mate(id) ? 'team' : 'friends'),
    html() {
      const q = (last = get() ?? last), { p, f, m } = q, same = m ? m.on && m.room === S.room?.id : f?.st === 'ok' ? f.on && f.room?.id === S.room?.id : !!p, on = m ? m.on : f?.st === 'ok' ? f.on : !!p, ok = f?.st === 'ok', color = m ? S.color(id) : ok ? '#8bd450' : '#6cb8ff', mine = p?.ride?.[0] === g.net.me, room = m ? m.roomName : f?.room?.name;
      const R: string[] = []; const add = (i: string, c: string, n: string, s: string, b: string) => R.push(row(tile(i, c), n, s, b));
      if (f?.st === 'in') add('heart', 'var(--coral)', 'Просится в друзья', 'Ответь на заявку', btn('yes', 'Дружить', 's go'));
      if (on && !same && room && (ok || m)) add('arrow', 'var(--aqua)', `Сервер «${esc(room)}»`, 'Перейти туда же', btn('to', 'Перейти', 's go'));
      if (same && (ok || m)) add('run', 'var(--aqua)', 'Приехать к другу', 'Раз в минуту, сразу окажешься рядом', btn('go', 'Перенестись', 's go'));
      if (on && !m) add('users', '#5cb8ff', 'Позвать в команду', 'Видите друг друга на карте и делите оплату', btn('call', 'Позвать', 's aq'));
      if (mine) add('door', 'var(--sun)', 'Едет с тобой', 'Можно попросить выйти', btn('drop', 'Высадить', 's'));
      if (!f) add('heart', 'var(--green)', 'Добавить в друзья', 'Будете видеть, кто в игре', btn('add', 'Добавить', 's aq')); else if (f.st === 'out') add('clock', 'var(--dim)', 'Заявка отправлена', 'Ждём ответа', btn('del', 'Отозвать', 's'));
      if (m && S.isLead()) R.push(`<div class="two">${btn('lead', `${ic('crown', 17)}Сделать главным`, 's')}${btn('out', 'Убрать из команды', 's')}</div>`);
      return `<div class="hero" style="--c:${color}">${ava(ui, q.look, color, 'z6')}<div><b>${esc(q.name)}</b><small>${q.lvl} уровень${q.vip ? ' · VIP' : ''}</small><small>${m ? 'В твоей команде' : ok ? where(ui, f!) : p ? dist(g.distTo(p.x, p.z)) + ' от тебя' : ''}</small></div></div>${R.join('')}
        <div class="sec">Если что-то не так</div><div class="two">${btn('mute', `${ic('mute', 17)}Не слышать`, 's')}${p ? btn('rep', `${ic('shield', 17)}Жалоба`, 's') : ''}${ok ? btn('del', 'Убрать из друзей', 's') : ''}</div>`;
    },
    acts: {
      yes: () => S.tie('yes', id), add: () => S.add(last.p ? { net: last.p.id } : { id }), del: () => S.tie('del', id), to: () => S.go({ to: id }), go: () => { S.send({ t: 'go', id }); }, call: () => S.call(last.p && !last.f ? { net: last.p.id } : { id }), drop: () => { if (last.p) S.send({ t: 'drop', id: last.p.id }); }, lead: () => S.crew('lead', id), out: () => S.crew('out', id),
      mute: () => void ui.ask(`Не слышать: ${last.name}?`, 'Сообщения, заявки и приглашения от этого игрока больше не придут.', 'Не слышать').then((y) => { if (y) S.tie('block', id); }), rep: () => { if (last.p) { g.net.report(last.p.id); ui.toast('Жалоба отправлена администрации', 'good', 'shield'); } },
    },
    frame: (dt) => { if ((t += dt) > 1.5) { t = 0; ui.refresh(); } },
  };
}

// ── Плашки на телефоне и титре ──────────────────────────────────────────────
/** Два виджета на экране телефона: где играем и кто из друзей в игре. */
export function widgets(ui: UI): string {
  if (!ONLINE) return ''; const S = ui.g.net.social, r = S.room, T = toneOf(r), on = S.friends.filter((f) => f.st === 'ok' && f.on), ask = S.asks.length;
  return `<div class="wdg"><button class="w1" data-a="open:servers" style="--c:${T.color};--p:url(${r ? T.pic : TONES[0].pic})"><small>${r?.host ? 'Личный сервер' : 'Сервер'}</small><b>${r ? esc(r.name) : 'Играешь один'}</b><span>${r ? `${ic('users', 14)}${count(ui.g.net.count, 'игрок', 'игрока', 'игроков')}` : 'Выбрать сервер'}</span></button>
    <button class="w2" data-a="open:friends"><small>Друзья</small>${on.length ? `<span class="fs">${on.slice(0, 4).map((f) => ava(ui, f.look, '#8bd450', 'z2')).join('')}${on.length > 4 ? `<u>+${on.length - 4}</u>` : ''}</span><span>${on.length} в игре</span>` : `<b>${S.on ? 'Позови друзей' : 'Играйте вместе'}</b><span>${S.on ? 'Ссылка или номер' : 'Команда до четырёх'}</span>`}${ask ? `<em class="dot">${ask}</em>` : ''}</button></div>`;
}
/** Плашка на титре: какой сервер выбран и сколько там людей. */
export function plate(ui: UI): string {
  const g = ui.g, S = g.net.social, id = g.store.set.room, r = S.room ?? S.all.find((q) => q.id === id) ?? S.all.slice().sort((a, b) => b.n / b.max - a.n / a.max).find((q) => q.n < q.max) ?? null; if (!r) return ''; const T = toneOf(r), L = Social.look(r, g.store.now());
  return `<button class="tsrv" data-k="srv" style="--c:${T.color};--p:url(${T.pic})"><span class="s1">${ic(T.icon, 20)}</span><span><small>${S.join ? 'Друг зовёт к себе' : r.host ? 'Личный сервер' : 'Сервер'}</small><b>${esc(r.name)}</b><small>${S.on ? g.net.count : r.n} в игре, ${partOfDay(L.h)}, ${L.text}</small></span><em>Сменить</em></button>`;
}
export { PHRASES };
