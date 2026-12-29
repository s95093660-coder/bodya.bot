"""Этап З. Роспись вещей: h_tiles.py <имя…>. Каждая вещь — посадка из d_cloth и рисунок в метрах."""
from paint import *
BASES = {}
def mend(b):
    """Чинит места у подмышек и лопаток, где развёртка свёрнута и запечённые нормали рвутся."""
    n = b[..., :2]; md = np.dstack([ndi.median_filter(n[..., k], 17, mode='nearest') for k in (0, 1)]); gr = sum(ndi.gaussian_filter(np.abs(ndi.sobel(n[..., k], a, mode='nearest')) / 8, 3) for k in (0, 1) for a in (0, 1)); bad = (np.abs(n - md).max(2) > 0.34) | (np.abs(n).max(2) > 0.80) | (gr > 0.16); bad[:104, :576] = False; bad = ndi.binary_dilation(ndi.binary_closing(bad, iterations=5), iterations=7); ok = (~bad).astype('f4'); out = b.copy(); left = bad.copy()
    for sg in (5, 11, 24, 60):
        w = ndi.gaussian_filter(ok, sg); f = np.dstack([ndi.gaussian_filter(b[..., k] * ok, sg) for k in range(b.shape[2])]) / np.maximum(w, 1e-6)[..., None]; m = left & (w > 0.22); out[m] = f[m]; left &= ~m
    out[left] = [0, 0, 1, 0]; out[..., :2] = np.clip(out[..., :2], -0.7, 0.7); return out
def base(n):
    if n not in BASES: d = np.load(WORK + f'/c_{n}.npz'); BASES[n] = (mend(d['base'].astype('f4')), json.loads(str(d['meta'])))
    return BASES[n]
E1 = np.linalg.norm(M.j['foreL'] - M.j['armL'])          # локоть, м от плеча
class Top(Tile):
    def __init__(s, geo, seed=1): super().__init__(TOP, seed); s.geo = geo; s.b, s.meta = base(geo); m = s.meta; s.Lh = m['z1'] - m['z0']; s.t1 = m['t1']; s.t0 = m['t0']; s.ky = R_FRONT[3] / s.Lh; s.strip = s.rect(R_STRIP); s.yy, s.xx = np.mgrid[0:s.Hh, 0:s.W].astype('f')
    def fb(s, fn): 
        for bk in (False, True): fn(bk)
    def hline(s, h, bk, x0=-0.30, x1=0.30, n=9): return [s.F(x, h, bk) for x in np.linspace(x0, x1, n)]
    def ring(s, t, a0=-np.pi, a1=np.pi, n=9): return [s.S(a, t) for a in np.linspace(a0, a1, n)]
    def P(s, pts, bk=False): return [s.F(x, h, bk) for x, h in pts]
    def region_h(s, a, b, bk=None):
        """Полоса по высоте (м) на теле."""
        m = np.zeros((s.Hh, s.W), 'f')
        for k in ((False, True) if bk is None else (bk,)): m = np.maximum(m, s.poly(s.P([(-0.32, a), (0.32, a), (0.32, b), (-0.32, b)], k)))
        return m
    def region_t(s, a, b): return s.poly([s.S(-np.pi * 1.02, a), s.S(np.pi * 1.02, a), s.S(np.pi * 1.02, b), s.S(-np.pi * 1.02, b)])
    def rib(s, m, vertical=True, per=3.0, mm=0.55): c = s.xx if vertical else s.yy; w = np.sin(c * 2 * np.pi / (per * SS)); s.H += m * w * mm; s.sh *= 1 + m * w * 0.055
    def fabric(s, a=0.02, sx=0.8, sy=0.8, big=0.02): s.sh *= 1 + noise((s.Hh, s.W), sx, sy, 5 + s.seed) * a + noise((s.Hh, s.W), 26, 26, 9 + s.seed) * big
    def body_folds(s, k=1.0):
        """Заломы от подмышек, у локтя и по низу."""
        z = s.Lh
        for sg in (1, -1):
            s.folds(s.F(0.225 * sg, z * 0.66), 205 if sg > 0 else -25, 4, 62, 17, 1.5 * k, 4.2, seed=3 + sg); s.folds(s.B(0.225 * sg, z * 0.66), 200 if sg > 0 else -20, 3, 56, 18, 1.4 * k, 4.4, seed=7 + sg); s.folds(s.F(0.20 * sg, z * 0.24), 170 if sg > 0 else 10, 3, 58, 14, 1.0 * k, 5.0, seed=13 + sg)
        for a, n_, am_ in ((np.pi / 2, 4, 1.9), (-np.pi / 2, 2, 1.0)):
            if s.t1 > E1 + 0.05:
                for i in range(n_): t = E1 + (i - (n_ - 1) / 2) * 0.021; s.ridge(np.array([s.S(a + d, t + 0.010 * math.sin(d * 1.7 + i)) for d in np.linspace(-0.95, 0.95, 9)]), am_ * k, 3.6)
        if s.t1 > E1 + 0.05: s.folds(s.S(0.6, s.t0 + 0.05), -70, 3, 70, 16, 1.0 * k, 5.0, seed=23); s.folds(s.S(0.3, s.t1 - 0.075), 85, 4, 42, 15, 1.3 * k, 4.0, seed=29)
        else: s.folds(s.S(0.7, s.t0 + 0.05), -80, 3, 60, 20, 0.9 * k, 5.0, seed=23)
    def hems(s, h=0.022, t=0.022, st=(0.0, 0.006)):
        for bk in (False, True):
            for o in st: s.stitch(s.hline(h + o, bk), 0)
            s.H += s.region_h(-0.1, h + st[-1], bk) * 0.6
        for o in st: s.stitch(s.ring(s.t1 - t - o), 0)
        s.H += s.region_t(s.t1 - t, s.t1 + 0.1) * 0.6
    def shoulder(s): 
        for bk in (False, True):
            for sg in (1, -1): s.seam([s.F(sg * 0.07, s.Lh - 0.028, bk), s.F(sg * 0.20, s.Lh - 0.062, bk)], 0.5, 1.6)
        s.seam([s.S(a, s.t0 + 0.028 + 0.018 * (1 - math.cos(a)) / 2) for a in np.linspace(-np.pi, np.pi, 15)], 0.7, 1.8)
    def collar_plain(s, val=1.0, ch='c1'): s.put(s.strip, ch, val)
    def buttons(s, x, hs, r=4.4, **kw): [s.button(s.F(x, h), r, **kw) for h in hs]
    def placket(s, x=0.0, w=0.032, h0=0.0, h1=None): h1 = h1 or s.Lh; m = s.poly(s.P([(x - w / 2, h0), (x + w / 2, h0), (x + w / 2, h1), (x - w / 2, h1)])); s.H += m * 0.9; [s.stitch([s.F(x + d * (w / 2 - 0.004), h0), s.F(x + d * (w / 2 - 0.004), h1)], 0) for d in (-1, 1)]; s.sh *= 1 - 0.22 * np.clip(blur(s.poly(s.P([(x + w / 2 - 0.004, h0), (x + w / 2 + 0.012, h0), (x + w / 2 + 0.012, h1), (x + w / 2 - 0.004, h1)])), 3) - m, 0, 1)
    def flap_pocket(s, x, h, w, hh, flap=0.05, btn=True, mm=1.5, ch=None):
        s.pocket(s.P([(x - w / 2, h), (x + w / 2, h), (x + w / 2, h - hh + 0.012), (x, h - hh), (x - w / 2, h - hh + 0.012)]), mm, ch=ch)
        if flap: s.pocket(s.P([(x - w / 2 - 0.004, h + 0.008), (x + w / 2 + 0.004, h + 0.008), (x + w / 2 + 0.004, h - flap + 0.014), (x, h - flap), (x - w / 2 - 0.004, h - flap + 0.014)]), mm * 1.2, ch=ch)
        if btn: s.button(s.F(x, h - flap + 0.016), 3.6, val=0.55)
    def rect_m(s, x, h, w, hh, bk=False, soft=0.7): return s.poly(s.P([(x - w / 2, h - hh / 2), (x + w / 2, h - hh / 2), (x + w / 2, h + hh / 2), (x - w / 2, h + hh / 2)], bk), soft)
    def circle_m(s, x, h, r, bk=False, soft=0.7): c = s.F(x, h, bk); return s.ell(c, r * s.kx * SS, r * s.ky * SS, soft)
    def ribs(s, ch='c1', val=1.0, hem=0.055, cuff=0.055, stripes=None):
        for m in (s.region_h(-0.1, hem), s.region_t(s.t1 - cuff, s.t1 + 0.1)): s.put(m, ch, val); s.rib(m); s.H -= m * 0.6
        s.put(s.strip, ch, val); s.rib(s.strip)
        for c_, a, b in (stripes or []):
            for m in (s.region_h(hem * a, hem * b), s.region_t(s.t1 - cuff * b, s.t1 - cuff * a), s.poly([(0, 104 * SS * (1 - b)), (576 * SS, 104 * SS * (1 - b)), (576 * SS, 104 * SS * (1 - a)), (0, 104 * SS * (1 - a))])): s.put(m, c_, 1.0)
        for bk in (False, True): s.seam(s.hline(hem, bk), 1.0, 2.2)
        s.seam(s.ring(s.t1 - cuff), 1.0, 2.2)
    def wave(s, x, h, w, amp, th, bk=False, n=3, ch='c2', val=1.0): p = [s.F(x + u * w / 2, h + amp * math.sin(u * math.pi * n), bk) for u in np.linspace(-1, 1, 60)]; s.put(s.line(p, th * s.ky * SS, 0.6), ch, val)
    def zip_front(s, h0=0.0, h1=None, x=0.0, val=0.62): s.zip([s.F(x, h0), s.F(x, h1 or s.Lh)], 5.0, val); s.H += s.rect_m(x, (h1 or s.Lh) - 0.045, 0.010, 0.035) * 1.6; s.put(s.rect_m(x, (h1 or s.Lh) - 0.045, 0.008, 0.030), 'nt', 0.75, 0.9)

