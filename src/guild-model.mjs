// Canonical coordinates: five lanes, nine downstream stages, independent of screen orientation.
import {ROUTE_GRID,rotations,validRoute,autoRoute,portDirection,boardPortDirection} from './routing.mjs?v=138';
import {levelDeck} from './campaign.mjs?v=104';
import {PROCESSING_RESOURCES,PROCESSING_RECIPES} from './resource-rules.mjs?v=121';
import {normalizeTools,toolFind,hammerFree} from './tool-rules.mjs?v=127';
import {BARRACKS,warCells,raidChoices,normalizeRaid} from './military.mjs?v=141';
import {normalizeAltar} from './altar-rules.mjs';
import {FARM_RECIPES,FARM_RESOURCES,recipeText} from './farm-recipes.mjs';
export const GRID=ROUTE_GRID;
export const RULES={startingResilience:25,draftCost:2,correctCost:1,wrongCost:5,maxNodes:45,sourceStock:12};
export const RESOURCE_TYPES=Object.freeze([...new Set(['Holz','Stein','Kristall','Wasser','Flachs','Lehm','Humus','Kupfer','Fisch',...FARM_RESOURCES,...PROCESSING_RESOURCES])]);
export const TYPES={
 urquelle:{name:'Brunnen',description:'Aktiviert den Wasserkreislauf. Richtig: −1, falsch: −5 Resilienz.',inputs:0,outputs:3,rarity:1,amount:0},
 schrank:{name:'Lager',description:'Lagert Ressourcen für diese Partie. Holz +1, Stein +2, Kristall +4, Fisch +2 Resilienz; Kohle +5 Münzen; Lehm +1 Geistesblitz. Sackgasse mit einem Anschluss.',inputs:1,outputs:0,rarity:1,amount:8},
 kupfermine:{name:'Kupfermine',description:'Erste Aktivierung: +5 Münzen.',inputs:1,outputs:2,rarity:2,amount:1},
 hauptstrasse:{name:'Hauptstraße',description:'Leitet ankommende Ressourcen direkt ins Lager und vergütet je Stück 1 Münze. Benötigt ein gebautes Lager.',inputs:1,outputs:1,rarity:2,amount:1},
 tempel:{name:'Tempel',description:'Erste Aktivierung: +1 Glanz, +1 Geistesblitz, +1 Münze. Sackgasse.',inputs:1,outputs:0,rarity:2,amount:1},
 altar:{name:'Altar',description:'Opfert zwei für diese Partie ausgewählte Ressourcenarten sofort. Jede Opferbelohnung einmalig.',inputs:1,outputs:1,rarity:2,amount:1},
 fischgrund:{name:'Fischgrund',description:'Erste Aktivierung: +6 Münzen. Vier Anschlüsse. Nur als Opferbelohnung im Stack; Fischertrag noch nicht definiert.',inputs:1,outputs:3,rarity:1,amount:0},
 drachenhort:{name:'Drachenhort',description:'2 Kohle Vorrat; liefert bei Wasserzufluss 1 Kohle. Im Lager +5 Münzen je Kohle.',inputs:0,outputs:2,resource:'Kohle',rarity:2,amount:1},
 koehlerei:{name:'Köhlerei',description:'Lagert bis zu 2 Holz. 2 Holz → 1 Kohle. Kohle bringt im Lager 5 Münzen.',inputs:1,outputs:1,rarity:2,amount:4},
 spiegel2:{name:'Doppelspiegel',description:'Vervielfacht einen Impuls auf zwei Ausgänge.',inputs:1,outputs:2,rarity:1,amount:7},
 spiegel3:{name:'Tripelspiegel',description:'Vervielfacht einen Impuls auf drei Ausgänge.',inputs:1,outputs:3,rarity:3,amount:5},
 quelleX:{name:'Wildgetreide',description:'12 Ähren Vorrat; erzeugt 1 Ähre je Produktionstakt.',inputs:0,outputs:2,resource:'Ähren',rarity:1,amount:2},
 quelleY:{name:'Flachswiese',description:'12 Flachs Vorrat; erzeugt 1 Flachs je Produktionstakt.',inputs:0,outputs:2,resource:'Flachs',rarity:2,amount:4},
 quelleZ:{name:'Lehmgrube',description:'3 Lehm Vorrat; liefert je Produktionstakt 1 Lehm. Im Lager +1 Geistesblitz.',inputs:0,outputs:3,resource:'Lehm',rarity:2,amount:1},
 waage:{name:'Waage',description:'Vorläufiges Waagenrezept: 3 Wasser → 1 Flachs.',inputs:1,outputs:1,rarity:2,amount:4,recipe:{from:'Wasser',to:'Flachs',cost:3}},
 waageZ:{name:'Resonanzwaage',description:'Vorläufiges Waagenrezept: 3 Flachs → 1 Lehm.',inputs:1,outputs:1,rarity:4,amount:0,recipe:{from:'Flachs',to:'Lehm',cost:3}},
 gehoelz:{name:'Gehölz',description:'4 Holz Vorrat; liefert bei Wasserzufluss 1 Holz.',inputs:0,outputs:2,resource:'Holz',rarity:1,amount:8},
 steinvorkommen:{name:'Steinvorkommen',description:'4 Stein Vorrat; liefert bei Wasserzufluss 1 Stein.',inputs:0,outputs:2,resource:'Stein',rarity:1,amount:7},
 kristallvorkommen:{name:'Kristallvorkommen',description:'12 Kristalle Vorrat; liefert bei Wasserzufluss 1 Kristall.',inputs:0,outputs:2,resource:'Kristall',rarity:3,amount:4},
 humuslager:{name:'Humusvorrat',description:'12 Humus Vorrat; erzeugt 1 Humus je Produktionstakt.',inputs:0,outputs:2,resource:'Humus',rarity:2,amount:3},
 bergkaserne:{name:'Bergkaserne',description:'5 Kampfzwerge Vorrat; entsendet 1 je Aktivierung.',inputs:1,outputs:1,rarity:2,amount:1},
 waldkaserne:{name:'Waldkaserne',description:'5 Elfenmagier Vorrat; entsendet 1 je Aktivierung.',inputs:1,outputs:1,rarity:2,amount:1},
 gefaengniskaserne:{name:'Gefängniskaserne',description:'5 Trolle Vorrat; entsendet 1 je Aktivierung.',inputs:1,outputs:1,rarity:2,amount:1},
 kriegsfeld:{name:'Kriegsfeld',description:'Defensiver Raubzug.',inputs:1,outputs:1,rarity:1,amount:0},
 lichtung:{name:'Lichtung',description:'Drei Anschlüsse. Je freiem Nachbarfeld einmal kostenlos neue Draft-Optionen ziehen.',inputs:1,outputs:2,rarity:2,amount:1},
 ruine:{name:'Ruine',description:'Sackgasse mit einem Anschluss, kein Effekt.',inputs:1,outputs:0,rarity:2,amount:1},
 schamanin:{name:'Schamanin',description:'Bei jeder Wasseraktivierung −1 Geistesblitz (mindestens 0); 4 Kristalle Gesamtvorrat, 1 Kristall pro Aktivierung bis zur Erschöpfung.',inputs:1,outputs:1,resource:'Kristall',rarity:2,amount:1},
 wegelagerer:{name:'Wegelagerer',description:'Fängt die nächsten 3 Ressourcen ohne Einlagerungsbonus ab; danach normaler Durchfluss.',inputs:1,outputs:1,rarity:2,amount:1},
 fallgitter:{name:'Fallgitter',description:'Antippen: öffnen oder schließen. Geschlossen staut es Ressourcen und stoppt Wasser; beim Öffnen fließen wartende Ressourcen weiter.',inputs:1,outputs:1,rarity:2,amount:1},
 dorffest:{name:'Dorffest',description:'Je Wasseraktivierung 2 Münzen pro bereits gebauter Weiterverarbeitungsstätte.',inputs:1,outputs:1,rarity:2,amount:1},
 naturwunder:{name:'Naturwunder',description:'Erste Wasseraktivierung: +1 Restvorrat an jedem bereits gebauten Ressourcenvorkommen, auch erschöpften.',inputs:1,outputs:2,rarity:2,amount:1},
 ...Object.fromEntries(Object.entries(FARM_RECIPES).map(([id,f])=>[id,{name:f.name,description:recipeText(f)+(f.starter?' · Startvorrat: 2 Saatgut':''),inputs:Object.keys(f.inputs).length,outputs:Object.keys(f.outputs).length,rarity:f.rarity,amount:f.amount,farmRecipe:f}]))
};
// Physical port count is fixed by the entity's functional slots.
// Single-copy cards; removal never returns a used card.
for(const type of Object.values(TYPES))if(type.amount>0)type.amount=1;
export const SOURCE_CAPACITY=Object.freeze({gehoelz:4,steinvorkommen:4,quelleZ:3,drachenhort:2,schamanin:4});
export function sourceCapacity(type){return SOURCE_CAPACITY[type]??RULES.sourceStock}
export function portCount(type){return TYPES[type].inputs+TYPES[type].outputs}
// Canonical edge order: forward, right, back, left. Rotate the whole shape, never individual edges.
export const PORT_SHAPES=Object.freeze({ruine:[2],schamanin:[2,0],wegelagerer:[2,1],fallgitter:[2,0],dorffest:[2,0],lichtung:[2,3,1],naturwunder:[2,0,1],bergkaserne:[2,0],waldkaserne:[2,1],gefaengniskaserne:[2,0],kriegsfeld:[2,0],urquelle:[0,3,1],schrank:[2],kupfermine:[2,0,1],hauptstrasse:[2,1],tempel:[2],altar:[2,0],fischgrund:[2,0,3,1],drachenhort:[0,2],koehlerei:[2,0],spiegel2:[2,3,1],spiegel3:[2,0,3,1],quelleX:[0,2],quelleY:[0,1],quelleZ:[0,2,1],waage:[2,0],waageZ:[2,1],gehoelz:[0,2],steinvorkommen:[0,1],kristallvorkommen:[0,2],humuslager:[0,1],acker:[2,3,1,0],dreschwerk:[2,0,1],saatgutsortierer:[2,1],kornmuehle:[2,0],backofen:[2,3,1,0],komposter:[2,3,0]});
export function rotatedPortEdges(type,rotation){return (PORT_SHAPES[type]??Array.from({length:portCount(type)},(_,i)=>i)).map(e=>(e+rotation/90)%4)}
export const REBALANCED_PORT_TYPES=Object.freeze(['kupfermine','naturwunder','quelleZ','hauptstrasse','wegelagerer','waldkaserne']);
export function atelierPortLayout(type,rotation=0,half=36){const dirs=[[half,0],[0,half],[-half,0],[0,-half]],inputs=TYPES[type].inputs;return rotatedPortEdges(type,rotation).map((edge,i)=>{const [x,y]=dirs[edge];return {x,y,kind:i<inputs?'in':'out',index:i<inputs?i:i-inputs}})}
// Grandfather the two physical sockets of already placed T-module predecessors.
const LEGACY_TWO_PORT_TYPES=new Set(['kupfermine','naturwunder','quelleZ']);
function validEdges(type,edges){return Array.isArray(edges)&&(edges.length===portCount(type)||LEGACY_TWO_PORT_TYPES.has(type)&&edges.length===2)&&new Set(edges).size===edges.length&&edges.every(e=>Number.isInteger(e)&&e>=0&&e<4)}
const copy=v=>JSON.parse(JSON.stringify(v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
// Legacy resource aliases are accepted only at the save boundary.
const LEGACY_RESOURCES=Object.freeze({X:'Wasser',Y:'Flachs',Z:'Lehm',Rohholz:'Holz',Feldstein:'Stein',Holzkohle:'Kohle'});
export function normalizeStock(raw={}){const stock={};for(const [r,v] of Object.entries(raw??{})){const name=Object.hasOwn(LEGACY_RESOURCES,r)?LEGACY_RESOURCES[r]:r;if(RESOURCE_TYPES.includes(name))stock[name]=(stock[name]??0)+count(v)}return stock}
const key=(lane,depth)=>lane+':'+depth;
export function validCell(lane,depth){return Number.isInteger(lane)&&lane>=0&&lane<GRID.lanes&&Number.isInteger(depth)&&depth>=0&&depth<GRID.depths}
// Live games use adjacency, with old manual helpers retained for historical model fixtures.
export function adjacentStrands(entities){
 const cells=new Map(entities.map(n=>[key(n.lane,n.depth),n])),result=[];
 const ports=n=>['in','out'].flatMap(kind=>Array.from({length:kind==='in'?TYPES[n.type].inputs:TYPES[n.type].outputs},(_,index)=>({kind,index,v:boardPortDirection(n,kind,index)}))).filter(p=>p.v);
 for(const a of entities)for(const p of ports(a)){const b=cells.get(key(a.lane+p.v.l,a.depth+p.v.d));if(!b||a.id.localeCompare(b.id)>=0)continue;
 const q=ports(b).find(q=>q.v.l===-p.v.l&&q.v.d===-p.v.d);if(!q)continue;
 result.push({id:JSON.stringify([a.id,p.kind,p.index,b.id,q.kind,q.index]),from:a.id,to:b.id,fromKind:p.kind,toKind:q.kind,fromPort:p.index,toPort:q.index,neutral:true,route:[[a.lane,a.depth],[b.lane,b.depth]]})}
 return result.sort((a,b)=>a.id.localeCompare(b.id))
}
export const FIELD_RULES=Object.freeze({glanz:{label:'Glanz',cost:1,rank:3}});
export const GLANZ_FIELDS_PER_RANK=Object.freeze([0,0,1,2,3,4,4,4,4]);
export const STARTING_GLANZ=1;
// Independent deterministic shuffle per rank. All five lanes participate, including the middle.
export function glanzLanesForDepth(g,depth){
 if(!Number.isInteger(depth)||depth<0||depth>=GRID.depths)return [];
 const order=Array.from({length:GRID.lanes},(_,i)=>i),seed=(Number.isInteger(g?.seed)?g.seed:1831565813)>>>0;
 const rng=random((seed^Math.imul(depth+1,0x9e3779b1)^0x85ebca6b)>>>0);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 return order.slice(0,GLANZ_FIELDS_PER_RANK[depth]);
}
export function fieldKind(g,lane,depth){return validCell(lane,depth)&&g.warFields?.includes(key(lane,depth))?'war':validCell(lane,depth)&&glanzLanesForDepth(g,depth).includes(lane)?'glanz':'normal'}
// The actual field remains secret until an adjacent entity has a facing physical socket.
export function visibleFieldKind(g,lane,depth){return adjacentField(g,lane,depth)?(fieldKind(g,lane,depth)==='war'?'war':fieldCost(g,lane,depth)?'glanz':'normal'):'hidden'}
export function fieldCost(raw,lane,depth){const kind=fieldKind(raw,lane,depth);return kind!=='glanz'||raw.unlockedFields?.includes(key(lane,depth))?null:{kind,...FIELD_RULES[kind]}}
export function canAffordField(g,lane,depth){const cost=fieldCost(g,lane,depth);return !cost||count(g.glanz)>=cost.cost}
export function canUnlockField(g,lane,depth){return g.runStatus==='active'&&!g.pendingActivation&&!!fieldCost(g,lane,depth)&&adjacentField(g,lane,depth)&&canAffordField(g,lane,depth)}
export function unlockField(raw,lane,depth){const g=normalizeGuild(raw);if(!canUnlockField(g,lane,depth))throw Error('Dieses Feld kann noch nicht freigeschaltet werden oder es fehlt 1 Glanz.');g.glanz-=FIELD_RULES.glanz.cost;g.unlockedFields.push(key(lane,depth));return g}
export function normalizeGuild(raw={}){
 const g=copy(raw??{});const legacy=!g.schema||g.schema<2;
 const oldSchema=g.schema??0;g.schema=18;g.tools=normalizeTools(g.tools);g.coins=count(g.coins);g.insights=count(g.insights);g.glanz=Number.isSafeInteger(g.glanz)&&g.glanz>=0?g.glanz:Math.min(Number.MAX_SAFE_INTEGER,count(g.fieldTokens?.fairy)+count(g.fieldTokens?.fact));delete g.fieldTokens;g.unlockedFields=Array.isArray(g.unlockedFields)?[...new Set(g.unlockedFields.filter(x=>typeof x==='string'))]:[];g.resilience=Math.max(0,Math.round(Number.isFinite(g.resilience)?g.resilience:Number.isFinite(g.stability)?g.stability:RULES.startingResilience));delete g.stability;
 let entities=Array.isArray(g.entities)?g.entities:[];if(!entities.some(n=>n.id==='origin'))entities.unshift({id:'origin',type:'urquelle'});
 // Shift the old board as one unit, keeping the previous topology intact.
 if(oldSchema<13&&entities.find(n=>n.id==='origin')?.lane===1){entities=entities.map(n=>({...n,lane:Number.isInteger(n.lane)?n.lane+1:n.lane}));if(Array.isArray(g.strands))g.strands=g.strands.map(s=>({...s,route:Array.isArray(s.route)?s.route.map(p=>[p[0]+1,p[1]]):s.route}));g.unlockedFields=g.unlockedFields.map(k=>{const [l,d]=k.split(':').map(Number);return key(l+1,d)})}
 const origin=entities.find(n=>n.id==='origin');entities=[origin,...entities.filter(n=>n.id!=='origin')];const used=new Set(),ids=new Set();g.entities=[];
 const legacyDepth=new Map(entities.map(n=>[n.id,n.id==='origin'?0:1]));if(legacy){const links=Array.isArray(g.strands)?g.strands:[];for(let pass=0;pass<GRID.depths-1;pass++){let changed=false;for(const s of links){if(!legacyDepth.has(s.from)||!legacyDepth.has(s.to)||s.to==='origin')continue;const d=Math.min(GRID.depths-1,legacyDepth.get(s.from)+1);if(d>legacyDepth.get(s.to)){legacyDepth.set(s.to,d);changed=true}}if(!changed)break}entities.sort((a,b)=>legacyDepth.get(a.id)-legacyDepth.get(b.id))}
 for(const n of entities){if(!n.id||ids.has(n.id)||g.entities.length>=GRID.lanes*GRID.depths)continue;let lane=n.lane,depth=n.depth;
  if(n.id==='origin'){lane=Math.floor(GRID.lanes/2);depth=0}
  if(!validCell(lane,depth)||used.has(key(lane,depth))){let found=false;const preferred=legacy?legacyDepth.get(n.id)??0:0;const depths=[...Array.from({length:GRID.depths-preferred},(_,i)=>i+preferred),...Array.from({length:preferred},(_,i)=>i)];for(const d of depths){for(const l of [2,1,3,0,4]){if(!used.has(key(l,d))){lane=l;depth=d;found=true;break}}if(found)break}}
  const type=n.id==='origin'?'urquelle':n.type==='test-schrank'?'schrank':n.type==='spiegel4'?'spiegel3':TYPES[n.type]&&n.type!=='urquelle'?n.type:'schrank';
  const stock=normalizeStock(n.stock);
  const e={id:n.id,type,lane,depth,stock,rotation:rotations.includes(n.rotation)?n.rotation:0,cursor:count(n.cursor)};if(validEdges(type,n.portEdges))e.portEdges=[...n.portEdges];else if(REBALANCED_PORT_TYPES.includes(type)&&!Array.isArray(n.portEdges)){const old=type==='quelleZ'?[0,2]:[2,0];e.portEdges=old.map(v=>(v+e.rotation/90)%4)}else if(type==='schrank'&&Array.isArray(n.portEdges)&&Number.isInteger(n.portEdges[0])&&n.portEdges[0]>=0&&n.portEdges[0]<4)e.portEdges=[n.portEdges[0]];if(TYPES[type].resource){e.natureBonus=n.natureBonus===1?1:0;e.remaining=Number.isInteger(n.remaining)?clamp(n.remaining,0,sourceCapacity(type)+e.natureBonus):sourceCapacity(type)}if(type==='wegelagerer'){e.ambushRemaining=Number.isInteger(n.ambushRemaining)?clamp(n.ambushRemaining,0,3):Math.max(0,3-Object.values(stock).reduce((a,b)=>a+b,0));}if(type==='fallgitter')e.gateOpen=n.gateOpen===true;if(type==='lichtung')e.refreshEdges=Array.isArray(n.refreshEdges)?[...new Set(n.refreshEdges.filter(x=>Number.isInteger(x)&&x>=0&&x<4))]:[];
  if(Object.hasOwn(BARRACKS,type))e.militaryRemaining=Number.isInteger(n.militaryRemaining)?clamp(n.militaryRemaining,0,5):5;if(type==='kriegsfeld'){e.raid=normalizeRaid(n.raid);if(!e.raid)continue;}
  used.add(key(lane,depth));ids.add(n.id);g.entities.push(e);
 }
 // Legacy free-position test networks are mapped to cells; retain valid links only.
 const input=Array.isArray(g.strands)?g.strands:[],ports=new Set();g.strands=[];
 const by=new Map(g.entities.map(n=>[n.id,n]));
 for(const s of input){const a=by.get(s.from),b=by.get(s.to),fp=s.fromPort??0,tp=s.toPort??0,fk=s.fromKind??'out',tk=s.toKind??'in';if(!a||!b||a.id===b.id||!validPort(a,fk,fp)||!validPort(b,tk,tp))continue;const ak=portKey(a.id,fk,fp),bk=portKey(b.id,tk,tp);if(ports.has(ak)||ports.has(bk))continue;const route=validRoute(a,b,fp,s.route,fk,tk,tp)?s.route:autoRoute(a,b,fp,fk,tk,tp);if(!route)continue;ports.add(ak);ports.add(bk);g.strands.push({id:s.neutral?JSON.stringify([a.id,fk,fp,b.id,tk,tp]):JSON.stringify([a.id,fp,b.id]),from:a.id,to:b.id,fromPort:fp,toPort:tp,...(s.neutral?{fromKind:fk,toKind:tk,neutral:true}:{}),route})}
 g.seed=(Number.isInteger(g.seed)?g.seed:1831565813)>>>0;g.warFields=warCells(g,GRID,(l,d)=>glanzLanesForDepth(g,d).includes(l));
 g.resources={Wasser:0,Flachs:0,Lehm:0,...normalizeStock(g.resources)};
 if(g.connectionMode==='adjacent'){g.strands=adjacentStrands(g.entities);for(const n of g.entities)if(fieldKind(g,n.lane,n.depth)==='glanz'&&!g.unlockedFields.includes(key(n.lane,n.depth)))g.unlockedFields.push(key(n.lane,n.depth))}
 // Rank and chosen-copy ledger are monotonic, even when an entity is removed.
 g.rank=clamp(Math.max(count(g.rank),1,...g.entities.map(n=>n.depth+1)),1,GRID.depths);
 g.level=g.level===2?2:1;g.deckChanges=g.deckChanges&&typeof g.deckChanges==='object'&&!Array.isArray(g.deckChanges)?g.deckChanges:{};
 g.placementFailures=Math.min(3,count(g.placementFailures));g.runNumber=Math.max(1,count(g.runNumber));g.runCorrect=Number.isSafeInteger(g.runCorrect)&&g.runCorrect>=0?g.runCorrect:count(g.tick);g.runStatus=g.resilience===0||g.runStatus==='ended'?'ended':g.runStatus==='paused'?'paused':'active';if(g.runStatus==='ended'&&!g.endReason)g.endReason=g.resilience===0?'resilience':'manual';
 const previous=g.draftTaken??{};g.draftTaken=Object.fromEntries(Object.keys(TYPES).filter(t=>t!=='urquelle').map(t=>[t,Math.max(count(previous[t]),g.entities.filter(n=>n.type===t).length)]));g.tick=count(g.tick);g.originCursor=count(g.originCursor);g.draftIndex=count(g.draftIndex);delete g.draftCredits;g.pendingActivation=oldSchema>=12&&g.runStatus!=='ended'&&typeof g.pendingActivation?.key==='string'&&g.pendingActivation.key.length>0?{key:g.pendingActivation.key,...(typeof g.pendingActivation.correct==='boolean'?{correct:g.pendingActivation.correct}:{})}:null;g.seed=(Number.isInteger(g.seed)?g.seed:1831565813)>>>0;g.altar=normalizeAltar(g.altar,g.seed);delete g.gold;g.freeActivations=Math.min(3,count(g.freeActivations));g.oneTimeRewards=Object.fromEntries(['kupfermine','tempel','fischgrund','naturwunder'].map(t=>[t,g.oneTimeRewards?.[t]===true]));g.bonusCards=Object.fromEntries(['kristallvorkommen','spiegel3','fischgrund'].map(t=>[t,Math.min(10,count(g.bonusCards?.[t]))]));g.forcedDraft=g.forcedDraft==='spiegel3'?'spiegel3':null;g.fished=Array.isArray(g.fished)?[...new Set(g.fished.filter(id=>typeof id==='string'&&g.entities.some(n=>n.id===id)))]:[];return g;
}
export function freshGuild(seed=1831565813){return normalizeGuild({schema:14,seed,glanz:STARTING_GLANZ,resilience:RULES.startingResilience,entities:[{id:'origin',type:'urquelle',lane:Math.floor(GRID.lanes/2),depth:0}],resources:{Wasser:0,Flachs:0}})}
export function freshRunGuild(seed){return normalizeGuild({...freshGuild(seed),connectionMode:'adjacent'})}
export function collectTool(raw,id){const g=normalizeGuild(raw),n=g.entities.find(e=>e.id===id),find=toolFind(g,n);if(g.runStatus!=='active'||g.pendingActivation||!find)throw Error('Dieses Werkzeug ist nicht verfügbar.');g.tools.push(find.tool);return g}
export function moveNode(){throw Error('Platzierte Entitäten können nicht verschoben werden.');}
export function toggleGate(raw,id){const g=normalizeGuild(raw),n=g.entities.find(n=>n.id===id);if(g.runStatus!=='active'||g.pendingActivation||n?.type!=='fallgitter')throw Error('Das Fallgitter kann gerade nicht bedient werden.');n.gateOpen=!n.gateOpen;return g;}
export function removeNode(raw,id){if(id==='origin')throw Error('Die Urquelle bleibt erhalten.');const g=normalizeGuild(raw);if(g.pendingActivation)throw Error('Schließe zuerst die begonnene Karte ab.');if(g.entities.some(n=>n.id===id&&n.type==='kriegsfeld'))throw Error('Kriegsfelder können nicht entfernt werden.');g.entities=g.entities.filter(n=>n.id!==id);g.strands=g.connectionMode==='adjacent'?adjacentStrands(g.entities):g.strands.filter(s=>s.from!==id&&s.to!==id);return g}
function validPort(n,kind,index){return Number.isInteger(index)&&index>=0&&(kind==='in'?index<TYPES[n.type].inputs:kind==='out'&&index<TYPES[n.type].outputs)&&!!portDirection(n,kind,index)}
function portKey(id,kind,index){return JSON.stringify([id,kind,index])}
export function portConnected(g,id,kind,index){return g.strands.some(s=>s.from===id&&(s.fromKind??'out')===kind&&s.fromPort===index||s.to===id&&(s.toKind??'in')===kind&&(s.toPort??0)===index)}
// Draw direction never defines transport. Conventional links are normalized to their original direction.
// Equal-role ports are physical links whose flow is determined from source reachability.
export function connectPorts(raw,from,fromKind,fromPort,to,toKind,toPort=0,route=null){
 const g=normalizeGuild(raw),a=g.entities.find(n=>n.id===from),b=g.entities.find(n=>n.id===to);
 if(!a||!b||a.id===b.id||!validPort(a,fromKind,fromPort)||!validPort(b,toKind,toPort))throw Error('Verbinde zwei unterschiedliche Anschlussstellen.');
 const path=route??autoRoute(a,b,fromPort,fromKind,toKind,toPort);if(!validRoute(a,b,fromPort,path,fromKind,toKind,toPort))throw Error('Kein gültiger Rasterweg zwischen diesen Kanten.');
 const keyA=portKey(from,fromKind,fromPort),keyB=portKey(to,toKind,toPort);
 g.strands=g.strands.filter(s=>![keyA,keyB].includes(portKey(s.from,s.fromKind??'out',s.fromPort))&&![keyA,keyB].includes(portKey(s.to,s.toKind??'in',s.toPort??0)));
 // Store all newly drawn physical strands independently of drag direction, even when nominal roles differ.
 const forward=keyA.localeCompare(keyB)<=0;
 const [x,xk,xp,y,yk,yp]=forward?[from,fromKind,fromPort,to,toKind,toPort]:[to,toKind,toPort,from,fromKind,fromPort];
 g.strands.push({id:JSON.stringify([x,xk,xp,y,yk,yp]),from:x,to:y,fromKind:xk,toKind:yk,fromPort:xp,toPort:yp,neutral:true,route:forward?path.map(p=>[...p]):[...path].reverse().map(p=>[...p])});
 return g;
}
export function connect(raw,from,to,fromPort=0,route=null){const g=normalizeGuild(raw),a=g.entities.find(n=>n.id===from),b=g.entities.find(n=>n.id===to);if(!a||!b||a.id===b.id)throw Error('Verbinde zwei verschiedene Entitäten.');if(!TYPES[b.type].inputs||!Number.isInteger(fromPort)||fromPort<0||fromPort>=TYPES[a.type].outputs)throw Error('Ungültiger Anschluss.');const path=route??autoRoute(a,b,fromPort);if(!validRoute(a,b,fromPort,path))throw Error('Kein gültiger Rasterweg zwischen diesen Kanten.');const keys=[portKey(from,'out',fromPort),portKey(to,'in',0)];g.strands=g.strands.filter(s=>!keys.includes(portKey(s.from,s.fromKind??'out',s.fromPort))&&!keys.includes(portKey(s.to,s.toKind??'in',s.toPort??0)));g.strands.push({id:JSON.stringify([from,fromPort,to]),from,to,fromPort,toPort:0,route:path});return g}
export function disconnect(raw,id){const g=normalizeGuild(raw);g.strands=g.strands.filter(s=>s.id!==id);return g}
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
// Each physical copy has equal weight; the three offers are distinct types.
// Only the chosen copy is permanently consumed. Unchosen candidates return to the urn.
export function deckSpec(g,type){const base=TYPES[type],stage=levelDeck(g.level)[type]??{},override=g.deckChanges?.[type]??{},s={...base,...stage};const enabled=['gehoelz','steinvorkommen','kristallvorkommen','schrank','spiegel2','spiegel3','quelleZ','kupfermine','hauptstrasse','tempel','altar','fischgrund','drachenhort','lichtung','naturwunder','fallgitter','dorffest','ruine','schamanin','wegelagerer',...Object.keys(BARRACKS)].includes(type)||Object.hasOwn(PROCESSING_RECIPES,type);return {...s,amount:!enabled?0:clamp(count(Number.isInteger(override.amount)?override.amount:s.amount),0,1)+(enabled?count(g.bonusCards?.[type]):0),rarity:clamp(count(Number.isInteger(override.rarity)?override.rarity:s.rarity)||1,1,GRID.depths)}}
function remaining(g,type){return Math.max(0,deckSpec(g,type).amount-(g.draftTaken[type]??0))}
export function hasRemainingEntities(raw){const g=normalizeGuild(raw);return Object.keys(TYPES).some(type=>remaining(g,type)>0)}
function draftEligible(g,type){return (type!=='hauptstrasse'||g.entities.some(n=>n.type==='schrank'))&&(type===g.forcedDraft||deckSpec(g,type).rarity<=g.rank)}
export function urnState(raw){const g=normalizeGuild(raw);return Object.keys(TYPES).map(type=>[type,deckSpec(g,type)]).filter(([,s])=>s.amount>0).map(([type,s])=>({type,rarity:s.rarity,amount:s.amount,remaining:remaining(g,type),eligible:draftEligible(g,type)}))}
export function placementLimit(raw){return Math.min(GRID.depths,normalizeGuild(raw).rank+1)}
// The required edge is expressed in the new cell's coordinates, not its neighbor's.
// Physical ports remain neutral.
const BUILD_EDGES=[{l:0,d:1},{l:1,d:0},{l:0,d:-1},{l:-1,d:0}];
export function incomingBuildEdges(g,lane,depth){
 if(!validCell(lane,depth)||g.entities.some(n=>n.lane===lane&&n.depth===depth))return [];
 const result=[];
 for(let edge=0;edge<BUILD_EDGES.length;edge++){
  const v=BUILD_EDGES[edge],n=g.entities.find(n=>n.lane===lane+v.l&&n.depth===depth+v.d);
  if(!n)continue;const spec=TYPES[n.type];if(!spec)continue;
  const facing=['in','out'].some(kind=>Array.from({length:kind==='in'?spec.inputs:spec.outputs},(_,i)=>boardPortDirection(n,kind,i)).some(p=>p&&p.l===-v.l&&p.d===-v.d));
  if(facing)result.push(edge);
 }
 return result;
}
export function adjacentField(g,lane,depth){return incomingBuildEdges(g,lane,depth).length>0}
export function hasBuildField(g){for(let d=0;d<GRID.depths;d++)for(let l=0;l<GRID.lanes;l++)if(adjacentField(g,l,d))return true;return false}
export function canPlace(raw,lane,depth){const g=normalizeGuild(raw);return g.runStatus==='active'&&!g.pendingActivation&&g.resilience>=RULES.draftCost&&adjacentField(g,lane,depth)&&!fieldCost(g,lane,depth)&&draftOffers(g,lane,depth).length>0}
function clearingDirections(g,lane,depth){if(!validCell(lane,depth)||g.entities.some(n=>n.lane===lane&&n.depth===depth))return [];return g.entities.filter(n=>n.type==='lichtung').flatMap(n=>['in','out'].flatMap(kind=>Array.from({length:kind==='in'?TYPES.lichtung.inputs:TYPES.lichtung.outputs},(_,i)=>boardPortDirection(n,kind,i)).filter(v=>v&&n.lane+v.l===lane&&n.depth+v.d===depth).map(v=>({n,edge:BUILD_EDGES.findIndex(e=>e.l===v.l&&e.d===v.d)}))));}
export function canRefreshDraft(raw,lane,depth){const g=normalizeGuild(raw);const dirs=clearingDirections(g,lane,depth);return dirs.length>0&&dirs.every(({n,edge})=>!n.refreshEdges.includes(edge))&&draftOffers(g,lane,depth).length>0;}
export function refreshDraft(raw,lane,depth){const g=normalizeGuild(raw);if(!canRefreshDraft(g,lane,depth))throw Error('Für dieses Feld ist kein weiterer Lichtungs-Refresh verfügbar.');const {n,edge}=clearingDirections(g,lane,depth)[0];n.refreshEdges.push(edge);return g;}
export function draftOffers(raw,lane,depth){const g=normalizeGuild(raw);if((lane!==undefined||depth!==undefined)&&(!adjacentField(g,lane,depth)||fieldCost(g,lane,depth)||fieldKind(g,lane,depth)==='war'))return [];if(g.runStatus!=='active'||g.pendingActivation||g.resilience<RULES.draftCost||g.entities.length>=GRID.lanes*GRID.depths)return [];const refreshed=clearingDirections(g,lane,depth).some(({n,edge})=>n.refreshEdges.includes(edge));const seed=(g.seed^Math.imul(g.draftIndex+1,2654435761))>>>0;const r=random((seed^(refreshed?0x5bc73d19:0))>>>0);const pool=Object.keys(TYPES).filter(t=>deckSpec(g,t).amount>0&&draftEligible(g,t)&&remaining(g,t)>0&&((lane===undefined&&depth===undefined)||eligibleRotations(g,t,lane,depth).length>0)),offers=[];
 if(g.forcedDraft&&pool.includes(g.forcedDraft)){offers.push(g.forcedDraft);pool.splice(pool.indexOf(g.forcedDraft),1)}
 if(g.draftIndex===0&&pool.includes('gehoelz')){offers.push('gehoelz');pool.splice(pool.indexOf('gehoelz'),1)}
 while(offers.length<3&&pool.length){let draw=Math.floor(r()*pool.reduce((sum,t)=>sum+remaining(g,t),0));let index=0;for(;index<pool.length-1;index++){draw-=remaining(g,pool[index]);if(draw<0)break}offers.push(pool.splice(index,1)[0])}if(refreshed&&pool.length){const prior=copy(g);for(const n of prior.entities)if(n.type==='lichtung')n.refreshEdges=[];const previous=draftOffers(prior,lane,depth);if(offers.length===previous.length&&offers.every(t=>previous.includes(t))){const replacement=pool.find(t=>!previous.includes(t));if(replacement){const i=offers.findLastIndex(t=>t!==g.forcedDraft&&!(g.draftIndex===0&&t==='gehoelz'));if(i>=0)offers[i]=replacement}}}return offers}
export function eligibleRotations(g,type,lane,depth){
 if(lane===undefined&&depth===undefined)return [...rotations];
 if(!validCell(lane,depth))return [];
 const required=incomingBuildEdges(g,lane,depth);if(!required.length)return [];
 return rotations.filter(rotation=>{const edges=rotatedPortEdges(type,rotation);return edges.some(e=>required.includes(e))&&edges.every(e=>{const v=BUILD_EDGES[e];return validCell(lane+v.l,depth+v.d)})});
}
export function draftRotation(raw,type,lane,depth){
 const g=normalizeGuild(raw),rng=random((g.seed^Math.imul(g.draftIndex+1,2246822519)^Math.imul(Object.keys(TYPES).indexOf(type)+1,3266489917))>>>0),choices=eligibleRotations(g,type,lane,depth);
 if(!choices.length)return null;
 const first=rotations[Math.floor(rng()*4)];return choices.includes(first)?first:choices[Math.floor(rng()*choices.length)];
}
export function draftPortEdges(raw,type,lane,depth){const rotation=draftRotation(raw,type,lane,depth);return rotation===null?[]:rotatedPortEdges(type,rotation)}
export function placeDraft(raw,type,id,lane,depth){const g=normalizeGuild(raw);if(!canPlace(g,lane,depth)||g.entities.some(n=>n.id===id))throw Error('Wähle ein freies Feld mit zuführendem Verbindungspunkt.');if(!draftOffers(g,lane,depth).includes(type))throw Error('Diese Entität steht nicht zur Auswahl.');g.entities.push({id,type,lane,depth,rotation:draftRotation(g,type,lane,depth),portEdges:draftPortEdges(g,type,lane,depth),cursor:0,stock:{},...(TYPES[type].resource?{remaining:sourceCapacity(type)}:{})});if(g.connectionMode==='adjacent')g.strands=adjacentStrands(g.entities);g.draftTaken[type]++;if(g.forcedDraft&&draftOffers(raw,lane,depth).includes(g.forcedDraft))g.forcedDraft=null;g.rank=Math.max(g.rank,depth+1);const free=hammerFree(g);g.draftIndex++;spendResilience(g,free?0:RULES.draftCost);return g}
export function warDraftOffers(raw,lane,depth){const g=normalizeGuild(raw);if(g.runStatus!=='active'||g.pendingActivation||fieldKind(g,lane,depth)!=='war'||!adjacentField(g,lane,depth)||!eligibleRotations(g,'kriegsfeld',lane,depth).length)return [];return raidChoices(g,lane,depth)}
export function placeWarDraft(raw,loot,id,lane,depth){const g=normalizeGuild(raw),raid=warDraftOffers(g,lane,depth).find(r=>r.loot===loot);if(!raid||g.entities.some(n=>n.id===id))throw Error('Dieser Raubzug ist nicht verfügbar.');const rotation=draftRotation(g,'kriegsfeld',lane,depth);g.entities.push({id,type:'kriegsfeld',lane,depth,rotation,portEdges:rotatedPortEdges('kriegsfeld',rotation),cursor:0,stock:{},raid});if(g.connectionMode==='adjacent')g.strands=adjacentStrands(g.entities);g.rank=Math.max(g.rank,depth+1);return g}
export function spendResilience(g,points){g.resilience=Math.max(0,g.resilience-points);if(g.resilience===0){g.runStatus='ended';g.endReason='resilience';g.pendingActivation=null}return g}
// No draft credits or rejection penalty: free fields may be inspected or left unbuilt.
export function resolveBlockedDrafts(raw){return normalizeGuild(raw)}
export function questionKey(packId,id){return JSON.stringify([packId,id])}
// Ampel deadlines use the lifetime count of answered cards, not real time.
export const REVIEW_CHOICES=Object.freeze({red:5,yellow:15,green:null});
export function nextQuestion(packs,progress={},avoid=null){
 const review=progress.review??{},count=progress.answered??0;
 const pool=packs.flatMap(p=>p.questions.map(q=>({packId:p.packId,key:questionKey(p.packId,q.id),q}))).filter(r=>{const x=review[r.key];return x?.rating!=='green'&&(!x?.rating||x.due<=count)});
 if(!pool.length)return null;
 return (pool.length>1?pool.filter(r=>r.key!==avoid):pool).sort((a,b)=>{const x=review[a.key],y=review[b.key];const score=r=>!r?1:r.due<=count?0:2;return score(x)-score(y)||(x?.due??0)-(y?.due??0)||(x?.attempts??0)-(y?.attempts??0)})[0]
}
export const normalizeAnswer=v=>String(v??'').toLowerCase().trim().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
export function isCorrect(q,v){if(q.type==='single-choice')return Number.isInteger(v)&&v===q.correctIndex;if(q.type==='multiple-choice')return Array.isArray(v)&&v.length===q.correctIndices.length&&new Set(v).size===v.length&&v.every(i=>q.correctIndices.includes(i));if(q.type==='free-text'){const n=normalizeAnswer(v);return !!n&&q.answers.some(a=>normalizeAnswer(a)===n)}return false}

// Persist the card and optional storage release. Charge once when the reviewed answer is settled.
export function beginActivation(raw,key,releaseId=null){
 const g=normalizeGuild(raw);if(g.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');if(typeof key!=='string'||!key)throw Error('Keine Karte verfügbar.');
 if(g.pendingActivation){if(g.pendingActivation.key!==key)throw Error('Eine andere Karte ist bereits aktiviert.');return g}
 if(releaseId!==null)throw Error('Das Lager ist eine Sackgasse und kann nicht mehr entleert werden.');g.pendingActivation={key};
 return g;
}
export function submitActivation(raw,key,correct){
 const g=normalizeGuild(raw);if(g.runStatus!=='active'||g.pendingActivation?.key!==key)throw Error('Keine passende aktivierte Karte.');
 if(typeof g.pendingActivation.correct==='boolean')return g;
 g.pendingActivation.correct=!!correct;return g;
}
export function cancelActivation(raw){
 const g=normalizeGuild(raw);if(g.pendingActivation&&typeof g.pendingActivation.correct==='boolean')throw Error('Bewerte zuerst die beantwortete Karte.');g.pendingActivation=null;return g;
}
export function recordAnswer(raw,progress,key,correct,rating=null){
 let guild=normalizeGuild(raw);const p=copy(progress??{});if(rating!==null&&!Object.hasOwn(REVIEW_CHOICES,rating))throw Error('Ungültige Lernampel.');
 if(guild.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');
 // Model callers may settle an answer atomically; interactive clients persist the card first.
 if(!guild.pendingActivation)guild=beginActivation(guild,key);
 if(guild.runStatus==='ended')return {guild,progress:p};
 if(guild.pendingActivation?.key!==key)throw Error('Die Karte stimmt nicht mit der Aktivierung überein.');
 if(typeof guild.pendingActivation.correct==='boolean')correct=guild.pendingActivation.correct;
 guild.pendingActivation=null;
 p.answered=(p.answered??0)+1;p.correct=(p.correct??0)+(correct?1:0);p.artifacts=p.artifacts??0;p.review=p.review??{};const r=p.review[key]??{};
 p.review[key]={attempts:(r.attempts??0)+1,correct:(r.correct??0)+(correct?1:0),due:rating==='green'?null:p.answered+(rating===null?(correct?12:3):REVIEW_CHOICES[rating]),...(rating!==null?{rating}:{})};
 if(guild.freeActivations>0)guild.freeActivations--;else spendResilience(guild,correct?RULES.correctCost:RULES.wrongCost);
 if(correct)guild.runCorrect++;
 return {guild,progress:p}
}
