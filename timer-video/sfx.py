# Звук для «Над каждым человеком появился таймер» (numpy): эффекты и синтезированная музыка -> sfx.wav и music.wav, 68.5 с, 48 кГц.
# python3 sfx.py sfx.wav music.wav
import numpy as np, wave, sys
SR = 48000; DUR = 68.5; N = int(SR * DUR); rng = np.random.default_rng(11)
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
# ---------- новые эффекты ----------
def beep(): x = X(.14); return np.sin(2*np.pi*2100*x) * np.minimum(1, (.14 - x)*60) * .5
def pay(): s = np.zeros(int(1.0*SR)); b = beep(); s[:len(b)] += b; n = notif(); s[int(.15*SR):int(.15*SR)+len(n)] += n; c = coin(); s[int(.1*SR):int(.1*SR)+len(c)] += c * .7; return s
def ctick(i):  # тик отсчёта, тон растёт к нулю
    x = X(.18); f = 900 + i*180; return (np.sin(2*np.pi*f*x) * np.exp(-x*30) + rng.standard_normal(len(x)) * np.exp(-x*300) * .4) * .8
def grow(d=1.4):  # «ВУУУМ»: низкий рык с растущим тоном + шум
    x = X(d); f = 38 + 90*(x/d)**1.5; ph = 2*np.pi*np.cumsum(f)/SR
    saw = 2*((ph/(2*np.pi)) % 1) - 1; env = np.minimum(1, x*6) * np.minimum(1, (d - x)*4)
    return (lp(saw, 12)*.9 + np.sin(ph*2)*.4 + lp(rng.standard_normal(len(x)), 5)*.5*(x/d)) * env
def creak(d=.6): x = X(d); f = 140 + 60*np.sin(2*np.pi*3*x); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * (0.3 + 0.7*np.abs(np.sin(2*np.pi*23*x))) * np.sin(np.pi*x/d) * .25
def boing(f=180): x = X(.45); return np.sin(2*np.pi*np.cumsum(f*(1 + .6*np.sin(2*np.pi*14*x)*np.exp(-x*5)))/SR) * np.exp(-x*7) * .7
def meow(scared=False):
    d = .55 if scared else .7; x = X(d); f = (700 if scared else 520) + (500 if scared else 260)*np.sin(np.pi*x/d)
    v = np.sin(2*np.pi*np.cumsum(f)/SR) + .5*np.sin(2*np.pi*np.cumsum(f*2)/SR) + .25*np.sin(2*np.pi*np.cumsum(f*3)/SR)
    return v * np.sin(np.pi*x/d)**.7 * .35
def coo(): x = X(.5); return np.sin(2*np.pi*np.cumsum(300 + 40*np.sin(2*np.pi*6*x))/SR) * np.sin(np.pi*x/.5) * .3
def alarm(d=1.6): x = X(d); f = np.where((x*4) % 1 < .5, 900, 1250); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * .12 * np.minimum(1, (d - x)*3)
def splash(d=.8): x = X(d); n = lp(rng.standard_normal(len(x)), 3); return (n*np.exp(-x*5) + .5*np.sin(2*np.pi*np.cumsum(500 - 300*x)/SR)*np.exp(-x*10)) * .8
def plop(): x = X(.25); return np.sin(2*np.pi*np.cumsum(220 + 900*x)/SR) * np.exp(-x*18)
def shutter(): x = X(.12); n = rng.standard_normal(len(x)); return n * (np.exp(-x*120) + .6*np.exp(-np.maximum(0, x-.06)*120)*(x > .06)) * .5
def vibr(d=.6): x = X(d); return np.sin(2*np.pi*150*x) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*8*x))) * .35
def swish(d=.8): x = X(d); n = lp(rng.standard_normal(len(x)), 2) - lp(rng.standard_normal(len(x)), 30); return n * np.sin(np.pi*x/d)**1.5 * 1.6
def step(): x = X(.06); return lp(rng.standard_normal(len(x)), 4) * np.exp(-x*80) * .5
def ding(): x = X(1.0); return (np.sin(2*np.pi*3520*x) + .5*np.sin(2*np.pi*5280*x)) * np.exp(-x*3) * .3

# ---------- новые эффекты ----------
def flaproll(d=.5):  # «трррк» перещёлкивания табло
    s = np.zeros(int(d*SR)); tt = 0; i = 0
    while tt < d - .02:
        x = X(.02); c = rng.standard_normal(len(x)) * np.exp(-x*400) + np.sin(2*np.pi*(1800 + 300*rng.random())*x) * np.exp(-x*250) * .5
        j = int(tt*SR); s[j:j+len(x)] += c[:len(s)-j]; tt += .028 + .01*(tt/d); i += 1
    return s * .6
