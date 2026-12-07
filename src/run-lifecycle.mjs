import {freshRunGuild,normalizeGuild,resolveBlockedDrafts} from './guild-model.mjs?v=138';
import {normalizeCampaign,artifactGoal} from './campaign.mjs?v=104';
const copy=v=>JSON.parse(JSON.stringify(v));
export function normalizeSave(raw){
 if(!raw)return null;const save={...raw,guild:normalizeGuild({...raw.guild,connectionMode:'adjacent'}),progress:copy(raw.progress??{})};
 const c=normalizeCampaign(save.progress.campaign);
 // Legacy builds incorrectly credited run rewards to campaign. Carry the inseparable
 // balance into the existing active/paused run once, never into another run.
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 if(save.guild.runStatus!=='ended'){
  save.guild.coins=Math.min(Number.MAX_SAFE_INTEGER,save.guild.coins+count(c.coins)+count(raw.guild?.gold));
  save.guild.insights=Math.min(Number.MAX_SAFE_INTEGER,save.guild.insights+count(c.insights));
 }
 delete c.coins;delete c.insights;
 c.runsStarted=Math.max(c.runsStarted,save.guild.runNumber);
 save.progress.campaign=c;save.guild.level=c.level;save.guild.deckChanges=copy(c.deckChanges);
 if(save.guild.runStatus==='ended')recordEnd(save,save.guild.endReason??'manual');
 return save;
}
export function runStatus(save){return normalizeSave(save)?.guild.runStatus??'none'}
function recordEnd(save,reason){
 const {guild,progress}=save,c=progress.campaign;
 guild.runStatus='ended';guild.endReason=reason;
 if(c.lastRun?.number!==guild.runNumber){c.runsEnded++;c.lastRun={number:guild.runNumber,reason,rank:guild.rank,ticks:guild.tick,correct:guild.runCorrect,resilience:guild.resilience};}
 return {guild,progress};
}
export function endRun(raw,reason='manual'){const s=normalizeSave(raw);if(!s)throw Error('Keine Gilde vorhanden.');if(s.guild.runStatus==='ended')return recordEnd(s,s.guild.endReason);return recordEnd(s,reason)}
export function pauseRun(raw){const s=normalizeSave(raw);if(!s||s.guild.runStatus==='ended')throw Error('Keine laufende Partie.');s.guild.runStatus='paused';return {guild:s.guild,progress:s.progress}}
export function resumeRun(raw){const s=normalizeSave(raw);if(!s||s.guild.runStatus==='ended')throw Error('Starte eine neue Partie.');s.guild.runStatus='active';return settleDrafts(s)}
export function startRun(raw,seed){const s=normalizeSave(raw);if(!s||s.guild.runStatus!=='ended')throw Error('Beende zuerst die laufende Partie.');const ended=recordEnd(s,s.guild.endReason??'manual'),p=ended.progress,c=p.campaign;const number=Math.max(c.runsStarted,s.guild.runNumber)+1;c.runsStarted=number;const guild=freshRunGuild(seed);Object.assign(guild,{runNumber:number,level:c.level,deckChanges:copy(c.deckChanges),runStatus:'active'});return {guild,progress:p}}
export function completeArtifact(raw,id){
 const s=normalizeSave(raw);if(!s||s.guild.runStatus!=='active')throw Error('Keine aktive Partie.');const c=s.progress.campaign;if(artifactGoal(c)!==id)throw Error('Dieses Artefakt ist nicht das aktuelle Ziel.');
 c.completedArtifacts.push(id);s.progress.artifacts=Math.max(Number(s.progress.artifacts)||0,c.completedArtifacts.length-1)+1;if(id==='A')c.level=2;s.guild.level=c.level;return {guild:s.guild,progress:s.progress}
}
export function settleDrafts(raw){const s=normalizeSave(raw);if(!s)throw Error('Keine Gilde vorhanden.');s.guild=resolveBlockedDrafts(s.guild);return s.guild.runStatus==='ended'?recordEnd(s,s.guild.endReason):{guild:s.guild,progress:s.progress}}
// Factory integration point: apply the simulation result and optional artifact event atomically.
export function applyRunPatch(raw,patch){
 const old=normalizeSave(raw);if(!old||old.guild.runStatus!=='active')throw Error('Diese Partie ist nicht aktiv.');
 const s=normalizeSave({...old,...patch,progress:{...old.progress,...patch.progress,campaign:old.progress.campaign}});
 const spend=patch.insightSpend??0;if(!Number.isSafeInteger(spend)||spend<0||spend>old.guild.insights||(spend>0&&s.guild.tick!==old.guild.tick+1))throw Error('Ungültiger Geistesblitzverbrauch.');delete s.insightSpend;
 for(const [key,reward] of [['coins',patch.coinGain??0],['insights',patch.insightGain??0]]){if(!Number.isSafeInteger(reward)||reward<0)throw Error('Ungültiger Ressourcengewinn.');if(reward>0||(key==='insights'&&spend>0)){if(s.guild.tick!==old.guild.tick+1)throw Error('Ressourcengewinn gehört nicht zu einem neuen Produktionstakt.');const balance=old.guild[key];s.guild[key]=Math.min(Number.MAX_SAFE_INTEGER,balance+reward-(key==='insights'?spend:0));}}
 if(s.guild.tick===old.guild.tick+1){const prev=new Map(old.guild.entities.map(n=>[n.id,n]));for(const n of s.guild.entities){if(n.type!=='kriegsfeld'||n.raid?.loot!=='follower'||n.raid.defense!==0||!(prev.get(n.id)?.raid?.defense>0))continue;const id='raid-'+s.guild.runNumber+'-'+n.id;if(!s.progress.campaign.employees.some(e=>e?.id===id))s.progress.campaign.employees.push({id,name:'Anhänger',active:true});}}
 if(s.guild.runStatus==='ended')return recordEnd(s,s.guild.endReason??'stability');
 if(patch.craftedArtifact)return settleDrafts({...s,...completeArtifact(s,patch.craftedArtifact)});
 return settleDrafts(s)
}
