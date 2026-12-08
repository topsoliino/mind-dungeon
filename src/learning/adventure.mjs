import {reviewCard} from './schedule.mjs';
const BOSSES={grundlagen:['Das Nebelwesen','mist'],lernen:['Der Vermeidungsschatten','shadow'],anwendung:['Der Entscheidungswirbel','swirl'],zwang:['Der Zweifelgeist','shadow'],trauma:['Der Erinnerungsnebel','mist']};
const FALLBACK=[['Der Nebelwächter','mist'],['Das Rätselwesen','swirl'],['Der Wissensschatten','shadow']];
const fingerprint=keys=>{let h=2166136261;for(const c of JSON.stringify([...keys].sort()))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(36)};
export function buildCampaign(pack,cards){
 const stages=[],pool=cards.filter(c=>c.packId===pack.packId);
 for(const [index,category] of pack.categories.entries()){
  const chapter=pool.filter(c=>c.q.categoryId===category.id);if(!chapter.length)continue;
  for(const sub of category.subcategories){const group=chapter.filter(c=>c.q.subcategoryId===sub.id);for(let i=0;i<group.length;i+=6){const list=group.slice(i,i+6),keys=list.map(c=>c.key);stages.push({id:JSON.stringify([pack.packId,category.id,sub.id,i/6,fingerprint(keys)]),kind:'checkpoint',title:sub.title+(group.length>6?' · '+(i/6+1):''),categoryId:category.id,chapter:category.title,keys,packId:pack.packId})}}
  const keys=chapter.map(c=>c.key),[title,art]=(pack.packId==='kvt3-konfrontationsverfahren'?BOSSES[category.id]:null)??FALLBACK[index%FALLBACK.length];stages.push({id:JSON.stringify([pack.packId,category.id,'boss',fingerprint(keys)]),kind:'boss',title,art,chapter:category.title,categoryId:category.id,keys,packId:pack.packId});
 }return stages;
}
export function pathStatus(stages,progress={}){let open=true;return stages.map(stage=>{const record=progress.adventure?.completed?.[stage.id];const complete=!!record;const unlocked=open||complete;open=open&&complete;return {...stage,complete,unlocked,record}})}
export function battleRules(n){const target=Math.min(5,Math.max(1,n-2));return {target,playerMax:Math.min(3,n-target+1),bossMax:target,limit:Math.min(n,target+2)}}
export function startAdventure(progress,stage,stages,now=Date.now(),random=Math.random,id=String(now)+'-'+Math.random()){
 if(progress.adventure?.active?.status==='running')throw Error('Setze zuerst dein laufendes Abenteuer fort oder beende es.');
 const allowed=pathStatus(stages,progress).find(x=>x.id===stage.id);if(!allowed?.unlocked)throw Error('Dieser Abschnitt ist noch gesperrt.');
 stage=allowed;const keys=[...new Set(stage.keys)];if(!keys.length)throw Error('Keine Karten verfügbar.');
 let rules={target:Math.ceil(keys.length*.6),limit:keys.length,bossMax:0,playerMax:0};
 if(stage.kind==='boss'){rules=battleRules(keys.length);for(let i=keys.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]]}}
 const active={id,stageId:stage.id,packId:stage.packId,kind:stage.kind,title:stage.title,art:stage.art??null,chapter:stage.chapter,keys:keys.slice(0,rules.limit),index:0,correct:0,wrong:0,target:rules.target,bossMax:rules.bossMax,playerMax:rules.playerMax,bossHp:rules.bossMax,playerHp:rules.playerMax,status:'running',startedAt:now};
 return {...progress,adventure:{...progress.adventure,active}};
}
export function advanceRun(run,correct){if(run?.status!=='running'||run.index>=run.keys.length||typeof correct!=='boolean')throw Error('Dieser Abschnitt ist bereits beendet.');const next={...run,index:run.index+1,correct:run.correct+Number(correct),wrong:run.wrong+Number(!correct)};if(run.kind==='boss'){next.bossHp=Math.max(0,run.bossHp-Number(correct));next.playerHp=Math.max(0,run.playerHp-Number(!correct));if(!next.bossHp)next.status='won';else if(!next.playerHp||next.index>=next.keys.length)next.status='lost'}else if(next.index>=next.keys.length)next.status=next.correct>=next.target?'won':'lost';return next}
export function commitAdventureAnswer(progress,runId,key,correct,rating,now=Date.now()){
 const run=progress.adventure?.active;if(run?.id!==runId||run.status!=='running'||run.keys[run.index]!==key)throw Error('Abenteuer wurde bereits geändert. Öffne den Lernpfad erneut.');
 const next=advanceRun(run,correct),p=reviewCard(progress,key,correct,rating,now),adventure={...p.adventure,active:next};
 if(next.status!=='running'){next.finishedAt=now;adventure.lastResult={stageId:run.stageId,title:run.title,kind:run.kind,status:next.status,correct:next.correct,answered:next.index,at:now};if(next.status==='won'){const prev=adventure.completed?.[run.stageId];adventure.completed={...adventure.completed,[run.stageId]:{at:now,bestCorrect:Math.max(prev?.bestCorrect??0,next.correct),wins:(prev?.wins??0)+1}}}}
 return {...p,adventure};
}
export function abandonAdventure(progress){return {...progress,adventure:{...progress.adventure,active:null}}}
export function resumeCards(run,cards){if(!run||!Array.isArray(run.keys))return null;const byKey=new Map(cards.map(c=>[c.key,c]));const list=run.keys.map(k=>byKey.get(k));return list.every(Boolean)?list:null}
