// Shared presentation-only source illustrations.
import {CRYSTAL_ART,drawCrystalGlints} from './crystal-motion.mjs?v=154';
import {drawMirrorEffects} from './mirror-motion.mjs?v=099';
export const SOURCE_ART=Object.freeze({
 urquelle:{name:'Urbrunnen',file:'urbrunnen.webp',width:215,height:171,effect:'well',description:'Wasser sprudelt auf, Ringe breiten sich aus, Wasser fließt anschließend ab.'},
 quelleX:{name:'Wildgetreide',file:'wildgetreide.webp',width:159,height:138,effect:'wheat',description:'Liefert Ähren direkt; Halme wiegen sich sanft, goldene Spreupartikel lösen sich.'},
 quelleY:{name:'Flachswiese',file:'flachswiese.webp',width:161,height:130,effect:'flax',description:'Blüten und Halme wiegen sich; feine Blütenpartikel begleiten die Aktivierung.'},
 quelleZ:{name:'Lehmgrube',file:'lehmgrube-refined.webp',integratedTile:true,width:300,height:213,effect:'clay',description:'Kleine Erdpartikel steigen auf; eine dezente Staubwolke klingt ab.'}
});

// Additional natural sources approved for Level I.
export const NATURAL_SOURCE_ART=Object.freeze({
 kristallvorkommen:CRYSTAL_ART,
 gehoelz:{name:'Gehölz',file:'gehoelz-refined.webp',integratedTile:true,width:300,height:315,effect:'wood',description:'Rohholzquelle. Grüne und goldgrüne Blätter lösen sich aus der Krone und taumeln herab.'},
 steinvorkommen:{name:'Steinvorkommen',file:'steinvorkommen-refined.webp',integratedTile:true,width:300,height:236,effect:'stone',description:'Feldsteinquelle. Kleine Gesteinssplitter springen auf; dezenter Steinstaub klingt ab.'},
 humuslager:{name:'Humusvorrat',file:'humuslager-refined.webp',integratedTile:true,width:300,height:223,effect:'humus',description:'Humusquelle. Trockene, eingerollte Blätter und feine Erdpartikel steigen auf und sinken zurück.'}
});

