# Обложки «Гора петриков» из кадров готового видео: python3 cover_pil.py tiktok|shorts
from PIL import Image, ImageDraw, ImageFont
import math
import sys, subprocess
K = sys.argv[1] if len(sys.argv) > 1 else 'tiktok'
T = {'tiktok': '46.8', 'shorts': '7.6'}[K]
B = '/tmp/claude-0/s/310509396446/scratchpad/cv/base_%s.png' % K
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', T, '-i', 'petrik_banner.mp4', '-frames:v', '1', B], check=True)
F = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
im = Image.open(B).convert('RGBA')
# затемнение сверху и снизу под текст
g = Image.new('RGBA', im.size); d = ImageDraw.Draw(g)
for y in range(1920):
    a = max(0, 1 - y / 640) * 0.55 if y < 640 else max(0, (y - 1150) / 770) * 0.65
    d.line([(0, y), (1080, y)], fill=(10, 6, 2, int(a * 255)))
im = Image.alpha_composite(im, g)
def plate(txt, y, size, fill, bg, rot):
    f = ImageFont.truetype(F, size)
    while f.getlength(txt) > 900: size -= 4; f = ImageFont.truetype(F, size)
    w = int(f.getlength(txt) + size * 0.8); h = int(size * 1.45)
    L = Image.new('RGBA', (w + 40, h + 40)); q = ImageDraw.Draw(L)
    if bg:
        q.rounded_rectangle([28, 30, w + 28, h + 30], 20, fill=(0, 0, 0, 90))
        q.rounded_rectangle([20, 20, w + 20, h + 20], 20, fill=bg)
    q.text((20 + w / 2, 20 + h / 2), txt, font=f, anchor='mm', fill=fill, stroke_width=int(size * 0.11), stroke_fill='#17120e')
    L = L.rotate(math.degrees(rot), resample=Image.BICUBIC, expand=True)
    im.alpha_composite(L, (540 - L.width // 2, y - L.height // 2))
if K == 'tiktok':
    plate('НАШЁЛ ЗОЛОТОГО', 290, 96, '#ffffff', '#C8232A', 0.03)
    plate('ПЕТРИКА!', 430, 130, '#FFE14A', None, -0.02)
    plate('НО ВСЛУХ', 1325, 104, '#ffffff', '#17120e', 0.02)
    plate('ГОВОРИТЬ НЕЛЬЗЯ', 1470, 96, '#3FE6FF', None, -0.02)
else:
    plate('ГОРА ИЗ 6000', 290, 104, '#ffffff', '#C8232A', -0.03)
    plate('ПЕТРИКОВ', 430, 130, '#FFE14A', None, 0.02)
    plate('А ЗОЛОТОЙ', 1325, 104, '#ffffff', '#17120e', -0.02)
    plate('ТОЛЬКО ОДИН', 1470, 104, '#FFE14A', None, 0.02)
im.convert('RGB').save('oblozhka_%s.png' % K)
