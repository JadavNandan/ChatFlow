---
task-id: 2026-11-18-fix-formatconversations-usecallback
flow: BUG_FIX
status: DONE
started: 2026-11-18T17:52:00+05:30
completed: 2026-11-18T17:55:00+05:30
---

# Task: Fix formatConversations unstable useCallback dependency warning

## Flow: BUG_FIX

## Brainstorm
N/A (BUG_FIX — no brainstorm)

## Plan
- [x] Root cause named
- [x] Stabilize formatConversations with useCallback
- [x] Security gate — PASSED
- [x] Code review — APPROVED
- [x] Verification — PASSED (eslint exit 0)

## Implementation Notes

### Reproduction
- Command: `npm run lint -- src/pages/dashboard/Dashboard.jsx`
- Error: formatConversations makes useCallback deps change every render

### Trace
- Symptom site: Dashboard.jsx:25
- Origin site: Dashboard.jsx:17 (plain function recreated each render)

### Root Cause
`formatConversations` was a plain inner function recreated every render; listing it in `refreshConversations` deps defeated useCallback.
Location: frontend/src/pages/dashboard/Dashboard.jsx:17-25

### Fix
Wrapped `formatConversations` in `useCallback([user.id])` and added it to the load `useEffect` deps.

## Security Gate
BUG_FIX 5-point: PASSED
1. Functional lint only — not exploitable
2. No duplicate unstable-helper pattern elsewhere for this helper
3. No new attack surface
4. No security controls weakened
5. Not auth-related

## Code Review
BUG_FIX root-cause review: APPROVED
- Root cause fixed (stable function identity)
- Verification via eslint (appropriate for hooks lint)
- No behavior change
- House style matched; no new helpers; clean diff

🛠️ IMPLEMENTATION DISCIPLINE — BUG_FIX
Reuse: searched formatConversations/otherUser — only Dashboard owns formatter
Reuse checks run: 1
  - formatConversations: reused existing local helper — wrapped in useCallback
House style: matched existing useCallback usage in file
Placement: N/A
IDs: n/a
Flow: n/a
Impact checked: refreshConversations + load useEffect + handleStartChat call sites
Stubs removed: none
Open decisions asked: none
Clean diff: yes — Dashboard.jsx + task record

## Verification
- Command: `npm run lint -- src/pages/dashboard/Dashboard.jsx`
- Exit code: 0
- ReadLints: no errors

## Final Status: DONE ✅
Duration: ~3 min
