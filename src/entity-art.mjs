// Shared approved artwork for the game. Keep legacy renderers for retired entities.
import {sourceArtFor,createSourceSprite,updateSourceSprite,sourcePhase} from './source-art.mjs?v=099';
import {FARM_ART,createFarmSprite,updateFarmSprite,craftPhase} from './farm-art.mjs?v=056';
import {FOREST_ART,createForestSprite,updateForestSprite} from './forest-motion.mjs?v=062';
import {FARM_MOTION,createFarmMotion,updateFarmMotion} from './farm-motion.mjs?v=062';
import {CRAFT_ART,createCraftPreview,updateCraftPreview} from './atelier-craft.mjs?v=104';
import {MIRROR_ART} from './mirror-motion.mjs?v=099';
import {STORAGE_ART,createStorageSprite,storageDepositSchedule,storageDepositFrame,updateStorageSprite} from './storage-motion.mjs?v=104';
export {storageDepositSchedule,storageDepositFrame,updateStorageSprite};
export function gameSourceArt(type,level=1){return (type==='schrank'&&level===1?STORAGE_ART:null)??MIRROR_ART[type]??(type==='gehoelz'?FOREST_ART:sourceArtFor(type,level))}
export function gameSourceName(type,fallback,level=1){return gameSourceArt(type,level)?.name??fallback}
export function gameFarmArt(type){return (type==='koehlerei'?CRAFT_ART[type]:null)??FARM_MOTION[type]??FARM_ART[type]}
export function createGameSource(el,art,options={}){
 if(art===STORAGE_ART)return createStorageSprite(el,options);
 if(art.motion==='forest'){const s=createForestSprite(el,{width:82,bottom:34,...options});return {...s,art,kind:'forest',lastGamePhase:undefined};}
 return createSourceSprite(el,art,options);
}
export function createGameFarm(el,type,{width=82,bottom=34}={}){
 if(type==='koehlerei'){const sprite=createCraftPreview(el,type,{width,bottom});return {...sprite,kind:'craft-motion',lastGamePhase:null};}
 if(!FARM_MOTION[type])return createFarmSprite(el,type,{width,bottom});
 const s=createFarmMotion(el,type),scale=width/s.a.width,h=s.a.height*scale,g=el('g',{'pointer-events':'none','data-game-farm':type}),local=el('g',{transform:'translate('+(-width/2)+' '+(bottom-h)+') scale('+scale+')'});
 local.append(s.g);g.append(el('ellipse',{cx:0,cy:bottom-4,rx:width*.44,ry:5.5,fill:'#58462c',opacity:.12}),local);updateFarmMotion(s,null);
 return {...s,g,local,kind:'farm-motion',lastGamePhase:null};
}
export function gameSourcePhase(sprite,visits,id,elapsed,reduced=false){return sourcePhase(visits,id,elapsed,sprite.kind==='forest'?FOREST_ART.workDuration:(['crystal','mirror'].includes(sprite.art?.effect)?sprite.art.workDuration:420),reduced)}
export function updateGameSource(sprite,phase,reduced=false){
 if(sprite.kind==='storage')return;
 if(sprite.kind!=='forest')return updateSourceSprite(sprite,phase,reduced);
 if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;
 sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;updateForestSprite(sprite,phase,{reduced});
}
export function updateGameFarm(sprite,crafts,id,elapsed,reduced=false){
 const phase=craftPhase(crafts,id,elapsed,reduced);
 if(sprite.kind==='craft-motion'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;return updateCraftPreview(sprite,phase,{reduced});}
 if(sprite.kind!=='farm-motion')return updateFarmSprite(sprite,phase,reduced);
 if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;
 sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;updateFarmMotion(sprite,phase,{reduced});
}
// Visual only: finish the approved source animations without changing simulation or transport timing.
export function gamePulseDuration(plan,entities,reduced=false){
 if(reduced)return plan.duration;
 const durations=new Map(entities.filter(n=>MIRROR_ART[n.type]||(n.remaining>0&&['gehoelz','kristallvorkommen'].includes(n.type))).map(n=>[n.id,gameSourceArt(n.type).workDuration]));
 const receipts=storageDepositSchedule(plan,entities);
 return Math.max(plan.duration,...plan.nodes.filter(n=>durations.has(n.id)).map(n=>n.at+durations.get(n.id)),...[...receipts.values()].map(b=>b.at(-1).end));
}
