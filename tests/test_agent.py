import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest import mock
from zoneinfo import ZoneInfo

from agent import youtube
from agent.research import seconds, trending
from agent.schedule import SLOT_HOURS, may_upload

TZ = "Asia/Kolkata"
ENV = dict.fromkeys(youtube.SECRETS, "x")


def at(h, m=0, day=10):
    return datetime(2026, 1, day, h, m, tzinfo=ZoneInfo(TZ))


class Schedule(unittest.TestCase):
    def test_quiet_hours(self):
        for t, want in ((at(0), False), (at(5, 59), False), (at(6), True), (at(23, 59), True)):
            self.assertEqual(may_upload(t.astimezone(timezone.utc), [], TZ)[0], want, t)

    def test_full_day_of_slots_then_cap(self):
        done = []
        for h in SLOT_HOURS:
            self.assertTrue(may_upload(at(h), done, TZ)[0])
            done.append(at(h))
        self.assertFalse(may_upload(at(23, 30), done, TZ)[0])
        self.assertTrue(may_upload(at(8, day=11), done, TZ)[0])

    def test_gap(self):
        self.assertFalse(may_upload(at(10), [at(8)], TZ)[0])


class Upload(unittest.TestCase):
    def run_upload(self, allowed):
        sent = []

        def send(req, timeout=60):
            sent.append(req)
            if req.full_url == youtube.TOKEN:
                return {}, b'{"access_token":"t"}'
            if req.get_method() == "PUT":
                return {}, b'{"id":"v","status":{"privacyStatus":"private"}}'
            return {"Location": "https://upload.example/1"}, b""

        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "a.mp4")
            with open(p, "wb") as f:
                f.write(b"123")
            with mock.patch.object(youtube, "_send", send), \
                 mock.patch.object(youtube, "may_upload", return_value=(allowed, "x")), \
                 mock.patch.object(youtube.YouTube, "recent_uploads", return_value=[]):
                yt = youtube.YouTube(ENV)
                try:
                    return yt.upload(p, "T", "D", ["a"], TZ), sent
                except youtube.YouTubeError:
                    return None, sent

    def test_uploads_private_by_default(self):
        video, sent = self.run_upload(True)
        self.assertEqual(video["id"], "v")
        self.assertEqual(json.loads(sent[1].data)["status"]["privacyStatus"], "private")
        self.assertEqual(sent[2].get_header("Content-length"), "3")

    def test_blocked_upload_sends_nothing(self):
        video, sent = self.run_upload(False)
        self.assertIsNone(video)
        self.assertEqual(len(sent), 1)  # token only

    def test_missing_secret(self):
        with self.assertRaisesRegex(youtube.YouTubeError, "YT_CLIENT_ID"):
            youtube.YouTube({})


class Research(unittest.TestCase):
    def test_duration(self):
        self.assertEqual([seconds(s) for s in ("PT58S", "PT1M2S", "PT1M", "P0D")], [58, 62, 60, 0])

    def test_ranks_by_speed_and_drops_long(self):
        now = datetime(2026, 1, 10, tzinfo=timezone.utc)

        def v(i, hours, views, dur):
            return {"id": i, "contentDetails": {"duration": dur}, "statistics": {"viewCount": str(views)},
                    "snippet": {"title": i, "publishedAt": (now - timedelta(hours=hours)).isoformat()}}
        yt = mock.Mock()
        yt.get.side_effect = [{"items": [{"id": {"videoId": "x"}}]}, {"items": [
            v("old", 100, 1000, "PT30S"), v("fast", 10, 900, "PT30S"), v("long", 10, 9999, "PT3M")]}]
        self.assertEqual([x["id"] for x in trending(yt, "q", now)], ["fast", "old"])


if __name__ == "__main__":
    unittest.main()
