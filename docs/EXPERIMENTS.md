# Dry optical bench experiment templates

Use teacher-supervised dry matte printed cards and the assigned device. This sheet applies to all seven reader designs. Each optical output concerns the card and instrument. The underlying recognition chemistry exists in the scientific dossiers.

## Common protocol and log

1. Print the supplied reference PDF-ready SVG at actual size and verify its 50 mm mark. Label each sheet and target. Start with stationary white and blank reads and inspect the dark channel, gain, saturation and detector distance.
2. Save an independent print batch for evaluation. Randomize the order of numbered reference cards for blinded testing. Move the carrier only after the paired dark/illuminated measurement is complete. Capture the named stations in order.
3. Record the same card across repeated reseats. For a disturbance study, change one variable at a time and return to a stable white reference each series. Record and retain failed reads.
4. Export CSV and the experiment log. Report number of accepted and withheld captures, repeatability, error relative to the card target, and what the experiment can support. Keep traceable bench results separate from simulation and published evidence.

| Run ID | Date and operator | Device/firmware version | Card / print batch | Zone order | Gain and integration | Condition | Raw/dark RGBC | Accepted/withheld | Note |
|---|---|---|---|---|---|---|---|---|---|

## Concept-specific studies

| Concept | Experiment | Controls | Primary outcome |
|---|---|---|---|
| GlucoTrace | Run three printed levels at two ordinary light conditions. Refit neither method from the held-out prints. | Same card reinsertions, white and black targets, lid open versus closed | Before/after normalization variance and ranking error |
| FerriScope | Read dry test and control bands. Repeat an absent-control card and card with a shifted stripe. | Blank, high background, single stripe, fixed aperture | Valid-control rate and repeatability by zone |
| NephroRatio | Index both printed signal zones and white. Independently vary the second spot, including weak contrast. | Matched common-mode offset, separate spot, weak denominator | Ratio error on references and invalid-denominator recall |
| LactaPatch | Keep the device fixture-mounted. Index numbered printed timepoint card sets at logged times. | Static control, deliberate offset, fixed sample timing | Lag estimate versus known dry-card sequence delay |
| TriageArray | Index CRP, PCT, blank and white on separate printed reference zones. | Discordant and single-zone patterns, missing blank, repeated seat | Independent zone error and missing-reference flags |
| HistaGuard | Capture a randomized sequence of numbered dry color cards, with known encoded times. | Constant-color ramp, high background, repeated and reversed order | Endpoint and slope error on optical proxy only |
| TearPrism | Read a centered feature and a known edge artifact across left, center, right and white. | Blank and white, duplicate prints, controlled 2 mm shift | Spatial resolution and repeated defect-detection performance |

Use a separate worksheet for physical observations. List each fixture, card orientation, pass/fail rule and excluded observation. Log the definition and application of any score before opening held-out readings. For data and model evaluation, group measurements by card print sheet, device and session wherever repeated data could leak across splits. Quantify the same target and units for the conventional and fitted models. Avoid pooling different profiles, exposure presets or sensor revisions in a single calibration.

### Evidence classifications

- **Published evidence:** documented studies of actual recognition or independent technologies.
- **Engineering proposal:** design, budget, protocol and checkable assumptions.
- **Simulated result:** mathematical signals and synthetic datasets, including supplied firmware demo logs.
- **Physically measured result:** actual Pico dry-reference observation with original file, hardware details and experimental conditions.
