import {useId, useState} from 'react';
import {Activity, CircleAlert, FlaskConical, RotateCcw, Thermometer, Sun, Waves} from 'lucide-react';
import {channels, simulate, twinDefaults} from './model.mjs';

const controls = [
  ['target','Primary reference level',0,100,'%'],
  ['second','Secondary reference level',0,100,'%'],
  ['time','Reaction progress',0,100,'%'],
  ['noise','Detector noise',0,65,'%'],
  ['temperature','Temperature',10,42,'°C'],
  ['light','Light leakage',0,100,'%'],
  ['drift','Drift',0,100,'%'],
  ['interference','Interference',0,100,'%'],
  ['calibration','Calibration quality',0,100,'%'],
];
const metric = (value, unit='%') => `${value.toFixed(1)}${unit}`;

function SignalPlot({data, elapsed, channel}) {
  const uid=useId().replaceAll(':','');
  const x=i=>58+i/47*565;
  const y=v=>182-Math.min(1,Math.max(0,v))*151;
  const path=values=>values.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(' ');
  return <figure className="signal-figure">
    <figcaption><span><Activity size={16}/> {channel} signal over time</span><span className="legend"><i/> Raw <i/> Reference-corrected</span></figcaption>
    <svg viewBox="0 0 655 220" role="img" aria-label={`Line chart of raw and corrected ${channel} response over ${elapsed}% of the simulation window`}>
      <defs><linearGradient id={uid} x2="0" y2="1"><stop stopColor="#64e0c0" stopOpacity=".27"/><stop offset="1" stopColor="#64e0c0" stopOpacity="0"/></linearGradient></defs>
      {[0,.25,.5,.75,1].map(n=><g key={n}><line x1="58" x2="623" y1={y(n)} y2={y(n)} stroke="#334348"/><text x="46" y={y(n)+4} textAnchor="end">{n.toFixed(2)}</text></g>)}
      {[0,1,2,3,4].map(n=><text key={n} x={58+565*n/4} y="207" textAnchor="middle">{Math.round(elapsed*n/4)}%</text>)}
      <path d={`${path(data.processed)} L623 182 L58 182 Z`} fill={`url(#${uid})`}/>
      <path d={path(data.raw)} fill="none" stroke="#a6a7ee" strokeWidth="2" strokeDasharray="4 4"/>
      <path d={path(data.processed)} fill="none" stroke="#72ebce" strokeWidth="2.5"/>
    </svg>
  </figure>;
}

function Molecules({stage, mode, occupancy}) {
  return <div className={`molecule-field stage-${stage} mode-${mode}`} role="img" aria-label={`Illustration of ${mode} recognition at stage ${stage+1}`}>
    <div className="molecule-grid"/>
    <div className="molecule-receptor"><i/><i/><i/></div>
    {Array.from({length:6},(_,i)=><span key={i} className={`molecule m-${i}${i<occupancy?' occupied':''}`} />)}
    <div className="molecule-photons"><i/><i/><i/><i/></div>
  </div>;
}

export function Mechanism({concept, compact=false}) {
  const [stage, setStage]=useState(1);
  const steps=concept.pathway;
  const main=channels[concept.id][0];
  const modeLabel={enzyme:'Enzyme turnover',binding:'Affinity capture',transport:'Transport and turnover'}[main.mode];
  if (!steps?.length) return null;
  return <section className="panel mechanism" aria-label="Interactive mechanism">
    <div className="mechanism-art"><Molecules stage={stage} mode={main.mode} occupancy={4}/><div className="molecule-key"><span><i/> Analyte</span><span><i/> Recognition site</span><span><i/> Optical signal</span></div></div>
    <div className="mechanism-copy"><div className="eyebrow">{modeLabel} · Schematic</div><h3>{steps[stage].title}</h3><p>{steps[stage].text}</p>
      <div className="stage-buttons" aria-label="Recognition pathway stages">{steps.map((s,i)=><button type="button" title={s.title} key={s.title} aria-pressed={i===stage} onClick={()=>setStage(i)}>{i+1}<span>{s.title}</span></button>)}</div>
      {!compact&&<p className="caption">Stylized molecular illustration. Positions, times, and dimensions are illustrative.</p>}
    </div>
  </section>;
}

