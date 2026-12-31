// Ночной визит целиком: замок, дом, добыча, хозяева и погоня. Правила лежат в sneak.ts, картинка — в interior.ts.
import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import { B } from '../entities/human';
import { capacity, COOL, fencePrice, haul, hot, LOOT_BY, PLACES, thiefRank, weight } from '../../shared/thief';
import { dayOf } from '../../shared/economy';
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import { rub } from '../ui/dom';
import { HeistHud, resultCard, type HeistMark } from '../ui/heist';
import { platform } from '../platform/platform';
import { SURF } from '../world/ground';
import { House, type Item } from '../world/house';
import { GFX } from '../world/materials';
import type { Game } from './game';
import { Actor, CAM_YAW, Fan, Interior, Laser } from './interior';
import { NOISE, RUN, SEE, Sneak, type Thing } from './sneak';

const GUARD: Partial<Look> = { sex: 0, skin: 1, hair: 1, hairC: 1, top: 'uni_police', bottom: 'pants_navy', shoes: 'boots_black', hat: 'cap_navy', acc: 'none_acc' };
const NIGHTY: Partial<Look>[] = [{ sex: 0, hair: 3, hairC: 5, face: 2, top: 'tee_white', bottom: 'shorts_aqua' }, { sex: 1, hair: 4, hairC: 3, top: 'tee_coral', bottom: 'shorts_denim' }, { sex: 0, hair: 0, hairC: 0, face: 3, shape: 2, top: 'tee_wave', bottom: 'shorts_coral' }];
const S = Math.sin(CAM_YAW), C = Math.cos(CAM_YAW);
interface Piece { q: Thing; it: Item; k: number }

