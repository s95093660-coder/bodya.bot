# Пословные тайминги субтитров: whisper по voice.wav, слова берутся из сценария (segs.json). python3 align.py <dir> <timeline.json>
import json, subprocess, sys, re, numpy as np
from faster_whisper import WhisperModel
D, OUTP = sys.argv[1], sys.argv[2]
S = json.load(open(f'{D}/segs.json'))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/voice.wav', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.float32)
m = WhisperModel('small', device='cpu', compute_type='int8')
segs, _ = m.transcribe(a, language='ru', word_timestamps=True, beam_size=5)
W = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
print(' '.join(w for w, _, _ in W))
lines = []
for s in S['segs']:
    words = s['text'].replace('—', '').split()
    ww = [w for w in W if s['start'] - 0.15 <= (w[1] + w[2]) / 2 <= s['end'] + 0.15]
    if len(ww) == len(words): ts = [max(s['start'], w[1]) for w in ww]
    else:
        vow = [max(1, len(re.findall('[аеёиоуыэюяАЕЁИОУЫЭЮЯ]', w))) for w in words]; tot = sum(vow); acc = 0; ts = []
        for v in vow: ts.append(s['start'] + (s['end'] - s['start']) * acc / tot); acc += v
        print('PROP', s['id'], len(ww), len(words))
    lines.append(dict(id=s['id'], who=s['who'], start=s['start'], end=s['end'], words=[[w, round(t, 3)] for w, t in zip(words, ts)]))
n = 1600; env = [round(float(min(1, np.sqrt(np.mean(a[k * 533:(k + 1) * 533] ** 2)) / 0.15)), 2) for k in range(int(len(a) / 533))]
json.dump(dict(dur=S['dur'], lines=lines, env=env), open(OUTP, 'w'), ensure_ascii=False, indent=1)
