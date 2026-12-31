"""Check the YouTube connection. Reads only; uploads nothing."""
import os
import sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from .research import trending
from .schedule import SLOT_HOURS, may_upload
from .youtube import YouTube, YouTubeError


def main() -> int:
    tz = os.environ.get("CHANNEL_TIMEZONE")
    if not tz:
        print("Missing variable CHANNEL_TIMEZONE, for example Asia/Kolkata")
        return 1
    try:
        now = datetime.now(timezone.utc)
        local = now.astimezone(ZoneInfo(tz))
        yt = YouTube()
        print(f"Connected to channel: {yt.channel()['snippet']['title']}")
        print(f"Channel time: {local:%Y-%m-%d %H:%M} {tz}; slots: {SLOT_HOURS}")
        print(f"Upload allowed now: {may_upload(now, yt.recent_uploads(), tz)}")
        print("Trending animated Shorts this week:")
        for v in trending(yt, "animated story shorts")[:10]:
            print(f"  {v['views_per_hour']:>9,}/h  {v['seconds']:>2}s  {v['title']}")
    except YouTubeError as e:
        print(f"FAILED: {e}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
