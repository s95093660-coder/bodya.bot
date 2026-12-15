# Builds audio/vo_story.wav (60 s, 48 kHz mono) from one ElevenLabs take: cut into the 19 phrases of the
# production package, shrink inner pauses, time-stretch (rubberband) only where a phrase overruns its
# slot, place each on its planned time. Writes audio/vo_timeline.json: phrases + every word in film time
# (drives the one-word captions and the mouths).
#   python audio/vo_build.py <take.wav> <take.words.json>
import sys, json, re, subprocess, os, tempfile
import numpy as np
SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
take, wj = sys.argv[1], sys.argv[2]
STARTS = ["Один император","Детей","Кто","Каждая","Один мальчик","Прошли","Он притащил","Потом поставил","Самый","А у","Братан","Через","Тысячи детей","Некоторые","А в","Император молча","Этот","Весь","Поэтому"]
SLOTS = [(0.00,4.46),(4.60,6.38),(6.46,9.26),(9.40,11.94),(12.10,16.36),(16.52,17.86),(17.98,20.64),(20.78,26.06),(26.22,28.14),(28.14,33.92),(34.00,35.68),(35.78,39.20),(39.30,41.70),(41.82,44.24),(44.36,46.60),(46.70,49.90),(49.98,51.48),(51.48,55.70),(55.80,59.60)]
TEXT = ["Один император выбрал следующего правителя Китая, раздав каждому ребёнку по семечку.","Детей у него не было, и он всё упростил.","«Кто вырастит мне лучший цветок за год — получит мой трон»","Каждая семечка была с его кухни… и ещё тёплая.","Один мальчик прибежал домой, посадил своё в лучший горшок семьи и поливал дважды в день.","Прошли недели — ничего.","Он притащил четыре мешка земли — всё равно ничего.","Потом поставил горшок к самому солнечному окну и каждую ночь разговаривал с ним одиннадцать месяцев.","Самый долгий разговор с землёй в истории.","А у соседа появился росток, потом куст, потом цветок такой огромный, что ему понадобилась телега.","«Братан, ты вырастил горшок!»","Через 365 дней зал дворца превратился в джунгли.","Тысячи детей, тысячи идеальных цветов.","Некоторые такие свежие, что на них висели ценники.","А в углу мальчик плакал над горшком с землёй.","Император молча прошёл мимо всех цветов, остановился у земли.","«Этот. Это мой наследник»","Весь зал засмеялся, ведь он сварил каждое семечко, и ничего не могло вырасти.","Поэтому каждый цветок был подделкой, и только один мальчик не обманул императора."]
def norm(s): return re.sub(r'[^\wё]', '', s.lower().replace('ё','е'))

a = np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',take,'-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout, dtype=np.float32).copy()
W = json.load(open(wj))
idx, i = [], 0
for st in STARTS:
    toks = [norm(x) for x in st.split()]
    while not all(norm(W[i+k][2]) == toks[k] for k in range(len(toks))): i += 1
    idx.append(i); i += 1
idx.append(len(W))
PH = [W[idx[j]:idx[j+1]] for j in range(19)]

# 10 ms energy envelope (dB)
hop = SR // 100
nfr = len(a) // hop
env = 20*np.log10(np.sqrt(np.mean(a[:nfr*hop].reshape(nfr, hop)**2, axis=1)) + 1e-9)
thr = np.percentile(env, 95) - 38
voiced = env > thr

def refine(p, nxt):
    s0 = max(0, int((p[0][0]-0.25)*100)); s1 = int((p[0][0]+0.15)*100)
    on = s0 + int(np.argmax(voiced[s0:s1])) if voiced[s0:s1].any() else int(p[0][0]*100)
    lim = int(min(p[-1][1]+0.45, nxt-0.02)*100)
    e0 = int((p[-1][1]-0.15)*100)
    seg = voiced[e0:lim]
    off = e0 + (len(seg) - int(np.argmax(seg[::-1]))) if seg.any() else int(p[-1][1]*100)
    return max(0, on/100 - 0.03), min(off/100 + 0.06, nxt)

