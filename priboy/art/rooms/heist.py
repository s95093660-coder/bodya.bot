"""Мастерская ночных комнат: собирает план, считает для него свет в Cycles и упаковывает в файл для игры.

    python heist.py view  <план> <картинка.png> [состояние] [ширина высота проб] [x z расстояние]   # пробный рендер игровой камерой
    python heist.py bake  <план> <папка для карт> [проб]                                       # карты света: луна, малые огни, люстры
    python heist.py pack_all <папка с картами> <папка игры>                                   # сетки, карты, сведения о комнатах
    python heist.py icons <итог.webp> [проб]                                                   # картинки добычи для сумки
Состояния: moon — луна и небо в окнах, small — ночники, угли, неон, lamp — включённые люстры.
"""
import json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plans
from plans import MOON
from shape import FLAME, LAMP, ON, SCREEN, TILES, Kit, pack
PLANS = ['dacha', 'shop', 'cottage']; STATES = ['moon', 'small', 'lamp']; AZ, PITCH, FOV = math.pi / 4, math.radians(54), math.radians(28)
TO_CAM = np.array([math.sin(AZ) * math.cos(PITCH), math.sin(PITCH), math.cos(AZ) * math.cos(PITCH)])
bl = lambda P: np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)   # оси игры → оси Blender


def merge(ch):
    """Один массив из лоскутов."""
    o = 0; P, N, S, U, F, T = [], [], [], [], [], []
    for i, c in enumerate(ch): P.append(c.P); N.append(c.N); S.append(c.S); U.append(c.U); F.append(c.F + o); T.append(np.full(len(c.F), i)); o += len(c.P)
    return [np.concatenate(a) for a in (P, N, S, U, F, T)]


def scene():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_adaptive_sampling = True; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 6; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; return bpy, sc


