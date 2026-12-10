# Музыка + звуковые эффекты для «1 копейка или 1 000 000 ₽?» (numpy) -> wav, 85 с, 44.1 кГц, стерео
import numpy as np, wave, sys, os
MUSIC = os.environ.get('NOMUSIC') != '1'  # NOMUSIC=1 — без встроенной музыки (когда подкладываем свою песню)
SR = 44100; DUR = 85; N = SR * DUR; rng = np.random.default_rng(7)
out = np.zeros((N, 2)); t = np.arange(N) / SR
def lp(x, k): return np.convolve(x, np.ones(k) / k, 'same')
def add(at, sig, g=1.0, pan=0.0):
    i = int(at * SR); sig = sig[: max(0, N - i)]
    out[i:i + len(sig), 0] += sig * g * (1 - pan); out[i:i + len(sig), 1] += sig * g * (1 + pan)
def X(d): return np.arange(int(d * SR)) / SR
# ---------- музыка: бодрый мажорный бит, 120 BPM, интенсивность по сюжету ----------
BPM = 120; b = 60 / BPM
def kick(): x = X(.3); return np.sin(2*np.pi*np.cumsum(55 + 120*np.exp(-x*30))/SR) * np.exp(-x*9)
def hat(): x = X(.06); return rng.standard_normal(len(x)) * np.exp(-x*80) * 0.5
def snare(): x = X(.2); return (rng.standard_normal(len(x))*0.7 + np.sin(2*np.pi*190*x)) * np.exp(-x*22)
def bass(f, d): x = X(d); return (np.sin(2*np.pi*f*x) + .3*np.sign(np.sin(2*np.pi*f*x))*.4) * np.minimum(1, x*80) * np.exp(-x*3)
def pluck(f, d=.25): x = X(d); return (np.sin(2*np.pi*f*x) + .35*np.sin(4*np.pi*f*x) + .15*np.sin(6*np.pi*f*x)) * np.exp(-x*12)
# аккорды I–V–vi–IV в C, бас и арпеджио
CH = [(65.4, [262, 330, 392]), (98.0, [247, 294, 392]), (110.0, [220, 262, 330]), (87.3, [220, 262, 349])]
def inten(tt):  # 0..1
    return float(np.interp(tt, [0, 7, 16.5, 21.5, 33, 41, 49, 56, 60.6, 61, 71, 71.3, 74.6, 78, 84, 85],
                               [.8, .7, .45, .35, .5, .65, .8, .9, .3, 1, .9, .15, 1, .7, .7, 0]))
