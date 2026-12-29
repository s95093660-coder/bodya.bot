// Чтение сжатых сеток (.pak): deflate, внутри — разницы между вершинами, разложенные по байтам. Пишет их art/pak.py.
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
interface Tree { count: Uint16Array; sym: Uint16Array }
function tree(len: ArrayLike<number>): Tree { const count = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(len.length); for (let i = 0; i < len.length; i++) count[len[i]]++; count[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + count[i - 1]; for (let i = 0; i < len.length; i++) if (len[i]) sym[off[len[i]]++] = i; return { count, sym }; }
/** Своя распаковка deflate — для браузеров без DecompressionStream. */
export function inflate(src: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size); let p = 0, o = 0, bit = 0, buf = 0, last = 0;
  const bits = (n: number) => { while (bit < n) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; };
  const next = (t: Tree) => { let code = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.sym[at + (code - first)]; at += c; first = (first + c) << 1; code <<= 1; } throw new Error('inflate'); };
  while (!last) {
    last = bits(1); const type = bits(2);
    if (type === 0) { bit = 0; buf = 0; const n = src[p] | (src[p + 1] << 8); p += 4; out.set(src.subarray(p, p + n), o); p += n; o += n; continue; }
    let lit: Tree, dist: Tree;
    if (type === 1) { const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); lit = tree(l); dist = tree(new Uint8Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < nc; i++) cl[ORD[i]] = bits(3); const ct = tree(cl), l = new Uint8Array(nl + nd); for (let i = 0; i < nl + nd; ) { const s = next(ct); if (s < 16) l[i++] = s; else { const v = s === 16 ? l[i - 1] : 0; let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) l[i++] = v; } } lit = tree(l.subarray(0, nl)); dist = tree(l.subarray(nl)); }
    for (;;) { const s = next(lit); if (s < 256) { out[o++] = s; continue; } if (s === 256) break; const n = LB[s - 257] + bits(LX[s - 257]), d = next(dist), q = DB[d] + bits(DX[d]); for (let i = 0; i < n; i++, o++) out[o] = out[o - q]; }
  }
  return out;
}
/** Возвращает исходный файл сеток, каким его записала мастерская. */
export function unpak(raw: Uint8Array): ArrayBuffer {
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength); if (v.getUint32(0, true) !== 0x4b415031) throw new Error('pak'); const size = v.getUint32(4, true), k = v.getUint32(8, true), head = v.getUint32(12, true), out = new ArrayBuffer(size), u8 = new Uint8Array(out), dv = new DataView(out); let p = 16 + k * 16;
  dv.setUint32(0, head, true); u8.set(raw.subarray(p, p + head), 4); p += head;
  for (let s = 0; s < k; s++) {
    const h = v.getUint32(16 + s * 16, true), n = v.getUint32(20 + s * 16, true), at = v.getUint32(24 + s * 16, true), ref = v.getUint32(28 + s * 16, true), t = h & 15, c = (h >> 4) & 255, sh = h >> 12;
    if (t === 1 || t === 4) { const a = new Int16Array(out, at, n * c), r = t === 4 ? new Int16Array(out, ref, n * c) : null; for (let i = 0; i < c; i++, p += n * 2) { let x = 0; for (let j = 0, q = i; j < n; j++, q += c) { const z = raw[p + j] | (raw[p + n + j] << 8); x = ((x + ((z >> 1) ^ -(z & 1))) << 16) >> 16; const y = (r ? x + (r[q] >> sh) : x) << sh; a[q] = y > 32767 ? 32767 : y < -32768 ? -32768 : y; } } }
    else if (t === 2) { const a = new Uint16Array(out, at, n); let hi = 0; for (let j = 0; j < n; j++) { const x = (hi - (raw[p + j] | (raw[p + n + j] << 8))) & 65535; a[j] = x; if (x >= hi) hi = x + 1; } p += n * 2; }
    else if (t === 3) { for (let i = 0; i < c; i++, p += n) { let x = 0; for (let j = 0, q = at + i; j < n; j++, q += c) { x = (x + raw[p + j]) & 255; u8[q] = sh ? Math.min(255, (x << sh) | (x >> (8 - 2 * sh > 0 ? 8 - 2 * sh : 0))) : x; } } }
    else { u8.set(raw.subarray(p, p + n * c), at); p += n * c; }
  }
  return out;
}
async function bytes(url: string): Promise<Uint8Array> {
  if (url.startsWith('data:')) { const s = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  const r = await fetch(url); if (!r.ok) throw new Error('pak ' + r.status); return new Uint8Array(await r.arrayBuffer());
}
export async function loadPak(url: string): Promise<ArrayBuffer> {
  const f = await bytes(url), size = new DataView(f.buffer, f.byteOffset).getUint32(0, true), z = f.subarray(4); let raw: Uint8Array | null = null;
  try { if (typeof DecompressionStream !== 'undefined') raw = new Uint8Array(await new Response(new Blob([z as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch { raw = null; }
  return unpak(raw && raw.length === size ? raw : inflate(z, size));
}
