// Presentation-only reward ledger. Save values are already committed; this schedules when they become visible.
export const HUD_RESOURCES=Object.freeze({coins:{name:'Münzen',id:'coins-value'},insights:{name:'Geistesblitze',id:'insights-value'},glanz:{name:'Glanz',id:'hud-glanz-value'},resilience:{name:'Resilienz',id:'resilience-value'}});
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const clamp=t=>Math.max(0,Math.min(1,t));
export function hudRewardEvents(plan,entities,storage,durationFor,reduced=false){
 const by=new Map(entities.map(n=>[n.id,n])),events=[],visits=new Map();
 for(const x of [...(plan.sacrifices??[]),...(plan.transfers??[]).map(t=>({id:t.from,at:t.start}))]){
  if(!visits.has(x.id))visits.set(x.id,[]);visits.get(x.id).push(x.at)
 }
 for(const v of visits.values())v.sort((a,b)=>a-b);
 function animationEnd(id,at){const d=durationFor(by.get(id)?.type);let end=at+d;for(const start of visits.get(id)??[]){if(start<at)continue;if(start>end)break;end=Math.max(end,start+d)}return end}

 function add(id,at,values){let offset=0;for(const key of ['coins','insights','glanz']){const amount=count(values[key]);if(!amount)continue;const start=Math.max(0,at)+offset,end=start+(reduced?0:680);events.push({id,key,amount,start,end});offset+=reduced?0:105}}
 for(const reward of plan.rewards??[])add(reward.id,reward.festivalReceipt?reward.at:animationEnd(reward.id,reward.at),reward);
 for(const d of plan.deposits??[]){const batch=storage.get(d.id)?.find(b=>d.at>=b.firstAt&&d.at-b.firstAt<=160);add(d.id,batch?.end??(d.at+180),d)}
 for(const t of plan.transfers??[])add(t.from,Math.max(t.end,animationEnd(t.from,t.start)),{coins:t.coins??1});
 // Coalesce identical-time awards from one entity, keeping the display legible.
 const grouped=new Map();for(const e of events){const key=[e.id,e.key,e.start,e.end].join('|');if(grouped.has(key))grouped.get(key).amount+=e.amount;else grouped.set(key,e)}
 return [...grouped.values()].sort((a,b)=>a.end-b.end||a.start-b.start);
}
export function hudValues(base,events,elapsed){const result=Object.fromEntries(Object.keys(HUD_RESOURCES).map(k=>[k,count(base?.[k])]));for(const e of events)if(elapsed>=e.end)result[e.key]=Math.min(Number.MAX_SAFE_INTEGER,result[e.key]+e.amount);return result}
export function rewardFlight(from,to,t){const p=clamp(t),u=p*p*(2-p),lift=Math.min(70,Math.abs(to.y-from.y)*.17+20),arc=Math.sin(Math.PI*u);return {x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u-lift*arc,scale:(.9+.3*Math.sin(Math.PI*p))*(1-.42*p*p),opacity:p<.9?1:1-.2*(p-.9)/.1}}
