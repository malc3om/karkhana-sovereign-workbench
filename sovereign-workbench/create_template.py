from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

doc = Document()

# Add a header with MRPL branding
header = doc.sections[0].header
hp = header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = hp.add_run("MANGALORE REFINERY AND PETROCHEMICALS LIMITED\n(A subsidiary of ONGC)")
run.bold = True
run.font.name = "Arial"
run.font.size = Pt(14)

# Set base styles
for p in doc.paragraphs:
    p.style.font.size = Pt(11)
    p.style.font.name = "Calibri"

doc.save("workspace/templates/mrpl_approval_template.docx")
print("Template created successfully.")
