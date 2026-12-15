# /// script
# dependencies = ["numpy", "scipy"]
# ///
"""Key out the banner's pure-black surround (keeps the dark-navy panel and dark details inside it),
scale it, write an RGBA png-in-mov. usage: keyban.py IN.mov OUT.mov W H"""
import subprocess, sys
import numpy as np
from scipy import ndimage
src, dst, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-c:v', 'png', dst], stdin=subprocess.PIPE)
LO, HI = 5.0, 32.0
n = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    rgb = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)
    mx = rgb.max(2)
    dark = mx < HI
    lab, _ = ndimage.label(dark)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])                       # the dark region that touches the frame edge
    a = np.ones((H, W), np.float32)
    ramp = np.clip((mx - LO) / (HI - LO), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)
    a[bg] = ramp[bg]
    out = rgb.copy()
    m = bg & (a > 0.01)
    out[m] = np.clip(rgb[m] / a[m, None] * 0.6 + rgb[m] * 0.4, 0, 255)   # partly un-premultiply glows over black
    rgba = np.dstack([out, a * 255]).astype(np.uint8)
    enc.stdin.write(rgba.tobytes())
    n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print('frames', n)
