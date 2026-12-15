# Сборка voice.wav из дубля ElevenLabs + новый timeline.json с картой времени old->new
import json, subprocess, numpy as np, wave
E = '/tmp/claude-0/s/310509396446/scratchpad/el'; V = '/tmp/claude-0/s/310509396446/scratchpad/vr'; TLP = '/home/user/bodya.bot/vremya-video/timeline.json'
SR = 48000; F = 1.18; GAP = 0.15; MAXP = 0.25
EQ = 'highpass=f=150,equalizer=f=220:t=q:w=1:g=-3,equalizer=f=2800:t=q:w=1.2:g=3.5,equalizer=f=6000:t=q:w=1.5:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2'
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout, np.float32).copy()
def tempo(x, f, eq=None):
    af = ','.join(([f'atempo={f}'] if abs(f-1) > 1e-3 else []) + ([eq] if eq else []))
    if not af: return x
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',af,'-f','f32le','-'],input=x.tobytes(),capture_output=True).stdout, np.float32).copy()
old = json.load(open(f'{E}/tl_old.json')); OL = {l['id']: l for l in old['lines']}
L = json.load(open(f'{E}/lines.json')); nar = load(f'{E}/nar.mp3')
out = np.zeros(SR*80, np.float32); lines = []; knots = [(0.0, 0.0)]; t = 0.06
def place(id, who, x, words):  # words: [(w, t_in_clip)]
    global t
    n = len(x); out[int(t*SR):int(t*SR)+n] += x
    lines.append(dict(id=id, who=who, start=round(t,3), end=round(t+n/SR,3), words=[[w, round(t+wt,3)] for w, wt in words]))
    o = OL[id]; knots.append((o['start'], t)); knots.append((o['end'], t+n/SR)); e = t+n/SR; return e
for l in L:
    a, b = l['a'], l['b']; segs = []; cur = a; tmap = []  # (orig_t, new_t)
    acc = 0.0
    for x, y in l['inner']:
        if y - x > MAXP:
            keep = MAXP/2; segs.append((cur, x+keep)); tmap.append((cur, acc)); acc += x+keep-cur; cur = y-keep
    segs.append((cur, b)); tmap.append((cur, acc))
    clip = np.concatenate([nar[int(p*SR):int(q*SR)] for p, q in segs])
    def m(tt):
        best = tmap[0]
        for s0, n0 in tmap:
            if tt >= s0 - 0.01: best = (s0, n0)
        return max(0.0, (best[1] + max(0.0, tt-best[0])))
    clip = tempo(clip, F, EQ); fade = int(0.01*SR); clip[:fade] *= np.linspace(0,1,fade); clip[-fade:] *= np.linspace(1,0,fade)
    e = place(l['id'], 'nar', clip, [(w, m(ws)/F) for w, ws, we in l['words']]); t = e + GAP
# пауза-поворот, потом старый Лёва
t = t + 0.7
o1 = load(f'{E}/old.mp3')[:int(5.36*SR)]; o1 = tempo(o1, 1.04)
OW = [('Ты',0.0),('тоже',0.279),('заметил,',0.848),('что',2.426),('время',3.007),('остановилось?',3.878)]
e = place('O1', 'old', o1, [(w, x/1.04) for w, x in OW])
boom = e + 0.25; dur = round(boom + 0.65, 2)
knots += [(59.35, boom), (60.0, dur)]
knots = sorted(set((round(a,3), round(b,3)) for a, b in knots))
for i in range(1, len(knots)): assert knots[i][1] > knots[i-1][1], knots[i-1:i+1]
y = out[:int(dur*SR)]; y = y/np.abs(y).max()*0.89
with wave.open(f'{V}/voice.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
env = [round(float(min(1, np.sqrt(np.mean(y[k*1600:(k+1)*1600]**2))/0.15)),2) for k in range(int(len(y)/1600))]
json.dump(dict(dur=dur, lines=lines, map=knots, env=env), open(TLP,'w'), ensure_ascii=False, indent=1)
for l in lines: print(l['id'], l['start'], l['end'])
print('dur', dur, 'boom', round(boom,2))
