import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFile,stat} from 'node:fs/promises';
import {criteria,defaults,initialConstraints,identity,rankConcepts} from '../data/assessment.mjs';
import {channels as twinChannels,simulate,twinDefaults} from '../src/model.mjs';
import {channels,corrected,csvText,failQuality,frameFrom,originName,parseCsv,parseJsonl,referenceFor,referenceIndex,stationMap,syntheticFrame,whiteReferences} from '../src/liveCore.mjs';
import {inferSynthetic} from '../src/inference.mjs';

const root=new URL('../',import.meta.url);
const json=async(path)=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const [a,b,hardware,competition,designs,catalog]=await Promise.all(
  ['data/science-a.json','data/science-b.json','data/hardware.json','data/competition.json','cad/designs.json','public/asset-catalog.json'].map(json)
);
const ids=identity.map(c=>c.id);

test('all concepts resolve to original dossiers, paired evidence, seven phases and 20 prompts',()=>{
  assert.deepEqual([...a,...b].map(c=>c.id),ids);
  for(const item of [...a,...b]){
    assert.equal(item.pathway.length,6);
    assert.ok(item.references.length>=3);
    assert.equal(item.novelty.length,3);
    assert.ok(item.references.every(ref=>/^https:\/\//.test(ref.url)&&ref.authors&&ref.date));
    assert.ok(item.datasets.length>=1);
    assert.ok(hardware[item.id].bom.some(row=>row.model.includes('TCS34725')));
    assert.equal(competition.concepts[item.id].judge.length,20);
    assert.equal(new Set(competition.concepts[item.id].judge.map(j=>j.question)).size,20);
    assert.equal(competition.concepts[item.id].phases.length,7);
  }
});
test('default eligibility, normalization and mandatory gates',()=>{
  const concepts=identity.map(c=>({...c,hardware:hardware[c.id]}));
  const base=rankConcepts(concepts,defaults,initialConstraints);
  assert.equal(criteria.reduce((s,c)=>s+c.weight,0),100);
  assert.equal(base[0].concept.id,'glucotrace');
  assert.equal(base[0].holds.length,0);
  assert.ok(rankConcepts(concepts,defaults,{...initialConstraints,budget:25}).every(x=>x.holds.length));
  assert.ok(rankConcepts(concepts,defaults,{...initialConstraints,supervised:false}).every(x=>x.holds.length));
  assert.equal(rankConcepts(concepts,{},initialConstraints)[0].score,null);
  const held=concepts.map(c=>c.id==='glucotrace'?{...c,gate:false}:c);
  const result=rankConcepts(held,defaults,initialConstraints);
  assert.equal(result[0].concept.id,'nephroratio');
});
test('seven mathematical twins and invalid-measurement guards',()=>{
  for(const id of ids){
    const result=simulate(id,twinDefaults);
    assert.equal(result.modeled.length,twinChannels[id].length);
    assert.ok(result.valid,id);
    assert.ok(result.modeled.every(c=>c.raw.length===48&&c.processed.every(Number.isFinite)));
    assert.equal(simulate(id,{...twinDefaults,time:0}).valid,false);
    assert.equal(simulate(id,{...twinDefaults,calibration:0}).valid,false);
  }
  assert.ok(simulate('nephroratio',twinDefaults).ratio);
  assert.equal(simulate('nephroratio',{...twinDefaults,second:0}).ratio,null);
});
test('CSV and JSONL provenance and detector guard checks',async()=>{
  for(const id of ids){
    const directory=new URL('firmware/examples/',root);
    const csv=await readFile(new URL(id+'_demo.csv',directory),'utf8');
    const jsonl=await readFile(new URL(id+'_demo.jsonl',directory),'utf8');
    const c=parseCsv(csv),j=parseJsonl(jsonl);
    assert.equal(c.rejected,0);assert.equal(j.rejected,0);
    assert.equal(c.records.length,54);assert.equal(j.records.length,54);
    assert.equal(c.records[0].t_ms,0);assert.equal(c.records[0].seq,0);
    assert.deepEqual(c.records[0].raw,j.records[0].raw);
    assert.deepEqual([...new Set(c.records.map(r=>r.station))],stationMap[id]);
    assert.deepEqual(stationMap[id],designs[id].stations);
    assert.equal(originName(c.records),'Simulated result');
    assert.equal(frameFrom(j.records[0],{transport:'serial'}),null);
    const demo=Array.from({length:10},(_,i)=>syntheticFrame(id,i));
    const refs=whiteReferences(demo),white=referenceFor(demo[0],refs);
    assert.ok(referenceIndex(demo[0],white)>0);
    assert.equal(corrected(demo[0]).length,channels.length);
    assert.equal(failQuality({...demo[0],raw:Array(4).fill(demo[0].saturation)}),'Clipping risk');
    const roundTrip=parseCsv(csvText(demo,refs));
    assert.equal(roundTrip.records.length,10);
    assert.deepEqual(roundTrip.records[0].raw,demo[0].raw);
    assert.equal(roundTrip.records[0].origin,'simulated');
  }
  assert.throws(()=>parseCsv('id,raw\n1,2'));
  assert.equal(parseJsonl('invalid').rejected,1);
});
test('all software and engineering assets are genuine and accessible locally',async()=>{
  assert.ok(catalog.length>=240);
  for(const row of catalog){
    const file=await stat(new URL('public'+row.url,root));
    assert.equal(file.size,row.bytes);
  }
  for(const id of [...ids,'display-glucotrace','display-nephroratio']){
    const dir=`public/cad/${id}/`;
    const manifest=await json(dir+'manifest.json');
    assert.deepEqual(manifest.pairwisePositiveVolumeCollisions,[]);
    assert.ok(manifest.pairwisePairsChecked>=66);
    if(!id.startsWith('display-')){
      assert.ok(manifest.parts.filter(p=>p.printable).length>=6);
      for(const part of manifest.parts.filter(p=>p.printable)){
        assert.equal(part.checks.openEdges,0);assert.equal(part.checks.nonManifoldEdges,0);
        assert.ok(part.checks.fits180mmCube);
        const stl=await readFile(new URL(dir+`${part.id}.stl`,root));
        assert.equal(stl.length,84+50*stl.readUInt32LE(80),'Binary STL size matches face count');
      }
    }else{
      const [x,y,z]=manifest.dimensionsMm;
      assert.ok(x<=762&&y<=381&&z<=1219.2);
    }
    const glb=await readFile(new URL(dir+'assembly.glb',root));
    assert.equal(glb.subarray(0,4).toString(),'glTF');assert.equal(glb.readUInt32LE(4),2);
    const step=await readFile(new URL(dir+'assembly.step',root),'utf8');
    assert.ok(step.startsWith('ISO-10303-21;'));
  }
});
test('browser-ready synthetic models infer and respect bounds, with grouped data',async()=>{
  for(const id of ids){
    const [m,c,r]=await Promise.all(['model','config','metrics'].map(f=>json(`public/ml/results/${id}/${f}.json`)));
    const x=m.feature_names.map(name=>c.feature_ranges[name].reduce((a,b)=>a+b)/2);
    const result=inferSynthetic(m,c,x);
    assert.ok(Object.values(result).flat().every(Number.isFinite));
    assert.equal(inferSynthetic(m,c,[-1000000,...x.slice(1)]),null);
    assert.ok(r.groups.train.every(g=>!r.groups.val.includes(g)&&!r.groups.test.includes(g)));
    assert.ok(r.groups.val.every(g=>!r.groups.test.includes(g)));
    assert.ok(r.metrics.physics_test&&r.metrics.linear_shift);
  }
});
