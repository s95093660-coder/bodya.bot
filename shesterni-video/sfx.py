# Музыка и шумы «Сотая шестерёнка». python3 sfx.py <out_music.wav> <out_sfx.wav>
import numpy as np, wave, sys, math
SR = 48000; DUR = 51.82
rng = np.random.default_rng(11)
N = int(SR * DUR)
def T(s): return int(s * SR)
def add(buf, x, at, g=1.0, pan=0.0):
    i = T(at)
    if i < 0: x = x[-i:]; i = 0
    j = min(len(buf), i + len(x)); x = x[:j - i] * g
    buf[i:j, 0] += x * (1 - max(0, pan)); buf[i:j, 1] += x * (1 + min(0, pan))
def lpf(x, fc, hp=0):  # фильтр через БПФ с мягким спадом
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); H = 1 / (1 + (f / fc) ** 4)
    if hp: H *= 1 - 1 / (1 + (f / hp) ** 4)
    return np.fft.irfft(X * H, len(x))
def noise(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def save(path, buf):
    buf = np.clip(buf, -0.99, 0.99)
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype('<i2').tobytes())
def tt(n): return np.arange(n) / SR

# ---------- инструменты ----------
def marimba(f, g=0.2, d=0.6):
    n = T(d); t = tt(n); y = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 28) + 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)
    return y * np.minimum(1, t / 0.002) * g
def tuba(f, d=0.3, g=0.25):
    n = T(d); t = tt(n); ph = 2 * np.pi * f * t; y = sum(np.sin(h * ph) / h for h in range(1, 14))
    y = lpf(y, 420) * np.minimum(1, t / 0.015) * np.minimum(1, (d - t) / 0.04) * (0.7 + 0.3 * np.exp(-t * 6))
    return y * g
def pluck(f, g=0.15, d=0.35):
    n = T(d); t = tt(n); y = sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (8 + h * 4)) / h for h in range(1, 6)); return y * g * np.minimum(1, t / 0.002)
def hat(g=0.05): n = T(0.05); return noise(n, 6000, 14000) * np.exp(-tt(n) * 90) * g
def snare(g=0.15): n = T(0.18); t = tt(n); return (noise(n, 1500, 8000) * np.exp(-t * 25) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.5) * g
def kick(g=0.5): n = T(0.3); t = tt(n); f = 50 + 90 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10) * g
def pad(fs, d, g=0.06):
    n = T(d); t = tt(n); y = np.zeros(n)
    for f in fs:
        for dt in (0.997, 1.0, 1.004): ph = 2 * np.pi * f * dt * t; y += sum(np.sin(h * ph) / h for h in range(1, 8))
    y = lpf(y, 1600); return y / (np.abs(y).max() + 1e-9) * g * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.6)

