import {useEffect,useMemo,useRef,useState} from 'react';
import {Activity,Check,Download,FileUp,Pause,Play,Radio,RotateCcw,ScanLine} from 'lucide-react';
import {Evidence,Status,Table} from './widgets';
import {channels,corrected,csvText,estimateSpread,failQuality,frameFrom,originName,parseCsv,parseJsonl,referenceFor,referenceIndex,stationMap,syntheticFrame,whiteReferences} from './liveCore.mjs';

const MAX=10000;
const modes={idle:'Idle',serial:'USB serial',simulation:'Simulation',import:'File import',replay:'Replay'};
const channelNames=['Red','Green','Blue','Clear'];
const palette=['#f39694','#a9ebad','#a9c7ff','#f5cf91'];
const format=value=>value==null?'—':value.toFixed(3);
function download(file,text,mime){
  const url=URL.createObjectURL(new Blob([text],{type:mime}));
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=file;
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Trace({frames,view,references}){
  const history=frames.slice(-90);
  const ratio=view==='normalized';
  const x=i=>55+i/Math.max(1,history.length-1)*615;
  const maximum=ratio?Math.max(1.2,...history.map(f=>referenceIndex(f,referenceFor(f,references))??0)):Math.max(200,...history.map(f=>f.saturation));
  const y=v=>156-(v/maximum)*129;
  const series=(ratio?['White-relative clear']:channelNames).map((name,i)=>{
    let open=false;
    const path=history.map((f,j)=>{
      const value=ratio?referenceIndex(f,referenceFor(f,references)):view==='corrected'?corrected(f)[i]:f.raw[i];
      if(value===null){open=false;return '';}
      const item=`${open?'L':'M'}${x(j).toFixed(2)} ${y(value).toFixed(2)}`;
      open=true;
      return item;
    }).join(' ');
    return {name,path,palette:ratio?'#91ebd1':palette[i]};
  });
  return <figure className="signal-figure live-trace">
    <figcaption><span><Activity size={16}/> {ratio?'Normalized reflectance index':'RGBC sample history'}</span><span className="caption">Last {history.length} captures</span></figcaption>
    <svg viewBox="0 0 700 183" role="img" aria-label={`Recent ${ratio?'normalized reflectance':view+' detector counts'} over successive captures`}>
      {[0,.25,.5,.75,1].map(value=><g key={value}><line x1="55" x2="670" y1={y(maximum*value)} y2={y(maximum*value)} stroke="#344d51"/><text x="47" y={y(maximum*value)+4} textAnchor="end">{ratio?(value*maximum).toFixed(2):Math.round(maximum*value)}</text></g>)}
      {series.map(s=><path key={s.name} d={s.path} fill="none" stroke={s.palette} strokeWidth="2.1" strokeLinejoin="round"/>)}
      <text x="362" y="180" textAnchor="middle">Capture order</text>
    </svg>
    <div className="dot-legend">{series.map(s=><span key={s.name}><i style={{background:s.palette}}/>{s.name}</span>)}</div>
  </figure>;
}
export default function LiveLab({concepts}){
  const [profile,setProfile]=useState(concepts[0].id);
  const [mode,setMode]=useState('idle');
  const [frames,setFrames]=useState([]);
  const [recording,setRecording]=useState([]);
  const [running,setRunning]=useState(false);
  const [log,setLog]=useState([]);
  const [note,setNote]=useState('');
  const [trace,setTrace]=useState('raw');
  const [selectedStation,setStation]=useState('all');
  const [error,setError]=useState('');
  const [connecting,setConnecting]=useState(false);
  const [limitHit,setLimitHit]=useState(false);
  const [runId,setRunId]=useState(0);
  const connection=useRef(null);
  const input=useRef(null);
  const seq=useRef(0);
  const replay=useRef(0);
  const live=useRef(true);
  const importSeq=useRef(0);
  function event(message){setLog(state=>[...state.slice(-199),{time:new Date().toISOString(),message}]);}
  function append(batch){
    setFrames(current=>{
      if(current.length+batch.length>MAX) return [...current,...batch].slice(-MAX);
      return [...current,...batch];
    });
  }
  function switchMode(next){
    importSeq.current++;
    setMode(next);
    setError('');
    setLimitHit(false);
    setFrames([]);
    setStation('all');
    setRunning(false);
    seq.current=0;
    replay.current=0;
    setRunId(current=>current+1);
  }
  useEffect(()=>()=>{
    live.current=false;
    const session=connection.current;
    if(session){session.stop=true;session.reader?.cancel().catch(()=>{});}
  },[]);
  useEffect(()=>{
    if(!running||mode!=='simulation') return;
    const timer=setInterval(()=>append([syntheticFrame(profile,seq.current++)]),320);
    return ()=>clearInterval(timer);
  },[running,mode,profile,runId]);
  useEffect(()=>{
    if(!running||mode!=='replay')return;
    const timer=setInterval(()=>{
      if(replay.current>=recording.length){setRunning(false);event('Replay completed.');return;}
      const frame=recording[replay.current++];
      append([{...frame,transport:'replay'}]);
    },160);
    return ()=>clearInterval(timer);
  },[running,mode,recording,runId]);
  useEffect(()=>{
    if(frames.length>=MAX&&!limitHit){setLimitHit(true);event('Capture history holds the most recent 10,000 records. Export to retain it.');}
  },[frames.length,limitHit]);
  async function connect(){
    if(!navigator.serial){setError('Web Serial requires a supported Chromium desktop browser on localhost. Use CSV import or simulation on this browser.');return;}
    switchMode('serial');
    setConnecting(true);
    const session={stop:false,port:null,reader:null};
    connection.current=session;
    try{
      session.port=await navigator.serial.requestPort();
      if(session.stop) return;
      await session.port.open({baudRate:115200});
      if(session.stop) return;
      session.reader=session.port.readable.getReader();
      setConnecting(false);setRunning(true);event('USB optical reader connected.');
      const decoder=new TextDecoder();
      let rest='',bad=0;
      while(!session.stop){
        const {value,done}=await session.reader.read();
        if(done)break;
        const chunks=(rest+decoder.decode(value,{stream:true})).split('\n');
        rest=chunks.pop()??'';
        if(rest.length>8192){rest='';bad++;}
        const accepted=[];
        for(const line of chunks){
          if(!line.trim())continue;
          try{
            const obj=JSON.parse(line);
            if(obj.type==='log'){event(`Device · ${String(obj.message??'').slice(0,240)}`);continue;}
            const record=frameFrom(obj,{transport:'serial'});
            if(record) accepted.push(record);else bad++;
          }catch{bad++;}
        }
        if(accepted.length)append(accepted);
      }
      if(bad&&!session.stop&&live.current)event(`Ignored ${bad} malformed serial records.`);
    }catch(err){if(!session.stop&&live.current)setError(err.name==='NotFoundError'?'No serial port selected.':`Serial connection · ${err.message}`);}
    finally{
      try{session.reader?.releaseLock();}catch{/* no active lock */}
      try{await session.port?.close();}catch{/* port may already be closed */}
      if(connection.current===session) connection.current=null;
      if(live.current){setRunning(false);setConnecting(false);event('Serial session ended.');}
    }
  }
  function disconnect(){
    const session=connection.current;
    if(!session)return;
    session.stop=true;
    session.reader?.cancel().catch(()=>{});
  }
  async function loadText(name,getText) {
    const next=++importSeq.current;
    try{
      const text=await getText();
      if(next!==importSeq.current||!live.current) return;
      const result=name.toLowerCase().endsWith('.jsonl')?parseJsonl(text):parseCsv(text);
      if(!result.records.length) throw Error('No valid optical frames found.');
      switchMode('import');
      setRecording(result.records.slice(-MAX));
      setFrames(result.records.slice(-MAX));
      setProfile(result.records[0].profile);
      event(`Imported ${result.records.length} captures from ${name}${result.rejected?` · ${result.rejected} invalid records omitted`:''}.`);
    }catch(err){if(next===importSeq.current&&live.current)setError(err.message);}
  }
  const importFile=file=>{
    if(!file)return;
    if(file.size>12*1024*1024){setError('Choose a bench log under 12 MB.');return;}
    loadText(file.name,()=>file.text());
  };
  const loadExample=()=>loadText(`${profile}_demo.csv`,async()=>{
    const response=await fetch(`/firmware/examples/${profile}_demo.csv`);
    if(!response.ok)throw Error('The example CSV could not be loaded.');
    return response.text();
  });
  const scoped=useMemo(()=>frames.filter(f=>f.profile===profile),[frames,profile]);
  const displayed=useMemo(()=>scoped.filter(f=>selectedStation==='all'||f.station===selectedStation),[scoped,selectedStation]);
  const refs=useMemo(()=>whiteReferences(scoped),[scoped]);
  const newest=displayed.at(-1);
  const white=newest?referenceFor(newest,refs):null;
  const normalized=newest?referenceIndex(newest,white):null;
  const quality=newest?failQuality(newest):null;
  const comparable=useMemo(()=>newest?scoped.filter(f=>f.station===newest.station&&f.device_id===newest.device_id&&f.run_id===newest.run_id&&f.origin===newest.origin&&f.gain===newest.gain&&f.integration_ms===newest.integration_ms).slice(-12):[],[scoped,newest]);
  const spread=estimateSpread(comparable,white);
  const liveSerial=mode==='serial'&&(running||connecting);
  const onSim=()=>{switchMode('simulation');setRunning(true);event('Dry-reference simulation started.');};
  const startReplay=()=>{switchMode('replay');setRunning(true);event('Replay started at 160 ms per capture.');};
  const saveReplay=()=>{setRecording([...frames]);event(`Queued ${frames.length} captures for replay.`);};
  const exportJsonl=()=>{
    download(`${profile}-optical.jsonl`,scoped.map(f=>JSON.stringify({...f,corrected:corrected(f),relative_clear:referenceIndex(f,referenceFor(f,refs)),quality:failQuality(f)??'pass'})).join('\n')+'\n','application/x-ndjson');
    event('Exported optical JSONL capture.');
  };
  const exportCsv=()=>{
    download(`${profile}-optical.csv`,csvText(scoped,refs),'text/csv');
    event('Exported optical CSV capture.');
  };
  const showMeasured=mode==='serial'&&newest?.origin==='device';
  return <div className="live-lab">
    <section className="panel text-panel live-toolbar">
      <div className="section-title"><div><div className="eyebrow"><Radio size={16}/> {modes[mode]} · {running?'Streaming':connecting?'Connecting':'Ready'}</div><h2>{originName(scoped)}</h2></div>
      <label className="select-field compact-select"><span>Instrument</span><select value={profile} onChange={e=>{setProfile(e.target.value);setStation('all');if(mode==='simulation'){setFrames([]);seq.current=0;}}}>{concepts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
      <div className="live-actions">
        <button className="button primary" type="button" onClick={liveSerial?disconnect:connect}><Radio size={17}/> {liveSerial?'Disconnect USB':'Connect USB'}</button>
        <button className="button secondary" type="button" aria-pressed={mode==='simulation'&&running} disabled={liveSerial} onClick={mode==='simulation'&&running?()=>setRunning(false):onSim}>{mode==='simulation'&&running?<Pause size={16}/>:<Play size={16}/>} {mode==='simulation'&&running?'Stop simulation':'Run simulation'}</button>
        <button className="button secondary" type="button" disabled={liveSerial} onClick={()=>input.current.click()}><FileUp size={16}/> Import CSV or JSONL</button>
        <button className="button secondary" type="button" disabled={liveSerial} onClick={loadExample}>Load example</button>
        <button className="button secondary" type="button" disabled={liveSerial||!recording.length} onClick={mode==='replay'&&running?()=>{setRunning(false);event('Replay stopped.');}:startReplay}><RotateCcw size={16}/> {mode==='replay'&&running?'Stop replay':'Replay recording'}</button>
        <input hidden ref={input} type="file" accept=".csv,.jsonl,text/csv,application/x-ndjson" onChange={e=>{importFile(e.target.files[0]);e.target.value='';}}/>
      </div>
      {!!error&&<p className="status-band caution" role="alert">{error}</p>}
      <p className="caption">Use only dry optical reference cards. A captured reading describes the card and detector, with no biomarker concentration or diagnosis.</p>
    </section>
    <div className="metric-grid live-metrics">
      <article className="panel metric"><span>Captures · current instrument</span><strong>{scoped.length.toLocaleString()}</strong></article>
      <article className="panel metric"><span>Current device and zone</span><strong>{newest?.station??'—'}</strong><span>{newest?.device_id??'Waiting for a capture'}</span></article>
      <article className="panel metric"><span>Clear / white reference</span><strong>{format(normalized)}</strong><span>{white?`White capture #${white.seq}`:'White reference needed'}</span></article>
      <article className="panel metric"><span>Repeatability spread, SD</span><strong>{format(spread)}</strong><span>{comparable.length} recent reads of the same zone</span></article>
    </div>
    <section className="panel text-panel">
      <div className="panel-title"><h2><Activity size={22}/> Optical signal</h2>{showMeasured?<Evidence kind="measured"/>:newest?.origin==='simulated'?<Evidence kind="simulated"/>:null}</div>
      <div className="live-actions block">
        <div className="switchrow" aria-label="Trace data">{[['raw','Raw RGBC'],['corrected','Dark-corrected'],['normalized','White-normalized']].map(([key,label])=><button key={key} type="button" aria-pressed={trace===key} onClick={()=>setTrace(key)}>{label}</button>)}</div>
        <label className="select-field compact-select"><span>Read zone</span><select value={selectedStation} onChange={e=>setStation(e.target.value)}><option value="all">All zones</option>{stationMap[profile].map(s=><option key={s}>{s}</option>)}</select></label>
      </div>
      <Trace frames={displayed} view={trace} references={refs}/>
      <Status pass={!!newest&&!quality}>{quality??(newest?'Optical envelope passed':'Awaiting a frame')}</Status>
      {quality&&<p className="caption">Normalized estimate withheld for this read.</p>}
      <p className="caption">The spread is the observed dispersion of recent reads from the same zone. Use stationary repeats and a fixed card to estimate repeatability. The dashboard’s quality rule checks detector saturation, ambient level and minimum signal. Trained models are available in the ML Lab for matching synthetic inputs.</p>
    </section>
    <section className="panel text-panel block">
      <div className="panel-title"><h2><ScanLine size={21}/> Experiment record</h2><span className="caption">{recording.length} queued for replay</span></div>
      <label className="select-field block"><span>Experiment note</span><textarea rows="2" value={note} onChange={e=>setNote(e.target.value)} placeholder="Card ID, enclosure revision, and light condition"/></label>
      <div className="live-actions block">
        <button type="button" className="button secondary" disabled={!note.trim()} onClick={()=>{event(note.trim());setNote('');}}><Check size={16}/> Add note</button>
        <button type="button" className="button secondary" disabled={!frames.length} onClick={saveReplay}>Queue current capture</button>
        <button type="button" className="button secondary" disabled={!scoped.length} onClick={exportCsv}><Download size={16}/> Export CSV</button>
        <button type="button" className="button secondary" disabled={!scoped.length} onClick={exportJsonl}>Export JSONL</button>
        <button type="button" className="button secondary" disabled={!log.length} onClick={()=>download('optical-session.txt',log.map(item=>`${item.time} · ${item.message}`).join('\n'),'text/plain')}>Export notes</button>
      </div>
      <ul className="live-log">{log.slice(-6).reverse().map((item,i)=><li key={item.time+i}><time dateTime={item.time}>{new Date(item.time).toLocaleTimeString()}</time>{item.message}</li>)}</ul>
      {!!displayed.length&&<Table head={['Zone','Capture','Illuminated clear','Dark clear','Origin']} rows={displayed.slice(-5).reverse().map(f=>[f.station,f.seq,f.raw[3],f.dark[3],f.origin])}/>}
    </section>
  </div>;
}
