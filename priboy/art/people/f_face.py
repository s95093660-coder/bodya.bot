"""Этап Е. Роспись головы (512×512 на пол) и глаз. Все черты привязаны к точкам лица, развёртка общая."""
import kit; kit.clear()
from fin import *
exec(open(ROOT + '/e_body.py', encoding='utf8').read().split("def part(sel)")[0].split("from fin import *")[1])
Zn = np.load(WORK + '/zones.npz'); vote = D['vote']; N_ = 512; S2 = 2; W2 = N_ * S2
with bpy.data.libraries.load(SRC) as (a, b): b.objects = ['GEO-body_male_realistic', 'GEO-body_female_realistic']
obj = dict(m=b.objects[0], f=b.objects[1]); lum = lambda a: a
def hires(k, level):
    o = obj[k]; bpy.context.scene.collection.objects.link(o); m = o.data; n = len(m.vertices); order = np.arange(n) if k == 'm' else vote; put_ = lambda c: (lambda z: (z.__setitem__(order, c), z)[1])(np.zeros((n, 2), 'f')); li = np.empty(len(m.loops), 'i'); m.loops.foreach_get('vertex_index', li)
    for nm, c in (('a', M.v[:, :2]), ('b', np.stack([M.v[:, 2], Zn['ao_' + k]], 1)), ('c', np.stack([Zn['ears'], Zn['beard']], 1)), ('d', np.stack([Zn['scalp'], Zn['cavity']], 1))): l = m.uv_layers.new(name=nm); l.data.foreach_set('uv', put_(c)[li].ravel())
    for q in o.modifiers:
        if q.type == 'MULTIRES': q.levels = q.render_levels = level
    bpy.context.view_layer.update(); e = evaluated(o); v, l2, st, ct = mesh_arrays(e); r = np.zeros((len(v), 8))
    for i, nm in enumerate('abcd'): r[l2, i * 2:i * 2 + 2] = loop_uv(e, nm)
    f = tris(faces_of(l2, st, ct)); nn = np.empty(len(v) * 3, 'f'); e.vertices.foreach_get('normal', nn); s = HEIGHT[k] / 1.0; b = M if k == 'm' else W; sc = np.linalg.lstsq(np.c_[v[:1], 1.0][:, :1] * 0 + 1, np.ones(1), rcond=None)[0] * 0 + 1
    f = f[(r[f][:, :, 2].mean(1) > Z0 - 0.01) & (np.abs(r[f][:, :, 0]).max(1) < 0.24)]; bad = r[f][:, :, 7].mean(1) > 0.45
    f = f[~bad]; return v.astype(float), nn.reshape(-1, 3).astype(float), f, r
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
out = {}
body = np.load(WORK + '/body.npz')
for k, b in (('m', M), ('f', W)):
    t0 = time.time(); v, nn, f, r = hires(k, 2); sc = (b.v[:, 2].max() - b.v[:, 2].min()) / (v[:, 2].max() - v[:, 2].min()); v = (v - [0, 0, v[:, 2].min()]) * sc; A = np.hstack([r, v, nn]); A, T, _ = cut(A, f, A[:, 0], (A[f][:, :, 1] > 0.0).all(1)); uv = hpx(A[T].reshape(-1, A.shape[1])[:, :3]).reshape(-1, 3, 2); side = np.sign(A[T][:, :, 0].mean(1)); bad = (A[T][:, :, 1].min(1) > 0)[:, None] & (np.abs(A[T][:, :, 0]) < 2e-4); uv[:, :, 0] = np.where(bad, np.where(side[:, None] > 0, 512 * 0.9925, 512 * 0.0075), uv[:, :, 0])
    img, ok = raster((N_, N_), uv, A[T]); 
    # карта нормалей относительно упрощённой головы
    lv = body['head_v0' if k == 'm' else 'head_f0']; ln = body['head_n0' if k == 'm' else 'head_nf0']; li = body['head_idx0']; lu = body['head_uv0'][li]; tt, bb = tangents(lv, li, lu); lo, ok2 = raster((N_, N_), lu, np.concatenate([ln[li], np.repeat(tt[:, None], 3, 1), np.repeat(bb[:, None], 3, 1)], 2)); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-9); N1 = unit(lo[..., :3]); Tn = unit(lo[..., 3:6] - N1 * (lo[..., 3:6] * N1).sum(2, keepdims=True)); Bn = unit(lo[..., 6:9] - N1 * (lo[..., 6:9] * N1).sum(2, keepdims=True)); Nh = unit(img[..., 11:14]); nz = np.maximum((Nh * N1).sum(2), 0.3); nt = np.stack([(Nh * Tn).sum(2) / nz, (Nh * Bn).sum(2) / nz], 2); okk = ok & ok2; nt = np.clip(fill(nt, okk), -0.8, 0.8); img = fill(img, ok)
    up = lambda a: np.asarray(Image.fromarray(a.astype('f')).resize((W2, W2), Image.BICUBIC)); ch = [up(img[..., i]) for i in range(14)]; P = np.stack(ch[8:11], 2); aoI = np.clip(ch[3], 0, 1); earm_ = np.clip(ch[4], 0, 1); beard = np.clip(ch[5], 0, 1); scalp = np.clip(ch[6], 0, 1); P0 = R0 = np.stack(ch[0:3], 2)
    E = D['eye_' + k]; Er = float(D['eyeR_' + k]); fem = k == 'f'; tree = bvhtree.BVHTree.FromPolygons([tuple(p) for p in b.v], [tuple(int(i) for i in t) for t in SM.t]); rng = np.random.default_rng(7)
    def fp(x, z):
        """Точка лица по виду спереди -> пиксели развёртки."""
        co, no, i, _ = tree.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        if co is None: return None
        a, b1, c = (b.v[SM.t[i, q]] for q in range(3)); m = np.linalg.lstsq(np.stack([np.append(a, 1), np.append(b1, 1), np.append(c, 1)], 1), np.append(np.array(co), 1), rcond=None)[0]; q = sum(M.v[SM.t[i, j]] * m[j] for j in range(3)); return hpx(q[None])[0] * S2
    def strokes(lines, soft=0.5):
        im = Image.new('L', (W2 * 2, W2 * 2), 0); d = ImageDraw.Draw(im)
        for pts, w, val in lines:
            q = [fp(x, z) for x, z in pts]
            if any(p is None for p in q): continue
            for i in range(len(q) - 1): ww = w * (1 - 0.75 * i / (len(q) - 1)); d.line([tuple(q[i] * 2), tuple(q[i + 1] * 2)], fill=int(val * 255), width=max(1, int(round(ww * 2))))
        return blur_(np.asarray(im.resize((W2, W2), Image.LANCZOS), 'f') / 255, soft)
    blur_ = lambda a, s: ndi.gaussian_filter(a, s); G = lambda c, r3: np.exp(-(((P - np.array(c)) / np.array(r3)) ** 2).sum(2)); sym = lambda c, r3: G(c, r3) + G([-c[0], c[1], c[2]], r3); mul = lambda col, m, c: col * (1 - m[..., None] + m[..., None] * np.array(c))
    col = np.ones((W2, W2, 3)); nz3 = np.random.default_rng(3); noise = lambda s, a: a * ndi.gaussian_filter(nz3.normal(size=(W2, W2)), s) * s * 3.5
    col = col * (1 + noise(1.0, 0.018) + noise(5, 0.016) + noise(22, 0.02))[..., None]; col[..., 0] *= 1 + noise(14, 0.012); col[..., 2] *= 1 - np.abs(noise(9, 0.012))
    mz = E[2] - (0.0705 if fem else 0.0765); my = min(tree.ray_cast(Vector((0, -1, mz + dz)), Vector((0, 1, 0)))[0][1] for dz in (-0.006, 0.006)); nt_i = np.argmin(np.where((np.abs(b.v[:, 0]) < 0.012) & (b.v[:, 2] > mz + 0.01) & (b.v[:, 2] < E[2]), b.v[:, 1], 9)); nose = b.v[nt_i]; log(k, 'рот', mz.round(3), 'нос', nose.round(3), 'глаз', E.round(3))
    # румянец, нос, уши, лоб, под глазами
    col = mul(col, np.clip(sym([0.050, nose[1] + 0.032, (E[2] + mz) / 2 - 0.004], [0.022, 0.03, 0.017]), 0, 1) * (0.62 if fem else 0.42), [1.03, 0.80, 0.78]); col = mul(col, np.clip(G(nose, [0.014, 0.018, 0.013]), 0, 1) * 0.42, [1.02, 0.84, 0.82]); col = mul(col, blur_(earm_, 4) * 0.5, [1.03, 0.82, 0.79]); col = mul(col, np.clip(G([0, nose[1] + 0.03, E[2] + 0.05], [0.05, 0.05, 0.03]), 0, 1) * 0.3, [1.03, 1.02, 0.94]); col = mul(col, np.clip(sym([E[0] - 0.002, E[1], E[2] - 0.017], [0.017, 0.03, 0.0065]), 0, 1) * (0.30 if fem else 0.42), [0.86, 0.78, 0.84]); col = mul(col, np.clip(G([0, my + 0.01, mz - 0.019], [0.016, 0.02, 0.005]), 0, 1) * 0.32, [0.80, 0.72, 0.70])
    # затенение с тёплым отливом: свет проходит сквозь кожу
    a = 0.22 + 0.78 * np.clip(aoI, 0.05, 1); a = a * (1 - earm_) + 0.92 * earm_; eyez = np.clip(sym([E[0], E[1], E[2]], [0.017, 0.03, 0.011]), 0, 1); a = np.maximum(a, 0.62 * smoothstep(0.25, 0.7, eyez)); col = col * np.stack([a ** 0.50, a ** 0.72, a ** 0.78], 2) * 1.05
    # губы: контур строится по линии рта, а не по граням сетки
    hw, hU, hL = (0.0268, 0.0112, 0.0152) if fem else (0.0278, 0.0088, 0.0122); sx = np.clip(np.abs(P[..., 0]) / hw, 0, 1.4); dip = 0.16 * np.exp(-(sx / 0.13) ** 2) - 0.05 * np.exp(-((sx - 0.24) / 0.12) ** 2); zc_ = mz - 0.0014 * sx ** 2; zu = zc_ + hU * np.maximum(1 - sx ** 2.0, 0) ** 0.80 * (1 - dip); zl = zc_ - hL * np.maximum(1 - sx ** 2.4, 0) ** 0.72; frontal = (P[..., 1] < my + 0.030); wd = 0.0011
    lm = smoothstep(-wd, wd, zu - P[..., 2]) * smoothstep(-wd, wd, P[..., 2] - zl) * smoothstep(1.04, 0.97, sx) * frontal; lm = blur_(lm, 1.2); wob = 1 + noise(1.3, 0.05); up_ = smoothstep(-0.0005, 0.0005, P[..., 2] - zc_); tint = (np.array([0.96, 0.60, 0.61]) if fem else np.array([0.93, 0.76, 0.73])); lc = col * tint * (wob * (1 - 0.10 * up_))[..., None]; hl = np.exp(-(((P[..., 2] - (zc_ - hL * 0.50)) / (hL * 0.30)) ** 2)) * np.maximum(1 - sx * 1.35, 0) * (0.16 if fem else 0.08); lc = lc * (1 + hl[..., None]); col = col * (1 - lm[..., None]) + lm[..., None] * lc; mouth = np.exp(-((P[..., 2] - zc_) / 0.0010) ** 2) * smoothstep(1.02, 0.86, sx) * frontal; col = mul(col, blur_(mouth, 0.9) * 0.80, [0.42, 0.24, 0.24]); corner = np.clip(sym([hw * 0.98, my + 0.014, mz - 0.0014], [0.0030, 0.02, 0.0028]), 0, 1); col = mul(col, corner * 0.35, [0.60, 0.44, 0.42]); out['mouth_' + k] = np.array([my, mz])
    # веки и ресницы
    # разрез глаза: сетка лучей спереди, расстояние до края века
    st_ = 0.00015; gx_ = np.arange(-0.024, 0.024, st_); gz_ = np.arange(-0.020, 0.020, st_); op = np.zeros((len(gz_), len(gx_)), bool)
    for i, dz in enumerate(gz_):
        for j, dx in enumerate(gx_):
            d = Er * Er - dx * dx - dz * dz
            if d > 0: h = tree.ray_cast(Vector((float(E[0] + dx), -1, float(E[2] + dz))), Vector((0, 1, 0)))[0]; op[i, j] = h is not None and h[1] > E[1] - math.sqrt(d) + 0.006
    lab, nl = ndi.label(op); op = lab == (1 + np.argmax(ndi.sum(op, lab, range(1, nl + 1)))); op = ndi.binary_closing(op, iterations=3); dist = ndi.distance_transform_edt(~op) * st_; col_top = np.where(op.any(0), op.shape[0] - 1 - np.argmax(op[::-1], 0), 0) * st_ + gz_[0]; col_bot = np.where(op.any(0), np.argmax(op, 0), 0) * st_ + gz_[0]; xs_ = np.where(op.any(0))[0]; midz = np.interp(np.arange(len(gx_)), xs_, ((col_top + col_bot) / 2)[xs_]); log(k, 'разрез глаза, мм: ширина', round(len(xs_) * st_ * 1000, 1), 'высота', round((col_top - col_bot)[xs_].max() * 1000, 1)); EO = dict(xs=gx_[xs_], top=col_top[xs_], bot=col_bot[xs_]); q_ = np.linspace(0.05, 0.97, 10); xl = E[0] + gx_[0] + st_ * np.interp(q_, [0, 1], [xs_[0], xs_[-1]]); zl_ = E[2] + np.interp(xl - E[0], EO['xs'], ndi.gaussian_filter1d(EO['top'], 5)); lid_ = []
    for x9_, z9_ in zip(xl, zl_): h9 = tree.ray_cast(Vector((float(x9_), -1, float(z9_ + 0.0004))), Vector((0, 1, 0)))[0]; lid_.append([x9_, h9[1] if h9 is not None else E[1] - Er, z9_])
    out['lid_' + k] = np.array(lid_); out['open_' + k] = np.stack([EO['xs'], EO['top'], EO['bot']], 1)
    qx = (np.abs(P[..., 0]) - E[0] - gx_[0]) / st_; qz = (P[..., 2] - E[2] - gz_[0]) / st_; ins = (qx > 1) & (qz > 1) & (qx < len(gx_) - 2) & (qz < len(gz_) - 2) & (P[..., 1] < E[1] + 0.004); dE = np.where(ins, ndi.map_coordinates(dist, [np.clip(qz, 0, len(gz_) - 1), np.clip(qx, 0, len(gx_) - 1)], order=1), 9.0); upz = ins * smoothstep(-0.0008, 0.0008, P[..., 2] - E[2] - np.interp(np.clip(qx, 0, len(gx_) - 1), np.arange(len(gx_)), midz)); wl = 0.0019 if fem else 0.0013; rim = smoothstep(wl, wl * 0.35, dE); ax = np.abs(P[..., 0]) - E[0]
    lidU = np.clip(sym([E[0], E[1] - 0.012, E[2] + 0.0085], [0.017, 0.02, 0.0055]), 0, 1); col = mul(col, lidU * (0.42 if fem else 0.26), [0.80, 0.66, 0.66]); col = mul(col, blur_(rim * upz, 0.8) * 0.92, [0.16, 0.12, 0.12] if fem else [0.30, 0.22, 0.20]); col = mul(col, blur_(rim * (1 - upz), 0.8) * 0.55, [0.62, 0.40, 0.38])
    if fem: x9, z9 = E[0] + EO['xs'][-1], E[2] + EO['top'][-4:].mean(); wing = strokes([([(sg * (x9 - 0.002), z9 + 0.0006 + 0.0003 * i), (sg * (x9 + 0.0055), z9 + 0.0042)], 3.4, 0.8) for sg in (1, -1) for i in range(4)], 0.8); col = mul(col, np.clip(wing, 0, 1) * 0.8, [0.18, 0.13, 0.13])
    fold = smoothstep(0.0011, 0.0, np.abs(dE - (0.0052 if fem else 0.0038))) * upz * smoothstep(0.017, 0.010, np.abs(ax)); col = mul(col, blur_(fold, 1.2) * 0.55, [0.55, 0.40, 0.38])
    # брови волосками
    lines = []; n = 150 if fem else 210; top = 0.0205 if fem else 0.0190
    def brow(s): x = E[0] - 0.0185 + s * 0.0415; z = E[2] + top + (0.0065 * math.sin(min(s / 0.68, 1.0) * math.pi / 2) - 0.0105 * max(0, s - 0.60) ** 1.35 * 3.0 if fem else 0.0045 * math.sin(min(s / 0.62, 1.0) * math.pi / 2) - 0.0095 * max(0, s - 0.55) ** 1.4 * 2.8); return x, z
    for sg in (1, -1):
        for i in range(n):
            s = rng.random() ** 0.92; x, z = brow(s); th = (0.0030 if fem else 0.0052) * (1 - 0.62 * smoothstep(0.45, 1.0, s)) * (0.72 + 0.28 * smoothstep(0, 0.12, s)); q = rng.normal() * 0.45; z += np.clip(q, -1, 1) * th; ang = math.radians(np.interp(s, [0, 0.12, 0.35, 0.7, 1], [82, 52, 22, 2, -22]) + rng.normal() * 9 - q * 10); L = 0.0062 * (0.75 + 0.5 * rng.random()) * (0.85 if fem else 1); dx, dz = math.cos(ang) * L, math.sin(ang) * L; lines.append(([(sg * x, z), (sg * (x + dx * 0.5), z + dz * 0.55), (sg * (x + dx), z + dz * 0.9)], 1.5 if fem else 1.8, 0.62 + 0.35 * rng.random()))
    bm_ = np.clip(strokes(lines, 0.55) * 1.5, 0, 1); base = np.clip(blur_(bm_, 3.0) * (0.55 if fem else 0.7), 0, 1); hairA = np.maximum(bm_, base)
    # щетина и линия роста волос
    dots = np.clip(ndi.gaussian_filter(np.random.default_rng(11).normal(size=(W2, W2)), 0.8) * 2.6 + 0.25, 0, 1); st = smoothstep(0.12, 0.8, blur_(beard, 5)) * (0.42 + 0.55 * dots); st *= (1 - lm) * (1 - earm_); hz_ = P0[..., 2] - hairline(P0, fem); earm = blur_(smoothstep(0.35, 0.65, earm_), 1.5); zone = smoothstep(-0.0045, 0.0065, hz_ + 0.0035 * np.clip(ndi.gaussian_filter(np.random.default_rng(15).normal(size=(W2, W2)), 7) * 18, -1, 1)) * (1 - earm); ed = np.clip(ndi.gaussian_filter(np.random.default_rng(5).normal(size=(W2, W2)), (3.2, 0.8)) * 4.5, -1, 1); sc_ = smoothstep(0.25, 0.80, zone + ed * 0.34 * (1 - np.abs(zone * 2 - 1))); fz = np.clip(ndi.gaussian_filter(np.random.default_rng(6).normal(size=(W2, W2)), (2.0, 0.6)) * 3, -1, 1); sc_ = sc_ * (0.86 + 0.14 * fz)
    A_ = np.maximum.reduce([hairA, st if not fem else st * 0, sc_]); dn = lambda a: a.reshape(N_, S2, N_, S2, -1).mean((1, 3)); rgb = np.clip(0.80 * np.clip(dn(col), 0.02, 1.55) ** (1 / 1.0), 0, 1); al = dn(A_)[..., 0]; out['rgb_' + k] = np.dstack([rgb, 0.5 + 0.5 * np.clip(al, 0, 1)]).astype('f4'); pore = ndi.gaussian_filter(np.random.default_rng(9).normal(size=(N_, N_)), 0.8); gx, gy = np.gradient(pore); nt = nt + np.stack([-gy, gx], 2) * 0.10; L = np.sqrt((nt ** 2).sum(2) + 1); out['nrm_' + k] = np.dstack([nt[..., 0] / L * 0.5 + 0.5, nt[..., 1] / L * 0.5 + 0.5, 1 / L * 0.5 + 0.5]).astype('f4'); log(k, 'лицо за', round(time.time() - t0, 1), 'с')
