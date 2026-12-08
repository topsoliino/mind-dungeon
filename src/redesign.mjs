import {auditEntries} from './visual-audit-model.mjs?v=1';
import {gameSourceArt,gameFarmArt,createGameSource,createGameFarm} from './entity-art.mjs?v=155';
import {boardArtLayout,BOARD_ART} from './board-camera.mjs?v=149';
import {createToolScene,setToolPainting} from './tool-scenes.mjs?v=155';
import {redesignEntries,GROUPS,candidateLayout,normalizeDecision,matchesFilter,NATURE_PHASE,REDESIGN_PENDING,candidatePath,readyPair,requiredCandidatePaths} from './redesign-model.mjs?v=155';
const NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id),KEY='memento.redesign-review.v1';
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function dom(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const audit=auditEntries(),available={};let entries=redesignEntries(audit),reviews={};
try{const raw=JSON.parse(localStorage.getItem(KEY)??'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))reviews=raw}catch{$('redesign-storage').textContent='Lokale Bewertungen konnten nicht geladen werden.'}
function save(){try{localStorage.setItem(KEY,JSON.stringify(reviews));$('redesign-storage').textContent='Lokale Stilbewertung gespeichert.'}catch{$('redesign-storage').textContent='Lokale Speicherung nicht verfügbar.'}}
function imageUrl(path){return new URL('../assets/memento/agrar/'+path,import.meta.url).href}
function original(type,focus,tool=false){
 const a=gameSourceArt(type,1,{legacyOnly:true}),f=gameFarmArt(type),art=a??f,g=svg('g');
 if(art){const layout=focus?{width:Math.min(190,190*(art.width??1)/(art.height??1)),bottom:85}:boardArtLayout(art),sprite=a?createGameSource(svg,a,{...layout,gateOpen:false,focus}):createGameFarm(svg,type,layout);g.append(sprite.g);if(type==='kupfermine'){const cover=createToolScene(svg,type,{...layout,present:tool,legacyOnly:true});if(cover)g.append(cover)}else if(tool)setToolPainting(g,type,true)}
 return g;
}
function candidate(c,focus,mode='base'){
 const p=focus?candidateLayout(c,85,190,190):candidateLayout(c,BOARD_ART.bottom,BOARD_ART.width,BOARD_ART.maxHeight);
 return svg('image',{href:imageUrl(candidatePath(c,mode)),...p,preserveAspectRatio:'xMidYMid meet'});
}
// Temporary local previews never enter the committed candidate registry or local approvals.
const localPreviews=new Map(),localModes=new Map(),partialTools=new Set();
function modeFor(type){return localModes.get(type)??(partialTools.has(type)?'tool':'base')}
function localKey(type,mode){return type+':'+mode}
async function loadLocal(file){
 if(!file||!['image/png','image/webp'].includes(file.type))throw Error('Bitte PNG oder WebP wählen.');
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width<1024||bitmap.width*bitmap.height>16000000)throw Error('Mindestens 1024 px native Bildbreite, höchstens 16 Megapixel.');
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
  const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let minX=canvas.width,maxX=-1,maxY=-1,hasClear=false;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const alpha=a[(y*canvas.width+x)*4+3];
   if(alpha===0)hasClear=true;
   if(alpha>=32){minX=Math.min(minX,x);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
  }
  if(!hasClear||maxX-minX+1<1024)throw Error('Transparenter Außenbereich und mindestens 1024 px sichtbare Motivbreite erforderlich.');
  return {url:URL.createObjectURL(file),width:bitmap.width,height:bitmap.height,foot:(maxY+1)/bitmap.height,alpha:true,name:file.name};
 }finally{bitmap.close()}
}
function localControls(e){
 const phase=NATURE_PHASE[e.type],host=dom('div',null,'redesign-review');
 host.append(dom('p',phase.brief,'redesign-meta'));
 const mode=modeFor(e.type);
 if(phase.tool){
  const label=dom('label','Werkzeugzustand (Vorschau)'),select=dom('select');
  for(const [v,t] of [['base','Ohne Fund'],['tool','Mit '+phase.tool]]){const o=dom('option',t);o.value=v;select.append(o)}
  select.value=mode;select.onchange=()=>{localModes.set(e.type,select.value);render()};label.append(select);host.append(label);
 }
 const label=dom('label','Lokalen HD-Entwurf prüfen (nur dieser Tab)'),input=dom('input');input.type='file';input.accept='image/png,image/webp';label.append(input);host.append(label);
 const key=localKey(e.type,mode),current=localPreviews.get(key),status=dom('p',current?current.name+' · '+current.width+' × '+current.height+' px · nur lokal, nicht auf GitHub':'Kein lokaler Entwurf geladen.','redesign-meta');status.setAttribute('role','status');host.append(status);
 input.onchange=async()=>{try{const p=await loadLocal(input.files[0]);const old=localPreviews.get(key);if(old)URL.revokeObjectURL(old.url);localPreviews.set(key,p);render()}catch(err){status.textContent=err.message}};
 if(current){const clear=dom('button','Lokalen Entwurf entfernen');clear.type='button';clear.onclick=()=>{URL.revokeObjectURL(current.url);localPreviews.delete(key);render()};host.append(clear)}
 return host;
}
function thumb(e,isNew){
 const host=dom('div',null,'redesign-thumb');host.dataset.bg=$('redesign-bg').value;
 const mode=modeFor(e.type),local=localPreviews.get(localKey(e.type,mode)),preview=e.candidate??(mode==='tool'&&partialTools.has(e.type)?REDESIGN_PENDING[e.type]:null);
 if(isNew&&(!preview||!candidatePath(preview,mode))&&!local){host.append(dom('span',Object.hasOwn(NATURE_PHASE,e.type)?'HD-Einzelentwurf ausstehend':e.group==='reference'?'Referenz bleibt erhalten':'Einzelentwurf ausstehend','redesign-empty'));return host}
 if(!isNew&&!e.illustrated){host.append(dom('span','Keine eigene Umgebungsillustration','redesign-empty'));return host}
 const focus=$('redesign-scale').value==='focus',view=focus?'-110 -110 220 220':'-75 -75 150 150',s=svg('svg',{viewBox:view,role:'img','aria-label':e.name+(isNew?' – Kandidat':' – Spielgrafik')});
 try{s.append(isNew?(local?svg('image',{href:local.url,...(focus?candidateLayout(local,85,190,190):candidateLayout(local,BOARD_ART.bottom,BOARD_ART.width,BOARD_ART.maxHeight)),preserveAspectRatio:'xMidYMid meet'}):candidate(preview,focus,mode)):original(e.type,focus,mode==='tool'))}catch(err){host.append(dom('span','Rendererfehler','redesign-empty'));console.error(e.type,err);return host}
 if($('redesign-anchor').checked){const bottom=focus?85:BOARD_ART.bottom;s.append(svg('path',{d:'M-70 '+bottom+'H70 M0 '+(bottom-5)+'v10',stroke:'#9d783f','stroke-width':.8,'stroke-dasharray':'4 3',fill:'none'}))}
 host.append(s);return host;
}
function render(){
 const candidates=entries.filter(e=>e.candidate),planned=entries.filter(e=>e.group!=='reference'),approved=candidates.filter(e=>normalizeDecision(reviews[e.type]?.decision)==='approved');
 $('redesign-summary').textContent=candidates.length+' von '+planned.length+' geplanten Einzelrevisionen vorliegend · '+approved.length+' lokal stilistisch freigegeben · '+entries.filter(e=>e.group==='reference').length+' Referenzen';
 const frag=document.createDocumentFragment(),filter=$('redesign-filter').value;
 for(const e of entries.filter(e=>matchesFilter(e,filter))){
  const card=dom('article',null,'redesign-card');card.dataset.type=e.type;card.append(dom('div',GROUPS[e.group]??e.group,'eyebrow'),dom('h3',e.name));
  card.append(dom('div',e.candidate?'Einzelentwurf V'+e.candidate.version+' · Stilansicht':e.group==='reference'?'Bestehende Stilreferenz':partialTools.has(e.type)?'HD-Fundentwurf · Basis offen':'Offen · kein neuer Einzelmaster','redesign-status'));
  const pair=dom('div',null,'redesign-pair');for(const isNew of [false,true]){const fig=dom('figure');fig.append(thumb(e,isNew),dom('figcaption',isNew?(localPreviews.has(localKey(e.type,modeFor(e.type)))?'Lokale Vorschau':partialTools.has(e.type)&&!e.candidate?'Unvollständiger HD-Entwurf':'Neuer Kandidat'):'Bisherige Spielgrafik'));pair.append(fig)}card.append(pair);
  card.append(dom('p',e.brief,'redesign-brief'));
  if(Object.hasOwn(NATURE_PHASE,e.type))card.append(localControls(e));
  if(partialTools.has(e.type)&&!e.candidate){const link=dom('a','HD-Fundentwurf in Originalgröße öffnen');link.href=imageUrl(REDESIGN_PENDING[e.type].toolPath);link.target='_blank';link.rel='noopener';card.append(dom('p','Werkzeugfreie Basis noch nicht abgenommen; alte Spielgrafik bleibt aktiv. Dieser Entwurf zählt nicht als vollständiger Kandidat.','redesign-meta'),link)}
  if(REDESIGN_PENDING[e.type]&&!e.candidate){const pending=REDESIGN_PENDING[e.type];card.append(dom('p',pending.toolPath?'HD-Paar ausstehend · Veröffentlichung erst nach Qualitätsprüfung. Die beiden versionierten WebP-Dateien müssen auf GitHub vorliegen. Lokale Vorschau ist bereits möglich.':'HD-Einzelentwurf vorbereitet · Veröffentlichung ausstehend. Die versionierte WebP-Datei muss auf GitHub vorliegen. Lokale Vorschau ist bereits möglich.','redesign-meta'));}
  if(e.candidate){const c=e.candidate,path=candidatePath(c,modeFor(e.type));card.append(dom('p',c.width+' × '+c.height+' px · '+(c.alpha?'Alpha vorhanden':'Alpha offen')+' · '+c.notes,'redesign-meta'));
   if(path){const link=dom('a','HD-Kandidat in Originalgröße öffnen');link.href=imageUrl(path);link.target='_blank';link.rel='noopener';card.append(link)}
   const form=dom('form',null,'redesign-review'),label=dom('label','Stilbewertung (lokal)'),select=dom('select');for(const [v,t] of [['open','Offen'],['approved','Stilistisch freigegeben'],['revise','Weiter überarbeiten']]){const o=dom('option',t);o.value=v;select.append(o)}select.value=normalizeDecision(reviews[e.type]?.decision);label.append(select);const noteLabel=dom('label','Notizen'),notes=dom('textarea');notes.rows=2;notes.value=typeof reviews[e.type]?.notes==='string'?reviews[e.type].notes:'';noteLabel.append(notes);const button=dom('button','Stilbewertung speichern');button.type='submit';form.append(label,noteLabel,button);form.onsubmit=event=>{event.preventDefault();reviews[e.type]={decision:normalizeDecision(select.value),notes:notes.value};save();render()};card.append(form)
  }frag.append(card);
 }
 if(!frag.childNodes.length)frag.append(dom('p','Keine Entität in diesem Filter.'));$('redesign-list').replaceChildren(frag);
}
for(const id of ['redesign-filter','redesign-bg','redesign-scale','redesign-anchor'])$(id).addEventListener('change',render);
const phaseFilter={'04.2a':'forest','04.2b':'stone','04.2c':'clay','04.2d':'crystal','04.2e':'copper'}[new URLSearchParams(location.search).get('phase')];
if(phaseFilter)$('redesign-filter').value=phaseFilter;
render();
// Do not count incomplete uploads as reviewable candidates.
async function imageSize(path){return new Promise(resolve=>{const img=new Image();img.onload=()=>resolve({width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>resolve(null);img.src=imageUrl(path)})}
async function checkPending(){
 for(const [type,c] of Object.entries(REDESIGN_PENDING)){
  const paths=requiredCandidatePaths(c),sizes=Object.fromEntries(await Promise.all(paths.map(async path=>[path,await imageSize(path)])));
  if(readyPair(c,sizes))available[type]=true;
  else if(type==='kupfermine'&&sizes[c.toolPath]?.width===c.width&&sizes[c.toolPath]?.height===c.height)partialTools.add(type);
 }
 entries=redesignEntries(audit,available);render();
}
checkPending();
