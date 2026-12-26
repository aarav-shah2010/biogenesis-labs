import {benchIdeas} from './bench-ideas.mjs';

export const modeledIdeas = [
  {
    id: 'afterdark',
    name: 'AfterDark',
    sample: 'Saliva',
    rank: 'Lead TSA build',
    hue: '#c5abff',
    headline: 'The hormone that should fall at night.',
    pitch: 'A rotating reader for late-night salivary cortisol. Turn the dial to read a reference and two assay wells, then see whether the two results actually came from separate nights.',
    why: 'Cortisol normally falls late in the day. In Cushing syndrome, that nighttime low can be lost. Clinicians already use repeated late-night saliva measurements as one way to investigate suspected cases.',
    pathway: ['For a bench build, use prepared cortisol standards and controls in a commercial competitive immunoassay.',
      'Cortisol in the sample competes with an enzyme-labeled cortisol tracer for antibody binding. With this assay format, more cortisol leaves less bound tracer and a weaker color signal.',
      'A fixed LED and detector read each completed well at the kit’s specified optical band. The reader separately checks whether two specimen records came from distinct nights.'],
    edge: 'The assay already exists. Build an indexed three-position carousel that brings each well into the same optical path. Test whether the indexing reduces reader variation and whether the software catches duplicate-night records.',
    build: 'Use a salivary cortisol ELISA with its supplied standards and a lab plate reader first. Print the carousel and test repeatable positioning with dry inserts. Match the detector and optics to the kit geometry before comparing completed standards against the plate reader. The printed rotor holds dry models or compatible commercial wells.',
    judge: 'Turn the dial and watch the colors swap. The paler completed well can contain more cortisol. Scan two mock records from the same night and watch the pair get flagged even when both optical reads are usable.',
    metric: 'Compare optical repeatability with and without indexing, then compare estimates for blinded standards against the lab reader. Track missed duplicate-night records and incorrectly rejected pairs separately.',
    limit: 'This is an assay reader and record-check prototype. A tested pair, even with real cortisol measurements, would still need clinical interpretation. The carousel has no clinical cutoff or patient-use validation.',
    challenge: ['Two different nights', 'Same night twice'],
    demo: [
      {raw: 72, background: 38, checked: 1, status: 'Pair accepted for review · simulated'},
      {raw: 72, background: 38, checked: null, status: 'Pair flagged · both records are from the same night'},
    ],
    sources: [
      ['Endocrine Society guideline on repeat late-night saliva testing', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2386281/'],
      ['Salimetrics competitive cortisol immunoassay and optical readout', 'https://salimetrics.com/analyte/salivary-cortisol/'],
    ],
  },
  {
    id: 'sipsense',
    name: 'SipSense',
    sample: 'Saliva',
    rank: 'Diabetes research',
    hue: '#8af1ce',
    headline: 'Can saliva reveal a glucose signal?',
    pitch: 'A two-zone enzyme biosensor for glucose in a saliva-like sample. One zone makes a signal from glucose. Its matched reference shows how much of the optical change came from the sample itself.',
    why: 'The long-term goal is to make glucose checks easier for people who avoid finger pricks. Saliva is easy to collect, but food residue and naturally low glucose levels make the reading hard to trust.',
    pathway: ['Split one sample into an active well and a matched reference well. The reference gets the same sample and reporter chemistry without glucose oxidase.', 'Glucose oxidase uses glucose and oxygen to produce hydrogen peroxide. Peroxidase uses that peroxide to turn a reporter into a colored product.', 'Record the change in both wells over the same fixed interval. Subtract the reference change from the active change, then use a calibration curve to estimate glucose.'],
    edge: 'The paired reader follows the reaction over time in both wells. Initial readings already account for constant color. The reference tests whether tracking changes in background during the reaction improves accuracy beyond that simpler baseline.',
    build: 'First prove glucose-dependent color with your mentor using a commercial glucose assay, its non-human standards, and a lab absorbance reader. Then repeat the comparison using matched optical paths in the dock. The printed paddle is a holder for compatible assay wells.',
    judge: 'Show the same glucose standard with the enzyme present and absent. Then reveal a blinded set with a changing optical background and compare error with and without the matched reference. Include a condition where the correction fails.',
    metric: 'Compare mean absolute error on the same held-out clear and colored samples. Keep the zero standard, failed runs, and repeatability visible. Glucose from food residue is still glucose, and a reference cannot undo a change in the enzyme reaction.',
    limit: 'Measuring glucose in saliva does not establish blood-glucose accuracy. A finger-prick replacement would require paired clinical validation across people, meals and glucose ranges.',
    challenge: ['Stable background', 'Changing background'],
    demo: [
      {raw: 32, background: 0, checked: 32, status: 'Optical index 32 · simulated'},
      {raw: 56, background: 24, checked: 32, status: 'Optical index 32 · simulated'},
    ],
    sources: [
      ['Published electrochemical saliva glucose biosensor (same recognition enzyme, different readout)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4810402/'],
      ['Published optical paper-strip saliva glucose biosensor', 'https://pubmed.ncbi.nlm.nih.gov/25282078/'],
      ['Commercial glucose oxidase/peroxidase assay documentation', 'https://tools.thermofisher.com/content/sfs/manuals/mp22189.pdf'],
      ['Saliva glucose sensor development and timing study', 'https://pubmed.ncbi.nlm.nih.gov/28627257/'],
      ['FDA communication on needle-free glucose claims by watches and rings', 'https://www.fda.gov/medical-devices/safety-communications/do-not-use-smartwatches-or-smart-rings-measure-blood-glucose-levels-fda-safety-communication'],
    ],
  },
  {
    id: 'tearscan',
    name: 'TearScan',
    sample: 'Tears',
    rank: 'Dry-eye assessment',
    hue: '#c6b2ff',
    headline: 'One tear. Two look-alike signals.',
    pitch: 'An imaging dock reads the full width of a tear test strip to catch smears that can look like faint bands.',
    why: 'Eye-care practices already have a tear test for MMP-9, a marker associated with inflammation. A reader that catches damaged or uneven strips could give staff a clearer reason to repeat an ambiguous test.',
    pathway: ['The sample flows along the membrane in a tear-test cassette.', 'A labeled antibody binds MMP-9. A second antibody captures that complex at the test line, concentrating labeled particles into a visible band.', 'A camera measures band shape and the control line. A missing control invalidates the run, while uneven test-line shape triggers review.'],
    edge: 'Camera readers and line checks already exist. Test one narrower contribution: how much does a full-width consistency check improve rejection of localized artifacts versus a centerline read?',
    build: 'Print a camera tower and sliding cassette tray. Lock exposure and focus and compare centerline scoring with full-width band profiling. A mentor can assess compatibility with an existing assay and manufacturer control materials.',
    judge: 'Insert two strips whose center pixels look equally dark. One has a band across the full strip and one has a narrow mark. Show the spatial profile and the resulting review flag.',
    metric: 'Report artifacts incorrectly scored as valid and clean faint bands incorrectly rejected on unseen patterns. Keep all errors in the results.',
    limit: 'MMP-9 indicates inflammation and does not identify the cause. A validated tear assay and clinical comparison would still be required to support a patient-care claim.',
    challenge: ['Full-width band', 'Small dark smear'],
    demo: [
      {raw: 58, background: 91, checked: 58, status: 'Band consistent across strip · simulated'},
      {raw: 58, background: 23, checked: null, status: 'Flagged for review · localized mark'},
    ],
    sources: [
      ['FDA decision summary for InflammaDry and its controls', 'https://www.accessdata.fda.gov/cdrh_docs/pdf13/K132066.pdf'],
      ['Published camera-based lateral-flow reader study', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6263405/'],
      ['Published optical normalization study for lateral-flow assays', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9161384/'],
    ],
  },
];

export const needleFree = [...modeledIdeas, ...benchIdeas];

export const getNeedleFree = id => needleFree.find(idea => idea.id === id);
