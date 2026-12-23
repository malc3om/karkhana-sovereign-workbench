---
id: approval-note
title: Equipment approval note structure and sign-off rule
tags:
  - approval
  - deliverable
  - quality
  - signoff
owner: MRPL Quality Assurance
revision: "4"
updated: "2026-09-18"
status: active
supersedes: approval-note-v3
see_also:
  - evidence-citation
---

# Equipment approval note

An approval note is a signable deliverable, not a chat reply. It is generated
into `outputs/approval_note_<timestamp>.docx` and must open in Word with the
MRPL header block intact.

## Required sections

1. **Equipment identification** — tag, description, location, and the scan or
   document the identification was read from.
2. **Findings** — one numbered row per finding, each with severity as written in
   the source. Never upgrade or downgrade a severity the source did not state.
3. **Recommendation** — exactly one of: `approve`, `approve with conditions`,
   `hold for inspection`, `reject`.
4. **Conditions and owners** — for anything other than `approve`, a named owner
   and a date. A condition without an owner is not a condition.
5. **Provenance** — the source list, the page or line locator for each claim,
   the model id, the role bundle id and version, and the run id.

## Sign-off rule

A note may state a recommendation but may never record a human sign-off. The
signature block is rendered empty. Approval is an act of a person, and the
system's authority ends at the recommendation.

## Refusal rule

If a finding is unreadable in the source, write `ILLEGIBLE` in the row and
leave the value column empty. A guessed measurement in an approval note is a
worse defect than a missing one, because the note is meant to be relied upon.
