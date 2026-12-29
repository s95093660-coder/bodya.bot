"""Мопед, спортбайк и багги: общего кузова у них нет, машина собирается из панелей, труб и агрегатов.
Группы: half — отражается, full — стоит как есть, turn — отражается и поворачивается вместе с передним колесом."""
from car import *
from m_suv import rbox3
sh = lambda P, z, y, x: psdf(P, z + 0 * x, y + 0 * x).reshape(np.shape(x))
def ell(x, y, z, c, r, p=2.): return ((np.abs((x - c[0]) / r[0]) ** p + np.abs((y - c[1]) / r[1]) ** p + np.abs((z - c[2]) / r[2]) ** p) ** (1 / p) - 1) * min(r)
def cap(x, y, z, a, b, r):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; px, py, pz = x - a[0], y - a[1], z - a[2]; h = np.clip((px * d[0] + py * d[1] + pz * d[2]) / (d @ d), 0, 1); return np.sqrt((px - d[0] * h) ** 2 + (py - d[1] * h) ** 2 + (pz - d[2] * h) ** 2) - r
def disk(A, c, r, n, lab, seg=14, dome=0., ao=1.):
    """Круглая линза или крышка: центр, радиус, куда смотрит."""
    n = unit(np.asarray(n, float)); u = unit(np.cross(n, [0, 1., 0] if abs(n[1]) < .9 else [1., 0, 0])); w = np.cross(n, u); a = np.linspace(0, 2 * math.pi, seg + 1); rr = np.array([0, .6, 1.]) * r; G = np.array([[np.asarray(c) + u * math.cos(t) * q + w * math.sin(t) * q + n * dome * (1 - (q / r) ** 2) for q in rr] for t in a]); A.grid(G, lab, n, ao)
