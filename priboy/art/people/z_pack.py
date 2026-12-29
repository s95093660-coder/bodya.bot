"""Сборка: атлас цвета 4096×2560, атлас нормалей 2048×1280 и двоичный файл сеток. z_pack.py [--shot]"""
from fin import *
OUT = os.environ.get('PRIBOY_OUT', os.path.join(ROOT, '../../src/assets/people')); os.makedirs(OUT, exist_ok=True); AW, AH = 4096, 2560; t0 = time.time()
TOPS = 'tee stripe teeprint shirt palm hoodie hoodieprint bomber track denim leather suit police medic vest puffer storm overall santa shadow'.split(); LOWS = 'jeans pants jogger cargo'.split(); GEO = dict(tee='tee', stripe='tee', teeprint='tee', vest='tee', shirt='shirt', palm='shirt', police='shirt', medic='shirt', overall='shirt', hoodie='hoodie', hoodieprint='hoodie', storm='hoodie', bomber='jacket', track='jacket', denim='jacket', leather='jacket', santa='jacket', shadow='jacket', suit='suit', puffer='puffer', jeans='jeans', pants='pants', cargo='pants', jogger='jogger', shorts='shorts', shortsj='shorts')
col = np.zeros((AH, AW, 4), 'f4'); col[..., 3] = 0.5; nrm = np.zeros((AH, AW, 3), 'f4'); nrm[:] = (0.5, 0.5, 1.0); SLOT = {}
def place(n, x, y, rgb, nr=None): h, w = rgb.shape[:2]; col[y:y + h, x:x + w] = rgb; SLOT[n] = [x, y]; nr is not None and nrm.__setitem__((slice(y, y + h), slice(x, x + w)), nr)
for i, n in enumerate(TOPS): d = np.load(WORK + f'/t_{n}.npz'); place(n, (i % 5) * 768, (i // 5) * 512, d['rgb'], d['nrm'])
for i, n in enumerate(LOWS): d = np.load(WORK + f'/t_{n}.npz'); place(n, i * 512, 2048, d['rgb'], d['nrm'])
for i, n in enumerate(('shorts', 'shortsj')):  # шорты вдвое ниже по высоте
    d = np.load(WORK + f'/t_{n}.npz'); half = lambda a: a.reshape(256, 2, 512, a.shape[2]).mean(1); place(n, 2048, 2048 + i * 256, half(d['rgb'].astype('f4')), half(d['nrm'].astype('f4')))
fc = np.load(WORK + '/face.npz'); place('headm', 2560, 2048, fc['rgb_m'], fc['nrm_m']); place('headf', 3072, 2048, fc['rgb_f'], fc['nrm_f'])
hm = np.load(WORK + '/hairmap.npz')['rgba']; place('hair', 3840, 0, hm)
r = np.random.default_rng(1); g_ = lambda s: (lambda a: a / a.std())(ndi.gaussian_filter(r.normal(size=(256, 256)), s, mode='wrap')); sk = 0.80 * (1 + 0.014 * g_(1) + 0.016 * g_(6) + 0.016 * g_(24)); skin = np.dstack([sk * (1 + 0.012 * g_(18)), sk * (1 - 0.010 * g_(18)), sk * (1 - 0.014 * g_(12)), np.full_like(sk, 0.5)]); p = g_(1.0); gy, gx = np.gradient(p); flat = lambda a: a.reshape(128, 2, 256, -1).mean(1); place('skin', 3840, 512, flat(np.clip(skin, 0, 1)), flat(np.clip(np.dstack([0.5 - gx * 0.07, 0.5 - gy * 0.07, np.full_like(gx, 0.98)]), 0, 1))); place('eye', 3840, 768, fc['eye'])
import glob
for p in sorted(glob.glob(WORK + '/xt_*.npz')): d = np.load(p); place(os.path.basename(p)[3:-4], *[int(q) for q in d['pos']], d['rgb'].astype('f4'), d['nrm'].astype('f4'))
for n, q in dict(x_crown='misc', x_shades='misc', x_glasses='misc', x_chain='misc', x_phones='phones').items(): SLOT[n] = SLOT[q]
# ---------- сетки ----------
blob = bytearray(); parts = {}
def add(name, q, v, f, n, nf, w, uv, idx, ao=None, zone=None, top=None, alt=None):
    k = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, k, 1); ww = np.maximum(ww, 0); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-9); wi = np.floor(ww * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); G = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)  # в игру: y вверх, лицо в +z
    N = len(v); assert N < 65536; q16 = lambda a: np.clip(np.round(G(a) * 10000), -32767, 32767).astype('<i2'); n8 = lambda a: np.clip(np.round(G(a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)) * 127), -127, 127).astype('i1')
    if top is not None: o = np.argsort(top, kind='stable'); idx = idx[o]; nt = int((~top).sum()) * 3
    else: nt = 0
    rec = dict(n=N, i=int(len(idx) * 3), o=len(blob)); 
    if top is not None: rec['c'] = nt
    for a in (q16(v), q16(f), np.clip(np.round(uv * 8), 0, 65535).astype('<u2'), n8(v * 0 + n), n8(nf), k.astype('u1'), wi.astype('u1'), np.clip(np.round((np.ones(N) if ao is None else ao) * 255), 0, 255).astype('u1'), np.clip(np.round((np.zeros(N) if zone is None else zone) * 255), 0, 255).astype('u1')):
        blob.extend(a.tobytes()); 
        while len(blob) % 4: blob.append(0)
    blob.extend(idx.astype('<u2').tobytes())
    while len(blob) % 4: blob.append(0)
    if alt is not None:  # поправки под толщину одежды: по 3 байта на вершину для каждой вещи из ALT
        rec['a'] = 1; blob.extend(np.stack([alt[..., 0], alt[..., 2], np.clip(-alt[..., 1].astype(int), -127, 127).astype('i1')], 2).tobytes())
        while len(blob) % 4: blob.append(0)
    parts.setdefault(name, {})[str(q)] = rec
