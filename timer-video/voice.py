# Озвучка: режет, ускоряет и раскладывает реплики по таймлайну.  python3 voice.py <dir с NN.mp3> <out.wav>
# Каждая реплика: (номер, [куски исходника], темп, момент старта в ролике, робот?)
import numpy as np, wave, sys, subprocess, os
SR = 48000; DUR = 68.5
LINES = [
    ('00', [(0.20, 4.05), (4.36, 6.00)], 1.25, 0.05, 0),   # Сегодня утром над каждым человеком появился таймер… и вижу их только я.
    ('01', [(0.04, 1.12), (1.34, 3.08)], 1.22, 4.80, 0),   # Подождите… ЧТО ЭТО ТАКОЕ?!
    ('02', [(0.05, 1.80)], 1.12, 13.40, 0),                # А вы видите эти цифры?!
    ('03', [(0.12, 1.80)], 1.22, 15.05, 0),                # Какие цифры?
    ('04', [(0.85, 1.92), (2.24, 4.60)], 1.15, 16.55, 0),  # Ладно… Я, кажется, начинаю сходить с ума.
    ('05', [(0.05, 0.56), (0.68, 2.35)], 1.25, 29.55, 0),  # Ой! Я же на работу опоздаю!
    ('06', [(0.05, 1.50), (1.74, 4.05)], 1.22, 31.30, 0),  # Подождите… так это таймеры до событий?!
    ('07', [(0.12, 0.95), (1.15, 2.10)], 1.25, 39.80, 0),                # Алло? Да, мам…
    ('08', [(0.20, 0.80), (1.00, 3.63)], 1.25, 41.20, 0),  # Ха! Я уже думал, что это конец света!
    ('09', [(0.05, 2.50)], 1.20, 44.80, 0),                # Так! А что произойдёт со мной?!
    ('10', [(0.12, 2.12)], 1.25, 58.35, 1),                # Эй! Молодой человек!
    ('11', [(0.05, 4.05)], 1.30, 60.00, 1),                # Поздравляем! Вы — наш миллионный посетитель!
    ('12', [(0.90, 3.00)], 1.30, 63.10, 0),  # Так я из-за этого паниковал?!
    ('13', [(0.12, 0.88), (1.08, 3.40)], 1.33, 64.72, 2),  # Ой… Кажется, это уже другой таймер.
]

def load(path, parts, tempo):
    fl = ';'.join(f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b-a-0.03:.3f}:d=0.03[p{i}]' for i, (a, b) in enumerate(parts))
    fl += ';' + ''.join(f'[p{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1,atempo={tempo},aresample={SR}[o]'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-filter_complex', fl, '-map', '[o]', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<i2').astype(float) / 32768

def robot(a, k):
    t = np.arange(len(a)) / SR
    ring = a * np.sin(2*np.pi*30*t)
    d1 = np.roll(a, int(0.011*SR)); d2 = np.roll(a, int(0.017*SR))
    mix = 0.75 if k == 1 else 0.4
    return a * (1 - mix*0.5) + ring * mix * 0.6 + (d1 + d2) * 0.25 * mix

out = np.zeros((int(SR*DUR), 2))
for n, parts, tempo, at, rb in LINES:
    a = load(f'{sys.argv[1]}/{n}.mp3', parts, tempo)
    if rb: a = robot(a, rb)
    a = a / (np.sqrt(np.mean(a[np.abs(a) > 0.02]**2)) + 1e-9) * 0.16   # выравнивание громкости
    if rb == 2: a *= 0.8
    i = int(at*SR); j = min(len(out), i + len(a)); out[i:j] += a[:j-i, None]
    print(n, f'{at:.2f}–{at + len(a)/SR:.2f}')
out = np.clip(out, -0.99, 0.99)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
