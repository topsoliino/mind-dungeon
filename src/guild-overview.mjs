// Read-only view model for the preliminary guild HUD and menu. No grants or save mutations.
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const list=v=>Array.isArray(v)?v:[];
const isActive=e=>e!==null&&e!==undefined&&e!==''&&(!(typeof e==='object')||(e.active!==false&&!['inactive','dismissed','retired'].includes(e.status)));
const toolItem=e=>e&&typeof e==='object'&&['tool','werkzeug','tools'].includes(String(e.type??e.category??e.kind??'').toLowerCase());
export function guildOverview(g,campaign){
 const c=campaign??{},followers=list(c.employees).filter(e=>e!=null&&e!==''),tools=Array.isArray(c.tools)?c.tools:list(c.items).filter(toolItem);
 return {resilience:count(g?.resilience),coins:count(c.coins),insights:count(c.insights),followers:followers.length,activeFollowers:followers.filter(isActive),tools,fairy:count(g?.fieldTokens?.fairy),fact:count(g?.fieldTokens?.fact)};
}
export function guildEntryLabel(entry,fallback){
 if(typeof entry==='string')return entry.trim()||fallback;
 if(entry&&typeof entry==='object'){for(const k of ['name','label','title','id'])if(typeof entry[k]==='string'&&entry[k].trim())return entry[k].trim()}
 return fallback;
}
