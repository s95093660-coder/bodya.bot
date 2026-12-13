# Шумы и музыка «Линии Тук-Тук» → sfx.wav и music.wav (48 кГц, стерео). Всё синтезируется.
# python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000; DUR = 73.0
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(11)

def buf(): return np.zeros((int(SR * (DUR + 1)), 2))
def put(o, x, t, g=1.0, pan=0.0):
    i = int(t * SR); x = x[:max(0, len(o) - i)]
    o[i:i + len(x), 0] += x * g * ((1 - pan) / 2) ** 0.5 * 1.41
    o[i:i + len(x), 1] += x * g * ((1 + pan) / 2) ** 0.5 * 1.41
def tt(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def env_ad(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * d)

# ---------- эффекты ----------
def saw_stroke(d=0.22, f=3200):
    t = tt(d); e = np.sin(np.pi * t / d) ** 0.7
    rasp = band(noise(d), 1500, 7500) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 180 * t)))
    return norm(rasp * e + np.sin(2 * np.pi * f * t) * e * 0.08)
def chug(d=0.25):
    t = tt(d); return norm(band(noise(d), 80, 1800) * env_ad(t, 0.01, 18) + np.sin(2 * np.pi * 55 * t) * np.exp(-t * 20) * 0.6)
def whistle(d=1.4, f=(523, 659, 784)):
    t = tt(d); e = np.minimum(1, t * 8) * np.minimum(1, (d - t) * 5); v = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
    x = sum(np.sin(2 * np.pi * fr * v * t) + 0.3 * np.sin(4 * np.pi * fr * v * t) for fr in f)
    return norm(x * e + band(noise(d), 1500, 6000) * e * 0.4)
def rumble(d, lo=30, hi=400):
    return norm(band(noise(d), lo, hi))
def clack(d=0.16, f=1100):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * 55 * m ** 0.3) for m, a in [(1, 1), (1.9, .6), (3.1, .35)])
    return norm(x * 0.5 + band(noise(d), 400, 5000) * np.exp(-t * 70) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 40) * 1.4)
def tuktuk(): # «та-так» колёсной пары на стыке
    x = np.zeros(int(0.3 * SR)); a = clack(); b = clack(f=950); x[:len(a)] += a; i = int(0.11 * SR); x[i:i + len(b)] += b * 0.85; return x
def ping(f0=2400, d=0.8, k=6):
    t = tt(d); return norm(sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * k * m ** 0.5) for m, a in [(1, 1), (2.76, .5), (5.4, .25)]))
def whoosh(d=0.5, lo=300, hi=3000):
    t = tt(d); e = np.sin(np.pi * t / d) ** 2; return norm(band(noise(d), lo, hi) * e)
def step(d=0.14, grit=1.0):
    t = tt(d); return norm(band(noise(d), 200, 6000) * np.exp(-t * 35) * grit + np.sin(2 * np.pi * 80 * t) * np.exp(-t * 40) * 0.5)
def hiss(d=1.5):
    t = tt(d); e = np.minimum(1, t * 10) * np.minimum(1, (d - t) * 3); return norm(band(noise(d), 2500, 10000) * e)
def boil(d=1.2):  # комичный «буль-буль» закипания
    x = np.zeros(int(d * SR))
    for k in range(int(d * 14)):
        f = 300 + rng.random() * 500; dd = 0.07; t = tt(dd); b = np.sin(2 * np.pi * np.cumsum(f * (1 + t * 6)) / SR) * np.sin(np.pi * t / dd); i = int(rng.random() * (d - dd) * SR); x[i:i + len(b)] += b * (0.4 + k / (d * 14))
    return norm(x)
def creak(d=1.5, f0=90):  # скрип/стон металла
    t = tt(d); f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 0.7 * t) + 0.1 * np.sin(2 * np.pi * 3.1 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.4 + np.sin(ph * 2.01) * 0.5 + np.sin(ph * 3.7) * 0.3; x = band(x, 60, 2500)
    e = np.sin(np.pi * t / d) ** 0.8 * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t)); return norm(x * e)
def screech(d=1.6, f0=2200):
    t = tt(d); f = f0 + 400 * np.sin(2 * np.pi * 2.3 * t) + rng.standard_normal(len(t)).cumsum() * 0.02; ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.5 * np.sin(1.5 * ph) + band(noise(d), 2000, 8000) * 0.5; e = np.minimum(1, t * 6) * np.minimum(1, (d - t) * 4); return norm(x * e)
