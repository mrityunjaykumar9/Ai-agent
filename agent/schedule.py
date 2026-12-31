"""Posting rules: 4 slots a day, 4 hours apart, never between 12am and 6am."""
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

SLOT_HOURS = (8, 12, 16, 20)  # local time
QUIET_START, QUIET_END = 0, 6  # no uploads from 00:00 up to 06:00
MAX_PER_DAY = 4
# Slots are 4h apart; the slack absorbs a scheduler that starts one run late.
MIN_GAP = timedelta(hours=3)


def next_slot(now: datetime, tz: str) -> datetime | None:
    """The slot to fill now: up to 2.5h ahead, or missed by at most 90 minutes."""
    local = now.astimezone(ZoneInfo(tz))
    for hour in SLOT_HOURS:
        slot = datetime.combine(local.date(), time(hour), local.tzinfo)
        if timedelta(minutes=-90) <= slot - local <= timedelta(minutes=150):
            return slot
    return None


def may_upload(now: datetime, uploads: list[datetime], tz: str) -> tuple[bool, str]:
    """Decide whether a video may go live at `now`, given when the others go live.

    All datetimes are tz-aware. `uploads` may include scheduled, future videos.
    """
    zone = ZoneInfo(tz)
    local = now.astimezone(zone)
    if QUIET_START <= local.hour < QUIET_END:
        return False, f"quiet hours ({local:%H:%M} {tz})"
    today = [u for u in uploads if u.astimezone(zone).date() == local.date()]
    if len(today) >= MAX_PER_DAY:
        return False, f"already uploaded {len(today)} videos today"
    if any(abs(now - u) < MIN_GAP for u in uploads):
        return False, "another video goes live within 3 hours of this time"
    return True, f"ok ({len(today)} of {MAX_PER_DAY} uploaded today)"
