# Disclosure Timeline

Every date below is taken from git history in `CipherTube/Cipher-tube` or `CipherTube/syrup-desk`. Commit hashes are short but resolvable.

## 2025

**14 December 2025, 05:56 UTC, `d6c05a9`, "Initial commit"**
Repository created public. Contents: `README.md`, two lines of text ("Cipher-tube / Criptic advanced platform. Exsta sec"). No technical content.

**14 December 2025, 06:05 UTC, `012dda3`, "Add Cipher Tube analogy and technical overview"**
Adds `Cipher tube analogy`, 478 lines. This is the first substantive public disclosure. It contains:

1. The "cipher tube" framing: an outer audit surface called the "what happened" layer, 12 detached hash-lock tubes, and 13 internal cryptographic layers.
2. A mapping of those layers to real primitives: AES-GCM, X25519, Ed25519/ECDSA, HKDF derivation, per-user salts, forward-secrecy derivation.
3. A stated design goal: compartmentalization so one compromised tube does not expose the others, with hash commitments proving cross-tube correctness without exposing keys.
4. A zero-knowledge audit layer described as confirming integrity and sequence without decrypting payloads.
5. A copyright notice, "Copyright (c) 2025 Jesse Mckane Gonzales", and a CC BY-SA 4.0 license declaration.
6. Conversational artifacts from the AI session that produced it, including a line asking whether to append a license.

**31 December 2025**
Repository still holds only two files. No code has been published.

## 2026

**12 April 2026, `5b6a1ea`, `src/cta.ts`**
First source code in the repository. Earliest code disclosure.

**26 May 2026, `fb0ef24`, `src/engine/`**
Engine and runtime modules.

**18 June 2026, `55b4de9`, `src/crypto/` and `src/gateway/`**
Cryptographic primitives and the first gateway code.

**24 April 2026, `51561eb`, `src/governance/`**
Governance modules, the earliest of the substantial subsystem directories.

**16 November 2026, `68bfa9b`, repository `CipherTube/syrup-desk`**
Separate public repository for the Twisted Syrup desk. Initial commit, then `0ab25ac` "Twisted Syrup desk" the same day.

**18 November 2026, `31a758b`, `src/optimus/` and `docs/simulators/`**
Optimus orchestrator, decision router, CiSI browser engine, and the simulator documents.

**20 November 2026, `be5946b`, `packages/gateway/`**
Session service with hash-chained write-ahead log, envelope encryption and fail-closed auth.

**1 December 2026, `6c847c0`, `docs/skills/si-agent-optimus/`**
SI Agent Optimus governance manual and ICA cartographic module, as documentation.

**2 December 2026, `2a3d2a2`, `src/optimus/decisionClient.ts` and `screenshotAnalysis.ts`**
Live decision transport with rate ceiling, backoff and redaction; screenshot validation and audit path.

## Reading the timeline

1. The earliest public disclosure is text, not code: an architecture paper published 14 December 2025.
2. The earliest *code* disclosure is 12 April 2026, roughly eight months ago.
3. Every commit to a public repository is itself a publication. There is no unpublished version of this work.
4. The one-year US clock therefore has two candidate anchors, 14 December 2025 for the paper's subject matter and 12 April 2026 for the code, and which applies depends on whether the paper is enabling for each claim. That is a question for counsel.