def coil(A, a, b, r, w, turns, lab, seg=4, k=10):
    """Пружина между точками a и b."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); u = unit(np.cross(d, [1., 0, 0])); v = np.cross(d, u); t = np.linspace(0, 1, int(turns * k) + 1); A.tube(a + np.outer(t, b - a) + r * (np.outer(np.cos(t * turns * 2 * math.pi), u) + np.outer(np.sin(t * turns * 2 * math.pi), v)), w, lab, seg)

class Solo:
    rake = 0.
    def __init__(s, L, W, H, wb, fo, R, tw, gc): s.L, s.W, s.H, s.wb, s.fo, s.R, s.tw, s.gc = L, W, H, wb, fo, R, tw, gc; s.zf = L / 2 - fo; s.zr = s.zf - wb; s.Ra = R + .03
    def solo(s):
        B = s.bodies(); P = [(g, part(f, lo, hi, h, z, T, half=g != 'full', err=.012, nw=.3)) for g, f, lo, hi, h, z, T in B]; out = dict(half=[], full=[], turn=[]); F = lambda V: np.minimum.reduce([f(*V.T) for g, f, *_ in B] + [f(-V[:, 0], V[:, 1], V[:, 2]) for g, f, *_ in B if g == 'full'][:0])
        for q in range(3):
            A = dict(half=Acc(), full=Acc(), turn=Acc())
            for g, r in P:
                if len(r[q][1]): A[g].add(*r[q][:4])
            s.more(A, q)
            for g in A:
                o = A[g].out()
                if o is not None:   # мягкое затенение по расстоянию до соседних панелей
                    v, t, l, n, a, k = o; w = 0.
                    for i, h in enumerate((.025, .06, .13, .26)): w = w + .5 ** i * np.clip(1 - F(v + n * h) / h, 0, 1)
                    a = a * np.clip(1.06 - .52 * w, .16, 1) * (.72 + .28 * np.clip(n[:, 1] + 1, 0, 1)); o = (v, t, l, n, a, k)
                out[g].append(o)
        return dict(lods=out['half'], full=out['full'], turn=out['turn'], parts=s.extras(), info=s.facts(), Ra=s.Ra)
    def extras(s): return {}

class strizh(Solo):
    """«Стриж»: городской мопед — щиток, плоский пол, круглая фара, багажник."""
    rake = .31
    def bodies(s):
        zf, R = s.zf, s.R; P1 = loop([(-.96, .665), (-.92, .752), (-.55, .772, .1), (-.13, .752), (-.03, .64, .06), (-.055, .35), (-.22, .32), (-.35, .46, .10), (-.60, .59, .10)], .035); w1 = C((-1.0, .05), (-.88, .095), (-.62, .155), (-.35, .182), (-.15, .176), (0, .12)); P2 = loop([(-.87, .748), (-.88, .800), (-.78, .845), (-.56, .850), (-.44, .815), (-.30, .800), (-.06, .796), (-.015, .770), (-.03, .738)], .03); w2 = C((-.95, .08), (-.8, .125), (-.5, .142), (-.25, .132), (0, .085))
        cowl = lambda x, y, z: rmax(sh(P1, z, y, x), np.abs(x) - w1(z) + .55 * np.maximum(.52 - y, 0) ** 1.5 - .010 * np.sin(np.clip((y - .5) / .22, 0, 1) * math.pi), .040); vent = poly([(-.70, .655), (-.40, .640), (-.33, .690), (-.66, .712)], .015); low = lambda y, z: y - .43 - .35 * np.maximum(-z - .30, 0)
        seat = lambda x, y, z: rmax(sh(P2, z, y, x), np.abs(x) - w2(z), .030); zc = C((.24, .30), (.36, .385), (.55, .478), (.75, .505), (.98, .455)); ws = C((.24, .15), (.4, .19), (.6, .222), (.8, .212), (.98, .10))
        shield = lambda x, y, z: rmin(rmaxs(.012, np.abs(z - zc(y) + 1.25 * x * x) * .92 - .016, np.abs(x) - ws(y), y - .962, .27 - y), ell(x, y, z, (0, .63, .475), (.082, .31, .100), 2.3), .045); inner = lambda x, y, z: z - zc(y) + 1.25 * x * x + .006
        floor = lambda x, y, z: rbox3(x, y - .312, z - .14, .172, .040, .34, .022)
        mg = lambda x, y, z: rmaxs(.004, np.abs(np.hypot(y - R, z - zf) - R - .050 + 4.2 * x * x) - .0055, np.abs(x) - .070 + .10 * np.maximum(R - y + .05, 0), R + .06 - y - .55 * np.maximum(zf - z, 0))
        bar = lambda x, y, z: rmin(ell(x, y, z, (0, 1.010, .400), (.165, .070, .095), 2.5), ell(x, y, z, (0, 1.0, .450), (.092, .092, .080), 2.2), .030); hr = lambda x, y: np.hypot(x, y - 1.0)
        return [('half', cowl, (0, .28, -1.0), (.24, .82, .02), .0085, lambda x, y, z: [('gloss', np.maximum(vent(z, y), .06 - x)), ('chrome', np.maximum(np.abs(y - .600 - .05 * z) - .0055, np.maximum(.06 - x, np.abs(z + .42) - .40))), ('plastic', low(y, z)), ('paint', 0 * x - 1)], (900, 300, 90)),
            ('half', seat, (0, .70, -.93), (.17, .88, .02), .0085, lambda x, y, z: [('plastic', y - .762), ('chrome', y - .770), ('seat', 0 * x - 1)], (420, 130, 40)),
            ('half', shield, (0, .24, .24), (.26, .99, .62), .0075, lambda x, y, z: [('plastic', inner(x, y, z)), ('gloss', rmaxs(.01, x - .040, np.abs(y - .74) - .055, .5 - z)), ('chrome', rmaxs(.01, x - .048, np.abs(y - .74) - .063, .5 - z)), ('paint2', rmaxs(.002, x - .016, y - .66, .5 - z)), ('paint', 0 * x - 1)], (1100, 360, 110)),
            ('half', floor, (0, .25, -.22), (.20, .37, .50), .008, lambda x, y, z: [('rubber', np.maximum(.345 - y, x - .145)), ('plastic', y - .300), ('paint', 0 * x - 1)], (220, 70, 24)),
            ('turn', mg, (0, .24, zf - .36), (.10, .63, zf + .36), .0062, lambda x, y, z: [('plastic', np.hypot(y - R, z - zf) - R - .050 + 4.2 * x * x), ('paint', 0 * x - 1)], (520, 160, 50)),
            ('turn', bar, (0, .89, .26), (.19, 1.12, .56), .0070, lambda x, y, z: [('head', np.maximum(hr(x, y) - .068, .47 - z)), ('chrome', np.maximum(hr(x, y) - .082, .465 - z)), ('gloss', rmaxs(.012, 1.045 - y, x - .085, z - .43)), ('plastic', z - .355), ('paint', 0 * x - 1)], (700, 230, 70)),
            ('half', lambda x, y, z: ell(x, y, z, (0, .700, -.940), (.098, .030, .034), 2.6), (0, .65, -1.0), (.12, .75, -.88), .006, lambda x, y, z: [('amber', np.maximum(.066 - x, z + .93)), ('tail', z + .938), ('plastic', 0 * x - 1)], (160, 60, 16)),
            ('full', lambda x, y, z: rmin(rbox3(x - .105, y - .325 - .06 * (z + .44), z + .44, .048, .080, .255, .035), ell(x, y, z, (.105, .285, -.65), (.05, .075, .08), 2.4), .02), (.03, .20, -.78), (.19, .46, -.14), .008, lambda x, y, z: [('metal', x - .118), ('chrome', np.maximum(np.abs(y - .33 - .06 * (z + .44)) - .008, np.abs(z + .42) - .16)), ('dark', 0 * x - 1)], (420, 130, 40)),
            ('full', lambda x, y, z: np.minimum(cap(x, y, z, (-.140, .315, -.52), (-.165, .385, -.90), .047), cap(x, y, z, (-.075, .26, -.20), (-.140, .305, -.52), .017)), (-.24, .20, -.98), (-.03, .46, -.14), .0075, lambda x, y, z: [('plastic', rmaxs(.01, -.150 - x if False else x + .165, .30 - y, np.abs(z + .70) - .15)), ('grille', np.maximum(z + .932, np.hypot(x + .167, y - .39) - .024)), ('metal', 0 * x - 1)], (420, 130, 36))]
    def more(s, A, q):
        n = [8, 5, 3][q]; H, F, T = A['half'], A['full'], A['turn']; R, zf, zr = s.R, s.zf, s.zr
        T.tube([(.082, R, zf), (.080, .46, zf - .055), (.060, .70, zf - .14)], .021, 'metal', n); T.tube([(.082, R - .01, zf), (.082, R + .085, zf - .022)], .029, 'plastic', n)
        T.tube([(.12, 1.020, .400), (.20, 1.030, .375), (.265, 1.030, .335), (.335, 1.022, .285)], .0115, 'metal', n); T.tube([(.248, 1.030, .345), (.340, 1.0215, .281)], .0185, 'rubber', n)
        if q < 2: T.tube([(.215, 1.040, .395), (.262, 1.036, .385), (.340, 1.024, .325)], .006, 'chrome', 4); T.tube([(.185, 1.05, .385), (.215, 1.15, .375), (.250, 1.215, .355)], .006, 'chrome', 4); T.box((.205, 1.036, .375), (.024, .022, .022), 'plastic')
        c = np.array([.262, 1.245, .345]); a = np.linspace(0, 2 * math.pi, [15, 9, 6][q]); G = lambda r, z: [[c[0] + .058 * r * math.cos(t), c[1] + .040 * r * math.sin(t), c[2] + z] for t in a]; T.grid(np.transpose([G(.05, .024), G(.7, .020), G(1, .0)], (1, 0, 2)), 'paint', (0, 0, 1)); T.grid(np.transpose([G(.0, -.004), G(.88, -.004)], (1, 0, 2)), 'chrome', (0, 0, -1)); T.grid(np.transpose([G(.86, -.003), G(1, .0)], (1, 0, 2)), 'plastic', (0, 0, -1))
        H.tube([(.155, .775, -.60), (.150, .795, -.80), (.125, .800, -.99), (.0, .800, -1.005)], .0095, 'chrome', n)
        if q < 2: H.tube([(.075, .800, -.70), (.075, .800, -1.0)], .008, 'chrome', 5); H.tube([(.13, R, zr), (.10, R, zr)], .03, 'dark', n); H.box((.10, R + .01, zr + .10), (.018, .026, .16), 'dark', .8)
        if q == 0: coil(F, (.135, .33, zr + .02), (.125, .56, zr + .10), .024, .006, 6, 'red'); F.tube([(.135, .30, zr + .015), (.125, .60, zr + .115)], .011, 'chrome', 6); H.tube([(.0, .345, -.01), (.10, .345, -.01)], .008, 'chrome', 5); F.tube([(.10, .27, -.02), (.16, .14, .10)], .008, 'chrome', 5); H.box((.0, .60, -.955), (.085, .105, .006), 'plastic', .9)
        else: H.box((.0, .60, -.955), (.085, .105, .006), 'plastic', .9)
        H.box((.02, .52, -.30), (.09, .16, .16), 'under', .4)
    def extras(s):
        bx = part(lambda x, y, z: rmin(rbox3(x, y - 1.012, z + .770, .205, .195, .205, .032), rbox3(x, y - 1.150, z + .770, .214, .045, .214, .030), .008), (0, .79, -1.0), (.23, 1.22, -.54), .010, lambda x, y, z: [('gloss', np.abs(y - 1.098) - .006), ('paint2', np.maximum(np.abs(y - .87) - .014, z - .0)), ('plastic', y - .845), ('paint', 0 * x - 1)], (320, 90, 30), half=True, err=.015, nw=.3); D = Acc(); D.grid([[(.2085, .905, -.925), (.2085, .905, -.615)], [(.2085, 1.055, -.925), (.2085, 1.055, -.615)]], 'decal', (1, 0, 0)); d = D.out(); return dict(box=bx, decal=[d, d, d])
    def facts(s): return dict(kit=[], plates=[None, [.560, -.966, 0, -1, .66]], lampF=[[0, 1.0, .53]], lampR=[[0, .70, -.97]], roof=None, seat=[0, .90, -.24], exhaust=[[-.167, .39, -.95]], rake=s.rake)

class shtorm(Solo):
    """«Шторм»: спортбайк — острый нос с двумя прорезями фар, бак, задранный хвост, литая рама."""
    rake = .40
    def bodies(s):
        zf, zr, R = s.zf, s.zr, s.R
        PN = loop([(.955, .745, .03), (.90, .690, .04), (.70, .640, .06), (.60, .655, .05), (.30, .70, .05), (.24, .80, .05), (.33, .905, .05), (.52, .955, .06), (.72, .915, .08), (.90, .815, .06)], .04); wn = C((.2, .20), (.35, .215), (.5, .212), (.68, .165), (.82, .105), (.97, .035)); nose = lambda x, y, z: rmax(sh(PN, z, y, x), np.abs(x) - wn(z) - .02 * bell(y - .80, .10), .035)
        PS = loop([(.62, .72, .04), (.56, .60, .06), (.44, .46, .05), (.40, .25, .06), (.26, .165, .05), (-.16, .165, .05), (-.36, .235, .03), (-.14, .33, .05), (.02, .355, .05), (.10, .50, .06), (.22, .60, .05), (.30, .72, .05)], .04); wsd = lambda y, z: .150 + .055 * step(.18, .62, y) + .012 * np.sin(z * 9 + y * 6); side = lambda x, y, z: rmaxs(.010, sh(PS, z, y, x), np.abs(np.abs(x) - wsd(y, z)) - .013); belly = lambda x, y, z: rmax(sh(loop([(.36, .24), (.25, .160), (-.16, .160), (-.34, .235), (-.16, .27), (.25, .27)], .04), z, y, x), np.abs(x) - .150, .03)
        PT = loop([(.36, .84), (.345, .925), (.20, 1.030, .08), (.02, 1.040, .08), (-.13, .955, .08), (-.225, .815, .05), (-.16, .735), (.26, .735)], .05); wt = C((-.26, .075), (-.12, .125), (.05, .178), (.22, .178), (.38, .12)); tank = lambda x, y, z: rmax(sh(PT, z, y, x), np.abs(x) - wt(z) + .30 * np.maximum(y - .90, 0) ** 1.4 + .16 * step(.86, .73, y) * step(.10, -.16, z) * .4, .045)
        PE = loop([(-.13, .795), (-.19, .845, .04), (-.38, .835, .08), (-.46, .865, .03), (-.50, .925, .02), (-.74, .945, .03), (-.76, .90), (-.40, .775)], .02); we = C((-.8, .07), (-.55, .115), (-.35, .145), (-.12, .085)); seat = lambda x, y, z: rmax(sh(PE, z, y, x), np.abs(x) - we(z), .022)
        PA = loop([(-.30, .745), (-.38, .825), (-.50, .900), (-.78, .955), (-1.0, .985, .015), (-1.02, .960, .012), (-.88, .885), (-.55, .765), (-.40, .710)], .025); wa = C((-1.04, .030), (-.9, .062), (-.7, .100), (-.5, .135), (-.3, .120)); tail = lambda x, y, z: rmax(sh(PA, z, y, x), np.abs(x) - wa(z) - .8 * (y - .88) * (y < .88) * .3, .020)
        scr = C((.40, 1.120), (.46, 1.118), (.56, 1.070), (.66, .985), (.76, .885)); glass = lambda x, y, z: rmaxs(.004, np.abs((y - scr(z) + 3.2 * x * x) * .72) - .0035, np.abs(x) - .150 + .20 * np.maximum(.46 - z, 0), .405 - z, z - .745)
        frame = lambda x, y, z: rmin(rmin(rmaxs(.014, np.abs(np.abs(x) - .112 - .05 * step(.42, .10, z) + .03 * step(-.05, -.24, z)) - .017, sh(loop([(.45, .92), (.42, .80), (.06, .62), (-.10, .40), (-.24, .36), (-.25, .56), (-.12, .72), (.10, .80), (.36, .93)], .03), z, y, x)), cap(np.abs(x), y, z, (.0, .885, .435), (.10, .87, .40), .045), .03), 9 + 0 * x, .01)
        arm = lambda x, y, z: rmaxs(.012, np.abs(np.abs(x) - .112) - .016, sh(loop([(-.16, .43), (-.20, .37), (-.46, .30), (-.76, .275), (-.78, .335), (-.60, .37), (-.42, .455), (-.24, .475)], .025), z, y, x)); eng = lambda x, y, z: rmin(rmin(rbox3(x, y - .36, z - .02, .125, .115, .21, .04), rbox3(x, y - .52 - .3 * (z - .16), z - .16, .115, .15, .085, .03), .03), ell(np.abs(x), y, z, (.125, .36, -.06), (.035, .085, .085), 2.4), .015)
        fg = lambda x, y, z: rmaxs(.005, np.abs(np.hypot(y - R, z - zf) - R - .024 + 3.2 * x * x) - .006, np.abs(x) - .088 + .05 * np.maximum(z - zf, 0), R + .12 - y - .15 * np.maximum(z - zf, 0) - .55 * np.maximum(zf - z, 0)); hg = lambda x, y, z: rmaxs(.004, np.abs(np.hypot(y - R, z - zr) - R - .026 + 2.4 * x * x) - .005, np.abs(x) - .10, R + .13 - y, z - zr - .27)
        eye = poly([(.045, .770), (.125, .795), (.205, .855), (.190, .872), (.110, .828), (.040, .800)], .008); u = lambda x, z: x + .55 * np.maximum(.93 - z, 0) * .12; stripe = lambda y, z: np.abs(y - .50 - .62 * (z - .30)) - .030; one = lambda x: 0 * x - 1
        gn = lambda x, y: rmaxs(.01, x - .055, np.abs(y - .725) - .022)
        return [('half', nose, (0, .60, .18), (.27, 1.0, 1.0), .0072, lambda x, y, z: [('head', np.maximum(eye(u(x, z), y), .60 - z)), ('gloss', np.maximum(eye(u(x, z), y) - .010, .60 - z)), ('grille', np.maximum(gn(x, y), .8 - z)), ('plastic', rmaxs(.01, .895 - y, .150 - wn(z) + x * 0 + (x - .13), z - .55)), ('paint2', np.maximum(x - .020, .80 - y)), ('paint', one(x))], (1000, 330, 90)),
            ('half', side, (.08, .13, -.40), (.26, .76, .66), .0072, lambda x, y, z: [('plastic', x - wsd(y, z) + .004), ('grille', np.maximum(poly([(.40, .50), (.24, .40), (.10, .39), (.22, .50), (.34, .58)], .015)(z, y), .10 - x)), ('paint2', np.maximum(stripe(y, z), y - .47)), ('gloss', y - .215), ('paint', one(x))], (900, 280, 80)),
            ('half', belly, (0, .13, -.38), (.18, .30, .40), .010, lambda x, y, z: [('gloss', one(x))], (160, 60, 20)),
            ('half', tank, (0, .70, -.26), (.22, 1.08, .40), .0082, lambda x, y, z: [('chrome', np.maximum(np.hypot(x, z - .12) - .034, 1.0 - y)), ('gloss', np.maximum(np.hypot(x, z - .12) - .046, 1.0 - y)), ('rubber', rmaxs(.01, z + .03 + .5 * (y - .90), y - .93, .05 - x)), ('paint', one(x))], (620, 200, 60)),
            ('half', seat, (0, .75, -.80), (.17, .97, -.08), .0080, lambda x, y, z: [('inside', one(x))], (340, 110, 34)),
            ('half', tail, (0, .69, -1.06), (.18, 1.0, -.26), .0072, lambda x, y, z: [('tail', np.maximum(z + .985 + .5 * x, .925 - y)), ('plastic', y - .800 + .16 * (z + .40)), ('paint2', np.abs(y - .865 + .16 * (z + .62)) - .008), ('paint', one(x))], (520, 170, 50)),
            ('half', glass, (0, .80, .38), (.18, 1.14, .78), .0052, lambda x, y, z: [('gloss', np.maximum(.725 - z, 0 * x - 1)[...] if False else .722 - z), ('glass', one(x))], (300, 100, 40)),
            ('half', frame, (0, .33, -.28), (.20, .96, .50), .0080, lambda x, y, z: [('steel', one(x))], (520, 160, 40)),
            ('half', arm, (.07, .24, -.80), (.15, .50, -.13), .0075, lambda x, y, z: [('steel', one(x))], (280, 90, 30)),
            ('half', eng, (0, .22, -.24), (.18, .72, .28), .010, lambda x, y, z: [('gold', np.maximum(np.hypot(y - .36, z + .06) - .058, .130 - x)), ('metal', np.minimum(np.maximum(np.abs((y * 26) % 1 - .5) - .22, .44 - y) / 26, y * 0 + 9)), ('dark', one(x))], (520, 150, 30)),
            ('turn', fg, (0, .28, zf - .36), (.12, .68, zf + .36), .0060, lambda x, y, z: [('plastic', np.hypot(y - R, z - zf) - R - .024 + 3.2 * x * x), ('paint', one(x))], (360, 110, 34)),
            ('half', hg, (0, .40, zr - .36), (.12, .68, zr + .30), .0062, lambda x, y, z: [('gloss', one(x))], (240, 80, 24)),
            ('full', lambda x, y, z: np.minimum(rmax(cap(x, y, z, (-.165, .400, -.42), (-.205, .560, -.84), .056) * 1. + .35 * np.maximum(np.abs(y - .48 - .38 * (-z - .63)) - .03, 0) * 0, -cap(x, y, z, (-.206, .565, -.86), (-.218, .610, -.98), .036), .006), cap(x, y, z, (-.060, .20, -.10), (-.150, .365, -.36), .024)), (-.29, .15, -.94), (-.02, .66, -.05), .0072, lambda x, y, z: [('grille', cap(x, y, z, (-.206, .565, -.80), (-.218, .610, -.98), .0385)), ('gloss', .86 * -1 + np.abs(z * 1.) if False else z + .845), ('red', np.abs(z + .47) - .008), ('steel', one(x))], (620, 190, 50))]
    def more(s, A, q):
        n = [9, 6, 3][q]; H, F, T = A['half'], A['full'], A['turn']; R, zf, zr = s.R, s.zf, s.zr; k = s.rake; fk = lambda y: zf - k * (y - R)
        T.tube([(.106, .62, fk(.62)), (.106, .955, fk(.955))], .026, 'gold', n); T.tube([(.106, R - .02, zf), (.106, .64, fk(.64))], .021, 'steel', n); T.box((.106, R + .01, zf), (.018, .045, .035), 'dark')
        for y in (.72, .905): T.box((.055, y, fk(y)), (.085, .015, .042), 'dark', .9)
        T.tube([(.106, .930, fk(.93)), (.190, .935, .44), (.305, .915, .355)], .0115, 'dark', n); T.tube([(.205, .932, .43), (.315, .913, .348)], .0185, 'rubber', n)
        if q < 2: T.tube([(.18, .945, .475), (.240, .935, .465), (.315, .915, .405)], .0055, 'chrome', 4); T.box((.0, .965, .47), (.060, .034, .010), 'gloss'); H.tube([(.19, .895, .60), (.255, .960, .585), (.300, .985, .570)], .009, 'plastic', 5)
        c = np.array([.330, 1.000, .555]); a = np.linspace(0, 2 * math.pi, [15, 9, 6][q]); G = lambda r, z: [[c[0] + .066 * r * math.cos(t), c[1] + .028 * r * math.sin(t) + .010 * r * math.cos(t), c[2] + z] for t in a]; H.grid(np.transpose([G(.05, .060), G(.6, .048), G(.92, .022), G(1, .0)], (1, 0, 2)), 'paint', (0, 0, 1)); H.grid(np.transpose([G(.0, .002), G(.90, .002)], (1, 0, 2)), 'chrome', (0, 0, -1)); H.grid(np.transpose([G(.88, .002), G(1, .0)], (1, 0, 2)), 'plastic', (0, 0, -1))
        if q == 0:
            T.box((.098, R + .115, zf + .09 * -1 - .01), (.022, .060, .030), 'caliper', turn=np.array([[1, 0, 0], [0, .92, -.39], [0, .39, .92]])); H.tube([(.13, .40, -.20), (.205, .395, -.215)], .010, 'steel', 6); H.box((.145, .43, -.21), (.006, .055, .045), 'steel'); H.tube([(.13, .56, -.40), (.195, .555, -.42)], .009, 'steel', 6); H.box((.130, .62, -.40), (.006, .075, .020), 'steel')
            F.box((.092, .398, -.40), (.006, .008, .235), 'plastic', turn=np.array([[1, 0, 0], [0, .985, -.17], [0, .17, .985]])); F.box((.092, .270, -.40), (.006, .008, .27), 'plastic', turn=np.array([[1, 0, 0], [0, .995, .10], [0, -.10, .995]])); coil(H, (.0, .43, -.24), (.0, .68, -.17), .034, .008, 5, 'yellow'); [disk(H, (.13 + .004, .365, -.06), .066, (1, 0, 0), 'dark', 18)]
            for x0 in (.035, .085): H.tube([(x0, .60, .245), (x0, .42, .325), (x0 * .9, .24, .27), (.03, .195, .10), (.03, .20, -.10)], .0165, 'copper', 6)
        if q < 2: H.box((.0, .50, .335), (.150, .125, .012), 'grille', .7)
        H.box((.012, .845, -.985), (.012, .115, .010), 'plastic', turn=np.array([[1, 0, 0], [0, .95, .31], [0, -.31, .95]])); H.box((.0, .705, -1.030), (.09, .045, .005), 'plastic')
        if q < 2: H.tube([(.02, .775, -1.01), (.10, .785, -1.015)], .006, 'plastic', 4); H.box((.115, .787, -1.017), (.022, .010, .012), 'amber'); H.box((.185, .775, .60), (.030, .010, .022), 'amber')
        H.tube([(.10, R, zr), (.135, R, zr)], .022, 'dark', n)
    def facts(s): return dict(kit=[], plates=[None, [.705, -1.037, 0, -1, .66]], lampF=[[-.12, .82, .86], [.12, .82, .86]], lampR=[[0, .955, -1.03]], roof=None, seat=[0, .955, -.32], exhaust=[[-.21, .575, -.92]], rake=s.rake)

class krab(Solo):
    """«Краб»: багги из труб — нос-лоток, крыша-щит, мотор за спинами, рычаги и пружины наружу."""
    def bodies(s):
        R, zf, zr = s.R, s.zf, s.zr; one = lambda x: 0 * x - 1; tx = s.W / 2 - s.tw / 2 - .035
        PN = loop([(1.60, .55, .04), (1.66, .64, .05), (1.52, .79, .10), (1.05, .955, .3), (.60, 1.045, .05), (.52, 1.02, .02), (.54, .46, .03), (1.25, .43, .1)], .05); wn = C((.4, .56), (.7, .50), (1.05, .385), (1.4, .325), (1.75, .27)); nose = lambda x, y, z: rmax(sh(PN, z, y, x) , np.abs(x) - wn(z) - .03 * step(.95, .6, y), .055) - .022 * bell(np.abs(x) - .17, .055) * step(.75, .86, y) * step(1.55, 1.2, z)
        PP = loop([(.60, .43, .03), (.58, .74, .10), (.25, .655, .25), (-.30, .665, .2), (-.62, .84, .12), (-.86, .90, .05), (-.90, .43, .05)], .04); wp = C((-1.0, .56), (-.6, .635), (0, .665), (.45, .64), (.7, .56)); pod = lambda x, y, z: rmaxs(.018, sh(PP, z, y, x), np.abs(np.abs(x) - wp(z) + .045 + .10 * np.maximum(.62 - y, 0) ** 1.2) - .040)
        roof = lambda x, y, z: rmaxs(.020, np.abs(y - 1.615 + .10 * x * x + .05 * (z + .1) ** 2) - .020, np.abs(x) - .53 + .05 * np.abs(z + .12), np.abs(z + .13) - .47 + .10 * x * x); lid = poly([(.30, -.12), (.30, .08), (-.30, .08), (-.30, -.12)], .03)
        ff = lambda x, y, z: rmaxs(.010, np.abs(np.hypot(y - R, z - zf) - R - .115 + .50 * (np.abs(x) - tx) ** 2) - .009, np.abs(np.abs(x) - tx) - .165 + .10 * np.maximum(zf - z, 0), R + .22 - y - .25 * np.maximum(zf - z, 0)); fr = lambda x, y, z: rmaxs(.010, np.abs(np.hypot(y - R, z - zr) - R - .105 + .50 * (np.abs(x) - tx) ** 2) - .009, np.abs(np.abs(x) - tx) - .175 + .10 * np.maximum(z - zr, 0), R + .18 - y - .20 * np.maximum(zr - z, 0))
        tub = lambda x, y, z: rmin(rbox3(x, y - .395, z - .05, .60, .030, .98, .025), rmaxs(.02, np.abs(z + .74 + .18 * (y - .5)) - .020, np.abs(x) - .56, y - .98, .37 - y), .03); eng = lambda x, y, z: rmin(rmin(rbox3(x, y - .60, z + 1.13, .20, .17, .27, .04), rbox3(np.abs(x) - .22, y - .74 + .5 * (np.abs(x) - .22), z + 1.13, .085, .060, .24, .025), .03), rmaxs(.012, np.hypot(x, z + 1.06) - .125, np.abs(y - .905) - .052), .012)
        num = lambda x, z: rmaxs(.02, np.abs(x) - .30, np.abs(z - 1.02) - .16)
        return [('half', nose, (0, .38, .44), (.64, 1.12, 1.72), .0125, lambda x, y, z: [('plastic', y - .50), ('inside', z - .555), ('grille', rmaxs(.02, x - .15, np.abs(y - .64) - .05, 1.4 - z)), ('paint2', np.maximum(np.abs(x - .115) - .030, .70 - y)), ('paint', one(x))], (1300, 430, 120)),
            ('half', pod, (.35, .38, -.96), (.72, .98, .66), .0115, lambda x, y, z: [('plastic', np.minimum(y - .475, x - wp(z) + .030)), ('paint2', np.maximum(np.abs(y - .560) - .013, np.abs(z + .10) - .60)), ('gloss', poly([(-.80, .60), (-.55, .60), (-.60, .72), (-.78, .76)], .03)(z, y)), ('paint', one(x))], (900, 280, 80)),
            ('half', roof, (0, 1.52, -.66), (.58, 1.66, .40), .0105, lambda x, y, z: [('plastic', y - 1.600 + .10 * x * x + .05 * (z + .1) ** 2), ('paint2', np.abs(x - .115) - .030), ('paint', one(x))], (520, 170, 50)),
            ('half', ff, (tx - .20, .60, zf - .56), (tx + .20, 1.0, zf + .56), .0100, lambda x, y, z: [('plastic', np.hypot(y - R, z - zf) - R - .115 + .50 * (np.abs(x) - tx) ** 2), ('paint', one(x))], (420, 130, 36)),
            ('half', fr, (tx - .20, .56, zr - .56), (tx + .20, 1.0, zr + .56), .0100, lambda x, y, z: [('plastic', np.hypot(y - R, z - zr) - R - .105 + .50 * (np.abs(x) - tx) ** 2), ('paint', one(x))], (420, 130, 36)),
            ('half', tub, (0, .33, -.98), (.64, 1.02, 1.06), .0140, lambda x, y, z: [('dark', one(x))], (320, 110, 40)),
            ('half', eng, (0, .40, -1.44), (.36, 1.0, -.82), .0120, lambda x, y, z: [('red', np.maximum(.862 - y, y - .950)), ('chrome', .84 - y), ('metal', np.maximum(.15 - x, .62 - y)), ('dark', one(x))], (560, 170, 50))]
    def more(s, A, q):
        n = [9, 6, 4][q]; H, F = A['half'], A['full']; R, zf, zr = s.R, s.zf, s.zr; tx = s.W / 2 - s.tw / 2 - .035; t = lambda P, r=.024, c='dark', k=n: H.tube(P, r, c, k)
        def bend(P, m=5):   # гнутая труба: скругляем углы
            P = np.asarray(P, float); o = [P[0]]
            for a, b, c in zip(P[:-2], P[1:-1], P[2:]): d = min(.09, .4 * np.linalg.norm(a - b), .4 * np.linalg.norm(c - b)); u, w = b + unit(a - b) * d, b + unit(c - b) * d; o += [(1 - k) ** 2 * u + 2 * k * (1 - k) * b + k * k * w for k in (np.linspace(0, 1, m) if q == 0 else (0., .5, 1.) if q == 1 else (.5,))]
            return np.array(o + [P[-1]])
        t(bend([(.52, .98, .60), (.475, 1.575, .26), (.475, 1.590, -.54), (.55, 1.0, -.80), (.42, .70, -1.46)])); t(bend([(0, 1.560, .30), (.40, 1.560, .285), (.475, 1.575, .26)])); t(bend([(0, 1.600, -.56), (.40, 1.600, -.555), (.475, 1.590, -.54)])); t([(.0, .99, -.80), (.55, .99, -.80)]); t(bend([(.56, .47, .60), (.52, 1.0, .59)])); t(bend([(.60, .45, .64), (.655, .43, .0), (.62, .45, -.84), (.50, .52, -1.42)]))
        t([(0, 1.02, .585), (.52, 1.005, .59)]); t(bend([(.52, .90, .60), (.645, .80, .10), (.60, .97, -.74)]), .020)
        if q < 2: t([(.02, 1.58, -.55), (.52, 1.01, -.79)], .017); t(bend([(.44, 1.52, -.58), (.34, 1.05, -1.45)]), .020); t([(0, 1.05, -1.45), (.34, 1.05, -1.45)], .020); t([(.34, 1.05, -1.45), (.42, .70, -1.46)], .020)
        t(bend([(0, .76, 1.73), (.27, .74, 1.71), (.36, .60, 1.64), (.30, .46, 1.50)]), .021, 'metal'); t(bend([(0, .50, 1.67), (.28, .50, 1.63)]), .018, 'metal'); t(bend([(0, .62, -1.70), (.38, .62, -1.68), (.42, .70, -1.46)]), .021, 'metal'); t([(0, .47, -1.62), (.36, .48, -1.58), (.50, .52, -1.42)], .018, 'metal')
        # подвеска: рычаги, пружины, полуоси
        for z0, z in ((zf - .19, zf), (zf + .19, zf), (zr - .20, zr), (zr + .20, zr)): t([(.28 if z > 0 else .34, .47, z0), (tx - .12, R - .05, z)], .017, 'steel', max(4, n - 3)); q < 2 and t([(.30 if z > 0 else .34, .66, z0 * .4 + z * .6 + (z0 - z) * .2), (tx - .13, R + .11, z)], .014, 'steel', max(4, n - 4))
        for z, x0, y0 in ((zf - .03, .40, .93), (zr + .05, .44, 1.0)):
            a, b = (x0, y0, z - .05), (tx - .17, R + .02, z)
            if q == 0: coil(H, a, b, .050, .0095, 7, 'red')
            t([a, b], .040 if q else .022, 'red' if q else 'chrome', max(4, n - 2))
        t([(.0, R, zr), (tx, R, zr)], .026, 'dark', 5)
        # фары, люстра на крыше, задние огни
        for x, y, z, r in ((.40, .885, 1.33, .088), (.40, .70, 1.47, .060)): t([(x, y, z - .10), (x, y, z - .055), (x, y, z)], .0 + r, 'plastic', [16, 9, 6][q]); disk(H, (x, y, z), r * .92, (0, .05, 1), 'head', [18, 10, 6][q], .022); disk(H, (x, y, z - .10), r, (0, 0, -1), 'plastic', [16, 9, 6][q]); q < 2 and t([(x, y, z - .05), (x - .10, y - .06, z - .10)], .013, 'dark', 4)
        H.box((0, 1.672, .235), (.40, .036, .034), 'plastic'); H.box((0, 1.672, .268), (.385, .026, .006), 'head')
        if q == 0: [H.box((x, 1.672, .2755), (.0035, .027, .0025), 'plastic') for x in np.arange(.055, .39, .055)]; [H.box((x, 1.628, .235), (.012, .020, .012), 'dark') for x in (.30,)]
        disk(H, (.36, 1.050, -1.482), .048, (0, .05, -1), 'tail', [14, 9, 6][q], .014); t([(.36, 1.050, -1.44), (.36, 1.050, -1.480)], .053, 'plastic', [14, 9, 6][q]); disk(H, (.40, .885, -1.478), .034, (0, .05, -1), 'amber', [12, 8, 6][q], .010)
        # выхлоп, приборы, зеркала, запаска
        t(bend([(.20, .56, -1.30), (.22, .52, -1.46), (.20, .70, -1.60), (.17, .95, -1.66)]), .030, 'chrome', [10, 6, 4][q]); disk(H, (.17, .952, -1.661), .026, (0, 1, -.2), 'grille', 8)
        if q < 2: H.box((0, .985, .555), (.42, .060, .030), 'inside'); H.box((0, .47, -.02), (.055, .10, .52), 'dark', .7); t([(.0, .57, .10), (.0, .72, .06)], .009, 'chrome', 5); t([(.0, .72, .06), (.0, .76, .05)], .022, 'plastic', 7); H.box((.0, .62, -1.712), (.27, .062, .006), 'plastic')
        c = np.array([.60, 1.17, .50]); a = np.linspace(0, 2 * math.pi, [15, 9, 6][q]); G = lambda r, z: [[c[0] + .085 * r * math.cos(u), c[1] + .055 * r * math.sin(u), c[2] + z] for u in a]; H.grid(np.transpose([G(.05, .045), G(.7, .036), G(1, .0)], (1, 0, 2)), 'plastic', (0, 0, 1)); H.grid(np.transpose([G(.0, -.002), G(.90, -.002)], (1, 0, 2)), 'chrome', (0, 0, -1)); H.grid(np.transpose([G(.88, -.002), G(1, .0)], (1, 0, 2)), 'plastic', (0, 0, -1)); q < 2 and t([(.505, 1.10, .53), (.56, 1.15, .52)], .009, 'dark', 4)
        w = np.linspace(0, 2 * math.pi, [29, 15, 9][q]); ca, sa = math.cos(.30), math.sin(.30); ce = np.array([0, 1.165, -1.13]); prof = [(.20, .075), (.225, .100), (.30, .108), (.345, .085), (.355, .0), (.345, -.085), (.30, -.108), (.225, -.100), (.20, -.075)] if q < 2 else [(.20, .09), (.35, .08), (.35, -.08), (.20, -.09)]
        def wheel_(P_, lab, hint): F.grid([[ce + np.array([r * math.cos(u), h * ca + r * math.sin(u) * sa, r * math.sin(u) * ca - h * sa]) for r, h in P_] for u in w], lab, hint)
        ax = np.array([0, ca, -sa]); wheel_(prof, 'rubber', lambda g: (g - ce) - ((g - ce) @ ax)[..., None] * ax * .4); wheel_([(.0, .03), (.06, .03), (.075, .005), (.13, -.01), (.19, .05), (.21, .078)], 'steel', ax)
    def facts(s): return dict(kit=[('bucket', .285, .60, -.22, 1, 1, 1, 0, 1), ('steer', .285, .97, .27, 1, 1, 1, -.1, 0)], plates=[None, [.62, -1.722, 0, -1]], lampF=[[-.40, .885, 1.36], [.40, .885, 1.36]], lampR=[[-.36, 1.05, -1.5], [.36, 1.05, -1.5]], roof=[0, 1.64, -.3], floor=.43, seat=[.285, .60, -.22], exhaust=[[-.17, .95, -1.68], [.17, .95, -1.68]])
