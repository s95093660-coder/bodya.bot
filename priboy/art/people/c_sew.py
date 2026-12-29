"""Этап В. Пошив одной вещи: c_sew.py <имя>. Результат — подробная сетка с посадкой по физике ткани."""
import kit; kit.clear()
from sew import *
name = sys.argv[1]; b = M; H = b.H; t0 = time.time(); P = dict(
    #        низ    вырез рукав  запас  рукав+ граней жёсткость масса раздув вид
    tee=   (0.488, 0.004, 0.225, 0.010, 0.013, 6400, 0.30, 0.20, -0.035, 'loose'),
    shirt= (0.482, -0.006, 0.528, 0.013, 0.012, 8200, 0.55, 0.22, -0.045, 'cuff'),
    hoodie=(0.515, 0.0,   0.535, 0.022, 0.016, 8200, 0.80, 0.35, -0.10, 'rib'),
    jacket=(0.522, -0.008, 0.535, 0.026, 0.017, 8200, 2.20, 0.45, -0.085, 'rib'),
    suit=  (0.462, 0.0,   0.525, 0.020, 0.012, 8200, 5.00, 0.40, -0.012, 'suit'),
    puffer=(0.505, -0.012, 0.535, 0.034, 0.024, 8600, 2.0, 0.40, -0.05, 'puff'),
    jeans= (0.590, 0, 0.088, 0.006, 0.010, 7600, 1.2, 0.35, -0.06, 'pants'),
    pants= (0.592, 0, 0.088, 0.009, 0.016, 7600, 0.9, 0.28, -0.03, 'pants'),
    jogger=(0.590, 0, 0.085, 0.013, 0.016, 7600, 0.5, 0.26, -0.09, 'jog'),
    shorts=(0.590, 0, 0.500, 0.014, 0.022, 4200, 0.5, 0.24, -0.04, 'short'),
)[name]
hem, neck, slv, ease, ease2, nf, bend, mass, shrink, mode = P
top = mode in ('loose', 'cuff', 'rib', 'suit', 'puff')
if top:
    o = torso(b, hem, neck, slv + 0.03, 0.55, sub=0); nk = np.array(o['nk']); nn = np.array(o['nn'])
else:
    o = lower(b, hem, slv - 0.03, 0)
o = remesh(o, nf)
if top:
    pl = []
    for S in 'LR':
        a, e, h = axis_arm(b, S); L1 = np.linalg.norm(e - a); d = (e - a) / L1 if slv < L1 else (h - e) / np.linalg.norm(h - e); q = a + d * slv if slv < L1 else e + d * (slv - L1); sg = 1 if S == 'L' else -1; pl.append((q, d, lambda c, q=q, sg=sg: (c - Vector(q)).length < 0.13 and c.x * sg > 0.16))
    trim(o, pl)
else: trim(o, [((0, 0, slv), (0, 0, -1), lambda c: c.z < slv + 0.05)])
assert len(loops(o)) == (4 if top else 3), [len(x) for x in loops(o)]
v, f = get(o)
for L in loops(o): v = smooth_loop(v, L, 16, True)
put(o, v); rest = v.copy(); log(name, 'выкройка', len(v), 'краёв', [len(L) for L in loops(o)])
E = borders(o); fix = np.zeros(len(v)); fix[E] = 0.75; z = rest[:, 2]
if top:
    v2 = relax(o, 16, 0.5, fix); put(o, v2); n = normals(o); am = arm_mask(b, rest); nd = (rest - nk) @ nn; tl = np.where(rest[:, 0] > 0, arm_param(b, rest, 'L')[0], arm_param(b, rest, 'R')[0])
    off = ease + 0.012 * smoothstep(0.73 * H, 0.56 * H, z) * (1 - am) + am * ease2; off *= 1 - 0.55 * smoothstep(-0.05, 0.0, nd) * (1 - am); off *= 1 - (0.5 if mode == 'puff' else 0.2) * smoothstep(0.775 * H, 0.81 * H, z); v3 = v2 + n * off[:, None]; v4 = hang(b, v3, am < 0.5, 0.755 * H, hem * H - 0.01, 0.8 if mode != 'suit' else 0.55)
    pin = np.where((nd > -0.022) & (am < 0.4), 1.0, 0.0); fr = 34
    if mode in ('rib', 'puff'):
        cuff = am * smoothstep(slv - 0.062, slv - 0.040, tl); rib = (1 - am) * smoothstep(hem * H + 0.062, hem * H + 0.045, z); hold = np.maximum(cuff, rib); base = v2 + n * (0.011 if mode == 'rib' else 0.02); v4 = v4 * (1 - hold)[:, None] + base * hold[:, None]; pin = np.maximum(pin, hold)
    if mode == 'cuff': cuff = am * smoothstep(slv - 0.066, slv - 0.050, tl); base = v2 + n * 0.012; v4 = v4 * (1 - cuff)[:, None] + base * cuff[:, None]; pin = np.maximum(pin, cuff)
    if mode == 'suit':  # пиджак держит форму: плечи, грудь, лёгкая талия
        pad = smoothstep(0.76 * H, 0.80 * H, z) * smoothstep(0.10, 0.17, np.abs(rest[:, 0])) * smoothstep(0.26, 0.20, np.abs(rest[:, 0])); v4[:, 2] += pad * 0.008; v4[:, 0] += np.sign(v4[:, 0]) * pad * 0.006; sh = smoothstep(0.70 * H, 0.76 * H, z) * (1 - am) * 0.85; pin = np.maximum(pin, sh)
    v4 = relax(o, 5, 0.5, np.minimum(1, pin), v4)
