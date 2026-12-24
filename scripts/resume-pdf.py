"""Builds the downloadable one-page resume PDF from the site's resume data.

Usage (from the repo root):
    npm run resume:pdf

Reads the resume JSON on stdin (printed by scripts/print-resume.ts) and writes
public/assets/Hesam Javadi Resume.pdf. The type scale shrinks a step at a time until
the whole resume fits on one A4 page.
"""

import json
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, KeepTogether, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

INK = colors.HexColor("#111318")
MUTED = colors.HexColor("#5b6270")
DENIM = colors.HexColor("#2c5592")
RULE = colors.HexColor("#a9c3e6")

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "Hesam Javadi Resume.pdf"


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build(resume: dict, base: float, path: Path) -> int:
    """Renders the resume at a base font size and returns the page count."""
    s = {
        "name": ParagraphStyle("name", fontName="Helvetica-Bold", fontSize=base * 2.6, leading=base * 2.9, textColor=INK),
        "role": ParagraphStyle("role", fontName="Helvetica", fontSize=base * 1.15, leading=base * 1.5, textColor=MUTED),
        "contact": ParagraphStyle("contact", fontName="Helvetica", fontSize=base * 0.95, leading=base * 1.3, textColor=DENIM),
        "h": ParagraphStyle("h", fontName="Helvetica-Bold", fontSize=base * 1.2, leading=base * 1.5, textColor=DENIM, spaceBefore=base * 0.9, spaceAfter=base * 0.3),
        "body": ParagraphStyle("body", fontName="Helvetica", fontSize=base, leading=base * 1.38, textColor=INK),
        "company": ParagraphStyle("company", fontName="Helvetica-Bold", fontSize=base * 1.08, leading=base * 1.35, textColor=INK),
        "date": ParagraphStyle("date", fontName="Helvetica", fontSize=base * 0.95, leading=base * 1.35, textColor=MUTED, alignment=TA_RIGHT),
        "meta": ParagraphStyle("meta", fontName="Helvetica-Oblique", fontSize=base * 0.95, leading=base * 1.3, textColor=MUTED),
        "bullet": ParagraphStyle("bullet", fontName="Helvetica", fontSize=base * 0.97, leading=base * 1.32, textColor=INK),
    }

    doc = SimpleDocTemplate(
        str(path),
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=13 * mm,
        bottomMargin=12 * mm,
        title=f"{resume['name']} Resume",
        author=resume["name"],
        subject=resume["title"],
    )
    # The default frame pads 6pt on each side.
    width = A4[0] - 30 * mm - 12

    def two_col(left, right):
        t = Table([[left, right]], colWidths=[width * 0.64, width * 0.36], hAlign="LEFT")
        t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
        return t

    def bullets(items):
        return ListFlowable(
            [ListItem(Paragraph(esc(i), s["bullet"]), leftIndent=base * 1.1) for i in items],
            bulletType="bullet",
            start="•",
            bulletFontSize=base * 0.8,
            leftIndent=base * 1.1,
            spaceBefore=base * 0.15,
        )

    c = resume["contact"]
    links = [
        f'<link href="mailto:{c["email"]}">{c["email"]}</link>',
        c["phone"],
        f'<link href="{c["linkedin"]}">{c["linkedin"].replace("https://www.", "")}</link>',
        f'<link href="{c["github"]}">{c["github"].replace("https://", "")}</link>',
        f'<link href="{c["website"]}">{c["website"].replace("https://www.", "").rstrip("/")}</link>',
    ]

    story = [
        Paragraph(esc(resume["name"]), s["name"]),
        Paragraph(f'{esc(resume["title"])}, {esc(resume["location"])}', s["role"]),
        Spacer(1, base * 0.3),
        Paragraph("&nbsp;&nbsp;|&nbsp;&nbsp;".join(links), s["contact"]),
        Spacer(1, base * 0.5),
        HRFlowable(width="100%", thickness=0.8, color=RULE, spaceBefore=0, spaceAfter=base * 0.2),
        Paragraph("Summary", s["h"]),
        Paragraph(esc(resume["summary"]), s["body"]),
        Paragraph("Experience", s["h"]),
    ]

    for job in resume["experiences"]:
        period = f'{job["start"]} – {job["end"] or "Present"}'
        place = job["location"] + (f', {job["mode"]}' if job.get("mode") else "")
        meta = f'{esc(job["position"])}, {esc(place)}' + (f', {esc(job["product"])}' if job.get("product") else "")
        block = [
            two_col(Paragraph(esc(job["company"]), s["company"]), Paragraph(period, s["date"])),
            Paragraph(meta, s["meta"]),
            bullets(job["responsibilities"]),
        ]
        for link in job.get("links", []):
            block.append(Paragraph(f'<link href="{link["url"]}"><font color="#2c5592">{esc(link["text"])}</font></link>', s["meta"]))
        block.append(Spacer(1, base * 0.55))
        story.append(KeepTogether(block))

    story.append(Paragraph("Skills", s["h"]))
    for group in resume["skills"]:
        names = ", ".join(sk["name"] for sk in group["skills"])
        story.append(Paragraph(f'<b>{esc(group["category"])}:</b> {esc(names)}', s["body"]))

    story.append(Paragraph("Education", s["h"]))
    for ed in resume["education"]:
        story.append(two_col(Paragraph(esc(ed["institution"]), s["company"]), Paragraph(f'{ed["start"]} – {ed["end"]}', s["date"])))
        line = f'{esc(ed["degree"])}, {esc(ed["location"])}' + (f', {esc(ed["note"])}' if ed.get("note") else "")
        story.append(Paragraph(line, s["meta"]))
        story.append(Spacer(1, base * 0.35))

    pages = {"n": 0}

    def count(canvas, _doc):
        pages["n"] = canvas.getPageNumber()

    doc.build(story, onFirstPage=count, onLaterPages=count)
    return pages["n"]


def main() -> None:
    resume = json.loads(sys.stdin.read())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    for base in (9.4, 9.0, 8.6, 8.3, 8.0, 7.7):
        n = build(resume, base, OUT)
        if n == 1:
            print(f"Wrote {OUT} (1 page, base {base}pt)")
            return
    print(f"Wrote {OUT} ({n} pages at the smallest size)")


if __name__ == "__main__":
    main()