def squeeze(x, keep):
    # shrink silent runs > keep s down to keep s; return audio and time map pts (src->dst)
    n = len(x)//hop
    e = 20*np.log10(np.sqrt(np.mean(x[:n*hop].reshape(n, hop)**2, axis=1)) + 1e-9) > thr
    out, pts, src, dst = [], [(0.0, 0.0)], 0, 0
    k = 0
    while k < n:
        if e[k]: k += 1; continue
        j = k
        while j < n and not e[j]: j += 1
        if j < n and k > 0 and (j-k)/100 > keep:   # inner silence only
            cut0 = k*hop + int(keep/2*SR); cut1 = j*hop - int(keep/2*SR)
            out.append(x[src:cut0]); dst += (cut0-src)/SR; pts.append((cut0/SR, dst)); src = cut1; pts.append((cut1/SR, dst))
        k = j
    out.append(x[src:]); dst += (len(x)-src)/SR; pts.append((len(x)/SR, dst))
    return np.concatenate(out), pts

def stretch(x, tempo):
    if abs(tempo-1) < 0.01: return x
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d,'i.f32'), os.path.join(d,'o.f32')
        x.astype(np.float32).tofile(i)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',i,'-af',f'rubberband=tempo={tempo:.4f}:pitchq=quality:transients=mixed:detector=speech' if False else f'rubberband=tempo={tempo:.4f}:pitchq=quality','-f','f32le',o],check=True)
        return np.fromfile(o, dtype=np.float32)

# refined source spans: onsets first, then each end stops before the next onset
ON = []
for j, p in enumerate(PH):
    t0, _ = refine(p, p[-1][1]+1)
    ON.append(t0)
SPAN = []
for j, p in enumerate(PH):
    nxt = ON[j+1] - 0.01 if j < 18 else len(a)/SR
    SPAN.append((ON[j], refine(p, nxt)[1]))
SQ = []
for j in range(19):
    seg = a[int(SPAN[j][0]*SR):int(SPAN[j][1]*SR)]
    SQ.append(squeeze(seg, 0.24 if j == 16 else 0.11))
LEN = [len(q[0])/SR for q in SQ]
print('speech total after squeeze', round(sum(LEN),2))

def plan(T):
    out, prev = [], 0.0
    for j in range(19):
        s0, s1 = SLOTS[j]
        tempo = min(T, max(1.0, LEN[j]/(s1-s0)))
        start = max(s0 - 0.12, prev + 0.04, 0.03)
        if start > s0 + 0.4: return None
        prev = start + LEN[j]/tempo
        out.append((start, tempo))
    return out if prev <= 59.9 else None
lo, hi = 1.0, 1.8
for _ in range(40):
    mid = (lo+hi)/2
    (hi := mid) if plan(mid) else (lo := mid)
PLAN = plan(hi); print('max tempo', round(hi,3))

mix = np.zeros(int(60*SR), np.float32)
timeline = []
for j, p in enumerate(PH):
    t0, t1 = SPAN[j]; sq, pts = SQ[j]; start, tempo = PLAN[j]
    out = stretch(sq, tempo)
    f = int(0.012*SR); out[:f] *= np.linspace(0,1,f); out[-f:] *= np.linspace(1,0,f)
    i0 = int(start*SR); out = out[:len(mix)-i0]
    mix[i0:i0+len(out)] += out
    end = start + len(out)/SR
    xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
    mp = lambda tsrc: start + float(np.interp(tsrc - t0, xs, ys))/tempo
    words = [{'w': w[2], 't0': round(mp(w[0]),3), 't1': round(mp(w[1]),3)} for w in p]
    timeline.append({'i': j+1, 'text': TEXT[j], 'start': round(start,3), 'end': round(end,3), 'slot': SLOTS[j], 'tempo': round(tempo,3), 'words': words})
    s0, s1 = SLOTS[j]
    print(f"{j+1:2d} src {t0:6.2f}-{t1:6.2f} sq {LEN[j]:5.2f} tempo {tempo:4.2f} -> {start:6.2f}-{end:6.2f}  slot {s0:6.2f}-{s1:6.2f}  late {start-s0:+.2f}")
pk = np.max(np.abs(mix)); mix *= 0.89/pk
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s16le',os.path.join(HERE,'vo_story.wav')], input=mix.tobytes(), check=True)
json.dump(timeline, open(os.path.join(HERE,'vo_timeline.json'),'w'), ensure_ascii=False, indent=1)
print('peak', pk, 'written vo_story.wav + vo_timeline.json')