else:
    waist = smoothstep(hem * H - 0.045, hem * H - 0.028, z); v2 = relax(o, 10, 0.5, fix); put(o, v2); n = normals(o); crotch = 0.475 * H; low = smoothstep(crotch, 0.1, z)
    if mode == 'short': low = smoothstep(crotch + 0.05, slv, z)
    off = ease + ease2 * low; off *= 1 - 0.65 * waist; v4 = v2 + n * off[:, None]; pin = waist.copy(); fr = 32
    # штанина висит от бедра и собирается складками у обуви
    for S, sg in (('L', 1), ('R', -1)):
        m = (np.sign(rest[:, 0]) == sg) & (z < crotch - 0.03); ax, ay = leg_axis(b, z, S); dx = v4[:, 0] - ax; dy = v4[:, 1] - ay; r = np.hypot(dx, dy); r0 = {'jeans': 0.067, 'pants': 0.073, 'jogger': 0.072, 'shorts': 0.103}[name] + 0.018 * smoothstep(0.35, 0.8, z)
        k = smoothstep(crotch - 0.03, crotch - 0.22, z) * (0.9 if mode != 'short' else 0.8); s = 1 + (np.maximum(r, r0) / np.maximum(r, 1e-6) - 1) * k; v4[m, 0] = (ax + dx * s)[m]; v4[m, 1] = (ay + dy * s)[m]
    if mode == 'pants': lo = 0.028 if name == 'jeans' else 0.034; q = v4[:, 2] - z; v4[:, 2] = np.where(z < 0.42, 0.42 - (0.42 - z) * (0.42 - lo) / (0.42 - slv), z) + q  # длина с запасом даёт залом над обувью
    if mode == 'jog': hold = smoothstep(slv + 0.055, slv + 0.038, z); base = v2 + n * 0.010; v4 = v4 * (1 - hold)[:, None] + base * hold[:, None]; pin = np.maximum(pin, hold)
    v4 = relax(o, 5, 0.5, np.minimum(1, pin), v4)
put(o, v4); col = body_object(b); cols = [col]
if not top:  # стопа в обуви шире голой: штанина ложится на неё, а не проваливается
    cv = b.v.copy(); ft = b.w[:, [BI['footL'], BI['footR']]].sum(1); nb = normals(col); cv += nb * (0.012 * ft)[:, None]; put(col, cv)
    g = smoothstep(0.13, 0.05, np.linalg.norm((cv - np.array([0, -0.045, 0.475 * H])) * [1, 0.8, 0.8], axis=1)); cv = relax(col, 90, 0.5, 1 - g, cv); cv[:, 1] += 0.024 * g * (cv[:, 1] < 0); put(col, cv)
if mode == 'puff':  # пуховик: поперечные валики, без расчёта ткани
    am = arm_mask(b, rest); step = 0.062; ph = np.where(am > 0.5, tl, z - hem * H - 0.05) / step; q = np.abs(np.sin(np.pi * ph)); puffk = (1 - np.maximum(pin, 0)); vs = v4 + n * ((q ** 0.55 - 0.55) * 0.021 * puffk)[:, None]; rng = np.random.default_rng(3); w = rng.normal(size=len(vs)); w = smooth_attr(o, w[:, None], 6)[:, 0]; vs += n * (w / w.std() * 0.0016 * puffk)[:, None]; vs = relax(o, 1, 0.4, None, vs)
else:
    vs = simulate(o, cols, pin, frames=fr, bend=bend, mass=mass, gap=0.0035, shrink=shrink, self_gap=0.004 if mode != 'suit' else 0.0, stiff=16 if mode != 'suit' else 40)
bad = np.linalg.norm(vs - v4, axis=1) > 0.16; vs[bad] = v4[bad]
for L in loops(o): vs = smooth_loop(vs, L, 5)
vs = relax(o, 1, 0.45, None, vs)
if not top:  # ровный перёд без лишней анатомии
    g = smoothstep(0.15, 0.06, np.linalg.norm((rest - np.array([0, -0.10, 0.49 * H])) * [1, 0.6, 0.9], axis=1)); vs = relax(o, 45, 0.5, 1 - g, vs)
_, _, co, no = SM.near(vs); d = ((vs - co) * no).sum(1); m = d < 0.0035
if not top: m &= g < 0.3
vs[m] = co[m] + no[m] * 0.0035; put(o, vs)
F4 = np.array([x if len(x) == 4 else (*x, -1) for x in f], 'i'); fem = to_female(vs, 0.004); _, _, co, no = SF.near(fem); d = ((fem - co) * no).sum(1); k = dict(tee=0.62, shirt=0.66, suit=0.62, hoodie=0.85, jacket=0.85, puffer=0.92, jeans=0.72, pants=0.75, jogger=0.85, shorts=0.8)[name]  # женская посадка ближе к фигуре
fem -= no * (np.maximum(d - 0.006, 0) * (1 - k))[:, None]; fem = relax(o, 3, 0.5, None, fem); np.savez(WORK + f'/g_{name}.npz', rest=rest, m=vs, f=fem, faces=F4); log(name, 'готово за', round(time.time() - t0, 1), 'с; сдвиг ткани, мм', (np.linalg.norm(vs - v4, axis=1).mean() * 1000).round(1), 'плохих', int(bad.sum()))
if '--shot' in sys.argv:
    out = os.environ.get('SHOTS', WORK); paint(o, flat('cloth', (0.30, 0.36, 0.44), 0.85)); paint(col, flat('skin', (0.55, 0.33, 0.24), 0.5)); o.data.shade_smooth(); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; c = (0, 0, 1.14) if top else (0, 0, 0.55)
    for i, a in enumerate((18, 180)): shoot(f'{out}/sew_{name}{i}.png', c, a, 2.4, 0.12, 70, (330, 420), 6)
