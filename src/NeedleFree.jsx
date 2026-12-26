import {useState} from 'react';
import {Box, Download, FlaskConical, Pipette, RotateCw} from 'lucide-react';
import {modeledIdeas, needleFree} from '../data/needle-free.mjs';
import {benchIdeas} from '../data/bench-ideas.mjs';
import {ModelPanel} from './Dossier';
import {FileList, StageList, useStored} from './widgets';
import SipSenseBench from './SipSenseBench.jsx';

const tabs = [['overview', 'How it works'], ['model', '3D model'], ['build', 'Build & test']];

export function NeedleFreeHome() {
  return <div className="needle-free">
    <header className="needle-hero needle-hero-afterdark">
      <div>
        <p className="eyebrow">BioGenesis Labs · TSA Biotechnology Design</p>
        <h1>Biosensors without the needle.</h1>
        <p className="needle-lead">AfterDark turns a late-night saliva hormone test into a dial you can hold. The studio also explores tear imaging, glucose chemistry, and an electrode reader for urate.</p>
        <div className="hero-actions"><a className="button primary" href="#/idea/afterdark">Explore AfterDark</a><a className="button secondary" href="#/idea/afterdark/model">Open 3D model</a></div>
      </div>
      <div className="needle-hero-visual">
        <img src="/previews/afterdark.webp" alt="AfterDark three-position cortisol assay carousel with a fixed detector bridge"/>
        <p>AfterDark · Cortisol assay carousel</p>
      </div>
    </header>
    <section className="needle-section">
      <h2>Compare the three designs</h2>
      <div className="needle-grid">{modeledIdeas.map(idea =>
        <a className="panel needle-card" href={`#/idea/${idea.id}`} key={idea.id} style={{'--idea-accent':idea.hue}}>
          <div className="needle-card-image"><img src={`/previews/${idea.id}.webp`} alt=""/></div>
          <div className="needle-card-copy"><p className="eyebrow">{idea.sample} · {idea.rank}</p><h3>{idea.name}</h3><p>{idea.headline}</p></div>
        </a>)}</div>
    </section>
    <section className="needle-section">
      <h2>Three more bench builds</h2>
      <div className="needle-grid">{benchIdeas.map(idea=>
        <a className="panel needle-card" href={`#/idea/${idea.id}`} key={idea.id} style={{'--idea-accent':idea.hue}}>
          <div className="needle-card-copy"><Pipette size={22} aria-hidden="true"/><p className="eyebrow">{idea.sample} · {idea.rank}</p><h3>{idea.name}</h3><p>{idea.headline}</p></div>
        </a>)}</div>
    </section>
    <section className="needle-summary panel text-panel">
      <h2>What makes these biosensors?</h2>
      <p>An enzyme or antibody reacts with a specific molecule. The reader measures the signal that reaction makes. Each design has a different way to catch a bad reading before it reaches the screen.</p>
      <a className="text-link" href="#/tsa">See the judging plan</a>
    </section>
  </div>;
}

const wellStops = [
  {name:'Optical reference', color:'#d7defc', reading:'Reference check'},
  {name:'Night one', color:'#e8a248', reading:'Darker color · lower cortisol standard'},
  {name:'Night two', color:'#f4dfab', reading:'Paler color · higher cortisol standard'},
];

function AfterDarkDemo({idea}) {
  const [station,setStation] = useState(0);
  const [sameNight,setSameNight] = useState(false);
  return <section className="panel text-panel needle-demo afterdark-demo">
    <p className="eyebrow">Simulated reader</p>
    <h2>Turn the carousel</h2>
    <div className="afterdark-station" aria-hidden="true">
      <div className="afterdark-dial" style={{'--turn':`${station*-120}deg`}}>
        {wellStops.map((well,i)=><span key={well.name} style={{'--angle':`${i*120}deg`,'--well':well.color}}/>)}
      </div>
      <span className="afterdark-pointer"/>
    </div>
    <button type="button" className="button secondary" onClick={()=>setStation((station+1)%wellStops.length)}><RotateCw size={16}/> Turn to next well</button>
    <p className="afterdark-read" role="status"><strong>{wellStops[station].name}</strong> · {wellStops[station].reading}</p>
    <p>In this assay, cortisol competes for antibody binding. More cortisol leaves less labeled tracer to make color.</p>
    <div className="switchrow" role="group" aria-label="Mock collection records">{idea.challenge.map((label,i)=>
      <button type="button" key={label} aria-pressed={sameNight===(i===1)} className={sameNight===(i===1)?'active':''} onClick={()=>setSameNight(i===1)}>{label}</button>)}</div>
    <p className={`status-band ${sameNight?'caution':'good'}`} role="status">{idea.demo[Number(sameNight)].status}</p>
  </section>;
}

