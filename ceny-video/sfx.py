# Звук для «Цены ×10» (numpy): эффекты и синтезированная музыка (без чужих треков) -> два wav, 65.6 с, 44.1 кГц, стерео.
# python3 sfx.py sfx.wav music.wav
import numpy as np, wave, sys
SR = 44100; DUR = 65.6; N = int(SR * DUR); rng = np.random.default_rng(11)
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

# ---------- музыка (синтез, 128 BPM, после каждого скачка +1 полутон и плотнее) ----------
mus = np.zeros(N); BEAT = 60/128
def kick(): x = X(.3); return np.sin(2*np.pi*np.cumsum(50 + 120*np.exp(-x*30))/SR) * np.exp(-x*9)
def hat(): x = X(.05); n = rng.standard_normal(len(x)); return (n - lp(n, 2)) * np.exp(-x*90) * .25
def snare(): x = X(.2); return (lp(rng.standard_normal(len(x)), 2) * .7 + np.sin(2*np.pi*190*x)*.4) * np.exp(-x*22)
def bassn(f, d): x = X(d); ph = np.cumsum(np.full(len(x), f))/SR; saw = 2*(ph % 1) - 1; return lp(saw, 8) * np.minimum(1, x*200) * np.exp(-x*3) * .35
def stab(f, d=.18): x = X(d); v = sum(np.sign(np.sin(2*np.pi*f*k*x))*.5 + np.sin(2*np.pi*f*k*x) for k in [1, 1.26, 1.5]); return v * np.exp(-x*14) * .05
def madd(at, sig, g=1.0):
    i = int(at*SR); sig = sig[:max(0, N - i)]; mus[i:i+len(sig)] += sig*g
