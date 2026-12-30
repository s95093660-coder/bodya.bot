// Сетевой протокол: события — JSON, движение — короткие двоичные кадры (15 байт на игрока).
import type { Save } from './economy.ts';

export const PROTO = 1;
/** Порядок важен: по сети едет номер. Новые добавлять только в конец. */
export const NET_CARS = ['strizh', 'nerpa', 'volna', 'nord', 'krab', 'pelikan', 'val', 'baklan', 'katran', 'kosatka', 'morzh', 'kit', 'iskra', 'laguna', 'burevestnik', 'utes', 'bars', 'shtorm'];
export const NET_MODES = ['free', 'moto', 'seat', 'carry', 'fish', 'swim', 'down', 'talk', 'phone', 'wave', 'dance', 'cheer', 'bench', 'work', 'handsup'];
export const FLAG = { lights: 1, siren: 2, brake: 4, horn: 8, sprint: 16 } as const;
/** Положение игрока. car: 0 — пешком, иначе номер машины + 1. */
export interface Pose { x: number; y: number; z: number; yaw: number; vx: number; vz: number; car: number; mode: number; steer: number; flags: number }
export const POSE_BYTES = 15;
const cl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function putPose(d: DataView, o: number, p: Pose) {
  d.setInt16(o, cl(Math.round(p.x * 32), -32768, 32767)); d.setInt16(o + 2, cl(Math.round(p.y * 64), -32768, 32767)); d.setInt16(o + 4, cl(Math.round(p.z * 32), -32768, 32767));
  let a = p.yaw / (Math.PI * 2); a -= Math.floor(a); d.setUint16(o + 6, Math.round(a * 65535)); d.setInt8(o + 8, cl(Math.round(p.vx), -127, 127)); d.setInt8(o + 9, cl(Math.round(p.vz), -127, 127));
  d.setUint8(o + 10, p.car); d.setUint8(o + 11, p.mode); d.setInt8(o + 12, cl(Math.round(p.steer * 127), -127, 127)); d.setUint8(o + 13, p.flags); d.setUint8(o + 14, 0);
}
export function getPose(d: DataView, o: number): Pose {
  return { x: d.getInt16(o) / 32, y: d.getInt16(o + 2) / 64, z: d.getInt16(o + 4) / 32, yaw: (d.getUint16(o + 6) / 65535) * Math.PI * 2, vx: d.getInt8(o + 8), vz: d.getInt8(o + 9), car: d.getUint8(o + 10), mode: d.getUint8(o + 11), steer: d.getInt8(o + 12) / 127, flags: d.getUint8(o + 13) };
}
export const MSG_POSE = 1, MSG_SNAP = 2;
/** Кадр клиента: тип + положение. */
export function packPose(p: Pose): ArrayBuffer { const b = new ArrayBuffer(1 + POSE_BYTES), d = new DataView(b); d.setUint8(0, MSG_POSE); putPose(d, 1, p); return b; }
/** Кадр сервера: тип, время (мс, 32 бита), число игроков, затем номер и положение каждого. */
export function packSnap(t: number, list: { id: number; p: Pose }[]): ArrayBuffer {
  const b = new ArrayBuffer(6 + list.length * (2 + POSE_BYTES)), d = new DataView(b); d.setUint8(0, MSG_SNAP); d.setUint32(1, t >>> 0); d.setUint8(5, list.length);
  let o = 6; for (const q of list) { d.setUint16(o, q.id); putPose(d, o + 2, q.p); o += 2 + POSE_BYTES; } return b;
}
export function readSnap(b: ArrayBuffer): { t: number; list: { id: number; p: Pose }[] } | null {
  const d = new DataView(b); if (d.byteLength < 6 || d.getUint8(0) !== MSG_SNAP) return null; const n = d.getUint8(5), list: { id: number; p: Pose }[] = []; if (d.byteLength < 6 + n * (2 + POSE_BYTES)) return null;
  for (let i = 0, o = 6; i < n; i++, o += 2 + POSE_BYTES) list.push({ id: d.getUint16(o), p: getPose(d, o + 2) }); return { t: d.getUint32(1), list };
}

/** Внешний вид машины игрока — то, что видят остальные. */
export interface CarSkin { id: string; paint: string; plate: string; rim: number; spoiler: number; neon: string; livery: string; board?: string; /** отделка, плёнка, её цвет, тонировка */ fin?: number; wrap?: number; wrapC?: string; tint?: number }
/** Отпечаток важной части состояния: по нему сервер замечает расхождение с клиентом. */
export function stateHash(s: Save): number {
  const v = [s.rub, s.pearl, s.xp, s.story, s.cars.length, s.homes.length, s.cloth.length, s.fish.length, s.shells.length, s.season.free.length + s.season.prem.length, Object.values(s.biz).reduce((a, b) => a + b.lvl, 0), s.book.length * 2 + (s.work ? 1 : 0), s.thief.xp, s.thief.n, s.thief.bag.length, s.thief.tools.length * 10 + s.thief.rec]; let h = 2166136261;
  for (const x of v) { let n = Math.round(x); for (let i = 0; i < 5; i++) { h = Math.imul(h ^ (n & 255), 16777619); n = Math.floor(n / 256); } } return h >>> 0;
}
export interface PeerInfo { id: number; name: string; lvl: number; vip: boolean; look: import('./wardrobe.ts').Look; car: CarSkin | null }
export type ServerMsg =
  | { t: 'welcome'; id: number; token: string; save: Save; now: number; n: number; count: number; fresh: boolean; can: { shop: boolean; ads: boolean } }
  | { t: 'ok'; n: number } | { t: 'save'; n: number; s: Save; err?: string }
  | ({ t: 'peer' } & PeerInfo) | { t: 'gone'; id: number } | { t: 'count'; n: number }
  | { t: 'chat'; id: number; name: string; m: string; c: string } | { t: 'sys'; m: string; big?: boolean }
  | { t: 'top'; l: { name: string; xp: number; vip?: boolean }[] } | { t: 'promo'; ok: boolean; err?: string; text?: string }
  | { t: 'pay'; id: string; url?: string; err?: string; /** сервер просит почту для чека */ mail?: boolean } | { t: 'paid'; id: string; sku: string } | { t: 'link'; code: string } | { t: 'pong'; c: number; now: number } | { t: 'kick'; why: string; /** профиля больше нет, ключ пора забыть */ lost?: boolean };
