import {warmTypes,warmGuild,warmVisible} from './game-preload.mjs?v=155';
import {TransportPool,nearViewport,pulseIndex,sourceVisits} from './render-reuse.mjs?v=147';
import {BARRACKS,raidLabel,RAID_LOOT,isSoldier,raidFrame} from './military.mjs?v=141';
import {warDraftOffers,placeWarDraft} from './guild-model.mjs?v=138';
import {portDirection,boardPortDirection,crossedCells,extendRoute,strandStyles,validRoute,finishPortRoute} from './routing.mjs?v=138';
import {impulseFrame,IMPULSE_TIMING as T} from './impulse.mjs?v=075';
import {createWaterChannel,paintWaterChannel,channelFrame,waterEvents,waterArrival,channelPoint} from './water-channel.mjs?v=074';
import {sourceCapacity,normalizeGuild,removeNode,connectPorts,portConnected,disconnect,nextQuestion,isCorrect,recordAnswer,GRID,TYPES,RULES,questionKey,draftOffers,canRefreshDraft,refreshDraft,draftRotation,draftPortEdges,beginActivation,submitActivation,cancelActivation,placeDraft,adjacentField,incomingBuildEdges,hasBuildField,urnState,hasRemainingEntities,placementLimit,canPlace,visibleFieldKind,fieldCost,canAffordField,canUnlockField,unlockField} from './guild-model.mjs?v=138';
import {project,portPoint,strandPoints,logicalPoint,previewPoints,nearestPort} from './grid-layout.mjs?v=138';
import {cameraLayout,cameraPoint,initialCamera,resizeCamera,clampCamera,dragCamera,springCamera,snapCamera,PAN_GAIN,SNAP_MS,EDGE_MS,BOARD_ART,boardArtLayout} from './board-camera.mjs?v=149';
import {originComponent} from './flow.mjs?v=138';
import {produce,operateGate,FESTIVAL_FLIGHT_MS,PROCESSING_RECIPES} from './production.mjs?v=142';
import {storageEffects,appendStorageEffects} from './storage-effects.mjs?v=122';
import {resourceGlyph,transportPosition,stockGlyphEntries,illustratedIcon,soldierGlyph,raidUnitGlyphs} from './resource-icons.mjs?v=144';
import {guildOverview,guildEntryLabel} from './guild-overview.mjs?v=127';
import {gameSourceArt,gameSourceName,gameFarmArt,createGameSource,createGameFarm,gameSourcePhase,updateGameSource,updateGameGate,updateGameFarm,gameFocusDuration,updateGameFocus,gamePulseDuration,storageDepositSchedule,storageDepositFrame,updateStorageSprite} from './entity-art.mjs?v=155';
import {HUD_RESOURCES,hudRewardEvents,hudValues,rewardFlight} from './hud-rewards.mjs?v=132';
import {TOOLS,toolFind,fishAvailable,toolUrl} from './tool-rules.mjs?v=127';
import {preloadGateArt} from './atelier-special.mjs?v=148';
import {createToolScene,setToolPainting} from './tool-scenes.mjs?v=155';
import {collectTool} from './guild-model.mjs?v=138';
import {offeringRule} from './altar-rules.mjs';
import {farmPorts,recipeText,resourceName} from './farm-recipes.mjs';
import {shouldDismissFocus} from './focus-interaction.mjs?v=080';
import {createChannelPort,extendChannelUnderArt} from './channel-port.mjs?v=149';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function dom(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const pathOf=points=>points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
export class Workshop{
 constructor(commit,notice,onRunEnded){Object.assign(this,{commit,notice,onRunEnded,board:$('guild-board'),camera:{x:0,y:0,w:800,h:500},cameraLayout:null,portrait:false,selected:'origin',link:null,drag:null,save:null,packs:[],card:null,feedback:null,last:null,busy:false,identity:null,sequence:null,pulse:null,frameId:0,camFrame:0,finishTimer:0,closingTimer:0,menuOpen:false,draftOpen:false,draftInspect:false,draftCell:null,draftSeen:null,focusFrame:0,focusOpen:false,focusTap:null,placing:null,visualGuild:null,hudBase:null,hudSeen:null,hudOverlay:null,hudFlights:new Map(),militaryFocus:false});
 const b=this.board;b.addEventListener('pointerdown',e=>this.down(e));b.addEventListener('pointermove',e=>this.move(e));b.addEventListener('pointerup',e=>this.up(e));b.addEventListener('pointercancel',e=>this.cancelPan(e));b.addEventListener('lostpointercapture',e=>this.cancelPan(e));b.addEventListener('wheel',e=>{e.preventDefault();if(!this.card&&!this.draftOpen&&!this.focusOpen&&!this.menuOpen&&!this.drag&&this.cameraLayout){cancelAnimationFrame(this.camFrame);const rect=b.getBoundingClientRect(),unit=e.deltaMode===1?16:e.deltaMode===2?rect.height:1;this.camera=clampCamera({...this.camera,x:this.camera.x+(e.shiftKey?e.deltaY:e.deltaX)*unit*this.camera.w/rect.width,y:this.camera.y+(e.shiftKey?0:e.deltaY)*unit*this.camera.h/rect.height},this.cameraLayout);this.applyCamera()}},{passive:false});
 $('military-focus').onchange=e=>{this.militaryFocus=e.target.checked;this.board.classList.toggle('military-focus',this.militaryFocus)};$('guild-menu').onclick=()=>this.toggleMenu();$('node-delete').onclick=()=>{this.toggleMenu(false);if(this.selected!=='origin'&&confirm('Entität und ihre Stränge entfernen? Gespeicherte Ressourcen dieser Entität gehen verloren.'))this.edit(g=>removeNode(g,this.selected),true)};$('draft-open').onclick=()=>this.toggleMenu(false);$('draft-inspect').onclick=()=>this.inspectDraft();$('draft-return').onclick=()=>this.returnToDraft();$('placement-cancel').onclick=()=>this.closeDraftToGrid();$('draft-back').onclick=()=>this.closeDraftToGrid();const focusPanel=$('focus-panel');
 focusPanel.addEventListener('pointerdown',e=>{this.focusTap=this.focusOpen&&e.isPrimary&&e.button===0&&!e.target.closest('#storage-actions,[data-tool-find]')?{pointer:e.pointerId,x:e.clientX,y:e.clientY}:null});
 focusPanel.addEventListener('pointermove',e=>{const t=this.focusTap;if(t&&e.pointerId===t.pointer&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)this.focusTap=null});
 focusPanel.addEventListener('pointercancel',()=>{this.focusTap=null});
 focusPanel.addEventListener('pointerup',e=>{const start=this.focusTap;this.focusTap=null;if(!this.focusOpen||e.target.closest('#storage-actions,[data-tool-find]'))return;if(shouldDismissFocus(start,{pointer:e.pointerId,x:e.clientX,y:e.clientY},this.focusRegions()))this.closeFocus();else if(start&&start.pointer===e.pointerId&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<=10&&e.target.closest('#focus-art')&&this.guild().entities.some(n=>n.id===this.selected&&n.type==='fallgitter'))this.switchGate(this.selected)});$('quiz-close').onclick=()=>this.dismissCard();$('empty-storage').onclick=()=>this.emptyStorage();$('gate-focus-toggle').onclick=()=>this.switchGate(this.selected);
 document.addEventListener('keydown',e=>{if($('guild').hidden)return;if(e.key==='Escape'){if(this.focusOpen)this.closeFocus();else if(this.card)this.dismissCard();else if(this.draftOpen){this.inspectDraft();return}else if(this.draftInspect){this.returnToDraft();return}else if(this.placing){this.placing=null;this.closeDraftToGrid()}else if(this.menuOpen)this.toggleMenu(false);else{this.link=null;this.draw()}}});window.addEventListener('resize',()=>{if(!$('guild').hidden)this.fit()});
 }
 reduced(){return document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches}
 guild(){return normalizeGuild(this.save?.guild)}
 displayed(){return this.visualGuild??this.guild()}
 locked(){return this.busy||!!this.sequence||!!this.card||this.draftOpen||this.draftInspect||this.focusOpen||this.save?.guild?.runStatus!=='active'}
 toggleMenu(open=!this.menuOpen){if((this.card||this.draftOpen||this.draftInspect||this.focusOpen||this.placing)&&open)return;this.menuOpen=open;$('guild-menu-panel').hidden=!open;$('guild-menu').setAttribute('aria-expanded',String(open))}
 leave(){this.hudSeen=null;this.closeFocus();this.draftCell=null;this.draftSeen=null;this.hasFit=false;this.cameraLayout=null;this.cancelSequence();cancelAnimationFrame(this.camFrame);this.card=null;this.feedback=null;this.link=null;this.drag=null;this.placing=null;this.draftOpen=false;this.draftInspect=false;this.visualGuild=null;this.toggleMenu(false);this.drawQuiz();this.controls()}
 cancelSequence(){clearTimeout(this.finishTimer);clearTimeout(this.closingTimer);cancelAnimationFrame(this.frameId);this.sequence=null;this.pulse=null;this.hudBase=null;this.clearHudFlights();$('quiz-panel').classList.remove('closing')}
 applyCamera(){const c=this.camera;this.board.setAttribute('viewBox',[c.x,c.y,c.w,c.h].join(' '))}
 boardPoint(p){return this.cameraLayout?cameraPoint(p,this.cameraLayout):p}
 fit(){if(!this.save)return false;const rect=this.board.getBoundingClientRect();if(!rect.width||!rect.height)return false;
  const old=this.cameraLayout,next=cameraLayout(rect.width,rect.height);cancelAnimationFrame(this.camFrame);this.drag=null;
  this.camera=old?resizeCamera(this.camera,old,next):initialCamera(next);this.cameraLayout=next;this.portrait=next.portrait;this.draw();return true
 }
 settleCamera(gesture={}){
  if(!this.cameraLayout)return;cancelAnimationFrame(this.camFrame);const from={...this.camera},bound=clampCamera(from,this.cameraLayout),edge=Math.hypot(from.x-bound.x,from.y-bound.y)>.05,to=snapCamera(from,this.cameraLayout,{...gesture,reduced:this.reduced()}),duration=edge?EDGE_MS:SNAP_MS;
  if(this.reduced()||Math.hypot(from.x-to.x,from.y-to.y)<.05){this.camera=to;this.applyCamera();return}
  const start=performance.now(),run=now=>{const t=Math.min(1,(now-start)/duration);this.camera=springCamera(from,to,t);this.applyCamera();if(t<1)this.camFrame=requestAnimationFrame(run)};this.camFrame=requestAnimationFrame(run)
 }
 cancelPan(e){if(!this.drag||e.pointerId!==this.drag.pointer)return;this.drag=null;this.settleCamera()}

 sync(save,packs,busy){const previous=this.save;this.save=save;this.packs=packs;this.busy=busy;const id=save?save.user_id+'|'+save.created_at+'|'+(save.guild.runNumber??1):null;const changed=this.identity!==id;if(changed){this.hudSeen=null;this.cameraLayout=null;this.hasFit=false;this.closeFocus();this.draftCell=null;this.draftSeen=null;this.cancelSequence();this.identity=id;this.selected='origin';this.link=null;this.card=null;this.feedback=null;this.last=null;this.placing=null;this.draftOpen=false;this.draftInspect=false;this.visualGuild=null;this.drag=null;this.hudSeen=null}
 if(!save)return;warmGuild(save.guild);const g=this.guild();if(!g.entities.some(n=>n.id===this.selected))this.selected='origin';if(this.link&&!g.entities.some(n=>n.id===this.link.id))this.link=null;if(this.card&&!packs.some(p=>p.packId===this.card.packId)){this.card=null;this.feedback=null}const fitted=(changed||!this.hasFit)&& (this.hasFit=this.fit());if(!fitted&&(previous!==save||changed||!this.effectLayer))this.draw();this.controls();this.drawQuiz();this.maybeDraft()}
 controls(){const g=this.guild();if(this.draftOpen&&!hasRemainingEntities(g)&&!(this.draftCell&&warDraftOffers(g,...this.draftCell).length)){this.draftOpen=false;this.draftCell=null;$('draft-options').replaceChildren();}this.drawGuildOverview(g);$('draft-open').hidden=true;$('node-delete').hidden=this.selected==='origin';$('node-delete').disabled=this.locked();$('guild-menu').disabled=this.busy||!!this.sequence||!!this.card||this.draftOpen||this.draftInspect||this.focusOpen||!!this.placing||g.runStatus==='ended';$('pause-run').disabled=this.locked();$('end-run').disabled=this.locked();$('draft-panel').hidden=!this.draftOpen;$('draft-inspect-bar').hidden=!this.draftInspect;$('draft-inspect').disabled=this.busy;$('draft-return').disabled=this.busy;for(const b of $('draft-options').querySelectorAll('button'))b.disabled=this.busy;$('placement-bar').hidden=!this.placing;$('placement-name').textContent=this.placing?gameSourceName(this.placing,TYPES[this.placing].name,g.level)+' · Rang '+g.rank+' · bis '+placementLimit(g):'';this.board.inert=!!this.card||this.draftOpen||this.focusOpen}
 async edit(fn,refit=false){if(!this.save||this.locked())return false;try{const ok=await this.commit({guild:fn(this.guild())});return ok}catch(e){this.notice(e.message,true);return false}}
 drawGuildOverview(g){
 const data=guildOverview(g,this.save?.progress?.campaign);
 this.syncHudCounters(g,this.pulse?Math.max(0,performance.now()-this.pulse.started):null);
 for(const id of ['followers-value','guild-followers-value']){const n=$(id);if(n)n.textContent=String(data.followers)}
 // Populate each static socket once, rather than recreating the atlas view each frame.
 for(const n of document.querySelectorAll('#guild [data-guild-icon]'))if(!n.firstChild){
  const icon=illustratedIcon(svg,n.dataset.guildIcon,{x:0,y:0,size:28});if(icon){const outer=svg('svg',{viewBox:'0 0 28 28',class:'guild-icon','aria-hidden':'true'});outer.append(icon);n.append(outer)}
 }
 const render=(id,entries,empty,label)=>{const container=$(id);container.replaceChildren();if(!entries.length){container.append(dom('p',empty,'guild-empty'));return}for(const [i,entry] of entries.entries()){const row=dom('div',null,'guild-list-entry');row.textContent=guildEntryLabel(entry,label+' '+(i+1));container.append(row)}};
 render('guild-active-followers',data.activeFollowers,'Noch keine aktiven Anhänger.','Anhänger');
 const tools=$('guild-found-tools'),opened=new Set([...tools.querySelectorAll('details[open]')].map(n=>n.dataset.tool));
 tools.replaceChildren();if(!data.tools.length)tools.append(dom('p','Noch keine Werkzeuge gefunden.','guild-empty'));
 for(const [i,entry] of data.tools.entries()){
  const info=TOOLS[entry?.id],name=guildEntryLabel(entry,'Werkzeug '+(i+1));if(!info){tools.append(dom('div',name,'guild-list-entry'));continue}
  const detail=dom('details',null,'guild-tool-entry');detail.dataset.tool=entry.id;detail.open=opened.has(entry.id);
  const summary=dom('summary'),img=dom('img');const url=toolUrl(entry.id);if(url){img.src=url;img.alt='';summary.append(img)}summary.append(dom('strong',name));
  const body=dom('div',null,'guild-tool-description');body.append(dom('p',info.description),dom('small','Passiver Effekt · nur diese Partie','muted'));detail.append(summary,body);tools.append(detail);
 }
 }
 // Update only the four counters during animation; do not rebuild inventory or simulate again.
 syncHudCounters(g,elapsed=null){
  const values=this.visualGuild?(this.pulse?hudValues(this.hudBase??this.visualGuild,this.pulse.hudEvents,elapsed??0):hudValues(this.visualGuild,[],0)):hudValues(g,[],0);
  const old=this.hudSeen;this.hudSeen={...values};
  for(const [key,meta] of Object.entries(HUD_RESOURCES)){const value=values[key],n=$(meta.id);if(n&&n.textContent!==String(value))n.textContent=String(value);if(key==='glanz'&&$('glanz-value'))$('glanz-value').textContent=String(value);if(old&&old[key]!==value&&!$('guild').hidden)this.flashHud(key,value-old[key]);}
 }
 flashHud(key,delta){
  const value=$(HUD_RESOURCES[key].id),metric=value?.parentElement;if(!metric)return;
  metric.querySelector('.hud-delta')?.remove();
  const badge=dom('span',(delta>0?'+':'−')+Math.abs(delta),'hud-delta '+(delta>0?'gain':'loss'));
  badge.setAttribute('aria-hidden','true');metric.append(badge);
  if(typeof metric.animate==='function'){
   metric.getAnimations?.().filter(a=>a.id==='hud-reward').forEach(a=>a.cancel());
   const frames=this.reduced()?[{filter:'brightness(1.45)'},{filter:'none'}]:delta>0?[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.16)',filter:'brightness(1.45)',offset:.28},{transform:'scale(.98)',offset:.65},{transform:'scale(1)',filter:'none'}]:[{transform:'translateX(0)'},{transform:'translateX(-3px)',filter:'brightness(1.35)',offset:.15},{transform:'translateX(3px)',offset:.33},{transform:'translateX(-2px)',offset:.53},{transform:'translateX(0)',filter:'none'}];
   const animation=metric.animate(frames,{duration:delta>0?460:500,easing:'ease-out'});animation.id='hud-reward';
  }
  badge.addEventListener('animationend',()=>badge.remove(),{once:true});
 }
 clearHudFlights(){this.hudOverlay?.remove();this.hudOverlay=null;this.hudFlights.clear()}
 paintHudRewards(elapsed){
  const pulse=this.pulse;if(!pulse)return;this.syncHudCounters(this.save.guild,elapsed);
  if(this.reduced())return;
  const active=pulse.hudEvents.filter(e=>elapsed>=e.start&&elapsed<e.end),activeSet=new Set(active);
  for(const [event,el] of this.hudFlights)if(!activeSet.has(event)){el.remove();this.hudFlights.delete(event)}
  if(!active.length)return;
  if(!this.hudOverlay){this.hudOverlay=svg('svg',{class:'hud-reward-flights','aria-hidden':'true'});document.body.append(this.hudOverlay)}
  const vw=window.innerWidth,vh=window.innerHeight;this.hudOverlay.setAttribute('viewBox','0 0 '+vw+' '+vh);
  const matrix=this.board.getScreenCTM();if(!matrix)return;
  for(const e of active){
   const n=pulse.index.nodes.get(e.id),target=$(HUD_RESOURCES[e.key].id)?.parentElement?.querySelector('.guild-icon-slot');if(!n||!target)continue;
   const q=this.boardPoint(project(n.lane,n.depth,this.portrait)),sp=this.board.createSVGPoint();sp.x=q.x;sp.y=q.y-28;const screen=sp.matrixTransform(matrix),rect=target.getBoundingClientRect();
   const from={x:Math.min(vw-16,Math.max(16,screen.x)),y:Math.min(vh-16,Math.max(90,screen.y))},to={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
   let token=this.hudFlights.get(e);if(!token){token=svg('g',{'pointer-events':'none'});const icon=illustratedIcon(svg,HUD_RESOURCES[e.key].name,{x:-18,y:-18,size:36});if(icon)token.append(icon);if(e.amount>1)token.append(svg('text',{x:18,y:3,class:'hud-flight-amount','text-anchor':'start'},'+'+e.amount));this.hudOverlay.append(token);this.hudFlights.set(e,token)}
   const f=rewardFlight(from,to,(elapsed-e.start)/(e.end-e.start));token.setAttribute('transform','translate('+f.x+' '+f.y+') scale('+f.scale+')');token.setAttribute('opacity',f.opacity);
  }
 }
 maybeDraft(){const g=this.guild();if(!this.save||this.locked()||this.menuOpen||!draftOffers(g).length)return;const id=g.runNumber;if(this.draftSeen!==id)this.draftSeen=id;this.controls()}
 inspectDraft(){if(this.busy||!this.draftOpen)return;this.draftOpen=false;this.draftInspect=true;this.controls();this.draw();$('draft-return').focus()}
 returnToDraft(){if(this.busy||!this.draftInspect)return;this.draftInspect=false;if(this.draftCell)this.openDraft(...this.draftCell);else this.controls()}
 closeDraftToGrid(){if(this.busy)return;this.draftOpen=false;this.draftInspect=false;this.draftCell=null;this.placing=null;this.controls();this.draw()}
 async activateField(lane,depth){if(this.locked())return;const g=this.guild();if(!adjacentField(g,lane,depth))return;if(visibleFieldKind(g,lane,depth)==='war'){this.openDraft(lane,depth);return}if(!hasRemainingEntities(g))return;if(fieldCost(g,lane,depth)){if(!canAffordField(g,lane,depth)){this.notice('Zum Freischalten dieses Feldes benötigst du 1 Glanz.',true);return}if(!canUnlockField(g,lane,depth))return;if(await this.edit(state=>unlockField(state,lane,depth)))this.notice('Bauplatz freigeschaltet · −1 Glanz');return}if(canPlace(g,lane,depth))this.openDraft(lane,depth);else if(g.resilience<RULES.draftCost)this.notice('Bauen benötigt '+RULES.draftCost+' Resilienz.',true)}
 openDraft(lane,depth){const g=this.guild();if(visibleFieldKind(g,lane,depth)==='war'){const raids=warDraftOffers(g,lane,depth);if(this.locked()||!raids.length)return;this.toggleMenu(false);this.draftCell=[lane,depth];this.draftOpen=true;$('draft-title').textContent='Raubzug wählen · kostenlos';const options=$('draft-options');options.replaceChildren();for(const raid of raids){const b=dom('button'),icons=svg('svg',{viewBox:'-64 -31 128 62',class:'draft-port-preview','aria-hidden':'true'});icons.append(raidUnitGlyphs(svg,raid));b.append(icons,dom('strong',RAID_LOOT[raid.loot].label),dom('small',raid.defense/2+' × '+raid.enemy));b.onclick=()=>this.placeRaid(lane,depth,raid.loot);options.append(b)}warmVisible(options);this.controls();options.querySelector('button')?.focus();return}const offers=draftOffers(g,lane,depth);if(this.locked()||!offers.length||!canPlace(g,lane,depth))return;this.toggleMenu(false);this.draftCell=[lane,depth];this.draftOpen=true;const options=$('draft-options'),urn=new Map(urnState(g).map(e=>[e.type,e])),cost=RULES.draftCost;$('draft-title').textContent='Entität wählen · −'+cost+' Resilienz';options.replaceChildren();
 warmTypes(offers,g.level,0);for(const type of offers){const b=dom('button'),name=dom('strong',TYPES[type].name),detail=dom('small',TYPES[type].description+' · ab Rang '+urn.get(type).rarity+' · '+urn.get(type).remaining+'/'+urn.get(type).amount+' im Stapel');const edges=draftPortEdges(g,type,lane,depth),icon=this.portPreview(type,edges,incomingBuildEdges(g,lane,depth));b.append(icon,name,detail);b.onclick=()=>this.place(lane,depth,type);options.append(b)}if(canRefreshDraft(g,lane,depth)){const b=dom('button','Lichtung · Optionen erneuern (kostenlos)','draft-refresh');b.onclick=()=>this.refreshClearing(lane,depth);options.append(b)}warmVisible(options);this.controls();options.querySelector('button')?.focus()}
 async refreshClearing(lane,depth){if(this.busy||!this.draftOpen||this.draftCell?.[0]!==lane||this.draftCell?.[1]!==depth)return;try{const g=refreshDraft(this.guild(),lane,depth);if(await this.commit({guild:g})){this.draftOpen=false;this.openDraft(lane,depth);this.notice('Lichtung · neue Draft-Optionen')}}catch(e){this.notice(e.message,true)}}
 async placeRaid(lane,depth,loot){if(this.busy||!this.draftOpen)return;try{const g=placeWarDraft(this.guild(),loot,crypto.randomUUID(),lane,depth);if(await this.commit({guild:g})){this.draftOpen=false;this.draftCell=null;this.selected=g.entities.at(-1).id;this.controls();this.draw()}}catch(e){this.notice(e.message,true)}}
 portPreview(type,edges,matching=[]){const n={type,portEdges:edges,lane:0,depth:0},spec=TYPES[type],icon=svg('svg',{viewBox:this.guild().level===1?'-56 -65 112 118':'-49 -56 98 102',class:'draft-port-preview','aria-label':edges.length+' Verbindungspunkte'});const art=gameSourceArt(type,this.guild().level);if(art){icon.append(createGameSource(svg,art,{width:78,bottom:33}).g);if(type==='kupfermine'){const cover=createToolScene(svg,type,{width:78,bottom:33});if(cover)icon.append(cover)}}else if(gameFarmArt(type))icon.append(createGameFarm(svg,type,{width:78,bottom:33}).g);else {icon.append(svg('rect',{x:-36,y:-36,width:72,height:72,rx:7,class:'node-body'}));if(type==='kristallvorkommen')icon.append(svg('path',{d:'M-24 22L-29 -2L-15 -25L-5 -3L5 -32L22 -8L25 22Z',fill:'#b1a2c6',stroke:'#77658e','stroke-width':1.5}));}for(const kind of ['in','out'])for(let i=0;i<(kind==='in'?spec.inputs:spec.outputs);i++){const p=portPoint(n,kind,i,this.portrait);const edge=edges[(kind==='in'?0:spec.inputs)+i],fits=matching.includes(edge);if((this.guild().level??1)===1){const stub=createChannelPort(svg,p,{preview:true,matching:fits});if(stub)icon.insertBefore(stub,icon.firstChild)}else icon.append(svg('circle',{cx:p.x,cy:p.y,r:6,class:'port neutral-port'+(fits?' draft-matching-port':'')}))}return icon}
 async place(lane,depth,type){if(this.busy||!this.draftOpen||!type)return;try{const before=this.guild(),g=placeDraft(before,type,crypto.randomUUID(),lane,depth),free=before.tools.includes('hammer')&&g.resilience===before.resilience;if(await this.commit({guild:g})){if(free)this.notice('Hammer · kostenlos gebaut!');this.draftOpen=false;this.draftCell=null;this.placing=null;this.selected=g.entities.at(-1).id;this.controls();this.draw();if(this.save?.guild?.runStatus==='ended'){this.onRunEnded?.();return}this.maybeDraft()}}catch(e){this.notice(e.message,true)}}
 focusRegions(){const art=$('focus-art'),content=art.firstElementChild,stock=$('storage-actions');const artwork=content?.getBoundingClientRect();const regions=[artwork?.width>0&&artwork?.height>0?artwork:art.getBoundingClientRect()];regions.push($('focus-legend').getBoundingClientRect());if(!stock.hidden)regions.push(stock.getBoundingClientRect());for(const item of art.querySelectorAll('[data-tool-find]'))regions.push(item.getBoundingClientRect());return regions}
 closeFocus(){const wasOpen=this.focusOpen;this.focusTap=null;cancelAnimationFrame(this.focusFrame);$('empty-storage').hidden=true;$('gate-focus-toggle').hidden=true;$('focus-stock').replaceChildren();$('focus-stock').hidden=true;$('storage-actions').hidden=true;this.focusOpen=false;$('focus-panel').hidden=true;$('focus-art').replaceChildren();if(this.save&&!$('guild').hidden){this.controls();if(wasOpen)[...this.board.querySelectorAll('[data-node]')].find(n=>n.dataset.node===this.selected)?.focus({preventScroll:true})}}
 openFocus(id){if(this.locked())return;const g=this.guild(),n=g.entities.find(n=>n.id===id);if(!n||id==='origin')return;this.selected=id;this.focusOpen=true;const art=$('focus-art'),source=gameSourceArt(n.type,g.level),farm=gameFarmArt(n.type);art.replaceChildren();
 $('focus-title').textContent=TYPES[n.type].name;
 const reserve=$('focus-reserve'),resource=TYPES[n.type].resource;
 reserve.replaceChildren();reserve.hidden=!resource;
 if(resource){
  const icon=svg('svg',{viewBox:'-14 -14 28 28',width:32,height:32,'aria-hidden':'true'});
  icon.append(resourceGlyph(svg,resource,0,0));
  const capacity=sourceCapacity(n.type)+(n.natureBonus??0);
  reserve.append(icon,dom('span',resource+' · Noch '+n.remaining+' von '+capacity));
 }
 let sprite=null;
 if(source){sprite=createGameSource(svg,source,{width:200,bottom:78,focus:true,gateOpen:n.gateOpen});art.append(sprite.g)}else if(farm){sprite=createGameFarm(svg,n.type,{width:200,bottom:78});art.append(sprite.g)}else{const old=[...this.board.querySelectorAll('[data-node]')].find(x=>x.dataset.node===id);if(old){const clone=old.cloneNode(true);clone.setAttribute('transform','scale(2.4)');clone.querySelectorAll('text,[data-port]').forEach(x=>x.remove());art.append(clone)}}
 warmTypes([n.type],g.level,0);this.drawToolFind(g,n,art);warmVisible(art);if(n.type==='fallgitter'){preloadGateArt().then(()=>{if(this.focusOpen&&this.selected===id&&art.contains(sprite.g)){$('focus-panel').hidden=false;$('focus-panel').focus({preventScroll:true})}})}else $('focus-panel').hidden=false;this.focusTap=null;const storage=n.type==='schrank',connected=originComponent(g).has(n.id),hasStock=Object.values(n.stock).some(v=>v>0);const processor=!!TYPES[n.type].farmRecipe||!!TYPES[n.type].recipe||Object.hasOwn(PROCESSING_RECIPES,n.type);this.drawFocusStock(n,storage,processor);$('gate-focus-toggle').hidden=n.type!=='fallgitter';if(n.type==='fallgitter')$('gate-focus-toggle').textContent=n.gateOpen?'Gitter schließen':'Gitter öffnen';if(n.type==='kriegsfeld'||Object.hasOwn(BARRACKS,n.type)){$('storage-actions').hidden=false;const panel=$('focus-stock');panel.hidden=false;panel.replaceChildren(dom('p',n.type==='kriegsfeld'?raidLabel(n.raid):n.militaryRemaining+'/5 '+BARRACKS[n.type]));if(n.type==='kriegsfeld'){const icons=svg('svg',{viewBox:'-64 -33 128 82',class:'raid-focus-icons','aria-label':'Verteidiger und wartende Soldaten'});icons.append(raidUnitGlyphs(svg,n.raid));panel.append(icons);if(Object.keys(n.raid?.stationed??{}).length)panel.append(dom('span','Eigene Einheiten warten auf den nächsten Wasserimpuls.','focus-stock-effect-caption'))}}$('empty-storage').hidden=true;$('empty-storage').disabled=!connected||!hasStock||!!g.pendingActivation;this.controls();$('focus-panel').focus({preventScroll:true});if(!sprite||this.reduced())return;
 const duration=gameFocusDuration(sprite),begin=()=>{if(!this.focusOpen||this.selected!==id||!art.contains(sprite.g))return;const started=performance.now();const tick=now=>{if(!this.focusOpen||this.selected!==id||!art.contains(sprite.g))return;const elapsed=Math.min(duration,now-started);updateGameFocus(sprite,n,elapsed,duration,false);setToolPainting(sprite.g,n.type,!!toolFind(this.save.guild,n));if(elapsed<duration)this.focusFrame=requestAnimationFrame(tick)};this.focusFrame=requestAnimationFrame(tick)};if(n.type==='fallgitter')preloadGateArt().then(begin);else begin();
 }
 drawToolFind(g,n,art){
  art.querySelectorAll('[data-tool-scene]').forEach(x=>x.remove());const site=toolFind(g,n),find=createToolScene(svg,n.type,{present:!!site,interactive:!!site,width:200,bottom:78});setToolPainting(art,n.type,!!site);if(!find)return;
  if(site){const pick=e=>{e.preventDefault();e.stopPropagation();this.pickTool(n.id)};find.addEventListener('click',pick);find.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')pick(e)})}
  art.append(find);
 }
 async pickTool(id){
  if(this.busy||this.toolPicking||!this.focusOpen||this.selected!==id||this.card||this.sequence)return;
  const g=this.guild(),n=g.entities.find(node=>node.id===id),site=toolFind(g,n);
  if(!site)return;
  this.toolPicking=true;
  try{
   const next=collectTool(g,id);
   this.drawToolFind(next,n,$('focus-art'));
   if(await this.commit({guild:next})){
    this.notice(TOOLS[site.tool].name+' gefunden · im Gildeninventar');
    if(this.focusOpen&&this.selected===id)this.drawFocusStock(n,n.type==='schrank',!!TYPES[n.type].farmRecipe||!!TYPES[n.type].recipe||Object.hasOwn(PROCESSING_RECIPES,n.type));
   }
  }catch(e){this.notice(e.message,true)}
  finally{
   this.toolPicking=false;
   if(this.focusOpen&&this.selected===id){
    const saved=this.guild(),node=saved.entities.find(entry=>entry.id===id);
    if(node)this.drawToolFind(saved,node,$('focus-art'));
   }
  }
 }
 drawFocusStock(n,storage,processor){
 const inventory=$('focus-stock'),fish=fishAvailable(this.guild(),n),hasStock=Object.values(n.stock).some(v=>v>0),visible=hasStock||storage||processor||['altar','fallgitter','ruine','schamanin','wegelagerer'].includes(n.type)||fish;inventory.replaceChildren();inventory.hidden=!visible;$('storage-actions').hidden=!visible;
 if(!visible)return;
 if(n.type==='ruine'){inventory.append(dom('span','Sackgasse · kein Effekt','focus-stock-empty'));return}
 if(n.type==='schamanin'){inventory.append(dom('span','Je Wasseraktivierung −1 Geistesblitz (mindestens 0)','focus-stock-effect-caption'));if(!hasStock&&!fish)return}
 if(n.type==='wegelagerer')inventory.append(dom('span','Abgefangen: '+(3-n.ambushRemaining)+'/3 · '+(n.ambushRemaining?'noch '+n.ambushRemaining+' Ressourcen':'freier Durchfluss'),'focus-stock-effect-caption'));
 if(n.type==='fallgitter')inventory.append(dom('span',n.gateOpen?'Tor offen · wartender Vorrat':'Tor geschlossen · Ressourcenstau','focus-stock-effect-caption'));
 if(n.type==='altar'){const a=this.guild().altar;for(const resource of a.selected){const rule=offeringRule(resource),line=dom('div',null,'focus-resource');line.append(dom('span',resource+': '+a.progress[resource]+'/'+rule.count+' · '+rule.reward));inventory.append(line)}return;}
 const entries=stockGlyphEntries(svg,{...n.stock,...(fish?{Fisch:(n.stock.Fisch??0)+1}:{})});
 if(!entries.length){inventory.append(dom('span',storage?'Lager leer':n.type==='fallgitter'?'Kein Ressourcenstau':'Keine Ressourcen eingelagert','focus-stock-empty'));return}
 if(storage&&entries.some(e=>storageEffects(e.resource).length))inventory.append(dom('span','Einlagerungsbonus insgesamt','focus-stock-effect-caption'));
 for(const {resource,quantity,icon} of entries){
  const item=dom('div',null,'focus-resource');item.setAttribute('role','img');item.setAttribute('aria-label',quantity+' '+resource);item.title=resource==='Fisch'&&fish?'Fischvorrat · wird bei nächster Aktivierung freigesetzt':resource;
  const amount=dom('span',String(quantity),'focus-resource-count');amount.setAttribute('aria-hidden','true');item.append(icon,amount);if(storage)appendStorageEffects(item,resource,quantity,dom,svg);inventory.append(item);
 }
 }
 async switchGate(id){if(this.busy||this.sequence||this.card||this.draftOpen||this.draftInspect||this.save?.guild?.runStatus!=='active')return;const before=this.guild();if(!before.entities.some(n=>n.id===id&&n.type==='fallgitter'))return;let result;try{result=operateGate(before,id)}catch(e){this.notice(e.message,true);return}if(this.focusOpen)this.closeFocus();const identity=this.identity;this.visualGuild=before;this.hudBase=before;this.sequence={identity,plan:result.plan};this.controls();await preloadGateArt();if(this.identity!==identity||$('guild').hidden){this.cancelSequence();this.visualGuild=null;return}if(await this.commit({guild:result.guild,coinGain:result.coinGain,insightGain:result.insightGain})){if(this.identity!==identity||$('guild').hidden){this.cancelSequence();this.visualGuild=null;return}const gate=result.guild.entities.find(n=>n.id===id);this.notice(gate.gateOpen?'Fallgitter geöffnet':'Fallgitter geschlossen');this.startPulse(result.plan)}else{this.cancelSequence();this.visualGuild=null;this.draw();this.controls()}}
 async emptyStorage(){if(this.busy||!this.focusOpen)return;const id=this.selected,g=this.guild(),n=g.entities.find(n=>n.id===id);if(!n||n.type!=='schrank'||!originComponent(g).has(id)||!Object.values(n.stock).some(v=>v>0))return;this.closeFocus();await this.openCard(id)}
 snapPort(p,excludeId=null){const m=this.board.getScreenCTM();const scale=m?Math.hypot(m.a,m.b):1;const radius=Math.min(32,Math.max(9,24/Math.max(.001,scale)));return nearestPort(this.guild().entities,p,this.portrait,radius,excludeId)}
 point(e){const p=this.board.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(this.board.getScreenCTM().inverse())}

 draw(){if(!this.save)return;const g=this.displayed(),c=this.camera,p=this.portrait;$('guild').dataset.level=String(g.level??1);this.raidSprites=new Map();this.sourceSprites=new Map();this.farmSprites=new Map();this.waterChannels=new Map();this.applyCamera();const children=[],defs=svg('defs'),marker=svg('marker',{id:'guild-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'});marker.append(svg('path',{d:'M0 0L10 5 0 10Z',class:'strand-arrow'}));defs.append(marker);children.push(defs);
 const wash=svg('radialGradient',{id:'guild-build-wash'});
 for(const [offset,color,opacity] of [[0,'#fff0bd',.96],[.44,'#e7c56e',.70],[.72,'#d7ad52',.30],[1,'#c29b4d',0]]){
  wash.append(svg('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
 }
 defs.append(wash);
 const stackAvailable=hasRemainingEntities(g),occupied=new Set(g.entities.map(n=>n.lane+':'+n.depth));
 for(let depth=0;depth<GRID.depths;depth++)for(let lane=0;lane<GRID.lanes;lane++){
  const q=this.boardPoint(project(lane,depth,p));
  if(this.draftInspect&&lane===0&&depth<Math.min(GRID.depths,g.rank+1)){
   children.push(svg('text',{x:q.x+(p?-58:0),y:q.y+(p?-60:-64),'text-anchor':p?'start':'middle',class:'rank-caption','pointer-events':'none'},'Rang '+(depth+1)+(depth===g.rank?' · neu':'')));
  }
  if(occupied.has(lane+':'+depth))continue;
  const kind=visibleFieldKind(g,lane,depth);
  if(kind==='hidden'||(!stackAvailable&&kind!=='war'))continue;
  const special=kind==='glanz'||kind==='war';
  const active=g.runStatus==='active'&&!g.pendingActivation;
  const available=active&&(special||g.resilience>=RULES.draftCost&&draftOffers(g,lane,depth).length>0);
  if(!available&&!special)continue;
  const label=kind==='war'?'Kriegsfeld, Raubzug wählen':kind==='glanz'?'Sternenfeld, 1 Glanz zum Freischalten':'Freies Feld';
  const cell=svg('rect',{x:q.x-55,y:q.y-55,width:110,height:110,class:'field-hit','data-cell':lane+':'+depth,
   ...(available?{tabindex:0,role:'button','aria-label':label+', Rang '+(depth+1)+', Bahn '+(lane+1)}:{})});
  if(available)cell.addEventListener('keydown',e=>{
   if(!this.locked()&&(e.key==='Enter'||e.key===' ')){e.preventDefault();this.activateField(lane,depth)}
  });
  children.push(cell);
  const mark=svg('g',{transform:'translate('+q.x+' '+q.y+')',class:'field-mark','pointer-events':'none','aria-hidden':'true'});
  if(special){
   const file=kind==='war'?'war-field.svg?v=129':'glanz-field.svg?v=139';
   mark.append(svg('image',{x:-53,y:-53,width:106,height:106,href:new URL('../assets/memento/agrar/'+file,import.meta.url).href,class:kind+'-field-art'}));
  }else{
   const angle=((lane*7+depth*11)%5-2)*7;
   const pigment=svg('g',{transform:'rotate('+angle+')',fill:'url(#guild-build-wash)'});
   pigment.append(svg('ellipse',{cx:-3,cy:1,rx:52,ry:40}),svg('ellipse',{cx:6,cy:-4,rx:37,ry:32,opacity:.48}));
   mark.append(pigment,svg('path',{d:'M-8 0H8 M0 -8V8',class:'build-plus-mark'}));
  }
  if(this.draftInspect&&this.draftCell?.[0]===lane&&this.draftCell[1]===depth)mark.classList.add('draft-target');
  mark.append(svg('ellipse',{rx:48,ry:39,class:'field-focus-ring'}));
  children.push(mark);
 }
 const nodes=new Map(g.entities.map(n=>[n.id,n])),styles=strandStyles(g.strands),active=originComponent(g);for(const s of g.strands){const a=nodes.get(s.from),b=nodes.get(s.to);if(!a||!b)continue;const style=styles.get(s.id),points=strandPoints(a,b,s.fromPort,p,s.route,g.entities,g.connectionMode==='adjacent'?0:style.offset,s.fromKind??'out',s.toKind??'in',s.toPort??0).map(v=>this.boardPoint(v)),d=pathOf(points),markerId='guild-arrow-'+style.slot;if(!defs.querySelector('#'+markerId)){const arrow=svg('marker',{id:markerId,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'});arrow.append(svg('path',{d:'M0 0L10 5 0 10Z',fill:style.color}));defs.append(arrow)}const group=svg('g',{'data-strand':s.id,class:active.has(s.from)&&active.has(s.to)?'strand-active':'strand-dormant','aria-hidden':'true','pointer-events':'none'});if((g.level??1)===1){const channelPoints=extendChannelUnderArt(points,this.boardPoint(project(a.lane,a.depth,p)),this.boardPoint(project(b.lane,b.depth,p)));const sprite=createWaterChannel(svg,channelPoints,{color:style.color,slot:g.connectionMode==='adjacent'?0:style.slot,dormant:!active.has(s.from)||!active.has(s.to)});group.append(sprite.g);this.waterChannels.set(s.id,{sprite,strand:s});}else group.append(svg('path',{d,class:'water-bank'}),svg('path',{d,class:'water-bed'}),svg('path',{d,class:'strand-line',style:'stroke:'+style.color+';stroke-width:'+(g.strands.length>15?1.35:2), ...(s.neutral?{}:{'marker-end':'url(#'+markerId+')'})}));children.push(group)}
 for(const n of g.entities){const q=this.boardPoint(project(n.lane,n.depth,p)),spec=TYPES[n.type],origin=n.type==='urquelle',source=!!spec.resource,art=gameSourceArt(n.type,g.level),name=spec.name;const group=svg('g',{transform:'translate('+q.x+' '+q.y+')','data-node':n.id,role:'button',tabindex:0,'aria-label':name+(n.type==='fallgitter'?(n.gateOpen?' · offen':' · geschlossen')+' · Antippen zum Umschalten, Umschalt+Enter für Vorrat':name!==spec.name?' · '+spec.name:''),class:'guild-node'+(this.link?.id===n.id?' linking':'')+(source&&n.type!=='schamanin'&&n.remaining===0&&!Object.values(n.stock).some(v=>v>0)?' node-closed':'')});const painting=art??gameFarmArt(n.type),layout=painting?boardArtLayout(painting):null;
 const hit=layout?{x:-layout.width*.52,y:layout.bottom-BOARD_ART.maxHeight,width:layout.width*1.04,height:BOARD_ART.maxHeight}:{x:-36,y:-36,width:72,height:72};
 group.append(svg('rect',{...hit,rx:8,class:layout?'source-hit':'node-body'}));
 if(art){const sprite=createGameSource(svg,art,{...layout,gateOpen:n.gateOpen});this.sourceSprites.set(n.id,sprite);group.append(sprite.g);if(n.type==='kupfermine'){const cover=createToolScene(svg,n.type,layout);if(cover)group.append(cover)}}else if(painting){const sprite=createGameFarm(svg,n.type,layout);this.farmSprites.set(n.id,sprite);group.append(sprite.g)}else if(n.type==='kristallvorkommen'){group.append(svg('path',{d:'M-24 22L-29 -2L-15 -25L-5 -3L5 -32L22 -8L25 22Z',fill:'#b1a2c6',stroke:'#77658e','stroke-width':1.5}),svg('path',{d:'M-15 -25L-13 22M5 -32L8 22M22 -8L18 22',fill:'none',stroke:'#e8d9f4','stroke-width':1.5}))}else if(origin||source){group.append(svg('circle',{r:23,class:'node-ring'}),svg('circle',{r:12,class:'origin-core',...(source?{style:'fill:'+(spec.resource==='Stein'?'#8f999c':spec.resource==='Kristall'?'#aa95c6':'var(--metal)')}:{})}))}else if(n.type.startsWith('spiegel')){group.append(svg('path',{d:'M0 -23 L23 0 0 23 -23 0Z M-23 0H23 M0 -23V23',class:'node-icon'}),svg('text',{x:0,y:4,'text-anchor':'middle',class:'node-detail'},'×'+spec.outputs))}else if(n.type==='kriegsfeld'){const units=svg('g',{'data-raid-units':n.id});units.append(raidUnitGlyphs(svg,n.raid));group.append(units);this.raidSprites.set(n.id,units)}else if(Object.hasOwn(BARRACKS,n.type)){group.append(soldierGlyph(svg,BARRACKS[n.type]))}else if(spec.recipe){group.append(svg('path',{d:'M0 -20V22 M-22 -8H22 M-22 -8L-31 10H-13Z M22 -8L13 10H31Z M-13 22H13',class:'node-icon'}))}else{for(let i=0;i<3;i++)group.append(svg('rect',{x:-23,y:-22+i*16,width:46,height:12,rx:2,class:'drawer'}))}
 const addPort=(kind,i)=>{if(!boardPortDirection(n,kind,i))return;const t=this.boardPoint(portPoint(n,kind,i,p));const connected=portConnected(g,n.id,kind,i),selected=this.link?.id===n.id&&this.link.kind===kind&&this.link.index===i||this.drag?.kind==='port'&&this.drag.id===n.id&&this.drag.port===kind&&this.drag.index===i,hover=this.drag?.target?.id===n.id&&this.drag.target.kind===kind&&this.drag.target.index===i;const label=farmPorts(n.type,kind)?.[i];if((g.level??1)===1){const local={x:t.x-q.x,y:t.y-q.y},v=portDirection(n,kind,i),matching=!!(this.draftInspect&&this.draftCell&&v&&n.lane+v.l===this.draftCell[0]&&n.depth+v.d===this.draftCell[1]);const stub=createChannelPort(svg,local,{connected,matching:matching||selected||hover,kind,index:i,label:label?resourceName(label,g.level):'Freier Kanalanschluss'});if(stub)group.insertBefore(stub,group.firstChild);return}const port=svg('circle',{cx:t.x-q.x,cy:t.y-q.y,r:6,class:'port neutral-port'+(connected?' connected':'')+(selected||hover?' port-snap':''),'data-port':kind,'data-index':i,'aria-label':label?resourceName(label,g.level):'Verbindungspunkt'});if(label)port.append(svg('title',{},resourceName(label,g.level)));group.append(port)};for(let i=0;i<spec.inputs;i++)addPort('in',i);for(let i=0;i<spec.outputs;i++)addPort('out',i);
 if(source&&n.remaining===1){
  const marker=svg('g',{transform:'translate(40 39)','pointer-events':'none','aria-hidden':'true'});
  marker.append(resourceGlyph(svg,spec.resource,0,0,.94),svg('text',{x:10,y:8,class:'last-resource-count'},'1'));
  group.append(marker);group.setAttribute('aria-label',name+' · Restvorrat 1 '+spec.resource);
 }
 if(n.type==='fallgitter'){
  const inspect=svg('g',{transform:'translate(43 37)','data-gate-inspect':'true'});
  inspect.append(svg('title',{},'Fallgitter und Vorrat ansehen'),svg('circle',{r:17,fill:'transparent','pointer-events':'all'}),svg('circle',{r:9,fill:'#f4e7ca',stroke:'#896e47'}),svg('text',{y:4,'text-anchor':'middle',class:'gate-info-mark'},'i'));
  group.append(inspect);
 }
 group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.select(n.id,e.shiftKey)}});children.push(group)}
 if(this.drag?.kind==='port'&&this.drag.moved&&this.drag.route){const n=nodes.get(this.drag.id);if(n){const d=this.drag,target=d.target,b=target&&nodes.get(target.id),route=b&&finishPortRoute(d.route,d.logical,n,d.port,d.index,b,target.kind,target.index);const points=route?strandPoints(n,b,d.index,p,route,g.entities,0,d.port,target.kind,target.index):previewPoints(d.route,n,d.index,p,g.entities,d.port);children.push(svg('path',{d:pathOf(points.map(v=>this.boardPoint(v))),class:'strand-preview'+(route?' snapped':'')}))}}
 this.board.replaceChildren(...children);this.effectLayer=svg('g',{'pointer-events':'none','aria-hidden':'true'});this.board.append(this.effectLayer);this.transientLayer=svg('g');const normal=svg('g'),army=svg('g');this.effectLayer.append(this.transientLayer,normal,army);this.transportPool=new TransportPool(svg,normal,army,resourceGlyph,isSoldier);this.pulsePaths=null;if(this.pulse)this.paintPulse(performance.now()-this.pulse.started)}
 async select(id,inspect=false){if(this.locked())return;this.selected=id;if(id==='origin')this.openCard();else if(!inspect&&this.guild().entities.some(n=>n.id===id&&n.type==='fallgitter'))await this.switchGate(id);else this.openFocus(id)}
 down(e){if(!this.save||e.button!==0||this.drag||this.busy||this.focusOpen)return;if(this.locked()&&!this.draftInspect&&!this.pulse)return;if(this.menuOpen){this.toggleMenu(false);return}cancelAnimationFrame(this.camFrame);const n=e.target.closest('[data-node]'),cell=e.target.closest('[data-cell]'),rect=this.board.getBoundingClientRect();this.drag={kind:'pan',inspect:!!e.target.closest('[data-gate-inspect]'),id:this.draftInspect||this.pulse?null:n?.dataset.node,cell:this.draftInspect||this.pulse?null:cell?.dataset.cell,sx:e.clientX,sy:e.clientY,start:{...this.camera},scaleX:this.camera.w/rect.width,scaleY:this.camera.h/rect.height,lastX:e.clientX,lastY:e.clientY,lastTime:performance.now(),vx:0,vy:0,moved:false,pointer:e.pointerId};this.board.setPointerCapture(e.pointerId)}
 move(e){const d=this.drag;if(!d||e.pointerId!==d.pointer)return;if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>6)d.moved=true;const now=performance.now(),dt=Math.max(8,now-d.lastTime);d.vx=-(e.clientX-d.lastX)*d.scaleX*PAN_GAIN/dt;d.vy=-(e.clientY-d.lastY)*d.scaleY*PAN_GAIN/dt;d.lastX=e.clientX;d.lastY=e.clientY;d.lastTime=now;if(!d.moved)return;if(!this.cameraLayout)return;this.camera=dragCamera(d.start,(e.clientX-d.sx)*d.scaleX,(e.clientY-d.sy)*d.scaleY,this.cameraLayout,this.reduced());this.applyCamera()}
 up(e){const d=this.drag;if(!d||d.pointer!==e.pointerId)return;this.drag=null;if(this.board.hasPointerCapture(e.pointerId))this.board.releasePointerCapture(e.pointerId);if(d.moved){const fresh=performance.now()-d.lastTime<90;this.settleCamera({vx:fresh?d.vx:0,vy:fresh?d.vy:0,start:d.start});return}if(this.draftInspect||this.pulse||this.locked())return;if(d.id){this.select(d.id,d.inspect);return}if(d.cell){const [l,depth]=d.cell.split(':').map(Number);this.activateField(l,depth)}}

 async openCard(releaseId=null){if(this.save?.guild)warmTypes(this.save.guild.entities.map(n=>n.type),this.save.guild.level,1);
 if(this.locked()||!this.save||this.placing)return;const g=this.guild();
 this.toggleMenu(false);let card;
 if(g.pendingActivation){card=this.packs.flatMap(p=>p.questions.map(q=>({packId:p.packId,key:questionKey(p.packId,q.id),q}))).find(c=>c.key===g.pendingActivation.key);
 if(!card){this.notice('Aktiviere das Fragenpaket der begonnenen Karte erneut.',true);return}}
 else{card=nextQuestion(this.packs,this.save.progress,this.last);if(!card){this.notice('Keine Karte ist gerade fällig.',true);return}
 try{if(!await this.commit({guild:beginActivation(g,card.key,releaseId)}))return}catch(e){this.notice(e.message,true);return}
 if(this.save?.guild?.runStatus==='ended'){this.onRunEnded?.();return}}
 this.card=card;const pending=this.guild().pendingActivation;this.feedback=typeof pending?.correct==='boolean'?{correct:pending.correct,pending:true}:null;this.draw();this.drawQuiz();this.controls();$('quiz-title').focus()
 }
 drawQuiz(){const panel=$('quiz-panel');panel.hidden=!this.card;if(!this.card)return;const q=this.card.q,body=$('quiz-body');body.replaceChildren();$('quiz-title').textContent=q.prompt;$('quiz-pack').textContent=this.packs.find(p=>p.packId===this.card.packId)?.title??'';$('quiz-close').disabled=this.busy||!!this.sequence?.closing;$('quiz-close').hidden=!!this.feedback;
 if(q.image){const img=dom('img');img.className='question-image';img.src=q.image.src.startsWith('questions/')?new URL('../'+q.image.src,import.meta.url).href:q.image.src;img.alt=q.image.alt;body.append(img);if(q.image.caption)body.append(dom('p',q.image.caption,'muted'))}
 if(this.feedback){body.append(dom('p',(this.feedback.correct?'Richtig':'Falsch')+' · Brunnenaktivierung '+(this.feedback.free?'kostenlos':'−'+(this.feedback.correct?RULES.correctCost:RULES.wrongCost)+' Resilienz'),this.feedback.correct?'result-good':'result-bad'));if(this.feedback.gain>0)body.append(dom('p','Einlagerung: +'+this.feedback.gain+' Resilienz','result-good'));if(this.feedback.coinGain>0)body.append(dom('p','Belohnung: +'+this.feedback.coinGain+' Münzen','result-good'));if(this.feedback.insightGain>0)body.append(dom('p','Belohnung: +'+this.feedback.insightGain+' Geistesblitz'+(this.feedback.insightGain===1?'':'e'),'result-good'));if(this.feedback.insightSpend>0)body.append(dom('p','Schamanin: −'+this.feedback.insightSpend+' Geistesblitz','result-bad'));if(this.feedback.glanzGain>0)body.append(dom('p','Tempel: +'+this.feedback.glanzGain+' Glanz','result-good'));for(const reward of this.feedback.rewards??[])if(reward.label)body.append(dom('p',(reward.raid?'Raubzug: ':'Altar: ')+reward.label,'result-good'));const correct=q.type==='free-text'?q.answers.join(' / '):q.type==='single-choice'?q.choices[q.correctIndex]:q.correctIndices.map(i=>q.choices[i]).join(' · ');body.append(dom('p','Lösung: '+correct),dom('p',q.explanation));if(q.source)body.append(dom('p',q.source.document+' · S. '+q.source.page,'muted'));if(this.feedback.pending){const amp=dom('div',null,'review-traffic');amp.append(dom('p','Wann möchtest du diese Karte wiederholen?','muted'));const buttons=dom('div',null,'review-choices');for(const [rating,label,detail] of [['red','Rot','In 5 Fragen'],['yellow','Gelb','In 15 Fragen'],['green','Grün','Aus dem Stapel']]){const button=dom('button',null,'review-'+rating),dot=dom('span',null,'review-dot');button.type='button';button.disabled=this.busy;dot.setAttribute('aria-hidden','true');button.append(dot,dom('strong',label),dom('small',detail));button.onclick=()=>this.rateAnswer(rating);buttons.append(button)}amp.append(buttons);body.append(amp)}return}
 const form=dom('form');let fields=[];if(q.type==='free-text'){const l=dom('label','Deine Antwort'),input=dom('textarea');input.rows=2;input.required=true;input.disabled=this.busy;l.append(input);form.append(l);fields=[input]}else{q.choices.forEach((v,i)=>{const l=dom('label',null,'quiz-choice'),input=dom('input');input.type=q.type==='multiple-choice'?'checkbox':'radio';input.name='choice';input.value=i;input.disabled=this.busy;l.append(input,dom('span',v));form.append(l);fields.push(input)})}
 form.prepend(dom('p','Brunnenaktivierung: richtig −'+RULES.correctCost+' · falsch −'+RULES.wrongCost+' Resilienz','muted'));const submit=dom('button','Antwort prüfen','primary');submit.type='submit';submit.disabled=this.busy;form.append(submit);form.onsubmit=e=>{e.preventDefault();if(this.busy||this.feedback||this.sequence)return;const v=q.type==='free-text'?fields[0].value:q.type==='multiple-choice'?fields.filter(x=>x.checked).map(x=>Number(x.value)):fields.find(x=>x.checked)?Number(fields.find(x=>x.checked).value):null;if(v===null||typeof v==='string'&&!v.trim()||Array.isArray(v)&&!v.length){this.notice('Bitte eine Antwort auswählen oder eingeben.',true);return}this.answer(v)};body.append(form)}
 async dismissCard(){if(this.busy||this.feedback?.pending)return;if(this.sequence){if(this.feedback&&!this.feedback.correct)this.finishCard();return}
 if(this.guild().pendingActivation){try{if(!await this.commit({guild:cancelActivation(this.guild())}))return}catch(e){this.notice(e.message,true);return}}
 this.card=null;this.feedback=null;this.drawQuiz();this.controls();this.draw()}
 async answer(v){if(this.busy||!this.card||this.feedback||this.sequence)return;const card=this.card;try{const g=submitActivation(this.guild(),card.key,isCorrect(card.q,v));if(!await this.commit({guild:g}))return;this.feedback={correct:this.guild().pendingActivation.correct,pending:true};this.drawQuiz();this.controls();$('quiz-body').querySelector('.review-choices button')?.focus()}catch(e){this.notice(e.message,true)}}

 async rateAnswer(rating){if(this.busy||!this.card||!this.feedback?.pending||this.sequence)return;const card=this.card,correct=this.feedback.correct,before=this.guild();if(before.pendingActivation?.key!==card.key||typeof before.pendingActivation.correct!=='boolean'){this.card=null;this.feedback=null;this.drawQuiz();this.controls();this.notice('Die Karte wurde bereits auf einem anderen Gerät abgeschlossen oder geändert.',true);return}let patch,plan=null,gain=0,coinGain=0,insightGain=0,glanzGain=0,rewards=[];try{patch=recordAnswer(before,this.save.progress,card.key,correct,rating);this.hudBase=patch.guild;if(patch.guild.runStatus==='active'){const result=produce(patch.guild,{releaseId:before.pendingActivation.releaseId??null});patch.guild=result.guild;plan=result.plan;gain=result.gain;coinGain=result.coinGain;patch.coinGain=coinGain;insightGain=result.insightGain;patch.insightGain=insightGain;patch.insightSpend=result.insightSpend??0;this.hudBase={...this.hudBase,insights:Math.max(0,this.hudBase.insights-patch.insightSpend)};glanzGain=result.glanzGain;rewards=result.plan.rewards}}catch(e){this.notice(e.message,true);return}this.visualGuild=before;if(await this.commit(patch)){this.feedback={correct,pending:false,gain,coinGain,insightGain,insightSpend:patch.insightSpend??0,glanzGain,rewards,free:before.freeActivations>0};this.last=card.key;this.sequence={correct,identity:this.identity,plan};this.drawQuiz();this.controls();this.finishTimer=setTimeout(()=>this.finishCard(),T.feedback)}else{this.visualGuild=null;this.hudBase=null;this.draw();this.controls();this.drawQuiz()}}
 finishCard(){if(!this.sequence||this.sequence.closing)return;clearTimeout(this.finishTimer);this.sequence.closing=true;const panel=$('quiz-panel');panel.classList.add('closing');const sequence=this.sequence;this.closingTimer=setTimeout(()=>{if(this.sequence!==sequence)return;this.card=null;this.feedback=null;panel.hidden=true;panel.classList.remove('closing');if(sequence.plan&&sequence.identity===this.identity&&!$('guild').hidden)this.startPulse(sequence.plan);else{this.visualGuild=null;this.hudBase=null;this.sequence=null;this.draw();this.controls();if(this.save?.guild?.runStatus==='ended')this.onRunEnded?.();else this.maybeDraft()}},this.reduced()?0:T.fade)}
 startPulse(plan){const entities=this.displayed().entities,reduced=this.reduced(),storage=storageDepositSchedule(plan,entities),hudEvents=hudRewardEvents(plan,entities,storage,type=>gameSourceArt(type)?.workDuration??420,reduced),visualDuration=Math.max(gamePulseDuration(plan,entities,reduced),...hudEvents.map(e=>e.end+160));this.pulse={plan,started:performance.now(),visualDuration,water:waterEvents(plan),storage,hudEvents,index:pulseIndex(plan,entities),level:this.displayed().level??1};this.draw();this.controls();const step=now=>{if(!this.pulse||$('guild').hidden){this.cancelSequence();this.visualGuild=null;return}const elapsed=now-this.pulse.started;if(elapsed>=visualDuration){this.paintHudRewards(visualDuration);this.cancelSequence();this.visualGuild=null;this.draw();this.controls();if(this.save?.guild?.runStatus==='ended')this.onRunEnded?.();else this.maybeDraft();return}this.paintPulse(elapsed);this.frameId=requestAnimationFrame(step)};this.frameId=requestAnimationFrame(step)}
 paintPulse(elapsed){
 if(!this.pulse||!this.effectLayer)return;
 const {plan,visualDuration,water,index,level}=this.pulse,reduced=this.reduced(),f=impulseFrame(plan,elapsed,reduced),agrar=level===1,nodes=index.nodes,parts=[];this.transportPool.begin();const cargo=(r,x,y,scale=1)=>{if(nearViewport({x,y},this.camera,100))this.transportPool.take(r,x,y,scale)};const visible=n=>!n||nearViewport(this.boardPoint(project(n.lane,n.depth,this.portrait)),this.camera);
 const paths=agrar?null:(this.pulsePaths??=new Map([...this.board.querySelectorAll('[data-strand]')].map(n=>[n.dataset.strand,n.querySelector('.strand-line')])));
 if(agrar)for(const [id,{sprite}] of this.waterChannels??[]){
  const event=water.get(id),frame=channelFrame(event,elapsed,visualDuration,reduced);
  paintWaterChannel(sprite,frame);
  const ripple=waterArrival(svg,sprite,frame);if(ripple)parts.push(ripple);
 }
 for(const [id,sprite] of this.sourceSprites??[]){const node=nodes.get(id);if(!visible(node))continue;if(node?.type==='fallgitter'){const motion=index.gates.get(id);if(motion){const t=reduced?1:Math.max(0,Math.min(1,(elapsed-motion.at)/motion.duration)),u=t*t*(3-2*t);updateGameGate(sprite,motion.open?u:1-u,reduced)}continue}if(sprite.kind==='storage'){const frame=storageDepositFrame(this.pulse.storage,id,elapsed);updateStorageSprite(sprite,frame,reduced,edge=>{if(!edge||!node)return null;const strand=this.waterChannels.get(edge.id)?.strand;if(!strand)return null;const fromSide=strand.from===id,kind=fromSide?(strand.fromKind??'out'):(strand.toKind??'in'),index=fromSide?strand.fromPort:(strand.toPort??0),p=portPoint(node,kind,index,this.portrait),q=project(node.lane,node.depth,this.portrait);return {x:p.x-q.x,y:p.y-q.y}});continue}const visits=sourceVisits(index,node,sprite.kind);const phase=gameSourcePhase(sprite,visits,id,elapsed,reduced);updateGameSource(sprite,sprite.art?.effect!=='mirror'&&node?.type!=='schamanin'&&node?.remaining===0&&!Object.values(node.stock).some(v=>v>0)?null:phase,reduced)}
 for(const [id,sprite] of this.farmSprites??[])if(visible(nodes.get(id)))updateGameFarm(sprite,index.sets.crafts.get(id)??[],id,elapsed,reduced);
 for(const ring of f.rings){const n=nodes.get(ring.id);if(n&&!this.sourceSprites?.has(n.id)&&!this.farmSprites?.has(n.id)&&(!agrar||n.id==='origin')){const p=this.boardPoint(project(n.lane,n.depth,this.portrait));parts.push(svg('circle',{cx:p.x,cy:p.y,r:16+ring.scale*35,opacity:ring.opacity,class:'impulse-ring'}))}}
 for(const [id,layer] of this.raidSprites??[]){const node=nodes.get(id);if(!visible(node))continue;const raid=raidFrame(node?.raid,id,plan,elapsed),key=JSON.stringify(raid);if(layer.dataset.raidFrame!==key){layer.dataset.raidFrame=key;layer.replaceChildren(raidUnitGlyphs(svg,raid));layer.parentNode?.setAttribute('aria-label',TYPES.kriegsfeld.name+' · '+raidLabel(raid))}}
 for(const dot of f.dots){
  if(agrar){if(dot.resource==='Wasser')continue;const sprite=this.waterChannels.get(dot.id)?.sprite;if(!sprite?.geo.length)continue;const path={getTotalLength:()=>sprite.geo.length,getPointAtLength:at=>channelPoint(sprite.geo,at)};const p=transportPosition(path,dot.t,dot.reverse,isSoldier(dot.resource)?26:19);cargo(dot.resource,p.x,p.y,isSoldier(dot.resource)?1.35:1);}
  else{const path=paths.get(dot.id);if(!path)continue;if(dot.resource!=='Wasser'){const p=transportPosition(path,dot.t,dot.reverse,isSoldier(dot.resource)?26:15);cargo(dot.resource,p.x,p.y,isSoldier(dot.resource)?1.35:1);}else{const p=path.getPointAtLength(path.getTotalLength()*dot.t);parts.push(svg('circle',{cx:p.x,cy:p.y,r:5,class:'impulse-dot resource-'+dot.resource}));}}
 }
 for(const transfer of plan.transfers??[]){const t=(elapsed-transfer.start)/(transfer.end-transfer.start);if(t<0||t>=1)continue;const a=nodes.get(transfer.from),b=nodes.get(transfer.to);if(!a||!b)continue;const q=this.boardPoint(project(a.lane,a.depth,this.portrait)),z=this.boardPoint(project(b.lane,b.depth,this.portrait));const u=reduced?.5:t;cargo(transfer.resource,q.x+(z.x-q.x)*u,q.y+(z.y-q.y)*u-Math.sin(Math.PI*u)*22);}
 for(const event of plan.rewards??[]){if(!event.festival)continue;const from=nodes.get(event.id);if(!from)continue;const age=elapsed-event.at-(gameSourceArt('dorffest').workDuration??2050);if(age<0||age>FESTIVAL_FLIGHT_MS)continue;const q=this.boardPoint(project(from.lane,from.depth,this.portrait)),u=reduced?1:age/FESTIVAL_FLIGHT_MS;for(const target of event.targets??[]){const to=nodes.get(target.id);if(!to)continue;const z=this.boardPoint(project(to.lane,to.depth,this.portrait));for(let i=0;i<2;i++){const t=reduced?1:Math.max(0,Math.min(1,u*(1+i*.12))),cx=q.x+(z.x-q.x)*t+(i-.5)*12*Math.sin(Math.PI*t),cy=q.y+(z.y-q.y)*t-(reduced?0:(25+i*10)*Math.sin(Math.PI*t));cargo('Münzen',cx,cy,.65)}}}
 for(const event of plan.rewards??[]){if(!event.nature)continue;const age=elapsed-event.at-(gameSourceArt('naturwunder').workDuration??2200)+200;if(age<0||age>850)continue;for(const target of event.targets??[]){const node=nodes.get(target.id);if(!node)continue;const q=this.boardPoint(project(node.lane,node.depth,this.portrait)),opacity=Math.min(1,age/120,(850-age)/180);parts.push(svg('text',{x:q.x,y:q.y-32-(reduced?0:age*.022),'text-anchor':'middle',fill:'#567958',stroke:'#f9f1dc','stroke-width':2,'paint-order':'stroke',opacity,'font-size':15,'font-weight':700,'pointer-events':'none'},'+1 '+target.resource))}}
 this.transientLayer.replaceChildren(...parts);this.transportPool.end();this.paintHudRewards(elapsed)
 }
}
