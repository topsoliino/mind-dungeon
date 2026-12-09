import {icon} from './icons.mjs';
export const ACCOUNT_TABS=[['profile','Profil'],['edit','Bearbeiten'],['settings','Einstellungen']];
export function accountState(tab='profile',group=null){return {tab:ACCOUNT_TABS.some(x=>x[0]===tab)?tab:'profile',open:new Set(group?[group]:[])}}
export function accountTabs({el,button,state,select}){const nav=el('div',null,'account-tabs');nav.setAttribute('role','group');nav.setAttribute('aria-label','Kontobereich');for(const [id,label] of ACCOUNT_TABS){const b=button('',()=>select(id),'account-tab');b.textContent=label;b.setAttribute('aria-pressed',String(state.tab===id));nav.append(b)}return nav}
export function accountGroup({el,state,id,label,glyph,create,details=null}){
 const box=details??el('details',null,'panel');box.classList.add('account-group');const summary=details?box.firstElementChild:el('summary');summary.replaceChildren(icon(glyph),el('span',label),icon('chevron'));if(!details)box.append(summary);
 const prior=box.ontoggle;let mounted=!!details;
 box.ontoggle=()=>{if(!box.isConnected)return;if(box.open){state.open.add(id);if(!mounted){mounted=true;box.append(create())}}else state.open.delete(id);prior?.call(box)};
 box.open=state.open.has(id);return box
}
