"""Posting rules: 4 slots a day, 4 hours apart, never between 12am and 6am."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

SLOT_HOURS = (8, 12, 16, 20)  # local time
QUIET_START, QUIET_END = 0, 6  # no uploads from 00:00 up to 06:00
MAX_PER_DAY = 4
# Slots are 4h apart; the slack absorbs a scheduler that starts one run late.
MIN_GAP = timedelta(hours=3)


def may_upload(now: datetime, uploads: list[datetime], tz: str) -> tuple[bool, str]:
    """Decide whether an upload is allowed at `now`. All datetimes are tz-aware."""
    zone = ZoneInfo(tz)
    local = now.astimezone(zone)
    if QUIET_START <= local.hour < QUIET_END:
        return False, f"quiet hours ({local:%H:%M} {tz})"
    today = [u for u in uploads if u.astimezone(zone).date() == local.date()]
    if len(today) >= MAX_PER_DAY:
        return False, f"already uploaded {len(today)} videos today"
    if uploads and now - max(uploads) < MIN_GAP:
        return False, "last upload was less than 3 hours ago"
    return True, f"ok ({len(today)} of {MAX_PER_DAY} uploaded today)"
