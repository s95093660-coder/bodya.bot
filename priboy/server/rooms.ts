// Серверы, между которыми выбирает игрок: общие для всех и личные, для своей компании.
import { WORLD, type RoomInfo, type World } from '../shared/proto.ts';
import type { Client } from './hub.ts';

export class Room {
  id: string;
  name: string;
  max: number;
  /** Номер значка и цвета. */
  tone: number;
  /** Чей это сервер: номер игрока. 0 — общий. */
  owner = 0;
  host = '';
  code = '';
  world: World = { ...WORLD };
  /** Подключённые игроки по сетевому номеру. */
  live = new Map<number, Client>();
  /** Кого хозяин выставил и до какого времени им закрыт вход. */
  out = new Map<number, number>();
  /** Когда вышел последний. */
  empty = Date.now();
  /** Последний разосланный счётчик. */
  sent = -1;
  constructor(id: string, name: string, max: number, tone: number) {
    this.id = id;
    this.name = name;
    this.max = max;
    this.tone = tone;
  }
  get full() {
    return this.live.size >= this.max;
  }
  info(): RoomInfo {
    return { id: this.id, name: this.name, n: this.live.size, max: this.max, tone: this.tone, ...(this.owner ? { host: this.host, world: this.world } : {}) };
  }
}

const SKY = ['', 'clear', 'clouds', 'rain', 'fog'] as const;
/** Настройки личного сервера приходят от игрока: пропускаем только известное. */
export function cleanWorld(v: unknown): World {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const hour = Number(o.hour);
  const cars = Number(o.cars);
  return {
    hour: Number.isFinite(hour) && hour >= 0 && hour < 24 ? Math.round(hour * 4) / 4 : -1,
    sky: SKY.find((s) => s === o.sky) ?? '',
    cars: cars === 0 || cars === 2 ? cars : 1,
  };
}
