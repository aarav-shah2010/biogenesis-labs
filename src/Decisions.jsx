import {useMemo} from 'react';
import {Award,CheckCircle2,GitCompareArrows,RotateCcw,Scale} from 'lucide-react';
import {criteria,defaults,initialConstraints,rankConcepts,skills} from '../data/assessment.mjs';
import {concepts,costLabel,weeksLabel} from './content';
import {Intro,Table,useStored} from './widgets';

const base=rankConcepts(concepts,defaults,initialConstraints);
const by=id=>base.find(r=>r.concept.id===id);
const marks=[
  ['Best overall',base.find(r=>!r.holds.length)?.concept.id??'glucotrace','Highest eligible weighted score at the default settings.'],
  ['Best budget','glucotrace','One optical station with the fewest specialized requirements.'],
  ['Most scientifically compelling','nephroratio','Two documented kidney-health markers and a meaningful denominator guard.'],
  ['Most visually impressive','tearprism','Indexed spatial readout and visible read-zone motion.'],
  ['Strongest AI research','glucotrace','One controlled disturbance study with a credible conventional baseline and measurable error.'],
  ['Most feasible build','glucotrace','Dry-reference insert, single detector and a straightforward bench protocol.'],
  ['Highest risk and potential','tearprism','Spatial artifact separation with greater alignment and assay-validation demands.'],
];

