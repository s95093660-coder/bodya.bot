// Сеть: вход на сервер, живые игроки вокруг, чат. Без сервера игра работает сама по себе.
import { clamp, lerp, wrapPi } from '../core/math';
import { apply, type Action, type Save } from '../../shared/economy';
import { FLAG, MSG_ROAD, NET_CARS, NET_MODES, packPose, PROTO, readSnap, stateHash, type CarSkin, type PeerInfo, type Pose, type ServerMsg } from '../../shared/proto';
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import type { Livery } from '../entities/carspec';
import { Human, type Mode } from '../entities/rig';
import type { Game } from '../game/game';
import { seatAt } from '../game/seats';
import type { Blob } from '../game/traffic';
import { Vehicle } from '../game/vehicle';
import type { Buy } from '../platform/platform';
import { Social } from './social';

export interface Peer {
  id: number; /** постоянный номер профиля */ pid: number; name: string; lvl: number; vip: boolean; look: Look; skin: CarSkin | null; /** едет пассажиром: номер водителя и место */ ride: [number, number] | null;
  x: number; y: number; z: number; yaw: number; car: Vehicle | null; h: Human | null; say: string; sayT: number;
  buf: { t: number; p: Pose }[]; seen: number; mode: string; moving: number;
}
export interface ChatLine { name: string; text: string; color: string; sys?: boolean; /** видит только команда */ team?: boolean }
const DELAY = 170;
/** Домашний сервер: вшит при сборке или тот самый, что раздал эту страницу (он помечает её сам). */
export const HOME = __SERVER_URL__ || (__TARGET__ === 'web' && document.querySelector<HTMLMetaElement>('meta[name=priboy-server]')?.content ? location.origin : '');

export class Net {
  online = false; busy = false; status = ''; count = 0; ping = 0; /** Что умеет этот сервер: принимать оплату, засчитывать рекламу. */ can: { shop: boolean; ads: boolean; play?: string } = { shop: false, ads: false };
  /** Код переноса профиля с другого телефона, действует один вход. */ code = ''; private mail = ''; private links: ((c: string) => void)[] = [];
  peers = new Map<number, Peer>(); log: ChatLine[] = [];
  /** Друзья, команда, серверы. */ social: Social; /** Насколько мы показываем других игроков с опозданием, мс: за это время кадры успевают дойти. */ delay = DELAY;
  private g: Game; private ws: WebSocket | null = null; /** наш сетевой номер */ me = 0; private n = 0; private pending: { n: number; a: Action }[] = []; private url = '';
  private poseT = 0; private skinT = 0; private skinS = ''; private pingT = 0; private off0 = 0; private tries = 0; private wantOff = false; private tops: ((l: { name: string; xp: number; vip?: boolean }[]) => void)[] = []; private pays = new Map<string, (r: Buy) => void>(); private away = false;
  constructor(g: Game) { this.g = g; this.social = new Social(g, this); }

