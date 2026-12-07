import {BARRACKS,isSoldier,battle,RAID_LOOT,glanzReward} from './military.mjs?v=141';
import {normalizeGuild,TYPES,deckSpec,toggleGate} from './guild-model.mjs?v=138';
import {IMPULSE_TIMING as T} from './impulse.mjs?v=075';
import {PROCESSING_RECIPES,RESILIENCE_VALUES,BASIC_RESOURCES,COIN_VALUES,INSIGHT_VALUES} from './resource-rules.mjs?v=121';
export {PROCESSING_RECIPES,RESILIENCE_VALUES};
const BASIC=new Set(BASIC_RESOURCES);
import {extraSource,fishAvailable} from './tool-rules.mjs?v=127';
import {altarNeeds,offeringRule} from './altar-rules.mjs';
import {waterNetwork} from './flow.mjs?v=138';
export {waterNetwork};
export const GATE_MOTION_MS=1100;
export const FESTIVAL_FLIGHT_MS=700;
// Visual release at the open prison gate; simulation order and costs remain unchanged.
export const MILITARY_RELEASE_MS=1000;
export function operateGate(raw,id){const g=toggleGate(raw,id),n=g.entities.find(n=>n.id===id),gateMotion={id,open:n.gateOpen,at:0,duration:GATE_MOTION_MS};const net=waterNetwork(g);if(n.gateOpen&&Object.values(n.stock).some(v=>v>0)&&net.distance.has(id)&&net.downstream(id).length)return produce(g,{gateReleaseId:id,gateMotion});return {guild:g,plan:{nodes:[],edges:[],crafts:[],deposits:[],transfers:[],sacrifices:[],rewards:[],battles:[],militaryDispatches:[],militaryDepartures:[],gates:[gateMotion],duration:GATE_MOTION_MS+T.settle},gain:0,coinGain:0,insightGain:0,insightSpend:0,glanzGain:0,created:{},released:{},lost:{}};}
export function produce(raw,{releaseId=null,gateReleaseId=null,gateMotion=null,recipes=PROCESSING_RECIPES,values=RESILIENCE_VALUES}={}){
 const g=normalizeGuild(raw);if(g.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');g.tick++;
 const {by,distance,queue,downstream}=waterNetwork(g),releaseOnly=gateReleaseId!==null,nodes=[],edges=[],crafts=[],deposits=[],logicalDeposits=[],transfers=[],sacrifices=[],rewards=[],battles=[],militaryDispatches=[],militaryDepartures=[],lost={},created={},released={};let gain=0,coinGain=0,insightGain=0,insightSpend=0,glanzGain=0,randomState=(g.seed^Math.imul(g.tick,2654435761))>>>0;
 const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296};
 const choose=out=>{if(!out.length)return null;const rank=by.get(out[0].to).depth,dist=distance.get(out[0].to),ties=out.filter(e=>by.get(e.to).depth===rank&&distance.get(e.to)===dist);return ties.length===1?ties[0]:ties[Math.floor(random()*ties.length)]};
 const arrival=new Map(queue.map(id=>[id,id==='origin'?0:T.origin+T.hop+(distance.get(id)-1)*(T.hop+T.arrival)]));
 const add=(o,r,v)=>{o[r]=(o[r]??0)+v};
 // Keep routing and acceptance on the original deterministic clock; only the animation uses slower cargo.
 const edge=(from,e,r,start,visualStart=start)=>{const end=start+T.hop;edges.push({id:e.s.id,from,to:e.to,start:visualStart,end:visualStart+(r==='Wasser'?T.hop:T.resourceHop),resource:r,reverse:e.reverse});return end};
 if(!releaseOnly)for(const id of queue){const at=arrival.get(id),n=by.get(id);nodes.push({id,at});if(n.type==='schamanin'){const spend=Math.min(1,g.insights-insightSpend);insightSpend+=spend;rewards.push({id,at,ritual:true,insightSpend:spend});}if(['kupfermine','tempel','fischgrund'].includes(n.type)&&!g.oneTimeRewards[n.type]){g.oneTimeRewards[n.type]=true;const coins=n.type==='kupfermine'?5:n.type==='fischgrund'?6:1;coinGain+=coins;const glanz=n.type==='tempel'?glanzReward(g,1):0;if(glanz){g.glanz+=glanz;glanzGain+=glanz;insightGain++}rewards.push({id,at,coins,...(glanz?{glanz,insights:1}:{})});}for(const e of downstream(id))edge(id,e,'Wasser',at+(id==='origin'?T.origin:T.arrival))}
 const store=(n,r,at,visualAt=at)=>{add(n.stock,r,1);const points=Math.max(0,Number(values[r])||0);g.resilience+=points;gain+=points;logicalDeposits.push({id:n.id,at});const coins=n.type==='schrank'?(COIN_VALUES[r]??0):0;const insights=n.type==='schrank'?(INSIGHT_VALUES[r]??0):0;coinGain+=coins;insightGain+=insights;deposits.push({id:n.id,resource:r,points,at:visualAt,...(coins?{coins}:{}),...(insights?{insights}:{})})};
 const recipeOf=n=>recipes[n.type];
 const limit=65536;let steps=0;const crafted=new Set(),pending=[];
 // A unit follows the water DAG. Only explicit mirrors copy the unit, with no return to the incoming field.
 function sendFrom(id,r,at,exclude=null,visited=new Set(),fromStorage=false,forced=null,visualAt=at){
  const out=downstream(id).filter(e=>e.to!==exclude&&!visited.has(e.to));
  if(!out.length){add(lost,r,1);return}
  const branches=forced?[forced]:!isSoldier(r)&&by.get(id).type.startsWith('spiegel')?out:[choose(out)];
  for(const e of branches){const end=edge(id,e,r,at+T.arrival,visualAt+T.arrival);pending.push({id:e.to,r,at:end,visualAt:visualAt+T.arrival+(r==='Wasser'?T.hop:T.resourceHop),from:id,visited:new Set([...visited,id]),fromStorage})}
 }
 function accept(n,r,at,fromStorage,visualAt){
  if(isSoldier(r)){
   if(n.type!=='kriegsfeld'||!n.raid||n.raid.defense===0)return false;
   const before=n.raid.defense,result=battle(r,n.raid.enemy,before);n.raid.defense=result.remaining;battles.push({id:n.id,at:visualAt,soldier:r,enemy:n.raid.enemy,before,remaining:result.remaining,survives:result.survives});
   if(result.remaining===0){const loot=RAID_LOOT[n.raid.loot];coinGain+=loot.coins??0;insightGain+=loot.insights??0;if(loot.tool&&!g.tools.includes(loot.tool))g.tools.push(loot.tool);rewards.push({id:n.id,at:visualAt,raid:true,label:loot.label,...(loot.coins?{coins:loot.coins}:{}),...(loot.insights?{insights:loot.insights}:{})});}
   if(result.survives){n.raid.stationed??={};add(n.raid.stationed,r,1)}
   return true;
  }
  if(n.type==='wegelagerer'&&n.ambushRemaining>0){n.ambushRemaining--;add(n.stock,r,1);rewards.push({id:n.id,at:visualAt,ambush:true,resource:r});return true;}
  if(n.type==='fallgitter'&&!n.gateOpen){add(n.stock,r,1);return true;}
  // Released stock cannot earn another warehouse deposit. It passes through warehouses.
  if(n.type==='schrank'){if(fromStorage)return false;store(n,r,at,visualAt);return true}
  if(n.type==='hauptstrasse'&&!fromStorage){
   const warehouse=g.entities.filter(e=>e.type==='schrank').sort((a,b)=>a.id.localeCompare(b.id))[0];
   if(warehouse){const end=visualAt+T.resourceHop;store(warehouse,r,at,end);coinGain++;transfers.push({from:n.id,to:warehouse.id,resource:r,start:visualAt,end,coins:1});return true}
  }
  if(n.type==='altar'&&altarNeeds(g,r)){
   const rule=offeringRule(r);g.altar.progress[r]++;const completed=g.altar.progress[r]===rule.count;sacrifices.push({id:n.id,resource:r,at:visualAt,completed});
   if(completed){rewards.push({id:n.id,at:visualAt,offering:r,label:rule.reward});switch(r){
    case 'Holz':coinGain+=5;rewards.at(-1).coins=5;break;
    case 'Stein':g.bonusCards.kristallvorkommen++;break;
    case 'Kristall':g.resilience=15;break;
    case 'Lehm':add(created,'Lehm',4);for(let i=0;i<4;i++)sendFrom(n.id,'Lehm',at+i*40,null,new Set(),false,null,visualAt+i*40);break;
    case 'Kupfer':if(g.draftTaken.spiegel3>=deckSpec(g,'spiegel3').amount)g.bonusCards.spiegel3++;g.forcedDraft='spiegel3';break;
    case 'Fisch':g.bonusCards.fischgrund++;break;
    case 'Kohle':g.freeActivations=3;break;
   }}
   return true;
  }
  const recipe=recipeOf(n),required=recipe?.inputs?.[r]??0;
  if(required>0&&(n.stock[r]??0)<required){store(n,r,at,visualAt);return true}
  return false
 }
 function drain(){while(pending.length){if(++steps>limit)throw Error('Ressourcenkreislauf zu komplex.');pending.sort((a,b)=>a.at-b.at);const x=pending.shift(),n=by.get(x.id);if(!accept(n,x.r,x.at,x.fromStorage,x.visualAt))sendFrom(x.id,x.r,x.at,x.from,x.visited,x.fromStorage,null,x.visualAt)}}
 if(releaseId)throw Error('Das Lager ist eine Sackgasse.');
 // The gate is not a warehouse: stored cargo earns nothing until actually deposited downstream.
 if(releaseOnly&&(!by.has(gateReleaseId)||by.get(gateReleaseId).type!=='fallgitter'||!by.get(gateReleaseId).gateOpen||!distance.has(gateReleaseId)||!downstream(gateReleaseId).length))throw Error('Kein offener Abfluss am Fallgitter.');
 for(const id of (releaseOnly?[gateReleaseId]:queue)){const n=by.get(id);if(n.type!=='fallgitter'||!n.gateOpen||!downstream(id).length)continue;let i=0;for(const [r,v] of Object.entries(n.stock)){for(let k=0;k<v;k++){if(++steps>limit)throw Error('Ressourcenstau zu groß.');add(released,r,1);sendFrom(id,r,(releaseOnly?GATE_MOTION_MS:arrival.get(id))+i++*45)}n.stock[r]=0;}}
 drain();
 if(!releaseOnly)for(const id of queue){const n=by.get(id);if(n.type!=='kriegsfeld'||!n.raid||n.raid.defense!==0)continue;const stock={...n.raid.stationed};n.raid.stationed={};let offset=0;for(const [unit,qty] of Object.entries(stock))for(let k=0;k<qty;k++){if(++steps>limit)throw Error('Militärvorrat zu groß.');const at=arrival.get(id)+T.origin+offset++*45;militaryDepartures.push({id,unit,at:at+(downstream(id).length?T.arrival:0)});sendFrom(id,unit,at)}}
 drain();
 // Water activates every connected resource field exactly once, including fields with no exit.
 if(!releaseOnly)for(const id of queue){const n=by.get(id),r=TYPES[n.type].resource;if(Object.hasOwn(BARRACKS,n.type)&&n.militaryRemaining>0){n.militaryRemaining--;const unit=BARRACKS[n.type];add(created,unit,1);const at=arrival.get(id);militaryDispatches.push({id,at,unit});sendFrom(id,unit,at+T.origin,null,new Set(),false,null,at+MILITARY_RELEASE_MS-T.arrival)}if((BASIC.has(r)||n.type==='drachenhort')&&n.remaining>0){n.remaining--;add(created,r,1);sendFrom(id,r,arrival.get(id)+T.origin)}const extra=extraSource(g,n);if(extra){add(created,r,extra);sendFrom(id,r,arrival.get(id)+T.origin+90)}if(fishAvailable(g,n)){g.fished.push(id);add(created,'Fisch',1);sendFrom(id,'Fisch',arrival.get(id)+T.origin+180)}}
 drain();
 // Processing only when all declared input quantities are stored. No guessed recipes.
 for(let pass=0;pass<queue.length;pass++){let changed=false;for(const id of queue){const n=by.get(id),recipe=recipeOf(n);if(!recipe||crafted.has(id)||(releaseOnly&&!logicalDeposits.some(d=>d.id===id))||!Object.entries(recipe.inputs).every(([r,v])=>Number.isSafeInteger(v)&&v>0&&(n.stock[r]??0)>=v))continue;
 crafted.add(id);changed=true;for(const [r,v] of Object.entries(recipe.inputs))n.stock[r]-=v;const at=Math.max(arrival.get(id),...logicalDeposits.filter(d=>d.id===id).map(d=>d.at)),visualAt=Math.max(arrival.get(id),...deposits.filter(d=>d.id===id).map(d=>d.at));const duration=recipe.work??1000;crafts.push({id,at:visualAt,duration});for(const [r,v] of Object.entries(recipe.outputs))for(let k=0;k<v;k++)sendFrom(id,r,at+duration+k*40,null,new Set(),false,null,visualAt+duration+k*40)}drain();if(!changed)break}
 // Naturwunder restores existing finite sources once, after this tick's normal production.
 const wonder=queue.map(id=>by.get(id)).find(n=>n.type==='naturwunder');if(!releaseOnly&&wonder&&!g.oneTimeRewards.naturwunder){g.oneTimeRewards.naturwunder=true;const targets=[];for(const n of g.entities)if(TYPES[n.type].resource){n.natureBonus=1;n.remaining++;targets.push({id:n.id,resource:TYPES[n.type].resource,amount:1})}rewards.push({id:wonder.id,at:arrival.get(wonder.id),nature:true,targets});}
 // Festival distributes run currency to existing processing buildings; no resource input consumed.
 if(!releaseOnly)for(const id of queue){const n=by.get(id);if(n.type!=='dorffest')continue;const at=arrival.get(id),targets=g.entities.filter(x=>Object.hasOwn(recipes,x.type)).map(x=>({id:x.id,amount:2}));rewards.push({id,at,festival:true,targets});for(const target of targets){coinGain+=target.amount;rewards.push({id:target.id,at:at+2050+FESTIVAL_FLIGHT_MS,coins:target.amount,festivalReceipt:true})}}
 const duration=Math.max(gateMotion?gateMotion.duration:0,...rewards.filter(x=>x.festivalReceipt).map(x=>x.at),0,...nodes.map(n=>n.at),...edges.map(e=>e.end),...crafts.map(c=>c.at+c.duration),...deposits.map(d=>d.at),...transfers.map(d=>d.end),...sacrifices.map(d=>d.at))+T.origin+T.settle;
 return {guild:g,plan:{nodes,edges,crafts,deposits,transfers,sacrifices,rewards,battles,militaryDispatches,militaryDepartures,gates:gateMotion?[gateMotion]:[],duration},gain,coinGain,insightGain,insightSpend,glanzGain,created,released,lost}
}
