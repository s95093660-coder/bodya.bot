// Радио: три станции с музыкой, которая сочиняется на ходу. Никаких чужих треков — нечего лицензировать.
import type { Synth } from './synth';

export interface Station { name: string; motto: string; bpm: [number, number]; style: 'wave' | 'lofi' | 'drift' }
export const STATIONS: Station[] = [{ name: 'Прибой FM', motto: 'с Лерой Штиль', bpm: [104, 116], style: 'wave' }, { name: 'Штиль 98.6', motto: 'музыка без спешки', bpm: [72, 84], style: 'lofi' }, { name: 'Порт 90', motto: 'громко и на полном газу', bpm: [128, 140], style: 'drift' }];
const TITLES: Record<Station['style'], string[]> = { wave: ['Ночная Набережная', 'Неон и соль', 'До последней волны', 'Семнадцатый гараж', 'Город в зеркалах', 'Маяк не спит'], lofi: ['Кофе на пирсе', 'Дождь по крыше', 'Булочка с корицей', 'Полный штиль', 'Письмо без адреса'], drift: ['Дым над кольцом', 'Красная зона', 'Компрессор', 'Мокрый асфальт', 'Поздний тормоз'] };
const PROG: number[][] = [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4], [5, 3, 0, 4], [0, 2, 5, 3]];
const MIN = [0, 2, 3, 5, 7, 8, 10];
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class Radio {
  st = 0; title = ''; private s: Synth; private bus: GainNode; private next = 0; private step = 0; private bpm = 110; private key = 45; private prog = PROG[0]; private seed = 1; private lead: number[] = []; private drums = 0; private on = false; private lp: BiquadFilterNode; private delay: DelayNode;
  constructor(s: Synth, out: GainNode) { this.s = s; const c = s.c; this.bus = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.delay = c.createDelay(1); const fb = c.createGain(), wet = c.createGain(); fb.gain.value = 0.34; wet.gain.value = 0.26; this.bus.connect(this.lp).connect(out); this.delay.connect(fb).connect(this.delay); this.delay.connect(wet).connect(this.lp); this.bus.gain.value = 0; }
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  play(i: number) { this.st = i; this.on = i >= 0 && i < STATIONS.length; this.bus.gain.setTargetAtTime(this.on ? 1 : 0, this.s.c.currentTime, 0.08); if (this.on) { this.compose(); this.next = this.s.c.currentTime + 0.12; } }
  stop() { this.on = false; this.bus.gain.setTargetAtTime(0, this.s.c.currentTime, 0.12); }
  get playing() { return this.on; }
  private compose() { const S = STATIONS[this.st]; this.seed = (Math.random() * 1e9) | 1; this.bpm = S.bpm[0] + this.rnd() * (S.bpm[1] - S.bpm[0]); this.key = 40 + ((this.rnd() * 9) | 0); this.prog = PROG[(this.rnd() * PROG.length) | 0]; this.step = 0; this.drums = (this.rnd() * 3) | 0; const T = TITLES[S.style]; this.title = T[(this.rnd() * T.length) | 0]; this.lead = Array.from({ length: 16 }, () => (this.rnd() < (S.style === 'lofi' ? 0.34 : 0.46) ? ((this.rnd() * 8) | 0) : -1)); this.delay.delayTime.value = (60 / this.bpm) * 0.75; }
  /** Планирует ноты на четверть секунды вперёд. */
  update() { if (!this.on) return; const c = this.s.c; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05; while (this.next < c.currentTime + 0.26) { this.tick(this.next - c.currentTime); const sw = STATIONS[this.st].style === 'lofi' ? (this.step % 2 ? 0.86 : 1.14) : 1; this.next += (15 / this.bpm) * sw; this.step++; if (this.step >= 16 * 48) this.compose(); } }
  private note(deg: number, oct = 0) { const o = Math.floor(deg / 7); return hz(this.key + MIN[((deg % 7) + 7) % 7] + 12 * (o + oct)); }
  private tick(at: number) {
    const s = this.s, S = STATIONS[this.st].style, n = this.step % 16, bar = (this.step / 16) | 0, sec = (bar / 8) | 0, ch = this.prog[bar % 4], out = this.bus, B = 60 / this.bpm, full = sec > 0 && sec % 5 !== 4;
    const kick = (v: number) => { s.tone({ f: 150, f2: 44, t: 0.2, v, at, out }); }, snare = (v: number) => { s.hiss({ f: 1900, t: 0.15, v, at, q: 0.6, out }); s.tone({ f: 210, f2: 130, t: 0.09, v: v * 0.7, at, out }); }, hat = (v: number, t = 0.035) => s.hiss({ f: 8500, t, v, at, type: 'highpass', out });
    if (S === 'wave') {
      if (n % 4 === 0 && sec > 0) kick(0.62); if (n % 8 === 4 && full) snare(0.3); if (n % 2 === 0 && full) hat(n % 4 === 2 ? 0.13 : 0.06); if (n % 2 === 0) s.tone({ f: this.note(ch, 0), t: B * 0.42, v: n % 4 === 0 ? 0.16 : 0.24, type: 'sawtooth', lp: 420 + (n % 4 ? 300 : 0), at, out });
      if (n === 0) for (const d of [0, 2, 4]) for (const e of [-7, 7]) s.tone({ f: this.note(ch + d, 1), t: B * 4.2, v: 0.042, type: 'sawtooth', lp: 1300, a: 0.3, at, det: e, out }); if (sec % 3 !== 0) { const l = this.lead[(n + (bar % 2) * 3) % 16]; if (l >= 0 && n % 2 === 0) for (const o of [out, this.delay]) s.tone({ f: this.note(ch + l, 2), t: B * 0.7, v: 0.06, type: 'square', lp: 2100, at, out: o }); } const arp = [0, 2, 4, 7][n % 4]; if (full) s.tone({ f: this.note(ch + arp, 2), t: 0.14, v: 0.035, type: 'triangle', at, out });
    } else if (S === 'lofi') {
      if ((n === 0 || n === 7 || n === 10) && sec > 0) kick(0.44); if (n === 4 || n === 12) snare(sec > 0 ? 0.17 : 0); if (n % 2 === 0) hat(0.045); if (n === 0 || n === 10) for (const d of [0, 2, 4, 6]) s.tone({ f: this.note(ch + d, 1), t: B * 2.6, v: 0.055, type: 'triangle', lp: 1500, a: 0.02, at: at + d * 0.012, out }); if (n === 0 || n === 6 || n === 11) s.tone({ f: this.note(ch, 0), t: B * 1.1, v: 0.2, type: 'sine', at, out });
      const l = this.lead[(n + bar * 5) % 16]; if (l >= 0 && n % 2 === 0 && sec % 2) for (const o of [out, this.delay]) s.tone({ f: this.note(ch + l, 2), t: B * 1.3, v: 0.05, type: 'sine', at, out: o }); if (n % 8 === 0) s.hiss({ f: 5200, t: B * 1.6, v: 0.006, at, q: 0.3, out });
    } else {
      const K = [[0, 6, 10], [0, 3, 8, 11], [0, 7, 10, 14]][this.drums]; if (K.includes(n) && sec > 0) kick(0.7); if (n === 4 || n === 12) snare(0.36); if (full) hat(n % 2 ? 0.05 : 0.11, n === 14 ? 0.12 : 0.03); if (K.includes(n) || n === 13) s.tone({ f: this.note(ch, 0), f2: this.note(ch, 0) * 0.97, t: B * 0.8, v: 0.3, type: 'sawtooth', lp: 260, q: 4, at, out });
      const l = this.lead[n]; if (l >= 0) s.tone({ f: this.note((ch * 0 + l) % 7, 2), t: 0.13, v: 0.13, type: 'square', lp: 1700, q: 2, at, out }); if (n === 0 && full) for (const d of [0, 4]) s.tone({ f: this.note(ch + d, 1), t: B * 3.6, v: 0.05, type: 'sawtooth', lp: 900, a: 0.05, at, out });
    }
  }
}