export class Heist {
  on = false; readonly g: Game; s!: Sneak; I!: Interior; hud!: HeistHud; private wait = false; private h = 0; private k = 0;
  private me!: Actor; private owner: Actor | null = null; private guard: Actor | null = null; private lamp: Item | null = null; private gLamp: Item | null = null; private loot: Piece[] = []; private cats: Item[] = []; private rays: Laser[] = []; private fans: Fan[] = []; private vault: { it: Item; piv: THREE.Group; k: number; open: boolean } | null = null;
  private grab: { q: Thing; t: number; T: number } | null = null; private busy = false; private coins = 0; private loud = 0; private gone: string[] = []; private why = ''; private lampK = 0; private sirK = 0; private v3 = new THREE.Vector3(); private vx = 0; private vz = 0; private told = new Set<string>(); private torchK = 1; private cap = 7; private kg0 = 0; private over = false; private lootGap = 0; private toss: { m: THREE.Mesh; x: number; z: number; vx: number; vz: number; t: number } | null = null; private day = false;
  constructor(g: Game) { this.g = g; }
  /** Можно ли сейчас сунуться в этот дом; строка — почему нет. */
  refuse(h: number): string | null {
    const T = this.g.city.targets[h], t = this.g.save.thief; if (!T) return 'Сюда не попасть'; const P = PLACES[T.k]; if (!t.on) return 'Сначала найди Шмеля'; if (thiefRank(t) < P.rank) return `${P.name}: нужен ранг ${P.rank}`; const c = t.cool['h' + h]; if (c && this.g.store.now() - c < COOL) return `Здесь недавно были. Загляни через ${Math.ceil((COOL - (this.g.store.now() - c)) / 60000)} мин`;
    if (this.g.police.stars) return 'Сначала уйди от патруля'; if (capacity(this.g.save.look.acc) - weight(t.bag) < 0.3) return 'Сумка полная: сначала сдай добычу Шмелю'; return null;
  }
  /** Замок, а за ним дом. */
  async enter(h: number) {
    const g = this.g, T = g.city.targets[h], no = this.refuse(h); if (this.on || this.wait || g.player.busy) return; if (no) { g.ui.toast(no, 'bad', 'lock'); g.audio.sfx('locked'); return; }
    this.wait = true; const P = PLACES[T.k], tools = g.save.thief.tools, load = House.load(T.k, { half: GFX.level < 1, shadow: GFX.level > 1 ? 1024 : GFX.level ? 512 : 0, aniso: 4 }); load.catch(() => undefined); g.player.yaw = T.yaw + Math.PI; g.player.h.mode = 'crack'; const picks = tools.includes('picks'); let miss = 0;
    const r = await g.ui.skill({ kind: 'lock', title: `${P.name}: замок`, sub: picks ? 'Отмычки «Виртуоз» расширяют зелёную зону' : P.about, color: '#b06cff', rounds: 3 + (T.k ? 1 : 0), miss: 3, zone: (picks ? 58 : 44) - T.k * 3, speed: 165 + T.k * 18, hit: (good) => { if (!good) { miss++; g.peds.scare(T.x, T.z, 5); } } });
    g.player.h.mode = 'free'; if (!r) { this.wait = false; if (miss >= 3) { g.ui.toast('Замок лязгнул на всю улицу', 'bad', 'lock'); const w = g.peds.nearest(T.x, T.z, 24); if (w || Math.random() < 0.3) g.police.add(w ? 1 : 0.5, 'Кто-то возится у чужой двери'); } return; }
    let house: House; try { house = await load; } catch { this.wait = false; g.ui.toast('Дверь заклинило. Попробуй ещё раз', 'bad', 'lock'); return; }
    const q = g.act({ t: 'burg', h, k: T.k }); if (!q.ok || !g.save.thief.in) { house.dispose(); this.wait = false; return; } g.audio.sfx('door'); await g.fade(() => this.open(h, house)); this.wait = false;
  }
  private open(h: number, house: House) {
    const g = this.g, T = g.city.targets[h], k = T.k, P = PLACES[k], In = g.save.thief.in!, H = g.clockHour(); this.h = h; this.k = k; this.over = false; this.why = ''; this.gone = []; this.grab = null; this.busy = false; this.coins = k === 2 ? 3 : 0; this.lampK = this.sirK = this.loud = 0; this.day = H > 6.5 && H < 20.5; this.cap = capacity(g.save.look.acc); this.kg0 = weight(g.save.thief.bag); this.told.clear(); this.lootGap = 0;
    const I = (this.I = new Interior(house, this.day)), ids = haul(k, In.seed); this.s = new Sneak(house.plan, { k, time: P.time, soles: g.save.thief.tools.includes('soles'), day: this.day, seed: In.seed, weight: () => weight(g.save.thief.bag), lit: () => this.me.lit }, ids.map((id) => ({ id, w: LOOT_BY[id].w, safe: !!LOOT_BY[id].safe })));
    const s = this.s; this.me = new Actor(I, g.save.look); this.lamp = this.hold(this.me); for (const q of s.things) { const it = house.item(q.id); it.mesh.position.set(q.x, q.y, q.z); it.mesh.rotation.y = q.yaw; house.light(q.x, q.z, it.amb); it.mesh.visible = !q.safe; I.scene.add(it.mesh); this.loot.push({ q, it, k: 0 }); }
    const V = s.L.slots.safe?.[0]; if (V && ids.some((i) => LOOT_BY[i].safe)) { const b = house.item('safe'), d = house.item('safe_door'), root = new THREE.Group(), piv = new THREE.Group(); root.position.set(V[0], V[1], V[2]); root.rotation.y = V[3]; piv.position.set(-0.32, 0.1, 0.32); piv.add(d.mesh); root.add(b.mesh, piv); I.scene.add(root); house.light(V[0], V[2], b.amb); house.light(V[0], V[2], d.amb); this.vault = { it: d, piv, k: 0, open: false }; }
    if (s.owner) { const o = (this.owner = new Actor(I, { ...DEFAULT_LOOK, ...NIGHTY[Math.abs(In.seed) % NIGHTY.length], shoes: 'sneak_white' } as Look)); o.h.mode = 'sleep'; } if (s.guard) { this.guard = new Actor(I, { ...DEFAULT_LOOK, ...GUARD } as Look); this.gLamp = this.hold(this.guard); }
    if (s.cat) for (const id of ['x_cat0', 'x_cat1']) { const c = house.item(id); c.mesh.position.set(s.cat.x, s.cat.y, s.cat.z); c.mesh.rotation.y = s.cat.yaw; house.light(s.cat.x, s.cat.z, c.amb); I.scene.add(c.mesh); this.cats.push(c); }
    for (const b of s.L.beams) this.rays.push(new Laser(I, b[0], b[1], b[2], b[3])); for (const _ of s.cams) { void _; this.fans.push(new Fan(I)); }
    this.hud = new HeistHud(g.ui, { name: P.name, ear: k !== 1, coins: this.coins, day: this.day }); g.audio.indoor(true); g.gfx.studio = I; this.on = true; I.snap(s.me.x, s.me.z - 1); this.draw(0.016); this.hud.shout([`Хозяин ${this.day ? 'дремлет' : 'спит'}. Тихий шаг — половина стика`, 'Дождись, пока луч погаснет', 'Держись за спиной охранника'][k], false);
  }
  /** Фонарик в правой руке. */
  private hold(a: Actor) { const it = this.I.house.item('x_torch'); a.h.torch = true; it.mesh.position.set(0, -0.09, 0.02); it.mesh.rotation.set(Math.PI / 2, 0, 0); a.h.attach(B.handR, it.mesh); return it; }
  private get left() { return this.s.things.filter((q) => !q.got).length; }

