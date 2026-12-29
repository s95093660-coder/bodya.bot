"""Этап Г. Сборка вещи: d_cloth.py <имя>. Воротник, подгибы, три уровня детализации, веса, карта посадки."""
import kit; kit.clear()
from fin import *
name = sys.argv[1]; t0 = time.time(); g = np.load(WORK + f'/g_{name}.npz'); rest, vm = g['rest'], g['m']; F = [tuple(int(i) for i in f if i >= 0) for f in g['faces']]
TOPS = ('tee', 'shirt', 'hoodie', 'jacket', 'suit', 'puffer'); kind = 'top' if name in TOPS else 'low'; H = M.H
LODS = dict(tee=(1500, 560, 190), shirt=(1900, 640, 210), hoodie=(2000, 660, 220), jacket=(2100, 660, 220), suit=(2000, 680, 220), puffer=(2600, 760, 230), jeans=(1700, 560, 180), pants=(1600, 540, 180), jogger=(1700, 560, 180), shorts=(900, 340, 120))[name]
COLLAR = dict(tee='rib', shirt='shirt', hoodie='hood', jacket='stand', suit='suit', puffer='high').get(name)
o = new_mesh(name, vm, F); n0 = normals(o); B0 = loops(o)
if kind == 'top':
    ta = np.where(rest[:, 0] > 0, arm_param(M, rest, 'L')[0], arm_param(M, rest, 'R')[0]); am = s_arm(rest) > 0; z = rest[:, 2]; w = smoothstep(PIT + 0.03, PIT + 0.11, z); vv = z + w * 0.55 * (0.09 - np.abs(rest[:, 1] - side_y(z))); meta = dict(z0=float(vv[~am].min()) - 0.004, z1=float(vv[~am].max()) + 0.004, t0=float(ta[am].min()) - 0.004, t1=float(ta[am].max()) + 0.004)
else: meta = dict(z0=float(rest[:, 2].min()) - 0.004, z1=float(rest[:, 2].max()) + 0.004)
# затенение считаем на исходной сетке и везём вторым компонентом слоя
body_tree = bvhtree.BVHTree.FromPolygons([tuple(p) for p in M.v], FACES); self_tree = bvhtree.BVHTree.FromPolygons([tuple(p) for p in vm], F)
occ = ao(vm, n0, [self_tree, body_tree]); E = edges(o); lap = np.zeros_like(vm); np.add.at(lap, E[:, 0], vm[E[:, 1]] - vm[E[:, 0]]); np.add.at(lap, E[:, 1], vm[E[:, 0]] - vm[E[:, 1]]); deg = np.bincount(E.ravel(), minlength=len(vm)); el = np.linalg.norm(vm[E[:, 0]] - vm[E[:, 1]], axis=1).mean(); curv = -(lap * n0).sum(1) / np.maximum(deg, 1) / el * 6; curv = smooth_attr(o, curv[:, None], 1)[:, 0]
li = np.empty(len(o.data.loops), 'i'); o.data.loops.foreach_get('vertex_index', li)
for nm, c in (('rxy', rest[:, :2]), ('rz', np.stack([rest[:, 2], occ], 1)), ('cv', np.stack([curv, curv], 1))): l = o.data.uv_layers.new(name=nm); l.data.foreach_set('uv', c[li].astype('f').ravel())
charts = chart_top if kind == 'top' else chart_low; size = TOP if kind == 'top' else LOW
# подробная сетка -> карты в развёртке
mh = subdiv(o, 1); hv, hl, hs, hc = mesh_arrays(mh); hf = tris(faces_of(hl, hs, hc)); hr = np.zeros((len(hv), 5)); a, b_, c_ = (loop_uv(mh, q) for q in ('rxy', 'rz', 'cv')); hr[hl, 0:2] = a; hr[hl, 2] = b_[:, 0]; hr[hl, 3] = b_[:, 1]; hr[hl, 4] = c_[:, 0]; A = np.hstack([hr, hv, vnormals(hv.astype(float), hf)]); A, T, ch = charts(A, hf, meta); UV = corner_uv(A, T, ch, meta, kind); right = A[T][:, :, 0].mean(1) < 0; skip = right & ((ch == 2) if kind == 'top' else True); hi, ok1 = raster(size, UV, A[T][:, :, 3:], skip)
def attach_low(v, f, r):
    """Разрез по швам, веса, женская форма, подгиб краёв."""
    A = np.hstack([r, v]); A, T, ch = charts(A, f, meta); UV = corner_uv(A, T, ch, meta, kind); r, v = A[:, :3], A[:, 3:6]; n = vnormals(v, T); w = SM.weights(r); fem = to_female(v, 0.004); nf = vnormals(fem, T); src, uv, idx = welded(A, T, ch, UV); return dict(v=v, f=fem, n=n, nf=nf, w=w, T=T, ch=ch, UV=UV, src=src, uv=uv, idx=idx, r=r)
