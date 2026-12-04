import {directedStrands,originComponent} from './flow.mjs';
import {normalizeGuild,TYPES,RESOURCE_TYPES} from './guild-model.mjs';
import {IMPULSE_TIMING as T} from './impulse.mjs';
import {canCraft} from './farm-recipes.mjs';
const types=RESOURCE_TYPES;
// Event queue: arrivals precede activations at equal times. Each node activates once per tick;
// resources arriving after activation remain in its buffer for the next answer.
export function produce(raw){
 const g=normalizeGuild(raw);if(g.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');g.tick++;const by=new Map(g.entities.map(n=>[n.id,n])),edges=[],visits=[],crafts=[],events=[],processed=new Set(),scheduled=new Set();let serial=0;
 const add=(stock,r,v)=>{stock[r]=(stock[r]??0)+v};
 const touch=(id,at)=>{if(!visits.some(v=>v.id===id&&v.at===at))visits.push({id,at})};
 const enqueue=e=>events.push({...e,serial:serial++});
 const directed=directedStrands(g),active=originComponent(g);
 const outs=n=>directed.filter(s=>s.from===n.id).sort((a,b)=>a.fromPort-b.fromPort);
 const farmOut=(n,out)=>out.filter(s=>(s.fromKind??'out')==='out'&&Object.keys(TYPES[n.type].farmRecipe.outputs)[s.fromPort]);
 const eligible=n=>{if(!active.has(n.id))return false;const out=outs(n);if(n.type==='urquelle'||TYPES[n.type].resource)return true;const farm=TYPES[n.type].farmRecipe;if(farm)return canCraft(n.stock,farm)||farmOut(n,out).some(s=>(n.stock[Object.keys(farm.outputs)[s.fromPort]]??0)>0);const recipe=TYPES[n.type].recipe;if(recipe)return (n.stock[recipe.from]??0)>=recipe.cost||out.length&&(n.stock[recipe.to]??0)>0;return out.length&&types.some(r=>(n.stock[r]??0)>0)};
 const schedule=(n,at)=>{if(!processed.has(n.id)&&!scheduled.has(n.id)&&eligible(n)){scheduled.add(n.id);enqueue({kind:'activate',id:n.id,at})}};
 for(const n of [...g.entities].sort((a,b)=>a.depth-b.depth||a.lane-b.lane||a.id.localeCompare(b.id)))schedule(n,0);
 while(events.length){
  events.sort((a,b)=>a.at-b.at||(a.kind==='arrival'?0:1)-(b.kind==='arrival'?0:1)||a.serial-b.serial);
  const event=events.shift(),n=by.get(event.id);
  if(event.kind==='arrival'){add(n.stock,event.resource,1);touch(n.id,event.at);schedule(n,event.at);continue}
  scheduled.delete(n.id);if(processed.has(n.id))continue;processed.add(n.id);
  const out=outs(n);let start=event.at+(event.at===0?T.origin:T.arrival);
  const send=(s,r)=>{const end=start+T.hop;edges.push({id:s.id,from:s.from,to:s.to,start,end,resource:r,reverse:!!s.reverse});enqueue({kind:'arrival',id:s.to,at:end,resource:r});touch(n.id,event.at)};
  if(n.type==='urquelle'){touch(n.id,0);if(out.length&&g.resources.Wasser>0){g.resources.Wasser--;send(out[g.originCursor%out.length],'Wasser');g.originCursor=(g.originCursor+1)>>>0}continue}
  const spec=TYPES[n.type];
  if(spec.resource){if(n.remaining>0){n.remaining--;add(n.stock,spec.resource,1);touch(n.id,0)}// Drain already stored legacy by-products without creating new ones.
  const products=[spec.resource,...types.filter(r=>r!==spec.resource)];if(out.length&&products.some(r=>n.stock[r]>0)){const link=out[n.cursor%out.length];for(const r of products)if(n.stock[r]>0){n.stock[r]--;send(link,r)}n.cursor=(n.cursor+1)>>>0}continue}
  if(spec.farmRecipe){const f=spec.farmRecipe;if(canCraft(n.stock,f)){for(const [r,v] of Object.entries(f.inputs))n.stock[r]-=v;for(const [r,v] of Object.entries(f.outputs))add(n.stock,r,v);crafts.push({id:n.id,at:event.at,duration:f.work});touch(n.id,event.at);start=event.at+f.work;}for(const s of farmOut(n,out)){const r=Object.keys(f.outputs)[s.fromPort];if(n.stock[r]>0){n.stock[r]--;send(s,r)}}continue;}
  if(spec.recipe){const {from,to,cost}=spec.recipe;if((n.stock[from]??0)>=cost){n.stock[from]-=cost;add(n.stock,to,1);touch(n.id,event.at)}if(out.length&&(n.stock[to]??0)>0){n.stock[to]--;send(out[0],to)}continue}
  for(const r of types){if(!out.length||!(n.stock[r]>0))continue;n.stock[r]--;if(n.type.startsWith('spiegel'))for(const s of out)send(s,r);else send(out[0],r)}
 }
 const duration=Math.max(0,...visits.map(n=>n.at),...edges.map(e=>e.end),...crafts.map(c=>c.at+c.duration))+T.origin+T.settle;return {guild:g,plan:{nodes:visits,edges,crafts,duration}};
}
