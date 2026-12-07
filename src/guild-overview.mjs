import {TOOLS,normalizeTools} from './tool-rules.mjs?v=127';
// Read-only view model for the preliminary guild HUD and menu. No grants or save mutations.
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const list=v=>Array.isArray(v)?v:[];
const isActive=e=>e!==null&&e!==undefined&&e!==''&&(!(typeof e==='object')||(e.active!==false&&!['inactive','dismissed','retired'].includes(e.status)));
const toolItem=e=>e&&typeof e==='object'&&['tool','werkzeug','tools'].includes(String(e.type??e.category??e.kind??'').toLowerCase());
export function guildOverview(g,campaign){
 const c=campaign??{},followers=list(c.employees).filter(e=>e!=null&&e!==''),legacyTools=Array.isArray(c.tools)?c.tools:list(c.items).filter(toolItem),tools=[...normalizeTools(g?.tools).map(id=>({id,...TOOLS[id]})),...legacyTools];
 return {resilience:count(g?.resilience),coins:count(g?.coins),insights:count(g?.insights),followers:followers.length,activeFollowers:followers.filter(isActive),tools,glanz:count(g?.glanz)};
}
export function guildEntryLabel(entry,fallback){
 if(typeof entry==='string')return entry.trim()||fallback;
 if(entry&&typeof entry==='object'){for(const k of ['name','label','title','id'])if(typeof entry[k]==='string'&&entry[k].trim())return entry[k].trim()}
 return fallback;
}
