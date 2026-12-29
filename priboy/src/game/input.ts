// Единый ввод: касания, клавиатура, мышь, геймпад.
import { clamp } from '../core/math';

export type Act = 'use' | 'jump' | 'sprint' | 'hit' | 'horn' | 'camera' | 'radio' | 'lights' | 'map' | 'phone' | 'chat' | 'exit' | 'siren' | 'pause' | 'reset' | 'emote';
const KEYS: Record<string, Act> = { KeyE: 'use', Enter: 'chat', KeyF: 'exit', Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyH: 'horn', KeyC: 'camera', KeyR: 'radio', KeyL: 'lights', KeyM: 'map', KeyP: 'phone', KeyT: 'chat', KeyG: 'siren', Escape: 'pause', KeyQ: 'hit', Backspace: 'reset', KeyB: 'emote' };

export class Input {
  /** Итог кадра: движение пешком (x — вправо, y — вперёд). */
  mx = 0; my = 0;
  steer = 0; thr = 0; brk = 0; hand = false;
  lookX = 0; lookY = 0; zoom = 0;
  touch = false; enabled = true; steerSmooth = true;
  /** Перетаскивание по сцене, доступное и при открытых окнах (вращение машины в салоне). */
  dragX = 0; dragY = 0;
  // виртуальные органы управления, их двигает интерфейс
  joyX = 0; joyY = 0; vSteer = 0; vThr = 0; vBrk = 0; vHand = false;
  tilt: number | null = null;
  private keys = new Set<string>(); private held = new Set<Act>(); private press = new Set<Act>();
  private virt = new Set<Act>(); private kSteer = 0; private pads: Record<number, boolean> = {};
  /** Любое действие игрока — нужно для запуска звука. */
  onGesture: (() => void) | null = null;

  attach(view: HTMLElement) {
    const typing = (e: Event) => { const t = e.target as HTMLElement; return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); };
    addEventListener('keydown', (e) => { if (typing(e)) return; this.onGesture?.(); if (!e.repeat) { const a = KEYS[e.code]; if (a) { this.press.add(a); this.held.add(a); } } this.keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Backspace') e.preventDefault(); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); const a = KEYS[e.code]; if (a) this.held.delete(a); });
    addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    // обзор: тянем по любой свободной части экрана
    const ptr = new Map<number, { x: number; y: number }>();
    view.addEventListener('pointerdown', (e) => { this.onGesture?.(); this.touch = e.pointerType !== 'mouse'; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { view.setPointerCapture(e.pointerId); } catch { /* указатель уже отпущен */ } if (e.pointerType === 'mouse' && e.button === 0 && ptr.size === 1) this.press.add('hit'); });
    view.addEventListener('pointermove', (e) => {
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (ptr.size === 2) { const o = [...ptr.entries()].find(([id]) => id !== e.pointerId)![1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); this.zoom += (d0 - d1) * 0.01; } else { this.lookX += dx; this.lookY += dy; this.dragX += dx; this.dragY += dy; }
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = (e: PointerEvent) => ptr.delete(e.pointerId);
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY) * 0.35; }, { passive: true });
    view.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  clear() { this.keys.clear(); this.held.clear(); this.virt.clear(); this.joyX = this.joyY = this.vSteer = this.vThr = this.vBrk = 0; this.vHand = false; }
  tap(a: Act) { this.press.add(a); }
  hold(a: Act, on: boolean) { if (on) { this.virt.add(a); this.press.add(a); } else this.virt.delete(a); }
  down(a: Act) { return this.enabled && (this.held.has(a) || this.virt.has(a)); }
  hit(a: Act) { return this.enabled && this.press.has(a); }
  /** Нажатие, которое слышно и при открытых окнах (Escape, кнопка «Назад»). */
  raw(a: Act) { return this.press.has(a); }

  update(dt: number) {
    const k = (c: string) => this.keys.has(c), ax = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), ay = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    let gx = 0, gy = 0, gt = 0, gb = 0, gh = false;
    const gp = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g?.connected) : null;
    if (gp) {
      const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : v); gx = dz(gp.axes[0] ?? 0); gy = -dz(gp.axes[1] ?? 0); this.lookX += dz(gp.axes[2] ?? 0) * 900 * dt; this.lookY += dz(gp.axes[3] ?? 0) * 600 * dt; gt = gp.buttons[7]?.value ?? 0; gb = gp.buttons[6]?.value ?? 0; gh = !!gp.buttons[0]?.pressed;
      const map: [number, Act][] = [[0, 'jump'], [1, 'exit'], [2, 'hit'], [3, 'use'], [8, 'map'], [9, 'pause'], [10, 'sprint'], [4, 'radio'], [5, 'horn'], [11, 'camera'], [12, 'phone']];
      for (const [b, a] of map) { const d = !!gp.buttons[b]?.pressed; if (d && !this.pads[b]) this.press.add(a); if (a === 'sprint' || a === 'horn') { if (d) this.held.add(a); else if (this.pads[b]) this.held.delete(a); } this.pads[b] = d; }
    }
    if (!this.enabled) { this.mx = this.my = this.steer = this.thr = this.brk = 0; this.hand = false; this.lookX = this.lookY = 0; this.kSteer = 0; return; }
    let x = ax + gx + this.joyX, y = ay + gy + this.joyY; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.mx = x; this.my = y;
    // цифровой руль набирает угол постепенно
    const tgt = clamp(ax + this.vSteer, -1, 1), rate = Math.abs(tgt) < 0.01 || Math.sign(tgt) !== Math.sign(this.kSteer) ? 7.5 : 3.6; this.kSteer += clamp(tgt - this.kSteer, -rate * dt, rate * dt);
    const raw = this.steerSmooth ? this.kSteer : tgt;
    this.steer = clamp(raw + gx + (this.tilt ?? 0), -1, 1);
    this.thr = clamp((ay > 0 ? 1 : 0) + gt + this.vThr, 0, 1); this.brk = clamp((ay < 0 ? 1 : 0) + gb + this.vBrk, 0, 1); this.hand = k('Space') || gh || this.vHand;
  }
  end() { this.press.clear(); this.lookX = this.lookY = this.zoom = 0; }
}
