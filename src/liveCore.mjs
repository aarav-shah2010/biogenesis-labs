export const schema='biogenesis/v1';
export const channels=['r','g','b','clear'];
export const stationMap={
  glucotrace:['signal','white'],
  ferriscope:['test','control','white'],
  nephroratio:['albumin','creatinine','white'],
  lactapatch:['kinetics','white'],
  triagearray:['crp','pct','blank','white'],
  histaguard:['kinetics','white'],
  tearprism:['left','center','right','white'],
};
const origins=new Set(['device','simulated','unknown']);
const number=value=>value===''||value==null?NaN:Number(value);
const validCount=value=>Number.isInteger(value)&&value>=0&&value<=65535;
export function frameFrom(input,{transport='csv',receivedAt=new Date().toISOString()}={}){
  if(!input||input.schema!==schema||input.units!=='count'||!stationMap[input.profile]?.includes(input.station)) return null;
  const values=Array.isArray(input.raw)?input.raw.map(number):channels.map(key=>number(input[`raw_${key}`]));
  const dark=Array.isArray(input.dark)?input.dark.map(number):channels.map(key=>number(input[`dark_${key}`]));
  if(values.length!==4||dark.length!==4||!values.every(validCount)||!dark.every(validCount)) return null;
  const seq=number(input.seq), t_ms=number(input.t_ms), saturation=number(input.saturation);
  if(!Number.isInteger(seq)||seq<0||!Number.isFinite(t_ms)||t_ms<0||!Number.isInteger(saturation)||saturation<200||saturation>65535) return null;
  const device_id=String(input.device_id??'');
  if(!/^[a-zA-Z0-9_.-]{1,72}$/.test(device_id)) return null;
  const run_id=String(input.run_id??'legacy');
  if(!/^[a-zA-Z0-9_.-]{1,40}$/.test(run_id)) return null;
  const origin=origins.has(input.origin)?input.origin:'unknown';
  if(transport==='serial'&&origin!=='device') return null;
  const stamps=String(input.received_at??'');
  return {
    schema,origin,device_id,run_id,t_ms,seq,profile:input.profile,station:input.station,units:'count',
    raw:values,dark,saturation,gain:number(input.gain)||null,integration_ms:number(input.integration_ms)||null,
    received_at:stamps&&Number.isFinite(Date.parse(stamps))?new Date(stamps).toISOString():receivedAt,
    transport,
  };
}
export function parseCsv(text){
  const rows=[];
  let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const char=text[i];
    if(quoted){
      if(char==='"'&&text[i+1]==='"'){field+='"';i++;}
      else if(char==='"') quoted=false;
      else field+=char;
    } else if(char==='"'&&!field) quoted=true;
    else if(char===','){row.push(field);field='';}
    else if(char==='\n'){row.push(field.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];field='';}
    else field+=char;
  }
  if(quoted) throw new Error('CSV has an unterminated quoted field.');
  row.push(field.replace(/\r$/,''));if(row.some(Boolean)) rows.push(row);
  const [rawHeader,...entries]=rows;
  const header=rawHeader?.map(cell=>cell.trim().replace(/^\uFEFF/,''));
  if(!header?.includes('schema')||!header.includes('raw_clear')||!header.includes('station')) throw new Error('Use the BioGenesis bench CSV format.');
  const records=entries.map(cells=>cells.length===header.length?frameFrom(Object.fromEntries(header.map((key,i)=>[key,cells[i].trim()]))):null);
  return {records:records.filter(Boolean),rejected:records.filter(x=>!x).length};
}
export function parseJsonl(text,transport='import'){
  const frames=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{
    try {return frameFrom(JSON.parse(line),{transport});}catch{return null;}
  });
  return {records:frames.filter(Boolean),rejected:frames.filter(x=>!x).length};
}
export function syntheticFrame(profile,seq){
  const order=stationMap[profile];
  const i=seq%order.length;
  const cycle=Math.floor(seq/order.length);
  const station=order[i],time=seq*320;
  const fraction=station==='white'?1:.43+i*.10+.16*Math.sin((cycle+i)/2.2);
  const dark=channels.map((_,j)=>Math.round(45+5*j+4*Math.sin(seq*.3+j)));
  const raw=[8000,8700,6500,14200].map((v,j)=>Math.round(v*fraction+dark[j]+45*Math.sin(seq*.41+j)));
  return frameFrom({schema,origin:'simulated',device_id:`sim-${profile}`,run_id:"simulation",t_ms:time,seq,profile,station,units:'count',raw,dark,saturation:21504,gain:4,integration_ms:50.4},{transport:'simulation'});
}
export const corrected=frame=>frame.raw.map((value,i)=>Math.max(0,value-frame.dark[i]));
export function failQuality(frame){
  if(frame.raw.some(value=>value/frame.saturation>.94))return 'Clipping risk';
  if(frame.dark[3]>.14*frame.saturation)return 'High ambient signal';
  if(corrected(frame)[3]<160)return 'Low signal';
  return null;
}
export const originName=frames=>{
  if(!frames.length) return 'Awaiting data';
  const unique=new Set(frames.map(f=>f.origin));
  if(unique.size>1)return 'Mixed origin';
  return {device:'Reported device capture',simulated:'Simulated result',unknown:'Unverified origin'}[[...unique][0]];
};
const batchKey=f=>`${f.device_id}/${f.run_id}/${f.origin}/${f.profile}/${f.gain}/${f.integration_ms}`;
export const referenceFor=(frame,refs)=>refs.get(batchKey(frame));
export function whiteReferences(frames){
  const refs=new Map();
  for(const frame of frames)if(frame.station==='white'&&!failQuality(frame)&&corrected(frame).every(value=>value>160))refs.set(batchKey(frame),frame);
  return refs;
}
export function referenceIndex(frame,white){
  if(!white||failQuality(frame)) return null;
  const base=corrected(white)[3];
  return base>160?corrected(frame)[3]/base:null;
}
export function estimateSpread(records,reference){
  const values=records.map(f=>referenceIndex(f,reference)).filter(v=>v!==null);
  if(values.length<3) return null;
  const average=values.reduce((acc,v)=>acc+v,0)/values.length;
  return Math.sqrt(values.reduce((acc,v)=>acc+(v-average)**2,0)/(values.length-1));
}
export function csvText(frames,refs){
  const header=['schema','origin','device_id','run_id','t_ms','seq','profile','station','units','saturation','gain','integration_ms','received_at','transport',...channels.map(key=>'raw_'+key),...channels.map(key=>'dark_'+key)];
  const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const body=frames.map(frame=>[
    ...header.slice(0,14).map(key=>frame[key]),...frame.raw,...frame.dark,
    ...corrected(frame),referenceIndex(frame,referenceFor(frame,refs))?.toFixed(6)??'',failQuality(frame)??'pass'
  ].map(quote).join(','));
  return [header.concat(channels.map(key=>'corrected_'+key),['relative_clear','quality']).join(','),...body].join('\n')+'\n';
}