def lod_weights(w):
    fing = {'L': ['fingL', 'tipL', 'thumbL'], 'R': ['fingR', 'tipR', 'thumbR']}; w = w.copy()
    for S in 'LR':
        for q in fing[S]: w[:, BI['hand' + S]] += w[:, BI[q]]
    if kind == 'low':
        for S in 'LR': q = w[:, BI['foot' + S]] * 0.8; w[:, BI['foot' + S]] -= q; w[:, BI['shin' + S]] += q  # штанина идёт за голенью, а не за стопой
    return w[:, :17]
def hem_strip(L, depth=0.010, thick=0.0045):
    """Подгиб: край вещи загнут внутрь, видна толщина ткани."""
    cnt = {}
    for t, a in enumerate(L['T']):
        for k in range(3): p, q = int(a[k]), int(a[(k + 1) % 3]); cnt.setdefault((min(p, q), max(p, q)), []).append((t, k))
    bd = [x[0] for x in cnt.values() if len(x) == 1]; inn = np.zeros_like(L['v']); innf = np.zeros_like(L['v'])
    for t, k in bd:
        p, q, s = L['T'][t][k], L['T'][t][(k + 1) % 3], L['T'][t][(k + 2) % 3]
        for V, I in ((L['v'], inn), (L['f'], innf)): e = V[q] - V[p]; e /= np.linalg.norm(e) + 1e-9; d = V[s] - V[p]; d = d - e * (d @ e); d /= np.linalg.norm(d) + 1e-9; I[p] += d; I[q] += d
    nz = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); inn, innf = nz(inn), nz(innf); base = len(L['src']); mp = {}; ex = []; tri = []
    for t, k in bd:
        i, j = L['idx'][t][k], L['idx'][t][(k + 1) % 3]
        for x in (i, j):
            if x not in mp: mp[x] = base + len(ex); ex.append(x)
        tri += [[j, i, mp[i]], [j, mp[i], mp[j]]]
    ex = np.array(ex, 'i'); s = L['src'][ex]; return dict(v=L['v'][s] + inn[s] * depth - L['n'][s] * thick, f=L['f'][s] + innf[s] * depth - L['nf'][s] * thick, n=nz(-inn[s] * 0.7 - L['n'][s] * 0.7), nf=nz(-innf[s] * 0.7 - L['nf'][s] * 0.7), w=L['w'][s], uv=L['uv'][ex], idx=np.array(tri, 'i'), abs=True)