def siren(d=1.0): x = X(d); f = 650 + 350*np.sin(2*np.pi*2.2*x); v = np.sin(2*np.pi*np.cumsum(f)/SR); v = np.sign(v)*.3 + v*.7; return v * .22 * np.minimum(1, np.minimum(x*20, (d - x)*4))
def scan(): x = X(.12); return np.sin(2*np.pi*2900*x) * np.minimum(1, (.12 - x)*80) * .45
def rattle(d=1.2): x = X(d); n = rng.standard_normal(len(x)); return (n - lp(n, 6)) * (0.3 + 0.7*np.abs(np.sin(2*np.pi*17*x))) * .25 * np.minimum(1, np.minimum(x, d - x)*8)
def crash():
    x = X(1.2); s = lp(rng.standard_normal(len(x)), 2) * np.exp(-x*4)
    for f in [180, 260, 410]: s = s + .4*np.sin(2*np.pi*f*x) * np.exp(-x*9)
    return s * .7
def avalanche(d=1.3):
    s = np.zeros(int(d*SR))
    for i in range(18):
        j = int(rng.random()*(d - .3)*SR); h = [thud(), plop(), tick(), slap()][i % 4] * (.5 + .5*rng.random()); s[j:j+len(h)] += h[:len(s)-j]
    return s
def choir(d=1.4, f=440):  # «а-а-а» хор
    x = X(d); v = 0
    for k, a in [(1, 1), (1.25, .7), (1.5, .6), (2, .4)]:
        for dt in [-.004, 0, .004]: v = v + a*np.sin(2*np.pi*f*k*(1 + dt)*x + 3*np.sin(2*np.pi*5*x)*.02)
    return v * .05 * np.minimum(1, x*3) * np.minimum(1, (d - x)*2)
def decline(): return np.concatenate([zap(330, 300, .18), np.zeros(int(.05*SR)), zap(260, 230, .35)]) * .7
def crickets(d=1.6):
    s = np.zeros(int(d*SR))
    for k in range(int(d/.45)):
        for r in range(3):
            x = X(.03); c = np.sin(2*np.pi*4600*x) * np.sin(np.pi*x/.03); j = int((k*.45 + r*.05)*SR); s[j:j+len(c)] += c[:len(s)-j]
    return s * .18
def trombone(): return np.concatenate([zap(294, 285, .38), zap(277, 270, .38), zap(262, 255, .38), zap(247, 200, 1.2)]) * .55
def scream_whoosh(): return whoosh(.3)
def chord(d=3.0, fs=(262, 330, 392, 523)):
    x = X(d); v = sum(np.sin(2*np.pi*f*x) + .3*np.sin(2*np.pi*f*2*x) for f in fs); return v * .09 * np.exp(-x*.9) * np.minimum(1, x*40)
def tictoc(i): x = X(.06); f = 1500 if i % 2 else 1100; return (np.sin(2*np.pi*f*x) * np.exp(-x*70) + rng.standard_normal(len(x))*np.exp(-x*400)*.3) * .5

# ---------- эффекты таймеров ----------
def materialize(f=1800): x = X(.7); r = riser(.5) * .5; d = np.zeros(len(x)); d[:len(r)] += r; g = ding(); j = int(.5*SR); d[j:] += (np.sin(2*np.pi*f*X(.2)) * np.exp(-X(.2)*14))[:len(d)-j] * .8; return d
def tdink(f): x = X(.35); return (np.sin(2*np.pi*f*x) + .4*np.sin(2*np.pi*f*2.01*x)) * np.exp(-x*12) * .5
def ttick(): x = X(.05); return (np.sin(2*np.pi*2400*x) * np.exp(-x*120) + rng.standard_normal(len(x)) * np.exp(-x*500) * .3) * .5
def digipop():  # цифровой «пуф» с пиксельным звоном
    x = X(.6); s = lp(rng.standard_normal(len(x)), 3) * np.exp(-x*14) * .6
    for i, f in enumerate([2600, 3300, 4100, 5200]): j = int(i*.035*SR); s[j:] += (np.sin(2*np.pi*f*x) * np.exp(-x*16))[:len(s)-j] * .25
    return s
