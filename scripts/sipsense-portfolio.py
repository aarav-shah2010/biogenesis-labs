#!/usr/bin/env python3
# SipSense TSA Biotechnology Design portfolio generator (DRAFT).
# Builds print-ready US Letter PDF in PCA guide order.
# No bench data is fabricated: test tables are PLANNED or PENDING.
import os
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
    PageBreak, Table, TableStyle, HRFlowable)
from reportlab.graphics.shapes import Drawing, Line, Rect, String
from reportlab.graphics.charts.lineplots import LinePlot
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    'docs', 'SipSense-TSA-Portfolio.pdf')
NAVY = HexColor('#1B3A5C')
TEAL = HexColor('#0E7C7B')
LIGHT = HexColor('#EAF2F2')
GRAY = HexColor('#5A6C7D')
WARN = HexColor('#8A1F1F')
styles = getSampleStyleSheet()
sTitle = ParagraphStyle('T', parent=styles['Title'], fontSize=26, leading=30,
    textColor=NAVY, alignment=TA_CENTER, spaceAfter=6)
sSub = ParagraphStyle('S', parent=styles['Normal'], fontSize=11, leading=14,
    textColor=GRAY, alignment=TA_CENTER, spaceAfter=4)
sH1 = ParagraphStyle('H1', parent=styles['Heading1'], fontSize=14, leading=17,
    textColor=NAVY, spaceBefore=10, spaceAfter=6, keepWithNext=True)
sH2 = ParagraphStyle('H2', parent=styles['Heading2'], fontSize=11, leading=14,
    textColor=HexColor('#24435f'), spaceBefore=8, spaceAfter=4)
sBody = ParagraphStyle('B', parent=styles['Normal'], fontSize=9.5,
    leading=13.5, alignment=TA_JUSTIFY, spaceAfter=5)
sC = ParagraphStyle('BC', parent=sBody, alignment=TA_CENTER)
sCap = ParagraphStyle('Cap', parent=styles['Normal'], fontSize=7.5,
    leading=10, textColor=GRAY, alignment=TA_CENTER, spaceAfter=6)
sCell = ParagraphStyle('Cell', parent=styles['Normal'], fontSize=7.8,
    leading=10.5, alignment=TA_LEFT)
sCellH = ParagraphStyle('CellH', parent=sCell, textColor=white,
    fontName='Helvetica-Bold', alignment=TA_CENTER)
sCellC = ParagraphStyle('CellC', parent=sCell, alignment=TA_CENTER)
def P(t, style=None):
    return Paragraph(t, style or sBody)
def C(t, style=None):
    return Paragraph(t, style or sCell)
def H(t):
    return Paragraph(t, sCellH)
def CC(t):
    return Paragraph(t, sCellC)
