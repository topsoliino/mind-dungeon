// Visual transport preview only. Each reachable node/edge is visited once.
export const IMPULSE_TIMING=Object.freeze({origin:220,hop:460,resourceHop:920,arrival:160,settle:210,feedback:450,fade:180});
export function planImpulse(guild,start='origin'){
 const nodes=new Set(guild.entities.map(n=>n.id));
 if(!nodes.has(start))return {nodes:[],edges:[],duration:0};
 const visits=[{id:start,at:0}],edges=[],seen=new Set([start]),queue=[{id:start,at:0}];
 for(let i=0;i<queue.length;i++){
  const n=queue[i];const begin=n.at+(n.id===start?IMPULSE_TIMING.origin:IMPULSE_TIMING.arrival);
  for(const s of guild.strands){
   if(s.from!==n.id||!nodes.has(s.to)||seen.has(s.to))continue;
   seen.add(s.to);const end=begin+IMPULSE_TIMING.hop;edges.push({id:s.id,from:s.from,to:s.to,start:begin,end});const v={id:s.to,at:end};visits.push(v);queue.push(v);
  }
 }
 return {nodes:visits,edges,duration:Math.max(...visits.map(v=>v.at))+IMPULSE_TIMING.origin+IMPULSE_TIMING.settle};
}
export function impulseFrame(plan,elapsed,reduced=false){
 const rings=plan.nodes.flatMap(n=>{const t=(elapsed-n.at)/IMPULSE_TIMING.origin;return t>=0&&t<1?[{id:n.id,scale:reduced?0.5:t,opacity:1-t}]:[]});
 const dots=plan.edges.flatMap(e=>{const t=(elapsed-e.start)/(e.end-e.start);return t>=0&&t<1?[{id:e.id,from:e.from,to:e.to,resource:e.resource??'Wasser',...(e.reverse?{reverse:true}:{}),t:reduced?0.5:e.reverse?1-t:t}]:[]});
 return {rings,dots};
}