SHOE = {k: [bvhtree.BVHTree.FromPolygons([tuple(p) for p in x[k + '0']], [tuple(int(i) for i in t) for t in x['idx0']]) for x in (np.load(WORK + f'/x_s_{n}.npz') for n in ('sneakers', 'boots', 'oxford'))] for k in 'vf'}
def overshoe(v, idx, k):
    """Низ штанин обходит задник и щиколотку любой обуви: раздвигается от оси ноги, но не дальше 26 мм."""
    J_ = rig['j_' + ('m' if k == 'v' else 'f')]; push = np.zeros(len(v)); D_ = np.zeros((len(v), 3)); low = np.where(v[:, 2] < 0.185)[0]
    for i in low:
        p = v[i]; a = J_[BI['footL' if p[0] > 0 else 'footR']]; d = np.array([p[0] - a[0], p[1] - a[1], 0.0]); r = np.linalg.norm(d); d /= max(r, 1e-6); D_[i] = d; o = np.array([a[0], a[1], p[2]])
        for t in SHOE[k]:
            h = t.ray_cast(Vector(o + d * 0.15), Vector(-d), 0.15)
            if h[0] is not None and 0.15 - h[3] - r < 0.030: push[i] = max(push[i], 0.15 - h[3] + 0.0045 - r)
    push = np.clip(push, 0, 0.026); e = np.unique(np.sort(np.concatenate([idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]]]), 1), axis=0); _, inv = np.unique(np.round(v * 1e5).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); m = inv.max() + 1; P = np.zeros(m); np.maximum.at(P, inv, push); e = np.unique(np.sort(inv[e], 1), axis=0); e = e[e[:, 0] != e[:, 1]]; deg = np.maximum(np.bincount(e.ravel(), minlength=m), 1); Q = P.copy()
    for _ in range(5): s_ = np.zeros(m); np.add.at(s_, e[:, 0], Q[e[:, 1]]); np.add.at(s_, e[:, 1], Q[e[:, 0]]); Q = np.maximum(P, s_ / deg)
    return v + D_ * (Q[inv] * (v[:, 2] < 0.185))[:, None]
rig = np.load(WORK + '/rig.npz')
for n in sorted(set(GEO.values())):
    d = dict(np.load(WORK + f'/c_{n}.npz'))
    if n in ('tee', 'shirt', 'hoodie', 'jacket', 'suit', 'puffer'):
        for q in '012': d['v' + q] = collar(d['v' + q], 'm', n); d['f' + q] = collar(d['f' + q], 'f', n)
    else:
        for q in '012': d['v' + q], d['f' + q] = calm(d['v' + q], d['idx' + q], 1.0), calm(d['f' + q], d['idx' + q], 0.944)
        if n in ('jeans', 'pants', 'jogger'):
            for q in '012': d['v' + q], d['f' + q] = overshoe(d['v' + q], d['idx' + q], 'v'), overshoe(d['f' + q], d['idx' + q], 'f')
    for q in '012': uv = d['uv' + q].copy(); n == 'shorts' and uv.__setitem__((slice(None), 1), uv[:, 1] / 2); add(n, q, d['v' + q], d['f' + q], d['n' + q], d['nf' + q], d['w' + q], uv, d['idx' + q])
