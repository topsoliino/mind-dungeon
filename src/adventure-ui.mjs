import {scenes} from './arena.mjs';
import {vista,pattern} from './atlas.mjs';
import {buildWorlds,pathStatus,worldPackOptions,BOSS_PHASES,bossDamage} from './learning/adventure.mjs';
import {BOSS_ORDER,worldTheme,pathX} from './learning/worlds.mjs';
import {icon,iconButton} from './icons.mjs';
import {folderPath} from './learning/organizer.mjs';
import {MAP_ROW,MAP_NODE_Y,WORLD_DECOR,pathPoint,travelSegment,markerStation} from './learning/map-layout.mjs';
import {WORLD_DETAILS,canRevealNext} from './learning/world-atmosphere.mjs';
import {atmosphereLayers,stageAtmosphere,mountMapMotion} from './world-atmosphere-ui.mjs';
const ART=['mist','shadow','swirl',...BOSS_ORDER.map(x=>x.id)];
export function bossArt(el,root,art){const img=el('img',null,'boss-art');img.alt='';img.src=new URL('assets/bosses/'+(ART.includes(art)?art:'mist')+'.svg',root).href;return img}
function palette(node,theme){node.dataset.world=theme.id;for(const [i,name] of ['--world-bg','--world-wash','--world-accent','--world-depth'].entries())node.style.setProperty(name,theme.colors[i])}
function dottedPath(el,stages,travel){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),height=Math.max(1,stages.length)*MAP_ROW;svg.setAttribute('viewBox','0 0 100 '+height);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('serpentine-line');for(let i=0;i<stages.length-1;i++){const {x,y}=pathPoint(i),{x:nx,y:ny}=pathPoint(i,1);const path=document.createElementNS(ns,'path');path.setAttribute('d','M '+x+' '+y+' C '+x+' '+(y+76)+' '+nx+' '+(ny-76)+' '+nx+' '+ny);path.setAttribute('vector-effect','non-scaling-stroke');if(stages[i].complete&&stages[i+1].unlocked)path.classList.add('traversed');if(travel?.from===i)path.classList.add('just-traversed');const road=path.cloneNode();road.setAttribute('class','trail-base');svg.append(road,path)}return svg}
function reduced(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
function pawlowOnMap({el,root,path,stages,travel,celebrate,run}){const target=markerStation(stages,run);if(target<0)return;const pos=pathPoint(target),marker=el('div',null,'map-pawlow'+(celebrate?' map-pawlow-celebrate':run?.status==='lost'?' map-pawlow-retry':''));marker.setAttribute('aria-hidden','true');if(stages[target].kind==='boss')marker.classList.add('at-boss');const img=el('img');img.alt='';img.src=new URL('assets/mascot/pawlow-'+(celebrate?'celebrate':run?.status==='lost'?'sad':'happy')+'.svg',root).href;marker.append(img);marker.style.left=pos.x+'%';marker.style.top=pos.y+'px';path.append(marker);

 requestAnimationFrame(()=>{if(!path.isConnected)return;const step=path.querySelectorAll('.map-step')[!reduced()&&travel?travel.from:target];step?.scrollIntoView({block:'center',behavior:'instant'});if(travel&&!reduced()&&typeof marker.animate==='function'){const frames=Array.from({length:25},(_,i)=>{const t=i/24,p=pathPoint(travel.from,t);return {left:p.x+'%',top:p.y+'px',offset:t}});const walk=marker.animate(frames,{duration:1100,easing:'ease-in-out'});img.classList.add('pawlow-walk');walk.onfinish=()=>{img.classList.remove('pawlow-walk');if(path.isConnected){path.querySelectorAll('.map-step')[target]?.scrollIntoView({block:'center',behavior:'smooth'});marker.classList.add('map-pawlow-arrive')}}}else if(celebrate)marker.classList.add('map-pawlow-arrive')})
}
export function checkpointTrail({el,root,run,animate=false}){const wrap=el('section',null,'checkpoint-trail'),row=el('div',null,'row spread');row.append(el('strong','Checkpoint'),el('small',run.correct+' richtig · '+(run.correct>=run.target?'Ziel erreicht':'Ziel '+run.target)));const rail=el('div',null,'checkpoint-rail');rail.setAttribute('role','progressbar');rail.setAttribute('aria-label','Beantwortete Karten im Checkpoint');rail.setAttribute('aria-valuemin','0');rail.setAttribute('aria-valuemax',String(run.keys.length));rail.setAttribute('aria-valuenow',String(run.index));const line=el('div',null,'checkpoint-line'),fill=el('span');const pct=100*Math.min(run.index,run.keys.length)/run.keys.length;fill.style.width=pct+'%';line.append(fill);rail.append(line);for(let i=0;i<=run.keys.length;i++){const dot=el('span',null,'checkpoint-dot'+(i<=run.index?' visited':''));dot.style.left=100*i/run.keys.length+'%';rail.append(dot)}const dog=el('img',null,'checkpoint-pawlow');dog.alt='';dog.src=new URL('assets/mascot/pawlow-happy.svg',root).href;dog.style.left=pct+'%';rail.append(dog);wrap.append(row,rail);if(animate&&run.index>0&&!reduced()&&typeof dog.animate==='function'){const prev=100*(run.index-1)/run.keys.length;dog.animate([{left:prev+'%'},{left:pct+'%'}],{duration:280,easing:'ease-out'});fill.animate([{width:prev+'%'},{width:pct+'%'}],{duration:280,easing:'ease-out'})}return wrap}
export function adventureMap({app,el,button,title,root,packs,cards,progress,selected,setSelected,begin,resume,abandon,changePack,arrivedStage=null,revealNext}){

 const worlds=buildWorlds(packs,cards,progress),current=progress.adventure?.active,finished=worlds.filter(w=>w.complete).length;
 const world=worlds.find(w=>String(w.index)===selected)??(['running','lost'].includes(current?.status)?worlds.find(w=>w.packId===current.packId):null)??worlds.find(w=>w.unlocked&&!w.complete)??worlds[worlds.length-1],theme=world.theme;
 const map=el('section',null,'world-map atlas');palette(map,theme);map.style.setProperty('--atlas-pattern',pattern(theme));
 const menu=el('dialog',null,'atlas-menu');menu.setAttribute('aria-label','Welten und Fragenpakete');
 const close=iconButton(button('',()=>menu.close()),'close','Schließen',{only:true});
 menu.append(close,el('h2','Deine Welten'));
 if(current?.status==='running'){const box=el('section',null,'panel hero');box.append(el('h2','Abenteuer fortsetzen'),el('p',current.title+' · '+(current.battleVersion===3?current.points+' / '+current.target+' Schritte · '+current.playerHp+' Herzen':current.battleVersion===2?'Phase '+current.phase+'/3 · '+current.playerHp+' LP':current.index+' / '+current.keys.length+' Fragen beantwortet')),button('Fortsetzen',resume,'primary'),button('Versuch abbrechen',abandon,'block'));menu.append(box)}
 const selector=el('div',null,'world-selector');selector.setAttribute('role','group');selector.setAttribute('aria-label','Weltenübersicht');for(const w of worlds){const b=button('',()=>setSelected(String(w.index)),'world-chip');palette(b,w.theme);b.setAttribute('aria-pressed',String(w.index===world.index));b.setAttribute('aria-label','Welt '+(w.index+1)+': '+w.theme.title+(w.complete?', abgeschlossen':w.unlocked?', verfügbar':', gesperrt'));b.append(bossArt(el,root,w.theme.id),el('span',(w.index+1)+' · '+w.theme.world),icon(w.complete?'check':w.unlocked?'cards':'lock'));selector.append(b)}menu.append(el('p',finished+' / 7 Bosse besiegt','world-total'),selector);

 menu.append(el('h3',theme.world),el('p',world.pack?.title??'Noch kein Fragenpaket zugewiesen'));
 const bar=el('div',null,'atlas-bar');
 const choose=button('',()=>menu.showModal(),'atlas-choose');
 choose.setAttribute('aria-label','Welten und Fragenpakete öffnen');choose.setAttribute('aria-haspopup','dialog');
 const text=el('span'),count=el('small','WELT '+(world.index+1)+' / 7');
 text.append(count,el('h1',theme.world));choose.append(bossArt(el,root,theme.id),text,el('span','⌄','atlas-chevron'));
 bar.append(choose);map.append(bar,menu);app.append(map);
 if(world.unlocked&&!world.complete){const options=worldPackOptions(packs,cards,progress,world.index),section=el('div',null,'world-pack-control');if(options.length){const toggle=iconButton(button('',()=>{form.hidden=!form.hidden;toggle.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)select.focus()},'block'),'refresh','Fragenpaket wechseln');toggle.setAttribute('aria-expanded','false');const form=el('div',null,'world-pack-form');form.hidden=true;const select=el('select');select.setAttribute('aria-label','Neues Fragenpaket');const placeholder=new Option('Paket auswählen …','');placeholder.disabled=true;placeholder.selected=true;select.append(placeholder);for(const option of options){select.append(new Option(folderPath(progress,option.pack.packId)+' / '+option.pack.title+(option.futureIndex>world.index?' · Welt '+(option.futureIndex+1):''),option.pack.packId))}const warning=el('p','Beim Wechsel beginnt diese Welt von vorne. Deine bisherigen Lernantworten, XP und Ampelbewertungen bleiben erhalten.','muted');const submit=button('Paket wechseln',()=>{const chosen=options.find(o=>o.pack.packId===select.value);if(!chosen)return;const swap=chosen.futureIndex>world.index?' Das bisherige Paket wird Welt '+(chosen.futureIndex+1)+' zugewiesen.':'';const running=current?.status==='running'?' Der pausierte Versuch wird beendet.':'';if(confirm('Fragenpaket wechseln? Du beginnst diese Welt von vorne.'+running+swap+' Deine Lerndaten bleiben erhalten.'))changePack(world.index,chosen.pack.packId)},'primary');submit.disabled=true;select.onchange=()=>{submit.disabled=!select.value};form.append(select,warning,submit);section.append(toggle,form)}else section.append(el('small',current?.status==='running'&&current.packId!==world.packId?'Beende zuerst den anderen laufenden Versuch.':'Für einen Paketwechsel benötigst du ein weiteres noch nicht abgeschlossenes Fragenpaket.','muted'));menu.append(section)}
 if(!world.pack){if(!world.unlocked)count.textContent='WELT '+(world.index+1)+' · GESPERRT';map.append(vista(el,theme,'tower'),el('h2',theme.title,'world-message'),el('p',!world.unlocked?'Schließe zuerst Welt '+world.index+' ab.':world.packId?'Importiere das zugewiesene Paket erneut, um weiterzuspielen.':'Importiere weitere Fragenpakete unter Karten, um diese Welt zu füllen.','world-message'));map.append(button('Welten anzeigen',()=>menu.showModal(),'primary'));window.scrollTo(0,0);return}
 const stages=pathStatus(world.stages,progress,world.unlocked),done=stages.filter(s=>s.complete).length;count.textContent='WELT '+(world.index+1)+'  ·  '+(world.unlocked?done+' / '+stages.length+' ETAPPEN':'GESPERRT');
 const meter=el('div',null,'atlas-meter'),fill=el('span');fill.style.width=(stages.length?100*done/stages.length:0)+'%';meter.append(fill);bar.append(meter);
 if(!world.unlocked)map.append(el('p','Schließe zuerst Welt '+world.index+' ab.','world-message'));
 if(current?.status==='running'&&current.packId!==world.packId)bar.append(button('Fortsetzen',resume,'atlas-resume'));
 const overview=el('details',null,'atlas-overview');
 overview.append(el('summary','Alle Etappen anzeigen'));
 const list=el('ol');
 for(const stage of stages){
  const item=el('li'),status=stage.complete?'Geschafft':stage.unlocked?'Offen':'Gesperrt';
  item.append(el('strong',stage.title),el('small',status+' · '+stage.keys.length+' Karten'+(stage.chapter?' · '+stage.chapter:'')));
  list.append(item);
 }
 overview.append(list);menu.append(overview);
 const path=el('div',null,'serpentine');const atStation=current&&['lost','running'].includes(current.status)&&stages.some(s=>s.id===current.stageId&&s.unlocked)?current:null,failed=atStation?.status==='lost';const travel=failed?null:travelSegment(stages,arrivedStage),celebrate=!failed&&!!arrivedStage&&world.complete&&stages.at(-1)?.id===arrivedStage;path.append(dottedPath(el,stages,travel));const plan=atmosphereLayers({el,root,path,stages,theme,button});const activeStage=atStation?stages[markerStation(stages,atStation)]:stages.find(s=>s.unlocked&&!s.complete);if(activeStage&&current?.status!=='running'){const jump=iconButton(button('',()=>{const node=path.querySelector('.map-node.next');node?.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'});node?.focus({preventScroll:true})},'block'),'adventure',failed?'Zur letzten Etappe':'Zur aktuellen Station',{only:true});bar.append(jump)}
 for(const [i,s] of stages.entries()){const row=el('div',null,'map-step');
 const side=pathX(i)<50?'right':'left';row.dataset.side=side;
 const gate=plan.landmarks.find(g=>g.row===i);
 if(s.kind!=='boss'&&!plan.encounters.some(e=>e.row===i)&&(i<45||gate||i%Math.ceil(stages.length/20)===0||activeStage===s)){

  const prop=WORLD_DECOR[theme.id][(i-1+5)%5],img=el('img',null,'world-prop-art motion-'+prop.motion);
  img.alt='';img.loading='lazy';img.src=new URL('assets/worlds/'+theme.id+'/'+prop.id+'.svg',root).href;
  const scene=vista(el,theme,i%6===0?'tower':gate?gate.kind:'prop',img);
  if(gate&&i%6!==0&&s!==activeStage)scene.append(el('span',gate.label,'atlas-sign'));row.append(scene);
 }
row.style.setProperty('--node-x',pathX(i)+'%');stageAtmosphere(el,row,s,i,stages,arrivedStage);
 const node=button('',()=>current?.status==='running'?resume():begin(s,worlds),'map-node '+(s.complete?'complete':s.unlocked?'open':'locked')+(s.kind==='boss'?' boss':'')+(s.id===activeStage?.id?' next':''));
 const here=s.id===activeStage?.id,paused=current?.status==='running';
 node.disabled=!s.unlocked||(paused&&!here);
 if(here)node.setAttribute('aria-current','step');
node.setAttribute('aria-label',s.title+' · '+(s.complete?'Wiederholen':s.unlocked?'Starten':'Gesperrt'));if(s.kind==='boss')node.append(bossArt(el,root,theme.id));
 else if(s.complete&&!here)node.append(icon('check'));
 else if(here)node.append(el('span',null,'atlas-play'));
 else node.append(el('span',String(i+1)));
 if(!s.unlocked||s.kind==='boss'&&s.complete)node.append(icon(s.complete?'check':'lock'));
 const label=el('div',null,'map-label');
 if(s.complete&&arrivedStage===s.id&&!failed){
   const burst=el('span',null,'atlas-burst');burst.setAttribute('aria-hidden','true');
   for(let j=0;j<10;j++){const spark=el('i');spark.style.setProperty('--angle',36*j+'deg');burst.append(spark)}
   node.append(burst);
 }
 if(here&&!node.disabled){
  row.classList.add('current-step');if(s.title.length>25)row.classList.add('long-title');
  const action=paused?'Fortsetzen':failed?'Erneut versuchen':s.kind==='boss'?'Bosskampf starten':'Starten';
  node.setAttribute('aria-label',action+' · '+s.title+' · '+s.keys.length+' Karten');
  label.append(button(action,node.onclick,'atlas-start'));
 }
 label.append(el('strong',s.title));label.title=[s.chapter,s.title].filter(Boolean).join(' · ');
 if(s.kind==='boss'){row.classList.add('is-boss');const a=scenes[theme.id];label.querySelector('strong').append(el('span',' · '+a.sign+' '+['Strom speichern','Gefäße füllen','Feld umlenken','Licht tanken','Perlen nutzen','Schutz wechseln','Steine drehen'][world.index]))}
 row.append(node,label);path.append(row)}
 pawlowOnMap({el,root,path,stages,travel,celebrate,run:atStation});map.append(path);const footer=el('div',null,'world-footer');footer.append(el('strong',world.complete?'Welt abgeschlossen!':theme.title),el('p',world.complete?(world.index===6?'Alle sieben Bosse besiegt.':'Die nächste Welt ist freigeschaltet.'):'Schließe alle Checkpoints ab und besiege den Boss.'));if(world.complete){footer.append(el('p','Erinnerungsstück: '+WORLD_DETAILS[theme.id].artifact,'world-reward'));if(canRevealNext(worlds,world.index))footer.append(button('Nächste Welt entdecken',()=>revealNext(worlds,world.index),'primary'))}map.append(footer);if(!world.unlocked)window.scrollTo(0,0);return mountMapMotion(path);
}
export function battleHUD({el,root,run,preview,phaseIntro=false}){
 const hud=el('section',null,'battle-hud'),phased=run.battleVersion===2,next=preview??run,transition=phased&&next.phase>run.phase,hit=preview&&preview.correct>run.correct;
 if(run.theme||BOSS_ORDER.some(t=>t.id===run.art))palette(hud,worldTheme(run.theme??run.art));
 if(phased){hud.classList.add('phased-battle');hud.dataset.phase=String(run.phase);if(phaseIntro)hud.classList.add('phase-enter');const rail=el('div',null,'boss-phase-rail');rail.setAttribute('aria-label','Bossphase '+run.phase+' von 3');for(let i=1;i<=3;i++){const node=el('span',i<run.phase||run.status==='won'?'✓':String(i),'boss-phase-node'+(i<run.phase||run.status==='won'?' cleared':i===run.phase?' current':''));rail.append(node)}const text=el('div',null,'boss-phase-title');text.append(el('small','PHASE '+run.phase+' / 3'),el('strong',BOSS_PHASES[run.phase-1].title));hud.append(rail,text)}
 const core=el('div',null,'battle-core'),heading=el('div',null,'battle-heading');heading.append(bossArt(el,root,run.art),el('strong',run.title));core.append(heading);const bars=el('div',null,'battle-bars');
 for(const [label,hp,max,cls] of [['Du',next.playerHp,run.playerMax,'player'],['Boss',transition?0:next.bossHp,run.bossMax,'enemy']]){const n=el('div',null,'battle-meter '+cls),head=el('div',null,'row spread');head.append(el('small',label),el('strong',hp+'/'+max+' LP'));const bar=el('div',null,'battle-bar'),fill=el('span');fill.style.width=100*hp/max+'%';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',label+' Lebenspunkte');bar.setAttribute('aria-valuenow',String(hp));bar.setAttribute('aria-valuemax',String(max));bar.setAttribute('aria-valuemin','0');bar.append(fill);n.append(head,bar);bars.append(n)}core.append(bars);hud.append(core);
 if(phased&&run.status==='running'){const message=transition?'Phasensieg! Als Nächstes: '+BOSS_PHASES[next.phase-1].title:next.status==='won'?'Alle Phasen bezwungen!':next.status==='lost'?'Pawlow zieht sich zurück.':preview&&!hit?'Die Fehlerkarte kehrt zurück.':BOSS_PHASES[run.phase-1].subtitle;const note=el('p',message,'boss-phase-note'+(transition?' phase-cleared':''));note.setAttribute('aria-live','polite');hud.append(note)}
 if(preview){hud.classList.add(hit?'hit':'hurt');if(transition)hud.classList.add('phase-break');const flash=el('span',null,'battle-impact '+(hit?'good':'bad'));flash.setAttribute('aria-hidden','true');flash.textContent='−'+(hit?1:run.playerHp-next.playerHp)+' LP';(hit?heading:bars).append(flash);const meter=bars.querySelector(hit?'.enemy .battle-bar span':'.player .battle-bar span'),from=hit?run.bossHp/run.bossMax:run.playerHp/run.playerMax,to=hit?(transition?0:next.bossHp/run.bossMax):next.playerHp/run.playerMax;if(!reduced()&&meter?.animate)meter.animate([{width:100*from+'%'},{width:100*to+'%'}],{duration:350,easing:'ease-out'})}return hud
}