# глаз 128×128: R — цвет радужки, B — нейтральный
n = 256; yy, xx = (np.mgrid[0:n, 0:n] + 0.5 - n / 2) / (n / 2 * 0.97); rr = np.hypot(xx, yy); an = np.arctan2(yy, xx); ir = 0.40; g = np.random.default_rng(2); fib = np.interp(an, np.linspace(-np.pi, np.pi, 181), ndi.gaussian_filter1d(g.normal(size=181), 1.0, mode='wrap')); q = rr / ir; iris = smoothstep(1.03, 0.97, q); R_ = iris * (0.62 + 0.20 * smoothstep(0.35, 0.8, q) + 0.10 * fib) * (1 - 0.62 * smoothstep(0.80, 1.0, q)); pup = smoothstep(0.44, 0.38, q); R_ *= 1 - pup; scl = (1 - iris) * (0.76 - 0.20 * smoothstep(0.45, 1.0, rr)); lid = 1 - 0.62 * smoothstep(-0.02, -0.42, yy); B_ = scl * lid; R_ *= 0.55 + 0.45 * smoothstep(-0.40, 0.15, yy) + 0.25 * smoothstep(0.0, 0.35, yy); cl = np.exp(-(((xx - 0.13) / 0.075) ** 2 + ((yy + 0.15) / 0.075) ** 2) ** 2); B_ = B_ + cl * 0.98 + 0.22 * np.exp(-(((xx + 0.12) / 0.05) ** 2 + ((yy - 0.17) / 0.05) ** 2)); G_ = np.zeros_like(R_); im = np.dstack([R_, G_, np.clip(B_, 0, 1), np.full_like(R_, 0.90)]); out['eye'] = np.clip(im.reshape(128, 2, 128, 2, 4).mean((1, 3)), 0, 1).astype('f4')
np.savez(WORK + '/face.npz', **out)
if '--shot' in sys.argv:
    p = os.environ.get('SHOTS', WORK); s = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); w = Image.new('RGB', (512 * 4, 512)); tone = np.array([0.90, 0.70, 0.56]); hc = np.array([0.22, 0.14, 0.10])
    for i, k in enumerate('mf'): c = out['rgb_' + k]; al = (c[..., 3:] - 0.5) * 2; w.paste(s((c[..., :3] / 0.80 * tone) * (1 - al) + hc * al), (i * 1024, 0)); w.paste(s(out['nrm_' + k]), (i * 1024 + 512, 0))
    w.save(p + '/face.png')
