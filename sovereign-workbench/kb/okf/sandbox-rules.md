---
id: sandbox-rules
title: Rules for code the agent generates and executes
tags:
  - sandbox
  - code
  - security
  - network
owner: MRPL IT Security
revision: "3"
updated: "2026-09-15"
status: active
---

# Sandbox rules for generated code

## Containment

- Generated code runs with the container network set to `none`. A run that
  needs the network is a run that should not happen.
- Code and its tests are confined to `outputs/`. A path that resolves outside
  the workspace is refused before the process starts, not after.
- Memory, CPU and process limits are always set. An unbounded process is a
  denial-of-service against the workstation, whether or not it was intended.

## Verification

- Code that changes state must ship a `test_*.py` beside it, and the tests must
  pass before the loop is allowed to return a final answer.
- One repair iteration is expected behaviour, not a failure. The audit trail
  records the failed run and the repair.
- A passing test run is evidence about the test, not about the code. A run with
  no assertions is reported as `unverified`, never as `pass`.

## Refusals

- No outbound network calls, in any form, including a library that phones home
  on import.
- No reading of credentials, tokens, or `~/.ssh`. The policy layer refuses these
  paths; the sandbox does not rely on the model's judgement to avoid them.
- No writes outside `outputs/` and no deletion of an existing file. Repair means
  writing a new revision, not removing evidence of the old one.
