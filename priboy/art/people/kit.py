"""Общие функции мастерской персонажей. Запуск этапов описан в art/README.md.

Основа тел — набор Human Base Meshes от Blender Studio (лицензия CC0).
Оси: здесь как в Blender (лицо смотрит в −y, z вверх), в игру уходит (x, z, −y).
"""
import bpy, os, sys, math, json, time
import numpy as np
from mathutils import Vector, Matrix, kdtree, bvhtree

ROOT = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('PRIBOY_WORK', '/tmp/priboy-art')
SRC = os.environ.get('PRIBOY_HBM', WORK + '/human_base_meshes_bundle.blend')
os.makedirs(WORK, exist_ok=True)

BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'fingL', 'tipL', 'thumbL', 'fingR', 'tipR', 'thumbR']
PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15, 7, 17, 7, 10, 20, 10]
BI = {n: i for i, n in enumerate(BONES)}
HEIGHT = {'m': 1.80, 'f': 1.70}

def log(*a): print(*a, flush=True)
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mesh_arrays(m):
    n = len(m.vertices); v = np.empty(n * 3, 'f'); m.attributes['position'].data.foreach_get('vector', v)
    li = np.empty(len(m.loops), 'i'); m.loops.foreach_get('vertex_index', li)
    st = np.empty(len(m.polygons), 'i'); m.polygons.foreach_get('loop_start', st)
    ct = np.empty(len(m.polygons), 'i'); m.polygons.foreach_get('loop_total', ct)
    return v.reshape(-1, 3), li, st, ct
def loop_uv(m, name=None):
    l = m.uv_layers[name] if name else m.uv_layers.active; uv = np.empty(len(m.loops) * 2, 'f'); l.data.foreach_get('uv', uv); return uv.reshape(-1, 2)
def poly_attr(m, name): a = np.empty(len(m.polygons), 'i'); m.attributes[name].data.foreach_get('value', a); return a

def new_mesh(name, v, faces, uv=None, smooth=True):
    """faces — список кортежей или массив (n,k); uv — по углам граней."""
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(int(i) for i in f) for f in faces]); m.update()
    if uv is not None: l = m.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, 'f').ravel())
    if smooth: m.shade_smooth()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def active(o):
    bpy.context.view_layer.update()
    for x in bpy.context.view_layer.objects:
        if x: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def drop(*objs):
    for o in objs:
        m = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if isinstance(m, bpy.types.Mesh) and m.users == 0: bpy.data.meshes.remove(m)
def evaluated(o):
    """Копия сетки со всеми модификаторами."""
    d = bpy.context.evaluated_depsgraph_get(); return bpy.data.meshes.new_from_object(o.evaluated_get(d), preserve_all_data_layers=True, depsgraph=d)
def faces_of(li, st, ct): return [tuple(li[s:s + c]) for s, c in zip(st, ct)]
def tris(faces):
    out = []
    for f in faces:
        for i in range(1, len(f) - 1): out.append((f[0], f[i], f[i + 1]))
    return np.array(out, 'i')
def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def studio(center, dist=3.0, h=1.0, lens=70, size=(500, 700), samples=16, bg=(0.5, 0.58, 0.63)):
    sc = bpy.context.scene
    if 'cam' not in bpy.data.objects:
        for n, p, e, s in (('key', (1.8, -2.6, 2.9), 190, 1.6), ('fill', (-2.6, -1.6, 1.8), 60, 2.4), ('rim', (0.6, 2.8, 2.6), 160, 1.4)):
            l = bpy.data.objects.new(n, bpy.data.lights.new(n, 'AREA')); l.data.energy = e; l.data.size = s; l['off'] = p; sc.collection.objects.link(l)
        sc.collection.objects.link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = bpy.data.objects['cam']
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
        sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    sc.cycles.samples = samples; sc.render.resolution_x, sc.render.resolution_y = size
    c = Vector(center)
    for n in ('key', 'fill', 'rim'): l = bpy.data.objects[n]; l.location = c + Vector(l['off']) - Vector((0, 0, 1)); l.rotation_euler = (c - l.location).to_track_quat('-Z', 'Y').to_euler()
    return c
def shoot(path, center, angle=20, dist=3.0, up=0.15, lens=70, size=(500, 700), samples=16):
    c = studio(center, lens=lens, size=size, samples=samples); cam = bpy.data.objects['cam']; a = math.radians(angle); cam.data.lens = lens
    cam.location = c + Vector((math.sin(a) * dist, -math.cos(a) * dist, up)); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def flat(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def paint(o, mat): o.data.materials.clear(); o.data.materials.append(mat)
