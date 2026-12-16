# Шумы «Бриллианты на дне бассейна» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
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
def Wp(i, p):
    for x in LN[i]['words']:
        if ''.join(c for c in x[0].lower().replace('ё', 'е') if c.isalpha()).startswith(p): return x[1]
    return S(i)
def laugh(d=1.6, f0=200, ph=0.0):
    t = tt(d); f = f0 * (1 + 0.15 * np.sin(2 * np.pi * 0.7 * t + ph)); env = (np.sin(2 * np.pi * 5.5 * t + ph) > 0.1) * np.exp(-t * 0.6)
    v = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)); v = band(v, 250, 2600) + band(noise(d), 900, 3000) * 0.5; return norm(v * env)
def splash(d=1.4): t = tt(d); return norm(band(noise(d), 300, 9000) * np.exp(-t * 3.5) * (1 - np.exp(-t * 60)) + np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 4) + 50) / SR) * np.exp(-t * 6) * 0.6)
def sparkle(d=1.2):
    t = tt(d); x = np.zeros(len(t))
    for k in range(10):
        f = 2600 + (k * 397) % 2600; t0 = k * d / 12; i = int(t0 * SR); tk = np.arange(len(x) - i) / SR; x[i:] += np.sin(2 * np.pi * f * tk) * np.exp(-tk * 9) * 0.5
    return norm(x)
def engine(d, f0=48): t = tt(d); f = f0 * (1 + 0.05 * np.sin(2 * np.pi * 0.5 * t)); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.3; return norm(band(x + band(noise(d), 60, 600) * 0.4, 40, 1500))
def winch(d): t = tt(d); return norm(band(np.sign(np.sin(2 * np.pi * np.cumsum(30 + 8 * t) / SR)) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t)), 300, 3500))
def lasers(d): t = tt(d); return norm(np.sin(2 * np.pi * 1200 * t + 3 * np.sin(2 * np.pi * 6 * t)) * 0.4 + np.sin(2 * np.pi * 60 * t) * 0.6)
def meow(d=0.7, f0=600): t = tt(d); f = f0 * (1 + 0.5 * np.sin(np.pi * t / d)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR); return norm(band(x, 300, 4000) * np.sin(np.pi * t / d) ** 0.7)
def pour(d=1.2):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 26)): c = tick(3200 + (k * 577) % 2400, 0.04) * (0.4 + 0.6 * ((k * 7) % 5) / 5); i = int((k / 26 + ((k * 13) % 7) * 0.004) * SR); x[i:i + len(c)] += c[:len(x) - i]
    return norm(x)
