import {TYPES} from './guild-model.mjs';
import {project,portPoint} from './grid-layout.mjs';
import {SOURCE_ART,NATURAL_SOURCE_ART,drawSourceArt} from './atelier-sources.mjs?v=02-tiles';
import {FIELD_DURATION,drawFieldArt} from './atelier-field.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
function el(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
const planned=['Dreschwerk','Saatgutsortierer','Kornmühle','Backofen','Sägewerk','Holzspalter','Steinmetz','Flachsröste','Spinnrad','Webstuhl','Seilerei','Töpferei','Brennofen','Komposter','Getreidesilo','Wasserreservoir','Lagerhaus','Wasserrad','Bewässerungsverteiler','Materialweiche','Granarium'];
const assets=new Map([['foundation',{name:'Grundgestaltung',status:'Fertig: Pergament, Titelgrafik, Platzierungsmarkierung, Schatten, Stranganschlüsse und Wasserimpuls.'}],...Object.entries(TYPES).map(([id,t])=>[id,{name:SOURCE_ART[id]?SOURCE_ART[id].name+' · '+t.name:t.name,status:SOURCE_ART[id]?'02 · Für Level I freigegeben. '+SOURCE_ART[id].description:'Spieltyp vorhanden; finale Illustration ausstehend.',type:id,art:SOURCE_ART[id]}]),...Object.entries(NATURAL_SOURCE_ART).map(([id,art])=>[id,{name:art.name+' · 02',status:'02 · Zur visuellen Abnahme. '+art.description,art,natural:true}]),['acker',{name:'Acker · 03a',status:'03a · Zur visuellen Abnahme. Wasser + Humus + Saatgut → Ähren (Rezeptentwurf).',field:true}],...planned.map((name,i)=>['planned-'+i,{name,status:'Geplant · Illustration und spezifische Animation ausstehend.'}])]);
for(const [id,a] of assets){const o=document.createElement('option');o.value=id;o.textContent=a.name;$('entity').append(o)}
$('entity').value='gehoelz';
const duration=()=>{const a=assets.get($('entity').value);return a?.field?FIELD_DURATION:a?.natural?2000:1600};
const stage=$('stage'),preview=$('preview'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let time=0,last=null,playing=false,frame=0;
function draw(){const a=assets.get($('entity').value),z=Number($('zoom').value)/100;stage.replaceChildren();$('asset-info').textContent=a.status;$('zoom-value').textContent=Math.round(z*100)+' %';preview.dataset.bg=$('background').value;preview.dataset.ports=$('ports').checked?'on':'off';
 const g=el('g',{transform:'translate(210 150) scale('+z+')'});stage.append(g);
 if($('entity').value==='foundation'){g.append(el('rect',{x:-55,y:-55,width:110,height:110,rx:4,class:'grid-cell available'}));}
 const spec=TYPES[a.type],n={type:a.type,lane:0,depth:0,rotation:0};let ports=[];
 if(spec){const q=project(0,0,false);for(const kind of ['in','out'])for(let i=0;i<(kind==='in'?spec.inputs:spec.outputs);i++){const p=portPoint(n,kind,i,false);ports.push({x:p.x-q.x,y:p.y-q.y})}}else ports=[{x:-36,y:0},{x:36,y:0}];
 $('activate').textContent=a.art||a.field?'Aktivierung testen':'Wasserzufluss testen';
 if(a.field){$('state').textContent=drawFieldArt({el,g,time,showPorts:$('ports').checked,reduced:reduce.matches});return;}
 if(a.art){$('state').textContent=drawSourceArt({el,g,art:a.art,time,ports,showPorts:$('ports').checked,reduced:reduce.matches});return;}
 const input=ports.find(p=>p.x<0)||ports[0],pathD='M-185 0 L-90 0 L-90 '+input.y+' L'+input.x+' '+input.y;
 for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d:pathD,class:cls}));
 const body=el('g');g.append(body);body.append(el('rect',{x:-36,y:-36,width:72,height:72,rx:8,class:'node-body'}));
 if(a.type==='urquelle'||spec?.resource){body.append(el('circle',{r:23,class:'node-ring'}),el('circle',{r:12,class:'origin-core'}))}
 else if(a.type?.startsWith('spiegel'))body.append(el('path',{d:'M0 -23 L23 0 0 23 -23 0Z M-23 0H23 M0 -23V23',class:'node-icon'}));
 else if(spec?.recipe)body.append(el('path',{d:'M0 -20V22 M-22 -8H22 M-22 -8L-31 10H-13Z M22 -8L13 10H31Z M-13 22H13',class:'node-icon'}));
 else if(spec)for(let i=0;i<3;i++)body.append(el('rect',{x:-23,y:-22+i*16,width:46,height:12,rx:2,class:'drawer'}));
 else body.append(el('path',{d:'M-10 0H10 M0 -10V10',class:'node-icon'}));
 for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:6,class:'port connected'}));
 g.append(el('text',{x:0,y:52,'text-anchor':'middle',class:'node-caption'},a.name));
 if(time>0&&time<=700){const path=el('path',{d:pathD,fill:'none',stroke:'none'});g.append(path);const len=path.getTotalLength(),head=len*Math.min(1,time/700),tail=Math.max(0,head-38),points=Array.from({length:15},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/14)),d=points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d,class:cls}));$('state').textContent='Input · Wasserfluss'}
 else if(time>700&&time<1300){const t=(time-700)/600;g.append(el('circle',{cx:input.x,cy:input.y,r:4+16*t,opacity:1-t,class:'impulse-ring'}));$('state').textContent='Activation · allgemeine Ankunftsreaktion'}
 else $('state').textContent='Idle';
}
function tick(now){if(!playing)return;if(last!==null)time+=Math.min(50,now-last)*Number($('speed').value);last=now;if(time>=duration()){if($('loop').checked)time=0;else{playing=false;time=0;last=null}}draw();if(playing)frame=requestAnimationFrame(tick)}
function stop(){playing=false;last=null;cancelAnimationFrame(frame)}
$('activate').onclick=()=>{stop();if(reduce.matches){time=assets.get($('entity').value)?.field?(time<700?900:time<1600?2000:0):assets.get($('entity').value)?.natural?550:900;draw();return}if(time>=duration()-300)time=0;playing=true;frame=requestAnimationFrame(tick)};
$('pause').onclick=()=>stop();$('reset').onclick=()=>{stop();time=0;draw()};
$('entity').onchange=()=>{stop();time=0;draw()};for(const id of ['background','zoom','ports'])$(id).oninput=draw;
draw();