function SignalDemo({idea}) {
  const [index,setIndex] = useState(0);
  const values = idea.demo[index];
  const [rawLabel,referenceLabel] = {
    sipsense: ['Enzyme well change', 'Reference well change'],
    tearscan: ['Centerline darkness', 'Band coverage'],
  }[idea.id];
  return <section className="panel text-panel needle-demo">
    <p className="eyebrow">Interactive simulation</p>
    <h2>Try a good read and a bad read</h2>
    <div className="switchrow">{idea.challenge.map((label,i) =>
      <button type="button" key={label} aria-pressed={index===i} className={index===i?'active':''} onClick={()=>setIndex(i)}>{label}</button>)}</div>
    <div className="needle-bars">
      {[[rawLabel,values.raw],[referenceLabel,values.background]].map(([label,value]) =>
        <div key={label}><div><span>{label}</span><strong>{value}</strong></div><div className="needle-track" aria-hidden="true"><span style={{width:`${value}%`}}/></div></div>)}
    </div>
    <p className={`status-band ${values.checked===null?'caution':'good'}`} role="status">{values.status}</p>
  </section>;
}

const proofSteps = [
  {title:'Prove the enzyme makes the signal',text:'Read a zero-glucose standard, then two nonzero standards. Compare a known glucose standard with and without glucose oxidase. Use the same reporter chemistry and reading interval.'},
  {title:'Challenge the reader',text:'Calibrate both methods on clear standards. Set those curves aside. Read an independently prepared set of coded clear and colored standards, then reveal the known concentrations.'},
  {title:'Show where the design breaks',text:'A colored zero checks false optical signal. If color saturates the detector or interferes with the reaction, a second well may still leave a bad estimate. Keep those runs in the record.'},
];

function SipSenseExperiment() {
  return <section className="needle-section" aria-labelledby="proof-heading">
    <h2 id="proof-heading">The experiment that makes it a biosensor</h2>
    <StageList items={proofSteps}/>
    <p className="caption">Evidence target · glucose-dependent color in non-human standards. Clinical relevance · glucose measurement for diabetes monitoring research. The saliva-to-blood relationship is a separate research question.</p>
  </section>;
}

const sipFiles = [
  ['Engineering drawings', '/docs/SipSense-Engineering-Drawings.pdf'],
  ['TSA portfolio draft', '/docs/SipSense-TSA-Portfolio.pdf'],
  ['CAD and print package', '/cad/sipsense/engineering-package.zip'],
];

function SipSenseDocuments() {
  return <div className="hero-actions" aria-label="SipSense project downloads">{sipFiles.map(([label,href])=>
    <a key={href} className="button secondary" href={href} download><Download size={16}/>{label}</a>
  )}</div>;
}

const buildChecks = [
  'Confirm kit, optical band, and compatible commercial wells',
  'Print a fit sample and check carrier registration and clearance',
  'Check dark signal, channel matching, and optical crosstalk',
  'Run the enzyme-present and enzyme-absent controls',
  'Collect independently prepared validation standards',
  'Add measured results, team details, and official forms to the portfolio',
];

function SipSenseChecklist() {
  const [checks,setChecks] = useStored('sipsense-build-checks', {});
  return <section className="panel text-panel needle-section">
    <h2>Build and evidence checklist</h2>
    <p>{buildChecks.filter(item=>checks[item]).length} of {buildChecks.length} complete · Saved in this browser</p>
    <div className="sipsense-checks">{buildChecks.map(item=>
      <label key={item}><input type="checkbox" checked={Boolean(checks[item])} onChange={e=>setChecks({...checks,[item]:e.target.checked})}/><span>{item}</span></label>
    )}</div>
  </section>;
}