def cough(): t = tt(0.25); return norm(band(noise(0.25), 200, 2500) * np.exp(-t * 14))
BANP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timeline.json')))['banner']
# ---------- день, бассейн ----------
s8 = S('N8'); s9 = S('N9'); s14 = S('N14')
put(fade(birds(s8), 0.5, 0.6), 0, 0.10); put(fade(wind(s8, 200, 900), 0.5, 0.6), 0, 0.06)
put(whoosh(1.2, 200, 1600), 0.0, 0.35)
put(pour(1.4), Wp('H1', 'на') + 0.3, 0.5); put(splash(0.8), Wp('H1', 'на') + 0.4, 0.18); put(sparkle(1.4), S('N1') + 0.2, 0.3)
for k, (f, p) in enumerate([(190, 0.3), (230, 0.5), (170, 0.2)]): put(laugh(2.2, f, k), S('N2') + 0.1 + k * 0.05, 0.22, p)
put(thud(0.5, 60), S('N4') + 0.05, 0.8); put(clack(0.3), S('N4') + 0.1, 0.5)
put(whoosh(0.5, 200, 1500), S('N5') - 0.05, 0.4); put(boom(1.5), S('N5') + 0.45, 0.8); put(thud(0.5, 45), S('N5') + 0.45, 0.9)
put(fade(lasers(D(S('N6'), Wp('N6', 'он'))), 0.1, 0.2), S('N6'), 0.12); put(sparkle(1.0), S('N6') + 0.5, 0.35); put(riser(0.9, 300, 1600), S('N6') + 0.3, 0.2)
put(fade(crickets(D(Wp('N6', 'он'), S('N7'))), 0.1, 0.2), Wp('N6', 'он'), 0.1); put(meow(0.8, 520), Wp('N6', 'коты'), 0.25, -0.3); put(meow(0.6, 700), Wp('N6', 'спят') - 0.1, 0.18, 0.3)
put(splash(0.8), S('N7') + 0.2, 0.15); put(fade(shimmer(D(S('N7'), S('N8')), 880), 0.3, 0.4), S('N7'), 0.05)
# ---------- ночь ----------
put(fade(crickets(D(s8, s14)), 0.4, 0.6), s8, 0.10); put(fade(drone(D(s8, S('N11')), 49), 0.4, 0.5), s8, 0.16)
put(fade(engine(D(s8, BANP)), 0.8, 0.3), s8, 0.4); put(creak(0.5, 160), Wp('N8', 'трое') - 0.2, 0.25)
put(fade(engine(D(s9, S('N11')), 52), 0.2, 0.6), s9, 0.18)
put(whoosh(0.4, 400, 3000), Wp('N9', 'потом') - 0.1, 0.35); put(sparkle(0.9), Wp('N9', 'сверкающ'), 0.3)
put(roll(0.8, 14), S('N10') + 0.2, 0.25); put(clack(0.2), S('N10') + 0.9, 0.5)
put(fade(winch(D(Wp('N10', 'тянут'), S('N11'))), 0.1, 0.3), Wp('N10', 'тянут'), 0.28)
for k in range(3): put(cough(), Wp('N10', 'задым') + 0.2 + k * 0.3, 0.18)
put(zap(0.7), Wp('N10', 'задым'), 0.2)
for k in range(3): put(whoosh(0.5, 300, 2500), Wp('N11', 'прямо') + 0.3 + k * 0.12, 0.3, (k - 1) * 0.4)
for k in range(3): put(splash(1.4), Wp('N11', 'прямо') + 0.85 + k * 0.12, 0.6, (k - 1) * 0.4)
for k in range(2): put(laugh(1.0, 150 + k * 40, k), S('N12') + 0.4 + k * 0.6, 0.1, (-1) ** k * 0.3)
put(fade(engine(D(S('N13'), S('N14')), 55), 0.1, 1.2), S('N13'), 0.45); put(roll(1.2, 9), S('N13') + 0.5, 0.15)
# ---------- утро ----------
put(fade(birds(D(s14, DUR)), 0.5, 1.0), s14, 0.14); put(fade(wind(D(s14, DUR), 250, 1500), 0.5, 1.0), s14, 0.08)
put(bell(990, 1.5, 3), s14 + 0.1, 0.15)
put(splash(0.6), S('N15') + 0.5, 0.25); put(drip(), S('N15') + 1.2, 0.3); put(drip(), S('N15') + 1.5, 0.25)
put(whoosh(0.6, 200, 2000), Wp('N15', 'под') - 0.2, 0.3); put(splash(0.5), Wp('N15', 'под') + 0.3, 0.2); put(chime(), Wp('N15', 'блест'), 0.4); put(sparkle(1.4), Wp('N15', 'блест') + 0.1, 0.4)
put(riser(1.0, 300, 1200), S('N16') - 0.3, 0.15)
put(boom(2.2), LN['N16']['end'] + 0.15, 0.85); put(thud(0.4, 50), LN['N16']['end'] + 0.15, 0.8); put(chime(), LN['N16']['end'] + 0.2, 0.3)
# переходы-смазы на каждой склейке
CUTS = [S(i) for i in ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N10', 'N11', 'N12', 'N13', 'N14', 'N15', 'N16']] + [Wp('H1', 'на'), Wp('N2', 'через'), Wp('N6', 'он'), Wp('N8', 'трое'), Wp('N9', 'потом'), Wp('N10', 'пока'), Wp('N11', 'прямо'), Wp('N15', 'под')]
for i, c in enumerate(sorted(CUTS)): put(whoosh(0.42, 300, 2800 + (i % 3) * 900), c - 0.24, 0.3, (-1) ** i * 0.35)
o = o[:int(SR * DUR)]
o = o / (np.abs(o).max() + 1e-9) * 0.9
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok', DUR)
