"""Этап А. Тела: общая сетка для мужчины и женщины, суставы, веса костей."""
from kit import *

clear()
with bpy.data.libraries.load(SRC) as (a, b): b.objects = ['GEO-body_male_realistic', 'GEO-body_female_realistic', 'GEO-body_male_realistic.eye.L', 'GEO-body_female_realistic.eye.L', 'GEO-body_male_realistic.eye.R', 'GEO-body_female_realistic.eye.R']
O = {o.name: o for o in b.objects}
src = {'m': O['GEO-body_male_realistic'], 'f': O['GEO-body_female_realistic']}; eye = {k: (O[f'GEO-body_{n}_realistic.eye.L'], O[f'GEO-body_{n}_realistic.eye.R']) for k, n in (('m', 'male'), ('f', 'female'))}
raw = {}
for k, o in src.items(): bpy.context.scene.collection.objects.link(o); raw[k] = (*mesh_arrays(o.data), loop_uv(o.data), poly_attr(o.data, '.sculpt_face_set'))
vm, lm, sm, cm, um, fsm = raw['m']; vf, lf, sf, cf, uf, fsf = raw['f']
# женские вершины в порядке мужской сетки: развёртки одинаковые, ищем ближайшую точку развёртки
t = kdtree.KDTree(len(uf)); [t.insert((u[0], u[1], 0), i) for i, u in enumerate(uf)]; t.balance()
vote = np.full(len(vm), -1, 'i'); err = np.full(len(vm), 9.0)
for i, u in enumerate(um):
    _, j, d = t.find((u[0], u[1], 0))
    if d < err[lm[i]]: err[lm[i]] = d; vote[lm[i]] = lf[j]
log('соответствие по развёртке: худшее', err.max().round(4), 'повторов', len(vote) - len(np.unique(vote)))
F = faces_of(lm, sm, cm)

def hires(o, level):
    for q in o.modifiers:
        if q.type == 'MULTIRES': q.levels = level; q.render_levels = level
    bpy.context.view_layer.update(); m = evaluated(o); v, li, st, ct = mesh_arrays(m); f = faces_of(li, st, ct); bpy.data.meshes.remove(m); return v, f
out = {'faces4': np.array([f if len(f) == 4 else (*f, -1) for f in F], 'i'), 'fset': fsm, 'uv': um, 'li': lm, 'st': sm, 'ct': cm, 'vote': vote}
for k, o in src.items():
    base = vm if k == 'm' else vf[vote]
    hv, hf = hires(o, 2); bvh = bvhtree.BVHTree.FromPolygons([tuple(p) for p in hv], hf)
    snap = np.array([bvh.find_nearest(Vector(p))[0][:] for p in base], 'f'); s = HEIGHT[k] / (hv[:, 2].max() - hv[:, 2].min()); z0 = hv[:, 2].min()
    log(k, 'сдвиг на подробную поверхность, мм:', (np.linalg.norm(snap - base, axis=1).mean() * 1000).round(2), 'масштаб', round(float(s), 4))
    fix = lambda p: (np.asarray(p, 'f') - np.array([0, 0, z0], 'f')) * s
    out['v_' + k] = fix(snap); a, b_ = eye[k]; e = fix(np.array([(a.location.x - b_.location.x) / 2, a.location.y, a.location.z])); R = 0.0141 * s
    # глазное яблоко чуть утоплено, чтобы веки прикрывали его край
    hv2 = fix(hv); tr = bvhtree.BVHTree.FromPolygons([tuple(p) for p in hv2], hf); g = []
    for dx in np.arange(-0.012, 0.0121, 0.001):
        for dz in np.arange(-0.012, 0.0121, 0.001):
            d = R * R - dx * dx - dz * dz
            if d <= 0: continue
            h = tr.ray_cast(Vector((float(e[0] + dx), -1, float(e[2] + dz))), Vector((0, 1, 0)))[0]; q = (e[1] - math.sqrt(d)) - h[1]
            if -0.006 < q < 0.003: g.append(q)
    sh = max(0.0, 0.0002 - float(np.percentile(g, 6))); e[1] += sh; log(k, 'глаз', e.round(4), 'утоплен на, мм', round(sh * 1000, 2)); out['eye_' + k] = e; out['eyeR_' + k] = np.float32(R)
np.savez(WORK + '/base0.npz', **out); log('готово', len(F))
