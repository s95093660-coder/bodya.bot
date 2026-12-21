# Шумы «Комнаты» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(5)
import json as _j, os as _o
DUR = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json')))['dur']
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
# --- ХУК: удар в первые 0.5 с ---
put(boom(2.2), 0.0, 0.9); put(clack(), 0.0, 0.6); put(riser(0.95, 150, 900), 0.05, 0.25)
put(whoosh(0.3, 500, 4000), 0.92, 0.55, -0.4); put(thud(0.25, 60), 1.0, 0.5); put(creak(0.7, 160), 1.95, 0.45, -0.5); put(boom(1.2), 2.0, 0.35)
# тикание часов во всех сценах комнаты
ROOM = [(0, 2.83), (10.45, 19.34), (19.34, 27.02), (34.45, 39.7), (41.44, 50.32), (57.4, 60)]
for a, b in ROOM:
    k = np.ceil(a)
    while k < b: put(tick(2200 if int(k) % 2 else 1800), k, 0.32); k += 1
put(tick(2000) * 1.5, 14.25, 0.7); put(tick(1700) * 1.5, 15.25, 0.7)
# --- кнопка FIRE EMPLOYEE ---
for h in [0.35, 1.0, 1.45, 1.85, 2.2]: put(clack(), 2.83 + h, 0.75); put(thud(0.2, 70), 2.83 + h, 0.4)
put(jingle(0.7), 5.8, 0.5, 0.3)
# --- офис ---
for a, b in [(7.86, 10.45), (27.02, 31.69), (31.69, 34.45)]: put(fade(murmur(b - a) * 0.25 + typing(b - a) * 0.5, 0.3, 0.3), a, 0.45)
put(steps(2.6, 3.4), 7.9, 0.5); put(creak(0.8, 140), 10.5, 0.5, -0.4); put(steps(2.5, 3.0), 27.05, 0.45)
# --- телефон, подарок ---
for k in range(5): put(click(0.03), 15.6 + k * 0.7, 0.25, 0.4)
put(pop(), 20.25, 0.55); put(paper(0.4), 20.2, 0.4); put(thud(0.4, 55), 21.05, 0.45)
put(chime(), 25.95, 0.35); put(click(), 29.7, 0.3); put(whoosh(0.5, 300, 1500), 30.4, 0.3)
put(creak(0.6, 180), 34.85, 0.45, -0.5); put(thud(0.15, 200) * 0.6, 36.55, 0.3)
# --- ночь ---
put(fade(crickets(1.8) * 0.4 + wind(1.8) * 0.3, 0.3, 0.4), 39.7, 0.5)
put(thud(0.25, 90), 42.25, 0.6); put(thud(0.25, 100), 42.4, 0.55)
# --- понедельник ---
put(flip(), 43.2, 0.6); put(steps(0.6, 3.5), 44.3, 0.4); put(boom(1.5), 44.85, 0.45)
put(fade(scrape(0.5), 0.05, 0.1), 45.42, 0.5); put(thud(0.3, 70), 45.9, 0.7)
put(fade(drone(4.0, 55), 1.0, 0.5), 46.3, 0.28)
put(fade(drone(7.0, 49), 1.5, 1.0), 50.3, 0.3); put(riser(2.0, 100, 600) * 0.6, 52.4, 0.2)
for k in [0.6, 1.15]: put(click(0.06), 54.71 + k, 0.8); put(zap(0.6), 54.75 + k, 0.4)
put(fade(hum(2.0, 50), 0.1, 1.5), 57.5, 0.2)
put(boom(1.8), 59.53, 0.85); put(thud(0.4, 60), 59.53, 0.7)
# свуши на склейках
CUTS = [1.0, 2.0, 2.83, 5.45, 7.86, 10.45, 12.0, 14.2, 15.3, 17.4, 19.34, 21.0, 22.3, 23.62, 25.87, 27.02, 29.6, 31.69, 34.45, 36.52, 37.84, 39.7, 41.44, 43.2, 44.3, 45.38, 46.84, 48.36, 50.32, 52.62, 54.71, 56.56, 57.4]
for i, c in enumerate(CUTS): put(whoosh(0.28, 400, 3000 + (i % 3) * 800), c - 0.14, 0.22, (-1) ** i * 0.3)
o = o[:int(SR * DUR)]
o = o / (np.abs(o).max() + 1e-9) * 0.9
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok', DUR)
