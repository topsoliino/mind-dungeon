import {imageCache} from './asset-cache.mjs?v=148';
import {gameSourceArt,gameFarmArt} from './entity-art.mjs?v=154';
import {urnState} from './guild-model.mjs?v=138';
const url=path=>new URL('../assets/memento/agrar/'+path,import.meta.url).href;
const source=file=>url('sources/'+file);
const tools={gehoelz:'gehoelz-compact061-fund.webp',steinvorkommen:'steinvorkommen-refined-fund.webp',koehlerei:'koehlerei-063-fund.webp',schrank:'lager-waldkiste-hd-fund.webp',hauptstrasse:'hauptstrasse-hd-fund.webp',kristallvorkommen:'kristallvorkommen-balanced-hd-fund.webp',kupfermine:'kupfermine-ohne-spitzhacke.webp'};
export const CORE_ASSETS=['pergament.svg','pergament-portrait.svg','glanz-field.svg?v=139','war-field.svg?v=129','icons/phase08.webp','icons/glanz.svg?v=092','icons/lehm.webp?v=122','icons/fisch.webp?v=122','icons/keramik.svg','icons/kupfer.svg','icons/kampfzwerg-aquarell.webp?v=143','icons/elfenmagier-aquarell.webp?v=143','icons/troll-aquarell.webp?v=143'].map(url);
export function entityAssets(type,level=1){
 const a=gameSourceArt(type,level),farm=gameFarmArt(type),out=[];
 if(a?.file){out.push(a.path?url(a.path):a.effect==='military'?url('military/'+a.file+'?v=139'):source(a.file));if(a.windPath)out.push(url(a.windPath));else if(a.windFile)out.push(source(a.windFile));if(a.groundTile)out.push(source('bodenkachel.svg'))}
 if(type==='fallgitter')out.push(source('fallgitter-offen-v2.webp'),source('fallgitter-gitter-v2.webp'));
 if(!a&&farm?.file){const dir=type==='koehlerei'?'wood-stone/':'farming/';out.push(url(dir+farm.file));if(farm.wheel)out.push(url(dir+(farm.wheel.file??type+'-rig.webp')))}
 if(a?.toolPath)out.push(url(a.toolPath));else if(tools[type])out.push(url('tools/'+tools[type]));
 return [...new Set(out)];
}
export function warmTypes(types,level=1,priority=1){return imageCache.warm([...new Set(types)].flatMap(t=>entityAssets(t,level)),priority)}
let coreStarted=false;
export function warmCore(){if(coreStarted)return;coreStarted=true;imageCache.warm(CORE_ASSETS,2);warmTypes(['urquelle'],1,1)}
const warmed=new WeakSet();
export function warmGuild(g){if(!g||warmed.has(g))return;warmed.add(g);const level=g.level??1,rank=g.rank??1;warmTypes(['urquelle',...(g.entities??[]).map(n=>n.type)],level,0);imageCache.warm(CORE_ASSETS,1);const urn=urnState(g).filter(e=>e.remaining>0);warmTypes(urn.filter(e=>e.eligible).map(e=>e.type),level,2);warmTypes(urn.filter(e=>!e.eligible&&e.rarity<=rank+1).map(e=>e.type),level,3)}
export function warmVisible(root,priority=0){return imageCache.warm([...root.querySelectorAll('image')].map(n=>n.getAttribute('href')).filter(Boolean),priority)}