def st():
    return TableStyle([('BACKGROUND', (0, 0), (-1, 0), NAVY),
        ('TEXTCOLOR', (0, 0), (-1, 0), white),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#B9C6D2')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [white, HexColor('#F2F6F9')]),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5)])
def ST(data, widths):
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(st())
    return t
def draft_banner():
    d = Drawing(7.0 * inch, 0.32 * inch)
    d.add(Rect(0, 0, 7.0 * inch, 0.32 * inch, fillColor=WARN, strokeColor=WARN))
    d.add(String(3.5 * inch, 0.18 * inch,
        'DRAFT FOR TEAM REVIEW ONLY  --  NOT READY TO SUBMIT',
        fontSize=8, fontName='Helvetica-Bold', fillColor=white,
        textAnchor='middle'))
    return d
# MARK1
def reaction_fig():
    d = Drawing(7.0 * inch, 1.6 * inch)
    xs = [0.15, 1.95, 3.75, 5.05]
    top = ['Glucose', 'Glucose oxidase', 'Hydrogen peroxide', 'Peroxidase + dye']
    bot = ['in sample', '(recognition)', '(intermediate)', '(reporter color)']
    i = 0
    while i < 4:
        x = xs[i]
        d.add(Rect(x * inch, 0.55 * inch, 1.2 * inch, 0.62 * inch,
            fillColor=LIGHT, strokeColor=NAVY, strokeWidth=1))
        d.add(String((x + 0.6) * inch, 0.97 * inch, top[i], fontSize=7,
            fontName='Helvetica-Bold', fillColor=black, textAnchor='middle'))
        d.add(String((x + 0.6) * inch, 0.78 * inch, bot[i], fontSize=7,
            fontName='Helvetica', fillColor=black, textAnchor='middle'))
        if i < 3:
            d.add(Line((x + 1.2) * inch, 0.86 * inch, (x + 1.8) * inch,
                0.86 * inch, strokeColor=TEAL, strokeWidth=1.2))
        i += 1
    d.add(String(3.5 * inch, 1.36 * inch,
        'Published recognition route (literature) plus student optical readout stage',
        fontSize=7, fontName='Helvetica-Oblique', fillColor=GRAY,
        textAnchor='middle'))
    d.add(String(3.5 * inch, 0.30 * inch,
        'Reader measures color change. Matched reference well tracks background drift.',
        fontSize=7, fontName='Helvetica', fillColor=black, textAnchor='middle'))
    return d
def dock_fig():
    d = Drawing(7.0 * inch, 1.95 * inch)
    d.add(String(3.5 * inch, 1.78 * inch,
        'Dock concept: hood, indexed carrier, sequential read of both wells',
        fontSize=7.5, fontName='Helvetica-Bold', fillColor=NAVY,
        textAnchor='middle'))
    d.add(Rect(0.6 * inch, 0.42 * inch, 5.8 * inch, 1.05 * inch,
        fillColor=HexColor('#F5F7FA'), strokeColor=NAVY, strokeWidth=1))
    d.add(Rect(1.2 * inch, 0.66 * inch, 1.15 * inch, 0.55 * inch,
        fillColor=white, strokeColor=TEAL, strokeWidth=1.2))
    d.add(Rect(4.65 * inch, 0.66 * inch, 1.15 * inch, 0.55 * inch,
        fillColor=white, strokeColor=TEAL, strokeWidth=1.2))
    d.add(String(1.775 * inch, 0.96 * inch, 'ACTIVE WELL', fontSize=7,
        fontName='Helvetica-Bold', fillColor=NAVY, textAnchor='middle'))
    d.add(String(5.225 * inch, 0.96 * inch, 'REFERENCE WELL', fontSize=7,
        fontName='Helvetica-Bold', fillColor=NAVY, textAnchor='middle'))
    d.add(Rect(3.15 * inch, 0.68 * inch, 0.70 * inch, 0.5 * inch,
        fillColor=NAVY, strokeColor=NAVY))
    d.add(String(3.5 * inch, 0.95 * inch, 'READER', fontSize=7,
        fontName='Helvetica-Bold', fillColor=white, textAnchor='middle'))
    d.add(Line(2.35 * inch, 0.93 * inch, 3.15 * inch, 0.93 * inch,
        strokeColor=TEAL, strokeWidth=1))
    d.add(Line(3.85 * inch, 0.93 * inch, 4.65 * inch, 0.93 * inch,
        strokeColor=TEAL, strokeWidth=1))
    d.add(String(3.5 * inch, 0.24 * inch,
        'Cutaway (not to scale). Verify clearance, crosstalk, light exclusion first.',
        fontSize=7, fontName='Helvetica-Oblique', fillColor=GRAY,
        textAnchor='middle'))
    return d
def axes_fig(title, xlabel):
    d = Drawing(7.0 * inch, 2.0 * inch)
    d.add(String(3.5 * inch, 1.85 * inch, title, fontSize=8,
        fontName='Helvetica-Bold', fillColor=NAVY, textAnchor='middle'))
    d.add(Rect(0.9 * inch, 0.45 * inch, 5.2 * inch, 1.2 * inch,
        fillColor=white, strokeColor=GRAY, strokeWidth=0.8))
    lp = LinePlot()
    lp.x = 0.9 * inch
    lp.y = 0.45 * inch
    lp.width = 5.2 * inch
    lp.height = 1.2 * inch
    lp.data = [[(0, 0)]]
    lp.lines[0].strokeColor = white
    d.add(lp)
    d.add(String(3.5 * inch, 0.28 * inch, xlabel, fontSize=7,
        fontName='Helvetica', fillColor=GRAY, textAnchor='middle'))
    d.add(String(3.5 * inch, 1.05 * inch,
        'PENDING BENCH CAPTURE: axes only, no data plotted', fontSize=8,
        fontName='Helvetica-Bold', fillColor=WARN, textAnchor='middle'))
    return d
def slidebox(num, title, bullets):
    inner = [Paragraph('<b>Slide ' + str(num) + ': ' + title + '</b>',
        ParagraphStyle('sl', parent=sCell, fontName='Helvetica-Bold',
        fontSize=8.5, leading=11, textColor=NAVY))]
    for b in bullets:
        inner.append(Paragraph('&bull;  ' + b, ParagraphStyle('slb',
            parent=sCell, fontSize=7.5, leading=10, leftIndent=10)))
    t = Table([[inner]], colWidths=[3.35 * inch])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1, NAVY),
        ('BACKGROUND', (0, 0), (-1, -1), HexColor('#F7FAFB')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8)]))
    return t
