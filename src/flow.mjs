import {TYPES} from './guild-model.mjs';
// New physical connections are oriented away from the nearest reachable source.
// Legacy directed strands retain their direction; a source can never receive a resource.
export function originComponent(g){
 const active=new Set(g.entities.some(n=>n.id==='origin')?['origin']:[]),queue=[...active];
 for(let i=0;i<queue.length;i++)for(const s of g.strands){const next=s.from===queue[i]?s.to:s.to===queue[i]?s.from:null;if(next&&!active.has(next)){active.add(next);queue.push(next)}}
 return active;
}
export function directedStrands(g){
 const by=new Map(g.entities.map(n=>[n.id,n])),source=n=>n&&(n.type==='urquelle'||!!TYPES[n.type].resource),dist=new Map(),queue=[],active=originComponent(g);
 for(const n of g.entities)if(active.has(n.id)&&source(n)){dist.set(n.id,0);queue.push(n.id)}
 for(let i=0;i<queue.length;i++){const id=queue[i];for(const s of g.strands){const next=s.from===id?s.to:s.neutral&&s.to===id?s.from:null;if(next&&!dist.has(next)){dist.set(next,dist.get(id)+1);queue.push(next)}}}
 const result=[];
 for(const s of g.strands){
  const a=by.get(s.from),b=by.get(s.to);if(!a||!b||!active.has(a.id)||!active.has(b.id)||source(a)&&source(b))continue;
  if(!s.neutral){if(!source(b))result.push(s);continue}
  let reverse=false;
  const fa=TYPES[a.type].farmRecipe,fb=TYPES[b.type].farmRecipe;
  // Recipe ports specify the actual flow. Other entities retain neutral distance orientation.
  const wantA=fa?s.fromKind==='in':null,wantB=fb?s.toKind==='out':null;
  if(wantA!==null&&wantB!==null&&wantA!==wantB)continue;
  if(source(a)&&wantB===true||source(b)&&wantA===false)continue;
  if(wantA!==null||wantB!==null)reverse=wantA??wantB;
  else if(source(a))reverse=false;else if(source(b))reverse=true;
  else{const da=dist.get(a.id)??Infinity,db=dist.get(b.id)??Infinity;if(da!==db)reverse=db<da;else if(s.fromKind!==s.toKind)reverse=s.fromKind==='in';else reverse=a.id.localeCompare(b.id)>0}
  result.push(reverse?{...s,from:s.to,to:s.from,fromPort:s.toPort,toPort:s.fromPort,fromKind:s.toKind,toKind:s.fromKind,reverse:true}:{...s,reverse:false});
 }
 return result;
}
