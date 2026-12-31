"""Планы трёх мест для ночных визитов: дача, магазин, коттедж. Стены, окна, расстановка, места для добычи, маршруты."""
import math
import numpy as np
from furniture import *
from shape import FLAME, Kit, LAMP, M, ON, SCREEN

CUT, LOW = 1.12, .3   # срез внутренних стен и ближних наружных
MOON = np.array([-.60, .56, -.57]); MOON = MOON / np.linalg.norm(MOON)
CAP = M('#2a3a46', gloss=.05)


class House(Kit):
    """Дом в разрезе: дальние стены целые, ближние срезаны, чтобы было видно всё внутри. Свет считается для целого дома с потолком."""
    def __init__(self, W, D, H=2.7, seed=1, ext=None, base='#e8e3d8'): super().__init__(seed); self.W, self.D, self.H, self.rooms, self.slots, self.nodes, self.lights, self.wins, self.creaks, self.walls, self.ext, self.base, self.beams, self.cams = W, D, H, [], {}, {}, [], [], [], [], ext or M('#7a8a80', 'planks', .1), base, [], []
    def slot(self, id_, x, y, z, yaw=0.): p = self.pt(x, y, z); self.slots.setdefault(id_, []).append([*p, self.yaw() + yaw])
    def node(self, n, x, y, z, yaw=0.): self.nodes[n] = [*self.pt(x, y, z), self.yaw() + yaw]
    def path(self, n, pts): self.nodes[n] = [[*p] for p in pts]
    def light(self, state, x, y, z, power, c='#ffe2b8', r=.12, kind='POINT', size=(1, .2), look=(0, -1, 0)):
        """Источник для расчёта света. state: moon, small (ночники, угли, неон), lamp (люстры)."""
        self.lights.append(dict(state=state, p=self.pt(x, y, z), power=power, c=M(c).c, r=r, kind=kind, size=size, look=tuple(self.st[-1][:3, :3] @ np.array(look, float))))
    def room(self, name, x0, z0, x1, z1, floor, wall, skirt=None):
        self.rooms.append((name, x0, z0, x1, z1, M(wall), M(skirt or self.base, gloss=.35))); w, d = x1 - x0, z1 - z0; n = lambda v: max(1, round(v / 1.5)); self.quad((x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0), floor, None, 1.25, (0, 1, 0), n(w), n(d))
        with self.mode(show=False): self.quad((x0, self.H, z1), (x1, self.H, z1), (x1, self.H, z0), (x0, self.H, z0), '#efece4', None, .3, (0, -1, 0))
    def side(self, x, z):
        for n, x0, z0, x1, z1, w, s in self.rooms:
            if x0 < x < x1 and z0 < z < z1: return w, s
        return None
    def wall(self, x0, z0, x1, z1, kind='in', holes=(), t=None):
        """Стена вдоль оси. holes — проёмы (от, до, низ, верх, вид): door, win, pane. kind: far — дальняя наружная, near — ближняя, in — внутренняя."""
        t = t or (.12 if kind == 'in' else .22); L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L; nx, nz = -uz, ux; H = self.H; top = {'in': CUT, 'near': LOW, 'far': H}[kind]; at = lambda a, y, s: (x0 + ux * a + nx * s * t / 2, y, z0 + uz * a + nz * s * t / 2)
        holes = sorted(holes); parts = []; a = 0.
        for h in holes: parts += [(a, h[0], 0., H)] + ([(h[0], h[1], 0., h[2])] if h[2] > .02 else []) + ([(h[0], h[1], h[3], H)] if h[3] < H - .02 else []); a = h[1]
        parts.append((a, L, 0., H))
        for a, b, y0, y1 in parts:
            if b - a < .01: continue
            if y0 == 0: mx, mz = x0 + ux * (a + b) / 2, z0 + uz * (a + b) / 2; hh = y1 if y1 < H else 2.7; self.solids.append([mx, mz, (b - a) / 2, t / 2, math.atan2(-uz, ux), hh, 0]); self.walls.append([x0 + ux * a, z0 + uz * a, x0 + ux * b, z0 + uz * b])
            for s in (-1, 1):
                q = self.side(x0 + ux * (a + b) / 2 + nx * s * (t / 2 + .05), z0 + uz * (a + b) / 2 + nz * s * (t / 2 + .05)); mat, sk = q or (self.ext, None); n = (nx * s, 0, nz * s); k = max(1, round((b - a) / 1.6))
                for lo, hi, show in ((y0, min(y1, top), True), (max(y0, top), y1, False)):
                    if hi - lo < .01: continue
                    with self.mode(show=show):
                        p = [at(a, lo, s), at(b, lo, s), at(b, hi, s), at(a, hi, s)]
                        if abs(nx) > .5: self.quad(*p, mat, None, .9 if q else .6, n, k, 1)
                        else: self.quad(*p, mat, None, .9 if q else .6, n, k, 1)
                if q and y0 == 0 and y1 > .3: c = at((a + b) / 2, 0, s); self.box(c[0] + nx * s * .008, 0, c[2] + nz * s * .008, (b - a) if ux else .018, .09, .018 if ux else (b - a), sk, .004, dens=.5)
            if y0 < top:
                cy = min(y1, top); f = y1 > top or cy == H   # срез или верх подоконника
                with self.mode(flat=f): self.quad(at(a, cy, 1), at(b, cy, 1), at(b, cy, -1), at(a, cy, -1), CAP if f else self.base, None, .6, (0, 1, 0))
            if y1 < H and y0 == 0: continue
        for h in holes:   # откосы
            for e, s in ((h[0], 1), (h[1], -1)):
                y1 = min(h[3], top)
                if y1 - h[2] > .02: self.quad(at(e, h[2], 1), at(e, h[2], -1), at(e, y1, -1), at(e, y1, 1), self.base, None, .6, (ux * s, 0, uz * s))
                with self.mode(show=False):
                    if h[3] > top: self.quad(at(e, max(h[2], top), 1), at(e, max(h[2], top), -1), at(e, h[3], -1), at(e, h[3], 1), self.base, None, .5, (ux * s, 0, uz * s))
            with self.mode(show=kind == 'far'): self.quad(at(h[0], h[3], 1), at(h[1], h[3], 1), at(h[1], h[3], -1), at(h[0], h[3], -1), self.base, None, .4, (0, -1, 0))
            w = h[1] - h[0]; m = (h[0] + h[1]) / 2; X, Z = x0 + ux * m, z0 + uz * m
            # лицом внутрь: сторона, где есть комната
            s = 1 if self.side(X + nx * .4, Z + nz * .4) else -1; yaw = math.atan2(nx * s, nz * s)
            with self.at(X, 0, Z, yaw):
                kd = h[4] if len(h) > 4 else 'win'
                if kd == 'door':
                    y1 = min(h[3], top)
                    for q in (-1, 1): self.box(q * (w / 2 - .02), 0, 0, .05, y1, t + .05, self.base, .008, dens=.6)
                    if top >= h[3]: self.box(0, h[3] - .02, 0, w + .1, .07, t + .05, self.base, .008, dens=.6)
                    self.quad((-w / 2, .004, t / 2), (w / 2, .004, t / 2), (w / 2, .004, -t / 2), (-w / 2, .004, -t / 2), DARK, None, .8, (0, 1, 0))
                elif top == H or h[3] <= top: self.window(w, h[2], h[3], t, kd)
                if kd != 'door':
                    fwd = (nx * s, nz * s); self.light('moon', 0, (h[2] + h[3]) / 2, -t / 2 - .06, w * (h[3] - h[2]) * (6.5 if kind == 'far' else 3.), '#dbe8ff', kind='AREA', size=(w, h[3] - h[2]), look=(0, -.12, 1))
                    if kind == 'far' and MOON[0] * -fwd[0] + MOON[2] * -fwd[1] > .1: self.wins.append([[*self.pt(-w / 2, h[2], 0)], [*self.pt(w / 2, h[2], 0)], [*self.pt(w / 2, h[3], 0)], [*self.pt(-w / 2, h[3], 0)]])
    def window(self, w, y0, y1, t, kd='win'):
        f = M(self.base, gloss=.4); b = .055; h = y1 - y0
        for s in (-1, 1): self.box(s * (w / 2 - b / 2), y0, 0, b, h, .07, f, .008, dens=.6)
        self.box(0, y0, 0, w, b, .07, f, .008, dens=.6); self.box(0, y1 - b, 0, w, b, .07, f, .008, dens=.6)
        if kd == 'win': n = max(1, round(w / .7) - 1); [self.box(-w / 2 + w * (i + 1) / (n + 1), y0, 0, .045, h, .055, f, .006, dens=.5) for i in range(n)]; self.box(0, y0 + h * .68, 0, w, .04, .055, f, .006, dens=.5); self.box(0, y0 - .035, t / 2 + .06, w + .16, .035, .2, f, .01, dens=.8)
        else: n = max(0, round(w / 1.3) - 1); [self.box(-w / 2 + w * (i + 1) / (n + 1), y0, 0, .04, h, .05, f, .006, dens=.5) for i in range(n)]
    def door_leaf(self, w=.92, h=2.05, m=DARK, a=1.35, cut=None):
        """Входная дверь, приоткрытая внутрь; петля у нуля."""
        c = cut or h
        with self.at(0, 0, 0, a): self.box(w / 2, .01, 0, w, c, .05, m, .008); [self.box(w / 2 + s * w * .22, .16, .03, w * .34, c - .3, .012, m, .005, dens=.6) for s in (-1, 1)]; self.ball(w - .07, min(1., c - .1), .06, .028, BRASS, 8, 6, dens=.3)
    def neon(self, pts, c, r=.012, e=3.4, power=0.): 
        with self.mode(ghost=True): self.tube(pts, r, M(c, emit=e), 6, .1)
        if power: q = np.asarray(pts).mean(0); self.light('small', q[0], q[1], q[2] + .12, power, c, .25)


