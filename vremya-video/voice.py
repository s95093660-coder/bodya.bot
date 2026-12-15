# Озвучка «Время» нейроголосами Microsoft (edge-tts через etts.py; ElevenLabs недоступен). python3 voice.py <не используется> <out dir>
import subprocess, sys, json, wave, numpy as np
MD, OUT = sys.argv[1], sys.argv[2]; SR = 48000
L = [  # id, голос, текст, пауза перед
 ('H1', 'nar', 'Судья поднял молоток… и время остановилось. Для всех, кроме него.', 0.1),
 ('N1', 'nar', 'Заключённому Лёве как раз собирались добавить ещё пять лет.', 0.25),
 ('N2', 'nar', 'Но молоток завис в воздухе. Охранник застыл посреди зевка. Даже муха — в полёте.', 0.2),
 ('N3', 'nar', 'А из открытой камеры выкатилась золотая шестерёнка — будто звала за собой.', 0.2),
 ('N4', 'nar', 'Лёва пошёл следом и заметил: все часы в тюрьме показывали одно время.', 0.25),
 ('N5', 'nar', 'В столовой — двенадцать пятьдесят девять. У охраны — тоже. Даже будильник!', 0.2),
 ('N6', 'nar', 'Шестерёнка нырнула в дыру за унитазом в его же камере.', 0.2),
 ('N7', 'nar', 'За ней был тоннель. А в конце — хранилище городского банка.', 0.25),
 ('N8', 'nar', 'Там замерло всё: охрана, управляющий, сигнализация. Двигалась только шестерёнка на полке с золотом.', 0.2),
 ('N9', 'nar', 'Лёва протянул руку… и как только коснулся её — часы снова пошли.', 0.25),
 ('N10', 'nar', 'Управляющий моргнул. Лёва рванул назад — и влетел в зал суда раньше, чем упал молоток.', 0.2),
 ('N11', 'nar', 'Судья посмотрел на него и молча показал свои часы. Стрелки шли назад.', 0.25),
 ('N12', 'nar', 'Лёва понял: это не сокровище, а деталь от часов. Но кто-то вынул её до него.', 0.25),
 ('O1', 'old', 'Ты тоже заметил, что время остановилось?', 0.45),
]
import os
EV = {'nar': ('ru-RU-DmitryNeural', '+12%', '+0Hz'), 'old': ('ru-RU-DmitryNeural', '-12%', '-16Hz')}
ET = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'etts.py')
def synth(v, text, path):
    vo, rate, pitch = EV[v]; mp = path.replace('.wav', '.mp3')
    if not (os.path.exists(mp) and os.path.getsize(mp) > 1000):
        subprocess.run(['python3', ET, vo, text, mp, rate, pitch], check=True, capture_output=True)
    f = f'atempo=1.13,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample={SR},highpass=f=60,acompressor=threshold=0.12:ratio=2.5:attack=5:release=80'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp, '-af', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<i2').astype(float) / 32768
    return a / (np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)) + 1e-9) * 0.15
t = 0.0; parts = []; segs = []
for i, (id_, v, text, gap) in enumerate(L):
    a = synth(v, text, f'{OUT}/l_{id_}.wav'); t += gap * (1.0 if id_ == "O1" else 0.62); segs.append(dict(id=id_, who=v, text=text, start=round(t, 3), end=round(t + len(a) / SR, 3))); parts.append((t, a)); t += len(a) / SR
dur = 60.0
out = np.zeros(int(SR * dur) + SR)
for st, a in parts: k = int(st * SR); out[k:k + len(a)] += a
out = np.clip(out[:int(SR * dur)], -0.99, 0.99)
with wave.open(f'{OUT}/voice.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
json.dump(dict(dur=round(dur, 3), segs=segs), open(f'{OUT}/segs.json', 'w'), ensure_ascii=False, indent=1)
for s in segs: print(s['id'], s['start'], s['end'], s['text'])
print('dur', dur)
