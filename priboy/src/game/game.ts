// Сердце игры: собирает мир, крутит кадр, связывает системы между собой.
import * as THREE from 'three';
import type { LampField } from '../world/fields';
import { dressEngine } from './engine';
import { clamp, damp, rng, smooth, wrapPi } from '../core/math';
import { B } from '../entities/human';
import { Human } from '../entities/rig';
import { SPEC, type Livery } from '../entities/carspec';
import type { CarStyle } from '../entities/carvisual';
import { CAR_PRICE, repairCost } from '../../shared/catalog';
import { hourAt } from '../../shared/climate';
import type { Action, OwnedCar, Result } from '../../shared/economy';
import type { Look } from '../../shared/wardrobe';
import { Audio } from '../audio/audio';
import { Net } from '../net/net';
import { platform } from '../platform/platform';
import { UI } from '../ui/ui';
import type { City } from '../world/city';
import { SURF, WATER_Y } from '../world/ground';
import { U } from '../world/materials';
import { CamRig, type CamTarget } from './camera';
import { Crew } from './crew';
import { citizen, PARKED } from './fleet';
import { CarBody, collideCars, IDLE, type Drive, type World } from './carbody';
import { Fx, Marker } from './fx';
import { Gfx, type Quality } from './gfx';
import { Heist } from './heist';
import { Input } from './input';
import { Jobs } from './jobs';
import { Peds, type Ped } from './peds';
import { Places } from './places';
import { Player } from './player';
import { Police } from './police';
import { Races } from './races';
import { Ride } from './ride';
import { Story } from './story';
import { Store } from './store';
import { Studio } from './studio';
import { Thief } from './thief';
import { Traffic, type Blob, type TCar } from './traffic';
import { Vehicle } from './vehicle';

/** Точка, где можно что-то сделать. */
export interface Interact { x: number; z: number; y: number; r: number; label: string; icon: string; run: () => void; car?: boolean; foot?: boolean; pr?: number; /** точка есть не всегда */ on?: () => boolean }
export interface Goal { x: number; z: number; label: string; icon?: string; r?: number; color?: string; far?: boolean; /** в какую сторону нужно подъехать */ dir?: [number, number] }

