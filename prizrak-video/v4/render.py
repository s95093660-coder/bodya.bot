import numpy as np, cv2, json, math, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FPS = 30
OW, OH = 1080, 1920
SC = 2  # master scale
TL = json.load(open('../timeline.json'))
ENV = json.load(open('../env.json'))
LINES = TL['lines']
SHOTS = TL['shots']
M_FULL = np.array(Image.open('m_full.png').convert('RGB'))
M_EMPTY = np.array(Image.open('m_empty.png').convert('RGB'))
FONT = '../fonts/Inter-ExtraBold.otf'
F_SUB = ImageFont.truetype(FONT, 60)
F_UI = ImageFont.truetype(FONT, 34)
F_UIs = ImageFont.truetype(FONT, 28)
F_BIG = ImageFont.truetype(FONT, 46)
T_DOOR = 40.92  # Tamara appears

# ---------- characters (orig 720x1280 coords) ----------
CH = {
    'G': dict(mouth=(387, 335), mw=34, open=7.5, skin=(372, 310),
              eyes=[(364, 296, 10, 6), (393, 285, 9, 6)], lid='skin'),
    'F': dict(mouth=(566, 203), mw=38, open=8, eyes=[(542, 184, 4, 4), (561, 186, 4, 4)], lid='dot'),
    'L': dict(mouth=(128, 684), mw=16, open=5.5, skin=(132, 668),
              eyes=[(116, 652, 9, 6), (146, 655, 8, 6)], lid='skin'),
    'T': dict(mouth=(136, 306), mw=22, open=6.5, eyes=[], lid=None),
}
GOSHA_BODY = (380, 470, 175, 430)  # ellipse cx,cy,rx,ry

# ---------- slipper sprite ----------
def make_slipper():
    x0, y0, x1, y1 = 410, 786, 482, 878
    p = M_FULL[y0 * SC:y1 * SC, x0 * SC:x1 * SC].copy()
    pts = [(140,215),(165,200),(185,208),(200,238),(206,290),(214,328),(300,288),(332,298),(372,380),(392,460),(386,512),(350,534),(300,524),(240,482),(190,400),(160,320),(138,258)]
    poly = np.array([[((380 + px / 4) - x0) * SC, ((740 + py / 4) - y0) * SC] for px, py in pts], np.int32)
    m = np.zeros(p.shape[:2], np.uint8); cv2.fillPoly(m, [poly], 255)
    pi = p.astype(np.int32); teal = (pi[..., 1] > pi[..., 0] + 15)
    m[teal] = 0
    m = cv2.GaussianBlur(m, (3, 3), 0)
    return Image.fromarray(np.dstack([p, m]), 'RGBA')
SLIPPER = make_slipper()

# ---------- helpers ----------
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def ease(t):
    t = min(1, max(0, t)); return t * t * (3 - 2 * t)

def env_at(lid, t):
    for l in LINES:
        if l['id'] == lid:
            e = ENV[lid]; i = int((t - l['t0']) * 60)
            if 0 <= i < len(e):
                mx = max(e) or 1
                return min(1, e[i] / mx * 1.25)
    return 0

def speaking(who, t):
    best = 0
    for l in LINES:
        if l['who'] == who and l['t0'] - 0.05 <= t <= l['t1'] + 0.05:
            best = max(best, env_at(l['id'], t))
    return best

def line_at(t):
    for l in LINES:
        if l['t0'] - 0.03 <= t <= l['t1'] + 0.12:
            return l
    return None

def shot_at(t):
    for i, s in enumerate(SHOTS):
        if s['t0'] <= t < s['t1']:
            return i, s
    return len(SHOTS) - 1, SHOTS[-1]

random.seed(7)
BLINKS = {}
for k in 'GLF':
    ts = []; x = random.uniform(0.6, 2)
    while x < 61:
        ts.append(x); x += random.uniform(2.2, 4.2)
    BLINKS[k] = ts

def blinking(k, t):
    return any(0 <= t - b < 0.13 for b in BLINKS.get(k, []))

