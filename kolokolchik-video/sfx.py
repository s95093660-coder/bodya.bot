# Шумы «Колокольчика» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000; DUR = 60.4
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(5)
o = np.zeros((int(SR * (DUR + 1)), 2))
def put(x, t, g=1.0, pan=0.0):
    i = int(t * SR); x = x[:max(0, len(o) - i)]
    o[i:i + len(x), 0] += x * g * ((1 - pan) / 2) ** 0.5 * 1.41; o[i:i + len(x), 1] += x * g * ((1 + pan) / 2) ** 0.5 * 1.41
def tt(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def bell(f0=880, d=2.5, k=1.6, bright=1.0):  # латунный колокол: негармонические партиалы
    t = tt(d); P = [(0.5, .5, .6), (1, 1, 1), (1.19, .6, 1.3), (1.5, .45, 1.6), (2.0, .5, 2), (2.51, .3, 2.6), (3.0, .2, 3.2), (4.2, .15 * bright, 4)]
    x = sum(a * np.sin(2 * np.pi * f0 * m * t + rng.random() * 6) * np.exp(-t * k * dk) for m, a, dk in P)
    return norm(x * (1 - np.exp(-t * 400)) + band(noise(d), 2000, 9000) * np.exp(-t * 80) * 0.3)
def whoosh(d=0.4, lo=300, hi=2500): t = tt(d); return norm(band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2)
def crunch(d=0.18): t = tt(d); x = band(noise(d), 800, 7000) * np.exp(-t * 20); x *= (rng.random(len(t)) > 0.6); return norm(band(x, 600, 8000))
def dig(d=0.45):
    t = tt(d); a = band(noise(d), 200, 3000) * np.exp(-t * 9); clank = np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 40) * 0.5 + np.sin(2 * np.pi * 2650 * t) * np.exp(-t * 50) * 0.3
    thud = np.sin(2 * np.pi * 90 * t) * np.exp(-t * 25); return norm(a + clank + thud * 0.8)
def pat(d=0.2): t = tt(d); return norm(band(noise(d), 150, 1500) * np.exp(-t * 30) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 30))
def creak(d=0.7, f0=140):
    t = tt(d); f = f0 * (1 + 0.4 * t / d + 0.08 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 2.3) * 0.4; return norm(band(x, 200, 3000) * np.sin(np.pi * t / d) ** 1.5)
def wind(d, lo=150, hi=900):
    t = tt(d); m = 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1) * np.sin(2 * np.pi * 0.07 * t); return norm(band(noise(d), lo, hi)) * m
def crickets(d):
    t = tt(d); x = np.zeros(len(t))
    for f, r, ph in [(4300, 2.7, 0), (4700, 3.3, 1), (3900, 2.1, 2)]:
        g = (np.sin(2 * np.pi * r * t + ph) > 0.3) * (np.sin(2 * np.pi * 30 * t) > 0); x += np.sin(2 * np.pi * f * t) * g * 0.4
    return x
def birds(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 2.2)):
        dd = 0.12 + rng.random() * 0.15; t = tt(dd); f = 2800 + rng.random() * 1800 + 900 * np.sin(2 * np.pi * (8 + rng.random() * 8) * t)
        c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dd) ** 2; i = int(rng.random() * (d - dd) * SR); x[i:i + len(c)] += c * (0.3 + rng.random() * 0.4)
    return x
def murmur(d):
    t = tt(d); x = sum(band(noise(d), 200 + 80 * k, 900 + 60 * k) * (0.5 + 0.5 * np.sin(2 * np.pi * (2.5 + k * 0.7) * t + k)) ** 2 for k in range(5)); return norm(x)
def scrape(d): t = tt(d); return norm(band(noise(d), 300, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.4 * t) ** 2))
def paper(d=0.35): t = tt(d); x = band(noise(d), 1500, 9000) * (rng.random(len(t)) > 0.5) * np.sin(np.pi * t / d); return norm(x)
def fade(x, a=0.5, b=0.8): n = len(x); e = np.ones(n); ia, ib = int(a * SR), int(b * SR); e[:ia] = np.linspace(0, 1, ia); e[n - ib:] = np.linspace(1, 0, ib); return x * e
def stretch(a, b): return a, b
# --- эмбиенты ---
put(fade(crickets(9.1), 0.3, 0.4), 0, 0.05); put(fade(wind(9.1, 300, 1500)), 0, 0.05)
put(fade(wind(16.0), 0.2, 0.3), 9.1, 0.16, -0.2); put(fade(wind(11.3, 120, 700)), 25.3, 0.12, 0.2)   # ночь снаружи
put(fade(wind(10.1, 100, 500), 0.3, 0.5), 36.6 - 11.3, 0.0)
put(fade(birds(10.4), 0.2, 0.3), 36.6, 0.07, 0.3); put(fade(murmur(1.6), 0.1, 0.2), 38.7, 0.18)
put(fade(wind(7.8, 100, 600)), 47.0, 0.10); put(fade(wind(8.0, 200, 1200), 0.4, 2.0), 52.4, 0.08)
# --- колокол на могиле ---
put(bell(860, 3.0, 1.3), 3.05, 0.16, -0.3)                                    # лёгкий звон на закате
for i, tm in enumerate([9.2, 9.52, 9.84, 10.2, 10.9, 11.15]): put(bell(860, 2.2 if i == 3 else 1.0, 1.2 if i == 3 else 2.4), tm, 0.42, -0.25)
for tm in np.arange(11.5, 16.2, 0.3): put(band(bell(860, 0.7, 3), 300, 3000), tm, 0.10 * (1 - (tm - 11.5) / 6), 0.4)   # приглушённо, всё быстрее
# --- колокольчик на стене: три коротких, один длинный ---
for i, h in enumerate([0, 0.32, 0.64, 1.0]): put(bell(1560, 2.0 if i == 3 else 0.5, 1.4 if i == 3 else 6), 31.25 + h, 0.32, -0.15)
# --- ручной колокольчик в гробу ---
for tm in np.arange(36.75, 38.6, 0.225): put(bell(2100, 0.35, 8, 0.6), tm, 0.13, 0.2)
# --- ночь: то быстрый, то медленный, то раз в несколько минут ---
for tm in [47.2, 47.45, 47.7, 47.95, 48.2, 48.9, 49.6, 50.4, 51.6]: put(band(bell(860, 1.0, 2.6), 300, 3500), tm, 0.16 * (1 - (tm - 47.2) / 6), 0.5)
# --- шаги, сани, лопата, кресло, бумага ---
put(scrape(2.3), 19.05, 0.1, 0.2); [put(crunch(), tm, 0.16, 0.3) for tm in np.arange(19.1, 21.3, 0.35)]
put(paper(), 21.8, 0.2); put(paper(0.3), 40.3, 0.18)
[put(creak(0.8, 150), tm, 0.09, -0.1) for tm in [29.6, 30.6, 49.9, 51.6]]
[put(dig(), tm, 0.26) for tm in [44.55, 45.45, 46.35]]
[put(pat(), tm, 0.3, 0.2) for tm in [55.1, 56.36, 57.62]]
put(crunch(0.25), 25.9, 0.0)
for tm in [1.0, 2.75, 4.7, 9.1, 13.3, 14.6, 19.0, 25.85, 27.5, 31.0, 36.6, 38.7, 41.8, 47.0, 52.5, 54.8]: put(whoosh(0.35), tm - 0.18, 0.05)
o = o[:int(SR * DUR)]; o = o / max(1.0, np.abs(o).max() / 0.9)
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok')
