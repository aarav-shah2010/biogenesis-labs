#!/usr/bin/env python3
# SipSense engineering drawings (Rev C). All dimensions are CAD nominals
# from public/cad/sipsense/manifest.json. No physical measurements claimed.
import json
import os
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, PageBreak,
    Table, TableStyle, Image as RLImage)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MANIFEST = os.path.join(ROOT, "public", "cad", "sipsense", "manifest.json")
PREVIEW = os.path.join(ROOT, "public", "previews", "sipsense.webp")
OUT = os.path.join(ROOT, "docs", "SipSense-Engineering-Drawings.pdf")
NAVY = HexColor("#1B3A5C")
TEAL = HexColor("#0E7C7B")
GRAY = HexColor("#5A6C7D")
WARN = HexColor("#8A1F1F")
styles = getSampleStyleSheet()
sTitle = ParagraphStyle("T", parent=styles["Title"], fontSize=22, leading=26,
    textColor=NAVY, alignment=TA_CENTER, spaceAfter=4)
sSub = ParagraphStyle("S", parent=styles["Normal"], fontSize=10, leading=13,
    textColor=GRAY, alignment=TA_CENTER, spaceAfter=6)
sH1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=13, leading=16,
    textColor=NAVY, spaceBefore=8, spaceAfter=4)
sBody = ParagraphStyle("B", parent=styles["Normal"], fontSize=8.5,
    leading=12, alignment=TA_LEFT, spaceAfter=4)
sC = ParagraphStyle("BC", parent=sBody, alignment=TA_CENTER)
sCap = ParagraphStyle("Cap", parent=styles["Normal"], fontSize=7,
    leading=9.5, textColor=GRAY, alignment=TA_CENTER, spaceAfter=5)
sCell = ParagraphStyle("Cell", parent=styles["Normal"], fontSize=7.2,
    leading=9.5, alignment=TA_LEFT)
sCellH = ParagraphStyle("CellH", parent=sCell, textColor=white,
    fontName="Helvetica-Bold", alignment=TA_CENTER)
sCellC = ParagraphStyle("CellC", parent=sCell, alignment=TA_CENTER)
def P(t, style=None):
    from reportlab.platypus import Paragraph as PP
    return PP(t, style or sBody)
def C(t, style=None):
    from reportlab.platypus import Paragraph as PP
    return PP(t, style or sCell)
def H(t):
    from reportlab.platypus import Paragraph as PP
    return PP(t, sCellH)
def CC(t):
    from reportlab.platypus import Paragraph as PP
    return PP(t, sCellC)
def ST(data, widths):
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), white), ("FONTSIZE", (0, 0), (-1, -1), 7.5),
        ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#B9C6D2")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, HexColor("#F2F6F9")]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4), ("RIGHTPADDING", (0, 0), (-1, -1), 4)]))
    return t
m = json.load(open(MANIFEST))
parts = {p["id"]: p for p in m["parts"]}
def dim(pid):
    d = parts[pid]["dimensionsMm"]
    return " x ".join(str(v) for v in d) + " mm"
ASM = " x ".join(str(v) for v in m["dimensionsMm"]) + " mm"
NPRINT = sum(1 for p in m["parts"] if p["printable"])
doc = SimpleDocTemplate(OUT, pagesize=landscape(LETTER),
    leftMargin=0.55*inch, rightMargin=0.55*inch, topMargin=0.5*inch,
    bottomMargin=0.5*inch, title="SipSense Engineering Drawings Rev C",
    author="BioGenesis Labs")
S = []
S.append(P("SipSense -- Engineering Drawings", sTitle))
S.append(P("Dual-path glucose biosensor dock -- model design revision C -- DRAFT, not for fabrication acceptance", sSub))
S.append(P("Assembly envelope (CAD nominal): " + ASM + " -- " + str(len(m["parts"])) + " parts modeled, " + str(NPRINT) + " printable. Status: digitally checked, physically untested. All physical fit, seal, and optical checks are PENDING.", sCap))
if os.path.exists(PREVIEW):
    try:
        S.append(RLImage(PREVIEW, width=7.5*inch, height=2.6*inch))
        S.append(P("Assembly render (not to scale). Source: parametric CAD STEP assembly. See manifest for placed coordinates.", sCap))
    except Exception:
        S.append(P("Preview render unavailable; use the STEP assembly and viewer.", sCap))
S.append(P("Sheet 1 -- General, BOM, and tolerances", sH1))
bom = [[H("Part / group"), H("Size (CAD nominal mm)"), H("Material"), H("Printable"), H("Role / interface")]]
for pid in ["dock-base", "dock-bridge", "paddle", "carrier-grip", "light-baffle", "pico", "usb-port", "enzyme-well", "reference-well", "enzyme-optics", "reference-optics"]:
    p = parts[pid]
    bom.append([C(p["name"]), CC(dim(pid)), CC(p["material"]),
        CC("Yes" if p["printable"] else "Envelope"), C(p["function"])])