T_ = {}
def tile(f): T_[f.__name__] = f; return f
@tile
def tee():
    s = Top('tee', 1); s.collar_plain(0.97); s.rib(s.strip); s.shoulder(); s.hems(); s.body_folds(); s.fabric(); return s
@tile
def stripe():
    s = Top('tee', 2); s.collar_plain(0.97, 'c2'); s.rib(s.strip); per = 0.034
    for i in range(1, 24): h = i * per - 0.006; [s.put(s.region_h(h, h + 0.0125, bk), 'c2', 1.0) for bk in (False, True)]
    for i in range(0, 9): t = s.t1 - 0.012 - i * per; s.put(s.region_t(t - 0.0125, t), 'c2', 1.0)
    s.shoulder(); s.hems(); s.body_folds(); s.fabric(); return s
@tile
def teeprint():
    s = Top('tee', 3); s.collar_plain(1.0, 'c2'); s.rib(s.strip); s.put(s.region_t(s.t1 - 0.028, s.t1 + 0.1), 'c2', 1.0); h = s.Lh * 0.60
    m = s.circle_m(0, h, 0.085); s.put(m * 0.95, 'c2'); s.put(s.circle_m(0, h, 0.085) * s.region_h(0, h - 0.004, False), 'c1', 0.96)
    for i in range(4): s.wave(0, h - 0.014 - i * 0.019, 0.165 - i * 0.020, 0.0055, 0.0075, n=3)
    s.text(s.F(0, h - 0.118), 'ПРИБОЙ', 27, 'c2', spacing=3); s.text(s.F(0, h - 0.145), 'ЮЖНЫЙ БЕРЕГ', 10, 'c2', spacing=2); s.text(s.B(0, s.Lh * 0.74), 'ПРИБОЙ', 17, 'c2', spacing=4); s.shoulder(); s.hems(); s.body_folds(); s.fabric(); return s
def shirt_common(s, k=1.0):
    s.collar_plain(1.0); s.stitch([(8 * SS, 47 * SS), (568 * SS, 47 * SS)], 0); s.placket(); s.shoulder(); s.seam(s.hline(s.Lh * 0.80, True, -0.21, 0.21), 0.6, 1.8, (3,)); s.hems(0.012, 0.006, (0.0,)); cu = s.region_t(s.t1 - 0.062, s.t1 + 0.1); s.H += cu * 1.0; s.seam(s.ring(s.t1 - 0.062), 0.9, 2.0, (3,)); s.button(s.S(-0.9, s.t1 - 0.030), 3.6); s.body_folds(k); return s
@tile
def shirt():
    s = Top('shirt', 4); shirt_common(s); s.buttons(0, [0.03 + i * 0.084 for i in range(8)], val=0.90); s.pocket(s.P([(0.055, s.Lh * 0.70), (0.155, s.Lh * 0.70), (0.155, s.Lh * 0.70 - 0.095), (0.105, s.Lh * 0.70 - 0.112), (0.055, s.Lh * 0.70 - 0.095)]), 1.0); s.fabric(0.012); return s
