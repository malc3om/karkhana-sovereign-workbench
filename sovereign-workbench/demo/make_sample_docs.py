"""Generate synthetic demo corpora (the PS allows only public/synthetic data):
a pump-log spreadsheet, a findings CSV, and seed SOP text for the KB.

Usage: python demo/make_sample_docs.py
"""
import csv
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SEED = REPO / "demo" / "seed"
UPLOADS = REPO / "workspace" / "uploads"
for d in (SEED, UPLOADS):
    d.mkdir(parents=True, exist_ok=True)

# --- pump logs (upload as .xlsx later via openpyxl if available) ---
rows = [["date", "unit", "pump", "suction_kgcm2", "discharge_kgcm2", "vibration_mms", "temp_c"]]
for i in range(1, 31):
    rows.append([f"2026-08-{i:02d}", "CRUDE-II", "P-101A/B",
                 round(2.4 + 0.05 * (i % 5), 2), round(18.2 + 0.3 * (i % 7), 2),
                 round(2.1 + 0.4 * (i % 4), 2), round(61 + (i % 9), 1)])

csv_path = UPLOADS / "pump_logs.csv"
with open(csv_path, "w", newline="", encoding="utf-8") as f:
    csv.writer(f).writerows(rows)

try:
    from openpyxl import Workbook
    wb = Workbook(); ws = wb.active
    for r in rows:
        ws.append(r)
    ws["H1"] = "MAX_VIB"; ws["H2"] = "=MAX(F2:F31)"
    wb.save(UPLOADS / "pump_logs.xlsx")
    print(f"wrote {UPLOADS / 'pump_logs.xlsx'} (with live MAX formula)")
except ImportError:
    print("openpyxl absent - xlsx skipped, csv written")
print(f"wrote {csv_path}")

# --- seed SOP text for the KB ---
(SEED / "sop_pump_monitoring.txt").write_text("""
STANDARD OPERATING PROCEDURE - SOP/MECH/042 - Rev 3
Pump Health Monitoring, Crude Unit II

1. SCOPE: This SOP covers daily monitoring of centrifugal pumps in CRUDE-II,
including P-101A/B.

2. VIBRATION LIMITS: Alarm 4.5 mm/s, Trip 7.1 mm/s (ISO 10816 Zone C
boundary). Two consecutive daily readings above alarm require a work order
and vibration spectrum analysis within 48 hours.

3. DIFFERENTIAL PRESSURE: Expected differential for P-101A/B at normal
throughput is 15.8 to 16.5 kg/cm2. A drop of more than 8 percent from the
expected value indicates internal wear or fouling and shall be reported in
the daily log.

4. TEMPERATURE: Bearing temperature alarm is 75 C. Sustained operation above
70 C requires increased monitoring frequency to once per shift.

5. ESCALATION: Findings above alarm limits must be recorded in the
inspection report and an approval note shall be drafted for the Unit Head
recommending corrective action, referencing this SOP clause.

6. RECORDS: All monitoring records are retained for 5 years and remain
confidential to the refinery.
""", encoding="utf-8")

(SEED / "note_inspection_template.txt").write_text("""
PAST NOTE REFERENCE - approval note structure used by MRPL units:

Subject line: Approval for corrective maintenance of equipment <tag>.
Sections: 1. Background (unit, equipment, reference SOP/inspection report)
2. Findings (numbered, each traceable to a measurement or report page)
3. Recommendation (specific action, timeframe, estimated cost if known)
4. Action requested (approval authority, signature block)

Convention: notes cite evidence as [source, page]. Drafts prepared by the
AI workbench must be reviewed and signed by the responsible officer.
""", encoding="utf-8")

print(f"seeded {SEED} (SOP + note template)")
print("next: python kb/ingest.py demo/seed")