def crackle(d=2.0, rate=40):
    x = np.zeros(int(d * SR))
    for k in range(int(d * rate)): c = band(noise(0.012), 2000, 9000) * np.exp(-tt(0.012) * 300); i = int(rng.random() * (d - 0.02) * SR); x[i:i + len(c)] += c * (0.3 + rng.random())
    return norm(x)
def boom(d=4.0):
    t = tt(d); x = np.sin(2 * np.pi * (45 * t + 60 * (1 - np.exp(-t * 6)) / 6)) * np.exp(-t * 1.6)
    return norm(x * 1.2 + band(noise(d), 30, 1500) * np.exp(-t * 1.4) + band(noise(d), 1500, 8000) * np.exp(-t * 4) * 0.4 + crackle(d, 25) * np.exp(-t * 0.8) * 0.3)
def crash(d=1.8):
    t = tt(d); x = sum(band(noise(d), 300 + k * 700, 900 + k * 900) * np.exp(-t * (3 + k)) for k in range(5))
    return norm(x + np.sin(2 * np.pi * 60 * t) * np.exp(-t * 6) * 2)
def clink(f=3200):
    t = tt(0.5); return norm(np.sin(2 * np.pi * f * t) * np.exp(-t * 12) + 0.6 * np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t * 18))
def rustle(d=0.6):
    t = tt(d); return norm(band(noise(d), 1500, 9000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * t))) * np.sin(np.pi * t / d))
def wind(d):
    t = tt(d); return norm(band(noise(d), 120, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t) ** 2))
def cicadas(d):
    t = tt(d); x = np.sin(2 * np.pi * 4800 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t)); return norm(x + band(noise(d), 4000, 7000) * 0.3)
def murmur(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 18)):
        dd = 0.15 + rng.random() * 0.3; t = tt(dd); f = 140 + rng.random() * 120; v = np.sin(2 * np.pi * f * t) * (1 + 0.6 * np.sin(2 * np.pi * f * 2 * t)); v = band(v + band(noise(dd), 300, 2500) * 0.3, 150, 2500) * np.sin(np.pi * t / dd)
        i = int(rng.random() * (d - dd) * SR); x[i:i + len(v)] += v
    return norm(x)
def sparkle():
    x = np.zeros(int(0.8 * SR))
    for k, f in enumerate([2093, 2637, 3136, 4186]): p = ping(f, 0.5, 9); i = int(k * 0.06 * SR); x[i:i + len(p)] += p * 0.6
    return norm(x)
def boing(d=0.5):
    t = tt(d); f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5))

