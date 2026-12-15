# Шумы «В тюрьме время остановилось» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(5)
import json as _j, os as _o
DUR = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json')))['dur']
o = np.zeros((int(SR * (DUR + 1)), 2))
_K = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json'))).get('map', [[0, 0], [DUR, DUR]])
def M(t): return float(np.interp(t, [a for a, b in _K], [b for a, b in _K]))
def D(a, b): return M(b) - M(a)
def put(x, t, g=1.0, pan=0.0):
    t = M(t)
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
# --- привязка к репликам из timeline.json ---
import json, os
TL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timeline.json'))); LN = {l['id']: l for l in TL['lines']}
S = lambda i: LN[i]['start']; E = lambda i: LN[i]['end']
def W(i, w):
    for x in LN[i]['words']:
        if ''.join(c for c in x[0].lower() if c.isalpha()) == w: return x[1]
    return S(i)
def beep(f=1000, d=0.09): t = tt(d); return np.sin(2 * np.pi * f * t) * np.sin(np.pi * t / d)
def hum(d, f=60): t = tt(d); return norm(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 6)) + band(noise(d), 100, 400) * 0.3)
def drone(d, f=55): t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.5 * t + 1) + 0.4 * np.sin(2 * np.pi * f * 2.02 * t); return norm(x * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t)))
def boom(d=2.0): t = tt(d); f = 70 * np.exp(-t * 1.5) + 30; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + band(noise(d), 40, 400) * np.exp(-t * 6) * 0.5)

def tick(f=2400, d=0.03): t = tt(d); return norm(band(noise(d), 1500, 6000) * np.exp(-t * 300) + np.sin(2 * np.pi * f * t) * np.exp(-t * 200) * 0.6)
def click(d=0.05): t = tt(d); return norm(band(noise(d), 1000, 8000) * np.exp(-t * 250) + np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 120) * 0.4)
def thud(d=0.3, f=80): t = tt(d); return norm(np.sin(2 * np.pi * f * t) * np.exp(-t * 18) + band(noise(d), 60, 600) * np.exp(-t * 30) * 0.6)
def clack(d=0.2): t = tt(d); return norm(band(noise(d), 300, 3000) * np.exp(-t * 40) + np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30) * 0.7)
def jingle(d=0.6):
    x = np.zeros(int(d * SR))
    for k in range(9): dd = 0.25; t = tt(dd); c = sum(np.sin(2 * np.pi * f * t) for f in [3100 + rng.random() * 1500, 5200 + rng.random() * 1500]) * np.exp(-t * 25); i = int(rng.random() * (d - dd) * SR); x[i:i + len(c)] += c * 0.3
    return norm(x)
def steps(d, rate=2.2, g=1.0):
    x = np.zeros(int(d * SR)); n = int(d * rate)
    for k in range(n): s = thud(0.12, 120 + rng.random() * 40) * 0.6; s[:1920] += click(0.04) * 0.3; i = int(k / rate * SR); x[i:i + len(s)] += s[:max(0, len(x) - i)]
    return x
def typing(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 9)): s = click(0.03) * (0.3 + rng.random() * 0.5); i = int(rng.random() * (d - 0.05) * SR); x[i:i + len(s)] += s[:len(x[i:i + len(s)])]
    return x
def riser(d=1.0, f0=200, f1=1400): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 2 + band(noise(d), 1000, 7000) * (t / d) ** 3 * 0.4)
def chime(): t = tt(1.4); return norm(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2 + i)) for i, f in enumerate([1318, 1568, 1976, 2637])) * (1 - np.exp(-t * 200)))
def pop(): t = tt(0.15); return norm(np.sin(2 * np.pi * (600 - 3000 * t) * t) * np.exp(-t * 30))
def zap(d=0.6): t = tt(d); f = 400 * np.exp(-t * 4) + 40; return norm(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 4) * 0.6 + band(noise(d), 80, 800) * np.exp(-t * 6) * 0.4)
def flip(): return paper(0.3)
def roll(d, rate=11):  # металлическое дребезжание катящейся шестерёнки
    x = np.zeros(int(d * SR))
    for k in range(int(d * rate)): t = tt(0.06); c = np.sin(2 * np.pi * (3200 + rng.random() * 900) * t) * np.exp(-t * 90) * 0.5 + band(noise(0.06), 2000, 7000) * np.exp(-t * 160) * 0.5; i = int(k / rate * SR); x[i:i + len(c)] += c[:len(x[i:i + len(c)])] * (0.5 + rng.random() * 0.5)
    return x
def ring(d=2.5, f=2300):  # электрический звонок сигнализации
    t = tt(d); return norm(np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * t))) + np.sin(2 * np.pi * f * 2.7 * t) * 0.3) * np.minimum(1, t * 30)
def shimmer(d, f=1760): t = tt(d); return norm(sum(np.sin(2 * np.pi * f * m * t + m) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + m * 0.11) * t)) for m in [1, 1.5, 2.01, 3.0]))
def ticktock(d, step=1.0, g=1.0, rev=False):
    x = np.zeros(int(d * SR))
    for k in range(int(d / step)): s = tick(2400 if k % 2 else 1800, 0.05); s = s[::-1] if rev else s; i = int(k * step * SR); x[i:i + len(s)] += s[:len(x[i:i + len(s)])] * g
    return x
