---
id: evidence-citation
title: How to cite evidence in a deliverable
tags:
  - citation
  - grounding
  - evidence
  - deliverable
owner: MRPL Knowledge Steward
revision: "5"
updated: "2026-09-20"
status: active
---

# How to cite evidence

## Two citation forms, both verifiable

| Evidence type | Form | Example |
|---|---|---|
| Raw approved document | `[source, page]` | `[SOP/MECH/042, p14]` |
| Curated OKF concept | `[source, Lstart-Lend]` | `[okf/vibration-thresholds.md, L18-L24]` |

The line span of a curated concept is exact and re-checkable by opening the
file. A page number is only ever used for a real page of a real document.

## Rules

- Every factual claim in a deliverable carries a locator. A claim with no
  locator is an opinion and must be labelled as one.
- Never widen a locator. If the value is in the left column of a table on page
  14, cite page 14 — not the whole document, not a neighbouring page.
- Never invent a locator to make an answer look grounded. A refused answer with
  an honest reason is a better outcome than a confident answer with a fabricated
  citation, and the grounding gate is configured to prefer the refusal.
- When two sources disagree, cite both and say which one governs, with its
  revision. A curated concept with a newer `updated` date outranks raw evidence
  for a rule question; raw evidence outranks a curated concept for a
  what-actually-happened question.

## Traceability chain

A deliverable is traceable when a reviewer can walk: claim → locator → source
file → revision → run id → model id → role bundle version. Every link in that
chain is written to the audit log, and the log is hash-chained, so a missing
link is detectable rather than merely unlikely.
