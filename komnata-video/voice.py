# Озвучка «Комната» нейроголосами Microsoft (edge-tts через etts.py; ElevenLabs недоступен). python3 voice.py <не используется> <out dir>
import subprocess, sys, json, wave, numpy as np
MD, OUT = sys.argv[1], sys.argv[2]; SR = 48000
L = [  # id, голос, текст, пауза перед
 ('H1', 'nar', 'Он просидел здесь три года… а потом просто исчез.', 0.1),
 ('N1', 'nar', 'В Японии почти невозможно уволить человека. Но компании придумали кое-что похуже.', 0.3),
 ('N2', 'nar', 'Представьте: босс ведёт вас мимо вашего стола в крошечную комнату. Без компьютера. Без работы.', 0.2),
 ('N3', 'nar', 'Только тикающие часы и парень, который сидит, закинув ноги на стол, и листает телефон, как в отпуске.', 0.2),
 ('B1', 'boss', 'Ваша новая работа — ничего. Просто сидите здесь до шести.', 0.25),
 ('N4', 'nar', 'И вы думаете: подождите, мне за это платят?', 0.2),
 ('N5', 'nar', 'Сначала это рай.', 0.15),
 ('N6', 'nar', 'Потом коллеги начинают пялиться, когда вы проходите мимо. Письма прекращаются.', 0.2),
 ('N7', 'nar', 'А на вашем старом столе уже стоят чужие семейные фото.', 0.15),
 ('N8', 'nar', 'Каждую пятницу босс заглядывает с улыбкой:', 0.2),
 ('B2', 'boss', 'Как вам новая должность?', 0.1),
 ('N9', 'nar', 'А парень в углу сидит так уже три года — и выглядит счастливее всех в здании.', 0.25),
 ('N10', 'nar', 'И вы закидываете ноги рядом с ним.', 0.15),
 ('N11', 'nar', 'А в один понедельник приходите — и его нет.', 0.3),
 ('N12', 'nar', 'Стул задвинут. Стол пуст. И никто не говорит, куда он делся.', 0.2),
 ('N13', 'nar', 'Закон почти не позволяет уволить. Но не запрещает сделать человека несчастным.', 0.3),
 ('N14', 'nar', 'У вас забирают работу, друзей… и просто ждут.', 0.2),
 ('N15', 'nar', 'Ведь вечно ничего не делать нельзя.', 0.3),
]
import os
EV = {'nar': ('ru-RU-DmitryNeural', '+12%', '+0Hz'), 'boss': ('ru-RU-DmitryNeural', '+4%', '+14Hz')}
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
    a = synth(v, text, f'{OUT}/l_{id_}.wav'); t += gap * 0.85; segs.append(dict(id=id_, who=v, text=text, start=round(t, 3), end=round(t + len(a) / SR, 3))); parts.append((t, a)); t += len(a) / SR
dur = 60.0
out = np.zeros(int(SR * dur) + SR)
for st, a in parts: k = int(st * SR); out[k:k + len(a)] += a
out = np.clip(out[:int(SR * dur)], -0.99, 0.99)
with wave.open(f'{OUT}/voice.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
json.dump(dict(dur=round(dur, 3), segs=segs), open(f'{OUT}/segs.json', 'w'), ensure_ascii=False, indent=1)
for s in segs: print(s['id'], s['start'], s['end'], s['text'])
print('dur', dur)
