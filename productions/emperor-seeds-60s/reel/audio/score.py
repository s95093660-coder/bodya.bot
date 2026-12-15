# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Score for «Император и семечко» (60 s, 120 BPM, 4/4, beat grid offset 0 = film seconds * 2).

    MOTION_REEL_SKILL=<skill> uv run reel/audio/score.py

G gong-mode pentatonic (G A B D E) and its relative E yu-mode for the sad turns. Guzheng (plucked
string), erhu (bowed lead with vibrato), dizi (breathy flute), gong, woodblock and taiko drums,
all synthesized. The bed stays light: the voice-over carries the story (mix.mjs ducks it further).
  0.0-4.6    the palace: gong, drone, rising guzheng figure, taiko from the gate
  4.6-9.9    the ancestors and the decree: solemn erhu over a low pad, gong on ONE YEAR (8.0)
  9.9-11.9   a sea of children / the kitchen: bustling guzheng tremolo, woodblock
 11.9-17.5   the boy at home: playful woodblock groove, dizi tune; night thins out; calendar ticks
 17.5-20.4   the ant (dead stop), four sacks (low march), the burst, the tear
 20.4-28.0   the window, eleven months of nights: a guzheng lullaby + dizi
 28.0-35.4   the neighbour's sprout -> giant flower -> cart -> «Братан»: bouncy comic groove
 35.4-38.35  the seasons turn, the palace fly-in: build, taiko roll, riser
 38.35-42.9  the hall as a jungle, price tags: grand groove, gong
 42.9-44.9   the boy cries in the corner: erhu alone
 44.9-50.5   the emperor walks: heartbeat taiko, drone; three punch-ins; «Этот…»
 50.5-53.0   the heir! the children laugh: stab, comic run
 53.0-57.0   the boiled seeds: mystery pluck, sepia erhu, the glow
 57.0-60.0   the fakes wilt, the boy smiles: warm G major resolution, gong, ring-out
