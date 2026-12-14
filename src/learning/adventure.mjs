import {encounter,resolve} from './encounters.mjs';
import {reviewCard} from './schedule.mjs';
import {BOSS_ORDER,worldOrder} from './worlds.mjs';
const fingerprint=keys=>{let h=2166136261;for(const c of JSON.stringify([...keys].sort()))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(36)};
export function buildCampaign(pack,cards,worldIndex=0,revision=0){
 const theme=BOSS_ORDER[worldIndex];if(!theme)return [];
 const stages=[],pool=cards.filter(c=>c.packId===pack.packId);const stageId=parts=>JSON.stringify(revision?[...parts,'world',worldIndex,'revision',revision]:parts);
 for(const category of pack.categories){
  const chapter=pool.filter(c=>c.q.categoryId===category.id);
  for(const sub of category.subcategories){const group=chapter.filter(c=>c.q.subcategoryId===sub.id);for(let i=0;i<group.length;i+=6){const list=group.slice(i,i+6),keys=list.map(c=>c.key);stages.push({id:stageId([pack.packId,category.id,sub.id,i/6,fingerprint(keys)]),kind:'checkpoint',title:sub.title+(group.length>6?' · '+(i/6+1):''),categoryId:category.id,chapter:category.title,keys,packId:pack.packId,theme:theme.id,worldIndex})}}
 }
 if(pool.length){const keys=pool.map(c=>c.key);stages.push({id:stageId([pack.packId,'world-boss',theme.id,fingerprint(keys)]),kind:'boss',title:theme.title,art:theme.id,theme:theme.id,worldIndex,chapter:'Finale',keys,packId:pack.packId})}return stages
}
export function buildWorlds(packs,cards,progress={}){
 const order=worldOrder(packs,progress),byId=new Map(packs.map(p=>[p.packId,p]));let unlocked=true;
 return BOSS_ORDER.map((theme,index)=>{const packId=order[index]??null,pack=byId.get(packId),stages=pack?buildCampaign(pack,cards,index,progress.adventure?.worldRevisions?.[index]??0):[],complete=!!stages.length&&stages.every(s=>!!progress.adventure?.completed?.[s.id]);const world={index,theme,packId,pack,stages,complete,unlocked};unlocked=unlocked&&complete;return world})
}
export function pathStatus(stages,progress={},worldUnlocked=true){let open=worldUnlocked;return stages.map(stage=>{const record=progress.adventure?.completed?.[stage.id];const complete=!!record;const unlocked=worldUnlocked&&(open||complete);open=open&&complete;return {...stage,complete,unlocked,record}})}
export const BOSS_PHASES=Object.freeze([{title:'Die erste Prüfung',subtitle:'Durchbrich die Verteidigung.'},{title:'Gegenangriff',subtitle:'Der Boss sammelt seine Kräfte.'},{title:'Letzter Widerstand',subtitle:'Vergangene Fehler kehren zurück. Fehlschläge kosten 2 LP.'}]);
export function battleRules(n){const size=Math.min(4,Math.max(1,Math.ceil(n/3)));return {target:size*3,playerMax:4,bossMax:size,limit:size*3,phaseSize:size}}
function bossPlan(keys,progress,random){const pool=[...keys];for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}const rules=battleRules(pool.length),plan=Array.from({length:rules.limit},(_,i)=>pool[i%pool.length]);const historical=pool.filter(k=>{const r=progress.review?.[k];return (r?.attempts??0)>(r?.correct??0)}).sort((a,b)=>{const x=progress.review[a],y=progress.review[b];return (x.correct??0)/x.attempts-(y.correct??0)/y.attempts||(y.lastReviewedAt??0)-(x.lastReviewedAt??0)}).slice(0,3);
 const final=plan.slice(2*rules.phaseSize);for(const k of historical)if(!final.includes(k))final.push(k);const sizes=[rules.phaseSize,rules.phaseSize,final.length];return {keys:[...plan.slice(0,2*rules.phaseSize),...final],rules:{...rules,target:sizes.reduce((a,b)=>a+b,0),limit:2*rules.phaseSize+final.length},phase:1,phaseSizes:sizes,phaseEnd:sizes[0],missedKeys:[],recallKeys:historical,battleVersion:2}}