function Scatter({results,budget}) {
  const left=63,right=535,top=30,bottom=235;
  const max=Math.max(250,budget,...results.map(r=>r.concept.hardware.cost[1]));
  const x=v=>left+v/max*(right-left);
  const y=v=>bottom-v/100*(bottom-top);
  return <figure className="panel plot-card"><figcaption><h3>Estimated cost versus impact</h3><p>Dots show the midpoint of estimated cost. Impact uses the internal review score.</p></figcaption>
    <svg viewBox="0 0 575 282" role="img" aria-label="Scatter chart of prototype cost versus health and social impact, with current budget line">
      {[0,25,50,75,100].map(n=><g key={n}><line x1={left} x2={right} y1={y(n)} y2={y(n)} stroke="#344348"/><text x={left-10} y={y(n)+4} textAnchor="end">{n}</text></g>)}
      {[0,1,2,3,4].map(n=><text key={n} x={x(n/4*max)} y="257" textAnchor="middle">${Math.round(n/4*max)}</text>)}
      <text x="293" y="278" textAnchor="middle">Estimated build cost</text>
      <line x1={x(budget)} x2={x(budget)} y1={top} y2={bottom} stroke="#e1b477" strokeDasharray="4 4"/>
      {results.map(({concept,holds})=>{
        const [a,b]=concept.hardware.cost;
        return <a href={`#/concept/${concept.id}`} key={concept.id} aria-label={concept.name}>
          <circle cx={x((a+b)/2)} cy={y(concept.ratings[5])} r="8" fill={holds.length?'#19252a':concept.hue} stroke={concept.hue} strokeWidth="2"/>
          <title>{concept.name} · ${(a+b)/2} · impact {concept.ratings[5]} / 100</title>
        </a>;
      })}
    </svg>
    <div className="dot-legend">{results.map(({concept})=><span key={concept.id}><i style={{background:concept.hue}}/>{concept.name}</span>)}</div>
  </figure>;
}
function Awards() {
  return <div className="awards">{marks.map(([label,id,detail])=>{
    const item=by(id)?.concept;
    return <article className="panel award" key={label}><Award size={19} style={{color:item?.hue}}/><div><div className="eyebrow">{label}</div><h3><a href={`#/concept/${id}`}>{item?.name}</a></h3><p>{detail}</p></div></article>;
  })}</div>;
}
export function Compare() {
  const [selected,setSelected]=useStored('bio-compare',concepts.map(c=>c.id));
  const table=base.filter(r=>selected.includes(r.concept.id));
  const toggle=id=>setSelected(selected.includes(id)?selected.filter(item=>item!==id):[...selected,id]);
  return <><Intro tag="Portfolio review" title="Comparison Center" actions={<a className="button primary" href="#/decision"><Scale size={17}/> Decision Room</a>}>Compare science, build effort and demonstration value using the studio’s baseline planning assumptions.</Intro>
    <p className="block"><a className="text-link" href="#/competition/glucotrace/case"><Award size={17}/> See how each concept could score with judges</a></p>
    <div className="panel text-panel compare-filter"><h2>Select concepts</h2><div className="checkrow">{concepts.map(c=><label key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={()=>toggle(c.id)}/>{c.name}</label>)}</div></div>
    <div className="block"><Table head={['Concept','Biomarker','Recognition approach','Cost estimate','Time estimate','Default score','Trade-off']} rows={table.map(({concept:c,score})=>[<a href={`#/concept/${c.id}`}>{c.name}</a>,c.marker,c.method,costLabel(c.hardware.cost),weeksLabel(c.hardware.weeks),score.toFixed(1),c.tradeoff])}/>{!table.length&&<p className="caption">Select a concept to display its comparison.</p>}</div>
    {!!table.length&&<section className="block"><h2>Criterion scores</h2><Table head={['Criterion',...table.map(x=>x.concept.name)]} rows={criteria.map((c,i)=>[c.name,...table.map(x=>x.concept.ratings[i])])}/></section>}
    <section className="section-intro"><h2>Baseline standouts</h2><p>Editorial judgments and the default weighted ranking guide these selections.</p></section><Awards/>
  </>;
}
export function Decision() {
  const [weights,setWeights]=useStored('bio-weights-v1',defaults);
  const [constraints,setConstraints]=useStored('bio-constraints-v1',initialConstraints);
  const results=useMemo(()=>rankConcepts(concepts,weights,constraints),[weights,constraints]);
  const total=criteria.reduce((sum,c)=>sum+(+weights[c.key]||0),0);
  const best=total?results.find(r=>!r.holds.length):null;
  const change=(key,value)=>setConstraints({...constraints,[key]:value});
  return <>
    <Intro tag="Project selection" title="Decision Room" actions={<button type="button" className="button secondary" onClick={()=>{setWeights(defaults);setConstraints(initialConstraints);}}><RotateCcw size={17}/> Reset assumptions</button>}>Adjust your budget, team experience and scoring weights. The studio ranks eligible concepts first and explains each feasibility hold.</Intro>
    <div className="decision-grid">
      <div>
        <section className="panel text-panel"><div className="panel-title"><h2>Team constraints</h2><Scale size={20}/></div>
          <label className="slider"><span>Budget cap<output>${constraints.budget}</output></span><input type="range" min="25" max="500" step="5" value={constraints.budget} onChange={e=>change('budget',+e.target.value)}/></label>
          <label className="slider"><span>Available development time<output>{constraints.weeks} weeks</output></span><input type="range" min="2" max="14" value={constraints.weeks} onChange={e=>change('weeks',+e.target.value)}/></label>
          {['electronics','programming','cad'].map(x=><label className="select-field" key={x}><span>{x==='cad'?'CAD':x[0].toUpperCase()+x.slice(1)} experience</span><select value={constraints[x]} onChange={e=>change(x,+e.target.value)}>{skills.map((label,i)=><option key={label} value={i}>{label}</option>)}</select></label>)}
          <label className="checkrow"><input type="checkbox" checked={constraints.supervised} onChange={e=>change('supervised',e.target.checked)}/> Access to teacher-supervised facilities</label>
        </section>
        <section className="panel text-panel block"><div className="panel-title"><h2>Criterion weights</h2><span className="caption">{total} weight points</span></div><p className="caption">Scores are normalized to 100 using the active weights. Select a positive weight to score the concepts.</p>
          {criteria.map(c=><label className="slider" title={c.guidance} key={c.key}><span>{c.name}<output>{weights[c.key]}{total>0?` · ${Math.round(weights[c.key]/total*100)}%`:''}</output></span><input type="range" min="0" max="35" value={weights[c.key]} onChange={e=>setWeights({...weights,[c.key]:+e.target.value})}/></label>)}
        </section>
      </div>
      <div>
        <section className="panel text-panel recommendation" aria-live="polite"><div className="eyebrow"><CheckCircle2 size={16}/> Current recommendation</div><h2>{best?best.concept.name:total?'No concept meets the current constraints':'Add at least one nonzero weight'}</h2>{best&&<><p>{best.concept.tradeoff}</p><p className="caption">{best.concept.gateNote}</p><a href={`#/concept/${best.concept.id}`} className="button primary">Inspect dossier</a></>}</section>
        <section className="panel text-panel block"><div className="panel-title"><h2>Rankings</h2><GitCompareArrows size={19}/></div><p className="caption">The ratings are internal engineering judgments. View the official rating form in Competition Strategy.</p>
        {results.map(({concept:c,score,holds,cautions})=><article className="ranking-row" key={c.id}>
          <div className="ranking-title"><a href={`#/concept/${c.id}`}>{c.name}</a><span className={holds.length?'caution':'good'}>{holds.length?'On hold':'Eligible'}</span><strong>{score===null?'—':score.toFixed(1)}</strong></div>
          <div className="score-track" role="meter" aria-label={`${c.name} weighted score`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score??0}><i style={{width:`${score??0}%`,background:c.hue}}/></div>
          <p>{holds.length?holds.join(' · '):cautions.length?cautions.join(' · '):c.tradeoff}</p>
        </article>)}</section>
        <div className="block"><Scatter results={results} budget={constraints.budget}/></div>
      </div>
    </div>
    <section className="section-intro"><h2>Baseline standouts</h2></section><Awards/>
  </>;
}
