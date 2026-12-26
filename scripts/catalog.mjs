import {copyFile,mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {basename,extname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {identity} from '../data/assessment.mjs';
import {modeledIdeas} from '../data/needle-free.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const pub=join(root,'public');
const allConcepts=[...identity,...modeledIdeas];
const ids=new Set(allConcepts.map(c=>c.id));
const skip=new Set(['__pycache__','.DS_Store']);
async function walk(folder){
  const entries=await readdir(folder,{withFileTypes:true});
  const files=await Promise.all(entries.filter(e=>!skip.has(e.name)).map(e=>e.isDirectory()?walk(join(folder,e.name)):[join(folder,e.name)]));
  return files.flat().sort();
}
async function copy(src,dst){
  await mkdir(join(dst,'..'),{recursive:true});
  await copyFile(src,dst);
}
const documentation=await walk(join(root,'docs'));
const firmware=await walk(join(root,'firmware'));
await Promise.all([
  ...documentation.map(f=>copy(f,join(pub,'docs',relative(join(root,'docs'),f)))),
  ...firmware.map(f=>copy(f,join(pub,'firmware',relative(join(root,'firmware'),f)))),
  copy(join(root,'ml','README.md'),join(pub,'ml','METHODS.md')),
  copy(join(root,'ml','SCHEMA.md'),join(pub,'ml','SCHEMA.md')),
  copy(join(root,'README.md'),join(pub,'docs','LOCAL-SETUP.md')),
  ...identity.flatMap(({id})=>['metrics.json','model.json','parity.svg','shift.svg'].map(file=>copy(join(root,'ml','outputs',id,file),join(pub,'ml','results',id,file)))),
  ...identity.map(({id})=>copy(join(root,'ml','concepts',id,'config.json'),join(pub,'ml','results',id,'config.json'))),
]);
execFileSync('python3',['-c',`
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path("firmware")
with ZipFile("public/firmware/pico-optical-starter.zip", "w", ZIP_DEFLATED) as z:
    for path in sorted(root.rglob("*")):
        if path.is_file() and "__pycache__" not in path.parts and not path.name.startswith("."):
            z.write(path, path.relative_to(root))
`],{cwd:root});
execFileSync('python3',[join(root,'scripts','package-source.py')],{cwd:root});
const files=[];
const concepts=new Map(allConcepts.map(row=>[row.id,row.name]));
const priority={
  'engineering-package.zip':0,'exhibition-package.zip':0,'PRINT.md':1,'engineering-drawing.svg':2,'reference-cards.svg':3,'assembly.glb':4,'assembly.step':5,'manifest.json':6,
};
for(const [folder,category] of [['cad','CAD'],['ml','Machine learning'],['firmware','Firmware'],['docs','Documentation']]){
  for(const path of await walk(join(pub,folder))){
    const parts=relative(pub,path).split('/');
    const name=basename(path);
    const part2=parts[1];
    const exhibit=folder==='cad'&&part2.startsWith('display-');
    let concept=folder==='cad'?part2:null;
    if(folder==='ml') concept=part2==='results'?parts[2]:name.replace(/\.(zip|csv)$/,'');
    if(folder==='firmware'&&part2==='examples') concept=name.replace(/_demo\.(csv|jsonl)$/,'');
    if(!ids.has(concept)&&!exhibit) concept=null;
    const stem=concepts.get(concept)??(exhibit?`${concepts.get(concept.slice(8))} exhibit`:null);
    const preferred={'PRINT.md':'Print and assembly manifest','engineering-package.zip':'Complete engineering package','exhibition-package.zip':'Scaled exhibit package','engineering-drawing.svg':'Dimensioned engineering drawing','reference-cards.svg':'Print-scale dry reference cards','assembly.glb':'Placed GLB assembly','assembly.step':'Placed STEP assembly','manifest.json':'Geometry and validation manifest','generate.py':'Parametric CadQuery source','designs.json':'CAD dimensions and configuration','requirements.txt':'CAD dependencies','pico-optical-starter.zip':'Pico optical firmware starter'};
    const label=[stem,preferred[name]??name].filter(Boolean).join(' · ');
    const fileInfo=await stat(path);
    if(fileInfo.size===0) throw Error(`Empty artifact: ${path}`);
    files.push({name,label,category:exhibit?'Exhibit':category,concept,extension:extname(path).slice(1),url:'/'+parts.map(encodeURIComponent).join('/'),bytes:fileInfo.size});
  }
}
const categories=new Map([['CAD',1],['Exhibit',2],['Machine learning',3],['Firmware',4],['Documentation',5]]);
files.sort((a,b)=>categories.get(a.category)-categories.get(b.category)||String(a.concept??'').localeCompare(String(b.concept??''))||(priority[a.name]??10)-(priority[b.name]??10)||a.name.localeCompare(b.name));
const requireFile=url=>{
  if(!files.some(f=>f.url===url)) throw Error(`Required artifact absent: ${url}`);
};
for(const {id} of identity){
  const manifest=JSON.parse(await readFile(join(pub,'cad',id,'manifest.json'),'utf8'));
  for(const file of ['assembly.glb','assembly.step','engineering-package.zip','engineering-drawing.svg','reference-cards.svg']) requireFile(`/cad/${id}/${file}`);
  for(const part of manifest.parts.filter(part=>part.printable)) for(const ext of ['stl','step']) requireFile(`/cad/${id}/${part.id}.${ext}`);
  requireFile(`/ml/${id}.zip`);
  requireFile(`/firmware/examples/${id}_demo.csv`);
}
for(const {id} of modeledIdeas){
  const manifest=JSON.parse(await readFile(join(pub,'cad',id,'manifest.json'),'utf8'));
  for(const file of ['assembly.glb','assembly.step','engineering-package.zip','manifest.json']) requireFile(`/cad/${id}/${file}`);
  for(const part of manifest.parts.filter(part=>part.printable)){
    for(const ext of ['stl','step']) requireFile(`/cad/${id}/${part.id}.${ext}`);
  }
}
for(const id of ['glucotrace','nephroratio']) requireFile(`/cad/display-${id}/assembly.glb`);
await writeFile(join(pub,'asset-catalog.json'),JSON.stringify(files,null,2)+'\n');
console.log(`Indexed ${files.length} verified, nonempty download paths.`);
