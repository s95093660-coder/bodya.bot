"""Сжатие сеток для игры: разницы между соседними вершинами, байты по плоскостям, потом deflate.
Игра восстанавливает исходный файл байт в байт (src/core/bin.ts), поэтому формат сеток остаётся прежним.

    python pak.py cars|people|rooms <исходный.bin> <итог.pak>
"""
import json, sys, zlib
import numpy as np
RAW, D16, IDX, D8, REF = 0, 1, 2, 3, 4   # как есть; 16 бит разницами; индексы; 8 бит разницами; 16 бит разницами от другого потока

def layout(kind, head, base):
    """Потоки файла: вид, компонент на вершину, число, смещение, сдвиг точности, опорный поток."""
    o = []; pad = lambda k: (k + 3) & ~3
    def cars(r):
        if not r: return
        n, p = r['n'], base + r['o']; o.append((D16, 3, n, p, 1, 0)); p += pad(n * 6); o.append((D16, 2, n, p, 5, 0)); p += pad(n * 4); o.append((RAW, 1, n, p, 0, 0)); p += pad(n); o.append((D8, 1, n, p, 3, 0)); p += pad(n); o.append((IDX, 1, r['i'], p, 0, 0))
    def folk(r):
        n, p = r['n'], base + r['o']; a = p; o.append((D16, 3, n, p, 1, 0)); p += pad(n * 6); o.append((REF, 3, n, p, 1, a)); p += pad(n * 6); o.append((D16, 2, n, p, 0, 0)); p += pad(n * 4)
        for c in (3, 3, 4, 4, 1, 1): o.append((D8, c, n, p, 0, 0)); p += pad(n * c)
        o.append((IDX, 1, r['i'], p, 0, 0)); p += pad(r['i'] * 2)
        if r.get('a'): k = len(head['alt']); o.append((D8, 6 * k, n, p, 0, 0))
    if kind == 'rooms':
        for r in head['parts']:
            n, p = r['n'], base + r['o']
            for t, c, b in ((D16, 4, 8), (D16, 2, 4), (D16, 2, 4), (D8, 4, 4), (D8, 4, 4)): o.append((t, c, n, p, 0, 0)); p += n * b
            o.append((IDX, 1, r['i'], p, 0, 0))
    elif kind == 'cars':
        for c in head['cars'].values(): [cars(r) for k in ('half', 'full', 'turn') for r in c.get(k) or []]; [cars(r) for q in (c.get('parts') or {}).values() for r in q]
        [cars(r) for k in ('rims', 'kit') for q in head[k].values() for r in q]
    else: [folk(r) for q in head['parts'].values() for r in q.values()]
    return sorted(o, key=lambda s: s[3])

def pak(kind, src, dst):
    b = bytearray(open(src, 'rb').read()); n = int.from_bytes(b[:4], 'little'); head = json.loads(b[4:4 + n]); S = layout(kind, head, 4 + n); body = []; done = {}; zz = lambda d: ((d << 1) ^ (d >> 15)).astype('<u2'); planes = lambda u, c: [u[..., i].astype('<u2').reshape(-1, 1).view('u1')[:, k].tobytes() for i in range(c) for k in (0, 1)]
    for t, c, m, p, sh, ref in S:
        if t in (D16, REF):
            a = np.frombuffer(b, '<i2', m * c, p).reshape(m, c).astype(int); q = np.round(a / (1 << sh)).astype(int)
            if t == REF: q = q - done[ref]
            else: done[p] = q
            d = np.diff(q, axis=0, prepend=0); d = ((d + 32768) & 65535) - 32768; body += planes(zz(d.astype('<i2').astype(int)), c)
        elif t == IDX: a = np.frombuffer(b, '<u2', m, p).astype(int); hi = np.maximum.accumulate(np.concatenate([[-1], a]))[:-1] + 1; d = hi - a; body += planes(d.reshape(-1, 1), 1)
        elif t == D8: a = np.frombuffer(b, 'u1', m * c, p).reshape(m, c).astype(int); a = np.minimum(np.round(a / (1 << sh)).astype(int), 255 >> sh) if sh else a; d = np.diff(a, axis=0, prepend=0) & 255; body += [d[:, i].astype('u1').tobytes() for i in range(c)]
        else: body.append(bytes(b[p:p + m * c]))
    T = np.array([[t | c << 4 | sh << 12, m, p, ref] for t, c, m, p, sh, ref in S], '<u4'); raw = np.array([0x4b415031, len(b), len(S), n], '<u4').tobytes() + T.tobytes() + bytes(b[4:4 + n]) + b''.join(body); z = zlib.compressobj(9, zlib.DEFLATED, -15, 9); out = z.compress(raw) + z.flush(); open(dst, 'wb').write(np.array([len(raw)], '<u4').tobytes() + out); print(dst.split('/')[-1], len(b) // 1024, '→', len(out) // 1024, 'КБ')
if __name__ == '__main__': pak(*sys.argv[1:4])