def lamp3(h, x, z, m='#e2693c', y=1.8, p=55, r=.22): pendant(h, x, z, y, r, m, CUT + 1.2 if h.H < 2 else h.H); h.light('lamp', x, y - .04, z, p, '#ffdcaa', .1)


def dacha():
    """Дача 10,4 × 8,4: кухня с печью, гостиная, спальня хозяина, прихожая, кабинет."""
    h = House(10.4, 8.4, seed=3, ext=M('#5f7f86', 'planks', .12)); boards = M('#b98350', 'boards', .3); paper, blue, sage, cream = M('#e6d3a6', 'damask', .06), M('#5f8494', 'damask', .06), M('#8fa884', 'damask', .06), M('#ece2cc', 'plain', .06)
    h.room('kitchen', -5.2, -4.2, .9, -.6, M('#c9b89a', 'tiles', .5, span=1.9), cream); h.room('living', -5.2, -.6, .9, 4.2, boards, paper); h.room('bed', .9, -4.2, 5.2, -.2, boards, blue); h.room('hall', .9, -.2, 2.9, 4.2, M('#8f6a48', 'boards', .3), sage); h.room('study', 2.9, -.2, 5.2, 4.2, boards, M('#6f4b3a', 'planks', .15))
    h.wall(-5.2, -4.2, .9, -4.2, 'far', [(1.7, 3.1, 1.12, 2.15, 'win')]); h.wall(.9, -4.2, 5.2, -4.2, 'far', [(.35, 1.55, .9, 2.15, 'win')])
    h.wall(-5.2, -4.2, -5.2, -.6, 'far', [(1.15, 2.55, .85, 2.15, 'win')]); h.wall(-5.2, -.6, -5.2, 4.2, 'far', [(3.0, 4.4, .85, 2.15, 'win')])
    h.wall(-5.2, 4.2, .9, 4.2, 'near', [(1.2, 2.6, .85, 2.15, 'win')]); h.wall(.9, 4.2, 2.9, 4.2, 'near', [(.5, 1.5, 0, 2.1, 'door')]); h.wall(2.9, 4.2, 5.2, 4.2, 'near'); h.wall(5.2, -4.2, 5.2, -.2, 'near', [(1.4, 2.6, .85, 2.15, 'win')]); h.wall(5.2, -.2, 5.2, 4.2, 'near', [(1.5, 2.9, .85, 2.15, 'win')])
    h.wall(.9, -4.2, .9, -.2, 'in'); h.wall(.9, -.2, .9, 4.2, 'in', [(1.2, 2.3, 0, 2.1, 'door')]); h.wall(.9, -.2, 2.9, -.2, 'in', [(.55, 1.45, 0, 2.05, 'door')]); h.wall(2.9, -.2, 5.2, -.2, 'in'); h.wall(2.9, -.2, 2.9, 4.2, 'in', [(1.9, 2.8, 0, 2.05, 'door')])
    # кухня
    with h.at(-2.6, 0, -4.09): kitchen(h, 3., '#5f9488', M('#cdb48c', 'wood', .4), sink=.95, hob=2.1, upper=False); h.slot('coffee', 1.12, .9, .3); h.slot('silver', -1.1, .9, .3); bowl(h, .42, .9, .3)
    for i, (x, w) in enumerate(((-4.42, .62), (-1.42, .5))):   # открытые полки с посудой по бокам окна
        with h.at(x + .3 * (i == 0) - .02, 1.5, -4.09): [h.box(0, y, .12, w, .028, .24, WOOD, .006) for y in (0, .36)]; [h.lathe(-w * .3 + j * .13, y + .028, .12, [(.03, 0), (.05, .05), (.052, .09)], M(c, gloss=.6), 10, .4) for y in (0, .36) for j, c in enumerate(('#e8e3d8', '#4f8fa8', '#d8a24a', '#e8e3d8')[:int(w / .14)])]
    with h.at(-4.86, 0, -3.5, PI / 2): fridge(h, '#c8503f')
    with h.at(-.12, 0, -4.09): stove(h, 1.5, 1.0); h.light('small', .02, .62, 1.25, 26, '#ff7a30', .16); h.node('fire', .02, .6, 1.02)
    with h.at(.52, 0, -2.75, -PI / 2): firewood(h, .62, 4)
    table(h_at(h, -2.55, -1.95), 1.35, .85, .75, PALE, ('#e8dcc6', 'azulejo')); h.st.pop(); samovar(h, -2.75, .755, -2.05); [mug(h, x, .755, z, c) for x, z, c in ((-2.2, -1.75, '#c8563a'), (-2.95, -1.7, '#4f8fa8'), (-2.35, -2.2, '#e8e3d8'))]; h.lathe(-2.3, .755, -1.95, [(.05, 0), (.1, .02), (.11, .025)], M('#e8e3d8', gloss=.5), 12, .4); [h.ball(-2.3 + math.sin(a) * .045, .79, -1.95 + math.cos(a) * .045, .026, M('#c98a44'), 8, 5, sy=.7, dens=.2) for a in np.arange(5) * 1.26]
    for x, z, a in ((-3.0, -2.62, 0), (-2.1, -2.62, 0), (-2.98, -1.2, PI), (-2.05, -1.22, PI - .5)):
        with h.at(x, 0, z, a): chair(h, WOOD, '#c9583a')
    lamp3(h, -2.55, -1.95, '#c8563a', 1.75, 60, .26)
    # гостиная
    rug(h, -2.3, 2.45, 3.1, 2.1); 
    with h.at(-2.35, 0, .28): sofa(h, 2.3, '#c98f2f', plaid='#8a3b30')
    with h.at(-.35, 0, 3.35, -PI / 2 - .55): armchair(h, '#3f6f62'); h.node('cat', .0, .47, .42, .5)
    with h.at(-2.3, 0, 2.0): coffee_table(h, 1.15, .62, .42, WOOD); h.slot('tablet', -.02, .42, .3, .3)
    with h.at(-5.09, 0, .95, PI / 2): tv_stand(h, 1.75); h.slot('tv', 0, .46, .2); h.slot('console', -.66, .46, .22); h.slot('speaker', .74, .46, .2)
    with h.at(-5.09, 0, -.12, PI / 2): shelf(h, .72, 1.95, 5, .3)
    with h.at(-5.09, 1.52, .95, PI / 2): h.slot('painting', 0, 0, .0)
    with h.at(-4.55, 0, 3.6): h.cyl(0, 0, 0, .16, .02, BLACK, n=12); h.cyl(0, .02, 0, .02, .6, BLACK, n=6); h.cyl(0, .62, 0, .28, .03, WOOD, n=18, bev=.008); h.solid(0, 0, .5, .5, .64); h.slot('vase', 0, .65, 0)
    with h.at(.45, 0, .18): plant(h, 1.5, '#b7603c', 0, .19)
    with h.at(-4.65, 0, 2.35): plant(h, .8, '#e8e3d8', 2, .13)
    with h.at(.42, 0, 1.0, -.7): h.slot('guitar', 0, 0, 0)
    with h.at(-5.09, 0, 3.1, PI / 2): curtains(h, 1.4, .25, 2.25, M('#b8562f', 'fabric', .05))
    with h.at(-5.09, 0, -2.35, PI / 2): curtains(h, 1.4, .8, 2.25, M('#e8dcc6', 'fabric', .05), .7)
    with h.at(-.6, 0, .35): floor_lamp(h, 1.55); h.light('lamp', 0, 1.5, 0, 34, '#ffdcaa', .12)
    lamp3(h, -2.3, 2.3, '#3f7f86', 1.95, 40, .24)
    # спальня
    with h.at(3.78, 0, -4.09): p = bed(h, 1.65, 2.05, WOOD, side=-1); h.node('bed', -.38, .575, .33); h.node('bedside', -1.25, 0, 1.45, -PI / 2)
    h.quad((2.75, 1.12, -4.075), (4.8, 1.12, -4.075), (4.8, 2.42, -4.075), (2.75, 2.42, -4.075), M('#ffffff', 'rug', .02), True, 1., (0, 0, 1), 3, 2)
    with h.at(2.62, 0, -4.09): nightstand(h); table_lamp(h, -.05, .5, .2, '#c86a4a'); h.light('small', -.05, .82, .24, 7.5, '#ffb765', .09); h.box(.13, .5, .28, .11, .02, .16, M('#2f4d6b'), .004, yaw=.3, dens=.4)
    with h.at(4.92, 0, -4.09): nightstand(h, w=.42); mug(h, 0, .5, .2, '#4f8fa8')
    with h.at(1.68, 0, -4.09): dresser(h, 1.15, .8, .45, WOOD, 3, 2, False); h.slot('camera', -.3, .815, .24, .4); decor(h, .32, .815, .2, .22, 0); decor(h, .12, .815, .16, .16, 2)
    with h.at(1.85, 0, -4.09): curtains(h, 1.2, .95, 2.25, M('#d9cfc0', 'fabric', .05), .72)
    rug(h, 3.6, -1.35, 2.2, 1.1, M('#7f9fb0', 'carpet', .02)); shoes(h, 2.55, -2.2, .2, '#8a5a7a', '#5b3f52')
    with h.at(4.95, 0, -.75, -PI / 2 - .6): plant(h, 1.1, '#3f6f7a', 1, .16)
    with h.at(1.0, 0, -1.35, PI / 2): h.box(0, 0, .24, .95, .4, .45, M('#6b4226', 'wicker', .1), .03); h.box(0, .4, .24, .97, .05, .47, M('#7a4d2c', 'wicker', .1), .015); h.solid(0, .24, .95, .46, .45); h.pillow(.1, .45, .24, .5, .13, .36, M('#d9a24a', 'fabric', .05), k=7)
    lamp3(h, 3.2, -1.7, '#e8dcc6', 1.95, 46, .25)
    # прихожая
    rug(h, 1.9, 3.35, 1.0, .65, M('#7a6a4a', 'carpet', .02), 0, False); coat_stand(h, 1.28, 3.0); 
    with h.at(.96, 0, 3.75, PI / 2): shoe_shelf(h, .7)
    with h.at(.96, 0, .5, PI / 2): console_table(h, .95); h.slot('clock', .0, .8, .17); h.lathe(.33, .8, .17, [(.05, 0), (.09, .03), (.095, .035)], BRASS, 12, .4); keys(h, .33, .83, .17)
    with h.at(2.68, 0, 3.6): umbrella(h)
    lamp3(h, 1.9, 1.9, '#d8a24a', 1.95, 34, .2)
    # кабинет
    with h.at(4.05, 0, -.13): desk(h, 1.45, .68); h.slot('laptop', .1, .75, .36); globe(h, .55, .75, .22)
    with h.at(4.0, 0, .98, PI + .35): office_chair(h, '#7a3b2a')
    with h.at(2.96, 0, .72, PI / 2): shelf(h, 1.35, 1.1, 3, .3); h.slot('camera', 0, 1.115, .15, .2); decor(h, -.42, 1.115, .15, .2, 1); lava(h, .44, 1.115, .15)
    with h.at(5.08, 0, 2.4, -PI / 2): shelf(h, 1.5, .8, 2, .3); cactus(h, -.4, .81, .15); decor(h, .35, .81, .15, .24, 0); decor(h, .1, .81, .15, .14, 4)
    rug_round(h, 4.0, 2.1, .85, M('#c8a05a', 'wicker', .03)); carton(h, 4.75, 3.75, .42, .3, .36, .2); carton(h, 4.7, 3.72, .34, .24, .3, -.15, .3, '#a87c4a'); carton(h, 4.28, 3.85, .3, .26, .28, -.3)
    with h.at(3.3, 0, 3.7): telescope(h)
    lamp3(h, 4.0, 2.2, '#5f7f5a', 1.95, 34, .2)
    # скрипучие половицы
    for x, z, w, d, m in ((-1.1, 1.7, 1.3, .2, '#94683c'), (-3.3, 3.55, 1.3, .2, '#94683c'), (1.9, .75, 1.1, .2, '#6f5236'), (2.4, -1.75, 1.2, .2, '#94683c'), (-.9, -1.15, .5, .5, '#a8987c'), (4.0, 3.1, 1.2, .2, '#94683c')): h.box(x, .004, z, w, .012, d, M(m, 'boards' if w > d * 2 else 'tiles', .3), .003, rz=.006, only='tfr'); h.creaks.append([x, z, w / 2 + .05, d / 2 + .06])
    # крыльцо и сад
    lawn(h, '#5a7a44', 5.6)
    with h.at(1.9, 0, 4.31): porch(h, 1.9); h.node('door', 0, 0, -.75, PI); h.node('exit', 0, 0, .35)
    path_stones(h, [(1.9, 5.75), (2.0, 6.6), (2.35, 7.4), (2.9, 8.2), (3.5, 9.0)]); h.light('small', 1.05, 1.9, 4.75, 7, '#ffc070', .08); lantern(h, 1.05, 1.75, 4.42)
    for x, z, s in ((-3.6, 4.95, .55), (-2.3, 5.05, .45), (-.6, 4.95, .6), (3.6, 4.95, .5), (4.7, 4.9, .62), (6.0, 3.0, .6), (5.95, 1.2, .45), (6.0, -1.0, .55), (6.05, -2.9, .5)): bush(h, x, z, s)
    fence(h, [(-7.6, 8.1), (1.6, 8.3)]); fence(h, [(4.4, 8.4), (8.6, 8.4)]); fence(h, [(8.6, 8.4), (8.7, -5.2)]); bench(h, 6.9, 5.8, -.6); h.node('street', 0, 0, 9)
    return h