S.append(ST(bom, [2.0*inch, 1.8*inch, 1.3*inch, 0.85*inch, 3.55*inch]))
S.append(P("Table 1. Bill of materials from manifest.json. Costs and masses are manifest estimates. Sample-contact wells are compatible commercial hardware; printed parts are dry fit models only.", sCap))
S.append(P("General notes. Units mm. FDM PLA, largest flat face on build plate, fit print first. Nominal clearances 0.1-0.5 by joint; do not use CAD nominals as part acceptance values. 4X M3 button-head screws + hex nuts (not modeled). USB window 9 W x 6.5 H. Cable notch 6 x 1 x 3. Detector mounting and light sealing need a bench fit check. Optics gap 16.45 mm (CAD nominal). Signal routes: enzyme-well to enzyme-optics to pico to usb-port; reference-well to reference-optics to pico to usb-port.", sBody))
S.append(PageBreak())
S.append(P("Sheet 2 -- Dock base and sensor bridge", sH1))
S.append(P("Dock base (" + dim("dock-base") + "): M3 corner bosses at (12,12), (100,12), (12,52), (100,52); boss OD 9.2 dia x 16 H; thru 3.4 dia x 16.6 DP; nut hex 6.85 x 6.3 DP. Carrier ledges, baffle pockets 2.4 x 1.7 x 1.6, bridge pin sockets 2.5 dia x 2.3 DP, corner gussets, USB guide ribs, USB window cut. Sensor bridge (" + dim("dock-bridge") + "): rounded legs + top plate, two apertures at ENZ x=71 (triple tick) and REF x=35 (single bar), raised rims, rear cable notch, locating pins 2.0 dia x 2.1 H at x in (32,75), y in (2.35,61.65). Detector seats 6.0 dia x 7.6 DP with lens barrels 4.0 dia x 2.0 H centered over apertures.", sBody))
det = [[H("Detail"), H("Nominal (CAD, mm)"), H("Fit check (PENDING)")],
    [C("M3 corner (4X)"), CC("Boss 9.2 dia x 16 H; thru 3.4 dia; nut hex 6.85 x 6.3 DP"), CC("Nut fit, crush, stack height")],
    [C("Bridge pin/socket (4X)"), CC("Pin 2.0 dia x 2.1 H; socket 2.5 dia x 2.3 DP; 0.5 diametral clearance"), CC("Seating, rocking, retention")],
    [C("USB window"), CC("Window 9 W x 6.5 H x 4.5 DP; receptacle envelope 11 x 8 x 2.4"), CC("Cable bend radius, connector seating")],
    [C("Detector seat/barrel"), CC("Seat 6.0 dia x 7.6 DP; barrel 4.0 dia x 2.0 H; module 8 x 12 x 2.5"), CC("Focus, light seal, crosstalk")],
    [C("Cable notch"), CC("6 W x 1 D x 3 H at rear bridge"), CC("Routing, strain relief")]]
S.append(ST(det, [1.9*inch, 3.6*inch, 4.0*inch]))
S.append(P("Section A-A (longitudinal, y=32, through ENZ path): carrier 2.5 + well 0.5 + air gap + bridge seat 7.6 DP + barrel/optics. Verify air gap and seal on the bench; focus is experimental. Third-angle projection. Scale NTS for this PDF; use STEP for true geometry.", sBody))
S.append(P("Sheet 3 -- Carrier, baffle, grip, optics, print", sH1))
S.append(P("Paired-well carrier (" + dim("paddle") + "): ENZ pocket x=61-81, REF pocket x=25-45, center finger scoop, grip notch 5.4 x 4.5 x 1.75. Ribbed grip (" + dim("carrier-grip") + "): tongue 5.3 x 4.0 x 1.25, five ribs, pull hole 3.4 dia. Light baffle (" + dim("light-baffle") + "): partition 2 x 44 x 18.4 with tabs 2 x 1.3 x 4.7 into base pockets. Wells 20 x 7 x 0.5 at (x-10,28.5,14.35). Optical modules 8 x 12 x 2.5 + barrel, seated over apertures.", sBody))
prt = [[H("Printable STL"), H("Orientation"), H("Starting slicer notes (validate)")],
    [C("dock-base.stl"), CC("Flat face down"), CC("PLA, 0.2 mm, 3 walls, 20-30% infill; fit print nuts/pins/tabs")],
    [C("dock-bridge.stl"), CC("Flat face down"), CC("PLA as above; check aperture rims, notch, seats")],
    [C("paddle.stl"), CC("Flat"), CC("PLA as above; check pockets + notch")],
    [C("carrier-grip.stl"), CC("Flat"), CC("PLA as above; check tongue + pull hole")],
    [C("light-baffle.stl"), CC("Flat"), CC("PLA as above; check tabs, flatness")]]
S.append(ST(prt, [2.0*inch, 1.6*inch, 5.9*inch]))
S.append(P("Title block. Title: SipSense dual-path biosensor dock. Revision: C. Units: mm. Source: cad/needle_free.py, generate.py, designs.json, manifest.json, STEP, 5 STLs, PRINT.md. Bed limit 180 mm cube. Finish: as-printed PLA. Status: digitally checked, physically untested. Approvals: designer/checker/date (sign at freeze). Fit print required before any claim.", sBody))
doc.build(S)
print("wrote " + OUT)