def flap(d=.5): x = X(d); n = lp(rng.standard_normal(len(x)), 6); return n * np.abs(np.sin(2*np.pi*9*x)) ** 2 * np.minimum(1, (d - x)*6) * .7
def woof(): x = X(.22); f = 420 - 300*x; v = np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.4 + np.sin(2*np.pi*np.cumsum(f)/SR); return lp(v, 6) * np.sin(np.pi*x/.22) * .7
def slurp(): x = X(.7); n = rng.standard_normal(len(x)); return (n - lp(n, 3)) * (0.3 + 0.7*np.abs(np.sin(2*np.pi*11*x))) * np.sin(np.pi*x/.7) * .35
def vzhik(): x = X(.12); return lp(rng.standard_normal(len(x)), 2) * np.sin(np.pi*x/.12) * .6 + np.sin(2*np.pi*np.cumsum(600 + 2400*x/.12)/SR) * np.sin(np.pi*x/.12) * .15
def skid(d=.45): x = X(d); return np.sin(2*np.pi*np.cumsum(1700 + 200*np.sin(2*np.pi*37*x))/SR) * .2 * np.minimum(1, (d - x)*8) + lp(rng.standard_normal(len(x)), 2) * .25 * np.exp(-x*3)
def ring(d=1.0):
    s = np.zeros(int(d*SR))
    for k in range(int(d/.25)):
        x = X(.18); v = (np.sin(2*np.pi*1400*x) + np.sin(2*np.pi*1750*x)) * np.exp(-x*8) * .3; j = int(k*.25*SR); s[j:j+len(x)] += v[:len(s)-j]
    return s
def balloonpop(): x = X(.4); return lp(rng.standard_normal(len(x)), 1) * np.exp(-x*30) * 1.2 + np.sin(2*np.pi*90*x) * np.exp(-x*20) * .5
def wee(): x = X(.5); return np.sin(2*np.pi*np.cumsum(500 + 900*x/.5)/SR) * np.sin(np.pi*x/.5) * .25
def glitch(d=.4): x = X(d); return np.sign(np.sin(2*np.pi*np.cumsum(80 + 400*(np.floor(x*30) % 3))/SR)) * .25 * np.sin(np.pi*x/d) + lp(rng.standard_normal(len(x)), 1) * .1 * (np.floor(x*25) % 2)
def bassdrop(): x = X(1.6); return np.sin(2*np.pi*np.cumsum(55 + 40*np.exp(-x*6))/SR) * np.exp(-x*2.2) * 1.2
def dingdong(): return np.concatenate([tdink(1318)[:int(.3*SR)] * 1.6, tdink(1046) * 1.6])
def tooter(d=.5): x = X(d); f = 520 + 120*np.sin(2*np.pi*7*x); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * .18 * np.sin(np.pi*x/d)
def shhh(d=.5): x = X(d); n = rng.standard_normal(len(x)); return (n - lp(n, 2)) * np.sin(np.pi*x/d) ** .5 * .35
def breath(d=.6): x = X(d); return lp(rng.standard_normal(len(x)), 8) * np.sin(np.pi*x/d) * .35
def ahh(): x = X(.6); f = 180; return (np.sin(2*np.pi*f*x) + .5*np.sin(2*np.pi*2*f*x) + .3*np.sin(2*np.pi*3*f*x)) * lp(1 + .2*rng.standard_normal(len(x)), 30) * np.sin(np.pi*x/.6) * .15
def boxhum(d, grow=0): x = X(d); a = .2 + grow*x/d*.4; return (np.sin(2*np.pi*48*x) + .6*np.sin(2*np.pi*96*x + np.sin(2*np.pi*3*x)) + .3*np.sign(np.sin(2*np.pi*31*x))) * a * np.minimum(1, x*10)
def ambience(d): x = X(d); n = lp(rng.standard_normal(len(x)), 60); return n * .5 * (0.8 + .2*np.sin(2*np.pi*.1*x))
def keys():
    s = np.zeros(int(1.0*SR))
    for j in [0, int(.05*SR), int(.33*SR), int(.38*SR)]: c = coin(3000 + 1500*rng.random()); s[j:j+len(c)] += c[:len(s)-j] * .5
    return s
def stab2(): x = X(.6); v = sum(np.sign(np.sin(2*np.pi*f*x))*.3 + np.sin(2*np.pi*f*x) for f in [110, 165, 220, 330]); return v * np.exp(-x*5) * .3