# ---------- camera plans ----------
TWO = (455, 560, 520)
GCU = (386, 340, 300)
FCU = (560, 262, 300)
LCU = (150, 690, 280)
TCU = (128, 330, 280)
SLIP = (446, 815, 240)
DOOR = (185, 470, 380)
WIDE = (360, 640, 720)

def lerp3(a, b, k):
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))

def z(c, f):  # zoom: f<1 tighter
    return (c[0], c[1], c[2] * f)

PLAN = {
    '1a': ('cam', GCU, z(GCU, 0.86)),
    '1b': ('cam', FCU, z(FCU, 0.9)),
    '1c': ('cam', z(GCU, 0.8), z(GCU, 0.74)),
    '2': ('cam', TWO, TWO),
    '3': ('cam', TWO, z((420, 480, 520), 0.72)),
    '4': ('cam', LCU, LCU),
    '5': ('cam', LCU, z(LCU, 0.9)),
    '6': ('cam', z(GCU, 0.85), z(GCU, 0.8)),
    '7': ('phone', 0),
    '8': ('cam', z(GCU, 0.8), z(GCU, 0.7)),
    '9': ('cam', z(LCU, 0.95), z(LCU, 0.85)),
    '10a': ('cam', GCU, (386, 360, 300)),
    '10b': ('phone', 1),
    '11': ('cam', z(FCU, 0.9), z(FCU, 0.86)),
    '12': ('cam', TWO, z(TWO, 0.93)),
    '13a': ('phone', 2),
    '13b': ('cam', (420, 600, 300), SLIP),
    '14': ('cam', GCU, z(GCU, 0.9)),
    '15': ('cam', LCU, z(LCU, 0.9)),
    '16': ('cam', z(GCU, 0.75), z(GCU, 0.62)),
    '17': ('cam', z(LCU, 0.9), z(LCU, 0.9)),
    '18a': ('meter', 0),
    '18b': ('cam', FCU, z(FCU, 0.85)),
    '18c': ('cam', DOOR, z(DOOR, 0.92)),
    '18d': ('cam', TCU, z(TCU, 0.88)),
    '18e': ('cam', TWO, z(TWO, 1.0)),
    '18f': ('cam', GCU, z(GCU, 0.9)),
    '19': ('cam', z(TCU, 0.95), z(TCU, 0.82)),
    '20': ('cam', z(GCU, 0.9), z(GCU, 0.8)),
    '21': ('cam', TCU, z(TCU, 0.9)),
    '22': ('cam', z(TCU, 0.75), z(TCU, 0.68)),
    '23': ('cam', TWO, z(WIDE, 0.95)),
    '24': ('cam', z(TCU, 1.05), z(TCU, 0.95)),
}
SHAKE = {'3': 7, '8': 5, '16': 12, '18c': 16, '22': 10, '13a': 0}

def crop_rect(c):
    cx, cy, w = c
    h = w * 16 / 9
    if w > 720: w = 720; h = 1280
    if h > 1280: h = 1280; w = h * 9 / 16
    x0 = min(max(cx - w / 2, 0), 720 - w)
    y0 = min(max(cy - h / 2, 0), 1280 - h)
    return x0, y0, w, h

