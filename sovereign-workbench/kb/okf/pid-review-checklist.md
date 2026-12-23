---
id: pid-review-checklist
title: P&ID review checklist for process design verification
tags:
  - pid
  - review
  - piping
  - instrument
  - engineering
owner: MRPL Engineering Design
revision: "3"
updated: "2026-09-15"
status: active
---

# P&ID Review Checklist

A Piping and Instrumentation Diagram (P&ID) review ensures that the diagram
accurately represents the process design and is constructible. This checklist
must be applied at each review stage: FEED, detailed engineering, and as-built.

## Mandatory checks

1. **Equipment tags** match the PFD (Process Flow Diagram) and equipment list.
2. **Line numbers** follow the plant naming convention: `{diameter}-{service}-{sequence}-{insulation code}`.
3. **Instrument loops** have corresponding entries in the instrument index.
4. **Control valves** show fail-safe position (FC, FO, FL).
5. **PSVs** show set pressure and discharge routing.
6. **Utility connections** are explicitly shown (steam, nitrogen, instrument air).

## Finding categories

| Category | Meaning | Action |
|----------|---------|--------|
| A | Discrepancy affecting safety or operability | Hold drawing, immediate DCN |
| B | Discrepancy affecting constructibility | DCN before issue for construction |
| C | Minor editorial or annotation inconsistency | Correct in next revision |

## Rule: no unsigned P&ID goes to construction

A P&ID that has not been signed by the Process Engineer, Instrument Engineer,
and Piping Engineer is not issued for construction. This is a hard gate, not a
recommendation.
