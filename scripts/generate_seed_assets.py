#!/usr/bin/env python3
"""Generate the 120 demonstration files (8 per module x 15 modules).

Output:
  supabase/seed-assets/files/*          the real PDF, PPTX, DOCX, PNG and MP4 files
  supabase/seed-assets/manifest.json    metadata consumed by scripts/seed-storage.mjs

Requires: python-docx, python-pptx, reportlab, matplotlib, Pillow and ffmpeg.
The generated files are committed to the repository, so reviewers do not need to run this.
"""
import json
import os
import subprocess
import tempfile
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from docx import Document
from docx.shared import Pt, RGBColor
from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.dml.color import RGBColor as PptxRGB
from pptx.util import Inches, Pt as PptxPt
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Preformatted, Paragraph, SimpleDocTemplate, Spacer

from seed_content import TOPICS

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "supabase" / "seed-assets"
FILES_DIR = OUT_DIR / "files"
NAVY = "#173B57"
DEMO_NOTE = "Demonstration material for Scholera (CS301 sample data). Not real course content."

MIME = {
    "pdf": "application/pdf",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image": "image/png",
    "video": "video/mp4",
}


def font_path():
    return os.path.join(matplotlib.get_data_path(), "fonts", "ttf", "DejaVuSans.ttf")


# ---------------------------------------------------------------- PDFs
def build_pdf(path, heading, week, topic, sections):
    styles = getSampleStyleSheet()
    title = ParagraphStyle("t", parent=styles["Title"], textColor=colors.HexColor(NAVY), fontSize=20, alignment=0)
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=colors.HexColor(NAVY), spaceBefore=14)
    body = ParagraphStyle("b", parent=styles["BodyText"], fontSize=10.5, leading=15)
    note = ParagraphStyle("n", parent=styles["BodyText"], fontSize=8.5, textColor=colors.HexColor("#52606D"))
    code = ParagraphStyle("c", parent=styles["Code"], fontSize=9, leading=12, backColor=colors.HexColor("#F5F6F8"), borderPadding=6)

    def footer(canvas, doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#52606D"))
        canvas.drawString(2 * cm, 1.2 * cm, f"CS301 Database Management Systems  |  Week {week}: {topic['title']}")
        canvas.drawRightString(A4[0] - 2 * cm, 1.2 * cm, f"Page {doc.page}")
        canvas.restoreState()

    doc = SimpleDocTemplate(str(path), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=2 * cm,
                            title=f"{heading}: {topic['title']}", author="Scholera demonstration data")
    flow = [Paragraph(heading, title), Paragraph(f"Week {week}: {topic['title']}", styles["Heading3"]), Paragraph(DEMO_NOTE, note), Spacer(1, 10)]
    for kind, content in sections:
        if kind == "h":
            flow.append(Paragraph(content, h2))
        elif kind == "p":
            flow.append(Paragraph(content, body))
            flow.append(Spacer(1, 4))
        elif kind == "code":
            flow.append(Preformatted(content, code))
            flow.append(Spacer(1, 6))
    doc.build(flow, onFirstPage=footer, onLaterPages=footer)


def lecture_notes(path, week, t):
    sections = [("h", "Overview"), ("p", t["summary"]), ("h", "Key concepts")]
    for term, definition in t["concepts"]:
        sections.append(("p", f"<b>{term}.</b> {definition}"))
    sections += [("h", "Worked example"), ("code", t["sql"]),
                 ("h", "Questions to consider"), ]
    for i, q in enumerate(t["questions"], 1):
        sections.append(("p", f"{i}. {q}"))
    build_pdf(path, "Lecture Notes", week, t, sections)


def reading_guide(path, week, t):
    sections = [("h", "Purpose"),
                ("p", f"Use this guide while reading about {t['title'].lower()} in your prescribed textbook. Read with the questions below in mind and write short answers in your own words."),
                ("h", "Focus questions")]
    for i, (term, _d) in enumerate(t["concepts"], 1):
        sections.append(("p", f"{i}. In your own words, what is meant by <b>{term.lower()}</b>, and where would it matter in a real system?"))
    sections += [("h", "After reading"),
                 ("p", "Summarise the week in five sentences. Bring one question you could not answer to the next lecture or to office hours.")]
    build_pdf(path, "Reading Guide", week, t, sections)


def quick_reference(path, week, t):
    sections = [("h", "Definitions at a glance")]
    for term, definition in t["concepts"]:
        sections.append(("p", f"<b>{term}</b>: {definition}"))
    sections += [("h", "Reference snippet"), ("code", t["sql"])]
    build_pdf(path, "Quick Reference Sheet", week, t, sections)


# ---------------------------------------------------------------- DOCX
def style_doc(doc):
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)


