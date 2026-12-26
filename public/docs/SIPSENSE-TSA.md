# SipSense · A needle-free glucose biosensor experiment

**Question**  
Does tracking a matched reference well improve optical glucose measurement when sample background changes during the assay?

**TSA theme**  
Glucose is measured in diabetes monitoring. SipSense explores the analytical step for a possible saliva-based test. Glucose oxidase recognizes and reacts with glucose. The resulting peroxide drives a peroxidase reporter that changes color. The optical reader measures that biochemical signal. Published researchers have already reported saliva glucose sensors. Our contribution is a paired-well readout and a direct test of whether it helps.

## Build and compare

Start with a mentor-approved commercial glucose assay, manufacturer-provided or compatible non-human glucose standards, matched wells, and a lab reader. Confirm the chosen assay supports the intended reading mode and that the glucose range can be resolved on that reader. Use the lab's kit instructions and materials. A lab reader establishes the chemistry first.

The dock models a carrier, two wells, and two optical paths. Check the bridge clearance, optical crosstalk, light exclusion, and the two pathways' response to the same reference before mounting a specific detector. Use compatible commercial sample-contact wells. Record instrument, optical units, timing, assay lot, and preparation batch. If the dock supplies reflectance counts, establish an absorbance-equivalent calibration for its geometry before using the web worksheet. The worksheet expects absorbance changes.

## Evidence to collect

| Control or challenge | What it establishes |
|---|---|
| Zero glucose with enzyme | Background of the full assay |
| Known glucose with and without glucose oxidase | Dependence on the recognition enzyme |
| Clear standards spanning three or more levels including zero | Separate calibration curves for both readout methods |
| Independently prepared validation samples | Prediction error on samples excluded from calibration |
| Matched clear and colored standards, including a colored zero | Whether subtracting reference change helps when optical background varies |
| Replicates from another preparation batch | Repeatability and separation between calibration and validation |

Use active end minus active start as the baseline signal. For the paired method, subtract the reference well's end-minus-start change from that baseline signal. Fit each method using the same clear calibration samples. Score both against the same independently prepared validation samples, broken down by condition. Set the read interval and rules for invalid runs before decoding the sample IDs. Keep the numbers of excluded runs and their reasons in the log. The site's simulated CSV is a software check. Use your own recorded measurements for the portfolio.

A static tint may cancel in both methods. A time-varying background can make their performance differ. Color can also disrupt the assay or saturate the reader, so show any events where neither method helps. A glucose-containing residue changes the glucose in the sample and can survive reference correction.

## Exhibit

Lead with a cutaway and one reaction diagram. Put the enzyme-present and enzyme-absent measurements next to each other. Show a paired error plot for the held-out challenge, with the count and reasons for invalid readings. Keep the raw readings and calibration curves in the portfolio. Use appropriate printed results or recorded evidence at the exhibit and confirm venue rules with your chapter advisor.

This experiment can establish analytical response in the tested non-human standards. It leaves performance in saliva, agreement with blood glucose, and patient use open.

- [Washington TSA theme and examples](https://www.washingtontsa.org/high-school-events/biotechnology-design)
- [National event guide](https://www.pca-tsa.org/HS/HS%20-%20Biotechnology%20Design.pdf)
- [Published optical saliva glucose strip](https://pubmed.ncbi.nlm.nih.gov/25282078/)
- [Manufacturer glucose oxidase and peroxidase assay documentation](https://tools.thermofisher.com/content/sfs/manuals/mp22189.pdf)