  tick(dt: number) {
    const g = this.g, I = g.input, s = this.s, m = s.me; I.enabled = !g.ui.modal && !g.fading && !this.over; I.update(dt); if (I.raw('pause') && g.ui.modal) g.ui.back(); const T = this.busy ? dt * 0.4 : dt; let mag = Math.min(1, Math.hypot(I.mx, I.my)), dx = S * I.my - C * I.mx, dz = C * I.my + S * I.mx; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; this.lootGap -= dt;
    if (I.hit('hit') || I.hit('lights')) { s.torch = !s.torch; g.audio.sfx('torch'); } if (I.hit('jump')) this.throwCoin(); const near = this.over || this.busy ? null : s.reach(), use = I.hit('use');
    if (this.grab) { if (mag > 0.45 && this.grab.t > 0.12) this.grab = null; else { mag = 0; m.yaw += clamp(Math.atan2(Math.sin(Math.atan2(this.grab.q.x - m.x, this.grab.q.z - m.z) - m.yaw), Math.cos(Math.atan2(this.grab.q.x - m.x, this.grab.q.z - m.z) - m.yaw)), -0.2, 0.2); if ((this.grab.t += T) >= this.grab.T && this.lootGap <= 0) this.take(this.grab.q); } }
    else if (use && !this.over && !this.busy) { if (near) this.touch(near); else if (s.atDoor) void this.leave(); }
    if (!this.over) s.step(T, dx, dz, this.busy ? 0 : mag, I.down('sprint')); this.vx = damp(this.vx, dx * m.v * (mag > 0.06 ? 1 : 0), 5, dt); this.vz = damp(this.vz, dz * m.v * (mag > 0.06 ? 1 : 0), 5, dt); this.events(); this.coin(dt); this.draw(dt); this.prompt(near);
    this.sound(dt); g.net.update(dt); g.ui.frame(dt); I.end();
  }
  private prompt(near: Thing | null) {
    const g = this.g, m = this.s.me, base = { x: m.x, z: m.z, y: 0, r: 1, run: () => undefined }; if (this.over || this.busy) { g.prompt = null; return; } if (this.grab) { g.prompt = null; return; }
    g.prompt = near ? near.safe && !this.vault?.open ? { ...base, label: 'Вскрыть сейф', icon: 'safe' } : { ...base, label: 'Взять', icon: 'hand' } : this.s.atDoor ? { ...base, label: this.gone.length ? 'Уйти с добычей' : 'Уйти', icon: 'exit' } : null;
  }
  private touch(q: Thing) {
    const g = this.g; if (q.safe && this.vault && !this.vault.open) { void this.crackSafe(q); return; } if (weight(g.save.thief.bag) + q.w > this.cap + 1e-6) { g.audio.sfx('deny'); this.hud.shout(this.cap < 13 ? 'Не влезет: нужен рюкзак' : 'Сумка полная'); return; }
    this.grab = { q, t: 0, T: 0.5 + q.w * 0.055 }; g.audio.sfx('rustle', 0.8);
  }
  private take(q: Thing) {
    const g = this.g, m = this.s.me; this.grab = null; const r = g.act({ t: 'loot', i: q.i }, true); if (!r.ok) { this.hud.shout(r.err || 'Не вышло'); g.audio.sfx('deny'); return; } q.got = true; this.lootGap = 0.75; this.gone.push(q.id); this.s.hear(NOISE.take + q.w * NOISE.heavy, m.x, m.z); this.loud = Math.max(this.loud, 0.3 + q.w * 0.03);
    const p = this.loot.find((e) => e.q === q)!, a = this.at(q.x, q.y + 0.25, q.z); p.it.mesh.visible = false; this.hud.fly(q.id, a.x, a.y); g.audio.sfx('grab'); platform.vibrate(18); if (!this.left && !this.s.alarm) this.hud.shout('Всё собрано. Уходи!', false);
  }
  private async crackSafe(q: Thing) {
    const g = this.g, m = this.s.me; this.busy = true; m.yaw = Math.atan2(q.x - m.x, q.z - m.z); this.me.h.mode = 'crack'; const r = await g.ui.skill({ kind: 'safe', title: 'Сейф', sub: 'Слушай щелчки. Дом в это время не спит', color: '#ffc44d', rounds: 3, miss: 3, zone: 42, speed: 150, hit: (good) => { if (this.on && !good) { this.s.hear(0.17, m.x, m.z); this.loud = 0.8; } } });
    this.busy = false; if (!this.on) return; this.me.h.mode = 'free'; if (!r || this.over) { if (!this.over) this.hud.shout('Не поддался'); return; } this.vault!.open = true; g.audio.sfx('vault'); this.I.jolt(0.2); const p = this.loot.find((e) => e.q === q); if (p) p.it.mesh.visible = true; this.hud.shout(q.id === 'gold' ? 'Золото!' : 'Есть!', false);
  }
  private throwCoin() {
    if (!this.coins || this.toss || this.over) return; this.coins--; this.g.ui.touch.heist(this.coins); const m = this.s.me, R = Math.max(0.6, this.s.nav.ray(m.x, m.z, Math.sin(m.yaw), Math.cos(m.yaw), 5.4, 1.2) - 0.35), c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14), new THREE.MeshBasicMaterial({ color: '#ffd76a' })); this.I.scene.add(c); this.toss = { m: c, x: m.x, z: m.z, vx: Math.sin(m.yaw) * R, vz: Math.cos(m.yaw) * R, t: 0 }; this.g.audio.sfx('swing', 0.6);
  }
  private coin(dt: number) { const c = this.toss; if (!c) return; const T = 0.62, was = c.t; c.t += dt; const k = Math.min(1, c.t / T); c.m.position.set(c.x + c.vx * k, 0.9 * (1 - k) + Math.sin(k * Math.PI) * 1.1 + 0.03, c.z + c.vz * k); c.m.rotation.set(c.t * 19, c.t * 7, 0); if (was < T && c.t >= T) { const x = c.x + c.vx, z = c.z + c.vz; this.g.audio.sfx('coin'); this.s.hear(0.3, x, z); this.I.ring(x, z, 0.75, '#ffd76a'); } if (c.t > 1.5) { c.m.removeFromParent(); c.m.geometry.dispose(); (c.m.material as THREE.Material).dispose(); this.toss = null; } }

  /** Правила сообщили, что случилось: показываем и озвучиваем. */
  private events() {
    const g = this.g, I = this.I, H = this.hud, A = g.audio, pan = (x: number, z: number) => clamp(((x - this.s.me.x) * Math.SQRT1_2 - (z - this.s.me.z) * Math.SQRT1_2) / 6, -1, 1);
    for (const e of this.s.notes) switch (e.t) {
      case 'step': A.step(this.k === 1 || (this.k === 2 && e.x < 0 && e.z > 0.6) ? SURF.asphalt : SURF.wood, 0.6 + e.k * 5); this.loud = Math.max(this.loud, e.k * 0.8); if (e.k > 0.18) I.ring(e.x, e.z, e.k * 0.5, e.k > 0.7 ? '#ffb27a' : '#a9cfe6'); break;
      case 'creak': A.sfx('creak', 0.4 + e.k); I.ring(e.x, e.z, 0.35 + e.k * 0.5, '#ffb64d'); I.jolt(0.12 + e.k * 0.15); this.loud = Math.max(this.loud, 0.5 + e.k * 0.4); if (this.once('creak')) H.shout('Половица! Обойди или ступай тише'); break;
      case 'bump': A.sfx('body', 0.7); I.ring(e.x, e.z, 0.6, '#ffb64d'); I.jolt(0.3); this.loud = 0.8; break;
      case 'meow': A.sfx('meow', 0.9); I.ring(e.x, e.z, 0.7, '#ffb64d'); this.loud = 0.8; if (this.once('cat')) H.shout('Кот проснулся. Мимо него — тихим шагом'); break;
      case 'stir': A.sfx('mumble'); H.shout('Хозяин ворочается. Замри!'); platform.vibrate(30); break;
      case 'calm': A.sfx('mumble', 0.4); break;
      case 'wake': A.sfx('gasp'); H.shout('Хозяин проснулся!'); I.jolt(0.5); this.lampK = 1; break;
      case 'notice': A.sfx('huh', 0.8); break;
      case 'lost': if (this.k === 2 && this.once('lost')) H.shout('Показалось…', false); break;
      case 'spot': A.sfx(this.guard ? 'whistle' : 'zap'); I.jolt(0.6); break;
      case 'laser': A.sfx('zap'); I.jolt(0.7); g.ui.hurt(); break;
      case 'alarm': this.why = e.s ?? ''; A.sfx('alarm', 0.8); H.shout(e.s ?? 'Тревога!'); platform.vibrate(80); if (this.k !== 1) this.lampK = 1; break;
      case 'caught': void this.caught(e.s ?? 'Тебя поймали'); break;
    }
    this.s.notes.length = 0;
  }
  private once(k: string) { if (this.told.has(k)) return false; this.told.add(k); return true; }
  private at(x: number, y: number, z: number) { const v = this.I.project(x, y, z, this.v3); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }

  private draw(dt: number) {
    const g = this.g, s = this.s, I = this.I, m = s.me, me = this.me, al = s.alarm > 0 ? 1 - s.alarm / RUN[this.k] : 0; this.lampK = Math.min(1, this.lampK); const L0 = this.lampK ? 1 : 0; I.lamps(L0); this.sirK = damp(this.sirK, s.alarm > 0 ? 0.25 + al * 0.75 : 0, 1.6, dt); I.sirens(this.sirK); I.zoom = this.busy ? 0.72 : this.grab ? 0.93 : s.alarm > 0 ? 1.08 : 1; I.exitK.value = damp(I.exitK.value, s.alarm > 0 || !this.left ? 1.5 : 0.5, 3, dt); this.loud = Math.max(0, this.loud - dt * 2.4);
    // герой
    me.h.crouch = m.crouch; me.h.torch = s.torch || !!this.grab; if (me.h.mode !== 'crack') me.h.mode = this.grab ? 'work' : 'free'; me.h.update(dt, m.v); me.place(m.x, m.z, m.yaw); this.torchK = damp(this.torchK, s.torch && me.h.mode !== 'crack' ? 1 : 0, 16, dt); { const a = this.muzzle(this.lamp!, me), reach = s.nav.ray(m.x, m.z, Math.sin(m.yaw), Math.cos(m.yaw), 5, 1.3); I.beam(a.x, a.y, a.z, m.yaw, 0.2, this.torchK * 6, Math.min(4.4, reach + 0.1)); }
    // хозяин
    const o = s.owner, O = this.owner; if (o && O) { const bed = s.L.nodes.bed; if (o.st === 'sleep' || (o.st === 'up' && o.t < 0.75)) { O.h.mode = 'sleep'; O.h.update(dt, 0); O.place(bed[0], bed[2], bed[3], bed[1] + 0.025); O.h.root.rotation.x = -1.571; } else { const b = s.L.nodes.bedside, up = o.st === 'up'; O.h.root.rotation.x = 0; O.h.mode = up ? 'phone' : 'free'; O.h.update(dt, up ? 0 : o.v); if (up) O.place(b[0], b[2], b[3]); else O.place(o.x, o.z, o.yaw); } }
    // охранник и его фонарь
    const w = s.guard, W = this.guard; if (w && W) { W.h.mode = 'free'; W.h.update(dt, w.v); W.place(w.x, w.z, w.yaw); const a = this.muzzle(this.gLamp!, W), R = s.nav.ray(w.x, w.z, Math.sin(w.yaw), Math.cos(w.yaw), SEE.guard.R, 1.3); I.guard(a.x, a.y, a.z, w.yaw, 0.26, 5, Math.max(0.8, R), SEE.guard.half); }
    if (s.cat && this.cats.length) { this.cats[0].mesh.visible = s.cat.up <= 0; this.cats[1].mesh.visible = s.cat.up > 0; if (s.cat.up > 0) this.cats[1].mesh.rotation.y = Math.atan2(m.x - s.cat.x, m.z - s.cat.z); }
    s.beams.forEach((b, i) => { this.rays[i].k.value = s.alarm > 0 ? 0.35 + 0.35 * Math.sin(s.t * 20) : b.k; }); s.cams.forEach((c, i) => { const f = this.fans[i]; f.k.value = damp(f.k.value, s.alarm > 0 ? 0 : c.see ? 2.6 : 1, 8, dt); f.color.value.setRGB(1, c.see ? 0.1 : 0.32, c.see ? 0.06 : 0.12); f.set(c.x, c.z, c.yaw, SEE.cam.half, SEE.cam.R, (x, z, dx, dz, R) => s.nav.ray(x, z, dx, dz, R, 1.45)); });
    if (this.vault) { this.vault.k = damp(this.vault.k, this.vault.open ? 1 : 0, 3.2, dt); this.vault.piv.rotation.y = -1.95 * this.vault.k; }
    // вещи: светятся мягко, а ближайшая — ярко
    const near = this.over || this.busy ? null : (this.grab?.q ?? s.reach()); for (const p of this.loot) { if (p.q.got) continue; const d = Math.hypot(p.q.x - m.x, p.q.z - m.z); p.k = damp(p.k, p.q === near ? 1 : clamp(1.05 - d / 7, 0.18, 0.62), 7, dt); p.it.hi.x = p.k; if (this.lampK || this.sirK > 0.02) I.house.light(p.q.x, p.q.z, p.it.amb); if (this.grab?.q === p.q) p.it.mesh.position.y = p.q.y + Math.sin(Math.min(1, this.grab.t / this.grab.T) * 1.57) * 0.16; else p.it.mesh.position.y = damp(p.it.mesh.position.y, p.q.y, 9, dt); }
    I.update(dt, m.x, m.z, this.vx, this.vz); this.show(dt, near, al);
  }
  /** Где кончается фонарик в руке: оттуда и светим. */
  private muzzle(it: Item, a: Actor) { const e = it.mesh.matrixWorld.elements, ok = Math.hypot(e[12] - a.x, e[14] - a.z) < 1.4 && e[13] > 0.2; return ok ? { x: e[12] + Math.sin(a.yaw) * 0.16, y: e[13], z: e[14] + Math.cos(a.yaw) * 0.16 } : { x: a.x + Math.sin(a.yaw) * 0.45, y: 1, z: a.z + Math.cos(a.yaw) * 0.45 }; }

  private show(dt: number, near: Thing | null, al: number) {
    const g = this.g, s = this.s, m = s.me, t = g.save.thief, r = thiefRank(t), d = dayOf(g.store.now()), price = (id: string) => fencePrice(id, r, d), kg = weight(t.bag), o = s.owner, w = s.guard, marks: HeistMark[] = []; let state = '', mood: 'calm' | 'warn' | 'bad' = 'calm', hidden = false;
    if (o && o.st === 'sleep') { const p = this.at(o.x, 1.15, o.z + 0.3); marks.push(s.noise > 0.6 ? { key: 'o', x: p.x, y: p.y, kind: '?', k: s.noise } : { key: 'o', x: p.x, y: p.y, kind: 'z', k: 1 }); } else if (o) { const p = this.at(o.x, 2, o.z); marks.push({ key: 'o', x: p.x, y: p.y, kind: '!', k: 1 }); }
    if (w) { const p = this.at(w.x, 2.05, w.z), hunt = w.st === 'hunt'; if (hunt) marks.push({ key: 'g', x: p.x, y: p.y, kind: '!', k: 1 }); else if (s.seen > 0.04 || w.st === 'look') marks.push({ key: 'g', x: p.x, y: p.y, kind: '?', k: Math.max(s.seen, 0.12) }); const D = Math.hypot(w.x - m.x, w.z - m.z), a = Math.abs(Math.atan2(Math.sin(Math.atan2(m.x - w.x, m.z - w.z) - w.yaw), Math.cos(Math.atan2(m.x - w.x, m.z - w.z) - w.yaw))); hidden = !hunt && D < SEE.guard.R + 1 && a < SEE.guard.half + 0.2 && s.seen < 0.05 && m.crouch > 0.6; }
    s.cams.forEach((c, i) => { if (c.see) { const p = this.at(c.x, c.y + 0.2, c.z); marks.push({ key: 'c' + i, x: p.x, y: p.y, kind: 'eye', k: s.seen }); } });
    if (s.alarm > 0) { state = this.why; mood = 'bad'; } else if (this.k === 1) { if (s.seen > 0.05) { state = 'Камера тебя видит!'; mood = 'bad'; } else state = this.left ? 'Лазеры моргают: жди паузу' : 'Всё собрано, уходи'; }
    else if (w && s.seen > 0.05) { state = 'Охранник тебя видит!'; mood = 'bad'; } else if (hidden) state = 'Ты в укрытии'; else if (w?.st === 'look') { state = 'Охранник что-то услышал'; mood = 'warn'; } else if (s.noise > 0.6) { state = 'Хозяин ворочается: замри'; mood = 'bad'; } else if (s.noise > 0.32) { state = 'Шумновато'; mood = 'warn'; } else state = this.left ? 'Хозяин спит' : 'Всё собрано, уходи';
    if (s.time < 20 && !s.alarm && mood === 'calm') { state = 'Пора уходить'; mood = 'warn'; }
    this.hud.frame(dt, { noise: Math.min(1, s.noise), seen: s.seen, loud: this.loud, time: s.time, alarm: s.alarm, kg, cap: this.cap, rub: t.bag.reduce((q, id) => q + price(id), 0), state, mood, hidden }); this.hud.marks(marks);
    if (near) { const p = this.at(near.x, near.y + 0.62, near.z), top = this.at(m.x, 1.9, m.z), shut = near.safe && !this.vault?.open, big = kg + near.w > this.cap + 1e-6; this.hud.tag({ id: shut ? 'safe' : near.id, title: shut ? 'Сейф' : undefined, x: clamp(p.x, 100, innerWidth - 100), y: clamp(Math.abs(top.x - p.x) < 120 ? Math.min(p.y, top.y - 6) : p.y, 120, innerHeight - 60), k: this.grab ? this.grab.t / this.grab.T : 0, note: shut ? 'Подбери код на слух' : big ? `Не влезет: ${near.w} кг` : `${rub(price(near.id))}, ${String(near.w).replace('.', ',')} кг${LOOT_BY[near.id].cat === hot(d) ? ', сегодня в цене' : ''}`, bad: big && !shut }); } else this.hud.tag(null);
  }
  private sound(dt: number) {
    const N = this.g.audio.night, s = this.s; if (!N || document.hidden) return; const o = s.owner, d = o ? Math.hypot(o.x - s.me.x, o.z - s.me.z) : 99; N.update(dt, Math.max(s.seen, s.noise * 0.9, s.time < 20 ? 0.45 : 0), s.alarm > 0 ? 1 - s.alarm / RUN[this.k] + 0.12 : 0, o?.st === 'sleep' ? [clamp(1.25 - d / 9, 0.12, 1) * (s.noise > 0.6 ? 0 : 1), o ? clamp(((o.x - s.me.x) - (o.z - s.me.z)) / 9, -0.8, 0.8) : 0] : null);
  }

  /** Вышел сам. */
  private async leave() {
    const g = this.g, s = this.s, T = g.city.targets[this.h], clean = !s.alarm && !this.why, name = PLACES[this.k].name, time = s.t, got = [...this.gone]; this.over = true; s.leave(); g.audio.sfx('door'); const r0 = thiefRank(g.save.thief), d = dayOf(g.store.now()), k = this.k; await g.fade(() => { this.close(); g.teleport(T.x, T.z, T.yaw); }); g.act({ t: 'out', clean }, true); if (!clean) g.police.add(k === 2 ? 3 : 2, 'Сработала тревога: ищут вора');
    if (clean && got.length) g.audio.sfx('win'); const sum = got.reduce((q, id) => q + fencePrice(id, r0, d), 0); if (!clean) { if (got.length) g.ui.banner('Добыча при тебе', `В сумке ${got.length}, Шмель даст около ${rub(sum)}. Оторвись от патруля!`, 'run'); return; }
    const go = await resultCard(g.ui, { name, got, rub: sum, clean, xp: 0, time, note: got.length ? 'Патруль ничего не знает. Но с сумкой лучше не гулять у отдела.' : 'Этот дом остынет через пятнадцать минут.' }); if (go) { const p = g.city.poi.shmel; g.waypoint(p.x, p.z, 'Шмель', 'mask'); }
  }
  /** Поймали: сумка пустеет, штраф, отдел полиции. */
  private async caught(why: string) { if (this.over && !this.s.over) return; const g = this.g; this.over = true; g.ui.skillOff?.(); this.hud.shout(why); g.audio.sfx('arrest'); platform.vibrate(120); this.I.jolt(0.8); this.me.h.mode = 'handsup'; await new Promise((r) => setTimeout(r, 1500)); await g.thief.busted(2 + this.k, why, () => this.close()); }
  close() {
    if (!this.on) return; const g = this.g; this.on = false; g.gfx.studio = null; g.prompt = null; g.ui.skillOff?.(); this.hud.remove(); g.audio.indoor(false); this.toss?.m.removeFromParent(); this.toss = null; this.me.dispose(); this.owner?.dispose(); this.guard?.dispose(); this.owner = this.guard = null; this.lamp = this.gLamp = null; for (const l of this.rays) l.mesh.geometry.dispose(); for (const f of this.fans) f.mesh.geometry.dispose(); this.rays = []; this.fans = []; this.loot = []; this.cats = []; this.vault = null; this.I.dispose(); g.input.end();
  }
}
