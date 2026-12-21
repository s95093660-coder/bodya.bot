import subprocess, numpy as np, json
from faster_whisper import WhisperModel
raw = subprocess.run(['ffmpeg','-v','error','-i','narr.mp3','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
a = np.frombuffer(raw, np.float32)
m = WhisperModel('small', device='cpu', compute_type='int8')
segs,_ = m.transcribe(a, language='ru', word_timestamps=True, beam_size=5)
W=[]
for s in segs:
    for w in s.words: W.append([w.word.strip(), round(w.start,3), round(w.end,3)])
json.dump(W, open('words.json','w'), ensure_ascii=False)
print(' '.join(f"{w}@{s}" for w,s,e in W))
