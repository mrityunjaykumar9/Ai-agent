# Reels agent

Researches trending Shorts, makes a short animated video, and uploads it to YouTube.

| Part | Status |
| --- | --- |
| YouTube connection and upload (`agent/youtube.py`) | Written; not yet run against a real channel |
| Posting rules (`agent/schedule.py`) | Done: 08:00, 12:00, 16:00, 20:00; max 4 a day; never 12am-6am |
| Trend research (`agent/research.py`) | Written; not yet run against a real channel |
| Script, voice and animation | Not started |
| Automatic schedule | Not started; nothing posts by itself yet |

Start with [docs/CONNECT_YOUTUBE.md](docs/CONNECT_YOUTUBE.md). Uploads are private by default.

Run the tests: `python -m unittest`
