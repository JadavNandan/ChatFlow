---
task-id: 2026-11-19-restore-selected-chat
flow: BUG_FIX
status: DONE
started: 2026-11-19T14:40:00+05:30
completed: 2026-11-19T14:42:00+05:30
---

# Task: Keep open chat after page refresh

## Flow: BUG_FIX

## Plan
- [x] Root cause named
- [x] Persist/restore selectedId per user
- [x] Security gate — PASSED
- [x] Code review — APPROVED
- [x] Verification — PASSED (eslint 0)

## Implementation Notes
Root cause: selectedId was in-memory only.
Fix: localStorage key `chatflow-selected-conversation:<userId>`; restore on load if conversation still exists; clear on back.

## Security Gate
BUG_FIX 5-point: PASSED — stores only conversation UUID, scoped per user; no secrets.

## Code Review
APPROVED

## Verification
npm run lint EXIT:0

## Final Status: DONE ✅
