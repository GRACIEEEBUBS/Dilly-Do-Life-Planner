---
name: Local planning dates
description: Calendar-date and time-conflict rules for generated Dilly Do schedules.
---

Generated schedules must use local calendar-date keys and allocate blocks around existing timed tasks rather than merely preserving overlapping entries.

**Why:** UTC-derived date keys can label the wrong day near local midnight, and fixed generated slots can silently collide with plans users already made.

**How to apply:** Any date-first planner or automatic schedule should share the local date-key convention, preview its final allocated times, and save exactly those non-overlapping times.