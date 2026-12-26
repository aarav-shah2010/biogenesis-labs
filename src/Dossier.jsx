import {lazy,Suspense,useState} from 'react';
import {Activity,BookOpen,Box,ChevronRight,Cpu,FlaskConical,Layers,Library,PackageOpen,ShieldCheck,Trophy} from 'lucide-react';
import {costLabel,weeksLabel,prettyKey} from './content';
import {Cards,Evidence,Fields,FileList,Intro,LoadState,SourceList,StageList,Table} from './widgets';
import Twin,{Mechanism} from './Twin';

const viewerModules=import.meta.glob('./Viewer.jsx');
const Viewer=viewerModules['./Viewer.jsx'] ? lazy(viewerModules['./Viewer.jsx']) : null;

export function ModelPanel({id}) {
  return <Suspense fallback={<LoadState/>}>{Viewer?<Viewer key={id} id={id}/>:<LoadState/>}</Suspense>;
}

const tabs=[
  ['overview','Overview',Layers],['biology','Mechanism',FlaskConical],['model','3D assembly',Box],
  ['twin','Digital twin',Activity],['hardware','Hardware',Cpu],['files','CAD files',PackageOpen],['evidence','Evidence',BookOpen],
];
export function Hardware({concept}) {
  const h=concept.hardware;
  return <>
    <div className="section-intro"><Evidence/><h2>Optical bench architecture</h2><p>Bill of materials and bench tests for the proposed surrogate demonstrator. Cost and power values are estimates.</p></div>
    <StageList items={h.architecture}/>
    <section className="block">
      <h3>Bill of materials</h3>
      <Table head={['Component','Model','Qty','Est. unit cost','Dimensions','Role']} rows={h.bom?.map(p=>[
        p.part,p.url?<a href={p.url} target="_blank" rel="noreferrer">{p.model}</a>:p.model,p.quantity,typeof p.price==='number'?`$${p.price.toFixed(2)}`:p.price,p.dimensions,p.role])??[]}/>
    </section>
    <div className="cards block"><article className="panel detail-card"><h3>Power estimate</h3><p>{h.power}</p></article><article className="panel detail-card"><h3>Compatibility</h3><p>{h.compatibility}</p></article><article className="panel detail-card"><h3>Firmware and data path</h3><p>{h.firmware}</p><a className="text-link" href="#/live">Open Live Sensor Lab</a></article></div>
    <section className="panel text-panel block"><h3>Bench checks</h3><ul>{h.bench?.map(item=><li key={item}>{item}</li>)}</ul><p>{h.limitations}</p></section>
  </>;
}
export function Datasets({concept}) {
  return <div className="cards dataset-list">{concept.datasets?.map(d=><article className="panel detail-card" key={d.name}>
    <h3>{d.name}</h3><Fields record={d} omit={['name','url']}/>
    {/^[a-z]+:\/\//i.test(d.url??'')&&<a className="text-link" href={d.url} target="_blank" rel="noreferrer">Open dataset record</a>}
  </article>)}</div>;
}
function Overview({concept}) {
  const [level,setLevel]=useState('beginner');
  const d=concept.demo;
  return <>
    <section className="dossier-grid">
      <article className="panel text-panel"><div className="eyebrow">Application</div><h2>{concept.application}</h2><p>{concept.problem}</p><h3>Who could benefit</h3><p>{concept.beneficiary}</p><h3>Intended use</h3><p>{concept.intendedUse}</p><h3>Proposed differentiator</h3><p>{concept.innovation}</p></article>
      <article className="panel text-panel"><div className="eyebrow">Explanation depth</div><div className="switchrow levels" aria-label="Explanation depth">{['beginner','technical','research'].map(item=><button key={item} type="button" className={level===item?'active':''} aria-pressed={level===item} onClick={()=>setLevel(item)}>{prettyKey(item)}</button>)}</div><p className="lead">{concept.explanations?.[level]}</p><hr/><h3>Prototype feasibility</h3><p>{concept.feasibility}</p><h3>Major limitations</h3><p>{concept.limitations}</p></article>
    </section>
    <section className="section-intro"><div className="eyebrow">Teacher-supervised bench</div><h2>Demonstration</h2></section>
    <div className="dossier-grid">
      <article className="panel text-panel"><h3>Materials</h3>{Array.isArray(d?.materials)?<ul>{d.materials.map(s=><li key={s}>{s}</li>)}</ul>:<p>{d?.materials}</p>}<h3>Show the workflow</h3>{Array.isArray(d?.steps)?<ol>{d.steps.map(s=><li key={s}>{s}</li>)}</ol>:<p>{d?.steps}</p>}</article>
      <article className="panel text-panel"><h3>Replay fallback</h3><p>{d?.backup}</p><h3>Evidence still needed</h3>{Array.isArray(d?.unproven)?<ul>{d.unproven.map(s=><li key={s}>{s}</li>)}</ul>:<p>{d?.unproven}</p>}<div className="status-text caution"><ShieldCheck size={17}/> Bench scope</div><p>{concept.safety}</p></article>
    </div>
    <section className="section-intro"><h2>Closest comparators</h2><p>Each comparison states the proposed engineering contribution and the overlap with published work.</p></section>
    <Cards items={concept.novelty}/>
  </>;
}
export default function Dossier({concept,section,catalog}) {
  const current=tabs.some(([id])=>id===section)?section:'overview';
  const files=catalog?.filter(file=>file.category==='CAD'&&file.concept===concept.id)??[];
  return <>
    <div className="breadcrumb"><a href="#/explore">Concept Explorer</a><ChevronRight size={14}/><span>{concept.name}</span></div>
    <Intro tag={concept.label} title={concept.name} actions={<><Evidence/><a className="button secondary" href={`#/competition/${concept.id}/case`}><Trophy size={17}/> Judging case</a></>}>{concept.tagline||concept.summary}</Intro>
    <div className="dossier-stats">
      <div><span>Research biomarker</span><strong>{concept.marker}</strong></div><div><span>Sensing approach</span><strong>{concept.method}</strong></div><div><span>Demonstrator estimate</span><strong>{costLabel(concept.hardware.cost)}</strong></div><div><span>Development estimate</span><strong>{weeksLabel(concept.hardware.weeks)}</strong></div>
    </div>
    <nav className="tabs" aria-label={`${concept.name} sections`}>{tabs.map(([id,label,Icon])=><a href={`#/concept/${concept.id}/${id}`} aria-current={current===id?'page':undefined} key={id}><Icon size={16}/>{label}</a>)}</nav>
    <div className="tab-body">
      {current==='overview'&&<Overview concept={concept}/>}
      {current==='biology'&&<><div className="section-intro"><Evidence kind="published"/><h2>From recognition to signal</h2>{concept.recognition&&<p>{concept.recognition}</p>}</div><Mechanism key={concept.id} concept={concept}/><StageList items={concept.pathway}/><div className="section-intro"><h2>Controls and interference</h2></div><Cards items={concept.controls}/></>}
      {current==='model'&&<><div className="section-intro"><Evidence/><h2>Engineering assembly</h2><p>Explore the digital assembly and choose components to inspect their dimensions.</p></div><ModelPanel id={concept.id}/><div className="block"><a className="button secondary" href={`#/concept/${concept.id}/files`}>Open CAD file list</a></div></>}
      {current==='twin'&&<Twin key={concept.id} concept={concept}/>}
      {current==='hardware'&&<Hardware concept={concept}/>}
      {current==='files'&&<><div className="section-intro"><Evidence/><h2>Fabrication files</h2><p>Download engineering geometry and printing guidance. Physical fit and performance still require a bench build.</p></div><FileList files={files}/></>}
      {current==='evidence'&&<><div className="section-intro"><Evidence kind="published"/><h2>Evidence for the mechanism</h2></div><SourceList references={concept.references}/><div className="section-intro"><Library size={18}/><h2>Available data and gaps</h2></div><Datasets concept={concept}/><div className="block"><a className="button secondary" href={`#/ml/${concept.id}`}>View model experiments</a></div></>}
    </div>
  </>;
}