b = np.load(WORK + '/body.npz')
hem = {n: [round(float(np.load(WORK + f'/c_{n}.npz')[k][:, 2].min()), 4) for k in ('v0', 'f0')] for n in sorted(set(GEO[t] for t in TOPS))}
lerp = lambda a, b, t: a + (b - a) * t
for n in ('head', 'arm', 'hand', 'leg'):
    for q in '012':
        if f'{n}_v{q}' not in b.files: continue
        x = b[f'{n}_x{q}']; ao_ = (x[:, 0] + x[:, 1]) / 2; zone = None; aov = np.clip(ao_, 0, 1) ** 0.7
        if n == 'head':  # зоны: 1 — линия роста, 0.5 — брови, 0 — щетина; у ушей затенение по вершинам
            r_ = b[f'head_r{q}']; ax = np.abs(r_[:, 0]); brow = (ax > 0.005) & (ax < 0.072) & (r_[:, 2] > 1.690) & (r_[:, 2] < 1.728) & (r_[:, 1] < -0.085); zone = np.where(x[:, 2] > 0.35, 1.0, np.where(brow, 0.5, 0.0)); ear = (ax > 0.0785) & (r_[:, 2] > 1.625) & (r_[:, 2] < 1.697) & (r_[:, 1] > -0.064) & (r_[:, 1] < -0.014); aov = np.where(ear, np.clip(ao_, 0.12, 1) ** 0.9, 1.0)
        V, Fm, N0, N1, uv = (b[f'{n}_{k}{q}'].copy() for k in ('v', 'f', 'n', 'nf', 'uv')); ix, wt_ = b[f'{n}_idx{q}'], b[f'{n}_w{q}']
        if n == 'leg':  # выше края шорт и юбки ногу не видно, там её нет
            ix = ix[V[ix, 2].min(1) < 0.560]; use = np.unique(ix); mp = np.full(len(V), -1); mp[use] = np.arange(len(use)); ix = mp[ix]; V, Fm, N0, N1, uv, wt_, aov = V[use], Fm[use], N0[use], N1[use], uv[use], wt_[use], aov[use]
        if n == 'head': al = np.load(WORK + '/neck.npz')['alt' + q].astype(int); V += al[0] / 2000; Fm += al[6] / 2000; al = np.clip(np.concatenate([al[1:6] - al[0], al[7:12] - al[6]]), -127, 127).astype('i1')  # под воротом шея утоплена
        else:
            uv[:, 1] /= 2; k = np.zeros(len(V))  # под рукавом и штаниной шорт тело тоньше
            if n == 'arm': J_ = rig['j_m']; S_ = np.where(V[:, 0] > 0, 1, -1); A_ = np.where(S_[:, None] > 0, J_[BI['armL']], J_[BI['armR']]); D_ = np.where(S_[:, None] > 0, J_[BI['foreL']] - J_[BI['armL']], J_[BI['foreR']] - J_[BI['armR']]); D_ /= np.linalg.norm(D_, axis=1, keepdims=True); k = 0.0085 * smoothstep(0.205, 0.150, ((V - A_) * D_).sum(1))
            if n == 'leg':
                k = 0.0100 * smoothstep(0.520, 0.565, V[:, 2])
                for X_, jk, yw in ((V, 'm', 0.363), (Fm, 'f', 0.26)):  # стопа внутри обуви тоньше самой узкой пары
                    S_ = np.where(X_[:, :1] > 0, 1.0, -1.0); A_ = np.where(S_ > 0, rig['j_' + jk][BI['footL']], rig['j_' + jk][BI['footR']])[:, :2]; ax_ = np.c_[S_ * math.sin(yw), -np.ones(len(X_)) * math.cos(yw)]; bx_ = np.c_[-ax_[:, 1], ax_[:, 0]]; d_ = X_[:, :2] - A_; t_ = smoothstep(0.108, 0.080, X_[:, 2]); u_ = (d_ * ax_).sum(1); w_ = (d_ * bx_).sum(1); X_[:, :2] = A_ + ax_ * lerp(u_, np.clip(u_, -0.036, 0.030), t_)[:, None] + bx_ * lerp(w_, np.clip(w_, -0.025, 0.025), t_)[:, None]
            V -= N0 * k[:, None]; Fm -= N1 * k[:, None]
        add(n, q, V, Fm, N0, N1, wt_, uv, ix, aov, zone, alt=al if n == 'head' else None)
