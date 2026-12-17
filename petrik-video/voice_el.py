# Озвучка ElevenLabs (Nikolay) + 4 паузы под песенку «Петрик» (как в референсе), пауза под баннер, длина ровно TARGET -> voice.wav + timeline.json. Реплики из script.txt, слова по whisper (nar_w.json).
# python3 voice_el.py <dir с nar.mp3, nar_w.json, script.txt> <out voice.wav>
import json, re, difflib, subprocess, sys, wave, numpy as np
D, OUT = sys.argv[1], sys.argv[2]; TLP = __file__.rsplit('/', 1)[0] + '/timeline.json'
SR = 48000; F1 = 1.25; F2 = 1.25; GAP = 0.13; MAXP = 0.14; SPLIT = 'N14'; PB = 0.5; TARGET = 54.1  # до баннера / после
SONG = {'H2': (2.05, 0.0), 'N13': (0, 0.0), 'N18': (0, 2.0), 'N24': (2.55, 3.8)}
DROP = {'N4', 'N5', 'N8', 'N12', 'N16', 'N20', 'N21', 'N25', 'N26'}  # версия на 60 с: эти фразы вырезаны  # после реплики: (длина, откуда брать в клипе)
SONGS = []
EQ = 'highpass=f=110,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2'
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout, np.float32).copy()
def proc(x, F): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'atempo={F},{EQ}','-f','f32le','-'],input=x.tobytes(),capture_output=True).stdout, np.float32).copy()
S = [l.rstrip('\n').split('|', 1) for l in open(f'{D}/script.txt') if '|' in l]
W = json.load(open(f'{D}/nar_w.json')); nar = load(f'{D}/nar.mp3')
norm = lambda w: re.sub('[^а-я0-9]', '', w.lower().replace('ё', 'е'))
sw = [(i, w) for i, (_, t) in enumerate(S) for w in t.replace('—', ' ').split()]
A = [norm(w) for _, w in sw]; B = [norm(w[0]) for w in W]
st = [None] * len(A); en = [None] * len(A)
for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
    for k in range(blk.size): st[blk.a + k], en[blk.a + k] = W[blk.b + k][1], W[blk.b + k][2]
for k in range(len(A)):
    if st[k] is None:
        p = max([j for j in range(k) if st[j] is not None], default=None); n = next((j for j in range(k + 1, len(A)) if st[j] is not None), None)
        a = en[p] if p is not None else 0.0; b = st[n] if n is not None else len(nar) / SR; gap = list(range((p if p is not None else -1) + 1, n if n is not None else len(A))); m = len(gap); i = gap.index(k)
        st[k] = a + (b - a) * i / m; en[k] = a + (b - a) * (i + 1) / m; print('interp', sw[k][1])
# энергия для границ и пауз
hop = 480; rms = np.array([np.sqrt(np.mean(nar[i:i + 960] ** 2)) for i in range(0, len(nar) - 960, hop)]); thr = 0.012
def cut(c, r=0.22):
    i0, i1 = int(max(0, c - r) * SR / hop), int((c + r) * SR / hop); return (i0 + int(np.argmin(rms[i0:i1]))) * hop / SR + 0.01
spans = []
for i in range(len(S)):
    ks = [k for k in range(len(A)) if sw[k][0] == i]; spans.append([st[ks[0]], en[ks[-1]], ks])
for i in range(len(spans) - 1):
    c = cut((spans[i][1] + spans[i + 1][0]) / 2); spans[i][1] = min(spans[i][1] + 0.12, c) if spans[i + 1][0] - spans[i][1] > 0.3 else c; spans[i + 1][0] = max(spans[i + 1][0] - 0.06, c)
spans[0][0] = max(0, spans[0][0] - 0.05); spans[-1][1] += 0.15
out = np.zeros(SR * 120, np.float32); lines = []; t = 0.05
for i, (a, b, ks) in enumerate(spans):
    # внутренние паузы > MAXP ужимаем
    q = rms[int(a * SR / hop):int(b * SR / hop)] < thr; segs = []; cur = a; j = 0; tm = [(a, 0.0)]; acc = 0.0
    while j < len(q):
        if q[j]:
            j0 = j
            while j < len(q) and q[j]: j += 1
            s0, s1 = a + j0 * hop / SR, a + j * hop / SR
            if s1 - s0 > MAXP and s0 > a + 0.05 and s1 < b - 0.05:
                keep = MAXP / 2; segs.append((cur, s0 + keep)); acc += s0 + keep - cur; cur = s1 - keep; tm.append((cur, acc))
        else: j += 1
    segs.append((cur, b))
    if S[i][0] in DROP:
        lines.append(dict(id=S[i][0], who='nar', start=round(t, 3), end=round(t, 3), words=[[sw[k][1], round(t, 3)] for k in ks])); continue
    F = F1 if i <= [z[0] for z in S].index(SPLIT) else F2
    clip = proc(np.concatenate([nar[int(p * SR):int(r * SR)] for p, r in segs]), F)
    f = int(0.008 * SR); clip[:f] *= np.linspace(0, 1, f); clip[-f:] *= np.linspace(1, 0, f)
    def m(x):
        base = ([z for z in tm if z[0] <= x + 0.01] or tm[:1])[-1]; return (base[1] + max(0, x - base[0])) / F
    out[int(t * SR):int(t * SR) + len(clip)] += clip
    lines.append(dict(id=S[i][0], who='nar', start=round(t, 3), end=round(t + len(clip) / SR, 3), words=[[sw[k][1], round(t + m(st[k]), 3)] for k in ks]))
    t += len(clip) / SR + GAP
    if S[i][0] in SONG:
        dd, off = SONG[S[i][0]]
        if dd: t += 0.06; SONGS.append(dict(t=round(t, 3), d=dd, off=off)); t += dd + 0.08
        else: SONGS.append(dict(t=round(t, 3), d=0, off=off))
    if S[i][0] == SPLIT: t += PB; BAN = round(t - GAP / 2, 3)
dur = TARGET; print('tail', round(TARGET - (t - GAP), 2)); y = out[:int(dur * SR)]; y = y / np.abs(y).max() * 0.89
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
json.dump(dict(dur=dur, banner=BAN, songs=SONGS, lines=lines), open(TLP, 'w'), ensure_ascii=False, indent=1)
V = 'аеёиоуыэюя'
for l in lines:
    if l['end'] > l['start']: print(l['id'], l['start'], l['end'], round(sum(sum(c in V for c in w.lower()) for w, _ in l['words']) / (l['end'] - l['start']), 1))
print('dur', dur)