@tile
def palm():
    s = Top('shirt', 5); r = np.random.default_rng(4); im = Image.new('L', (s.W, s.Hh), 0); d = ImageDraw.Draw(im); pts = []
    while len(pts) < 78:
        q = r.random(2) * [s.W, s.Hh]
        if all(np.hypot(*(q - p)) > 78 for p in pts): pts.append(q)
    for q in pts:
        a = r.random() * 6.28; L = 46 * (0.8 + 0.5 * r.random())
        for k in range(-5, 6):
            b = a + k * 0.30; l = L * (1 - abs(k) * 0.07); e = q + l * np.array([math.cos(b), math.sin(b)]); n = np.array([-math.sin(b), math.cos(b)]) * l * 0.075; md = q + (e - q) * 0.5; d.polygon([tuple(q), tuple(md + n), tuple(e), tuple(md - n)], fill=255)
    m = blur(np.asarray(im, 'f') / 255, 0.6); s.put(m * 0.95, 'c2'); shirt_common(s, 0.8); s.buttons(0, [0.03 + i * 0.084 for i in range(8)], val=0.92); s.fabric(0.012); return s
def hoodie_common(s, lining=None):
    s.ribs(); s.H -= s.strip * 0; s.sh[: 104 * SS, : 576 * SS] = 1.0; s.H[: 104 * SS, : 576 * SS] = 0; y = np.arange(104 * SS)[:, None] / (104 * SS); ins = np.zeros((s.Hh, s.W), 'f'); ins[: 104 * SS, : 576 * SS] = smoothstep(0.62, 0.70, 1 - y) ; s.put(ins * 1.0, 'c2', 0.72); s.seam([(0, 104 * SS * 0.36), (576 * SS, 104 * SS * 0.36)], 0.9, 2.4, (4,)); s.shoulder(); z = s.Lh; s.pocket(s.P([(-0.155, 0.075), (0.155, 0.075), (0.155, 0.135), (0.105, 0.245), (-0.105, 0.245), (-0.155, 0.135)]), 2.6, (2.6,)); s.body_folds(1.15); s.fabric(0.028, 0.7, 1.2)
    for sg in (1, -1):
        p = [s.F(sg * 0.034, z - 0.075), s.F(sg * 0.040, z - 0.15), s.F(sg * 0.037, z - 0.24), s.F(sg * 0.042, z - 0.30)]; m = s.line(p, 4.0 * SS, 0.8); s.H += blur(m, 1.2) * 2.6; s.put(m, 'c2', 1.0); s.sh *= 1 - 0.30 * np.clip(blur(s.line([q + np.array([2.5 * SS, 1.5 * SS]) for q in p], 5 * SS), 2) - m, 0, 1); s.put(s.line([p[-1], p[-1] + np.array([0, 7 * SS])], 3.6 * SS), 'nt', 0.75, 0.8); e = s.ell(p[0], 4.6 * SS); s.put(e, 'nt', 0.70, 0.8); s.sh *= 1 - 0.7 * s.ell(p[0], 2.2 * SS)
    return s
@tile
def hoodie(): return hoodie_common(Top('hoodie', 6))
@tile
def hoodieprint():
    s = Top('hoodie', 7); h = s.Lh * 0.62
    for i in range(5): s.wave(0, h + 0.045 - i * 0.021, 0.26 - 0.018 * i, 0.010, 0.0085, n=2.5)
    s.text(s.F(0, h - 0.088), 'ПРИБОЙ', 34, 'c2', spacing=2)
    for i in range(7): s.wave(0, s.Lh * 0.72 - i * 0.026, 0.34 - 0.012 * i, 0.012, 0.010, True, n=2.5)
    s.text(s.B(0, s.Lh * 0.38), 'РИФ', 62, 'c2', spacing=5); m = s.region_t(E1 + 0.02, s.t1 - 0.075) * (np.abs(np.sin((s.yy / SS) * 0.155)) > 0.72); s.put(blur(m.astype('f'), 0.6) * 0.9, 'c2'); return hoodie_common(s)
@tile
def bomber():
    s = Top('jacket', 8); s.ribs('c1', 0.94, 0.058, 0.055, [('c2', 0.22, 0.42), ('c2', 0.58, 0.78)]); s.shoulder(); s.zip_front(0.0, s.Lh - 0.012); s.body_folds(1.5)
    for sg in (1, -1): p = [s.F(sg * 0.095, 0.205), s.F(sg * 0.165, 0.095)]; m = s.line(p, 10 * SS, 0.8); s.H += m * 1.4; s.seam(p, 1.4, 3.0); s.stitch(p, 6); s.stitch(p, -6); s.put(s.ell(p[0], 3.2 * SS), 'nt', 0.7, 0.9); s.put(s.ell(p[1], 3.2 * SS), 'nt', 0.7, 0.9)
    s.pocket([s.S(-0.5, 0.10), s.S(0.5, 0.10), s.S(0.5, 0.215), s.S(-0.5, 0.215)], 1.8); s.zip([s.S(-0.36, 0.118), s.S(0.36, 0.118)], 4, 0.65); s.text(s.B(0, s.Lh * 0.66), 'ГАВАНЬ', 38, 'c2', spacing=3)
    for i in range(3): s.wave(0, s.Lh * 0.56 - i * 0.024, 0.26, 0.010, 0.009, True, n=3)
    s.gl += 0.16; s.fabric(0.01, 1.5, 1.5, 0.025); return s
@tile
def track():
    s = Top('jacket', 9); s.ribs('c1', 0.94, 0.05, 0.05); s.shoulder(); s.put(s.region_t(-0.2, s.t1 - 0.05) * s.poly([s.S(-0.20, s.t0 - 0.05), s.S(0.20, s.t0 - 0.05), s.S(0.20, s.t1), s.S(-0.20, s.t1)]), 'c2'); [s.put(s.line([s.S(a, s.t0 - 0.05), s.S(a, s.t1 - 0.05)], 2.4 * SS), 'c2') for a in (-0.38, 0.38)]; hy = s.Lh * 0.70
    s.put(s.poly(s.P([(-0.32, hy + 0.075), (0, hy + 0.012), (0.32, hy + 0.075), (0.32, hy + 0.125), (0, hy + 0.062), (-0.32, hy + 0.125)])), 'c2'); s.put(s.poly(s.P([(-0.32, hy + 0.10), (0, hy + 0.04), (0.32, hy + 0.10), (0.32, hy + 0.15), (0, hy + 0.09), (-0.32, hy + 0.15)], True)), 'c2'); s.text(s.B(0, hy - 0.05), 'СПОРТ', 34, 'c2', spacing=4); s.zip_front(0.0, s.Lh - 0.012, val=0.8); s.put(s.circle_m(0.105, hy - 0.035, 0.018), 'c2'); s.body_folds(1.35); s.gl += 0.20
    for sg in (1, -1): p = [s.F(sg * 0.10, 0.19), s.F(sg * 0.15, 0.09)]; s.seam(p, 1.4, 3.0, (4,))
    s.fabric(0.008, 1.2, 1.2, 0.02); return s
