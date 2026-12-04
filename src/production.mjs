import {normalizeGuild,TYPES} from './guild-model.mjs';
import {IMPULSE_TIMING as T} from './impulse.mjs';
// Explicitly configured future processors only. No inherited agricultural recipes are active.
export const PROCESSING_RECIPES=Object.freeze({});
export const RESILIENCE_VALUES=Object.freeze({Holz:1,Stein:2,Kristall:4});
const BASIC=new Set(Object.keys(RESILIENCE_VALUES));
const order=(a,b)=>a.id.localeCompare(b.id);
export function waterNetwork(g){
 const by=new Map(g.entities.map(n=>[n.id,n])),neighbors=new Map(g.entities.map(n=>[n.id,[]]));
 for(const s of g.strands){if(!by.has(s.from)||!by.has(s.to))continue;neighbors.get(s.from).push({s,to:s.to,reverse:false});neighbors.get(s.to).push({s,to:s.from,reverse:true})}
 for(const list of neighbors.values())list.sort((a,b)=>a.to.localeCompare(b.to));
 const distance=new Map([['origin',0]]),queue=['origin'];
 for(let i=0;i<queue.length;i++)for(const e of neighbors.get(queue[i])??[])if(!distance.has(e.to)){distance.set(e.to,distance.get(queue[i])+1);queue.push(e.to)}
 // Acyclic water direction: away from the origin. Equal-distance edges follow rank then stable ID.
 const forward=(from,e)=>{const a=by.get(from),b=by.get(e.to),x=distance.get(from),y=distance.get(e.to);return y!==undefined&&(y>x||y===x&&(b.depth>a.depth||b.depth===a.depth&&b.id.localeCompare(a.id)>0))};
 const downstream=id=>(neighbors.get(id)??[]).filter(e=>forward(id,e)).sort((a,b)=>by.get(b.to).depth-by.get(a.to).depth||distance.get(b.to)-distance.get(a.to)||a.to.localeCompare(b.to));
 return {by,neighbors,distance,queue,downstream}
}
export function produce(raw,{releaseId=null,recipes=PROCESSING_RECIPES,values=RESILIENCE_VALUES}={}){
 const g=normalizeGuild(raw);if(g.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');g.tick++;
 const {by,neighbors,distance,queue,downstream}=waterNetwork(g),nodes=[],edges=[],crafts=[],deposits=[],lost={},created={},released={};let gain=0;
 const arrival=new Map(queue.map(id=>[id,distance.get(id)*(T.hop+T.arrival)]));
 const add=(o,r,v)=>{o[r]=(o[r]??0)+v};
 const edge=(from,e,r,start)=>{const end=start+T.hop;edges.push({id:e.s.id,from,to:e.to,start,end,resource:r,reverse:e.reverse});return end};
 for(const id of queue){const at=arrival.get(id);nodes.push({id,at});for(const e of downstream(id))edge(id,e,'Wasser',at+(id==='origin'?T.origin:T.arrival))}
 const store=(n,r,at)=>{add(n.stock,r,1);const points=Math.max(0,Number(values[r])||0);g.resilience+=points;gain+=points;deposits.push({id:n.id,resource:r,points,at})};
 const recipeOf=n=>recipes[n.type];
 const limit=65536;let steps=0;const crafted=new Set(),pending=[];
 // A unit follows the water DAG. Only explicit mirrors copy the unit, with no return to the incoming field.
 function sendFrom(id,r,at,exclude=null,visited=new Set()){
  const out=downstream(id).filter(e=>e.to!==exclude&&!visited.has(e.to));
  if(!out.length){add(lost,r,1);return}
  const branches=by.get(id).type.startsWith('spiegel')?out:out.slice(0,1);
  for(const e of branches){const end=edge(id,e,r,at+T.arrival);pending.push({id:e.to,r,at:end,from:id,visited:new Set([...visited,id])})}
 }
 function accept(n,r,at){const recipe=recipeOf(n);if(n.type==='schrank'||recipe&&Object.hasOwn(recipe.inputs,r)){store(n,r,at);return true}return false}
 function drain(){while(pending.length){if(++steps>limit)throw Error('Ressourcenkreislauf zu komplex.');pending.sort((a,b)=>a.at-b.at);const x=pending.shift(),n=by.get(x.id);if(!accept(n,x.r,x.at))sendFrom(x.id,x.r,x.at,x.from,x.visited)}}
 // Empty exactly one warehouse at the beginning of the same paid cycle. Distribute conserved
 // units through real adjacent paths, preferring other accepting processors then warehouses.
 if(releaseId){const n=by.get(releaseId);if(!n||n.type!=='schrank'||!distance.has(n.id))throw Error('Dieses Lager ist nicht mit dem Brunnen verbunden.');
 const prev=new Map([[n.id,null]]),q=[n.id];for(let i=0;i<q.length;i++)for(const e of neighbors.get(q[i])??[])if(!prev.has(e.to)){prev.set(e.to,{from:q[i],e});q.push(e.to)}
 for(const [r,v] of Object.entries(n.stock)){if(v<=0)continue;released[r]=v;delete n.stock[r];
 const receivers=q.filter(id=>id!==n.id&&id!=='origin'&&(by.get(id).type==='schrank'||Object.hasOwn(recipeOf(by.get(id))?.inputs??{},r))).sort((a,b)=>Number(!!recipeOf(by.get(b)))-Number(!!recipeOf(by.get(a)))||by.get(b).depth-by.get(a).depth||distance.get(b)-distance.get(a)||a.localeCompare(b));
 for(let k=0;k<v;k++){if(!receivers.length){add(lost,r,1);continue}const target=receivers[k%receivers.length],path=[];let id=target;while(id!==n.id){const p=prev.get(id);path.unshift(p);id=p.from}let at=arrival.get(n.id)+k*40;for(const p of path)at=edge(p.from,p.e,r,at+T.arrival);store(by.get(target),r,at)}
 }}
 // Water activates every connected resource field exactly once, including fields with no exit.
 for(const id of queue){const n=by.get(id),r=TYPES[n.type].resource;if(!BASIC.has(r)||n.remaining<=0)continue;n.remaining--;add(created,r,1);sendFrom(id,r,arrival.get(id)+T.origin)}
 drain();
 // Processing only when all declared input quantities are stored. No guessed recipes.
 for(let pass=0;pass<queue.length;pass++){let changed=false;for(const id of queue){const n=by.get(id),recipe=recipeOf(n);if(!recipe||crafted.has(id)||!Object.entries(recipe.inputs).every(([r,v])=>Number.isSafeInteger(v)&&v>0&&(n.stock[r]??0)>=v))continue;
 crafted.add(id);changed=true;for(const [r,v] of Object.entries(recipe.inputs))n.stock[r]-=v;const at=Math.max(arrival.get(id),...deposits.filter(d=>d.id===id).map(d=>d.at));const duration=recipe.work??1000;crafts.push({id,at,duration});for(const [r,v] of Object.entries(recipe.outputs))for(let k=0;k<v;k++)sendFrom(id,r,at+duration+k*40)}drain();if(!changed)break}
 const duration=Math.max(0,...nodes.map(n=>n.at),...edges.map(e=>e.end),...crafts.map(c=>c.at+c.duration),...deposits.map(d=>d.at))+T.origin+T.settle;
 return {guild:g,plan:{nodes,edges,crafts,deposits,duration},gain,created,released,lost}
}