  // ── Соединение ────────────────────────────────────────────────────────────
  /** Адрес можно писать коротко: play.example.ru. */
  static norm(u: string): string { u = u.trim(); if (!u) return ''; if (/^https?:/i.test(u)) u = u.replace(/^http/i, 'ws'); if (!/^wss?:/i.test(u)) u = (/^(localhost|127\.|192\.168\.|10\.)/.test(u) ? 'ws://' : 'wss://') + u; return u.replace(/\/+$/, '').replace(/\/ws$/, '') + '/ws'; }
  connect(raw: string): Promise<boolean> {
    const url = Net.norm(raw), g = this.g; if (!url) { this.status = 'Впиши адрес сервера. Как запустить свой, написано в инструкции к игре.'; return Promise.resolve(false); } if (this.busy) return Promise.resolve(false);
    if (location.protocol === 'https:' && url.startsWith('ws:')) { this.status = 'С защищённой страницы можно зайти только на адрес вида wss://'; return Promise.resolve(false); }
    this.url = url; this.busy = true; this.wantOff = false; this.status = 'Подключаемся…';
    return new Promise((res) => {
      let done = false; const end = (ok: boolean, why = '') => { if (done) return; done = true; clearTimeout(T); this.busy = false; if (why) this.status = why; res(ok); }; const T = setTimeout(() => { end(false, 'Сервер не отвечает'); ws?.close(); }, 9000);
      let ws: WebSocket | null = null; try { ws = new WebSocket(url); } catch { end(false, 'Неверный адрес сервера'); return; } this.ws = ws; ws.binaryType = 'arraybuffer';
      ws.onopen = () => this.raw({ t: 'hello', v: PROTO, token: this.key(), ...(this.code ? { code: this.code } : {}), ...(g.store.set.room ? { room: g.store.set.room } : {}), ...(this.social.join ? { join: this.social.join } : {}), name: g.save.name, look: g.save.look, story: g.save.story });
      ws.onmessage = (e) => { if (typeof e.data !== 'string') { const b = e.data as ArrayBuffer; if (b.byteLength && new Uint8Array(b)[0] === MSG_ROAD) g.ride.road(b); else this.snap(b); return; } let m: ServerMsg; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'welcome') { this.welcome(m); end(true); } else if (m.t === 'kick') { this.wantOff = true; this.code = ''; this.status = m.why; if (m.lost) this.key(''); g.ui.toast(m.why, 'bad', 'shield'); } else this.on(m); };
      ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; const was = this.online; this.online = false; end(false, this.status === 'Подключаемся…' ? 'Не удалось подключиться' : ''); if (was || this.away) this.dropped(); };
    });
  }
  /** Есть ли у игрока профиль на этом сервере. */
  /** Адрес сайта сервера: там лежат правила и политика. */
  get site(): string { const u = this.url || Net.norm(this.g.store.set.server || HOME); return u.replace(/^ws/, 'http').replace(/\/ws$/, ''); }
  knows(raw: string): boolean { return !!this.g.store.set.keys?.[Net.norm(raw)]; }
  /** Ключ профиля хранится отдельно для каждого сервера. */
  private key(v?: string): string { const S = this.g.store.set, all = (S.keys ??= {}); if (v !== undefined) { if (v) all[this.url] = v; else delete all[this.url]; this.g.store.saveSettings(); } return all[this.url] ?? ''; }
  private welcome(m: Extract<ServerMsg, { t: 'welcome' }>) {
    const g = this.g, back = this.away; this.can = m.can; this.code = ''; this.away = false; this.tries = 0; this.online = true; this.me = m.id; this.count = m.count; this.off0 = m.now - Date.now(); g.store.skew = this.off0; this.key(m.token); this.skinS = ''; this.status = ''; for (const p of [...this.peers.values()]) this.drop(p); if (back && g.ride.on) g.ride.set(0, 0, 'Связь прерывалась');
    this.social.welcome(m, back); if (!back) { g.jobs.stop(); g.races.abort(); g.forceOut(); g.store.save(true); this.pending = []; this.n = m.n; if (g.own) g.dropVehicle(g.own); } else this.pending = this.pending.filter((p) => p.n > m.n);
    g.store.remote = (a) => this.act(a); g.store.adopt(m.save); this.replay(); if (back) for (const p of this.pending) this.raw({ t: 'act', n: p.n, a: p.a, h: 0 });
    if (!back) { g.setLook(g.save.look); g.climate(!g.started); g.ui.toast(m.fresh ? 'Профиль на сервере создан' : `Сервер «${m.room.name}»`, 'good', 'users'); this.line({ name: '', text: `«${m.room.name}»: в городе ${m.count}. Не ругайся и не рекламируй: за это молчат сутки.`, color: '', sys: true }); } else g.ui.toast('Связь восстановлена', 'good', 'users'); if (m.can.play) void g.ui.settle();
  }
  /** Связь пропала: пробуем вернуться семь раз, прогресс при этом не теряется. */
  private dropped() {
    for (const id of this.claims) { this.pays.get(id)?.({ ok: false, err: 'Связь прервалась. Жемчуг придёт сам' }); this.pays.delete(id); } this.claims.clear();
    if (this.wantOff) { void this.leave(); return; } this.away = true; if (this.tries === 0) this.g.ui.toast('Связь потеряна, возвращаемся…', 'info', 'cloud'); if (++this.tries > 7) { this.away = false; this.tries = 0; this.status = 'Связь с сервером потеряна'; this.g.ui.toast('Сервер недоступен. Ты в одиночной игре', 'bad', 'cloud'); void this.leave(); return; }
    const again = () => { if (this.wantOff || this.online || !this.away) return; if (document.hidden) document.addEventListener('visibilitychange', again, { once: true }); else void this.connect(this.url); }; setTimeout(again, Math.min(9000, 900 * this.tries));
  }
  disconnect() { this.wantOff = true; this.away = false; const w = this.ws; this.ws = null; w?.close(); this.online = false; void this.leave(); }
  /** Возвращает одиночную игру такой, какой она была до входа. */
  private async leave() { const g = this.g; if (!g.store.remote) return; for (const p of [...this.peers.values()]) this.drop(p); g.jobs.stop(); g.races.abort(); g.forceOut(); g.store.remote = null; g.store.skew = 0; this.social.left(); g.climate(false); if (g.own) g.dropVehicle(g.own); await g.store.load(); g.setLook(g.save.look); g.store.emit(); }
  private raw(m: unknown) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  send(m: { t: string }) { if (this.online) this.raw(m); }
  bin(b: ArrayBuffer) { if (this.online && this.ws?.readyState === 1 && this.ws.bufferedAmount < 6000) this.ws.send(b); }
  /** Часы сервера, мс, 32 бита — как в сетевых кадрах. */
  clock() { return (Date.now() + this.off0) >>> 0; }

  // ── Экономика: клиент считает сразу, сервер проверяет ─────────────────────
  private act(a: Action) { const n = ++this.n; this.pending.push({ n, a }); this.raw({ t: 'act', n, a, h: stateHash(this.g.save) }); }
  private replay() { const s = this.g.save, now = this.g.store.now(); for (const p of this.pending) apply(s, p.a, now); this.g.store.emit(); }
  private on(m: ServerMsg) {
    const g = this.g; if (this.social.take(m)) return;
    if (m.t === 'ok') this.pending = this.pending.filter((p) => p.n > m.n); else if (m.t === 'save') { this.pending = this.pending.filter((p) => p.n > m.n); g.store.adopt(m.s as Save); this.replay(); g.refreshOwn(); if (m.err) g.ui.toast(m.err, 'bad', 'alert'); }
    else if (m.t === 'peer') this.peer(m); else if (m.t === 'gone') { const p = this.peers.get(m.id); if (p) this.drop(p); } else if (m.t === 'count') this.count = m.n;
    else if (m.t === 'chat') { const p = this.peers.get(m.id); if (p) { p.say = m.m; p.sayT = g.time + 5; } this.line({ name: m.name, text: m.m, color: m.team ? this.social.color(m.pid) : m.c, team: m.team }); if (m.team && m.pid !== this.social.pid) g.audio.sfx('talk'); }
    else if (m.t === 'sys') { if (m.big) g.ui.banner(m.m, 'Объявление города', 'horn'); this.line({ name: '', text: m.m, color: '', sys: true }); }
    else if (m.t === 'top') { for (const f of this.tops.splice(0)) f(m.l); } else if (m.t === 'promo') { if (m.ok) { g.audio.sfx('cash'); g.ui.toast(m.text || 'Промокод принят', 'good', 'gift'); g.ui.open('phone'); } else g.ui.toast(m.err ?? 'Код не подошёл', 'bad', 'alert'); }
    else if (m.t === 'link') { for (const f of this.links.splice(0)) f(m.code); }
    else if (m.t === 'pay') { const f = this.pays.get(m.id); if (m.mail) { void g.ui.askMail(this.mail).then((v) => { if (v) { this.mail = v; this.raw({ t: 'pay', id: m.id, sku: this.skus.get(m.id), mail: v }); } else { this.pays.delete(m.id); f?.({ ok: false, err: 'Покупка отменена' }); } }); } else if (m.err || !m.url) { this.pays.delete(m.id); f?.({ ok: false, err: m.err ?? 'Касса недоступна' }); } else void g.ui.pay(m.url); } else if (m.t === 'paid') { const f = this.pays.get(m.id); this.pays.delete(m.id); if (f) f({ ok: true, credited: true }); g.audio.sfx('cash'); g.ui.toast('Оплата прошла, спасибо!', 'good', 'pearl'); g.ui.closePay(); }
    else if (m.t === 'pong') { this.ping = Math.round(performance.now() - m.c); this.off0 = m.now + this.ping / 2 - Date.now(); g.store.skew = this.off0; }
  }
  private skus = new Map<string, string>();
  pay(sku: string): Promise<Buy> { if (!this.can.shop) return Promise.resolve({ ok: false, err: 'Касса на этом сервере не подключена' }); const id = Math.random().toString(36).slice(2, 10); this.skus.set(id, sku); return new Promise((res) => { this.pays.set(id, res); this.raw({ t: 'pay', id, sku, mail: this.mail }); setTimeout(() => { if (this.pays.delete(id)) res({ ok: false, err: 'Оплата не подтверждена. Если деньги списались, товар придёт сам' }); }, 15 * 60000); }); }
  /** Покупка из магазина приложений: сервер проверит её номер и выдаст товар. */
  private claims = new Set<string>();
  claim(sku: string, token: string): Promise<Buy> { if (!this.can.play) return Promise.resolve({ ok: false, err: 'Этот сервер пока не принимает покупки из Google Play' }); const id = Math.random().toString(36).slice(2, 10); return new Promise((res) => { this.pays.set(id, res); this.claims.add(id); this.raw({ t: 'gplay', id, sku, token }); setTimeout(() => { if (this.pays.delete(id)) res({ ok: false, err: 'Покупка проверяется. Жемчуг придёт сам' }); }, 40000); }); }
  cancelPay() { for (const [k, f] of this.pays) { this.pays.delete(k); f({ ok: false, err: 'Если оплата прошла, товар придёт в течение минуты' }); } }
  job(id: string | null) { if (this.online) this.raw({ t: 'job', id }); }
  chat(m: string, team = false) { this.raw({ t: 'chat', m, ...(team ? { team } : {}) }); } promo(code: string) { this.raw({ t: 'promo', code }); } report(id: number) { this.raw({ t: 'report', id }); }
  /** Код, которым профиль открывают на другом телефоне. */
  link(): Promise<string> { return new Promise((r) => { this.links.push(r); this.raw({ t: 'link' }); setTimeout(() => { const i = this.links.indexOf(r); if (i >= 0) { this.links.splice(i, 1); r(''); } }, 6000); }); }
  erase() { this.raw({ t: 'erase', name: this.g.save.name }); }
  emote(_m: string) { this.poseT = 0; }
  top(): Promise<{ name: string; xp: number; vip?: boolean }[]> { return new Promise((r) => { this.tops.push(r); this.raw({ t: 'top' }); }); }
  private line(l: ChatLine) { this.log.push(l); if (this.log.length > 80) this.log.shift(); this.g.ui.chatLine(l); }

  // ── Другие игроки ─────────────────────────────────────────────────────────
  private peer(m: PeerInfo) {
    const o = this.peers.get(m.id); if (o) { o.pid = m.pid; o.ride = m.ride ?? null; o.name = m.name; o.lvl = m.lvl; o.vip = m.vip; if (JSON.stringify(o.look) !== JSON.stringify(m.look)) { o.look = m.look; o.h?.setLook(m.look); } if (JSON.stringify(o.skin) !== JSON.stringify(m.car)) { o.skin = m.car; this.unseat(o); } return; }
    this.peers.set(m.id, { id: m.id, pid: m.pid, ride: m.ride ?? null, name: m.name, lvl: m.lvl, vip: m.vip, look: { ...DEFAULT_LOOK, ...m.look }, skin: m.car, x: 0, y: -50, z: 0, yaw: 0, car: null, h: null, say: '', sayT: 0, buf: [], seen: 0, mode: 'free', moving: 0 });
  }
  private unseat(p: Peer) { if (p.h && p.car && p.h.root.parent === p.car.group) { p.h.root.removeFromParent(); this.g.gfx.scene.add(p.h.root); } if (p.car) { this.g.dropVehicle(p.car); p.car = null; } }
  private drop(p: Peer) { this.unseat(p); if (p.h) { p.h.root.removeFromParent(); p.h.dispose(); p.h = null; } this.peers.delete(p.id); }
  private snap(b: ArrayBuffer) { const s = readSnap(b); if (!s) return; for (const q of s.list) { if (q.id === this.me) continue; const p = this.peers.get(q.id); if (!p) continue; const L = p.buf, t = s.t; if (L.length && ((t - L[L.length - 1].t) | 0) <= 0) continue; L.push({ t, p: q.p }); if (L.length > 8) L.shift(); p.seen = this.g.time; } }

  update(dt: number) {
    const g = this.g; if (!this.online) return; const P = g.player, now = performance.now();
    if ((this.poseT -= dt) <= 0) { this.poseT = 0.1; if (this.ws && this.ws.bufferedAmount < 4000) this.ws.send(packPose(this.pose())); }
    if ((this.skinT -= dt) <= 0) { this.skinT = 0.6; const v = P.car, st = v?.vis.style, c: CarSkin | null = v && st ? { id: v.spec.id, paint: st.paint, plate: st.plate, rim: st.look?.rim ?? v.spec.rim, spoiler: st.look?.spoiler ?? 0, neon: st.neon ?? '', livery: st.look?.livery ?? 'none', board: st.board, fin: st.finish ?? 0, wrap: st.wrap ?? 0, wrapC: st.wrapCol ?? '', tint: Math.round((st.look?.tint ?? 0) * 2) } : null, s = JSON.stringify([c, P.h.look]); if (s !== this.skinS) { this.skinS = s; this.raw({ t: 'skin', c, look: P.h.look }); } }
    if ((this.pingT -= dt) <= 0) { this.pingT = 4; this.raw({ t: 'ping', c: now }); }
    this.social.update(dt); const T = (this.clock() - DELAY) >>> 0, near = [...this.peers.values()].sort((a, b) => Math.hypot(a.x - g.px, a.z - g.pz) - Math.hypot(b.x - g.px, b.z - g.pz)); near.forEach((p, i) => this.move(p, T, dt, i < (g.gfx.quality === 'low' ? 10 : 26)));
  }
  private pose(): Pose { const g = this.g, P = g.player, v = P.car, b = v?.body; return { x: g.px, y: g.py, z: g.pz, yaw: b ? b.yaw : P.yaw, vx: b ? b.vx : P.vx, vz: b ? b.vz : P.vz, car: v ? NET_CARS.indexOf(v.spec.id) + 1 : 0, mode: g.ride.on ? 2 : Math.max(0, NET_MODES.indexOf(P.swim ? 'swim' : P.down > 0 ? 'down' : P.h.mode)), steer: b ? clamp(b.steer * 1.7, -1, 1) : 0, flags: (v?.lights ? FLAG.lights : 0) | (v?.siren ? FLAG.siren : 0) | (b?.braking ? FLAG.brake : 0) | (v?.horn ? FLAG.horn : 0) }; }
  private move(p: Peer, T: number, dt: number, draw: boolean) {
    const g = this.g, L = p.buf; if (!L.length) return; if (p.ride) { this.rider(p, dt, draw); return; } while (L.length > 2 && ((L[1].t - T) | 0) <= 0) L.shift(); const a = L[0], b = L[1], A = a.p, e0 = (T - a.t) | 0; let x = A.x, y = A.y, z = A.z, yaw = A.yaw, q = A;
    if (b && e0 >= 0) { const k = clamp(e0 / Math.max(1, (b.t - a.t) | 0), 0, 1), B0 = b.p; x = lerp(A.x, B0.x, k); y = lerp(A.y, B0.y, k); z = lerp(A.z, B0.z, k); yaw = A.yaw + wrapPi(B0.yaw - A.yaw) * k; q = k > 0.5 ? B0 : A; if (Math.hypot(B0.x - A.x, B0.z - A.z) > 40) { x = B0.x; z = B0.z; y = B0.y; } } else if (!b && e0 > 0) { const e = Math.min(0.35, e0 / 1000); x += A.vx * e; z += A.vz * e; }
    const sp = Math.hypot(q.vx, q.vz); p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.moving = sp; p.mode = NET_MODES[q.mode] ?? 'free'; const id = NET_CARS[q.car - 1];
    if (id && draw) {
      if (p.car && p.car.spec.id !== id) this.unseat(p);
      if (!p.car) { const s = p.skin?.id === id ? p.skin : null, v = g.addVehicle(id, { paint: s?.paint, plate: s?.plate, neon: s?.neon || undefined, board: s?.board, finish: s?.fin, wrap: s?.wrap, wrapCol: s?.wrapC || undefined, look: { rim: s?.rim, spoiler: s?.spoiler, tint: (s?.tint ?? 0) / 2 } }, 'remote', x, z, yaw, (s?.livery ?? 'none') as Livery); v.driver = -9; v.locked = true; p.car = v; }
      const v = p.car, f = Math.sin(yaw) * q.vx + Math.cos(yaw) * q.vz; v.body.follow(dt, x, z, yaw, f, q.steer * 0.55, g.city.ground); v.lights = !!(q.flags & FLAG.lights); v.siren = !!(q.flags & FLAG.siren); v.body.braking = !!(q.flags & FLAG.brake); if (q.flags & FLAG.horn && Math.random() < dt * 3) g.audio.at('honk', x, z, 0.6);
    } else if (p.car) this.unseat(p);
    const cam = g.cam.cam.position, d = Math.hypot(x - cam.x, z - cam.z); if (!draw || d > (id ? 60 : 170)) { if (p.h) p.h.root.visible = false; return; } if (!p.h) { p.h = new Human(p.look, 1); g.gfx.scene.add(p.h.root); } const h = p.h; h.root.visible = d < 12 || g.visible(x, z, 2); h.lod(d < 22 ? 1 : 0);
    if (p.car) { if (h.root.parent !== p.car.group) h.sit(p.car.group, p.car.vis.model, p.car.spec.cls === 'moto' ? 'moto' : 'seat'); h.root.visible = true; h.update(dt, 0); } else { if (h.root.parent !== g.gfx.scene) { h.root.removeFromParent(); g.gfx.scene.add(h.root); } h.mode = p.mode as Mode; h.root.position.set(x, y, z); h.root.rotation.y = yaw; if (h.root.visible) { h.update(dt, sp); if (d < 40) g.fx.shadow(x, y, z, 0.42, 0.42); } }
  }
  /** Пассажир: сидит в машине водителя, своей дороги у него нет. */
  private rider(p: Peer, dt: number, draw: boolean) {
    const g = this.g, [id, seat] = p.ride!, v = id === this.me ? g.player.car : (this.peers.get(id)?.car ?? null); this.unseat(p); p.mode = 'seat';
    if (!v || !draw) { const q = p.buf[p.buf.length - 1].p; p.x = q.x; p.y = q.y; p.z = q.z; p.moving = 0; if (p.h) p.h.root.visible = false; return; } p.x = v.x; p.y = v.y; p.z = v.z; p.yaw = v.body.yaw; p.moving = v.body.speed;
    const cam = g.cam.cam.position, d = Math.hypot(v.x - cam.x, v.z - cam.z); if (d > 60) { if (p.h) p.h.root.visible = false; return; } p.h ??= new Human(p.look, 1); const h = p.h, s = seatAt(v.spec, v.vis.model, seat); h.lod(d < 14 ? 1 : 0); if (h.root.parent !== v.group || h.mode !== s.mode) h.sit(v.group, s, s.mode); h.root.visible = true; h.lean = v.spec.cls === 'moto' ? -v.body.bodyRoll * 0.3 : 0; h.update(dt, 0);
  }
  /** Пешие игроки — препятствие для трафика; их машины уже лежат в общем списке. */
  blobs(B0: Blob[], _C: Blob[]) { for (const p of this.peers.values()) if (!p.car && !p.ride && p.buf.length) B0.push({ x: p.x, z: p.z, r: 0.5, id: -100 - p.id, v: p.moving, vx: 0, vz: 0, ped: true }); }
}
