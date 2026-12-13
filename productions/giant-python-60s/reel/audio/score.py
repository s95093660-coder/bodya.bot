# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Score for "Гигантский питон" (88 s, 120 BPM, 4/4, beat grid offset 0 = film seconds * 2).

    MOTION_REEL_SKILL=<skill> uv run reel/audio/score.py

D Hijaz (D Eb F# G A Bb C) for the desert, an oud-like plucked motif over frame-drum / tabla.
  0.0-13.8   hook: oud motif + drone, light dum-tek, the race picks up
 13.8-27.6   the rival's strut: kick/clap, walking bass, swagger stabs
 27.6-31.3   the engineer: drums out, warm D major pad
 31.3-35.6   the old boss goes purple: low dissonant stabs
 35.6-46.2   months pass: tick-tock groove, the motif returns
 46.2-50.9   handful of sand: pad only (banner 2)
 50.9-55.2   the rival finishes first: fanfare, crash on the ribbon (52.7)
 55.2-63.1   heat / frost / anchors: thin pulse, explanation bed
 63.1-68.5   tension: drone + accelerating heartbeat, riser into BAH (68.5)
 68.5-74.2   BAH: sub drop, then the sad brass as oil rains on the rival
 74.2-79.8   the loops breathe: swelling pad + gentle arpeggio
 79.8-88.0   thirty days, not a drop: full D major groove, end chord under the title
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
DUR = 88.0
N = int(SR * DUR)
seed(20261213)


def B(t):
    """film seconds -> beats on the 120 BPM grid"""
    return t * 2.0


# ---------------------------------------------------------------- instruments

@lru_cache(maxsize=None)
def oud(note, length=0.5, bright=0.7):
    return ks_pluck(hz(note), length, bright=bright, buzz=0.3)


def shaker(g=1.0):
    n = int(0.09 * SR)
    t = tvec(n)
    return filt(rng.standard_normal(n), "highpass", 5000) * np.sin(np.pi * np.clip(t / 0.09, 0, 1)) ** 2 * g


def tick():
    n = int(0.05 * SR)
    t = tvec(n)
    return (np.sin(2 * np.pi * 2400 * t) * 0.6 + filt(rng.standard_normal(n), "highpass", 4000) * 0.4) * np.exp(-t / 0.008)


def brass(notes, length, cutoff=1800, glide=0.0, vib=0.0):
    """Cartoon brass stab / sad trombone: saw stack with a pitch glide and vibrato."""
    n = int(length * SR)
    t = tvec(n)
    x = np.zeros(n)
    for nt in notes:
        f0 = hz(nt)
        f = f0 * 2 ** ((glide * np.clip(t / length, 0, 1)) / 12) * (1 + vib * 0.012 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t / 0.15, 0, 1))
        ph = np.cumsum(f) / SR
        x += 2 * (ph % 1) - 1
        ph2 = np.cumsum(f * 1.004) / SR
        x += 2 * (ph2 % 1) - 1
    x = sweep_filter(x, 300 + cutoff * (1 - np.exp(-t / 0.05)) * np.exp(-t / (length * 1.2)), "lowpass", 1.2)
    return np.tanh(1.5 * x / len(notes)) * adsr(n, 0.02, 0.15, 0.7, 0.08)


def heartbeat():
    n = int(0.5 * SR)
    t = tvec(n)
    f = 48 + 40 * np.exp(-t / 0.04)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    return np.tanh(2.2 * x) * (1 - np.exp(-t / 0.002))


def drone(notes, length, cutoff=900):
    return pad_chord(notes, length, cutoff, attack=1.2, release=1.5, voices=4, detune=0.08)


# ---------------------------------------------------------------- the score

