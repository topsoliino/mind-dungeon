import {normalizeGuild,TYPES} from './guild-model.mjs?v=105';
import {IMPULSE_TIMING as T} from './impulse.mjs?v=075';
import {PROCESSING_RECIPES,RESILIENCE_VALUES,BASIC_RESOURCES,COIN_VALUES,INSIGHT_VALUES} from './resource-rules.mjs?v=105';
export {PROCESSING_RECIPES,RESILIENCE_VALUES};
const BASIC=new Set(BASIC_RESOURCES);
import {waterNetwork} from './flow.mjs?v=105';
export {waterNetwork};
export function produce(raw,{releaseId=null,recipes=PROCESSING_RECIPES,values=RESILIENCE_VALUES}={}){
 const g=normalizeGuild(raw);if(g.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');g.tick++;
 const {by,distance,queue,downstream}=waterNetwork(g),nodes=[],edges=[],crafts=[],deposits=[],logicalDeposits=[],lost={},created={},released={};let gain=0,coinGain=0,insightGain=0,randomState=(g.seed^Math.imul(g.tick,2654435761))>>>0;
 const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296};
 const choose=out=>{if(!out.length)return null;const rank=by.get(out[0].to).depth,dist=distance.get(out[0].to),ties=out.filter(e=>by.get(e.to).depth===rank&&distance.get(e.to)===dist);return ties.length===1?ties[0]:ties[Math.floor(random()*ties.length)]};
 const arrival=new Map(queue.map(id=>[id,id==='origin'?0:T.origin+T.hop+(distance.get(id)-1)*(T.hop+T.arrival)]));
 const add=(o,r,v)=>{o[r]=(o[r]??0)+v};
 // Keep routing and acceptance on the original deterministic clock; only the animation uses slower cargo.
 const edge=(from,e,r,start,visualStart=start)=>{const end=start+T.hop;edges.push({id:e.s.id,from,to:e.to,start:visualStart,end:visualStart+(r==='Wasser'?T.hop:T.resourceHop),resource:r,reverse:e.reverse});return end};
 for(const id of queue){const at=arrival.get(id);nodes.push({id,at});for(const e of downstream(id))edge(id,e,'Wasser',at+(id==='origin'?T.origin:T.arrival))}
 const store=(n,r,at,visualAt=at)=>{add(n.stock,r,1);const points=Math.max(0,Number(values[r])||0);g.resilience+=points;gain+=points;logicalDeposits.push({id:n.id,at});const coins=n.type==='schrank'?(COIN_VALUES[r]??0):0;const insights=n.type==='schrank'?(INSIGHT_VALUES[r]??0):0;coinGain+=coins;insightGain+=insights;deposits.push({id:n.id,resource:r,points,at:visualAt,...(coins?{coins}:{}),...(insights?{insights}:{})})};
 const recipeOf=n=>recipes[n.type];
 const limit=65536;let steps=0;const crafted=new Set(),pending=[];
 // A unit follows the water DAG. Only explicit mirrors copy the unit, with no return to the incoming field.
 function sendFrom(id,r,at,exclude=null,visited=new Set(),fromStorage=false,forced=null,visualAt=at){
  const out=downstream(id).filter(e=>e.to!==exclude&&!visited.has(e.to));
  if(!out.length){add(lost,r,1);return}
  const branches=forced?[forced]:by.get(id).type.startsWith('spiegel')?out:[choose(out)];
  for(const e of branches){const end=edge(id,e,r,at+T.arrival,visualAt+T.arrival);pending.push({id:e.to,r,at:end,visualAt:visualAt+T.arrival+(r==='Wasser'?T.hop:T.resourceHop),from:id,visited:new Set([...visited,id]),fromStorage})}
 }
 function accept(n,r,at,fromStorage,visualAt){
  // Released stock cannot earn another warehouse deposit. It passes through warehouses.
  if(n.type==='schrank'){if(fromStorage)return false;store(n,r,at,visualAt);return true}
  const recipe=recipeOf(n),required=recipe?.inputs?.[r]??0;
  if(required>0&&(n.stock[r]??0)<required){store(n,r,at,visualAt);return true}
  return false
 }
 function drain(){while(pending.length){if(++steps>limit)throw Error('Ressourcenkreislauf zu komplex.');pending.sort((a,b)=>a.at-b.at);const x=pending.shift(),n=by.get(x.id);if(!accept(n,x.r,x.at,x.fromStorage,x.visualAt))sendFrom(x.id,x.r,x.at,x.from,x.visited,x.fromStorage,null,x.visualAt)}}
 // Empty all stored units into ONE downstream branch, picked by the four flow rules.
 // No reverse traversal, recipient search or direct warehouse-to-warehouse transfer.
 if(releaseId){const n=by.get(releaseId);if(!n||n.type!=='schrank'||!distance.has(n.id))throw Error('Dieses Lager ist nicht mit dem Brunnen verbunden.');
 const first=choose(downstream(n.id));let serial=0;
 for(const [r,v] of Object.entries(n.stock)){if(v<=0)continue;released[r]=v;delete n.stock[r];
 for(let k=0;k<v;k++){if(!first){add(lost,r,1);continue}sendFrom(n.id,r,arrival.get(n.id)+T.origin+serial++*150,null,new Set(),true,first)}
 }}
 // Water activates every connected resource field exactly once, including fields with no exit.
 for(const id of queue){const n=by.get(id),r=TYPES[n.type].resource;if(!BASIC.has(r)||n.remaining<=0)continue;n.remaining--;add(created,r,1);sendFrom(id,r,arrival.get(id)+T.origin)}
 drain();
 // Processing only when all declared input quantities are stored. No guessed recipes.
 for(let pass=0;pass<queue.length;pass++){let changed=false;for(const id of queue){const n=by.get(id),recipe=recipeOf(n);if(!recipe||crafted.has(id)||!Object.entries(recipe.inputs).every(([r,v])=>Number.isSafeInteger(v)&&v>0&&(n.stock[r]??0)>=v))continue;
 crafted.add(id);changed=true;for(const [r,v] of Object.entries(recipe.inputs))n.stock[r]-=v;const at=Math.max(arrival.get(id),...logicalDeposits.filter(d=>d.id===id).map(d=>d.at)),visualAt=Math.max(arrival.get(id),...deposits.filter(d=>d.id===id).map(d=>d.at));const duration=recipe.work??1000;crafts.push({id,at:visualAt,duration});for(const [r,v] of Object.entries(recipe.outputs))for(let k=0;k<v;k++)sendFrom(id,r,at+duration+k*40,null,new Set(),false,null,visualAt+duration+k*40)}drain();if(!changed)break}
 const duration=Math.max(0,...nodes.map(n=>n.at),...edges.map(e=>e.end),...crafts.map(c=>c.at+c.duration),...deposits.map(d=>d.at))+T.origin+T.settle;
 return {guild:g,plan:{nodes,edges,crafts,deposits,duration},gain,coinGain,insightGain,created,released,lost}
}
