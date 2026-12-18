---
id: DRAFT-0002
title: Mark habits done for today
status: Draft
assignee: []
created_date: '2026-12-15T16:26:46Z'
updated_date: '2026-12-15T16:30:27Z'
labels: []
milestone: m-0
dependencies:
  - TASK-0001
type: feature
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
APPROVED by user on 2026-12-15 as part of milestone m-0. Standalone tracker; device-local browser storage with no account or sync; today is the device local calendar day. Depends on TASK-0001. Reminders, streaks, history views, and sharing are excluded.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A habit can be marked done and undone, with its current state visible immediately.
- [ ] #2 Completion survives a reload, and a save failure is reported.
- [ ] #3 Habits begin unmarked on a new local calendar day.
<!-- AC:END -->