# ---------- партитура эффектов ----------
add(0.0, ambience(43.0), .35)
for i in range(16): add(0.1 + i*.27, step(), .2)
add(0.15, whoosh(.4), .5)
add(0.8, materialize(1500), .9)
for i in range(10): add(1.5 + i*.04, tdink(900 + i*170), .45, pan=(i % 3 - 1)*.4)
add(2.4, swish(.3), .3); add(2.7, slap(), .45); add(2.75, breath(.5), .5)
add(3.2, tdink(1200), .5); add(3.3, flap(.6), .5)
add(4.0, tdink(700), .5); add(4.25, tdink(1100), .5); add(4.25, whoosh(.3), .5); add(4.5, tdink(1700), .5)
add(7.0, whoosh(.9), .5); add(7.2, flap(.8), .35)
add(8.5, tdink(700), .4); add(8.95, plop(), .5)
add(9.2, woof(), .6); add(9.3, flap(.5), .4)
add(10.0, whoosh(.5), .7); add(10.4, splash(.5), .35)
for k in range(3): add(12.5 + k*.3, vzhik(), .6)
add(16.0, slurp(), .9); add(16.55, woof(), .5)
add(18.9, thud(), .6); add(18.95, plop(), .3)
add(18.9, riser(.6), .25); add(19.5, tdink(1500), .6); add(19.5, zap(330, 311, .8), .25)
add(23.0, flap(.5), .45); add(23.5, digipop(), .45); add(23.55, coo(), .6); add(23.7, laugh(3), .15)
add(24.5, drone(1.0, 49), .7)
add(25.6, slurp(), .5); add(26.0, ahh(), .9)
x_ = X(2.0); add(27.5, np.sin(2*np.pi*3800*x_) * .06 * np.minimum(1, x_*2), 1.0)
add(29.5, digipop(), 1.0); add(29.5, alarm(1.5), 1.2); add(29.7, splash(.6), .5); add(30.4, whoosh(.4), .4)
for i in range(6): add(30.35 + i*.12, step(), .5)
add(33.1, whoosh(.3), .2)
add(34.8, balloonpop(), 1.0); add(34.8, digipop(), .6); add(34.95, wee(), .7); add(34.8, sparkle(), .3)
add(35.3, swish(.4), .6)
add(36.65, skid(.4), .8); add(37.0, digipop(), .6); add(37.05, ding(), .6)
add(39.8, digipop(), .5); add(39.8, ring(.25), .9)
add(42.6, glitch(.4), .25)
add(43.0, bassdrop(), 1.0); add(43.0, glitch(.5), .5)
add(47.0, rustle(.5), .6); add(47.75, keys(), .8)
for i in range(7): add(49.5 + i*.13, rattle(.12), .6)
add(51.2, boing(170), .6); add(52.2, boing(200), .6)
add(53.0, riser(1.4), .35)
add(54.5, shhh(.5), .8)
add(57.0, breath(.6), .6); add(57.5, breath(.4), .5)
add(57.9, shhh(.3), .5)
add(58.0, digipop(), 1.0); add(58.0, dingdong(), 1.0); add(58.05, tooter(.5), .9); add(58.0, sparkle(), .5)
add(58.5, thud(), .8); add(58.5, slap(), .3)
add(59.4, whoosh(.4), .6)
add(60.1, balloonpop(), .7); add(60.1, cymbal(), .3); add(60.1, sparkle(), .5)
add(64.6, ttick(), 1.0); add(64.6, glitch(.25), .4)
add(64.8, boxhum(1.0), .6); add(65.8, boxhum(1.0, 1), .8); [add(65.8 + i*.11, rattle(.1), .4) for i in range(9)]
add(66.8, stab2(), 1.0); add(66.8, boom(), 1.0); add(66.8, boxhum(.2, 1), .8)
add(68.2, ttick(), .6)
# тики: только при смене цифр у таймеров ≤ 10 с, когда таймер в кадре
TICKS = [13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 20.5, 21.5, 22.5, 24.5, 25.5, 26.5, 27.5, 28.5, 33.8, 36.0, 38.8]
for tt in sorted(set(TICKS)): add(tt, ttick(), .55)
for tt in [48.0 + i for i in range(10)]: add(tt, ttick(), .35)
add(64.8, ttick(), .7); add(65.8, ttick(), .8); add(66.8, ttick(), .9)
# сердцебиение
hb = 44.0
while hb < 57.0: add(hb, heart(), .25 if hb < 47 else .45); hb += .8 if hb < 47 else .7
for tt in [55.0, 56.0, 57.0]: add(tt, heart(), .9)

# ---------- музыка ----------
mus = np.zeros(N)
def madd(at, sig, g=1.0):
    i = int(at*SR); sig = sig[:max(0, N - i)]; mus[i:i+len(sig)] += sig*g
def pluck(f, d=.7):  # Карплус — Стронг: укулеле
    n = int(SR/f); buf = rng.uniform(-1, 1, n); outp = np.zeros(int(d*SR))
    for i in range(len(outp)): outp[i] = buf[i % n]; buf[i % n] = .5*(buf[i % n] + buf[(i+1) % n]) * .996
    return outp * .35