def drip(): t = tt(0.25); return norm(np.sin(2 * np.pi * (900 + 1400 * t) * t) * np.exp(-t * 25))
def fall(d=0.7): t = tt(d); f = 1800 * np.exp(-t * 3) + 200; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5))
# --- 0–0.5 c: ХУК — часы тикают и с лязгом останавливаются ---
put(boom(2.2), 0.0, 0.75); put(clack(), 0.0, 0.5)
for k in range(6): put(tick(2400 if k % 2 else 1800, 0.05), k * 0.075, 0.55)
put(thud(0.5, 55), 0.45, 1.0); put(clack(0.3), 0.45, 0.9); put(boom(1.8), 0.45, 0.8); put(zap(0.9), 0.45, 0.35)
# застывший мир: низкий таинственный гул + «замёрзший» звон
put(fade(drone(D(0.5, 40.7), 49), 1.0, 0.3), 0.5, 0.22); put(fade(shimmer(D(0.6, 40.6), 1320), 2.0, 0.3), 0.6, 0.05)
put(tick(1400, 0.08), 2.1, 0.3); put(tick(1400, 0.08), 9.5, 0.2)
put(chime(), 12.0, 0.25)  # муха замерла
# N3: камера открывается, шестерёнка катится
put(creak(0.8, 130), 13.35, 0.55, 0.5); put(clack(0.3), 13.95, 0.55, 0.5); put(fade(roll(3.5), 0.05, 0.4), 13.8, 0.35, 0.3); put(chime(), 15.1, 0.3)
# N4: коридор — шаги + катится
put(steps(1.6, 2.4), 16.95, 0.5); put(fade(roll(1.6), 0.05, 0.3), 16.95, 0.25); put(thud(0.4, 70), 18.6, 0.6); put(tick(1800, 0.08), 18.7, 0.5)
put(pop(), 20.5, 0.5); put(tick(1800, 0.08), 21.5, 0.35); put(thud(0.3, 90), 23.2, 0.4); put(pop(), 24.65, 0.6); put(tick(2600, 0.08), 25.1, 0.6)
# N6: шестерёнка ныряет в дыру
put(fade(roll(1.7), 0.05, 0.2), 25.95, 0.35); put(fall(0.8), 27.55, 0.4); put(thud(0.3, 60), 28.2, 0.4)
# N7: тоннель — шаги по доскам, капли; хранилище — сияние
put(steps(2.4, 2.6), 28.35, 0.45)
for k in [28.8, 29.9, 30.5]: put(drip(), k, 0.3, 0.4)
put(riser(0.6, 300, 1600), 30.2, 0.3); put(bell(1046, 3.0, 1.2), 30.8, 0.35); put(fade(shimmer(1.6, 2093), 0.1, 0.8), 30.8, 0.12)
# N8–N9: напряжение растёт, шестерёнка жужжит
put(fade(hum(D(32.15, 38.15), 55), 0.5, 0.5), 32.15, 0.18); put(fade(roll(3.0, 18), 0.3, 0.5), 35.45, 0.25); put(riser(2.2, 120, 900), 38.4, 0.4)
# касание — время снова идёт: удар, вспышка, сигнализация, тиканье
put(boom(2.4), 40.62, 0.95); put(zap(0.8), 40.62, 0.5); put(whoosh(0.5, 200, 6000), 40.5, 0.4)
put(fade(ring(2.9), 0.02, 0.3), 40.8, 0.22); put(ticktock(D(40.62, 56.22), 1.0, 0.35), 40.62)
put(pop(), 42.35, 0.5)  # моргнул
put(steps(2.8, 6.0, 1.0), 43.55, 0.6); put(whoosh(0.5, 300, 3000), 43.5, 0.45); put(whoosh(0.4, 300, 3000), 45.0, 0.45)
put(thud(0.45, 70), 46.56, 1.0); put(clack(0.3), 46.56, 0.9); put(boom(1.2), 46.56, 0.4)
# N11: часы судьи идут назад — перевёрнутые тики
put(ticktock(D(47.1, 51.4), 0.5, 0.5, rev=True), 47.1)
put(fade(drone(D(51.4, 56.2), 55), 0.5, 0.6), 51.4, 0.2); put(fade(roll(2.8, 5), 0.1, 0.3), 53.5, 0.25)
# O1: время снова встаёт — лязг и тишина перед твистом
put(thud(0.5, 55), 56.3, 0.9); put(clack(0.3), 56.3, 0.7); put(fade(shimmer(D(56.4, 59.4), 990), 0.6, 0.6), 56.4, 0.07)
put(boom(1.8), 59.35, 0.9); put(thud(0.4, 50), 59.35, 0.8)
CUTS = [0.95, 2.05, 3.1, 4.5, 5.6, 7.3, 9.45, 11.85, 13.35, 15.0, 16.95, 18.6, 20.45, 23.2, 24.6, 25.95, 28.35, 30.8, 32.15, 34.0, 35.45, 38.4, 41.2, 41.85, 43.55, 45.0, 46.4, 47.05, 49.95, 51.4, 53.5, 57.25]
for i, c in enumerate(CUTS): put(whoosh(0.28, 400, 3000 + (i % 3) * 800), c - 0.14, 0.2, (-1) ** i * 0.3)
o = o[:int(SR * DUR)]
o = o / (np.abs(o).max() + 1e-9) * 0.9
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok', DUR)
