---
id: vibration-thresholds
title: Vibration severity thresholds for rotating equipment
tags:
  - vibration
  - reliability
  - threshold
  - measurement
owner: MRPL Reliability Engineering
revision: "7"
updated: "2026-09-11"
status: active
---

# Vibration severity thresholds

ISO 10816-3 style bands, expressed for this plant. The value column is the
**measured** amplitude in mm/s RMS at the machine bearing. Compare the measured
value to the band; do not compare to a nominal design value.

| Band | mm/s RMS at bearing | Severity | Action |
|---|---|---|---|
| A | 0.0 – 2.3 | normal | record only |
| B | 2.3 – 4.5 | minor | trend at next outage |
| C | 4.5 – 7.1 | major | plan corrective work within 30 days |
| D | above 7.1 | critical | hold equipment, notify reliability lead same shift |

## Rules that override the table

- A single reading never raises a recommendation above band B. Bands C and D
  require either three consecutive readings in the band, or one reading plus a
  corroborating finding such as a loose foundation bolt or visible coupling
  wear in the same scan.
- If the unit of the reading cannot be read from the instrument face, the
  reading is `ILLEGIBLE` and no band is assigned.
- Trend direction beats absolute value when a previous reading exists in the
  knowledge base. A rising A-band reading trending to B is a trend finding, not
  a normal reading.

## Why the corroboration rule exists

Absolute thresholds produce false alarms on soft-mounted machines, and a
reliability engineer who is sent to a healthy machine stops trusting the
system. The corroboration requirement trades a little sensitivity for
credibility, which is the correct trade for a plant.