def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont('Helvetica', 7)
    canvas.setFillColor(GRAY)
    canvas.drawCentredString(4.25 * inch, 0.45 * inch,
        'SipSense  --  DRAFT, not ready to submit  --  Team ID: __________    Page %d' % doc.page)
    canvas.restoreState()
# MARK1
def build():
    doc = SimpleDocTemplate(OUT, pagesize=LETTER, leftMargin=0.75 * inch,
        rightMargin=0.75 * inch, topMargin=0.65 * inch, bottomMargin=0.65 * inch,
        title='SipSense TSA Biotechnology Design Portfolio (Draft)',
        author='Student team draft')
    S = []
    S.append(draft_banner())
    S.append(Spacer(1, 0.18 * inch))
    S.append(P('SipSense', sTitle))
    S.append(P('A needle-free glucose biosensor experiment with a matched reference well', sSub))
    S.append(Spacer(1, 0.08 * inch))
    S.append(HRFlowable(width='100%', thickness=1.2, color=NAVY))
    S.append(Spacer(1, 0.12 * inch))
    S.append(P('TSA High School Biotechnology Design portfolio  --  DRAFT', sC))
    S.append(P('Biosensors for Disease Detection (2026-2027 theme). One page per rule.', sC))
    S.append(Spacer(1, 0.10 * inch))
    team = [[H('Field'), H('Entry (write in ink before submission)')],
        [C('Team ID'), C('________________________________________')],
        [C('Conference (city / state / year)'), C('____________ / ____________ / ____________')],
        [C('Team members present'), C('________________________________________')],
        [C('Advisor verification'), C('Signature __________________  Date __________')]]
    S.append(ST(team, [2.3 * inch, 4.7 * inch]))
    S.append(Spacer(1, 0.10 * inch))
    S.append(P('Status of this draft. This file is a team working draft. No bench measurements have been collected yet, and no exhibit result is claimed. Every table that will later hold measurements is labeled PLANNED or PENDING. Names and school identifiers are left blank on purpose. Viewer, interface, and engineering drawing work is owned outside this script and is not embedded here. The source CAD model may still change while this draft is reviewed.', sBody))
    S.append(P('How to finish this draft. Fill the blanks above, run the listed bench plan with mentor approval, replace each PENDING cell with a dated entry, paste the signed official Resources and AI Reflection form over the placeholder in Section 9, and confirm the current-year guide before submitting.', sBody))
    S.append(PageBreak())
    S.append(P('Contents', sH1))
    S.append(P('Order follows the PCA High School Biotechnology Design guide: Title, Table of Contents, Problem, Solution, Application Scenario, Supplementary Materials, Multimedia Printout, References, Resources and AI Reflection. Page counts respect each capped section.', sBody))
    toc = [[H('Section'), H('Pages'), H('Status')],
        [C('1 Title'), CC('1'), C('Draft complete; blanks to fill')],
        [C('2 Table of Contents (this page)'), CC('1'), C('Draft complete')],
        [C('3 Problem'), CC('1'), C('Draft complete')],
        [C('4 Solution (with rejected alternatives)'), CC('3'), C('Draft complete; bench pending')],
        [C('5 Application Scenario'), CC('1'), C('Draft complete')],
        [C('6 Supplementary Materials'), CC('4'), C('Logs drafted; measures pending')],
        [C('7 Multimedia Printout (slide handout)'), CC('2'), C('Slide content drafted')],
        [C('8 References'), CC('1'), C('Draft complete')],
        [C('9 Resources and AI Reflection'), CC('up to 4'), C('Disclosure drafted; form not obtained')]]
    S.append(ST(toc, [4.4 * inch, 0.9 * inch, 1.7 * inch]))
    S.append(Spacer(1, 0.08 * inch))
    S.append(P('Figure and table index. Fig. 1 reaction route (Solution). Fig. 2 dock cutaway (Solution). Fig. 3 planned calibration framework (Supplementary). Fig. 4 planned paired-error framework (Supplementary). Tables: controls matrix, rejected alternatives, scenario workflow, design log, test log, revision log, pending measures, parts list, slide handout, resources, AI log.', sCap))
    S.append(PageBreak())
    S.append(P('3 &nbsp; Problem', sH1))
    S.append(P('Diabetes monitoring depends on repeated glucose checks, and fingerstick checks hurt. Pain and hassle reduce how often people test, and missed tests make dosing and diet decisions harder. A saliva-based check is attractive because giving a saliva sample is painless, but saliva glucose is far lower than blood glucose and varies with food, drink, and mouth condition. Any saliva approach must therefore prove that its reading stays trustworthy when the sample background changes.', sBody))
    S.append(P('The published starting point. Peer-reviewed work has reported an optical saliva glucose strip based on glucose oxidase with a peroxidase reporter, with a reported detection limit near 0.24 mg per dL in the tested setup (Sashikala et al., 2014). The manufacturer assay literature for this enzyme family describes the same coupled reaction used in commercial glucose kits: glucose oxidase produces hydrogen peroxide, and peroxidase uses it to convert a dye precursor into a colored product read optically (Thermo Fisher Amplex Red manual mp22189). These sources establish that the chemistry route is real. They do not establish that a student-built reader with a paired well corrects background drift. That is the claim this project will test.', sBody))
    S.append(P('The question SipSense asks. Does subtracting a matched reference-well change from an active-well change improve optical glucose measurement when the optical background varies during the assay? The active well holds the full assay with recognition enzyme. The reference well holds the same mixture without the recognition enzyme. The baseline readout is active end-minus-start. The paired readout subtracts the reference end-minus-start from the baseline. Both readouts are calibrated on the same clear standards and scored on the same independently prepared validation samples, split by condition. The test is won only if the paired readout predicts held-out validation samples better under a varying background, with all exclusions and failures kept in the record.', sBody))
    S.append(P('Why this fits the theme. The 2026-2027 theme calls for a biosensor demonstration tied to detecting or monitoring disease. SipSense stays on a laboratory bench: a mentor-approved commercial assay, compatible non-human glucose standards, matched wells, and a lab reader. It never touches a person, never uses saliva or blood, and never diagnoses. The disease link is glucose monitoring in diabetes. The engineering contribution is the paired-well correction and the direct test of whether it helps. If the paired method fails, the portfolio reports the failure with the same care as a success.', sBody))
    S.append(PageBreak())
