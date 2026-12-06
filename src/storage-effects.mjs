// Read-only per-unit rewards, sourced from the same tables as production.
import {RESILIENCE_VALUES,COIN_VALUES,INSIGHT_VALUES} from './resource-rules.mjs?v=121';
import {illustratedIcon} from './resource-icons.mjs?v=112';
const REWARDS=[['Resilienz',RESILIENCE_VALUES],['Münzen',COIN_VALUES],['Geistesblitze',INSIGHT_VALUES]];
export function storageEffects(resource){
 return REWARDS.flatMap(([symbol,values])=>{const amount=Object.hasOwn(values,resource)?values[resource]:0;return Number.isFinite(amount)&&amount>0?[{symbol,amount}]:[]});
}
export function appendStorageEffects(item,resource,quantity,dom,svg){
 const effects=storageEffects(resource).map(({symbol,amount})=>({symbol,amount:amount*quantity}));if(!effects.length)return false;
 const label=effects.map(({symbol,amount})=>'+'+amount+' '+symbol).join(', ');
 const description=quantity+' '+resource+' · Einlagerungsbonus insgesamt: '+label+' (berechnet aus dem Lagerbestand)';
 item.setAttribute('aria-label',description);item.title=description;
 const arrow=dom('span','→','focus-resource-arrow');arrow.setAttribute('aria-hidden','true');
 const rewards=dom('span',null,'focus-resource-effects');rewards.setAttribute('aria-hidden','true');
 for(const {symbol,amount} of effects){
  const pair=dom('span',null,'focus-resource-effect'),icon=svg('svg',{viewBox:'0 0 28 28',class:'focus-resource-effect-icon','aria-hidden':'true',focusable:'false'});
  icon.append(illustratedIcon(svg,symbol,{x:0,y:0,size:28}));pair.append(icon,dom('span','+'+amount,'focus-resource-effect-value'));rewards.append(pair);
 }
 item.append(arrow,rewards);return true;
}
