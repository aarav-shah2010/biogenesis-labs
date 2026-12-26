export const criteria = [
  { key:'science', name:'Scientific credibility', weight:15, guidance:'Biomarker relevance and maturity of the recognition evidence' },
  { key:'originality', name:'Originality', weight:15, guidance:'Specific proposed advance over documented comparators' },
  { key:'feasibility', name:'Physical feasibility', weight:15, guidance:'Ability to fabricate and measure with school resources' },
  { key:'theme', name:'TSA theme alignment', weight:15, guidance:'Clarity of the link to disease detection or monitoring' },
  { key:'demo', name:'Demonstration quality', weight:10, guidance:'A repeatable and legible judge interaction' },
  { key:'impact', name:'Health and social impact', weight:10, guidance:'Possible benefit and accessibility if validated' },
  { key:'ai', name:'Meaningful AI', weight:10, guidance:'A defensible model task with a fair baseline' },
  { key:'cost', name:'Development cost', weight:5, guidance:'Affordability of the surrogate demonstrator' },
  { key:'time', name:'Development timeline', weight:5, guidance:'Likelihood of finishing within the planning window' },
];
export const defaults = Object.fromEntries(criteria.map(x => [x.key,x.weight]));
export const initialConstraints = {budget:250, weeks:8, electronics:2, programming:2, cad:2, supervised:true};
export const skills = ['None yet','Beginner','Intermediate','Experienced'];
export const identity = [
  { id:'glucotrace', name:'GlucoTrace', label:'Metabolic monitoring', method:'Enzyme optics', hue:'#7cf5da', summary:'A reference-normalized reader for a glucose-sensitive color reaction.', task:'Compensate for optical drift and temperature', ratings:[95,77,94,96,91,81,92,97,95], needs:[1,1,1], gate:true, gateNote:'Mature recognition evidence and an accessible dry-reference demonstration. A school-approved kit could extend it to analytical proof.', tradeoff:'Easiest path to a real signal and a baseline comparison. Judges will want to see what the reference channel adds.' },
  { id:'ferriscope', name:'FerriScope', label:'Iron status research', method:'Antibody optics', hue:'#f1b983', summary:'A controlled-light optical reader for ferritin strips and readable control lines.', task:'Flag poor-quality strip reads', ratings:[90,78,86,90,86,87,78,90,88], needs:[1,1,1], gate:true, gateNote:'Verified immunoassay recognition and a safe printed-strip pathway. The demonstration is reader-level.', tradeoff:'Easy to explain and test with printed references. Different strip lots and inflammation complicate transfer.' },
  { id:'nephroratio', name:'NephroRatio', label:'Kidney health research', method:'Paired optical channels', hue:'#a5adff', summary:'A two-channel optical reader that can withhold unreliable ratios.', task:'Detect unreliable paired readings', ratings:[97,86,83,96,91,94,84,88,82], needs:[2,2,2], gate:true, gateNote:'Paired surrogate references can demonstrate denominator failure and abstention; real assays need separate validation.', tradeoff:'Strongest biomarker interpretation and an engaging ratio demonstration. Adds a second calibration and error propagation.' },
  { id:'lactapatch', name:'LactaPatch', label:'Wearable sensing research', method:'Enzyme optics', hue:'#85d5ff', summary:'A fixture-mounted wearable form for exploring delayed sweat-lactate signals.', task:'Estimate lag and identify unstable readings', ratings:[79,83,76,66,88,68,80,83,78], needs:[2,2,2], gate:true, gateNote:'Benchtop-only wearable design; disease relevance is exploratory and receives a lower theme score.', tradeoff:'A memorable wearable demonstration. Sweat lactate cannot establish blood lactate or a disease state.' },
  { id:'triagearray', name:'TriageArray', label:'Inflammation research', method:'Multiplex antibody optics', hue:'#f39d98', summary:'An optical array for examining analyte disagreement and control failures.', task:'Fuse quality signals across multiple read zones', ratings:[87,82,71,84,86,83,89,78,73], needs:[2,2,2], gate:true, gateNote:'Human host biomarkers and independent inert channels support a safe analytical readout demonstrator.', tradeoff:'Useful test bed for multi-channel quality fusion. A paired panel cannot establish infection or support triage decisions.' },
  { id:'histaguard', name:'HistaGuard', label:'Foodborne illness prevention', method:'Enzyme optics', hue:'#f1d984', summary:'A sealed-reference reader for the optical principle behind histamine measurement.', task:'Screen optical readings for matrix interference', ratings:[87,76,87,70,81,83,77,92,86], needs:[1,1,1], gate:true, gateNote:'Inert optical standards support the reader demonstration without fish, allergens, or unknown food samples.', tradeoff:'Strong food-safety link and accessible build. Its hazard-screening application is a less direct fit to the TSA disease-monitoring wording.' },
  { id:'tearprism', name:'TearPrism', label:'Ocular surface research', method:'Spatial antibody optics', hue:'#caa7f4', summary:'An optical reader for spatially separating assay signal from background and artifacts.', task:'Reject spatial artifacts and unstable reads', ratings:[88,96,62,87,97,78,93,74,62], needs:[3,3,2], gate:true, gateNote:'An inert patterned slide demonstrates one meaningful subsystem; the full analytical proposal has several unresolved dependencies.', tradeoff:'Most visually distinctive and original integration. Requires repeatable spatial alignment and independent assay-level evidence.' },
];
export function rankConcepts(concepts, weights, constraints) {
  const total = criteria.reduce((sum,c) => sum + (Number(weights[c.key]) || 0), 0);
  return concepts.map(concept => {
    const score = total ? criteria.reduce((sum,c,i) => sum + concept.ratings[i] * (Number(weights[c.key]) || 0), 0) / total : null;
    const holds = [];
    const cautions = [];
    if (!concept.gate) holds.push(concept.gateNote);
    const [low, high] = concept.hardware.cost;
    const [minWeeks, maxWeeks] = concept.hardware.weeks;
    if (low > constraints.budget) holds.push('Estimated minimum budget exceeds the limit');
    else if (high > constraints.budget) cautions.push('Upper cost estimate exceeds the limit');
    if (minWeeks > constraints.weeks) holds.push('Minimum estimated schedule exceeds the window');
    else if (maxWeeks > constraints.weeks) cautions.push('Upper schedule estimate exceeds the window');
    ['electronics', 'programming', 'cad'].forEach((skill,i) => {
      if (constraints[skill] < concept.needs[i]) holds.push(`${skill.toUpperCase() === 'CAD' ? 'CAD' : skill[0].toUpperCase()+skill.slice(1)} support needed`);
    });
    if (!constraints.supervised) holds.push('Teacher supervision needed for physical work');
    return {concept, score, holds, cautions};
  }).sort((a,b) => Number(!!a.holds.length)-Number(!!b.holds.length) || (b.score ?? 0)-(a.score ?? 0));
}