for n in ('buzz', 'short', 'side', 'long', 'tail', 'curly', 'bob', 'back', 'bun', 'braids', 'beard', 'must'):
    h = np.load(WORK + f'/h_{n}.npz')
    for q in '012':
        if 'v' + q in h.files: add('h_' + n, q, h['v' + q], h['f' + q], h['n' + q], h['nf' + q], h['w' + q], np.clip(h['uv' + q], 0, 1) * [255, 511] + 0.5, h['idx' + q], h['ao' + q], None, h['top' + q])
for p in sorted(glob.glob(WORK + '/x_*.npz')):
    x = np.load(p)
    for q in '012': add(os.path.basename(p)[2:-4], q, *[x[a + q] for a in ('v', 'f', 'n', 'nf', 'w', 'uv', 'idx')], x['ao' + q], alt=x['alt' + q] if 'alt' + q in x.files else None)
# ресницы: полоска вдоль верхнего века
L_ = {}
for k, ln in (('m', 0.0030), ('f', 0.0060)):
    P = fc['lid_' + k]; m = len(P); t = np.linspace(0, 1, m)[:, None]; dr = np.hstack([-0.15 + 0.75 * t, -np.ones((m, 1)), 0.25 + 0.45 * t]); dr /= np.linalg.norm(dr, axis=1, keepdims=True); tip = P + dr * ln * (0.55 + 0.45 * np.sin(np.pi * np.clip(t * 0.8 + 0.2, 0, 1))); one = np.stack([P + [0, 0.0006, 0], tip], 1).reshape(-1, 3); L_[k] = np.vstack([one, one * [-1, 1, 1]])
m = len(fc['lid_m']); idx = np.array([[a + o, a + o + 1, a + o + 3] if q == 0 else [a + o, a + o + 3, a + o + 2] for o in (0, 2 * m) for a in range(0, 2 * m - 2, 2) for q in (0, 1)]); n_ = np.tile([0, -0.55, 0.83], (4 * m, 1)); w_ = np.zeros((4 * m, 17)); w_[:, 4] = 1; u_ = np.tile(np.repeat(np.linspace(0, 1, m), 2), 2) * 38 + 2 + 256 / 6 * 3; vv_ = np.tile([0.62, 1.0], 2 * m) * 511; add('lash', '0', L_['m'], L_['f'], n_, n_, w_, np.stack([u_, vv_], 1), idx)
G = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]; J = {k: [G(p) for p in rig['j_' + k][:17]] for k in 'mf'}; hand = {k: {S: [G(q) for q in rig[f'hand{S}_{k}']] for S in 'LR'} for k in 'mf'}; eyes = {k: dict(c=G(D['eye_' + k]), r=round(float(D['eyeR_' + k]), 4), m=[round(float(fc['mouth_' + k][1]), 4), round(float(-fc['mouth_' + k][0]), 4)]) for k in 'mf'}
head = json.dumps(dict(atlas=[AW, AH], slot=SLOT, geo=GEO, parts=parts, joints=J, hand=hand, eyes=eyes, hem=hem, alt=['shirt', 'hoodie', 'jacket', 'suit', 'puffer']), separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4); open(WORK + '/people.bin', 'wb').write(np.array([len(head)], '<u4').tobytes() + head + bytes(blob)); import sys as _s; _s.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from pak import pak; pak('people', WORK + '/people.bin', OUT + '/people.pak')
to8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype('uint8'); Image.fromarray(to8(col), 'RGBA').save(OUT + '/people.webp', quality=86, method=4, alpha_quality=80); Image.fromarray(to8(nrm)).resize((AW // 2, AH // 2), Image.BOX).save(OUT + '/people-n.webp', quality=82, method=4)
log('сетки', len(blob) // 1024, 'КБ, сжато', os.path.getsize(OUT + '/people.pak') // 1024, 'КБ; цвет', os.path.getsize(OUT + '/people.webp') // 1024, 'КБ; нормали', os.path.getsize(OUT + '/people-n.webp') // 1024, 'КБ;', round(time.time() - t0, 1), 'с')
if '--shot' in sys.argv: Image.fromarray(to8(np.clip(col[..., :3] * np.array([0.9, 0.9, 0.9]) , 0, 1))).resize((2048, 1280), Image.LANCZOS).save(os.environ.get('SHOTS', WORK) + '/atlas.png'); Image.fromarray(to8(nrm)).resize((2048, 1280), Image.LANCZOS).save(os.environ.get('SHOTS', WORK) + '/atlasn.png')
