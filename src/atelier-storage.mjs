// Woodland storage: the approved illustration is reused as a hinged, layered sprite.
import {resourceGlyph} from './resource-icons.mjs?v=092';
export const STORAGE_ART=Object.freeze({name:'Lager',file:'lager-waldkiste.webp',width:220,height:209,integratedTile:true,duration:2100,description:'Rustikale Waldkiste mit beweglichem Deckel. Ressourcen fliegen hinein, die Kiste schließt und wackelt kurz. Boden, Sack, Fass und Pflanzen bleiben stehen.'});
export const STORAGE_PREVIEW_RESOURCES=Object.freeze(['Holz','Stein','Kristall','Bretter','Mehl','Brot','Holzkohle']);
// Natural oak grading: reduce red-green separation while preserving neutral colors and alpha.
export const STORAGE_COLOR_MATRIX='0.80 0.20 0 0 0  0.10 0.90 0 0 0  0.07 0 0.93 0 0  0 0 0 1 0';
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export function storageFrame(ms,reduced=false){
 const t=Math.max(0,Math.min(STORAGE_ART.duration,ms));
 const open=t<400?0:t<700?ease((t-400)/300):t<1050?1:t<1200?1-ease((t-1050)/150):0;
 const w=clamp((t-1200)/350),envelope=(1-w)**2;
 const shake=t>1200&&t<1550&&!reduced?Math.sin(w*Math.PI*5)*envelope:0;
 const state=t===0||t===2100?'Idle':t<400?'Input · Wasserzufluss':t<650?'Deckel öffnet sich':t<1050?'Ressource wird eingelagert':t<1200?'Deckel schließt':t<1550?'Kiste wackelt nach':t<1560?'Kiste ruht':'Output · Wasserimpuls';
 return {t,state,open,shake};
}
// Coordinates measured in the approved 220 × 209 artwork, not screen space.
const LID='45,57 48,54 123,19 128,18 171,46 173,50 172,57 86,89 79,86 45,67';
const CHEST='45,57 48,54 123,19 128,18 171,46 173,50 172,57 169,82 149,86 143,84 137,86 141,94 135,101 130,110 125,124 94,139 87,137 82,130 72,124 63,117 47,112 45,99';
const href=new URL('../assets/memento/agrar/sources/'+STORAGE_ART.file,import.meta.url).href;
let serial=0;
function line(el,g,a,b,classes,attrs={}){for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls,...attrs}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
// Affine projection of a hinged lid: rear edge (45,57) → (125,19) stays fixed.
// Front edge foreshortens and lifts, with the underside visible beyond edge-on.
export function storageLidMatrix(open){
 const angle=clamp(open)*Math.PI/3,cos=Math.cos(angle),sin=Math.sin(angle);
 const dx=40*(cos-1),dy=23*(cos-1)-44*sin;
 const a=1+dx*38/3360,b=dy*38/3360,c=dx*80/3360,d=1+dy*80/3360;
 return [a,b,c,d,45-a*45-c*57,57-b*45-d*57];
}
function drawCrate(el,g,frame){
 const image=attrs=>el('image',{href,x:0,y:0,width:220,height:209,preserveAspectRatio:'none','pointer-events':'none',...attrs});
 if(frame.open<.001&&Math.abs(frame.shake)<.001){g.append(image({'data-layer':'storage-art'}));return}
 const opening=frame.open>=.001,poly=opening?LID:CHEST,id='storage-rig-'+(++serial),defs=el('defs');
 const clip=el('clipPath',{id:id+'-part',clipPathUnits:'userSpaceOnUse'});clip.append(el('polygon',{points:poly}));
 const mask=el('mask',{id:id+'-base',maskUnits:'userSpaceOnUse',x:0,y:0,width:220,height:209});
 mask.append(el('rect',{x:0,y:0,width:220,height:209,fill:'white'}),el('polygon',{points:poly,fill:'black'}));defs.append(clip,mask);g.append(defs);
 // Static surroundings and board; only the selected crate pixels move.
 g.append(image({mask:'url(#'+id+'-base)','data-layer':'storage-art'}));
 if(opening){
  const grad=el('linearGradient',{id:id+'-inside',x1:'0%',y1:'0%',x2:'15%',y2:'100%'});
  grad.append(el('stop',{offset:'0%', 'stop-color':'#382014'}),el('stop',{offset:'65%','stop-color':'#5c3220'}),el('stop',{offset:'100%','stop-color':'#86502c'}));defs.append(grad);
  const cavity=el('g',{'clip-path':'url(#'+id+'-part)','data-layer':'storage-cavity'});
  cavity.append(el('polygon',{points:LID,fill:'#a46a38'}),el('path',{d:'M49 58L125 23 168 48 85 81Z',fill:'#c18448',stroke:'#734525','stroke-width':1.2}),el('path',{d:'M56 59L125 28 160 48 85 75Z',fill:'url(#'+id+'-inside)',stroke:'#664027','stroke-width':1.1}),el('path',{d:'M56 59L125 28 125 35 64 63ZM125 28L160 48 151 52 125 35Z',fill:'#59331f',opacity:.85}),el('path',{d:'M49 58L85 81 168 48M85 81L86 87 172 55',fill:'none',stroke:'#e0a267','stroke-width':1.7,'stroke-linejoin':'round'}));
  g.append(cavity);
  const mat=storageLidMatrix(frame.open),lid=el('g',{transform:'matrix('+mat.join(' ')+')','data-layer':'storage-lid'}),tex=el('g',{'clip-path':'url(#'+id+'-part)'});
  tex.append(image({}));
  // A subtle wood-toned underside, retaining the original grain when seen from below.
  const det=mat[0]*mat[3]-mat[1]*mat[2];
  if(det<0){const alpha=clamp(-det*2.7);tex.append(el('polygon',{points:LID,fill:'#704225',opacity:.34*alpha}),el('path',{d:'M50 61L126 24M61 67L138 32M73 74L150 39M85 82L164 47',stroke:'#6f4127','stroke-width':1.2,opacity:.66*alpha,fill:'none'}))}
  lid.append(tex);g.append(lid);
 }else{
  g.append(el('polygon',{points:CHEST,fill:'#684429',opacity:.85,'data-layer':'storage-contact-shadow'}));
  const box=el('g',{transform:'translate('+(frame.shake*2.2)+' '+(-Math.abs(frame.shake)*.8)+') rotate('+(frame.shake*2.3)+' 92 137)','data-layer':'storage-box-wobble'}),part=el('g',{'clip-path':'url(#'+id+'-part)'});
  part.append(image({}));box.append(part);g.append(box);
 }
}
export function drawStorageArt({el,g,time=0,ports=[],resource='Holz',showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const frame=storageFrame(time,reduced),{t,state}=frame,w=104,h=w*STORAGE_ART.height/STORAGE_ART.width,x=-w/2,y=35-h,scale=w/220;
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8,y:dy*8},outside:{x:dx*132,y:dy*112}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line'],{'data-storage-port':p.kind});if(!reduced){if(p.kind==='in'&&t<400)pulse(el,g,outside,inside,t/400);if(p.kind==='out'&&t>=1560)pulse(el,g,inside,outside,(t-1560)/540)}}
 g.append(el('ellipse',{cx:0,cy:31,rx:46,ry:7,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 const art=el('g',{transform:'translate('+x+' '+y+') scale('+scale+')','data-layer':'storage-rig','pointer-events':'none'});
 // One color grade for every painted layer, including the opening and wobbling crate.
 // Leave the resource pictograms, water and parchment untouched.
 const gradeId='storage-grade-'+(++serial),defs=el('defs'),filter=el('filter',{id:gradeId,x:'-10%',y:'-15%',width:'120%',height:'130%','color-interpolation-filters':'sRGB'});
 filter.append(el('feColorMatrix',{type:'matrix',values:STORAGE_COLOR_MATRIX}));defs.append(filter);
 const painted=el('g',{filter:'url(#'+gradeId+')','data-layer':'storage-color-grade'});
 drawCrate(el,painted,frame);art.append(defs,painted);g.append(art);
 if(showParticles&&t>=650&&t<1050){
  const u=clamp((t-650)/400),e=ease(u),input=sockets.find(s=>s.p.kind==='in'),start=input?.p??{x:-36,y:0},end={x:x+105*scale,y:y+52*scale};
  const opacity=clamp(u/.10)*clamp((1-u)/.25),p={x:start.x+(end.x-start.x)*e,y:start.y+(end.y-start.y)*e-Math.sin(Math.PI*u)*20};
  if(opacity>0){const fx=el('g',{opacity,'data-particle':'storage-receipt','data-resource':resource,'pointer-events':'none'});fx.append(resourceGlyph(el,resource,reduced?end.x:p.x,reduced?end.y:p.y,.78*(1-.66*ease((u-.55)/.45))));g.append(fx)}
 }
 if(showPorts)for(const {p,outside} of sockets){const len=Math.hypot(outside.x,outside.y),u={x:outside.x/len,y:outside.y/len};g.append(el('circle',{cx:p.x,cy:p.y,r:4.5,class:'port connected','data-port-kind':p.kind}));g.append(el('text',{x:outside.x-u.x*9,y:outside.y-u.y*9-8,'text-anchor':'middle',class:'node-caption','font-size':9},p.kind==='in'?'IN':'OUT'))}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},STORAGE_ART.name));
 return state;
}
