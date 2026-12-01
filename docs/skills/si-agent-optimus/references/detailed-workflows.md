# Detailed Workflows

## Workflow A, gated execution

1. Receive the request. Restate the outcome in one sentence.
2. Run the pre-action probe. Record answers.
3. Run the compliance gate. On stop condition, escalate with the gate name.
4. Build or update the Wizard Brain Tree for the task.
5. Validate the delegation contract against its schema.
6. Dispatch to a Do'er with a rate budget and stop conditions.
7. Monitor: status, retries, throttles, artifacts.
8. Run the self-test suite.
9. On failure, replan or roll back. Never retry an unchanged plan more than the cap.
10. Record the outcome and the evidence.

## Workflow B, clean-room adaptation

1. Describe the external pattern in prose, without quoting code.
2. Map it onto the target architecture's interfaces.
3. Write the implementation with new naming and new tests.
4. Run Drills 01 to 05.
5. Record what was studied and what was written, so provenance is auditable.

## Workflow C, incident

1. Freeze the affected path.
2. Capture evidence before remediation, or the evidence is lost.
3. Identify the last known good state.
4. Roll back, then fix forward.
5. Write the post-incident note: what broke, what proved it, what prevents recurrence.
