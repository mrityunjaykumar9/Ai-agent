"""Find which Shorts are taking off now, ranked by views per hour."""
import re
from datetime import datetime, timedelta, timezone

from .youtube import parse_time


def seconds(iso: str) -> int:
    m = re.fullmatch(r"P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?", iso)
    if not m:
        return 0
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return ((d * 24 + h) * 60 + mi) * 60 + s


def trending(yt, query: str, now: datetime | None = None, days: int = 7,
             max_seconds: int = 60) -> list[dict]:
    now = now or datetime.now(timezone.utc)
    after = (now - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    found = yt.get("search", part="id", q=query, type="video", videoDuration="short",
                   order="viewCount", publishedAfter=after, maxResults=50)
    ids = [i["id"]["videoId"] for i in found.get("items", [])]
    if not ids:
        return []
    details = yt.get("videos", part="snippet,statistics,contentDetails", id=",".join(ids))
    out = []
    for v in details["items"]:
        length = seconds(v["contentDetails"]["duration"])
        if not 0 < length <= max_seconds:
            continue
        # Floor the age so a minutes-old video cannot top the list by accident.
        hours = max((now - parse_time(v["snippet"]["publishedAt"])).total_seconds() / 3600, 6)
        views = int(v["statistics"].get("viewCount", 0))
        out.append({"title": v["snippet"]["title"], "id": v["id"], "seconds": length,
                    "views": views, "views_per_hour": round(views / hours)})
    return sorted(out, key=lambda x: -x["views_per_hour"])
