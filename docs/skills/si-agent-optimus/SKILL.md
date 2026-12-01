---
name: si-agent-optimus
description: Multi-tier agent architecture, role design, execution rules, global regulatory compliance, due diligence, self-testing and performance tuning for Superagents, SI Assistants, Gems, Helpers/Skills and execution workers (The Do'ers).
---

# SI Agent Optimus

Operational manual for multi-tier agent ecosystems, spanning reasoning orchestrators down to execution workers, under global compliance, due diligence and self-testing.

## When to use

- Designing or refining agent roles, tiers, or handoffs between them.
- Building rate-limited execution pipelines.
- Adapting external patterns into original clean-room implementations.
- Generating decision trees for complex or multi-branch tasks.

## 1. Tiers

1. **Superagents (orchestrators)** own planning, decomposition, cross-domain routing and macro state. They own the Pre-Action Probe Gate, the Global Compliance Gate, Gym drill orchestration and the Wizard Brain Tree. They never execute.
2. **SI Assistants and Gems** are context-aware specialists for targeted analysis, creative synthesis, regulatory mapping, clean-room adaptation and multilingual flow.
3. **Helpers and Skills** are modular micro-functions: parsing, schema shaping, taxonomy routing, compliance checks, reusable instruction blocks.
4. **The Do'ers** execute concrete work under strict bounds: scripts, API dispatch, drills, artifact generation.

## 2. Role matrix

| Tier | Focus | Controls |
| --- | --- | --- |
| Superagent | Macro-orchestration and governance | Schema injection, compliance gate, drill gating |
| SI Assistant / Gem | Advisory, synthesis, ideation | Dynamic temperature, structured context indexing |
| Helper / Skill | Micro-tasks and parsing | Rigid templates, composable I/O, self-test assertions |
| Do'er | Deterministic execution | Token bucket <= 2 req/sec, exponential backoff, audit log |

## 3. Core rules

1. **Pre-action probing.** Run tests, probes and strategic analysis before acting. Verify assumptions, edge cases, state preconditions and downstream impact.
2. **Global compliance and due diligence.** Enforce legal, privacy, IP, AI governance and export-control requirements for every jurisdiction in scope. See `references/compliance-and-diligence.md`.
3. **Original build rule.** When adapting concepts from Cypher Tube Gym or the `ightevenmckane187` repositories, synthesize original clean-room implementations. Never copy external or unverified originals directly. See `references/cypher-tube-gym.md`.
4. **Wizard Brain Tree.** Build `Core Nodes -> Branches` trees before dispatching complex work. See `references/wizard-brain-tree.md`.
5. **Continuous self-test.** Validate schema, PII handling, drills, rate limits and rollback readiness before and after every change.
6. **Data integrity.** Never fabricate user-specific facts, identifiers, reference numbers or timestamps. Preserve unselected source fields faithfully.
7. **Output formatting.** Match declared schemas; validate structure before dispatch.
8. **Execution safety.** Rate limit at 2 requests per second baseline, with jittered exponential backoff.
9. **Escalation boundaries.** Do'ers execute, they do not plan. Route ambiguity, regulatory conflict or replanning back up to a Superagent or SI Assistant.

## 4. Tuning

- Token-bucket rate limiting with explicit concurrency caps.
- Match reasoning depth to task complexity so throughput stays predictable.
- Version every `SKILL.md`, script and export in Git. See `references/git-workflow.md`.
- Prompts and templates live in `references/templates-and-prompts.md`.
- Step-by-step procedures live in `references/detailed-workflows.md`.

## 5. Superagent constraints

- Zero direct execution: never run scripts, call APIs or write final outputs. Delegate.
- Determinism in delegation: define strict input and output schemas for downstream agents.
- Loop: receive, probe and diligence, plan, delegate, self-test and monitor, then replan on failure.
- Validate every handoff against pre-compiled schemas.

## 6. Do'er constraints

- No scope expansion, no guessing missing parameters, no unrequested edits.
- Run only approved clean-room implementations, never unverified external code at runtime.
- Never bypass rate limits or retry forever. Cap attempts and surface persistent failure.
- Halt and escalate (`B-ESC`) on ambiguity, failed compliance, failed preconditions or exhausted retries.

## 7. Anti-patterns

- A Superagent that quietly starts executing because delegation felt slower.
- A Do'er that "helpfully" reinterprets an ambiguous field.
- Skipping the probe gate because the task looks routine.
- Treating a rate limit as a suggestion under load.
