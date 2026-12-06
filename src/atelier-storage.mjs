// Approved woodland store illustration, for atelier review only.
import {resourceGlyph} from './resource-icons.mjs?v=092';
export const STORAGE_ART=Object.freeze({name:'Lager',file:'lager-waldkiste.webp',width:220,height:209,integratedTile:true,duration:2100,description:'Rustikale Vorratskiste auf Holzdielen mit Fass, schlichtem Leinensack, Holzvorrat und bewachsener ornamentierter Kachel. Keine Laterne, kein Kristall. Die Illustration bleibt unabhängig von der Anschlussrotation aufrecht.'});
const clamp=t=>Math.max(0,Math.min(1,t));
export function storageFrame(ms){
 const t=Math.max(0,Math.min(STORAGE_ART.duration,ms));
 return {t,state:t===0||t===2100?'Idle':t<480?'Input · Wasserzufluss':t<1560?'Aktivierung · Einlagerung':'Output · Wasserimpuls'};
}
function line(el,g,a,b,classes,attrs={}){for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls,...attrs}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
export function drawStorageArt({el,g,time=0,ports=[],showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const {t,state}=storageFrame(time),w=104,h=w*STORAGE_ART.height/STORAGE_ART.width,x=-w/2,y=35-h;
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8,y:dy*8},outside:{x:dx*132,y:dy*112}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line'],{'data-storage-port':p.kind});if(!reduced){if(p.kind==='in'&&t<480)pulse(el,g,outside,inside,t/480);if(p.kind==='out'&&t>=1560)pulse(el,g,inside,outside,(t-1560)/540)}}
 g.append(el('ellipse',{cx:0,cy:31,rx:46,ry:7,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 g.append(el('image',{href:new URL('../assets/memento/agrar/sources/'+STORAGE_ART.file,import.meta.url).href,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet','pointer-events':'none','data-layer':'storage-art'}));
 // An example wood delivery visibly settles into the crate. No resource leaves automatically.
 if(showParticles&&t>=480&&t<1560){
  const phase=clamp((t-480)/1080),input=sockets.find(s=>s.p.kind==='in'),start=input?.p??{x:-36,y:0};
  const u=clamp(phase/.65),e=u*u*(3-2*u),end={x:-3,y:y+h*.48};
  const a=clamp(phase/.10)*clamp((.88-phase)/.23);
  if(a>0){const fx=el('g',{opacity:a,'data-particle':'storage-receipt','pointer-events':'none'});fx.append(resourceGlyph(el,'Holz',reduced?end.x:start.x+(end.x-start.x)*e,reduced?end.y:start.y+(end.y-start.y)*e-Math.sin(Math.PI*u)*8,.66*(1-.35*u)));g.append(fx)}
 }
 if(showPorts)for(const {p,outside} of sockets){const len=Math.hypot(outside.x,outside.y),u={x:outside.x/len,y:outside.y/len};g.append(el('circle',{cx:p.x,cy:p.y,r:4.5,class:'port connected','data-port-kind':p.kind}));g.append(el('text',{x:outside.x-u.x*9,y:outside.y-u.y*9-8,'text-anchor':'middle',class:'node-caption','font-size':9},p.kind==='in'?'IN':'OUT'))}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},STORAGE_ART.name));
 return state;
}