def obj(bpy, name, ch, mats, luv=None):
    P, N, S, U, F, T = merge(ch); me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', bl(P).astype('f4').ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, 'i4')); me.polygons.foreach_set('loop_total', np.full(len(F), 3, 'i4'))
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', (U[F.ravel()] * (1, -1)).astype('f4').ravel()); vi = np.concatenate([np.full(len(c.P), i) for i, c in enumerate(ch)])
    if luv is not None: l = me.uv_layers.new(name='light'); l.data.foreach_set('uv', luv[F.ravel()].astype('f4').ravel())
    col = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); C = np.array([(*c.m.c, 1) for c in ch])[vi]; col.data.foreach_set('color', C.astype('f4').ravel())
    for a, g in (('gloss', lambda c: c.m.gloss), ('emit', lambda c: c.m.emit), ('kind', lambda c: c.m.kind), ('metal', lambda c: c.m.metal)): q = me.attributes.new(a, 'FLOAT', 'POINT'); q.data.foreach_set('value', np.array([g(c) for c in ch], 'f4')[vi])
    ids = sorted({c.m.tile for c in ch}); [me.materials.append(mats[i]) for i in ids]; me.polygons.foreach_set('material_index', np.array([ids.index(ch[t].m.tile) for t in T], 'i4')); me.update(); me.normals_split_custom_set_from_vertices(bl(N).astype('f4')); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def materials(bpy, sheet, state):
    """Материал на каждый рисунок: картинка из листа × цвет вершин."""
    im = bpy.data.images.load(sheet) if sheet else None; out = {}
    for i, n in enumerate(TILES):
        m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; A = lambda s, x: (lambda q: (setattr(q, 'attribute_name', s), q)[1])(t.nodes.new('ShaderNodeAttribute')).outputs[x]; L = t.links.new; c = A('col', 'Color')
        if im:
            uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; f = t.nodes.new('ShaderNodeVectorMath'); f.operation = 'FRACTION'; L(uv.outputs[0], f.inputs[0]); s = t.nodes.new('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; L(f.outputs[0], s.inputs[0]); s.inputs[1].default_value = (.2 * .996, .25 * .996, 0); s.inputs[2].default_value = ((i % 5 + .002) * .2, 1 - (i // 5 + 1 - .002) * .25, 0); x = t.nodes.new('ShaderNodeTexImage'); x.image = im; L(s.outputs[0], x.inputs[0]); q = t.nodes.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; L(x.outputs[0], q.inputs[0]); L(c, q.inputs[1]); z = t.nodes.new('ShaderNodeVectorMath'); z.operation = 'SCALE'; L(q.outputs[0], z.inputs[0]); z.inputs[3].default_value = 1 / .30; L(z.outputs[0], b.inputs['Base Color'])
        else: L(c, b.inputs['Base Color'])
        r = t.nodes.new('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; L(A('gloss', 'Fac'), r.inputs[0]); r.inputs[1].default_value = -.75; r.inputs[2].default_value = .92; L(r.outputs[0], b.inputs['Roughness']); L(A('metal', 'Fac'), b.inputs['Metallic']); L(c, b.inputs['Emission Color'])
        k = t.nodes.new('ShaderNodeMath'); k.operation = 'COMPARE'; L(A('kind', 'Fac'), k.inputs[0]); k.inputs[1].default_value = LAMP; k.inputs[2].default_value = .1; e = t.nodes.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'; L(k.outputs[0], e.inputs[0]); e.inputs[1].default_value = 0 if 'lamp' in state else -1; e.inputs[2].default_value = 1; g = t.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; L(A('emit', 'Fac'), g.inputs[0]); L(e.outputs[0], g.inputs[1]); L(g.outputs[0], b.inputs['Emission Strength']); out[i] = m
    return out


def lights(bpy, h, states, tint=True):
    from mathutils import Matrix, Vector
    def aim(o, d): o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(d).to_track_quat('-Z', 'Y')
    for i, q in enumerate(h.lights):
        if q['state'] not in states: continue
        l = bpy.data.lights.new(f'l{i}', q['kind']); o = bpy.data.objects.new(f'l{i}', l); bpy.context.scene.collection.objects.link(o); o.location = bl(np.array(q['p'])); m = max(q['c']); l.color = [c / m for c in q['c']] if q['state'] != 'moon' or tint else (1, 1, 1); l.energy = q['power']
        if q['kind'] == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = q['size']; aim(o, bl(np.array(q['look'])))
        else: l.shadow_soft_size = q['r']
        o.visible_camera = False
    w = bpy.context.scene.world.node_tree.nodes['Background']
    if 'moon' in states:
        l = bpy.data.lights.new('moon', 'SUN'); l.energy = 4.2; l.angle = .02; l.color = (.72, .84, 1) if tint else (1, 1, 1); o = bpy.data.objects.new('moon', l); bpy.context.scene.collection.objects.link(o); aim(o, bl(-MOON)); w.inputs[0].default_value = (.5, .7, 1, 1) if tint else (1, 1, 1, 1); w.inputs[1].default_value = .22
    else: w.inputs[1].default_value = 0.


def camera(bpy, sc, x, z, D, size):
    from mathutils import Vector
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; t = np.array([x, .6, z]); o.location = bl(t + TO_CAM * D); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(bl(-TO_CAM)).to_track_quat('-Z', 'Y'); c.sensor_fit = 'VERTICAL'; c.angle = FOV; sc.render.resolution_x, sc.render.resolution_y = size


def view(name, out, state='moon,small', w=1500, h_=860, spp=48, x=0., z=.6, D=27.):
    bpy, sc = scene(); h = getattr(plans, name)(); st = state.split(','); mats = materials(bpy, os.environ.get('SHEET'), st)
    for n, f in (('main', lambda c: c.show and not c.ghost), ('ghost', lambda c: c.show and c.ghost), ('cap', lambda c: not c.show)):
        ch = [c for c in h.ch if f(c)]
        if not ch: continue
        o = obj(bpy, n, ch, mats)
        if n == 'ghost': o.visible_shadow = o.visible_diffuse = False
        if n == 'cap': o.visible_camera = o.visible_glossy = False
    if os.environ.get('LOOT', '1') == '1':
        try: import loot
        except ImportError: loot = None
        if loot: o = obj(bpy, 'loot', loot.scatter(h).ch, mats)
    lights(bpy, h, st); camera(bpy, sc, float(x), float(z), float(D), (int(w), int(h_))); sc.cycles.samples = int(spp); sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGB'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXP', '1.6')); sc.render.filepath = out; bpy.ops.render.render(write_still=True)


