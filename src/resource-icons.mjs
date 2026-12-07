// Phase 08: approved watercolor icons, shared between transport, inventory and HUD.
export const ICON_NAMES=Object.freeze(['Holz','Stein','Kristall','Bretter','Mehl','Brot','Holzkohle','Resilienz','Münzen','Glanz','Geistesblitze','Anhänger']);
import {SOLDIERS,isSoldier} from './military.mjs?v=141';
const soldierFiles=Object.freeze({Kampfzwerg:'kampfzwerg-aquarell.webp',Elfenmagier:'elfenmagier-aquarell.webp',Troll:'troll-aquarell.webp'});
const atlas=new URL('../assets/memento/agrar/icons/phase08.webp',import.meta.url).href;
const glanzArt=new URL('../assets/memento/agrar/icons/glanz.svg?v=092',import.meta.url).href;
const atlasCells=Object.freeze({Geistesblitze:11,Anhänger:12,Gefolgschaft:12});
const aliases={Rohholz:'Holz',Feldstein:'Stein',Kristalle:'Kristall',Gefolgschaft:'Anhänger',Kohle:'Holzkohle'};
export function iconIndex(name){return ICON_NAMES.indexOf(Object.hasOwn(aliases,name)?aliases[name]:name)}
export function illustratedIcon(svg,name,{x=-14,y=-14,size=28}={}){
 if(isSoldier(name)){const tile=svg('svg',{x,y,width:size,height:size,viewBox:'0 0 112 112','aria-hidden':'true','pointer-events':'none'});tile.append(svg('image',{href:new URL('../assets/memento/agrar/icons/'+soldierFiles[name]+'?v=143',import.meta.url).href,x:0,y:0,width:112,height:112,preserveAspectRatio:'xMidYMid meet'}));return tile}
 if(['Lehm','Keramik','Fisch','Kupfer'].includes(name)){const tile=svg('svg',{x,y,width:size,height:size,viewBox:'0 0 112 112',overflow:'hidden','aria-hidden':'true','pointer-events':'none'});tile.append(svg('image',{href:new URL('../assets/memento/agrar/icons/'+name.toLowerCase()+(['Fisch','Lehm'].includes(name)?'.webp?v=122':'.svg'),import.meta.url).href,x:0,y:0,width:112,height:112,preserveAspectRatio:'xMidYMid meet'}));return tile}
 const index=iconIndex(name);if(index<0)return null;
 if(name==='Glanz'){const tile=svg('svg',{x,y,width:size,height:size,viewBox:'0 0 112 112',overflow:'hidden','aria-hidden':'true','pointer-events':'none'});tile.append(svg('image',{href:glanzArt,x:0,y:0,width:112,height:112,preserveAspectRatio:'xMidYMid meet'}));return tile}
 const i=Object.hasOwn(atlasCells,name)?atlasCells[name]:index;
 const tile=svg('svg',{x,y,width:size,height:size,viewBox:(i%4*112)+' '+(Math.floor(i/4)*112)+' 112 112',overflow:'hidden','aria-hidden':'true','pointer-events':'none'});
 tile.append(svg('image',{href:atlas,x:0,y:0,width:448,height:448,preserveAspectRatio:'none'}));return tile
}
export function resourceGlyph(svg,resource,x,y,scale=1){
 const g=svg('g',{transform:'translate('+x+' '+y+') scale('+scale+')',class:'transport-resource','aria-hidden':'true'});
 if(isSoldier(resource)){g.append(soldierGlyph(svg,resource,0,0));g.setAttribute?.('class','transport-resource transport-soldier');return g}
 const art=illustratedIcon(svg,resource);if(art){g.append(art);return g}
 g.append(svg('ellipse',{cx:0,cy:8,rx:9,ry:3,fill:'#443322',opacity:.18}),svg('circle',{r:10.5,fill:'#f7ecd5',stroke:'#9b896d','stroke-width':.7,opacity:.94}));
 if(resource==='Holz'){g.append(svg('rect',{x:-7,y:-4,width:12,height:8,rx:2,fill:'#986a40',stroke:'#5e4028','stroke-width':.9,transform:'rotate(-28)'}),svg('ellipse',{cx:5,cy:0,rx:2.7,ry:4,fill:'#d3ac74',stroke:'#705034','stroke-width':.9,transform:'rotate(-28)'}),svg('path',{d:'M-5 0L2 -3',stroke:'#d0a16c','stroke-width':.9}))}
 else if(resource==='Stein'){g.append(svg('path',{d:'M-8 4L-6 -4L0 -7L7 -3L8 4L2 7L-5 6Z',fill:'#969b91',stroke:'#59615a','stroke-width':.8}),svg('path',{d:'M-6 -4L0 0L7 -3L0 -7Z',fill:'#c6cbc0'}),svg('path',{d:'M0 0L2 7L8 4L7 -3Z',fill:'#727b73'}))}
 else if(resource==='Kristall'){g.append(svg('path',{d:'M-5 6L-7 -1L-2 -8L4 -2L5 6L0 9Z',fill:'#aa92cd',stroke:'#6f5a95','stroke-width':.9}),svg('path',{d:'M-2 -8L0 2L-7 -1Z',fill:'#e5d6f2'}),svg('path',{d:'M0 2L0 9L5 6L4 -2Z',fill:'#8066af'}))}
 else g.append(svg('path',{d:'M0 -7L7 0L0 7L-7 0Z',fill:'#bfab79',stroke:'#776044','stroke-width':1}));
 return g
}
export function transportPosition(path,t,reverse=false,offset=15){
 const length=path.getTotalLength(),at=Math.max(0,Math.min(length,t*length)),p=path.getPointAtLength(at),a=path.getPointAtLength(Math.max(0,at-2)),b=path.getPointAtLength(Math.min(length,at+2)),dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1;
 // Constant screen-side offset: above horizontal paths, beside vertical paths.
 let nx=-dy/n,ny=dx/n;if(ny>0||Math.abs(ny)<.01&&nx<0){nx=-nx;ny=-ny}
 return {x:p.x+nx*offset,y:p.y+ny*offset}
}

