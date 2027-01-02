import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest import mock
from zoneinfo import ZoneInfo

from agent import run, writer, youtube
from agent.research import seconds, trending
from agent.schedule import SLOT_HOURS, may_upload, next_slot
from agent.writer import check, example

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
        self.assertFalse(may_upload(at(10), [at(12)], TZ)[0])  # one already scheduled

    def test_next_slot(self):
        for t, want in ((at(6, 47), 8), (at(9, 20), 8), (at(9, 40), 12), (at(18, 47), 20),
                        (at(22), None), (at(2), None), (at(5, 40), 8)):
            got = next_slot(t.astimezone(timezone.utc), TZ)
            self.assertEqual(got and got.hour, want, t)


class Upload(unittest.TestCase):
    def run_upload(self, allowed, publish_at=None):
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
                    return yt.upload(p, "T", "D", ["a"], TZ, publish_at), sent
                except youtube.YouTubeError:
                    return None, sent

    def test_uploads_private_by_default(self):
        video, sent = self.run_upload(True)
        self.assertEqual(video["id"], "v")
        self.assertEqual(json.loads(sent[1].data)["status"]["privacyStatus"], "private")
        self.assertEqual(sent[2].get_header("Content-length"), "3")

    def test_schedules_future_and_publishes_late_slot(self):
        now = datetime.now(timezone.utc)
        status = json.loads(self.run_upload(True, now + timedelta(hours=1))[1][1].data)["status"]
        self.assertEqual(status["privacyStatus"], "private")
        self.assertIn("publishAt", status)
        status = json.loads(self.run_upload(True, now - timedelta(minutes=20))[1][1].data)["status"]
        self.assertEqual(status["privacyStatus"], "public")
        self.assertNotIn("publishAt", status)

    def test_blocked_upload_sends_nothing(self):
        video, sent = self.run_upload(False)
        self.assertIsNone(video)
        self.assertEqual(len(sent), 1)  # token only

    def test_private_tests_do_not_count(self):
        def v(title, privacy, at=None):
            return {"snippet": {"title": title, "publishedAt": "2026-01-01T00:00:00Z"},
                    "status": {"privacyStatus": privacy, **({"publishAt": at} if at else {})}}
        yt = object.__new__(youtube.YouTube)
        yt.channel = lambda: {"contentDetails": {"relatedPlaylists": {"uploads": "u"}}}
        item = {"snippet": {"resourceId": {"videoId": "x"}}}
        yt.get = mock.Mock(side_effect=[{"items": [item]}, {"items": [
            v("test", "private"), v("sched", "private", "2026-01-02T00:00:00Z"), v("pub", "public")]}])
        self.assertEqual([x["live"] and x["live"].day for x in yt.recent_videos()], [None, 2, 1])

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


class Run(unittest.TestCase):
    def go(self, mode, videos, clock):
        """Return the publish times passed to upload."""
        yt = mock.Mock()
        yt.recent_videos.return_value = videos
        yt.upload.return_value = {"id": "v", "status": {}}

        def fake_make(cmd, check):
            with open(os.path.join(cmd[3], "timing.json"), "w") as f:
                json.dump({"duration": 30}, f)
        with tempfile.TemporaryDirectory() as d:
            story = str(writer.ROOT / "stories" / "bandar_ka_mobile.json")
            env = {"CHANNEL_TIMEZONE": TZ, "VOICES_DIR": "v", "POST_MODE": mode}
            with mock.patch.object(run, "YouTube", return_value=yt), \
                 mock.patch.object(run.subprocess, "run", fake_make), mock.patch.object(run, "datetime") as dt:
                dt.now.return_value = clock.astimezone(timezone.utc)
                self.assertEqual(run.main(d, story, env), 0)
        return [c.args[5] for c in yt.upload.call_args_list]

    def test_one_late_run_fills_the_next_day(self):
        self.assertEqual(self.go("auto", [], at(23, 10)), [at(h, day=11) for h in SLOT_HOURS])
        self.assertEqual(self.go("auto", [], at(13, 15)), [at(16), at(20), at(8, day=11), at(12, day=11)])

    def test_filled_slots_are_left_alone(self):
        full = [{"title": "a", "live": at(h, day=11), "added": at(23)} for h in SLOT_HOURS]
        self.assertEqual(self.go("auto", full, at(23, 30)), [])
        late = [{"title": "a", "live": at(13, 15), "added": at(13)}]
        self.assertEqual(self.go("auto", late, at(14))[0], at(20))

    def test_review(self):
        private = [{"title": "a", "live": None, "added": at(6, 50)}]
        self.assertEqual(self.go("review", [], at(6, 47)), [None])
        self.assertEqual(self.go("review", private, at(7, 27)), [])


class Story(unittest.TestCase):
    def test_example_is_valid(self):
        self.assertEqual(check(example()), [])

    def test_retries_when_busy_but_not_on_bad_key(self):
        good = ({}, b'{"candidates":[{"content":{"parts":[{"text":"ok"}]}}]}')
        env = {"GEMINI_API_KEY": "k"}
        with mock.patch.object(writer.time, "sleep"), mock.patch.object(writer, "_send") as send:
            send.side_effect = [youtube.YouTubeError("HTTP 503: busy"), TimeoutError(), good]
            self.assertEqual(writer.ask("x", env), "ok")
            send.reset_mock()
            send.side_effect = [youtube.YouTubeError("HTTP 400: bad key"), good]
            with self.assertRaises(youtube.YouTubeError):
                writer.ask("x", env)
            self.assertEqual(send.call_count, 1)

    def test_write_fixes_then_edits(self):
        good = example()
        final = {**good, "title": "नया"}
        replies = iter(["not json", json.dumps(good), json.dumps(final)])
        self.assertEqual(writer.write([], [], lambda _: next(replies))["title"], "नया")

    def test_study(self):
        self.assertEqual(writer.study([], [], lambda _: '{"ideas": ["a"]}'), ["a"])
        self.assertEqual(writer.study([], [], lambda _: "nonsense"), [])
        self.assertIn("idea XYZ", writer.prompt([], [], "idea XYZ"))

    def test_briefs_vary(self):
        self.assertGreater(len({writer.brief() for _ in range(20)}), 15)

    def test_catches_bad_stories(self):
        s = example()
        s["lines"][0]["shot"]["actors"][0]["who"] = "batman"
        s["lines"][1]["text"] = "hello there"
        s["lines"][2]["who"] = "sher"
        text = " ".join(check(s))
        for word in ("batman", "Devanagari", "sher"):
            self.assertIn(word, text)
        self.assertTrue(check({"title": "x"}))
        self.assertTrue(check([1]))


if __name__ == "__main__":
    unittest.main()