@tile
def denim():
    s = Top('jacket', 10); s.collar_plain(0.96); st = lambda p: s.seam(p, 1.1, 2.4, (3.2, -3.2), 0, 'nt'); z = s.Lh; s.H += s.region_h(-0.1, 0.045) * 1.2; [st(s.hline(0.045, bk)) for bk in (False, True)]; st(s.ring(s.t1 - 0.05)); s.H += s.region_t(s.t1 - 0.05, s.t1 + 0.1) * 1.2; st(s.hline(z * 0.735, False)); st([s.B(-0.28, z * 0.80), s.B(0, z * 0.74), s.B(0.28, z * 0.80)]); s.placket(0, 0.036)
    for sg in (1, -1): st([s.F(sg * 0.060, z * 0.735), s.F(sg * 0.030, 0.045)]); st([s.F(sg * 0.165, z * 0.735), s.F(sg * 0.105, 0.045)]); st([s.B(sg * 0.125, z * 0.76), s.B(sg * 0.085, 0.045)]); s.flap_pocket(sg * 0.112, z * 0.735, 0.105, 0.115, 0.052, ch='nt')
    st([s.S(np.pi * 0.92, s.t0), s.S(np.pi * 0.92, s.t1)]); s.buttons(0, [0.022 + i * 0.080 for i in range(7)], 4.6, val=0.52); s.shoulder(); s.body_folds(1.7); wash = np.clip(noise((s.Hh, s.W), 20, 34, 3) * 0.12 + 0.10 + (s.H - blur(s.H, 8)) * 0.10, 0, 0.5); s.nt += wash * 0.55 * (s.c1 > 0.5); s.c1 *= 1 - wash * 0.35; s.fabric(0.055, 0.5, 2.2, 0.03); return s
@tile
def leather():
    s = Top('jacket', 11); s.collar_plain(0.98); s.gl[:] = 0.44; z = s.Lh; V = s.poly(s.P([(-0.052, z + 0.01), (0.052, z + 0.01), (0.010, z * 0.66), (0, z * 0.62), (-0.010, z * 0.66)])); s.put(V, 'nt', 0.86, 0.05); s.H -= V * 3.0; s.sh *= 1 - 0.40 * V * (1 - blur(V, 7)) * 1.6
    for sg in (1, -1):
        m = s.poly(s.P([(sg * 0.050, z + 0.01), (sg * 0.118, z - 0.075), (sg * 0.088, z - 0.110), (sg * 0.106, z - 0.130), (sg * 0.012, z * 0.64), (sg * 0.004, z * 0.64)])); s.H += m * 2.8; e = np.clip(blur(m, 5) - m, 0, 1); s.sh *= 1 - 0.55 * e; s.stitch(s.P([(sg * 0.110, z - 0.078), (sg * 0.080, z - 0.110), (sg * 0.098, z - 0.130), (sg * 0.016, z * 0.655)]), 3 * sg); s.put(s.ell(s.F(sg * 0.103, z - 0.083), 3.0 * SS), 'nt', 0.75, 1.0); p = [s.F(sg * 0.085, 0.225), s.F(sg * 0.170, 0.150)]; s.zip(p, 4.5, 0.75); s.seam([s.F(sg * 0.13, z * 0.66), s.F(sg * 0.10, 0.02)], 1.0, 2.2, (3,)); s.seam([s.B(sg * 0.12, z * 0.78), s.B(sg * 0.09, 0.02)], 1.0, 2.2, (3,))
    s.zip([s.F(0.0, 0.0), s.F(0.0, z * 0.63)], 5.0, 0.78); s.put(s.region_h(-0.1, 0.034), 'c1', 0.94, 0.8); s.H += s.region_h(-0.1, 0.034) * 1.6; [s.seam(s.hline(0.036, bk), 0.9, 2.2, (3,)) for bk in (False, True)]; s.zip([s.S(-1.9, s.t1 - 0.10), s.S(-1.9, s.t1)], 4, 0.75); s.seam(s.ring(s.t1 - 0.035), 0.9, 2.2); [s.seam([s.S(a, 0.06), s.S(a, E1 + 0.02)], 0.7, 2.0) for a in (-0.55, 0.55)]
    for i in range(5): s.ridge(np.array([s.S(a, E1 - 0.035 + i * 0.020 + 0.005 * math.sin(a * 3 + i)) for a in np.linspace(-1.3, 2.3, 11)]), 2.2, 4.0)
    s.shoulder(); s.body_folds(2.0); g = noise((s.Hh, s.W), 1.5, 1.5, 8); s.H += np.clip(g, -2, 1) * 0.10; s.fabric(0.03, 1.2, 1.2, 0.05); hi_ = np.clip((s.H - blur(s.H, 6)) * 0.20, 0, 0.35); s.nt += hi_ * 0.10; return s
