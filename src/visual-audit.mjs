import {INITIAL_AUDIT_REVIEWS} from './visual-audit-initial.mjs?v=1';
import {TYPES} from './guild-model.mjs?v=138';
import {gameSourceArt,gameFarmArt,createGameSource,createGameFarm,gameFocusDuration,updateGameFocus} from './entity-art.mjs?v=148';
import {BOARD_ART,boardArtLayout} from './board-camera.mjs?v=149';
import {createToolScene} from './tool-scenes.mjs?v=145';
import {raidUnitGlyphs} from './resource-icons.mjs?v=144';
import {AUDIT_DIMENSIONS,AUDIT_DECISIONS,auditEntries,normalizeReview,reviewComplete,matchesAuditFilter} from './visual-audit-model.mjs?v=1';

const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',KEY='memento.visual-audit.v1';
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function dom(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const entries=auditEntries(),gallery=$('audit-gallery'),dialog=$('audit-dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let reviews={},storageIssue=false,selected=null,detail=null,animation=0;
for(const e of entries)reviews[e.type]=normalizeReview(INITIAL_AUDIT_REVIEWS[e.type]);
try{const raw=JSON.parse(localStorage.getItem(KEY)??'{}');for(const e of entries)if(Object.hasOwn(raw??{},e.type))reviews[e.type]=normalizeReview(raw[e.type]);}catch{storageIssue=true}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(reviews));storageIssue=false}catch{storageIssue=true}}
function stop(){cancelAnimationFrame(animation);animation=0}
function renderArt(entry,scale='board'){
 const stage=svg('svg',{viewBox:scale==='width'?'-90 -118 180 180':'-75 -75 150 150',role:'img','aria-label':entry.name});
 const group=svg('g');stage.append(group);
 const source=gameSourceArt(entry.type,1),farm=gameFarmArt(entry.type),art=source??farm;
 const layout=art?(scale==='width'?{width:BOARD_ART.width,bottom:BOARD_ART.bottom}:boardArtLayout(art)):{width:72,bottom:36};
 let sprite=null;
 if(source){sprite=createGameSource(svg,source,{...layout,gateOpen:false});group.append(sprite.g);if(entry.type==='kupfermine'){const cover=createToolScene(svg,entry.type,layout);if(cover)group.append(cover)}}
 else if(farm){sprite=createGameFarm(svg,entry.type,layout);group.append(sprite.g)}
 else {
  const spec=TYPES[entry.type];group.append(svg('rect',{x:-36,y:-36,width:72,height:72,rx:8,class:'node-body'}));
  if(entry.type==='kriegsfeld')group.append(raidUnitGlyphs(svg,{enemy:'Kampfzwerg',defense:2,stationed:{}}));
  else if(entry.type==='urquelle'||spec.resource)group.append(svg('circle',{r:23,class:'node-ring'}),svg('circle',{r:12,class:'origin-core'}));
  else if(spec.recipe)group.append(svg('path',{d:'M0 -20V22 M-22 -8H22 M-22 -8L-31 10H-13Z M22 -8L13 10H31Z M-13 22H13',class:'node-icon'}));
  else for(let i=0;i<3;i++)group.append(svg('rect',{x:-23,y:-22+i*16,width:46,height:12,rx:2,class:'drawer'}));
 }
 stage.append(svg('path',{d:'M-70 '+layout.bottom+'H70 M0 '+(layout.bottom-6)+'v12',stroke:'#92734b','stroke-width':'.7','stroke-dasharray':'3 3',fill:'none',class:'audit-guide'}));
 return {stage,sprite};
}
function status(e){const r=normalizeReview(reviews[e.type]);return [!e.illustrated?'Keine eigene Illustration':'',AUDIT_DECISIONS[r.decision]??(reviewComplete(r)?'Bewertet':'')].filter(Boolean).join(' · ')}
function renderGallery(){
 gallery.dataset.bg=$('audit-bg').value;gallery.dataset.scale=$('audit-scale').value;
 gallery.classList.toggle('hide-labels',!$('audit-labels').checked);gallery.classList.toggle('show-guides',$('audit-guides').checked);
 const scale=$('audit-scale').value,filter=$('audit-filter').value,list=entries.filter(e=>matchesAuditFilter(e,reviews[e.type],filter));
 const frag=document.createDocumentFragment();
 for(const entry of list){const card=dom('button',null,'audit-card');card.type='button';card.dataset.type=entry.type;card.setAttribute('aria-label',entry.name+' bewerten');card.title=entry.name;
  try{card.append(renderArt(entry,scale).stage)}catch(error){card.append(dom('span','Rendererfehler','audit-hint'));console.error(entry.type,error)}
  card.append(dom('span',entry.name,'audit-name'),dom('span',status(entry),'audit-state'));card.onclick=()=>openReview(entry);frag.append(card);
 }
 if(!list.length)frag.append(dom('p','Keine Entitäten in diesem Filter.','audit-blank'));
 gallery.replaceChildren(frag);
 const done=entries.filter(e=>reviewComplete(reviews[e.type])).length,refs=entries.filter(e=>normalizeReview(reviews[e.type]).decision==='reference').length,missing=entries.filter(e=>!e.illustrated).length;
 $('audit-summary').textContent=entries.length+' Spielentitäten · '+list.length+' sichtbar · '+done+' vollständig bewertet · '+refs+' Referenzkandidaten · '+missing+' ohne eigene Illustration'+(storageIssue?' · Lokales Speichern nicht verfügbar – bitte exportieren.':'');
}
for(const [key,label] of AUDIT_DIMENSIONS){const field=dom('label',label),select=dom('select');select.id='audit-score-'+key;for(const [value,name] of [['','Unbewertet'],['1','1 · Stilbruch'],['2','2 · Korrekturbedarf'],['3','3 · Weitgehend passend'],['4','4 · Sehr stimmig']]){const opt=dom('option',name);opt.value=value;select.append(opt)}field.htmlFor=select.id;field.append(select);$('audit-ratings').append(field)}
function openReview(entry){
 stop();selected=entry;const r=normalizeReview(reviews[entry.type]);$('audit-title').textContent=entry.name;
 const host=$('audit-detail');host.dataset.bg=$('audit-bg').value;host.replaceChildren();
 try{detail=renderArt(entry,'board');host.append(detail.stage)}catch(error){detail=null;host.append(dom('p','Rendererfehler'));console.error(entry.type,error)}
 const paths=detail?[...new Set([...detail.stage.querySelectorAll('image[href]')].map(n=>n.getAttribute('href').split('/').pop().split('?')[0]))]:[];
 $('audit-meta').textContent=paths.length?'Aktive Bildebenen: '+paths.join(', '):'Keine eigene Illustrationsdatei; Darstellung über Spiel-Symbole.';
 $('audit-play').disabled=!detail?.sprite||entry.type==='ruine';
 for(const [key] of AUDIT_DIMENSIONS)$('audit-score-'+key).value=r.scores[key]??'';
 $('audit-decision').value=r.decision;$('audit-notes').value=r.notes;dialog.showModal();
}
$('audit-play').onclick=()=>{
 if(!detail?.sprite||!selected)return;stop();const sprite=detail.sprite,duration=gameFocusDuration(sprite),node={id:'audit',type:selected.type,stock:{Holz:1},gateOpen:false};
 if(!duration)return;if(reduced.matches){updateGameFocus(sprite,node,duration/2,duration,true);return}
 const start=performance.now();const tick=now=>{if(!dialog.open)return;const elapsed=Math.min(duration,now-start);updateGameFocus(sprite,node,elapsed,duration,false);if(elapsed<duration)animation=requestAnimationFrame(tick)};animation=requestAnimationFrame(tick);
};
$('audit-form').onsubmit=e=>{e.preventDefault();if(!selected)return;const scores=Object.fromEntries(AUDIT_DIMENSIONS.map(([key])=>[key,Number($('audit-score-'+key).value)]));reviews[selected.type]=normalizeReview({scores,decision:$('audit-decision').value,notes:$('audit-notes').value});persist();dialog.close();renderGallery()};
$('audit-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stop();detail=null;selected=null});
for(const id of ['audit-bg','audit-scale','audit-filter','audit-labels','audit-guides'])$(id).addEventListener('change',renderGallery);
$('audit-export').onclick=()=>{const data={schema:1,level:1,dimensions:Object.fromEntries(AUDIT_DIMENSIONS),entries:entries.map(e=>({type:e.type,name:e.name,illustrated:e.illustrated,file:e.art?.file??null,...normalizeReview(reviews[e.type])}))};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=dom('a');a.href=url;a.download='memento-visual-audit.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
renderGallery();