# ---------- frame building ----------
def base_view(t, cam, src):
    x0, y0, w, h = crop_rect(cam)
    s = OW / w
    # affine from master to output
    A = np.array([[s / SC, 0, -x0 * s], [0, s / SC, -y0 * s]], np.float32)
    fr = cv2.warpAffine(src, A, (OW, OH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    def P(x, y):
        return ((x - x0) * s, (y - y0) * s)
    return fr, P, s

def warp_mouth(fr, P, s, who, a):
    c = CH[who]; mx, my = P(*c['mouth']); mw = c['mw'] * s; A = a * c['open'] * s
    if A < 0.5: return
    x0 = int(max(mx - 1.8 * mw, 0)); x1 = int(min(mx + 1.8 * mw, OW))
    y0 = int(max(my - 0.8 * mw, 0)); y1 = int(min(my + 2.6 * mw, OH))
    if x1 <= x0 or y1 <= y0: return
    X, Y = np.meshgrid(np.arange(x0, x1, dtype=np.float32), np.arange(y0, y1, dtype=np.float32))
    wx = np.exp(-((X - mx) / (0.62 * mw)) ** 2)
    wy = sstep(my - 0.12 * mw, my + 0.08 * mw, Y) * (1 - sstep(my + 0.5 * mw, my + 2.3 * mw, Y))
    mapy = Y - A * wx * wy
    fr[y0:y1, x0:x1] = cv2.remap(fr, X, mapy.astype(np.float32), cv2.INTER_LINEAR)

def draw_blink(fr, P, s, who):
    c = CH[who]
    for (ex, ey, rx, ry) in c['eyes']:
        x, y = P(ex, ey)
        if c['lid'] == 'dot':
            cv2.circle(fr, (int(x), int(y)), int(rx * s + 2), (10, 8, 10), -1, cv2.LINE_AA)
            cv2.line(fr, (int(x - rx * s), int(y)), (int(x + rx * s), int(y)), (235, 235, 230), max(2, int(s)), cv2.LINE_AA)
        else:
            sx, sy = P(*c['skin'])
            if not (0 <= sx < OW and 0 <= sy < OH): continue
            col = tuple(int(v) for v in fr[int(sy), int(sx)])
            cv2.ellipse(fr, (int(x), int(y)), (int(rx * s * 1.15), int(ry * s * 1.3)), 0, 0, 360, col, -1, cv2.LINE_AA)
            cv2.ellipse(fr, (int(x), int(y + ry * s * 0.2)), (int(rx * s * 1.1), int(ry * s * 0.6)), 0, 10, 170, (40, 25, 25), max(2, int(s * 0.9)), cv2.LINE_AA)

def body_float(fr, P, s, t, amp):
    cx, cy, rx, ry = GOSHA_BODY
    px, py = P(cx, cy); RX, RY = rx * s, ry * s
    x0 = int(max(px - RX * 1.3, 0)); x1 = int(min(px + RX * 1.3, OW))
    y0 = int(max(py - RY * 1.25, 0)); y1 = int(min(py + RY * 1.25, OH))
    if x1 <= x0 or y1 <= y0: return
    X, Y = np.meshgrid(np.arange(x0, x1, dtype=np.float32), np.arange(y0, y1, dtype=np.float32))
    d = ((X - px) / RX) ** 2 + ((Y - py) / RY) ** 2
    m = 1 - sstep(0.55, 1.35, d)
    dy = amp * s * math.sin(t * 2 * math.pi / 2.4)
    dx = amp * 0.4 * s * math.sin(t * 2 * math.pi / 3.1)
    fr[y0:y1, x0:x1] = cv2.remap(fr, (X - dx * m).astype(np.float32), (Y - dy * m).astype(np.float32), cv2.INTER_LINEAR)

def glow(fr, P, s, k, col=(120, 255, 230)):
    if k <= 0.01: return
    cx, cy, rx, ry = GOSHA_BODY
    px, py = P(cx, cy)
    sm = 4
    m = np.zeros((OH // sm, OW // sm), np.float32)
    cv2.ellipse(m, (int(px / sm), int(py / sm)), (int(rx * s / sm), int(ry * s / sm)), 0, 0, 360, 1, -1)
    m = cv2.GaussianBlur(m, (0, 0), 60 * s / sm / 3.6 + 4)
    m = cv2.resize(m, (OW, OH))[..., None]
    add = m * k * np.array(col, np.float32) * 0.35
    np.add(fr, add, out=fr, casting='unsafe') if fr.dtype == np.float32 else None
    return add

# ---------- grading ----------
def make_lut():
    x = np.arange(256, dtype=np.float32)
    def con(v): return np.clip((v - 128) * 1.15 + 128, 0, 255)
    r = con(np.minimum(255, x * 1.12 + 8)); g = con(x * 0.95); b = con(x * 0.72)
    return [r.astype(np.uint8), g.astype(np.uint8), b.astype(np.uint8)]
LUT = make_lut()
vig = np.zeros((OH // 4, OW // 4), np.float32)
cv2.ellipse(vig, (OW // 8, OH // 8), (int(OW / 8 * 1.55), int(OH / 8 * 1.25)), 0, 0, 360, 1, -1)
VIG = cv2.resize(cv2.GaussianBlur(vig, (0, 0), 50), (OW, OH))[..., None]
VIG = 0.35 + 0.65 * VIG
VCOL = np.array([25, 8, 6], np.float32)

def grade(fr):
    out = np.empty_like(fr)
    for i in range(3): out[..., i] = LUT[i][fr[..., i]]
    o = out.astype(np.float32) * VIG + VCOL * (1 - VIG)
    return o

# ---------- overlays ----------
def heart(d, x, y, r, col):
    d.ellipse((x - r, y - r, x, y), fill=col); d.ellipse((x, y - r, x + r, y), fill=col)
    d.polygon([(x - r, y - r * 0.4), (x + r, y - r * 0.4), (x, y + r)], fill=col)

def flakes(img, t, t0, P, s):
    d = ImageDraw.Draw(img)
    rnd = random.Random(3)
    for i in range(40):
        x = rnd.uniform(320, 450); y0 = rnd.uniform(210, 260); sp = rnd.uniform(25, 60)
        tt = t - t0 - rnd.uniform(0, 0.3)
        if tt < 0: continue
        px, py = P(x + 6 * math.sin(tt * 4 + i), y0 + sp * tt * 1.6)
        r = rnd.uniform(2, 4.5) * s / 2.5
        d.ellipse((px - r, py - r, px + r, py + r), fill=(245, 245, 240))

CHATS = [
    [('kotik228', 'ЧТО ЗА ФИЛЬТР', (255, 120, 160)), ('vasya_pro', 'треники топ', (120, 200, 255)),
     ('lena.mm', 'он реально прозрачный', (255, 210, 90)), ('max_007', 'у-у-у))', (150, 255, 150)),
     ('baba_zina', 'перекрестись, Лиза', (255, 160, 90))],
    [('dimon', 'ГРУСТНЕЕ НАДО', (120, 200, 255)), ('kotik228', 'дайте ему пледик', (255, 120, 160)),
     ('nastya', 'хочу такого соседа', (255, 210, 90)), ('lena.mm', 'плачу', (150, 255, 150))],
    [('vasya_pro', 'тапок 10/10', (120, 200, 255)), ('nastya', 'а где второй??', (255, 210, 90)),
     ('dimon', 'клетчатый как у деда', (150, 255, 150))],
]
PHONE_CAM = [(386, 360, 330), (386, 360, 330), (446, 830, 200)]
VIEWERS = [(1204, 4870), (4870, 18300), (18300, 25100)]

def rr(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

def phone_frame(t, idx, t0, t1):
    # background: blurred two-shot
    bg, P, s = base_view(t, TWO, M_EMPTY)
    bg = cv2.GaussianBlur(bg, (0, 0), 18)
    bg = grade(bg) * 0.55
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8))
    k = ease((t - t0) / 0.25)
    PW, PH = 760, 1400
    px = (OW - PW) // 2; py = int((OH - PH) // 2 + (1 - k) * 300) - 40
    # screen content
    cam = PHONE_CAM[idx]
    cam = (cam[0], cam[1] + 6 * math.sin(t * 3), cam[2] * (1 - 0.04 * (t - t0)))
    scr, P2, s2 = base_view(t, cam, M_EMPTY)
    who_sp = speaking('G', t)
    if who_sp > 0 and idx != 2: warp_mouth(scr, P2, s2, 'G', who_sp)
    if idx != 2 and blinking('G', t): draw_blink(scr, P2, s2, 'G')
    scr = grade(scr)
    SW, SH = PW - 40, PH - 60
    scr = cv2.resize(np.clip(scr, 0, 255).astype(np.uint8), (SW, int(SW * 16 / 9)))[:SH]
    d = ImageDraw.Draw(img)
    rr(d, (px + 10, py + 18, px + PW + 10, py + PH + 18), 70, fill=(0, 0, 0))
    rr(d, (px, py, px + PW, py + PH), 70, fill=(22, 28, 30), outline=(70, 80, 82), width=4)
    simg = Image.fromarray(scr)
    mask = Image.new('L', simg.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, SW, SH), 50, fill=255)
    img.paste(simg, (px + 20, py + 30), mask)
    d = ImageDraw.Draw(img, 'RGBA')
    sx, sy = px + 20, py + 30
    d.rounded_rectangle((sx + 260, sy + 14, sx + 460, sy + 44), 15, fill=(0, 0, 0, 255))
    # LIVE pill
    d.rounded_rectangle((sx + 30, sy + 70, sx + 150, sy + 118), 12, fill=(235, 40, 60, 255))
    d.text((sx + 46, sy + 76), 'LIVE', font=F_UI, fill='white')
    v0, v1 = VIEWERS[idx]; vv = int(v0 + (v1 - v0) * min(1, (t - t0) / max(0.3, t1 - t0)))
    d.rounded_rectangle((sx + 162, sy + 70, sx + 380, sy + 118), 12, fill=(0, 0, 0, 140))
    d.text((sx + 178, sy + 78), f'{vv:,}'.replace(',', ' ') + ' смотрят', font=F_UIs, fill='white')
    d.text((sx + 30, sy + 130), '@liza_ne_budit', font=F_UIs, fill=(255, 255, 255, 220))
    # chat
    msgs = CHATS[idx]
    n = int((t - t0) / 0.32) + 1
    shown = msgs[:min(n, len(msgs))][-4:]
    yb = sy + SH - 120
    for j, (nick, txt, col) in enumerate(reversed(shown)):
        y = yb - j * 92
        w = d.textlength(txt, font=F_UI) + 60
        w = max(w, d.textlength(nick, font=F_UIs) + 60)
        d.rounded_rectangle((sx + 24, y - 40, sx + 24 + w, y + 46), 22, fill=(0, 0, 0, 150))
        d.text((sx + 48, y - 34), nick, font=F_UIs, fill=col)
        d.text((sx + 48, y - 2), txt, font=F_UI, fill='white')
    # hearts
    rnd = random.Random(idx)
    nh = 18 if idx == 1 else 8
    for i in range(nh):
        st = rnd.uniform(0, max(0.2, t1 - t0)); tt = t - t0 - st
        if tt < 0 or tt > 1.6: continue
        x = sx + SW - 90 + 40 * math.sin(tt * 5 + i); y = sy + SH - 60 - tt * 520
        a = int(255 * (1 - tt / 1.6))
        heart(d, x, y, 22 + rnd.uniform(0, 12), (255, 60 + rnd.randint(0, 80), 120, a))
    return np.array(img).astype(np.float32)

def meter_frame(t, t0, spin=1.0):
    bg, P, s = base_view(t, (300, 160, 400), M_EMPTY)
    bg = cv2.GaussianBlur(bg, (0, 0), 10); bg = grade(bg) * 0.7
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    k = ease((t - t0) / 0.2)
    jx = random.Random(int(t * 30)).uniform(-4, 4) * spin
    cx, cy = OW // 2 + jx, 800 + (1 - k) * 60
    W, H = 700, 900
    L, T_ = cx - W / 2, cy - H / 2
    d.rounded_rectangle((L + 14, T_ + 18, L + W + 14, T_ + H + 18), 40, fill=(20, 8, 6))
    d.rounded_rectangle((L, T_, L + W, T_ + H), 40, fill=(206, 200, 186), outline=(30, 20, 18), width=9)
    d.rounded_rectangle((L + 50, T_ + 60, L + W - 50, T_ + 380), 26, fill=(170, 190, 196), outline=(30, 20, 18), width=7)
    # digits
    val = 4815.0 + (t - t0) * 37 * spin
    digs = f'{val:08.2f}'.replace('.', '')
    dw = 70; x0 = cx - dw * len(digs) / 2
    d.rectangle((x0 - 10, T_ + 110, x0 + dw * len(digs) + 10, T_ + 220), fill=(20, 18, 18))
    FD = ImageFont.truetype(FONT, 78)
    for i, ch in enumerate(digs):
        col = (240, 240, 235) if i < len(digs) - 2 else (240, 70, 60)
        frac = (val * 100 / (10 ** (len(digs) - 1 - i))) % 1 if i >= len(digs) - 2 else 0
        yo = -frac * 90 if i == len(digs) - 1 else 0
        d.text((x0 + i * dw + 12, T_ + 118 + yo), ch, font=FD, fill=col)
        if i == len(digs) - 1:
            d.text((x0 + i * dw + 12, T_ + 118 + yo + 90), str((int(ch) + 1) % 10), font=FD, fill=col)
    d.rectangle((x0 - 10, T_ + 60, x0 + dw * len(digs) + 10, T_ + 110), fill=(170, 190, 196))
    d.rectangle((x0 - 10, T_ + 220, x0 + dw * len(digs) + 10, T_ + 270), fill=(170, 190, 196))
    d.rectangle((x0 - 10, T_ + 110, x0 + dw * len(digs) + 10, T_ + 220), outline=(30, 20, 18), width=6)
    d.text((cx - 60, T_ + 290), 'кВт·ч', font=F_BIG, fill=(30, 20, 18))
    # disk slot
    d.rounded_rectangle((L + 110, T_ + 470, L + W - 110, T_ + 540), 30, fill=(30, 28, 28), outline=(30, 20, 18), width=5)
    ph = (t - t0) * 9 * spin
    for j in range(3):
        mxp = cx + math.sin(ph + j * 2.1) * (W / 2 - 150)
        if math.cos(ph + j * 2.1) > 0:
            d.rectangle((mxp - 12, T_ + 478, mxp + 12, T_ + 532), fill=(230, 50, 45))
    for j in range(2):
        d.ellipse((L + 90 + j * (W - 220), T_ + 720, L + 130 + j * (W - 220), T_ + 760), fill=(120, 110, 100), outline=(30, 20, 18), width=4)
    d.rectangle((cx - 110, T_ + 620, cx + 110, T_ + 680), fill=(150, 30, 30), outline=(30, 20, 18), width=4)
    d.text((cx - 70, T_ + 626), '220 В', font=F_BIG, fill=(250, 230, 220))
    return np.array(img).astype(np.float32)

def subs(img, t):
    l = line_at(t)
    if not l: return
    txt = l['text']
    d = ImageDraw.Draw(img)
    words = txt.split(); lines = []; cur = ''
    for w in words:
        tst = (cur + ' ' + w).strip()
        if d.textlength(tst, font=F_SUB) > 860 and cur: lines.append(cur); cur = w
        else: cur = tst
    lines.append(cur)
    y = 1170 - len(lines) * 36
    for ln in lines:
        w = d.textlength(ln, font=F_SUB)
        d.text(((OW - w) / 2, y), ln, font=F_SUB, fill='white', stroke_width=7, stroke_fill='black')
        y += 74

# ---------- main frame ----------
def frame(t):
    i, sh = shot_at(t)
    sid = sh['id']; t0, t1 = sh['t0'], sh['t1']
    pl = PLAN[sid]
    if pl[0] == 'phone':
        out = phone_frame(t, pl[1], t0, t1)
    elif pl[0] == 'meter':
        out = meter_frame(t, t0)
    else:
        k = ease((t - t0) / max(0.01, t1 - t0))
        cam = lerp3(pl[1], pl[2], k)
        # handheld drift
        cam = (cam[0] + 2.2 * math.sin(t * 0.9) + 1.2 * math.sin(t * 2.3),
               cam[1] + 1.8 * math.sin(t * 1.1 + 1), cam[2])
        amp = SHAKE.get(sid, 0)
        if amp:
            dec = max(0, 1 - (t - t0) / 0.6) if sid in ('16', '18c', '22') else 1
            r = random.Random(int(t * 60))
            cam = (cam[0] + r.uniform(-1, 1) * amp * dec, cam[1] + r.uniform(-1, 1) * amp * dec, cam[2])
        src = M_FULL if t >= T_DOOR else M_EMPTY
        fr, P, s = base_view(t, cam, src)
        body_float(fr, P, s, t, 5 if sid != '10a' else 3)
        for who in 'GFLT':
            if who == 'T' and t < T_DOOR: continue
            a = speaking(who, t)
            if who == 'G' and sid == '3': a = max(a, 0.6)
            if a > 0: warp_mouth(fr, P, s, who, a)
        for who in 'GFL':
            if blinking(who, t): draw_blink(fr, P, s, who)
        out = grade(fr)
        # ghost glow
        gk = 0.07 + 0.04 * math.sin(t * 3)
        if sid == '3': gk = 0.35 + 0.2 * math.sin(t * 25)
        if sid == '10a': gk = 0.0
        if sid == '23': gk = 0.05 + 0.05 * math.sin(t * 9)
        glow(out, P, s, gk)
        # ring light: from end of shot 5 to shot 6
        if (sid == '5' and t > t1 - 0.5) or sid == '6':
            kk = 1 if sid == '6' else ease((t - (t1 - 0.5)) / 0.12)
            out = out * (1 - 0.25 * kk) + np.array([255, 250, 245], np.float32) * 0.25 * kk
            if sid == '6' and t - t0 < 0.08: out = out * 0.3 + 255 * 0.7
        # lamp flicker (shot 2)
        if sid == '2':
            fl = 0.35 if int(t * 20) % 3 else 1.0
            out = out * fl
        # door flash
        if sid == '18c' and 0 <= t - T_DOOR < 0.1:
            out = out * 0.4 + 255 * 0.6
        img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
        if sid == '1c': flakes(img, t, t0, P, s)
        if sid == '14':
            d = ImageDraw.Draw(img, 'RGBA'); rnd = random.Random(14)
            for j in range(26):
                st = rnd.uniform(0, 1.2); tt = t - t0 - st
                if 0 <= tt < 1.4:
                    heart(d, rnd.uniform(60, 1020) + 30 * math.sin(tt * 4 + j), 1950 - tt * 900 * rnd.uniform(0.8, 1.3),
                          rnd.uniform(25, 50), (255, rnd.randint(40, 120), 120, int(230 * (1 - tt / 1.4))))
        if sid == '24':
            x, y = P(92, 418)
            sl = SLIPPER.resize((int(SLIPPER.width * s / SC * 1.35), int(SLIPPER.height * s / SC * 1.35)))
            sl = sl.rotate(25 + 6 * math.sin(t * 8), expand=True, resample=Image.BICUBIC)
            img.paste(sl, (int(x - sl.width / 2), int(y - sl.height / 2)), sl)
        out = np.array(img).astype(np.float32)
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    subs(img, t)
    return img

if __name__ == '__main__':
    if sys.argv[1] == 'sheet':
        ts = [float(x) for x in sys.argv[2].split(',')]
        ims = [frame(t).resize((270, 480)) for t in ts]
        cols = 8; rows = (len(ims) + cols - 1) // cols
        S = Image.new('RGB', (cols * 270, rows * 480))
        for j, im in enumerate(ims): S.paste(im, ((j % cols) * 270, (j // cols) * 480))
        S.save(sys.argv[3])
    elif sys.argv[1] == 'one':
        frame(float(sys.argv[2])).save(sys.argv[3])
    else:
        out = sys.argv[2]; a = float(sys.argv[3]); b = float(sys.argv[4])
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}',
                              '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
                              '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        n0 = int(round(a * FPS)); n1 = int(round(b * FPS))
        for n in range(n0, n1):
            p.stdin.write(frame(n / FPS).tobytes())
        p.stdin.close(); p.wait()