def sfx():
    o = buf()
    # 1. пила
    for k in range(9): put(o, saw_stroke(), 0.05 + k * 0.245, 0.45, -0.3)
    # поезд вдалеке → проносится
    t = tt(5.0); put(o, rumble(5.0) * np.minimum(1, t / 4) ** 2, 0.0, 0.25)
    for k in range(30): put(o, chug(), 0.2 + k * 0.16, 0.05 + 0.25 * (k / 30) ** 2)
    put(o, whistle(1.2), 1.4, 0.14, 0.2)
    for k in range(4): put(o, step(), 3.35 + k * 0.22, 0.25, 0.2)
    put(o, whoosh(0.9, 80, 2500), 4.3, 0.9, -0.3); put(o, rumble(0.9, 30, 300), 4.3, 0.7)
    for k in range(5): put(o, tuktuk(), 4.35 + k * 0.17, 0.35, -0.2)
    put(o, whoosh(0.35, 800, 6000), 4.75, 0.6)
    # пропасть: ветер, кран, молотки
    put(o, wind(5.8), 5.0, 0.3)
    for k in range(7): put(o, clink(1400 + rng.random() * 600), 5.4 + k * 0.42, 0.18, rng.random() - 0.5)
    put(o, creak(1.0, 70), 6.2, 0.15)
    put(o, whoosh(1.3, 100, 2500), 9.5, 0.8)
    put(o, whoosh(1.0, 300, 5000), 10.8, 0.6)
    # вокзал
    put(o, murmur(2.0) * 0.5, 11.9, 0.3); put(o, sparkle(), 12.95, 0.35, 0.3)
    put(o, wind(2.3), 13.9, 0.25)
    for k in range(3): put(o, step(grit=1.2), 16.3 + k * 0.38, 0.3)
    # закипание
    put(o, boil(1.2), 19.7, 0.35); put(o, hiss(3.0), 20.2, 0.18, 0.4); put(o, whistle(0.6, (1400, 1750)), 20.25, 0.08)
    put(o, whoosh(0.8, 200, 2000), 23.9, 0.35)
    # соперники: кран, рельс ложится, ровный стык
    put(o, creak(1.4, 120), 25.4, 0.15); put(o, clank := clack(0.4, 700), 26.6, 0.45)
    for k in range(6): put(o, clink(1800 + k * 120), 25.5 + k * 0.25, 0.1, -0.3)
    put(o, ping(2800, 0.7, 7), 27.4, 0.2)
    for k in range(3): put(o, step(), 28.5 + k * 0.42, 0.2)
    # бесшумный поезд: мягкий свист воздуха
    put(o, whoosh(1.0, 200, 1500), 29.65, 0.4)
    put(o, clink(4200), 31.0, 0.3, 0.2)
    # тук-тук
    for k in range(2): put(o, tuktuk(), 31.95 + k * 0.5, 0.8, -0.2)
    put(o, rumble(2.4, 40, 500), 31.8, 0.25)
    for k in range(5): put(o, tuktuk(), 32.62 + k / 2.6, 0.75, 0.1)
    # газета, вокзал, люди
    put(o, rustle(0.6), 34.25, 0.35); put(o, murmur(4.6) * 0.6, 34.2, 0.25)
    for k in range(8): put(o, step(grit=0.6), 36.7 + k * 0.27, 0.15, rng.random() - 0.5)
    # жара
    put(o, cicadas(13.0) * np.minimum(1, tt(13.0) / 1.5), 38.8, 0.06)
    put(o, creak(2.0, 60), 40.4, 0.12)
    put(o, clink(3600), 43.7, 0.45); put(o, clink(2400), 43.78, 0.2)
    put(o, rustle(0.4), 44.85, 0.25); put(o, rustle(0.5), 45.6, 0.2)
    # стоны рельсов, искры
    put(o, creak(2.2, 70), 53.6, 0.35); put(o, creak(2.0, 95), 55.2, 0.4, 0.3)
    put(o, crackle(2.2, 50), 54.0, 0.25)
    put(o, creak(1.3, 80), 56.6, 0.2)
    put(o, whoosh(0.4, 500, 4000), 57.55, 0.5); put(o, boing(), 57.6, 0.3)
    put(o, hiss(1.6), 58.3, 0.15)
    put(o, boing(0.4), 59.4, 0.25)
    put(o, ping(1800, 1.4, 4), 61.72, 0.5); put(o, clack(0.3, 600), 61.72, 0.6)
    # закат, поезд, змея, падение, взрыв
    put(o, wind(9.5), 63.6, 0.25)
    for k in range(40): put(o, chug(), 63.7 + k * 0.17, 0.12 + 0.12 * min(1, k / 20))
    put(o, creak(2.2, 55), 66.0, 0.5); put(o, screech(1.8, 1900), 66.5, 0.18)
    put(o, whistle(1.0), 67.9, 0.2)
    put(o, screech(1.5, 2600), 69.25, 0.35); put(o, crash(1.8), 69.5, 0.6)
    put(o, whoosh(1.0, 80, 1200), 69.8, 0.5)
    put(o, boom(4.0), 70.6, 1.0)
    return o

# ---------- музыка: вестерн-кантри (банджо-перебор, контрабас, щётки), потом напряжение ----------
def ks(f, d, damp=0.996, bright=0.5):  # Karplus-Strong
    n = int(SR / f); b = rng.uniform(-1, 1, n) * (1 - bright) + np.sign(rng.uniform(-1, 1, n)) * bright; out = np.zeros(int(d * SR)); buf_ = b.copy()
    for i in range(len(out)): v = buf_[i % n]; out[i] = v; buf_[i % n] = damp * 0.5 * (v + buf_[(i + 1) % n])
    return out
