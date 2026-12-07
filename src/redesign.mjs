import {auditEntries} from './visual-audit-model.mjs?v=1';
import {gameSourceArt,gameFarmArt,createGameSource,createGameFarm} from './entity-art.mjs?v=148';
import {boardArtLayout,BOARD_ART} from './board-camera.mjs?v=149';
import {createToolScene} from './tool-scenes.mjs?v=145';
import {redesignEntries,GROUPS,candidateLayout,normalizeDecision,matchesFilter} from './redesign-model.mjs?v=1';
const NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id),KEY='memento.redesign-review.v1';
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function dom(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const entries=redesignEntries(auditEntries());let reviews={};
try{const raw=JSON.parse(localStorage.getItem(KEY)??'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))reviews=raw}catch{$('redesign-storage').textContent='Lokale Bewertungen konnten nicht geladen werden.'}
function save(){try{localStorage.setItem(KEY,JSON.stringify(reviews));$('redesign-storage').textContent='Lokale Stilbewertung gespeichert.'}catch{$('redesign-storage').textContent='Lokale Speicherung nicht verfügbar.'}}
function imageUrl(path){return new URL('../assets/memento/agrar/'+path,import.meta.url).href}
function original(type,focus){
 const a=gameSourceArt(type,1),f=gameFarmArt(type),art=a??f,g=svg('g');
 if(art){const layout=focus?{width:Math.min(190,190*(art.width??1)/(art.height??1)),bottom:85}:boardArtLayout(art),sprite=a?createGameSource(svg,a,{...layout,gateOpen:false,focus}):createGameFarm(svg,type,layout);g.append(sprite.g);if(type==='kupfermine'){const cover=createToolScene(svg,type,layout);if(cover)g.append(cover)}}
 return g;
}
function candidate(c,focus){
 const p=focus?candidateLayout(c,85,190,190):candidateLayout(c,BOARD_ART.bottom,BOARD_ART.width,BOARD_ART.maxHeight);
 return svg('image',{href:imageUrl(c.path),...p,preserveAspectRatio:'xMidYMid meet'});
}
function thumb(e,isNew){
 const host=dom('div',null,'redesign-thumb');host.dataset.bg=$('redesign-bg').value;
 if(isNew&&!e.candidate){host.append(dom('span',e.group==='reference'?'Referenz bleibt erhalten':'Einzelentwurf ausstehend','redesign-empty'));return host}
 if(!isNew&&!e.illustrated){host.append(dom('span','Keine eigene Umgebungsillustration','redesign-empty'));return host}
 const focus=$('redesign-scale').value==='focus',view=focus?'-110 -110 220 220':'-75 -75 150 150',s=svg('svg',{viewBox:view,role:'img','aria-label':e.name+(isNew?' – Kandidat':' – Spielgrafik')});
 try{s.append(isNew?candidate(e.candidate,focus):original(e.type,focus))}catch(err){host.append(dom('span','Rendererfehler','redesign-empty'));console.error(e.type,err);return host}
 if($('redesign-anchor').checked){const bottom=focus?85:BOARD_ART.bottom;s.append(svg('path',{d:'M-70 '+bottom+'H70 M0 '+(bottom-5)+'v10',stroke:'#9d783f','stroke-width':.8,'stroke-dasharray':'4 3',fill:'none'}))}
 host.append(s);return host;
}
function render(){
 const candidates=entries.filter(e=>e.candidate),planned=entries.filter(e=>e.group!=='reference'),approved=candidates.filter(e=>normalizeDecision(reviews[e.type]?.decision)==='approved');
 $('redesign-summary').textContent=candidates.length+' von '+planned.length+' geplanten Einzelrevisionen vorliegend · '+approved.length+' lokal stilistisch freigegeben · '+entries.filter(e=>e.group==='reference').length+' Referenzen';
 const frag=document.createDocumentFragment(),filter=$('redesign-filter').value;
 for(const e of entries.filter(e=>matchesFilter(e,filter))){
  const card=dom('article',null,'redesign-card');card.dataset.type=e.type;card.append(dom('div',GROUPS[e.group]??e.group,'eyebrow'),dom('h3',e.name));
  card.append(dom('div',e.candidate?'Einzelentwurf V'+e.candidate.version+' · nicht im Spiel':e.group==='reference'?'Bestehende Stilreferenz':'Offen · kein neuer Einzelmaster','redesign-status'));
  const pair=dom('div',null,'redesign-pair');for(const isNew of [false,true]){const fig=dom('figure');fig.append(thumb(e,isNew),dom('figcaption',isNew?'Neuer Kandidat':'Aktuelle Spielgrafik'));pair.append(fig)}card.append(pair);
  card.append(dom('p',e.brief,'redesign-brief'));
  if(e.candidate){const c=e.candidate,link=dom('a','HD-Kandidat in Originalgröße öffnen');link.href=imageUrl(c.path);link.target='_blank';link.rel='noopener';card.append(dom('p',c.width+' × '+c.height+' px · '+(c.alpha?'Alpha vorhanden':'Alpha offen')+' · '+c.notes,'redesign-meta'),link);
   const form=dom('form',null,'redesign-review'),label=dom('label','Stilbewertung (lokal)'),select=dom('select');for(const [v,t] of [['open','Offen'],['approved','Stilistisch freigegeben'],['revise','Weiter überarbeiten']]){const o=dom('option',t);o.value=v;select.append(o)}select.value=normalizeDecision(reviews[e.type]?.decision);label.append(select);const noteLabel=dom('label','Notizen'),notes=dom('textarea');notes.rows=2;notes.value=typeof reviews[e.type]?.notes==='string'?reviews[e.type].notes:'';noteLabel.append(notes);const button=dom('button','Stilbewertung speichern');button.type='submit';form.append(label,noteLabel,button);form.onsubmit=event=>{event.preventDefault();reviews[e.type]={decision:normalizeDecision(select.value),notes:notes.value};save();render()};card.append(form)
  }frag.append(card);
 }
 if(!frag.childNodes.length)frag.append(dom('p','Keine Entität in diesem Filter.'));$('redesign-list').replaceChildren(frag);
}
for(const id of ['redesign-filter','redesign-bg','redesign-scale','redesign-anchor'])$(id).addEventListener('change',render);
render();
