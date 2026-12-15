# /// script
# dependencies = ["librosa>=0.10", "numpy", "soundfile"]
# ///
"""Film-clock audio for the 72.2 s cut with two RubUP ad breaks.

    uv run reel/audio/build_audio.py --song SONG.wav --banner BANNER.wav

Writes (48 kHz):
  reel/audio/vo.wav     the narration on the film clock: vo_story.wav (vo_build.py, 60 s) split at the
                        two ad points, BREAK seconds of silence inserted at each (the banner plays there)
  reel/audio/music.wav  the client's song as the bed, ducked under the banner, with the banner's own
                        audio laid in at both breaks
  reel/beats.json       the 120 BPM designed grid over the film clock (hits and contact sheets)
The song and the banner are third-party assets and are NOT kept in the repository: pass their paths.
Timings mirror film.js (INS, BREAK). The synthesized score (score.py) is the bed for the 60 s cut
without breaks.
"""
import argparse, json, pathlib
import numpy as np, soundfile as sf, librosa

HERE = pathlib.Path(__file__).resolve().parent
SR = 48000
BREAK = 6.1
INS = [28.18, 44.18]                      # story seconds where the narration pauses («…в истории.», «…ценники.»)
BREAKS = [a + i * BREAK for i, a in enumerate(INS)]   # film seconds the banner starts: 28.18, 50.28
DUR = 60.0 + BREAK * len(INS)             # 72.2 s

SONG_IN = 1.7          # film 0 = 1.7 s into the song (as in the giant-python cut)
FADE_END = 1.8         # fade-out at the very end
BANNER_GAIN_DB = 10.0  # the banner's audio over the bed (mix.mjs then sets the whole stem: --music-db -9)
DUCK_DB = -12.0        # the song under the banner


def load(path, ch=2):
    y, sr = sf.read(path, always_2d=True, dtype='float32')
    if sr != SR:
        y = librosa.resample(y.T, orig_sr=sr, target_sr=SR).T
    if y.shape[1] == 1 and ch == 2:
        y = np.repeat(y, 2, axis=1)
    return y


def ramp(n):
    return 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n, dtype=np.float32))


def build_vo():
    y, sr = sf.read(HERE / 'vo_story.wav', dtype='float32')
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
    N = int(round(DUR * SR))
    a0 = int(round(SONG_IN * SR))
    A = song[a0: a0 + N]
    out = np.zeros((N, 2), np.float32)
    out[: len(A)] = A
    nf = int(FADE_END * SR)
    out[N - nf:] *= ramp(nf)[::-1, None]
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
    sf.write(HERE / 'music.wav', out, SR, subtype='FLOAT')   # float: the banner may sum past 0 dBFS; mix.mjs sets the level
    print(f'music.wav {N / SR:.2f} s: song from {SONG_IN:.2f} s ({len(A) / SR:.2f} s used); banner at '
          f'{", ".join(f"{b:.2f}" for b in BREAKS)} (+{BANNER_GAIN_DB} dB, song {DUCK_DB} dB under it); peak {float(np.abs(out).max()):.2f}')


def build_grid():
    beats = [round(i * 0.5, 3) for i in range(int(DUR * 2) + 1)]
    grid = {"bpm": 120, "period": 0.5, "offset": 0.0, "beats": beats, "downbeats": beats[::4], "designed_bpm": 120,
            "breaks": BREAKS, "break": BREAK, "bar_energy": [],
            "source": "120 BPM designed grid over the film clock (72.2 s, two ad breaks); bed = the client's song"}
    (HERE.parent / 'beats.json').write_text(json.dumps(grid, indent=1))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--song', required=True)
    ap.add_argument('--banner', required=True)
    a = ap.parse_args()
    build_vo()
    build_music(a.song, a.banner)
    build_grid()
