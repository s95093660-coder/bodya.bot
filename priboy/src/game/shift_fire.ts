// Смена пожарного: вызов, гонка с сиреной, рукав от машины и настоящая борьба с огнём.
import * as THREE from 'three';
import { clamp, clamp01, damp, dampAngle, dist } from '../core/math';
import { rankOf } from '../../shared/catalog';
import { SURF, WATER_Y } from '../world/ground';
import { Blaze, Hose, Jet, nozzle, SCENES, type Scene } from './blaze';
import { citizen } from './fleet';
import type { Addr, Jobs, Run } from './jobs';
import type { Ped } from './peds';
import { prop, scrap } from './stage';
import type { Vehicle } from './vehicle';

const any = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
const CHEER = ['Ура! Потушили!', 'Вот это напор!', 'Молодцы, быстро приехали!', 'А можно на машине посидеть?', 'Настоящий герой!'];

export function fire(J: Jobs): Run {
  const g = J.g, P = g.player, van = J.vehicle('kit', 'fireSpawn', 'fire', '#c9291c', undefined, true); van.siren = true; van.body.mAcc = 1.75; van.body.mTop = 1.15; van.body.mGrip = 1.12;
  let st: 'go' | 'hose' | 'fight' | 'back' = 'go', A: Addr = J.addr[0], bz: Blaze | null = null, wreck: Vehicle | null = null, t = 0, T = 1, D = 0, ka = 1, dead = false, hose: Hose | null = null, gun: THREE.Mesh | null = null, wait = 0, burn = 0, tight = 0, cool = 0, last: Scene | null = null, dry = 0; const crowd: Ped[] = [], old: { b: Blaze; v: Vehicle | null; t: number }[] = [], jet = new Jet(g), aim = new THREE.Vector3(), from = new THREE.Vector3(), want = new THREE.Vector3();
  /** Свободная ровная площадка у тротуара. */
  const site = (a: Addr, r: number): { x: number; z: number; yaw: number } | null => { const G = g.city.ground, dx = a.x - a.rx, dz = a.z - a.rz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (let d = r * 0.4; d < 15; d += 1) for (const o of [0, 4, -4, 8, -8]) { const x = a.x + ux * d + uz * o, z = a.z + uz * d - ux * o, y = G.height(x, z), s = G.surf(x, z); if (y < WATER_Y + 0.5 || s === SURF.asphalt || s === SURF.rail || !g.city.col.free(x, z, r + 0.3)) continue; let ok = g.city.col.ray(a.rx, y + 1.1, a.rz, x, y + 0.7, z) >= 1 && g.city.col.ray(a.x, y + 0.6, a.z, x, y + 0.5, z) >= 1; for (let i = 0; i < 8 && ok; i++) { const q = i * 0.785; if (Math.abs(G.height(x + Math.cos(q) * r, z + Math.sin(q) * r) - y) > 0.32) ok = false; } if (ok && !g.vehiclesNear(x, z, r)) return { x, z, yaw: Math.atan2(-ux, -uz) }; } return null; };
  const people = (b: Blaze) => { const n = 4 + ((Math.random() * 3) | 0), a0 = Math.atan2(A.rx - b.x, A.rz - b.z); for (let i = 0, k = 0; i < 40 && k < n; i++) { const a = a0 + (Math.random() - 0.5) * 3, d = 8.5 + Math.random() * 5, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (!g.city.col.free(x, z, 0.5) || g.city.ground.surf(x, z) === SURF.asphalt || crowd.some((p) => dist(p.x, p.z, x, z) < 0.9)) continue; const m = any(['phone', 'phone', 'wave', 'free', 'talk'] as const), p = g.peds.add(x, z, { st: 'idle', mode: m, t: 1e9, yaw: Math.atan2(b.x - x, b.z - z) }); p.h.mode = m; crowd.push(p); k++; } };
  const clearCrowd = () => { for (const p of crowd) if (g.peds.list.includes(p)) { p.t = 4 + Math.random() * 8; p.mode = p.h.mode = 'free'; } crowd.length = 0; };
  const call = () => {
    if (bz) old.push({ b: bz, v: wreck, t: 0 }); bz = null; wreck = null; clearCrowd(); const r = rankOf(g.save.jobs.fire?.xp ?? 0); let pool = SCENES.filter((s) => s.rank <= r && s !== last); if (!pool.length) pool = SCENES.filter((s) => s.rank <= r); const S = SCENES.find((s) => s.kind === J.force) ?? any(pool); last = S; let q: { x: number; z: number; yaw: number } | null = null, y: number | undefined;
    for (let i = 0; i < 90 && !q; i++) { A = J.far(i < 60 ? 260 : 160, 1150); if (g.visible(A.rx, A.rz, 8) && g.distTo(A.rx, A.rz) < 220) continue; if (S.kind === 'car') { const c = g.curb(A.x, A.z); if (c && dist(c.x, c.z, A.x, A.z) < 14 && !g.vehiclesNear(c.x, c.z, 5)) q = c; } else q = site(A, S.r); } if (!q) { q = { x: A.x, z: A.z, yaw: 0 }; }
    if (S.kind === 'car') { const id = any(['nerpa', 'volna', 'nord']); wreck = g.addVehicle(id, citizen(id), 'job', q.x, q.z, q.yaw); wreck.locked = true; wreck.dirt = 1; wreck.hp = 0; wreck.refreshPower(); y = wreck.y; }
    bz = new Blaze(g, S, q.x, q.z, q.yaw, y); D = dist(q.x, q.z, g.px, g.pz); T = J.road(A.rx, A.rz) / 11 + 16; t = 0; st = 'go'; people(bz); g.audio.sfx('radio'); g.ui.say('Капитан Огнев', S.call, '#ff7a4d'); g.ui.toast(`Вызов: ${S.title.toLowerCase()}. ${A.name}`, 'info', 'flame');
  };
  /** Выход рукава на корме машины. */
  const outlet = (): [number, number, number] => { const b = van.body, s = Math.sin(b.yaw), c = Math.cos(b.yaw), o = -4.62, q = -0.5; return [b.x + s * o + c * q, b.y + 1.78, b.z + c * o - s * q]; };
  const take = () => { if (st !== 'hose' || P.busy) return; gun = prop(g, nozzle); P.hold(gun); const o = outlet(); hose = new Hose(g, o, [P.x, P.y + 1, P.z]); st = 'fight'; van.locked = true; g.audio.at('open', o[0], o[2]); g.audio.sfx('pick'); aim.set(P.x + Math.sin(P.yaw) * 6, P.y, P.z + Math.cos(P.yaw) * 6); };
  const drop = () => { P.hold(null); scrap(gun); gun = null; hose?.dispose(); hose = null; van.locked = false; g.ui.grip(null); g.audio.jet = 0; };
  const win = () => {
    const b = bz!, q = clamp(0.45 * ka + 0.55 * (1 - b.damage), 0, 1); st = 'back'; wait = 2.4; g.audio.sfx('win'); for (const p of crowd) { p.mode = p.h.mode = 'cheer'; } g.ui.say(any(['Прохожий', 'Соседка', 'Мальчишка']), any(CHEER), '#ffc44d'); J.pay(q, D, q > 0.85 ? 'Образцово потушено' : 'Пожар потушен', `${b.s.title}, ${A.name}`);
  };
  call();
  return {
    stop: () => { dead = true; drop(); jet.dispose(); clearCrowd(); if (bz) bz.dispose(); if (wreck) g.dropVehicle(wreck); for (const o of old) { o.b.dispose(); if (o.v) g.dropVehicle(o.v); } old.length = 0; bz = null; g.audio.burn.k = 0; },
    update: (dt) => {
      if (dead || !bz) return; const b = bz, C = g.audio.burn; t += dt; g.immune = van.siren && P.car === van; g.extra = g.extra.filter((x) => x.pr !== 99); const far = dist(b.x, b.z, g.px, g.pz), vd = dist(b.x, b.z, van.x, van.z), meter = { k: b.heat, label: 'Огонь' };
      for (let i = old.length - 1; i >= 0; i--) { const o = old[i]; o.t += dt; o.b.update(dt); if (o.t > 14 && dist(o.b.x, o.b.z, g.px, g.pz) > 130 && !g.visible(o.b.x, o.b.z, 6)) { o.b.dispose(); if (o.v) g.dropVehicle(o.v); old.splice(i, 1); } }
      let wet: THREE.Vector3 | null = null;
      if (st === 'go') {
        g.goal = { x: A.rx, z: A.rz, label: 'Пожар', icon: 'flame', r: 6, color: '#ff5a3c' }; g.ui.objective({ icon: 'flame', title: b.s.title, sub: A.name, timer: Math.max(0, T * 1.9 - t), meter }); if (t > T * 1.9 + 4) { g.ui.toast('Вызов забрал соседний караул. Держи следующий', 'bad', 'flame'); call(); return; }
        if (vd < 23 && van.body.speed < 1.6) { st = 'hose'; ka = clamp(1.32 - (t / T) * 0.62, 0, 1); g.audio.sfx('check'); }
      } else if (st === 'hose') {
        const o = outlet(), s = Math.sin(van.body.yaw), c = Math.cos(van.body.yaw), x = o[0] - s * 0.95, z = o[2] - c * 0.95; if (vd > 27) { st = 'go'; } g.goal = { x, z, label: 'Рукав', icon: 'drop', r: 0.8, color: '#57c7ff' }; g.ui.objective({ icon: 'drop', title: P.car ? 'Выходи из машины' : 'Возьми рукав', sub: 'Катушка с рукавом сзади', meter }); if (!P.car) g.extra.push({ x, z, y: van.y, r: 2, label: 'Взять рукав', icon: 'drop', run: take, pr: 99 });
      } else if (st === 'fight') {
        const I = g.input; if (!P.prop && gun && P.down <= 0 && !P.swim) P.hold(gun); const on = P.prop === gun && P.down <= 0 && (I.down('use') || I.down('jump') || g.ui.gripped); g.goal = far > 16 ? { x: b.x, z: b.z, label: 'Огонь', icon: 'flame', r: 3.5, color: '#ff5a3c' } : null; g.ui.grip({ icon: 'drop', label: 'Вода', color: '#57c7ff' });
        const f = b.aim(P.x, P.z, g.cam.yaw, 17.5), yaw = f ? Math.atan2(f.x - P.x, f.z - P.z) : g.cam.yaw; if (f) want.set(f.x, f.y + f.r * 0.25, f.z); else want.set(P.x + Math.sin(yaw) * 10, g.city.ground.height(P.x + Math.sin(yaw) * 10, P.z + Math.cos(yaw) * 10) + 0.1, P.z + Math.cos(yaw) * 10); for (const k of ['x', 'y', 'z'] as const) aim[k] = damp(aim[k], want[k], 7, dt); if (on || P.speed < 0.3) P.yaw = dampAngle(P.yaw, yaw, on ? 14 : 6, dt); P.sync();
        if (gun) { gun.rotation.set(-jet.pitch * 0.7, 0, 0); gun.updateWorldMatrix(true, false); from.set(0, 0, 0.42).applyMatrix4(gun.matrixWorld); if (from.y > P.y + 2.2 || dist(from.x, from.z, P.x, P.z) > 2) from.set(P.x + Math.sin(P.yaw) * 0.8, P.y + 1.1, P.z + Math.cos(P.yaw) * 0.8); }
        if (jet.update(dt, on, from, aim)) wet = aim; g.audio.jet = damp(g.audio.jet, on ? 1 : 0, 10, dt); if (on) { dry = 0; if (Math.random() < dt * 20) P.x -= Math.sin(P.yaw) * 0.004; } else dry += dt;
        // длина рукава не бесконечна
        const o = outlet(), dx = P.x - o[0], dz = P.z - o[2], l = Math.hypot(dx, dz); tight = Math.max(0, tight - dt); if (l > Hose.MAX - 1.5) { const k = (Hose.MAX - 1.5) / l; P.x = o[0] + dx * k; P.z = o[2] + dz * k; P.sync(); if (!tight) { tight = 6; g.ui.toast('Рукав натянулся. Подгони машину ближе к огню', 'info', 'drop'); } }
        if (hose) { const w = gun ? new THREE.Vector3(0, 0, -0.3).applyMatrix4(gun.matrixWorld) : from; hose.update(dt, o, [w.x, w.y, w.z]); }
        const nr = b.near(P.x, P.z); if (nr < 1.35) { if ((burn -= dt) < 0) { burn = 0.9; g.hurt(6, 'Ожог'); g.ui.toast('Горячо! Держись подальше от огня', 'bad', 'flame'); } } else burn = Math.max(0, burn - dt * 0.3);
        g.ui.objective({ icon: 'flame', title: b.heat > 0.02 ? 'Сбей пламя' : 'Проверь, не тлеет ли', sub: far > 17 ? 'Подойди ближе: вода бьёт на 17 метров' : g.input.touch ? 'Смотри на огонь и держи «Вода»' : 'Смотри на огонь и держи E или пробел', meter }); if (!P.car && l < 2.6 && vd > 20) g.extra.push({ x: o[0], z: o[2], y: van.y, r: 2.2, label: 'Убрать рукав', icon: 'drop', run: () => { drop(); st = 'hose'; }, pr: 99 });
        if (b.done) { cool += dt; if (cool > 0.9) { cool = 0; win(); } } else cool = 0; if (b.damage >= 1 && st === 'fight') { for (const p of b.pts) p.hp = 0; g.ui.toast('Сгорело почти всё. В следующий раз быстрее!', 'bad', 'flame'); win(); }
      } else {
        wait -= dt; g.ui.grip(null); g.audio.jet = damp(g.audio.jet, 0, 10, dt); jet.update(dt, false, from, aim); const o = outlet(); if (hose && gun) { const w = new THREE.Vector3(0, 0, -0.3).applyMatrix4(gun.matrixWorld); hose.update(dt, o, [w.x, w.y, w.z]); } const s = Math.sin(van.body.yaw), c = Math.cos(van.body.yaw), x = o[0] - s * 0.95, z = o[2] - c * 0.95;
        if (gun) { g.goal = { x, z, label: 'Машина', icon: 'drop', r: 0.8, color: '#57c7ff' }; g.ui.objective({ icon: 'check', title: 'Готово! Смотай рукав', sub: 'Вернись к машине' }); g.extra.push({ x, z, y: van.y, r: 2.4, label: 'Смотать рукав', icon: 'drop', run: () => { void g.busyFor('Сматываешь рукав', 1.2).then((ok) => { if (ok && !dead) { drop(); g.audio.sfx('close'); } }); }, pr: 99 }); }
        else { const w = van.door(1); g.goal = P.car === van ? null : { x: w.x, z: w.z, label: 'Машина', icon: 'car', r: 2.4 }; g.ui.objective({ icon: 'car', title: 'Садись в машину', sub: 'Диспетчер готовит новый вызов' }); if (P.car === van && wait <= 0) call(); }
      }
      b.update(dt, wet, st === 'go' ? clamp(t / T, 0.25, 1) : 1); C.k = damp(C.k, clamp01(b.heat * 1.5), 5, dt); C.x = b.x; C.z = b.z; if (st !== 'fight' && st !== 'back') { jet.update(dt, false, from, aim); g.audio.jet = 0; }
    },
  };
}