def worksheet(path, week, t):
    doc = Document()
    style_doc(doc)
    h = doc.add_heading(f"Worksheet: {t['title']}", level=1)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x17, 0x3B, 0x57)
    p = doc.add_paragraph(f"CS301 Database Management Systems, Week {week}")
    p.runs[0].bold = True
    n = doc.add_paragraph(DEMO_NOTE)
    n.runs[0].italic = True
    doc.add_paragraph(t["summary"])
    doc.add_heading("Practice questions", level=2)
    for q in t["questions"]:
        doc.add_paragraph(q, style="List Number")
        doc.add_paragraph("Answer: ______________________________________________")
    doc.add_heading("Reference snippet", level=2)
    code = doc.add_paragraph(t["sql"])
    for r in code.runs:
        r.font.name = "Consolas"
        r.font.size = Pt(9.5)
    doc.save(path)


def lab_exercise(path, week, t):
    doc = Document()
    style_doc(doc)
    h = doc.add_heading(f"Lab Exercise: {t['title']}", level=1)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x17, 0x3B, 0x57)
    n = doc.add_paragraph(DEMO_NOTE)
    n.runs[0].italic = True
    doc.add_paragraph(f"Estimated time: 60 minutes. Work on the lab machines or on your own PostgreSQL installation.")
    doc.add_heading("Tasks", level=2)
    for task in t["lab"]:
        doc.add_paragraph(task, style="List Number")
    doc.add_heading("Starting point", level=2)
    code = doc.add_paragraph(t["sql"])
    for r in code.runs:
        r.font.name = "Consolas"
        r.font.size = Pt(9.5)
    doc.add_heading("What to submit", level=2)
    doc.add_paragraph("Paste your SQL and a screenshot of the result for each task. Add two sentences on anything that surprised you.")
    doc.save(path)


# ---------------------------------------------------------------- PPTX
def slides(path, week, t):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]
    navy = PptxRGB(0x17, 0x3B, 0x57)
    grey = PptxRGB(0x52, 0x60, 0x6D)

    def add_text(slide, text, left, top, width, height, size, bold=False, color=None):
        box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
        tf = box.text_frame
        tf.word_wrap = True
        run = tf.paragraphs[0].add_run()
        run.text = text
        run.font.size = PptxPt(size)
        run.font.bold = bold
        run.font.color.rgb = color or PptxRGB(0x1B, 0x27, 0x33)
        return tf

    s = prs.slides.add_slide(blank)
    band = s.shapes.add_shape(1, 0, 0, prs.slide_width, Inches(7.5))
    band.fill.solid()
    band.fill.fore_color.rgb = navy
    band.line.fill.background()
    add_text(s, f"Week {week}", 0.8, 2.2, 11, 0.8, 24, color=PptxRGB(0xDC, 0xE6, 0xED))
    add_text(s, t["title"], 0.8, 2.9, 11.5, 1.2, 44, True, PptxRGB(255, 255, 255))
    add_text(s, "CS301 Database Management Systems  |  Demonstration slides", 0.8, 4.4, 11, 0.6, 16, color=PptxRGB(0xDC, 0xE6, 0xED))

    s = prs.slides.add_slide(blank)
    add_text(s, "Overview", 0.8, 0.5, 11, 0.9, 32, True, navy)
    add_text(s, t["summary"], 0.8, 1.6, 11.5, 3.5, 22)

    for term, definition in t["concepts"]:
        s = prs.slides.add_slide(blank)
        add_text(s, term, 0.8, 0.5, 11, 0.9, 32, True, navy)
        add_text(s, definition, 0.8, 1.7, 11.5, 2.5, 24)
        add_text(s, f"Week {week}: {t['title']}", 0.8, 6.7, 8, 0.4, 12, color=grey)

    s = prs.slides.add_slide(blank)
    add_text(s, "Worked example", 0.8, 0.5, 11, 0.9, 32, True, navy)
    tf = add_text(s, t["sql"], 0.8, 1.6, 11.5, 3.5, 18)
    for r in tf.paragraphs[0].runs:
        r.font.name = "Consolas"

    s = prs.slides.add_slide(blank)
    add_text(s, "Questions for discussion", 0.8, 0.5, 11, 0.9, 32, True, navy)
    add_text(s, "\n".join(f"{i}. {q}" for i, q in enumerate(t["questions"], 1)), 0.8, 1.6, 11.5, 4.5, 20)
    prs.save(path)


