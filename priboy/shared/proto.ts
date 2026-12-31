// Сетевой протокол: события — JSON, движение — короткие двоичные кадры (15 байт на игрока).
import type { Save } from './economy.ts';
import type { Look } from './wardrobe.ts';

export const PROTO = 2;
/** Порядок важен: по сети едет номер. Новые добавлять только в конец. */
export const NET_CARS = ['strizh', 'nerpa', 'volna', 'nord', 'krab', 'pelikan', 'val', 'baklan', 'katran', 'kosatka', 'morzh', 'kit', 'iskra', 'laguna', 'burevestnik', 'utes', 'bars', 'shtorm'];
export const NET_MODES = ['free', 'moto', 'seat', 'carry', 'fish', 'swim', 'down', 'talk', 'phone', 'wave', 'dance', 'cheer', 'bench', 'work', 'handsup'];
/** Сколько друзей садится в машину, не считая водителя. */
export const SEATS: Record<string, number> = { nord: 3, baklan: 3, iskra: 3, volna: 3, nerpa: 3, burevestnik: 3, laguna: 3, val: 3, utes: 3, bars: 3, katran: 1, kosatka: 1, krab: 1, pelikan: 1, kit: 1, strizh: 1, shtorm: 1, morzh: 8 };
export const TEAM_MAX = 4, FRIENDS_MAX = 100, OWN_PLACES = 12, OWN_PLACES_VIP = 24;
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
/** 3 — «дорога водителя»: машины вокруг него, которые видит и пассажир. Сервер её не разбирает, а передаёт едущим в той же машине. */
export const MSG_POSE = 1, MSG_SNAP = 2, MSG_ROAD = 3, ROAD_MAX = 24, ROAD_CAR = 15, ROAD_BYTES = 6 + ROAD_MAX * ROAD_CAR;
/** Машина из потока водителя: её видят и пассажиры. flags: 1 фары, 2 мигалка, 4 тормоз, 8 поворотник или аварийка. */
export interface RoadCar { id: number; car: number; livery: number; paint: number; flags: number; x: number; z: number; yaw: number; v: number }
const i16 = (v: number) => cl(Math.round(v), -32768, 32767);
export function packRoad(t: number, l: RoadCar[]): ArrayBuffer {
  const n = Math.min(l.length, ROAD_MAX), b = new ArrayBuffer(6 + n * ROAD_CAR), d = new DataView(b); d.setUint8(0, MSG_ROAD); d.setUint8(1, n); d.setUint32(2, t >>> 0);
  for (let i = 0, o = 6; i < n; i++, o += ROAD_CAR) {
    const c = l[i]; d.setUint16(o, c.id & 65535); d.setUint8(o + 2, c.car); d.setUint8(o + 3, (c.livery << 4) | (c.flags & 15)); d.setUint8(o + 4, (c.paint >> 16) & 255); d.setUint16(o + 5, c.paint & 65535);
    d.setInt16(o + 7, i16(c.x * 16)); d.setInt16(o + 9, i16(c.z * 16)); d.setInt16(o + 11, i16(Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)) * 10000)); d.setInt16(o + 13, i16(c.v * 256));
  }
  return b;
}
export function readRoad(b: ArrayBuffer): { t: number; l: RoadCar[] } | null {
  const d = new DataView(b); if (d.byteLength < 6 || d.getUint8(0) !== MSG_ROAD) return null; const n = d.getUint8(1), l: RoadCar[] = []; if (n > ROAD_MAX || d.byteLength < 6 + n * ROAD_CAR) return null;
  for (let i = 0, o = 6; i < n; i++, o += ROAD_CAR) { const f = d.getUint8(o + 3); l.push({ id: d.getUint16(o), car: d.getUint8(o + 2), livery: f >> 4, flags: f & 15, paint: (d.getUint8(o + 4) << 16) | d.getUint16(o + 5), x: d.getInt16(o + 7) / 16, z: d.getInt16(o + 9) / 16, yaw: d.getInt16(o + 11) / 10000, v: d.getInt16(o + 13) / 256 }); }
  return { t: d.getUint32(2), l };
}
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
export interface PeerInfo { id: number; /** постоянный номер профиля: по нему узнаём друзей */ pid: number; name: string; lvl: number; vip: boolean; look: Look; car: CarSkin | null; /** едет пассажиром: сетевой номер водителя и место */ ride?: [number, number] }
/** Погода, время и поток машин на личном сервере. hour: −1 — часы идут как у всех. */
export interface World { hour: number; sky: '' | 'clear' | 'clouds' | 'rain' | 'fog'; cars: 0 | 1 | 2 }
export const WORLD: World = { hour: -1, sky: '', cars: 1 };
/** Сервер в списке. tone — номер значка и цвета. */
export interface RoomInfo { id: string; name: string; n: number; max: number; tone: number; /** личный сервер: чей */ host?: string; world?: World }
export interface Card { id: number; name: string; lvl: number; vip: boolean; look: Look }
/** st: ok — друг, in — просится в друзья, out — ждём ответа. room — где он сейчас. */
export interface Friend extends Card { st: 'ok' | 'in' | 'out'; on: boolean; seen: number; room?: { id: string; name: string }; doing?: string }
export interface Mate extends Card { net: number; on: boolean; room: string; roomName: string }
export interface OwnRoom { code: string; name: string; world: World; n: number; max: number; l: { id: number; name: string; lvl: number }[] }
/** Гонка с командой: приглашение, старт, ход и финиш. */
export type TeamRace = { do: 'ask'; id: string; name: string; from: number } | { do: 'start'; id: string; at: number; l: { net: number; id: number; name: string }[] } | { do: 'at'; id: number; k: number } | { do: 'fin'; id: number; place: number; ms: number } | { do: 'off'; id: number; why?: string };
export type ServerMsg =
  | { t: 'welcome'; id: number; pid: number; token: string; save: Save; now: number; n: number; count: number; fresh: boolean; can: { shop: boolean; ads: boolean; /** сервер проверяет покупки Google Play: метка этого профиля */ play?: string }; room: RoomInfo; rooms: RoomInfo[]; /** номер телефона героя и ключ к ссылке-приглашению */ num: string; key: string; asks: number }
  | { t: 'room'; room: RoomInfo; why?: string } | { t: 'rooms'; l: RoomInfo[] } | { t: 'world'; world: World } | { t: 'own'; own: OwnRoom | null }
  | { t: 'tip'; m: string; k?: 'good' | 'bad' | 'info'; i?: string }
  | { t: 'friends'; l: Friend[] } | { t: 'friend'; f: Friend; ev: 'ask' | 'new' | 'on' | 'off' | 'move' | 'gone' }
  | { t: 'team'; lead: number; l: Mate[] } | { t: 'invite'; from: Card; room: string } | { t: 'mates'; l: [number, number, number, number, number][] }
  | { t: 'mark'; id: number; x?: number; z?: number; name?: string } | { t: 'go'; x: number; z: number; yaw: number; name: string }
  | { t: 'ride'; id: number; seat: number; why?: string } | { t: 'share'; rub: number; xp: number; name: string; job: string } | ({ t: 'trace' } & TeamRace)
  | { t: 'ok'; n: number } | { t: 'save'; n: number; s: Save; err?: string }
  | ({ t: 'peer' } & PeerInfo) | { t: 'gone'; id: number } | { t: 'count'; n: number }
  | { t: 'chat'; id: number; pid: number; name: string; m: string; c: string; team?: boolean } | { t: 'sys'; m: string; big?: boolean }
  | { t: 'top'; l: { name: string; xp: number; vip?: boolean }[] } | { t: 'promo'; ok: boolean; err?: string; text?: string }
  | { t: 'pay'; id: string; url?: string; err?: string; /** сервер просит почту для чека */ mail?: boolean } | { t: 'paid'; id: string; sku: string } | { t: 'link'; code: string } | { t: 'pong'; c: number; now: number } | { t: 'kick'; why: string; /** профиля больше нет, ключ пора забыть */ lost?: boolean };