def main():
    drums, perc, bass, music, fx = (Bus(DUR, BPM) for _ in range(5))

    # chords (notes, bass root)
    D_ = (["D3", "A3", "F#4"], "D2")
    Eb = (["Eb3", "G3", "Bb3"], "Eb2")
    Gm = (["G2", "D3", "Bb3"], "G1")
    Cm = (["C3", "Eb3", "G3"], "C2")
    Gj = (["G2", "D3", "B3"], "G1")
    Aj = (["A2", "E3", "C#4"], "A1")
    Dmaj7 = (["D3", "A3", "C#4", "F#4"], "D2")
    Bm = (["B2", "F#3", "D4"], "B1")

    hijaz_prog = [D_, Eb, D_, Gm, D_, Eb, Cm, D_]        # one chord per bar (2 s)
    major_prog = [D_, Gj, Aj, D_, Bm, Gj, Aj, D_]

    def bar_chord(prog, t, t0):
        return prog[int((t - t0) // 2) % len(prog)]

    # ---- 0-13.8 hook: drone + oud motif, dum-tek frame drum from the race (4.25)
    music.add(drone(["D2", "A2", "D3"], 14.2, 700), 0, 0.22)
    motif = [("D4", 0), ("Eb4", 0.25), ("F#4", 0.5), ("G4", 0.75), ("A4", 1.0), ("A4", 1.5), ("Bb4", 1.75),
             ("A4", 2.0), ("G4", 2.5), ("F#4", 2.75), ("Eb4", 3.0), ("D4", 3.5)]
    for rep, t0 in enumerate((0.0, 4.25, 8.79)):
        for k, (nt, b) in enumerate(motif):
            music.add(oud(nt, 0.6 if k in (5, 11) else 0.35), B(t0) + b, 0.34 if rep == 0 else 0.28, pan=0.2)
    for b in np.arange(B(4.25), B(13.8), 1.0):
        bb = b - B(4.25)
        perc.add(bayan("ge", 0.6), b, 0.55 if bb % 4 == 0 else 0.35)
        perc.add(dayan("ti"), b + 0.5, 0.2, pan=0.2)
        if bb % 4 == 3:
            perc.add(dayan("na"), b + 0.75, 0.18, pan=-0.2)
        drums.add(shaker(), b + 0.25, 0.1, pan=0.3)
        drums.add(shaker(), b + 0.75, 0.07, pan=0.3)
    for k in range(int(B(13.8) - B(4.25))):
        t = 4.25 + k * 0.5
        bass.add(bass_note(bar_chord(hijaz_prog, t, 4.25)[1], 0.22, 700), B(t), 0.35 if k % 2 == 0 else 0.0)
    fx.add(riser(1.2), B(12.6), 0.18)

    # ---- 13.8-27.6 the rival's strut (kick/clap, walking bass, brass stabs on the motto)
    s0, s1 = 13.83, 27.57
    for k in range(int((s1 - s0) * 2)):
        t = s0 + k * 0.5
        b = B(t)
        drums.add(kick(), b, 0.75 if k % 2 == 0 else 0.0)
        if k % 2 == 1:
            drums.add(clap(tight=True), b, 0.32, pan=0.05)
        drums.add(hat(), b + 0.5, 0.12, pan=0.25)
        ch = bar_chord(hijaz_prog, t, s0)
        root = ch[1]
        walk = [root, root[:-1] + str(int(root[-1]) + 1), root, root[:-1] + str(int(root[-1]) + 1)]
        bass.add(bass_note(walk[k % 4], 0.26, 900), b, 0.5)
        if k % 4 == 1:
            music.add(brass(ch[0], 0.18, 2200), b + 0.5, 0.16, pan=-0.15)
    # brass "ta-daa" on the motto plate (16.8) and the NO TURNS sign (21.0)
    music.add(brass(["D4", "F#4", "A4"], 0.7, 2600), B(16.77), 0.3)
    music.add(brass(["Eb4", "G4", "Bb4"], 0.25, 2400), B(21.03), 0.25)
    music.add(brass(["D4", "F#4", "A4"], 0.5, 2400), B(21.4), 0.25)
    for nt, t in (("A4", 25.4), ("G4", 25.65), ("F#4", 25.9), ("Eb4", 26.15), ("D4", 26.4)):  # boss laugh run
        music.add(oud(nt, 0.3), B(t), 0.3, pan=0.2)

    # ---- 27.6-31.3 the engineer: drums out, warm pad + soft high oud
    music.add(pad_chord(Dmaj7[0], 4.0, 1600, attack=0.4, release=0.8), B(27.57), 0.32)
    bass.add(bass_note("D2", 3.6, 300), B(27.57), 0.35)
    for nt, t in (("F#5", 28.0), ("A5", 28.5), ("C#6", 29.0), ("A5", 29.5), ("F#5", 30.0), ("E5", 30.5)):
        music.add(oud(nt, 0.9, 0.5), B(t), 0.18, pan=-0.25)

    # ---- 31.3-35.6 the old boss goes purple: low dissonant stabs, rumbling bass
    for t in (31.35, 32.59, 33.4, 34.2, 34.9):
        music.add(brass(["D3", "Eb3", "A3"], 0.35, 1100), B(t), 0.34, pan=0.0)
        drums.add(kick(soft=True), B(t), 0.6)
    music.add(drone(["D2", "Eb2"], 4.4, 400), B(31.29), 0.25)

    # ---- 35.6-46.2 months pass: tick-tock groove + motif
    m0, m1 = 35.59, 46.19
    for k in range(int((m1 - m0) * 2)):
        t = m0 + k * 0.5
        b = B(t)
        drums.add(tick(), b, 0.18 if k % 2 == 0 else 0.11, pan=0.35 if k % 2 == 0 else -0.35)
        if k % 2 == 0:
            perc.add(bayan("ge", 0.5), b, 0.4 if k % 8 == 0 else 0.25)
        else:
            perc.add(dayan("na"), b, 0.15, pan=0.15)
        ch = bar_chord(hijaz_prog, t, m0)
        if k % 2 == 0:
            bass.add(bass_note(ch[1], 0.35, 600), b, 0.38)
    for rep, t0 in enumerate((36.75, 41.45)):
        for nt, b in motif:
            music.add(oud(nt, 0.35), B(t0) + b, 0.22, pan=0.2)
    for t in (39.65, 40.5):   # stomping boss
        drums.add(kick(), B(t), 0.7); perc.add(bayan("ka"), B(t), 0.4)

    # ---- 46.2-50.9 handful of sand: pad + sparkle
    music.add(pad_chord(["D3", "A3", "E4", "F#4"], 4.9, 1400, attack=0.6, release=0.8), B(46.19), 0.3)
    bass.add(bass_note("D2", 4.5, 260), B(46.19), 0.3)
    for i, t in enumerate(np.arange(46.7, 50.6, 0.25)):
        music.add(oud(["A5", "F#5", "E5", "D5"][i % 4], 0.3, 0.4), B(t), 0.07, pan=0.4 * np.sin(i))

    # ---- 50.9-55.2 rival finishes: fanfare, crash on the scissors
    fx.add(riser(1.6), B(50.95), 0.2)
    fan = [(["D4", "F#4", "A4"], 52.1, 0.25), (["D4", "F#4", "A4"], 52.35, 0.25), (["G4", "B4", "D5"], 52.67, 0.6),
           (["A4", "C#5", "E5"], 53.4, 0.3), (["D4", "F#4", "A4", "D5"], 53.8, 1.2)]
    for notes, t, ln in fan:
        music.add(brass(notes, ln, 2800), B(t), 0.3)
    for k in range(int((55.21 - 52.1) * 2)):
        t = 52.1 + k * 0.5
        drums.add(kick(), B(t), 0.65 if k % 2 == 0 else 0)
        if k % 2:
            drums.add(clap(), B(t), 0.3)
        bass.add(bass_note(bar_chord(major_prog, t, 52.1)[1], 0.3, 900), B(t), 0.45)
    drums.add(crash(1.6), B(52.67), 0.22)

    # ---- 55.2-63.1 heat / frost / anchors: thin pulse
    for k in range(int((63.11 - 55.21) * 2)):
        t = 55.21 + k * 0.5
        drums.add(shaker(), B(t) + 0.25, 0.07, pan=0.3)
        if k % 2 == 0:
            perc.add(bayan("ge", 0.4), B(t), 0.22)
    music.add(drone(["D3", "A3"], 2.6, 1200), B(55.21), 0.18)            # heat: open drone
    music.add(drone(["D4", "Eb4"], 1.5, 3000), B(56.0), 0.08)            # shimmering heat
    fx.add(whoosh(0.9, 3000, 400), B(57.75), 0.2)                         # cold snap
    music.add(drone(["D5", "A5"], 1.4, 5000), B(57.9), 0.06)             # frost glass
    music.add(drone(["D2", "A2", "D3"], 4.2, 700), B(58.97), 0.2)
    for t in (59.45, 60.5, 61.6):
        music.add(oud("A4", 0.4), B(t), 0.25); music.add(oud("D5", 0.4), B(t) + 0.25, 0.25)

    # ---- 63.1-68.5 tension: drone + heartbeat accelerating, riser into BAH
    music.add(drone(["D2", "Eb2", "A2"], 5.5, 500), B(63.11), 0.3)
    t, gap = 63.2, 0.9
    while t < 68.3:
        drums.add(heartbeat(), B(t), 0.55 + 0.3 * (t - 63.2) / 5.1)
        drums.add(heartbeat(), B(t + 0.18), 0.35)
        t += gap
        gap = max(0.32, gap * 0.9)
    fx.add(riser(2.4), B(66.1), 0.3)
    for k, t in enumerate(np.arange(66.85, 68.45, 0.125)):   # creak ticks
        perc.add(dayan("ti", 300), B(t), 0.05 + 0.15 * k / 13, pan=0.3 * (-1) ** k)

    # ---- 68.5 BAH: sub drop (the impact itself is in the SFX), then sad brass for the oil
    fx.add(sub_drop(1.6, 80, 28), B(68.5), 0.8)
    for notes, t, ln, gl in ((["A3"], 71.25, 0.45, -1), (["Ab3"], 71.75, 0.45, -1), (["G3"], 72.25, 0.45, -1),
                             (["F#3"], 72.75, 1.4, -2)):
        music.add(brass(notes, ln, 1200, glide=gl, vib=1.0), B(t), 0.4, pan=-0.1)
    for t in np.arange(69.17, 71.2, 0.5):
        perc.add(bayan("ka"), B(t), 0.18)
    music.add(drone(["D2", "A2"], 2.1, 500), B(69.17), 0.2)

    # ---- 74.2-79.8 the loops breathe: swelling pad + arpeggio
    music.add(pad_chord(Dmaj7[0], 5.6, (700, 2600), attack=1.5, release=1.0), B(74.19), 0.32)
    bass.add(bass_note("D2", 5.2, 280), B(74.19), 0.3)
    arp = ["D4", "F#4", "A4", "C#5", "A4", "F#4"]
    for i, t in enumerate(np.arange(74.5, 79.6, 0.25)):
        music.add(oud(arp[i % len(arp)], 0.4, 0.5), B(t), 0.12 + 0.06 * np.sin(i * 0.5) ** 2, pan=-0.2)

    # ---- 79.8-88 thirty days, not a drop: full groove in D major, end chord
    g0, g1 = 79.75, 85.09
    for k in range(int((g1 - g0) * 2)):
        t = g0 + k * 0.5
        b = B(t)
        drums.add(kick(), b, 0.8 if k % 2 == 0 else 0)
        if k % 2:
            drums.add(clap(), b, 0.35)
        drums.add(hat(), b + 0.5, 0.13, pan=0.25)
        perc.add(dayan("na"), b + 0.25, 0.12, pan=-0.25)
        ch = bar_chord(major_prog, t, g0)
        bass.add(bass_note(ch[1] if k % 2 == 0 else ch[1][:-1] + str(int(ch[1][-1]) + 1), 0.3, 1000), b, 0.5)
        if k % 2 == 1:
            music.add(pluck(ch[0], 0.2, 3000), b + 0.5, 0.16, pan=0.15)
    motif_major = [("D5", 0), ("E5", 0.25), ("F#5", 0.5), ("A5", 1.0), ("F#5", 1.5), ("E5", 1.75), ("D5", 2.0),
                   ("A4", 2.5), ("B4", 3.0), ("D5", 3.5)]
    for t0 in (81.7, 83.7):
        for nt, b in motif_major:
            music.add(oud(nt, 0.4), B(t0) + b, 0.28, pan=0.2)
    drums.add(crash(1.8), B(81.7), 0.25)
    # title: big D major chord + bell-like high oud, ring out to the end
    music.add(pad_chord(["D3", "A3", "D4", "F#4", "A4"], 2.9, 2400, attack=0.05, release=1.6), B(85.09), 0.36)
    music.add(brass(["D4", "F#4", "A4", "D5"], 1.6, 2600), B(85.09), 0.25)
    bass.add(bass_note("D2", 2.6, 500), B(85.09), 0.5)
    drums.add(kick(), B(85.09), 0.9)
    drums.add(crash(2.4), B(85.09), 0.2)
    for nt, t in (("D6", 85.5), ("A5", 85.75), ("F#5", 86.0), ("D5", 86.25)):
        music.add(oud(nt, 1.2, 0.6), B(t), 0.16, pan=0.3)

    # ---- mix the bed
    kick_t = [i / 2 for i in range(int(DUR * 2))]
    pump = sidechain([t for t in kick_t if (13.83 <= t < 27.57) or (79.75 <= t < 85.09) or (52.1 <= t < 55.2)],
                     bass.x.shape[1], 0.3, 0.1)
    ir = reverb_ir(1.6, 0.4)
    wet_src = music.x * 0.4 + perc.x * 0.15 + fx.x * 0.1
    wet = np.stack([signal.fftconvolve(wet_src[c], ir[c])[: wet_src.shape[1]] for c in range(2)])
    bed = drums.x * 0.8 + perc.x * 0.8 + bass.x * pump * 0.8 + music.x * pump * 0.8 + fx.x * 0.7 + wet * 0.4
    bed = np.stack([filt(ch, "highpass", 28) for ch in bed])[:, :N]
    # BAH: a hard cut of the bed for a beat (only the sub drop survives)
    a, b = int(68.48 * SR), int(69.17 * SR)
    bed[:, a:b] = (fx.x[:, a:b] * 0.7)
    bed /= np.abs(bed).max() + 1e-9
    bed *= 0.5
    fade = int(1.2 * SR)
    bed[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")
    print(f"music.wav: {bed.shape[1] / SR:.2f} s")

    beats = [round(i * 0.5, 3) for i in range(int(DUR * 2) + 1)]
    grid = {"bpm": BPM, "period": 0.5, "offset": 0.0, "beats": beats, "downbeats": beats[::4],
            "designed_bpm": BPM,
            "sections": {"hook": [0, 27.6], "engineer": [27.6, 31.3], "office": [31.3, 35.6], "months": [35.6, 46.2],
                         "sand": [46.2, 50.9], "finish": [50.9, 55.2], "physics": [55.2, 63.1],
                         "tension": [63.1, 68.5], "burst": [68.5, 74.2], "breathe": [74.2, 79.8], "end": [79.8, 88]},
            "bar_energy": [], "source": "reel/audio/score.py designed grid (120 BPM, offset 0)"}
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))


if __name__ == "__main__":
    main()
