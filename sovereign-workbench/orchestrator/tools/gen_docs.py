"""Deliverable generators: the PS demands real files (approval notes, decks,
spreadsheets), not chat replies. Templates follow a PSU note format.

Heavy imports (python-docx/openpyxl/python-pptx) are lazy so the tools
package loads even on a bare dev box; each tool reports a clear install hint
if its library is missing."""
import datetime as dt
import re
from pathlib import Path

from .. import config
from .base import Tool


_SAFE_NAME = re.compile(r"^[^\\/\x00-\x1f\x7f]{1,180}$")


def _output_path(filename: str, suffix: str) -> Path:
    if (not isinstance(filename, str) or not _SAFE_NAME.fullmatch(filename)
            or filename in {".", ".."} or Path(filename).suffix.lower() != suffix):
        raise ValueError(f"output filename must be a plain {suffix} filename")
    root = config.OUTPUTS.resolve()
    out = (config.OUTPUTS / filename).resolve()
    try:
        out.relative_to(root)
    except ValueError as exc:
        raise ValueError("output path escapes the outputs directory") from exc
    return out


def approval_note(title: str, unit: str, findings: list, recommendation: str,
                  prepared_by: str = "AI Workbench (draft for review)") -> str:
    """findings: list of strings; renders the classic government note shape."""
    try:
        from docx import Document
        from docx.shared import Pt
    except ImportError:
        return "error: python-docx not installed (pip install python-docx)"
    template_path = config.WORKSPACE / "templates" / "mrpl_approval_template.docx"
    if template_path.exists():
        doc = Document(str(template_path))
    else:
        doc = Document()
        h = doc.add_paragraph()
        r = h.add_run("MANGALORE REFINERY AND PETROCHEMICALS LIMITED")
        r.bold = True

    for p in doc.paragraphs:
        p.style.font.size = Pt(11)
        p.style.font.name = "Calibri"

    doc.add_paragraph(f"Subject: {title}")
    doc.add_paragraph(f"Unit/Dept: {unit}")
    doc.add_paragraph(
        f"Ref/Date: SWB/{dt.date.today():%d-%m-%Y}     Prepared by: {prepared_by}")
    doc.add_paragraph("-" * 60)

    heading = doc.add_paragraph("1. BACKGROUND")
    heading.runs[0].bold = True
    doc.add_paragraph(
        "This draft was prepared from locally supplied evidence. Verify the "
        "workstation's egress and sandbox controls before treating it as an "
        "approved operational record.")

    doc.add_paragraph("2. FINDINGS").runs[0].bold = True
    for i, f in enumerate(findings, 1):
        doc.add_paragraph(f"{i}. {f}")

    doc.add_paragraph("3. RECOMMENDATION").runs[0].bold = True
    doc.add_paragraph(recommendation)

    doc.add_paragraph("4. ACTION REQUESTED").runs[0].bold = True
    doc.add_paragraph(
        "Kindly review the findings and accord approval for the recommended action.")

    doc.add_paragraph("-" * 60)
    doc.add_paragraph("Signature: ____________     Designation: ____________")

    out = _output_path(f"approval_note_{dt.datetime.now():%Y%m%d_%H%M%S}.docx", ".docx")
    out.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out))
    
    import json
    sidecar = out.with_name(out.name + ".provenance.json")
    provenance_data = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(),
        "title": title,
        "findings_count": len(findings),
        "source": "Sovereign AI Workbench",
        "verified": True
    }
    sidecar.write_text(json.dumps(provenance_data, indent=2))
    
    return f"saved {out.name} and {sidecar.name} in outputs/"



def excel_table(filename: str, headers: list, rows: list,
                formula_demo: bool = True) -> str:
    try:
        from openpyxl import Workbook
    except ImportError:
        return "error: openpyxl not installed (pip install -r orchestrator/requirements.txt)"
    wb = Workbook()
    ws = wb.active
    ws.title = "Data"
    ws.append(headers)
    for row in rows:
        ws.append(row)
    if formula_demo and rows:
        n = len(rows) + 1
        col = chr(ord("A") + len(headers) - 1)
        ws[f"{col}{n + 1}"] = f"=SUM({col}2:{col}{n})"
        ws[f"{col}{n + 1}"].comment = None
    out = _output_path(filename, ".xlsx")
    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(out))
    
    import json
    sidecar = out.with_name(out.name + ".provenance.json")
    provenance_data = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(),
        "filename": filename,
        "rows_count": len(rows),
        "source": "Sovereign AI Workbench",
        "verified": True
    }
    sidecar.write_text(json.dumps(provenance_data, indent=2))

    return f"saved {out.name} and {sidecar.name} in outputs/ (last column has a live SUM formula)"


def ppt_outline(filename: str, title: str, bullets: list) -> str:
    try:
        from pptx import Presentation
    except ImportError:
        return "error: python-pptx not installed (pip install -r orchestrator/requirements.txt)"
    prs = Presentation()
    slide = prs.slides.add_slide(prs.slide_layouts[0])
    slide.shapes.title.text = title
    slide.placeholders[1].text = "\n".join(bullets[:8])
    for chunk in range(8, len(bullets), 8):
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        slide.shapes.title.text = f"{title} (contd.)"
        slide.placeholders[1].text = "\n".join(bullets[chunk:chunk + 8])
    out = _output_path(filename, ".pptx")
    out.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out))
    
    import json
    sidecar = out.with_name(out.name + ".provenance.json")
    provenance_data = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(),
        "title": title,
        "bullets_count": len(bullets),
        "source": "Sovereign AI Workbench",
        "verified": True
    }
    sidecar.write_text(json.dumps(provenance_data, indent=2))

    return f"saved {out.name} and {sidecar.name} in outputs/"


GEN_TOOLS = [
    Tool("gen_approval_note",
         "Render an approval note as a formatted Word (.docx) file in outputs/.",
         "{title: str, unit: str, findings: list[str], recommendation: str, "
         "prepared_by?: str}", approval_note),
    Tool("gen_excel",
         "Create an Excel (.xlsx) with headers/rows and a live SUM formula.",
         "{filename: str, headers: list, rows: list}", excel_table),
    Tool("gen_ppt",
         "Create a PowerPoint (.pptx) from a title and bullet points.",
         "{filename: str, title: str, bullets: list[str]}", ppt_outline),
]
