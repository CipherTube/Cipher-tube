# Layouts and Module Inventory

Text layouts, so they survive any editor and diff cleanly. Every path is real and present on `main` as of 2 December 2026.

## System layout

```
                        +---------------------------+
                        |  Orchestrator (Superagent) |
                        |  plans, gates, never acts  |
                        +-------------+-------------+
                                      |
                          pre-action + compliance gate
                                      |
              +-----------------------+-----------------------+
              |                       |                       |
      +-------v-------+       +-------v-------+       +-------v-------+
      | Decision      |       | Screenshot    |       | Skills and    |
      | Router        |       | Analyzer      |       | Gems          |
      | fail-closed   |       | chain of      |       | domain work   |
      | 0.72 floor    |       | custody       |       |               |
      +-------+-------+       +-------+-------+       +-------+-------+
              |                       |                       |
              +-----------+-----------+-----------+-----------+
                                      |
                            +---------v---------+
                            | Do'er (executor)  |
                            | <= 2 req/sec      |
                            | capped backoff    |
                            +---------+---------+
                                      |
                    +-----------------+-----------------+
                    |                                   |
          +---------v---------+               +---------v---------+
          | Session Gateway   |               | Audit chain       |
          | AES-256-GCM       |               | hash-linked WAL   |
          | owner-bound AAD   |               | tombstones        |
          +-------------------+               +-------------------+
```

## Session gateway layout

```
client -> authenticate (fail closed, constant time)
        -> authorise per record against owner
        -> session service
             |-- envelope: AES-256-GCM, AAD = ownerId || sessionId
             |-- store: TTL clamped, setEx
             |-- WAL: append {seq, prev_hash, hash}
             `-- audit sink: JSON lines
recovery: read WAL -> verify chain -> honour DELETE tombstones
        -> skip expired -> refuse sub-second remainder -> replay
```

## Module inventory

| Path | First commit | Date | What it is |
|---|---|---|---|
| `Cipher tube analogy` | `012dda3` | 2025-12-14 | Architecture paper, CC BY-SA 4.0 |
| `src/cta.ts` | `5b6a1ea` | 2026-04-12 | Core module, earliest code |
| `src/governance/` | `51561eb` | 2026-04-24 | Governance and policy |
| `src/engine/` | `fb0ef24` | 2026-05-26 | Runtime engine |
| `src/crypto/` | `55b4de9` | 2026-06-18 | Cryptographic primitives |
| `src/gateway/` | `55b4de9` | 2026-06-18 | First gateway code |
| `src/os/` | `fb0ef24` | 2026-05-26 | OS kernel and lifecycle |
| `src/optimus/` | `31a758b` | 2026-11-18 | Orchestrator, router, CiSI, client, analyzer |
| `docs/simulators/` | `31a758b` | 2026-11-18 | Session, stress and throughput simulators |
| `packages/gateway/` | `be5946b` | 2026-11-20 | Session service, WAL, auth, tests |
| `docs/skills/si-agent-optimus/` | `6c847c0` | 2026-12-01 | Governance manual and ICA module |
| `docs/ip/` | this commit | 2026-12-02 | This package |
| `syrup-desk` repository | `68bfa9b` | 2026-11-16 | Twisted Syrup desk, separate repo |

## Test and CI layout

```
packages/gateway/tests/         36 tests, session integrity
tests/optimus*.test.ts         114 tests, router, client, analyzer
jest.optimus.config.cjs         matches tests/optimus*.test.ts
.github/workflows/ci.yml        install, typecheck, python tests
```

CI previously cloned the default branch instead of the commit under review, so pull request checks validated `main` and not the change. Fixed 2 December 2026 in `ci.yml`. Seven other workflows still carry the same pattern and are not yet fixed.