@tile
def suit():
    s = Top('suit', 12); z = s.Lh; q = 104 * SS; s.put(s.poly([(0, 0), (576 * SS, 0), (576 * SS, 52 * SS), (0, 52 * SS)]), 'c2', 1.0); s.put(s.poly([(0, 52 * SS), (576 * SS, 52 * SS), (576 * SS, q), (0, q)]), 'c1', 0.96); b0 = z * 0.40; V = s.poly(s.P([(-0.075, z + 0.02), (0.075, z + 0.02), (0.062, z - 0.05), (0.004, b0), (-0.004, b0), (-0.062, z - 0.05)])); s.put(V, 'c2', 1.0, 0.05); s.H -= V * 4.0; [s.stitch([s.F(d, z), s.F(d, b0)], 0) for d in ()]
    tie = s.poly(s.P([(-0.012, z - 0.030), (0.012, z - 0.030), (0.0085, z - 0.062), (0.027, z * 0.52), (0.012, b0 - 0.004), (-0.012, b0 - 0.004), (-0.027, z * 0.52), (-0.0085, z - 0.062)])) * np.clip(V * 1.4, 0, 1); knot = s.poly(s.P([(-0.018, z - 0.022), (0.018, z - 0.022), (0.010, z - 0.056), (-0.010, z - 0.056)])); tm = np.maximum(tie, knot * V); s.put(tm, 'nt', 0.17, 0.35); s.nt += tm * 0.05 * (np.sin((s.xx + s.yy) * 0.30) > 0.4); s.H += tm * 1.8 + knot * V * 1.6; s.sh *= 1 - 0.42 * np.clip(blur(tm, 4) - tm, 0, 1) * V
    for sg in (1, -1):
        L = s.P([(sg * 0.074, z + 0.02), (sg * 0.130, z - 0.070), (sg * 0.092, z - 0.092), (sg * 0.128, z - 0.112), (sg * 0.118, z * 0.62), (sg * 0.006, b0 - 0.012), (sg * 0.002, b0 + 0.004), (sg * 0.058, z - 0.055)]); m = s.poly(L); s.H += m * 2.6; s.sh *= 1 - 0.50 * np.clip(blur(m, 5) - m, 0, 1) * (1 - V * 0.3); s.sh *= 1 + 0.03 * m; s.seam(s.P([(sg * 0.092, z - 0.090), (sg * 0.060, z - 0.066)]), 0.9, 2.0); s.flap_pocket(sg * 0.120, z * 0.30, 0.125, 0.045, 0.045, btn=False, mm=1.8); s.seam([s.F(sg * 0.115, z * 0.62), s.F(sg * 0.105, z * 0.30)], 0.6, 1.8); s.seam([s.B(sg * 0.14, z * 0.80), s.B(sg * 0.09, 0.0)], 0.6, 1.8)
    s.seam([s.F(0.004, b0), s.F(0.006, 0.10), s.F(0.030, 0.0)], 2.0, 3.0); m = s.poly(s.P([(0.004, b0), (0.008, 0.08), (0.04, -0.01), (0.33, -0.01), (0.33, b0)])); s.H += m * 1.2; s.buttons(0.016, [b0 - 0.018, b0 - 0.112], 5.4, val=0.10); pk = s.P([(0.075, z * 0.665), (0.165, z * 0.675), (0.165, z * 0.675 - 0.020), (0.075, z * 0.665 - 0.020)]); s.pocket(pk, 1.6, ()); s.put(s.poly(s.P([(0.090, z * 0.667), (0.105, z * 0.667 + 0.026), (0.118, z * 0.67 + 0.010), (0.132, z * 0.67 + 0.030), (0.150, z * 0.673)])), 'c2', 1.0); s.seam([s.B(0, z - 0.02), s.B(0, 0.0)], 0.7, 2.0); s.seam([s.B(0, 0.17), s.B(0, 0.0)], 1.6, 2.6); s.shoulder(); [s.button(s.S(-2.1, s.t1 - 0.020 - i * 0.021), 3.2, val=0.10) for i in range(3)]; s.put(s.region_t(s.t1 - 0.008, s.t1 + 0.1), 'c2', 1.0); s.body_folds(0.75); s.fabric(0.022, 0.6, 0.6, 0.012); return s
def uniform_common(s, dark=0.16):
    z = s.Lh; shirt_common(s, 0.9); s.buttons(0, [0.03 + i * 0.084 for i in range(8)], 3.8, val=0.55)
    for sg in (1, -1): s.flap_pocket(sg * 0.105, z * 0.705, 0.105, 0.125, 0.045); m = s.poly([s.S(-0.42, s.t0 + 0.02), s.S(0.42, s.t0 + 0.02), s.S(0.30, 0.105), s.S(-0.30, 0.105)]) if sg > 0 else 0; s.H += m * 1.8; s.put(m, 'c2', 0.92); s.sh *= 1 - 0.35 * np.clip(blur(m, 4) - m, 0, 1) if sg > 0 else 1
    [s.put(s.line([s.S(-0.30, t), s.S(0.30, t)], 3.0 * SS), 'nt', 0.72, 0.8) for t in (0.055, 0.070)]; c = [s.S(0.15 + 0.42 * a, 0.165 + 0.040 * b) for a, b in ((-1, -0.9), (1, -0.9), (1, 0.35), (0, 1.0), (-1, 0.35))]; m = s.poly(c); s.put(m, 'c2', 1.0); s.H += m * 1.2; s.stitch(c + [c[0]], 0, 'nt', val=0.8); return s
@tile
def police():
    s = Top('shirt', 13); z = s.Lh; uniform_common(s); t = s.poly(s.P([(-0.012, z - 0.022), (0.012, z - 0.022), (0.0085, z - 0.055), (0.024, z * 0.36), (0, z * 0.31), (-0.024, z * 0.36), (-0.0085, z - 0.055)])); s.put(t, 'nt', 0.10, 0.25); s.H += t * 2.2; s.sh *= 1 - 0.4 * np.clip(blur(t, 4) - t, 0, 1); b = s.F(0.105, z * 0.775); st = [b + 15 * SS * (1 if i % 2 == 0 else 0.50) * np.array([math.sin(i * math.pi / 8), -math.cos(i * math.pi / 8)]) for i in range(16)]; m = s.poly(st); s.put(m, 'nt', 0.82, 1.0); s.H += blur(m, 1.5) * 2.6; s.put(s.ell(b, 5 * SS), 'c1', 0.9, 0.6); s.put(s.rect_m(-0.105, z * 0.735, 0.075, 0.016), 'nt', 0.80, 0.8); s.put(s.rect_m(0, z * 0.72, 0.315, 0.062, True), 'nt', 0.92, 0.7); s.text(s.B(0, z * 0.72), 'ПОЛИЦИЯ', 22, 'c1', 0.9, spacing=1); s.fabric(0.012); return s
@tile
def medic():
    s = Top('shirt', 14); z = s.Lh; uniform_common(s)
    for bk in (False, True):
        for h in (0.13, z * 0.50): s.put(s.region_h(h, h + 0.036, bk), 'nt', 0.86, 0.75); s.put(s.region_h(h - 0.010, h, bk), 'c2', 1.0); s.put(s.region_h(h + 0.036, h + 0.046, bk), 'c2', 1.0)
    s.put(s.region_t(E1 - 0.05, E1 - 0.015), 'nt', 0.86, 0.75)
    def star(c, r):
        for k in range(3): a = k * math.pi / 3; d = np.array([math.sin(a), math.cos(a)]) * r * SS; n = np.array([d[1], -d[0]]) * 0.30; s.put(s.poly([c + d + n, c + d - n, c - d - n, c - d + n]), 'nt', 0.94)
    star(s.F(0.105, z * 0.775), 14); star(s.B(0, z * 0.80), 24); s.text(s.B(0, z * 0.665), 'СКОРАЯ', 36, 'nt', 0.94, spacing=4); s.fabric(0.012); return s