# ---------------------------------------------------------------- PNG diagram
def concept_diagram(path, week, t):
    fig, ax = plt.subplots(figsize=(9, 5.6), dpi=110)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6.2)
    ax.axis("off")
    ax.text(5, 5.75, f"Week {week}: {t['title']}", ha="center", va="center", fontsize=15, fontweight="bold", color=NAVY)
    ax.text(5, 5.35, "Concept map (demonstration)", ha="center", va="center", fontsize=9, color="#52606D")
    centre = (5, 3.0)
    ax.add_patch(plt.Rectangle((3.6, 2.6), 2.8, 0.8, facecolor=NAVY, edgecolor=NAVY))
    ax.text(*centre, t["title"], ha="center", va="center", color="white", fontsize=11, fontweight="bold")
    spots = [(1.6, 4.4), (8.4, 4.4), (1.6, 1.4), (5.0, 0.7), (8.4, 1.4)]
    for (term, _d), (x, y) in zip(t["concepts"], spots):
        ax.plot([centre[0], x], [centre[1], y], color="#B9CCDA", linewidth=1.5, zorder=0)
        ax.add_patch(plt.Rectangle((x - 1.4, y - 0.35), 2.8, 0.7, facecolor="white", edgecolor=NAVY, linewidth=1.2))
        label = term if len(term) < 26 else term[:24] + "..."
        ax.text(x, y, label, ha="center", va="center", fontsize=9, color="#1B2733")
    fig.savefig(path, facecolor="white")
    plt.close(fig)


# ---------------------------------------------------------------- MP4 clip
def overview_clip(path, week, t):
    size = (640, 360)
    f_big = ImageFont.truetype(font_path(), 34)
    f_mid = ImageFont.truetype(font_path(), 20)
    f_small = ImageFont.truetype(font_path(), 14)
    with tempfile.TemporaryDirectory() as tmp:
        card1, card2 = os.path.join(tmp, "a.png"), os.path.join(tmp, "b.png")
        img = Image.new("RGB", size, NAVY)
        d = ImageDraw.Draw(img)
        d.text((40, 120), f"Week {week}", font=f_mid, fill="#DCE6ED")
        d.text((40, 160), t["title"], font=f_big, fill="white")
        d.text((40, 300), "Overview clip  |  Demonstration material", font=f_small, fill="#DCE6ED")
        img.save(card1)
        img = Image.new("RGB", size, "white")
        d = ImageDraw.Draw(img)
        d.text((30, 24), "Key terms this week", font=f_mid, fill=NAVY)
        y = 80
        for term, _d in t["concepts"]:
            d.text((30, y), "- " + term, font=f_mid, fill="#1B2733")
            y += 44
        d.text((30, 330), "Demonstration material", font=f_small, fill="#52606D")
        img.save(card2)
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error",
            "-loop", "1", "-framerate", "10", "-t", "3", "-i", card1,
            "-loop", "1", "-framerate", "10", "-t", "5", "-i", card2,
            "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[v]",
            "-map", "[v]", "-c:v", "libx264", "-crf", "30", "-movflags", "+faststart", str(path),
        ], check=True)


# ---------------------------------------------------------------- main
MATERIALS = [
    # (suffix, display label, type, builder)
    ("Lecture-Notes.pdf", "Lecture Notes", "pdf", lecture_notes),
    ("Lecture-Slides.pptx", "Lecture Slides", "pptx", slides),
    ("Worksheet.docx", "Worksheet", "docx", worksheet),
    ("Reading-Guide.pdf", "Reading Guide", "pdf", reading_guide),
    ("Concept-Diagram.png", "Concept Diagram", "image", concept_diagram),
    ("Lab-Exercise.docx", "Lab Exercise", "docx", lab_exercise),
    ("Quick-Reference-Sheet.pdf", "Quick Reference Sheet", "pdf", quick_reference),
    ("Overview-Clip.mp4", "Overview Clip", "video", overview_clip),
]


def main():
    FILES_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []
    for week, topic in enumerate(TOPICS, start=1):
        for index, (suffix, label, kind, builder) in enumerate(MATERIALS, start=1):
            file_name = f"W{week:02d}-{topic['slug']}-{suffix}"
            path = FILES_DIR / file_name
            builder(path, week, topic)
            manifest.append({
                "id": f"b0000000-0000-4000-8000-{'00000000'}{week:02d}{index:02d}",
                "module_id": f"a0000000-0000-4000-8000-{week:012d}",
                "week": week,
                "file_name": file_name,
                "label": label,
                "file_type": kind,
                "mime_type": MIME[kind],
                "size_bytes": path.stat().st_size,
            })
    assert len(manifest) == 120, len(manifest)
    assert max(m["size_bytes"] for m in manifest) < 20 * 1024 * 1024
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=1))
    total = sum(m["size_bytes"] for m in manifest)
    print(f"Generated {len(manifest)} files, {total / 1024 / 1024:.1f} MB total")


if __name__ == "__main__":
    main()
