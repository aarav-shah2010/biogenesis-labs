import {identity} from '../data/assessment.mjs';

const json=import.meta.glob('../data/*.json',{eager:true,import:'default'});
const science=[...json['../data/science-a.json']??[],...json['../data/science-b.json']??[]];
const hardware=json['../data/hardware.json']??{};
export const competition=json['../data/competition.json']??{};
const evidence=Object.fromEntries(science.map(row=>[row.id,row]));
export const concepts=identity.map(item=>({
  ...item, ...evidence[item.id],
  recognition:evidence[item.id]?.method, method:item.method,
  hardware:hardware[item.id]??{cost:[100,200],weeks:[5,8]},
  competition:competition.concepts?.[item.id],
}));
export const getConcept=id=>concepts.find(item=>item.id===id);
export const costLabel=([min,max])=>`$${min}–$${max}`;
export const weeksLabel=([min,max])=>`${min}–${max} weeks`;
export const prettyKey=key=>String(key).replaceAll('_',' ').replace(/\b\w/g,ch=>ch.toUpperCase());

export async function localJson(path) {
  const response=await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path} (HTTP ${response.status})`);
  if (!response.headers.get('Content-Type')?.includes('json')) throw new Error(`The file ${path} is unavailable. Rebuild the asset catalog.`);
  return response.json();
}
