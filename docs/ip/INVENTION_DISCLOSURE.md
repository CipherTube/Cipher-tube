# Invention Disclosure

Seven candidates. For each: what it does, the mechanism that is arguably novel, where the code is, and when it was first public.

Written in plain technical language for counsel, not as claims.

---

## 1. Session integrity gateway

**First public:** 20 November 2026 (`be5946b`), package `packages/gateway/`. Earlier gateway code 18 June 2026 (`55b4de9`), `src/gateway/`.

**What it does.** Holds a user session so that the session's contents cannot be read or altered by anything other than the owning user, and so that a crash cannot resurrect a session the owner killed.

**Mechanism.**

1. Session payloads are sealed with AES-256-GCM using a key derived per owner, with the owner id and session id bound in as additional authenticated data. A payload moved to a different session or owner fails to open rather than opening wrongly.
2. Every state change appends to a write-ahead log in which each entry carries the hash of the previous entry, so any edit, reorder or deletion breaks the chain and is detectable.
3. Recovery replays the log: a delete is honoured as a tombstone, an expired entry is not replayed, and a session whose remaining lifetime rounds below one second is refused rather than written with a zero expiry.
4. Authentication fails closed: a missing, empty, malformed or unknown token is rejected, comparison is constant-time, and a token of the wrong length is rejected rather than throwing.
5. Every read and write is authorised per record against the owning principal, so possession of a valid token does not grant access to another user's session.

**Why it may matter.** The combination of an owner-bound encryption envelope, a hash-chained log, and tombstone-aware recovery is what makes the "audit surface" in the December 2025 paper concrete.

---

## 2. Decision gating router

**First public:** 18 November 2026 (`31a758b`), `src/optimus/decisionRouter.ts`.

**What it does.** Sits between a planning agent and an executing worker, and decides whether a task may be dispatched at all.

**Mechanism.**

1. A model returns a route plus probabilities. A confidence floor of 0.72 is applied, and a high-impact threshold of 0.4.
2. Any abstention, any transport error, any malformed reply, and any confidence below the floor all resolve to a human escalation route. The system fails closed: the worker is never handed a task the model was unsure about.
3. The router is transport-agnostic, so the same policy applies whether the model is local or remote.

**Why it may matter.** The gate is a policy object rather than a prompt instruction, so the safety property holds regardless of what the model says.

---

## 3. Live decision transport with bounded failure

**First public:** 2 December 2026 (`2a3d2a2`), `src/optimus/decisionClient.ts`.

**Mechanism.**

1. Throughput ceiling of two requests per second enforced by minimum interval rather than a counter, so bursts cannot exceed it.
2. Jittered exponential backoff on 408, 425, 429, all 5xx and timeouts, with a capped attempt count.
3. Contract violations are classified non-retryable, so a malformed response fails fast instead of consuming the retry budget.
4. Credential redaction on every audit event, with a test asserting the key never appears.
5. Construction fails if no API key is present, rather than calling upstream anonymously.

---

## 4. Screenshot analysis with chain of custody

**First public:** 2 December 2026 (`2a3d2a2`), `src/optimus/screenshotAnalysis.ts`.

**Mechanism.**

1. Image type is read from magic bytes, never from a filename or content-type header, so a mislabelled file is rejected.
2. Caps of eight images and four megabytes each, enforced before encoding.
3. Duplicate frames collapsed by hash, so identical screenshots are not paid for twice.
4. A SHA-256 record per frame, so the audit trail can prove what the model was actually shown.
5. Observations are taken only from the model's reply. If it returns none, the list is empty rather than inferred.

---

## 5. Twisted Syrup half-time desk

**First public:** 16 November 2026 (`68bfa9b` and `0ab25ac`), repository `CipherTube/syrup-desk`.

**What it is.** A browser DAW built around a specific genre rather than a generic multitrack: slowed half-time hip-hop in the DJ Screw tradition.

**Mechanism.**

1. Tempo range locked to 60 to 68 BPM with a screw interval from -3 to -5 semitones, so the pitch and tempo relationship is the composition tool rather than an afterthought.
2. An 808 sub with a 96 ms glide, and a "cavern" wash, as first-class voices in the mixer rather than effects bolted on.
3. Twin turntables with independent spin, halt and platter speed, plus tape stop, stutter and scratch.
4. Six buses (drums, 808, melody, chop, wash, decks) plus master, each with level, pan, sub, mid and high bands, mute and solo.
5. Quantize from 1/2 to 1/64.
6. Audio start is gated on the audio context actually reaching the running state, with an explicit report when a device has no working output, rather than silent failure.

**Why it may matter.** The genre-specific parameter coupling, where tempo, screw interval and glide are fixed relationships, is a different design from a general-purpose DAW.

---

## 6. SI Agent Optimus governance framework

**First public:** documentation 1 December 2026 (`6c847c0`), `docs/skills/si-agent-optimus/`. Underlying code 18 November 2026 (`31a758b`).

**What it is.** A four-tier agent architecture with a mandatory gate before any action.

**Mechanism.**

1. Tiers: orchestrator, domain specialist, skill, executor. Only the executor acts, and it may not plan.
2. A pre-action gate that checks request integrity, tool availability, and rate budget before dispatch.
3. Auto-generated decision trees with fixed core nodes and conditional branches, including rollback and escalation routes.
4. A clean-room rule: adapting an external pattern requires an original implementation, never a copy.
5. Self-tests and telemetry verification before and after each change.

---

## 7. ICA cartographic intelligence module

**First public:** 1 December 2026 (`6c847c0`), documentation only.

**What it is.** A routing and teaching module for International Cartographic Association material.

**Mechanism.**

1. Submission routing by publication type to named editors.
2. Projection literacy teaching that pairs each projection with the distortion it introduces.
3. An active impersonation warning for outreach claiming to come from the ICA president, with a rule to block unverified senders.
4. Viewport and link integrity guards that quarantine unresolved UI tokens rather than inventing destinations.

**Status.** Documentation and specification only. No implementation code exists in any repository.

---

## Naming inconsistency, flagged for counsel

The work appears under four spellings: `Cipher-tube` (repository), `CipherTube` (organisation), `CypherTube` (documents and simulator titles), and `Cipher Tube` (the December 2025 paper). A trademark position needs one spelling chosen before filing.