# ---------- воротники ----------
def ring(n):
    L = max(B0, key=lambda q: vm[q][:, 2].mean()); P = vm[L]; N = n0[L]; R = rest[L]; c = P.mean(0); th = np.arctan2(P[:, 0], -(P[:, 1] - c[1])); s = np.argsort(th); th = th[s]; t2 = np.concatenate([th - 2 * np.pi, th, th + 2 * np.pi]); g = np.linspace(-np.pi, np.pi, 145)[:-1]; f = lambda X, sm: ndi.gaussian_filter1d(np.stack([np.interp(g, t2, np.tile(X[s][:, k], 3)) for k in range(3)], 1), sm, axis=0, mode='wrap')
    P2, N2, R2 = f(P, 3), f(N, 5), f(R, 3); N2 /= np.linalg.norm(N2, axis=1, keepdims=True); return g, P2, N2, R2
def grid(rows, closed, us, vs, flip=False):
    """rows — (профиль, сегмент, 3)."""
    r = np.array(rows); m, k = r.shape[:2]; f = []
    for j in range(m - 1):
        for i in range(k if closed else k - 1): a, b = j * k + i, j * k + (i + 1) % k; c, d = a + k, b + k; f += [[a, b, d], [a, d, c]] if not flip else [[a, d, b], [a, c, d]]
    return r.reshape(-1, 3), np.array(f, 'i')