CACHE = {}
def pluck(f, d=0.6, bright=0.7, damp=0.994):
    k = (round(f, 1), d, bright, damp)
    if k not in CACHE: CACHE[k] = ks(f, d, damp, bright)
    return CACHE[k]
def bassn(f, d=0.45):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env_ad(t, 0.005, 6)
def brush(d=0.12):
    t = tt(d); return band(noise(d), 2000, 9000) * np.exp(-t * 30)
def kick(d=0.25):
    t = tt(d); return np.sin(2 * np.pi * (50 * t + 70 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 14)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
def music():
    o = buf(); bpm = 112; b = 60 / bpm
    G, C_, D_, Em = [55, 59, 62, 67], [48, 52, 55, 60], [50, 54, 57, 62], [52, 55, 59, 64]
    prog = [G, G, C_, G, D_, D_, G, G, Em, C_, G, D_]
    end1 = 51.4
    # часть 1: перебор 8-ми, бас на 1 и 3, щётки на 2 и 4
    t0 = 0.0; bar = 0
    while t0 < end1:
        ch = prog[bar % len(prog)]
        pat = [0, 2, 1, 3, 0, 2, 1, 3]
        for k in range(8):
            tt_ = t0 + k * b / 2
            if tt_ >= end1: break
            f = NOTE(ch[pat[k]] + 12); put(o, pluck(f, 0.7, 0.75, 0.993) * (0.55 if k % 2 else 0.75), tt_, 0.22, 0.35)
        for k, off in [(0, 0), (2, 0)]:
            tt_ = t0 + k * b
            if tt_ < end1: put(o, bassn(NOTE(ch[0] - 12 if k == 0 else ch[2] - 24)), tt_, 0.5, -0.1); put(o, kick(), tt_, 0.25)
        for k in [1, 3]:
            tt_ = t0 + k * b
            if tt_ < end1: put(o, brush(), tt_, 0.18, 0.2)
        # мелодия-«свисток» кое-где
        if bar % 4 == 3:
            for k, m in enumerate([ch[3] + 12, ch[2] + 12, ch[1] + 12]):
                tm = t0 + (1 + k) * b
                if tm < end1: tq = tt(b * 0.9); put(o, np.sin(2 * np.pi * NOTE(m) * tq) * env_ad(tq, 0.03, 3) * (1 + 0.01 * np.sin(2 * np.pi * 6 * tq)), tm, 0.07, -0.3)
        t0 += 4 * b; bar += 1
    # провал в паузе-ударе «Тук-тук» не нужен; в части лета — тише (жара)
    # часть 2: напряжение 51.4–70.6 — минорный гул, пульс, нарастание
    d2 = 70.6 - end1; t = tt(d2)
    drone = sum(np.sin(2 * np.pi * NOTE(m) * t * (1 + 0.002 * np.sin(2 * np.pi * 0.3 * t + m))) for m in [40, 47, 52, 55])
    trem = band(noise(d2), 200, 1200) * 0.15
    rise = (t / d2) ** 1.6
    put(o, norm(drone + trem) * np.minimum(1, t / 1.5) * (0.35 + 0.65 * rise), end1, 0.22)
    for k in range(int(d2 / (b * 2))): tk = end1 + k * b * 2; put(o, kick(0.3), tk, 0.25 + 0.35 * (k * b * 2 / d2)); put(o, kick(0.25), tk + 0.22, 0.12 + 0.2 * (k * b * 2 / d2))
    for k in range(int(d2 / (b / 2))):
        tk = end1 + k * b / 2
        if tk > 63.6: put(o, pluck(NOTE([64, 67, 71, 67][k % 4]), 0.4, 0.8, 0.99), tk, 0.1 + 0.1 * (tk - 63.6) / 7, 0.3)
    # подъём перед падением
    tq = tt(1.3); put(o, norm(band(noise(1.3), 300, 6000)) * (tq / 1.3) ** 3, 68.2, 0.25)
    return o

def save(o, path):
    o = np.clip(o[:int(DUR * SR)], -1, 1)
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
s = sfx(); s /= np.abs(s).max() + 1e-9; save(s * 0.9, f'{OUT}/sfx.wav')
m = music(); m /= np.abs(m).max() + 1e-9; save(m * 0.9, f'{OUT}/music.wav')
print('ok')