def h_at(h, x, z, yaw=0., y=0.): h.at(x, y, z, yaw).__enter__(); return h


def coat_stand(k, x, z):
    k.cyl(x, 0, z, .17, .03, DARK, n=12, bev=.008); k.cyl(x, .03, z, .02, 1.7, DARK, n=8, dens=.5); k.ball(x, 1.75, z, .035, BRASS, 8, 6, dens=.3)
    for i in range(5): a = i * 1.257; k.tube([(x, 1.55, z), (x + math.sin(a) * .1, 1.56, z + math.cos(a) * .1), (x + math.sin(a) * .15, 1.65, z + math.cos(a) * .15)], .01, DARK, 5, .3)
    for a, c, L in ((.3, '#31506b', .95), (2.6, '#8a3b30', .8), (4.6, '#c9a24a', .6)):
        with k.at(x + math.sin(a) * .13, 0, z + math.cos(a) * .13, a): P = [[((u * .5) * (.22 + .15 * v ** .6), 1.58 - v * L, .02 + .1 * math.cos(u * PI / 2) * (.6 + .4 * v) + .014 * math.sin(u * 15 + a)) for u in np.linspace(-1, 1, 10)] for v in np.linspace(0, 1, 5)]; k.sheet(P, M(c, 'fabric', .05), .8, up=1, flip=False)
    k.lathe(x + .1, 1.66, z - .08, [(.15, 0), (.1, .012, 1), (.085, .015), (.08, .09), (.02, .11), (0, .11)], M('#d8c08a', 'wicker', .05), 12, .5); k.solid(x, z, .36, .36, 1.2)
def console_table(k, w=.95, m=DARK): k.box(0, .765, .17, w, .035, .34, m, .01); k.box(0, .67, .17, w - .06, .1, .3, m, .006); [knob(k, s * w * .22, .72, .33) for s in (-1, 1)]; legs(k, w - .02, .34, .67, m, .018, .04); k.solid(0, .17, w, .34, .8)
def keys(k, x, y, z): [k.tube([(x + math.cos(a) * .018 + i * .02, y + .008 + i * .003, z + math.sin(a) * .018) for a in np.linspace(0, 6.28, 8)], .003, BRASS, 4, .1) for i in range(2)]; k.box(x + .04, y, z + .01, .06, .006, .012, BRASS, yaw=.4, dens=.1)
def umbrella(k): k.lathe(0, 0, 0, [(.1, 0), (.11, .45), (.115, .46)], M('#3f6f7a', gloss=.6), 14, .5); [k.tube([(a * .3, .1, b * .3), (a, .75, b), (a * 1.2, .82, b * 1.2), (a * 1.5, .78, b * 1.5)], .02, M(c, 'fabric', .1), 6, .3, r1=.01) for a, b, c in ((.05, .03, '#c8402e'), (-.05, .04, '#23262b'))]; k.solid(0, 0, .22, .22, .5)
def telescope(k):
    for a in (.4, 2.5, 4.6): k.rod((0, .95, 0), (math.sin(a) * .34, 0, math.cos(a) * .34), .013, DARK)
    with k.at(0, 1.02, 0, 2.4, -.5): k.tube([(0, 0, -.35), (0, 0, .2)], .038, BRASS, 10, .5); k.tube([(0, 0, .2), (0, 0, .5)], .05, M('#e8e3d8', gloss=.7), 10, .5); k.disc(0, 0, 0, .001, BRASS, 3, dens=.1)
    k.solid(0, 0, .4, .4, 1)


# ── улица ──
def lawn(h, c, R=5.5, tile='grass'):
    """Двор вокруг дома: кольцо из прямоугольников, уходит в темноту."""
    W, D = h.W / 2 + .1, h.D / 2 + .1; m = M(c, tile, .03)
    for x0, z0, x1, z1 in ((-W - R, -D - R * .7, W + R, -D), (-W - R, D, W + R, D + R), (-W - R, -D, -W, D), (W, -D, W + R, D)): h.quad((x0, -.12, z1), (x1, -.12, z1), (x1, -.12, z0), (x0, -.12, z0), m, None, .32, (0, 1, 0), max(1, round((x1 - x0) / 2.5)), max(1, round((z1 - z0) / 2.5)))
def porch(h, w, m=WOOD): h.box(0, -.12, .62, w, .1, 1.2, m, .012, dens=.9); h.box(0, -.12, 1.36, w * .8, .05, .32, m, .01, dens=.8); [h.box(s * (w / 2 - .05), -.02, 1.1, .08, .85, .08, m, .01, dens=.6) for s in (-1, 1)]; [h.box(s * (w / 2 - .05), .78, .6, .06, .05, 1.05, m, .01, dens=.6) for s in (-1, 1)]; [h.box(s * (w / 2 - .05), -.02, .2 + i * .3, .04, .8, .04, m, .006, dens=.4) for s in (-1, 1) for i in range(3)]; h.box(0, -.02, .55, .8, .02, .5, M('#6b5a44', 'carpet', .02), .006); h.pumpkin = None
def path_stones(h, pts):
    for i, (x, z) in enumerate(pts):
        for q in (-1, 1): a = i * 1.7 + q; h.lathe(x + q * .24, -.13, z + .1 * q, [(.26, 0), (.25, .035), (.22, .045), (0, .046)], M('#8f938e', 'paving', .15), 8, .5, sx=1 + .2 * math.sin(a), sz=.85)
def bush(k, x, z, s=.5):
    for i in range(6): a = i * 1.05 + x; q = s * (.55 if i else 0); k.ball(x + math.sin(a) * q, -.12 + s * (.42 + .16 * (i % 3)), z + math.cos(a) * q * .7, s * (.5 + .1 * (i % 2)), M(('#33582f', '#3f6a38', '#2c4c2b')[i % 3], 'grass', .1), 9, 7, sy=.85, dens=.5)
    for i in range(5): a = i * 1.3 + z; k.ball(x + math.sin(a) * s * .62, -.12 + s * (.7 + .1 * (i % 3)), z + math.cos(a) * s * .5, .04, M(('#e8486a', '#f0b83c', '#ffffff')[i % 3]), 6, 4, dens=.2)
