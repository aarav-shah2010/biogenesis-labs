import {useRef,useState} from 'react';
import {Download} from 'lucide-react';
import {Table} from './widgets';
import {benchTemplate,compareBench,exampleBench,parseBench} from './sipsenseBench.mjs';

const number = value => value.toFixed(3);

function resultsHref(pairs,example) {
  const rows = pairs.map(row=>[
    example?'simulated':'imported',row.id,row.condition,row.known,row.activeEstimate,row.correctedEstimate,
    Math.abs(row.activeEstimate-row.known),Math.abs(row.correctedEstimate-row.known),
  ].join(','));
  const header = 'provenance,sample_id,condition,known_mg_dl,enzyme_only_mg_dl,paired_mg_dl,enzyme_only_abs_error,paired_abs_error';
  return `data:text/csv;charset=utf-8,${encodeURIComponent([header,...rows].join('\n')+'\n')}`;
}

export default function SipSenseBench() {
  const [result, setResult] = useState(null);
  const [example, setExample] = useState(false);
  const [error, setError] = useState('');
  const readSequence = useRef(0);

  function analyze(csv, isExample) {
    try {
      setResult(compareBench(parseBench(csv)));
      setExample(isExample);
      setError('');
    } catch (problem) {
      setResult(null);
      setError(problem.message);
    }
  }

  async function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const sequence = ++readSequence.current;
    setResult(null);
    try {
      if (file.size > 250_000) throw new Error('Use a CSV under 250 KB.');
      const csv = await file.text();
      if (sequence === readSequence.current) analyze(csv, false);
    } catch (problem) {
      if (sequence === readSequence.current) setError(problem.message);
    }
  }

  return <section className="panel text-panel needle-section" aria-labelledby="bench-heading">
    <h2 id="bench-heading">Compare both readers on the same samples</h2>
    <p>Import start and end absorbance values for the enzyme and reference wells. The tool fits both methods using clear calibration standards, then scores each on the same validation samples. Only enter non-human standard measurements. CSVs are processed in this browser.</p>
    <div className="hero-actions bench-actions">
      <a className="button secondary" href={`data:text/csv;charset=utf-8,${encodeURIComponent(benchTemplate)}`} download="sipsense-bench-template.csv"><Download size={17}/> CSV template</a>
      <button type="button" className="button secondary" onClick={()=>{readSequence.current++;analyze(exampleBench,true);}}>Try simulated data</button>
      <label className="select-field"><span>Import bench CSV</span><input type="file" accept=".csv,text/csv" onChange={importFile}/></label>
    </div>
    <details className="block"><summary>What goes in the CSV?</summary><p>Give each pair a unique sample ID. Use <code>calibration</code> for known clear standards, including zero, and <code>validation</code> for independently prepared samples. Mark each sample <code>clear</code> or <code>colored</code>. Enter known glucose in mg/dL followed by active start, active end, reference start and reference end in absorbance units. Record out-of-spec runs in the bench log and report their count alongside the results.</p></details>
    {error&&<p className="status-band caution block" role="alert">{error}</p>}
    {result&&<div className="block" aria-live="polite">
      <p className="caption">{example?'Simulated data · software walkthrough':'Imported bench CSV · provenance supplied by the team'} · {result.calibrationCount} calibration pairs · {result.pairs.length} validation pairs</p>
      <h3>Mean absolute error in mg/dL</h3>
      <Table head={['Validation condition','Pairs','Enzyme only','Enzyme minus reference']} rows={result.groups.map(group=>[group.condition,group.count,number(group.active),number(group.corrected)])}/>
      <p className="block"><a className="button secondary" href={resultsHref(result.pairs,example)} download={example?"sipsense-simulated-results.csv":"sipsense-bench-results.csv"}><Download size={16}/> Export validation results</a></p>
      <details className="block"><summary>See individual estimates</summary>
        <p className="caption">Estimates outside the tested range of 0–{result.max} mg/dL are shown as extrapolated and included in the error calculation.</p>
        <Table head={['Sample ID','Known mg/dL','Enzyme only','Enzyme minus reference']} rows={result.pairs.map(row=>[row.id,row.known,...[row.activeEstimate,row.correctedEstimate].map(value=>number(value)+(value<0||value>result.max?' · extrapolated':''))])}/>
      </details>
    </div>}
  </section>;
}
