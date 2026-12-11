# Звуковые эффекты для «Клоны по 100 000 ₽» (numpy) -> wav, 74.8 с, 44.1 кГц, стерео. Музыка — песня пользователя (сводится в ffmpeg).
import numpy as np, wave, sys
SR = 44100; DUR = 74.8; N = int(SR * DUR); rng = np.random.default_rng(11)
out = np.zeros((N, 2)); t = np.arange(N) / SR
def lp(x, k): return np.convolve(x, np.ones(k) / k, 'same')
def add(at, sig, g=1.0, pan=0.0):
    i = int(at * SR); sig = sig[: max(0, N - i)]
    out[i:i + len(sig), 0] += sig * g * (1 - pan); out[i:i + len(sig), 1] += sig * g * (1 + pan)
def X(d): return np.arange(int(d * SR)) / SR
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
def rustle(d=.4): x = X(d); n = rng.standard_normal(len(x)); n = n - lp(n, 8); return n * (0.4 + 0.6*np.abs(np.sin(2*np.pi*13*x))) * np.sin(np.pi*x/d) * .5
def tear(d=.5): x = X(d); n = rng.standard_normal(len(x)); n = n - lp(n, 4); return n * (np.abs(np.sin(2*np.pi*55*x)) ** 3) * np.exp(-x*3) * .9
def buzz(d=.3): x = X(d); return np.sign(np.sin(2*np.pi*170*x)) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*12*x))) * np.minimum(1, (d - x)*30) * .25
def notif(): x = X(.6); return (np.sin(2*np.pi*1320*x)*np.exp(-x*8) + np.sin(2*np.pi*1760*np.maximum(0, x-.12))*np.exp(-np.maximum(0, x-.12)*8)*(x > .12)) * .5
def heart(): return np.concatenate([thud(), np.zeros(int(.04*SR)), thud()*.7])
def hum(d): x = X(d); return (np.sin(2*np.pi*60*x) + .4*np.sin(2*np.pi*120*x)) * .12 * np.minimum(1, np.minimum(x, d - x)*4)
def drone(d, f=55): x = X(d); return (np.sin(2*np.pi*f*x) + .5*np.sin(2*np.pi*f*1.5*x + np.sin(x*3))) * .25 * np.minimum(1, np.minimum(x, d - x)*2)
def tapestop(d=.6): return zap(400, 40, d) * .8
def plip(): x = X(.25); return np.sin(2*np.pi*np.cumsum(1400 - 3000*x)/SR) * np.exp(-x*20) * .6
def alarm(d=1.5): x = X(d); return np.sign(np.sin(2*np.pi*(700 + 250*np.sign(np.sin(2*np.pi*3*x)))*x)) * .18 * np.minimum(1, (d - x)*4)
def click(): x = X(.04); return rng.standard_normal(len(x)) * np.exp(-x*300)
def poof(): x = X(.45); n = lp(rng.standard_normal(len(x)), 3); return (n*.7 + .5*np.sin(2*np.pi*np.cumsum(300 + 900*x)/SR)) * np.exp(-x*7)
def splitfx(): return (zap(300, 1400, .3) + np.pad(pop(), (int(.18*SR), 0))[:int(.3*SR)]) * .8
def door(): x = X(.9); return (np.sin(2*np.pi*55*x) + lp(rng.standard_normal(len(x)), 6)*1.4) * np.exp(-x*9) * 1.3
def keys(d):
    s = np.zeros(int(d*SR)); tt = 0.0
    while tt < d - .05:
        c = click() * (.4 + .4*rng.random()); j = int(tt*SR); s[j:j+len(c)] += c[:len(s)-j]; tt += .06 + rng.random()*.05
    return s
def chime(): x = X(1.2); return sum(np.sin(2*np.pi*f*x)*np.exp(-x*3)/(i+1) for i, f in enumerate([1047, 1319, 1568])) * .5
def rew(d): x = X(d); return (np.sin(2*np.pi*np.cumsum(2400 - 1800*np.abs(np.sin(2*np.pi*6*x)))/SR)*.25 + lp(rng.standard_normal(len(x)), 2)*.15) * np.minimum(1, np.minimum(x, d-x)*8)
def birds(d):
    s = np.zeros(int(d*SR))
    for k in range(int(d*1.5)):
        x = X(.18); v = np.sin(2*np.pi*np.cumsum(3000 + 1500*np.sin(2*np.pi*14*x))/SR) * np.sin(np.pi*x/.18) * .12
        j = int(rng.random()*(d-.2)*SR); s[j:j+len(v)] += v
    return s
