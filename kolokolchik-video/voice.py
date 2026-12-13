# Озвучка «Колокольчик» локально через Piper (ElevenLabs недоступен). python3 voice.py <dir с моделями> <out dir>
import subprocess, sys, json, wave, numpy as np
MD, OUT = sys.argv[1], sys.argv[2]; SR = 48000
L = [  # id, голос, текст, пауза перед, темп
 ('N1', 'ruslan', 'Мужчину похоронили заживо — с колокольчиком на пальце.', 0.15),
 ('N2', 'ruslan', 'Люди так боялись проснуться в гробу, что на могилах ставили маленький колокольчик, привязанный верёвкой к пальцу покойника.', 0.3),
 ('N3', 'ruslan', 'Но когда его колокольчик зазвонил в два часа ночи, сосед решил, что это ветер.', 0.35),
 ('N4', 'ruslan', 'Потом звон стал быстрее, и вся улица вышла на крыльцо.', 0.3),
 ('W1', 'irina', 'Иди, проверь!', 0.2),
 ('M1', 'denis', 'Нет! Ты иди!', 0.1),
 ('N5', 'ruslan', 'Кто-то вытащил доктора из постели, а тот сказал:', 0.3),
 ('D1', 'doc', 'Тело просто дёргается. Он мёртв! Я сам подписал бумагу.', 0.15),
 ('N6', 'ruslan', 'Но жены на крыльце не было.', 0.35),
 ('N7', 'ruslan', 'Она сидела в темноте с лопатой у двери, потому что знала этот звон.', 0.2),
 ('N8', 'ruslan', 'Три коротких и один длинный. Их условный сигнал.', 0.25),
 ('Q1', 'dmitri', 'Подождите! Условный?', 0.35),
 ('N9', 'ruslan', 'Да! Он никогда не умирал.', 0.25),
 ('N10', 'ruslan', 'Он задолжал половине города и подстроил свою смерть.', 0.3),
 ('N11', 'ruslan', 'Как только зазвонит колокольчик, она должна была взять лопату, откопать его и уехать с ним из города.', 0.2),
 ('N12', 'ruslan', 'Но вместо этого она просто сидела всю ночь и слушала, как звон то быстрый, то медленный, то раз в несколько минут…', 0.4),
 ('N13', 'ruslan', 'пока на рассвете он не затих.', 0.35),
 ('N14', 'ruslan', 'Ведь с ним в земле все долги были похоронены вместе с ним.', 0.45),
 ('N15', 'ruslan', 'А дом достался только ей.', 0.3),
]
TEMPO = {'doc': 1.05, 'ruslan': 1.12, 'irina': 1.15, 'denis': 1.2, 'dmitri': 1.1}
PITCH = {'doc': 0.94, 'ruslan': 1.0, 'irina': 1.0, 'denis': 1.0, 'dmitri': 0.97}
def synth(v, text, path):
    subprocess.run(['python3', '-m', 'piper', '-m', f'{MD}/ru_RU-{"ruslan" if v == "doc" else v}-medium.onnx', '-f', path, '--sentence-silence', '0.25'], input=text.encode(), check=True, capture_output=True)
    f = f'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,asetrate=22050*{PITCH[v]},aresample={SR},atempo={TEMPO[v]/PITCH[v]:.4f},highpass=f=70,acompressor=threshold=0.1:ratio=3:attack=5:release=80'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<i2').astype(float) / 32768
    return a / (np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)) + 1e-9) * 0.15
t = 0.0; parts = []; segs = []
for i, (id_, v, text, gap) in enumerate(L):
    a = synth(v, text, f'{OUT}/l_{id_}.wav'); t += gap; segs.append(dict(id=id_, who=v, text=text, start=round(t, 3), end=round(t + len(a) / SR, 3))); parts.append((t, a)); t += len(a) / SR
dur = t + 0.6
out = np.zeros(int(SR * dur) + SR)
for st, a in parts: k = int(st * SR); out[k:k + len(a)] += a
out = np.clip(out[:int(SR * dur)], -0.99, 0.99)
with wave.open(f'{OUT}/voice.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
json.dump(dict(dur=round(dur, 3), segs=segs), open(f'{OUT}/segs.json', 'w'), ensure_ascii=False, indent=1)
for s in segs: print(s['id'], s['start'], s['end'], s['text'])
print('dur', dur)