step = 0
for k, st in enumerate(np.arange(0.0, 84.6, b / 2) if MUSIC else []):   # восьмые
    ib = inten(st); bar = int(st / (4 * b)) % 4; root, ch = CH[bar]
    if 56.0 < st < 61.0 or 71.0 < st < 74.6: continue    # тишина под барабанную дробь и шёпот
    if k % 2 == 0:
        beatn = (k // 2) % 4
        if beatn in (0, 2) or (ib > .75 and beatn == 3 and k % 4 == 2): add(st, kick(), .55 * ib)
        if beatn in (1, 3) and ib > .4: add(st, snare(), .18 * ib)
        if beatn in (0, 2): add(st, bass(root, b * .9), .22 * ib)
    add(st, hat(), .08 * ib, .3 if k % 2 else -.3)
    f = ch[(k * 2 + (k // 3)) % 3] * (2 if k % 4 == 3 else 1)
    add(st, pluck(f), .07 * ib, .25 * np.sin(k))
# ---------- эффекты ----------
def whoosh(d=.45): x = np.linspace(0, 1, int(d*SR)); return lp(rng.standard_normal(len(x)), 6) * np.sin(np.pi*x)**2 * 1.5
def riser(d): x = X(d); n = lp(rng.standard_normal(len(x)), 3); return (n*.5 + .3*np.sin(2*np.pi*np.cumsum(200+1500*(x/d)**2)/SR)) * (x/d)**2
def boom(): x = X(1.2); return np.sin(2*np.pi*np.cumsum(40 + 80*np.exp(-x*8))/SR) * np.exp(-x*3) + lp(rng.standard_normal(len(x)), 20) * np.exp(-x*6)
def coin(f=2600): x = X(.5); return (np.sin(2*np.pi*f*x) + .6*np.sin(2*np.pi*f*1.48*x) + .4*np.sin(2*np.pi*f*2.3*x)) * np.exp(-x*9) * .5
def clink(): return sum(np.pad(coin(2200 + 900*rng.random()), (int(rng.random()*.08*SR), int(.2*SR)))[:int(.6*SR)] for _ in range(3)) / 2
def cash():  # касса: дзынь + звон монет
    x = X(.9); bell = (np.sin(2*np.pi*1760*x) + .5*np.sin(2*np.pi*2637*x)) * np.exp(-x*4)
    r = np.zeros(len(x)); r[:int(.6*SR)] += clink()[:int(.6*SR)]; return (bell*.6 + r) * .7
def pop(): x = X(.12); return np.sin(2*np.pi*np.cumsum(900 - 5000*x)/SR) * np.exp(-x*35)
def tick(): x = X(.03); return rng.standard_normal(len(x)) * np.exp(-x*200) * .6
def thud(): x = X(.3); return np.sin(2*np.pi*85*x) * np.exp(-x*18)
def slap(): x = X(.35); return (lp(rng.standard_normal(len(x)), 2)*1.2 + np.sin(2*np.pi*120*x)) * np.exp(-x*25)
def shatter(d=.9):
    x = X(d); s = rng.standard_normal(len(x)) * np.exp(-x*7)
    for f in [2400, 3100, 4200, 5300, 6100]: s += .5*np.sin(2*np.pi*f*x + rng.random()) * np.exp(-x*(8+f/900))
    return s * .55
def zap(f0, f1, d): x = X(d); return np.sin(2*np.pi*np.cumsum(np.linspace(f0, f1, len(x)))/SR) * np.exp(-x*2.5)
def laugh(n=5):  # «ха-ха» богача: низкие вокальные импульсы
    s = np.zeros(int(n*.22*SR + .2*SR))
    for i in range(n):
        x = X(.16); f = 150 - i*6; v = (np.sign(np.sin(2*np.pi*f*x))*.4 + np.sin(2*np.pi*f*2*x)) * np.sin(np.pi*x/.16) * lp(rng.standard_normal(len(x)), 2)
        j = int(i*.22*SR); s[j:j+len(x)] += v
    return s * .8
def rain(d): x = X(d); return lp(rng.standard_normal(len(x)), 4) * .35 * np.minimum(1, np.minimum(x, d - x) * 2)
def sad(): return np.concatenate([zap(392, 370, .35), zap(370, 349, .35), zap(349, 262, 1.0)]) * .6   # «вау-вау-вааа»
def sparkle(): x = X(.8); return sum(np.roll(np.pad(coin(3500 + 2000*rng.random())[:int(.3*SR)], (0, len(x)-int(.3*SR))), int(i*.1*SR)) for i in range(5)) * .5
def drumroll(d):
    s = np.zeros(int(d*SR)); tt = 0
    while tt < d - .05:
        x = X(.05); h = (rng.standard_normal(len(x))*.8 + np.sin(2*np.pi*200*x)) * np.exp(-x*60) * (.4 + .6*tt/d)
        j = int(tt*SR); s[j:j+len(x)] += h[:len(s)-j]; tt += .045
    return s
def cymbal(): x = X(2.0); return lp(rng.standard_normal(len(x)), 1) * np.exp(-x*2) * .6
# хук
add(0.0, boom(), .9); add(0.0, whoosh(.4), .6)
for tt in [0.45, 1.1, 1.75]: add(tt, slap(), .45)           # титр ударами
add(2.4, zap(300, 1800, .4), .25)                              # молния VS
add(3.0, cash(), .6, -.4); add(3.3, coin(), .7, .4)            # чемодан / копейка
for tt in [4.4, 4.9, 5.4, 5.9]: add(tt, pop(), .5); add(tt, clink(), .25)   # ×2 монеты
add(5.9, whoosh(.3), .5)
# выбор
add(7.0, whoosh(.35), .6); add(9.0, riser(.4), .3); add(9.4, coin(), .9); add(9.5, sparkle(), .3)
add(10.0, slap(), .4)
add(11.5, whoosh(.35), .6); add(11.8, laugh(6), .55, .3); add(13.3, laugh(4), .4, .3); add(14.6, thud(), .8)
add(15.0, whoosh(.6), .3, .5)
# день 1
add(16.5, whoosh(.35), .6); add(16.6, zap(1800, 900, .3), .12); add(16.92, coin(), .8); add(18.3, zap(800, 1000, .3), .15)
add(19.6, thud(), .5); add(20.0, pop(), .5)
# день 5
add(21.5, whoosh(.35), .6)
for i in range(16): add(22.12 + i * 0.09, coin(2400 + 300 * (i % 3)), .3, (i % 5 - 2) * .15)
add(23.6, thud(), .6); add(23.6, rain(3.4), .5); add(25.4, sad(), .35)
# день 10
add(27.0, whoosh(.35), .6)
for i in range(30): add(27.62 + i * 0.045, coin(2000 + 1200 * rng.random()), .22, rng.uniform(-.5, .5))
add(29.12, coin(1500), .9); add(29.2, sparkle(), .3)
for i, tt in enumerate([29.6, 29.95, 30.3, 30.65]): add(tt, pop(), .5, (-1)**i * .4)
add(29.4, laugh(6), .35, .3); add(30.6, laugh(4), .3, .4)
# день 15
add(33.0, whoosh(.35), .6); add(33.4, whoosh(1.1), .25, -.3); add(33.6, whoosh(1.1), .2, .3); add(33.8, cash(), .7); add(36.3, pop(), .5); add(37.0, zap(1200, 600, 1.2) * .5, .25); add(38.0, sparkle(), .25)
# день 20
add(41.0, whoosh(.35), .6); add(41.8, cash(), .7); add(43.0, riser(2.4), .25); add(45.5, slap(), .9); add(45.55, thud(), .8)
add(46.0, zap(1500, 300, .5), .3); add(47.0, whoosh(.4), .5)
# день 25
add(49.0, whoosh(.35), .6); add(50.0, cash(), .8)
for i in range(33): add(49.25 + i * 0.0227, tick(), .5)
add(50.3, clink(), .6); add(51.2, sparkle(), .3)
add(52.0, whoosh(.5), .4, .5); add(53.4, zap(500, 520, .5) * .5, .2)   # богач выглядывает, сглатывает
# день 30 — барабанная дробь
add(56.0, whoosh(.35), .6); add(57.2, drumroll(3.8), .8); add(60.6, riser(.4), .4)
# финал
add(61.0, boom(), 1.0); add(61.0, cymbal(), .7); add(61.0, cash(), .9)
for i in range(14): add(61.4 + i*.45 + .1*rng.random(), clink(), .35, rng.uniform(-.6, .6))
add(61.0, whoosh(1.0), .6); add(64.6, sparkle(), .5); add(64.6, cash(), .5); add(66.5, whoosh(.4), .5)
add(67.0, slap(), .6); add(67.05, sparkle(), .4); add(67.4, zap(600, 100, .5), .3); add(67.82, thud(), .9)   # богач падает
# твист
add(71.0, zap(300, 60, .8), .4); add(73.0, riser(.6), .4); add(73.6, boom(), 1.0); add(74.0, cash(), .8)
for i in range(5): add(74.6 + i*.17, whoosh(.25), .5, (-1)**i * .5)
add(75.5, slap(), 1.0); add(75.5, shatter(), .9); add(75.5, boom(), .5)
# аутро
add(78.0, whoosh(.4), .6); add(78.6, pop(), .5); add(78.9, pop(), .5); add(79.3, coin(), .5); add(80.0, cash(), .4); add(81.2, coin(), .6); add(81.2, sparkle(), .3)
# fade out
out *= np.interp(t, [0, 84.0, 85], [1, 1, 0])[:, None]
out /= np.max(np.abs(out)) * 1.05
pcm = (out * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
