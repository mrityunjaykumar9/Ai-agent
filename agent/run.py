"""Make and upload videos.

usage: python -m agent.run WORK_DIR [story.json]
POST_MODE=auto fills every free slot of the next 24 hours. POST_MODE=review uploads one
private video per slot for you to publish. Anything else uploads it as private at once. DRY_RUN=1 makes the video without uploading.
"""
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from .research import trending
from .schedule import free_slots, may_upload, next_slot
from .writer import ROOT, study, write
from .youtube import YouTube, YouTubeError

SEARCHES = ("hindi cartoon comedy shorts", "funny animated story hindi",
            "cartoon kahani shorts", "funny animal animation shorts")


def research(yt) -> list[dict]:
    found = {}
    for query in SEARCHES:
        for v in trending(yt, query):
            found[v["id"]] = v
    top = sorted(found.values(), key=lambda v: -v["views_per_hour"])[:30]
    return [{k: v[k] for k in ("title", "views_per_hour", "seconds")} for v in top]


def main(work: str, story_path: str | None = None, env=os.environ) -> int:
    out, tz = Path(work), env["CHANNEL_TIMEZONE"]
    mode, dry = env.get("POST_MODE"), env.get("DRY_RUN") == "1"
    now = datetime.now(timezone.utc)
    yt = YouTube(env)
    videos = yt.recent_videos()
    for v in videos[:20]:
        print(f"CHANNEL_STATS {v.get('views', 0):>7} views  {'public' if v.get('public') else 'not public'}  {v['title']}")
    taken = [v["live"] for v in videos if v["live"]]
    if dry:
        slots = [None]
    elif mode == "auto":
        # Fill the whole next day at once, so a late or skipped schedule loses nothing
        slots = free_slots(now, taken, tz)
    elif mode == "review":  # private videos have no go-live time, so count when they were added
        slot = next_slot(now, tz)
        ok = slot and may_upload(max(slot, now), [v["added"] for v in videos], tz)[0]
        slots = [None] if ok else []
    else:
        slots = [None] if may_upload(now, taken, tz)[0] else []
    if not slots:
        print("Nothing to do: every slot is filled")
        return 0
    print("Making videos for:", ", ".join(f"{s:%d %b %H:%M}" if s else "private upload" for s in slots))
    trends, ideas = [], []
    if not story_path:
        trends = research(yt)
        ideas = study(trends, [{"title": v["title"], "views": v.get("views", 0)} for v in videos if v.get("public")])
    used, failed = [v["title"] for v in videos], []
    for n, slot in enumerate(slots):
        try:
            title = post(yt, out / str(n), story_path, trends[:15], used,
                         ideas[n % len(ideas)] if ideas else None, slot, dry, env)
            used.append(title)
        except (YouTubeError, subprocess.CalledProcessError) as e:
            print(f"Video {n + 1} failed: {e}")
            failed.append(n)
    if failed:
        raise YouTubeError(f"{len(failed)} of {len(slots)} videos failed")
    return 0


def post(yt, out: Path, story_path, trends, used, idea, slot, dry, env) -> str:
    out.mkdir(parents=True, exist_ok=True)
    if not story_path:
        story = write(trends, used, idea=idea)
        story_path = out / "story.json"
        story_path.write_text(json.dumps(story, ensure_ascii=False, indent=2))
    story = json.loads(Path(story_path).read_text())
    print("STORY_JSON " + json.dumps(story, ensure_ascii=False), flush=True)
    subprocess.run([str(ROOT / "make.sh"), str(story_path), env["VOICES_DIR"], str(out)], check=True)
    length = json.loads((out / "timing.json").read_text())["duration"]
    if not 15 <= length <= 58:
        raise YouTubeError(f"Video is {length:.0f}s; expected 15 to 58")
    if dry:
        print("Dry run: not uploaded")
        return story["title"]
    tags = [t.lstrip("#") for t in story.get("tags", ["hindi cartoon", "comedy"])][:8]
    video = yt.upload(str(out / "video.mp4"), story["title"],
                      f"{story.get('description', '')}\n\n#shorts #cartoon #comedy #hindi".strip(),
                      tags, env["CHANNEL_TIMEZONE"], slot)
    print(f"Uploaded: https://youtube.com/shorts/{video['id']} ({video['status']})")
    return story["title"]


if __name__ == "__main__":
    try:
        sys.exit(main(*sys.argv[1:]))
    except YouTubeError as e:
        sys.exit(f"FAILED: {e}")
