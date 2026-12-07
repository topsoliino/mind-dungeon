import {TYPES} from './guild-model.mjs?v=132';
// Water moves outward from the origin. Resource branch choice is resolved per transport.
export function originComponent(g){
 const active=new Set(g.entities.some(n=>n.id==='origin')?['origin']:[]),queue=[...active];
 for(let i=0;i<queue.length;i++)for(const s of g.strands){const next=s.from===queue[i]?s.to:s.to===queue[i]?s.from:null;if(next&&!active.has(next)){active.add(next);queue.push(next)}}
 return active;
}
export function waterNetwork(g){
 const by=new Map(g.entities.map(n=>[n.id,n])),neighbors=new Map(g.entities.map(n=>[n.id,[]]));
 for(const s of g.strands){if(!by.has(s.from)||!by.has(s.to))continue;neighbors.get(s.from).push({s,to:s.to,reverse:false});neighbors.get(s.to).push({s,to:s.from,reverse:true})}
 for(const list of neighbors.values())list.sort((a,b)=>a.to.localeCompare(b.to));
 const distance=new Map([['origin',0]]),queue=['origin'];
 const blocked=id=>by.get(id)?.type==='fallgitter'&&!by.get(id).gateOpen;
 for(let i=0;i<queue.length;i++)for(const e of blocked(queue[i])?[]:neighbors.get(queue[i])??[])if(!distance.has(e.to)){distance.set(e.to,distance.get(queue[i])+1);queue.push(e.to)}
 // Acyclic water direction: away from the origin. Equal-distance edges follow rank then stable ID.
 const forward=(from,e)=>{const a=by.get(from),b=by.get(e.to),x=distance.get(from),y=distance.get(e.to);return !blocked(from)&&y!==undefined&&(y>x||y===x&&(b.depth>a.depth||b.depth===a.depth&&b.id.localeCompare(a.id)>0))};
 const downstream=id=>(neighbors.get(id)??[]).filter(e=>forward(id,e)).sort((a,b)=>by.get(b.to).depth-by.get(a.to).depth||distance.get(b.to)-distance.get(a.to)||a.to.localeCompare(b.to));
 return {by,neighbors,distance,queue,downstream}
}
export function directedStrands(g){const net=waterNetwork(g);return net.queue.flatMap(id=>net.downstream(id).map(e=>e.reverse?{...e.s,from:id,to:e.to,fromPort:e.s.toPort,toPort:e.s.fromPort,fromKind:e.s.toKind,toKind:e.s.fromKind,reverse:true}:{...e.s,reverse:false}))}