export function bossDamage(run){return run?.battleVersion===2&&run.phase===3?2:1}
export function startAdventure(progress,stage,stages,now=Date.now(),random=Math.random,id=String(now)+'-'+Math.random()){
 if(progress.adventure?.active?.status==='running')throw Error('Setze zuerst dein laufendes Abenteuer fort oder beende es.');
 const allowed=pathStatus(stages,progress).find(x=>x.id===stage.id);if(!allowed?.unlocked)throw Error('Dieser Abschnitt ist noch gesperrt.');
 stage=allowed;const keys=[...new Set(stage.keys)];if(!keys.length)throw Error('Keine Karten verfügbar.');
 let rules={target:Math.ceil(keys.length*.6),limit:keys.length,bossMax:0,playerMax:0};
 const plan=stage.kind==='boss'?bossPlan(keys,progress,random):null;if(plan)rules=plan.rules;
 const active={id,stageId:stage.id,packId:stage.packId,kind:stage.kind,title:stage.title,art:stage.art??null,theme:stage.theme??null,worldIndex:stage.worldIndex??0,chapter:stage.chapter,keys:keys.slice(0,rules.limit),index:0,correct:0,wrong:0,target:rules.target,bossMax:rules.bossMax,playerMax:rules.playerMax,bossHp:rules.bossMax,playerHp:rules.playerMax,status:'running',startedAt:now,...(plan?{keys:plan.keys,phase:plan.phase,phaseSizes:plan.phaseSizes,phaseEnd:plan.phaseEnd,missedKeys:plan.missedKeys,recallKeys:plan.recallKeys,battleVersion:plan.battleVersion}:{})};
 return {...progress,adventure:{...progress.adventure,active}};
}
export function advanceRun(run,correct,choice=0){if(run?.status!=='running'||run.index>=run.keys.length||typeof correct!=='boolean')throw Error('Dieser Abschnitt ist bereits beendet.');const next={...run,index:run.index+1,correct:run.correct+Number(correct),wrong:run.wrong+Number(!correct)};if(run.battleVersion===3)return resolve(run,next,correct,choice);if(run.kind==='boss'&&run.battleVersion===2){return advancePhasedBoss(run,next,correct)}if(run.kind==='boss'){next.bossHp=Math.max(0,run.bossHp-Number(correct));next.playerHp=Math.max(0,run.playerHp-Number(!correct));if(!next.bossHp)next.status='won';else if(!next.playerHp||next.index>=next.keys.length)next.status='lost'}else if(next.index>=next.keys.length)next.status=next.correct>=next.target?'won':'lost';return next}
function advancePhasedBoss(run,next,correct){
 const key=run.keys[run.index];next.keys=[...run.keys];next.phaseSizes=[...run.phaseSizes];next.missedKeys=[...run.missedKeys];next.recallKeys=[...run.recallKeys];
 if(!correct){next.playerHp=Math.max(0,run.playerHp-bossDamage(run));if(!next.missedKeys.includes(key))next.missedKeys.push(key);if(!next.playerHp){next.status='lost';return next}
 // Incorrect answers are queued behind the remaining cards in the same phase.
 next.keys.splice(run.phaseEnd,0,key);next.phaseEnd++;return next}
 next.bossHp=Math.max(0,run.bossHp-1);
 if(next.bossHp)return next;
 if(run.phase===3){next.status='won';return next}
 next.phase=run.phase+1;
 if(next.phase===3){next.recallKeys=[...new Set([...next.recallKeys,...next.missedKeys])];const final=next.keys.slice(next.index);const extra=next.recallKeys.filter(k=>!final.includes(k));next.keys.push(...extra);next.phaseSizes[2]+=extra.length;next.target+=extra.length}
 next.bossMax=next.phaseSizes[next.phase-1];next.bossHp=next.bossMax;next.phaseEnd=next.index+next.bossMax;return next
}
export function commitAdventureAnswer(progress,runId,key,correct,rating,now=Date.now(),choice=0,index){
 const run=progress.adventure?.active;if((index!==undefined&&run?.index!==index)||run?.id!==runId||run.status!=='running'||run.keys[run.index]!==key)throw Error('Abenteuer wurde bereits geändert. Öffne den Lernpfad erneut.');
 const next=advanceRun(run,correct,choice),p=reviewCard(progress,key,correct,rating,now),adventure={...p.adventure,active:next};
 if(next.status!=='running'){next.finishedAt=now;adventure.lastResult={stageId:run.stageId,title:run.title,kind:run.kind,status:next.status,correct:next.correct,answered:next.index,at:now};if(next.status==='won'){const prev=adventure.completed?.[run.stageId];adventure.completed={...adventure.completed,[run.stageId]:{at:now,bestCorrect:Math.max(prev?.bestCorrect??0,next.correct),wins:(prev?.wins??0)+1}}}}
 return {...p,adventure};
}
export function abandonAdventure(progress){return {...progress,adventure:{...progress.adventure,active:null}}}
export function resumeCards(run,cards){if(!run||!Array.isArray(run.keys))return null;const byKey=new Map(cards.map(c=>[c.key,c]));const list=run.keys.map(k=>byKey.get(k));return list.every(Boolean)?list:null}