def fence(k, pts, c='#d8d2c4', h=.85):
    (x0, z0), (x1, z1) = pts; L = math.hypot(x1 - x0, z1 - z0); n = int(L / .17); yaw = math.atan2(-(z1 - z0), x1 - x0)
    with k.at(x0, -.12, z0, yaw):
        for i in range(n): k.box(i * .17 + .08, .05, 0, .1, h + .04 * (i % 2), .022, M(c, 'planks', .1), dens=.25, only='ftr')
        for y in (.25, .65): k.box(L / 2, y, -.025, L, .07, .03, M(c, 'planks', .1), dens=.25, only='ft')
def bench(k, x, z, yaw):
    with k.at(x, -.12, z, yaw): [k.box(0, .42, .1 + i * .13, 1.5, .03, .11, WOOD, .006, dens=.5) for i in range(3)]; [k.box(0, .55 + i * .14, .02, 1.5, .11, .03, WOOD, .006, dens=.5) for i in range(2)]; [k.box(s * .62, 0, .22, .05, .42, .4, BLACK, .006, dens=.4) for s in (-1, 1)]
def lantern(h, x, y, z):
    h.box(x, y + .05, z - .12, .04, .04, .2, BLACK, dens=.3); h.box(x, y, z, .13, .02, .13, BLACK, .004, dens=.3); h.box(x, y + .2, z, .16, .03, .16, BLACK, .006, dens=.3)
    with h.mode(ghost=True): h.box(x, y + .02, z, .1, .18, .1, M('#ffcf80', emit=3.4), dens=.1)