const clamp=t=>Math.max(0,Math.min(1,t));
let serial=0;
export function sourceArtFor(type,level=1){return NATURAL_SOURCE_ART[type]??(level===1?SOURCE_ART[type]??null:null)}
export function sourceName(type,fallback,level=1){return sourceArtFor(type,level)?.name??fallback}
export function sourcePhase(visits,id,elapsed,duration=420,reduced=false){
 let latest=-Infinity;for(const v of visits)if(v.id===id&&v.at<=elapsed&&v.at>latest)latest=v.at;
 const age=elapsed-latest;return age>=0&&age<duration?(reduced?.5:age/duration):null;
}
export function createSourceSprite(el,art,{width=82,bottom=34}={}){
 const scale=width/104,tiled=!!art.groundTile,baseW=width*1.04,baseH=baseW*60/112;
 const w=tiled?width*.855:width,h=w*art.height/art.width,x=-w/2,y=bottom-(tiled?17*scale:0)-h*(art.foot??1);
 const g=el('g',{class:'source-art','pointer-events':'none'}),fx=el('g',{'pointer-events':'none','aria-hidden':'true'});
 g.append(el('ellipse',{cx:0,cy:bottom-4*scale,rx:46*scale,ry:7*scale,fill:'#58462c',opacity:'.15'}));
 if(tiled)g.append(el('image',{href:new URL('../assets/memento/agrar/sources/bodenkachel.svg',import.meta.url).href,x:-baseW/2,y:bottom-baseH,width:baseW,height:baseH,preserveAspectRatio:'xMidYMid meet','data-layer':'ground-tile'}));
 const imageAttrs={href:new URL('../assets/memento/agrar/'+(art.path??'sources/'+art.file),import.meta.url).href,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet'};
 let top=null,split=y+h*.67;
 if(art.effect==='wheat'||art.effect==='flax'){
  const id='memento-source-'+(++serial),defs=el('defs'),lower=el('clipPath',{id:id+'-lower'}),upper=el('clipPath',{id:id+'-upper'});
  lower.append(el('rect',{x:x-5*scale,y:split-scale,width:w+10*scale,height:h+5*scale}));
  upper.append(el('rect',{x:x-6*scale,y:y-6*scale,width:w+12*scale,height:split-y+7*scale}));defs.append(lower,upper);g.append(defs);
  g.append(el('image',{...imageAttrs,'clip-path':'url(#'+id+'-lower)'}));
  top=el('g');top.append(el('image',{...imageAttrs,'clip-path':'url(#'+id+'-upper)'}));g.append(top);
 }else g.append(el('image',imageAttrs));
 g.append(fx);return {g,fx,top,split,art,y,h,scale,lastPhase:null,lastReduced:false,el};
}
// Deterministic particle trajectories, independent of frame rate and game state.
// Particles spawn across the source rather than clustering in its centre.
const variation=(i,k)=>{const n=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return n-Math.floor(n)};
// The artwork contains no airborne particles. All particles are independent SVG overlays.
function leafParticle(el,fx,{px,py,size,angle,opacity,fill,dry=false,flip=1}){
 const g=el('g',{transform:'translate('+px+' '+py+') rotate('+angle+') scale('+(size*flip)+' '+size+')',opacity,'data-particle':dry?'dry-leaf':'green-leaf'});
 const d=dry?'M0 2.7 Q-2.8 .2 -1.7 -1.1 L-2 -2.2 -.65 -2.1 0 -3 1 -2.1 2 -2.4 1.8 -.8 Q2.5 1 .25 2.7Z':'M0 2.9 Q-3.1 .2 -1.8 -1.8 Q-.5 -3 1.2 -3.1 Q3 -1.1 1.8 .8 Q.9 2.1 0 2.9Z';
 g.append(el('path',{d,fill,stroke:dry?'#76502c':'#52632b','stroke-width':.26,'stroke-linejoin':'round'}));
 g.append(el('path',{d:'M0 3.5 Q.4 .3 .75 -2 M.3 .5 L-1 -.8 M.45 -.5 L1.5 -1.35',fill:'none',stroke:dry?'#f0c085':'#dce4a0','stroke-width':.22,'stroke-linecap':'round'}));fx.append(g);
}
function naturalParticles(sprite,t,reduced){
 const {el,fx,art,y,h,scale}=sprite,kind=art.effect,wood=kind==='wood',stone=kind==='stone';
 const count=reduced?6:wood?24:stone?22:26;
 const green=['#a0af49','#738b3e','#c5c15b','#6f963e','#c0a747'];
 const dry=['#b77331','#a75a28','#d2a05c','#82512e','#cf8540'];
 const rocks=['#a5a099','#c6beb1','#817e77','#ddd0b6','#8c9389'];
 if(!wood&&!reduced){
  for(let i=0;i<4;i++){const p=(t-i*.045)/.88;if(p<=0||p>=1)continue;const x=(i-1.5)*12*scale,cy=y+h*.66-(4+12*p)*scale;fx.append(el('ellipse',{cx:x,cy,rx:(4+9*p)*scale,ry:(2+5*p)*scale,fill:stone?'#b9b4a7':'#ba936d',opacity:Math.sin(Math.PI*p)*.18,'data-particle':'dust'}))}
 }
 for(let i=0;i<count;i++){
  const delay=variation(i,1)*.27,life=.60+variation(i,2)*.12,p=(t-delay)/life;
  if(p<=0||p>=1)continue;
  const r=variation(i,3),v=variation(i,4),side=i%2?1:-1,arch=Math.sin(Math.PI*p),size=(.63+variation(i,5)*.57)*scale;
  const opacity=Math.min(1,arch*2)*.94;
  if(wood){
   // Leaves emerge at varying canopy heights and drift downward rather than exploding.
   const px=((r-.5)*68+side*(8+v*18)*p+Math.sin(p*Math.PI*3+i)*3.3)*scale;
   const py=y+h*(.12+v*.39)+(7+26*p)*scale-Math.sin(p*Math.PI*2+i)*1.8*scale;
   leafParticle(el,fx,{px,py,size,angle:i*47+side*p*210,opacity,fill:green[i%green.length],flip:.38+.62*Math.abs(Math.cos(i+p*7))});
  }else if(stone){
   const px=((r-.5)*43+side*(8+v*17)*p)*scale,py=y+h*(.38+v*.32)-arch*(10+r*20)*scale+5*p*scale;
   if(i%4===0){fx.append(el('circle',{cx:px,cy:py,r:size*.8,fill:rocks[i%rocks.length],opacity:opacity*.68,'data-particle':'stone-dust'}));continue}
   const chip=el('g',{transform:'translate('+px+' '+py+') rotate('+(i*29+side*p*220)+') scale('+size+')',opacity,'data-particle':'stone-chip'});
   chip.append(el('path',{d:'M-1.8 .1 -1.1 -1.8 1.2 -2 2 .3 .55 1.8 -1.1 1.3Z',fill:rocks[i%rocks.length],stroke:'#625d54','stroke-width':.27,'stroke-linejoin':'round'}),el('path',{d:'M-1.1 -1.8 1.2 -2 .35 -.2 -1.8 .1Z',fill:'#efe4cf',opacity:.67}));fx.append(chip);
  }else{
   const px=((r-.5)*58+side*(5+v*14)*p+Math.sin(p*8+i)*1.6)*scale,py=y+h*(.35+v*.27)-arch*(8+r*18)*scale+6*p*scale;
   if(i%3!==0){leafParticle(el,fx,{px,py,size:size*.86,angle:i*53+side*p*240,opacity,fill:dry[i%dry.length],dry:true,flip:.42+.58*Math.abs(Math.cos(i+p*6))})}
   else fx.append(el('circle',{cx:px,cy:py,r:size*.88,fill:['#7b583b','#b48b58','#e0bf8c'][i%3],opacity:opacity*.85,'data-particle':'soil'}));
  }
 }
}

export function updateSourceSprite(sprite,phase,reduced=false){
 if(sprite.lastPhase===phase&&sprite.lastReduced===reduced)return;
 sprite.lastPhase=phase;sprite.lastReduced=reduced;
 const {el,fx,top,split,art,y,h,scale}=sprite;fx.replaceChildren();
 const active=phase!==null,t=active?clamp(phase):0,fade=Math.sin(Math.PI*t);
 if(top){const sway=active&&!reduced?Math.sin(t*Math.PI*2)*fade*1.8:0;top.setAttribute('transform','rotate('+sway+' 0 '+split+')')}
 if(!active)return;
 if(art.effect==='mirror'){const w=h*art.width/art.height;drawMirrorEffects(el,fx,art,(u,v)=>({x:-w/2+w*u,y:y+h*v}),t,reduced,scale);return;}
 if(art.effect==='crystal'){const w=h*art.width/art.height;drawCrystalGlints(el,fx,(u,v)=>[-w/2+w*u,y+h*v],t,reduced,scale,art.crystalGlints);return;}
 if(['wood','stone','humus'].includes(art.effect)){naturalParticles(sprite,t,reduced);return;}
 const well=art.effect==='well',clay=art.effect==='clay',wheat=art.effect==='wheat',originX=art.effectOrigin?(art.effectOrigin[0]-.5)*h*art.width/art.height:0,originY=art.effectOrigin?.[1];
 if(well){
  for(let i=0;i<4;i++){const p=clamp(t*1.5-i*.13);if(p>0&&p<1)fx.append(el('ellipse',{cx:originX-scale,cy:y+h*(originY??.52),rx:(2+18*p)*scale,ry:(1+5*p)*scale,fill:'none',stroke:'#e8ffff','stroke-width':.85*scale,opacity:(1-p)*.9}));}
  fx.append(el('path',{d:'M'+(originX-scale)+' '+(y+h*(originY??.52))+' Q'+(originX-3*scale)+' '+(y+h*(originY??.52)-8*fade*scale)+' '+originX+' '+(y+h*(originY??.52)-13*fade*scale),fill:'none',stroke:'#e6fffa','stroke-width':1.4*scale,'stroke-linecap':'round',opacity:fade}));
 }
 const palette=well?['#eaffff','#a0e3e7','#f7fffa','#6fbac8']:clay?['#c99a65','#dcb782','#926b46','#e9cda1']:wheat?['#e5bf66','#bf9140','#f5dc9a','#a47b39']:['#a8bde6','#e4e6f4','#778fbf','#e9d8ae'];
 const count=reduced?6:well?20:clay?22:18;
 if(clay&&!reduced){
  for(let i=0;i<3;i++){const p=clamp((t-i*.07)/.83);if(p<=0||p>=1)continue;const a=Math.sin(Math.PI*p)*.21;fx.append(el('ellipse',{cx:originX+(i-1)*11*scale,cy:y+h*(originY??.57)-(3+9*p)*scale,rx:(4+7*p)*scale,ry:(2+4*p)*scale,fill:'#caa37b',opacity:a}));}
 }
 for(let i=0;i<count;i++){
  const delay=variation(i,1)*.29,life=.60+variation(i,2)*.11,p=(t-delay)/life;
  if(p<=0||p>=1)continue;
  const r=variation(i,3),v=variation(i,4),side=i%2?1:-1,arch=Math.sin(Math.PI*p);
  const x0=well?(r-.5)*8:(r-.5)*(clay?42:49);
  const drift=side*(well?8+v*18:clay?5+v*12:3+v*9);
  const lift=well?12+r*17:clay?5+r*10:7+r*12;
  const px=originX+(x0+drift*p)*scale,py=y+h*(originY??(well?.52:clay?.59:.31+v*.25))-arch*lift*scale+(well?0:p*3*scale);
  const size=(.70+variation(i,5)*1.15)*scale,opacity=Math.min(1,arch*1.7)*(well?.92:clay?.82:.88);
  const fill=palette[i%palette.length];
  if(well){
   fx.append(el('ellipse',{cx:px,cy:py,rx:size*.72,ry:size*1.2,fill,opacity,transform:'rotate('+(-side*(12+v*30))+' '+px+' '+py+')'}));
  }else if(clay){
   fx.append(el('circle',{cx:px,cy:py,r:size,fill,opacity}));
  }else{
   fx.append(el('ellipse',{cx:px,cy:py,rx:wheat?size*.62:size,ry:wheat?size*1.35:size*.74,fill,opacity,transform:'rotate('+(i*37+p*65*side)+' '+px+' '+py+')'}));
  }
 }
}
