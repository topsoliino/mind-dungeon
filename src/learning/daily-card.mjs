import {learningDay} from './motivation.mjs';
export const PUSH_KINDS=['daily','due','streak','chat','friends','packs','league'];
export const pushRoute=kind=>kind==='daily'?'daily':kind==='due'?'due':kind==='league'?'league':kind==='friends'?'friends':'home';
export function normalizePushPrefs(raw){return Object.fromEntries(PUSH_KINDS.map(k=>[k,raw?.[k]===true]))}
export function dailyCard(cards,day=learningDay()){if(!cards.length)return null;const sorted=[...cards].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);let h=2166136261;for(const c of String(day))h=Math.imul(h^c.charCodeAt(0),16777619);return sorted[(h>>>0)%sorted.length]}
