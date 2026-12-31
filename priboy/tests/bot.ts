import WebSocket from 'ws';
import { apply, type Action, type Save } from '../shared/economy';
import { MSG_ROAD, packPose, PROTO, readSnap, stateHash, type Pose, type RoomInfo, type ServerMsg } from '../shared/proto';

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Настоящий клиент в миниатюре: считает у себя и сверяется с сервером. */
export class Bot {
  port: number; ws!: WebSocket; all: ServerMsg[] = []; snaps: { id: number; p: Pose }[][] = []; roads: Uint8Array[] = []; save!: Save; id = 0; pid = 0; token = ''; n = 0; at = { x: 0, z: 0 }; skew = 0; open = false; fresh = false; room!: RoomInfo; num = ''; key = ''; /** Чужой адрес: сервер за прокси считает подключения по нему. */ ip = '';
  constructor(port: number) { this.port = port; }
  async in(hello: Record<string, unknown> = {}) {
    this.ws = new WebSocket(`ws://127.0.0.1:${this.port}/ws`, this.ip ? { headers: { 'x-forwarded-for': this.ip } } : undefined); this.ws.binaryType = 'arraybuffer'; this.ws.on('close', () => { this.open = false; });
    this.ws.on('message', (d, bin) => {
      if (bin) { const b = new Uint8Array(d as ArrayBuffer); if (b[0] === MSG_ROAD) this.roads.push(b); else this.snaps.push(readSnap(d as ArrayBuffer)!.list); return; }
      const m = JSON.parse(Buffer.from(d as ArrayBuffer).toString()) as ServerMsg; this.all.push(m); if (m.t === 'welcome' || m.t === 'save') this.save = m.t === 'welcome' ? m.save : m.s; if (m.t === 'room' || m.t === 'welcome') this.room = m.room;
    });
    await new Promise((r) => this.ws.once('open', r)); this.open = true; this.ws.send(JSON.stringify({ t: 'hello', v: PROTO, name: 'Бот', story: 0, ...hello }));
    while (!this.all.some((m) => m.t === 'welcome' || m.t === 'kick')) await wait(3); const w = this.all.some((m) => m.t === 'welcome') ? ((await this.wait('welcome')) as Extract<ServerMsg, { t: 'welcome' }>) : null; if (w) { this.id = w.id; this.pid = w.pid; this.num = w.num; this.key = w.key; this.token = w.token; this.n = w.n; this.fresh = w.fresh; } return this;
  }
  /** Ждёт сообщение нужного вида и забирает его. Необязательное условие отбрасывает чужие. */
  async wait(t: ServerMsg['t'], ok: (m: any) => boolean = () => true, ms = 1500): Promise<any> { const T = Date.now() + ms; for (;;) { const i = this.all.findIndex((m) => m.t === t && ok(m)); if (i >= 0) return this.all.splice(i, 1)[0]; if (Date.now() > T) return null; await wait(4); } }
  has(t: ServerMsg['t'], ok: (m: any) => boolean = () => true) { return this.all.some((m) => m.t === t && ok(m)); }
  raw(m: unknown) { this.ws.send(JSON.stringify(m)); }
  async act(a: Action, local = true): Promise<{ ok: boolean; err?: string }> { if (local) apply(this.save, a, Date.now()); const n = ++this.n; this.raw({ t: 'act', n, a, h: stateHash(this.save) }); for (;;) { await wait(3); const i = this.all.findIndex((m) => (m.t === 'ok' || m.t === 'save') && m.n === n); if (i >= 0) { const m = this.all.splice(i, 1)[0] as any; return { ok: m.t === 'ok', err: m.err }; } } }
  pose(x: number, z: number, o: Partial<Pose> = {}) { this.at = { x, z }; this.ws.send(packPose({ x, y: 1, z, yaw: 0, vx: 0, vz: 0, car: 0, mode: 0, steer: 0, flags: 0, ...o })); }
  /** Проезжает путь с разрешённой частотой кадров. */
  async ride(m: number, step = 6) { for (let d = 0; d < m; d += step) { this.pose(this.at.x + step, this.at.z); await wait(56); } }
  out() { this.ws.close(); }
}