# MARK2
    S.append(P('4 &nbsp; Solution', sH1))
    S.append(P('Paired-well readout on a two-path dock. SipSense keeps the published glucose oxidase plus peroxidase reporter chemistry and adds one engineering idea: read every assay next to a matched reference well through two matched optical paths, then subtract the reference change from the active change. A static tint cancels in both methods. A background that drifts during the read should separate them. Color that disrupts the assay or saturates the reader defeats both, and the portfolio must show those events instead of hiding them.', sBody))
    S.append(reaction_fig())
    S.append(P('Fig. 1. Coupled reaction route. Glucose oxidase recognizes glucose and produces hydrogen peroxide; peroxidase converts a dye precursor into the measured color. The student contribution is the paired optical readout and its direct test, not the chemistry itself.', sCap))
    S.append(dock_fig())
    S.append(P('Fig. 2. Model design revision C: dock concept with light-excluding hood, indexed carrier, and two optical paths. Revision C models 11 parts, of which five are printable; the parametric checker reports 55 zero-positive-volume collision checks with no positive-volume interference, plus new baffle and pull-grip features for stray-light control and handling. Fit, workflow, functionality, and predicted behavior were reviewed in CAD; physical fit and optical behavior are still PENDING bench confirmation.', sCap))
    S.append(P('How a run works. Prepare matched active and reference wells from the mentor-approved commercial assay with compatible non-human glucose standards, following the kit instructions. Confirm the assay supports the intended reading mode and that the glucose range resolves on the lab reader. Record instrument, optical units, timing, assay lot, and preparation batch. Read active start, reference start, active end, reference end. Baseline signal is active end-minus-start. Paired signal is baseline minus reference end-minus-start. Fit each method on the same clear calibration standards across three or more levels including zero, then score both on the same independently prepared validation samples, broken out by condition: clear versus colored background, including a colored zero. Fix the read interval and invalid-run rules before decoding sample IDs, and log every excluded run with its reason.', sBody))
    ctrls = [[H('Control or challenge'), H('What it establishes'), H('Status')],
        [C('Zero glucose with full enzyme mix'), C('Background of the complete assay'), CC('PLANNED')],
        [C('Known glucose with and without glucose oxidase'), C('Dependence on the recognition enzyme'), CC('PLANNED')],
        [C('Clear standards, 3+ levels incl. zero'), C('Separate calibration curve per readout method'), CC('PLANNED')],
        [C('Independently prepared validation samples'), C('Prediction error on samples excluded from calibration'), CC('PENDING')],
        [C('Matched clear and colored standards incl. colored zero'), C('Whether reference subtraction helps under drift'), CC('PENDING')],
        [C('Replicates from a second preparation batch'), C('Repeatability; calibration vs validation split'), CC('PENDING')]]
    S.append(ST(ctrls, [2.2 * inch, 3.1 * inch, 1.7 * inch]))
    S.append(P('Table 1. Planned controls matrix. No bench runs have been completed; all entries are PENDING until dated measurements replace them.', sCap))
    S.append(P('Rejected alternatives considered.', sH2))
    S.append(P('Three options were evaluated and set aside with reasons recorded so the choice stays auditable.', sBody))
    rej = [[H('Alternative'), H('Why it was rejected')],
        [C('A. Single-well reader with no reference path'), C('Cheaper and simpler, but it cannot separate a glucose change from a background change during the read. Kept only as the baseline comparator in analysis.')],
        [C('B. Phone-camera color read with no fixed geometry'), C('No hood, no indexed carrier, uncontrolled lighting and distance. Rejected for the judged build because uncontrolled glare and framing would dominate the very drift the project studies.')],
        [C('C. Electrochemical saliva strip as the student build'), C('Closer to commercial saliva devices, but electrode fabrication, saliva handling, and biosafety review exceed what this bench plan allows. Rejected for scope and safety; literature comparison only.')]]
    S.append(ST(rej, [2.2 * inch, 4.8 * inch]))
    S.append(P('Display and event versus bench testing. The judged event exhibit uses only dry printed references, sealed cards, and recorded evidence; it runs with zero power if needed and never handles liquids, saliva, or blood. Bench testing is a separate supervised laboratory activity using the mentor-approved assay and non-human standards. Nothing measured at the bench is performed at the event table, and nothing shown at the event table is presented as a bench measurement. Cross-reference: bench plan and logs live in Supplementary; the event fallback strip is described in Application Scenario.', sBody))
    S.append(PageBreak())
    S.append(P('5 &nbsp; Application Scenario', sH1))
    S.append(P('Setting. A school science fair table staffed by two students, judged in about ten minutes with no guarantee of power. The audience is a judge with no prior knowledge of the build. The scenario rehearses one decision: when to trust an optical glucose number and when a shifting background should make the reader say repeat instead of report.', sBody))
    S.append(P('Walkthrough. (1) The team states the question and points to the cutaway and reaction diagram. (2) They show the enzyme-present versus enzyme-absent control pair and explain why the reference well exists. (3) They replay the paired-error comparison for the held-out challenge: counts of valid and invalid runs with reasons, identical for both methods. (4) They show one failure event where neither method helps, for example reader saturation or a glucose-containing residue that correction cannot remove. (5) They close with what is still missing: bench measures in Supplementary are PENDING, saliva agreement and patient use are out of scope, and the honest next step is the listed validation run.', sBody))
    wf = [[H('Step'), H('What the judge sees'), H('Fallback if power fails')],
        [C('1 Question'), C('Title card plus cutaway and reaction diagram'), C('Printed boards; no power needed')],
        [C('2 Controls'), C('Enzyme-present vs enzyme-absent pair explained'), C('Printed control strip')],
        [C('3 Comparison'), C('Paired-error summary with counts and reasons'), C('Printed results strip with PENDING marked')],
        [C('4 Failure'), C('One event where neither method helps'), C('Printed saturation example')],
        [C('5 Limits'), C('Pending measures and out-of-scope list'), C('Printed limits card')]]
    S.append(ST(wf, [1.2 * inch, 3.2 * inch, 2.6 * inch]))
    S.append(P('Safety and scope boundary. The exhibit never uses human samples, never touches a person, and never diagnoses or monitors anyone. Bench chemistry happens only under mentor supervision in the lab with the approved kit. Confirm display power, print size, and venue rules with the chapter advisor before the event.', sBody))
    S.append(PageBreak())