mus = np.zeros((N, 2)); sfx = np.zeros((N, 2))
C = {'C': [60, 64, 67], 'F': [65, 69, 72], 'G': [67, 71, 74], 'Am': [69, 72, 76], 'Dm': [62, 65, 69]}
# ---------- A: озорная тема 3.6–20.0 (маримба + туба + хэт), 112 bpm ----------
b = 60 / 112
mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 77, 74]
prog = ['C', 'C', 'F', 'G', 'C', 'Am', 'F', 'G']
t0 = 3.62; k = 0; t = t0
while t < 19.9:
    bar = int((t - t0) / (4 * b)); ch = prog[bar % 8]; root = C[ch][0] - 24
    beat = k % 8  # восьмые
    if beat in (0, 4): add(mus, tuba(hz(root), 0.28, 0.24), t, 1, -0.1)
    if beat in (2, 6): add(mus, tuba(hz(root + 7), 0.22, 0.18), t, 1, -0.1)
    if beat % 2 == 1: add(mus, hat(0.045), t, 1, 0.4)
    if t > 9.0:  # мелодия появляется с показом машины
        add(mus, marimba(hz(mel[k % 16]), 0.16, 0.5), t, 1, 0.25)
    elif beat in (1, 3, 5, 7): add(mus, marimba(hz(C[ch][beat // 2 % 3] + 12), 0.1, 0.4), t, 1, 0.25)
    t += b / 2; k += 1
# «та-да» на показе машины
for m in (60, 64, 67, 72): add(mus, marimba(hz(m + 12), 0.2, 1.2), 9.0, 1, 0.1)
add(mus, kick(0.4), 9.0)
# ---------- B: напряжение 20.0–33.45: пульс + нарастающий пэд ----------
t = 20.0; k = 0
while t < 33.4:
    add(mus, tuba(hz(36), 0.2, 0.2 + 0.1 * (t - 20) / 13), t, 1, -0.1)
    if t > 23.3: add(mus, kick(0.18 + 0.2 * (t - 23.3) / 10), t)
    if t > 25.1: add(mus, snare(0.05), t + 0.25, 1, 0.2)
    t += 60 / (100 + (t - 20) * 3); k += 1
add(mus, pad([hz(48), hz(55), hz(60)], 9.5, 0.05), 20.0)
add(mus, pad([hz(49), hz(56), hz(61)], 4.3, 0.07), 29.2)
# ---------- D: зловещий старт вращения 35.6–39.6 ----------
t = 35.7; k = 0
while t < 39.6:
    add(mus, tuba(hz([36, 43, 36, 41][k % 4]), 0.35, 0.3), t, 1, -0.1); add(mus, kick(0.3), t)
    t += 60 / (70 + (t - 35.7) * 22); k += 1
# ---------- E: галоп 39.6–50.25 (быстро, мажор) ----------
b = 60 / 168
gal = [79, 77, 76, 74, 72, 74, 76, 77, 79, 79, 79, 76, 81, 79, 77, 76, 74, 76, 77, 79, 77, 76, 74, 71]
prog2 = ['C', 'G', 'C', 'G', 'F', 'C', 'G', 'C']
t = 39.62; k = 0
while t < 50.2:
    bar = int((t - 39.62) / (4 * b)); ch = prog2[bar % 8]; root = C[ch][0] - 24
    if k % 2 == 0: add(mus, tuba(hz(root if k % 4 == 0 else root + 7), 0.16, 0.26), t, 1, -0.1); add(mus, kick(0.3), t)
    else: add(mus, snare(0.09), t, 1, 0.15); [add(mus, pluck(hz(m), 0.06, 0.2), t, 1, 0.3) for m in C[ch]]
    add(mus, marimba(hz(gal[k % 24]), 0.15, 0.3), t, 1, 0.2)
    if 40.75 <= t < 42.22 or 46.8 <= t: pass
    t += b; k += 1
# финальная точка: «та-дам»
for m in (55, 59, 62, 67): add(mus, marimba(hz(m + 12), 0.2, 0.4), 50.25, 1, 0.1)
for m in (48, 60, 64, 67, 72): add(mus, marimba(hz(m + 12), 0.22, 1.5), 50.55, 1, -0.1)
add(mus, tuba(hz(36), 0.9, 0.3), 50.55); add(mus, kick(0.5), 50.55)

# ---------- ШУМЫ ----------
def creak(d, f0=90, g=0.3):
    n = T(d); t = tt(n); f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 1.3 * t) + 0.1 * np.sin(2 * np.pi * 7 * t))
    y = sum(np.sin(h * 2 * np.pi * np.cumsum(f) / SR) / h for h in range(1, 9)) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * t)))
    return lpf(y, 900) * np.hanning(n) * g
