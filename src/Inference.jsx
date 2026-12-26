import {useState} from 'react';
import {Beaker,RotateCcw} from 'lucide-react';
import {inferSynthetic} from './inference.mjs';
import {LoadState,useJson} from './widgets';

function Sandbox({model,config}){
  const bounds=model.feature_names.map(name=>config.feature_ranges[name]);
  const defaults=bounds.map(([a,b])=>String(+((a+b)/2).toFixed(4)));
  const [inputs,setInputs]=useState(defaults);
  const y=inferSynthetic(model,config,inputs.map(v=>v.trim()===''?NaN:Number(v)));
  const fmt=v=>Array.isArray(v)?v.map(fmt).join(' · '):Number(v).toFixed(Number.isInteger(v)?0:4);
  return <section className="panel text-panel block inference-panel">
    <div className="panel-title"><h2><Beaker size={22}/> Synthetic inference sandbox</h2><button type="button" className="icon" aria-label="Reset synthetic features" title="Reset synthetic features" onClick={()=>setInputs(defaults)}><RotateCcw size={17}/></button></div>
    <p className="caption">Enter the generator’s features to run the saved model and its conventional comparator locally. The bounds describe the synthetic generator. They do not describe limits of a physical sensor.</p>
    <div className="filter-grid block">{model.feature_names.map((name,i)=><label className="select-field" key={name}><span>{name.replaceAll('_',' ')}</span>
      <input type="number" min={bounds[i][0]} max={bounds[i][1]} step="any" value={inputs[i]} onChange={e=>setInputs(current=>current.map((v,j)=>j===i?e.target.value:v))}/>
      <small>{bounds[i].join(' to ')}</small></label>)}</div>
    {y?<div className="metric-grid live-metrics block" aria-live="polite">
      {[['Ridge model',y.ridge],['Conventional baseline',y.conventional],['Constant baseline',y.dummy],...(y.score==null?[]:[['Linear decision score',y.score]])].map(([label,v])=><div className="panel metric" key={label}><span>{label}</span><strong>{fmt(v)}</strong></div>)}
    </div>:<p className="status-band caution block" role="status">Outside the synthetic feature bounds. Prediction withheld.</p>}
    <p className="caption block">Comparator · {model.physics.formula}</p>
  </section>;
}
export default function Inference({id}){
  const base=`/ml/results/${id}`;
  const {data:model,error:modelError}=useJson(base+'/model.json');
  const {data:config,error:configError}=useJson(base+'/config.json');
  return model&&config?<Sandbox key={id} model={model} config={config}/>:<LoadState error={modelError??configError}/>;
}
