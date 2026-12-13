# Озвучка из файлов ElevenLabs (рассказчик одним файлом + реплики): нарезка по словам whisper, паузы-интонация, voice.wav + segs.json
# python3 el_voice.py <dir с nar.mp3 guy.mp3 girl.mp3 doc.mp3>
import subprocess, sys, json, wave, numpy as np
D = sys.argv[1]; SR = 48000
def load(n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
A = {n: load(n) for n in ['nar', 'guy', 'girl', 'doc']}
# id, кто, файл, начало, конец (по whisper), пауза перед, текст
L = [
 ('N1', 'ruslan', 'nar', 0.00, 3.56, 0.15, 'Мужчину похоронили заживо — с колокольчиком на пальце.'),
 ('N2', 'ruslan', 'nar', 4.06, 11.08, 0.30, 'Люди так боялись проснуться в гробу, что на могилах ставили маленький колокольчик, привязанный верёвкой к пальцу покойника.'),
 ('N3', 'ruslan', 'nar', 11.58, 16.42, 0.35, 'Но когда его колокольчик зазвонил в два часа ночи, сосед решил, что это ветер.'),
 ('N4', 'ruslan', 'nar', 16.92, 20.58, 0.30, 'Потом звон стал быстрее, и вся улица вышла на крыльцо.'),
 ('W1', 'irina', 'girl', 0.00, 1.14, 0.25, 'Иди, проверь!'),
 ('M1', 'denis', 'guy', 0.00, 1.22, 0.10, 'Нет! Ты иди!'),
 ('N5', 'ruslan', 'nar', 21.10, 23.90, 0.35, 'Кто-то вытащил доктора из постели, а тот сказал:'),
 ('D1', 'doc', 'doc', 0.00, 4.72, 0.20, 'Тело просто дёргается. Он мёртв! Я сам подписал бумагу.'),
 ('N6', 'ruslan', 'nar', 24.50, 26.08, 0.50, 'Но жены на крыльце не было.'),
 ('N7', 'ruslan', 'nar', 26.58, 30.68, 0.30, 'Она сидела в темноте с лопатой у двери, потому что знала этот звон.'),
 ('N8', 'ruslan', 'nar', 31.24, 33.18, 0.35, 'Три коротких и один длинный.'),
 ('Q1', 'ruslan', 'nar', 33.68, 34.70, 0.55, 'Их условный сигнал.'),
 ('N9', 'ruslan', 'nar', 35.18, 37.40, 0.45, 'Да! Он никогда не умирал.'),
 ('N10', 'ruslan', 'nar', 37.72, 40.90, 0.25, 'Он задолжал половине города и подстроил свою смерть.'),
 ('N11', 'ruslan', 'nar', 41.26, 46.94, 0.25, 'Как только зазвонит колокольчик, она должна была взять лопату, откопать его и уехать с ним из города.'),
 ('N12', 'ruslan', 'nar', 47.38, 54.90, 0.45, 'Но вместо этого она просто сидела всю ночь и слушала, как звон то быстрый, то медленный, то раз в несколько минут…'),
 ('N13', 'ruslan', 'nar', 55.40, 57.40, 0.60, 'пока на рассвете он не затих.'),
 ('N14', 'ruslan', 'nar', 57.84, 61.66, 0.55, 'Ведь с ним в земле все долги были похоронены вместе с ним.'),
 ('N15', 'ruslan', 'nar', 62.16, 64.10, 0.60, 'А дом достался только ей.'),
]
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-9)
ref = rms(A['nar'][A['nar'] ** 2 > 1e-5])
segs, parts, t = [], [], 0.0
for i, (id_, who, f, s, e, gap, text) in enumerate(L):
    a = A[f]
    nxt = [x for x in L if x[2] == f and x[3] > s]; nxt_s = min([x[3] for x in nxt], default=len(a) / SR)
    s0 = max(0.0, s - 0.08); e0 = min(nxt_s - 0.06, e + 0.22, len(a) / SR)
    c = a[int(s0 * SR):int(e0 * SR)].copy()
    if f != 'nar': c *= min(3.0, ref / rms(c[c ** 2 > 1e-5]))  # реплики в громкость рассказчика
    fi, fo = int(0.01 * SR), int(0.06 * SR); c[:fi] *= np.linspace(0, 1, fi); c[-fo:] *= np.linspace(1, 0, fo)
    t += gap; st = t + (s - s0)
    segs.append(dict(id=id_, who=who, text=text, start=round(st, 3), end=round(st + (e - s), 3))); parts.append((t, c)); t += len(c) / SR
dur = t + 0.3
out = np.zeros(int(dur * SR) + 10, np.float32)
for st, c in parts: out[int(st * SR):int(st * SR) + len(c)] += c
out /= max(1e-6, np.abs(out).max() / 0.89)
with wave.open(f'{D}/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
json.dump(dict(dur=round(dur, 3), segs=segs), open(f'{D}/segs.json', 'w'), ensure_ascii=False, indent=1)
for s in segs: print(s['id'], s['start'], s['end'], s['text'])
print('dur', round(dur, 3))