@tile
def vest():
    s = Top('tee', 15); z = s.Lh; slv = s.region_t(-0.3, s.t1 + 0.1); s.put(slv, 'nt', 0.20); s.put(s.strip, 'nt', 0.18); s.rib(s.strip); body = np.clip(s.region_h(-0.1, z + 0.1), 0, 1); arm = np.zeros((s.Hh, s.W), 'f')
    for bk in (False, True):
        for sg in (1, -1): arm = np.maximum(arm, s.poly(s.P([(sg * 0.180, z + 0.1), (sg * 0.172, z * 0.80), (sg * 0.200, z * 0.66), (sg * 0.32, z * 0.62), (sg * 0.32, z + 0.1)], bk)))
    nk_ = s.poly(s.P([(-0.080, z + 0.05), (0.080, z + 0.05), (0.004, z * 0.60), (-0.004, z * 0.60)])); arm = np.maximum(arm, nk_); s.put(arm, 'nt', 0.20); s.H += (body - arm) * 2.6; e = np.clip(blur(body - arm, 4) - (body - arm), 0, 1) * arm; s.sh *= 1 - 0.5 * e
    for bk in (False, True):
        for h in (z * 0.16, z * 0.42): b = s.region_h(h - 0.012, h + 0.062, bk) * (1 - arm); s.put(b, 'c2'); r = s.region_h(h, h + 0.050, bk) * (1 - arm); s.put(r, 'nt', 0.82, 0.9); s.H += r * 0.5
        for sg in (1, -1): p = [s.F(sg * 0.118, z * 0.48, bk), s.F(sg * 0.112, z + 0.05, bk)]; s.put(s.line(p, 0.074 * s.kx * SS) * (1 - arm), 'c2'); s.put(s.line(p, 0.050 * s.kx * SS) * (1 - arm), 'nt', 0.82, 0.9)
    s.zip([s.F(0, 0), s.F(0, z * 0.60)], 5, 0.35); s.text(s.B(0, z * 0.60), 'ПОРТ', 34, 'nt', 0.12, spacing=6); s.shoulder(); s.hems(); s.body_folds(1.1); s.fabric(0.015); return s
@tile
def puffer():
    s = Top('puffer', 16); s.collar_plain(1.0); s.gl[:] = 0.38; z = s.Lh; [s.H.__isub__(s.region_h(-0.1, 0.045, bk) * 0.5) for bk in (False, True)]; m = np.maximum(s.region_h(-0.1, 0.045), s.region_t(s.t1 - 0.042, s.t1 + 0.1)); s.put(m, 'c2', 0.9); s.rib(m); y = np.arange(104 * SS)[:, None] / (104 * SS); s.H[: 104 * SS, : 576 * SS] += np.abs(np.sin(y * np.pi * 2.2)) ** 0.6 * 4.0; s.zip_front(0, z - 0.01, val=0.55); s.put(s.rect_m(0.115, z * 0.735, 0.060, 0.032), 'c2'); s.wave(0.115, z * 0.735, 0.045, 0.004, 0.005, n=2, ch='c1'); r = np.random.default_rng(6)
    for i in range(150): c = r.random(2) * [s.W, s.Hh]; a = r.random() * 0.8 - 0.4 + (math.pi / 2); l = (10 + 16 * r.random()) * SS; s.ridge(np.array([c + np.array([math.cos(a), math.sin(a)]) * l * t + np.array([3 * math.sin(t * 5), 0]) for t in np.linspace(-0.5, 0.5, 5)]), 0.9, 2.6)
    s.fabric(0.01, 1, 1, 0.03); return s
@tile
def storm():
    s = Top('hoodie', 17); hoodie_common(s); z = s.Lh; s.put(np.maximum(s.region_h(z * 0.62, z + 0.1, False), s.region_h(z * 0.62, z + 0.1, True)) * (1 - s.strip), 'c2', 1.0); s.put(s.region_t(-0.3, 0.115), 'c2'); [s.seam(s.hline(z * 0.62, bk), 1.2, 3.0, (4,)) for bk in (False, True)]; s.zip_front(0, z - 0.03, val=0.8); s.put(s.region_h(z * 0.60, z * 0.615), 'nt', 0.85, 0.8); s.text(s.B(0, z * 0.50), 'ШКВАЛ', 30, 'nt', 0.92, spacing=4); s.gl += 0.22; return s
@tile
def overall():
    s = Top('shirt', 18); z = s.Lh; shirt_common(s, 1.2); s.zip_front(0, z - 0.02, val=0.5); s.put(np.maximum(s.region_h(z * 0.56, z * 0.56 + 0.040), s.region_t(E1 - 0.09, E1 - 0.055)), 'nt', 0.84, 0.85); [s.flap_pocket(sg * 0.105, z * 0.74, 0.105, 0.115, 0.045) for sg in (1, -1)]; s.put(s.region_t(-0.3, 0.06), 'c2'); s.put(s.region_h(z * 0.86, z + 0.1), 'c2'); s.text(s.B(0, z * 0.70), 'СЕРВИС', 32, 'c2', spacing=4); r = np.random.default_rng(5)
    for i in range(16): c = r.random(2) * [s.W, s.Hh]; s.sh *= 1 - 0.30 * s.ell(c, (6 + 14 * r.random()) * SS, (5 + 9 * r.random()) * SS, 5)
    s.fabric(0.02); return s
@tile
def santa():
    s = Top('jacket', 19); z = s.Lh; fur = np.maximum.reduce([s.region_h(-0.1, 0.075), s.region_t(s.t1 - 0.075, s.t1 + 0.1), s.strip, s.poly(s.P([(-0.038, 0), (0.038, 0), (0.038, z + 0.1), (-0.038, z + 0.1)]))]); fur = blur(fur, 2) + 0; s.put(np.clip(fur, 0, 1), 'c2', 1.0, 0.0); n_ = noise((s.Hh, s.W), 1.8, 1.8, 3); s.H += fur * (n_ * 0.9 + 3.0); s.sh *= 1 + fur * n_ * 0.05; b = s.region_h(z * 0.36, z * 0.36 + 0.055); s.put(b, 'nt', 0.07, 0.6); s.H += b * 2.0; s.put(s.rect_m(0, z * 0.36 + 0.027, 0.075, 0.062) - s.rect_m(0, z * 0.36 + 0.027, 0.045, 0.036), 'nt', 0.75, 1.0); s.shoulder(); s.body_folds(1.4); s.fabric(0.03, 1, 1, 0.03); return s
