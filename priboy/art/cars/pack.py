"""Упаковка: половины кузовов, цельные детали, диски и карты мелких деталей → src/assets/cars."""
import pickle, shutil
from cars import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/assets/cars'); os.makedirs(OUT, exist_ok=True); UNIT = 4000   # 1 единица = 0,25 мм
blob = bytearray()
def put(a, dt):
    a = np.ascontiguousarray(np.asarray(a).astype(dt)); o = len(blob); blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return o
def oct16(n):
    n = np.asarray(n, float); n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); xy = n[:, :2].copy(); k = n[:, 2] < 0; xy[k] = (1 - np.abs(n[k][:, [1, 0]])) * np.where(n[k][:, :2] >= 0, 1, -1); return np.clip(np.round(xy * 32767), -32767, 32767)
def order(v, t, lab, n, ao):
    """Порядок граней и вершин, удобный видеокарте и сжатию; стёкла в конце."""
    late = np.isin(lab[t[:, 0]], [M['glass'], M['lens']]).astype(int); c = v[t].mean(1); k = np.lexsort((np.round(c[:, 2] * 12), lab[t[:, 0]], late)); t = t[k]; _, i = np.unique(t.ravel(), return_index=True); use = t.ravel()[np.sort(i)]; m = np.full(len(v), -1); m[use] = np.arange(len(use)); return v[use], m[t], lab[use], n[use], ao[use], int((late == 0).sum())
def mesh(v, t, lab, n, ao=None, unit_=UNIT, skin=None):
    """Одна сетка: положение, нормаль, материал (старший бит — брать карту деталей), затенение."""
    if len(t) == 0: return None
    ao = np.ones(len(v)) if ao is None else ao; sk = np.zeros(len(v), int) if skin is None else skin.astype(int); lab2 = lab + sk * 128; v, t, lab2, n, ao, solid = order(v, t, lab2 & 127, n, ao) if skin is None else _ordered(v, t, lab, n, ao, sk)
    rec = dict(n=len(v), i=len(t) * 3, s=solid * 3, o=put(np.round(v * unit_), '<i2')); put(oct16(n), '<i2'); put(lab2, 'u1'); put(np.clip(np.round(ao * 255), 0, 255), 'u1'); put(t.ravel(), '<u2'); return rec
def _ordered(v, t, lab, n, ao, sk):
    v2 = np.hstack([v, sk[:, None]]); a, b, c, d, e, f = order(v2, t, lab, n, ao); return a[:, :3], b, c + (a[:, 3] > .5).astype(int) * 128, d, e, f
if __name__ == '__main__':
    t0 = time.time(); ids = [i for i in ALL if os.path.exists(f'{WORK}/{i}.pkl')]; cars = {}
    for i in ids:
        P = pickle.load(open(f'{WORK}/{i}.pkl', 'rb')); C_ = dict(Ra=round(P['Ra'], 4), half=[mesh(*l[:5], skin=l[5]) for l in P['lods']]); C_['full'] = [mesh(*l[:5], skin=l[5]) for l in P.get('full', [])]; C_['parts'] = {k: [mesh(*l[:5], skin=l[5]) if len(l) == 6 else mesh(*l) for l in q] for k, q in P.get('parts', {}).items()}; C_.update(P.get('info', {})); cars[i] = C_; w = f'{WORK}/{i}.webp'; shutil.copy(w, f'{OUT}/{i}.webp') if os.path.exists(w) else 0
    R = pickle.load(open(f'{WORK}/rims.pkl', 'rb')); rims = {k: [mesh(*l, unit_=16000) for l in v] for k, v in R.items()}
    kit = {k: [mesh(*l) for l in v] for k, v in (pickle.load(open(f'{WORK}/kit.pkl', 'rb')) if os.path.exists(f'{WORK}/kit.pkl') else {}).items()}
    head = json.dumps(dict(unit=UNIT, mats=[[n, k, c] for n, k, c in MAT], cars=cars, rims=rims, kit=kit), separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4); raw = np.array([len(head)], '<u4').tobytes() + head + bytes(blob); open(OUT + '/cars.bin', 'wb').write(raw)
    import gzip; print('машин', len(ids), 'сетки', len(raw) // 1024, 'КБ, сжато', len(gzip.compress(raw)) // 1024, 'КБ', round(time.time() - t0, 1), 'с')
