"""Make and upload one video.

usage: python -m agent.run WORK_DIR [story.json]
POST_MODE=auto schedules it to go public at the next slot. POST_MODE=review uploads one
private video per slot for you to publish. Anything else uploads it as private at once. DRY_RUN=1 makes the video without uploading.
"""
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from .research import trending
from .schedule import may_upload, next_slot
from .writer import ROOT, write
from .youtube import YouTube, YouTubeError

SEARCHES = ("hindi cartoon comedy shorts", "funny animated story hindi")


def main(work: str, story_path: str | None = None, env=os.environ) -> int:
    out, tz = Path(work), env["CHANNEL_TIMEZONE"]
    auto, dry = env.get("POST_MODE") == "auto", env.get("DRY_RUN") == "1"
    now = datetime.now(timezone.utc)
    review = env.get("POST_MODE") == "review"
    slot = next_slot(now, tz) if auto or review else None
    if (auto or review) and not slot:
        print("No posting slot near this time; nothing to do")
        return 0
    yt = YouTube(env)
    videos = yt.recent_videos()
    if review:  # private videos have no go-live time, so count when they were added
        slot, others = None, [v["added"] for v in videos]
    else:
        others = [v["live"] for v in videos if v["live"]]
    ok, why = may_upload(max(slot or now, now), others, tz)
    print(f"Slot: {slot or 'none (private upload)'}; {why}")
    if not ok and not dry:
        return 0
    out.mkdir(parents=True, exist_ok=True)
    if not story_path:
        # Rotate the search so stories do not all follow one trend
        query = SEARCHES[now.toordinal() % 2 ^ (now.hour // 4) % 2]
        story = write(trending(yt, query)[:15], [v["title"] for v in videos])
        story_path = out / "story.json"
        story_path.write_text(json.dumps(story, ensure_ascii=False, indent=2))
    story = json.loads(Path(story_path).read_text())
    print(f"Story: {story['title']}")
    print("STORY_JSON " + json.dumps(story, ensure_ascii=False), flush=True)
    subprocess.run([str(ROOT / "make.sh"), str(story_path), env["VOICES_DIR"], str(out)], check=True)
    length = json.loads((out / "timing.json").read_text())["duration"]
    if not 15 <= length <= 58:
        raise YouTubeError(f"Video is {length:.0f}s; expected 15 to 58")
    if dry:
        print("Dry run: not uploaded")
        return 0
    tags = [t.lstrip("#") for t in story.get("tags", ["hindi cartoon", "comedy"])][:8]
    video = yt.upload(str(out / "video.mp4"), story["title"],
                      f"{story.get('description', '')}\n\n#shorts #cartoon #comedy #hindi".strip(),
                      tags, tz, slot)
    print(f"Uploaded: https://youtube.com/shorts/{video['id']} ({video['status']})")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(*sys.argv[1:]))
    except YouTubeError as e:
        sys.exit(f"FAILED: {e}")