export function NeedleFreeIdea({idea, section, catalog, error}) {
  const availableTabs = idea.demo ? tabs : tabs.filter(([id])=>id!=='model');
  const tab = availableTabs.some(([id])=>id===section)?section:'overview';
  const base = `#/idea/${idea.id}`;
  const isSipSense = idea.id === 'sipsense';
  return <div className="needle-free" style={{'--idea-accent':idea.hue}}>
    <header className="needle-detail">
      <p className="eyebrow">{idea.name} · {idea.sample}</p>
      <h1>{idea.headline}</h1>
      <p className="needle-lead">{idea.pitch}</p>
    </header>
    <nav className="tabs" aria-label={`${idea.name} sections`}>{availableTabs.map(([id,label])=>
      <a href={`${base}/${id}`} aria-current={tab===id?'page':undefined} key={id}>{label}</a>)}</nav>
    {tab==='overview'&&<div className="needle-flow">
      <div className={idea.demo?"dossier-grid":undefined}>
        <article className="panel text-panel"><h2>Why it matters</h2><p>{idea.why}</p><h3>What we would invent</h3><p>{idea.edge}</p>{idea.demo?<a className="button secondary" href={`${base}/model`}><Box size={17}/> Inspect the model</a>:<a className="button secondary" href={`${base}/build`}>Read the bench plan</a>}</article>
        {idea.id==='afterdark'?<AfterDarkDemo idea={idea}/>:idea.demo&&<SignalDemo key={idea.id} idea={idea}/>}
      </div>
      <section className="needle-section"><h2>How it detects the molecule</h2><StageList items={idea.pathway.map((text,i)=>({title:['Collect','Recognize','Read'][i],text}))}/></section>
      {isSipSense&&<SipSenseExperiment/>}
      <section className="panel text-panel"><h2>What still needs proof</h2><p>{idea.limit}</p></section>
    </div>}
    {tab==='model'&&<div className="needle-flow">
      <p className="caption">{isSipSense?'Click either well insert to see what it contains. The bridge holds two separate optical paths with a light baffle between them. Turn on Signal flow to watch a simulated read. Physical alignment and calibration still need testing.':'Interactive concept assembly · fit and function await a physical build.'}</p>
      <ModelPanel id={idea.id}/>
      {isSipSense&&<SipSenseDocuments/>}
      <p><a className="button secondary" href={`${base}/build`}><Download size={17}/> Open model files and bench plan</a></p>
    </div>}
    {tab==='build'&&<div className="needle-flow">
      <div className="dossier-grid">
        <article className="panel text-panel"><h2>What to build</h2><p>{idea.build}</p><h3>What to measure</h3><p>{idea.metric}</p></article>
        <article className="panel text-panel"><h2>What the judge sees</h2><p>{idea.judge}</p><h3>What clinical use would require</h3><p>{idea.limit}</p></article>
      </div>
      {isSipSense&&<>
        <SipSenseExperiment/>
        <SipSenseDocuments/>
        <SipSenseChecklist/>
        <SipSenseBench/>
        <p><a href="/docs/SIPSENSE-TSA.md" className="button secondary" download><Download size={17}/> Download the TSA experiment plan</a></p>
      </>}
      {idea.demo&&<section><h2>Model downloads</h2>{catalog?<FileList files={catalog.filter(file=>file.concept===idea.id)}/>:<p role={error?'alert':'status'}>{error??'Loading downloads…'}</p>}</section>}
      <section><h2>Sources and prior work</h2><ul>{idea.sources.map(([label,url])=><li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></section>
    </div>}
  </div>;
}

export function NeedleFreeTsa() {
  return <div className="needle-free">
    <header className="needle-detail"><p className="eyebrow">TSA Biotechnology Design</p><h1>Give the judge a test to run.</h1><p className="needle-lead">Open the SipSense portfolio and drawings, then choose the experiment your team can support with measured evidence.</p></header>
    <section className="panel text-panel">
      <h2>SipSense competition package</h2>
      <p>The team can use the portfolio draft to document the build, add measured results, and prepare the presentation and official forms.</p>
      <SipSenseDocuments/>
    </section>
    <div className="needle-grid needle-judging">{needleFree.map(idea=><article className="panel text-panel" key={idea.id}>
      <p className="eyebrow">{idea.rank}</p><h2>{idea.name}</h2><p>{idea.judge}</p><a className="text-link" href={`#/idea/${idea.id}/build`}>Read the build and test plan</a>
    </article>)}</div>
    <section className="panel text-panel needle-section"><h2>What to put on the display</h2><StageList items={[
      {title:'The clinical problem',text:'Explain the sample and the marker in one sentence. Name an existing approach and the specific weakness you are testing.'},
      {title:'The head-to-head result',text:'Show a baseline and your design on the same blinded challenges. Display the errors and rejected runs next to the successful reads.'},
      {title:'The real hardware',text:'Show the cartridge and the recognition-to-signal path. Bring the measured bench trace in print so the display works without internet or a live reaction.'},
    ]}/>
    <p><a href="https://www.washingtontsa.org/high-school-events/biotechnology-design" target="_blank" rel="noreferrer">Current topic and past-entry links</a> · <a href="https://www.pca-tsa.org/HS/HS%20-%20Biotechnology%20Design.pdf" target="_blank" rel="noreferrer">Event rubric</a></p>
    <p className="caption">Public examples provide presentation references. The rubric and your measured comparison are the basis for this judging plan.</p>
    <a className="button secondary" href="#/competition"><FlaskConical size={17}/> Open the original competition workspace</a></section>
  </div>;
}
