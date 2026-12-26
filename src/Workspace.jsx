import {useMemo,useState} from 'react';
import {ArrowDownToLine,BookOpen,Box,ChevronRight,FlaskConical,Search,SlidersHorizontal} from 'lucide-react';
import {criteria} from '../data/assessment.mjs';
import {competition,concepts,costLabel,getConcept,weeksLabel,prettyKey} from './content';
import {Cards,Empty,Evidence,Fields,FileList,Intro,LoadState,SourceList,Table,useJson} from './widgets';
import {Datasets,ModelPanel} from './Dossier';
import HeroInstrument from './HeroInstrument';
import Inference from './Inference.jsx';

const previewPath=id=>`/previews/${id}.webp`;
const labels=[
  ['engineering','Engineering Workbench','Inspect the assemblies and fabrication files.'],
  ['ml','Machine Learning Lab','Compare calibration models under shift.'],
  ['live','Live Sensor Lab','Capture, replay and export device readings.'],
];
export function ConceptCard({concept}) {
  return <a className="concept-card panel" href={`#/concept/${concept.id}`} style={{'--specimen':concept.hue}}>
    <div className="concept-image"><img alt="" loading="lazy" src={previewPath(concept.id)}/><span>{concept.label}</span></div>
    <div className="concept-card-copy"><div><h3>{concept.name}</h3><p>{concept.summary}</p></div><ChevronRight size={19}/></div>
    <div className="concept-meta"><span>{concept.method}</span><span>{costLabel(concept.hardware.cost)}</span></div>
  </a>;
}
export function Home() {
  return <div className="home">
    <section className="hero panel">
      <div className="hero-copy">
        <div className="eyebrow">2026–27 TSA Biotechnology Design</div>
        <h1>Build a better<br/>biosensor.</h1>
        <p>Explore seven research-stage instruments for disease detection and monitoring. Inspect the engineering, run a virtual experiment and decide which device to build.</p>
        <div className="hero-actions"><a className="button primary" href="#/explore"><FlaskConical size={18}/> Explore concepts</a><a className="button secondary" href="#/decision">Open Decision Room</a></div>
      </div>
      <div className="hero-visual">
        <div className="hero-grid"/>
        <div className="hero-ring"/>
        <HeroInstrument interactive/>
        <a href="#/concept/glucotrace/model" className="instrument-caption"><span><small>FEATURED ASSEMBLY</small><strong>GlucoTrace</strong></span><Box size={19}/></a>
      </div>
    </section>
    <section className="home-section">
      <div className="section-title"><div><div className="eyebrow">Research portfolio</div><h2>Seven ways to sense</h2></div><a href="#/explore" className="button secondary">Concept Explorer</a></div>
      <div className="concept-grid">{concepts.map(c=><ConceptCard key={c.id} concept={c}/>)}</div>
    </section>
    <div className="home-section">
      <div className="section-title"><div><div className="eyebrow">Engineering workflow</div><h2>Open a workspace</h2></div></div>
      <div className="cards">{labels.map(([route,title,body])=><a className="panel route-card" key={route} href={`#/${route}`}><h3>{title}</h3><p>{body}</p><ChevronRight size={19}/></a>)}</div>
    </div>
    <section className="panel text-panel home-section">
      <div className="eyebrow">Evidence guide</div><h2>What each claim represents</h2>
      <div className="evidence-grid"><div><Evidence kind="published"/><p>Published observations and mechanisms with traceable sources.</p></div><div><Evidence/><p>Proposed designs, estimated budgets and digitally checked files.</p></div><div><Evidence kind="simulated"/><p>Mathematical twins and synthetic model evaluations.</p></div><div><Evidence kind="measured"/><p>Bench observations with recorded provenance. Capture inert-reference data in the Live Sensor Lab.</p></div></div>
    </section>
  </div>;
}
export function Explorer() {
  const [search,setSearch]=useState('');
  const [method,setMethod]=useState('');
  const [budget,setBudget]=useState('500');
  const [feasibility,setFeasibility]=useState('');
  const [complexity,setComplexity]=useState('');
  const [novelty,setNovelty]=useState('');
  const [sort,setSort]=useState('portfolio');
  const query=search.trim().toLowerCase();
  const candidates=concepts.filter(c=>
    [c.name,c.application,c.marker,c.method,c.summary].join(' ').toLowerCase().includes(query)&&
    (!method||c.method===method)&&c.hardware.cost[0]<=+budget&&
    (!feasibility||c.ratings[2]>=+feasibility)&&(!novelty||c.ratings[1]>=+novelty)&&
    (!complexity||Math.max(...c.needs)<=+complexity)
  );
  if(sort!=='portfolio') candidates.sort((a,b)=>sort==='cost'?a.hardware.cost[0]-b.hardware.cost[0]:b.ratings[criteria.findIndex(c=>c.key===sort)]-a.ratings[criteria.findIndex(c=>c.key===sort)]);
  const select=(label,value,set,options)=><label className="select-field"><span>{label}</span><select value={value} onChange={e=>set(e.target.value)}>{options.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  return <>
    <Intro tag="Research portfolio" title="Concept Explorer">Find the instruments that match your project goals, then open a dossier to examine the science and engineering.</Intro>
    <div className="panel filter-panel"><div className="panel-title"><h2><SlidersHorizontal size={18}/> Filter concepts</h2><button type="button" className="quiet" onClick={()=>{setSearch('');setMethod('');setBudget('500');setFeasibility('');setComplexity('');setNovelty('');setSort('portfolio');}}>Reset filters</button></div>
      <div className="search-field"><Search size={18}/><input aria-label="Search concepts" placeholder="Search a biomarker or concept" value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <div className="filter-grid">
        {select('Sensing method',method,setMethod,[['','All methods'],...Array.from(new Set(concepts.map(c=>c.method))).map(m=>[m,m])])}
        {select('Estimated minimum cost',budget,setBudget,[['500','Up to $500'],['250','Up to $250'],['150','Up to $150'],['100','Up to $100']])}
        {select('Feasibility score',feasibility,setFeasibility,[['','Any score'],['75','75 and up'],['85','85 and up'],['90','90 and up']])}
        {select('Build complexity',complexity,setComplexity,[['','Any level'],['1','Beginner skills'],['2','Intermediate skills']])}
        {select('Novelty score',novelty,setNovelty,[['','Any score'],['80','80 and up'],['90','90 and up']])}
        {select('Sort by',sort,setSort,[['portfolio','Portfolio order'],['cost','Lowest cost'],['science','Scientific credibility'],['feasibility','Physical feasibility'],['originality','Novelty']])}
      </div>
    </div>
    <p className="result-count" role="status">{candidates.length} {candidates.length===1?'concept':'concepts'}</p>
    {candidates.length?<div className="concept-grid">{candidates.map(c=><ConceptCard key={c.id} concept={c}/>)}</div>:<Empty>No concepts match these filters.</Empty>}
  </>;
}
export function ConceptSelect({id, route, title='Device',extra=[],section=''}) {
  return <label className="select-field compact-select"><span>{title}</span><select value={id} onChange={e=>{location.hash=`#/${route}/${e.target.value}${section?`/${section}`:""}`;}}>
    {[...concepts,...extra].map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>;
}
export function Engineering({id,catalog}) {
  const exhibits=[...new Set(catalog?.filter(f=>f.category==='Exhibit'&&f.extension==='glb').map(f=>f.concept))].filter(Boolean).map(k=>({id:k,name:`Exhibit · ${getConcept(k.replace(/^display-/,'').replace(/-display$/,''))?.name??prettyKey(k)}`}));
  const chosen=getConcept(id)??(exhibits.some(item=>item.id===id)?exhibits.find(x=>x.id===id):concepts[0]);
  const files=catalog?.filter(f=>f.concept===chosen.id&&['CAD','Exhibit'].includes(f.category));
  return <><Intro tag="Fabrication" title="Engineering Workbench" actions={<ConceptSelect id={chosen.id} route="engineering" extra={exhibits}/>}>Inspect physical layers, change the exploded distance and download the assembly files.</Intro>
    <ModelPanel id={chosen.id}/>
    <div className="section-intro"><h2>{chosen.name} files</h2><p>Prototype-grade digital geometry. Review printing notes and verify fit on the first build.</p></div>
    <FileList files={files}/>
    {getConcept(chosen.id)&&<div className="block"><a className="button secondary" href={`#/concept/${chosen.id}/hardware`}>Open bill of materials</a></div>}
  </>;
}
const modelNames={dummy:'Constant',physics:'Conventional',linear:'Ridge'};
function metricsRows(asset,split) {
  return ['dummy','physics','linear'].flatMap(key=>{
    const row=asset.metrics?.[`${key}_${split}`] ?? {};
    return Object.entries(row).filter(([name,value])=>name!=='n'&&typeof value==='number').map(([metric,value])=>[modelNames[key],prettyKey(metric),value.toFixed(4)]);
  });
}
function metricsConclusion(model,split){
  const key=model.task==='binary'?'accuracy':model.task==='multi'?'rmse_mean':'rmse';
  const ridge=model[`${split}_metrics_linear`]?.[key], conv=model[`${split}_metrics_physics`]?.[key];
  if(!Number.isFinite(ridge)||!Number.isFinite(conv)) return '';
  const difference=(model.task==='binary'?ridge-conv:conv-ridge);
  const result=Math.abs(difference)<.00001?'The models tied':difference>0?'Ridge performed better':'The conventional baseline performed better';
  return `${result} on ${prettyKey(key)} (${ridge.toFixed(3)} vs. ${conv.toFixed(3)} for ridge and conventional).`;
}
export function MachineLearning({id}) {
  const chosen=getConcept(id)??concepts[0];
  const {data:summary,error}=useJson('/ml/summary.json');
  const model=summary?.[chosen.id];
  const {data:asset,error:assetError}=useJson(`/ml/results/${chosen.id}/metrics.json`);
  return <><Intro tag="Analytical software" title="Machine Learning Lab" actions={<ConceptSelect id={chosen.id} route="ml"/>}>Reproduce the held-out evaluations and inspect which models earn their complexity on the synthetic benchmark.</Intro>
    {model?<><div className="dossier-grid">
      <article className="panel text-panel"><Evidence kind="simulated"/><h2>{chosen.name}</h2><h3>{model.objective??chosen.task}</h3><p>{'The selected task uses generated optical features and known synthetic targets.'}</p><p>{model.disclaimer}</p><Fields record={{task:model.task,target:model.target,features:model.features,seed:model.seed}}/></article>
      <article className="panel text-panel"><h2>Starter project</h2><p>The archive contains a deterministic generator, grouped splits, a conventional comparator, a trained model and evaluation code. Standard-library Python runs offline.</p><Fields record={model.counts}/><div className="hero-actions"><a className="button primary" href={`/ml/${chosen.id}.zip`} download><ArrowDownToLine size={17}/> Download ML starter</a><a className="button secondary" href={`/ml/results/${chosen.id}/model.json`} download>Model weights</a><a className="button secondary" href={`/ml/${chosen.id}.csv`} download>Synthetic CSV</a></div></article>
    </div>
    <div className="section-intro"><h2>Held-out results</h2><p>Samples are grouped by simulated source so related records stay together. The shifted test challenges transport beyond the generator's ordinary conditions.</p></div>
    {asset?<><div className="dossier-grid"><article className="panel text-panel"><h3>Held-out source groups</h3><p className="caption">{metricsConclusion(model,'test')}</p><Table head={['Model','Metric','Value']} rows={metricsRows(asset,'test')}/></article><article className="panel text-panel"><h3>Shifted input</h3><p className="caption">{metricsConclusion(model,'shift')}</p><Table head={['Model','Metric','Value']} rows={metricsRows(asset,'shift')}/></article></div>
    <div className="cards plots block"><a href={`/ml/results/${chosen.id}/parity.svg`} className="panel" target="_blank" rel="noreferrer"><img src={`/ml/results/${chosen.id}/parity.svg`} alt="Synthetic held-out model evaluation plot"/></a><a href={`/ml/results/${chosen.id}/shift.svg`} className="panel" target="_blank" rel="noreferrer"><img src={`/ml/results/${chosen.id}/shift.svg`} alt="Synthetic shift comparison plot"/></a></div></>:<LoadState error={assetError}/>}
    <Inference id={chosen.id}/><div className="section-intro"><h2>Dataset records</h2><p>Background datasets and data that the team would need to collect for a direct hardware evaluation.</p></div><Datasets concept={chosen}/>
    </>:<LoadState error={error}/>}
  </>;
}
export function Library() {
  const [term,setTerm]=useState('');
  const [filter,setFilter]=useState('');
  const q=term.trim().toLowerCase();
  const groups=concepts.filter(c=>!filter||c.id===filter).map(c=>({...c,list:c.references?.filter(ref=>JSON.stringify(ref).toLowerCase().includes(q))??[]})).filter(c=>c.list.length);
  return <><Intro tag="Scientific sources" title="Research Library">Find the literature behind each pathway, compare existing technologies and see where data are missing.</Intro>
    <div className="panel filter-panel"><div className="search-field"><Search size={18}/><input placeholder="Find an author, DOI or topic" aria-label="Search references" value={term} onChange={e=>setTerm(e.target.value)}/></div><label className="select-field"><span>Concept</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All concepts</option>{concepts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    <p className="result-count" role="status">{groups.reduce((sum,c)=>sum+c.list.length,0)} source records</p>
    {groups.length?groups.map(c=><section key={c.id} className="block"><div className="section-title"><h2>{c.name}</h2><a className="text-link" href={`#/concept/${c.id}/evidence`}><BookOpen size={17}/> Dossier evidence</a></div><SourceList references={c.list}/></section>):<Empty>No sources match the search.</Empty>}
  </>;
}
export function Downloads({catalog,error}) {
  const [category,setCategory]=useState('');
  const [concept,setConcept]=useState('');
  const [query,setQuery]=useState('');
  const files=useMemo(()=>catalog?.filter(f=>(!category||f.category===category)&&(!concept||f.concept===concept)&&`${f.name} ${f.label??''}`.toLowerCase().includes(query.trim().toLowerCase()))??[],[catalog,category,concept,query]);
  const groups=[...new Set(files.map(f=>f.category))];
  return <><Intro tag="Local artifacts" title="Download Center">Get assembly files, reproducible model starters, firmware, competition documents and bench templates.</Intro>
    <div className="panel filter-panel"><div className="search-field"><Search size={18}/><input aria-label="Search downloads" placeholder="Find a part, drawing, or project" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <div className="filter-grid"><label className="select-field"><span>File family</span><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All files</option>{[...new Set(catalog?.map(f=>f.category))].map(k=><option key={k}>{k}</option>)}</select></label>
      <label className="select-field"><span>Concept</span><select value={concept} onChange={e=>setConcept(e.target.value)}><option value="">All concepts</option>{concepts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    </div>
    {!catalog?<LoadState error={error}/>:<p className="result-count" role="status">{files.length} downloadable files</p>}
    {groups.map(k=><section className="block" key={k}><h2>{k}</h2><FileList files={files.filter(f=>f.category===k)}/></section>)}
    {catalog&&!files.length&&<Empty>No files match these filters.</Empty>}
  </>;
}
