# Critical engineering review

**Scope · November 28, 2026.** The studio delivers seven engineering candidates and a supervised dry-reference demonstrator for each. Clinical recognition lives in the literature and engineering proposal. The supplied outputs contain simulated and digital validation evidence. Fabrication and bench measurement are still pending.

## Review panel

| Perspective | Finding | Required evidence before a stronger claim |
|---|---|---|
| Biomedical research | The proposed biological recognition paths use enzymes and/or binding reagents. Some published comparators use entirely different electronics or transduction. The student-readout platform measures printed reflectance. | A separately approved analytical study with a suitable recognition element, independent standards, cross-reactivity and reproducibility evidence. |
| Hardware engineering | One Pico and optical breakout simplify procurement. The seven builds differ in card alignment, required observations, geometry and fixtures. The dominant physical unknowns are board/headroom fit, wire and connector clearance, aperture/LED reflection geometry and repeatability. | Print one clearance coupon and one reader. Check the Pico and breakout envelopes, screw engagement, cable exit, scanner spot size, read index repeatability and optical leakage before fabrication expands. |
| Machine learning | All seven starters run on generated features and report matched conventional, constant and ridge comparisons under held-out groups and a defined synthetic shift. The simulator's reference correction uses its known disturbance inputs. | Collect properly labeled hardware data in independent dry-card lots and sessions. Compare against the simplest calibrated rule under blinded evaluation. A software gain alone has no biomarker or clinical meaning. |
| TSA judging | GlucoTrace has the clearest path to a reproducible demo and direct topic fit. NephroRatio makes the uncertainty story stronger while increasing the calibration burden. A loss of points is likely if a student presents an optical surrogate as biological evidence or omits the impact and limitations. | Rehearse the whole pathway, show one traceable bench result and one invalid result, verify current rules with the advisor and document the work students themselves performed. |

## Concept claims and validation gates

| Candidate | Main remaining risk | First acceptance test |
|---|---|---|
| GlucoTrace | The same detector can still observe different gains across card reseats. | Use a separately printed test sheet. Compare repeatability of raw versus white-normalized reads at each level. |
| FerriScope | The optical footprint may average a narrow band with the surrounding background. | Vary the defined stripe width and offset. Confirm a true missing-control pattern fails a declared contrast gate. |
| NephroRatio | Small denominator signals create unstable ratios and amplify alignment error. | Blind a two-zone combination matrix and report rejected ratios alongside each underlying reading. |
| LactaPatch | Timing or card movement could masquerade as a delayed biochemical response. | Add a fixed dry timing sequence and characterize position-only noise. Keep the reader mounted on the bench. |
| TriageArray | Coupled illumination and accidental lane misidentification can bias both outputs. | Read single-zone, blank and discordant cards. Detect swapped order with recorded station IDs. |
| HistaGuard | Numbered printed ramps do not demonstrate enzyme selectivity or food-safety detection. | Compare optical endpoint and step-slope error on dry sequences. Prioritize other concepts for direct disease-detection alignment. |
| TearPrism | One moving detector may have too wide a field of view to distinguish edge from center. | Inspect registration with dry asymmetric controls. Measure spatial overlap and gather repeated shift cases. |

## Checks and limits

- Seven instrument assemblies and two full-size exhibit assemblies export genuinely into GLB and STEP. The seven instruments also include 43 printable parts with individual STL and STEP, engineering drawings, dry references and print manifests.
- The exporter checks valid B-rep solids, self-interference in the analytic geometry, individual and assembly STEP round trips, GLB component identities and scale, STL closure and winding, edge incidence, print-bed envelope and positive-volume collisions. The meshed designs derive from the same shapes. Independent triangle self-intersection auditing, full mechanism motion/cable simulation and physical fit remain open.
- The browser suite covers all seven dossiers, nine assembly views, simulation and model boundary guards, local downloads, mock judging, ranking and mobile layout. File capture/replay and the USB serial code path with a simulated port have software checks. The real Pico, optical sensor and connector remain physically untested.
- Each of the seven standalone ML archives was unzipped, trained and used for inference. HistaGuard’s conventional classifier and ridge tied at 0.667 ordinary held-out accuracy in the synthetic run. Use evidence from a real experiment before claiming a benefit from ML.
- The exhibits measure 704 × 347 × 1120 mm including the modeled portfolio. National guide data was checked against the public indexed event pages. The full serving PDF, exact event power/formatting text and current local variations require advisor confirmation. The exhibit always has a no-power path.

## Near-term build order

Select GlucoTrace if the team needs an economical first physical reader. Use a teacher-supervised print and low-voltage bench setup, fit the actual hardware, and record dry reference trials. Re-evaluate NephroRatio if two independent read zones test cleanly. Put the method, controls, evidence boundary and uncertainty on the table.