@tile
def shadow():
    """Чёрная куртка «Тень»: матовая, ремни, скрытая молния."""
    s = Top('jacket', 20); z = s.Lh; s.ribs('c1', 0.85, 0.05, 0.05); s.put(np.maximum(s.region_h(z * 0.70, z + 0.1), s.region_t(-0.3, 0.13)) * (1 - s.strip), 'c2', 1.0); s.gl += s.region_h(z * 0.70, z + 0.1) * 0.3; p = [s.F(-0.105, 0.05), s.F(0.018, z * 0.62), s.F(0.035, z)]; s.zip(p[:2], 4, 0.30); s.zip(p[1:], 4, 0.30); [s.seam(s.hline(z * 0.70, bk), 1.0, 2.4, (3,)) for bk in (False, True)]; [s.pocket([s.S(-0.55, a), s.S(0.55, a), s.S(0.55, b), s.S(-0.55, b)], 2.0) for a, b in ((0.10, 0.20),)]
    for a, b, bk in (((-0.20, z * 0.74), (0.17, 0.10), False), ((0.20, z * 0.76), (-0.17, 0.10), True)): m = s.line([s.F(*a, bk), s.F(*b, bk)], 0.032 * s.kx * SS); s.put(m, 'c2', 0.75, 0.25); s.H += m * 2.4; s.sh *= 1 - 0.4 * np.clip(blur(m, 4) - m, 0, 1)
    s.shoulder(); s.body_folds(1.5); s.fabric(0.012, 1, 1, 0.03); return s

# ---------- низ ----------
class Low(Tile):
    def __init__(s, geo, seed=1): super().__init__(LOW, seed); s.b, s.meta = base(geo); m = s.meta; s.Lh = m['z1'] - m['z0']; s.kx = 256 * 0.985 / 0.27; s.yy, s.xx = np.mgrid[0:s.Hh, 0:s.W].astype('f'); s.top = m['z1']; s.bot = m['z0']
    def band(s, z0, z1): return np.maximum(*(s.poly([s.G(-0.05, z0, b), s.G(1.05, z0, b), s.G(1.05, z1, b), s.G(-0.05, z1, b)]) for b in (False, True)))
    def hl(s, z, b): return [s.G(u, z, b) for u in np.linspace(-0.01, 1.01, 7)]
    fabric = Top.fabric
    def folds_low(s, k=1.0):
        s.folds(s.G(0.05, 0.86), -14, 3, 82, 19, 1.15 * k, 5.2, seed=2); s.folds(s.G(0.05, 0.845, True), -22, 3, 78, 18, 1.15 * k, 5.4, seed=4)
        if s.bot < 0.3:
            for i in range(4): s.ridge(np.array([s.G(u, 0.505 + (i - 1.5) * 0.030 + 0.010 * math.sin(u * 4 + i), True) for u in np.linspace(0.05, 0.95, 9)]), 1.8 * k, 4.4)
            for i in range(3): s.ridge(np.array([s.G(u, 0.475 - i * 0.026 + 0.012 * math.sin(u * 3 + i * 2)) for u in np.linspace(0.1, 0.9, 9)]), 1.0 * k, 4.6)
            for b in (False, True):
                for i in range(4): s.ridge(np.array([s.G(u, s.bot + 0.045 + i * 0.026 + 0.008 * math.sin(u * 5 + i * 1.7), b) for u in np.linspace(0.0, 1.0, 9)]), 1.5 * k, 3.6)
    def waist(s, h=0.040, btn=True, val=0.98): m = s.band(s.top - h, s.top + 0.1); s.H += m * 1.4; [s.seam(s.hl(s.top - h, b), 1.0, 2.2, (3,)) for b in (False, True)]; btn and s.button(s.G(0.02, s.top - h / 2), 5.5, val=0.55)
    def belt(s, val=0.10): m = s.band(s.top - 0.040, s.top - 0.004); s.put(m, 'nt', val, 0.55); s.H += m * 1.8; r = s.poly([s.G(-0.05, s.top - 0.043), s.G(0.085, s.top - 0.043), s.G(0.085, s.top - 0.001), s.G(-0.05, s.top - 0.001)]); s.put(r, 'nt', 0.72, 1.0); [s.put(s.line([s.G(u, s.top - 0.046, b), s.G(u, s.top, b)], 4.5 * SS), 'c1', 0.95) for u in (0.42, 0.92) for b in (False, True)]
def pants_common(s, ch=None, two=True):
    st = lambda p, o=(3.0,): s.seam(p, 1.0, 2.2, o, 0, ch); [st([s.G(0.985, s.top, b), s.G(0.985, s.bot, b)], (-3.5,)) for b in (False, True)]; [st([s.G(0.012, 0.84, b), s.G(0.012, s.bot, b)], (3.5,) if two else ()) for b in (False, True)]; st([s.G(0.012, s.top, False), s.G(0.012, 0.86, False)]); s.stitch([s.G(0.13, s.top - 0.04), s.G(0.13, s.top - 0.13), s.G(0.02, s.top - 0.17)], 0, ch)
def jeans_paint(s, dark=False):
    s.waist(); pants_common(s, 'nt'); st = lambda p: s.seam(p, 1.1, 2.4, (2.8, -2.8), 0, 'nt'); st([s.G(0.42, s.top - 0.04), s.G(0.62, s.top - 0.10), s.G(0.98, s.top - 0.125)]); st([s.G(0.0, s.top - 0.105, True), s.G(0.98, s.top - 0.075, True)]); s.pocket([s.G(0.30, s.top - 0.115, True), s.G(0.80, s.top - 0.105, True), s.G(0.80, s.top - 0.22, True), s.G(0.55, s.top - 0.25, True), s.G(0.30, s.top - 0.225, True)], 1.6, (2.4,), 'nt'); [s.put(s.ell(s.G(u, s.top - 0.055), 3 * SS), 'nt', 0.60, 0.8) for u in (0.44, 0.96)]; s.H += s.band(s.bot - 0.1, s.bot + 0.016) * 1.0; [s.stitch(s.hl(s.bot + 0.014, b), 0, 'nt') for b in (False, True)]; [s.put(s.line([s.G(u, s.top - 0.045, b), s.G(u, s.top, b)], 5 * SS), 'c1', 0.98) for u in (0.36, 0.88) for b in (False, True)]; s.folds_low(1.25)
    z = s.top - (s.yy / SS) / 512 * s.Lh; u = (s.xx / SS % 256) / 256; fr = (s.xx < 256 * SS).astype('f'); th = np.exp(-((u - 0.50) / 0.24) ** 2) * (np.exp(-((z - 0.70) / 0.13) ** 2) + 0.7 * np.exp(-((z - 0.50) / 0.055) ** 2)) * fr + 0.7 * np.exp(-((u - 0.48) / 0.28) ** 2) * np.exp(-((z - 0.88) / 0.07) ** 2) * (1 - fr); wash = np.clip(th * 0.55 + noise((s.Hh, s.W), 16, 40, 5) * 0.05 + (s.H - blur(s.H, 7)) * 0.10, 0, 0.7); s.nt += wash * (0.30 if not dark else 0.12) * (s.c1 > 0.5); s.c1 *= 1 + wash * 0.10; s.fabric(0.06, 0.5, 2.4, 0.03); return s
