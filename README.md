# Reels agent

Researches trending Shorts, makes a short animated video, and uploads it to YouTube.

| Part | Status |
| --- | --- |
| YouTube connection and upload (`agent/youtube.py`) | Connection tested on the real channel |
| Posting rules (`agent/schedule.py`) | 08:00, 12:00, 16:00, 20:00; max 4 a day; never 12am-6am. Each run fills the next 24 hours |
| Trend research (`agent/research.py`) | Tested on live data |
| Story writer (`agent/writer.py`) | Needs `GEMINI_API_KEY` |
| Cartoon maker (`video/`) | Turns a story JSON into a finished video |
| Automatic posting (`.github/workflows/post-video.yml`) | Off until the variable `POST_MODE` is `review` (uploads private videos for you to publish) or `auto` (publishes by itself) |

Setup: [YouTube](docs/CONNECT_YOUTUBE.md), then [the story writer](docs/CONNECT_GEMINI.md).

**To stop all posting:** delete the `POST_MODE` variable in Settings > Secrets and variables > Actions.

Make a video by hand: install `video/requirements.txt`, unpack
[kokoro-multi-lang-v1_0](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) into a folder,
then run `video/make.sh video/stories/bandar_ka_mobile.json <voices folder> <output folder>`
(needs ffmpeg and Playwright). The voices are Kokoro, Apache 2.0, so commercial use is allowed.

Run the tests: `python -m unittest`
