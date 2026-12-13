import {addSky} from './atlas-sky.mjs';
import {WORLD_DETAILS,atmospherePlan,earnedArtifacts,bossAtmosphere,canRevealNext} from './learning/world-atmosphere.mjs';
import {BOSS_ORDER,pathX} from './learning/worlds.mjs';
import {MAP_ROW} from './learning/map-layout.mjs';
import {COMPANIONS} from './learning/companions.mjs';
const asset=(root,path)=>new URL(path,root).href;
function image(el,root,path,cls=''){const n=el('img',null,cls);n.src=asset(root,path);n.alt='';n.decoding='async';return n}
export function atmosphereLayers({el,root,path,stages,theme,button}){const plan=atmospherePlan(stages,theme.id),detail=WORLD_DETAILS[theme.id];if(!detail)return;
 const depth=el('div',null,'map-depth');depth.setAttribute('aria-hidden','true');depth.append(el('div',null,'depth-far'));addSky(el,depth,theme.id,stages.length*MAP_ROW+93);path.append(depth);
 for(const encounter of plan.encounters){const row=encounter.row,side=pathX(row)<=50?'right':'left',id=encounter.id,n=el('div',null,'map-encounter '+side);n.style.top=(row*MAP_ROW+18)+'px';const message=el('div',null,'encounter-message');message.hidden=true;message.append(el('strong',COMPANIONS[id].name),el('p',id==='loewi'?detail.encounter:COMPANIONS.pingpong.tips[(row+theme.id.length)%COMPANIONS.pingpong.tips.length]));const b=button('',()=>{const open=message.hidden;for(const old of path.querySelectorAll('.encounter-message'))old.hidden=true;for(const old of path.querySelectorAll('.encounter-trigger'))old.setAttribute('aria-expanded','false');message.hidden=!open;b.setAttribute('aria-expanded',String(open))},'encounter-trigger');b.setAttribute('aria-label','Mit '+COMPANIONS[id].name+' sprechen');b.setAttribute('aria-expanded','false');b.append(image(el,root,'assets/mascot/'+id+'-happy.svg'),el('span','…'));n.append(b,message);path.append(n)}
 return plan;
}
export function stageAtmosphere(el,row,stage,index,stages,arrivedStage){row.classList.add(stage.complete?'restored':stage.unlocked?'discovered':'unexplored',bossAtmosphere(stages,index));if(stage.complete){const light=el('span','✦','restoration-light');light.setAttribute('aria-hidden','true');row.append(light)}if(index>0&&stage.unlocked&&!stage.complete&&stages[index-1].id===arrivedStage)row.classList.add('fog-reveal');if(stage.kind==='boss'&&!stage.complete){const aura=el('span',null,'boss-omen');aura.setAttribute('aria-hidden','true');row.append(aura)}}
export function mountMapMotion(path,{win=window}={}){
 const media=win.matchMedia('(prefers-reduced-motion: reduce)');
 const changed=()=>path.classList.toggle('motion-enabled',!media.matches);
 changed();
 // Native scrolling moves all scenery together. Only visible sprites need animation.
 let observer;
 if(typeof win.IntersectionObserver==='function'){
  observer=new win.IntersectionObserver(entries=>{
   for(const e of entries)e.target.classList.toggle('in-view',e.isIntersecting);
  },{rootMargin:'90px'});
  for(const n of path.querySelectorAll('.cloud-drift,.world-prop,.map-pawlow,.boss-omen'))observer.observe(n);
 }else path.classList.add('static-props');
 media.addEventListener?.('change',changed);
 return ()=>{observer?.disconnect();media.removeEventListener?.('change',changed)};
}
export function artifactCollection({el,root,progress}){const earned=earnedArtifacts(progress),box=el('details',null,'panel artifact-collection');box.append(el('summary','Erinnerungsstücke · '+earned.length+' / 7'));const grid=el('div',null,'artifact-grid');for(const theme of BOSS_ORDER){const detail=WORLD_DETAILS[theme.id],unlocked=earned.includes(theme.id),item=el('div',null,'artifact-item'+(unlocked?' earned':' locked'));item.append(image(el,root,'assets/worlds/'+theme.id+'/'+detail.prop+'.svg'),el('strong',unlocked?detail.artifact:'???'),el('small',unlocked?theme.title:'Boss noch nicht besiegt'));grid.append(item)}box.append(grid,el('p','Ein Erinnerungsstück pro besiegtem Weltboss.','muted'));return box}
export function worldReveal({el,button,root,worlds,index,onContinue}){if(!canRevealNext(worlds,index))return null;const t=worlds[index+1].theme,detail=WORLD_DETAILS[t.id],scene=el('section',null,'world-reveal');scene.setAttribute('aria-label','Neue Welt');for(const [i,name] of ['--world-bg','--world-wash','--world-accent','--world-depth'].entries())scene.style.setProperty(name,t.colors[i]);const top=button('Überspringen',onContinue,'spotlight-skip'),stage=el('div',null,'world-reveal-stage');stage.append(el('div',null,'reveal-portal'),image(el,root,'assets/bosses/'+t.id+'.svg','reveal-art'));const heading=el('h1',t.world);heading.tabIndex=-1;scene.append(top,el('small','WELT '+(index+2)+' · FREIGESCHALTET'),stage,heading,el('p',detail.intro),button('Welt betreten',onContinue,'primary'));return scene}
