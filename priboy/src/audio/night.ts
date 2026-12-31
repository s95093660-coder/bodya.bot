// Звук ночного визита: гул тишины, часы, храп хозяина, пульс, а по тревоге — сирена и ритм погони.
import { clamp, damp } from '../core/math';
import type { Synth } from './synth';

const BASS = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49];
export class NightSound {
  private s: Synth; private mus: AudioNode; private o: OscillatorNode[] = []; private g: GainNode; private f: BiquadFilterNode; private sir: OscillatorNode; private sirG: GainNode; private tick = 0.6; private n = 0; private snore = 1.5; private beat = 0; private step = 0; private seq = 0; private tense = 0; private t = 0;
  constructor(s: Synth, mus: AudioNode) {
    this.s = s; this.mus = mus; const c = s.c; this.g = c.createGain(); this.g.gain.value = 0; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 160; this.f.Q.value = 2; for (const [f, d] of [[55, -7], [55.3, 6], [82.4, 0]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(this.f); o.start(); this.o.push(o); } this.f.connect(this.g).connect(mus);
    this.sir = c.createOscillator(); this.sir.type = 'sawtooth'; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; this.sirG = c.createGain(); this.sirG.gain.value = 0; this.sir.connect(l).connect(this.sirG).connect(s.out); this.sir.start();
  }
  /** tense — насколько близко к провалу; alarm — 0…1, сколько уже прошло до приезда патруля; snore — громкость храпа и сторона. */
  update(dt: number, tense: number, alarm: number, snore: [number, number] | null) {
    const s = this.s, T = s.c.currentTime; this.t += dt; this.tense = damp(this.tense, tense, 3, dt); const k = this.tense, set = (p: AudioParam, v: number, q = 0.15) => p.setTargetAtTime(v, T, q); set(this.g.gain, alarm ? 0.1 : 0.05 + k * 0.09); set(this.f.frequency, alarm ? 420 + 160 * Math.sin(this.t * 3) : 130 + k * 420 + 24 * Math.sin(this.t * 0.7)); set(this.o[2].frequency, k > 0.5 || alarm ? 77.8 : 82.4, 0.8);
    set(this.sirG.gain, alarm * alarm * 0.16); this.sir.frequency.setTargetAtTime(700 + 330 * Math.sin(this.t * 2.2), T, 0.03);
    if (alarm) { if ((this.seq -= dt) <= 0) { this.seq = 0.196; const i = this.step++ % 16; s.tone({ f: BASS[(i >> 1) % 8], t: 0.17, v: i % 2 ? 0.2 : 0.34, type: 'sawtooth', lp: 520, out: this.mus }); if (i % 4 === 0) { s.tone({ f: 120, f2: 42, t: 0.15, v: 0.5, out: this.mus }); } if (i % 4 === 2) s.hiss({ f: 6200, t: 0.05, v: 0.12, q: 0.8, out: this.mus }); if (i % 8 === 4) s.hiss({ f: 1700, t: 0.12, v: 0.22, q: 0.6, out: this.mus }); } return; }
    if ((this.tick -= dt) <= 0) { this.tick = 1; s.tone({ f: this.n++ % 2 ? 1750 : 2150, t: 0.03, v: 0.035, type: 'triangle', pan: -0.4 }); s.hiss({ f: 3600, t: 0.012, v: 0.05, q: 3, pan: -0.4 }); }
    if (snore && (this.snore -= dt) <= 0) { this.snore = 3.4 + Math.random() * 0.5; const [v, p] = snore; if (v > 0.02) { s.tone({ f: 74, f2: 98, t: 1.1, v: v * 0.3, type: 'sawtooth', lp: 330, a: 0.5, pan: p }); s.hiss({ f: 420, f2: 700, t: 1.1, v: v * 0.2, q: 0.9, a: 0.55, pan: p }); s.hiss({ f: 900, f2: 380, t: 1.0, v: v * 0.12, q: 0.8, a: 0.2, at: 1.5, pan: p }); } }
    if (k > 0.35 && (this.beat -= dt) <= 0) { const v = clamp((k - 0.35) * 1.5, 0, 1); this.beat = 0.95 - k * 0.42; s.tone({ f: 62, f2: 38, t: 0.14, v: 0.55 * v }); s.tone({ f: 56, f2: 34, t: 0.16, v: 0.4 * v, at: 0.17 }); }
  }
  stop() { const c = this.s.c, T = c.currentTime; for (const g of [this.g, this.sirG]) g.gain.setTargetAtTime(0, T, 0.12); setTimeout(() => { for (const o of [...this.o, this.sir]) { try { o.stop(); } catch { /* уже остановлен */ } o.disconnect(); } this.g.disconnect(); this.sirG.disconnect(); }, 700); }
}