PL = {}
def pl(f, d=.7):
    k = (round(f, 1), d)
    if k not in PL: PL[k] = pluck(f, d)
    return PL[k]
def kick(): x = X(.3); return np.sin(2*np.pi*np.cumsum(50 + 120*np.exp(-x*30))/SR) * np.exp(-x*9)
def shaker(): x = X(.06); n = rng.standard_normal(len(x)); return (n - lp(n, 2)) * np.exp(-x*60) * .12
def wood(): x = X(.08); return np.sin(2*np.pi*1100*x) * np.exp(-x*60) * .3
def pbass(f, d=.3): x = X(d); return (np.sin(2*np.pi*f*x) + .3*np.sin(2*np.pi*2*f*x)) * np.exp(-x*6) * .35
NT = lambda s: 261.63 * 2**(s/12)
CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]  # C G Am F
def themeA(t0, t1, tickp=False):
    b = 60/100; i = 0; tt = t0
    while tt < t1 - 1e-6:
        bar = (i // 4) % 4; ch = CH[bar]; beat = i % 4
        for j, s in enumerate(ch): madd(tt + j*.012, pl(NT(s), .6), .55 if beat in (0, 2) else .35)
        madd(tt + b/2, pl(NT(ch[(beat + 1) % 3] + 12), .4), .3)
        if beat in (0, 2): madd(tt, kick(), .5); madd(tt, pbass(NT(ch[0] - 24)), 1)
        madd(tt + b/2, shaker(), 1); madd(tt, shaker(), .6)
        if tickp: madd(tt, wood(), .6); madd(tt + b/2, wood(), .35)
        tt += b; i += 1
def themeB(t0, t1):
    b = 60/112; i = 0; tt = t0; roots = [57, 57, 53, 52]
    while tt < t1 - 1e-6:
        r = 220 * 2**((roots[(i // 8) % 4] - 69)/12) / 2
        for k in range(2): x = X(b/2*.9); ph = np.cumsum(np.full(len(x), r))/SR; madd(tt + k*b/2, lp(2*(ph % 1) - 1, 10) * np.exp(-x*5) * .4)
        if i % 2 == 0: madd(tt, kick(), .4)
        tt += b; i += 1
    d = t1 - t0; x = X(d); f = 220 * 2**(np.minimum(x/d*7, 7)/12); ph = np.cumsum(f)/SR
    madd(t0, (lp(2*(ph % 1) - 1, 6) + lp(2*((ph*1.5) % 1) - 1, 6)*.6) * .06 * (x/d) ** 1.5)
def fanfare(t0, t1):
    b = 60/120; tt = t0; i = 0; prog = [[0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19], [0, 4, 7, 12]]
    while tt < t1 - 1e-6:
        ch = prog[(i // 4) % 4]
        if i % 2 == 0:
            x = X(b*1.8); v = sum(lp(2*((np.cumsum(np.full(len(x), NT(s)))/SR) % 1) - 1, 8) for s in ch); madd(tt, v * np.exp(-x*1.6) * np.minimum(1, x*40) * .09)
        madd(tt, kick(), .6); madd(tt + b/2, shaker(), 1.5)
        for k in range(2): madd(tt + k*b/2, coin(3000 + 600*(i % 3))[:int(.2*SR)], .12)
        tt += b; i += 1
themeA(0.0, 33.0); themeA(33.0, 43.0, True)
themeB(44.0, 57.0)
fanfare(58.0, 64.6)
madd(64.8, drone(2.2, 41), .9)
mus = mus / (np.max(np.abs(mus)) + 1e-9) * .5
env = np.ones(N)
def quiet(a, b, g=0.0): ia, ib = int(a*SR), int(b*SR); env[ia:ib] = np.minimum(env[ia:ib], g)
for a, b, g in [(1.5, 1.62, .15), (16.25, 16.75, 0), (27.5, 29.5, 0), (43.0, 44.0, 0), (57.0, 58.0, 0), (64.6, 68.5, 1.0)]: quiet(a, b, g)
env = lp(env, int(.02*SR)); mus = mus * env
mus[int(43.0*SR):int(44.0*SR)] = 0; mus[int(64.6*SR):int(64.8*SR)] = 0; mus[int(67.0*SR):] = 0
out[int(67.0*SR):int(68.15*SR)] = 0

def save(fn, a):
    a = a / (np.max(np.abs(a)) + 1e-9) * .89
    with wave.open(fn, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
save(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', out)
save(sys.argv[2] if len(sys.argv) > 2 else 'music.wav', np.stack([mus, mus], 1))
print('ok', DUR)
