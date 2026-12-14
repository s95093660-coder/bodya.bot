# Озвучка «Зеркало» нейроголосами Microsoft (edge-tts через etts.py; ElevenLabs недоступен). python3 voice.py <не используется> <out dir>
import subprocess, sys, json, wave, numpy as np
MD, OUT = sys.argv[1], sys.argv[2]; SR = 48000
L = [  # id, голос, текст, пауза перед
 ('N1', 'nar', 'Она десять лет не смывала макияж. Но однажды камера сняла то, чего не должно существовать.', 0.15),
 ('N2', 'nar', 'Каждую ночь она засыпала накрашенной — и просыпалась такой же.', 0.35),
 ('N3', 'nar', 'Подруги шутили, что даже во сне она готова к фотосессии.', 0.25),
 ('N4', 'nar', 'Но никто не знал настоящую причину.', 0.3),
 ('N5', 'nar', 'Однажды утром на столике лежала открытая помада — хотя вечером она заперла всю косметику в ящике.', 0.4),
 ('N6', 'nar', 'А на зеркале появилась надпись:', 0.25),
 ('N7', 'nar', 'Сегодня не красься.', 0.3),
 ('N8', 'nar', 'Она решила, что это чья-то глупая шутка.', 0.4),
 ('N9', 'nar', 'В ту ночь она поставила телефон напротив кровати и включила запись.', 0.3),
 ('N10', 'nar', 'Утром она пересмотрела видео. Всю ночь она неподвижно спала.', 0.3),
 ('N11', 'nar', 'Но ровно в три четырнадцать…', 0.35),
 ('N12', 'nar', 'её отражение в зеркале открыло глаза, встало с кровати и подошло к столику.', 0.3),
 ('N13', 'nar', 'Отражение взяло кисточку и начало наносить макияж.', 0.3),
 ('N14', 'nar', 'Она перемотала назад и поняла: отражение делало это каждую ночь.', 0.35),
 ('N15', 'nar', 'Но самое страшное было впереди.', 0.4),
 ('N16', 'nar', 'Закончив, отражение посмотрело прямо в камеру и беззвучно произнесло:', 0.3),
 ('R1', 'refl', 'Она не должна проснуться без меня.', 0.35),
 ('N17', 'nar', 'Девушка бросилась к зеркалу и закрыла его покрывалом.', 0.5),
 ('N18', 'nar', 'И впервые за десять лет смыла весь макияж.', 0.3),
 ('N19', 'nar', 'Её лицо было чистым.', 0.35),
 ('N20', 'nar', 'Но на полотенце остался отпечаток чужой ладони — с идеальным макияжем.', 0.35),
 ('N21', 'nar', 'А телефон на столе сам включил запись.', 0.45),
 ('N22', 'nar', 'Из-под покрывала зеркало медленно подняло руку…', 0.35),
 ('N23', 'nar', 'и начало стучать изнутри.', 0.3),
]
import os
EV = {'nar': ('ru-RU-DmitryNeural', '+6%', '-6Hz'), 'refl': ('ru-RU-SvetlanaNeural', '-12%', '-18Hz')}
ET = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'etts.py')
def synth(v, text, path):
    vo, rate, pitch = EV[v]; mp = path.replace('.wav', '.mp3')
    if not (os.path.exists(mp) and os.path.getsize(mp) > 1000):
        subprocess.run(['python3', ET, vo, text, mp, rate, pitch], check=True, capture_output=True)
    f = f'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample={SR},highpass=f=60,acompressor=threshold=0.12:ratio=2.5:attack=5:release=80'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp, '-af', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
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
