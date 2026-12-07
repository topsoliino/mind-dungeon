import {TYPES,urnState} from './guild-model.mjs?v=138';
import {gameSourceArt,gameFarmArt} from './entity-art.mjs?v=148';
export const AUDIT_DIMENSIONS=Object.freeze([
 ['style','Zeichenstil'],['palette','Farbwelt'],['perspective','Perspektive'],['ground','Boden und Übergänge'],['light','Licht und Schatten'],['scale','Proportionen'],['detail','Detailgrad'],['motion','Animationen']
]);
export const AUDIT_DECISIONS=Object.freeze({reference:'Stilreferenz',keep:'Beibehalten',adjust:'Korrigieren',redesign:'Neu illustrieren'});
// Default Level-I urn, independent of rank. Origin and special rewards/raid entities are not normal cards.
export function auditEntries(){
 const types=new Set(['urquelle',...urnState({level:1}).map(e=>e.type),'fischgrund','kriegsfeld']);
 return [...types].map(type=>{
  const art=gameSourceArt(type,1)??gameFarmArt(type);
  return {type,name:TYPES[type].name,illustrated:!!art,art:art??null,special:type==='fischgrund'||type==='kriegsfeld'};
 });
}
export function normalizeReview(raw){
 const scores={};
 for(const [key] of AUDIT_DIMENSIONS){const value=raw?.scores?.[key];if(Number.isInteger(value)&&value>=1&&value<=4)scores[key]=value}
 return {scores,decision:Object.hasOwn(AUDIT_DECISIONS,raw?.decision)?raw.decision:'',notes:typeof raw?.notes==='string'?raw.notes:''};
}
export function reviewComplete(review){return AUDIT_DIMENSIONS.every(([key])=>Object.hasOwn(normalizeReview(review).scores,key))}
export function matchesAuditFilter(entry,review,filter){
 const r=normalizeReview(review);
 switch(filter){case 'open':return !reviewComplete(r);case 'reference':return r.decision==='reference';case 'revise':return r.decision==='adjust'||r.decision==='redesign';case 'missing':return !entry.illustrated;default:return true}
}