def shop():
    """Магазин 12,4 × 8,8: торговый зал с витринами и неоном, склад, кабинет с сейфом."""
    h = House(12.4, 8.8, 3.0, seed=8, ext=M('#8f8a80', 'plain', .08), base='#dfe3e4'); tile = M('#5b6874', 'marble', .8, span=2.2); white, navy, conc = M('#a9b8c0', 'plain', .1), M('#243b4a', 'plain', .15), M('#9aa09e', 'plain', .1)
    h.room('hall', -6.2, -4.4, 2.8, 4.4, tile, white); h.room('office', 2.8, -4.4, 6.2, .3, M('#5a6470', 'carpet', .04), M('#3d5563', 'plain', .1)); h.room('store', 2.8, .3, 6.2, 4.4, M('#8c9090', 'paving', .12), conc)
    h.wall(-6.2, -4.4, 2.8, -4.4, 'far'); h.wall(2.8, -4.4, 6.2, -4.4, 'far', [(1.0, 1.9, 1.5, 2.3, 'win')])
    h.wall(-6.2, -4.4, -6.2, 4.4, 'far', [(.5, 3.4, .35, 2.6, 'pane'), (3.75, 5.05, .06, 2.4, 'pane'), (5.4, 8.3, .35, 2.6, 'pane')])
    h.wall(-6.2, 4.4, 2.8, 4.4, 'near'); h.wall(2.8, 4.4, 6.2, 4.4, 'near', [(1.0, 2.0, 0, 2.1, 'door')]); h.wall(6.2, -4.4, 6.2, .3, 'near'); h.wall(6.2, .3, 6.2, 4.4, 'near')
    h.wall(2.8, -4.4, 2.8, .3, 'in', [(2.5, 3.5, 0, 2.1, 'door')]); h.wall(2.8, .3, 2.8, 4.4, 'in', [(1.7, 2.8, 0, 2.2, 'door')]); h.wall(2.8, .3, 6.2, .3, 'in')
    pal = ['#c8402e', '#e8a02c', '#2f7f6b', '#e8e0cc', '#2f5d9a', '#23262b', '#a85a9a', '#f0c84a', '#e8e8e8']
    # стена кроссовок с подсветкой
    with h.at(-3.6, 0, -4.29):
        h.box(0, 0, .06, 4.2, 2.5, .1, navy, .01, only='tfr', g=3)
        for j in range(4):
            y = .42 + j * .5; h.box(0, y, .24, 4.0, .03, .3, M('#e8ecee', gloss=.5), .006, g=3)
            with h.mode(ghost=True): h.box(0, y - .012, .37, 3.9, .012, .02, M('#bfe9ff', emit=2.2), only='fb', dens=.2)
            for i in range(9):
                x = -1.76 + i * .44; c = pal[(i * 5 + j * 3) % 9]
                if (j, i) in ((1, 4), (2, 6)): h.slot('shoes', x, y + .03, .24); continue
                shoe1(h, x, y + .03, .24, c, '#ffffff' if (i + j) % 3 else '#23262b')
        h.solid(0, .2, 4.2, .42, 2.4); [h.light('small', x, 1.2, .75, 9, '#a8dcff', .5) for x in (-1.2, 1.2)]
    # неон: волна и якорь
    t = np.linspace(-1.5, 1.5, 36); h.neon([(-3.6 + a, 2.72 + .09 * math.sin(a * 5.2), -4.2) for a in t], '#ff3f8f', .018, 4., 26); h.neon([(-3.6 + a, 2.6 + .09 * math.sin(a * 5.2), -4.2) for a in t], '#28e0ff', .014, 3.6, 10)
    with h.at(-.05, 1.95, -4.25): h.neon([(0, -.42, 0), (0, .34, 0)], '#ff3f8f', .018, 4.); h.neon([(math.cos(a) * .1, .44 + math.sin(a) * .1, 0) for a in np.linspace(0, 6.283, 15)], '#ff3f8f', .018, 4.); h.neon([(-.2, .2, 0), (.2, .2, 0)], '#ff3f8f', .018, 4.); h.neon([(math.cos(a) * .4, -.02 + math.sin(a) * .42, 0) for a in np.linspace(math.pi * 1.04, math.pi * 1.96, 16)], '#ff3f8f', .018, 4., 22); h.neon([(math.cos(a) * .72, math.sin(a) * .72, -.01) for a in np.linspace(0, 6.283, 34)], '#28e0ff', .013, 3.4, 12)
    # витрина с духами
    with h.at(1.85, 0, -4.29):
        h.box(0, 0, .2, 1.6, .5, .4, navy, .012); h.box(0, .5, .02, 1.6, 1.6, .03, navy, .004, only='f'); [h.box(s * .79, .5, .2, .02, 1.6, .4, M('#cfd8dc', gloss=.8), dens=.4) for s in (-1, 1)]
        for j in range(4):
            y = .52 + j * .4; h.box(0, y, .2, 1.56, .02, .36, M('#cfe4ea', gloss=.9), .004, dens=.8)
            with h.mode(ghost=True): h.box(0, y - .01, .37, 1.5, .01, .016, M('#ffc2e0', emit=2.4), only='fb', dens=.1)
            for i in range(8):
                x = -.66 + i * .19
                if (j, i) in ((1, 2), (1, 6)): h.slot('perfume', x, y + .02, .2); continue
                if j == 1 and i in (1, 3, 5, 7): continue
                bottle(h, x, y + .02, .2, ('#e8a0c0', '#f0c060', '#8fd0d8', '#d86a5a', '#b8a0e0')[(i + j * 2) % 5], .8 + .3 * ((i * 7 + j) % 3) / 2, (i + j) % 3)
        h.solid(0, .2, 1.6, .42, 2.1); h.light('small', 0, 1.3, .8, 8, '#ffb0d8', .4)
    # столы с техникой
    for x, z, a in ((-3.7, -.7, 0), (-3.7, 1.45, 0)):
        with h.at(x, 0, z, a):
            h.box(0, .82, 0, 2.3, .05, .95, M('#e8ecee', gloss=.6), .015, g=2); h.box(0, 0, 0, 1.7, .82, .55, navy, .02); h.box(0, .02, 0, 1.76, .06, .6, STEEL, .006, dens=.4); h.solid(0, 0, 2.3, .95, .87)
            with h.mode(ghost=True): h.box(0, .80, 0, 2.2, .012, .86, M('#7fdcff', emit=1.6), only='frlk', dens=.1)
            for i in range(6): gadget(h, -.92 + i * .37, .87, .2, i % 2, ('#4fd0ff', '#ff7ab0', '#8fe07a', '#ffc24a')[(i + (z > 0)) % 4]) if not (z < 0 and i in (2, 3)) else None
            if z < 0: h.slot('phones', 0, .87, .2); h.slot('tablet', .75, .87, -.2, PI); h.slot('camera', -.6, .87, -.2, PI)
            else: h.slot('console', .1, .87, -.2, PI); h.slot('speaker', -.7, .87, -.22, PI); h.slot('tablet', .7, .87, -.2, PI)
    # островок с манекенами
    with h.at(-1.0, 0, .35): h.cyl(0, 0, 0, .85, .14, M('#e8ecee', gloss=.5), n=26, bev=.02, top=M('#b98350', 'parquet', .5)); mannequin(h, -.3, .14, .1, .5, '#c8402e', '#23262b'); mannequin(h, .34, .14, -.05, .1, '#e8c060', '#2f4d6b', 1); h.solid(0, 0, 1.55, 1.55, 1.9)
    # вешалки
    for x, z, a, s in ((-1.7, 3.2, 0, 0), (.6, 3.2, 0, 3), (-4.4, 3.55, 0, 5)):
        with h.at(x, 0, z, a): rail(h, 1.6, pal, s)
    # касса
    with h.at(1.55, 0, -.55, -PI / 2):
        h.box(0, 0, 0, 2.3, 1.0, .6, M('#8a5a34', 'wood', .4), .02, g=2); h.box(0, 1.0, 0, 2.4, .04, .7, M('#e8ecee', 'marble', .7), .01, g=2)
        with h.mode(ghost=True): h.box(0, .06, .305, 2.2, .03, .012, M('#ff3f8f', emit=2.6), only='f', dens=.1)
        h.slot('till', .5, 1.04, -.02, PI); h.box(-.4, 1.04, .1, .42, .3, .03, BLACK, .01, rx=-.15); h.box(-.4, 1.04, .04, .2, .02, .16, BLACK, .006); h.box(-.88, 1.04, 0, .24, .12, .2, M('#e8e3d8', gloss=.5), .02); h.solid(0, 0, 2.35, .66, 1.05); h.light('small', 0, .3, .8, 5, '#ff5aa0', .3)
    with h.at(2.35, 0, -.5, -PI / 2): stool(h, .68, '#23262b', STEEL, .18)
    # манекены в витрине лицом на улицу
    for z, a, b in ((-2.9, '#2f7f8a', '#e8e0d0'), (-1.9, '#e2693c', '#23262b'), (2.1, '#e8dcc6', '#2f4d6b'), (3.0, '#8a4f7a', '#23262b')): mannequin(h, -5.55, .16, z, -PI / 2 + .15 * math.sin(z * 9), a, b, int(z * 10) % 2)
    for z in (-2.4, 2.55): h.box(-5.6, 0, z, .8, .16, 2.0, M('#c9d2d6', gloss=.4), .012, g=2); h.solid(-5.6, z, .8, 2.0, 1.9)
    for x, z in ((.35, -2.35),): table_stack(h, x, z)
    with h.at(-6.0, 0, -4.0): plant(h_at(h, .45, .1), 1.5, '#e8ecee', 1, .2); h.st.pop()
    with h.at(2.4, 0, 4.0): plant(h, 1.3, '#23262b', 0, .19)
    # кабинет
    with h.at(4.2, 0, -2.0, -PI / 2 + .0): desk(h, 1.5, .7, .75, M('#5a4030', 'wood', .5), LAMP, '#23262b'); h.box(.2, .75, .3, .5, .32, .03, BLACK, .008, rx=-.1); h.box(.2, .75, .28, .2, .02, .15, BLACK, .005)
    with h.at(5.0, 0, -2.05, -PI / 2 + .3): office_chair(h, '#23262b')
    with h.at(5.45, 0, -4.29): h.slot('safe', 0, 0, .34); h.node('safe', 0, 0, 1.0, PI); h.solid(0, .34, .74, .68, 1.)
    with h.at(3.2, 0, -4.29):   # экраны наблюдения
        h.box(0, 0, .22, .7, .74, .42, M('#3a464e', gloss=.3), .01); h.solid(0, .22, .7, .44, .75)
        for i in range(4): x, y = -.19 + .38 * (i % 2), 1.0 + .32 * (i // 2); h.box(x, y, .1, .36, .29, .07, BLACK, .01, dens=.5); h.box(x, y + .025, .138, .32, .24, .004, M(('#5fb8d8', '#6fd0a0', '#7fa8d8', '#5fd0c8')[i], emit=1.1, kind=SCREEN), only='f', dens=.1)
        h.light('small', 0, 1.35, .7, 13, '#7fd0ff', .3)
    with h.at(2.86, 0, -3.55, PI / 2): h.box(0, 0, .2, .5, 1.05, .4, M('#8f9aa0', gloss=.4), .01); [h.box(0, .05 + i * .34, .405, .44, .31, .012, M('#9fabb1', gloss=.4), .004) or handle(h, 0, .28 + i * .34, .415, .12) for i in range(3)]; h.solid(0, .2, .5, .4, 1.05); decor(h, 0, 1.05, .2, .2, 3)
    with h.at(5.9, 0, -.2, -PI / 2 - .7): plant(h, 1.1, '#e8e3d8', 2, .17)
    # склад
    with h.at(4.75, 0, .37): rack(h, 2.6, 1.75, 3, pal)
    for x, z, w, a, y in ((5.6, 2.2, .55, .1, .14), (5.55, 2.2, .5, -.12, .56), (5.6, 2.75, .5, .3, .14), (5.7, 3.7, .5, 0, 0), (5.72, 3.68, .42, .3, .38), (3.25, 3.85, .45, .2, 0), (3.3, 3.8, .36, -.2, .34)): carton(h, x, z, w, .4 if y < .2 else .32, w * .85, a, y)
    h.box(5.6, 0, 2.45, 1.05, .14, 1.15, M('#b0875a', 'planks', .05), .01); h.solid(5.6, 2.45, 1.05, 1.15, .9)
    with h.at(3.15, 0, 1.4, PI / 2 + .2): trolley(h)
    # свет
    for x in (-4.4, -1.4, 1.5):
        for z in (-2.2, 2.4): h.light('lamp', x, 2.9, z, 95, '#f4f8ff', kind='AREA', size=(1.6, .3), look=(0, -1, 0))
    h.light('lamp', 4.5, 2.9, -2., 80, '#fff2dd', .2); h.light('lamp', 4.5, 2.9, 2.4, 80, '#fff2dd', .2); h.light('small', 3.3, 2.1, 3.9, 10, '#4fff9a', .2); h.light('small', 5.45, 1.25, -3.35, 4, '#ff6a5a', .12)
    # охрана: камеры, лучи
    h.cams += [[-5.95, 2.55, -4.1, .75, .8], [2.6, 2.2, 1.15, -1.9, .75]]
    for c in h.cams: camera_box(h, *c)
    h.beams += [[2.62, 1.95, 2.62, 3.15, 3.2, .55], [-1.9, -4.0, -1.9, -.35, 3.6, .5], [-6.0, .35, -2.0, .35, 4.2, .5], [.55, .55, 2.7, .55, 3., .5], [2.62, -2.2, .7, -2.2, 3.4, .5]]
    for x0, z0, x1, z1, *_ in h.beams:
        for x, z in ((x0, z0), (x1, z1)): h.cyl(x, 0, z, .035, 1.0, BLACK, n=8, dens=.4); h.cyl(x, 1.0, z, .04, .03, M('#ff2a2a', emit=2.), n=8, dens=.1)
    # задний двор
    lawn(h, '#6f7472', 5.6, 'paving')
    with h.at(4.3, 0, 4.51): h.box(0, -.12, .5, 1.5, .11, .9, M('#8f938f', 'plain', .1), .015); h.node('door', 0, 0, -.75, PI); h.node('exit', 0, 0, .4)
    lantern(h, 5.1, 1.85, 4.62); h.light('small', 5.1, 1.95, 4.95, 7, '#ffd090', .08)
    dumpster(h, 1.3, 5.4); [carton(h, x, z, .5, .4, .4, a, -.12) for x, z, a in ((-.1, 5.2, .3), (-.5, 5.3, -.2), (6.9, 3.3, .2), (6.85, 2.8, -.1))]; pallet(h, -1.8, 5.3); pallet(h, 7.0, .8, 1.5); bollards(h)
    return h


def shoe1(k, x, y, z, c, sole):
    with k.at(x, y, z, .5): k.box(0, 0, 0, .1, .03, .28, M(sole, gloss=.3), .014, dens=.3); k.box(0, .025, -.05, .085, .095, .16, M(c, 'fabric', .15), .032, dens=.4); k.box(0, .025, .065, .088, .055, .14, M(c, 'fabric', .15), .026, dens=.4)
def bottle(k, x, y, z, c, s=1., t=0):
    m = M(c, gloss=.95)
    if t == 0: k.box(x, y, z, .07 * s, .11 * s, .035 * s, m, .008, dens=.3); k.cyl(x, y + .11 * s, z, .012 * s, .035 * s, BRASS, n=8, dens=.2)
    elif t == 1: k.lathe(x, y, z, [(.03 * s, 0), (.045 * s, .05 * s), (.02 * s, .1 * s), (.012 * s, .11 * s)], m, 12, .3); k.ball(x, y + .13 * s, z, .02 * s, BRASS, 8, 5, dens=.2)
    else: k.cyl(x, y, z, .024 * s, .13 * s, m, n=10, bev=.006, dens=.3); k.cyl(x, y + .13 * s, z, .015 * s, .03 * s, BLACK, n=8, dens=.2)
def gadget(k, x, y, z, t, c):
    """Телефон или планшет на подставке с горящим экраном."""
    w, h = (.09, .18) if t else (.2, .15); k.box(x, y, z - .02, .05, .06, .05, STEEL, .006, dens=.3)
    with k.at(x, y + .02, z, 0, -.42): k.box(0, 0, 0, w, h, .012, BLACK, .004, dens=.3); k.box(0, .008, .0065, w - .014, h - .016, .002, M(c, emit=1.5, kind=SCREEN), only='f', dens=.1); k.box(0, h * .55, .008, w * .5, h * .14, .001, M('#ffffff', emit=1.9, kind=SCREEN), only='f', dens=.1)
def mannequin(k, x, y, z, yaw, top, low, kind=0):
    w, t, l = M('#e8e4dc', gloss=.55), M(top, 'fabric', .05), M(low, 'fabric', .05)
    with k.at(x, y, z, yaw):
        k.cyl(0, 0, 0, .19, .02, STEEL, n=16, dens=.4); k.cyl(.0, .02, -.04, .012, .5, STEEL, n=6, dens=.2)
        for s in (-1, 1):
            k.tube([(s * .085, .9, 0), (s * .1, .5, .02), (s * .1, .1, -.01)], .085, l, 9, .5, r1=.055); k.box(s * .1, .02, .045, .08, .07, .22, M('#e8e3d8' if s else '#fff'), .025, dens=.3)
            a = .3 if kind and s > 0 else 0; k.tube([(s * .2, 1.4, 0), (s * .27, 1.14, .0 - a * .3), (s * (.27 - a * .3), .9 + a * .2, .1 + a * .3)], .05, t, 8, .5, r1=.038); k.ball(s * (.27 - a * .3), .87 + a * .2, .11 + a * .3, .04, w, 8, 6, sy=1.4, dens=.2)
        k.lathe(0, .82, 0, [(.16, 0), (.15, .12), (.13, .24), (.17, .42), (.19, .54), (.12, .63), (.05, .66)], t, 14, .7, sz=.66); k.cyl(0, 1.46, 0, .048, .1, w, n=10, dens=.3); k.ball(0, 1.68, .01, .1, w, 12, 9, sy=1.28, sz=1.1, dens=.4)
        if kind: k.lathe(0, .72, 0, [(.27, 0), (.17, .22)], l, 14, .6, sz=.8)
def rail(k, w, pal, s=0):
    k.rod((-w / 2, 1.32, 0), (w / 2, 1.32, 0), .014, STEEL, 7, .4); [k.rod((q * w / 2, 0, 0), (q * w / 2, 1.32, 0), .014, STEEL, 7, .4) or k.box(q * w / 2, 0, 0, .05, .03, .5, STEEL, .008, dens=.4) for q in (-1, 1)]; n = int(w / .085)
    for i in range(n):
        x = -w / 2 + .07 + i * (w - .14) / (n - 1); c = pal[(i // 2 * 3 + s) % len(pal)]; L = .62 + .1 * ((i // 2 + s) % 3); g = M(c, 'fabric', .05); k.box(x, 1.24 - L, 0, .05, L, .44 - .05 * (i % 2), g, .02, yaw=.05 * math.sin(i * 7), dens=.6); k.tube([(x, 1.24, 0), (x, 1.31, 0), (x, 1.335, .02)], .004, STEEL, 4, .1)
    k.solid(0, 0, w + .1, .5, 1.25)
def table_stack(k, x, z):
    with k.at(x, 0, z):
        k.box(0, .72, 0, 1.3, .05, .8, M('#c9a071', 'wood', .35), .012, g=2); legs(k, 1.3, .8, .72, BLACK, .02, z0=-.4); r = k.r
        for i in range(4):
            for j in range(2): n = r.integers(2, 6); [k.box(-.47 + i * .31, .77 + q * .035, -.18 + j * .36, .25, .034, .3, M(['#c8402e', '#e8e0cc', '#2f4d6b', '#e8a02c', '#6f8f6a', '#23262b', '#8a4f7a'][(i * 2 + j * 3 + q) % 7], 'fabric', .05), .012, yaw=.04 * (q % 3 - 1), dens=.4) for q in range(n)]
        k.solid(0, 0, 1.3, .8, .95)
def rack(k, w, h, n, pal):
    [k.box(s * (w / 2 - .02), 0, q, .04, h, .04, M('#d86a2a', gloss=.4), .004, dens=.4) for s in (-1, 1) for q in (.04, .46)]
    for i in range(n):
        y = .12 + i * (h - .2) / (n - 1) * .98; k.box(0, y, .25, w - .02, .03, .46, M('#9aa3a6', gloss=.4), .004); x = -w / 2 + .3
        while x < w / 2 - .3: q = k.r.uniform(.3, .48); k.box(x + q / 2 - .15, y + .03, .25, q, k.r.uniform(.22, .42) if i < n - 1 else .3, .36, M(('#b98a58', '#a87c4a', '#c89a68', '#d8dee0')[k.r.integers(4)], gloss=.05), .006, yaw=k.r.uniform(-.08, .08), dens=.6); x += q + .06
    k.solid(0, .25, w, .5, h)
def trolley(k): k.box(0, .04, .06, .42, .03, .26, STEEL, .006); [k.rod((s * .18, .06, -.08), (s * .16, 1.15, -.24), .015, M('#c8402e', gloss=.5)) for s in (-1, 1)]; k.rod((-.16, 1.15, -.24), (.16, 1.15, -.24), .015, BLACK); [k.cyl(s * .22, .08, -.1, .08, .001, BLACK, n=12, dens=.2) or k.ball(s * .22, .08, -.1, .08, BLACK, 10, 6, sx=.35, dens=.3) for s in (-1, 1)]; carton(k, 0, .06, .38, .34, .24, 0, .07); carton(k, 0, .06, .34, .26, .22, .1, .41); k.solid(0, 0, .5, .5, 1.)
def camera_box(k, x, y, z, yaw, _):
    with k.at(x, y, z, yaw): k.box(0, 0, 0, .05, .12, .05, WHITE, .006, dens=.3); k.node(f'cam{len([n for n in k.nodes if n.startswith("cam")])}', 0, .0, .08)
def dumpster(k, x, z): k.box(x, .02, z, 1.6, .95, .9, M('#2f6f5a', gloss=.3), .03, dens=.6); k.box(x, .97, z, 1.66, .06, .96, M('#26584a', gloss=.3), .02, rx=.06, dens=.6); [k.box(x + a * .5, .1, z + .455, .06, .8, .03, M('#26584a'), .006, dens=.3) for a in (-1, 0, 1)]; [k.ball(x + a * .7, -.06, z + b * .35, .06, BLACK, 8, 5, dens=.2) for a in (-1, 1) for b in (-1, 1)]
def pallet(k, x, z, yaw=.2, n=4):
    for i in range(n):
        with k.at(x, -.12 + i * .14, z, yaw + .06 * i): [k.box(0, .1, -.5 + j * .2, 1.2, .022, .12, M('#b0875a', 'planks', .05), dens=.4, only='tfr') for j in range(6)]; [k.box(s * .52, 0, 0, .1, .1, 1.1, M('#8f6a44', 'planks', .05), dens=.3, only='fr') for s in (-1, 0, 1)]
def bollards(k): [k.cyl(x, -.12, 7.9, .07, .75, M('#e8b83a', gloss=.4), n=12, bev=.02, dens=.4) or k.cyl(x, .25, 7.9, .073, .12, BLACK, n=12, dens=.2) for x in (2.6, 6.2)]


def cottage():
    """Коттедж 14,4 × 10,4: гостиная с камином и роялем, кухня с островом, холл, кабинет с сейфом, спальня, бильярдная."""
    h = House(14.4, 10.4, 3.0, seed=12, ext=M('#d8d2c4', 'plain', .08), base='#f0ece2'); parq = M('#7a4a2a', 'parquet', .55); green, navy, wine, sand, plum = M('#3f5f50', 'damask', .08), M('#2f4a60', 'damask', .08), M('#5a2f33', 'damask', .08), M('#d8cbb0', 'plain', .08), M('#6a5a78', 'damask', .08)
    h.room('living', -7.2, -5.2, .2, .6, parq, green); h.room('kitchen', -7.2, .6, -1., 5.2, M('#cfc8ba', 'marble', .7), sand); h.room('hall', -1., .6, 3.2, 5.2, M('#ffffff', 'checker', .85), M('#e6decb', 'damask', .08)); h.room('study', .2, -5.2, 3.2, .6, parq, wine); h.room('bed', 3.2, -5.2, 7.2, -.4, M('#a88a6a', 'boards', .35), plum); h.room('games', 3.2, -.4, 7.2, 5.2, M('#5a3d2a', 'boards', .4), navy)
    h.wall(-7.2, -5.2, .2, -5.2, 'far', [(.5, 1.9, .3, 2.5, 'win'), (5.6, 7.0, .3, 2.5, 'win')]); h.wall(.2, -5.2, 3.2, -5.2, 'far'); h.wall(3.2, -5.2, 7.2, -5.2, 'far', [(.35, 1.45, .3, 2.5, 'win')])
    h.wall(-7.2, -5.2, -7.2, .6, 'far', [(.6, 2.7, .12, 2.6, 'pane'), (3.1, 5.2, .12, 2.6, 'pane')]); h.wall(-7.2, .6, -7.2, 5.2, 'far', [(.9, 2.5, 1.12, 2.3, 'win')])
    h.wall(-7.2, 5.2, -1., 5.2, 'near', [(1.5, 3.5, .8, 2.3, 'win')]); h.wall(-1., 5.2, 3.2, 5.2, 'near', [(1.5, 2.7, 0, 2.3, 'door')]); h.wall(3.2, 5.2, 7.2, 5.2, 'near'); h.wall(7.2, -5.2, 7.2, -.4, 'near', [(1.6, 3.4, .8, 2.3, 'win')]); h.wall(7.2, -.4, 7.2, 5.2, 'near', [(1.6, 3.4, .8, 2.3, 'win')])
    h.wall(.2, -5.2, .2, .6, 'in', [(3.9, 4.9, 0, 2.2, 'door')]); h.wall(-7.2, .6, -1., .6, 'in', [(2.2, 4.4, 0, 2.3, 'door')]); h.wall(-1., .6, .2, .6, 'in'); h.wall(.2, .6, 3.2, .6, 'in', [(.9, 1.9, 0, 2.2, 'door')]); h.wall(-1., .6, -1., 5.2, 'in', [(.9, 2.5, 0, 2.3, 'door')]); h.wall(3.2, -5.2, 3.2, -.4, 'in', [(3.3, 4.2, 0, 2.1, 'door')]); h.wall(3.2, -.4, 3.2, 5.2, 'in', [(1.55, 2.72, 0, 2.2, 'door')]); h.wall(3.2, -.4, 7.2, -.4, 'in')
    # гостиная
    with h.at(-3.45, 0, -5.09): fireplace(h, 2.0, 1.2); h.light('small', 0, .38, .95, 34, '#ff7a30', .2); h.node('fire', 0, .3, .5); h.slot('clock', -.55, 1.2, .27); h.slot('whale', .5, 1.2, .3); h.slot('painting', 0, 1.62, .345); decor(h, -.05, 1.2, .24, .2, 5)
    rug(h, -3.6, -2.15, 3.4, 2.3, M('#ffffff', 'rug', .02))
    with h.at(-5.35, 0, -2.2, PI / 2): sofa(h, 2.6, '#8a9096', 1., n=3, pal=('#c8563a', '#e3c98c', '#2f6f7a'))
    with h.at(-1.6, 0, -2.9, -PI / 2 - .25): armchair(h, '#b8863a')
    with h.at(-1.65, 0, -1.55, -PI / 2 + .3): armchair(h, '#b8863a')
    with h.at(-3.55, 0, -2.5): coffee_table(h, 1.25, 1.25, .38, M('#d8d2c6', 'marble', .7), True, False); h.slot('tablet', .12, .38, .72, .5); flowers(h, -.2, .38, .55)
    with h.at(-5.55, 0, -4.35, .75): piano(h)
    with h.at(-1.15, 0, .5, PI): aquarium(h, 1.3, .5, .4, .62); h.light('small', 0, 1.05, .62, 9, '#4fe0f0', .3)
    with h.at(-6.95, 0, -2.3): plant(h, 1.7, '#e8e3d8', 1, .22)
    with h.at(-.35, 0, -4.75): plant(h, 1.9, '#23262a', 0, .22)
    with h.at(-6.7, 0, .15): plant(h, 1.5, '#e8e3d8', 0, .2)
    for z in (-3.55, -1.05):
        with h.at(-7.09, 0, z, PI / 2): curtains(h, 2.1, .06, 2.75, M('#d8c8a0', 'fabric', .08), .74)
    for x in (-6.0, -.9):
        with h.at(x, 0, -5.09): curtains(h, 1.4, .06, 2.65, M('#d8c8a0', 'fabric', .08), .7)
    chandelier(h, -3.6, -2.2)
    with h.at(-3.0, 0, .47, PI): tv_stand(h, 1.8, .46, .42, DARK); h.slot('tv', 0, .46, .2); h.slot('console', -.7, .46, .2)
    with h.at(.1, 0, -2.2, -PI / 2): console_table(h, 1.1); h.slot('vase', 0, .8, .17); decor(h, -.38, .8, .17, .18, 1)
    # кухня
    with h.at(-7.09, 0, 3.0, PI / 2): kitchen(h, 3.6, '#2f4a52', M('#e6e1d8', 'marble', .7), M('#e8ecea', 'tiles', .6), sink=2.1, hob=.9, upper=False); h.slot('coffee', 1.35, .9, .3); bowl(h, -.4, .9, .3)
    with h.at(-6.85, 0, .95, PI / 2 * 0): fridge(h, '#c4cacd', .72, 1.85, .66)
    with h.at(-4.35, 0, 3.0, PI / 2):
        h.box(0, 0, 0, 2.2, .86, .85, M('#2f4a52', 'plain', .35), .015, g=2); h.box(0, .86, 0, 2.4, .05, 1.0, M('#e6e1d8', 'marble', .7), .012, g=2); [h.box(-.72 + i * .72, .12, .43, .66, .68, .015, M('#2f4a52', 'plain', .35), .005) for i in range(3)]; h.solid(0, 0, 2.4, 1.0, .91); h.slot('silver', .55, .91, .05); flowers(h, -.6, .91, 0, '#e8e3d8', ('#f0b83c', '#ffffff', '#f08a4a')); h.box(.0, .91, .1, .42, .025, .28, PALE, .008, yaw=.2); [h.ball(.0 + i * .06 - .06, .95, .1, .032, M(c, gloss=.4), 8, 6, dens=.2) for i, c in enumerate(('#d8452e', '#e8a02c', '#7fa83a'))]
    for z in (2.3, 3.0, 3.7): stool(h_at(h, -3.45, z), .66, '#b8863a', BRASS, .17); h.st.pop()
    for z in (2.4, 3.6): lamp3(h, -4.35, z, '#d8b04a', 1.95, 42, .16)
    with h.at(-1.65, 0, 4.55): plant(h, 1.3, '#b7603c', 0, .2)
    # холл
    with h.at(1.1, 0, 2.7): h.cyl(0, 0, 0, .55, .06, M('#e6e1d8', 'marble', .7), n=28, bev=.012); h.cyl(0, .06, 0, .3, .5, M('#e6e1d8', 'marble', .7), n=20, bev=.02); h.cyl(0, .56, 0, .5, .04, DARK, n=26, bev=.012); flowers(h, 0, .6, 0, '#2f4a60', ('#ffffff', '#e8a0b8', '#f0d080'), 1.7); h.solid(0, 0, .95, .95, 1.1)
    stairs(h, 2.55, 4.9)
    with h.at(-.88, 0, 4.35, PI / 2): console_table(h, 1.0); h.slot('coins', .1, .8, .17, .1); table_lamp(h, -.36, .8, .17, '#2f4a60', '#ffcf8a', ON, 3.2, .9); h.light('small', -.36, 1.12, .3, 9, '#ffb765', .09)
    lamp3(h, 1.1, 2.7, '#d8b04a', 2.15, 80, .3); rug(h, 1.1, 4.55, 1.5, .8, M('#7a2f2a', 'carpet', .02), 0, True)
    # кабинет
    with h.at(1.44, 0, -2.75):
        with h.at(0, 0, 0, 0): desk(h, 1.6, .8, .76, M('#4a2a1a', 'wood', .6), LAMP, '#2f6f5a'); h.slot('laptop', .1, .76, .42, 0); globe(h, .62, .76, .2)
    with h.at(1.36, 0, -3.25, .15): office_chair(h, '#6a2f22')
    with h.at(.95, 0, -5.09): shelf(h, 1.3, 2.3, 6, .32, DARK, gap=(3,)); h.slot('camera', 0, 1.205, .17)
    with h.at(2.62, 0, -5.09): h.slot('safe', 0, 0, .34); h.node('safe', 0, 0, 1.05, PI); h.solid(0, .34, .74, .68, 1.); picture(h, 0, 1.35, .75, .55, ['#e8c890', '#3f6f7a', '#2f4a50', '#e2693c'], BRASS, 1); h.light('small', 0, 2.05, .5, 6, '#ffcf90', .08); h.cyl(0, 1.98, .06, .02, .02, BRASS, n=8, dens=.2)
    with h.at(.27, 0, -3.6, PI / 2): shelf(h, 1.7, 1.08, 3, .3, DARK); decor(h, -.6, 1.095, .15, .24, 0); decor(h, .6, 1.095, .15, .24, 5); h.slot('coins', 0, 1.095, .15, .1)
    rug(h, 1.7, -1.6, 1.9, 1.2, M('#ffffff', 'rug', .02)); lamp3(h, 1.7, -1.9, '#2f6f5a', 2.05, 55, .24)
    # спальня
    with h.at(5.55, 0, -5.09): bed(h, 1.9, 2.1, M('#8a7a5a', 'leather', .3), '#e8e6ea', M('#5f6f8a', 'quilt', .1), M('#8a7a5a', 'leather', .3), -1, 1.3); h.node('bed', -.44, .575, .33); h.node('bedside', -1.45, 0, 1.5, -PI / 2)
    with h.at(4.32, 0, -5.09): nightstand(h, DARK, .46); table_lamp(h, -.04, .5, .2, '#e8e3d8'); h.light('small', -.04, .82, .26, 7, '#ffb765', .09); h.slot('watch', .13, .5, .3, .4)
    with h.at(6.86, 0, -5.09): nightstand(h, DARK, .46); flowers(h, 0, .5, .2, '#8a5a7a', ('#ffffff', '#e8a0b8'), .8)
    with h.at(4.1, 0, -5.09): curtains(h, 1.1, .06, 2.65, M('#8a90a8', 'fabric', .08), .72)
    with h.at(3.27, 0, -3.5, PI / 2): dresser(h, 1.2, .82, .46, DARK, 3, 2, False); h.slot('jewel', .1, .835, .22); decor(h, -.4, .835, .2, .2, 1); decor(h, .45, .835, .2, .16, 2)
    rug(h, 5.3, -1.95, 2.8, 1.3, M('#c8c2d0', 'carpet', .02)); 
    with h.at(6.85, 0, -1.0, -PI / 2 - .6): armchair(h, '#6a5a78')
    shoes(h, 4.35, -3.1, .3, '#d8d2c6', '#b8a890'); lamp3(h, 5.3, -2.2, '#d8c8e0', 2.05, 60, .27)
    # бильярдная
    with h.at(5.2, 0, 2.35, 0): billiard(h)
    with h.at(3.27, 0, 4.35, PI / 2): bar(h)
    with h.at(6.75, 0, 4.7): h.slot('guitar', 0, 0, 0, -.8)
    with h.at(6.9, 0, .1, -PI / 2 - .5): plant(h, 1.4, '#e8e3d8', 2, .2)
    with h.at(3.27, 0, .5, PI / 2): shelf(h, 1.1, 1.05, 3, .3, DARK); h.slot('camera', .1, 1.065, .15, .2)
    for z in (1.7, 3.0): lamp3(h, 5.2, z, '#2f6f5a', 1.85, 40, .2)
    with h.mode(ghost=True): h.disc(5.2, 1.853, 3.0, .15, M('#ffe6b0', emit=4., kind=ON), 14, -1, .1)
    h.light('small', 5.2, 1.72, 3.0, 26, '#ffdc9a', .12)
    # маршрут охранника и сигнальные узлы
    h.path('patrol', [(1.1, 3.75), (-.2, 2.4), (-2.6, 2.0), (-2.9, 4.4), (-5.2, 4.6), (-2.9, 4.2), (-2.6, 1.6), (-3.4, -.35), (-2.2, -.6), (-.9, -1.1), (.7, -.9), (1.6, .1), (1.6, 1.5), (2.5, 1.7), (4.0, 1.75), (4.0, 3.5), (4.0, 1.75), (2.4, 1.7)])
    # сад
    lawn(h, '#4f7040', 6.)
    with h.at(1.1, 0, 5.31): h.box(0, -.12, .7, 3.0, .11, 1.4, M('#cfc8ba', 'marble', .4), .015, g=2); h.box(0, -.12, 1.55, 2.4, .055, .35, M('#cfc8ba', 'marble', .4), .012, g=2); h.node('door', 0, 0, -.75, PI); h.node('exit', 0, 0, .4)
    for s in (-1, 1): lantern(h, 1.1 + s * 1.15, 1.85, 5.45); h.light('small', 1.1 + s * 1.15, 1.95, 5.8, 6, '#ffc070', .08); topiary(h, 1.1 + s * 1.75, 6.1)
    path_stones(h, [(1.1, 7.4), (1.1, 8.2), (1.1, 9.0), (1.1, 9.8)])
    for x, z, s in ((-6.0, 6.0, .55), (-4.6, 6.1, .5), (-2.6, 6.0, .6), (4.6, 6.0, .55), (6.2, 6.05, .6), (8.1, 3.9, .6), (8.1, 1.6, .5), (8.1, -.8, .55), (8.1, -3.2, .6)): bush(h, x, z, s)
    return h


def piano(k):
    """Рояль с поднятой крышкой."""
    b = M('#0e1114', gloss=.95); out = [(-.76, 0), (.76, 0), (.76, .5), (.72, .85), (.6, 1.15), (.38, 1.42), (.08, 1.62), (-.3, 1.72), (-.6, 1.68), (-.74, 1.5)]
    with k.at(0, .62, 0, 0, -PI / 2): k.prism([(x, y) for x, y in out], .32, b, .012)
    k.box(0, .66, .12, 1.36, .05, .3, M('#f4f0e6', gloss=.5), .004, dens=.6); [k.box(-.63 + i * .0371, .71, .08, .016, .012, .16, BLACK, dens=.1, only='tfr') for i in range(35) if i % 7 not in (2, 6)]; k.box(0, .62, .2, 1.5, .1, .06, b, .01); [k.box(s * .73, .62, .1, .06, .16, .34, b, .01) for s in (-1, 1)]
    with k.at(-.74, .95, -.1, 0, 0, .62): k.box(.72, 0, -.72, 1.44, .025, 1.3, b, .01)
    k.rod((.45, .94, -.7), (.32, 1.56, -.7), .01, BRASS); [k.lathe(x, 0, z, [(.03, 0), (.04, .04), (.05, .3), (.07, .6)], b, 10, .5) for x, z in ((-.62, -.12), (.62, -.12), (-.25, -1.45))]; k.box(0, 0, .75, .7, .44, .34, b, .02, dens=.6); k.box(0, .44, .75, .74, .07, .38, M('#3a2622', 'leather', .4), .025); k.box(0, .94, -.08, .6, .24, .02, b, .006, rx=-.3); k.box(-.08, .96, -.05, .26, .2, .006, M('#f7f3e8'), rx=-.3, dens=.4)
    k.solid(0, -.75, 1.55, 1.85, 1.); k.solid(0, .75, .74, .38, .5)
def chandelier(k, x, z, y=1.95, r=.5):
    k.cyl(x, y + .1, z, .01, k.H - y - .1, BRASS, n=6, dens=.2); k.lathe(x, y - .05, z, [(.02, 0), (.07, .05), (.05, .12), (.02, .2)], BRASS, 12, .4)
    for i in range(8): a = i * PI / 4; X, Z = x + math.sin(a) * r, z + math.cos(a) * r; k.tube([(x, y, z), (x + math.sin(a) * r * .55, y - .08, z + math.cos(a) * r * .55), (X, y, Z)], .011, BRASS, 5, .3); k.cyl(X, y, Z, .014, .07, WHITE, n=6, dens=.2); k.st[-1] is not None and _bulb(k, X, y + .1, Z); k.ball(X, y - .06, Z, .02, M('#dff0f4', gloss=1.), 6, 5, sy=1.7, dens=.1)
    k.light('lamp', x, y - .12, z, 120, '#ffdcaa', .4)
def _bulb(k, x, y, z):
    with k.mode(ghost=True): k.ball(x, y, z, .022, M('#ffe7bd', emit=5., kind=LAMP), 6, 5, sy=1.5, dens=.1)
def stairs(k, x, z, n=9, w=1.0):
    """Лестница на второй этаж: уходит вверх к дальней стене и обрывается срезом."""
    m, c = M('#4a2a1a', 'wood', .5), M('#e8e3d8', gloss=.3)
    for i in range(n): k.box(x, 0, z - .15 - i * .27, w, .165 * (i + 1) - .03, .27, c, only='trlf', dens=.6); k.box(x, .165 * (i + 1) - .03, z - .15 - i * .27 + .015, w + .03, .03, .3, m, .006); k.box(x, .165 * (i + 1), z - .15 - i * .27, w * .62, .006, .27, M('#7a2f2a', 'carpet', .02), dens=.6, only='tf')
    for i in range(0, n, 1): k.cyl(x - w / 2 + .04, .165 * (i + 1), z - .15 - i * .27, .014, .7, WHITE, n=6, dens=.2)
    k.tube([(x - w / 2 + .04, .165 * (i + 1) + .72, z - .15 - i * .27) for i in range(n)], .028, m, 8, .5); k.box(x - w / 2 + .04, 0, z + .06, .1, 1.05, .1, m, .012); k.ball(x - w / 2 + .04, 1.1, z + .06, .06, BRASS, 10, 7, dens=.4); k.solid(x, z - .15 - (n - 1) * .135, w + .05, n * .27 + .05, 1.6)
def billiard(k):
    m, g = M('#5a2f1c', 'wood', .6), M('#1f7a4f', 'fabric', .03); W, L = 1.25, 2.3; k.box(0, .62, 0, W + .22, .16, L + .22, m, .03, g=2); k.quad((-W / 2, .785, L / 2), (W / 2, .785, L / 2), (W / 2, .785, -L / 2), (-W / 2, .785, -L / 2), g, None, 1.1, (0, 1, 0), 2, 2)
    for s in (-1, 1): k.box(s * (W / 2 + .05), .77, 0, .13, .06, L + .24, m, .015); k.box(0, .77, s * (L / 2 + .05), W + .24, .06, .13, m, .015)
    [k.cyl(a * W / 2, .784, b * L / 2, .06, .05, BLACK, n=10, dens=.2) for a in (-1, 1) for b in (-1, 0, 1)]; [k.lathe(a * (W / 2 - .02), 0, b * (L / 2 - .1), [(.07, 0), (.09, .05), (.05, .15), (.09, .45), (.1, .62)], m, 12, .4) for a in (-1, 1) for b in (-1, 1)]
    pal = ['#e8b83a', '#2f5d9a', '#c8402e', '#6a3f8a', '#e2693c', '#2f7f5a', '#7a2f2a', '#17191c', '#e8b83a', '#2f5d9a']; q = 0
    for r in range(4):
        for i in range(r + 1): k.ball((i - r / 2) * .062, .815, -.45 - r * .054, .03, M(pal[q % 10], gloss=.95), 9, 7, dens=.2); q += 1
    k.ball(.08, .815, .6, .03, M('#f7f3ea', gloss=.95), 9, 7, dens=.2); k.tube([(.1, .83, .7), (.35, .86, 1.7)], .009, M('#d8b07a', gloss=.5), 6, .3, r1=.014); k.solid(0, 0, W + .22, L + .22, .85)
def lava(k, x, y, z, c='#b45cff'):
    k.lathe(x, y, z, [(.055, 0), (.04, .05), (.035, .07)], STEEL, 12, .4); k.lathe(x, y + .27, z, [(.034, 0), (.02, .05), (.0, .055)], STEEL, 12, .4)
    with k.mode(ghost=True): k.lathe(x, y + .07, z, [(.036, 0), (.056, .07), (.05, .14), (.034, .2)], M(c, gloss=.9, emit=2.2, kind=ON), 14, .4)
    k.light('small', x, y + .22, z + .12, 7, c, .1)
def bar(k):
    with k.mode(ghost=True): k.box(0, .9, .436, 1.28, .025, .012, M('#c99aff', emit=2.8, kind=ON), only='f', dens=.1)
    k.light('small', 0, .8, .75, 11, '#a864ff', .3)
    k.box(0, 0, .22, 1.3, .98, .42, M('#5a2f1c', 'wood', .5), .015, g=2); k.box(0, .98, .22, 1.36, .035, .48, M('#23262a', 'marble', .8), .01, g=2); r = k.r
    for i in range(9): k.lathe(-.54 + i * .13, 1.015, .14 + .06 * (i % 2), [(.034, 0), (.036, .14), (.014, .2), (.013, .27), (.016, .28)], M(('#3f6f4a', '#8a3a2a', '#c8923a', '#2f4a60', '#dfe8ea')[i % 5], gloss=.95), 9, .3)
    [k.lathe(-.3 + i * .12, 1.015, .34, [(.03, 0), (.005, .008), (.005, .07), (.035, .1), (.032, .15)], M('#cfe0e6', gloss=1.), 9, .2) for i in range(4)]; k.solid(0, .22, 1.36, .48, 1.1)
def topiary(k, x, z): k.box(x, -.12, z, .46, .42, .46, M('#e6e1d8', 'marble', .4), .02, dens=.5); k.cyl(x, .3, z, .03, .3, M('#5a4630'), n=6, dens=.3); k.ball(x, .85, z, .32, M('#33582f', 'grass', .1), 14, 10, dens=.5); k.ball(x, 1.32, z, .21, M('#3f6a38', 'grass', .1), 12, 8, dens=.5)
