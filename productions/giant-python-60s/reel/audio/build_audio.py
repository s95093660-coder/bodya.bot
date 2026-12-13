# /// script
# dependencies = ["librosa>=0.10", "numpy", "soundfile"]
# ///
"""Film-clock audio for the 100.2 s cut with two ad breaks.

    uv run reel/audio/build_audio.py --song SONG.wav --banner BANNER.wav

Writes (48 kHz):
  reel/audio/vo.wav     the narration on the film clock: vo_story.wav split at the two ad points,
                        BREAK seconds of silence inserted at each (the banner plays there)
  reel/audio/music.wav  the supplied song as the bed, edited to the picture, ducked under the banner,
                        with the banner's own audio laid in at both breaks
The song and the banner are third-party assets and are NOT kept in the repository: pass their paths.
Timings mirror film.js (INS, BREAK).
"""
import argparse, json, pathlib
import numpy as np, soundfile as sf, librosa

HERE = pathlib.Path(__file__).resolve().parent
SR = 48000
BREAK = 6.1
INS = [31.22, 48.31]                      # story seconds where the narration pauses (after «петли.», «песок.»)
BREAKS = [a + i * BREAK for i, a in enumerate(INS)]   # film seconds the banner starts: 31.22, 54.41
DUR = 88.0 + BREAK * len(INS)             # 100.2 s

SONG_IN = 1.7         # film 0 = 1.7 s into the song: its breakdown (song 77 s) lands on "by day it bows"
CUT_OUT = 93.3        # leave the song at this beat (end of the breakdown, before its fade)...
CUT_IN = 50.4         # ...and drop back into the loud section for the board, the party and the title
FADE_END = 1.6        # fade-out length at the very end
BANNER_GAIN_DB = 10.0  # the banner's audio over the bed (mix.mjs then sets the whole stem: --music-db -9)
DUCK_DB = -12.0       # the song under the banner


def load(path, ch=2):
    y, sr = sf.read(path, always_2d=True, dtype='float32')
    if sr != SR:
        y = librosa.resample(y.T, orig_sr=sr, target_sr=SR).T
    if y.shape[1] == 1 and ch == 2:
        y = np.repeat(y, 2, axis=1)
    return y


def ramp(n):
    return 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n, dtype=np.float32))


def snap(beats, t):
    return float(beats[np.argmin(np.abs(beats - t))])


def build_vo():
    src = HERE / 'vo_story.wav'
    y, sr = sf.read(src, dtype='float32')
    assert sr == SR, sr
    parts, prev = [], 0
    for a in INS:
        i = int(round(a * SR))
        parts += [y[prev:i], np.zeros(int(round(BREAK * SR)), np.float32)]
        prev = i
    parts.append(y[prev:])
    out = np.concatenate(parts)[: int(round(DUR * SR))]
    out = np.pad(out, (0, int(round(DUR * SR)) - len(out)))
    sf.write(HERE / 'vo.wav', out, SR, subtype='PCM_16')
    print(f'vo.wav  {len(out) / SR:.2f} s (silence at {", ".join(f"{b:.2f}" for b in BREAKS)})')


def build_music(song_path, banner_path):
    song = load(song_path)
    mono = librosa.to_mono(song.T)
    _, beats = librosa.beat.beat_track(y=librosa.resample(mono, orig_sr=SR, target_sr=22050), sr=22050, units='time', start_bpm=122)
    beats = np.asarray(beats)
    cut_out, cut_in = snap(beats, CUT_OUT), snap(beats, CUT_IN)
    # keep the downbeat phase: step the re-entry beat until both sit on the same beat of the bar
    i_out, i_in = int(np.argmin(np.abs(beats - cut_out))), int(np.argmin(np.abs(beats - cut_in)))
    while (i_in - i_out) % 4:
        i_in += 1
    cut_in = float(beats[i_in])
    N = int(round(DUR * SR))
    out = np.zeros((N, 2), np.float32)
    a0, a1 = int(round(SONG_IN * SR)), int(round(cut_out * SR))
    A = song[a0:a1]
    out[: len(A)] = A
    x = len(A)
    xf = int(0.03 * SR)                                   # 30 ms crossfade on the splice
    B = song[int(round(cut_in * SR)) - xf: int(round(cut_in * SR)) - xf + (N - x) + xf]
    r = ramp(xf)[:, None]
    out[x - xf: x] = out[x - xf: x] * (1 - r) + B[:xf] * r
    out[x: x + len(B) - xf] = B[xf:]
    # fade out at the end
    nf = int(FADE_END * SR)
    out[N - nf:] *= ramp(nf)[::-1, None]
    # duck the song under both banners (150 ms ramps) and lay the banner audio in
    ban = load(banner_path)
    g = np.ones(N, np.float32)
    duck, rn = 10 ** (DUCK_DB / 20), int(0.15 * SR)
    for b in BREAKS:
        s, e = int(round(b * SR)), int(round((b + BREAK) * SR))
        g[s:e] = duck
        g[s - rn: s] = 1 + (duck - 1) * ramp(rn)
        g[e: e + rn] = duck + (1 - duck) * ramp(rn)
    out *= g[:, None]
    bg = 10 ** (BANNER_GAIN_DB / 20)
    for b in BREAKS:
        s = int(round(b * SR)); n = min(len(ban), N - s)
        out[s: s + n] += ban[:n] * bg
    peak = float(np.abs(out).max())
    sf.write(HERE / 'music.wav', out, SR, subtype='FLOAT')   # float: the banner may sum past 0 dBFS; mix.mjs sets the level
    print(f'music.wav {N / SR:.2f} s: song {SONG_IN:.2f}-{cut_out:.3f} s, then {cut_in:.3f} s on at film {len(A) / SR:.3f} s; '
          f'banner at {", ".join(f"{b:.2f}" for b in BREAKS)} (+{BANNER_GAIN_DB} dB, song {DUCK_DB} dB under it); peak {peak:.2f}')
    json.dump({'song_in': SONG_IN, 'cut_out': cut_out, 'cut_in': cut_in, 'splice_film': len(A) / SR, 'breaks': BREAKS, 'break': BREAK},
              open(HERE / 'music_edit.json', 'w'), indent=1)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--song', required=True)
    ap.add_argument('--banner', required=True)
    a = ap.parse_args()
    build_vo()
    build_music(a.song, a.banner)
