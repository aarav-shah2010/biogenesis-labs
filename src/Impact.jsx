import {BookOpen,FlaskConical,HeartPulse,Lightbulb,Trophy} from 'lucide-react';
import legacy from '../data/healthcare-legacy.json';
import fresh from '../data/healthcare-new-ideas.json';
import winners from '../data/tsa-winning-work.json';
import {concepts} from './content';
import {Evidence,Table} from './widgets';

const EXTRA_NAMES = {'ratiolock':'RatioLock','false-twins':'False Twins','nightshift':'Night Shift','strip-detective':'Strip Detective','conflicting-evidence':'Conflicting Evidence','sugarbloom':'SugarBloom','aerobranch':'AeroBranch','saltgrid':'SaltGrid','pulsemotion':'PulseMotion'};
const nameOf = (id) => concepts.find((c) => c.id === id)?.name ?? EXTRA_NAMES[id] ?? id;
const ORDER = ['glucotrace','ferriscope','nephroratio','lactapatch','triagearray','histaguard','tearprism','ratiolock','false-twins','nightshift','strip-detective','conflicting-evidence','sugarbloom'];
const KEEP = ['glucotrace','ferriscope','nephroratio','triagearray','tearprism','ratiolock','false-twins','nightshift','strip-detective','conflicting-evidence'];
const WEAK = ['lactapatch','histaguard','sugarbloom'];

function Sources({items}) {
  if (!items?.length) return null;
  return <p className="caption">Sources: {items.map((s, i) => <span key={s.url}>[<a href={s.url} target="_blank" rel="noreferrer">{i + 1}</a>] {s.label}{i < items.length - 1 ? '; ' : ''}</span>)}</p>;
}

function LegacyCard({id}) {
  const e = legacy[id];
  if (!e) return null;
  return <article className="panel detail-card" id={`impact-${id}`}>
    <h3>{nameOf(id)}</h3>
    <p><strong>Who it helps learn:</strong> {e.user}</p>
    <p><strong>Healthcare problem behind it:</strong> {e.problem}</p>
    <p><strong>What the table demo teaches:</strong> {e.impact}</p>
    <p><strong>Real-world comparator:</strong> {e.prior}</p>
    <p><strong>What is different here:</strong> {e.difference}</p>
    <p><strong>Decisive school test:</strong> {e.school}</p>
    <p className="caption"><strong>Team call:</strong> {e.verdict}</p>
    <Sources items={e.sources} />
  </article>;
}

function FreshCard({idea}) {
  return <article className="panel detail-card" id={`impact-${idea.id}`}>
    <h3>{idea.name} · {idea.tagline}</h3>
    <p><strong>Who it helps learn:</strong> {idea.user}</p>
    <p><strong>Healthcare problem behind it:</strong> {idea.problem}</p>
    <p><strong>How the demo works (dry only):</strong> {idea.mechanism}</p>
    <p><strong>What the table demo teaches:</strong> {idea.impact}</p>
    <p><strong>Real-world comparator:</strong> {idea.prior}</p>
    <p><strong>What is different here:</strong> {idea.difference}</p>
    <p><strong>Judge moment:</strong> {idea.exhibit}</p>
    <p><strong>Decisive school test:</strong> {idea.test}</p>
    <p><strong>Limit:</strong> {idea.limit}</p>
    <p className="caption"><strong>Team call:</strong> {idea.verdict}</p>
    <Sources items={idea.sources} />
  </article>;
}