PROG = [0, 0, -4, -2]  # i–i–VI–VII
def segs(t0, t1, semi, lvl):
    b = t0
    while b < t1 - 1e-6:
        n = int(round((b - 5.0)/BEAT)); bar = (n // 4) % 4; root = 110 * 2**((semi + PROG[bar])/12)
        madd(b, kick(), .9)
        if lvl >= 1: madd(b + BEAT/2, hat(), 1)
        if lvl >= 2 and n % 2 == 1: madd(b, snare(), .6)
        if lvl >= 3: madd(b + BEAT/4, hat(), .7); madd(b + 3*BEAT/4, hat(), .7)
        madd(b, bassn(root, BEAT*.45)); madd(b + BEAT/2, bassn(root*(2 if lvl >= 2 else 1), BEAT*.4), .8)
        if lvl >= 1 and n % 2 == 0: madd(b + BEAT/2, stab(root*2))
        b += BEAT
# интро-пульс 0–5 (тише), затем стадии
segs(0.0, 4.6, 0, 0)
segs(5.0, 15.0, 0, 1); segs(15.0, 25.0, 1, 2); segs(25.0, 35.0, 2, 3); segs(35.0, 44.9, 3, 3); segs(46.6, 50.0, 3, 0)
segs(50.0, 55.0, 4, 1); segs(57.0, 62.3, -2, 0)
mus = mus / (np.max(np.abs(mus)) + 1e-9) * .5
# тишина и ducking музыки в ключевых местах
env = np.ones(N)
def quiet(a, b, g=0.0, f=.05):
    ia, ib = int(a*SR), int(b*SR); env[ia:ib] = np.minimum(env[ia:ib], g)
for a, b, g in [(45.0, 46.6, 0), (55.0, 57.0, 0), (18.0, 21.5, .45), (26.2, 27.6, .35), (36.9, 38.8, .3), (42.0, 45.0, .5), (51.6, 55.0, .55), (57.0, 62.3, .55)]: quiet(a, b, g)
env = lp(env, int(.03*SR)); mus = mus * env

# ---------- партитура эффектов ----------
add(0.0, boom(), 1.0); add(0.0, riser(.6)[::-1], .3); add(0.3, notif(), .6)
add(1.2, whoosh(.3), .8); add(1.75, flaproll(.45), .9); add(2.2, ding(), .7); add(1.95, pop(), .5)
add(2.55, swish(.4), .6)
add(4.6, siren(.6), .8); add(4.6, boom(), .6); add(5.0, alarm(.5), .5); add(5.0, cymbal(), .4)
add(5.2, whoosh(.35), .7); add(5.75, boing(150), .5); add(5.2, rattle(5.2), .9); add(10.5, whoosh(.4), .6); add(10.5, rattle(4.5), .8)
for t0 in [6.75, 7.25, 7.75, 8.95, 9.45, 9.95]: add(t0, swish(.3), .35); add(t0 + .35, thud(), .5); add(t0 + .35, scan(), .7)
add(9.95 + .4, cash(), .5)
add(10.7, sparkle(), .25); add(13.2, creak(.8), .5); add(13.3, swish(.6), .4)
for J in [15, 25, 35, 45, 55]:
    add(J, siren(1.0 if J < 45 else .45), 1.0); add(J, flaproll(.55), 1.0); add(J, boom(), .7)
add(16.0, boing(200), .6); add(16.0, whoosh(.3), .5)
for i in range(4): add(18.5 + i*.375, flaproll(.25), .5); add(18.5 + i*.375, whoosh(.25), .3)
for i in range(4): add(20.0 + i*.38, heart(), .7)
add(21.5, whoosh(.3), .4); add(21.75, flaproll(.5), .8); add(22.25, ding(), .4); add(23.0, rattle(2.0), .8)
add(26.2, heart(), .7); add(26.7, heart(), .7); add(27.2, heart(), .7)
add(29.7, crash(), .9); add(29.8, avalanche(1.3), .9); add(29.8, rattle(.6), .8)
for i in range(6): add(30.3 + i*.22 + .25, plop(), .5); add(30.3 + i*.22, step(), .7)
add(31.25, whoosh(.3), .5); add(31.45, splash(.5), .5)
add(31.8, choir(1.4, 440), 1.0); add(33.15, swish(.3), .4)
for i in range(4): add(33.6 + i*.1, step(), .6)
add(34.05, crash(), .9); add(34.05, boing(140), .6); add(34.05, clink(), .5)
add(36.6, thud(), .8); add(36.9, swish(1.0), .3); add(37.9, thud(), .7); add(37.9, plop(), .4)
add(38.8, choir(1.4, 523), 1.0); add(38.8, cymbal(), .3)
add(41.0, whoosh(.4), .6); add(41.0, swish(.9), .5); add(41.0, creak(.9), .2)
for i, tt in enumerate([42.1, 43.22, 44.34]): add(tt, ctick(i + 2), .9)
for i in range(30): add(42.0 + i*.1, tictoc(i), .25)
add(45.3, decline(), .9)
add(45.45, crickets(1.15), .9); add(46.8, crickets(1.6), .7)
add(48.5, whoosh(.3), .4); add(49.45, rustle(.3), .6)
add(50.85, scan(), .8); add(50.9, ding(), .3)
for i in range(10): add(51.9 + i*.27, rustle(.12), .35)
add(54.2, ctick(3), .7); add(54.6, ctick(4), .8)
add(55.45, trombone(), 1.0)
add(57.0, whoosh(.3), .5); add(57.05, boing(220), .3); add(57.8, riser(.6)[::-1], .2); add(58.0, drone(4.3, 55), .8)
add(62.4, chord(3.2), 1.0); add(62.4, cymbal(), .35); add(62.4, boom(), .5); add(63.3, pop(), .5)
add(65.0, siren(.5), .5); add(65.0, flaproll(.5), .6)

def save(fn, a):
    a = a / (np.max(np.abs(a)) + 1e-9) * .89
    with wave.open(fn, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
save(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', out)
save(sys.argv[2] if len(sys.argv) > 2 else 'music.wav', np.stack([mus, mus], 1))
print('ok', DUR)
