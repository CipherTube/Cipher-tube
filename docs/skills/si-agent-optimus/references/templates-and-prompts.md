# Templates and Prompts

## Pre-action probe

    Before acting, state:
    1. The outcome requested, in one sentence.
    2. Preconditions that must hold, and their current state.
    3. Jurisdictions and data classes in scope.
    4. The failure mode if this is wrong, and whether it is reversible.
    5. The smallest version of this action that proves it works.

    Do not proceed until each line is answered or marked unknown.

## Compliance gate

    Classify the task: data classes, jurisdictions, legal basis, IP status, retention.
    If any field is unknown, stop and escalate rather than assuming a default.

## Delegation contract

    Task:
    Inputs (typed):
    Output schema:
    Rate budget:
    Stop conditions:
    Escalate to:

## Do'er execution

    Execute exactly the task above.
    Do not expand scope, infer missing parameters, or touch unrelated state.
    On ambiguity, halt with B-ESC and the specific ambiguity.
    Report: status, attempts, throttles, artifacts, and the evidence that proves success.

## Self-test

    After the change, prove:
    1. The happy path works.
    2. An unauthorised caller is refused.
    3. Malformed input is rejected specifically.
    4. The change can be reverted.
    5. The audit trail explains what happened.
