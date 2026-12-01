# Auto-Gen Wizard Brain Tree

Structured decision trees built before dispatching complex work.

## Core Nodes

1. **Intent.** What outcome is actually being asked for.
2. **Probe and compliance gate.** Preconditions, jurisdictions, classification.
3. **Synthesis.** The plan, with the tool or skill chosen for each step.
4. **Execution.** Bounded dispatch to a Do'er.
5. **Verification and self-test.** Proof the outcome happened.

## Branches

- **Happy path.** All preconditions met, single execution, verification passes.
- **Regional variant.** Jurisdiction changes the allowed route or the retention rule.
- **Fallback.** Primary tool unavailable; the tree names the substitute before dispatch, not after failure.
- **Rollback.** Verification fails; revert to the last known good state.
- **Escalation.** Ambiguity, policy conflict or exhausted retries route up, with the reason attached.

## Pruning

Remove any branch that cannot be reached by a stated condition. A tree with unreachable branches hides which decisions are real.
