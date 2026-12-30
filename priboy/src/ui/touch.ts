// Экранное управление: плавающий джойстик, педали, руль, кнопки действий.
import { clamp } from '../core/math';
import type { Game } from '../game/game';
import type { Act } from '../game/input';
import { icon, type IconName } from './icons';

export class Touch {
  g: Game; el: HTMLElement; private knob!: HTMLElement; private base!: HTMLElement; private jp = -1; private jx = 0; private jy = 0; private wheel!: HTMLElement; private useB!: HTMLElement; private useL = ''; private sirenB!: HTMLElement;
  constructor(g: Game, root: HTMLElement) {
    this.g = g; this.el = document.createElement('div'); this.el.className = 'touch'; root.append(this.el);
    const B = (a: string, ic: IconName, cls: string, label = '') => `<button class="tb ${cls}" data-t="${a}" aria-label="${label || a}">${icon(ic, 26)}${label ? `<span>${label}</span>` : ''}</button>`;
    this.el.innerHTML = `<div class="joy foot"><i class="jbase"><b class="jknob"></b></i></div>
      <div class="pad foot">${B('hit', 'fist', 'c2', 'Удар')}${B('jump', 'jump', 'c3', 'Прыжок')}${B('sprint', 'run', 'c1', 'Бег')}</div>
      <div class="steer car s-buttons">${B('L', 'left', 'st', '')}${B('R', 'right', 'st', '')}</div><div class="wheel car s-wheel"><div class="wh">${icon('steer', 150)}</div></div>
      <div class="pedals car"><button class="tb brake" data-t="brk" aria-label="Тормоз"><i></i><span>Тормоз</span></button><button class="tb gas" data-t="thr" aria-label="Газ"><i></i><span>Газ</span></button></div>
      <div class="caraux car">${B('hand', 'parking', 'sm', '')}${B('horn', 'horn', 'sm', '')}${B('siren', 'siren', 'sm sirenb', '')}${B('exit', 'door', 'sm', '')}</div>
      <button class="tb use" data-t="use" hidden></button>`;
    this.knob = this.el.querySelector('.jknob')!; this.base = this.el.querySelector('.jbase')!; this.wheel = this.el.querySelector('.wh')!; this.useB = this.el.querySelector('.use')!; this.sirenB = this.el.querySelector('.sirenb')!; this.joystick(); this.steering();
    for (const b of this.el.querySelectorAll<HTMLElement>('[data-t]')) { const a = b.dataset.t!, set = (on: boolean) => { b.classList.toggle('on', on); this.press(a, on); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.g.audio.unlock(); this.g.input.touch = e.pointerType !== 'mouse'; try { b.setPointerCapture(e.pointerId); } catch { /* уже отпущен */ } set(true); }); const up = () => set(false); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
  }
  private press(a: string, on: boolean) { const I = this.g.input; if (a === 'L') I.vSteer = on ? -1 : I.vSteer < 0 ? 0 : I.vSteer; else if (a === 'R') I.vSteer = on ? 1 : I.vSteer > 0 ? 0 : I.vSteer; else if (a === 'thr') I.vThr = on ? 1 : 0; else if (a === 'brk') I.vBrk = on ? 1 : 0; else if (a === 'hand') I.vHand = on; else I.hold(a as Act, on); }
  private joystick() {
    const z = this.el.querySelector<HTMLElement>('.joy')!, I = this.g.input; const mv = (e: PointerEvent) => { const R = this.base.offsetWidth * 0.5 || 56; let dx = e.clientX - this.jx, dy = e.clientY - this.jy; const d = Math.hypot(dx, dy); if (d > R) { this.jx += (dx / d) * (d - R) * 0.6; this.jy += (dy / d) * (d - R) * 0.6; this.place(); dx *= R / d; dy *= R / d; } this.knob.style.transform = `translate(${dx}px,${dy}px)`; const k = Math.min(1, d / R), m = k < 0.12 ? 0 : k; I.joyX = d ? (dx / Math.max(Math.hypot(dx, dy), 1)) * m : 0; I.joyY = d ? (-dy / Math.max(Math.hypot(dx, dy), 1)) * m : 0; };
    z.addEventListener('pointerdown', (e) => { if (this.jp >= 0) return; e.preventDefault(); this.g.audio.unlock(); I.touch = true; this.jp = e.pointerId; this.jx = e.clientX; this.jy = e.clientY; this.place(); z.classList.add('on'); try { z.setPointerCapture(e.pointerId); } catch { /* уже отпущен */ } mv(e); }); z.addEventListener('pointermove', (e) => { if (e.pointerId === this.jp) mv(e); });
    const up = (e: PointerEvent) => { if (e.pointerId !== this.jp) return; this.jp = -1; z.classList.remove('on'); I.joyX = I.joyY = 0; this.knob.style.transform = ''; this.base.style.left = this.base.style.top = ''; }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up);
  }
  private place() { const r = this.el.querySelector<HTMLElement>('.joy')!.getBoundingClientRect(); this.base.style.left = `${this.jx - r.left}px`; this.base.style.top = `${this.jy - r.top}px`; }
  private steering() { const w = this.el.querySelector<HTMLElement>('.wheel')!; let id = -1, a0 = 0, cur = 0; const ang = (e: PointerEvent) => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }; w.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; a0 = ang(e) - cur; try { w.setPointerCapture(id); } catch { /* уже отпущен */ } }); w.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let a = ang(e) - a0; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a - cur) > 2.5) return; cur = clamp(a, -1.9, 1.9); this.wheel.style.transform = `rotate(${cur}rad)`; this.g.input.vSteer = clamp(cur / 1.5, -1, 1); }); const up = () => { id = -1; cur = 0; this.wheel.style.transform = ''; this.g.input.vSteer = 0; }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); }

  /** Наклон телефона вместо руля. */
  private tiltOn = false; private onTilt = (e: DeviceOrientationEvent) => { const p = innerWidth > innerHeight, o = (screen.orientation?.angle ?? 90) === 270 ? -1 : 1, v = p ? (e.beta ?? 0) * o : (e.gamma ?? 0); this.g.input.tilt = Math.abs(v) < 2.5 ? 0 : clamp((v - Math.sign(v) * 2.5) / 26, -1, 1); };
  scheme(s: 'buttons' | 'wheel' | 'tilt') { this.el.dataset.s = s; this.g.input.steerSmooth = s === 'buttons'; const want = s === 'tilt'; if (want === this.tiltOn) return; this.tiltOn = want; if (want) { const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }; const go = () => addEventListener('deviceorientation', this.onTilt); if (D?.requestPermission) void D.requestPermission().then((r) => { if (r === 'granted') go(); }).catch(() => undefined); else go(); } else { removeEventListener('deviceorientation', this.onTilt); this.g.input.tilt = null; } }
  frame() { const g = this.g, p = g.prompt, b = this.useB, key = p ? p.icon + p.label : ''; if (key !== this.useL) { this.useL = key; b.hidden = !p; if (p) b.innerHTML = `${icon(p.icon as IconName, 26)}<span>${p.label}</span>`; } const l = g.player.car?.vis.style.look?.livery; this.sirenB.hidden = !(l === 'police' || l === 'ambulance' || l === 'fire'); }
}