def rumble(d, g=0.5): n = T(d); return lpf(rng.standard_normal(n), 90) * 8 * g * np.minimum(1, tt(n) / 0.4) * np.minimum(1, (d - tt(n)) / 0.4)
def boom(g=0.8): n = T(1.2); t = tt(n); return (np.sin(2 * np.pi * np.cumsum(40 + 60 * np.exp(-t * 8)) / SR) * np.exp(-t * 3.5) + lpf(rng.standard_normal(n), 400) * 3 * np.exp(-t * 6)) * g
def click(g=0.4, f=3000): n = T(0.04); t = tt(n); return (noise(n, f * 0.5, f * 2) + np.sin(2 * np.pi * f * 0.4 * t)) * np.exp(-t * 160) * g
def whoosh(d=0.5, g=0.3): n = T(d); return noise(n, 300, 3500) * np.sin(np.linspace(0, np.pi, n)) ** 2 * g
def snap(g=0.5): n = T(0.12); t = tt(n); return noise(n, 400, 6000) * np.exp(-t * 40) * g + lpf(rng.standard_normal(n), 200) * 2 * np.exp(-t * 25) * g
# хук: завод кренится — удар, гул, скрип, пыль
add(sfx, boom(0.9), 0.0); add(sfx, rumble(2.3, 0.5), 0.0); add(sfx, creak(2.0, 70, 0.35), 0.15, 1, 0.2); add(sfx, whoosh(1.2, 0.25), 0.4, 1, 0.5)
# палец: щелчок
for tp in (2.75, 22.1): add(sfx, click(0.55, 2400), tp); add(sfx, click(0.25, 1200), tp + 0.03)
# смех мастера — без шумов; показ машины: трещотка шестерёнок
for k in range(10): add(sfx, click(0.08, 2000 + k * 120), 9.0 + k * 0.06, 1, -0.3 + k * 0.06)
# проезд вдоль ряда: тиканье ускоряется и повышается (шестерёнки всё меньше)
t = 11.2; k = 0
while t < 15.0: add(sfx, click(0.09, 1200 * (1 + (t - 11.2) * 0.5)), t, 1, -0.4 + 0.8 * (t - 11.2) / 4); t += 0.2 / (1 + (t - 11.2) * 0.8); k += 1
# сварка: треск дуги + гудение
n = T(3.0); arc = noise(n, 1500, 9000) * (np.abs(rng.standard_normal(n)) > 1.4) * 0.5 + np.sin(2 * np.pi * 100 * tt(n)) * 0.08 + noise(n, 3000, 12000) * 0.08
arc *= np.minimum(1, tt(n) / 0.05) * np.minimum(1, (3.0 - tt(n)) / 0.1); add(sfx, arc, 15.3, 0.6, 0.2)
# «чтоб не убежала» — похлопывание по стене
for tp in (19.25, 19.55): add(sfx, lpf(noise(T(0.1), 80, 2000), 900) * np.exp(-tt(T(0.1)) * 40) * 0.5, tp)
# пятая гудит (низкий гул), десятая визжит, раскалённые шипят
d = DUR - 23.4; n = T(d); t_ = tt(n)
hum = (np.sin(2 * np.pi * 118 * t_) + 0.5 * np.sin(2 * np.pi * 236 * t_) + 0.2 * np.sin(2 * np.pi * 354 * t_)) * np.minimum(1, t_ / 0.6) * 0.09
add(sfx, hum, 23.4)
d = DUR - 25.15; n = T(d); t_ = tt(n); fw = 900 + 2600 * np.minimum(1, t_ / 1.6)
whine = (np.sin(2 * np.pi * np.cumsum(fw) / SR) * 0.05 + noise(n, 1500, 7000) * 0.05) * np.minimum(1, t_ / 0.5)
add(sfx, whine, 25.15, 1, 0.1)
for k in range(40): add(sfx, click(0.05, 4000) * rng.random(), 25.3 + k * 0.05 * (1 + rng.random()), 1, rng.uniform(-0.8, 0.8))  # дребезг стёкол
add(sfx, whoosh(0.5, 0.2), 25.75, 1, 0.6)  # кепка улетает
d = DUR - 27.35; n = T(d); t_ = tt(n)
roar = lpf(rng.standard_normal(n), 900, 120) * 2.2 * np.minimum(1, t_ / 1.2) * 0.12 + noise(n, 3000, 9000) * (np.abs(rng.standard_normal(n)) > 2.2) * 0.12 * np.minimum(1, t_ / 1.0)
add(sfx, roar, 27.35)
# трещины в кирпиче
for tp in (30.05, 30.9, 31.75, 32.5, 33.05): add(sfx, snap(0.4 + rng.random() * 0.2), tp, 1, rng.uniform(-0.3, 0.3))
add(sfx, creak(3.2, 55, 0.3), 30.2, 1, -0.2)
# «Ну? И где?» — тишина в музыке; нарастающий гул
add(sfx, rumble(2.6, 0.7), 34.9)
# вращение цеха: огромный скрип, свисты на каждый оборот
add(sfx, creak(3.5, 45, 0.55), 35.75); add(sfx, boom(0.6), 35.8)
phi = 0.0; last = 0; t = 36.0
while t < DUR:
    w = 0.18 + 0.55 * (t - 36.0) if t < 39.55 else min(9, 2.2 + 6 * (t - 39.55)); phi += w / 240
    if int(phi / (math.pi / 2)) > last and not (40.75 <= t < 42.22 or 46.8 <= t < 50.25): last = int(phi / (math.pi / 2)); add(sfx, whoosh(0.35, 0.16), t, 1, rng.uniform(-0.6, 0.6))
    elif int(phi / (math.pi / 2)) > last: last = int(phi / (math.pi / 2))
    t += 1 / 240
add(sfx, rumble(DUR - 36, 0.18), 36.0)
# улица: удары завода о землю (по формуле кувырка из film.js)
def PhiExt(t):
    if t < 2.4: return 0.05 + 0.3 * (lambda x: x * x * (3 - 2 * x))(min(1, max(0, t / 2.3)))
    if t < 46.0: return 0.15 + 9.6 * min(1, max(0, (t - 40.75) / 1.5)) ** 1.5
    return 13.5 + 3.4 * (t - 46.8) + 0.25 * (t - 46.8) ** 2
for a, b_, g in ((40.75, 42.22, 0.85), (46.8, 50.25, 0.45)):
    t = a; kq = int(PhiExt(a) / (math.pi / 2))
    while t < b_:
        k2 = int(PhiExt(t) / (math.pi / 2))
        if k2 > kq: kq = k2; add(sfx, boom(g), t, 1, rng.uniform(-0.3, 0.3)); add(sfx, snap(g * 0.4), t)
        t += 1 / 240
    add(sfx, rumble(b_ - a, 0.35 * g), a)
# финал: крошечное «тинь» неподвижной сотой
n = T(1.2); tink = (np.sin(2 * np.pi * 2093 * tt(n)) + 0.3 * np.sin(2 * np.pi * 5600 * tt(n)) * np.exp(-tt(n) * 9)) * np.exp(-tt(n) * 4) * 0.12; add(sfx, tink, 51.0)
save(sys.argv[1], mus); save(sys.argv[2], sfx); print('ok')