Writes reel/audio/music.wav and reel/beats.json (designed grid).
"""
import json
import os
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal


def _skill_dir():
    if os.environ.get("MOTION_REEL_SKILL"):
        return Path(os.environ["MOTION_REEL_SKILL"])
    found = sorted((Path.home() / ".claude/plugins").glob("**/skills/motion-reel/scripts/dsp.py"))
    if found:
        return found[-1].parent.parent
    sys.exit("set MOTION_REEL_SKILL to the folder that holds the motion-reel SKILL.md")


sys.path.insert(0, str(_skill_dir() / "scripts"))
from dsp import *  # noqa: E402,F403

HERE = Path(__file__).resolve().parent
FILM = HERE.parent
BPM = 120
DUR = 60.0
N = int(SR * DUR)
seed(20261215)


def B(t):
    """film seconds -> beats on the 120 BPM grid"""
    return t * 2.0


# ---------------------------------------------------------------- instruments

@lru_cache(maxsize=None)
def zheng(note, length=0.7, bright=0.8):
    """guzheng: a bright Karplus-Strong pluck with a little bend-up on the attack"""
    return ks_pluck(hz(note), length, bright=bright, buzz=0.05)


def erhu(notes, length, glide=0.0, vib=1.0, cutoff=2400):
    """bowed two-string fiddle: thin saw + nasal band, slow-onset vibrato, optional slide (semitones)"""
    n = int(length * SR)
    t = tvec(n)
    x = np.zeros(n)
    for nt in notes:
        f0 = hz(nt)
        f = f0 * 2 ** ((glide * np.clip(t / max(length * 0.4, 0.05), 0, 1)) / 12)
        f = f * (1 + vib * 0.014 * np.sin(2 * np.pi * 5.8 * t) * np.clip((t - 0.12) / 0.25, 0, 1))
        ph = np.cumsum(f) / SR
        x += 2 * (ph % 1) - 1
    x = filt(x, "lowpass", cutoff) + 0.6 * filt(x, "bandpass", (900, 1800))
    return np.tanh(1.2 * x / len(notes)) * adsr(n, 0.08, 0.2, 0.8, 0.12)


def dizi(note, length):
    """bamboo flute: sine + a bit of 2nd harmonic + breath noise, vibrato"""
    n = int(length * SR)
    t = tvec(n)
    f = hz(note) * (1 + 0.008 * np.sin(2 * np.pi * 6.2 * t) * np.clip((t - 0.1) / 0.2, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    breath = filt(rng.standard_normal(n), "bandpass", (hz(note) * 1.4, hz(note) * 2.8)) * 0.18
    return (x + breath) * adsr(n, 0.04, 0.1, 0.85, 0.08)


def gong(length=4.0, f0=110.0):
    """tam-tam: inharmonic partials with a slow bloom and a slight downward bend"""
    n = int(length * SR)
    t = tvec(n)
    x = np.zeros(n)
    for k, (r, a, d) in enumerate(((1.0, 1.0, 2.6), (1.47, 0.7, 2.0), (2.09, 0.55, 1.6), (2.76, 0.4, 1.3), (3.9, 0.3, 0.9), (5.2, 0.2, 0.6))):
        f = f0 * r * (1 - 0.012 * (1 - np.exp(-t / 0.6)))
        x += a * np.sin(2 * np.pi * np.cumsum(f) / SR + k) * np.exp(-t / d)
    shimmer = filt(rng.standard_normal(n), "bandpass", (1700, 3400)) * np.exp(-t / 1.2) * (1 - np.exp(-t / 0.25)) * 0.35
    hit = filt(rng.standard_normal(n), "lowpass", 900) * np.exp(-t / 0.05) * 0.6
    return np.tanh(1.3 * (x * (1 - np.exp(-t / 0.02)) * 0.45 + shimmer + hit))


def woodblock(f=1250.0, g=1.0):
    n = int(0.12 * SR)
    t = tvec(n)
    x = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t)
    return x * np.exp(-t / 0.025) * (1 - np.exp(-t / 0.0005)) * g


def taiko(big=False):
    n = int((0.9 if big else 0.5) * SR)
    t = tvec(n)
    f = (62 if big else 85) + 70 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.32 if big else 0.18))
    skin = filt(rng.standard_normal(n), "lowpass", 1800) * np.exp(-t / 0.02) * 0.5
    return np.tanh(2.0 * (body + skin)) * (1 - np.exp(-t / 0.001))


def drone(notes, length, cutoff=800):
    return pad_chord(notes, length, cutoff, attack=1.0, release=1.2, voices=4, detune=0.07)


# ---------------------------------------------------------------- the score

def main():
    drums, perc, bass, music, lead, fx = (Bus(DUR, BPM) for _ in range(6))

    G_ = (["G3", "B3", "D4"], "G2")
    Em = (["E3", "G3", "B3"], "E2")
    C_ = (["C3", "E3", "G3"], "C2")
    D_ = (["D3", "A3", "D4"], "D2")
    Am = (["A2", "E3", "A3"], "A1")
    prog = [G_, Em, C_, D_, G_, Am, D_, G_]
    sad = [Em, C_, Am, Em]

    def chord_at(p, t, t0):
        return p[int((t - t0) // 2) % len(p)]

    up = [("G4", 0), ("A4", 0.25), ("B4", 0.5), ("D5", 0.75), ("E5", 1.0), ("D5", 1.5), ("G5", 2.0)]

    # ---- 0-4.6 the palace
    fx.add(gong(4.5, 98), B(0.0), 0.55)
    music.add(drone(["G2", "D3", "G3"], 4.9, 700), B(0.0), 0.24)
    for t0 in (0.15, 1.6):
        for nt, b in up:
            music.add(zheng(nt, 0.8), B(t0) + b, 0.3, pan=0.25)
    for k, t in enumerate(np.arange(2.4, 4.6, 0.5)):
        perc.add(taiko(k % 4 == 0), B(t), 0.55 if k % 2 == 0 else 0.3)
        perc.add(woodblock(900, 0.5), B(t) + 0.5, 0.18, pan=0.3)
    bass.add(bass_note("G1", 2.2, 300), B(2.4), 0.35)

    # ---- 4.6-9.9 the ancestors, the decree
    music.add(drone(["E2", "B2", "E3"], 5.5, 650), B(4.6), 0.26)
    for nt, t, ln, gl in (("B4", 4.8, 0.6, 0), ("A4", 5.4, 0.3, 0), ("G4", 5.7, 0.5, 0), ("E4", 6.2, 0.9, 0),
                          ("G4", 7.2, 0.45, 0), ("A4", 7.65, 0.35, 2), ("B4", 8.0, 1.2, 0), ("D5", 9.2, 0.6, -2)):
        lead.add(erhu([nt], ln, glide=gl), B(t), 0.26, pan=-0.1)
    for t in np.arange(4.6, 9.9, 2.0):
        perc.add(taiko(True), B(t), 0.4)
        perc.add(taiko(), B(t) + 1.5, 0.22)
    fx.add(gong(2.6, 131), B(8.0), 0.32)
    bass.add(bass_note("E1", 3.2, 260), B(4.6), 0.3)
    bass.add(bass_note("B1", 1.9, 260), B(8.0), 0.3)

    # ---- 9.9-11.9 a sea of children / the kitchen
    for i, t in enumerate(np.arange(9.9, 11.85, 0.125)):
        nt = ["D5", "E5", "G5", "E5", "D5", "B4", "A4", "B4"][i % 8]
        music.add(zheng(nt, 0.3), B(t), 0.13 + 0.05 * (i % 2 == 0), pan=0.35 * np.sin(i * 0.7))
    for k, t in enumerate(np.arange(9.9, 11.9, 0.25)):
        perc.add(woodblock(1300 if k % 2 else 1000, 0.6), B(t), 0.15, pan=-0.3)
    for k, t in enumerate(np.arange(9.9, 11.9, 0.5)):
        bass.add(bass_note(chord_at(prog, t, 9.9)[1], 0.25, 800), B(t), 0.35)
    fx.add(riser(0.6), B(11.3), 0.12)

    # ---- 11.9-17.5 the boy at home: woodblock groove + dizi
    tune = [("B4", 0, 0.25), ("D5", 0.5, 0.25), ("E5", 1.0, 0.5), ("D5", 1.5, 0.25), ("B4", 2.0, 0.25), ("A4", 2.5, 0.5),
            ("G4", 3.0, 0.25), ("A4", 3.5, 0.25), ("B4", 4.0, 0.75), ("D5", 5.0, 0.25), ("B4", 5.5, 0.25), ("G4", 6.0, 1.0)]
    for k in range(int((17.5 - 11.9) * 2)):
        t = 11.9 + k * 0.5
        night = 16.07 <= t < 16.67
        b = B(t)
        perc.add(woodblock(1250 if k % 2 else 950, 0.7), b, 0.12 if night else 0.2, pan=0.25 * (-1) ** k)
        if not night:
            perc.add(woodblock(1600, 0.4), b + 0.5, 0.08, pan=-0.3)
            if k % 2 == 0:
                drums.add(taiko(), b, 0.25)
        ch = chord_at(prog, t, 11.9)
        bass.add(bass_note(ch[1] if k % 2 == 0 else ch[0][1].replace("3", "2"), 0.22, 700), b, 0.0 if night else 0.32)
        if k % 2 == 1 and not night:
            music.add(pluck(ch[0], 0.15, 2600), b, 0.09, pan=0.2)
    for nt, b, ln in tune:
        if B(12.4) + b < B(16.0):
            lead.add(dizi(nt, ln * 0.5 + 0.05), B(12.4) + b, 0.18, pan=-0.15)
    music.add(drone(["G3", "D4"], 0.7, 1800), B(16.07), 0.08)          # night shimmer

    # ---- 17.5-20.4 ant stop / sacks / burst / tear
    music.add(zheng("E5", 0.6), B(17.5), 0.25)
    for t in (17.8, 18.35, 18.9, 19.45):
        drums.add(taiko(True), B(t), 0.4)
        bass.add(bass_note("E1", 0.4, 300), B(t), 0.35)
        perc.add(woodblock(700, 0.6), B(t) + 0.5, 0.15)
    music.add(drone(["E2", "B2"], 2.3, 500), B(17.8), 0.18)
    fx.add(riser(0.5), B(19.5), 0.15)
    for nt, t, ln, gl in (("B4", 20.45, 0.35, 0), ("A4", 20.8, 0.3, 0), ("G4", 21.1, 0.25, 0), ("E4", 21.35, 0.7, -1)):
        lead.add(erhu([nt], ln, glide=gl, vib=1.3), B(t), 0.24, pan=-0.1)

    # ---- 20.4-28.0 the window, eleven months of nights: lullaby
    music.add(pad_chord(["G3", "B3", "D4", "E4"], 7.8, (900, 2000), attack=0.8, release=1.0), B(20.4), 0.2)
    bass.add(bass_note("G1", 2.6, 220), B(21.4), 0.25)
    bass.add(bass_note("E1", 2.6, 220), B(24.0), 0.25)
    bass.add(bass_note("C2", 2.0, 220), B(26.0), 0.25)
    arp = ["G4", "B4", "D5", "E5", "D5", "B4"]
    for i, t in enumerate(np.arange(21.4, 27.9, 0.25)):
        music.add(zheng(arp[i % 6] if t < 23.5 else ["E4", "G4", "B4", "D5", "B4", "G4"][i % 6], 0.6, 0.6), B(t), 0.1 + 0.04 * (i % 2 == 0), pan=0.3 * np.sin(i * 0.4))
    for t in np.arange(23.5, 27.9, 0.5):
        perc.add(woodblock(2000, 0.3), B(t), 0.06, pan=0.4)
    for nt, t, ln in (("D5", 22.0, 0.8), ("E5", 23.0, 0.5), ("D5", 23.5, 0.9), ("B4", 24.8, 0.5), ("A4", 25.4, 1.0), ("G4", 26.6, 1.2)):
        lead.add(dizi(nt, ln), B(t), 0.12, pan=-0.2)

    # ---- 28.0-35.4 the neighbour: bouncy comic groove
    for k in range(int((35.2 - 28.0) * 2)):
        t = 28.0 + k * 0.5
        b = B(t)
        drums.add(taiko(), b, 0.35 if k % 2 == 0 else 0.0)
        drums.add(clap(tight=True), b, 0.16 if k % 2 else 0.0, pan=0.1)
        perc.add(woodblock(1400, 0.6), b + 0.5, 0.12, pan=0.3)
        ch = chord_at(prog, t, 28.0)
        bass.add(bass_note(ch[1], 0.18, 1000), b, 0.4)
        bass.add(bass_note(D_[1] if ch is G_ else G_[1], 0.14, 900), b + 0.5, 0.25)
        if k % 2 == 1:
            music.add(pluck(ch[0], 0.14, 3000), b + 0.5, 0.1, pan=-0.2)
    for nt, t in (("G5", 29.6), ("A5", 29.72), ("B5", 29.84), ("D6", 29.96)):           # sprout pops
        music.add(zheng(nt, 0.4), B(t), 0.18, pan=0.3)
    for i, t in enumerate(np.arange(31.0, 31.5, 0.0625)):                                 # giant flower gliss
        music.add(zheng(["G4", "A4", "B4", "D5", "E5", "G5", "A5", "B5"][i % 8], 0.5), B(t), 0.14, pan=-0.3 + i * 0.08)
    fx.add(gong(1.6, 196), B(31.5), 0.16)
    for nt, t in (("D5", 34.0), ("B4", 34.25), ("G4", 34.5), ("D4", 34.75)):            # «Братан» smug descent
        lead.add(erhu([nt], 0.22, vib=0.4), B(t), 0.16)

    # ---- 35.4-38.35 the seasons turn, the palace fly-in: build
    music.add(pad_chord(["G3", "D4", "G4"], 3.0, (500, 3200), attack=0.4, release=0.3), B(35.4), 0.22)
    for i, t in enumerate(np.arange(35.4, 38.3, 0.125)):
        music.add(zheng(["G4", "A4", "B4", "D5", "E5"][i % 5] if t < 37.0 else ["D5", "E5", "G5", "A5", "B5"][i % 5], 0.3), B(t), 0.08 + 0.06 * (t - 35.4) / 2.9, pan=0.3 * np.sin(i))
    for k, t in enumerate(np.arange(35.4, 37.5, 0.5)):
        drums.add(taiko(), B(t), 0.3)
    t, gap = 37.5, 0.25
    while t < 38.3:                                                                        # taiko roll
        drums.add(taiko(), B(t), 0.25 + 0.4 * (t - 37.5) / 0.85)
        t += gap
        gap = max(0.07, gap * 0.8)
    fx.add(riser(0.9), B(37.45), 0.25)

    # ---- 38.35-42.9 the hall as a jungle: grand groove
    fx.add(gong(3.5, 98), B(38.35), 0.5)
    drums.add(taiko(True), B(38.35), 0.8)
    for k in range(int((42.9 - 38.35) * 2)):
        t = 38.35 + k * 0.5
        b = B(t)
        drums.add(taiko(k % 4 == 0), b, 0.4 if k % 2 == 0 else 0.18)
        perc.add(woodblock(1200, 0.6), b + 0.5, 0.1, pan=0.3)
        ch = chord_at(prog, t, 38.35)
        bass.add(bass_note(ch[1], 0.3, 800), b, 0.36)
        if k % 2 == 1:
            music.add(pluck(ch[0], 0.18, 2800), b, 0.1, pan=-0.2)
    for t0 in (38.6, 40.6):
        for nt, b in up:
            music.add(zheng(nt, 0.7), B(t0) + b, 0.2, pan=0.25)

    # ---- 42.9-44.9 the boy cries: erhu alone
    music.add(drone(["E2", "B2", "E3"], 2.2, 500), B(42.9), 0.2)
    for nt, t, ln, gl in (("E5", 42.95, 0.5, 0), ("D5", 43.45, 0.3, 0), ("B4", 43.75, 0.45, 0), ("A4", 44.2, 0.65, -1)):
        lead.add(erhu([nt], ln, glide=gl, vib=1.4), B(t), 0.24, pan=-0.1)

    # ---- 44.9-50.5 the emperor walks: heartbeat taiko, drone; punch-ins; «Этот…»
    music.add(drone(["E2", "B2"], 3.4, 420), B(44.9), 0.26)
    for t in np.arange(44.9, 48.2, 0.5):
        drums.add(taiko(), B(t), 0.38)
        drums.add(taiko(), B(t) + 0.3, 0.18)
    music.add(drone(["E2", "F2"], 2.3, 380), B(48.2), 0.22)            # dissonant hold under the punch-ins
    fx.add(riser(0.55), B(49.4), 0.2)

    # ---- 50.5-53.0 the heir! the children laugh
    fx.add(gong(2.8, 110), B(50.5), 0.45)
    music.add(pad_chord(["G3", "B3", "D4", "G4"], 1.9, 2600, attack=0.02, release=0.6), B(50.5), 0.3)
    bass.add(bass_note("G1", 1.6, 600), B(50.5), 0.45)
    drums.add(taiko(True), B(50.5), 0.7)
    for i, t in enumerate(np.arange(52.37, 52.95, 0.083)):                           # laugh run, down
        music.add(zheng(["B5", "A5", "G5", "E5", "D5", "B4", "A4"][i % 7], 0.3), B(t), 0.16, pan=0.3)

    # ---- 53.0-57.0 the boiled seeds: mystery, sepia erhu, the glow
    music.add(drone(["E2", "B2"], 4.0, 450), B(53.0), 0.22)
    for i, t in enumerate(np.arange(53.0, 56.0, 0.5)):
        music.add(zheng(["E4", "B3", "G4", "B3"][i % 4], 0.7, 0.5), B(t), 0.14, pan=-0.2)
    for nt, t, ln in (("B4", 53.7, 0.4), ("A4", 54.1, 0.4), ("G4", 54.5, 0.8)):
        lead.add(erhu([nt], ln, vib=0.8, cutoff=1500), B(t), 0.14, pan=0.1)
    music.add(pad_chord(["B4", "E5", "G5"], 1.2, 5000, attack=0.5, release=0.4), B(55.9), 0.08)   # glow

    # ---- 57.0-60.0 the fakes wilt, the boy smiles: resolution
    for nt, t in (("D5", 57.0), ("B4", 57.3), ("A4", 57.6), ("G4", 57.9)):           # wilting fall
        music.add(zheng(nt, 0.4), B(t), 0.14, pan=0.2)
    fx.add(gong(2.2, 98), B(58.4), 0.35)
    music.add(pad_chord(["G3", "B3", "D4", "E4", "G4"], 1.6, (1200, 3000), attack=0.06, release=0.6), B(58.4), 0.3)
    bass.add(bass_note("G1", 1.5, 400), B(58.4), 0.4)
    for i, (nt, t) in enumerate((("G4", 58.45), ("A4", 58.55), ("B4", 58.65), ("D5", 58.75), ("E5", 58.85), ("G5", 58.95), ("D6", 59.2), ("G5", 59.45))):
        music.add(zheng(nt, 0.9), B(t), 0.18, pan=-0.3 + i * 0.08)
    lead.add(dizi("G5", 1.1), B(58.9), 0.12)

    # ---- mix the bed
    ir = reverb_ir(2.0, 0.55)
    wet_src = music.x * 0.45 + lead.x * 0.5 + perc.x * 0.12 + fx.x * 0.3
    wet = np.stack([signal.fftconvolve(wet_src[c], ir[c])[: wet_src.shape[1]] for c in range(2)])
    bed = drums.x * 0.8 + perc.x * 0.75 + bass.x * 0.8 + music.x * 0.85 + lead.x * 0.9 + fx.x * 0.7 + wet * 0.45
    bed = np.stack([filt(ch, "highpass", 30) for ch in bed])[:, :N]
    # dead stop on the ant (17.5) and before «Этот» (49.75-49.95): only reverb tails survive
    for a, b in ((17.47, 17.56), (49.72, 49.95)):
        i, j = int(a * SR), int(b * SR)
        bed[:, i:j] *= np.linspace(1, 0.15, j - i)
    bed /= np.abs(bed).max() + 1e-9
    bed *= 0.5
    fade = int(0.6 * SR)
    bed[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")
    print(f"music.wav: {bed.shape[1] / SR:.2f} s")

    beats = [round(i * 0.5, 3) for i in range(int(DUR * 2) + 1)]
    grid = {"bpm": BPM, "period": 0.5, "offset": 0.0, "beats": beats, "downbeats": beats[::4], "designed_bpm": BPM,
            "sections": {"hook": [0, 9.9], "home": [9.9, 17.5], "nights": [17.5, 28.0], "neighbour": [28.0, 35.4],
                         "palace": [35.4, 44.9], "verdict": [44.9, 53.0], "truth": [53.0, 57.0], "end": [57.0, 60.0]},
            "bar_energy": [], "source": "120 BPM designed grid (offset 0); score synthesized in reel/audio/score.py"}
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))


if __name__ == "__main__":
    main()
