---
id: corrosion-rate-limits
title: Pipeline and vessel corrosion rate alarm thresholds
tags:
  - corrosion
  - inspection
  - thickness
  - remaining-life
  - pipeline
owner: MRPL Inspection Division
revision: "5"
updated: "2026-09-10"
status: active
---

# Corrosion Rate Alarm Thresholds

Corrosion rates are calculated from successive ultrasonic thickness measurements
at designated TMLs (Thickness Measurement Locations) per API 570 (piping) and
API 510 (pressure vessels). Both short-term and long-term rates must be reported.

## Calculation

```
Short-term rate (mm/year) = (previous_thickness - current_thickness) / interval_years
Long-term rate (mm/year) = (original_thickness - current_thickness) / service_years
Remaining life (years) = (current_thickness - t_min) / corrosion_rate
```

Use the **higher** of the two rates for remaining-life calculations.

## Alarm thresholds

| Remaining life | Severity | Action |
|----------------|----------|--------|
| > 5 years | Normal | Record, schedule next inspection per RBI plan |
| 3 – 5 years | Alert | Increase inspection frequency, notify reliability |
| 1 – 3 years | Action | Evaluate for repair, replacement, or re-rating |
| < 1 year | Critical | Immediate engineering assessment; consider shutdown |
| At or below t_min | Shutdown | Remove from service immediately |

## Confidentiality

All thickness data, corrosion maps, and remaining-life calculations are
classified as **MRPL Confidential**. External sharing requires written approval
from the VP Technical. This is one of the core reasons the AI workbench must
run on-premise: these calculations must never transit a public network.
