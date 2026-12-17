# Шумы «Гора петриков» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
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
TL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timeline.json'))); SG = [s for s in TL['songs'] if s['d'] > 0]
DROPPED = {l['id'] for l in TL['lines'] if l['end'] <= l['start']}
_put = put
def put(x, t, g=1.0, pan=0.0):
    if t is None: return
    _put(x, t, g, pan)
_S, _Wp = S, Wp
def S(i): return None if i in DROPPED else _S(i)
def Wp(i, p): return None if i in DROPPED else _Wp(i, p)
def D(a, b): return M(b) - M(a)
def boing(d=0.5, f0=180): t = tt(d); f = f0 * (1 + 2.5 * np.exp(-t * 6)) * (1 + 0.15 * np.sin(2 * np.pi * 14 * t)); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5))
def pop(): t = tt(0.12); return norm(np.sin(2 * np.pi * np.cumsum(500 + 1600 * t * 8) / SR) * np.exp(-t * 40))
def crowdmur(d): return norm(band(noise(d), 300, 1400) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.3 * tt(d))))
def steps(d, rate=2.2, f=900):
    x = np.zeros(int(d * SR))
    for k in range(int(d * rate)): c = tick(f + (k % 2) * 120, 0.06); i = int(k / rate * SR); x[i:i + len(c)] += c[:len(x) - i]
    return norm(x)
# ---------- город, гора ----------
put(fade(birds(DUR), 0.5, 1.0), 0, 0.09); put(fade(wind(DUR, 200, 1200), 0.5, 1.0), 0, 0.05)
put(whoosh(1.4, 200, 1600), 0.0, 0.35); put(riser(1.2, 200, 900), S('H2') - 0.6, 0.2)
put(fade(shimmer(D(S('N1'), S('N3')), 660), 0.4, 0.4), S('N1'), 0.08); put(chime(), Wp('N1', 'золот'), 0.35); put(sparkle(1.4), Wp('N1', 'золот') + 0.1, 0.35)
put(thud(0.4, 70), Wp('N2', 'миллиард') - 0.05, 0.6); put(boing(0.5, 220), Wp('N2', 'миллиард'), 0.35); put(sparkle(1.0), Wp('N2', 'миллиард') + 0.1, 0.3)
put(creak(0.5, 140), S('N3') + 0.2, 0.18)
put(fade(crowdmur(D(S('N6'), S('N7'))), 0.3, 0.3), S('N6'), 0.14); put(fade(steps(D(S('N6'), S('N7')), 4.0, 700), 0.2, 0.3), S('N6'), 0.18)
put(fade(steps(D(S('N7'), S('N9')), 2.0, 600), 0.1, 0.2), S('N7'), 0.25); 
put(chime(), Wp('N9', 'миллиард'), 0.3); put(pop(), Wp('N9', 'миллиард') - 0.1, 0.3)
put(thud(0.3, 90), S('N10') + 0.3, 0.4)
put(pop(), S('N11') + 0.05, 0.3); put(boing(0.9, 120), Wp('N11', 'растут'), 0.55); put(thud(0.5, 50), Wp('N11', 'растут') + 0.1, 0.6)
put(fade(steps(D(S('N13'), Wp('N13', 'тыкаю')), 2.6, 750), 0.1, 0.2), S('N13'), 0.3); put(pop(), Wp('N13', 'тыкаю') + 0.1, 0.2); put(pop(), Wp('N13', 'петрик'), 0.2)
put(pop(), S('N14') + 0.1, 0.2)
# закат и сияние
put(fade(drone(D(BANP, S('N17')), 55), 0.4, 0.5), BANP, 0.12)
put(riser(D(S('N17'), S('N18')), 150, 2400), S('N17'), 0.35); put(boom(1.8), S('N18') - 0.05, 0.55); put(chime(), S('N18'), 0.5); put(sparkle(1.6), S('N18') + 0.1, 0.45)
put(fade(steps(D(S('N19'), S('N22')), 5.0, 700), 0.1, 0.2), S('N19'), 0.35)
put(pop(), Wp('N22', 'мой'), 0.4); put(sparkle(0.8), Wp('N22', 'мой'), 0.3)
r23 = Wp('N23', 'разом'); put(fade(roll(1.6, 18), 0.05, 0.6), r23 - 0.1, 0.45); put(boom(1.5), r23, 0.45)
put(fade(shimmer(D(S('N24'), SG[-1]['t']), 990), 0.3, 0.2), S('N24'), 0.1)
g27 = Wp('N27', 'вырастет'); put(boing(1.0, 90), g27, 0.5); put(sparkle(1.2), g27 + 0.1, 0.35)
g28 = Wp('N28', 'вырастет'); put(boom(2.0), g28, 0.7); put(fade(roll(1.4, 12), 0.05, 0.6), g28, 0.4)
put(pop(), S('N27') - 0.05, 0.3); put(pop(), S('N29') - 0.05, 0.3); put(riser(0.8, 300, 1500), S('N30') - 0.3, 0.2); put(thud(0.4, 60), S('N30') + 0.2, 0.4)
# переходы-смазы на склейках (кроме вставок песенки)
CUTS = [S(i) for i in ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10', 'N11', 'N12', 'N13', 'N14', 'N16', 'N17', 'N19', 'N20', 'N21', 'N22', 'N23', 'N25', 'N26', 'N27', 'N28', 'N29', 'N30']] + [Wp('N1', 'золот'), Wp('N17', 'засвет')] + [s['t'] for s in SG]
CUTS = sorted({round(c, 3) for c in CUTS if c is not None})
for i, c in enumerate(CUTS): put(whoosh(0.42, 300, 2800 + (i % 3) * 900), c - 0.24, 0.26, (-1) ** i * 0.35)
o = o[:int(SR * DUR)]
o = o / (np.abs(o).max() + 1e-9) * 0.9
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok', DUR)
