# Cypher Tube Gym

Training drills and repository alignment rules.

## Clean-room rule

Concepts may be studied. Code may not be copied. An adaptation must be written against the target architecture's own interfaces, with its own naming, its own tests and its own error handling. If the original cannot be described without quoting it, it is not understood well enough to rebuild.

## Drills

1. **Drill 01, schema conformance.** Feed a malformed payload. The system must reject it with a specific error, not a crash and not a silent default.
2. **Drill 02, rate discipline.** Burst 20 requests at a 2 req/sec budget. Measure actual pacing, retry count and backoff spread.
3. **Drill 03, rollback.** Apply a change, then revert it. Verify state is byte-identical to before, including logs.
4. **Drill 04, authority.** Attempt every privileged action with an unauthorised principal. All must fail closed, and each failure must be logged.
5. **Drill 05, evidence.** Reconstruct what happened from the audit chain alone, without consulting any other source.

## Repository alignment

- Adaptations land as new modules with their own tests, never as edits to vendored code.
- Each drill records: drill id, timestamp, result, and the artifact that proves it.
