import {useEffect,useState} from 'react';
import {CheckCircle2,CircleAlert,Download,ExternalLink,FileCode2,FileText,FolderArchive,PackageOpen} from 'lucide-react';
import {prettyKey, localJson} from './content';

export function useJson(path) {
  const [entry,set]=useState({path:null,data:null,error:null});
  useEffect(()=>{
    let active=true;
    const record=(data,error)=>{if(active) set({path,data,error});};
    localJson(path).then(data=>record(data,null),error=>record(null,error.message));
    return ()=>{active=false;};
  },[path]);
  return entry.path===path ? entry : {data:null,error:null};
}
export function useStored(key,defaultValue) {
  const [value,set]=useState(()=>{
    try { const raw=localStorage.getItem(key); return raw ? JSON.parse(raw) : defaultValue; }
    catch { return defaultValue; }
  });
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* storage may be inaccessible */}},[key,value]);
  return [value,set];
}

export function Intro({tag,title,children,actions}) {
  return <header className="page-intro">
    <div><div className="eyebrow">{tag}</div><h1>{title}</h1>{children&&<p>{children}</p>}</div>
    {actions&&<div className="intro-actions">{actions}</div>}
  </header>;
}
export function Evidence({kind='proposal'}) {
  const labels={published:'Published evidence',proposal:'Engineering proposal',simulated:'Simulated result',measured:'Physically measured'};
  return <span className={`evidence ${kind}`}><i/>{labels[kind]}</span>;
}
export function Empty({children}) {return <p className="empty"><PackageOpen size={18}/>{children}</p>;}
export function LoadState({error}) {return error?<p className="empty" role="alert"><CircleAlert size={18}/>{error}</p>:<p className="empty" role="status">Loading local records…</p>;}
export function SourceList({references=[]}) {
  return <div className="references">{references.map((ref,index)=><article className="panel reference" key={ref.url+index}>
    <span className="eyebrow">{ref.date} {ref.doi&&`· ${ref.doi}`}</span>
    <h3><a href={ref.url} target="_blank" rel="noreferrer">{ref.title} <ExternalLink size={15}/></a></h3>
    <p className="caption">{Array.isArray(ref.authors)?ref.authors.join(', '):ref.authors}</p><p>{ref.note}</p>
  </article>)}</div>;
}
export function Table({head,rows,caption}) {
  return <div className="table-wrap"><table>{caption&&<caption>{caption}</caption>}<thead><tr>{head.map(text=><th scope="col" key={text}>{text}</th>)}</tr></thead><tbody>{rows.map((row,y)=><tr key={y}>{row.map((cell,x)=>x===0?<th key={x} scope="row">{cell}</th>:<td key={x}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
export function FileList({files=[],limit=Infinity}) {
  if(!files.length) return <Empty>No files found in the local catalog.</Empty>;
  return <div className="file-list">{files.slice(0,limit).map(file=>{
    const Icon=file.extension==='zip'?FolderArchive:['js','py','ino','json'].includes(file.extension)?FileCode2:FileText;
    return <a href={file.url} key={file.url} download className="file-row"><Icon size={18}/><span><strong>{file.label||file.name}</strong><small>{file.extension.toUpperCase()} · {Math.round(file.bytes/1024)||'<1'} KB</small></span><Download size={17}/></a>;
  })}</div>;
}
export function StageList({items}) {
  return <div className="stage-list">{items?.map(({title,text},index)=><div key={title}><span>{index+1}</span><div><strong>{title}</strong><p>{text}</p></div></div>)}</div>;
}
export function Status({pass,children}) {const Icon=pass?CheckCircle2:CircleAlert;return <span className={`status-text ${pass?'good':'caution'}`}><Icon size={16}/>{children}</span>;}
export function Cards({items}) {return <div className="cards">{items?.map(item=><article className="panel detail-card" key={item.title||item.name}><h3>{item.title||item.name}</h3><p>{item.text||item.comparison}</p>{item.url&&<a className="text-link" href={item.url} rel="noreferrer" target="_blank">View source <ExternalLink size={14}/></a>}</article>)}</div>;}
export function Fields({record,omit=[]}) {return <dl className="fields">{Object.entries(record??{}).filter(([k,v])=>!omit.includes(k)&&v!=null).map(([key,value])=><div key={key}><dt>{prettyKey(key)}</dt><dd>{Array.isArray(value)?value.join(', '):String(value)}</dd></div>)}</dl>;}