def strip_uv(m, k, y0, y1, closed): u = np.tile(np.linspace(6, 570, k), m); return np.stack([u, np.repeat(np.linspace(y0, y1, m), k)], 1)
def collar(kindc, seg):
    g, P, N, R = ring(144); out = []; cx = P.mean(0)
    def sample(ths): f = lambda X: np.stack([np.interp(ths, np.concatenate([g, g[:1] + 2 * np.pi]), np.concatenate([X[:, k], X[:1, k]])) for k in range(3)], 1); return f(P), f(N), f(R)
    def frame(ths): p, nn, r = sample(ths); e = 0.02; tg = sample(np.clip(ths + e, -np.pi, np.pi))[0] - sample(np.clip(ths - e, -np.pi, np.pi))[0]; tg /= np.linalg.norm(tg, axis=1, keepdims=True); up = np.cross(tg, nn); up *= np.sign(up[:, 2:3] + 1e-9); O = p - np.array([0, cx[1] + 0.012, 0]); O[:, 2] = 0; O /= np.linalg.norm(O, axis=1, keepdims=True); return p, nn, r, up, O
    Z = np.array([0, 0, 1.0]); full = np.linspace(-np.pi, np.pi, seg + 1)
    if kindc == 'rib':
        p, nn, r, up, O = frame(full); U = up * 0.75 + Z * 0.25; rows = [p - U * 0.0100 + nn * 0.0022, p + U * 0.004 + nn * 0.0032, p + U * 0.015 + nn * 0.0012, p + U * 0.0175 - nn * 0.0022, p + U * 0.006 - nn * 0.005]; out.append((rows, r, 8, 60, 0.12))
    if kindc in ('stand', 'high'):
        h, fat = (0.046, 0.006) if kindc == 'stand' else (0.066, 0.012); th = np.linspace(-np.pi, np.pi, seg + 1); p, nn, r, up, O = frame(th); fr = smoothstep(0.9, 0.0, np.abs(th))[:, None]; hh = h * (1 - 0.18 * fr); lean = O * 0.10 * (1 - fr) - O * 0.05
        rows = [p - Z * 0.006 + O * 0.004, p + Z * hh * 0.35 + O * (0.003 + fat * 0.7) + lean * hh * 0.35, p + Z * hh * 0.78 + O * (0.002 + fat) + lean * hh, p + Z * hh + O * fat * 0.3 + lean * hh, p + Z * (hh - 0.004) - O * fat * 0.7 + lean * hh, p + Z * hh * 0.35 - O * 0.004]; out.append((rows, r, 8, 98, 0.18))
    if kindc in ('shirt', 'suit'):
        t0_ = 0.10 if kindc == 'shirt' else 0.16; th = np.sign(np.linspace(-1, 1, seg + 1)) * (t0_ + (np.pi - t0_) * np.abs(np.linspace(-1, 1, seg + 1)) ** 0.9); half = [np.linspace(t0_, np.pi, seg // 2 + 1), np.linspace(-np.pi, -t0_, seg // 2 + 1)]; th = np.concatenate(half); p, nn, r, up, O = frame(th); a = np.abs(th); fr = smoothstep(1.25, t0_, a)[:, None]; sd = np.sign(th)[:, None]; X = np.array([1.0, 0, 0]); st = 0.030 - 0.010 * fr; leaf = 0.036 + 0.026 * fr; spread = X * sd * fr * 0.022; F_ = np.array([0, -1.0, 0]) * fr * 0.006
        rows = [p - Z * 0.004 - O * 0.002, p + Z * st * 0.6 + O * 0.001, p + Z * st + O * 0.0035 + F_ * 0.3, p + Z * (st * 0.82) + O * 0.0085 + F_ + spread * 0.25, p + Z * (st - leaf * 0.55) + O * 0.0125 + F_ * 1.6 + spread * 0.62, p + Z * (st - leaf) + O * 0.0135 + F_ * 2 + spread]; out.append((rows, r, 4, 50, 0.16))
        if kindc == 'suit':
            th = np.concatenate([np.linspace(0.62, np.pi, seg // 2 + 1), np.linspace(-np.pi, -0.62, seg // 2 + 1)]); p, nn, r, up, O = frame(th); a = np.abs(th); fr = smoothstep(1.7, 0.62, a)[:, None]; sd = np.sign(th)[:, None]; st = 0.021 - 0.020 * fr; leaf = 0.038 + 0.012 * fr; dn = -(up * 0.35 + Z * 0.65)
            rows = [p - Z * 0.004 + O * 0.004, p + Z * st + O * 0.007, p + Z * (st + 0.001) + O * 0.012, p + dn * (leaf * 0.5 - st) + O * 0.017 + nn * 0.003, p + dn * (leaf - st) + O * 0.017 + nn * 0.004, p + dn * (leaf - st - 0.004) + O * 0.012]; out.append((rows, r, 54, 100, 0.10))
    if kindc == 'hood':
        th = full; p, nn, r, up, O = frame(th); bk = smoothstep(0.55, 2.7, np.abs(th))[:, None]; fr = 1 - smoothstep(0.0, 0.5, np.abs(th))[:, None]; rr = 0.014 + 0.050 * bk; aa = 0.015 + 0.042 * bk; bb = 0.021 + 0.034 * bk; hh = 0.010 + 0.006 * bk - 0.004 * fr; rows = []
        for q in np.linspace(-0.62 * np.pi, 1.28 * np.pi, 10):
            c, s_ = math.cos(q), math.sin(q); wob = (np.sin(th * 5 + q * 2) * 0.0035 + np.sin(th * 9 - q) * 0.002)[:, None] * bk; rows.append(p + O * (rr + aa * c + wob) + Z * (hh + bb * s_ - 0.030 * bk * (c > 0) * c - 0.012 * bk + wob * 0.6))
        out.append((rows, r, 4, 100, 0.22))
    return out
def collar_piece(seg):
    P = []
    for rows, r, y0, y1, nk in collar(COLLAR, seg):
        m, k = np.array(rows).shape[:2]; v, f = grid(rows, False, None, None); n = vnormals(v, f); c = np.array([0, v[:, 1].mean() + 0.01, 0]); outw = v - c; outw[:, 2] = 0; first = slice(k, 2 * k)
        if (n[first] * outw[first]).sum() < 0: f = f[:, ::-1]; n = -n
        _, _, co, no = SM.near(v); d = ((v - co) * no).sum(1); q = d < 0.0022; v[q] = co[q] + no[q] * 0.0022; n = vnormals(v, f)
        # склейка нормалей по стыку сзади
        rr = n.reshape(m, k, 3)
        if np.linalg.norm(v[0] - v[k - 1]) < 0.004: e = rr[:, 0] + rr[:, -1]; e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-9; rr[:, 0] = rr[:, -1] = e
        fem = to_female(v, 0.0022); nf = vnormals(fem, f); rf = nf.reshape(m, k, 3)
        if np.linalg.norm(v[0] - v[k - 1]) < 0.004: e = rf[:, 0] + rf[:, -1]; e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-9; rf[:, 0] = rf[:, -1] = e
        w = SM.weights(r); w2 = np.zeros_like(w); nw = np.minimum(w[:, BI['neck']] + w[:, BI['head']], nk); w2[:, BI['neck']] = nw; rest_ = w.copy(); rest_[:, [BI['neck'], BI['head']]] = 0; rest_ /= np.maximum(rest_.sum(1, keepdims=True), 1e-6); w2 += rest_ * (1 - nw)[:, None]; w2 = np.tile(w2, (m, 1)); P.append(dict(v=v, f=fem, n=rr.reshape(-1, 3), nf=rf.reshape(-1, 3), w=w2, uv=strip_uv(m, k, y0, y1, False), idx=f))
    return P
def join(ps):
    b = 0; out = {k: [] for k in ('v', 'f', 'n', 'nf', 'w', 'uv', 'idx')}
    for p in ps:
        for k in out: out[k].append(p[k] + (0 if p.get('abs') else b) if k == 'idx' else p[k])
        b += len(p['v'])
    return {k: np.concatenate(x) for k, x in out.items()}
res = dict(meta=json.dumps(meta), kind=kind)
for q, tgt in enumerate(LODS):
    v, f, r = reduce(o, tgt); L = attach_low(v, f, r); core = dict(v=L['v'][L['src']], f=L['f'][L['src']], n=L['n'][L['src']], nf=L['nf'][L['src']], w=L['w'][L['src']], uv=L['uv'], idx=L['idx']); ps = [core]
    if q == 0:
        t, b_ = tangents(L['v'], L['T'], L['UV']); vals = np.concatenate([L['n'][L['T']], np.repeat(t[:, None], 3, 1), np.repeat(b_[:, None], 3, 1)], 2); sk = (L['r'][L['T']][:, :, 0].mean(1) < 0) & ((L['ch'] == 2) if kind == 'top' else True); lo, ok2 = raster(size, L['UV'], vals, sk); N, Tn, Bn, Nh = lo[..., :3], lo[..., 3:6], lo[..., 6:9], hi[..., 5:8]; unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-9); N, Nh = unit(N), unit(Nh); Tn = unit(Tn - N * (Tn * N).sum(2, keepdims=True)); Bn = unit(Bn - N * (Bn * N).sum(2, keepdims=True)); nz = np.maximum((Nh * N).sum(2), 0.25); base = np.stack([(Nh * Tn).sum(2) / nz, (Nh * Bn).sum(2) / nz, hi[..., 0], hi[..., 1]], 2); ok = ok1 & ok2; base[..., :2] = np.clip(base[..., :2], -1.2, 1.2); base = fill(base, ok); base[..., 3] = np.clip(base[..., 3], -1, 1)
        if kind == 'top': yy = np.arange(104)[:, None] / 104; base[:104, :576, 0:2] = 0; base[:104, :576, 2] = 0.92; base[:104, :576, 3] = 0
        res['base'] = base.astype('f2'); res['ok'] = ok
    if q < 2: ps.append(hem_strip(L))
    if COLLAR: ps += collar_piece((40, 20, 10)[q])
    J = join(ps); J['w'] = lod_weights(J['w']); log(name, 'уровень', q, 'треугольников', len(J['idx']), 'вершин', len(J['v']))
    for k, x in J.items(): res[f'{k}{q}'] = x.astype('i4' if k == 'idx' else 'f4')
np.savez_compressed(WORK + f'/c_{name}.npz', **res); log(name, 'собрано за', round(time.time() - t0, 1), 'с')