export default function Twin({concept}) {
  const [settings,setSettings]=useState(twinDefaults);
  const [channelIndex,setChannel]=useState(0);
  const [stage,setStage]=useState(1);
  const result=simulate(concept.id, settings);
  const display=result.modeled[channelIndex] ?? result.modeled[0];
  const flags=result.modeled.flatMap(ch=>ch.flags.map(flag=>`${ch.name} · ${flag}`));
  return <div>
    <div className="section-intro"><div className="eyebrow"><FlaskConical size={16}/> Mathematical simulation</div><h2>Digital twin</h2><p>Run a reference sample through an illustrative optical transfer function. Reference levels are normalized. The compensation curve uses simulator-provided disturbance estimates.</p></div>
    <div className="twin-layout">
      <aside className="panel twin-controls">
        <div className="panel-title"><h3>Virtual bench</h3><button type="button" className="icon" title="Reset simulation" aria-label="Reset simulation" onClick={()=>{setSettings(twinDefaults);setStage(1);}}><RotateCcw size={17}/></button></div>
        {controls.filter(([key])=>key!=='second'||result.modeled.length>1).map(([key,name,min,max,unit])=><label className="slider" key={key}>
          <span>{key==='temperature'&&<Thermometer size={14}/>} {key==='light'&&<Sun size={14}/>} {key==='noise'&&<Waves size={14}/>} {name}<output>{settings[key]}{unit}</output></span>
          <input aria-label={name} type="range" min={min} max={max} value={settings[key]} onChange={e=>setSettings({...settings,[key]:+e.target.value})}/>
        </label>)}
      </aside>
      <div className="twin-output">
        <div className={`status-band ${result.valid?'good':'caution'}`} role="status"><CircleAlert size={17}/> {result.valid?'Within simulated measurement envelope':'Invalid measurement · result withheld'}{flags.length>0&&<ul>{flags.map(flag=><li key={flag}>{flag}</li>)}</ul>}</div>
        {result.modeled.length>1&&<div className="switchrow" aria-label="Signal channel">{result.modeled.map((ch,i)=><button className={i===channelIndex?'active':''} type="button" key={ch.name} onClick={()=>setChannel(i)} aria-pressed={i===channelIndex}>{ch.name}</button>)}</div>}
        <div className="metric-grid">
          {[
            ['Conventional estimate',result.valid?metric(display.base):'Withheld'],
            ['Corrected estimate',result.valid?metric(display.value):'Withheld'],
            ['Signed error',result.valid?metric(display.error,' pp'):'Withheld'],
            ['Uncertainty indicator',result.valid?`±${metric(display.uncertainty,' pp')}`:'Withheld'],
          ].map(([name,value])=><div className="panel metric" key={name}><span>{name}</span><strong>{value}</strong></div>)}
        </div>
        <div className="panel"><SignalPlot data={display} elapsed={settings.time} channel={display.name}/></div>
        {concept.id==='nephroratio'&&<div className="panel ratio-panel"><strong>Normalized paired-channel ratio</strong><p>{result.ratio?`${result.ratio.value.toFixed(2)} ± ${result.ratio.uncertainty.toFixed(2)} · virtual reference ${result.ratio.trueValue.toFixed(2)}`:'Withheld when either channel fails its guard.'}</p></div>}
        {concept.id==='triagearray'&&<p className="caption">Channels remain separate. The array withholds the combined read when either optical channel fails its guard.</p>}
        <p className="caption">The uncertainty indicator is an illustrative spread and penalty score in percentage points. Statistical coverage and sensor-specific calibration require bench data. Trained model evaluations are in the ML Lab.</p>
      </div>
    </div>
    <div className="panel twin-path">
      <Molecules stage={stage} mode={display.mode} occupancy={Math.round(display.trueValue/100*6)}/>
      <div><div className="eyebrow">Signal walkthrough</div><h3>{['Reference enters','Recognition takes place','Optical response develops','Electronics acquire the signal','Processing estimates the level','Quality gates control reporting'][stage]}</h3>
      <p>{concept.pathway?.[stage]?.text}</p>
      <div className="switchrow"><button type="button" disabled={!stage} onClick={()=>setStage(stage-1)}>Previous</button><button type="button" disabled={stage===5} onClick={()=>setStage(stage+1)}>Next stage</button><span className="caption">{stage+1} / 6</span></div></div>
    </div>
  </div>;
}
