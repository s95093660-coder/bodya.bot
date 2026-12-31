// Звук: мотор, шины, море, чайки, сирены и радио.
import { clamp, clamp01, damp, lerp, smooth } from '../core/math';
import type { Game } from '../game/game';
import { SURF } from '../world/ground';
import { coastZ } from '../world/ground';
import { NightSound } from './night';
import { FX, Synth } from './synth';
import { Radio, STATIONS } from './radio';

interface Loop { g: GainNode; f: BiquadFilterNode; }
export class Audio {
  g: Game; c: AudioContext | null = null; s!: Synth; radio!: Radio; private master!: GainNode; private mus!: GainNode; private fx!: GainNode; private vm = 0.55; private vs = 0.8; private held = false;
  private eng: { a: OscillatorNode; b: OscillatorNode; n: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode; ng: GainNode; nf: BiquadFilterNode } | null = null; private sea!: Loop; private wind!: Loop; private tire!: Loop; private rain!: Loop; private city!: Loop; private burnL!: Loop; private jetL!: Loop; /** Пожар: сила и место; напор воды из рукава. */ burn = { k: 0, x: 0, z: 0 }; jet = 0; private crack = 0; private sirO: OscillatorNode | null = null; private sirG!: GainNode; private hornG!: GainNode; private rpm = 0.2; private gear = 1; private t = 0; private birds = 4; private horn: OscillatorNode[] = [];
  /** Внутри дома город молчит, звучит только он. */
  night: NightSound | null = null;
  constructor(g: Game) { this.g = g; }
  indoor(on: boolean) { this.night?.stop(); this.night = on && this.c ? new NightSound(this.s, this.mus) : null; if (on && this.c) { this.radio.stop(); const T = this.c.currentTime; for (const q of [this.sea.g, this.wind.g, this.tire.g, this.rain.g, this.city.g, this.burnL.g, this.jetL.g, this.sirG, this.hornG, this.eng!.g]) q.gain.setTargetAtTime(0, T, 0.25); } }
  /** Браузер разрешает звук только после касания. */
  unlock() {
    if (this.c) { if (this.c.state === 'suspended' && !this.held) void this.c.resume(); return; } const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return; let c: AudioContext; try { c = new AC({ latencyHint: 'interactive' }); } catch { return; } this.c = c;
    this.master = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.master.connect(k).connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.master); this.fx.connect(this.master); this.s = new Synth(c, this.fx); this.radio = new Radio(this.s, this.mus); this.volumes(this.vm, this.vs);
    const loop = (type: BiquadFilterType, f: number, q: number): Loop => { const n = c.createBufferSource(), bf = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.s.noise; n.loop = true; bf.type = type; bf.frequency.value = f; bf.Q.value = q; g.gain.value = 0; n.connect(bf).connect(g).connect(this.fx); n.start(0, Math.random()); return { g, f: bf }; };
    this.sea = loop('lowpass', 480, 0.3); this.wind = loop('bandpass', 700, 0.5); this.tire = loop('bandpass', 1150, 2.2); this.rain = loop('highpass', 2600, 0.3); this.city = loop('lowpass', 170, 0.5); this.burnL = loop('lowpass', 420, 0.6); this.jetL = loop('bandpass', 2300, 0.45);
    { const a = c.createOscillator(), b = c.createOscillator(), n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), ng = c.createGain(), nf = c.createBiquadFilter(); a.type = 'sawtooth'; b.type = 'square'; n.buffer = this.s.noise; n.loop = true; f.type = 'lowpass'; f.Q.value = 1.1; nf.type = 'bandpass'; nf.Q.value = 0.8; g.gain.value = 0; ng.gain.value = 0.2; const bg = c.createGain(); bg.gain.value = 0.42; a.connect(f); b.connect(bg).connect(f); n.connect(nf).connect(ng).connect(f); f.connect(g).connect(this.fx); a.start(); b.start(); n.start(); this.eng = { a, b, n, f, g, ng, nf }; }
    { const o = c.createOscillator(), l = c.createBiquadFilter(); this.sirG = c.createGain(); this.sirG.gain.value = 0; o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 1900; o.connect(l).connect(this.sirG).connect(this.fx); o.start(); this.sirO = o; } { this.hornG = c.createGain(); this.hornG.gain.value = 0; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1900; for (const f of [392, 494]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(l); o.start(); this.horn.push(o); } l.connect(this.hornG).connect(this.fx); }
    if (this.g.player?.car) this.radioOn(true);
  }
  volumes(m: number, s: number) { this.vm = m; this.vs = s; if (!this.c) return; this.mus.gain.setTargetAtTime(m * 0.62, this.c.currentTime, 0.05); this.fx.gain.setTargetAtTime(s, this.c.currentTime, 0.05); }
  suspend(on: boolean) { this.held = on; if (!this.c) return; if (on) void this.c.suspend(); else void this.c.resume(); }
  sfx(n: string, v = 1) { if (!this.c || this.held) return; FX[n]?.(this.s, v, 0); }
  at(n: string, x: number, z: number, v = 1) { if (!this.c || this.held) return; const [k, p] = this.space(x, z, 9); if (k > 0.02) FX[n]?.(this.s, v * k, p); }
  private space(x: number, z: number, ref: number): [number, number] { const g = this.g, c = g.cam.cam.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), y = g.cam.yaw, r = (-dx * Math.cos(y) + dz * Math.sin(y)) / (d || 1); return [d > 160 ? 0 : 1 / (1 + Math.pow(d / ref, 1.6)), r * smooth(1, 12, d) * 0.8]; }
  step(surf: number, v: number) { if (!this.c) return; const k = smooth(0.5, 6, v) * 0.16 + 0.05; if (surf === SURF.sand || surf === SURF.dirt) this.s.hiss({ f: 1300, t: 0.12, v: k * 0.9, q: 0.4, a: 0.02 }); else if (surf === SURF.grass) this.s.hiss({ f: 2100, t: 0.1, v: k * 0.55, q: 0.4, a: 0.02 }); else if (surf === SURF.wood) { this.s.tone({ f: 130 + Math.random() * 30, f2: 80, t: 0.08, v: k * 1.3 }); this.s.hiss({ f: 700, t: 0.04, v: k * 0.6 }); } else { this.s.hiss({ f: 900 + Math.random() * 300, t: 0.05, v: k, q: 0.7 }); this.s.tone({ f: 110, f2: 70, t: 0.05, v: k * 0.5 }); } }

  // ── Радио ─────────────────────────────────────────────────────────────────
  radioOn(on: boolean) { if (!this.c) return; const i = this.g.store.set.station; if (on && i >= 0 && i < STATIONS.length) { this.radio.play(i); this.g.ui.radio(STATIONS[i].name, this.radio.title); } else this.radio.stop(); }
  nextStation() { const S = this.g.store.set; S.station = S.station >= STATIONS.length - 1 ? -1 : S.station + 1; this.g.store.saveSettings(); this.sfx('radio'); if (S.station < 0) { this.radio?.stop(); this.g.ui.radio('Радио выключено', ''); } else if (this.c) { this.radio.play(S.station); this.g.ui.radio(STATIONS[S.station].name, this.radio.title); } }

  update(dt: number) {
    const c = this.c; if (!c || this.held || this.night) return; this.t += dt; const T = c.currentTime, g = this.g, P = g.player, v = P.car ?? g.ride.car, set = (p: AudioParam, x: number, k = 0.06) => p.setTargetAtTime(x, T, k); this.radio.update();
    // двигатель
    const e = this.eng!; if (v && v.fuel > 0 && v.hp > 0) {
      const b = v.body, sp = Math.abs(b.vf), cls = v.spec.cls, el = cls === 'hyper', top = v.spec.top, gears = el ? 1 : 5, band = (top * 1.02) / gears; let gr = clamp(Math.floor(sp / band * 1.12) + 1, 1, gears); if (gr < this.gear && sp > (this.gear - 1) * band * 0.72) gr = this.gear; this.gear = gr; const lo = (gr - 1) * band * 0.62, r = el ? 0.15 + sp / top * 0.85 : clamp(0.24 + ((sp - lo) / (gr * band - lo)) * 0.72, 0.2, 1), thr = P.car ? g.input.thr : b.pull; this.rpm = damp(this.rpm, Math.max(r, thr * (sp < 2 ? 0.55 : 0)), thr > 0.1 ? 9 : 6, dt);
      const base = cls === 'moto' ? 92 : cls === 'truck' || cls === 'bus' ? 30 : cls === 'sport' ? 56 : cls === 'van' ? 40 : 46, f = el ? 140 + this.rpm * 900 : base * (0.75 + this.rpm * 2.5); set(e.a.frequency, f, 0.03); set(e.b.frequency, el ? f * 1.5 : f * 0.5, 0.03); set(e.f.frequency, el ? 1400 : 210 + this.rpm * 1500 + thr * 900); set(e.nf.frequency, 300 + this.rpm * 1500); set(e.ng.gain, el ? 0.02 : 0.24 + thr * 0.25); set(e.g.gain, (el ? 0.035 + this.rpm * 0.05 : 0.075 + this.rpm * 0.085 + thr * 0.06) * (g.cam.mode === 2 ? 1.25 : 1));
      set(this.tire.g.gain, b.slip > 0.25 && b.grounded ? Math.min(0.24, b.slip * 0.3) * (b.surf === SURF.asphalt ? 1 : 0.35) : 0, 0.05); set(this.tire.f.frequency, b.surf === SURF.asphalt && g.W.wet < 0.5 ? 950 + sp * 14 : 420); set(this.wind.g.gain, clamp01(sp / 60) * 0.2); set(this.wind.f.frequency, 380 + sp * 22); set(this.hornG.gain, v.horn ? 0.16 : 0, 0.02);
    } else { set(e.g.gain, 0, 0.1); set(this.tire.g.gain, 0); set(this.hornG.gain, 0, 0.02); set(this.wind.g.gain, clamp01((P.y - 30) / 60) * 0.12 + 0.012); this.rpm = 0.2; }
    // сирены
    let sk = 0; for (const u of g.police.units) if (u.v.siren) sk = Math.max(sk, this.space(u.v.x, u.v.z, 22)[0]); for (const q of g.vehicles) if (q.siren) sk = Math.max(sk, q === v ? 0.42 : this.space(q.x, q.z, 22)[0]); set(this.sirG.gain, sk * 0.15, 0.08); if (sk > 0.01) this.sirO!.frequency.setTargetAtTime(this.t % 9 < 6 ? 760 + 380 * Math.sin(this.t * 2.1) : 820 + 330 * Math.sin(this.t * 13), T, 0.02);
    // огонь трещит, вода шипит
    { const B = this.burn, [k, pan] = B.k > 0.01 ? this.space(B.x, B.z, 11) : [0, 0], q = k * Math.min(1, B.k); set(this.burnL.g.gain, q * (0.62 + 0.16 * Math.sin(this.t * 7.3) + 0.1 * Math.sin(this.t * 17.1)), 0.05); set(this.burnL.f.frequency, 330 + 190 * Math.sin(this.t * 3.1) + 160 * B.k); if (q > 0.03 && (this.crack -= dt) < 0) { this.crack = 0.03 + Math.random() * 0.22; this.s.hiss({ f: 1500 + Math.random() * 3200, t: 0.012 + Math.random() * 0.03, v: q * (0.18 + Math.random() * 0.5), q: 1.4, pan }); if (Math.random() < 0.12) this.s.tone({ f: 190, f2: 70, t: 0.07, v: q * 0.45, pan }); } set(this.jetL.g.gain, this.jet * (0.17 + 0.025 * Math.sin(this.t * 31)), 0.05); set(this.jetL.f.frequency, 2100 + 420 * Math.sin(this.t * 5.7)); }
    // окружение
    const cam = g.cam.cam.position, d = coastZ(clamp(cam.x, -760, 760)) - cam.z, near = 1 - smooth(-10, 190, Math.abs(d) < 10 ? 0 : d), h = g.gfx.env.hour, night = h < 5.5 || h > 21.5; set(this.sea.g.gain, near * near * (0.2 + 0.11 * Math.sin(this.t * 0.72) + 0.06 * Math.sin(this.t * 1.31)) * (v ? 0.5 : 1), 0.2); set(this.sea.f.frequency, 380 + 260 * (0.5 + 0.5 * Math.sin(this.t * 0.72))); set(this.rain.g.gain, g.gfx.env.wet > 0.35 && g.gfx.env.weather === 'rain' ? 0.09 : 0, 0.8); set(this.city.g.gain, cam.z > -340 && cam.z < 360 ? (night ? 0.12 : 0.24) : 0.04, 0.5);
    if ((this.birds -= dt) < 0) { this.birds = 3 + Math.random() * 9; if (near > 0.15 && !night) FX.gull(this.s, 0.4 + near, Math.random() * 1.6 - 0.8); else if (night && !v) { FX.cricket(this.s, 1, Math.random() * 1.6 - 0.8); this.birds = 0.7 + Math.random(); } if (cam.x > 250 && Math.random() < 0.12) FX.ship(this.s, 0.7, 0.4); }
    void lerp;
  }
}
