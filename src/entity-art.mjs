import {applyNatureArt} from './nature-game-art.mjs?v=155';
import {renderFrame} from './render-reuse.mjs?v=147';
// Shared approved artwork for the game. Keep legacy renderers for retired entities.
import {sourceArtFor,createSourceSprite,updateSourceSprite,sourcePhase} from './source-art.mjs?v=154';
import {FARM_ART,createFarmSprite,updateFarmSprite,craftPhase} from './farm-art.mjs?v=056';
import {FOREST_ART,createForestSprite,updateForestSprite} from './forest-motion.mjs?v=152';
import {FARM_MOTION,createFarmMotion,updateFarmMotion} from './farm-motion.mjs?v=062';
import {CRAFT_ART,createCraftPreview,updateCraftPreview} from './atelier-craft.mjs?v=104';
import {WOODLAND_ART,drawWoodlandArt} from './atelier-woodland.mjs?v=155';
import {DRAGON_ART,drawDragonArt} from './atelier-dragon.mjs?v=147';
import {SPECIAL_ART,drawSpecialArt,createGateRig,paintGateRig} from './atelier-special.mjs?v=148';
import {MILITARY_ART,militaryImageAttrs,drawMilitaryArt} from './atelier-military.mjs?v=147';
import {HAZARD_ART,drawHazardArt} from './atelier-hazards.mjs?v=147';
import {MIRROR_ART} from './mirror-motion.mjs?v=099';
import {STORAGE_ART,createStorageSprite,storageDepositSchedule,storageDepositFrame,updateStorageSprite} from './storage-motion.mjs?v=148';
export {storageDepositSchedule,storageDepositFrame,updateStorageSprite};
const WOODLAND_GAME=Object.fromEntries(Object.entries(WOODLAND_ART).map(([type,a])=>[type,{...a,type,file:a.file,effect:'woodland',integratedTile:true,workDuration:a.workEnd-a.workStart}]));
const DRAGON_GAME={...DRAGON_ART,type:'drachenhort',file:DRAGON_ART.file,effect:'dragon',integratedTile:true,workDuration:DRAGON_ART.workEnd-DRAGON_ART.workStart};
const SPECIAL_GAME=Object.fromEntries(['lichtung','naturwunder','fallgitter','dorffest'].map(type=>{const a=SPECIAL_ART[type];return [type,{...a,type,effect:'special',integratedTile:true,workDuration:a.workEnd-a.workStart}]}));
const HAZARD_GAME=Object.fromEntries(Object.entries(HAZARD_ART).map(([type,a])=>[type,{...a,type,effect:'hazard',integratedTile:true,workDuration:a.workEnd-a.workStart}]));
const MILITARY_GAME=Object.fromEntries(Object.entries(MILITARY_ART).map(([type,a])=>[type,{...a,type,effect:'military',integratedTile:true,workStart:450,workEnd:2650,workDuration:2200}]));
const HD_SOURCE_FILES=new Set(['kristallvorkommen-balanced.webp','spiegel2-ornament.webp','spiegel3-ornament.webp']);
export function gameSourceArt(type,level=1,{legacyOnly=false}={}){const art=MILITARY_GAME[type]??HAZARD_GAME[type]??SPECIAL_GAME[type]??(type==='drachenhort'?DRAGON_GAME:null)??WOODLAND_GAME[type]??(type==='schrank'&&level===1?STORAGE_ART:null)??MIRROR_ART[type]??(type==='gehoelz'?FOREST_ART:sourceArtFor(type,level));return applyNatureArt(type,art&&HD_SOURCE_FILES.has(art.file)?{...art,file:art.file.replace('.webp','-hd.webp')}:art,{legacyOnly})}
export function gameSourceName(type,fallback,level=1){return gameSourceArt(type,level)?.name??fallback}
export function gameFarmArt(type){return (type==='koehlerei'?CRAFT_ART[type]:null)??FARM_MOTION[type]??FARM_ART[type]}
export function createGameSource(el,art,options={}){
 if(art.effect==='military'){
  const width=options.width??82,bottom=options.bottom??34,g=el('g',{'pointer-events':'none'}),image=el('image',{...militaryImageAttrs(art.type,{width,bottom,game:true}),'data-layer':'military-art'}),fx=el('g',{'pointer-events':'none','aria-hidden':'true'});
  g.append(image,fx);return {el,g,image,fx,art,kind:'military',width,bottom,lastGamePhase:null};
 }
 if(art.effect==='hazard'){const g=el('g',{'pointer-events':'none'}),sprite={el,g,art,kind:'hazard',width:(options.width??82)*92/104,bottom:options.bottom??34};updateGameSource(sprite,null);return sprite;}
 if(art.effect==='special'){const g=el('g',{'pointer-events':'none'}),sprite={el,g,art,kind:'special',width:(options.width??82)*92/104,bottom:options.bottom??34,gateOpen:options.gateOpen===true};updateGameSource(sprite,null);return sprite;}
 if(art.effect==='dragon'){const g=el('g',{'pointer-events':'none'}),sprite={el,g,art,kind:'dragon',width:options.width??82,bottom:options.bottom??34,focus:!!options.focus};updateGameSource(sprite,null);return sprite;}
 if(art.effect==='woodland'){const g=el('g',{'pointer-events':'none'}),sprite={el,g,art,kind:'woodland',width:options.width??82,bottom:options.bottom??34,lastGamePhase:undefined,focus:!!options.focus};updateGameSource(sprite,null);return sprite;}
 if(art===STORAGE_ART)return createStorageSprite(el,options);
 if(art.motion==='forest'){const s=createForestSprite(el,{width:82,bottom:34,...options,art});return {...s,art,kind:'forest',lastGamePhase:undefined};}
 return createSourceSprite(el,art,options);
}
export function createGameFarm(el,type,{width=82,bottom=34}={}){
 if(type==='koehlerei'){const sprite=createCraftPreview(el,type,{width,bottom});return {...sprite,kind:'craft-motion',focusFarm:true,lastGamePhase:null};}
 if(!FARM_MOTION[type])return {...createFarmSprite(el,type,{width,bottom}),focusFarm:true};
 const s=createFarmMotion(el,type),scale=width/s.a.width,h=s.a.height*scale,g=el('g',{'pointer-events':'none','data-game-farm':type}),local=el('g',{transform:'translate('+(-width/2)+' '+(bottom-h)+') scale('+scale+')'});
 local.append(s.g);g.append(el('ellipse',{cx:0,cy:bottom-4,rx:width*.44,ry:5.5,fill:'#58462c',opacity:.12}),local);updateFarmMotion(s,null);
 return {...s,g,local,kind:'farm-motion',focusFarm:true,lastGamePhase:null};
}
export function gameSourcePhase(sprite,visits,id,elapsed,reduced=false){return sourcePhase(visits,id,elapsed,sprite.kind==='forest'?FOREST_ART.workDuration:(['crystal','mirror','woodland','dragon','special','hazard','military'].includes(sprite.art?.effect)?sprite.art.workDuration:420),reduced)}
export function updateGameGate(sprite,position,reduced=false){if(sprite.art?.type!=='fallgitter')return;position=Math.max(0,Math.min(1,position));if(!sprite.gateRig)sprite.gateRig=createGateRig(sprite.el,sprite.g,{width:sprite.width,bottom:sprite.bottom});if(sprite.lastGatePosition===position)return;sprite.lastGatePosition=position;paintGateRig(sprite.gateRig,position);}
export function updateGameSource(sprite,phase,reduced=false){
 if(sprite.art?.type==='fallgitter')return updateGameGate(sprite,sprite.gateOpen?1:0,reduced);
 if(sprite.kind==='storage')return;
 if(sprite.kind==='military'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;renderFrame(sprite.fx,sprite.el,(el,g,renderId)=>{if(phase!=null){const a=sprite.art;drawMilitaryArt({el,g,renderId,type:a.type,time:a.workStart+phase*a.workDuration,width:sprite.width,bottom:sprite.bottom,game:true,showImage:false,showCaption:false,showPorts:false,showStrands:false,reduced});}});return;}
 if(sprite.kind==='hazard'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;const a=sprite.art;renderFrame(sprite.g,sprite.el,(el,g,renderId)=>drawHazardArt({el,g,renderId,type:a.type,time:phase==null?0:a.workStart+phase*a.workDuration,width:sprite.width,bottom:sprite.bottom,showCaption:false,showPorts:false,showStrands:false,reduced}));return;}
 if(sprite.kind==='special'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;const a=sprite.art;renderFrame(sprite.g,sprite.el,(el,g,renderId)=>drawSpecialArt({el,g,renderId,type:a.type,time:phase==null?0:a.workStart+phase*a.workDuration,width:sprite.width,bottom:sprite.bottom,showCaption:false,showPorts:false,showStrands:false,reduced}));return;}
 if(sprite.kind==='dragon'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;const a=sprite.art;renderFrame(sprite.g,sprite.el,(el,g,renderId)=>drawDragonArt({el,g,renderId,time:phase==null?0:a.workStart+phase*a.workDuration,width:sprite.width,bottom:sprite.bottom,game:false,showCaption:false,showPorts:false,showStrands:false,reduced}));return;}
 if(sprite.kind==='woodland'){if(sprite.lastGamePhase===phase&&sprite.lastGameReduced===reduced)return;sprite.lastGamePhase=phase;sprite.lastGameReduced=reduced;const a=sprite.art;renderFrame(sprite.g,sprite.el,(el,g,renderId)=>drawWoodlandArt({el,g,renderId,type:a.type,time:phase==null?0:a.workStart+phase*a.workDuration,width:sprite.width,bottom:sprite.bottom,game:false,painting:a,showCaption:false,showPorts:false,showStrands:false,reduced}));return;}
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
 const durations=new Map(entities.filter(n=>HAZARD_GAME[n.type]||SPECIAL_GAME[n.type]||WOODLAND_GAME[n.type]||MIRROR_ART[n.type]||(n.remaining>0&&['gehoelz','kristallvorkommen','drachenhort'].includes(n.type))).map(n=>[n.id,gameSourceArt(n.type).workDuration]));
 const receipts=storageDepositSchedule(plan,entities);
 return Math.max(plan.duration,...(plan.militaryDispatches??[]).map(n=>n.at+(MILITARY_GAME[entities.find(e=>e.id===n.id)?.type]?.workDuration??0)),...plan.nodes.filter(n=>durations.has(n.id)&&!WOODLAND_GAME[entities.find(e=>e.id===n.id)?.type]&&!['naturwunder','dorffest','fallgitter','ruine','schamanin','wegelagerer'].includes(entities.find(e=>e.id===n.id)?.type)).map(n=>n.at+durations.get(n.id)),...(plan.rewards??[]).map(n=>n.at+(durations.get(n.id)??0)+(n.nature?650:0)),...(plan.sacrifices??[]).map(n=>n.at+(durations.get(n.id)??0)),...(plan.transfers??[]).map(n=>n.start+(durations.get(n.from)??0)),...[...receipts.values()].map(b=>b.at(-1).end));
}

 // Focus is a read-only demonstration; never call production, spend stock or toggle saved gates.
export function gameFocusDuration(sprite){if(!sprite)return 0;if(sprite.kind==='storage')return STORAGE_ART.duration;if(sprite.art?.type==='fallgitter')return 2600;if(sprite.focusFarm)return sprite.a?.duration??sprite.art?.duration??4200;return Math.max(1000,sprite.art?.workDuration??sprite.art?.duration??1600)}
export function updateGameFocus(sprite,node,elapsed,duration,reduced=false){
 const done=elapsed>=duration,p=Math.max(0,Math.min(1,elapsed/duration));
 if(sprite.art?.type==='fallgitter'){const u=done||p===0?0:Math.sin(Math.PI*p)**2;return updateGameGate(sprite,node.gateOpen?1-u:u,reduced)}
 if(sprite.kind==='storage'){const resource=Object.keys(node.stock??{}).find(r=>node.stock[r]>0)??'Holz';return updateStorageSprite(sprite,done?null:{time:elapsed,receipts:[{resource}]},reduced)}
 if(sprite.focusFarm)return updateGameFarm(sprite,[{id:node.id,at:0,duration}],node.id,elapsed,reduced);
 return updateGameSource(sprite,done?null:p,reduced);
}