# MARK3
    S.append(P('6 &nbsp; Supplementary Materials', sH1))
    S.append(P('S1 -- Design log (model design revision C). The dock models a carrier, two wells, and two optical paths under one hood. Revision C carries the new baffle for stray-light control and the pull grip for handling. Parametric CAD checks report 11 modeled parts, five printable parts, and 55 zero-positive-volume collision checks with no positive-volume interference. These are geometry checks, not physical measurements: fit, workflow, functionality, and predicted behavior were reviewed digitally, and every physical claim below stays PENDING until bench confirmation. Viewer, interface, and formal engineering drawings are owned separately and are not embedded here.', sBody))
    des = [[H('Date / rev'), H('Change'), H('Reason / check')],
        [C('Rev A -- early carrier'), C('First two-well carrier with open bridge'), C('Established well spacing; clearance unverified')],
        [C('Rev B -- hood + paths'), C('Added hood and two defined optical paths'), C('Light exclusion concept; crosstalk unmeasured')],
        [C('Rev C -- baffle + grip (current)'), C('New baffle, pull grip; 11 parts modeled, 5 printable, 55 checks zero-positive-volume'), C('Digital check only; print + fit PENDING')]]
    S.append(ST(des, [1.6 * inch, 2.9 * inch, 2.5 * inch]))
    parts = [[H('Part / group (Rev C)'), H('Role'), H('Status')],
        [C('Carrier + pull grip'), C('Indexed positioning of both wells'), CC('PENDING print + fit')],
        [C('Hood + baffle'), C('Light exclusion; stray-light control'), CC('PENDING leak check')],
        [C('Bridge + reader seat'), C('Clearance + two-path response'), CC('PENDING crosstalk')],
        [C('Sample-contact wells (compatible)'), C('Hold assay mixtures only at bench'), CC('PENDING lot record')],
        [C('Fasteners / interfaces'), C('Assembly without tool clash'), CC('PENDING fit')]]
    S.append(ST(parts, [2.0 * inch, 2.9 * inch, 2.1 * inch]))
    S.append(P('Table 2. Design log and Revision C parts summary. All physical statuses are PENDING.', sCap))
    S.append(PageBreak())
    S.append(P('S2 -- Test and measurement log (PLANNED; no runs completed).', sH1))
    S.append(P('Each row below is a planned bench run. Rules: same clear standards calibrate both methods; same held-out validation samples score both; conditions split clear vs colored; read interval and invalid-run rules fixed before decoding IDs; every exclusion logged with reason. The website worksheet simulation is a software check only and is never presented as a measurement.', sBody))
    tests = [[H('Run'), H('Comparison'), H('Samples / condition'), H('Result')],
        [C('T1 background'), C('Full assay at zero glucose'), C('PLANNED: kit lot TBD'), CC('PENDING')],
        [C('T2 recognition'), C('With vs without oxidase, known glucose'), C('PLANNED: levels TBD'), CC('PENDING')],
        [C('T3 calibration'), C('Baseline vs paired curves'), C('PLANNED: 3+ levels incl. zero'), CC('PENDING')],
        [C('T4 validation'), C('Prediction error, held-out IDs'), C('PLANNED: independent batch'), CC('PENDING')],
        [C('T5 challenge'), C('Clear vs colored incl. colored zero'), C('PLANNED: matched pairs'), CC('PENDING')],
        [C('T6 repeat'), C('Second preparation batch'), C('PLANNED: reseat repeats'), CC('PENDING')]]
    S.append(ST(tests, [1.2 * inch, 2.1 * inch, 1.9 * inch, 1.8 * inch]))
    S.append(axes_fig('Fig. 3. Planned calibration framework (per method): signal vs glucose of clear standards', 'Glucose of clear standards (non-human; range TBD at bench)'))
    S.append(P('Fig. 3 shows the axes that will carry one calibration curve per readout method once bench capture begins. No curve is drawn because no standards have been run.', sCap))
    S.append(PageBreak())
    S.append(axes_fig('Fig. 4. Planned paired-error framework: held-out validation error by condition', 'Validation samples, grouped by condition (clear / colored)'))
    S.append(P('Fig. 4 shows the axes for the deciding comparison: baseline error versus paired error on the same held-out samples. Counts and reasons for invalid runs will appear beside the plot. Nothing is plotted because no validation samples exist yet.', sCap))
    S.append(P('S3 -- Revision log (append-only).', sH2))
    rev = [[H('Date'), H('Entry'), H('By')],
        [C('2026-11-28'), C('Draft portfolio generated from bench plan; all measures PENDING'), C('Team (AI-assisted draft)')],
        [C('________'), C('Bench setup confirmed: instrument, units, timing, lot, batch'), C('________')],
        [C('________'), C('Calibration run recorded; curves fitted per method'), C('________')],
        [C('________'), C('Validation + challenge scored; exclusions listed'), C('________')]]
    S.append(ST(rev, [1.1 * inch, 4.2 * inch, 1.7 * inch]))
    S.append(PageBreak())
    S.append(P('S4 -- Explicit pending measures and risks.', sH1))
    S.append(P('Nothing in this draft counts as a finding. The list below is the contract for what must be measured before any claim is made.', sBody))
    pend = [[H('Pending measure'), H('Acceptance before claiming')],
        [C('P1. Instrument + units + timing + lot + batch record'), C('Dated log entry; same record for both methods')],
        [C('P2. Clear calibration per method (3+ levels incl. zero)'), C('Two curves from same standards; interval fixed')],
        [C('P3. Held-out validation prediction error by condition'), C('Same independent samples score both methods')],
        [C('P4. Reference-subtraction challenge (colored incl. zero)'), C('Paired beats baseline on held-out colored samples')],
        [C('P5. Repeatability across batches + invalid-run accounting'), C('Second batch; every exclusion listed with reason')],
        [C('P6. Failure events (saturation, residue)'), C('At least one event where neither method helps')],
        [C('P7. Physical dock checks (fit, leak, crosstalk)'), C('Print, fit, and optical checks for Rev C')]]
    S.append(ST(pend, [3.2 * inch, 3.8 * inch]))
    S.append(P('Risks. Static tints may cancel in both methods and prove nothing; only time-varying drift separates them. Strong color can break the assay or saturate the reader for both methods. Glucose-containing residue changes the sample itself and survives subtraction. Small-sample wins do not transfer: repeats stay grouped when held-out sets are defined.', sBody))
    S.append(PageBreak())
