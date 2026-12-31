"""Speak a story's lines with free offline Hindi voices.

usage: voice.py story.json voices_dir out_dir
Writes voice.wav and timing.json (start/end second of every line).
"""
import json
import sys
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile as sf

RATE = 44100
LEAD = 0.15
# voice model, speaking speed, pitch factor (above 1 = higher)
CAST = {
    "narrator": ("rohan", 1.05, 1.0),
    "snake": ("pratham", 1.0, 1.22),
    "dadi": ("priyamvada", 0.95, 0.94),
}


def load(voices: Path, name: str):
    d = next(voices.glob(f"**/vits-piper-hi_IN-{name}-medium"))
    vits = sherpa_onnx.OfflineTtsVitsModelConfig(
        model=str(next(d.glob("*.onnx"))), tokens=str(d / "tokens.txt"),
        data_dir=str(d / "espeak-ng-data"))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(vits=vits, num_threads=2)))


def speak(tts, text, speed, pitch):
    # Resampling raises pitch and tempo together, so slow the speech to match.
    a = tts.generate(text, sid=0, speed=speed / pitch)
    x = np.asarray(a.samples, dtype=np.float32)
    n = int(len(x) / a.sample_rate / pitch * RATE)
    x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
    loud = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max())
    x = x[max(loud[0] - 400, 0):loud[-1] + 2000]
    voiced = x[np.abs(x) > 0.05 * np.abs(x).max()]
    return x * (0.16 / np.sqrt(np.mean(voiced ** 2)))


def main(story, voices, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    lines = json.loads(Path(story).read_text())["lines"]
    models, parts, timing, t = {}, [np.zeros(int(LEAD * RATE))], {}, LEAD
    for ln in lines:
        name, speed, pitch = CAST[ln["who"]]
        if name not in models:
            models[name] = load(Path(voices), name)
        x = speak(models[name], ln["text"], speed, pitch)
        sf.write(out / f"line_{ln['id']}.wav", x, RATE)
        # loudness per video frame drives the mouths
        hop = RATE // 30
        env = [float(np.sqrt(np.mean(x[i:i + hop] ** 2))) for i in range(0, len(x), hop)]
        peak = max(env)
        timing[ln["id"]] = {"who": ln["who"], "start": round(t, 3), "end": round(t + len(x) / RATE, 3),
                            "mouth": [round(e / peak, 2) for e in env]}
        parts += [x, np.zeros(int(ln["gap"] * RATE))]
        t += (len(parts[-2]) + len(parts[-1])) / RATE
    y = np.concatenate(parts)
    sf.write(out / "voice.wav", y, RATE)
    (out / "timing.json").write_text(json.dumps({"duration": len(y) / RATE, "lines": timing}))
    for k, v in timing.items():
        print(f"{k:8} {v['start']:6.2f} - {v['end']:6.2f}")
    print("total", round(len(y) / RATE, 2))


if __name__ == "__main__":
    main(*sys.argv[1:])
