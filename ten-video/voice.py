# Дорожка голоса: кладёт обработанные реплики (48 кГц стерео) на свои места.  python3 voice.py dir out.wav
import numpy as np, wave, sys, re
SR = 48000; DUR = 79.5
TEM = {'02','04','06','08','09','10','11','13','14','16','18','20'}  # реплики Тёмыча громче
GT = 1.9
VO = re.findall(r"\['(\d+)', ([\d.]+)\]", open(__file__.replace('voice.py', 'scene.js')).read().split('const VO = ')[1].split(';')[0])
out = np.zeros((int(SR*DUR), 2))
for n, at in VO:
    with wave.open(f"{sys.argv[1]}/{n}.wav") as w: a = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768
    i = int(float(at)*SR); out[i:i+len(a)] += a[:len(out)-i] * (GT if n in TEM else 1.0)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out / max(1.0, np.max(np.abs(out)) / 0.99) * 32767).astype('<i2').tobytes())
print(len(VO), 'lines')