# MARK4
    S.append(P('7 &nbsp; Multimedia Printout (slide handout)', sH1))
    S.append(P('Printout of the six-slide event deck, three per page as recommended. Slides are printed below as content; the live deck (if any) is student-operated at the table. Slide figures repeat the portfolio diagrams at readable size.', sBody))
    S.append(slidebox(1, 'SipSense: does a reference well help?', ['Question in one line; diabetes monitoring link', 'Active vs reference well idea', 'DRAFT: no bench data yet']))
    S.append(Spacer(1, 0.08 * inch))
    S.append(slidebox(2, 'Reaction and dock (Rev C)', ['GOx plus peroxidase reporter; reader measures color', 'Hood, carrier, two paths; baffle + pull grip', '11 parts modeled, 5 printable, 55 checks; fit PENDING']))
    S.append(Spacer(1, 0.08 * inch))
    S.append(slidebox(3, 'Controls first', ['Zero glucose; with vs without oxidase', 'Clear standards 3+ levels incl. zero', 'Rules fixed before decoding IDs']))
    S.append(PageBreak())
    S.append(slidebox(4, 'Deciding comparison (PLANNED)', ['Same validation samples score both methods', 'Clear vs colored incl. colored zero', 'Invalid runs counted with reasons']))
    S.append(Spacer(1, 0.08 * inch))
    S.append(slidebox(5, 'One failure we will show', ['Saturation or residue defeats both methods', 'Failure stays in the record', 'No saliva, no diagnosis, bench only']))
    S.append(Spacer(1, 0.08 * inch))
    S.append(slidebox(6, 'Limits and next step', ['Pending measures P1-P7; second batch', 'Saliva agreement out of scope', 'Question for judges: what would change your mind?']))
    S.append(PageBreak())
    S.append(P('8 &nbsp; References', sH1))
    S.append(P('Journal article.', sH2))
    S.append(P('1. Sashikala, S., et al. Salivary glucose estimation: A noninvasive method. Journal of International Oral Health, 2014. Reported an optical saliva glucose strip route using glucose oxidase chemistry with a detection limit near 0.24 mg per dL in the tested setup. Used only to establish that the recognition route is published; no saliva work is proposed here.', sBody))
    S.append(P('Manufacturer assay manual.', sH2))
    S.append(P('2. Thermo Fisher Scientific. Amplex Red Glucose/Glucose Oxidase Assay Kit manual (mp22189). Describes the coupled glucose oxidase and peroxidase reaction producing the optically read product. Bench protocol follows the mentor-approved kit actually used; this manual is background only.', sBody))
    S.append(P('Hardware datasheets.', sH2))
    S.append(P('3. Raspberry Pi Foundation. Raspberry Pi Pico datasheet (RP2040). 4. Adafruit Industries. TCS34725 color sensor breakout product page and guide (product 1334). Cited for the bench reader front end; drafts must confirm the exact unit used at the bench.', sBody))
    S.append(P('Competition and theme sources.', sH2))
    S.append(P('5. PCA TSA. High School Biotechnology Design event guide and rating form (2027/28 PDF, pp. 85-90). Defines portfolio order, caps, display rules, and scoring tiers used for this draft. 6. TSA. Competitions themes and problems page: Biosensors for Disease Detection theme. 7. Washington TSA. High school Biotechnology Design past-examples host page (2021 Nationals 3rd place reference). File bodies were not text-extractable; cited for structure practice only.', sBody))
    S.append(PageBreak())
    S.append(P('9 &nbsp; Resources and AI Reflection', sH1))
    S.append(P('Resources used.', sH2))
    res = [[H('Resource'), H('How it was used'), H('Status')],
        [C('Mentor-approved commercial glucose assay + non-human standards'), C('Planned bench chemistry; kit instructions govern'), CC('PENDING lot + batch')],
        [C('Lab reader + Rev C dock model'), C('Two-path readout concept; geometry checks only'), CC('PENDING fit + optics')],
        [C('School / library sources above'), C('Problem framing and comparator claims'), CC('Cited; recheck before submit')],
        [C('Team devices and printing'), C('Draft prep; no fabrication claimed'), CC('PENDING')]]
    S.append(ST(res, [2.2 * inch, 2.9 * inch, 1.9 * inch]))
    S.append(P('AI disclosure. This draft was prepared with an AI coding assistant (GPT-6 family workspace agent) for document drafting, rules research, and figure scaffolding. All experimental claims are marked PENDING because no bench runs exist; no AI sentence is presented as a measurement. Human verification still required: advisor confirmation of the current-year guide and AI clause, mentor approval of the assay, and bench capture of every PENDING cell. Session log lives in the team AI-LOG; the entry below summarizes the portfolio session.', sBody))
    ail = [[H('Session'), H('Inputs / outputs'), H('Verification')],
        [C('2026-11-28 portfolio draft'), C('Bench plan + Rev C notes in; this PDF draft out'), C('Advisor + mentor review PENDING')]]
    S.append(ST(ail, [1.6 * inch, 3.4 * inch, 2.0 * inch]))
    S.append(PageBreak())
    S.append(P('Official form insertion (placeholder -- form NOT obtained).', sH1))
    S.append(P('If the current-year guide issues an official Resources and AI Reflection form, the signed original replaces this page before submission. Nothing is signed yet. This placeholder preserves pagination so the section stays within the four-page cap.', sBody))
    box = Table([[Paragraph('<b>INSERT SIGNED OFFICIAL FORM HERE</b><br/><br/>Official Resources and AI Reflection form -- NOT OBTAINED.<br/>Do not submit with this placeholder page.', ParagraphStyle('ph', parent=sC, fontSize=10, leading=14, textColor=WARN))]], colWidths=[7.0 * inch])
    box.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1.5, WARN), ('TOPPADDING', (0, 0), (-1, -1), 24), ('BOTTOMPADDING', (0, 0), (-1, -1), 24), ('LEFTPADDING', (0, 0), (-1, -1), 18), ('RIGHTPADDING', (0, 0), (-1, -1), 18)]))
    S.append(box)
    S.append(Spacer(1, 0.12 * inch))
    S.append(P('Pre-submission checklist. Team ID and conference blanks filled. Current-year guide confirmed with advisor. Bench PENDING cells replaced with dated entries or the draft is withheld. Signed official form pasted over this placeholder. Viewer, interface, and engineering drawings verified as separate deliverables.', sBody))
    doc.build(S, onFirstPage=footer, onLaterPages=footer)
    return OUT
if __name__ == '__main__':
    print(build())
