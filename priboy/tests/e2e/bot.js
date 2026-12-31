// Автопилот для проверок: сам ходит, водит, работает, гоняет и проходит сюжет.
// Работает внутри страницы игры, открытой с параметром ?dbg. Время идёт быстрее настоящего.
(() => {
  const g = dbg.g, I = g.input, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const D = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const B = (window.BOT = { sim: 0, log: [], trace: false, crashes: 0, repaths: 0, tows: 0 });
  const t0 = Date.now(), clock = g.store.now.bind(g.store); g.store.now = () => (B.real ? clock() : t0 + B.sim * 1000);
  /** Онлайн-режим: время идёт как настоящее, иначе сервер справедливо не поверит скорости. */
  B.live = () => { B.real = performance.now() - B.sim * 1000; };
  B.say = (...a) => { const s = `[${(B.sim / 60).toFixed(1)} мин | ${Math.round(g.save.rub)} ₽ | ур. ${BOT.lvl()}] ` + a.join(' '); B.log.push(s); console.log(s); };
  // журнал сообщений игры и мест, где машина застряла
  B.msgs = []; { const T = g.ui.toast.bind(g.ui); g.ui.toast = (t, k, i) => { B.msgs.push(t); if (B.trace || k === 'bad') B.say('· ' + t); T(t, k, i); }; }
  B.jams = []; let jam = 0; const jams = (dt) => { const v = g.player.car; if (!v || g.player.busy || v.body.speed > 0.6) { jam = 0; return; } if ((jam += dt) > 12) { jam = 0; let near = null, d = 1e9; const s = Math.sin(v.body.yaw), c = Math.cos(v.body.yaw); for (const o of g.allCars()) { if (o === v) continue; const dx = o.x - v.x, dz = o.z - v.z, f = dx * s + dz * c, l = dx * c - dz * s; if (f > 0 && Math.abs(l) < 2.4 && f < d) { d = f; near = o; } } const t = near && g.traffic.cars.find((q) => q.v === near), G = g.goal; const m = `ЗАТОР ${v.x | 0},${v.z | 0} курс ${(v.body.yaw * 57.3) | 0}° впереди ${near ? `${near.spec.id}/${near.role} ${d.toFixed(0)} м ${t ? t.st + ' v' + t.sp.toFixed(1) + ' ждёт ' + t.blocked.toFixed(0) : ''}` : 'пусто'}${G ? ` цель ${G.label} ${D(G.x - v.x, G.z - v.z) | 0} м` : ''} газ ${I.vThr.toFixed(1)} тормоз ${I.vBrk.toFixed(1)} рядом ${g.allCars().filter((o) => o !== v && D(o.x - v.x, o.z - v.z) < 7).map((o) => `${o.spec.id}/${o.role} ${(o.x - v.x).toFixed(1)},${(o.z - v.z).toFixed(1)}`).join('; ') || 'никого'} hp${v.hp | 0} топливо${v.fuel.toFixed(2)} мощн${v.body.power} земля${v.body.grounded} y${v.body.y.toFixed(1)}/${g.city.ground.height(v.x, v.z).toFixed(1)}`; B.jams.push(m); B.onJam?.(v); if (B.trace) B.say(m); } };
  B.lvl = () => { let n = +document.querySelector('[data-r=lvlN]')?.textContent || 1; return n; };

  // ── Путь пешком: A* по метровой сетке ───────────────────────────────────
  const foot = new Map(), wide = new Map(), key = (i, j) => (i + 2000) * 4096 + (j + 2000); let cells = foot, rad = 0.36;
  const cell = (i, j) => { const k = key(i, j); let c = cells.get(k); if (c === undefined) { const y = g.city.ground.height(i, j); c = y > -0.5 && g.city.col.free(i, j, rad, y) ? y : null; cells.set(k, c); } return c; };
  B.path = (ax, az, bx, bz, r = 1.5, car = false) => { cells = car ? wide : foot; rad = car ? 1.25 : 0.36; try { return find(ax, az, bx, bz, r); } finally { cells = foot; rad = 0.36; } };
  const find = (ax, az, bx, bz, r) => {
    const si = Math.round(ax), sj = Math.round(az), ti = Math.round(bx), tj = Math.round(bz), open = [], G = new Map(), from = new Map(); let n = 0;
    const push = (f, i, j) => { let k = open.length; open.push([f, i, j]); while (k > 0) { const p = (k - 1) >> 1; if (open[p][0] <= open[k][0]) break; [open[p], open[k]] = [open[k], open[p]]; k = p; } };
    const pop = () => { const a = open[0], z = open.pop(); if (open.length) { open[0] = z; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, q = l + 1; if (l < open.length && open[l][0] < open[m][0]) m = l; if (q < open.length && open[q][0] < open[m][0]) m = q; if (m === k) break; [open[m], open[k]] = [open[k], open[m]]; k = m; } } return a; };
    G.set(key(si, sj), 0); push(D(ti - si, tj - sj), si, sj); let end = null;
    while (open.length && n++ < 400000) { const [, i, j] = pop(), k = key(i, j), c0 = G.get(k); if (D(i - bx, j - bz) <= Math.max(r, 0.8)) { end = [i, j]; break; } const y = cell(i, j) ?? g.city.ground.height(i, j); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const y1 = cell(i + a, j + b); if (y1 === null || Math.abs(y1 - y) > 0.55) continue; if (a && b && (cell(i + a, j) === null || cell(i, j + b) === null)) continue; const c = c0 + (a && b ? 1.414 : 1) , q = key(i + a, j + b); if (c < (G.get(q) ?? 1e9)) { G.set(q, c); from.set(q, [i, j]); push(c + D(i + a - ti, j + b - tj), i + a, j + b); } } }
    if (!end) return null; const out = [{ x: bx, z: bz }]; let [i, j] = end; while (from.has(key(i, j))) { out.push({ x: i, z: j }); [i, j] = from.get(key(i, j)); } out.reverse(); return out;
  };

  // ── Органы управления ───────────────────────────────────────────────────
  let tgt = null, way = null, wi = 0, stuck = 0, last = { x: 0, z: 0 }, drv = null, ghost = 0;
  const idle = () => { I.joyX = I.joyY = I.vSteer = I.vThr = I.vBrk = 0; I.vHand = false; };
  B.idle = idle;
  function walk(dt, x, z, r) {
    const P = g.player; idle(); I.touch = true; if (P.busy || P.down > 0 || !I) return; const d = D(x - P.x, z - P.z); if (d < r) return;
    if (!way || way.car || D(tgt.x - x, tgt.z - z) > 1) { tgt = { x, z }; way = { p: B.path(P.x, P.z, x, z, Math.max(0.9, r * 0.6)), car: false }; wi = 0; stuck = 0; if (!way.p) { B.say(`НЕТ ПЕШЕГО ПУТИ из ${P.x | 0},${P.z | 0} в ${x | 0},${z | 0}`); way.p = [{ x, z }]; } }
    const W = way.p; while (wi < W.length - 1 && D(W[wi].x - P.x, W[wi].z - P.z) < 1.1) wi++; const q = W[wi]; let dx = q.x - P.x, dz = q.z - P.z; const l = D(dx, dz) || 1; dx /= l; dz /= l;
    // обходим машины и людей
    for (const v of g.allCars()) { const a = P.x + dx * 1.6 - v.x, b = P.z + dz * 1.6 - v.z, S = Math.sin(v.body.yaw), C = Math.cos(v.body.yaw), box = (X, Z, m) => Math.abs(X * C - Z * S) < v.spec.W / 2 + m && Math.abs(X * S + Z * C) < v.spec.L / 2 + m; if (box(a, b, 0.7) && !box(x - v.x, z - v.z, 1.3)) { const s = Math.sign(dx * (v.z - P.z) - dz * (v.x - P.x)) || 1; const nx = dz * s, nz = -dx * s; dx = dx * 0.3 + nx; dz = dz * 0.3 + nz; break; } }
    const cy = g.cam.yaw, s = Math.sin(cy), c = Math.cos(cy); I.joyX = -c * dx + s * dz; I.joyY = s * dx + c * dz;
    if ((stuck += dt) > 1.5) { if (D(P.x - last.x, P.z - last.z) < 0.6) { B.repaths++; way = null; I.tap('jump'); } last = { x: P.x, z: P.z }; stuck = 0; }
  }
  function ride(dt, x, z, r, fast = 1) {
    const v = g.player.car, b = v.body; idle(); I.steerSmooth = false; if (g.player.busy) return; const d = D(x - b.x, z - b.z);
    if (d < r * 0.75) { I.vBrk = b.vf > 0.25 ? 0.9 : 0; I.vHand = b.speed < 1; return; }
    // минуту топчемся на пятачке (кружим во дворе): человек бы вырулил, автопилота ставим на дорогу
    if (!B.spot || D(b.x - B.spot.x, b.z - B.spot.z) > 16) B.spot = { x: b.x, z: b.z, t: 0 }; else if ((B.spot.t += dt) > 60) { const c = g.curb(b.x, b.z, 4); B.spot = null; if (c) { B.tows++; B.say(`ЭВАКУАТОР с ${b.x | 0},${b.z | 0} топливо ${v.fuel.toFixed(2)} hp ${v.hp | 0} рядом ${g.allCars().filter((o) => o !== v && D(o.x - v.x, o.z - v.z) < 12).map((o) => `${o.spec.id}/${o.role} ${(o.x - v.x).toFixed(1)},${(o.z - v.z).toFixed(1)}`).join("; ")} путь ${way?.p.slice(0, 4).map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(" ")}`); b.x = c.x; b.z = c.z; b.yaw = c.yaw; b.y = g.city.ground.height(c.x, c.z) + 0.4; b.vx = b.vz = b.vy = 0; way = null; return; } }
    if (!way || !way.car || D(tgt.x - x, tgt.z - z) > 1.5) { tgt = { x, z }; const G = g.goal && D(g.goal.x - x, g.goal.z - z) < 2 ? g.goal : null, rt = g.city.roads.route(b.x, b.z, x, z, { yaw: b.yaw, dir: G?.dir }), p = dbg.lanePath(g.city.roads, rt); if (D(p[p.length - 1].x - x, p[p.length - 1].z - z) > 2) p.push({ x, z }); { const nr = g.city.roads.nearest(b.x, b.z); if (nr.d > nr.e.w / 2 + 3 && g.city.col.ray(b.x, b.y + 0.8, b.z, p[0].x, b.y + 0.8, p[0].z) < 1) { const q = B.path(b.x, b.z, p[0].x, p[0].z, 5, true); if (q) p.unshift(...q.filter((_, i) => i % 3 === 0)); } } way = { p, car: true }; drv = new dbg.Driver(); drv.skill = 0.62; drv.setPath(p); drv.max = 40; ghost = 0; }
    drv.max = Math.min(v.spec.top * 0.9, 15.5 * fast); if (drv.done && d > r) { way = null; return; }
    // держим дистанцию, а если стоим слишком долго — объезжаем
    let gap = 1e9, av = 0; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), look = 6 + b.speed * 1.5; for (const o of g.allCars()) { if (o === v) continue; const dx = o.x - b.x, dz = o.z - b.z, f = dx * s + dz * c, l = dx * c - dz * s; if (f > 0 && f < look + o.spec.L && Math.abs(l) < 1.9) { const q = f - v.spec.L / 2 - o.spec.L / 2; if (q < gap) { gap = q; av = l > 0 ? 3 : -3; } } }
    for (const p of g.peds.list) { const dx = p.x - b.x, dz = p.z - b.z, f = dx * s + dz * c, l = dx * c - dz * s; if (f > 0 && f < look && Math.abs(l) < 1.6) gap = Math.min(gap, f - v.spec.L / 2 - 1.5); }
    ghost = b.speed < 0.6 && gap < 6 ? ghost + dt : Math.max(0, ghost - dt * 0.35); const go = ghost > 3.5, o = drv.drive(b, dt, go && gap < 12 ? av : 0);
    I.vSteer = o.steer; I.vThr = o.thr; I.vBrk = o.brk; I.vHand = o.hand; if (!go && gap < 3 + b.speed * 0.9) { I.vThr = 0; I.vBrk = gap < 1.5 + b.speed * 0.55 ? 1 : 0.35; if (b.vf < 0.4) { I.vBrk = 0; I.vHand = true; } }
    if (d < r + 14) { const lim = 2.2 + d * 0.42; if (b.vf > lim) { I.vThr = 0; I.vBrk = Math.min(1, (b.vf - lim) * 0.5); } }
  }
  B.go = (dt, x, z, r, fast) => (g.player.car ? ride(dt, x, z, r, fast) : walk(dt, x, z, r));

  // ── Диалоги и окна ──────────────────────────────────────────────────────
  B.pick = null;
  const ui = () => { const q = document.querySelector('.dlg .ans .btn'), d = document.querySelector('.dlg'); if (q) q.click(); else if (d) { d.click(); d.click(); } const m = document.querySelector('.modal .act'); if (m) { const b = B.pick?.(m) ?? m.querySelector('.go') ?? m.querySelector('.btn'); b.click(); } };
  /** Крутит игру, пока cond не вернёт истину; control вызывается перед каждым кадром. */
  B.until = async (cond, max, control = () => idle(), dt = 1 / 30) => {
    let n = 0; const end = B.sim + max; while (B.sim < end) { if (cond()) { idle(); return true; } if (g.fading) { await sleep(25); g.ui.frame(0.03); continue; } control(dt); g.tick(dt); await null; B.sim += dt; jams(dt); if (++n % 12 === 0) { ui(); await sleep(0); } if (B.real) { const lag = B.real + B.sim * 1000 - performance.now(); if (lag > 12) await sleep(lag); } if (g.ui.modal && n % 3 === 0) await sleep(2); } idle(); return false;
  };
  B.wait = (s) => B.until(() => false, s);
  /** Доходит или доезжает до точки. */
  B.to = async (x, z, r = 2, max = 600, fast) => { way = null; const ok = await B.until(() => D(x - g.px, z - g.pz) < r && (g.player.car ? g.player.car.body.speed < 0.8 : true), max, (dt) => B.go(dt, x, z, r, fast)); if (!ok) B.say(`НЕ ДОБРАЛСЯ до ${x | 0},${z | 0}: стою в ${g.px | 0},${g.pz | 0}`); return ok; };
  B.toPoi = (id, r, max) => { const p = g.city.poi[id]; return B.to(p.x, p.z, r ?? 2, max); };
  B.click = async (sel) => { for (let i = 0; i < 40; i++) { const e = document.querySelector(sel); if (e && !e.disabled) { e.click(); await sleep(0); return true; } await sleep(20); } return false; };

  /** Едет на своей машине, если она есть и далеко идти. */
  B.travel = async (x, z, r = 2, max = 900) => {
    if (!g.player.car && g.save.cars.length && D(x - g.px, z - g.pz) > 130) { let e = null; for (let i = 0; i < 30 && g.player.car !== g.own; i++) { if (!g.own || D(g.own.x - g.px, g.own.z - g.pz) > 60) { e = g.callCar(); if (e) { await B.wait(3); continue; } } if (g.own) { await B.until(() => !!g.player.car || !g.own || D(g.own.x - g.px, g.own.z - g.pz) < 3.2, 90, (dt) => walk(dt, g.own.x, g.own.z, 2.6)); if (g.own && !g.player.car) g.enterAny(g.own); await B.wait(0.2); } } }
    if (g.player.car) { const c = D(x - g.px, z - g.pz) > 20 ? g.curb(x, z) : null; if (c && D(c.x - x, c.z - z) < 45) { await B.to(c.x, c.z, 6, max); if (D(x - g.px, z - g.pz) > r) { g.leaveCar(); await B.wait(0.3); if (!g.player.car) return B.to(x, z, r, 240); } return true; } }
    return B.to(x, z, r, max);
  };

  // ── Работы ──────────────────────────────────────────────────────────────
  B.work = async (id, n, max = 1500) => {
    const J = { loader: 'port', courier: 'courier', fisher: 'pier', taxi: 'taxi', mech: 'tuning', bus: 'bus', medic: 'hospital', fire: 'fire', trucker: 'truck', police: 'police' }, p = g.city.poi[J[id]]; g.ui.autoSkill = true; if (!g.jobs.active || g.jobs.id !== id) { await B.travel(p.x, p.z, 3); if (g.player.car) { g.leaveCar(); await B.wait(0.3); } await B.wait(1); g.ui.openJob(id); if (!(await B.click('.sheet footer .go, .sheet [data-a^=start]'))) { B.say('НЕТ КНОПКИ СМЕНЫ', id, document.querySelector('.sheet')?.textContent.slice(0, 200)); return null; } g.ui.closeAll(); await B.until(() => g.jobs.id === id, 60); }
    if (g.jobs.id !== id) { B.say('СМЕНА НЕ НАЧАЛАСЬ', id); return null; }
    const c0 = g.jobs.count, e0 = g.jobs.earned, s0 = B.sim, r0 = g.save.rub, x0 = g.save.xp; let cx = null;
    const ok = await B.until(() => g.jobs.id !== id || g.jobs.count >= c0 + n, max, (dt) => {
      const G = g.goal, run = g.jobs.run; idle(); if (id === 'fisher') return fish(dt); if (id === 'mech') return use(dt); if (id === 'fire' && fight(dt)) return; if (!G) return; if (id === 'police' && G.far) return chase(dt, G); const car = g.jobs.car; if (car && g.player.car !== car && !g.player.busy) { const q = [1, -1].map((s) => car.door(s)).sort((a, b) => D(a.x - g.px, a.z - g.pz) - D(b.x - g.px, b.z - g.pz))[0]; if (g.nearCar(1.6) === car) g.enterAny(car); else walk(dt, q.x, q.z, 0.9); return; } void run; void cx;
      B.go(dt, G.x, G.z, id === 'loader' ? 1.2 : id === 'medic' && G.label === 'Больница' ? 9 : 5);
    });
    const dt = B.sim - s0, k = g.jobs.id === id ? g.jobs.count - c0 : 0, cash = g.save.rub - r0; B.say(`${ok && k >= n ? 'OK' : 'СОРВАЛОСЬ'} ${id}: ${k} шт. за ${(dt / 60).toFixed(1)} мин, ${cash} ₽ (${Math.round((cash / dt) * 3600)} ₽/ч), опыт ${g.save.xp - x0}`); return { ok: ok && k >= n, sec: dt, cash, k, earned: g.jobs.earned - e0 };
  };
  /** Подходит к отмеченному месту работы и нажимает «E». */
  const use = (dt) => { const e = g.extra.find((x) => x.pr === 99); if (!e || g.player.busy || g.ui.dlg) return false; if (D(e.x - g.px, e.z - g.pz) > (e.r ?? 2) * 0.75) walk(dt, e.x, e.z, (e.r ?? 2) * 0.6); else if ((B.ut = (B.ut ?? 0) + dt) > 0.5 && g.prompt) { B.ut = 0; way = null; g.prompt.run(); } return true; };
  /** Пожар: выйти, взять рукав, встать в восьми метрах от огня и поливать. */
  const fight = (dt) => { const T = document.querySelector('.obj .o2 b')?.textContent ?? '', F = g.audio.burn, P = g.player; g.ui.gripped = false; if (/Выходи/.test(T)) { if (!P.busy) g.leaveCar(); return true; } if (/Возьми рукав|Смотай/.test(T)) return use(dt); if (!/Сбей|тлеет/.test(T)) return false; const a = Math.atan2(P.x - F.x, P.z - F.z), d = D(P.x - F.x, P.z - F.z); if (d > 10 || g.city.col.ray(P.x, P.y + 1.3, P.z, F.x, P.y + 1.1, F.z) < 0.6) { const k = d > 10 ? a : a + 0.5; walk(dt, F.x + Math.sin(k) * 8.5, F.z + Math.cos(k) * 8.5, 1.2); return true; } way = null; g.cam.yaw = a + Math.PI + Math.sin(B.sim * 0.8) * 0.3; g.ui.gripped = true; return true; };
  let ft = 0; const fish = (dt) => { const p = g.city.poi.pier, P = g.player; ft += dt; const a = g.extra.find((x) => x.pr === 99); if (P.busy === 'fish') { const st = document.querySelector('.fbtn'); if (st?.classList.contains('now') && ft > 0.3) { ft = 0; g.jobs.use(); } const ten = parseFloat(document.querySelector('.ftu > i')?.style.bottom || '0'); g.ui.reel = ten < 62; return; } if (!a) { const G = g.goal ?? p; walk(dt, G.x, G.z, 1); return; } if (ft > 1.2) { ft = 0; a.run(); } };
  const chase = (dt, G) => { const v = g.player.car, b = v?.body; if (!v) { const c = g.jobs.car; if (D(c.x - g.px, c.z - g.pz) < 3.4) g.enterAny(c); else walk(dt, c.x, c.z, 2.6); return; } const d = D(G.x - b.x, G.z - b.z); if (d > 24) { ride(dt, G.x, G.z, 6, 1.9); if ((B.ct = (B.ct ?? 0) + dt) > 4) { B.ct = 0; way = null; } else if (tgt) tgt = { x: G.x, z: G.z }; return; } way = null; drv ??= new dbg.Driver(); const o = drv.chase(b, dt, G.x, G.z, d < 8 ? 0 : Math.min(26, 6 + d * 0.9)); I.steerSmooth = false; I.vSteer = o.steer; I.vThr = o.thr; I.vBrk = o.brk; I.vHand = d < 8 && b.speed < 1; };

  // ── Гонка ───────────────────────────────────────────────────────────────
  B.race = async (id, max = 420) => {
    if (!g.save.cars.length) return null; const s0 = B.sim, r0 = g.save.rub; way = null; void g.races.start(id); await B.until(() => g.races.active, 6); if (!g.races.active) { B.say('ГОНКА НЕ НАЧАЛАСЬ', id); return null; }
    const R = g.races; let drive = null, place = 0, res = null, spin = 0; B.pick = (m) => { res = m.parentElement.textContent.slice(0, 60); return m.querySelector('.go'); };
    const ok = await B.until(() => !R.active, max, (dt) => { idle(); I.steerSmooth = false; const v = g.player.car; if (!v || R.st !== 'run') return; const b = v.body; if (R.def.kind === 'drift') { const G = g.goal; if (!G) return; const ux = G.x - b.x, uz = G.z - b.z, d = D(ux, uz) || 1, tx = G.x + (uz / d) * 8.5, tz = G.z - (ux / d) * 8.5; if (spin && (d > 17 || spin !== G.x)) spin = 0; if (!spin && d < 9.5) spin = G.x; if (!spin) { drive ??= new dbg.Driver(); const o = drive.chase(b, dt, tx, tz, Math.min(14, 4 + Math.max(0, d - 10) * 0.55)); I.vSteer = o.steer; I.vThr = o.thr; I.vBrk = o.brk; } else { I.vThr = 1; I.vSteer = 1; I.vHand = b.vf > 6 && Math.abs(b.vl) < 2; } return; } if (!drive) { drive = new dbg.Driver(); drive.skill = 0.8; drive.max = v.spec.top; const n = R.path.length, loop = R.def.path[0] === R.def.path[R.def.path.length - 1]; drive.setPath(R.path, loop); } const o = drive.drive(b, dt, 0); I.vSteer = o.steer; I.vThr = o.thr; I.vBrk = o.brk; place = R.place; });
    B.pick = null; B.say(`${ok ? 'OK' : 'НЕ ФИНИШИРОВАЛ'} гонка ${id}: ${res ?? ''} место ${place}, ${((B.sim - s0) / 60).toFixed(1)} мин, ${g.save.rub - r0} ₽`); return { ok, place, res };
  };

  // ── Сюжет целиком ───────────────────────────────────────────────────────
  B.story = async (to = 14, maxMin = 240) => {
    const S = g.story, st = () => g.save.story, end = B.sim + maxMin * 60, next = async (n, f) => { const s0 = B.sim; await f(); await B.until(() => st() > n && !g.ui.modal && !g.fading, 25); if (st() <= n) { B.say(`ШАГ ${n + 1} НЕ ЗАВЕРШЁН «${S.step?.title}»`); return false; } B.say(`Глава ${n + 1} пройдена за ${((B.sim - s0) / 60).toFixed(1)} мин`); return true; };
    const goal = async (r) => { await B.wait(0.6); const G = S.goalNow(); await B.travel(G.x, G.z, r); };
    const act = { 0: () => goal(2.4), 1: async () => { await B.toPoi('bakery', 2); g.ui.openFood('Пекарня'); await B.click('.sheet .body .btn'); g.ui.closeAll(); }, 2: () => B.work('courier', 2), 3: async () => { g.jobs.stop(); await B.wait(1); await goal(2.6); }, 4: async () => { await B.wait(1); const o = g.own; if (o) { await B.to(o.x, o.z, 2.8); g.enterAny(o); } await B.toPoi('tuning', 6); }, 5: async () => { await B.toPoi('tuning', 6); g.ui.open('tuning'); if (!(await B.click('.sheet .body .btn:not([disabled])'))) B.say('НЕЧЕГО КУПИТЬ НА СТО'); g.ui.closeAll(); }, 6: async () => { const G = S.goalNow(); await B.to(G.x, G.z, 7); }, 7: () => B.race('emb'), 8: () => goal(3), 9: () => B.work('loader', 3), 10: async () => { g.jobs.stop(); await B.wait(1); await goal(2.4); }, 11: async () => { while (st() === 11 && (g.save.rub < 70000 || B.lvl() < 3) && B.sim < end) { const r = await B.work(B.lvl() >= 2 ? 'taxi' : 'courier', 4); if (!r?.ok && !g.jobs.active) await B.wait(3); } g.jobs.stop(); await B.wait(2); const p = g.city.poi.bizCoffee; await B.travel(p.x, p.z, 2); g.ui.openBiz('coffee'); await B.click('.sheet .btn.go, .sheet [data-a^=buy]'); await B.wait(0.5); g.ui.closeAll(); }, 12: () => goal(2.6), 13: () => goal(4) };
    while (st() < to && B.sim < end) { const n = st(); if (!(await next(n, act[n]))) { const again = await next(n, act[n]); if (!again) return false; } } return true;
  };
})();