// Shared pictograms for the focus inventory. Aggregate arbitrary stock sizes by resource.
export function stockGlyphEntries(svg,stock){
 return Object.entries(stock??{}).filter(([,quantity])=>Number.isSafeInteger(quantity)&&quantity>0).map(([resource,quantity])=>{
  const icon=svg('svg',{viewBox:isSoldier(resource)?'-21 -21 42 42':'-14 -14 28 28',class:'focus-resource-icon','aria-hidden':'true',focusable:'false'});
  icon.append(resourceGlyph(svg,resource,0,0));return {resource,quantity,icon}
 });
}

// A compact portrait medallion reads separately from unframed resource cargo.
export function soldierGlyph(svg,unit,x=0,y=0,scale=1,{side='ally',wounded=false}={}){
 const enemy=side==='enemy',g=svg('g',{transform:'translate('+x+' '+y+') scale('+scale+')','data-unit':unit,'data-side':side,'pointer-events':'none'});
 g.append(svg('circle',{r:19.5,fill:enemy?'#f0d7c6':'#f3e8cc',stroke:'#493c2d','stroke-width':2,opacity:.98}),svg('circle',{r:18.1,fill:'none',stroke:enemy?'#a45043':'#75877b','stroke-width':1.7}),illustratedIcon(svg,unit,{x:-18,y:-18,size:36}));
 if(wounded)g.append(svg('path',{d:'M-10 10L10 10',stroke:'#a45043','stroke-width':2.8,'stroke-linecap':'round'}),svg('path',{d:'M-10 10H0',stroke:'#f0d7c6','stroke-width':2.8,'stroke-linecap':'round'}));return g;
}
export function raidUnitGlyphs(svg,raid,{scale=1}={}){
 const g=svg('g',{transform:'scale('+scale+')','pointer-events':'none'});if(!raid)return g;
 const defense=Math.max(0,raid.defense),guards=Math.ceil(defense/2);
 for(let j=0;j<guards;j++)g.append(soldierGlyph(svg,raid.enemy,(j-(guards-1)/2)*38,guards>0?-7:0,.96,{side:'enemy',wounded:j===guards-1&&defense%2===1}));
 const own=SOLDIERS.filter(s=>(raid.stationed?.[s]??0)>0);for(let j=0;j<own.length;j++){const unit=own[j],qty=raid.stationed[unit],x=(j-(own.length-1)/2)*39,y=defense?31:2;g.append(soldierGlyph(svg,unit,x,y,.98));if(qty>1)g.append(svg('text',{x:x+15,y:y+16,'text-anchor':'middle',fill:'#3c493d',stroke:'#f6ead3','stroke-width':2.5,'paint-order':'stroke','font-size':11,'font-weight':700},String(qty)))}
 if(!guards&&!own.length)g.append(svg('path',{d:'M-9 0L-2 7 11 -7',fill:'none',stroke:'#75877b','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}));return g;
}
