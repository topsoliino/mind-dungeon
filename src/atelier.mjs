import {activeNatureArt} from './nature-game-art.mjs?v=155';
import {GRID,TYPES,PORT_SHAPES,rotatedPortEdges,REBALANCED_PORT_TYPES} from './guild-model.mjs?v=138';
import {STORAGE_ART,STORAGE_PREVIEW_RESOURCES,drawStorageArt} from './atelier-storage.mjs?v=148';
import {MIRROR_ART,drawMirrorArt} from './atelier-mirror.mjs?v=099';
import {CRYSTAL_ART,drawCrystalArt} from './atelier-crystal.mjs?v=097';
import {project,portPoint} from './grid-layout.mjs?v=138';
import {SOURCE_ART,NATURAL_SOURCE_ART,drawSourceArt,FOREST_ART} from './atelier-sources.mjs?v=097';
import {FARM_ART,drawFarmArt} from './farm-art.mjs?v=056';
import {FARM_RECIPES,recipeText,farmPorts} from './farm-recipes.mjs';
import {FARM_MOTION,drawFarmMotion} from './farm-motion.mjs?v=062';
import {WOODLAND_ART,drawWoodlandArt,woodlandPorts} from './atelier-woodland.mjs?v=155';
import {CRAFT_ART,drawCraftArt,craftPreviewRecipe} from './atelier-craft.mjs?v=104';
import {TOOL_SCENES,createToolScene,setToolPainting} from './tool-scenes.mjs?v=155';
import {DRAGON_ART,dragonPorts,drawDragonArt} from './atelier-dragon.mjs?v=118';
import {SPECIAL_ART,specialPorts,specialFrame,drawSpecialArt} from './atelier-special.mjs?v=148';
import {MILITARY_ART,drawMilitaryArt,setMilitaryPreviewFiles} from './atelier-military.mjs?v=140';
import {HAZARD_ART,hazardPorts,drawHazardArt} from './atelier-hazards.mjs?v=138';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
function el(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
const planned=['Flachsröste','Spinnrad','Webstuhl','Seilerei','Töpferei','Brennofen','Getreidesilo','Wasserreservoir','Lagerhaus','Wasserrad','Bewässerungsverteiler','Materialweiche','Granarium'];
const assets=new Map([['foundation',{name:'Grundgestaltung',status:'01 · Im Spiel',description:'Pergament, Titelgrafik, Platzierungsmarkierung, Schatten, Stranganschlüsse und Wasserimpuls.'}],...Object.entries(TYPES).filter(([id])=>!['acker','komposter','koehlerei','drachenhort',...Object.keys(SPECIAL_ART),...Object.keys(WOODLAND_ART),...Object.keys(MILITARY_ART),...Object.keys(HAZARD_ART)].includes(id)).map(([id,t])=>{const art=id==='schrank'?STORAGE_ART:id==='gehoelz'?FOREST_ART:(MIRROR_ART[id]??(id==='kristallvorkommen'?CRYSTAL_ART:(SOURCE_ART[id]??NATURAL_SOURCE_ART[id]))),farm=FARM_ART[id];return [id,{name:art?art.name+(art.name===t.name?'':' · '+t.name):t.name,status:art?'02 · Freigegeben und im Spiel':FARM_MOTION[id]?'03 · Freigegeben und im Spiel':farm?'03 · Im Spiel / visuelle Abnahme offen':'Spieltyp vorhanden · Illustration ausstehend',description:art?.description??FARM_MOTION[id]?.description??farm?.description??t.description,type:id,art,farm,natural:!!NATURAL_SOURCE_ART[id]}]}),...Object.entries(CRAFT_ART).map(([id,craft])=>[id,{name:craft.name,status:id==='koehlerei'?'04 · Freigegeben und im Spiel':'04 · Nur Atelier / zur visuellen Abnahme',description:craft.description,type:id,craft}]),...Object.entries(WOODLAND_ART).map(([id,art])=>[id,{name:art.name,status:'05 · Freigegeben und im Spiel',description:art.description,type:id,art}]),['drachenhort',{name:DRAGON_ART.name,status:'06 · Freigegeben und im Spiel',description:DRAGON_ART.description,type:'drachenhort',art:DRAGON_ART}],...Object.entries(SPECIAL_ART).map(([id,art])=>[id,{name:art.name,status:'07 · Freigegeben und im Spiel',description:art.description,type:id,art}]),...Object.entries(MILITARY_ART).map(([id,art])=>[id,{name:art.name,status:'09 · Freigegeben und im Spiel',description:art.description,type:id,art}]),...Object.entries(HAZARD_ART).map(([id,art])=>[id,{name:art.name,status:'10 · Freigegeben und im Spiel',description:art.description,type:id,art}]),...planned.map((name,i)=>['planned-'+i,{name,status:'Geplant · Platzhalter',description:name==='Töpferei'?'Geplantes Rezept: 1 Lehm → 1 Keramik. Illustration und Freigabe ausstehend.':'Illustration und individuelle Animation ausstehend.'}])]);
for(const id of ['entity','compare-entity'])for(const [key,a] of assets){const o=document.createElement('option');o.value=key;o.textContent=a.name;$(id).append(o)}
for(const resource of STORAGE_PREVIEW_RESOURCES){const o=document.createElement('option');o.value=resource;o.textContent=resource;$('storage-resource').append(o)}
$('entity').value='schamanin';$('compare-entity').value='gehoelz';$('compare').checked=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),duration=a=>a.art?.duration??a.craft?.duration??FARM_MOTION[a.type]?.duration??a.farm?.duration??(a.natural?2000:1600),selected=()=>assets.get($('entity').value);
let time=0,last=null,playing=false,frame=0;
function renderBase(stage,a,ms){
 stage.replaceChildren();const z=Number($('zoom').value)/100,g=el('g',{transform:'translate(210 150) scale('+z+')'});stage.append(g);
 if(a.name==='Grundgestaltung')g.append(el('rect',{x:-55,y:-55,width:110,height:110,rx:4,class:'grid-cell available'}));
 if(HAZARD_ART[a.type])return drawHazardArt({el,g,type:a.type,time:ms,ports:hazardPorts(a.type,Number($('mirror-rotation').value)),showPorts:$('ports').checked,showStrands:$('strands').checked,showParticles:$('particles').checked,reduced:reduced.matches});
 if(SPECIAL_ART[a.type])return drawSpecialArt({el,g,type:a.type,time:ms,ports:specialPorts(a.type,Number($('mirror-rotation').value)),gateAction:$('gate-action').value,showPorts:$('ports').checked,showStrands:$('strands').checked,showParticles:$('particles').checked,reduced:reduced.matches});
 if(a.type==='drachenhort')return drawDragonArt({el,g,time:ms,ports:dragonPorts(Number($('mirror-rotation').value)),showPorts:$('ports').checked,showStrands:$('strands').checked,showParticles:$('particles').checked,reduced:reduced.matches});
 const spec=TYPES[a.type],n={type:a.type,lane:0,depth:0,rotation:0,...((REBALANCED_PORT_TYPES.includes(a.type)||MILITARY_ART[a.type]||WOODLAND_ART[a.type]||MIRROR_ART[a.type]||a.type==='schrank')?{portEdges:rotatedPortEdges(a.type,Number($('mirror-rotation').value))}:a.type==='kristallvorkommen'?{portEdges:PORT_SHAPES.kristallvorkommen}:{})};let ports=[];
 if(spec){const q=project(0,0,false);for(const kind of ['in','out'])for(let i=0;i<(kind==='in'?spec.inputs:spec.outputs);i++){const p=portPoint(n,kind,i,false);ports.push({x:p.x-q.x,y:p.y-q.y,kind,index:i})}}else ports=[{x:-36,y:0,kind:'in',index:0},{x:36,y:0,kind:'out',index:0}];
 const options={el,g,time:ms,ports,showPorts:$('ports').checked,showStrands:$('strands').checked,showParticles:$('particles').checked,reduced:reduced.matches};
 if(MILITARY_ART[a.type])return drawMilitaryArt({...options,type:a.type});
 if(WOODLAND_ART[a.type])return drawWoodlandArt({...options,type:a.type,ports,painting:activeNatureArt(a.type)?{...WOODLAND_ART[a.type],...activeNatureArt(a.type)}:null});
 if(a.type==='schrank')return drawStorageArt({...options,resource:$('storage-resource').value||'Holz'});
 if(MIRROR_ART[a.type])return drawMirrorArt({...options,type:a.type});
 if(a.type==='kristallvorkommen')return drawCrystalArt(options);
 if(a.craft)return drawCraftArt({...options,type:a.type});
 if(FARM_MOTION[a.type])return drawFarmMotion({...options,type:a.type,portNames:{in:farmPorts(a.type,'in'),out:farmPorts(a.type,'out')}});
 if(a.farm)return drawFarmArt({...options,type:a.type});
 if(a.art)return drawSourceArt({...options,art:a.art});
 const input=ports.find(p=>p.x<0)||ports[0],d='M-185 0 L-90 0 L-90 '+input.y+' L'+input.x+' '+input.y;
 if(options.showStrands)for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));
 g.append(el('rect',{x:-36,y:-36,width:72,height:72,rx:8,class:'node-body'}));
 if(a.type?.startsWith('spiegel'))g.append(el('path',{d:'M0 -23 L23 0 0 23 -23 0Z M-23 0H23 M0 -23V23',class:'node-icon'}));
 else if(spec?.recipe)g.append(el('path',{d:'M0 -20V22 M-22 -8H22 M-22 -8L-31 10H-13Z M22 -8L13 10H31Z M-13 22H13',class:'node-icon'}));
 else if(spec)for(let i=0;i<3;i++)g.append(el('rect',{x:-23,y:-22+i*16,width:46,height:12,rx:2,class:'drawer'}));
 else g.append(el('path',{d:'M-10 0H10 M0 -10V10',class:'node-icon'}));
 if(options.showPorts)for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:6,class:'port connected'}));
 g.append(el('text',{x:0,y:52,'text-anchor':'middle',class:'node-caption'},a.name));
 if(ms>0&&ms<1300&&options.showParticles)g.append(el('circle',{cx:input.x,cy:input.y,r:4+16*ms/1300,opacity:1-ms/1300,class:'impulse-ring'}));
 return ms>0&&ms<1300?'Aktivierung · Platzhalter':'Idle';
}
function renderOne(stage,a,ms,present=false){const state=renderBase(stage,a,ms),g=stage.firstElementChild,layer=createToolScene(el,a.type,{present,width:a.craft?112:104,bottom:35});if(present)setToolPainting(g,a.type,true);if(layer)g.append(layer);return state}
function draw(){
 const a=selected(),compare=$('compare').checked,other=assets.get($('compare-entity').value),t=Math.max(0,Math.min(1,time/duration(a)));
 $('tool-compare').hidden=!TOOL_SCENES[a.type];$('tool-preview-label').hidden=!TOOL_SCENES[a.type];$('compare-tool-preview-label').hidden=!(compare&&TOOL_SCENES[other.type]);
 $('military-files-label').hidden=!(MILITARY_ART[a.type]||(compare&&MILITARY_ART[other.type]));
 $('storage-resource-label').hidden=!(a.type==='schrank'||(compare&&other.type==='schrank'));
 $('mirror-rotation-label').hidden=!(REBALANCED_PORT_TYPES.includes(a.type)||HAZARD_ART[a.type]||MILITARY_ART[a.type]||SPECIAL_ART[a.type]||a.type==='drachenhort'||WOODLAND_ART[a.type]||MIRROR_ART[a.type]||a.type==='schrank'||(compare&&(REBALANCED_PORT_TYPES.includes(other.type)||HAZARD_ART[other.type]||MILITARY_ART[other.type]||SPECIAL_ART[other.type]||other.type==='drachenhort'||WOODLAND_ART[other.type]||MIRROR_ART[other.type]||other.type==='schrank')));
 $('gate-action-label').hidden=!(a.type==='fallgitter'||(compare&&other.type==='fallgitter'));
 $('gate-toggle').hidden=a.type!=='fallgitter';
 if(a.type==='fallgitter')$('gate-toggle').textContent=specialFrame(a.type,time,$('gate-action').value).open>.5?'Gitter schließen':'Gitter öffnen';
 $('asset-info').textContent=a.status+' · '+a.description;
 $('recipe-info').textContent=a.craft?craftPreviewRecipe(a.type):a.farm?recipeText(FARM_RECIPES[a.type]):TYPES[a.type]?.description??'';
 $('zoom-value').textContent=$('zoom').value+' %';$('scrub').value=String(Math.round(t*1000));$('time-value').textContent=(time/1000).toFixed(2)+' s / '+(duration(a)/1000).toFixed(2)+' s';
 for(const id of ['preview','compare-preview']){$(id).dataset.bg=$('background').value;$(id).dataset.ports=$('ports').checked?'on':'off'}
 $('compare-panel').hidden=!compare;$('compare-select').hidden=!compare;
 $('preview-grid').classList.toggle('comparing',compare);
 $('state').textContent=renderOne($('stage'),a,time,$('tool-preview').checked);
 if(compare){$('compare-info').textContent=other.name+' · '+other.status+(other.craft?' · '+craftPreviewRecipe(other.type):other.farm?' · '+recipeText(FARM_RECIPES[other.type]):'');$('compare-state').textContent=renderOne($('compare-stage'),other,t*duration(other),$('compare-tool-preview').checked)}
}
function stop(){playing=false;last=null;cancelAnimationFrame(frame)}
function tick(now){if(!playing)return;if(last!==null)time+=Math.min(50,now-last)*Number($('speed').value);last=now;if(time>=duration(selected())){if($('loop').checked)time=0;else{playing=false;time=selected().type==='fallgitter'?duration(selected()):0;last=null}}draw();if(playing)frame=requestAnimationFrame(tick)}
$('activate').onclick=()=>{stop();if(reduced.matches){time=duration(selected())*.50;draw();return}if(time>=duration(selected())*.96)time=0;playing=true;frame=requestAnimationFrame(tick)};
function toggleGate(){if(selected().type!=='fallgitter')return;stop();const f=specialFrame('fallgitter',time,$('gate-action').value);$('gate-action').value=f.open>.5?'close':'open';time=0;$('activate').onclick();draw()}
$('gate-toggle').onclick=toggleGate;$('stage').addEventListener('click',()=>{if(selected().type==='fallgitter')toggleGate()});
$('gate-action').onchange=()=>{stop();time=0;draw()};
$('pause').onclick=stop;$('reset').onclick=()=>{stop();time=0;draw()};
$('entity').onchange=()=>{stop();time=0;draw()};
$('scrub').oninput=()=>{stop();time=duration(selected())*Number($('scrub').value)/1000;draw()};
for(const b of document.querySelectorAll('[data-phase]'))b.onclick=()=>{stop();time=duration(selected())*Number(b.dataset.phase);draw()};
$('tool-compare').onclick=()=>{const id=$('entity').value;if(!TOOL_SCENES[id])return;$('compare').checked=true;$('compare-entity').value=id;$('tool-preview').checked=true;$('compare-tool-preview').checked=false;draw()};
$('military-files').onchange=e=>{setMilitaryPreviewFiles(e.target.files);draw()};
for(const id of ['background','zoom','ports','particles','strands','compare','compare-entity','mirror-rotation','storage-resource','tool-preview','compare-tool-preview'])$(id).oninput=draw;
draw();