@tile
def jeans(): return jeans_paint(Low('jeans', 21))
@tile
def pants():
    s = Low('pants', 22); s.waist(0.038, False); s.belt(); pants_common(s); s.seam([s.G(0.66, s.top - 0.045), s.G(0.96, s.top - 0.20)], 1.4, 2.6, (3,)); s.seam([s.G(0.32, s.top - 0.10, True), s.G(0.78, s.top - 0.10, True)], 1.6, 2.6); s.button(s.G(0.55, s.top - 0.115, True), 3, val=0.2)
    for b in (False, True): s.ridge(np.array([s.G(0.52, z, b) for z in np.linspace(s.top - 0.10, s.bot, 14)]), 1.6, 2.2)
    s.folds_low(0.9); s.fabric(0.014); return s
@tile
def jogger():
    s = Low('jogger', 23); m = np.maximum(s.band(s.top - 0.040, s.top + 0.1), s.band(s.bot - 0.1, s.bot + 0.050)); s.rib(m) if hasattr(s, 'rib') else None; w = np.sin(s.xx * 2 * np.pi / (3 * SS)); s.H += m * w * 0.55; s.sh *= 1 + m * w * 0.05; [s.seam(s.hl(z, b), 1.0, 2.2) for z in (s.top - 0.040, s.bot + 0.050) for b in (False, True)]
    for b in (False, True): s.put(s.poly([s.G(0.90, s.top - 0.04, b), s.G(1.05, s.top - 0.04, b), s.G(1.05, s.bot + 0.05, b), s.G(0.90, s.bot + 0.05, b)]), 'c2'); s.put(s.line([s.G(0.80, s.top - 0.04, b), s.G(0.80, s.bot + 0.05, b)], 2.6 * SS), 'c2')
    s.seam([s.G(0.60, s.top - 0.045), s.G(0.90, s.top - 0.20)], 1.4, 2.6, (3,)); [s.put(s.line([s.G(0.03 + 0.05 * k, s.top - 0.03), s.G(0.05 + 0.07 * k, s.top - 0.15)], 3.4 * SS), 'c2') for k in (0, 1)]; s.folds_low(1.3); s.gl += 0.10; s.fabric(0.014); return s
@tile
def cargo():
    s = Low('pants', 24); s.waist(0.038, False); s.belt(0.14); pants_common(s); s.seam([s.G(0.66, s.top - 0.045), s.G(0.96, s.top - 0.19)], 1.4, 2.6, (3,))
    for b in (False, True): s.pocket([s.G(0.62, 0.72, b), s.G(1.05, 0.72, b), s.G(1.05, 0.54, b), s.G(0.62, 0.54, b)], 3.0); s.pocket([s.G(0.60, 0.735, b), s.G(1.05, 0.735, b), s.G(1.05, 0.675, b), s.G(0.60, 0.675, b)], 2.2); s.button(s.G(0.83, 0.688, b), 3.4, val=0.3)
    s.pocket([s.G(0.16, 0.60), s.G(0.84 - 0.24, 0.60), s.G(0.60, 0.40), s.G(0.16, 0.40)], 1.4); s.pocket([s.G(0.30, s.top - 0.10, True), s.G(0.80, s.top - 0.10, True), s.G(0.80, s.top - 0.235, True), s.G(0.30, s.top - 0.235, True)], 1.6); s.put(s.band(0.30, 0.335), 'c2', 1.0, 0.5); s.folds_low(1.3); s.fabric(0.02); return s
@tile
def shorts():
    s = Low('shorts', 25); s.waist(0.036, False); pants_common(s); s.put(s.poly([s.G(0.86, s.top - 0.036), s.G(1.05, s.top - 0.036), s.G(1.05, s.bot), s.G(0.86, s.bot)]), 'c2'); s.put(s.poly([s.G(0.86, s.top - 0.036, True), s.G(1.05, s.top - 0.036, True), s.G(1.05, s.bot, True), s.G(0.86, s.bot, True)]), 'c2'); [s.put(s.line([s.G(0.03 + 0.05 * k, s.top - 0.03), s.G(0.06 + 0.10 * k, s.top - 0.13)], 3.6 * SS), 'c2') for k in (0, 1)]; [s.stitch(s.hl(s.bot + 0.018, b), 0) for b in (False, True)]; s.seam([s.G(0.55, s.top - 0.04), s.G(0.86, s.top - 0.17)], 1.4, 2.6, (3,)); s.folds_low(1.2); s.fabric(0.016); return s
@tile
def shortsj():
    s = Low('shorts', 26); return jeans_paint(s)
def quiet(s):
    """Убирает запечённые заломы и тень спереди, где сходятся штанины."""
    b = s.b.copy(); x, y, w, h = R_LF; Y, X = np.mgrid[0:b.shape[0], 0:b.shape[1]] + 0.5; u = (X - x) / w; z = s.meta['z1'] - (Y - y) / h * s.Lh; m = np.clip(1.35 * np.exp(-(u / 0.34) ** 2 - ((z - 0.865) / 0.075) ** 2), 0, 1) * (u > -0.02) * (u < 1.0); b[..., :2] *= (1 - 0.9 * m)[..., None]; b[..., 2] += (1 - b[..., 2]) * 0.85 * m; b[..., 3] *= 1 - 0.95 * m; return b
if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(T_)
    for n in names: t0 = time.time(); s = T_[n](); rgb, nr = s.finish(quiet(s) if isinstance(s, Low) else s.b); np.savez(WORK + f'/t_{n}.npz', rgb=rgb.astype('f2'), nrm=nr.astype('f2')); log(n, round(time.time() - t0, 1), 'с')