export class Game {
  gfx: Gfx; city!: City; W!: World; input = new Input(); cam: CamRig; fx = new Fx(); player!: Player; store: Store; ui: UI; audio: Audio; net!: Net;
  traffic!: Traffic; peds!: Peds; police!: Police; jobs!: Jobs; story!: Story; races!: Races; places!: Places; heist!: Heist; thief!: Thief; /** поездки пассажиром */ ride!: Ride; crew = new Crew(); private crewCars: Vehicle[] = [];
  /** Все машины вне трафика: своя, рабочая, припаркованные, брошенные. */
  vehicles: Vehicle[] = []; own: Vehicle | null = null;
  time = 0; paused = false; immune = false; inRace = false; running = false; started = false;
  /** Временные точки взаимодействия (работы, сюжет). */
  extra: Interact[] = []; goal: Goal | null = null; way: Goal | null = null; marker = new Marker('#ff5a3c', 2); studio!: Studio; private lastT = 0; private raf = 0; private skip = false;
  prompt: Interact | null = null; blobs: Blob[] = []; /** Подвижный свет сцен: огонь, лампы бокса. Вызывается каждый кадр. */ glows = new Set<(L: LampField) => void>(); private carBlobs: Blob[] = []; private saveT = 0; private kmAcc = 0; private parkT = 0; private parkUsed = new Map<number, Vehicle>(); /** места, откуда машину угнали: до следующей смены стоянки пусты */ private parkGone = new Map<number, number>(); private stealT = 0;
  doingK = 0; private doing: { t: number; T: number; label: string; ok: (v: boolean) => void; move: boolean; x: number; z: number } | null = null;
  private fadeP: Promise<void> | null = null; hitCool = 0; private crashSnd = 0; private lastDrive: Drive = { ...IDLE }; private camT: CamTarget = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, car: null, moving: false }; private stallT = 0; hour0 = 0;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, store: Store, quality: Quality) {
    this.store = store; this.gfx = new Gfx(canvas, quality); this.cam = new CamRig(innerWidth / innerHeight); this.ui = new UI(root, this); this.audio = new Audio(this);
  }
  get px() { return this.player.car ? this.player.car.x : this.player.x; }
  get pz() { return this.player.car ? this.player.car.z : this.player.z; }
  get py() { return this.player.car ? this.player.car.y : this.player.y; }
  get save() { return this.store.s; }

  async init(step: (k: number, l: string) => void) {
    await this.gfx.init(step); const c = (this.city = this.gfx.city); this.W = { ground: c.ground, col: c.col, wet: 0 }; const S = this.gfx.scene;
    Marker.ground = (x, z) => this.city.ground.height(x, z); S.add(this.fx.root, this.marker.mesh); this.studio = new Studio(this); this.player = new Player(this.save.look); S.add(this.player.h.root);
    this.traffic = new Traffic(S, c, this.W); this.peds = new Peds(S, c, this.W); this.police = new Police(this); this.places = new Places(this); this.jobs = new Jobs(this); this.races = new Races(this); this.ride = new Ride(this); this.story = new Story(this); this.net = new Net(this); this.heist = new Heist(this); this.thief = new Thief(this);
    this.traffic.onHonk = (x, z) => this.audio.at('honk', x, z);
    this.applySettings(); this.input.attach(this.gfx.r.domElement); this.input.onGesture = () => this.audio.unlock();
    this.player.place(c.spawn.x, c.spawn.z, c.spawn.yaw, this.W); this.cam.yaw = c.spawn.yaw; this.cam.snap();
    // прогрев: шейдеры и первая расстановка — под экраном загрузки
    this.peds.target = this.gfx.q.peds; this.traffic.target = this.gfx.q.cars; this.settle(this.player.yaw);
    this.gfx.env.hour = this.save.made ? this.clockHour() : 17.6; this.tick(1 / 60); this.render(1 / 60);
    addEventListener('resize', () => this.gfx.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.audio.suspend(true); this.store.save(true); } else { this.lastT = 0; this.audio.suspend(this.ui.adOpen); } });
    addEventListener('pagehide', () => this.syncCar(true)); this.gfx.onSlow = () => { if (this.store.set.auto && this.gfx.quality !== 'low') { const n = this.gfx.quality === 'ultra' ? 'high' : this.gfx.quality === 'high' ? 'medium' : 'low'; this.setQuality(n); } };
  }
  /** Игровое время одинаково у всех на сервере: сутки = 26 минут. */
  clockHour() { const now = this.store.now(); return this.net ? this.net.social.hour(now) : hourAt(now, 0); }
  /** Часы, погода и поток машин нынешнего сервера. hard — сразу, под затемнением. */
  climate(hard: boolean) {
    const E = this.gfx.env, s = this.net.social; this.traffic.density = s.cars; if (s.cars === 0) this.traffic.clear(); if (this.save.made && this.save.story > 3) { E.setWeather(s.sky(this.store.now()), hard); if (hard) E.hour = this.clockHour(); }
  }
  applySettings() { const s = this.store.set; this.cam.sens = s.sens; this.cam.invert = s.invert; this.cam.autoAlign = s.autoAlign; this.audio.volumes(s.music, s.sfx); this.ui.applySettings(); }
  setQuality(q: Quality) { this.gfx.setQuality(q); this.store.set.quality = q; this.store.saveSettings(); this.peds.target = this.gfx.q.peds; this.traffic.target = this.gfx.q.cars; this.fx.density = this.gfx.q.fx; this.police.max = q === 'low' ? 3 : 5; this.crew.max = q === 'low' ? 3 : q === 'medium' ? 5 : 8; }

  start() { if (this.running) return; this.running = true; this.lastT = 0; const loop = (t: number) => { this.raf = requestAnimationFrame(loop); this.frame(t); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.running = false; }
  private frame(t: number) {
    if (document.hidden) return; if (this.store.set.fps30 && (this.skip = !this.skip)) return;
    const dt = this.lastT ? Math.min(0.05, (t - this.lastT) / 1000) : 1 / 60, real = this.lastT ? (t - this.lastT) / 1000 : 1 / 60; this.lastT = t;
    if (this.paused) { this.ui.frame(dt); return; } this.tick(dt); this.render(real);
  }

  // ── Кадр ──────────────────────────────────────────────────────────────────
  tick(dt: number) {
    if (this.heist.on) { this.time += dt; this.hitCool = Math.max(0, this.hitCool - dt); this.heist.tick(dt); this.audio.update(dt); return; }
    this.time += dt; const I = this.input, P = this.player; I.enabled = !this.ui.modal && !this.fadeP && (!this.cam.cine || this.places.riding); I.update(dt); this.hitCool = Math.max(0, this.hitCool - dt); this.crashSnd = Math.max(0, this.crashSnd - dt);
    this.actions(); this.gather();
    if (!this.ride.on) { if (P.car) this.drive(dt); else this.walk(dt); }
    this.others(dt); const cy = this.cam.yaw, cx = this.cam.cam.position.x, cz = this.cam.cam.position.z, H = this.gfx.env.hour;
    { const S = this.traffic.sirens; S.length = 0; for (const v of this.vehicles) if (v.siren) S.push({ x: v.x, z: v.z, yaw: v.body.yaw, v: v.body.speed }); for (const u of this.police.units) if (u.v.siren) S.push({ x: u.v.x, z: u.v.z, yaw: u.v.body.yaw, v: u.v.body.speed }); }
    const rode = !!this.ride.on; if (!this.races.closed && !rode) this.traffic.update(dt, this.px, this.pz, cx, cz, cy, this.blobs, H); this.peds.stay = this.races.closed || rode; this.peds.update(dt, cx, cz, cy, this.carBlobs, H, this.gfx.env.wet); if (!rode) { this.police.update(dt); this.contacts(); }
    this.jobs.update(dt); this.races.update(dt); this.story.update(dt); this.places.update(dt); this.thief.update(dt); this.net.update(dt); this.ride.update(dt); this.progress(dt); this.interact(); this.parked(dt); this.world(dt);
    const c = P.car ?? this.ride.car, T = this.camT; T.x = this.px; T.y = this.py; T.z = this.pz; T.moving = P.speed > 0.5; if (c) { T.yaw = c.body.yaw; T.speed = c.body.speed; T.car = { L: c.spec.L, H: c.spec.H, vyaw: c.body.speed > 3 ? Math.atan2(c.body.vx, c.body.vz) : c.body.yaw, rev: c.body.vf < -1 }; } else { T.yaw = P.yaw; T.speed = P.speed; T.car = null; }
    this.cam.tall.length = 0; if (!c) for (const v of this.allCars()) if (v.spec.H > 2.2 && Math.abs(v.x - this.px) < 13 && Math.abs(v.z - this.pz) < 13) this.cam.tall.push({ x: v.x, y: v.y, z: v.z, yaw: v.body.yaw, W: v.spec.W, L: v.spec.L, H: v.spec.H }); this.cam.update(dt, T, I.enabled ? I.lookX : 0, I.enabled ? I.lookY : 0, I.enabled ? I.zoom : 0, this.city.col, this.city.ground);
    this.sync(dt); this.fx.update(dt); this.audio.update(dt); this.ui.frame(dt); I.end();
  }
  render(dt: number) { this.gfx.render(this.cam.cam, dt, this.px, this.py, this.pz); }

  private actions() {
    const I = this.input, P = this.player, U0 = this.ui; if (I.raw('pause')) U0.back(); if (I.hit('map')) U0.open('map'); if (I.hit('phone')) U0.open('phone'); if (I.hit('chat')) U0.openChat();
    if (I.hit('camera')) { this.cam.mode = (this.cam.mode + 1) % (P.car || this.ride.on ? 3 : 2); this.cam.snap(); }
    if (this.ride.on) { if (I.hit('use') || I.hit('exit')) this.ride.leave(); if (I.hit('radio')) this.audio.nextStation(); I.hit('hit'); return; }
    if (I.hit('use')) { if (P.busy === 'fish') this.jobs.use(); else if (this.prompt) this.prompt.run(); else if (P.car) this.leaveCar(); }
    if (I.hit('exit')) { if (P.car) this.leaveCar(); else { const v = this.nearCar(3.4); if (v) this.enterAny(v); } }
    if (P.car) { if (I.hit('radio')) this.audio.nextStation(); if (I.hit('lights')) { P.car.lights = !P.car.lights; this.audio.sfx('click'); } if (I.hit('siren') && P.car.vis.style.look?.livery && ['police', 'ambulance', 'fire'].includes(P.car.vis.style.look.livery)) P.car.siren = !P.car.siren; P.car.horn = I.down('horn') ? 1 : 0; }
    else if (I.hit('hit') && !P.busy && P.down <= 0 && !P.prop) this.punch(); if (I.hit('emote')) this.ui.open('emotes');
  }

  // ── Пешком ────────────────────────────────────────────────────────────────
  private walk(dt: number) {
    const P = this.player, I = this.input, y = this.cam.yaw, s = Math.sin(y), c = Math.cos(y), mag = Math.min(1, Math.hypot(I.mx, I.my)); let dx = s * I.my - c * I.mx, dz = c * I.my + s * I.mx; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (this.doing && !this.doing.move && mag > 0.4) this.endDoing(false);
    const near: { x: number; z: number; r: number }[] = []; for (const p of this.peds.list) if (p.st !== 'down' && Math.abs(p.x - P.x) < 2 && Math.abs(p.z - P.z) < 2) near.push({ x: p.x, z: p.z, r: 0.26 });
    for (const v of this.allCars()) if (Math.abs(v.x - P.x) < 8 && Math.abs(v.z - P.z) < 8) { const q = v.body.circles(), a = Math.sin(v.body.yaw), b = Math.cos(v.body.yaw); for (const o of q.o) near.push({ x: v.x + a * o, z: v.z + b * o, r: q.r }); if (v.spec.L > 3) for (const o of [-1, 1]) near.push({ x: v.x + a * o * (v.spec.L / 2 - q.r) * 0.5, z: v.z + b * o * (v.spec.L / 2 - q.r) * 0.5, r: q.r }); }
    if (P.h.mode !== 'free' && P.h.mode !== 'carry' && P.h.mode !== 'swim' && P.h.mode !== 'down' && !P.busy && mag > 0.2) P.h.mode = 'free';
    const st0 = P.h.steps; P.update(dt, dx, dz, mag, I.down('sprint') || mag > 0.985 && I.touch, I.hit('jump'), this.W, near);
    if (P.h.steps !== st0 && P.ground && !P.swim) this.audio.step(P.surf, P.speed); if (P.landed > 3) { this.audio.sfx('land'); P.landed = 0; } if (P.fell) { const d = (P.fell - 10) * 14; P.fell = 0; this.hurt(d, 'Неудачное приземление'); P.down = 1.4; }
    if (P.swim && P.speed > 0.6 && Math.random() < dt * 7) this.fx.splash(P.x, WATER_Y, P.z, 1);
    if (P.hp < 60 && this.police.stars === 0) P.hp = Math.min(60, P.hp + dt * 1.1);
  }
  private punch() {
    const P = this.player; if (P.h.punch > 0.25) return; P.h.punch = 1; this.audio.sfx('swing'); const p = this.peds.nearest(P.x, P.z, 1.7, P.yaw); if (!p) return; P.yaw = Math.atan2(p.x - P.x, p.z - P.z);
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw); setTimeout(() => { const r = this.peds.punch(p, s, c); this.audio.at('punch', p.x, p.z); platform.vibrate(18); this.peds.scare(p.x, p.z, 11); this.police.add(r === 'down' ? 0.7 : 0.35, 'Драка на улице: полиция едет'); }, 130);
  }
  hurt(d: number, why = '') { const P = this.player; if (this.immune) return; P.hp -= d; this.ui.hurt(); this.audio.sfx('hurt'); platform.vibrate(40); if (P.hp <= 0) { P.hp = 0; void this.hospital(why); } }
  private async hospital(why: string) { if (this.fadeP) return; const sum = Math.min(this.save.rub, 350 + Math.round(this.save.rub * 0.01)); this.jobs.stop('Смена сорвалась'); this.races.abort(); await this.fade(() => { this.forceOut(); const h = this.city.poi.hospital; this.teleport(h.x, h.z, h.yaw); this.player.hp = 100; this.player.down = 0; this.player.h.mode = 'free'; this.police.clear(true); if (sum) this.act({ t: 'fine', sum: Math.min(sum, 5000), why: 'med' }, true); }); this.ui.banner('Больница', `${why ? why + '. ' : ''}Лечение: ${this.ui.rub(Math.min(sum, 5000))}`, 'heart'); }

  // ── За рулём ──────────────────────────────────────────────────────────────
  private drive(dt: number) {
    const v = this.player.car!, b = v.body, I = this.input, locked = !!this.player.busy || !!this.doing; const D = this.lastDrive; D.thr = locked ? 0 : I.thr; D.brk = locked ? (b.vf > 0.4 ? 0.8 : 0) : I.brk; D.steer = locked ? 0 : I.steer; D.hand = locked ? b.speed < 1 : I.hand;
    if (v.fuel <= 0) { D.thr = 0; if (b.vf < 0.5) D.brk = 0; } const f0 = b.speed; b.step(dt, D, this.W); this.moved(v, dt, b.speed); const P = this.player; P.x = v.x; P.z = v.z; P.y = v.y; P.yaw = b.yaw;
    const imp = b.takeImpact(); if (imp > 1.6) this.crash(v, imp, b.ix, b.iz, f0); if (b.sunk) { this.drown(v); return; }
  }
  private moved(v: Vehicle, dt: number, sp: number) {
    const m = sp * dt; v.fuel = Math.max(0, v.fuel - (m / 17000) * (1 + Math.max(0, this.lastDrive.thr - 0.5) * 0.7) - (v.driver === 1 ? dt * 0.000012 : 0)); if (v.fuel === 0) v.refreshPower(); v.dirt = clamp(v.dirt + m * (v.body.surf === SURF.asphalt ? (this.W.wet > 0.3 ? 0.00006 : 0.00001) : 0.0002) - (this.W.wet > 0.6 ? dt * 0.002 : 0), 0, 1);
    this.kmAcc += m; this.drift(v, dt);
  }
  /** Очки дрифта: копятся в заносе, сгорают при ударе. */
  driftPts = 0; driftT = 0; private driftSum = 0;
  private drift(v: Vehicle, dt: number) {
    const b = v.body, a = Math.abs(Math.atan2(b.vl, Math.max(1, Math.abs(b.vf)))); if (b.grounded && b.speed > 7 && a > 0.22 && v.spec.cls !== 'moto') { this.driftPts += dt * b.speed * (4 + a * 22) * (1 + Math.min(1, this.driftT * 0.2)) * this.races.mult(b.x, b.z); this.driftT += dt; this.driftSum = 1.1; } else if (this.driftPts > 0) { this.driftSum -= dt; if (this.driftSum <= 0) { const n = Math.round(this.driftPts); this.driftPts = 0; this.driftT = 0; if (n > 60) { this.races.drifted(n); this.act({ t: 'progress', ev: 'drift', n: Math.min(3000, n) }, true); if (n > 250) this.ui.pop(`Дрифт +${n}`); } } }
  }
  private crash(v: Vehicle, imp: number, x: number, z: number, _f0: number) {
    if (this.crashSnd <= 0) { this.audio.sfx('crash', clamp(imp / 16, 0.15, 1)); this.crashSnd = 0.16; } this.cam.shake = Math.min(1.2, this.cam.shake + imp * 0.05); this.fx.sparks(x, v.y + 0.6, z, Math.min(14, 2 + imp)); platform.vibrate(Math.min(70, 8 + imp * 4)); if (imp > 4) { this.driftPts = 0; this.driftT = 0; }
    const d = v.damage(imp); if (d > 0) { this.jobs.impact(imp); if (imp > 13) this.hurt((imp - 12) * 2.2, 'Авария'); if (v.hp <= 0) this.ui.toast('Машина не едет. Вызови механика в телефоне', 'bad', 'wrench'); } else if (imp > 2.5) this.jobs.impact(imp * 0.5);
  }
  private drown(v: Vehicle) { if (this.fadeP) return; this.audio.sfx('splash'); this.fx.splash(v.x, WATER_Y, v.z, 26); this.exitTo(v.x, v.z); this.player.y = WATER_Y - 0.3; v.hp = Math.min(v.hp, 20); this.jobs.lost(v); if (v === this.own) { this.syncCar(); this.ui.toast('Машину достанет эвакуатор: вызови её из телефона', 'info', 'car'); setTimeout(() => { if (this.own === v && this.player.car !== v) this.dropVehicle(v); }, 5000); } }

  allCars(): Vehicle[] { const o: Vehicle[] = [...this.vehicles]; for (const c of this.traffic.cars) o.push(c.v); for (const u of this.police.units) o.push(u.v); for (const r of this.races.rivals) o.push(r.v); return o; }
  nearCar(r: number): Vehicle | null { let best: Vehicle | null = null, bd = r; const P = this.player; for (const v of this.allCars()) { if (v.role === 'police' || v.role === 'race' || (v.role === 'remote')) continue; const b = v.body, dx = P.x - b.x, dz = P.z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw), lx = Math.abs(dx * c - dz * s) - v.spec.W / 2, lz = Math.abs(dx * s + dz * c) - v.spec.L / 2, d = Math.max(lx, lz, 0); if (d < bd && Math.abs(P.y - b.y) < 2.5) { bd = d; best = v; } } return best; }
  /** Садится в любую машину: свою — сразу, чужую — с последствиями. */
  enterAny(v: Vehicle) {
    const P = this.player; if (P.car || P.busy || P.down > 0 || P.swim || this.doing) return; if (P.prop) { this.ui.toast('Сначала отнеси груз', 'info', 'box'); return; } if (v.locked) { this.ui.toast(v.role === 'job' ? 'Это служебная машина' : 'Машина закрыта', 'info', 'lock'); this.audio.sfx('locked'); return; }
    const t = this.traffic.cars.find((c) => c.v === v);
    if (t) {
      if (v.body.speed > 3.2) { this.ui.toast('Слишком быстро едет', 'info', 'car'); return; } this.traffic.release(t); v.role = 'parked'; v.lights = false; this.vehicles.push(v); const d = v.door(1), p = this.peds.add(d.x + Math.cos(v.body.yaw) * 0.7, d.z - Math.sin(v.body.yaw) * 0.7, { st: 'flee', t: 8, look: this.crew.out(v) }); const n = this.city.roads.nearest(p.x, p.z, (e) => e.swR > 1); p.e = n.e; this.audio.at('scream', p.x, p.z); v.hot = true; this.thief.heat(1, 'Угон! Водитель вызвал полицию'); this.enter(v); return;
    }
    if (v.role === 'parked' && v.owned < 0 && !v.hot) { void this.thief.hotwire(v); return; }
    this.enter(v);
  }
  enter(v: Vehicle) {
    if (this.ride.on) this.ride.leave(true); const P = this.player; P.car = v; v.driver = 1; v.body.hand = false; if (v.role === 'parked' && v.owned >= 0) v.role = 'player'; this.audio.sfx('door'); this.cam.snapSoft(); P.vx = P.vz = 0; for (const [k, q] of this.parkUsed) if (q === v) { this.parkUsed.delete(k); this.parkGone.set(k, this.parkSlot()); }
    P.h.sit(v.group, v.vis.model, v.spec.cls === 'moto' ? 'moto' : 'seat'); this.crew.out(v);
    this.ui.mode('car'); if (v.fuel < 0.12) this.ui.toast('Бак почти пуст. Заправка отмечена на карте', 'info', 'fuel'); this.audio.radioOn(true); this.story.on('enter', v.spec.id);
  }
  leaveCar(force = false) { const P = this.player, v = P.car; if (!v || (P.busy && !force)) return; if (!force && this.races.active) { this.ui.toast('Идёт гонка. Сойти можно кнопкой «Сдаться»', 'info', 'flag'); return; } if (v.body.speed > 6 && !force) { this.exitTo(); P.down = 1.6; P.vx = v.body.vx * 0.5; P.vz = v.body.vz * 0.5; this.hurt(v.body.speed * 1.2, 'Прыжок на ходу'); return; } this.exitTo(); }
  private exitTo(x?: number, z?: number) {
    const P = this.player, v = P.car; if (!v) return; P.car = null; v.driver = 0; v.horn = 0; v.siren = false; this.audio.sfx('door'); this.audio.radioOn(false); P.h.root.removeFromParent(); this.gfx.scene.add(P.h.root); P.h.root.visible = true; P.h.mode = 'free'; P.h.root.rotation.set(0, 0, 0);
    let p = x === undefined ? null : { x, z: z! }; if (!p) for (const s of [1, -1]) { const d = v.door(s); if (this.city.col.free(d.x, d.z, 0.32) && Math.abs(this.city.ground.height(d.x, d.z) - v.y) < 1) { p = d; break; } } if (!p) { const b = v.body, L = v.spec.L / 2 + 0.7; p = { x: b.x - Math.sin(b.yaw) * L, z: b.z - Math.cos(b.yaw) * L }; }
    P.place(p.x, p.z, v.body.yaw, this.W); this.cam.snapSoft(); this.ui.mode('foot'); if (v === this.own) this.syncCar(); this.jobs.left(v); this.story.on('leave', v.spec.id);
  }
  forceOut() { if (this.ride?.on) this.ride.leave(true); if (this.player.car) this.exitTo(); this.player.busy = null; if (this.doing) this.endDoing(false); }

  // ── Своя машина ───────────────────────────────────────────────────────────
  styleOf(c: OwnedCar): Partial<CarStyle> { return { paint: c.paint, plate: c.plate, neon: c.neon || undefined, finish: c.fin, wrap: c.wrap, wrapCol: c.wrapC || undefined, look: { rim: c.rim, spoiler: c.spoiler, tint: c.tint / 2, livery: 'none' } }; }
  tune(b: CarBody, c: OwnedCar) { b.mAcc = 1 + c.parts.engine * 0.07; b.mTop = 1 + c.parts.gear * 0.05; b.mGrip = 1 + c.parts.grip * 0.05; b.mBrake = 1 + c.parts.brake * 0.09; }
  addVehicle(id: string, style: Partial<CarStyle>, role: Vehicle['role'], x: number, z: number, yaw: number, livery: Livery = 'none'): Vehicle { const v = new Vehicle(id, style, role, livery); if (id === 'kit' && livery === 'fire') dressEngine(this, v.vis); v.body.place(x, z, yaw, this.city.ground); this.gfx.scene.add(v.group); this.vehicles.push(v); return v; }
  dropVehicle(v: Vehicle) { if (this.player.car === v) this.exitTo(); const i = this.vehicles.indexOf(v); if (i >= 0) this.vehicles.splice(i, 1); for (const [k, q] of this.parkUsed) if (q === v) this.parkUsed.delete(k); if (this.own === v) this.own = null; v.dispose(); }
  spawnOwn(x: number, z: number, yaw: number): Vehicle | null {
    const i = this.save.active, c = this.save.cars[i]; if (!c) return null; if (this.own) this.dropVehicle(this.own); const v = this.addVehicle(c.id, this.styleOf(c), 'player', x, z, yaw); v.owned = i; v.fuel = c.fuel; v.hp = Math.max(c.hp, 1); this.tune(v.body, c); v.refreshPower(); this.own = v; return v;
  }
  /** Обновляет вид и характеристики машины после покупок. */
  refreshOwn() { const v = this.own, c = this.save.cars[this.save.active]; if (!v || !c || c.id !== v.spec.id) return; v.vis.apply({ ...v.vis.style, ...this.styleOf(c) } as CarStyle); this.tune(v.body, c); v.fuel = c.fuel; v.hp = c.hp; v.refreshPower(); }
  private callCd = 0;
  callCar(): string | null {
    if (!this.save.cars.length) return 'Своей машины пока нет'; if (this.player.car === this.own && this.own) return 'Ты уже в ней'; if (this.time < this.callCd) return `Водитель в пути, подожди ${Math.ceil(this.callCd - this.time)} с`; if (this.races.active) return 'Сейчас гонка'; const p = this.curb(this.px, this.pz, 9); if (!p) return 'Сюда не подъехать: выйди к дороге';
    this.callCd = this.time + 20; this.syncCar(); this.spawnOwn(p.x, p.z, p.yaw); this.audio.at('honk', p.x, p.z); this.way = { x: p.x, z: p.z, label: 'Твоя машина', icon: 'car', r: 5 }; return null;
  }
  /** Место у обочины рядом с точкой. */
  curb(x: number, z: number, min = 0): { x: number; z: number; yaw: number } | null {
    let best: { x: number; z: number; yaw: number } | null = null, bd = 90; for (const e of this.city.roads.edges) { if (e.type === 'highway') continue; for (let s = e.ta + 9; s < e.len - e.tb - 9; s += 5) for (const g of [1, -1] as const) { const a = s, i = e.cum.findIndex((c) => c >= a), q = e.pts[Math.max(1, i)], p = e.pts[Math.max(0, i - 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, k = a - e.cum[Math.max(0, i - 1)], o = (e.w / 2 - 1.15) * g, X = p.x + dx * k - dz * o, Z = p.z + dz * k + dx * o, d = Math.hypot(X - x, Z - z); if (d < bd && d >= min && this.city.col.free(X, Z, 1.6) && !this.vehiclesNear(X, Z, 4.6)) { bd = d; best = { x: X, z: Z, yaw: Math.atan2(dx * g, dz * g) }; } } } return best;
  }
  vehiclesNear(x: number, z: number, r: number) { return this.allCars().some((v) => Math.hypot(v.x - x, v.z - z) < r + v.spec.L * 0.3); }
  syncCar(flush = false) { const v = this.own; if (v && v.owned >= 0 && this.save.cars[v.owned]) { this.store.act({ t: 'carState', i: v.owned, fuel: v.fuel, hp: v.hp, km: this.player.car === v ? Math.min(5, this.kmAcc / 1000) : 0 }); if (this.player.car === v) this.kmAcc = 0; } if (flush) this.store.save(true); }
  /** Механик чинит на месте, но берёт дороже. */
  mechanic(): string | null { const v = this.own, c = this.save.cars[this.save.active]; if (!c) return 'Своей машины пока нет'; this.syncCar(); if (c.hp >= 100) return 'Машина целая'; const sum = repairCost(CAR_PRICE[c.id].price, c.hp); if (this.save.rub < Math.round(sum * 1.3)) { if (c.hp < 30 && this.save.rub < 600) { /* бедному игроку — подлатать бесплатно, чтобы не застрял */ if (v) { v.hp = 35; v.refreshPower(); c.hp = 35; this.store.save(); this.store.emit(); return 'Подлатали в долг до 35%'; } } return `Нужно ${this.ui.rub(Math.round(sum * 1.3))}`; } this.act({ t: 'spend', sum: Math.round(sum * 0.3), why: 'mechanic' }, true); this.act({ t: 'repair', i: this.save.active }); this.refreshOwn(); this.audio.sfx('wrench'); return null; }

  // ── Окружение игрока ──────────────────────────────────────────────────────
  private gather() {
    const B0 = this.blobs, C0 = this.carBlobs, P = this.player; B0.length = 0; C0.length = 0; const push = (v: Vehicle, tr: boolean) => { const b = v.body, q = b.circles(), s = Math.sin(b.yaw), c = Math.cos(b.yaw), sp = b.speed; for (const o of q.o) B0.push({ x: b.x + s * o, z: b.z + c * o, r: q.r, id: v.id, v: sp, vx: b.vx, vz: b.vz, tr }); C0.push({ x: b.x, z: b.z, r: 1, id: v.id, v: sp, vx: b.vx, vz: b.vz, tr }); };
    for (const v of this.vehicles) push(v, false); for (const u of this.police.units) push(u.v, false); for (const r of this.races.rivals) push(r.v, false); for (const c of this.traffic.cars) push(c.v, true);
    if (!P.car && !this.ride.on && this.city.ground.surf(P.x, P.z) === SURF.asphalt) B0.push({ x: P.x, z: P.z, r: 0.5, id: -1, v: P.speed, vx: P.vx, vz: P.vz, ped: true }); for (const p of this.peds.list) if (p.crossing || p.st === 'down' || this.city.ground.surf(p.x, p.z) === SURF.asphalt) B0.push({ x: p.x, z: p.z, r: 0.5, id: p.id, v: p.v, vx: 0, vz: 0, ped: true }); this.net.blobs(B0, C0);
  }
  private others(dt: number) {
    const me = this.player.car; for (let i = this.vehicles.length - 1; i >= 0; i--) { const v = this.vehicles[i]; if (v === me || v.driver === -9) continue; const b = v.body, d = Math.hypot(v.x - this.px, v.z - this.pz); if (b.speed > 0.03 || b.impact > 0 || !b.grounded || Math.abs(b.w) > 0.02) { b.step(dt, { ...IDLE, hand: b.speed < 2, brk: b.speed > 0.4 ? 0.35 : 0 }, this.W); const q = b.takeImpact(); if (q > 5) v.damage(q * 0.5); }
      if (v.role === 'parked' && v.owned < 0 && !v.keep && d > 190 && !this.visible(v.x, v.z, 3)) this.dropVehicle(v); }
  }
  private contacts() {
    const P = this.player, me = P.car, tr = this.traffic.cars; const bump = (c: TCar, f: number) => { if (f > 0.6) { this.traffic.shove(c, f); if (f > 7) { c.v.damage(f * 0.6); this.peds.scare(c.v.x, c.v.z, 12); } } };
    if (me) {
      for (const c of tr) { const f = collideCars(me.body, c.v.body); if (f > 0) { bump(c, Math.max(f, 1)); if (f > 6.5 && this.hitCool <= 0) { this.hitCool = 2.5; this.police.add(0.35, 'ДТП с уходом: полиция ищет тебя'); } } }
      for (const v of this.vehicles) if (v !== me) collideCars(me.body, v.body); for (const u of this.police.units) { const f = collideCars(me.body, u.v.body); if (f > 5 && this.hitCool <= 0) { this.hitCool = 2; this.police.add(0.8, 'Таран патрульной машины'); u.v.damage(f * 0.5); } } for (const r of this.races.rivals) collideCars(me.body, r.v.body);
      const b = me.body, s = Math.sin(b.yaw), c = Math.cos(b.yaw), hw = me.spec.W / 2 + 0.24, hl = me.spec.L / 2 + 0.22; if (b.speed > 0.4) for (const p of this.peds.list) { const dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7 || Math.abs(p.y - b.y) > 2) continue; const lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > hw || Math.abs(lz) > hl || p.st === 'down') continue; if (b.speed > 2.8) this.runOver(p, b); else { const g = Math.sign(lx) || 1, k = (hw - Math.abs(lx)) * g; p.x += c * k; p.z -= s * k; } }
    } else if (P.down <= 0 && !P.busy) for (const v of this.allCars()) { const b = v.body; if (b.speed < 3.4 || Math.abs(b.y - P.y) > 1.6) continue; const dx = P.x - b.x, dz = P.z - b.z; if (dx * dx + dz * dz > 36) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < v.spec.W / 2 + 0.3 && Math.abs(lz) < v.spec.L / 2 + 0.35 && (dx * b.vx + dz * b.vz) > 0) { P.down = 1.7; P.vx = b.vx * 0.7; P.vz = b.vz * 0.7; P.hold(null); this.audio.sfx('body'); this.cam.shake = 0.8; this.hurt(Math.min(60, b.speed * 3), 'Сбила машина'); } }
    for (const c of tr) if (c.st === 'shoved' || c.st === 'rejoin') { for (const o of tr) if (o !== c) { const f = collideCars(c.v.body, o.v.body); if (f > 1.2 && o.st !== 'shoved') this.traffic.shove(o, f); } for (const v of this.vehicles) if (v !== me) collideCars(c.v.body, v.body); } for (const u of this.police.units) for (const c of tr) { const f = collideCars(u.v.body, c.v.body); if (f > 0) bump(c, Math.max(1, f)); } for (const r of this.races.rivals) for (const c of tr) { const f = collideCars(r.v.body, c.v.body); if (f > 0) bump(c, Math.max(1, f)); }
  }
  private runOver(p: Ped, b: CarBody) { this.peds.knock(p, b.vx, b.vz); this.audio.at('body', p.x, p.z); this.cam.shake = Math.max(this.cam.shake, 0.4); platform.vibrate(35); b.vx *= 0.93; b.vz *= 0.93; this.peds.scare(p.x, p.z, 16); this.jobs.impact(5); this.police.add(b.speed > 9 ? 1 : 0.6, 'Сбит пешеход: полиция выехала'); if (this.police.stars === 0) this.ui.toast('Осторожнее! Пешеход цел, но злой', 'bad', 'alert'); }
  async arrested(st: number) {
    if (this.fadeP) return; this.ui.skillOff?.(); const guilty = this.thief.guilty; this.player.busy = 'arrest'; if (!this.player.car) this.player.h.mode = 'handsup'; this.audio.sfx('arrest'); if (guilty) { const car = !!this.player.car?.hot; this.races.abort(); this.ui.banner('Задержан', 'С поличным', 'shield', true); await new Promise((r) => setTimeout(r, 1500)); await this.thief.busted(st, car ? 'Взяли за рулём чужой машины' : this.save.thief.bag.length ? 'Взяли с краденым в сумке' : 'Взяли на заказе'); return; } const sum = Math.min(this.save.rub, Math.round((900 * Math.pow(st, 1.55)) / 50) * 50); this.jobs.stop('Смена окончена: задержание'); this.races.abort(); this.ui.banner('Задержан', `Штраф ${this.ui.rub(sum)}`, 'shield', true); await new Promise((r) => setTimeout(r, 1500));
    await this.fade(() => { const v = this.player.car; this.forceOut(); if (v && v !== this.own) this.dropVehicle(v); this.police.clear(true); this.act({ t: 'fine', sum, why: 'arrest' }, true); const p = this.city.poi.police; this.teleport(p.x, p.z, p.yaw); this.player.busy = null; this.player.h.mode = 'free'; }); this.ui.toast('Отпустили под честное слово. Машина на месте — вызови её с телефона', 'info', 'shield'); void this.ad();
  }
  /** Полноэкранная реклама — только в паузах, где игрок ничем не управляет. */
  async ad() { if (!platform.realAds || this.save.vip > this.store.now() || this.save.story < 4) return; this.audio.suspend(true); this.paused = true; try { await platform.interstitial(); } finally { this.paused = false; this.lastT = 0; this.audio.suspend(false); } }

  private interact() {
    if (this.ride.on) { this.prompt = null; return; } const P = this.player; let best: Interact | null = null, bs = 1e9; const inCar = !!P.car; if (!P.busy && !this.doing && !this.fadeP && P.down <= 0 && !this.races.active) for (const L of [this.extra, this.places.list]) for (const i of L) { if (inCar ? !i.car : i.foot === false) continue; const d = Math.hypot(i.x - this.px, i.z - this.pz); if (d > i.r || Math.abs(i.y - this.py) > 4 || (inCar && P.car!.body.speed > 4) || (i.on && !i.on())) continue; const s = d - (i.pr ?? 0) * 10 - (L === this.extra ? 5 : 0); if (s < bs) { bs = s; best = i; } }
    const free = !P.prop && P.h.mode !== 'carry'; // руки заняты ящиком, деталью или рукавом: не до чужих карманов и машин
    if (!inCar && !best && free && !P.busy && !this.doing && !this.fadeP && P.down <= 0 && !P.swim) best = this.thief.pocket();
    if (!inCar && !best && free && !P.busy && !this.doing && !P.swim) { const v = this.nearCar(2.1); if (v && !v.locked && v.driver !== -9) best = { x: v.x, z: v.z, y: v.y, r: 3, label: v === this.own || v.role === 'job' || v.hot ? 'Сесть' : v.role === 'parked' && v.owned < 0 ? 'Угнать' : v.role === 'traffic' ? 'Высадить' : 'Сесть', icon: 'car', run: () => this.enterAny(v) }; }
    if (!inCar && !best && !P.busy && !this.doing && !this.fadeP && P.down <= 0 && !P.swim && this.net.online) best = this.ride.near() ?? this.ride.meet();
    this.prompt = best;
  }
  /** Действие с полоской прогресса. */
  busyFor(label: string, T: number, mode: Human['mode'] = 'work', move = false): Promise<boolean> { if (this.doing) this.endDoing(false); const P = this.player; if (!P.car && mode !== 'free') P.h.mode = mode; if (!move) P.busy = 'do'; return new Promise((ok) => { this.doing = { t: 0, T, label, ok, move, x: this.px, z: this.pz }; }); }
  /** Прерывает начатое действие. */
  cancel() { if (this.doing) this.endDoing(false); }
  private endDoing(v: boolean) { const d = this.doing; if (!d) return; this.doing = null; this.doingK = 0; const P = this.player; if (P.busy === 'do') P.busy = null; if (!P.car && P.h.mode === 'work') P.h.mode = P.prop ? 'carry' : 'free'; this.ui.progress(0, ''); d.ok(v); }
  private progress(dt: number) { const d = this.doing; if (!d) return; d.t += dt; this.ui.progress(clamp(d.t / d.T, 0.001, 1), d.label); if (this.player.down > 0) { this.endDoing(false); return; } if (d.t >= d.T) this.endDoing(true); }

  private parked(dt: number, first = false) {
    if ((this.parkT -= dt) > 0 && !first) return; this.parkT = 0.35; const n = this.vehicles.filter((v) => v.role === 'parked').length, max = { low: 5, medium: 11, high: 16, ultra: 22 }[this.gfx.quality]; if (n >= max) return;
    // место, модель и цвет зависят только от часов сервера, поэтому друзья видят на стоянке одни и те же машины
    const L = this.city.parking, slot = this.parkSlot(); let at = -1, bd = 150; for (let i = 0; i < L.length; i++) { const s = L[i], dx = s.x - this.px, dz = s.z - this.pz; if (Math.abs(dx) > bd || Math.abs(dz) > bd || this.parkUsed.has(i) || this.parkGone.get(i) === slot) continue; const d = Math.hypot(dx, dz); if (d >= bd || d < (first ? 9 : 40) || this.parkSeed(i, slot) % 10 > 5 || (!first && d < 110 && this.visible(s.x, s.z, 3)) || this.vehiclesNear(s.x, s.z, 4)) continue; bd = d; at = i; }
    if (at < 0) return; const s = L[at], h = this.parkSeed(at, slot), r = rng(h), id = PARKED[(h >>> 5) % PARKED.length], v = this.addVehicle(id, citizen(id, 'none', r), 'parked', s.x, s.z, s.yaw + ((at * 3) % 2 ? Math.PI : 0)); v.fuel = 0.3 + r() * 0.6; v.dirt = r() * 0.6; this.parkUsed.set(at, v);
  }
  private parkSlot() { return Math.floor(this.store.now() / 1200000); }
  private parkSeed(i: number, slot: number) { let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(slot, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; }
  private world(dt: number) {
    const E = this.gfx.env, d = wrapPi(((this.clockHour() + this.hour0 - E.hour) / 24) * Math.PI * 2); if (this.save.made && this.save.story > 3) E.hour = (E.hour + clamp((d / (Math.PI * 2)) * 24, -1, 1) * dt * 0.4 + 24) % 24;
    if (this.save.made && this.save.story > 3) { const w = this.net.social.sky(this.store.now()); if (w !== E.weather) E.setWeather(w, false); }
    E.update(dt, this.cam.cam, false); this.W.wet = E.wet; this.gfx.animate(dt, this.time, this.fx, this.cam.cam.position.x, this.cam.cam.position.z);
    // метка цели
    const G = this.goal, m = this.marker; if (G && !G.far) { const y = this.city.ground.height(G.x, G.z); m.set(G.x, y, G.z, G.r ?? 2.2, 1.9); m.color(G.color ?? '#ff5a3c'); } else m.hide(); if (this.way && Math.hypot(this.way.x - this.px, this.way.z - this.pz) < (this.way.r ?? 14)) this.way = null;
    if ((this.saveT += dt) > 12) { this.saveT = 0; if (this.player.car === this.own) this.syncCar(); }
  }
  private sync(dt: number) {
    const night = U.uNight.value, C = this.cam.cam.position, fx = this.fx, me = this.player.car, S = this.gfx.q.shadow > 0; fx.beginBlobs(); if (this.gfx.lamps) { this.gfx.lamps.begin(); for (const f of this.glows) f(this.gfx.lamps); } const show = (v: Vehicle, brake: boolean) => {
      const d = Math.hypot(v.x - C.x, v.z - C.z), vis = d < this.gfx.q.far * 0.55 && (d < 14 || this.visible(v.x, v.z, 5)); v.group.visible = vis && !v.hidden; if (v.hidden) return; v.sync(dt, d, night, brake); if (this.gfx.lamps && d < 105) v.shine(this.gfx.lamps, night, brake, this.time); if (vis && d < 75) fx.shadow(v.x, v.y, v.z, v.spec.W * (v.spec.cls === 'moto' ? 0.4 : 0.6), v.spec.L * 0.55, v.body.yaw, v.body.pitch, v.body.roll); if (vis && d < 90 && v.vis.style.neon && v.body.grounded) fx.under(v.x, v.y, v.z, v.spec.W, v.spec.L, v.body.yaw, v.body.pitch, v.body.roll, v.vis.style.neon, 0.16 + 0.84 * night);
      const b = v.body; if (d < 85 && b.grounded && !b.sunk) { const back = v.spec.wb / 2, s = Math.sin(b.yaw), c = Math.cos(b.yaw), loose = b.surf === SURF.sand || b.surf === SURF.dirt || b.surf === SURF.grass, pav = b.surf === SURF.asphalt || b.surf === SURF.concrete || b.surf === SURF.walk || b.surf === SURF.wood; for (const g of [1, -1]) { const x = b.x - s * back + c * v.spec.W * 0.4 * g, z = b.z - c * back - s * v.spec.W * 0.4 * g, k = v.id * 2 + (g > 0 ? 1 : 0); if (b.slip > 0.3 && pav) { fx.skid(k, x, this.city.ground.height(x, z), z, v.spec.tw * 1.05, Math.min(0.62, b.slip * 0.7)); if (Math.random() < b.slip * dt * 26) { if (this.W.wet > 0.5) fx.splash(x, b.y + 0.05, z, 1); else fx.smoke(x, b.y + 0.15, z, b.slip); } } else fx.endSkid(k); if (loose && b.speed > 5 && Math.random() < dt * b.speed * 1.1) fx.dust(x, b.y + 0.1, z, 0.8, b.surf === SURF.grass ? [0.45, 0.42, 0.28] : [0.76, 0.64, 0.45]); } } if (v.hp < 32 && d < 90 && Math.random() < dt * (v.hp < 5 ? 14 : 5)) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), f = v.spec.L * 0.36; fx.smoke(b.x + s * f, b.y + v.spec.belt, b.z + c * f, 1, v.hp < 12); }
    };
    for (const v of this.vehicles) show(v, v === me ? v.body.braking || this.lastDrive.hand : v.role === 'remote' && v.body.braking); for (const c of this.traffic.cars) { show(c.v, c.v.body.braking || c.sp < 0.3); if (c.rider) { c.rider.lean = -c.v.body.bodyRoll; c.rider.update(dt, 0); } } for (const u of this.police.units) show(u.v, u.v.body.braking); for (const r of this.races.rivals) show(r.v, r.v.body.braking);
    if (me) { const h = this.player.h; h.lean = me.spec.cls === 'moto' ? -me.body.bodyRoll * 0.3 : 0; h.headYaw = damp(h.headYaw, clamp(me.body.steer * 0.9, -0.5, 0.5), 6, dt); h.root.visible = this.cam.mode !== 2 || !!this.cam.cine; h.update(dt, 0); } else this.player.h.headYaw = 0;
    this.crewCars.length = 0; for (const c of this.traffic.cars) this.crewCars.push(c.v); for (const u of this.police.units) if (!u.off) this.crewCars.push(u.v); for (const r of this.races.rivals) this.crewCars.push(r.v); for (const v of this.vehicles) if (v.driver === -9 && (v.role === 'job' || v.manned)) this.crewCars.push(v); this.crew.update(dt, this.crewCars, C.x, C.z);
    if (!me && !this.ride.on) { const P = this.player, gy = this.city.ground.height(P.x, P.z); if (!P.swim && P.h.root.visible) fx.shadow(P.x, gy, P.z, 0.38, 0.38); } for (const p of this.peds.list) { const d = Math.hypot(p.x - C.x, p.z - C.z); p.h.root.visible = d < 12 || this.visible(p.x, p.z, 1.5); if (d < 45 && p.h.root.visible) fx.shadow(p.x, p.y, p.z, 0.36, 0.36); } fx.endBlobs(S ? 0.76 : 0.74);
  }
  // ── Помощники ─────────────────────────────────────────────────────────────
  visible(x: number, z: number, r: number) { const p = this.cam.cam.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < r + 3) return true; const f = this.cam.cam.getWorldDirection(TV), a = Math.atan2(f.x, f.z), h = Math.atan(Math.tan((this.cam.cam.fov * Math.PI) / 360) * this.cam.cam.aspect) + r / d + 0.06; return Math.abs(wrapPi(Math.atan2(dx, dz) - a)) < h; }
  act(a: Action, silent = false): Result { const r = this.store.act(a); if (!r.ok) { if (r.err && !silent) { this.ui.toast(r.err, 'bad', 'alert'); this.audio.sfx('deny'); } return r; } this.ui.result(a, r, silent); return r; }
  fade(f: () => void): Promise<void> { const p = (async () => { await this.ui.fade(1); f(); this.cam.cine = null; this.cam.snap(); await new Promise((r) => setTimeout(r, 160)); await this.ui.fade(0); })(); this.fadeP = p.finally(() => { this.fadeP = null; }); return this.fadeP; }
  get fading() { return !!this.fadeP; }
  teleport(x: number, z: number, yaw = 0) { const P = this.player; this.forceOut(); P.hold(null); P.place(x, z, yaw, this.W); this.cam.yaw = yaw; this.cam.pitch = 0.18; this.cam.snap(); this.cam.cam.position.set(x - Math.sin(yaw) * 5, this.py + 2.4, z - Math.cos(yaw) * 5); this.settle(yaw); }
  /** Населяет улицу вокруг игрока сразу: прохожие, поток машин и стоянки. */
  settle(yaw: number) {
    const h = this.gfx.env.hour; this.peds.clear(); this.peds.fill(this.px, this.pz, yaw, h, this.gfx.env.wet); if (!this.ride.on) this.traffic.fill(this.px, this.pz, h); for (let i = 0; i < 24; i++) this.parked(0, true);
  }
  setLook(l: Look) { this.player.h.setLook(l); }
  /** Попутная точка на карте. */
  waypoint(x: number, z: number, label: string, icon = 'pin') { this.way = { x, z, label, icon, r: 12 }; this.audio.sfx('click'); }
  distTo(x: number, z: number) { return Math.hypot(x - this.px, z - this.pz); }
  attachProp(o: THREE.Object3D) { this.player.h.attach(B.handR, o); }
  /** Снимок экрана с подписью города — для фоторежима. */
  snapshot(): string {
    this.gfx.r.render(this.gfx.scene, this.cam.cam); const d = this.gfx.r.domElement, w = 1280, h = Math.round((d.height / d.width) * w), H = Math.min(h, 1600), c = document.createElement('canvas'); c.width = w; c.height = H + 84; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.fillStyle = '#0b2630'; x.fillRect(0, 0, c.width, c.height); const s = Math.max(w / d.width, H / d.height); x.drawImage(d, (w - d.width * s) / 2, (H - d.height * s) / 2, d.width * s, d.height * s);
    x.fillStyle = '#f7fbf8'; x.textBaseline = 'middle'; x.font = "800 34px Unbounded, sans-serif"; x.fillText('ПРИБОЙ', 32, H + 43); const n = x.measureText('ПРИБОЙ').width; x.font = "600 24px 'Golos Text', sans-serif"; x.fillStyle = '#a9c4c8'; x.fillText(`${this.ui.district()}, ${this.save.name}`, 32 + n + 26, H + 44); x.fillStyle = '#ff5a3c'; x.fillRect(0, H, w, 5); return c.toDataURL('image/jpeg', 0.88);
  }
  damp = damp;
}
const TV = new THREE.Vector3();
