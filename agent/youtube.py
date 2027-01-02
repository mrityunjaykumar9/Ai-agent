"""Small YouTube Data API v3 client (standard library only)."""
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

from .schedule import may_upload

API = "https://www.googleapis.com/youtube/v3"
UPLOAD = "https://www.googleapis.com/upload/youtube/v3/videos"
TOKEN = "https://oauth2.googleapis.com/token"
SECRETS = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")


class YouTubeError(RuntimeError):
    pass


def _send(req, timeout=60):
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.headers, r.read()
    except urllib.error.HTTPError as e:
        raise YouTubeError(f"HTTP {e.code}: {e.read().decode(errors='replace')}") from e


def parse_time(s: str) -> datetime:
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


class YouTube:
    def __init__(self, env=os.environ):
        missing = [k for k in SECRETS if not env.get(k)]
        if missing:
            raise YouTubeError(f"Missing secrets: {', '.join(missing)} (see docs/CONNECT_YOUTUBE.md)")
        body = urllib.parse.urlencode({
            "client_id": env["YT_CLIENT_ID"].strip(),
            "client_secret": env["YT_CLIENT_SECRET"].strip(),
            "refresh_token": env["YT_REFRESH_TOKEN"].strip(),
            "grant_type": "refresh_token",
        }).encode()
        try:
            _, raw = _send(urllib.request.Request(TOKEN, data=body))
        except YouTubeError as e:
            if "invalid_grant" in str(e):
                raise YouTubeError(
                    "The refresh token is expired or revoked. Check that the Google app is "
                    "'In production', then repeat step 5 of docs/CONNECT_YOUTUBE.md."
                ) from e
            raise
        self._auth = {"Authorization": "Bearer " + json.loads(raw)["access_token"]}

    def get(self, resource: str, **params) -> dict:
        url = f"{API}/{resource}?{urllib.parse.urlencode(params)}"
        return json.loads(_send(urllib.request.Request(url, headers=self._auth))[1])

    def channel(self) -> dict:
        items = self.get("channels", part="snippet,contentDetails", mine="true").get("items")
        if not items:
            raise YouTubeError("This Google account has no YouTube channel.")
        return items[0]

    def recent_videos(self) -> list[dict]:
        """The channel's latest videos, manual uploads included: title, go-live and upload time.

        The go-live time is None for private videos that are not scheduled, such as tests.
        """
        playlist = self.channel()["contentDetails"]["relatedPlaylists"]["uploads"]
        try:
            data = self.get("playlistItems", part="snippet", playlistId=playlist, maxResults=50)
        except YouTubeError as e:
            if "playlistNotFound" in str(e):  # channel with no uploads yet
                return []
            raise
        ids = [i["snippet"]["resourceId"]["videoId"] for i in data.get("items", [])]
        if not ids:
            return []
        videos = self.get("videos", part="snippet,status,statistics", id=",".join(ids))["items"]
        out = []
        for v in videos:
            when = v["status"].get("publishAt")
            if not when and v["status"]["privacyStatus"] != "private":
                when = v["snippet"]["publishedAt"]
            out.append({"title": v["snippet"]["title"], "live": when and parse_time(when),
                        "added": parse_time(v["snippet"]["publishedAt"]),
                        "views": int(v.get("statistics", {}).get("viewCount", 0)),
                        "public": v["status"]["privacyStatus"] == "public"})
        return out

    def recent_uploads(self) -> list[datetime]:
        return [v["live"] for v in self.recent_videos() if v["live"]]

    def upload(self, path: str, title: str, description: str, tags: list[str],
               tz: str, publish_at: datetime | None = None) -> dict:
        """Upload one Short as private. Always enforces the posting rules first.

        With `publish_at`, YouTube makes it public at that time (at once if it has passed).

        A failed upload is not retried: a retry could post the same video twice.
        """
        now = datetime.now(timezone.utc)
        live = max(publish_at or now, now)
        ok, why = may_upload(live, self.recent_uploads(), tz)
        if not ok:
            raise YouTubeError(f"Upload blocked: {why}")
        status = {"privacyStatus": "private", "selfDeclaredMadeForKids": False,
                  "containsSyntheticMedia": False}  # cartoons are not realistic media
        if publish_at and live - now > timedelta(minutes=5):
            status["publishAt"] = live.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        elif publish_at:
            status["privacyStatus"] = "public"
        meta = json.dumps({
            "snippet": {"title": title[:100], "description": description, "tags": tags,
                        "categoryId": "1"},  # Film & Animation
            "status": status,
        }).encode()
        headers, _ = _send(urllib.request.Request(
            f"{UPLOAD}?uploadType=resumable&part=snippet,status", data=meta,
            headers={**self._auth, "Content-Type": "application/json; charset=UTF-8",
                     "X-Upload-Content-Type": "video/mp4"}))
        with open(path, "rb") as f:
            _, raw = _send(urllib.request.Request(
                headers["Location"], data=f, method="PUT",
                headers={**self._auth, "Content-Type": "video/mp4",
                         "Content-Length": str(os.path.getsize(path))}), timeout=600)
        video = json.loads(raw)
        got = video["status"]["privacyStatus"]
        if got != status["privacyStatus"]:
            print(f"WARNING: asked for {status['privacyStatus']}, YouTube set {got}")
        return video