// All world assignments are validated against the current pack library, not the selected view.
export function startWorldAdventure(progress,stageId,packs,cards,now=Date.now(),random=Math.random,id=String(now)+'-'+Math.random()){
 const worlds=buildWorlds(packs,cards,progress),world=worlds.find(w=>w.stages.some(s=>s.id===stageId));if(!world?.unlocked)throw Error('Besiege zuerst den Boss der vorherigen Welt.');
 const order=worldOrder(packs,progress),p={...progress,adventure:{...progress.adventure,packOrder:order}};
 const result=startAdventure(p,world.stages.find(s=>s.id===stageId),world.stages,now,random,id)
 if(result.adventure.active.kind==="boss")result.adventure.active=encounter(result.adventure.active)
 return result
}

// The current world can change packs, but earlier boss victories cannot be bypassed.
// Revision-scoped IDs preserve historical achievements without reusing them after a reset.
export function worldPackOptions(packs,cards,progress,index){
 const worlds=buildWorlds(packs,cards,progress),world=worlds[index];if(!world?.unlocked||world.complete)return [];
 const active=progress.adventure?.active;if(active?.status==='running'&&active.packId!==world.packId)return [];
 const earlier=new Set(worlds.slice(0,index).map(w=>w.packId));
 return packs.filter(p=>p.packId!==world.packId&&!earlier.has(p.packId)&&cards.some(c=>c.packId===p.packId)).map(pack=>({pack,futureIndex:worlds.findIndex(w=>w.packId===pack.packId)}));
}
export function changeWorldPack(progress,index,packId,packs,cards){
 const worlds=buildWorlds(packs,cards,progress),world=worlds[index],option=worldPackOptions(packs,cards,progress,index).find(x=>x.pack.packId===packId);
 if(!option)throw Error('Dieses Fragenpaket kann hier nicht ausgewählt werden.');
 const order=worldOrder(packs,progress),revisions={...progress.adventure?.worldRevisions},bump=i=>{revisions[i]=(revisions[i]??0)+1};
 if(option.futureIndex>index){order[option.futureIndex]=world.packId;bump(option.futureIndex)}
 order[index]=packId;bump(index);
 const adventure={...progress.adventure,packOrder:order,worldRevisions:revisions};
 if(adventure.active?.packId===world.packId)adventure.active=null;
 return {...progress,adventure};
}
