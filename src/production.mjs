import {normalizeGuild,TYPES} from './guild-model.mjs';
import {IMPULSE_TIMING as T} from './impulse.mjs';
const types=['X','Y'];
// Pure deterministic transaction. One successful card advances one production tick.
// Every node handles each resource at most once per tick, in increasing depth order.
export function produce(raw){
 const g=normalizeGuild(raw);g.tick++;const by=new Map(g.entities.map(n=>[n.id,n])),arrivals=new Map(),edges=[],visits=new Map();
 const touch=(id,at)=>{if(!visits.has(id)||at<visits.get(id))visits.set(id,at)};
 const add=(stock,r,v)=>{stock[r]=(stock[r]??0)+v};
 const sorted=[...g.entities].sort((a,b)=>a.depth-b.depth||a.lane-b.lane);
 for(const n of sorted){
  const out=g.strands.filter(s=>s.from===n.id).sort((a,b)=>a.fromPort-b.fromPort),arrival=arrivals.get(n.id),start=(arrival??0)+(arrival==null?T.origin:T.arrival);
  const send=(s,r)=>{const target=by.get(s.to),end=start+T.hop;add(target.stock,r,1);edges.push({id:s.id,from:s.from,to:s.to,start,end,resource:r});arrivals.set(s.to,Math.max(arrivals.get(s.to)??0,end));touch(n.id,arrival??0);touch(s.to,end)};
  if(n.type==='urquelle'){touch(n.id,0);if(out.length&&g.resources.X>0){g.resources.X--;send(out[0],'X')}continue}
  const spec=TYPES[n.type];
  if(spec.resource){if(n.remaining>0){n.remaining--;add(n.stock,spec.resource,1);touch(n.id,0)}if(out.length&&(n.stock[spec.resource]??0)>0){n.stock[spec.resource]--;send(out[0],spec.resource)}continue}
  if(n.type==='waage'){if((n.stock.X??0)>=3){n.stock.X-=3;add(n.stock,'Y',1);touch(n.id,arrival??0)}if(out.length&&(n.stock.Y??0)>0){n.stock.Y--;send(out[0],'Y')}continue}
  for(const r of types){if(!out.length||!(n.stock[r]>0))continue;n.stock[r]--;if(n.type.startsWith('spiegel'))for(const s of out)send(s,r);else send(out[0],r)}
 }
 const nodes=[...visits].map(([id,at])=>({id,at}));const duration=Math.max(0,...nodes.map(n=>n.at),...edges.map(e=>e.end))+T.origin+T.settle;return {guild:g,plan:{nodes,edges,duration}};
}