export default function Impact() {
  return <>
    <section className="panel text-panel recommendation judge-pick">
      <div className="eyebrow"><HeartPulse size={17}/> Healthcare impact, stated plainly</div>
      <h2>Every demo teaches one decision clinicians already worry about</h2>
      <p>Each exhibit below is a dry, inert classroom model. It measures printed cards, sealed standards, or a sealed phantom. It never touches a person, never uses a body sample, and never diagnoses or monitors anyone. The healthcare value is the reasoning it rehearses: when to trust a number, when a control invalidates it, when a second channel changes the answer, and when the honest result is a repeat instead of a report.</p>
      <p className="caption">Educational models only. Disease relevance comes from cited literature. All bench claims below still need teacher-supervised dry runs.</p>
    </section>

    <section className="section-intro"><h2>What past placed entries show</h2><p>Washington TSA hosts past Biotechnology Design examples, including a public 2021 Nationals 3rd place site and listed 2024 and 2026 state files. The file bodies were not text-extractable in this review, so their topics and data are unknown. The pattern below comes from the event rubric and the observable structure, not from judge notes.</p><a className="text-link" href="https://www.washingtontsa.org/high-school-events/biotechnology-design" target="_blank" rel="noreferrer"><BookOpen size={16}/> Past-example host page</a></section>
    <div className="cards block">{winners.practices.map((p) => <article className="panel detail-card" key={p.title}><h3>{p.title}</h3><p>{p.description}</p></article>)}</div>
    <section className="block"><Table head={['Rubric block','Points','What it rewards']} rows={[
      ['Display', '80', 'One disease-linked use, readable without the team, with a working interaction and a zero-power fallback'],
      ['Portfolio', '60', 'Research, design choices, testing with controls and failures, impacts, references, AI reflection'],
      ['Semifinal', '60', 'Two representatives explain the mechanism, the evidence, and what would change the conclusion'],
    ]}/><p className="caption">Rating form: <a href={winners.rubric.url} target="_blank" rel="noreferrer">2027 and 2028 Biotechnology Design PDF</a>. {winners.limitation}</p></section>

    <section className="section-intro"><div className="eyebrow"><Trophy size={17}/> Earlier design comparisons</div><h2>Direct disease link first, then the decision the judge can test</h2><p>The NephroRatio and RatioLock pair has the most direct screening logic: two kidney markers, one ratio, and a declared moment to withhold. GlucoTrace and Night Shift are the safest to finish because the disease link is direct and the optics are simplest. TearPrism and False Twins are the most visually distinctive but carry alignment risk. TriageArray and Conflicting Evidence give the deepest interview discussion but must never imply infection classification. LactaPatch, HistaGuard, and SugarBloom stay as supporting lessons because their disease fit is exploratory or indirect.</p></section>
    <section className="block"><Table head={['Concept','Healthcare decision rehearsed','Team call']} rows={ORDER.map((id) => [nameOf(id), legacy[id]?.impact?.split('.')[0] + '.', legacy[id]?.verdict?.split('.')[0] + '.'])}/></section>

    <section className="section-intro"><h2>Keepers: every buildable idea, updated for healthcare impact</h2><p>Each card keeps the same dry Pico plus TCS34725 reader where it applies, states the real comparator, and names the test that would earn the claim.</p></section>
    <div className="cards block">{KEEP.map((id) => <LegacyCard key={id} id={id} />)}</div>

    <section className="section-intro"><h2>Weaker fits for this theme, kept as lessons</h2><p>These demos still teach real measurement reasoning, but their path to the Biosensors for Disease Detection topic is indirect. Build them only after the primary entry repeats.</p></section>
    <div className="cards block">{WEAK.map((id) => <LegacyCard key={id} id={id} />)}</div>

    <section className="section-intro"><div className="eyebrow"><Lightbulb size={17}/> Three new creative builds</div><h2>Different bodies, different physics, same dry-only rule</h2><p>Each new idea uses a different form factor and a different clinical question, with sealed standards and no human contact. They expand the portfolio beyond optical cards while keeping the same evidence standard: blind inserts, separate builds or batches, a simple baseline to beat, and one labeled failure.</p></section>
    <div className="cards block">{fresh.map((idea) => <FreshCard key={idea.id} idea={idea} />)}</div>

    <section className="panel text-panel block">
      <div className="eyebrow"><FlaskConical size={17}/> What to build first</div>
      <h3>A finishable path that keeps the healthcare story intact</h3>
      <p>Prove the two-channel kidney reader on separately printed dry batches before committing the display. If both channels repeat and the guard keeps ordinary pairs while catching weak ones, enter RatioLock and keep the plain ratio as the baseline. If the second channel wobbles, enter Night Shift on the glucose reader and keep the lighting-disturbance comparison. Keep False Twins as the visual backup only once the tray registers consistently. Every other idea stays in the studio as a rehearsed alternative with its decisive test still open.</p>
      <p className="caption">No entry can guarantee a win. The field, the judges, and the bench results decide. What improves the odds is one direct disease link, one testable engineering decision, blinded dry repeats with failures shown, and a display the judges can run without the team.</p>
      <div className="hero-actions"><a className="button primary" href="#/competition/nephroratio/case">Open the lead judging case</a><a className="button secondary" href="/docs/HEALTHCARE-IMPACT.md" download>Download healthcare impact guide</a></div>
    </section>
    <section className="section-intro"><h2>Evidence guide</h2></section>
    <p><Evidence kind="published"/> Cited biomedical literature for disease relevance and comparator context. <Evidence/> Proposed dry exhibits and digitally checked geometry. <Evidence kind="simulated"/> Twins and synthetic model runs. <Evidence kind="measured"/> Only bench captures with recorded provenance, still pending.</p>
  </>;
}