PROBE = np.array([(1, 1, 1), (-1, 1, -1), (1, -.35, -1), (-1, -.35, 1)], float); PROBE /= np.linalg.norm(PROBE, axis=1, keepdims=True); CELL, YARD = .25, 3.   # четыре стороны света для героев


def seen(c):
    """Какие треугольники лоскута бывают видны игровой камере."""
    if not c.show: return np.zeros(len(c.F), bool)
    a, b, d = c.P[c.F[:, 0]], c.P[c.F[:, 1]], c.P[c.F[:, 2]]; g = np.cross(b - a, d - a); L = np.linalg.norm(g, axis=1); q = (g / (L[:, None] + 1e-12)) @ TO_CAM; return q > (-.45 if L.sum() / 2 > .25 and len(c.F) <= 16 else -.16)


def lightmap(h, size=1024, pad=1):
    """Место каждого лоскута на карте света. Возвращает лоскуты, прямоугольники и масштаб (точек на метр)."""
    V = [(c, m) for c in h.ch for m in [seen(c)] if m.any()]; box = []; W, D = h.W + YARD * 2, h.D + YARD * 2; pr = (round(W / CELL), round(D / CELL))
    for c, m in V: s = c.S[np.unique(c.F[m])]; lo, hi = s.min(0), s.max(0); box.append((lo, np.maximum(hi - lo, 1e-4)))
    def rects(k): return [(max(1, round(b[1][0] * c.dens * k)), max(1, round(b[1][1] * c.dens * k))) for (c, _), b in zip(V, box)] + [pr] * 4
    lo, hi = 5., 120.
    for _ in range(12):
        k = (lo + hi) / 2
        if pack(rects(k), size, size, pad): lo = k
        else: hi = k
    R = rects(lo); at = pack(R, size, size, pad); return V, box, R, at, lo