def crowdmur(d):
    x = X(d); s = np.zeros(len(x))
    for f in [140, 175, 210, 260]: s += np.sin(2*np.pi*f*x + 3*np.sin(2*np.pi*(1.3+rng.random())*x)) * lp(rng.standard_normal(len(x)), 60) * 2
    return s * .12 * np.minimum(1, np.minimum(x, d - x)*3)

# ---- 1 · хук: офис
add(0.0, boom(), .7); add(0.0, keys(3.8), .35, .3)
add(2.8, whoosh(.4), .6); add(2.85, cash(), .7); add(2.9, rain(1.0), .5)
add(3.8, whoosh(.45), .6); add(3.9, birds(5.4), .6)
add(4.0, pop(), .5); add(7.4, chime(), .4)
for i in range(7): add(7.4 + i*.28, plip(), .45, (i%2-.5)*.8)
add(9.25, tapestop(.4), .6); add(9.45, rew(1.4), .8)
# ---- 2 · игровая
add(10.85, whoosh(.35), .6); add(10.9, hum(9.0), .9)
for tt in np.arange(11.0, 12.0, .12): add(tt, click(), .5)
add(12.0, poof(), .9); add(12.05, sparkle(), .5)
add(12.9, cash(), .6)
for i in range(6): add(14.4 + i*.3, rustle(.35), .35, rng.uniform(-.5, .5))
add(14.2, coin(), .3)
add(14.2, keys(6.0), .45, .5)
# ---- 3 · деление
add(20.25, whoosh(.35), .6); add(20.4, riser(1.9), .55)
add(22.2, splitfx(), .9)
for tt in [22.38, 23.05, 23.9, 24.55]: add(tt, splitfx(), .8); add(tt, boom(), .35); add(tt, whoosh(.25), .4)
add(25.5, whoosh(.35), .6); add(25.6, rain(4.1), .55); add(25.6, cash(), .6)
for tt in np.arange(25.7, 29.7, .55): add(tt, coin(2000 + rng.random()*1500), .25, rng.uniform(-.6, .6))
add(25.6, keys(4.1), .3)
add(29.72, tapestop(.5), .8); add(29.8, drone(.6, 49), .6)
# ---- 4 · теснота
add(30.3, whoosh(.35), .6); add(30.4, crowdmur(4.3), .7)
add(34.75, whoosh(.35), .6)
for tt in np.arange(34.8, 36.3, .3): add(tt, rustle(.15), .25)
add(36.45, thud(), .5)
add(37.0, whoosh(.35), .6); add(37.0, crowdmur(4.8), 1.0)
for tt in np.arange(37.1, 40.1, .4): add(tt, thud(), .35, rng.uniform(-.5, .5))
add(41.0, zap(500, 300, .3), .3)
# ---- 5 · бунт
add(41.8, whoosh(.35), .6); add(41.8, crowdmur(13.0), .7)
add(41.9, buzz(.25), .3)
add(45.37, whoosh(.3), .5)
for tt in np.arange(45.6, 46.8, .1): add(tt, tick(), .3)
add(46.85, slap(), .5)
add(47.62, whoosh(.3), .5)
for tt in np.arange(47.7, 50.6, .6): add(tt, zap(260, 220, .4), .12)
add(50.73, whoosh(.3), .5); add(51.0, rustle(.6), .6)
for i in range(64): add(51.9 + i*(1.0/64), tick(), .25)
add(53.6, buzz(.3), .5)
add(54.6, whoosh(.25), .6); add(54.62, boom(), .5)
# ---- 6 · увольнение
add(55.62, whoosh(.35), .6); add(55.7, keys(3.7), .5); add(55.8, cash(), .5)
add(59.4, whoosh(.3), .5)
add(61.95, door(), 1.0); add(62.0, boom(), .6)
add(63.05, birds(7.0), .4)
add(67.4, sad(), .45)
add(70.3, rustle(.4), .4); add(74.2, rustle(.3), .3)

m = np.max(np.abs(out)); out = out / m * .89 if m > 0 else out
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', DUR)
