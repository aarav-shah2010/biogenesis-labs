import {useState} from 'react';
import {BookOpen,CalendarRange,ChevronLeft,ChevronRight,ClipboardList,FileDown,HeartPulse,Lightbulb,Mic,ShieldCheck,Trophy} from 'lucide-react';
import {competition,concepts,getConcept,prettyKey} from './content';
import {Cards,Empty,FileList,Intro,Table,useStored} from './widgets';
import {ConceptSelect} from './Workspace';
import JudgeCase from './JudgeCase';
import BolderIdeas from './BolderIdeas';
import Impact from './Impact';

function MockJudge({concept,judge}) {
  const [index,setIndex]=useState(0);
  const [open,setOpen]=useState(false);
  const [response,setResponse]=useState('');
  const [ratings,setRatings]=useStored(`bio-judge-${concept.id}`,{});
  const item=judge[index];
  const go=i=>{setIndex(i);setResponse('');setOpen(false);};
  return <section className="panel text-panel judge">
    <div className="panel-title"><h2><Mic size={22}/> Mock judge</h2><span className="caption">Question {index+1} of {judge.length}</span></div>
    <h3>{item.question}</h3>
    <label className="select-field"><span>Your response</span><textarea rows="4" placeholder="Explain your reasoning and identify the evidence you can point to." value={response} onChange={e=>setResponse(e.target.value)}/></label>
    <div className="switchrow judge-actions"><button type="button" disabled={!index} aria-label="Previous question" onClick={()=>go(index-1)}><ChevronLeft size={17}/></button><button type="button" className={open?'active':''} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Hide explanation guide':'Show explanation guide'}</button><button type="button" disabled={index===judge.length-1} aria-label="Next question" onClick={()=>go(index+1)}><ChevronRight size={17}/></button></div>
    {open&&<aside className="judge-guide"><h3>Explanation guide</h3><p>{item.guide}</p><p className="caption">Evidence to bring · {Array.isArray(item.evidence)?item.evidence.join(' · '):item.evidence}</p>
      <div className="switchrow" aria-label="Self assessment">{['Needs evidence','Needs practice','Can defend'].map(r=><button key={r} type="button" className={ratings[index]===r?'active':''} aria-pressed={ratings[index]===r} onClick={()=>setRatings({...ratings,[index]:r})}>{r}</button>)}</div></aside>}
    <p className="caption">Self-assessed {Object.keys(ratings).length} of {judge.length} questions.</p>
  </section>;
}
const utc=d=>Date.parse(`${d}T00:00:00Z`);
const dateDisplay=value=>Number.isFinite(value)?new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).format(value):'';
function Roadmap({concept,data}) {
  const phases=data.phases;
  const [checks,setChecks]=useStored(`bio-phases-${concept.id}`,{});
  const intervals=phases.map(p=>[utc(p.start),utc(p.end)+86400000]);
  const canPlot=intervals.every(row=>row.every(Number.isFinite));
  const min=canPlot?Math.min(...intervals.map(row=>row[0])):0;
  const span=canPlot?Math.max(...intervals.map(row=>row[1]))-min:1;
  const total=phases.reduce((sum,p)=>sum+Number(p.hours||0),0);
  const position=t=>(t-min)/span*100;
  return <>
    <section className="panel text-panel roadmap"><div className="panel-title"><h2><CalendarRange size={22}/> Development roadmap</h2><span className="caption">Est. {total} team-hours</span></div>{canPlot&&<p className="caption">Proposed work window · {dateDisplay(min)} to {dateDisplay(min+span-86400000)}</p>}
      <div className="timeline" role="list" aria-label="Project milestones">{phases.map((p,i)=><div className="timeline-row" role="listitem" key={p.name}><label><input type="checkbox" checked={!!checks[p.name]} onChange={e=>setChecks({...checks,[p.name]:e.target.checked})}/><span>{p.name}</span></label><div className="timeline-track">{canPlot&&<div style={{left:`${position(intervals[i][0])}%`,width:`${position(intervals[i][1])-position(intervals[i][0])}%`,background:concept.hue}} title={`${p.start} to ${p.end}`}/>}</div><small>{p.hours} h</small></div>)}</div>
      <Table head={['Phase','Milestone','Dependencies']} rows={phases.map(p=>[p.name,p.goal,(Array.isArray(p.depends)?p.depends:[p.depends]).filter(Boolean).join(' · ')||'Project start'])}/>
      <div className="section-intro"><h3>Dependency map</h3></div>
      <div className="dependency-map" aria-label="Development dependencies">{phases.map(p=><div key={p.name}><strong>{p.name}</strong><span>{(Array.isArray(p.depends)?p.depends:[p.depends]).filter(Boolean).join(' · ')||'Starts independently'}</span></div>)}</div>
    </section>
    <div className="dossier-grid block"><article className="panel text-panel"><h3>Minimum viable prototype</h3><p>{data.mvp}</p></article><article className="panel text-panel"><h3>Stretch goal</h3><p>{data.stretch}</p></article></div>
    <div className="section-intro"><h2>Risk register</h2></div><Table head={['Risk','Mitigation']} rows={data.risks.map(r=>[r.issue,r.mitigation])}/>
  </>;
}
export default function Competition({id,section,catalog}) {
  const concept=getConcept(id)??concepts[0];
  const tabs=[['impact','Healthcare impact',HeartPulse],['case','Why it could win',Trophy],['ideas','Bolder ideas',Lightbulb],['rules','Official rules',BookOpen],['exhibit','Exhibit design',ClipboardList],['roadmap','Roadmap',CalendarRange],['judge','Mock judge',Mic]];
  const tab=tabs.some(([key])=>key===section)?section:'case';
  const info=concept.competition;
  const displayFiles=catalog?.filter(f=>f.category==='Exhibit')??[];
  return <>
    <Intro tag="2026–27 TSA Biotechnology Design" title="Competition Strategy" actions={<ConceptSelect id={concept.id} route="competition" section={tab==='ideas'?'case':tab} title="Preparation concept"/>}>Plan one physical entry, rehearse the scientific explanation and build a portfolio that traces each claim to its source.</Intro>
    <nav className="switchrow competition-tabs" aria-label="Competition sections">{tabs.map(([key,label,Icon])=><a key={key} className="button secondary" href={`#/competition/${concept.id}/${key}`} aria-current={tab===key?'page':undefined}><Icon size={17}/>{label}</a>)}</nav>
    {tab==='impact'&&<Impact/>}
    {tab==='case'&&<JudgeCase concept={concept}/>}
    {tab==='ideas'&&<BolderIdeas/>}
    {tab==='rules'&&<><section className="section-intro"><div className="eyebrow"><ShieldCheck size={17}/> Official event sources</div><h2>Rules and rating form</h2><p>Use the current event guide and competition updates when preparing the entry. The Decision Room uses a separate set of internal scores.</p></section><Cards items={competition.rules}/>
      <section className="section-intro"><h2>Portfolio and evidence templates</h2></section><FileList files={catalog?.filter(f=>['COMPETITION.md','JUDGING-PORTFOLIO.md','BOLDER-IDEAS.md','HEALTHCARE-IMPACT.md','WINNING-ANALYSIS.md','EXPERIMENTS.md','AI-LOG.md','CRITICAL-REVIEW.md'].includes(f.name))}/></>}
    {tab==='exhibit'&&<><section className="section-intro"><h2>Physical exhibit</h2><p>Print the portfolio references, make the core experiment independent of an internet connection and show the status of each claim on the display.</p></section><Cards items={competition.display?.map(d=>({...d,title:getConcept(d.title)?.name??d.title}))}/>
      <section className="section-intro"><h2>Scaled display assemblies</h2></section><FileList files={displayFiles}/><div className="hero-actions">{[...new Set(displayFiles.map(f=>f.concept))].filter(Boolean).map(item=><a key={item} href={`#/engineering/${item}`} className="button secondary"><FileDown size={17}/> View {prettyKey(item.replaceAll('-',' '))}</a>)}</div></>}
    {tab==='roadmap'&&(info?.phases?.length?<Roadmap key={concept.id} concept={concept} data={info}/>:<Empty>No roadmap records available.</Empty>)}
    {tab==='judge'&&(info?.judge?.length?<MockJudge key={concept.id} concept={concept} judge={info.judge}/>:<Empty>No mock judge records available.</Empty>)}
  </>;
}