def lit(h, name, spp, states=None, out=None, size=1024):
    """Считает карты света. Каждый лоскут кладётся на своё место; для героев — четыре сетки датчиков на высоте груди."""
    import bpy
    bpy, sc = scene(); V, box, R, at, k = lightmap(h, size); print(name, 'лоскутов', len(V), 'точек на метр', round(k, 1), 'заполнение', round(sum(a * b for a, b in R) / size ** 2, 2)); mean = tilemean(); lay = {}
    for i, (c, m) in enumerate(V): (lo, d), (w, q), (x, y) = box[i], R[i], at[i]; lay[id(c)] = (np.array([x, y]) + (c.S - lo) / d * (w, q)) / size
    mat = bpy.data.materials.new('b'); mat.use_nodes = True; t = mat.node_tree; t.nodes.clear(); A = t.nodes.new('ShaderNodeAttribute'); A.attribute_name = 'alb'; df = t.nodes.new('ShaderNodeBsdfDiffuse'); o_ = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(A.outputs[0], df.inputs[0]); t.links.new(df.outputs[0], o_.inputs[0]); im = bpy.data.images.new('L', size, size, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tx = t.nodes.new('ShaderNodeTexImage'); tx.image = im; t.nodes.active = tx
    def add(nm, ch):
        P, N, S, U, F, T = merge(ch); L = np.concatenate([lay.get(id(c), np.full((len(c.P), 2), -3.)) for c in ch]); me = bpy.data.meshes.new(nm); me.vertices.add(len(P)); me.vertices.foreach_set('co', bl(P).astype('f4').ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, 'i4')); me.polygons.foreach_set('loop_total', np.full(len(F), 3, 'i4')); l = me.uv_layers.new(name='light'); l.data.foreach_set('uv', (L[F.ravel()] * (1, -1) + (0, 1)).astype('f4').ravel())
        vi = np.concatenate([np.full(len(c.P), i) for i, c in enumerate(ch)]); C = np.array([(*np.minimum(np.array(c.m.c) * mean[c.m.tile], .82), 1) for c in ch])[vi]; q = me.color_attributes.new('alb', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', C.astype('f4').ravel()); me.materials.append(mat); me.update(); me.normals_split_custom_set_from_vertices(bl(N).astype('f4')); o = bpy.data.objects.new(nm, me); sc.collection.objects.link(o); return o
    hid = [c for c in h.ch if not c.show]; O = [add('main', [c for c in h.ch if c.show and not c.ghost]), add('ghost', [c for c in h.ch if c.show and c.ghost])]; O[1].visible_shadow = O[1].visible_diffuse = False; hide = add('hidden', hid) if hid else None
    # датчики: по клетке на каждую точку сетки, в четыре стороны; лучам они не мешают
    W, D = h.W + YARD * 2, h.D + YARD * 2; nx, nz = R[-1]; gx, gz = np.meshgrid((np.arange(nx) + .5) / nx * W - W / 2, (np.arange(nz) + .5) / nz * D - D / 2); from shape import Chart; pc = []
    for i, n in enumerate(PROBE):
        u = np.cross(n, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(u, n); C = np.stack([gx.ravel(), np.full(gx.size, 1.05), gz.ravel()], 1); e = .05; P = np.stack([C - u * e - v * e, C + u * e - v * e, C + u * e + v * e, C - u * e + v * e], 1).reshape(-1, 3); X, Y = np.meshgrid(np.arange(nx), np.arange(nz)); b = np.stack([X.ravel(), Y.ravel()], 1)[:, None] + np.array([(0, 0), (1, 0), (1, 1), (0, 1)]); q = np.arange(len(C))[:, None] * 4; F = np.concatenate([q + (0, 1, 2), q + (0, 2, 3)]); a, b2, d = P[F[0, 0]], P[F[0, 1]], P[F[0, 2]]
        if np.cross(b2 - a, d - a) @ n < 0: F = F[:, ::-1]
        c = Chart(P, np.repeat(n[None], len(P), 0), b.reshape(-1, 2), P[:, :2], F, plans.CAP); lay[id(c)] = (np.array(at[-4 + i]) + b.reshape(-1, 2)) / size; pc.append(c)
    p = add('probe', pc)
    for a in ('camera', 'diffuse', 'glossy', 'transmission', 'shadow', 'volume_scatter'): setattr(p, 'visible_' + a, False)
    O.append(p); sc.cycles.samples = int(spp); sc.cycles.use_adaptive_sampling = False; sc.render.bake.margin = 0; sc.render.bake.use_selected_to_active = False; res = {}
    for st in states or STATES:
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        lights(bpy, h, [st], False); [o.select_set(False) for o in bpy.data.objects]; [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True); a = np.empty(size * size * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[::-1]; res[st] = a.copy()
        if out: np.save(os.path.join(out, f'{name}-{st}.npy'), a.astype('f2'))
    return V, box, R, at, k, res


def tilemean():
    from PIL import Image
    a = (np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/assets/heist/tile-c.webp')).convert('RGB'), float) / 255) ** 2.2; S = a.shape[1] // 5; return [a[i // 5 * S:(i // 5 + 1) * S, i % 5 * S:(i % 5 + 1) * S].reshape(-1, 3).mean(0) / .30 for i in range(20)]


def bake(name, out, spp=64, states=None): os.makedirs(out, exist_ok=True); lit(getattr(plans, name)(), name, spp, states.split(',') if states else None, out)


def clean(a, ids, passes=3):
    """Убирает зерно: усредняет соседей одного лоскута, если они похожи по яркости."""
    a = a.copy(); H, W = ids.shape
    for p in range(passes):
        st = 1 << p; L = a.mean(-1); s = .10 * np.sqrt(L * .5 + 2e-4) / (p + 1) ** .5 + .05 * L; num = a.copy(); den = np.ones((H, W))
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                if not dx and not dy: continue
                oy, ox = dy * st, dx * st; ya, yb, xa, xb = max(0, -oy), min(H, H - oy), max(0, -ox), min(W, W - ox); I = np.s_[ya:yb, xa:xb]; J = np.s_[ya + oy:yb + oy, xa + ox:xb + ox]; w = (ids[I] == ids[J]) * np.exp(-((L[I] - L[J]) / s[I]) ** 2 * .5) * math.exp(-(dx * dx + dy * dy) / 4.); num[I] += a[J] * w[..., None]; den[I] += w
        a = num / den[..., None]
    return a


def sheet(name, maps, V, R, at, size, only=None):
    """Собирает готовую карту: заполняет края лоскутов, чистит зерно, сжимает яркость. Возвращает картинку и пределы яркости."""
    from scipy import ndimage
    ids = np.full((size, size), -1); hole = 0
    for i, ((w, q), (x, y)) in enumerate(zip(R, at)): ids[max(0, y - 1):y + q + 1, max(0, x - 1):x + w + 1] = i
    out, rng = [], []
    for st in STATES:
        a = np.load(os.path.join(maps, f'{name}-{st}.npy')).astype(float); ok = (a[..., 3] > .5) & (ids >= 0); a = np.maximum(a[..., :3], 0); bad = []
        for i, ((w, q), (x, y)) in enumerate(zip(R, at)):
            I = np.s_[max(0, y - 1):y + q + 1, max(0, x - 1):x + w + 1]; m = ok[I]
            if m.all(): continue
            if not m.any(): bad.append(i); continue
            j = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); a[I] = a[I][j[0], j[1]]
        hole = len(bad); C = np.array([c.P.mean(0) for c, _ in V]); good = np.setdiff1d(np.arange(len(V)), bad)
        for i in bad:
            if i >= len(V): continue
            j = good[np.argmin(((C[good] - C[i]) ** 2).sum(1))]; (w, q), (x, y) = R[j], at[j]; v = a[y:y + q, x:x + w].reshape(-1, 3).mean(0); (w, q), (x, y) = R[i], at[i]; a[max(0, y - 1):y + q + 1, max(0, x - 1):x + w + 1] = v
        a = clean(a, ids); a[ids < 0] = 0; big = np.concatenate([a[y:y + q, x:x + w].reshape(-1, 3).max(1) for (c, _), (w, q), (x, y) in zip(V, R, at)]); r = float(np.percentile(big[big > 1e-4], 99.6)); r = min(r, 6.) if st != 'moon' else 1.6
        if st == 'moon': a = a.mean(-1, keepdims=True).repeat(3, -1)
        rng.append(round(r, 3)); out.append(np.clip(a / r, 0, 1) ** (1 / 3))
    print(name, 'пустых лоскутов', hole, 'пределы', rng); return np.concatenate(out, 1), rng


KEYS = ('W', 'D', 'H', 'slots', 'nodes', 'wins', 'creaks', 'beams', 'cams')
def rnd(v, n=3): return round(float(v), n) if isinstance(v, (float, np.floating)) else {k: rnd(x, n) for k, x in v.items()} if isinstance(v, dict) else [rnd(x, n) for x in v] if isinstance(v, (list, tuple, np.ndarray)) else int(v) if isinstance(v, np.integer) else v


def geom(ch, unit, luv=None):
    """Байты сетки: место и свечение, рисунок, карта света, нормаль и номер рисунка, цвет и блеск, грани."""
    P, W, U, L, N, C, F = [], [], [], [], [], [], []; o = 0
    for c, m in ch:
        f = c.F[m]; u, inv = np.unique(f, return_inverse=True); n = len(u); P.append(c.P[u] * unit); e = 5 if c.flat else c.m.kind; W.append(np.full(n, e * 4096 + min(4095, round(c.m.emit * 100)))); q = c.U[u]; q = q - np.floor(q.min(0)) if np.ptp(c.U) > 1.0001 or c.m.tile not in (11, 19) else .003 + .994 * q; U.append(q * 1024); L.append(np.zeros((n, 2)) if luv is None else luv[id(c)][u] * 65535); N.append(np.c_[c.N[u] * 127, np.full(n, c.m.tile)]); g = round(c.m.gloss * 127) | (128 if c.m.metal else 0); C.append(np.tile([*(round(min(1, v) ** (1 / 2.2) * 255) for v in c.m.c), g], (n, 1))); F.append(inv.reshape(-1, 3) + o); o += n
    P, W, U, L, N, C, F = [np.concatenate(a) for a in (P, W, U, L, N, C, F)]; assert o < 65536, o; assert np.abs(P).max() < 32767 and np.abs(U).max() < 32767, (np.abs(P).max(), np.abs(U).max())
    b = np.c_[P, W].round().astype('<i2').tobytes() + U.round().astype('<i2').tobytes() + L.round().astype('<u2').tobytes() + N.round().astype('i1').tobytes() + C.astype('u1').tobytes() + F.astype('<u2').tobytes(); return b + b'\0' * (-len(b) % 4), o, len(F) * 3


def above(c):
    """Всё, кроме донышек: снизу вещи никто не увидит."""
    a, b, d = c.P[c.F[:, 0]], c.P[c.F[:, 1]], c.P[c.F[:, 2]]; g = np.cross(b - a, d - a); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-12; return (g[:, 1] > -.9) | (np.minimum(np.minimum(a, b), d)[:, 1] > .02)


def pack_all(maps, dst, size=1024, q=80):
    """Все планы и вещи — в один файл сеток и по карте света на план."""
    import loot
    from PIL import Image
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); import pak
    parts, body, head = [], [], []
    def put(nm, unit, r): b, n, i = r; parts.append(dict(id=nm, n=n, i=i, u=unit, o=sum(map(len, body)))); body.append(b)
    for name in PLANS:
        h = getattr(plans, name)(); V, box, R, at, k = lightmap(h, size); luv = {}
        for i, (c, m) in enumerate(V): (lo, d), (w, qq), (x, y) = box[i], R[i], at[i]; luv[id(c)] = np.clip((np.array([x, y]) + (c.S - lo) / d * (w, qq)) / size, 0, 1)
        o, part, j = 0, [], 0
        for c, m in V:   # куски не больше 65 тысяч вершин
            n = len(np.unique(c.F[m]))
            if o + n > 65000: put(f'{name}{j}', 2000, geom(part, 2000, luv)); part, o, j = [], 0, j + 1
            part.append((c, m)); o += n
        put(f'{name}{j}', 2000, geom(part, 2000, luv)); im, rng = sheet(name, maps, V, R, at, size); Image.fromarray((im * 255).round().astype('u1')).save(os.path.join(dst, f'light-{name}.webp'), quality=int(q), method=6)
        d = {a: getattr(h, a) for a in KEYS}; d.update(id=name, parts=j + 1, range=rng, probe=[[at[-4 + i][0], at[-4 + i][1]] for i in range(4)] + [list(R[-1]), YARD], solids=h.solids, rooms=[(n, a, b, c, e) for n, a, b, c, e, *_ in h.rooms], lights=[dict(s=l['state'], p=l['p'], c=l['c'], e=l['power']) for l in h.lights if l['state'] != 'moon']); head.append(d)
    for n in loot.PLACED:
        k = Kit(5); loot.make(k, n); put(n, 20000, geom([(c, m) for c in k.ch for m in [above(c)] if m.any()], 20000))
    H = json.dumps(rnd(dict(size=size, plans=head, parts=parts)), ensure_ascii=False, separators=(',', ':')).encode(); H += b' ' * (-len(H) % 4); raw = len(H).to_bytes(4, 'little') + H + b''.join(body); tmp = os.path.join(maps, 'rooms.bin'); open(tmp, 'wb').write(raw); pak.pak('rooms', tmp, os.path.join(dst, 'rooms.pak'))
    print('сетки', sum(p['i'] for p in parts) // 3, 'граней', {p['id']: (p['n'], p['i'] // 3) for p in parts if p['id'][-1].isdigit()}, len(raw), '→', os.path.getsize(os.path.join(dst, 'rooms.pak')), 'сведения', len(H)); [print(f, os.path.getsize(os.path.join(dst, f))) for f in sorted(os.listdir(dst))]


def icons(out, spp=96, px=176, cols=6):
    """Картинки вещей на прозрачном фоне одним листом: каждая рисуется отдельно, камера подгоняется по размеру."""
    px, cols = int(px), int(cols); import tempfile
    from PIL import Image
    import loot
    bpy, sc = scene(); from mathutils import Vector; mats = materials(bpy, os.environ.get('SHEET'), ['small', 'lamp']); sc.cycles.samples = int(spp); sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = .55; sc.render.image_settings.color_mode = 'RGBA'; px = int(px); sc.render.resolution_x = sc.render.resolution_y = px * 2
    w = sc.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.62, .74, 1, 1); w.inputs[1].default_value = .55; L = []
    for nm, p, e, size, c in (('key', (-1.2, 1.7, 1.5), 34, 1.1, (1, .93, .82)), ('rim', (1.4, 1.1, -1.5), 46, .8, (.45, .75, 1)), ('fill', (1.8, .5, 1.6), 9, 1.6, (1, .8, .7)), ('front', (.0, .9, 2.4), 7, 1.4, (1, 1, 1))): l = bpy.data.lights.new(nm, 'AREA'); l.size = size; l.color = c; o = bpy.data.objects.new(nm, l); sc.collection.objects.link(o); L.append((o, p, e, size)); o.rotation_mode = 'QUATERNION'
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.angle = math.radians(24); co.rotation_mode = 'QUATERNION'; names = os.environ['NAMES'].split(',') if 'NAMES' in os.environ else loot.ITEMS; rows = math.ceil(len(names) / cols); sheet = Image.new('RGBA', (cols * px, rows * px)); tmp = os.path.join(tempfile.gettempdir() if not os.environ.get('TMPX') else os.environ['TMPX'], 'icon.png'); only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
    for i, n in enumerate(names):
        if only and n not in only: continue
        k = Kit(5); loot.make(k, n); o = obj(bpy, n, k.ch, mats); P = np.concatenate([c.P for c in k.ch]); yaw, pit = VIEW.get(n, (.5, .42)); d = np.array([math.sin(yaw) * math.cos(pit), math.sin(pit), math.cos(yaw) * math.cos(pit)]); r = np.cross((0, 1, 0), d); r /= np.linalg.norm(r); u = np.cross(d, r); q = np.stack([P @ r, P @ u, P @ d], 1); lo, hi = q.min(0), q.max(0); c = (lo + hi) / 2; s = max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 1.1; C = r * c[0] + u * c[1] + d * c[2]; D = s / math.tan(cam.angle / 2) + (hi[2] - lo[2]) * .35
        co.location = bl(C + d * D); co.rotation_quaternion = Vector(bl(-d)).to_track_quat('-Z', 'Y'); cam.clip_start = D * .02
        for l, p, e, size in L: l.location = bl(C + (r * p[0] + u * p[1] + d * p[2]) * s * 1.5); l.data.size = size * s * 1.5; l.data.energy = e * (s * 1.5) ** 2; l.rotation_quaternion = Vector(bl(-(r * p[0] + u * p[1] + d * p[2]))).to_track_quat('-Z', 'Y')
        sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); sheet.paste(Image.open(tmp).convert('RGBA').resize((px, px), Image.LANCZOS), (i % cols * px, i // cols * px)); bpy.data.objects.remove(o)
    sheet.save(out, **({} if out.endswith('.png') else dict(quality=86, method=6)))
VIEW = dict(tv=(.45, .2), laptop=(.55, .5), tablet=(.4, .3), painting=(.4, .12), vase=(.35, .22), guitar=(.45, .1), coins=(.35, .95), silver=(.4, .75), jewel=(.45, .55), p_keys=(.3, .2), p_phone=(.5, .2), p_bank=(.5, .2), p_ring=(.35, .4), p_chain=(.25, 1.), p_watch=(.5, .4), watch=(.5, .4), p_buds=(.4, .6), p_fish=(.25, .35), p_ticket=(.25, .5), whale=(-.55, .3), phones=(.45, .4), cash=(.5, .6), gold=(.5, .55), till=(.55, .65), shoes=(.55, .5), t_picks=(.35, 1.), t_soles=(.3, .75), t_cover=(.35, .3), t_radio=(.45, .2), g_mask=(.35, .08), clock=(.4, .2), speaker=(.5, .2), coffee=(.55, .3), camera=(.5, .35), perfume=(.45, .4), console=(.5, .6))


if __name__ == '__main__': globals()[sys.argv[1]](*sys.argv[2:])
