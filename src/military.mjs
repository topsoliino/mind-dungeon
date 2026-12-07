export const BARRACKS=Object.freeze({bergkaserne:'Kampfzwerg',waldkaserne:'Elfenmagier',gefaengniskaserne:'Troll'});
export const SOLDIERS=Object.freeze(Object.values(BARRACKS));
export const isSoldier=r=>SOLDIERS.includes(r);
export const RAID_LOOT=Object.freeze({
coins5:{label:'5 Münzen',guards:1,coins:5},coins10:{label:'10 Münzen',guards:2,coins:10},coins15:{label:'15 Münzen',guards:3,coins:15},
insight1:{label:'1 Geistesblitz',guards:1,insights:1},insight2:{label:'2 Geistesblitze',guards:2,insights:2},insight3:{label:'3 Geistesblitze',guards:3,insights:3},
follower:{label:'1 Anhänger',guards:3,follower:true},reliquie:{label:'Heilige Reliquie',guards:3,tool:'reliquie'},friedensvertrag:{label:'Friedensvertrag',guards:3,tool:'friedensvertrag'}});
const counters={Kampfzwerg:'Troll',Troll:'Elfenmagier',Elfenmagier:'Kampfzwerg'};
export function battle(a,b,hp){const damage=a===b?2:counters[a]===b?4:1;return {remaining:Math.max(0,hp-damage),survives:hp<damage}}
function rng(seed,salt){let h=(seed>>>0)^0x811c9dc5;for(const c of salt)h=Math.imul(h^c.charCodeAt(0),0x01000193);return()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}}
export function warCells(g,grid,isGlanz){
 const valid=k=>typeof k==='string'&&(()=>{const [l,d]=k.split(':').map(Number);return Number.isInteger(l)&&Number.isInteger(d)&&l>=0&&l<grid.lanes&&d>=2&&d<grid.depths})();
 const existing=[...new Set((Array.isArray(g.warFields)?g.warFields:[]).filter(valid))].slice(0,3);
 const occupied=new Set(g.entities.map(n=>n.lane+':'+n.depth));
 for(const n of g.entities)if(n.type==='kriegsfeld'&&existing.length<3&&!existing.includes(n.lane+':'+n.depth))existing.push(n.lane+':'+n.depth);
 const random=rng(g.seed,'war-cells'),pool=[];
 for(let d=2;d<grid.depths;d++)for(let l=0;l<grid.lanes;l++){const k=l+':'+d;if(!occupied.has(k)&&!existing.includes(k)&&!g.unlockedFields.includes(k))pool.push({k,d,glanz:isGlanz(l,d),order:random()})}
 for(const target of [2,4,6].slice(existing.length)){pool.sort((a,b)=>Number(a.glanz)-Number(b.glanz)||Math.abs(a.d-target)-Math.abs(b.d-target)||a.order-b.order);if(pool.length)existing.push(pool.shift().k)}
 return existing;
}
export function normalizeRaid(r){if(!r||!Object.hasOwn(RAID_LOOT,r.loot)||!isSoldier(r.enemy))return null;const max=RAID_LOOT[r.loot].guards*2;const defense=Number.isInteger(r.defense)?Math.max(0,Math.min(max,r.defense)):max;const stationed=defense===0?Object.fromEntries(SOLDIERS.filter(s=>Number.isSafeInteger(r.stationed?.[s])&&r.stationed[s]>0).map(s=>[s,r.stationed[s]])):{};return {loot:r.loot,enemy:r.enemy,defense,stationed}}
export function raidChoices(g,l,d){const reserved=new Set(g.entities.filter(n=>n.type==='kriegsfeld'&&n.raid).map(n=>n.raid.loot)),r=rng(g.seed,'raid:'+l+':'+d),pool=Object.keys(RAID_LOOT).filter(id=>!RAID_LOOT[id].tool||!g.tools.includes(RAID_LOOT[id].tool)&&!reserved.has(id)),out=[];for(let j=0;j<3&&pool.length;j++){const loot=pool.splice(Math.floor(r()*pool.length),1)[0];out.push({loot,enemy:SOLDIERS[Math.floor(r()*3)],defense:RAID_LOOT[loot].guards*2})}return out}
export function raidLabel(r){return !r?'':r.defense===0?'Befriedet':(r.defense/2).toLocaleString('de-DE')+' '+r.enemy+' · '+RAID_LOOT[r.loot].label}
export function glanzReward(g,n){return n>0&&g.tools.includes('reliquie')?n+1:n}
export function tradePrice(g,n){return Math.max(0,n-(g.tools.includes('friedensvertrag')?1:0))}

// Visual state is replayed from the pre-pulse snapshot; saved raid state is never mutated.
export function raidFrame(raid,id,plan=null,elapsed=0){if(!raid)return null;const out={...raid,stationed:{...raid.stationed}};const events=[...(plan?.militaryDepartures??[]).filter(e=>e.id===id).map(e=>({...e,departure:true})),...(plan?.battles??[]).filter(e=>e.id===id)].sort((a,b)=>a.at-b.at);for(const e of events){if(e.at>elapsed)break;if(e.departure){const qty=(out.stationed[e.unit]??0)-1;if(qty>0)out.stationed[e.unit]=qty;else delete out.stationed[e.unit]}else{out.defense=e.remaining;if(e.survives)out.stationed[e.soldier]=(out.stationed[e.soldier]??0)+1}}return out}
