"""Make original music and sound effects, then mix them under the voice.

usage: audio.py story.json work_dir   (needs voice.wav and timing.json there)
Music and effects sit at half the voice level (-6 dB).
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

R = 44100
rng = np.random.default_rng(7)


def tt(d):
    return np.arange(int(d * R)) / R


def sweep(f, amp):
    return np.sin(2 * np.pi * np.cumsum(f) / R) * amp


def noise(n, smooth):
    return np.convolve(rng.normal(size=n), np.ones(smooth) / smooth, "same")


def pluck(freq, d=0.45):
    t = tt(d)
    return sum(np.sin(2 * np.pi * freq * k * t) / k ** 1.6 * np.exp(-t * (7 + 3 * k)) for k in range(1, 6))


def drum(f, d=0.22):
    t = tt(d)
    return sweep(f * (1 + 1.2 * np.exp(-t * 40)), np.exp(-t * 18))


def effect(name):
    if name == "hiss":
        t = tt(.55)
        x = rng.normal(size=len(t))
        return (x - np.convolve(x, np.ones(6) / 6, "same")) * np.sin(np.pi * t / .55) * .6
    if name == "slide":
        t = tt(.5)
        return sweep(900 - 1200 * t, np.sin(np.pi * t / .5) * .6)
    if name == "sting":
        t = tt(.9)
        return sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (110, 131, 156)) * np.exp(-t * 4) * .3
    if name == "wobble":
        t = tt(.9)
        return sweep(330 + 60 * np.sin(2 * np.pi * 6 * t), np.sin(np.pi * t / .9) * .5)
    if name == "pop":
        t = tt(.12)
        return sweep(400 + 5000 * t, np.exp(-t * 30))
    if name == "stretch":
        t = tt(1.5)
        return sweep(180 + 260 * t + 25 * np.sin(2 * np.pi * 14 * t), np.sin(np.pi * t / 1.5) * .45)
    if name == "boing":
        t = tt(.7)
        return sweep(190 + 110 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4), np.exp(-t * 5))
    if name == "ting":
        t = tt(1.2)
        return sum(np.sin(2 * np.pi * f * t) * a for f, a in ((1760, .5), (2640, .3), (3520, .2))) * np.exp(-t * 4)
    if name == "thud":
        t = tt(.6)
        return sweep(60 + 90 * np.exp(-t * 25), np.exp(-t * 8)) + noise(len(t), 30) * np.exp(-t * 14) * 2
    raise ValueError(f"unknown sound effect {name}")


def put(track, x, t):
    i = max(int(t * R), 0)
    x = x[:max(len(track) - i, 0)]
    track[i:i + len(x)] += x


def level(x):
    """RMS over the parts that are actually sounding."""
    f = np.sqrt(np.mean(x[:len(x) // 1323 * 1323].reshape(-1, 1323) ** 2, axis=1))
    return np.sqrt(np.mean(f[f > f.max() * .1] ** 2))


def main(story, work):
    work, story = Path(work), json.loads(Path(story).read_text())
    timing = json.loads((work / "timing.json").read_text())
    voice, _ = sf.read(work / "voice.wav")
    lines = timing["lines"]
    music, sfx = np.zeros(len(voice)), np.zeros(len(voice))

    # Playful plucked tune over a tabla-like beat
    beat = 60 / 116 / 2
    tune = [0, 4, 7, 4, 9, 7, 4, None, 2, 5, 9, 5, 7, 4, 2, None]
    bass = [0, 0, 5, 7]
    for i in range(int(len(voice) / R / beat)):
        t, n = i * beat, tune[i % 16]
        if n is not None:
            put(music, pluck(392 * 2 ** (n / 12)) * .5, t)
        if i % 4 == 0:
            put(music, pluck(98 * 2 ** (bass[i // 4 % 4] / 12), .7) * .9, t)
        put(music, drum(95 if i % 4 == 0 else 210 if i % 2 else 150) * (.6 if i % 2 == 0 else .3), t)
    for stop in story.get("music_stops", []):  # comic silence under a line
        a, b = (int(lines[stop][k] * R) for k in ("start", "end"))
        gain = np.interp(np.arange(len(music)), [a - R // 10, a, b, b + R // 5], [1, 0, 0, 1])
        music *= gain
    cues = story.get("sfx") or [[ln["sfx"], ln["id"], -0.1] for ln in story["lines"] if ln.get("sfx")]
    for name, line, offset in cues:
        x = effect(name)
        put(sfx, x / np.abs(x).max(), lines[line]["start"] + offset)

    v = level(voice)
    music *= .5 * v / level(music)
    sfx *= .5 * v / level(sfx)
    sfx = np.clip(sfx, -.7 * np.abs(voice).max(), .7 * np.abs(voice).max())
    mix = voice + music + sfx
    fade = int(.35 * R)
    mix[-fade:] *= np.linspace(1, 0, fade)
    sf.write(work / "mix.wav", mix * .95 / np.abs(mix).max(), R)
    print(f"music {20 * np.log10(level(music) / v):.1f} dB, sfx {20 * np.log10(level(sfx) / v):.1f} dB vs voice")


if __name__ == "__main__":
    main(*sys.argv[1:])
