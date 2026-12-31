# Reels agent

Researches trending Shorts, makes a short animated video, and uploads it to YouTube.

| Part | Status |
| --- | --- |
| YouTube connection and upload (`agent/youtube.py`) | Written; not yet run against a real channel |
| Posting rules (`agent/schedule.py`) | Done: 08:00, 12:00, 16:00, 20:00; max 4 a day; never 12am-6am |
| Trend research (`agent/research.py`) | Written; not yet run against a real channel |
| Cartoon maker (`video/`) | One hand-written Hindi sample; the agent does not write its own stories yet |
| Automatic schedule | Not started; nothing posts by itself yet |

Start with [docs/CONNECT_YOUTUBE.md](docs/CONNECT_YOUTUBE.md). Uploads are private by default.

Make the sample: install `video/requirements.txt`, unpack the `vits-piper-hi_IN-*-medium` voices
from the [sherpa-onnx tts-models release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models),
then run `video/make.sh dadi_ki_rassi <voices folder> <output folder>` (needs ffmpeg and Playwright).

**Voice licences:** the `pratham` and `priyamvada` voices are marked non-commercial (CC BY-NC-SA).
Replace them, and check the licence of `rohan`, before posting on a channel that earns money.

Run the tests: `python -m unittest`
