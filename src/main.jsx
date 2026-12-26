import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity,BookOpen,Box,ChevronRight,CircleHelp,Download,FlaskConical,GitCompareArrows,Home as HomeIcon,Menu,Radio,Scale,Trophy,X} from 'lucide-react';
import {concepts,getConcept} from './content';
import {Intro,useJson} from './widgets';
import Dossier from './Dossier';
import {Explorer,Engineering,MachineLearning,Downloads,Library} from './Workspace';
import {Compare,Decision} from './Decisions';
import Competition from './Competition';
import LiveLab from './LiveLab';
import {getNeedleFree, needleFree} from '../data/needle-free.mjs';
import {NeedleFreeHome, NeedleFreeIdea, NeedleFreeTsa} from './NeedleFree';
import './style.css';
import './needle-free.css';

const nav=[
  ['Studio',[
    ['home','Overview',HomeIcon],
    ...needleFree.map(idea=>[`idea/${idea.id}`,idea.name,FlaskConical]),
    ['tsa','TSA project',Trophy],
  ]],['Original studio',[
    ['explore','Concept Explorer',FlaskConical],['compare','Comparison Center',GitCompareArrows],
  ]],['Workspaces',[
    ['engineering','Engineering Workbench',Box],['ml','Machine Learning Lab',Activity],['live','Live Sensor Lab',Radio],
  ]],['Project',[
    ['decision','Decision Room',Scale],['competition','Competition Strategy',Trophy],['library','Research Library',BookOpen],['downloads','Download Center',Download],
  ]],
];
const parse=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
function useRoute(){
  const [route,setRoute]=useState(parse);
  useEffect(()=>{const change=()=>setRoute(parse());window.addEventListener('hashchange',change);return ()=>window.removeEventListener('hashchange',change);},[]);
  return route;
}
function Brand(){
  return <a href="#/" className="brand" aria-label="BioGenesis Labs home"><span className="brand-mark"><i/><i/><i/></span><span><strong>BioGenesis<span> Labs</span></strong><small>Biosensor Innovation Studio</small></span></a>;
}
function Navigation({page,id,open,onClose}) {
  return <>
    {open&&<button className="nav-overlay" type="button" onClick={onClose} aria-label="Close navigation"/>}
    <aside className={`navigation ${open?'nav-open':''}`}>
      <Brand/>
      <div className="nav-links">{nav.slice(0,1).map(([group,links])=><nav key={group} aria-label={group}>{group==="Studio"?<h2>{group}</h2>:null}<div className="nav-group">{links.map(([route,label,Icon])=><a key={route} href={route==='home'?'#/':`#/${route}`} onClick={onClose} aria-current={(page===route||route===`${page}/${id}`||(page==='concept'&&route==='explore'))?'page':undefined}><Icon size={18} strokeWidth={1.75}/><span>{label}</span></a>)}</div></nav>)}
        <details className="studio-archive" open={page!=='home'&&page!=='idea'&&page!=='tsa'}>
          <summary>Original workspaces</summary>
          {nav.slice(1).map(([group,links])=><nav key={group} aria-label={group}><h2>{group}</h2><div className="nav-group">{links.map(([route,label,Icon])=>
            <a key={route} href={`#/${route}`} onClick={onClose} aria-current={page===route?'page':undefined}><Icon size={18} strokeWidth={1.75}/><span>{label}</span></a>)}</div></nav>)}
        </details>
      </div>
      <div className="nav-footer"><span className="state-dot"/> Offline workspace</div>
    </aside>
  </>;
}
function App(){
  const route=useRoute();
  const [page='home',id,section]=route;
  const key=route.join('/');
  const [open,setOpen]=useState(false);
  const main=useRef(null);
  const first=useRef(true);
  const {data:catalog,error}=useJson('/asset-catalog.json');
  const concept=getConcept(id);
  const idea=getNeedleFree(id);
  const label=nav.flatMap(x=>x[1]).find(x=>x[0]===page)?.[1]??idea?.name??concept?.name??'Studio';
  useEffect(()=>{
    document.title=`${label} | BioGenesis Labs`;
    window.scrollTo({top:0,left:0,behavior:'instant'});
    if(first.current) first.current=false;
    else main.current?.focus({preventScroll:true});
  },[key,label]);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape') setOpen(false);};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[]);
  let view;
  switch(page){
    case 'home': view=<NeedleFreeHome/>;break;
    case 'idea': if(idea) view=<NeedleFreeIdea key={id} idea={idea} section={section} catalog={catalog} error={error}/>;break;
    case 'tsa': view=<NeedleFreeTsa/>;break;
    case 'explore': view=<Explorer/>;break;
    case 'concept': if(concept) view=<Dossier key={concept.id} concept={concept} section={section} catalog={catalog}/>;break;
    case 'engineering': view=<Engineering id={id} catalog={catalog}/>;break;
    case 'ml': view=<MachineLearning id={id}/>;break;
    case 'live': view=<><Intro tag="Hardware integration" title="Live Sensor Lab">Connect the demonstration hardware over USB or reproduce a bench session from local files.</Intro><LiveLab concepts={concepts}/></>;break;
    case 'compare': view=<Compare/>;break;
    case 'decision': view=<Decision/>;break;
    case 'competition': view=<Competition id={id} section={section} catalog={catalog}/>;break;
    case 'library': view=<Library/>;break;
    case 'downloads': view=<Downloads catalog={catalog} error={error}/>;break;
  }
  return <div className="app">
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();main.current?.focus();}}>Skip to content</a>
    <Navigation page={page} id={id} open={open} onClose={()=>setOpen(false)}/>
    <div className="body">
      <header className="topbar"><div><button className="icon mobile-menu" type="button" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={22}/>:<Menu size={22}/>}</button><a href="#/" className="top-home">Studio</a><ChevronRight size={14}/><span>{label}</span></div><a className="top-guidance" href="#/tsa"><CircleHelp size={17}/> Competition guidance</a></header>
      <main id="main" tabIndex="-1" ref={main}>{view??<Intro tag="Workspace" title="Page unavailable" actions={<a href="#/" className="button primary">Innovation Lab</a>}>Open a workspace from the navigation.</Intro>}</main>
      <footer className="site-footer"><span>BioGenesis Labs</span><span>Educational research and engineering studio</span><a href="#/library">Research sources</a></footer>
    </div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
