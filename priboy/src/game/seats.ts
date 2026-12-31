// Места в машине: 0 — водитель, дальше пассажиры. Места сзади берутся из настоящего дивана салона.
import type { CarModel } from '../entities/carmesh';
import type { CarSpec } from '../entities/carspec';
import type { Mode } from '../entities/rig';

export interface Seat { seat: [number, number, number]; floor: number; tuck: number; mode: Mode }
/** Ряды кресел в автобусе у водительского борта, спереди назад. */
const ROWS = [2.14, 1.36, 0.58, -0.2];
export function seatAt(s: CarSpec, m: CarModel, n: number): Seat {
  const [x, y, z] = m.seat; if (s.cls === 'moto') return { seat: n ? [x, y + 0.05, z - 0.37] : m.seat, floor: m.floor, tuck: m.tuck, mode: 'moto' };
  if (!n) return { seat: m.seat, floor: m.floor, tuck: m.tuck, mode: 'seat' };
  if (s.cls === 'bus') { const r = ROWS[((n - 1) >> 1) % ROWS.length], f = s.L / 2 - s.fo, Y = Math.min(Math.abs(r - f), Math.abs(r - f + s.wb)) < 0.75 ? 1.2 : 1.08; return { seat: [n % 2 ? 0.93 : 0.53, Y, r], floor: Y - 0.5, tuck: 0, mode: 'ride' }; }
  if (n === 1) return { seat: [-x, y, z], floor: m.floor, tuck: 0, mode: 'ride' };
  const b = m.rec.kit?.find((k) => k[0] === 'bench'); if (!b) return { seat: [-x, y, z], floor: m.floor, tuck: 0, mode: 'ride' };
  return { seat: [(n === 2 ? -0.37 : 0.37) * (b[4] ?? 1), b[2], b[3]], floor: b[2] - 0.33, tuck: 0, mode: 'ride' };
}
